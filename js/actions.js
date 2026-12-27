/* Budżet M&W – budget / account actions, look of the phone, fixed costs, goals, reconcile, backup and import, register filters. Part of the former js/app.js (split into modules, same code). */
import {doc,collection,setDoc,updateDoc,deleteField,getDocs,increment} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {catIcon,catsEmpty,mountCats} from './art.js';
import {CELEBRATE} from './guide.js';
import {HUES,OWN_COL,catHue,freeHue,pastel} from './data.js';
import {wrapOf,intOf,intRate,intTax,INT_CAP,INT_TAX} from './inv.js';
import {ULGI,payDateP,saveSplitP} from './today.js';
import {offBud,fixedWho,isPodName,balance,balDrop,cleanCat,fixedDate,liveOf,planRecon,subsMap,fixedTwin,fixedPlanGap,planOf,backupDoc,BACKUP_KEYS,actuals,inPeriod,ownerOf,PAYERS,payAuto,payOf,payOk,payShare,payLabel,personBudP,goalOfTx} from './logic.js';
import {$,MN,addDays,addMonths,clone,esc,f2,isDate,ls,p2,pg,pnum,rid,td,zl,zl0,money,curSym,fxPlus,priv,plu,dmy} from './util.js';
import {S,accWho,catL,celebrate,toast,err,ask,CUR,accCur,isP,am,WRAP_F,setWrap,CUR_OPTS,GRPN,accOpts,subOpts,H,PUSH,DEBTS,HOLD,SLIPS,MC,PLC,GOALS,w,merge,saveCfg,saveAcc,delAccDb,saveSub,saveCat,delCatDb,delSubDb,saveFixed,saveRound,delFixedDb,putTx,putInv,guard,negStop,txOk,infoH} from './core.js';
import {catColor,RCPT,RMETA,phCache,openTx,docsOpen} from './sheet.js';
import {incs,incById,gr,openSlip,saveInc,slipOfTx,slipDrop,slipBack,slipTaken} from './salary.js';
import {saveYear} from './savings.js';
import {debtList,debtState} from './debts.js';
import {accN,render,goTab} from './app.js';
import {editShared,payShared} from './shared.js';
import {use,usageAll,usageBack} from './usage.js';

/* ---------- budget / accounts actions ---------- */
export function setPlan(sid,v){if(guard())return;const ym=S.ym,val=pg(v);
  if(((S.plans[ym]||{})[sid]||0)===val)return;
  /* a month without a plan yet (offline, or two months ahead): start it as a copy of the latest plan – one position alone would stop the copy */
  const src=S.plans[ym]?null:Object.keys(S.plans).filter(k=>k<ym&&Object.values(S.plans[k]).some(v=>v)).sort().pop();if(src)S.autoPlanned[ym]=1;
  merge(doc(PLC(),ym),{...(src?S.plans[src]:{}),[sid]:val})}
/* 📌 „Podnieś plan do opłat stałych”: the typed plan of each such position grows so that the plan (with 📅 yearly expenses) covers its fixed payments */
/* ym – the month to change (the closing of the month passes the new month), else the shown one */
export async function planToFixed(m){if(guard())return;const ym=typeof m=='string'?m:S.ym,tx=liveOf(S.tx),pl=planOf(S.cfg,S.plans,tx,ym),typed=S.plans[ym]||{},d={};
  for(const x of fixedPlanGap(S.cfg,pl))if(!x.sub.hidden&&!x.sub.cat.hidden)d[x.sub.id]=(typed[x.sub.id]||0)+x.fix-x.plan;const n=Object.keys(d).length;if(!n)return;
  if(!await ask({title:'Podnieść plan?',text:Object.entries(d).map(([id,v])=>`${subsMap(S.cfg)[id].name}: ${zl(v)}`).join('\n')+`\n\nZmieniam plan na ${MN[+ym.slice(5)-1].toLowerCase()}. Następny miesiąc skopiuje go sam, jeśli nie ma jeszcze planu.`,ok:'Podnieś'}))return;
  merge(doc(PLC(),ym),d);toast('Plan podniesiony ✓')}
/* 📊 „Popraw plan od następnego miesiąca”: one position of next month's plan; when that month has no plan yet, it starts as a copy
   of the latest plan (otherwise the month would get just this one position – the automatic copy only runs for a month with no plan) */
export function fixPlan(sid,val){if(guard())return;const nm=addMonths(td().slice(0,7),1),src=S.plans[nm]?null:Object.keys(S.plans).filter(k=>k<nm&&Object.values(S.plans[k]).some(v=>v)).sort().pop();
  if(S.plans[nm])merge(doc(PLC(),nm),{[sid]:val});else{S.autoPlanned[nm]=1;merge(doc(PLC(),nm),{...(src?S.plans[src]:{}),[sid]:val})}
  toast(`Plan na ${MN[+nm.slice(5)-1].toLowerCase()}: ${subsMap(S.cfg)[sid]?.name||''} ${zl0(val)}`)}
export async function copyPlan(to){if(guard())return;const ym=typeof to=='string'?to:S.ym,[y,m]=ym.split('-').map(Number);const prev=m==1?(y-1)+'-12':y+'-'+p2(m-1);const src=S.plans[prev];
  if(!src||!Object.values(src).some(v=>v))return toast('Poprzedni miesiąc nie ma planu','bad');
  if(!await ask({title:'Skopiować plan?',text:`Plan z miesiąca ${MN[+prev.slice(5)-1]} zastąpi plan na ${MN[m-1]}.`,ok:'Kopiuj'}))return;
  if(w(setDoc(doc(PLC(),ym),{...src})))toast('Skopiowano plan')}
/* 🗓️ „sprawdzone z bankiem” – the date an account's balance was compared with the bank (zamknięcie miesiąca) */
export function markRecon(ids){if(!ids.length)return;const v=td(),m=Object.fromEntries(ids.map(id=>[id,v]));S.hraw={...S.hraw,reconM:{...(S.hraw?.reconM||{}),...m}};merge(H,{reconM:m})}
/* „Cofnij” of a reconciliation: the accounts get back the dates they had before (none → removed) */
function unmarkRecon(prev){const m={};for(const[id,v]of Object.entries(prev))m[id]=v||deleteField();const R={...(S.hraw?.reconM||{})};for(const[id,v]of Object.entries(prev))if(v)R[id]=v;else delete R[id];S.hraw={...S.hraw,reconM:R};merge(H,{reconM:m})}
/* ⚖️ balances are corrected only all at once (openRecon – 👛 Konta and the closing of the month), never one account by hand */
export async function addAcc(){if(guard())return;const r=await ask({title:'Nowe konto',fields:[{id:'n',label:'Nazwa'},{id:'g',label:'Rodzaj',type:'select',value:S.accTab,options:Object.entries(GRPN)},{id:'w',label:'Czyje',type:'select',value:S.who,options:[['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']]},{id:'c',label:'Waluta',type:'select',value:'PLN',options:CUR_OPTS}],ok:'Dodaj'});
  if(!r||!r.n.trim())return;const a={id:'a'+rid(),name:r.n.trim(),grp:r.g,owner:r.w,open:0,...(r.c!='PLN'?{cur:r.c}:{})};S.cfg.accs.push(a);S.accTab=r.g;render();saveAcc(a)}
export async function editAcc(id){if(guard())return;const a=S.cfg.accs.find(x=>x.id==id);
  const used=liveOf(S.tx).some(t=>t.acc===id||t.to===id);
  const r=await ask({title:'Edytuj konto',fields:[{id:'n',label:'Nazwa',value:a.name},{id:'g',label:'Rodzaj',type:'select',value:a.grp,options:Object.entries(GRPN)},{id:'w',label:'Czyje',type:'select',value:ownerOf(a),options:[['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']]},{id:'c',label:'Waluta',type:'select',value:CUR(a),options:CUR_OPTS},...(a.grp=='inv'?[WRAP_F(a)]:[]),{id:'o',label:`Saldo początkowe – przed pierwszą transakcją (${curSym(CUR(a))})`,type:'decimal',value:f2(a.open)}],alt:used?null:'Usuń konto'});
  if(!r)return;
  if(r=='alt'){if(accRefs(id).length){const mv=await reassignAcc(a,'Przenieś i usuń konto');if(!mv)return;mv()}else if(!await ask({title:'Usunąć konto?',text:a.name,ok:'Usuń',danger:true}))return;
    S.cfg.accs=S.cfg.accs.filter(x=>x.id!=id);render();delAccDb(id);saveOrder();return}
  if(r.c!=CUR(a)&&used&&!await ask({title:'Zmienić walutę konta?',text:`${a.name}: ${CUR(a)} → ${r.c}\nKwoty nie zostaną przeliczone – zmieni się tylko waluta, w której są pokazane wszystkie wpisy tego konta.`,ok:'Zmień walutę'}))return;
  if(r.n.trim())a.name=r.n.trim();a.owner=r.w;a.open=pg(r.o);if(r.c!=CUR(a))a.cur=r.c;if(r.x!=null)setWrap(a,r.x);
  if(r.g!=a.grp){a.grp=r.g;S.accTab=r.g;toEndOfKind(a);toast('Konto przeniesione do: '+ACCTAB[r.g])}else saveAcc(a);render()}
/* 💰 interest of a savings account / subaccount / current account (inv.js intCalc): the rate history keeps old months counted at their old rate */
export async function editInt(id){if(guard())return;const a=S.cfg.accs.find(x=>x.id==id);if(!a)return;const I=a.int||{},today=td(),now=intRate(I,today),f=v=>v?String(v).replace('.',','):'';
  const r=await ask({title:'💰 Oprocentowanie: '+a.name,text:'Aplikacja policzy odsetki dzień po dniu od salda konta i w dniu dopisania przypomni w „Na dziś” z gotową kwotą. Puste oprocentowanie = bez odsetek.',
    fields:[{id:'r',label:'Oprocentowanie (% w skali roku)',type:'decimal',value:f(now),ph:'np. 3,5'},{id:'d',label:'Od kiedy obowiązuje (zmiana stawki)',type:'date',value:Object.keys(I.rates||{}).length?today:(firstUse(a.id)||today)},
      {id:'p',label:'Promocja (% w skali roku, opcjonalnie)',type:'decimal',value:f(I.promo),ph:'np. 7'},{id:'pt',label:'Promocja do (data)',type:'date',value:I.promoTo||''},{id:'pm',label:'Promocja tylko do kwoty (zł, puste = bez limitu)',type:'decimal',value:I.promoMax?f2(I.promoMax):''},
      {id:'c',label:'Bank dopisuje odsetki',type:'select',value:I.cap||'m',options:Object.entries(INT_CAP)},{id:'t',label:'Podatek Belki',type:'select',value:intTax(a),options:Object.entries(INT_TAX)}],ok:'Zapisz'});
  if(!r)return;const rate=pnum(r.r)||0,promo=pnum(r.p)||0,rates={...(I.rates||{})};
  if(rate!==intRate({rates},isDate(r.d)?r.d:today))rates[isDate(r.d)?r.d:today]=rate;
  a.int={rates,promo,promoTo:promo&&isDate(r.pt)?r.pt:'',promoMax:promo?pg(r.pm||'0'):0,cap:r.c,tax:r.t};saveAcc(a);render();
  toast(intOf(a)?'Zapisano oprocentowanie 💰':'Konto bez oprocentowania')}
const firstUse=id=>liveOf(S.tx).filter(t=>t.acc===id||t.to===id).map(t=>t.date).sort()[0]||'';
export async function addSub(ci){if(guard())return;const r=await ask({title:'Nowa pozycja',text:catL(S.cfg.cats[ci]),fields:[{id:'n',label:'Nazwa'}],ok:'Dodaj'});
  if(!r||!r.n.trim())return;const c=S.cfg.cats[ci],s={id:'s'+rid(),name:r.n.trim()};c.subs.push(s);render();saveSub(c,s)}
async function renSub(ci,si){if(guard())return;const s=S.cfg.cats[ci].subs[si];const r=await ask({title:'Zmień nazwę',fields:[{id:'n',label:'Nazwa',value:s.name}]});
  if(!r||!r.n.trim())return;s.name=r.n.trim();render();saveSub(S.cfg.cats[ci],s)}
/* what uses a position: entries, fixed payments, yearly expenses, income sources (income position, deductions), liabilities */
function subUse(sid){const live=liveOf(S.tx).filter(t=>t.sub===sid),fx=(S.cfg.fixed||[]).filter(f=>f.sub===sid),yr=(S.cfg.years||[]).filter(y=>y.sub===sid),
    inc=incs().filter(x=>x.sub===sid||(x.deds||[]).some(d=>d.sub===sid)||Object.values(x.dedSub||{}).includes(sid)),db=debtList().filter(d=>d.sub===sid);
  const plf=(n,a,b,c)=>n+' '+plu(n,a,b,c);
  return{n:live.length+fx.length+yr.length+inc.length+db.length,txt:[live.length?plf(live.length,'wpis','wpisy','wpisów'):'',fx.length?plf(fx.length,'opłata stała','opłaty stałe','opłat stałych'):'',yr.length?plf(yr.length,'wydatek roczny','wydatki roczne','wydatków rocznych'):'',inc.length?plf(inc.length,'źródło dochodu','źródła dochodu','źródeł dochodu'):'',db.length?plf(db.length,'zobowiązanie','zobowiązania','zobowiązań'):''].filter(Boolean).join(', ')}}
/* ⚙️ → Kategorie: tap a position – rename, 🙈 hide, delete (only an unused one), or (rarely) merge into another one */
export function subMenu(ci,si){if(guard())return;const c=S.cfg.cats[ci],s=c.subs[si],u=subUse(s.id),d=$('dlg');
  $('dlgBody').innerHTML=`<h2>${esc(s.name)}</h2><p class="dtext">${esc(catL(c))}${u.n?' · w użyciu: '+esc(u.txt):' · jeszcze nieużywana'}</p>
    <div class="menu"><button class="btn" data-m="ren">✏️ Zmień nazwę</button><button class="btn" data-m="hide">🙈 Ukryj</button>${u.n?'':'<button class="btn" data-m="del" style="color:var(--exp)">🗑️ Usuń</button>'}<button class="btn" data-m="">Anuluj</button>
    ${u.n?'<div class="mini" style="text-align:center">Pozycji z wpisami nie da się usunąć – ukryj ją. Historia zostaje.</div><button class="btn sm" data-m="merge" style="align-self:center;background:none">🔀 Połącz z inną pozycją (rzadko potrzebne)</button>':''}</div>`;
  d.hidden=false;d.onclick=e=>{if(e.target===d){d.hidden=true;return}const b=e.target.closest('[data-m]');if(!b)return;d.hidden=true;const m=b.dataset.m;
    if(m=='ren')renSub(ci,si);else if(m=='hide')hideSub(ci,si,true);else if(m=='del')delSub(ci,si);else if(m=='merge')mergeSub(ci,si)}}
export function hideSub(ci,si,on){const c=S.cfg.cats[ci],s=c.subs[si];if(!s)return;s.hidden=!!on;render();saveSub(c,s);
  toast(on?`🙈 Ukryto: ${s.name} – historia zostaje`:`Przywrócono: ${s.name}`,'',on?{label:'Cofnij',fn:()=>hideSub(ci,c.subs.indexOf(s),false)}:null)}
/* deleting: only a position nothing uses (its empty plans go with it) */
async function delSub(ci,si){if(guard())return;const c=S.cfg.cats[ci],s=c.subs[si];if(subUse(s.id).n)return subMenu(ci,si);
  if(!await ask({title:'Usunąć pozycję?',text:s.name,ok:'Usuń',danger:true}))return;
  for(const[ym,p]of Object.entries(S.plans))if(p[s.id]!=null)w(updateDoc(doc(PLC(),ym),{[s.id]:deleteField()}));
  c.subs.splice(si,1);render();delSubDb(c,s)}
