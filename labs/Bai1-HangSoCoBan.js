/* ============================================================================
   labs/Bai1-HangSoCoBan.js
   Bài 1 — Đo các hằng số cơ bản: chiều dài, khối lượng
   Dùng chung cho 2 môn: PHYS101 (Vật lý I) và PHYS100 (Vật lý Đại cương)
   — cùng 1 nội dung bài, chỉ khác dòng tiêu đề ghi tên môn.

   Công thức đối chiếu theo tài liệu HD_TN_Ly_I.pdf (mục III.1):
     x̄  = (x1+x2+x3)/3
     Δxi = |x̄ − xi|
     Δx̄  = (Δx1+Δx2+Δx3)/3
     Δx  = (Δx)dụng_cụ + Δx̄
     V̄  = ā·b̄·c̄            ρ̄ = m̄/V̄
     ΔV/V̄ = Δa/ā + Δb/b̄ + Δc/c̄
     Δρ/ρ̄ = Δm/m̄ + ΔV/V̄

   ĐIỂM RÁP NỐI: file này chỉ được phép dùng các hàm/biến toàn cục do hệ thống
   lõi cung cấp — LabUtils.*, MQ, initMathField (do initDoc() trong engine tự
   gọi, file này không cần đụng tới), và registerLabModule(). Không được sửa
   hoặc gọi thẳng các hàm nội bộ khác của engine.
   ============================================================================ */

var QTY_BAI1 = [
  {k:'a', u:'10⁻³ m'},
  {k:'b', u:'10⁻³ m'},
  {k:'c', u:'10⁻³ m'},
  {k:'m', u:'10⁻³ kg'}
];

