/* =====================================================================
   VÒNG ĐỜI BÀI (giai đoạn 3) — cần schedule.js, rawfields.js, Code.gs v10
   ---------------------------------------------------------------------
   Trạng thái hiển thị:
     Chưa làm → Đã lấy số liệu → Bản nháp → Đã nộp → Đã chấm
                                   ↘ Yêu cầu chỉnh sửa → Nộp lại sau chỉnh sửa → Đã chấm
   Số liệu thô (rawfields.js): chỉ nhập được trong giờ buổi làm TN của nhóm với
   bài đó (theo lịch + xoay vòng). Khoá khi GV xác nhận, hoặc tự khoá khi hết
   giờ. GV mở lại được đến một thời điểm. Máy chủ ghi đè các ô này khi đã khoá.
   ===================================================================== */

function lcNow(){ return (typeof srvNow==='function') ? srvNow() : new Date(); }

/* Bài không còn sửa được: đã nộp, đã chấm, đã nộp lại, hoặc bị trả về mà quá hạn. */
function reportLockedClient(r){
  if(!r) return false;
  if(r.status==='submitted'||r.status==='graded'||r.status==='resubmitted') return true;
  if(r.status==='returned') return !!(r.returnDeadline && lcNow()>new Date(r.returnDeadline));
  return false;
}

/* Giờ buổi làm TN của nhóm với bài này (từ lịch + bảng xoay vòng). */
function tnWindowClient(g, lab){
  var c=classOf(g.classId); if(!c) return null;
  var rot=c.rotation||{}, ss=sessionsOfClass(c.id);
  /* một bài có thể làm ở nhiều buổi TN (VD 2 buổi liền) — nhập được trong giờ của BẤT KỲ buổi nào */
  var hits=ss.filter(function(x){ return x.kind==='tn' && String((rot[String(x.no)]||{})[g.id])===String(lab); });
  if(!hits.length) return null;
  var today=srvToday(), hm=srvHM();
  var ins=function(x){ return x.date===today && hm>=x.start && hm<x.end; };
  var pst=function(x){ return x.date<today || (x.date===today && hm>=x.end); };
  var hit=hits.find(ins) || hits.find(function(x){ return !pst(x); }) || hits[hits.length-1];
  return { no:hit.no, date:hit.date, start:hit.start, end:hit.end, n:hits.length,
           inside: hits.some(ins), past: hits.every(pst) };
}

/* Còn được nhập số liệu thô không, và vì sao. */
function rawInfo(r, g, lab){
  var keys=rawKeysFor(g.course, lab);
  if(!keys.length) return {keys:[], editable:true, state:'none', msg:''};
  var win=tnWindowClient(g, lab);
  var until=r.rawOpenUntil?new Date(r.rawOpenUntil):null, now=lcNow();
  if(r.rawState==='confirmed') return {keys:keys, editable:false, state:'confirmed', win:win,
    msg:'Số liệu thô đã được giảng viên xác nhận lúc '+fmtDT(r.rawAt)+' — không sửa được nữa.'};
  if(until && now<until) return {keys:keys, editable:true, state:'reopened', win:win,
    msg:'Giảng viên mở lại cho nhập số liệu thô đến '+fmtDT(r.rawOpenUntil)+'.'};
  if(!win) return {keys:keys, editable:true, state:'free', win:null,
    msg:'Bài chưa được xếp lịch: số liệu thô sẽ khoá khi giảng viên xác nhận.'};
  if(win.inside) return {keys:keys, editable:true, state:'open', win:win,
    msg:'Đang trong buổi làm thí nghiệm: nhập số liệu thô trước '+win.end+'. Hết giờ hệ thống tự khoá.'};
  if(win.past) return {keys:keys, editable:false, state:'auto', win:win,
    msg:'Buổi làm thí nghiệm đã kết thúc ('+thuName(sdThu(win.date))+' '+fmtDMY(win.date)+', '+win.start+'–'+win.end+'): số liệu thô đã khoá. Cần sửa thì liên hệ giảng viên.'};
  return {keys:keys, editable:false, state:'before', win:win,
    msg:'Số liệu thô chỉ nhập được trong buổi làm thí nghiệm: '+thuName(sdThu(win.date))+' '+fmtDMY(win.date)+', '+win.start+'–'+win.end+'.'};
}

/* Trạng thái hiển thị cho SV và GV. */
function reportPhase(r, g){
  if(!r) return 'empty';
  if(isInGrading(r.status)) return r.status;
  if(r.status==='done') return 'done';
  var lab=r.lab, keys=rawKeysFor(r.course, lab);
  var rawDone=false, ref=null;
  if(keys.length){
    if(r.rawState==='confirmed'){ rawDone=true; ref=r.rawAt; }
    else if(r.rawCount>0){
      var win=g?tnWindowClient(g, lab):null;
      var until=r.rawOpenUntil?new Date(r.rawOpenUntil):null;
      if(win && win.past && !(until && lcNow()<until)){ rawDone=true; ref=win.date+'T'+win.end; }
    }
  }
  if(rawDone){
    /* sửa báo cáo sau khi chốt số liệu (quá 2 phút) thì coi là đang viết bản nháp */
    var t=ref?new Date(ref).getTime():0;
    if(r.lastEditAt && t && new Date(r.lastEditAt).getTime()>t+120000) return 'draft';
    return 'rawdone';
  }
  return r.status==='draft'?'draft':'empty';
}

