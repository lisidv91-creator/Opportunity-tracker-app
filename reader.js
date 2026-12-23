/* Reads a job or scholarship advert (plain text, HTML, or a link) into draft fields.
   Best effort: the person always checks the result before it is saved. */

const MONTHS=(function(){
  const m={}, add=(n,list)=>list.split(' ').forEach(w=>{ m[w]=n; });
  add(1,'jan january enero ene januari januar jänner janvier gennaio');
  add(2,'feb february febrero februari februar février fevrier febbraio');
  add(3,'mar march marzo maart märz mrz mars');
  add(4,'apr april abril abr avril aprile');
  add(5,'may mayo mei mai maggio');
  add(6,'jun june junio juni juin giugno');
  add(7,'jul july julio juli juillet luglio');
  add(8,'aug august agosto ago augustus août aout');
  add(9,'sep sept september septiembre setiembre septembre settembre');
  add(10,'oct october octubre okt oktober octobre ottobre');
  add(11,'nov november noviembre novembre');
  add(12,'dec december diciembre dic dez dezember décembre decembre dicembre');
  return m;
})();
function toISO(y,m,d){
  if(y<2024||y>2035||m<1||m>12||d<1||d>31) return '';
  const t=new Date(y,m-1,d); if(t.getMonth()!==m-1) return '';
  return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
}
// First date found in a short piece of text. A missing year means the next time that day comes round.
function firstDate(s){
  const W='([a-zà-ÿ]+)\\.?', found=[];
  const year=(y,mo,d)=>{ if(y) return +y; const n=new Date(), t=new Date(n.getFullYear(),n.getMonth(),n.getDate()); return new Date(t.getFullYear(),mo-1,d)<t?t.getFullYear()+1:t.getFullYear(); };
  const run=(re,fn)=>{ let m; const r=new RegExp(re,'gi'); while((m=r.exec(s))){ const iso=fn(m); if(iso){ found.push([m.index,iso]); break; } } };
  run('(\\d{4})-(\\d{1,2})-(\\d{1,2})',m=>toISO(+m[1],+m[2],+m[3]));
  run('(\\d{1,2})[\\/.](\\d{1,2})[\\/.](\\d{4})',m=>toISO(+m[3],+m[2],+m[1]));
  run('(\\d{1,2})(?:st|nd|rd|th|\\.)?\\s*(?:de\\s+|of\\s+)?'+W+',?\\s*(?:de\\s+|del\\s+)?(\\d{4})?',m=>{ const mo=MONTHS[m[2].toLowerCase()]; return mo?toISO(year(m[3],mo,+m[1]),mo,+m[1]):''; });
  run(W+'\\s+(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?,?\\s*(\\d{4})?',m=>{ const mo=MONTHS[m[1].toLowerCase()]; return mo?toISO(year(m[3],mo,+m[2]),mo,+m[2]):''; });
  found.sort((a,b)=>a[0]-b[0]);
  return found.length?found[0][1]:'';
}
function extractDeadline(text){
  const kw=/(application deadline|deadline|closing date|closes?:|closing on|applications?\s+(?:close|must be (?:received|submitted))|apply (?:by|before|no later than)|no later than|last date|closes on|open until|sluitingsdatum|solliciteer (?:voor|uiterlijk)|reageer voor|uiterlijk|date limite|scadenz\w*|entro il|fecha l[ií]mite|fecha de cierre|plazo|hasta el|bewerbungsschluss|bewerbungsfrist|bis zum)/ig;
  let m;
  while((m=kw.exec(text))){
    // stay inside the same sentence: a later sentence may hold another date (an info session, the start)
    const rest=text.slice(m.index+m[0].length, m.index+m[0].length+90).split(/[.!?]\s+(?=[A-ZÀ-Þ])/)[0].split('\n').slice(0,2).join('\n');
    const win=m[0]+rest, iso=firstDate(rest);
    if(iso) return {iso, snippet:win.slice(0,80).replace(/\s+/g,' ').trim()};
  }
  // "The application must be sent via the link below before 5 March 2027"
  const soft=/\b(?:appl(?:y|ications?|icants?)|submi(?:t|tted|ssions?)|solicitud(?:es)?|candidaturas?|sollicitatie|bewerbung(?:en)?)\b[^.!?]{0,120}?\b(?:before|by|until|till|antes del?|hasta|vóór|voor|tot|bis|spätestens)\b/ig;
  while((m=soft.exec(text))){
    const end=m.index+m[0].length, iso=firstDate(text.slice(end,end+32));
    if(iso) return {iso, snippet:text.slice(Math.max(m.index,end-60),end+22).replace(/\s+/g,' ').trim()};
  }
  return null;
}
// Employer named in the running text: "... at Copenhagen Business School invites applications"
function orgInText(t){
  const N="([A-ZÀ-Þ][\\w&'’.À-ÿ-]*(?: +(?:of|for|and|de|van|der|the|[A-ZÀ-Þ][\\w&'’.À-ÿ-]*)){0,6})";
  let m=t.match(new RegExp('\\bat (?:the )?'+N+'\\s+(?:invites|is (?:now )?(?:seeking|looking|recruiting|offering)|seeks|offers)\\b'))
     || t.match(new RegExp('\\b(?:The )?'+N+'\\s+(?:invites|is (?:now )?(?:seeking|looking|recruiting|hiring|offering)|seeks)\\b'))
     || t.match(/\b(University of (?:the )?[A-ZÀ-Þ][\wÀ-ÿ-]+(?: [A-ZÀ-Þ][\wÀ-ÿ-]+)?|(?:[A-ZÀ-Þ][\wÀ-ÿ-]+ ){1,3}(?:University|Business School|School of Management|Airlines|Airport))\b/);
  const v=m?m[1].replace(/^(?:The|At|In|Department of [A-Z]\w+ at)\s+/,'').trim():'';
  return v && v.length<=60 && !/^(We|You|This|Our|It|She|He|They|Department|Faculty)\b/.test(v) ? v : '';
}

