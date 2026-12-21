/* =====================================================================
   ĐIỂM BÁO CÁO THÍ NGHIỆM (v17)
   - GV: danh sách chấm · màn hình chấm 3 phần · trừ điểm cá nhân · bảng điểm lớp
   - SV: tab Điểm (điểm từng bài, chuyên cần, điểm trừ, điểm báo cáo)
   Công thức và rubric nằm ở index.html (RUBRIC, studentLabScore, studentRubricScore).
   ===================================================================== */

/* ---------- tiện ích hiển thị ---------- */
function gsNum(v, dash){ return (v==null||!isFinite(v)) ? (dash||'—') : String(Math.round(v*10)/10).replace('.',','); }
function gsBandCls(v){ var b=bandOf(v); return !b?'na':({'Giỏi':'a','Khá':'b','Đạt':'c','Chưa đạt':'d'})[b.label]; }
function gsPill(v){ var b=bandOf(v); return b?'<span class="gs-pill '+gsBandCls(v)+'">'+b.label+'</span>':''; }
function gsInitials(name){ var p=String(name||'').trim().split(/\s+/); return (p[p.length-1]||'?').charAt(0).toUpperCase(); }
function gsLabName(course, lab){ var m=getLabModule(course,lab), l=labsForCourse(course).find(function(x){return String(x.no)===String(lab);}); return m?m.title:(l?labTitleClean(l.title):labTag(course,lab)); }
function gsSessShort(s){ return (s.kind==='tn'?'TN':s.kind==='bc'?'BC':kindLabel(s.kind))+' '+(typeof sdVN==='function'?sdVN(s.date):s.date); }

/* Nhóm sinh viên vào đúng bài của một buổi: buổi TN theo phân công bài, buổi BC
   theo buổi TN được ghép (xem labSessionsFor trong index.html). */
function gsLabOfSession(cid, gid, no){
  var c=classOf(cid); if(!c) return null;
  var all=sessionsOfClass(cid), s=all.find(function(x){return x.no===Number(no);}); if(!s) return null;
  if(s.kind==='tn'){ var l=labForSession(all,c.rotation||{},gid,s.no); return l==null?null:Number(l); }
  if(s.kind!=='bc') return null;
  var queue=[], found=null;
  all.forEach(function(x){
    if(found!=null) return;
    if(x.kind==='tn'){ var l=labForSession(all,c.rotation||{},gid,x.no); if(l!=null) queue.push(Number(l)); }
    else if(x.kind==='bc' && queue.length){ var t=queue.shift(); if(x.no===s.no) found=t; }
  });
  return found;
}

/* =====================================================================
   1. GV — DANH SÁCH CHẤM BÀI
   ===================================================================== */
/* Báo cáo trong phạm vi đang mở (môn / lớp / nhóm) đã vào khâu chấm */
function gsScopeReports(){
  return DB.reports.filter(function(r){
    if(!isInGrading(r.status)) return false;
    var g=groupOf(r.groupId); if(!g) return false;
    if(S.subCourse && r.course!==S.subCourse) return false;
    if(S.subClass && g.classId!==S.subClass) return false;
    if(S.subGroup && g.id!==S.subGroup) return false;
    return true;
  });
}
function gsNeedsGrading(r){ return r.status!=='returned' && !reportFullyGraded(r); }
function gsSortReports(list){
  return list.sort(function(a,b){
    var ga=groupOf(a.groupId), gb=groupOf(b.groupId);
    return (a.course+'|'+(classOf(ga.classId)||{}).name+'|'+ga.name+'|'+String(a.lab).padStart(3,'0'))
      .localeCompare(b.course+'|'+(classOf(gb.classId)||{}).name+'|'+gb.name+'|'+String(b.lab).padStart(3,'0'),'vi',{numeric:true});
  });
}
function gsStatusCell(r){
  return r.status==='resubmitted' ? '<span class="status resubmitted">Nộp lại</span><div class="tiny muted">'+fmtDT(r.resubmittedAt)+'</div>'
       : r.status==='returned' ? '<span class="status returned">Đang sửa</span><div class="tiny muted">hạn '+fmtDT(r.returnDeadline)+'</div>'
       : reportFullyGraded(r) ? '<span class="status graded">Đã chấm</span>'
       : r.status==='graded' ? '<span class="status draft">Chấm chưa đủ</span>'
       : '<span class="status submitted">Chờ chấm</span><div class="tiny muted">'+fmtDT(r.submittedAt)+'</div>';
}
function gsReportTable(list, showGroup){
  S.gradeQueue=list.filter(function(r){return r.status!=='returned';}).map(function(r){ return [r.groupId,r.course,r.lab]; });
  var cell=function(v){ return '<td class="c">'+(v==null?'<span class="muted">—</span>':gsNum(v))+'</td>'; };
  var h='<div class="panel gs-table"><div class="panel-body flush"><div class="tscroll"><table class="list"><thead><tr>';
  if(showGroup) h+='<th>Lớp · Nhóm</th>';
  h+='<th>Bài thí nghiệm</th><th style="width:150px;">Tình trạng</th><th class="c" style="width:78px;">Chuẩn bị<i>20%</i></th><th class="c" style="width:78px;">Thí nghiệm<i>50%</i></th><th class="c" style="width:78px;">Kết quả<i>20%</i></th><th class="c" style="width:90px;">Điểm nhóm</th><th style="width:96px;"></th></tr></thead><tbody>';
  if(!list.length) h+='<tr><td colspan="'+(showGroup?8:7)+'"><div class="gs-empty">Không có báo cáo nào.</div></td></tr>';
  list.forEach(function(r){
    var g=groupOf(r.groupId), c=classOf(g.classId), sc=reportRubricScore(r), full=reportFullyGraded(r), sub=isInGrading(r.status);
    var open=sub?'openGradeView(\''+r.groupId+'\',\''+r.course+'\','+r.lab+')':'showSubDetail(\''+r.groupId+'\',\''+r.course+'\','+r.lab+')';
    h+='<tr class="clickable" onclick="'+open+'">';
    if(showGroup) h+='<td><b>'+esc(g.name)+'</b><div class="tiny muted">'+esc(c?c.name:'')+'</div></td>';
    h+='<td><span class="gs-labno">'+labCode(r.course,r.lab)+'</span>'+esc(gsLabName(r.course,r.lab))+'</td>';
    h+='<td>'+(sub?gsStatusCell(r):'<span class="status '+((typeof reportPhase==='function')?reportPhase(r,g):r.status)+'">'+statusLabel((typeof reportPhase==='function')?reportPhase(r,g):r.status)+'</span>')+'</td>';
    h+=cell(sub?numOrNull(r.scPrep):null)+cell(sub?numOrNull(r.scSkills):null)+cell(sub?numOrNull(r.scResults):null);
    h+='<td class="c">'+(sub&&sc!=null?'<b class="gs-score '+gsBandCls(sc)+'">'+gsNum(sc)+'</b>':'<span class="muted">—</span>')+'</td>';
    h+='<td class="r">'+(!sub?'<span class="tiny muted">chưa nộp</span>'
      : r.status==='returned'?'<button class="btn-ghost btn-sm" onclick="event.stopPropagation();'+open+'">Xem</button>'
      : '<button class="'+(full?'btn-ghost':'btn-primary')+' btn-sm" onclick="event.stopPropagation();'+open+'">'+(full?'Xem':'Chấm')+'</button>')+'</td></tr>';
  });
  return h+'</tbody></table></div></div></div>';
}
function gsPublishCtl(cls){
  var pub=classPublishedAt(cls);
  return pub ? '<span class="gs-pub on">Đã công bố điểm · '+fmtDT(cls.published)+'</span><button class="btn-ghost btn-sm" onclick="publishGrades(\''+esc(cls.id)+'\',false)">Thu hồi</button>'
             : '<span class="gs-pub">Sinh viên chưa thấy điểm</span><button class="btn-primary btn-sm" onclick="publishGrades(\''+esc(cls.id)+'\',true)">'+ic('send')+'Công bố điểm cho lớp</button>';
}
function switchSubList(k){ S.subList=(S.subList===k?null:k); renderSubmissions(); }
function subBack(){ if(S.subList){ S.subList=null; } else if(S.subGroup) S.subGroup=null; else if(S.subClass) S.subClass=null; else if(S.subCourse) S.subCourse=null; renderSubmissions(); }
function renderSubmissions(){
  var cls=S.subClass?classOf(S.subClass):null, grp=S.subGroup?groupOf(S.subGroup):null;
  var h='<div class="gs-filter"><div class="gs-seg">';
  h+='<button class="'+(!S.subCourse?'on':'')+'" onclick="switchSubCourse(null)">Tất cả môn</button>';
  DB.courses.forEach(function(c){ h+='<button class="'+(S.subCourse===c.code?'on':'')+'" onclick="switchSubCourse(\''+c.code+'\')">'+c.code+'</button>'; });
  h+='</div><div class="spacer"></div>';
  h+='<button class="btn-ghost btn-sm" id="btnDupScan" onclick="runDupScan()">Quét nhóm trùng số liệu</button>';
  h+='<button id="btnExportPdfZip" class="btn-ghost btn-sm" onclick="renderSubmissionsExportPdf()">'+ic('save')+'Xuất PDF (.zip)</button></div><div id="dupBox"></div>';

  /* thống kê trong phạm vi đang mở */
  var all=gsScopeReports(), todo=all.filter(gsNeedsGrading), done=all.filter(reportFullyGraded), ret=all.filter(function(r){return r.status==='returned';});
  h+='<div class="gs-kpis">';
  [['all','Đã nộp',all.length,'all'],['todo','Cần chấm',todo.length,'todo'],['done','Đã chấm',done.length,'done'],['ret','Đang trả sửa',ret.length,'ret']].forEach(function(k){
    h+='<button class="gs-kpi '+k[3]+(S.subList===k[0]?' on':'')+'" onclick="switchSubList(\''+k[0]+'\')"><b>'+k[2]+'</b><span>'+k[1]+'</span></button>';
  });
  h+='</div>';

  /* thanh vị trí */
  var deep=S.subList||S.subCourse;
  h+='<div class="an-nav">'+(deep?'<button class="back-btn" onclick="subBack()">‹ Quay lại</button>':'')+'<nav class="an-crumb">';
  h+=S.subCourse?'<a onclick="switchSubCourse(null)">Tất cả môn</a>':'<b>Tất cả môn</b>';
  if(S.subCourse) h+='<i>›</i>'+(cls?'<a onclick="switchSubCourse(\''+S.subCourse+'\')">'+S.subCourse+'</a>':'<b>'+S.subCourse+'</b>');
  if(cls) h+='<i>›</i>'+(grp?'<a onclick="switchSubClass(\''+esc(cls.id)+'\')">'+esc(cls.name)+'</a>':'<b>'+esc(cls.name)+'</b>');
  if(grp) h+='<i>›</i><b>'+esc(grp.name)+'</b>';
  if(S.subList) h+='<i>›</i><b>'+({all:'Tất cả bài đã nộp',todo:'Bài cần chấm',done:'Bài đã chấm',ret:'Bài đang trả sửa'})[S.subList]+'</b>';
  h+='</nav><div class="spacer"></div>'+(cls?gsPublishCtl(cls):'')+'</div>';

  if(S.subList){
    var list=({all:all,todo:todo,done:done,ret:ret})[S.subList];
    h+=gsReportTable(gsSortReports(list.slice()), !grp);
  }
  else if(!S.subCourse) h+=subLevelCourses();
  else if(!S.subClass)  h+=subLevelClasses();
  else if(!S.subGroup)  h+=subLevelGroups();
  else                  h+=subLevelLabs();
  document.getElementById('adminBody').innerHTML=h;
}
function subLevelGroups(){
  var c=classOf(S.subClass);
  var gs=groupsOfClass(S.subClass).slice().sort(function(a,b){return a.name.localeCompare(b.name,'vi',{numeric:true});});
  if(!gs.length) return '<div class="gs-empty an-card">Lớp chưa có nhóm.</div>';
  var nLab=labsForCourse(c.course).length;
  var h='<div class="an-cards">';
  gs.forEach(function(g){
    var reps=labsForCourse(c.course).map(function(l){ return reportOf(g.id,c.course,l.no)||{status:'empty',lab:l.no,groupId:g.id,course:c.course}; });
    var sub=reps.filter(function(r){return isInGrading(r.status);}).length, td=reps.filter(function(r){return isInGrading(r.status)&&gsNeedsGrading(r);}).length;
    h+='<button class="an-ccard" onclick="switchSubGroup(\''+esc(g.id)+'\')"><div class="an-ccard-h"><div><b>'+esc(g.name)+'</b><span>'+membersOf(g.id).length+' sinh viên · đã nộp '+sub+'/'+nLab+'</span></div>'
      +(td?'<span class="gs-badge">'+td+' cần chấm</span>':'')+'</div><div class="gs-labdots">';
    reps.forEach(function(r){
      var k=!isInGrading(r.status)?'na':r.status==='returned'?'ret':reportFullyGraded(r)?gsBandCls(reportRubricScore(r)):'todo';
      h+='<span class="'+k+'" title="'+labTag(r.course,r.lab)+'"><em>'+labCode(r.course,r.lab)+'</em>'+(reportFullyGraded(r)?gsNum(reportRubricScore(r)):k==='todo'?'chờ':k==='ret'?'sửa':'—')+'</span>';
    });
    h+='</div></button>';
  });
  return h+'</div>';
}
function subLevelLabs(){
  var g=groupOf(S.subGroup); if(!g) return '<div class="gs-empty">Không tìm thấy nhóm.</div>';
  var ms=membersOf(g.id);
  var list=labsForCourse(g.course).map(function(l){ return ensureReport(g.id,g.course,l.no); });
  var h='<div class="gs-grpinfo"><b>'+esc(g.name)+'</b><span>'+esc(groupTimeText(g))+'</span><span>'+ms.map(function(m){return esc(m.name);}).join(', ')+'</span></div>';
  return h+gsReportTable(list,false);
}