/* ---------- trang báo cáo của sinh viên ---------- */
function lcReportBanners(r, g, lab, locked){
  var h='';
  if(r.status==='returned' && !locked){
    h+='<div class="lc-ret"><div class="lc-ret-t">Giảng viên yêu cầu chỉnh sửa bài này</div>'
      +(r.returnNote?'<div class="lc-ret-n">'+esc(r.returnNote).replace(/\n/g,'<br>')+'</div>':'')
      +'<div class="lc-ret-f"><span>Hạn nộp lại: <b>'+fmtDT(r.returnDeadline)+'</b>. Quá hạn bài tự khoá.</span>'
      +'<button class="btn-primary" onclick="resubmitReport('+JSON.stringify(lab)+')">Nộp lại bài này</button></div></div>';
  }
  if(!locked){
    var ri=rawInfo(r,g,lab);
    if(ri.keys.length) h+='<div class="lc-raw '+(ri.editable?'on':'off')+'"><span class="lc-raw-key"></span><span class="lc-raw-msg">'+esc(ri.msg)+'</span>'
      +'<button class="btn-primary btn-sm lc-raw-btn" onclick="openRawSheet()"'+(ri.editable?'':' style="display:none"')+'>Nhập số liệu nhanh</button></div>';
  }
  return h;
}
var LC_TIMER=null;
function lcAfterInit(r, g, lab, locked){
  S.rawKeysCur=null; S.lcCtx=null;
  if(LC_TIMER){ clearInterval(LC_TIMER); LC_TIMER=null; }
  if(locked) return;
  var ri=rawInfo(r,g,lab);
  if(!ri.keys.length) return;
  S.rawKeysCur=ri.keys; S.lcCtx={r:r,g:g,lab:lab,editable:ri.editable};
  lcApplyRaw();
  /* hết giờ trong lúc đang mở trang: tự khoá ô số liệu thô */
  LC_TIMER=setInterval(function(){
    if(S.lab!==lab || !S.lcCtx){ clearInterval(LC_TIMER); LC_TIMER=null; return; }
    var now=rawInfo(r,g,lab);
    if(now.editable!==S.lcCtx.editable){
      S.lcCtx.editable=now.editable; lcApplyRaw();
      var b=document.querySelector('.lc-raw'); if(b){ b.className='lc-raw '+(now.editable?'on':'off'); b.querySelector('.lc-raw-msg').textContent=now.msg;
        var bb=b.querySelector('.lc-raw-btn'); if(bb) bb.style.display=now.editable?'':'none'; }
      if(!now.editable) closeRawSheet();
    }
  }, 20000);
}
function lcApplyRaw(){
  var c=S.lcCtx; if(!c || !S.rawKeysCur) return;
  if(S.openRawAfterLoad && document.querySelector('#docRoot')){
    S.openRawAfterLoad=false;
    if(c.editable) setTimeout(openRawSheet,50);
    else if(S.rawOnly){ svRawOnlyEnd(); goLabs(); showToast('Số liệu thô của bài này đang khoá.','error'); }
  }
  S.rawKeysCur.forEach(function(k){
    var el=document.querySelector('#docRoot [data-f="'+k+'"]'); if(!el) return;
    el.classList.add('raw-cell');
    el.setAttribute('inputmode','decimal');      /* bàn phím số trên điện thoại */
    if(c.editable){ el.classList.remove('raw-locked'); if(!el.classList.contains('rt-locked')) el.readOnly=false; el.title='Số liệu thô'; }
    else { el.classList.add('raw-locked'); el.readOnly=true; el.title='Số liệu thô đã khoá'; }
  });
}
/* =====================================================================
   FORM NHẬP NHANH SỐ LIỆU THÔ (điện thoại, máy tính bảng)
   Bảng báo cáo rộng, nhập trên điện thoại phải cuộn ngang rất mệt. Form này
   liệt kê các ô số liệu thô theo hàng dọc, MỖI Ô GẮN THẲNG VỚI Ô TRONG BẢNG
   BÁO CÁO: gõ ở đây là bảng báo cáo đổi theo (và đồng bộ cho cả nhóm), không
   phải nhập lại. Nhãn ô lấy từ tiêu đề cột + tên hàng của chính bảng.
   ===================================================================== */
function rawFieldLabel(el){
  var td=el.closest('td');
  if(td){
    var tr=td.parentNode, table=td.closest('table'), idx=Array.prototype.indexOf.call(tr.children,td);
    var heads=[], best=null;
    table.querySelectorAll('thead tr').forEach(function(r){ if(!best || r.children.length>=best.children.length) best=r; });
    if(best){ var off=tr.children.length-best.children.length; var th=best.children[idx-off]; if(th) heads.push(th.textContent.trim()); }
    var first=tr.children[0]; var row=first&&first!==td&&!first.querySelector('input')?first.textContent.trim():'';
    if(row && /^\d+$/.test(row)) row='Lần '+row;
    return {main:heads[0]||'', sub:row};
  }
  /* ô ngoài bảng (độ chính xác dụng cụ): chữ đứng ngay trước ô và đơn vị ngay sau */
  var before='', after='', n=el.previousSibling;
  while(n && !(n.nodeType===1 && n.matches('input'))){ before=(n.textContent||'')+before; n=n.previousSibling; }
  n=el.nextSibling; if(n && n.nodeType===3) after=n.textContent;
  before=before.replace(/^[\s\S]*[;:]\s*/,'').replace(/[\s=]+$/,'').replace(/^[\s=;]+/,'').trim();
  var u=(after.match(/\(([^)]+)\)/)||[])[1]||'';
  return {main:(before||'Độ chính xác')+(u?' ('+u+')':''), sub:''};
}
function rawFieldGroup(el){
  var box=el.closest('.tscroll')||el.closest('table')||el.closest('.instr');
  var t='', p=box;
  for(var i=0;i<6 && p;i++){
    var prev=p.previousElementSibling;
    while(prev){ var b=prev.matches('.instr')?prev.querySelector('b'):null;
      if(b){ t=b.textContent.trim(); break; }
      if(prev.matches('h2,h3,.sub-title')){ t=prev.textContent.trim(); break; }
      prev=prev.previousElementSibling; }
    if(t) break; p=p.parentElement;
  }
  if(el.closest('.instr')){ var b2=el.closest('.instr').querySelector('b'); t=(b2?b2.textContent.trim()+' — ':'')+'độ chính xác dụng cụ'; }
  var tab=el.closest('.mat-panel'); if(tab){ var tb=document.querySelector('#docRoot .mat-tab[data-mat="'+tab.dataset.matp+'"]'); if(tb) t=tb.textContent.trim()+(t?' · '+t:''); }
  return t||'Số liệu';
}
/* ===== Bảng nhập số liệu thô (dạng lưới, tự co theo màn hình) =====
   Dựng lại từ chính bảng trong mẫu báo cáo: hàng = nhãn hàng (lần đo, λ', góc φ…),
   cột = tiêu đề cột. Bảng ít hàng nhiều cột (vd F theo 6 góc) tự xoay dọc cho dễ
   nhập trên điện thoại; bảng quá nhiều cột thì tách theo nhóm tiêu đề trên cùng. */
