import {addDays,addMonths,daysIn,isDate,p2,zl} from './util.js';
import {wrapOf} from './inv.js';
export const cleanCat=n=>String(n||'').replace(/^\s*\d+\s*[.)]\s*/,'').trim();
export const subsMap=cfg=>{const m={};cfg.cats.forEach(c=>c.subs.forEach(s=>m[s.id]={...s,cat:c}));return m};
/* ⚡ speed with many years of entries: results that depend only on the list of entries are remembered for that list
   (the app gets a new list on every change from Firestore, so a remembered result is never stale; nothing changes entries in place) */
const LIVE=new WeakMap(),BYM=new WeakMap(),BAL=new WeakMap();
export const liveOf=tx=>{let r=LIVE.get(tx);if(!r){r=tx.filter(t=>!t.deleted&&isDate(t.date));LIVE.set(tx,r)}return r};
/* entries of a month ('YYYY-MM') or a year ('YYYY') without scanning everything */
export function inPeriod(tx,prefix){if(prefix.length!=7&&prefix.length!=4)return tx.filter(t=>t.date&&t.date.startsWith(prefix));
  let m=BYM.get(tx);if(!m){m=new Map();for(const t of tx){const k=(t.date||'').slice(0,7);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(t)}BYM.set(tx,m)}
  if(prefix.length==7)return m.get(prefix)||[];const out=[];for(let i=1;i<=12;i++){const a=m.get(prefix+'-'+String(i).padStart(2,'0'));if(a)for(const t of a)out.push(t)}return out}
/* ⏳ entries of a month up to a day (the previous month „do tego samego dnia” while the current one still lasts) */
export const upToDay=(tx,ym,day)=>inPeriod(tx,ym).filter(t=>t.date&&+t.date.slice(8)<=day);
/* currency of every account (PLN when not set) */
const curMap=cfg=>{const m={};cfg.accs.forEach(a=>m[a.id]=a.cur||'PLN');return m};
export function balance(cfg,tx,id,before){const open=cfg.accs.find(a=>a.id===id)?.open||0;
  /* per account: its changes sorted by date with running sums – the balance before a date is one binary search */
  let ix=BAL.get(tx);if(!ix){const per=new Map(),put=(a,d,v)=>{let L=per.get(a);if(!L)per.set(a,L=[]);L.push([d,v])};
    for(const t of tx){const d=t.date??'';if(t.acc!=null)put(t.acc,d,t.type=='inc'||t.type=='adj'||t.type=='invs'?t.amount:-t.amount);if(t.type=='tr'&&t.to!=null)put(t.to,d,t.amount2??t.amount)}
    ix=new Map();for(const[a,L]of per){L.sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0);const ds=L.map(x=>x[0]),cum=[0];for(const x of L)cum.push(cum[cum.length-1]+x[1]);ix.set(a,{ds,cum})}BAL.set(tx,ix)}
  const e=ix.get(id);if(!e)return open;let lo=0,hi=e.ds.length;while(lo<hi){const mid=(lo+hi)>>1;if(e.ds[mid]<before)lo=mid+1;else hi=mid}
  return open+e.cum[lo]}
/* 🚫 no minus (a real account cannot have one): add = new or changed entries (a changed one keeps its id, it replaces the old one;
   one with deleted:true is taken away – a deleted income / transfer in, an unticked fixed income; deleted:false brings one back – „Przywróć”, „Cofnij”).
   Every account they touch – current, sub-account, savings (not investments: their value moves with prices) – is checked day by day
   from the earliest date of the change on (later and future-dated entries too): the end-of-day balance must not go below zero.
   An account that already shows a minus (old data) may still get entries that do not make that day worse.
   → {acc,date,bal} of the first such day, or null */
export const NEG_GRPS=['cur','sub','sav'];
export function balDrop(cfg,tx,add){const ids=new Set(add.map(t=>t.id)),old=tx.filter(t=>ids.has(t.id)),nw=tx.filter(t=>!ids.has(t.id)).concat(add.filter(t=>!t.deleted)),from={};
  const put=(a,d)=>{if(a&&(!from[a]||d<from[a]))from[a]=d};for(const t of [...old,...add])if(isDate(t.date)){put(t.acc,t.date);if(t.type=='tr')put(t.to,t.date)}
  for(const[id,d]of Object.entries(from)){const a=cfg.accs.find(x=>x.id===id);if(!a||!NEG_GRPS.includes(a.grp))continue;
    const days=[...new Set([...tx,...add].filter(t=>t.date>=d&&(t.acc===id||(t.type=='tr'&&t.to===id))).map(t=>t.date))].sort();
    for(const x of days){const b=balance(cfg,nw,id,addDays(x,1));if(b<0&&b<balance(cfg,tx,id,addDays(x,1)))return{acc:id,date:x,bal:b}}}
  return null}
/* whose an account is: Mati / Wercia / Wspólne (older accounts without owner – by the name) */
/* whose a fixed payment / income / transfer is: „Dotyczy” set by hand (f.who), otherwise the owner of its account */
export const fixedWho=(cfg,f)=>f.goal?'Wspólne':f.who||ownerOf(cfg.accs.find(a=>a.id===f.acc));
/* 👥 does a person see it on their phone: things of the other person stay hidden (shared ones and unknown – everybody) */
export const seenBy=(w,who)=>!who||(w!='Mati'&&w!='Wercia')||w==who;
export const ownerOf=a=>a?.owner||(/wercia|weronika/i.test(a?.name||'')?'Wercia':/mati/i.test(a?.name||'')?'Mati':'Wspólne');
/* 🐷 savings and investment accounts in złoty (also archived ones – money moved out of them still counts), of one owner or all */
export const savIds=(cfg,owner)=>cfg.accs.filter(a=>(a.grp=='sav'||a.grp=='inv')&&(!a.cur||a.cur=='PLN')&&(!owner||ownerOf(a)==owner)).map(a=>a.id);
/* 🐷 what was really put aside in a month ('YYYY-MM') or a year ('YYYY'): money moved into these accounts minus money taken out
   (transfers, PPK, income booked on them, spending from them); a transfer between two of them cancels out.
   Value changes of investments (adj val – prices, valuations, the automat) are NOT put aside – they come back apart as gain. */
export function savFlow(cfg,tx,ids,prefix){const S=new Set(ids);let flow=0,gain=0;
  for(const t of inPeriod(tx,prefix)){if(!t.date.startsWith(prefix))continue;let v=0;
    if(S.has(t.acc))v+=t.type=='inc'||t.type=='adj'||t.type=='invs'?t.amount:-t.amount;if(t.type=='tr'&&S.has(t.to))v+=t.amount2??t.amount;
    if(t.type=='adj'&&t.val)gain+=v;else flow+=v}
  return{flow,gain}}
/* budget sums count złoty only – other currencies are summed apart (agg().fx) */
/* projects outside the everyday budget (one-off trips, renovations) are not counted in plans and analyses */
export const outProj=cfg=>new Set((cfg.projs||[]).filter(p=>p.inBudget===false).map(p=>p.id));
/* 🤝 „za kogoś”: an expense paid for someone who gives it back (forWho = who) and its returns (inc with forOf = the expense) stay outside the
   budget – the account balance and 🪙 drobne work as usual. „Nie odda – wlicz do budżetu” (forBud) brings the expense back and its returns
   become ordinary refunds (refundOf). One rule for every place that counts the budget; also projects outside the budget (op = outProj). */
/* 🔍 the sum of what the search found (Mati 29.11): spent = expenses minus their refunds (also 🤝 returns), came in = other incomes;
   only złoty accounts (fx = entries in other currencies, left out); this year / this month by `today`; from = the oldest entry */
