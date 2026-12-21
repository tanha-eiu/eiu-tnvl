/* =====================================================================
   PHẦN 5 — NỘI DUNG BÀI HỌC (PDF)
   - GV (mọi giảng viên) tải lên / thay / xoá PDF ở mục Thiết lập › Bài TN & học liệu, cột "Nội dung bài học".
   - SV xem mọi bài, mọi lúc ở tab riêng "Bài học" (chọn bài → mở PDF).
   - Xem trực tiếp bằng trình xem của Google Drive (chạy được cả iPhone/iPad/Android/laptop).
     Máy chủ đã tắt tải xuống/in/sao chép với người xem; không chặn được chụp màn hình.
   ===================================================================== */
var LC_MAX_MB = 20;

function lcContentOf(course, lab){
  var list = DB.labContent || [];
  for (var i=0;i<list.length;i++) if (String(list[i].course)===String(course) && String(list[i].lab)===String(lab)) return list[i];
  return null;
}
var LC_IC_DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';

/* Nút "Nội dung bài" — rỗng nếu bài chưa có PDF. */
function lcContentBtn(course, lab, cls){
  if (!lcContentOf(course, lab)) return '';
  return '<button class="'+(cls||'btn-ghost btn-sm')+' lcc-btn" onclick="event.stopPropagation();openLabContent(\''+esc(String(course))+'\',\''+esc(String(lab))+'\')">'+LC_IC_DOC+'Nội dung bài</button>';
}

/* ---------- Đánh dấu SV đã đọc nội dung bài (ẩn nhắc "Đọc trước" trong Việc cần làm) ----------
   Lưu trên máy chủ (bảng LessonReads, Code.gs v23) để đồng bộ mọi thiết bị; kèm bản lưu trên máy
   để ẩn ngay cả khi mạng chậm. Tài liệu được GV thay mới sau lần đọc thì nhắc lại. */
function lcReadKey(){ return 'eiu-lread-'+((S.user&&S.user.id)||''); }
function lcLocalReads(){ try { return JSON.parse(localStorage.getItem(lcReadKey())||'{}')||{}; } catch(e){ return {}; } }
function lcReadAt(course, lab){
  var k=String(course)+'|'+String(lab), best=lcLocalReads()[k]||'';
  (DB.lessonReads||[]).forEach(function(r){
    if (S.user && String(r.studentId)===String(S.user.id) && String(r.course)===String(course) && String(r.lab)===String(lab) && r.at>best) best=r.at;
  });
  return best;
}
/* đã đọc bản tài liệu hiện tại chưa */
function lcIsRead(course, lab){
  var it=lcContentOf(course, lab), at=lcReadAt(course, lab);
  if (!at) return false;
  return !(it && it.updatedAt && new Date(it.updatedAt) > new Date(at));
}
function lcMarkRead(course, lab){
  if (!S.user || isStaff()) return;
  var now=new Date().toISOString(), m=lcLocalReads(); m[String(course)+'|'+String(lab)]=now;
  try { localStorage.setItem(lcReadKey(), JSON.stringify(m)); } catch(e){}
  DB.lessonReads=(DB.lessonReads||[]).filter(function(r){ return !(String(r.studentId)===String(S.user.id) && String(r.course)===String(course) && String(r.lab)===String(lab)); });
  DB.lessonReads.push({studentId:S.user.id, course:String(course), lab:String(lab), at:now});
  if ((S.gasVer||0) >= 23) obPush('markLessonRead',{course:String(course), lab:String(lab), at:now}, 'đã đọc bài');
}
function openLabContent(course, lab){
  var it = lcContentOf(course, lab); if (!it) return;
  lcMarkRead(course, lab);
  var mod = (typeof getLabModule==='function') ? getLabModule(course, isFinite(Number(lab))?Number(lab):lab) : null;
  var title = labTag(course,lab)+(mod&&mod.title ? ' — '+mod.title : '');
  closeLabContent();
  var d = document.createElement('div');
  d.id = 'lccView'; d.className = 'lcc-bg';
  d.innerHTML = '<div class="lcc-top"><div class="lcc-t"><div class="lcc-c">'+esc(String(course))+' · Nội dung bài học</div><div class="lcc-n">'+esc(title)+'</div></div>'
    + '<button class="lcc-x" onclick="closeLabContent()" aria-label="Đóng">×</button></div>'
    + '<div class="lcc-frame"><div class="lcc-load">Đang mở tài liệu…</div>'
    + '<iframe src="https://drive.google.com/file/d/'+encodeURIComponent(it.fileId)+'/preview" allow="autoplay" referrerpolicy="no-referrer" title="'+esc(title)+'"></iframe>'
    + '<div class="lcc-cover" aria-hidden="true"></div></div>';
  document.body.appendChild(d);
  document.body.classList.add('lcc-open');
  d.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  document.addEventListener('keydown', lcEsc);
}
function lcEsc(e){ if (e.key==='Escape') closeLabContent(); }
function closeLabContent(){
  var x = document.getElementById('lccView'); if (x) x.remove();
  document.body.classList.remove('lcc-open');
  document.removeEventListener('keydown', lcEsc);
  /* SV đang ở trang chính: vẽ lại để mục "Đọc trước" biến mất khỏi Việc cần làm */
  if (x && S.user && !isStaff() && S.lab==null && typeof renderLabsList==='function'){
    var g=groupOf(S.user.groupId); if (g){ var y=window.scrollY; renderLabsList(g); window.scrollTo(0,y); }
  }
}

