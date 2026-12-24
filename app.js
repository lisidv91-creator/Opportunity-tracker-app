/* Opportunity Tracker — offline, installable, optional cross-device sync. */

const STORE_KEY = 'opp-tracker-v2';       // plaintext store (no PIN)
const ENC_KEY   = 'opp-tracker-v2-enc';   // encrypted store (PIN set)
const SEC_KEY   = 'opp-tracker-sec';       // PIN metadata (salt, iterations)
const DAY = 86400000;
let cryptoKey = null;                      // AES key in memory while unlocked

/* icons */
const svg=(p,w)=>`<svg viewBox="0 0 24 24" width="${w||22}" height="${w||22}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICO={
  back:svg('<path d="M15 5l-7 7 7 7"/>'), chev:`<span class="chev">${svg('<path d="M9 6l6 6-6 6"/>',18)}</span>`,
  arrow:svg('<path d="M5 12h14M13 6l6 6-6 6"/>',26), x:svg('<path d="M7 7l10 10M17 7L7 17"/>',18), tick:svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>',22)
};

/* ---------- storage ---------- */
function uid(){ return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
let state;
function loadPlain(){
  try{
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if(raw && Array.isArray(raw.items)) return raw;
  }catch(e){}
  return { v:2, seedV:SEED_V, items: seedItems(), todos: [], updatedAt: Date.now() };
}
let saveChain = Promise.resolve();
function save(){
  if(cryptoKey){
    // encrypted-at-rest: serialise writes so they can't land out of order
    saveChain = saveChain.then(async () => {
      try{ const blob = await encryptState(cryptoKey, state); localStorage.setItem(ENC_KEY, JSON.stringify(blob)); }catch(e){ saveFailed(); }
    });
  }else{
    try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){ saveFailed(); return false; }
  }
  return true;
}
function saveFailed(){ toast('Not saved: this browser is blocking storage or is full',6000); }
/* commit = a data change: timestamp it, save locally, push to the cloud if signed in. */
function commit(){
  state.updatedAt = Date.now();
  const ok=save();
  if(window.Sync) Sync.schedulePush(state);
  return ok;
}

/* ---------- helpers ---------- */
function today0(){ const n=new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmt(d){
  if(!d) return '';
  const p=d.split('-');
  if(p.length===1) return p[0];
  if(p.length===2) return MON[+p[1]-1]+' '+p[0];
  return (+p[2])+' '+MON[+p[1]-1]+' '+p[0];
}
function parseD(d){
  if(!d) return null;
  const p=d.split('-');
  if(p.length<2) return null;
  return new Date(d.length===7 ? d+'-01' : d);
}
function nextDate(o){
  const T=today0();
  if(o.rolling) return {t:T.getTime(), now:true};
  let best=null;
  for(const x of (o.dates||[])){
    const dt=parseD(x.d);
    if(dt && dt>=T && (!best||dt<best.dt)) best={dt,k:x.k,est:x.est};
  }
  if(!best) return null;
  return {t:best.dt.getTime(), days:Math.round((best.dt-T)/DAY), k:best.k, est:best.est};
}
function progress(o){
  const n=o.reqs.length; let c=0;
  for(const r of o.reqs) if(r.done) c++;
  return {c, n, pct:n?Math.round(c/n*100):0};
}
function esc(s){ return (s==null?'':String(s)).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])); }
// Only allow real web links — blocks javascript:, data:, etc.
function safeUrl(u){
  if(!u) return '';
  try{ const p=new URL(u, location.href); return (p.protocol==='http:'||p.protocol==='https:') ? u : ''; }
  catch(e){ return ''; }
}

/* ---------- describing an opportunity ---------- */
// "Organisation — Role" is how names are stored.
function splitName(name){
  const i=(name||'').indexOf(' — ');
  return i<0 ? {org:'', role:name||''} : {org:name.slice(0,i).trim(), role:name.slice(i+3).trim()};
}
function headline(o){ const n=splitName(o.name); return n.org||n.role; }
function daysTo(dt){ return Math.round((dt-today0())/DAY); }
const lab=k=>(k||'Date').replace(/^~\s*/,'');
function inDays(n){ return n===0?'today':n===1?'tomorrow':'in '+n+' days'; }
// A deadline has passed and nothing was sent.
function isClosed(o){
  if(o.rolling || ['Applied','Interview','Offer'].includes(o.status)) return false;
  const dl=(o.dates||[]).filter(x=>/deadline|closes/i.test(x.k)).map(x=>parseD(x.d)).filter(Boolean);
  return dl.length>0 && dl.every(d=>d<today0());
}
function dateSentence(x){
  if(!x.d) return '';
  return (x.est?'about ':'')+fmt(x.d);
}

/* ---------- filters ---------- */
let filter='all';
let sortMode='date';
let query='';
let openId=null;      // opportunity shown in the detail panel
let flashId=null;     // just added: highlighted once

function visible(){
  let items=state.items.slice();
  if(filter==='focus') items=items.filter(o=>o.focus);
  else if(filter!=='all') items=items.filter(o=>o.type===filter);
  if(query){
    const q=query.toLowerCase();
    items=items.filter(o=>(o.name+' '+o.loc+' '+TYPES[o.type]).toLowerCase().includes(q));
  }
  if(sortMode==='priority'){
    const rank={hi:0,md:1,lo:2};
    items.sort((a,b)=>(b.focus?1:0)-(a.focus?1:0) || (rank[a.prio]-rank[b.prio]) || a.name.localeCompare(b.name));
  }else if(sortMode==='progress'){
    items.sort((a,b)=>progress(b).pct-progress(a).pct);
  }else if(sortMode==='added'){
    items.sort((a,b)=>(b.addedAt||0)-(a.addedAt||0));
  }else{
    items.sort((a,b)=>sortKey(a)-sortKey(b));
  }
  return items;
}
// By date: dated first, then open now, then undated, then closed.
function sortKey(o){
  if(isClosed(o)) return 4e15;
  if(o.rolling) return 2e15;
  const nd=nextDate(o);
  return nd?nd.t:3e15;
}
function groupOf(o){
  if(isClosed(o)) return 'Closed';
  if(o.rolling) return 'Open now, no fixed deadline';
  const nd=nextDate(o);
  if(!nd) return 'No date yet';
  const d=new Date(nd.t); return MONTH_NAMES[d.getMonth()]+' '+d.getFullYear();
}
const MONTH_NAMES=['January','February','March','April','May','June','July','August','September','October','November','December'];

function buildFilters(){
  const f=document.getElementById('filters'); if(!f) return;
  const count=k=>k==='all'?state.items.length:k==='focus'?state.items.filter(o=>o.focus).length:state.items.filter(o=>o.type===k).length;
  f.innerHTML=[['all','All'],['focus','Focus'],...TYPE_ORDER.map(t=>[t,TYPES[t]])].map(([k,lab])=>
    `<button class="chip${k===filter?' on':''}" data-filter="${k}" type="button" aria-pressed="${k===filter}">${lab} <span>${count(k)}</span></button>`).join('');
}

/* ---------- a row: the date leads, like a departures board ---------- */
function rowHtml(o, ev){
  const n=splitName(o.name), pr=progress(o), closed=!ev&&isClosed(o);
  let mark='';   // apron markings: soon = red safety line, est = dashed waiting area, closed = red hatching
  const nd=ev ? {t:ev.dt.getTime(), days:daysTo(ev.dt), k:ev.label, est:ev.est, raw:ev.raw} : nextDate(o);
  let cell, when='', cls='';
  if(closed){ cell='<b class="w">Closed</b>'; }
  else if(!nd){ cell='<b class="w">No date</b>'; mark=' est'; }
  else if(nd.now){ cell='<b class="w">Open</b>'; }
  else{
    const d=new Date(nd.t), raw=nd.raw||'';
    const monthOnly=raw.length===7;
    cell=monthOnly?`<b class="w">${MON[d.getMonth()]}</b><i>${d.getFullYear()}</i>`:`<b>${d.getDate()}</b><i>${MON[d.getMonth()]}</i>`;
    cls=nd.days<=14?' soon':''; mark=(nd.days>=0&&nd.days<=14?' near':'')+(nd.est?' est':'');
    when=`<span class="when${cls}">${esc(lab(nd.k))} ${nd.est?'expected ':''}${inDays(nd.days)}</span>`;
  }
  const st=o.status&&o.status!=='Not started'?`<span class="tag st-${o.status.toLowerCase().replace(/\s/g,'')}">${esc(o.status)}</span>`:'';
  return `<button class="row${o.focus?' focus':''}${closed?' closed':''}${mark}${flashId===o.id&&!ev?' flash':''}" data-open="${esc(o.id)}" type="button">
    <span class="datecell">${cell}</span>
    <span class="rowmain">
      <strong>${esc(n.org||n.role)}</strong>
      ${n.org&&n.role?`<span class="role">${esc(n.role)}</span>`:''}
      <span class="rowmeta">${when}${o.loc?`<span class="loc">${esc(o.loc)}</span>`:''}${st}${pr.c?`<span class="loc">${pr.c} of ${pr.n} ready</span>`:''}</span>
    </span>
    ${ICO.chev}
  </button>`;
}

/* ---------- list ---------- */
function render(){
  const list=document.getElementById('list'); if(!list) return;
  buildFilters();
  const items=visible();
  if(!items.length){
    list.innerHTML = state.items.length
      ? `<div class="empty"><p>Nothing matches${query?` “${esc(query)}”`:' this filter'}.</p><button class="btn" data-clear type="button">Show all opportunities</button></div>`
      : `<div class="empty"><p>Your list is empty. Add the first opportunity from a link, an advert’s text, or by hand.</p><button class="btn primary" data-add type="button">Add an opportunity</button></div>`;
  }else if(sortMode==='date'){
    let html='', g='';
    for(const o of items){
      const k=groupOf(o);
      if(k!==g){ html+=(g?'</div>':'')+`<h2 class="group">${k}</h2><div class="rows">`; g=k; }
      html+=rowHtml(o);
    }
    list.innerHTML=html+'</div>';
  }else{
    list.innerHTML='<div class="rows">'+items.map(o=>rowHtml(o)).join('')+'</div>';
  }
  if(openId) renderDetail();
  if(currentView==='home') renderHome();
  if(currentView==='calendar') renderCalendar();
}

/* ---------- detail panel ---------- */
function findItem(id){ return state.items.find(o=>o.id===id); }
function openDetail(id){
  if(!findItem(id)) return;
  if(!openId) try{ history.pushState({detail:1},''); }catch(e){}
  openId=id; renderDetail(true);
}
function closeDetail(fromHistory){
  if(!openId) return;
  const id=openId; openId=null;
  const el=document.getElementById('detail'); el.hidden=true; el.innerHTML='';
  document.body.classList.remove('has-detail');
  if(!fromHistory && history.state && history.state.detail) try{ history.back(); }catch(e){}
  const row=document.querySelector(`.view:not([hidden]) [data-open="${CSS.escape(id)}"]`); if(row) row.focus({preventScroll:true});
}
function bullets(title, arr){
  return (arr&&arr.length)?`<section><h3>${title}</h3><ul class="points">${arr.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`:'';
}
function renderDetail(fresh){
  const el=document.getElementById('detail'), o=findItem(openId);
  if(!o){ closeDetail(); return; }
  const keep=el.scrollTop, n=splitName(o.name), pr=progress(o), url=safeUrl(o.url);
  const dates=(o.dates||[]).filter(x=>x.k||x.d);
  el.innerHTML=`
    <div class="dbar">
      <button class="iconbtn" data-close-detail type="button" aria-label="Close">${ICO.back}</button>
      <button class="focusbtn${o.focus?' on':''}" data-focus="${esc(o.id)}" type="button" aria-pressed="${!!o.focus}">${o.focus?'In focus':'Add to focus'}</button>
    </div>
    <div class="dbody">
      <h2 class="dtitle" tabindex="-1">${esc(n.org||n.role)}</h2>
      ${n.org&&n.role?`<p class="drole">${esc(n.role)}</p>`:''}
      ${url?`<a class="btn primary wide" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open the advert</a>`:''}
      ${isClosed(o)?'<p class="notice">The deadline has passed.</p>':''}
      <dl class="facts">
        ${dates.map(x=>{ const dt=parseD(x.d), d=dt&&x.d.length>7?daysTo(dt):null;
          return `<div><dt>${esc(lab(x.k))}</dt><dd>${x.d?esc(dateSentence(x)):'Not set'}${d!==null&&d>=0?` <span class="${d<=14?'soon':'dim'}">${inDays(d)}</span>`:''}</dd></div>`; }).join('')}
        ${o.loc?`<div><dt>Where</dt><dd>${esc(o.loc)}</dd></div>`:''}
        <div><dt>Type</dt><dd>${esc(TYPES[o.type]||o.type)}</dd></div>
        ${RTW[o.rtw]?`<div><dt>Permit</dt><dd>${RTW[o.rtw]}</dd></div>`:''}
        <div><dt>Fit</dt><dd>${PRIO[o.prio]||''}</dd></div>
        <div><dt><label for="d-status">Status</label></dt><dd><select id="d-status" data-status="${esc(o.id)}">${STATUSES.map(v=>`<option ${o.status===v?'selected':''}>${v}</option>`).join('')}</select></dd></div>
      </dl>
      ${o.about?`<p class="about">${esc(o.about)}</p>`:''}
      ${bullets('How it fits you',o.fit)}
      <section>
        <h3>What you need to send${pr.n?` <span class="dim">${pr.c} of ${pr.n} ready</span>`:''}</h3>
        ${pr.n?`<div class="taxi${pr.pct===100?' parked':''}" aria-hidden="true"><img src="img/aircraft.svg" alt="" style="left:calc((100% - 74px) * ${pr.pct/100})"><i></i></div>`:''}
        <ul class="checks">
          ${o.reqs.map((r,i)=>`<li class="${r.done?'done':''}"><label><input type="checkbox" data-check="${esc(o.id)}" data-i="${i}" ${r.done?'checked':''}><span>${esc(r.t)}</span></label>
            <button class="x" data-delreq="${esc(o.id)}" data-i="${i}" type="button" aria-label="Remove ${esc(r.t)}">${ICO.x}</button></li>`).join('')}
        </ul>
        <div class="inline"><input type="text" placeholder="Add something to prepare" aria-label="Add something to prepare" data-newreq="${esc(o.id)}"><button class="btn" data-addreq="${esc(o.id)}" type="button">Add</button></div>
      </section>
      ${bullets('Who can apply',o.eligibility)}
      ${bullets('Tips',o.tips)}
      <section><h3><label for="d-notes">Notes</label></h3><textarea id="d-notes" data-note="${esc(o.id)}" rows="4" placeholder="Contacts, questions, next step">${esc(o.notes)}</textarea></section>
      <div class="dactions"><button class="btn" data-edit="${esc(o.id)}" type="button">Edit</button><button class="btn danger" data-remove="${esc(o.id)}" type="button">Delete</button></div>
    </div>`;
  el.hidden=false; document.body.classList.add('has-detail');
  el.scrollTop=fresh?0:keep;
  if(fresh) el.querySelector('.dtitle').focus({preventScroll:true});
}

/* ---------- events (delegated) ---------- */
document.addEventListener('change', e=>{
  const t=e.target;
  if(t.dataset.daily!==undefined){ markDaily(t.dataset.daily,t.checked); commit(); renderHome(); }
  else if(t.dataset.check!==undefined){
    const o=findItem(t.dataset.check); if(o){ o.reqs[+t.dataset.i].done=t.checked; if(t.checked) markDaily('step',true); commit(); render(); }
  }else if(t.dataset.status!==undefined){
    const o=findItem(t.dataset.status); if(o){ o.status=t.value; commit(); render(); }
  }
});
document.addEventListener('input', e=>{
  if(e.target.dataset.note!==undefined){
    const o=findItem(e.target.dataset.note); if(o){ o.notes=e.target.value; commit(); }
  }
});
function addReq(id){
  const o=findItem(id), inp=document.querySelector(`[data-newreq="${CSS.escape(id)}"]`), v=inp&&inp.value.trim();
  if(!o||!v) return;
  o.reqs.push({t:v,done:false}); commit(); render();
  const again=document.querySelector(`[data-newreq="${CSS.escape(id)}"]`); if(again) again.focus();
}
document.addEventListener('click', e=>{
  const t=e.target.closest('button'); if(!t) return;
  const d=t.dataset;
  if(d.open!==undefined) openDetail(d.open);
  else if(d.closeDetail!==undefined) closeDetail();
  else if(d.filter!==undefined){ filter=d.filter; render(); }
  else if(d.clear!==undefined) clearFilters();
  else if(d.add!==undefined) openAdd();
  else if(d.goCal!==undefined) setView('calendar');
  else if(d.plan!==undefined) openPlan();
  else if(d.skip!==undefined){ daily().skip=(daily().skip||0)+1; commit(); renderHome(); }
  else if(d.focus!==undefined){ const o=findItem(d.focus); if(o){ o.focus=!o.focus; commit(); render(); } }
  else if(d.addreq!==undefined) addReq(d.addreq);
  else if(d.delreq!==undefined){ const o=findItem(d.delreq); if(o){ o.reqs.splice(+d.i,1); commit(); render(); } }
  else if(d.edit!==undefined) openForm(findItem(d.edit));
  else if(d.remove!==undefined){
    const o=findItem(d.remove);
    if(o && confirm(`Delete “${o.name}”? This can't be undone.`)){
      closeDetail(); state.items=state.items.filter(x=>x.id!==o.id); commit(); render(); toast('Deleted');
    }
  }
});
document.addEventListener('keydown', e=>{
  if(e.key==='Enter' && e.target.dataset && e.target.dataset.newreq!==undefined){ e.preventDefault(); addReq(e.target.dataset.newreq); }
  if(e.key==='Escape'){
    const ov=[...document.querySelectorAll('.overlay:not(.lockscreen)')].pop();
    if(ov) ov.remove(); else closeDetail();
  }
});
window.addEventListener('popstate', ()=>closeDetail(true));
function clearFilters(){ filter='all'; query=''; const s=document.getElementById('search'); if(s) s.value=''; render(); }

