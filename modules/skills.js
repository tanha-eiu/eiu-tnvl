/* =====================================================================
   ĐÁNH GIÁ KỸ NĂNG (giai đoạn 4) — cần schedule.js, attendance.js, Code.gs v11
   ---------------------------------------------------------------------
   Thang 0–3 cho mỗi kỹ năng, GV chấm từng SV ở mỗi buổi làm thí nghiệm.
   Không tính vào điểm học phần: dùng để theo dõi và làm minh chứng kiểm định.
   Danh sách kỹ năng dùng chung cả bộ môn (admin sửa trong tab Kỹ năng).
   ===================================================================== */
var SK_LEVEL_DEFAULT=['Chưa làm được','Làm được nhưng GV phải nhắc nhiều','Tự làm được, còn lỗi nhỏ','Tự làm đúng hoàn toàn, có thể hướng dẫn bạn khác'];
function skCfg(){ var c=DB.skillCfg||{}; return { skills:c.skills||[], levels:(c.levels&&c.levels.length===4)?c.levels:SK_LEVEL_DEFAULT }; }
function skEvals(){ return (DB.skillEvals||[]).filter(function(e){ return !e.classAvg; }); }
function skRound(x){ return x==null?null:Math.round(x*100)/100; }
function skFmt(x){ return x==null?'—':String(skRound(x)).replace('.',','); }
/* Màu theo mức 0–3 (đỏ → vàng → xanh). */
function skColor(x){
  if(x==null) return 'transparent';
  var t=Math.max(0,Math.min(1,x/3));
  var h=Math.round(4+t*136);                 /* 4° đỏ → 140° xanh */
  return 'hsla('+h+',65%,45%,.32)';
}
/* Trung bình theo kỹ năng của một tập đánh giá. */
function skAvg(list){
  var sum={}, cnt={};
  list.forEach(function(e){ Object.keys(e.levels||{}).forEach(function(k){ var v=Number(e.levels[k]); if(isNaN(v)) return; sum[k]=(sum[k]||0)+v; cnt[k]=(cnt[k]||0)+1; }); });
  var o={}; Object.keys(sum).forEach(function(k){ o[k]=sum[k]/cnt[k]; }); o._cnt=cnt; return o;
}

/* =====================================================================
   TAB "KỸ NĂNG" CỦA GIẢNG VIÊN
   ===================================================================== */
function renderSkillsTab(){
  var host=document.getElementById('adminBody');
  var classes=DB.classes.slice();
  if(!classes.length){ host.innerHTML='<div class="alert info">Chưa có lớp nào.</div>'; return; }
  if(!S.skClass || !classOf(S.skClass)) S.skClass=classes[0].id;
  S.skMode=S.skMode||'grade';
  var c=classOf(S.skClass);
  var h='<div class="sch-bar"><select onchange="skPickClass(this.value)" style="min-width:220px;">';
  classes.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+' ('+esc(x.course)+')</option>'; });
  h+='</select><div class="sk-seg"><button class="'+(S.skMode==='grade'?'on':'')+'" onclick="skMode(\'grade\')">Chấm theo buổi</button><button class="'+(S.skMode==='sum'?'on':'')+'" onclick="skMode(\'sum\')">Tổng hợp</button></div>';
  h+='<div style="flex:1"></div>';
  if(isAdmin()) h+='<button class="btn-ghost btn-sm" onclick="skEditList()">Danh sách kỹ năng</button>';
  h+='</div>';
  host.innerHTML=h+'<div id="skBody"></div>';
  if(!skCfg().skills.length){ document.getElementById('skBody').innerHTML='<div class="alert warn">Chưa có danh sách kỹ năng. Cần Code.gs v11.</div>'; return; }
  if(S.skMode==='grade') skRenderGrade(c); else skRenderSum(c);
}
function skPickClass(v){ if(S.skDirty && !confirm('Có đánh giá chưa lưu. Bỏ và chuyển lớp?')) { renderSkillsTab(); return; } S.skClass=v; S.skNo=null; S.skDraft=null; S.skDirty=false; S.skStu=null; S.skGroup=null; S.skOpen=undefined; renderSkillsTab(); }
function skMode(m){ if(S.skDirty && m!=='grade' && !confirm('Có đánh giá chưa lưu. Bỏ thay đổi?')) return; if(m!=='grade'){ S.skDraft=null; S.skDirty=false; } S.skMode=m; renderSkillsTab(); }