/* ---------- SV: tab "Bài học" — danh sách bài của môn, bấm để mở PDF ---------- */
function studentContentTab(g){
  var labs = labsForCourse(g.course), nextLab = null;
  try {
    if (typeof sessionsOfClass==='function' && typeof labForSession==='function'){
      var c = (DB.classes||[]).filter(function(x){ return x.id===g.classId; })[0] || {};
      var ss = sessionsOfClass(g.classId), today = todayStr(), hm = (typeof srvHM==='function')?srvHM():'00:00';
      var nx = ss.filter(function(x){ return x.kind==='tn' && (x.date>today || (x.date===today && hm<x.end)); })[0];
      if (nx) nextLab = labForSession(ss, c.rotation||{}, g.id, nx.no);
    }
  } catch(e){}
  var has = labs.filter(function(l){ return lcContentOf(g.course, l.no); }).length;
  var h = '<div class="lcl-head"><div><div class="lcl-t">Nội dung bài học · '+esc(g.course)+'</div>'
    + '<div class="lcl-s">'+has+'/'+labs.length+' bài đã có tài liệu. Xem trực tiếp, không tải xuống.</div></div></div>';
  h += '<div class="lcl-list">';
  labs.forEach(function(l){
    var it = lcContentOf(g.course, l.no), mod = getLabModule(g.course, l.no);
    var title = mod ? mod.title : l.title, isNext = nextLab!==null && String(nextLab)===String(l.no);
    h += '<button class="lcl-item'+(it?'':' off')+(isNext?' next':'')+'"'+(it?' onclick="openLabContent(\''+esc(String(g.course))+'\',\''+esc(String(l.no))+'\')"':' disabled')+'>'
      + '<span class="lcl-no">'+esc(String(l.no))+'</span>'
      + '<span class="lcl-body"><span class="lcl-name">'+esc(title)+'</span>'
      + '<span class="lcl-meta">'+(isNext?'<b>Bài buổi TN tới</b> · ':'')+(it?'PDF · cập nhật '+fmtDT(it.updatedAt):'Giảng viên chưa đăng tài liệu')
      + (it&&lcIsRead(g.course, l.no)?' · <span class="lcl-read">✓ Đã đọc</span>':'')+'</span></span>'
      + (it?'<span class="lcl-go">'+LC_IC_DOC+'<span>Xem</span></span>':'')
      + '</button>';
  });
  return h+'</div>';
}