/* ---------- sheets ---------- */
function sheet(title, body){
  const ov=document.createElement('div'); ov.className='overlay';
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${body}</div>`;
  document.body.appendChild(ov);
  return ov;
}

/* ---------- add: one box for a link or the advert's text ---------- */
function openAdd(prefill){
  const ov=sheet('Add an opportunity',`
    <div class="field"><label for="a-in">Paste the link, or all the text of the advert</label>
      <button class="btn small pastebtn" id="a-paste" type="button">Paste what I copied</button>
      <textarea id="a-in" rows="6" placeholder="https://… or the advert's text">${esc(prefill||'')}</textarea></div>
    <p class="hint" id="a-hint"></p>
    <p class="msg" id="a-msg" role="status"></p>
    <div class="modalactions">
      <button class="btn primary" id="a-read" type="button">Read it</button>
      <button class="btn" id="a-hand" type="button">Fill in by hand</button>
      <button class="btn plain" id="a-cancel" type="button">Cancel</button>
    </div>
    <label class="filelink">Use a saved web page instead<input type="file" id="a-file" accept=".html,.htm,.txt,text/html,text/plain" class="sr"></label>`);
  const $=s=>ov.querySelector(s), box=$('#a-in'), msg=$('#a-msg'), read=$('#a-read');
  const onlyLink=()=>{ const l=linkIn(box.value); return l&&cleanLink(l); };
  const hint=()=>{
    const u=onlyLink();
    $('#a-hint').textContent = u
      ? (/indeed\.|klm\./i.test(u) ? 'Indeed and KLM do not let other apps read their pages. You can save the link anyway, or add the advert’s text on the next screen.'
        : 'The link is read by Jina Reader, an outside service that sees only this link.')
      : 'The app looks for the name, place, type and deadline. You check them before saving.';
  };
  box.addEventListener('input',()=>{ msg.textContent=''; hint(); }); hint();
  const next=(res,url)=>{ ov.remove(); openForm(draftFrom(res,url), true); };
  $('#a-paste').onclick=async()=>{ const t=await clip(); if(t){ box.value=t; msg.textContent=''; hint(); $('#a-read').focus(); } else { msg.textContent='Hold your finger on the box and choose Paste.'; box.focus(); } };
  $('#a-cancel').onclick=()=>ov.remove();
  $('#a-hand').onclick=()=>{ const u=onlyLink(); next(u?{...sharedName(box.value,fromUrl(u)),note:'Only the link was used.', again:true}:null, u); };
  $('#a-file').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; try{ next(readAdvert(await f.text(),''),''); }catch(err){ msg.textContent='That file could not be read. Paste the text instead.'; } };
  read.onclick=async()=>{
    const v=box.value.trim(), u=onlyLink();
    if(!v){ msg.textContent='Paste a link or some text first.'; box.focus(); return; }
    if(!u){ next(readAdvert(v,''),''); return; }
    const dup=state.items.find(o=>o.url && cleanLink(o.url).replace(/\/$/,'')===u.replace(/\/$/,''));
    if(dup){ ov.remove(); setView('list'); openDetail(dup.id); toast('Already in your list'); return; }
    read.disabled=true; msg.className='hint'; msg.textContent='Reading the page. This can take up to 30 seconds.';
    const r=sharedName(v, await readLink(u));
    if(ov.isConnected) next(r,u);
  };
  box.focus();
}
function fmtSaved(){ return new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); }
async function clip(){ try{ return (await navigator.clipboard.readText()).trim(); }catch(e){ return ''; } }
function draftFrom(r,url){
  r=r||{};
  const u=r.url||url||'';
  return { id:'', name:r.name||'', type:r.type||'job-nl', loc:r.loc||'', rtw:RTW_DEFAULT[r.type||'job-nl'], prio:'md', url:u, rolling:false, focus:false,
    dates:r.dateISO?[{k:'Deadline',d:r.dateISO,est:0}]:[], reqs:[], about:r.about||'', fit:[], eligibility:[], tips:[], status:'Not started', notes:'',
    _read:!!(r.name||r.dateISO), _snippet:r.snippet||'', _note:r.note||'', _again:!!r.again, _closed:!!r.closed };
}

/* ---------- add / edit form ---------- */
const RTW_DEFAULT={'job-nl':'ok','job-eu':'sponsor','phd':'host','master':'host'};
function openForm(existing, asNew){
  const o = existing || draftFrom(null,'');
  const isNew = asNew || !existing, n=o.linkOnly?{org:'',role:''}:splitName(o.name);
  const note=o._note||(o.linkOnly?'You saved only the link.':''), again=o._again||o.linkOnly, blank=!n.org&&!n.role;
  const help=!note?'':!o.url?'':blank?(isNew?' You can save the link now and complete it later, or fill it in here.':' Fill in the rest when you can.'):' The name comes from the link. Check it and add the deadline.';
  const all=(o.dates||[]).map(d=>({...d})), di=all.findIndex(d=>/deadline/i.test(d.k)&&(!d.d||d.d.length>7));
  const dl=di>=0?all.splice(di,1)[0]:{k:'Deadline',d:'',est:0};
  const opts=(obj,sel)=>Object.entries(obj).map(([k,v])=>`<option value="${k}" ${sel===k?'selected':''}>${v}</option>`).join('');
  const lines=(id,label,arr,cls,btn)=>`<fieldset class="field"><legend>${label}</legend><div id="${id}">${(arr||[]).map(x=>lineRow(cls,x)).join('')}</div><button class="btn small" data-addline="${id}" data-cls="${cls}" type="button">${btn}</button></fieldset>`;
  const ov=sheet(isNew?(o._read?'Check the details':'New opportunity'):'Edit opportunity',`
    ${note?`<div class="note"><p>${esc(note+help)}</p>
      ${again&&o.url?'<button class="btn small" id="f-again" type="button">Read the link again</button>':''}
      <button class="btn small" id="f-paste" type="button">Add the advert’s text</button>
      <div id="f-pastebox" hidden><p class="hint">In the advert, hold your finger on the text, choose Select all, then Copy. Come back and paste it here.</p>
        <textarea id="f-text" rows="4" aria-label="Text of the advert"></textarea><button class="btn small" id="f-use" type="button">Fill in from this text</button></div></div>`:o._closed?'<div class="note"><p>The site says this vacancy no longer accepts applications.</p></div>':o._read?'<p class="hint lead">These were read from the advert. Correct anything that looks wrong.</p>':''}
    <div class="field"><label for="f-org">Organisation</label><input type="text" id="f-org" value="${esc(n.org)}" placeholder="KLM" autocomplete="off"></div>
    <div class="field"><label for="f-role">Role or programme</label><input type="text" id="f-role" value="${esc(n.role)}" placeholder="Pricing Analyst" autocomplete="off"></div>
    <p class="msg" id="f-err" role="alert"></p>
    <div class="two">
      <div class="field"><label for="f-type">Type</label><select id="f-type">${opts(Object.fromEntries(TYPE_ORDER.map(t=>[t,TYPES[t]])),o.type)}</select></div>
      <div class="field"><label for="f-loc">Where</label><input type="text" id="f-loc" value="${esc(o.loc)}" placeholder="City, country"></div>
    </div>
    <div class="field"><label for="f-dl">Deadline</label><input type="date" id="f-dl" value="${esc(dl.d)}">
      ${o._snippet?`<p class="hint">Found in the text: “${esc(o._snippet)}”</p>`+(dl.d&&parseD(dl.d)<today0()?'<p class="msg">This date has already passed. Check the advert.</p>':''):o._read&&!o._note?'<p class="msg">No deadline found. Check the advert and add it here.</p>':''}
      <label class="check"><input type="checkbox" id="f-dlest" ${dl.est?'checked':''}><span>This date is an estimate</span></label>
      <label class="check"><input type="checkbox" id="f-rolling" ${o.rolling?'checked':''}><span>Open now, no fixed deadline</span></label></div>
    <div class="field"><label for="f-url">Link</label><input type="url" id="f-url" value="${esc(o.url)}" placeholder="https://…"></div>
    <label class="check"><input type="checkbox" id="f-focus" ${o.focus?'checked':''}><span>Add to my focus list</span></label>
    <details class="more"${isNew?'':' open'}><summary>More details</summary>
      <div class="two">
        <div class="field"><label for="f-prio">Fit</label><select id="f-prio">${opts(PRIO,o.prio)}</select></div>
        <div class="field"><label for="f-rtw">Permit</label><select id="f-rtw">${opts(RTW,o.rtw)}</select></div>
      </div>
      <div class="field"><label for="f-about">Summary</label><textarea id="f-about" rows="3">${esc(o.about||'')}</textarea></div>
      <fieldset class="field"><legend>Other dates</legend><div id="f-dates">${all.map(dateRow).join('')}</div><button class="btn small" id="f-adddate" type="button">Add a date</button></fieldset>
      ${lines('f-reqs','What you need to send',(o.reqs||[]).map(r=>r.t),'r-t','Add an item')}
      ${lines('f-fit','How it fits you',o.fit,'ft-t','Add a point')}
      ${lines('f-elig','Who can apply',o.eligibility,'el-t','Add a condition')}
      ${lines('f-tips','Tips',o.tips,'tp-t','Add a tip')}
    </details>
    <div class="modalactions sticky">
      <button class="btn primary" id="f-save" type="button">${isNew?'Add to my list':'Save changes'}</button>
      <button class="btn plain" id="f-cancel" type="button">Cancel</button>
    </div>`);
  const $=s=>ov.querySelector(s);
  let rtwTouched=!isNew;
  $('#f-rtw').onchange=()=>{ rtwTouched=true; };
  $('#f-type').onchange=e=>{ if(!rtwTouched) $('#f-rtw').value=RTW_DEFAULT[e.target.value]; };
  $('#f-adddate').onclick=()=>{ $('#f-dates').insertAdjacentHTML('beforeend', dateRow({k:'',d:'',est:0})); };
  ov.addEventListener('click', ev=>{
    const b=ev.target.closest('button'); if(!b) return;
    if(b.dataset.addline){ const box=$('#'+b.dataset.addline); box.insertAdjacentHTML('beforeend', lineRow(b.dataset.cls,'')); box.lastElementChild.querySelector('input').focus(); }
    if(b.dataset.rdrop!==undefined) b.closest('.rrow').remove();
  });
  if($('#f-paste')){
    const use=(r,from)=>{
      const set=(id,v)=>{ if(v) $(id).value=v; };
      set('#f-org',r.org); set('#f-role',r.role); set('#f-loc',r.loc); set('#f-dl',r.dateISO); set('#f-type',r.type); $('#f-rtw').value=RTW_DEFAULT[r.type];
      const box=$('.note'); box.innerHTML='<p></p>';
      box.firstChild.textContent='Filled in from the '+from+'. '+(r.dateISO?'Deadline found in “'+r.snippet+'”. Check it.':'No deadline found, so add it below if there is one.');
    };
    if($('#f-again')) $('#f-again').onclick=async e=>{
      const b=e.currentTarget, p=$('.note p'); b.disabled=true; p.textContent='Reading the page. This can take up to 30 seconds.';
      const r=await readLink(cleanLink(o.url));
      if(!ov.isConnected) return;
      if(r.note){ b.disabled=false; p.textContent=r.note+' You can still save it like this, or add the advert’s text.'; } else use(r,'link');
    };
    $('#f-paste').onclick=async()=>{
      const t=await clip();
      if(t.length>80 && !linkIn(t)) use(readAdvert(t,o.url||''),'text');
      else{ $('#f-pastebox').hidden=false; $('#f-paste').hidden=true; $('#f-text').focus(); }
    };
    $('#f-use').onclick=()=>{ const t=$('#f-text').value.trim(); if(t) use(readAdvert(t,o.url||''),'text'); else $('#f-text').focus(); };
  }
  $('#f-cancel').onclick=()=>ov.remove();
  $('#f-save').onclick=()=>{
    let org=$('#f-org').value.trim(), role=$('#f-role').value.trim(), linkOnly=false;
    const link=$('#f-url').value.trim();
    if(!org&&!role&&/^https?:\/\//i.test(link)){   // a link alone is enough to save
      const h=(link.match(/^https?:\/\/(?:www\.)?([^\/?#]+)/i)||[])[1]||'link';
      org=/linkedin|lnkd/.test(h)?'LinkedIn':/indeed/.test(h)?'Indeed':h; role='Vacancy saved '+fmtSaved(); linkOnly=true;
    }
    if(!org&&!role){ $('#f-err').textContent='Write the organisation or the role so you can find it later.'; $('#f-org').focus(); return; }
    const texts=(id,cls)=>[...ov.querySelectorAll(`#${id} .${cls}`)].map(i=>i.value.trim()).filter(Boolean);
    const dates=[...ov.querySelectorAll('#f-dates .rrow')].map(r=>{
      const i=r.querySelector('.d-d');
      return { k:r.querySelector('.d-k').value.trim(), d:(i.dataset.shown===i.value&&i.dataset.orig)||i.value, est:r.querySelector('.d-est').checked?1:0 };
    }).filter(d=>d.k||d.d);
    const dv=$('#f-dl').value;
    if(dv) dates.unshift({k:dl.k||'Deadline', d:dv, est:$('#f-dlest').checked?1:0});
    const reqs=texts('f-reqs','r-t');
    const payload={ name:org&&role?org+' — '+role:(org||role), type:$('#f-type').value, loc:$('#f-loc').value.trim(), url:$('#f-url').value.trim(),
      prio:$('#f-prio').value, rtw:$('#f-rtw').value, rolling:$('#f-rolling').checked, focus:$('#f-focus').checked,
      about:$('#f-about').value.trim(), fit:texts('f-fit','ft-t'), eligibility:texts('f-elig','el-t'), tips:texts('f-tips','tp-t'), dates, linkOnly };
    let id=o.id;
    if(isNew){
      id=uid();
      state.items.push({id, ...payload, reqs:reqs.map(t=>({t,done:false})), status:'Not started', notes:'', custom:true, addedAt:Date.now()});
      markDaily('find',true);
    }else{
      const was=o.reqs||[];
      Object.assign(o, payload);
      o.reqs=reqs.map(t=>{ const w=was.find(r=>r.t===t); return {t, done:w?w.done:false}; });
    }
    const ok=commit(); ov.remove();
    if(isNew){ showAdded(id); if(ok!==false) toast('Added to your list'); }
    else{ render(); if(ok!==false) toast('Changes saved'); }
  };
  if(!o._read && !note) $(isNew?'#f-org':'#f-role').focus();
}
// Take her to the new row, whatever filter or screen she was on.
function showAdded(id){
  closeDetail();
  flashId=id; filter='all'; query=''; const s=document.getElementById('search'); if(s) s.value='';
  setView('list');
  const row=document.querySelector(`#list [data-open="${CSS.escape(id)}"]`);
  if(row){ row.scrollIntoView({block:'center'}); row.focus({preventScroll:true}); }
  setTimeout(()=>{ flashId=null; },2500);
}
function dateRow(d){
  const shown=d.d&&d.d.length>=10?d.d:(d.d&&d.d.length===7?d.d+'-01':'');   // month-only dates keep their original value unless changed
  return `<div class="rrow drow">
    <input class="d-k" type="text" placeholder="Starts" aria-label="What happens" value="${esc(d.k)}">
    <input class="d-d" type="date" aria-label="Date" value="${esc(shown)}" data-shown="${esc(shown)}" data-orig="${esc(d.d||'')}">
    <button class="x" type="button" data-rdrop aria-label="Remove date">${ICO.x}</button>
    <label class="check"><input class="d-est" type="checkbox" ${d.est?'checked':''}><span>Estimate</span></label>
  </div>`;
}
function lineRow(cls,val){
  return `<div class="rrow"><input class="${cls}" type="text" value="${esc(val)}"><button class="x" type="button" data-rdrop aria-label="Remove">${ICO.x}</button></div>`;
}

