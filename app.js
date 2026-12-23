/* Opportunity Tracker — offline, installable, optional cross-device sync. */

const STORE_KEY = 'opp-tracker-v2';       // plaintext store (no PIN)
const ENC_KEY   = 'opp-tracker-v2-enc';   // encrypted store (PIN set)
const SEC_KEY   = 'opp-tracker-sec';       // PIN metadata (salt, iterations)
const DAY = 86400000;
let cryptoKey = null;                      // AES key in memory while unlocked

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

/* ---- Seed: your 24 opportunities (used only the first time) ---- */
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
   reqs:['Confirm Cuba is on the eligible-countries list','Admission to an Italian master/PhD','Apply via Study in Italy portal','Documents per the call']},
  /* added Dec 2026 (since:2 = also delivered to devices that already have saved data) */
  {id:'cbslead',since:2,focus:true,name:'Copenhagen Business School — PhD in Leadership',type:'phd',loc:'Copenhagen, Denmark',rtw:'host',prio:'hi',url:'https://www.cbs.dk/en/about-cbs/job-and-career/vacant-positions/phd-scholarship-leadership',
   dates:[{k:'Deadline',d:'2027-02-15'},{k:'Starts',d:'2027-09-01'}],
   reqs:['Project description (5 pages)','Cover letter','Concise CV',"Bachelor's + master's diplomas and transcripts",'Grade conversion to the Danish scale','Top-40% proof, only if the grade thresholds are not met','Written work sample (your dissertation)','English evidence']},
  {id:'stavanger',since:2,focus:true,name:'University of Stavanger — PhD Innovation, Management & Marketing',type:'phd',loc:'Stavanger, Norway',rtw:'host',prio:'md',url:'https://www.jobbnorge.no/en/available-jobs/job/311742/phd-fellow-in-innovation-management-and-marketing',
   dates:[{k:'Deadline',d:'2027-01-31'},{k:'Starts',d:'2027-08'}],
   reqs:['Email them: is a 5-year bachelor + 1-year UK master accepted?','Project proposal on their template','State the subject area (innovation, management or marketing)','Grade conversion to the Norwegian scale','English test, unless exempt','CV, diplomas and transcripts']},
  {id:'oslo',since:2,name:'University of Oslo — PhD Media and Communication',type:'phd',loc:'Oslo, Norway',rtw:'host',prio:'md',url:'https://www.jobbnorge.no/en/available-jobs/job/310425/doctoral-research-fellowships-in-media-and-communication',
   dates:[{k:'Deadline',d:'2027-01-22'}],
   reqs:['FIRST: ask if your one-year master is accepted','Research proposal, 3–5 pages on the Faculty template','Application letter + CV','Diplomas, transcripts and official grading-scale explanation','2–3 referees','English evidence, if applicable']},
  {id:'cbsmkt',since:2,name:'Copenhagen Business School — PhD in Marketing',type:'phd',loc:'Copenhagen, Denmark',rtw:'host',prio:'md',url:'https://www.cbs.dk/en/about-cbs/job-and-career/vacant-positions/phd-scholarship-field-marketing-department-marketing',
   dates:[{k:'Deadline',d:'2027-02-15'},{k:'Starts',d:'2027-09-01'}],
   reqs:['Project description (max 2,000 words) + 100-word abstract','Cover letter (max 250 words)','Cooperation document (max 150 words)','CV (max 2 pages)','Diplomas and transcripts','Weighted GPA calculation','Written work sample (your dissertation)','2 recommendation letters or referees','English evidence']},
  {id:'nlsponsor',since:2,focus:true,name:'Netherlands — job with an IND-recognised sponsor (active search)',type:'job-nl',loc:'Netherlands',rtw:'ok',prio:'hi',url:'https://ind.nl/en/news/fees-and-required-amounts-for-2027-known',
   dates:[{k:'Search in progress — no verified vacancy yet',d:null}],
   reqs:['Shortlist employers that are IND-recognised sponsors','Check the salary meets the reduced criterion','Tailored CV per role','Ask about sponsorship before the first interview']}
];

