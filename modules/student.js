/* =====================================================================
   GIAO DIỆN SINH VIÊN (thiết kế lại)
   Sáu tab:
     Tổng quan  — dashboard: buổi tới, tiến độ, hành trình 5 bài, kỹ năng, việc cần làm
     Lịch học   — các buổi theo tuần, buổi của tôi (bài, điểm danh)
     Số liệu    — nhập số liệu thô từng bài, ghi thẳng vào báo cáo (không cần mở báo cáo)
     Báo cáo    — các bài, mở báo cáo để viết, nộp cuối kỳ
     Bài học    — tài liệu PDF (content.js)
     Điểm danh  — điểm danh, báo vắng, học bù (attendance.js)
   Dùng chung hàm của trang chính: DB, S, esc, ic, groupOf, classOf, labsForCourse, ensureReport…
   ===================================================================== */
var SV_IC = {
  sum:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  prog:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  raw:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 15h9"/>',
  rep:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  learn:'<path d="M2 5a2 2 0 0 1 2-2h6v18H4a2 2 0 0 1-2-2zM22 5a2 2 0 0 0-2-2h-6v18h6a2 2 0 0 0 2-2z"/>',
  att:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/>'
};
function svIcon(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(SV_IC[k]||'')+'</svg>'; }
var SV_TABS=[['sum','Tổng quan'],['prog','Lịch học'],['raw','Số liệu'],['rep','Báo cáo'],['learn','Bài học'],['att','Điểm danh']];

function svTabBar(tab){
  var h='<nav class="svt">';
  SV_TABS.forEach(function(t){
    var badge='';
    if(t[0]==='att' && typeof openCheckinFor==='function'){ var op=openCheckinFor(S.user); if(op&&!op.done) badge='<i class="svt-dot"></i>'; }
    if(t[0]==='raw' && svRawOpenNow()) badge='<i class="svt-dot"></i>';
    h+='<button class="svt-b'+(tab===t[0]?' on':'')+'" onclick="svTab(\''+t[0]+'\')">'+svIcon(t[0])+'<span>'+t[1]+'</span>'+badge+'</button>';
  });
  return h+'</nav>';
}

/* ---------- dữ liệu dùng chung ---------- */
function svNum(v){ return (typeof v==='number')?v:(isFinite(Number(v))?Number(v):v); }
function svLabTitle(course,no){ var m=getLabModule(course,no), l=labsForCourse(course).find(function(x){return String(x.no)===String(no);}); return m?m.title:(l?l.title:''); }
function svNow(){ return {today:todayStr(), hm:(typeof srvHM==='function')?srvHM():'00:00'}; }
/* Các buổi TN của nhóm cho từng bài */
function svLabSessions(g){
  var c=classOf(g.classId), rot=(c&&c.rotation)||{}, out={};
  sessionsOfClass(g.classId).forEach(function(s){
    if(s.kind!=='tn') return;
    var v=(rot[String(s.no)]||{})[g.id]; if(v===undefined||v===null||v==='') return;
    (out[String(v)]=out[String(v)]||[]).push(s);
  });
  return out;
}
function svNextSession(g){
  var n=svNow();
  return sessionsOfClass(g.classId).find(function(s){ return s.kind!=='nghi' && (s.date>n.today || (s.date===n.today && (!s.end || n.hm<s.end))); })||null;
}
/* Bài đang mở nhập số liệu thô ngay lúc này (nếu có) */
function svRawOpenNow(){
  var g=groupOf(S.user&&S.user.groupId); if(!g || typeof rawInfo!=='function') return null;
  var labs=labsForCourse(g.course);
  for(var i=0;i<labs.length;i++){
    if(!rawKeysFor(g.course,labs[i].no).length) continue;
    var r=ensureReport(g.id,g.course,labs[i].no), ri=rawInfo(r,g,labs[i].no);
    if(ri.editable && (ri.state==='open'||ri.state==='reopened') && !isInGrading(r.status)) return labs[i].no;
  }
  return null;
}
function svRawState(g,lab){
  var keys=rawKeysFor(g.course,lab); if(!keys.length) return null;
  var r=ensureReport(g.id,g.course,lab), ri=rawInfo(r,g,lab);
  var filled=Math.min(Number(r.rawCount||0), keys.length);
  if(r.data && r.data.fields){ filled=keys.filter(function(k){ var v=r.data.fields[k]; return v!=null && String(v).trim()!==''; }).length; }
  if(isInGrading(r.status) && ri.state!=='confirmed') ri={keys:keys, editable:false, state:'submitted', msg:'Báo cáo đã nộp — số liệu chỉ xem.'};
  else if(r.status==='done' && ri.editable) ri={keys:keys, editable:false, state:'donelock', msg:'Bài đã bấm Hoàn thành. Muốn sửa số liệu, mở báo cáo và bấm Sửa.'};
  return {r:r, ri:ri, keys:keys, filled:filled};
}
function svDaysTo(d){ var a=sdParse(todayStr()), b=sdParse(d); return Math.round((b-a)/86400000); }
function svWhen(d){ var n=svDaysTo(d); return n===0?'Hôm nay':n===1?'Ngày mai':n>1?'Còn '+n+' ngày':''; }

/* =====================================================================
   1. TỔNG QUAN — dashboard
   ===================================================================== */
