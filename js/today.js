/* 🔔 „Na dziś” and the tidiness guard – pure functions shared by the app and the GitHub automat (no DOM, no Firebase).
   D = {cfg, tx (live entries), slips, hold, debts, market, backup, hraw}; every item says whom it concerns (who: 'Mati'|'Wercia'|null = both)
   and where a tap leads (go: {a:'fixed'|'slip'|'pay'|'add'|'year'|'rem'|'lent'|'owe'|'rata'|'inst'|'tr'|'sav'|'limits'|'backup'|'automat'|'tx'|'acc', ...}). */
import {MN,MNG,addDays,addMonths,daysIn,money,offDay,p2,zl,plu,dmy,plDay} from './util.js';
import {NEG_GRPS,forOpenP,untilOf,balance,offBud,outProj,carStats,dueAlerts,earlyN,fixedDate,fixedTwin,fixedWho,inPeriod,onTrial,subsMap,ownerOf,yearDueIn,subsReviewP,isSal,goalStat,goalParts,goalPairsP,splitGoals} from './logic.js';
import {BONDS,IICON,addM,limitOf,paidInYear,wrapOf,yearPlan,yearDue,LIMITS,intOf,intPeriod,intCalc,intTax,intRate} from './inv.js';
import {calcNet,RULES_OPEN,RULES_YEAR,suggest,youngKind,youngUntil} from './pay.js';
import {assetOldP} from './advisor.js';
export {ownerOf};
const person=o=>o=='Mati'||o=='Wercia'?o:null;
const dd=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
/* yearly expenses: what the envelopes hold, what to put aside this month, what is due soon */
export function yearStateP(cfg,tx,hraw,ym,today){const id=hraw?.yearAcc,years=cfg.years||[];if(!id||!cfg.accs.some(a=>a.id==id)||!years.length)return null;
  const now=balance(cfg,tx,id,addDays(today,1)),base=yearPlan(years,balance(cfg,tx,id,ym+'-01'),ym),need=base.reduce((a,x)=>a+x.need,0);
  const dep=tx.filter(t=>t.type=='tr'&&t.to===id&&t.date.startsWith(ym)).reduce((a,t)=>a+(t.amount2??t.amount),0);
  return{id,now,list:yearPlan(years,now,ym),need,dep,left:Math.max(0,need-dep),soon:base.filter(x=>x.months<=2&&x.fill<x.it.amount)}}
/* 📅 the payment date of a yearly expense close to today (last, this or next month) that is not paid yet – paid = a 📅 „Zapłacone” entry
   from 3 months before that month on (less for short periods – earlyN: every 3 months – 2 months before, every month – that month only,
   so the payment of the previous quarter / month never hides this one); day = it.day (1 when not set) */
export function yearPayP(it,tx,today){const ym=today.slice(0,7);
  for(const m of [addMonths(ym,-1),ym,addMonths(ym,1)]){if(!yearDueIn(it,m))continue;const due=m+'-'+String(Math.min(Math.max(1,+it.day||1),new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate())).padStart(2,'0'),n=dd(today,due);
    if(n>14||n<-31)continue;const from=addMonths(m,-earlyN(it))+'-01';if(tx.some(t=>t.yearId===it.id&&t.type=='exp'&&t.date>=from))continue;return{m,due,n}}
  return null}
/* 🔻 interest of a liability: a monthly rate from the nominal yearly % (not RRSO) */
const mRate=d=>d?.dir=='owe'&&+d.rate>0?d.rate/1200:0;
const mDiff=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7));
/* a liability or receivable: what is left, estimated end, overdue;
   with interest only the capital part of a payment lowers the debt (the first payment of a month pays that month's interest first; the payoff is capital only) */
export function debtStateP(d,tx,today){if(!d?.id)return{left:0,paid:0,pc:0,src:'auto',end:null,pays:[],late:false};
  const pays=tx.filter(t=>d.dir=='owe'?t.debt===d.id:t.lendOf===d.id).sort((a,b)=>a.date.localeCompare(b.date)),paid=pays.reduce((a,t)=>a+t.amount,0);
  /* a month without any payment between two payments: its interest is added to the debt (the bank charges it anyway) */
  const r=mRate(d),run=(bal,L)=>{let ym='';for(const t of L){const m=t.date.slice(0,7);if(r&&ym&&m>ym)for(let k=mDiff(ym,m)-1;k>0;k--)bal+=Math.round(bal*r);
    const i=!r||t.payoff||m==ym?0:Math.round(bal*r);ym=m;bal=Math.max(0,bal-Math.max(0,t.amount-i))}return bal};
  const bl=Object.entries(d.left||{}).sort((a,b)=>a[0].localeCompare(b[0])).at(-1);let left=run(d.start||0,pays),src='auto';
  if(d.mode=='bank'&&bl){left=run(bl[1],pays.filter(t=>t.date>bl[0]||(t.payoff&&t.date==bl[0])));src=bl[0]}
  const pc=d.start?Math.min(100,(1-left/d.start)*100):0,last3=pays.slice(-3),avg=last3.length?last3.reduce((a,t)=>a+t.amount,0)/last3.length:(d.inst||0);
  const A=d.inst||avg,months=left&&A>0&&A>left*r?Math.ceil(r?-Math.log(1-left*r/A)/Math.log(1+r):left/A):null,end=months?addMonths(today.slice(0,7),months):null;
  return{left,paid,pc,src,end,pays,late:d.dir=='lent'&&!!d.until&&d.until<today&&left>0}}
/* 🔻 the instalment to pay this month – a hint the person can change:
   the decreasing instalment from the rate, else the instalment from the contract, else an equal instalment from the rate,
   else what is left ÷ months to the end, else the last one paid; plus its interest part, the end and the interest still to pay */
export function rataP(d,tx,today){const st=debtStateP(d,tx,today),L=st.left;if(!L||d.dir!='owe')return null;
  const r=mRate(d),ym=today.slice(0,7),now=st.pays.some(t=>t.date.startsWith(ym)&&!t.payoff),int=Math.round(L*r);
  const n=d.until?Math.max(1,mDiff(ym,d.until.slice(0,7))+(now?0:1)):0;
  let amt=0,src='';
  if(d.amort=='dec'&&r&&n){amt=Math.round(L/n)+int;src='dec'}else if(d.inst>0){amt=d.inst;src='inst'}
  else if(r&&n){amt=Math.round(L*r/(1-Math.pow(1+r,-n)));src='ann'}else if(n){amt=Math.ceil(L/n);src='eq'}
  else if(st.pays.length){amt=st.pays.filter(t=>!t.payoff).at(-1)?.amount||0;src='last'}
  if(!amt)return null;const last=amt>=L+int;amt=Math.min(amt,L+int);
  /* the months that are left and their interest, paying this way every month (rounding leaves at most a grosz per instalment – not a month of its own) */
  let bal=L,k=0,intAll=0;const cap0=src=='dec'?Math.round(L/n):0;
  while(bal>0&&k<600){const i=Math.round(bal*r),pay=src=='dec'?Math.min(bal,cap0)+i:Math.min(amt,bal+i);if(pay<=i){k=-1;break}intAll+=i;bal-=pay-i;if(bal<=n)bal=0;k++}
  return{amt,int:Math.min(int,amt),cap:amt-Math.min(int,amt),n,src,last,paid:now,left:L,rate:r*1200,months:k>0?k:null,never:k<0,end:k>0?addMonths(ym,k-(now?0:1)):null,intAll:k>0?intAll:null}}
/* 💰 saving up for a one-time payoff: every liability counts what was put aside for it – tx.save{debtId:grosze}
   (+ a transfer into the account, − money taken back, the payoff and its interest) */
export const savedP=(id,tx)=>tx.reduce((a,t)=>a+(+t.save?.[id]||0),0);
/* 💰 envelopes of one account (Z2, Mati 27.11): liabilities that save on it (L: saved = savedP) and 🎯 goals kept on it (G: goal.acc, alloc);
   free = the balance minus both. A paid-off liability is not an envelope any more – what is left in it counts as free. */
export function saveSplitP(cfg,tx,debts,acc,today,goals){
  const L=Object.entries(debts||{}).filter(([,d])=>!d.deleted&&d.dir=='owe'&&d.saveAcc==acc)
    .map(([id,x])=>{const d={id,...x};return{d,saved:savedP(id,tx),left:debtStateP(d,tx,today).left}}).filter(x=>x.left>0);
  const G=Object.entries(goals||{}).filter(([,g])=>g&&!g.deleted&&g.acc==acc).map(([id,g])=>({g:{id,...g},alloc:g.alloc??g.saved??0}));
  const sum=L.reduce((a,x)=>a+x.saved,0)+G.reduce((a,x)=>a+x.alloc,0),bal=balance(cfg,tx,acc,addDays(today,1));return{L,G,sum,bal,free:bal-sum}}
/* „Rozdziel wolne”: the free money of the account into its envelopes – the nearest deadline first (a liability's end date, a goal's month),
   each up to what it still needs (to pay off / to the target); the rest stays free. → [{k:'d:id'|'g:id',name,a}] */
export function envFillP(s){let free=Math.max(0,s.free);const out=[];
  const E=[...s.L.map(x=>({k:'d:'+x.d.id,name:x.d.name,need:x.left-x.saved,due:(x.d.until||'').slice(0,7)||'9999'})),
    ...s.G.map(x=>({k:'g:'+x.g.id,name:x.g.name,need:(x.g.target||0)-x.alloc,due:x.g.deadline||'9999'}))].filter(x=>x.need>0).sort((a,b)=>a.due.localeCompare(b.due));
  for(const e of E){if(free<=0)break;const a=Math.min(free,e.need);out.push({k:e.k,name:e.name,a});free-=a}return out}
/* 🔔 reminders: days left, kilometres left for a car */
export function remStateP(r,cfg,tx,today){const car=r.proj&&(cfg.projs||[]).find(p=>p.id==r.proj),odo=car?carStats(cfg,tx,car.id,car.odo0).odo:0;
  const days=r.next?dd(today,r.next):null,kmLeft=r.km&&car?(r.lastOdo||car.odo0||0)+r.km-odo:null;
  return{days,kmLeft,odo,due:(days!=null&&days<=14)||(kmLeft!=null&&kmLeft<=500),late:(days!=null&&days<0)||(kmLeft!=null&&kmLeft<0)}}
/* bonds and deposits that end within `days` */
export function maturitiesP(cfg,hold,today,days){const lim=addDays(today,days),out=[];
  for(const[id,it]of Object.entries(hold||{})){if(it.deleted||(it.kind!='obl'&&it.kind!='lokata'))continue;const a=cfg.accs.find(x=>x.id==it.acc);if(!a)continue;
    for(const l of Object.values(it.lots||{})){if(l.deleted||l.kind=='sell')continue;const end=addM(l.date,it.kind=='obl'?(it.bond?.m||BONDS[it.bond?.type]?.m||120):+(it.dep?.months||12));
      if(end>=today&&end<=lim)out.push({id,it,a,end,days:dd(today,end)})}}
  return out.sort((x,y)=>x.end.localeCompare(y.end))}