/* merging (rarely needed – e.g. two positions for the same thing): everything moves to the other position, then this one is deleted */
async function mergeSub(ci,si){if(guard())return;const c=S.cfg.cats[ci],s=c.subs[si],u=subUse(s.id);
  const txs=S.tx.filter(t=>t.sub===s.id),plans=Object.entries(S.plans).filter(([,p])=>p[s.id]);
  const opts=S.cfg.cats.filter(k=>k.type==c.type).map(k=>({group:catL(k),items:k.subs.filter(x=>x.id!==s.id).map(x=>[x.id,x.name])})).filter(g=>g.items.length);
  if(!opts.length)return ask({title:'Nie można połączyć',text:'Nie ma innej pozycji tego rodzaju.',ok:'OK',cancel:'Zamknij'});
  const r=await ask({title:'Połącz z inną pozycją',text:`„${s.name}”${u.n?` (${u.txt})`:''} – wszystko przeniosę do wybranej pozycji, a „${s.name}” zniknie. Historia obu pozycji się połączy.\nJeśli chcesz tylko schować pozycję, wybierz „Ukryj”.`,
    fields:[{id:'t',label:'Przenieś do',type:'select',value:'',options:[['','— wybierz —'],...opts]}],ok:'Połącz i usuń',danger:true});
  if(!r)return;if(!r.t)return toast('Wybierz pozycję docelową','bad');
  const tgt=r.t,byM={};
  txs.forEach(t=>{const ym=t.date.slice(0,7);(byM[ym]=byM[ym]||{})[t.id]={sub:tgt}});
  for(const[ym,m]of Object.entries(byM))merge(doc(MC(),ym),{tx:m});
  for(const[ym,p]of plans)w(updateDoc(doc(PLC(),ym),{[tgt]:(p[tgt]||0)+p[s.id],[s.id]:deleteField()}));
  for(const f of (S.cfg.fixed||[]).filter(f=>f.sub===s.id)){f.sub=tgt;saveFixed(f)}
  for(const y of (S.cfg.years||[]).filter(y=>y.sub===s.id)){y.sub=tgt;saveYear(y)}
  for(const x of incs()){let ch=false;if(x.sub===s.id){x.sub=tgt;ch=true}(x.deds||[]).forEach(d=>{if(d.sub===s.id){d.sub=tgt;ch=true}});
    for(const k of Object.keys(x.dedSub||{}))if(x.dedSub[k]===s.id){x.dedSub[k]=tgt;ch=true}if(ch)saveInc(x)}
  for(const d of debtList().filter(d=>d.sub===s.id))merge(doc(DEBTS(),d.id),{sub:tgt});
  /* 👥 „kto płaci” goes along – on for good (the target keeps its own if it has one) and in single months (payM) */
  {const tc=S.cfg.cats.find(k=>k.subs.some(x=>x.id===tgt)),ts=tc?.subs.find(x=>x.id===tgt);if(ts&&s.pay&&!ts.pay){ts.pay=s.pay;saveSub(tc,ts)}
   const pm={};for(const[ym,m]of Object.entries(S.hraw?.payM||{}))if(m&&m[s.id]!=null){pm[ym]={[s.id]:deleteField(),...(m[tgt]==null?{[tgt]:m[s.id]}:{})}}
   if(Object.keys(pm).length){const loc={};for(const[ym,m]of Object.entries(S.hraw.payM)){const x={...m};if(pm[ym]){if(x[tgt]==null)x[tgt]=x[s.id];delete x[s.id]}loc[ym]=x}S.hraw={...S.hraw,payM:loc};merge(H,{payM:pm})}}
  {const cc=S.cfg.cats.find(x=>x.id===c.id)||c;cc.subs=cc.subs.filter(x=>x.id!==s.id)}render();delSubDb(c,s);
  toast('Przeniesiono do: '+(subsMap(S.cfg)[tgt]?.name||''))}
const HUE_N={150:'Miętowy',205:'Błękitny',28:'Brzoskwiniowy',340:'Różowy',265:'Lawendowy',48:'Miodowy',185:'Morski',12:'Łososiowy',295:'Fiołkowy',95:'Pistacjowy',228:'Chabrowy',320:'Malinowy',62:'Cytrynowy',168:'Szałwiowy',245:'Niebieski',0:'Koralowy'};
export async function editCat(ci){if(guard())return;const c=S.cfg.cats[ci],empty=!c.subs.length;
  const r=await ask({title:'Kategoria '+(ci+1),fields:[{id:'n',label:'Nazwa (numer dodaje się sam)',value:cleanCat(c.name)},{id:'i',label:'Ikonka (emoji, np. 🍕 🐱 ✈️)',value:catIcon(c)},{id:'h',label:'Kolor',type:'select',value:String(catHue(c,ci)),options:HUES.map(h=>[String(h),HUE_N[h]])},{id:'v',label:'Widoczność',type:'select',value:c.hidden?'0':'1',options:[['1','Widoczna'],['0','🙈 Ukryta – nie ma jej w Budżecie ani przy wpisywaniu (historia zostaje)']]}],alt:empty?'Usuń kategorię':null});
  if(!r)return;
  if(r=='alt'){if(!await ask({title:'Usunąć kategorię?',text:cleanCat(c.name),ok:'Usuń',danger:true}))return;S.cfg.cats=S.cfg.cats.filter(x=>x.id!==c.id);render();delCatDb(c.id);S.cfg.cats.forEach(saveCat);return}
  if(!r.n.trim())return;c.name=cleanCat(r.n);c.icon=(r.i||'').trim().slice(0,8);c.hue=+r.h;c.hidden=r.v=='0';render();saveCat(c)}
export async function addCat(){if(guard())return;
  const r=await ask({title:'Nowa kategoria',fields:[{id:'n',label:'Nazwa',ph:'np. EDUKACJA'},{id:'t',label:'Rodzaj',type:'select',value:'exp',options:[['exp','Wydatki'],['inc','Przychody']]}],ok:'Dodaj'});
  if(!r||!r.n.trim())return;const c={id:'c'+rid(),name:cleanCat(r.n),type:r.t,hue:freeHue(S.cfg.cats),subs:[]};S.cfg.cats.push(c);render();saveCat(c);toast('Dodano kategorię – dodaj do niej pozycje')}
export const ACCTAB={cur:'Konta bieżące',sub:'Subkonta',sav:'Oszczędności',inv:'Inwestycje'};
/* an account whose kind changed goes to the end of its new kind; every account whose position moved is saved */
function toEndOfKind(a){const A=S.cfg.accs;A.splice(A.indexOf(a),1);
  let k=-1;A.forEach((x,i)=>{if(x.grp==a.grp)k=i});A.splice(k+1,0,a);saveAcc(a);saveOrder(a.id)}
/* the order of accounts / categories is stored as numbers (o); after a move or a deletion every one whose stored number differs from its place
   is saved again – otherwise gaps left by a deleted one could make an account jump to another place after the next reload */
function saveOrder(done){S.cfg.accs.forEach((a,i)=>{if(a.id!==done&&S.hraw?.accsM?.[a.id]?.o!==i)saveAcc(a)})} /* done = już zapisane (bez drugiego zapisu, audyt 2) */
const saveCatOrder=()=>S.cfg.cats.forEach((c,i)=>{if(S.hraw?.catsM?.[c.id]?.o!==i)saveCat(c)});
export function setAccTab(k){S.accTab=k;render()}
/* swap an account with its neighbour of the same kind (archived accounts are skipped) */
export function moveAcc(id,d){if(guard())return;const A=S.cfg.accs,i=A.findIndex(a=>a.id==id);if(i<0)return;
  let j=i+d;while(j>=0&&j<A.length&&(A[j].grp!=A[i].grp||A[j].archived))j+=d;if(j<0||j>=A.length)return;
  [A[i],A[j]]=[A[j],A[i]];render();saveOrder()}
export function moveCat(ci,d){if(guard())return;const j=ci+d;if(j<0||j>=S.cfg.cats.length)return;const a=S.cfg.cats;[a[ci],a[j]]=[a[j],a[ci]];render();saveCat(a[ci]);saveCat(a[j]);saveCatOrder()}
/* 🔗 what still points to an account (besides entries): fixed payments and transfers, income sources, PPK, 🪙 rules, the envelope sub-account, saving up for a payoff,
   instruments – need: 'inv' = only an investment account fits (PPK, instruments) */
function accRefs(id){const R=[],add=(t,need,set)=>R.push({t,need,set});
  for(const f of S.cfg.fixed||[]){const kn=f.kind=='inc'?'przychód stały':f.kind=='tr'?'stały przelew':'opłata stała';
    if(f.goal){for(const p of ['Mati','Wercia'])if(f.accs?.[p]===id)add(`wspólny cel „${f.name}” (${p} wpłaca z tego konta)`,'any',v=>{f.accs={...f.accs,[p]:v};if(p=='Mati')f.acc=v;saveFixed(f)})}
    else if(f.acc===id)add(`${kn} „${f.name}”`,'any',v=>{f.acc=v;saveFixed(f)});
    if(f.kind=='tr'&&f.to===id)add(`stały przelew „${f.name}” (na to konto)`,'any',v=>{f.to=v;saveFixed(f)});
    if(f.ppk&&f.ppk===id)add(`PPK przy „${f.name}”`,'inv',v=>{f.ppk=v;saveFixed(f)})}
  for(const x of incs()){if(x.acc===id)add(`źródło dochodu „${x.name}”`,'any',v=>{x.acc=v;saveInc(x)});if(x.ppk&&x.ppk===id)add(`PPK – źródło „${x.name}”`,'inv',v=>{x.ppk=v;saveInc(x)})}
  for(const r of S.cfg.round||[]){if(r.from===id)add('🪙 reguła drobnych (z tego konta)','any',v=>{r.from=v;saveRound(r)});if(r.to===id)add('🪙 reguła drobnych (na to konto)','any',v=>{r.to=v;saveRound(r)})}
  if(S.hraw?.yearAcc===id)add('📅 subkonto wydatków rocznych','any',v=>{S.hraw={...S.hraw,yearAcc:v};merge(H,{yearAcc:v})});
  for(const d of debtList())if(d.saveAcc===id)add(`💰 odkładanie na spłatę „${d.name}”`,'any',v=>merge(doc(DEBTS(),d.id),{saveAcc:v}));
  for(const[hid,h]of Object.entries(S.hold||{}))if(!h.deleted&&h.acc===id)add(`📈 instrument „${h.name}”`,'inv',v=>merge(doc(HOLD(),hid),{acc:v}));
  return R}
/* an account to be deleted is still used → one window: what uses it and where to move it (an investment account for PPK and instruments).
   Returns a function that moves it (call it only after the deletion is confirmed – „Anuluj” later changes nothing) or false = cancelled */
async function reassignAcc(a,ok){const R=accRefs(a.id);if(!R.length)return()=>{};const inv=R.some(x=>x.need=='inv'),any=R.some(x=>x.need=='any');
  const cand=S.cfg.accs.filter(x=>x.id!=a.id&&!x.archived&&CUR(x)==CUR(a)),own=ownerOf(a);
  const opts=L=>[['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']].map(([o,l])=>({group:l,items:L.filter(x=>ownerOf(x)==o).map(x=>[x.id,x.name+' ('+(GRPN[x.grp]||'').toLowerCase()+')'])})).filter(g=>g.items.length);
  const best=L=>(L.find(x=>ownerOf(x)==own&&x.grp==a.grp)||L.find(x=>ownerOf(x)==own)||L[0])?.id||'';
  const invL=cand.filter(x=>x.grp=='inv');
  if((any&&!cand.length)||(inv&&!invL.length)){await ask({title:'Najpierw dodaj inne konto',text:`„${a.name}” jest jeszcze używane:\n• ${R.map(x=>x.t).join('\n• ')}\n\nNie ma innego konta${inv&&!invL.length?' inwestycyjnego':''} w tej samej walucie, na które można to przenieść.`,ok:'OK',cancel:'Zamknij'});return false}
  const r=await ask({title:'Konto „'+a.name+'” jest używane',text:`Tego konta używa:\n• ${R.map(x=>x.t).join('\n• ')}\n\nWybierz, na które konto to przenieść – potem usunę „${a.name}”. Wpisy w Rejestrze się nie zmieniają.`,
    fields:[...(any?[{id:'a',label:'Przenieś na konto',type:'select',value:best(cand),options:opts(cand)}]:[]),...(inv?[{id:'i',label:'PPK i instrumenty na konto inwestycyjne',type:'select',value:best(invL),options:opts(invL)}]:[])],ok,danger:true});
  if(!r)return false;
  /* a fixed transfer or a 🪙 rule must not end up from and to the same account */
  const to=x=>x.need=='inv'?r.i:r.a,clash=(S.cfg.fixed||[]).some(f=>f.goal&&Object.values(f.accs||{}).some(x=>(x===a.id?r.a:x)===(f.to===a.id?r.a:f.to)))||(S.cfg.fixed||[]).some(f=>f.kind=='tr'&&!f.goal&&(f.acc===a.id?r.a:f.acc)===(f.to===a.id?r.a:f.to))||(S.cfg.round||[]).some(x=>(x.from===a.id?r.a:x.from)===(x.to===a.id?r.a:x.to));
  if(clash){toast('Po przeniesieniu stały przelew albo reguła drobnych szłaby z konta na to samo konto – wybierz inne konto','bad');return false}
  /* 🪙 one drobne rule per source account: moving this account's rule onto an account that has its own would make two */
  if((S.cfg.round||[]).some(x=>x.from===a.id)&&(S.cfg.round||[]).some(y=>y.from===r.a&&y.from!==a.id)){toast(`„${accN(r.a)}” ma już swoją regułę drobnych – usuń jedną z nich w ⚙️ → 🗂️ Kategorie i drobne albo wybierz inne konto`,'bad');return false}
  return()=>{R.forEach(x=>x.set(to(x)));toast(`Przeniesiono na „${accN(r.a||r.i)}” ✓`)}}
/* 🎨 the look of this phone: accent colour (default: Wercia pink, Mati mint) and text size */
const ACCENTS=[['mint','Miętowy','#a7f3d0'],['pink','Różowy','#fbcfe8'],['lav','Lawendowy','#ddd6fe'],['sky','Błękitny','#bae6fd'],['peach','Brzoskwiniowy','#fed7aa'],['lemon','Cytrynowy','#fef08a']];
export const accOf=()=>ls.get('mw_acc')||(S.who=='Wercia'?'pink':'mint');
export function lookApply(){document.body.dataset.acc=accOf();document.body.dataset.size=ls.get('mw_size')||'0';priv.on=ls.get('mw_hide')=='1';document.body.classList.toggle('hidev',priv.on);document.body.classList.toggle('wf',S.who=='Wercia'&&accOf()=='pink')}
export function setHide(on){if(on)use('f:hide');setLook('mw_hide',on?'1':'0');toast(on?'🙈 Kwoty ukryte na tym telefonie':'👀 Kwoty znów widać')}
export function setLook(k,v){ls.set(k,v);lookApply();render()}
export const lookH=()=>`<div class="card"><h3>🎨 Wygląd</h3><div class="accs" role="group" aria-label="Kolor">${ACCENTS.map(([k,n,c])=>`<button class="accdot" style="background:${c}" aria-pressed="${accOf()==k}" aria-label="${n}" title="${n}" onclick="setLook('mw_acc','${k}')"></button>`).join('')}</div>
  <div class="seg seg3" role="group" aria-label="Wielkość tekstu">${[['0','A'],['1','A+'],['2','A++']].map(([k,l])=>`<button aria-pressed="${(ls.get('mw_size')||'0')==k}" onclick="setLook('mw_size','${k}')" style="font-size:${14+(+k)*2}px">${l}</button>`).join('')}</div><div class="mini" style="margin-top:10px"><b style="color:var(--fg)">🙈 Tryb dyskretny</b> – kwoty jako „•••”, gdy pokazujecie komuś telefon albo otwieracie aplikację przy ludziach.</div><div class="seg seg2" role="group" aria-label="Tryb dyskretny">${[[0,'👀 Kwoty widać'],[1,'🙈 Ukryte']].map(([k,l])=>`<button aria-pressed="${priv.on==!!k}" onclick="setHide(${k})">${l}</button>`).join('')}</div><div class="mini">Kolor, wielkość tekstu i tryb dyskretny dotyczą tylko tego telefonu.</div></div>`;