function rsTableGrid(table){
  var grid=[];
  Array.prototype.forEach.call(table.rows, function(tr, r){
    grid[r]=grid[r]||[]; var c=0;
    Array.prototype.forEach.call(tr.cells, function(td){
      while(grid[r][c]) c++;
      var rs=td.rowSpan||1, cs=td.colSpan||1;
      for(var i=0;i<rs;i++){ grid[r+i]=grid[r+i]||[]; for(var j=0;j<cs;j++) grid[r+i][c+j]=td; }
      c+=cs;
    });
  });
  var H=0; while(H<grid.length && !grid[H].some(function(td){ return td && td.querySelector('input'); })) H++;
  return {g:grid, H:H};
}
function rsTxt(td){ return td ? td.textContent.replace(/\s+/g,' ').trim() : ''; }
function rsNum(t){ var x=parseFloat(String(t).replace(',','.')); return /^-?[\d.,]+$/.test(String(t).trim()) ? x : NaN; }
/* gom các ô thô thành từng bảng: {title, corner, rows:[lb], cols:[{top,lb}], cell:{"r|c":key}} */
function rawMatrices(root, keys){
  var out=[], byTable=[], loose=[];
  keys.forEach(function(k){
    var el=root.querySelector('[data-f="'+k+'"]'); if(!el) return;
    var table=el.closest('table'); if(!table){ loose.push({k:k, el:el}); return; }
    var e=byTable.filter(function(x){ return x.t===table; })[0];
    if(!e){ e={t:table, items:[], gr:rsTableGrid(table), title:rawFieldGroup(el)}; byTable.push(e); }
    e.items.push({k:k, el:el});
  });
  byTable.forEach(function(e){
    var G=e.gr.g, H=e.gr.H, m={title:e.title, corner:'', rows:[], cols:[], cell:{}};
    e.items.forEach(function(it){
      var td=it.el.closest('td,th'), r=-1, c=-1;
      for(var i=0;i<G.length && r<0;i++) for(var j=0;j<(G[i]||[]).length;j++) if(G[i][j]===td){ r=i; c=j; break; }
      if(r<0) return;
      var lv=[]; for(var h=0;h<H;h++){ var t=rsTxt(G[h][c]); if(t && lv.indexOf(t)<0) lv.push(t); }
      var top=lv.length>1?lv[0]:'', clb=lv.length?lv[lv.length-1]:'Giá trị';
      /* nhãn hàng: các ô nhãn (.rl) bên trái, dừng ở ô nhập gần nhất; không có thì lấy ô chữ gần nhất */
      var parts=[], pcols=[], prev=null;
      var started=false;
      for(var x=c-1;x>=0;x--){ var cell=G[r][x]; if(!cell || cell===prev) continue; prev=cell;
        if(cell.querySelector('input')){ if(started) break; continue; }   /* bỏ qua các ô nhập liền kề (cùng hàng) */
        started=true;
        if(cell.classList.contains('rl') && rsTxt(cell)){ parts.unshift(rsTxt(cell)); pcols.unshift(x); } }
      if(!parts.length){ prev=null; for(var y=c-1;y>=0;y--){ var c2=G[r][y]; if(!c2||c2===prev) continue; prev=c2; if(c2.querySelector('input')) continue; if(rsTxt(c2)){ parts=[rsTxt(c2)]; pcols=[y]; break; } } }
      var rl=parts.length?parts.join(' · '):String(r-H+1);
      if(!m.heads){ m.heads=pcols.map(function(pc){ for(var h2=H-1;h2>=0;h2--){ var hc=G[h2][pc]; var ct=hc?hc.innerHTML.split(/<br\s*\/?>/i)[0].replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim():''; if(ct) return ct; } return ''; }); }
      it.parts=parts;
      var ck=top+'§'+clb;
      if(!m.cols.some(function(o){ return o.id===ck; })) m.cols.push({id:ck, top:top, lb:clb});
      if(m.rows.indexOf(rl)<0) m.rows.push(rl);
      m.cell[rl+'|'+ck]=it.k; (m.pp=m.pp||{})[rl]=parts;
    });
    m.heads=m.heads||[]; m.corner=m.heads[0]||'';
    if(!m.corner || m.corner==='#') m.corner='Lần đo';
    /* nhãn 2 tầng (vd nhiệt độ · lần đo) và chỉ 1 cột → hàng = tầng 1, cột = tầng 2 */
    if(m.cols.length===1 && m.rows.length && m.rows.every(function(rl){ return (m.pp[rl]||[]).length===2; })){
      var c0=m.cols[0], p2={title:m.title, corner:m.heads[0]||'', rows:[], cols:[], cell:{}};
      m.rows.forEach(function(rl){ var a=m.pp[rl][0], b2=m.pp[rl][1], id='§'+b2;
        if(p2.rows.indexOf(a)<0) p2.rows.push(a);
        if(!p2.cols.some(function(o){ return o.id===id; })) p2.cols.push({id:id, top:c0.lb, lb:(/^\d+$/.test(b2)?'Lần ':'')+b2});
        p2.cell[a+'|'+id]=m.cell[rl+'|'+c0.id]; });
      m=p2;
    }
    if(m.rows.length>1 && m.rows.every(function(t){ return !isNaN(rsNum(t)); })) m.rows.sort(function(a,b){ return rsNum(a)-rsNum(b); });
    /* xoay: ít hàng, nhiều cột */
    if(m.cols.length>4 && m.rows.length<m.cols.length){
      var t={title:m.title, corner:'', rows:m.cols.map(function(o){ return o.lb; }), cols:m.rows.map(function(rl){ return {id:rl, top:'', lb:rl}; }), cell:{}};
      m.rows.forEach(function(rl){ m.cols.forEach(function(o){ var k=m.cell[rl+'|'+o.id]; if(k) t.cell[o.lb+'|'+rl]=k; }); });
      m=t;
    }
    /* tách theo nhóm tiêu đề trên cùng khi quá rộng */
    var tops=[]; m.cols.forEach(function(o){ if(tops.indexOf(o.top)<0) tops.push(o.top); });
    if(m.cols.length>4 && tops.length>1){
      tops.forEach(function(tp){ out.push({title:m.title+(tp?' · '+tp:''), corner:m.corner, rows:m.rows, cols:m.cols.filter(function(o){ return o.top===tp; }), cell:m.cell}); });
    } else out.push(m);
  });
  if(loose.length){ var lm={title:'Số liệu khác', corner:'', rows:[], cols:[{id:'v', top:'', lb:'Giá trị'}], cell:{}};
    loose.forEach(function(it){ var lb=rawFieldLabel(it.el).main||it.k; lm.rows.push(lb); lm.cell[lb+'|v']=it.k; }); out.push(lm); }
  return out;
}
/* vẽ các bảng; cellFn(key) trả về nội dung ô */
function rawMatricesHtml(ms, cellFn){
  var h='';
  ms.forEach(function(m){
    var hasTop=m.cols.some(function(o){ return o.top; });
    h+='<div class="rs-g"><div class="rs-gt">'+esc(m.title)+'</div><div class="rs-tw"><table class="rs-tbl"><colgroup><col class="rs-c0w">'+m.cols.map(function(){ return '<col>'; }).join('')+'</colgroup><thead><tr><th class="rs-c0"'+(hasTop?' rowspan="2"':'')+'>'+esc(m.corner||'')+'</th>';
    if(hasTop){
      for(var i=0;i<m.cols.length;){ var tp=m.cols[i].top, n=1; while(i+n<m.cols.length && m.cols[i+n].top===tp) n++;
        h+='<th'+(n>1?' colspan="'+n+'"':'')+(tp?' class="rs-top"':' rowspan="2"')+'>'+esc(tp||m.cols[i].lb)+'</th>'; i+=n; }
      h+='</tr><tr>';
      m.cols.forEach(function(o){ if(o.top) h+='<th>'+esc(o.lb)+'</th>'; });
    } else m.cols.forEach(function(o){ h+='<th>'+esc(o.lb)+'</th>'; });
    h+='</tr></thead><tbody>';
    m.rows.forEach(function(rl){
      var any=m.cols.some(function(o){ return m.cell[rl+'|'+o.id]; }); if(!any) return;
      h+='<tr><th class="rs-c0">'+esc(rl)+'</th>';
      m.cols.forEach(function(o){ var k=m.cell[rl+'|'+o.id]; h+='<td>'+(k?cellFn(k):'')+'</td>'; });
      h+='</tr>';
    });
    h+='</tbody></table></div></div>';
  });
  return h;
}
function rsLabName(c){
  var m=c.g&&getLabModule(c.g.course,c.lab), t=m&&m.title?m.title:'';
  return labTag(c.g&&c.g.course,c.lab)+(t?' · '+t:'');
}
function openRawSheet(){
  var c=S.lcCtx; if(!c || !c.editable || !S.rawKeysCur) return;
  var root=document.getElementById('docRoot'); if(!root) return;
  var filled=0, total=0;
  var body=rawMatricesHtml(rawMatrices(root, S.rawKeysCur), function(k){
    var el=root.querySelector('[data-f="'+k+'"]'); total++; if(String(el.value).trim()!=='') filled++;
    return '<input class="rs-in" data-k="'+esc(k)+'" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="'+esc(el.value)+'"'+(el.classList.contains('rt-locked')?' disabled title="Bạn cùng nhóm đang nhập ô này"':'')+'>';
  });
  var h='<div class="rs-bg" id="rawSheet"><div class="rs"><div class="rs-head"><div><div class="rs-t">Nhập số liệu thô</div><div class="rs-s">'+esc(rsLabName(c))+'</div></div>'
    +'<button class="rs-x" onclick="closeRawSheet(true)" aria-label="Đóng">×</button></div><div class="rs-body">'+body;
  h+='</div><div class="rs-foot"><span id="rsCount">'+filled+'/'+total+' ô đã có số liệu</span><button class="btn-primary" onclick="closeRawSheet(true)">Xong & lưu</button></div></div></div>';
  var d=document.createElement('div'); d.innerHTML=h; document.body.appendChild(d.firstChild);
  document.body.classList.add('rs-open');
  var ld=document.getElementById('rawLoading'); if(ld) ld.remove();
  var ins=document.querySelectorAll('#rawSheet .rs-in');
  var mark=function(inp){ inp.classList.toggle('has', String(inp.value).trim()!==''); };
  ins.forEach(function(inp,i){
    mark(inp);
    inp.addEventListener('input',function(){
      var el=document.querySelector('#docRoot [data-f="'+inp.dataset.k+'"]'); if(!el) return;
      el.value=inp.value; el.dispatchEvent(new Event('input',{bubbles:true})); mark(inp);
      var n=0; ins.forEach(function(x){ if(String(x.value).trim()!=='') n++; });
      document.getElementById('rsCount').textContent=n+'/'+ins.length+' ô đã có số liệu';
    });
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); var nx=ins[i+1]; if(nx) nx.focus(); else inp.blur(); } });
  });
}
function closeRawSheet(save){
  var x=document.getElementById('rawSheet'); if(!x) return;
  x.remove(); document.body.classList.remove('rs-open');
  if(S.rawOnly){
    /* mở từ tab Số liệu: luôn lưu rồi quay về tab đó */
    var back=function(){ svRawOnlyEnd(); goLabs(); };
    if(typeof dirty!=='undefined' && dirty){ var p=saveDraft(); if(p&&p.then) p.then(function(){ if(!dirty) back(); else svRawOnlyEnd(); }); else back(); }
    else back();
    return;
  }
  if(save && typeof dirty!=='undefined' && dirty) saveDraft();
}

