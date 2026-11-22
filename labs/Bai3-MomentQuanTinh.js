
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
   labs/Bai3-MomentQuanTinh.js
   Bài 3 — Đo moment quán tính / Định luật Steiner (PHYS101)

   Công thức đối chiếu theo tài liệu HD_TN_Ly_I.pdf (mục III.1):
     Tz(φ) = d·F                    (d = tay đòn, mặc định 0,14 m)
     D(φ)  = Tz/φ                   D̄ = TB(D tại 6 vị trí φ)
     ΔD̄    = TB(|D̄ − D_i|)
     Sai số hệ thống — dùng số liệu tại mốc φ = 2π (F = 1,0 N) làm điểm tham
     chiếu, đúng theo cách trình bày mẫu trong tài liệu hướng dẫn:
       ΔTz_ht = (Δd_ht/d + ΔF_ht/F_mốc) · Tz_mốc
       ΔD_ht  = D_mốc · (ΔTz_ht/Tz_mốc + Δφ_ht/φ_mốc)
       ΔD     = ΔD_ht + ΔD̄
     Iz̄  = Ā·D̄ / (4π²)             (Ā, ΔĀ là hằng số hiệu chuẩn có sẵn, có thể sửa)
     ΔIz = (ΔĀ/Ā + ΔD/D̄ + 2Δπ/π) · Iz̄

   Bảng 2 (T² theo a², kiểm định định luật Steiner) CHỈ mang tính minh họa —
   tài liệu gốc không dùng đồ thị này để đọc ra thêm giá trị nào, nên không có
   ô chốt/đối chiếu cho phần này, chỉ vẽ hình + 1 vùng trình bày tự do để sinh
   viên nhận xét. Tương tự với đồ thị Tz(φ) ở Bảng 1 — bản thân đồ thị chỉ minh
   họa, giá trị D vẫn tính trực tiếp từ bảng số liệu, không đọc từ đồ thị.

   Đã kiểm chứng bằng số liệu báo cáo mẫu thật (Tổ 01): khớp chính xác D̄, ΔD̄,
   ΔTz_ht, ΔD_ht, ΔD, Iz̄. Riêng ΔIz báo cáo mẫu ghi 0,0001 nhưng tự áp đúng
   công thức họ viết ra thì phải ≈0,0003 — nhiều khả năng báo cáo mẫu gõ nhầm,
   không phải hệ thống tính sai.
   ============================================================================ */

var PHI_LABELS = ['π/2','π','3π/2','2π','5π/2','3π'];

/* Đọc được cả dạng phân số kiểu "0,01/2" hoặc có tử số là π như "π/36"
   (giữ nguyên cách viết gốc trong đề, không tự quy đổi thành số thập phân).
   piVal: giá trị π đang dùng trong bài (lấy từ ô π sinh viên đã nhập ở trên,
   để "π/36" luôn nhất quán với đúng giá trị π của cả bài, không phải hằng số
   Math.PI cố định riêng). */
function parseFrac(v,piVal){
  var s=String(v||'').trim().replace(',','.');
  if(s.indexOf('/')>=0){
    var parts=s.split('/');
    if(parts.length===2){
      var aStr=parts[0].trim().toLowerCase().replace('π','pi');
      var a = (aStr==='pi') ? (isFinite(piVal)?piVal:Math.PI) : parseFloat(aStr);
      var b = parseFloat(parts[1]);
      if(!isNaN(a)&&!isNaN(b)&&b!==0) return a/b;
    }
  }
  return LabUtils.num(v);
}
var PHI_RAD    = [Math.PI/2, Math.PI, 3*Math.PI/2, 2*Math.PI, 5*Math.PI/2, 3*Math.PI];
var PHI_REF_IDX = 3; // mốc tính sai số hệ thống: φ = 2π (F = 1,0 N — số đẹp nhất trong dãy)

var A_LABELS = ['0','0,03','0,06','0,09','0,12'];
var A_VALUES = [0, 0.03, 0.06, 0.09, 0.12]; // m — vị trí cố định theo thiết bị

function buildPhiTable(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Đại lượng</th>';
  PHI_LABELS.forEach(function(lb){ h+='<th>φ = '+lb+'</th>'; });
  h+='</tr></thead><tbody>';

  h+='<tr><td class="rl">F (N)</td>';
  PHI_LABELS.forEach(function(lb,i){ h+='<td><input data-f="F-'+i+'"></td>'; });
  h+='</tr>';

  h+='<tr><td class="rl">Tz (N·m)</td>';
  PHI_LABELS.forEach(function(lb,i){ h+='<td><input data-f="Tz-'+i+'"></td>'; });
  h+='</tr>';

  h+='<tr class="dc"><td class="rl">D (N·m/rad)</td>';
  PHI_LABELS.forEach(function(lb,i){ h+='<td><input data-f="D-'+i+'"></td>'; });
  h+='</tr>';

  h+='<tr class="dc"><td class="rl">ΔD</td>';
  PHI_LABELS.forEach(function(lb,i){ h+='<td><input data-f="dD-'+i+'"></td>'; });
  h+='</tr>';

  h+='</tbody></table></div>';
  return h;
}