/* 👤 the person is tied to the login (households/main/users/{uid}: who + lock) – no e-mail addresses in the code (the repository is public).
   The first start after the update asks once „Ten login to …?” (the person saved before is the default), then it cannot be switched by accident. */
export function lockWho(v){S.whoLock=true;if(S.who!==v){S.who=v;ls.set('mw_who',v);const pid=ls.get('mw_push');if(pid&&S.pushOk)merge(doc(PUSH(),pid),{who:v})}render()}
export async function askWhoLock(def){const w0=def=='Wercia'?'Wercia':'Mati',w1=w0=='Mati'?'Wercia':'Mati';
  const r=await ask({title:'Kto się tu loguje? 🐾',text:`Bailey i Ivo chcą zapamiętać na stałe, czyj jest ten login (${S.email||'to konto'}). Potem wpisy zawsze podpiszą się właściwą osobą, a przełącznika „kto korzysta” nie da się już przestawić przypadkiem.`,ok:'To ja – '+w0,alt:'Jestem '+(w1=='Wercia'?'Wercią':'Matim'),cancel:'Później'});
  if(!r)return;const v=r=='alt'?w1:w0;if(S.uid)merge(doc(collection(H,'users'),S.uid),{who:v,lock:true});lockWho(v);toast('Zapamiętane: ten login to '+v+' ✓')}
export function setWho(v){if(S.whoLock)return toast('Osoba jest przypisana do loginu – na innym koncie zaloguj się drugim adresem','bad');S.who=v;ls.set('mw_who',v);if(S.uid)merge(doc(collection(H,'users'),S.uid),{email:S.email||'',who:v});const pid=ls.get('mw_push');if(pid&&S.pushOk)merge(doc(PUSH(),pid),{who:v});render()}

/* ---------- fixed costs ---------- */
export const fixedPaid=(fid,ym)=>liveOf(S.tx).find(t=>t.fixedId===fid&&t.date.startsWith(ym));
/* 🔁 bringing back a ticked fixed payment („Przywróć”, „Cofnij”) when the month already has another live entry of it (ticked again meanwhile) would count the money twice */
export function fixedDupStop(t){if(goalOfTx(S.cfg,t))return false; /* 👥 a shared goal has many entries */
  const o=t?.fixedId&&t.date&&fixedPaid(t.fixedId,t.date.slice(0,7));if(!o||o.id===t.id)return false;
  const f=S.cfg.fixed.find(x=>x.id==t.fixedId);toast(`„${f?.name||t.note||'Ta opłata'}” jest już odhaczona w tym miesiącu – przywrócenie policzyłoby ją dwa razy`,'bad');return true}
export async function editFixed(fid,kind,pre){if(guard())return;
  const f0=fid?S.cfg.fixed.find(x=>x.id==fid):null,f=f0||pre||null;kind=f0?(f0.kind||'exp'):(kind||'exp');const inc=kind=='inc';
  if(f0?.goal)return editShared(f0.id);
  if(kind=='tr')return editFixedTr(f0,pre);
  const invAccs=S.cfg.accs.filter(a=>a.grp=='inv'&&!a.archived);
  const fields=[
    {id:'n',label:'Nazwa',value:f?.name||'',ph:inc?'np. Najem mieszkania':'np. Czynsz'},
    {id:'a',label:inc?'Przybliżona kwota (zł)':'Kwota (zł)',type:'decimal',value:f?f2(f.amount):'',ph:'0,00'},
    {id:'d',label:inc?'Zwykle wpływa do dnia (1–31)':'Termin – dzień miesiąca (1–31)',type:'int',value:f?.day||10},
    {id:'s',label:'Pozycja budżetu',type:'select',value:f?.sub||'',options:[['','— wybierz —'],...subOpts(kind)]},
    {id:'c',label:inc?'Wpływa na konto':'Płacone z konta',type:'select',value:f?.acc||S.cfg.accs.find(a=>a.grp=='cur')?.id,options:accOpts()}];
  fields.push({id:'wh',label:'👥 Dotyczy',type:'select',value:f?.who||'',options:[['','Jak konto'],['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']]});
  /* ⏳ a free trial (przegląd 26.12, punkt 5): no payment due until that day, „Na dziś” asks 2 days before whether it stays */
  if(!inc)fields.push({id:'tr',label:'⏳ Za darmo do (okres próbny, opcjonalnie) – zapytam 2 dni wcześniej',type:'date',value:f?.trial||''});
  if(!inc)fields.push({id:'u',label:'📄 Umowa do (opcjonalnie) – przypomnę 2 miesiące wcześniej',type:'date',value:f?.until||''});
  if(!inc)fields.push({id:'rn',label:'📄 Po końcu umowy',type:'select',value:f?.renew||'',
    options:[['','Zapytaj mnie, czy dalej płacimy'],['y','Przedłuża się sama co rok – liczę dalej']]});
  if(!inc&&debtList('owe').length)fields.push({id:'db',label:'🔻 Spłata zobowiązania',type:'select',value:f?.debt||'',options:[['','— nie —'],...debtList('owe').map(d=>[d.id,d.name])]});
  if(inc){fields.push({id:'v',label:'Kwota co miesiąc',type:'select',value:f?.vary?'1':'0',options:[['0','Podpowiadaj ostatnią kwotę'],['1','Zawsze inna – wpisuję od zera']]});
    fields.push({id:'nj',label:'🏠 Najem – przypominać o ryczałcie (8,5%)?',type:'select',value:f?.najem||'',options:[['','Nie'],['m','Tak – co miesiąc (do 20. następnego miesiąca)'],['q','Tak – co kwartał (do 20. po kwartale)']]});
    if(f0?.ppk)fields.push({id:'p',label:'Wpłaty PPK przy tej pensji',type:'select',value:f?.ppk||'',options:[['','Bez PPK'],...invAccs.map(a=>[a.id,a.name])]})}
  const lsrc=inc&&f0?incs().find(x=>x.fixed==f0.id):null;
  const r=await ask({title:f0?(inc?'Edytuj przychód stały':'Edytuj opłatę stałą'):(inc?'Nowy przychód stały':'Nowa opłata stała'),text:inc?(lsrc?`Połączony ze źródłem dochodu „${lsrc.name}” – odhaczenie otwiera pasek (💼 Pensje).`:'Np. najem mieszkania albo świadczenie. Pensje wpisujesz w 💼 Pensje – z paska albo z samej kwoty netto.\nNajem: nie wiecie, czy płacić ryczałt co miesiąc, czy co kwartał? Zostawcie „co miesiąc” – zmienicie później.'):'',fields,ok:f0?'Zapisz':'Dodaj',alt:f0?(inc?'Usuń przychód':'Usuń opłatę'):null,
    link:f0?`📎 Dokumenty${f0.docs?.length?' ('+f0.docs.length+')':''}`:null});
  if(!r)return;if(r=='link')return docsOpen('fix',fid,()=>editFixed(fid));
  if(r=='alt'){if(!await ask({title:inc?'Usunąć przychód stały?':'Usunąć opłatę stałą?',text:f.name+'\nWpisy już zapisane w rejestrze zostaną.',ok:'Usuń',danger:true}))return;S.cfg.fixed=S.cfg.fixed.filter(x=>x.id!=fid);render();delFixedDb(fid);return}
  const amount=pg(r.a),day=Math.round(pnum(r.d));
  if(!r.n.trim())return toast('Podaj nazwę','bad');
  if(amount<=0&&!(inc&&r.v=='1'))return toast('Podaj kwotę większą od zera','bad');
  if(day<1||day>31)return toast('Dzień miesiąca musi być od 1 do 31','bad');
  if(!r.s)return toast('Wybierz pozycję budżetu','bad');
  const body={id:f0?.id||'f'+rid(),name:r.n.trim(),amount,day,sub:r.s,acc:r.c,kind,who:r.wh||''};if(!inc){body.debt=r.db||'';body.until=isDate(r.u)?r.u:'';body.renew=body.until&&r.rn=='y'?'y':'';body.trial=isDate(r.tr)?r.tr:''}
  if(inc){body.vary=r.v=='1';body.ppk=r.p||'';body.najem=r.nj||''}
  let tgt=f0;if(f0)Object.assign(f0,body);else{tgt=body;S.cfg.fixed.push(body)}
  render();saveFixed(tgt)}
/* 📄 the contract of a fixed payment has ended (🔔 Na dziś, przegląd 13.12): still paying – a new end date, renews itself every year or no fixed
   term any more; cancelled – the payment stops counting (removed from 📌 Stałe, entries already booked stay; „Cofnij” brings it back) */
export async function umowaEnd(fid){if(guard())return;const f=(S.cfg.fixed||[]).find(x=>x.id==fid);if(!f)return toast('Tej opłaty już nie ma');
  const r=await ask({title:`📄 ${f.name}`,text:`Umowa skończyła się ${dmy(f.until)}. Co dalej z tą opłatą (${am(f.amount,f.acc)} miesięcznie)?`,fields:[
    {id:'k',label:'Dalej płacimy?',type:'select',value:'ext',options:[['ext','Tak – nowa umowa do dnia (niżej)'],['auto','Tak – przedłuża się sama co rok'],
      ['open','Tak – teraz bez końca umowy'],['end','Nie – umowa rozwiązana, nie liczę już tej opłaty']]},
    {id:'d',label:'Nowa umowa do (przy „nowa umowa”)',type:'date',value:''}],ok:'Zapisz'});
  if(!r)return;
  if(r.k=='end'){if(!await ask({title:'Usunąć opłatę stałą?',text:`${f.name}\nNie będzie liczona w planie, w „Na dziś” ani w mailu. Wpisy już zapisane w rejestrze zostaną.`,ok:'Usuń',danger:true}))return;
    const keep=clone(f);S.cfg.fixed=S.cfg.fixed.filter(x=>x.id!=fid);render();delFixedDb(fid);
    return toast('Usunięto „'+f.name+'”','',{label:'Cofnij',fn:()=>{if(S.cfg.fixed.some(x=>x.id==keep.id))return;S.cfg.fixed.push(keep);render();saveFixed(keep)}})}
  if(r.k=='ext'&&!(isDate(r.d)&&r.d>td()))return toast('Wpisz datę końca nowej umowy (w przyszłości)','bad');
  f.until=r.k=='ext'?r.d:r.k=='auto'?f.until:'';f.renew=r.k=='auto'?'y':'';render();saveFixed(f);
  toast(r.k=='auto'?'Zapisane – umowa przedłuża się sama, przypomnę przed kolejnym końcem':r.k=='ext'?'Zapisane – przypomnę 2 miesiące przed końcem':'Zapisane – opłata liczy się dalej')}
/* ⏳ the free trial of a fixed payment ends (🔔 Na dziś): „Rezygnuję” removes it from 📌 Stałe („Cofnij” brings it back), entries stay */
export async function trialEnd(fid){if(guard())return;const f=(S.cfg.fixed||[]).find(x=>x.id==fid);if(!f)return toast('Tej opłaty już nie ma');
  if(!await ask({title:`⏳ Rezygnujecie z „${f.name}”?`,text:`Usunę opłatę z 📌 Stałe (${am(f.amount,f.acc)} miesięcznie) – nie będzie liczona w planie, w „Na dziś” ani w mailu.\n\nPamiętaj, żeby anulować ją też w serwisie albo w App Store (Ustawienia → Twoje imię → Subskrypcje) – inaczej pobiorą pierwszą opłatę.`,ok:'Rezygnuję',danger:true}))return;
  const keep=clone(f);S.cfg.fixed=S.cfg.fixed.filter(x=>x.id!=fid);render();delFixedDb(fid);
  toast('Usunięto „'+f.name+'”','',{label:'Cofnij',fn:()=>{if(S.cfg.fixed.some(x=>x.id==keep.id))return;S.cfg.fixed.push(keep);render();saveFixed(keep)}})}
/* 🔁 a fixed transfer: to savings, but also to the shared account, the other person's account or a sub-account (only transfers to savings count as „odłożone”) */
export async function editFixedTr(f,pre){const p=f||pre||null,savs=S.cfg.accs.filter(a=>(a.grp=='sav'||a.grp=='inv'||a.grp=='sub')&&!a.archived),svd=debtList('owe').filter(d=>d.saveAcc&&(debtState(d).left>0||d.id==f?.saveFor));
  const r=await ask({title:f?'Stały przelew':'Nowy stały przelew',text:f?'':'Na oszczędności, na konto wspólne, na konto drugiej osoby albo na subkonto. Jako „odłożone” liczą się tylko przelewy na oszczędności i inwestycje.',fields:[{id:'n',label:'Nazwa',value:p?.name||'',ph:'np. Oszczędności co miesiąc albo Na wspólne'},{id:'a',label:'Kwota (zł)',type:'decimal',value:p?.amount?f2(p.amount):''},
    {id:'d',label:'Dzień miesiąca (1–31)',type:'int',value:p?.day||10},{id:'c',label:'Z konta',type:'select',value:p?.acc||S.cfg.accs.find(a=>a.grp=='cur'&&ownerOf(a)==S.who)?.id||'',options:accOpts()},
    {id:'t',label:'Na konto',type:'select',value:p?.to||savs[0]?.id||'',options:accOpts()},
    {id:'wh',label:'👥 Dotyczy',type:'select',value:p?.who||'',options:[['','Jak konto'],['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']]},
    ...(svd.length||f?.saveFor?[{id:'sf',label:'💰 Odkładanie na spłatę pożyczki',type:'select',value:f?.saveFor||'',options:[['','— nie —'],...svd.map(d=>[d.id,`${d.name} (na „${accN(d.saveAcc)}”)`])]}]:[])],ok:f?'Zapisz':'Dodaj',alt:f?'Usuń przelew':null});
  if(!r)return;if(r=='alt'){S.cfg.fixed=S.cfg.fixed.filter(x=>x.id!==f.id);render();delFixedDb(f.id);return}
  const amount=gr(r.a),day=Math.round(pnum(r.d));if(!r.n.trim()||amount<=0)return toast('Podaj nazwę i kwotę','bad');if(day<1||day>31)return toast('Dzień miesiąca musi być od 1 do 31','bad');if(r.c==r.t)return toast('Wybierz dwa różne konta','bad');
  const sd=r.sf&&S.debts[r.sf];if(sd&&sd.saveAcc!=r.t)return toast(`Na „${sd.name}” odkładasz na koncie „${accN(sd.saveAcc)}” – wybierz je w polu „Na konto”`,'bad');
  const body={id:f?.id||'f'+rid(),name:r.n.trim(),amount,day,sub:'',acc:r.c,to:r.t,kind:'tr',saveFor:sd?r.sf:'',who:r.wh||''};let tgt=f;if(f)Object.assign(f,body);else{tgt=body;S.cfg.fixed.push(body)}render();saveFixed(tgt)}