/* a limits proposal from the automat that has not been answered yet */
export function limitPropP(market,hraw){const L=market?.limits;if(!L?.year||!L.ike)return null;const cur={...(LIMITS[L.year]||{}),...((hraw?.limits||{})[L.year]||{})};
  if(cur.ike==L.ike&&cur.ikze==L.ikze&&cur.ikzeB==L.ikzeB)return null;if((hraw?.limitsSeen||{})[L.year]==L.found)return null;return L}
/* the automat stopped: no prices for 3 working days (only once it has worked at least once) – counted from the last day the NBP rates came
   (rates.ok; it runs but every source fails = stopped too), older readings without ok – from their date */
export function automatStale(market,today){const d=market?.rates?.ok||market?.rates?.date;if(!d)return 0;let n=0;for(let x=addDays(d,1);x<=today;x=addDays(x,1)){const w=new Date(x+'T12:00:00').getDay();if(w&&w<6)n++}return n>=3?dd(d,today):0}
/* 🧹 tidiness guard: possible duplicates, entries without a position or account, negative current accounts, payslips that do not add up */
/* 🛍️ purchases that can still be returned (t.ret = the last day, przegląd 26.12, punkt 4): from 2 days before to 3 days after, not fully refunded,
   not answered („Zostają” = checkIgnore ret:id:date) → {key,t,d,left} */
export function retP(tx,today,ign={}){const rf={};for(const t of tx)if(t.refundOf&&t.type=='inc'&&!t.deleted)rf[t.refundOf]=(rf[t.refundOf]||0)+t.amount;
  return tx.filter(t=>t.ret&&t.type=='exp'&&!t.deleted).map(t=>({key:'ret:'+t.id+':'+t.ret,t,d:dd(today,t.ret),left:t.amount-(rf[t.id]||0)}))
    .filter(r=>r.left>0&&r.d<=2&&r.d>=-3&&!ign[r.key]).sort((a,b)=>a.d-b.d)}
/* 🔮 money at hand in 12 months (przegląd 26.12, punkt 8): current accounts and subaccounts in złoty (grp cur / sub, not archived), per owner.
   Month by month from today's balance: 💼 salaries (the average of the last 3 of each source in 120 days, on its pay day, to the account of the last one),
   📌 fixed incomes / payments / transfers (till the contract ends, after a free trial; vary = the average of the last 3), 🔻 loan instalments without
   a fixed payment (rataP, from the account of the last payment, till the end), 📅 yearly expenses in their months from the yearly subaccount, and the
   rest as the average of the last 3 full months: everything else in and out of these accounts without 🔸 one-off purchases, fixed / yearly / loan /
   salary entries, other incomes (gifts, tax returns) and projects outside the budget. The current month counts only what is still to come
   (variable spending by the days left). → null without accounts, else {months[12], own{Mati|Wercia|Wspólne:{start,end[12],low{i,v},var,n}}} */
export function forecastP(cfg,tx,hraw,debts,today){const ym0=today.slice(0,7),day=+today.slice(8),live=tx.filter(t=>!t.deleted);
  const A=new Map(cfg.accs.filter(a=>!a.archived&&(a.cur||'PLN')=='PLN'&&(a.grp=='cur'||a.grp=='sub'||!a.grp)).map(a=>[a.id,ownerOf(a)]));if(!A.size)return null;
  const OW=['Mati','Wercia','Wspólne'],months=Array.from({length:12},(_,i)=>addMonths(ym0,i)),D=months.map(()=>({Mati:0,Wercia:0,Wspólne:0}));
  const put=(i,acc,v)=>{const o=A.get(acc);if(o&&v)D[i][o]+=v};
  const avg3=L=>{const x=L.slice(-3);return x.length?Math.round(x.reduce((a,t)=>a+(t.amount2??t.amount),0)/x.length):0};
  const byDate=(a,b)=>a.date.localeCompare(b.date),thisM=t=>t.date.startsWith(ym0);
  /* 💼 salaries */
  /* what stays on the account: the entry minus the deductions of its payslip (own expenses, slipOf) taken from the same account */
  const ded={};for(const t of live)if(t.slipOf&&t.type=='exp')ded[t.slipOf+'|'+t.acc]=(ded[t.slipOf+'|'+t.acc]||0)+t.amount;
  const fixSal=new Set();for(const src of cfg.incs||[]){const L=live.filter(t=>isSal(src,t)&&t.date>=addDays(today,-120)&&t.date<=today).sort(byDate);if(!L.length)continue;
    if(src.fixed)fixSal.add(src.fixed);const amt=avg3(L.map(t=>({amount:t.amount-(ded[t.id+'|'+t.acc]||0)}))),acc=L.at(-1).acc;
    /* already in: an entry of this month, or a pay on the 1st that came at the end of the month before (payDateP) */
    const came=m=>{const p=payDateP(live,src,m);return!!p?.real&&p.date.slice(0,7)<=ym0},got=[live.some(t=>isSal(src,t)&&thisM(t))||came(ym0),came(months[1])];
    months.forEach((m,i)=>{if(!got[i])put(i,acc,amt)})}
  /* 📌 fixed payments, incomes, transfers */
  const fixDebt=new Set();for(const f of cfg.fixed||[]){if(fixSal.has(f.id))continue;
    /* 👥 a shared goal: this month what is still missing, later the usual halves */
    if(f.goal){months.forEach((m,i)=>goalParts(cfg,i?[]:live,f,m).forEach(g=>{put(i,g.acc,-g.amount);put(i,f.to,g.amount)}));continue}
    if(f.debt)fixDebt.add(f.debt);
    const L=live.filter(t=>t.fixedId===f.id).sort(byDate),amt=f.vary&&L.length?avg3(L):+f.amount||0,paid=L.some(thisM),k=f.kind||'exp',
      until=f.renew=='y'?'':untilOf(f,today); /* „przedłuża się sama” – it never ends by itself */
    const rt=f.debt&&debts?.[f.debt]?rataP({...debts[f.debt],id:f.debt},live,today):null;
    months.forEach((m,i)=>{if((!i&&paid)||(until&&until<m+'-01')||onTrial(f,fixedDate(f,m))||(rt?.end&&m>rt.end)||(f.debt&&debts?.[f.debt]&&!rt))return;
      if(k=='inc')put(i,f.acc,amt);else if(k=='tr'){put(i,f.acc,-amt);put(i,f.to,f.amount2??amt)}else put(i,f.acc,-amt)})}
  /* 🔻 loan instalments that are not a fixed payment */
  for(const[id,d]of Object.entries(debts||{})){if(!d||d.deleted||d.dir!='owe'||fixDebt.has(id))continue;const r=rataP({...d,id},live,today);if(!r)continue;
    const acc=debtStateP({...d,id},live,today).pays.filter(t=>!t.payoff).at(-1)?.acc;if(!acc)continue;
    months.forEach((m,i)=>{if((!i&&r.paid)||(r.end&&m>r.end))return;put(i,acc,-r.amt)})}
  /* 📅 yearly expenses – from the yearly subaccount */
  for(const it of cfg.years||[]){const acc=A.has(hraw?.yearAcc)?hraw.yearAcc:live.filter(t=>t.yearId===it.id).sort(byDate).at(-1)?.acc;if(!acc)continue;
    /* paid early (earlyN months before the term) = not paid again in its month, as in the plan (yearPlanOf) */
    const P=live.filter(t=>t.yearId===it.id&&t.type=='exp').map(t=>t.date.slice(0,7)),e=earlyN(it);
    months.forEach((m,i)=>{if(yearDueIn(it,m)&&!P.some(x=>x>=addMonths(m,-e)&&x<=m))put(i,acc,-(+it.amount||0))})}
  /* the rest: the average of the last 3 full months (only months with entries: a new app counts from its first month) */
  const onceR=new Set(live.filter(t=>t.once).map(t=>t.id)),first=(live.map(t=>t.date).filter(Boolean).sort()[0]||'9999').slice(0,7),op=outProj(cfg);
  const full=[1,2,3].map(k=>addMonths(ym0,-k)).filter(m=>m>=first),V={Mati:0,Wercia:0,Wspólne:0};
  const extra=t=>t.fixedId||t.yearId||t.debt||t.debtIn||t.payoff||t.once||(t.refundOf&&onceR.has(t.refundOf))||t.slip||t.slipOf||t.ppk||t.ppkOf||offBud(t,op)
    ||(cfg.incs||[]).some(src=>isSal(src,t));
  /* typed ahead: entries of this month dated after today are not in today's balance yet – count them now (the everyday ones are in the average) */
  const ahead=live.filter(t=>thisM(t)&&t.date>today&&(extra(t)||!(t.type=='exp'||t.type=='tr'||(t.type=='inc'&&t.refundOf))));
  if(ahead.length)for(const id of A.keys())put(0,id,balance(cfg,ahead,id,'9999')-balance(cfg,[],id,'9999'));
  for(const t of live){if(!full.includes((t.date||'').slice(0,7))||extra(t))continue;const add=(acc,v)=>{const o=A.get(acc);if(o)V[o]+=v};
    if(t.type=='exp')add(t.acc,-t.amount);else if(t.type=='inc'&&t.refundOf)add(t.acc,t.amount);else if(t.type=='tr'){add(t.acc,-t.amount);add(t.to,t.amount2??t.amount)}}
  const n=full.length,dim=daysIn(ym0),own={};
  for(const o of OW){const v=n?Math.round(V[o]/n):0;let b=[...A].filter(([,w])=>w==o).reduce((x,[id])=>x+balance(cfg,live,id,addDays(today,1)),0);const start=b,end=[];
    months.forEach((m,i)=>{b+=D[i][o]+(i?v:Math.round(v*(dim-day)/dim));end.push(b)});
    if(![...A.values()].includes(o))continue;const li=end.indexOf(Math.min(...end));own[o]={start,end,low:{i:li,v:end[li]},var:v,n}}
  return{months,own}}
/* 📟 meters (przegląd 26.12, punkt 9): hraw.meterM{id:{name,unit,price (grosze per unit, may be fractional),fee (grosze a month, fixed part),
   adv (grosze a month, the advance in the bill),from / to (last / next settlement YYYY-MM-DD),day (reminder day 1–28, 0 = none),who,r{YYYY-MM-DD:value},o}}
   meterStatP: reads sorted, last, avgM (units a month over the last year, needs 2 reads ≥ 20 days apart), costM; fc = the forecast at the next settlement:
   the rate from the reading at (or right before / after) „from” to the last one, stretched to „to”; cost = use × price + fee × months; diff = cost − advances
   (> 0 = dopłata, < 0 = zwrot). Without from / to / price – no forecast. */