export function findSumP(cfg,L,today){const cm=Object.fromEntries((cfg?.accs||[]).map(a=>[a.id,a.cur||'PLN'])),y=today.slice(0,4),m=today.slice(0,7);
  const r={exp:0,inc:0,n:0,y:0,m:0,from:'',fx:0};
  for(const t of L){if(t.type!='exp'&&t.type!='inc')continue;if((cm[t.acc]||'PLN')!='PLN'){r.fx++;continue}
    r.n++;if(!r.from||t.date<r.from)r.from=t.date;
    if(t.type=='inc'&&!t.refundOf&&!t.forOf){r.inc+=t.amount;continue}
    const v=t.type=='exp'?t.amount:-t.amount;r.exp+=v;if(t.date.startsWith(y))r.y+=v;if(t.date.startsWith(m))r.m+=v}
  return r}
export const offBud=(t,op)=>!!((t.proj&&op?.has(t.proj))||(t.forWho&&!t.forBud)||(t.forOf&&!t.refundOf));
/* open „za kogoś”: what is still to be given back, oldest first – {t,who,ret,left} */
export function forOpenP(tx){const L=liveOf(tx),ret={};for(const t of L)if(t.forOf&&t.type=='inc')ret[t.forOf]=(ret[t.forOf]||0)+t.amount;
  return L.filter(t=>t.type=='exp'&&t.forWho&&!t.forBud).map(t=>({t,who:t.forWho,ret:ret[t.id]||0,left:t.amount-(ret[t.id]||0)}))
    .filter(x=>x.left>0).sort((a,b)=>a.t.date.localeCompare(b.t.date))}
/* 🔸 jednorazowe (Y2): a big purchase that will not repeat (t.once, from ONCE_MIN) – in the month's sums and plan as usual, but averages,
   hints, anomalies, the cushion and the e-mail comparisons are counted without it (base = true); its refunds go with it */
export const ONCE_MIN=30000;
const ONCE=new WeakMap();
const onceIds=tx=>{let r=ONCE.get(tx);if(!r){r=new Set();for(const t of tx)if(t.once&&!t.deleted)r.add(t.id);ONCE.set(tx,r)}return r};
const isOnce=(t,ids)=>!!t.once||(!!t.refundOf&&ids.has(t.refundOf));
export function actuals(cfg,tx,ym,base){const sm=subsMap(cfg),act={},cm=curMap(cfg),op=outProj(cfg),oi=base?onceIds(tx):null;
  inPeriod(tx,ym).forEach(t=>{if(!t.date.startsWith(ym)||(cm[t.acc]||'PLN')!='PLN'||offBud(t,op)||(oi&&isOnce(t,oi)))return;const s=sm[t.sub];if(!s||(t.type!='exp'&&t.type!='inc'))return;
    act[t.sub]=(act[t.sub]||0)+(t.type==s.cat.type?t.amount:-t.amount)});return act}
/* budget state of a position or category; an empty plan counts as 0 zł, so any spending without a plan is "poza planem"
   k: zero (nothing planned, nothing spent) · ok · near (≥85%) · full (exactly the plan) · over · low (income still missing) */
export function status(type,plan,act){
  if(!plan&&!act)return{k:'zero',txt:'0 zł',pct:null,msg:''};
  if(type=='inc'){
    if(!plan)return{k:'ok',txt:'✓ spoza planu',pct:100,msg:`wpłynęło spoza planu: ${zl(act)}`};
    const pct=act/plan*100,r=Math.round(pct);
    return act>=plan?{k:'ok',txt:'✓ '+r+'%',pct,msg:act>plan?`✓ wpłynęło ${zl(act-plan)} więcej`:'✓ wpłynęło wszystko'}:{k:'low',txt:r+'%',pct,msg:`brakuje ${zl(plan-act)}`}}
  if(!plan)return{k:'over',txt:'▲ poza planem',pct:100,msg:`poza planem: ${zl(act)}`};
  const pct=act/plan*100,r=Math.round(pct);
  if(act>plan)return{k:'over',txt:'▲ '+r+'%',pct,msg:`przekroczono o ${zl(act-plan)}`};
  if(act==plan)return{k:'full',txt:'✓ 100%',pct,msg:'✓ plan wykonany co do grosza'};
  if(pct>=85)return{k:'near',txt:'● '+r+'%',pct,msg:`zostało tylko ${zl(plan-act)}`};
  return{k:'ok',txt:r+'%',pct,msg:`zostało ${zl(plan-act)}`}}
/* 📅 yearly expenses in the plan: the month an item is due (or paid) adds its amount to the plan of its position – computed, never stored,
   so copying a plan to the next month never carries it on. Due: every 12 / 6 / 4 / 3 / 2 / 1 months counted from its month; every 24 months from
   the last payment (before the first one – its month every year). Paid in this month (📅 „Zapłacone”) – the amount paid; paid up to 3 months early – not again
   (less for short periods: every 3 months – up to 2 months early, every month – only in that month, so the previous payment is never taken for this one). */
export const earlyN=it=>Math.min(3,Math.max(1,+it.every||12)-1);
const ymN=ym=>+ym.slice(0,4)*12+(+ym.slice(5,7))-1;
export function yearDueIn(it,ym){const e=Math.max(1,+it.every||12),m=+ym.slice(5,7)-1,m0=(+it.month||1)-1;
  if(12%e==0)return((m-m0)%e+e)%e==0;if(it.last){const d=ymN(ym)-ymN(it.last);return d>=0&&d%e==0}return m==m0}
/* 📅 every 2 years etc. (not a divisor of 12) has its term only through `last`: a new / edited one without it would be planned every year.
   The first term = the nearest month with this number not before `anchor` − 6 months and not before `now` (anchor = the old next term after a change of
   month, otherwise now) → `last` = that term − every. Returns null when `every` divides 12 (no `last` needed). */
export function yearLastFor(month,every,now,anchor){const e=+every||12;if(12%e==0)return null;let lo=addMonths(anchor||now,-6);if(lo<now)lo=now;
  let d=lo;while(+d.slice(5,7)!=+month)d=addMonths(d,1);return addMonths(d,-e)}
export function yearPlanOf(cfg,tx,ym){const sub={},items=[];
  for(const it of cfg.years||[]){if(!it.sub||!(+it.amount>0))continue;const paid=inPeriod(tx,ym).filter(t=>t.yearId===it.id&&t.type=='exp'&&!t.deleted).reduce((a,t)=>a+t.amount,0);
    let amt=0;if(paid)amt=paid;else if(yearDueIn(it,ym)){const early=[1,2,3].slice(0,earlyN(it)).some(k=>{const p=new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7)-1-k,1)).toISOString().slice(0,7);return inPeriod(tx,p).some(t=>t.yearId===it.id&&t.type=='exp'&&!t.deleted)});if(!early)amt=+it.amount}
    if(amt){sub[it.sub]=(sub[it.sub]||0)+amt;items.push({it,amt})}}
  return{sub,items}}
/* the plan of a month as used everywhere: what you typed + yearly expenses due that month */
export function planOf(cfg,plans,tx,ym){const p={...((plans||{})[ym]||{})};for(const[k,v]of Object.entries(yearPlanOf(cfg,tx,ym).sub))p[k]=(p[k]||0)+v;return p}
/* positions of yearly expenses – the 3-month average would spread their big payment over every month, so hints skip them */
export const yearSubs=cfg=>new Set((cfg.years||[]).map(it=>it.sub).filter(Boolean));
/* 📌 typed expenses and fixed / yearly payments – so one bill is never booked twice.
   A fixed payment matches an expense of the same position with an amount within 15% (a variable bill – any amount),
   or with its name in the note (amount within 50%). */