function svDashboard(g){
  var u=S.user, labs=labsForCourse(g.course), c=classOf(g.classId), n=svNow();
  var ss=sessionsOfClass(g.classId), next=svNextSession(g), labS=svLabSessions(g);
  var h='';

  /* --- hàng 1: buổi tới + vòng tiến độ --- */
  var past=ss.filter(function(s){ return s.date<n.today || (s.date===n.today && s.end && n.hm>=s.end); }).length;
  var pct=ss.length?Math.round(100*past/ss.length):0;
  h+='<div class="svd-row1">';
  h+='<div class="svd-next">';
  if(next){
    var lab=labForSession(ss,(c&&c.rotation)||{},g.id,next.no), d=sdParse(next.date);
    var act='';
    var op=(typeof openCheckinFor==='function')?openCheckinFor(u):null;
    if(op && !op.done) act='<button class="svd-cta" onclick="svTab(\'att\')">Điểm danh ngay</button>';
    else if(svRawOpenNow()!==null) act='<button class="svd-cta" onclick="svOpenRaw('+JSON.stringify(svNum(svRawOpenNow()))+')">Nhập số liệu thô</button>';
    else act='<button class="svd-cta ghost" onclick="svTab(\'prog\')">Xem lịch học</button>';
    h+='<div class="svd-cal"><span>'+thuName(sdThu(next.date))+'</span><b>'+d.getDate()+'</b><span>Tháng '+(d.getMonth()+1)+'</span></div>'
      +'<div class="svd-nx"><div class="svd-k">'+(svWhen(next.date)||'Buổi tới')+' · '+esc(next.start)+(next.end?'–'+esc(next.end):'')+' · Buổi '+next.ord+'</div>'
      +'<div class="svd-t">'+esc(kindLabel(next.kind))+(lab!==null?' · '+esc(labTag(g.course,lab)):'')+'</div>'
      +'<div class="svd-s">'+(lab!==null?esc(svLabTitle(g.course,lab)):next.kind==='bc'?'Làm báo cáo của bài bất kỳ chưa nộp':esc(next.note||''))+'</div>'+act+'</div>';
  }else{
    h+='<div class="svd-nx"><div class="svd-t">'+(ss.length?'Đã học xong toàn bộ các buổi':'Lớp chưa có lịch học')+'</div><div class="svd-s">'+(ss.length?'Theo dõi điểm và kết quả bên dưới.':'Lịch sẽ hiện khi giảng viên xếp lịch.')+'</div></div>';
  }
  h+='</div>';
  h+='<div class="svd-ring"><div class="svd-ringc" style="--p:'+pct+'"><b>'+past+'<small>/'+ss.length+'</small></b><span>buổi đã học</span></div>'
    +'<div class="svd-ringl">Tiến độ đợt học<b>'+pct+'%</b>'+(ss.length?'<span>Kết thúc '+sdVN(ss[ss.length-1].date)+'</span>':'')+'</div></div>';
  h+='</div>';

  /* --- hàng 2: thẻ số --- */
  var nSub=0, nGraded=0, nRaw=0, nRawTot=0, nRet=0, nWrite=0;
  labs.forEach(function(l){
    var r=ensureReport(g.id,g.course,l.no);
    if(isInGrading(r.status) || r.status==='done') nSub++;
    if(r.status==='draft') nWrite++;
    if(r.status==='graded') nGraded++;
    if(r.status==='returned') nRet++;
    var rs=svRawState(g,l.no); if(rs){ nRawTot++; if(rs.filled>=rs.keys.length*0.6 || rs.ri.state==='confirmed') nRaw++; }
  });
  var cfg=(typeof skCfg==='function')?skCfg():{skills:[]}, ev=(typeof skEvals==='function')?skEvals().filter(function(e){return e.studentId===u.id;}):[];
  var myAvg=null, clsAvg=null;
  if(ev.length){ var a=skAvg(ev), vals=cfg.skills.map(function(k){return a[k.id];}).filter(function(v){return v!=null;}); myAvg=vals.length?vals.reduce(function(x,y){return x+y;},0)/vals.length:null;
    var ca=(DB.skillEvals||[]).find(function(e){return e.classAvg;}); if(ca){ var cv=cfg.skills.map(function(k){return ca.levels[k.id];}).filter(function(v){return v!=null;}); clsAvg=cv.length?cv.reduce(function(x,y){return x+y;},0)/cv.length:null; } }
  var sm=(typeof attSummary==='function' && attSessions(u.classId).length)?attSummary(u.id,u.classId):null;
  h+='<div class="svd-kpi">';
  h+=svKpi('rep','#3949ab','Báo cáo đã hoàn thành',nSub+'<small>/'+labs.length+'</small>', nRet?nRet+' bài cần sửa':nGraded?nGraded+' bài đã chấm':nWrite?nWrite+' bài đang viết':'chưa viết bài nào', nSub/labs.length, 'rep');
  h+=svKpi('raw','#00897b','Số liệu đã lấy',nRaw+'<small>/'+(nRawTot||labs.length)+'</small>', 'bài đã có số liệu thô', nRawTot?nRaw/nRawTot:0, 'raw');
  h+=svKpi('sum','#7b1fa2','Kỹ năng TN', myAvg==null?'—':myAvg.toFixed(1)+'<small>/3</small>', myAvg==null?'chưa được đánh giá':(clsAvg!=null?'lớp TB '+clsAvg.toFixed(1):'thang 0–3'), myAvg==null?0:myAvg/3, null);
  h+=svKpi('att', sm&&sm.warn?'#c62828':'#ef6c00','Buổi vắng', sm?String(sm.absent):'—', sm?(sm.excused?sm.excused+' có phép · ':'')+sm.present+' buổi có mặt':'chưa có điểm danh', null, 'att');
  h+='</div>';

  /* --- hàng 3: hành trình 5 bài + việc cần làm --- */
  h+='<div class="svd-two">';
  h+='<div class="panel svd-panel"><div class="panel-head"><h3>Hành trình các bài thí nghiệm</h3></div><div class="svd-jr">';
  var published=gradesVisible();
  labs.forEach(function(l){
    var r=ensureReport(g.id,g.course,l.no), rs=svRawState(g,l.no), sl=labS[String(l.no)]||[];
    var tnDone=sl.length && sl.every(function(s){ return s.date<n.today || (s.date===n.today && n.hm>=s.end); });
    var tnNow=sl.some(function(s){ return s.date===n.today && n.hm>=s.start && n.hm<s.end; });
    var st=[
      {t:'Thí nghiệm', s:tnNow?'now':tnDone?'done':'', d:sl.length?sl.map(function(s){return sdVN(s.date);}).join(', '):'chưa xếp'},
      {t:'Số liệu', s:rs?((rs.ri.state==='confirmed'||rs.filled>=rs.keys.length*0.6)?'done':rs.ri.editable?'now':''):'done', d:rs?(rs.ri.state==='confirmed'?'GV đã xác nhận':rs.filled+'/'+rs.keys.length+' ô'):'—'},
      svFinStep(r, published)
    ];
    h+='<div class="svd-jl" onclick="'+(getLabModule(g.course,l.no)?'goReport('+JSON.stringify(svNum(l.no))+')':'')+'"><div class="svd-jn"><b>'+esc(labTag(g.course,l.no))+'</b><span>'+esc(svLabTitle(g.course,l.no))+'</span></div><div class="svd-js">';
    st.forEach(function(x,i){ h+='<div class="svd-st '+x.s+'"><i>'+(x.s==='done'?'✓':i+1)+'</i><span>'+x.t+'</span><em>'+esc(x.d)+'</em></div>'; });
    h+='</div></div>';
  });
  h+='</div></div>';
  h+='<div class="panel svd-panel"><div class="panel-head"><h3>Việc cần làm</h3></div><div class="svd-todo">'+svTodo(g)+'</div></div>';
  h+='</div>';

  /* --- hàng 4: kỹ năng --- */
  h+='<div class="panel svd-panel"><div class="panel-head"><h3>Kỹ năng thí nghiệm</h3><span class="note">thang 0–3 · đánh giá sau mỗi buổi thí nghiệm · không tính điểm</span></div>';
  if(!ev.length) h+='<div class="panel-body"><p class="muted" style="margin:0;">Giảng viên chưa đánh giá kỹ năng. Sau mỗi buổi thí nghiệm, kết quả sẽ hiện ở đây.</p></div>';
  else{
    var a2=skAvg(ev), ca2=(DB.skillEvals||[]).find(function(e){return e.classAvg;});
    h+='<div class="svd-sk"><div class="svd-skc"><canvas id="svRadar"></canvas></div><div class="svd-skb">';
    cfg.skills.forEach(function(k,i){
      var v=a2[k.id], cv=ca2?ca2.levels[k.id]:null;
      var seq=ev.filter(function(e){return e.levels&&e.levels[k.id]!=null;}).sort(function(x,y){return sessOrd(x.classId,x.no)-sessOrd(y.classId,y.no);}).map(function(e){return Number(e.levels[k.id]);});
      var trend=seq.length>1?(seq[seq.length-1]-seq[0]):0;
      h+='<div class="svd-skr"><div class="svd-skn"><b>'+skCode(k,i)+'</b>'+esc(k.name)+'</div>'
        +'<div class="svd-bar"><span style="width:'+(v==null?0:v/3*100)+'%;background:'+(v==null?'#ccc':v>=2.3?'#2e7d32':v>=1.5?'#ef8f00':'#d84315')+'"></span>'+(cv!=null?'<i style="left:'+(cv/3*100)+'%" title="Trung bình lớp '+cv.toFixed(1)+'"></i>':'')+'</div>'
        +'<div class="svd-skv">'+(v==null?'—':v.toFixed(1))+(trend>0?'<em class="up">▲</em>':trend<0?'<em class="dn">▼</em>':'')+'</div></div>';
    });
    h+='<div class="svd-skl"><span><i class="me"></i>Của tôi</span><span><i class="cl"></i>Vạch: trung bình lớp</span><span><em class="up">▲</em>/<em class="dn">▼</em> so với lần đầu</span></div></div></div>';
    var notes=ev.filter(function(e){return e.note;}).sort(function(x,y){return sessOrd(y.classId,y.no)-sessOrd(x.classId,x.no);}).slice(0,3);
    if(notes.length){ h+='<div class="svd-notes">'; notes.forEach(function(e){ h+='<div><b>Buổi '+sessOrd(e.classId,e.no)+'</b>'+esc(e.note)+'</div>'; }); h+='</div>'; }
    h+='<details class="svd-det"><summary>Xem đánh giá từng buổi</summary><div style="overflow-x:auto;">'+skStudentTable(u.id,u.classId)+'</div></details>';
    setTimeout(function(){ if(typeof skDrawRadar==='function') skDrawRadar('svRadar', cfg.skills, [{label:'Của tôi', data:a2}].concat(ca2?[{label:'Trung bình lớp', data:ca2.levels}]:[]), true); }, 0);
  }
  h+='</div>';

  /* --- hàng 5: điểm (khi GV đã công bố) --- */
  if(published){
    var gr=studentRubricScore(S.user);
    h+='<div class="svd-gradecard" onclick="svTab(\'grade\')"><div><span>Điểm báo cáo thí nghiệm</span><b class="gs-score '+gsBandCls(gr.score)+'">'+gsNum(gr.score)+'</b><em>/100 · đã chấm '+gr.labsGraded+'/'+gr.labsTotal+' bài</em></div><u>Xem chi tiết điểm →</u></div>';
  }
  return h;
}
/* Bước 3 "Hoàn thành": đang viết → hoàn thành (chưa nộp) → đã nộp / đã chấm */
function svFinStep(r, published){
  if(r.status==='returned') return {t:'Hoàn thành', s:'warn', d:'GV yêu cầu sửa'};
  if(r.status==='graded') return {t:'Hoàn thành', s:'done', d:published&&reportFullyGraded(r)?fmt(myLabScore(r.lab))+'/100':'đã chấm'};
  if(isInGrading(r.status)) return {t:'Hoàn thành', s:'done', d:'đã nộp'};
  if(r.status==='done') return {t:'Hoàn thành', s:'done', d:r.doneAt?sdVN(String(r.doneAt).slice(0,10)):'chưa nộp'};
  if(r.status==='draft') return {t:'Hoàn thành', s:'now', d:'đang viết'};
  return {t:'Hoàn thành', s:'', d:'chưa viết'};
}
function svKpi(icon,color,label,val,sub,frac,go){
  return '<div class="svd-k1'+(go?' go':'')+'" style="--c:'+color+'"'+(go?' onclick="svTab(\''+go+'\')"':'')+'>'
    +'<div class="svd-k1i">'+svIcon(icon)+'</div><div class="svd-k1b"><span>'+label+'</span><b>'+val+'</b><em>'+sub+'</em></div>'
    +(frac!=null?'<div class="svd-k1p"><i style="width:'+Math.round(Math.max(0,Math.min(1,frac))*100)+'%"></i></div>':'')+'</div>';
}
function svTodo(g){
  var u=S.user, items=[], labs=labsForCourse(g.course), ms=membersOf(g.id);
  var op=(typeof openCheckinFor==='function')?openCheckinFor(u):null;
  if(op && !op.done) items.push(['red','Điểm danh buổi đang diễn ra','svTab(\'att\')']);
  var rn=svRawOpenNow(); if(rn!==null) items.push(['teal','Nhập số liệu thô '+labTag(g.course,rn)+' trước khi hết giờ','svOpenRaw('+JSON.stringify(svNum(rn))+')']);
  labs.forEach(function(l){
    var r=ensureReport(g.id,g.course,l.no);
    if(r.status==='returned' && r.returnDeadline && new Date(r.returnDeadline)>new Date()) items.push(['red','Giảng viên yêu cầu sửa '+labTag(g.course,l.no)+(r.returnNote?': “'+(r.returnNote.length>70?r.returnNote.slice(0,68)+'…':r.returnNote)+'”':'')+' — nộp lại trước '+fmtDT(r.returnDeadline),'goReport('+JSON.stringify(svNum(l.no))+')']);
    if(r.status==='draft'){ var mc=checkMembers(r); if(mc.missing.length) items.push(['amber',labTag(g.course,l.no)+': ghi đủ họ tên thành viên ('+mc.credited.length+'/'+ms.length+')','goReport('+JSON.stringify(svNum(l.no))+')']); }
  });
  if(typeof attSessions==='function'){
    var regs={}; (DB.makeups||[]).forEach(function(m){ if(m.studentId===u.id) regs[m.missedNo]=1; });
    var miss=attSessions(u.classId).filter(function(s){ var st=attState(u.id,u.classId,s); return st.state==='absent' && !regs[s.no]; });
    if(miss.length) items.push(['amber','Đăng ký học bù cho '+miss.length+' buổi vắng','svTab(\'att\')']);
  }
  /* nhắc đọc trước cho buổi THÍ NGHIỆM sắp tới (kể cả khi buổi gần nhất là buổi báo cáo) */
  var c=classOf(g.classId), nn=svNow();
  var next=sessionsOfClass(g.classId).find(function(s){ return s.kind==='tn' && (s.date>nn.today || (s.date===nn.today && (!s.end || nn.hm<s.end))); })||null;
  if(next && typeof lcContentOf==='function'){
    var lab=labForSession(sessionsOfClass(g.classId),(c&&c.rotation)||{},g.id,next.no);
    if(lab!==null && lcContentOf(g.course,lab) && !(typeof lcIsRead==='function' && lcIsRead(g.course,lab))){
      var upd=typeof lcReadAt==='function' && lcReadAt(g.course,lab);   /* đã đọc bản cũ, GV vừa thay tài liệu */
      items.push(['blue',(upd?'Tài liệu '+labTag(g.course,lab)+' vừa được cập nhật — đọc lại':'Đọc trước nội dung '+labTag(g.course,lab))+' trước buổi thí nghiệm '+sdVN(next.date),'openLabContent(\''+esc(g.course)+'\',\''+esc(String(lab))+'\')']);
    }
  }
  var allSub=labs.every(function(l){var r=reportOf(g.id,g.course,l.no);return r&&isInGrading(r.status);});
  var cl=classOf(g.classId);
  if(!allSub && cl && cl.deadline){ var dd=new Date(cl.deadline); if(dd>new Date()) items.push(['gray','Hạn nộp báo cáo cuối kỳ: '+fmtDT(cl.deadline),'svTab(\'rep\')']); }
  if(!items.length) return '<div class="svd-empty">🎉 Không có việc nào đang chờ. Hẹn gặp ở buổi tới!</div>';
  return items.map(function(x){ return '<button class="svd-ti '+x[0]+'" onclick="'+x[2]+'"><i></i><span>'+esc(x[1])+'</span><b>›</b></button>'; }).join('');
}

