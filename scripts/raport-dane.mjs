// 🔍 Data for Claude's monthly report (PROMPT-raport.md): reads a backup file (.json or .json.gz from the „🔍 Kopia na koniec miesiąca” e-mail)
// and prints the numbers of one closed month as JSON – the same calculations as the app and the summary e-mail (monthStats), plus every
// position over the last 6 months, the plan of the new month, accounts and all entries of the month. Nothing is written anywhere.
// Usage: node scripts/raport-dane.mjs <kopia.json[.gz]> [YYYY-MM]   (default: the month before today)
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {addMonths} from '../js/util.js';
import {actuals,balance,planOf,subsMap,liveOf,outProj,offBud} from '../js/logic.js';
import {monthStats} from './mail-lib.mjs';
import {debtStateP} from '../js/today.js';

const file=process.argv[2];
if(!file){console.error('Użycie: node scripts/raport-dane.mjs <kopia.json[.gz]> [RRRR-MM]');process.exit(1)}
const raw=readFileSync(file),B=JSON.parse((raw[0]==0x1f&&raw[1]==0x8b?gunzipSync(raw):raw).toString('utf8'));
const today=new Date().toISOString().slice(0,10),ym=process.argv[3]||addMonths(today.slice(0,7),-1),nym=addMonths(ym,1);
const cfg=B.cfg,txAll=B.tx||[],tx=liveOf(txAll);
const D={cfg,tx,txAll,plans:B.plans||{},goals:B.goals||{},debts:B.debts||{},hraw:{savTarget:B.savTarget||0}};
const sm=subsMap(cfg),zl=v=>Math.round(v)/100,op=outProj(cfg);
const st=monthStats(D,ym,today);
/* every expense position, month by month (up to 6 months back + this one) – trends and limits */
const months=Array.from({length:7},(_,i)=>addMonths(ym,i-6)).filter(m=>tx.some(t=>t.date.startsWith(m)));
const act=Object.fromEntries(months.map(m=>[m,actuals(cfg,tx,m)])),pl=Object.fromEntries([...months,nym].map(m=>[m,planOf(cfg,D.plans,tx,m)]));
const positions=Object.values(sm).filter(s=>s.cat.type=='exp').map(s=>({cat:s.cat.name,pos:s.name,
  byMonth:Object.fromEntries(months.map(m=>[m,zl(act[m][s.id]||0)])),plan:Object.fromEntries(Object.keys(pl).map(m=>[m,zl(pl[m][s.id]||0)]))}))
  .filter(p=>Object.values(p.byMonth).some(v=>v)||Object.values(p.plan).some(v=>v));
const incPlan=Object.values(sm).filter(s=>s.cat.type=='inc').reduce((a,s)=>a+(pl[nym][s.id]||0),0);
const end=nym+'-01',accounts=cfg.accs.filter(a=>!a.archived).map(a=>({name:a.name,grp:a.grp,owner:a.owner||'',cur:a.cur||'PLN',wrap:a.wrap||'',
  start:zl(balance(cfg,tx,a.id,ym+'-01')),end:zl(balance(cfg,tx,a.id,end))}));
const entries=tx.filter(t=>t.date.startsWith(ym)).sort((a,b)=>a.date.localeCompare(b.date)).map(t=>({d:t.date,type:t.type,amt:zl(t.amount),
  cat:sm[t.sub]?.cat.name||'',pos:sm[t.sub]?.name||'',note:t.note||'',who:t.who||'',acc:cfg.accs.find(a=>a.id==t.acc)?.name||'',
  ...(t.to?{to:cfg.accs.find(a=>a.id==t.to)?.name||''}:{}),...(offBud(t,op)?{offBudget:true}:{}),...(t.once?{once:true}:{}),...(t.fixedId?{fixed:true}:{})}));