function buildMatPanel_Bai1(cfg){
  var id=cfg.id, h='';
  h+='<div class="instr"><b>Bảng '+cfg.no+'</b> — Độ chính xác của '+cfg.instr+': ';
  h+='Δa<sub>ht</sub> = Δb<sub>ht</sub> = Δc<sub>ht</sub> = <input data-f="'+id+'-accL" value="'+cfg.accL+'"> (mm); ';
  h+='(Δm)<sub>ht</sub> = <input data-f="'+id+'-accM" value="'+cfg.accM+'"> (g)</div>';

  h+='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  QTY_BAI1.forEach(function(q){ h+='<th class="q">'+q.k+' ('+q.u+')</th><th>Δ'+q.k+' ('+q.u+')</th>'; });
  h+='</tr></thead><tbody>';
  [1,2,3].forEach(function(i){
    h+='<tr><td class="rl">'+i+'</td>';
    QTY_BAI1.forEach(function(q){ h+='<td><input data-f="'+id+'-'+q.k+i+'"></td><td class="dc"><input data-f="'+id+'-d'+q.k+i+'"></td>'; });
    h+='</tr>';
  });
  h+='<tr class="mean"><td class="rl">Trung bình</td>';
  QTY_BAI1.forEach(function(q){ h+='<td><input data-f="'+id+'-'+q.k+'tb"></td><td class="dc"><input data-f="'+id+'-d'+q.k+'tb"></td>'; });
  h+='</tr></tbody></table></div>';

  h+='<h3 class="sub-title">III.'+cfg.no+' Tính toán và xử lí số liệu</h3>';

  h+='<div class="subsub">a) Các giá trị trung bình</div>';
  h+=LabUtils.workBlock(id+'-w-mean','Trình bày cách tính các giá trị trung bình (<span class="ol">a</span>, <span class="ol">b</span>, <span class="ol">c</span>, <span class="ol">m</span>, <span class="ol">V</span>, <span class="ol">ρ</span>): viết công thức, thế số, tính kết quả.');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — giá trị trung bình</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem(id+'-mean-V','<span class="ol">V</span> =','10⁻⁹ m³')+LabUtils.cpItem(id+'-mean-rho','<span class="ol">ρ</span> =','kg/m³');
  h+='</div></div>';
  h+='<p class="hint"><span class="ol">a</span>, <span class="ol">b</span>, <span class="ol">c</span>, <span class="ol">m</span> đã điền ở hàng "Trung bình" của bảng trên nên không lặp lại ở đây.</p>';

  h+='<div class="subsub">b) Các giá trị sai số</div>';
  h+=LabUtils.workBlock(id+'-w-err','Trình bày cách tính sai số của từng đại lượng a, b, c, m: sai số tuyệt đối từng lần đo, sai số trung bình, sai số toàn phần.');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — sai số trung bình</div><div class="'+LabUtils.cpGridClass()+'">';
  QTY_BAI1.forEach(function(q){ h+=LabUtils.cpItem(id+'-dmean-'+q.k,'<span class="ol">Δ'+q.k+'</span> =',q.u); });
  h+='</div></div>';
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — sai số toàn phần</div><div class="'+LabUtils.cpGridClass()+'">';
  QTY_BAI1.forEach(function(q){ h+=LabUtils.cpItem(id+'-dfull-'+q.k,'Δ'+q.k+' =',q.u); });
  h+='</div></div>';

  h+=LabUtils.workBlock(id+'-w-Vrho','Trình bày cách tính sai số của thể tích và khối lượng riêng ('+LabUtils.frac('ΔV','<span class="ol">V</span>')+', '+LabUtils.frac('Δρ','<span class="ol">ρ</span>')+' và suy ra ΔV, Δρ).');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — sai số V và ρ</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem(id+'-dV','ΔV =','10⁻⁹ m³')+LabUtils.cpItem(id+'-drho','Δρ =','kg/m³');
  h+='</div></div>';

  h+='<div class="subsub">c) Ghi kết quả</div><div class="resbox">';
  h+='<div class="resline"><span class="rt">V = <span class="ol">V</span> ± ΔV =</span><div class="cpf mf" data-mf="'+id+'-res-V"></div><input class="cpu" data-f="'+id+'-res-V-u" value="10⁻⁹ m³">'
    +(LAB_MODE==='grade'?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="'+id+'-res-V">—</span></span>':'')+'</div>';
  h+='<div class="resline"><span class="rt">ρ = <span class="ol">ρ</span> ± Δρ =</span><div class="cpf mf" data-mf="'+id+'-res-rho"></div><input class="cpu" data-f="'+id+'-res-rho-u" value="kg/m³">'
    +(LAB_MODE==='grade'?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="'+id+'-res-rho">—</span></span>':'')+'</div>';
  h+='</div>';
  return h;
}

/* courseLabel: 'Vật lý I' cho PHYS101, 'Vật lý Đại cương' cho PHYS100 — chỉ đổi
   dòng tiêu đề đầu báo cáo, mọi phần còn lại giống hệt nhau. */
function buildLab1Doc(mode, courseLabel){
  LabUtils.setMode(mode);
  var label = courseLabel || 'Vật lý';
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm '+label+' — Bài 1</p>';
  h+='<h1 class="dhead">Đo các hằng số cơ bản: chiều dài, khối lượng</h1>';
  h+='<p class="dsub">Measurement of basic constants: length, weight</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu &amp; III. Tính toán, xử lí số liệu</h2>';
  h+='<div class="mat-tabs"><button class="mat-tab active" data-mat="nhom">1. Khối nhôm (Al) — thước kẹp</button>';
  h+='<button class="mat-tab" data-mat="dong">2. Khối đồng (Cu) — thước panme</button></div>';
  h+='<div class="mat-panel active" data-matp="nhom">'+buildMatPanel_Bai1({id:'nhom',no:1,instr:'thước kẹp',accL:'0.05',accM:'0.01'})+'</div>';
  h+='<div class="mat-panel" data-matp="dong">'+buildMatPanel_Bai1({id:'dong',no:2,instr:'thước panme',accL:'0.01',accM:'0.01'})+'</div>';
  h+='</div></div>';
  return h;
}

/* --------- Công thức đối chiếu ---------
   Đơn vị: a,b,c (10⁻³ m); m (10⁻³ kg); V (10⁻⁹ m³); ρ (kg/m³) */
function computeMat_Bai1(F, id){
  var num = LabUtils.num;
  var acc = { L: num(F[id+'-accL']), M: num(F[id+'-accM']) };
  var out = {};
  ['a','b','c','m'].forEach(function(k){
    var v=[num(F[id+'-'+k+'1']), num(F[id+'-'+k+'2']), num(F[id+'-'+k+'3'])];
    var mean=(v[0]+v[1]+v[2])/3;
    var dev=v.map(function(x){ return Math.abs(mean-x); });
    var dmean=(dev[0]+dev[1]+dev[2])/3;
    var ht=(k==='m') ? acc.M : acc.L;
    out[k]={vals:v, mean:mean, dev:dev, dmean:dmean, dfull:ht+dmean};
  });
  var V = out.a.mean*out.b.mean*out.c.mean;
  var rho = (out.m.mean/V)*1e6;
  var relV = out.a.dfull/out.a.mean + out.b.dfull/out.b.mean + out.c.dfull/out.c.mean;
  var dV = relV*V;
  var relRho = out.m.dfull/out.m.mean + relV;
  var dRho = relRho*rho;
  out.V=V; out.rho=rho; out.dV=dV; out.dRho=dRho;
  return out;
}
function computeLab1(F){
  var fm = LabUtils.fm;
  var out={};
  ['nhom','dong'].forEach(function(id){
    var c;
    try{ c=computeMat_Bai1(F,id); }catch(e){ return; }
    out[id+'-mean-V']=fm(c.V,5);
    out[id+'-mean-rho']=fm(c.rho,2);
    ['a','b','c','m'].forEach(function(k){
      out[id+'-dmean-'+k]=fm(c[k].dmean,5);
      out[id+'-dfull-'+k]=fm(c[k].dfull,5);
    });
    out[id+'-dV']=fm(c.dV,5);
    out[id+'-drho']=fm(c.dRho,2);
    out[id+'-res-V']=fm(c.V,2)+' ± '+fm(c.dV,2);
    out[id+'-res-rho']=fm(c.rho,2)+' ± '+fm(c.dRho,2);
  });
  return out;
}

/* --------- Đăng ký module — dùng chung 1 nội dung cho 2 môn --------- */
registerLabModule('PHYS101', 1, {
  title: 'Đo các hằng số cơ bản: chiều dài, khối lượng',
  buildDoc: function(mode){ return buildLab1Doc(mode, 'Vật lý I'); },
  compute: computeLab1
});
registerLabModule('PHYS100', 1, {
  title: 'Đo các hằng số cơ bản: chiều dài, khối lượng',
  buildDoc: function(mode){ return buildLab1Doc(mode, 'Vật lý Đại cương'); },
  compute: computeLab1
});
