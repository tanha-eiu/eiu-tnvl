/* =====================================================================
   ĐIỂM DANH (giai đoạn 2)
   ---------------------------------------------------------------------
   Cần modules/schedule.js nạp trước (dùng sessionsOfClass, sdVN, sdThu,
   thuName, kindLabel…) và Code.gs v8.

   Quy tắc (máy chủ kiểm tra, giao diện chỉ hiển thị):
   • Mở điểm danh đúng giờ bắt đầu, khoá lúc tan. Giờ theo máy chủ.
   • Phải ở trong bán kính quanh phòng thí nghiệm (GPS).
   • 4 mức: 0 đúng giờ (≤10'), 1 trễ 10–20', 2 trễ 20–30', 3 trễ >30'. Vắng = 0.
   • Buổi có điểm danh đã qua mà không có bản ghi = vắng. Báo vắng có phép
     chỉ kèm lý do, vẫn tính vắng. Học bù ở lớp khác cùng môn thì buổi vắng
     được tính là có mặt.
   • Chuyên cần (0–100) = trung bình hệ số các buổi × 100; hệ số 4 mức mặc định
     1 / 0,75 / 0,5 / 0,25, vắng 0. GV chỉnh được hệ số và ngưỡng cảnh báo.
   ===================================================================== */

var ATT_LEVELS = ['Đúng giờ','Trễ 10–20\'','Trễ 20–30\'','Trễ >30\''];
var ATT_LEVEL_MIN = ['≤ 10 phút','10 – 20 phút','20 – 30 phút','> 30 phút'];
/* Mức trễ theo số phút (đề cương): dùng để hiển thị thống nhất cả với bản ghi cũ */
function attLevelOf(lateMin){ lateMin=Number(lateMin); return lateMin<=10?0:lateMin<=20?1:lateMin<=30?2:3; }
var ATT_SHORT  = ['✓','≤20\'','≤30\'','>30\''];
var ATT_W_DEFAULT = [1,0.75,0.5,0.25];
var ATT_IC = {
  pin:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  warn:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 1 21h22L12 2zm1 15h-2v-2h2v2zm0-4h-2V9h2v4z"/></svg>',
  sync:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/></svg>',
  aim:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>',
  send:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 21 23 12 2 3v7l15 2-15 2z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>'
};

/* ---------- giờ máy chủ ---------- */
function srvNow(){ return new Date(Date.now() + (S.clockSkew||0)); }
function srvToday(){ return sdFmt(srvNow()); }
function srvHM(){ var d=srvNow(), p=function(n){return n<10?'0'+n:''+n;}; return p(d.getHours())+':'+p(d.getMinutes()); }
function hmMin(s){ var m=/^(\d{1,2}):(\d{2})/.exec(String(s||'')); return m?(+m[1])*60+(+m[2]):NaN; }

/* Thang chuyên cần dùng chung cả bộ môn (không chỉnh theo lớp): 100/75/50/25, vắng 0. */
function classAtt(c){
  var a=(c&&c.att)||{};
  return { warnOn:!!a.warnOn, warnMax:Number(a.warnMax)||0, w:ATT_W_DEFAULT.slice() };
}
function attSessions(cid){ return sessionsOfClass(cid).filter(function(s){ return s.attend; }); }

/* Trạng thái một SV ở một buổi của lớp mình.
   state: present | absent | open (đang trong giờ) | future */
function attState(uid, cid, s){
  var rec=DB.attendance.find(function(r){ return r.studentId===uid && String(r.classId)===String(cid) && Number(r.no)===s.no; });
  var abs=DB.absences.find(function(r){ return r.studentId===uid && String(r.classId)===String(cid) && Number(r.no)===s.no; });
  var mk=DB.makeups.find(function(r){ return r.studentId===uid && String(r.classId)===String(cid) && Number(r.missedNo)===s.no; });
  var o={rec:rec||null, abs:abs||null, mk:mk||null};
  if(rec){ o.state='present';
    o.level = (rec.type!=='manual' && rec.lateMin!=='' && rec.lateMin!=null && isFinite(Number(rec.lateMin))) ? attLevelOf(rec.lateMin) : Number(rec.level);
    return o; }
  var today=srvToday(), hm=srvHM();
  if(s.date>today || (s.date===today && hmMin(hm)<hmMin(s.start))) o.state='future';
  else if(s.date===today && hmMin(hm)<hmMin(s.end)) o.state='open';
  else o.state='absent';
  return o;
}
function attMakeupCount(uid, cid){
  return DB.attendance.filter(function(r){ return r.studentId===uid && String(r.classId)===String(cid) && r.type==='makeup'; }).length;
}
function attSummary(uid, cid){
  var c=classOf(cid), cfg=classAtt(c), ss=attSessions(cid);
  var absent=0, excused=0, done=0, sum=0;
  ss.forEach(function(s){
    var st=attState(uid,cid,s);
    if(st.state==='present'){ done++; sum+=cfg.w[st.level]||0; }
    else if(st.state==='absent'){ done++; absent++; if(st.abs) excused++; }
  });
  return { total:ss.length, done:done, absent:absent, excused:excused, present:done-absent,
           scoreNow: done? Math.round(sum/done*100) : null,          /* tạm tính trên các buổi đã qua */
           scoreFinal: ss.length? Math.round(sum/ss.length*100) : null,
           warn: cfg.warnOn && cfg.warnMax>0 && absent>=cfg.warnMax, warnMax:cfg.warnMax, warnOn:cfg.warnOn };
}

/* Buổi đang mở điểm danh cho SV: buổi của lớp mình, hoặc buổi học bù đã đăng ký. */
function openCheckinFor(u){
  var today=srvToday(), m=hmMin(srvHM());
  var isOpen=function(s){ return s && s.attend && s.date===today && m>=hmMin(s.start) && m<hmMin(s.end); };
  var own=attSessions(u.classId).find(isOpen);
  if(own) return {type:'normal', no:own.no, session:own, done:attState(u.id,u.classId,own).state==='present'};
  var mk=DB.makeups.find(function(r){ return r.studentId===u.id && r.hostDate===today && m>=hmMin(r.hostStart) && m<hmMin(r.hostEnd); });
  if(mk){
    var done=!!DB.attendance.find(function(r){ return r.studentId===u.id && Number(r.no)===mk.missedNo && r.type==='makeup'; });
    return {type:'makeup', no:mk.missedNo, mk:mk, session:{date:mk.hostDate,start:mk.hostStart,end:mk.hostEnd}, done:done};
  }
  return null;
}

/* ---------- ngày đầy đủ, buổi lý thuyết, chi tiết từng buổi ---------- */
function fmtDMY(d){ return d ? sdVN(d)+'/'+String(d).slice(0,4) : '—'; }
function dayFull(d){ return d ? thuName(sdThu(d))+', '+fmtDMY(d) : '—'; }

/* Buổi 1–2 là lý thuyết, không lưu trong lịch: suy ra ngày bằng cách lùi theo
   2 thứ cố định của lớp tính từ buổi 3. Mặc định coi như đã điểm danh. */
