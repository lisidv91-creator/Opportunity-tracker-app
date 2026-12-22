/* Opportunity Tracker — offline, installable, data saved on this device. */

const STORE_KEY = 'opp-tracker-v2';
const DAY = 86400000;

const TYPES = {
  'job-nl': 'Jobs — Netherlands',
  'job-eu': 'Jobs — other / sponsored',
  'phd': 'Funded PhD',
  'master': "Master's & scholarship"
};
const TYPE_ORDER = ['job-nl', 'job-eu', 'phd', 'master'];
const RTW = { ok: ['NL now', 'ok'], sponsor: ['sponsor', 'warn'], block: ['no sponsor', 'block'], host: ['host permit', ''] };
const PRIO = { hi: 'High fit', md: 'Medium', lo: 'Low' };
const STATUSES = ['Not started', 'Preparing', 'Applied', 'Interview', 'Offer', 'Rejected', 'Watching'];

/* ---- Seed: your 20 opportunities (used only the first time) ---- */
const SEED = [
  {id:'transavia',name:'Transavia — Data Analyst, Commercial Insights',type:'job-nl',loc:'Schiphol',rtw:'ok',prio:'hi',url:'https://transavia.recruitee.com/',rolling:true,
   dates:[{k:'Open now (verify live)',d:null}],
   reqs:['Tailored CV','Fluent English','Revenue/pricing analysis examples','SQL + Power BI — skill gap to build']},
  {id:'klmba',name:'KLM — Business Analyst (Level 1/2)',type:'job-nl',loc:'Schiphol',rtw:'ok',prio:'hi',url:'https://careers.klm.com/en/vacancies',rolling:true,
   dates:[{k:'Open now (verify)',d:null}],
   reqs:['Tailored CV','English','Confirm it is a direct role (not the traineeship)','Analytical work examples']},
  {id:'to70',name:'To70 — Junior / Environmental Aviation Consultant',type:'job-nl',loc:'The Hague',rtw:'ok',prio:'md',url:'https://to70.homerun.co/',rolling:true,
   dates:[{k:'Open application (verify)',d:null}],
   reqs:['CV','English (Dutch a plus)','Right to work in NL','Consulting-style motivation letter']},
  {id:'skynrg',name:'SkyNRG — Commercial Analyst, Deal Team (SAF)',type:'job-nl',loc:'Amsterdam',rtw:'ok',prio:'md',url:'https://skynrg.com/working-at-skynrg/',rolling:true,
   dates:[{k:'Verify open / talent pool',d:null}],
   reqs:['CV',"Master's + financial-modelling comfort",'Commercial / SAF interest (your dissertation!)','Right to work in NL']},
  {id:'smbc',name:'SMBC Aviation Capital — 2027 Graduate Programme',type:'job-eu',loc:'Dublin',rtw:'block',prio:'md',url:'https://www.smbc.aero/',
   dates:[{k:'Deadline',d:'2027-01-04'},{k:'Starts',d:'2027'}],
   reqs:['CONFIRM eligibility — no visa sponsorship',"Bachelor's 2:1 or above",'CV','Online assessments — practise (failed last year)','Application form / motivation']},
  {id:'spain',name:'Spain — IAG/British Airways, Vueling, IAG Cargo (pricing/revenue)',type:'job-eu',loc:'Madrid / Barcelona',rtw:'sponsor',prio:'hi',url:'https://careers.iairgroup.com/',rolling:true,
   dates:[{k:'Verify live postings',d:null}],
   reqs:['CV in Spanish + English','Pricing/revenue examples','Confirm sponsorship per employer','Spanish native — your advantage']},
  {id:'dae',name:'DAE Capital — Graduate Programme (pricing/risk rotations)',type:'job-eu',loc:'Dubai',rtw:'sponsor',prio:'lo',url:'https://www.daecapital.com/careers/',rolling:true,
   dates:[{k:'Open now',d:null},{k:'Starts',d:'2027-06'}],
   reqs:['Recent-graduate framing','CV','Pricing / risk interest','Apply via their form']},
  {id:'rsm',name:'RSM Rotterdam — PhD Business Ethics, Responsibility & Sustainability',type:'phd',loc:'Rotterdam',rtw:'host',prio:'md',url:'https://www.rsm.nl/about-rsm/work-with-us/phd-in-business-ethics-responsibility-and-sustainability/',
   dates:[{k:'Deadline',d:'2027-01-15'},{k:'Starts',d:'2027-09'}],
   reqs:['MSc in business/economics/related','English proof — exempt via UK MSc (keep the evidence)','Research statement (max 2 pages)','Motivation letter','CV','2 academic reference letters','Transcripts & diploma','GMAT/GRE optional — use equivalence route']},
  {id:'eui',name:'EUI Florence — PhD Political & Social Sciences (Hannah Arendt)',type:'phd',loc:'Florence',rtw:'host',prio:'lo',url:'https://www.eui.eu/en/services/academic-service/doctoral-programme',
   dates:[{k:'Deadline',d:'2027-01-15'},{k:'Starts',d:'2027-09'}],
   reqs:["Master's in a relevant discipline",'Research proposal (political/social-science framing)','Tick Hannah Arendt fellowship + state Cuban nationality','English (IELTS 7.5 / TOEFL 110)','Academic references']},
  {id:'bocconi',name:'Bocconi Milan — PhD Business Administration & Management',type:'phd',loc:'Milan',rtw:'host',prio:'lo',url:'https://www.unibocconi.it/en/programs/phd/admissions',
   dates:[{k:'Deadline',d:'2027-01-18'},{k:'Starts',d:'2027-09'}],
   reqs:["Master's",'Research proposal','GMAT/GRE effectively expected','English B2+','Strong quantitative readiness (honest hurdle)']},
  {id:'santanna',name:"Sant'Anna Pisa — PhD in Management (Sustainability)",type:'phd',loc:'Pisa',rtw:'host',prio:'hi',url:'https://www.santannapisa.it/en/training/phd-management-innovation',
   dates:[{k:'~Call opens',d:'2027-02-01',est:1},{k:'~Deadline',d:'2027-05-15',est:1},{k:'Starts',d:'2027-10-01'}],
   reqs:["Master's + transcript (exam list)",'CV','Motivation letter','Research project — the decisive document','Thesis abstract','Up to 3 reference letters (optional)','Valid ID','No GMAT needed']},
  {id:'luiss',name:'LUISS Rome — PhD in Management (Sustainability themes)',type:'phd',loc:'Rome',rtw:'host',prio:'hi',url:'https://phd.luiss.it/management/',
   dates:[{k:'~Call opens',d:'2027-02-01',est:1},{k:'~Deadline',d:'2027-03-13',est:1},{k:'Starts',d:'2027-11'}],
   reqs:["Master's + transcript",'Research proposal','CV','Passport / ID','English']},
  {id:'trento',name:'Trento + Bolzano — Joint PhD in Management',type:'phd',loc:'Trento',rtw:'host',prio:'md',url:'https://www.jobs.ac.uk/',
   dates:[{k:'~Call opens',d:'2027-02-15',est:1},{k:'Starts',d:'2027-11'}],
   reqs:["Master's",'Research proposal','CV','English']},
  {id:'bologna',name:'Bologna — PhD Management / Public Governance',type:'phd',loc:'Bologna',rtw:'host',prio:'md',url:'https://www.unibo.it/en/study/phd-professional-masters-specialisation-schools-and-other-programmes/phd',
   dates:[{k:'~Call opens',d:'2027-02-15',est:1},{k:'Starts',d:'2027-11'}],
   reqs:["Master's",'Research proposal','CV','Check language on the governance track']},
  {id:'genoa',name:'Genoa CIELI — PhD in Logistics and Transport',type:'phd',loc:'Genoa',rtw:'host',prio:'md',url:'https://cieli.unige.it/en',
   dates:[{k:'~Call opens',d:'2027-06-01',est:1},{k:'Starts',d:'2027-11'}],
   reqs:["Master's (economics/management accepted)",'Research proposal','Confirm a scholarship (borsa) is attached','English (confirm)']},
  {id:'iuss',name:'IUSS Pavia — National PhD Sustainable Development & Climate Change',type:'phd',loc:'Multi-site',rtw:'host',prio:'md',url:'https://www.phd-sdc.it/',
   dates:[{k:'~Call opens',d:'2027-06-15',est:1},{k:'Starts',d:'2027-11'}],
   reqs:["Master's",'Find a matching scholarship topic (sustainable mobility)','Research proposal','English']},
  {id:'mfleet',name:'M-FLEET — Erasmus Mundus master (transport & sustainability)',type:'master',loc:'Pau / Navarra / Porto',rtw:'host',prio:'md',url:'https://www.master-fleet.eu/',
   dates:[{k:'Applications open',d:'2027-01-06'},{k:'Starts',d:'2027-09-13'}],
   reqs:["Bachelor's degree + transcript",'Europass CV','Motivation letter','English proof (UK degree in English)','Passport','Submit once the portal opens 6 Jan']},
  {id:'carolina',name:"Fundación Carolina — master's scholarship (Spain)",type:'master',loc:'Spain',rtw:'host',prio:'md',url:'https://www.fundacioncarolina.es/',
   dates:[{k:'~Opens',d:'2027-01-15',est:1},{k:'~Deadline',d:'2027-03-02',est:1},{k:'Starts',d:'2027-09'}],
   reqs:["Bachelor's + transcript",'Nota Media Equivalente (NME) — prepare early','CV','Motivation essay (link to SDGs)','Choose a master from the catalogue','Online application']},
  {id:'maeci',name:'Italian Government (MAECI) scholarship — master or PhD',type:'master',loc:'Italy',rtw:'host',prio:'lo',url:'https://studyinitaly.esteri.it/',
   dates:[{k:'~Opens',d:'2027-02-01',est:1},{k:'~Deadline',d:'2027-03-26',est:1},{k:'Starts',d:'2027-11'}],
   reqs:['Confirm Cuba is on the eligible-countries list','Admission to an Italian master/PhD','Apply via Study in Italy portal','Documents per the call']}
];

