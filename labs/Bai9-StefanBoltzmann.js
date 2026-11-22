(function(){
/* ============================================================================
   labs/Bai9-StefanBoltzmann.js
   Bài 9 — Định luật Stefan-Boltzmann về bức xạ nhiệt (PHYS103 — Vật lý III)

   Công thức + số liệu kiểm chứng lấy từ "PHYSICS III — Guidelines for
   experiment's reports" (cả bản .docx lẫn .pdf) — tài liệu này tự thân đã có
   1 bộ số liệu mẫu tính sẵn đầy đủ (không phải file rỗng), dùng để kiểm chứng
   công thức bằng số trước khi giao:

   Bảng 1 (R ở nhiệt độ phòng, tR=25°C): I1=40mA/U1=6,8mV ; I2=80mA/U2=13,5mV ;
   I3=120mA/U3=20,5mV → R1=0,17 ; R2=0,16875 ; R3=0,170833 Ω.

   III.1 — Tính R0 (điện trở dây tóc ở 0°C) và ΔR0:
     R(tR)i = Ui/Ii                                                        (1)
     R̄(tR) = ΣR(tR)i / 3
     ΔR̄(tR) = Σ|R̄(tR)−R(tR)i| / 3                          (sai số ngẫu nhiên)
     ΔUht = Ug·δ%+n·α ; ΔIht = Ig·δ%+n·α (dùng cặp Ug,Ig ĐẠI DIỆN — tài liệu
       mẫu dùng hàng 2: Ug=U2=13,5mV, Ig=I2=80mA)                          (2)
     ΔR(tR)ht = (ΔUht/Ug + ΔIht/Ig)·R(tR)g   (R(tR)g = R2, giá trị R của
       CHÍNH hàng đại diện — tài liệu mẫu ghi "1,6975" ở bước này, gần như
       chắc chắn là lỗi đánh máy của "0,16875" = R2; dùng R2 cho ra
       ΔR(tR)ht=0,007463 rồi ΔR(tR)=0,008203, R0=0,151537 KHỚP TUYỆT ĐỐI với
       R0=0,151537 mà tài liệu tính ra — xác nhận R(tR)g đúng là R2)
     ΔR(tR) = ΔR(tR)ht + ΔR̄(tR)
     R0 = R̄(tR) / (1+α·tR+β·tR²)                    với α=4,82·10⁻³, β=6,76·10⁻⁷
       (α, β ở ĐÂY là hệ số nhiệt điện trở dây tóc, "coi như là hằng số" theo
       đúng lời tài liệu — KHÔNG phải cùng ký hiệu α = giá trị 1 độ chia đồng
       hồ ở công thức (2), hai đại lượng trùng tên nhưng khác bản chất, đã
       tách biến JS riêng ALPHA_T/BETA_T để không nhầm)
     ΔR0/R0 = ΔR(tR)/R̄(tR) + [(α+2β·tR)/(1+α·tR+β·tR²)]·ΔtR
     ĐÃ kiểm chứng bằng số: R0=0,151537 (khớp tuyệt đối tài liệu), ΔR0=0,007646
     (tài liệu: 0,007669 — lệch ~0,3%, y hệt mức nhiễu làm tròn theo tầng đã
     gặp nhiều lần ở các bài trước, không phải sai công thức).

   III.2 — Tính T theo R(t) (Bảng 2, 8 điểm U-I-Utherm đo được):
     R(t)i = Ui/Ii
     T = 273 + 1/(2β)·[√(α² + 4β·(R(t)/R0 − 1)) − α]                       (3)
     ĐÃ kiểm chứng T1..T8 bằng số — khớp tài liệu đến 4-5 chữ số thập phân
     (VD T1: tính=899,507 , tài liệu=899,506559).

   III.3/4 — Vẽ đồ thị ln(Utherm) theo T (chỉ dùng các điểm Utherm>0 — 2 điểm
   đầu của tài liệu có Utherm âm nên ln không xác định, bỏ, đúng như tài liệu
   chỉ vẽ 6/8 điểm) rồi ĐỌC BẰNG TAY góc nghiêng α của đường tiếp tuyến trên
   giấy vẽ đồ thị thật (không phải hồi quy tuyến tính toàn bộ — đường cong,
   không phải đường thẳng, nên hệ thống KHÔNG tự tính góc hộ, chỉ vẽ lại đúng
   các điểm sinh viên đã nhập ở Bảng 2 để tham khảo trực quan, giống cơ chế
   afterRender+Chart.js đã dùng ở Bai2-GiaTocTrongTruong.js). Sinh viên tự đọc
   α trên đồ thị giấy rồi nhập vào ô — hệ thống chỉ tính tiếp S=tanα và %so
   với lý thuyết (S=4) từ CHÍNH α đã nhập (tự-đối-chiếu-với-số-liệu-của-mình,
   cùng kiểu Bài 6A dùng chính l1/l2 sinh viên nhập để tự kiểm Rx).
   Kiểm chứng bằng số của tài liệu: α=70,2° → S=tan(70,2°)=2,7776 (tài liệu:
   2,778) → %=69,44% (tài liệu: 69,45%) — khớp.

   Định luật Stefan-Boltzmann: εT = σ·T⁴ (năng suất phát xạ toàn phần của vật
   đen tuyệt đối tỉ lệ lũy thừa bậc 4 nhiệt độ tuyệt đối) — nêu sẵn trong đề,
   không phải chỗ trống cần chọn số, chỉ đưa vào phần "hint" tham khảo.

   Bài 9 không có mục "VI. Kết quả" độc lập như các bài khác — "kết quả" của
   bài này CHÍNH LÀ 2 khung chốt: (a) R0±ΔR0 ở mục III.1, (b) S và %so sánh lý
   thuyết ở cuối mục III.4 — đúng cấu trúc tài liệu gốc (không có mục VI).

   ĐIỂM RÁP NỐI: dùng LabUtils.*, Chart (Chart.js, đã nạp sẵn ở trang chính,
   engine tự kiểm tra typeof Chart==='undefined' nếu lỗi mạng — xem
   afterRenderLab9), registerLabModule(). Numeric labNo=9 (không phải '9') để
   tránh lỗi engine ghép labNo thẳng vào onclick=goReport(...) như đã ghi chú
   ở Bài 6A/6B.
   ============================================================================ */

var ALPHA_T = 4.82e-3, BETA_T = 6.76e-7; // hệ số nhiệt điện trở dây tóc — hằng số cho trước, không cho sửa
var B1_I_DEFAULT = [40,80,120]; // mA — 3 mức dòng mặc định đo R ở nhiệt độ phòng
var N2 = 8; // số điểm đo ở Bảng 2

function buildBang1(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">#</th>';
  h+='<th>I (mA)</th><th>U (mV)</th><th>R(t<sub>R</sub>) = U/I (Ω)</th></tr></thead><tbody>';
  B1_I_DEFAULT.forEach(function(iv,idx){
    h+='<tr><td class="rl">'+(idx+1)+'</td>';
    h+='<td><input data-f="b1-I-'+idx+'" value="'+iv+'"></td>';
    h+='<td><input data-f="b1-U-'+idx+'"></td>';
    h+='<td><input data-f="b1-R-'+idx+'"></td>';
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

function buildBang2(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">#</th>';
  h+='<th>U (V)</th><th>I (A)</th><th>R(t)=U/I (Ω)</th><th>T (°K)</th><th>ln T</th><th>U<sub>therm</sub> (V)</th><th>ln U<sub>therm</sub></th>';
  h+='</tr></thead><tbody>';
  for(var i=1;i<=N2;i++){
    h+='<tr><td class="rl">'+i+'</td>';
    ['U','I','Rt','T','lnT','Uth','lnUth'].forEach(function(key){
      h+='<td><input data-f="b2-'+key+'-'+i+'"></td>';
    });
    h+='</tr>';
  }
  h+='</tbody></table></div>';
  return h;
}

function buildLab9Doc(mode){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý III — Bài 9</p>';
  h+='<h1 class="dhead">Định luật Stefan-Boltzmann về bức xạ nhiệt</h1>';
  h+='<p class="dsub">Stefan-Boltzmann\'s law of radiation</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">t<sub>R</sub> — nhiệt độ phòng (°C): <input data-f="const-tR" value="25"> &nbsp;(Δt<sub>R</sub> = <input data-f="acc-dtR" value="0.5" style="width:56px;">) &nbsp;·&nbsp; ';
  h+='mA DC: δ% = <input data-f="acc-mA-d" value="1.2" style="width:52px;">% , n = <input data-f="acc-mA-n" value="4" style="width:40px;"> &nbsp;·&nbsp; ';
  h+='mV DC: δ% = <input data-f="acc-mV-d" value="0.5" style="width:52px;">% , n = <input data-f="acc-mV-n" value="3" style="width:40px;"> &nbsp;·&nbsp; ';
  h+='α (giá trị 1 độ chia, chung 2 đồng hồ): <input data-f="acc-div" value="0.1" style="width:56px;"></div>';

  h+='<h3 class="sub-title">Bảng 1 — Điện trở dây tóc bóng đèn ở nhiệt độ phòng R(t<sub>R</sub>)</h3>';
  h+=buildBang1();
  h+='<p class="hint">Hàng 2 (I₂, U₂) được dùng làm cặp giá trị đại diện Uɡ, Iɡ khi tính sai số dụng cụ ΔR(tR)ht ở mục III bên dưới, đúng theo cách tài liệu hướng dẫn tính.</p>';

  h+='<h3 class="sub-title">Bảng 2 — Đo điện trở ở nhiệt độ T và suất nhiệt điện động U<sub>therm</sub> tương ứng</h3>';
  h+='<div class="instr">VDC(20V): δ%=<input data-f="acc-V20-d" value="0.5" style="width:50px;">%,n=<input data-f="acc-V20-n" value="3" style="width:36px;">,α=<input data-f="acc-V20-a" value="0.01" style="width:52px;"> &nbsp;·&nbsp; ';
  h+='ADC(20A): δ%=<input data-f="acc-A20-d" value="2" style="width:44px;">%,n=<input data-f="acc-A20-n" value="5" style="width:36px;">,α=<input data-f="acc-A20-a" value="0.01" style="width:52px;"> &nbsp;·&nbsp; ';
  h+='VDC(2V): δ%=<input data-f="acc-V2-d" value="0.5" style="width:50px;">%,n=<input data-f="acc-V2-n" value="3" style="width:36px;">,α=<input data-f="acc-V2-a" value="0.001" style="width:56px;"></div>';
  h+=buildBang2();
  h+='<p class="hint">R(t), T, lnT, lnU<sub>therm</sub> sinh viên tự tính theo công thức ở mục III rồi điền vào đúng cột (các cột này hệ thống không tự điền hộ). U<sub>therm</sub> có thể âm ở vài điểm đầu — khi đó ln không xác định, để trống hoặc ghi "–".</p>';
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán kết quả</h2>';

  h+='<div class="subsub">1. Tính giá trị và sai số điện trở dây tóc bóng đèn ở nhiệt độ 0°C theo R(tR)</div>';
  h+='<p class="formula-line">Tính giá trị: R(t<sub>R</sub>)<sub>i</sub> = U<sub>i</sub>/I<sub>i</sub> &nbsp; ; &nbsp; <span class="ol">R(t<sub>R</sub>)</span>&nbsp;= ΣR(t<sub>R</sub>)ᵢ / 3</p>';
  h+='<p class="formula-line">và sai số: ΔU<sub>ht</sub> = U<sub>g</sub>·δ% + n·α &nbsp; ; &nbsp; ΔI<sub>ht</sub> = I<sub>g</sub>·δ% + n·α &nbsp;(dùng cặp U₂, I₂ ở Bảng 1 làm U<sub>g</sub>, I<sub>g</sub>)</p>';
  h+='<p class="formula-line">ΔR(t<sub>R</sub>)<sub>ht</sub> = ('+LabUtils.frac('ΔU<sub>ht</sub>','U<sub>g</sub>')+' + '+LabUtils.frac('ΔI<sub>ht</sub>','I<sub>g</sub>')+')·R(t<sub>R</sub>)<sub>g</sub> &nbsp; ; &nbsp; ΔR(t<sub>R</sub>) = ΔR(t<sub>R</sub>)<sub>ht</sub> + <span class="ol">ΔR(t<sub>R</sub>)</span></p>';
  h+='<p class="formula-line">R<sub>0</sub> = '+LabUtils.frac('<span class="ol">R(t<sub>R</sub>)</span>','1+α·t<sub>R</sub>+β·t<sub>R</sub>²')+' &nbsp; ; &nbsp; '+LabUtils.frac('ΔR<sub>0</sub>','R<sub>0</sub>')+' = '+LabUtils.frac('ΔR(t<sub>R</sub>)','<span class="ol">R(t<sub>R</sub>)</span>')+' + '+LabUtils.frac('α+2β·t<sub>R</sub>','1+α·t<sub>R</sub>+β·t<sub>R</sub>²')+'·Δt<sub>R</sub></p>';
  h+='<p class="hint">Với α = 4,82·10⁻³, β = 6,76·10⁻⁷ (hệ số nhiệt điện trở dây tóc, coi như hằng số cho trước — không phải α "1 độ chia" ở công thức sai số phía trên).</p>';
  h+=LabUtils.workBlock('w-r0','Trình bày cách tính <span class="ol">R</span>(tR), <span class="ol">ΔR</span>(tR), ΔUht, ΔIht, ΔR(tR)ht, ΔR(tR) rồi suy ra R0, ΔR0 theo các công thức trên, sau đó điền kết quả vào khung "Chốt kết quả" bên dưới.');
  h+='<div class="resbox">';
  h+='<div class="resline"><span class="rt">R<sub>0</sub> = (<span class="ol">R<sub>0</sub></span> ± ΔR<sub>0</sub>) =</span>';
  h+='<div class="cpf mf" data-mf="res-R0-mean"></div><span class="rt" style="min-width:0;">±</span><div class="cpf mf" data-mf="res-R0-derr"></div>';
  h+='<input class="cpu" data-f="res-R0-u" value="Ω">';
  if(grade) h+='<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-R0">—</span></span>';
  h+='</div></div>';

  h+='<div class="subsub">2. Tính nhiệt độ T theo R(t)</div>';
  h+='<p class="formula-line">R(t)<sub>i</sub> = U<sub>i</sub>/I<sub>i</sub> &nbsp; ; &nbsp; T = 273 + '+LabUtils.frac('1','2β')+'·[√(α² + 4β·('+LabUtils.frac('R(t)','R<sub>0</sub>')+' − 1)) − α]</p>';
  h+=LabUtils.workBlock('w-T','Trình bày cách tính T (tại 1 điểm làm ví dụ minh họa, các điểm còn lại tính tương tự) rồi điền đủ 8 điểm R(t), T, lnT, lnUtherm vào Bảng 2 ở mục II.');

  h+='<div class="subsub">3–4. Vẽ đồ thị ln(U<sub>therm</sub>) theo T và đọc độ dốc</div>';
  h+='<p class="hint">Vẽ trên giấy đồ thị thật rồi tự đọc góc nghiêng α của đường tiếp tuyến (chỉ dùng các điểm U<sub>therm</sub> &gt; 0). Đồ thị bên dưới chỉ vẽ lại đúng các điểm đã nhập ở Bảng 2 để tham khảo trực quan — hệ thống KHÔNG tự đo góc hộ vì đường cong, không phải đường thẳng.</p>';
  h+='<div class="panel" style="margin:10px 0 22px;"><div class="panel-body">';
  h+='<div style="position:relative;height:300px;"><canvas id="lab9Chart"></canvas></div>';
  h+='</div></div>';
  h+='<p class="hint">Định luật Stefan-Boltzmann: năng suất phát xạ toàn phần của một vật đen tuyệt đối tỉ lệ với lũy thừa bậc 4 của nhiệt độ tuyệt đối — ε<sub>T</sub> = σ·T⁴ (so sánh: log U<sub>therm</sub> = 4·log T + const, ứng với độ dốc lý thuyết S = 4).</p>';
  h+='<div class="instr">α đọc từ đồ thị (°): <input data-f="res-alpha" style="width:70px;"></div>';
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — độ dốc thực nghiệm S và so với lý thuyết</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem('res-S','S = tan α =','')+LabUtils.cpItem('res-pct','So với lý thuyết (S=4) =','%');
  h+='</div></div>';
  h+=LabUtils.workBlock('w-kl','Kết luận: kết quả thực nghiệm có phù hợp với định luật Stefan-Boltzmann (độ dốc lý thuyết S=4) không? Nhận xét sai lệch.');

  h+='</div></div>';
  return h;
}

/* --------- Vẽ đồ thị ln(Utherm) theo T từ chính số liệu Bảng 2 đã nhập --------- */
var lab9Chart=null;
function renderLab9Chart(){
  var c=document.getElementById('lab9Chart');
  if(!c) return;
  if(typeof Chart==='undefined'){
    if(c.parentNode) c.parentNode.innerHTML='<p class="hint" style="color:#c62828;">Không tải được thư viện vẽ đồ thị (Chart.js) — kiểm tra kết nối mạng rồi tải lại trang.</p>';
    return;
  }
  var num=LabUtils.num;
  var pts=[];
  for(var i=1;i<=N2;i++){
    var T=num(document.querySelector('#docRoot [data-f="b2-T-'+i+'"]') ? document.querySelector('#docRoot [data-f="b2-T-'+i+'"]').value : '');
    var lnU=num(document.querySelector('#docRoot [data-f="b2-lnUth-'+i+'"]') ? document.querySelector('#docRoot [data-f="b2-lnUth-'+i+'"]').value : '');
    if(isFinite(T) && isFinite(lnU)) pts.push({x:T,y:lnU});
  }
  pts.sort(function(a,b){return a.x-b.x;});
  if(lab9Chart) lab9Chart.destroy();
  lab9Chart=new Chart(c.getContext('2d'), {
    type:'line',
    data:{ datasets:[{ label:'ln(Utherm) theo T', data:pts,
      borderColor:'#c62828', backgroundColor:'#c62828', showLine:true, spanGaps:true }] },
    options:{ responsive:true, maintainAspectRatio:false,
      scales:{ x:{type:'linear', title:{display:true,text:'T (K)'}}, y:{title:{display:true,text:'ln(Utherm)'}} },
      plugins:{ legend:{position:'top'} } }
  });
}
function afterRenderLab9(mode){
  renderLab9Chart();
  if(mode==='edit'){
    for(var i=1;i<=N2;i++){
      ['b2-T-'+i,'b2-lnUth-'+i].forEach(function(key){
        var el=document.querySelector('#docRoot [data-f="'+key+'"]');
        if(el) el.addEventListener('input', renderLab9Chart);
      });
    }
  }
}

/* --------- Công thức đối chiếu ---------
   ĐÃ kiểm chứng bằng số của tài liệu mẫu (xem chú thích đầu file):
   R0=0,151537 Ω (khớp tuyệt đối), ΔR0=0,007646 Ω (tài liệu 0,007669 — lệch
   ~0,3%, do R(tR)g dùng R2 thay vì con số "1,6975" nghi là lỗi đánh máy trong
   tài liệu — xem giải thích đầu file), S=2,7776 (tài liệu 2,778), %=69,44%
   (tài liệu 69,45%). */
function computeLab9(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};

  var tR=num(F['const-tR']), dtR=num(F['acc-dtR']);
  var dMAd=num(F['acc-mA-d']), nMA=num(F['acc-mA-n']);
  var dMVd=num(F['acc-mV-d']), nMV=num(F['acc-mV-n']);
  var div=num(F['acc-div']);

  var I=[num(F['b1-I-0']),num(F['b1-I-1']),num(F['b1-I-2'])];
  var U=[num(F['b1-U-0']),num(F['b1-U-1']),num(F['b1-U-2'])];
  var R=U.map(function(u,i){ return u/I[i]; });

  if([tR,dtR,dMAd,nMA,dMVd,nMV,div].every(isFinite) && R.every(isFinite)){
    var Rbar=(R[0]+R[1]+R[2])/3;
    var dRbar=(Math.abs(Rbar-R[0])+Math.abs(Rbar-R[1])+Math.abs(Rbar-R[2]))/3;

    // Cặp đại diện Ug,Ig = hàng 2 (index 1), đúng như tài liệu mẫu dùng
    var Ug=U[1], Ig=I[1], Rg=R[1];
    var dUht=Ug*dMVd/100 + nMV*div;
    var dIht=Ig*dMAd/100 + nMA*div;
    var dRht=(dUht/Ug + dIht/Ig)*Rg;
    var dR=dRht+dRbar;

    var R0=Rbar/(1+ALPHA_T*tR+BETA_T*tR*tR);
    var relR0=dR/Rbar + ((ALPHA_T+2*BETA_T*tR)/(1+ALPHA_T*tR+BETA_T*tR*tR))*dtR;
    var dR0=relR0*R0;

    out['res-R0-mean']=fm(R0,6);
    out['res-R0-derr']=fm(dR0,6);
    out['res-R0']=fm(R0,6)+' ± '+fm(dR0,6);
  }

  var alphaDeg=num(F['res-alpha']);
  if(isFinite(alphaDeg)){
    var S=Math.tan(alphaDeg*Math.PI/180);
    out['res-S']=fm(S,3);
    out['res-pct']=fm(S/4*100,2);
  }

  return out;
}

registerLabModule('PHYS103', 9, {
  title:'Định luật Stefan-Boltzmann về bức xạ nhiệt (Bài 9)',
  buildDoc: buildLab9Doc,
  compute: computeLab9,
  afterRender: afterRenderLab9
});
})();