function resubmitReport(lab){
  var g=groupOf(S.user.groupId);
  if(!confirm('Nộp lại '+labTag(g.course,lab)+'? Sau khi nộp lại, bài sẽ khoá để giảng viên chấm.')) return;
  var go=function(){
    var tId=showToast('Đang nộp lại…','loading');
    gasPost('resubmitReport',{groupId:g.id, course:g.course, lab:lab}).then(function(res){
      if(!res||!res.ok){ updateToast(tId,res&&res.error==='past-deadline'?'Đã quá hạn nộp lại.':'Không nộp lại được — thử lại.','error'); return; }
      updateToast(tId,'Đã nộp lại '+labTag(g.course,lab)+'.','success');
      var rr=reportOf(g.id,g.course,lab); if(rr){ rr.status='resubmitted'; rr.resubmittedAt=res.resubmittedAt||new Date().toISOString(); }
      if(typeof rtMeta==='function') rtMeta(g.id,g.course,lab,{status:'resubmitted', at:res.resubmittedAt||new Date().toISOString()});
      dirty=false; refreshAndRender(function(){ goReport(lab); });
    });
  };
  /* lưu bản đang sửa trước khi nộp lại */
  if(typeof dirty!=='undefined' && dirty){ saveDraft(); setTimeout(go, 1500); } else go();
}