/* =====================================================================
   2. LỊCH HỌC — các buổi theo tuần
   ===================================================================== */
function svTimeline(g){
  var c=classOf(g.classId), ss=sessionsOfClass(g.classId), n=svNow(), u=S.user;
  if(!ss.length) return '<div class="alert info">Lớp chưa có lịch học. Lịch sẽ hiện ở đây khi giảng viên xếp lịch.</div>';
  var rot=(c&&c.rotation)||{}, next=svNextSession(g);
  var past=ss.filter(function(s){ return s.date<n.today || (s.date===n.today && s.end && n.hm>=s.end); }).length;
  var h='<div class="svl-bar">';
  ss.forEach(function(s){ var p=s.date<n.today||(s.date===n.today&&s.end&&n.hm>=s.end);
    h+='<span class="'+(p?'p':'')+(next&&s.no===next.no?' nx':'')+'" style="--k:'+(SCH_KC[s.kind]||'#999')+'" title="Buổi '+s.ord+' · '+sdVN(s.date)+' · '+esc(kindLabel(s.kind))+'"></span>'; });
  h+='</div><div class="svl-cap"><b>'+past+'/'+ss.length+'</b> buổi đã học<span>'+['tn','bc','on','thi'].map(function(k){return '<em><i style="--k:'+SCH_KC[k]+'"></i>'+kindLabel(k)+'</em>';}).join('')+'</span></div>';
  h+='<div class="panel svl"><div class="svl-week"><span>Buổi 1–2</span>Học lý thuyết</div>';
  var wk0=schWeekStart(ss[0].date), cur=null;
  ss.forEach(function(s){
    var wk=schWeekStart(s.date);
    if(wk!==cur){ cur=wk; h+='<div class="svl-week"><span>Tuần '+(Math.round((sdParse(wk)-sdParse(wk0))/604800000)+1)+'</span>'+sdVN(wk)+' – '+sdVN(sdAdd(wk,6))+'</div>'; }
    var isPast=s.date<n.today||(s.date===n.today&&s.end&&n.hm>=s.end), isNow=s.date===n.today&&n.hm>=s.start&&n.hm<s.end;
    var lab=labForSession(ss,rot,g.id,s.no), k=SCH_KC[s.kind]||'#999';
    var att='';
    if(s.attend && typeof attSessionInfo==='function'){ var st=attState(u.id,u.classId,s);
      if(st.state==='present') att='<span class="svl-a ok">'+(st.level>0?ATT_LEVELS[st.level]:'Có mặt')+'</span>';
      else if(st.state==='absent') att='<span class="svl-a bad">'+(st.abs?'Vắng có phép':'Vắng')+'</span>';
      else if(st.state==='open') att='<button class="svl-a now" onclick="svTab(\'att\')">Điểm danh</button>'; }
    var act='';
    if(isNow && s.kind==='tn' && lab!==null && rawKeysFor(g.course,lab).length) act='<button class="btn-primary btn-sm" onclick="svOpenRaw('+JSON.stringify(svNum(lab))+')">Nhập số liệu</button>';
    h+='<div class="svl-r'+(isPast?' past':'')+(next&&next.no===s.no?' next':'')+'" style="--k:'+k+'">'
      +'<div class="svl-d"><b>'+thuShort(sdThu(s.date))+'</b><span>'+sdVN(s.date)+'</span></div>'
      +'<div class="svl-m"><div class="svl-t"><span class="svl-no">Buổi '+s.ord+'</span><span class="svl-k">'+esc(kindLabel(s.kind))+'</span>'
      +(next&&next.no===s.no?'<span class="svl-tag">'+(isNow?'Đang diễn ra':svWhen(s.date)||'Buổi tới')+'</span>':'')+'</div>'
      +'<div class="svl-s">'+esc(s.start)+(s.end?'–'+esc(s.end):'')
      +(lab!==null?' · <b>'+esc(labTag(g.course,lab))+'</b> '+esc(svLabTitle(g.course,lab)):s.kind==='bc'?' · làm báo cáo bài bất kỳ':'')
      +(s.note?' · <em>'+esc(s.note)+'</em>':'')+'</div></div>'
      +'<div class="svl-x">'+att+act+'</div></div>';
  });
  return h+'</div>';
}

