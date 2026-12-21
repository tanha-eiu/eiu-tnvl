/* Số phiên bản của file này. Giao diện đọc số này để biết Apps Script đã được
   dán lại và deploy chưa — nếu còn bản cũ thì báo thẳng trên màn hình thay vì
   âm thầm thiếu dữ liệu. TĂNG SỐ NÀY mỗi lần sửa Code.gs. */
var GAS_VER = 28;

/* ===================== KHỞI TẠO (chạy 1 lần) ===================== */
function initializeSheets(){
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  setupSheet(ss,'Users',  ['id','pass','name','email','role','groupId','classId','mssv']);
  setupSheet(ss,'Classes',['id','name','course','schedule','deadline']);
  setupSheet(ss,'Groups', ['id','classId','course','name','session']);
  setupSheet(ss,'Reports',['groupId','course','lab','status','dataJSON','lastEditBy','lastEditAt','submittedAt','grade','scSkills','scResults']);
  setupSheet(ss,'Assess', ['studentId','course','theory','attendance','note','updatedAt']);
  setupSheet(ss,'Sessions',['classId','no','date','start','end','kind','attend','note']);
  setupSheet(ss,'Attendance',ATT_COLS);
  setupSheet(ss,'Absences',ABS_COLS);
  setupSheet(ss,'Makeups',MK_COLS);
  setupSheet(ss,'Config',['key','value']);
  setupSheet(ss,'Skills',SKILL_COLS);
  setupSheet(ss,'LabContent',LC_COLS);
  setupSheet(ss,'Deductions',DED_COLS);
  setupSheet(ss,'LessonReads',LR_COLS);
  setupSheet(ss,'AccessLog',ACC_COLS);

  var users = ss.getSheetByName('Users');
  if (users.getLastRow() < 2) {
    users.appendRow(['gv.tanha','123','GV. Tấn Hà','','admin','','']);
  }
  /* getUi() chỉ dùng được khi có giao diện bảng tính đang mở; chạy thẳng hàm
     này từ trình soạn Apps Script sẽ báo "Cannot call SpreadsheetApp.getUi()
     from this context" và làm hàm dừng ở dòng cuối. Các sheet phía trên vẫn
     được tạo, nhưng thông báo thì không hiện. Bọc lại để chạy kiểu nào cũng
     xong, và luôn ghi kết quả vào Execution log. */
  var msg = 'Đã khởi tạo xong 11 sheet: Users, Classes, Groups, Reports, Assess, Sessions, Attendance, Absences, Makeups, Config, Skills.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { /* chạy từ trình soạn thảo: bỏ qua */ }
  return msg;
}
function setupSheet(ss, name, headers){
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) { sh.appendRow(headers); sh.setFrozenRows(1); }
}

/* ===================== ĐIỂM VÀO WEB APP ===================== */
function doGet(e){
  var p = e.parameter || {};
  return jsonOut(handle(p.action, p));
}
function doPost(e){
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return jsonOut({error:'Bad JSON'}); }
  return jsonOut(handle(body.action, body));
}
function jsonOut(obj){
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
/* =====================================================================
   v15 — CỔNG VÀO MỌI YÊU CẦU: xác thực token + khoá ghi
   1) TOKEN: đăng nhập đúng mật khẩu thì máy chủ cấp token có chữ ký (HMAC).
      Mọi yêu cầu sau phải kèm token; máy chủ lấy người dùng TỪ TOKEN, không
      tin "uid" trình duyệt gửi lên nữa → không giả danh được người khác.
   2) PHÂN QUYỀN chung: thao tác của giảng viên chỉ GV/admin gọi được; SV chỉ
      thao tác trên nhóm của chính mình.
   3) KHOÁ GHI (LockService): mọi thao tác ghi chạy lần lượt, không ghi đè nhau.
   ===================================================================== */
var PUBLIC_ACTIONS = { ping:1, login:1 };
var READ_ACTIONS   = { ping:1, login:1, bootstrap:1, getReport:1, makeupOptions:1, accessStats:1 };
var STAFF_ACTIONS  = { changePassword:1, resetPassword:1, accessStats:1, saveGrade:1, saveAssess:1, importStudents:1, addAccount:1, deleteAccount:1, addClass:1, editClass:1,
  deleteClass:1, addGroup:1, addMember:1, addMembers:1, publishGrades:1, removeMember:1, unlockReport:1, renameGroup:1,
  deleteGroup:1, saveSchedule:1, setAttendance:1, saveAttendConfig:1, saveClassAttend:1, rawConfirm:1, rawReopen:1,
  returnReport:1, saveSkills:1, saveSkillConfig:1, uploadContent:1, deleteContent:1,
  addDeduction:1, delDeduction:1, setCoTeachers:1 };
var USER_WRITE_ACTIONS = { changePassword:1, resetPassword:1, importStudents:1, addAccount:1, deleteAccount:1, addMember:1, addMembers:1, removeMember:1,
  deleteGroup:1, deleteClass:1, editClass:1, addGroup:1, renameGroup:1 };
var TOKEN_DAYS = 14;

/* v20 — PHẠM VI CỦA GIẢNG VIÊN: GV làm được mọi việc như admin nhưng chỉ trên
   lớp mình phụ trách (cùng nhóm, sinh viên, báo cáo của lớp đó). Admin không bị
   giới hạn. Mỗi thao tác chỉ ra lớp nó tác động; không thuộc lớp của GV → từ chối.
   Ngoại lệ dùng chung cả bộ môn: học liệu bài (uploadContent/deleteContent). */
function teacherScopeOK(action, p, caller){
  var clsOfGroup = function(gid){ var g = readSheet('Groups').filter(function(x){ return String(x.id)===String(gid); })[0]; return g ? g.classId : null; };
  var clsOfUser  = function(uid){ var u = usersCached().filter(function(x){ return String(x.id)===String(uid); })[0];
    if (!u) return null; if (u.role!=='student') return '__staff__'; return (u.groupId && clsOfGroup(u.groupId)) || u.classId || ''; };
  var own = function(cid){ if (cid==='') return true;               /* SV chưa có lớp: GV nào cũng xếp được */
    if (!cid || cid==='__staff__') return false; var c = classById(cid); return !!(c && canManageClass(caller, c)); };
  switch(action){
    case 'getReport': case 'saveGrade': case 'returnReport': case 'unlockReport': case 'rawConfirm': case 'rawReopen':
    case 'addMembers':
      return own(clsOfGroup(p.groupId));
    case 'renameGroup': case 'deleteGroup':
      return own(clsOfGroup(p.id));
    case 'publishGrades': case 'saveSchedule': case 'saveClassAttend': case 'saveSkills': case 'addGroup': case 'importStudents':
      return !p.classId || own(p.classId) || (action==='importStudents' && p.newClass);
    case 'addAccount':
      return p.role==='teacher' ? false : own(p.classId||'') ;
    case 'removeMember':
      return own(clsOfUser(p.userId));
    case 'deleteAccount':
      return own(clsOfUser(p.id));
    case 'saveAssess':
      var rows = parseJSONSafe(p.rows, []) || [];
      return rows.every(function(r){ return own(clsOfUser(r.studentId)); });
    case 'deleteClass':                               /* GV phụ không xoá được lớp */
      var dc = classById(p.id||p.classId); return !!(dc && String(dc.teacherId||'')===String(caller.id));
    case 'saveSkillConfig': case 'saveAttendConfig':
      return false;                                   /* cài đặt chung của bộ môn: chỉ admin */
  }
  return true;
}

/* v27: sheet có locale Việt Nam hiểu "11.05" thành 1105 (dấu chấm = hàng nghìn).
   Đặt locale en_US một lần để mọi số thập phân ghi vào sheet đúng giá trị. */
function ensureLocale(){
  try {
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty('LOCALE_OK')==='en_US') return;
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss.getSpreadsheetLocale && ss.getSpreadsheetLocale()!=='en_US') ss.setSpreadsheetLocale('en_US');
    props.setProperty('LOCALE_OK','en_US');
  } catch(e){}
}
function handle(action, p){
  p = p || {};
  ensureLocale();
  if (!PUBLIC_ACTIONS[action]){
    var sub = verifyToken(p.token);
    if (!sub) return { ok:false, error:'auth' };
    var bar = sub.lastIndexOf('|'), uid = bar>=0 ? sub.slice(0,bar) : sub, tver = bar>=0 ? sub.slice(bar+1) : '';
    p.uid = uid;                                   /* ghi đè mọi uid tự khai */
    var caller = callerOf(p);
    if (!caller){ usersCacheClear(); caller = callerOf(p); }   /* tài khoản mới thêm tay vào sheet */
    if (!caller) return { ok:false, error:'auth' };
    if (String(caller.pwVer||'')!==tver) return { ok:false, error:'auth' };   /* mật khẩu đã đổi/reset */
    if (caller.pwMust && action!=='changePassword' && action!=='bootstrap') return { ok:false, error:'mustChange' };
    if (STAFF_ACTIONS[action] && !isStaffU(caller)) return { ok:false, error:'forbidden' };
    if (caller.role==='teacher' && !teacherScopeOK(action, p, caller)) return { ok:false, error:'forbidden' };
    if (!isStaffU(caller) && p.groupId!==undefined && p.groupId!==null && p.groupId!==''
        && String(p.groupId)!==String(caller.groupId)) return { ok:false, error:'forbidden' };
  }
  if (READ_ACTIONS[action]){
    CACHE_READ = (action==='bootstrap' || action==='makeupOptions');
    try { return route(action, p); } finally { CACHE_READ = false; }
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok:false, error:'busy' };
  try {
    var res = route(action, p);
    if (USER_WRITE_ACTIONS[action]) usersCacheClear();
    bumpSheets(WRITE_SHEETS[action] || null);     /* null = mọi bảng (thao tác hiếm) */
    return res;
  } finally { lock.releaseLock(); }
}

/* ---- token có chữ ký: base64(uid) . hạn (ms) . HMAC-SHA256 ---- */
function tokenSecret(){
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('TOKEN_SECRET');
  if (!s){ s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('TOKEN_SECRET', s); }
  return s;
}
function tokenSign(body){
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, tokenSecret())).replace(/=+$/,'');
}
function makeToken(uid, pwVer){
  /* v24: kèm "phiên bản mật khẩu" của tài khoản GV — đổi/reset mật khẩu thì mọi phiên cũ hết hiệu lực */
  var sub = String(uid) + (pwVer ? '|' + pwVer : '');
  var body = Utilities.base64EncodeWebSafe(sub).replace(/=+$/,'') + '.' + (Date.now() + TOKEN_DAYS*86400000);
  return body + '.' + tokenSign(body);
}
function verifyToken(t){
  if (!t || typeof t!=='string') return null;
  var parts = t.split('.'); if (parts.length!==3) return null;
  var body = parts[0]+'.'+parts[1];
  if (tokenSign(body)!==parts[2]) return null;
  if (!(Number(parts[1]) > Date.now())) return null;
  try { return Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0] + '==='.slice((parts[0].length+3)%4))).getDataAsString(); }
  catch(e){ return null; }
}
/* Đổi khoá ký → mọi token cũ hết hiệu lực (VD khi lộ mật khẩu). Chạy tay trong trình soạn. */
function resetAllLogins(){ PropertiesService.getScriptProperties().deleteProperty('TOKEN_SECRET'); }

/* ---- danh sách người dùng: cache 5 phút để mỗi yêu cầu không phải đọc lại sheet ---- */
function usersCached(){
  var cache = CacheService.getScriptCache(), hit = cache.get('users_v15');
  if (hit){ try { return JSON.parse(hit); } catch(e){} }
  var list = readSheet('Users').map(function(u){
    return { id:u.id, name:u.name, email:u.email, role:u.role, groupId:u.groupId, classId:u.classId, mssv:u.mssv,
             pwVer: String(u.pwVer||''), pwMust: isTrue(u.pwMust) };
  });
  var js = JSON.stringify(list);
  if (js.length < 95000) cache.put('users_v15', js, 300);
  return list;
}
function usersCacheClear(){ try { CacheService.getScriptCache().remove('users_v15'); } catch(e){} }
function isTrue(v){ return v===true || String(v).toUpperCase()==='TRUE'; }

function route(action, p){
  switch(action){
    case 'ping':            return { ok:true, ver:GAS_VER, time:new Date().toISOString() };
    case 'login':            return doLogin(p.id, p.pass);
    case 'changePassword':   return doChangePassword(p);
    case 'accessStats':      return doAccessStats(p);
    case 'resetPassword':    return doResetPassword(p);
    case 'bootstrap':        return doBootstrap(p);
    case 'getReport':        return doGetReport(p.groupId, p.course, Number(p.lab));
    case 'saveDraft':        return doSaveDraft(p);
    case 'submitAll':        return doSubmitAll(p);
    case 'setDone':          return doSetDone(p);
    case 'saveGrade':        return doSaveGrade(p);
    case 'saveAssess':       return doSaveAssess(p);
    case 'importStudents':   return doImportStudents(p);
    case 'addAccount':       return doAddAccount(p);
    case 'deleteAccount':    return doDeleteAccount(p);
    case 'addClass':         return doAddClass(p);
    case 'editClass':        return doEditClass(p);
    case 'deleteClass':      return doDeleteClass(p);
    case 'addGroup':         return doAddGroup(p);
    case 'addMember':        return doAddMember(p);
    case 'addMembers':       return doAddMembers(p);
    case 'publishGrades':    return doPublishGrades(p);
    case 'removeMember':     return doRemoveMember(p.userId);
    case 'unlockReport':     return doUnlockReport(p);
    case 'renameGroup': return doRenameGroup(p);
    case 'deleteGroup': return doDeleteGroup(p.id);
    case 'saveSchedule':     return doSaveSchedule(p);
    case 'checkIn':          return doCheckIn(p);
    case 'reportAbsence':    return doReportAbsence(p);
    case 'makeupOptions':    return doMakeupOptions(p);
    case 'registerMakeup':   return doRegisterMakeup(p);
    case 'cancelMakeup':     return doCancelMakeup(p);
    case 'setAttendance':    return doSetAttendance(p);
    case 'saveAttendConfig': return doSaveAttendConfig(p);
    case 'saveClassAttend':  return doSaveClassAttend(p);
    case 'rawConfirm':       return doRawConfirm(p);
    case 'rawReopen':        return doRawReopen(p);
    case 'returnReport':     return doReturnReport(p);
    case 'resubmitReport':   return doResubmitReport(p);
    case 'saveSkills':       return doSaveSkills(p);
    case 'saveSkillConfig':  return doSaveSkillConfig(p);
    case 'uploadContent':    return doUploadContent(p);
    case 'deleteContent':    return doDeleteContent(p);
    case 'addDeduction':     return doAddDeduction(p);
    case 'markLessonRead':   return doMarkLessonRead(p);
    case 'delDeduction':     return doDelDeduction(p);
    case 'setCoTeachers':    return doSetCoTeachers(p);
    default: return { error:'Unknown action: '+action };
  }
}

/* ===================== TIỆN ÍCH ĐỌC/GHI SHEET ===================== */
/* =====================================================================
   v16 — BỘ NHỚ TẠM CHO THAO TÁC ĐỌC
   Thao tác đọc (bootstrap, makeupOptions) lấy bảng từ CacheService nếu bảng
   chưa đổi; mỗi thao tác ghi đổi "phiên bản" của đúng các bảng nó ghi, nên
   lần đọc sau tự lấy dữ liệu mới. Thao tác ghi luôn đọc thẳng từ Sheets.
   ===================================================================== */
var CACHE_READ = false;
var ALL_SHEETS = ['Users','Classes','Groups','Reports','Sessions','Attendance','Absences','Makeups','Config','Skills','LabContent','Assess','Deductions','LessonReads','AccessLog'];
var WRITE_SHEETS = {
  changePassword:['Users'], resetPassword:['Users'],
  saveDraft:['Reports'], setDone:['Reports'], submitAll:['Reports'], saveGrade:['Reports'], unlockReport:['Reports'],
  rawConfirm:['Reports'], rawReopen:['Reports'], returnReport:['Reports'], resubmitReport:['Reports'],
  checkIn:['Attendance'], setAttendance:['Attendance'], reportAbsence:['Absences'],
  registerMakeup:['Makeups','Attendance'], cancelMakeup:['Makeups','Attendance'],
  saveSkills:['Skills'], saveClassAttend:['Classes'], saveAttendConfig:['Config'], saveSkillConfig:['Config'],
  uploadContent:['LabContent','Config'], deleteContent:['LabContent'], saveAssess:['Assess'],
  addAccount:['Users'], addMember:['Users'], addMembers:['Users'], removeMember:['Users'],
  renameGroup:['Groups'], publishGrades:['Classes'],
  addDeduction:['Deductions'], delDeduction:['Deductions'], setCoTeachers:['Classes'],
  markLessonRead:['LessonReads']
};
function sheetVer(c, name){ return c.get('ver:'+name) || '0'; }
function bumpSheets(names){
  try {
    var c = CacheService.getScriptCache(), o = {}, v = String(Date.now()) + Math.random().toString(36).slice(2,6);
    (names || ALL_SHEETS).forEach(function(n){ o['ver:'+n] = v; });
    c.putAll(o, 21600);
  } catch(e){}
}
function encRows(rows){
  return rows.map(function(r){ var o = {}; Object.keys(r).forEach(function(k){ var v = r[k]; o[k] = (v instanceof Date) ? { $d: v.getTime() } : v; }); return o; });
}
function decRows(rows){
  return rows.map(function(r){ Object.keys(r).forEach(function(k){ var v = r[k]; if (v && typeof v==='object' && v.$d!==undefined) r[k] = new Date(v.$d); }); return r; });
}
function cachedRows(name, tag, build){
  if (!CACHE_READ) return build();
  var c, key;
  try {
    c = CacheService.getScriptCache(); key = 'rs:'+name+':'+tag+':'+sheetVer(c, name);
    var head = c.get(key);
    if (head){
      var n = Number(head), ks = []; for (var i=0;i<n;i++) ks.push(key+'#'+i);
      var got = c.getAll(ks), js = '';
      for (var j=0;j<n;j++){ if (got[key+'#'+j]==null){ js = null; break; } js += got[key+'#'+j]; }
      if (js) return decRows(JSON.parse(js));
    }
  } catch(e){}
  var rows = build();
  try {
    var s = JSON.stringify(encRows(rows));
    if (s.length < 900000){
      var parts = {}, m = Math.ceil(s.length/90000) || 1;
      for (var p=0;p<m;p++) parts[key+'#'+p] = s.slice(p*90000,(p+1)*90000);
      parts[key] = String(m);
      c.putAll(parts, 600);
    }
  } catch(e){}
  return rows;
}