const nn=s=>String(s||'').toLowerCase().replace(/\d+/g,' ').replace(/[^\p{L} ]+/gu,' ').replace(/\s+/g,' ').trim();
const near=(a,b,p)=>Math.abs(a-b)<=b*p;
const fixLike=(f,t)=>(f.sub&&f.sub==t.sub&&(f.vary||near(t.amount,+f.amount||0,.15)))||(nn(f.name).length>=3&&nn(t.note).includes(nn(f.name))&&near(t.amount,+f.amount||0,.5));
/* 👥 a shared goal of transfers („Na konto wspólne – 4 000 zł, kto ile wpłaci”): fixedM {kind:'tr', goal:true, amount = both together, to,
   accs:{Mati,Wercia} (the usual source accounts), ids:[…] = the old fixed transfers joined into it – their entries still count}.
   It is ticked only when the linked transfers of the month cover the whole amount. */
export const goalIds=f=>[f.id,...(f.ids||[])];
export const goalOfTx=(cfg,t)=>(t?.fixedId&&(cfg.fixed||[]).find(f=>f.goal&&goalIds(f).includes(t.fixedId)))||null;
/* fixed items joined into a goal, but still in the database (an old backup, the other phone offline) – not counted a second time */
export function dropJoined(fixed){const gone=new Set(fixed.filter(f=>f.goal).flatMap(f=>f.ids||[]));return gone.size?fixed.filter(f=>!gone.has(f.id)):fixed}
export function goalStat(cfg,tx,f,ym){const ids=goalIds(f),by={Mati:0,Wercia:0,'Wspólne':0};
  const L=inPeriod(tx,ym).filter(t=>!t.deleted&&t.type=='tr'&&ids.includes(t.fixedId)).sort((a,b)=>a.date.localeCompare(b.date));
  for(const t of L){const o=ownerOf(cfg.accs.find(a=>a.id===t.acc)),p=o!='Wspólne'?o:by[t.who]!=null?t.who:o;by[p]+=t.amount2??t.amount}
  const sum=by.Mati+by.Wercia+by['Wspólne'],amount=+f.amount||0;
  return{L,by,sum,amount,miss:Math.max(0,amount-sum),over:Math.max(0,sum-amount),done:sum>=amount}}
/* what is still to come of a goal, as ordinary transfers from each person's account: up to the half of each, together exactly what is missing */
export function goalParts(cfg,tx,f,ym){const s=goalStat(cfg,tx,f,ym);if(!s.miss)return[];
  const h=Math.floor(s.amount/2),a=Math.max(0,h-s.by.Mati),b=Math.max(0,s.amount-h-s.by.Wercia),m=a+b?Math.round(s.miss*a/(a+b)):s.miss;
  return[['Mati',m],['Wercia',s.miss-m]].filter(x=>x[1]>0).map(([p,v])=>({...f,goal:false,id:f.id+'~'+p,amount:v,acc:f.accs?.[p]||f.acc,who:p}))}
/* the fixed list of a month with goals changed into those parts – for forecasts and warnings */
export const splitGoals=(cfg,tx,ym)=>(cfg.fixed||[]).flatMap(f=>f.goal?goalParts(cfg,tx,f,ym):[f]);
/* two fixed transfers to the same shared account, one from Mati and one from Wercia → can become one goal */
export function goalPairsP(cfg){const by={},acc=id=>cfg.accs.find(a=>a.id===id),pln=a=>a&&!a.archived&&(a.cur||'PLN')=='PLN';
  for(const f of cfg.fixed||[])if(f.kind=='tr'&&!f.goal&&!f.saveFor&&+f.amount>0&&pln(acc(f.acc))&&pln(acc(f.to)))(by[f.to]=by[f.to]||[]).push(f);
  return Object.entries(by).flatMap(([to,L])=>{const of=p=>L.filter(f=>ownerOf(acc(f.acc))==p),M=of('Mati'),W=of('Wercia');
    if(ownerOf(acc(to))!='Wspólne'||M.length!=1||W.length!=1||(cfg.fixed||[]).some(f=>f.goal&&f.to===to))return[];
    return[{to,Mati:M[0],Wercia:W[0],amount:+M[0].amount+ +W[0].amount,day:Math.max(+M[0].day||1,+W[0].day||1)}]})}
const fixedPaidIn=(tx,id,ym)=>inPeriod(tx,ym).some(x=>x.fixedId===id&&!x.deleted);
/* a new typed expense (not saved yet) → the unpaid fixed payment of its month it probably is */
export function fixedMatch(cfg,tx,t){if(t.type!='exp'||!isDate(t.date))return null;const ym=t.date.slice(0,7);
  const L=(cfg.fixed||[]).filter(f=>(f.kind||'exp')=='exp'&&!fixedPaidIn(tx,f.id,ym)&&fixLike(f,t));
  return L.sort((a,b)=>Math.abs(t.amount-a.amount)-Math.abs(t.amount-b.amount))[0]||null}
/* ticking a fixed payment → a typed expense of that month that is probably the same bill (not linked to anything yet), the closest amount first */
export function fixedTwin(cfg,tx,f,ym){if((f.kind||'exp')!='exp')return null;
  const L=inPeriod(tx,ym).filter(t=>!t.deleted&&t.type=='exp'&&!t.fixedId&&!t.yearId&&!t.slipOf&&!t.roundOf&&!t.ppk&&!t.payoff&&!t.forWho&&fixLike(f,t));
  return L.sort((a,b)=>Math.abs(a.amount-f.amount)-Math.abs(b.amount-f.amount))[0]||null}
/* 📅 the due month of a yearly expense closest to ym (±2 months; null when none) – the payment of that date */
export function yearDueNear(it,ym){let best=null;for(const k of [0,-1,1,-2,2]){const m=new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7)-1+k,1)).toISOString().slice(0,7);if(yearDueIn(it,m)){best=m;break}}return best}
/* a typed expense → the yearly expense it probably pays: the same position, amount within 25%, due within 2 months and not paid yet
   (paid = a payment from up to 3 months before the due month – less for items paid every 3 / 2 months / every month) */
export function yearMatch(cfg,tx,t){if(t.type!='exp'||!isDate(t.date))return null;const ym=t.date.slice(0,7);
  return(cfg.years||[]).find(it=>it.sub&&it.sub==t.sub&&+it.amount>0&&near(t.amount,+it.amount,.25)&&(()=>{const m=yearDueNear(it,ym);if(!m)return false;
    const from=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7)-1-earlyN(it),1)).toISOString().slice(0,10);return!tx.some(x=>x.yearId===it.id&&!x.deleted&&x.type=='exp'&&x.date>=from)})())||null}
/* positions whose fixed payments cost more than their plan (pl = the plan as used everywhere) */
export function fixedPlanGap(cfg,pl){const by={};for(const f of cfg.fixed||[])if((f.kind||'exp')=='exp'&&f.sub&&+f.amount>0)by[f.sub]=(by[f.sub]||0)+(+f.amount);
  const sm=subsMap(cfg);return Object.entries(by).filter(([id,v])=>sm[id]&&v>(pl[id]||0)).map(([id,v])=>({sub:sm[id],fix:v,plan:pl[id]||0}))}
/* "drobne": a card payment rounded up to the next full 5 / 10 zł, the difference × multiplier is put aside;
   an exact amount (e.g. 15,00) gives a full step only when rule.full is on – this is how Revolut does it */
export function roundUp(amt,r){const st=(+r.step||5)*100,rem=amt%st,base=rem?st-rem:(r.full?st:0);return base*(+r.mult||1)}
/* 📄 the end of a fixed payment's contract as of today: renew=='y' („przedłuża się sama co rok”) moves a passed end by whole years
   (29.02 → 28.02 in a shorter year); otherwise the typed date (a passed one → „Na dziś” asks whether you still pay – przegląd 13.12) */
export function untilOf(f,today){let u=f?.until||'';if(!isDate(u)||f.renew!='y')return u;const d=+u.slice(8);
  while(u<today){const ym=addMonths(u.slice(0,7),12);u=ym+'-'+p2(Math.min(d,daysIn(ym)))}return u}
