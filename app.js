'use strict';
const KEY='reign.training.v1';
const $=s=>document.querySelector(s);
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>new Date(s+'T12:00:00');
const today=()=>key(new Date());
const add=(s,n)=>{let d=parse(s);d.setDate(d.getDate()+n);return key(d)};
const diff=(a,b)=>Math.round((Date.UTC(...a.split('-').map((v,i)=>+v-(i===1?1:0)))-Date.UTC(...b.split('-').map((v,i)=>+v-(i===1?1:0))))/86400000);
const monday=s=>add(s,-((parse(s).getDay()+6)%7));
const month=s=>s.slice(0,7);
const moveMonth=(s,n)=>{let [y,m]=s.split('-').map(Number),d=new Date(y,m-1+n,1,12);return key(d).slice(0,7)};
const fmt=(s,opts={weekday:'long',month:'long',day:'numeric'})=>parse(s).toLocaleDateString('en-US',opts);
const monthTitle=s=>fmt(s+'-01',{month:'long',year:'numeric'});
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(parse(s))&&key(parse(s))===s;
const dateTime=new Date();
const defaultState=()=>({version:1,app:'reign',start:'2026-12-28',days:{},metrics:{},goals:{},hydration:{},nutrition:{},clothing:{},settings:{intensity:'medium',waterTarget:128,hideWeight:false}});
let state=defaultState(),storageOK=true;
try{const saved=localStorage.getItem(KEY);if(saved){const p=JSON.parse(saved);if(p.app==='reign'&&p.version===1&&p.days&&p.metrics&&p.goals&&validDate(p.start))state=p;}}catch{storageOK=false}
function save(silent=true){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true}catch{storageOK=false;if(!silent)toast('Could not save on this device. Export a backup now.');return false}}
let toastTimer;
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}
let tab='training',selected=today()<state.start&&diff(state.start,today())<=7?state.start:today(),calMonth=month(selected),progressMonth=month(selected),waterDate=today();
const e=(id,name,sets,target,unit='Reps',weight='Weight (lb)')=>({id,name,sets,target,unit,weight});
const A=[
 e('squat','Sit-to-stand / light goblet squat',2,'8–10 reps'),
 e('chest','Dumbbell bench press',2,'8–10 reps'),
 e('pulldown','Lat pulldown',2,'8–10 reps'),
 e('hinge','Light dumbbell Romanian deadlift',2,'8–10 reps'),
 {...e('calfraise','Standing calf raise (supported)',2,'10–12 reps','Reps','Added (lb)'),accessory:true},
 {...e('triceps','Cable rope triceps pressdown',2,'8–10 reps'),accessory:true},
 e('deadbug','Dead bug',2,'6–8 reps / side','Reps / side','Added (lb)')
];
const B=[
 e('legpress','Light leg press / supported squat',2,'8–10 reps'),
 e('incline','Incline dumbbell press',2,'8–10 reps'),
 e('row','Seated cable row',2,'8–10 reps'),
 e('bridge','Glute bridge',2,'8–10 reps','Reps','Added (lb)'),
 {...e('lateral','Dumbbell lateral raise',2,'8–10 reps'),accessory:true},
 {...e('bicep','Dumbbell biceps curl',2,'8–10 reps'),accessory:true},
 e('birddog','Bird dog',2,'6–8 reps / side','Reps / side','Added (lb)'),
 {...e('pullup','Assisted pull-ups (optional)',1,'3–5 reps','Reps','Assist (lb)'),optional:true}
];
const MOB=[
['catcow','Cat–cow','8–10 slow reps','Move gently through spinal flexion and extension.'],
['openbook','Open-book rotation','6 / side','Side-lying, rotate upper back; keep knees stacked.'],
['hipflexor','Half-kneeling hip flexor stretch','30 sec / side','Tuck pelvis gently, shift forward without arching.'],
['hamstring','Supine hamstring stretch','30 sec / side','Use a strap or towel; keep your knee soft.'],
['calf','Wall calf stretch','30 sec / side','Keep heel down and back knee comfortable.'],
['pec','Doorway chest stretch','30 sec / side','Step gently forward; keep shoulders relaxed.'],
['ankle','Ankle rocks','10 / side','Knee moves forward over toes with heel down.'],
['glute','Figure-four stretch','30 sec / side','Lie on your back and draw the legs toward you.']
];
const C=[
 e('stepup','Low step-up (supported)',2,'6–8 reps / side','Reps / side','Weight (lb)'),
 e('shoulder','Seated dumbbell shoulder press',2,'8–10 reps'),
 e('supportedrow','Chest-supported dumbbell row',2,'8–10 reps'),
 e('legcurl','Seated or lying hamstring curl',2,'8–10 reps'),
 {...e('chestmachine','Machine chest press',2,'8–10 reps'),accessory:true},
 {...e('hammer','Dumbbell hammer curl',2,'8–10 reps'),accessory:true},
 e('corepress','Standing cable Pallof press',2,'6–8 reps / side','Reps / side','Weight (lb)')
];
// Alternatives use their own exercise IDs, weights and difficulty history.
const VARIANTS={
 chest:[{...e('barbellbench','Barbell bench press',2,'8–10 reps','Reps','Total bar + plates (lb)'),progression:true},{...e('chestmachineA','Machine chest press (A)',2,'8–10 reps'),easier:true}],
 incline:[{...e('inclinemachine','Incline machine chest press',2,'8–10 reps'),easier:true}],
 row:[{...e('supportedmachineB','Chest-supported machine row',2,'8–10 reps'),easier:true}],
 shoulder:[{...e('shouldermachine','Machine shoulder press',2,'8–10 reps'),easier:true}],
 stepup:[{...e('legpressC','Light leg press (C)',2,'8–10 reps'),easier:true}]
};
const MODES={
 easy:{label:'Foundation',description:'Repeat comfortable sets; reduce effort if needed.',fraction:0,repStep:0,minRating:0},
 medium:{label:'Steady',description:'Optional reps, load progression and exercise alternatives from logged performance.',fraction:.02,repStep:1,minRating:2}
};

const hiddenWeight=()=>state.settings?.hideWeight===true;
const RATING_LABELS=['Very easy','Comfortable','Challenging','Hard','Too hard'];
const RATING_NOTES=['Very light effort','Several good reps left','Ease back if breathing is strained','Reduce effort next time','Stop, recover and discuss symptoms with your clinician'];
function mode(){return state.settings?.intensity==='medium'?'medium':'easy'}
function validRating(r){return Number.isInteger(r)&&r>=1&&r<=5}
const TYPES={
 A:{name:'Full body A',short:'Full A',desc:'Squat · push · pull · hinge · core',mins:55,ex:A},
 B:{name:'Full body B',short:'Full B',desc:'Legs · press · row · glutes · core',mins:55,ex:B},
 C:{name:'Full body C',short:'Full C',desc:'Step-ups · shoulder press · row · hamstrings · core',mins:55,ex:C},
 walk:{name:'Cardio & stretch A',short:'Walk',desc:'Easy treadmill walk · gentle stretching',mins:30,cardio:'Treadmill walk'},
 bike:{name:'Cardio & stretch B',short:'Bike',desc:'Easy stationary bike · gentle stretching',mins:30,cardio:'Stationary bike'},
 mobility:{name:'Gentle recovery',short:'Recover',desc:'Optional gentle movement if comfortable',mins:15},
 rest:{name:'Rest day',short:'Rest',desc:'Recovery is part of training. Take the day off whenever you need.',mins:0}
};
function weekN(d){return Math.max(0,Math.floor(diff(monday(d),monday(state.start))/7))}
function planned(d){if(d<state.start)return 'rest';const i=(parse(d).getDay()+6)%7;return ['A','walk','B','bike','C','rest','rest'][i]}
const isStrength=t=>['A','B','C'].includes(t);
const isCardio=t=>['walk','bike'].includes(t);
function type(d){return Object.hasOwn(TYPES,state.days[d]?.override)?state.days[d].override:planned(d)}
function migrateV2(p){
 p.settings??={};
 if(!p.upgradeV4){p.settings.hideWeight=false;p.settings.intensity='medium';p.upgradeV4=true;}
 delete p.settings.cleared;
 p.nutrition??={};
 for(const day of Object.values(p.days||{})){
  if(day.readiness==='symptoms')day.readiness='rest';
  for(const ss of Object.values(day.sessions||{})){
   if(ss.readiness==='symptoms')ss.readiness='rest';
   if(ss.symptoms==='yes'&&!day.readiness)day.readiness='rest';
  }
 }
 for(const day of Object.values(p.days||{})){
  for(const ss of Object.values(day.sessions||{})){
   if(!Array.isArray(ss.saunaRounds)&&(ss.sauna||Number(ss.saunaMinutes)>0)){
    ss.sauna=true;ss.saunaRounds=[{start:'',minutes:Number(ss.saunaMinutes)>0?Number(ss.saunaMinutes):''}];delete ss.saunaMinutes;
   }
   for(const round of ss.saunaRounds||[]){if(round.start===undefined&&round.time!==undefined)round.start=round.time;if(round.start===undefined)round.start='';delete round.time;}
  }
 }
 if(p.scheduleVersion===2)return p;
 for(const day of Object.values(p.days||{})){
  const sessions=Object.values(day.sessions||{});
  if(!sessions.length||sessions.every(x=>!Object.keys(x||{}).some(k=>k!=='exercises'&&k!=='mob'||k==='exercises'&&Object.keys(x.exercises||{}).length||k==='mob'&&Object.keys(x.mob||{}).length)))delete day.override;
 }
 p.scheduleVersion=2;return p;
}
state=migrateV2(state);save();
function session(d,t=type(d),create=false){if(!create)return state.days[d]?.sessions?.[t]||{};const day=state.days[d]??=( {sessions:{}} );day.override??=t;day.sessions??={};return day.sessions[t]??={exercises:{},mob:{}}}
function existing(d){return session(d)}
function complete(d){return !!existing(d).complete}
function readiness(d){const day=state.days[d],s=existing(d),v=day?.readiness||s.readiness||'';return v==='symptoms'?'rest':Object.hasOwn(READY,v)?v:''}
const READY={
 good:{name:'Feeling good',label:'Full session',sets:2,cardio:'10–20 min',time:'50–60 min',strengthTime:'40 min',text:'Seven movements, two comfortable sets each. Begin with lighter loads and leave several reps in reserve.'},
 okay:{name:'A little tired',label:'Easier session',sets:2,cardio:'5–15 min',time:'35–45 min',strengthTime:'25 min',text:'Two easy sets on the main movements, one set on the extra movements. Use lighter weights and the lower rep target.'},
 tired:{name:'Low energy / sore',label:'Light session',sets:1,cardio:'5–10 min or rest',time:'20–30 min',strengthTime:'10 min',text:'One easy set on each of the five main movements. Skip the extras and take longer rests if needed.'},
 rest:{name:'Rest day',label:'Recovery day',sets:0,cardio:'No cardio',time:'Rest',strengthTime:'Rest',text:'Take the day off and recover. No need to make up missed workouts.'},
 '':{name:'Not answered',label:'Choose how you feel',sets:1,cardio:'Optional easy movement',time:'Plan preview',strengthTime:'10 min',text:'Choose your energy level to see today’s plan. The preview shows the light version.'}
};
function profile(d){return READY[readiness(d)]||READY['']}
function plannedSetCount(d,ex){
 const r=readiness(d);
 // Good: full seven movements; easier: accessories have one set; low: only five main exercises.
 if(r==='rest')return 0;
 if(ex.optional)return r==='good'?Math.min(1,ex.sets):0;
 if(ex.accessory)return r==='good'?ex.sets:r==='okay'?1:0;
 return Math.min(ex.sets,profile(d).sets);
}
function catalog(t){return (TYPES[t]?.ex||[]).flatMap(x=>[x,...(VARIANTS[x.id]||[])])}
function slotFor(t,id){return (TYPES[t]?.ex||[]).find(x=>x.id===id||(VARIANTS[x.id]||[]).some(v=>v.id===id))}
function hasExerciseLog(s,id){return !!(validRating(s.ratings?.[id])||s.exercises?.[id]?.some(r=>r.done||finiteEntry(r.reps)||finiteEntry(r.weight)))}
function chosenExercise(d,base){
 const ss=existing(d),options=[base,...(VARIANTS[base.id]||[])],logged=options.filter(x=>hasExerciseLog(ss,x.id));
 if(logged.length)return logged.find(x=>x.id===ss.exerciseChoices?.[base.id])||logged[0];
 const chosen=options.find(x=>x.id===ss.exerciseChoices?.[base.id]);
 return chosen?.progression&&readiness(d)!=='good'?base:chosen||base;
}
function routineExercises(d,p=TYPES[type(d)]){
 const ss=existing(d);
 return (p.ex||[]).flatMap(base=>{const active=chosenExercise(d,base),other=[base,...(VARIANTS[base.id]||[])].filter(x=>x.id!==active.id&&hasExerciseLog(ss,x.id));return [active,...other]});
}
function displayExercises(d,p){const s=existing(d);return routineExercises(d,p).filter(x=>s.complete&&d<today()?!!(s.exercises?.[x.id]?.length||s.ratings?.[x.id]):plannedSetCount(d,x)>0||s.exercises?.[x.id]?.length||s.ratings?.[x.id])}
function sessionTime(d,t){const r=readiness(d);if(r==='rest'||!r)return profile(d).time;if(isStrength(t))return profile(d).time;return r==='good'?'25–45 min':r==='okay'?'20–40 min':'15–30 min'}
function rowCount(d,ex){const s=existing(d),n=s.exercises?.[ex.id]?.length||0;return Math.min(3,s.complete&&d<today()?n:Math.max(n,plannedSetCount(d,ex)))}
function scaledTarget(d,ex){const {low,high}=targetRange(ex),side=ex.unit==='Reps / side'?' / side':'';const r=readiness(d);if(r==='rest')return 'Saved sets';if(r==='good')return ex.target;if(r==='okay')return low+' reps'+side;return Math.max(1,low-2)+'–'+low+' reps'+side}
function setEntry(d,ex,i){const ss=session(d,type(d),true);ss.exercises??={};const arr=ss.exercises[ex]??=[];while(arr.length<=i)arr.push({});return arr[i]??=( {})}
function setCount(d,ex){return Array.from({length:rowCount(d,ex)},(_,i)=>!!existing(d).exercises?.[ex.id]?.[i]?.done).filter(Boolean).length}
function checkAll(d,ex){const n=rowCount(d,ex);const now=setCount(d,ex)!==n;for(let i=0;i<n;i++)setEntry(d,ex.id,i).done=now;save(false);render()}
function metricRecords(filter=''){return Object.keys(state.metrics).filter(x=>x.startsWith(filter)&&Object.values(state.metrics[x]||{}).some(v=>v!==''&&v!=null)).sort()}
function latestMetric(field,filter=''){const x=metricRecords(filter).filter(d=>state.metrics[d][field]!==''&&state.metrics[d][field]!=null).at(-1);return x?{date:x,value:state.metrics[x][field]}:null}
function weeklyDates(d){const start=monday(d);return Array.from({length:7},(_,i)=>add(start,i))}
function monthDates(m){const first=m+'-01';const start=monday(first);return Array.from({length:42},(_,i)=>add(start,i))}
function checkedSessions(filter=''){return Object.keys(state.days).filter(d=>d.startsWith(filter)&&complete(d)).sort()}
function hasData(d){const x=existing(d);return !!(x.complete||x.skipped||x.notes||Object.values(x.ratings||{}).some(validRating)||x.minutes||x.distance||x.rpe||x.sessionMinutes||x.sauna||x.saunaRounds?.length||x.saunaMinutes||x.cardioActivity||x.symptoms||x.readiness||x.mob&&Object.values(x.mob).some(Boolean)||x.exercises&&Object.values(x.exercises).some(rows=>Array.isArray(rows)&&rows.some(s=>s.done||s.reps!==''&&s.reps!=null||s.weight!==''&&s.weight!=null)))}
function phase(d){const n=weekN(d)+1;if(diff(d,state.start)<0)return 'Preparation';return n<=4?'Find your rhythm':n<=8?'Build consistency':'Strong on your terms'}
function previous(d,id){const ds=Object.keys(state.days).filter(x=>x<d).sort().reverse();for(const date of ds){for(const ss of Object.values(state.days[date]?.sessions||{})){const list=ss.exercises?.[id];if(Array.isArray(list)){let sets=list.filter(s=>s.weight!==''&&s.weight!=null||s.reps!==''&&s.reps!=null);if(sets.length&&id==='pullup')return fmt(date,{month:'short',day:'numeric'})+': '+sets.map(r=>(r.reps??'—')+' reps · '+pullLabel(r)).join(', ');if(sets.length)return fmt(date,{month:'short',day:'numeric'})+': '+sets.map(s=>[s.weight!==''&&s.weight!=null?s.weight+' lb':null,s.reps!==''&&s.reps!=null?s.reps:null].filter(v=>v!=null).join(' × ')).join(', ');}}}return ''}