export function meterStatP(m,today){const R=Object.entries(m?.r||{}).filter(([d,v])=>/^\d{4}-\d\d-\d\d$/.test(d)&&isFinite(v)).map(([d,v])=>({d,v:+v}))
    .sort((a,b)=>a.d.localeCompare(b.d)),last=R.at(-1)||null,out={reads:R,last,avgM:null,costM:null,fc:null},price=+m?.price||0,fee=+m?.fee||0;if(!last)return out;
  const yr=R.filter(x=>x.d>=addDays(last.d,-370)),f0=yr[0],span=f0?dd(f0.d,last.d):0;
  if(span>=20&&last.v>=f0.v){out.avgM=(last.v-f0.v)/span*30.44;if(price)out.costM=Math.round(out.avgM*price+fee)}
  if(m.from&&m.to&&price&&m.to>m.from){const s=[...R].reverse().find(x=>x.d<=m.from)||R.find(x=>x.d>=m.from),dl=s?dd(s.d,last.d):0;
    if(s&&dl>=20&&last.v>=s.v){const rate=(last.v-s.v)/dl,mon=Math.max(1,Math.round(dd(m.from,m.to)/30.44)),use=rate*dd(s.d,m.to);
      const cost=Math.round(use*price+fee*mon),adv=Math.round((+m.adv||0)*mon);out.fc={use,cost,adv,diff:cost-adv,mon,to:m.to,left:dd(today,m.to)}}}
  return out}
/* 📟 a reading is due: from the reminder day of the month to its end, when nothing was read this month and „Nie teraz” was not pressed */
export function meterDueP(meterM,today,ign={}){const ym=today.slice(0,7),day=+today.slice(8);
  return Object.entries(meterM||{}).filter(([,m])=>m&&!m.deleted&&+m.day>0&&day>=Math.min(+m.day,28)).map(([id,m])=>({id,m,key:'meter:'+id+':'+ym,st:meterStatP(m,today)}))
    .filter(x=>!ign[x.key]&&!(x.st.last&&x.st.last.d.startsWith(ym))).sort((a,b)=>(a.m.o??0)-(b.m.o??0))}
/* ⏳ fixed payments whose free trial (f.trial) ends in 3 days or ended up to 7 days ago, not answered („Zostaje” = checkIgnore trial:id:date) → {key,f,d} */
export function trialP(cfg,today,ign={}){return(cfg.fixed||[]).filter(f=>f.trial&&(f.kind||'exp')!='inc').map(f=>({key:'trial:'+f.id+':'+f.trial,f,d:dd(today,f.trial)}))
  .filter(r=>r.d<=3&&r.d>=-7&&!ign[r.key])}
/* 📈 a fixed payment (📌, not „zmienna”) or a yearly expense (📅) got more expensive (przegląd 26.12, punkt 7): its last payment (fixed – in the last
   62 days, yearly – in the last 120) against one from about a year before (330+ days; otherwise the oldest from 150+ days before), same currency.
   A rise of at least 5 zł, or 1 zł and 5% → {key 'up:'+id+':'+last payment id,f|it,last,ref,diff,year (≈ more a year),kind:'fix'|'year'} */
export function priceUpP(cfg,tx,today,ign={}){const out=[],cm={};cfg.accs.forEach(a=>cm[a.id]=a.cur||'PLN');
  const one=(L,within)=>{L=L.filter(t=>t.type=='exp'&&!t.deleted).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);const last=L[L.length-1];
    if(!last||last.date>today||dd(last.date,today)>within)return null;const C=L.filter(t=>dd(t.date,last.date)>=150&&cm[t.acc]==cm[last.acc]);if(!C.length)return null;
    const Y=C.filter(t=>dd(t.date,last.date)>=330),ref=Y.length?Y[Y.length-1]:C[0],diff=last.amount-ref.amount;
    return diff>=500||(diff>=100&&diff>=ref.amount*.05)?{last,ref,diff}:null};
  for(const f of cfg.fixed||[]){if((f.kind||'exp')!='exp'||f.vary||(f.until&&!f.renew&&f.until<today))continue;
    const r=one(tx.filter(t=>t.fixedId===f.id),62);if(r&&!ign['up:'+f.id+':'+r.last.id])out.push({key:'up:'+f.id+':'+r.last.id,kind:'fix',f,...r,year:r.diff*12,cur:cm[r.last.acc]})}
  for(const it of cfg.years||[]){const r=one(tx.filter(t=>t.yearId===it.id),120);const e=Math.max(1,+it.every||12);
    if(r&&!ign['up:'+it.id+':'+r.last.id])out.push({key:'up:'+it.id+':'+r.last.id,kind:'year',f:it,...r,year:Math.round(r.diff*12/e),cur:cm[r.last.acc]})}
  return out}
export function checksP(D,today){const{cfg,tx,slips,hraw}=D,ign=hraw?.checkIgnore||{},sm=subsMap(cfg),acc=new Set(cfg.accs.map(a=>a.id)),cm={};cfg.accs.forEach(a=>cm[a.id]=a.cur||'PLN');const out=[];
  const add=(key,icon,text,go)=>{if(!ign[key])out.push({key,icon,text,go,k:'check',who:null,label:go.a=='tx'?'Zobacz':'Pokaż'})};
  const from=addDays(today,-62),groups={};
  for(const t of tx){if(t.date<from||t.date>today)continue;if(t.type!='exp')continue;const k=[t.date,t.amount,t.acc,t.sub].join('|');(groups[k]=groups[k]||[]).push(t)}
  for(const L of Object.values(groups)){if(L.length<2)continue;if(L.every(t=>t.split&&t.split==L[0].split))continue;const t=L[0];
    add('dup:'+L.map(x=>x.id).sort().join(','),'👯',`Możliwy duplikat: ${L.length}× ${sm[t.sub]?.name||'wydatek'} ${money(t.amount,cm[t.acc])} (${dmy(t.date)})`,{a:'tx',id:t.id})}
  for(const t of tx){if(t.date<from)continue;
    if(t.acc&&!acc.has(t.acc)){add('acc:'+t.id,'❓',`Wpis z ${dmy(t.date)} (${zl(t.amount)}) ma konto, którego już nie ma`,{a:'tx',id:t.id});continue}
    if(((t.type=='exp'&&!t.payoff)||(t.type=='inc'&&!t.ppk&&!t.lendOf&&!t.debtIn&&!t.slip))&&!sm[t.sub])add('sub:'+t.id,'🏷️',`${t.type=='exp'?'Wydatek':'Przychód'} ${money(t.amount,cm[t.acc])} z ${dmy(t.date)} nie ma pozycji budżetu`,{a:'tx',id:t.id})}
  /* 👯 the same entry alive twice (moved to another month while the other phone was offline) and a payslip salary that its payslip no longer
     points to (two phones saved the payslip at once) – both count the money twice */
  {const seen=new Map();for(const t of tx){if(seen.has(t.id))add('twin:'+t.id,'👯',`Wpis ${money(t.amount,cm[t.acc])} jest zapisany dwa razy (${dmy(seen.get(t.id).date)} i ${dmy(t.date)}) – usuń jeden z nich`,{a:'tx',id:t.id});else seen.set(t.id,t)}}
  for(const t of tx){if(!t.slip||t.type!='inc'||t.date<from)continue;const sl=slips?.[t.date.slice(0,7)]?.[t.slip];
    if(sl?.booked&&sl.booked!==t.id&&tx.some(x=>x.id===sl.booked))add('slip2:'+t.id,'👯',`Pensja „${sl.name||'z paska'}” jest dwa razy (${MN[+t.date.slice(5,7)-1].toLowerCase()} ${t.date.slice(0,4)}) – wpis ${money(t.amount,cm[t.acc])} z ${dmy(t.date)} nie należy już do paska, usuń go`,{a:'tx',id:t.id})}
  /* settings that point to a budget position that no longer exists (e.g. deleted before merging moved everything) */
  const gone=id=>id&&!sm[id];
  for(const y of cfg.years||[])if(!(+y.every>0))add('ref:ye:'+y.id,'📅',`Wydatek roczny „${y.name}” nie ma ustawionej częstotliwości – liczę go jak co rok. Sprawdź w „Edytuj”.`,{a:'year'});
  /* every 2 years etc. without the last paid term (added through „Edytuj” before 11.2026) would be planned every year */
  for(const y of cfg.years||[])if(+y.every>0&&12%+y.every&&!y.last)add('ref:yl:'+y.id,'📅',`Wydatek „${y.name}” (co ${+y.every} mies.) nie ma ustalonego pierwszego terminu – wpada do planu co roku. Otwórz go w „Edytuj” i zapisz.`,{a:'year'});
  for(const y of cfg.years||[])if(gone(y.sub))add('ref:y:'+y.id+':'+y.sub,'🏷️',`Wydatek roczny „${y.name}” ma usuniętą pozycję budżetu – wybierz nową.`,{a:'year'});
  /* the key names every missing position (the income and each deduction) – „To nie błąd” for one does not hide a later one */
  for(const x of cfg.incs||[]){const g=[x.sub,...(x.deds||[]).map(d=>d.sub)].filter(gone);if(g.length)add('ref:i:'+x.id+':'+[...new Set(g)].join(','),'🏷️',`Źródło dochodu „${x.name}” ma usuniętą pozycję budżetu (wpływ albo potrącenie) – popraw ją.`,{a:'pay'})}
  for(const f of cfg.fixed||[])if(f.kind!='tr'&&gone(f.sub))add('ref:f:'+f.id+':'+f.sub,'🏷️',`${f.kind=='inc'?'Przychód stały':'Opłata stała'} „${f.name}” ma usuniętą pozycję budżetu – wybierz nową.`,{a:'fixEdit',id:f.id});
  for(const[id,d]of Object.entries(D.debts||{}))if(!d.deleted&&gone(d.sub))add('ref:d:'+id+':'+d.sub,'🏷️',`Zobowiązanie „${d.name}” ma usuniętą pozycję budżetu – nowa ustawi się przy następnej racie.`,{a:'owe'});
  /* settings that point to an account that is gone or in the archive (e.g. deleted before the „move and delete” window existed) */
  const accOk=id=>!id||cfg.accs.some(a=>a.id==id&&!a.archived),accTxt=id=>cfg.accs.some(a=>a.id==id)?'konto w archiwum':'konto, którego już nie ma';
  for(const f of cfg.fixed||[])for(const id of [...(f.goal?Object.values(f.accs||{}):[f.acc]),f.kind=='tr'?f.to:'',f.ppk])if(!accOk(id))add('refa:f:'+f.id+':'+id,'❓',`${f.kind=='inc'?'Przychód stały':f.kind=='tr'?'Stały przelew':'Opłata stała'} „${f.name}” ma ${accTxt(id)} – wybierz inne.`,{a:'fixEdit',id:f.id});
  for(const x of cfg.incs||[])for(const id of [x.acc,x.ppk])if(!accOk(id))add('refa:i:'+x.id+':'+id,'❓',`Źródło dochodu „${x.name}” ma ${accTxt(id)} – wybierz inne.`,{a:'pay'});
  for(const r of cfg.round||[])for(const id of [r.from,r.to])if(!accOk(id))add('refa:r:'+r.id+':'+id,'❓',`Reguła drobnych ma ${accTxt(id)} – zmień ją w ⚙️ → 🗂️ Kategorie i drobne.`,{a:'round'});
  if(!accOk(hraw?.yearAcc)&&(cfg.years||[]).length)add('refa:y:'+hraw.yearAcc,'❓',`Subkonto wydatków rocznych to ${accTxt(hraw.yearAcc)} – wybierz inne w 📅 Roczne i terminy.`,{a:'year'});
  for(const[id,d]of Object.entries(D.debts||{}))if(!d.deleted&&!accOk(d.saveAcc))add('refa:d:'+id+':'+d.saveAcc,'❓',`„${d.name}”: odkładanie na spłatę ma ${accTxt(d.saveAcc)} – wybierz inne.`,{a:'owe'});
  for(const a of cfg.accs.filter(a=>!a.archived)){const s=saveSplitP(cfg,tx,D.debts,a.id,today,D.goals);if((s.L.length||s.G.length)&&s.free<=-100)
    add('save:'+a.id+':'+s.sum+':'+s.bal,'💰',`${a.name}: na koncie ${money(s.bal,a.cur)}, a w kopertach (spłaty i cele) ${zl(s.sum)} – brakuje ${zl(-s.free)}. Zdejmij tyle z którejś koperty albo dopłać na konto.`,{a:'env',acc:a.id})}
  const ym=today.slice(0,7),pm=addMonths(ym,-1);
  for(const m of [pm,ym])for(const[id,sl]of Object.entries(slips?.[m]||{})){const src=(cfg.incs||[]).find(s=>s.id==id)||sl;if(src.kind=='b2b')continue;const diff=(sl.net||0)-calcNet(src,sl);
    if(Math.abs(diff)>=1)add('slip:'+m+':'+id+':'+sl.ts,'💼',`Pasek ${sl.name||src.name} (${MN[+m.slice(5)-1].toLowerCase()}) – rachunek nie zgadza się o ${zl(Math.abs(diff))}`,{a:'slip',id,ym:m})}
  return out.slice(0,10)}