const lastOf=(f,pred)=>liveOf(S.tx).filter(t=>pred(t)&&t.date<S.ym+'-01').sort((a,b)=>b.date.localeCompare(a.date))[0];
export async function toggleFixed(fid){if(guard())return;const f=S.cfg.fixed.find(x=>x.id==fid);if(f?.goal)return payShared(fid);const paid=fixedPaid(fid,S.ym),inc=f.kind=='inc';if(!paid)use('f:fixtick');
  const src=inc&&!paid&&incs().find(x=>x.fixed==fid);if(src)return openSlip(src.id);
  if(paid){const ym=paid.date.slice(0,7),linked=liveOf(S.tx).filter(t=>t.ppkOf===paid.id||t.slipOf===paid.id||t.refundOf===paid.id||t.payOf===paid.id),bak=slipOfTx(paid);
    /* 9c: unticking always asks first – a tap by mistake never deletes an entry (also one typed through ＋ and linked to this payment) */
    const extra=linked.some(t=>t.slipOf)?' razem z potrąceniami i wpłatami PPK z paska':linked.some(t=>t.refundOf)?' razem ze zwrotami':linked.some(t=>t.payOf)?' razem z odsetkami':linked.length?' razem z wpłatami PPK':'';
    if(!await ask({title:`Odznaczyć „${f.name}”?`,text:`Usunąć wpis „${paid.note||f.name}” · ${am(paid.amount,paid.acc)} · ${dmy(paid.date)} z Rejestru${extra}?\n„Nie” – wszystko zostaje tak, jak jest.`,ok:'Tak, usuń',cancel:'Nie',danger:true}))return;
    /* 🚫 unticking a fixed income (or a fixed transfer in) must not leave an account with a minus; „Cofnij” of an unticked payment – the same check */
    if(!await txOk([paid,...linked].map(t=>({...t,deleted:true}))))return;
    if(await putTx(ym,paid.id,{deleted:true,...(bak?{slipBak:bak}:{})})){linked.forEach(t=>putTx(t.date.slice(0,7),t.id,{deleted:true}));slipDrop(bak);
      toast('Odznaczono: '+f.name,'',{label:'Cofnij',fn:async()=>{if(fixedDupStop(paid)||slipTaken(bak,paid.id))return;if(!await txOk([paid,...linked].map(t=>({...t,deleted:false}))))return;putTx(ym,paid.id,{deleted:false});linked.forEach(t=>putTx(t.date.slice(0,7),t.id,{deleted:false}));slipBack(bak)}})}return}
  const due=fixedDate(f,S.ym),date=td().startsWith(S.ym)?td():due;
  if(f.kind=='tr'){const r=await ask({title:'Przelano: '+f.name,fields:[{id:'a',label:`Kwota (${curSym(accCur(f.acc))})`,type:'decimal',value:f2(f.amount)},{id:'d',label:'Data',type:'date',value:date},{id:'c',label:'Z konta',type:'select',value:f.acc,options:accOpts()},{id:'t',label:'Na konto',type:'select',value:f.to,options:accOpts()}],ok:'Odhacz'});
    if(!r)return;const amt=pg(r.a);if(amt<=0)return toast('Podaj kwotę','bad');if(!isDate(r.d)||!r.d.startsWith(S.ym))return toast('Data musi być w miesiącu '+MN[+S.ym.slice(5)-1].toLowerCase(),'bad');if(r.c==r.t)return toast('Wybierz dwa różne konta','bad');
    {const v=balDrop(S.cfg,liveOf(S.tx),[{id:'+fix',type:'tr',date:r.d,amount:amt,acc:r.c,to:r.t}]);if(v)return negStop(v)}
    /* 💱 accounts in different currencies: how much came in on the other side (as in the transaction sheet – amount2, the rate in the note) */
    let a2=null;if(accCur(r.c)!=accCur(r.t)){const q=await ask({title:'💱 Ile wpłynęło?',text:`${am(amt,r.c)} → „${accN(r.t)}” (${accCur(r.t)})`,fields:[{id:'b',label:`Kwota na koncie docelowym (${curSym(accCur(r.t))})`,type:'decimal',value:''}],ok:'Zapisz'});if(!q)return;a2=pg(q.b);if(a2<=0)return toast('Podaj kwotę, która wpłynęła','bad')}
    const sf=f.saveFor&&S.debts[f.saveFor]?.saveAcc==r.t?f.saveFor:'',ta=S.cfg.accs.find(a=>a.id==r.t),sav=ta&&(ta.grp=='sav'||ta.grp=='inv');
    /* 🐷 only a transfer to savings / investments is „odłożone”; to the shared account, the other person's account or a sub-account it is just a transfer */
    S.justChecked=f.id;if(await putTx(S.ym,'t'+rid(),{type:'tr',amount:amt,date:r.d,sub:'',acc:r.c,to:r.t,who:accWho(r.c),note:(sav?'🐷 ':'🔁 ')+f.name+(a2?` · 💱 ${(a2/amt).toFixed(4).replace('.',',')}`:''),fixedId:f.id,...(a2?{amount2:a2}:{}),...(sf?{save:{[sf]:amt}}:{}),deleted:false,ts:Date.now()}))
      toast(sf?`Odłożono na spłatę „${S.debts[sf].name}”: ${am(amt,r.c)} 💰`:sav?`Odłożono: ${am(amt,r.c)} 🐷`:`Przelano ${am(amt,r.c)} na „${accN(r.t)}” ✓`);return}
  if(!inc){
    /* 📌 already typed through ＋ this month (the same position and a similar amount, or its name in the note) → link that entry, no second expense */
    const tw=fixedTwin(S.cfg,liveOf(S.tx),f,S.ym);
    if(tw){const who=tw.by||tw.who,r=await ask({title:'Ten rachunek już jest wpisany?',text:`W Rejestrze jest ${tw.note?'„'+tw.note+'” ':''}${am(tw.amount,tw.acc)} z ${tw.date.split('-').reverse().join('.')}${who?` (${who=='Wercia'?'dodała':'dodał'} ${who})`:''}. Jeśli to ten sam rachunek, połączę go z „${f.name}” – bez drugiego wydatku.`,ok:'Połącz z tym wpisem',cancel:'Anuluj',alt:'To inny – dodaj nowy wpis'});
      if(!r)return;if(r!=='alt'){S.justChecked=f.id;if(await putTx(tw.date.slice(0,7),tw.id,{fixedId:f.id,...(f.debt&&!tw.debt?{debt:f.debt}:{})}))toast('Połączono: '+f.name+' ✓');return}}
    const r=await ask({title:'Zapłacono: '+f.name,text:'Kwotę możesz zmienić, jeśli w tym miesiącu rachunek był inny.',fields:[
      {id:'a',label:`Kwota (${curSym(accCur(f.acc))})`,type:'decimal',value:f2(f.amount)},
      {id:'d',label:'Data zapłaty',type:'date',value:date},
      {id:'c',label:'Z konta',type:'select',value:f.acc,options:accOpts()}],ok:'Odhacz'});
    if(!r)return;const amt=pg(r.a);
    if(amt<=0)return toast('Podaj kwotę większą od zera','bad');
    if(!isDate(r.d)||!r.d.startsWith(S.ym))return toast('Data musi być w miesiącu '+MN[+S.ym.slice(5)-1].toLowerCase(),'bad');
    {const v=balDrop(S.cfg,liveOf(S.tx),[{id:'+fix',type:'exp',date:r.d,amount:amt,acc:r.c}]);if(v)return negStop(v)}
    S.justChecked=f.id;
    if(await putTx(S.ym,'t'+rid(),{type:'exp',amount:amt,date:r.d,sub:f.sub,acc:r.c,to:'',who:accWho(r.c),note:f.name,fixedId:f.id,...(f.debt?{debt:f.debt}:{}),deleted:false,ts:Date.now()})){
      const exps=S.cfg.fixed.filter(x=>(x.kind||'exp')=='exp'),all=exps.every(x=>x.id==f.id||fixedPaid(x.id,S.ym));
      if(all&&exps.length>1)celebrate(CELEBRATE.allPaid(S.who));else toast('Zapłacono: '+f.name+' ✓')}
    return}
  {const fw=fixedWho(S.cfg,f),sl=liveOf(S.tx).find(t=>t.type=='inc'&&t.slip&&t.sub==f.sub&&t.date.startsWith(S.ym)&&(fw=='Wspólne'||(incById(t.slip)?.who||fw)==fw)); // the other person's payslip on the same position is not this pay
   if(sl&&!await ask({title:'Ta pensja już jest w tym miesiącu?',text:`Jest już wpływ z paska „${sl.note}” ${zl(sl.amount)}.\nJeśli to ta sama wypłata, nie odhaczaj jej drugi raz – policzyłaby się podwójnie. Najlepiej połącz ten przychód stały ze źródłem dochodu (💼 Pensje).`,ok:'Odhacz mimo to',cancel:'Nie odhaczaj'}))return}
  // income: suggest last month's actual amount; PPK contributions from the payslip
  const last=lastOf(f,t=>t.fixedId===f.id),lastOwn=f.ppk?lastOf(f,t=>t.ppk=='own'&&t.acc===f.ppk&&t.fixedRef===f.id):null,lastEmp=f.ppk?lastOf(f,t=>t.ppk=='emp'&&t.acc===f.ppk&&t.fixedRef===f.id):null;
  const sug=f.vary?'':f2(last?last.amount:f.amount);
  const fields=[{id:'a',label:`Kwota, która wpłynęła (${curSym(accCur(f.acc))})`,type:'decimal',value:sug,ph:'z aplikacji banku'},
    {id:'d',label:'Data wpływu',type:'date',value:date},
    {id:'c',label:'Na konto',type:'select',value:f.acc,options:accOpts()}];
  if(f.ppk){fields.push({id:'o',label:'PPK – moja wpłata (zł, z paska wypłaty)',type:'decimal',value:lastOwn?f2(lastOwn.amount):'',ph:'np. 180'});
    fields.push({id:'e',label:'PPK – wpłata pracodawcy (zł)',type:'decimal',value:lastEmp?f2(lastEmp.amount):'',ph:'np. 135'})}
  const r=await ask({title:'Wpłynęło: '+f.name,text:(last?`W poprzednim wpływie: ${am(last.amount,last.acc)}. `:'')+'Wpisz dokładną kwotę z banku.'+(f.ppk?'\nWpłaty PPK nie liczą się do budżetu – trafiają na konto „'+accN(f.ppk)+'”.':''),fields,ok:'Odhacz'});
  if(!r)return;const amt=pg(r.a);
  if(amt<=0)return toast('Podaj kwotę, która wpłynęła','bad');
  if(!isDate(r.d)||!r.d.startsWith(S.ym))return toast('Data musi być w miesiącu '+MN[+S.ym.slice(5)-1].toLowerCase(),'bad');
  S.justChecked=f.id;const iid='t'+rid();
  if(await putTx(S.ym,iid,{type:'inc',amount:amt,date:r.d,sub:f.sub,acc:r.c,to:'',who:accWho(r.c),note:f.name,fixedId:f.id,deleted:false,ts:Date.now()})){
    if(f.ppk){const own=pg(r.o),emp=pg(r.e),base={date:r.d,sub:'',acc:f.ppk,to:'',who:S.who,deleted:false,ts:Date.now(),ppkOf:iid,fixedRef:f.id};
      if(own>0)putTx(S.ym,'t'+rid(),{...base,type:'inc',amount:own,note:'PPK – moja wpłata',ppk:'own'});
      if(emp>0)putTx(S.ym,'t'+rid(),{...base,type:'inc',amount:emp,note:'PPK – wpłata pracodawcy',ppk:'emp'})}
    toast(`Wpłynęło: ${f.name} ${zl(amt)} ✓`)}}

export function goFixed(){S.ym=td().slice(0,7);S.tab='fix';S.fixSub='fix';S.slip=null;window.scrollTo(0,0);render()}

/* ---------- investment accounts ---------- */
/* contributed = opening balance + money moved in − money moved out; value change = sum of value updates (adj) */
export function invAccStats(cfg,tx,id,before){const a=cfg.accs.find(x=>x.id==id);let paid=a?.open||0,chg=0,last=null,own=0,emp=0;
  for(const t of tx){if(t.date>=before)continue;
    if(t.acc===id){if(t.type=='adj'){chg+=t.amount;if(!last||t.date>last)last=t.date}else if(t.type=='inc'||t.type=='invs'){paid+=t.amount;if(t.ppk=='own')own+=t.amount;if(t.ppk=='emp')emp+=t.amount}else paid-=t.amount}
    if(t.type=='tr'&&t.to===id)paid+=t.amount2??t.amount}
  const value=paid+chg;return{paid,chg,value,pct:paid>0?chg/paid*100:null,last,own,emp}}

/* ---------- savings goals as envelopes: money in savings + investment accounts is assigned to goals ---------- */
export const goalAlloc=g=>g.alloc??g.saved??0;
export const goalOwner=g=>g.owner||'Wspólne';
/* 🛟 the safety cushion account („Poduszka…”) is not for goals – the same złoty cannot be the cushion and a holiday */
export const isPod=a=>isPodName(a?.name); // 🛟 the „Poduszka…” account by name (logic.js, the same as the cushion)
export const poolNow=(cfg,tx,owner)=>cfg.accs.filter(a=>(a.grp=='sav'||a.grp=='inv')&&!wrapOf(a)&&!isPod(a)&&isP(a)&&(!owner||ownerOf(a)==owner)).reduce((s,a)=>s+balance(cfg,tx,a.id,addDays(td(),1)),0);
export function goalProgress(g,cfg,tx,today){const saved=goalAlloc(g);
  const pct=g.target?Math.max(0,saved/g.target*100):0,left=Math.max(0,g.target-saved);
  let months=null,perMonth=null;
  if(g.deadline&&left>0){const[y,m]=g.deadline.split('-').map(Number),[cy,cm]=today.split('-').map(Number);months=Math.max(1,(y-cy)*12+(m-cm)+1);perMonth=Math.ceil(left/months)}
  return{saved,pct,left,months,perMonth,done:saved>=g.target&&g.target>0}}
/* 💰 Z2: a goal kept on its own account (goal.acc) takes money from that account's free part; it counts against the shared pool only when
   that account is in the pool (savings / investments without IKE/IKZE, not the cushion) */
export const inPool=(cfg,g)=>{if(!g.acc)return true;const a=cfg.accs.find(x=>x.id==g.acc);return!!a&&(a.grp=='sav'||a.grp=='inv')&&!wrapOf(a)&&!isPod(a)&&isP(a)};
export const unallocated=owner=>poolNow(S.cfg,liveOf(S.tx),owner)-Object.values(S.goals).filter(g=>goalOwner(g)==owner&&inPool(S.cfg,g)).reduce((a,g)=>a+goalAlloc(g),0);
/* add x (may be negative) to a goal's envelope – increment when both fields are there, so two phones at once both count */
export function goalAdd(gid,x){const g=S.goals[gid];if(!g||!x)return;const have=goalAlloc(g),inc=Number.isFinite(g.alloc)&&Number.isFinite(g.saved)&&g.alloc===have&&g.saved===have;
  merge(doc(GOALS(),gid),inc?{alloc:increment(x),saved:increment(x)}:{alloc:have+x,saved:have+x})}