const PLACES={Netherlands:'netherlands nederland amsterdam rotterdam schiphol eindhoven utrecht delft groningen maastricht leiden nijmegen tilburg|the hague|den haag',
  Belgium:'belgium belgië brussels antwerp leuven ghent',Germany:'germany deutschland berlin munich hamburg frankfurt cologne dresden stuttgart düsseldorf',
  Spain:'spain españa madrid barcelona valencia sevilla seville málaga malaga pamplona',France:'france paris toulouse lyon bordeaux',Italy:'italy italia rome milan pisa turin bologna florence trento venice',
  Portugal:'portugal lisbon porto lisboa',Denmark:'denmark copenhagen aarhus odense',Norway:'norway oslo stavanger bergen trondheim',Sweden:'sweden stockholm gothenburg lund uppsala malmö',
  Finland:'finland helsinki tampere',Ireland:'ireland dublin',Austria:'austria vienna wien graz salzburg',Switzerland:'switzerland zurich zürich geneva basel lausanne',
  Luxembourg:'luxembourg',Poland:'poland warsaw krakow gdansk',Czechia:'czechia prague',Hungary:'hungary budapest',Greece:'greece athens',Estonia:'estonia tallinn',Latvia:'latvia riga',Lithuania:'lithuania vilnius',
  Croatia:'croatia zagreb',Slovenia:'slovenia ljubljana',Malta:'malta',Cyprus:'cyprus nicosia',Iceland:'iceland reykjavik','United Kingdom':'london manchester edinburgh cambridge oxford|united kingdom'};