/* ---------- backup / restore ---------- */
function exportData(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='opportunity-tracker-backup-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  toast('Backup downloaded');
}
function importData(file){
  const r=new FileReader();
  r.onload=()=>{
    try{
      const data=JSON.parse(r.result);
      if(!data||!Array.isArray(data.items)) throw 0;
      state=data; if(!Array.isArray(state.todos)) state.todos=[]; migrateSeed(state); state.updatedAt=Date.now(); save();
      if(window.Sync) Sync.schedulePush(state);
      buildFilters(); setView(currentView); toast('Backup restored');
    }catch(e){ alert('That file could not be read as a tracker backup.'); }
  };
  r.readAsText(file);
}
function resetSeed(){
  if(confirm('Reset to the original 24 opportunities? Your current items and ticks will be replaced.')){
    state={v:2, seedV:SEED_V, items:seedItems(), todos:(state.todos||[]), daily:state.daily, updatedAt:Date.now()}; save();
    if(window.Sync) Sync.schedulePush(state);
    buildFilters(); setView(currentView); toast('Reset');
  }
}

/* ---------- toast ---------- */
let toastT;
function toast(msg, ms){
  let el=document.querySelector('.toast');
  if(!el){ el=document.createElement('div'); el.className='toast'; document.body.appendChild(el); }
  el.textContent=msg; el.classList.add('show');
  clearTimeout(toastT); toastT=setTimeout(()=>el.classList.remove('show'),ms||2200);
}