export async function editGoal(gid,owner,acc0){if(guard())return;const g=gid?S.goals[gid]:null;owner=g?goalOwner(g):(owner||'Wspólne');
  const accO=[['','— wspólna pula oszczędności (jak dotąd) —'],...S.cfg.accs.filter(a=>!a.archived&&isP(a)&&!wrapOf(a)).map(a=>[a.id,a.name])];
  const r=await ask({title:g?'Edytuj cel':'Nowy cel (koperta)',text:g?'':`Cel to „koperta”: przydzielacie do niej część oszczędności (${owner=='Wspólne'?'wspólnych':owner=='Mati'?'Matiego':'Werci'}).\nCo roku to samo (OC, prezenty)? Lepsze będzie 📌 Stałe → 📅 Roczne i terminy.`,fields:[
    {id:'n',label:'Na co oszczędzacie?',value:g?.name||'',ph:'np. Wakacje 2027'},
    {id:'t',label:'Ile potrzebujecie (zł)',type:'decimal',value:g?f2(g.target):'',ph:'np. 6000'},
    {id:'d',label:'Do kiedy (miesiąc, opcjonalnie)',type:'month',value:g?.deadline||''},
    {id:'o',label:'Czyj cel',type:'select',value:owner,options:[['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']]},
    {id:'a',label:'Zbieracie na koncie (koperta na tym koncie)',type:'select',value:g?.acc||acc0||'',options:accO}],
    ok:g?'Zapisz':'Dodaj cel',alt:g?'Usuń cel':null});
  if(!r)return;
  if(r=='alt'){if(!await ask({title:'Usunąć cel?',text:`${g.name}\nPrzydzielone ${zl(goalAlloc(g))} wróci do puli „do przydzielenia”.`,ok:'Usuń',danger:true}))return;merge(doc(GOALS(),gid),{deleted:true,dAt:Date.now(),dby:S.who});toast('Usunięto cel – wróci z 🗑️ „Ostatnio usunięte”','',{label:'Cofnij',fn:()=>merge(doc(GOALS(),gid),{deleted:false})});return} // 🗑️ soft: the goal can come back
  const target=pg(r.t);if(!r.n.trim())return toast('Podaj nazwę celu','bad');if(target<=0)return toast('Podaj kwotę celu','bad');
  const body={name:r.n.trim(),target,deadline:/^\d{4}-\d{2}$/.test(r.d)?r.d:'',owner:r.o,acc:r.a||''};
  const id=gid||'g'+rid();if(!g){body.alloc=0;body.ts=Date.now()}
  merge(doc(GOALS(),id),body);toast(g?'Zapisano cel':'Dodano cel: '+body.name)}
/* 🗑️ goal deleted in the last 60 days → „Przywróć” in ⚙️ Ostatnio usunięte */
export function restoreGoal(gid){if(guard())return;merge(doc(GOALS(),gid),{deleted:false});toast('Przywrócono cel 🎯')}
export async function allocGoal(gid,dir){if(guard())return;use('f:goal');const g=S.goals[gid],have=goalAlloc(g),own=goalOwner(g);
  const ga=g.acc&&S.cfg.accs.find(a=>a.id==g.acc),free=ga?saveSplitP(S.cfg,liveOf(S.tx),S.debts,ga.id,td(),S.goals).free:unallocated(own);
  if(dir>0&&free<=0)return ask({title:'Brak wolnych pieniędzy',text:ga?`Na koncie „${ga.name}” nie ma wolnych pieniędzy – wszystko jest już w kopertach. Wpłaćcie coś na to konto albo przesuńcie z innej koperty (stuknij konto w 👛 Konta).`:`Wszystkie ${own=='Wspólne'?'wspólne oszczędności':'oszczędności ('+own+')'} są już przydzielone do celów. Wpłaćcie coś na takie konto albo zabierzcie z innego celu.`,ok:'OK',cancel:'Zamknij'});
  const sug=dir>0?Math.max(0,Math.min(free,g.target-have)):have;
  const r=await ask({title:(dir>0?'Przydziel do: ':'Zabierz z: ')+g.name,text:dir>0?`Do przydzielenia: ${zl(free)}`:`W kopercie: ${zl(have)}`,fields:[{id:'v',label:'Kwota (zł)',type:'decimal',value:sug?f2(sug):''}],ok:dir>0?'Przydziel':'Zabierz'});
  if(!r)return;const v=pg(r.v);if(v<=0)return;
  if(dir>0&&v>free)return toast('Możesz przydzielić najwyżej '+zl(free),'bad');
  if(dir<0&&v>have)return toast('W kopercie jest tylko '+zl(have),'bad');
  /* 📱📱 both fields already there → increment, so two phones moving money into the same goal at once both count */
  const nv=have+dir*v,inc=Number.isFinite(g.alloc)&&Number.isFinite(g.saved)&&g.alloc===have&&g.saved===have,by=x=>inc?{alloc:increment(x),saved:increment(x)}:{alloc:have+x,saved:have+x};merge(doc(GOALS(),gid),inc?by(dir*v):{alloc:nv,saved:nv});
  if(dir>0&&nv>=g.target&&have<g.target){setTimeout(()=>celebrate(CELEBRATE.goal(S.who,g.name)),150);return}
  toast(`${dir>0?'Przydzielono':'Zabrano'} ${zl(v)}`,'',{label:'Cofnij',fn:()=>merge(doc(GOALS(),gid),inc?by(-dir*v):{alloc:have,saved:have})})}
export async function setSavTarget(){if(guard())return;const r=await ask({title:'Ile chcecie odkładać co miesiąc?',text:'Liczą się wpłaty na konta oszczędnościowe i inwestycyjne (także PPK) minus wypłaty z nich. Zmiana kursów inwestycji się nie liczy. Wpisz 0, żeby wyłączyć.',fields:[{id:'v',label:'Kwota miesięcznie (zł)',type:'decimal',value:S.savTarget?f2(S.savTarget):'',ph:'np. 2000'}]});
  if(!r)return;merge(H,{savTarget:Math.max(0,pg(r.v))});toast('Zapisano cel miesięczny')}
export function setSub(k){S.sub=k;S.advG=null;render()}
/* bulk reconcile screen in the Accounts tab */
/* investments are not here – their value is updated in 📈 „Aktualizuj wartości” (and by the automat) */
export const recAccs=()=>{const o={cur:0,sub:1,sav:2},cur=(S.recScope||'cur')=='cur';return S.cfg.accs.filter(a=>!a.archived&&(cur?a.grp=='cur'||a.grp=='sub':a.grp=='sav')).slice().sort((a,b)=>o[a.grp]-o[b.grp])};
export function setRecScope(k){recAccs().forEach(a=>{const el=$('rv_'+a.id);if(el)S.recVals[a.id]=el.value});S.recScope=k;render()}
export function openRecon(scope){if(guard())return;S.recon=true;S.recVals={};S.recScope=scope||'cur';window.scrollTo(0,0);render()}
/* opened from the closing of the month (S.recBack = its month) → back there */
const recDone=()=>{S.recon=false;if(S.recBack){S.tab='dash';S.close=S.recBack;S.recBack=null;window.scrollTo(0,0)}};
export function closeRecon(){recDone();render()}
function recRead(all){const tx=liveOf(S.tx),tom=addDays(td(),1),list=all?S.cfg.accs.filter(a=>!a.archived&&a.grp!='inv'):recAccs();
  return list.map(a=>{const el=$('rv_'+a.id),app=balance(S.cfg,tx,a.id,tom),raw=(el?el.value:(S.recVals[a.id]||'')).trim();return{a,app,filled:raw!=='',real:raw===''?app:pg(raw)}})}
export function recSum(){recAccs().forEach(a=>{const el=$('rv_'+a.id);if(el)S.recVals[a.id]=el.value});const r=recRead(),rp=r.filter(x=>isP(x.a)),app=rp.reduce((s,x)=>s+x.app,0),real=rp.reduce((s,x)=>s+x.real,0),n=r.filter(x=>x.filled).length,d=real-app;
  $('recApp').textContent=zl(app);$('recReal').textContent=zl(real);$('recN').textContent=n?`uzupełniono ${n} z ${r.length}`:'nic jeszcze nie wpisano';
  const el=$('recDiff');el.textContent=(d>0?'+':'')+zl(d);el.className='num '+(d>0?'t-inc':d<0?'t-exp':'');
  r.forEach(x=>{const c=$('rd_'+x.a.id);if(c){const dd=x.real-x.app;c.textContent=x.filled&&dd?(dd>0?'+':'')+money(dd,CUR(x.a)):'';c.className='rdiff '+(dd>0?'t-inc':'t-exp')}})}
export async function applyRecon(){recAccs().forEach(a=>{const el=$('rv_'+a.id);if(el)S.recVals[a.id]=el.value});const all=recRead(true).filter(x=>x.filled),r=all.filter(x=>x.real!==x.app),chk=all.filter(x=>x.a.grp!='inv').map(x=>x.a.id);
  /* „sprawdzone z bankiem” only once the changes are saved – „Anuluj” leaves the accounts unchecked (the closing step „bank” too) */
  if(!r.length){markRecon(chk);if(S.recBack){recDone();render()}return toast('Wszystko się zgadza – nic do zmiany')}
  const ops=planRecon(r.map(x=>({id:x.a.id,d:x.real-x.app,inv:x.a.grp=='inv',cur:CUR(x.a)})));
  const lines=ops.map(o=>o.kind=='tr'?`⇄ ${accN(o.from)} → ${accN(o.to)}: ${am(o.amount,o.from)}`:o.kind=='val'?`📈 ${accN(o.acc)}: zmiana wartości ${o.amount>0?'+':''}${am(o.amount,o.acc)}`:`⚖️ ${accN(o.acc)}: wyrównanie ${o.amount>0?'+':''}${am(o.amount,o.acc)}`).join('\n');
  const tr=ops.filter(o=>o.kind=='tr').length,adj=ops.filter(o=>o.kind=='adj').length;
  if(!await ask({title:'Zapisać te zmiany?',text:lines+`\n\n${tr?'Przelewy (⇄) przenoszą pieniądze między kontami i nie wpływają na budżet. ':''}${adj?'Wyrównania (⚖️) to różnica, której nie da się wyjaśnić przelewem – też nie liczą się do wydatków. ':''}`,ok:'Zapisz'}))return;
  const prevRec=Object.fromEntries(chk.map(id=>[id,S.hraw?.reconM?.[id]||null]));markRecon(chk);
  const ym=td().slice(0,7),date=td(),ids=[];
  for(const o of ops){const id='t'+rid();ids.push(id);
    const base={date,sub:'',who:S.who,deleted:false,ts:Date.now()};
    putTx(ym,id,o.kind=='tr'?{...base,type:'tr',amount:o.amount,acc:o.from,to:o.to,note:'Wyrównanie sald – przeniesienie'}:{...base,type:'adj',amount:o.amount,acc:o.acc,to:'',note:o.kind=='val'?'Zmiana wartości':'Wyrównanie salda',...(o.kind=='val'?{val:true}:{})})}
  recDone();render();
  toast(`Zapisano ${ops.length} ${ops.length==1?'zmianę':ops.length<5?'zmiany':'zmian'}`,'',{label:'Cofnij',fn:()=>{ids.forEach(id=>putTx(ym,id,{deleted:true}));unmarkRecon(prevRec)}})}
/* savings / investment accounts managed from the Savings tab */
export async function addSavAcc(owner){if(guard())return;
  const r=await ask({title:'Nowe konto – '+owner,fields:[{id:'n',label:'Nazwa',ph:owner=='Wspólne'?'np. Fundusz wakacyjny':'np. Konto oszczędnościowe '+owner}, {id:'g',label:'Rodzaj',type:'select',value:'sav',options:[['sav','Oszczędności (stała kwota)'],['inv','Inwestycje / IKE / IKZE (zmienna wartość)']]},{id:'c',label:'Waluta',type:'select',value:'PLN',options:CUR_OPTS}],ok:'Dodaj konto'});
  if(!r||!r.n.trim())return;const a={id:'a'+rid(),name:r.n.trim(),grp:r.g,owner,open:0,...(r.c!='PLN'?{cur:r.c}:{})};S.cfg.accs.push(a);render();saveAcc(a);toast('Dodano konto: '+a.name)}
export async function editSavAcc(id){if(guard())return;const a=S.cfg.accs.find(x=>x.id==id);
  const r=await ask({title:'Konto: '+a.name,...(a.grp=='sav'&&wrapOf(a)?{text:'💡 To konto wygląda na IKE/IKZE/OKI. Żeby kupować na nim ETF-y i obligacje, a automat sam je wyceniał, wybierz rodzaj „Inwestycje / IKE / IKZE”.'}:{}),fields:[{id:'n',label:'Nazwa',value:a.name},{id:'g',label:'Rodzaj',type:'select',value:a.grp,options:[['sav','Oszczędności (stała kwota)'],['inv','Inwestycje / IKE / IKZE (zmienna wartość)']]},{id:'w',label:'Czyje',type:'select',value:ownerOf(a),options:[['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']]},{id:'c',label:'Waluta',type:'select',value:CUR(a),options:CUR_OPTS},...(a.grp=='inv'?[WRAP_F(a)]:[])],alt:'Usuń konto'});
  if(!r)return;if(r=='alt')return removeSavAcc(id);
  if(r.c!=CUR(a)&&liveOf(S.tx).some(t=>t.acc===id||t.to===id)&&!await ask({title:'Zmienić walutę konta?',text:`${a.name}: ${CUR(a)} → ${r.c}\nKwoty nie zostaną przeliczone – zmieni się tylko waluta, w której są pokazane.`,ok:'Zmień walutę'}))return;
  if(r.n.trim())a.name=r.n.trim();a.grp=r.g;a.owner=r.w;if(r.c!=CUR(a))a.cur=r.c;if(r.x!=null)setWrap(a,r.x);render();saveAcc(a)}
async function removeSavAcc(id){const mv=await reassignAcc(S.cfg.accs.find(x=>x.id==id),'Przenieś');if(!mv)return;const a=S.cfg.accs.find(x=>x.id==id),tx=liveOf(S.tx),tom=addDays(td(),1),bal=balance(S.cfg,tx,id,tom),own=ownerOf(a);
  const others=S.cfg.accs.filter(x=>x.id!=id&&!x.archived&&(x.grp=='sav'||x.grp=='inv')&&CUR(x)==CUR(a));
  const pref=others.find(x=>ownerOf(x)==own&&x.grp=='sav'&&/oszcz/i.test(x.name))||others.find(x=>ownerOf(x)==own&&x.grp=='sav')||others.find(x=>ownerOf(x)==own)||others.find(x=>x.grp=='sav');
  let target=null;
  if(bal!==0){if(!pref)return ask({title:'Nie można usunąć',text:'Na tym koncie są pieniądze, a nie ma innego konta oszczędnościowego, na które można je przenieść.',ok:'OK',cancel:'Zamknij'});
    const r=await ask({title:'Usunąć konto „'+a.name+'”?',text:`Na koncie jest ${money(bal,CUR(a))}. Przeniosę tę kwotę na wybrane konto. Historia wpłat zostanie zachowana.`,fields:[{id:'t',label:'Przenieś pieniądze na',type:'select',value:pref.id,options:[...['Mati','Wercia','Wspólne'].map(o=>({group:o,items:others.filter(x=>ownerOf(x)==o).map(x=>[x.id,x.name])})).filter(g=>g.items.length)]}],ok:'Przenieś i usuń',danger:true});
    if(!r)return;target=r.t}
  else if(!await ask({title:'Usunąć konto „'+a.name+'”?',text:'Konto jest puste. Historia zostanie zachowana.',ok:'Usuń',danger:true}))return;
  mv();const ym=td().slice(0,7);
  if(target)putTx(ym,'t'+rid(),bal>0?{type:'tr',amount:bal,date:td(),sub:'',acc:id,to:target,who:S.who,note:'Zamknięcie konta '+a.name,deleted:false,ts:Date.now()}:{type:'tr',amount:-bal,date:td(),sub:'',acc:target,to:id,who:S.who,note:'Zamknięcie konta '+a.name,deleted:false,ts:Date.now()});
  const used=S.tx.some(t=>t.acc===id||t.to===id)||a.open;
  if(used){a.archived=true;saveAcc(a)}else{S.cfg.accs=S.cfg.accs.filter(x=>x.id!=id);delAccDb(id);saveOrder()}
  render();toast(target?`Usunięto konto. ${money(Math.abs(bal),CUR(a))} → ${accN(target)}`:'Usunięto konto')}

