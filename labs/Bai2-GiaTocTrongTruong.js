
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
   labs/Bai2-GiaTocTrongTruong.js
   Bài 2 — Đo gia tốc trọng trường bằng con lắc thuận nghịch
   Dùng chung cho PHYS101 (Vật lý I) và PHYS100 (Vật lý Đại cương).

   Cấu trúc theo tài liệu "PHYSICS I_Guidelines for experiment's reports":
     Bảng 1 — khảo sát RỘNG, chỉ đo T2, λ' từ 40 đến 60 cm (21 điểm)
              → Đồ thị 1: T2 = f(λ') — minh họa hình dạng đường T2, KHÔNG tìm giao điểm.
     Bảng 2 — khảo sát HẸP quanh vùng giao nhau, đo cả T1 và T2, λ' từ 40 đến 46 cm (7 điểm)
              → Đồ thị 2: T1 = f(λ') và T2 = f(λ') — CÓ tìm giao điểm + đường gióng
                xuống trục Ox, dùng để đối chiếu λ'ᵣ sinh viên tự đọc.
     Bảng 3 — 3 lần đo T1, T2 tại đúng vị trí λ'ᵣ đã chọn (con lắc thuận nghịch, T1=T2=T).

   Công thức đối chiếu (mục III):
     T̄  = (T1̄ + T2̄)/2
     ḡ  = 4π²·λ'ᵣ / T̄²                      (λ'ᵣ tính bằng mét)
     ΔT1i = |T1̄ − T1i|,  ΔT1̄ = TB(ΔT1i)     — tương tự cho T2
     ΔT̄  = (ΔT1̄ + ΔT2̄)/2
     ΔT  = (ΔT)dụng_cụ + ΔT̄
     δ   = Δg/ḡ = 2(Δπ/π) + Δλ'ᵣ/λ'ᵣ + 2(ΔT/T̄)
     Δg  = δ·ḡ

   Đã kiểm chứng nội suy giao điểm bằng số liệu báo cáo mẫu thật (Tổ 01, Bảng 2
   40–46cm): ra 445,7mm so với báo cáo mẫu ghi tay 446mm — khớp gần đúng.

   ĐIỂM RÁP NỐI: dùng LabUtils.* và registerLabModule(); khai báo afterRender(mode)
   để vẽ 2 đồ thị sau khi DOM đã dựng xong (xem Bai1/Bai3 để biết thêm ví dụ).
   ============================================================================ */

function range(a,b){ var r=[]; for(var i=a;i<=b;i++) r.push(i); return r; }

/* Đọc được cả dạng phân số kiểu "0,01/2" (giữ nguyên cách viết gốc trong đề,
   không tự quy đổi hiển thị thành số thập phân — xem thêm ở Bài 5). */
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
var LAMBDA_WIDE   = range(40,60); // Bảng 1 — chỉ đo T2
var LAMBDA_NARROW = range(40,46); // Bảng 2 — đo cả T1 và T2, dùng tìm giao điểm

function buildWideTable(){
  // Bảng 1: 21 điểm, chia 3 cột song song (mỗi cột 7 dòng) cho gọn
  var cols=[LAMBDA_WIDE.slice(0,7), LAMBDA_WIDE.slice(7,14), LAMBDA_WIDE.slice(14,21)];
  var h='<div class="tscroll"><table class="data"><thead><tr>';
  h+='<th class="rl">λ\' (cm)</th><th>T₂ (s)</th><th class="rl">λ\' (cm)</th><th>T₂ (s)</th><th class="rl">λ\' (cm)</th><th>T₂ (s)</th>';
  h+='</tr></thead><tbody>';
  for(var i=0;i<7;i++){
    h+='<tr>';
    cols.forEach(function(col){
      var lv=col[i];
      if(lv!==undefined){ h+='<td class="rl">'+lv+'</td><td><input data-f="wide-T2-'+lv+'"></td>'; }
      else{ h+='<td class="rl">—</td><td>—</td>'; }
    });
    h+='</tr>';
  }
  h+='</tbody></table></div>';
  return h;
}

