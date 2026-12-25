(function(){
/* ============================================================================
   labs/Bai10A-ThauKinh.js
   Bài 10A — Định luật về thấu kính và các dụng cụ quang học: THẤU KÍNH HỘI TỤ
   (PHYS103 — Vật lý III)

   Công thức + số liệu kiểm chứng lấy từ "PHYSICS III — Guidelines for
   experiment's reports" (tài liệu tự có sẵn 1 bộ số liệu mẫu tính đầy đủ,
   cùng kiểu Bài 9 — không cần báo cáo mẫu riêng).

   Đo tiêu cự thấu kính hội tụ bằng 2 phương pháp, 3 lần đo mỗi phương pháp:

   * Phương pháp Silbermann (vật-ảnh cùng kích thước, cách đều thấu kính):
       f1 = D0/4                                                          (1)
     D0 = khoảng cách vật-ảnh (L trong Hình 1a). Sai số:
       Δf1_ht = ΔD0_ht/4  (ΔD0_ht = CCX thước = 1mm)
       Δf̄1 = Σ|f̄1−f1i|/3                                    (sai số ngẫu nhiên)
       Δf1 = Δf1_ht + Δf̄1

   * Phương pháp Bessel (2 vị trí thấu kính cho ảnh rõ, cách nhau e, d=khoảng
     vật-màn cố định):
       f2 = (d²−e²)/(4d)                                                  (2)
     Sai số — dùng CẶP (d,e) ĐẠI DIỆN = hàng đo thứ 2 (dg=d2, eg=e2, f2g=f2
     của chính hàng 2 — cùng quy ước "hàng đại diện" đã dùng ở Bài 6A/6B/9):
       Δf2_ht = (|2dg/(dg²−eg²) − 1/dg|·Δd_ht + |2eg/(dg²−eg²)|·Δe_ht) · f2g
         (Δd_ht = Δe_ht = CCX thước = 1mm)
       Δf̄2 = Σ|f̄2−f2i|/3
       Δf2 = Δf2_ht + Δf̄2

   ĐÃ kiểm chứng bằng số của tài liệu mẫu (D0=394/396/397 ; d=430/450/470,
   e=99/144/174 ; CCX=1mm): f̄1=98.916667, Δf1=0.527778 → (98.92±0.53)mm;
   f̄2=101.392496, Δf2ht=0.4356 (khớp TUYỆT ĐỐI), Δf̄2=0.274998, Δf2=0.710598
   → (101.39±0.71)mm — CẢ 2 kết quả khớp tuyệt đối với tài liệu.

   Bảng D0/d/e/f1/f2/Δf1/Δf2 để sinh viên tự tính (ungraded từng ô, giống quy
   ước Bài 6A/6B/7/9) — chỉ khung "Ghi kết quả" cuối bài (IV) được đối chiếu
   qua compute(), tính lại từ CHÍNH các cột D0/d/e sinh viên đã nhập (không
   đọc lại các cột f1/f2/Δf1/Δf2 tự tính tay).

   ĐIỂM RÁP NỐI: dùng LabUtils.*, registerLabModule(). Không cần afterRender
   (không có đồ thị). Numeric labNo=10 (Bài 10A) — Bài 10B ở file riêng dùng
   labNo=11, không dùng chung code vì 2 phương pháp/công thức khác hẳn nhau
   (không phải 1 bài tách 2 phần như 8A, mà là 2 bài độc lập trong tài liệu).
   ============================================================================ */

function buildBang1(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  h+='<th colspan="3">Phương pháp Silbermann</th><th colspan="4">Phương pháp Bessel</th></tr>';
  h+='<tr><th class="rl"></th><th>D₀ (mm)</th><th>f₁ (mm)</th><th>Δf₁ (mm)</th>';
  h+='<th>d (mm)</th><th>e (mm)</th><th>f₂ (mm)</th><th>Δf₂ (mm)</th></tr></thead><tbody>';
  [1,2,3].forEach(function(i){
    h+='<tr><td class="rl">'+i+'</td>';
    ['s-D0','s-f1','s-df1','b-d','b-e','b-f2','b-df2'].forEach(function(key){
      /* v31: d của phương pháp Bessel cho sẵn (không phải số liệu đo) */
      if(key==='b-d') h+='<td class="gv"><input data-f="b-d-'+i+'" value="'+[430,450,470][i-1]+'"></td>';
      else h+='<td><input data-f="'+key+'-'+i+'"></td>';
    });
    h+='</tr>';
  });
  h+='<tr class="mean"><td class="rl">Trung bình</td>';
  h+='<td></td><td><input data-f="s-f1-tb"></td><td><input data-f="s-df1-tb"></td>';
  h+='<td></td><td></td><td><input data-f="b-f2-tb"></td><td><input data-f="b-df2-tb"></td>';
  h+='</tr></tbody></table></div>';
  return h;
}

function buildLab10ADoc(mode){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý III — Bài 10A</p>';
  h+='<h1 class="dhead">Định luật về thấu kính và các dụng cụ quang học</h1>';
  h+='<p class="dsub">Laws of lenses and optical instruments — thấu kính hội tụ</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">CCX thước đo (mm): <input data-f="acc-ccx" value="1" style="width:56px;"></div>';
  h+='<p class="hint">Bảng 1 — Phương pháp Silbermann: d=D₀, e=0 &nbsp;·&nbsp; Phương pháp Bessel: đo d, e ở 3 vị trí thấu kính khác nhau.</p>';
  h+=buildBang1();
  h+='<p class="hint">f₁, Δf₁, f₂, Δf₂ sinh viên tự tính theo công thức ở mục III rồi điền vào bảng (các cột này hệ thống không tự điền hộ).</p>';
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán kết quả</h2>';

  h+='<div class="subsub">a) Thấu kính hội tụ — Phương pháp Silbermann</div>';
  h+='<p class="formula-line">Tính giá trị: f₁ = '+LabUtils.frac('D₀','4')+' &nbsp; ; &nbsp; <span class="ol">f₁</span> = Σf₁ᵢ / 3</p>';
  h+='<p class="formula-line">và sai số: Δf₁<sub>ht</sub> = '+LabUtils.frac('ΔD₀<sub>ht</sub>','4')+' &nbsp; ; &nbsp; Δf₁ = Δf₁<sub>ht</sub> + <span class="ol">Δf₁</span> &nbsp;(ΔD₀<sub>ht</sub> = CCX thước)</p>';
  h+=LabUtils.workBlock('w-f1','Trình bày cách tính <span class="ol">f₁</span>, <span class="ol">Δf₁</span>, Δf₁ theo công thức trên rồi điền kết quả vào khung "Ghi kết quả" ở mục IV bên dưới.');

  h+='<div class="subsub">b) Thấu kính hội tụ — Phương pháp Bessel</div>';
  h+='<p class="formula-line">Tính giá trị: f₂ = '+LabUtils.frac('d²−e²','4d')+' &nbsp; ; &nbsp; <span class="ol">f₂</span> = Σf₂ᵢ / 3</p>';
  h+='<p class="formula-line">và sai số: '+LabUtils.frac('Δf₂<sub>ht</sub>','f₂<sub>g</sub>')+' = |'+LabUtils.frac('2d<sub>g</sub>','d<sub>g</sub>²−e<sub>g</sub>²')+' − '+LabUtils.frac('1','d<sub>g</sub>')+'|·Δd<sub>ht</sub> + |'+LabUtils.frac('2e<sub>g</sub>','d<sub>g</sub>²−e<sub>g</sub>²')+'|·Δe<sub>ht</sub></p>';
  h+='<p class="formula-line">Δf₂ = Δf₂<sub>ht</sub> + <span class="ol">Δf₂</span></p>';
  h+='<p class="hint">Với (d<sub>g</sub>, e<sub>g</sub>, f₂<sub>g</sub>) lấy ở LẦN ĐO 2 làm cặp giá trị đại diện, Δd<sub>ht</sub>=Δe<sub>ht</sub>=CCX thước.</p>';
  h+=LabUtils.workBlock('w-f2','Trình bày cách tính <span class="ol">f₂</span>, <span class="ol">Δf₂</span>, Δf₂ theo công thức trên rồi điền kết quả vào khung "Ghi kết quả" ở mục IV bên dưới.');

  h+='<div class="subsub">IV. Ghi kết quả và làm tròn số — Tiêu cự thấu kính</div><div class="resbox">';
  h+='<div class="resline"><span class="rt">f₁ = (<span class="ol">f₁</span> ± Δf₁) =</span>';
  h+='<div class="cpf mf" data-mf="res-f1-mean"></div><span class="rt" style="min-width:0;">±</span><div class="cpf mf" data-mf="res-f1-derr"></div>';
  h+='<input class="cpu" data-f="res-f1-u" value="mm">';
  if(grade) h+='<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-f1">—</span></span>';
  h+='</div>';
  h+='<div class="resline"><span class="rt">f₂ = (<span class="ol">f₂</span> ± Δf₂) =</span>';
  h+='<div class="cpf mf" data-mf="res-f2-mean"></div><span class="rt" style="min-width:0;">±</span><div class="cpf mf" data-mf="res-f2-derr"></div>';
  h+='<input class="cpu" data-f="res-f2-u" value="mm">';
  if(grade) h+='<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-f2">—</span></span>';
  h+='</div></div>';

  h+='</div></div>';
  return h;
}

/* --------- Công thức đối chiếu ---------
   ĐÃ kiểm chứng bằng số tài liệu mẫu (D0=394/396/397; d=430/450/470;
   e=99/144/174; CCX=1): f̄1=98.916667±0.527778 → (98.92±0.53)mm; f̄2=101.392496,
   Δf2ht=0.4356 (khớp TUYỆT ĐỐI tài liệu), Δf̄2=0.274998, Δf2=0.710598 →
   (101.39±0.71)mm — khớp tuyệt đối tài liệu cả 2 kết quả. */
function computeLab10A(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};
  var ccx=num(F['acc-ccx']);
  if(!isFinite(ccx)) return out;

  // --- Silbermann ---
  var D0=[num(F['s-D0-1']),num(F['s-D0-2']),num(F['s-D0-3'])];
  if(D0.every(isFinite)){
    var f1=D0.map(function(v){ return v/4; });
    var f1bar=(f1[0]+f1[1]+f1[2])/3;
    var df1bar=(Math.abs(f1bar-f1[0])+Math.abs(f1bar-f1[1])+Math.abs(f1bar-f1[2]))/3;
    var df1ht=ccx/4;
    var df1=df1ht+df1bar;
    out['res-f1-mean']=fm(f1bar,2); out['res-f1-derr']=fm(df1,2);
    out['res-f1']=fm(f1bar,2)+' ± '+fm(df1,2);
  }

  // --- Bessel ---
  var d=[num(F['b-d-1']),num(F['b-d-2']),num(F['b-d-3'])];
  var e=[num(F['b-e-1']),num(F['b-e-2']),num(F['b-e-3'])];
  if(d.every(isFinite) && e.every(isFinite)){
    var f2=d.map(function(dv,i){ return (dv*dv-e[i]*e[i])/(4*dv); });
    if(f2.every(isFinite)){
      var f2bar=(f2[0]+f2[1]+f2[2])/3;
      var df2bar=(Math.abs(f2bar-f2[0])+Math.abs(f2bar-f2[1])+Math.abs(f2bar-f2[2]))/3;
      var dg=d[1], eg=e[1], f2g=f2[1];
      var rel=Math.abs(2*dg/(dg*dg-eg*eg) - 1/dg)*ccx + Math.abs(2*eg/(dg*dg-eg*eg))*ccx;
      var df2ht=rel*f2g;
      var df2=df2ht+df2bar;
      out['res-f2-mean']=fm(f2bar,2); out['res-f2-derr']=fm(df2,2);
      out['res-f2']=fm(f2bar,2)+' ± '+fm(df2,2);
    }
  }

  return out;
}

registerLabModule('PHYS103', 10, {
  title:'Định luật về thấu kính (Bài 10A) — Thấu kính hội tụ',
  buildDoc: buildLab10ADoc,
  compute: computeLab10A
});
})();