const proj=(cfg.projs||[]).map(p=>({name:p.name,inBudget:p.inBudget!==false,kind:p.kind,spentThisMonth:zl(tx.filter(t=>t.proj==p.id&&t.type=='exp'&&t.date.startsWith(ym)).reduce((a,t)=>a+t.amount,0))}));
/* category / position ids (c2, c2s0) → names in every cat / sub map of the summary, so the report reads „Jedzenie” instead of „c2” (przegląd 13.12) */
const catN=Object.fromEntries(cfg.cats.map(c=>[c.id,c.name])),subN=Object.fromEntries(Object.values(sm).map(s=>[s.id,s.cat.name+' / '+s.name]));
const named=(o,N)=>Object.fromEntries(Object.entries(o).map(([id,v])=>[N[id]||id,v]));
/* 📊 „Czego używamy” (in the backup since 27.12.2026): the last 3 months per person, and what nobody opened in that time.
   Names come from the text of js/usage.js – the module itself needs Firebase, so it can't be imported here; cards (k:) carry their own title */
const useNames=Object.fromEntries([...readFileSync(new URL('../js/usage.js',import.meta.url),'utf8').matchAll(/\['([ef]:[\w-]+)','((?:[^'\\]|\\.)+)'\]/g)].map(m=>[m[1],m[2].replace(/\\'/g,"'")]));
const usage=(U=>{const all=Object.keys(U||{}).sort();if(!all.length)return null;
  const ms=[addMonths(ym,-2),addMonths(ym,-1),ym].filter(m=>U[m]),by={},seen=new Set(),ever=new Set();
  for(const m of all)for(const L of Object.values(U[m].c||{}))for(const k of Object.keys(L))ever.add(k);
  for(const m of ms)for(const[who,L]of Object.entries(U[m].c||{}))for(const[k,n]of Object.entries(L)){seen.add(k);const o=by[who]=by[who]||{},N=useNames[k]||k.slice(2);o[N]=(o[N]||0)+n}
  for(const w of Object.keys(by))by[w]=Object.fromEntries(Object.entries(by[w]).sort((a,b)=>b[1]-a[1]));
  const days=all.flatMap(m=>Object.values(U[m].d||{}).flatMap(Object.values)).sort();
  return{firstDay:days[0]||'',months:ms,byPerson:by,
    neverOpened:Object.keys(useNames).filter(k=>!ever.has(k)).map(k=>useNames[k]),notLately:[...ever].filter(k=>!seen.has(k)).map(k=>useNames[k]||k.slice(2))}})(B.usage);
/* 📈 inflation y/y (%), up to 13 months back; GUS gives a month about the 15th of the next one, so the closed month may be missing */
const inflation=Object.fromEntries(Object.entries(B.inflH||{}).filter(([m])=>m<=ym&&m>=addMonths(ym,-12)).sort());
const strip=o=>JSON.parse(JSON.stringify(o,(k,v)=>k=='s'||k=='c'?(v?.name??v):(k=='cat'||k=='sub')&&v&&typeof v=='object'&&!Array.isArray(v)?named(v,k=='cat'?catN:subN):v));
console.log(JSON.stringify({month:ym,newMonth:nym,backupExported:B.exported,entriesTotal:tx.length,firstMonth:months[0],
  summary:strip(st),positions,newMonthPlan:{exp:zl(Object.values(sm).filter(s=>s.cat.type=='exp').reduce((a,s)=>a+(pl[nym][s.id]||0),0)),inc:zl(incPlan)},
  savTarget:zl(B.savTarget||0),fixed:(cfg.fixed||[]).map(f=>({name:f.name,amount:zl(+f.amount||0),kind:f.kind||'exp',until:f.until||''})),
  yearly:(cfg.years||[]).map(y=>({name:y.name,amount:zl(y.amount||0),month:y.month,every:y.every})),
  debts:Object.entries(B.debts||{}).filter(([,d])=>!d.deleted).map(([id,d])=>({name:d.name,dir:d.dir,start:zl(d.start||0),
    left:zl(debtStateP({id,...d},tx,end).left),rate:d.rate||0,until:d.until||''})).filter(d=>d.left>0),
  goals:Object.values(B.goals||{}).filter(g=>!g.deleted).map(g=>({name:g.name,target:zl(g.target||0),saved:zl(g.alloc??g.saved??0)})),
  projects:proj,accounts,appVersion:B.app||'',inflation,usage,entries},null,1));
