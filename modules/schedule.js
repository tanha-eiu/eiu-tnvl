/* =====================================================================
   LỊCH BUỔI HỌC & LỘ TRÌNH XOAY VÒNG (giai đoạn 1)
   ---------------------------------------------------------------------
   File này được index.html nạp trước các bài thí nghiệm. Dùng chung các
   hàm của trang chính: DB, S, esc, ic, gasPost, showToast, updateToast,
   refreshAndRender, classOf, groupsOfClass, labsForCourse, reportOf,
   statusLabel, isStaff, hasSlots, thuName, openEditClass, goAdmin.

   Mô hình 15 buổi một đợt:
     • Buổi 1–2: lý thuyết, hệ thống không theo dõi (không lưu).
     • Buổi 3–12: 5 bài, mỗi bài 2 buổi liền nhau: làm TN rồi làm báo cáo.
     • Buổi 13: ôn thi (điểm danh) · 14: thi · 15: dự trữ thi lại.
     • Mẫu "bắt đầu buổi 4": buổi 3 là tổng quan thiết bị, các buổi sau
       lùi một bước (TN 4–13, ôn 14, thi 15).
   Mỗi tuần 2 buổi vào 2 thứ cố định của lớp (khung giờ khai ở Quản lý
   nhóm). GV nhập ngày buổi 3, hệ thống lấy lần lượt các ngày rơi vào 2 thứ
   đó. Nghỉ lễ: "Lùi 1 tuần" dời buổi đó và mọi buổi sau thêm 7 ngày.

   Xoay vòng lưu dạng { "<số buổi TN>": { "<mã nhóm>": <số bài> } }.
   Buổi báo cáo dùng bài của buổi TN ngay trước nó.
   ===================================================================== */

/* 5 loại buổi GV chọn được. Mã cũ (tq, thilai, nghi, lt) vẫn đọc được. */
var SESSION_KINDS = [
  ['tn','Làm thí nghiệm'],
  ['bc','Làm báo cáo'],
  ['on','Lý thuyết / ôn tập'],
  ['thi','Thi'],
  ['khac','Khác']
];
var KIND_LEGACY = { tq:'Tổng quan thiết bị', thilai:'Thi lại', nghi:'Nghỉ', lt:'Lý thuyết' };
var ATTEND_KINDS = {tq:true, tn:true, bc:true, on:true, lt:true};
function kindLabel(k){ var x=SESSION_KINDS.find(function(a){return a[0]===k;}); return x?x[1]:(KIND_LEGACY[k]||k||''); }
/* Sắp buổi theo thời gian; "no" là MÃ cố định của buổi (dữ liệu điểm danh, kỹ năng gắn theo mã),
   còn số buổi hiển thị (ord) là thứ tự theo ngày, bắt đầu từ 3 (buổi 1–2 lý thuyết). */
function sessCmp(a,b){ return (String(a.date||'9999')+String(a.start||'')).localeCompare(String(b.date||'9999')+String(b.start||'')) || (a.no-b.no); }
function sessOrd(cid,no){ var s=sessionsOfClass(cid).find(function(x){return Number(x.no)===Number(no);}); return s?s.ord:no; }

/* ---------- ngày tháng (chuỗi yyyy-mm-dd, tính theo giờ địa phương) ---------- */
function sdParse(s){ var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||'')); return m?new Date(+m[1],+m[2]-1,+m[3]):null; }
function sdFmt(d){ var p=function(n){return n<10?'0'+n:''+n;}; return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }
function sdAdd(s,n){ var d=sdParse(s); if(!d) return s; d.setDate(d.getDate()+n); return sdFmt(d); }
function sdVN(s){ var d=sdParse(s); if(!d) return '—'; var p=function(n){return n<10?'0'+n:''+n;}; return p(d.getDate())+'/'+p(d.getMonth()+1); }
/* Thứ kiểu Việt Nam: 2..7, Chủ nhật = 8. */
function sdThu(s){ var d=sdParse(s); if(!d) return 0; var w=d.getDay(); return w===0?8:w+1; }
function todayStr(){ return sdFmt(typeof srvNow==='function'?srvNow():new Date()); }  /* giờ máy chủ */

/* Danh sách loại buổi cho buổi 3..15 theo mẫu. */
function scheduleTemplate(tpl){
  var k=[];
  if(tpl==='b4'){ k.push('tq'); for(var i=0;i<5;i++){k.push('tn','bc');} k.push('on','thi'); }
  else          { for(var j=0;j<5;j++){k.push('tn','bc');} k.push('on','thi','thilai'); }
  return k; // 13 phần tử ứng với buổi 3..15 (tq/thilai đổi sang loại mới khi sinh buổi)
}

/* Sinh buổi 3..15: lấy lần lượt các ngày rơi vào thứ TN hoặc thứ BC của lớp,
   bắt đầu từ ngày buổi 3. Giờ lấy theo thứ của ngày đó. */
function generateSessions(c, firstDate, tpl){
  var kinds=scheduleTemplate(tpl), out=[], d=firstDate, guard=0;
  var lab=Number(c.labDay), rep=Number(c.repDay);
  while(out.length<kinds.length && guard<400){
    var t=sdThu(d);
    if(t===lab || t===rep){
      var k=kinds[out.length], isLab=(t===lab), note='';
      if(k==='tq'){ k='khac'; note='Tổng quan thiết bị'; }
      if(k==='thilai'){ k='thi'; note='Dự trữ thi lại'; }
      out.push({no:out.length+3, date:d,
                start:isLab?c.labStart:c.repStart, end:isLab?(c.labEnd||''):(c.repEnd||''),
                kind:k, attend:!!ATTEND_KINDS[k]||note==='Tổng quan thiết bị', note:note});
    }
    d=sdAdd(d,1); guard++;
  }
  return out;
}

/* Đề xuất xoay vòng: buổi TN thứ k (đếm từ 0), nhóm thứ i làm bài (i+k) mod số bài. */
function suggestRotation(c, sessions){
  var groups=sortedGroups(c.id), labs=labsForCourse(c.course), rot={};
  if(!labs.length) return rot;
  sessions.filter(function(s){return s.kind==='tn';}).forEach(function(s,k){
    var m={}; groups.forEach(function(g,i){ m[g.id]=labs[(i+k)%labs.length].no; });
    rot[String(s.no)]=m;
  });
  return rot;
}
function sortedGroups(cid){
  return groupsOfClass(cid).slice().sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'vi',{numeric:true}); });
}

/* Bài của một nhóm ở một buổi. Chỉ buổi làm thí nghiệm gắn bài; buổi báo cáo
   thì SV làm báo cáo bài nào cũng được. */
function labForSession(sessions, rot, groupId, no){
  var s=sessions.find(function(x){return Number(x.no)===Number(no);});
  if(!s || s.kind!=='tn') return null;
  var m=(rot||{})[String(s.no)]; if(!m) return null;
  var v=m[groupId]; return (v===undefined||v===null||v==='')?null:v;
}
function labTitle(course,no){
  var l=labsForCourse(course).find(function(x){return String(x.no)===String(no);});
  var mod=(typeof getLabModule==='function')?getLabModule(course,no):null;
  return 'Bài '+no+(mod?' – '+mod.title:(l?' – '+l.title:''));
}
function sessionsOfClass(cid){
  return DB.sessions.filter(function(s){return String(s.classId)===String(cid);})
    .map(function(s){ return {no:Number(s.no), date:s.date||'', start:s.start||'', end:s.end||'',
                              kind:s.kind||'', attend:(s.attend===true||s.attend==='TRUE'||s.attend==='true'), note:s.note||''}; })
    .sort(sessCmp).map(function(s,i){ s.ord=i+3; return s; });
}

