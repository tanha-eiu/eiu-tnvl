(function(){
/* ============================================================================
   labs/Bai12-GiaoThoaAnhSang.js
   Bài 12 — Giao thoa ánh sáng (lưỡng lăng kính Fresnel) (PHYS103 — Vật lý III)

   Công thức + số liệu kiểm chứng lấy từ "PHYSICS III — Guidelines for
   experiment's reports" (tài liệu tự có sẵn 1 bộ số liệu mẫu tính đầy đủ,
   trang 21–24, cùng kiểu Bài 9/10A/10B/11 — không cần báo cáo mẫu riêng).

   Phương pháp: dùng 1 thấu kính phụ (f=300mm) để đo khoảng cách B, b giữa
   2 ảnh của lưỡng lăng kính Fresnel, suy ra khoảng cách 2 điểm sáng ảo d và
   khoảng cách a từ 2 điểm sáng ảo đến màn quan sát vân giao thoa; rồi bỏ
   thấu kính phụ ra, đo bề rộng p của n=10 vân sáng liên tiếp trên màn, suy
   ra bước sóng λ.

   III.1 — Tính d (khoảng cách 2 điểm sáng ảo) và sai số:
     d = B·f/(b−f)
     Δd/d̄ = ΔB_ht/B̄ + |1/f + 1/(b̄−f)|·Δf_ht + |1/(b̄−f)|·Δb_ht     (tương đối)
     Δd = Δd_ht + Δd̄ (ngẫu nhiên, Δd̄=Σ|d̄−dᵢ|/3)

   III.2 — Tính g và a (g: khoảng cách ảnh thật của thấu kính phụ đến lưỡng
   lăng kính; a = g+b: khoảng cách 2 điểm sáng ảo đến màn quan sát vân):
     g = b·f/(b−f) ;  a = g+b
     Δg/ḡ = |1/b̄ − 1/(b̄−f)|·Δb_ht + |1/f + 1/(b̄−f)|·Δf_ht          (tương đối)
     Δg = Δg_ht + Δḡ (ngẫu nhiên) ;  Δa = Δb_ht + Δg

   III.3 — Tính bước sóng λ:
     λ = p·d/(n·a)   (n=10 vân sáng liên tiếp — hằng số phương pháp, cố định)
     Δλ/λ̄ = Δp/p̄ + Δd/d̄ + Δa/ā
     Δp = Δp_ht (cấp chính xác thước kẹp) + Δp̄ (ngẫu nhiên, Δp̄=Σ|p̄−pᵢ|/3)
     λ tính bằng mm rồi đổi ra nm (×10⁶).

   f=(300±15)mm ; ΔB_ht=0,05mm ; Δb_ht=1mm ; Δp_ht=0,05mm (cấp chính xác
   thước kẹp) — các giá trị này lấy từ chính tài liệu hướng dẫn, cho phép
   sửa vì phụ thuộc bộ dụng cụ thực tế của phòng thí nghiệm.

   ĐÃ kiểm chứng bằng số của tài liệu mẫu (B=[27,25;27,2;27,3]mm,
   b=[4170;4180;4160]mm, p=[13,05;13,30;13,20]mm) — khớp TUYỆT ĐỐI:
     d̄=2,112419 , Δd=0,124458 (mm)
     ḡ=323,255917 , ā=4493,255917 , Δa=18,461831 (mm)
     p̄=13,183333 , Δp=0,138889 (mm)
     λ̄=619,789398nm , Δλ=45,592491nm → (620 ± 46) nm — khớp đúng kết quả cuối
     tài liệu ghi ở trang 24.

   Theo yêu cầu: mục III.1/III.2/III.3 mỗi mục có 1 ô workBlock riêng để sinh
   viên trình bày công thức/cách tính (KHÔNG gộp chung 1 ô).

   Theo yêu cầu sau: bảng số liệu TÁCH làm 2 bảng riêng — Bảng A (B, b — 3
   lần đo) và Bảng B (p, Δp — 3 lần đo + dòng Trung bình). Cột Δp ở Bảng B là
   SINH VIÊN TỰ TÍNH (|p̄−pᵢ|), ungraded từng ô, giống quy ước cột X/ΔX ở
   Bài 11 — compute() chỉ dùng cột p thô (p-1/p-2/p-3) để tính lại khung "Kết
   quả" cuối mục 3, không đọc các cột dp-1..3, p-tb, dp-tb (chỉ để luyện tập).

   ĐIỂM RÁP NỐI: dùng LabUtils.*, registerLabModule(). Không có đồ thị, không
   cần afterRender. Numeric labNo=13.
   ============================================================================ */

var N_VAN = 10; // số vân sáng liên tiếp đo p — hằng số phương pháp, cố định theo tài liệu

function resPairLine(id, label, unit, calcKey, grade){
  var h='<div class="resline"><span class="rt">'+label+' = (<span class="ol">'+id.short+'</span> ± Δ'+id.short+') =</span>';
  h+='<div class="cpf mf" data-mf="'+id.mean+'"></div><span class="rt" style="min-width:0;">±</span><div class="cpf mf" data-mf="'+id.err+'"></div>';
  h+='<input class="cpu" data-f="'+id.mean+'-u" value="'+unit+'">';
  if(grade) h+='<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="'+calcKey+'">—</span></span>';
  h+='</div>';
  return h;
}

function buildBangAB(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  h+='<th>B (mm)</th><th>b (mm)</th><th>d (mm)</th><th>Δd (mm)</th></tr></thead><tbody>';
  for(var i=1;i<=3;i++){
    h+='<tr><td class="rl">'+i+'</td>';
    h+='<td><input data-f="B-'+i+'"></td>';
    h+='<td><input data-f="b-'+i+'"></td>';
    /* v31: d, Δd là cột tính toán (vàng) — không phải số liệu thô */
    h+='<td class="dc"><input data-f="d-'+i+'"></td>';
    h+='<td class="dc"><input data-f="dd-'+i+'"></td>';
    h+='</tr>';
  }
  h+='<tr class="mean"><td class="rl">Trung bình</td><td></td><td></td>';
  h+='<td class="dc"><input data-f="d-tb"></td><td class="dc"><input data-f="dd-tb"></td></tr>';
  h+='</tbody></table></div>';
  return h;
}

function buildBangP(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  h+='<th>p (mm)</th><th>Δp (mm)</th></tr></thead><tbody>';
  for(var i=1;i<=3;i++){
    h+='<tr><td class="rl">'+i+'</td>';
    h+='<td><input data-f="p-'+i+'"></td>';
    h+='<td><input data-f="dp-'+i+'"></td>';
    h+='</tr>';
  }
  h+='<tr class="mean"><td class="rl">Trung bình</td>';
  h+='<td><input data-f="p-tb"></td><td><input data-f="dp-tb"></td>';
  h+='</tr></tbody></table></div>';
  return h;
}

function buildLab12Doc(mode){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý III — Bài 12</p>';
  h+='<h1 class="dhead">Giao thoa ánh sáng</h1>';
  h+='<p class="dsub">Interference of light</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<p class="hint">A. Dùng 1 thấu kính phụ f=300mm đo khoảng cách B (giữa 2 ảnh điểm sáng qua thấu kính) và b (từ thấu kính đến màn); ví dụ minh họa: d=B·f/(b−f).</p>';
  h+=buildBangAB();
  h+='<div class="instr">Tiêu cự thấu kính phụ: f = <input data-f="f-val" value="300" style="width:56px;">mm , Δf<sub>ht</sub> = <input data-f="f-dht" value="15" style="width:44px;">mm</div>';
  h+='<div class="instr">Cấp chính xác dụng cụ: ΔB<sub>ht</sub> = <input data-f="B-dht" value="0.05" style="width:50px;">mm , Δb<sub>ht</sub> = <input data-f="b-dht" value="1" style="width:44px;">mm</div>';
  h+='<p class="hint">B. Bỏ thấu kính phụ ra, đo bề rộng p của '+N_VAN+' vân sáng liên tiếp trên màn bằng thước kẹp (mỗi p là khoảng cách giữa '+N_VAN+' khoảng vân sáng liên tiếp). Cột Δp sinh viên tự tính (|<span class="ol">p</span>−pᵢ|, hệ thống không tự điền hộ).</p>';
  h+=buildBangP();
  h+='<div class="instr">Cấp chính xác thước kẹp: Δp<sub>ht</sub> = <input data-f="p-dht" value="0.05" style="width:50px;">mm &nbsp;·&nbsp; Số vân sáng liên tiếp: n = '+N_VAN+' (cố định theo phương pháp).</div></div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán</h2>';

  h+='<h3 class="sub-title">1. Tính khoảng cách hai điểm sáng cho bởi lưỡng lăng kính Fresnel (d) và sai số</h3>';
  h+='<p class="formula-line">Tính giá trị: d = '+LabUtils.frac('B·f','b−f')+' &nbsp; ; &nbsp; sai số: '+LabUtils.frac('Δd','<span class="ol">d</span>')+' = '+LabUtils.frac('ΔB<sub>ht</sub>','<span class="ol">B</span>')+' + |'+LabUtils.frac('1','f')+' + '+LabUtils.frac('1','b−f')+'|Δf<sub>ht</sub> + |'+LabUtils.frac('1','b−f')+'|Δb<sub>ht</sub></p>';
  h+='<p class="hint">Dùng <span class="ol">B</span>, <span class="ol">b</span> (trung bình 3 lần đo) trong công thức sai số hệ thống trên; cộng thêm sai số ngẫu nhiên <span class="ol">Δd</span>=Σ|<span class="ol">d</span>−dᵢ|/3 để được Δd tổng.</p>';
  h+=LabUtils.workBlock('w-d','Trình bày cách tính d cho từng lần đo (d₁, d₂, d₃), <span class="ol">d</span>, và sai số Δd (hệ thống + ngẫu nhiên) rồi điền kết quả vào khung "Kết quả" bên dưới.');
  h+='<div class="resbox">';
  h+=resPairLine({short:'d',mean:'res-d-mean',err:'res-d-derr'}, 'd', 'mm', 'res-d', grade);
  h+='</div>';

  h+='<h3 class="sub-title">2. Tính g và a</h3>';
  h+='<p class="formula-line">Tính giá trị: g = '+LabUtils.frac('b·f','b−f')+' &nbsp; ; &nbsp; a = g + b</p>';
  h+='<p class="formula-line">và sai số: '+LabUtils.frac('Δg','<span class="ol">g</span>')+' = |'+LabUtils.frac('1','<span class="ol">b</span>')+' − '+LabUtils.frac('1','<span class="ol">b</span>−f')+'|Δb<sub>ht</sub> + |'+LabUtils.frac('1','f')+' + '+LabUtils.frac('1','<span class="ol">b</span>−f')+'|Δf<sub>ht</sub> &nbsp; ; &nbsp; Δa = Δb<sub>ht</sub> + Δg</p>';
  h+='<p class="hint">Dùng <span class="ol">b</span> (trung bình 3 lần đo) trong công thức sai số hệ thống trên; cộng thêm sai số ngẫu nhiên Δḡ=Σ|ḡ−gᵢ|/3 để được Δg tổng, rồi suy ra Δa.</p>';
  h+=LabUtils.workBlock('w-a','Trình bày cách tính g₁,g₂,g₃, ḡ, a₁,a₂,a₃, ā và sai số Δa rồi điền kết quả vào khung "Kết quả" bên dưới.');
  h+='<div class="resbox">';
  h+=resPairLine({short:'a',mean:'res-a-mean',err:'res-a-derr'}, 'a', 'mm', 'res-a', grade);
  h+='</div>';

  h+='<h3 class="sub-title">3. Tính bước sóng λ</h3>';
  h+='<p class="formula-line">Tính giá trị: λ = '+LabUtils.frac('p·d','n·a')+' &nbsp; ; &nbsp; sai số: '+LabUtils.frac('Δλ','<span class="ol">λ</span>')+' = '+LabUtils.frac('Δp','<span class="ol">p</span>')+' + '+LabUtils.frac('Δd','<span class="ol">d</span>')+' + '+LabUtils.frac('Δa','<span class="ol">a</span>')+'</p>';
  h+='<p class="hint">Δp = Δp<sub>ht</sub> (cấp chính xác thước kẹp) + <span class="ol">Δp</span> (ngẫu nhiên, <span class="ol">Δp</span>=Σ|<span class="ol">p</span>−pᵢ|/3). Kết quả λ đổi ra nm (1mm = 10⁶nm).</p>';
  h+=LabUtils.workBlock('w-lambda','Trình bày cách tính <span class="ol">p</span>, Δp, <span class="ol">λ</span> và Δλ rồi điền kết quả (Kết quả cuối) vào khung bên dưới.');
  h+='<div class="resbox">';
  h+=resPairLine({short:'λ',mean:'res-lambda-mean',err:'res-lambda-derr'}, 'λ', 'nm', 'res-lambda', grade);
  h+='</div>';

  h+='</div></div>';
  return h;
}

/* --------- Công thức đối chiếu ---------
   ĐÃ kiểm chứng bằng số tài liệu mẫu — khớp TUYỆT ĐỐI:
   d̄=2,112419±0,124458(mm) ; ḡ=323,255917 , ā=4493,255917±18,461831(mm) ;
   p̄=13,183333±0,138889(mm) ; λ̄=619,789398nm±45,592491nm → (620±46)nm. */
function computeLab12(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};

  var f=num(F['f-val']), fDht=num(F['f-dht']);
  var BDht=num(F['B-dht']), bDht=num(F['b-dht']), pDht=num(F['p-dht']);
  if(![f,fDht,BDht,bDht,pDht].every(isFinite)) return out;

  var B=[], b=[], p=[];
  for(var i=1;i<=3;i++){ B.push(num(F['B-'+i])); b.push(num(F['b-'+i])); p.push(num(F['p-'+i])); }
  if(!B.every(isFinite) || !b.every(isFinite) || !p.every(isFinite)) return out;

  var Bbar=B.reduce(function(a,x){return a+x;},0)/3;
  var bbar=b.reduce(function(a,x){return a+x;},0)/3;
  var pbar=p.reduce(function(a,x){return a+x;},0)/3;

  // 1. d = B·f/(b−f)
  var d=B.map(function(Bi,idx){ return Bi*f/(b[idx]-f); });
  if(!d.every(isFinite)) return out;
  var dbar=d.reduce(function(a,x){return a+x;},0)/3;
  var dRandom=d.reduce(function(a,x){return a+Math.abs(dbar-x);},0)/3;
  var relD = BDht/Bbar + Math.abs(1/f + 1/(bbar-f))*fDht + Math.abs(1/(bbar-f))*bDht;
  var dHt = relD*dbar;
  var dErr = dHt + dRandom;

  // 2. g = b·f/(b−f) ; a = g+b
  var g=b.map(function(bi){ return bi*f/(bi-f); });
  if(!g.every(isFinite)) return out;
  var gbar=g.reduce(function(a,x){return a+x;},0)/3;
  var gRandom=g.reduce(function(a,x){return a+Math.abs(gbar-x);},0)/3;
  var relG = Math.abs(1/bbar - 1/(bbar-f))*bDht + Math.abs(1/f + 1/(bbar-f))*fDht;
  var gHt = relG*gbar;
  var gErr = gHt + gRandom;
  var aArr=g.map(function(gi,idx){ return gi+b[idx]; });
  var abar=aArr.reduce(function(a,x){return a+x;},0)/3;
  var aErr = bDht + gErr;

  // 3. p, λ
  var pRandom=p.reduce(function(a,x){return a+Math.abs(pbar-x);},0)/3;
  var pErr = pDht + pRandom;
  var lambdaMm = pbar*dbar/(N_VAN*abar);
  if(!isFinite(lambdaMm)) return out;
  var relLambda = pErr/pbar + dErr/dbar + aErr/abar;
  var lambdaNm = lambdaMm*1e6;
  var lambdaErrNm = relLambda*lambdaNm;

  out['res-d-mean']=fm(dbar,2);
  out['res-d-derr']=fm(dErr,2);
  out['res-d']=fm(dbar,2)+' ± '+fm(dErr,2);

  out['res-a-mean']=fm(abar,1);
  out['res-a-derr']=fm(aErr,1);
  out['res-a']=fm(abar,1)+' ± '+fm(aErr,1);

  out['res-lambda-mean']=fm(lambdaNm,0);
  out['res-lambda-derr']=fm(lambdaErrNm,0);
  out['res-lambda']=fm(lambdaNm,0)+' ± '+fm(lambdaErrNm,0);

  return out;
}

registerLabModule('PHYS103', 13, {
  title:'Giao thoa ánh sáng (Bài 12)',
  buildDoc: buildLab12Doc,
  compute: computeLab12
});
})();
