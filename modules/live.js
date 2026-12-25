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
    if(staff && typeof opsCovers==='function' && opsCovers(x)) return;   /* v30: đã nhận qua kênh ops */
    /* GV: chỉ lớp mình thấy; SV: chỉ thay đổi do GV làm (tránh cả lớp tải lại mỗi lần một bạn điểm danh) */
    if(staff ? (mine[k] || k==='_all') : x.st) fresh=true;
  });
  if(fresh) liveQueueRefresh();
}
/* Đang nhập liệu thì chưa tải lại (tránh mất chữ đang gõ / đóng hộp thoại). */
function liveBusy(){
  if(!S.user) return true;
  if(S.lab!=null || S.gradeCtx || S.asGroup || S.subView) return true;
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

/* =====================================================================
   3. ĐĂNG NHẬP FIREBASE + KÊNH THAY ĐỔI TRỰC TIẾP CỦA GV (v30)
   - Máy chủ (Code.gs v30, đã cấu hình FB_SA) trả fbToken trong dữ liệu khởi động.
     Máy dùng token đăng nhập Firebase; rules chỉ cho người đã đăng nhập đọc/ghi,
     SV chỉ trong báo cáo nhóm mình, nhánh ops/ chỉ GV.
   - Mọi kênh realtime (báo cáo, xem bài, tiến độ, chuông báo) chờ đăng nhập xong mới mở.
   - Chưa cấu hình (fbOff) hoặc thiếu thư viện auth: chạy như cũ.
   - GV: sau khi máy chủ nhận một thay đổi trong hàng đợi đồng bộ, máy phát thay đổi đó lên
     ops/<lớp>. Các GV khác đang mở cùng lớp áp dụng ngay (~0,1 s), không phải tải lại từ máy chủ.
   ===================================================================== */
var FB_STATE='unknown', FB_Q=[], FB_UID='', FB_T0=Date.now();
function fbReady(){ return FB_STATE==='ready' || FB_STATE==='off' || FB_STATE==='failed'; }
function fbWhen(fn){ if(fbReady()) fn(); else FB_Q.push(fn); }
var FB_LATE=null;   /* progWatch: chạy sau cùng, sau khi kênh tiến độ đã mở */
function fbFlush(st){
  FB_STATE=st; var q=FB_Q; FB_Q=[];
  q.forEach(function(f){ try{ f(); }catch(e){ console.error(e); } });
  if(FB_LATE){ var l=FB_LATE; FB_LATE=null; try{ l(); }catch(e){ console.error(e); } }
  if(st==='ready') opsStart();
}
function fbAuthWith(res){
  res=res||{};
  var hasAuth = typeof firebase!=='undefined' && firebase.auth;
  if(!hasAuth || res.fbOff || (!res.fbToken && res.fbOff===undefined)){ if(!fbReady()) fbFlush('off'); else if(FB_STATE!=='ready') FB_STATE='off'; return; }
  var uid=String(S.user&&S.user.id||'').slice(0,128), au=firebase.auth();
  if(FB_STATE==='ready' && FB_UID===uid) return;
  if(FB_STATE!=='pending' && FB_STATE!=='failed') FB_STATE='pending';
  fbAuthInit().then(function(){
    if(au.currentUser && au.currentUser.uid===uid){ FB_UID=uid; if(FB_STATE!=='ready') fbFlush('ready'); return; }
    if(!res.fbToken) return;
    var go=function(){ return au.signInWithCustomToken(res.fbToken); };
    return (au.setPersistence ? au.setPersistence(firebase.auth.Auth.Persistence.SESSION).then(go) : go())
      .then(function(){ FB_UID=uid; fbFlush('ready');
        /* v31: chỉ vẽ lại khi đang ở chính màn hình Tiến độ — không kéo GV ra khỏi bài đang chấm/xem */
        if(isStaff() && S.adminTab==='progress' && !liveBusy()) try{ rerenderKeep(); }catch(e){} });
  }).catch(function(e){
    console.warn('Firebase auth', e&&e.code, e&&e.message);
    /* không đăng nhập được: vẫn mở kênh (rules còn mở thì chạy bình thường); lần nạp dữ liệu sau thử lại */
    if(FB_STATE==='pending') fbFlush('failed');
  });
}
var FB_INIT=null;
/* chờ Firebase khôi phục phiên đã lưu (F5) trước khi quyết định đăng nhập lại */
function fbAuthInit(){
  if(FB_INIT) return FB_INIT;
  FB_INIT=new Promise(function(r){
    var done=false, fin=function(){ if(!done){ done=true; r(); } };
    try{ var un=firebase.auth().onAuthStateChanged(function(){ try{ un(); }catch(e){} fin(); }); }catch(e){ fin(); }
    setTimeout(fin, 3000);
  });
  return FB_INIT;
}
/* phòng khi đăng nhập Firebase treo: sau 8 s vẫn mở kênh (rules mở thì chạy, rules khoá thì báo lỗi trong console) */
setInterval(function(){ if(FB_STATE==='pending' && Date.now()-FB_T0>8000 && (FB_Q.length||FB_LATE)){ var q=FB_Q; FB_Q=[]; q.forEach(function(f){ try{ f(); }catch(e){} }); if(FB_LATE){ var l=FB_LATE; FB_LATE=null; try{ l(); }catch(e){} } } }, 2000);
function fbSignOut(){
  opsStop(); FB_STATE='unknown'; FB_UID=''; FB_Q=[];
  try{ if(typeof firebase!=='undefined' && firebase.auth) firebase.auth().signOut(); }catch(e){}
}
/* bọc các điểm mở kênh realtime: chờ đăng nhập Firebase; đã chuyển màn hình thì bỏ */
var FB_NAV_BOUND={openReportChannel:1, openViewerChannel:1};   /* kênh gắn với 1 báo cáo: đã rời màn hình thì bỏ */
['openReportChannel','openViewerChannel','openProgressChannel','progWatch','liveStart'].forEach(function(name){
  var f=window[name]; if(typeof f!=='function') return;
  window[name]=function(){
    var a=arguments, self=this, nav=(typeof NAV_SEQ!=='undefined')?NAV_SEQ:0;
    if(fbReady()) return f.apply(self,a);
    FB_T0=Date.now();
    if(name==='progWatch'){ FB_LATE=function(){ f.apply(self,a); }; return; }
    fbWhen(function(){ if(!FB_NAV_BOUND[name] || typeof NAV_SEQ==='undefined' || NAV_SEQ===nav) f.apply(self,a); });
  };
});
(function(){ var lw=liveWatch; liveWatch=function(scope,specs){ var a=arguments; if(fbReady()) return lw.apply(this,a); fbWhen(function(){ lw.apply(null,a); }); }; })();

/* ---------- kênh ops (chỉ GV, chỉ khi đã đăng nhập Firebase) ---------- */
var OPS={refs:[], seenBy:{}, cleaned:{}};
var OPS_ACTIONS={setAttendance:1, saveGrade:1, addDeduction:1, delDeduction:1, saveSkills:1, saveAssess:1};
function opsKey(c){ return String(c).replace(/[.#$/\[\]]/g,'_'); }
function opsBroadcast(it, res){
  if(FB_STATE!=='ready' || !isStaff() || !OPS_ACTIONS[it.action]) return;
  var p=Object.assign({}, it.payload);
  if(it.action==='saveGrade' && p.dataJSON){ delete p.dataJSON; p._stale=1; }          /* nội dung báo cáo không phát (dài) */
  if(it.action==='addDeduction') p._items=(res&&res.items)||[];
  var msg={a:it.action, p:p, by:myTabId, u:S.user.id, at:firebase.database.ServerValue.TIMESTAMP};
  liveScopes(it.action, it.payload, res).forEach(function(c){
    if(c==='_all') return;
    try{ firebase.database().ref('ops/'+opsKey(c)).push(msg); }catch(e){}
  });
}
function opsStart(){
  opsStop();
  if(FB_STATE!=='ready' || !isStaff() || !DB.classes) return;
  var since=Date.now()+(S.clockSkew||0)-5000;
  DB.classes.forEach(function(c){
    var ref=firebase.database().ref('ops/'+opsKey(c.id)).orderByChild('at').startAt(since);
    var h=function(sn){ var m=sn.val(); if(m) opsApply(m); };
    ref.on('child_added', h, function(err){ console.warn('ops', err&&err.code); });
    OPS.refs.push({ref:ref, h:h});
    opsClean(c.id);
  });
}
function opsStop(){ OPS.refs.forEach(function(o){ try{ o.ref.off('child_added', o.h); }catch(e){} }); OPS.refs=[]; }
function opsApply(m){
  if(!m || m.by===myTabId || !OPS_ACTIONS[m.a]) return;
  OPS.seenBy[m.by+'|'+m.a]=Date.now();
  try{
    if(m.a==='addDeduction'){
      var items=m.p._items||[], ids={}; (DB.deductions||[]).forEach(function(d){ ids[d.id]=1; });
      DB.deductions=(DB.deductions||[]).concat(items.filter(function(d){ return !ids[d.id]; }));
    }else{
      OB_APPLY[m.a](m.p, {id:'ops'});
      if(m.a==='saveGrade' && m.p._stale){ var r=reportOf(m.p.groupId,m.p.course,Number(m.p.lab)); if(r && !(S.gradeCtx && S.gradeCtx.gid===m.p.groupId && S.gradeCtx.lab==m.p.lab)) r.data=null; }
    }
  }catch(e){ console.error(e); return; }
  if(!liveBusy() && !document.hidden){ rerenderKeep(); liveFlash(); }
  else OPS.dirty=true;
}
/* GV khác vừa đổi qua ops thì chuông _sync của chính thay đổi đó không cần tải lại toàn bộ */
function opsCovers(x){ var t=OPS.seenBy[x.by+'|'+x.a]; return t && Date.now()-t<120000; }
/* dọn ops cũ hơn 2 ngày (mỗi lớp 1 lần mỗi phiên) */
function opsClean(cid){
  if(OPS.cleaned[cid]) return; OPS.cleaned[cid]=1;
  var lim=Date.now()-2*86400000;
  try{ var pr=firebase.database().ref('ops/'+opsKey(cid)).orderByChild('at').endAt(lim).limitToFirst(200).once('value');
    if(pr && pr.then) pr.then(function(sn){
      var upd={}; sn.forEach(function(ch){ upd[ch.key]=null; });
      if(Object.keys(upd).length) return firebase.database().ref('ops/'+opsKey(cid)).update(upd);
    }).catch(function(e){ console.warn('ops clean', e&&e.code); });
  }catch(e){}
}