/* ---------- sync UI ---------- */
function updateSyncBtn(st, email){
  const b=document.getElementById('syncBtn'); if(!b) return;
  const map={ nolib:'Unavailable offline', unconfigured:'Set up', signedout:'Sign in', synced:'Synced' };
  b.textContent = map[st] || 'Sync';
  b.classList.toggle('on', st==='synced');
  b.title = st==='synced' && email ? ('Synced as '+email) : '';
}
function openSync(){
  const st = window.Sync ? Sync.status() : 'nolib';
  const email = window.Sync ? Sync.emailOf() : '';
  const ov=document.createElement('div'); ov.className='overlay';
  let body='';
  if(st==='nolib'){
    body=`<p class="hint">You're offline, so sync can't load right now. Reopen the app with a connection to set it up.</p>`;
  }else if(st==='unconfigured'){
    body=`
      <p class="hint">Paste the two values from your Supabase project (Settings → API). This stores them on this device only.</p>
      <div class="field"><label>Project URL</label><input type="url" id="s-url" placeholder="https://xxxx.supabase.co"></div>
      <div class="field"><label>anon / public key</label><input type="text" id="s-key" placeholder="eyJhbGciOi…"></div>
      <div class="modalactions"><button class="btn plain" id="s-cancel" type="button">Close</button><button class="btn primary" id="s-savecfg" type="button">Save &amp; reload</button></div>`;
  }else if(st==='signedout'){
    body=`
      <p class="hint">Enter your email. You'll get a one-tap sign-in link. Request it on each device (phone and PC) and open the link on that device.</p>
      <div class="field"><label>Email</label><input type="email" id="s-email" placeholder="you@email.com"></div>
      <div id="s-msg" class="hint"></div>
      <div class="modalactions"><button class="btn plain" id="s-cancel" type="button">Close</button><button class="btn primary" id="s-send" type="button">Send link</button></div>`;
  }else{
    body=`
      <p class="hint">Synced as <b>${esc(email)}</b>. Your opportunities, ticks and notes stay the same on every device where you sign in with this email.</p>
      <div class="modalactions"><button class="btn plain" id="s-cancel" type="button">Close</button><button class="btn danger" id="s-signout" type="button">Sign out</button></div>`;
  }
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h2>Sync across devices</h2>${body}</div>`;
  document.body.appendChild(ov);
  const close=()=>ov.remove();
  ov.addEventListener('click', ev=>{ if(ev.target===ov) close(); });
  const c=ov.querySelector('#s-cancel'); if(c) c.onclick=close;
  const sc=ov.querySelector('#s-savecfg'); if(sc) sc.onclick=()=>{
    const url=ov.querySelector('#s-url').value, key=ov.querySelector('#s-key').value;
    if(!url.trim()||!key.trim()) return;
    Sync.saveConfig(url,key); location.reload();
  };
  const sb=ov.querySelector('#s-send'); if(sb) sb.onclick=async()=>{
    const email=ov.querySelector('#s-email').value.trim(); const msg=ov.querySelector('#s-msg');
    if(!email){ return; }
    sb.disabled=true; msg.textContent='Sending…';
    try{ await Sync.signIn(email); msg.textContent='Check your email for the sign-in link (it can take a minute; check spam).'; }
    catch(e){ msg.textContent='Could not send: '+(e.message||'try again'); sb.disabled=false; }
  };
  const so=ov.querySelector('#s-signout'); if(so) so.onclick=async()=>{ await Sync.signOut(); close(); toast('Signed out'); };
}

/* ---------- PIN lock (encrypts your data at rest) ---------- */
function cryptoReady(){ return !!(window.crypto && crypto.subtle); }
function hasPin(){ try{ const m=JSON.parse(localStorage.getItem(SEC_KEY)||'null'); return !!(m&&m.enabled); }catch(e){ return false; } }
function secMeta(){ try{ return JSON.parse(localStorage.getItem(SEC_KEY)||'null'); }catch(e){ return null; } }
function b64(buf){ let s=''; const a=new Uint8Array(buf); for(let i=0;i<a.length;i++) s+=String.fromCharCode(a[i]); return btoa(s); }
function unb64(s){ return Uint8Array.from(atob(s), c=>c.charCodeAt(0)); }
async function deriveKey(pin, saltB64, iter){
  const base=await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt:unb64(saltB64), iterations:iter, hash:'SHA-256'},
    base, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
}
async function encryptState(key, obj){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, new TextEncoder().encode(JSON.stringify(obj)));
  return {iv:b64(iv), ct:b64(ct)};
}
async function decryptBlob(key, blob){
  const pt=await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64(blob.iv)}, key, unb64(blob.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function setPin(pin){
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iter=150000;
  const key=await deriveKey(pin, b64(salt), iter);
  cryptoKey=key;
  const blob=await encryptState(key, state);
  localStorage.setItem(ENC_KEY, JSON.stringify(blob));
  localStorage.setItem(SEC_KEY, JSON.stringify({enabled:true, salt:b64(salt), iter}));
  localStorage.removeItem(STORE_KEY);
}
function removePin(){
  cryptoKey=null;
  localStorage.removeItem(SEC_KEY);
  localStorage.removeItem(ENC_KEY);
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){}
}
async function tryUnlock(pin){
  const m=secMeta(); if(!m) return false;
  try{
    const key=await deriveKey(pin, m.salt, m.iter);
    const raw=localStorage.getItem(ENC_KEY);
    if(!raw){ cryptoKey=key; state=loadPlain(); return true; }
    const data=await decryptBlob(key, JSON.parse(raw));
    if(!data || !Array.isArray(data.items)) return false;
    cryptoKey=key; state=data; return true;
  }catch(e){ return false; }
}

/* PIN keypad dialog -> resolves {pin} | {cancel} | {forgot} */
function askPin(title, subtitle, opts){
  opts=opts||{};
  return new Promise(resolve=>{
    const ov=document.createElement('div'); ov.className='overlay lockscreen';
    ov.innerHTML=`<div class="lockbox">
      <img class="lockicon" src="icons/icon-192.png" alt="" width="54" height="54">
      <h3>${esc(title)}</h3>
      <p class="hint lk-sub">${esc(subtitle||'')}</p>
      <div class="dots"></div>
      <div class="keypad">
        ${[1,2,3,4,5,6,7,8,9].map(n=>`<button class="key" data-k="${n}" type="button">${n}</button>`).join('')}
        <button class="key ${opts.allowCancel?'':'blank'}" data-act="cancel" type="button">${opts.allowCancel?'Cancel':''}</button>
        <button class="key" data-k="0" type="button">0</button>
        <button class="key" data-act="back" type="button">⌫</button>
      </div>
      <button class="btn primary lk-ok" data-act="ok" type="button" disabled>OK</button>
      ${opts.allowForgot?'<button class="forgot" data-act="forgot" type="button">Forgot PIN?</button>':''}
    </div>`;
    document.body.appendChild(ov);
    let pin='';
    const dots=ov.querySelector('.dots'), ok=ov.querySelector('.lk-ok');
    function upd(){
      const len=Math.max(pin.length,4);
      dots.innerHTML=Array.from({length:len}).map((_,i)=>`<span class="dot ${i<pin.length?'on':''}"></span>`).join('');
      ok.disabled=pin.length<4;
    }
    upd();
    ov.addEventListener('click', e=>{
      const k=e.target.dataset?e.target.dataset.k:undefined, act=e.target.dataset?e.target.dataset.act:undefined;
      if(k!==undefined){ if(pin.length<8){ pin+=k; upd(); } }
      else if(act==='back'){ pin=pin.slice(0,-1); upd(); }
      else if(act==='ok'){ if(pin.length>=4){ ov.remove(); resolve({pin}); } }
      else if(act==='cancel'){ ov.remove(); resolve({cancel:true}); }
      else if(act==='forgot'){ ov.remove(); resolve({forgot:true}); }
    });
  });
}
async function gateUnlock(){
  let sub='Unlock your tracker';
  while(true){
    const r=await askPin('Enter PIN', sub, {allowForgot:true});
    if(r.forgot){
      if(confirm('Reset the app and clear the PIN?\n\nIf you have NOT set up sync, the data saved on this device will be lost. If sync is on, it comes back when you sign in again.')){
        localStorage.removeItem(SEC_KEY); localStorage.removeItem(ENC_KEY); localStorage.removeItem(STORE_KEY);
        location.reload(); return false;
      }
      continue;
    }
    if(await tryUnlock(r.pin)) return true;
    sub='Wrong PIN — try again';
  }
}
async function doSetPin(){
  if(!cryptoReady()){ alert('The PIN lock needs a secure (https) page. Open the app from your GitHub Pages link and try again.'); return; }
  const a=await askPin('Set a PIN','Choose 4–8 digits',{allowCancel:true});
  if(a.cancel) return;
  const b=await askPin('Confirm PIN','Enter the same digits again',{allowCancel:true});
  if(b.cancel) return;
  if(a.pin!==b.pin){ alert('Those PINs did not match. Please try again.'); return; }
  await setPin(a.pin); toast('PIN lock on');
}
function lockNow(){
  if(!hasPin()) return;
  closeDetail(); cryptoKey=null;
  gateUnlock().then(ok=>{ if(ok) setView(currentView); });
}
function openPinSettings(){
  const on=hasPin();
  const ov=document.createElement('div'); ov.className='overlay';
  const body = on
    ? `<p class="hint">A PIN lock is on. Your saved data is encrypted on this device and needs the PIN to open.</p>
       <div class="modalactions" style="justify-content:flex-start">
         <button class="btn" id="p-lock" type="button">Lock now</button>
         <button class="btn" id="p-change" type="button">Change PIN</button>
         <button class="btn danger" id="p-remove" type="button">Remove PIN</button>
       </div>
       <div class="modalactions"><button class="btn plain" id="p-close" type="button">Close</button></div>`
    : `<p class="hint">Add a PIN so the app asks for it on open. Your saved data is then encrypted on this device, and without the PIN it can't be read.</p>
       <div class="modalactions"><button class="btn plain" id="p-close" type="button">Close</button><button class="btn primary" id="p-set" type="button">Set a PIN</button></div>`;
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h2>PIN lock</h2>${body}</div>`;
  document.body.appendChild(ov);
  const close=()=>ov.remove();
  ov.addEventListener('click', e=>{ if(e.target===ov) close(); });
  const g=id=>ov.querySelector(id);
  if(g('#p-close')) g('#p-close').onclick=close;
  if(g('#p-set')) g('#p-set').onclick=()=>{ close(); doSetPin(); };
  if(g('#p-lock')) g('#p-lock').onclick=()=>{ close(); lockNow(); };
  if(g('#p-change')) g('#p-change').onclick=()=>{ close(); doSetPin(); };
  if(g('#p-remove')) g('#p-remove').onclick=()=>{ if(confirm('Remove the PIN lock? Data will no longer be encrypted on this device.')){ removePin(); close(); toast('PIN removed'); } };
}