/* =====================================================================
   2. GV — MÀN HÌNH CHẤM MỘT BÁO CÁO
   ===================================================================== */
function gsQueuePos(gid,course,lab){
  var q=S.gradeQueue||[];
  for(var i=0;i<q.length;i++) if(q[i][0]===gid && q[i][1]===course && Number(q[i][2])===Number(lab)) return i;
  return -1;
}
function gsQueueGo(step){
  var c=S.gradeCtx, q=S.gradeQueue||[]; if(!c) return;
  var i=gsQueuePos(c.gid,c.course,c.lab), j=i+step;
  if(j<0||j>=q.length) return;
  openGradeView(q[j][0],q[j][1],q[j][2]);
}
function renderGradeView(gid,course,lab,mod){
  var r=reportOf(gid,course,lab), g=groupOf(gid), cls=classOf(g.classId);
  var q=S.gradeQueue||[], pos=gsQueuePos(gid,course,lab);

  if(!S.subList){ S.subCourse=course; S.subClass=g.classId; S.subGroup=gid; }
  var h='<div class="gs-gv">';
  h+='<div class="backbar"><button class="back-btn" onclick="goAdmin(\'submissions\')">‹ Quay lại</button><div class="crumbs"><a onclick="S.subList=null;S.subCourse=null;S.subClass=null;S.subGroup=null;goAdmin(\'submissions\')">Bài nộp</a> › '
    +'<a onclick="S.subList=null;S.subCourse=\''+course+'\';S.subClass=\''+esc(g.classId)+'\';S.subGroup=null;goAdmin(\'submissions\')">'+esc(cls?cls.name:'')+'</a> › '
    +'<a onclick="S.subList=null;S.subCourse=\''+course+'\';S.subClass=\''+esc(g.classId)+'\';S.subGroup=\''+esc(gid)+'\';goAdmin(\'submissions\')">'+esc(g.name)+'</a> › '+labTag(course,lab)+'</div></div>';
  h+='<header class="gs-head"><div class="gs-head-l">';
  h+='<div class="gs-eyebrow">'+course+' · '+labTag(course,lab)+'</div>';
  h+='<h2>'+esc(gsLabName(course,lab))+'</h2>';
  h+='<div class="gs-meta"><span>'+ic('users')+esc(g.name)+'</span><span>'+esc(cls?cls.name:'')+'</span>'
    +'<span>Nộp '+fmtDT(r.resubmittedAt||r.submittedAt)+'</span>'
    +gsStatusCell(r).replace(/<div[^>]*>[\s\S]*?<\/div>/,'')+'</div>';
  h+='</div><div class="gs-head-r">';
  if(pos>=0){
    h+='<div class="gs-pager"><button '+(pos>0?'':'disabled')+' onclick="gsQueueGo(-1)" title="Bài trước">‹</button>'
      +'<span>'+(pos+1)+' / '+q.length+'</span><button '+(pos<q.length-1?'':'disabled')+' onclick="gsQueueGo(1)" title="Bài sau">›</button></div>';
  }
  h+='<button class="btn-ghost btn-sm" onclick="exportReportPdf(\''+gid+'\',\''+course+'\','+lab+')">Tải PDF</button>';
  h+='<button class="btn-ghost btn-sm gs-retbtn" onclick="openReturnReport(\''+gid+'\',\''+course+'\','+lab+')">'+(r.status==='returned'?'Sửa yêu cầu chỉnh sửa':'Yêu cầu chỉnh sửa')+'</button>';
  h+='</div></header>';
  if(r.status==='returned') h+='<div class="gs-retinfo"><b>Đang trả cho nhóm chỉnh sửa</b> · hạn nộp lại '+fmtDT(r.returnDeadline)+(r.returnNote?'<p>'+esc(r.returnNote).replace(/\n/g,'<br>')+'</p>':'')+'</div>';
  else if(r.status==='resubmitted' && r.returnNote) h+='<div class="gs-retinfo re"><b>Nhóm đã nộp lại lúc '+fmtDT(r.resubmittedAt)+'</b> · yêu cầu chỉnh sửa trước đó:<p>'+esc(r.returnNote).replace(/\n/g,'<br>')+'</p>'+(r.prevGrade!=null?'<span>Điểm nhóm lần 1: '+gsNum(r.prevGrade)+'</span>':'')+'</div>';

  h+='<section class="panel gs-mem"><div class="gs-sec-h"><h3>Thành viên</h3><span>Chuyên cần và điểm trừ của từng sinh viên ở bài này · điểm bài cập nhật theo điểm đang chấm</span></div>';
  h+='<div id="gsMembers"></div>';
  h+='<details class="gs-contrib"><summary>Dấu vết đóng góp khi làm báo cáo</summary><div id="contribBox"></div></details>';
  h+='</section>';
  h+='<div id="refBox"></div>';
  h+='<div class="gs-doc-h"><span>Nội dung báo cáo</span><em>Ô <b>Hệ thống tính</b> là giá trị tính lại từ số liệu của nhóm để đối chiếu</em></div>';
  h+='<div id="docRoot">'+mod.buildDoc('grade')+'</div>';
  warnIfUnbalanced(mod, course, lab);

  /* thanh chấm cố định dưới màn hình */
  h+='<div class="gs-dock'+(window.innerWidth<=720?' min':'')+'" id="gsDock"><div class="gs-dock-in">';
  RUBRIC.filter(function(c){return c.level==='report';}).forEach(function(c){
    var v=rubricVal(r,c.key);
    h+='<div class="gs-crit" data-k="'+c.key+'"><div class="gs-crit-h"><b>'+c.label+'</b><span>'+c.weight+'% · '+c.clo.replace(/, /g,' ')+'</span></div>';
    h+='<div class="gs-crit-b"><div class="gs-q">';
    QUICK_LEVELS.forEach(function(L,i){ h+='<button type="button" class="q'+i+'" title="'+esc(c.desc[i])+'" onclick="gsQuick(\''+c.key+'\','+L.v+')">'+L.label+'</button>'; });
    h+='</div><input id="g-'+c.key+'" class="gs-in" inputmode="decimal" value="'+(v!=null?v:'')+'" placeholder="0–100" oninput="gsRecalc()"></div></div>';
  });
  h+='<div class="gs-total"><span>Điểm nhóm</span><b id="gPreview">—</b><em id="gPreviewBand"></em></div>';
  h+='<div class="gs-act"><button class="btn-ghost btn-sm gs-dtog" onclick="gsDockToggle()"><span class="o">Chấm điểm ▴</span><span class="c">Thu gọn ▾</span></button><button class="btn-ghost btn-sm" id="gsNoteBtn" onclick="gsToggleNote()">Nhận xét</button>'
    +'<button class="btn-primary" onclick="saveGradeInline(false)">'+ic('save')+'Lưu</button>'
    +(pos>=0&&pos<q.length-1?'<button class="btn-primary gs-next" onclick="saveGradeInline(true)">Lưu &amp; bài sau ›</button>':'')+'</div>';
  h+='</div><div class="gs-note" id="gsNote" hidden><label>Nhận xét gửi nhóm (hiện trong ô "Nhận xét của GV" của báo cáo)</label><textarea id="gNote" rows="3"></textarea></div>';
  h+='<div class="gs-dock-foot" id="gSaveState"></div></div>';
  h+='</div>';

  setView(h,true);
  initDoc(true,true);
  if(r.data) loadDocData(r.data);
  fillCalcBoxes(r.data,mod);
  loadContributions(gid,course,lab,membersOf(gid));
  renderRefCompare(course,lab,r.data);
  if(mod.afterRender){ try{ mod.afterRender('grade'); }catch(e){ console.error('afterRender lỗi:',e); } }
  var nt=document.getElementById('gNote'), gv=document.querySelector('#docRoot [data-f="info-gvnote"]');
  if(nt&&gv){ nt.value=gv.innerText||''; nt.addEventListener('input',function(){ gv.innerHTML=esc(nt.value).replace(/\n/g,'<br>'); }); }
  if(nt&&nt.value.trim()) document.getElementById('gsNoteBtn').classList.add('has');
  gsRecalc();
}
/* Giá trị 3 ô đang chấm (null = để trống, NaN = sai) */
function gsReadInputs(){
  var o={};
  REPORT_KEYS.forEach(function(k){
    var el=document.getElementById('g-'+k), raw=el?el.value.trim().replace(',','.'):'';
    o[k]= raw==='' ? null : (isFinite(Number(raw)) && Number(raw)>=0 && Number(raw)<=100 ? Number(raw) : NaN);
  });
  return o;
}
function gsQuick(key,v){ var el=document.getElementById('g-'+key); if(el){ el.value=v; gsRecalc(); } }
function gsDockToggle(){ document.getElementById('gsDock').classList.toggle('min'); }
function gsToggleNote(){ var n=document.getElementById('gsNote'); n.hidden=!n.hidden; if(!n.hidden) document.getElementById('gNote').focus(); }
function gsRecalc(){
  var c=S.gradeCtx; if(!c) return;
  var v=gsReadInputs();
  REPORT_KEYS.forEach(function(k){
    var box=document.querySelector('.gs-crit[data-k="'+k+'"]'); if(!box) return;
    box.classList.toggle('bad', v[k]!==null && isNaN(v[k]));
    box.classList.toggle('set', v[k]!==null && !isNaN(v[k]));
    box.querySelectorAll('.gs-q button').forEach(function(b,i){ b.classList.toggle('on', v[k]===QUICK_LEVELS[i].v); });
  });
  var tmp={status:'graded', scPrep:v.prep, scSkills:v.skills, scResults:v.results};
  var ok=REPORT_KEYS.every(function(k){ return v[k]!=null && !isNaN(v[k]); });
  var sc= ok ? reportRubricScore(tmp) : null;
  var box=document.getElementById('gPreview'), bd=document.getElementById('gPreviewBand');
  if(box){ box.textContent= sc==null ? '—' : gsNum(sc); box.className='gs-score '+gsBandCls(sc); }
  if(bd) bd.innerHTML= sc==null ? (REPORT_KEYS.some(function(k){return v[k]!=null;})?'chấm đủ 3 phần':'chưa chấm') : bandOf(sc).label;
  gsRenderMembers(ok? tmp : null);
}
/* Bảng thành viên: tên trong báo cáo, chuyên cần bài này, điểm trừ, điểm bài */
function gsRenderMembers(tmp){
  var c=S.gradeCtx, host=document.getElementById('gsMembers'); if(!c||!host) return;
  var r=reportOf(c.gid,c.course,c.lab), g=groupOf(c.gid), ms=membersOf(c.gid), mc=checkMembers(r);
  var h='<div class="gs-mrows">';
  ms.forEach(function(m){
    var named=mc.credited.some(function(x){return x.id===m.id;});
    var att=labAttendance(m.id,g.classId,g.id,c.lab), ds=deductionsOf(m.id,c.course,c.lab);
    var score=null;
    if(tmp){
      var k=Math.max(0,tmp.scSkills-DED_PTS*ds.length);
      score=named ? r1(0.2*tmp.scPrep+0.5*k+0.2*tmp.scResults+0.1*(att.score||0)) : 0;
    }
    h+='<div class="gs-mrow'+(named?'':' off')+'">';
    h+='<div class="gs-who"><i>'+gsInitials(m.name)+'</i><div><b>'+esc(m.name)+'</b><span>'+mssvOf(m)+(named?'':' · <em>không có tên trong báo cáo — 0 điểm</em>')+'</span></div></div>';
    h+='<div class="gs-att"><label>Chuyên cần <strong>'+gsNum(att.score)+'</strong></label><div>';
    if(!att.items.length) h+='<span class="gs-chip na">chưa có buổi</span>';
    att.items.forEach(function(it){
      var cl=it.v==null?'na':it.v>=100?'ok':it.v>0?'late':'abs';
      var tt=it.v==null?'chưa diễn ra':it.st.state==='absent'?(it.st.abs?'vắng có phép':'vắng'):(it.v>=100?'đúng giờ':'trễ');
      h+='<span class="gs-chip '+cl+'" title="'+tt+'">'+gsSessShort(it.s)+'<b>'+(it.v==null?'·':it.v)+'</b></span>';
    });
    h+='</div></div>';
    h+='<div class="gs-ded"><label>Điểm trừ</label><div>';
    if(!ds.length) h+='<span class="gs-none">Không</span>';
    ds.forEach(function(d){ h+='<span class="gs-dchip" title="'+esc(d.reason)+' · '+d.clo+'">−'+DED_PTS+' '+esc(d.reason.length>26?d.reason.slice(0,25)+'…':d.reason)+'<button onclick="gsDelDeduction(\''+d.id+'\')" title="Bỏ lần trừ này">×</button></span>'; });
    h+='<button class="gs-addded" onclick="openDeductModal(\''+m.id+'\','+c.lab+',\'\')">+ Trừ điểm</button></div></div>';
    h+='<div class="gs-final"><label>Điểm bài</label><b class="gs-score '+gsBandCls(score)+'">'+gsNum(score)+'</b></div>';
    h+='</div>';
  });
  if(mc.unknown&&mc.unknown.length) h+='<div class="gs-warnline">Tên lạ trong báo cáo: '+mc.unknown.map(esc).join(', ')+'</div>';
  host.innerHTML=h+'</div>';
}
function saveGradeInline(goNext){
  var c=S.gradeCtx; if(!c) return;
  var r=reportOf(c.gid,c.course,c.lab), v=gsReadInputs();
  if(REPORT_KEYS.some(function(k){ return v[k]!==null && isNaN(v[k]); })){ alert('Điểm mỗi phần phải là số từ 0 đến 100.'); return; }
  if(REPORT_KEYS.some(function(k){ return v[k]===null; })){ alert('Chấm đủ 3 phần (Chuẩn bị, Thí nghiệm & xử lý số liệu, Kết quả) rồi mới lưu.'); return; }
  var sc=reportRubricScore({scPrep:v.prep, scSkills:v.skills, scResults:v.results});
  var note=document.getElementById('gNote').value;
  if(!r.data) r.data={fields:{},math:{},html:{}};
  if(!r.data.html) r.data.html={};
  r.data.html['info-gvnote']=esc(note).replace(/\n/g,'<br>');
  var st=document.getElementById('gSaveState'); if(st) st.textContent='Đang lưu…';
  document.querySelectorAll('.gs-act button').forEach(function(b){ b.disabled=true; });
  var tId=showToast('Đang lưu điểm…','loading');
  gasPost('saveGrade',{groupId:c.gid, course:c.course, lab:c.lab, grade:sc,
                       scPrep:v.prep, scSkills:v.skills, scResults:v.results, dataJSON:JSON.stringify(r.data)})
    .then(function(res){
      document.querySelectorAll('.gs-act button').forEach(function(b){ b.disabled=false; });
      if(!res||!res.ok){ if(st) st.textContent='Lưu thất bại — thử lại'; updateToast(tId,'Lưu điểm thất bại — thử lại.','error'); return; }
      r.grade=sc; r.scPrep=v.prep; r.scSkills=v.skills; r.scResults=v.results; r.status='graded';
      updateToast(tId,'Đã lưu điểm '+gsNum(sc)+'.','success');
      if(S.gradeCtx!==c) return;   /* đã rời màn hình chấm trong lúc lưu */
      if(goNext) gsQueueGo(1); else goAdmin('submissions');
    })
    .catch(function(err){
      document.querySelectorAll('.gs-act button').forEach(function(b){ b.disabled=false; });
      if(st) st.textContent='Không kết nối được máy chủ';
      updateToast(tId,'Không kết nối được máy chủ.','error'); console.error(err);
    });
}

