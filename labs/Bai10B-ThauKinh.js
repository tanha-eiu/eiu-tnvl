(function(){
/* ============================================================================
   labs/Bai10B-ThauKinh.js
   Bài 10B — Định luật về thấu kính và các dụng cụ quang học: THẤU KÍNH PHÂN KỲ
   (PHYS103 — Vật lý III)

   Công thức + số liệu kiểm chứng lấy từ "PHYSICS III — Guidelines for
   experiment's reports" (cùng tài liệu với Bài 10A, mục kế tiếp — số liệu mẫu
   có sẵn trong chính tài liệu).

   Đo tiêu cự thấu kính phân kỳ bằng phương pháp điểm liên kết (Hình 2b) —
   dùng 1 thấu kính hội tụ phụ trợ ghép với thấu kính phân kỳ cần đo, đo
   khoảng cách g2 (vật ảo - thấu kính phân kỳ) và b2 (ảnh thật - thấu kính
   phân kỳ), 3 lần đo:

     fZ2 = (b2·g2)/(b2−g2)                                                (1)
       (LƯU Ý: mẫu số là HIỆU b2−g2, không phải tổng — đã kiểm chứng bằng số
       của tài liệu, dùng tổng cho kết quả sai hẳn so với tài liệu)
     Sai số — dùng cặp (b2,g2) ĐẠI DIỆN = hàng đo thứ 2 (cùng quy ước "hàng
     đại diện" đã dùng ở Bài 6A/6B/9/10A):
       Δfz2_ht = (|1/b2g − 1/(b2g−g2g)|·Δb2_ht + |1/g2g − 1/(b2g−g2g)|·Δg2_ht) · fz2g
         (Δb2_ht = Δg2_ht = CCX thước milimet = 1mm)
       Δf̄z2 = Σ|f̄z2−fz2i|/3
       Δfz2 = Δfz2_ht + Δf̄z2

   ĐÃ kiểm chứng bằng số của tài liệu mẫu (g2=139/138/149, b2=443/471/515,
   CCX=1mm): f̄z2=202.467860, Δfz2ht=1.000000 (khớp TUYỆT ĐỐI), Δf̄z2=4.852447,
   Δfz2=5.852447 → (202.5±5.9)mm — khớp tuyệt đối với tài liệu.

   Bảng g2/b2/fz2/Δfz2 (+ cột d — khoảng cách tổng quan sát, chỉ ghi nhận,
   không dùng trong công thức) để sinh viên tự tính (ungraded từng ô, giống
   quy ước các bài trước) — chỉ khung "Ghi kết quả" cuối bài được đối chiếu
   qua compute(), tính lại từ CHÍNH cột g2/b2 sinh viên đã nhập.

   ĐIỂM RÁP NỐI: dùng LabUtils.*, registerLabModule(). Không cần afterRender.
   Numeric labNo=11 (Bài 10B) — không dùng chung code với Bài 10A vì công
   thức/phương pháp khác hẳn (2 bài độc lập trong tài liệu, không phải 1 bài
   tách phần).
   ============================================================================ */

function buildBang1(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">Lần đo</th>';
  h+='<th>g₂ (mm)</th><th>b₂ (mm)</th><th>f<sub>Z2</sub> (mm)</th><th>Δf<sub>Z2</sub> (mm)</th><th>d (mm)</th>';
  h+='</tr></thead><tbody>';
  [1,2,3].forEach(function(i){
    h+='<tr><td class="rl">'+i+'</td>';
    ['g2','b2','fz','dfz'].forEach(function(key){
      h+='<td><input data-f="'+key+'-'+i+'"></td>';
    });
    /* v31: d cho sẵn (không phải số liệu đo) */
    h+='<td class="gv"><input data-f="d-'+i+'" value="'+[720,750,780][i-1]+'"></td>';
    h+='</tr>';
  });
  h+='<tr class="mean"><td class="rl">Trung bình</td>';
  h+='<td></td><td></td><td><input data-f="fz-tb"></td><td><input data-f="dfz-tb"></td><td class="na" title="Cột d không lấy trung bình"></td>';
  h+='</tr></tbody></table></div>';
  return h;
}

function buildLab10BDoc(mode){
  LabUtils.setMode(mode);
  var grade=(mode==='grade');
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý III — Bài 10B</p>';
  h+='<h1 class="dhead">Định luật về thấu kính và các dụng cụ quang học</h1>';
  h+='<p class="dsub">Laws of lenses and optical instruments — thấu kính phân kỳ</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">Thấu kính hội tụ (phụ trợ): CCX = <input data-f="acc-ccx-ht" value="0.25" style="width:56px;"> mm &nbsp;·&nbsp; ';
  h+='Thấu kính phân kì: CCX = <input data-f="acc-ccx-pk" value="1" style="width:56px;"> mm &nbsp;·&nbsp; ';
  h+='Thước milimet: CCX = <input data-f="acc-ccx-th" value="1" style="width:56px;"> mm</div>';
  h+='<p class="hint">Bảng 1 — Phương pháp điểm liên kết: đo g₂, b₂ ở 3 lần đo (xem Hình 2b).</p>';
  h+=buildBang1();
  h+='<p class="hint">f<sub>Z2</sub>, Δf<sub>Z2</sub> sinh viên tự tính theo công thức ở mục III rồi điền vào bảng (các cột này hệ thống không tự điền hộ).</p>';
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán kết quả</h2>';
  h+='<p class="formula-line">Tính giá trị: f<sub>Z2</sub> = '+LabUtils.frac('b₂·g₂','b₂−g₂')+' &nbsp; ; &nbsp; <span class="ol">f<sub>Z2</sub></span> = Σf<sub>Z2i</sub> / 3</p>';
  h+='<p class="formula-line">và sai số: '+LabUtils.frac('Δf<sub>Z2ht</sub>','f<sub>Z2g</sub>')+' = |'+LabUtils.frac('1','b<sub>2g</sub>')+' − '+LabUtils.frac('1','b<sub>2g</sub>−g<sub>2g</sub>')+'|·Δb<sub>2ht</sub> + |'+LabUtils.frac('1','g<sub>2g</sub>')+' − '+LabUtils.frac('1','b<sub>2g</sub>−g<sub>2g</sub>')+'|·Δg<sub>2ht</sub></p>';
  h+='<p class="formula-line">Δf<sub>Z2</sub> = Δf<sub>Z2ht</sub> + <span class="ol">Δf<sub>Z2</sub></span></p>';
  h+='<p class="hint">Với (b<sub>2g</sub>, g<sub>2g</sub>, f<sub>Z2g</sub>) lấy ở LẦN ĐO 2 làm cặp giá trị đại diện, Δb<sub>2ht</sub>=Δg<sub>2ht</sub>=CCX thước milimet.</p>';
  h+=LabUtils.workBlock('w-fz','Trình bày cách tính <span class="ol">f<sub>Z2</sub></span>, <span class="ol">Δf<sub>Z2</sub></span>, Δf<sub>Z2</sub> theo công thức trên rồi điền kết quả vào khung "Ghi kết quả" ở mục IV bên dưới.');

  h+='<div class="subsub">IV. Ghi kết quả và làm tròn số — Tiêu cự thấu kính</div><div class="resbox">';
  h+='<div class="resline"><span class="rt">f<sub>Z2</sub> = (<span class="ol">f<sub>Z2</sub></span> ± Δf<sub>Z2</sub>) =</span>';
  h+='<div class="cpf mf" data-mf="res-fz-mean"></div><span class="rt" style="min-width:0;">±</span><div class="cpf mf" data-mf="res-fz-derr"></div>';
  h+='<input class="cpu" data-f="res-fz-u" value="mm">';
  if(grade) h+='<span class="calcbox"><span class="tagc">Hệ thống tính</span><span data-calc="res-fz">—</span></span>';
  h+='</div></div>';

  h+='</div></div>';
  return h;
}

/* --------- Công thức đối chiếu ---------
   ĐÃ kiểm chứng bằng số tài liệu mẫu (g2=139/138/149, b2=443/471/515, CCX=1):
   f̄z2=202.467860, Δfz2ht=1.000000 (khớp TUYỆT ĐỐI tài liệu), Δf̄z2=4.852447,
   Δfz2=5.852447 → (202.5±5.9)mm — khớp tuyệt đối tài liệu. */
function computeLab10B(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var out={};
  var ccx=num(F['acc-ccx-th']);
  if(!isFinite(ccx)) return out;

  var g2=[num(F['g2-1']),num(F['g2-2']),num(F['g2-3'])];
  var b2=[num(F['b2-1']),num(F['b2-2']),num(F['b2-3'])];
  if(!g2.every(isFinite) || !b2.every(isFinite)) return out;

  var fz=g2.map(function(gv,i){ return (b2[i]*gv)/(b2[i]-gv); });
  if(!fz.every(isFinite)) return out;

  var fzbar=(fz[0]+fz[1]+fz[2])/3;
  var dfzbar=(Math.abs(fzbar-fz[0])+Math.abs(fzbar-fz[1])+Math.abs(fzbar-fz[2]))/3;

  var b2g=b2[1], g2g=g2[1], fzg=fz[1];
  var rel=Math.abs(1/b2g - 1/(b2g-g2g))*ccx + Math.abs(1/g2g - 1/(b2g-g2g))*ccx;
  var dfzht=rel*fzg;
  var dfz=dfzht+dfzbar;

  out['res-fz-mean']=fm(fzbar,1); out['res-fz-derr']=fm(dfz,1);
  out['res-fz']=fm(fzbar,1)+' ± '+fm(dfz,1);
  return out;
}

registerLabModule('PHYS103', 11, {
  title:'Định luật về thấu kính (Bài 10B) — Thấu kính phân kỳ',
  buildDoc: buildLab10BDoc,
  compute: computeLab10B
});
})();
