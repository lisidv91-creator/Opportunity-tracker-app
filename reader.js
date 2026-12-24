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
  run('(?<![\\d-])(\\d{1,2})[\\/.-](\\d{1,2})[\\/.-](\\d{4})',m=>toISO(+m[3],+m[2],+m[1])||toISO(+m[3],+m[1],+m[2]));
  run('(\\d{1,2})(?:st|nd|rd|th|\\.)?\\s*(?:de\\s+|of\\s+)?'+W+',?\\s*(?:de\\s+|del\\s+)?(\\d{4})?',m=>{ const mo=MONTHS[m[2].toLowerCase()]; return mo?toISO(year(m[3],mo,+m[1]),mo,+m[1]):''; });
  run(W+'\\s+(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?,?\\s*(\\d{4})?',m=>{ const mo=MONTHS[m[1].toLowerCase()]; return mo?toISO(year(m[3],mo,+m[2]),mo,+m[2]):''; });
  found.sort((a,b)=>a[0]-b[0]);
  return found.length?found[0][1]:'';
}
function extractDeadline(text){
  const kw=/(application deadline|deadline|closing date|closes?:|closing on|applications?\s+(?:close|must be (?:received|submitted))|apply (?:by|before|no later than)|no later than|last date|closes on|open until|sluitingsdatum|solliciteer (?:voor|uiterlijk)|reageer (?:voor|uiterlijk|t\/m)|solliciteer\b[^.!?\n]{0,60}?\b(?:op|t\/m|tot(?: en met)?)\b(?=\s*\d)|uiterlijk|date limite|scadenz\w*|entro il|fecha l[ií]mite|fecha de cierre|plazo|hasta el|bewerbungsschluss|bewerbungsfrist|bis zum)/ig;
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
const SITES=/^(linkedin(?: jobs)?|indeed(\.\w+)*|glassdoor|academictransfer|euraxess|jobbnorge(\.no)?|phdfinder|findaphd(\.com)?|academic positions|jobs\.ac\.uk|magnet\.me|werkenbij\w*|vacancies|careers|jobs)$/i;

// "Role - Organisation | Site", "Role at Organisation", "Organisation hiring Role in Place"
function nameParts(raw){
  let s=(raw||'').replace(/\s+/g,' ').replace(/^\(\d+\+?\)\s*/,'').trim(), org='', role='';
  let m=s.match(/^(.+?) (?:is )?hiring (.+?)(?: in (.+?))?(?:\s*\|.*)?$/i);
  if(m) return {org:m[1],role:m[2]};
  m=s.match(/^(.+?)\s+(?:at|bij|en|bei|chez|presso)\s+(.+?)\s+[—–]\s+(.+?)\s*\|\s*LinkedIn\b.*$/i);
  if(m) return {org:m[2],role:m[1],place:m[3]};
  let parts=s.split(/\s+[|–—-]\s+|\s*\|\s*/).map(x=>x.trim()).filter(x=>x&&!SITES.test(x));
  if(parts.length>1){
    const r=parts.findIndex(p=>ROLE_WORDS.test(p)); role=parts[r<0?0:r];
    org=parts.find((p,i)=>i!==(r<0?0:r) && !placeOnly(p))||'';
  }else role=parts[0]||s;
  if(!org && (m=role.match(/^(.+?)\s+(?:at|@|bij)\s+(.+)$/i))){ role=m[1]; org=m[2]; }
  return {org,role};
}
function placeOnly(p){ const f=placeIn(p); return !!f && (p.split(/[\s,]+/).length<=3 || /^[^,]+,[^,]+,[^,]+$/.test(p)) && !/university|universit|school|institute|airport/i.test(p); }

// JobPosting data (schema.org) that many job pages publish for search engines
function readPosting(j){
  if(typeof j==='string'){ try{ j=JSON.parse(j); }catch(e){ return null; } }
  const list=[].concat(j&&j['@graph']?j['@graph']:j||[]), p=list.find(x=>x&&[].concat(x['@type']).includes('JobPosting'));
  if(!p) return null;
  const str=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim():'';
  const a=[].concat(p.jobLocation||[])[0], ad=(a&&a.address)||{}, country=str(ad.addressCountry&&ad.addressCountry.name||ad.addressCountry);
  let place=[str(ad.addressLocality), country].filter(Boolean).join(', ');
  if(/^[A-Z]{2}$/.test(country)){ try{ place=[str(ad.addressLocality), new Intl.DisplayNames(['en'],{type:'region'}).of(country)].filter(Boolean).join(', '); }catch(e){} }
  const d=(str(p.validThrough).match(/^\d{4}-\d{2}-\d{2}/)||[''])[0];
  return {role:str(p.title), org:str(p.hiringOrganization&&p.hiringOrganization.name||p.hiringOrganization), loc:place, dateISO:d};
}

// What the address itself says, for sites that let nobody read the page
const JUNK_HOST=/^(www\d*|careers?|jobs?|vacanc(?:y|ies)|vacatures?|werkenbij|recruit(?:ing|ment)?|apply|en|nl|de|es|boards|hire|join|work|my)$/i;
const TLD={nl:'Netherlands',be:'Belgium',de:'Germany',es:'Spain',fr:'France',it:'Italy',pt:'Portugal',dk:'Denmark',no:'Norway',se:'Sweden',fi:'Finland',ie:'Ireland',at:'Austria',ch:'Switzerland',lu:'Luxembourg',pl:'Poland',cz:'Czechia',hu:'Hungary'};
function fromUrl(url){
  let u; try{ u=new URL(url); }catch(e){ return {}; }
  const host=u.hostname.toLowerCase().split('.'), segs=u.pathname.split('/').map(x=>{ try{ return decodeURIComponent(x); }catch(e){ return x; } }).filter(Boolean);
  const nice=t=>t.replace(/[-_+]+/g,' ').replace(/\s+/g,' ').trim().split(' ').map(w=>/^(of|and|in|for|the|at|de|van|en|y|la|el|del|m|f|d)$/i.test(w)?w.toLowerCase():/^(phd|it|hr|klm|tui|eu|uk|ai|ux|ui|rsm|cbs|sas|dhl|ups)$/i.test(w)?(/^phd$/i.test(w)?'PhD':w.toUpperCase()):w[0].toUpperCase()+w.slice(1)).join(' ').replace(/^./,c=>c.toUpperCase());
  let org='', board=/(^|\.)(lnkd|bit|t|goo|linkedin|indeed|glassdoor|academictransfer|euraxess|jobbnorge|magnet|findaphd|phdfinder|monster|stepstone|infojobs|nationalevacaturebank|jobbird|jobs|europa)\./.test(u.hostname+'.');
  if(/(greenhouse\.io|lever\.co|smartrecruiters\.com|workable\.com|ashbyhq\.com)$/.test(u.hostname)) org=nice(segs[0]||'');
  else if(!board){ const base=host.slice(0,-1).filter(h=>!JUNK_HOST.test(h)&&!/^(co|com|ac|org|wd\d+|myworkdayjobs|recruitee|homerun|teamtailor|personio|workday)$/.test(h)); org=base.length?nice(base[0].replace(/(.{3,})group$/,'$1')):''; }
  if(org.length<=4 && !/ /.test(org)) org=org.toUpperCase();
  const slug=segs.map(x=>x.replace(/\.(html?|php|aspx)$/i,'').replace(/[-_]?(?:JR|REQ|R|ID)?[-_]?\d{4,}$/i,'')).filter(x=>/[a-z]{3}.*[-_+ ].*[a-z]/i.test(x)&&!/^[a-f0-9-]{20,}$/i.test(x));
  let role=slug.filter(x=>ROLE_WORDS.test(x.replace(/[-_+]/g,' '))).pop()||slug.sort((a,b)=>b.length-a.length)[0]||'';
  const li=/linkedin\./.test(u.hostname)&&role.match(/^(.+)-at-(.+)$/); if(li){ role=li[1]; org=nice(li[2]); }
  role=role?nice(role):'';
  if(org && role.toLowerCase().startsWith(org.toLowerCase()+' ')) role=nice(role.slice(org.length+1));
  const country=TLD[host[host.length-1]]||'', p=placeIn(role.replace(/-/g,' '));
  return {org, role, name:org&&role?org+' — '+role:(org||role), loc:p?(p.city?p.city+', ':'')+p.country:country, type:guessType(role,'',p?p.country:country), url};
}

function readAdvert(input, url){
  let title='', about='', site='', text=input, link=url||'', post=null;
  if(/<(html|head|body|meta|title|div|p)\b/i.test(input)){
    const doc=new DOMParser().parseFromString(input,'text/html');
    const meta=n=>{ const e=doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`); return e?(e.getAttribute('content')||'').trim():''; };
    title=meta('og:title')||(doc.title||'').trim(); about=meta('description')||meta('og:description'); site=meta('og:site_name');
    const can=doc.querySelector('link[rel=canonical]'); link=link||meta('og:url')||(can?can.getAttribute('href'):'')||'';
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(e=>{ post=post||readPosting(e.textContent); });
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
  let {org,role,place}=nameParts(title);
  if(!org) org=labelled(/^(?:company|employer|organi[sz]ation|university|institution|bedrijf|empresa|arbeitgeber)\s*(?::\s*(.*))?$/i);
  if(!org && site && !SITES.test(site)) org=site;
  if(!org && fromLine>=0){ // the employer usually sits right under or above the title
    const near=[lines[fromLine+1],lines[fromLine-1]].find(l=>l&&l.length<=60&&!NOISE.test(l)&&!/[.:!?]$|\d{2,}|https?:/.test(l)&&!placeOnly(l.split(/[·•(]/)[0])&&l.split(' ').length<=7);
    if(near) org=near.split(/\s*[·•]\s*/)[0];
  }
  if(!org) org=orgInText(lines.join('\n').slice(0,2500));
  if(/^(?:the )?(?:department|faculty|school|section|institute) of\b/i.test(org)) org=orgInText(lines.join('\n').slice(0,2500))||org;
  if(org && role && org.toLowerCase()===role.toLowerCase()) org='';
  const flat=lines.join('\n'), dl=extractDeadline(flat);
  const stated=labelled(/^(?:location|place of work|where|locatie|standplaats|ubicaci[oó]n|lugar|standort|arbeitsort)\s*(?::\s*(.*))?$/i);
  const p=(place&&placeIn(place))||(stated&&placeIn(stated))||placeIn(title+' '+org)||placeIn(flat.slice(0,3000));
  const out={ org, role, url:link, about:about.slice(0,400), loc:place&&p?[...new Set([place.split(',')[0].trim(),p.country])].join(', '):p?(p.city?p.city+', ':'')+p.country:(stated||''), type:guessType(title,flat,p&&p.country), dateISO:dl?dl.iso:'', snippet:dl?dl.snippet:'' };
  return withPosting(out, post);
}
function withPosting(r, post){
  if(post){
    r.role=post.role||r.role; r.org=post.org||r.org; r.loc=post.loc||r.loc;
    if(post.loc && /^job/.test(r.type)) r.type=/Netherlands|Nederland/i.test(post.loc)?'job-nl':'job-eu';
    if(!r.dateISO && post.dateISO){ r.dateISO=post.dateISO; r.snippet='closing date published by the site'; }
  }
  r.name=r.org&&r.role?r.org+' — '+r.role:(r.org||r.role);
  return r;
}

/* A browser cannot open another site's page directly, so a public reader does it. It receives only the link.
   Always gives back a draft. If the site cannot be read, the draft comes from the address and `note` says why. */
function cleanLink(url){
  let u; try{ u=new URL(url); }catch(e){ return url; }
  if(/(^|\.)linkedin\.com$/.test(u.hostname)){
    const id=u.searchParams.get('currentJobId')||(u.pathname.match(/\/jobs\/view\/(?:.*?-)?(\d{6,})\/?$/)||[])[1];
    if(id) return 'https://www.linkedin.com/jobs/view/'+id+'/';
  }
  [...u.searchParams.keys()].forEach(k=>{ if(/^(utm_\w+|trk|trackingId|refId|fbclid|gclid|mc_\w+)$/i.test(k)) u.searchParams.delete(k); });
  return u.href;
}
async function readLink(url){
  const base=fromUrl(url), ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),30000);
  const get=async(h,again)=>{
    const r=await fetch('https://r.jina.ai/'+url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer',headers:h}).catch(e=>{ if(again||ctl.signal.aborted) throw e; return null; });
    if(r&&r.ok) return r.text();
    if(!again && (!r || r.status===429 || r.status>=500)){ await new Promise(k=>setTimeout(k,2500)); return get(h,true); }   // busy: try once more
    throw new Error('HTTP '+(r?r.status:0));
  };
  const cant='This site did not let the app read it.';
  const fail=(note,again)=>({...base, note, again:again!==false});
  const read=async h=>{   // the site itself may be busy for a moment: wait and ask once more
    let t=await get(h||{});
    if(/^Warning: Target URL returned error (?:429|5\d\d)/m.test(t)){ await new Promise(k=>setTimeout(k,3000)); t=await get({...h,'X-No-Cache':'true'}).catch(()=>t); }
    return t;
  };
  try{
    let t=await read();
    const code=(t.match(/^Warning: Target URL returned error (\d+)/m)||[])[1];
    if(code==='404'||code==='410') return fail('The site says this page no longer exists. The vacancy may have closed.',false);
    if(code || t.length<200 || /^Title:\s*(just a moment|attention required|access (?:denied|restricted)|sign (?:in|up)|log ?in|linkedin(?: login.*)?$|security check|are you a robot|vérification)/im.test(t)) return fail(cant);
    const fin=(t.match(/^Final URL:\s*(\S+)/m)||[])[1];
    if(fin){
      if(/linkedin\.com\/jobs\/view\//.test(fin)) url=cleanLink(fin);
      else{ try{ if(new URL(fin).pathname.length<new URL(url).pathname.length*0.6) return fail('The link now leads to a general page. The vacancy may have closed.',false); }catch(e){} }
    }
    if(/linkedin\./.test(url)) t=t.split(/^## (?:Similar jobs|People also viewed)\s*$/m)[0];   // other vacancies are listed below this one
    const r=readAdvert(t,url);
    if(!r.dateISO && !/linkedin\./.test(url)){   // a plainer copy keeps the fact tables, where deadlines usually are
      const b=await read({'X-Return-Format':'text'}).catch(()=>'');
      const d=extractDeadline(b.split(/\n+/).map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n'));
      if(d){ r.dateISO=d.iso; r.snippet=d.snippet; }
    }
    r.org=r.org||base.org||''; r.role=r.role||base.role||''; r.loc=r.loc||base.loc||'';
    if(/no longer accepting applications|this job has expired|vacature is (?:gesloten|verlopen)/i.test(t)) r.closed=true;
    return withPosting(r,null);
  }catch(e){
    return fail(navigator.onLine===false?'You are offline.':ctl.signal.aborted?'The page took too long to answer.':'The link reader is busy right now.');
  }finally{ clearTimeout(timer); }
}

// A link on its own, or with the short message that apps add when sharing
function linkIn(t){
  const v=(t||'').trim(), m=v.match(/https?:\/\/[^\s<>"]+/i);
  return m && v.length-m[0].length<260 ? m[0].replace(/[).,;]+$/,'') : '';
}
// "Check out this job at KLM: Pricing Analyst https://…"
function sharedName(t, r){
  if(r.org && r.role) return r;
  const v=t.replace(/https?:\/\/\S+/g,' ').replace(/\s+/g,' ').trim();
  const m=v.match(/\b(?:job|role|position|vacancy|empleo|oferta|puesto|vacante|vacature|baan|stelle|job-?anzeige)\b[^:]{0,20}?\b(?:at|en|de|bij|bei)\s+([^:]{2,60}):\s*(.{3,120})$/i);
  if(m){ r.org=r.org||m[1].trim().replace(/^(?:empleo|trabajo|job|work)\s+(?:en|at)\s+/i,''); r.role=r.role||m[2].trim(); }
  else if(v.length>=5 && v.length<=140 && !r.role){ const n=nameParts(v); r.role=n.role; r.org=r.org||n.org; }
  if(r.role && r.type==='job-nl'){ const p=placeIn(r.role); r.type=guessType(r.role,'',p&&p.country); }
  return withPosting(r,null);
}

/* The "Save to Tracker" bookmark: reads the page she is looking at, in her own browser, and opens the app with it.
   The text travels after the # in the address, which is never sent to a server. */
function bookmarkCode(app){
  const f=function(APP){
    var d=document, q=function(s){return d.querySelector(s)}, sel=String(getSelection()), u=location.href, j='';
    var m=u.match(/linkedin\.com\/jobs.*[?&]currentJobId=(\d+)/); if(m) u='https://www.linkedin.com/jobs/view/'+m[1]+'/';
    d.querySelectorAll('script[type="application/ld+json"]').forEach(function(e){ if(!j && /JobPosting/.test(e.textContent)) j=e.textContent.slice(0,40000); });
    var box=q('.jobs-search__job-details')||q('.jobs-details')||q('#jobsearch-ViewjobPaneWrapper')||q('main')||d.body;
    var h=box.querySelector('h1')||q('h1');
    open(APP+'#add='+encodeURIComponent(JSON.stringify({u:u.split('#')[0],t:d.title,h:h?h.innerText:'',x:(sel.length>200?sel:box.innerText).slice(0,15000),j:j})),'_blank');
  };
  return 'javascript:'+encodeURIComponent('('+f.toString().replace(/\n\s*/g,' ')+')('+JSON.stringify(app)+')');
}
function readBookmark(hash){
  let p; try{ p=JSON.parse(decodeURIComponent(hash.replace(/^#add=/,''))); }catch(e){ return null; }
  const s=v=>typeof v==='string'?v:'', url=/^https?:/.test(s(p.u))?p.u:'', base=fromUrl(url);
  const r=readAdvert(s(p.t).replace(/^\(\d+\+?\)\s*/,'')+'\n'+s(p.x), url), h=s(p.h).replace(/\s+/g,' ').trim();
  const n=nameParts(s(p.t)); if(n.org) r.org=n.org; if(h && h.length<140 && !NOISE.test(h)){ const hp=nameParts(h); r.role=hp.role; if(hp.org) r.org=hp.org; }
  r.org=r.org||base.org||''; r.loc=r.loc||base.loc||''; r.about='';
  return withPosting(r, readPosting(s(p.j).slice(0,50000)));
}
