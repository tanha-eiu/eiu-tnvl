(function(){
/* ============================================================================
   labs/Bai6A-CauDayWheatstone.js
   Bài 6A — Cầu dây Wheatstone: đo điện trở (PHYS102 — Vật lý II)

   Công thức đối chiếu theo tài liệu "PHYS 102 Guidelines for experiment's
   report.docx" (mục Bài 6A):
     a. Trực tiếp (đo trực tiếp bằng cầu dây, điền ở Bảng 1):
       Rx = R·(l1/l2)                     ΔRx/Rx = ΔR/R + Δl1/l1 + Δl2/l2 ; (ΔR = 5%R)
     b. Gián tiếp (tính từ giá trị danh định RX1, RX13, RX16 ghi trên điện trở mẫu):
       Nối tiếp:      Rtot = ΣRi                    ΔRtot = ΣΔRi
       Song song:     1/Rtot = Σ(1/Ri)
       2 điện trở ss: Rtot = R1·R2/(R1+R2)
                      ΔRtot = |1/R1 − 1/(R1+R2)|·ΔR1 + |1/R2 − 1/(R1+R2)|·ΔR2

   "VI. Kết quả" của tài liệu gốc chỉ có 4 ô chốt Rtot cho 4 tổ hợp
   (330Ω//150Ω ; 330Ω//680Ω ; 330Ω nt150Ω ; 330Ω nt680Ω), tính theo cách b
   (gián tiếp) từ giá trị danh định RX1=330Ω, RX13=150Ω, RX16=680Ω (ΔR=5%R
   mỗi điện trở) — đã đối chiếu khớp với bảng tham chiếu ở đầu tài liệu gốc
   (VD: 330//150 → 103,1Ω ; 330 nt 680 → 1010Ω).

   "VI. Kết quả" tách thành 2 khung (trực tiếp + gián tiếp), mỗi khung 4 tổ
   hợp, mỗi tổ hợp viết liền 1 dòng đúng kiểu phiếu đề gốc "Nhãn = (X̄ ± ΔX)
   = ( ô nhập mean ± ô nhập sai số ) (đơn vị)" — 2 ô nhập tách riêng cho dễ
   gõ, dùng helper cục bộ resPairLine(). Khung trực tiếp (rxtt-i) CŨNG được
   chấm tự động — không so với 1 số "đúng" cố định như khung gián tiếp, mà
   đối chiếu Rx/ΔRx sinh viên tự tính với chính l1, l2 (và độ chính xác
   thước acc-l) họ đã nhập ở Bảng 1 dòng đó, theo đúng công thức a.

   DÙNG CHUNG VỚI BÀI 4 GHÉP (PHYS100): phần "II. Bảng số liệu" + "III. Tính
   toán" + "VI. Kết quả" (KHÔNG gồm "I. Nhiệm vụ") được tách thành hàm
   buildLab6ASections(mode, P) và computeLab6ACore(F, P) nhận thêm 1 tiền tố
   id P (mặc định '' — giữ NGUYÊN id cũ cho bản PHYS102 độc lập, không phá
   dữ liệu đã có) để bài "Bài 4" gộp (PHYS100, tab "Tính điện trở") gọi lại
   với P='a-' mà không trùng id với Bảng 2/tab "Tính điện trở suất" của Bài
   6B (P='b-'). Export qua window.Lab6AShared — xem labs/Bai4-CauDayWheatstoneGop.js.

   ĐIỂM RÁP NỐI: file này chỉ dùng LabUtils.*, MQ, initMathField (engine tự
   gọi), registerLabModule() — không sửa/gọi thẳng hàm nội bộ khác của engine.
   ============================================================================ */

/* Bảng 1 — 4 tổ hợp đo trực tiếp. R (Ω) là giá trị hộp điện trở mẫu dùng khi
   cân bằng cầu cho tổ hợp đó (giá trị cố định theo thiết bị, không phải số
   liệu đo — giống cách A_VALUES cố định trong Bài 3). */
var ROW_LABEL = ['330 // 150', '330 // 680', '330 nt 150', '330 nt 680'];
var ROW_R     = [100, 150, 1000, 4700];

/* 4 tổ hợp ở mục "VI. Kết quả" — tính gián tiếp từ giá trị danh định. r1/r2
   là HẬU TỐ id (chưa gắn tiền tố P) — compute/render tự ghép P+r1, P+r2. */
var COMBOS = [
  {label:'330Ω // 150Ω', type:'par', r1:'const-RX1', r2:'const-RX13'},
  {label:'330Ω // 680Ω', type:'par', r1:'const-RX1', r2:'const-RX16'},
  {label:'330Ω nt 150Ω', type:'ser', r1:'const-RX1', r2:'const-RX13'},
  {label:'330Ω nt 680Ω', type:'ser', r1:'const-RX1', r2:'const-RX16'}
];

/* 1 dòng kết quả = 1 tổ hợp, viết liền trên 1 hàng đúng kiểu phiếu đề gốc:
   "Nhãn = (X̄ ± ΔX) = ( ô nhập mean ± ô nhập sai số ) (đơn vị)". 2 ô nhập
   (mean, sai số) tách riêng — dễ nhập hơn 1 ô công thức "X ± Y" gộp chung —
   nhưng vẫn hiển thị trên 1 dòng duy nhất giống mẫu phiếu, khác với cách
   xếp mỗi ô 1 hàng riêng (LabUtils.cpItem) dùng ở các bài khác. calcKey là
   khoá compute() trả về CHUỖI "mean ± sai số" gộp sẵn cho khung "Hệ thống
   tính" (1 khung duy nhất/dòng, không tách 2 như 2 ô nhập). */
function resPairLine(label, meanId, errId, unit, calcKey, grade){
  var h='<div class="resline"><span class="rt">'+label+' = (</span>';
  h+='<div class="cpf mf" data-mf="'+meanId+'"></div>';
  h+='<span class="rt" style="min-width:0;">±</span>';
  h+='<div class="cpf mf" data-mf="'+errId+'"></div>';
  h+='<span class="rt" style="min-width:0;">)</span>';
  h+='<input class="cpu" data-f="'+calcKey+'-u" value="'+unit+'">';
  if(grade) h+='<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="'+calcKey+'">—</span></span>';
  h+='</div>';
  return h;
}

function buildBang1(P){
  /* cột 1 rộng để nhãn (vd 330 // 150) nằm trên 1 dòng; cột R hẹp; 4 cột nhập chia đều */
  var h='<div class="tscroll"><table class="data wb-tbl"><colgroup><col style="width:24%"><col style="width:10%"><col style="width:16.5%"><col style="width:16.5%"><col style="width:16.5%"><col style="width:16.5%"></colgroup><thead><tr>';
  h+='<th class="rl">Điện trở<br><span class="rl-sub">(R<sub>X</sub> trên mạch điện)</span></th><th>R (Ω)</th>';
  h+='<th>l<sub>1</sub> (mm)</th><th>l<sub>2</sub> (mm)</th><th>R<sub>X</sub> (Ω)</th><th>ΔR<sub>X</sub> (Ω)</th>';
  h+='</tr></thead><tbody>';
  ROW_LABEL.forEach(function(lb,i){
    h+='<tr><td class="rl">'+lb+'</td><td>'+ROW_R[i]+'</td>';
    h+='<td><input data-f="'+P+'l1-'+i+'"></td><td><input data-f="'+P+'l2-'+i+'"></td>';
    h+='<td><input data-f="'+P+'Rx-'+i+'"></td><td class="dc"><input data-f="'+P+'dRx-'+i+'"></td>';
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

/* "II. Bảng số liệu" + "III. Tính toán" + "VI. Kết quả" — KHÔNG gồm phần
   "I. Nhiệm vụ" (mỗi ngữ cảnh gọi — bản độc lập PHYS102 hay tab trong Bài 4
   gộp PHYS100 — tự viết phần I của riêng nó). P = tiền tố id, '' cho bản độc
   lập (giữ nguyên id cũ). grade lấy từ mode, không cần truyền riêng. */
function buildLab6ASections(mode, P){
  P = P || '';
  var grade=(mode==='grade');
  var h='';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">Điện trở mẫu dùng trong bài (ΔR = 5%R cho cả 3): ';
  h+='R<sub>X1</sub> (Ω): <input data-f="'+P+'const-RX1" value="330"> &nbsp;·&nbsp; ';
  h+='R<sub>X13</sub> (Ω): <input data-f="'+P+'const-RX13" value="150"> &nbsp;·&nbsp; ';
  h+='R<sub>X16</sub> (Ω): <input data-f="'+P+'const-RX16" value="680"></div>';
  h+='<div class="instr">Độ chính xác của thước đo l<sub>1</sub> và l<sub>2</sub> (mm): <input data-f="'+P+'acc-l" placeholder="ghi theo thước thật dùng"></div>';

  h+='<p class="hint">Bảng 1. Xác định điện trở tương đương khi ghép song song, nối tiếp và hỗn hợp các điện trở R<sub>X1</sub>, R<sub>X13</sub>, R<sub>X16</sub>.</p>';
  h+=buildBang1(P);
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán</h2>';
  h+='<p class="hint"><b>a. Trực tiếp</b> (áp dụng cho từng dòng ở Bảng 1 trên):</p>';
  h+='<p class="formula-line">Tính giá trị: R<sub>X</sub> = R·'+LabUtils.frac('l₁','l₂')
    +'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;và sai số: '
    +LabUtils.frac('ΔR<sub>X</sub>','R<sub>X</sub>')+' = '+LabUtils.frac('ΔR','R')+' + '+LabUtils.frac('Δl₁','l₁')+' + '+LabUtils.frac('Δl₂','l₂')
    +'&nbsp;&nbsp;&nbsp;&nbsp;;&nbsp;&nbsp;&nbsp;&nbsp;(ΔR = 5%R)</p>';
  h+=LabUtils.workBlock(P+'w-rx-tt','Trình bày cách tính R<sub>X</sub> và ΔR<sub>X</sub> (theo công thức trực tiếp a. ở trên) cho cả 4 tổ hợp ở Bảng 1 trên, rồi điền kết quả vào khung "Kết quả trực tiếp" ở mục VI bên dưới.');

  h+='<p class="hint"><b>b. Gián tiếp</b> (tính điện trở tương đương lý thuyết từ giá trị danh định R<sub>X1</sub>, R<sub>X13</sub>, R<sub>X16</sub> để đối chiếu với kết quả đo trực tiếp ở Bảng 1):</p>';
  h+='<p class="formula-line">* Ghép nối tiếp: &nbsp;R<sub>tot</sub> = ΣR<sub>i</sub>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;và sai số: ΔR<sub>tot</sub> = ΣΔR<sub>i</sub></p>';
  h+='<p class="formula-line">* Ghép song song: &nbsp;'+LabUtils.frac('1','R<sub>tot</sub>')+' = Σ'+LabUtils.frac('1','R<sub>i</sub>')+'</p>';
  h+='<p class="formula-line">* Hai điện trở song song: &nbsp;R<sub>tot</sub> = '+LabUtils.frac('R₁·R₂','R₁+R₂')
    +'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;và sai số:<br>'
    +'&nbsp;&nbsp;ΔR<sub>tot</sub> = |'+LabUtils.frac('1','R₁')+' − '+LabUtils.frac('1','R₁+R₂')+'|·ΔR₁ + |'+LabUtils.frac('1','R₂')+' − '+LabUtils.frac('1','R₁+R₂')+'|·ΔR₂</p>';
  h+=LabUtils.workBlock(P+'w-rtot','Trình bày cách tính R<sub>tot</sub> và ΔR<sub>tot</sub> (theo công thức gián tiếp b. ở trên) cho cả 4 tổ hợp R<sub>X1</sub>, R<sub>X13</sub>, R<sub>X16</sub> dưới đây.');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">VI. Kết quả</h2>';
  h+='<p class="hint">Kết quả trực tiếp — R<sub>X</sub> đo được ở Bảng 1, cho từng tổ hợp (mục III.a).</p>';
  h+='<div class="resbox">';
  COMBOS.forEach(function(c,i){
    h+=resPairLine('R<sub>X</sub>('+c.label+') = (<span class="ol">R<sub>X</sub></span> ± ΔR<sub>X</sub>)',P+'rxtt-'+i+'-mean',P+'rxtt-'+i+'-derr','Ω',P+'rxtt-'+i,grade);
  });
  h+='</div>';

  h+='<p class="hint">Kết quả gián tiếp — tính từ giá trị danh định R<sub>X1</sub>, R<sub>X13</sub>, R<sub>X16</sub> (mục III.b), để đối chiếu với kết quả trực tiếp ở trên.</p>';
  h+='<div class="resbox">';
  COMBOS.forEach(function(c,i){
    h+=resPairLine('R<sub>tot</sub>('+c.label+') = (<span class="ol">R<sub>tot</sub></span> ± ΔR<sub>tot</sub>)',P+'rtot-'+i+'-mean',P+'rtot-'+i+'-derr','Ω',P+'rtot-'+i,grade);
  });
  h+='</div>';
  h+='</div>'; /* đóng div.sec của "VI. Kết quả" — thiếu dòng này trước đây vô hại khi
                  dùng độc lập (trình duyệt tự đóng ở cuối chuỗi HTML), nhưng làm
                  panel tab kế tiếp bị lồng SAI vào bên trong khi ghép ở Bài 4 (PHYS100). */

  return h;
}

function buildLab6ADoc(mode){
  LabUtils.setMode(mode);
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý II — Bài 6A</p>';
  h+='<h1 class="dhead">Cầu dây Wheatstone</h1>';
  h+='<p class="dsub">Wheatstone Bridge</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Nhiệm vụ đo: xác định điện trở tương đương khi ghép song song, nối tiếp và hỗn hợp các điện trở R<sub>X1</sub>, R<sub>X13</sub>, R<sub>X16</sub> bằng cầu dây Wheatstone. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+=buildLab6ASections(mode, '');

  h+='</div>';
  return h;
}

/* --------- Công thức đối chiếu — mục VI (2 khung: trực tiếp + gián tiếp,
   mỗi khung 4 tổ hợp, mỗi tổ hợp 1 dòng "mean ± sai số"). compute() trả về
   1 chuỗi "mean ± sai số" gộp sẵn cho mỗi khoá — khớp với khung "Hệ thống
   tính" DUY NHẤT trên mỗi dòng (2 ô nhập mean/sai số tách riêng chỉ để dễ
   gõ, không cần 2 khung đối chiếu riêng).
   - Trực tiếp (rxtt-i): đối chiếu Rx, ΔRx sinh viên tự tính từ chính l1, l2
     đã nhập ở Bảng 1 (dòng i) theo đúng công thức a. — không phải so với 1
     giá trị "đúng" cố định (vì l1/l2 là số liệu đo, khác nhau mỗi nhóm), mà
     là kiểm tra sinh viên áp dụng công thức đúng trên chính số liệu của họ.
   - Gián tiếp (rtot-i): giữ nguyên công thức cũ, tính từ giá trị danh định
     R_X1/R_X13/R_X16.
   P = tiền tố id đọc/ghi (xem buildLab6ASections). */
function computeLab6ACore(F, P){
  P = P || '';
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};
  var accL=num(F[P+'acc-l']);

  ROW_LABEL.forEach(function(lb,i){
    var R=ROW_R[i], l1=num(F[P+'l1-'+i]), l2=num(F[P+'l2-'+i]);
    if(![R,l1,l2,accL].every(isFinite) || l1<=0 || l2<=0) return;
    var Rx=R*(l1/l2);
    var dRx=Rx*(0.05 + accL/l1 + accL/l2);
    out[P+'rxtt-'+i]=fm(Rx,1)+' ± '+fm(dRx,1);
  });

  COMBOS.forEach(function(c,i){
    var R1=num(F[P+c.r1]), R2=num(F[P+c.r2]);
    if(!isFinite(R1)||!isFinite(R2)) return;
    var dR1=0.05*R1, dR2=0.05*R2;
    var Rtot, dRtot;
    if(c.type==='ser'){
      Rtot=R1+R2;
      dRtot=dR1+dR2;
    }else{
      Rtot=(R1*R2)/(R1+R2);
      dRtot=Math.abs(1/R1 - 1/(R1+R2))*dR1 + Math.abs(1/R2 - 1/(R1+R2))*dR2;
    }
    out[P+'rtot-'+i]=fm(Rtot,1)+' ± '+fm(dRtot,1);
  });
  return out;
}
function computeLab6A(F){ return computeLab6ACore(F, ''); }

/* Export cho Bài 4 gộp (PHYS100) dùng lại — xem đầu file. */
window.Lab6AShared = { sections: buildLab6ASections, compute: computeLab6ACore };

registerLabModule('PHYS102', 6, {
  title:'Cầu dây Wheatstone (Bài 6A) — Đo điện trở',
  buildDoc: buildLab6ADoc,
  compute: computeLab6A
});
})();
