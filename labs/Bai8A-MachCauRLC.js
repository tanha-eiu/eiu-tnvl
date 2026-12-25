(function(){
/* ============================================================================
   labs/Bai8A-MachCauRLC.js
   Bài 8A — Mạch cầu đo R, L, C: phần Điện trở + Cuộn dây (PHYS102 — Vật lý II)

   Công thức đối chiếu theo tài liệu "PHYS 102 Guidelines for experiment's
   report.docx" (mục Bài 8A) VÀ kiểm chứng bằng số với báo cáo mẫu thật
   "Group 3 — Experiment Report of General Physic II.pdf" (Tổ 3) — khớp gần
   như tuyệt đối mọi giá trị trung gian và kết quả cuối (xem chú thích ở
   computeR()/computeL() bên dưới).

   Cả 2 phần (điện trở, cuộn dây) dùng CHUNG 1 kiểu mạch cầu dây trượt: đo vị
   trí cân bằng x (mm) trên thước trượt dài l (mm), lặp lại 3 lần rồi lấy
   trung bình — giống hệt "bảng 2 cột giá trị + Δ theo từng lần đo, có hàng
   Trung bình" đã dùng ở Bài 1/5 (LabUtils không có sẵn hàm này nên khai báo
   lại cục bộ, dạng "2 mẫu song song" — xem buildPairedTableDual()).

   1. Điện trở (Bảng 1 — 2 điện trở mẫu 680Ω, 2200Ω):
      Tính giá trị: Rx = R·x/(l−x)
      và sai số:    ΔRx/Rx = ΔR/R + |1/x + 1/(l−x)|·Δx + |−1/(l−x)|·Δl
      Với: R = 1 kΩ ± 5% (điện trở chuẩn) ; Δl = Δx_ht (độ chính xác thước,
      dùng thẳng làm Δl trong công thức) ; Δx = Δx_ht + Δx̄ (Δx̄ = sai số
      trung bình 3 lần đo, lấy từ hàng "Trung bình" của Bảng 1).

   2. Cuộn dây (Bảng 2 — 2 cuộn dây mẫu 2mH, 9mH):
      Tính giá trị: Lx = Ln·x/(l−x)
      và sai số:    ΔLx/Lx = ΔLn/Ln + |1/x + 1/(l−x)|·Δx + |−1/(l−x)|·Δl
      Với: Ln = 0,8 mH (cuộn dây chuẩn N=300, l=0,16m, r=0,02m — Ln đã cho
      sẵn, KHÔNG cần tính lại từ N/l/r) ; ΔLn = 5%·Ln ; Δx, Δl giống mục 1.

   ĐÃ kiểm chứng bằng số của Tổ 3: R=1000Ω, l=1000mm, x̄(680Ω)=409,6667mm,
   Δx̄=0,4444mm, Δx_ht=1mm → Rx=693,96Ω, ΔRx=40,02Ω (khớp báo cáo mẫu); tương
   tự Lx(2mH)=1,9366mH, ΔLx=0,1232mH (khớp báo cáo mẫu) — xem chi tiết phép
   tính tay đầy đủ trong computeR()/computeL().

   DÙNG CHUNG VỚI BÀI 5 GHÉP (PHYS100, 8A+8B ghép lại): mỗi PHẦN (điện trở /
   cuộn dây) — KHÔNG PHẢI cả bài 8A — được tách thành 1 hàm buildXPart(mode,P)
   + 1 hàm computeXCore(F,P) riêng, vì Bài 5 gộp cần nâng từng phần này thành
   1 tab độc lập ngang hàng với phần "Tụ điện" của Bài 8B (chứ không phải lồng
   nguyên khối 2-tab của Bài 8A vào bên trong 1 tab của Bài 5). Export qua
   window.Lab8AShared = {rPart, lPart, computeR, computeL} — xem
   labs/Bai5-MachCauRLCGop.js. Vì bản thân Bài 8A ĐÃ có 2 phần cần phân biệt id
   ngay trong 1 báo cáo (không giống Bài 6A/6B mỗi bài chỉ có P='' mặc định),
   tiền tố 'r-' (điện trở) và 'l-' (cuộn dây) là BẮT BUỘC ngay cả khi dùng
   Bài 8A một mình — không có id "trần" không tiền tố ở bài này.

   LƯU Ý (rút kinh nghiệm từ vụ Bài 4 gộp PHYS100): mỗi buildXPart(mode,P)
   PHẢI đóng đủ mọi <div class="sec"> mình mở ra.

   ĐIỂM RÁP NỐI: file này chỉ dùng LabUtils.*, MQ, initMathField (engine tự
   gọi), registerLabModule() — không sửa/gọi thẳng hàm nội bộ khác của engine.
   ============================================================================ */

/* 1 dòng kết quả = 1 mục, viết liền trên 1 hàng — giống hệt resPairLine() ở
   Bai6A/6B/7 (khai báo lại cục bộ). */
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

/* Bảng 3 lần đo + hàng Trung bình, cho 2 mẫu song song (giống buildPairedTable
   của Bài 5, nhân đôi cột cho 2 mẫu) — sinh viên tự điền cả x từng lần, Δx
   từng lần (|x̄−xᵢ|, tính SAU khi có x̄) và hàng Trung bình (x̄, Δx̄). */
function buildPairedTableDual(P, keyA, labelA, keyB, labelB, unit){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  h+='<th>x<sub>'+labelA+'</sub> (mm)</th><th>Δx<sub>'+labelA+'</sub> (mm)</th>';
  h+='<th>x<sub>'+labelB+'</sub> (mm)</th><th>Δx<sub>'+labelB+'</sub> (mm)</th>';
  h+='</tr></thead><tbody>';
  [1,2,3].forEach(function(i){
    h+='<tr><td class="rl">'+i+'</td>';
    h+='<td><input data-f="'+P+keyA+'-'+i+'"></td><td class="dc"><input data-f="'+P+'d'+keyA+'-'+i+'"></td>';
    h+='<td><input data-f="'+P+keyB+'-'+i+'"></td><td class="dc"><input data-f="'+P+'d'+keyB+'-'+i+'"></td>';
    h+='</tr>';
  });
  h+='<tr class="mean"><td class="rl">Trung bình</td>';
  h+='<td><input data-f="'+P+keyA+'-tb"></td><td class="dc"><input data-f="'+P+'d'+keyA+'-tb"></td>';
  h+='<td><input data-f="'+P+keyB+'-tb"></td><td class="dc"><input data-f="'+P+'d'+keyB+'-tb"></td>';
  h+='</tr></tbody></table></div>';
  return h;
}

/* v31: bảng điền giá trị tính toán (ô vàng) — mỗi mẫu 1 hàng */
function calcTable8A(P, head, rows, sym, unit){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">'+head+'</th>';
  h+='<th><span class="ol">x</span> (mm)</th><th>Δ<span class="ol">x</span> (mm)</th>';
  h+='<th><span class="ol">'+sym+'</span> ('+unit+')</th><th>Δ<span class="ol">'+sym+'</span> ('+unit+')</th>';
  h+='</tr></thead><tbody>';
  rows.forEach(function(r){
    h+='<tr><td class="rl">'+r[1]+'</td>';
    ['xb','dxb','v','dv'].forEach(function(c){ h+='<td class="dc"><input data-f="'+P+'t-'+r[0]+'-'+c+'"></td>'; });
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

/* ---------- PHẦN 1: ĐIỆN TRỞ ---------- */
function buildRPart(mode, P){
  P = P || '';
  var grade=(mode==='grade');
  var h='';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">R — điện trở mẫu (Ω): <input data-f="'+P+'const-R" value="1000"> &nbsp;(ΔR = 5%R) &nbsp;·&nbsp; ';
  h+='l — chiều dài thước trượt (mm): <input data-f="'+P+'const-l" value="1000"> &nbsp;·&nbsp; ';
  h+='Δx dụng cụ đo (mm): <input data-f="'+P+'acc-xht" value="1"></div>';
  h+='<p class="hint">Bảng 1. Xác định điện trở — 2 điện trở mẫu R<sub>X</sub> = 680Ω và 2200Ω, mỗi mẫu đo 3 lần.</p>';
  h+=buildPairedTableDual(P,'x680','680Ω','x2200','2200Ω');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán</h2>';
  h+='<p class="hint">Tính điện trở từ vị trí cân bằng x trên thước trượt:</p>';
  h+='<p class="formula-line">Tính giá trị: R<sub>X</sub> = R·'+LabUtils.frac('x','l−x')+'</p>';
  h+='<p class="formula-line">và sai số: '+LabUtils.frac('ΔR<sub>X</sub>','R<sub>X</sub>')+' = '+LabUtils.frac('ΔR','R')+' + |'+LabUtils.frac('1','x')+' + '+LabUtils.frac('1','l−x')+'|·Δx + |−'+LabUtils.frac('1','l−x')+'|·Δl</p>';
  h+='<p class="hint">Với Δx = Δx<sub>dụng cụ</sub> + <span class="ol">Δx</span> (<span class="ol">Δx</span> lấy ở hàng "Trung bình" của Bảng 1) ; Δl = Δx<sub>dụng cụ</sub>.</p>';
  h+=LabUtils.workBlock(P+'w-r','Trình bày cách tính từng Δxᵢ = |<span class="ol">x</span> − xᵢ| (điền vào cột Δx ở Bảng 1, từng lần đo — chỉ x là số liệu đo), rồi <span class="ol">x</span>, <span class="ol">Δx</span> (hàng Trung bình) và R<sub>X</sub>, ΔR<sub>X</sub> theo công thức trên, cho cả 2 điện trở mẫu 680Ω và 2200Ω, rồi điền kết quả vào khung "Kết quả" ở mục VI bên dưới.');
  h+='<p class="hint">Bảng 1b. Giá trị tính toán — điện trở.</p>';
  h+=calcTable8A(P,'Điện trở R<sub>X</sub> (Ω)',[['x680','680'],['x2200','2200']],'R<sub>X</sub>','Ω');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">VI. Kết quả</h2>';
  h+='<p class="hint">Điện trở đo được.</p>';
  h+='<div class="resbox">';
  h+=resPairLine('R<sub>680Ω</sub> = (<span class="ol">R<sub>X</sub></span> ± ΔR<sub>X</sub>)',P+'rx680-mean',P+'rx680-derr','Ω',P+'rx680',grade);
  h+=resPairLine('R<sub>2200Ω</sub> = (<span class="ol">R<sub>X</sub></span> ± ΔR<sub>X</sub>)',P+'rx2200-mean',P+'rx2200-derr','Ω',P+'rx2200',grade);
  h+='</div>';
  h+='</div>'; /* đóng div.sec của "VI. Kết quả" — KHÔNG được quên. */

  return h;
}

/* Đối chiếu số với báo cáo mẫu Tổ 3: R=1000Ω, l=1000mm, Δx_ht=1mm.
   680Ω: x̄=409,6667 Δx̄=0,4444 → Δx=1,4444, Δl=1 → Rx=693,9582 ΔRx=40,018 (khớp)
   2200Ω: x̄=693,6667 Δx̄=0,4444 → Rx=2264,4178 ΔRx=136,005 (khớp) */
function computeRCore(F, P){
  P = P || '';
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};
  var R=num(F[P+'const-R']), l=num(F[P+'const-l']), xht=num(F[P+'acc-xht']);
  if(![R,l,xht].every(isFinite)) return out;

  function calc(key){
    var x=num(F[P+key+'-tb']), dxbar=num(F[P+'d'+key+'-tb']);
    if(![x,dxbar].every(isFinite) || x<=0 || x>=l) return null;
    var dx=xht+dxbar, dl=xht;
    var Rx=R*(x/(l-x));
    var dRx=(0.05 + Math.abs(1/x+1/(l-x))*dx + Math.abs(1/(l-x))*dl)*Rx;
    return {v:Rx, d:dRx};
  }
  var r680=calc('x680'); if(r680) out[P+'rx680']=fm(r680.v,2)+' ± '+fm(r680.d,2);
  var r2200=calc('x2200'); if(r2200) out[P+'rx2200']=fm(r2200.v,2)+' ± '+fm(r2200.d,2);
  return out;
}

/* ---------- PHẦN 2: CUỘN DÂY ---------- */
function buildLPart(mode, P){
  P = P || '';
  var grade=(mode==='grade');
  var h='';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">L<sub>n</sub> — cuộn dây mẫu (mH): <input data-f="'+P+'const-Ln" value="0.8"> &nbsp;(ΔL<sub>n</sub> = 5%L<sub>n</sub>, N=300, l=0,16m, r=0,02m) &nbsp;·&nbsp; ';
  h+='l — chiều dài thước trượt (mm): <input data-f="'+P+'const-l" value="1000"> &nbsp;·&nbsp; ';
  h+='Δx dụng cụ đo (mm): <input data-f="'+P+'acc-xht" value="1"></div>';
  h+='<p class="hint">Bảng 2. Xác định L của cuộn dây — 2 cuộn dây mẫu L<sub>X</sub> = 2mH và 9mH, mỗi mẫu đo 3 lần.</p>';
  h+=buildPairedTableDual(P,'x2mh','2mH','x9mh','9mH');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán</h2>';
  h+='<p class="hint">Tính điện cảm từ vị trí cân bằng x trên thước trượt:</p>';
  h+='<p class="formula-line">Tính giá trị: L<sub>X</sub> = L<sub>n</sub>·'+LabUtils.frac('x','l−x')+'</p>';
  h+='<p class="formula-line">và sai số: '+LabUtils.frac('ΔL<sub>X</sub>','L<sub>X</sub>')+' = '+LabUtils.frac('ΔL<sub>n</sub>','L<sub>n</sub>')+' + |'+LabUtils.frac('1','x')+' + '+LabUtils.frac('1','l−x')+'|·Δx + |−'+LabUtils.frac('1','l−x')+'|·Δl</p>';
  h+='<p class="hint">Với Δx = Δx<sub>dụng cụ</sub> + <span class="ol">Δx</span> (<span class="ol">Δx</span> lấy ở hàng "Trung bình" của Bảng 2) ; Δl = Δx<sub>dụng cụ</sub>.</p>';
  h+=LabUtils.workBlock(P+'w-l','Trình bày cách tính từng Δxᵢ = |<span class="ol">x</span> − xᵢ| (điền vào cột Δx ở Bảng 2, từng lần đo — chỉ x là số liệu đo), rồi <span class="ol">x</span>, <span class="ol">Δx</span> (hàng Trung bình) và L<sub>X</sub>, ΔL<sub>X</sub> theo công thức trên, cho cả 2 cuộn dây mẫu 2mH và 9mH, rồi điền kết quả vào khung "Kết quả" ở mục VI bên dưới.');
  h+='<p class="hint">Bảng 2b. Giá trị tính toán — cuộn cảm.</p>';
  h+=calcTable8A(P,'Cuộn cảm L<sub>X</sub> (mH)',[['x2mh','2'],['x9mh','9']],'L<sub>X</sub>','mH');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">VI. Kết quả</h2>';
  h+='<p class="hint">Điện cảm đo được.</p>';
  h+='<div class="resbox">';
  h+=resPairLine('L<sub>2mH</sub> = (<span class="ol">L<sub>X</sub></span> ± ΔL<sub>X</sub>)',P+'lx2mh-mean',P+'lx2mh-derr','mH',P+'lx2mh',grade);
  h+=resPairLine('L<sub>9mH</sub> = (<span class="ol">L<sub>X</sub></span> ± ΔL<sub>X</sub>)',P+'lx9mh-mean',P+'lx9mh-derr','mH',P+'lx9mh',grade);
  h+='</div>';
  h+='</div>'; /* đóng div.sec của "VI. Kết quả" — KHÔNG được quên. */

  return h;
}

/* Đối chiếu số với báo cáo mẫu Tổ 3: Ln=0,8mH, l=1000mm, Δx_ht=1mm.
   2mH: x̄=707,6667 Δx̄=1,1111 → Δx=2,1111, Δl=1 → Lx=1,9366 ΔLx=0,1232 (khớp)
   9mH: x̄=916,3333 Δx̄=0,4444 → Lx=8,7618 ΔLx=0,7078 (khớp) */
function computeLCore(F, P){
  P = P || '';
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};
  var Ln=num(F[P+'const-Ln']), l=num(F[P+'const-l']), xht=num(F[P+'acc-xht']);
  if(![Ln,l,xht].every(isFinite)) return out;

  function calc(key){
    var x=num(F[P+key+'-tb']), dxbar=num(F[P+'d'+key+'-tb']);
    if(![x,dxbar].every(isFinite) || x<=0 || x>=l) return null;
    var dx=xht+dxbar, dl=xht;
    var Lx=Ln*(x/(l-x));
    var dLx=(0.05 + Math.abs(1/x+1/(l-x))*dx + Math.abs(1/(l-x))*dl)*Lx;
    return {v:Lx, d:dLx};
  }
  var l2=calc('x2mh'); if(l2) out[P+'lx2mh']=fm(l2.v,4)+' ± '+fm(l2.d,4);
  var l9=calc('x9mh'); if(l9) out[P+'lx9mh']=fm(l9.v,4)+' ± '+fm(l9.d,4);
  return out;
}

function buildLab8ADoc(mode){
  LabUtils.setMode(mode);
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý II — Bài 8A</p>';
  h+='<h1 class="dhead">Mạch cầu đo R, L, C</h1>';
  h+='<p class="dsub">R, L, C measuring bridge</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II–VI. Đo và tính toán</h2>';
  h+='<div class="mat-tabs">';
  h+='<button class="mat-tab active" data-mat="r">1. Điện trở</button>';
  h+='<button class="mat-tab" data-mat="l">2. Cuộn dây</button>';
  h+='</div>';
  h+='<div class="mat-panel active" data-matp="r">'+buildRPart(mode,'r-')+'</div>';
  h+='<div class="mat-panel" data-matp="l">'+buildLPart(mode,'l-')+'</div>';
  h+='</div></div>';
  return h;
}

function computeLab8A(F){
  return Object.assign({}, computeRCore(F,'r-'), computeLCore(F,'l-'));
}

/* Export cho Bài 5 gộp (PHYS100) dùng lại — xem đầu file. */
window.Lab8AShared = { rPart: buildRPart, lPart: buildLPart, computeR: computeRCore, computeL: computeLCore };

registerLabModule('PHYS102', 9, {
  title:'Mạch cầu đo R, L, C (Bài 8A)',
  buildDoc: buildLab8ADoc,
  compute: computeLab8A
});
})();
