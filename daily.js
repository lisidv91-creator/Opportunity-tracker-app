/* Daily plan: a short routine, the next concrete step, and a week that forgives a missed day. */
const DAY_NAMES=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DAILY_DEFAULT=()=>({ goal:5, skip:0, log:{}, tasks:[
  {id:'step', t:'Move your next application forward', min:25, days:[1,2,3,4,5,6]},
  {id:'find', t:'Find one new opportunity and add it', min:10, days:[1,2,3,4,5]},
  {id:'reach', t:'Write to one person: a supervisor, a contact or a reply you owe', min:10, days:[1,2,3,4,5]},
  {id:'review', t:'Plan the week: check your dates and choose three steps', min:20, days:[7]}
]});
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dow=d=>(d.getDay()+6)%7+1;                       // Monday = 1
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
function daily(){
  const ok=state.daily&&Array.isArray(state.daily.tasks)&&state.daily.log&&typeof state.daily.log==='object';
  if(!ok) state.daily=DAILY_DEFAULT();
  return state.daily;
}
function doneOn(d){ return daily().log[dkey(d)]||[]; }
function markDaily(id,on){
  const D=daily(), k=dkey(today0()), set=new Set(D.log[k]||[]);
  if(on===undefined) on=!set.has(id);
  on?set.add(id):set.delete(id);
  if(set.size) D.log[k]=[...set]; else delete D.log[k];
  const old=dkey(addDays(today0(),-400)); for(const x in D.log) if(x<old) delete D.log[x];
}