function readSheet(name){
  return cachedRows(name, 'all', function(){ return readSheetRaw(name); });
}
function readSheetRaw(name){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  var values = sh.getDataRange().getValues();
  var headers = values[0];
  return joinBigParts(values.slice(1)
    .filter(function(r){ return r[0] !== ''; })
    .map(function(r){
      var o = {};
      headers.forEach(function(h,i){ o[h] = r[i]; });
      return o;
    }));
}

/* =====================================================================
   v15 — CHIA NHỎ DỮ LIỆU LỚN
   Mỗi ô Google Sheets chứa tối đa 50.000 ký tự. Báo cáo dài (nhiều công thức,
   đoạn văn) có thể vượt → lưu thất bại. Nay cột lớn (dataJSON, contribJSON,
   rawJSON) được chia thành nhiều ô: dataJSON, dataJSON__2, dataJSON__3…
   (cột phụ tự thêm). Phần sau có tiền tố "~" để Sheets không hiểu nhầm thành
   số hay công thức. Đọc ra thì ghép lại như cũ.
   ===================================================================== */
var BIG_COLS = { dataJSON:1, contribJSON:1, rawJSON:1 };
var BIG_CHUNK = 45000;
function bigBase(h){ var m = /^(.+)__(\d+)$/.exec(String(h)); return (m && BIG_COLS[m[1]]) ? m[1] : null; }
function joinBigParts(rows){
  rows.forEach(function(o){
    var parts = {};
    Object.keys(o).forEach(function(k){
      var b = bigBase(k); if (!b) return;
      var v = o[k]; delete o[k];
      if (v!=='' && v!=null) (parts[b] = parts[b] || []).push([Number(k.split('__')[1]), String(v).replace(/^~/,'')]);
    });
    Object.keys(parts).forEach(function(b){
      parts[b].sort(function(x,y){ return x[0]-y[0]; });
      o[b] = String(o[b]==null?'':o[b]) + parts[b].map(function(x){ return x[1]; }).join('');
    });
  });
  return rows;
}
/* Tách patch: cột lớn → phần chính + các phần phụ; xoá phần phụ thừa của lần lưu trước. */
function splitBigPatch(sheetName, patch){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  var headers = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0];
  var out = {}, need = [];
  Object.keys(patch).forEach(function(k){
    if (!BIG_COLS[k] || typeof patch[k]!=='string'){ out[k] = patch[k]; return; }
    var s = patch[k], n = Math.max(1, Math.ceil(s.length / BIG_CHUNK));
    out[k] = s.slice(0, BIG_CHUNK);
    for (var j=2; j<=n; j++){ out[k+'__'+j] = '~' + s.slice((j-1)*BIG_CHUNK, j*BIG_CHUNK); need.push(k+'__'+j); }
    headers.forEach(function(h){ var m = /^(.+)__(\d+)$/.exec(String(h)); if (m && m[1]===k && Number(m[2])>n) out[h] = ''; });
  });
  if (need.length) ensureCols(sheetName, need);
  return out;
}
/* Số thứ tự cột 'deadline' trên sheet Classes (1-indexed).
   Sheet cũ chưa có cột này thì TỰ THÊM header ở cuối — không phải sửa tay. */
function classDeadlineCol(){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes');
  var headers = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0];
  var i = headers.indexOf('deadline');
  if (i >= 0) return i+1;
  var col = sh.getLastColumn()+1;
  sh.getRange(1,col).setValue('deadline');
  return col;
}
/* Số thứ tự cột 'published' trên sheet Classes (1-indexed). Ô này giữ thời
   điểm giảng viên công bố điểm của lớp; để trống nghĩa là chưa công bố và
   sinh viên chưa thấy điểm. Sheet cũ chưa có cột thì tự thêm header. */
function classPublishCol(){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes');
  var headers = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0];
  var i = headers.indexOf('published');
  if (i >= 0) return i+1;
  var col = sh.getLastColumn()+1;
  sh.getRange(1,col).setValue('published');
  return col;
}
/* Công bố hoặc thu hồi điểm của một lớp. Dùng giờ máy chủ để mốc công bố
   không phụ thuộc đồng hồ máy giảng viên. */
function doPublishGrades(p){
  var row = findRowIndex('Classes', function(o){ return String(o.id)===String(p.classId); });
  if (row < 0) return { ok:false, error:'class-not-found' };
  var col = classPublishCol();
  var val = p.on ? new Date().toISOString() : '';
  var rg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes').getRange(row, col);
  var was = rg.getValue();
  rg.setValue(val);
  if (val && !was) mailSafe(function(){ var c = classById(p.classId); if (c) mailOnPublish(c, p); });
  return { ok:true, published: val };
}

/* Cột giữ dấu vết đóng góp đã ĐÓNG BĂNG lúc sinh viên bấm nộp.
   Trước đây dấu vết chỉ nằm trên Firebase: đọc lúc nào ra số lúc đó, mất
   Firebase là mất bằng chứng, và con số còn đổi được sau khi đã nộp. Chốt vào
   Sheet thì nó nằm luôn trong bản nộp và trong mọi bản sao lưu. Để cột riêng
   thay vì nhét vào dataJSON cho dễ đọc thẳng trên Sheet. */
function ensureContribCol(){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports');
  var headers = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0];
  var i = headers.indexOf('contribJSON');
  if (i >= 0) return i+1;
  var col = sh.getLastColumn()+1;
  sh.getRange(1,col).setValue('contribJSON');
  return col;
}

/* Bảo đảm sheet Reports có 2 cột điểm tiêu chí; hệ thống chạy từ trước chưa
   có thì tự thêm header, không phải sửa tay. */
function ensureScoreCols(){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports');
  var headers = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0];
  ['scPrep','scSkills','scResults'].forEach(function(h){
    if (headers.indexOf(h) < 0){
      var col = sh.getLastColumn()+1;
      sh.getRange(1,col).setValue(h);
      headers.push(h);
    }
  });
}
/* MSSV vốn bị lưu chung vào cột 'pass' (mật khẩu sinh viên = MSSV), nên giao
   diện không bao giờ nhận được MSSV thật — cột MSSV đang hiện nhầm mã tài
   khoản. Thêm hẳn cột 'mssv' riêng, và với các tài khoản đã tạo từ trước thì
   chép sang từ cột 'pass' (hệ thống không có chức năng đổi mật khẩu nên hai
   giá trị này vẫn trùng nhau). */
function ensureUserMssvCol(){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  var headers = sh.getRange(1,1,1,Math.max(lastCol,1)).getValues()[0];
  var cM = headers.indexOf('mssv');
  if (cM < 0){
    cM = lastCol;                       // 0-based cho cột mới
    sh.getRange(1, lastCol+1).setValue('mssv');
  }
  var cP = headers.indexOf('pass');
  if (lastRow < 2 || cP < 0) return cM+1;

  // Chép pass -> mssv cho những dòng còn trống
  var n = lastRow-1;
  var pass = sh.getRange(2, cP+1, n, 1).getValues();
  var mss  = sh.getRange(2, cM+1, n, 1).getValues();
  var changed = false;
  for (var i=0; i<n; i++){
    if ((mss[i][0]==='' || mss[i][0]==null) && pass[i][0]!=='' && pass[i][0]!=null){
      mss[i][0] = pass[i][0]; changed = true;
    }
  }
  if (changed) sh.getRange(2, cM+1, n, 1).setValues(mss);
  return cM+1;
}

/* Sheet Assess giữ 2 tiêu chí chấm theo TỪNG SINH VIÊN (chuyên cần, chuẩn bị
   lý thuyết) — khác với 2 tiêu chí chấm theo báo cáo của cả nhóm. Khoá là cặp
   (studentId, course) để một tài khoản học nhiều môn vẫn tách được điểm. */
function assessSheet(){
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Assess');
  if (!sh){
    sh = ss.insertSheet('Assess');
    sh.appendRow(['studentId','course','theory','attendance','note','updatedAt']);
    sh.setFrozenRows(1);
  }
  return sh;
}

/* Hạn nộp của 1 lớp, dạng Date — không đặt hạn thì trả null */
function classDeadlineOf(classId){
  var c = readSheet('Classes').find(function(x){ return String(x.id)===String(classId); });
  if (!c || !c.deadline) return null;
  var d = new Date(c.deadline);
  return isNaN(d.getTime()) ? null : d;
}

/* Đọc sheet nhưng BỎ QUA những cột nặng không cần tới.
   Lý do: readSheet() dùng getDataRange() nên đọc mọi cột, kể cả dataJSON chứa
   toàn bộ nội dung báo cáo (~4-8 KB mỗi dòng, chiếm ~97% dung lượng bảng).
   Trước đây mỗi lần đăng nhập và mỗi lần lưu đều kéo về cả megabyte dữ liệu
   rồi vứt đi, vừa chậm vừa đốt hạn mức chạy script hằng ngày.
   Hàm này gom các cột cần đọc thành những đoạn liền nhau rồi đọc từng đoạn,
   nên với bảng Reports chỉ tốn 2 lần đọc và bỏ hẳn cột dataJSON. */
function readSheetSkip(name, skipHeaders){
  return cachedRows(name, 'skip-'+skipHeaders.join(','), function(){ return readSheetSkipRaw(name, skipHeaders); });
}
function readSheetSkipRaw(name, skipHeaders){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var headers = sh.getRange(1,1,1,lastCol).getValues()[0];

  var want = [];
  for (var c=0; c<lastCol; c++){
    var hb = bigBase(headers[c]);
    if (skipHeaders.indexOf(headers[c]) < 0 && !(hb && skipHeaders.indexOf(hb) >= 0)) want.push(c);
  }
  if (!want.length) return [];

  var runs = [], start = want[0], prev = want[0];
  for (var i=1; i<want.length; i++){
    if (want[i] === prev+1){ prev = want[i]; continue; }
    runs.push([start, prev]); start = want[i]; prev = want[i];
  }
  runs.push([start, prev]);

  var n = lastRow - 1;
  var rows = [];
  for (var k=0; k<n; k++) rows.push({});
  runs.forEach(function(r){
    var vals = sh.getRange(2, r[0]+1, n, r[1]-r[0]+1).getValues();
    for (var i=0; i<n; i++)
      for (var j=r[0]; j<=r[1]; j++)
        rows[i][headers[j]] = vals[i][j-r[0]];
  });

  var firstHeader = headers[want[0]];
  return joinBigParts(rows.filter(function(o){ return o[firstHeader] !== ''; }));
}

function findRowIndex(name, matchFn){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  var values = sh.getDataRange().getValues();
  var headers = values[0];
  for (var i=1; i<values.length; i++){
    var o = {}; headers.forEach(function(h,j){ o[h]=values[i][j]; });
    if (matchFn(o)) return i+1; // số dòng thật trên Sheet (1-indexed)
  }
  return -1;
}
function doUnlockReport(p){
  upsertReportRow(p.groupId, p.course, Number(p.lab), { status:'draft', submittedAt:'' });
  return { ok:true };
}

/* ===================== NGƯỜI GỌI VÀ QUYỀN =====================
   Ba vai trò: admin (một tài khoản, thấy và sửa mọi lớp), teacher (chỉ lớp
   mình phụ trách), student. Mã người gọi do giao diện gửi kèm trong uid.
   LƯU Ý: hệ thống chưa có phiên đăng nhập có chữ ký, nên uid chỉ là lời khai
   của trình duyệt — các kiểm tra quyền ở đây chặn thao tác nhầm từ giao diện,
   chưa chặn được người cố tình gọi thẳng API. */
function callerOf(p, users){
  var id = p && p.uid ? String(p.uid) : '';
  if (!id) return null;
  var list = users || usersCached();
  return list.filter(function(u){ return String(u.id)===id; })[0] || null;
}
function isAdminU(u){ return !!(u && u.role==='admin'); }
function isStaffU(u){ return !!(u && (u.role==='admin' || u.role==='teacher')); }
/* Lớp cũ chưa gán GV phụ trách được coi là của admin. */
function canManageClass(u, cls){
  if (!u || !cls) return false;
  if (isAdminU(u)) return true;
  if (u.role!=='teacher') return false;
  return String(cls.teacherId||'')===String(u.id) || coTeachersOf(cls).indexOf(String(u.id))>=0;
}
function classById(id){
  return readSheet('Classes').filter(function(c){ return String(c.id)===String(id); })[0] || null;
}

/* Thêm các cột còn thiếu vào cuối sheet (sheet đang chạy không phải sửa tay),
   trả về bảng tên cột -> số thứ tự cột (1-indexed). */
function ensureCols(sheetName, names){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  names.forEach(function(n){
    if (headers.indexOf(n) < 0){
      sh.getRange(1, headers.length+1).setValue(n);
      headers.push(n);
    }
  });
  var map = {};
  headers.forEach(function(h,i){ if (h!=='') map[h] = i+1; });
  return map;
}
var CLASS_EXTRA_COLS = ['coTeachers','teacherId','labDay','labStart','labEnd','repDay','repStart','repEnd','firstDate','rotationJSON','attJSON','mailRemind'];

/* Ngày giờ lưu dạng chữ. Gõ "2026-12-23" hay "07:30" vào ô, Google Sheets tự
   đổi thành kiểu ngày/giờ rồi trả về Date — lệch múi giờ và sai định dạng. Dấu
   nháy đơn ở đầu buộc giữ nguyên chữ; khi đọc vẫn đề phòng gặp Date. */
function asText(v){ return (v===''||v==null) ? '' : "'" + String(v); }
function cellDate(v){
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v==null ? '' : String(v);
}
function cellTime(v){
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'HH:mm');
  return v==null ? '' : String(v);
}

/* ===================== TÀI KHOẢN / ĐĂNG NHẬP ===================== */
function doLogin(id, pass){
  var u = readSheet('Users').find(function(x){ return String(x.id)===String(id); });
  if (!u) return { ok:false };
  if (u.role==='student'){                          /* sinh viên: giữ như cũ (mật khẩu mặc định) */
    if (String(u.pass)!==String(pass)) return { ok:false };
    logAccess(u);
    return { ok:true, token: makeToken(u.id), user:{ id:u.id, name:u.name, email:u.email, role:u.role,
      groupId: u.groupId || null, classId: u.classId || null } };
  }
  return staffLogin(u, String(pass==null?'':pass));
}

/* ===================== MẬT KHẨU GIẢNG VIÊN (v24) =====================
   - Lưu dạng băm một chiều có muối: pwHash = "v1$<salt>$<vòng lặp>$<base64>"; cột pass để trống.
   - Tài khoản cũ còn mật khẩu chữ rõ: đăng nhập đúng lần đầu sẽ tự chuyển sang dạng băm.
   - Sai 5 lần liên tiếp: khoá 10 phút. Admin chỉ reset (cấp mật khẩu tạm), không xem được mật khẩu.
   - pwVer tăng mỗi lần đổi/reset → các phiên đăng nhập cũ hết hiệu lực.
   - v25: chỉ GV đổi được mật khẩu; mật khẩu admin cố định (giữ trong sheet, không khoá);
          admin reset GV về mật khẩu mặc định PW_RESET và GV phải đổi ở lần đăng nhập tới.   */