/* ---------- views / navigation ---------- */
let currentView='home';
function setView(v){
  closeDetail();
  currentView=v;
  ['home','list','calendar','settings'].forEach(name=>{
    const sec=document.getElementById('view-'+name); if(sec) sec.hidden=(name!==v);
  });
  document.querySelectorAll('.tab[data-view]').forEach(t=>{ const on=t.dataset.view===v; t.classList.toggle('on',on); if(on) t.setAttribute('aria-current','page'); else t.removeAttribute('aria-current'); });
  if(v==='home') renderHome();
  else if(v==='list') render();
  else if(v==='calendar') renderCalendar();
  window.scrollTo(0,0);
}

/* ---------- home ---------- */
function longDate(dt){
  const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return days[dt.getDay()]+' '+dt.getDate()+' '+MONTH_NAMES[dt.getMonth()];
}
function events(){
  const T=today0(), evs=[];
  for(const o of state.items){
    if(o.status==='Rejected') continue;
    for(const x of (o.dates||[])){ const dt=parseD(x.d); if(dt && dt>=T) evs.push({o, label:lab(x.k), dt, est:x.est, raw:x.d}); }
  }
  return evs.sort((a,b)=>a.dt-b.dt);
}
// The sign: the next thing on the focus list, as a sentence.
function signText(ev){
  const n=daysTo(ev.dt), who=headline(ev.o), about=ev.est?'around ':'';
  const verb=/deadline|closes/i.test(ev.label)?'closes':/open/i.test(ev.label)?'opens':/start/i.test(ev.label)?'starts':null;
  return verb?`${who} ${verb} ${inDays(n)}`:`${who}: ${ev.label.toLowerCase()} ${about}${inDays(n)}`;
}
function renderHome(){
  const el=document.getElementById('view-home'); if(!el) return;
  const now=new Date(), hr=now.getHours();
  const greet = hr<5?'Good evening':hr<12?'Good morning':hr<19?'Good afternoon':'Good evening';
  const evs=events(), sign=evs.find(e=>e.o.focus)||evs[0];
  const up=evs.filter(e=>e!==sign).slice(0,5);
  const todos=state.todos||[];
  const applied=state.items.filter(o=>['Applied','Interview','Offer'].includes(o.status)).length;
  const typed=document.getElementById('todo-input'), draft=typed?typed.value:'';
  const left=sign?daysTo(sign.dt):0;
  el.innerHTML=`
    <h1>${greet}, Lisi</h1>
    <p class="lede">${longDate(now)}. ${state.items.length} saved, ${state.items.filter(o=>o.focus).length} in focus, ${applied} applied.</p>
    ${sign?`<button class="stand" data-open="${esc(sign.o.id)}" type="button">
      <span class="approach" aria-hidden="true" style="--far:${Math.min(left,60)/60}">
        <img src="img/aircraft.svg" alt=""><span class="standbox"><b>${left}</b><i>${left===1?'day':'days'}</i></span>
      </span>
      <span class="signmain">${esc(signText(sign))}</span>
      <span class="signsub">${esc(splitName(sign.o.name).org?splitName(sign.o.name).role:'')}</span>
      <span class="signfoot"><span>${sign.raw.length>7?longDate(sign.dt):fmt(sign.raw)}${sign.est?', estimated':''}</span>${ICO.arrow}</span>
    </button>`:`<div class="stand"><span class="signmain">No dates ahead</span><span class="signsub">Add an opportunity with a deadline and it will show here.</span></div>`}
    <div class="homegrid">
      <div class="homecol">${dailyHtml()}
      <section>
        <div class="sechead"><h2>To do</h2></div>
        <div class="inline"><input type="text" id="todo-input" placeholder="Next step" aria-label="Next step" autocomplete="off" value="${esc(draft)}"><button class="btn" id="todo-add" type="button">Add</button></div>
        <ul class="checks">
          ${todos.map(t=>`<li class="${t.done?'done':''}"><label><input type="checkbox" data-todo-check="${esc(t.id)}" ${t.done?'checked':''}><span>${esc(t.text)}</span></label>
            <button class="x" data-todo-del="${esc(t.id)}" type="button" aria-label="Delete ${esc(t.text)}">${ICO.x}</button></li>`).join('')}
        </ul>
        ${todos.length?'':'<p class="hint">Write the next thing you have to do, such as “Email RSM about the English test”.</p>'}
      </section>
      </div>
      <section>
        <div class="sechead"><h2>Coming up</h2><button class="link" data-go-cal type="button">See calendar</button></div>
        ${up.length?`<div class="rows">${up.map(e=>rowHtml(e.o,e)).join('')}</div>`:'<p class="hint">Nothing else is dated yet.</p>'}
      </section>
    </div>`;
}
function addTodoFromInput(){
  const inp=document.getElementById('todo-input'); if(!inp) return;
  const v=inp.value.trim(); if(!v) return;
  if(!Array.isArray(state.todos)) state.todos=[];
  state.todos.push({id:uid(), text:v, done:false}); inp.value='';
  commit(); renderHome();
  const f=document.getElementById('todo-input'); if(f) f.focus();
}