/* The next thing to prepare: unticked items of the focus application that closes soonest. */
function nextSteps(){
  const T=today0(), open=o=>!['Applied','Interview','Offer','Rejected'].includes(o.status)&&!isClosed(o)&&o.reqs.some(r=>!r.done);
  const due=o=>{ const d=(o.dates||[]).filter(x=>/deadline|closes/i.test(x.k)).map(x=>parseD(x.d)).filter(d=>d&&d>=T).sort((a,b)=>a-b)[0]; return d?+d:Infinity; };
  const pool=state.items.filter(o=>open(o)&&o.focus), list=pool.length?pool:state.items.filter(open);
  // things she either has or has not (a degree, a passport) are not steps for today
  const fact=t=>/^(MSc|Master['’]s|Bachelor['’]s|HBO|No GMAT|Right to work|Fluent|Passport|Valid ID|Recent-graduate)\b|^English( \(.*\))?$/i.test(t);
  const all=list.sort((a,b)=>due(a)-due(b)).flatMap(o=>o.reqs.map((r,i)=>({o,r,i})).filter(x=>!x.r.done)), real=all.filter(x=>!fact(x.r.t));
  return real.length?real:all;
}
function weekHtml(){
  const T=today0(), mon=addDays(T,1-dow(T)); let n=0;
  const cells=DAY_NAMES.map((name,i)=>{
    const d=addDays(mon,i), done=doneOn(d).length>0, cls=done?'done':+d===+T?'now':d<T?'past':'next'; if(done) n++;
    return `<li class="${cls}"><span>${name}</span><b>${done?ICO.tick:d.getDate()}</b><span class="sr">${done?'done':cls==='past'?'rest':''}</span></li>`;
  }).join('');
  return {cells,n};
}
function weeksInRow(){   // full weeks that reached the goal, counting back from last week
  const T=today0(), g=daily().goal; let mon=addDays(T,1-dow(T)), w=weekHtml().n>=g?1:0;
  for(let k=0;k<60;k++){ mon=addDays(mon,-7); let n=0; for(let i=0;i<7;i++) if(doneOn(addDays(mon,i)).length) n++; if(n<g) break; w++; }
  return w;
}
function dailyHtml(){
  const D=daily(), T=today0(), done=new Set(doneOn(T)), tasks=D.tasks.filter(t=>t.days.includes(dow(T))), w=weekHtml(), left=tasks.filter(t=>!done.has(t.id));
  const steps=nextSteps(), st=steps.length?steps[(D.skip||0)%steps.length]:null, weeks=weeksInRow();
  const mins=left.reduce((s,t)=>s+(+t.min||0),0);
  const says = w.n>=D.goal ? `Goal reached: ${w.n} ${w.n===1?'day':'days'} this week${weeks>1?`, ${weeks} weeks in a row`:''}.`
    : done.size ? `Today counts. ${w.n} of ${D.goal} days this week.` : `${w.n} of ${D.goal} days this week. One task is enough for today to count.`;
  return `<section class="daily">
    <div class="sechead"><h2>Today</h2><button class="link" data-plan type="button">Change plan</button></div>
    <div class="sheet">
      ${tasks.length?`<ul class="checks">${tasks.map(t=>`<li class="${done.has(t.id)?'done':''}"><label><input type="checkbox" data-daily="${esc(t.id)}" ${done.has(t.id)?'checked':''}><span>${esc(t.t)}${t.min?` <em>${+t.min} min</em>`:''}</span></label></li>
        ${t.id==='step'&&st&&!done.has('step')?`<li class="step"><button data-open="${esc(st.o.id)}" type="button"><strong>${esc(st.r.t)}</strong><span>${esc(headline(st.o))}</span></button>${steps.length>1?'<button class="link" data-skip type="button">Another</button>':''}</li>`:''}`).join('')}</ul>`
        :'<p class="hint rest">Nothing planned today. Rest is part of the plan.</p>'}
      <ol class="week">${w.cells}</ol>
      <p class="says">${says}${left.length&&done.size===0&&mins?` About ${mins} minutes in all.`:''}</p>
    </div>
  </section>`;
}
function openPlan(){
  const D=daily(); let tasks=D.tasks.map(t=>({...t,days:[...t.days]}));
  const ov=sheet('Your daily plan',`
    <p class="hint lead">Short and easy to start works best. Three small tasks a day are plenty.</p>
    <div id="p-tasks"></div>
    <button class="btn small" id="p-add" type="button">Add a task</button>
    <div class="field goal"><label for="p-goal">Days a week you want to do it</label><select id="p-goal">${[1,2,3,4,5,6,7].map(n=>`<option ${n===D.goal?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="modalactions sticky"><button class="btn primary" id="p-save" type="button">Save plan</button><button class="btn plain" id="p-cancel" type="button">Cancel</button></div>`);
  const box=ov.querySelector('#p-tasks');
  const read=()=>box.querySelectorAll('.ptask').forEach((el,i)=>{ tasks[i].t=el.querySelector('.p-t').value.trim(); tasks[i].min=Math.max(0,Math.min(240,parseInt(el.querySelector('.p-m').value,10)||0)); tasks[i].days=[...el.querySelectorAll('.p-d:checked')].map(c=>+c.value); });
  const draw=()=>{ box.innerHTML=tasks.map((t,i)=>`<fieldset class="ptask"><legend class="sr">Task ${i+1}</legend>
      <div class="rrow"><input class="p-t" type="text" value="${esc(t.t)}" aria-label="Task" placeholder="What will you do?"><button class="x" data-pdel="${i}" type="button" aria-label="Remove task">${ICO.x}</button></div>
      <div class="pdays">${DAY_NAMES.map((n,d)=>`<label><input class="p-d sr" type="checkbox" value="${d+1}" ${t.days.includes(d+1)?'checked':''}><span>${n}</span></label>`).join('')}</div>
      <label class="pmin"><input class="p-m" type="text" inputmode="numeric" value="${+t.min||0}" aria-label="Minutes"> minutes</label></fieldset>`).join(''); };
  draw();
  ov.addEventListener('click',e=>{ const b=e.target.closest('[data-pdel]'); if(b){ read(); tasks.splice(+b.dataset.pdel,1); draw(); } });
  ov.querySelector('#p-add').onclick=()=>{ read(); tasks.push({id:uid(),t:'',min:10,days:[1,2,3,4,5]}); draw(); box.lastElementChild.querySelector('.p-t').focus(); };
  ov.querySelector('#p-cancel').onclick=()=>ov.remove();
  ov.querySelector('#p-save').onclick=()=>{ read(); D.tasks=tasks.filter(t=>t.t&&t.days.length); D.goal=+ov.querySelector('#p-goal').value; commit(); ov.remove(); renderHome(); toast('Plan saved'); };
}
