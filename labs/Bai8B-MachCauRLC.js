(function(){
/* ============================================================================
   labs/Bai8B-MachCauRLC.js
   Bài 8B — Mạch cầu đo R, L, C: phần Tụ điện (PHYS102 — Vật lý II)

   Công thức đối chiếu theo tài liệu "PHYS 102 Guidelines for experiment's
   report.docx" (mục Bài 8B) VÀ kiểm chứng bằng số với báo cáo mẫu thật
   "Group 3 — Experiment Report of General Physic II.pdf" (Tổ 3) — khớp gần
   như tuyệt đối (xem chú thích ở computeC() bên dưới).

   Cùng kiểu mạch cầu dây trượt như Bài 8A (đo x, lặp 3 lần, lấy trung bình —
   xem buildPairedTableDual() ở Bai8A-MachCauRLC.js, khai báo lại cục bộ ở
   đây vì các file lab không import chéo nhau), NHƯNG công thức Cx là NGHỊCH
   ĐẢO x/(l−x) so với Rx/Lx của Bài 8A (đúng bản chất mạch cầu tụ điện):

   Tính giá trị: Cx = Cn·(l−x)/x
   và sai số:    ΔCx/Cx = ΔCn/Cn + |1/(l−x) − 1/x|·Δx + |1/(l−x)|·Δl
   Với: Cn = 47 nF ± 5% (tụ điện chuẩn) ; Δl = Δx_ht ; Δx = Δx_ht + Δx̄.

   ĐÃ kiểm chứng bằng số của Tổ 3: Cn=47nF, l=1000mm, x̄(10nF)=831,6667mm,
   Δx̄=0,4444mm, Δx_ht=1mm → Cx=9,513nF, ΔCx=0,597nF (khớp báo cáo mẫu); tương
   tự x̄(100nF)=328,3333mm → Cx=96,147nF, ΔCx=5,166nF (khớp báo cáo mẫu) — xem
   chi tiết phép tính tay đầy đủ trong computeC().

   Bài 8B chỉ có 1 phần (tụ điện) nên KHÔNG cần .mat-tabs khi dùng độc lập —
   khác Bài 8A (có 2 phần: điện trở, cuộn dây). Dùng chung 1 tiền tố id P mặc
   định '' (giữ id trần cho bản PHYS102 độc lập, giống quy ước P='' của Bài
   6A/6B) để Bài 5 gộp (PHYS100, 8A+8B ghép lại) gọi lại với P='c-' làm tab
   thứ 3 ngang hàng "Điện trở"/"Cuộn dây" của Bài 8A — xem
   labs/Bai5-MachCauRLCGop.js. Export qua window.Lab8BShared = {cPart,
   computeC}.

   LƯU Ý (rút kinh nghiệm từ vụ Bài 4 gộp PHYS100): buildCPart(mode,P) PHẢI
   đóng đủ mọi <div class="sec"> mình mở ra.

   ĐIỂM RÁP NỐI: file này chỉ dùng LabUtils.*, MQ, initMathField (engine tự
   gọi), registerLabModule() — không sửa/gọi thẳng hàm nội bộ khác của engine.
   ============================================================================ */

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

function buildPairedTableDual(P, keyA, labelA, keyB, labelB){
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
function calcTable8B(P, head, rows, sym, unit){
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

/* ---------- Tụ điện ---------- */
function buildCPart(mode, P){
  P = P || '';
  var grade=(mode==='grade');
  var h='';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">C<sub>n</sub> — tụ điện mẫu (nF): <input data-f="'+P+'const-Cn" value="47"> &nbsp;(ΔC<sub>n</sub> = 5%C<sub>n</sub>) &nbsp;·&nbsp; ';
  h+='l — chiều dài thước trượt (mm): <input data-f="'+P+'const-l" value="1000"> &nbsp;·&nbsp; ';
  h+='Δx dụng cụ đo (mm): <input data-f="'+P+'acc-xht" value="1"></div>';
  h+='<p class="hint">Bảng 3. Xác định C của tụ điện — 2 tụ điện mẫu C<sub>X</sub> = 10nF và 100nF, mỗi mẫu đo 3 lần.</p>';
  h+=buildPairedTableDual(P,'x10nf','10nF','x100nf','100nF');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán</h2>';
  h+='<p class="hint">Tính điện dung từ vị trí cân bằng x trên thước trượt (LƯU Ý: công thức tụ điện lấy (l−x)/x — nghịch đảo so với công thức điện trở/cuộn dây):</p>';
  h+='<p class="formula-line">Tính giá trị: C<sub>X</sub> = C<sub>n</sub>·'+LabUtils.frac('l−x','x')+'</p>';
  h+='<p class="formula-line">và sai số: '+LabUtils.frac('ΔC<sub>X</sub>','C<sub>X</sub>')+' = '+LabUtils.frac('ΔC<sub>n</sub>','C<sub>n</sub>')+' + |'+LabUtils.frac('1','l−x')+' − '+LabUtils.frac('1','x')+'|·Δx + |'+LabUtils.frac('1','l−x')+'|·Δl</p>';
  h+='<p class="hint">Với Δx = Δx<sub>dụng cụ</sub> + <span class="ol">Δx</span> (<span class="ol">Δx</span> lấy ở hàng "Trung bình" của Bảng 3) ; Δl = Δx<sub>dụng cụ</sub>.</p>';
  h+=LabUtils.workBlock(P+'w-c','Trình bày cách tính từng Δxᵢ = |<span class="ol">x</span> − xᵢ| (điền vào cột Δx ở Bảng 3, từng lần đo — chỉ x là số liệu đo), rồi <span class="ol">x</span>, <span class="ol">Δx</span> (hàng Trung bình) và C<sub>X</sub>, ΔC<sub>X</sub> theo công thức trên, cho cả 2 tụ điện mẫu 10nF và 100nF, rồi điền kết quả vào khung "Kết quả" ở mục VI bên dưới.');
  h+='<p class="hint">Bảng 4. Giá trị tính toán — tụ điện.</p>';
  h+=calcTable8B(P,'Tụ điện C<sub>X</sub> (nF)',[['x10nf','10'],['x100nf','100']],'C<sub>X</sub>','nF');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">VI. Kết quả</h2>';
  h+='<p class="hint">Điện dung đo được.</p>';
  h+='<div class="resbox">';
  h+=resPairLine('C<sub>10nF</sub> = (<span class="ol">C<sub>X</sub></span> ± ΔC<sub>X</sub>)',P+'cx10nf-mean',P+'cx10nf-derr','nF',P+'cx10nf',grade);
  h+=resPairLine('C<sub>100nF</sub> = (<span class="ol">C<sub>X</sub></span> ± ΔC<sub>X</sub>)',P+'cx100nf-mean',P+'cx100nf-derr','nF',P+'cx100nf',grade);
  h+='</div>';
  h+='</div>'; /* đóng div.sec của "VI. Kết quả" — KHÔNG được quên. */

  return h;
}

/* Đối chiếu số với báo cáo mẫu Tổ 3: Cn=47nF, l=1000mm, Δx_ht=1mm.
   10nF: x̄=831,6667 Δx̄=0,4444 → Δx=1,4444, Δl=1 → Cx=9,513 ΔCx=0,597 (khớp)
   100nF: x̄=328,3333 Δx̄=0,4444 → Cx=96,147 ΔCx=5,166 (khớp) */
function computeCCore(F, P){
  P = P || '';
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};
  var Cn=num(F[P+'const-Cn']), l=num(F[P+'const-l']), xht=num(F[P+'acc-xht']);
  if(![Cn,l,xht].every(isFinite)) return out;

  function calc(key){
    var x=num(F[P+key+'-tb']), dxbar=num(F[P+'d'+key+'-tb']);
    if(![x,dxbar].every(isFinite) || x<=0 || x>=l) return null;
    var dx=xht+dxbar, dl=xht;
    var Cx=Cn*((l-x)/x);
    var dCx=(0.05 + Math.abs(1/(l-x)-1/x)*dx + Math.abs(1/(l-x))*dl)*Cx;
    return {v:Cx, d:dCx};
  }
  var c10=calc('x10nf'); if(c10) out[P+'cx10nf']=fm(c10.v,3)+' ± '+fm(c10.d,3);
  var c100=calc('x100nf'); if(c100) out[P+'cx100nf']=fm(c100.v,3)+' ± '+fm(c100.d,3);
  return out;
}

function buildLab8BDoc(mode){
  LabUtils.setMode(mode);
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý II — Bài 8B</p>';
  h+='<h1 class="dhead">Mạch cầu đo R, L, C</h1>';
  h+='<p class="dsub">R, L, C measuring bridge</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+=buildCPart(mode, '');

  h+='</div>';
  return h;
}

function computeLab8B(F){ return computeCCore(F, ''); }

/* Export cho Bài 5 gộp (PHYS100) dùng lại — xem đầu file. */
window.Lab8BShared = { cPart: buildCPart, computeC: computeCCore };

registerLabModule('PHYS102', 10, {
  title:'Mạch cầu đo R, L, C (Bài 8B)',
  buildDoc: buildLab8BDoc,
  compute: computeLab8B
});
})();