/* ---------- backup ---------- */
export async function exportJson(withPhotos){if(!S.cfg)return;use('f:backup');let receipts;
  if(withPhotos===true){toast('Zbieram zdjęcia…');try{receipts={};(await getDocs(RCPT())).docs.forEach(d=>receipts[d.id]=d.data())}catch(e){err(e);return toast('Nie udało się pobrać zdjęć – spróbuj przy dobrym internecie','bad')}}
  const usage=await usageAll();
  const data=JSON.stringify(backupDoc(S,new Date(),{...(usage?{usage}:{}),...(receipts?{receipts}:{})}),null,receipts?0:1);
  const name=(receipts?'budzet-kopia-ze-zdjeciami-':'budzet-kopia-')+td()+'.json',blob=new Blob([data],{type:'application/json'});
  const file=typeof File=='function'?new File([blob],name,{type:'application/json'}):null;
  const mobile=matchMedia('(pointer:coarse)').matches;
  if(mobile&&file&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:'Kopia budżetu'});markBackup();toast('Kopia zapisana ✓')}
    catch(e){if(e?.name!='AbortError'){err(e);downloadBlob(blob,name);markBackup()}}
    return}
  downloadBlob(blob,name);markBackup();toast('Pobrano kopię ✓')}
export function downloadBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
export const META=()=>doc(H,'meta','backup');
function markBackup(){w(setDoc(META(),{at:Date.now(),who:S.who}))}
async function writeTxs(list){const by={};list.forEach(([id,t])=>{const ym=t.date.slice(0,7);(by[ym]=by[ym]||{})[id]=t});
  for(const ym of Object.keys(by).sort())merge(doc(MC(),ym),{tx:by[ym]});return true}
async function writePlans(map){for(const[ym,d]of Object.entries(map)){if(Object.keys(d).length)merge(doc(PLC(),ym),d)}return true}
/* fuzzy name matching for transaction-list imports: words without brackets/punctuation */
const toks=n=>new Set(String(n||'').toLowerCase().replace(/\(.*?\)/g,' ').replace(/^\s*\d+\s*[.)]\s*/,'').split(/[^0-9a-ząćęłńóśźż+-]+/i).filter(w=>w.length>=3&&!['oraz','dla','the'].includes(w)));
const simTok=(a,b)=>{const A=toks(a),B=toks(b);if(!A.size||!B.size)return 0;let k=0;A.forEach(w=>{if(B.has(w))k++});return k/Math.min(A.size,B.size)};
function matchSub(cfg,catName,subName,type){const want=type=='inc'?'inc':'exp';let best=null;
  for(const c of cfg.cats){if(c.type!=want)continue;const cs=simTok(c.name,catName);
    for(const x of c.subs){const exact=x.name.trim().toLowerCase()==subName.trim().toLowerCase();const sc=exact?10:simTok(x.name,subName)+(cs>=.5?.5:0);
      if(!best||sc>best.sc)best={sc,sub:x,cat:c,exact}}}
  return best&&(best.exact||best.sc>=1.1)?best:null}
/* rows without an id get one from their content (plus a counter for identical rows), so loading the same file twice adds nothing */
const hashId=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
async function importTxList(o){const cfg=S.cfg,all=(o.tx||[]).filter(t=>isDate(t.date)&&t.amount>0&&['inc','exp','tr'].includes(t.type));
  /* ids from the content (the same as last time) – entries already in the app, also deleted or corrected since, are skipped: loading the file again brings nothing back */
  const seen={},idOf=t=>{if(t.id)return t.id;const k=[t.date,t.type,t.amount,t.cat,t.sub,t.acc,t.to,t.note,t.who].join('|');seen[k]=(seen[k]||0)+1;return'b'+hashId(k+'#'+seen[k])};
  const have=new Set(S.tx.map(t=>t.id)),ids=new Map(all.map(t=>[t,idOf(t)])),list=all.filter(t=>!have.has(ids.get(t)));
  if(!list.length)return ask({title:'Te transakcje już są',text:`Wszystkie transakcje z pliku (${all.length}) są już w aplikacji (także te usunięte lub poprawione) – nic nie dopisuję.`,ok:'OK',cancel:null});
  const acc=n=>cfg.accs.find(a=>a.name.trim().toLowerCase()==String(n||'').trim().toLowerCase());
  const newAccs=[...new Set(list.flatMap(t=>[t.acc,t.to]).filter(n=>n&&!acc(n)))];
  const mapped=[],fuzzy=new Map(),missing=new Map();
  for(const t of list){let sub='';if(t.type!='tr'&&t.sub){const m=matchSub(cfg,t.cat,String(t.sub),t.type);
      if(m){sub=m.sub.id;if(!m.exact)fuzzy.set(t.sub,m.sub.name)}else missing.set(t.sub,t.cat)}
    mapped.push({t,sub})}
  const n=list.length,inc=list.filter(t=>t.type=='inc').reduce((a,t)=>a+t.amount,0),exp=list.filter(t=>t.type=='exp').reduce((a,t)=>a+t.amount,0);
  const dates=list.map(t=>t.date).sort();
  const trW=plu(n,'transakcja','transakcje','transakcji');let text=`${n} ${trW} z okresu ${dates[0].split('-').reverse().join('.')}–${dates.at(-1).split('-').reverse().join('.')}\nprzychody ${zl(inc)} · wydatki ${zl(exp)}`;
  if(fuzzy.size)text+=`\n\nDopasowane do Waszych pozycji:\n`+[...fuzzy].map(([a,b])=>`• ${a} → ${b}`).join('\n');
  if(missing.size)text+=`\n\nNowe pozycje (zostaną dodane):\n`+[...missing].map(([a,c])=>`• ${a} (${cleanCat(c)})`).join('\n');
  if(newAccs.length)text+=`\n\nNowe konta (zostaną dodane): ${newAccs.join(', ')}`;
  if(all.length>n)text+=`\n\nPominięte (już są w aplikacji, także usunięte): ${all.length-n}`;
  text+='\n\nTransakcje zostaną dopisane. Wczytanie tego samego pliku drugi raz niczego nie zdubluje.';
  if(!await ask({title:'Wczytać transakcje?',text,ok:'Wczytaj'}))return;
  for(const name of newAccs){const a={id:'a'+rid(),name,grp:'cur',owner:ownerOf({name}),open:0};cfg.accs.push(a);saveAcc(a)}
  for(const[name,catName]of missing){const want=list.find(t=>t.sub==name).type=='inc'?'inc':'exp';
    let c=cfg.cats.filter(k=>k.type==want).map(k=>({k,s:simTok(k.name,catName)})).sort((a,b)=>b.s-a.s)[0];
    let k=c&&c.s>=.5?c.k:null;if(!k){k={id:'c'+rid(),name:cleanCat(catName)||'Inne',type:want,hue:freeHue(cfg.cats),subs:[]};cfg.cats.push(k);saveCat(k)}
    const x={id:'s'+rid(),name,};k.subs.push(x);saveSub(k,x);mapped.forEach(m=>{if(m.t.sub==name&&m.t.type!='tr')m.sub=x.id})}
  await writeTxs(mapped.map(({t,sub})=>[ids.get(t),{type:t.type,amount:t.amount,date:t.date,sub,acc:acc(t.acc)?.id||'',to:t.type=='tr'?(acc(t.to)?.id||''):'',who:t.who||'',note:t.note||'',deleted:false,ts:Date.now()}]));
  render();toast(`Wczytano: ${n} ${trW} ✓`)}
/* a backup file: plain .json, or .json.gz from the monthly backup e-mail */
async function readBackup(file){const buf=new Uint8Array(await file.arrayBuffer());
  if(buf[0]==0x1f&&buf[1]==0x8b){if(!('DecompressionStream' in window))throw new Error('gzip');return await new Response(new Blob([buf]).stream().pipeThrough(new window.DecompressionStream('gzip'))).text()}
  return new window.TextDecoder().decode(buf)}
export async function importFile(file){if(guard())return;let o;
  try{o=JSON.parse(await readBackup(file))}catch(e){return ask({title:'To nie jest plik kopii',text:'Wybierz plik .json (albo .json.gz z maila z kopią) pobrany przyciskiem „Pobierz kopię”.',ok:'OK',cancel:'Zamknij'})}
  if(o&&o.format=='budzet-mw-tx'&&Array.isArray(o.tx))return importTxList(o);
  const isNew=o&&o.cfg&&Array.isArray(o.tx),isOld=o&&Array.isArray(o.categories)&&Array.isArray(o.transactions);
  if(!isNew&&!isOld)return ask({title:'Nie rozpoznaję tego pliku',text:'To nie jest kopia budżetu z tej ani ze starej wersji aplikacji.',ok:'OK',cancel:'Zamknij'});
  const n=isNew?o.tx.filter(t=>!t.deleted).length:o.transactions.length;
  if(!await ask({title:'Wczytać kopię?',text:`Znaleziono ${n} transakcji.\n${isNew?'Konta, pozycje budżetu i opłaty stałe zostaną zastąpione tymi z kopii. Transakcje o tym samym numerze zostaną nadpisane, reszta zostaje.':'Brakujące konta i pozycje zostaną dopisane. Transakcje, które już są (także usunięte), zostaną pominięte; plany i salda początkowe – tylko tam, gdzie ich jeszcze nie ma.'}`,ok:'Wczytaj'}))return;
  toast('Wczytywanie…');
  try{let ok,nNew=null,useOk=true;
    if(isNew){S.cfg=clone(o.cfg);S.cfg.fixed=S.cfg.fixed||[];S.cfg.round=S.cfg.round||[];S.cfg.incs=S.cfg.incs||[];S.cfg.years=S.cfg.years||[];S.cfg.projs=S.cfg.projs||[];S.cfg.rems=S.cfg.rems||[];if(o.savTarget!=null)S.savTarget=o.savTarget;await saveCfg();for(const k of BACKUP_KEYS){const v=o[k];if(typeof v=='string'?v:v&&typeof v=='object'&&Object.keys(v).length){S.hraw={...S.hraw,[k]:typeof v=='object'?{...(S.hraw?.[k]||{}),...v}:v};merge(H,{[k]:v})}}
      ok=await writeTxs(o.tx.filter(t=>isDate(t.date)).map(t=>{const{id,...b}=t;return[id||('t'+rid()),b]}));
      ok=(await writePlans(o.plans||{}))&&ok;
      for(const[id,it]of Object.entries(o.inv||{}))ok=(await putInv(id,it))&&ok;
      for(const[id,g]of Object.entries(o.goals||{}))merge(doc(GOALS(),id),g);
      for(const[ym,sl]of Object.entries(o.slips||{}))merge(doc(SLIPS(),ym),{s:sl});
      for(const[id,x]of Object.entries(o.hold||{}))merge(doc(HOLD(),id),x);
      for(const[id,x]of Object.entries(o.debts||{}))merge(doc(DEBTS(),id),x);
      useOk=await usageBack(o.usage);
      if(o.receipts&&typeof o.receipts=='object'){let n=0,b=0;for(const[id,r]of Object.entries(o.receipts)){if(!r?.data)continue;await setDoc(doc(RCPT(),id),r).catch(err);phCache.set(id,r)}
        try{(await getDocs(RCPT())).docs.forEach(d=>{n++;b+=+d.data().size||0})}catch(e){}merge(RMETA(),{n,bytes:b})}}
    else{const sm={},am={};S.cfg.cats.forEach(c=>c.subs.forEach(s=>sm[s.name]=s.id));S.cfg.accs.forEach(a=>am[a.name]=a.id);
      o.categories.forEach(c=>{const bil=c.typ=='BILANS_KONTA'||c.typ=='BILANS_OSZCZ';(c.podkategorie||[]).forEach(nm=>{
        if(bil){if(!am[nm]){am[nm]='a'+rid();S.cfg.accs.push({id:am[nm],name:nm,grp:c.typ=='BILANS_KONTA'?'cur':'sav',open:0})}}
        else if(!sm[nm]){let k=S.cfg.cats.find(x=>cleanCat(x.name)==cleanCat(c.nazwa));if(!k){k={id:'c'+rid(),name:cleanCat(c.nazwa),type:c.typ=='PRZYCHOD'?'inc':'exp',hue:freeHue(S.cfg.cats),subs:[]};S.cfg.cats.push(k)}sm[nm]='s'+rid();k.subs.push({id:sm[nm],name:nm})}})});
      const ob=o.openingBalancesBase||o.openingBalancesJan||{};S.cfg.accs.forEach(a=>{if(ob[a.name]!==undefined&&!a.open)a.open=Math.round(ob[a.name]*100)}); /* saldo poprawione po pierwszym wczytaniu zostaje (audyt 2) */
      await saveCfg();
      /* entries loaded before (also deleted or corrected since) stay as they are – loading the old file again brings nothing back */
      const have=new Set(S.tx.map(t=>t.id));
      const todo=o.transactions.filter(t=>isDate(t.date)&&!have.has('imp_'+t.id));nNew=todo.length;
      ok=await writeTxs(todo.map(t=>['imp_'+t.id,{type:t.type=='Przychód'?'inc':t.type=='Wydatek'?'exp':'tr',amount:Math.round(Math.abs(t.amount)*100),date:t.date,sub:sm[t.subcategory]||'',acc:am[t.account]||'',to:am[t.targetAccount]||'',who:(/^\[(Mati|Wercia)\]/.exec(t.note||'')||[])[1]||'',note:String(t.note||'').replace(/^\[(Mati|Wercia)\]\s*/,''),deleted:false,ts:Date.now()}]));
      const pp=o.plansByYear||{[String(new Date().getFullYear())]:o.plans||{}},pm={};
      Object.keys(pp).forEach(y=>Object.keys(pp[y]||{}).forEach(m=>{const d={};Object.entries(pp[y][m]||{}).forEach(([nm,v])=>{if(sm[nm]&&v)d[sm[nm]]=Math.round(v*100)});const k=y+'-'+p2(+m+1);pm[k]=Object.fromEntries(Object.entries(d).filter(([sid])=>S.plans?.[k]?.[sid]==null))}));/* pozycja, która ma już plan, zostaje (audyt 2) */
      ok=(await writePlans(pm))&&ok}
    toast(nNew===null?`Wczytano ${n} transakcji`+(useOk?'':' – licznik „Czego używamy” pominięty (brak internetu)'):nNew?`Wczytano ${nNew} ${plu(nNew,'nową transakcję','nowe transakcje','nowych transakcji')}`:'Te transakcje już są – nic nowego')}
  catch(e){err(e);toast('Błąd wczytywania: '+(e.message||e),'bad')}}

/* ---------- register search & filters ---------- */
/* amount filters typed into the search (zł): ">200", "<50", ">=100", "100-300"; the rest of the text is searched as words */
export function amtQuery(raw){const f=[];
  const q=raw.toLowerCase().replace(/(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)/g,(m,a,b)=>{const lo=pg(a),hi=pg(b);if(lo>hi)return m;f.push(v=>v>=lo&&v<=hi);return' '})
    .replace(/([<>]=?)\s*(\d+(?:[.,]\d+)?)/g,(m,op,a)=>{const x=pg(a);f.push(op=='>'?v=>v>x:op=='>='?v=>v>=x:op=='<'?v=>v<x:v=>v<=x);return' '});
  return{q:q.trim(),f}}