/* ---------- giao diện: CSS riêng của module, chèn một lần ---------- */
(function(){
  if(document.getElementById('schCss')) return;
  var st=document.createElement('style'); st.id='schCss';
  st.textContent=[
  '.sch-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;}',
  '.sch-slot{font-size:13px;color:var(--ink-soft);}',
  '.sch-dirty{font-size:12px;color:var(--gold);}',
  '.sch-tbl{width:100%;border-collapse:collapse;font-size:14px;}',
  '.sch-tbl th{font-size:12px;font-weight:500;color:var(--ink-soft);text-align:left;padding:10px 12px;border-bottom:1px solid var(--line-soft);}',
  '.sch-tbl td{padding:8px 12px;border-bottom:1px solid var(--line-soft);vertical-align:middle;}',
  '.sch-tbl tr:last-child td{border-bottom:none;}',
  '.sch-tbl tr.sch-other td{color:var(--ink-soft);}',
  '.sch-tbl tr.sch-flag td{background:var(--gold-soft);}',
  '.sch-tbl .sch-no{font-weight:600;white-space:nowrap;width:70px;}',
  '.sch-tbl .sch-date{white-space:nowrap;width:150px;}',
  '.sch-tbl .sch-note{display:block;font-size:11px;color:var(--gold);}',
  '.sch-cell{border:1px solid transparent;background:transparent;border-radius:6px;padding:4px 6px;font-size:14px;cursor:pointer;}',
  '.sch-cell:hover{border-color:var(--line);background:var(--surface);}',
  '.sch-cell.dup{border-color:var(--gold-line);background:var(--gold-soft);}',
  '.sch-more{border:none;background:transparent;cursor:pointer;color:var(--ink-soft);font-size:18px;line-height:1;padding:2px 8px;border-radius:6px;}',
  '.sch-more:hover{background:var(--line-soft);color:var(--ink);}',
  '.sch-start{display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap;}',
  '.sc-head{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:14px;}',
  '.sc-cls{display:flex;flex-direction:column;gap:4px;}',
  '.sc-cls label{font-size:12px;color:var(--ink-soft);font-weight:600;text-transform:uppercase;letter-spacing:.03em;}',
  '.sc-cls select{min-width:240px;font-size:15px;font-weight:600;padding:9px 12px;border-radius:10px;}',
  '.sc-slots{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
  '.sc-slot{display:inline-flex;align-items:center;gap:7px;padding:6px 12px 6px 6px;border-radius:999px;background:color-mix(in srgb,var(--k) 12%,transparent);color:var(--ink);font-size:13px;font-weight:600;}',
  '.sc-slot b{background:var(--k);color:#fff;border-radius:999px;padding:3px 9px;font-size:12px;}',
  '.sc-slot i{font-style:normal;font-weight:500;color:var(--k);font-size:12px;}',
  '.sc-acts{margin-left:auto;display:flex;gap:8px;}',
  '.sc-empty-t{font-size:16px;font-weight:700;margin-bottom:12px;color:var(--ink);}',
  '.sc-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;}',
  '.sc-tile{background:var(--surface);border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;}',
  '.sc-tile .v{font-size:22px;font-weight:700;color:var(--ink);line-height:1.15;}',
  '.sc-tile .v small{font-size:14px;color:var(--ink-soft);font-weight:600;}',
  '.sc-tile .l{font-size:12.5px;color:var(--ink-soft);margin-top:3px;}',
  '.sc-tile.good .v{color:#2e7d32;} .sc-tile.warn .v{color:#ef6c00;} .sc-tile.bad .v{color:#c62828;}',
  '.sc-tile.bad{border-color:rgba(198,40,40,.4);background:rgba(198,40,40,.05);}',
  '.sc-bar{height:6px;border-radius:3px;background:var(--line-soft);margin-top:9px;overflow:hidden;}',
  '.sc-bar span{display:block;height:100%;background:#00897b;border-radius:3px;}',
  '.sc-panel{margin-bottom:16px;}',
  '.sc-panel .panel-head{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;}',
  '.sc-list{padding:4px 0 8px;}',
  '.sc-week{display:flex;align-items:center;gap:10px;padding:12px 18px 6px;font-size:12px;color:var(--ink-soft);}',
  '.sc-week span{font-weight:700;color:var(--ink);text-transform:uppercase;letter-spacing:.04em;}',
  '.sc-week::after{content:"";flex:1;height:1px;background:var(--line-soft);}',
  '.sc-row{display:flex;align-items:center;gap:14px;margin:4px 12px;padding:10px 12px;border-radius:12px;border:1px solid var(--line-soft);border-left:5px solid var(--k);background:var(--surface);}',
  '.sc-row:hover{box-shadow:0 2px 10px rgba(0,0,0,.06);}',
  '.sc-row.past{opacity:.55;}',
  '.sc-row.next,.sc-row.today{box-shadow:0 0 0 2px color-mix(in srgb,var(--k) 45%,transparent);}',
  '.sc-row.err{background:rgba(198,40,40,.05);}',
  '.sc-date{flex:none;width:58px;text-align:center;border-radius:10px;padding:6px 0;background:color-mix(in srgb,var(--k) 12%,transparent);}',
  '.sc-date b{display:block;font-size:15px;color:var(--k);}',
  '.sc-date span{font-size:12.5px;color:var(--ink);font-weight:600;}',
  '.sc-main{flex:1;min-width:0;}',
  '.sc-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
  '.sc-no{font-weight:700;color:var(--ink);font-size:14px;min-width:62px;}',
  '.sc-kind{border:none;border-radius:999px;padding:5px 26px 5px 12px;font-size:13px;font-weight:600;background-color:var(--k);color:#fff;cursor:pointer;}',
  '.sc-kind:disabled{cursor:default;opacity:1;}',
  '.sc-kind option{color:#222;background:#fff;}',
  '.sc-time{font-size:13px;color:var(--ink-soft);font-variant-numeric:tabular-nums;}',
  '.sc-tag{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--line-soft);color:var(--ink-soft);}',
  '.sc-tag.now{background:var(--k);color:#fff;}',
  '.sc-subl{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;align-items:center;}',
  '.sc-chip{display:inline-block;font-size:12px;font-weight:600;padding:2px 8px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);}',
  '.sc-sub{font-size:12.5px;color:var(--ink-soft);}',
  '.sc-note{font-size:12px;color:#8d6e00;background:rgba(255,193,7,.16);padding:2px 8px;border-radius:6px;}',
  '.sc-iss{font-size:12px;font-weight:600;padding:2px 8px;border-radius:6px;}',
  '.sc-iss.err{color:#c62828;background:rgba(198,40,40,.1);} .sc-iss.warn{color:#e65100;background:rgba(239,108,0,.12);} .sc-iss.info{color:var(--ink-soft);background:var(--line-soft);font-weight:500;}',
  '.sc-ops{flex:none;display:flex;gap:6px;}',
  '.sc-op{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line-soft);background:var(--surface);color:var(--ink-soft);border-radius:9px;padding:7px 10px;font-size:12.5px;font-weight:600;cursor:pointer;}',
  '.sc-op svg{width:15px;height:15px;}',
  '.sc-op:hover{border-color:var(--accent);color:var(--ink);}',
  '.sc-op.skip:hover{border-color:#ef6c00;color:#ef6c00;}',
  '.sc-rot{width:100%;border-collapse:collapse;font-size:14px;}',
  '.sc-rot th{font-size:12px;font-weight:600;color:var(--ink-soft);text-align:center;padding:10px 8px;border-bottom:1px solid var(--line-soft);white-space:nowrap;}',
  '.sc-rot th small{display:block;font-weight:500;font-size:11px;}',
  '.sc-rot th:first-child,.sc-rot td.g{text-align:left;padding-left:18px;}',
  '.sc-rot td{padding:7px 8px;border-bottom:1px solid var(--line-soft);text-align:center;}',
  '.sc-rot td.g{font-weight:700;white-space:nowrap;}',
  '.sc-lab{border:1.5px solid color-mix(in srgb,var(--c) 45%,transparent);background:color-mix(in srgb,var(--c) 13%,transparent);color:var(--c);font-weight:700;border-radius:8px;padding:5px 8px;font-size:13px;cursor:pointer;}',
  '.sc-lab option{color:#222;background:#fff;font-weight:500;}',
  '.sc-lab.dup{outline:2px solid #ffb300;outline-offset:1px;}',
  '.sc-legend{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:12px 18px;font-size:12.5px;color:var(--ink-soft);}',
  '.sc-lp{display:inline-flex;align-items:center;gap:6px;margin-right:10px;}',
  '.sc-save{position:sticky;bottom:12px;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:var(--surface);border:1px solid var(--line-soft);box-shadow:0 6px 20px rgba(0,0,0,.08);font-size:13.5px;color:var(--ink-soft);}',
  '.sc-save.on{border-color:#ef6c00;background:color-mix(in srgb,#ef6c00 7%,var(--surface));color:var(--ink);}',
  '.sc-mops{margin-top:6px;padding-top:12px;border-top:1px solid var(--line-soft);display:flex;flex-wrap:wrap;gap:8px;}',
  '.sc-mops .tiny{width:100%;}',
  '.sc-delb{color:#c62828!important;}',
  '.sg-form{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap;}',
  '.sg-pick>label{display:block;font-size:13px;color:var(--ink-soft);margin-bottom:6px;font-weight:500;}',
  '.sg-pick>div{display:flex;gap:8px;flex-wrap:wrap;}',
  '.sg-opt{display:flex;gap:8px;align-items:flex-start;padding:9px 12px;border:1.5px solid var(--line-soft);border-radius:10px;cursor:pointer;background:var(--surface);}',
  '.sg-opt:has(input:checked){border-color:var(--accent);background:var(--accent-soft);}',
  '.sg-opt input{margin-top:3px;}',
  '.sg-opt span{display:flex;flex-direction:column;}',
  '.sg-opt b{font-size:14px;color:var(--ink);}',
  '.sg-opt small{font-size:12px;color:var(--ink-soft);}',
  '.sg-prev{display:flex;flex-wrap:wrap;gap:5px;margin-top:14px;}',
  '.sg-b{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;padding:3px 9px 3px 3px;border-radius:999px;background:color-mix(in srgb,var(--k) 13%,transparent);color:var(--k);}',
  '.sg-b i{font-style:normal;background:var(--k);color:#fff;border-radius:999px;min-width:20px;text-align:center;padding:1px 5px;font-size:11px;}',
  '@media (max-width:900px){ .sc-sum{grid-template-columns:repeat(2,1fr);} }',
  '@media (max-width:640px){ .sc-acts{margin-left:0;} .sc-cls,.sc-cls select{width:100%;min-width:0;} .sc-row{flex-wrap:wrap;margin:4px 8px;gap:10px;} .sc-main{flex:1 1 calc(100% - 72px);} .sc-ops{width:100%;} .sc-op{flex:1;justify-content:center;} .sc-tile .v{font-size:18px;} .sc-week{padding:12px 12px 4px;} }',
  '.sch-ed{display:grid;grid-template-columns:110px 1fr;gap:8px 12px;align-items:center;margin-bottom:14px;padding-bottom:14px;border-bottom:1px solid var(--line-soft);}',
  '.sch-ed:last-of-type{border-bottom:none;}',
  '.sch-ed label{font-size:13px;color:var(--ink-soft);}',
  '.rt-next{display:flex;gap:18px;align-items:center;padding:16px 20px;}',
  '.rt-day{text-align:center;min-width:64px;padding-right:18px;border-right:1px solid var(--line-soft);}',
  '.rt-day .d{font-size:28px;font-weight:600;line-height:1.1;color:var(--ink);}',
  '.rt-day .s{font-size:12px;color:var(--ink-soft);}',
  '.rt-what{flex:1;min-width:0;}',
  '.rt-what .k{font-size:12px;color:var(--accent-text);font-weight:600;}',
  '.rt-what .t{font-size:16px;font-weight:600;color:var(--ink);}',
  '.rt-what .u{font-size:13px;color:var(--ink-soft);}',
  '.rt-acts{display:flex;flex-direction:column;gap:6px;align-items:stretch;}',
  '@media (max-width:640px){ .rt-next{flex-wrap:wrap;} .rt-acts{width:100%;flex-direction:row;} .rt-acts button{flex:1;} }',
  '.rt-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:8px;padding:0 20px 18px;}',
  '.rt-step{border:1px solid var(--line-soft);border-radius:10px;padding:10px 11px;background:var(--surface);display:flex;flex-direction:column;gap:4px;min-height:118px;}',
  '.rt-step.lab{cursor:pointer;}',
  '.rt-step.lab:hover{border-color:var(--accent-line);}',
  '.rt-step.cur{border:2px solid var(--accent);padding:9px 10px;}',
  '.rt-step.done .n::after{content:" \\2713";color:var(--green,#1a7f4b);}',
  '.rt-step.exam{border-style:dashed;border-color:var(--line);background:transparent;min-height:0;justify-content:center;}',
  '.rt-step .n{font-size:15px;font-weight:600;color:var(--ink);}',
  '.rt-step .tt{font-size:12px;color:var(--ink-soft);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
  '.rt-step .dt{font-size:12px;color:var(--ink-soft);}',
  '.rt-step .ft{margin-top:auto;display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:11.5px;}',
  '.rt-step .ft .status{padding:2px 8px;font-size:10.5px;}'
  ].join('\n');
  document.head.appendChild(st);
})();