/* =====================================================================
   3. GV — TRỪ ĐIỂM CÁ NHÂN (tab "Điểm trừ" trong Buổi thí nghiệm,
      và nút "+ Trừ điểm" ở màn hình chấm)
   ===================================================================== */
function gsDedSessions(cid){ return sessionsOfClass(cid).filter(function(s){ return s.kind==='tn'||s.kind==='bc'; }); }
function renderDeductTab(){
  var host=document.getElementById('adminBody');
  var classes=DB.classes.slice().sort(function(a,b){return a.name.localeCompare(b.name,'vi',{numeric:true});});
  if(!classes.length){ host.innerHTML='<div class="alert info">Chưa có lớp nào.</div>'; return; }
  if(!S.dedClass || !classOf(S.dedClass)) S.dedClass=classes[0].id;
  var c=classOf(S.dedClass), ss=gsDedSessions(c.id), today=srvToday();
  if(!S.dedNo || !ss.some(function(s){return s.no===S.dedNo;})){
    var cur=ss.filter(function(s){return s.date===today;})[0] || ss.filter(function(s){return s.date<=today;}).pop() || ss[0];
    S.dedNo=cur?cur.no:null;
  }
  var h='<div class="gs-filter">';
  h+='<select class="gs-sel" onchange="S.dedClass=this.value;S.dedNo=null;renderDeductTab()">';
  classes.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+' · '+x.course+'</option>'; });
  h+='</select>';
  if(ss.length){
    h+='<select class="gs-sel" onchange="S.dedNo=Number(this.value);renderDeductTab()">';
    ss.forEach(function(s){ h+='<option value="'+s.no+'"'+(s.no===S.dedNo?' selected':'')+'>Buổi '+s.ord+' · '+(s.kind==='tn'?'Thí nghiệm':'Làm báo cáo')+' · '+thuShort(sdThu(s.date))+' '+fmtDMY(s.date)+(s.date===today?' (hôm nay)':'')+'</option>'; });
    h+='</select>';
  }
  h+='</div>';
  if(!ss.length){ host.innerHTML=h+'<div class="alert info">Lớp chưa có lịch. Tạo lịch ở tab <b>Lịch học</b>.</div>'; return; }

  var nThis=(DB.deductions||[]).filter(function(d){ return String(d.classId)===String(c.id) && Number(d.no)===S.dedNo; }).length;
  h+='<div class="gs-dedinfo"><div><b>Mỗi lần trừ −'+DED_PTS+' điểm</b> vào cột Thí nghiệm &amp; xử lý số liệu. Chạm vào tên sinh viên để trừ điểm, hoặc dùng <b>Trừ cả nhóm</b>.</div>'
    +'<span>'+nThis+' lần trừ trong buổi này</span></div>';
  h+='<div class="gs-dgrid">';
  sortedGroups(c.id).forEach(function(g){
    var lab=gsLabOfSession(c.id,g.id,S.dedNo);
    h+='<div class="gs-dcard"><div class="gs-dcard-h"><div><b>'+esc(g.name)+'</b><span>'+(lab==null?'Chưa xếp bài':labTag(c.course,lab)+' · '+esc(gsLabName(c.course,lab)))+'</span></div>'
      +(lab==null?'':'<button class="gs-dgrp" onclick="openDeductModal(null,'+lab+','+S.dedNo+',\''+esc(g.id)+'\')">Trừ cả nhóm</button>')+'</div>';
    membersOf(g.id).sort(function(a,b){return String(a.name).localeCompare(String(b.name),'vi');}).forEach(function(m){
      var ds=lab==null?[]:deductionsOf(m.id,c.course,lab);
      h+='<div class="gs-drow">';
      h+='<button class="gs-dwho" '+(lab==null?'disabled':'onclick="openDeductModal(\''+m.id+'\','+lab+','+S.dedNo+')"')+'><i>'+gsInitials(m.name)+'</i><span><b>'+esc(m.name)+'</b><em>'+mssvOf(m)+'</em></span>'
        +(ds.length?'<strong>−'+gsNum(DED_PTS*ds.length)+'</strong>':'')+'<u>'+(ds.length?'+ Trừ thêm':'Trừ điểm')+'</u></button>';
      if(ds.length){
        h+='<div class="gs-dlist">';
        ds.forEach(function(d){ h+='<span class="gs-dchip" title="'+esc(d.clo)+(d.no?' · buổi '+(typeof sessOrd==='function'?sessOrd(c.id,d.no):d.no):'')+'">'+esc(d.reason)+'<button onclick="gsDelDeduction(\''+d.id+'\')" title="Bỏ lần trừ này">×</button></span>'; });
        h+='</div>';
      }
      h+='</div>';
    });
    h+='</div>';
  });
  h+='</div>';
  host.innerHTML=h;
}
/* uid: 1 sinh viên; gid: trừ cả nhóm (chọn thành viên bằng ô tích) */
function openDeductModal(uid, lab, no, gid){
  var u=uid?userById(uid):null, g=u?groupOf(u.groupId):groupOf(gid); if(!g) return;
  var course=g.course, ms=membersOf(g.id).sort(function(a,b){return String(a.name).localeCompare(String(b.name),'vi');});
  S.dedDraft={uids:u?[u.id]:ms.map(function(m){return m.id;}), group:!u, lab:lab, no:no, pick:null, count:1};
  var b='';
  if(u) b+='<div class="gs-mhead"><i>'+gsInitials(u.name)+'</i><div><b>'+esc(u.name)+'</b><span>'+esc(g.name)+' · '+labTag(course,lab)+' – '+esc(gsLabName(course,lab))+'</span></div></div>';
  else{
    b+='<div class="gs-mhead"><i>'+esc(String(g.name).replace(/\D/g,'')||'N')+'</i><div><b>Trừ điểm cả '+esc(g.name)+'</b><span>'+labTag(course,lab)+' – '+esc(gsLabName(course,lab))+'</span></div></div>';
    b+='<div class="gs-mems">'+ms.map(function(m){ return '<label><input type="checkbox" checked value="'+esc(m.id)+'" onchange="gsDedMembers()"> '+esc(m.name)+'</label>'; }).join('')+'</div>';
  }
  b+='<div class="gs-mnote"><span>Mỗi lần −'+DED_PTS+' điểm cột Thí nghiệm &amp; xử lý số liệu</span><div class="gs-step"><span>Số lần vi phạm</span><button type="button" onclick="gsDedCount(-1)">−</button><b id="gsCnt">1</b><button type="button" onclick="gsDedCount(1)">+</button></div></div>';
  [['CLO6','Làm việc nhóm, kỷ luật'],['CLO5','Thao tác, số liệu']].forEach(function(grp){
    b+='<div class="gs-rgrp"><div class="gs-rgrp-h">'+grp[1]+' <em>'+grp[0]+'</em></div>';
    DED_REASONS.forEach(function(x,i){ if(x.clo!==grp[0]) return; b+='<button type="button" class="gs-reason" data-i="'+i+'" onclick="gsPickReason('+i+')">'+esc(x.t)+'</button>'; });
    b+='</div>';
  });
  b+='<div class="gs-rgrp"><div class="gs-rgrp-h">Lý do khác</div><button type="button" class="gs-reason" data-i="other" onclick="gsPickReason(\'other\')">Nhập lý do khác…</button>'
    +'<div id="gsOther" hidden><textarea id="gsOtherTxt" rows="2" placeholder="Mô tả ngắn lý do trừ điểm"></textarea>'
    +'<div class="gs-cloopt"><label><input type="radio" name="gsClo" value="CLO6" checked> CLO6 · làm việc nhóm</label><label><input type="radio" name="gsClo" value="CLO5"> CLO5 · thao tác, số liệu</label></div></div></div>';
  modalOpen(u?'Trừ điểm':'Trừ điểm cả nhóm', b, '<button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" id="gsDedOk" disabled onclick="gsSaveDeduction()">Trừ điểm</button>', 500);
  gsDedLabel();
}
function gsDedMembers(){ S.dedDraft.uids=Array.prototype.map.call(document.querySelectorAll('.gs-mems input:checked'),function(x){return x.value;}); gsDedLabel(); }
function gsDedCount(d){ var c=S.dedDraft; c.count=Math.max(1,Math.min(10,c.count+d)); document.getElementById('gsCnt').textContent=c.count; gsDedLabel(); }
function gsDedLabel(){
  var d=S.dedDraft, btn=document.getElementById('gsDedOk'); if(!btn) return;
  var pts=DED_PTS*d.count;
  btn.textContent=d.group ? 'Trừ '+pts+' điểm × '+d.uids.length+' SV' : 'Trừ '+pts+' điểm';
  btn.disabled = d.pick==null || !d.uids.length;
}
function gsPickReason(i){
  S.dedDraft.pick=i;
  document.querySelectorAll('.gs-reason').forEach(function(b){ b.classList.toggle('on', String(b.dataset.i)===String(i)); });
  document.getElementById('gsOther').hidden = i!=='other';
  gsDedLabel();
  if(i==='other') document.getElementById('gsOtherTxt').focus();
}
function gsSaveDeduction(){
  var d=S.dedDraft; if(!d||d.pick==null||!d.uids.length) return;
  var reason, clo;
  if(d.pick==='other'){
    reason=document.getElementById('gsOtherTxt').value.trim();
    if(!reason){ alert('Nhập lý do trừ điểm.'); return; }
    var r=document.querySelector('input[name="gsClo"]:checked'); clo=r?r.value:'CLO6';
  }else{ reason=DED_REASONS[d.pick].t; clo=DED_REASONS[d.pick].clo; }
  var btn=document.getElementById('gsDedOk'); btn.disabled=true; btn.textContent='Đang lưu…';
  gasPost('addDeduction',{studentIds:JSON.stringify(d.uids), studentId:d.uids[0], count:d.count, lab:d.lab, no:d.no, reason:reason, clo:clo}).then(function(res){
    if(!res||!res.ok){ btn.disabled=false; gsDedLabel(); showToast(res&&res.error==='forbidden'?'Bạn không phụ trách lớp này.':'Không lưu được — thử lại.','error'); return; }
    var items=res.items||(res.item?[res.item]:[]);
    DB.deductions=(DB.deductions||[]).concat(items);
    closeModal(); showToast('Đã trừ điểm '+items.length+' lần: '+reason,'success');
    gsRefreshAfterDed();
  }).catch(function(){ btn.disabled=false; gsDedLabel(); showToast('Không kết nối được máy chủ.','error'); });
}
function gsDelDeduction(id){
  var d=(DB.deductions||[]).find(function(x){return x.id===id;}); if(!d) return;
  var u=userById(d.studentId);
  if(!confirm('Bỏ lần trừ điểm này?\n'+(u?u.name+' · ':'')+labTag(d.course,d.lab)+' · '+d.reason)) return;
  gasPost('delDeduction',{id:id}).then(function(res){
    if(!res||!res.ok){ showToast('Không xoá được — thử lại.','error'); return; }
    DB.deductions=DB.deductions.filter(function(x){return x.id!==id;});
    showToast('Đã bỏ lần trừ điểm.','success'); gsRefreshAfterDed();
  });
}
function gsRefreshAfterDed(){
  if(S.gradeCtx && document.getElementById('gsMembers')) gsRecalc();
  else if(S.adminTab==='deduct') renderDeductTab();
  else if(S.adminTab==='gradebook') renderGradebook();
}