/* ---------- Tab Template: ô "Nội dung bài học" ---------- */
function lcTemplateCell(course, lab){
  var it = lcContentOf(course, lab), a = '\''+esc(String(course))+'\',\''+esc(String(lab))+'\'';
  var h = '<div class="lcc-cell">';
  if (it){
    h += '<div class="lcc-meta"><span class="status graded">Đã có PDF</span><span class="tiny muted">'+fmtDT(it.updatedAt)
      +(it.by?' · '+esc(userName(it.by)):'')+(it.size?' · '+(it.size<1048576?Math.max(1,Math.round(it.size/1024))+' KB':(it.size/1048576).toFixed(1)+' MB'):'')+'</span></div>'
      + '<div class="lcc-acts"><button class="btn-ghost btn-sm" onclick="openLabContent('+a+')">Xem</button>'
      + '<button class="btn-ghost btn-sm" onclick="lcPickFile('+a+')">Thay</button>'
      + '<button class="btn-ghost btn-sm lcc-del" onclick="lcDelete('+a+')">Xoá</button></div>';
  } else {
    h += '<div class="lcc-meta"><span class="status empty">Chưa có</span></div>'
      + '<div class="lcc-acts"><button class="btn-primary btn-sm" onclick="lcPickFile('+a+')">Tải PDF lên</button></div>';
  }
  return h+'</div>';
}

function lcPickFile(course, lab){
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
  inp.onchange = function(){ var f = inp.files && inp.files[0]; if (f) lcUpload(course, lab, f); };
  inp.click();
}
function lcUpload(course, lab, file){
  if (!/\.pdf$/i.test(file.name) && file.type!=='application/pdf'){ showToast('Chỉ nhận file PDF.','error'); return; }
  if (file.size > LC_MAX_MB*1048576){ showToast('File '+(file.size/1048576).toFixed(1)+' MB — tối đa '+LC_MAX_MB+' MB. Hãy nén PDF trước khi tải lên.','error'); return; }
  if (lcContentOf(course, lab) && !confirm(labTag(course,lab)+' ('+course+') đã có nội dung. Thay bằng file "'+file.name+'"?')) return;
  var tid = showToast('Đang tải lên "'+file.name+'"…','loading');
  var rd = new FileReader();
  rd.onload = function(){
    var b64 = String(rd.result).split(',')[1] || '';
    gasPost('uploadContent', { course:course, lab:String(lab), name:file.name, data:b64 }).then(function(res){
      if (!res || !res.ok){ updateToast(tid, res&&res.error==='forbidden'?'Chỉ giảng viên mới tải lên được.':'Tải lên thất bại'+(res&&res.error?' ('+res.error+')':'')+'.','error'); return; }
      DB.labContent = (DB.labContent||[]).filter(function(x){ return !(String(x.course)===String(course) && String(x.lab)===String(lab)); });
      DB.labContent.push(res.item);
      updateToast(tid, 'Đã tải lên nội dung '+labTag(course,lab)+'.'+(res.downloadLocked===false?' (Chưa tắt được nút tải xuống trên Drive.)':''), 'success');
      if (S.adminTab==='templates') renderTemplates();
    }).catch(function(e){ console.error(e); updateToast(tid,'Lỗi mạng khi tải lên.','error'); });
  };
  rd.onerror = function(){ updateToast(tid,'Không đọc được file.','error'); };
  rd.readAsDataURL(file);
}
function lcDelete(course, lab){
  if (!confirm('Xoá nội dung bài học '+labTag(course,lab)+' ('+course+')? Sinh viên sẽ không xem được nữa.')) return;
  var tid = showToast('Đang xoá…','loading');
  gasPost('deleteContent', { course:course, lab:String(lab) }).then(function(res){
    if (!res || !res.ok){ updateToast(tid,'Xoá thất bại.','error'); return; }
    DB.labContent = (DB.labContent||[]).filter(function(x){ return !(String(x.course)===String(course) && String(x.lab)===String(lab)); });
    updateToast(tid,'Đã xoá.','success');
    if (S.adminTab==='templates') renderTemplates();
  }).catch(function(){ updateToast(tid,'Lỗi mạng.','error'); });
}