/* =====================================================================
   GIẢNG VIÊN — trả bài chỉnh sửa
   ===================================================================== */
/* v27: lựa chọn "nhắc trước hạn" của từng GV, nhớ trên máy cho lần sau */
function rtRemindKey(){ return 'rtRemind:'+((S.user&&S.user.id)||''); }
function rtRemindPref(v){ try{ if(v===undefined) return localStorage.getItem(rtRemindKey())==='1'; localStorage.setItem(rtRemindKey(), v?'1':'0'); }catch(e){ return false; } }
function openReturnReport(gid, course, lab){
  var d=new Date(lcNow().getTime()+7*86400000), p=function(n){return n<10?'0'+n:''+n;};
  var dv=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T23:59';
  var g=groupOf(gid);
  var b='<p style="margin:0 0 10px;">'+esc(course)+' · '+labTag(course,lab)+' · '+esc(g?g.name:gid)+'</p>'
    +'<div class="field"><label>Nhận xét, yêu cầu chỉnh sửa (sinh viên sẽ thấy)</label><textarea id="rtNote" rows="4" placeholder="Ví dụ: Tính lại sai số tuyệt đối ở bảng 2, bổ sung đơn vị."></textarea></div>'
    +'<div class="field"><label>Hạn nộp lại</label>'+dt24Html('rtDl',dv,'23:59')+'</div>'
    +'<label class="rt-remind"><input type="checkbox" id="rtRemind"'+(rtRemindPref()?' checked':'')+'> Gửi email nhắc nhóm trước hạn 24 giờ nếu chưa nộp lại</label>'
    +'<p class="tiny muted" style="margin:0;">Chỉ mở bài này cho nhóm sửa · quá hạn tự khoá · điểm hiện tại lưu làm điểm lần 1.</p>';
  modalOpen('Yêu cầu chỉnh sửa', b, '<button class="btn-ghost" onclick="closeModal()">Hủy</button><button class="btn-primary" onclick="sendReturnReport(\''+esc(gid)+'\',\''+esc(course)+'\','+lab+')">Trả bài</button>', 520);
}
function sendReturnReport(gid, course, lab){
  if(!t24Guard(document.getElementById('modalHost'))) return;
  var note=document.getElementById('rtNote').value.trim(), dl=document.getElementById('rtDl').value;
  if(!note){ alert('Nhập nhận xét để sinh viên biết cần sửa gì.'); return; }
  if(!dl){ alert('Chọn hạn nộp lại.'); return; }
  var rmEl=document.getElementById('rtRemind'), remind=!!(rmEl&&rmEl.checked); rtRemindPref(remind);
  var tId=showToast('Đang trả bài…','loading');
  gasPost('returnReport',Object.assign({groupId:gid, course:course, lab:lab, note:note, deadline:new Date(dl).toISOString(), remind:remind?1:''},mailCtx(course,lab))).then(function(res){
    if(!res||!res.ok){ updateToast(tId,{'bad-deadline':'Hạn nộp lại phải sau thời điểm hiện tại.','forbidden':'Lớp này không thuộc quyền của bạn.','not-submitted':'Bài chưa nộp.'}[res&&res.error]||'Không trả bài được.','error'); return; }
    updateToast(tId,'Đã trả bài '+lab+' cho nhóm chỉnh sửa.','success');
    closeModal(); refreshAndRender(function(){ goAdmin(S.adminTab||'submissions'); });
  });
}

/* =====================================================================
   GIẢNG VIÊN — tab "Số liệu TN": xác nhận / mở lại số liệu thô theo buổi
   ===================================================================== */