/* =====================================================================
   4. GV — BẢNG ĐIỂM LỚP (thay tab "Điểm cá nhân" cũ)
   ===================================================================== */
function gsClassStudents(cid){
  return DB.users.filter(function(u){ return u.role==='student' && u.groupId && (groupOf(u.groupId)||{}).classId===cid; })
    .sort(function(a,b){ var ga=groupOf(a.groupId).name, gb=groupOf(b.groupId).name; return ga!==gb? ga.localeCompare(gb,'vi',{numeric:true}) : String(a.name).localeCompare(String(b.name),'vi'); });
}
function renderGradebook(){
  var host=document.getElementById('adminBody');
  if(!S.gbCourse){ var fc=DB.courses.find(function(x){ return DB.classes.some(function(c){return c.course===x.code;}); }); S.gbCourse=fc?fc.code:DB.courses[0].code; }
  var tabs='<div class="gs-filter"><div class="gs-seg">'+DB.courses.map(function(x){ var n=DB.classes.filter(function(c){return c.course===x.code;}).length;
    return '<button class="'+(S.gbCourse===x.code?'on':'')+'" onclick="S.gbCourse=\''+x.code+'\';S.gbClass=null;renderGradebook()">'+x.code+(n?' <em class="gs-n">'+n+'</em>':'')+'</button>'; }).join('')+'</div></div>';
  var classes=DB.classes.filter(function(c){return c.course===S.gbCourse;}).sort(function(a,b){return a.name.localeCompare(b.name,'vi',{numeric:true});});
  if(!classes.length){ host.innerHTML=tabs+'<div class="gs-empty an-card">Môn '+S.gbCourse+' chưa có lớp nào.</div>'; return; }
  if(!S.gbClass || !classes.some(function(c){return c.id===S.gbClass;})) S.gbClass=classes[0].id;
  var c=classOf(S.gbClass), labs=labsForCourse(c.course), studs=gsClassStudents(c.id);
  var rows=studs.map(function(u){ return {u:u, g:groupOf(u.groupId), res:studentRubricScore(u)}; });
  var scored=rows.filter(function(x){return x.res.score!=null;});
  var avg=scored.length? r1(scored.reduce(function(a,x){return a+x.res.score;},0)/scored.length) : null;
  var th=cloThreshold(), pass=scored.filter(function(x){return x.res.score>=th;}).length;
  var gradedLabs=0, totalLabs=0;
  sortedGroups(c.id).forEach(function(g){ labs.forEach(function(l){ totalLabs++; if(reportFullyGraded(reportOf(g.id,c.course,l.no))) gradedLabs++; }); });

  var h=tabs+'<div class="an-nav"><select class="gs-sel" onchange="S.gbClass=this.value;renderGradebook()">';
  classes.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+'</option>'; });
  h+='</select><div class="spacer"></div>'+gsPublishCtl(c)+'<button class="btn-ghost btn-sm" onclick="exportGradesExcel()">Xuất Excel</button></div>';
  h+='<div class="gs-tiles">';
  h+='<div class="gs-tile"><span>Điểm báo cáo trung bình</span><b class="gs-score '+gsBandCls(avg)+'">'+gsNum(avg)+'</b><em>'+studs.length+' sinh viên</em></div>';
  h+='<div class="gs-tile"><span>Đạt (≥ '+gsNum(th)+')</span><b>'+(scored.length?Math.round(pass*100/scored.length)+'%':'—')+'</b><em>'+pass+'/'+scored.length+' sinh viên có điểm</em></div>';
  h+='<div class="gs-tile"><span>Báo cáo đã chấm</span><b>'+gradedLabs+'/'+totalLabs+'</b><em>'+(totalLabs-gradedLabs?'còn '+(totalLabs-gradedLabs)+' bài':'đã chấm xong')+'</em></div>';
  h+='<div class="gs-tile"><span>Lần trừ điểm</span><b>'+rows.reduce(function(a,x){return a+x.res.nDed;},0)+'</b><em>cả lớp</em></div>';
  h+='</div>';

  h+='<div class="panel gs-table"><div class="panel-body flush"><div class="tscroll"><table class="list gs-gb">';
  h+='<thead><tr><th>Sinh viên</th><th style="width:84px;">Nhóm</th>';
  labs.forEach(function(l){ h+='<th class="c" style="width:62px;" title="'+esc(gsLabName(c.course,l.no))+'">'+labTag(c.course,l.no)+'</th>'; });
  h+='<th class="c" style="width:84px;">Chuyên cần<i>TB</i></th><th class="c" style="width:74px;">Điểm trừ</th><th class="c" style="width:92px;">Điểm báo cáo</th><th style="width:86px;"></th></tr></thead><tbody>';
  if(!rows.length) h+='<tr><td colspan="'+(labs.length+6)+'"><div class="gs-empty">Lớp chưa có sinh viên trong nhóm.</div></td></tr>';
  var prevG=null;
  rows.forEach(function(x){
    var first=x.g.id!==prevG; prevG=x.g.id;
    h+='<tr'+(first?' class="gs-gfirst"':'')+'><td><b>'+esc(x.u.name)+'</b><div class="tiny muted">'+mssvOf(x.u)+'</div></td><td class="tiny">'+esc(x.g.name)+'</td>';
    x.res.labs.forEach(function(L){
      var t=L.graded? 'Nhóm '+gsNum(L.group)+' · Chuyên cần '+gsNum(L.cc)+(L.deds.length?' · Trừ −'+gsNum(L.dedPts):'') : 'Chưa chấm';
      h+='<td class="c" title="'+esc(t)+'">'+(L.graded?'<span class="gs-cellv '+gsBandCls(L.score)+'">'+gsNum(L.score)+'</span>'+(L.deds.length?'<sup>−'+L.deds.length+'</sup>':''):'<span class="muted">—</span>')+'</td>';
    });
    h+='<td class="c">'+gsNum(x.res.ccAvg)+'</td>';
    h+='<td class="c">'+(x.res.nDed?'<span class="gs-neg">−'+gsNum(x.res.dedPts)+'</span>':'<span class="muted">0</span>')+'</td>';
    h+='<td class="c"><b class="gs-score '+gsBandCls(x.res.score)+'">'+gsNum(x.res.score)+'</b></td><td>'+gsPill(x.res.score)+'</td></tr>';
  });
  h+='</tbody></table></div></div></div>';
  host.innerHTML=h;
}
function exportGradesExcel(){
  if(typeof XLSX==='undefined'){ alert('Chưa tải được thư viện xuất Excel. Kiểm tra kết nối mạng rồi thử lại.'); return; }
  var cid=S.gbClass || S.subClass; var cls=cid?[classOf(cid)]:DB.classes.slice();
  var wb=XLSX.utils.book_new();
  cls.forEach(function(c){
    if(!c) return;
    var labs=labsForCourse(c.course), head=['MSSV','Họ tên','Nhóm'];
    labs.forEach(function(l){ var bt=labTag(c.course,l.no); head.push(bt+' – Nhóm',bt+' – Chuyên cần',bt+' – Điểm trừ',bt+' – Điểm bài'); });
    head.push('Chuyên cần TB','Tổng điểm trừ','Điểm báo cáo','Mức');
    cloList().forEach(function(k){ head.push(k); });
    var aoa=[head];
    gsClassStudents(c.id).forEach(function(u){
      var res=studentRubricScore(u), line=[u.mssv||'', u.name, groupOf(u.groupId).name];
      res.labs.forEach(function(L){ line.push(L.group, L.cc, L.dedPts? -L.dedPts : 0, L.score==null?0:L.score); });
      line.push(res.ccAvg, -res.dedPts, res.score==null?0:res.score, res.score!=null&&bandOf(res.score)?bandOf(res.score).label:'');
      cloList().forEach(function(k){ line.push(res.clos[k]); });
      aoa.push(line);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), String(c.name).replace(/[\\\/\?\*\[\]:]/g,'-').slice(0,31));
  });
  var name='BangDiem_'+(cid&&classOf(cid)?String(classOf(cid).name).replace(/[^A-Za-z0-9]+/g,'-'):'tat-ca')+'_'+new Date().toISOString().slice(0,10)+'.xlsx';
  XLSX.writeFile(wb, name); showToast('Đã xuất '+name,'success');
}

