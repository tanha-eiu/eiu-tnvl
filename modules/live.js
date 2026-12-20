/* =====================================================================
   CẬP NHẬT TRỰC TIẾP (v16)
   Apps Script không tự đẩy dữ liệu xuống trình duyệt, nên dùng Firebase làm
   "chuông báo":
   1) Sau mỗi thao tác ghi thành công, máy vừa ghi rung chuông của LỚP liên quan
      tại reports/_sync/<mã lớp> (hoặc _all). Các máy đang mở lớp đó nghe thấy
      thì tự tải lại dữ liệu và vẽ lại màn hình đang xem — không cần bấm Tải lại.
      Đang nhập dở (ô đang gõ, hộp thoại, báo cáo đang mở) thì chờ xong mới tải.
   2) Số liệu thô: máy SV báo số ô đã nhập lên reports/<bài>/rawLive mỗi khi gõ;
      tab Số liệu thô và hộp "Xem" của GV nghe trực tiếp.
   ===================================================================== */
var LIVE={}, LIVE_SYNC=null, LIVE_SEEN={}, LIVE_INIT={}, LIVE_Q=null, LIVE_WAIT=null;
function liveOK(){ return typeof firebase!=='undefined' && firebase.database; }

/* Nghe một nhóm đường dẫn; gọi lại với danh sách mới thì tự bỏ đường cũ. */
function liveWatch(scope, specs){
  if(!liveOK()) return;
  var cur=LIVE[scope]||{}, want={};
  specs.forEach(function(x){ want[x.path]=x.cb; });
  Object.keys(cur).forEach(function(p){ if(!want[p]){ cur[p].ref.off('value', cur[p].h); delete cur[p]; } });
  Object.keys(want).forEach(function(p){
    if(cur[p]){ cur[p].cb=want[p]; return; }
    var o={ref:firebase.database().ref(p), cb:want[p]};
    o.h=function(sn){ try{ o.cb(sn.val()); }catch(e){ console.error(e); } };
    o.ref.on('value', o.h, function(err){ console.warn('Firebase', p, err&&err.code); });
    cur[p]=o;
  });
  LIVE[scope]=cur;
}
function liveUnwatch(scope){ liveWatch(scope, []); delete LIVE[scope]; }
function liveStop(){
  Object.keys(LIVE).forEach(liveUnwatch);
  LIVE_SYNC=null; LIVE_SEEN={}; LIVE_INIT={};
  if(LIVE_Q){ clearTimeout(LIVE_Q); LIVE_Q=null; }
  if(LIVE_WAIT){ clearTimeout(LIVE_WAIT); LIVE_WAIT=null; }
}