/* ---------- storage ---------- */
function uid(){ return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

function seedItems(){
  return SEED.map(o => ({
    id:o.id, name:o.name, type:o.type, loc:o.loc, rtw:o.rtw, prio:o.prio,
    url:o.url, rolling:!!o.rolling,
    dates:(o.dates||[]).map(d => ({k:d.k, d:d.d||'', est:d.est?1:0})),
    reqs:(o.reqs||[]).map(t => ({t, done:false})),
    status:'Not started', notes:'', custom:false
  }));
}

let state;
function load(){
  try{
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if(raw && Array.isArray(raw.items)) return raw;
  }catch(e){}
  return { v:2, items: seedItems() };
}
function save(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){}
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

/* ---------- filters ---------- */
let filter='all';
let sortMode='date';
let query='';

function visible(){
  let items=state.items.slice();
  if(filter!=='all') items=items.filter(o=>o.type===filter);
  if(query){
    const q=query.toLowerCase();
    items=items.filter(o=>(o.name+' '+o.loc+' '+TYPES[o.type]).toLowerCase().includes(q));
  }
  if(sortMode==='date'){
    items.sort((a,b)=>{const na=nextDate(a),nb=nextDate(b);return (na?na.t:Infinity)-(nb?nb.t:Infinity);});
  }else if(sortMode==='priority'){
    const rank={hi:0,md:1,lo:2};
    items.sort((a,b)=>(rank[a.prio]-rank[b.prio]) || a.name.localeCompare(b.name));
  }else if(sortMode==='progress'){
    items.sort((a,b)=>progress(b).pct-progress(a).pct);
  }
  return items;
}

/* ---------- render ---------- */
function render(){
  const list=document.getElementById('list');
  const items=visible();
  if(!items.length){
    list.innerHTML='<div class="empty">Nothing here yet. Tap <b>+ Add</b> to create an opportunity.</div>';
    return;
  }
  list.innerHTML='';
  for(const o of items){
    const pr=progress(o);
    const nd=nextDate(o);
    let cd='';
    if(nd){
      if(nd.now) cd='<span class="count mut">Open now</span>';
      else{
        const cls=nd.days<=14?'red':nd.days<=30?'amber':'mut';
        cd=`<span class="count ${cls}">${nd.est?'~':''}${nd.days} days — ${esc((nd.k||'').toLowerCase())}</span>`;
      }
    }
    const rtw=RTW[o.rtw]||['',''];
    const card=document.createElement('div');
    card.className='card';
    card.innerHTML=`
      <h2>${o.url?`<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)}</a>`:esc(o.name)}</h2>
      <div class="badges">
        <span class="b">${TYPES[o.type]||esc(o.type)}</span>
        ${o.loc?`<span class="b">${esc(o.loc)}</span>`:''}
        ${rtw[0]?`<span class="b ${rtw[1]}">${rtw[0]}</span>`:''}
        <span class="b ${o.prio}">${PRIO[o.prio]||''}</span>
        ${cd}
      </div>
      ${o.dates&&o.dates.length?`<div class="timeline">${o.dates.map(x=>`<span class="tl">${esc(x.k)}${x.d?': <b>'+(x.est?'~':'')+fmt(x.d)+'</b>':''}</span>`).join('')}</div>`:''}
      <div class="proglabel"><span>Requirements</span><span>${pr.c}/${pr.n} done</span></div>
      <div class="bar"><i style="width:${pr.pct}%"></i></div>
      <ul class="reqs">
        ${o.reqs.map((r,i)=>`<li class="${r.done?'done':''}">
            <input type="checkbox" data-check="${o.id}" data-i="${i}" ${r.done?'checked':''} aria-label="Done">
            <label>${esc(r.t)}</label>
            <button class="del" data-delreq="${o.id}" data-i="${i}" title="Remove" aria-label="Remove requirement">×</button>
          </li>`).join('')}
      </ul>
      <div class="addreq">
        <input type="text" placeholder="Add a requirement…" data-newreq="${o.id}">
        <button class="btn sm" data-addreq="${o.id}">Add</button>
      </div>
      <div class="row2">
        <label class="st">Status
          <select data-status="${o.id}">${STATUSES.map(v=>`<option ${o.status===v?'selected':''}>${v}</option>`).join('')}</select>
        </label>
      </div>
      <textarea data-note="${o.id}" placeholder="Notes…">${esc(o.notes)}</textarea>
      <div class="cardactions">
        <button class="btn sm ghost" data-edit="${o.id}">Edit</button>
        <button class="btn sm danger" data-remove="${o.id}">Delete</button>
      </div>
    `;
    list.appendChild(card);
  }
}