/* =====================================================================
   5. SINH VIÊN — tab Điểm
   ===================================================================== */
function svGradesTab(g){ return myGradesBody(g); }
function myGradesBody(g){
  var u=S.user, labs=labsForCourse(g.course);
  if(!gradesVisible()){
    return '<div class="gs-wait"><div class="gs-wait-ic">'+svIcon('grade')+'</div><b>Chưa công bố điểm</b><p>Giảng viên sẽ công bố điểm sau khi chấm xong các báo cáo của lớp. Khi đó điểm từng bài và điểm báo cáo sẽ hiện tại đây.</p></div>';
  }
  var res=studentRubricScore(u), sc=res.score;
  var h='<section class="gs-hero '+gsBandCls(sc)+'"><div class="gs-hero-main"><span>Điểm báo cáo thí nghiệm</span>';
  h+='<div class="gs-hero-num"><b>'+gsNum(sc)+'</b><em>/100</em></div>';
  h+='<div class="gs-hero-sub">'+(bandOf(sc)?'<span class="gs-pill '+gsBandCls(sc)+'">'+bandOf(sc).label+'</span>':'')+'Trung bình '+res.labsTotal+' bài · đã chấm '+res.labsGraded+'/'+res.labsTotal+'</div>';
  h+='<div class="gs-hero-bar">';
  res.labs.forEach(function(L){ h+='<i class="'+(L.graded?gsBandCls(L.score):'na')+'" title="'+labTag(g.course,L.lab)+': '+(L.graded?gsNum(L.score):'chưa chấm')+'"></i>'; });
  h+='</div></div><div class="gs-hero-side">';
  h+='<div><span>Chuyên cần</span><b>'+gsNum(res.ccAvg)+'</b><em>trung bình các bài</em></div>';
  h+='<div><span>Điểm trừ</span><b class="'+(res.nDed?'gs-neg':'')+'">'+(res.nDed?'−'+gsNum(res.dedPts):'0')+'</b><em>'+(res.nDed?res.nDed+' lần':'không có')+'</em></div>';
  h+='</div></section>';

  h+='<div class="gs-labs">';
  res.labs.forEach(function(L){
    h+='<article class="gs-lab'+(L.graded?'':' pending')+'"><div class="gs-lab-h"><span class="gs-labno">'+labCode(g.course,L.lab)+'</span><b>'+esc(gsLabName(g.course,L.lab))+'</b>';
    h+='<div class="gs-lab-score">'+(L.graded?'<b class="gs-score '+gsBandCls(L.score)+'">'+gsNum(L.score)+'</b><em>/100</em>':'<em>Chưa chấm</em>')+'</div></div>';
    h+='<div class="gs-lab-parts">';
    h+='<div><span>Báo cáo nhóm</span><b>'+gsNum(L.group)+'</b></div>';
    h+='<div><span>Chuyên cần</span><b>'+gsNum(L.cc)+'</b></div>';
    h+='<div><span>Điểm trừ</span><b class="'+(L.deds.length?'gs-neg':'')+'">'+(L.deds.length?'−'+gsNum(DED_PTS/2*L.deds.length):'0')+'</b></div>';
    h+='</div>';
    if(L.deds.length){
      h+='<ul class="gs-lab-ded">';
      L.deds.forEach(function(d){ h+='<li>'+esc(d.reason)+'<em>−'+gsNum(DED_PTS/2)+'</em></li>'; });
      h+='</ul>';
    }
    h+='</article>';
  });
  h+='</div>';
  h+='<p class="gs-formula">Điểm bài = 90% điểm báo cáo nhóm + 10% chuyên cần − điểm trừ (mỗi lần −'+gsNum(DED_PTS/2)+'). '
    +'Chuyên cần tính từ buổi làm thí nghiệm và buổi làm báo cáo của bài; vắng có phép vẫn tính vắng. '
    +'Điểm báo cáo là trung bình '+res.labsTotal+' bài, bài chưa có điểm tính 0. Thắc mắc về điểm, liên hệ giảng viên phụ trách lớp.</p>';
  return h;
}
/* Khối kết quả ở cuối báo cáo đã chấm (SV mở bài của nhóm mình) */
function renderGradeBackBox(r){
  var box=document.getElementById('gradeBackBox'); if(!box) return;
  if(!(reportFullyGraded(r) && gradesVisible())){ box.innerHTML=''; return; }
  var g=groupOf(r.groupId), L=studentLabScore(S.user,g,r.lab);
  var note='';
  if(r.data&&r.data.html&&r.data.html['info-gvnote']) note=String(r.data.html['info-gvnote']).replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').trim();
  var h='<section class="gs-back"><div class="gs-back-score"><span>Điểm bài của bạn</span><b class="gs-score '+gsBandCls(L.score)+'">'+gsNum(L.score)+'</b><em>/100</em></div>';
  h+='<div class="gs-back-parts"><div><span>Báo cáo nhóm</span><b>'+gsNum(L.group)+'</b></div><div><span>Chuyên cần</span><b>'+gsNum(L.cc)+'</b></div><div><span>Điểm trừ</span><b class="'+(L.deds.length?'gs-neg':'')+'">'+(L.deds.length?'−'+gsNum(L.dedPts):'0')+'</b></div></div>';
  h+='<div class="gs-back-note"><span>Nhận xét của giảng viên</span><p>'+(note?esc(note):'<i>Giảng viên không ghi nhận xét riêng cho bài này.</i>')+'</p></div></section>';
  box.innerHTML=h;
}

/* ---------- đăng ký tab SV + biểu tượng ---------- */
(function(){
  if(typeof SV_IC!=='undefined') SV_IC.grade='<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>';
  if(typeof SV_TABS!=='undefined' && !SV_TABS.some(function(t){return t[0]==='grade';})){
    var i=SV_TABS.findIndex(function(t){return t[0]==='learn';});
    SV_TABS.splice(i<0?SV_TABS.length:i,0,['grade','Điểm']);
  }
})();

/* =====================================================================
   CSS
   ===================================================================== */