/* =====================================================================
   3. SỐ LIỆU THÔ — nhập thẳng, không cần mở báo cáo
   ===================================================================== */
function svRawTab(g){
  var labs=labsForCourse(g.course), labS=svLabSessions(g);
  var h='<div class="svr-intro">'+svIcon('raw')+'<div><b>Nhập số liệu thô ngay tại phòng thí nghiệm</b><span>Số liệu nhập ở đây được ghi thẳng vào bảng của báo cáo — không phải nhập lại. Chỉ nhập được trong giờ buổi thí nghiệm, hoặc khi giảng viên mở lại.</span></div></div>';
  h+='<div class="svr-grid">';
  var any=false;
  labs.forEach(function(l){
    var rs=svRawState(g,l.no); if(!rs) return; any=true;
    var sl=labS[String(l.no)]||[], st=rs.ri.state, ed=rs.ri.editable;
    var tag={open:['go','Đang mở'],reopened:['go','GV mở lại'],confirmed:['ok','GV đã xác nhận'],auto:['lock','Đã khoá'],before:['wait','Chưa đến buổi'],donelock:['ok','Đã hoàn thành'],free:['free','Chưa xếp lịch'],submitted:['lock','Đã nộp']}[st]||['wait',''];
    var pct=Math.round(100*rs.filled/rs.keys.length);
    h+='<div class="svr-c '+tag[0]+'">'
      +'<div class="svr-h"><span class="svr-n">'+esc(labTag(g.course,l.no))+'</span><span class="svr-tag">'+tag[1]+'</span></div>'
      +'<div class="svr-t">'+esc(svLabTitle(g.course,l.no))+'</div>'
      +'<div class="svr-d">'+(sl.length?'Buổi TN: '+sl.map(function(s){return thuShort(sdThu(s.date))+' '+sdVN(s.date)+' '+s.start;}).join(' · '):'Chưa xếp buổi thí nghiệm')+'</div>'
      +'<div class="svr-p"><i style="width:'+pct+'%"></i></div><div class="svr-pc">'+rs.filled+'/'+rs.keys.length+' ô đã có số liệu</div>'
      +'<div class="svr-msg">'+esc(rs.ri.msg||'')+'</div>'
      +(ed?'<button class="btn-primary svr-btn" onclick="svOpenRaw('+JSON.stringify(svNum(l.no))+')">'+(rs.filled?'Tiếp tục nhập':'Nhập số liệu')+'</button>'
          :'<button class="btn-ghost svr-btn" onclick="rawView(\''+esc(g.id)+'\','+JSON.stringify(svNum(l.no))+')"'+(rs.filled?'':' disabled')+'>Xem số liệu</button>')
      +'</div>';
  });
  if(!any) h+='<div class="alert info">Các bài của môn này chưa cấu hình ô số liệu thô.</div>';
  return h+'</div>';
}
/* Mở form nhập nhanh, ẩn trang báo cáo phía sau; đóng form là lưu và quay lại tab Số liệu. */
function svOpenRaw(lab){
  S.rawOnly=true; S.openRawAfterLoad=true; S.svTab='raw';
  document.body.classList.add('raw-only');
  var ld=document.createElement('div'); ld.id='rawLoading'; ld.className='rs-bg'; ld.innerHTML='<div class="rs-load">Đang mở số liệu '+esc(labTag(null,lab))+'…</div>';
  document.body.appendChild(ld);
  goReport(lab);
  setTimeout(function(){ if(S.rawOnly && !document.getElementById('rawSheet')){ svRawOnlyEnd(); showToast('Chưa mở được form số liệu — đang hiện báo cáo.','error'); } }, 9000);
}
function svRawOnlyEnd(){ S.rawOnly=false; document.body.classList.remove('raw-only'); var x=document.getElementById('rawLoading'); if(x) x.remove(); }

/* =====================================================================
   4. BÁO CÁO — các bài, mở để viết; nộp cuối kỳ
   ===================================================================== */