var PW_RESET = '12345678';
var PW_COLS = ['pwHash','pwMust','pwFails','pwLock','pwVer'];
var PW_ITER = 1000, PW_MIN = 8, PW_MAX_FAIL = 5, PW_LOCK_MIN = 10;
function b64(bytes){ return Utilities.base64Encode(bytes); }
function pwHashOf(pass, salt, iter){
  var b = Utilities.computeHmacSha256Signature(String(pass), String(salt));
  for (var i=1; i<iter; i++) b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b);
  return b64(b);
}
function pwMake(pass){
  var salt = Utilities.getUuid().replace(/-/g,'');
  return 'v1$' + salt + '$' + PW_ITER + '$' + pwHashOf(pass, salt, PW_ITER);
}
function pwCheck(stored, pass){
  var p = String(stored||'').split('$'); if (p.length!==4 || p[0]!=='v1') return false;
  var h = pwHashOf(pass, p[1], Number(p[2])||PW_ITER), a = p[3];
  if (h.length!==a.length) return false;
  var d = 0; for (var i=0;i<h.length;i++) d |= h.charCodeAt(i) ^ a.charCodeAt(i);
  return d===0;
}
function ensureUserPwCols(){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  var hdr = sh.getRange(1,1,1,Math.max(1,sh.getLastColumn())).getValues()[0].map(String);
  PW_COLS.forEach(function(c){ if (hdr.indexOf(c)<0){ hdr.push(c); sh.getRange(1,hdr.length).setValue(c); } });
  return { sh:sh, hdr:hdr };
}
/* ghi các trường của một tài khoản (theo tên cột) */
function userSet(id, vals){
  var T = ensureUserPwCols(), sh = T.sh, hdr = T.hdr, last = sh.getLastRow(); if (last<2) return false;
  var ids = sh.getRange(2,1,last-1,1).getValues();
  for (var i=0;i<ids.length;i++) if (String(ids[i][0])===String(id)){
    Object.keys(vals).forEach(function(k){ var c = hdr.indexOf(k); if (c>=0) sh.getRange(i+2, c+1).setValue(vals[k]); });
    usersCacheClear(); bumpSheets(['Users']);
    return true;
  }
  return false;
}
function staffLogin(u, pass){
  if (u.role==='admin'){                           /* admin: mật khẩu cố định, không mã hoá, không khoá */
    var okA = u.pwHash ? pwCheck(u.pwHash, pass) : (String(u.pass)!=='' && String(u.pass)===pass);
    if (!okA) return { ok:false };
    return { ok:true, token: makeToken(u.id, String(u.pwVer||'')), mustChange:false,
      user:{ id:u.id, name:u.name, email:u.email, role:u.role, groupId:null, classId:null } };
  }
  var lock = u.pwLock ? new Date(u.pwLock) : null;
  if (lock && lock > nowDate()) return { ok:false, error:'locked', until: lock.toISOString() };
  var good = u.pwHash ? pwCheck(u.pwHash, pass) : (String(u.pass)!=='' && String(u.pass)===pass);
  if (!good){
    var n = (Number(u.pwFails)||0) + 1;
    var v = { pwFails: n>=PW_MAX_FAIL ? 0 : n };
    if (n>=PW_MAX_FAIL) v.pwLock = new Date(nowDate().getTime() + PW_LOCK_MIN*60000).toISOString();
    userSet(u.id, v);
    return n>=PW_MAX_FAIL ? { ok:false, error:'locked', until:v.pwLock } : { ok:false };
  }
  var upd = {};
  if (!u.pwHash){ upd.pwHash = pwMake(pass); upd.pass = ''; }        /* chuyển tài khoản cũ sang dạng băm */
  if (Number(u.pwFails) || u.pwLock){ upd.pwFails = 0; upd.pwLock = ''; }
  if (Object.keys(upd).length) userSet(u.id, upd);
  return { ok:true, token: makeToken(u.id, String(u.pwVer||'')), mustChange: isTrue(u.pwMust),
    user:{ id:u.id, name:u.name, email:u.email, role:u.role, groupId:u.groupId||null, classId:u.classId||null } };
}
function doChangePassword(p){
  var u = readSheet('Users').find(function(x){ return String(x.id)===String(p.uid); });
  if (!u || u.role!=='teacher') return { ok:false, error:'forbidden' };   /* chỉ tài khoản giảng viên */
  var oldP = String(p.oldPass==null?'':p.oldPass), newP = String(p.newPass==null?'':p.newPass);
  var good = u.pwHash ? pwCheck(u.pwHash, oldP) : String(u.pass)===oldP;
  if (!good) return { ok:false, error:'wrong' };
  if (newP.length < PW_MIN) return { ok:false, error:'short' };
  if (newP===oldP) return { ok:false, error:'same' };
  var ver = String((Number(u.pwVer)||0) + 1);
  userSet(u.id, { pwHash: pwMake(newP), pass:'', pwMust:false, pwFails:0, pwLock:'', pwVer:ver });
  return { ok:true, token: makeToken(u.id, ver) };
}
function doResetPassword(p){
  var users = readSheet('Users'), caller = callerOf(p, users);
  if (!isAdminU(caller)) return { ok:false, error:'forbidden' };
  var t = users.find(function(x){ return String(x.id)===String(p.id); });
  if (!t || t.role!=='teacher') return { ok:false, error:'notTeacher' };
  var ver = String((Number(t.pwVer)||0) + 1);
  userSet(t.id, { pwHash: pwMake(PW_RESET), pass:'', pwMust:true, pwFails:0, pwLock:'', pwVer:ver });
  return { ok:true, temp: PW_RESET };
}
function doAddAccount(p){
  var users = readSheet('Users');
  var caller = callerOf(p, users);
  if (!isStaffU(caller)) return { ok:false, error:'forbidden' };
  /* Chỉ admin được tạo tài khoản giảng viên; tài khoản admin không tạo thêm. */
  var role = (p.role==='teacher') ? 'teacher' : 'student';
  if (role==='teacher' && !isAdminU(caller)) return { ok:false, error:'forbidden' };
  if (users.some(function(u){ return String(u.id)===String(p.id); })) return { ok:false, error:'exists' };
  ensureUserMssvCol();
  if (role==='teacher' && String(p.pass||'').length < PW_MIN) return { ok:false, error:'short' };
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users')
    .appendRow([p.id, role==='teacher' ? '' : p.pass, p.name, p.email||'', role, '', role==='student' ? (p.classId||'') : '',
                role==='student' ? (p.mssv || p.pass || '') : '']);
  if (role==='teacher') userSet(p.id, { pwHash: pwMake(p.pass), pwMust:true, pwVer:'1' });   /* GV đổi mật khẩu ở lần đăng nhập đầu */
  return { ok:true };
}
function doDeleteAccount(p){
  var users = readSheet('Users');
  var caller = callerOf(p, users);
  var target = users.filter(function(u){ return String(u.id)===String(p.id); })[0];
  if (!target) return { ok:true };
  if (target.role==='admin') return { ok:false, error:'forbidden' };
  if (target.role==='teacher' && !isAdminU(caller)) return { ok:false, error:'forbidden' };
  if (target.role==='student' && !isStaffU(caller)) return { ok:false, error:'forbidden' };
  /* GV còn phụ trách lớp thì không xoá, tránh để lớp mồ côi. */
  if (target.role==='teacher' && readSheet('Classes').some(function(c){ return String(c.teacherId)===String(target.id); }))
    return { ok:false, error:'has-classes' };
  var row = findRowIndex('Users', function(o){ return String(o.id)===String(p.id); });
  if (row>0) SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users').deleteRow(row);
  return { ok:true };
}

/* ===================== NẠP DỮ LIỆU BAN ĐẦU CHO GIAO DIỆN ===================== */
function doBootstrap(p){
  ensureUserMssvCol();
  classPublishCol();
  ensureCols('Classes', CLASS_EXTRA_COLS);
  ensureCols('Reports', REPORT_EXTRA_COLS);
  var all = readSheet('Users');
  var caller = callerOf(p, all);
  if (!caller) return { ver:GAS_VER, users:[], classes:[], groups:[], reports:[], assess:[], sessions:[],
                         attendance:[], absences:[], makeups:[], skillEvals:[] };

  /* PHẠM VI DỮ LIỆU THEO NGƯỜI GỌI
     admin   : mọi lớp.
     teacher : chỉ lớp mình phụ trách — không tải điểm, bài của lớp GV khác.
     student : chỉ lớp của mình; báo cáo và điểm cá nhân chỉ của nhóm/bản thân.
     MSSV trùng mật khẩu nên chỉ trả cho admin/GV (xem ghi chú cũ bên dưới). */
  var role = caller.role;
  var classesAll = readSheet('Classes');
  var groupsAll  = readSheet('Groups');

  var visClass = {};
  classesAll.forEach(function(c){
    if (role==='admin') visClass[c.id] = true;
    else if (role==='teacher' && canManageClass(caller, c)) visClass[c.id] = true;
  });
  if (role==='student'){
    var myG = groupsAll.filter(function(g){ return String(g.id)===String(caller.groupId); })[0];
    if (caller.classId) visClass[caller.classId] = true;
    if (myG) visClass[myG.classId] = true;
  }

  var groups = groupsAll.filter(function(g){ return visClass[g.classId]; });
  var visGroup = {}; groups.forEach(function(g){ visGroup[g.id] = true; });

  var isStaff = isStaffU(caller);
  var classTeacher = {};
  classesAll.forEach(function(c){ if (visClass[c.id] && c.teacherId) classTeacher[c.teacherId] = true; });

  var users = all.filter(function(u){
    if (role==='admin') return true;
    if (String(u.id)===String(caller.id)) return true;
    if (u.role==='student') return visClass[u.classId] || visGroup[u.groupId] || (isStaff && !u.classId && !u.groupId);   /* GV thấy SV chưa có lớp để xếp lớp */
    if (u.role==='teacher') return isStaff || !!classTeacher[u.id];   /* GV thấy danh sách GV để chọn GV phụ */
    return false;
  }).map(function(u){
    /* MSSV trùng mật khẩu: chỉ kèm cho giảng viên/quản trị. */
    var o = { id:u.id, name:u.name, email:u.email, role:u.role,
      groupId:u.groupId||null, classId:u.classId||null };
    if (isStaff) o.mssv = u.mssv || '';
    return o;
  });

  var classes = classesAll.filter(function(c){ return visClass[c.id]; }).map(function(c){
    var rot = {}, att = {};
    try { rot = c.rotationJSON ? JSON.parse(c.rotationJSON) : {}; } catch(e){ rot = {}; }
    try { att = c.attJSON ? JSON.parse(c.attJSON) : {}; } catch(e){ att = {}; }
    return { id:c.id, name:c.name, course:c.course, schedule:c.schedule,
      /* đổi Date -> chuỗi ISO cho giao diện; ô trống thì trả '' */
      deadline: c.deadline ? new Date(c.deadline).toISOString() : '',
      published: c.published ? new Date(c.published).toISOString() : '',
      teacherId: c.teacherId || '', coTeachers: coTeachersOf(c),
      labDay: c.labDay===''||c.labDay==null ? '' : Number(c.labDay),
      labStart: cellTime(c.labStart), labEnd: cellTime(c.labEnd),
      repDay: c.repDay===''||c.repDay==null ? '' : Number(c.repDay),
      repStart: cellTime(c.repStart), repEnd: cellTime(c.repEnd),
      firstDate: cellDate(c.firstDate),
      rotation: rot, att: att, mailRemind: truthyCell(c.mailRemind) };
  });

  var reports = readSheetSkip('Reports', ['dataJSON','contribJSON']).filter(function(r){
    if (role==='student') return String(r.groupId)===String(caller.groupId);
    return visGroup[r.groupId];
  }).map(function(r){
    return { groupId:r.groupId, course:r.course, lab:Number(r.lab), status:r.status,
      lastEditBy:r.lastEditBy, lastEditAt:r.lastEditAt, submittedAt:r.submittedAt,
      grade: r.grade===''? null : r.grade,
      scPrep:    (r.scPrep   ===''||r.scPrep   ===undefined) ? null : Number(r.scPrep),
      scSkills:  (r.scSkills ===''||r.scSkills ===undefined) ? null : Number(r.scSkills),
      scResults: (r.scResults===''||r.scResults===undefined) ? null : Number(r.scResults),
      rawState: r.rawState||'', rawAt: isoOrEmpty(r.rawAt), rawOpenUntil: isoOrEmpty(r.rawOpenUntil),
      rawCount: rawCountOf(r.rawJSON),
      doneAt: isoOrEmpty(r.doneAt), doneBy: r.doneBy||'',
      returnNote: r.returnNote||'', returnDeadline: isoOrEmpty(r.returnDeadline), returnedAt: isoOrEmpty(r.returnedAt),
      resubmittedAt: isoOrEmpty(r.resubmittedAt),
      prevGrade: (r.prevGrade===''||r.prevGrade==null) ? null : Number(r.prevGrade) };
  });

  var visUser = {}; users.forEach(function(u){ visUser[u.id] = true; });
  var assess = [];
  try { assess = readSheetSkip('Assess', []); } catch(e) { assess = []; }
  assess = assess.filter(function(a){
    if (role==='student') return String(a.studentId)===String(caller.id);
    return visUser[a.studentId];
  });

  var sessions = [];
  var ss = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Sessions');
  if (ss && ss.getLastRow() >= 2){
    sessions = readSheet('Sessions').filter(function(x){ return visClass[x.classId]; }).map(function(x){
      return { classId:x.classId, no:Number(x.no), date:cellDate(x.date),
        start:cellTime(x.start), end:cellTime(x.end), kind:x.kind||'',
        attend: x.attend===true || String(x.attend).toUpperCase()==='TRUE', note:x.note||'' };
    });
  }

  // Chú ý: KHÔNG trả dataJSON ở đây (dữ liệu báo cáo có thể dài) — gọi riêng getReport khi cần mở 1 báo cáo cụ thể.
  var A = attendanceForBootstrap(caller, visClass, visUser);
  return { ver:GAS_VER, users:users, classes:classes, groups:groups, reports:reports,
           assess:assess, sessions:sessions,
           attendance:A.attendance, absences:A.absences, makeups:A.makeups,
           attCfg:A.cfg, serverNow:A.now,
           skillCfg: readSkillCfg(), skillEvals: skillEvalsFor(caller, visClass, visUser),
           labContent: readLabContent(),
           deductions: deductionsFor(caller, visClass),
           lessonReads: lessonReadsFor(caller, visUser),
           pwMust: isStaffU(caller) && isTrue(caller.pwMust) };
}

/* ===================== BÁO CÁO ===================== */
function doGetReport(groupId, course, lab){
  var r = readReportRow(groupId, course, lab);
  if (!r) return { data:null };
  var data = null;
  try { data = r.dataJSON ? JSON.parse(r.dataJSON) : null; } catch(e){}
  var contrib = null;
  try { contrib = r.contribJSON ? JSON.parse(r.contribJSON) : null; } catch(e){}
  return { data:data, status:r.status, contrib:contrib, grade: r.grade===''?null:r.grade };
}
/* v16: đọc đúng 1 dòng báo cáo (dò bằng 3 cột khoá) thay vì đọc cả bảng Reports
   kèm nội dung của mọi nhóm — mở báo cáo nhanh hơn rõ khi có nhiều nhóm. */