// Use rated, completed working sets only. An unrated or incomplete latest session
// can never trigger an increase. Log the same exercise variation/equipment consistently.
function targetRange(ex){
  const a=String(ex.target).match(/\d+/g)?.map(Number)||[8];
  return {low:a[0],high:a[1]||a[0],seconds:ex.unit==='Seconds'};
}
function exerciseHistory(d,id,includeCurrent=false){
  const out=[];
  const dates=Object.keys(state.days).filter(x=>includeCurrent?x<=d:x<d).sort().reverse();
  for(const date of dates){
    const day=state.days[date];
    const t=type(date);
    const ss=day.sessions?.[t];
    if(!ss)continue;
    const rows=ss.exercises?.[id]||[];
    const rated=ss.ratings?.[id];
    if(!rows.length&&!validRating(rated))continue;
    // Ignore a truly empty planning stub.
    if(!validRating(rated)&&!rows.some(r=>r.done||r.reps!==''&&r.reps!=null||r.weight!==''&&r.weight!=null))continue;
    out.push({date,rows,rating:validRating(rated)?rated:null,type:t,symptoms:ss.symptoms,readiness:ss.readiness,complete:!!ss.complete});
  }
  return out;
}
const finiteEntry=v=>v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=0;
function summarizeExercise(rec,ex){
  if(!rec)return null;
  const isBody=['deadbug','birddog','bridge','calfraise'].includes(ex.id),assist=ex.id==='pullup';
  const performed=rec.rows.filter(r=>r.done&&finiteEntry(r.reps)&&Number(r.reps)>0&&(finiteEntry(r.weight)||isBody));
  if(!performed.length)return null;
  const loads=performed.map(r=>finiteEntry(r.weight)?Number(r.weight):0);
  const load=assist?Math.max(...loads):Math.min(...loads);
  const reps=Math.floor(Math.min(...performed.map(r=>Number(r.reps))));
  const plannedSets=ex.sets;
  const all=performed.length>=plannedSets&&performed.length===rec.rows.length&&rec.rows.every(r=>r.done);
  return {load,reps,all,uniform:loads.every(x=>x===load),rating:rec.rating,date:rec.date,assist,isBody};
}
function easyPair(ex,history,top=false){
 const a=summarizeExercise(history[0],ex),b=summarizeExercise(history[1],ex),high=targetRange(ex).high;
 return !!(a&&b&&history[0].complete&&history[1].complete&&history[0].readiness==='good'&&history[1].readiness==='good'&&history[0].symptoms!=='yes'&&history[1].symptoms!=='yes'&&a.all&&b.all&&a.uniform&&b.uniform&&validRating(a.rating)&&validRating(b.rating)&&a.rating<=2&&b.rating<=2&&a.load===b.load&&(!top||a.reps>=high&&b.reps>=high));
}
function nextSuggestion(ex,history,intensity=mode()){
 if(ex.id==='pullup')return nextPullupSuggestion(ex,history,intensity);
 const last=summarizeExercise(history[0],ex);if(!last)return null;
 const {low,high,seconds}=targetRange(ex),prior=summarizeExercise(history[1],ex);
 let {load,reps,rating,isBody}=last,kind='hold',reason='Repeat a comfortable working target, or choose less effort.';reps=Math.min(reps,high);
 const symptom=history[0]?.symptoms==='yes'||['rest','symptoms'].includes(history[0]?.readiness);
 if(symptom)return null;
 if(validRating(rating)&&rating>=3){
  kind='reduce';load=isBody?0:Math.max(0,Math.floor(load*.9*2)/2);reps=Math.min(low,reps);
  reason='Ease back. Keep breathing comfortably; never strain or push through symptoms.';
 }else if(!validRating(rating)||!last.all||!last.uniform){reason='Keep this as a baseline; complete and rate comparable working sets before considering changes.';reps=Math.min(reps,high)}
 else if(intensity==='medium'&&easyPair(ex,history)){
  if(reps<high){reps+=1;kind='increase';reason='Two comfortable, completed sessions. One extra controlled rep is optional if still comfortable and within your clinician’s exercise guidance.'}
  else if(!isBody&&easyPair(ex,history,true)){kind='increase';reps=Math.min(reps,high);reason='Both completed sessions reached the top of the rep range comfortably at the same load. Repeat this target, or consider the smallest available weight increment with lower reps only if appropriate under your clinician’s guidance. No automatic increase.'}
 }
 return {load,reps,kind,reason,rating,date:last.date,seconds,isBody};
}
// Exercise changes are suggestions only. They must be accepted before any sets or ratings are logged.
function offeredVariant(d,x){
 const base=slotFor(type(d),x.id),ss=existing(d),r=readiness(d);
 if(!base||!VARIANTS[base.id]||ss.complete||!['good','okay'].includes(r)||[base,...VARIANTS[base.id]].some(v=>hasExerciseLog(ss,v.id)))return null;
 if(x.id!==base.id)return {target:base,reason:'Return to your original exercise if you prefer. Your past records stay separate.'};
 if(ss.exerciseChoices?.[base.id]===base.id)return null;
 const hist=exerciseHistory(d,base.id),last=summarizeExercise(hist[0],base);
 // Hard recent efforts favor a supported machine variation, not more intensity.
 if(last&&validRating(last.rating)&&last.rating>=3){
  const alt=VARIANTS[base.id].find(v=>v.easier);
  if(alt)return {target:alt,reason:'Your last working sets were challenging. A supported alternative may be more comfortable. Start with a fresh, easy baseline.'};
 }
 const prog=VARIANTS[base.id].find(v=>v.progression);
 if(prog&&r==='good'&&mode()==='medium'){
  const recent=exerciseHistory(d,prog.id)[0],summary=summarizeExercise(recent,prog);
  if(summary&&recent.complete&&recent.readiness==='good'&&recent.symptoms!=='yes'&&summary.all&&validRating(summary.rating)&&summary.rating<=2&&(!hist[0]||recent.date>hist[0].date))return {target:prog,reason:'Your last barbell session was comfortable. Continue with the barbell if you prefer.'};
  if(easyPair(base,hist,true)&&(!recent||recent.date<hist[0].date))return {target:prog,reason:'Two completed dumbbell sessions reached the top of the rep range comfortably at the same load. If appropriate for you, try a light barbell with a spotter or safeties. Log a new baseline; do not convert dumbbell loads.'};
 }
 return null;
}
function variantMarkup(d,x,loggedOnly){
 if(loggedOnly)return '';
 const opt=offeredVariant(d,x);
 if(!opt){
  if(x.id==='chest'&&!existing(d).complete&&!hasExerciseLog(existing(d),x.id)&&readiness(d)==='good'&&mode()==='medium')return '<p class="small muted variant-note">Barbell bench press can be offered after two comparable completed, easy-rated sessions at the top of the rep range.</p>';
  return '';
 }
 return '<div class="variant-card"><div class="profile-line"><div class="exercise-heading"><strong>'+h(opt.target.name)+'</strong>'+exerciseReference(opt.target.id,opt.target.name)+'</div><span class="tag">Exercise option</span></div><p class="small muted">'+h(opt.reason)+'</p>'+btn('Use this exercise','choose-variant','ghost full',x.id+':'+opt.target.id)+'</div>';
}
function suggestionMarkup(ex,rec,heading){
  if(!rec||!readiness(selected)||readiness(selected)==='rest')return '';
  if(readiness(selected)!=='good'){
   const {low}=targetRange(ex);
   if(ex.id==='pullup')return '';
   rec={...rec,kind:'reduce',load:rec.isBody?0:Math.max(0,Math.floor(rec.load*.9*2)/2),reps:Math.min(rec.reps,readiness(selected)==='tired'||!readiness(selected)?Math.max(1,low-2):low),reason:'Lighter day: use a comfortable load at or below this reference. Stop if symptoms occur.'};
  }
  const load=rec.assistanceLabel??(rec.assist?(rec.load===0?'Body weight (no assistance)':rec.load+' lb assistance'):rec.load===0?(rec.isBody?'Body weight':'No added load / same setup'):rec.load+' lb');
  const effort=rec.reps+(rec.seconds?' sec':ex.unit==='Reps / side'?' reps / side':' reps');
  const glyph=rec.kind==='increase'?'↗':rec.kind==='reduce'?'↘':'→';
  return '<div class="coach-tip '+rec.kind+'"><div class="coach-head"><span>'+h(heading)+'</span><span class="coach-mode">'+h(MODES[mode()].label)+'</span></div><strong>'+glyph+' '+h(load)+' × '+h(effort)+'</strong><div class="coach-meta">Per working set · Based on '+h(fmt(rec.date,{month:'short',day:'numeric'}))+(validRating(rec.rating)?' · Difficulty '+rec.rating+'/5':' · Unrated')+'</div><p>'+h(rec.reason)+'</p></div>';
}
function ratingMarkup(d,ex){
 const r=existing(d).ratings?.[ex.id],valid=validRating(r);
 const row='<div class="rating-panel"><div class="rating-head"><span>Exercise difficulty</span><strong>'+ (valid?r+'/5 · '+RATING_LABELS[r-1]:'Not rated')+'</strong></div><div class="rating-options" role="group" aria-label="'+h(ex.name+' difficulty, 1 to 5')+'">'+RATING_LABELS.map((name,i)=>'<button type="button" class="rating-button '+(r===i+1?'chosen':'')+'" aria-pressed="'+(r===i+1)+'" aria-label="'+(i+1)+' — '+h(name)+'" title="'+h(RATING_NOTES[i])+'" data-action="rate-exercise" data-value="'+ex.id+':'+(i+1)+'">'+(i+1)+'</button>').join('')+'</div><div class="rating-caption"><span>Very easy</span><span>Too hard</span></div><div class="small muted">'+(valid?h(RATING_NOTES[r-1]):'Rate how the working sets felt after you finish.')+'</div></div>';
 const history=exerciseHistory(d,ex.id,true);
 const rec=valid&&history[0]?.date===d?nextSuggestion(ex,history):null;
 return row+(rec?suggestionMarkup(ex,rec,'Next-session suggestion'):valid?'<div class="small muted coach-unavailable">'+'Suggestions require logged sets and a difficulty rating.'+'</div>':'');
}
function suggestionSettings(){
 return '<div class="settings-row"><h3>Progression preference</h3><div class="mode-grid" role="group" aria-label="Progression preference">'+Object.entries(MODES).map(([id,m])=>'<button type="button" class="mode-card '+(id===mode()?'chosen':'')+'" aria-pressed="'+(id===mode())+'" data-action="set-intensity" data-value="'+id+'"><strong>'+h(m.label)+(id===mode()?' ✓':'')+'</strong><span>'+h(m.description)+'</span></button>').join('')+'</div><p class="small muted">Feeling good never means you have to push harder. Steady uses two comparable completed easy sessions to offer an extra rep, an optional smallest load increase, or a suitable exercise variation. Challenging sets suggest easing back. Changes are optional and the daily check-in takes priority.</p></div>';
}
const PULL_METHODS={strict:'Strict (unassisted)',band:'Band-assisted',machine:'Machine-assisted',other:'Other assisted'};
const BANDS={yellow:['Yellow','#ecd35f'],red:['Red','#e36565'],black:['Black','#111111'],purple:['Purple','#b785e5'],green:['Green','#73ce8a'],blue:['Blue','#73adf5'],orange:['Orange','#ea9855'],gray:['Gray','#a2a5a6'],white:['White','#f5f5f5'],pink:['Pink','#ef98c3'],other:['Other / multiple','#93979a']};
const FITS=['Very tight','Snug','Comfortable','Loose','Very loose'];
function pullMethod(r){
 if(Object.hasOwn(PULL_METHODS,r?.assistMethod))return r.assistMethod;
 return finiteEntry(r?.weight)&&Number(r.weight)>0?'legacy':'unknown';
}
function bandLabel(r){
 if(r?.band==='other'&&r.bandNote)return String(r.bandNote);
 return BANDS[r?.band]?.[0]||'Unspecified color';
}
function bandDot(r){const color=pullMethod(r)==='band'?BANDS[r?.band]?.[1]:null;return color?'<span class="band-dot" style="background:'+color+'" aria-hidden="true"></span>':''}
function pullLabel(r){
 const m=pullMethod(r);
 if(m==='strict')return 'Strict — no assistance';
 if(m==='band')return bandLabel(r)+' band · assisted';
 if(m==='machine')return finiteEntry(r.weight)?Number(r.weight)+' lb machine assist':'Machine-assisted';
 if(m==='other')return finiteEntry(r.weight)&&Number(r.weight)>0?Number(r.weight)+' lb other assistance':'Other assisted';
 if(m==='legacy')return Number(r.weight)+' lb assisted (legacy)';
 return 'Assistance not specified';
}
function pullSetup(r){const m=pullMethod(r);return m==='band'?'band:'+String(r.band||'')+':'+String(r.bandNote||''):m==='machine'||m==='legacy'?m+':'+(finiteEntry(r.weight)?Number(r.weight):''):m}
function pullSummary(rec,ex){
 if(!rec)return null;
 const rows=rec.rows.filter(r=>r.done&&finiteEntry(r.reps)&&Number(r.reps)>0);
 if(!rows.length)return null;
 const first=rows[0],method=pullMethod(first),reps=Math.floor(Math.min(...rows.map(r=>Number(r.reps))));
 const uniform=rows.every(r=>pullSetup(r)===pullSetup(first)),all=rows.length>=(weekN(rec.date)<2?Math.min(ex.sets,2):ex.sets)&&rows.length===rec.rows.length&&rec.rows.every(r=>r.done);
 const identified=method!=='unknown'&&(method!=='band'||Object.hasOwn(BANDS,first.band)&&(first.band!=='other'||String(first.bandNote||'').trim()))&&(method!=='machine'||finiteEntry(first.weight));
 return {first,method,reps,all,uniform,identified,rating:rec.rating,date:rec.date};
}
function nextPullupSuggestion(ex,history,intensity=mode()){
 const last=pullSummary(history[0],ex);if(!last||history[0]?.symptoms==='yes'||['rest','symptoms'].includes(history[0]?.readiness))return null;
 let reps=Math.min(last.reps,targetRange(ex).high),kind='hold',assistanceLabel=last.uniform?pullLabel(last.first):'Same assistance setup(s)',reason='Keep the same comfortable assistance. This movement is optional.';
 if(validRating(last.rating)&&last.rating>=3){kind='reduce';reps=Math.max(1,Math.min(2,last.reps));assistanceLabel='More assistance or skip';reason='Avoid straining. Substitute the pulldown or skip if this is not comfortable.'}
 return {load:0,reps,kind,reason,rating:last.rating,date:last.date,seconds:false,assist:true,assistanceLabel};
}
function pullupRow(r,i,meta){
 const method=pullMethod(r),selection=Object.hasOwn(PULL_METHODS,r.assistMethod)?r.assistMethod:'';
 let detail='';
 if(method==='band'){
   detail='<label class="field-wrap pull-band"><span class="field-label">Band color '+bandDot(r)+'</span><select data-field="pull-band" '+meta+' aria-label="Pull-up band color, set '+(i+1)+'"><option value="">Select color</option>'+Object.entries(BANDS).map(([k,v])=>'<option value="'+k+'" '+(r.band===k?'selected':'')+'>'+h(v[0])+'</option>').join('')+'</select></label>';
   if(r.band==='other')detail+='<label class="field-wrap pull-extra"><span class="field-label">Band description (optional)</span>'+input('text','pull-bandnote',r.bandNote,'Color / combined bands',meta+' maxlength="80"')+'</label>';
 }else if(method==='machine'||method==='other'||method==='legacy'){
   detail='<label class="field-wrap"><span class="field-label">Assistance (lb)'+(method==='other'?' · optional':'')+'</span>'+num('weight',r.weight,'—',meta+' aria-label="Pull-up assistance, set '+(i+1)+'"')+'</label>';
 }
 return '<div class="pullup-set"><div class="pullup-setline"><span class="set-label">Set '+(i+1)+'</span><label class="field-wrap"><span class="field-label">Reps</span>'+num('reps',r.reps,'—',meta+' aria-label="Pull-ups set '+(i+1)+' reps"')+'</label>'+check('setdone',r.done,'Complete pull-up set '+(i+1),meta)+'</div><div class="form-grid assist-grid"><label class="field-wrap"><span class="field-label">Pull-up type</span><select data-field="pull-method" '+meta+' aria-label="Pull-up type, set '+(i+1)+'"><option value="">'+(method==='legacy'?'Legacy assisted (lb)':'Choose type')+'</option>'+Object.entries(PULL_METHODS).map(([k,v])=>'<option value="'+k+'" '+(selection===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+detail+'</div></div>';
}
function pullupStats(m){
 const entries=[];
 for(const d of Object.keys(state.days).filter(x=>x.startsWith(m)).sort().reverse()){
   for(const [t,s] of Object.entries(state.days[d].sessions||{})){
     for(const [i,r] of (s.exercises?.pullup||[]).entries())if(r.done&&finiteEntry(r.reps)&&Number(r.reps)>0)entries.push({...r,date:d,i,method:pullMethod(r)});
   }
 }
 const strict=entries.filter(r=>r.method==='strict'),assisted=entries.filter(r=>['band','machine','other','legacy'].includes(r.method)),unknown=entries.filter(r=>r.method==='unknown');
 const best=strict.length?Math.max(...strict.map(r=>Number(r.reps))):null;
 const bestAssisted=assisted.length?assisted.reduce((a,b)=>Number(a.reps)>=Number(b.reps)?a:b):null;
 const total=rows=>rows.reduce((n,r)=>n+Number(r.reps),0);
 return section('Pull-up progress · '+h(monthTitle(m)),'<div class="stats performance-stats pull-stats">'+stat('BEST STRICT SET',best??'—','Unassisted reps')+stat('STRICT REPS',total(strict),'Completed sets')+stat('ASSISTED REPS',total(assisted),'Completed sets')+'</div>'+(bestAssisted?'<div class="benchmark-row"><div><span>Best assisted set this month</span><strong>'+bandDot(bestAssisted)+h(pullLabel(bestAssisted))+'</strong></div><div class="right"><strong>'+h(bestAssisted.reps)+' reps</strong></div></div>':'')+'<p class="small muted">Only sets explicitly marked strict count toward unassisted pull-up progress. Assisted reps are tracked separately.'+(unknown.length?' '+unknown.length+' older set(s) are unclassified; edit their pull-up type in Training.':'')+'</p>'+(entries.length?entries.slice(0,15).map(r=>'<button class="history-row pull-history" data-action="goto" data-value="'+r.date+'"><div><strong>'+bandDot(r)+h(pullLabel(r))+'</strong><small>'+h(fmt(r.date,{month:'short',day:'numeric'}))+' · Set '+(r.i+1)+'</small></div><strong>'+h(r.reps)+' reps</strong></button>').join(''):'<div class="empty">No completed pull-up sets logged this month.</div>'));
}
function bestStrictRecorded(m){
 const manual=metricRecords(m).filter(d=>finiteEntry(state.metrics[d]?.pullups)).map(d=>Number(state.metrics[d].pullups));
 const sets=Object.keys(state.days).filter(d=>d.startsWith(m)).flatMap(d=>Object.values(state.days[d].sessions||{}).flatMap(s=>(s.exercises?.pullup||[]).filter(r=>r.done&&pullMethod(r)==='strict'&&finiteEntry(r.reps)).map(r=>Number(r.reps))));
 const all=manual.concat(sets);return all.length?Math.max(...all):null;
}
function isMonday(d){return parse(d).getDay()===1}
function firstMonthlyMonday(m){
 const first=m+'-01',offset=(8-parse(first).getDay())%7;let d=add(first,offset);
 if(month(state.start)===m&&d<state.start){d=add(monday(state.start),isMonday(state.start)?0:7);if(month(d)!==m)d=state.start}
 return d;
}
function weightOn(d){const v=state.metrics[d]?.weight;return finiteEntry(v)&&Number(v)>0?Number(v):null}
function weighInCard(d){
 if(!isMonday(d))return '';
 const value=weightOn(d),clothesDue=d===firstMonthlyMonday(month(d));
 return '<section class="card weigh-card"><div class="card-title"><h2>Monday weigh-in</h2><span class="tag '+(value!==null?'weigh-done':'')+'">'+(value!==null?'✓ Recorded':'Weekly check-in')+'</span></div><p class="small muted">Optional: record morning weight under similar conditions, or skip the scale.</p><div class="weigh-form"><label class="field-wrap"><span class="field-label">Body weight (lb)</span><input type="number" id="mondayWeight" value="'+h(value??'')+'" min="1" step="0.1" placeholder="Enter weight" inputmode="decimal"></label>'+btn('Save weigh-in','save-weighin','primary')+'</div>'+(clothesDue?'<div class="monthly-due"><div><strong>Monthly clothing fitment</strong><div class="small muted">'+(state.clothing?.[month(d)]?'✓ Recorded this month':'Check how the same clothing fits.')+'</div></div>'+btn('Open','goto-clothing','ghost')+'</div>':'')+'</section>';
}
function mondayHistory(){
 const ds=metricRecords().filter(d=>isMonday(d)&&weightOn(d)!==null).reverse().slice(0,10);
 return section('Monday weigh-ins',ds.length?ds.map(d=>'<button class="history-row" data-action="goto" data-value="'+d+'"><span>'+h(fmt(d,{weekday:'short',month:'short',day:'numeric',year:'numeric'}))+'</span><strong>'+weightOn(d)+' lb</strong></button>').join(''):'<div class="empty">Optional weekly Monday entries will appear here.</div>');
}
function fitSelect(id,value,label){return '<label class="field-wrap"><span class="field-label">'+label+'</span><select id="'+id+'"><option value="">Select fit</option>'+FITS.map(f=>'<option value="'+h(f)+'" '+(value===f?'selected':'')+'>'+h(f)+'</option>').join('')+'</select></label>'}
function clothingCard(m){
 const r=state.clothing?.[m]||{},current=month(selected)===m?selected:month(today())===m?today():firstMonthlyMonday(m);
 const lastDay=moveMonth(m,1)+'-01',history=Object.keys(state.clothing||{}).sort().reverse().slice(0,12);
 const row=(id,label,value,ph)=>'<label class="field-wrap"><span class="field-label">'+label+'</span><input type="text" id="'+id+'" value="'+h(value||'')+'" placeholder="'+ph+'" maxlength="80"></label>';
 const list=history.length?'<h3 class="section-gap">Fitment history</h3>'+history.map(k=>{const x=state.clothing[k];return '<button class="history-row clothing-history" data-action="open-clothing-month" data-value="'+k+'"><div><strong>'+h(monthTitle(k))+'</strong><small>'+h([x.pantsSize,x.pantsFit,x.shirtSize,x.shirtFit].filter(Boolean).join(' · ')||'Notes saved')+'</small></div><span class="muted">Edit</span></button>'}).join(''):'';
 return '<section class="card" id="clothingCard"><div class="card-title"><h2>Monthly clothing fitment</h2><span class="tag">'+h(monthTitle(m))+'</span></div><p class="small muted">Try the same pair of pants and shirt each month. Fit matters more than the size on the label.</p><label class="field-wrap"><span class="field-label">Check-in date</span><input type="date" id="clothingDate" min="'+m+'-01" max="'+add(lastDay,-1)+'" value="'+h(r.date||current)+'"></label><div class="form-grid section-gap">'+row('pantsSize','Pants size',r.pantsSize,'e.g. 14/32')+fitSelect('pantsFit',r.pantsFit,'Pants fit')+row('shirtSize','Shirt size',r.shirtSize,'e.g. XL')+fitSelect('shirtFit',r.shirtFit,'Shirt fit')+row('beltNotch','Belt notch (optional)',r.beltNotch,'Notch or change')+'</div><label class="field-wrap section-gap"><span class="field-label">Fitment notes</span><textarea id="clothingNotes" maxlength="500" placeholder="Waist, chest, sleeves, shoulders…">'+h(r.notes||'')+'</textarea></label>'+btn('Save clothing check-in','save-clothing','primary full section-gap')+(r.date?'<p class="small success-text">✓ Recorded '+h(fmt(r.date,{month:'short',day:'numeric'}))+'</p>':'')+list+'</section>';
}
function waterTarget(){const t=state.settings?.waterTarget;return finiteEntry(t)&&Number(t)>0&&Number(t)<=128?Number(t):128}
function waterEntries(d){return Array.isArray(state.hydration?.[d])?state.hydration[d]:[]}
function waterTotal(d){return Math.round(waterEntries(d).reduce((n,x)=>n+(Number(x.oz)||0),0)*10)/10}
function logWater(d,oz){if(!validDate(d)||d>today()||!Number.isFinite(oz)||oz<.1||oz>256)return false;(state.hydration??={})[d]??=[];state.hydration[d].push({oz:Math.round(oz*10)/10,at:new Date().toISOString()});return true}
function nutritionCard(d){
 const n=state.nutrition?.[d]||{};
 return section('Daily nutrition','<div class="form-grid"><label class="field-wrap"><span class="field-label">Creatine (g)</span>'+num('nutrition-creatine',n.creatine,'Grams taken','data-date="'+d+'" aria-label="Creatine grams"')+'</label><label class="field-wrap"><span class="field-label">Protein (g)</span>'+num('nutrition-protein',n.protein,'Grams consumed','data-date="'+d+'" aria-label="Protein grams"')+'</label></div><p class="small muted">Enter your actual daily totals. No automatic doses or intake targets.</p>');
}
function nutritionStats(m){
 const rows=Object.entries(state.nutrition||{}).filter(([d,n])=>d.startsWith(m)&&[n.creatine,n.protein].some(finiteEntry)).sort(([a],[b])=>b.localeCompare(a));
 const avg=field=>{const nums=rows.map(([d,n])=>n[field]).filter(finiteEntry).map(Number);return nums.length?(Math.round(nums.reduce((a,b)=>a+b,0)/nums.length*10)/10)+' g':'—'};
 return section('Nutrition · '+h(monthTitle(m)),'<div class="stats nutrition-stats">'+stat('CREATINE',avg('creatine'),'Average on days logged')+stat('PROTEIN',avg('protein'),'Average on days logged')+'</div>'+(rows.length?rows.slice(0,12).map(([d,n])=>'<div class="benchmark-row"><span>'+h(fmt(d,{month:'short',day:'numeric'}))+'</span><strong>'+ (finiteEntry(n.creatine)?h(n.creatine)+' g creatine':'— creatine')+' · '+(finiteEntry(n.protein)?h(n.protein)+' g protein':'— protein')+'</strong></div>').join(''):'<div class="empty">Log daily amounts in Training or Hydration.</div>'));
}
function hydration(){
 const d=waterDate,entries=waterEntries(d),total=waterTotal(d),target=waterTarget(),pct=Math.min(100,Math.round(total/target*100)),week=Array.from({length:7},(_,i)=>add(d,i-6));
 return '<div class="page-head"><div><div class="eyebrow">Daily hydration log</div><h1>HYDRATION</h1><p class="subtitle">'+h(fmt(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))+'</p></div><div class="datebar">'+btn('‹','water-prev','ghost')+'<input type="date" id="waterDate" aria-label="Hydration date" max="'+today()+'" value="'+d+'"><button class="btn ghost" data-action="water-next" '+(d>=today()?'disabled':'')+'>›</button>'+btn('Today','water-today','ghost')+'</div></div>'+
 '<section class="card water-card"><div class="card-title"><h2>Water intake</h2><span class="tag water-tag">'+(target===128?'1 gallon target':target+' fl oz target')+'</span></div><div class="water-meter-layout"><div class="water-tank" role="meter" aria-label="Water intake toward target" aria-valuemin="0" aria-valuemax="'+target+'" aria-valuenow="'+Math.min(total,target)+'"><div class="water-fill" style="height:'+pct+'%"></div><div class="water-marks"><span></span><span></span><span></span></div><div class="water-tank-label">'+pct+'%</div></div><div class="water-readout"><div class="water-number">'+h(total)+' <small>fl oz</small></div><div class="muted">of '+h(target)+' fl oz</div><div class="water-progress"><div style="width:'+pct+'%"></div></div><p class="small muted">'+(total>=target?'Target recorded. No need to force extra water.':h(Math.round((target-total)*10)/10)+' fl oz below your chosen reference. No need to reach it.')+'</p></div></div><div class="water-quick"><h3>Log water already consumed</h3><div class="water-buttons">'+[8,12,16,20,24,32].map(n=>btn('+'+n+' oz','water-add','water-btn',String(n))).join('')+'</div><div class="water-custom"><label class="field-wrap"><span class="field-label">Custom amount (fl oz)</span><input type="number" id="waterCustom" min="0.1" max="256" step="0.1" inputmode="decimal" placeholder="Enter amount"></label>'+btn('Add','water-custom','primary')+'</div></div><p class="small muted">Fluid needs vary with activity, health, weather and other food or drinks. Spread your intake through the day, don’t chug or force the goal, and follow any clinician-directed fluid limit. Adjust your target in Program.</p></section>'+
 nutritionCard(d)+section('Recent 7 days','<div class="water-week">'+week.map(x=>{const oz=waterTotal(x);return '<button class="water-day '+(x===d?'selected-water':'')+'" data-action="water-goto" data-value="'+x+'"><span>'+h(fmt(x,{weekday:'short'}))+'</span><div class="mini-water"><div style="height:'+Math.min(100,oz/target*100)+'%"></div></div><strong>'+h(oz)+'</strong><small>oz</small></button>'}).join('')+'</div>')+
 section('Daily entries',entries.length?'<div class="buttons">'+btn('Undo last','water-undo','ghost')+'</div>'+entries.map((x,i)=>'<div class="benchmark-row"><div><strong>'+h(x.oz)+' fl oz</strong><span>'+h(new Date(x.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}))+'</span></div>'+btn('Remove','water-remove','ghost',String(i))+'</div>').join(''):'<div class="empty">No water logged for this date.</div>');
}
function hydrationSettings(){
 return '<div class="settings-row"><h3>Daily hydration target</h3><p class="small muted">The one-gallon meter matches Conquer for tracking. Set your own clinician-appropriate amount; a gallon is not a recommendation or quota.</p><div class="weigh-form"><label class="field-wrap"><span class="field-label">Target (fl oz)</span><input type="number" id="waterTarget" min="1" max="128" step="1" inputmode="decimal" value="'+waterTarget()+'"></label>'+btn('Save target','save-water-target','primary')+'</div></div>';
}

// Conquer-style exercise examples. External guides are references for technique only.
const EXAMPLES={
 "squat": [
  [
   "Sit-to-stand",
   "https://www.southtees.nhs.uk/resources/sit-to-stand-from-chair-combined/"
  ],
  [
   "Goblet squat",
   "https://www.muscleandstrength.com/exercises/dumbbell-goblet-squat"
  ]
 ],
 "chest": [
  [
   "Dumbbell bench press",
   "https://www.muscleandstrength.com/exercises/dumbbell-bench-press.html"
  ]
 ],
 "pulldown": [
  [
   "Lat pulldown",
   "https://cdn.muscleandstrength.com/exercises/wide-grip-pull-down"
  ]
 ],
 "hinge": [
  [
   "Dumbbell Romanian deadlift (NASM)",
   "https://www.youtube.com/watch?v=V8Hdl1FiNt4"
  ]
 ],
 "calfraise": [
  [
   "Supported standing heel raise",
   "https://www.nth.nhs.uk/resources/standing-exercises/"
  ]
 ],
 "triceps": [
  [
   "Cable pushdown with rope",
   "https://www.fittr.com/exercise-video/cable-pushdown-with-rope-attachment-2/"
  ]
 ],
 "deadbug": [
  [
   "Dead bug",
   "https://us.physitrack.com/home-exercise-video/dead-bug"
  ]
 ],
 "legpress": [
  [
   "Leg press",
   "https://www.muscleandstrength.com/exercises/45-degree-leg-press.html"
  ],
  [
   "Supported squat",
   "https://www.thepelvicpt.com/videos/standing-supported-squats"
  ]
 ],
 "incline": [
  [
   "Incline dumbbell bench press",
   "https://www.muscleandstrength.com/exercises/incline-dumbbell-bench-press.html"
  ]
 ],
 "row": [
  [
   "Seated cable row",
   "https://cdn.muscleandstrength.com/exercises/seated-row.html"
  ]
 ],
 "bridge": [
  [
   "Glute bridge on floor",
   "https://us.physitrack.com/home-exercise-video/glute-bridge-on-floor"
  ]
 ],
 "lateral": [
  [
   "Dumbbell lateral raise",
   "https://www.muscleandstrength.com/exercises/dumbbell-lateral-raise.html"
  ]
 ],
 "bicep": [
  [
   "Standing dumbbell curl",
   "https://www.muscleandstrength.com/exercises/standing-dumbbell-curl.html"
  ]
 ],
 "birddog": [
  [
   "Bird dog",
   "https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/"
  ]
 ],
 "pullup": [
  [
   "Band-assisted pull-up",
   "https://www.youtube.com/watch?v=B_VkNQS5YLs"
  ],
  [
   "Machine-assisted pull-up",
   "https://www.youtube.com/watch?v=BOqrRMjxkj8"
  ]
 ],
 "stepup": [
  [
   "Step-up (Mayo Clinic)",
   "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/step-up/vid-20084661"
  ]
 ],
 "shoulder": [
  [
   "Seated dumbbell shoulder press",
   "https://cdn.muscleandstrength.com/exercises/seated-dumbbell-press.html"
  ]
 ],
 "supportedrow": [
  [
   "Chest-supported dumbbell row",
   "https://www.muscleandstrength.com/node/48713"
  ]
 ],
 "legcurl": [
  [
   "Seated leg curl",
   "https://www.muscleandstrength.com/exercises/seated-leg-curl"
  ],
  [
   "Lying leg curl",
   "https://www.muscleandstrength.com/exercises/leg-curl.html"
  ]
 ],
 "chestmachine": [
  [
   "Machine chest press (Mayo Clinic)",
   "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/chest-press/vid-20084687"
  ]
 ],
 "hammer": [
  [
   "Standing hammer curl",
   "https://www.muscleandstrength.com/exercises/standing-hammer-curl.html"
  ]
 ],
 "corepress": [
  [
   "Standing cable Pallof press",
   "https://www.muscleandstrength.com/exercises/pallof-press"
  ]
 ],
 "barbellbench": [
  [
   "Barbell bench press",
   "https://www.muscleandstrength.com/exercises/barbell-bench-press.html"
  ]
 ],
 "chestmachineA": [
  [
   "Machine chest press (Mayo Clinic)",
   "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/chest-press/vid-20084687"
  ]
 ],
 "inclinemachine": [
  [
   "Incline machine bench press",
   "https://www.muscleandstrength.com/exercises/hammer-strength-incline-bench-press"
  ]
 ],
 "supportedmachineB": [
  [
   "Seated machine row with chest support",
   "https://na.physitrack.com/home-exercise-video/seated-row---version-1"
  ]
 ],
 "shouldermachine": [
  [
   "Machine shoulder press",
   "https://cdn.muscleandstrength.com/exercises/machine-shoulder-press"
  ]
 ],
 "legpressC": [
  [
   "Leg press",
   "https://www.muscleandstrength.com/exercises/45-degree-leg-press.html"
  ]
 ],
 "catcow": [
  [
   "Cat–cow stretch",
   "https://health.clevelandclinic.org/cat-cow-stretch"
  ]
 ],
 "openbook": [
  [
   "Open-book rotation",
   "https://www.youtube.com/watch?v=OW6YHlxY6JI"
  ]
 ],
 "hipflexor": [
  [
   "Half-kneeling hip flexor stretch",
   "https://www.southtees.nhs.uk/resources/hip-stretch-in-half-kneeling/"
  ]
 ],
 "hamstring": [
  [
   "Supine hamstring stretch",
   "https://johnshopkinsbmcib.staywellsolutionsonline.com/Library/Encyclopedia/3%2C90608"
  ]
 ],
 "calf": [
  [
   "Wall calf stretch",
   "https://ruh.nhs.uk/patients/services/physiotherapy/documents/PHY054_Plantar_heel_pain.pdf#page=5"
  ]
 ],
 "pec": [
  [
   "Doorway chest stretch",
   "https://healthlibrary.overlakehospital.org/orthopedics/management/doorway-pectoral-stretch-flexibility"
  ]
 ],
 "ankle": [
  [
   "Knee-to-wall ankle rocks",
   "https://us.physitrack.com/home-exercise-video/knee-to-wall---ankle-dorsiflexion"
  ]
 ],
 "glute": [
  [
   "Supine figure-four stretch",
   "https://us.physitrack.com/home-exercise-video/supine-figure-4-stretch"
  ]
 ],
 "bike": [
  [
   "Peloton cycling form and setup",
   "https://www.onepeloton.com/en-CA/blog/correct-cycling-form"
  ]
 ],
 "walk": [
  [
   "Treadmill walking guide",
   "https://www.onepeloton.com/blog/treadmill-workouts-for-beginners"
  ]
 ],
 "cardio": [
  [
   "Treadmill walking guide",
   "https://www.onepeloton.com/blog/treadmill-workouts-for-beginners"
  ],
  [
   "Peloton cycling form and setup",
   "https://www.onepeloton.com/en-CA/blog/correct-cycling-form"
  ]
 ]
};
function exerciseReference(id,name){
 const refs=EXAMPLES[id];if(!refs?.length)return '';
 const label='Exercise example: '+name;
 const link=(r,iconOnly=false)=>'<a class="'+(iconOnly?'exercise-link':'example-option')+'" href="'+h(r[1])+'" target="_blank" rel="noopener noreferrer" aria-label="'+h('View '+r[0]+' example (opens a new tab)')+'" title="'+h('View '+r[0]+' example')+'">'+(iconOnly?'↗':h(r[0])+' <span aria-hidden="true">↗</span>')+'</a>';
 if(refs.length===1)return link(refs[0],true);
 return '<details class="exercise-reference"><summary class="exercise-link" aria-label="'+h(label)+'" title="'+h(label)+'">↗</summary><div class="example-options">'+refs.map(r=>link(r)).join('')+'</div></details>';
}

function nav(t){tab=t;render();window.scrollTo({top:0,behavior:'instant'})}
function selectDate(d){if(!validDate(d))return;selected=d;calMonth=month(d);nav('training')}
const btn=(label,act,cls='',val='')=>'<button class="btn '+cls+'" data-action="'+act+'"'+(val?' data-value="'+h(val)+'"':'')+'>'+label+'</button>';
const input=(type,field,value,placeholder='',extra='')=>'<input type="'+type+'" data-field="'+field+'" value="'+h(value??'')+'" placeholder="'+h(placeholder)+'" '+extra+'>';
const num=(field,value,placeholder='',extra='')=>input('number',field,value,placeholder,'min="0" step="any" inputmode="decimal" '+extra);
const check=(field,checked,aria,extra='')=>'<input type="checkbox" class="check" data-field="'+field+'" '+(checked?'checked ':'')+'aria-label="'+h(aria)+'" '+extra+'>';
function section(title,content,extra=''){return '<section class="card '+extra+'"><div class="card-title"><h2>'+title+'</h2></div>'+content+'</section>'}
function datebar(){return '<div class="datebar">'+btn('‹','day-prev','ghost')+'<input type="date" id="selectDate" aria-label="Workout date" value="'+selected+'">'+btn('›','day-next','ghost')+btn('Today','day-today','ghost')+'</div>'}
function weekStrip(){return '<div class="week-strip">'+weeklyDates(selected).map(d=>'<button class="day '+(d===selected?'selected ':'')+(d===today()?'is-today ':'')+(complete(d)?'checked':'')+'" data-action="goto" data-value="'+d+'" aria-label="'+h(fmt(d)+' '+TYPES[type(d)].name+(complete(d)?' completed':''))+'"><span>'+fmt(d,{weekday:'short'})+'</span><strong>'+parse(d).getDate()+'</strong><em>'+(complete(d)?'✓ Done':h(TYPES[type(d)].short))+'</em></button>').join('')+'</div>'}
function stat(label,value,caption){return '<div class="stat"><small>'+label+'</small><strong>'+value+'</strong><span>'+caption+'</span></div>'}
function hasLoggedActivity(s){return !!(s.complete||Number(s.sessionMinutes)>0||Number(s.minutes)>0||Object.values(s.exercises||{}).some(rows=>rows.some(x=>x.done||finiteEntry(x.reps)&&Number(x.reps)>0))||Object.values(s.mob||{}).some(Boolean))}
function training(){
const d=selected,t=type(d),p=TYPES[t],s=existing(d),w=weeklyDates(d),done=w.filter(x=>complete(x)&&isStrength(type(x))).length,weight=latestMetric('weight'),r=readiness(d),adapt=profile(d);
let total=0,doneSets=0;const exercises=displayExercises(d,p),historic=s.complete&&d<today();if(p.ex){total=exercises.filter(x=>!x.optional).reduce((n,x)=>n+(historic?(s.exercises?.[x.id]?.length||0):Math.max(plannedSetCount(d,x),s.exercises?.[x.id]?.length||0)),0);doneSets=exercises.filter(x=>!x.optional).reduce((n,x)=>n+setCount(d,x),0)}
const inStart=diff(d,state.start)>=0;const weekLabel=inStart?'WEEK '+(weekN(d)+1):'PREPARATION';
return '<div class="page-head"><div><div class="eyebrow">'+weekLabel+' · '+h(phase(d))+'</div><h1>YOUR TRAINING</h1><p class="subtitle">'+h(fmt(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))+'</p></div>'+datebar()+'</div>'+
'<div class="stats">'+stat('FULL BODY',done+'/3','This week')+stat('WATER',h(waterTotal(d))+' oz','Selected day')+stat('BODY WEIGHT',hiddenWeight()?'Private':weight?h(weight.value)+' lb':'—',hiddenWeight()?'View in Stats':'Optional check-in')+'</div>'+
weekStrip()+weighInCard(d)+(t!=='rest'?readinessCard(d):'')+
'<section class="card"><div class="work-head"><div><div class="eyebrow">'+h(isStrength(t)?'Strength':isCardio(t)?'Cardio & mobility':'Recovery')+'</div><div class="exercise-heading workout-heading"><h2>'+h(p.name)+'</h2>'+exerciseReference(t,p.name)+'</div><p class="subtitle">'+h(p.desc)+(t!=='rest'?' · '+h(sessionTime(d,t)):'')+'</p></div><select id="workoutType" aria-label="Change workout for selected date">'+Object.entries(TYPES).map(([k,v])=>'<option value="'+k+'" '+(k===t?'selected':'')+'>'+h(v.name)+'</option>').join('')+'</select></div>'+
(t!==planned(d)?'<p class="small muted">Schedule adjusted for this day. '+btn('Use scheduled','reset-type','ghost')+'</p>':'')+
(r==='rest'?'<div class="notice safety section-gap"><strong>No workout suggested today.</strong><p>'+h(adapt.text)+'</p></div>'+ (p.ex&&Object.keys(s.exercises||{}).length?'<details><summary>View previously logged sets</summary>'+routineExercises(d,p).filter(x=>s.exercises?.[x.id]?.length).map(x=>renderExercise(d,x,true)).join('')+'</details>':''):
p.ex?'<div class="profile-line section-gap"><span class="field-label">Working sets completed</span><span class="tag" id="setProgress">'+doneSets+' / '+total+'</span></div><div class="progress-line"><div class="green" style="width:'+(total?doneSets/total*100:0)+'%"></div></div>'+
'<div class="session-flow"><div><strong>5–10 min</strong><span>Gentle warm-up</span></div><div><strong>'+h(adapt.strengthTime)+'</strong><span>Full-body strength</span></div><div><strong>5–10 min</strong><span>Easy cool-down</span></div></div><p class="small muted">'+h(adapt.text)+' Breathe continuously, rest until comfortable, and skip the extras or stop early rather than rush to fill the hour. Dumbbells: weight per hand. Barbell: total bar plus plates. Compare the same exercise variation. Tap ↗ for technique examples, not prescribed loads or intensity.</p>'+restTimerMarkup()+exercises.map(x=>x.optional?'<details class="optional-ex" '+(s.exercises?.[x.id]?.length||s.ratings?.[x.id]?'open':'')+'><summary>Optional assisted pull-ups</summary>'+renderExercise(d,x,historic||plannedSetCount(d,x)===0)+'</details>':renderExercise(d,x,historic||plannedSetCount(d,x)===0)).join(''):
isCardio(t)?cardioPlan(d,p):t==='rest'?'<div class="notice section-gap">Rest is part of training. No workout required.</div>':'<p class="small muted">Gentle range of motion only. No need to force a stretch.</p>')+
'</section>'+
(r!=='rest'&&(isCardio(t)||t==='mobility')?mobility(d):'')+
section('Session check-out','<div class="form-grid"><label class="field-wrap"><span class="field-label">Total session minutes</span>'+num('sessionMinutes',s.sessionMinutes,'Optional')+'</label><label class="field-wrap"><span class="field-label">Cardio minutes (actual)</span>'+num('minutes',s.minutes,'Optional')+'</label><label class="field-wrap"><span class="field-label">Heart rate, if recorded (bpm)</span>'+num('hr',s.hr,'Optional')+'</label></div>'+'<label class="field-wrap section-gap"><span class="field-label">How did it feel?</span><textarea id="notes" data-field="notes" placeholder="Energy, recovery, adjustments…">'+h(s.notes||'')+'</textarea></label>'+(r==='rest'&&!hasLoggedActivity(s)?btn(s.skipped?'✓ Rest day recorded':'Record rest day','toggle-rest','full section-gap '+(s.skipped?'done':'primary')):btn(s.complete?'✓ Session logged — undo':'Finish / log session','toggle-complete','full section-gap '+(s.complete?'done':'primary'))))+
nutritionCard(d)+saunaCard(d,s)+'<div class="footer-note">'+(storageOK?'Saved automatically on this device.':'Storage is unavailable. Export a backup from Program.')+' &nbsp;·&nbsp; You can select any date and edit its log.</div>';
}
function cardioPlan(d,p){
 const s=existing(d),adapt=profile(d);
 return '<div class="session-flow"><div><strong>5–10 min</strong><span>Slow warm-up</span></div><div><strong>'+h(adapt.cardio)+'</strong><span>Easy conversational cardio</span></div><div><strong>5–10 min</strong><span>Slow cool-down</span></div></div><p class="small muted">Choose the treadmill or bike at a comfortable conversational effort, then stretch gently. No intervals or incline targets. Shorten or skip cardio if tired; stop if symptoms develop.</p><div class="form-grid section-gap"><label class="field-wrap"><span class="field-label">Cardio activity</span><select id="cardioActivity"><option value="">Choose activity</option>'+['Treadmill walk','Stationary bike','Other easy cardio','Stretching only'].map(x=>'<option '+(s.cardioActivity===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label class="field-wrap"><span class="field-label">Distance (mi, optional)</span>'+num('distance',s.distance,'Optional')+'</label></div><p class="small muted">Suggested: '+h(p.cardio)+'; record your actual time below.</p>'+(s.cardioActivity&&s.cardioActivity!==p.cardio&&s.cardioActivity!=='Stretching only'?'<div class="exercise-heading cardio-reference"><span class="small muted">Selected cardio example</span>'+exerciseReference(s.cardioActivity==='Treadmill walk'?'walk':s.cardioActivity==='Stationary bike'?'bike':'cardio',s.cardioActivity)+'</div>':'')+'';
}
function saunaRounds(s){return Array.isArray(s?.saunaRounds)?s.saunaRounds:[]}
function loggedRounds(s){return s?.sauna?saunaRounds(s).filter(r=>finiteEntry(r.minutes)&&Number(r.minutes)>0):[]}
function saunaMinutes(s){return Math.round(loggedRounds(s).reduce((n,r)=>n+Number(r.minutes),0)*10)/10}
function saunaDateTotals(d){
 const ss=Object.values(state.days[d]?.sessions||{});
 return ss.reduce((out,s)=>({rounds:out.rounds+loggedRounds(s).length,minutes:Math.round((out.minutes+saunaMinutes(s))*10)/10,days:(out.days||!!s.sauna)?1:0}),{rounds:0,minutes:0,days:0});
}
function saunaPeriodTotals(dates){
 return dates.reduce((out,d)=>{const x=saunaDateTotals(d);return {rounds:out.rounds+x.rounds,minutes:Math.round((out.minutes+x.minutes)*10)/10,days:out.days+x.days}}, {rounds:0,minutes:0,days:0});
}
function saunaWeek(d){return saunaPeriodTotals(weeklyDates(d))}
function saunaCard(d,s){
 const rows=saunaRounds(s),w=saunaWeek(d);
 const row=(r,i)=>{
   const meta='data-round="'+i+'"';
   return '<div class="sauna-round"><div class="card-title"><h3>Session '+(i+1)+'</h3>'+btn('Remove','sauna-remove','ghost',String(i))+'</div><div class="form-grid"><label class="field-wrap"><span class="field-label">Duration (minutes)</span>'+num('sauna-minutes',r.minutes,'Minutes',meta+' aria-label="Sauna session '+(i+1)+' duration"')+'</label><label class="field-wrap"><span class="field-label">Start time (optional)</span>'+input('time','sauna-start',r.start,'',meta+' aria-label="Sauna session '+(i+1)+' start time"')+'</label><label class="field-wrap"><span class="field-label">Temperature (°F, optional)</span>'+num('sauna-temperature',r.temperature,'°F',meta+' aria-label="Sauna session '+(i+1)+' temperature"')+'</label><label class="field-wrap"><span class="field-label">Cool-down (minutes, optional)</span>'+num('sauna-cooldown',r.cooldown,'Minutes',meta+' aria-label="Sauna session '+(i+1)+' cooldown"')+'</label></div></div>';
 };
 const details=s.sauna?'<div class="sauna-summary"><div><span class="field-label">Daily total</span><strong id="saunaTotal">'+saunaDateTotals(d).minutes+' min</strong></div><div><span class="field-label">This week · recorded</span><strong id="saunaWeekTotal">'+w.minutes+' min</strong><small id="saunaWeekRounds">'+w.rounds+' sessions logged</small></div></div>'+rows.map(row).join('')+(rows.length<50?btn('+ Add sauna session','sauna-add','ghost full section-gap'):'')+'<p class="small muted">Log actual heat exposure and cool-downs. No protocol or target is prescribed. Ask your clinician if sauna is appropriate; skip it if unwell, dizzy or dehydrated.</p>':'<p class="small muted">Check the box to enter one or more sauna sessions. '+(rows.length?'Your saved entries are retained if you check it again.':'Sauna is optional.')+'</p>';
 return section('Sauna & recovery','<label class="routine-row sauna-toggle">'+check('sauna',s.sauna,'Sauna completed')+'<span class="description"><div>Sauna selected</div><small>Record multiple sessions and actual time spent.</small></span></label>'+details,'sauna-card');
}
function updateSaunaTotals(){
 const t=$('#saunaTotal'),w=$('#saunaWeekTotal'),r=$('#saunaWeekRounds'),week=saunaWeek(selected);
 if(t)t.textContent=saunaDateTotals(selected).minutes+' min';
 if(w)w.textContent=week.minutes+' min';
 if(r)r.textContent=week.rounds+' sessions logged';
}

function renderExercise(d,x,loggedOnly=false){let n=loggedOnly?(existing(d).exercises?.[x.id]?.length||0):rowCount(d,x),arr=existing(d).exercises?.[x.id]||[],finished=n>0&&setCount(d,x)===n,prev=previous(d,x.id),recommendation=loggedOnly?null:nextSuggestion(x,exerciseHistory(d,x.id));
return '<div class="exercise '+(finished?'complete':'')+'"><div class="exercise-top">'+check('exercise',finished,'Complete '+x.name,'data-ex="'+x.id+'"')+'<div class="exercise-name"><div class="exercise-heading"><strong>'+h(x.name)+'</strong>'+exerciseReference(x.id,x.name)+'</div><span class="muted">'+(loggedOnly?'Logged sets':plannedSetCount(d,x)+' × '+h(scaledTarget(d,x)))+'</span>'+(prev?'<span class="muted">Last: '+h(prev)+'</span>':'')+'</div></div>'+suggestionMarkup(x,recommendation,'Suggested working target')+variantMarkup(d,x,loggedOnly)+'<div class="set-table">'+(x.id==='pullup'?'':'<div class="set-row set-header"><span>Set</span><span>'+h(x.unit)+'</span><span>'+h(x.weight)+'</span><span>Done</span></div>')+
Array.from({length:n},(_,i)=>{const r=arr[i]||{};const meta='data-ex="'+x.id+'" data-set="'+i+'"';if(x.id==='pullup')return pullupRow(r,i,meta);return '<div class="set-row"><span class="set-label">Set '+(i+1)+'</span>'+num('reps',r.reps,'—',meta+' aria-label="'+h(x.name+' set '+(i+1)+' '+x.unit)+'"')+num('weight',r.weight,'—',meta+' aria-label="'+h(x.name+' set '+(i+1)+' '+x.weight)+'"')+check('setdone',r.done,'Complete '+x.name+' set '+(i+1),meta)+'</div>'}).join('')+
'<div class="buttons">'+''+(n>x.sets?btn('Remove last','remove-set','ghost',x.id):'')+'</div></div>'+ratingMarkup(d,x)+'</div>'}
function mobility(d){const s=existing(d),count=MOB.filter(x=>s.mob?.[x[0]]).length;return section('Mobility & stretching <span class="tag">'+count+'/'+MOB.length+'</span>','<p class="small muted">Choose comfortable stretches from this checklist; 5–15 minutes if tolerated. Breathe normally; never push through sharp pain.</p><div class="progress-line"><div class="green" style="width:'+count/MOB.length*100+'%"></div></div>'+MOB.map(([id,n,duration,desc])=>'<div class="routine-row mobility-row">'+check('mob',s.mob?.[id],'Complete '+n,'data-mob="'+id+'" id="mob-'+id+'"')+'<div class="description"><div class="exercise-heading"><label for="mob-'+id+'">'+h(n)+'</label>'+exerciseReference(id,n)+'</div><label for="mob-'+id+'"><small>'+h(desc)+'</small></label></div><span class="duration">'+duration+'</span></div>').join('')+'<p class="small muted">Optional recovery only. Choose a few movements you tolerate; no need to complete the entire list.</p>')}
function calendar(){
const dates=monthDates(calMonth),records=Object.keys(state.days).filter(d=>d.startsWith(calMonth)&&hasData(d)).sort().reverse();
return '<div class="page-head"><div><div class="eyebrow">Your schedule</div><h1>CALENDAR</h1><p class="subtitle">Tap any day to log or review training.</p></div></div><section class="card"><div class="calendar-head">'+btn('‹','cal-prev','ghost')+'<h2>'+h(monthTitle(calMonth))+'</h2>'+btn('›','cal-next','ghost')+'</div><div class="calendar-grid">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<div class="weekday">'+x+'</div>').join('')+
dates.map(d=>'<button class="datecell '+(d.startsWith(calMonth)?'':'outside ')+(complete(d)?'complete ':'')+(d===today()?'today-cell':'')+'" data-action="goto" data-value="'+d+'" aria-label="'+h(fmt(d)+' '+TYPES[type(d)].name+(complete(d)?', complete':'')+(isMonday(d)?', weigh-in '+(weightOn(d)!==null?'recorded':'scheduled') :''))+'"><strong>'+parse(d).getDate()+'</strong><small>'+(complete(d)?'✓ ':'')+h(TYPES[type(d)].short)+'</small>'+(isMonday(d)?'<span class="calendar-weigh '+(weightOn(d)!==null?'weigh-done':'')+'">'+(weightOn(d)!==null?'✓ Weight':'Weigh-in')+'</span>':'')+(d===firstMonthlyMonday(month(d))?'<span class="calendar-weigh">Fit check</span>':'')+'</button>').join('')+'</div><div class="profile-line section-gap"><span class="small muted">'+checkedSessions(calMonth).length+' sessions completed this month</span>'+btn('This month','cal-now','ghost')+'</div></section>'+
section('Training history',records.length?'<div class="month-list">'+records.map(d=>'<button class="history-row" data-action="goto" data-value="'+d+'"><div><strong>'+h(TYPES[type(d)].name)+'</strong><small>'+h(fmt(d,{weekday:'short',month:'short',day:'numeric'}))+'</small></div><span class="'+(complete(d)?'success-text':'muted')+'">'+(complete(d)?'✓ Complete':'In progress')+'</span></button>').join('')+'</div>':'<div class="empty">No sessions recorded this month.</div>');
}
const fields=[['weight','Body weight (lb)','Optional'],['waist','Waist at navel (in)','Optional'],['pullups','Strict pull-ups already logged','Optional'],['pushups','Push-ups already logged','Optional'],['resthr','Resting heart rate (bpm)','Optional']];
function getGoal(m){return {title:'Consistency over perfection',weight:'',pullups:'',workouts:'',cardio:'',focus:'Build a routine that feels sustainable. Celebrate showing up and taking recovery seriously.',...(state.goals[m]||{})}}
function actualStrength(m){return checkedSessions(m).filter(d=>isStrength(type(d))).length}
function actualCardio(m){const ds=Object.keys(state.days).filter(d=>d.startsWith(m)),mins=ds.reduce((n,d)=>n+(Number(existing(d).minutes)||0),0);const [y,mo]=m.split('-').map(Number);const daysInMonth=new Date(y,mo,0).getDate();const end=m===month(today())?Math.max(1,parse(today()).getDate()):m>month(today())?0:daysInMonth;return end?Math.round(mins/(end/7)):0}
function benchmark(label,target,actual,unit='',direction='up'){const valid=target!==''&&target!=null,has=actual!==null&&actual!==''&&actual!==undefined,met=valid&&has&&(direction==='down'?Number(actual)<=Number(target):Number(actual)>=Number(target));return '<div class="benchmark-row"><div><span>'+h(label)+'</span><strong>'+ (valid?h(target)+' '+unit:'Set your own')+'</strong></div><div class="right"><span>Recorded</span><strong class="'+(met?'success-text':'')+'">'+(has?h(actual)+' '+unit:'—')+(met?' ✓':'')+'</strong></div></div>'}
function weightChart(){
const points=metricRecords().filter(d=>latestMetric('weight')&&state.metrics[d].weight!==''&&state.metrics[d].weight!=null&&Number.isFinite(Number(state.metrics[d].weight))).slice(-35);
if(points.length<2)return '<div class="chart-empty">Record at least two weight check-ins to see your trend.</div>';
const values=points.map(d=>Number(state.metrics[d].weight)),lo=Math.floor((Math.min(...values)-2)/5)*5,hi=Math.ceil((Math.max(...values)+2)/5)*5,from=points[0],to=points.at(-1),span=Math.max(1,diff(to,from)),X=d=>45+diff(d,from)/span*265,Y=v=>137-(v-lo)/(hi-lo)*114;
return '<svg class="chart" viewBox="0 0 330 160" role="img" aria-label="Weight trend from '+h(values[0])+' to '+h(values.at(-1))+' pounds">'+Array.from({length:4},(_,i)=>{const v=lo+(hi-lo)*i/3,y=Y(v);return '<line x1="45" y1="'+y+'" x2="310" y2="'+y+'" stroke="#3a3d3e" stroke-width="1"/><text x="39" y="'+(y+4)+'" font-size="10" text-anchor="end" fill="#a8aaac">'+Math.round(v)+'</text>'}).join('')+'<polyline points="'+points.map((d,i)=>X(d)+','+Y(values[i])).join(' ')+'" stroke="#dedede" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points.map((d,i)=>'<circle cx="'+X(d)+'" cy="'+Y(values[i])+'" r="3" fill="#dedede"><title>'+d+': '+values[i]+' lb</title></circle>').join('')+'<text x="45" y="154" font-size="10" fill="#aaa">'+h(fmt(from,{month:'short',day:'numeric'}))+'</text><text x="310" y="154" font-size="10" text-anchor="end" fill="#aaa">'+h(fmt(to,{month:'short',day:'numeric'}))+'</text></svg>';
}
function performanceSummary(m){
  const dates=checkedSessions(m), sessions=dates.length, strength=dates.filter(d=>isStrength(type(d))).length;
  const cardio=Object.keys(state.days).filter(d=>d.startsWith(m)).reduce((n,d)=>n+(Number(existing(d).minutes)||0),0);
  const heatDays=Object.keys(state.days).filter(d=>d.startsWith(m)&&saunaDateTotals(d).days).sort(),heat=saunaPeriodTotals(heatDays),saunaSessions=heat.rounds,saunaTime=heat.minutes;
  const completedSets=dates.reduce((n,d)=>n+Object.values(existing(d).exercises||{}).reduce((a,rows)=>a+rows.filter(r=>r.done).length,0),0);
  const lifts={};
  for(const d of Object.keys(state.days).sort()){
    if(!d.startsWith(m))continue;
    for(const [t,ss] of Object.entries(state.days[d].sessions||{})){
      for(const ex of catalog(t)){
        if(['pullup','carry','plank','kneeraise'].includes(ex.id))continue;
        const list=ss.exercises?.[ex.id]||[];
        for(const r of list){
          if(!r.done||r.weight===''||r.weight==null||Number(r.reps)<=0||!Number.isFinite(Number(r.weight)))continue;
          const w=Number(r.weight),old=lifts[ex.id];
          if(!old||w>old.weight||w===old.weight&&Number(r.reps)>old.reps)lifts[ex.id]={name:ex.name,weight:w,reps:Number(r.reps),day:d};
        }
      }
    }
  }
  const rows=Object.values(lifts);
  const ratings=Object.keys(state.days).filter(d=>d.startsWith(m)).flatMap(d=>Object.values(existing(d).ratings||{}).filter(validRating));
  const avg=ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+'/5':'—';
  return '<section class="card"><div class="card-title"><h2>Training statistics</h2><span class="tag">'+h(monthTitle(m))+'</span></div><div class="stats performance-stats">'+stat('SESSIONS',sessions,'Completed')+stat('STRENGTH',strength,'Workouts')+stat('CARDIO',Math.round(cardio),'Minutes')+'</div><div class="benchmark-row"><span>Sauna logged</span><strong>'+saunaSessions+' sessions · '+saunaTime+' min</strong></div><div class="benchmark-row"><span>Sauna days</span><strong>'+heat.days+'</strong></div>'+(heatDays.length?'<details><summary>Recent sauna days</summary>'+heatDays.slice(-5).reverse().map(d=>{const t=saunaDateTotals(d);return '<button class="history-row" data-action="goto" data-value="'+d+'"><div><strong>'+h(fmt(d,{month:'short',day:'numeric'}))+'</strong><small>'+t.rounds+' sessions · '+t.minutes+' min</small></div><span class="muted">View</span></button>'}).join('')+'</details>':'')+'<div class="benchmark-row"><span>Completed working sets</span><strong>'+completedSets+'</strong></div><div class="benchmark-row"><span>Average exercise difficulty · '+ratings.length+' rated</span><strong>'+avg+'</strong></div><h3 class="section-gap">Heaviest logged sets</h3><p class="small muted">For completed sets with weight and reps entered. Dumbbell loads are per hand; barbell loads include bar and plates. Compare like for like.</p>'+ (rows.length?rows.map(x=>'<div class="benchmark-row"><div><strong>'+h(x.name)+'</strong><span>'+h(fmt(x.day,{month:'short',day:'numeric'}))+'</span></div><div class="right"><strong>'+h(x.weight)+' lb × '+h(x.reps)+'</strong></div></div>').join(''):'<div class="empty">Log and check off weighted sets to see your lifts here.</div>')+'</section>';
}
function progress(){
const g=getGoal(progressMonth),current=state.metrics[selected]||{},wt=latestMetric('weight'),waist=latestMetric('waist'),pull=latestMetric('pullups'),base=Number(state.metrics[metricRecords().find(d=>state.metrics[d].weight!==''&&state.metrics[d].weight!=null)]?.weight??NaN),delta=wt&&Number.isFinite(base)?Number(wt.value)-base:null;
let recent=metricRecords().reverse().slice(0,12);
return '<div class="page-head"><div><div class="eyebrow">Measure what matters</div><h1>STATS</h1><p class="subtitle">Train for performance, not just the scale.</p></div></div><div class="stats">'+stat('WEIGHT CHANGE',delta===null?'—':(delta>0?'+':'')+Math.round(delta*10)/10+' lb','Since first check-in')+stat('WAIST',waist?h(waist.value)+' in':'—','Latest measurement')+stat('WORKOUTS',actualStrength(progressMonth),'Selected month')+'</div>'+
performanceSummary(progressMonth)+nutritionStats(progressMonth)+pullupStats(progressMonth)+section('Weight trend',weightChart()+'<div class="small muted">Weight can fluctuate. Review the overall trend only if you find that useful. Strength, recovery and consistency matter too.</div>')+mondayHistory()+
'<section class="card goal-card"><div class="calendar-head">'+btn('‹','goal-prev','ghost')+'<h2>'+h(monthTitle(progressMonth))+'</h2>'+btn('›','goal-next','ghost')+'</div><div class="eyebrow">Monthly benchmark</div><h2>'+h(g.title)+'</h2><p>'+h(g.focus)+'</p>'+benchmark('Optional body weight goal',g.weight,latestMetric('weight',progressMonth)?.value??null,'lb','down')+benchmark('Strict pull-ups',g.pullups,bestStrictRecorded(progressMonth),'reps')+benchmark('Strength sessions',g.workouts,actualStrength(progressMonth),'sessions')+benchmark('Average cardio per week',g.cardio,actualCardio(progressMonth),'min')+
'<details><summary>Edit this month’s benchmarks</summary><p>These are adjustable guideposts, not deadlines or requirements. Leave a goal blank if not relevant.</p><div class="form-grid">'+[['weight','Weight (lb)'],['pullups','Pull-ups'],['workouts','Strength sessions'],['cardio','Cardio min / week']].map(([id,label])=>'<label class="field-wrap"><span class="field-label">'+label+'</span>'+num('goal-'+id,g[id],'Optional')+'</label>').join('')+'</div><label class="field-wrap section-gap"><span class="field-label">Focus for this month</span><textarea data-field="goal-focus" placeholder="Your goal…">'+h(g.focus)+'</textarea></label>'+btn('Save benchmarks','save-goals','primary full section-gap')+'</details></section>'+clothingCard(progressMonth)+
'<section class="card"><div class="card-title"><h2>Record a check-in</h2></div><label class="field-wrap"><span class="field-label">Check-in date</span><input type="date" id="checkinDate" value="'+selected+'"></label><div class="form-grid section-gap">'+fields.map(([id,label,ph])=>'<label class="field-wrap"><span class="field-label">'+label+'</span>'+num('metric-'+id,current[id],ph)+'</label>').join('')+'</div>'+btn('Save check-in','save-checkin','primary full section-gap')+'<p class="small muted">Measure under similar conditions. Never test to failure. Only enter comfortable efforts already recorded, and leave any measurement blank.</p></section>'+
section('Check-in history',recent.length?'<div class="month-list">'+recent.map(d=>{const r=state.metrics[d];return '<button class="history-row" data-action="edit-checkin" data-value="'+d+'"><div><strong>'+h(fmt(d,{month:'short',day:'numeric',year:'numeric'}))+'</strong><small>'+fields.filter(([id])=>r[id]!==''&&r[id]!=null).map(([id,l])=>h(l)+': '+h(r[id])).join(' · ')+'</small></div><span class="muted">Edit</span></button>'}).join('')+'</div>':'<div class="empty">No check-ins yet.</div>');
}
function program(){
return '<div class="page-head"><div><div class="eyebrow">Strong on your terms</div><h1>YOUR PROGRAM</h1><p class="subtitle">The goal is to feel stronger, not exhausted.</p></div></div>'+
section('Full-body rhythm','<div class="plan-list">'+[['Monday','Full body A · optional weigh-in'],['Tuesday','Cardio & stretch A · walk'],['Wednesday','Full body B'],['Thursday','Cardio & stretch B · bike'],['Friday','Full body C'],['Saturday','Rest'],['Sunday','Rest']].map(([d,n])=>'<div class="plan-row"><span>'+d+'</span><strong>'+n+'</strong></div>').join('')+'</div><p class="small muted">Seven movements per strength day (two light sets each on good days); five main movements on low-energy days. Easy cardio and stretching in between. Swap days or take extra recovery as needed.</p>')+
section('The approach','<details open><summary>First weeks · Ease back in</summary><p>Ask your clinician what exercise and progression are appropriate before starting. Keep each session comfortable. One or two light working sets per movement are enough; rest until ready. No circuits, intervals, breath-holding or training to failure.</p></details><details><summary>When you are ready · Consistency</summary><p>The energy check-in adjusts exercise selection, working sets, rep targets and cardio time. In Steady mode, the app uses completed sets, reps, recorded load and exercise difficulty to offer new targets and alternatives. Full A can offer barbell bench press after repeated comparable, easy-rated dumbbell sessions. Barbell and dumbbell weights are never converted or combined. You choose if and when to change; the app cannot establish medical readiness. Normal strength sessions are planned for 50–60 minutes including warm-up and cool-down. Finish earlier when needed; do not rush your rest periods.</p></details><details><summary>Optional assisted pull-ups</summary><p>Use generous assistance if comfortable and appropriate for you. Use the same band or setup for comparable logs. Band color does not have a standardized resistance. A light pulldown is a suitable substitute.</p></details>'+safetyMarkup()+'<p class="small muted">General guidance: <a href="https://www.mayoclinic.org/diseases-conditions/supraventricular-tachycardia/diagnosis-treatment/drc-20355249" target="_blank" rel="noopener">Mayo Clinic — SVT</a> · <a href="https://www.heart.org/en/health-topics/cardiac-rehab/getting-physically-active/develop-a-physical-activity-plan-for-you" target="_blank" rel="noopener">American Heart Association — Physical activity</a>.</p>')+
section('Settings',suggestionSettings()+hydrationSettings()+'<label class="routine-row"><input id="hideWeight" type="checkbox" class="check" '+(hiddenWeight()?'checked':'')+'><span class="description"><div>Keep weight off Training dashboard</div><small>Weight remains available in Stats if you choose to log it.</small></span></label><label class="field-wrap section-gap"><span class="field-label">Program start date</span><input type="date" id="startDate" value="'+state.start+'"></label><p class="small muted">Saved historical workouts retain their type.</p>'+btn('Save start date','save-start','primary'))+
section('Your data & backups','<p class="small muted">All entries live on this device. They do not sync between devices and can be lost if browser data is cleared. Export regular backups; never publish your backups or logs.</p><div class="buttons">'+btn('Export backup','export-json','primary')+btn('Import backup','import-json')+btn('Export CSV','export-csv')+'</div><p class="small muted">On iPhone: open the published app in Safari, use Share, then Add to Home Screen. Keep using the same installed app and browser.</p>');
}
function safetyMarkup(){return '<div class="notice safety"><strong>Take your time. Listen to your body.</strong><p>Get clinician guidance before starting. If you experience new palpitations, unusual shortness of breath, lightheadedness or other symptoms, stop and seek medical guidance before resuming. Call 911 for chest pain, fainting, severe shortness of breath, or a sudden racing heartbeat with dizziness.</p><p>No app can determine a safe heart rate or diagnose a rhythm. Follow your clinician’s individual plan.</p></div>'}
function readinessCard(d){
 const r=readiness(d),a=profile(d),t=type(d);
 const copy=isStrength(t)||r==='rest'?a.text:({good:'Easy conversational cardio, followed by gentle stretching.',okay:'Shorter, comfortable cardio and stretching. Take breaks as needed.',tired:'Try a little gentle movement or stretching only; rest if needed.', '':'Choose your energy level to see today’s plan.'})[r];
 return '<section class="card readiness"><div class="card-title"><h2>How are you feeling today?</h2><span class="tag">'+h(a.label)+'</span></div><div class="ready-grid" role="group" aria-label="Pre-workout readiness">'+['good','okay','tired','rest'].map(k=>'<button class="ready-btn '+(r===k?'chosen':'')+'" data-action="ready" data-value="'+k+'" aria-pressed="'+(r===k)+'"><span>'+({good:'●',okay:'◐',tired:'○',rest:'—'})[k]+'</span><strong>'+h(READY[k].name)+'</strong></button>').join('')+'</div><p class="small muted">'+h(copy)+'</p><p class="small muted">If you feel unwell, rest. Follow your clinician’s exercise guidance.</p></section>';
}
let restUntil=0,restTicker=null;
function restTimerMarkup(){return '<div class="rest-control"><div><strong id="restDisplay">Rest as needed</strong><span>Resume only when you feel comfortable.</span></div><button class="btn ghost" data-action="rest-start">2 min rest</button><button class="btn ghost" data-action="rest-stop">Reset</button></div>'}
function paintRest(){const el=$('#restDisplay');if(!el)return;const secs=Math.max(0,Math.ceil((restUntil-Date.now())/1000));el.textContent=restUntil&&!secs?'Rest longer if needed':secs?Math.floor(secs/60)+':'+pad(secs%60):'Rest as needed';}

function render(){
$('#todayLabel').textContent=fmt(today(),{weekday:'short',month:'short',day:'numeric'});
document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});
$('#app').innerHTML=({training,calendar,progress,hydration,plan:program})[tab]();paintRest();
}
function updateSessionField(field,value){const s=session(selected,type(selected),true);s[field]=value;save(false)}
function preserveHistorical(){for(const [d,day] of Object.entries(state.days))if(!day.override&&Object.keys(day.sessions||{}).length)day.override=type(d)}
document.addEventListener('click',ev=>{
const b=ev.target.closest('button');if(!b)return;
if(b.dataset.tab){nav(b.dataset.tab);return}
const a=b.dataset.action,v=b.dataset.value;if(!a)return;
if(a==='ready'){if(!['good','okay','tired','rest'].includes(v))return;updateSessionField('readiness',v);state.days[selected].readiness=v;save(false);render()}
else if(a==='rest-start'){restUntil=Date.now()+120000;clearInterval(restTicker);restTicker=setInterval(paintRest,250);paintRest()}
else if(a==='rest-stop'){restUntil=0;clearInterval(restTicker);paintRest()}
else if(a==='goto')selectDate(v);
else if(a==='day-prev')selectDate(add(selected,-1));
else if(a==='day-next')selectDate(add(selected,1));
else if(a==='day-today')selectDate(today());
else if(a==='save-weighin'){const el=$('#mondayWeight'),v=Number(el.value);if(!isMonday(selected)||!el.value||!Number.isFinite(v)||v<=0){toast('Enter a valid weight.');return}(state.metrics[selected]??={}).weight=v;save(false);render();toast('Monday weigh-in saved.')}
else if(a==='goto-clothing'){progressMonth=month(selected);nav('progress');$('#clothingCard')?.scrollIntoView({behavior:'smooth'})}
else if(a==='open-clothing-month'){progressMonth=v;render();$('#clothingCard')?.scrollIntoView({behavior:'smooth'})}
else if(a==='save-clothing'){const d=$('#clothingDate').value;if(!validDate(d)||month(d)!==progressMonth){toast('Choose a date in this month.');return}const r={date:d,pantsSize:$('#pantsSize').value.trim(),pantsFit:$('#pantsFit').value,shirtSize:$('#shirtSize').value.trim(),shirtFit:$('#shirtFit').value,beltNotch:$('#beltNotch').value.trim(),notes:$('#clothingNotes').value.trim()};if(!Object.entries(r).some(([k,v])=>k!=='date'&&v)){toast('Enter at least one clothing detail.');return}(state.clothing??={})[progressMonth]=r;save(false);render();toast('Clothing check-in saved.')}
else if(a==='water-prev'||a==='water-next'||a==='water-today'||a==='water-goto'){const d=a==='water-today'?today():a==='water-goto'?v:add(waterDate,a==='water-prev'?-1:1);if(validDate(d)&&d<=today()){waterDate=d;render()}}
else if(a==='water-add'||a==='water-custom'){const n=Number(a==='water-add'?v:$('#waterCustom').value);if(!logWater(waterDate,n)){toast('Enter a positive amount already consumed.');return}save(false);render();toast(n+' fl oz recorded.')}
else if(a==='water-undo'||a==='water-remove'){const entries=state.hydration?.[waterDate];const i=a==='water-undo'?(entries?.length??0)-1:Number(v);if(Array.isArray(entries)&&Number.isInteger(i)&&i>=0&&i<entries.length){entries.splice(i,1);if(!entries.length)delete state.hydration[waterDate];save(false);render();toast('Entry removed.')}}
else if(a==='save-water-target'){const n=Number($('#waterTarget').value);if(!Number.isFinite(n)||n<=0||n>128){toast('Choose a target from 1–128 fl oz.');return}(state.settings??={}).waterTarget=n;save(false);render();toast('Water target saved.')}
else if(a==='sauna-add'){const s=session(selected,type(selected),true);s.sauna=true;s.saunaRounds=saunaRounds(s);if(s.saunaRounds.length<50)s.saunaRounds.push({start:'',minutes:''});save(false);render()}
else if(a==='sauna-remove'){const s=session(selected,type(selected),true);const i=Number(v),rows=saunaRounds(s);if(!Number.isInteger(i)||i<0||i>=rows.length)return;if(Object.values(rows[i]).some(x=>x!==''&&x!=null)&&!confirm('Remove this logged sauna session?'))return;rows.splice(i,1);s.saunaRounds=rows;save(false);render()}
else if(a==='toggle-rest'){const s=session(selected,type(selected),true);s.skipped=!s.skipped;s.complete=false;save(false);render();toast(s.skipped?'Rest day recorded.':'Rest day reopened.')}
else if(a==='toggle-complete'){const s=session(selected,type(selected),true);s.complete=!s.complete;if(s.complete)s.skipped=false;save(false);render();toast(s.complete?'Session marked complete.':'Session reopened.')}
else if(a==='set-intensity'){if(!Object.hasOwn(MODES,v))return;(state.settings??={}).intensity=v;save(false);render();toast('Progression mode: '+MODES[v].label)}
else if(a==='choose-variant'){
 const [current,target]=v.split(':'),x=catalog(type(selected)).find(x=>x.id===current),base=x&&slotFor(type(selected),current),opt=x&&offeredVariant(selected,x);
 if(!base||!opt||opt.target.id!==target||chosenExercise(selected,base).id!==current)return;
 const ss=session(selected,type(selected),true);(ss.exerciseChoices??={})[base.id]=target;save(false);render();toast('Exercise updated for this session.');
}
else if(a==='rate-exercise'){const [id,raw]=v.split(':');const rating=Number(raw);if(!catalog(type(selected)).some(x=>x.id===id)||!validRating(rating))return;const ss=session(selected,type(selected),true);ss.ratings??={};if(ss.ratings[id]===rating)delete ss.ratings[id];else ss.ratings[id]=rating;save(false);render()}
else if(a==='reset-type'){if(state.days[selected])state.days[selected].override=planned(selected);save(false);render()}
else if(a==='add-set'||a==='remove-set'){const ex=catalog(type(selected)).find(x=>x.id===v);if(!ex)return;const n=rowCount(selected,ex);if(a==='add-set'&&n<3&&readiness(selected)==='good')setEntry(selected,v,n);else if(a==='remove-set'){const row=existing(selected).exercises?.[v];if(row?.length&&(!row.at(-1)||!Object.values(row.at(-1)).some(x=>x!==''&&x!==false&&x!=null)||confirm('Remove the last logged set?'))){row.pop();}}save(false);render()}
else if(a==='cal-prev'||a==='cal-next'||a==='cal-now'){calMonth=a==='cal-now'?month(today()):moveMonth(calMonth,a==='cal-prev'?-1:1);render()}
else if(a==='goal-prev'||a==='goal-next'){progressMonth=moveMonth(progressMonth,a==='goal-prev'?-1:1);render()}
else if(a==='save-goals'){save(false);render();toast('Benchmarks saved.')}
else if(a==='save-checkin'){save(false);render();toast('Check-in saved.')}
else if(a==='edit-checkin'){selected=v;nav('progress')}
else if(a==='save-start'){const val=$('#startDate').value;if(!validDate(val)){toast('Choose a valid start date.');return}preserveHistorical();state.start=val;save(false);render();toast('Program start updated.')}
else if(a==='export-json')download('REIGN-backup-'+today()+'.json',JSON.stringify(state,null,2),'application/json')
else if(a==='export-csv')exportCSV()
else if(a==='import-json')$('#importFile').click()
});
document.addEventListener('input',ev=>{
const el=ev.target,f=el.dataset.field;if(!f||el.type==='checkbox'||f==='pull-method'||f==='pull-band')return;
if(el.type==='number'&&el.value!==''&&(!Number.isFinite(+el.value)||+el.value<0||f==='rpe'&&+el.value>10)){return}
const value=el.type==='number'?(el.value===''?'':Number(el.value)):el.value;
if(f==='nutrition-creatine'||f==='nutrition-protein'){const d=el.dataset.date;if(!validDate(d))return;(state.nutrition??={})[d]??={};state.nutrition[d][f.slice(10)]=value;save(false);return}
if(['sauna-minutes','sauna-start','sauna-temperature','sauna-cooldown'].includes(f)){
 const ss=session(selected,type(selected),true),rows=saunaRounds(ss),i=Number(el.dataset.round);if(!Number.isInteger(i)||i<0||i>=rows.length)return;
 if(f==='sauna-start'&&value!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return;
 rows[i][f.slice(6)]=value;ss.saunaRounds=rows;save(false);updateSaunaTotals();return;
}
if(f==='pull-bandnote'){setEntry(selected,'pullup',+el.dataset.set).bandNote=value;save(false)}
else if(f==='reps'||f==='weight'){setEntry(selected,el.dataset.ex,+el.dataset.set)[f]=value;save(false)}
else if(f.startsWith('metric-')){(state.metrics[selected]??={})[f.slice(7)]=value;save(false)}
else if(f.startsWith('goal-')){(state.goals[progressMonth]??={})[f.slice(5)]=value;save(false)}
else updateSessionField(f,value)
});
document.addEventListener('change',ev=>{
const el=ev.target,f=el.dataset.field;if(el.id==='selectDate'){selectDate(el.value);return}
if(el.id==='hideWeight'){(state.settings??={}).hideWeight=el.checked;save(false);render();return}
if(el.id==='readiness'||el.id==='cardioActivity'){updateSessionField(el.id,el.value);render();return}
if(el.id==='waterDate'){if(validDate(el.value)&&el.value<=today()){waterDate=el.value;render()}return}
if(f==='pull-method'||f==='pull-band'){
 const i=Number(el.dataset.set);if(!Number.isInteger(i)||i<0||i>=3)return;
 const r=setEntry(selected,'pullup',i);
 if(f==='pull-method'){
   if(el.value&&!Object.hasOwn(PULL_METHODS,el.value))return;
   if(el.value){const old=pullMethod(r);r.assistMethod=el.value;if((el.value==='machine'||el.value==='other')&&(old==='strict'||old==='band'))r.weight='';if(el.value==='strict')r.weight=0;if(el.value==='band'){r.weight='';if(r.band===undefined)r.band='';}}
   else delete r.assistMethod;
 }else {if(el.value&&!Object.hasOwn(BANDS,el.value))return;r.band=el.value}
 save(false);render();return;
}
if(el.id==='checkinDate'){if(validDate(el.value)){selected=el.value;render()}return}
if(el.id==='workoutType'){if(Object.hasOwn(TYPES,el.value)){(state.days[selected]??={sessions:{}}).override=el.value;save(false);render()}return}
if((f==='reps'||f==='weight')&&el.type==='number'){const ss=existing(selected);if(validRating(ss.ratings?.[el.dataset.ex])){const ex=catalog(type(selected)).find(x=>x.id===el.dataset.ex);if(ex){const panel=el.closest('.exercise');const existingRatings=panel?.querySelector('.rating-panel');if(existingRatings){let ending=existingRatings.nextElementSibling;if(ending?.classList.contains('coach-tip')||ending?.classList.contains('coach-unavailable'))ending.remove();const hist=exerciseHistory(selected,ex.id,true);const rec=hist[0]?.date===selected?nextSuggestion(ex,hist):null;existingRatings.insertAdjacentHTML('afterend',rec?suggestionMarkup(ex,rec,'Next-session suggestion'):'<div class="small muted coach-unavailable">'+'Suggestions require completed logged sets and a difficulty rating.'+'</div>');}}}return}
if(el.type!=='checkbox'||!f)return;
if(f==='exercise'){const ex=catalog(type(selected)).find(x=>x.id===el.dataset.ex);if(ex)checkAll(selected,ex);return}
if(f==='setdone'){setEntry(selected,el.dataset.ex,+el.dataset.set).done=el.checked;save(false);render();return}
if(f==='sauna'){const ss=session(selected,type(selected),true);ss.sauna=el.checked;if(el.checked&&!saunaRounds(ss).length)ss.saunaRounds=[{start:'',minutes:''}];save(false);render();return}
if(f==='mob'){const s=session(selected,type(selected),true);(s.mob??={})[el.dataset.mob]=el.checked;save(false);render();return}

});
function download(name,data,mime){let u=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);toast('Export prepared.')}
function exportCSV(){
 const header=['Date','Session','Completed','Exercise','Set','Reps/seconds','Weight or assistance (lb)','Set complete','Difficulty (1–5)','Cardio minutes','Distance mi','Avg HR','Effort','Notes','Weight lb','Waist in','Pull-ups','Push-ups','Hang seconds','Resting HR','Mobility movements completed','Session minutes','Pull-up assistance method','Band color / description','Water intake fl oz','Pants size','Pants fit','Shirt size','Shirt fit','Belt notch','Clothing notes','Readiness','Legacy symptoms (prior versions only)','Cardio activity','Sauna used','Sauna minutes','Rest day logged','Creatine g','Protein g','Sauna session number','Sauna time of day','Sauna session minutes','Sauna temperature °F','Sauna cooldown minutes'];
 const cells=[header],row=(columns={})=>{const r=Array(header.length).fill('');for(const [i,v] of Object.entries(columns))r[+i]=v??'';cells.push(r)};
 for(const d of Object.keys(state.days).sort()){
   for(const [t,s] of Object.entries(state.days[d].sessions||{})){
     const base={0:d,1:TYPES[t]?.name||t,2:!!s.complete};
     row({...base,9:s.minutes,10:s.distance,11:s.hr,12:s.rpe,13:s.notes,20:Object.keys(s.mob||{}).filter(k=>s.mob[k]).map(k=>MOB.find(x=>x[0]===k)?.[1]||k).join('; '),21:s.sessionMinutes,31:s.readiness,32:s.symptoms,33:s.cardioActivity,34:s.sauna?'Yes':'',35:saunaMinutes(s)||'',36:s.skipped?'Yes':''});
     for(const [i,x] of saunaRounds(s).entries())if(x.start||finiteEntry(x.minutes)||finiteEntry(x.temperature)||finiteEntry(x.cooldown))row({...base,1:'Sauna round',34:s.sauna?'Yes':'Not selected',39:i+1,40:x.start??x.time,41:x.minutes,42:x.temperature,43:x.cooldown});
     const ids=new Set([...Object.keys(s.exercises||{}),...Object.keys(s.ratings||{})]);
     for(const ex of ids){
       const common={...base,3:catalog(t).find(x=>x.id===ex)?.name||ex,8:s.ratings?.[ex]};
       const entries=s.exercises?.[ex]||[];
       if(!entries.length)row(common);
       for(const [i,r] of entries.entries())row({...common,4:i+1,5:r.reps,6:r.weight,7:!!r.done,22:ex==='pullup'?pullLabel(r):'',23:ex==='pullup'&&pullMethod(r)==='band'?bandLabel(r):''});
     }
   }
 }
 for(const d of metricRecords()){
   const r=state.metrics[d];row({0:d,1:'Check-in',14:r.weight,15:r.waist,16:r.pullups,17:r.pushups,18:r.hang,19:r.resthr});
 }
 for(const d of Object.keys(state.hydration||{}).sort())row({0:d,1:'Hydration',24:waterTotal(d)});
 for(const [d,n] of Object.entries(state.nutrition||{}).sort())if(finiteEntry(n.creatine)||finiteEntry(n.protein))row({0:d,1:'Daily nutrition',37:n.creatine,38:n.protein});
 for(const [m,r] of Object.entries(state.clothing||{}).sort())row({0:r.date,1:'Monthly clothing fitment',25:r.pantsSize,26:r.pantsFit,27:r.shirtSize,28:r.shirtFit,29:r.beltNotch,30:r.notes});
 const safe=x=>{let s=String(x??'');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 download('REIGN-log-'+today()+'.csv',cells.map(r=>r.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function validBackup(p){if(!p||p.app!=='reign'||p.version!==1||!validDate(p.start)||!plain(p.days)||!plain(p.metrics)||!plain(p.goals)||p.settings!==undefined&&(!plain(p.settings)||p.settings.intensity!==undefined&&!Object.hasOwn(MODES,p.settings.intensity)||p.settings.hideWeight!==undefined&&typeof p.settings.hideWeight!=='boolean'||p.settings.waterTarget!==undefined&&(!finiteEntry(p.settings.waterTarget)||Number(p.settings.waterTarget)<=0||Number(p.settings.waterTarget)>128)))return false;if(p.nutrition!==undefined&&(!plain(p.nutrition)||Object.entries(p.nutrition).some(([d,n])=>!validDate(d)||!plain(n)||Object.entries(n).some(([k,v])=>!['creatine','protein'].includes(k)||v!==''&&!finiteEntry(v)))))return false;if(p.hydration!==undefined&&(!plain(p.hydration)||Object.entries(p.hydration).some(([d,rows])=>!validDate(d)||!Array.isArray(rows)||rows.some(x=>!plain(x)||!finiteEntry(x.oz)||Number(x.oz)<=0||Number(x.oz)>256||typeof x.at!=='string'||!Number.isFinite(Date.parse(x.at))))))return false;if(p.clothing!==undefined&&(!plain(p.clothing)||Object.entries(p.clothing).some(([m,r])=>!plain(r)||!validDate(r.date)||month(r.date)!==m||Object.values(r).some(v=>typeof v!=='string'))))return false;for(const [d,b] of Object.entries(p.days)){if(!validDate(d)||!plain(b)||!plain(b.sessions)||b.override&&!Object.hasOwn(TYPES,b.override))return false;for(const [t,s] of Object.entries(b.sessions)){if(!Object.hasOwn(TYPES,t)||!plain(s)||s.saunaRounds!==undefined&&(!Array.isArray(s.saunaRounds)||s.saunaRounds.length>50||s.saunaRounds.some(x=>!plain(x)||(x.start??x.time??'')!==''&&(typeof (x.start??x.time)!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.start??x.time))||['minutes','temperature','cooldown'].some(k=>x[k]!==undefined&&x[k]!==''&&!finiteEntry(x[k]))))||s.exerciseChoices!==undefined&&(!plain(s.exerciseChoices)||Object.entries(s.exerciseChoices).some(([id,v])=>!TYPES[t]?.ex?.some(x=>x.id===id)||![id,...(VARIANTS[id]||[]).map(x=>x.id)].includes(v)))||s.exercises&&!plain(s.exercises)||s.mob&&!plain(s.mob)||s.ratings!==undefined&&(!plain(s.ratings)||Object.entries(s.ratings).some(([id,r])=>!catalog(t).some(x=>x.id===id)||!validRating(r))))return false;for(const rows of Object.values(s.exercises||{}))if(!Array.isArray(rows)||rows.length>3||rows.some(r=>!plain(r)||r.assistMethod!==undefined&&!Object.hasOwn(PULL_METHODS,r.assistMethod)||r.band!==undefined&&r.band!==''&&!Object.hasOwn(BANDS,r.band)||r.bandNote!==undefined&&typeof r.bandNote!=='string'))return false}}for(const [d,m] of Object.entries(p.metrics)){if(!validDate(d)||!plain(m)||Object.values(m).some(v=>typeof v!=='number'&&typeof v!=='string'))return false}for(const [m,g] of Object.entries(p.goals)){if(!/^\d{4}-\d{2}$/.test(m)||!plain(g)||Object.values(g).some(v=>typeof v!=='number'&&typeof v!=='string'))return false}return true}
function plain(x){return !!x&&typeof x==='object'&&!Array.isArray(x)}
$('#importFile').addEventListener('change',async ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;try{const p=JSON.parse(await f.text());if(!validBackup(p))throw Error('Invalid backup');if(!confirm('Replace this device’s current training log with this backup? Export your current data first if needed.'))return;state=migrateV2(p);save(false);render();toast('Backup restored.')}catch{toast('Could not import: choose a valid REIGN backup.')}});
render();