export const fixedDate=(f,ym)=>ym+'-'+p2(Math.min(Math.max(1,+f.day||1),daysIn(ym)));
/* unpaid fixed costs that are overdue this month, due today or due tomorrow (tomorrow may already be next month) */
/* ⏳ the payment on day d falls in the free trial – nothing to pay */
export const onTrial=(f,d)=>!!f.trial&&f.kind!='inc'&&d<=f.trial;
export function dueAlerts(fixed,tx,today){const out=[],tom=addDays(today,1);
  const paid=(f,ym)=>tx.some(t=>t.fixedId===f.id&&t.date.startsWith(ym));
  for(const f of fixed){if(f.goal)continue; /* 👥 own reminders – goalDueP */
    const ym=today.slice(0,7),due=fixedDate(f,ym),tom2=fixedDate(f,tom.slice(0,7));
    /* ⏳ a free trial: nothing to pay up to its last day */
    if(f.trial&&f.kind!='inc'&&tom2<=f.trial)continue;
    if(f.kind=='inc'){if(!paid(f,ym)&&due<today)out.push({f,when:'inc',due});continue}
    if(!paid(f,ym)&&!onTrial(f,due)){if(due<today)out.push({f,when:'late',due});else if(due==today)out.push({f,when:'today',due});else if(due==tom)out.push({f,when:'tomorrow',due})}
    const tym=tom.slice(0,7);if(tym!=ym&&fixedDate(f,tym)==tom&&!paid(f,tym))out.push({f,when:'tomorrow',due:tom})}
  const ord={late:0,today:1,tomorrow:2,inc:3};return out.sort((a,b)=>ord[a.when]-ord[b.when]||a.due.localeCompare(b.due))}
/* bulk reconcile: diffs per account → transfers (too much → too little), leftovers → adjustments; investment accounts → value change */
export function planRecon(diffs){// diffs: [{id,d,inv,cur}] – transfers only between accounts of the same currency
  const ops=[];
  for(const cur of [...new Set(diffs.map(x=>x.cur||'PLN'))]){const D=diffs.filter(x=>(x.cur||'PLN')==cur);
    const pos=D.filter(x=>!x.inv&&x.d>0).map(x=>({...x})).sort((a,b)=>b.d-a.d),neg=D.filter(x=>!x.inv&&x.d<0).map(x=>({...x,d:-x.d})).sort((a,b)=>b.d-a.d);
    let i=0,j=0;while(i<pos.length&&j<neg.length){const a=Math.min(pos[i].d,neg[j].d);ops.push({kind:'tr',from:neg[j].id,to:pos[i].id,amount:a});pos[i].d-=a;neg[j].d-=a;if(!pos[i].d)i++;if(!neg[j].d)j++}
    pos.forEach(x=>{if(x.d)ops.push({kind:'adj',acc:x.id,amount:x.d})});neg.forEach(x=>{if(x.d)ops.push({kind:'adj',acc:x.id,amount:-x.d})})}
  diffs.filter(x=>x.inv&&x.d).forEach(x=>ops.push({kind:'val',acc:x.id,amount:x.d}));
  return ops}
/* ⚡ only the totals {inc,exp} of a month / year, remembered for the same list of entries (a new list after every change) and the same
   categories / accounts / projects – the Savings page, the cushion and the advisor ask for the same 6–12 past months on every redraw (C2) */
const aggMemo=new WeakMap();
export function aggTot(cfg,tx,prefix,base){const sig=JSON.stringify([cfg.cats.map(c=>[c.id,c.type,c.subs.map(s=>s.id)]),cfg.accs.map(a=>[a.id,a.cur||'']),(cfg.projs||[]).map(p=>[p.id,p.inBudget])]);
  let m=aggMemo.get(tx);if(!m||m.sig!==sig){m={sig,v:new Map()};aggMemo.set(tx,m)}
  const k=prefix+(base?'|b':'');let r=m.v.get(k);if(!r){const a=agg(cfg,tx,prefix,base);r={inc:a.inc,exp:a.exp,once:a.once};m.v.set(k,r)}return r}
/* base = without 🔸 jednorazowe; r.once = how much of r.exp they are (only without base) */
export function agg(cfg,tx,prefix,base){const sm=subsMap(cfg),cm=curMap(cfg),op=outProj(cfg),oi=onceIds(tx);
  const r={inc:0,exp:0,once:0,cat:{},sub:{},who:{},own:{},acc:{},day:{},fixed:0,big:[],n:0,fx:{inc:{},exp:{},cat:{},sub:{}}};
  /* own: spending by whose account it came from (Mati / Wercia / Wspólne) – „who” is only who typed it */
  const ow={};cfg.accs.forEach(a=>ow[a.id]=ownerOf(a));
  const add=(m,k,c,v)=>{const x=m[k]=m[k]||{};x[c]=(x[c]||0)+v};
  for(const t of inPeriod(tx,prefix)){if(!t.date.startsWith(prefix)||offBud(t,op))continue;const s=sm[t.sub];if(!s||(t.type!='exp'&&t.type!='inc'))continue;
    const a=(t.type==s.cat.type?1:-1)*t.amount,c=cm[t.acc]||'PLN';
    if(c!='PLN'){const F=r.fx;if(s.cat.type=='inc')F.inc[c]=(F.inc[c]||0)+a;else{F.exp[c]=(F.exp[c]||0)+a;add(F.cat,s.cat.id,c,a);add(F.sub,s.id,c,a)}continue}
    if(s.cat.type=='inc'){r.inc+=a;continue}
    if(isOnce(t,oi)){if(base)continue;r.once+=a}
    r.exp+=a;r.cat[s.cat.id]=(r.cat[s.cat.id]||0)+a;r.sub[s.id]=(r.sub[s.id]||0)+a;
    if(t.type=='exp'){r.n++;const w=t.who||'—',o=ow[t.acc]||'Wspólne';r.who[w]=(r.who[w]||0)+t.amount;r.own[o]=(r.own[o]||0)+t.amount;r.acc[t.acc]=(r.acc[t.acc]||0)+t.amount;
      const d=+t.date.slice(8);r.day[d]=(r.day[d]||0)+t.amount;if(t.fixedId)r.fixed+=t.amount;r.big.push(t)}
    else if(t.refundOf){const w=t.who||'—',o=ow[t.acc]||'Wspólne';r.who[w]=(r.who[w]||0)-t.amount;r.own[o]=(r.own[o]||0)-t.amount;r.acc[t.acc]=(r.acc[t.acc]||0)-t.amount}}
  r.big.sort((a,b)=>b.amount-a.amount);r.big=r.big.slice(0,5);return r}
/* 🏪 shops and places from the notes – złoty expenses without fixed payments, instalments, 🪙 drobne, ↩️ refunds, 📅 yearly and 💼 payslip notes;
   the same name written a bit differently counts as one. Analiza „Gdzie wydajemy” and the monthly e-mail; pre = 'YYYY-MM' or 'YYYY' */
const placeKey=n=>String(n||'').replace(/💱.*$/,'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[.,!?;:"'„”()]/g,'').replace(/\s+/g,' ').trim();
export function shopsP(cfg,tx,pre){const cm=curMap(cfg),G={},top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0];
  for(const t of inPeriod(liveOf(tx),pre)){if(t.type!='exp'||t.fixedId||t.debt||t.payoff||t.roundOf||offBud(t)||(cm[t.acc]||'PLN')!='PLN')continue;const raw=String(t.note||'').replace(/💱.*$/,'').trim();
    if(raw.length<2||/^[🪙↩📅💼]/u.test(raw)||/^potrącenie/i.test(raw))continue;const k=placeKey(raw);if(!k)continue;
    const g=G[k]||(G[k]={v:0,n:0,names:{},subs:{}});g.v+=t.amount;g.n++;g.names[raw]=(g.names[raw]||0)+1;g.subs[t.sub]=(g.subs[t.sub]||0)+t.amount}
  return Object.values(G).filter(g=>g.v>0).sort((a,b)=>b.v-a.v).map(g=>({name:top(g.names),v:g.v,n:g.n,sub:top(g.subs)}))}