function readReportRow(groupId, course, lab){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports');
  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (lastRow < 2) return null;
  var headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  var ci = {}; headers.forEach(function(h,i){ ci[h]=i; });
  var kmax = Math.max(ci.groupId, ci.course, ci.lab) + 1;
  var keys = sh.getRange(2,1,lastRow-1,kmax).getValues(), at = -1;
  for (var i=0; i<keys.length; i++){
    if (String(keys[i][ci.groupId])===String(groupId) && keys[i][ci.course]===course && Number(keys[i][ci.lab])===Number(lab)){ at = i; break; }
  }
  if (at < 0) return null;
  var row = sh.getRange(at+2,1,1,lastCol).getValues()[0], o = {};
  headers.forEach(function(h,j){ o[h] = row[j]; });
  return joinBigParts([o])[0];
}
function upsertReportRow(groupId, course, lab, patch){
  patch = splitBigPatch('Reports', patch);
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reports');
  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  var headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  var colIdx = {}; headers.forEach(function(h,i){ colIdx[h]=i; });

  /* Chỉ đọc mấy cột khoá (groupId, course, lab) để dò dòng, thay vì đọc cả
     bảng như trước — cột dataJSON nằm sau nên không bị kéo theo. */
  var rowIdx = -1;
  var kmax = Math.max(colIdx.groupId, colIdx.course, colIdx.lab) + 1;
  if (lastRow >= 2){
    var keys = sh.getRange(2, 1, lastRow-1, kmax).getValues();
    for (var i=0; i<keys.length; i++){
      if (keys[i][colIdx.groupId]===groupId && keys[i][colIdx.course]===course
          && Number(keys[i][colIdx.lab])===Number(lab)){ rowIdx = i+2; break; }
    }
  }
  if (rowIdx === -1){
    var newRow = headers.map(function(){ return ''; });
    newRow[colIdx.groupId]=groupId; newRow[colIdx.course]=course; newRow[colIdx.lab]=lab; newRow[colIdx.status]='empty';
    sh.appendRow(newRow);
    rowIdx = sh.getLastRow();
  }
  Object.keys(patch).forEach(function(k){
    if (colIdx[k]===undefined) return;
    sh.getRange(rowIdx, colIdx[k]+1).setValue(patch[k]);
  });
}
function doSaveDraft(p){
  ensureCols('Reports', REPORT_EXTRA_COLS);
  var cur = readSheetSkip('Reports', ['dataJSON']).find(function(r){
    return r.groupId===p.groupId && r.course===p.course && Number(r.lab)===Number(p.lab);
  });
  var nowD = nowDate();
  /* Bài đã nộp, đã chấm, đã nộp lại, hoặc bị trả về mà quá hạn: không cho sửa. */
  if (cur && reportLockedServer(cur, nowD)) return { ok:false, error:'locked' };
  /* v14: bài đã đánh dấu "Hoàn thành" thì SV phải bấm "Sửa" trước; GV vẫn sửa được */
  if (cur && cur.status==='done' && !isStaffU(callerOf(p))) return { ok:false, error:'done' };
  var status = (cur && cur.status && cur.status!=='empty') ? cur.status : 'draft';
  var now = nowD.toISOString();
  var patch = { status:status, dataJSON:p.dataJSON, lastEditBy:p.editorId, lastEditAt:now };
  var rawLocked = false;

  /* SỐ LIỆU THÔ: giao diện gửi kèm danh sách ô số liệu thô của bài (rawKeys).
     Còn được nhập (trong giờ buổi TN, hoặc GV mở lại) thì lưu bản sao vào
     rawJSON. Hết được nhập thì ghi đè các ô đó bằng bản sao — dù trình duyệt
     gửi lên giá trị nào, số liệu thô cũng không đổi được. */
  var keys = parseJSONSafe(p.rawKeys, null);
  if (keys && keys.length){
    var data = parseJSONSafe(p.dataJSON, null);
    if (data){
      data.fields = data.fields || {};
      var saved = parseJSONSafe(cur && cur.rawJSON, {}) || {};
      var win = tnWindowOf(p.groupId, Number(p.lab), nowD);
      if (rawEditableServer(cur, win, nowD)){
        keys.forEach(function(k){ saved[k] = data.fields[k]==null ? '' : String(data.fields[k]); });
        patch.rawJSON = JSON.stringify(saved);
      } else {
        rawLocked = true;
        keys.forEach(function(k){ data.fields[k] = (k in saved) ? saved[k] : ''; });
        patch.dataJSON = JSON.stringify(data);
      }
    }
  }
  upsertReportRow(p.groupId, p.course, Number(p.lab), patch);
  return { ok:true, lastEditAt:now, rawLocked:rawLocked };
}
function doSubmitAll(p){
  var groupId = p.groupId, course = p.course;

  /* ---- CHẶN NỘP QUÁ HẠN (phải nằm ở máy chủ) ----
     Giao diện đã khoá nút nộp khi quá hạn, nhưng đó chỉ là lớp nhắc nhở: ai
     rành kỹ thuật vẫn gọi thẳng API được. Chốt chặn thật là ở đây. */
  var grp = readSheet('Groups').find(function(g){ return String(g.id)===String(groupId); });
  if (!grp) return { ok:false, error:'group-not-found' };
  var dl = classDeadlineOf(grp.classId);
  if (dl && new Date() > dl) return { ok:false, error:'past-deadline' };

  /* ---- Đánh dấu ĐÚNG các bài của môn đó ----
     SỬA LỖI: bản cũ cố định lab = 1..5, nên với PHYS102 (bài 6-10) và PHYS103
     (bài 9-13) nó đánh dấu nhầm sang 5 bài không tồn tại, còn 5 bài thật thì
     vẫn ở trạng thái chưa nộp sau khi tải lại trang. Nay lấy đúng danh sách
     bài do giao diện gửi lên (p.labs), chỉ khi thiếu mới rơi về 1..5. */
  var labs = [];
  if (p.labs){
    try { labs = (typeof p.labs === 'string') ? JSON.parse(p.labs) : p.labs; } catch(e){ labs = []; }
  }
  if (!labs || !labs.length) labs = [1,2,3,4,5];

  /* Dấu vết đóng góp do giao diện đọc từ Firebase ngay trước khi nộp, gửi kèm
     theo đây để chốt cùng một lượt — không tốn thêm lần chạy script nào. */
  var contribs = {};
  if (p.contribs){
    try { contribs = (typeof p.contribs === 'string') ? JSON.parse(p.contribs) : p.contribs; }
    catch(e){ contribs = {}; }
  }
  if (contribs && Object.keys(contribs).length) ensureContribCol();

  var now = new Date().toISOString(); // giờ máy chủ Google — không phụ thuộc máy sinh viên
  labs.forEach(function(lab){
    var patch = { status:'submitted', submittedAt:now };
    var c = contribs[String(lab)];
    if (c) patch.contribJSON = JSON.stringify(c);
    upsertReportRow(groupId, course, Number(lab), patch);
  });
  return { ok:true, submittedAt:now };
}
function doSaveGrade(p){
  ensureScoreCols();
  var patch = { grade:p.grade, status:'graded' };
  if (p.scPrep    !== undefined) patch.scPrep    = (p.scPrep    === '' ? '' : Number(p.scPrep));
  /* Điểm 2 tiêu chí chấm theo báo cáo. Để rỗng nghĩa là chưa chấm tiêu chí đó,
     khác với 0 điểm — nên không ép về 0. */
  if (p.scSkills  !== undefined) patch.scSkills  = (p.scSkills  === '' ? '' : Number(p.scSkills));
  if (p.scResults !== undefined) patch.scResults = (p.scResults === '' ? '' : Number(p.scResults));
  if (p.dataJSON) patch.dataJSON = p.dataJSON; // gồm cả nhận xét GV đã nhúng vào info-gvnote
  upsertReportRow(p.groupId, p.course, Number(p.lab), patch);
  return { ok:true };
}

/* Lưu điểm cá nhân (chuyên cần + chuẩn bị lý thuyết) cho nhiều sinh viên một
   lượt — giảng viên chấm cả lớp trong một màn hình rồi bấm lưu một lần, nên
   gộp thành 1 lời gọi thay vì mỗi em một lời gọi. */
function doSaveAssess(p){
  var sh = assessSheet();
  var rows = p.rows;
  if (typeof rows === 'string'){ try { rows = JSON.parse(rows); } catch(e){ rows = []; } }
  if (!rows || !rows.length) return { ok:true, saved:0 };

  var lastRow = sh.getLastRow();
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  var cId=headers.indexOf('studentId'), cCo=headers.indexOf('course');
  var existing = lastRow >= 2 ? sh.getRange(2,1,lastRow-1,headers.length).getValues() : [];

  var now = new Date().toISOString(), saved = 0;
  rows.forEach(function(r){
    var idx = -1;
    for (var i=0; i<existing.length; i++){
      if (String(existing[i][cId])===String(r.studentId) && String(existing[i][cCo])===String(r.course)){ idx=i; break; }
    }
    var vals = [r.studentId, r.course,
                (r.theory===''||r.theory==null) ? '' : Number(r.theory),
                (r.attendance===''||r.attendance==null) ? '' : Number(r.attendance),
                r.note || '', now];
    if (idx >= 0){
      sh.getRange(idx+2, 1, 1, vals.length).setValues([vals]);
      existing[idx] = vals;
    } else {
      sh.appendRow(vals);
      existing.push(vals);
    }
    saved++;
  });
  return { ok:true, saved:saved };
}

/* ===================== IMPORT SINH VIÊN ===================== */
function doImportStudents(p){
  ensureUserMssvCol();
  var caller = callerOf(p);
  if (!isStaffU(caller)) return { ok:false, error:'forbidden' };
  var classId = p.classId;
  if (classId){
    if (!canManageClass(caller, classById(classId))) return { ok:false, error:'forbidden' };
  } else if (p.newClass){
    var nc = p.newClass; nc.uid = p.uid;          /* lớp mới thuộc về người nhập */
    var made = doAddClass(nc);
    if (!made.ok) return made;
    classId = made.id;
  }
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  var existing = readSheet('Users').map(function(u){ return u.id; });
  var created = 0;
  (p.rows || []).forEach(function(r){
    if (existing.indexOf(r.uid) >= 0) return;
    sh.appendRow([r.uid, r.mssv, r.name, r.email||'', 'student', '', classId, r.mssv]);
    existing.push(r.uid); created++;
  });
  return { ok:true, created:created, classId:classId };
}

/* ===================== LỚP ===================== */
/* Ghi các trường mở rộng của lớp (GV phụ trách, 2 khung giờ cố định). Trường
   nào không gửi lên thì giữ nguyên. */
function writeClassExtras(sh, row, p, cols){
  var put = function(name, val){ if (val!==undefined) sh.getRange(row, cols[name]).setValue(val); };
  put('teacherId', p.teacherId);
  put('labDay',   p.labDay===undefined ? undefined : (p.labDay===''?'':Number(p.labDay)));
  put('labStart', p.labStart===undefined ? undefined : asText(p.labStart));
  put('labEnd',   p.labEnd===undefined ? undefined : asText(p.labEnd));
  put('repDay',   p.repDay===undefined ? undefined : (p.repDay===''?'':Number(p.repDay)));
  put('repStart', p.repStart===undefined ? undefined : asText(p.repStart));
  put('repEnd',   p.repEnd===undefined ? undefined : asText(p.repEnd));
  if (cols.mailRemind) put('mailRemind', p.mailRemind===undefined ? undefined : (p.mailRemind ? 'TRUE' : ''));
}
function doAddClass(p){
  var caller = callerOf(p);
  if (!isStaffU(caller)) return { ok:false, error:'forbidden' };
  /* GV tạo lớp thì lớp luôn thuộc về chính GV đó; admin được chọn GV. */
  p.teacherId = isAdminU(caller) ? (p.teacherId || caller.id) : caller.id;
  var cols = ensureCols('Classes', CLASS_EXTRA_COLS);
  var id = 'C' + Utilities.getUuid().slice(0,8);
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes');
  sh.appendRow([id, p.name, p.course, p.schedule || '—']);
  var row = sh.getLastRow();
  var cDl = classDeadlineCol();
  sh.getRange(row, cDl).setValue(p.deadline ? new Date(p.deadline) : '');
  writeClassExtras(sh, row, p, cols);
  mailSafe(function(){ mailScheduleClass(id, p); });
  return { ok:true, id:id };
}
function doEditClass(p){
  var caller = callerOf(p);
  var cls = classById(p.id);
  if (!cls) return { ok:false };
  if (!canManageClass(caller, cls)) return { ok:false, error:'forbidden' };
  if (!isAdminU(caller)) delete p.teacherId;     /* chỉ admin đổi được GV phụ trách */
  var cols = ensureCols('Classes', CLASS_EXTRA_COLS);
  var row = findRowIndex('Classes', function(o){ return o.id===p.id; });
  if (row < 0) return { ok:false };
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes');
  sh.getRange(row,2,1,3).setValues([[p.name, p.course, p.schedule || '—']]);
  var cDl = classDeadlineCol();
  sh.getRange(row, cDl).setValue(p.deadline ? new Date(p.deadline) : '');
  writeClassExtras(sh, row, p, cols);
  mailSafe(function(){ mailScheduleClass(p.id, p); });
  var gsh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Groups');
  var gv = gsh.getDataRange().getValues();
  for (var i=1; i<gv.length; i++){
    if (gv[i][1] === p.id){ gsh.getRange(i+1,3).setValue(p.course); gsh.getRange(i+1,5).setValue(p.schedule||'—'); }
  }
  return { ok:true };
}
function doDeleteClass(p){
  var id = p.id;
  if (!canManageClass(callerOf(p), classById(id))) return { ok:false, error:'forbidden' };
  if (readSheet('Groups').some(function(g){ return g.classId===id; })) return { ok:false, error:'has-groups' };
  var row = findRowIndex('Classes', function(o){ return o.id===id; });
  if (row>0) SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes').deleteRow(row);
  return { ok:true };
}

/* ===================== NHÓM ===================== */
var MAX_GROUPS_PER_CLASS = 5;
function doAddGroup(p){
  var cls = readSheet('Classes').find(function(c){ return c.id===p.classId; });
  if (!cls) return { ok:false };
  /* Phòng có 5 bài, mỗi nhóm làm 1 bài mỗi cặp buổi nên một lớp tối đa 5 nhóm. */
  if (readSheet('Groups').filter(function(g){ return g.classId===p.classId; }).length >= MAX_GROUPS_PER_CLASS)
    return { ok:false, error:'max-groups' };
  var id = 'G' + Utilities.getUuid().slice(0,8);
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Groups')
    .appendRow([id, p.classId, cls.course, p.name, cls.schedule]);
  return { ok:true, id:id };
}
/* v19: xếp SV vào nhóm (lớp lấy theo nhóm), hoặc chỉ xếp lớp (groupId rỗng + classId). */
function doAddMember(p){
  var caller = callerOf(p);
  var row = findRowIndex('Users', function(o){ return o.id===p.userId; });
  if (row < 0) return { ok:false };
  var g = p.groupId ? readSheet('Groups').filter(function(x){ return String(x.id)===String(p.groupId); })[0] : null;
  var cid = g ? g.classId : (p.classId||'');
  if (p.groupId && !g) return { ok:false, error:'no-group' };
  if (cid){ var cls = classById(cid); if (!cls || !canManageClass(caller, cls)) return { ok:false, error:'forbidden' }; }
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  sh.getRange(row,6).setValue(g ? g.id : '');
  if (cid) sh.getRange(row,7).setValue(cid);
  return { ok:true, classId:cid, groupId:g?g.id:'' };
}
// Thêm 2 hàm này, đặt cạnh doAddGroup/doAddMember trong Code.gs:
function doRenameGroup(p){
  var row = findRowIndex('Groups', function(o){ return o.id===p.id; });
  if (row < 0) return { ok:false };
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Groups').getRange(row,4).setValue(p.name);
  return { ok:true };
}
function doDeleteGroup(id){
  if (readSheet('Users').some(function(u){ return u.groupId===id; })) return { ok:false, error:'has-members' };
  if (readSheetSkip('Reports', ['dataJSON']).some(function(r){ return r.groupId===id; })) return { ok:false, error:'has-reports' };
  var row = findRowIndex('Groups', function(o){ return o.id===id; });
  if (row>0) SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Groups').deleteRow(row);
  return { ok:true };
}
/* Gán nhiều sinh viên vào cùng một nhóm trong MỘT lần chạy.
   Gọi doAddMember() lặp lại thì mỗi sinh viên tốn một lần đọc toàn bảng Users
   cộng một lần ghi; xếp nhóm đầu kỳ cho 4 lớp sẽ ngốn hạn mức chạy script.
   Hàm này đọc một lần, sửa trong bộ nhớ, ghi một lần, bất kể bao nhiêu em. */
function doAddMembers(p){
  var ids = p.userIds;
  if (typeof ids === 'string'){ try { ids = JSON.parse(ids); } catch(e){ ids = []; } }
  if (!ids || !ids.length) return { ok:true, moved:0 };

  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return { ok:false, error:'no-users' };
  var headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  var cId = headers.indexOf('id'), cG = headers.indexOf('groupId'), cC = headers.indexOf('classId');
  if (cId < 0 || cG < 0) return { ok:false, error:'bad-sheet' };
  var grp = readSheet('Groups').filter(function(x){ return String(x.id)===String(p.groupId); })[0];

  var n = lastRow - 1;
  var idCol = sh.getRange(2, cId+1, n, 1).getValues();
  var gCol  = sh.getRange(2, cG+1,  n, 1).getValues();
  var cCol  = cC>=0 ? sh.getRange(2, cC+1, n, 1).getValues() : null;

  var want = {};
  ids.forEach(function(x){ want[String(x)] = true; });

  var moved = 0;
  for (var i=0; i<n; i++){
    if (want[String(idCol[i][0])] && gCol[i][0] !== p.groupId){
      gCol[i][0] = p.groupId; moved++;
      if (cCol && grp && !cCol[i][0]) cCol[i][0] = grp.classId;   /* SV chưa có lớp: nhận lớp của nhóm */
    }
  }
  if (moved){ sh.getRange(2, cG+1, n, 1).setValues(gCol); if (cCol) sh.getRange(2, cC+1, n, 1).setValues(cCol); }
  return { ok:true, moved:moved };
}

/* ===================== LỊCH BUỔI HỌC & LỘ TRÌNH =====================
   Sheet Sessions: mỗi dòng một buổi của một lớp (buổi 3–15; buổi 1–2 là lý
   thuyết, hệ thống không theo dõi). Bảng xoay vòng lưu gọn trong ô rotationJSON
   của sheet Classes: { "<số buổi làm TN>": { "<mã nhóm>": <số bài> } }. */