/* ---------- storage ---------- */
function uid(){ return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

/* Extra detail for the seeded opportunities — only facts established in research, nothing invented. */
const SEED_DETAILS={
  transavia:{about:'Commercial / data / pricing analyst roles at Transavia (Schiphol), posted individually on the Recruitee portal — roles rotate, so set a job alert.',
    eligibility:['HBO/WO degree','SQL and Power BI (or similar BI tooling) are hard must-haves','Fluent English (Dutch a plus)','Right to work in NL (your Zoekjaar covers it) — confirm no sponsorship needed'],
    tips:['Build a small shareable dashboard (SQL + Power BI) — that’s the main gap','Lead with revenue/pricing analysis examples','Frame your ECASA KPI work in analyst language','Expect ~2 interviews plus aviation security screening']},
  klmba:{about:'KLM posts many Business Analyst roles (Commercial, Finance/EPM, IT) on careers.klm.com, each with its own ID and closing date — separate from the Management Traineeship.',
    eligibility:['Target “Business Analyst / Commercial” titles (IT BA roles skew to JIRA/Confluence/SQL)','English required, Dutch a plus','Direct roles: right to work in NL — confirm no sponsorship needed'],
    tips:['Avoid the Management Traineeship — it needs C2 English and the right to work in NL indefinitely, which your time-limited Zoekjaar likely doesn’t meet','Translate ECASA process/KPI work into BA language (requirements, stakeholders)','Expect 2 interviews plus a security check']},
  to70:{about:'Aviation consultancy in The Hague (Homerun portal); core work is environmental modelling (noise & emissions).',
    eligibility:['English-only roles tend to be environmental/senior','Junior/graduate roles usually require Dutch + English','Right to work in NL'],
    tips:['Your realistic route is their “NL open application” — pitch the sustainability / greenwashing–consumer-trust angle from your dissertation','Dutch is a barrier for junior roles, so lead with the consulting/sustainability fit']},
  skynrg:{about:'Amsterdam SAF company; “Commercial Analyst, Deal Team” is finance/deal-oriented. Strongest thematic fit for your dissertation.',
    eligibility:['Master’s plus comfort with financial modelling (and PowerPoint) — not SQL/Power BI','English is the working language','Right to work in NL'],
    tips:['Low vacancy volume — apply fast when a fit appears','Lead with the SAF/sustainability mission and your greenwashing / consumer-trust research']},
  smbc:{about:'Graduate programme at an aircraft lessor in Dublin; 18-month fixed-term role at the Dublin HQ. Applications close 4 Jan 2027.',
    eligibility:['2:1 (or equivalent) in any discipline; degree completed recently or by summer 2027','NO visa sponsorship — you must already hold the legal right to work in Ireland (your Dutch permit does not cover Ireland)'],
    tips:['Resolve the Irish work-rights question first — email SMBC HR before investing time','The stage you failed is the numerical + verbal reasoning test — drill timed practice','Also prepare for an e-tray/inbox simulation and a group budget-allocation exercise','Use quantified “initiative beyond studies” examples (70+ staff, 99.73% KPI)']},
  spain:{about:'Pricing / revenue roles across the IAG group (British Airways, Vueling, IAG Cargo) in Madrid / Barcelona.',
    eligibility:['Usually needs work sponsorship for a non-EU national — confirm per employer','Pricing/revenue experience; CV in Spanish and English'],
    tips:['Your native Spanish is a real advantage here','Lead with revenue-management / pricing framing from your MSc']},
  rsm:{about:'Fully funded 4-year salaried PhD (CAO-NU) on business ethics, responsibility & sustainability — your closest topical fit. Deadline 15 Jan 2027 (ref 5985).',
    eligibility:['Master’s in business/management/economics/sociology/psychology or related','Qualitative/interview methods are explicitly welcomed','GMAT/GRE expected by ERIM (~85th pct) OR compensating “evidence of excellence” — the main hurdle','English: IELTS 7.5 unless BOTH bachelor and master were English-taught (your Cuban bachelor may not qualify — confirm)'],
    tips:['If you have no GMAT, lead on the “evidence of excellence” route (Chevening, Distinction dissertation)','Research statement ≤2 pages — make the greenwashing / consumer-trust question sharp','Name potential supervisors; prepare a Statement of Purpose + 2 references']},
  eui:{about:'EUI Florence PhD in Political & Social Sciences; residential, starts 1 Sep 2027. Best funding path for a Cuban national, but the weakest topical fit. Deadline 15 Jan 2027, 14:00 CET.',
    eligibility:['Master’s in a relevant discipline','No GMAT/GRE for the SPS department','English exemption is easy (your English-taught UK MSc qualifies)','Cuba is on EUI’s eligible-countries list — confirm Hannah Arendt applicability with applyRES@eui.eu'],
    tips:['Reframe greenwashing as political economy / governance of corporate sustainability','Research proposal ≤2,500 words; name 3 potential supervisors','Tick the Hannah Arendt fellowship (~€1,685/mo plus allowances)']},
  bocconi:{about:'Bocconi Milan PhD in Business Administration & Management; 9 places, ~€27,000/yr, starts 1 Sep 2027. Quant-heavy — the hardest fit. Closes 18 Jan 2027.',
    eligibility:['Prefers economics/statistics/engineering/STEM backgrounds (required for the TEF fellowship)','GMAT/GRE optional (max 15/100 pts); minimum 60/100 to be eligible','Statement of Purpose mandatory; up to 3 references optional'],
    tips:['Only pursue this if you want a quantitative programme — be honest about the fit','Put your effort into the CV/records (50 pts) and the Statement of Purpose (35 pts)','Check the English requirement on Bocconi’s “Preparing to Apply” page']},
  santanna:{about:'Funded 3-year PhD in Management (Sustainability stream), English-taught, starts 1 Oct. ~€19,740/yr plus ~€2,200 housing; 6 positions (1 reserved for a foreign qualification). 2027-28 call expected ~April, closing ~mid-May.',
    eligibility:['Master’s degree (foreign MSc recognised)','No GMAT and no English certificate (English tested orally at interview)','No nationality bar'],
    tips:['The research project is 40% of the score and the gatekeeper — build it around airline greenwashing & stakeholder trust','Include a concrete 3-year plan and propose empirical data collection','Use the stream’s vocabulary: governance of sustainable transitions, sustainability management','Optional reference letters help']},
  luiss:{about:'LUISS Rome PhD in Management; ~11 funded places including 1 reserved for international candidates. Themes include sustainability, consumer behaviour and corporate misconduct. Deadline ~13 Mar, starts Oct.',
    eligibility:['Master’s + transcript','Research proposal; no GMAT','Non-EU degree needs a CIMEA statement of comparability','English'],
    tips:['You likely qualify for the reserved international place (foreign degree, under 6 months in Italy)','Start the CIMEA statement early — it takes time','Frame the proposal around sustainability / consumer trust']},
  trento:{about:'Trento + Bolzano Joint PhD in Management; 8 funded places, ~€18,345/yr. Explicit sustainability/ESG strand. Deadline ~14 May, starts 1 Nov.',
    eligibility:['Master’s','Research proposal with a strict 2-page limit','A C1 English certificate can skip the interview language test'],
    tips:['Keep the proposal to 2 pages — they enforce it','Lead with the sustainability/ESG strand']},
  bologna:{about:'Bologna offers a PhD in Management (English, ~€1,350 net/mo, deadline ~30 Mar) and a Public Governance (GoMaP) PhD (English + Italian, two rounds).',
    eligibility:['Master’s','Research proposal','Confirm position counts and documents on the programme sub-site + bando PDF'],
    tips:['Pick the Management PhD (English-only) over the governance track, which needs Italian','The overview pages are thin — read the bando PDF for documents and themes']},
  genoa:{about:'Genoa CIELI — Logistics & Transport, now a curriculum inside the PhD in Marine Sciences & Technologies. Thematically your strongest transport fit.',
    eligibility:['WARNING: the latest cycle had only 2 places with NO scholarships (one reserved for a company employee) — not a realistic funded route unless the 2027-28 call restores a scholarship','Master’s (economics/management accepted)'],
    tips:['Confirm a scholarship (borsa) is actually attached before applying — as it stands it is unfunded','Only worth it if funding returns or you have another income route']},
  iuss:{about:'IUSS Pavia — National PhD in Sustainable Development & Climate Change; fully English, ~53 partner institutions. Your strongest funding bet: 36 scholarships, ~€19,021/yr. Summer deadline (~22 Aug).',
    eligibility:['Master’s; no nationality limit; no reference letters required','Degree documents accepted in Spanish (eases your paperwork)','Pick a curriculum: Technology & Territory (sustainable mobility) or Human Society (greenwashing / consumer trust)'],
    tips:['Best odds on funding — 36 scholarships','The summer deadline complements the spring management deadlines, so you can do both','Match your proposal to a named curriculum topic']},
  mfleet:{about:'Erasmus Mundus Joint Master in transport & sustainability (campuses: Pau, Navarra, Porto, Frankfurt, Zagreb). The only full, fully-funded 2-year master here. Applications open 6 Jan 2027 for a Sept 2027 start.',
    eligibility:['Bachelor’s + transcript; open to non-EU applicants','Must not have previously held an Erasmus Mundus (EMJM) scholarship — your UK MSc was not EMJM, so you are fine','English proof (UK degree in English)'],
    tips:['Apply as soon as the portal opens on 6 Jan','Standard EMJM scholarship ~€1,400/mo for 24 months plus tuition and travel (confirm M-FLEET’s own figures)','Use a Europass CV; the per-nationality balance may help a Cuban applicant']},
  carolina:{about:"Fundación Carolina partial master's scholarship in Spain; Cuban graduates are eligible on nationality grounds.",
    eligibility:['CAVEAT: the standard rules require residence in a member country (for Cubans, in Cuba) when applying — you live in the NL, so confirm with FC whether you still qualify','Nota Media Equivalente (NME) is a hard gate — no NME means automatic rejection','Apply online (choose up to 5 programmes); finalists are interviewed'],
    tips:['Confirm the residence rule with Fundación Carolina before investing effort','Request the NME from the Spanish Ministerio de Ciencia early','Tie the motivation essay to the SDGs','The call likely closes early March 2027']},
  maeci:{about:'Italian Government (MAECI) grant — 6 or 9 months (€900/mo plus tuition exemption) for a master’s, PhD or research stay. Cuba is on the eligible-countries list.',
    eligibility:['CAVEAT: 2026-27 age limits were master’s ≤28, PhD ≤30, research ≤40 — if you are over 28 the master’s line may be closed; the PhD/research lines suit you better anyway','Apply via the Study in Italy portal AND gain admission to the Italian programme','B2 English for English-taught courses (you are C1)'],
    tips:['Target the PhD/research line, not the master’s','Verify the 2027-28 age limits','Deadline expected late March 2027']},
  cbslead:{about:'Salaried 3-year PhD position in Denmark on leadership, ethics, organisation and technology. Fully funded.',
    fit:['Joins both halves of your profile: greenwashing research and leading a 70+ person unit','Responsible and ethical leadership and corporate activism are named topics','No particular research method is required'],
    eligibility:['Master’s in social sciences, including management','Thesis grade equivalent to a Danish 10','Weighted average of 8.2 (bachelor + master) or 9.5 (master alone), or proof of being in the top 40% of the class'],
    tips:['Get your grades converted before you invest in the proposal — this is the main hurdle','Confirm that a one-year UK master is accepted','Most of the material can be reused for the CBS Marketing PhD']},
  stavanger:{about:'Up to four salaried PhD positions in Norway, 3 or 4 years, around NOK 580,000 gross a year. Fully funded; you propose your own project.',
    fit:['Consumer trust fits marketing strategy; your ECASA work fits leadership and communication in organisations','You choose the topic, so the dissertation can lead'],
    eligibility:['Five-year master’s in business or another relevant social science, or equivalent','Thesis AND weighted master’s average each at B or better on the Norwegian scale','IELTS 6.5, TOEFL iBT 90 or similar, unless exempt'],
    tips:['Ask about the grade and degree equivalence first','The marketing area leans quantitative — frame yours as sustainability marketing strategy, or apply under management','Salary and requirements come from an aggregator; check the official advert']},
  oslo:{about:'Salaried 3-year PhD in Norway, NOK 550,800–596,000 gross a year. Fully funded.',
    fit:['Airline greenwashing works well as an environmental-communication project','Your language and translation background is relevant'],
    eligibility:['Normally five years of higher education with a master’s thesis of at least 30 ECTS','One-year master’s degrees are considered only in special cases'],
    tips:['Do not write the full proposal until they confirm you are eligible']},
  cbsmkt:{about:'Salaried 3-year PhD position in Denmark, about DKK 30,264–36,877 a month. Fully funded.',
    fit:['Your cross-market consumer survey is real marketing research','Brand and customer topics can carry the consumer-trust angle'],
    eligibility:['Master’s-level education (3+2 Bologna)','Thesis grade equivalent to a Danish 10','Weighted average of 8.2 (bachelor + master) or 9.5 (master alone), or top 40% of the class','GRE/GMAT recommended, not required'],
    tips:['The focus is customers, brands and growth more than sustainability — second choice after Leadership','Contact: iva.marktg@cbs.dk']},
  nlsponsor:{about:'The parallel route: a Dutch job that leads to a highly skilled migrant permit. From 1 January 2027 the reduced salary criterion is €3,241 gross a month, excluding holiday pay.',
    fit:['Operations, coordination and analyst roles in aviation or logistics','Roles that need Spanish and English'],
    eligibility:['The employer must be an IND-recognised sponsor','The reduced criterion applies when the permit is requested during the orientation year'],
    tips:['Skip roles that need a VGB security clearance','Add each real vacancy as its own card with “+ From link”']}
};

/* Focus list + fit notes for two opportunities that were already in the app. */
const SEED_PATCH={
  rsm:{focus:true,loc:['Rotterdam','Rotterdam, Netherlands'],prio:['md','hi'],
    fit:['Corporate misconduct, corporate communication and sustainability are named topics — the closest match to your greenwashing dissertation','You choose your own topic and supervisors','Weak point: very competitive, and it prefers business/economics backgrounds with research-method experience']},
  mfleet:{focus:true,loc:['Pau / Navarra / Porto','France, Spain, Portugal, Germany, Croatia'],prio:['md','hi'],
    fit:['Transport, logistics and sustainability: your airport operations plus your MSc','Weak point: a second master’s, and only worth accepting with the scholarship']}
};
const SEED_V=2;
/* Deliver newer seed content to saved data exactly once. Keeps edits, ticks and deletions. */
function migrateSeed(st){
  if(!st || !Array.isArray(st.items) || (st.seedV||1)>=SEED_V) return false;
  for(const o of st.items){
    const p=SEED_PATCH[o.id]; if(!p) continue;
    o.focus=true;
    if(!(o.fit&&o.fit.length)) o.fit=p.fit.slice();
    if(o.loc===p.loc[0]) o.loc=p.loc[1];
    if(o.prio===p.prio[0]) o.prio=p.prio[1];
  }
  const fresh=new Set(SEED.filter(x=>x.since===2).map(x=>x.id));
  const urls=new Set(st.items.map(x=>x.url).filter(Boolean));
  for(const it of seedItems()){
    if(fresh.has(it.id) && !st.items.some(x=>x.id===it.id) && !urls.has(it.url)) st.items.push(it);
  }
  st.seedV=SEED_V;
  return true;
}

function seedItems(){
  return SEED.map(o => {
    const d=SEED_DETAILS[o.id]||{}, p=SEED_PATCH[o.id];
    return {
      id:o.id, name:o.name, type:o.type, loc:p?p.loc[1]:o.loc, rtw:o.rtw, prio:p?p.prio[1]:o.prio,
      focus:!!(o.focus||p), fit:((p&&p.fit)||d.fit||[]).slice(),
      url:o.url, rolling:!!o.rolling,
      dates:(o.dates||[]).map(x => ({k:x.k, d:x.d||'', est:x.est?1:0})),
      reqs:(o.reqs||[]).map(t => ({t, done:false})),
      about:d.about||'', eligibility:(d.eligibility||[]).slice(), tips:(d.tips||[]).slice(),
      status:'Not started', notes:'', custom:false
    };
  });
}

/* Fill research detail into existing saved items (only where empty — never overwrites your edits). */
function enrichFromSeed(){
  let changed=false;
  for(const o of state.items){
    const d=SEED_DETAILS[o.id]; if(!d) continue;
    const emptyAbout=!o.about||!o.about.trim();
    const emptyElig=!(o.eligibility&&o.eligibility.length);
    const emptyTips=!(o.tips&&o.tips.length);
    if(emptyAbout && emptyElig && emptyTips){
      if(d.about){ o.about=d.about; changed=true; }
      if(d.eligibility){ o.eligibility=d.eligibility.slice(); changed=true; }
      if(d.tips){ o.tips=d.tips.slice(); changed=true; }
    }
  }
  return changed;
}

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
      try{ const blob = await encryptState(cryptoKey, state); localStorage.setItem(ENC_KEY, JSON.stringify(blob)); }catch(e){}
    });
  }else{
    try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){}
  }
}
/* commit = a data change: timestamp it, save locally, push to the cloud if signed in. */
function commit(){
  state.updatedAt = Date.now();
  save();
  if(window.Sync) Sync.schedulePush(state);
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

/* category line icons */
const SVG_BRIEFCASE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5.5A2.5 2.5 0 0 1 10.5 3h3A2.5 2.5 0 0 1 16 5.5V7"/><path d="M3 12.5h18"/></svg>';
const SVG_CAP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1.3 2.7 3 6 3s6-1.7 6-3v-5"/></svg>';
const SVG_AWARD='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 22l5-3 5 3-1.5-8.5"/></svg>';
const SVG_DOC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/></svg>';
const ICONS={'job-nl':SVG_BRIEFCASE,'job-eu':SVG_BRIEFCASE,'phd':SVG_CAP,'master':SVG_AWARD,'default':SVG_DOC};

/* per-application progress stepper */
const PIPELINE=['Preparing','Applied','Interview','Offer'];
function stepperHtml(o){
  const st=o.status||'Not started';
  if(st==='Rejected') return '<div class="stepper rej">Not moving forward</div>';
  let idx = PIPELINE.indexOf(st);                 // -1 for Not started / Watching
  const allDone = (st==='Offer');
  return `<div class="stepper">${PIPELINE.map((lab,i)=>{
    let cls = allDone ? 'done' : (idx>=0 && i<idx) ? 'done' : (i===idx) ? 'cur' : 'todo';
    return `<div class="st-node ${cls}"><span class="st-dot">${cls==='done'?'✓':''}</span><span class="st-lab">${lab}</span></div>`;
  }).join('')}</div>`;
}

/* expandable detail section: summary, eligibility, tips */
function detailsHtml(o){
  const has = (o.about&&o.about.trim()) || (o.fit&&o.fit.length) || (o.eligibility&&o.eligibility.length) || (o.tips&&o.tips.length);
  const open = expanded.has(o.id);
  const body = has ? `
      ${o.about?`<p class="det-about">${esc(o.about)}</p>`:''}
      ${(o.fit&&o.fit.length)?`<div class="det-sec"><h4>How it fits you</h4><ul>${o.fit.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
      ${(o.eligibility&&o.eligibility.length)?`<div class="det-sec"><h4>Eligibility</h4><ul>${o.eligibility.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
      ${(o.tips&&o.tips.length)?`<div class="det-sec"><h4>Tips</h4><ul class="det-tips">${o.tips.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
    ` : `<p class="hint">No extra details yet — tap Edit to add a summary, eligibility and tips.</p>`;
  return `<button class="detbtn" data-det="${o.id}" type="button">${open?'▴ Hide details':'▾ Details'}</button>
    <div class="details" ${open?'':'hidden'}>${body}</div>`;
}

/* ---------- filters ---------- */
let filter='all';
let sortMode='date';
let query='';
const expanded=new Set();   // ids of cards with their details section open

function visible(){
  let items=state.items.slice();
  if(filter==='focus') items=items.filter(o=>o.focus);
  else if(filter!=='all') items=items.filter(o=>o.type===filter);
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

/* ---------- stats ---------- */
function renderStats(){
  const el=document.getElementById('stats'); if(!el) return;
  const n=state.items.length;
  let soonest=null, soonName='';
  for(const o of state.items){
    const nd=nextDate(o);
    if(nd && !nd.now && (soonest===null || nd.days<soonest)){ soonest=nd.days; soonName=o.name.split(' — ')[0]; }
  }
  const applied=state.items.filter(o=>['Applied','Interview','Offer'].includes(o.status)).length;
  let txt=`${n} tracked`;
  if(applied) txt+=` · ${applied} in progress`;
  if(soonest!==null) txt+=` · next in ${soonest}d (${esc(soonName)})`;
  el.textContent=txt;
}

/* ---------- render ---------- */
function render(){
  const list=document.getElementById('list');
  const items=visible();
  renderStats();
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
    card.className='card type-'+o.type;
    card.innerHTML=`
      <div class="cardtop"><span class="cicon">${ICONS[o.type]||ICONS.default}</span>
        <h2>${safeUrl(o.url)?`<a href="${esc(safeUrl(o.url))}" target="_blank" rel="noopener noreferrer">${esc(o.name)}</a>`:esc(o.name)}</h2>
      </div>
      <div class="badges">
        ${o.focus?'<span class="b focus">★ Focus</span>':''}
        <span class="b">${TYPES[o.type]||esc(o.type)}</span>
        ${o.loc?`<span class="b">${esc(o.loc)}</span>`:''}
        ${rtw[0]?`<span class="b ${rtw[1]}">${rtw[0]}</span>`:''}
        <span class="b ${o.prio}">${PRIO[o.prio]||''}</span>
        ${cd}
      </div>
      ${stepperHtml(o)}
      ${o.dates&&o.dates.length?`<div class="timeline">${o.dates.map(x=>`<span class="tl">${esc(x.k)}${x.d?': <b>'+(x.est?'~':'')+fmt(x.d)+'</b>':''}</span>`).join('')}</div>`:''}
      ${detailsHtml(o)}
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
    const o=findItem(t.dataset.check); if(o){ o.reqs[+t.dataset.i].done=t.checked; commit(); render(); }
  }else if(t.dataset.status!==undefined){
    const o=findItem(t.dataset.status); if(o){ o.status=t.value; commit(); render(); }
  }
});
document.addEventListener('input', e=>{
  if(e.target.dataset.note!==undefined){
    const o=findItem(e.target.dataset.note); if(o){ o.notes=e.target.value; commit(); }
  }
});
document.addEventListener('click', e=>{
  const t=e.target;
  if(t.dataset.det!==undefined){
    const id=t.dataset.det, card=t.closest('.card'); if(!card) return;
    const det=card.querySelector('.details');
    if(det.hasAttribute('hidden')){ det.removeAttribute('hidden'); expanded.add(id); t.textContent='▴ Hide details'; }
    else{ det.setAttribute('hidden',''); expanded.delete(id); t.textContent='▾ Details'; }
    return;
  }
  if(t.dataset.addreq!==undefined){
    const o=findItem(t.dataset.addreq);
    const inp=document.querySelector(`[data-newreq="${t.dataset.addreq}"]`);
    const v=inp&&inp.value.trim();
    if(o&&v){ o.reqs.push({t:v,done:false}); commit(); render(); }
  }else if(t.dataset.delreq!==undefined){
    const o=findItem(t.dataset.delreq); if(o){ o.reqs.splice(+t.dataset.i,1); commit(); render(); }
  }else if(t.dataset.edit!==undefined){
    openForm(findItem(t.dataset.edit));
  }else if(t.dataset.remove!==undefined){
    const o=findItem(t.dataset.remove);
    if(o && confirm(`Delete "${o.name}"? This can't be undone.`)){
      state.items=state.items.filter(x=>x.id!==o.id); commit(); render(); toast('Deleted');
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

/* ---------- filter chips ---------- */
function buildFilters(){
  const f=document.getElementById('filters');
  f.innerHTML='';
  [['all','All'],['focus','★ Focus'],...TYPE_ORDER.map(t=>[t,TYPES[t]])].forEach(([k,lab])=>{
    const b=document.createElement('button');
    b.className='chip'+(k===filter?' on':'');
    b.textContent=lab;
    b.onclick=()=>{ filter=k; buildFilters(); render(); };
    f.appendChild(b);
  });
}

/* ---------- add / edit form ---------- */
function openForm(existing, asNew){
  const o = existing || {id:'', name:'', type:'job-nl', loc:'', rtw:'ok', prio:'md', url:'', rolling:false, dates:[{k:'Deadline',d:'',est:0}], reqs:[], about:'', eligibility:[], tips:[], status:'Not started', notes:''};
  const isNew = asNew || !existing;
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
      <div class="field"><label><input type="checkbox" id="f-focus" ${o.focus?'checked':''}> ★ Focus — one of my priorities</label></div>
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
      <div class="field"><label>Requirements (checklist)</label>
        <div class="reqsedit" id="f-reqs">
          ${(o.reqs&&o.reqs.length?o.reqs:[]).map(r=>reqRow(r.t)).join('')}
        </div>
        <button class="btn sm ghost" id="f-addreq" type="button">+ Add requirement</button>
      </div>
      <div class="field"><label>Summary (optional)</label>
        <textarea id="f-about" placeholder="A line or two about this opportunity…">${esc(o.about||'')}</textarea></div>
      <div class="field"><label>How it fits me</label>
        <div class="reqsedit" id="f-fit">
          ${((o.fit&&o.fit.length)?o.fit:[]).map(x=>lineRow('ft-t',x)).join('')}
        </div>
        <button class="btn sm ghost" id="f-addfit" type="button">+ Add point</button>
      </div>
      <div class="field"><label>Eligibility criteria</label>
        <div class="reqsedit" id="f-elig">
          ${((o.eligibility&&o.eligibility.length)?o.eligibility:[]).map(x=>lineRow('el-t',x)).join('')}
        </div>
        <button class="btn sm ghost" id="f-addelig" type="button">+ Add criterion</button>
      </div>
      <div class="field"><label>Tips</label>
        <div class="reqsedit" id="f-tips">
          ${((o.tips&&o.tips.length)?o.tips:[]).map(x=>lineRow('tp-t',x)).join('')}
        </div>
        <button class="btn sm ghost" id="f-addtip" type="button">+ Add tip</button>
      </div>
      <div class="modalactions">
        <button class="btn ghost" id="f-cancel" type="button">Cancel</button>
        <button class="btn primary" id="f-save" type="button">${isNew?'Add':'Save'}</button>
      </div>
    </div>`;
  document.body.appendChild(ov);

  ov.querySelector('#f-adddate').onclick=()=>{ ov.querySelector('#f-dates').insertAdjacentHTML('beforeend', dateRow({k:'',d:'',est:0})); };
  ov.querySelector('#f-addreq').onclick=()=>{ ov.querySelector('#f-reqs').insertAdjacentHTML('beforeend', reqRow('')); };
  ov.querySelector('#f-addfit').onclick=()=>{ ov.querySelector('#f-fit').insertAdjacentHTML('beforeend', lineRow('ft-t','')); };
  ov.querySelector('#f-addelig').onclick=()=>{ ov.querySelector('#f-elig').insertAdjacentHTML('beforeend', lineRow('el-t','')); };
  ov.querySelector('#f-addtip').onclick=()=>{ ov.querySelector('#f-tips').insertAdjacentHTML('beforeend', lineRow('tp-t','')); };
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
    const fit=[...ov.querySelectorAll('#f-fit .rrow')].map(r=>r.querySelector('.ft-t').value.trim()).filter(Boolean);
    const eligibility=[...ov.querySelectorAll('#f-elig .rrow')].map(r=>r.querySelector('.el-t').value.trim()).filter(Boolean);
    const tips=[...ov.querySelectorAll('#f-tips .rrow')].map(r=>r.querySelector('.tp-t').value.trim()).filter(Boolean);
    const payload={
      name,
      type:ov.querySelector('#f-type').value,
      loc:ov.querySelector('#f-loc').value.trim(),
      url:ov.querySelector('#f-url').value.trim(),
      prio:ov.querySelector('#f-prio').value,
      rtw:ov.querySelector('#f-rtw').value,
      rolling:ov.querySelector('#f-rolling').checked,
      about:ov.querySelector('#f-about').value.trim(),
      focus:ov.querySelector('#f-focus').checked,
      fit, eligibility, tips,
      dates
    };
    if(isNew){
      state.items.push({id:uid(), ...payload, reqs:reqs.map(t=>({t,done:false})), status:'Not started', notes:(o.notes||''), custom:true});
      toast('Added');
    }else{
      const existingReqs=o.reqs||[];
      Object.assign(o, payload);
      o.reqs=reqs.map(t=>{ const was=existingReqs.find(r=>r.t===t); return {t, done:was?was.done:false}; });
      toast('Saved');
    }
    commit(); render(); ov.remove();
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
function lineRow(cls,val){
  return `<div class="rrow">
    <input class="${cls}" type="text" value="${esc(val)}">
    <button class="btn sm ghost" type="button" data-rdrop>×</button>
  </div>`;
}

/* ---------- add from a link, pasted page, or saved file ---------- */
function titleCase(s){ return (s||'').replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim().replace(/\b\w/g,c=>c.toUpperCase()); }
function guessFromUrl(u){
  try{
    const p=new URL(u);
    const labels=p.hostname.replace(/^www\./,'').split('.');
    const host=labels.length>=2 ? labels[labels.length-2] : labels[0];
    const segs=p.pathname.split('/').filter(Boolean).reverse();
    let slug=segs.find(s=>/[a-z]/i.test(s) && !/^\d+$/.test(s)) || '';
    slug=slug.replace(/\.(html?|php|aspx)$/i,'');
    const name=titleCase(slug);
    return name ? (name+' — '+titleCase(host)) : titleCase(host);
  }catch(e){ return ''; }
}
// month names: English + Spanish + Italian (enough for her targets)
const MONTHS={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,
  january:1,february:2,march:3,april:4,june:6,july:7,august:8,september:9,october:10,november:11,december:12,
  enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12,
  gennaio:1,febbraio:2,marzo_it:3,aprile:4,maggio:5,giugno:6,luglio:7,agosto_it:8,settembre:9,ottobre:10,novembre:11,dicembre:12};
function toISO(y,m,d){ if(y<2024||y>2031||m<1||m>12||d<1||d>31) return ''; return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'); }
function parseDateLoose(s){
  s=s.trim().toLowerCase();
  let m;
  if(m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/)) return toISO(+m[1],+m[2],+m[3]);
  // 15 January 2027 / 15 de enero de 2027 / 15 gennaio 2027
  if(m=s.match(/(\d{1,2})\s*(?:de\s+)?([a-zà-ú]+)\.?\s*(?:de\s+)?(\d{4})/)){ const mo=MONTHS[m[2]]; if(mo) return toISO(+m[3],mo,+m[1]); }
  // January 15, 2027
  if(m=s.match(/([a-zà-ú]+)\.?\s+(\d{1,2}),?\s+(\d{4})/)){ const mo=MONTHS[m[1]]; if(mo) return toISO(+m[3],mo,+m[2]); }
  // 15/01/2027 or 15.01.2027 (day-first, European)
  if(m=s.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/)) return toISO(+m[3],+m[2],+m[1]);
  return '';
}
function extractDeadline(text){
  const kw=/(application deadline|deadline|closing date|applications?\s+close|apply by|last date|closes on|scadenz\w*|termine|fecha l[ií]mite|fecha de cierre|plazo|bewerbungsschluss|frist)/ig;
  let m;
  while((m=kw.exec(text))){
    const win=text.slice(m.index, m.index+90);
    const dm=win.match(/(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\s*(?:de\s+)?[a-zà-ú]+\.?\s*(?:de\s+)?\d{4}|[a-zà-ú]+\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}[\/.]\d{1,2}[\/.]\d{4})/i);
    if(dm){ const iso=parseDateLoose(dm[0]); if(iso) return {iso, snippet:win.replace(/\s+/g,' ').trim()}; }
  }
  return null;
}
function parsePage(html, fallbackUrl){
  let doc;
  try{ doc=new DOMParser().parseFromString(html, 'text/html'); }catch(e){ doc=null; }
  const meta=(n)=>{ if(!doc) return ''; const el=doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`); return el?(el.getAttribute('content')||''):''; };
  const title=((meta('og:title')|| (doc&&doc.querySelector('title')?doc.querySelector('title').textContent:'') )||'').trim();
  const description=(meta('description')||meta('og:description')||'').trim();
  let url=(meta('og:url')|| (doc&&doc.querySelector('link[rel=canonical]')?doc.querySelector('link[rel=canonical]').getAttribute('href'):'') ||fallbackUrl||'').trim();
  const text=((doc&&doc.body)?doc.body.textContent:html).replace(/\s+/g,' ');
  const dl=extractDeadline(text);
  return { title, description, url:(safeUrl(url)||fallbackUrl||''), dateISO:dl?dl.iso:'', snippet:dl?dl.snippet:'' };
}
function prefillFrom(res, fallbackUrl){
  const dates=[{k:'Deadline',d:'',est:0}];
  if(res && res.dateISO) dates[0]={k:'Deadline (from page — verify)', d:res.dateISO, est:1};
  const notes=[res&&res.description, (res&&res.snippet)?('Possible deadline found: '+res.snippet):''].filter(Boolean).join('\n');
  return { id:'', name:(res&&res.title)||guessFromUrl((res&&res.url)||fallbackUrl||''), type:'job-nl', loc:'', rtw:'ok', prio:'md',
    url:(res&&res.url)||fallbackUrl||'', rolling:false, dates, reqs:[], status:'Not started', notes };
}
function openFromLink(){
  const ov=document.createElement('div'); ov.className='overlay';
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true">
    <h3>Add from a link or page</h3>
    <p class="hint">Three ways — the page methods read the deadline too, and work offline. A link alone can't be read inside a browser, so it just fills the link and guesses a name (unless you've deployed the fetch-meta function).</p>
    <div class="field"><label>1 · Paste the page text or HTML (best)</label>
      <textarea id="lk-text" placeholder="Open the job/scholarship page, select all, copy, and paste here…"></textarea></div>
    <div class="field"><label>2 · Or upload a saved page</label>
      <input type="file" id="lk-file" accept=".html,.htm,.txt,.mhtml,text/html,text/plain"></div>
    <div class="field"><label>3 · Or just a link</label>
      <input type="url" id="lk-url" placeholder="https://…" inputmode="url"></div>
    <div id="lk-msg" class="hint"></div>
    <div class="modalactions"><button class="btn ghost" id="lk-cancel" type="button">Cancel</button><button class="btn primary" id="lk-go" type="button">Continue</button></div>
  </div>`;
  document.body.appendChild(ov);
  const close=()=>ov.remove();
  const msg=ov.querySelector('#lk-msg');
  ov.addEventListener('click', e=>{ if(e.target===ov) close(); });
  ov.querySelector('#lk-cancel').onclick=close;
  ov.querySelector('#lk-go').onclick=async()=>{
    const pasted=ov.querySelector('#lk-text').value.trim();
    const file=ov.querySelector('#lk-file').files[0];
    const url=ov.querySelector('#lk-url').value.trim();
    // 1) uploaded file
    if(file){
      msg.textContent='Reading the page…';
      try{ const txt=await file.text(); close(); openForm(prefillFrom(parsePage(txt, url), url), true); }
      catch(e){ msg.textContent='Could not read that file.'; }
      return;
    }
    // 2) pasted text/HTML
    if(pasted){ close(); openForm(prefillFrom(parsePage(pasted, url), url), true); return; }
    // 3) link only
    if(safeUrl(url)){
      let meta=null;
      if(window.Sync && Sync.fetchMeta){ const go=ov.querySelector('#lk-go'); go.disabled=true; msg.textContent='Trying to read the page…'; try{ meta=await Sync.fetchMeta(url); }catch(e){} }
      close();
      openForm(prefillFrom(meta?{title:meta.title,description:meta.description,url}:{url}, url), true);
      return;
    }
    msg.textContent='Paste the page text, upload a saved page, or enter a valid link.';
  };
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
    state={v:2, seedV:SEED_V, items:seedItems(), todos:(state.todos||[]), updatedAt:Date.now()}; save();
    if(window.Sync) Sync.schedulePush(state);
    buildFilters(); setView(currentView); toast('Reset');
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

/* ---------- sync UI ---------- */
function updateSyncBtn(st, email){
  const b=document.getElementById('syncBtn'); if(!b) return;
  const map={ nolib:'Sync ·', unconfigured:'Set up sync', signedout:'Sign in to sync', synced:'✓ Synced' };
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
      <div class="modalactions"><button class="btn ghost" id="s-cancel" type="button">Close</button><button class="btn primary" id="s-savecfg" type="button">Save &amp; reload</button></div>`;
  }else if(st==='signedout'){
    body=`
      <p class="hint">Enter your email. You'll get a one-tap sign-in link. Request it on each device (phone and PC) and open the link on that device.</p>
      <div class="field"><label>Email</label><input type="email" id="s-email" placeholder="you@email.com"></div>
      <div id="s-msg" class="hint"></div>
      <div class="modalactions"><button class="btn ghost" id="s-cancel" type="button">Close</button><button class="btn primary" id="s-send" type="button">Send link</button></div>`;
  }else{
    body=`
      <p class="hint">Synced as <b>${esc(email)}</b>. Your opportunities, ticks and notes stay the same on every device where you sign in with this email.</p>
      <div class="modalactions"><button class="btn ghost" id="s-cancel" type="button">Close</button><button class="btn danger" id="s-signout" type="button">Sign out</button></div>`;
  }
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h3>Sync across devices</h3>${body}</div>`;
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
  cryptoKey=null;
  gateUnlock().then(ok=>{ if(ok){ buildFilters(); render(); } });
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
       <div class="modalactions"><button class="btn ghost" id="p-close" type="button">Close</button></div>`
    : `<p class="hint">Add a PIN so the app asks for it on open. Your saved data is then encrypted on this device — without the PIN it can't be read.</p>
       <div class="modalactions"><button class="btn ghost" id="p-close" type="button">Close</button><button class="btn primary" id="p-set" type="button">Set a PIN</button></div>`;
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h3>PIN lock</h3>${body}</div>`;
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
  currentView=v;
  ['home','list','calendar'].forEach(name=>{
    const sec=document.getElementById('view-'+name);
    if(sec) sec.hidden = (name!==v);
  });
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on', t.dataset.view===v));
  const fab=document.getElementById('addBtn'); if(fab) fab.style.display = (v==='list') ? '' : 'none';
  if(v==='home') renderHome();
  else if(v==='list') render();
  else if(v==='calendar') renderCalendar();
  renderStats();
  window.scrollTo(0,0);
}

/* ---------- home ---------- */
function longDate(dt){
  const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const mon=['January','February','March','April','May','June','July','August','September','October','November','December'];
  return days[dt.getDay()]+', '+dt.getDate()+' '+mon[dt.getMonth()]+' '+dt.getFullYear();
}
function upcomingEvents(n){
  const T=today0(); const evs=[];
  for(const o of state.items){
    for(const x of (o.dates||[])){ const dt=parseD(x.d); if(dt && dt>=T) evs.push({o, label:x.k, dt, est:x.est}); }
  }
  evs.sort((a,b)=>a.dt-b.dt);
  return evs.slice(0,n);
}
function renderHome(){
  const el=document.getElementById('view-home'); if(!el) return;
  const now=new Date();
  const hr=now.getHours();
  const greet = hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';
  const n=state.items.length;
  const inProg=state.items.filter(o=>['Applied','Interview','Offer'].includes(o.status)).length;
  const up=upcomingEvents(5);
  const next=up[0];
  const nextDays=next?Math.round((next.dt-today0())/DAY):null;
  const todos=state.todos||[];
  const openTodos=todos.filter(t=>!t.done).length;

  el.innerHTML=`
    <div class="hero">
      <h2>${greet}, Lisi</h2>
      <p class="hint">${longDate(now)}</p>
    </div>
    <div class="tiles">
      <div class="tile"><span class="tnum">${n}</span><span class="tlab">tracked</span></div>
      <div class="tile"><span class="tnum">${inProg}</span><span class="tlab">in progress</span></div>
      <div class="tile"><span class="tnum">${nextDays!==null?(next.est?'~':'')+nextDays+'d':'—'}</span><span class="tlab">next date</span></div>
    </div>

    <h3 class="sechead">Upcoming dates</h3>
    <div class="upcoming">
      ${up.length ? up.map(e=>{
        const d=Math.round((e.dt-today0())/DAY);
        const cls=d<=14?'red':d<=30?'amber':'mut';
        return `<button class="up-item" data-go-list type="button">
          <span class="up-main"><b>${esc(e.o.name.split(' — ')[0])}</b><span class="up-sub">${esc(e.label)}</span></span>
          <span class="up-when"><span class="count ${cls}">${e.est?'~':''}${d}d</span></span>
        </button>`;
      }).join('') : '<p class="hint">No dated items coming up. Open items show under Opportunities.</p>'}
    </div>

    <h3 class="sechead">To-do ${openTodos?`<span class="secbadge">${openTodos}</span>`:''}</h3>
    <div class="addreq">
      <input type="text" id="todo-input" placeholder="Add a to-do…" autocomplete="off">
      <button class="btn sm primary" id="todo-add" type="button">Add</button>
    </div>
    <ul class="todos">
      ${todos.length ? todos.map(t=>`<li class="${t.done?'done':''}">
          <input type="checkbox" data-todo-check="${t.id}" ${t.done?'checked':''} aria-label="Done">
          <label>${esc(t.text)}</label>
          <button class="del" data-todo-del="${t.id}" aria-label="Delete">×</button>
        </li>`).join('') : '<li class="todo-empty hint">Nothing yet — add your next action above.</li>'}
    </ul>
  `;
}

function addTodoFromInput(){
  const inp=document.getElementById('todo-input'); if(!inp) return;
  const v=inp.value.trim(); if(!v) return;
  if(!Array.isArray(state.todos)) state.todos=[];
  state.todos.push({id:uid(), text:v, done:false});
  commit(); renderHome();
  const f=document.getElementById('todo-input'); if(f) f.focus();
}

/* ---------- calendar ---------- */
let calCursor = (function(){ const n=new Date(); return {y:n.getFullYear(), m:n.getMonth()}; })();
let calSelected = null;
function renderCalendar(){
  const el=document.getElementById('cal'); if(!el) return;
  const {y,m}=calCursor;
  const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
  // map day-of-month -> events
  const map={};
  for(const o of state.items) for(const x of (o.dates||[])){
    const dt=parseD(x.d);
    if(dt && dt.getFullYear()===y && dt.getMonth()===m){ const d=dt.getDate(); (map[d]=map[d]||[]).push({o, label:x.k, est:x.est}); }
  }
  const firstDow=(new Date(y,m,1).getDay()+6)%7; // Monday-first
  const days=new Date(y,m+1,0).getDate();
  const now=new Date(); const isThisMonth=(now.getFullYear()===y && now.getMonth()===m);
  const todayD=now.getDate();
  if(calSelected===null) calSelected = isThisMonth ? todayD : (Object.keys(map)[0]?+Object.keys(map)[0]:1);

  let cells='';
  for(let i=0;i<firstDow;i++) cells+='<div class="cell empty"></div>';
  for(let d=1;d<=days;d++){
    const has=!!map[d];
    const cls=['cell'];
    if(has) cls.push('has');
    if(isThisMonth && d===todayD) cls.push('today');
    if(d===calSelected) cls.push('sel');
    cells+=`<button class="${cls.join(' ')}" data-day="${d}" type="button">${d}${has?'<i class="dot"></i>':''}</button>`;
  }
  const dow=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="dow">${x}</div>`).join('');
  const selEvents=map[calSelected]||[];
  const selDate=new Date(y,m,calSelected);

  el.innerHTML=`
    <div class="calhead">
      <button class="calnav" id="cal-prev" type="button" aria-label="Previous month">‹</button>
      <div class="caltitle">${MON[m]} ${y}</div>
      <button class="calnav" id="cal-next" type="button" aria-label="Next month">›</button>
    </div>
    <div class="calgrid">${dow}${cells}</div>
    <h3 class="sechead">${longDate(selDate)}</h3>
    <div class="cal-events">
      ${selEvents.length ? selEvents.map(e=>{
        const rtw=RTW[e.o.rtw]||['',''];
        return `<button class="ev" data-go-list type="button">
          <span class="ev-main"><b>${esc(e.o.name.split(' — ')[0])}</b><span class="up-sub">${e.est?'~':''}${esc(e.label)}</span></span>
          ${rtw[0]?`<span class="b ${rtw[1]}">${rtw[0]}</span>`:''}
        </button>`;
      }).join('') : '<p class="hint">Nothing on this day.</p>'}
    </div>
    <p class="hint" style="margin-top:14px">Dots mark days with a deadline, opening or start date. ~ means estimated.</p>
  `;
}

/* ---------- boot ---------- */
function initApp(){
  if(!Array.isArray(state.todos)) state.todos=[];
  if(enrichFromSeed()) commit();
  if(migrateSeed(state)) save();   // save only: must not outrank newer data from another device
  buildFilters();
  setView('home');

  // bottom nav
  document.getElementById('tabbar').addEventListener('click', e=>{
    const t=e.target.closest('.tab'); if(t) setView(t.dataset.view);
  });

  // home + calendar interactions
  document.addEventListener('click', e=>{
    const t=e.target;
    if(t.id==='todo-add' || (t.dataset && t.dataset.todoAddEnter)){ addTodoFromInput(); }
    else if(t.dataset && t.dataset.todoDel!==undefined){ state.todos=state.todos.filter(x=>x.id!==t.dataset.todoDel); commit(); renderHome(); }
    else if(t.closest && t.closest('[data-go-list]')){ setView('list'); }
    else if(t.id==='cal-prev'){ calSelected=null; calCursor.m--; if(calCursor.m<0){calCursor.m=11;calCursor.y--;} renderCalendar(); }
    else if(t.id==='cal-next'){ calSelected=null; calCursor.m++; if(calCursor.m>11){calCursor.m=0;calCursor.y++;} renderCalendar(); }
    else if(t.dataset && t.dataset.day!==undefined){ calSelected=+t.dataset.day; renderCalendar(); }
  });
  document.addEventListener('change', e=>{
    if(e.target.dataset && e.target.dataset.todoCheck!==undefined){
      const td=(state.todos||[]).find(x=>x.id===e.target.dataset.todoCheck);
      if(td){ td.done=e.target.checked; commit(); renderHome(); }
    }
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Enter' && e.target.id==='todo-input'){ e.preventDefault(); addTodoFromInput(); }
  });

  document.getElementById('sort').addEventListener('change', e=>{ sortMode=e.target.value; render(); });
  document.getElementById('search').addEventListener('input', e=>{ query=e.target.value; render(); });
  document.getElementById('addBtn').addEventListener('click', ()=>openForm(null));
  document.getElementById('exportBtn').addEventListener('click', exportData);
  document.getElementById('resetBtn').addEventListener('click', resetSeed);
  document.getElementById('importInput').addEventListener('change', e=>{ if(e.target.files[0]) importData(e.target.files[0]); e.target.value=''; });
  document.getElementById('syncBtn').addEventListener('click', openSync);
  const pinBtn=document.getElementById('pinBtn'); if(pinBtn) pinBtn.addEventListener('click', openPinSettings);
  const linkBtn=document.getElementById('linkBtn'); if(linkBtn) linkBtn.addEventListener('click', openFromLink);

  /* install prompt (Android / desktop Chrome) */
  let deferredPrompt=null;
  window.addEventListener('beforeinstallprompt', e=>{
    e.preventDefault(); deferredPrompt=e;
    const b=document.getElementById('installBtn');
    if(b){ b.hidden=false; b.onclick=async()=>{ b.hidden=true; deferredPrompt.prompt(); deferredPrompt=null; }; }
  });
  window.addEventListener('appinstalled', ()=>{ const b=document.getElementById('installBtn'); if(b) b.hidden=true; });

  /* sync init */
  if(window.Sync){
    Sync.init({
      getState: ()=>state,
      onState: (remote)=>{ if(remote&&Array.isArray(remote.items)){ state=remote; if(!Array.isArray(state.todos)) state.todos=[]; migrateSeed(state); save(); buildFilters(); setView(currentView); toast('Synced'); } },
      onStatus: (st,email)=>updateSyncBtn(st,email)
    });
    document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && window.Sync) Sync.pull(); });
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