(function(){
  var css = [
  '.lcc-btn{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}',
  '.lcc-btn svg{width:15px;height:15px;flex:none;}',
  '.lcc-cell{display:flex;flex-direction:column;gap:6px;}',
  '.lcc-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
  '.lcc-acts{display:flex;flex-wrap:wrap;gap:6px;}',
  '.lcc-del{color:#c62828!important;}',
  'body.lcc-open{overflow:hidden;}',
  '.lcc-bg{position:fixed;inset:0;z-index:95;background:#1f2329;display:flex;flex-direction:column;}',
  '.lcc-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;padding-top:calc(10px + env(safe-area-inset-top));background:#14171c;color:#fff;}',
  '.lcc-c{font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;color:#9fb3c8;}',
  '.lcc-n{font-size:15px;font-weight:600;line-height:1.3;}',
  '.lcc-x{flex:none;width:40px;height:40px;border-radius:50%;border:none;background:rgba(255,255,255,.12);color:#fff;font-size:26px;line-height:1;cursor:pointer;}',
  '.lcc-frame{position:relative;flex:1;}',
  '.lcc-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;}',
  '.lcc-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#9fb3c8;font-size:14px;}',
  /* che nút "mở cửa sổ mới" góc trên phải của trình xem Drive */
  '.lcc-cover{position:absolute;top:0;right:0;width:64px;height:56px;background:transparent;}',
  '@media (max-width:640px){ .lcc-acts .btn-sm{flex:1;} }',
  '.lcl-head{margin:4px 0 14px;}',
  '.lcl-t{font-size:17px;font-weight:700;color:var(--ink);}',
  '.lcl-s{font-size:13px;color:var(--ink-soft);margin-top:2px;}',
  '.lcl-list{display:flex;flex-direction:column;gap:10px;}',
  '.lcl-item{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:14px 16px;border:1px solid var(--line-soft);border-radius:14px;background:var(--surface);color:var(--ink);cursor:pointer;font:inherit;transition:border-color .15s,box-shadow .15s;}',
  '.lcl-item:hover:not(.off){border-color:var(--accent);box-shadow:0 4px 14px rgba(0,0,0,.07);}',
  '.lcl-item.off{cursor:default;opacity:.6;}',
  '.lcl-item.next{border-color:var(--accent);box-shadow:inset 4px 0 0 var(--accent);}',
  '.lcl-no{flex:none;width:40px;height:40px;border-radius:12px;background:var(--accent-soft);color:var(--accent-text);font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;}',
  '.lcl-item.off .lcl-no{background:var(--surface-hover);color:var(--ink-soft);}',
  '.lcl-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;}',
  '.lcl-name{font-size:15px;font-weight:600;line-height:1.35;}',
  '.lcl-meta{font-size:12.5px;color:var(--ink-soft);}',
  '.lcl-read{color:#2e7d32;font-weight:600;}',
  '.lcl-meta b{color:var(--accent-text);}',
  '.lcl-go{flex:none;display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:10px;background:var(--accent);color:#fff;font-size:13px;font-weight:600;}',
  '.lcl-go svg{width:16px;height:16px;}',
  '@media (max-width:640px){ .lcl-go span{display:none;} .lcl-go{padding:9px;} .lcl-item{padding:12px 13px;gap:12px;} }'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();

/* =================== v28: THỐNG KÊ ĐỌC NỘI DUNG BÀI HỌC (GV) ===================
   Theo lớp → theo nhóm → theo sinh viên. "Đến lượt" = bài đã xếp cho nhóm trong các
   buổi TN tính tới buổi TN sắp tới (lớp chưa xếp lịch: mọi bài có tài liệu).
   Ô: ✓ đã đọc bản hiện tại · cũ = đọc bản cũ (GV đã cập nhật sau đó) · ✕ chưa đọc · – chưa đến lượt. */
function rdState(){ return S.rd || (S.rd={cls:'', view:'group'}); }
function rdLabsWithContent(course){ return labsForCourse(course).filter(function(l){ return !!lcContentOf(course,l.no); }); }
function rdReadAt(uid, course, lab){
  var best='';
  (DB.lessonReads||[]).forEach(function(r){ if(String(r.studentId)===String(uid) && String(r.course)===String(course) && String(r.lab)===String(lab) && r.at>best) best=r.at; });
  return best;
}
function rdCell(uid, course, lab){
  var at=rdReadAt(uid,course,lab); if(!at) return {k:'no', at:''};
  var it=lcContentOf(course,lab);
  return {k:(it&&it.updatedAt&&new Date(it.updatedAt)>new Date(at))?'old':'ok', at:at};
}
/* bài đến lượt của 1 nhóm (tập labNo dạng chuỗi) */
function rdDueLabs(c, gid, labs){
  var all=(typeof sessionsOfClass==='function')?sessionsOfClass(c.id):[], tn=all.filter(function(s){ return s.kind==='tn'; });
  var has={}; labs.forEach(function(l){ has[String(l.no)]=1; });
  if(!tn.length || !c.rotation || !Object.keys(c.rotation).length) return has;
  var today=srvToday(), next=tn.filter(function(s){ return s.date>=today; })[0], lim=next?next.date:'9999';
  var due={};
  tn.forEach(function(s){ if(s.date>lim) return; var l=labForSession(all,c.rotation||{},gid,s.no); if(l!=null && has[String(l)]) due[String(l)]=1; });
  return due;
}
function rdStudentsOf(c){
  return DB.users.filter(function(u){ return u.role==='student' && u.classId===c.id; }).sort(function(a,b){
    var ga=groupOf(a.groupId), gb=groupOf(b.groupId);
    return String(ga?ga.name:'~').localeCompare(String(gb?gb.name:'~'),'vi',{numeric:true}) || String(a.name).localeCompare(String(b.name),'vi');
  });
}
/* số liệu 1 lớp: per SV, per nhóm, per bài */
function rdClassData(c){
  var labs=rdLabsWithContent(c.course), st=rdStudentsOf(c), dueBy={}, rows=[];
  st.forEach(function(u){
    var gid=u.groupId||'', due=dueBy[gid]||(dueBy[gid]=gid?rdDueLabs(c,gid,labs):{});
    var cells={}, nDue=0, nOk=0, last='';
    labs.forEach(function(l){
      var x=rdCell(u.id,c.course,l.no), d=!!due[String(l.no)];
      x.due=d; cells[String(l.no)]=x;
      if(d){ nDue++; if(x.k==='ok') nOk++; }
      if(x.at>last) last=x.at;
    });
    rows.push({u:u, g:groupOf(u.groupId), cells:cells, nDue:nDue, nOk:nOk, last:last});
  });
  var T={st:st.length, due:0, ok:0, full:0};
  rows.forEach(function(r){ T.due+=r.nDue; T.ok+=r.nOk; if(r.nDue && r.nOk===r.nDue) T.full++; });
  return {c:c, labs:labs, rows:rows, T:T};
}
function rdPct(a,b){ return b?Math.round(a/b*100):0; }
function rdBar(p){ return '<span class="rd-bar"><i style="width:'+p+'%"></i></span><b class="rd-p">'+p+'%</b>'; }
var RD_IC={ok:'✓', old:'cũ', no:'✕', na:'–'};
function renderReadsTab(){
  var host=document.getElementById('adminBody'), a=rdState();
  var classes=DB.classes.slice().sort(function(x,y){ return String(x.name).localeCompare(String(y.name),'vi',{numeric:true}); });
  if(!classes.length){ host.innerHTML='<div class="alert info">Chưa có lớp nào.</div>'; return; }
  if(a.cls && !classOf(a.cls)) a.cls='';
  var h='<div class="gs-filter"><select class="gs-sel" onchange="rdState().cls=this.value;renderReadsTab()"><option value="">Tất cả lớp</option>'
    +classes.map(function(c){ return '<option value="'+esc(c.id)+'"'+(a.cls===c.id?' selected':'')+'>'+esc(c.name)+' · '+esc(c.course)+'</option>'; }).join('')+'</select>';
  if(a.cls) h+='<div class="seg rd-seg"><button class="'+(a.view==='group'?'on':'')+'" onclick="rdState().view=\'group\';renderReadsTab()">Theo nhóm</button><button class="'+(a.view==='student'?'on':'')+'" onclick="rdState().view=\'student\';renderReadsTab()">Theo sinh viên</button></div>';
  h+='<div class="spacer"></div><button class="btn-primary" onclick="rdExport()">Xuất Excel</button></div>';

  if(!a.cls){
    var all=classes.map(rdClassData), G={st:0,due:0,ok:0,full:0};
    all.forEach(function(d){ G.st+=d.T.st; G.due+=d.T.due; G.ok+=d.T.ok; G.full+=d.T.full; });
    h+=rdKpis(G);
    h+='<div class="panel"><div class="panel-head"><h3>Đọc bài học theo lớp</h3></div><div class="panel-body flush" style="overflow-x:auto;"><table class="list"><thead><tr><th>Môn</th><th>Lớp</th><th class="r">Số SV</th><th class="r">Bài có tài liệu</th><th>Tỉ lệ đọc</th><th class="r">SV đọc đủ</th></tr></thead><tbody>';
    all.forEach(function(d){
      h+='<tr class="clickable" onclick="rdState().cls=\''+esc(d.c.id)+'\';renderReadsTab()"><td class="tiny">'+esc(d.c.course)+'</td><td>'+esc(d.c.name)+'</td><td class="r">'+d.T.st+'</td><td class="r">'+d.labs.length+'</td>'
        +'<td>'+(d.T.due?rdBar(rdPct(d.T.ok,d.T.due)):'<span class="muted tiny">chưa có bài đến lượt</span>')+'</td><td class="r">'+d.T.full+'/'+d.T.st+'</td></tr>';
    });
    host.innerHTML=h+'</tbody></table></div></div>';
    return;
  }
  var d=rdClassData(classOf(a.cls)), c=d.c;
  h+=rdKpis(d.T);
  if(!d.labs.length){ host.innerHTML=h+'<div class="alert info">Môn '+esc(c.course)+' chưa có bài nào được tải nội dung bài học.</div>'; return; }
  /* theo bài */
  h+='<div class="panel"><div class="panel-head"><h3>Theo bài</h3><span class="note">'+esc(c.name)+'</span></div><div class="panel-body flush" style="overflow-x:auto;"><table class="list"><thead><tr><th>Bài</th><th>Tài liệu cập nhật</th><th class="r">SV đến lượt</th><th>Đã đọc</th><th class="r">Đọc bản cũ</th></tr></thead><tbody>';
  d.labs.forEach(function(l){
    var k=String(l.no), due=0, ok=0, old=0;
    d.rows.forEach(function(r){ var x=r.cells[k]; if(x.due){ due++; if(x.k==='ok') ok++; else if(x.k==='old') old++; } });
    var it=lcContentOf(c.course,l.no);
    h+='<tr><td><b>'+esc(labTag(c.course,l.no))+'</b> <span class="tiny muted">'+esc(gsLabNameSafe(c.course,l.no))+'</span></td><td class="tiny">'+(it&&it.updatedAt?fmtDT(it.updatedAt):'—')+'</td><td class="r">'+due+'</td>'
      +'<td>'+(due?rdBar(rdPct(ok,due))+' <span class="tiny muted">'+ok+'/'+due+'</span>':'<span class="muted tiny">chưa đến lượt</span>')+'</td><td class="r">'+(old||'—')+'</td></tr>';
  });
  h+='</tbody></table></div></div>';
  var head='', legend='<div class="rd-legend"><span class="rd-c ok">✓</span> đã đọc <span class="rd-c old">cũ</span> đọc bản cũ <span class="rd-c no">✕</span> chưa đọc <span class="rd-c na">–</span> chưa đến lượt</div>';
  d.labs.forEach(function(l){ head+='<th class="c" title="'+esc(gsLabNameSafe(c.course,l.no))+'">'+esc(labCode(c.course,l.no))+'</th>'; });
  if(a.view==='student'){
    h+='<div class="panel"><div class="panel-head"><h3>Theo sinh viên</h3>'+legend+'</div><div class="panel-body flush" style="overflow-x:auto;"><table class="list rd-tbl"><thead><tr><th>Nhóm</th><th>Sinh viên</th>'+head+'<th class="r">Đã đọc</th><th>Lần đọc gần nhất</th></tr></thead><tbody>';
    d.rows.forEach(function(r){
      h+='<tr><td class="tiny">'+esc(r.g?r.g.name:'—')+'</td><td>'+esc(r.u.name)+' <span class="tiny muted">'+esc(r.u.mssv||r.u.id)+'</span></td>';
      d.labs.forEach(function(l){ var x=r.cells[String(l.no)], k=(x.k==='no'&&!x.due)?'na':x.k;
        h+='<td class="c"><span class="rd-c '+k+'" title="'+(x.at?'Đọc lúc '+esc(fmtDT(x.at)):'Chưa đọc')+'">'+RD_IC[k]+'</span></td>'; });
      h+='<td class="r">'+(r.nDue?r.nOk+'/'+r.nDue:'—')+'</td><td class="tiny">'+(r.last?fmtDT(r.last):'—')+'</td></tr>';
    });
    if(!d.rows.length) h+='<tr><td colspan="'+(d.labs.length+4)+'" class="muted tiny" style="text-align:center;padding:14px;">Lớp chưa có sinh viên.</td></tr>';
    h+='</tbody></table></div></div>';
  }else{
    var groups=sortedGroups(c.id);
    h+='<div class="panel"><div class="panel-head"><h3>Theo nhóm</h3><span class="note">số SV đã đọc / số thành viên</span></div><div class="panel-body flush" style="overflow-x:auto;"><table class="list rd-tbl"><thead><tr><th>Nhóm</th><th class="r">Thành viên</th>'+head+'<th>Tỉ lệ đọc</th></tr></thead><tbody>';
    groups.forEach(function(g){
      var rs=d.rows.filter(function(r){ return r.g&&r.g.id===g.id; }), due=0, ok=0;
      h+='<tr class="clickable" onclick="rdState().view=\'student\';renderReadsTab()"><td><b>'+esc(g.name)+'</b></td><td class="r">'+rs.length+'</td>';
      d.labs.forEach(function(l){
        var k=String(l.no), n=0, dd=rs.length&&rs[0].cells[k].due;
        rs.forEach(function(r){ if(r.cells[k].k==='ok') n++; });
        if(dd){ due+=rs.length; ok+=n; }
        var cls=!dd?'na':(n===rs.length&&rs.length?'ok':n?'old':'no');
        h+='<td class="c"><span class="rd-g '+cls+'">'+(dd||n?n+'/'+rs.length:'–')+'</span></td>';
      });
      h+='<td>'+(due?rdBar(rdPct(ok,due)):'<span class="muted tiny">chưa đến lượt</span>')+'</td></tr>';
    });
    if(!groups.length) h+='<tr><td colspan="'+(d.labs.length+3)+'" class="muted tiny" style="text-align:center;padding:14px;">Lớp chưa có nhóm.</td></tr>';
    h+='</tbody></table></div></div>';
  }
  host.innerHTML=h;
}
function gsLabNameSafe(course,lab){ return (typeof gsLabName==='function')?gsLabName(course,lab):''; }
function rdKpis(T){
  return '<div class="kpi-row acs-kpi">'
    +'<div class="kpi"><span>Sinh viên</span><b>'+T.st+'</b></div>'
    +'<div class="kpi"><span>Lượt cần đọc (đến lượt)</span><b>'+T.due+'</b></div>'
    +'<div class="kpi"><span>Đã đọc</span><b>'+T.ok+'</b><em>'+rdPct(T.ok,T.due)+'%</em></div>'
    +'<div class="kpi"><span>SV đọc đủ</span><b>'+T.full+'</b><em>'+rdPct(T.full,T.st)+'%</em></div></div>';
}
function rdExport(){
  if(typeof XLSX==='undefined'){ alert('Chưa tải được thư viện xuất Excel. Kiểm tra kết nối mạng rồi thử lại.'); return; }
  var a=rdState(), classes=(a.cls?[classOf(a.cls)]:DB.classes.slice()).filter(Boolean).sort(function(x,y){ return String(x.name).localeCompare(String(y.name),'vi',{numeric:true}); });
  var data=classes.map(rdClassData), now=new Date(), wb=XLSX.utils.book_new();
  var top=function(t){ return [['TRƯỜNG ĐẠI HỌC QUỐC TẾ MIỀN ĐÔNG — BỘ MÔN VẬT LÝ'],[t],['Thời gian xuất: '+fmtDT(now)],[]]; };
  var s1=top('THỐNG KÊ ĐỌC NỘI DUNG BÀI HỌC — THEO LỚP').concat([['Môn','Lớp','Số SV','Bài có tài liệu','Lượt cần đọc','Đã đọc','Tỉ lệ (%)','SV đọc đủ']]);
  data.forEach(function(d){ s1.push([d.c.course,d.c.name,d.T.st,d.labs.length,d.T.due,d.T.ok,rdPct(d.T.ok,d.T.due),d.T.full]); });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s1), 'Theo lớp');
  var s2=top('THEO NHÓM').concat([['Môn','Lớp','Nhóm','Thành viên','Lượt cần đọc','Đã đọc','Tỉ lệ (%)']]);
  data.forEach(function(d){ sortedGroups(d.c.id).forEach(function(g){
    var rs=d.rows.filter(function(r){ return r.g&&r.g.id===g.id; }), due=0, ok=0; rs.forEach(function(r){ due+=r.nDue; ok+=r.nOk; });
    s2.push([d.c.course,d.c.name,g.name,rs.length,due,ok,rdPct(ok,due)]); }); });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s2), 'Theo nhóm');
  var s3=top('THEO SINH VIÊN').concat([['Môn','Lớp','Nhóm','MSSV','Họ tên','Bài','Trạng thái','Thời điểm đọc']]);
  data.forEach(function(d){ d.rows.forEach(function(r){ d.labs.forEach(function(l){ var x=r.cells[String(l.no)], k=(x.k==='no'&&!x.due)?'na':x.k;
    s3.push([d.c.course,d.c.name,r.g?r.g.name:'',r.u.mssv||r.u.id,r.u.name,labTag(d.c.course,l.no),{ok:'Đã đọc',old:'Đọc bản cũ',no:'Chưa đọc',na:'Chưa đến lượt'}[k],x.at?fmtDT(x.at):'']); }); }); });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s3), 'Theo sinh viên');
  var p=function(n){return n<10?'0'+n:''+n;}, scope=a.cls?String(classOf(a.cls).name).replace(/[\\\/\?\*\[\]:\s]+/g,'_'):'TatCaLop';
  var name='ThongKe_DocBai_'+scope+'_'+now.getFullYear()+p(now.getMonth()+1)+p(now.getDate())+'.xlsx';
  XLSX.writeFile(wb, name); showToast('Đã xuất '+name,'success');
}
(function(){ var st=document.createElement('style'); st.textContent=[
  '.rd-bar{display:inline-block;width:90px;height:6px;border-radius:4px;background:var(--line-soft);vertical-align:middle;overflow:hidden;margin-right:8px;} .rd-bar i{display:block;height:100%;background:var(--accent);border-radius:4px;}',
  '.rd-p{font-size:12.5px;} .list th.r,.list td.r{text-align:right;} .list th.c,.list td.c{text-align:center;}',
  '.rd-c,.rd-g{display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:22px;padding:0 5px;border-radius:6px;font-size:12px;font-weight:600;}',
  '.rd-c.ok,.rd-g.ok{background:#e3f4ea;color:#1b6b3a;} .rd-c.old,.rd-g.old{background:#fdf1d8;color:#8a5a00;} .rd-c.no,.rd-g.no{background:#fde7e7;color:#a32d2d;} .rd-c.na,.rd-g.na{color:var(--ink-faint,#9aa0a6);}',
  '.rd-legend{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-soft);flex-wrap:wrap;} .rd-legend .rd-c{margin-left:6px;}',
  '.rd-seg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;} .rd-seg button{border:0;background:transparent;padding:7px 12px;font-size:13px;color:var(--ink-soft);} .rd-seg button.on{background:var(--accent);color:#fff;}',
  '.rd-tbl td,.rd-tbl th{white-space:nowrap;}'
].join('\n'); document.head.appendChild(st); })();