function theorySessions(c){
  var all=c?sessionsOfClass(c.id):[], out=[];
  if(c && all.length && hasSlots(c)){
    var d=all[0].date, lab=Number(c.labDay), rep=Number(c.repDay);
    for(var k=0;k<60 && out.length<2;k++){
      d=sdAdd(d,-1); var t=sdThu(d);
      if(t===lab||t===rep) out.unshift({date:d, start:t===lab?c.labStart:c.repStart, end:t===lab?(c.labEnd||''):(c.repEnd||'')});
    }
  }
  while(out.length<2) out.unshift({date:'',start:'',end:''});
  return out.map(function(s,i){ return {no:i+1, date:s.date, start:s.start, end:s.end, kind:'lt'}; });
}
/* Số buổi đã học / tổng số buổi có điểm danh (gồm 2 buổi lý thuyết). */
function attProgress(uid,cid){
  var sm=attSummary(uid,cid), today=srvToday();
  var th=theorySessions(classOf(cid)).filter(function(s){ return !s.date || s.date<=today; }).length;
  return { learned: th + sm.present, total: 2 + sm.total, absent: sm.absent, excused: sm.excused };
}
/* Một buổi của một SV: tình trạng, ghi chú, giờ và số phút trễ. */
function attSessionInfo(uid,cid,s){
  var st=attState(uid,cid,s), r=st.rec, o={status:'',cls:'',note:'',time:'',late:''};
  var mkTxt=function(m){ return m ? m.hostClassName+', '+dayFull(m.hostDate)+', '+m.hostStart+'–'+m.hostEnd : ''; };
  if(st.state==='present'){
    o.time=r.time||'';
    if(r.type==='makeup'){ o.status='Đã học bù'; o.cls='mk'; o.note='Học bù tại '+mkTxt(st.mk)+(r.time?' (điểm danh '+r.time+')':''); }
    else if(r.type==='manual'){ o.status=st.level===0?'Đúng giờ':ATT_LEVELS[st.level]; o.cls='l'+st.level; o.note='Giảng viên ghi nhận'; }
    else { o.status=st.level===0?'Đúng giờ':'Trễ '+r.lateMin+' phút'; o.cls='l'+st.level; o.note='Điểm danh lúc '+r.time; o.late=r.lateMin; }
  }else if(st.state==='absent'){
    o.status=st.abs?'Vắng có phép':'Vắng không phép'; o.cls='ab';
    o.note=st.abs?'Lý do: '+st.abs.reason:'';
    if(st.mk) o.note+=(o.note?'. ':'')+'Đã đăng ký học bù: '+mkTxt(st.mk);
  }else if(st.state==='open'){ o.status='Đang mở điểm danh'; o.cls='op'; }
  else{
    o.status='Chưa diễn ra'; o.cls='fu';
    if(st.abs) o.note='Đã báo vắng: '+st.abs.reason;
    if(st.mk) o.note+=(o.note?'. ':'')+'Đăng ký học bù: '+mkTxt(st.mk);
  }
  return o;
}
/* Toàn bộ các buổi của một SV (buổi 1–2 lý thuyết + các buổi có điểm danh). */
function attDetail(uid,cid){
  var c=classOf(cid), u=DB.users.find(function(x){return x.id===uid;})||{}, g=groupOf(u.groupId);
  var all=sessionsOfClass(cid), rot=(c&&c.rotation)||{}, rows=[];
  theorySessions(c).forEach(function(s){
    rows.push({no:s.no, date:s.date, content:'Học lý thuyết', status:'Đã điểm danh', cls:'l0', note:'', time:'', late:''});
  });
  attSessions(cid).forEach(function(s){
    var lab=g?labForSession(all,rot,g.id,s.no):null;
    var i=attSessionInfo(uid,cid,s);
    rows.push({no:s.ord||s.no, date:s.date, content:(s.kind==='khac'&&s.note?s.note:kindLabel(s.kind))+(lab!==null?' · '+labTitle(c.course,lab):''),
               status:i.status, cls:i.cls, note:i.note, time:i.time, late:i.late});
  });
  return rows;
}
function attDetailTable(uid,cid){
  var h='<table class="list att-hist m-cards"><thead><tr><th style="width:56px;">Buổi</th><th style="width:150px;">Ngày</th><th>Nội dung buổi học</th><th style="width:150px;">Tình trạng</th><th>Ghi chú</th></tr></thead><tbody>';
  attDetail(uid,cid).forEach(function(r){
    h+='<tr><td class="m-head" data-label=""><b>Buổi '+r.no+'</b><span class="m-only">&nbsp;· '+dayFull(r.date)+'</span></td><td class="m-hide" data-label="Ngày">'+dayFull(r.date)+'</td><td data-label="Nội dung">'+esc(r.content)+'</td>'
      +'<td data-label="Tình trạng"><span class="att-c '+r.cls+'">'+esc(r.status)+'</span></td><td class="tiny" data-label="Ghi chú">'+esc(r.note)+'</td></tr>';
  });
  return h+'</tbody></table>';
}

/* =====================================================================
   PHẦN SINH VIÊN — tab "Chuyên cần"
   Bốn thẻ: Điểm danh · Báo vắng · Học bù · Lịch sử điểm danh.
   ===================================================================== */
