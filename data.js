/* Labels and the starting list of opportunities. */

const TYPES = {
  'job-nl': 'Jobs, Netherlands',
  'job-eu': 'Jobs, other countries',
  'phd': 'Funded PhDs',
  'master': 'Master’s and scholarships'
};
const TYPE_ORDER = ['phd', 'master', 'job-nl', 'job-eu'];
const RTW = { ok: 'You can work there now', sponsor: 'Needs visa sponsorship', block: 'No visa sponsorship offered', host: 'The university handles the permit', self: 'You apply for the permit yourself' };
const PRIO = { hi: 'Strong fit', md: 'Possible fit', lo: 'Weak fit' };
const STATUSES = ['Not started', 'Preparing', 'Applied', 'Interview', 'Offer', 'Rejected', 'Watching'];

/* ---- Seed: the starting list (used only the first time; newer entries carry since:N) ---- */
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
   reqs:['CONFIRM eligibility — no visa sponsorship',"Bachelor's 2:1 or above",'CV','Online assessments — practise','Application form / motivation']},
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
   reqs:["Master's in a relevant discipline",'Research proposal (political/social-science framing)','Tick the Hannah Arendt fellowship and state your nationality','English (IELTS 7.5 / TOEFL 110)','Academic references']},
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
   reqs:['Confirm your country is on the eligible list','Admission to an Italian master/PhD','Apply via Study in Italy portal','Documents per the call']},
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
   reqs:['Shortlist employers that are IND-recognised sponsors','Check the salary meets the reduced criterion','Tailored CV per role','Ask about sponsorship before the first interview']},
  /* added 26 Dec 2026 */
  {id:'sbsmkt',since:3,focus:true,name:'Stockholm Business School — PhD in Marketing',type:'phd',loc:'Stockholm, Sweden',rtw:'host',prio:'hi',url:'https://su.varbi.com/what:job/jobID:997322/where:4',
   dates:[{k:'Deadline',d:'2027-02-01'},{k:'Starts',d:'2027-09-01'}],
   reqs:['FIRST: email Sara Jonsson — do your credits count as 90 in business administration?','Personal letter','CV','Attachments listed in the application form','Diplomas and transcripts','Dissertation file ready to upload']},
  {id:'in2tic',since:3,focus:true,name:'UOC Barcelona — IN2TIC PhD contracts',type:'phd',loc:'Barcelona, Spain',rtw:'host',prio:'hi',url:'https://www.uoc.edu/en/research/researcher/grants/in2tic',
   dates:[{k:'Deadline',d:'2027-01-31'},{k:'Starts',d:'2027-10-01'}],
   reqs:['FIRST: email in2tic@uoc.edu — do your two degrees add up to 300 ECTS?','Choose the doctoral programme and research line','Research proposal on their template','Motivation letter','CV','Diplomas and transcripts','English B2 proof or exemption','Ethics self-assessment']},
  {id:'sse',since:3,name:'Stockholm School of Economics — PhD Business Administration',type:'phd',loc:'Stockholm, Sweden',rtw:'host',prio:'md',url:'https://www.hhs.se/education/phd/business-administration/ba-application/',
   dates:[{k:'Deadline',d:'2027-01-15'},{k:'~Starts',d:'2027-08',est:1}],
   reqs:['FIRST: check your credits — 90 ECTS in business administration, with a 15 ECTS thesis','Choose the department and topic','Read the full document list on the application page','CV','Diplomas and transcripts']},
  {id:'sbsmgmt',since:3,name:'Stockholm Business School — PhD in Management and Organization',type:'phd',loc:'Stockholm, Sweden',rtw:'host',prio:'md',url:'https://su.varbi.com/en/what:job/jobID:997279/',
   dates:[{k:'Deadline',d:'2027-02-01'},{k:'Starts',d:'2027-09-01'}],
   reqs:['Same credit question as the Marketing post — one answer covers both','Personal letter','CV','Attachments listed in the application form','Diplomas and transcripts']},
  {id:'lundmedia',since:3,name:'Lund University — PhD Media and Communication Studies',type:'phd',loc:'Lund, Sweden',rtw:'host',prio:'md',url:'https://lu.varbi.com/en/what:job/jobID:995305/',
   dates:[{k:'Deadline',d:'2027-02-28'},{k:'Starts',d:'2027-08-30'}],
   reqs:['FIRST: email Cecilia Cassinger — do you have 30 master’s-level credits in communication, or equivalent?','Research proposal (max 5 pages, references included)','Personal statement','CV with certified copies of degree certificates and transcripts','Your dissertation','Contact details for two referees']},
  {id:'seville',since:3,name:'University of Seville — PhD admission, second round (no funding)',type:'phd',loc:'Seville, Spain',rtw:'self',prio:'md',url:'https://cat.us.es/acceso-y-admision/admision-preinscripcion/admision-en-doctorado',
   dates:[{k:'Applications open',d:'2027-02-08'},{k:'Deadline',d:'2027-02-22'},{k:'Final results',d:'2027-04-19'},{k:'Enrolment closes',d:'2027-05-06'}],
   reqs:['Check which programmes still have places','Find a supervisor','Ask if a UK master’s needs prior authorisation (form A03)','Legalised documents and official translations','Diplomas and transcripts','Proof of funds for the residence permit']},
  {id:'lorca',since:3,name:'AUIP Federico García Lorca — master’s scholarship, Andalusia',type:'master',loc:'Andalusia, Spain',rtw:'self',prio:'lo',url:'https://auip.org/es/becas-federico-garcia-lorca',
   dates:[{k:'~Opens',d:'2027-03-27',est:1},{k:'~Deadline',d:'2027-04-08',est:1}],
   reqs:['Wait for the 2027-28 call to be published','Transcript showing the average and the grading scale','Reference letter from a senior academic at your home university, less than 60 days old','Signed motivation letter','Degree certificate','ID or passport']},
  {id:'cargolux',since:3,name:'Cargolux — Agent Landing & Overflight Permits',type:'job-eu',loc:'Luxembourg',rtw:'sponsor',prio:'md',url:'https://en.moovijob.com/job-offers/cargolux-airlines-international-sa/agent-landing-overflight-permits',rolling:true,
   dates:[{k:'Open, no closing date shown',d:null}],
   reqs:['Ask Cargolux if they sponsor a work permit','CV focused on airport operations','Cover letter','Be ready for shifts between 06:00 and 23:00']},
  {id:'airservices',since:3,name:'Airservices Australia — Experienced Air Traffic Controller',type:'job-eu',loc:'Melbourne / Brisbane / Perth / Sydney',rtw:'sponsor',prio:'md',url:'https://careers.airservicesaustralia.com/en/job/501365/experienced-atc-international-applicants',
   dates:[{k:'Deadline',d:'2027-01-29'}],
   reqs:['FIRST: email asainternational@airservicesaustralia.com about English level 6','English test at level 6','Proof of controller work in the last six months','Proof of five years as a civilian controller','Certified licence, rating and qualifications','Referees','CV and cover letter']}
];


