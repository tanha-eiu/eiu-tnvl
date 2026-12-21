/* =====================================================================
   PHÂN TÍCH KẾT QUẢ (Báo cáo & điểm › Phân tích kết quả)
   Hai mục: Chuẩn đầu ra · Kỹ năng thí nghiệm.
   Mỗi mục đi theo cấp: Tất cả lớp → Lớp → Nhóm → Sinh viên (phiếu đánh giá).
   Trạng thái: S.an = {view, course, cls, grp, stu}
   ===================================================================== */
var AN_CHARTS={};
/* logo EIU nhúng sẵn (data URI) để xuất PDF không bị chặn vì ảnh khác nguồn */
var AN_LOGO='data:image/png;base64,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';
function anS(){ if(!S.an) S.an={view:'clo', course:null, cls:null, grp:null, stu:null}; return S.an; }
function anTarget(){ var v=null; try{ v=parseFloat(localStorage.getItem('eiu-clo-target')); }catch(e){} return (v!=null&&isFinite(v))?v:70; }
function anSetTarget(v){ try{ localStorage.setItem('eiu-clo-target',String(v)); }catch(e){} }
function anChart(id, cfg){
  var el=document.getElementById(id); if(!el || typeof Chart==='undefined') return;
  if(AN_CHARTS[id]){ try{ AN_CHARTS[id].destroy(); }catch(e){} }
  AN_CHARTS[id]=new Chart(el, cfg);
}
function anMean(a){ a=a.filter(function(v){return v!=null&&isFinite(v);}); return a.length? r1(a.reduce(function(x,y){return x+y;},0)/a.length) : null; }
function anSD(a){ a=a.filter(function(v){return v!=null&&isFinite(v);}); if(a.length<2) return null; var m=a.reduce(function(x,y){return x+y;},0)/a.length; return r1(Math.sqrt(a.reduce(function(s,v){return s+(v-m)*(v-m);},0)/(a.length-1))); }
function anCss(v){ return getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#888'; }
function anClasses(){ var a=anS(); return DB.classes.filter(function(c){ return !a.course||c.course===a.course; }).sort(function(x,y){return x.name.localeCompare(y.name,'vi',{numeric:true});}); }
function anStudentsOf(cid, gid){
  return DB.users.filter(function(u){ var g=groupOf(u.groupId); return u.role==='student' && g && g.classId===cid && (!gid||g.id===gid); })
    .sort(function(x,y){ return String(x.name).localeCompare(String(y.name),'vi'); });
}
function anRows(us){ return us.map(function(u){ return {u:u, g:groupOf(u.groupId), res:studentRubricScore(u)}; }); }

/* ---------- điều hướng ---------- */
function anGo(level, val){
  var a=anS();
  if(level==='view'){ a.view=val; a.grp=null; a.stu=null; }
  else if(level==='course'){ a.course=val||null; a.cls=null; a.grp=null; a.stu=null; }
  else if(level==='cls'){ a.cls=val||null; a.grp=null; a.stu=null; }
  else if(level==='grp'){ a.grp=val||null; a.stu=null; }
  else if(level==='stu'){ a.stu=val||null; }
  S.statQ=''; renderStats(); window.scrollTo(0,0);
}
function anBack(){ var a=anS(); if(a.stu) anGo('stu',null); else if(a.grp) anGo('grp',null); else if(a.cls) anGo('cls',null); }
function anOpenStudent(uid){ var u=userById(uid), g=u&&groupOf(u.groupId); if(!g) return; var a=anS(); a.course=g.course; a.cls=g.classId; a.grp=g.id; a.stu=uid; S.statQ=''; renderStats(); window.scrollTo(0,0); }
/* tương thích chỗ gọi cũ */
function switchStatsCourse(code){ anGo('course',code); }
function switchStatsClass(cid){ anGo('cls',cid); }
function statLookupPick(id){ anOpenStudent(id); }
function statLookupClear(){ S.statQ=''; renderStats(); }
function statLookup(v){
  S.statQ=v==null?'':String(v);
  clearTimeout(S.anQT);
  S.anQT=setTimeout(function(){ var box=document.getElementById('anResults'); if(box) box.innerHTML=anSearchResults(); },180);
}
function anSearchResults(){
  var q=(S.statQ||'').trim(); if(!q) return '';
  var nq=noDiacritics(q);
  var list=DB.users.filter(function(u){ return u.role==='student' && u.groupId && (String(u.mssv||'').indexOf(q)>=0 || noDiacritics(u.name).indexOf(nq)>=0); }).slice(0,8);
  if(!list.length) return '<div class="an-res-empty">Không tìm thấy sinh viên</div>';
  return list.map(function(u){ var g=groupOf(u.groupId), c=classOf(g.classId);
    return '<button onmousedown="anOpenStudent(\''+esc(u.id)+'\')"><b>'+esc(u.name)+'</b><span>'+mssvOf(u)+' · '+esc(c?c.name:'')+' · '+esc(g.name)+'</span></button>'; }).join('');
}

/* ---------- khung trang ---------- */
function renderStats(){
  var a=anS();
  if(a.cls && !classOf(a.cls)){ a.cls=null; a.grp=null; a.stu=null; }
  if(a.grp && !groupOf(a.grp)){ a.grp=null; a.stu=null; }
  var h='<div class="an-top"><div class="an-tabs">';
  [['clo','Chuẩn đầu ra','<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'],['skill','Kỹ năng thí nghiệm','<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>']].forEach(function(t){
    h+='<button class="'+(a.view===t[0]?'on':'')+'" onclick="anGo(\'view\',\''+t[0]+'\')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+t[2]+'</svg>'+t[1]+'</button>';
  });
  h+='</div><div class="an-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
    +'<input placeholder="Tìm sinh viên (MSSV, tên)" value="'+esc(S.statQ||'')+'" oninput="statLookup(this.value)" onfocus="statLookup(this.value)" onblur="setTimeout(function(){var r=document.getElementById(\'anResults\');if(r)r.innerHTML=\'\';},150)">'
    +'<div class="an-res" id="anResults"></div></div></div>';

  /* thanh vị trí: quay lại + đường dẫn */
  var c=a.cls?classOf(a.cls):null, g=a.grp?groupOf(a.grp):null, u=a.stu?userById(a.stu):null;
  h+='<div class="an-nav">';
  if(c) h+='<button class="back-btn" onclick="anBack()" title="Quay lại">‹ Quay lại</button>';
  h+='<nav class="an-crumb">';
  h+=c? '<a onclick="anGo(\'cls\',null)">Tất cả lớp</a>' : '<b>Tất cả lớp</b>';
  if(c) h+='<i>›</i>'+(g? '<a onclick="anGo(\'grp\',null)">'+esc(c.name)+'</a>' : '<b>'+esc(c.name)+'</b>');
  if(g) h+='<i>›</i>'+(u? '<a onclick="anGo(\'stu\',null)">'+esc(g.name)+'</a>' : '<b>'+esc(g.name)+'</b>');
  if(u) h+='<i>›</i><b>'+esc(u.name)+'</b>';
  h+='</nav><div class="spacer"></div>';
  if(!c){
    h+='<div class="gs-seg sm"><button class="'+(!a.course?'on':'')+'" onclick="anGo(\'course\',null)">Tất cả môn</button>';
    DB.courses.forEach(function(x){ h+='<button class="'+(a.course===x.code?'on':'')+'" onclick="anGo(\'course\',\''+x.code+'\')">'+x.code+'</button>'; });
    h+='</div>';
  }else if(!u){
    h+='<select class="gs-sel sm" onchange="anGo(\'cls\',this.value)">'+anClasses().concat(anClasses().some(function(x){return x.id===c.id;})?[]:[c]).map(function(x){ return '<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+'</option>'; }).join('')+'</select>';
    h+='<select class="gs-sel sm" onchange="anGo(\'grp\',this.value)"><option value="">Cả lớp</option>'+sortedGroups(c.id).map(function(x){ return '<option value="'+esc(x.id)+'"'+(g&&x.id===g.id?' selected':'')+'>'+esc(x.name)+'</option>'; }).join('')+'</select>';
  }
  if(a.view==='clo' && !u) h+='<button class="btn-ghost btn-sm" onclick="anSettings()">Cài đặt</button>';
  h+='</div>';

  S.anAfter=[];
  h+='<div id="anBody">'+(u? anStudentSheet(u) : a.view==='clo' ? (g?anCloGroup(g):c?anCloClass(c):anCloAll()) : (g?anSkGroup(g):c?anSkClass(c):anSkAll()))+'</div>';
  document.getElementById('adminBody').innerHTML=h;
  (S.anAfter||[]).forEach(function(f){ try{ f(); }catch(e){ console.error(e); } }); S.anAfter=[];
}
function anDefer(f){ (S.anAfter=S.anAfter||[]).push(f); }
function anSettings(){
  var b='<div class="an-set"><label>Ngưỡng đạt CLO của sinh viên<span>điểm trên thang 100</span><input id="anTh" class="gs-in" value="'+cloThreshold()+'"></label>'
    +'<label>Mục tiêu đạt của lớp<span>% sinh viên đạt ngưỡng</span><input id="anTg" class="gs-in" value="'+anTarget()+'"></label></div>';
  modalOpen('Cài đặt đánh giá CLO', b, '<button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="anSaveSettings()">Lưu</button>', 420);
}
function anSaveSettings(){
  var th=parseFloat(String(document.getElementById('anTh').value).replace(',','.')), tg=parseFloat(String(document.getElementById('anTg').value).replace(',','.'));
  if(!(th>=0&&th<=100) || !(tg>=0&&tg<=100)){ alert('Nhập số từ 0 đến 100.'); return; }
  setCloThreshold(th); anSetTarget(tg); closeModal(); renderStats();
}
function anCard(title, sub, body, cls){ return '<section class="an-card'+(cls?' '+cls:'')+'"><header><h3>'+title+'</h3>'+(sub?'<span>'+sub+'</span>':'')+'</header>'+body+'</section>'; }
function anTiles(arr){ return '<div class="gs-tiles">'+arr.map(function(t){ return '<div class="gs-tile"><span>'+t[0]+'</span><b'+(t[3]?' class="'+t[3]+'"':'')+'>'+t[1]+'</b><em>'+(t[2]||'')+'</em></div>'; }).join('')+'</div>'; }

/* =====================================================================
   CHUẨN ĐẦU RA
   ===================================================================== */
/* Một dòng "bullet": phân bố 4 mức (Giỏi → Chưa đạt) + vạch mục tiêu */
function anCloStats(rows, k){
  var th=cloThreshold();
  var v=rows.filter(function(r){return r.res.labsGraded>0;}).map(function(r){return r.res.clos[k];}).filter(function(x){return x!=null;});
  var bands=[0,0,0,0]; v.forEach(function(x){ var b=bandOf(x); bands[RUBRIC_BANDS.indexOf(b)]++; });
  var pass=v.filter(function(x){return x>=th;}).length;
  return {n:v.length, vals:v, bands:bands, pass:pass, pct:v.length?Math.round(pass*100/v.length):null, mean:anMean(v), sd:anSD(v)};
}
function anCloBullets(rows){
  var tg=anTarget(), th=cloThreshold();
  var h='<div class="an-bul-head"><span></span><span class="an-bul-leg"><i class="a"></i>Giỏi<i class="b"></i>Khá<i class="c"></i>Đạt<i class="d"></i>Chưa đạt<u></u>Mục tiêu '+gsNum(tg)+'%</span><span>Đạt ngưỡng '+gsNum(th)+'</span><span>TB ± SD</span></div>';
  cloList().forEach(function(k){
    var s=anCloStats(rows,k), ok=s.pct!=null&&s.pct>=tg;
    h+='<div class="an-bul"><div class="an-bul-k"><b>'+k+'</b><span>'+esc(CLO_INFO[k]||'')+'</span></div>';
    h+='<div class="an-bul-bar">';
    if(s.n){ ['a','b','c','d'].forEach(function(cl,i){ var w=s.bands[i]*100/s.n; if(w>0) h+='<i class="'+cl+'" style="width:'+w+'%" title="'+RUBRIC_BANDS[i].label+': '+s.bands[i]+' SV"></i>'; }); }
    h+='<u style="left:'+tg+'%"></u></div>';
    h+='<div class="an-bul-pct '+(s.pct==null?'':ok?'ok':'no')+'"><b>'+(s.pct==null?'—':s.pct+'%')+'</b><span>'+s.pass+'/'+s.n+' SV</span></div>';
    h+='<div class="an-bul-m"><b>'+gsNum(s.mean)+'</b><span>'+(s.sd==null?'':'± '+gsNum(s.sd))+'</span></div></div>';
  });
  return h;
}
/* Biểu đồ điểm CLO từng SV (chấm rải) + TB ± SD + đường ngưỡng */
function anCloStrip(id, rows){
  var th=cloThreshold(), clos=cloList(), pts=[], mean=[], sd=[];
  clos.forEach(function(k,i){
    var s=anCloStats(rows,k);
    s.vals.forEach(function(v,j){ pts.push({x:i+1+((j*37%17)/17-0.5)*0.45, y:v}); });
    if(s.mean!=null){ mean.push({x:i+1, y:s.mean}); if(s.sd!=null) sd.push({x:i+1,lo:Math.max(0,s.mean-s.sd),hi:Math.min(100,s.mean+s.sd)}); }
  });
  anDefer(function(){
    var sdPlugin={id:'sd', afterDatasetsDraw:function(ch){ var x=ch.scales.x, y=ch.scales.y, ctx=ch.ctx; ctx.save(); ctx.strokeStyle=anCss('--ink'); ctx.lineWidth=2;
      sd.forEach(function(s){ var px=x.getPixelForValue(s.x); ctx.beginPath(); ctx.moveTo(px,y.getPixelForValue(s.lo)); ctx.lineTo(px,y.getPixelForValue(s.hi));
        ctx.moveTo(px-7,y.getPixelForValue(s.lo)); ctx.lineTo(px+7,y.getPixelForValue(s.lo)); ctx.moveTo(px-7,y.getPixelForValue(s.hi)); ctx.lineTo(px+7,y.getPixelForValue(s.hi)); ctx.stroke(); }); ctx.restore(); }};
    anChart(id,{type:'scatter',data:{datasets:[
      {label:'Sinh viên', data:pts, pointRadius:4, pointHoverRadius:6, backgroundColor:'rgba(11,103,168,.35)', borderColor:'rgba(11,103,168,.7)'},
      {label:'Trung bình', data:mean, pointRadius:8, pointStyle:'rectRot', backgroundColor:anCss('--ink'), borderColor:anCss('--ink')},
      {label:'Ngưỡng '+gsNum(th), type:'line', data:[{x:0.5,y:th},{x:clos.length+0.5,y:th}], borderColor:anCss('--gD'), borderDash:[6,4], borderWidth:1.5, pointRadius:0}
    ]}, plugins:[sdPlugin], options:{maintainAspectRatio:false, animation:false,
      scales:{x:{min:0.5,max:clos.length+0.5,afterBuildTicks:function(ax){ ax.ticks=clos.map(function(_,i){return {value:i+1};}); },ticks:{callback:function(v){ return clos[v-1]||''; },font:{weight:'600'}},grid:{display:false}}, y:{min:0,max:100,title:{display:true,text:'Điểm CLO'}}},
      plugins:{legend:{position:'bottom',labels:{boxWidth:10,usePointStyle:true}},tooltip:{callbacks:{label:function(c){ return c.dataset.label+': '+gsNum(c.parsed.y); }}}}}});
  });
  return '<div class="an-chart"><canvas id="'+id+'"></canvas></div>';
}
/* Ma trận CLO × Bài: trung bình điểm CLO của từng bài */
function anCloLabMatrix(rows, course){
  var labs=labsForCourse(course), clos=cloList();
  var h='<div class="tscroll"><table class="an-mx"><thead><tr><th></th>';
  labs.forEach(function(l){ h+='<th title="'+esc(gsLabName(course,l.no))+'">'+labTag(course,l.no)+'</th>'; });
  h+='<th>Cả đợt</th></tr></thead><tbody>';
  clos.forEach(function(k){
    h+='<tr><th>'+k+'</th>';
    labs.forEach(function(l){
      var v=anMean(rows.map(function(r){ var L=r.res.labs.find(function(x){return x.lab===l.no;}); return L&&L.graded?L.clos[k]:null; }));
      h+='<td><span class="an-cell '+gsBandCls(v)+'">'+gsNum(v)+'</span></td>';
    });
    var all=anMean(rows.map(function(r){return r.res.clos[k];}));
    h+='<td><span class="an-cell strong '+gsBandCls(all)+'">'+gsNum(all)+'</span></td></tr>';
  });
  return h+'</tbody></table></div>';
}
function anCloKpis(rows){
  var th=cloThreshold(), sc=rows.filter(function(r){return r.res.labsGraded>0;});
  var avg=anMean(sc.map(function(r){return r.res.score;})), pass=sc.filter(function(r){return r.res.score>=th;}).length;
  var tl=0, gl=0, seen={};
  rows.forEach(function(r){ if(seen[r.g.id]) return; seen[r.g.id]=1; labsForCourse(r.g.course).forEach(function(l){ tl++; if(reportFullyGraded(reportOf(r.g.id,r.g.course,l.no))) gl++; }); });
  var met=cloList().filter(function(k){ var s=anCloStats(rows,k); return s.pct!=null&&s.pct>=anTarget(); }).length;
  return anTiles([
    ['Sinh viên', rows.length, Object.keys(seen).length+' nhóm'],
    ['Báo cáo đã chấm', gl+'<small>/'+tl+'</small>', tl?Math.round(gl*100/tl)+'% hoàn thành':''],
    ['Điểm báo cáo TB', gsNum(avg), bandOf(avg)?bandOf(avg).label+' · '+pass+'/'+sc.length+' SV ≥ '+gsNum(th):'chưa có điểm', 'gs-score '+gsBandCls(avg)],
    ['CLO đạt mục tiêu', met+'<small>/'+cloList().length+'</small>', 'mục tiêu ≥ '+gsNum(anTarget())+'% SV đạt', met===cloList().length?'gs-score a':'']
  ]);
}
function anCloAll(){
  var cls=anClasses(), a=anS();
  var all=[]; cls.forEach(function(c){ all=all.concat(anRows(anStudentsOf(c.id))); });
  if(!cls.length) return '<div class="an-empty">Chưa có lớp nào.</div>';
  var h=anCloKpis(all);
  h+=anCard('Mức đạt chuẩn đầu ra', a.course?a.course:'Tất cả môn', anCloBullets(all));
  h+='<div class="an-sec-t">Các lớp</div><div class="an-cards">';
  var th=cloThreshold(), tg=anTarget();
  cls.forEach(function(c){
    var rows=anRows(anStudentsOf(c.id)), m=anMean(rows.filter(function(r){return r.res.labsGraded>0;}).map(function(r){return r.res.score;}));
    h+='<button class="an-ccard" onclick="anGo(\'cls\',\''+esc(c.id)+'\')"><div class="an-ccard-h"><div><b>'+esc(c.name)+'</b><span>'+c.course+' · '+rows.length+' SV</span></div><strong class="gs-score '+gsBandCls(m)+'">'+gsNum(m)+'</strong></div><div class="an-ccard-b">';
    cloList().forEach(function(k){ var s=anCloStats(rows,k); h+='<div><span>'+k+'</span><div class="an-lbar"><i class="'+(s.pct==null?'':s.pct>=tg?'a':'d')+'" style="width:'+(s.pct||0)+'%"></i><u style="left:'+tg+'%"></u></div><em>'+(s.pct==null?'—':s.pct+'%')+'</em></div>'; });
    h+='</div></button>';
  });
  h+='</div>';
  return h;
}
function anCloClass(c){
  var rows=anRows(anStudentsOf(c.id));
  if(!rows.length) return '<div class="an-empty">Lớp chưa có sinh viên.</div>';
  var h=anCloKpis(rows);
  h+=anCard('Mức đạt chuẩn đầu ra', esc(c.name)+' · '+c.course, anCloBullets(rows));
  h+='<div class="an-two">'+anCard('Phân bố điểm CLO', 'mỗi chấm là một sinh viên · ◆ trung bình, thanh ± SD', anCloStrip('anStrip',rows))
    +anCard('CLO theo bài', 'điểm CLO trung bình của lớp', anCloLabMatrix(rows,c.course))+'</div>';
  h+='<div class="an-sec-t">Các nhóm</div>'+anGroupCards(c,'clo');
  h+='<div class="an-foot"><button class="btn-ghost btn-sm" onclick="S.subCourse=null;S.subClass=\''+esc(c.id)+'\';exportAccredExcel()">Xuất báo cáo CLO (Excel)</button></div>';
  return h;
}
function anGroupCards(c, mode){
  var th=cloThreshold(), cfg=skCfg(), ev=skEvals().filter(function(e){return String(e.classId)===String(c.id);}), clsAvg=skAvg(ev);
  var h='<div class="an-cards">';
  sortedGroups(c.id).forEach(function(g){
    var us=anStudentsOf(c.id,g.id), rows=anRows(us);
    h+='<button class="an-ccard" onclick="anGo(\'grp\',\''+esc(g.id)+'\')"><div class="an-ccard-h"><div><b>'+esc(g.name)+'</b><span>'+us.length+' sinh viên</span></div>';
    if(mode==='clo'){
      var m=anMean(rows.filter(function(r){return r.res.labsGraded>0;}).map(function(r){return r.res.score;}));
      h+='<strong class="gs-score '+gsBandCls(m)+'">'+gsNum(m)+'</strong></div><div class="an-ccard-b">';
      cloList().forEach(function(k){ var v=anMean(rows.map(function(r){return r.res.clos[k];})); h+='<div><span>'+k+'</span><div class="an-lbar"><i class="'+gsBandCls(v)+'" style="width:'+(v||0)+'%"></i><u style="left:'+th+'%"></u></div><em>'+gsNum(v)+'</em></div>'; });
    }else{
      var gev=ev.filter(function(e){ return us.some(function(u){return u.id===e.studentId;}); }), ga=skAvg(gev);
      var vals=cfg.skills.map(function(k){return ga[k.id];}).filter(function(v){return v!=null;});
      var m2=vals.length?vals.reduce(function(x,y){return x+y;},0)/vals.length:null;
      h+='<strong class="sk-num '+skBand(m2)+'">'+skFmt(m2)+'</strong></div><div class="an-ccard-b">';
      cfg.skills.forEach(function(k,i){ var v=ga[k.id]; h+='<div><span>'+skCode(k,i)+'</span><div class="an-lbar"><i class="sk-'+skBand(v)+'" style="width:'+(v==null?0:v/3*100)+'%"></i>'+(clsAvg[k.id]!=null?'<u style="left:'+(clsAvg[k.id]/3*100)+'%"></u>':'')+'</div><em>'+skFmt(v)+'</em></div>'; });
    }
    h+='</div></button>';
  });
  return h+'</div>';
}
function anCloGroup(g){
  var c=classOf(g.classId), rows=anRows(anStudentsOf(c.id,g.id)), th=cloThreshold();
  if(!rows.length) return '<div class="an-empty">Nhóm chưa có sinh viên.</div>';
  var h=anCloKpis(rows);
  var tb='<div class="tscroll"><table class="list an-mt"><thead><tr><th>Sinh viên</th><th class="c">Chuyên cần</th><th class="c">Điểm trừ</th><th class="c">Điểm báo cáo</th>';
  cloList().forEach(function(k){ tb+='<th class="c">'+k+'</th>'; });
  tb+='<th></th></tr></thead><tbody>';
  rows.forEach(function(r){
    tb+='<tr class="clickable" onclick="anGo(\'stu\',\''+esc(r.u.id)+'\')"><td><b>'+esc(r.u.name)+'</b><div class="tiny muted">'+mssvOf(r.u)+'</div></td><td class="c">'+gsNum(r.res.ccAvg)+'</td><td class="c">'+(r.res.nDed?'<span class="gs-neg">−'+gsNum(r.res.dedPts)+'</span>':'0')+'</td>';
    tb+='<td class="c"><b class="gs-score '+gsBandCls(r.res.score)+'">'+gsNum(r.res.score)+'</b></td>';
    cloList().forEach(function(k){ var v=r.res.clos[k]; tb+='<td class="c"><span class="an-cell '+(v==null?'na':v>=th?'a':'d')+'">'+gsNum(v)+'</span></td>'; });
    tb+='<td class="r"><span class="an-go">Phiếu ›</span></td></tr>';
  });
  tb+='</tbody></table></div>';
  h+=anCard('Thành viên', 'bấm vào sinh viên để xem phiếu đánh giá', tb);
  h+='<div class="an-two">'+anCard('Mức đạt chuẩn đầu ra của nhóm', '', anCloBullets(rows))+anCard('CLO theo bài', 'trung bình nhóm', anCloLabMatrix(rows,c.course))+'</div>';
  return h;
}

/* =====================================================================
   KỸ NĂNG THÍ NGHIỆM
   ===================================================================== */
function anSkData(cid, gid){
  var cfg=skCfg(), ev=skEvals().filter(function(e){return String(e.classId)===String(cid);});
  var us=anStudentsOf(cid,gid), ids={}; us.forEach(function(u){ids[u.id]=1;});
  var mine=gid? ev.filter(function(e){return ids[e.studentId];}) : ev;
  var per={}; us.forEach(function(u){ per[u.id]=skAvg(ev.filter(function(e){return e.studentId===u.id;})); });
  return {K:cfg.skills, ev:ev, sub:mine, us:us, per:per, avg:skAvg(mine), clsAvg:skAvg(ev)};
}
function anSkMean(o,K){ var v=K.map(function(k){return o[k.id];}).filter(function(x){return x!=null;}); return v.length? v.reduce(function(a,b){return a+b;},0)/v.length : null; }
function anSkAll(){
  var cls=anClasses(), K=skCfg().skills;
  if(!cls.length) return '<div class="an-empty">Chưa có lớp nào.</div>';
  var h='<div class="an-sec-t">Chọn lớp để xem phân tích kỹ năng</div><div class="an-cards">';
  cls.forEach(function(c){
    var d=anSkData(c.id), m=anSkMean(d.avg,K), nos={}; d.ev.forEach(function(e){nos[e.no]=1;});
    h+='<button class="an-ccard" onclick="anGo(\'cls\',\''+esc(c.id)+'\')"><div class="an-ccard-h"><div><b>'+esc(c.name)+'</b><span>'+c.course+' · '+d.us.length+' SV · '+Object.keys(nos).length+' buổi đã đánh giá</span></div><strong class="sk-num '+skBand(m)+'">'+skFmt(m)+'</strong></div><div class="an-ccard-b">';
    if(!d.ev.length) h+='<div class="an-none">Chưa có đánh giá</div>';
    else K.forEach(function(k,i){ var v=d.avg[k.id]; h+='<div><span>'+skCode(k,i)+'</span><div class="an-lbar"><i class="sk-'+skBand(v)+'" style="width:'+(v==null?0:v/3*100)+'%"></i></div><em>'+skFmt(v)+'</em></div>'; });
    h+='</div></button>';
  });
  return h+'</div>';
}
function anSkKpis(d, label){
  var K=d.K, m=anSkMean(d.avg,K), weakI=-1;
  K.forEach(function(k,i){ if(d.avg[k.id]!=null && (weakI<0 || d.avg[k.id]<d.avg[K[weakI].id])) weakI=i; });
  var need=d.us.filter(function(u){ return K.some(function(k){ return d.per[u.id][k.id]!=null && d.per[u.id][k.id]<1.5; }); });
  var ge2=d.us.filter(function(u){ var v=anSkMean(d.per[u.id],K); return v!=null&&v>=2; }).length;
  var nos={}; d.sub.forEach(function(e){nos[e.no]=1;});
  return anTiles([
    ['Trung bình '+label, skFmt(m)+'<small>/3</small>', Object.keys(nos).length+' buổi · '+d.sub.length+' lượt đánh giá', 'sk-num '+skBand(m)],
    ['Kỹ năng yếu nhất', weakI>=0?''+skCode(K[weakI],weakI):'—', weakI>=0?esc(K[weakI].name)+' · '+skFmt(d.avg[K[weakI].id]):''],
    ['Cần hỗ trợ', need.length, 'có kỹ năng TB dưới 1,5', need.length?'gs-neg':''],
    ['Đạt TB ≥ 2', ge2+'<small>/'+d.us.length+'</small>', 'sinh viên']
  ]);
}
function anSkBars(o, ref, K){
  var h='<div class="an-sklist">';
  K.forEach(function(k,i){
    var v=o[k.id], cv=ref?ref[k.id]:null;
    h+='<div class="an-sk"><b>'+skCode(k,i)+'</b><div><span>'+esc(k.name)+'</span>'+(k.clo?'<em>'+esc(k.clo)+'</em>':'')+'</div><div class="an-lbar"><i class="sk-'+skBand(v)+'" style="width:'+(v==null?0:v/3*100)+'%"></i>'+(cv!=null?'<u style="left:'+(cv/3*100)+'%" title="TB lớp '+skFmt(cv)+'"></u>':'')+'</div><strong>'+skFmt(v)+'</strong></div>';
  });
  return h+'</div>';
}
function anSkHeat(d){
  var K=d.K, h='<div class="tscroll"><table class="list sks-heat"><thead><tr><th class="l" style="min-width:180px;">Sinh viên</th>';
  K.forEach(function(k,i){ h+='<th title="'+esc(k.name)+'">'+skCode(k,i)+'</th>'; });
  h+='<th>TB</th></tr></thead><tbody>';
  d.us.forEach(function(u){
    h+='<tr onclick="anOpenStudent(\''+esc(u.id)+'\')"><td class="l"><b>'+esc(u.name)+'</b> <span class="tiny muted">'+mssvOf(u)+'</span></td>';
    K.forEach(function(k){ var v=d.per[u.id][k.id]; h+='<td><span class="sks-c '+skBand(v)+'">'+skFmt(v)+'</span></td>'; });
    var m=anSkMean(d.per[u.id],K); h+='<td><b>'+skFmt(m)+'</b></td></tr>';
  });
  h+='<tr class="avg"><td class="l"><b>Trung bình</b></td>';
  K.forEach(function(k){ var v=d.avg[k.id]; h+='<td><span class="sks-c '+skBand(v)+'">'+skFmt(v)+'</span></td>'; });
  h+='<td><b>'+skFmt(anSkMean(d.avg,K))+'</b></td></tr></tbody></table></div><div class="sks-legend"><span class="sks-c good">≥ 2,3 tốt</span><span class="sks-c ok">1,5 – 2,3 đạt</span><span class="sks-c low">&lt; 1,5 cần hỗ trợ</span></div>';
  return h;
}
function anSkClass(c){
  var d=anSkData(c.id);
  if(!d.K.length) return '<div class="an-empty">Chưa có danh sách kỹ năng.</div>';
  if(!d.ev.length) return '<div class="an-empty">Lớp chưa có đánh giá kỹ năng. Đánh giá tại Buổi thí nghiệm › Kỹ năng.</div>';
  var h=anSkKpis(d,'lớp');
  h+='<div class="an-two">'+anCard('Hồ sơ kỹ năng của lớp','trung bình các buổi','<div class="an-chart tall"><canvas id="anSkRadar"></canvas></div>')
    +anCard('Từng kỹ năng','thang 0–3',anSkBars(d.avg,null,d.K))+'</div>';
  h+='<div class="an-sec-t">Các nhóm <span>vạch: trung bình lớp</span></div>'+anGroupCards(c,'skill');
  var tns=sessionsOfClass(c.id).filter(function(x){ return d.ev.some(function(e){return e.no===x.no;}); });
  if(tns.length>1){
    h+=anCard('Tiến bộ qua các buổi','trung bình lớp từng kỹ năng','<div class="an-chart"><canvas id="anSkTrend"></canvas></div>');
    anDefer(function(){
      var pal=['#5b50e6','#0b67a8','#0f7b55','#a26a00','#c0392b','#7b4fb8','#00838f','#6d4c41','#455a64','#ad1457'];
      anChart('anSkTrend',{type:'line',data:{labels:tns.map(function(x){return 'Buổi '+x.ord;}),
        datasets:d.K.map(function(k,i){ return {label:''+skCode(k,i), data:tns.map(function(x){ var a=skAvg(d.ev.filter(function(e){return e.no===x.no;})); return a[k.id]==null?null:skRound(a[k.id]); }), borderColor:pal[i%pal.length], backgroundColor:pal[i%pal.length], tension:.3, spanGaps:true, pointRadius:3}; })},
        options:{maintainAspectRatio:false,animation:false,scales:{y:{min:0,max:3,ticks:{stepSize:1}}},plugins:{legend:{position:'bottom',labels:{boxWidth:10}}}}});
    });
  }
  h+=anCard('Kỹ năng theo sinh viên','bấm vào tên để xem phiếu đánh giá',anSkHeat(d));
  h+='<div class="an-foot"><button class="btn-ghost btn-sm" onclick="S.skClass=\''+esc(c.id)+'\';skExport()">Xuất báo cáo kỹ năng (Excel)</button></div>';
  anDefer(function(){ skDrawRadar('anSkRadar', d.K, [{label:'Trung bình lớp', data:d.avg}], false); });
  return h;
}
function anSkGroup(g){
  var c=classOf(g.classId), d=anSkData(c.id,g.id);
  if(!d.sub.length) return '<div class="an-empty">Nhóm chưa có đánh giá kỹ năng.</div>';
  var h=anSkKpis(d,'nhóm');
  h+='<div class="an-two">'+anCard('Hồ sơ kỹ năng của nhóm','so với trung bình lớp','<div class="an-chart tall"><canvas id="anSkRadarG"></canvas></div>')
    +anCard('Từng kỹ năng','vạch: trung bình lớp',anSkBars(d.avg,d.clsAvg,d.K))+'</div>';
  h+=anCard('Thành viên','bấm vào tên để xem phiếu đánh giá',anSkHeat(d));
  anDefer(function(){ skDrawRadar('anSkRadarG', d.K, [{label:g.name, data:d.avg},{label:'Trung bình lớp', data:d.clsAvg}], false); });
  return h;
}

/* =====================================================================
   PHIẾU ĐÁNH GIÁ KẾT QUẢ THÍ NGHIỆM (một sinh viên) + xuất PDF
   ===================================================================== */
function anStudentSheet(u){
  var g=groupOf(u.groupId), c=classOf(g.classId), res=studentRubricScore(u), th=cloThreshold();
  var course=(DB.courses.find(function(x){return x.code===g.course;})||{}).name||'';
  var h='<div class="an-sheet-tools"><button class="btn-primary btn-sm" onclick="anExportPdf(\''+esc(u.id)+'\')">'+ic('save')+'Xuất PDF</button></div>';
  h+='<article class="an-sheet" id="anSheet">';
  var now=srvNow(), p2=function(n){return n<10?'0'+n:''+n;};
  var stamp=p2(now.getHours())+':'+p2(now.getMinutes())+', ngày '+p2(now.getDate())+'/'+p2(now.getMonth()+1)+'/'+now.getFullYear();
  var gv=c&&c.teacherId?userName(c.teacherId):'—';
  h+='<div class="an-sh-org"><div class="an-sh-unit"><img src="'+AN_LOGO+'" alt="EIU"><b class="k">KHOA GIÁO DỤC ĐẠI CƯƠNG</b><b>BỘ MÔN VẬT LÝ</b></div><span>Thời gian xuất: '+stamp+'</span></div>';
  h+='<h1 class="an-sh-title">Phiếu đánh giá kết quả thí nghiệm</h1>';
  h+='<header class="an-sh-head"><div class="an-sh-id"><i>'+gsInitials(u.name)+'</i><div><h2>'+esc(u.name)+'</h2>'
    +'<dl><div><dt>MSSV</dt><dd>'+mssvOf(u)+'</dd></div><div><dt>Lớp</dt><dd>'+esc(c?c.name:'')+'</dd></div><div><dt>Nhóm</dt><dd>'+esc(g.name)+'</dd></div><div><dt>Học phần</dt><dd>'+g.course+(course?' – '+esc(course):'')+'</dd></div><div><dt>Giảng viên phụ trách</dt><dd>'+esc(gv)+'</dd></div></dl></div></div>';
  h+='<div class="an-sh-score '+gsBandCls(res.score)+'"><span>Điểm báo cáo</span><b>'+gsNum(res.score)+'<small>/100</small></b>'+gsPill(res.score)+'</div></header>';

  h+='<section class="an-sec"><h3><em>1</em>Điểm thí nghiệm</h3><div class="tscroll"><table class="list an-sh-t"><thead><tr><th>Bài thí nghiệm</th><th class="c">Báo cáo nhóm</th><th class="c">Chuyên cần</th><th class="c">Điểm trừ</th><th class="c">Điểm bài</th></tr></thead><tbody>';
  res.labs.forEach(function(L){
    h+='<tr><td><span class="gs-labno">'+labCode(g.course,L.lab)+'</span>'+esc(gsLabName(g.course,L.lab))
      +(L.deds.length?'<div class="an-dreasons">'+L.deds.map(function(d){return '<span>'+esc(d.reason)+' · '+d.clo+'</span>';}).join('')+'</div>':'')+'</td>';
    h+='<td class="c">'+gsNum(L.group)+'</td><td class="c">'+gsNum(L.cc)+'</td><td class="c">'+(L.deds.length?'<span class="gs-neg">−'+gsNum(DED_PTS/2*L.deds.length)+'</span>':'0')+'</td>';
    h+='<td class="c">'+(L.graded?'<b class="gs-score '+gsBandCls(L.score)+'">'+gsNum(L.score)+'</b>':'<span class="muted">chưa chấm</span>')+'</td></tr>';
  });
  h+='</tbody><tfoot><tr><td>Tổng kết · đã chấm '+res.labsGraded+'/'+res.labsTotal+' bài</td><td></td><td class="c">'+gsNum(res.ccAvg)+'</td><td class="c">'+(res.nDed?'<span class="gs-neg">−'+gsNum(res.dedPts)+'</span>':'0')+'</td><td class="c"><b class="gs-score '+gsBandCls(res.score)+'">'+gsNum(res.score)+'</b></td></tr></tfoot></table></div></section>';

  h+='<section class="an-sec"><h3><em>2</em>Mức đạt chuẩn đầu ra <span>ngưỡng đạt '+gsNum(th)+'</span></h3><div class="an-sh-clos">';
  cloList().forEach(function(k){
    var v=res.clos[k], ok=v!=null&&v>=th;
    h+='<div class="an-sh-clo'+(v==null?'':ok?' ok':' no')+'"><div><b>'+k+'</b><span>'+(v==null?'chưa có dữ liệu':ok?'Đạt':'Chưa đạt')+'</span></div><strong>'+gsNum(v)+'</strong><div class="an-meter sm"><i class="'+(v==null?'':ok?'ok':'no')+'" style="width:'+(v||0)+'%"></i><u style="left:'+th+'%"></u></div><p>'+esc(CLO_INFO[k]||'')+'</p></div>';
  });
  h+='</div></section>';

  var d=anSkData(c.id), K=d.K, me=d.per[u.id]||{}, n=d.ev.filter(function(e){return e.studentId===u.id;}).length;
  h+='<section class="an-sec"><h3><em>3</em>Kỹ năng thí nghiệm</h3>';
  if(!K.length || !n) h+='<div class="an-none">Chưa có đánh giá kỹ năng.</div>';
  else{
    h+='<div class="an-two flat"><div class="an-chart tall"><canvas id="anStuRadar"></canvas></div>'+anSkBars(me,d.clsAvg,K)+'</div>';
    var notes=d.ev.filter(function(e){return e.studentId===u.id && e.note;}).sort(function(a,b){return sessOrd(a.classId,a.no)-sessOrd(b.classId,b.no);});
    if(notes.length) h+='<div class="an-notes"><b>Nhận xét của giảng viên</b>'+notes.map(function(e){ return '<p><em>Buổi '+sessOrd(e.classId,e.no)+'</em>'+esc(e.note)+'</p>'; }).join('')+'</div>';
    h+='<details class="an-det"><summary>Đánh giá từng buổi</summary><div class="tscroll">'+skStudentTable(u.id,c.id)+'</div></details>';
    anDefer(function(){ skDrawRadar('anStuRadar', K, [{label:u.name, data:me},{label:'Trung bình lớp', data:d.clsAvg}], true); });
  }
  h+='</section></article>';
  return h;
}
function anExportPdf(uid){
  var el=document.getElementById('anSheet'), u=userById(uid);
  if(!el){ return; }
  if(typeof html2canvas==='undefined' || !window.jspdf || !window.jspdf.jsPDF){ alert('Chưa tải được thư viện xuất PDF (html2canvas / jsPDF). Kiểm tra kết nối mạng, bấm Tải lại rồi thử lại.'); return; }
  var tId=showToast('Đang tạo PDF…','loading');
  var det=el.querySelector('.an-det'); if(det) det.open=true;
  el.classList.add('pdf-mode');
  var top=el.getBoundingClientRect().top, breaks=[];
  el.querySelectorAll('.an-sec, tr, .an-sh-clo, .an-sk, .an-notes p').forEach(function(x){ breaks.push(x.getBoundingClientRect().top-top); });
  var img=el.querySelector('.an-sh-unit img');
  var ready=(img && !img.complete) ? new Promise(function(r){ img.onload=img.onerror=r; setTimeout(r,2000); }) : Promise.resolve();
  var fonts=(document.fonts&&document.fonts.ready)?document.fonts.ready:Promise.resolve();
  var shot=function(withImg){
    return html2canvas(el,{scale:2, backgroundColor:'#ffffff', useCORS:true, logging:false,
      ignoreElements:function(n){ return !withImg && n.tagName==='IMG'; }});
  };
  Promise.all([ready,fonts]).then(function(){ return shot(true).catch(function(e){ console.warn('PDF: chụp kèm logo lỗi, thử lại không logo', e); return shot(false); }); })
  .then(function(cv){
    try{ cv.getContext('2d').getImageData(0,0,1,1); }catch(e){ return shot(false); }
    return cv;
  })
  .then(function(cv){
    el.classList.remove('pdf-mode');
    var pdf=new window.jspdf.jsPDF({orientation:'portrait', unit:'mm', format:'a4'});
    var pw=210, ph=297, m=10, iw=pw-2*m, scale=cv.width/iw, pageH=(ph-2*m)*scale, y=0, first=true;
    var bpx=breaks.map(function(x){return x*2;}).sort(function(a,b){return a-b;});
    while(y<cv.height-2){
      var end=Math.min(y+pageH, cv.height);
      if(end<cv.height){ var cand=bpx.filter(function(x){ return x>y+pageH*0.4 && x<=end; }); if(cand.length) end=cand[cand.length-1]; }
      var sl=document.createElement('canvas'); sl.width=cv.width; sl.height=Math.ceil(end-y);
      var cx=sl.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,sl.width,sl.height);
      cx.drawImage(cv,0,y,cv.width,end-y,0,0,cv.width,end-y);
      if(!first) pdf.addPage(); first=false;
      pdf.addImage(sl.toDataURL('image/jpeg',0.92),'JPEG',m,m,iw,(end-y)/scale);
      y=end;
    }
    var name='PhieuDanhGia_'+String(u&&u.mssv||uid)+'_'+noDiacritics(u?u.name:'').replace(/[^a-z0-9]+/gi,'-')+'.pdf';
    pdf.save(name); updateToast(tId,'Đã xuất '+name,'success');
  }).catch(function(e){
    el.classList.remove('pdf-mode'); console.error('Xuất PDF lỗi:', e);
    updateToast(tId,'Không tạo được PDF: '+(e&&e.message?e.message:e),'error');
  });
}

/* ---------- CSS ---------- */
(function(){
  if(document.getElementById('anCss')) return;
  var st=document.createElement('style'); st.id='anCss';
  st.textContent=[
  '.back-btn{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:10px;padding:6px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;}',
  '.back-btn:hover{border-color:var(--accent);color:var(--accent-text);}',
  '.backbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;} .backbar .crumbs{margin:0;}',
  '.an-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;}',
  '.an-tabs{display:inline-flex;gap:4px;padding:4px;border-radius:14px;background:var(--surface);border:1px solid var(--line-soft);}',
  '.an-tabs button{display:flex;align-items:center;gap:8px;border:0;background:none;padding:9px 18px;border-radius:10px;font:inherit;font-size:14px;font-weight:600;color:var(--ink-soft);cursor:pointer;}',
  '.an-tabs button svg{width:18px;height:18px;} .an-tabs button.on{background:var(--paper);color:var(--accent-text);box-shadow:var(--shadow-sm);}',
  '.an-search{position:relative;display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:var(--paper);width:300px;max-width:100%;}',
  '.an-search svg{width:16px;height:16px;color:var(--ink-soft);flex:none;} .an-search input{border:0;outline:0;background:none;font:inherit;font-size:13.5px;padding:10px 0;width:100%;color:var(--ink);}',
  '.an-res{position:absolute;left:-1px;right:-1px;top:calc(100% + 4px);z-index:40;background:var(--paper);border-radius:12px;box-shadow:var(--shadow-lg);overflow:hidden;} .an-res:empty{display:none;}',
  '.an-res button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line-soft);background:none;padding:9px 14px;font:inherit;cursor:pointer;color:var(--ink);} .an-res button:hover{background:var(--surface);}',
  '.an-res b{display:block;font-size:13.5px;} .an-res span{font-size:12px;color:var(--ink-soft);} .an-res-empty{padding:12px 14px;font-size:13px;color:var(--ink-soft);}',
  '.an-nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;margin-bottom:14px;border-radius:14px;background:var(--paper);border:1px solid var(--line-soft);}',
  '.an-nav .spacer,.an-top .spacer,.gs-filter .spacer{flex:1;}',
  '.an-crumb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:14px;} .an-crumb a{color:var(--accent-text);cursor:pointer;font-weight:500;} .an-crumb a:hover{text-decoration:underline;} .an-crumb i{font-style:normal;color:var(--ink-soft);} .an-crumb b{font-weight:600;}',
  '.gs-seg.sm button{padding:5px 10px;font-size:12.5px;} .gs-sel.sm{padding:6px 10px;font-size:13px;}',
  '.gs-tile b small{font-size:14px;color:var(--ink-soft);font-weight:500;margin-left:2px;}',
  '.sk-num.good{color:#2e7d32;} .sk-num.ok{color:#a26a00;} .sk-num.low{color:#c0392b;} .sk-num.na{color:var(--ink-soft);}',
  '.an-card{background:var(--paper);border:1px solid var(--line-soft);border-radius:16px;box-shadow:var(--shadow-sm);margin-bottom:14px;overflow:hidden;}',
  '.an-card>header{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:14px 18px 10px;} .an-card>header h3{margin:0;font-size:15px;} .an-card>header span{font-size:12.5px;color:var(--ink-soft);}',
  '.an-card .tscroll{border-top:1px solid var(--line-soft);}',
  '.an-empty{padding:40px 20px;text-align:center;color:var(--ink-soft);background:var(--paper);border:1px dashed var(--line);border-radius:16px;}',
  '.an-none{font-size:13px;color:var(--ink-soft);padding:6px 0;}',
  '.an-sec-t{display:flex;align-items:baseline;gap:10px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);margin:6px 2px 10px;} .an-sec-t span{text-transform:none;letter-spacing:0;font-weight:400;font-size:12px;}',
  /* bullet CLO */
  '.an-bul-head,.an-bul{display:grid;grid-template-columns:minmax(200px,1.2fr) minmax(180px,2fr) 96px 90px;gap:16px;align-items:center;padding:0 18px;}',
  '.an-bul-head{font-size:11.5px;color:var(--ink-soft);padding-bottom:8px;} .an-bul-head span:nth-child(3),.an-bul-head span:nth-child(4){text-align:right;}',
  '.an-bul-leg{display:flex;align-items:center;gap:6px;flex-wrap:wrap;} .an-bul-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-left:6px;} .an-bul-leg i:first-child{margin-left:0;}',
  '.an-bul-leg i.a{background:var(--gA);} .an-bul-leg i.b{background:var(--gB);} .an-bul-leg i.c{background:var(--gC);} .an-bul-leg i.d{background:var(--gD);} .an-bul-leg u{display:inline-block;width:2px;height:12px;background:var(--ink);margin-left:8px;}',
  '.an-bul{padding-top:12px;padding-bottom:12px;border-top:1px solid var(--line-soft);} .an-bul:last-child{padding-bottom:16px;}',
  '.an-bul-k b{display:block;font-size:15px;} .an-bul-k span{display:block;font-size:12px;color:var(--ink-soft);line-height:1.35;}',
  '.an-bul-bar{position:relative;display:flex;height:22px;border-radius:6px;background:var(--surface-hover);overflow:visible;}',
  '.an-bul-bar i{height:100%;} .an-bul-bar i:first-child{border-radius:6px 0 0 6px;} .an-bul-bar i:last-of-type{border-radius:0 6px 6px 0;} .an-bul-bar i:only-of-type{border-radius:6px;}',
  '.an-bul-bar i.a{background:var(--gA);} .an-bul-bar i.b{background:var(--gB);} .an-bul-bar i.c{background:var(--gC);} .an-bul-bar i.d{background:var(--gD);opacity:.85;}',
  '.an-bul-bar u{position:absolute;top:-5px;bottom:-5px;width:3px;margin-left:-1px;background:var(--ink);border-radius:2px;}',
  '.an-bul-pct,.an-bul-m{text-align:right;} .an-bul-pct b,.an-bul-m b{display:block;font-size:19px;font-variant-numeric:tabular-nums;line-height:1.1;} .an-bul-pct span,.an-bul-m span{font-size:11.5px;color:var(--ink-soft);}',
  '.an-bul-pct.ok b{color:var(--gA);} .an-bul-pct.no b{color:var(--gD);}',
  /* ma trận */
  '.an-mx{width:100%;border-collapse:separate;border-spacing:4px;padding:6px 14px 14px;} .an-mx th{font-size:12px;font-weight:600;color:var(--ink-soft);padding:4px;text-align:center;} .an-mx tbody th{text-align:left;color:var(--ink);}',
  '.an-mx td{padding:0;} .an-cell{display:block;text-align:center;padding:8px 4px;border-radius:8px;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;background:var(--surface);color:var(--ink-soft);}',
  '.an-cell.a{background:rgba(15,123,85,.14);color:var(--gA);} .an-cell.b{background:rgba(11,103,168,.12);color:var(--gB);} .an-cell.c{background:rgba(162,106,0,.13);color:var(--gC);} .an-cell.d{background:rgba(192,57,43,.13);color:var(--gD);} .an-cell.strong{outline:1.5px solid currentColor;}',
  '.an-mt td.c,.an-mt th.c{text-align:center;} .an-mt td.r{text-align:right;} .an-mt tr.clickable{cursor:pointer;} .an-mt tr.clickable:hover td{background:var(--surface);} .an-mt .an-cell{display:inline-block;min-width:44px;} .an-go{font-size:12px;color:var(--accent-text);font-weight:600;}',
  /* thẻ lớp/nhóm */
  '.an-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;margin-bottom:16px;}',
  '.an-ccard{display:block;text-align:left;border:1px solid var(--line-soft);background:var(--paper);border-radius:16px;padding:14px 16px;font:inherit;color:var(--ink);cursor:pointer;box-shadow:var(--shadow-sm);transition:border-color .15s, transform .15s;}',
  '.an-ccard:hover{border-color:var(--accent);transform:translateY(-1px);}',
  '.an-ccard-h{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:12px;} .an-ccard-h b{display:block;font-size:15px;} .an-ccard-h span{font-size:12px;color:var(--ink-soft);} .an-ccard-h strong{font-size:24px;line-height:1;font-variant-numeric:tabular-nums;}',
  '.an-ccard-b{display:flex;flex-direction:column;gap:7px;} .an-ccard-b>div{display:grid;grid-template-columns:42px 1fr 40px;gap:8px;align-items:center;font-size:12px;} .an-ccard-b span{color:var(--ink-soft);font-weight:600;} .an-ccard-b em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums;}',
  '.an-lbar{position:relative;height:8px;border-radius:4px;background:var(--surface-hover);} .an-lbar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--line);}',
  '.an-lbar i.a{background:var(--gA);} .an-lbar i.b{background:var(--gB);} .an-lbar i.c{background:var(--gC);} .an-lbar i.d{background:var(--gD);}',
  '.an-lbar i.sk-good{background:#3c9a4c;} .an-lbar i.sk-ok{background:#d69e1a;} .an-lbar i.sk-low{background:#d0453a;} .an-lbar u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink);opacity:.6;}',
  '.an-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start;} .an-two>.an-card{margin-bottom:14px;}',
  '.an-chart{position:relative;height:270px;padding:0 14px 14px;} .an-chart.tall{height:300px;}',
  '.an-sklist{padding:4px 18px 16px;display:flex;flex-direction:column;gap:10px;}',
  '.an-sk{display:grid;grid-template-columns:40px minmax(0,1.5fr) minmax(70px,1fr) 38px;gap:10px;align-items:center;}',
  '.an-sk>b{font-size:11.5px;color:var(--accent-text);background:var(--accent-soft);border-radius:6px;padding:2px 0;text-align:center;}',
  '.an-sk span{display:block;font-size:13px;line-height:1.3;} .an-sk em{font-style:normal;font-size:11px;color:var(--ink-soft);} .an-sk strong{text-align:right;font-variant-numeric:tabular-nums;}',
  '.sks-heat tbody tr{cursor:pointer;}',
  '.an-foot{display:flex;justify-content:flex-end;gap:8px;margin:-2px 0 14px;}',
  /* phiếu */
  '.an-sheet-tools{display:flex;justify-content:flex-end;margin-bottom:10px;}',
  '.an-sheet{background:var(--paper);border:1px solid var(--line-soft);border-radius:20px;box-shadow:var(--shadow-md);overflow:hidden;color:var(--ink);}',
  '.an-sh-org{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;padding:18px 24px 0;font-size:12px;color:var(--ink-soft);}',
  '.an-sh-unit{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;} .an-sh-unit img{height:40px;width:auto;margin-bottom:6px;} .an-sh-unit b{font-size:11.5px;letter-spacing:.03em;color:var(--eiu);} .an-sh-unit b.k{font-size:13.5px;}',
  '[data-theme="dark"] .an-sh-unit b{color:var(--accent-text);} [data-theme="dark"] .an-sh-unit img{background:#fff;border-radius:6px;padding:3px 6px;}',
  '.an-sh-title{text-align:center;}',
  '.an-sh-title{margin:14px 24px 0;font-size:20px;text-transform:uppercase;letter-spacing:.04em;color:var(--eiu);}',
  '[data-theme="dark"] .an-sh-title{color:var(--accent-text);}',
  '.an-sh-head{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:14px 24px 4px;padding:16px 18px;border-radius:16px;background:var(--surface);}',
  '.an-sh-id{display:flex;gap:14px;align-items:center;flex:1 1 360px;} .an-sh-id>i{flex:0 0 54px;height:54px;border-radius:50%;display:grid;place-items:center;background:var(--eiu);color:#fff;font-style:normal;font-weight:700;font-size:21px;}',
  '.an-sh-id h2{margin:0 0 6px;font-size:20px;} .an-sh-id dl{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0;} .an-sh-id dl div{display:flex;gap:6px;font-size:12.5px;} .an-sh-id dt{color:var(--ink-soft);} .an-sh-id dd{margin:0;font-weight:600;}',
  '.an-sh-score{text-align:right;} .an-sh-score span{display:block;font-size:12px;color:var(--ink-soft);} .an-sh-score b{display:block;font-size:42px;line-height:1.05;font-variant-numeric:tabular-nums;} .an-sh-score b small{font-size:14px;color:var(--ink-soft);font-weight:500;}',
  '.an-sh-score.a b{color:var(--gA);} .an-sh-score.b b{color:var(--gB);} .an-sh-score.c b{color:var(--gC);} .an-sh-score.d b{color:var(--gD);} .an-sh-score .gs-pill{margin:4px 0 0;}',
  '.an-sec{padding:18px 24px;} .an-sec>h3{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:15px;} .an-sec>h3 em{font-style:normal;display:grid;place-items:center;width:24px;height:24px;border-radius:7px;background:var(--eiu);color:#fff;font-size:12px;} .an-sec>h3 span{font-weight:400;font-size:12px;color:var(--ink-soft);margin-left:auto;}',
  '.an-sec .an-two{gap:18px;} .an-sec .an-two.flat{align-items:center;} .an-sec .an-chart{padding:0;} .an-sec .an-sklist{padding:4px 0;}',
  '.an-sh-t th.c,.an-sh-t td.c{text-align:center;} .an-sh-t tfoot td{border-top:2px solid var(--line-soft);background:var(--surface);font-weight:600;}',
  '.an-dreasons{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 0 32px;} .an-dreasons span{font-size:11.5px;color:var(--gD);background:var(--red-soft);border-radius:99px;padding:2px 8px;}',
  '.an-sh-clos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;}',
  '.an-sh-clo{border:1px solid var(--line-soft);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;} .an-sh-clo>div:first-child{display:flex;justify-content:space-between;align-items:center;}',
  '.an-sh-clo b{font-size:15px;} .an-sh-clo span{font-size:11.5px;font-weight:600;color:var(--ink-soft);} .an-sh-clo.ok span{color:var(--gA);} .an-sh-clo.no span{color:var(--gD);}',
  '.an-sh-clo strong{font-size:26px;font-variant-numeric:tabular-nums;} .an-sh-clo.ok strong{color:var(--gA);} .an-sh-clo.no strong{color:var(--gD);} .an-sh-clo p{margin:2px 0 0;font-size:12px;color:var(--ink-soft);line-height:1.4;}',
  '.an-meter{position:relative;height:9px;border-radius:5px;background:var(--surface-hover);} .an-meter i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:var(--line);} .an-meter i.ok{background:var(--gA);} .an-meter i.no{background:var(--gD);}',
  '.an-meter u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink);opacity:.55;} .an-meter.sm{height:6px;}',
  '.an-notes{margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--surface);} .an-notes b{display:block;font-size:12.5px;margin-bottom:4px;} .an-notes p{margin:4px 0 0;font-size:13px;} .an-notes em{font-style:normal;font-weight:600;color:var(--ink-soft);margin-right:8px;}',
  '.an-det{margin-top:14px;} .an-det summary{cursor:pointer;font-size:13px;color:var(--accent-text);font-weight:600;}',
  '.an-sh-foot{padding:12px 24px 18px;border-top:1px solid var(--line-soft);font-size:11.5px;color:var(--ink-soft);}',
  '.an-sheet.pdf-mode{border:0;box-shadow:none;border-radius:0;} .an-sheet.pdf-mode .an-det summary{display:none;}',
  '.an-set label{display:block;margin-bottom:14px;font-size:13.5px;font-weight:600;} .an-set span{display:block;font-weight:400;font-size:12px;color:var(--ink-soft);margin:2px 0 6px;} .an-set .gs-in{width:90px;}',
  '@media (max-width:900px){.an-two{grid-template-columns:1fr;} .an-search{width:100%;} .an-sh-clos{grid-template-columns:repeat(2,minmax(0,1fr));}',
  '  .an-bul-head{display:none;} .an-bul{grid-template-columns:1fr auto auto;gap:6px 12px;} .an-bul-k{grid-column:1/4;} .an-bul-bar{grid-column:1/2;}}',
  '@media (max-width:560px){.an-tabs{width:100%;} .an-tabs button{flex:1;justify-content:center;padding:9px 6px;font-size:13px;} .an-sh-clos{grid-template-columns:1fr;}}'
  ].join('\n');
  document.head.appendChild(st);
})();