/* 📌 payments that look regular but are not in 📌 Stałe: the same note once a month, a similar amount (±15%), 3 months in a row */
const normNote=s=>String(s||'').toLowerCase().replace(/\d+/g,' ').replace(/[^\p{L} ]+/gu,' ').replace(/\s+/g,' ').trim();
export function recurringP(cfg,tx,today,ign={}){const ym=today.slice(0,7),months=[-3,-2,-1,0].map(d=>addMonths(ym,d)),by={};
  for(const t of months.flatMap(m=>inPeriod(tx,m))){if(t.type!='exp'||t.fixedId||t.roundOf||t.ppk||t.split||t.slipOf||t.debt||t.forWho||t.date>today)continue;const i=months.indexOf(t.date.slice(0,7)),k=normNote(t.note);if(i<0||k.length<3)continue;
    (by[k]=by[k]||[[],[],[],[]])[i].push(t)}
  const fx=(cfg.fixed||[]).filter(f=>f.kind!='inc'&&f.kind!='tr'),out=[];
  for(const[k,M]of Object.entries(by)){if(ign['rec:'+k])continue;const w=[[1,2,3],[0,1,2]].find(w=>w.every(i=>M[i].length==1));if(!w)continue;
    const L=w.map(i=>M[i][0]),a=L.map(t=>t.amount),last=L.at(-1);if(Math.min(...a)<=0||Math.max(...a)/Math.min(...a)>1.15)continue;
    if(fx.some(f=>normNote(f.name)==k||(f.sub==last.sub&&Math.abs(f.amount-last.amount)<=last.amount*0.15)))continue;
    out.push({key:'rec:'+k,name:last.note.trim(),amount:last.amount,sub:last.sub,acc:last.acc,day:+last.date.slice(8)})}
  /* 🔁 the same for transfers: from the same account to the same account once a month, a similar amount, 3 months (e.g. the share for the shared account) */
  const tby={},an=id=>cfg.accs.find(a=>a.id==id)?.name||'konto';
  for(const t of months.flatMap(m=>inPeriod(tx,m))){if(t.type!='tr'||t.fixedId||t.roundOf||t.date>today||!t.acc||!t.to||/^Wyrównanie/.test(t.note||''))continue;const i=months.indexOf(t.date.slice(0,7));if(i<0)continue;
    (tby[t.acc+'>'+t.to]=tby[t.acc+'>'+t.to]||[[],[],[],[]])[i].push(t)}
  const ftr=(cfg.fixed||[]).filter(f=>f.kind=='tr');
  for(const[k,M]of Object.entries(tby)){const key='rec:tr:'+k;if(ign[key])continue;const w=[[1,2,3],[0,1,2]].find(w=>w.every(i=>M[i].length==1));if(!w)continue;
    const L=w.map(i=>M[i][0]),a=L.map(t=>t.amount),last=L.at(-1);if(Math.min(...a)<=0||Math.max(...a)/Math.min(...a)>1.15)continue;
    if(ftr.some(f=>f.to==last.to&&(f.goal||f.acc==last.acc)))continue;
    out.push({key,kind:'tr',name:`${an(last.acc)} → ${an(last.to)}`,note:(last.note||'').trim(),amount:last.amount,acc:last.acc,to:last.to,day:+last.date.slice(8)})}
  return out}
/* 🧾 tax reliefs a payment can be marked with – short explanations (a hint, not tax advice) */
export const ULGI={
  internet:{n:'Ulga internetowa',lim:76000,d:'Opłaty za internet (abonament domowy lub mobilny). Do 760 zł rocznie na osobę, tylko w dwóch kolejnych latach. Potrzebna faktura na Twoje imię.'},
  darowizny:{n:'Darowizny',d:'Darowizny na cele pożytku publicznego (np. fundacje, OPP), kult religijny, krwiodawstwo. Łącznie do 6% dochodu. Potrzebne potwierdzenie przelewu z nazwą odbiorcy.'},
  rehab:{n:'Ulga rehabilitacyjna',d:'Dla osoby z orzeczeniem o niepełnosprawności albo utrzymującej taką osobę: np. leki (nadwyżka ponad 100 zł miesięcznie), sprzęt, turnusy, dojazdy na zabiegi. Potrzebne faktury lub dowody zapłaty.'},
  termo:{n:'Ulga termomodernizacyjna',lim:5300000,d:'Właściciel domu jednorodzinnego: ocieplenie, wymiana pieca, pompa ciepła, fotowoltaika, okna. Do 53 000 zł na osobę łącznie przez wszystkie lata. Potrzebne faktury VAT.'},
  inne:{n:'Inna ulga',d:'Wydatek, który może się przydać przy zeznaniu – zapytacie księgową albo sprawdzicie w objaśnieniach do PIT.'}};
/* the relief summary of one person for a year (marked payments + IKZE payments) */
export function pitSummaryP(cfg,tx,year,who,hraw){const L=tx.filter(t=>t.date.startsWith(year)&&t.ulga&&(t.ulgaWho||t.who)==who&&(t.type=='exp'));
  const by={};L.forEach(t=>{(by[t.ulga]=by[t.ulga]||{sum:0,n:0}).sum+=t.amount;by[t.ulga].n++});
  const ikze=cfg.accs.filter(a=>(a.grp=='inv'||a.grp=='sav')&&wrapOf(a)=='ikze'&&ownerOf(a)==who).map(a=>({a,paid:paidInYear(tx,a.id,year),lim:limitOf(a,year,hraw?.limits)})).filter(x=>x.paid>0);
  return{by,ikze,n:L.length}}
/* 🗓️ zamknięcie miesiąca: in the first 10 days of a month the previous one waits to be closed (5 steps, shared by both phones) until done */
export const CLOSE_STEPS=['bank','prev','casc','plan','goals'];
/* 💼 pay days – learned from the salaries entered (paski), so nothing has to be set up.
   A salary entry = an income from a payslip (slip = source id) or from the fixed income linked to the source (incM.fixed). */
export const salaryTxP=(cfg,t)=>(cfg?.incs||[]).some(s=>isSal(s,t));
const firstSal=(tx,src,ym)=>{let d='';for(const t of inPeriod(tx,ym))if(isSal(src,t)&&(!d||t.date<d))d=t.date;return d};
/* the usual day of one source from the 3 months before ym: „end” when it always came in the last 3 days of the month, otherwise the middle value
   (a salary moved to Friday by a weekend does not change it); no salary yet → the day typed at the source; nothing → null */
export function payPatternP(tx,src,ym){const D=[];for(let k=1;k<=3;k++){const m=addMonths(ym,-k),d=firstSal(tx,src,m);if(d)D.push({m,d:+d.slice(8),L:daysIn(m)})}
  if(!D.length)return +src.day>0?{day:Math.min(31,+src.day)}:null;
  /* „the end of the month” only when it never came on the 30th of a 31-day month whose 31st was a working day (then it is „the 30th”) */
  const wd=x=>{const w=new Date(Date.UTC(+x.m.slice(0,4),+x.m.slice(5,7)-1,31)).getUTCDay();return w>0&&w<6},on30=D.some(x=>x.L==31&&x.d==30&&wd(x));
  if(!on30&&D.every(x=>x.d>=x.L-2)){
    /* undecided when no month showed it (paid on a 31st, or on the 30th with a working 31st) – e.g. 30.09, 30.10 (31.10 a Saturday), 30.11:
       look further back (up to a year); still nothing → the day typed at the source (30 = the 30th) – audyt 2 */
    if(!D.some(x=>x.L==31&&x.d==31)){for(let k=4;k<=12;k++){const m=addMonths(ym,-k),d=firstSal(tx,src,m);if(!d)continue;const x={m,d:+d.slice(8),L:daysIn(m)};
        if(x.L==31&&x.d==31)return{end:true};if(x.L==31&&x.d==30&&wd(x))return{day:30};if(x.d<x.L-2)break}
      if(+src.day>0&&+src.day<31&&D.every(x=>x.d==Math.min(+src.day,x.L)||x.d<x.L))return{day:+src.day}}
    return{end:true}}
  const v=D.map(x=>x.d).sort((a,b)=>a-b);return{day:v[Math.floor(v.length/2)]}}
/* the expected pay date of one source in ym: the real one when it already came, otherwise from the pattern (a weekend or a holiday → the working day before) */
/* nom = the usual day of the month (before the weekend shift) – the closed month is decided by it, so a pay on Sunday the 20th moved to Friday
   the 18th, or a pay on the 1st that came on the 31st before, still belongs to its own month. The real salary is looked for ±10 days around
   the expected day (also in the month before), not only inside ym. */
