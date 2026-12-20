(function(){
/* ============================================================================
   labs/Bai6B-DienTroSuatDayDan.js
   Bài 6B — Cầu dây Wheatstone: điện trở suất dây dẫn kim loại (PHYS102 — Vật lý II)

   Công thức đối chiếu theo tài liệu "PHYS 102 Guidelines for experiment's
   report.docx" (mục Bài 6B):
     1. Tính điện trở dây dẫn (đo trực tiếp, điền ở Bảng 2 — cùng công thức
        cầu dây Wheatstone như Bài 6A):
       Rx = R·(l1/l2)                     ΔRx/Rx = ΔR/R + Δl1/l1 + Δl2/l2 ; (ΔR = 5%R)

     2. Tính điện trở suất ρ của dây Cu-Ni và Cu-Zn (đường kính d = 0,5 mm),
        lấy Rx, ΔRx của 2 dòng d = 0,5mm tương ứng trong Bảng 2:
          Từ  Rx = ρ·l/A  suy ra  ρ = π·d²·Rx / (4·l)
          Δρ/ρ̄ = Δπ/π + 2·Δd/d + ΔRx/Rx
        Lấy: π = 3.14 (rad/s) ; Δπ = 0,01/2 (rad/s) ; Δd = 0,01 (mm)
        Lưu ý (theo đúng tài liệu gốc): đổi đơn vị d và l về mét (m) trước khi
        thế vào công thức tính ρ.

   Đã đối chiếu công thức ρ = πd²Rx/(4l) đúng với suy luận Rx = ρ·l/A và
   A = πd²/4 (tiết diện dây tròn đường kính d). Tài liệu gốc chỉ có 2 ô chốt
   ρ_CuNi, ρ_CuZn (đơn vị Ω/m theo đúng tài liệu gốc) ở "VI. Kết quả".

   "VI. Kết quả" tách thành 2 khung — khung 1 chốt R_X (Cu-Ni, Cu-Zn — 2 dòng
   d=0,5mm dùng để tính ρ, KHÔNG lấy cả 5 dòng Bảng 2 vì chỉ 2 dòng này còn
   dùng tiếp), khung 2 chốt ρ_CuNi/ρ_CuZn như cũ. Mỗi mục trong cả 2 khung
   viết liền 1 dòng đúng kiểu phiếu đề gốc "Nhãn = (X̄ ± ΔX) = ( ô nhập mean
   ± ô nhập sai số ) (đơn vị)" — dùng helper cục bộ resPairLine(). Khung R_X
   CŨNG được chấm tự động — đối chiếu Rx/ΔRx sinh viên tự tính với chính l1,
   l2 (và acc-l) họ đã nhập ở Bảng 2 dòng Cu-Ni/Cu-Zn, không phải so với 1 số
   "đúng" cố định (giống cách làm ở Bài 6A).

   DÙNG CHUNG VỚI BÀI 4 GHÉP (PHYS100): phần "II. Bảng số liệu" + "III. Tính
   toán" + "VI. Kết quả" (KHÔNG gồm "I. Nhiệm vụ") được tách thành hàm
   buildLab6BSections(mode, P) và computeLab6BCore(F, P) nhận thêm 1 tiền tố
   id P (mặc định '' — giữ NGUYÊN id cũ cho bản PHYS102 độc lập) để bài
   "Bài 4" gộp (PHYS100, tab "Tính điện trở suất") gọi lại với P='b-' mà
   không trùng id với Bảng 1/tab "Tính điện trở" của Bài 6A (P='a-'). Export
   qua window.Lab6BShared — xem labs/Bai4-CauDayWheatstoneGop.js.

   ĐIỂM RÁP NỐI: file này chỉ dùng LabUtils.*, MQ, initMathField (engine tự
   gọi), registerLabModule() — không sửa/gọi thẳng hàm nội bộ khác của engine.
   ============================================================================ */

/* Bảng 2 — 5 dòng dây dẫn kim loại có bán kính/vật liệu khác nhau. R (Ω) là
   giá trị hộp điện trở mẫu dùng khi cân bằng cầu cho dòng đó (cố định theo
   thiết bị, không phải số liệu đo). Dòng 1 (d=0,5mm, CuNi) và dòng 4
   (d=0,5mm, CuZn) là 2 dòng dùng để tính ρ ở mục 2. */
var ROW_LABEL = ['0,35', '0,5 (CuNi)', '0,70', '1,00', '0,5 (CuZn)'];
var ROW_R     = [10, 10, 1, 1, 1];
var IDX_CUNI = 1, IDX_CUZN = 4;
var D_RHO_MM = 0.5; // đường kính dùng để tính ρ (mm) — cố định theo đề (2 dòng trên)

/* 1 dòng kết quả = 1 mục, viết liền trên 1 hàng đúng kiểu phiếu đề gốc —
   xem chú thích đầy đủ ở resPairLine() của Bai6A-CauDayWheatstone.js (cùng
   1 khuôn, khai báo lại cục bộ ở đây vì mỗi file lab chỉ dùng LabUtils.*,
   không import chéo giữa 2 file lab). */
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

function buildBang2(P){
  /* cột 1 rộng để nhãn (vd 330 // 150) nằm trên 1 dòng; cột R hẹp; 4 cột nhập chia đều */
  var h='<div class="tscroll"><table class="data wb-tbl"><colgroup><col style="width:24%"><col style="width:10%"><col style="width:16.5%"><col style="width:16.5%"><col style="width:16.5%"><col style="width:16.5%"></colgroup><thead><tr>';
  h+='<th class="rl">d (mm)<br><span class="rl-sub">(dây điện trở R<sub>X</sub>)</span></th><th>R (Ω)</th>';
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
   "I. Nhiệm vụ" (mỗi ngữ cảnh gọi tự viết phần I riêng). P = tiền tố id, ''
   cho bản độc lập (giữ nguyên id cũ). */
function buildLab6BSections(mode, P){
  P = P || '';
  var grade=(mode==='grade');
  var h='';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">Độ chính xác của thước đo l<sub>1</sub> và l<sub>2</sub> (mm): <input data-f="'+P+'acc-l" placeholder="ghi theo thước thật dùng"></div>';
  h+='<p class="hint">Bảng 2. Xác định điện trở của dây dẫn bằng kim loại có bán kính r khác nhau.</p>';
  h+=buildBang2(P);
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán</h2>';
  h+='<p class="hint"><b>1. Tính điện trở của dây dẫn</b> (áp dụng cho từng dòng ở Bảng 2 trên):</p>';
  h+='<p class="formula-line">Tính giá trị: R<sub>X</sub> = R·'+LabUtils.frac('l₁','l₂')
    +'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;và sai số: '
    +LabUtils.frac('ΔR<sub>X</sub>','R<sub>X</sub>')+' = '+LabUtils.frac('ΔR','R')+' + '+LabUtils.frac('Δl₁','l₁')+' + '+LabUtils.frac('Δl₂','l₂')
    +'&nbsp;&nbsp;&nbsp;&nbsp;;&nbsp;&nbsp;&nbsp;&nbsp;(ΔR = 5%R)</p>';
  h+=LabUtils.workBlock(P+'w-rx-tt','Trình bày cách tính R<sub>X</sub> và ΔR<sub>X</sub> (theo công thức 1. ở trên) cho từng dòng ở Bảng 2 trên, đặc biệt 2 dòng d = 0,5 mm (Cu-Ni, Cu-Zn) dùng để tính ρ ở mục 2 dưới đây — rồi điền kết quả 2 dòng đó vào khung "Kết quả" ở mục VI.');

  h+='<div class="instr">Chiều dài đoạn dây đo l (m): <input data-f="'+P+'const-l" placeholder="đo trực tiếp bằng thước, đơn vị m"></div>';
  h+='<div class="instr">π (rad/s): <input data-f="'+P+'const-pi" value="3.14"> &nbsp;·&nbsp; Δπ (rad/s): <input data-f="'+P+'acc-pi" value="0.01/2"> &nbsp;·&nbsp; Δd (mm): <input data-f="'+P+'acc-d" value="0.01"></div>';

  h+='<p class="hint"><b>2. Tính điện trở suất ρ</b> của dây dẫn kim loại Cu-Ni và Cu-Zn có đường kính d = 0,5 mm:</p>';
  h+='<p class="formula-line">Từ &nbsp;R<sub>X</sub> = ρ·'+LabUtils.frac('l','A')+'&nbsp;&nbsp;&nbsp;&nbsp;suy ra&nbsp;&nbsp;&nbsp;&nbsp;ρ = '+LabUtils.frac('π·d²·R<sub>X</sub>','4·l')+'</p>';
  h+='<p class="formula-line">'+LabUtils.frac('Δρ','<span class="ol">ρ</span>')+' = '+LabUtils.frac('Δπ','π')+' + '+LabUtils.frac('2·Δd','d')+' + '+LabUtils.frac('ΔR<sub>X</sub>','R<sub>X</sub>')+'</p>';
  h+='<p class="hint"><b>Lưu ý:</b> đổi đơn vị d và l về mét (m) trước khi thế vào công thức tính ρ.</p>';
  h+=LabUtils.workBlock(P+'w-rho','Trình bày cách tính <span class="ol">ρ</span> và Δρ cho cả 2 dây Cu-Ni và Cu-Zn (d = 0,5 mm), lấy R<sub>X</sub>, ΔR<sub>X</sub> tương ứng từ Bảng 2.');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">VI. Kết quả</h2>';
  h+='<p class="hint">Kết quả — điện trở dây dẫn R<sub>X</sub> của 2 dòng d = 0,5 mm dùng để tính ρ (mục III.1).</p>';
  h+='<div class="resbox">';
  h+=resPairLine('R<sub>X</sub>(Cu-Ni) = (<span class="ol">R<sub>X</sub></span> ± ΔR<sub>X</sub>)',P+'rxtt-cuni-mean',P+'rxtt-cuni-derr','Ω',P+'rxtt-cuni',grade);
  h+=resPairLine('R<sub>X</sub>(Cu-Zn) = (<span class="ol">R<sub>X</sub></span> ± ΔR<sub>X</sub>)',P+'rxtt-cuzn-mean',P+'rxtt-cuzn-derr','Ω',P+'rxtt-cuzn',grade);
  h+='</div>';

  h+='<p class="hint">Kết quả — điện trở suất ρ của dây dẫn bằng kim loại có đường kính 0,5 mm (mục III.2).</p>';
  h+='<div class="resbox">';
  h+=resPairLine('ρ<sub>CuNi</sub> = (<span class="ol">ρ</span> ± Δρ)',P+'rho-cuni-mean',P+'rho-cuni-derr','Ω/m',P+'rho-cuni',grade);
  h+=resPairLine('ρ<sub>CuZn</sub> = (<span class="ol">ρ</span> ± Δρ)',P+'rho-cuzn-mean',P+'rho-cuzn-derr','Ω/m',P+'rho-cuzn',grade);
  h+='</div>';
  h+='</div>'; /* đóng div.sec của "VI. Kết quả" — thiếu dòng này trước đây vô hại khi
                  dùng độc lập (trình duyệt tự đóng ở cuối chuỗi HTML), nhưng làm
                  panel tab kế tiếp bị lồng SAI vào bên trong khi ghép ở Bài 4 (PHYS100). */

  return h;
}

function buildLab6BDoc(mode){
  LabUtils.setMode(mode);
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý II — Bài 6B</p>';
  h+='<h1 class="dhead">Cầu dây Wheatstone</h1>';
  h+='<p class="dsub">Wheatstone Bridge</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Nhiệm vụ đo: xác định điện trở của dây dẫn kim loại có bán kính khác nhau và điện trở suất ρ của dây dẫn kim loại Cu-Ni, Cu-Zn (đường kính d = 0,5 mm) bằng cầu dây Wheatstone. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+=buildLab6BSections(mode, '');

  h+='</div>';
  return h;
}

/* --------- Công thức đối chiếu — mục VI (2 khung: điện trở dây dẫn Rx +
   điện trở suất ρ, mỗi khung 2 dòng "mean ± sai số"). compute() trả về 1
   chuỗi "mean ± sai số" gộp sẵn cho mỗi khoá — khớp khung "Hệ thống tính"
   DUY NHẤT trên mỗi dòng (xem resPairLine() ở trên).
   - Khung Rx (rxtt-cuni/cuzn): đối chiếu Rx, ΔRx sinh viên tự tính từ chính
     l1, l2 (và acc-l) đã nhập ở Bảng 2 — chỉ cho 2 dòng Cu-Ni (IDX_CUNI),
     Cu-Zn (IDX_CUZN), giống cách làm ở Bài 6A: kiểm tra áp dụng đúng công
     thức 1. trên chính số liệu đo của họ, không so với 1 số "đúng" cố định.
   - Khung ρ (rho-cuni/cuzn): giữ nguyên công thức cũ.
   P = tiền tố id đọc/ghi (xem buildLab6BSections). */
function computeLab6BCore(F, P){
  P = P || '';
  var num=LabUtils.num;
  var out={};
  var accL=num(F[P+'acc-l']);

  function rxFor(rowIdx, key){
    var R=ROW_R[rowIdx], l1=num(F[P+'l1-'+rowIdx]), l2=num(F[P+'l2-'+rowIdx]);
    if(![R,l1,l2,accL].every(isFinite) || l1<=0 || l2<=0) return;
    var Rx=R*(l1/l2);
    var dRx=Rx*(0.05 + accL/l1 + accL/l2);
    out[P+'rxtt-'+key]=LabUtils.fm(Rx,3)+' ± '+LabUtils.fm(dRx,3);
  }
  rxFor(IDX_CUNI,'cuni');
  rxFor(IDX_CUZN,'cuzn');

  var pi=num(F[P+'const-pi']);
  var dpi = parseAccPi(F[P+'acc-pi'], pi);
  var dd=num(F[P+'acc-d']);
  var l=num(F[P+'const-l']);
  var d0=D_RHO_MM;

  function rhoFor(rowIdx){
    var Rx=num(F[P+'Rx-'+rowIdx]), dRx=num(F[P+'dRx-'+rowIdx]);
    if(![Rx,dRx,pi,dpi,dd,l].every(isFinite) || l<=0 || Rx<=0) return null;
    var dM=d0/1000, lM=l; // d: mm->m ; l đã nhập sẵn theo đơn vị m
    var rho=pi*dM*dM*Rx/(4*lM);
    var drho=(dpi/pi + 2*dd/d0 + dRx/Rx)*rho;
    return {rho:rho, drho:drho};
  }

  var cuni=rhoFor(IDX_CUNI);
  if(cuni) out[P+'rho-cuni']=fmSci(cuni.rho)+' ± '+fmSci(cuni.drho);
  var cuzn=rhoFor(IDX_CUZN);
  if(cuzn) out[P+'rho-cuzn']=fmSci(cuzn.rho)+' ± '+fmSci(cuzn.drho);

  return out;
}
function computeLab6B(F){ return computeLab6BCore(F, ''); }
/* ρ = πd²Rx/(4l) với d,l tính bằng mét thường cho số cỡ 10⁻⁷–10⁻⁸ — fm() thập
   phân cố định (toFixed) sẽ hiện toàn số 0. Hiện dạng khoa học "m×10ⁿ" (ký hiệu
   mũ Unicode vì ô calcbox chỉ nhận textContent, không nhận <sup>) cho luôn đọc
   được đúng chữ số có nghĩa bất kể độ lớn thật của số liệu đo. */
var SUP_MAP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
function toSup(s){ return String(s).split('').map(function(c){return SUP_MAP[c]||c;}).join(''); }
function fmSci(x){
  if(!isFinite(x)) return '—';
  if(x===0) return '0';
  var neg=x<0; x=Math.abs(x);
  var e=Math.floor(Math.log10(x));
  var m=x/Math.pow(10,e);
  var mstr=m.toFixed(3);
  if(parseFloat(mstr)>=10){ mstr=(m/10).toFixed(3); e+=1; }
  return (neg?'−':'')+mstr+'×10'+toSup(e);
}
/* Đọc "0,01/2" hoặc số thường — giữ nguyên cách viết gốc trong đề (không tự
   quy đổi thành số thập phân), giống parseFrac của Bài 3/5. */
function parseAccPi(v, piVal){
  var s=String(v||'').trim().replace(',','.');
  if(s.indexOf('/')>=0){
    var parts=s.split('/');
    if(parts.length===2){
      var a=parseFloat(parts[0]), b=parseFloat(parts[1]);
      if(!isNaN(a)&&!isNaN(b)&&b!==0) return a/b;
    }
  }
  return LabUtils.num(v);
}

/* Export cho Bài 4 gộp (PHYS100) dùng lại — xem đầu file. */
window.Lab6BShared = { sections: buildLab6BSections, compute: computeLab6BCore };

registerLabModule('PHYS102', 7, {
  title:'Cầu dây Wheatstone (Bài 6B) — Điện trở suất dây dẫn',
  buildDoc: buildLab6BDoc,
  compute: computeLab6B
});
})();