function svReportsTab(g){
  var code=g.course, labs=labsForCourse(code), ms=membersOf(g.id), published=gradesVisible();
  var allSub=labs.every(function(l){var r=reportOf(g.id,code,l.no);return r&&isInGrading(r.status);});
  var h=deadlineBanner(g);
  if(allSub) h+='<div class="alert ok"><b>Đã nộp bài cuối kỳ.</b> Toàn bộ báo cáo đã khoá. Liên hệ giảng viên nếu cần mở lại.</div>';
  else h+='<div class="svb-tip">Chỉ thành viên có tên trong ô <b>Họ tên</b> của báo cáo được tính điểm bài đó.</div>';
  h+='<div class="svb-grid">';
  labs.forEach(function(l){
    var r=ensureReport(g.id,code,l.no), mod=getLabModule(code,l.no), mc=checkMembers(r);
    var ph=(typeof reportPhase==='function')?reportPhase(r,g):r.status;
    var grade=published && reportFullyGraded(r) ? fmt(myLabScore(l.no)) : null;
    h+='<div class="svb-c ph-'+ph+(mod?'':' off')+'"'+(mod?' onclick="goReport('+JSON.stringify(svNum(l.no))+')"':'')+'>'
      +'<div class="svb-top"><span class="svb-n">'+esc(labCode(g.course,l.no))+'</span><span class="status '+ph+'">'+statusLabel(ph)+'</span></div>'
      +'<div class="svb-t">'+esc(mod?mod.title:l.title)+'</div>'
      +(r.status==='returned'&&r.returnDeadline?'<div class="svb-ret">Nộp lại trước '+fmtDT(r.returnDeadline)+'</div>':'')
      +'<div class="svb-meta"><span'+(mc.listed.length&&mc.missing.length?' class="bad"':mc.listed.length?' class="ok"':'')+'>'+(mc.listed.length?mc.credited.length+'/'+ms.length+' tên':'chưa ghi tên')+'</span>'
      +'<span>'+(r.lastEditAt?'sửa '+fmtDT(r.lastEditAt):'chưa mở')+'</span></div>'
      +'<div class="svb-f">'+(grade?'<b>'+grade+'</b><small>/100</small>':r.status==='graded'?'<small>đã chấm · chưa công bố</small>':'<small>'+(mod?'Mở báo cáo →':'chưa có mẫu')+'</small>')+'</div>'
      +'</div>';
  });
  h+='</div>';
  if(!allSub){
    var past=isPastDeadline(g);
    h+='<div class="actionbar"><div class="spacer"></div><button class="btn-gold"'+(past?' disabled':'')+' onclick="confirmSubmitAll()">'+ic('send')+'Nộp báo cáo cuối kỳ ('+labs.length+' bài)</button></div>';
    h+='<p class="hint" style="text-align:right;">'+(past?'Đã quá hạn nộp.':'Nộp toàn bộ các bài cùng lúc · sau khi nộp không sửa được.')+'</p>';
  }
  return h;
}

/* ---------- Hoàn thành / Sửa (trước khi nộp cuối kỳ) ---------- */
function svMarkDone(){
  var g=groupOf(myGroupId()), r=ensureReport(g.id,g.course,S.lab), mc=checkMembers(r), lab=S.lab;
  var msg='Đánh dấu '+labTag(g.course,lab)+' là HOÀN THÀNH?\n\nBáo cáo chuyển sang chế độ chỉ xem (chưa nộp). Cần sửa thì bấm "Sửa".';
  if(mc.missing.length) msg+='\n\nLưu ý: chưa có tên '+mc.missing.map(function(m){return m.name;}).join(', ')+' trong báo cáo — những bạn này sẽ không được tính điểm.';
  if(!confirm(msg)) return;
  var go=function(){
    var tId=showToast('Đang cập nhật…','loading');
    gasPost('setDone',{groupId:g.id, course:g.course, lab:lab, done:true}).then(function(res){
      if(!res||!res.ok){ updateToast(tId, res&&res.error==='empty'?'Bài chưa có nội dung.':res&&res.error==='unknown-action'?'Máy chủ chưa cập nhật (cần Code.gs v14).':'Không cập nhật được — thử lại.','error'); return; }
      r.status='done'; r.doneAt=res.at; dirty=false;
      if(typeof rtMeta==='function') rtMeta(g.id,g.course,lab,{status:'done', at:res.at});
      updateToast(tId,'Đã đánh dấu '+labTag(g.course,lab)+' hoàn thành.','success');
      goReport(lab);
    }).catch(function(){ updateToast(tId,'Không kết nối được máy chủ.','error'); });
  };
  if(typeof dirty!=='undefined' && dirty){ var p=saveDraft(); if(p&&p.then) p.then(function(){ if(!dirty) go(); }); else go(); }
  else go();
}
function svUndone(){
  var g=groupOf(myGroupId()), r=ensureReport(g.id,g.course,S.lab), lab=S.lab;
  var tId=showToast('Đang mở lại để sửa…','loading');
  gasPost('setDone',{groupId:g.id, course:g.course, lab:lab, done:false}).then(function(res){
    if(!res||!res.ok){ updateToast(tId,'Không mở lại được — thử lại.','error'); return; }
    r.status='draft'; r.doneAt='';
    if(typeof rtMeta==='function') rtMeta(g.id,g.course,lab,{status:'draft', at:res.at||new Date().toISOString()});
    updateToast(tId,labTag(g.course,lab)+' trở lại trạng thái đang viết.','success');
    goReport(lab);
  }).catch(function(){ updateToast(tId,'Không kết nối được máy chủ.','error'); });
}
/* GV mở bài của một nhóm (từ tab Tiến độ) — CHỈ XEM, nội dung cập nhật trực tiếp. */
function staffOpenReport(gid, lab){
  var r=reportOf(gid,(groupOf(gid)||{}).course,lab);
  if(r && isInGrading(r.status)){ showSubDetail(gid,groupOf(gid).course,lab); return; }
  closeProgressChannel();
  S.asGroup=gid; S.gradeCtx=null;
  goReport(lab);
}
function staffBack(){ goAdmin('progress'); }

/* =====================================================================
   GV — TIẾN ĐỘ: hành trình từng bài của từng nhóm (giống trang SV)
   ===================================================================== */