/* ---------- calendar ---------- */
let calCursor = (function(){ const n=new Date(); return {y:n.getFullYear(), m:n.getMonth()}; })();
let calSelected = null;
function renderCalendar(){
  const el=document.getElementById('view-calendar'); if(!el) return;
  const {y,m}=calCursor, now=today0(), evs=[];
  for(const o of state.items) for(const x of (o.dates||[])){
    const dt=parseD(x.d);
    if(dt && dt.getFullYear()===y && dt.getMonth()===m) evs.push({o,label:lab(x.k),dt,est:x.est,raw:x.d,day:x.d.length>7?dt.getDate():0});
  }
  evs.sort((a,b)=>a.day-b.day);
  const firstDow=(new Date(y,m,1).getDay()+6)%7, days=new Date(y,m+1,0).getDate();
  let cells='<span></span>'.repeat(firstDow);
  for(let d=1;d<=days;d++){
    const de=evs.filter(e=>e.day===d), cls=['cell'];
    if(de.length) cls.push('has'); if(de.some(e=>e.o.focus)) cls.push('focus');
    if(+new Date(y,m,d)===+now) cls.push('today'); if(d===calSelected) cls.push('sel');
    cells+=de.length?`<button class="${cls.join(' ')}" data-day="${d}" type="button" aria-label="${d} ${MONTH_NAMES[m]}, ${de.length} ${de.length===1?'date':'dates'}">${d}</button>`:`<span class="${cls.join(' ')}">${d}</span>`;
  }
  const shown=calSelected?evs.filter(e=>e.day===calSelected):evs;
  el.innerHTML=`
    <header class="head"><h1>${MONTH_NAMES[m]} ${y}</h1></header>
    <div class="calwrap">
      <div class="calsheet">
        <div class="calnav"><button class="iconbtn" id="cal-prev" type="button" aria-label="Previous month">${ICO.back}</button><strong>${MONTH_NAMES[m]}</strong><button class="iconbtn flip" id="cal-next" type="button" aria-label="Next month">${ICO.back}</button></div>
        <div class="calgrid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<span class="dow">${x}</span>`).join('')}${cells}</div>
      </div>
      <section>
        <div class="sechead"><h2>${calSelected?longDate(new Date(y,m,calSelected)):'Dates this month'}</h2>${calSelected?'<button class="link" data-day="0" type="button">Show whole month</button>':''}</div>
        ${shown.length?`<div class="rows">${shown.map(e=>e.dt<now?rowHtml(e.o,e).replace(/<span class="when.*?<\/span>/,`<span class="when">${esc(e.label)} passed</span>`):rowHtml(e.o,e)).join('')}</div>`:`<p class="hint">No dates in ${MONTH_NAMES[m]}.</p>`}
      </section>
    </div>`;
}

/* ---------- boot ---------- */
function initApp(){
  if(!Array.isArray(state.todos)) state.todos=[];
  if(enrichFromSeed()) commit();
  if(migrateSeed(state)) save();   // save only: must not outrank newer data from another device
  try{ if(history.state && history.state.detail) history.replaceState(null,''); }catch(e){}
  setView('home');

  document.getElementById('tabbar').addEventListener('click', e=>{
    const t=e.target.closest('.tab'); if(!t) return;
    if(t.id==='addBtn') openAdd(); else setView(t.dataset.view);
  });
  const step=n=>{ calSelected=null; const d=new Date(calCursor.y,calCursor.m+n,1); calCursor={y:d.getFullYear(),m:d.getMonth()}; renderCalendar(); };
  document.addEventListener('click', e=>{
    const t=e.target.closest('button'); if(!t) return;
    if(t.id==='todo-add') addTodoFromInput();
    else if(t.dataset.todoDel!==undefined){ state.todos=state.todos.filter(x=>x.id!==t.dataset.todoDel); commit(); renderHome(); }
    else if(t.id==='cal-prev') step(-1);
    else if(t.id==='cal-next') step(1);
    else if(t.dataset.day!==undefined){ calSelected=+t.dataset.day||null; renderCalendar(); }
  });
  document.addEventListener('change', e=>{
    if(e.target.dataset && e.target.dataset.todoCheck!==undefined){
      const td=(state.todos||[]).find(x=>x.id===e.target.dataset.todoCheck);
      if(td){ td.done=e.target.checked; commit(); renderHome(); }
    }
  });
  document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.id==='todo-input'){ e.preventDefault(); addTodoFromInput(); } });

  const on=(id,ev,fn)=>document.getElementById(id).addEventListener(ev,fn);
  on('sort','change',e=>{ sortMode=e.target.value; render(); });
  on('search','input',e=>{ query=e.target.value.trim(); render(); });
  on('exportBtn','click',exportData);
  on('resetBtn','click',resetSeed);
  on('importInput','change',e=>{ if(e.target.files[0]) importData(e.target.files[0]); e.target.value=''; });
  on('syncBtn','click',openSync);
  on('pinBtn','click',openPinSettings);

  /* install prompt (Android / desktop Chrome) */
  const inst=document.getElementById('installRow'); let deferredPrompt=null;
  window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); deferredPrompt=e; inst.hidden=false; });
  document.getElementById('installBtn').onclick=()=>{ if(deferredPrompt){ inst.hidden=true; deferredPrompt.prompt(); deferredPrompt=null; } };
  window.addEventListener('appinstalled', ()=>{ inst.hidden=true; });

  /* sync init */
  if(window.Sync){
    Sync.init({
      getState: ()=>state,
      onState: (remote)=>{ if(remote&&Array.isArray(remote.items)){ state=remote; if(!Array.isArray(state.todos)) state.todos=[]; migrateSeed(state); save(); setView(currentView); toast('Synced'); } },
      onStatus: (st,email)=>updateSyncBtn(st,email)
    });
    document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && window.Sync) Sync.pull(); });
    let shownDay=dkey(today0());
    document.addEventListener('visibilitychange', ()=>{ const k=dkey(today0()); if(!document.hidden && k!==shownDay){ shownDay=k; if(currentView==='home') renderHome(); } });
  }

  /* the "Save to Tracker" bookmark */
  const app=location.origin+location.pathname, bm=document.getElementById('bookmark');
  bm.href=bookmarkCode(app);
  bm.addEventListener('click',e=>{ e.preventDefault(); toast('Drag this button up to your bookmarks bar',4000); });
  const fromPage=()=>{
    if(!/^#add=/.test(location.hash)) return;
    const r=readBookmark(location.hash);
    try{ history.replaceState(null,'',location.pathname); }catch(e){}
    if(!r) return;
    const dup=r.url && state.items.find(o=>o.url && o.url.replace(/\/$/,'')===r.url.replace(/\/$/,''));
    if(dup){ setView('list'); openDetail(dup.id); toast('Already in your list'); } else openForm(draftFrom(r,r.url), true);
  };
  fromPage(); window.addEventListener('hashchange',fromPage);

  /* another tab saved something: take it, so this tab cannot overwrite it */
  window.addEventListener('storage', async e=>{
    if(!e.newValue || (e.key!==STORE_KEY && e.key!==ENC_KEY)) return;
    try{
      const d=JSON.parse(e.newValue), st=e.key===ENC_KEY?(cryptoKey?await decryptBlob(cryptoKey,d):null):(cryptoKey?null:d);
      if(st && Array.isArray(st.items)){ state=st; render(); }
    }catch(err){}
  });

  /* opened from the phone's Share menu */
  const q=new URLSearchParams(location.search), shared=[q.get('url'),q.get('text'),q.get('title')].filter(Boolean);
  if(shared.length){
    try{ history.replaceState(null,'',location.pathname); }catch(e){}
    const all=[...new Set(shared)].join('\n');
    openAdd(all);
    if(q.has('share') || linkIn(all) || all.length>200) document.getElementById('a-read').click();   // she already chose to send it here
  }

  /* service worker */
  if('serviceWorker' in navigator){
    window.addEventListener('load', ()=>{ navigator.serviceWorker.register('./sw.js').catch(()=>{}); });
  }
}

(async function boot(){
  if(hasPin() && cryptoReady()){
    const ok=await gateUnlock();
    if(!ok) return; // reloading
  }else{
    state=loadPlain();
  }
  initApp();
})();