function renderRawTab(){
  var host=document.getElementById('adminBody');
  var classes=DB.classes.slice();
  if(!classes.length){ host.innerHTML='<div class="alert info">Chưa có lớp nào.</div>'; return; }
  if(!S.rawClass || !classOf(S.rawClass)) S.rawClass=classes[0].id;
  var c=classOf(S.rawClass), tns=sessionsOfClass(c.id).filter(function(s){ return s.kind==='tn'; });
  var today=srvToday();
  if(!S.rawNo || !tns.some(function(s){return s.no===S.rawNo;})){
    var cur=tns.filter(function(s){ return s.date<=today; }).pop() || tns[0];
    S.rawNo=cur?cur.no:null;
  }
  var h='<div class="sch-bar"><select class="gs-sel" onchange="S.rawClass=this.value;S.rawNo=null;renderRawTab()">';
  classes.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.name)+' · '+esc(x.course)+'</option>'; });
  h+='</select>';
  if(tns.length){
    h+='<select class="gs-sel" onchange="S.rawNo=Number(this.value);renderRawTab()">';
    tns.forEach(function(s){ h+='<option value="'+s.no+'"'+(s.no===S.rawNo?' selected':'')+'>Buổi '+s.ord+' · Thí nghiệm · '+thuShort(sdThu(s.date))+' '+fmtDMY(s.date)+(s.date===today?' (hôm nay)':'')+'</option>'; });
    h+='</select>';
  }
  h+='<div style="flex:1"></div><button class="btn-ghost btn-sm" onclick="refreshAndRender(function(){goAdmin(\'raw\');})">Tải lại</button>';
  h+='<button class="btn-primary btn-sm" onclick="rawConfirmAll()">Xác nhận tất cả</button></div>';
  if(!tns.length){ host.innerHTML=h+'<div class="alert info">Lớp chưa có lịch. Tạo lịch ở tab <b>Lịch học</b>.</div>'; return; }
  var s=tns.find(function(x){return x.no===S.rawNo;});
  h+='<p class="tiny muted" style="margin:-4px 0 10px;">Thời gian nhập: '+esc(s.start)+'–'+esc(s.end)+' · tự khoá khi hết giờ</p>';

  var rot=(c.rotation||{})[String(s.no)]||{};
  var groups=sortedGroups(c.id), watch=[];
  h+='<div class="panel"><div class="panel-body flush"><table class="list"><thead><tr><th style="width:110px;">Nhóm</th><th>Bài</th><th style="width:150px;">Số liệu thô</th><th style="width:230px;">Tình trạng</th><th style="width:250px;"></th></tr></thead><tbody>';
  if(!groups.length) h+='<tr><td colspan="5" class="muted">Lớp chưa có nhóm.</td></tr>';
  groups.forEach(function(g){
    var lab=rot[g.id];
    if(lab===undefined||lab===''){ h+='<tr><td><b>'+esc(g.name)+'</b></td><td colspan="4" class="muted">Chưa xếp bài cho buổi này</td></tr>'; return; }
    var r=ensureReport(g.id,c.course,Number(lab)), keys=rawKeysFor(c.course,lab), ri=rawInfo(r,g,lab);
    var lk=g.id+'-'+c.course+'-'+lab, lv=RAW_LIVE[lk]||{};
    watch.push({path:'reports/'+lk+'/rawLive', cb:function(v){ (RAW_LIVE[lk]=RAW_LIVE[lk]||{}).raw=v; rawLiveRerender(); }});
    watch.push({path:'reports/'+lk+'/presence', cb:function(v){ (RAW_LIVE[lk]=RAW_LIVE[lk]||{}).pres=v; rawLiveRerender(); }});
    var n=(lv.raw&&lv.raw.n!=null&&r.rawState!=='confirmed')?Math.max(lv.raw.n, 0):(r.rawCount||0), tot=keys.length;
    var who=[]; Object.keys(lv.pres||{}).forEach(function(id){ var pn=lv.pres[id]&&lv.pres[id].name; if(pn&&who.indexOf(pn)<0) who.push(pn); });
    var st = r.rawState==='confirmed' ? '<span class="status rawdone">Đã xác nhận '+fmtDT(r.rawAt).split(' ').pop()+'</span>'
      : ri.state==='reopened' ? '<span class="status draft">Mở lại đến '+fmtDT(r.rawOpenUntil)+'</span>'
      : ri.state==='open' ? '<span class="status submitted">Đang nhập</span>'
      : ri.state==='auto' ? '<span class="status rawdone">Tự khoá khi hết giờ</span>'
      : ri.state==='before' ? '<span class="status empty">Chưa đến giờ</span>'
      : '<span class="status empty">—</span>';
    h+='<tr><td><b>'+esc(g.name)+'</b>'+(who.length?'<div class="raw-who">● '+who.map(esc).join(', ')+'</div>':'')+'</td><td>'+esc(labTitle(c.course,lab))+'</td>'
      +'<td>'+(tot?'<div class="lc-bar"><i style="width:'+Math.round(n*100/tot)+'%"></i></div><span class="tiny">'+n+'/'+tot+' ô</span>':'<span class="tiny muted">bài chưa định nghĩa ô số liệu thô</span>')+'</td>'
      +'<td>'+st+'</td><td style="text-align:right;white-space:nowrap;">'
      +'<button class="btn-ghost btn-sm" onclick="rawView(\''+esc(g.id)+'\','+JSON.stringify(lab)+')">Xem</button> '
      +(r.rawState!=='confirmed'&&tot?'<button class="btn-ghost btn-sm" onclick="rawConfirm(\''+esc(g.id)+'\','+JSON.stringify(lab)+')">Xác nhận</button> ':'')
      +(tot?'<button class="btn-ghost btn-sm" onclick="rawReopenAsk(\''+esc(g.id)+'\','+JSON.stringify(lab)+')">Mở lại</button>':'')+'</td></tr>';
  });
  h+='</tbody></table></div></div>';
  host.innerHTML=h;
  if(typeof liveWatch==='function') liveWatch('raw', watch);
}
/* v16: số ô đã nhập / ai đang nhập — vẽ lại bảng khi có thay đổi (gộp 300 ms) */
var RAW_LIVE={}, RAW_LIVE_T=null;
function rawLiveRerender(){
  if(RAW_LIVE_T) return;
  RAW_LIVE_T=setTimeout(function(){
    RAW_LIVE_T=null;
    if(S.adminTab!=='raw' || S.lab!=null) { if(typeof liveUnwatch==='function') liveUnwatch('raw'); return; }
    var a=document.activeElement; if(a && a.tagName==='SELECT' && document.getElementById('adminBody').contains(a)){ rawLiveRerender(); return; }
    var y=window.scrollY; renderRawTab(); window.scrollTo(0,y);
  },300);
}
function rawConfirm(gid, lab, silent){
  var g=groupOf(gid);
  var job=gasPost('rawConfirm',{groupId:gid, course:g.course, lab:lab, rawKeys:JSON.stringify(rawKeysFor(g.course,lab))});
  if(silent) return job;
  var tId=showToast('Đang xác nhận…','loading');
  job.then(function(res){
    if(!res||!res.ok){ updateToast(tId,'Không xác nhận được.','error'); return; }
    updateToast(tId,'Đã xác nhận số liệu '+g.name+' ('+res.rawCount+' ô).','success');
    refreshAndRender(function(){ goAdmin('raw'); });
  });
}
function rawConfirmAll(){
  var c=classOf(S.rawClass), rot=(c.rotation||{})[String(S.rawNo)]||{};
  var list=sortedGroups(c.id).filter(function(g){ var lab=rot[g.id]; if(lab===undefined||lab==='') return false;
    var r=reportOf(g.id,c.course,Number(lab)); return rawKeysFor(c.course,lab).length && !(r&&r.rawState==='confirmed'); });
  if(!list.length){ alert('Không còn nhóm nào cần xác nhận ở buổi này.'); return; }
  if(!confirm('Xác nhận số liệu thô của '+list.length+' nhóm ở buổi '+S.rawNo+'? Sau khi xác nhận, sinh viên không sửa được các ô số liệu thô.')) return;
  var tId=showToast('Đang xác nhận '+list.length+' nhóm…','loading');
  list.reduce(function(p,g){ return p.then(function(){ return rawConfirm(g.id, rot[g.id], true); }); }, Promise.resolve())
    .then(function(){ updateToast(tId,'Đã xác nhận '+list.length+' nhóm.','success'); refreshAndRender(function(){ goAdmin('raw'); }); });
}
function rawReopenAsk(gid, lab){
  var g=groupOf(gid);
  var b='<p style="margin:0 0 10px;">'+esc(g.name)+' · '+esc(labTitle(g.course,lab))+'</p><div class="att-pick">';
  [[15,'15 phút'],[30,'30 phút'],[60,'1 giờ'],[0,'Đến hết ngày hôm nay']].forEach(function(o){
    b+='<button class="btn-ghost" onclick="rawReopen(\''+esc(gid)+'\','+JSON.stringify(lab)+','+o[0]+')">'+o[1]+'</button>'; });
  var d=lcNow(); d.setDate(d.getDate()+2); d.setHours(17,0,0,0);
  var p2=function(n){return n<10?'0'+n:''+n;}, dv=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T17:00';
  b+='</div><div class="raw-until"><label>Hoặc mở đến thời điểm cụ thể (VD: buổi sau làm tiếp)</label>'
    +'<div>'+dt24Html('rawUntil',dv,'17:00')+'<button class="btn-primary" onclick="rawReopenAt(\''+esc(gid)+'\','+esc(JSON.stringify(lab))+')">Mở đến lúc này</button></div></div>';
  b+='<p class="tiny muted" style="margin:10px 0 0;">Hết thời gian mở lại sẽ tự khoá.</p>';
  modalOpen('Mở lại số liệu thô', b, null, 460);
}
function rawReopenAt(gid, lab){
  if(!t24Guard(document.getElementById('modalHost'))) return;
  var v=(document.getElementById('rawUntil')||{}).value, t=v?new Date(v):null;
  if(!t || isNaN(t.getTime()) || t<=lcNow()){ alert('Chọn thời điểm sau hiện tại.'); return; }
  rawReopen(gid, lab, -1, t);
}
function rawReopen(gid, lab, minutes, at){
  var g=groupOf(gid), now=lcNow(), until;
  if(at) until=at;
  else if(minutes>0) until=new Date(now.getTime()+minutes*60000);
  else { until=new Date(now); until.setHours(23,59,0,0); }
  gasPost('rawReopen',Object.assign({groupId:gid, course:g.course, lab:lab, until:until.toISOString()},mailCtx(g.course,lab))).then(function(res){
    if(!res||!res.ok){ alert('Không mở lại được.'); return; }
    closeModal(); showToast('Đã mở lại đến '+fmtDT(until.toISOString())+'.','success');
    refreshAndRender(function(){ goAdmin('raw'); });
  });
}
/* Xem nhanh số liệu thô của một nhóm: dựng mẫu báo cáo, điền giá trị, chỉ giữ
   các bảng có ô số liệu thô. */