function progJourneyBody(gs){
  var n=svNow(), h='';
  h+='<div class="pj-key"><span><i class="done">✓</i>Xong</span><span><i class="now">•</i>Đang làm</span><span><i class="warn">!</i>GV yêu cầu sửa</span><span><i></i>Chưa</span><span class="pj-on">● có người đang mở</span></div>';
  h+='<div class="pj-list">';
  gs.forEach(function(g){
    var cls=classOf(g.classId), labs=labsForCourse(g.course), labS=svLabSessions(g), ms=membersOf(g.id);
    var online=[], lastAt=null, nFin=0;
    var cells='';
    labs.forEach(function(l){
      var r=ensureReport(g.id,g.course,l.no), rs=svRawState(g,l.no), sl=labS[String(l.no)]||[];
      var tnDone=sl.length && sl.every(function(x){ return x.date<n.today || (x.date===n.today && n.hm>=x.end); });
      var tnNow=sl.some(function(x){ return x.date===n.today && n.hm>=x.start && n.hm<x.end; });
      var fin=svFinStep(r, true); if(fin.s==='done') nFin++;
      var st=[
        {t:'TN', s:tnNow?'now':tnDone?'done':''},
        {t:'Số liệu', s:rs?((rs.ri.state==='confirmed'||rs.filled>=rs.keys.length*0.6)?'done':rs.ri.editable?'now':''):'done'},
        {t:'Hoàn thành', s:fin.s}
      ];
      var on=(typeof progOnline==='function')?progOnline(g.id,g.course,l.no):[];
      on.forEach(function(x){ if(online.indexOf(x)<0) online.push(x); });
      if(r.lastEditAt && (!lastAt||new Date(r.lastEditAt)>new Date(lastAt))) lastAt=r.lastEditAt;
      var ph=(typeof reportPhase==='function')?reportPhase(r,g):r.status;
      var can=!!getLabModule(g.course,l.no);
      cells+='<button class="pj-cell'+(on.length?' live':'')+'"'+(can?' onclick="staffOpenReport(\''+esc(g.id)+'\','+JSON.stringify(svNum(l.no))+')"':' disabled')+' title="Mở báo cáo '+esc(labTag(g.course,l.no))+' của '+esc(g.name)+'">'
        +'<div class="pj-ch"><b>'+esc(labTag(g.course,l.no))+'</b>'+(on.length?'<span class="pj-on">●</span>':'')+'</div>'
        +'<div class="pj-dots">'+st.map(function(x){ return '<i class="'+x.s+'" title="'+x.t+'">'+(x.s==='done'?'✓':x.s==='warn'?'!':'')+'</i>'; }).join('<em></em>')+'</div>'
        +'<div class="pj-st"><span class="status '+ph+'">'+statusLabel(ph)+'</span></div>'
        +'<div class="pj-dt">'+(r.lastEditAt?fmtDT(r.lastEditAt):'—')+'</div></button>';
    });
    h+='<div class="pj-row"><div class="pj-g"><b>'+esc(g.name)+'</b><span>'+esc(cls?cls.name:'')+'</span>'
      +'<span>'+ms.length+' thành viên · '+nFin+'/'+labs.length+' bài xong</span>'
      +(online.length?'<span class="pj-live">'+online.map(function(x){return '<i>'+esc(x)+'</i>';}).join('')+'</span>':'<span class="muted">sửa cuối '+fmtDT(lastAt)+'</span>')+'</div>'
      +'<div class="pj-cells">'+cells+'</div></div>';
  });
  return h+'</div>';
}