/* Gom buổi thành các dòng: buổi TN đi kèm buổi BC ngay sau nó; buổi khác đứng riêng. */
function scheduleRows(ss){
  var rows=[];
  for(var i=0;i<ss.length;i++){
    var s=ss[i];
    if(s.kind==='tn'){
      var b=(ss[i+1]&&ss[i+1].kind==='bc')?ss[i+1]:null;
      rows.push({lab:true, idx:b?[i,i+1]:[i], tn:s, bc:b});
      if(b) i++;
    }else rows.push({lab:false, idx:[i], s:s});
  }
  return rows;
}
function offSlot(c,s){ var t=sdThu(s.date); return t!==Number(c.labDay)&&t!==Number(c.repDay); }

/* =====================================================================
   TAB "LỊCH HỌC" CỦA GIẢNG VIÊN — lịch tự do
   - Mỗi buổi 1 dòng, ngày giờ tuỳ ý (kể cả ngoài thứ cố định), nhóm theo tuần.
   - Thứ/giờ cố định của lớp chỉ dùng để GỢI Ý: tạo lịch ban đầu, "Nghỉ"
     (dồn các buổi sau sang ngày học kế tiếp), điền sẵn khi thêm buổi.
   - Chỉ buổi làm thí nghiệm gắn bài (bảng xoay vòng); buổi báo cáo thì SV
     làm báo cáo bài nào cũng được.
   - "no" là mã cố định của buổi; số buổi hiển thị = thứ tự theo ngày.
   - Buổi đã qua không dời, không đổi loại; buổi có dữ liệu không xoá được.
   ===================================================================== */
