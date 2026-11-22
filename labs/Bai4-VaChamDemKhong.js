/* ============================================================================
   labs/Bai4-VaChamDemKhong.js
   Bài 4 — Định luật va chạm trên đệm không khí (PHYS101 Bài 4 = PHYS100 Bài 3,
   dùng chung 1 nội dung cho 2 môn — xem đăng ký registerLabModule ở cuối file)

   CẤU TRÚC: chỉ có 2 BẢNG SỐ LIỆU GỐC (đo 1 lần), nhưng có 4 CÁCH TÍNH khác
   nhau dùng chung dữ liệu đó — đúng như bản giấy gốc (III.1/III.2 đều đọc từ
   cùng Bảng 1; soft-collision tương tự với Bảng 2):
     Bảng 1 (va chạm đàn hồi): t1, t1', t2' → v1, v1', v2'
     Bảng 2 (va chạm mềm):     t1, t1'     → v1, v1'=v2' (2 vật dính nhau)
   4 tab tính toán (không nhập lại số liệu, chỉ tính từ 2 bảng trên):
     1. Đàn hồi — trực tiếp: p' = m1v1' + m2v2'  (từ v1', v2' ĐO ĐƯỢC)
     2. Đàn hồi — gián tiếp: p' suy từ CÔNG THỨC LÝ THUYẾT va chạm đàn hồi 1D
        (chỉ cần v1, không cần đo v1'/v2') — về bản chất công thức này tự thỏa
        mãn bảo toàn động lượng, nên δp gián tiếp luôn ≈ 0% (đây là điều BÌNH
        THƯỜNG, không phải lỗi — mục đích là kiểm tra công thức áp dụng đúng
        chưa, không phải kiểm tra phép đo).
     3. Mềm — trực tiếp: p' = (m1+m2)v'  (từ v'=v1'=v2' ĐO ĐƯỢC)
     4. Mềm — gián tiếp: v' suy từ công thức va chạm mềm hoàn toàn (m1v1/(m1+m2))

   Công thức (đã kiểm chứng bằng số liệu báo cáo mẫu — khớp chính xác δp, δE
   nhánh "đàn hồi trực tiếp" tại m2=210g,260g,310g):
     v = s/t                              p = m·v                E = p²/(2m)
     Đàn hồi trực tiếp:  p' = m1v1'+m2v2'         E' = (m1v1')²/(2m1)+(m2v2')²/(2m2)
     Đàn hồi gián tiếp:  v1'lt=((m1-m2)/(m1+m2))v1   v2'lt=(2m1/(m1+m2))v1
     Mềm trực tiếp:      p' = (m1+m2)v'            E' = (m1v')²/(2m1)+(m2v')²/(2m2)
     Mềm gián tiếp:      v'lt = m1v1/(m1+m2)
     δp = |p-p'|/p × 100%     δE = |E-E'|/E × 100%

   LƯU Ý: phần công thức "gián tiếp" trong tài liệu OCR gốc bị mờ/thiếu vài
   chỗ khi trích xuất — công thức dùng ở đây là công thức va chạm đàn hồi/mềm
   hoàn toàn chuẩn theo vật lý đại cương (đã tự kiểm chứng nội bộ, δp gián
   tiếp luôn ra 0% đúng như kỳ vọng lý thuyết). Bạn nên đối chiếu lại với đúng
   công thức trong tài liệu chính thức nếu có bản rõ hơn.

   ĐIỂM RÁP NỐI: dùng LabUtils.* và registerLabModule(). Không cần afterRender
   vì bài này không có đồ thị.
   ============================================================================ */

var M2_VALUES = [210,260,310,360,410]; // g — 5 khối lượng vật 2 cố định theo bộ thí nghiệm