const salIn=(tx,src,from,to)=>{let d='';for(const m of new Set([from.slice(0,7),to.slice(0,7)]))for(const t of inPeriod(tx,m))if(isSal(src,t)&&t.date>=from&&t.date<=to&&(!d||t.date<d))d=t.date;return d};
export function payDateP(tx,src,ym){const p=payPatternP(tx,src,ym);
  if(!p){const real=firstSal(tx,src,ym);return real?{date:real,real:true,nom:+real.slice(8)}:null}
  const nd=p.end?daysIn(ym):Math.min(p.day,daysIn(ym)),nom=ym+'-'+p2(nd);let d=nom;while(offDay(d))d=addDays(d,-1); /* a weekend or a holiday → the working day before (Mati 29.11) */
  const real=salIn(tx,src,addDays(d,-10),addDays(nom,10));return real?{date:real,real:true,nom:nd}:{date:d,real:false,nom:nd}}
/* a person's earliest pay day in ym (from all their income sources); null = no sources */
export function paydayP(cfg,tx,who,ym){let best=null;for(const s of (cfg?.incs||[]).filter(s=>s.who==who)){const p=payDateP(tx,s,ym);if(p&&(!best||p.date<best.date))best={...p,src:s.id}}return best}
/* ⚠️ „nie starczy na rachunki”: each current account walked day by day to the end of the month – unpaid fixed payments, fixed transfers and rates
   in 📌 Stałe go out, money that comes in earlier goes in (a salary expected from its source – the amount of the last one, fixed incomes, fixed
   transfers to this account). The first payment the balance would not cover → {acc, bal, date, name, amount, miss}. Only fixed things, not shopping. */
/* the look-ahead: to the end of the month, but at least 7 days (on the 28th the 1st–4th of the next month count too); yearly expenses
   due in that time go out of the envelope sub-account (yearAcc), which is checked as well (Mati 5.11 C) */
const SHORT_DAYS=7;
export function shortP(cfg,tx,today,yearAcc){const ym=today.slice(0,7),tom=addDays(today,1),incs=cfg.incs||[],out=[];
  const last=ym+'-'+p2(daysIn(ym)),end=addDays(today,SHORT_DAYS)>last?addDays(today,SHORT_DAYS):last,MS=end.slice(0,7)>ym?[ym,end.slice(0,7)]:[ym];
  const paid=(f,m)=>inPeriod(tx,m).some(t=>t.fixedId===f.id),when=d=>d<today?today:d,linked=new Set(incs.map(s=>s.fixed).filter(Boolean));
  for(const a of cfg.accs.filter(a=>(a.grp=='cur'||a.id===yearAcc)&&!a.archived)){const ev=[];
    for(const m of MS)for(const f of splitGoals(cfg,tx,m)){const fd=fixedDate(f,m);if(m!=ym&&fd>end)continue;if(paid(f,m)||onTrial(f,fd))continue;const d=when(fd);
      if((f.kind||'exp')!='inc'&&f.acc==a.id)ev.push({d,v:-f.amount,f});
      else if(f.kind=='tr'&&f.to==a.id)ev.push({d,v:f.amount,f});
      else if(f.kind=='inc'&&f.acc==a.id&&!linked.has(f.id)&&!f.vary)ev.push({d,v:f.amount,f})}
    if(a.id===yearAcc)for(const y of cfg.years||[]){if(!(+y.amount>0))continue;const due=yearDue(y,ym),d=fixedDate({day:y.day||1},due);if(d>end)continue;ev.push({d:when(d),v:-y.amount,f:{id:'y:'+y.id,name:'📅 '+y.name}})}
    for(const m of MS)for(const s of incs.filter(s=>s.acc==a.id)){const p=payDateP(tx,s,m);if(!p||p.real||p.date<today||p.date>end)continue;
      const lt=tx.filter(t=>isSal(s,t)&&t.acc==a.id).sort((x,y)=>y.date.localeCompare(x.date))[0];if(lt)ev.push({d:p.date,v:lt.amount-tx.filter(t=>t.slipOf===lt.id&&t.acc==a.id&&!t.deleted).reduce((x,t)=>x+t.amount,0)})} // the deductions of the slip go out of this account too
    if(!ev.some(e=>e.v<0))continue;ev.sort((x,y)=>x.d.localeCompare(y.d)||y.v-x.v);
    const bal0=balance(cfg,tx,a.id,tom);let b=bal0;for(const e of ev){b+=e.v;if(e.v<0&&b<0){out.push({acc:a.id,bal:bal0,date:e.d,name:e.f.name,amount:-e.v,miss:-b,fid:e.f.id});break}}}
  return out}
/* 🗓️ the closing window of a person: from the day before the pay day, for 10 days. The month closed: pay from the 20th → that month (the salary
   is for the next one), earlier → the month before. No income source → the first 10 days of a month close the month before (as before). */
export function closeWinP(cfg,tx,who,today){const cm=today.slice(0,7);let any=false;
  for(const m of [addMonths(cm,-1),cm,addMonths(cm,1)]){const p=paydayP(cfg,tx,who,m);if(!p)continue;any=true;const start=addDays(p.date,-1),end=addDays(p.date,9);
    if(today>=start&&today<=end)return{start,pay:p.date,real:p.real,ym:(p.nom??+p.date.slice(8))>=20?m:addMonths(m,-1)}}
  if(!any&&+today.slice(8)<=10)return{start:cm+'-01',pay:null,ym:addMonths(cm,-1)};return null}
/* the next day a closing (and the surplus) will be counted – for „Nadwyżkę policzę …” */
export function nextCloseP(cfg,tx,who,today){const cm=today.slice(0,7);for(const m of [cm,addMonths(cm,1),addMonths(cm,2)]){const p=paydayP(cfg,tx,who,m);if(p&&addDays(p.date,-1)>today)return addDays(p.date,-1)}return null}
/* the month to show when the closing is opened by hand: the one of the last window that started */
export function closeYmP(cfg,tx,who,today){const w=closeWinP(cfg,tx,who,today);if(w)return w.ym;const cm=today.slice(0,7);
  for(const m of [cm,addMonths(cm,-1)]){const p=paydayP(cfg,tx,who,m);if(p&&addDays(p.date,-1)<=today)return (p.nom??+p.date.slice(8))>=20?m:addMonths(m,-1)}return addMonths(cm,-1)}
/* the state of a closing for one person: „Co było ponad plan” and „Plan” are shared (closeM[ym].steps), the rest is personal (closeM[ym].p[who].steps).
   Steps ticked before the closings were split (closeM[ym].steps.bank… with „by”) count for the person who ticked them; a month closed then (done) – for both. */
export const CLOSE_SHARED=['prev','plan'];
export function closeStateP(hraw,ym,who){const c=hraw?.closeM?.[ym]||{},mine=c.p?.[who]||{},ms=mine.steps||{},steps={};
  for(const k of CLOSE_STEPS)steps[k]=CLOSE_SHARED.includes(k)?(c.steps?.[k]||null):k in ms?ms[k]:(c.steps?.[k]?.by==who?c.steps[k]:null);
  const n=CLOSE_STEPS.filter(k=>steps[k]).length;return{steps,n,done:c.done||mine.done||(n==CLOSE_STEPS.length?{by:who}:null)}}
export function closeDueP(hraw,tx,today,cfg,who){const w=cfg&&who?closeWinP(cfg,tx,who,today):+today.slice(8)<=10?{start:today.slice(0,8)+'01',ym:addMonths(today.slice(0,7),-1)}:null;if(!w)return null;
  const ym=w.ym,ig=hraw?.checkIgnore||{},st=who?closeStateP(hraw,ym,who):{n:CLOSE_STEPS.filter(k=>hraw?.closeM?.[ym]?.steps?.[k]).length,done:hraw?.closeM?.[ym]?.done};
  if(st.done||ig['close:'+ym]||ig['close:'+ym+':'+who]||!inPeriod(tx,ym).length)return null;return{ym,n:st.n,start:w.start,pay:w.pay||null}}
/* ✍️ was anything typed today? (automatic entries – fixed payments ticked, PPK, drobne, value changes of investments – do not count);
   one rule for „Na dziś” after 20:00, the evening nudge in the app and the evening notification of the automat */
/* ✍️ typed today: dated today or added today (ts in Polish time) – yesterday's shopping typed in the evening counts too */
export const typedToday=(tx,today)=>tx.some(t=>t.type!='env'&&(t.date==today||(Number.isFinite(+t.ts)&&+t.ts>0&&plDay(+t.ts)==today))&&!t.deleted&&!t.fixedId&&!t.ppk&&!t.roundOf&&!t.slip&&!t.slipOf&&!(t.type=='adj'&&t.val));
/* 👥 a shared goal not full yet: the day before and on its day, then quietly every day; the last 5 days of the month – urgent (Mati 27.12).
   left = days to the end of the month; push = also a phone notification */
export function goalDueP(cfg,tx,today){const tom=addDays(today,1),ym=today.slice(0,7),out=[];
  for(const f of (cfg.fixed||[]).filter(f=>f.goal))for(const m of new Set([ym,tom.slice(0,7)])){const n=dd(today,fixedDate(f,m)),st=goalStat(cfg,tx,f,m);
    if(st.done||n>1)continue;const left=dd(today,m+'-'+p2(daysIn(m))),end=n<0&&left<5;
    out.push({f,m,st,n,left,end,push:n>=0||[4,1,0].includes(left)})}
  return out}