var SCH_KC={ tq:'#546e7a', tn:'#00897b', bc:'#3949ab', on:'#ef6c00', thi:'#d32f2f', thilai:'#ad1457', nghi:'#9e9e9e', lt:'#7b1fa2' };
var SCH_LABC=['#1e88e5','#43a047','#fb8c00','#8e24aa','#e53935','#00acc1','#6d4c41','#c0ca33'];
function schLabColor(course,no){
  var labs=labsForCourse(course), i=labs.findIndex(function(l){return String(l.no)===String(no);});
  return SCH_LABC[(i<0?0:i)%SCH_LABC.length];
}
function schSort(){ S.sch.sessions.sort(sessCmp); S.sch.sessions.forEach(function(s,i){ s.ord=i+3; }); }
/* Buổi đã có dữ liệu (điểm danh, báo vắng, học bù, kỹ năng) — không được xoá. */
function schHasData(cid,no){
  var m=function(arr,f){ return (arr||[]).some(function(r){ return String(r.classId||r.hostClassId)===String(cid) && Number(r[f])===Number(no); }); };
  return m(DB.attendance,'no') || m(DB.absences,'no') || m(DB.skillEvals,'no')
    || (DB.makeups||[]).some(function(r){ return (String(r.classId)===String(cid)&&Number(r.missedNo)===Number(no)) || (String(r.hostClassId)===String(cid)&&Number(r.hostNo)===Number(no)); })
    || (DB.attendance||[]).some(function(r){ return String(r.hostClassId)===String(cid) && Number(r.hostNo)===Number(no); });
}
function schLoad(cid){
  var c=classOf(cid);
  S.sch={ classId:cid, sessions:sessionsOfClass(cid),
          rotation:JSON.parse(JSON.stringify((c&&c.rotation)||{})),
          firstDate:(c&&c.firstDate)||'', dirty:false };
}
/* Ngày học kế tiếp / trước đó của lớp (rơi vào thứ TN hoặc thứ BC) + giờ của thứ đó. */
function schSlotAt(c,d){
  var t=sdThu(d), lab=Number(c.labDay), rep=Number(c.repDay);
  if(t===lab) return {date:d,start:c.labStart||'',end:c.labEnd||''};
  if(t===rep) return {date:d,start:c.repStart||'',end:c.repEnd||''};
  return null;
}
function schNextSlot(c,d){ for(var i=1;i<15;i++){ var x=schSlotAt(c,sdAdd(d,i)); if(x) return x; } return {date:sdAdd(d,7),start:'',end:''}; }
function schPrevSlot(c,d){ for(var i=1;i<15;i++){ var x=schSlotAt(c,sdAdd(d,-i)); if(x) return x; } return null; }
function schMoveTo(s,slot){ s.date=slot.date; if(slot.start){ s.start=slot.start; s.end=slot.end; } }

/* Cảnh báo cho từng buổi: chỉ những lỗi thật (thiếu ngày giờ, trùng giờ). */
function schIssues(c,ss){
  var out={}, add=function(i,m,lv){ (out[i]=out[i]||[]).push({m:m,lv:lv}); };
  ss.forEach(function(s,i){
    if(!s.date){ add(i,'Chưa có ngày','err'); return; }
    if(!s.start||!s.end){ add(i,'Chưa có giờ học','warn'); }
    else if(s.end<=s.start) add(i,'Giờ kết thúc trước giờ bắt đầu','err');
    ss.forEach(function(o,j){ if(j!==i && o.date===s.date && o.start && s.start && o.start<(s.end||'24:00') && s.start<(o.end||'24:00')) add(i,'Trùng giờ với buổi '+o.ord,'err'); });
  });
  return out;
}
function schWeekStart(d){ var t=sdThu(d); return sdAdd(d,-(t===8?6:t-2)); }