/* ---------- events (delegated) ---------- */
function findItem(id){ return state.items.find(o=>o.id===id); }

document.addEventListener('change', e=>{
  const t=e.target;
  if(t.dataset.check!==undefined){
    const o=findItem(t.dataset.check); if(o){ o.reqs[+t.dataset.i].done=t.checked; save(); render(); }
  }else if(t.dataset.status!==undefined){
    const o=findItem(t.dataset.status); if(o){ o.status=t.value; save(); }
  }
});
document.addEventListener('input', e=>{
  if(e.target.dataset.note!==undefined){
    const o=findItem(e.target.dataset.note); if(o){ o.notes=e.target.value; save(); }
  }
});
document.addEventListener('click', e=>{
  const t=e.target;
  if(t.dataset.addreq!==undefined){
    const o=findItem(t.dataset.addreq);
    const inp=document.querySelector(`[data-newreq="${t.dataset.addreq}"]`);
    const v=inp&&inp.value.trim();
    if(o&&v){ o.reqs.push({t:v,done:false}); save(); render(); }
  }else if(t.dataset.delreq!==undefined){
    const o=findItem(t.dataset.delreq); if(o){ o.reqs.splice(+t.dataset.i,1); save(); render(); }
  }else if(t.dataset.edit!==undefined){
    openForm(findItem(t.dataset.edit));
  }else if(t.dataset.remove!==undefined){
    const o=findItem(t.dataset.remove);
    if(o && confirm(`Delete "${o.name}"? This can't be undone.`)){
      state.items=state.items.filter(x=>x.id!==o.id); save(); render(); toast('Deleted');
    }
  }
});
document.addEventListener('keydown', e=>{
  if(e.key==='Enter' && e.target.dataset.newreq!==undefined){
    e.preventDefault();
    const btn=document.querySelector(`[data-addreq="${e.target.dataset.newreq}"]`);
    if(btn) btn.click();
  }
});