/* ---------- CSS ---------- */
(function(){
  if(document.getElementById('svCss')) return;
  var st=document.createElement('style'); st.id='svCss';
  st.textContent=[
  /* thanh tab */
  '.svt{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;gap:6px;margin:6px 0 18px;padding:5px;border-radius:16px;background:var(--surface);border:1px solid var(--line-soft);}',
  '.svt-b{position:relative;display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 4px;white-space:nowrap;min-width:0;border:none;border-radius:12px;background:transparent;color:var(--ink-soft);font-size:14px;font-weight:600;cursor:pointer;}',
  '.svt-b svg{width:19px;height:19px;flex:none;}',
  '.svt-b:hover{background:var(--surface-hover);color:var(--ink);}',
  '.svt-b.on{background:var(--accent);color:#fff;box-shadow:0 4px 12px rgba(0,0,0,.12);}',
  '.svt-dot{position:absolute;top:6px;right:8px;width:8px;height:8px;border-radius:50%;background:#e53935;box-shadow:0 0 0 2px var(--surface);}',
  '@media (max-width:760px){ .svt{gap:2px;padding:4px;margin-left:-4px;margin-right:-4px;} .svt-b{flex-direction:column;gap:3px;padding:8px 1px;font-size:10.5px;line-height:1.15;} .svt-b svg{width:20px;height:20px;} .svt-dot{right:calc(50% - 16px);top:5px;} }',
  /* dashboard */
  '.svd-gradecard{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px;padding:16px 20px;border-radius:16px;background:var(--paper);border:1px solid var(--line-soft);cursor:pointer;box-shadow:var(--shadow-sm);}',
  '.svd-gradecard span{display:block;font-size:12.5px;color:var(--ink-soft);} .svd-gradecard b{font-size:30px;margin-right:6px;} .svd-gradecard em{font-style:normal;font-size:12.5px;color:var(--ink-soft);} .svd-gradecard u{text-decoration:none;color:var(--accent-text);font-size:13px;font-weight:600;}',
  '.svd-row1{display:grid;grid-template-columns:1fr 300px;gap:14px;margin-bottom:14px;}',
  '.svd-next{display:flex;gap:18px;align-items:center;padding:20px 22px;border-radius:18px;color:#fff;background:linear-gradient(135deg,#0d47a1,#1976d2 60%,#26a69a);box-shadow:0 8px 24px rgba(13,71,161,.25);}',
  '.svd-cal{flex:none;width:84px;text-align:center;background:rgba(255,255,255,.15);border-radius:14px;padding:8px 0;display:flex;flex-direction:column;}',
  '.svd-cal span{font-size:12px;opacity:.9;} .svd-cal b{font-size:34px;line-height:1.1;}',
  '.svd-nx{flex:1;min-width:0;}',
  '.svd-k{font-size:12.5px;opacity:.9;font-weight:600;letter-spacing:.02em;}',
  '.svd-t{font-size:21px;font-weight:700;margin:3px 0 2px;}',
  '.svd-s{font-size:13.5px;opacity:.92;}',
  '.svd-cta{margin-top:12px;border:none;border-radius:10px;padding:9px 16px;font-weight:700;font-size:14px;background:#fff;color:#0d47a1;cursor:pointer;}',
  '.svd-cta.ghost{background:rgba(255,255,255,.18);color:#fff;}',
  '.svd-ring{display:flex;align-items:center;gap:16px;padding:18px;border-radius:18px;background:var(--surface);border:1px solid var(--line-soft);}',
  '.svd-ringc{flex:none;width:108px;height:108px;border-radius:50%;background:conic-gradient(#00897b calc(var(--p)*1%),var(--line-soft) 0);display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;}',
  '.svd-ringc::before{content:"";position:absolute;inset:11px;border-radius:50%;background:var(--surface);}',
  '.svd-ringc b,.svd-ringc span{position:relative;} .svd-ringc b{font-size:24px;color:var(--ink);} .svd-ringc b small{font-size:13px;color:var(--ink-soft);} .svd-ringc span{font-size:11px;color:var(--ink-soft);}',
  '.svd-ringl{display:flex;flex-direction:column;font-size:13px;color:var(--ink-soft);} .svd-ringl b{font-size:28px;color:#00897b;} .svd-ringl span{font-size:12px;}',
  '.svd-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px;}',
  '.svd-k1{position:relative;display:flex;gap:12px;align-items:flex-start;padding:14px 14px 18px;border-radius:16px;background:var(--surface);border:1px solid var(--line-soft);overflow:hidden;}',
  '.svd-k1.go{cursor:pointer;} .svd-k1.go:hover{border-color:var(--c);}',
  '.svd-k1i{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);}',
  '.svd-k1i svg{width:21px;height:21px;}',
  '.svd-k1b{display:flex;flex-direction:column;min-width:0;} .svd-k1b span{font-size:12.5px;color:var(--ink-soft);} .svd-k1b b{font-size:24px;color:var(--ink);line-height:1.2;} .svd-k1b b small{font-size:13px;color:var(--ink-soft);} .svd-k1b em{font-style:normal;font-size:12px;color:var(--ink-soft);}',
  '.svd-k1p{position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--line-soft);} .svd-k1p i{display:block;height:100%;background:var(--c);}',
  '.svd-two{display:grid;grid-template-columns:1.6fr 1fr;gap:14px;}',
  '.svd-panel{margin-bottom:14px;}',
  '.svd-jr{padding:4px 12px 10px;}',
  '.svd-jl{display:flex;align-items:center;gap:12px;padding:10px 6px;border-bottom:1px solid var(--line-soft);cursor:pointer;border-radius:10px;}',
  '.svd-jl:last-child{border-bottom:none;} .svd-jl:hover{background:var(--surface-hover);}',
  '.svd-jn{width:170px;flex:none;display:flex;flex-direction:column;min-width:0;} .svd-jn b{font-size:14px;color:var(--ink);} .svd-jn span{font-size:12px;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '.svd-js{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;position:relative;}',
  '.svd-st{display:flex;flex-direction:column;align-items:center;text-align:center;position:relative;}',
  '.svd-st::before{content:"";position:absolute;top:13px;left:-50%;width:100%;height:3px;background:var(--line-soft);z-index:0;}',
  '.svd-st:first-child::before{display:none;}',
  '.svd-st.done::before,.svd-st.now::before,.svd-st.warn::before{background:#00897b;}',
  '.svd-st i{position:relative;z-index:1;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:700;background:var(--surface);border:2px solid var(--line);color:var(--ink-soft);}',
  '.svd-st.done i{background:#00897b;border-color:#00897b;color:#fff;}',
  '.svd-st.now i{border-color:#1976d2;color:#1976d2;box-shadow:0 0 0 4px rgba(25,118,210,.15);}',
  '.svd-st.warn i{background:#e53935;border-color:#e53935;color:#fff;}',
  '.svd-st span{font-size:11.5px;font-weight:600;color:var(--ink);margin-top:4px;} .svd-st em{font-style:normal;font-size:11px;color:var(--ink-soft);}',
  '.svd-todo{padding:8px 12px 12px;display:flex;flex-direction:column;gap:6px;}',
  '.svd-ti{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid var(--line-soft);background:var(--surface);color:var(--ink);font:inherit;font-size:13.5px;cursor:pointer;}',
  '.svd-ti:hover{border-color:var(--accent);} .svd-ti span{flex:1;} .svd-ti b{color:var(--ink-soft);font-size:18px;}',
  '.svd-ti i{flex:none;width:9px;height:9px;border-radius:50%;background:#9e9e9e;}',
  '.svd-ti.red i{background:#e53935;} .svd-ti.amber i{background:#ffa000;} .svd-ti.teal i{background:#00897b;} .svd-ti.blue i{background:#1e88e5;}',
  '.svd-empty{padding:18px 6px;text-align:center;color:var(--ink-soft);font-size:14px;}',
  '.svd-sk{display:grid;grid-template-columns:320px 1fr;gap:16px;padding:6px 18px 16px;align-items:center;}',
  '.svd-skc{position:relative;height:280px;}',
  '.svd-skr{display:grid;grid-template-columns:minmax(0,1.4fr) 1fr 44px;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line-soft);}',
  '.svd-skn{font-size:13px;color:var(--ink);} .svd-skn b{display:inline-block;min-width:34px;font-size:11px;color:var(--accent-text);background:var(--accent-soft);border-radius:5px;padding:1px 5px;margin-right:6px;text-align:center;}',
  '.svd-bar{position:relative;height:10px;border-radius:5px;background:var(--line-soft);} .svd-bar span{display:block;height:100%;border-radius:5px;} .svd-bar i{position:absolute;top:-4px;width:2px;height:18px;background:var(--ink);opacity:.55;}',
  '.svd-skv{font-weight:700;font-size:14px;color:var(--ink);text-align:right;} .svd-skv em,.svd-skl em{font-style:normal;font-size:10px;margin-left:3px;} em.up{color:#2e7d32;} em.dn{color:#d84315;}',
  '.svd-notes{display:flex;flex-direction:column;gap:6px;padding:0 18px 10px;} .svd-notes div{font-size:13px;color:var(--ink);padding:8px 12px;border-radius:10px;background:rgba(123,31,162,.06);border-left:3px solid #7b1fa2;} .svd-notes b{margin-right:8px;color:#7b1fa2;}',
  '.svd-det{padding:0 18px 14px;} .svd-det summary{cursor:pointer;font-size:13px;font-weight:600;color:var(--accent-text);padding:6px 0;}',
  '.svd-skl{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--ink-soft);margin-top:10px;} .svd-skl i{display:inline-block;width:12px;height:8px;border-radius:3px;margin-right:5px;vertical-align:middle;} .svd-skl i.me{background:#2e7d32;} .svd-skl i.cl{width:2px;height:12px;background:var(--ink);opacity:.55;}',
  '@media (max-width:980px){ .svd-row1,.svd-two{grid-template-columns:1fr;} .svd-kpi{grid-template-columns:repeat(2,1fr);} .svd-sk{grid-template-columns:1fr;} }',
  '@media (max-width:640px){ .svd-next{flex-direction:column;align-items:flex-start;gap:12px;padding:16px;} .svd-cal{width:auto;flex-direction:row;gap:8px;align-items:baseline;padding:6px 12px;} .svd-cal b{font-size:22px;} .svd-t{font-size:18px;} .svd-kpi{gap:8px;} .svd-k1{padding:12px 10px 16px;gap:8px;} .svd-k1i{width:34px;height:34px;} .svd-k1b b{font-size:20px;} .svd-jl{flex-direction:column;align-items:stretch;gap:8px;} .svd-jn{width:auto;} .svd-skr{grid-template-columns:1fr 70px 38px;} }',
  /* lịch học */
  '.svl-bar{display:flex;gap:3px;margin:2px 0 6px;} .svl-bar span{flex:1;height:10px;border-radius:3px;background:color-mix(in srgb,var(--k) 22%,transparent);} .svl-bar span.p{background:var(--k);} .svl-bar span.nx{outline:2px solid var(--k);outline-offset:2px;}',
  '.svl-cap{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:13px;color:var(--ink-soft);margin-bottom:14px;} .svl-cap b{color:var(--ink);} .svl-cap span{display:flex;gap:4px 12px;flex-wrap:wrap;} .svl-cap em{font-style:normal;white-space:nowrap;} .svl-cap i{display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--k);margin-right:4px;vertical-align:-1px;}',
  '.svl{padding:4px 0 10px;}',
  '.svl-week{display:flex;align-items:center;gap:10px;padding:12px 18px 5px;font-size:12px;color:var(--ink-soft);} .svl-week span{font-weight:700;color:var(--ink);text-transform:uppercase;letter-spacing:.04em;} .svl-week::after{content:"";flex:1;height:1px;background:var(--line-soft);}',
  '.svl-r{display:flex;align-items:center;gap:14px;margin:4px 12px;padding:10px 12px;border-radius:12px;border:1px solid var(--line-soft);border-left:5px solid var(--k);background:var(--surface);}',
  '.svl-r.past{opacity:.6;} .svl-r.next{box-shadow:0 0 0 2px color-mix(in srgb,var(--k) 50%,transparent);opacity:1;}',
  '.svl-d{flex:none;width:56px;text-align:center;border-radius:10px;padding:5px 0;background:color-mix(in srgb,var(--k) 12%,transparent);} .svl-d b{display:block;color:var(--k);font-size:15px;} .svl-d span{font-size:12.5px;font-weight:600;color:var(--ink);}',
  '.svl-m{flex:1;min-width:0;} .svl-t{display:flex;align-items:center;gap:8px;flex-wrap:wrap;} .svl-no{font-weight:700;font-size:14px;color:var(--ink);} .svl-k{font-size:12.5px;font-weight:700;color:var(--k);}',
  '.svl-tag{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--k);color:#fff;}',
  '.svl-s{font-size:13px;color:var(--ink-soft);margin-top:3px;} .svl-s b{color:var(--ink);} .svl-s em{font-style:normal;color:#8d6e00;}',
  '.svl-x{flex:none;display:flex;gap:6px;align-items:center;}',
  '.svl-a{font-size:12px;font-weight:600;padding:3px 9px;border-radius:999px;border:none;} .svl-a.ok{background:rgba(46,125,50,.12);color:#2e7d32;} .svl-a.bad{background:rgba(198,40,40,.1);color:#c62828;} .svl-a.now{background:#e53935;color:#fff;cursor:pointer;}',
  '@media (max-width:640px){ .svl-r{flex-wrap:wrap;margin:4px 6px;gap:10px;} .svl-m{flex:1 1 calc(100% - 70px);} .svl-x{width:100%;justify-content:flex-end;} .svl-x:empty{display:none;} }',
  /* số liệu thô */
  '.svr-intro{display:flex;gap:14px;align-items:flex-start;padding:14px 16px;border-radius:14px;background:rgba(0,137,123,.08);border:1px solid rgba(0,137,123,.25);margin-bottom:14px;color:var(--ink);}',
  '.svr-intro svg{flex:none;width:28px;height:28px;color:#00897b;} .svr-intro b{display:block;font-size:14.5px;} .svr-intro span{font-size:13px;color:var(--ink-soft);}',
  '.svr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;}',
  '.svr-c{display:flex;flex-direction:column;gap:6px;padding:16px;border-radius:16px;background:var(--surface);border:1px solid var(--line-soft);border-top:4px solid #bdbdbd;}',
  '.svr-c.free{border-top-color:#7b1fa2;} .svr-c.go{border-top-color:#00897b;box-shadow:0 6px 18px rgba(0,137,123,.15);} .svr-c.ok{border-top-color:#2e7d32;} .svr-c.lock{border-top-color:#9e9e9e;} .svr-c.wait{border-top-color:#1e88e5;}',
  '.svr-h{display:flex;justify-content:space-between;align-items:center;} .svr-n{font-size:17px;font-weight:700;color:var(--ink);}',
  '.svr-tag{font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--line-soft);color:var(--ink-soft);} .go .svr-tag{background:#00897b;color:#fff;} .ok .svr-tag{background:rgba(46,125,50,.14);color:#2e7d32;} .wait .svr-tag{background:rgba(30,136,229,.12);color:#1565c0;}',
  '.svr-t{font-size:14px;font-weight:600;color:var(--ink);line-height:1.35;} .svr-d{font-size:12.5px;color:var(--ink-soft);}',
  '.svr-p{height:8px;border-radius:4px;background:var(--line-soft);margin-top:4px;} .svr-p i{display:block;height:100%;border-radius:4px;background:#00897b;}',
  '.svr-pc{font-size:12px;color:var(--ink-soft);} .svr-msg{font-size:12.5px;color:var(--ink-soft);line-height:1.4;flex:1;}',
  '.svr-btn{width:100%;justify-content:center;padding:11px;font-size:15px;margin-top:6px;}',
  'body.raw-only #mainView{display:none!important;}',
  '.rs-load{margin:auto;padding:16px 22px;border-radius:12px;background:var(--surface);color:var(--ink);font-weight:600;}',
  /* báo cáo */
  '.svb-tip{font-size:13.5px;color:var(--ink-soft);padding:10px 14px;border-radius:12px;background:var(--surface);border:1px solid var(--line-soft);margin-bottom:14px;}',
  '.svb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-bottom:14px;}',
  '.svb-c{display:flex;flex-direction:column;gap:7px;padding:16px;border-radius:16px;background:var(--surface);border:1px solid var(--line-soft);cursor:pointer;min-height:190px;transition:transform .12s,box-shadow .12s,border-color .12s;}',
  '.svb-c:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(0,0,0,.08);border-color:var(--accent);} .svb-c.off{cursor:default;opacity:.6;transform:none;}',
  '.svb-top{display:flex;justify-content:space-between;align-items:center;} .svb-n{width:38px;height:38px;border-radius:11px;background:var(--accent-soft);color:var(--accent-text);font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center;}',
  '.svb-top .status{font-size:11px;}',
  '.svb-t{font-size:14.5px;font-weight:600;color:var(--ink);line-height:1.35;}',
  '.svb-ret{font-size:12px;font-weight:600;color:#c62828;}',
  '.svb-meta{display:flex;justify-content:space-between;gap:6px;font-size:12px;color:var(--ink-soft);margin-top:auto;} .svb-meta .bad{color:#c62828;} .svb-meta .ok{color:#2e7d32;}',
  '.svb-f{border-top:1px solid var(--line-soft);padding-top:8px;font-size:13px;color:var(--accent-text);} .svb-f b{font-size:20px;} .svb-f small{color:var(--ink-soft);}',
  '.svb-c.ph-returned{border-color:#e53935;} .svb-c.ph-graded .svb-n{background:#2e7d32;color:#fff;} .svb-c.ph-done .svb-n{background:#00897b;color:#fff;}',
  '.sv-done-btn{background:#00897b!important;border-color:#00897b!important;}',
  /* GV tiến độ */
  '.pj-key{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:var(--ink-soft);margin:0 0 12px;align-items:center;}',
  '.pj-key i{display:inline-flex;width:18px;height:18px;border-radius:50%;align-items:center;justify-content:center;font-style:normal;font-size:11px;font-weight:700;border:2px solid var(--line);margin-right:5px;vertical-align:middle;background:var(--surface);}',
  '.pj-key i.done,.pj-dots i.done{background:#00897b;border-color:#00897b;color:#fff;} .pj-key i.now,.pj-dots i.now{border-color:#1976d2;color:#1976d2;box-shadow:0 0 0 3px rgba(25,118,210,.15);} .pj-key i.warn,.pj-dots i.warn{background:#e53935;border-color:#e53935;color:#fff;}',
  '.pj-on{color:#2e7d32;font-weight:700;}',
  '.pj-list{display:flex;flex-direction:column;gap:10px;}',
  '.pj-row{display:flex;gap:14px;align-items:stretch;padding:12px;border-radius:16px;background:var(--surface);border:1px solid var(--line-soft);}',
  '.pj-g{flex:none;width:170px;display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--ink-soft);} .pj-g b{font-size:15px;color:var(--ink);}',
  '.pj-live{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;} .pj-live i{font-style:normal;font-size:11px;font-weight:600;padding:1px 7px;border-radius:999px;background:rgba(46,125,50,.12);color:#2e7d32;}',
  '.pj-cells{flex:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;}',
  '.pj-cell{display:flex;flex-direction:column;gap:6px;align-items:flex-start;padding:10px;border-radius:12px;border:1px solid var(--line-soft);background:var(--surface);cursor:pointer;font:inherit;text-align:left;color:var(--ink);}',
  '.pj-cell:hover{border-color:var(--accent);box-shadow:0 4px 12px rgba(0,0,0,.07);} .pj-cell.live{border-color:rgba(46,125,50,.6);} .pj-cell:disabled{cursor:default;opacity:.55;}',
  '.pj-ch{display:flex;justify-content:space-between;width:100%;font-size:13px;}',
  '.pj-dots{display:flex;align-items:center;width:100%;} .pj-dots i{flex:none;width:20px;height:20px;border-radius:50%;border:2px solid var(--line);display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:11px;font-weight:700;background:var(--surface);} .pj-dots em{flex:1;height:2px;background:var(--line-soft);}',
  '.pj-st .status{font-size:10.5px;padding:2px 7px;} .pj-dt{font-size:11px;color:var(--ink-soft);}',
  '@media (max-width:760px){ .pj-row{flex-direction:column;} .pj-g{width:auto;} .pj-cells{grid-template-columns:repeat(2,1fr);} }'
  ].join('\n');
  document.head.appendChild(st);
})();