function renderSchedule(){
  var host=document.getElementById('adminBody');
  var classes=DB.classes.slice();
  if(!classes.length){ host.innerHTML='<div class="alert info">Chưa có lớp nào. Tạo lớp ở mục <b>Nhóm & lớp</b>.</div>'; return; }
  if(!S.sch || !classOf(S.sch.classId)) schLoad(classes[0].id);
  var c=classOf(S.sch.classId), st=S.sch, today=todayStr();
  schSort();

  var h='<div class="sc-head">';
  h+='<div class="sc-cls"><label>Lớp</label><select onchange="schPickClass(this.value)">';
  classes.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+' · '+esc(x.course)+'</option>'; });
  h+='</select></div>';
  if(hasSlots(c)){
    h+='<div class="sc-slots"><span class="sc-slot" style="--k:#1565c0"><b>'+thuShort(c.labDay)+'</b>'+esc(c.labStart)+(c.labEnd?'–'+esc(c.labEnd):'')+'</span>'
      +'<span class="sc-slot" style="--k:#1565c0"><b>'+thuShort(c.repDay)+'</b>'+esc(c.repStart)+(c.repEnd?'–'+esc(c.repEnd):'')+'</span>'
      +'<button class="btn-ghost btn-sm" onclick="openEditClass(\''+esc(c.id)+'\')">Đổi thời gian học</button></div>';
  }
  h+='<div class="sc-acts">';
  if(st.sessions.length) h+='<button class="btn-ghost btn-sm" onclick="schOpenGenerate()">⚡ Tạo lịch tự động</button>';
  h+='</div></div>';

  if(!hasSlots(c)){
    h+='<div class="alert warn">Lớp <b>'+esc(c.name)+'</b> chưa khai thời gian học hằng tuần. '
      +'<button class="btn-ghost btn-sm" onclick="openEditClass(\''+esc(c.id)+'\')">Khai thời gian học</button></div>';
    host.innerHTML=h; return;
  }
  if(!st.sessions.length){
    h+='<div class="panel"><div class="panel-body"><div class="sc-empty-t">Tạo lịch tự động cho lớp</div>'+schGenerateForm()
      +'<div style="margin-top:14px;"><button class="btn-primary" onclick="schGenerate()">Tạo lịch</button></div></div></div>';
    host.innerHTML=h; return;
  }

  var ss=st.sessions, issues=schIssues(c,ss);
  var past=ss.filter(function(s){return s.date&&s.date<today;}).length;
  var nextI=ss.findIndex(function(s){return s.date&&s.date>=today;});
  var nErr=0, nWarn=0; Object.keys(issues).forEach(function(k){ issues[k].forEach(function(x){ if(x.lv==='err')nErr++; else if(x.lv==='warn')nWarn++; }); });
  var last=ss[ss.length-1];

  /* thẻ tóm tắt */
  h+='<div class="sc-sum">';
  h+='<div class="sc-tile"><div class="v">'+past+'<small>/'+ss.length+'</small></div><div class="l">Buổi đã học</div><div class="sc-bar"><span style="width:'+Math.round(100*past/ss.length)+'%"></span></div></div>';
  h+='<div class="sc-tile"><div class="v">'+(nextI>=0?thuShort(sdThu(ss[nextI].date))+' '+sdVN(ss[nextI].date):'—')+'</div><div class="l">'+(nextI>=0?'Buổi tới: buổi '+ss[nextI].ord+' · '+kindLabel(ss[nextI].kind):'Đã học xong')+'</div></div>';
  h+='<div class="sc-tile"><div class="v">'+(last&&last.date?sdVN(last.date):'—')+'</div><div class="l">Kết thúc đợt (buổi '+(last?last.ord:'')+')</div></div>';
  h+='<div class="sc-tile'+(nErr?' bad':nWarn?' warn':' good')+'"><div class="v">'+(nErr?nErr+' lỗi':nWarn?nWarn+' lưu ý':'Ổn')+'</div><div class="l">'+(nErr?'Cần sửa trước khi lưu':nWarn?'Kiểm tra lại các dòng đánh dấu':'Lịch hợp lệ')+'</div></div>';
  h+='</div>';

  /* danh sách buổi theo tuần */
  h+='<div class="panel sc-panel"><div class="panel-head"><h3>Các buổi học</h3><span class="tiny muted" style="flex:1;">Đổi loại buổi ngay trên dòng · <b>Nghỉ</b> = buổi đó và các buổi sau dồn sang ngày học kế tiếp</span>'
    +'<button class="btn-primary btn-sm" onclick="schAddOpen()">+ Thêm buổi</button></div><div class="sc-list">';
  var wk0=schWeekStart(ss[0].date||today), curWk=null;
  ss.forEach(function(s,i){
    var wk=s.date?schWeekStart(s.date):null;
    if(wk!==curWk){
      curWk=wk;
      var n=wk?Math.round((sdParse(wk)-sdParse(wk0))/604800000)+1:0;
      h+='<div class="sc-week"><span>Tuần '+(n||'?')+'</span>'+(wk?sdVN(wk)+' – '+sdVN(sdAdd(wk,6)):'')+'</div>';
    }
    var isPast=s.date&&s.date<today, isToday=s.date===today, k=SCH_KC[s.kind]||'#999', iss=issues[i]||[];
    var lv=iss.some(function(x){return x.lv==='err';})?'err':iss.some(function(x){return x.lv==='warn';})?'warn':'';
    h+='<div class="sc-row'+(isPast?' past':'')+(isToday?' today':'')+(i===nextI?' next':'')+(lv?' '+lv:'')+'" style="--k:'+k+'">';
    h+='<div class="sc-date"><b>'+(s.date?thuShort(sdThu(s.date)):'?')+'</b><span>'+sdVN(s.date)+'</span></div>';
    h+='<div class="sc-main"><div class="sc-top"><span class="sc-no">Buổi '+s.ord+'</span>';
    h+='<select class="sc-kind" onchange="schSetKind('+i+',this.value)"'+(isPast?' disabled':'')+'>';
    h+=schKindOptions(s.kind);
    h+='</select><span class="sc-time">'+esc(s.start||'')+(s.end?'–'+esc(s.end):'')+'</span>';
    if(s.attend) h+='<span class="sc-tag">Điểm danh</span>';
    if(isToday) h+='<span class="sc-tag now">Hôm nay</span>'; else if(i===nextI) h+='<span class="sc-tag now">Buổi tới</span>';
    if(isPast) h+='<span class="sc-tag">Đã qua</span>';
    h+='</div>';
    /* dòng phụ: bài theo nhóm / ghi chú / cảnh báo */
    var sub='';
    if(s.kind==='tn'){
      var rot=st.rotation[String(s.no)]||{};
      sortedGroups(c.id).forEach(function(g){ var v=rot[g.id];
        sub+='<span class="sc-chip" style="--c:'+(v!=null&&v!==''?schLabColor(c.course,v):'#bbb')+'">'+esc(g.name)+' · '+(v!=null&&v!==''?'B'+esc(v):'—')+'</span>'; });
    }
    if(s.note) sub+='<span class="sc-note">'+esc(s.note)+'</span>';
    iss.forEach(function(x){ sub+='<span class="sc-iss '+x.lv+'">'+esc(x.m)+'</span>'; });
    if(sub) h+='<div class="sc-subl">'+sub+'</div>';
    h+='</div><div class="sc-ops">';
    if(!isPast) h+='<button class="sc-op skip" title="Nghỉ buổi này — buổi '+s.ord+' và các buổi sau dồn sang ngày học kế tiếp" onclick="schSkip('+i+')">'
      +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span>Nghỉ</span></button>';
    h+='<button class="sc-op" title="Sửa ngày, giờ, ghi chú" onclick="schEdit('+i+')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg><span>Sửa</span></button>';
    h+='</div></div>';
  });
  h+='</div></div>';

  /* xoay vòng bài */
  h+=schRotationPanel(c);

  /* thanh lưu */
  if(st.dirty) h+='<div class="sc-save on"><span>'+(st.dirty?'Lịch có thay đổi chưa lưu':'Đã lưu')+(nErr?' · <b>'+nErr+' lỗi cần sửa</b>':'')+'</span>'
    +'<span style="flex:1"></span>'+(st.dirty?'<button class="btn-ghost btn-sm" onclick="schUndo()">Hoàn tác</button>':'')
    +'<button class="btn-primary" onclick="schSave()">Lưu lịch</button></div>';
  host.innerHTML=h;
}

function schRotationPanel(c){
  var st=S.sch, groups=sortedGroups(c.id), labs=labsForCourse(c.course);
  var tns=st.sessions.filter(function(s){return s.kind==='tn';});
  var h='<div class="panel sc-panel"><div class="panel-head"><h3>Xoay vòng bài</h3><span class="tiny muted">Hàng = nhóm, cột = buổi thí nghiệm. Hai buổi liền nhau cùng một bài = bài làm trong 2 buổi. Ô vàng: bài đã làm ở buổi trước nhưng không liền kề.</span></div>';
  if(!groups.length){ return h+'<div class="panel-body"><div class="alert info" style="margin:0;">Lớp chưa có nhóm.</div></div></div>'; }
  if(!tns.length){ return h+'<div class="panel-body"><div class="alert info" style="margin:0;">Chưa có buổi làm thí nghiệm nào.</div></div></div>'; }
  h+='<div class="panel-body flush" style="overflow-x:auto;"><table class="sc-rot"><thead><tr><th>Nhóm</th>';
  tns.forEach(function(s,k){ h+='<th>Lượt '+(k+1)+'<small>Buổi '+s.ord+' · '+sdVN(s.date)+'</small></th>'; });
  h+='</tr></thead><tbody>';
  groups.forEach(function(g){
    var seen={}, prev=null;
    h+='<tr><td class="g">'+esc(g.name)+'</td>';
    tns.forEach(function(s){
      var v=(st.rotation[String(s.no)]||{})[g.id], has=(v!==undefined&&v!==null&&v!==''), dup=has&&seen[String(v)]&&String(prev)!==String(v);
      if(has) seen[String(v)]=1; prev=has?v:null;
      h+='<td><select class="sc-lab'+(dup?' dup':'')+'" style="--c:'+(has?schLabColor(c.course,v):'#bbb')+'"'+(dup?' title="Nhóm đã làm bài này ở lượt trước"':'')
        +' onchange="schRot('+s.no+',\''+esc(g.id)+'\',this.value)"><option value="">—</option>';
      labs.forEach(function(l){ h+='<option value="'+esc(l.no)+'"'+(String(l.no)===String(v)?' selected':'')+'>Bài '+esc(l.no)+'</option>'; });
      h+='</select></td>';
    });
    h+='</tr>';
  });
  h+='</tbody></table></div><div class="sc-legend">';
  labs.forEach(function(l){ var m=(typeof getLabModule==='function')?getLabModule(c.course,l.no):null;
    h+='<span class="sc-lp"><span class="sc-chip" style="--c:'+schLabColor(c.course,l.no)+'">B'+esc(l.no)+'</span>'+esc(m?m.title:l.title)+'</span>'; });
  return h+'</div></div>';
}