/* 🛟 the safety cushion – one rule for the Savings card, the advisor (🧭 kafelek, ankieta, „Gdzie wpłacić”) and the monthly e-mail:
   savings accounts in zł without IKE/IKZE/OKI/PPK (or any account with „poduszka” in its name), minus the money assigned to goals;
   months = that ÷ the average spending of the last 6 months before ym that had any (none → the spending of ym) */
export const isPodName=n=>/poduszk/i.test(n||'');
export const isPodAcc=a=>!!a&&(isPodName(a.name)||(a.grp=='sav'&&!wrapOf(a)));
export function cushionP(cfg,tx,goals,{ym,at,owner}={}){const live=liveOf(tx),accs=cfg.accs.filter(a=>isPodAcc(a)&&(a.cur||'PLN')=='PLN'&&(!owner||ownerOf(a)==owner));
  const pool=accs.reduce((x,a)=>x+balance(cfg,live,a.id,at),0),podIds=new Set(accs.map(a=>a.id)),accIds=new Set(cfg.accs.map(a=>a.id));
  const GL=Object.values(goals||{}).filter(g=>g&&!g.deleted&&(!owner||(g.owner||'Wspólne')==owner)),gv=g=>Math.max(0,g.alloc??g.saved??0);
  /* 💰 a goal kept on its own account (Z2, goal.acc): only a goal on a cushion account takes money from the cushion – one on a current
     or investment account does not (przegląd 13.12); goals without an account – as before */
  const onPod=GL.filter(g=>g.acc&&podIds.has(g.acc)).reduce((x,g)=>x+gv(g),0),noAcc=GL.filter(g=>!g.acc||!accIds.has(g.acc)).reduce((x,g)=>x+gv(g),0);
  const goalsAll=onPod+noAcc;
  /* goals without an account are paid first from plain investment accounts (XTB etc., no IKE/IKZE/OKI/PPK) – only the rest comes out of the cushion (audyt 2, K4) */
  const onInv=cfg.accs.filter(a=>a.grp=='inv'&&!wrapOf(a)&&!isPodName(a.name)&&(a.cur||'PLN')=='PLN'&&(!owner||ownerOf(a)==owner))
    .reduce((x,a)=>x+Math.max(0,balance(cfg,live,a.id,at)),0);
  const inGoals=onPod+Math.max(0,noAcc-onInv);
  const first=firstYm(live),past=[];for(let k=1;k<=6;k++){const m=addMonths(ym,-k);if(m<first)break;const e=aggTot(cfg,live,m,true).exp;if(e>0)past.push(e)}
  const avgE=past.length?past.reduce((a,v)=>a+v,0)/past.length:agg(cfg,live,ym,true).exp,free=Math.max(0,pool-inGoals);
  return{accs,pool,inGoals,goalsAll,onInv,free,avgE,n:past.length,months:avgE>0?free/avgE:null,pod:accs.find(a=>!a.archived&&isPodName(a.name))||null}}
/* average of each position over the previous n months that have any data (plan hint, "Wypełnij średnimi", anomalies) */
/* the first month with any entry (remembered per list; sorting all dates every time was slow) */
/* 🐾 Bailey i Ivo (przegląd 26.12, punkt 6): what the cats cost – positions of expense categories named like pets („Zwierzaki”, „Koty”…), budget rules
   as in actuals (złoty, refunds subtracted, projects outside the budget and 🤝 out); per cat – entries whose note names Bailey / Ivo.
   → null without such a category, else {m (month ym), y (its year up to ym), avg (a month over the last 12 with entries), n (months in avg), b, i (the year, by note),
   subs [{id,v}] of the year} */
export const PET_RE=/zwierz|kot|pupil/i;
export function petCostP(cfg,tx,ym){const cats=cfg.cats.filter(c=>c.type=='exp'&&PET_RE.test(cleanCat(c.name)));if(!cats.length)return null;
  const ids=new Set(cats.flatMap(c=>c.subs.map(s=>s.id))),sum=m=>Object.entries(actuals(cfg,tx,m)).reduce((a,[k,v])=>a+(ids.has(k)?v:0),0);
  const y=ym.slice(0,4),first=firstYm(tx),r={m:sum(ym),y:0,avg:0,n:0,b:0,i:0,subs:[]};
  for(let k=1;k<=+ym.slice(5);k++){const m=y+'-'+p2(k);if(m>=first)r.y+=sum(m)}
  let tot=0;for(let k=0;k<12;k++){const m=addMonths(ym,-k);if(m<first)break;tot+=sum(m);r.n++}r.avg=r.n?Math.round(tot/r.n):0;
  const sv={},cm={},op=outProj(cfg);cfg.accs.forEach(a=>cm[a.id]=a.cur||'PLN');const byId={};for(const t of inPeriod(tx,y))byId[t.id]=t;
  for(const t of inPeriod(tx,y)){if(t.deleted||t.date>ym+'-31'||(cm[t.acc]||'PLN')!='PLN'||offBud(t,op)||!ids.has(t.sub))continue;
    const v=t.type=='exp'?t.amount:t.type=='inc'?-t.amount:0;if(!v)continue;sv[t.sub]=(sv[t.sub]||0)+v;
    const n=String(t.note||'')+' '+String((t.refundOf&&byId[t.refundOf]?.note)||'');if(/bailey/i.test(n))r.b+=v;if(/\bivo\b/i.test(n))r.i+=v}
  r.subs=Object.entries(sv).filter(([,v])=>v>0).map(([id,v])=>({id,v})).sort((a,b)=>b.v-a.v);return r}
const FIRST=new WeakMap();export const firstYm=tx=>{let f=FIRST.get(tx);if(f==null){let m='9999';for(const t of tx)if(t.date&&t.date<m)m=t.date;f=m.slice(0,7);FIRST.set(tx,f)}return f};
export function avgActuals(cfg,tx,ym,n=3){const first=firstYm(tx),sums={};let k=0;
  for(let i=1;i<=n;i++){const[y,m]=ym.split('-').map(Number),d=new Date(Date.UTC(y,m-1-i,1)).toISOString().slice(0,7);if(d<first)break;k++;
    for(const[id,v]of Object.entries(actuals(cfg,tx,d,true)))sums[id]=(sums[id]||0)+v}
  const r={};if(k)for(const[id,v]of Object.entries(sums))if(v>0)r[id]=Math.round(v/k);return{avg:r,months:k}}
/* unusually high spending this month: at least 40% and 100 zł above the 3-month average */
export function anomalies(cfg,tx,ym){const{avg,months}=avgActuals(cfg,tx,ym,3);if(months<2)return[];const act=actuals(cfg,tx,ym,true),sm=subsMap(cfg);
  return Object.entries(act).filter(([id,v])=>sm[id]?.cat.type=='exp'&&avg[id]&&v>=avg[id]*1.4&&v-avg[id]>=10000).map(([id,v])=>({sub:sm[id],v,avg:avg[id],pct:Math.round((v/avg[id]-1)*100)})).sort((a,b)=>(b.v-b.avg)-(a.v-a.avg))}