/* ---------- chấm theo buổi ---------- */
function skRenderGrade(c){
  var box=document.getElementById('skBody'), cfg=skCfg();
  var tns=sessionsOfClass(c.id).filter(function(s){ return s.kind==='tn'; }), today=srvToday();
  if(!tns.length){ box.innerHTML='<div class="alert info">Lớp chưa có lịch. Tạo lịch ở tab <b>Lịch học</b>.</div>'; return; }
  if(!S.skNo || !tns.some(function(s){ return s.no===S.skNo; })){
    var cur=tns.filter(function(s){ return s.date<=today; }).pop()||tns[0]; S.skNo=cur.no; S.skDraft=null;
  }
  var s=tns.find(function(x){ return x.no===S.skNo; });
  if(!S.skDraft){
    S.skDraft={}; S.skDirty=false;
    skEvals().filter(function(e){ return String(e.classId)===String(c.id) && e.no===S.skNo; })
      .forEach(function(e){ S.skDraft[e.studentId]={levels:JSON.parse(JSON.stringify(e.levels||{})), note:e.note||'', had:true}; });
  }
  if(skIsMobile()){ box.innerHTML=skGradeMobile(c,s,tns,cfg,today); return; }
  var h='<div class="sch-bar" style="margin-top:-2px;"><select onchange="skPickNo(Number(this.value))">';
  tns.forEach(function(x){ h+='<option value="'+x.no+'"'+(x.no===S.skNo?' selected':'')+'>Buổi '+x.ord+' · '+thuShort(sdThu(x.date))+' '+fmtDMY(x.date)+(x.date===today?' (hôm nay)':'')+'</option>'; });
  h+='</select><span class="sch-slot">'+esc(s.start)+'–'+esc(s.end)+'</span><div style="flex:1"></div>'
    +(S.skDirty?'<span class="sch-dirty">Chưa lưu</span>':'')+'<button class="btn-primary" onclick="skSave()">Lưu đánh giá</button></div>';
  h+='<div class="sk-legend">'+cfg.levels.map(function(l,i){ return '<span><b class="sk-lv l'+i+'">'+i+'</b>'+esc(l)+'</span>'; }).join('')+'</div>';

  var rot=(c.rotation||{})[String(s.no)]||{};
  var groups=sortedGroups(c.id);
  h+='<div class="panel"><div class="panel-body flush" style="overflow-x:auto;"><table class="sch-tbl sk-tbl"><thead><tr><th style="min-width:170px;">Sinh viên</th>';
  cfg.skills.forEach(function(k){ h+='<th class="sk-h" title="'+esc(k.name)+'">'+esc(k.name)+(k.clo?'<div>'+esc(k.clo)+'</div>':'')+'</th>'; });
  h+='<th style="min-width:160px;">Ghi chú</th></tr></thead><tbody>';
  groups.forEach(function(g){
    var lab=rot[g.id], ms=DB.users.filter(function(u){ return u.role==='student' && u.groupId===g.id; }).sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'vi'); });
    if(!ms.length) return;
    h+='<tr class="sk-grp"><td><b>'+esc(g.name)+'</b><div class="tiny muted">'+(lab!==undefined&&lab!==''?esc(labTitle(c.course,lab)):'chưa xếp bài')+'</div></td>';
    cfg.skills.forEach(function(k){
      h+='<td><div class="sk-btns sm" title="Đặt cùng mức cho cả nhóm">'+[0,1,2,3].map(function(v){ return '<button onclick="skSetGroup(\''+esc(g.id)+'\',\''+esc(k.id)+'\','+v+')">'+v+'</button>'; }).join('')+'</div></td>';
    });
    h+='<td class="tiny muted">cả nhóm</td></tr>';
    ms.forEach(function(u){
      var d=S.skDraft[u.id]||{levels:{},note:''};
      h+='<tr><td>'+esc(u.name)+'<div class="tiny muted">'+esc(u.mssv||u.id)+'</div></td>';
      cfg.skills.forEach(function(k){
        var cur=d.levels[k.id];
        h+='<td><div class="sk-btns">'+[0,1,2,3].map(function(v){
          return '<button class="'+(cur===v?'on l'+v:'')+'" title="'+esc(cfg.levels[v])+'" onclick="skSet(\''+esc(u.id)+'\',\''+esc(k.id)+'\','+v+')">'+v+'</button>'; }).join('')+'</div></td>';
      });
      h+='<td><input class="sk-note" value="'+esc(d.note||'')+'" placeholder="Nhận xét" oninput="skNote(\''+esc(u.id)+'\',this.value)"></td></tr>';
    });
  });
  h+='</tbody></table></div></div><ul class="sk-hint"><li>Bấm lại mức đang chọn để bỏ chọn.</li><li>Hàng <b>cả nhóm</b> đặt cùng một mức cho mọi thành viên.</li><li>Không bắt buộc chấm đủ mọi kỹ năng.</li></ul>';
  box.innerHTML=h;
}
/* ---------- giao diện điện thoại (màn hình dọc) ----------
   Mỗi lần một nhóm; chạm tên SV để mở các mục chấm; nút dưới cùng lưu rồi
   mở sẵn SV tiếp theo chưa chấm. */