/* Extra detail for the seeded opportunities — only facts established in research, nothing invented. */
const SEED_DETAILS={
  transavia:{about:'Commercial / data / pricing analyst roles at Transavia (Schiphol), posted individually on the Recruitee portal — roles rotate, so set a job alert.',
    eligibility:['HBO/WO degree','SQL and Power BI (or similar BI tooling) are hard must-haves','Fluent English (Dutch a plus)','Right to work in NL — confirm whether sponsorship is offered'],
    tips:['Build a small shareable dashboard (SQL + Power BI) — that’s the main gap','Lead with revenue/pricing analysis examples','Frame your KPI work in analyst language','Expect ~2 interviews plus aviation security screening']},
  klmba:{about:'KLM posts many Business Analyst roles (Commercial, Finance/EPM, IT) on careers.klm.com, each with its own ID and closing date — separate from the Management Traineeship.',
    eligibility:['Target “Business Analyst / Commercial” titles (IT BA roles skew to JIRA/Confluence/SQL)','English required, Dutch a plus','Direct roles: right to work in NL — confirm no sponsorship needed'],
    tips:['Avoid the Management Traineeship — it needs C2 English and the right to work in NL indefinitely, so a time-limited permit is unlikely to qualify','Translate your process/KPI work into BA language (requirements, stakeholders)','Expect 2 interviews plus a security check']},
  to70:{about:'Aviation consultancy in The Hague (Homerun portal); core work is environmental modelling (noise & emissions).',
    eligibility:['English-only roles tend to be environmental/senior','Junior/graduate roles usually require Dutch + English','Right to work in NL'],
    tips:['Your realistic route is their “NL open application” — pitch the sustainability / greenwashing–consumer-trust angle from your dissertation','Dutch is a barrier for junior roles, so lead with the consulting/sustainability fit']},
  skynrg:{about:'Amsterdam SAF company; “Commercial Analyst, Deal Team” is finance/deal-oriented. Strongest thematic fit for your dissertation.',
    eligibility:['Master’s plus comfort with financial modelling (and PowerPoint) — not SQL/Power BI','English is the working language','Right to work in NL'],
    tips:['Low vacancy volume — apply fast when a fit appears','Lead with the SAF/sustainability mission and your greenwashing / consumer-trust research']},
  smbc:{about:'Graduate programme at an aircraft lessor in Dublin; 18-month fixed-term role at the Dublin HQ. Applications close 4 Jan 2027.',
    eligibility:['2:1 (or equivalent) in any discipline; degree completed recently or by summer 2027','NO visa sponsorship — you must already hold the legal right to work in Ireland (a permit for another EU country does not cover it)'],
    tips:['Resolve the Irish work-rights question first — email SMBC HR before investing time','The numerical + verbal reasoning test comes early — drill timed practice','Also prepare for an e-tray/inbox simulation and a group budget-allocation exercise','Use quantified “initiative beyond studies” examples (team size, KPI results)']},
  spain:{about:'Pricing / revenue roles across the IAG group (British Airways, Vueling, IAG Cargo) in Madrid / Barcelona.',
    eligibility:['Usually needs work sponsorship for a non-EU national — confirm per employer','Pricing/revenue experience; CV in Spanish and English'],
    tips:['Your native Spanish is a real advantage here','Lead with revenue-management / pricing framing from your MSc']},
  rsm:{about:'Fully funded 4-year salaried PhD (CAO-NU) on business ethics, responsibility & sustainability — your closest topical fit. Deadline 15 Jan 2027 (ref 5985).',
    eligibility:['Master’s in business/management/economics/sociology/psychology or related','Qualitative/interview methods are explicitly welcomed','GMAT/GRE expected by ERIM (~85th pct) OR compensating “evidence of excellence” — the main hurdle','English: IELTS 7.5 unless BOTH bachelor and master were English-taught (a bachelor from a non-English-speaking country may not qualify — confirm)'],
    tips:['If you have no GMAT, lead on the “evidence of excellence” route (Chevening, Distinction dissertation)','Research statement ≤2 pages — make the greenwashing / consumer-trust question sharp','Name potential supervisors; prepare a Statement of Purpose + 2 references']},
  eui:{about:'EUI Florence PhD in Political & Social Sciences; residential, starts 1 Sep 2027. Good funding path for some nationalities, but the weakest topical fit. Deadline 15 Jan 2027, 14:00 CET.',
    eligibility:['Master’s in a relevant discipline','No GMAT/GRE for the SPS department','English exemption is easy (your English-taught UK MSc qualifies)','Check EUI’s eligible-countries list and confirm Hannah Arendt applicability with applyRES@eui.eu'],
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
    tips:['Apply as soon as the portal opens on 6 Jan','Standard EMJM scholarship ~€1,400/mo for 24 months plus tuition and travel (confirm M-FLEET’s own figures)','Use a Europass CV; places are balanced by nationality, which can help applicants from under-represented countries']},
  carolina:{about:"Fundación Carolina partial master's scholarship in Spain; open to graduates from member countries in Latin America.",
    eligibility:['CAVEAT: the standard rules require residence in a member country when applying — if you live elsewhere, confirm with FC whether you still qualify','Nota Media Equivalente (NME) is a hard gate — no NME means automatic rejection','Apply online (choose up to 5 programmes); finalists are interviewed'],
    tips:['Confirm the residence rule with Fundación Carolina before investing effort','Request the NME from the Spanish Ministerio de Ciencia early','Tie the motivation essay to the SDGs','The call likely closes early March 2027']},
  maeci:{about:'Italian Government (MAECI) grant — 6 or 9 months (€900/mo plus tuition exemption) for a master’s, PhD or research stay. Check the eligible-countries list.',
    eligibility:['CAVEAT: 2026-27 age limits were master’s ≤28, PhD ≤30, research ≤40 — check them before choosing a line','Apply via the Study in Italy portal AND gain admission to the Italian programme','B2 English for English-taught courses (check which certificates count)'],
    tips:['Target the PhD/research line, not the master’s','Verify the 2027-28 age limits','Deadline expected late March 2027']},
  cbslead:{about:'Salaried 3-year PhD position in Denmark on leadership, ethics, organisation and technology. Fully funded.',
    fit:['Joins both halves of your profile: greenwashing research and leading a large operations team','Responsible and ethical leadership and corporate activism are named topics','No particular research method is required'],
    eligibility:['Master’s in social sciences, including management','Thesis grade equivalent to a Danish 10','Weighted average of 8.2 (bachelor + master) or 9.5 (master alone), or proof of being in the top 40% of the class'],
    tips:['Get your grades converted before you invest in the proposal — this is the main hurdle','Confirm that a one-year UK master is accepted','Most of the material can be reused for the CBS Marketing PhD']},
  stavanger:{about:'Up to four salaried PhD positions in Norway, 3 or 4 years, around NOK 580,000 gross a year. Fully funded; you propose your own project.',
    fit:['Consumer trust fits marketing strategy; your operations work fits leadership and communication in organisations','You choose the topic, so the dissertation can lead'],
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
    tips:['Skip roles that need a VGB security clearance','Add each real vacancy with the Add button']},
  sbsmkt:{about:'One salaried, full-time PhD position in business administration with a marketing focus, for up to four years. Up to 20% of the time can be teaching or administration.',
    fit:['The group works on critical marketing and consumer culture, with ethics and power as recurring themes — a natural home for the greenwashing dissertation','Weak point: a single position, so expect strong competition'],
    eligibility:['90 credits in business administration, including a thesis of at least 15 — the main hurdle','A completed master’s-level degree, or 240 credits with 60 at that level','You must meet this by the closing date'],
    tips:['Contacts: Sara Jonsson (doctoral studies), sara.jonsson@sbs.su.se; Jacob Östberg (marketing), jacob.ostberg@sbs.su.se','The credit answer also decides the Management post and, probably, the Stockholm School of Economics']},
  in2tic:{about:'12 three-year PhD contracts in this call, at €29,934 gross a year, across six doctoral programmes. Co-funded by the EU.',
    fit:['Communication and society programmes can host a project on how people judge digital sustainability claims','Weak point: about two contracts per programme'],
    eligibility:['Bachelor’s plus master’s of at least 300 ECTS in total','English B2 or higher','Not more than 12 months living or working in Spain in the last three years','No doctorate yet'],
    tips:['Give the proposal a digital angle: technology and society is the thread of the programme','This is not the online PhD, which has its own call closing the same day','Read the guide for applicants before writing; it sets the page limits']},
  sse:{about:'Fully funded PhD at a private business school: a scholarship, not a salary, and no tuition fees. Eight places in business administration, according to a scholarship site.',
    fit:['The House of Innovation lists innovation within planetary boundaries and sustainable supply chains','Weak point: same credit hurdle as Stockholm Business School, and an earlier deadline'],
    eligibility:['90 ECTS in business administration, including a thesis of at least 15 ECTS','A university degree and at least one year of master’s-level study'],
    tips:['Closes at 23:59 CET on 15 January; late applications are not accepted','Do not confuse it with Stockholm Business School, which is part of Stockholm University']},
  sbsmgmt:{about:'One salaried, full-time PhD position for up to four years in the Management and Organization section.',
    fit:['Topics include organisational ethics, leadership and AI, and work under globalisation — your operations management experience is relevant','Weak point: further from the dissertation than the Marketing post'],
    eligibility:['90 credits in business administration or equivalent, including independent work of at least 15','A master’s-level degree, or 240 credits with 60 at that level'],
    tips:['Contact: Torkild Thanem, torkild.thanem@sbs.su.se','Most of the Marketing application can be reused']},
  lundmedia:{about:'One salaried, full-time PhD position for four years, extendable to five with up to 20% departmental work. Reference PA2026/3489.',
    fit:['Greenwashing works as a strategic-communication project','Your language and translation background is relevant'],
    eligibility:['30 master’s-level credits in media and communication, or equivalent such as strategic communication — the main hurdle','An independent research project of at least 15 master’s-level credits'],
    tips:['Contact: Cecilia Cassinger, cecilia.cassinger@iko.lu.se','Latest deadline of the Swedish group, so do the Stockholm ones first']},
  seville:{about:'Admission to a PhD without a salary or scholarship. The second round opens only for programmes that still have places.',
    fit:['A fallback if the funded positions fail','Weak point: you must show your own funds'],
    eligibility:['Degrees from outside the European Higher Education Area need prior authorisation and accreditation certificates','Foreign documents must be legalised and officially translated'],
    tips:['Since August 2026 Spain gives PhD students a research residence permit instead of a student stay','Contact: admisiondoctorado_icc@us.es','Provisional results on 12 March, with corrections until 22 March']},
  lorca:{about:'Scholarship for a master’s at a public university in Andalusia. The 2026 call covered up to 60 credits of tuition, plus lodging and meals depending on the university. The 2027-28 call is not published yet.',
    fit:['Your average is well above the 7.5 minimum of the 2026 call','Weak point: a second master’s, when the one you have can already open a PhD'],
    eligibility:['Rules below are from the 2026 call; check the new one','Average between 7.5 and 10 after conversion','Legal residence outside Spain','No earlier scholarship for postgraduate study at a public Andalusian university'],
    tips:['Dates are estimates: the 2026 call ran from 27 March to 8 April','Contact your home university early, but ask for the letter close to the date']},
  cargolux:{about:'Permanent, full-time role at the airline’s headquarters, on rotating shifts. Posted 13 December 2026.',
    fit:['Your airport operations and load-control experience meets the five years they ask for','Weak point: sponsorship is not mentioned anywhere'],
    eligibility:['At least five years in aviation operations, flight support or permits','Secondary education diploma or higher','Excellent English; other languages are an advantage'],
    tips:['The form asks if you hold a Luxembourg work permit — settle that question first','AIMS or LIDO flight-planning experience is an advantage']},
  airservices:{about:'For qualified air traffic controllers only. Work visa (subclass 482), a relocation package and a possible path to permanent residence. Training takes one to three months.',
    fit:['One of the few openings found that states sponsorship in the advert'],
    eligibility:['At least five years of civilian operational experience','Controller work within the last six months','Current rating and endorsement','English at level 6 — a level 5 falls short','CASA Class 3 medical, or willing to obtain it'],
    tips:['Do not send a second application within 12 months, so get the first one right','Ask about the English level before booking a test']}
};

