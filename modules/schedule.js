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

var SESSION_KINDS = [
  ['tq','Tổng quan thiết bị'],
  ['tn','Làm thí nghiệm'],
  ['bc','Làm báo cáo'],
  ['on','Ôn thi'],
  ['thi','Thi'],
  ['thilai','Dự trữ thi lại'],
  ['nghi','Nghỉ'],
  ['lt','Lý thuyết']
];
var ATTEND_KINDS = {tq:true, tn:true, bc:true, on:true};
function kindLabel(k){ var x=SESSION_KINDS.find(function(a){return a[0]===k;}); return x?x[1]:(k||''); }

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
  return k; // 13 phần tử ứng với buổi 3..15
}

/* Sinh buổi 3..15: lấy lần lượt các ngày rơi vào thứ TN hoặc thứ BC của lớp,
   bắt đầu từ ngày buổi 3. Giờ lấy theo thứ của ngày đó. */
function generateSessions(c, firstDate, tpl){
  var kinds=scheduleTemplate(tpl), out=[], d=firstDate, guard=0;
  var lab=Number(c.labDay), rep=Number(c.repDay);
  while(out.length<kinds.length && guard<400){
    var t=sdThu(d);
    if(t===lab || t===rep){
      var k=kinds[out.length], isLab=(t===lab);
      out.push({no:out.length+3, date:d,
                start:isLab?c.labStart:c.repStart, end:isLab?(c.labEnd||''):(c.repEnd||''),
                kind:k, attend:!!ATTEND_KINDS[k], note:''});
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

/* Bài của một nhóm ở một buổi (buổi BC lấy bài của buổi TN ngay trước). */
function labForSession(sessions, rot, groupId, no){
  var list=sessions.slice().sort(function(a,b){return a.no-b.no;});
  var idx=list.findIndex(function(s){return Number(s.no)===Number(no);});
  if(idx<0) return null;
  var s=list[idx];
  if(s.kind==='bc'){ for(var i=idx-1;i>=0;i--){ if(list[i].kind==='tn'){ s=list[i]; break; } if(list[i].kind!=='nghi') return null; } }
  if(s.kind!=='tn') return null;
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
    .sort(function(a,b){return a.no-b.no;});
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
   TAB "LỊCH & LỘ TRÌNH" CỦA GIẢNG VIÊN
   Một bảng: mỗi dòng là một lượt (buổi TN + buổi BC), mỗi cột là một nhóm.
   Ô nhập chi tiết (ngày, giờ, loại buổi, điểm danh, ghi chú) nằm trong nút ⋯.
   ===================================================================== */
function schLoad(cid){
  var c=classOf(cid);
  S.sch={ classId:cid, sessions:sessionsOfClass(cid),
          rotation:JSON.parse(JSON.stringify((c&&c.rotation)||{})),
          firstDate:(c&&c.firstDate)||'', dirty:false };
}
function renderSchedule(){
  var host=document.getElementById('adminBody');
  var classes=DB.classes.slice();
  if(!classes.length){ host.innerHTML='<div class="alert info">Chưa có lớp nào. Tạo lớp ở tab <b>Quản lý nhóm</b>.</div>'; return; }
  if(!S.sch || !classOf(S.sch.classId)) schLoad(classes[0].id);
  var c=classOf(S.sch.classId), st=S.sch;

  var h='<div class="sch-bar"><select onchange="schPickClass(this.value)" style="min-width:220px;">';
  classes.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+' ('+esc(x.course)+')</option>'; });
  h+='</select>';
  if(hasSlots(c)) h+='<span class="sch-slot">Giờ học: TN '+thuName(c.labDay).toLowerCase()+', '+esc(c.labStart)
    +' · Báo cáo '+thuName(c.repDay).toLowerCase()+', '+esc(c.repStart)+'</span>';
  h+='<div class="spacer" style="flex:1"></div>';
  if(st.sessions.length){
    if(st.dirty) h+='<span class="sch-dirty">Chưa lưu</span>';
    h+='<button class="btn-ghost btn-sm" onclick="schOpenGenerate()">Tạo lại</button>';
    h+='<button class="btn-primary" onclick="schSave()">Lưu</button>';
  }
  h+='</div>';

  if(!hasSlots(c)){
    h+='<div class="alert warn">Lớp <b>'+esc(c.name)+'</b> chưa có giờ học cố định. '
      +'<button class="btn-ghost btn-sm" onclick="openEditClass(\''+esc(c.id)+'\')">Khai giờ học</button></div>';
    host.innerHTML=h; return;
  }
  if(!st.sessions.length){
    h+='<div class="panel"><div class="panel-body">'+schGenerateForm()
      +'<div style="margin-top:14px;"><button class="btn-primary" onclick="schGenerate()">Tạo lịch</button></div></div></div>';
    host.innerHTML=h; return;
  }

  var groups=sortedGroups(c.id), labs=labsForCourse(c.course), rows=scheduleRows(st.sessions);
  var seen={}; groups.forEach(function(g){ seen[g.id]={}; });
  h+='<div class="panel"><div class="panel-body flush"><table class="sch-tbl"><thead><tr><th>Buổi</th><th>Ngày</th>';
  groups.forEach(function(g){ h+='<th style="width:120px;">'+esc(g.name)+'</th>'; });
  h+='<th></th>';
  h+='<th style="width:40px;"></th></tr></thead><tbody>';
  rows.forEach(function(r,ri){
    var ss=r.idx.map(function(i){return st.sessions[i];});
    var notes=ss.map(function(s){return s.note;}).filter(Boolean).join('; ');
    var flag=notes || ss.some(function(s){return offSlot(c,s);});
    h+='<tr class="'+(r.lab?'':'sch-other')+(flag?' sch-flag':'')+'">';
    h+='<td class="sch-no">'+ss.map(function(s){return s.no;}).join(' – ')+'</td>';
    h+='<td class="sch-date">'+ss.map(function(s){return sdVN(s.date);}).join(' · ')
      +(notes?'<span class="sch-note">'+esc(notes)+'</span>':'')+'</td>';
    if(r.lab){
      var rot=st.rotation[String(r.tn.no)]||{};
      groups.forEach(function(g){
        var v=rot[g.id], has=(v!==undefined&&v!==''), dup=has&&seen[g.id][String(v)];
        if(has) seen[g.id][String(v)]=1;
        h+='<td><select class="sch-cell'+(dup?' dup':'')+'"'+(dup?' title="Nhóm đã làm bài này ở lượt trước"':'')
          +' onchange="schRot('+r.tn.no+',\''+esc(g.id)+'\',this.value)"><option value="">—</option>';
        labs.forEach(function(l){ h+='<option value="'+esc(l.no)+'"'+(String(l.no)===String(v)?' selected':'')+'>Bài '+esc(l.no)+'</option>'; });
        h+='</select></td>';
      });
      h+='<td class="tiny muted">'+(groups.length?'':'Lớp chưa có nhóm')+'</td>';
    }else{
      h+='<td colspan="'+(groups.length+1)+'">'+kindLabel(r.s.kind)+'</td>';
    }
    h+='<td><button class="sch-more" title="Sửa buổi, dời lịch" onclick="schEditRow('+ri+')">⋯</button></td></tr>';
  });
  h+='</tbody></table></div></div>';
  h+='<p class="tiny muted">Bấm ô bài để đổi bài cho nhóm. Bấm ⋯ để đổi ngày, dời 1 tuần, đổi loại buổi hoặc ghi chú. Dòng tô vàng: có ghi chú hoặc lệch thứ cố định.</p>';
  host.innerHTML=h;
}

function schGenerateForm(){
  return '<div class="sch-start">'
    +'<div class="field" style="margin:0;"><label>Ngày học buổi 3</label><input id="schFirst" type="date" value="'+esc(S.sch.firstDate)+'"></div>'
    +'<label style="display:flex;gap:8px;align-items:center;font-size:14px;padding-bottom:9px;"><input id="schTq" type="checkbox"> Buổi 3 là buổi tổng quan thiết bị</label>'
    +'</div><p class="tiny muted" style="margin:8px 0 0;">Hệ thống tự xếp buổi 3–15 vào 2 thứ cố định của lớp và đề xuất xoay vòng bài cho các nhóm. Buổi 1–2 (lý thuyết) không theo dõi.</p>';
}
function schOpenGenerate(){
  var h='<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:520px;">';
  h+='<div class="modal-head"><h3>Tạo lại lịch</h3><button onclick="closeModal()">×</button></div><div class="modal-body">';
  h+=schGenerateForm();
  h+='<div class="alert warn" style="margin:12px 0 0;">Lịch và bảng xoay vòng hiện tại sẽ bị thay thế.</div>';
  h+='</div><div class="modal-foot"><button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="schGenerate(true)">Tạo lại</button></div></div></div>';
  document.getElementById('modalHost').innerHTML=h;
}
function schPickClass(cid){
  if(S.sch && S.sch.dirty && !confirm('Lịch đang có thay đổi chưa lưu. Bỏ thay đổi và chuyển lớp?')){ renderSchedule(); return; }
  schLoad(cid); renderSchedule();
}
function schGenerate(fromModal){
  var c=classOf(S.sch.classId), d=document.getElementById('schFirst').value, tq=document.getElementById('schTq').checked;
  if(!d){ alert('Chọn ngày học buổi 3.'); return; }
  if(Number(c.labDay)===Number(c.repDay)){ alert('Buổi TN và buổi báo cáo đang trùng thứ. Sửa giờ học của lớp trước.'); return; }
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

/* Hộp sửa một dòng (1 hoặc 2 buổi). */
function schEditRow(ri){
  var rows=scheduleRows(S.sch.sessions), r=rows[ri]; if(!r) return;
  var h='<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal" style="max-width:520px;">';
  h+='<div class="modal-head"><h3>Buổi '+r.idx.map(function(i){return S.sch.sessions[i].no;}).join(' – ')+'</h3><button onclick="closeModal()">×</button></div><div class="modal-body">';
  r.idx.forEach(function(i){
    var s=S.sch.sessions[i];
    h+='<div class="sch-ed">';
    h+='<label>Buổi '+s.no+'</label><select id="ed'+i+'k">';
    SESSION_KINDS.forEach(function(k){ h+='<option value="'+k[0]+'"'+(k[0]===s.kind?' selected':'')+'>'+k[1]+'</option>'; });
    h+='</select>';
    h+='<label>Ngày</label><input id="ed'+i+'d" type="date" value="'+esc(s.date)+'">';
    h+='<label>Giờ</label><div style="display:flex;gap:6px;align-items:center;"><input id="ed'+i+'a" type="time" value="'+esc(s.start)+'"> – <input id="ed'+i+'b" type="time" value="'+esc(s.end)+'"></div>';
    h+='<label>Điểm danh</label><label style="display:flex;gap:8px;align-items:center;color:var(--ink);"><input id="ed'+i+'x" type="checkbox"'+(s.attend?' checked':'')+'> Có điểm danh</label>';
    h+='<label>Ghi chú</label><input id="ed'+i+'n" value="'+esc(s.note)+'" placeholder="Dời do nghỉ lễ">';
    h+='</div>';
  });
  h+='<button class="btn-ghost btn-sm" onclick="schShift('+r.idx[0]+')">Dời từ buổi '+S.sch.sessions[r.idx[0]].no+' trở đi thêm 1 tuần</button>';
  h+='</div><div class="modal-foot"><button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="schApplyRow('+ri+')">Xong</button></div></div></div>';
  document.getElementById('modalHost').innerHTML=h;
}
function schApplyRow(ri){
  var r=scheduleRows(S.sch.sessions)[ri], c=classOf(S.sch.classId);
  r.idx.forEach(function(i){
    var s=S.sch.sessions[i], g=function(x){return document.getElementById('ed'+i+x);};
    var k=g('k').value, wasTn=(s.kind==='tn');
    s.date=g('d').value; s.start=g('a').value; s.end=g('b').value; s.note=g('n').value.trim();
    s.attend=(k!==s.kind)?!!ATTEND_KINDS[k]:g('x').checked;
    s.kind=k;
    if(wasTn&&k!=='tn') delete S.sch.rotation[String(s.no)];
    if(!wasTn&&k==='tn') S.sch.rotation[String(s.no)]=suggestRotation(c,S.sch.sessions)[String(s.no)]||{};
  });
  S.sch.dirty=true; closeModal(); renderSchedule();
}
function schShift(i){
  var s=S.sch.sessions[i];
  if(!confirm('Dời buổi '+s.no+' và mọi buổi sau thêm 7 ngày?')) return;
  for(var j=i;j<S.sch.sessions.length;j++) S.sch.sessions[j].date=sdAdd(S.sch.sessions[j].date,7);
  if(!s.note) s.note='Dời 1 tuần';
  S.sch.dirty=true; closeModal(); renderSchedule();
}
function schSave(){
  var st=S.sch, bad=st.sessions.filter(function(s){return !s.date;});
  if(bad.length){ alert('Buổi '+bad.map(function(s){return s.no;}).join(', ')+' chưa có ngày.'); return; }
  var btn=document.querySelector('#adminBody .sch-bar .btn-primary'); if(btn){btn.disabled=true;btn.textContent='Đang lưu…';}
  var tId=showToast('Đang lưu lịch…','loading');
  gasPost('saveSchedule',{classId:st.classId, firstDate:st.firstDate,
                          sessions:JSON.stringify(st.sessions), rotation:JSON.stringify(st.rotation)})
    .then(function(res){
      if(!res||!res.ok){
        updateToast(tId, res&&res.error==='forbidden'?'Lớp này không thuộc quyền của bạn.':
                         res&&res.error==='unknown-action'?'Máy chủ chưa cập nhật (cần Code.gs v7).':'Không lưu được — thử lại.','error');
        if(btn){btn.disabled=false;btn.textContent='Lưu';} return;
      }
      updateToast(tId,'Đã lưu lịch.','success');
      var cid=st.classId;
      refreshAndRender(function(){ schLoad(cid); goAdmin('schedule'); });
    })
    .catch(function(err){ updateToast(tId,'Không kết nối được máy chủ.','error'); console.error(err); if(btn){btn.disabled=false;btn.textContent='Lưu';} });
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
    h+='<div class="t">'+esc(what)+'</div>'+(lab!==null?'<div class="u">'+esc(shortTitle(lab))+'</div>':'')+(next.note?'<div class="u">'+esc(next.note)+'</div>':'')+'</div>';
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
  if(next){ var nl=labForSession(ss,rot,g.id,next.no); if(nl!==null) curTn=String(nl); }
  var placed={};
  h+='<div class="rt-steps">';
  scheduleRows(ss).forEach(function(r){
    if(r.lab){
      var v=(rot[String(r.tn.no)]||{})[g.id]; if(v===undefined||v==='') return;
      placed[String(v)]=1;
      h+=labStep(v, sdVN(r.tn.date)+(r.bc?' · '+sdVN(r.bc.date):''), (r.bc||r.tn).date<today);
    }else if(r.s.kind==='tq'||r.s.kind==='on'||r.s.kind==='thi'){
      h+='<div class="rt-step exam"><div class="n">'+kindLabel(r.s.kind)+'</div><div class="dt">'+sdVN(r.s.date)+'</div></div>';
    }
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