function studentAttendTab(g){
  var u=S.user, c=classOf(u.classId);
  if(!c || !attSessions(c.id).length) return '<div class="alert info">Lớp chưa có lịch học nên chưa điểm danh được. Lịch sẽ hiện khi giảng viên xếp lịch.</div>';
  var sm=attSummary(u.id,c.id), op=openCheckinFor(u), today=srvToday(), nowHM=srvHM();
  var h='';

  /* --- tóm tắt --- */
  var pg=attProgress(u.id,c.id);
  h+='<div class="att-tiles"><div><span>Đã học</span><b>'+pg.learned+'<small>/'+pg.total+'</small></b><em>buổi</em></div>'
    +'<div><span>Vắng</span><b'+(sm.warn?' class="bad"':'')+'>'+pg.absent+'</b><em>'+(pg.excused?pg.excused+' có phép':'buổi')+'</em></div>'
    +'<div><span>Học bù</span><b>'+attMakeupCount(u.id,c.id)+'</b><em>buổi</em></div></div>';
  if(sm.warn) h+='<div class="alert warn">Bạn đã vắng <b>'+sm.absent+'</b> buổi, chạm ngưỡng cảnh báo ('+sm.warnMax+' buổi). Hãy đăng ký học bù hoặc liên hệ giảng viên.</div>';

  /* --- 1. điểm danh --- */
  var nextS=attSessions(c.id).find(function(s){ return s.date>today || (s.date===today && nowHM<s.end); });
  h+='<div class="att-card ci"><div class="att-head"><div><div class="att-title">'+ATT_IC.pin+'Điểm danh buổi học</div>';
  if(op && op.type==='normal' && !op.done){
    h+='<div class="att-desc">Buổi '+(op.type==='normal'?op.session.ord:sessOrd(S.user.classId,op.no))+' đang mở đến '+esc(op.session.end)+'. Bấm nút — hệ thống sẽ kiểm tra vị trí của bạn.</div></div>';
    h+='<button class="att-pill" id="attBtn" onclick="doCheckIn()">'+ATT_IC.aim+'<span>Điểm danh ngay</span></button></div>';
  }else if(op && op.type==='normal' && op.done){
    var rec=DB.attendance.find(function(r){ return r.studentId===u.id && Number(r.no)===op.no; });
    h+='<div class="att-desc">Buổi '+(op.type==='normal'?op.session.ord:sessOrd(S.user.classId,op.no))+' hôm nay.</div></div><span class="att-done-pill">'+ATT_IC.check+'Đã điểm danh'+(rec&&rec.time?' lúc '+esc(rec.time):'')+(rec?' · '+ATT_LEVELS[rec.level]:'')+'</span></div>';
  }else{
    h+='<div class="att-desc">'+(nextS?'Buổi tới: buổi '+nextS.ord+', '+thuName(sdThu(nextS.date)).toLowerCase()+' '+sdVN(nextS.date)+', '+esc(nextS.start)+'–'+esc(nextS.end)+'. Nút mở từ giờ bắt đầu đến giờ tan.':'Đã qua toàn bộ các buổi có điểm danh.')+'</div></div>';
    h+='<button class="att-pill" disabled>'+ATT_IC.aim+'<span>Điểm danh ngay</span></button></div>';
  }
  h+='</div>';

  /* --- 2. báo vắng --- */
  var canAbs=attSessions(c.id).filter(function(s){ return s.date>=today && attState(u.id,c.id,s).state!=='present'; });
  var mine=DB.absences.filter(function(r){ return r.studentId===u.id; });
  h+='<div class="att-card ab"><div class="att-title">'+ATT_IC.warn+'Báo vắng buổi học</div><div class="att-desc">Báo trước hoặc trong ngày học. Vắng có phép vẫn tính là buổi vắng.</div>';
  if(!canAbs.length) h+='<p class="att-desc" style="margin-top:10px;">Không còn buổi nào có thể báo vắng.</p>';
  else{
    h+='<label class="att-lbl">Chọn buổi vắng</label><select id="abNo">';
    canAbs.forEach(function(s){ h+='<option value="'+s.no+'">'+thuName(sdThu(s.date))+' ('+sdVN(s.date)+'/'+s.date.slice(0,4)+') | '+esc(s.start)+'–'+esc(s.end)+' | Buổi '+s.ord+' · '+kindLabel(s.kind)+'</option>'; });
    h+='</select><label class="att-lbl">Lý do vắng</label><textarea id="abReason" rows="3" placeholder="Nhập lý do vắng…"></textarea>';
    h+='<button class="att-wide red" onclick="sendAbsence()">'+ATT_IC.send+'<span>Gửi báo vắng</span></button>';
  }
  if(mine.length){
    h+='<div class="att-done">';
    mine.slice().sort(function(a,b){return sessOrd(c.id,a.no)-sessOrd(c.id,b.no);}).forEach(function(r){ h+='<div>Đã báo vắng buổi '+sessOrd(c.id,r.no)+': '+esc(r.reason)+'</div>'; });
    h+='</div>';
  }
  h+='</div>';

  /* --- 3. học bù --- */
  var regs=DB.makeups.filter(function(r){ return r.studentId===u.id; });
  var taken={}; regs.forEach(function(r){ taken[r.missedNo]=1; });
  var missed=attSessions(c.id).filter(function(s){
    var st=attState(u.id,c.id,s);
    return !taken[s.no] && (st.state==='absent' || (st.abs && st.state!=='present'));
  });
  h+='<div class="att-card mk"><div class="att-title">'+ATT_IC.sync+'Học bù</div><div class="att-desc">Học ở một lớp khác cùng môn, không cần cùng giảng viên. Điểm danh tại buổi đó thì buổi vắng không còn bị tính.</div>';
  regs.forEach(function(r){
    var done=!!DB.attendance.find(function(a){ return a.studentId===u.id && Number(a.no)===r.missedNo && a.type==='makeup'; });
    var open=op && op.type==='makeup' && op.mk.id===r.id && !op.done;
    h+='<div class="att-mk"><div>Bù buổi '+sessOrd(c.id,r.missedNo)+' tại <b>'+esc(r.hostClassName)+'</b> · '+thuName(sdThu(r.hostDate))+' '+sdVN(r.hostDate)+', '+esc(r.hostStart)+'–'+esc(r.hostEnd)+'</div>'
      +(done?'<span class="att-ok">✓ Đã học bù</span>'
        :open?'<button class="att-wide amber" style="width:auto;margin:0;" id="attBtn" onclick="doCheckIn()">Điểm danh học bù</button>'
        :'<button class="btn-ghost btn-sm" onclick="cancelMakeup(\''+esc(r.id)+'\')">Huỷ</button>')+'</div>';
  });
  if(!missed.length){
    if(!regs.length) h+='<p class="att-desc" style="margin-top:10px;">Bạn chưa có buổi vắng nào cần học bù.</p>';
  }else{
    h+='<label class="att-lbl">Buổi bạn vắng</label><select id="mkMissed">';
    missed.forEach(function(s){ h+='<option value="'+s.no+'">Buổi '+s.ord+' · '+thuName(sdThu(s.date))+' '+sdVN(s.date)+' · '+kindLabel(s.kind)+'</option>'; });
    h+='</select><label class="att-lbl">Chọn buổi học bù</label><div id="mkHostBox">'+mkHostSelect()+'</div>';
    h+='<button class="att-wide amber" id="mkGo" onclick="sendMakeup()"'+(S.mkOpts&&S.mkOpts.length?'':' disabled')+'>'+mkBtnLabel()+'</button>';
    if(!S.mkOpts) loadMakeupOptions();
  }
  h+='</div>';

  /* --- 4. lịch sử --- */
  h+='<div class="panel"><div class="panel-head"><h3>Lịch sử điểm danh</h3></div><div class="panel-body flush" style="overflow-x:auto;">'+attDetailTable(u.id,c.id)+'</div></div>';
  return h;
}

/* Danh sách buổi học bù lấy từ máy chủ một lần cho mỗi lần tải trang. */
function loadMakeupOptions(){
  S.mkOpts=null;
  gasPost('makeupOptions',{}).then(function(res){
    S.mkOpts=(res&&res.options)||[];
    var box=document.getElementById('mkHostBox'); if(!box) return;
    box.innerHTML=mkHostSelect();
    var b=document.getElementById('mkGo'); if(b){ b.disabled=!S.mkOpts.length; b.textContent=mkBtnLabel(); }
  });
}
function mkHostSelect(){
  if(!S.mkOpts) return '<div class="att-desc">Đang tải danh sách lớp cùng môn…</div>';
  if(!S.mkOpts.length) return '<div class="att-desc">Chưa có buổi nào của lớp khác cùng môn để học bù.</div>';
  var today=srvToday(), x='<select id="mkHost" onchange="var b=document.getElementById(\'mkGo\');if(b)b.textContent=mkBtnLabel();">';
  S.mkOpts.forEach(function(o){
    x+='<option value="'+esc(o.classId)+'|'+o.no+'">'+(o.date===today?'Hôm nay · ':'')+thuName(sdThu(o.date))+' '+sdVN(o.date)+', '+esc(o.start)+'–'+esc(o.end)+' | '+esc(o.className)+(o.teacherName?' ('+esc(o.teacherName)+')':'')+'</option>';
  });
  return x+'</select>';
}
function mkSelected(){
  var el=document.getElementById('mkHost'); if(!el||!S.mkOpts) return null;
  var v=el.value.split('|');
  return S.mkOpts.find(function(o){ return String(o.classId)===v[0] && String(o.no)===v[1]; })||null;
}
function mkOpenNow(o){ var m=hmMin(srvHM()); return o && o.date===srvToday() && m>=hmMin(o.start) && m<hmMin(o.end); }
function mkBtnLabel(){
  var o=mkSelected() || (S.mkOpts&&S.mkOpts[0]);
  return mkOpenNow(o) ? 'Điểm danh học bù' : 'Đăng ký học bù';
}
function sendMakeup(){
  var o=mkSelected(); if(!o) return;
  var btn=document.getElementById('mkGo'); btn.disabled=true; btn.textContent='Đang gửi…';
  var openNow=mkOpenNow(o);
  gasPost('registerMakeup',{missedNo:document.getElementById('mkMissed').value, hostClassId:o.classId, hostNo:o.no}).then(function(res){
    if(!res||!res.ok){
      alert({'exists':'Buổi này đã được đăng ký học bù rồi.','not-absent':'Bạn đã có mặt ở buổi này, không cần học bù.','bad-host':'Buổi học bù không hợp lệ hoặc đã qua.'}[res&&res.error]||'Không đăng ký được — thử lại.');
      btn.disabled=false; btn.textContent=mkBtnLabel(); return;
    }
    S.mkOpts=null;
    /* buổi học bù đang diễn ra: đăng ký xong điểm danh luôn */
    if(openNow){ btn.id='attBtn'; doCheckIn(); return; }
    showToast('Đã đăng ký học bù.','success'); refreshAndRender(goLabs);
  });
}
function cancelMakeup(id){
  if(!confirm('Huỷ đăng ký học bù này?')) return;
  gasPost('cancelMakeup',{id:id}).then(function(res){
    if(!res||!res.ok){ alert(res&&res.error==='done'?'Đã học bù rồi, không huỷ được.':'Không huỷ được — thử lại.'); return; }
    S.mkOpts=null; refreshAndRender(goLabs);
  });
}