export function txMatches(t,sm,F,ym,AQ){
  if(t.type=='env')return false; /* 💰 przesunięcia między kopertami – bez kwoty, widać je w okienku konta */
  if(F.scope=='m'&&!t.date.startsWith(ym))return false;
  if(F.scope=='y'&&!t.date.startsWith(ym.slice(0,4)))return false;
  if(F.type&&!(t.type==F.type||(F.type=='inv'&&t.type=='invs')))return false;
  if(F.who&&t.who!==F.who)return false;
  if(F.acc&&t.acc!==F.acc&&t.to!==F.acc)return false;
  if(F.cat&&sm[t.sub]?.cat.id!==F.cat)return false;
  if(AQ.f.some(fn=>!fn(Math.abs(t.amount))))return false;
  const q=AQ.q;if(!q)return true;
  const s=sm[t.sub],amt=(Math.abs(t.amount)/100).toFixed(2);
  const hay=[t.note,s?.name,s?cleanCat(s.cat.name):'',accN(t.acc),t.to?accN(t.to):'',t.who,t.date,t.date.split('-').reverse().join('.'),amt,amt.replace('.',','),amt.replace(/\.00$/,''),
    {exp:'wydatek',inc:'przychód',tr:'przelew',inv:'zakup inwestycja',invs:'sprzedaż inwestycja',adj:'wyrównanie'}[t.type],t.refundOf?'zwrot':'',t.split?'paragon':''].join(' ').toLowerCase();
  return q.split(/\s+/).every(w=>hay.includes(w.replace(',','.'))||hay.includes(w))}
/* 🧾 a row of the register in 2 lines: the position, under it note · account · person (the category = the coloured icon) */
export function txRowH(t,sm,rf={},cn={}){const M=v=>am(v,t.acc),k=t.type,sg=k=='inc'||k=='invs'?'+':k=='exp'||k=='inv'||k=='lend'?'−':k=='adj'?(t.amount>=0?'+':'−'):'';
  const cls=k=='invs'?'inv':k=='lend'?'tr':t.lendOf||t.debtIn?'tr':k,s=sm[t.sub],c=s&&(k=='exp'||k=='inc')?s.cat:null;
  const title=t.ppk||k=='lend'||t.lendOf||t.debtIn||t.payoff?t.note:k=='tr'?accN(t.acc)+' → '+accN(t.to):k=='adj'?(t.int?'💰 Odsetki':t.val?'Zmiana wartości inwestycji':'Wyrównanie salda'):k=='inv'?'Zakup: '+t.note:k=='invs'?'Sprzedaż: '+t.note:t.refundOf?'↩️ Zwrot · '+(s?.name||''):(t.fixedId?'📌 ':'')+(t.once&&k=='exp'?'🔸 ':'')+(s?.name||'Bez pozycji');
  const ico=c?`<span class="tico" style="${catColor(c)}">${catIcon(c)}</span>`:`<span class="tico n">${t.ppk?'🏦':t.payoff?'✅':t.roundOf?'🪙':k=='lend'||t.lendOf?'🔺':t.debtIn?'🔻':k=='tr'?'⇄':k=='adj'?(t.int?'💰':t.val?'📈':'⚖️'):k=='inv'?'📈':k=='invs'?'📉':'💠'}</span>`;
  return`<button class="tx" data-id="${t.id}" onclick="openTx('${t.id}')">${ico}<span class="info"><b>${esc(title)}</b><span class="meta">${t.note&&k!='adj'&&k!='inv'&&k!='invs'&&k!='lend'&&!t.ppk&&!t.lendOf&&!t.debtIn&&!t.payoff?esc(t.note)+' · ':''}${k=='tr'?'Przelew'+(t.amount2?' · wpłynęło '+am(t.amount2,t.to):''):esc(accN(t.acc))}${t.who?' · '+esc(t.who):''}${t.forWho?` · 🤝 za: ${esc(t.forWho)}${t.forBud?' (w budżecie)':' (poza budżetem)'}`:''}${t.split?' · ✂️ paragon':''}${t.rcpt?.length?' · 📷':''}</span>${t.debt&&S.debts[t.debt]?`<div class="coinl" style="color:#9f1239">${t.payoff?'nie liczy się w Budżecie – to oddanie pożyczki':'🔻 spłata: '+esc(S.debts[t.debt].name)}</div>`:''}${t.save&&k=='tr'?Object.entries(t.save).filter(([i,v])=>v&&S.debts[i]).map(([i,v])=>`<div class="coinl" style="color:#a16207">💰 ${v>0?'na spłatę':'z odłożonych'}: ${esc(S.debts[i].name)} ${M(Math.abs(v))}</div>`).join(''):''}${t.war?`<div class="coinl" style="color:${t.war<td()?'#94a3b8':'#0e7490'}">🛡️ gwarancja do ${t.war.split('-').reverse().join('.')}</div>`:''}${t.ret&&k=='exp'&&t.ret>=td()&&!rf[t.id]?`<div class="coinl" style="color:#be185d">🛍️ można zwrócić do ${dmy(t.ret)}</div>`:''}${t.ulga&&ULGI[t.ulga]?`<div class="coinl" style="color:#6d28d9">🧾 ${ULGI[t.ulga].n}</div>`:''}${rf[t.id]?`<div class="ref">↩️ zwrócono ${M(rf[t.id])} z ${M(t.amount)}</div>`:''}${cn[t.id]?`<div class="coinl">🪙 drobne +${M(cn[t.id].amount)} → ${esc(accN(cn[t.id].to))}</div>`:''}</span><span class="amt num t-${cls}">${sg}${M(Math.abs(t.amount))}</span></button>`}
export function txListH(){const sm=subsMap(S.cfg),F=S.f,tx=liveOf(S.tx),AQ=amtQuery(F.q.trim());
  const l=tx.filter(t=>txMatches(t,sm,F,S.ym,AQ)).sort((a,b)=>b.date.localeCompare(a.date)||(b.ts||0)-(a.ts||0));
  const filtered=F.q||F.type||F.who||F.acc||F.cat||F.scope!='m',rf={};
  tx.forEach(t=>{if(t.refundOf)rf[t.refundOf]=(rf[t.refundOf]||0)+t.amount});
  /* drobne are shown under their expense (as their own row only when the expense is not on the list, or when filtering transfers) */
  const cn={},ids=new Set(l.map(t=>t.id));tx.forEach(t=>{if(t.roundOf&&ids.has(t.roundOf)&&F.type!='tr')cn[t.roundOf]=t});
  const lv=l.filter(t=>!(t.roundOf&&cn[t.roundOf]===t));
  if(!l.length)return filtered?catsEmpty('Nic nie znaleziono.<br>Zmień wyszukiwanie albo filtry.',1,'lupa'):catsEmpty('Brak transakcji w tym miesiącu.<br>Dodaj pierwszą przyciskiem ＋ w prawym dolnym rogu.',0,'box');
  let h='';
  if(filtered){const E={},I={},ad=(m,t,v)=>{const c=accCur(t.acc);m[c]=(m[c]||0)+v};
    l.forEach(t=>{if(offBud(t))return;if(t.type=='exp'&&!t.payoff)ad(E,t,t.amount);else if(t.refundOf)ad(E,t,-t.amount);else if(t.type=='inc')ad(I,t,t.amount)});
    const sx=m=>((m.PLN?zl(m.PLN):'')+fxPlus({...m,PLN:0})).replace(/^ \+ /,''),e=sx(E),i=sx(I);
    h+=`<div class="fsum"><b>${lv.length} ${plu(lv.length,'wpis','wpisy','wpisów')}</b>${e?` · wydatki <b class="t-exp">${e}</b>`:''}${i?` · przychody <b class="t-inc">${i}</b>`:''}</div>`}
  const days={};lv.forEach(t=>(days[t.date]=days[t.date]||[]).push(t));
  const yr=F.scope!='m';
  const DE=Object.entries(days),nD=S.txDays||400;
  h+=DE.slice(0,nD).map(([d,ts])=>{const dd=new Date(d+'T12:00:00').toLocaleDateString('pl-PL',yr?{weekday:'short',day:'numeric',month:'long',year:'numeric'}:{weekday:'long',day:'numeric',month:'long'});
    /* the day's spending (refunds subtract, a full payoff of a loan is not spending) – in each currency */
    const E={};ts.forEach(t=>{const c=accCur(t.acc),v=offBud(t)?0:t.type=='exp'&&!t.payoff?t.amount:t.refundOf?-t.amount:0;if(v)E[c]=(E[c]||0)+v});const es=((E.PLN?zl(E.PLN):'')+fxPlus({...E,PLN:0})).replace(/^ \+ /,'');
    return`<div class="day"><span>${esc(dd)}</span>${es&&Object.values(E).some(v=>v>0)?`<span class="dsum num">−${es}</span>`:''}</div><div class="list">${ts.map(t=>txRowH(t,sm,rf,cn)).join('')}</div>`}).join('');
  /* a long history: 400 days at a time, „Pokaż starsze” adds the next ones (nothing is cut off silently) */
  if(DE.length>nD)h+=`<button class="btn sm" style="align-self:center" onclick="S.txDays=${nD+400};render()">Pokaż starsze (jeszcze ${DE.length-nD} ${plu(DE.length-nD,'dzień','dni','dni')} z wpisami)</button>`;
  return h}
let qT=null;
export function setQ(v){S.f.q=v;clearTimeout(qT);qT=setTimeout(()=>{const el=$('txlist');if(el){el.innerHTML=txListH();mountCats(el)}},150)}
export function setF(k,v){S.f[k]=v;if(document.activeElement?.id=='fq')document.activeElement.blur();render()}
export function togF(){S.fOpen=!S.fShown;render()}
/* 🔎 a tap on a position in Budżet: its entries of the shown month (refunds too), plan and spent; a tap on an entry opens it */
export function subTx(sid){const sm=subsMap(S.cfg),s=sm[sid];if(!s)return;use('f:subtx');const c=s.cat,tx=liveOf(S.tx),ym=S.ym;
  const L=inPeriod(tx,ym).filter(t=>t.sub===sid).sort((a,b)=>b.date.localeCompare(a.date)||(b.ts||0)-(a.ts||0)),p=planOf(S.cfg,S.plans,tx,ym)[sid]||0,a=actuals(S.cfg,tx,ym)[sid]||0;
  const d=$('dlg');$('dlgBody').innerHTML=`<h2>${catIcon(c)} ${esc(s.name)}</h2><p class="dtext">${MN[+ym.slice(5)-1]} · plan ${zl(p)} · ${c.type=='inc'?'wpłynęło':'wydano'} <b>${zl(a)}</b>${L.length?` · ${L.length} ${plu(L.length,'wpis','wpisy','wpisów')}`:''}</p>
    ${L.length?`<div class="list subtx">${L.map(t=>txRowH(t,sm)).join('')}</div>`:`<div class="empty" style="padding:14px">W tym miesiącu nic tu nie wpisano.</div>`}
    <div class="stfoot"><div class="g2"><button class="btn" id="stReg">🧾 W Rejestrze</button><button class="btn primary" id="stAdd">＋ Dodaj</button></div><button class="btn sm" id="stNo" style="align-self:center">Zamknij</button></div>`;
  d.hidden=false;$('dlgBody').scrollTop=0;const close=()=>{d.hidden=true};d.onclick=e=>{if(e.target===d)close();else if(e.target.closest('.subtx .tx'))close()};$('stNo').onclick=close;
  $('stAdd').onclick=()=>{close();openTx(null,{type:c.type,sub:sid})};
  $('stReg').onclick=()=>{close();S.f={q:s.name,type:'',who:'',acc:'',cat:c.id,scope:'m'};goTab('tx')}}
export function clearF(){S.f={q:'',type:'',who:'',acc:'',cat:'',scope:'m'};if(document.activeElement?.id=='fq')document.activeElement.blur();render()}
/* ---------- 👥 Who pays a position and „Czy starczy?” (the month of each person and of the shared accounts, by the plan) ---------- */
const tint=c=>`color-mix(in srgb,${c} 40%,#fff)`,payShort=v=>typeof v=='number'?(v==50?'Po połowie':`Mati ${v}%`):v;
/* fixed payments of a position and whose accounts pay them (they always count by the account) */
function fixOfSub(sid){const L=(S.cfg.fixed||[]).filter(f=>(f.kind||'exp')=='exp'&&f.sub==sid&&+f.amount>0);
  return{sum:L.reduce((a,f)=>a+(+f.amount),0),who:[...new Set(L.map(f=>ownerOf(S.cfg.accs.find(a=>a.id==f.acc))))]}}
/* the little „Płaci” button in a row of the Budżet (only expense positions with a plan or a fixed payment) */
export function payChipH(s,ym,pl,auto){const fx=fixOfSub(s.id),rest=Math.max(0,pl-fx.sum);if(!pl&&!fx.sum)return'';
  if(!rest&&fx.sum){const w=fx.who.length==1?fx.who[0]:'kilka kont';return`<button class="paych" style="--oc:${OWN_COL[w]||'#cbd5e1'};--og:${tint(OWN_COL[w]||'#cbd5e1')}" onclick="setPay('${s.id}')" aria-label="Kto płaci: ${esc(s.name)}">📌 ${esc(w)}</button>`}
  const{v,src}=payOf(S.cfg,S.hraw,s,ym,auto),col=typeof v=='number'?`linear-gradient(90deg,${tint(OWN_COL.Mati)} ${v}%,${tint(OWN_COL.Wercia)} ${v}%)`:tint(OWN_COL[v]);
  return`<button class="paych${src=='a'?' auto':''}" style="--oc:${OWN_COL[typeof v=='number'?'Mati':v]};--og:${col}" onclick="setPay('${s.id}')" aria-label="Kto płaci: ${esc(s.name)}"${src=='a'?' title="Podpowiedź z ostatnich 3 miesięcy – stuknij, żeby ustawić"':''}>${src=='m'?'🗓️ ':''}${esc(payShort(v))}${src=='a'?' ?':''}</button>`}