function skIsMobile(){ return window.matchMedia && window.matchMedia('(max-width:900px)').matches; }  /* điện thoại + máy tính bảng dọc */
function skGroupStudents(gid){ return DB.users.filter(function(u){ return u.role==='student' && u.groupId===gid; }).sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'vi'); }); }
function skScored(uid){ var d=S.skDraft[uid]; return !!(d && Object.keys(d.levels||{}).length); }
function skGradeMobile(c,s,tns,cfg,today){
  var groups=sortedGroups(c.id).filter(function(g){ return skGroupStudents(g.id).length; });
  if(!groups.length) return '<div class="alert info">Lớp chưa có sinh viên trong nhóm.</div>';
  if(!S.skGroup || !groups.some(function(g){ return g.id===S.skGroup; })) S.skGroup=groups[0].id;
  var g=groups.find(function(x){ return x.id===S.skGroup; }), ms=skGroupStudents(g.id);
  var lab=((c.rotation||{})[String(s.no)]||{})[g.id];
  var done=ms.filter(function(u){ return skScored(u.id); }).length;
  if(S.skOpen===undefined) S.skOpen=(ms.find(function(u){ return !skScored(u.id); })||{}).id||null;
  var chev=function(up){ return '<svg class="skm-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(up?'m6 15 6-6 6 6':'m6 9 6 6 6-6')+'"/></svg>'; };

  var h='<div class="skm">';
  h+='<select class="skm-sel" onchange="skPickNo(Number(this.value))">';
  tns.forEach(function(x){ h+='<option value="'+x.no+'"'+(x.no===S.skNo?' selected':'')+'>Buổi '+x.ord+' · '+thuShort(sdThu(x.date))+' '+fmtDMY(x.date)+(x.date===today?' (hôm nay)':'')+'</option>'; });
  h+='</select>';
  if(groups.length>1){
    h+='<div class="skm-chips">';
    groups.forEach(function(x){
      var m=skGroupStudents(x.id), d=m.filter(function(u){ return skScored(u.id); }).length;
      h+='<button class="'+(x.id===g.id?'on':'')+'" onclick="S.skGroup=\''+esc(x.id)+'\';S.skOpen=undefined;skRenderGrade(classOf(S.skClass))">'+esc(x.name)+' <small>'+d+'/'+m.length+'</small></button>';
    });
    h+='</div>';
  }
  h+='<div class="skm-card">';
  h+='<div class="skm-top"><div><div class="skm-sub">'+esc(c.course)+' · '+esc(c.name.replace(c.course,'').replace(/^[\s·(]+|[\s)]+$/g,'')||c.name)+' · Buổi '+s.ord+'</div>'
    +'<div class="skm-title">'+(lab!==undefined&&lab!==''?esc(labTitle(c.course,lab).replace(' – ',' · ')):'Chưa xếp bài')+'</div></div><span class="skm-badge">'+esc(g.name)+'</span></div>';
  h+='<div class="skm-sub">Đã chấm '+done+'/'+ms.length+' sinh viên</div><div class="skm-prog"><i style="width:'+Math.round(done*100/ms.length)+'%"></i></div>';

  ms.forEach(function(u){
    var d=S.skDraft[u.id]||{levels:{},note:''}, vals=Object.keys(d.levels||{}).map(function(k){ return d.levels[k]; });
    var avg=vals.length?vals.reduce(function(a,b){return a+b;},0)/vals.length:null, open=S.skOpen===u.id;
    h+='<div class="skm-item'+(open?' open':'')+'"><div class="skm-row" onclick="skOpenStu(\''+esc(u.id)+'\')">'
      +'<span class="skm-ic'+(vals.length?' ok':'')+'">'+(vals.length?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12 4 4 8-9"/></svg>':'')+'</span>'
      +'<span class="skm-name">'+esc(u.name)+'</span>'
      +(open?chev(true):'<span class="skm-st">'+(vals.length?'Đã chấm · '+skFmt(avg):'Chưa chấm')+'</span>')+'</div>';
    if(open){
      h+='<div class="skm-body">';
      cfg.skills.forEach(function(k){
        var cur=d.levels[k.id];
        h+='<div class="skm-sk"><div class="skm-lbl">'+esc(k.name)+'</div><div class="skm-btns">'
          +[0,1,2,3].map(function(v){ return '<button class="'+(cur===v?'on':'')+'" title="'+esc(cfg.levels[v])+'" onclick="skSet(\''+esc(u.id)+'\',\''+esc(k.id)+'\','+v+')">'+v+'</button>'; }).join('')+'</div></div>';
      });
      h+='<input class="skm-note" value="'+esc(d.note||'')+'" placeholder="Ghi chú: ví dụ lúng túng khi chỉnh điện kế" oninput="skNote(\''+esc(u.id)+'\',this.value)"></div>';
    }
    h+='</div>';
  });

  /* đặt nhanh cho cả nhóm */
  var gOpen=S.skOpen==='__grp';
  h+='<div class="skm-item skm-grp'+(gOpen?' open':'')+'"><div class="skm-row" onclick="skOpenStu(\'__grp\')"><span class="skm-name">Đặt cùng mức cho cả nhóm</span>'+chev(gOpen)+'</div>';
  if(gOpen){
    h+='<div class="skm-body">';
    cfg.skills.forEach(function(k){
      h+='<div class="skm-sk"><div class="skm-lbl">'+esc(k.name)+'</div><div class="skm-btns">'+[0,1,2,3].map(function(v){ return '<button onclick="skSetGroup(\''+esc(g.id)+'\',\''+esc(k.id)+'\','+v+')">'+v+'</button>'; }).join('')+'</div></div>';
    });
    h+='</div>';
  }
  h+='</div>';
  h+='<details class="skm-legend"><summary>Thang 0–3</summary>'+cfg.levels.map(function(l,i){ return '<div><b>'+i+'</b>'+esc(l)+'</div>'; }).join('')+'</details>';
  var lbl=S.skOpen && S.skOpen!=='__grp' ? 'Lưu và chuyển sinh viên tiếp' : 'Lưu đánh giá';
  h+='<button class="skm-save'+(S.skDirty?' dirty':'')+'" onclick="skSaveNext()">'+lbl+(S.skDirty?' <small>· chưa lưu</small>':'')+'</button>';
  h+='</div></div>';
  return h;
}
function skOpenStu(id){ S.skOpen=(S.skOpen===id)?null:id; skRenderGrade(classOf(S.skClass)); }
/* Lưu cả buổi, rồi mở SV tiếp theo chưa chấm (hết nhóm thì sang nhóm sau). */
function skSaveNext(){
  var c=classOf(S.skClass), groups=sortedGroups(c.id).filter(function(g){ return skGroupStudents(g.id).length; });
  var gi=groups.findIndex(function(g){ return g.id===S.skGroup; }), order=[];
  for(var i=0;i<groups.length;i++){ var gg=groups[(gi+i)%groups.length]; skGroupStudents(gg.id).forEach(function(u){ order.push({g:gg.id,u:u.id}); }); }
  var curIdx=order.findIndex(function(o){ return o.u===S.skOpen; });
  var next=null;
  for(var j=1;j<=order.length;j++){ var o=order[(Math.max(curIdx,0)+j)%order.length]; if(!skScored(o.u) && o.u!==S.skOpen){ next=o; break; } }
  var after=function(){ if(next){ S.skGroup=next.g; S.skOpen=next.u; } else S.skOpen=null; };
  if(!S.skDirty){ after(); skRenderGrade(c); window.scrollTo(0,0); return; }
  skSave(after);
}
function skPickNo(no){ if(S.skDirty && !confirm('Có đánh giá chưa lưu. Bỏ và chuyển buổi?')){ renderSkillsTab(); return; } S.skNo=no; S.skDraft=null; S.skOpen=undefined; renderSkillsTab(); }
function skEnsure(uid){ if(!S.skDraft[uid]) S.skDraft[uid]={levels:{},note:''}; return S.skDraft[uid]; }
function skSet(uid,kid,v){ var d=skEnsure(uid); if(d.levels[kid]===v) delete d.levels[kid]; else d.levels[kid]=v; S.skDirty=true; skRenderGrade(classOf(S.skClass)); }
function skSetGroup(gid,kid,v){
  DB.users.filter(function(u){ return u.role==='student' && u.groupId===gid; }).forEach(function(u){ skEnsure(u.id).levels[kid]=v; });
  S.skDirty=true; skRenderGrade(classOf(S.skClass));
}
function skNote(uid,v){ skEnsure(uid).note=v; if(!S.skDirty){ S.skDirty=true;
  var m=document.querySelector('#skBody .skm-save'); if(m){ m.classList.add('dirty'); m.insertAdjacentHTML('beforeend',' <small>· chưa lưu</small>'); return; }
  var b=document.querySelector('#skBody .sch-bar .btn-primary'); if(b&&!document.querySelector('#skBody .sch-dirty')) b.insertAdjacentHTML('beforebegin','<span class="sch-dirty">Chưa lưu</span>'); } }
function skSave(after){
  var c=classOf(S.skClass), rot=(c.rotation||{})[String(S.skNo)]||{};
  var rows=Object.keys(S.skDraft).map(function(uid){
    var d=S.skDraft[uid], u=DB.users.find(function(x){return x.id===uid;})||{};
    return {studentId:uid, lab:rot[u.groupId]===undefined?'':rot[u.groupId], levels:d.levels, note:(d.note||'').trim()};
  }).filter(function(r){ return Object.keys(r.levels).length || r.note || (S.skDraft[r.studentId].had); });
  if(!rows.length){ alert('Chưa có đánh giá nào để lưu.'); return; }
  var btn=document.querySelector('#skBody .sch-bar .btn-primary, #skBody .skm-save'); if(btn){ btn.disabled=true; btn.textContent='Đang lưu…'; }
  var tId=showToast('Đang lưu đánh giá kỹ năng…','loading');
  gasPost('saveSkills',{classId:c.id, no:S.skNo, rows:JSON.stringify(rows)}).then(function(res){
    if(!res||!res.ok){ updateToast(tId,res&&res.error==='forbidden'?'Lớp này không thuộc quyền của bạn.':'Không lưu được — thử lại.','error'); if(btn){btn.disabled=false;btn.textContent='Lưu đánh giá';} return; }
    updateToast(tId,'Đã lưu đánh giá '+res.saved+' sinh viên.','success');
    S.skDraft=null; S.skDirty=false;
    if(typeof after==='function') after();
    refreshAndRender(function(){ goAdmin('skills'); });
  });
}

/* ---------- tổng hợp: kiểm định, radar, heatmap ---------- */
/* Ngưỡng màu: ≥ 2,3 tốt · 1,5–2,3 đạt · < 1,5 cần hỗ trợ */
function skBand(x){ return x==null?'na':(x>=2.3?'good':(x>=1.5?'ok':'low')); }
function skShort(k,i){ var n=k.name.split(/[&(,]/)[0].trim(); return 'KN'+(i+1)+' '+(n.length>16?n.slice(0,15)+'…':n); }
function skRenderSum(c){
  var box=document.getElementById('skBody'), cfg=skCfg(), K=cfg.skills;
  var ev=skEvals().filter(function(e){ return String(e.classId)===String(c.id); });
  var studs=DB.users.filter(function(u){ return u.role==='student' && u.classId===c.id; }).sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'vi'); });
  if(!ev.length){ box.innerHTML='<div class="alert info">Lớp chưa có đánh giá kỹ năng nào. Chấm ở chế độ <b>Chấm theo buổi</b>.</div>'; return; }
  var avgC=skAvg(ev), per={};
  studs.forEach(function(u){ per[u.id]=skAvg(ev.filter(function(e){ return e.studentId===u.id; })); });
  var nos=[]; ev.forEach(function(e){ if(nos.indexOf(e.no)<0) nos.push(e.no); }); nos.sort(function(a,b){return a-b;});

  /* --- số liệu tổng quát --- */
  var allVals=[]; K.forEach(function(k){ if(avgC[k.id]!=null) allVals.push(avgC[k.id]); });
  var classAvg=allVals.length?allVals.reduce(function(a,b){return a+b;},0)/allVals.length:null;
  var weakI=-1; K.forEach(function(k,i){ if(avgC[k.id]!=null && (weakI<0 || avgC[k.id]<avgC[K[weakI].id])) weakI=i; });
  var needHelp=studs.filter(function(u){ return K.some(function(k){ return per[u.id][k.id]!=null && per[u.id][k.id]<1.5; }); });

  /* --- cảnh báo --- */
  var alerts=[];
  studs.forEach(function(u){
    var mine=ev.filter(function(e){ return e.studentId===u.id; }).sort(function(a,b){ return sessOrd(a.classId,a.no)-sessOrd(b.classId,b.no); });
    K.forEach(function(k,i){
      var run=0, best=0;
      mine.forEach(function(e){ var v=e.levels[k.id]; if(v==null) return; if(v<=1){ run++; best=Math.max(best,run); } else run=0; });
      if(best>=2) alerts.push('<b>'+esc(u.name)+'</b> · KN'+(i+1)+' ở mức ≤ 1 trong '+best+' buổi liên tiếp');
      else if(per[u.id][k.id]!=null && per[u.id][k.id]<1.5) alerts.push('<b>'+esc(u.name)+'</b> · KN'+(i+1)+' trung bình '+skFmt(per[u.id][k.id]));
    });
  });
  K.forEach(function(k,i){ if(avgC[k.id]!=null && avgC[k.id]<1.5) alerts.unshift('<b>Cả lớp</b> · KN'+(i+1)+' '+esc(k.name)+' TB '+skFmt(avgC[k.id])+' → nên hướng dẫn lại'); });

  /* --- mức đạt CLO: % SV có trung bình các kỹ năng thuộc CLO ≥ 2 --- */
  var clos=[]; K.forEach(function(k){ (k.clo||'').split(/[,;\s]+/).forEach(function(x){ if(x && clos.indexOf(x)<0) clos.push(x); }); });
  clos.sort();
  var cloRows=clos.map(function(cl){
    var ks=K.filter(function(k){ return (k.clo||'').split(/[,;\s]+/).indexOf(cl)>=0; }), have=0, pass=0;
    studs.forEach(function(u){
      var v=ks.map(function(k){ return per[u.id][k.id]; }).filter(function(x){ return x!=null; });
      if(!v.length) return; have++; if(v.reduce(function(a,b){return a+b;},0)/v.length>=2) pass++;
    });
    return {clo:cl, pct:have?Math.round(pass*100/have):null, n:have};
  });

  var h='<div class="sks-head"><div><div class="sks-t">'+esc(c.name)+'</div><div class="skm-sub">Sau '+nos.length+' buổi · '+studs.length+' sinh viên · '+ev.length+' lượt đánh giá</div></div>'
    +'<button class="btn-ghost" onclick="skExport()">Xuất báo cáo CLO</button></div>';
  h+='<div class="sks-tiles">'
    +'<div><span>Trung bình lớp</span><b>'+skFmt(classAvg)+'</b><em>thang 0–3</em></div>'
    +'<div><span>Kỹ năng yếu nhất</span><b>'+(weakI>=0?'KN'+(weakI+1):'—')+'</b><em>'+(weakI>=0?esc(K[weakI].name)+' · '+skFmt(avgC[K[weakI].id]):'')+'</em></div>'
    +'<div><span>SV cần hỗ trợ</span><b class="'+(needHelp.length?'bad':'')+'">'+needHelp.length+'</b><em>có kỹ năng TB &lt; 1,5</em></div>'
    +'<div><span>Đạt trung bình ≥ 2</span><b>'+studs.filter(function(u){ var v=K.map(function(k){return per[u.id][k.id];}).filter(function(x){return x!=null;}); return v.length && v.reduce(function(a,b){return a+b;},0)/v.length>=2; }).length+'/'+studs.length+'</b><em>sinh viên</em></div></div>';

  /* heatmap */
  h+='<div class="panel"><div class="panel-head"><h3>Heatmap kỹ năng</h3><span class="note">trung bình '+nos.length+' buổi · thang 0–3 · bấm tên để xem hồ sơ</span></div><div class="panel-body flush" style="overflow-x:auto;"><table class="list sks-heat"><thead><tr><th class="l" style="min-width:150px;">Sinh viên</th>';
  K.forEach(function(k,i){ h+='<th title="'+esc(k.name)+(k.clo?' · '+esc(k.clo):'')+'">'+esc(skShort(k,i))+'</th>'; });
  h+='</tr></thead><tbody>';
  studs.forEach(function(u){
    h+='<tr class="'+(S.skStu===u.id?'sel':'')+'" onclick="S.skStu=\''+esc(u.id)+'\';skRenderSum(classOf(S.skClass))"><td class="l">'+esc(u.name)+'</td>';
    K.forEach(function(k){ var v=per[u.id][k.id]; h+='<td><span class="sks-c '+skBand(v)+'">'+(v==null?'—':skFmt(v))+'</span></td>'; });
    h+='</tr>';
  });
  h+='<tr class="avg"><td class="l"><b>Trung bình lớp</b></td>';
  K.forEach(function(k){ var v=avgC[k.id]; h+='<td><span class="sks-c '+skBand(v)+'">'+(v==null?'—':skFmt(v))+'</span></td>'; });
  h+='</tr></tbody></table><div class="sks-legend"><span class="sks-c good">≥ 2,3 tốt</span><span class="sks-c ok">1,5–2,3 đạt</span><span class="sks-c low">&lt; 1,5 cần hỗ trợ</span></div></div></div>';

  /* hồ sơ + cảnh báo + CLO */
  if(!S.skStu || !per[S.skStu]) S.skStu=(needHelp[0]||studs[0]||{}).id;
  var su=studs.find(function(u){ return u.id===S.skStu; });
  var lowI=-1; if(su) K.forEach(function(k,i){ var v=per[su.id][k.id]; if(v!=null && (lowI<0 || v<per[su.id][K[lowI].id])) lowI=i; });
  var seq=su&&lowI>=0?ev.filter(function(e){ return e.studentId===su.id && e.levels[K[lowI].id]!=null; }).sort(function(a,b){return sessOrd(a.classId,a.no)-sessOrd(b.classId,b.no);}).map(function(e){ return e.levels[K[lowI].id]; }):[];
  h+='<div class="sks-two"><div class="panel"><div class="panel-head"><h3>Hồ sơ · '+(su?esc(su.name):'')+'</h3><select onchange="S.skStu=this.value;skRenderSum(classOf(S.skClass))">';
  studs.forEach(function(u){ h+='<option value="'+esc(u.id)+'"'+(u.id===S.skStu?' selected':'')+'>'+esc(u.name)+'</option>'; });
  h+='</select></div><div class="panel-body"><div style="position:relative;height:270px;"><canvas id="skRadar"></canvas></div>'
    +(lowI>=0?'<p class="tiny muted" style="margin:8px 0 0;">Yếu nhất: KN'+(lowI+1)+' '+esc(K[lowI].name)+' — '+seq.join(' · ')+' qua '+seq.length+' buổi</p>':'')
    +'<button class="btn-ghost btn-sm" style="margin-top:8px;" onclick="skStudentModal(\''+esc(S.skStu)+'\')">Xem chi tiết từng buổi</button></div></div>';
  h+='<div><div class="panel"><div class="panel-head"><h3>Cảnh báo</h3><span class="note">'+alerts.length+'</span></div><div class="panel-body sks-alerts">'
    +(alerts.length?alerts.slice(0,8).map(function(a){ return '<div>'+a+'</div>'; }).join('')+(alerts.length>8?'<div class="muted">… và '+(alerts.length-8)+' cảnh báo khác</div>':''):'<div class="muted">Chưa có sinh viên nào đáng lo.</div>')+'</div></div>';
  h+='<div class="panel"><div class="panel-head"><h3>Mức đạt CLO</h3><span class="note">% SV có TB ≥ 2</span></div><div class="panel-body">';
  cloRows.forEach(function(r){
    var col=r.pct==null?'na':(r.pct>=70?'good':(r.pct>=50?'ok':'low'));
    h+='<div class="sks-clo"><span>'+esc(r.clo)+'</span><div class="sks-bar"><i class="'+col+'" style="width:'+(r.pct||0)+'%"></i></div><b>'+(r.pct==null?'—':r.pct+'%')+'</b></div>';
  });
  if(!cloRows.length) h+='<div class="muted">Kỹ năng chưa gắn CLO.</div>';
  h+='</div></div></div></div>';

  /* tiến bộ theo buổi */
  var tns=sessionsOfClass(c.id).filter(function(x){ return x.kind==='tn'; });
  h+='<div class="panel"><div class="panel-head"><h3>Tiến bộ theo buổi</h3><span class="note">trung bình lớp</span></div><div class="panel-body flush" style="overflow-x:auto;"><table class="list sks-heat"><thead><tr><th class="l">Buổi</th>';
  K.forEach(function(k,i){ h+='<th title="'+esc(k.name)+'">'+esc(skShort(k,i))+'</th>'; });
  h+='</tr></thead><tbody>';
  tns.forEach(function(x){
    var lst=ev.filter(function(e){ return e.no===x.no; }); if(!lst.length) return;
    var a=skAvg(lst);
    h+='<tr><td class="l">Buổi '+x.ord+' <span class="tiny muted">'+fmtDMY(x.date)+'</span></td>';
    K.forEach(function(k){ var v=a[k.id]; h+='<td><span class="sks-c '+skBand(v)+'">'+(v==null?'—':skFmt(v))+'</span></td>'; });
    h+='</tr>';
  });
  h+='</tbody></table></div></div>';
  box.innerHTML=h;
  if(su) skDrawRadar('skRadar', K, [{label:su.name, data:per[su.id]},{label:'Trung bình lớp', data:avgC}], true);
}
var SK_CHARTS={};
function skDrawRadar(id, skills, sets, shortLbl){
  var el=document.getElementById(id); if(!el || typeof Chart==='undefined') return;
  if(SK_CHARTS[id]){ try{ SK_CHARTS[id].destroy(); }catch(e){} }
  var colors=[['rgba(99,91,255,.22)','#5b50e6'],['rgba(120,130,140,.10)','#9aa3ad']];
  SK_CHARTS[id]=new Chart(el,{type:'radar',
    data:{labels:skills.map(function(k,i){ return shortLbl?'KN'+(i+1):(k.name.length>26?k.name.slice(0,25)+'…':k.name); }),
      datasets:sets.map(function(s,i){ return {label:s.label, data:skills.map(function(k){ return s.data[k.id]==null?null:skRound(s.data[k.id]); }),
        backgroundColor:colors[i%2][0], borderColor:colors[i%2][1], pointBackgroundColor:colors[i%2][1], borderWidth:2, spanGaps:true}; })},
    options:{responsive:true, maintainAspectRatio:false, animation:false,
      scales:{r:{min:0,max:3,ticks:{stepSize:1,backdropColor:'transparent'},pointLabels:{font:{size:11}}}},
      plugins:{legend:{position:'bottom'}}}});
}
/* Chi tiết một SV: từng buổi, từng kỹ năng, nhận xét. */
function skStudentTable(uid, cid){
  var cfg=skCfg(), ev=skEvals().filter(function(e){ return e.studentId===uid && String(e.classId)===String(cid); }).sort(function(a,b){ return sessOrd(a.classId,a.no)-sessOrd(b.classId,b.no); });
  var ss=sessionsOfClass(cid), c=classOf(cid);
  if(!ev.length) return '<p class="muted" style="margin:14px 18px;">Chưa có đánh giá.</p>';
  var h='<table class="list sk-heat"><thead><tr><th>Buổi</th><th class="l">Bài</th>';
  cfg.skills.forEach(function(k,i){ h+='<th title="'+esc(k.name)+'">KN'+(i+1)+'</th>'; });
  h+='<th class="l">Nhận xét</th></tr></thead><tbody>';
  ev.forEach(function(e){
    var s=ss.find(function(x){ return x.no===e.no; });
    h+='<tr><td>Buổi '+(s?s.ord:e.no)+'<div class="tiny muted">'+(s?fmtDMY(s.date):'')+'</div></td><td class="tiny l">'+(e.lab!==''&&e.lab!=null&&c?esc(labTitle(c.course,e.lab)):'—')+'</td>';
    cfg.skills.forEach(function(k){ var v=e.levels[k.id]; h+='<td><span class="sk-cell" style="background:'+skColor(v)+'" title="'+(v==null?'':esc(cfg.levels[v]))+'">'+(v==null?'—':v)+'</span></td>'; });
    h+='<td class="tiny l">'+esc(e.note||'')+'</td></tr>';
  });
  return h+'</tbody></table>'+skKey(cfg);
}
/* Chú thích mã kỹ năng: lưới gọn, mỗi kỹ năng một ô (thay cho dòng chữ nối "·"). */
function skKey(cfg){
  return '<div class="sk-key">'+cfg.skills.map(function(k,i){
    return '<div><b>KN'+(i+1)+'</b><span>'+esc(k.name)+'</span>'+(k.clo?'<em>'+esc(k.clo)+'</em>':'')+'</div>'; }).join('')+'</div>';
}
function skStudentModal(uid){
  modalOpen('Kỹ năng · '+esc(userName(uid)), '<div style="position:relative;height:280px;margin-bottom:6px;"><canvas id="skRadarOne"></canvas></div><div style="overflow-x:auto;">'+skStudentTable(uid,S.skClass)+'</div>', null, 900);
  var ev=skEvals().filter(function(e){ return String(e.classId)===String(S.skClass); });
  skDrawRadar('skRadarOne', skCfg().skills, [{label:userName(uid), data:skAvg(ev.filter(function(e){ return e.studentId===uid; }))},{label:'Trung bình lớp', data:skAvg(ev)}], true);
}
function skExport(){
  if(typeof XLSX==='undefined'){ alert('Chưa tải được thư viện Excel.'); return; }
  var c=classOf(S.skClass), cfg=skCfg(), ev=skEvals().filter(function(e){ return String(e.classId)===String(c.id); });
  var studs=DB.users.filter(function(u){ return u.role==='student' && u.classId===c.id; }).sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'vi'); });
  var ss=sessionsOfClass(c.id), r1=[['Lớp',c.name,'Môn',c.course],[],['Kỹ năng','CLO','TB lớp (0–3)','SV đạt (TB ≥ 2)','Số SV có đánh giá','Tỉ lệ đạt (%)']];
  var avgC=skAvg(ev), per={}; studs.forEach(function(u){ per[u.id]=skAvg(ev.filter(function(e){ return e.studentId===u.id; })); });
  cfg.skills.forEach(function(k){ var have=studs.filter(function(u){ return per[u.id][k.id]!=null; }), pass=have.filter(function(u){ return per[u.id][k.id]>=2; }).length;
    r1.push([k.name,k.clo||'',skRound(avgC[k.id]),pass,have.length,have.length?Math.round(pass*100/have.length):'']); });
  r1.push([],['Thang 0–3']); cfg.levels.forEach(function(l,i){ r1.push([i,l]); });
  var r2=[['STT','MSSV','Họ tên','Nhóm'].concat(cfg.skills.map(function(k){ return k.name; })).concat(['Số buổi được đánh giá'])];
  studs.forEach(function(u,i){ r2.push([i+1,u.mssv||'',u.name,(groupOf(u.groupId)||{}).name||''].concat(cfg.skills.map(function(k){ return skRound(per[u.id][k.id]); })).concat([ev.filter(function(e){ return e.studentId===u.id; }).length])); });
  var r3=[['MSSV','Họ tên','Buổi','Ngày','Bài'].concat(cfg.skills.map(function(k){ return k.name; })).concat(['Nhận xét'])];
  ev.slice().sort(function(a,b){ return String(userName(a.studentId)).localeCompare(userName(b.studentId),'vi')||sessOrd(a.classId,a.no)-sessOrd(b.classId,b.no); }).forEach(function(e){
    var u=DB.users.find(function(x){return x.id===e.studentId;})||{}, s=ss.find(function(x){return x.no===e.no;});
    r3.push([u.mssv||'',u.name||e.studentId,s?s.ord:e.no,s?fmtDMY(s.date):'',e.lab===''||e.lab==null?'':labTitle(c.course,e.lab)].concat(cfg.skills.map(function(k){ var v=e.levels[k.id]; return v==null?'':v; })).concat([e.note||'']));
  });
  var wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r1),'Kiem dinh');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r2),'Theo sinh vien');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r3),'Chi tiet tung buoi');
  var name='KyNang_'+String(c.name).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^\w.-]+/g,'_')+'.xlsx';
  XLSX.writeFile(wb,name); showToast('Đã xuất '+name,'success');
}