function buildATable(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Đại lượng</th>';
  A_LABELS.forEach(function(lb){ h+='<th>a = '+lb+' m</th>'; });
  h+='</tr></thead><tbody>';

  /* a² là giá trị TÍNH RA (không phải số đo) nên sinh viên tự tính và tự điền,
     đúng quy định của môn: mọi số trong bảng không phải số liệu đo đều phải có
     phần trình bày tính toán kèm theo (xem workBlock 'w-aT'). Trước đây hàng này
     được hệ thống tự điền sẵn nên sinh viên không phải trình bày gì. */
  h+='<tr class="dc"><td class="rl">a² (m²)</td>';
  A_VALUES.forEach(function(a,i){ h+='<td><input data-f="a2-'+i+'"></td>'; });
  h+='</tr>';

  ['Tc (s)','Tn (s)','<span class="ol">T</span> (s)','T² (s²)'].forEach(function(rowLabel,ri){
    var key=['Tc','Tn','Ttb','T2'][ri];
    h+='<tr><td class="rl">'+rowLabel+'</td>';
    A_VALUES.forEach(function(a,i){ h+='<td><input data-f="'+key+'-'+i+'"></td>'; });
    h+='</tr>';
  });

  h+='</tbody></table></div>';
  return h;
}

function buildLab3Doc(mode){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý I — Bài 3</p>';
  h+='<h1 class="dhead">Đo moment quán tính / Định luật Steiner</h1>';
  h+='<p class="dsub">Moment of inertia / Steiner\'s theorem</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  /* ---------- Phần 1: Tz(φ), D, Iz ---------- */
  h+='<div class="sec"><h2 class="sec-title">II.1. Khảo sát theo góc quay φ — Xác định D và I<sub>z</sub></h2>';
  h+='<div class="instr">';
  h+='Tay đòn d (m): <input data-f="const-d" value="0.14"> &nbsp;·&nbsp; ';
  h+='(Δd)<sub>ht</sub> (m): <input data-f="acc-d" value="0.001"> &nbsp;·&nbsp; ';
  h+='(ΔF)<sub>ht</sub> (N): <input data-f="acc-F" value="0.02"> &nbsp;·&nbsp; ';
  h+='(Δφ)<sub>ht</sub> (rad): <input data-f="acc-phi" value="π/36">';
  h+='</div>';

  h+=buildPhiTable();
  h+='<p class="hint">Chỉ F là số liệu đo trực tiếp. Tz, D, ΔD ở mỗi cột đều là giá trị tính ra — phải trình bày cách tính ở ô bên dưới rồi mới điền vào bảng.</p>';
  h+=LabUtils.workBlock('w-TzD','Trình bày cách tính Tz, D và ΔD cho từng cột φ (viết công thức, thế số tại 1 cột làm ví dụ minh họa, các cột còn lại tính tương tự) rồi điền đủ vào Bảng 1 ở trên.<br>'
    +'<span class="mformula">'
    +'Tz = d·F &nbsp;;&nbsp; D = '+LabUtils.frac('Tz','φ')+' &nbsp;;&nbsp; ΔD (mỗi cột) = |<span class="ol">D</span> − D tại cột đó|'
    +'</span>');

  h+='<div class="panel" style="margin:14px 0 22px;"><div class="panel-body">';
  h+='<div style="position:relative;height:280px;"><canvas id="lab3ChartTz"></canvas></div>';
  h+='<p class="hint" style="margin:10px 0 0;">Đồ thị Tz(φ) chỉ mang tính minh họa — D vẫn tính trực tiếp từ bảng số liệu, không đọc từ đồ thị.</p>';
  h+='</div></div>';

  h+=LabUtils.workBlock('w-D','Trình bày cách tính <span class="ol">D</span> (trung bình 6 giá trị D) và <span class="ol">ΔD</span> (trung bình 6 giá trị ΔD).');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — hệ số xoắn lò xo</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('Dmean','<span class="ol">D</span> =','N·m/rad')+LabUtils.cpItem('dDmean','<span class="ol">ΔD</span> =','N·m/rad');
  h+='</div></div>';

  h+=LabUtils.workBlock('w-Dht','Trình bày cách tính sai số hệ thống ΔTz_ht, ΔD_ht (dùng số liệu tại φ = 2π làm mốc, theo đúng cách trình bày trong tài liệu hướng dẫn) và sai số toàn phần ΔD = ΔD_ht + <span class="ol">ΔD</span>.');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — sai số toàn phần D</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('dDfull','ΔD =','N·m/rad');
  h+='</div></div>';

  h+='<div class="instr"><span class="ol">A</span> (s²): <input data-f="const-A" value="6.86"> &nbsp;·&nbsp; Δ<span class="ol">A</span> (s²): <input data-f="acc-A" value="0.15"> &nbsp;·&nbsp; π (rad/s): <input data-f="const-pi" value="3.14"> &nbsp;·&nbsp; Δπ (rad/s): <input data-f="acc-pi" value="0.01/2"></div>';
  h+=LabUtils.workBlock('w-Iz','Trình bày cách tính <span class="ol">I<sub>z</sub></span> và sai số ΔI<sub>z</sub>.<br>'
    +'<span class="mformula">'
    +'<span class="ol">I<sub>z</sub></span> = '+LabUtils.frac('<span class="ol">A</span>·<span class="ol">D</span>','4π²')+'<br>'
    +'ΔI<sub>z</sub> = ('+LabUtils.frac('Δ<span class="ol">A</span>','<span class="ol">A</span>')+' + '+LabUtils.frac('ΔD','<span class="ol">D</span>')+' + 2·'+LabUtils.frac('Δπ','π')+')·<span class="ol">I<sub>z</sub></span>'
    +'</span>');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — moment quán tính</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('Izmean','<span class="ol">I<sub>z</sub></span> =','kg·m²')+LabUtils.cpItem('dIz','ΔI<sub>z</sub> =','kg·m²');
  h+='</div></div>';

  h+='<div class="resbox">';
  h+='<div class="resline"><span class="rt">D = <span class="ol">D</span> ± ΔD =</span><div class="cpf mf" data-mf="res-D"></div><input class="cpu" data-f="res-D-u" value="N·m/rad">'
    +(grade?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-D">—</span></span>':'')+'</div>';
  h+='<div class="resline"><span class="rt">I<sub>z</sub> = <span class="ol">I<sub>z</sub></span> ± ΔI<sub>z</sub> =</span><div class="cpf mf" data-mf="res-Iz"></div><input class="cpu" data-f="res-Iz-u" value="kg·m²">'
    +(grade?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-Iz">—</span></span>':'')+'</div>';
  h+='</div></div>';

  /* ---------- Phần 2: T² theo a² (Steiner, minh họa) ---------- */
  h+='<div class="sec"><h2 class="sec-title">II.2. Khảo sát chu kì dao động theo a² (kiểm định định luật Steiner)</h2>';
  h+=buildATable();
  h+='<p class="hint">Chỉ Tc, Tn là số liệu đo trực tiếp (2 lần đo tại mỗi vị trí a). Các hàng a², <span class="ol">T</span> và T² đều là giá trị tính ra — phải trình bày cách tính ở ô bên dưới rồi mới điền vào bảng.</p>';
  h+=LabUtils.workBlock('w-aT','Trình bày cách tính a², <span class="ol">T</span> và T² cho từng vị trí a (viết công thức, thế số tại 1 vị trí làm ví dụ minh họa, các vị trí còn lại tính tương tự) rồi điền đủ vào bảng ở trên.<br>'
    +'<span class="mformula">'
    +'a² &nbsp;;&nbsp; <span class="ol">T</span> = '+LabUtils.frac('Tc + Tn','2')+' &nbsp;;&nbsp; T² = <span class="ol">T</span>²'
    +'</span>');

  h+='<div class="panel" style="margin:14px 0 22px;"><div class="panel-body">';
  h+='<div style="position:relative;height:280px;"><canvas id="lab3ChartSteiner"></canvas></div>';
  h+='<p class="hint" style="margin:10px 0 0;">Đồ thị minh họa quan hệ tuyến tính giữa T² và a² — không dùng để đọc thêm giá trị nào, chỉ để kiểm định trực quan định luật Steiner.</p>';
  h+='</div></div>';

  h+='</div></div>';
  return h;
}

/* --------- Vẽ 2 đồ thị minh họa (không có đường gióng / giao điểm) --------- */
var lab3ChartTz=null, lab3ChartSteiner=null;

function renderLab3Charts(){
  var num=LabUtils.num;
  if(typeof Chart==='undefined'){
    ['lab3ChartTz','lab3ChartSteiner'].forEach(function(id){
      var c=document.getElementById(id);
      if(c && c.parentNode) c.parentNode.innerHTML='<p class="hint" style="color:#c62828;">Không tải được thư viện vẽ đồ thị (Chart.js) — kiểm tra kết nối mạng rồi tải lại trang.</p>';
    });
    return;
  }

  // Đồ thị 1: Tz(φ)
  var c1=document.getElementById('lab3ChartTz');
  if(c1){
    var xs1=[], ys1=[];
    PHI_RAD.forEach(function(phi,i){
      var el=document.querySelector('#docRoot [data-f="Tz-'+i+'"]');
      xs1.push(phi); ys1.push(el?num(el.value):NaN);
    });
    if(lab3ChartTz) lab3ChartTz.destroy();
    lab3ChartTz=new Chart(c1.getContext('2d'), {
      type:'line',
      data:{ datasets:[{ label:'Tz (N·m)', data:xs1.map(function(x,i){return {x:x,y:ys1[i]};}),
        borderColor:'#0693e3', backgroundColor:'#0693e3', spanGaps:true }] },
      options:{ responsive:true, maintainAspectRatio:false,
        scales:{ x:{type:'linear', title:{display:true,text:'φ (rad)'}}, y:{title:{display:true,text:'Tz (N·m)'}} },
        plugins:{ legend:{position:'top'} } }
    });
  }

  // Đồ thị 2: T²(a²)
  var c2=document.getElementById('lab3ChartSteiner');
  if(c2){
    var xs2=[], ys2=[];
    A_VALUES.forEach(function(a,i){
      var el=document.querySelector('#docRoot [data-f="T2-'+i+'"]');
      xs2.push(a*a); ys2.push(el?num(el.value):NaN);
    });
    if(lab3ChartSteiner) lab3ChartSteiner.destroy();
    lab3ChartSteiner=new Chart(c2.getContext('2d'), {
      type:'line',
      data:{ datasets:[{ label:'T² (s²)', data:xs2.map(function(x,i){return {x:x,y:ys2[i]};}),
        borderColor:'#9b51e0', backgroundColor:'#9b51e0', spanGaps:true }] },
      options:{ responsive:true, maintainAspectRatio:false,
        scales:{ x:{type:'linear', title:{display:true,text:'a² (m²)'}}, y:{title:{display:true,text:'T² (s²)'}} },
        plugins:{ legend:{position:'top'} } }
    });
  }
}

function afterRenderLab3(mode){
  renderLab3Charts();
  if(mode==='edit'){
    PHI_LABELS.forEach(function(lb,i){
      var el=document.querySelector('#docRoot [data-f="Tz-'+i+'"]');
      if(el) el.addEventListener('input', renderLab3Charts);
    });
    A_VALUES.forEach(function(a,i){
      var el=document.querySelector('#docRoot [data-f="T2-'+i+'"]');
      if(el) el.addEventListener('input', renderLab3Charts);
    });
  }
}

/* --------- Công thức đối chiếu (chỉ Phần 1 — Phần 2 chỉ minh họa) --------- */
function computeLab3(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};

  var d0=num(F['const-d']);
  var Fvals=[], Tzvals=[], Dvals=[];
  for(var i=0;i<6;i++){
    var f=num(F['F-'+i]);
    var tz=d0*f;
    Fvals.push(f); Tzvals.push(tz);
    Dvals.push(tz/PHI_RAD[i]);
  }
  var Dmean=Dvals.reduce(function(a,b){return a+b;},0)/6;
  var dev=Dvals.map(function(d){return Math.abs(Dmean-d);});
  var dDmean=dev.reduce(function(a,b){return a+b;},0)/6;
  out['Dmean']=fm(Dmean,4);
  out['dDmean']=fm(dDmean,4);

  var pi=num(F['const-pi']), dpi=parseFrac(F['acc-pi'],pi);

  var accD=num(F['acc-d']), accF=num(F['acc-F']), accPhi=parseFrac(F['acc-phi'],pi);
  var Fref=Fvals[PHI_REF_IDX], Tzref=Tzvals[PHI_REF_IDX], phiRef=PHI_RAD[PHI_REF_IDX], Dref=Tzref/phiRef;
  var dTzHt=(accD/d0 + accF/Fref)*Tzref;
  var dDht=Dref*(dTzHt/Tzref + accPhi/phiRef);
  var dDfull=dDht+dDmean;
  out['dDfull']=fm(dDfull,4);
  out['res-D']=fm(Dmean,4)+' ± '+fm(dDfull,4);

  var A0=num(F['const-A']), dA0=num(F['acc-A']);
  if(isFinite(A0)&&isFinite(Dmean)&&Dmean>0){
    var Iz=A0*Dmean/(4*pi*pi);
    var dIz=(dA0/A0 + dDfull/Dmean + 2*dpi/pi)*Iz;
    out['Izmean']=fm(Iz,5);
    out['dIz']=fm(dIz,5);
    out['res-Iz']=fm(Iz,5)+' ± '+fm(dIz,5);
  }

  return out;
}

registerLabModule('PHYS101', 3, {
  title:'Đo moment quán tính / Định luật Steiner',
  buildDoc: buildLab3Doc,
  compute: computeLab3,
  afterRender: afterRenderLab3
});
})();