function doCheckIn(){
  var btn=document.getElementById('attBtn'), label=btn?btn.innerHTML:'';
  if(!navigator.geolocation){ alert('Trình duyệt không hỗ trợ định vị. Hãy dùng Chrome hoặc Safari trên điện thoại.'); return; }
  if(btn){ btn.disabled=true; btn.textContent='Đang lấy vị trí…'; }
  var reset=function(){ if(btn){ btn.disabled=false; btn.innerHTML=label; } };
  navigator.geolocation.getCurrentPosition(function(pos){
    if(btn) btn.textContent='Đang gửi…';
    gasPost('checkIn',{lat:pos.coords.latitude, lng:pos.coords.longitude, acc:Math.round(pos.coords.accuracy||0)}).then(function(res){
      if(!res||!res.ok){
        var e=res&&res.error, msg={
          'too-far':'Bạn đang cách phòng thí nghiệm khoảng '+(res&&res.dist)+' m (cho phép '+(res&&res.radius)+' m). Hãy vào phòng rồi thử lại.',
          'no-session':'Hiện không có buổi nào đang mở điểm danh'+(res&&res.serverTime?' (giờ máy chủ '+res.serverTime+')':'')+'.',
          'already':'Bạn đã điểm danh buổi này rồi.',
          'room-not-set':'Hệ thống chưa cài vị trí phòng thí nghiệm. Báo giảng viên.',
          'no-gps':'Không đọc được vị trí. Bật định vị rồi thử lại.'
        }[e]||'Không điểm danh được — thử lại.';
        alert(msg); reset(); refreshAndRender(goLabs); return;
      }
      showToast('Đã điểm danh: '+ATT_LEVELS[res.level]+(res.type==='makeup'?' (học bù)':''),'success');
      refreshAndRender(goLabs);
    }).catch(function(err){ console.error(err); alert('Không kết nối được máy chủ.'); reset(); });
  }, function(err){
    alert(err&&err.code===1
      ? 'Bạn đã chặn quyền vị trí. Vào cài đặt trình duyệt, cho phép trang này dùng vị trí, rồi tải lại trang.'
      : 'Không lấy được vị trí (GPS yếu). Ra gần cửa sổ hoặc bật Wi-Fi rồi thử lại.');
    reset();
  }, {enableHighAccuracy:true, timeout:20000, maximumAge:0});
}

function modalOpen(title, body, foot, w){
  document.getElementById('modalHost').innerHTML='<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:'+(w||520)+'px;">'
    +'<div class="modal-head"><h3>'+title+'</h3><button onclick="closeModal()">×</button></div><div class="modal-body">'+body+'</div>'
    +'<div class="modal-foot">'+(foot||'<button class="btn-ghost" onclick="closeModal()">Đóng</button>')+'</div></div></div>';
}
function sendAbsence(){
  var no=document.getElementById('abNo').value, reason=document.getElementById('abReason').value.trim();
  if(!reason){ alert('Nhập lý do vắng.'); return; }
  var btn=document.querySelector('.att-wide.red'); if(btn){btn.disabled=true;btn.textContent='Đang gửi…';}
  gasPost('reportAbsence',{no:no, reason:reason}).then(function(res){
    if(!res||!res.ok){
      alert(res&&res.error==='too-late'?'Đã qua ngày học, không báo vắng được nữa.':'Không gửi được — thử lại.');
      if(btn){btn.disabled=false;btn.innerHTML=ATT_IC.send+'<span>Gửi báo vắng</span>';} return;
    }
    modalOpen('Đã ghi nhận báo vắng','<div class="alert info" style="margin:0;">'+esc(res.message||'')+'</div>',
      '<button class="btn-primary" onclick="closeModal();refreshAndRender(goLabs);">Đã hiểu</button>');
  }).catch(function(){ alert('Không kết nối được máy chủ.'); if(btn){btn.disabled=false;btn.innerHTML=ATT_IC.send+'<span>Gửi báo vắng</span>';} });
}

function attCellText(uid,cid,s,long){
  var st=attState(uid,cid,s);
  if(st.state==='present' && !long){
    var tm=st.rec.type==='manual'?'GV ghi':(st.rec.time||'');
    return '<span class="att-c l'+st.level+(st.rec.type==='makeup'?' mk':'')+'">'+(st.rec.type==='makeup'?'B ':'')+ATT_SHORT[st.level]+'</span>'+(tm?'<div class="att-t">'+esc(tm)+'</div>':'');
  }
  if(st.state==='present'){
    var t=long?ATT_LEVELS[st.level]:ATT_SHORT[st.level];
    if(st.rec.type==='makeup') t=(long?'Học bù · ':'B ')+t;
    if(st.rec.type==='manual'&&long) t+=' (GV ghi)';
    return '<span class="att-c l'+st.level+'">'+t+'</span>';
  }
  if(st.state==='absent') return '<span class="att-c ab"'+(st.abs?' title="'+esc(st.abs.reason)+'"':'')+'>'+(st.abs?(long?'Vắng có phép: '+esc(st.abs.reason):'P'):(long?'Vắng':'V'))+'</span>'
    +(st.mk&&long?' <span class="tiny muted">(đã đăng ký học bù)</span>':'');
  if(st.state==='open') return '<span class="att-c op">'+(long?'Đang mở điểm danh':'•')+'</span>';
  return long&&st.abs?'<span class="tiny muted">Đã báo vắng: '+esc(st.abs.reason)+'</span>':'';
}

/* =====================================================================
   TAB "ĐIỂM DANH" CỦA GIẢNG VIÊN
   ===================================================================== */