/* ---------- 1. Chuông báo theo lớp ---------- */
var LIVE_READ={login:1,ping:1,bootstrap:1,getReport:1,makeupOptions:1,saveDraft:1,markLessonRead:1};
function liveScopes(action, p, res){
  var out=[], add=function(c){ if(c && out.indexOf(String(c))<0) out.push(String(c)); };
  if(action==='addClass') add(res&&res.id);
  add(p.classId); add(p.hostClassId);
  if(p.groupId){ var g=groupOf(p.groupId); add(g&&g.classId); }
  if(p.id && action.indexOf('Group')>=0){ var g2=groupOf(p.id); add(g2&&g2.classId); }
  if(p.id && action.indexOf('Class')>=0) add(p.id);
  if(p.studentId){ var u=(DB.users||[]).find(function(x){return x.id===p.studentId;}); add(u&&u.classId); }
  if(p.userId){ var u2=(DB.users||[]).find(function(x){return x.id===p.userId;}); add(u2&&u2.classId); }
  if(!out.length && S.user && !isStaff()) add(S.user.classId);
  if(!out.length) add('_all');
  return out;
}
function liveAfterWrite(action, p, res){
  if(LIVE_READ[action] || !liveOK() || !S.user) return;
  var stamp={at:firebase.database.ServerValue.TIMESTAMP, by:myTabId, a:action, st:isStaff()?1:0};
  liveScopes(action,p,res).forEach(function(c){
    var k=c.replace(/[.#$/\[\]]/g,'_');
    try{ firebase.database().ref('reports/_sync/'+k).set(stamp); }catch(e){}
  });
}
function liveStart(){
  if(!liveOK() || !S.user) return;
  var want=isStaff()?['reports/_sync']:['reports/_sync/'+String(S.user.classId||'_none').replace(/[.#$/\[\]]/g,'_'),'reports/_sync/_all'];
  var key=want.join('|'); if(LIVE_SYNC===key) return;
  LIVE_SYNC=key;
  liveWatch('sync', want.map(function(path){ return {path:path, cb:function(v){ liveOnSync(path, v); }}; }));
}
function liveOnSync(path, v){
  var first=!LIVE_INIT[path]; LIVE_INIT[path]=1;
  if(!v) return;
  /* nhánh gốc (GV): {lớp:{at,by}}; nhánh lớp (SV): {at,by} */
  var items = (v.at!==undefined) ? [[path, v]] : Object.keys(v).map(function(k){ return [k, v[k]]; });
  var fresh=false, staff=isStaff(), mine={};
  if(staff) (DB.classes||[]).forEach(function(c){ mine[String(c.id).replace(/[.#$/\[\]]/g,'_')]=1; });
  items.forEach(function(it){
    var k=String(it[0]).split('/').pop(), x=it[1]; if(!x || !x.at) return;
    if(first){ LIVE_SEEN[k]=x.at; return; }      /* ảnh chụp đầu tiên lúc mở: chỉ ghi nhận */
    if(LIVE_SEEN[k]!==undefined && x.at<=LIVE_SEEN[k]) return;
    LIVE_SEEN[k]=x.at;
    if(x.by===myTabId) return;
    /* GV: chỉ lớp mình thấy; SV: chỉ thay đổi do GV làm (tránh cả lớp tải lại mỗi lần một bạn điểm danh) */
    if(staff ? (mine[k] || k==='_all') : x.st) fresh=true;
  });
  if(fresh) liveQueueRefresh();
}
/* Đang nhập liệu thì chưa tải lại (tránh mất chữ đang gõ / đóng hộp thoại). */
function liveBusy(){
  if(!S.user) return true;
  if(S.lab!=null || S.gradeCtx || S.asGroup) return true;
  if(document.querySelector('#modalHost .modal-bg') || document.getElementById('rawSheet') || document.getElementById('lccView')) return true;
  var a=document.activeElement;
  if(a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable)) return true;
  if((S.sch&&S.sch.dirty) || S.skDirty) return true;
  return false;
}
function liveQueueRefresh(){
  if(LIVE_Q) return;
  /* SV giãn ngẫu nhiên 0–3 s để cả lớp không cùng gọi máy chủ một lúc */
  LIVE_Q=setTimeout(function(){ LIVE_Q=null; liveDoRefresh(); }, isStaff()?2000:(1200+Math.random()*3000));
}
function liveDoRefresh(){
  if(LIVE_WAIT){ clearTimeout(LIVE_WAIT); LIVE_WAIT=null; }
  if(liveBusy() || document.hidden){ LIVE_WAIT=setTimeout(liveDoRefresh, 4000); return; }
  var y=window.scrollY, nav=NAV_SEQ;
  loadBootstrap().then(function(){
    if(liveBusy() || nav!==NAV_SEQ){ LIVE_WAIT=setTimeout(liveDoRefresh, 4000); return; }
    if(isStaff()) goAdmin(S.adminTab||'submissions'); else goLabs();
    window.scrollTo(0,y);
    liveFlash();
  }).catch(function(){});
}
function liveFlash(){
  var b=document.getElementById('tbReload'); if(!b) return;
  b.classList.add('live-flash'); setTimeout(function(){ b.classList.remove('live-flash'); }, 1200);
}

/* ---------- 2. Số liệu thô trực tiếp ---------- */
var RAWLIVE_T=null;
function rawLivePath(gid,course,lab){ return 'reports/'+gid+'-'+course+'-'+lab+'/rawLive'; }
/* máy SV: gọi khi một ô số liệu thô đổi giá trị */
function liveRawTouched(){
  if(RAWLIVE_T || !liveOK()) return;
  RAWLIVE_T=setTimeout(function(){
    RAWLIVE_T=null;
    var g=groupOf(myGroupId()); if(!g || S.lab==null || !S.rawKeysCur) return;
    var n=S.rawKeysCur.filter(function(k){ var e=document.querySelector('#docRoot [data-f="'+k+'"]'); return e && String(e.value).trim()!==''; }).length;
    try{ firebase.database().ref(rawLivePath(g.id,g.course,S.lab)).set({n:n, at:Date.now(), by:S.user.name}); }catch(e){}
  }, 800);
}

/* nghe chung ở document: ô số liệu thô có thể được vẽ lại nên không gắn từng ô */
document.addEventListener('input', function(e){
  var t=e.target; if(t && t.classList && t.classList.contains('raw-cell') && t.closest('#docRoot')) liveRawTouched();
}, true);
(function(){
  var st=document.createElement('style');
  st.textContent='#tbReload.live-flash{box-shadow:0 0 0 3px rgba(46,125,50,.35);transition:box-shadow .3s;}';
  document.head.appendChild(st);
})();