function schGenerateForm(){
  return '<div class="sg-form">'
    +'<div class="field" style="margin:0;"><label>Ngày học buổi 3</label><input id="schFirst" type="date" value="'+esc(S.sch.firstDate)+'"></div>'
    +'<div class="sg-pick"><label>Buổi 3 là</label><div>'
    +'<label class="sg-opt"><input type="radio" name="schB3" id="schTn" checked onchange="schGenPreview()"><span><b>Làm thí nghiệm</b><small>TN · BC xen kẽ từ buổi 3</small></span></label>'
    +'<label class="sg-opt"><input type="radio" name="schB3" id="schTq" onchange="schGenPreview()"><span><b>Tổng quan thiết bị</b><small>TN · BC xen kẽ từ buổi 4</small></span></label>'
    +'</div></div></div>'
    +'<div class="sg-prev" id="schGenPrev">'+schGenPreviewHtml(false)+'</div>'
    +'<p class="tiny muted" style="margin:8px 0 0;">Các buổi được xếp lần lượt vào 2 thứ học cố định của lớp, kèm đề xuất xoay vòng bài. Tạo xong vẫn sửa, thêm, xoá hoặc cho nghỉ từng buổi tuỳ ý.</p>';
}
function schGenPreviewHtml(tq){
  var k=scheduleTemplate(tq?'b4':'b3'), h='';
  k.forEach(function(x,i){
    var kk=x==='tq'?'khac':x==='thilai'?'thi':x, lb=x==='tq'?'Tổng quan':x==='tn'?'TN':x==='bc'?'BC':x==='on'?'Ôn':x==='thilai'?'Thi lại':'Thi';
    h+='<span class="sg-b" style="--k:'+(SCH_KC[kk]||'#999')+'"><i>'+(i+3)+'</i>'+lb+'</span>';
  });
  return h;
}
function schGenPreview(){ var e=document.getElementById('schGenPrev'), t=document.getElementById('schTq'); if(e&&t) e.innerHTML=schGenPreviewHtml(t.checked); }
function schOpenGenerate(){
  var h='<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:520px;">';
  h+='<div class="modal-head"><h3>Tạo lịch tự động</h3><button onclick="closeModal()">×</button></div><div class="modal-body">';
  h+=schGenerateForm();
  var hasPast=S.sch.sessions.some(function(x){ return x.date && x.date<todayStr(); });
  h+='<div class="alert warn" style="margin:12px 0 0;">Lịch và bảng xoay vòng hiện tại sẽ bị thay thế.'+(hasPast?' <b>Lịch đã có buổi diễn ra</b> — điểm danh/kỹ năng cũ gắn theo mã buổi 3–15 sẽ được hiểu theo lịch mới.':'')+'</div>';
  h+='</div><div class="modal-foot"><button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="schGenerate(true)">Tạo lịch</button></div></div></div>';
  document.getElementById('modalHost').innerHTML=h;
}
function schPickClass(cid){
  if(S.sch && S.sch.dirty && !confirm('Lịch đang có thay đổi chưa lưu. Bỏ thay đổi và chuyển lớp?')){ renderSchedule(); return; }
  schLoad(cid); renderSchedule();
}
function schUndo(){ if(confirm('Bỏ mọi thay đổi chưa lưu?')){ schLoad(S.sch.classId); renderSchedule(); } }
function schGenerate(fromModal){
  var c=classOf(S.sch.classId), d=document.getElementById('schFirst').value, tq=document.getElementById('schTq').checked;
  if(!d){ alert('Chọn ngày học buổi 3.'); return; }
  if(Number(c.labDay)===Number(c.repDay)){ alert('Hai buổi học trong tuần đang trùng thứ. Sửa thời gian học của lớp trước.'); return; }
  var t=sdThu(d);
  if(t!==Number(c.labDay)&&t!==Number(c.repDay)&&!confirm(sdVN(d)+' là '+thuName(t).toLowerCase()+', không phải thứ học của lớp. Lịch sẽ bắt đầu từ ngày học gần nhất sau đó. Tiếp tục?')) return;
  S.sch.firstDate=d;
  S.sch.sessions=generateSessions(c,d,tq?'b4':'b3');
  S.sch.rotation=suggestRotation(c,S.sch.sessions);
  S.sch.dirty=true;
  if(fromModal) closeModal();
  renderSchedule();
}
function schRot(no,gid,v){
  var k=String(no); if(!S.sch.rotation[k]) S.sch.rotation[k]={};
  if(v==='') delete S.sch.rotation[k][gid];
  else S.sch.rotation[k][gid]=(/^-?\d+$/.test(v)?parseInt(v,10):v);
  S.sch.dirty=true; renderSchedule();
}
function schKindOptions(cur){
  var h='', has=SESSION_KINDS.some(function(x){return x[0]===cur;});
  if(cur && !has) h+='<option value="'+esc(cur)+'" selected>'+esc(kindLabel(cur))+'</option>';
  SESSION_KINDS.forEach(function(x){ h+='<option value="'+x[0]+'"'+(x[0]===cur?' selected':'')+'>'+x[1]+'</option>'; });
  return h;
}
/* Thêm buổi (buổi bù, buổi thêm) — ngày giờ tuỳ ý, gợi ý ngày học kế tiếp sau buổi cuối. */
function schAddOpen(){
  var c=classOf(S.sch.classId), ss=S.sch.sessions, last=ss[ss.length-1];
  var sug=last&&last.date?schNextSlot(c,last.date):{date:todayStr(),start:c.labStart||'',end:c.labEnd||''};
  var h='<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:480px;">';
  h+='<div class="modal-head"><h3>Thêm buổi</h3><button onclick="closeModal()">×</button></div><div class="modal-body"><div class="sch-ed">';
  h+='<label>Loại buổi</label><select id="adk">'+schKindOptions('tn')+'</select>';
  h+='<label>Ngày</label><input id="add" type="date" value="'+esc(sug.date)+'">';
  h+='<label>Giờ</label><div style="display:flex;gap:6px;align-items:center;"><input id="ada" type="time" value="'+esc(sug.start)+'"> – <input id="adb" type="time" value="'+esc(sug.end)+'"></div>';
  h+='<label>Điểm danh</label><label style="display:flex;gap:8px;align-items:center;color:var(--ink);"><input id="adx" type="checkbox" checked> Có điểm danh</label>';
  h+='<label>Ghi chú</label><input id="adn" value="Buổi bù" placeholder="VD: buổi bù, buổi thêm">';
  h+='</div><p class="tiny muted" style="margin:0;">Ngày gợi ý là ngày học kế tiếp sau buổi cuối; có thể chọn bất kỳ ngày nào.</p></div>';
  h+='<div class="modal-foot"><button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="schAddApply()">Thêm</button></div></div></div>';
  document.getElementById('modalHost').innerHTML=h;
}
function schAddApply(){
  var c=classOf(S.sch.classId), g=function(x){return document.getElementById('ad'+x);};
  if(!g('d').value){ alert('Chọn ngày.'); return; }
  var no=S.sch.sessions.reduce(function(m,x){return Math.max(m,Number(x.no)||0);},2)+1;
  var k=g('k').value;
  var s={no:no, date:g('d').value, start:g('a').value, end:g('b').value, kind:k, attend:g('x').checked, note:g('n').value.trim()};
  S.sch.sessions.push(s); schSort();
  if(k==='tn') S.sch.rotation[String(no)]=suggestRotation(c,S.sch.sessions)[String(no)]||{};
  S.sch.dirty=true; closeModal(); renderSchedule();
  showToast('Đã thêm buổi '+s.ord+' ('+sdVN(s.date)+'). Bấm Lưu lịch để áp dụng.','success');
}
function schDelete(i){
  var s=S.sch.sessions[i];
  if(schHasData(S.sch.classId,s.no)){ alert('Buổi '+s.ord+' đã có dữ liệu (điểm danh, báo vắng, học bù hoặc đánh giá kỹ năng) nên không xoá được. Có thể đổi loại thành "Khác" và bỏ điểm danh.'); return; }
  if(!confirm('Xoá buổi '+s.ord+' ('+sdVN(s.date)+')? Các buổi sau tự đánh số lại.')) return;
  S.sch.sessions.splice(i,1); delete S.sch.rotation[String(s.no)];
  S.sch.dirty=true; closeModal(); renderSchedule();
}
/* Đổi loại buổi. Buổi trở thành TN nhận xoay vòng của lượt tương ứng. */
function schSetKind(i,k){
  var c=classOf(S.sch.classId), s=S.sch.sessions[i], was=s.kind;
  if(k===was) return;
  if(s.date && s.date<todayStr()){ renderSchedule(); return; }   /* buổi đã qua: không đổi loại */
  s.kind=k; s.attend=!!ATTEND_KINDS[k];
  if(was==='tn') delete S.sch.rotation[String(s.no)];
  if(k==='tn' && !S.sch.rotation[String(s.no)]) S.sch.rotation[String(s.no)]=suggestRotation(c,S.sch.sessions)[String(s.no)]||{};
  S.sch.dirty=true; renderSchedule();
}
/* Nghỉ buổi i: buổi i và mọi buổi sau lùi sang ngày học kế tiếp (giữ nguyên khoảng nghỉ lễ nếu có). */
function schSkip(i){
  var c=classOf(S.sch.classId), ss=S.sch.sessions, s=ss[i], old=s.date, lastOld=ss[ss.length-1].date;
  var preview=schNextSlot(c,ss[ss.length-1].date).date;
  if(!confirm('Nghỉ '+thuName(sdThu(old)).toLowerCase()+' '+sdVN(old)+'?\n\nNội dung buổi '+s.ord+' và '+(ss.length-1-i)+' buổi sau dồn sang ngày học kế tiếp (buổi bù thêm vào cuối).\nKết thúc đợt: '+sdVN(lastOld)+' → '+sdVN(preview)+'.')) return;
  for(var j=ss.length-1;j>=i;j--) schMoveTo(ss[j], schNextSlot(c,ss[j].date));
  s.note=(s.note?s.note+'; ':'')+'Nghỉ '+sdVN(old);
  S.sch.dirty=true; renderSchedule();
}
/* Kéo buổi i và các buổi sau sớm lên 1 buổi (ngược với Nghỉ). */
function schPull(i){
  var c=classOf(S.sch.classId), ss=S.sch.sessions, today=todayStr(), plan=[];
  for(var j=i;j<ss.length;j++){ var p=schPrevSlot(c,ss[j].date); if(!p){ alert('Không tìm được ngày học trước đó.'); return; } plan.push(p); }
  if(plan[0].date<today){ alert('Không kéo sớm được: ngày mới của buổi '+ss[i].no+' đã qua.'); return; }
  if(i>0 && ss[i-1].date && plan[0].date<=ss[i-1].date){ alert('Không kéo sớm được: trùng hoặc trước buổi '+ss[i-1].ord+'. Hãy sửa ngày buổi trước.'); return; }
  plan.forEach(function(p,k){ schMoveTo(ss[i+k],p); });
  S.sch.dirty=true; closeModal(); renderSchedule();
}
function schShift(i){
  var s=S.sch.sessions[i];
  if(!confirm('Dời buổi '+s.ord+' và mọi buổi sau thêm 7 ngày?')) return;
  for(var j=i;j<S.sch.sessions.length;j++) S.sch.sessions[j].date=sdAdd(S.sch.sessions[j].date,7);
  if(!s.note) s.note='Dời 1 tuần';
  S.sch.dirty=true; closeModal(); renderSchedule();
}
/* Hộp sửa 1 buổi */
function schEdit(i){
  var s=S.sch.sessions[i], isPast=s.date&&s.date<todayStr();
  var h='<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:500px;">';
  h+='<div class="modal-head"><h3>Buổi '+s.ord+' · '+kindLabel(s.kind)+'</h3><button onclick="closeModal()">×</button></div><div class="modal-body">';
  h+='<div class="sch-ed">';
  h+='<label>Loại buổi</label><select id="edk"'+(isPast?' disabled title="Buổi đã qua — không đổi loại"':'')+'>'+schKindOptions(s.kind)+'</select>';
  h+='<label>Ngày</label><input id="edd" type="date" value="'+esc(s.date)+'">';
  h+='<label>Giờ</label><div style="display:flex;gap:6px;align-items:center;"><input id="eda" type="time" value="'+esc(s.start)+'"> – <input id="edb" type="time" value="'+esc(s.end)+'"></div>';
  h+='<label>Điểm danh</label><label style="display:flex;gap:8px;align-items:center;color:var(--ink);"><input id="edx" type="checkbox"'+(s.attend?' checked':'')+'> Có điểm danh</label>';
  h+='<label>Ghi chú</label><input id="edn" value="'+esc(s.note)+'" placeholder="VD: dạy bù, đổi phòng…">';
  h+='</div>';
  h+='<div class="sc-mops"><div class="tiny muted" style="margin-bottom:6px;">Dời buổi này cùng mọi buổi sau (theo thứ học cố định):</div>';
  if(!isPast){
    h+='<button class="btn-ghost btn-sm" onclick="closeModal();schSkip('+i+')">Lùi 1 buổi (nghỉ buổi này)</button>';
    h+='<button class="btn-ghost btn-sm" onclick="schShift('+i+')">Lùi 1 tuần</button>';
    h+='<button class="btn-ghost btn-sm" onclick="schPull('+i+')">Kéo sớm 1 buổi</button>';
  } else h+='<span class="tiny muted">Buổi đã qua — không dời được.</span>';
  h+='</div>';
  if(!isPast) h+='<div class="sc-mops"><button class="btn-ghost btn-sm sc-delb" onclick="schDelete('+i+')">Xoá buổi này</button></div>';
  h+='</div><div class="modal-foot"><button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="schApplyEdit('+i+')">Xong</button></div></div></div>';
  document.getElementById('modalHost').innerHTML=h;
}
function schApplyEdit(i){
  var s=S.sch.sessions[i], g=function(x){return document.getElementById('ed'+x);};
  var k=g('k').value;
  s.date=g('d').value; s.start=g('a').value; s.end=g('b').value; s.note=g('n').value.trim();
  var att=g('x').checked; closeModal();
  if(k!==s.kind){ schSetKind(i,k); } else { s.attend=att; S.sch.dirty=true; renderSchedule(); }
}
/* tương thích tên cũ */
function schEditRow(ri){ var r=scheduleRows(S.sch.sessions)[ri]; if(r) schEdit(r.idx[0]); }