(function(){
  if(document.getElementById('gsCss')) return;
  var st=document.createElement('style'); st.id='gsCss';
  st.textContent=[
  /* thang màu 4 mức */
  ':root{--gA:#0f7b55;--gB:#0b67a8;--gC:#a26a00;--gD:#c0392b;}',
  '[data-theme="dark"]{--gA:#4dcfa0;--gB:#6cbcf0;--gC:#e0b25a;--gD:#f0857f;}',
  '.gs-score{font-variant-numeric:tabular-nums;font-weight:700;}',
  '.gs-score.a,.gs-cellv.a{color:var(--gA);} .gs-score.b,.gs-cellv.b{color:var(--gB);} .gs-score.c,.gs-cellv.c{color:var(--gC);} .gs-score.d,.gs-cellv.d{color:var(--gD);} .gs-score.na{color:var(--ink-soft);}',
  '.gs-pill{display:inline-block;white-space:nowrap;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:600;margin-right:8px;border:1px solid currentColor;}',
  '.gs-pill.a{color:var(--gA);} .gs-pill.b{color:var(--gB);} .gs-pill.c{color:var(--gC);} .gs-pill.d{color:var(--gD);}',
  '.gs-neg{color:var(--gD)!important;}',
  '.gs-labno{display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 6px;border-radius:7px;background:var(--accent-soft);color:var(--accent-text);font-weight:700;font-size:12px;margin-right:8px;}',
  /* thanh lọc + KPI */
  '.gs-filter{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;}',
  '.gs-seg{display:inline-flex;background:var(--surface);border:1px solid var(--line-soft);border-radius:10px;padding:3px;}',
  '.gs-seg button{border:0;background:none;padding:6px 12px;border-radius:7px;font:inherit;font-size:13px;color:var(--ink-soft);cursor:pointer;}',
  '.gs-seg button .gs-n{font-style:normal;font-size:11px;font-weight:600;padding:0 6px;border-radius:99px;background:var(--surface-hover);color:var(--ink-soft);margin-left:3px;}',
  '.gs-seg button.on{background:var(--paper);color:var(--ink);font-weight:600;box-shadow:var(--shadow-sm);}',
  '.gs-sel{padding:8px 11px;border:1px solid var(--line);border-radius:10px;font:inherit;font-size:13px;background:var(--paper);color:var(--ink);max-width:100%;}',
  '.gs-kpis{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px;}',
  '.gs-kpi{display:flex;align-items:baseline;gap:8px;padding:10px 16px;border-radius:12px;border:1px solid var(--line-soft);background:var(--paper);cursor:pointer;font:inherit;color:var(--ink);}',
  '.gs-kpi b{font-size:22px;font-variant-numeric:tabular-nums;} .gs-kpi span{font-size:13px;color:var(--ink-soft);}',
  '.gs-kpi.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft);} .gs-kpi.todo b{color:var(--gC);} .gs-kpi.done b{color:var(--gA);}',
  '.gs-kpi-note{font-size:12.5px;color:var(--ink-soft);} .gs-kpi.ret b{color:var(--gD);}',
  '.gs-pub{font-size:12.5px;color:var(--ink-soft);} .gs-pub.on{color:var(--gA);font-weight:600;}',
  '.gs-badge{flex:none;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:99px;background:var(--gold-soft);color:var(--gC);border:1px solid var(--gold-line);}',
  '.gs-labdots{display:flex;gap:6px;} .gs-labdots span{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border-radius:10px;background:var(--surface);font-size:12px;font-weight:700;color:var(--ink-soft);font-variant-numeric:tabular-nums;}',
  '.gs-labdots em{font-style:normal;font-size:10.5px;font-weight:500;} .gs-labdots .a{background:rgba(15,123,85,.12);color:var(--gA);} .gs-labdots .b{background:rgba(11,103,168,.12);color:var(--gB);} .gs-labdots .c{background:rgba(162,106,0,.13);color:var(--gC);} .gs-labdots .d{background:rgba(192,57,43,.12);color:var(--gD);} .gs-labdots .todo{background:var(--gold-soft);color:var(--gC);} .gs-labdots .ret{background:var(--red-soft);color:var(--gD);}',
  '.gs-grpinfo{display:flex;gap:6px 16px;flex-wrap:wrap;align-items:baseline;margin:0 2px 10px;font-size:13px;color:var(--ink-soft);} .gs-grpinfo b{font-size:16px;color:var(--ink);}',
  '.gs-retinfo{margin:-6px 0 14px;padding:12px 16px;border-radius:12px;background:var(--red-soft);border:1px solid var(--red-line);font-size:13px;color:var(--ink);} .gs-retinfo b{color:var(--gD);} .gs-retinfo p{margin:6px 0 0;} .gs-retinfo span{display:block;margin-top:6px;font-size:12px;color:var(--ink-soft);}',
  '.gs-retinfo.re{background:var(--surface);border-color:var(--line-soft);} .gs-retinfo.re b{color:var(--ink);}',
  '.gs-table th.c,.gs-table td.c{text-align:center;} .gs-table td.r{text-align:right;} .gs-table th i{display:block;font-style:normal;font-weight:400;font-size:11px;color:var(--ink-soft);}',
  '.gs-table tr.clickable{cursor:pointer;} .gs-table tr.clickable:hover td{background:var(--surface);}',
  '.gs-empty{padding:28px;text-align:center;color:var(--ink-soft);font-size:13.5px;}',
  /* màn hình chấm */
  '.gs-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;flex-wrap:wrap;margin:6px 0 16px;}',
  '.gs-eyebrow{font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--accent-text);}',
  '.gs-head h2{margin:3px 0 8px;font-size:22px;line-height:1.25;}',
  '.gs-meta{display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:13px;color:var(--ink-soft);} .gs-meta svg{width:14px;height:14px;vertical-align:-2px;margin-right:4px;}',
  '.gs-head-r{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}',
  '.gs-pager{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--paper);}',
  '.gs-pager button{border:0;background:none;width:34px;height:32px;font-size:18px;cursor:pointer;color:var(--ink);} .gs-pager button:disabled{opacity:.3;cursor:default;}',
  '.gs-pager span{font-size:12.5px;padding:0 6px;color:var(--ink-soft);font-variant-numeric:tabular-nums;}',
  '.gs-sec-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;padding:14px 18px 6px;} .gs-sec-h h3{margin:0;font-size:15px;} .gs-sec-h span{font-size:12.5px;color:var(--ink-soft);}',
  '.gs-mrows{padding:4px 10px 8px;}',
  '.gs-mrow{display:grid;grid-template-columns:minmax(180px,1.2fr) minmax(220px,1.6fr) minmax(200px,1.6fr) 90px;gap:14px;align-items:center;padding:10px 8px;border-top:1px solid var(--line-soft);}',
  '.gs-mrow:first-child{border-top:0;} .gs-mrow.off{opacity:.6;}',
  '.gs-mrow label{display:block;font-size:11px;color:var(--ink-soft);margin-bottom:4px;text-transform:uppercase;letter-spacing:.03em;}',
  '.gs-who{display:flex;gap:10px;align-items:center;} .gs-who>i,.gs-mhead>i,.gs-dwho>i{flex:0 0 34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent-text);font-style:normal;font-weight:700;}',
  '.gs-who b{display:block;font-size:14px;} .gs-who span{font-size:12px;color:var(--ink-soft);} .gs-who em{color:var(--gD);font-style:normal;}',
  '.gs-att>div{display:flex;gap:6px;flex-wrap:wrap;} .gs-att label strong{margin-left:6px;font-size:13px;color:var(--ink);letter-spacing:0;font-variant-numeric:tabular-nums;}',
  '.gs-chip{display:inline-flex;gap:6px;align-items:center;font-size:11.5px;padding:3px 8px;border-radius:99px;border:1px solid var(--line-soft);background:var(--surface);color:var(--ink-soft);}',
  '.gs-chip b{color:var(--ink);font-variant-numeric:tabular-nums;} .gs-chip.ok{background:var(--green-soft);border-color:var(--green-line);} .gs-chip.late{background:var(--gold-soft);border-color:var(--gold-line);} .gs-chip.abs{background:var(--red-soft);border-color:var(--red-line);} .gs-chip.abs b{color:var(--gD);}',
  '.gs-ded>div{display:flex;gap:6px;flex-wrap:wrap;align-items:center;} .gs-none{font-size:12.5px;color:var(--ink-soft);}',
  '.gs-dchip{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;padding:3px 4px 3px 9px;border-radius:99px;background:var(--red-soft);color:var(--gD);border:1px solid var(--red-line);}',
  '.gs-dchip button{border:0;background:none;color:inherit;font-size:14px;line-height:1;cursor:pointer;padding:0 4px;opacity:.7;} .gs-dchip button:hover{opacity:1;}',
  '.gs-addded{border:1px dashed var(--line);background:none;border-radius:99px;font:inherit;font-size:11.5px;padding:3px 10px;color:var(--ink-soft);cursor:pointer;} .gs-addded:hover{border-color:var(--gD);color:var(--gD);}',
  '.gs-final{text-align:right;} .gs-final b{font-size:22px;}',
  '.gs-warnline{margin:8px 8px 4px;font-size:12.5px;color:var(--gD);}',
  '.gs-contrib{border-top:1px solid var(--line-soft);padding:10px 18px 14px;} .gs-contrib summary{cursor:pointer;font-size:13px;color:var(--ink-soft);}',
  '.gs-doc-h{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;margin:18px 2px 8px;} .gs-doc-h span{font-weight:600;font-size:15px;} .gs-doc-h em{font-style:normal;font-size:12.5px;color:var(--ink-soft);}',
  '.gs-gv{padding-bottom:150px;}',
  /* thanh chấm */
  '.gs-dock{position:sticky;bottom:10px;z-index:30;margin-top:18px;background:var(--paper);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow-lg);}',
  '.gs-dock-in{display:flex;gap:12px;align-items:center;padding:12px;flex-wrap:wrap;}',
  '.gs-crit{flex:1 1 230px;border:1px solid var(--line-soft);border-radius:12px;padding:8px 10px;background:var(--surface);transition:border-color .15s;}',
  '.gs-crit.set{border-color:var(--accent-line);background:var(--paper);} .gs-crit.bad{border-color:var(--gD);}',
  '.gs-crit-h{display:flex;justify-content:space-between;gap:6px;font-size:12.5px;margin-bottom:6px;} .gs-crit-h span{color:var(--ink-soft);font-size:11.5px;white-space:nowrap;}',
  '.gs-crit-b{display:flex;gap:6px;align-items:center;}',
  '.gs-q{display:flex;gap:3px;flex:1;}',
  '.gs-q button{flex:1;border:1px solid var(--line);background:var(--paper);border-radius:8px;padding:6px 2px;font:inherit;font-size:11.5px;cursor:pointer;color:var(--ink-soft);white-space:nowrap;}',
  '.gs-q button.on.q0{background:var(--gA);border-color:var(--gA);color:#fff;} .gs-q button.on.q1{background:var(--gB);border-color:var(--gB);color:#fff;} .gs-q button.on.q2{background:var(--gC);border-color:var(--gC);color:#fff;} .gs-q button.on.q3{background:var(--gD);border-color:var(--gD);color:#fff;}',
  '.gs-in{width:58px;padding:6px 4px;border:1px solid var(--line);border-radius:8px;text-align:center;font:inherit;font-weight:700;font-size:15px;background:var(--paper);color:var(--ink);}',
  '.gs-total{flex:0 0 110px;align-self:stretch;display:flex;flex-direction:column;justify-content:center;align-items:center;border-radius:12px;background:var(--surface);padding:6px;}',
  '.gs-total span{font-size:11.5px;color:var(--ink-soft);} .gs-total b{font-size:28px;line-height:1.1;} .gs-total em{font-style:normal;font-size:11.5px;color:var(--ink-soft);}',
  '.gs-act{flex:0 0 auto;display:flex;flex-direction:column;gap:6px;justify-content:center;} .gs-act button{white-space:nowrap;justify-content:center;}',
  '#gsNoteBtn.has{border-color:var(--accent);color:var(--accent-text);}',
  '.gs-note{padding:0 12px 12px;} .gs-note label{display:block;font-size:12px;color:var(--ink-soft);margin-bottom:4px;} .gs-note textarea{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;font-size:13.5px;background:var(--paper);color:var(--ink);}',
  '.gs-dtog{display:none!important;} .gs-dtog .c{display:none;} .gs-dock:not(.min) .gs-dtog .o{display:none;} .gs-dock:not(.min) .gs-dtog .c{display:inline;}',
  '.gs-dock-foot{font-size:12px;color:var(--ink-soft);padding:0 14px;} .gs-dock-foot:empty{display:none;}',
  /* trừ điểm */
  '.gs-dedinfo{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;padding:10px 14px;border-radius:12px;background:var(--red-soft);border:1px solid var(--red-line);font-size:13px;margin-bottom:14px;} .gs-dedinfo span{font-weight:600;color:var(--gD);}',
  '.gs-dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px;}',
  '.gs-dcard{background:var(--paper);border:1px solid var(--line-soft);border-radius:14px;padding:6px;box-shadow:var(--shadow-sm);}',
  '.gs-dcard-h{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:8px 10px 10px;} .gs-dcard-h b{display:block;font-size:15px;} .gs-dcard-h span{font-size:12px;color:var(--ink-soft);}',
  '.gs-dgrp{flex:none;border:1px solid var(--red-line);background:var(--red-soft);color:var(--gD);border-radius:99px;padding:5px 12px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;} .gs-dgrp:hover{background:var(--gD);color:#fff;}',
  '.gs-dwho strong{margin-right:6px;}',
  '.gs-mems{display:flex;flex-wrap:wrap;gap:6px 14px;padding:10px 12px;border:1px solid var(--line-soft);border-radius:10px;margin-bottom:10px;font-size:13.5px;} .gs-mems label{display:flex;align-items:center;gap:6px;cursor:pointer;}',
  '.gs-step{display:flex;align-items:center;gap:6px;} .gs-step span{font-size:12.5px;color:var(--ink);} .gs-step button{width:28px;height:28px;border-radius:8px;border:1px solid var(--line);background:var(--paper);font-size:16px;cursor:pointer;color:var(--ink);} .gs-step b{min-width:22px;text-align:center;font-size:15px;color:var(--ink);}',
  '.gs-drow{border-top:1px solid var(--line-soft);}',
  '.gs-dwho{display:flex;width:100%;gap:10px;align-items:center;border:0;background:none;padding:10px;font:inherit;color:var(--ink);cursor:pointer;text-align:left;border-radius:10px;min-height:52px;}',
  '.gs-dwho:hover:not(:disabled){background:var(--surface);} .gs-dwho:disabled{cursor:default;opacity:.6;}',
  '.gs-dwho span{flex:1;} .gs-dwho b{display:block;font-size:14px;font-weight:600;} .gs-dwho em{font-style:normal;font-size:12px;color:var(--ink-soft);}',
  '.gs-dwho strong{color:var(--gD);font-size:15px;} .gs-dwho u{text-decoration:none;font-size:12px;color:var(--ink-soft);border:1px dashed var(--line);border-radius:99px;padding:3px 10px;}',
  '.gs-dlist{display:flex;flex-wrap:wrap;gap:6px;padding:0 10px 10px 54px;}',
  '.gs-mhead{display:flex;gap:10px;align-items:center;margin-bottom:8px;} .gs-mhead b{display:block;} .gs-mhead span{font-size:12.5px;color:var(--ink-soft);}',
  '.gs-mnote{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:12.5px;color:var(--gD);background:var(--red-soft);border-radius:8px;padding:6px 10px;margin-bottom:12px;}',
  '.gs-rgrp{margin-bottom:12px;} .gs-rgrp-h{font-size:12px;font-weight:600;color:var(--ink-soft);margin-bottom:6px;} .gs-rgrp-h em{font-style:normal;font-weight:400;opacity:.8;margin-left:4px;}',
  '.gs-reason{display:block;width:100%;text-align:left;border:1px solid var(--line-soft);background:var(--paper);border-radius:10px;padding:10px 12px;margin-bottom:6px;font:inherit;font-size:13.5px;color:var(--ink);cursor:pointer;}',
  '.gs-reason:hover{border-color:var(--line);} .gs-reason.on{border-color:var(--gD);background:var(--red-soft);box-shadow:0 0 0 2px var(--red-line);}',
  '#gsOther textarea{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;background:var(--paper);color:var(--ink);}',
  '.gs-cloopt{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;margin-top:6px;}',
  /* bảng điểm */
  '.gs-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;}',
  '.gs-tile{background:var(--paper);border:1px solid var(--line-soft);border-radius:14px;padding:12px 14px;} .gs-tile span{display:block;font-size:12px;color:var(--ink-soft);} .gs-tile b{display:block;font-size:24px;margin:2px 0;font-variant-numeric:tabular-nums;} .gs-tile em{font-style:normal;font-size:12px;color:var(--ink-soft);}',
  '.gs-gb td{vertical-align:middle;} .gs-gb tr.gs-gfirst td{border-top:2px solid var(--line-soft);} .gs-gb sup{color:var(--gD);font-size:10px;margin-left:1px;}',
  '.gs-cellv{font-weight:600;font-variant-numeric:tabular-nums;}',
  /* SV */
  '.gs-wait{text-align:center;padding:40px 20px;background:var(--paper);border:1px dashed var(--line);border-radius:18px;} .gs-wait b{display:block;font-size:16px;margin:10px 0 6px;} .gs-wait p{max-width:420px;margin:0 auto;font-size:13.5px;color:var(--ink-soft);line-height:1.6;}',
  '.gs-wait-ic{width:52px;height:52px;margin:0 auto;border-radius:50%;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent-text);} .gs-wait-ic svg{width:26px;height:26px;}',
  '.gs-hero{display:flex;gap:18px;flex-wrap:wrap;padding:20px 22px;border-radius:20px;background:var(--paper);border:1px solid var(--line-soft);box-shadow:var(--shadow-sm);margin-bottom:16px;position:relative;overflow:hidden;}',
  '.gs-hero:before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--line);} .gs-hero.a:before{background:var(--gA);} .gs-hero.b:before{background:var(--gB);} .gs-hero.c:before{background:var(--gC);} .gs-hero.d:before{background:var(--gD);}',
  '.gs-hero-main{flex:1 1 260px;} .gs-hero-main>span{font-size:13px;color:var(--ink-soft);}',
  '.gs-hero-num{display:flex;align-items:baseline;gap:6px;margin:2px 0 6px;} .gs-hero-num b{font-size:48px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums;} .gs-hero-num em{font-style:normal;color:var(--ink-soft);}',
  '.gs-hero.a .gs-hero-num b{color:var(--gA);} .gs-hero.b .gs-hero-num b{color:var(--gB);} .gs-hero.c .gs-hero-num b{color:var(--gC);} .gs-hero.d .gs-hero-num b{color:var(--gD);}',
  '.gs-hero-sub{font-size:13px;color:var(--ink-soft);}',
  '.gs-hero-bar{display:flex;gap:4px;margin-top:12px;max-width:340px;} .gs-hero-bar i{flex:1;height:7px;border-radius:4px;background:var(--line-soft);}',
  '.gs-hero-bar i.a{background:var(--gA);} .gs-hero-bar i.b{background:var(--gB);} .gs-hero-bar i.c{background:var(--gC);} .gs-hero-bar i.d{background:var(--gD);}',
  '.gs-hero-side{display:flex;gap:10px;flex:0 1 auto;align-items:stretch;}',
  '.gs-hero-side>div{min-width:120px;padding:12px 14px;border-radius:14px;background:var(--surface);} .gs-hero-side span{display:block;font-size:12px;color:var(--ink-soft);} .gs-hero-side b{display:block;font-size:24px;margin:2px 0;font-variant-numeric:tabular-nums;} .gs-hero-side em{font-style:normal;font-size:12px;color:var(--ink-soft);}',
  '.gs-labs{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;}',
  '.gs-lab{background:var(--paper);border:1px solid var(--line-soft);border-radius:16px;padding:14px 16px;box-shadow:var(--shadow-sm);} .gs-lab.pending{background:var(--surface);box-shadow:none;}',
  '.gs-lab-h{display:flex;align-items:center;gap:6px;} .gs-lab-h>b{flex:1;font-size:14px;line-height:1.35;}',
  '.gs-lab-score{text-align:right;white-space:nowrap;} .gs-lab-score b{font-size:24px;} .gs-lab-score em{font-style:normal;font-size:12px;color:var(--ink-soft);margin-left:2px;}',
  '.gs-lab-parts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px;} .gs-lab-parts div{padding:8px 10px;border-radius:10px;background:var(--surface);} .gs-lab.pending .gs-lab-parts div{background:var(--paper);}',
  '.gs-lab-parts span{display:block;font-size:11px;color:var(--ink-soft);line-height:1.3;} .gs-lab-parts b{font-size:15px;font-variant-numeric:tabular-nums;}',
  '.gs-lab-ded{list-style:none;margin:10px 0 0;padding:0;font-size:12.5px;} .gs-lab-ded li{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px dashed var(--line-soft);color:var(--ink-soft);} .gs-lab-ded em{font-style:normal;color:var(--gD);font-weight:600;}',
  '.gs-formula{font-size:12.5px;color:var(--ink-soft);line-height:1.6;margin:14px 2px 0;}',
  '.gs-back{display:grid;grid-template-columns:auto 1fr;gap:14px 22px;align-items:center;padding:16px 18px;border-radius:16px;background:var(--paper);border:1px solid var(--accent-line);margin:16px 0;}',
  '.gs-back-score span,.gs-back-note span{display:block;font-size:12px;color:var(--ink-soft);} .gs-back-score b{font-size:36px;line-height:1.1;} .gs-back-score em{font-style:normal;color:var(--ink-soft);font-size:12px;}',
  '.gs-back-parts{display:flex;gap:8px;flex-wrap:wrap;} .gs-back-parts div{padding:8px 12px;border-radius:10px;background:var(--surface);min-width:96px;} .gs-back-parts span{display:block;font-size:11px;color:var(--ink-soft);} .gs-back-parts b{font-size:16px;}',
  '.gs-back-note{grid-column:1/3;} .gs-back-note p{margin:4px 0 0;font-family:var(--doc);font-size:14px;line-height:1.7;white-space:pre-wrap;} .gs-back-note i{font-family:var(--ui);font-size:13px;color:var(--ink-soft);}',
  /* điện thoại, máy tính bảng */
  '@media (max-width:900px){.gs-mrow{grid-template-columns:1fr auto;} .gs-mrow .gs-att,.gs-mrow .gs-ded{grid-column:1/3;} .gs-final{grid-row:1;grid-column:2;}}',
  '@media (max-width:720px){.gs-dtog{display:inline-flex!important;} .gs-dock.min .gs-crit,.gs-dock.min .gs-note{display:none;} .gs-dock{bottom:0;border-radius:16px 16px 0 0;margin-left:-8px;margin-right:-8px;} .gs-dock-in{gap:8px;padding:10px;} .gs-crit{flex:1 1 100%;padding:6px 8px;} .gs-total{flex:1 1 auto;flex-direction:row;gap:10px;} .gs-act{flex-direction:row;flex:1 1 auto;} .gs-act button{flex:1;}',
  '  .gs-hero-num b{font-size:40px;} .gs-hero-side{flex:1 1 100%;} .gs-hero-side>div{flex:1;} .gs-back{grid-template-columns:1fr;} .gs-back-note{grid-column:1;} .gs-head h2{font-size:19px;}}'
  ].join('\n');
  document.head.appendChild(st);
})();