function renderAttendance(){
  var host=document.getElementById('adminBody');
  var classes=DB.classes.slice();
  if(!classes.length){ host.innerHTML='<div class="alert info">Chưa có lớp nào.</div>'; return; }
  if(!S.attClass || !classOf(S.attClass)) S.attClass=classes[0].id;
  var c=classOf(S.attClass), ss=attSessions(c.id), cfg=classAtt(c);
  var studs=DB.users.filter(function(u){ return u.role==='student' && u.classId===c.id; })
    .sort(function(a,b){ var ga=(groupOf(a.groupId)||{}).name||'', gb=(groupOf(b.groupId)||{}).name||'';
      return ga.localeCompare(gb,'vi',{numeric:true}) || String(a.name).localeCompare(String(b.name),'vi'); });
  var key=function(name,mssv,id){ return esc(attNorm(name+' '+(mssv||'')+' '+(id||''))); };

  var h='<div class="sch-bar"><select class="gs-sel" onchange="S.attClass=this.value;S.attQ=\'\';renderAttendance()">';
  classes.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+' · '+esc(x.course)+'</option>'; });
  h+='</select><input id="attQ" class="att-q" placeholder="Tìm tên hoặc MSSV…" value="'+esc(S.attQ||'')+'" oninput="attFilter(this.value)">';
  h+='<div style="flex:1"></div><button class="btn-ghost btn-sm" onclick="openAttSettings()">Cài đặt</button>';
  if(ss.length) h+='<button class="btn-ghost btn-sm" onclick="openAttExport()">Xuất Excel</button>';
  h+='</div>';
  h+='<p class="tiny muted" style="margin:-4px 0 10px;">'+(cfg.warnOn?'Cảnh báo khi vắng từ '+cfg.warnMax+' buổi':'Cảnh báo vắng: tắt')+'</p>';
  if(DB.attCfg && !DB.attCfg.roomSet) h+='<div class="alert warn">Chưa cài vị trí phòng thí nghiệm nên sinh viên chưa điểm danh được. '+(isAdmin()?'Bấm <b>Cài đặt</b> để lưu vị trí.':'Báo quản trị hệ thống cài đặt.')+'</div>';
  if(!ss.length){ h+='<div class="alert info">Lớp chưa có lịch. Tạo lịch ở tab <b>Lịch học</b>.</div>'; host.innerHTML=h; return; }

  /* --- bảng sinh viên × buổi --- */
  h+='<div class="panel"><div class="panel-body flush" style="overflow-x:auto;"><table class="sch-tbl att-tbl"><thead><tr><th style="min-width:190px;">Sinh viên</th>';
  ss.forEach(function(s){ h+='<th class="att-h">Buổi '+s.ord+'<div>'+fmtDMY(s.date)+'</div></th>'; });
  h+='<th class="att-h">Đã học</th><th class="att-h">Vắng</th><th class="att-h">Có phép</th><th class="att-h">Học bù</th></tr></thead><tbody>';
  if(!studs.length) h+='<tr><td colspan="'+(ss.length+5)+'" class="muted">Lớp chưa có sinh viên.</td></tr>';
  studs.forEach(function(u){
    var sm=attSummary(u.id,c.id), pg=attProgress(u.id,c.id);
    h+='<tr class="att-row'+(sm.warn?' att-warnrow':'')+'" data-k="'+key(u.name,u.mssv,u.id)+'" data-uid="'+esc(u.id)+'"><td>'+(sm.warn?'<span title="Vượt ngưỡng vắng">⚠ </span>':'')+esc(u.name)
      +'<div class="tiny muted">'+esc(u.mssv||u.id)+' · '+esc((groupOf(u.groupId)||{}).name||'')+'</div></td>';
    ss.forEach(function(s){ h+='<td class="att-td" onclick="openAttCell(\''+esc(u.id)+'\','+s.no+')">'+attCellText(u.id,c.id,s,false)+'</td>'; });
    h+='<td class="att-td">'+pg.learned+'/'+pg.total+'</td><td class="att-td"><b>'+pg.absent+'</b></td><td class="att-td">'+sm.excused+'</td><td class="att-td">'+attMakeupCount(u.id,c.id)+'</td></tr>';
  });
  h+='</tbody></table></div></div>';
  h+='<div class="att-legend"><span><i class="att-c l0">✓</i>Đúng giờ</span><span><i class="att-c l1">10–20\'</i><i class="att-c l2">20–30\'</i><i class="att-c l3">&gt;30\'</i>Trễ</span>'
    +'<span><i class="att-c l0 mk">B ✓</i>Học bù</span><span><i class="att-c ab">V</i>Vắng không phép</span><span><i class="att-c ab">P</i>Vắng có phép</span>'
    +'<span class="muted">Số nhỏ dưới ký hiệu là giờ điểm danh · di chuột lên ô P để xem lý do</span></div>';
  h+='<div id="attOne"></div>';

  /* --- báo vắng --- */
  var dateOf=function(no){ var s=ss.find(function(x){return x.no===Number(no);}); return s?s.date:''; };
  var abs=DB.absences.filter(function(r){ return String(r.classId)===String(c.id); }).sort(function(a,b){ return sessOrd(c.id,a.no)-sessOrd(c.id,b.no) || String(userName(a.studentId)).localeCompare(userName(b.studentId),'vi'); });
  h+='<div class="panel"><div class="panel-head"><h3>Báo vắng</h3><span class="note">'+abs.length+' lượt</span></div><div class="panel-body flush" style="overflow-x:auto;">';
  if(!abs.length) h+='<p class="muted" style="margin:14px 18px;">Chưa có sinh viên nào báo vắng.</p>';
  else{
    h+='<table class="list att-list"><thead><tr><th>Sinh viên</th><th style="width:110px;">MSSV</th><th style="width:70px;">Buổi</th><th style="width:170px;">Thời gian</th><th>Lý do vắng</th></tr></thead><tbody>';
    abs.forEach(function(r){
      var u=DB.users.find(function(x){return x.id===r.studentId;})||{};
      h+='<tr data-k="'+key(u.name||r.studentId,u.mssv,r.studentId)+'"><td>'+esc(u.name||r.studentId)+'</td><td>'+esc(u.mssv||'')+'</td><td>'+sessOrd(c.id,r.no)+'</td><td>'+dayFull(dateOf(r.no))+'</td><td>'+esc(r.reason)+'</td></tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div></div>';

  /* --- học bù: SV lớp này đi bù nơi khác và SV lớp khác đến bù ở lớp này --- */
  var mk=DB.makeups.filter(function(r){ return String(r.classId)===String(c.id) || String(r.hostClassId)===String(c.id); })
    .sort(function(a,b){ return (a.hostDate+a.hostStart).localeCompare(b.hostDate+b.hostStart); });
  h+='<div class="panel"><div class="panel-head"><h3>Đăng ký học bù</h3><span class="note">'+mk.length+' lượt</span></div><div class="panel-body flush" style="overflow-x:auto;">';
  if(!mk.length) h+='<p class="muted" style="margin:14px 18px;">Chưa có đăng ký học bù.</p>';
  else{
    h+='<table class="list att-list"><thead><tr><th>Sinh viên</th><th style="width:100px;">MSSV</th><th>Buổi vắng</th><th>Học bù tại</th><th>GV phụ trách lớp bù</th><th style="width:150px;">Tình trạng</th></tr></thead><tbody>';
    mk.forEach(function(r){
      var u=DB.users.find(function(x){return x.id===r.studentId;})||{};
      var rec=DB.attendance.find(function(a){ return a.studentId===r.studentId && String(a.classId)===String(r.classId) && Number(a.no)===r.missedNo && a.type==='makeup'; });
      var guest=String(r.classId)!==String(c.id);
      h+='<tr data-k="'+key(r.studentName,r.studentMssv||u.mssv,r.studentId)+'"><td>'+esc(r.studentName)+(guest?'<div class="tiny muted">SV lớp '+esc(r.className)+'</div>':'')+'</td>'
        +'<td>'+esc(r.studentMssv||u.mssv||'')+'</td>'
        +'<td>Buổi '+sessOrd(r.classId,r.missedNo)+(r.missedDate||(!guest&&dateOf(r.missedNo))?'<div class="tiny muted">'+dayFull(r.missedDate||dateOf(r.missedNo))+'</div>':'')+'</td>'
        +'<td>'+esc(r.hostClassName)+', buổi '+sessOrd(r.hostClassId,r.hostNo)+'<div class="tiny muted">'+dayFull(r.hostDate)+', '+esc(r.hostStart)+'–'+esc(r.hostEnd)+'</div></td>'
        +'<td>'+esc(r.hostTeacherName||'—')+'</td>'
        +'<td>'+(rec?'<span class="att-c l0">Đã điểm danh'+(rec.time?' '+esc(rec.time):'')+'</span>':'<span class="att-c fu">Chưa điểm danh</span>')+'</td></tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div></div>';
  host.innerHTML=h;
  if(S.attQ) attFilter(S.attQ);
}
function attNorm(x){ return String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d'); }
/* Lọc theo tên/MSSV trên cả 3 bảng; còn đúng 1 SV thì hiện bảng chi tiết của bạn đó. */
function attFilter(q){
  S.attQ=q; var k=attNorm(q).trim();
  var rows=document.querySelectorAll('#adminBody tr[data-k]'), hit=[];
  rows.forEach(function(tr){ var ok=!k || tr.getAttribute('data-k').indexOf(k)>=0; tr.style.display=ok?'':'none'; if(ok&&tr.classList.contains('att-row')) hit.push(tr.getAttribute('data-uid')); });
  var box=document.getElementById('attOne'); if(!box) return;
  if(k && hit.length===1){
    var u=DB.users.find(function(x){return x.id===hit[0];});
    box.innerHTML='<div class="panel"><div class="panel-head"><h3>Điểm danh của '+esc(u.name)+'</h3><span class="note">'+esc(u.mssv||u.id)+'</span></div><div class="panel-body flush" style="overflow-x:auto;">'+attDetailTable(u.id,S.attClass)+'</div></div>';
  }else box.innerHTML='';
}

function openAttCell(uid, no){
  var c=classOf(S.attClass), s=attSessions(c.id).find(function(x){return x.no===no;}), st=attState(uid,c.id,s);
  var b='<p style="margin:0 0 10px;"><b>'+esc(userName(uid))+'</b> · buổi '+no+' ('+sdVN(s.date)+')</p>';
  if(st.rec) b+='<p class="tiny muted">Đang ghi: '+ATT_LEVELS[st.level]+(st.rec.time?' lúc '+esc(st.rec.time):'')+(st.rec.type==='makeup'?' (học bù)':'')+(st.rec.type==='manual'?' (GV ghi)':'')+(st.rec.dist!==''&&st.rec.dist!=null?' · cách phòng '+st.rec.dist+' m':'')+'</p>';
  if(st.abs) b+='<p class="tiny muted">Báo vắng: '+esc(st.abs.reason)+'</p>';
  b+='<div class="att-pick">';
  ATT_LEVELS.forEach(function(l,i){ b+='<button class="btn-ghost" onclick="setAttCell(\''+esc(uid)+'\','+no+','+i+')">'+l+'</button>'; });
  b+='<button class="btn-ghost" style="color:#c62828;" onclick="setAttCell(\''+esc(uid)+'\','+no+',\'absent\')">Vắng</button></div>';
  modalOpen('Sửa điểm danh', b, null, 460);
}
function setAttCell(uid,no,level){
  var tId=showToast('Đang lưu…','loading');
  gasPost('setAttendance',{classId:S.attClass, studentId:uid, no:no, level:level}).then(function(res){
    if(!res||!res.ok){ updateToast(tId,res&&res.error==='forbidden'?'Lớp này không thuộc quyền của bạn.':'Không lưu được.','error'); return; }
    updateToast(tId,'Đã lưu.','success'); closeModal(); refreshAndRender(function(){ goAdmin('attend'); });
  });
}

function openAttSettings(){
  var c=classOf(S.attClass), cfg=classAtt(c), g=DB.attCfg||{};
  var b='<div class="tiny muted" style="margin-bottom:8px;">Lớp '+esc(c.name)+'</div>';
  b+='<label style="display:flex;gap:8px;align-items:center;margin-bottom:8px;"><input type="checkbox" id="asWarn"'+(cfg.warnOn?' checked':'')+'> Cảnh báo sinh viên khi số buổi vắng ≥ <input id="asMax" type="number" min="1" max="11" value="'+(cfg.warnMax||3)+'" style="width:64px;"> buổi</label>';
  b+='<div class="field"><label>Thang chuyên cần (cả bộ môn)</label><table class="list att-scale"><tbody>';
  ATT_LEVELS.forEach(function(l,i){ b+='<tr><td>'+l+'</td><td class="tiny muted">'+ATT_LEVEL_MIN[i]+'</td><td style="text-align:right;"><b>'+Math.round(ATT_W_DEFAULT[i]*100)+'</b></td></tr>'; });
  b+='<tr><td>Vắng (có hoặc không phép)</td><td class="tiny muted">học bù được tính lại</td><td style="text-align:right;"><b>0</b></td></tr></tbody></table></div>';
  if(isAdmin()){
    b+='<div style="border-top:1px solid var(--line-soft);margin-top:14px;padding-top:12px;"><div class="tiny muted" style="margin-bottom:8px;">Cài đặt chung (mọi lớp) — chỉ quản trị</div>';
    b+='<div class="field"><label>Vị trí phòng thí nghiệm</label><div style="display:flex;gap:6px;flex-wrap:wrap;"><input id="asLat" placeholder="Vĩ độ" value="'+esc(g.roomLat==null?'':g.roomLat)+'" style="width:130px;"><input id="asLng" placeholder="Kinh độ" value="'+esc(g.roomLng==null?'':g.roomLng)+'" style="width:130px;">'
      +'<button class="btn-ghost btn-sm" onclick="grabRoomPos(this)">Lấy vị trí hiện tại</button></div><div class="tiny muted">Đứng trong phòng thí nghiệm rồi bấm “Lấy vị trí hiện tại”.</div></div>';
    b+='<div style="display:flex;gap:12px;"><div class="field"><label>Bán kính cho phép (m)</label><input id="asRad" type="number" value="'+(g.radius||100)+'" style="width:110px;"></div>';
    b+='<div class="field"><label>Lời nhắn tự động sau khi báo vắng</label><textarea id="asMsg" rows="3">'+esc(g.absenceMessage||'')+'</textarea></div></div>';
  }
  modalOpen('Cài đặt điểm danh', b, '<button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="saveAttSettings()">Lưu</button>', 560);
}
function grabRoomPos(btn){
  if(!navigator.geolocation){ alert('Trình duyệt không hỗ trợ định vị.'); return; }
  btn.disabled=true; btn.textContent='Đang lấy…';
  navigator.geolocation.getCurrentPosition(function(p){
    document.getElementById('asLat').value=p.coords.latitude.toFixed(6);
    document.getElementById('asLng').value=p.coords.longitude.toFixed(6);
    btn.disabled=false; btn.textContent='Lấy lại ('+Math.round(p.coords.accuracy)+' m)';
  }, function(){ alert('Không lấy được vị trí.'); btn.disabled=false; btn.textContent='Lấy vị trí hiện tại'; }, {enableHighAccuracy:true,timeout:20000,maximumAge:0});
}
function saveAttSettings(){
  var v=function(id){ var e=document.getElementById(id); return e?e.value.trim():''; };
  var att={warnOn:document.getElementById('asWarn').checked, warnMax:Number(v('asMax'))||0};
  var jobs=[gasPost('saveClassAttend',{classId:S.attClass, att:JSON.stringify(att)})];
  if(isAdmin()){
    var lat=v('asLat'), lng=v('asLng');
    if((lat==='')!==(lng==='')||(lat!==''&&(isNaN(+lat)||isNaN(+lng)))){ alert('Nhập đủ vĩ độ và kinh độ dạng số.'); return; }
    jobs.push(gasPost('saveAttendConfig',{roomLat:lat, roomLng:lng, radius:Number(v('asRad'))||100, absenceMessage:v('asMsg')}));
  }
  var tId=showToast('Đang lưu cài đặt…','loading');
  Promise.all(jobs).then(function(rs){
    if(rs.some(function(r){ return !r||!r.ok; })){ updateToast(tId,'Không lưu được — thử lại.','error'); return; }
    updateToast(tId,'Đã lưu cài đặt.','success'); closeModal(); refreshAndRender(function(){ goAdmin('attend'); });
  });
}

/* Đổ điểm chuyên cần (0–100) vào Assess, giữ nguyên điểm lý thuyết đã có. */
function pushAttendanceScores(){
  var c=classOf(S.attClass), ss=attSessions(c.id), today=srvToday();
  var left=ss.filter(function(s){ return s.date>today; }).length;
  var studs=DB.users.filter(function(u){ return u.role==='student' && u.classId===c.id && u.groupId; });
  if(!studs.length){ alert('Lớp chưa có sinh viên trong nhóm.'); return; }
  var msg='Ghi điểm chuyên cần cho '+studs.length+' sinh viên vào tab Chấm cá nhân (ghi đè điểm chuyên cần đang có)?';
  if(left) msg+='\n\nLưu ý: còn '+left+' buổi chưa diễn ra — các buổi này đang tính 0 điểm.';
  if(!confirm(msg)) return;
  var rows=studs.map(function(u){
    var a=DB.assess.find(function(x){ return x.studentId===u.id && x.course===c.course; })||{};
    return {studentId:u.id, course:c.course, theory:(a.theory==null?'':a.theory), attendance:attSummary(u.id,c.id).scoreFinal, note:a.note||''};
  });
  var tId=showToast('Đang ghi điểm chuyên cần…','loading');
  gasPost('saveAssess',{rows:JSON.stringify(rows)}).then(function(res){
    if(!res||!res.ok){ updateToast(tId,'Không lưu được — thử lại.','error'); return; }
    updateToast(tId,'Đã ghi điểm chuyên cần cho '+res.saved+' sinh viên.','success');
    refreshAndRender(function(){ goAdmin('attend'); });
  });
}

/* ---------- xuất Excel ---------- */
function openAttExport(){
  var c=classOf(S.attClass), ss=attSessions(c.id);
  var studs=DB.users.filter(function(u){ return u.role==='student' && u.classId===c.id; }).sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'vi'); });
  var b='<label class="att-opt"><input type="radio" name="exT" value="day" checked> Theo buổi: cả lớp trong một buổi <select id="exDay">';
  ss.forEach(function(s){ b+='<option value="'+s.no+'">Buổi '+s.ord+' · '+sdVN(s.date)+'</option>'; });
  b+='</select></label>';
  b+='<label class="att-opt"><input type="radio" name="exT" value="stu"> Theo sinh viên: tất cả các buổi <select id="exStu">';
  studs.forEach(function(u){ b+='<option value="'+esc(u.id)+'">'+esc(u.name)+'</option>'; });
  b+='</select></label>';
  b+='<label class="att-opt"><input type="radio" name="exT" value="all"> Toàn bộ lớp (bảng tổng hợp)</label>';
  modalOpen('Xuất Excel điểm danh', b, '<button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="doAttExport()">Xuất</button>', 560);
}
function attRowInfo(uid, cid, s){
  var i=attSessionInfo(uid,cid,s);
  return [i.status, i.time, i.late, i.note];
}
function doAttExport(){
  if(typeof XLSX==='undefined'){ alert('Chưa tải được thư viện Excel.'); return; }
  var c=classOf(S.attClass), ss=attSessions(c.id), t=document.querySelector('input[name="exT"]:checked').value;
  var studs=DB.users.filter(function(u){ return u.role==='student' && u.classId===c.id; }).sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'vi'); });
  var rows, name, safe=function(x){ /* bỏ dấu: tên file có dấu bị một số trình duyệt đổi thành "download" */
    return String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^\w.-]+/g,'_'); };
  if(t==='day'){
    var s=ss.find(function(x){ return x.no===Number(document.getElementById('exDay').value); });
    rows=[['Lớp',c.name,'Buổi',s.ord,'Ngày',fmtDMY(s.date)],[],['STT','MSSV','Họ tên','Nhóm','Tình trạng','Giờ điểm danh','Trễ (phút)','Ghi chú']];
    studs.forEach(function(u,i){ rows.push([i+1,u.mssv||'',u.name,(groupOf(u.groupId)||{}).name||''].concat(attRowInfo(u.id,c.id,s))); });
    name='DiemDanh_'+safe(c.name)+'_Buoi'+s.ord+'.xlsx';
  }else if(t==='stu'){
    var u=studs.find(function(x){ return x.id===document.getElementById('exStu').value; }), sm=attSummary(u.id,c.id);
    var pg=attProgress(u.id,c.id);
    rows=[['Sinh viên',u.name,'MSSV',u.mssv||'','Lớp',c.name],[],['Buổi','Ngày','Nội dung buổi học','Tình trạng','Giờ điểm danh','Trễ (phút)','Ghi chú']];
    attDetail(u.id,c.id).forEach(function(r){ rows.push([r.no,fmtDMY(r.date),r.content,r.status,r.time,r.late,r.note]); });
    rows.push([],['Đã học',pg.learned+'/'+pg.total,'Vắng',sm.absent,'Có phép',sm.excused,'Học bù',attMakeupCount(u.id,c.id)]);
    name='DiemDanh_'+safe(u.name)+'.xlsx';
  }else{
    rows=[['STT','MSSV','Họ tên','Nhóm'].concat(ss.map(function(s){ return 'Buổi '+s.ord+' ('+fmtDMY(s.date)+')'; })).concat(['Vắng','Có phép','Học bù'])];
    studs.forEach(function(u,i){
      var sm=attSummary(u.id,c.id);
      rows.push([i+1,u.mssv||'',u.name,(groupOf(u.groupId)||{}).name||''].concat(ss.map(function(s){ return attRowInfo(u.id,c.id,s)[0]; })).concat([sm.absent,sm.excused,attMakeupCount(u.id,c.id)]));
    });
    name='DiemDanh_'+safe(c.name)+'_TongHop.xlsx';
  }
  var wb=XLSX.utils.book_new(), ws=XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb,ws,'Điểm danh');
  XLSX.writeFile(wb,name);
  closeModal(); showToast('Đã xuất '+name,'success');
}

