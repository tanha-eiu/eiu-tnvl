(function(){
/* ============================================================================
   labs/Bai7-DienDungQuaCau.js
   Bài 7 — Điện dung của quả cầu kim loại (PHYS102 — Vật lý II)

   Công thức đối chiếu theo tài liệu "PHYS 102 Guidelines for experiment's
   report.docx" (mục Bài 7 — trang 5-6; công thức là công thức toán nhúng
   Word (OMML), KHÔNG có trong phần text thường của file — đã trích riêng
   bằng python-docx đọc thẳng XML m:oMath để lấy đúng công thức gốc):

   Dữ liệu: 2 quả cầu kim loại bán kính R1 = (10 ± 0,05) mm, R2 = (20 ± 0,05) mm.
   Với MỖI quả cầu, đo 8 cặp (U₂, U₁): U₂ = 1..8 (kV, cố định theo bảng gốc,
   không phải số liệu đo), U₁ (V, đo được ứng với mỗi U₂).

   SỬA LỖI (đối chiếu với báo cáo mẫu thật "Group 3 — Experiment Report of
   General Physic II.pdf", Tổ 3, có số liệu + cách tính tay đầy đủ cho Bài
   6A/6B/7/8A/8B): công thức a = Σ(U₁ᵢ·U₂ᵢ)/ΣU₂ᵢ² PHẢI dùng U₂ᵢ quy đổi ra V
   (nhân 1000, vì bảng ghi theo kV) — bản trước đó của hệ thống lấy U₂ᵢ
   nguyên giá trị 1..8 (kV) không quy đổi, làm hệ số a sai lệch 1000 lần
   (kiểm chứng bằng số của Tổ 3: a₁ đúng = 0,000119902, còn nếu không quy
   đổi sẽ ra 0,1199 — sai đúng 1000 lần). Đã sửa: nhân U₂ᵢ với 1000 trước khi
   cộng dồn vào a và S² — kết quả trực tiếp bây giờ khớp gần như tuyệt đối
   với báo cáo mẫu: R1 trực tiếp 1,199±0,068 pF (mẫu: 1,199±0,068), R2 trực
   tiếp 2,26±0,13 pF (mẫu: 2,26±0,13). Khung gián tiếp KHÔNG đổi (đã đúng từ
   đầu, cũng khớp mẫu: R1 gián tiếp 1,113±0,063 pF, R2 gián tiếp 2,23±0,12 pF).

   1. Tính điện dung (TRỰC TIẾP) — hệ số góc a của đường biểu diễn U₁ = f(U₂):
      Tính giá trị: a = Σ(U₁ᵢ·U₂ᵢ) / ΣU₂ᵢ²  ;  U₁ᵢ* = a·U₂ᵢ  (U₂ᵢ tính bằng V = kV×1000)
      S² = (1/(n−1))·Σ(U₁ᵢ − U₁ᵢ*)²                    (n = 8, số dòng đo)
      và sai số hệ số góc: (Δa)² = S² / ΣU₂ᵢ²
      C_Co = C_Ca·a        và sai số: ΔC_Co/C_Co = ΔC_Ca/C_Ca + Δa/a
      Với: C_Ca = 10 (nF) ; ΔC_Ca = 5%·C_Ca

   2. Tính điện dung (GIÁN TIẾP) — công thức lý thuyết quả cầu cô lập:
      C_Co = 4·π·ε₀·R                (R tính bằng mét)
      ΔC_Co/C_Co = Δπ/π + Δε₀/ε₀ + ΔR/R
      Lấy: π = 3,14 (rad/s) ; Δπ = 0,01/2 (rad/s) ; ε₀ = 8,86×10⁻¹² (F/m) ;
      Δε₀ = 5%·ε₀. (Tài liệu gốc còn ghi thêm "Δd = 0,01(mm)" ngay cạnh —
      đối chiếu toàn bộ công thức Bài 7 thì không có biến d nào cả, đây là
      dòng thừa/copy sót từ mục Bài 6B ngay phía trên trong file gốc, nên
      KHÔNG đưa vào bài này để tránh gây hiểu nhầm có 1 ô nhập không dùng
      tới.) Kết quả C_Co ra đơn vị Farad rất nhỏ (~10⁻¹² F), đổi sang pF
      (×10¹²) đúng khớp đơn vị "(pF)" ở khung "4. Kết quả" của tài liệu gốc
      — đã kiểm tra bằng số: R=10mm → C_Co≈1,11 pF, R=20mm → C_Co≈2,23 pF,
      hợp lý về độ lớn vật lý cho quả cầu cỡ cm.

   "4. Kết quả (Final result)" của tài liệu gốc: mỗi quả cầu (R1, R2) có 2 ô
   chốt CCo — trực tiếp và gián tiếp, đơn vị pF, dạng "CCo = ( ± )". Theo
   đúng yêu cầu: tách thành 2 TAB (Quả cầu R1 / Quả cầu R2), mỗi tab có 2
   khung trực tiếp/gián tiếp trong mục III, và mục VI mỗi khung viết 1 dòng
   liền kiểu "Nhãn = ( ô nhập mean ± ô nhập sai số ) (pF)" — dùng lại đúng
   helper resPairLine() đã dùng ở Bài 6A/6B (khai báo lại cục bộ trong file
   này, vì các file lab không import chéo nhau).

   2 TAB TRONG CÙNG 1 FILE (không cần dùng-chung-code như Bài 4 gộp — đây
   là bài MỚI, không có bản PHYS102 nào khác dùng lại nội dung Bài 7): dùng
   đúng pattern .mat-tabs/.mat-panel + hàm buildTabContent(cfg) với tiền tố
   id riêng cho từng tab, giống hệt cách Bai4-VaChamDemKhong.js (PHYS101 Bài
   4, 4 tab) đã làm — việc chuyển tab do engine xử lý CHUNG, module không
   cần tự gắn thêm listener.

   LƯU Ý (rút kinh nghiệm từ vụ Bài 4 gộp PHYS100 trước đó): mỗi
   buildTabContent(cfg) PHẢI đóng đủ mọi <div class="sec"> mình mở ra — thiếu
   1 thẻ đóng từng làm tab sau bị lồng sai vào bên trong tab trước và luôn ẩn
   khi ghép nhiều panel trong cùng 1 trang.

   ĐIỂM RÁP NỐI: file này chỉ dùng LabUtils.*, MQ, initMathField (engine tự
   gọi), registerLabModule() — không sửa/gọi thẳng hàm nội bộ khác của engine.
   ============================================================================ */

var ROW_U2 = [1,2,3,4,5,6,7,8]; // kV — cố định theo bảng gốc, không phải số liệu đo
var N = ROW_U2.length;

/* 1 dòng kết quả = 1 mục, viết liền trên 1 hàng đúng kiểu phiếu đề gốc —
   giống hệt resPairLine() ở Bai6A/Bai6B (khai báo lại cục bộ, xem chú thích
   đầy đủ ở 2 file đó). */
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

/* Đọc "0,01/2" hoặc số thường — giữ nguyên cách viết gốc trong đề, giống
   parseAccPi của Bai6B (khai báo lại cục bộ). */
function parseAccPi(v){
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

function buildBangU(P){
  var h='<div class="tscroll"><table class="data"><thead><tr>';
  h+='<th>U₂ (kV)</th><th>U₁ (V)</th><th>(U₁ᵢ − U₁ᵢ*)²</th>';
  h+='</tr></thead><tbody>';
  ROW_U2.forEach(function(u2,i){
    h+='<tr><td>'+u2+'</td>';
    h+='<td><input data-f="'+P+'u1-'+i+'"></td>';
    h+='<td class="dc"><input data-f="'+P+'res-'+i+'"></td>';
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

/* cfg = {prefix, sphereLabel, Rdefault, grade} — trả về "II. Bảng số liệu" +
   "III. Tính toán" + "VI. Kết quả" cho 1 tab (1 quả cầu). */
function buildTabContent(cfg){
  var P=cfg.prefix, grade=cfg.grade;
  var h='';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">Bán kính quả cầu '+cfg.sphereLabel+' — R (mm): <input data-f="'+P+'const-R" value="'+cfg.Rdefault+'"> &nbsp;·&nbsp; ΔR (mm): <input data-f="'+P+'acc-R" value="0.05"></div>';
  h+='<p class="hint">Bảng số liệu U₂ – U₁, quả cầu '+cfg.sphereLabel+' (8 cặp đo).</p>';
  h+=buildBangU(P);
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán</h2>';
  h+='<p class="hint"><b>1. Trực tiếp</b> — hệ số góc a của đường biểu diễn U₁ = f(U₂):</p>';
  h+='<p class="formula-line">Tính giá trị: a = '+LabUtils.frac('Σ(U₁ᵢ·U₂ᵢ)','ΣU₂ᵢ²')+'&nbsp;&nbsp;&nbsp;&nbsp;;&nbsp;&nbsp;&nbsp;&nbsp;U₁ᵢ* = a·U₂ᵢ</p>';
  h+='<p class="formula-line">S² = '+LabUtils.frac('1','n−1')+'·Σ(U₁ᵢ − U₁ᵢ*)²&nbsp;&nbsp;&nbsp;&nbsp;(n = '+N+', số dòng ở Bảng số liệu trên)</p>';
  h+='<p class="hint">Lưu ý: U₂ᵢ lấy theo đơn vị V (đổi từ kV ở bảng trên, nhân 1000) khi thế vào 2 công thức a và S² ở trên.</p>';
  h+='<p class="formula-line">và sai số hệ số góc: (Δa)² = '+LabUtils.frac('S²','ΣU₂ᵢ²')+'</p>';
  h+='<p class="formula-line">C<sub>Co</sub> = C<sub>Ca</sub>·a&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;và sai số: '
    +LabUtils.frac('ΔC<sub>Co</sub>','C<sub>Co</sub>')+' = '+LabUtils.frac('ΔC<sub>Ca</sub>','C<sub>Ca</sub>')+' + '+LabUtils.frac('Δa','a')+'</p>';
  h+='<div class="instr">Với: C<sub>Ca</sub> (nF): <input data-f="'+P+'const-Cca" value="10"> &nbsp;(ΔC<sub>Ca</sub> = 5%C<sub>Ca</sub>)</div>';
  h+=LabUtils.workBlock(P+'w-tt','Trình bày cách tính a, U₁ᵢ*, cột (U₁ᵢ − U₁ᵢ*)², S², Δa và C<sub>Co</sub> (trực tiếp) theo các công thức trên, từ 8 cặp (U₂,U₁) đã đo ở Bảng số liệu — chỉ U₂ và U₁ là số liệu đo, cột (U₁ᵢ − U₁ᵢ*)² là giá trị tính ra nên phải trình bày trước khi điền vào bảng. Sau đó điền kết quả vào khung "Kết quả" ở mục VI bên dưới.');

  h+='<p class="hint"><b>2. Gián tiếp</b> — công thức lý thuyết quả cầu cô lập, để đối chiếu với kết quả trực tiếp ở trên:</p>';
  h+='<p class="formula-line">C<sub>Co</sub> = 4·π·ε₀·R</p>';
  h+='<p class="formula-line">'+LabUtils.frac('ΔC<sub>Co</sub>','C<sub>Co</sub>')+' = '+LabUtils.frac('Δπ','π')+' + '+LabUtils.frac('Δε₀','ε₀')+' + '+LabUtils.frac('ΔR','R')+'</p>';
  h+='<div class="instr">π (rad/s): <input data-f="'+P+'const-pi" value="3.14"> &nbsp;·&nbsp; Δπ (rad/s): <input data-f="'+P+'acc-pi" value="0.01/2"> &nbsp;·&nbsp; ε₀ (F/m): <input data-f="'+P+'const-eps" value="8.86e-12"> &nbsp;(Δε₀ = 5%ε₀)</div>';
  h+=LabUtils.workBlock(P+'w-gt','Trình bày cách tính C<sub>Co</sub> (gián tiếp) và sai số theo công thức trên, dùng R, ΔR đã cho ở mục II.');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">VI. Kết quả</h2>';
  h+='<p class="hint">Điện dung quả cầu '+cfg.sphereLabel+'.</p>';
  h+='<div class="resbox">';
  h+=resPairLine('C<sub>Co</sub> (trực tiếp) = (<span class="ol">C<sub>Co</sub></span> ± ΔC<sub>Co</sub>)',P+'cco-tt-mean',P+'cco-tt-derr','pF',P+'cco-tt',grade);
  h+=resPairLine('C<sub>Co</sub> (gián tiếp) = (<span class="ol">C<sub>Co</sub></span> ± ΔC<sub>Co</sub>)',P+'cco-gt-mean',P+'cco-gt-derr','pF',P+'cco-gt',grade);
  h+='</div>';
  h+='</div>'; /* đóng div.sec của "VI. Kết quả" — KHÔNG được quên (xem lưu ý ở đầu file). */

  return h;
}

function buildLab7Doc(mode){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý II — Bài 7</p>';
  h+='<h1 class="dhead">Điện dung của quả cầu kim loại</h1>';
  h+='<p class="dsub">Capacitance of metal spheres</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Nhiệm vụ đo: xác định điện dung của 2 quả cầu kim loại bán kính R1, R2 bằng phương pháp trực tiếp (đo và tính hệ số góc của đường biểu diễn U₁ = f(U₂)) và phương pháp gián tiếp (công thức lý thuyết quả cầu cô lập). Chọn đúng tab bên dưới cho từng quả cầu. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II–VI. Đo và tính toán</h2>';
  h+='<div class="mat-tabs">';
  h+='<button class="mat-tab active" data-mat="r1">1. Quả cầu R1</button>';
  h+='<button class="mat-tab" data-mat="r2">2. Quả cầu R2</button>';
  h+='</div>';

  h+='<div class="mat-panel active" data-matp="r1">'+buildTabContent({prefix:'r1-', sphereLabel:'R1', Rdefault:10, grade:grade})+'</div>';
  h+='<div class="mat-panel" data-matp="r2">'+buildTabContent({prefix:'r2-', sphereLabel:'R2', Rdefault:20, grade:grade})+'</div>';

  h+='</div></div>';
  return h;
}

/* --------- Công thức đối chiếu — mục VI (2 tab × 2 khung: trực tiếp + gián
   tiếp). compute() trả về 1 chuỗi "mean ± sai số" gộp sẵn cho mỗi khoá —
   khớp khung "Hệ thống tính" DUY NHẤT trên mỗi dòng.
   - Trực tiếp (P+'cco-tt'): tự hồi quy a=Σ(U1·U2)/ΣU2² và S² từ CHÍNH 8 cặp
     (U₂,U₁) sinh viên đã nhập ở Bảng số liệu (không đọc cột "(U1i-U1i*)²"
     sinh viên tự điền tay — hệ thống tự tính lại từ đầu để đối chiếu độc
     lập), rồi suy ra C_Co, ΔC_Co — giống cách "trực tiếp" ở Bài 6A/6B: kiểm
     tra sinh viên áp dụng đúng công thức trên chính số liệu đo của họ, không
     so với 1 số "đúng" cố định.
   - Gián tiếp (P+'cco-gt'): tính từ R, ΔR (mục II) và π/Δπ/ε₀/Δε₀ (hằng số
     cho sẵn, có thể sửa) — giống cách "gián tiếp" ở Bài 6A (từ giá trị danh
     định/hằng số, có kết quả xác định để đối chiếu). */
function computeTab(F, P){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};

  /* 1. Trực tiếp */
  var u1=[], ok=true;
  for(var i=0;i<N;i++){
    var v=num(F[P+'u1-'+i]);
    if(!isFinite(v)){ ok=false; break; }
    u1.push(v);
  }
  if(ok){
    var sumU1U2=0, sumU2sq=0;
    var u2V=ROW_U2.map(function(kv){ return kv*1000; }); // kV -> V (xem ghi chú SỬA LỖI ở đầu file)
    for(i=0;i<N;i++){ sumU1U2+=u1[i]*u2V[i]; sumU2sq+=u2V[i]*u2V[i]; }
    if(sumU2sq>0){
      var a=sumU1U2/sumU2sq;
      var sse=0;
      for(i=0;i<N;i++){ var pred=a*u2V[i]; sse+=(u1[i]-pred)*(u1[i]-pred); }
      var S2=sse/(N-1);
      var da=Math.sqrt(S2/sumU2sq);
      var Cca=num(F[P+'const-Cca']);
      if(isFinite(Cca) && a!==0){
        var dCca=0.05*Cca;
        var CcoTT_nF=Cca*a;                       // cùng đơn vị nF với C_Ca
        var relErr=Math.abs(dCca/Cca) + Math.abs(da/a);
        var dCcoTT_nF=Math.abs(CcoTT_nF)*relErr;
        out[P+'cco-tt']=fm(CcoTT_nF*1000,2)+' ± '+fm(dCcoTT_nF*1000,2); // nF -> pF (×1000)
      }
    }
  }

  /* 2. Gián tiếp */
  var R=num(F[P+'const-R']), dR=num(F[P+'acc-R']);
  var pi=num(F[P+'const-pi']), dpi=parseAccPi(F[P+'acc-pi']);
  var eps=num(F[P+'const-eps']);
  if([R,dR,pi,dpi,eps].every(isFinite) && R>0 && pi>0 && eps>0){
    var Rm=R/1000;                                // mm -> m
    var Cco=4*pi*eps*Rm;                          // Farad
    var dCco=Cco*(dpi/pi + 0.05 + dR/R);           // Δε₀/ε₀ = 5% cố định
    out[P+'cco-gt']=fm(Cco*1e12,3)+' ± '+fm(dCco*1e12,3); // F -> pF (×10¹²)
  }

  return out;
}
function computeLab7(F){
  return Object.assign({}, computeTab(F,'r1-'), computeTab(F,'r2-'));
}

registerLabModule('PHYS102', 8, {
  title:'Điện dung của quả cầu kim loại (Bài 7)',
  buildDoc: buildLab7Doc,
  compute: computeLab7
});
})();