var SESSION_COLS = ['classId','no','date','start','end','kind','attend','note'];
function sessionsSheet(){
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Sessions');
  if (!sh){
    sh = ss.insertSheet('Sessions');
    sh.appendRow(SESSION_COLS);
    sh.setFrozenRows(1);
  }
  return sh;
}
function doSaveSchedule(p){
  var caller = callerOf(p);
  var cls = classById(p.classId);
  if (!cls) return { ok:false, error:'class-not-found' };
  if (!canManageClass(caller, cls)) return { ok:false, error:'forbidden' };

  var list = p.sessions;
  if (typeof list === 'string'){ try { list = JSON.parse(list); } catch(e){ list = null; } }
  if (!list || !list.length) return { ok:false, error:'no-sessions' };
  var rot = p.rotation;
  if (typeof rot !== 'string') rot = JSON.stringify(rot || {});
  /* v13: không cho xoá buổi đã có dữ liệu (điểm danh, báo vắng, học bù, kỹ năng) */
  var newNos = {}; list.forEach(function(x){ newNos[Number(x.no)] = 1; });
  var removed = classSessions(p.classId).map(function(x){ return x.no; }).filter(function(n){ return !newNos[n]; });
  if (removed.length){
    var used = {}, cid = String(p.classId);
    var mark = function(rows, cf, nf){ rows.forEach(function(r){ if (String(r[cf])===cid && removed.indexOf(Number(r[nf]))>=0) used[Number(r[nf])]=1; }); };
    mark(readRows('Attendance', ATT_COLS), 'classId', 'no');
    mark(readRows('Attendance', ATT_COLS), 'hostClassId', 'hostNo');
    mark(readRows('Absences', ABS_COLS), 'classId', 'no');
    mark(readRows('Makeups', MK_COLS), 'classId', 'missedNo');
    mark(readRows('Makeups', MK_COLS), 'hostClassId', 'hostNo');
    mark(readRows('Skills', SKILL_COLS), 'classId', 'no');
    var bad = Object.keys(used);
    if (bad.length) return { ok:false, error:'has-data', nos:bad.map(Number) };
  }

  /* Thay toàn bộ buổi của lớp này, giữ nguyên buổi của lớp khác. Đọc một lần,
     ghi một lần. Các ô ngày giờ của lớp khác cũng phải ghi lại dạng chữ. */
  var sh = sessionsSheet();
  var nc = SESSION_COLS.length, last = sh.getLastRow();
  var keep = [];
  if (last >= 2){
    keep = sh.getRange(2,1,last-1,nc).getValues()
      .filter(function(r){ return r[0]!=='' && String(r[0])!==String(p.classId); })
      .map(function(r){ return [r[0], r[1], asText(cellDate(r[2])), asText(cellTime(r[3])), asText(cellTime(r[4])), r[5], r[6], r[7]]; });
  }
  var mine = list.map(function(x){
    return [p.classId, Number(x.no), asText(x.date||''), asText(x.start||''), asText(x.end||''),
            x.kind||'', x.attend ? true : false, x.note||''];
  });
  var rows = keep.concat(mine);
  if (last >= 2) sh.getRange(2,1,last-1,nc).clearContent();
  if (rows.length) sh.getRange(2,1,rows.length,nc).setValues(rows);

  var cols = ensureCols('Classes', CLASS_EXTRA_COLS);
  var row = findRowIndex('Classes', function(o){ return String(o.id)===String(p.classId); });
  var csh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes');
  csh.getRange(row, cols.firstDate).setValue(asText(p.firstDate||''));
  csh.getRange(row, cols.rotationJSON).setValue(rot);
  return { ok:true, saved:mine.length };
}

function doRemoveMember(userId){
  var row = findRowIndex('Users', function(o){ return o.id===userId; });
  if (row < 0) return { ok:false };
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users').getRange(row,6).setValue('');
  return { ok:true };
}

/* =====================================================================
   ĐIỂM DANH (v8)
   ---------------------------------------------------------------------
   • Điểm danh mở đúng giờ bắt đầu, khoá lúc tan buổi. Giờ lấy theo MÁY CHỦ
     (múi giờ của dự án Apps Script), không tin giờ trên điện thoại.
   • Phải ở trong bán kính quanh phòng thí nghiệm (admin lưu toạ độ phòng).
   • 4 mức: 0 đúng giờ (≤10'), 1 trễ 10–20', 2 trễ 20–30', 3 trễ >30'.
   • Vắng không lưu dòng nào: buổi đã qua mà không có dòng điểm danh = vắng.
   • Báo vắng có phép: chỉ ghi lý do, buổi đó VẪN tính vắng.
   • Học bù: SV chọn buổi mình vắng + một buổi của lớp khác cùng môn; điểm danh
     ở buổi đó thì ghi vào đúng buổi vắng (type 'makeup'), không còn tính vắng.
   ===================================================================== */
var ATT_COLS = ['studentId','classId','no','date','time','lateMin','level','type','hostClassId','hostNo','lat','lng','acc','dist','by','at'];
var ABS_COLS = ['studentId','classId','no','reason','at'];
var MK_COLS  = ['id','studentId','classId','missedNo','hostClassId','hostNo','at'];
var ATT_DEFAULTS = { roomLat:'', roomLng:'', radius:100, onTimeMin:5,
  absenceMessage:'Hệ thống đã ghi nhận báo vắng của bạn. Lưu ý: buổi vắng có phép vẫn được tính là buổi vắng. Bạn có thể đăng ký học bù ở một lớp khác cùng môn để không bị tính vắng.' };

function sheetWith(name, cols){
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh){ sh = ss.insertSheet(name); sh.appendRow(cols); sh.setFrozenRows(1); }
  return sh;
}
function readRows(name, cols){
  var sh = sheetWith(name, cols);
  if (sh.getLastRow() < 2) return [];
  return readSheet(name);
}
/* Dùng được trong kiểm thử: __NOW__ giả giờ máy chủ. */
function nowDate(){ return (typeof __NOW__ !== 'undefined' && __NOW__) ? new Date(__NOW__) : new Date(); }
function tzFmt(d, f){ return Utilities.formatDate(d, Session.getScriptTimeZone(), f); }
function minOf(hhmm){ var m=/^(\d{1,2}):(\d{2})/.exec(String(hhmm||'')); return m ? Number(m[1])*60+Number(m[2]) : NaN; }
function distM(a1,o1,a2,o2){
  var R=6371000, r=Math.PI/180, dA=(a2-a1)*r, dO=(o2-o1)*r;
  var x=Math.sin(dA/2)*Math.sin(dA/2)+Math.cos(a1*r)*Math.cos(a2*r)*Math.sin(dO/2)*Math.sin(dO/2);
  return 2*R*Math.asin(Math.sqrt(x));
}
/* v22 — mốc theo đề cương, dùng chung cả bộ môn:
   ≤10' đúng giờ · 10–20' trễ 1 · 20–30' trễ 2 · >30' trễ 3. Vắng (kể cả có phép) = 0. */
function lateLevel(lateMin){
  if (lateMin <= 10) return 0;
  if (lateMin <= 20) return 1;
  if (lateMin <= 30) return 2;
  return 3;
}
function readCfg(){
  var cfg = JSON.parse(JSON.stringify(ATT_DEFAULTS));
  readRows('Config',['key','value']).forEach(function(r){
    if (r.key in cfg && r.value!=='' && r.value!=null) cfg[r.key] = (typeof ATT_DEFAULTS[r.key]==='number') ? Number(r.value) : r.value;
  });
  if (cfg.roomLat!=='') cfg.roomLat = Number(cfg.roomLat);
  if (cfg.roomLng!=='') cfg.roomLng = Number(cfg.roomLng);
  return cfg;
}
function classSessions(classId){
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Sessions');
  if (!sh || sh.getLastRow() < 2) return [];
  return readSheet('Sessions').filter(function(x){ return String(x.classId)===String(classId); }).map(function(x){
    return { classId:x.classId, no:Number(x.no), date:cellDate(x.date), start:cellTime(x.start), end:cellTime(x.end),
             kind:x.kind||'', attend: x.attend===true || String(x.attend).toUpperCase()==='TRUE' };
  });
}
function sessionOpenNow(s, today, nowMin){
  return s.attend && s.date===today && nowMin >= minOf(s.start) && nowMin < minOf(s.end);
}

function attendanceForBootstrap(caller, visClass, visUser){
  var role = caller.role, now = nowDate();
  var cfg = readCfg();
  var pub = { radius:cfg.radius, onTimeMin:cfg.onTimeMin, absenceMessage:cfg.absenceMessage,
              roomSet: cfg.roomLat!=='' && cfg.roomLng!=='' };
  if (isAdminU(caller)){ pub.roomLat = cfg.roomLat; pub.roomLng = cfg.roomLng; }
  var mine = function(r){
    if (role==='student') return String(r.studentId)===String(caller.id);
    return visUser[r.studentId] || visClass[r.classId] || (r.hostClassId && visClass[r.hostClassId]);
  };
  var att = readRows('Attendance', ATT_COLS).filter(mine).map(function(r){
    return { studentId:r.studentId, classId:r.classId, no:Number(r.no), date:cellDate(r.date), time:cellTime(r.time),
      lateMin:Number(r.lateMin), level:Number(r.level), type:r.type, hostClassId:r.hostClassId||'', hostNo:r.hostNo===''?'':Number(r.hostNo),
      dist: r.dist===''?'':Number(r.dist), by:r.by||'' };
  });
  var abs = readRows('Absences', ABS_COLS).filter(mine).map(function(r){
    return { studentId:r.studentId, classId:r.classId, no:Number(r.no), reason:r.reason, at:r.at };
  });
  var users = null, classes = null;
  var mk = readRows('Makeups', MK_COLS).filter(mine).map(function(r){
    if (!users){ users = readSheet('Users'); classes = readSheet('Classes'); }
    var u = users.filter(function(x){ return String(x.id)===String(r.studentId); })[0];
    var hc = classes.filter(function(x){ return String(x.id)===String(r.hostClassId); })[0];
    var oc = classes.filter(function(x){ return String(x.id)===String(r.classId); })[0];
    var hs = classSessions(r.hostClassId).filter(function(x){ return x.no===Number(r.hostNo); })[0] || {};
    var ms = classSessions(r.classId).filter(function(x){ return x.no===Number(r.missedNo); })[0] || {};
    var ht = hc ? users.filter(function(x){ return String(x.id)===String(hc.teacherId||''); })[0] : null;
    return { id:r.id, studentId:r.studentId, studentName:u?u.name:r.studentId, classId:r.classId, className:oc?oc.name:'',
      missedNo:Number(r.missedNo), hostClassId:r.hostClassId, hostClassName:hc?hc.name:'', hostNo:Number(r.hostNo),
      hostDate:hs.date||'', hostStart:hs.start||'', hostEnd:hs.end||'',
      hostTeacherName: ht ? ht.name : '', missedDate: ms.date||'',
      studentMssv: (isStaffU(caller) && u) ? (u.mssv||'') : '' };
  });
  return { attendance:att, absences:abs, makeups:mk, cfg:pub,
           now:{ iso:now.toISOString(), date:tzFmt(now,'yyyy-MM-dd'), time:tzFmt(now,'HH:mm') } };
}

function doCheckIn(p){
  var caller = callerOf(p);
  if (!caller || caller.role!=='student') return { ok:false, error:'forbidden' };
  var cfg = readCfg();
  if (cfg.roomLat==='' || cfg.roomLng==='') return { ok:false, error:'room-not-set' };
  var lat=Number(p.lat), lng=Number(p.lng);
  if (!isFinite(lat) || !isFinite(lng) || p.lat==='' || p.lng==='') return { ok:false, error:'no-gps' };

  var now = nowDate(), today = tzFmt(now,'yyyy-MM-dd'), hm = tzFmt(now,'HH:mm'), nowMin = minOf(hm);
  var target = null;   // buổi được ghi nhận (của lớp SV)
  var host = null;     // buổi thực sự có mặt
  var type = 'normal';
  var own = classSessions(caller.classId).filter(function(s){ return sessionOpenNow(s, today, nowMin); })[0];
  if (own){ target = own; host = own; }
  else {
    var regs = readRows('Makeups', MK_COLS).filter(function(r){ return String(r.studentId)===String(caller.id); });
    for (var i=0; i<regs.length && !host; i++){
      var hs = classSessions(regs[i].hostClassId).filter(function(s){ return s.no===Number(regs[i].hostNo); })[0];
      if (hs && sessionOpenNow(hs, today, nowMin)){
        host = hs; type = 'makeup';
        target = { classId:caller.classId, no:Number(regs[i].missedNo) };
      }
    }
  }
  if (!host) return { ok:false, error:'no-session', serverTime:hm };

  var dist = distM(lat, lng, cfg.roomLat, cfg.roomLng);
  if (dist > cfg.radius) return { ok:false, error:'too-far', dist:Math.round(dist), radius:cfg.radius };

  var rows = readRows('Attendance', ATT_COLS);
  var dup = rows.some(function(r){ return String(r.studentId)===String(caller.id) && String(r.classId)===String(target.classId) && Number(r.no)===Number(target.no); });
  if (dup) return { ok:false, error:'already' };

  var lateMin = nowMin - minOf(host.start);
  var level = lateLevel(lateMin);
  sheetWith('Attendance', ATT_COLS).appendRow([caller.id, target.classId, target.no, asText(today), asText(hm), lateMin, level, type,
    type==='makeup'?host.classId:'', type==='makeup'?host.no:'', lat, lng, p.acc===undefined?'':Number(p.acc), Math.round(dist), caller.id, now.toISOString()]);
  return { ok:true, no:target.no, level:level, lateMin:lateMin, type:type, time:hm };
}

function doReportAbsence(p){
  var caller = callerOf(p);
  if (!caller || caller.role!=='student') return { ok:false, error:'forbidden' };
  var reason = String(p.reason||'').trim();
  if (!reason) return { ok:false, error:'no-reason' };
  var s = classSessions(caller.classId).filter(function(x){ return x.no===Number(p.no); })[0];
  if (!s || !s.attend) return { ok:false, error:'no-session' };
  var today = tzFmt(nowDate(),'yyyy-MM-dd');
  if (s.date < today) return { ok:false, error:'too-late' };     /* báo từ trước đến hết ngày học */
  var sh = sheetWith('Absences', ABS_COLS);
  var row = -1;
  if (sh.getLastRow() >= 2){
    var v = sh.getRange(2,1,sh.getLastRow()-1,3).getValues();
    for (var i=0;i<v.length;i++) if (String(v[i][0])===String(caller.id) && String(v[i][1])===String(caller.classId) && Number(v[i][2])===s.no){ row=i+2; break; }
  }
  var vals = [caller.id, caller.classId, s.no, reason, nowDate().toISOString()];
  if (row>0) sh.getRange(row,1,1,vals.length).setValues([vals]); else sh.appendRow(vals);
  return { ok:true, message: readCfg().absenceMessage };
}

function doMakeupOptions(p){
  var caller = callerOf(p);
  if (!caller || caller.role!=='student') return { ok:false, error:'forbidden' };
  var classes = readSheet('Classes'), users = readSheet('Users');
  var mine = classes.filter(function(c){ return String(c.id)===String(caller.classId); })[0];
  if (!mine) return { ok:true, options:[] };
  var today = tzFmt(nowDate(),'yyyy-MM-dd');
  var out = [];
  classes.forEach(function(c){
    if (String(c.id)===String(mine.id) || String(c.course)!==String(mine.course)) return;
    var t = users.filter(function(u){ return String(u.id)===String(c.teacherId||''); })[0];
    classSessions(c.id).forEach(function(s){
      if (!s.attend || s.date < today) return;
      out.push({ classId:c.id, className:c.name, teacherName:t?t.name:'', no:s.no, date:s.date, start:s.start, end:s.end, kind:s.kind });
    });
  });
  out.sort(function(a,b){ return (a.date+a.start).localeCompare(b.date+b.start); });
  return { ok:true, options:out };
}

function doRegisterMakeup(p){
  var caller = callerOf(p);
  if (!caller || caller.role!=='student') return { ok:false, error:'forbidden' };
  var mine = classSessions(caller.classId).filter(function(s){ return s.no===Number(p.missedNo); })[0];
  if (!mine || !mine.attend) return { ok:false, error:'bad-missed' };
  var classes = readSheet('Classes');
  var myC = classes.filter(function(c){ return String(c.id)===String(caller.classId); })[0];
  var hc  = classes.filter(function(c){ return String(c.id)===String(p.hostClassId); })[0];
  if (!hc || !myC || String(hc.id)===String(myC.id) || String(hc.course)!==String(myC.course)) return { ok:false, error:'bad-host' };
  var hs = classSessions(hc.id).filter(function(s){ return s.no===Number(p.hostNo); })[0];
  var today = tzFmt(nowDate(),'yyyy-MM-dd');
  if (!hs || !hs.attend || hs.date < today) return { ok:false, error:'bad-host' };
  var att = readRows('Attendance', ATT_COLS).some(function(r){ return String(r.studentId)===String(caller.id) && String(r.classId)===String(caller.classId) && Number(r.no)===mine.no; });
  if (att) return { ok:false, error:'not-absent' };
  var regs = readRows('Makeups', MK_COLS).filter(function(r){ return String(r.studentId)===String(caller.id); });
  if (regs.some(function(r){ return Number(r.missedNo)===mine.no; })) return { ok:false, error:'exists' };
  if (regs.some(function(r){ return String(r.hostClassId)===String(hc.id) && Number(r.hostNo)===hs.no; })) return { ok:false, error:'exists' };
  var id = 'M' + Utilities.getUuid().slice(0,8);
  sheetWith('Makeups', MK_COLS).appendRow([id, caller.id, caller.classId, mine.no, hc.id, hs.no, nowDate().toISOString()]);
  return { ok:true, id:id };
}
function doCancelMakeup(p){
  var caller = callerOf(p);
  if (!caller) return { ok:false, error:'forbidden' };
  var sh = sheetWith('Makeups', MK_COLS);
  if (sh.getLastRow() < 2) return { ok:false, error:'not-found' };
  var v = sh.getRange(2,1,sh.getLastRow()-1,MK_COLS.length).getValues();
  for (var i=0;i<v.length;i++){
    if (String(v[i][0])!==String(p.id)) continue;
    if (String(v[i][1])!==String(caller.id) && !isStaffU(caller)) return { ok:false, error:'forbidden' };
    var done = readRows('Attendance', ATT_COLS).some(function(r){ return String(r.studentId)===String(v[i][1]) && String(r.classId)===String(v[i][2]) && Number(r.no)===Number(v[i][3]) && r.type==='makeup'; });
    if (done) return { ok:false, error:'done' };
    sh.deleteRow(i+2);
    return { ok:true };
  }
  return { ok:false, error:'not-found' };
}