/* Focus list + fit notes for two opportunities that were already in the app. */
const SEED_PATCH={
  rsm:{focus:true,loc:['Rotterdam','Rotterdam, Netherlands'],prio:['md','hi'],
    fit:['Corporate misconduct, corporate communication and sustainability are named topics — the closest match to your greenwashing dissertation','You choose your own topic and supervisors','Weak point: very competitive, and it prefers business/economics backgrounds with research-method experience']},
  mfleet:{focus:true,loc:['Pau / Navarra / Porto','France, Spain, Portugal, Germany, Croatia'],prio:['md','hi'],
    fit:['Transport, logistics and sustainability: your airport operations plus your MSc','Weak point: a second master’s, and only worth accepting with the scholarship']}
};
const SEED_V=3;
/* Deliver newer seed content to saved data exactly once. Keeps edits, ticks and deletions. */
function migrateSeed(st){
  if(!st || !Array.isArray(st.items)) return false;
  const from=st.seedV||1;
  if(from>=SEED_V) return false;
  if(from<2) for(const o of st.items){
    const p=SEED_PATCH[o.id]; if(!p) continue;
    o.focus=true;
    if(!(o.fit&&o.fit.length)) o.fit=p.fit.slice();
    if(o.loc===p.loc[0]) o.loc=p.loc[1];
    if(o.prio===p.prio[0]) o.prio=p.prio[1];
  }
  const fresh=new Set(SEED.filter(x=>x.since>from).map(x=>x.id));   // only what this device has not had yet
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