/* ---------- admin sửa danh sách kỹ năng ---------- */
function skEditList(){
  S.skEdit=JSON.parse(JSON.stringify(skCfg().skills));
  skEditRender();
}
function skEditRender(){
  var b='<p class="tiny muted" style="margin:0 0 10px;">Dùng chung cho cả bộ môn. Mã kỹ năng không đổi được sau khi tạo (để giữ các đánh giá cũ); xoá kỹ năng thì đánh giá cũ của kỹ năng đó không còn hiện.</p><table class="list"><thead><tr><th style="width:110px;">Mã</th><th>Tên kỹ năng</th><th style="width:110px;">CLO</th><th style="width:50px;"></th></tr></thead><tbody>';
  S.skEdit.forEach(function(k,i){
    b+='<tr><td class="tiny">'+esc(k.id)+'</td><td><input value="'+esc(k.name)+'" oninput="S.skEdit['+i+'].name=this.value" style="width:100%;"></td><td><input value="'+esc(k.clo||'')+'" oninput="S.skEdit['+i+'].clo=this.value" style="width:90px;"></td>'
      +'<td><button class="btn-ghost btn-sm" onclick="S.skEdit.splice('+i+',1);skEditRender()">Xoá</button></td></tr>';
  });
  b+='</tbody></table><button class="btn-ghost btn-sm" style="margin-top:10px;" onclick="S.skEdit.push({id:\'k\'+Date.now().toString(36).slice(-5),name:\'\',clo:\'\'});skEditRender()">+ Thêm kỹ năng</button>';
  modalOpen('Danh sách kỹ năng', b, '<button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="skEditSave()">Lưu</button>', 680);
}
function skEditSave(){
  var list=S.skEdit.map(function(k){ return {id:k.id, name:String(k.name||'').trim(), clo:String(k.clo||'').trim()}; });
  if(!list.length || list.some(function(k){ return !k.name; })){ alert('Mỗi kỹ năng cần có tên, và cần ít nhất 1 kỹ năng.'); return; }
  gasPost('saveSkillConfig',{skills:JSON.stringify(list)}).then(function(res){
    if(!res||!res.ok){ alert('Không lưu được.'); return; }
    closeModal(); showToast('Đã lưu danh sách kỹ năng.','success'); refreshAndRender(function(){ goAdmin('skills'); });
  });
}