/* seasonality (after a year of data): a month where a position costs at least 3× its usual month and 300 zł */
export function seasonal(cfg,tx,ym){const first=firstYm(tx),[y,m]=ym.split('-').map(Number),start=new Date(Date.UTC(y-1,m-1,1)).toISOString().slice(0,7);
  if(first>start)return[];const sm=subsMap(cfg),per={};
  for(let i=0;i<12;i++){const d=new Date(Date.UTC(y-1,m-1+i,1)).toISOString().slice(0,7);for(const[id,v]of Object.entries(actuals(cfg,tx,d,true)))if(v>0&&sm[id]?.cat.type=='exp')(per[id]=per[id]||{})[d]=v}
  const out=[];for(const[id,ms]of Object.entries(per)){const tot=Object.values(ms).reduce((a,v)=>a+v,0);
    for(const[d,v]of Object.entries(ms)){const rest=(tot-v)/11;if(v>=30000&&v>=3*Math.max(rest,1))out.push({sub:sm[id],month:+d.slice(5),v})}}
  return out.sort((a,b)=>b.v-a.v)}
/* 🚗 a vehicle project: kilometres from the odometer, fuel use, price of a litre, cost per km */
export function carStats(cfg,tx,pid,odo0=0){const sm=subsMap(cfg),L=tx.filter(t=>t.proj===pid&&(t.type=='exp'||(t.type=='inc'&&t.refundOf))).sort((a,b)=>a.date.localeCompare(b.date));
  let cost=0;const byCat={};L.forEach(t=>{const v=t.type=='exp'?t.amount:-t.amount;cost+=v;const n=sm[t.sub]?.name||'Inne';byCat[n]=(byCat[n]||0)+v});
  const fills=L.filter(t=>t.type=='exp'&&t.odo>0).sort((a,b)=>a.odo-b.odo),odos=fills.map(t=>t.odo).concat(odo0>0?[odo0]:[]);
  const km=odos.length>1?Math.max(...odos)-Math.min(...odos):0,lit=L.filter(t=>t.lit>0),litSum=lit.reduce((a,t)=>a+t.lit,0),litCost=lit.reduce((a,t)=>a+t.amount,0);
  const after=fills.length>1?fills.slice(1).filter(t=>t.lit>0).reduce((a,t)=>a+t.lit,0):0,span=fills.length>1?fills.at(-1).odo-fills[0].odo:0;
  return{cost,byCat,km,odo:odos.length?Math.max(...odos):odo0,l100:span>0&&after>0?after/span*100:null,litre:litSum>0?litCost/litSum:null,perKm:km>0?cost/km:null,n:L.length}}
/* 💾 the backup file – one function for ⚙️ „Pobierz kopię” and the monthly e-mail (scripts/mail-lib.mjs), so the two never differ.
   BACKUP_KEYS = settings kept in households/main next to the maps of cfg; „Wczytaj kopię” puts them back */
export const BACKUP_KEYS=['birth','closeM','reconM','checkIgnore','cascade','yearAcc','macro','limits','limitsSeen','payM','assetCls','assetM','advM','advW','advLog','advSand','onceMig','meterM'];
export function backupDoc(D,now=new Date(),extra={}){const h=D.hraw||{};
  return{format:'budzet-mw-2',exported:now.toISOString(),cfg:D.cfg,savTarget:D.savTarget??h.savTarget??0,
    ...Object.fromEntries(BACKUP_KEYS.map(k=>[k,h[k]??(k=='yearAcc'||k=='onceMig'?'':{})])),
    tx:D.tx,plans:D.plans,inv:D.inv||{},goals:D.goals,slips:D.slips,hold:D.hold,debts:D.debts,...(D.usage?{usage:D.usage}:{}),
    /* 📈 for statistics only – not loaded back: inflation y/y by month (the automat's GUS history) and the app version (vN) */
    ...(D.market?.rates?.inflH?{inflH:D.market.rates.inflH}:{}),...(/^v\d+$/.test(D.appVer||'')?{app:D.appVer}:{}),...extra}}
/* 📊 „Czego używamy” from a backup: only what is bigger (counts) or later (days) than now – a newer counter never goes back, and loading
   the same file twice adds nothing → {month:{c,d}} to merge */
export function usageNewerP(cur,old){const out={};for(const[ym,m]of Object.entries(old||{})){if(!/^\d{4}-\d\d$/.test(ym))continue;
    for(const f of ['c','d'])for(const[who,L]of Object.entries(m?.[f]||{}))for(const[k,v]of Object.entries(L||{})){
      const now=cur?.[ym]?.[f]?.[who]?.[k];if(now!=null&&!(v>now))continue;
      const M=out[ym]=out[ym]||{},F=M[f]=M[f]||{};(F[who]=F[who]||{})[k]=v}}
  return out}
/* 📅 the same month a year earlier (Analiza → Miesiąc „Rok temu”): income, spending, put aside and the 3 categories that changed most;
   a month that still lasts (today in ym) is compared up to the same day; null = no entries a year ago */
export function yearAgoP(cfg,tx,ym,today){const yym=addMonths(ym,-12),live=today.slice(0,7)==ym,day=live?(+today.slice(8)==daysIn(ym)?daysIn(yym):Math.min(+today.slice(8),daysIn(yym))):null; // the last day of the month = the whole month a year ago (28.02 → also 29.02)
  /* both sides up to the same day – entries of this month dated later (typed ahead) are not counted now either */
  const ytx=live?upToDay(tx,yym,day):tx,Y=agg(cfg,ytx,yym);if(!Y.inc&&!Y.exp)return null;const ntx=live?upToDay(tx,ym,+today.slice(8)):tx,A=agg(cfg,ntx,ym),SV=savIds(cfg);
  const cats=cfg.cats.filter(c=>c.type=='exp').map(c=>({id:c.id,name:c.name,d:(A.cat[c.id]||0)-(Y.cat[c.id]||0)})).filter(x=>Math.abs(x.d)>=100).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,3);
  return{ym:yym,day,now:{inc:A.inc,exp:A.exp,put:savFlow(cfg,ntx,SV,ym).flow},then:{inc:Y.inc,exp:Y.exp,put:savFlow(cfg,ytx,SV,yym).flow},cats}}
/* 📅 the same part of a year and of the year before (Analiza → Rok „Wasza inflacja”, 🖨️ Podsumowanie roku): a year that is over – whole;
   the year that lasts (today in it) – 1 January to today, the current month up to the same day in both years (not a few days against a whole month) */
export function ytdSpanP(cfg,tx,y,today){y=String(y);const live=today.slice(0,4)==y,last=live?+today.slice(5,7):12,day=live?+today.slice(8):null;
  const part=yy=>{const r={inc:0,exp:0,cat:{}};for(let i=1;i<=last;i++){const ym=yy+'-'+p2(i),A=live&&i==last?agg(cfg,upToDay(tx,ym,day==daysIn(today.slice(0,7))?daysIn(ym):Math.min(day,daysIn(ym))),ym):agg(cfg,tx,ym);
    r.inc+=A.inc;r.exp+=A.exp;for(const[k,v]of Object.entries(A.cat))r.cat[k]=(r.cat[k]||0)+v}return r};
  return{cur:part(y),prev:part(String(+y-1)),last,day,live}}
/* 📋 subscriptions = fixed payments in a category of subscriptions / abonaments / apps / streaming (the same rule as „Opłaty stałe w roku”) */
export const SUBSCR_RE=/subskryp|abonament|aplikacj|streaming/i;
export const subscrOf=cfg=>{const sm=subsMap(cfg);return(cfg.fixed||[]).filter(f=>(f.kind||'exp')=='exp'&&SUBSCR_RE.test(sm[f.sub]?.cat?.name||''))};
/* the yearly review: due when it was never done or 12 months have passed since the last one (checkIgnore 'subs:'+osoba+':'+YYYY-MM) */
export function subsReviewP(cfg,hraw,who,today){const L=subscrOf(cfg).filter(f=>seenBy(fixedWho(cfg,f),who));if(!L.length)return null;const ym=today.slice(0,7),ig=hraw?.checkIgnore||{};
  const last=Object.keys(ig).filter(k=>ig[k]&&k.startsWith('subs:'+who+':')).map(k=>k.split(':')[2]).sort().pop();if(last&&ym<addMonths(last,12))return null;
  return{key:'subs:'+who+':'+ym,list:L,month:L.reduce((a,f)=>a+(+f.amount||0),0),last:last||null}}