/* GV sửa tay một ô: level 0..3 = có mặt ở mức đó; 'absent' = xoá điểm danh (thành vắng). */
function doSetAttendance(p){
  var caller = callerOf(p);
  var cls = classById(p.classId);
  if (!cls || !canManageClass(caller, cls)) return { ok:false, error:'forbidden' };
  var sh = sheetWith('Attendance', ATT_COLS);
  var last = sh.getLastRow();
  if (last >= 2){
    var v = sh.getRange(2,1,last-1,ATT_COLS.length).getValues();
    for (var i=v.length-1;i>=0;i--){
      if (String(v[i][0])===String(p.studentId) && String(v[i][1])===String(p.classId) && Number(v[i][2])===Number(p.no)) sh.deleteRow(i+2);
    }
  }
  if (p.level==='absent' || p.level==='' || p.level==null) return { ok:true };
  var lv = Number(p.level);
  if (!(lv>=0 && lv<=3)) return { ok:false, error:'bad-level' };
  var s = classSessions(p.classId).filter(function(x){ return x.no===Number(p.no); })[0] || {};
  var now = nowDate();
  sh.appendRow([p.studentId, p.classId, Number(p.no), asText(s.date||''), '', '', lv, 'manual', '', '', '', '', '', '', caller.id, now.toISOString()]);
  return { ok:true };
}

function doSaveAttendConfig(p){
  var caller = callerOf(p);
  if (!isAdminU(caller)) return { ok:false, error:'forbidden' };
  var sh = sheetWith('Config', ['key','value']);
  var keys = Object.keys(ATT_DEFAULTS).filter(function(k){ return p[k]!==undefined; });
  var last = sh.getLastRow();
  var v = last>=2 ? sh.getRange(2,1,last-1,2).getValues() : [];
  keys.forEach(function(k){
    var val = p[k];
    /* ghi số dạng Number (không qua chuỗi) để locale của sheet không làm sai dấu thập phân */
    if (typeof val==='string' && val.trim()!=='' && /^-?\d+(\.\d+)?$/.test(val.trim())) val = Number(val.trim());
    var idx = -1; for (var i=0;i<v.length;i++) if (v[i][0]===k){ idx=i; break; }
    if (idx>=0){ sh.getRange(idx+2,2).setValue(val); v[idx][1]=val; }
    else { sh.appendRow([k, val]); v.push([k,val]); }
  });
  return { ok:true, cfg: readCfg() };
}

/* Cài đặt điểm danh riêng từng lớp: cảnh báo vắng (bật/tắt, ngưỡng) và hệ số 4 mức. */
function doSaveClassAttend(p){
  var caller = callerOf(p);
  var cls = classById(p.classId);
  if (!cls || !canManageClass(caller, cls)) return { ok:false, error:'forbidden' };
  var att = p.att;
  if (typeof att === 'string'){ try { att = JSON.parse(att); } catch(e){ att = null; } }
  if (!att) return { ok:false, error:'bad-data' };
  var clean = { warnOn: !!att.warnOn, warnMax: Math.max(0, Number(att.warnMax)||0),
                w: (att.w||[1,0.75,0.5,0.25]).slice(0,4).map(function(x){ return Math.max(0, Math.min(1, Number(x)||0)); }) };
  var cols = ensureCols('Classes', CLASS_EXTRA_COLS);
  var row = findRowIndex('Classes', function(o){ return String(o.id)===String(p.classId); });
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes').getRange(row, cols.attJSON).setValue(JSON.stringify(clean));
  return { ok:true, att:clean };
}


/* =====================================================================
   VÒNG ĐỜI BÀI (v10): số liệu thô, trả bài chỉnh sửa, nộp lại
   ===================================================================== */
var REPORT_EXTRA_COLS = ['rawJSON','rawState','rawAt','rawBy','rawOpenUntil',
  'returnNote','returnDeadline','returnedAt','resubmittedAt','prevGrade'];

function parseJSONSafe(v, dflt){
  if (v==null || v==='') return dflt;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch(e){ return dflt; }
}
function isoOrEmpty(v){
  if (v==null || v==='') return '';
  var d = (v instanceof Date) ? v : new Date(v);
  return isNaN(d.getTime()) ? '' : d.toISOString();
}
function rawCountOf(j){
  var o = parseJSONSafe(j, {}) || {}, n = 0;
  Object.keys(o).forEach(function(k){ if (String(o[k]).trim()!=='') n++; });
  return n;
}
function reportLockedServer(cur, nowD){
  var st = cur.status;
  if (st==='submitted' || st==='graded' || st==='resubmitted') return true;
  if (st==='returned'){
    var dl = cur.returnDeadline ? new Date(cur.returnDeadline) : null;
    return !!(dl && nowD > dl);
  }
  return false;
}
/* Giờ buổi làm TN của nhóm với bài này, lấy từ lịch + bảng xoay vòng của lớp.
   null nếu lớp chưa có lịch hoặc bài chưa được xếp cho nhóm. */
function tnWindowOf(groupId, lab, nowD){
  var grp = readSheet('Groups').filter(function(g){ return String(g.id)===String(groupId); })[0];
  if (!grp) return null;
  var cls = readSheet('Classes').filter(function(c){ return String(c.id)===String(grp.classId); })[0];
  if (!cls) return null;
  var rot = parseJSONSafe(cls.rotationJSON, {}) || {};
  var ss = classSessions(cls.id);
  /* v13: một bài có thể làm ở nhiều buổi TN — nhập được trong giờ của bất kỳ buổi nào */
  var hits = ss.filter(function(x){ return x.kind==='tn' && Number((rot[String(x.no)]||{})[groupId])===Number(lab); })
               .sort(function(a,b){ return (a.date+a.start).localeCompare(b.date+b.start); });
  if (!hits.length) return null;
  var today = tzFmt(nowD,'yyyy-MM-dd'), hm = tzFmt(nowD,'HH:mm');
  var ins = function(x){ return x.date===today && hm>=x.start && hm<x.end; };
  var pst = function(x){ return x.date<today || (x.date===today && hm>=x.end); };
  var hit = hits.filter(ins)[0] || hits.filter(function(x){ return !pst(x); })[0] || hits[hits.length-1];
  return { no:hit.no, date:hit.date, start:hit.start, end:hit.end,
           inside: hits.some(ins), past: hits.every(pst) };
}
function rawEditableServer(cur, win, nowD){
  if (cur && cur.rawState==='confirmed') return false;
  if (cur && cur.rawOpenUntil){ var u = new Date(cur.rawOpenUntil); if (!isNaN(u.getTime()) && nowD < u) return true; }
  if (!win) return true;                 /* lớp chưa có lịch: chỉ khoá khi GV xác nhận */
  return win.inside;
}
function reportRowOf(groupId, course, lab){
  return readSheet('Reports').filter(function(r){
    return String(r.groupId)===String(groupId) && r.course===course && Number(r.lab)===Number(lab);
  })[0] || null;
}
function staffForGroup(p){
  var caller = callerOf(p);
  if (!isStaffU(caller)) return null;
  var grp = readSheet('Groups').filter(function(g){ return String(g.id)===String(p.groupId); })[0];
  var cls = grp ? classById(grp.classId) : null;
  return (cls && canManageClass(caller, cls)) ? caller : null;
}

/* GV xác nhận số liệu thô: chụp lại giá trị hiện tại của các ô số liệu thô. */
function doRawConfirm(p){
  var caller = staffForGroup(p);
  if (!caller) return { ok:false, error:'forbidden' };
  ensureCols('Reports', REPORT_EXTRA_COLS);
  var cur = reportRowOf(p.groupId, p.course, p.lab);
  var data = parseJSONSafe(cur && cur.dataJSON, {}) || {};
  var f = data.fields || {};
  var saved = parseJSONSafe(cur && cur.rawJSON, {}) || {};
  var keys = parseJSONSafe(p.rawKeys, []) || [];
  keys.forEach(function(k){ saved[k] = f[k]==null ? (saved[k]||'') : String(f[k]); });
  var now = nowDate().toISOString();
  upsertReportRow(p.groupId, p.course, Number(p.lab), {
    rawJSON: JSON.stringify(saved), rawState:'confirmed', rawAt:now, rawBy:caller.id, rawOpenUntil:'' });
  return { ok:true, rawAt:now, rawCount:rawCountOf(saved) };
}
/* GV mở lại cho nhập/sửa số liệu thô đến một thời điểm (đo lại, quên nhập…). */
function doRawReopen(p){
  var caller = staffForGroup(p);
  if (!caller) return { ok:false, error:'forbidden' };
  ensureCols('Reports', REPORT_EXTRA_COLS);
  var until = new Date(p.until);
  if (isNaN(until.getTime())) return { ok:false, error:'bad-time' };
  upsertReportRow(p.groupId, p.course, Number(p.lab), { rawState:'', rawOpenUntil: until.toISOString() });
  mailSafe(function(){ mailOnRawReopen(p, until.toISOString()); });
  return { ok:true };
}
/* GV trả riêng một bài về cho nhóm chỉnh sửa, kèm nhận xét và hạn nộp lại. */
function doReturnReport(p){
  var caller = staffForGroup(p);
  if (!caller) return { ok:false, error:'forbidden' };
  ensureCols('Reports', REPORT_EXTRA_COLS);
  var cur = readSheetSkip('Reports',['dataJSON','contribJSON','rawJSON']).filter(function(r){
    return String(r.groupId)===String(p.groupId) && r.course===p.course && Number(r.lab)===Number(p.lab); })[0];
  if (!cur || ['submitted','graded','resubmitted','returned'].indexOf(cur.status)<0) return { ok:false, error:'not-submitted' };
  var dl = new Date(p.deadline);
  if (isNaN(dl.getTime()) || dl <= nowDate()) return { ok:false, error:'bad-deadline' };
  var patch = { status:'returned', returnNote:String(p.note||''), returnDeadline:dl.toISOString(),
                returnedAt:nowDate().toISOString(), resubmittedAt:'' };
  if (cur.grade!=='' && cur.grade!=null){ patch.prevGrade = cur.grade; patch.grade = ''; }
  upsertReportRow(p.groupId, p.course, Number(p.lab), patch);
  mailSafe(function(){ mailOnReturn(p, patch.returnDeadline); });
  return { ok:true };
}
/* Nhóm nộp lại bài đã sửa — chỉ trước hạn GV đặt. */
function doResubmitReport(p){
  var caller = callerOf(p);
  if (!caller || caller.role!=='student' || String(caller.groupId)!==String(p.groupId)) return { ok:false, error:'forbidden' };
  var cur = readSheetSkip('Reports',['dataJSON','contribJSON','rawJSON']).filter(function(r){
    return String(r.groupId)===String(p.groupId) && r.course===p.course && Number(r.lab)===Number(p.lab); })[0];
  if (!cur || cur.status!=='returned') return { ok:false, error:'not-returned' };
  if (reportLockedServer(cur, nowDate())) return { ok:false, error:'past-deadline' };
  var now = nowDate().toISOString();
  upsertReportRow(p.groupId, p.course, Number(p.lab), { status:'resubmitted', resubmittedAt:now });
  return { ok:true, resubmittedAt:now };
}

/* ===================== THÔNG BÁO EMAIL (v27) =====================
   - Thao tác của GV chỉ ghi thư vào sheet MailQueue (nhanh, không chờ gửi).
   - Trigger 1 phút/lần gửi lần lượt; nhắc hạn nộp lại được hẹn giờ (sendAt).
   - Tài khoản Google Workspace (@eiu.edu.vn): gửi từ địa chỉ noreply của tên miền.
   - Email SV: cột email, nếu trống thì <id>@eiu.edu.vn.
   - Lỗi gửi thư không bao giờ làm hỏng thao tác chính của GV.              */
var MAIL_COLS = ['id','createdAt','sendAt','kind','to','subject','html','status','sentAt','error','checkJSON'];
var MAIL_DOMAIN = 'eiu.edu.vn', MAIL_NAME = 'Thí nghiệm Vật lý EIU';
var MAIL_PER_RUN = 60, MAIL_RUN_MS = 45000, MAIL_KEEP_DAYS = 14, MAIL_REMIND_H = 24;

function mailOf(u){
  var e = String(u && u.email || '').trim();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return e;
  var id = String(u && u.id || '').trim();
  return id ? (id.indexOf('@')>=0 ? id : id + '@' + MAIL_DOMAIN) : '';
}
function mailEsc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function mailTime(iso){ var d = new Date(iso); return isNaN(d.getTime()) ? '' : tzFmt(d, 'HH:mm, dd/MM/yyyy'); }
var MAIL_APP_URL = 'https://tanha-eiu.github.io/eiu-tnvl/';
function mailAppUrl(){ return MAIL_APP_URL; }
var LAB_CODE = { PHYS102:{6:'6A',7:'6B',8:'7',9:'8A',10:'8B'}, PHYS103:{9:'9',10:'10A',11:'10B',12:'11',13:'12'} };
function labCode(course, no){ var m = LAB_CODE[course]; return (m && m[Number(no)]!=null) ? m[Number(no)] : String(no); }
function mailLabName(p){ return String(p.labName || ('Bài ' + labCode(p.course, p.lab))); }
function mailHtml(title, name, paras, url){
  var b = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;font-size:14px;line-height:1.55">'
    + '<div style="background:#0b3d91;color:#fff;padding:14px 20px;border-radius:8px 8px 0 0;font-size:15px;font-weight:bold">' + MAIL_NAME + '</div>'
    + '<div style="border:1px solid #e5e7eb;border-top:0;padding:20px;border-radius:0 0 8px 8px">'
    + '<p style="margin:0 0 12px;font-size:16px;font-weight:bold">' + mailEsc(title) + '</p>'
    + '<p style="margin:0 0 12px">Chào ' + mailEsc(name || 'bạn') + ',</p>';
  paras.forEach(function(x){ b += '<p style="margin:0 0 12px">' + x + '</p>'; });
  if (url) b += '<p style="margin:18px 0"><a href="' + mailEsc(url) + '" style="background:#0b3d91;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;display:inline-block">Mở hệ thống</a></p>';
  b += '<p style="margin:18px 0 0;font-size:12px;color:#6b7280">Email gửi tự động từ hệ thống Thí nghiệm Vật lý – EIU. Vui lòng không trả lời email này.</p></div></div>';
  return b;
}
function mailQueueSheet(){ return sheetWith('MailQueue', MAIL_COLS); }
/* items: [{to, subject, html, sendAt?, kind, check?}] */
function mailEnqueue(items){
  items = (items||[]).filter(function(x){ return x && x.to; });
  if (!items.length) return 0;
  var sh = mailQueueSheet(), now = nowDate(), rows = items.map(function(x){
    var at = x.sendAt ? new Date(x.sendAt) : now;
    return [Utilities.getUuid().slice(0,12), now.toISOString(), at.toISOString(), x.kind||'', x.to, x.subject, x.html,
            'pending', '', '', x.check ? JSON.stringify(x.check) : ''];
  });
  sh.getRange(sh.getLastRow()+1, 1, rows.length, MAIL_COLS.length).setValues(rows);
  var props = PropertiesService.getScriptProperties();
  var next = Number(props.getProperty('MAIL_NEXT')) || Infinity;
  rows.forEach(function(r){ next = Math.min(next, new Date(r[2]).getTime()); });
  props.setProperty('MAIL_NEXT', String(next));
  mailEnsureTrigger();
  return rows.length;
}
function mailEnsureTrigger(){
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('MAIL_TRIG')) return;
  try {
    var has = ScriptApp.getProjectTriggers().some(function(t){ return t.getHandlerFunction()==='processMailQueue'; });
    if (!has) ScriptApp.newTrigger('processMailQueue').timeBased().everyMinutes(1).create();
    props.setProperty('MAIL_TRIG', '1');
  } catch(e){ /* chưa cấp quyền: chạy setupMail() trong trình soạn */ }
}
function mailStudents(filter){
  return readSheet('Users').filter(function(u){ return u.role==='student' && filter(u); });
}
function mailSafe(fn){ try { fn(); } catch(e){ try { Logger.log('mail: ' + e); } catch(_){} } }