function schSave(){
  var st=S.sch, bad=st.sessions.filter(function(s){return !s.date;});
  if(bad.length){ alert('Buổi '+bad.map(function(s){return s.no;}).join(', ')+' chưa có ngày.'); return; }
  var iss=schIssues(classOf(st.classId),st.sessions), errs=[];
  Object.keys(iss).forEach(function(i){ iss[i].forEach(function(x){ if(x.lv==='err') errs.push('Buổi '+st.sessions[i].no+': '+x.m); }); });
  if(errs.length && !confirm('Lịch còn lỗi:\n• '+errs.join('\n• ')+'\n\nVẫn lưu?')) return;
  var btn=document.querySelector('#adminBody .sc-save .btn-primary'); if(btn){btn.disabled=true;btn.textContent='Đang lưu…';}
  var tId=showToast('Đang lưu lịch…','loading');
  gasPost('saveSchedule',{classId:st.classId, firstDate:st.firstDate,
                          sessions:JSON.stringify(st.sessions), rotation:JSON.stringify(st.rotation)})
    .then(function(res){
      if(!res||!res.ok){
        updateToast(tId, res&&res.error==='forbidden'?'Lớp này không thuộc quyền của bạn.':
                         res&&res.error==='has-data'?'Không lưu: có buổi bị xoá nhưng đã có dữ liệu điểm danh/kỹ năng. Bấm Hoàn tác hoặc thêm lại buổi đó.':
                         res&&res.error==='unknown-action'?'Máy chủ chưa cập nhật (cần Code.gs v7).':'Không lưu được — thử lại.','error');
        if(btn){btn.disabled=false;btn.textContent='Lưu lịch';} return;
      }
      updateToast(tId,'Đã lưu lịch.','success');
      var cid=st.classId;
      refreshAndRender(function(){ schLoad(cid); goAdmin('schedule'); });
    })
    .catch(function(err){ updateToast(tId,'Không kết nối được máy chủ.','error'); console.error(err); if(btn){btn.disabled=false;btn.textContent='Lưu lịch';} });
}