/* 👥 Who pays a position of the plan: 'Mati' | 'Wercia' | 'Wspólne' or a number 1–99 = Mati's % (the rest Wercia; 50 = po połowie).
   Set for good on the position (catsM…subsM[id].pay), a single month can differ (payM[YYYY-MM][id]); nothing set = guessed from the last 3 months. */
export const PAYERS=['Mati','Wercia','Wspólne'];
export const payOk=v=>PAYERS.includes(v)||(typeof v=='number'&&v>0&&v<100);
export const payShare=(v,amt)=>typeof v=='number'?{Mati:Math.round(amt*v/100),Wercia:amt-Math.round(amt*v/100)}:{[v]:amt};
export const payLabel=v=>typeof v=='number'?(v==50?'Po połowie':`Mati ${v}% · Wercia ${100-v}%`):v;
/* the guess: spending on the position in the 3 months before (without fixed payments – they always count by their account) by whose account paid;
   one owner with ≥ 75% → that one, Wspólne the biggest → Wspólne, otherwise Mati and Wercia in proportion (to 10%); no history → Wspólne (no shared account → po połowie) */
export function payAuto(cfg,tx,ym){const cm=curMap(cfg),ow={},by={},out={};cfg.accs.forEach(a=>ow[a.id]=ownerOf(a));
  for(let k=1;k<=3;k++)for(const t of inPeriod(tx,addMonths(ym,-k))){if(!t.sub||t.fixedId||offBud(t)||(cm[t.acc]||'PLN')!='PLN'||!ow[t.acc])continue;
    const v=t.type=='exp'?t.amount:t.type=='inc'&&t.refundOf?-t.amount:0;if(!v)continue;const m=by[t.sub]=by[t.sub]||{Mati:0,Wercia:0,'Wspólne':0};m[ow[t.acc]]=(m[ow[t.acc]]||0)+v}
  const shared=cfg.accs.some(a=>!a.archived&&(a.grp=='cur'||a.grp=='sub')&&ownerOf(a)=='Wspólne');
  for(const c of cfg.cats)for(const s of c.subs){const m=by[s.id],tot=m?Math.max(0,m.Mati)+Math.max(0,m.Wercia)+Math.max(0,m['Wspólne']):0;
    if(!tot){out[s.id]=shared?'Wspólne':50;continue}const top=PAYERS.find(p=>m[p]>=tot*.75);
    if(top){out[s.id]=top;continue}if(m['Wspólne']>=m.Mati&&m['Wspólne']>=m.Wercia){out[s.id]='Wspólne';continue}
    const pm=Math.round(Math.max(0,m.Mati)/(Math.max(0,m.Mati)+Math.max(0,m.Wercia))*10)*10;out[s.id]=pm<=0?'Wercia':pm>=100?'Mati':pm}
  return out}
export function payOf(cfg,hraw,s,ym,auto){const m=hraw?.payM?.[ym]?.[s.id];if(payOk(m))return{v:m,src:'m'};if(payOk(s.pay))return{v:s.pay,src:'s'};return{v:auto?.[s.id]??'Wspólne',src:'a'}}
/* a salary entry = an income from a payslip (slip = source id) or from the fixed income linked to the source (incM.fixed) */
export const isSal=(src,t)=>t.type=='inc'&&(t.slip===src.id||(!!src.fixed&&t.fixedId===src.fixed));
/* 👥 „Czy starczy?” – what each person (and the shared accounts) will have at the end of the month and at the lowest point, by the plan.
   Money of a person = their current accounts and subkonta in zł (the 📅 envelope subkonto is not spending money – it is put aside).
   The current month starts from what is on the accounts now (all entries of the month already in) and adds only what is still to come:
   salaries not in yet (the last one as a guess, on the expected pay day – o.payDate), fixed incomes / payments / transfers not ticked yet,
   and the rest of each person's part of the plan (the plan of a position minus its fixed payments, by „who pays”, minus what that person
   already spent on it from their accounts) – spread evenly over the days left. A later month starts from the end of the month before
   and counts the whole month. Yearly expenses due are paid from the envelope (when there is one). Real money – no reserve kept back
   (the reserve of the cascade is only for the cascade). Without o.today – only the flows of the whole month (no balances).
      mine = {plan,spent,over[{sub,name,spent,plan}]} (current month), paidFor = {who:grosze} paid for the shared / the other person's part.
   → [{who,start,inc,out,end,left,low,lowDate,mine,paidFor,L[{k,dir:'start'|'inc'|'out',txt,a,est}]}] */
export const CASC_BUF=25000;
const catNm=c=>{const n=cleanCat(c.name);return n.charAt(0)+n.slice(1).toLowerCase()};
export function personBudP(cfg,D,ym,o={}){const today=o.today,cur=today?.slice(0,7);
  if(!today||ym<=cur)return budMonth(cfg,D,ym,today&&ym==cur?today:null,null,o);
  let st=budMonth(cfg,D,cur,today,null,o);for(let m=addMonths(cur,1);;m=addMonths(m,1)){const nx=budMonth(cfg,D,m,null,Object.fromEntries(st.map(r=>[r.who,r.end])),o);if(m>=ym)return nx;st=nx}}