export function setPay(sid){if(guard())return;const sm=subsMap(S.cfg),s0=sm[sid];if(!s0)return;use('f:pay');const c=s0.cat,s=c.subs.find(x=>x.id==sid),ym=S.ym,tx=liveOf(S.tx);
  const auto=payAuto(S.cfg,tx,ym),cur=payOf(S.cfg,S.hraw,s,ym,auto),pl=planOf(S.cfg,S.plans,tx,ym)[sid]||0,fx=fixOfSub(sid),rest=Math.max(0,pl-fx.sum),mon=MN[+ym.slice(5)-1].toLowerCase();
  let v=cur.v,only=cur.src=='m';const d=$('dlg');
  const draw=()=>{const sh=payShare(v,rest),pct=typeof v=='number'?v:50;
    $('dlgBody').innerHTML=`<h2>👥 Kto płaci: ${esc(s.name)}</h2>
      <p class="dtext">${esc(MN[+ym.slice(5)-1])}: plan ${zl(pl)}${fx.sum?`. W tym opłaty stałe ${zl(fx.sum)} – liczą się temu, z czyjego konta schodzą (${esc(fx.who.join(', '))}). Niżej wybierasz, kto płaci resztę: <b>${zl(rest)}</b>.`:'.'}</p>
      <div class="paygrid">${[...PAYERS.map(p=>[p,p]),['50','Po połowie'],['x','Inaczej']].map(([k,l])=>{const on=k=='x'?typeof v=='number'&&v!=50:k=='50'?v===50:v===k;return`<button class="btn${on?' on':''}" data-p="${k}" aria-pressed="${on}" style="--oc:${OWN_COL[k]||'#c4b5fd'}">${esc(l)}</button>`}).join('')}</div>
      ${typeof v=='number'?`<label class="fld"><span>Podział: Mati ${pct}% · Wercia ${100-pct}%</span><input type="range" class="payr" id="payR" min="5" max="95" step="5" value="${pct}" style="--v:${pct}%"></label>`:''}
      ${rest?`<div class="mini paysum">${Object.entries(sh).filter(([,a])=>a).map(([p,a])=>`<b style="color:${OWN_COL[p]}">●</b> ${esc(p)} ${zl(a)}`).join(' · ')}</div>`:''}
      <div class="seg seg2" style="margin-top:4px"><button id="pyAll" aria-pressed="${!only}">Na stałe</button><button id="pyOne" aria-pressed="${only}">Tylko ${esc(mon)}</button></div>
      <div class="mini">Podpowiedź z ostatnich 3 miesięcy (z czyich kont szły wydatki): <b>${esc(payLabel(auto[sid]??'Wspólne'))}</b>${cur.src!='a'?` · <button class="lnk" id="pyAuto">↺ wróć do podpowiedzi</button>`:''}</div>
      <div class="stfoot"><div class="g2"><button class="btn" id="pyNo">Anuluj</button><button class="btn primary" id="pyOk">Zapisz</button></div></div>`;
    $('dlgBody').querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const k=b.dataset.p;v=k=='50'?50:k=='x'?(typeof v=='number'&&v!=50?v:60):k;draw()});
    const r=$('payR');if(r)r.oninput=()=>{v=+r.value;r.style.setProperty('--v',v+'%');const L=r.previousElementSibling;if(L)L.textContent=`Podział: Mati ${v}% · Wercia ${100-v}%`;const ps=$('dlgBody').querySelector('.paysum');if(ps){const q=payShare(v,rest);ps.innerHTML=`<b style="color:${OWN_COL.Mati}">●</b> Mati ${zl(q.Mati)} · <b style="color:${OWN_COL.Wercia}">●</b> Wercia ${zl(q.Wercia)}`}};
    $('pyAll').onclick=()=>{only=false;draw()};$('pyOne').onclick=()=>{only=true;draw()};$('pyNo').onclick=close;
    const a=$('pyAuto');if(a)a.onclick=()=>{save('',false,true)};$('pyOk').onclick=()=>save(v,only)};
  const close=()=>{d.hidden=true;d.onclick=null};
  const setM=val=>{const pm={...(S.hraw?.payM||{})};pm[ym]={...(pm[ym]||{}),[sid]:val};S.hraw={...S.hraw,payM:pm};merge(H,{payM:{[ym]:{[sid]:val}}})};
  const save=(val,one,reset)=>{close();if(reset){if(s.pay!=null&&s.pay!==''){s.pay='';saveSub(c,s)}if(payOk(S.hraw?.payM?.[ym]?.[sid]))setM('');render();return toast('Wraca podpowiedź: '+payLabel(auto[sid]??'Wspólne'))}
    if(!payOk(val))return;if(one)setM(val);else{s.pay=val;saveSub(c,s);if(payOk(S.hraw?.payM?.[ym]?.[sid]))setM('')}
    render();toast(`${s.name}: ${payLabel(val)}${one?' – tylko '+mon:''}`)};
  draw();d.hidden=false;$('dlgBody').scrollTop=0;d.onclick=e=>{if(e.target===d)close()}}
/* the month of each person from what is on the accounts now (actions + 🔔 planTodo use the same numbers); salaries come on the expected pay day */
export function pbudOf(ym){const tx=liveOf(S.tx);return personBudP(S.cfg,{plans:S.plans,tx,hraw:S.hraw},ym,{today:td(),payDate:(s,m)=>payDateP(tx,s,m)})}
const sg=x=>(x<0?'−':'+')+zl0(Math.abs(x)),accById0=id=>S.cfg.accs.find(a=>a.id==id);
/* is it tight? → the text for the card and for „Na dziś” (null = fine) */
/* 💡 how much the shared accounts miss (at the end or at the lowest point) and the half each – a hint only, nothing is moved */
export function pbudHalf(r){if(r.who!='Wspólne')return null;const miss=Math.max(-r.left,r.lowDate?-r.low:0,0);if(!miss)return null;const half=Math.ceil(miss/200)*100;return{miss,half}}
export function pbudBad(r){if(r.left<0)return`na koniec miesiąca zabraknie ${zl0(-r.left)}`;if(r.low<0&&r.lowDate)return`ok. ${dmy(r.lowDate).slice(0,5)} może zabraknąć ${zl0(-r.low)} (zanim wpłyną pieniądze)`;return null}
/* 🟡 „na styk”: never below zero, but at some point less than 300 zł (only on the card – no „Na dziś”) */
const PBUD_TIGHT=30000;
const pbudSt=r=>pbudBad(r)?{k:'bad',i:'⚠️',c:'t-exp'}:Math.min(r.left,r.lowDate?r.low:r.left)<PBUD_TIGHT?{k:'tight',i:'🟡',c:'t-tight'}:{k:'ok',i:'✅',c:'t-inc'};
/* the card at the bottom of the Budżet (and in step 4 of the closing – rows only); the own person first */
export function pbudH(ym,rowsOnly){const R=pbudOf(ym);if(!R.some(r=>r.out||r.start))return'';const live=ym==td().slice(0,7);
  R.sort((a,b)=>(b.who==S.who)-(a.who==S.who));
  const byWho=Object.fromEntries(R.map(r=>[r.who,r])),gen=w=>w=='Wspólne'?'wspólnych':w=='Mati'?'Matiego':'Werci',paid=w=>w=='Wercia'?'zapłaciła':'zapłacił';
  /* 🧾 the person's part of the plan: spent so far, positions over their part (current month only) */
  const mineH=(r,live)=>{const m=r.mine;if(!live||!m||(!m.plan&&!m.over.length))return'';
    return`<div class="mini pbh">Część planu – ${esc(r.who)}</div><div class="r1"><span>Wydane ${r.who=='Wspólne'?'ze wspólnych kont':'ze swoich kont'}</span><b class="num ${m.spent>m.plan?'t-exp':''}">${zl0(m.spent)} z ${zl0(m.plan)}</b></div>${m.over.slice(0,5).map(x=>`<div class="r1 mini"><span>▲ ${esc(x.name||'')}</span><span class="num t-exp">${x.plan?`${zl0(x.spent)} z ${zl0(x.plan)}`:`${zl0(x.spent)} bez planu`}</span></div>`).join('')}`};
  /* 💡 hints (nothing is moved): paid from one's own account for the shared / the other person's part; the half each for the shared accounts */
  const hintsH=r=>{let h='';for(const[q,a]of Object.entries(r.paidFor||{}))if(a>=100)h+=`<div class="mini phint">💡 ${esc(r.who)} ${paid(r.who)} ${q=='Wspólne'?'ze swojego konta za wspólne rzeczy':`za część ${esc(gen(q))}`} <b>${zl0(a)}</b> – ${q=='Wspólne'?'można przelać tę kwotę ze wspólnego konta z powrotem':`${esc(q)} może to oddać`}.</div>`;
    if(r.who=='Wspólne'){for(const p of ['Mati','Wercia']){const a=byWho[p]?.paidFor?.['Wspólne'];if(a>=100)h+=`<div class="mini phint">💡 ${esc(p)} ${paid(p)} ze swojego konta za wspólne <b>${zl0(a)}</b> – można to oddać ze wspólnego konta.</div>`}
      const hf=pbudHalf(r);if(hf)h+=`<div class="mini phint">💡 Na wspólnych brakuje ok. <b>${zl0(hf.miss)}</b>. Po połowie: Mati <b>${zl0(hf.half)}</b>, Wercia <b>${zl0(hf.half)}</b> – jednorazowo albo większy stały przelew w 📌 Stałe.</div>`}
    return h};
  const rows=R.map(r=>{const In=r.L.filter(x=>x.dir=='inc'&&x.a>=50),Out=r.L.filter(x=>x.dir=='out'&&x.a>=50),St=r.L.find(x=>x.dir=='start'),bad=pbudBad(r),st=pbudSt(r),dip=r.lowDate&&r.low<r.left-10000;
    const ln=x=>`<div class="r1"><span>${esc(x.txt)}${x.est?` <span class="mini">(${esc(x.est)})</span>`:''}</span><b class="num">${x.dir=='start'?'':x.dir=='inc'?'+':'−'}${zl0(x.a)}</b></div>`;
    return`<details class="pbr"${S.infoOpen?.['pbr'+r.who]?' open':''} ontoggle="infoTog('pbr${r.who}',this.open)" style="--oc:${OWN_COL[r.who]}"><summary><span class="pbn">${esc(r.who)}</span><b class="num ${st.c}">${sg(r.left)} ${st.i}</b>
      <span class="mini pbs">${live&&r.mine?.plan?`z planu wydane ${zl0(r.mine.spent)} z ${zl0(r.mine.plan)} · `:''}${live?'teraz':'na start ok.'} ${zl0(r.start)} · wpłynie ${zl0(r.inc)} · wyjdzie ${zl0(r.out)}${dip?` · <b class="${r.low<0?'t-exp':r.low<PBUD_TIGHT?'t-tight':''}">najmniej ${sg(r.low)} ok. ${dmy(r.lowDate).slice(0,5)}</b>`:''}</span></summary>
      <div class="pbl">${St?ln(St):''}<div class="mini pbh">${live?'Jeszcze wpłynie':'Wpłynie'}</div>${In.length?In.map(ln).join(''):`<div class="mini">nic${r.who=='Wspólne'&&!(S.cfg.fixed||[]).some(f=>f.kind=='tr'&&ownerOf(accById0(f.to))=='Wspólne')?' – dodaj stałe przelewy na wspólne konto w 📌 Stałe':''}</div>`}
      ${Out.length?`<div class="mini pbh">${live?'Jeszcze wyjdzie':'Wyjdzie'}</div>${Out.map(ln).join('')}`:''}
      ${mineH(r,live)}
      <div class="r1 pbt"><span>${r.left<0?'Brakuje':'Zostanie'} na koniec miesiąca</span><b class="num ${r.left<0?'t-exp':r.left<PBUD_TIGHT?'t-tight':'t-inc'}">${sg(r.left)}</b></div>
      ${bad?`<div class="mini t-exp">Według planu ${esc(bad)}. Można zmniejszyć plan, zmienić „Płaci” przy pozycjach albo kwotę przelewu.</div>`:dip?`<div class="mini${st.k=='tight'?' t-tight':''}">Najmniej będzie ok. ${dmy(r.lowDate).slice(0,5)}: ${sg(r.low)} – potem wpłyną pieniądze.</div>`:st.k=='tight'?`<div class="mini t-tight">Na styk – na koniec miesiąca zostanie mniej niż ${zl0(PBUD_TIGHT)}.</div>`:''}${hintsH(r)}</div></details>`}).join('');
  if(rowsOnly)return`<div class="pbud">${rows}</div>`;
  /* 👥 folded into one sentence (Mati 23.11) – the details open after a tap and stay open after a render (S.infoOpen.pbudw) */
  const gn=w=>w=='Wspólne'?'wspólne':w,bads=R.filter(r=>pbudBad(r)),tight=R.filter(r=>!pbudBad(r)&&pbudSt(r).k=='tight');
  const one=bads.length?'⚠️ '+bads.map(r=>`${r.who=='Wspólne'?'Wspólne konta':r.who}: ${pbudBad(r)}`).join('; ')+'.'
    :tight.length?'🟡 Na styk: '+tight.map(r=>`${gn(r.who)} – najmniej ${zl0(Math.min(r.left,r.lowDate?r.low:r.left))}`).join(', ')+(tight.length<R.length?'; reszcie starczy.':'.')
    :`✅ Wszystkim starczy – na koniec zostanie: ${R.map(r=>`${gn(r.who)} ${zl0(r.left)}`).join(', ')}.`;
  /* same look as a category card (Mati 23.11): pastel, ▸, the name in capitals, a pill, the amounts in columns like PLAN / WYDANO */
  const pk=bads.length?'over':tight.length?'near':'ok',hue=bads.length?350:tight.length?40:155,stTxt=bads.length?'⚠️<span class="pt"> zabraknie</span>':tight.length?'🟡<span class="pt"> na styk</span>':'✅<span class="pt"> starczy</span>',
    one2=bads.length||tight.length?one.replace(/^(⚠️|🟡) /,''):'Wszystkim starczy do końca miesiąca.';
  return`<section class="chart pbud pbcat" id="pbud" style="${pastel(hue)}"><details class="pbw"${S.infoOpen?.pbudw?' open':''} ontoggle="infoTog('pbudw',this.open)"><summary class="ch"><div class="r1"><span class="nm ct"><span class="chev"></span><span class="cico">👥</span><b>CZY STARCZY?</b></span><span class="pill ${pk}">${stTxt}</span></div>
    <div class="trio pbtrio">${R.map(r=>`<span><em>${esc(r.who)}</em><b class="num ${pbudSt(r).k=='bad'?'t-exp':''}">${sg(r.left)}</b></span>`).join('')}</div><div class="smsg ${pk=='ok'?'':pk} pbone">${esc(one2)}</div></summary><div class="pbin"><span class="mini">${live?'ile zostanie każdemu na koniec miesiąca: to, co jest teraz na kontach, plus to, co jeszcze wpłynie i wyjdzie według planu':'od przewidywanego stanu kont na koniec poprzedniego miesiąca, według planu'} · stuknij osobę, żeby zobaczyć więcej</span>${rows}
    ${infoH('pbud',`<b>Na kontach</b>: konta bieżące i subkonta w złotych (bez subkonta kopert na wydatki roczne).<br><b>Jeszcze wpłynie</b>: pensje, których w tym miesiącu jeszcze nie było (kwota ostatniej wypłaty, w zwykłym dniu wypłaty), przychody stałe i stałe przelewy od innych, których jeszcze nie było.<br><b>Jeszcze wyjdzie</b>: opłaty stałe jeszcze nieodhaczone – temu, z czyjego konta schodzą; reszta planu każdej pozycji według „Płaci” (z „?” = podpowiedź z ostatnich 3 miesięcy) minus to, co ta osoba już na nią wydała ze swoich kont; stałe przelewy, których jeszcze nie było (na wspólne, do drugiej osoby, na oszczędności).<br><b>Kolory</b>: ✅ powyżej ${zl0(PBUD_TIGHT)}, 🟡 na styk – mniej niż ${zl0(PBUD_TIGHT)} w którymś dniu, ⚠️ poniżej zera (wtedy też punkt w 🔔 Na dziś). Zapasu z kaskady nadwyżek tu nie odejmuję – to prawdziwe kwoty.<br><b>Część planu</b>: ile z planu przypada na daną osobę (albo wspólne konta) według „Płaci” i ile już na to poszło z jej kont; ▲ = pozycje ponad tę część. Jeśli zapłacisz swoją kartą za coś wspólnego (albo za część drugiej osoby), ta kwota pomniejsza to, co wspólnym zostało do wydania, a 💡 podpowiada, że można ją sobie oddać – nic nie przelewa się samo.<br><b>Najmniej</b>: dzień, w którym na kontach będzie najmniej – wydatki z planu rozłożone równo na dni, opłaty i wypłaty w swoich dniach.`)}</div></details></section>`}