/* =====================================================================
   THỐNG KÊ TRUY CẬP HỆ THỐNG (v25) — số lần SV đăng nhập, theo môn / lớp, xuất Excel
   Dữ liệu: bảng AccessLog trên máy chủ (mỗi lần SV đăng nhập thành công ghi 1 dòng).
   ===================================================================== */
function acsD(s){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||'')); return m? m[3]+'/'+m[2]+'/'+m[1] : String(s||''); }
function acsState(){ return S.acs || (S.acs={course:'', cls:'', from:'', to:'', data:null, loading:false}); }
function acsClasses(){
  var a=acsState();
  return DB.classes.filter(function(c){ return (!a.course||c.course===a.course) && (!a.cls||c.id===a.cls); })
    .sort(function(x,y){ return String(x.course).localeCompare(String(y.course)) || String(x.name).localeCompare(String(y.name),'vi',{numeric:true}); });
}
function acsStudentsOf(c){
  return DB.users.filter(function(u){ if(u.role!=='student') return false; var ci=studentClassInfo(u); return ci && ci.id===c.id; })
    .sort(function(a,b){ var ga=groupOf(a.groupId), gb=groupOf(b.groupId); return String(ga?ga.name:'~').localeCompare(String(gb?gb.name:'~'),'vi',{numeric:true}) || String(a.name).localeCompare(String(b.name),'vi'); });
}
function acsRowOf(uid, cid){
  var d=acsState().data; if(!d) return null;
  for(var i=0;i<d.rows.length;i++) if(String(d.rows[i].studentId)===String(uid) && String(d.rows[i].classId)===String(cid)) return d.rows[i];
  return null;
}
function acsLoad(){
  var a=acsState(); a.loading=true; renderAccessTab();
  gasPost('accessStats',{from:a.from, to:a.to}).then(function(res){
    a.loading=false;
    if(!res||!res.ok){ a.data=null; showToast((S.gasVer||0)<26?'Máy chủ chưa cập nhật Code.gs v26.':'Không tải được thống kê — thử lại.','error'); }
    else a.data=res;
    if(S.adminTab==='access') renderAccessTab();
  }).catch(function(){ a.loading=false; showToast('Không kết nối được máy chủ.','error'); if(S.adminTab==='access') renderAccessTab(); });
}
/* tổng hợp 1 lớp */
function acsClassSum(c){
  var st=acsStudentsOf(c), n=0, total=0, last='', days={};
  st.forEach(function(u){ var r=acsRowOf(u.id,c.id); if(r&&r.count){ n++; total+=r.count; if(r.last>last) last=r.last; Object.keys(r.days).forEach(function(d){ days[d]=1; }); } });
  return { st:st, n:n, total:total, last:last, avg: st.length? total/st.length : 0, rate: st.length? n/st.length : 0, activeDays:Object.keys(days).length };
}
function renderAccessTab(){
  var a=acsState();
  if(!a.data && !a.loading){ acsLoad(); return; }
  var courses=DB.courses.map(function(x){ return x.code; }).filter(function(code){ return DB.classes.some(function(c){ return c.course===code; }); });
  var clsOpts=DB.classes.filter(function(c){ return !a.course||c.course===a.course; }).sort(function(x,y){ return String(x.name).localeCompare(String(y.name),'vi',{numeric:true}); });
  var h='<div class="gs-filter">'
    +'<select class="gs-sel" onchange="var a=acsState();a.course=this.value;a.cls=\'\';renderAccessTab()"><option value="">Tất cả môn</option>'
    +courses.map(function(code){ return '<option value="'+esc(code)+'"'+(a.course===code?' selected':'')+'>'+esc(code)+'</option>'; }).join('')+'</select>'
    +'<select class="gs-sel" onchange="acsState().cls=this.value;renderAccessTab()"><option value="">Tất cả lớp</option>'
    +clsOpts.map(function(c){ return '<option value="'+esc(c.id)+'"'+(a.cls===c.id?' selected':'')+'>'+esc(c.name)+'</option>'; }).join('')+'</select>'
    +'<label class="acs-d">Từ <input type="date" class="gs-sel" value="'+esc(a.from)+'" onchange="acsState().from=this.value;acsLoad()"></label>'
    +'<label class="acs-d">đến <input type="date" class="gs-sel" value="'+esc(a.to)+'" onchange="acsState().to=this.value;acsLoad()"></label>'
    +'<div class="spacer"></div><button class="btn-ghost" onclick="acsLoad()">Làm mới</button>'
    +'<button class="btn-primary" onclick="acsExport()"'+(a.data?'':' disabled')+'>Xuất Excel</button></div>';
  if(a.loading && !a.data){ document.getElementById('adminBody').innerHTML=h+'<div class="panel"><div class="panel-body muted">Đang tải thống kê…</div></div>'; return; }
  var cls=acsClasses(), T={st:0,n:0,total:0};
  var rows=cls.map(function(c){ var s=acsClassSum(c); T.st+=s.st.length; T.n+=s.n; T.total+=s.total; return [c,s]; });
  h+='<div class="kpi-row acs-kpi">'
    +'<div class="kpi"><span>Sinh viên</span><b>'+T.st+'</b></div>'
    +'<div class="kpi"><span>Đã truy cập</span><b>'+T.n+'</b><em>'+(T.st?Math.round(T.n/T.st*100):0)+'%</em></div>'
    +'<div class="kpi"><span>Tổng lượt truy cập</span><b>'+T.total+'</b></div>'
    +'<div class="kpi"><span>TB lượt / SV</span><b>'+(T.st?(T.total/T.st).toFixed(1).replace('.',','):'0')+'</b></div></div>';
  h+='<div class="panel"><div class="panel-head"><h3>Truy cập theo lớp</h3><span class="note">'+(a.from||a.to?('Từ '+(a.from?acsD(a.from):'đầu')+' đến '+(a.to?acsD(a.to):'nay')):'Toàn bộ thời gian')+'</span></div>'
    +'<div class="panel-body flush"><table class="list"><thead><tr><th>Môn</th><th>Lớp</th><th style="text-align:right;">Số SV</th><th style="text-align:right;">Đã truy cập</th><th style="text-align:right;">Tổng lượt</th><th style="text-align:right;">TB lượt/SV</th><th>Lần gần nhất</th></tr></thead><tbody>';
  if(!rows.length) h+='<tr><td colspan="7" class="muted tiny" style="text-align:center;padding:16px;">Không có lớp nào.</td></tr>';
  rows.forEach(function(x){ var c=x[0], s=x[1];
    h+='<tr><td class="tiny">'+esc(c.course)+'</td><td>'+esc(c.name)+'</td><td style="text-align:right;">'+s.st.length+'</td>'
      +'<td style="text-align:right;">'+s.n+' <span class="muted tiny">('+Math.round(s.rate*100)+'%)</span></td><td style="text-align:right;"><b>'+s.total+'</b></td>'
      +'<td style="text-align:right;">'+s.avg.toFixed(1).replace('.',',')+'</td><td class="tiny">'+(s.last?fmtDT(s.last):'—')+'</td></tr>'; });
  h+='</tbody></table></div></div>';
  document.getElementById('adminBody').innerHTML=h;
}
/* tuần (thứ 2 đầu tuần) của ngày yyyy-mm-dd */
function acsWeekOf(day){ var d=new Date(day+'T00:00:00'), k=(d.getDay()+6)%7; d.setDate(d.getDate()-k); var p=function(n){return n<10?'0'+n:''+n;}; return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }
function acsExport(){
  var a=acsState(); if(!a.data) return;
  if(typeof XLSX==='undefined'){ alert('Chưa tải được thư viện xuất Excel. Kiểm tra kết nối mạng rồi thử lại.'); return; }
  var cls=acsClasses(), now=new Date();
  var range=(a.from||a.to)?('Từ '+(a.from?acsD(a.from):'đầu học kỳ')+' đến '+(a.to?acsD(a.to):'nay')):'Toàn bộ thời gian ghi nhận';
  var head=function(t){ return [['TRƯỜNG ĐẠI HỌC QUỐC TẾ MIỀN ĐÔNG — BỘ MÔN VẬT LÝ'],[t],['Thời gian thống kê: '+range],['Thời gian xuất: '+fmtDT(now)+' · Người xuất: '+(S.user.name||S.user.id)],[]]; };
  var fd=function(v){ return v?fmtDT(v):''; };
  // 1. Tổng hợp
  var A1=head('THỐNG KÊ TRUY CẬP HỆ THỐNG — TỔNG HỢP THEO LỚP');
  A1.push(['STT','Môn','Lớp','Giảng viên phụ trách','Số SV','SV đã truy cập','Tỷ lệ (%)','Tổng lượt truy cập','TB lượt/SV','Số ngày có truy cập','Lần truy cập gần nhất']);
  var tot={st:0,n:0,total:0};
  cls.forEach(function(c,i){ var s=acsClassSum(c), gv=c.teacherId?userById(c.teacherId):null; tot.st+=s.st.length; tot.n+=s.n; tot.total+=s.total;
    A1.push([i+1,c.course,c.name,gv?gv.name:'',s.st.length,s.n,Math.round(s.rate*1000)/10,s.total,Math.round(s.avg*10)/10,s.activeDays,fd(s.last)]); });
  A1.push(['','TỔNG','','',tot.st,tot.n,tot.st?Math.round(tot.n/tot.st*1000)/10:0,tot.total,tot.st?Math.round(tot.total/tot.st*10)/10:0,'','']);
  // theo môn
  A1.push([],['TỔNG HỢP THEO MÔN'],['Môn','Số lớp','Số SV','SV đã truy cập','Tỷ lệ (%)','Tổng lượt truy cập','TB lượt/SV']);
  var byC={}; cls.forEach(function(c){ var s=acsClassSum(c), o=byC[c.course]||(byC[c.course]={l:0,st:0,n:0,t:0}); o.l++; o.st+=s.st.length; o.n+=s.n; o.t+=s.total; });
  Object.keys(byC).sort().forEach(function(k){ var o=byC[k]; A1.push([k,o.l,o.st,o.n,o.st?Math.round(o.n/o.st*1000)/10:0,o.t,o.st?Math.round(o.t/o.st*10)/10:0]); });
  // 2. Theo sinh viên
  var A2=head('THỐNG KÊ TRUY CẬP HỆ THỐNG — CHI TIẾT THEO SINH VIÊN');
  A2.push(['STT','Môn','Lớp','Nhóm','MSSV','Họ tên','Số lượt truy cập','Số ngày truy cập','Lần đầu','Lần gần nhất']);
  var k=0;
  cls.forEach(function(c){ acsStudentsOf(c).forEach(function(u){ var r=acsRowOf(u.id,c.id), g=groupOf(u.groupId);
    A2.push([++k,c.course,c.name,g?g.name:'',u.mssv||u.id,u.name,r?r.count:0,r?Object.keys(r.days).length:0,r?fd(r.first):'',r?fd(r.last):'']); }); });
  // 3. Theo tuần
  var weeks={}; (a.data.rows||[]).forEach(function(r){ Object.keys(r.days).forEach(function(d){ weeks[acsWeekOf(d)]=1; }); });
  var wk=Object.keys(weeks).sort();
  var A3=head('THỐNG KÊ TRUY CẬP HỆ THỐNG — SỐ LƯỢT THEO TUẦN');
  A3.push(['Môn','Lớp'].concat(wk.map(function(w){ return 'Tuần '+acsD(w); })).concat(['Tổng']));
  cls.forEach(function(c){ var cnt={}, sum=0;
    (a.data.rows||[]).forEach(function(r){ if(String(r.classId)!==String(c.id)) return; Object.keys(r.days).forEach(function(d){ var w=acsWeekOf(d); cnt[w]=(cnt[w]||0)+r.days[d]; sum+=r.days[d]; }); });
    A3.push([c.course,c.name].concat(wk.map(function(w){ return cnt[w]||0; })).concat([sum])); });
  var wb=XLSX.utils.book_new();
  [[A1,'Tổng hợp',[6,10,22,24,8,14,10,18,11,18,20]],[A2,'Theo sinh viên',[6,10,22,10,12,26,16,16,18,18]],[A3,'Theo tuần',[10,22]]].forEach(function(x){
    var ws=XLSX.utils.aoa_to_sheet(x[0]); ws['!cols']=x[2].map(function(w){ return {wch:w}; }); XLSX.utils.book_append_sheet(wb, ws, x[1]); });
  var p=function(n){return n<10?'0'+n:''+n;};
  var name='ThongKe_TruyCap_'+(a.cls?(classOf(a.cls)||{}).name:(a.course||'TatCa'))+'_'+now.getFullYear()+p(now.getMonth()+1)+p(now.getDate())+'.xlsx';
  name=name.replace(/[\\\/:*?"<>|() ]+/g,'_');
  XLSX.writeFile(wb, name); showToast('Đã xuất '+name,'success');
}

(function(){ var st=document.createElement('style'); st.textContent=[
  '.acs-d{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--ink-soft);}',
  '.acs-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:4px 0 14px;}',
  '.acs-kpi .kpi{background:var(--surface);border:1px solid var(--line-soft);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:2px;}',
  '.acs-kpi .kpi span{font-size:12px;color:var(--ink-soft);} .acs-kpi .kpi b{font-size:24px;color:var(--ink);} .acs-kpi .kpi em{font-style:normal;font-size:12px;color:var(--accent);}',
  '@media (max-width:700px){ .acs-kpi{grid-template-columns:repeat(2,1fr);} }'
].join('\n'); document.head.appendChild(st); })();