/* ---------- filter chips + sort ---------- */
function buildFilters(){
  const f=document.getElementById('filters');
  f.innerHTML='';
  [['all','All'],...TYPE_ORDER.map(t=>[t,TYPES[t]])].forEach(([k,lab])=>{
    const b=document.createElement('button');
    b.className='chip'+(k===filter?' on':'');
    b.textContent=lab;
    b.onclick=()=>{ filter=k; buildFilters(); render(); };
    f.appendChild(b);
  });
}

/* ---------- add / edit form ---------- */
function openForm(existing){
  const o = existing || {id:'', name:'', type:'job-nl', loc:'', rtw:'ok', prio:'md', url:'', rolling:false, dates:[{k:'Deadline',d:'',est:0}], reqs:[], status:'Not started', notes:''};
  const isNew=!existing;
  const ov=document.createElement('div');
  ov.className='overlay';
  ov.innerHTML=`
    <div class="modal" role="dialog" aria-modal="true">
      <h3>${isNew?'New opportunity':'Edit opportunity'}</h3>
      <div class="field"><label>Name</label><input type="text" id="f-name" value="${esc(o.name)}" placeholder="e.g. KLM — Pricing Analyst"></div>
      <div class="field"><label>Category</label>
        <select id="f-type">${TYPE_ORDER.map(t=>`<option value="${t}" ${o.type===t?'selected':''}>${TYPES[t]}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Location</label><input type="text" id="f-loc" value="${esc(o.loc)}" placeholder="City / country"></div>
      <div class="field"><label>Link (optional)</label><input type="url" id="f-url" value="${esc(o.url)}" placeholder="https://…"></div>
      <div class="field"><label>Priority / fit</label>
        <select id="f-prio">${Object.entries(PRIO).map(([k,v])=>`<option value="${k}" ${o.prio===k?'selected':''}>${v}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Right to work</label>
        <select id="f-rtw">${Object.entries(RTW).map(([k,v])=>`<option value="${k}" ${o.rtw===k?'selected':''}>${v[0]}</option>`).join('')}</select>
      </div>
      <div class="field"><label><input type="checkbox" id="f-rolling" ${o.rolling?'checked':''}> Rolling / open now (no fixed deadline)</label></div>
      <div class="field"><label>Dates</label>
        <div class="datesedit" id="f-dates">
          ${(o.dates&&o.dates.length?o.dates:[{k:'',d:'',est:0}]).map(d=>dateRow(d)).join('')}
        </div>
        <button class="btn sm ghost" id="f-adddate" type="button">+ Add date</button>
        <div class="hint">Tick “~” if the date is an estimate from last year's cycle.</div>
      </div>
      <div class="field"><label>Requirements</label>
        <div class="reqsedit" id="f-reqs">
          ${(o.reqs&&o.reqs.length?o.reqs:[]).map(r=>reqRow(r.t)).join('')}
        </div>
        <button class="btn sm ghost" id="f-addreq" type="button">+ Add requirement</button>
      </div>
      <div class="modalactions">
        <button class="btn ghost" id="f-cancel" type="button">Cancel</button>
        <button class="btn primary" id="f-save" type="button">${isNew?'Add':'Save'}</button>
      </div>
    </div>`;
  document.body.appendChild(ov);

  function dateRowEl(){ return ov.querySelector('#f-dates'); }
  ov.querySelector('#f-adddate').onclick=()=>{ dateRowEl().insertAdjacentHTML('beforeend', dateRow({k:'',d:'',est:0})); };
  ov.querySelector('#f-addreq').onclick=()=>{ ov.querySelector('#f-reqs').insertAdjacentHTML('beforeend', reqRow('')); };
  ov.addEventListener('click', ev=>{
    if(ev.target.dataset.droprow!==undefined) ev.target.closest('.drow').remove();
    if(ev.target.dataset.rdrop!==undefined) ev.target.closest('.rrow').remove();
  });
  ov.querySelector('#f-cancel').onclick=()=>ov.remove();
  ov.addEventListener('click', ev=>{ if(ev.target===ov) ov.remove(); });
  ov.querySelector('#f-save').onclick=()=>{
    const name=ov.querySelector('#f-name').value.trim();
    if(!name){ ov.querySelector('#f-name').focus(); return; }
    const dates=[...ov.querySelectorAll('#f-dates .drow')].map(r=>({
      k:r.querySelector('.d-k').value.trim(),
      d:r.querySelector('.d-d').value,
      est:r.querySelector('.d-est').checked?1:0
    })).filter(d=>d.k||d.d);
    const reqs=[...ov.querySelectorAll('#f-reqs .rrow')].map(r=>r.querySelector('.r-t').value.trim()).filter(Boolean);
    const payload={
      name,
      type:ov.querySelector('#f-type').value,
      loc:ov.querySelector('#f-loc').value.trim(),
      url:ov.querySelector('#f-url').value.trim(),
      prio:ov.querySelector('#f-prio').value,
      rtw:ov.querySelector('#f-rtw').value,
      rolling:ov.querySelector('#f-rolling').checked,
      dates
    };
    if(isNew){
      state.items.push({id:uid(), ...payload, reqs:reqs.map(t=>({t,done:false})), status:'Not started', notes:'', custom:true});
      toast('Added');
    }else{
      const existingReqs=o.reqs||[];
      Object.assign(o, payload);
      // keep done-state for unchanged requirement text
      o.reqs=reqs.map(t=>{ const was=existingReqs.find(r=>r.t===t); return {t, done:was?was.done:false}; });
      toast('Saved');
    }
    save(); render(); ov.remove();
  };
  ov.querySelector('#f-name').focus();
}
function dateRow(d){
  return `<div class="drow">
    <input class="d-k" type="text" placeholder="Label (Deadline / Opens / Starts)" value="${esc(d.k)}">
    <input class="d-d" type="date" value="${esc(d.d&&d.d.length>=10?d.d:(d.d&&d.d.length===7?d.d+'-01':''))}">
    <label class="st" title="estimate"><input class="d-est" type="checkbox" ${d.est?'checked':''}>~</label>
    <button class="btn sm ghost" type="button" data-droprow>×</button>
  </div>`;
}
function reqRow(t){
  return `<div class="rrow">
    <input class="r-t" type="text" placeholder="Requirement" value="${esc(t)}">
    <button class="btn sm ghost" type="button" data-rdrop>×</button>
  </div>`;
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
      state=data; save(); buildFilters(); render(); toast('Backup restored');
    }catch(e){ alert('That file could not be read as a tracker backup.'); }
  };
  r.readAsText(file);
}
function resetSeed(){
  if(confirm('Reset to the original 20 opportunities? Your current items and ticks will be replaced.')){
    state={v:2, items:seedItems()}; save(); buildFilters(); render(); toast('Reset');
  }
}

/* ---------- toast ---------- */
let toastT;
function toast(msg){
  let el=document.querySelector('.toast');
  if(!el){ el=document.createElement('div'); el.className='toast'; document.body.appendChild(el); }
  el.textContent=msg; el.classList.add('show');
  clearTimeout(toastT); toastT=setTimeout(()=>el.classList.remove('show'),1600);
}

/* ---------- boot ---------- */
state=load();
buildFilters();
render();

document.getElementById('sort').addEventListener('change', e=>{ sortMode=e.target.value; render(); });
document.getElementById('search').addEventListener('input', e=>{ query=e.target.value; render(); });
document.getElementById('addBtn').addEventListener('click', ()=>openForm(null));
document.getElementById('exportBtn').addEventListener('click', exportData);
document.getElementById('resetBtn').addEventListener('click', resetSeed);
document.getElementById('importInput').addEventListener('change', e=>{ if(e.target.files[0]) importData(e.target.files[0]); e.target.value=''; });

/* register service worker for offline + install */
if('serviceWorker' in navigator){
  window.addEventListener('load', ()=>{ navigator.serviceWorker.register('./sw.js').catch(()=>{}); });
}