/* =====================================================================
   LỘ TRÌNH TRÊN TRANG SINH VIÊN
   Thẻ "buổi tới" + dải các bài theo thứ tự của nhóm. Bấm ô bài để mở báo
   cáo. Trả về '' nếu lớp chưa có lịch (trang chính khi đó giữ bảng cũ).
   ===================================================================== */
function studentRouteCard(g){
  var c=classOf(g.classId); if(!c) return '';
  var ss=sessionsOfClass(c.id); if(!ss.length) return '';
  var rot=c.rotation||{}, today=todayStr(), published=(typeof gradesVisible==='function')&&gradesVisible();
  var ms=membersOf(g.id);
  /* buổi tới: buổi hôm nay chưa tan, hoặc buổi đầu tiên sau hôm nay */
  var nowHM=(typeof srvHM==='function')?srvHM():'00:00';
  var next=ss.find(function(s){ return s.kind!=='nghi' && (s.date>today || (s.date===today && (!s.end || nowHM<s.end))); });
  var labNo=function(v){ return (typeof v==='number')?v:(isFinite(Number(v))?Number(v):v); };
  var shortTitle=function(no){
    var mod=(typeof getLabModule==='function')?getLabModule(g.course,no):null;
    var l=labsForCourse(g.course).find(function(x){return String(x.no)===String(no);});
    return mod?mod.title:(l?l.title:'');
  };

  /* --- thẻ buổi tới --- */
  var h='<div class="panel">';
  if(next){
    var d=sdParse(next.date), lab=labForSession(ss,rot,g.id,next.no);
    var what=kindLabel(next.kind)+(lab!==null?' Bài '+lab:'');
    h+='<div class="rt-next"><div class="rt-day"><div class="s">'+thuName(sdThu(next.date))+'</div><div class="d">'+d.getDate()+'</div><div class="s">Tháng '+(d.getMonth()+1)+'</div></div>';
    h+='<div class="rt-what"><div class="k">'+(next.date===today?'Hôm nay':'Buổi tới')+(next.start?' · '+esc(next.start)+(next.end?'–'+esc(next.end):''):'')+'</div>';
    h+='<div class="t">'+esc(what)+'</div>'+(lab!==null?'<div class="u">'+esc(shortTitle(lab))+'</div>':'')
      +(next.kind==='bc'?'<div class="u">Làm báo cáo của bài bất kỳ chưa nộp</div>':'')+(next.note?'<div class="u">'+esc(next.note)+'</div>':'')+'</div>';
    var inWin=next.kind==='tn' && next.date===today && nowHM>=next.start && nowHM<next.end;
    h+='<div class="rt-acts">';
    if(lab!==null && inWin && getLabModule(g.course,lab)) h+='<button class="btn-primary" onclick="S.openRawAfterLoad=true;goReport('+JSON.stringify(labNo(lab))+')">Nhập số liệu thô</button>';
    else if(lab!==null && getLabModule(g.course,lab)) h+='<button class="btn-ghost" onclick="goReport('+JSON.stringify(labNo(lab))+')">Mở báo cáo →</button>';
    h+='</div>';
    h+='</div>';
  }else{
    h+='<div class="rt-next"><div class="rt-what"><div class="t">Đã qua toàn bộ các buổi của đợt học</div></div></div>';
  }

  /* --- dải các bài --- */
  var curTn=null;
  if(next){
    /* bài đang làm: buổi tới là TN thì bài của buổi đó, không thì bài của buổi TN gần nhất trước đó */
    var ni=ss.indexOf(next), nl=null;
    for(var q=ni;q>=0 && nl===null;q--) nl=labForSession(ss,rot,g.id,ss[q].no);
    if(nl!==null) curTn=String(nl);
  }
  var placed={};
  h+='<div class="rt-steps">';
  /* mỗi bài 1 ô, theo ngày buổi TN đầu tiên của nhóm; thêm các buổi thi/ôn */
  var steps=[], byLab={};
  ss.forEach(function(x){
    if(x.kind==='tn'){
      var v=(rot[String(x.no)]||{})[g.id]; if(v===undefined||v===null||v==='') return;
      if(!byLab[String(v)]){ byLab[String(v)]={v:v,dates:[],last:x.date}; steps.push({lab:byLab[String(v)]}); }
      byLab[String(v)].dates.push(sdVN(x.date)); byLab[String(v)].last=x.date;
    } else if(x.kind==='on'||x.kind==='thi'){ steps.push({s:x}); }
  });
  steps.forEach(function(st){
    if(st.lab){ placed[String(st.lab.v)]=1; h+=labStep(st.lab.v, st.lab.dates.join(' · '), st.lab.last<today); }
    else h+='<div class="rt-step exam"><div class="n">'+(st.s.kind==='thi'?(st.s.note||'Thi'):kindLabel(st.s.kind))+'</div><div class="dt">'+sdVN(st.s.date)+'</div></div>';
  });
  /* bài chưa được xếp lượt nào vẫn phải hiện để SV mở được báo cáo */
  var rest=labsForCourse(g.course).filter(function(l){return !placed[String(l.no)];});
  rest.forEach(function(l){ h+=labStep(l.no,'chưa xếp lịch',false); });
  h+='</div></div>';
  return h;

  function labStep(no, dates, past){
    var n=labNo(no), r=ensureReport(g.id,g.course,n), can=!!getLabModule(g.course,n), mc=checkMembers(r);
    var ph=(typeof reportPhase==='function')?reportPhase(r,g):r.status;
    var cls='rt-step lab'+(curTn===String(no)?' cur':'')+(past&&r.status!=='empty'?' done':'');
    var foot;
    if(published && r.status==='graded' && r.grade!=null) foot='<b style="color:var(--accent-text);">'+fmt20(r.grade)+'/20</b>';
    else if(r.status==='empty'||!mc.listed.length) foot='<span class="muted">'+(r.status==='empty'?'':'chưa ghi tên')+'</span>';
    else foot='<span style="color:'+(mc.missing.length?'#c62828':'var(--ink-soft)')+';">'+mc.credited.length+'/'+ms.length+' tên</span>';
    return '<div class="'+cls+'"'+(can?' onclick="goReport('+JSON.stringify(n)+')"':' style="cursor:default;"')+'>'
      +'<div class="n">Bài '+esc(no)+'</div><div class="tt">'+esc(shortTitle(no))+'</div><div class="dt">'+dates+'</div>'
      +'<div class="ft"><span class="status '+ph+'">'+statusLabel(ph)+'</span>'+foot+'</div></div>';
  }
}
