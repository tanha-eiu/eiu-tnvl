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
  if ((S.gasVer||0) >= 23) gasPost('markLessonRead',{course:String(course), lab:String(lab)}).catch(function(){});
}
function openLabContent(course, lab){
  var it = lcContentOf(course, lab); if (!it) return;
  lcMarkRead(course, lab);
  var mod = (typeof getLabModule==='function') ? getLabModule(course, isFinite(Number(lab))?Number(lab):lab) : null;
  var title = 'Bài '+lab+(mod&&mod.title ? ' — '+mod.title : '');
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
  if (lcContentOf(course, lab) && !confirm('Bài '+lab+' ('+course+') đã có nội dung. Thay bằng file "'+file.name+'"?')) return;
  var tid = showToast('Đang tải lên "'+file.name+'"…','loading');
  var rd = new FileReader();
  rd.onload = function(){
    var b64 = String(rd.result).split(',')[1] || '';
    gasPost('uploadContent', { course:course, lab:String(lab), name:file.name, data:b64 }).then(function(res){
      if (!res || !res.ok){ updateToast(tid, res&&res.error==='forbidden'?'Chỉ giảng viên mới tải lên được.':'Tải lên thất bại'+(res&&res.error?' ('+res.error+')':'')+'.','error'); return; }
      DB.labContent = (DB.labContent||[]).filter(function(x){ return !(String(x.course)===String(course) && String(x.lab)===String(lab)); });
      DB.labContent.push(res.item);
      updateToast(tid, 'Đã tải lên nội dung Bài '+lab+'.'+(res.downloadLocked===false?' (Chưa tắt được nút tải xuống trên Drive.)':''), 'success');
      if (S.adminTab==='templates') renderTemplates();
    }).catch(function(e){ console.error(e); updateToast(tid,'Lỗi mạng khi tải lên.','error'); });
  };
  rd.onerror = function(){ updateToast(tid,'Không đọc được file.','error'); };
  rd.readAsDataURL(file);
}
function lcDelete(course, lab){
  if (!confirm('Xoá nội dung bài học Bài '+lab+' ('+course+')? Sinh viên sẽ không xem được nữa.')) return;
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