/* =====================================================================
   TAB TỔNG QUAN CỦA SINH VIÊN — khối "Đánh giá kỹ năng"
   ===================================================================== */
function studentSkillPanel(){
  var u=S.user, cfg=skCfg(), ev=skEvals().filter(function(e){ return e.studentId===u.id; });
  var h='<div class="panel"><div class="panel-head"><h3>Đánh giá kỹ năng thí nghiệm</h3><span class="note">thang 0–3 · không tính vào điểm</span></div>';
  if(!ev.length) return h+'<div class="panel-body"><p class="muted" style="margin:0;">Giảng viên chưa đánh giá kỹ năng. Kết quả đánh giá sau mỗi buổi thí nghiệm sẽ hiện ở đây.</p></div></div>';
  var cls=(DB.skillEvals||[]).find(function(e){ return e.classAvg; });
  h+='<div class="panel-body"><div class="sk-two"><div style="position:relative;height:300px;"><canvas id="skRadarMe"></canvas></div>';
  h+='<div class="sk-legend col">'+cfg.levels.map(function(l,i){ return '<span><b class="sk-lv l'+i+'">'+i+'</b>'+esc(l)+'</span>'; }).join('')+'</div></div></div>';
  h+='<div class="panel-body flush" style="overflow-x:auto;">'+skStudentTable(u.id,u.classId)+'</div></div>';
  setTimeout(function(){ skDrawRadar('skRadarMe', cfg.skills, [{label:'Của tôi', data:skAvg(ev)}].concat(cls?[{label:'Trung bình lớp', data:cls.levels}]:[]), true); }, 0);
  return h;
}