function buildNarrowTable(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">λ\' (cm)</th><th>T₁ (s)</th><th>T₂ (s)</th></tr></thead><tbody>';
  LAMBDA_NARROW.forEach(function(lv){
    h+='<tr><td class="rl">'+lv+'</td>';
    h+='<td><input data-f="lam-T1-'+lv+'"></td>';
    h+='<td><input data-f="lam-T2-'+lv+'"></td>';
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

function buildT12Table(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  h+='<th>T₁ (s)</th><th>ΔT₁ (s)</th><th>T₂ (s)</th><th>ΔT₂ (s)</th>';
  h+='</tr></thead><tbody>';
  [1,2,3].forEach(function(i){
    h+='<tr><td class="rl">'+i+'</td>';
    h+='<td><input data-f="pos-T1-'+i+'"></td><td class="dc"><input data-f="pos-dT1-'+i+'"></td>';
    h+='<td><input data-f="pos-T2-'+i+'"></td><td class="dc"><input data-f="pos-dT2-'+i+'"></td>';
    h+='</tr>';
  });
  h+='<tr class="mean"><td class="rl">Trung bình</td>';
  h+='<td><input data-f="pos-T1tb"></td><td class="dc"><input data-f="pos-dT1tb"></td>';
  h+='<td><input data-f="pos-T2tb"></td><td class="dc"><input data-f="pos-dT2tb"></td>';
  h+='</tr></tbody></table></div>';
  return h;
}

/* courseLabel: 'Vật lý I' cho PHYS101, 'Vật lý Đại cương' cho PHYS100 */
function buildLab2Doc(mode, courseLabel){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var label=courseLabel||'Vật lý';
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm '+label+' — Bài 2</p>';
  h+='<h1 class="dhead">Đo gia tốc trọng trường bằng con lắc thuận nghịch</h1>';
  h+='<p class="dsub">Determination of gravitational acceleration with a reversible pendulum</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">Độ chính xác của thì kế: <input data-f="acc-T" value="0.001"> (s) &nbsp;·&nbsp; Độ chính xác của thước đo λ\': <input data-f="acc-lam" value="1"> (mm) &nbsp;·&nbsp; π: <input data-f="const-pi" value="3.14"> (rad/s) &nbsp;·&nbsp; Δπ: <input data-f="acc-pi" value="0.01/2"> (rad/s)</div>';

  h+='<h3 class="sub-title">Bảng 1 — Khảo sát rộng: T₂ theo λ\' (40–60 cm)</h3>';
  h+=buildWideTable();
  h+='<div class="panel" style="margin:10px 0 22px;"><div class="panel-body">';
  h+='<div style="position:relative;height:280px;"><canvas id="lab2ChartWide"></canvas></div>';
  h+='<p class="hint" style="margin:10px 0 0;">Đồ thị minh họa hình dạng đường T₂ trên phạm vi rộng — chưa dùng để đọc giao điểm.</p>';
  h+='</div></div>';

  h+='<h3 class="sub-title">Bảng 2 — Khảo sát hẹp quanh vùng giao nhau: T₁ và T₂ theo λ\' (40–46 cm)</h3>';
  h+=buildNarrowTable();
  h+='<div class="panel" style="margin:10px 0 22px;"><div class="panel-body">';
  h+='<div style="position:relative;height:320px;"><canvas id="lab2ChartNarrow"></canvas></div>';
  h+='<p class="hint" style="margin:10px 0 0;">Đường chấm đứng gióng xuống trục λ\' đánh dấu vị trí giao điểm 2 đường T₁, T₂ — đọc giá trị λ\'ᵣ ngay tại chân đường gióng.</p>';
  h+='</div></div>';

  h+='<h3 class="sub-title">Bảng 3 — Tại vị trí tốt nhất λ\'ᵣ (con lắc trở thành thuận nghịch, T₁ = T₂ = T)</h3>';
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — vị trí đọc được từ đồ thị 2</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('lamr','λ\'ᵣ =','mm');
  h+='</div></div>';
  h+='<p class="hint">Tự đọc giao điểm 2 đường T₁, T₂ trên Đồ thị 2 rồi điền vào đây — hệ thống chỉ đối chiếu, không tự điền hộ.</p>';
  h+=buildT12Table();

  h+='</div>';   /* đóng mục II. Thiếu thẻ này nên mục III bị lồng vào trong mục II,
                    và thẻ đóng cuối hàm bị dùng hết cho hai mục đó — <div class="sheet">
                    không bao giờ được đóng, kéo theo thanh chấm điểm lọt vào trong
                    #docRoot và bị đặt readonly cùng với nội dung báo cáo. */

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán và xử lí số liệu</h2>';

  h+='<div class="subsub">a) Chu kì trung bình</div>';
  h+=LabUtils.workBlock('w-T','Trình bày cách tính <span class="ol">T<sub>1</sub></span>, <span class="ol">T<sub>2</sub></span>, <span class="ol">T</span> = '+LabUtils.frac('<span class="ol">T<sub>1</sub></span>+<span class="ol">T<sub>2</sub></span>','2')+'.');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — chu kì trung bình</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('res-T','<span class="ol">T</span> =','s');
  h+='</div></div>';

  h+='<div class="subsub">b) Sai số của T</div>';
  h+=LabUtils.workBlock('w-dT','Trình bày cách tính <span class="ol">ΔT<sub>1</sub></span>, <span class="ol">ΔT<sub>2</sub></span>, <span class="ol">ΔT</span> và sai số toàn phần ΔT = (ΔT)dụng cụ + <span class="ol">ΔT</span>.');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — sai số của T</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('dT1tb-full','<span class="ol">ΔT<sub>1</sub></span> =','s')+LabUtils.cpItem('dT2tb-full','<span class="ol">ΔT<sub>2</sub></span> =','s')+LabUtils.cpItem('res-dT','ΔT =','s');
  h+='</div></div>';

  h+='<div class="subsub">c) Gia tốc trọng trường</div>';
  h+=LabUtils.workBlock('w-g','Trình bày cách tính <span class="ol">g</span> và sai số tương đối δ, suy ra Δg = δ·<span class="ol">g</span>.<br>'
    +'<span class="mformula">'
    +'<span class="ol">g</span> = 4π²·'+LabUtils.frac('λ\'ᵣ','<span class="ol">T</span>²')+'<br>'
    +'δ = 2·'+LabUtils.frac('Δπ','π')+' + '+LabUtils.frac('Δλ\'ᵣ','λ\'ᵣ')+' + 2·'+LabUtils.frac('ΔT','<span class="ol">T</span>')
    +'</span>');
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — gia tốc trọng trường</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('res-gmean','<span class="ol">g</span> =','m/s²')+LabUtils.cpItem('res-dg','Δg =','m/s²');
  h+='</div></div>';

  h+='<div class="subsub">IV. Trình bày kết quả</div><div class="resbox">';
  h+='<div class="resline"><span class="rt">g = <span class="ol">g</span> ± Δg =</span><div class="cpf mf" data-mf="res-g"></div><input class="cpu" data-f="res-g-u" value="m/s²">'
    +(grade?'<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-g">—</span></span>':'')+'</div>';
  h+='</div>';
  h+='</div></div>';
  return h;
}

/* --------- Vẽ 2 đồ thị: Đồ thị 1 (T2 rộng, minh họa) + Đồ thị 2 (T1&T2 hẹp, có giao điểm) --------- */
var lab2ChartWide=null, lab2ChartNarrow=null;

function renderLab2Charts(){
  var num=LabUtils.num;
  if(typeof Chart==='undefined'){
    ['lab2ChartWide','lab2ChartNarrow'].forEach(function(id){
      var c=document.getElementById(id);
      if(c && c.parentNode) c.parentNode.innerHTML='<p class="hint" style="color:#c62828;">Không tải được thư viện vẽ đồ thị (Chart.js) — kiểm tra kết nối mạng rồi tải lại trang.</p>';
    });
    return;
  }

  // Đồ thị 1 — chỉ T2, minh họa, không tìm giao điểm
  var c1=document.getElementById('lab2ChartWide');
  if(c1){
    var xs1=[], ys1=[];
    LAMBDA_WIDE.forEach(function(lv){
      var el=document.querySelector('#docRoot [data-f="wide-T2-'+lv+'"]');
      xs1.push(lv); ys1.push(el?num(el.value):NaN);
    });
    if(lab2ChartWide) lab2ChartWide.destroy();
    lab2ChartWide=new Chart(c1.getContext('2d'), {
      type:'line',
      data:{ datasets:[{ label:'T₂ (s)', data:xs1.map(function(x,i){return {x:x,y:ys1[i]};}),
        borderColor:'#c62828', backgroundColor:'#c62828', spanGaps:true }] },
      options:{ responsive:true, maintainAspectRatio:false,
        scales:{ x:{type:'linear', title:{display:true,text:'λ\' (cm)'}}, y:{title:{display:true,text:'T2 (s)'}} },
        plugins:{ legend:{position:'top'} } }
    });
  }

  // Đồ thị 2 — T1 & T2, tìm giao điểm + đường gióng xuống Ox
  var c2=document.getElementById('lab2ChartNarrow');
  if(c2){
    var xs2=[], t1s=[], t2s=[];
    LAMBDA_NARROW.forEach(function(lv){
      var el1=document.querySelector('#docRoot [data-f="lam-T1-'+lv+'"]');
      var el2=document.querySelector('#docRoot [data-f="lam-T2-'+lv+'"]');
      xs2.push(lv); t1s.push(el1?num(el1.value):NaN); t2s.push(el2?num(el2.value):NaN);
    });
    var inter=LabUtils.findIntersection(xs2,t1s,t2s);
    var datasets=[
      {label:'T₁ (s)', data:xs2.map(function(x,i){return {x:x,y:t1s[i]};}), borderColor:'#0693e3', backgroundColor:'#0693e3', spanGaps:true},
      {label:'T₂ (s)', data:xs2.map(function(x,i){return {x:x,y:t2s[i]};}), borderColor:'#c62828', backgroundColor:'#c62828', spanGaps:true}
    ];
    if(inter){
      var yMin=Math.min.apply(null,[].concat(t1s,t2s).filter(isFinite));
      if(!isFinite(yMin)) yMin=0;
      datasets.push({
        label:'λ\'ᵣ ≈ '+inter.x.toFixed(1)+' cm',
        data:[{x:inter.x,y:inter.y},{x:inter.x,y:yMin}],
        borderColor:'#9c6a06', borderDash:[6,4], borderWidth:1.5,
        pointRadius:[4,0], pointBackgroundColor:'#9c6a06', showLine:true, fill:false
      });
    }
    if(lab2ChartNarrow) lab2ChartNarrow.destroy();
    lab2ChartNarrow=new Chart(c2.getContext('2d'), {
      type:'line',
      data:{ datasets: datasets },
      options:{ responsive:true, maintainAspectRatio:false,
        scales:{ x:{type:'linear', title:{display:true,text:'λ\' (cm)'}}, y:{title:{display:true,text:'Chu kì (s)'}} },
        plugins:{ legend:{position:'top'} } }
    });
  }
}

function afterRenderLab2(mode){
  renderLab2Charts();
  if(mode==='edit'){
    LAMBDA_WIDE.forEach(function(lv){
      var el=document.querySelector('#docRoot [data-f="wide-T2-'+lv+'"]');
      if(el) el.addEventListener('input', renderLab2Charts);
    });
    LAMBDA_NARROW.forEach(function(lv){
      ['lam-T1-'+lv,'lam-T2-'+lv].forEach(function(key){
        var el=document.querySelector('#docRoot [data-f="'+key+'"]');
        if(el) el.addEventListener('input', renderLab2Charts);
      });
    });
  }
}

/* --------- Công thức đối chiếu --------- */
function computeLab2(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};

  // Đối chiếu λ'ᵣ: nội suy giao điểm T1(λ'), T2(λ') từ Bảng 2 (40–46cm)
  var xs=[], t1s=[], t2s=[];
  LAMBDA_NARROW.forEach(function(lv){
    xs.push(lv);
    t1s.push(num(F['lam-T1-'+lv]));
    t2s.push(num(F['lam-T2-'+lv]));
  });
  var inter=LabUtils.findIntersection(xs,t1s,t2s);
  if(inter) out['lamr']=fm(inter.x*10,1)+' mm (đồ thị: '+fm(inter.x,2)+' cm)';

  // T1, T2 tại vị trí đã chọn (Bảng 3, 3 lần đo)
  var T1=[num(F['pos-T1-1']),num(F['pos-T1-2']),num(F['pos-T1-3'])];
  var T2=[num(F['pos-T2-1']),num(F['pos-T2-2']),num(F['pos-T2-3'])];
  var T1m=(T1[0]+T1[1]+T1[2])/3, T2m=(T2[0]+T2[1]+T2[2])/3;
  var dT1=T1.map(function(x){return Math.abs(T1m-x);});
  var dT2=T2.map(function(x){return Math.abs(T2m-x);});
  var dT1m=(dT1[0]+dT1[1]+dT1[2])/3;
  var dT2m=(dT2[0]+dT2[1]+dT2[2])/3;
  var accT=num(F['acc-T']);
  var dT1full=accT+dT1m, dT2full=accT+dT2m;
  out['dT1tb-full']=fm(dT1full,5);
  out['dT2tb-full']=fm(dT2full,5);

  var Tmean=(T1m+T2m)/2;
  var dTmean=(dT1m+dT2m)/2;
  var dT=accT+dTmean;
  out['res-T']=fm(Tmean,5);
  out['res-dT']=fm(dT,5);

  // Gia tốc trọng trường — dùng λ'ᵣ do sinh viên tự đọc (ô chốt 'lamr'), không
  // dùng giá trị hệ thống tự nội suy ở trên (giá trị đó chỉ để đối chiếu cách đọc đồ thị).
  var lamrInput=num(F['lamr']); // ô chốt sinh viên nhập, đơn vị mm
  var lamrM=lamrInput/1000;
  var accLam=num(F['acc-lam'])/1000;
  var pi=num(F['const-pi']), dpi=parseFrac(F['acc-pi']);

  if(isFinite(lamrM) && lamrM>0 && isFinite(Tmean) && Tmean>0){
    var g=4*pi*pi*lamrM/(Tmean*Tmean);
    var delta=2*(dpi/pi) + (accLam/lamrM) + 2*(dT/Tmean);
    var dg=delta*g;
    out['res-gmean']=fm(g,4);
    out['res-dg']=fm(dg,4);
    out['res-g']=fm(g,3)+' ± '+fm(dg,3);
  }

  return out;
}

registerLabModule('PHYS101', 2, {
  title:'Đo gia tốc trọng trường bằng con lắc thuận nghịch',
  buildDoc: function(mode){ return buildLab2Doc(mode, 'Vật lý I'); },
  compute: computeLab2,
  afterRender: afterRenderLab2
});
registerLabModule('PHYS100', 2, {
  title:'Đo gia tốc trọng trường bằng con lắc thuận nghịch',
  buildDoc: function(mode){ return buildLab2Doc(mode, 'Vật lý Đại cương'); },
  compute: computeLab2,
  afterRender: afterRenderLab2
});
})();