/* ---------- CSS ---------- */
(function(){
  if(document.getElementById('attCss')) return;
  var st=document.createElement('style'); st.id='attCss';
  st.textContent=[
  '.att-sum{display:flex;gap:28px;flex-wrap:wrap;margin:0 0 14px;}',
  '.att-sum>div{display:flex;align-items:baseline;gap:6px;}',
  '.att-sum .k{font-size:13px;color:var(--ink-soft);}',
  '.att-sum b{font-size:22px;color:var(--ink);}',
  '.att-sum b.bad{color:#c62828;}',
  '.att-card{border-radius:22px;padding:24px 26px;margin-bottom:18px;border:1px solid var(--line-soft);background:var(--surface);}',
  '.att-title{display:flex;align-items:center;gap:10px;}',
  '.att-title svg{width:22px;height:22px;flex:none;}',
  '.att-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 16px;}',
  '.att-tiles>div{background:var(--surface);border:1px solid var(--line-soft);border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:1px;}',
  '.att-tiles span{font-size:12px;color:var(--ink-soft);}',
  '.att-tiles b{font-size:24px;line-height:1.15;color:var(--ink);}',
  '.att-tiles b small{font-size:14px;color:var(--ink-soft);font-weight:500;}',
  '.att-tiles b.bad{color:#c62828;}',
  '.att-tiles em{font-style:normal;font-size:11.5px;color:var(--ink-soft);}',
  '.att-pill{display:inline-flex;align-items:center;justify-content:center;gap:10px;border:none;border-radius:16px;padding:15px 30px;font-size:16px;font-weight:700;color:#fff;background:#4f46e5;box-shadow:0 8px 20px rgba(79,70,229,.28);cursor:pointer;white-space:nowrap;}',
  '.att-pill svg{width:20px;height:20px;}',
  '.att-pill:disabled{background:#a5a8c8;box-shadow:none;cursor:not-allowed;}',
  '.att-done-pill{display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border-radius:14px;background:rgba(46,125,50,.1);color:#2e7d32;font-weight:700;font-size:14px;}',
  '.att-done-pill svg{width:18px;height:18px;}',
  '.att-wide{display:flex!important;align-items:center;justify-content:center;gap:10px;text-transform:uppercase;letter-spacing:.03em;}',
  '.att-wide svg{width:17px;height:17px;}',
  '.att-card.ci{border:2px dashed rgba(79,70,229,.35);background:color-mix(in srgb,#4f46e5 4%,var(--surface));}',
  '.att-card.ab{border-color:rgba(216,27,69,.28);background:color-mix(in srgb,#d81b45 5%,var(--surface));}',
  '.att-card.mk{border-color:var(--gold-line);background:color-mix(in srgb,#f59e0b 5%,var(--surface));}',
  '.att-head{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;}',
  '.att-title{font-size:17px;font-weight:700;color:var(--ink);}',
  '.att-card.ci .att-title{color:#3730a3;}',
  '.att-card.ab .att-title{color:#c62828;}',
  '.att-card.mk .att-title{color:#b45309;}',
  '.att-desc{font-size:13.5px;color:var(--ink-soft);margin-top:4px;}',
  '.att-big{padding:12px 26px;font-size:15px;border-radius:12px;}',
  '.att-lbl{display:block;text-align:center;font-size:12px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:var(--ink-soft);margin:16px 0 6px;}',
  '.att-card select,.att-card textarea{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--surface);font-size:15px;font-weight:600;color:var(--ink);}',
  '.att-card textarea{font-weight:400;}',
  '.att-card.ab select,.att-card.ab textarea{border-color:rgba(216,27,69,.25);}',
  '.att-card.mk select{border-color:var(--gold-line);}',
  '.att-wide{display:block;width:100%;margin-top:16px;padding:14px;border:none;border-radius:14px;font-size:15px;font-weight:700;color:#fff;cursor:pointer;}',
  '.att-wide:disabled{opacity:.5;cursor:not-allowed;}',
  '.att-wide.red{background:#d81b45;}',
  '.att-wide.amber{background:#f59e0b;}',
  '.att-done{margin-top:12px;font-size:13px;color:var(--ink-soft);}',
  '.att-hint{font-size:12px;color:var(--ink-soft);}',
  '.att-ok{font-size:13px;color:var(--green,#1a7f4b);font-weight:600;}',
  '.att-count{font-size:13px;color:var(--ink-soft);}',
  '.att-count.warn{color:#c62828;font-weight:600;}',
  '.att-links{font-size:13px;margin-left:auto;}',
  '.att-links a{color:var(--accent-text);text-decoration:none;}',
  '.att-mk{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;padding:6px 0;border-bottom:1px solid var(--line-soft);}',
  '.att-tbl th.att-h{text-align:center;font-size:12px;white-space:nowrap;}',
  '.att-tbl th.att-h div{font-weight:400;font-size:11px;}',
  '.att-td{text-align:center;cursor:pointer;white-space:nowrap;}',
  '.att-td:hover{background:var(--line-soft);}',
  '.att-c{font-size:12px;font-weight:600;padding:2px 6px;border-radius:5px;}',
  '.att-c.l0{color:var(--green,#1a7f4b);}',
  '.att-c.l1{color:var(--gold);}',
  '.att-c.l2,.att-c.l3{color:var(--gold);background:var(--gold-soft);}',
  '.att-c.ab{color:#c62828;background:rgba(198,40,40,.08);}',
  '.att-c.op{color:var(--accent-text);}',
  '.att-warnrow td:first-child{color:#c62828;}',
  '.att-t{font-size:10.5px;color:var(--ink-soft);margin-top:2px;}',
  '.att-legend{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;font-size:12.5px;color:var(--ink);margin:2px 0 14px;}',
  '.att-legend span{display:inline-flex;align-items:center;gap:5px;}',
  '.att-legend i{font-style:normal;}',
  '.att-legend .muted{color:var(--ink-soft);font-size:12px;}',
  '.att-c.mk{color:var(--accent-text);}',
  '.att-c.fu{color:var(--ink-soft);font-weight:500;}',
  '.att-q{min-width:220px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);font-size:14px;}',
  '.att-list td,.att-hist td{vertical-align:top;}',
  '.att-pick{display:flex;flex-wrap:wrap;gap:8px;}',
  '.att-opt{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px;font-size:14px;}',
  '.m-only{display:none;}',
  '@media (max-width:640px){',
  '  .m-only{display:inline;font-weight:400;color:var(--ink-soft);}',
  '  table.m-cards td.m-hide{display:none;}',
  '  .att-card{padding:20px 18px;border-radius:22px;}',
  '  .att-title{font-size:18px;}',
  '  .att-head{flex-direction:column;align-items:stretch;gap:18px;}',
  '  .att-pill{align-self:center;padding:16px 34px;font-size:17px;}',
  '  .att-done-pill{align-self:center;}',
  '  .att-tiles{gap:8px;}',
  '  .att-tiles>div{padding:10px 12px;}',
  '  .att-tiles b{font-size:21px;}',
  '  .att-sum{gap:10px 18px;}',
  '  .att-sum b{font-size:20px;}',
  '  .att-mk{flex-direction:column;align-items:stretch;}',
  '  .att-q{min-width:0;width:100%;}',
  '}'
  ].join('\n');
  document.head.appendChild(st);
})();