function rawView(gid, lab){
  var g=groupOf(gid), mod=getLabModule(g.course,lab), keys=rawKeysFor(g.course,lab);
  if(!mod){ alert('Bài chưa có mẫu báo cáo.'); return; }
  modalOpen('Số liệu thô · '+esc(g.name)+' · '+labTag(g.course,lab), '<div class="muted">Đang tải…</div>', null, 980);
  ensureReportData(gid,g.course,Number(lab)).then(function(data){
    var f=(data&&data.fields)||{};
    var body=document.querySelector('#modalHost .modal-body');
    if(!body) return;
    var d=document.createElement('div'); d.innerHTML=mod.buildDoc('view');   /* dựng mẫu để dò hàng/cột của từng ô */
    d.style.cssText='position:absolute;left:-9999px;top:0;'; document.body.appendChild(d);
    var html=rawMatricesHtml(rawMatrices(d, keys), function(k){ var v=f[k]==null?'':String(f[k]); return '<span class="rs-v'+(v===''?' empty':'')+'" data-k="'+esc(k)+'">'+(v===''?'—':esc(v))+'</span>'; });
    d.remove();
    body.innerHTML=(data?'':'<p class="tiny muted" style="margin:0 0 10px;">Nhóm chưa lưu nội dung</p>')+'<div class="lc-view rs-view">'+html+'</div>';
    if(typeof liveWatch==='function') liveWatch('rawview', [{path:'reports/'+gid+'-'+g.course+'-'+lab+'/fields', cb:function(all){
      var box=document.querySelector('#modalHost .lc-view'); if(!box){ liveUnwatch('rawview'); return; }
      Object.keys(all||{}).forEach(function(id){ var e=all[id]; if(!e||e.kind!=='input') return;
        var sp=box.querySelector('[data-k="'+e.key+'"]'); if(sp && sp.textContent!==String(e.value)){ sp.textContent=e.value; sp.classList.add('lc-flash'); setTimeout(function(){ sp.classList.remove('lc-flash'); },900); } });
    }}]);
  });
}