/* 1. Công bố điểm → cả lớp */
function mailOnPublish(cls, p){
  var url = mailAppUrl(p), sv = mailStudents(function(u){ return String(u.classId)===String(cls.id); });
  mailEnqueue(sv.map(function(u){ return { kind:'publish', to:mailOf(u),
    subject:'[TN Vật lý] Đã công bố điểm thí nghiệm – ' + cls.course + ' · ' + cls.name,
    html: mailHtml('Đã công bố điểm thí nghiệm', u.name, [
      'Giảng viên đã công bố điểm thí nghiệm học phần <b>' + mailEsc(cls.course) + '</b>, lớp <b>' + mailEsc(cls.name) + '</b>.',
      'Đăng nhập hệ thống để xem điểm chi tiết của bạn.'], url) }; }));
}
/* 2 + 4. Trả bài yêu cầu sửa → nhóm; nhắc trước hạn 24 giờ chỉ khi GV chọn (p.remind) */
function mailOnReturn(p, deadlineIso){
  var url = mailAppUrl(p), lab = mailLabName(p), sv = mailStudents(function(u){ return String(u.groupId)===String(p.groupId); });
  var dl = new Date(deadlineIso), remindAt = new Date(dl.getTime() - MAIL_REMIND_H*3600000), items = [];
  var note = mailEsc(p.note||'').replace(/\n/g,'<br>');
  sv.forEach(function(u){
    items.push({ kind:'return', to:mailOf(u),
      subject:'[TN Vật lý] Yêu cầu chỉnh sửa báo cáo – ' + p.course + ' · ' + lab,
      html: mailHtml('Yêu cầu chỉnh sửa báo cáo', u.name, [
        'Giảng viên đã trả báo cáo <b>' + mailEsc(lab) + '</b> (' + mailEsc(p.course) + ') để nhóm chỉnh sửa.',
        '<b>Nhận xét:</b><br>' + note,
        '<b>Hạn nộp lại:</b> ' + mailTime(deadlineIso) + '. Quá hạn hệ thống sẽ tự khoá bài.'], url) });
    if (p.remind && remindAt.getTime() > nowDate().getTime() + 3600000) items.push({ kind:'remind', to:mailOf(u), sendAt:remindAt,
      check:{ groupId:String(p.groupId), course:p.course, lab:Number(p.lab), deadline:deadlineIso },
      subject:'[TN Vật lý] Nhắc hạn nộp lại báo cáo – ' + p.course + ' · ' + lab,
      html: mailHtml('Sắp hết hạn nộp lại báo cáo', u.name, [
        'Báo cáo <b>' + mailEsc(lab) + '</b> (' + mailEsc(p.course) + ') của nhóm bạn chưa được nộp lại.',
        '<b>Hạn nộp lại:</b> ' + mailTime(deadlineIso) + ' (còn khoảng ' + MAIL_REMIND_H + ' giờ).'], url) });
  });
  mailEnqueue(items);
}
/* 3. Mở lại số liệu thô → nhóm */
function mailOnRawReopen(p, untilIso){
  var url = mailAppUrl(p), lab = mailLabName(p), sv = mailStudents(function(u){ return String(u.groupId)===String(p.groupId); });
  mailEnqueue(sv.map(function(u){ return { kind:'raw', to:mailOf(u),
    subject:'[TN Vật lý] Mở lại nhập số liệu thô – ' + p.course + ' · ' + lab,
    html: mailHtml('Mở lại nhập số liệu thô', u.name, [
      'Giảng viên đã mở lại phần số liệu thô <b>' + mailEsc(lab) + '</b> (' + mailEsc(p.course) + ') để nhóm nhập/sửa.',
      '<b>Mở đến:</b> ' + mailTime(untilIso) + '. Sau thời điểm này hệ thống tự khoá.'], url) }; }));
}

/* 5. Nhắc hạn nộp báo cáo của lớp (tuỳ chọn theo lớp: cột mailRemind).
   Khi lưu lớp: hẹn 1 "mốc" classRemind lúc (hạn nộp − 24 giờ). Đến giờ, trigger
   mới xét nhóm nào còn bài chưa nộp và tạo thư cho SV các nhóm đó.
   Đổi hạn / tắt tuỳ chọn → mốc cũ tự bỏ (so lại khi đến giờ). */
function truthyCell(v){ return v===true || String(v).toUpperCase()==='TRUE' || v===1 || v==='1'; }
function mailScheduleClass(classId, p){
  if (p.labNames){
    var ln = typeof p.labNames==='string' ? p.labNames : JSON.stringify(p.labNames);
    if (p.course && cfgGet('labNames:'+p.course)!==ln) cfgSet('labNames:'+p.course, ln);
  }
  if (!p.mailRemind || !p.deadline) return 0;
  var dl = new Date(p.deadline); if (isNaN(dl.getTime())) return 0;
  var now = nowDate().getTime(), at = dl.getTime() - MAIL_REMIND_H*3600000;
  if (dl.getTime() - now < 3600000) return 0;            /* còn dưới 1 giờ: không nhắc */
  if (at < now) at = now;                                 /* đặt hạn khi đã vào 24 giờ cuối: nhắc ngay */
  var dlIso = dl.toISOString(), sh = mailQueueSheet(), last = sh.getLastRow();
  if (last >= 2){
    var v = sh.getRange(2,1,last-1,MAIL_COLS.length).getValues(), ck = MAIL_COLS.indexOf('checkJSON');
    var dup = v.some(function(r){ if (r[3]!=='classRemind' || r[7]!=='pending') return false;
      var c = parseJSONSafe(r[ck], {}) || {}; return String(c.classId)===String(classId) && c.deadline===dlIso; });
    if (dup) return 0;
  }
  return mailEnqueue([{ kind:'classRemind', to:'class:'+classId, subject:'', html:'', sendAt:new Date(at),
                        check:{ classId:String(classId), deadline:dlIso } }]);
}
var SUBMITTED_ST = { submitted:1, graded:1, resubmitted:1, returned:1 };
/* Đến giờ nhắc: trả về danh sách thư cho SV thuộc các nhóm còn bài chưa nộp. */
function mailClassRemindItems(ck){
  var cls = classById(ck.classId);
  if (!cls || !truthyCell(cls.mailRemind) || !cls.deadline) return null;
  if (new Date(cls.deadline).toISOString()!==ck.deadline) return null;
  if (nowDate() > new Date(ck.deadline)) return null;
  var names = parseJSONSafe(cfgGet('labNames:'+cls.course), {}) || {};
  var allLabs = Object.keys(names);
  var rot = parseJSONSafe(cls.rotationJSON, {}) || {};
  var tnNos = classSessions(cls.id).filter(function(x){ return x.kind==='tn'; }).map(function(x){ return String(x.no); });
  var groups = readSheet('Groups').filter(function(g){ return String(g.classId)===String(cls.id); });
  var reps = readSheetSkip('Reports',['dataJSON','contribJSON','rawJSON']);
  var users = readSheet('Users'), url = mailAppUrl(), dlTxt = mailTime(ck.deadline), items = [];
  groups.forEach(function(g){
    var labs = {};
    tnNos.forEach(function(no){ var l = (rot[no]||{})[g.id]; if (l!=null && l!=='') labs[String(l)] = 1; });
    var need = Object.keys(labs); if (!need.length) need = allLabs.slice();
    var miss = need.filter(function(l){
      var r = reps.filter(function(x){ return String(x.groupId)===String(g.id) && x.course===cls.course && String(Number(x.lab))===String(Number(l)); })[0];
      return !r || !SUBMITTED_ST[r.status];
    }).sort(function(a,b){ return Number(a)-Number(b); });
    if (!miss.length) return;
    var list = '<ul style="margin:4px 0 0;padding-left:20px">' + miss.map(function(l){ return '<li>' + mailEsc(names[l] || ('Bài ' + labCode(cls.course, l))) + '</li>'; }).join('') + '</ul>';
    users.filter(function(u){ return u.role==='student' && String(u.groupId)===String(g.id); }).forEach(function(u){
      items.push({ kind:'classRemindMail', to:mailOf(u),
        subject:'[TN Vật lý] Nhắc hạn nộp báo cáo – ' + cls.course + ' · ' + cls.name,
        html: mailHtml('Sắp hết hạn nộp báo cáo', u.name, [
          'Nhóm <b>' + mailEsc(g.name) + '</b> (lớp ' + mailEsc(cls.name) + ') còn <b>' + miss.length + '</b> bài chưa nộp:' + list,
          '<b>Hạn nộp:</b> ' + dlTxt + ' (còn khoảng ' + MAIL_REMIND_H + ' giờ). Quá hạn hệ thống sẽ khoá nộp bài.'], url) });
    });
  });
  return items;
}

/* Trigger gọi mỗi phút. Không có thư đến hạn thì thoát ngay, không đọc sheet. */
function processMailQueue(){
  var props = PropertiesService.getScriptProperties(), t0 = Date.now();
  var next = Number(props.getProperty('MAIL_NEXT'));
  if (!next || nowDate().getTime() < next) return 0;
  var run = Number(props.getProperty('MAIL_RUN')) || 0;
  if (run && t0 - run < 120000) return 0;                 /* lần chạy trước còn đang gửi */
  props.setProperty('MAIL_RUN', String(t0));
  var sent = 0;
  try {
    var sh = mailQueueSheet(), last = sh.getLastRow();
    if (last < 2){ props.deleteProperty('MAIL_NEXT'); return 0; }
    var v = sh.getRange(2, 1, last-1, MAIL_COLS.length).getValues(), C = {};
    MAIL_COLS.forEach(function(c,i){ C[c]=i; });
    var now = nowDate(), nextAt = Infinity, reports = null, quota = mailQuota();
    for (var i=0; i<v.length; i++){
      var r = v[i]; if (r[C.status]!=='pending') continue;
      var at = new Date(r[C.sendAt]).getTime();
      if (at > now.getTime()){ nextAt = Math.min(nextAt, at); continue; }
      if (sent >= MAIL_PER_RUN || quota <= 0 || Date.now() - t0 > MAIL_RUN_MS){ nextAt = Math.min(nextAt, now.getTime()); continue; }
      var st = 'sent', err = '';
      if (r[C.kind]==='classRemind'){
        var its = null;
        try { its = mailClassRemindItems(parseJSONSafe(r[C.checkJSON], {}) || {}); } catch(e){ err = String(e && e.message || e).slice(0,300); }
        if (its && its.length){ mailEnqueue(its); nextAt = Math.min(nextAt, now.getTime()); st = 'expanded'; err = its.length + ' thư'; }
        else st = err ? 'error' : 'skipped';
        sh.getRange(i+2, C.status+1, 1, 3).setValues([[st, now.toISOString(), err]]);
        continue;
      }
      if (r[C.kind]==='remind'){
        var ck = parseJSONSafe(r[C.checkJSON], {}) || {};
        if (!reports) reports = readSheetSkip('Reports',['dataJSON','contribJSON','rawJSON']);
        var rep = reports.filter(function(x){ return String(x.groupId)===ck.groupId && x.course===ck.course && Number(x.lab)===ck.lab; })[0];
        if (!rep || rep.status!=='returned' || isoOrEmpty(rep.returnDeadline)!==isoOrEmpty(ck.deadline)) st = 'skipped';
      }
      if (st==='sent'){
        try { mailSend(r[C.to], r[C.subject], r[C.html]); sent++; quota--; }
        catch(e){ st = 'error'; err = String(e && e.message || e).slice(0,300); }
      }
      sh.getRange(i+2, C.status+1, 1, 3).setValues([[st, now.toISOString(), err]]);
    }
    if (nextAt===Infinity) props.deleteProperty('MAIL_NEXT'); else props.setProperty('MAIL_NEXT', String(nextAt));
    mailCleanup(sh, v, C, now);
  } finally { props.deleteProperty('MAIL_RUN'); }
  return sent;
}
function mailQuota(){ try { return MailApp.getRemainingDailyQuota(); } catch(e){ return MAIL_PER_RUN; } }
function mailSend(to, subject, html){
  var o = { to:to, subject:subject, htmlBody:html, name:MAIL_NAME, noReply:true };
  try { MailApp.sendEmail(o); }
  catch(e){ if (/noreply|no-reply|noReply/i.test(String(e))){ delete o.noReply; MailApp.sendEmail(o); } else throw e; }
}
/* Xoá thư đã xử lý quá MAIL_KEEP_DAYS ngày (giữ sheet gọn). */
function mailCleanup(sh, v, C, now){
  var lim = now.getTime() - MAIL_KEEP_DAYS*86400000;
  for (var i=v.length-1; i>=0; i--){
    if (v[i][C.status]!=='pending' && new Date(v[i][C.createdAt]).getTime() < lim) sh.deleteRow(i+2);
  }
}
/* Chạy 1 lần trong trình soạn Apps Script sau khi chuyển tài khoản:
   cấp quyền gửi mail, cài trigger, gửi 1 thư thử về chính tài khoản chủ. */