function budMonth(cfg,{plans,tx,hraw},ym,today,start0,o){const yAcc=hraw?.yearAcc&&cfg.accs.some(a=>a.id==hraw.yearAcc)?hraw.yearAcc:null,acc={};cfg.accs.forEach(a=>acc[a.id]=a);
  const pool=id=>{const a=acc[id];return!a||id==yAcc||(a.cur&&a.cur!='PLN')||(a.grp!='cur'&&a.grp!='sub')?null:ownerOf(a)};
  const live=!!today,from=today||ym+'-01',bal=!!(live||start0),R={},ev=[];for(const p of PAYERS)R[p]={who:p,inc:0,out:0,start:0,L:{},plan:0};
  const when=d=>d<from?from:d;
  const add=(p,dir,k,txt,v,est,d)=>{if(!R[p]||!v)return;const r=R[p],x=r.L[k]=r.L[k]||{k,dir,txt,a:0,est:''};x.a+=v;r[dir]+=v;if(est)x.est=est;if(d)ev.push({p,d:when(d),v:dir=='inc'?v:-v})};
  /* start: on the accounts now (the current month) or the end of the month before (a later month) */
  if(live)for(const a of cfg.accs){const p=pool(a.id);if(p){const v=balance(cfg,tx,a.id,ym+'-32');R[p].start+=v}}
  else if(start0)for(const p of PAYERS)R[p].start=start0[p]||0;
  const M=inPeriod(tx,ym),incs=cfg.incs||[],linked=new Set(incs.map(s=>s.fixed).filter(Boolean)),fx=cfg.fixed||[],sm=subsMap(cfg);
  /* in: salaries */
  for(const s of incs){const p=pool(s.acc);if(!p)continue;const real=M.filter(t=>isSal(s,t)&&t.acc==s.acc).reduce((a,t)=>a+t.amount,0),nm='💼 '+(s.name||'Pensja');
    if(real){if(!live)add(p,'inc','sal:'+s.id,nm,real,'',M.find(t=>isSal(s,t))?.date);continue}
    /* o.payDate → a date or {date,real}: a salary of this month that already came at the end of the month before (a pay on the 1st moved
       by a weekend) is already in the balance – not counted again */
    const pd=o.payDate?.(s,ym),pdd=pd&&typeof pd=='object'?pd.date:pd;if(pd?.real&&pdd<ym)continue;
    const last=tx.filter(t=>isSal(s,t)&&t.acc==s.acc&&t.date<ym).sort((x,y)=>y.date.localeCompare(x.date))[0];
    if(last)add(p,'inc','sal:'+s.id,nm,last.amount,'jak ostatnio',pdd||fixedDate({day:s.day||10},ym))}
  /* in: fixed incomes (rent…) */
  for(const f of fx.filter(f=>f.kind=='inc'&&!linked.has(f.id))){const p=pool(f.acc);if(!p)continue;const real=M.filter(t=>t.fixedId===f.id&&t.type=='inc').reduce((a,t)=>a+t.amount,0);
    if(real){if(!live)add(p,'inc','fi:'+f.id,'📌 '+(f.name||'Przychód stały'),real,'',fixedDate(f,ym));continue}add(p,'inc','fi:'+f.id,'📌 '+(f.name||'Przychód stały'),+f.amount||0,'stały, jeszcze nie wpłynął',fixedDate(f,ym))}
  /* in: other incomes (not refunds, loans or PPK) – already on the accounts in the current month */
  if(!live)for(const t of M)if(t.type=='inc'&&!t.fixedId&&!t.slip&&!t.refundOf&&!t.forOf&&!t.lendOf&&!t.debtIn&&!t.ppkOf&&!t.ppk&&sm[t.sub]&&!incs.some(s=>isSal(s,t))){const p=pool(t.acc);if(p)add(p,'inc','oth','➕ Inne wpływy',t.amount,'',t.date)}
  /* transfers: fixed ones not made yet (+ in a later month those already typed) */
  const trf=(from,to,v,est,d)=>{const P=pool(from),Q=pool(to);if(P==Q||!v)return;
    const a=acc[to],sv=!Q&&(to==yAcc||a?.grp=='sav'||a?.grp=='inv');
    if(P)add(P,'out',Q?'to:'+Q:sv?'save':'tro',Q?'🔁 '+(Q=='Wspólne'?'Na wspólne':'Dla: '+Q):sv?(to==yAcc?'🐷 Odłożone (też na 📅 roczne)':'🐷 Odłożone'):'🔁 Inne przelewy',v,est,d);
    if(Q)add(Q,'inc',P?'from:'+P:'fromx',P?'🔁 '+(P=='Wspólne'?'Ze wspólnego':'Od: '+P):'🔁 Z oszczędności / innych kont',v,est,d)};
  if(!live)for(const t of M)if(t.type=='tr')trf(t.acc,t.to,t.amount,'',t.date);
  for(const f of splitGoals(cfg,tx,ym).filter(f=>f.kind=='tr'))if(!M.some(t=>t.fixedId===f.id))trf(f.acc,f.to,+f.amount||0,'stały, jeszcze nie było',fixedDate(f,ym));
  /* out: fixed payments not ticked yet, by their account */
  const fixBy={};for(const f of fx.filter(f=>(f.kind||'exp')=='exp')){const v=+f.amount||0;if(f.sub)fixBy[f.sub]=(fixBy[f.sub]||0)+v;const p=pool(f.acc);
    if(p&&!(live&&M.some(t=>t.fixedId===f.id))&&!onTrial(f,fixedDate(f,ym)))add(p,'out','fix','📌 Opłaty stałe',v,live?'jeszcze nie odhaczone':'',fixedDate(f,ym))}
  /* out: the rest of the plan of each position by „who pays” (in the current month minus what that person already spent on it) */
  const spent={};if(live)for(const t of M){if(!t.sub||t.fixedId||offBud(t))continue;const p=pool(t.acc);if(!p)continue;const v=t.type=='exp'?t.amount:t.type=='inc'&&t.refundOf?-t.amount:0;if(v){const m=spent[p]=spent[p]||{};m[t.sub]=(m[t.sub]||0)+v}}
  const pl=planOf(cfg,plans,tx,ym),yp=yAcc?yearPlanOf(cfg,tx,ym).sub:{},auto=payAuto(cfg,tx,ym);
  /* 🧾 each person's part of the plan and what they already spent on it; spending beyond one's own part first covers what is left of the shared part,
     then of the other person's part („paid for” – a hint to give it back, nothing is moved) – that part is no longer to be spent */
  const hasW=cfg.accs.some(a=>!a.archived&&pool(a.id)=='Wspólne'),mine={},paidFor={},OTH={Mati:'Wercia',Wercia:'Mati'};for(const p of PAYERS){mine[p]={plan:0,spent:0,over:[]};paidFor[p]={}}
  for(const c of cfg.cats.filter(c=>c.type=='exp'))for(const s of c.subs){const rest=Math.max(0,(pl[s.id]||0)-(yp[s.id]||0)-(fixBy[s.id]||0)),sp={};
    for(const p of PAYERS)sp[p]=Math.max(0,spent[p]?.[s.id]||0);
    if(!rest){for(const p of PAYERS)if(sp[p]&&!yp[s.id]&&!fixBy[s.id]){mine[p].spent+=sp[p];mine[p].over.push({sub:s.id,name:s.name,spent:sp[p],plan:0})}continue}
    const{v}=payOf(cfg,hraw,s,ym,auto),sh={Mati:0,Wercia:0,'Wspólne':0,...payShare(v,rest)},left={};
    /* no shared account: „Wspólne” = each pays half (not a shared row with a minus and a false „zabraknie”) */
    if(!hasW&&sh['Wspólne']){const w=sh['Wspólne'],h=Math.floor(w/2);sh.Mati+=h;sh.Wercia+=w-h;sh['Wspólne']=0}for(const p of PAYERS)left[p]=Math.max(0,sh[p]-sp[p]);
    const cov={};for(const p of ['Mati','Wercia']){let ex=Math.max(0,sp[p]-sh[p]);for(const q of ['Wspólne',OTH[p]]){const x=Math.min(ex,left[q]);if(x>0){left[q]-=x;ex-=x;cov[p]=(cov[p]||0)+x;paidFor[p][q]=(paidFor[p][q]||0)+x}}}
    for(const p of PAYERS){const own=sp[p]-(cov[p]||0);mine[p].plan+=sh[p];mine[p].spent+=own;if(own>sh[p])mine[p].over.push({sub:s.id,name:s.name,spent:own,plan:sh[p]});
      if(left[p]&&R[p]){add(p,'out','c:'+c.id,catNm(c),left[p],live?'zostało z planu':'');R[p].plan+=left[p]}}}
  /* day by day: the lowest point of the month (the plan spread evenly over the days left) */
  const last=ym+'-'+p2(daysIn(ym)),days=[];for(let d=from;d<=last;d=addDays(d,1))days.push(d);
  const has=p=>p!='Wspólne'||cfg.accs.some(a=>!a.archived&&pool(a.id)=='Wspólne');
  return PAYERS.filter(p=>has(p)||R[p].inc||R[p].out||R[p].start).map(p=>{const r=R[p],E=ev.filter(e=>e.p==p),rate=days.length?r.plan/days.length:0;
    let b=r.start,low=Infinity,lowDate=null;if(bal)for(const d of days){for(const e of E)if(e.d==d)b+=e.v;b-=rate;if(b<low-.5){low=b;lowDate=d}}
    const L=Object.values(r.L).sort((a,b)=>(a.dir==b.dir?0:a.dir=='inc'?-1:1)||b.a-a.a);if(bal)L.unshift({k:'start',dir:'start',txt:live?'💰 Na kontach teraz':'💰 Na kontach na początek miesiąca',a:r.start,est:live?'':'przewidywane'});
    const end=r.start+r.inc-r.out;mine[p].over.sort((x,y)=>(y.spent-y.plan)-(x.spent-x.plan));return{who:p,start:r.start,inc:r.inc,out:r.out,end,left:end,low:bal&&lowDate?Math.round(low):end,lowDate:bal?lowDate:null,L,mine:mine[p],paidFor:paidFor[p]}})}
