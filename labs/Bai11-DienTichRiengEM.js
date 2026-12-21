(function(){
/* ============================================================================
   labs/Bai11-DienTichRiengEM.js
   Bài 11 — Đo điện tích riêng của điện tử e/m (PHYS103 — Vật lý III)

   Công thức + số liệu kiểm chứng lấy từ "PHYSICS III — Guidelines for
   experiment's reports" (tài liệu tự có sẵn 1 bộ số liệu mẫu tính đầy đủ,
   cùng kiểu Bài 9/10A/10B — không cần báo cáo mẫu riêng).

   Đo e/m bằng ống tia âm cực đặt trong từ trường 2 cuộn dây Helmholtz, với 3
   giá trị bán kính quỹ đạo electron r = 0,03 / 0,04 / 0,05 m — TÁCH 3 TAB
   riêng (giống cấu trúc Bài 7 — quả cầu R1/R2), mỗi tab tự có Bảng số liệu
   (9 dòng U=140..300V) + mục tính toán + khung kết quả riêng, dùng tiền tố id
   P='r03-'/'r04-'/'r05-' để không trùng dữ liệu giữa 3 tab (cùng quy ước
   P-prefix đã dùng ở Bài 4/7/8A). Thông số dụng cụ (Volt kế/Ampe kế, R, n
   cuộn Helmholtz) CHUNG cho cả 3 tab nên đặt 1 lần ở mục II trước các tab,
   không lặp lại theo từng tab.

   Cảm ứng từ B của 2 cuộn Helmholtz:  B = (4/5)^(3/2)·μ₀·n·I/R
   Tỉ số e/m: X = e/m = 2U/(B·r)²
   Rút gọn (K(r) = (4/5)^(3/2)·μ₀·n·r/R chỉ phụ thuộc r, không phụ thuộc U,I):
     X = 2/K(r)² · U/I²                                                   (*)
   Với R = 0,2 m (bán kính cuộn Helmholtz), n = 154 vòng (số vòng dây mỗi
   cuộn) — thông số CỦA BỘ THÍ NGHIỆM, cho phép sửa; μ₀ = 1,257·10⁻⁶ Vs/(Am)
   — hằng số vật lý, hardcode như ALPHA_T/BETA_T ở Bài 9, không cho sửa.

   Sai số — dùng hàng đại diện U=220V (hàng thứ 5/9, cố định theo đúng cách
   tài liệu chọn, cùng quy ước "hàng đại diện" đã dùng ở Bài 9/10A/10B):
     ΔU_ht = δ%_V·U_g + n_V·α_V  (luôn dùng Ug=220V nên ΔU_ht không đổi theo r)
     ΔI_ht = δ%_A·I_g + n_A·α_A  (I_g = I đo được tại U=220V của CHÍNH r đang xét)
     ΔX_ht/X̄ = ΔU_ht/U_g + 2·ΔI_ht/I_g
     ΔX̄ = Σ|X̄−Xᵢ|/9                                        (sai số ngẫu nhiên)
     ΔX = ΔX_ht + ΔX̄

   ĐÃ kiểm chứng bằng số của tài liệu mẫu — khớp TUYỆT ĐỐI cả 27 điểm dữ liệu
   lẫn 3 kết quả cuối:
     r=0,03m: X̄=1,703679 , ΔX=0,180899 → (1,70 ± 0,18)·10¹¹ As/kg
     r=0,04m: X̄=1,773144 , ΔX=0,238783 → (1,77 ± 0,24)·10¹¹ As/kg
     r=0,05m: X̄=1,805262 , ΔX=0,297124 → (1,81 ± 0,30)·10¹¹ As/kg

   Cột X, ΔX là sinh viên tự tính (ungraded từng ô, giống quy ước các bài
   trước) — compute() chỉ tính lại khung "Kết quả" cuối mỗi tab, từ CHÍNH cột
   U, I sinh viên đã nhập của tab đó.

   LƯU Ý (rút kinh nghiệm từ vụ Bài 4 gộp PHYS100): buildTabContent(cfg,mode)
   PHẢI đóng đủ mọi <div> mình mở ra trước khi trả về, vì nội dung được nhúng
   làm 1 panel nằm giữa các tab khác — panel/div không đóng đủ sẽ làm panel kế
   tiếp bị lồng vào bên trong, ẩn mất (đã tự kiểm tra kỹ, xác nhận qua render
   thực tế cả 3 tab không lỗi lồng).

   ĐIỂM RÁP NỐI: dùng LabUtils.*, registerLabModule(). Không cần afterRender
   (không có đồ thị). Việc chuyển tab .mat-tab/.mat-panel do engine xử lý
   CHUNG cho mọi bài (không cần tự gắn listener). Numeric labNo=12.
   ============================================================================ */

var MU0 = 1.257e-6; // Vs/(Am) — hằng số từ thẩm, cho trước, không cho sửa
var U_DEFAULT = [140,160,180,200,220,240,260,280,300]; // V — 9 mức U cố định theo đúng tài liệu
var REP_IDX = 4; // chỉ số hàng đại diện (0-based) ứng với U=220V, hàng thứ 5/9
var R_LIST = [
  {key:'r03', tabLabel:'1. r = 0,03 m', resLabel:'r = 0,03 m', rVal:0.03},
  {key:'r04', tabLabel:'2. r = 0,04 m', resLabel:'r = 0,04 m', rVal:0.04},
  {key:'r05', tabLabel:'3. r = 0,05 m', resLabel:'r = 0,05 m', rVal:0.05}
];

function buildBang(P){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">U (V)</th>';
  h+='<th>I (A)</th><th>X=e/m (×10¹¹ As/kg)</th><th>ΔX (×10¹¹ As/kg)</th></tr></thead><tbody>';
  U_DEFAULT.forEach(function(uv,idx){
    h+='<tr><td class="rl"><input data-f="'+P+'u-'+idx+'" value="'+uv+'" style="width:56px;"></td>';
    h+='<td><input data-f="'+P+'I-'+idx+'"></td>';
    h+='<td><input data-f="'+P+'X-'+idx+'"></td>';
    h+='<td><input data-f="'+P+'dX-'+idx+'"></td>';
    h+='</tr>';
  });
  h+='<tr class="mean"><td class="rl">Trung bình</td><td></td>';
  h+='<td><input data-f="'+P+'X-tb"></td><td><input data-f="'+P+'dX-tb"></td>';
  h+='</tr></tbody></table></div>';
  return h;
}

function buildTabContent(cfg, mode){
  var grade=(mode==='grade');
  var P=cfg.key+'-';
  var h='';

  h+='<p class="hint">Bảng — đo I (dòng qua cuộn Helmholtz) ứng với từng U, tại '+cfg.resLabel+'.</p>';
  h+=buildBang(P);
  h+='<p class="hint">Cột X, ΔX sinh viên tự tính theo công thức bên dưới rồi điền vào bảng (các cột này hệ thống không tự điền hộ).</p>';

  h+='<p class="formula-line">Tính giá trị: X = '+LabUtils.frac('e','m<sub>e</sub>')+' = '+LabUtils.frac('2U','(B·r)²')+' = '+LabUtils.frac('2','[(4/5)^(3/2)·μ₀·n·r/R]²')+' × '+LabUtils.frac('U','I²')+'</p>';
  h+='<p class="hint">Với B = (4/5)^(3/2)·μ₀·n·I/R ; R = 0,2 m ; n = 154 vòng ; μ₀ = 1,257·10⁻⁶ Vs/(Am) ; r = '+cfg.resLabel.replace('r = ','')+'.</p>';
  h+=LabUtils.workBlock(P+'w-X','Trình bày cách tính X = e/m (tại 1 điểm làm ví dụ minh họa, các điểm còn lại tính tương tự) rồi điền đủ vào bảng ở trên.');

  h+='<p class="formula-line">Tính sai số: '+LabUtils.frac('ΔX<sub>ht</sub>','<span class="ol">X</span>')+' = '+LabUtils.frac('ΔU<sub>ht</sub>','U<sub>g</sub>')+' + 2·'+LabUtils.frac('ΔI<sub>ht</sub>','I<sub>g</sub>')+' &nbsp; ; &nbsp; ΔX = ΔX<sub>ht</sub> + <span class="ol">ΔX</span></p>';
  h+='<p class="hint">ΔU<sub>ht</sub>=δ%·U<sub>g</sub>+n·α ; ΔI<sub>ht</sub>=δ%·I<sub>g</sub>+n·α — dùng hàng U=220V (hàng thứ 5/9) làm giá trị đại diện U<sub>g</sub>, I<sub>g</sub>.</p>';
  h+=LabUtils.workBlock(P+'w-dX','Trình bày cách tính <span class="ol">X</span>, <span class="ol">ΔX</span>, ΔX<sub>ht</sub>, ΔX rồi điền kết quả vào khung "Kết quả" bên dưới.');

  h+='<div class="resbox">';
  h+='<div class="resline"><span class="rt">'+cfg.resLabel+': e/m = (<span class="ol">X</span> ± ΔX) =</span>';
  h+='<div class="cpf mf" data-mf="res-'+cfg.key+'-mean"></div><span class="rt" style="min-width:0;">±</span><div class="cpf mf" data-mf="res-'+cfg.key+'-derr"></div>';
  h+='<input class="cpu" data-f="res-'+cfg.key+'-u" value="×10¹¹ As/kg">';
  if(grade) h+='<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-'+cfg.key+'">—</span></span>';
  h+='</div></div>';

  return h;
}

function buildLab11Doc(mode){
  LabUtils.setMode(mode);
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý III — Bài 11</p>';
  h+='<h1 class="dhead">Đo điện tích riêng của điện tử e/m</h1>';
  h+='<p class="dsub">Specific charge of the electron e/m</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Thông số dụng cụ</h2>';
  h+='<div class="instr">Volt kế DC: δ% = <input data-f="acc-V-d" value="1" style="width:44px;">% , n = <input data-f="acc-V-n" value="5" style="width:40px;"> , α = <input data-f="acc-V-a" value="1" style="width:44px;"> &nbsp;·&nbsp; ';
  h+='Ampe kế DC: δ% = <input data-f="acc-A-d" value="1" style="width:44px;">% , n = <input data-f="acc-A-n" value="5" style="width:40px;"> , α = <input data-f="acc-A-a" value="0.01" style="width:50px;"></div>';
  h+='<div class="instr">R — bán kính cuộn Helmholtz (m): <input data-f="const-R" value="0.2" style="width:56px;"> &nbsp;·&nbsp; n — số vòng dây mỗi cuộn: <input data-f="const-n" value="154" style="width:56px;"></div>';
  h+='<p class="hint">Thông số này dùng chung cho cả 3 tab bán kính r bên dưới, không cần nhập lại.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">III. Bảng số liệu &amp; Tính toán kết quả</h2>';
  h+='<div class="mat-tabs">';
  R_LIST.forEach(function(rc,idx){
    h+='<button class="mat-tab'+(idx===0?' active':'')+'" data-mat="'+rc.key+'">'+rc.tabLabel+'</button>';
  });
  h+='</div>';
  R_LIST.forEach(function(rc,idx){
    h+='<div class="mat-panel'+(idx===0?' active':'')+'" data-matp="'+rc.key+'">'+buildTabContent(rc, mode)+'</div>';
  });
  h+='</div>';

  h+='</div>';
  return h;
}

/* --------- Công thức đối chiếu ---------
   ĐÃ kiểm chứng bằng số tài liệu mẫu — khớp TUYỆT ĐỐI cả 27 điểm X lẫn 3 kết
   quả cuối: r=0,03m → 1,70±0,18 ; r=0,04m → 1,77±0,24 ; r=0,05m → 1,81±0,30
   (đơn vị ×10¹¹ As/kg). */
function computeLab11(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};

  var accVd=num(F['acc-V-d']), accVn=num(F['acc-V-n']), accVa=num(F['acc-V-a']);
  var accAd=num(F['acc-A-d']), accAn=num(F['acc-A-n']), accAa=num(F['acc-A-a']);
  var R=num(F['const-R']), n=num(F['const-n']);
  if(![accVd,accVn,accVa,accAd,accAn,accAa,R,n].every(isFinite)) return out;

  R_LIST.forEach(function(rc){
    var P=rc.key+'-';
    var U=[], I=[];
    for(var i=0;i<9;i++){ U.push(num(F[P+'u-'+i])); I.push(num(F[P+'I-'+i])); }
    if(!U.every(isFinite) || !I.every(isFinite) || I.some(function(v){return v===0;})) return;

    var K=Math.pow(4/5,1.5)*MU0*n*rc.rVal/R;
    var X=U.map(function(u,i){ return 2/(K*K) * u/(I[i]*I[i]); });
    if(!X.every(isFinite)) return;

    var Xbar=X.reduce(function(a,b){return a+b;},0)/X.length;
    var dXbar=X.reduce(function(a,x){return a+Math.abs(Xbar-x);},0)/X.length;

    var Ug=U[REP_IDX], Ig=I[REP_IDX];
    var dUht=accVd/100*Ug + accVn*accVa;
    var dIht=accAd/100*Ig + accAn*accAa;
    var relX=dUht/Ug + 2*(dIht/Ig);
    var dXht=relX*Xbar;
    var dX=dXht+dXbar;

    out['res-'+rc.key+'-mean']=fm(Xbar/1e11,2);
    out['res-'+rc.key+'-derr']=fm(dX/1e11,2);
    out['res-'+rc.key]=fm(Xbar/1e11,2)+' ± '+fm(dX/1e11,2);
  });

  return out;
}

registerLabModule('PHYS103', 12, {
  title:'Đo điện tích riêng của điện tử e/m (Bài 11)',
  buildDoc: buildLab11Doc,
  compute: computeLab11
});
})();