/* ---------- CSS ---------- */
(function(){
  if(document.getElementById('lcCss')) return;
  var st=document.createElement('style'); st.id='lcCss';
  st.textContent=[
  '#docRoot input.raw-cell{box-shadow:inset 0 0 0 2px rgba(0,137,123,.55);background:rgba(0,137,123,.06);}',
  '#docRoot input.raw-cell.raw-locked{box-shadow:inset 0 0 0 1px rgba(0,137,123,.35);background:rgba(120,130,140,.10);color:var(--ink-soft);cursor:not-allowed;}',
  '.lc-raw{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;margin:0 0 12px;font-size:13.5px;}',
  '.lc-raw.on{background:rgba(0,137,123,.08);color:#00695c;border:1px solid rgba(0,137,123,.3);}',
  '.lc-raw.off{background:var(--surface);color:var(--ink-soft);border:1px solid var(--line);}',
  '.lc-raw-key{width:18px;height:14px;border-radius:3px;box-shadow:inset 0 0 0 2px rgba(0,137,123,.55);background:rgba(0,137,123,.06);flex:none;}',
  '.lc-ret{border:1px solid rgba(198,40,40,.35);background:rgba(198,40,40,.05);border-radius:12px;padding:14px 16px;margin:0 0 12px;}',
  '.lc-ret-t{font-weight:700;color:#c62828;margin-bottom:6px;}',
  '.lc-ret-n{font-size:14px;color:var(--ink);background:var(--surface);border-radius:8px;padding:8px 10px;margin-bottom:10px;}',
  '.lc-ret-f{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13.5px;}',
  '.lc-bar{display:inline-block;width:70px;height:6px;border-radius:3px;background:var(--line-soft);margin-right:6px;vertical-align:middle;overflow:hidden;}',
  '.lc-bar i{display:block;height:100%;background:#00897b;}',
  '.lc-view{overflow-x:auto;}',
  '.raw-who{font-size:11.5px;color:#2e7d32;font-weight:600;margin-top:2px;}',
  '.lc-v.lc-flash{background:rgba(255,193,7,.45)!important;transition:background .3s;}',
  '.lc-view table.data{margin-bottom:12px;}',
  '.lc-v{display:inline-block;min-width:36px;padding:2px 4px;}',
  '.lc-v.raw{box-shadow:inset 0 0 0 2px rgba(0,137,123,.55);border-radius:4px;font-weight:600;}',
  '.lc-raw-msg{flex:1;}',
  '.raw-until{margin-top:14px;padding-top:12px;border-top:1px solid var(--line-soft);}',
  '.raw-until label{display:block;font-size:13px;color:var(--ink-soft);margin-bottom:6px;}',
  '.raw-until>div{display:flex;gap:8px;flex-wrap:wrap;}',
  '.raw-until input{flex:1;min-width:190px;}',
  '.lcc-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 14px;margin:0 0 12px;border:1px solid var(--line-soft);border-radius:10px;background:var(--surface);font-size:13.5px;color:var(--ink-soft);}',
  '.lc-raw-btn{flex:none;}',
  'body.rs-open{overflow:hidden;}',
  '.rs-bg{position:fixed;inset:0;z-index:90;background:rgba(10,20,30,.45);display:flex;justify-content:center;align-items:flex-end;}',
  '.rs{background:var(--paper,var(--surface));width:100%;max-width:640px;height:92vh;height:92dvh;border-radius:20px 20px 0 0;display:flex;flex-direction:column;box-shadow:0 -10px 30px rgba(0,0,0,.2);}',
  '@media (min-width:700px){ .rs-bg{align-items:center;padding:20px;} .rs{height:auto;max-height:88vh;max-height:88dvh;border-radius:18px;} }',
  '.rs-head{display:flex;justify-content:space-between;align-items:flex-start;padding:16px 18px 10px;border-bottom:1px solid var(--line-soft);}',
  '.rs-t{font-size:17px;font-weight:700;color:var(--ink);}',
  '.rs-s{font-size:12.5px;color:#00796b;}',
  '.rs-x{border:none;background:none;font-size:26px;line-height:1;color:var(--ink-soft);cursor:pointer;}',
  '.rs-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 18px 16px;}',
  '.rs-g{margin-top:12px;}',
  '.rs-gt{font-size:13px;font-weight:700;color:var(--ink);margin:6px 0 6px;line-height:1.35;}',
  '.rs-tw{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line-soft);border-radius:12px;}',
  '.rs-tbl{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed;}',
  '.rs-tbl col.rs-c0w{width:96px;}',
  '@media (min-width:700px){ .rs-tbl col.rs-c0w{width:132px;} }',
  '.rs-tbl th,.rs-tbl td{border:1.5px solid var(--tbl-line);padding:5px 6px;text-align:center;}',
  '',
  '.rs-tbl thead th{background:var(--surface);font-size:12.5px;font-weight:600;color:var(--ink-soft);padding:8px 4px;line-height:1.3;}',
  '.rs-tbl th.rs-c0{position:sticky;left:0;z-index:1;background:var(--surface);text-align:left;padding-left:12px;font-weight:600;color:var(--ink);border-right:1.5px solid var(--tbl-line);word-break:break-word;}',
  '.rs-tbl thead th.rs-c0{color:var(--ink-soft);font-size:12px;}',
  '.rs-tbl thead th.rs-top{border-bottom:1px solid var(--line-soft);color:var(--ink);}',
  '.rs-tbl td{min-width:0;}',
  '.rs-in{width:100%;min-width:0;box-sizing:border-box;padding:9px 8px;font-size:16px;text-align:center;border:1.5px solid rgba(0,137,123,.35);border-radius:9px;background:var(--paper,#fff);color:var(--ink);}',
  '.rs-in.has{border-color:rgba(0,137,123,.6);background:rgba(0,137,123,.05);}',
  '.rs-in:focus{outline:none;border-color:#00897b;box-shadow:0 0 0 3px rgba(0,137,123,.18);}',
  '.rs-in:disabled{opacity:.55;}',
  '.rs-v{display:inline-block;min-width:56px;padding:6px 4px;font-family:var(--doc);font-size:14.5px;color:var(--ink);}',
  '.rs-v.empty{color:var(--ink-soft);opacity:.6;}',
  '.rs-view .rs-g:first-child{margin-top:0;}',
  '@media (min-width:700px){ .rs{max-width:760px;} .rs-in{font-size:15px;} }',
  '@media (max-width:420px){ .rs-body{padding:4px 10px 14px;} .rs-tbl td{padding:4px 3px;} .rs-tbl th.rs-c0{padding-left:8px;} .rs-tbl col.rs-c0w{width:84px;} }',
  '.rs-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;padding-bottom:calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line-soft);font-size:13px;color:var(--ink-soft);}',
  '.rs-foot .btn-primary{padding:12px 22px;font-size:15px;}',
  '@media (max-width:640px){ .lc-raw{flex-wrap:wrap;} .lc-raw-btn{width:100%;padding:11px;font-size:14px;} }'
  ].join('\n');
  document.head.appendChild(st);
})();