function setupMail(){
  var props = PropertiesService.getScriptProperties();
  ScriptApp.getProjectTriggers().forEach(function(t){ if (t.getHandlerFunction()==='processMailQueue') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('processMailQueue').timeBased().everyMinutes(1).create();
  props.setProperty('MAIL_TRIG', '1');
  mailQueueSheet();
  var me = Session.getEffectiveUser().getEmail();
  mailSend(me, '[TN Vật lý] Thư thử hệ thống', mailHtml('Thư thử', me, ['Gửi email thông báo đã hoạt động.'], MAIL_APP_URL));
  Logger.log('Đã cài trigger và gửi thư thử tới ' + me + '. Hạn mức còn lại hôm nay: ' + mailQuota());
}


/* =====================================================================
   ĐÁNH GIÁ KỸ NĂNG (v11)
   ---------------------------------------------------------------------
   • Danh sách kỹ năng dùng chung cả bộ môn, lưu trong Config (key skillsJSON);
     admin sửa được. Mỗi kỹ năng: id, tên, CLO, mô tả 4 mức 0–3.
   • Mỗi buổi làm TN, GV chấm từng SV: một dòng/SV/buổi, các mức lưu dạng JSON.
   • Không tính vào điểm học phần — chỉ để theo dõi và làm minh chứng kiểm định.
   ===================================================================== */
var SKILL_COLS = ['studentId','classId','no','lab','levelsJSON','note','by','at'];
var SKILL_LEVELS = ['Chưa làm được','Làm được nhưng GV phải nhắc nhiều','Tự làm được, còn lỗi nhỏ','Tự làm đúng hoàn toàn, có thể hướng dẫn bạn khác'];
var SKILL_DEFAULTS = [
  { id:'prep',    name:'Chuẩn bị & an toàn phòng thí nghiệm', clo:'CLO7' },
  { id:'setup',   name:'Lắp đặt & vận hành thiết bị',         clo:'CLO5' },
  { id:'measure', name:'Đo đạc & thu thập số liệu',            clo:'CLO5' },
  { id:'record',  name:'Ghi chép số liệu thô (đơn vị, chữ số có nghĩa)', clo:'CLO5' },
  { id:'team',    name:'Làm việc nhóm & thái độ',              clo:'CLO6' }
];
function readSkillCfg(){
  var row = readRows('Config',['key','value']).filter(function(r){ return r.key==='skillsJSON'; })[0];
  var list = row ? parseJSONSafe(row.value, null) : null;
  return { skills: (list && list.length) ? list : SKILL_DEFAULTS, levels: SKILL_LEVELS };
}
function doSaveSkillConfig(p){
  var caller = callerOf(p);
  if (!isAdminU(caller)) return { ok:false, error:'forbidden' };
  var list = parseJSONSafe(p.skills, null);
  if (!list || !list.length) return { ok:false, error:'bad-data' };
  var seen = {}, clean = [];
  for (var i=0;i<list.length;i++){
    var k = list[i] || {}, id = String(k.id||'').trim(), name = String(k.name||'').trim();
    if (!id || !name || seen[id]) return { ok:false, error:'bad-data' };
    seen[id] = 1; clean.push({ id:id, code:String(k.code||'').trim().slice(0,12), name:name, clo:String(k.clo||'').trim() });
  }
  var sh = sheetWith('Config',['key','value']), last = sh.getLastRow();
  var v = last>=2 ? sh.getRange(2,1,last-1,1).getValues() : [], idx = -1;
  for (var j=0;j<v.length;j++) if (v[j][0]==='skillsJSON'){ idx=j; break; }
  if (idx>=0) sh.getRange(idx+2,2).setValue(JSON.stringify(clean)); else sh.appendRow(['skillsJSON', JSON.stringify(clean)]);
  return { ok:true, skills:clean };
}
function skillEvalsFor(caller, visClass, visUser){
  var rows = readRows('Skills', SKILL_COLS);
  var mine = rows.filter(function(r){
    if (caller.role==='student') return String(r.studentId)===String(caller.id);
    return visClass[r.classId] || visUser[r.studentId];
  }).map(function(r){
    return { studentId:r.studentId, classId:r.classId, no:Number(r.no), lab:r.lab===''?'':Number(r.lab),
             levels: parseJSONSafe(r.levelsJSON, {}) || {}, note:r.note||'', by:r.by||'', at:isoOrEmpty(r.at) };
  });
  /* SV: kèm trung bình lớp theo từng kỹ năng (không lộ điểm của bạn khác). */
  if (caller.role==='student' && caller.classId){
    var sum = {}, cnt = {};
    rows.forEach(function(r){
      if (String(r.classId)!==String(caller.classId)) return;
      var lv = parseJSONSafe(r.levelsJSON, {}) || {};
      Object.keys(lv).forEach(function(k){ var x=Number(lv[k]); if (lv[k]===''||isNaN(x)) return; sum[k]=(sum[k]||0)+x; cnt[k]=(cnt[k]||0)+1; });
    });
    var avg = {}; Object.keys(sum).forEach(function(k){ avg[k] = Math.round(sum[k]/cnt[k]*100)/100; });
    mine.push({ classAvg:true, classId:caller.classId, levels:avg });
  }
  return mine;
}
/* GV lưu đánh giá của cả buổi một lượt: rows = [{studentId, levels:{skillId:0..3|''}, note}]. */
function doSaveSkills(p){
  var caller = callerOf(p);
  var cls = classById(p.classId);
  if (!cls || !canManageClass(caller, cls)) return { ok:false, error:'forbidden' };
  var list = parseJSONSafe(p.rows, []);
  if (!list || !list.length) return { ok:true, saved:0 };
  var users = readSheet('Users');
  var sh = sheetWith('Skills', SKILL_COLS), last = sh.getLastRow();
  var cur = last>=2 ? sh.getRange(2,1,last-1,SKILL_COLS.length).getValues() : [];
  var now = nowDate().toISOString(), saved = 0;
  for (var i=0;i<list.length;i++){
    var x = list[i] || {};
    var u = users.filter(function(z){ return String(z.id)===String(x.studentId); })[0];
    if (!u || String(u.classId)!==String(p.classId)) return { ok:false, error:'bad-student' };
    var lv = {};
    Object.keys(x.levels||{}).forEach(function(k){
      var v = x.levels[k];
      if (v===''||v==null) return;
      v = Number(v); if (!(v>=0 && v<=3)) return;
      lv[k] = Math.round(v);
    });
    var vals = [x.studentId, p.classId, Number(p.no), (x.lab===undefined||x.lab===null)?'':x.lab, JSON.stringify(lv), String(x.note||''), caller.id, now];
    var idx = -1;
    for (var j=0;j<cur.length;j++) if (String(cur[j][0])===String(x.studentId) && String(cur[j][1])===String(p.classId) && Number(cur[j][2])===Number(p.no)){ idx=j; break; }
    if (!Object.keys(lv).length && !vals[5]){            /* xoá hết mức và ghi chú = bỏ đánh giá */
      if (idx>=0){ sh.deleteRow(idx+2); cur.splice(idx,1); }
      continue;
    }
    if (idx>=0){ sh.getRange(idx+2,1,1,vals.length).setValues([vals]); cur[idx]=vals; }
    else { sh.appendRow(vals); cur.push(vals); }
    saved++;
  }
  return { ok:true, saved:saved };
}


/* =====================================================================
   PHẦN 5 — NỘI DUNG BÀI HỌC (PDF)
   - Mỗi môn + bài có 1 file PDF, dùng chung cả bộ môn.
   - File lưu trong Google Drive (thư mục tự tạo, ID ghi ở Config 'contentFolderId').
     Sheet LabContent chỉ giữ fileId.
   - Mọi giảng viên (teacher/admin) được tải lên, thay, xoá. Sinh viên chỉ xem.
   - File để "ai có link đều xem được" và cố gắng TẮT tải xuống/in/sao chép cho
     người xem (copyRequiresWriterPermission). Không chặn được chụp màn hình.
   ===================================================================== */
var LC_COLS = ['course','lab','fileId','name','size','updatedAt','by'];
/* v25 — NHẬT KÝ TRUY CẬP: mỗi lần SV đăng nhập thành công ghi 1 dòng (để thống kê, xuất Excel). */
var ACC_COLS = ['studentId','classId','course','at'];
function logAccess(u){
  try {
    var c = u.classId ? classById(u.classId) : null;
    if (!c && u.groupId){ var g = readSheet('Groups').find(function(x){ return String(x.id)===String(u.groupId); }); if (g) c = classById(g.classId); }
    sheetWith('AccessLog', ACC_COLS).appendRow([u.id, c ? c.id : (u.classId||''), c ? (c.course||'') : '', nowDate()]);
    bumpSheets(['AccessLog']);
  } catch(e){}
}
/* Thống kê truy cập theo SV trong phạm vi lớp người gọi quản lý; lọc theo khoảng ngày (YYYY-MM-DD). */
function doAccessStats(p){
  var caller = callerOf(p);
  if (!isAdminU(caller)) return { ok:false, error:'forbidden' };   /* v26: chỉ admin */
  var from = String(p.from||''), to = String(p.to||'');
  var vis = {}; readSheet('Classes').forEach(function(c){ if (isAdminU(caller) || canManageClass(caller, c)) vis[c.id] = true; });
  var per = {};
  readRows('AccessLog', ACC_COLS).forEach(function(r){
    if (!vis[r.classId]) return;
    var d = r.at instanceof Date ? r.at : new Date(r.at); if (isNaN(d)) return;
    var day = tzFmt(d, 'yyyy-MM-dd'); if ((from && day<from) || (to && day>to)) return;
    var k = String(r.studentId)+'|'+String(r.classId), o = per[k];
    if (!o) o = per[k] = { studentId:String(r.studentId), classId:String(r.classId), course:String(r.course||''), count:0, days:{}, first:'', last:'' };
    o.count++; o.days[day] = (o.days[day]||0) + 1;
    var iso = d.toISOString(); if (!o.first || iso<o.first) o.first = iso; if (!o.last || iso>o.last) o.last = iso;
  });
  return { ok:true, from:from, to:to, rows: Object.keys(per).map(function(k){ return per[k]; }) };
}

/* v23 — SV đã mở đọc nội dung bài học (để ẩn nhắc "Đọc trước" trong Việc cần làm). */
var LR_COLS = ['studentId','course','lab','at'];
function lessonReadsFor(caller, visUser){
  var rows = readRows('LessonReads', LR_COLS);
  var isSt = caller && caller.role==='student';
  return rows.filter(function(r){ return isSt ? String(r.studentId)===String(caller.id) : visUser[r.studentId]; })
    .map(function(r){ return { studentId:String(r.studentId), course:String(r.course), lab:String(r.lab), at:isoOrEmpty(r.at) }; });
}
function doMarkLessonRead(p){
  var course = String(p.course||''), lab = String(p.lab||''), sid = String(p.uid||'');
  if (!course || !lab || !sid) return { ok:false, error:'bad' };
  var sh = sheetWith('LessonReads', LR_COLS), last = sh.getLastRow(), now = nowDate();
  if (last >= 2){
    var v = sh.getRange(2,1,last-1,3).getValues();
    for (var i=0;i<v.length;i++) if (String(v[i][0])===sid && String(v[i][1])===course && String(v[i][2])===lab){
      sh.getRange(i+2,4).setValue(now); return { ok:true, at:now.toISOString() };
    }
  }
  sh.appendRow([sid, course, lab, now]);
  return { ok:true, at:now.toISOString() };
}
function readLabContent(){
  return readRows('LabContent', LC_COLS).filter(function(r){ return r.fileId; }).map(function(r){
    return { course:String(r.course), lab:String(r.lab), fileId:String(r.fileId), name:String(r.name||''),
             size:Number(r.size||0), updatedAt:isoOrEmpty(r.updatedAt), by:String(r.by||'') };
  });
}
function cfgGet(key){
  var r = readRows('Config',['key','value']).filter(function(x){ return x.key===key; })[0];
  return r ? String(r.value||'') : '';
}
function cfgSet(key, val){
  var sh = sheetWith('Config',['key','value']), last = sh.getLastRow();
  var v = last>=2 ? sh.getRange(2,1,last-1,1).getValues() : [];
  for (var j=0;j<v.length;j++) if (v[j][0]===key){ sh.getRange(j+2,2).setValue(val); return; }
  sh.appendRow([key, val]);
}
function contentFolder(){
  var id = cfgGet('contentFolderId');
  if (id){ try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch(e){} }
  var f2 = DriveApp.createFolder('TN Vật lý EIU — Nội dung bài học');
  cfgSet('contentFolderId', f2.getId());
  return f2;
}
/* Tắt tải xuống/in/sao chép cho người chỉ có quyền xem (Drive API v3). */
function lockDownload(fileId){
  try {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/'+fileId+'?supportsAllDrives=true', {
      method:'patch', contentType:'application/json', muteHttpExceptions:true,
      headers:{ Authorization:'Bearer '+ScriptApp.getOAuthToken() },
      payload: JSON.stringify({ copyRequiresWriterPermission:true })
    });
    return r.getResponseCode()===200;
  } catch(e){ return false; }
}
function lcRowIndex(sh, course, lab){
  var last = sh.getLastRow(); if (last<2) return -1;
  var v = sh.getRange(2,1,last-1,2).getValues();
  for (var i=0;i<v.length;i++) if (String(v[i][0])===String(course) && String(v[i][1])===String(lab)) return i+2;
  return -1;
}
function doUploadContent(p){
  var caller = callerOf(p);
  if (!isStaffU(caller)) return { ok:false, error:'forbidden' };
  var course = String(p.course||'').trim(), lab = String(p.lab||'').trim();
  if (!course || !lab || !p.data) return { ok:false, error:'bad-data' };
  var bytes;
  try { bytes = Utilities.base64Decode(String(p.data)); } catch(e){ return { ok:false, error:'bad-data' }; }
  if (bytes.length > 25*1024*1024) return { ok:false, error:'too-big' };
  var name = String(p.name||'').trim() || (course+' - Bai '+lab+'.pdf');
  if (!/\.pdf$/i.test(name)) name += '.pdf';
  var blob = Utilities.newBlob(bytes, 'application/pdf', course+' - Bài '+lab+' - '+name);
  var file = contentFolder().createFile(blob);
  /* v27: tài khoản Workspace có thể bị cấm chia sẻ ra ngoài → chia sẻ trong tên miền (SV đăng nhập email EIU để xem) */
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch(e){ file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); }
  var locked = lockDownload(file.getId());
  var sh = sheetWith('LabContent', LC_COLS), at = nowDate().toISOString();
  var row = [course, lab, file.getId(), name, bytes.length, at, caller.id];
  var idx = lcRowIndex(sh, course, lab);
  if (idx>0){
    var oldId = String(sh.getRange(idx,3).getValue()||'');
    sh.getRange(idx,1,1,LC_COLS.length).setValues([row]);
    if (oldId && oldId!==file.getId()){ try { DriveApp.getFileById(oldId).setTrashed(true); } catch(e){} }
  } else sh.appendRow(row);
  return { ok:true, item:{ course:course, lab:lab, fileId:file.getId(), name:name, size:bytes.length, updatedAt:at, by:String(caller.id) },
           downloadLocked:locked };
}
function doDeleteContent(p){
  var caller = callerOf(p);
  if (!isStaffU(caller)) return { ok:false, error:'forbidden' };
  var sh = sheetWith('LabContent', LC_COLS), idx = lcRowIndex(sh, p.course, p.lab);
  if (idx<0) return { ok:true };
  var oldId = String(sh.getRange(idx,3).getValue()||'');
  sh.deleteRow(idx);
  if (oldId){ try { DriveApp.getFileById(oldId).setTrashed(true); } catch(e){} }
  return { ok:true };
}

/* Chạy hàm này MỘT LẦN trong trình soạn Apps Script (chọn authorizeDrive → Run)
   để cấp quyền Google Drive trước khi deploy phiên bản mới. */
function authorizeDrive(){
  var f = contentFolder();
  UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields=user', { headers:{ Authorization:'Bearer '+ScriptApp.getOAuthToken() }, muteHttpExceptions:true });
  Logger.log('Thư mục nội dung bài học: ' + f.getUrl());
}


/* =====================================================================
   v14 — "HOÀN THÀNH" (trước khi nộp cuối kỳ)
   SV bấm Hoàn thành: status = 'done' (chưa nộp, chỉ xem). Bấm Sửa: về 'draft'.
   Nộp cuối kỳ vẫn nộp toàn bộ các bài như cũ.
   ===================================================================== */
function doSetDone(p){
  var caller = callerOf(p);
  if (!caller) return { ok:false, error:'forbidden' };
  var staff = isStaffU(caller);
  if (!staff && String(caller.groupId)!==String(p.groupId)) return { ok:false, error:'forbidden' };
  if (staff && !staffForGroup(p)) return { ok:false, error:'forbidden' };
  ensureCols('Reports', REPORT_EXTRA_COLS.concat(['doneAt','doneBy']));
  var cur = readSheetSkip('Reports', ['dataJSON','contribJSON','rawJSON']).filter(function(r){
    return String(r.groupId)===String(p.groupId) && r.course===p.course && Number(r.lab)===Number(p.lab); })[0];
  var nowD = nowDate();
  if (cur && reportLockedServer(cur, nowD)) return { ok:false, error:'locked' };
  if (cur && (cur.status==='returned')) return { ok:false, error:'returned' };
  var on = (p.done===true || String(p.done)==='true');
  if (on && (!cur || !cur.status || cur.status==='empty')) return { ok:false, error:'empty' };
  upsertReportRow(p.groupId, p.course, Number(p.lab), on
    ? { status:'done', doneAt:nowD.toISOString(), doneBy:String(caller.id) }
    : { status:'draft', doneAt:'', doneBy:'' });
  return { ok:true, status: on?'done':'draft', at:nowD.toISOString() };
}

/* v16: thầy sửa tay trong Google Sheets → xoá bộ nhớ tạm của bảng đó ngay
   (trigger đơn giản onEdit, tự chạy, không cần cài đặt). */
function onEdit(e){
  try {
    var name = e && e.range ? e.range.getSheet().getName() : null;
    bumpSheets(name ? [name] : null);
    if (!name || name==='Users') usersCacheClear();
  } catch(x){}
}


/* =====================================================================
   v17 — ĐIỂM TRỪ CÁ NHÂN
   GV trừ điểm từng sinh viên trong buổi thí nghiệm. Mỗi lần trừ 5 điểm vào cột
   "Thí nghiệm & xử lý số liệu" (thang 100) của đúng bài đó, kèm lý do và CLO
   (CLO5 hoặc CLO6). SV chỉ nhận được điểm trừ của chính mình.
   ===================================================================== */
var DED_COLS = ['id','studentId','classId','course','lab','no','reason','clo','by','at'];
function deductionsFor(caller, visClass){
  return readRows('Deductions', DED_COLS).filter(function(d){
    if (caller.role==='student') return String(d.studentId)===String(caller.id);
    return visClass[d.classId];
  }).map(function(d){
    return { id:String(d.id), studentId:String(d.studentId), classId:String(d.classId), course:d.course,
             lab:Number(d.lab), no:d.no===''?'':Number(d.no), reason:String(d.reason||''),
             clo:String(d.clo||'CLO5'), by:d.by||'', at:isoOrEmpty(d.at) };
  });
}
/* v18: trừ nhiều SV (cả nhóm) và nhiều lần trong một lời gọi.
   p.studentIds: JSON mảng mã SV (hoặc p.studentId cho 1 SV); p.count: số lần (1–10). */
function doAddDeduction(p){
  var caller = callerOf(p);
  var ids = parseJSONSafe(p.studentIds, null);
  if (!ids || !ids.length) ids = p.studentId ? [p.studentId] : [];
  if (!ids.length) return { ok:false, error:'bad-student' };
  var lab = Number(p.lab), clo = (p.clo==='CLO6') ? 'CLO6' : 'CLO5';
  var reason = String(p.reason||'').trim().slice(0,200);
  var count = Math.max(1, Math.min(10, Math.round(Number(p.count)||1)));
  if (!(lab>0) || !reason) return { ok:false, error:'bad-input' };
  var users = readSheet('Users'), rows = [], items = [], at = nowDate().toISOString();
  var no = (p.no===''||p.no==null) ? '' : Number(p.no);
  for (var i=0;i<ids.length;i++){
    var u = users.filter(function(z){ return String(z.id)===String(ids[i]); })[0];
    if (!u || u.role!=='student') return { ok:false, error:'bad-student' };
    var cls = classById(u.classId);
    if (!cls || !canManageClass(caller, cls)) return { ok:false, error:'forbidden' };
    for (var n=0;n<count;n++){
      var id = 'D' + Utilities.getUuid().slice(0,8);
      rows.push([id, u.id, cls.id, cls.course, lab, no, reason, clo, caller.id, at]);
      items.push({ id:id, studentId:String(u.id), classId:String(cls.id), course:cls.course, lab:lab, no:no, reason:reason, clo:clo, by:caller.id, at:at });
    }
  }
  var sh = sheetWith('Deductions', DED_COLS);
  sh.getRange(sh.getLastRow()+1, 1, rows.length, DED_COLS.length).setValues(rows);
  return { ok:true, items:items, item:items[0] };
}
function doDelDeduction(p){
  var caller = callerOf(p);
  var sh = sheetWith('Deductions', DED_COLS), last = sh.getLastRow();
  if (last < 2) return { ok:true };
  var v = sh.getRange(2,1,last-1,3).getValues();
  for (var i=0;i<v.length;i++){
    if (String(v[i][0])!==String(p.id)) continue;
    var cls = classById(v[i][2]);
    if (!cls || !canManageClass(caller, cls)) return { ok:false, error:'forbidden' };
    sh.deleteRow(i+2);
    return { ok:true };
  }
  return { ok:true };
}


/* =====================================================================
   v21 — GIẢNG VIÊN PHỤ
   Mỗi lớp có 1 GV phụ trách (teacherId) và có thể thêm GV phụ (cột coTeachers,
   danh sách mã GV ngăn bằng dấu phẩy). GV phụ có quyền như GV phụ trách trên
   lớp đó (dạy thế). Chỉ GV phụ trách hoặc admin được đổi danh sách GV phụ.
   ===================================================================== */
function coTeachersOf(c){
  return String((c && c.coTeachers) || '').split(/[,;\s]+/).filter(function(x){ return x; });
}
function doSetCoTeachers(p){
  var caller = callerOf(p), cls = classById(p.classId);
  if (!cls) return { ok:false, error:'no-class' };
  if (!(isAdminU(caller) || String(cls.teacherId||'')===String(caller.id))) return { ok:false, error:'forbidden' };
  var ids = parseJSONSafe(p.ids, []) || [], users = usersCached(), clean = [];
  ids.forEach(function(id){
    var u = users.filter(function(x){ return String(x.id)===String(id); })[0];
    if (u && (u.role==='teacher'||u.role==='admin') && String(u.id)!==String(cls.teacherId||'') && clean.indexOf(String(u.id))<0) clean.push(String(u.id));
  });
  var cols = ensureCols('Classes', ['coTeachers']);
  var row = findRowIndex('Classes', function(o){ return String(o.id)===String(cls.id); });
  if (row < 2) return { ok:false, error:'no-class' };
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Classes').getRange(row, cols.coTeachers).setValue(clean.join(','));
  return { ok:true, coTeachers:clean };
}