/* everything that needs attention today; n = days until the deadline (−1 late, 0 today, 1 tomorrow), later:true = not for today („Wkrótce” – collapsed, no number on the bell) */
export const todayRank=x=>x.k=='bad'?0:x.n!=null&&x.n<=0?1:x.n==1?2:3;
/* 🏠 ryczałt od najmu: 8,5% do 100 000 zł w roku, 12,5% ponad – one rule for the reminder here and the advisor's rentP (rentTaxRaw, not rounded to zł) */
const RENT_THR=10000000;export const rentTaxRaw=inc=>Math.min(inc,RENT_THR)*0.085+Math.max(0,inc-RENT_THR)*0.125;const rentTax=inc=>Math.round(rentTaxRaw(inc)/100)*100;
export function todayItems(D,{today,hour=12,checks=true}={}){const{cfg,tx,slips,hold,debts,market,backup,hraw}=D;if(!cfg)return[];
  const ym=today.slice(0,7),day=+today.slice(8),out=[],cm={};cfg.accs.forEach(a=>cm[a.id]=a.cur||'PLN');const accOf=id=>cfg.accs.find(a=>a.id==id);
  /* 🤖 technical matters (automat, backup, IKE/IKZE limits, payslip rules) – only Mati */
  const TECH='Mati',add=(icon,text,go,label,k='',who=null,ex)=>out.push({icon,text,go,label,k,who,...ex});const incs=cfg.incs||[];
  const st=automatStale(market,today);if(st)add('🤖',`Automat nie pobiera danych od ${st} dni. Sprawdź go na GitHubie.`,{a:'automat'},'Otwórz','bad',TECH);
  const salFixed=new Set(incs.map(s=>s.fixed).filter(Boolean)); // a fixed income linked to a payslip source is reminded once – as „💼 Pasek”
  for(const x of dueAlerts(cfg.fixed||[],tx,today)){if(x.when=='inc'&&salFixed.has(x.f.id))continue;const tw=x.when!='inc'&&fixedTwin(cfg,tx,x.f,x.due.slice(0,7));
    if(tw){add('💡',`${x.f.name} – jest podobny wpis z ${dmy(tw.date)} (${money(tw.amount,cm[tw.acc])}). To ten rachunek? Odhacz, żeby je połączyć.`,{a:'fixed'},'Połącz','',person(fixedWho(cfg,x.f)));continue}
    add(x.when=='inc'?'📥':x.when=='late'?'⏰':'💳',x.when=='inc'?`${x.f.name} – czeka na odhaczenie`:`${x.f.name} · ${money(x.f.amount,cm[x.f.acc])} – ${x.when=='late'?'po terminie':x.when=='today'?'termin dziś':'termin jutro'}`,{a:'fixed'},'Odhacz',x.when=='late'?'bad':'',person(fixedWho(cfg,x.f)),x.when=='inc'?{}:{n:x.when=='late'?-1:x.when=='today'?0:1});}
  for(const x of goalDueP(cfg,tx,today)){const{f,st,n,left}=x,cur=cm[f.to],by=['Mati','Wercia','Wspólne'].filter(p=>st.by[p]).map(p=>`${p} ${money(st.by[p],cur)}`).join(', ');
    const when=n==1?'termin jutro':n==0?'termin dziś':x.end?(left?`do końca miesiąca ${left} ${plu(left,'dzień','dni','dni')}`:'ostatni dzień miesiąca'):`termin był ${dmy(fixedDate(f,x.m))}`;
    add('👥',`${f.name}: brakuje ${money(st.miss,cur)} z ${money(st.amount,cur)}${by?` (${by})`:''} – ${when}.`,{a:'goalPay',id:f.id,ym:x.m},'Wpłać',x.end?'bad':'',null,{...(n>=0?{n}:x.end?{n:-1}:{}),quiet:!x.push})}
  /* 👥 two fixed transfers to one shared account → a hint to join them (nothing changes until it is confirmed) */
  for(const p of goalPairsP(cfg)){const key='goalpair:'+p.to;if(!hraw?.checkIgnore?.[key])
    out.push({key,icon:'👥',text:`${accOf(p.to).name}: Mati i Wercia mają osobne stałe przelewy. Połączyć w jeden wspólny cel ${money(p.amount)}, w dowolnej proporcji?`,go:{a:'goalJoin',to:p.to},label:'Połącz',k:'goal',quiet:true,who:null})}
  /* 🔴 a balance below zero (current, sub-accounts, savings – not investments): urgent, every day and in the morning notification, to the owner (Mati 5.11 B) */
  for(const a of cfg.accs.filter(a=>NEG_GRPS.includes(a.grp)&&!a.archived)){const b=balance(cfg,tx,a.id,addDays(today,1)),key='neg:'+a.id+':'+ym;if(b>=0||hraw?.checkIgnore?.[key])continue;
    out.push({key,icon:'🔴',text:`Ujemne saldo: ${a.name} ${money(b,a.cur)}. Coś nie wpisane, przelew z innego konta albo wyrównanie z bankiem?`,go:{a:'acc'},label:'Zobacz',k:'bad',n:-1,who:person(ownerOf(a))})}
  /* ⚠️ a fixed payment the account will not cover – a phone notification on the first day of the problem and the day before the payment */
  const yMiss={};
  {const yd=addDays(today,-1),before=new Set(shortP(cfg,tx.filter(t=>t.date<today),yd,hraw?.yearAcc).map(x=>x.acc+':'+x.fid+':'+x.date.slice(0,7)));
    for(const x of shortP(cfg,tx,today,hraw?.yearAcc)){const a=accOf(x.acc),f=(cfg.fixed||[]).find(f=>f.id==x.fid),n=dd(today,x.date),key='short:'+x.acc+':'+x.fid+':'+x.date.slice(0,7);if(hraw?.checkIgnore?.[key])continue;
      /* a yearly expense with its own 📅 card („do zapłaty”) – one card: the shortage goes there; „Załatwione” hides both (przegląd 26.12: 2–3 cards for one expense) */
      if(String(x.fid).startsWith('y:')){const it=(cfg.years||[]).find(y=>'y:'+y.id==x.fid),p=it&&yearPayP(it,tx,today);
        if(p){if(!hraw?.checkIgnore?.['yearpay:'+it.id+':'+p.m])yMiss[it.id]=x;continue}}
      out.push({key,icon:'⚠️',text:`${a.name}: ${money(x.bal,cm[x.acc])}, a ${n<=0?'dziś':n==1?'jutro':dmy(x.date)} „${x.name}” ${money(x.amount,cm[x.acc])} – zabraknie ${money(x.miss,cm[x.acc])}. Przelej wcześniej na to konto.`,go:{a:'tr',to:x.acc,amount:x.miss},label:'Przelej',k:n<=1?'bad':'short',n,who:person(ownerOf(a))||(f?person(fixedWho(cfg,f)):null),quiet:!(n==1||!before.has(x.acc+':'+x.fid+':'+x.date.slice(0,7)))})}}
  const live=new Set(tx.map(t=>t.id));
  /* the pay day learned from the payslips (payDateP), the typed day only without history; paid on the 31st → in a shorter month the last day */
  for(const s of incs){const pd=payDateP(tx,s,ym);if(pd?pd.date<=today:day>=Math.min(+s.day||10,daysIn(ym))){const sl=(slips?.[ym]||{})[s.id];if(!sl||!sl.booked||!live.has(sl.booked))add('💼',`Pasek: ${s.name}${s.who?' ('+s.who+')':''} – wypłata ${pd?.real?'była '+dmy(pd.date):'zwykle '+(pd?dmy(pd.date):'do '+(s.day||10))}.`,{a:'slip',id:s.id,ym},'Wpisz','',person(s.who))}}
  /* 🎓 the end of ulga dla młodych: from a month before the 26th birthday – later payslips are taxed; the drop estimated from the last payslip of each source */
  for(const w of ['Mati','Wercia']){const un=youngUntil(hraw?.birth?.[w]),n=un?dd(today,un):-1,L=incs.filter(s=>s.who==w&&youngKind(s.kind)),key='young:'+w+':'+un;
    if(n<0||n>31||!L.length||hraw?.checkIgnore?.[key])continue;
    const tax=L.reduce((a,s)=>{const m=Object.keys(slips||{}).filter(m=>slips[m]?.[s.id]).sort().pop();return a+(m?suggest(s,slips[m][s.id]).tax:0)},0);
    out.push({key,icon:'🎓',text:`${w}: ${dmy(un)} – 26. urodziny i koniec ulgi dla młodych. Wypłaty po tym dniu będą z podatkiem${tax?` – na konto ok. ${zl(tax)} mniej co miesiąc`:''}. Warto to uwzględnić w planie.`,go:{a:'pay'},label:'Pensje',k:'young',n,later:n>7,who:w,quiet:!(n==31||n==7)})}
  if(day>=14&&day<=20)for(const s of incs.filter(s=>s.kind=='b2b'))add('🧾',`JDG (${s.name}): do 20. zapłać ZUS, zdrowotną i podatek.`,{a:'pay'},'Pensje','',person(s.who));
  if(hour>=20&&!typedToday(tx,today))add('✍️','Po 20:00 – dziś nic jeszcze nie wpisano. Były jakieś wydatki?',{a:'add'},'Wpisz');
  const ys=yearStateP(cfg,tx,hraw,ym,today);if(ys){if(ys.left)add('📅',`Wydatki roczne: w tym miesiącu odłóż jeszcze ${zl(ys.left)}.`,{a:'year'},'Odłóż');
    ys.soon.filter(x=>!yearPayP(x.it,tx,today)).forEach(x=>add('⏰',`Wkrótce: ${x.it.name} (${zl(x.it.amount)}) – ${MN[+x.due.slice(5)-1].toLowerCase()}, w kopercie ${zl(x.fill)}.`,{a:'year'},'Zobacz','',person(x.it.who),{later:true}))}
  for(const r of cfg.rems||[]){const s=remStateP(r,cfg,tx,today);if(s.due||s.late)add('🔔',`${r.name}${r.next?' – '+dmy(r.next):''}${s.kmLeft!=null?` · zostało ${s.kmLeft.toLocaleString('pl-PL')} km`:''}`,{a:'rem'},'Zobacz',s.late?'bad':'',person(r.who),{n:s.days??undefined,later:s.days!=null&&s.days>7&&!(s.kmLeft!=null&&s.kmLeft<=500)})}
  for(const[id,x]of Object.entries(debts||{})){if(x.deleted||x.dir!='lent'||!x.until)continue;const d={id,...x},s=debtStateP(d,tx,today);if(!s.left)continue;const n=dd(today,d.until);
    if(n<=7)add('🔺',`${d.party||d.name} – zwrot ${zl(s.left)} ${n<0?'po terminie ('+dmy(d.until)+')':n==0?'dziś':'za '+n+' '+plu(n,'dzień','dni','dni')}`,{a:'lent'},'Zobacz',n<0?'bad':'',person(d.payer),{n})}
  /* 🤝 za kogoś: someone has not given back for 14 days or more – quiet (no push), „Oddał” opens the settlement */
  for(const x of forOpenP(tx)){const n=dd(x.t.date,today);if(n<14)continue;const ac=(cfg.accs||[]).find(a=>a.id==x.t.acc);
    add('🤝',`${x.who} ma oddać ${money(x.left,ac?.cur)}${x.t.note?' – '+x.t.note:''} (od ${dmy(x.t.date)})`,{a:'forret',id:x.t.id},'Oddał','',person(ac?ownerOf(ac):''),{quiet:true,key:'forw:'+x.t.id})}
  for(const[id,x]of Object.entries(debts||{})){if(x.deleted||x.dir!='owe'||!x.saveAcc)continue;const d={id,...x},s=debtStateP(d,tx,today),saved=savedP(id,tx),from=+d.day||1;
    if(s.left>0&&saved>=s.left&&day>=from&&day<=from+2)add('💰',`${d.name}: uzbierane ${zl(saved)} – możesz spłacić całość (${zl(s.left)}).`,{a:'owe'},'Zobacz','',person(d.payer))}
  for(const[id,x]of Object.entries(debts||{})){if(x.deleted||x.dir!='owe'||!x.day||(cfg.fixed||[]).some(f=>f.debt==id&&f.kind!='inc'))continue;const d={id,...x},s=debtStateP(d,tx,today);
    /* a rate on the 1st: on the last day of the month before – „termin jutro” (the next month's rate) */
    const dN=fixedDate(d,addMonths(ym,1)),due=dd(today,dN)==1?dN:fixedDate(d,ym),n=dd(today,due);if(!s.left||n>1||(d.date&&d.date>due)||s.pays.some(t=>t.date.startsWith(due.slice(0,7))))continue;const r=rataP(d,tx,today);
    add('🔻',`Rata: ${d.name}${r?' – ok. '+zl(r.amt):''} · ${n<0?'po terminie ('+dmy(due)+')':n==0?'termin dziś':'termin jutro'}`,{a:'rata',id},'Wpisz',n<0?'bad':'',person(d.payer),{n})}
  for(const m of maturitiesP(cfg,hold,today,30)){const n=dd(today,m.end);add(IICON[m.it.kind],`${m.it.kind=='obl'?'Wykup':'Koniec lokaty'}: ${m.it.name} – ${dmy(m.end)}`,{a:'inst',acc:m.a.id},'Zobacz','',person(ownerOf(m.a)),{n,later:n>7})}
  const mo=+today.slice(5,7),y=today.slice(0,4),wr=cfg.accs.filter(a=>(a.grp=='inv'||(a.grp=='sav'&&wrapOf(a)))&&!a.archived); // an IKE kept as a savings account is still an IKE
  if(mo==12)for(const a of wr.filter(a=>wrapOf(a)=='ikze')){const left=limitOf(a,y,hraw?.limits)-paidInYear(tx,a.id,y);if(left>0)add('🛡️',`${a.name}: do 31.12 możesz wpłacić jeszcze ${zl(left)} (ulga w PIT).`,{a:'tr',to:a.id},'Wpłać','',person(ownerOf(a)),{later:day<20})}
  /* 🛡️ a new year without limits in the app (nor set by hand) – the last known ones are used until someone fills them in */
  if(!LIMITS[y]&&!hraw?.limits?.[y]&&!limitPropP(market,hraw)&&wr.some(a=>['ike','ikze'].includes(wrapOf(a))))add('🛡️',`Brak limitów IKE/IKZE na ${y} – aplikacja liczy na razie z limitów z ${Math.max(...Object.keys(LIMITS).map(Number))}. Wpisz nowe w Oszczędnościach (✎ Limity).`,{a:'limits'},'Limity','',TECH);
  const lp=limitPropP(market,hraw);if(lp)add('🛡️',`Automat znalazł limity IKE i IKZE na ${lp.year} – potwierdź w Oszczędnościach.`,{a:'sav'},'Zobacz','',TECH);
  if(mo==1&&wr.some(a=>['ike','ikze'].includes(wrapOf(a))))add('🛡️',`Nowy rok – sprawdź limity IKE i IKZE na ${y}.`,{a:'limits'},'Limity','',TECH);
  if(tx.length){const days=backup?Math.floor((new Date(today+'T12:00:00')-backup.at)/864e5):null;if(!backup||days>=30)add('💾',backup?`Ostatnia kopia danych: ${days} dni temu.`:'Nie zrobiliście jeszcze kopii danych.',{a:'backup'},'Kopia','',TECH)}
  /* 🏠 a property / other asset valued long ago – quietly (no notification) */
  for(const x of assetOldP(hraw?.assetM,today))add('🏠',`Czas na nową wycenę: ${x.name} (ostatnia ${dmy(x.valAt)}). Wpisz ostrożnie – najniższa z kilku wycen minus ok. 5%.`,{a:'asset',id:x.id},'Wyceń','',person(x.owner||'Wspólne'),{quiet:true});
  for(const t of tx){if(!t.war||t.type!='exp'||t.war<today)continue;const n=dd(today,t.war);
    if(n<=30)add('🛡️',`Gwarancja kończy się ${n?'za '+n+' '+plu(n,'dzień','dni','dni'):'dziś'}: ${t.note||subsMap(cfg)[t.sub]?.name||'zakup'} (${dmy(t.war)}). Coś nie działa? To ostatni moment na reklamację.`,{a:'tx',id:t.id},'Zobacz','',person(t.who),{n,later:n>7})}
  /* 📄 contract end of a fixed payment (internet, phone, insurance…): from 2 months before the end; after the end – the question below.
     In „Na dziś” every day until „Załatwione” / the answer; a phone notification only on a few days (quiet on the rest). */
  for(const f of cfg.fixed||[]){const u=untilOf(f,today);if(!u||f.kind=='inc')continue;const n=dd(today,u),key='umowa:'+f.id+':'+u;
    if(n>61||hraw?.checkIgnore?.[key])continue;const who=person(fixedWho(cfg,f));
    /* the contract has ended: ask once whether the payment goes on (extended, renews itself, no fixed term) or the contract was cancelled
       – until answered the payment still counts everywhere (app, e-mail); the question stays until answered (przegląd 13.12) */
    if(n<0){out.push({key,icon:'📄',text:`„${f.name}” – umowa skończyła się ${dmy(u)}. Dalej płacicie tę opłatę (${money(f.amount,cm[f.acc])}), czy umowa jest rozwiązana?`,
      go:{a:'umowaEnd',id:f.id},label:'Odpowiedz',k:'umowa',n,who,quiet:!(n==-1||n==-7||n==-30)});continue}
    out.push({key,icon:'📄',text:`„${f.name}” – umowa ${f.renew=='y'?'przedłuży się sama':'kończy się'} ${n?'za '+n+' '+plu(n,'dzień','dni','dni'):'dziś'} (${dmy(u)}). Dobry moment, żeby porównać oferty albo negocjować cenę.`,
      go:{a:'fixEdit',id:f.id},label:'Zobacz',k:'umowa',n,later:n>14,who,quiet:!(n>=59||n==30||n==7||n==0)})}
  /* 🧾 a new year: the payslip rules (ZUS limit, tax thresholds – the „Podpowiedz z brutto” estimate) are from an earlier year – ask for an update (January–February) */
  if(mo<=2&&+y>RULES_YEAR&&(cfg.incs||[]).length){const key='rules:'+y;if(!hraw?.checkIgnore?.[key])out.push({key,icon:'🧾',text:RULES_OPEN[y]?`Nowy rok ${y}: limit ZUS i składki JDG są już na ${y}. Brakuje jeszcze: ${RULES_OPEN[y]}. Poproś Claude o uzupełnienie.`
  :`Nowy rok ${y}: zasady pensji w aplikacji (limit ZUS, progi podatku, „Podpowiedz z brutto”) są jeszcze z ${RULES_YEAR}. Poproś Claude o aktualizację na ${y}.`,go:{a:'pay'},label:'Pensje',k:'rules',who:TECH,quiet:mo>1||+today.slice(8)>3})}
  if(mo==1)for(const w of ['Mati','Wercia']){const p=pitSummaryP(cfg,tx,String(+y-1),w,hraw);if(p.n||p.ikze.length)add('🧾',`${w}: zestawienie ulg do PIT za ${+y-1} jest gotowe.`,{a:'pit',y:String(+y-1)},'Pokaż','',w,{later:true})}
  /* 📅 a yearly expense to pay: about 14 days before its date, also when the envelope is full; „Załatwione” = paid some other way */
  for(const it of cfg.years||[]){const p=yearPayP(it,tx,today);if(!p)continue;const key='yearpay:'+it.id+':'+p.m;if(hraw?.checkIgnore?.[key])continue;const fill=ys?.list.find(x=>x.it.id==it.id)?.fill;
    out.push({key,icon:'📅',text:`${it.name} – ${zl(it.amount)} ${p.n<0?'po terminie ('+dmy(p.due)+')':p.n?'do zapłaty za '+p.n+' '+plu(p.n,'dzień','dni','dni')+' ('+dmy(p.due)+')':'do zapłaty dziś'}${fill!=null&&fill<it.amount?` · w kopercie ${zl(fill)}`:''}${yMiss[it.id]?` – na subkoncie zabraknie ${zl(yMiss[it.id].miss)}, przelej wcześniej`:''}.`,
      go:yMiss[it.id]?{a:'tr',to:yMiss[it.id].acc,amount:yMiss[it.id].miss}:{a:'year'},label:yMiss[it.id]?'Przelej':'Zapłać',k:p.n<0?'bad':'year',n:p.n,later:p.n>7,who:person(it.who),quiet:!(p.n==14||p.n==3||p.n==0||p.n==-1)})}
  /* 💰 interest of an account: on the last day of its period and 10 days after – the estimate ready to book; 🎁 a promotion ends in 14 days; 🧾 interest without the bank's tax → PIT-38 */
  for(const a of cfg.accs){const I=intOf(a);if(!I||a.archived)continue;const P=intPeriod(I,ym),Pp=intPeriod(I,addMonths(P.from.slice(0,7),-1)),Q=today>=P.to?P:dd(Pp.to,today)<=10?Pp:null;
    if(Q&&!tx.some(t=>t.intP===Q.key&&t.acc===a.id)){const key='int:'+a.id+':'+Q.key;if(!hraw?.checkIgnore?.[key]){const c=intCalc(cfg,tx,a,Q.from,Q.to,balance);
      if(c.book>0){const per=I.cap=='q'?'za kwartał '+[0,1,2].map(k=>MN[+Q.from.slice(5,7)-1+k].slice(0,3).toLowerCase()).join('–'):I.cap=='y'?'za rok '+Q.key.slice(0,4):'za '+MN[+Q.key.slice(5)-1].toLowerCase();
        out.push({key,icon:'💰',text:`${a.name}: bank dopisał odsetki ${per}? Szacuję ${money(c.book,cm[a.id])}${intTax(a)=='self'?' (bez podatku – rozliczysz go w PIT-38)':intTax(a)=='bank'?' po podatku':''}.`,go:{a:'int',acc:a.id,key:Q.key},label:'Wpisz',k:'int',who:person(ownerOf(a)),quiet:today!==addDays(Q.to,1)})}}}
    if(+I.promo>0&&I.promoTo){const n=dd(today,I.promoTo),key='promo:'+a.id+':'+I.promoTo;if(n>=0&&n<=14&&!hraw?.checkIgnore?.[key]){const b=intRate(I,addDays(I.promoTo,1));
      out.push({key,icon:'🎁',text:`Promocja na „${a.name}” (${String(I.promo).replace('.',',')}%) kończy się ${n?'za '+n+' '+plu(n,'dzień','dni','dni')+' ('+dmy(I.promoTo)+')':'dziś'} – potem ${String(b).replace('.',',')}%. Zostaw albo przenieś pieniądze.`,go:{a:'accInt',id:a.id},label:'Zobacz',k:'promo',n,later:n>7,who:person(ownerOf(a)),quiet:!(n==14||n==3)})}}}
  if(today.slice(5)>='03-01'&&today.slice(5)<='04-30'){const y=String(+today.slice(0,4)-1);for(const w of ['Mati','Wercia']){const key='pit38:'+y+':'+w;if(hraw?.checkIgnore?.[key])continue;
    const L=tx.filter(t=>t.int&&t.date.startsWith(y)&&(()=>{const a=accOf(t.acc);return a&&intTax(a)=='self'&&ownerOf(a)==w})()),s=L.reduce((x,t)=>x+t.amount,0);
    if(s>0)out.push({key,icon:'🧾',text:`${w}: do PIT-38 za ${y} – odsetki bez pobranego podatku ${zl(s)}, podatek 19% ≈ ${zl(Math.round(s*0.19/100)*100)}.`,go:{a:'sav'},label:'Zobacz',k:'pit38',later:today.slice(5)<'04-20',who:w,quiet:!(today.slice(5)=='03-01'||today.slice(5)=='04-20')})}}
  /* 🏠 rent (a fixed income marked „najem”): the flat-rate tax (ryczałt 8,5% up to 100 000 zł a year) by the 20th after the month or the quarter; PIT-28 by 30 April (since 2023; the December ryczałt is due by 20 January) */
  for(const f of (cfg.fixed||[]).filter(f=>f.kind=='inc'&&(f.najem=='m'||f.najem=='q'))){const q=f.najem=='q',mo0=+ym.slice(5);if(q&&![1,4,7,10].includes(mo0))continue;if(day>25)continue;
    const per=q?[3,2,1].map(k=>addMonths(ym,-k)):[addMonths(ym,-1)],got=per.reduce((a,m)=>a+inPeriod(tx,m).filter(t=>t.fixedId===f.id&&t.type=='inc').reduce((b,t)=>b+t.amount,0),0);if(!got)continue;
    /* 8,5% up to 100 000 zł of rent in the tax year, 12,5% above it (rent of the same year before this period counts) */
    const y0=per[0].slice(0,4),before=Array.from({length:12},(_,i)=>y0+'-'+p2(i+1)).filter(m=>m<per[0]).reduce((a,m)=>a+inPeriod(tx,m).filter(t=>t.fixedId===f.id&&t.type=='inc').reduce((b,t)=>b+t.amount,0),0);
    const key='najem:'+f.id+':'+per[0],tax=Math.round(rentTax(before+got)-rentTax(before));if(hraw?.checkIgnore?.[key])continue;
    out.push({key,icon:'🏠',text:`Ryczałt od najmu („${f.name}”) za ${q?'kwartał '+per.map(m=>MN[+m.slice(5)-1].slice(0,3).toLowerCase()).join('–'):MN[+per[0].slice(5)-1].toLowerCase()}: ok. ${zl(tax)} (${before+got>RENT_THR?'8,5% do 100 000 zł w roku, 12,5% ponad':'8,5%'} z ${zl(got)}) – zapłać do 20. ${MNG[mo0-1]} na mikrorachunek podatkowy.`,go:{a:'fixed'},label:'Zobacz',k:day>20?'bad':'najem',who:person(fixedWho(cfg,f)),quiet:!(day==10||day==18)})}
  /* PIT-28: each person whose rent it is (shared rent – both) files their own, so „✓ Złożone” is per person (the old shared key pit28:year still hides it for both) */
  {const ny=(cfg.fixed||[]).filter(f=>f.kind=='inc'&&(f.najem=='m'||f.najem=='q'));if(ny.length&&(mo==3||mo==4)&&!hraw?.checkIgnore?.['pit28:'+(+y-1)]){
    const ws=[...new Set(ny.flatMap(f=>{const p=person(fixedWho(cfg,f));return p?[p]:['Mati','Wercia']}))];
    for(const w of ws){const key='pit28:'+(+y-1)+':'+w;if(hraw?.checkIgnore?.[key])continue;
      out.push({key,icon:'🏠',text:`${w}: PIT-28 za najem w ${+y-1} r. – złóż do 30 kwietnia (Twój e-PIT na podatki.gov.pl).`,go:{a:'fixed'},label:'Zobacz',k:mo==4&&day>=20?'bad':'pit',later:!(mo==4&&day>=20),who:w,quiet:!((mo==3&&day==1)||(mo==4&&day==20))})}}}
  /* 🧾 the yearly PIT: from 1 March until „✓ Złożone” (each of you apart), deadline 30 April; a phone notification on 1 March, 1 and 20 April */
  if(mo==3||mo==4)for(const w of ['Mati','Wercia']){const key='pit:'+(+y-1)+':'+w;if(hraw?.checkIgnore?.[key])continue;
    out.push({key,icon:'🧾',text:`${w}: PIT za ${+y-1} r. – termin 30 kwietnia. Twój e-PIT jest już gotowy, a zestawienie ulg i IKZE masz w aplikacji.`,go:{a:'pit',y:String(+y-1)},label:'Zestawienie',k:mo==4&&day>=20?'bad':'pit',later:!(mo==4&&day>=20),who:w,quiet:!((mo==3&&day==1)||(mo==4&&(day==1||day==20)))})}
  for(const w of ['Mati','Wercia']){const cl=closeDueP(hraw,tx,today,cfg,w);if(cl)out.push({key:'close:'+cl.ym+':'+w,icon:'🗓️',text:`${w}: zamknięcie miesiąca – ${MN[+cl.ym.slice(5)-1].toLowerCase()}${cl.n?` (zrobione ${cl.n} z 5 kroków)`:''}${cl.pay&&cl.pay>today?`, przed wypłatą ${dmy(cl.pay)}`:''}. Salda z bankiem, co było ponad plan, nadwyżka, plan i cele – ok. 10 minut.`,go:{a:'close'},label:cl.n?'Dokończ':'Zacznij',k:'close',who:w,quiet:today!=cl.start})}
  /* 📋 once a year each of you looks through own and shared subscriptions; a phone notification on the 1st of the month */
  for(const w of ['Mati','Wercia']){const r=subsReviewP(cfg,hraw,w,today);if(r)out.push({key:r.key,icon:'📋',text:`${w}: przegląd subskrypcji raz w roku – ${r.list.length} ${plu(r.list.length,'subskrypcja','subskrypcje','subskrypcji')}, razem ok. ${zl(r.month*12)} rocznie. Czy wszystkich nadal używacie?`,go:{a:'subs'},label:'Przejrzyj',k:'subs',who:w,quiet:day!=1})}
  /* 🛍️ 📟 ⏳ – every day, not only with checks: the automat passes checks on Mondays only and these have their own notification days */
  /* 🛍️ a purchase that can be returned – 2 days before the last day (a notification then and on the day) */
  for(const r of retP(tx,today,hraw?.checkIgnore)){const t=r.t,nm=t.note||subsMap(cfg)[t.sub]?.name||'Zakup',when=r.d>1?`za ${r.d} dni`:r.d==1?'jutro':r.d==0?'dziś':'';
    out.push({key:r.key,icon:'🛍️',text:r.d<0?`„${nm}” (${money(r.left,cm[t.acc])}) – termin zwrotu minął ${dmy(t.ret)}. Oddaliście? Wpisz zwrot, gdy pieniądze wrócą.`:`„${nm}” (${money(r.left,cm[t.acc])}) – zwrot możliwy do ${dmy(t.ret)} (${when}). Zostaje czy oddajecie?`,
      go:{a:'ret',id:t.id},label:'Oddaję – zwrot',k:r.d<=0?'bad':'ret',quiet:r.d!=2&&r.d!=0,who:person(t.who)})}
  /* 📟 time to read a meter – a notification on the reminder day, then quietly till the end of the month */
  for(const x of meterDueP(hraw?.meterM,today,hraw?.checkIgnore)){const l=x.st.last,u=x.m.unit||'';
    out.push({key:x.key,icon:'📟',text:`Czas na odczyt licznika: ${x.m.name}. Spisz stan i wpisz go tutaj${l?` (ostatnio ${String(l.v).replace('.',',')} ${u}, ${dmy(l.d)})`:''}.`,
      go:{a:'meter',id:x.id},label:'Wpisz odczyt',k:'meter',quiet:+today.slice(8)!=Math.min(+x.m.day,28),who:person(x.m.who)})}
  /* ⏳ a free trial ends: 2 days before (a notification then and on the day), until a week after – „Rezygnuję” / „Zostaje” */
  for(const r of trialP(cfg,today,hraw?.checkIgnore)){const f=r.f,when=r.d>1?`za ${r.d} dni`:r.d==1?'jutro':r.d==0?'dziś':'się skończył';
    out.push({key:r.key,icon:'⏳',text:`„${f.name}” – darmowy okres ${r.d<0?'skończył się':'kończy się'} ${r.d<0?dmy(f.trial):when+' ('+dmy(f.trial)+')'}, potem ${money(+f.amount||0,cm[f.acc]||'PLN')} co miesiąc. Zostawiacie?`,
      go:{a:'trialEnd',id:f.id},label:'Rezygnuję',k:'trial',later:r.d>2,quiet:r.d!=2&&r.d!=0,who:person(fixedWho(cfg,f))})}
  /* 💡 a repeating payment / transfer: only to the owner of the account it goes from (a shared account – both) */
  if(checks){for(const r of recurringP(cfg,tx,today,hraw?.checkIgnore))out.push({key:r.key,icon:r.kind=='tr'?'🔁':'📌',text:r.kind=='tr'?`Przelew ${r.name} – ${money(r.amount,cm[r.acc])} co miesiąc od 3 miesięcy. Dodać do stałych przelewów?`:`„${r.name}” – ${money(r.amount,cm[r.acc])} co miesiąc od 3 miesięcy. Dodać do opłat stałych?`,go:{a:'recFix',key:r.key},label:'Dodaj',k:'rec',who:person(ownerOf(accOf(r.acc)))});
    /* 📈 a price rise – a quiet hint under „💡 Podpowiedzi” (k:'up') */
    for(const r of priceUpP(cfg,tx,today,hraw?.checkIgnore)){const nm=r.f.name,when=MNG[+r.ref.date.slice(5,7)-1]+' '+r.ref.date.slice(0,4);
      out.push({key:r.key,icon:'📈',text:`„${nm}” podrożało: ${money(r.ref.amount,r.cur)} → ${money(r.last.amount,r.cur)} (+${money(r.diff,r.cur)}, ok. +${money(r.year,r.cur)} rocznie) – w porównaniu z ${when}.${r.kind=='fix'&&(+r.f.amount||0)<r.last.amount?' W opłacie stałej jest jeszcze stara kwota.':''} Może da się taniej?`,
        go:r.kind=='fix'?{a:'fixEdit',id:r.f.id}:{a:'year'},label:r.kind=='fix'&&(+r.f.amount||0)<r.last.amount?'Zmień kwotę':'Zobacz',k:'up',quiet:true,who:person(r.kind=='fix'?fixedWho(cfg,r.f):r.f.who)})}
    out.push(...checksP(D,today))}
  return out}