function buildElasticTable(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">m₂ (g)</th>';
  h+='<th>t₁ (s)</th><th>v₁ (m/s)</th><th>t₁\' (s)</th><th>v₁\' (m/s)</th><th>t₂\' (s)</th><th>v₂\' (m/s)</th>';
  h+='</tr></thead><tbody>';
  M2_VALUES.forEach(function(m2){
    h+='<tr><td class="rl">'+m2+'</td>';
    ['t1','v1',"t1p","v1p","t2p","v2p"].forEach(function(key){
      h+='<td><input data-f="el-'+key+'-'+m2+'"></td>';
    });
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}
function buildSoftTable(){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">m₂ (g)</th>';
  h+='<th>t₁ (s)</th><th>v₁ (m/s)</th><th>t₁\' (s)</th><th>v\' = v₁\'=v₂\' (m/s)</th>';
  h+='</tr></thead><tbody>';
  M2_VALUES.forEach(function(m2){
    h+='<tr><td class="rl">'+m2+'</td>';
    ['t1','v1','t1p','v1p'].forEach(function(key){
      h+='<td><input data-f="so-'+key+'-'+m2+'"></td>';
    });
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

/* Bảng kết quả 5 dòng (m2, p, p', δp%, E, E', δE%) — sinh viên tự tính TOÀN BỘ,
   không phải ô chốt vàng (chỉ trung bình δp/δE cuối cùng mới là ô chốt). */
function buildResultTable(prefix){
  var h='<div class="tscroll"><table class="data"><thead><tr><th class="rl">m₂ (g)</th>';
  h+='<th>p (kg·m/s)</th><th>p\' (kg·m/s)</th><th>δp (%)</th><th>E (J)</th><th>E\' (J)</th><th>δE (%)</th>';
  h+='</tr></thead><tbody>';
  M2_VALUES.forEach(function(m2){
    h+='<tr><td class="rl">'+m2+'</td>';
    ['p','pp','dp','E','Ep','dE'].forEach(function(key){
      h+='<td><input data-f="'+prefix+'-'+key+'-'+m2+'"></td>';
    });
    h+='</tr>';
  });
  h+='</tbody></table></div>';
  return h;
}

function buildTabContent(cfg){
  var h='';
  h+=LabUtils.workBlock(cfg.prefix+'-w','Trình bày công thức và cách tính p, p\', δp, E, E\', δE cho '+cfg.desc+' (tại 1 giá trị m2 làm ví dụ minh họa, các giá trị còn lại tính tương tự).');
  h+=buildResultTable(cfg.prefix);
  h+='<p class="hint">'+cfg.formulaNote+'</p>';
  h+='<div class="cpbox"><div class="cptitle">Chốt kết quả — sai lệch trung bình qua 5 giá trị m₂</div><div class="'+LabUtils.cpGridClass()+'">';
  h+=LabUtils.cpItem(cfg.prefix+'-dpavg','δ<span class="ol">p</span> =','%')+LabUtils.cpItem(cfg.prefix+'-deavg','δ<span class="ol">E</span> =','%');
  h+='</div></div>';
  h+=LabUtils.workBlock(cfg.prefix+'-kl','Kết luận: định luật bảo toàn động lượng và bảo toàn động năng có được nghiệm đúng trong '+cfg.desc+' không? Giải thích.');
  return h;
}

/* courseLabel + labLabel: 'Vật lý I'/'Bài 4' cho PHYS101, 'Vật lý Đại cương'/
   'Bài 3' cho PHYS100 (cùng 1 bài thí nghiệm, khác số thứ tự theo môn) — chỉ
   đổi dòng tiêu đề đầu báo cáo, mọi phần còn lại giống hệt nhau. */
function buildLab4Doc(mode, courseLabel, labLabel){
  LabUtils.setMode(mode);
  var label = courseLabel || 'Vật lý I';
  var lab = labLabel || 'Bài 4';
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm '+label+' — '+lab+'</p>';
  h+='<h1 class="dhead">Định luật va chạm trên đệm không khí</h1>';
  h+='<p class="dsub">Laws of collision on air track</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Trình bày nhiệm vụ đo và phương pháp đo. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II. Bảng số liệu</h2>';
  h+='<div class="instr">';
  h+='m₁ (kg): <input data-f="const-m1" value="0.310"> &nbsp;·&nbsp; ';
  h+='s — khoảng cách 2 cổng quang (m): <input data-f="const-s" value="0.100"> &nbsp;·&nbsp; ';
  h+='v₂ (m/s, vật 2 đứng yên trước va chạm): 0';
  h+='</div>';

  h+='<h3 class="sub-title">Bảng 1 — Va chạm đàn hồi</h3>';
  h+=buildElasticTable();
  h+='<p class="hint">v₁='+LabUtils.frac('s','t₁')+' ; v₁\'='+LabUtils.frac('s','t₁\'')+' ; v₂\'='+LabUtils.frac('s','t₂\'')+'. Bảng này dùng chung cho cả 2 tab "Đàn hồi" bên dưới, không cần nhập lại.</p>';

  h+='<h3 class="sub-title">Bảng 2 — Va chạm mềm (2 vật dính nhau sau va chạm)</h3>';
  h+=buildSoftTable();
  h+='<p class="hint">v₁='+LabUtils.frac('s','t₁')+' ; v\'=v₁\'=v₂\'='+LabUtils.frac('s','t₁\'')+'. Bảng này dùng chung cho cả 2 tab "Mềm" bên dưới.</p>';
  /* Chỉ các cột thời gian t là số liệu đo trực tiếp; mọi cột vận tốc đều là giá
     trị tính ra nên phải có phần trình bày tính toán trước khi điền vào bảng. */
  h+=LabUtils.workBlock('w-v','Trình bày cách tính các cột vận tốc ở Bảng 1 và Bảng 2 (v₁, v₁\', v₂\', v\') — viết công thức, thế số tại 1 giá trị m₂ làm ví dụ minh họa, các giá trị còn lại tính tương tự — rồi điền đủ vào 2 bảng ở trên. Chỉ các cột thời gian t là số liệu đo trực tiếp.<br>'
    +'<span class="mformula">v = '+LabUtils.frac('s','t')+'</span>');
  h+='</div>';

  h+='<div class="sec"><h2 class="sec-title">III. Tính toán và xử lí số liệu</h2>';
  h+='<div class="mat-tabs">';
  h+='<button class="mat-tab active" data-mat="ed">1. Đàn hồi — trực tiếp</button>';
  h+='<button class="mat-tab" data-mat="ei">2. Đàn hồi — gián tiếp</button>';
  h+='<button class="mat-tab" data-mat="sd">3. Mềm — trực tiếp</button>';
  h+='<button class="mat-tab" data-mat="si">4. Mềm — gián tiếp</button>';
  h+='</div>';

  h+='<div class="mat-panel active" data-matp="ed">'+buildTabContent({
    prefix:'ed', desc:'va chạm đàn hồi — đo trực tiếp',
    formulaNote:'p = m₁v₁ ; p\' = m₁v₁\' + m₂v₂\' (dùng v₁\', v₂\' đo được) ; E = '+LabUtils.frac('p²','2m₁')+' ; E\' = '+LabUtils.frac('(m₁v₁\')²','2m₁')+' + '+LabUtils.frac('(m₂v₂\')²','2m₂')
  })+'</div>';

  h+='<div class="mat-panel" data-matp="ei">'+buildTabContent({
    prefix:'ei', desc:'va chạm đàn hồi — suy ra gián tiếp',
    formulaNote:'Suy v₁\', v₂\' bằng công thức lý thuyết va chạm đàn hồi 1D: v₁\'lt='+LabUtils.frac('m₁−m₂','m₁+m₂')+'·v₁ ; v₂\'lt='+LabUtils.frac('2m₁','m₁+m₂')+'·v₁ — không cần đo t₁\', t₂\'. δp lý thuyết luôn ≈0% vì công thức tự thỏa bảo toàn động lượng.'
  })+'</div>';

  h+='<div class="mat-panel" data-matp="sd">'+buildTabContent({
    prefix:'sd', desc:'va chạm mềm — đo trực tiếp',
    formulaNote:'p = m₁v₁ ; p\' = (m₁+m₂)v\' (dùng v\'=v₁\'=v₂\' đo được) ; E = '+LabUtils.frac('p²','2m₁')+' ; E\' = '+LabUtils.frac('(m₁v\')²','2m₁')+' + '+LabUtils.frac('(m₂v\')²','2m₂')
  })+'</div>';

  h+='<div class="mat-panel" data-matp="si">'+buildTabContent({
    prefix:'si', desc:'va chạm mềm — suy ra gián tiếp',
    formulaNote:'Suy v\' bằng công thức lý thuyết va chạm mềm hoàn toàn: v\'lt = '+LabUtils.frac('m₁v₁','m₁+m₂')+' — không cần đo t₁\'. δp lý thuyết luôn ≈0%, còn δE lý thuyết KHÔNG bằng 0 (động năng thực sự mất đi trong va chạm mềm, đây là điều đúng về mặt vật lý).'
  })+'</div>';

  h+='</div></div>';
  return h;
}

/* Lưu ý: việc chuyển tab .mat-tab / .mat-panel đã được engine xử lý CHUNG cho
   mọi bài (xem initDoc() trong file chính) — module này không cần tự gắn
   thêm listener, chỉ cần dùng đúng class/data-mat/data-matp là engine tự chạy. */

/* --------- Công thức đối chiếu --------- */
function computeLab4(F){
  var num=LabUtils.num, fm=LabUtils.fm;
  var m1=num(F['const-m1']), s=num(F['const-s']);
  var out={};

  function avg(arr){ var v=arr.filter(isFinite); return v.length? v.reduce(function(a,b){return a+b;},0)/v.length : NaN; }

  // ---- Đàn hồi: trực tiếp + gián tiếp, cùng đọc từ Bảng 1 ----
  var dpED=[], deED=[], dpEI=[], deEI=[];
  M2_VALUES.forEach(function(m2g){
    var m2=m2g/1000;
    var t1=num(F['el-t1-'+m2g]), t1p=num(F['el-t1p-'+m2g]), t2p=num(F['el-t2p-'+m2g]);
    var v1=s/t1, v1p=s/t1p, v2p=s/t2p;
    var p=m1*v1, E=p*p/(2*m1);

    // Trực tiếp
    var pp=m1*v1p+m2*v2p;
    var Ep=(m1*v1p)*(m1*v1p)/(2*m1) + (m2*v2p)*(m2*v2p)/(2*m2);
    if(isFinite(p)&&p!==0&&isFinite(pp)) dpED.push(Math.abs(p-pp)/p*100);
    if(isFinite(E)&&E!==0&&isFinite(Ep)) deED.push(Math.abs(E-Ep)/E*100);

    // Gián tiếp — suy từ v1 (không cần t1',t2')
    var v1t=((m1-m2)/(m1+m2))*v1, v2t=(2*m1/(m1+m2))*v1;
    var ppt=m1*v1t+m2*v2t;
    var Ept=(m1*v1t)*(m1*v1t)/(2*m1) + (m2*v2t)*(m2*v2t)/(2*m2);
    if(isFinite(p)&&p!==0&&isFinite(ppt)) dpEI.push(Math.abs(p-ppt)/p*100);
    if(isFinite(E)&&E!==0&&isFinite(Ept)) deEI.push(Math.abs(E-Ept)/E*100);
  });
  out['ed-dpavg']=fm(avg(dpED),2); out['ed-deavg']=fm(avg(deED),2);
  out['ei-dpavg']=fm(avg(dpEI),2); out['ei-deavg']=fm(avg(deEI),2);

  // ---- Mềm: trực tiếp + gián tiếp, cùng đọc từ Bảng 2 ----
  var dpSD=[], deSD=[], dpSI=[], deSI=[];
  M2_VALUES.forEach(function(m2g){
    var m2=m2g/1000;
    var t1=num(F['so-t1-'+m2g]), t1p=num(F['so-t1p-'+m2g]);
    var v1=s/t1, vp=s/t1p;
    var p=m1*v1, E=p*p/(2*m1);

    // Trực tiếp
    var pp=(m1+m2)*vp;
    var Ep=(m1*vp)*(m1*vp)/(2*m1) + (m2*vp)*(m2*vp)/(2*m2);
    if(isFinite(p)&&p!==0&&isFinite(pp)) dpSD.push(Math.abs(p-pp)/p*100);
    if(isFinite(E)&&E!==0&&isFinite(Ep)) deSD.push(Math.abs(E-Ep)/E*100);

    // Gián tiếp — suy từ v1 (không cần t1')
    var vt=(m1*v1)/(m1+m2);
    var ppt=(m1+m2)*vt;
    var Ept=(m1*vt)*(m1*vt)/(2*m1) + (m2*vt)*(m2*vt)/(2*m2);
    if(isFinite(p)&&p!==0&&isFinite(ppt)) dpSI.push(Math.abs(p-ppt)/p*100);
    if(isFinite(E)&&E!==0&&isFinite(Ept)) deSI.push(Math.abs(E-Ept)/E*100);
  });
  out['sd-dpavg']=fm(avg(dpSD),2); out['sd-deavg']=fm(avg(deSD),2);
  out['si-dpavg']=fm(avg(dpSI),2); out['si-deavg']=fm(avg(deSI),2);

  return out;
}

/* --------- Đăng ký module — dùng chung 1 nội dung cho 2 môn (PHYS101 Bài 4
   = PHYS100 Bài 3, cùng 1 bài thí nghiệm) --------- */
registerLabModule('PHYS101', 4, {
  title:'Định luật va chạm trên đệm không khí',
  buildDoc: function(mode){ return buildLab4Doc(mode, 'Vật lý I', 'Bài 4'); },
  compute: computeLab4
});
registerLabModule('PHYS100', 3, {
  title:'Định luật va chạm trên đệm không khí',
  buildDoc: function(mode){ return buildLab4Doc(mode, 'Vật lý Đại cương', 'Bài 3'); },
  compute: computeLab4
});
