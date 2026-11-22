
/* Bọc IIFE để cô lập biến/hàm cục bộ của file này (đặc biệt là parseFrac) khỏi
   các file bài khác — vì mọi file lab được nạp bằng <script src> riêng biệt
   nhưng CÙNG chung 1 global scope của trang, nên hàm `function parseFrac(){}`
   khai báo ở top-level TRƯỚC ĐÂY thực chất ghi đè lẫn nhau giữa các file (file
   nạp SAU thắng) — đã xác nhận: parseFrac của Bài 5 (nạp sau) từng đè mất bản
   2 tham số của Bài 3, khiến Δφ mặc định "π/36" của Bài 3 tính ra NaN. IIFE giữ
   nguyên toàn bộ code bên trong không đổi — chỉ ngăn rò rỉ ra ngoài; mọi thứ vẫn
   truy cập bình thường các biến toàn cục thật của hệ thống (LabUtils, Chart,
   document, registerLabModule, LAB_MODE...) qua scope chain như cũ. */
(function(){
/* ============================================================================
   labs/Bai5-DoNhotBiRoi.js  (v2 — sửa theo đúng cấu trúc bảng gốc trong file
   "PHYSICS I_Guidelines for experiment's reports.docx", KHÔNG rút gọn bảng)

   Công thức — xem chú thích chi tiết ở phần computeEtaChain() bên dưới.
   ĐÃ kiểm chứng bằng số liệu báo cáo mẫu thật (khớp gần như tuyệt đối các
   giá trị m̄2, Δm̄2, ρ̄2, Δρ2, t̄25, K1, ΔK1, K2, ΔK2).

   Quy ước ký hiệu: dùng ký tự Unicode subscript (₁ ₂ ₅) cho chỉ số dưới chân
   thay vì số viết liền (m2 → m₂, K1 → K₁...) theo đúng yêu cầu trình bày.
   ============================================================================ */

var TEMPS_C = [30,35,40,45,50]; // °C — 5 mức khảo sát thêm, ngoài mốc 25°C ở Phần A–E
var RHO1_TABLE = {25:0.9970, 30:0.9956, 35:0.9940, 40:0.9922, 45:0.9902, 50:0.9880}; // g/cm³ — TRA BẢNG CHUẨN, không đo
var T_KELVIN = {25:298.15, 30:303.15, 35:308.15, 40:313.15, 45:318.15, 50:323.15};

/* Phân số kiểu "0,01/2" — giữ nguyên cách viết gốc trong đề (không quy đổi
   sẵn thành số thập phân, vì 2 cách viết khác nhau về Ý NGHĨA sư phạm: "nửa
   độ chia nhỏ nhất" chứ không phải một hằng số ngẫu nhiên). Hàm này CHỈ dùng
   để hệ thống đọc hiểu được ô nhập, không thay đổi cách hiển thị trên form. */
function parseFrac(v){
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

/* Bảng 2 cột giá trị + Δ theo từng lần đo, có hàng Trung bình — ĐÚNG cấu trúc
   bảng gốc (giống Bài 1: a,Δa theo từng lần + hàng Trung bình). */
function buildPairedTable(opts){
  // opts: {rows:[1..n], key, unit, deltaLabel}
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  h+='<th>'+opts.valueLabel+' ('+opts.unit+')</th><th>'+opts.deltaLabel+' ('+opts.unit+')</th>';
  h+='</tr></thead><tbody>';
  opts.rows.forEach(function(i){
    h+='<tr><td class="rl">'+i+'</td>';
    h+='<td><input data-f="'+opts.key+'-'+i+'"></td>';
    h+='<td class="dc"><input data-f="d'+opts.key+'-'+i+'"></td>';
    h+='</tr>';
  });
  h+='<tr class="mean"><td class="rl">Trung bình</td>';
  h+='<td><input data-f="'+opts.key+'-tb"></td>';
  h+='<td class="dc"><input data-f="d'+opts.key+'-tb"></td>';
  h+='</tr></tbody></table></div>';
  return h;
}

function buildTempSubTable(){
  // "Bảng đo t ở những mức nhiệt độ khác nhau" — 2 lần đo mỗi mức + Δt
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">T (°C)</th><th class="rl">Lần đo</th><th>t (s)</th><th>Δt (s)</th></tr></thead><tbody>';
  TEMPS_C.forEach(function(tc){
    [1,2].forEach(function(i){
      h+='<tr>'+(i===1?'<td class="rl" rowspan="3">'+tc+'</td>':'')+'<td class="rl">'+i+'</td>';
      h+='<td><input data-f="tp-'+tc+'-'+i+'"></td><td class="dc"><input data-f="dtp-'+tc+'-'+i+'"></td>';
      h+='</tr>';
    });
    h+='<tr class="mean"><td class="rl"><span class="ol">t</span></td>';
    h+='<td><input data-f="tp-'+tc+'-tb"></td><td class="dc"><input data-f="dtp-'+tc+'-tb"></td>';
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

function buildSummaryTable(){
  // Bảng tổng hợp cuối — đúng 9 cột như file gốc: T, 1/T×10³, Δ(1/T×10³), ρ1, t, η, Δη, lnη, Δ(lnη)
  var TEMPS_ALL=[25,30,35,40,45,50];
  var h='<div class="tscroll"><table class="data"><thead><tr>';
  h+='<th class="rl">T (K)</th><th>1/T·10³ (K⁻¹)</th><th>Δ(1/T·10³)</th><th>ρ₁ (g/cm³)</th>';
  h+='<th>t (s)</th><th>η (mPa·s)</th><th>Δη (mPa·s)</th><th>ln η</th><th>Δ(ln η)</th>';
  h+='</tr></thead><tbody>';
  TEMPS_ALL.forEach(function(tc){
    var K=T_KELVIN[tc];
    h+='<tr><td class="rl">'+K.toFixed(2)+'K ('+tc+'°C)</td>';
    h+='<td><input data-f="sum-invT-'+tc+'"></td>';
    h+='<td class="dc"><input data-f="sum-dinvT-'+tc+'"></td>';
    h+='<td class="rl">'+RHO1_TABLE[tc].toFixed(4)+'</td>';
    h+='<td><input data-f="sum-t-'+tc+'"></td>';
    h+='<td><input data-f="sum-eta-'+tc+'"></td>';
    h+='<td class="dc"><input data-f="sum-deta-'+tc+'"></td>';
    h+='<td><input data-f="sum-lneta-'+tc+'"></td>';
    h+='<td class="dc"><input data-f="sum-dlneta-'+tc+'"></td>';
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

function buildLab5Doc(mode){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý I — Bài 5</p>';
  h+='<h1 class="dhead">Đo độ nhớt với nhớt kế bi rơi</h1>';
  h+='<p class="dsub">Viscosity measurements with the falling ball viscometer</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  /* ---------- Hằng số & độ chính xác dụng cụ ---------- */
  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">';
  h+='Độ chính xác thước kẹp: <input data-f="acc-tk" value="0.05"> (mm) &nbsp;·&nbsp; ';
  h+='Độ chính xác đồng hồ bấm giây: <input data-f="acc-t" value="0.2"> (s) &nbsp;·&nbsp; ';
  h+='Độ chính xác nhiệt kế thủy ngân: <input data-f="acc-nhiet" value="0.1"> (K) &nbsp;·&nbsp; ';
  h+='Độ chính xác cân điện tử: <input data-f="acc-m" value="0.001"> (g)<br>';
  h+='D — đường kính ống trụ: <input data-f="const-D" value="15.94"> (mm) &nbsp;·&nbsp; ΔD: <input data-f="acc-D" value="0.01"> (mm)<br>';
  h+='d₁ — viên bi 1: <input data-f="const-d1" value="15.81"> (mm) &nbsp;·&nbsp; Δd₁: <input data-f="acc-d1" value="0.01"> (mm)<br>';
  h+='d₂ — viên bi 2: <input data-f="const-d2" value="15.60"> (mm) &nbsp;·&nbsp; Δd₂: <input data-f="acc-d2" value="0.05"> (mm)<br>';
  h+='ρ₁ nước ở 25°C: <input data-f="const-rho1-25" value="0.997"> (g/cm³) &nbsp;·&nbsp; Δρ₁: <input data-f="acc-rho1" value="0.005"> (g/cm³)<br>';
  h+='s — khoảng cách 2 vạch: <input data-f="const-s" value="100"> (mm) &nbsp;·&nbsp; Δs: <input data-f="acc-s" value="1"> (mm)<br>';
  h+='g: <input data-f="const-g" value="9.81"> (m/s²) &nbsp;·&nbsp; Δg: <input data-f="acc-g" value="0.01"> (m/s²) &nbsp;·&nbsp; ';
  h+='π: <input data-f="const-pi" value="3.14"> (rad/s) &nbsp;·&nbsp; Δπ: <input data-f="acc-pi" value="0.01/2"> (rad/s)';
  h+='</div>';

  h+='<h3 class="sub-title">A. Khối lượng viên bi 2 (3 lần đo)</h3>';
  h+=buildPairedTable({rows:[1,2,3], key:'m2', unit:'g', valueLabel:'m₂', deltaLabel:'Δm₂'});
  h+=LabUtils.workBlock('w-m2','Trình bày cách tính từng Δm₂ᵢ = |<span class="ol">m₂</span> − m₂ᵢ| (điền vào cột Δm₂ ở bảng trên, từng lần đo), rồi <span class="ol">m₂</span> và <span class="ol">Δm₂</span> (điền vào hàng Trung bình).');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — khối lượng viên bi 2</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('m2mean','<span class="ol">m₂</span> =','g')+LabUtils.cpItem('dm2full','Δm₂ =','g');
  h+='</div></div>';
  h+='<p class="hint">Δm₂ = (Δm₂)<sub>ht</sub> + <span class="ol">Δm₂</span></p>';

  h+='<h3 class="sub-title">B. Khối lượng riêng viên bi 2</h3>';
  h+=LabUtils.workBlock('w-rho2','Trình bày cách tính ρ₂ và sai số tương đối Δρ₂/<span class="ol">ρ₂</span>.<br>'
    +'<span class="mformula">'
    +'ρ₂ = '+LabUtils.frac('<span class="ol">m₂</span>','(1/6)·π·d₂³')+'<br>'
    +LabUtils.frac('Δρ₂','<span class="ol">ρ₂</span>')+' = '+LabUtils.frac('Δπ','π')+' + '+LabUtils.frac('Δm₂','<span class="ol">m₂</span>')+' + 3·'+LabUtils.frac('Δd₂','d₂')
    +'</span>');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — khối lượng riêng viên bi 2</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('rho2mean','<span class="ol">ρ₂</span> =','g/cm³')+LabUtils.cpItem('drho2','Δρ₂ =','g/cm³');
  h+='</div></div>';

  h+='<h3 class="sub-title">C. Hệ số nhớt η của nước dùng viên bi số 1 ở 298,15 K (25°C)</h3>';
  h+=buildPairedTable({rows:[1,2,3,4,5], key:'t25', unit:'s', valueLabel:'t (H₂O)', deltaLabel:'Δt'});
  h+=LabUtils.workBlock('w-t25','Trình bày cách tính từng Δt₂₅ᵢ = |<span class="ol">t₂₅</span> − tᵢ| (điền vào cột Δt ở bảng trên, từng lần đo), rồi <span class="ol">t₂₅</span> và <span class="ol">Δt₂₅</span> (điền vào hàng Trung bình).');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — thời gian rơi ở 25°C</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('t25mean','<span class="ol">t₂₅</span> =','s')+LabUtils.cpItem('dt25full','Δt₂₅ =','s');
  h+='</div></div>';
  h+='<p class="hint">Δt₂₅ = (Δt)<sub>ht</sub> + <span class="ol">Δt₂₅</span></p>';

  h+='<h3 class="sub-title">D. Hệ số K của nhớt kế (viên bi 1 và 2)</h3>';
  h+='<div class="alert warn"><b>Lưu ý quan trọng khi tính K₁, K₂:</b> phải đổi d, D, s sang <b>mét</b> (đơn vị SI) rồi tính K theo công thức, kết quả lúc này có đơn vị <b>m²/s²</b>. Sau đó mới đổi sang <b>mPa·s·cm³/g·s</b> bằng hệ số quy đổi <b>1 m²/s² = 10⁶ mPa·s·cm³/g·s</b>. Không được thế trực tiếp d, D, s bằng mm vào công thức rồi đổi đơn vị ngay — phải tính xong ở hệ SI trước.</div>';
  h+=LabUtils.workBlock('w-K','Trình bày cách tính K₁, K₂ theo đúng 2 bước đã lưu ý ở trên (tính SI trước, đổi đơn vị sau) và sai số tương đối ΔK/<span class="ol">K</span>.<br>'
    +'<span class="mformula">'
    +'K = (1/18)·('+LabUtils.frac('d²·g','s')+')·(1−'+LabUtils.frac('d','D')+')^2,5<br>'
    +LabUtils.frac('ΔK','<span class="ol">K</span>')+' = '+LabUtils.frac('Δg','g')+' + '+LabUtils.frac('Δs','s')+' + |'+LabUtils.frac('2','d')+' − '+LabUtils.frac('2,5','D−d')+'|·Δd<br>'
    +'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;+ |'+LabUtils.frac('2,5','D−d')+' − '+LabUtils.frac('2,5','D')+'|·ΔD'
    +'</span>');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — hệ số K</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('K1mean','<span class="ol">K₁</span> =','mPa·s·cm³/g·s')+LabUtils.cpItem('dK1','ΔK₁ =','mPa·s·cm³/g·s');
  h+=LabUtils.cpItem('K2mean','<span class="ol">K₂</span> =','mPa·s·cm³/g·s')+LabUtils.cpItem('dK2','ΔK₂ =','mPa·s·cm³/g·s');
  h+='</div></div>';

  h+='<h3 class="sub-title">E. Hệ số nhớt của nước ở 25°C</h3>';
  h+=LabUtils.workBlock('w-eta25','Trình bày cách tính η₂₅ và sai số Δη₂₅.<br>'
    +'<span class="mformula">'
    +'η₂₅ = K₁·<span class="ol">t₂₅</span>·(<span class="ol">ρ₂</span> − ρ₁(25°C))<br>'
    +LabUtils.frac('Δη₂₅','η₂₅')+' = '+LabUtils.frac('ΔK₁','<span class="ol">K₁</span>')+' + '+LabUtils.frac('Δt₂₅','<span class="ol">t₂₅</span>')+' + '+LabUtils.frac('Δρ₁+Δρ₂','<span class="ol">ρ₂</span>−ρ₁')
    +'</span>');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — hệ số nhớt nước ở 25°C</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('eta25mean','<span class="ol">η₂₅</span> =','mPa·s')+LabUtils.cpItem('deta25','Δη₂₅ =','mPa·s');
  h+='</div></div>';

  h+='<div class="resbox">';
  h+='<div class="resline"><span class="rt">ρ₂ = <span class="ol">ρ₂</span> ± Δρ₂ =</span><div class="cpf mf" data-mf="res-rho2"></div><input class="cpu" data-f="res-rho2-u" value="g/cm³">'
    +(grade?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-rho2">—</span></span>':'')+'</div>';
  h+='<div class="resline"><span class="rt">K₁ = <span class="ol">K₁</span> ± ΔK₁ =</span><div class="cpf mf" data-mf="res-K1"></div><input class="cpu" data-f="res-K1-u" value="mPa·s·cm³/g·s">'
    +(grade?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-K1">—</span></span>':'')+'</div>';
  h+='<div class="resline"><span class="rt">K₂ = <span class="ol">K₂</span> ± ΔK₂ =</span><div class="cpf mf" data-mf="res-K2"></div><input class="cpu" data-f="res-K2-u" value="mPa·s·cm³/g·s">'
    +(grade?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-K2">—</span></span>':'')+'</div>';
  h+='<div class="resline"><span class="rt">η = <span class="ol">η₂₅</span> ± Δη₂₅ =</span><div class="cpf mf" data-mf="res-eta25"></div><input class="cpu" data-f="res-eta25-u" value="mPa·s">'
    +(grade?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-eta25">—</span></span>':'')+'</div>';
  h+='</div>';

  /* ---------- Phần 2: khảo sát theo nhiệt độ (đúng đủ cấu trúc bảng gốc) ---------- */
  h+='<h3 class="sub-title">F. Khảo sát η theo nhiệt độ 298,15K → 323,15K (dùng lại K₁, <span class="ol">ρ₂</span> ở trên)</h3>';
  h+='<p class="hint">Độ chính xác nhiệt độ của nhớt kế: 1°C.</p>';

  h+=LabUtils.workBlock('w-temp','Trình bày cách tính <span class="ol">t</span> tại mỗi mức nhiệt độ (từ 2 lần đo), rồi η, ln η, 1/T×10³ và các sai số Δη, Δ(1/T×10³), Δ(ln η) tương ứng — theo đúng công thức đã dùng ở mục A–E. Sau khi tính xong, điền kết quả vào 2 bảng bên dưới.<br>'
    +'<span class="mformula">'
    +'η = K₁·<span class="ol">t</span>·(<span class="ol">ρ₂</span>−ρ₁) &nbsp;;&nbsp; ln η &nbsp;;&nbsp; '+LabUtils.frac('1','T')+'·10³<br>'
    +LabUtils.frac('Δ(1/T·10³)','(1/T·10³)')+' = '+LabUtils.frac('ΔT','T')+' &nbsp;&nbsp;;&nbsp;&nbsp; '+LabUtils.frac('Δ(ln η)','ln η')+' = '+LabUtils.frac('Δη','η')
    +'</span>');

  h+='<div class="subsub">Bảng đo t ở từng mức nhiệt độ (2 lần đo mỗi mức)</div>';
  h+=buildTempSubTable();

  h+='<div class="subsub">Bảng tổng hợp</div>';
  h+=buildSummaryTable();
  h+='<p class="hint">t (s) ở bảng tổng hợp lấy từ hàng <span class="ol">t</span> tương ứng ở bảng trên (mốc 25°C lấy từ <span class="ol">t₂₅</span> ở mục C). ρ₁ đã tra bảng cho sẵn — không đo. Không có ô chốt riêng cho bảng này, chỉ dùng để vẽ đồ thị bên dưới.</p>';

  h+='<div class="panel" style="margin:14px 0 22px;"><div class="panel-body">';
  h+='<div style="position:relative;height:300px;"><canvas id="lab5Chart"></canvas></div>';
  h+='<p class="hint" style="margin:10px 0 0;">Đồ thị minh họa xu hướng ln η theo 1/T (bao gồm cả điểm 25°C đã tính ở mục E).</p>';
  h+='</div></div>';

  h+='</div></div>';
  return h;
}

/* --------- Vẽ đồ thị minh họa ln η theo 1/T (6 điểm: 25°C + 30–50°C) --------- */
var lab5Chart=null;
function computeEtaChain(F){
  var num=LabUtils.num;
  var accM=num(F['acc-m']), accT=num(F['acc-t']);
  var D=num(F['const-D'])/1000, accD=num(F['acc-D'])/1000;
  var d1=num(F['const-d1'])/1000, accd1=num(F['acc-d1'])/1000;
  var d2=num(F['const-d2'])/1000, accd2=num(F['acc-d2'])/1000;
  var rho1_25=num(F['const-rho1-25']), accRho1=num(F['acc-rho1']);
  var s=num(F['const-s'])/1000, accS=num(F['acc-s'])/1000;
  var g=num(F['const-g']), accG=num(F['acc-g']);
  var pi=num(F['const-pi']), accPi=parseFrac(F['acc-pi']); // Δπ có thể viết "0,01/2"

  // ---- A. Khối lượng viên bi 2 — LUÔN tính lại từ 3 giá trị thô, không tin ô Trung bình sinh viên tự gõ ----
  var m2=[num(F['m2-1']),num(F['m2-2']),num(F['m2-3'])];
  var m2mean=(m2[0]+m2[1]+m2[2])/3;
  var dm2dev=m2.map(function(x){return Math.abs(m2mean-x);});
  var dm2tb=(dm2dev[0]+dm2dev[1]+dm2dev[2])/3;
  var dm2full=accM+dm2tb;

  // ---- B. Khối lượng riêng viên bi 2 ----
  var d2cm=num(F['const-d2'])/10; // mm -> cm
  var rho2=m2mean/((1/6)*pi*Math.pow(d2cm,3));
  var drho2rel=accPi/pi + dm2full/m2mean + 3*(num(F['acc-d2'])/num(F['const-d2'])); // tỉ số, dùng thẳng đơn vị mm
  var drho2=drho2rel*rho2;

  // ---- C. Thời gian rơi ở 25°C — LUÔN tính lại từ 5 giá trị thô ----
  var t25=[num(F['t25-1']),num(F['t25-2']),num(F['t25-3']),num(F['t25-4']),num(F['t25-5'])];
  var t25mean=t25.reduce(function(a,b){return a+b;},0)/5;
  var dt25dev=t25.map(function(x){return Math.abs(t25mean-x);});
  var dt25tb=dt25dev.reduce(function(a,b){return a+b;},0)/5;
  var dt25full=accT+dt25tb;

  // ---- D. Hệ số K (tính SI trước, đổi đơn vị sau — đúng lưu ý bắt buộc) ----
  function computeK(d,accd){
    var K_SI=(1/18)*(d*d*g/s)*Math.pow(1-d/D,2.5); // m^2/s^2
    var Kfinal=K_SI*1e6; // -> mPa.s.cm3/g.s
    var dKrel=accG/g + accS/s + Math.abs(2/d - 2.5/(D-d))*accd + Math.abs(2.5/(D-d) - 2.5/D)*accD;
    return { K:Kfinal, dK:dKrel*Kfinal };
  }
  var k1=computeK(d1,accd1), k2=computeK(d2,accd2);

  // ---- E. Hệ số nhớt ở 25°C ----
  var eta25=k1.K*t25mean*(rho2-rho1_25);
  var deta25rel=(k1.dK/k1.K) + (dt25full/t25mean) + (accRho1+drho2)/(rho2-rho1_25);
  var deta25=deta25rel*eta25;

  return {
    m2mean:m2mean, dm2tb:dm2tb, dm2full:dm2full,
    rho2:rho2, drho2:drho2,
    t25mean:t25mean, dt25tb:dt25tb, dt25full:dt25full,
    K1:k1.K, dK1:k1.dK, K2:k2.K, dK2:k2.dK,
    eta25:eta25, deta25:deta25
  };
}

function renderLab5Chart(){
  var num=LabUtils.num;
  var canvas=document.getElementById('lab5Chart');
  if(!canvas) return;
  if(typeof Chart==='undefined'){
    canvas.parentNode.innerHTML='<p class="hint" style="color:#c62828;">Không tải được thư viện vẽ đồ thị (Chart.js) — kiểm tra kết nối mạng rồi tải lại trang.</p>';
    return;
  }
  var F={};
  document.querySelectorAll('#docRoot [data-f]').forEach(function(el){ if(el.tagName==='INPUT') F[el.dataset.f]=el.value; });

  var points=[];
  var chain;
  try{ chain=computeEtaChain(F); }catch(e){ chain=null; }

  if(chain && isFinite(chain.eta25) && chain.eta25>0){
    points.push({x:(1/T_KELVIN[25])*1000, y:Math.log(chain.eta25)});
  }
  TEMPS_C.forEach(function(tc){
    var t1=num(F['tp-'+tc+'-1']), t2=num(F['tp-'+tc+'-2']);
    var tbar=(t1+t2)/2;
    var rho1i=RHO1_TABLE[tc];
    if(chain && isFinite(tbar)){
      var eta=chain.K1*tbar*(chain.rho2-rho1i);
      if(isFinite(eta)&&eta>0){ points.push({x:(1/T_KELVIN[tc])*1000, y:Math.log(eta)}); }
    }
  });

  if(lab5Chart) lab5Chart.destroy();
  lab5Chart=new Chart(canvas.getContext('2d'), {
    type:'line',
    data:{ datasets:[{ label:'ln η theo 1/T', data:points.sort(function(a,b){return a.x-b.x;}),
      borderColor:'#0693e3', backgroundColor:'#0693e3' }] },
    options:{ responsive:true, maintainAspectRatio:false,
      scales:{ x:{type:'linear', title:{display:true,text:'1/T ×10³ (K⁻¹)'}}, y:{title:{display:true,text:'ln η'}} },
      plugins:{ legend:{position:'top'} } }
  });
}

function afterRenderLab5(mode){
  renderLab5Chart();
  if(mode==='edit'){
    document.querySelectorAll('#docRoot [data-f]').forEach(function(el){
      if(el.tagName==='INPUT') el.addEventListener('input', renderLab5Chart);
    });
  }
}

/* --------- Công thức đối chiếu (chỉ Phần A–E — Phần F chỉ để vẽ đồ thị) --------- */
function computeLab5(F){
  var fm=LabUtils.fm;
  var out={};
  var c;
  try{ c=computeEtaChain(F); }catch(e){ return out; }

  out['m2mean']=fm(c.m2mean,5);
  out['dm2full']=fm(c.dm2full,5);
  out['rho2mean']=fm(c.rho2,4);
  out['drho2']=fm(c.drho2,4);
  out['res-rho2']=fm(c.rho2,4)+' ± '+fm(c.drho2,4);

  out['t25mean']=fm(c.t25mean,4);
  out['dt25full']=fm(c.dt25full,4);

  out['K1mean']=fm(c.K1,4);
  out['dK1']=fm(c.dK1,4);
  out['res-K1']=fm(c.K1,4)+' ± '+fm(c.dK1,4);
  out['K2mean']=fm(c.K2,4);
  out['dK2']=fm(c.dK2,4);
  out['res-K2']=fm(c.K2,4)+' ± '+fm(c.dK2,4);

  out['eta25mean']=fm(c.eta25,4);
  out['deta25']=fm(c.deta25,4);
  out['res-eta25']=fm(c.eta25,4)+' ± '+fm(c.deta25,4);

  return out;
}

registerLabModule('PHYS101', 5, {
  title:'Đo độ nhớt với nhớt kế bi rơi',
  buildDoc: buildLab5Doc,
  compute: computeLab5,
  afterRender: afterRenderLab5
});
})();