function placeIn(text){
  const t=' '+text.toLowerCase().replace(/[^a-zà-ÿ]+/g,' ')+' ';
  let best=null;
  for(const [country,list] of Object.entries(PLACES)){
    const [words,...phrases]=list.split('|'); let n=0, city='', first=1e9;
    for(const w of [...words.split(' '),...phrases]){
      const i=t.indexOf(' '+w+' '); if(i<0) continue;
      n+=t.split(' '+w+' ').length-1; first=Math.min(first,i);
      const country2=w===country.toLowerCase()||['nederland','belgië','deutschland','españa','italia'].includes(w);
      if(!country2 && !city) city=w.replace(/(^|\s)\S/g,c=>c.toUpperCase());
    }
    if(n && (!best||n>best.n||(n===best.n&&first<best.first))) best={country,city,n,first};
  }
  return best;
}
function guessType(title,text,country){
  const score=s=>({
    phd:(s.match(/\b(ph\.?d|doctoral|doctorate|doctorado|predoctoral|promovend\w*)\b/gi)||[]).length,
    master:(s.match(/\b(erasmus mundus|joint master|scholarships?|becas?|master['’]?s? (?:programme|program|degree in)|máster)\b/gi)||[]).length});
  const t=score(title), b=score(text.slice(0,4000));
  if(t.phd) return 'phd';
  if(t.master) return 'master';
  if(b.phd>=3 && b.phd>=b.master) return 'phd';
  if(b.master>=3) return 'master';
  return country&&country!=='Netherlands'?'job-eu':'job-nl';
}
const ROLE_WORDS=/\b(ph\.?d|doctoral|predoctoral|master|scholarships?|fellow(?:ship)?|trainee(?:ship)?|graduate|intern(?:ship)?|programme|analyst|manager|consultant|coordinator|engineer|developer|designer|officer|specialist|assistant|associate|advisor|adviser|planner|lead|agent|representative|supervisor|administrator|researcher|executive|director|beca|puesto|analista|coordinador\w*|gestor\w*|técnic\w*|medewerker|adviseur|stage)\b/i;
const NOISE=/^(skip to|home|menu|search|sign in|log ?in|join now|jobs?|careers?|apply( now)?|save|share|back|cookies?|accept|about( us)?|contact|english|nederlands|español|new|promoted|easy apply|see (more|who)|show (more|all))\b.{0,14}$/i;
const SITES=/^(linkedin|indeed(\.\w+)*|glassdoor|academictransfer|euraxess|jobbnorge(\.no)?|phdfinder|findaphd(\.com)?|academic positions|jobs\.ac\.uk|magnet\.me|werkenbij\w*|vacancies|careers|jobs)$/i;

// "Role - Organisation | Site", "Role at Organisation", "Organisation hiring Role in Place"
function nameParts(raw){
  let s=(raw||'').replace(/\s+/g,' ').trim(), org='', role='';
  let m=s.match(/^(.+?) (?:is )?hiring (.+?)(?: in (.+?))?(?:\s*\|.*)?$/i);
  if(m) return {org:m[1],role:m[2]};
  let parts=s.split(/\s+[|–—-]\s+|\s*\|\s*/).map(x=>x.trim()).filter(x=>x&&!SITES.test(x));
  if(parts.length>1){
    const r=parts.findIndex(p=>ROLE_WORDS.test(p)); role=parts[r<0?0:r];
    org=parts.find((p,i)=>i!==(r<0?0:r) && !placeOnly(p))||'';
  }else role=parts[0]||s;
  if(!org && (m=role.match(/^(.+?)\s+(?:at|@|bij)\s+(.+)$/i))){ role=m[1]; org=m[2]; }
  return {org,role};
}
function placeOnly(p){ const f=placeIn(p); return !!f && p.split(/[\s,]+/).length<=3 && !/university|universit|school|institute|airport/i.test(p); }

function readAdvert(input, url){
  let title='', about='', site='', text=input, link=url||'';
  if(/<(html|head|body|meta|title|div|p)\b/i.test(input)){
    const doc=new DOMParser().parseFromString(input,'text/html');
    const meta=n=>{ const e=doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`); return e?(e.getAttribute('content')||'').trim():''; };
    title=meta('og:title')||(doc.title||'').trim(); about=meta('description')||meta('og:description'); site=meta('og:site_name');
    const can=doc.querySelector('link[rel=canonical]'); link=link||meta('og:url')||(can?can.getAttribute('href'):'')||'';
    doc.querySelectorAll('script,style,noscript').forEach(e=>e.remove());
    doc.querySelectorAll('br,p,div,li,h1,h2,h3,h4,tr,dt,dd').forEach(e=>e.append('\n'));
    text=doc.body?doc.body.textContent:'';
  }else{
    const jt=input.match(/^Title:\s*(.+)$/m), ju=input.match(/^URL Source:\s*(\S+)/m);
    if(jt && ju){ title=jt[1].trim(); text=input.split(/^Markdown Content:\s*$/m)[1]||input; text=text.replace(/!\[[^\]]*\]\([^)]*\)/g,' ').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/^[#>*\s-]+/gm,'').replace(/\*\*|__/g,''); }
    else link=link||(input.match(/https?:\/\/[^\s)>\]]+/)||[''])[0];
  }
  const lines=text.split(/\n+/).map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean);
  const labelled=re=>{ for(let i=0;i<Math.min(lines.length,150);i++){ const m=lines[i].match(re); if(m){ const v=(m[1]||'').trim()||lines[i+1]||''; if(v&&v.length<90) return v; } } return ''; };
  let fromLine=-1;
  if(!title){
    const good=l=>l.length>=5&&l.length<=140&&!NOISE.test(l)&&!/^https?:/i.test(l);
    const top=lines.slice(0,40);
    fromLine=top.findIndex(l=>good(l)&&ROLE_WORDS.test(l)&&!/[.!?]$/.test(l)); if(fromLine<0) fromLine=top.findIndex(good);
    title=fromLine>=0?lines[fromLine]:'';
  }
  let {org,role}=nameParts(title);
  if(!org) org=labelled(/^(?:company|employer|organi[sz]ation|university|institution|bedrijf|empresa|arbeitgeber)\s*(?::\s*(.*))?$/i);
  if(!org && site && !SITES.test(site)) org=site;
  if(!org && fromLine>=0){ // the employer usually sits right under or above the title
    const near=[lines[fromLine+1],lines[fromLine-1]].find(l=>l&&l.length<=60&&!NOISE.test(l)&&!/[.:!?]$|\d{2,}|https?:/.test(l)&&!placeOnly(l.split(/[·•(]/)[0])&&l.split(' ').length<=7);
    if(near) org=near.split(/\s*[·•]\s*/)[0];
  }
  if(!org) org=orgInText(lines.join('\n').slice(0,2500));
  if(org && role && org.toLowerCase()===role.toLowerCase()) org='';
  const flat=lines.join('\n'), dl=extractDeadline(flat);
  const stated=labelled(/^(?:location|place of work|where|locatie|standplaats|ubicaci[oó]n|lugar|standort|arbeitsort)\s*(?::\s*(.*))?$/i);
  const p=(stated&&placeIn(stated))||placeIn(title+' '+org)||placeIn(flat.slice(0,3000));
  return { name:org&&role?org+' — '+role:(org||role), url:link, about:about.slice(0,400),
    loc:p?(p.city?p.city+', ':'')+p.country:(stated||''), type:guessType(title,flat,p&&p.country), dateISO:dl?dl.iso:'', snippet:dl?dl.snippet:'' };
}

/* A browser cannot open another site's page directly, so a public reader does it. It receives only the link. */
async function fetchAdvert(url){
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),25000);
  try{
    const r=await fetch('https://r.jina.ai/'+url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok) throw new Error('HTTP '+r.status);
    const t=await r.text();
    if(t.length<200 || /Warning: Target URL returned error (4|5)\d\d/i.test(t) || /^Title:\s*(just a moment|attention required|access denied|sign (in|up)|log ?in)/im.test(t)) throw new Error('blocked');
    return t;
  }finally{ clearTimeout(timer); }
}