/* ---------- CSS ---------- */
(function(){
  if(document.getElementById('skCss')) return;
  var st=document.createElement('style'); st.id='skCss';
  st.textContent=[
  '.sk-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden;}',
  '.sk-seg button{border:none;background:var(--surface);padding:7px 14px;font-size:13px;cursor:pointer;color:var(--ink-soft);}',
  '.sk-seg button.on{background:var(--accent-soft);color:var(--accent-text);font-weight:600;}',
  '.sk-legend{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:12.5px;color:var(--ink-soft);margin:0 0 10px;}',
  '.sk-legend.col{flex-direction:column;justify-content:center;}',
  '.sk-legend span{display:inline-flex;align-items:center;gap:6px;}',
  '.sk-lv{display:inline-flex;width:20px;height:20px;border-radius:5px;align-items:center;justify-content:center;font-size:12px;color:#fff;}',
  '.sk-lv.l0,.sk-btns button.on.l0{background:#d84315;color:#fff;}',
  '.sk-lv.l1,.sk-btns button.on.l1{background:#ef8f00;color:#fff;}',
  '.sk-lv.l2,.sk-btns button.on.l2{background:#7cb342;color:#fff;}',
  '.sk-lv.l3,.sk-btns button.on.l3{background:#2e7d32;color:#fff;}',
  '.sk-tbl th.sk-h{font-size:12px;min-width:132px;white-space:normal;line-height:1.3;}',
  '.sk-tbl th.sk-h div{font-weight:400;font-size:11px;color:var(--ink-soft);}',
  '.sk-tbl tr.sk-grp td{background:var(--surface-hover,rgba(0,0,0,.03));}',
  '.sk-btns{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden;}',
  '.sk-btns button{width:28px;height:28px;border:none;border-right:1px solid var(--line-soft);background:var(--surface);cursor:pointer;font-size:13px;color:var(--ink);}',
  '.sk-btns button:last-child{border-right:none;}',
  '.sk-btns button:hover{background:var(--line-soft);}',
  '.sk-btns.sm button{width:24px;height:22px;font-size:11px;color:var(--ink-soft);}',
  '.sk-note{width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:13px;}',
  '.sk-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:12px;}',
  '.sk-heat td,.sk-heat th{text-align:center;}',
  '.sk-heat td:first-child,.sk-heat th:first-child{text-align:left;}',
  '.sk-heat td.l,.sk-heat th.l{text-align:left;}',
  '.sk-key{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px 14px;padding:12px 14px 14px;border-top:1px solid var(--line-soft);}',
  '.sk-key div{display:flex;align-items:baseline;gap:8px;font-size:13px;color:var(--ink);line-height:1.35;}',
  '.sk-key b{flex:none;min-width:34px;font-size:11.5px;font-weight:600;color:var(--accent-text);background:var(--accent-soft);border-radius:5px;padding:1px 6px;text-align:center;}',
  '.sk-key em{font-style:normal;font-size:11px;color:var(--ink-soft);margin-left:auto;padding-left:6px;white-space:nowrap;}',
  '.sk-hint{margin:8px 0 0;padding-left:18px;font-size:12.5px;color:var(--ink-soft);line-height:1.6;}',
  '.sk-cell{display:inline-block;min-width:38px;padding:3px 6px;border-radius:5px;font-weight:600;font-size:12.5px;}',
  '.skm{max-width:520px;margin:0 auto;}',
  '.skm-sel{width:100%;padding:11px 12px;border-radius:12px;border:1px solid var(--line);font-size:15px;background:var(--surface);margin-bottom:10px;color:var(--ink);}',
  '.skm-chips{display:flex;gap:8px;overflow-x:auto;margin-bottom:12px;scrollbar-width:none;}',
  '.skm-chips button{flex:none;border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:7px 14px;font-size:14px;color:var(--ink);}',
  '.skm-chips button small{color:var(--ink-soft);}',
  '.skm-chips button.on{background:var(--ink);border-color:var(--ink);color:var(--surface);}',
  '.skm-chips button.on small{color:inherit;opacity:.75;}',
  '.skm-card{background:var(--surface);border:1px solid var(--line);border-radius:26px;padding:18px 16px 16px;}',
  '.skm-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;}',
  '.skm-sub{font-size:12.5px;color:var(--ink-soft);}',
  '.skm-title{font-size:17px;font-weight:600;color:var(--ink);margin:2px 0 10px;line-height:1.3;}',
  '.skm-badge{flex:none;background:var(--accent-soft);color:var(--accent-text);border-radius:8px;padding:3px 10px;font-size:12.5px;}',
  '.skm-prog{height:4px;border-radius:2px;background:var(--line-soft);margin:6px 0 14px;overflow:hidden;}',
  '.skm-prog i{display:block;height:100%;background:#2563eb;}',
  '.skm-item{border:1px solid var(--line);border-radius:12px;margin-bottom:8px;background:var(--surface);}',
  '.skm-item.open{border-color:#93b4f0;}',
  '.skm-row{display:flex;align-items:center;gap:8px;padding:12px 14px;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
  '.skm-ic{width:16px;height:16px;border-radius:50%;border:1.6px solid var(--ink-soft);display:inline-flex;align-items:center;justify-content:center;flex:none;}',
  '.skm-ic svg{width:11px;height:11px;}',
  '.skm-ic.ok{border-color:#2e7d32;color:#2e7d32;}',
  '.skm-name{flex:1;font-size:15px;color:var(--ink);}',
  '.skm-st{font-size:12.5px;color:var(--ink-soft);white-space:nowrap;}',
  '.skm-chev{width:18px;height:18px;color:var(--ink-soft);flex:none;}',
  '.skm-body{padding:0 14px 12px;}',
  '.skm-sk{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line-soft);}',
  '.skm-lbl{font-size:13.5px;color:var(--ink);line-height:1.3;}',
  '.skm-btns{display:flex;gap:6px;flex:none;}',
  '.skm-btns button{width:34px;height:32px;border-radius:7px;border:1px solid var(--line);background:var(--surface);font-size:14px;color:var(--ink-soft);}',
  '.skm-btns button.on{background:var(--ink);border-color:var(--ink);color:var(--surface);font-weight:600;}',
  '.skm-note{width:100%;box-sizing:border-box;margin-top:10px;padding:10px 12px;font-size:14px;border-radius:9px;border:1px solid var(--line);background:var(--surface);color:var(--ink);}',
  '.skm-grp .skm-name{font-size:13.5px;color:var(--ink-soft);}',
  '.skm-legend{font-size:12.5px;color:var(--ink-soft);margin:4px 2px 12px;}',
  '.skm-legend summary{cursor:pointer;}',
  '.skm-legend div{display:flex;gap:8px;margin-top:5px;}',
  '.skm-legend b{width:16px;color:var(--ink);}',
  '.skm-save{display:block;width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--surface);font-size:15px;color:var(--ink);cursor:pointer;}',
  '.skm-save.dirty{background:var(--ink);border-color:var(--ink);color:var(--surface);}',
  '.skm-save small{opacity:.7;font-size:12px;}',
  '.sks-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin:2px 0 12px;}',
  '.sks-t{font-size:18px;font-weight:600;color:var(--ink);}',
  '.sks-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px;}',
  '.sks-tiles>div{background:var(--surface);border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:2px;min-width:0;}',
  '.sks-tiles span{font-size:12.5px;color:var(--ink-soft);}',
  '.sks-tiles b{font-size:26px;font-weight:600;color:var(--ink);line-height:1.15;}',
  '.sks-tiles b.bad{color:#c62828;}',
  '.sks-tiles em{font-style:normal;font-size:11.5px;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
  '.sks-heat th,.sks-heat td{text-align:center;padding:6px 6px!important;}',
  '.sks-heat th{font-size:12px;font-weight:500;white-space:nowrap;}',
  '.sks-heat .l{text-align:left;}',
  '.sks-heat tbody tr{cursor:pointer;}',
  '.sks-heat tbody tr.sel td{background:var(--accent-soft);}',
  '.sks-heat tr.avg td{border-top:2px solid var(--line);}',
  '.sks-c{display:inline-block;min-width:46px;padding:5px 6px;border-radius:6px;font-size:13px;font-weight:500;}',
  '.sks-c.good{background:#dcf2df;color:#256b31;}',
  '.sks-c.ok{background:#fbf0d4;color:#8a5a00;}',
  '.sks-c.low{background:#fbe0de;color:#b3261e;}',
  '.sks-c.na{color:var(--ink-soft);}',
  '.sks-legend{display:flex;gap:10px;flex-wrap:wrap;padding:10px 14px;font-size:12px;}',
  '.sks-legend .sks-c{min-width:0;font-size:11.5px;}',
  '.sks-two{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px;align-items:start;}',
  '.sks-two .panel-head select{max-width:170px;}',
  '.sks-alerts div{font-size:13.5px;padding:5px 0;border-bottom:1px solid var(--line-soft);}',
  '.sks-alerts div:last-child{border-bottom:none;}',
  '.sks-clo{display:grid;grid-template-columns:56px 1fr 44px;gap:10px;align-items:center;font-size:13.5px;margin:7px 0;}',
  '.sks-bar{height:8px;border-radius:4px;background:var(--line-soft);overflow:hidden;}',
  '.sks-bar i{display:block;height:100%;border-radius:4px;}',
  '.sks-bar i.good{background:#2e9d3e;} .sks-bar i.ok{background:#f0a500;} .sks-bar i.low{background:#d93025;}',
  '.sks-clo b{text-align:right;font-weight:500;}',
  '@media (max-width:760px){ .sks-tiles{grid-template-columns:repeat(2,minmax(0,1fr));} .sks-two{grid-template-columns:1fr;} .sks-head{flex-direction:column;} }',
  '@media (max-width:760px){ .sk-two{grid-template-columns:1fr;} .sk-seg button{padding:8px 12px;} }'
  ].join('\n');
  document.head.appendChild(st);
})();

var SK_WAS_MOBILE=null;
window.addEventListener('resize',function(){
  var m=skIsMobile(); if(SK_WAS_MOBILE===null){ SK_WAS_MOBILE=m; return; }
  if(m!==SK_WAS_MOBILE){ SK_WAS_MOBILE=m; if(S.adminTab==='skills' && document.getElementById('skBody') && S.skMode==='grade') skRenderGrade(classOf(S.skClass)); }
});
