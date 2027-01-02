import {onAuthStateChanged,signInWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {doc,collection,onSnapshot,setDoc,getDoc,waitForPendingWrites} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {catIcon,catsEmpty,mountCats} from './art.js';
import {scene} from './cats.js';
import {CELEBRATE,NEWS_V,kotki} from './guide.js';
import {hbarsH} from './charts.js';
import {HUES,OWN,OWN_COL,SEASON,catHue,pastel,seed,tint} from './data.js';
import {IICON,limitOf,paidInYear,wrapOf,intOf,intLabel} from './inv.js';
import {saveSplitP} from './today.js';
import {yearBody,yearStats} from './report.js';
import {cushionP,findSumP,avgActuals,actuals,agg,balance,cleanCat,liveOf,status,subsMap,savFlow,savIds,firstYm,planOf,yearPlanOf,yearSubs,fixedTwin,fixedPlanGap,fixedWho,ownerOf,payAuto,untilOf,goalStat} from './logic.js';
import {$,MN,MNG,addDays,addMonths,clone,daysIn,esc,f2,fmtIn,ls,sleep,td,zl,zl0,money,curSym,fxPlus,fxTxt,priv,plu,dmy} from './util.js';
import {toTop,infoH,infoTog,auth,fdb,applySeason,DEMO,S,catL,greetH,showTour,showNews,maybeIntro,askBirth,celebrate,coinSum,editRound,setKotki,toast,err,ask,CUR,accCur,isP,am,fxOf,fxSmall,stripFx,accOpts,H,MARKET,DEBTS,HOLD,SLIPS,MC,PLC,GOALS,w,merge,fromDoc,saveCfg,saveCat,liveById,putTxs} from './core.js';
import {catColor,refundsOf,setType,updCoin,updGoal,updFx,updSave,autoWho,closePick,RMETA,phMeterH,openTx,docsOpen,closeSheet,saveTx,delTx,markRefund,wireSheet} from './sheet.js';
import {inPool,restoreGoal,subTx,payChipH,setPay,pbudH,lockWho,askWhoLock,editInt,setPlan,planToFixed,fixPlan,copyPlan,addAcc,editAcc,addSub,subMenu,hideSub,editCat,addCat,ACCTAB,setAccTab,moveAcc,moveCat,lookApply,setHide,setLook,lookH,setWho,fixedPaid,editFixed,toggleFixed,invAccStats,goalOwner,poolNow,goalProgress,editGoal,allocGoal,setSavTarget,setSub,recAccs,setRecScope,openRecon,closeRecon,recSum,applyRecon,addSavAcc,editSavAcc,exportJson,META,importFile,amtQuery,txMatches,txRowH,txListH,setQ,setF,clearF,togF} from './actions.js';
import {segL,fixSegH,setFixSub,setFixWho,setPayView,payH,fixYearH,deletedH,restoreTx,changesH,siriHelp,widgetHelp,payHelp,ulgaInfo,editInc,openSlip,closeSlip,slipCalc,slipRow,slipCopy,slipSuggest,slipNetto,slipReal,slipH,saveSlip,delSlip,pensLinkH,linkInc,openSubs,subKeep,subEdit,subDrop} from './salary.js';
import {intMini,intCardH,bookInt,addTerm,accById,instsOf,matH,openInst,closeInst,instPageH,editInst,addLot,setPrice,setUnits,bondRatesDlg,saveInstVal,openValues,valuesH,saveValues,autoValH,saveAutoVal,limitPropH,acceptLimits,limitsH,editLimits,setGain,gainH,fireH,odloz,yearH,setYearAcc,editYear,payYear} from './savings.js';
import {editMeter,meterRead,meterHist} from './meters.js';
import {forecastH} from './forecast.js';
import {debtSum,setAccView,accSegH,debtsH,editDebt,forRet,forOff,accEnv,envMove,envFill,payoffDebt,setDebtLeft,lentBack,moveLent,toPlanH,fillAvg,projectsH,editProj,openProj,closeProj,projPageH,editRem,doneRem,petRems,cascadeH,setCascade} from './debts.js';
import {anaFull,setAnaMode,exportCsv,wrapped,anaMonth,anaYear} from './analysis.js';
import {payShared,joinShared,editShared,shTx,shLink,sharedRowH,joinSharedH,newSharedH} from './shared.js';
import {checkPush,enablePush,disablePush,shareDemo,demoCardH,pushCardH,runGo,goFromHash,todayGo,ignoreCheck,showToday,updToday,wireToday} from './todayui.js';
import {openClose,closeClose,closeLinkH,closePageH,reconOk,closeStep,closePlan,closeRecAll} from './close.js';
import {use,useScreen,openUsage,wireUsage} from './usage.js';
import {allocH,etfCardH,advGrp,pickCls,newCls,editAsset,advCardH,ankPageH,planPageH,openAnk,openPlan,closeAdv,ankSet,ankTog,ankGo,approvePlan,editPlan,toggleAnkW,advTile,advClose,openWhere,calcWhere,wherePageH,setBondM,saveAdvice,delAdvice,advFixed,openGoals,goalsPageH,setRentPrice,openSand,sandPageH,sandCalc,saveWish,wishSet} from './advisorui.js';
import {assetsP} from './advisor.js';

wireSheet();wireToday();wireUsage();
/* 🔢 the app version on this phone = the newest offline copy (sw.js CACHE) – shown in ⚙️ → Bezpieczeństwo → Diagnostyka */
if(!DEMO&&window.caches)caches.keys().then(k=>{const v=k.map(x=>+(/^budzet-mw-v(\d+)$/.exec(x)||[])[1]||0).sort((a,b)=>b-a)[0];S.appVer=v?'v'+v:'—';document.querySelectorAll('.appver').forEach(e=>e.textContent=S.appVer)}).catch(()=>{});document.fonts?.ready?.then(()=>{if(S.cfg)fitNums()});
/* 💾 ask the phone to keep this app's data for good (an entry made offline and not yet sent can't be cleared away); the answer is in Diagnostyka */
if(!DEMO&&navigator.storage?.persisted)navigator.storage.persisted().then(p=>p||(navigator.storage.persist?navigator.storage.persist():false)).then(p=>{S.persist=p?'trwała ✓':'zwykła'}).catch(()=>{S.persist='nieznana'}).then(()=>document.querySelectorAll('.persist').forEach(e=>e.textContent=S.persist));
let seeding=false;

/* ---------- render ---------- */
export const accN=id=>S.cfg.accs.find(a=>a.id===id)?.name||'?';
/* 💰 an account that collects money for paying off liabilities: what of it is for which one, the rest is free */
const saveInH=id=>{const s=saveSplitP(S.cfg,liveOf(S.tx),S.debts,id,td(),S.goals);if(!s.sum)return'';
  const P=[...s.L.filter(x=>x.saved).map(x=>`🔻 ${esc(x.d.name)} ${zl0(x.saved)}`),...s.G.filter(x=>x.alloc).map(x=>`🎯 ${esc(x.g.name)} ${zl0(x.alloc)}`)];
  return`<div class="mini svin">💰 w kopertach: ${P.join(' · ')} · <b class="${s.free<0?'t-exp':''}">wolne ${zl0(s.free)}</b></div>`};
const barH=st=>st.pct===null?'<div class="bar"></div>':`<div class="bar ${st.k}"><i style="width:${Math.min(100,Math.max(0,st.pct)).toFixed(1)}%"></i></div>`;
function trioH(type,name,plan,act,planInput,fx,pay){const st=status(type,plan,act);
  return`<div class="r1">${name}<span class="pill ${st.k}">${esc(st.txt)}</span></div><div class="trio${pay?' t3':''}"><span><em>Plan</em>${planInput||`<b>${zl(plan)}</b>`}</span><span><em>${type=='inc'?'Wpłynęło':'Wydano'}</em><b>${zl(act)}</b>${fx?`<small class="fxs">${fx.startsWith('−')?'':'+ '}${esc(fx)}</small>`:''}</span>${pay?`<span class="tpay"><em>Płaci</em>${pay}</span>`:''}</div>${barH(st)}${st.msg?`<div class="smsg ${st.k}">${esc(st.msg)}</div>`:''}`}
/* tap on "Na kontach": current accounts split by person */
/* „Na kontach ›” → 👛 Konta (who has what is shown there, in „Czyj majątek”) */
function showWealth(){S.accView='acc';goTab('acc')}
function setBF(k){S.bf=k;render()}
/* long amounts get a smaller font instead of being cut („14 109,1…”); a long month name gets shortened on narrow phones */
/* a big number must fit its tile whole – even 1 px too wide was cut with „…” (A++, the Nunito font loading later) */
/* ⚡ no layout per tile: one reading pass for all tiles, the size computed from how much is missing, one writing pass, then a check
   (before: write → read → write… for every tile, each read re-laid the whole page out – about half of every render) */
function fitNums(){const E=[...document.querySelectorAll('#app .kpi .v,#app .worth .v')],L=$('mlabel');
  for(const e of E)if(e.style.fontSize)e.style.fontSize='';
  const need=e=>{const r=e.getBoundingClientRect();let w=Math.max(e.scrollWidth,0);for(const c of e.children)w=Math.max(w,c.getBoundingClientRect().right-r.left);return w>e.clientWidth+0.5?w:0};
  let todo=E.map(e=>({e,fs:0}));const lab=L&&L.dataset.short&&L.scrollWidth>L.clientWidth+1;
  for(let n=0;n<4&&todo.length;n++){
    const over=todo.map(x=>({...x,w:need(x.e)})).filter(x=>x.w&&(!x.fs||x.fs>14));
    for(const x of over){if(!x.fs)x.fs=parseFloat(getComputedStyle(x.e).fontSize)}
    for(const x of over){const cw=x.e.clientWidth;x.fs=Math.max(14,n?x.fs-1.5:Math.floor(x.fs*cw/x.w*2)/2);x.e.style.fontSize=x.fs+'px'}
    todo=over.filter(x=>x.fs>14)}
  if(lab)L.textContent=L.dataset.short}
/* 💰 Majątek = 🐷 Oszczędności + 👛 Konta */
const majSegH=()=>`<div class="seg seg2 majseg">${[['sav','🐷 Oszczędności'],['acc','👛 Konta']].map(([k,l])=>`<button aria-pressed="${S.tab==k}" onclick="${k=='acc'?"S.accView='acc';":''}goTab('${k}')">${segL(l)}</button>`).join('')}</div>`;
function setAccSub(k){S.accSub=k;toTop();render()}

/* ⚡ changes from Firestore (several collections, a local write and then the server's confirmation) are drawn once per frame;
   render() itself stays immediate – code that calls it reads the screen right after */
let rq=0;const renderSoon=()=>{if(!rq)rq=requestAnimationFrame(()=>{rq=0;render()})};
export function render(){if(rq){cancelAnimationFrame(rq);rq=0}
  const tabOf=S.tab=='sav'||S.tab=='acc'?'maj':S.tab=='ana'?'dash':S.tab;document.querySelectorAll('.tabs [data-tab]').forEach(b=>{if(b.dataset.tab==tabOf)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(S.tab=='set')$('gearBtn').setAttribute('aria-current','page');else $('gearBtn').removeAttribute('aria-current');
  document.body.classList.toggle('w-theme',S.who=='Wercia');document.body.dataset.tab=S.tab;lookApply();
  const[y,m]=S.ym.split('-').map(Number);applySeason();$('mlabel').textContent=S.tab=='ana'&&S.ana=='y'?'Rok '+y:SEASON[m-1][2]+' '+MN[m-1]+' '+y;$('mlabel').dataset.short=S.tab=='ana'&&S.ana=='y'?'':SEASON[m-1][2]+' '+MN[m-1].slice(0,3)+' '+y;
  if(!S.cfg)return;
  const ae=document.activeElement;if(ae&&ae.tagName=='INPUT'&&$('app').contains(ae)){S.pend=true;return}S.pend=false;
  /* pl = the plan used everywhere (typed + 📅 yearly expenses due this month); plS = only what was typed (the input fields) */
  const tx=liveOf(S.tx),end=S.ym+'-32',start=S.ym+'-00',plS=S.plans[S.ym]||{},pl=planOf(S.cfg,S.plans,tx,S.ym),act=actuals(S.cfg,tx,S.ym),FX=agg(S.cfg,tx,S.ym).fx;
  const sum=(ty,f)=>S.cfg.cats.filter(c=>c.type==ty).reduce((a,c)=>a+c.subs.reduce((b,s)=>b+f(s),0),0);
  const inc=sum('inc',s=>act[s.id]||0),exp=sum('exp',s=>act[s.id]||0),pinc=sum('inc',s=>pl[s.id]||0),pexp=sum('exp',s=>pl[s.id]||0);
  const tot=g=>S.cfg.accs.filter(a=>a.grp==g&&isP(a)).reduce((a,c)=>a+balance(S.cfg,tx,c.id,end),0),totFx=g=>fxOf(S.cfg.accs.filter(a=>a.grp==g),a=>balance(S.cfg,tx,a.id,end));
  /* savings = savings accounts + money put into investments, at a given date; change over the shown month */
  const savAt=before=>S.cfg.accs.filter(a=>(a.grp=='sav'||a.grp=='inv')&&isP(a)).reduce((a,c)=>a+balance(S.cfg,tx,c.id,before),0);
  const savEnd=savAt(end),savDelta=savEnd-savAt(start);
  /* 🐷 put aside = money moved in (not price changes of investments – those are „gain”) */
  const SVI=savIds(S.cfg),flowM=savFlow(S.cfg,tx,SVI,S.ym),tg=S.savTarget||0;
  const trendH=d=>d>0?`<span class="trend up" title="Przybyło w tym miesiącu">▲ +${zl0(d)}</span>`:d<0?`<span class="trend down" title="Ubyło w tym miesiącu">▼ −${zl0(-d)}</span>`:'';
  const pct=(a,p)=>p?' · <span style="white-space:nowrap">'+Math.round(a/p*100)+'% planu</span>':'';
  let h='';

  if(S.tab=='dash'&&S.proj)h+=projPageH();
  else if(S.tab=='dash'&&S.close)h+=closePageH();
  else if(S.tab=='dash'){
    setTimeout(autoPlan,0);const AVG=avgActuals(S.cfg,tx,S.ym,3).avg,YS=yearSubs(S.cfg),YP=yearPlanOf(S.cfg,tx,S.ym).items,PA=payAuto(S.cfg,tx,S.ym);
    /* 🔔 to-dos and warnings (payments, closing the month, envelopes, backup, plan) are only in „Na dziś” – the cats only greet */
    if(S.ym==td().slice(0,7))h+=greetH(S.cfg,S.tx);
    h+=`<div class="kpis">
      <div class="kpi k-em"><div class="l">Przychody</div><div class="v num">${zl(inc)}${fxSmall(FX.inc)}</div><div class="s">plan ${zl0(pinc)}${pct(inc,pinc)}</div></div>
      <div class="kpi k-ro"><div class="l">Wydatki</div><div class="v num">${zl(exp)}${fxSmall(FX.exp)}</div><div class="s">plan ${zl0(pexp)}${pct(exp,pexp)}</div></div>
      <div class="kpi k-sk"><div class="l">Bilans miesiąca</div><div class="v num">${zl(inc-exp)}</div><div class="s">plan ${zl0(pinc-pexp)}</div></div>
      <button class="kpi k-in kbtn" onclick="showWealth()" aria-label="Na kontach – pokaż konta"><div class="l">Na kontach ›</div><div class="v num">${zl(tot('cur'))}${fxSmall(totFx('cur'))}</div><div class="s">${S.cfg.accs.some(a=>a.grp=='sub')?`subkonta ${zl0(tot('sub'))}${fxPlus(totFx('sub'))} · `:''}oszczędności ${zl0(savEnd)}</div>${savDelta?`<div class="tr">${trendH(savDelta)}</div>`:''}</button></div>`;
    {const on=agg(S.cfg,tx,S.ym).once;if(on>0)h+=`<div class="note once">🔸 W wydatkach <b class="num">${zl(on)}</b> jednorazowych zakupów
      · zwykły miesiąc <b class="num">${zl(exp-on)}</b> – średnie i podpowiedzi liczą się bez nich.</div>`}
    if(flowM.flow||flowM.gain||tg)h+=`<button class="alert info savl" onclick="goTab('sav')"><b>🐷 Odłożone w tym miesiącu: <span class="num ${flowM.flow<0?'t-exp':''}">${flowM.flow>0?'+':''}${zl(flowM.flow)}</span>${tg?` z ${zl0(tg)}`:''}</b><span class="mini">wpłaty na oszczędności i inwestycje${tg?` · ${Math.max(0,Math.round(flowM.flow/tg*100))}% celu`:''}${flowM.gain?` · inwestycje ${flowM.gain>0?'zarobiły':'straciły'} ${zl0(Math.abs(flowM.gain))}`:''}</span></button>`;
    h+=`<button class="anabtn" onclick="goTab('ana')"><span>📈</span><b>Analiza</b><small>wykresy, podsumowanie, Mati ↔ Wercia</small><i>›</i></button>`;
    /* filter: everything / positions over plan (incl. spending without a plan) / positions with no plan */
    const BF=S.bf,stOf=(c,s)=>status(c.type,pl[s.id]||0,act[s.id]||0);
    const isE=s=>!(pl[s.id]||0)&&!(act[s.id]||0)&&!fxTxt(FX.sub[s.id]);
    /* 🙈 hidden positions / categories are left out – unless they have a plan or spending this month (sums must always add up) */
    const VC=S.cfg.cats.map((c,i)=>({...c,_i:i,subs:c.subs.filter(s=>!(s.hidden||c.hidden)||!isE(s))})).filter(c=>!c.hidden||c.subs.length);
    const keep=(c,s)=>BF=='all'||(BF=='over'?c.type=='exp'&&stOf(c,s).k=='over':!(pl[s.id]||0));
    const nOver=VC.reduce((a,c)=>a+c.subs.filter(s=>c.type=='exp'&&stOf(c,s).k=='over').length,0),nNo=VC.reduce((a,c)=>a+c.subs.filter(s=>!(pl[s.id]||0)).length,0);
    /* planning a later month: hints here; for the current month they are in 🔔 „Na dziś” (planTodo in todayui.js) */
    const later=S.ym>td().slice(0,7);if(later)h+=toPlanH();
    /* 📌 the plan of a position lower than its fixed payments – it would be „over plan” every month */
    const GAP=S.ym>=td().slice(0,7)?fixedPlanGap(S.cfg,pl).filter(x=>!x.sub.hidden&&!x.sub.cat.hidden):[],gapOf=Object.fromEntries(GAP.map(x=>[x.sub.id,x]));
    if(GAP.length&&later)h+=`<div class="note">📌 <b>Plan niższy niż opłaty stałe:</b> ${GAP.map(x=>`${esc(x.sub.name)} – plan ${zl0(x.plan)}, opłaty stałe ${zl0(x.fix)}`).join(' · ')}.<br><button class="btn sm primary" style="margin-top:6px" onclick="planToFixed()">Podnieś plan do opłat stałych</button></div>`;
    h+=`<div class="seg seg3 bfilt">${[['all','Wszystko'],['over','▲ Ponad plan'+(nOver?` (${nOver})`:'')],['none','Bez planu'+(nNo?` (${nNo})`:'')]].map(([k,l])=>`<button aria-pressed="${BF==k}" onclick="setBF('${k}')">${l}</button>`).join('')}</div>`;
    let shownCats=VC.map(c=>({c,i:c._i,subs:c.subs.filter(s=>keep(c,s))})).filter(x=>BF=='all'||x.subs.length);
    const anyData=shownCats.some(x=>!x.c.subs.every(isE)),emptyCats=BF=='all'&&anyData?shownCats.filter(x=>x.c.subs.every(isE)&&!S.showCat[x.c.id]):[];
    if(BF=='all'){shownCats=shownCats.filter(x=>!emptyCats.includes(x));if(anyData)shownCats.forEach(x=>{x.hid=S.showEmpty[x.c.id]||x.c.subs.every(isE)?0:x.subs.filter(isE).length;if(x.hid)x.subs=x.subs.filter(s=>!isE(s))})}
    if(!shownCats.length)h+=BF=='over'?catsEmpty('🎉 W tym miesiącu nic nie przekroczyło planu.',1,'happy'):catsEmpty('💚 Każda pozycja ma już swój plan.',1,'ivoHappy');
    h+=shownCats.map(({c,i,subs,hid})=>{const pa=c.subs.reduce((a,s)=>a+(pl[s.id]||0),0),ac=c.subs.reduce((a,s)=>a+(act[s.id]||0),0),o=BF=='all'?S.open[c.id]:!S.fold[c.id];
      const cfx=fxTxt(FX.cat[c.id]);
      return`<section class="cat${status(c.type,pa,ac).k=='zero'&&!cfx?' dim':''}" style="${pastel(catHue(c,i))}"><button class="ch" onclick="tog('${c.id}')" aria-expanded="${!!o}">${trioH(c.type,`<span class="nm"><span class="chev">${o?'▾':'▸'}</span><span class="cico">${catIcon(c)}</span>${esc(catL(c))}</span>`,pa,ac,'',cfx)}</button>`+
        (o?subs.map(s=>{const a=act[s.id]||0,p=pl[s.id]||0,ps=plS[s.id]||0,sfx=fxTxt(FX.sub[s.id]),yi=YP.filter(x=>x.it.sub==s.id);
          return`<div class="sub${status(c.type,p,a).k=='zero'&&!sfx?' dim':''}">${trioH(c.type,`<button class="n subln" onclick="subTx('${s.id}')" aria-label="Wpisy: ${esc(s.name)}">${esc(s.name)}<i>›</i></button>`,p,a,`<input class="planin" value="${fmtIn(ps)}" placeholder="${AVG[s.id]&&!ps&&!YS.has(s.id)?fmtIn(Math.ceil(AVG[s.id]/1000)*1000):'0'}" inputmode="decimal" aria-label="Plan: ${esc(s.name)}" onchange="setPlan('${s.id}',this.value)">`,sfx,c.type=='exp'&&S.ym>=td().slice(0,7)?payChipH(s,S.ym,p,PA):'')}${yi.length?`<div class="mini">📅 do planu doliczone: ${yi.map(x=>`${esc(x.it.name)} ${zl(x.amt)}`).join(' · ')} (wydatek roczny)</div>`:''}${gapOf[s.id]?`<div class="mini t-exp">📌 opłaty stałe w tej pozycji: ${zl(gapOf[s.id].fix)} – więcej niż plan</div>`:''}</div>`}).join('')+(hid?`<button class="submore" onclick="showEmpty('${c.id}')">＋ ${hid} ${plu(hid,'pusta pozycja','puste pozycje','pustych pozycji')} ›</button>`:BF=='all'&&S.showEmpty[c.id]&&c.subs.some(isE)?`<button class="submore" onclick="showEmpty('${c.id}')">− schowaj puste</button>`:''):'')+`</section>`}).join('');
    if(emptyCats.length)h+=`<div class="emptycats"><span class="mini">Puste w tym miesiącu:</span>${emptyCats.map(({c})=>`<button class="chip" onclick="showCat('${c.id}')">${catIcon(c)} ${esc(cleanCat(c.name).charAt(0)+cleanCat(c.name).slice(1).toLowerCase())}</button>`).join('')}</div>`;
    /* 👥 „Czy starczy?” – the month of each person by the plan (at the bottom: looked at while planning, not every day) */
    if(S.ym>=td().slice(0,7))h+=pbudH(S.ym);
    /* „Skopiuj plan” only when this month has no plan yet (a month with a plan is copied by itself – autoPlan) */
    {const cp=Object.values(plS).some(v=>v)?'':`<button class="btn sm" onclick="copyPlan()">Skopiuj plan z poprzedniego miesiąca</button>`,cl=closeLinkH();if(cp||cl)h+=`<div class="btns" style="justify-content:center">${cp}${cl}</div>`}
    h+=projectsH()}

  else if(S.tab=='tx'){
    const F=S.f,fc=F.cat&&S.cfg.cats.find(c=>c.id==F.cat),sel=(k,opts,st='')=>`<select aria-label="${k}" onchange="setF('${k}',this.value)"${st?` style="${st}"`:''}>${opts.map(o=>o.group?`<optgroup label="${esc(o.group)}">${o.items.map(i=>`<option value="${esc(i[0])}"${F[k]==i[0]?' selected':''}>${esc(i[1])}</option>`).join('')}</optgroup>`:`<option value="${esc(o[0])}"${F[k]==o[0]?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
    const active=F.q||F.type||F.who||F.acc||F.cat||F.scope!='m',nF=[F.type,F.who,F.acc,F.cat].filter(Boolean).length,fo=S.fShown=S.fOpen??!!nF;
    /* the search and the period stay on top; kind / person / account / category are under one „Filtry” button (open when used) */
    h+=`<div class="filters"><input id="fq" type="search" enterkeyhint="search" placeholder="🔍 Szukaj, np. Biedronka albo >200" value="${esc(F.q)}" oninput="setQ(this.value)" autocomplete="off">
      <div class="frow ftop">${sel('scope',[['m','Ten miesiąc'],['y','Cały rok '+S.ym.slice(0,4)],['a','Wszystko']])}<button class="fbtn" aria-expanded="${fo}" aria-pressed="${!!nF}" onclick="togF()">⚙️ Filtry${nF?` (${nF})`:''} ${fo?'▴':'▾'}</button></div>
      ${fo?`<div class="frow">${sel('type',[['','Wszystkie rodzaje'],['exp','Wydatki'],['inc','Przychody'],['tr','Przelewy'],['adj','Wyrównania']])}${sel('who',[['','Wszyscy'],['Mati','Mati'],['Wercia','Wercia']])}${sel('acc',[['','Wszystkie konta'],...accOpts()])}${sel('cat',[['','Wszystkie kategorie'],...S.cfg.cats.map(c=>[c.id,catL(c)])],fc?catColor(fc)+';background:var(--c);color:var(--c3);border-color:var(--c4);font-weight:700':'')}</div>`:''}
      ${active?`<button class="btn sm" style="align-self:flex-start" onclick="clearF()">✕ Wyczyść filtry</button>`:''}</div><div id="txlist">${txListH()}</div>`}

  else if(S.tab=='ana'&&S.report)h+=`<div class="r1 noprint"><button class="btn sm" onclick="closeReport()">‹ Analiza</button><button class="btn sm primary" onclick="window.print()">🖨️ Zapisz jako PDF / drukuj</button></div>
    <div class="mini noprint">Na telefonie: „Zapisz jako PDF” otwiera okno drukowania – wybierz „Zapisz jako PDF” albo udostępnij plik.</div>
    <div class="report">${yearBody(yearStats({cfg:S.cfg,tx,hraw:S.hraw},S.report,td()),new URL('./',location.href).href.replace(/demo\/$/,''))}</div>`;
  else if(S.tab=='ana'){
    h+=`<button class="btn sm" style="align-self:flex-start" onclick="goTab('dash')">‹ Budżet</button>`;
    h+=`<div class="r1" style="gap:8px;flex-wrap:wrap;justify-content:center"><div class="seg">${[['m','Miesiąc'],['y','Rok']].map(([k,l])=>`<button aria-pressed="${S.ana==k}" onclick="setAna('${k}')">${l}</button>`).join('')}</div><div class="seg">${[['basic','Podstawowa'],['full','Pełna']].map(([k,l])=>`<button aria-pressed="${(anaFull()?'full':'basic')==k}" onclick="setAnaMode('${k}')">${l}</button>`).join('')}</div></div>`;
    if(S.ana=='y')h+=`<button class="anabtn" onclick="openReport('${S.ym.slice(0,4)}')"><span>🖨️</span><b>Podsumowanie roku ${S.ym.slice(0,4)}</b><small>jedna strona do zapisania jako PDF albo wydruku</small><i>›</i></button>`;
    h+=S.ana=='y'?anaYear({cfg:S.cfg,tx,ym:S.ym,savAt,full:anaFull()}):anaMonth({cfg:S.cfg,tx,ym:S.ym,full:anaFull()})}

  else if(S.tab=='fix'&&S.slip)h+=slipH();
  else if(S.tab=='fix'&&S.fixSub=='pay')h+=fixSegH()+payH();
  else if(S.tab=='fix'&&(S.fixSub=='year'||S.fixSub=='rem'))h+=fixSegH()+yearH();
  else if(S.tab=='fix'){
    /* 👥 whose: Wszystkie / Mati / Wercia / Wspólne (fixedWho – „Dotyczy” or the account's owner), the last choice remembered on this phone */
    if(S.fixWho==null)S.fixWho=ls.get('mw_fixwho')||'all';const fw=['Mati','Wercia','Wspólne'].includes(S.fixWho)?S.fixWho:'all',allF=S.cfg.fixed||[];
    const mine=(f,k)=>f.goal||fixedWho(S.cfg,f)==k; /* 👥 a shared goal is everybody's */
    const whoSeg=!allF.length?'':`<div class="seg seg4">${[['all','Wszystkie'],['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']].map(([k,l])=>`<button aria-pressed="${fw==k}"${k=='Wercia'?' class="wbtn"':''} onclick="setFixWho('${k}')">${l}${k!='all'?` <small>${allF.filter(f=>mine(f,k)).length}</small>`:''}</button>`).join('')}</div>`;
    h+=fixSegH()+whoSeg+pensLinkH();
    const isCur=td().startsWith(S.ym),today=+td().slice(8),all=allF.filter(f=>fw=='all'||mine(f,fw)).sort((a,b)=>(+a.day)-(+b.day)||a.name.localeCompare(b.name,'pl'));
    const row=(f,paid)=>{const inc=f.kind=='inc',late=!paid&&isCur&&today>Math.min(+f.day,daysIn(S.ym)),tw=!paid&&!inc&&f.kind!='tr'?fixedTwin(S.cfg,liveOf(S.tx),f,S.ym):null;
      const ppk=paid&&inc?liveOf(S.tx).filter(t=>t.ppkOf===paid.id):[];
      return`<div class="fx ${paid?'done':''}"><button class="box${paid&&S.justChecked==f.id?' pop':''}" role="checkbox" aria-checked="${!!paid}" aria-label="${esc(f.name)}" onclick="toggleFixed('${f.id}')">${paid?'✓':''}</button><button class="info" onclick="editFixed('${f.id}')"><b>${esc(f.name)}</b><span class="mini">${paid?(inc?'wpłynęło ':'zapłacono ')+paid.date.slice(8)+'.'+paid.date.slice(5,7)+' · '+esc(accN(paid.acc))+(ppk.length?' · PPK '+zl0(ppk.reduce((a,t)=>a+t.amount,0)):''):(tw?`<span class="t-inc">💡 jest podobny wpis z ${tw.date.slice(8)}.${tw.date.slice(5,7)} – stuknij kwadracik, żeby połączyć</span> · `:late?`<span class="late">${inc?'czeka na odhaczenie':'po terminie'}</span> · `:'')+(inc?'zwykle do ':'termin do ')+f.day+'. · '+esc(accN(f.acc))+(f.kind=='tr'?' → '+esc(accN(f.to)):'')+(inc&&f.ppk?' · z PPK':'')}${f.until&&!inc?(u=>` · <span class="${u<addDays(td(),62)?'late':''}">📄 umowa do ${dmy(u)}${f.renew=='y'?' (sama się przedłuża)':''}</span>`)(untilOf(f,td())):''}${f.trial&&!inc&&f.trial>=td()?` · <span class="late">⏳ za darmo do ${dmy(f.trial)}</span>`:''}${f.docs?.length?` · 📎 ${f.docs.length}`:''}</span></button><span class="num ${inc?'t-inc':''}">${paid?am(paid.amount,paid.acc):inc&&f.vary?'—':(inc?'~':'')+am(f.amount,f.acc)}</span></div>`};
    const block=(kind)=>{const fx=all.filter(f=>(f.kind||'exp')==kind),inc=kind=='inc',trf=kind=='tr';if(!fx.length&&fw!='all')return'';
      /* no fixed income (rent etc.) – only a small button, not an empty section */
      if(inc&&!fx.length)return`<button class="btn sm" style="align-self:flex-start" onclick="editFixed(null,'inc')">📥 + Przychód stały (np. najem)</button>`;
      let x=`<div class="r1" style="padding:0 4px"><span class="h2" style="margin:0">${inc?'📥 Przychody stałe':trf?'🔁 Stałe przelewy':'📤 Opłaty stałe'}</span><button class="btn sm dark" onclick="editFixed(null,'${kind}')">+ ${inc?'Przychód':trf?'Przelew':'Opłata'}</button></div>`;
      if(trf)x+=joinSharedH();
      if(!fx.length)return x+(trf?newSharedH():'')+`<div class="mini" style="padding:0 6px">${inc?'Np. najem mieszkania – co miesiąc odhaczysz, ile faktycznie wpłynęło. Pensje wpisujesz w 💼 Pensje.':trf?'Np. 500 zł co miesiąc na oszczędności albo zrzutka na konto wspólne – odhaczasz, gdy przelew wyjdzie.':'Dodaj np. czynsz, prąd albo Spotify – co miesiąc odhaczysz je na liście.'}</div>`;
      const rows=fx.map(f=>{const st=f.goal?goalStat(S.cfg,liveOf(S.tx),f,S.ym):null;return{f,st,paid:st?st.done:fixedPaid(f.id,S.ym)}}),done=rows.filter(r=>r.paid),left=rows.filter(r=>!r.paid);
      const sumDone=rows.reduce((a,r)=>a+(r.st?r.st.sum:r.paid?r.paid.amount:0),0),sumLeft=left.reduce((a,r)=>a+(r.st?r.st.miss:r.f.vary?0:r.f.amount),0);
      x+=`<div class="prog"><div class="r1"><b>${inc?'Wpłynęło':trf?'Przelane':'Zapłacone'} ${done.length} z ${rows.length}</b><span class="num">${zl(sumDone)}</span></div><div class="bar"><i style="width:${(done.length/rows.length*100).toFixed(1)}%;background:#86efac"></i></div><div class="mini">${done.length==rows.length?`<b class="t-inc">✓ ${inc?'wszystko wpłynęło':trf?'wszystko przelane':'wszystko zapłacone'}</b>`:`${inc?'Jeszcze oczekiwane: ok. ':'Zostało do zapłaty: '}<b class="num" style="color:var(--fg)">${zl(sumLeft)}</b>`}</div></div>`;
      return x+`<div class="list">${rows.map(r=>r.st?sharedRowH(r.f,r.st):row(r.f,r.paid)).join('')}</div>`+(trf?newSharedH():'')};
    if(!all.length&&fw!='all'&&allF.length)h+=`<div class="empty">${fw=='Wspólne'?'Nie ma wspólnych opłat ani przelewów stałych':'Nie ma opłat ani przelewów '+(fw=='Mati'?'Matiego':'Werci')} – stuknij „Wszystkie”, żeby zobaczyć resztę.</div>`;
    else if(!all.length)h+=catsEmpty('Dodaj opłaty stałe (np. czynsz, prąd, Spotify) i stałe przelewy.<br>Co miesiąc odhaczysz je na liście, a wpisy same trafią do rejestru. Pensje są w 💼 Pensje.',0,'bell');
    /* payments first (the most used), fixed income (rent) at the end */
    h+=block('exp')+fixYearH(all)+block('tr')+block('inc');
    h+=`<div class="mini" style="text-align:center">Stuknij kwadracik, żeby odhaczyć. Stuknij nazwę, żeby zmienić.</div>`}

  else if(S.tab=='sav'){
    const tom=addDays(td(),1),SV=a=>(a.grp=='sav'||a.grp=='inv');
    const shown=a=>SV(a)&&(!a.archived||balance(S.cfg,tx,a.id,end)||balance(S.cfg,tx,a.id,start));
    if(!['all',...OWN].includes(S.sub))S.sub='all';
    if(S.adv=='ank')h+=ankPageH();else if(S.adv=='plan')h+=planPageH();else if(S.adv=='where')h+=wherePageH();else if(S.adv=='goals')h+=goalsPageH();else if(S.adv=='sand')h+=sandPageH();else if(S.instAcc||S.values)h+=S.values?valuesH():instPageH();else{
    h+=majSegH()+`<div class="seg seg4">${[['all','Razem'],['Mati','Mati'],['Wercia','Wercia'],['Wspólne','Wspólne']].map(([k,l])=>`<button aria-pressed="${S.sub==k}"${k=='Wercia'?' class="wbtn"':''} onclick="setSub('${k}')">${l}${k=='Wercia'?' 🌸':''}</button>`).join('')}</div>`;
    const actH=o=>`<div class="g2"><button class="btn primary" onclick="odloz('${o}')">🐷 Odłóż</button><button class="btn" onclick="openValues()">📈 Aktualizuj wartości</button></div>`;
    const monthlySave=()=>{const cur=td().slice(0,7),first=firstYm(tx),d=[];for(let k=1;k<=6;k++){const m=addMonths(cur,-k);if(m<first)break;d.push(savFlow(S.cfg,tx,SVI,m).flow)}return d.length?Math.round(d.reduce((a,v)=>a+v,0)/d.length):Math.max(0,flowM.flow)};
    const ownFx=(o,before)=>fxOf(S.cfg.accs.filter(a=>SV(a)&&(!o||ownerOf(a)==o)),a=>balance(S.cfg,tx,a.id,before));
    const ownAt=(o,before)=>S.cfg.accs.filter(a=>SV(a)&&isP(a)&&ownerOf(a)==o).reduce((x,a)=>x+balance(S.cfg,tx,a.id,before),0);
    /* 🛟 the safety cushion: only savings accounts – IKE, IKZE, PPK and investments cannot be taken out quickly without a loss; a „Poduszka…” account is shown apart */
    const cushion=owner=>{const C=cushionP(S.cfg,tx,S.goals,{ym:td().slice(0,7),at:tom,owner}),{pool,inGoals,goalsAll,avgE,pod}=C;if(!(avgE>0))return'';
      const m=C.months,mp=pod?Math.max(0,balance(S.cfg,tx,pod.id,tom)/avgE):0,lvl=m<3?['bad','Warto ją powiększyć – zwykle radzi się mieć zapas na 3–6 miesięcy wydatków.']:m<6?['ok','Dobry poziom – zapas na 3–6 miesięcy to zalecane minimum.']:['ok','Bardzo bezpieczny poziom.'];
      return`<section class="chart"><div class="ct"><b>🛟 Poduszka bezpieczeństwa${owner?' – '+owner:''}</b><span class="mini">średnie wydatki domu: ${zl0(avgE)}/mies. (${C.n?'ostatnie '+C.n+' mies.':'ten miesiąc'})</span></div><div class="cush"><span class="num">${m.toFixed(1).replace('.',',')}</span><span>mies. życia bez przychodów</span></div><div class="gbar"><i style="width:${Math.min(100,m/6*100).toFixed(1)}%"></i></div><div class="mini ${lvl[0]=='bad'?'t-exp':''}">${lvl[1]}</div>
        ${infoH('pod'+(owner||''),`Liczę ${owner?'wspólne ':''}konta oszczędnościowe (${zl0(pool)})${inGoals?` minus pieniądze przydzielone do celów (${zl0(inGoals)}${goalsAll>inGoals?` – reszta celów, ${zl0(goalsAll-inGoals)}, leży na rachunkach inwestycyjnych`:''})`:goalsAll?` (cele, ${zl0(goalsAll)}, pokrywają rachunki inwestycyjne – poduszki nie zmniejszają)`:''} – bez IKE, IKZE, PPK i inwestycji, bo tych nie da się szybko wypłacić bez straty.${pod?` W tym „${esc(pod.name)}”: ${mp.toFixed(1).replace('.',',')} mies.`:''}`)}</section>`};
    const accRow=a=>{const e=balance(S.cfg,tx,a.id,end),s0=balance(S.cfg,tx,a.id,start),dlt=e-s0,inv=a.grp=='inv',wr=inv?wrapOf(a):'';let extra=inv?'':intMini(a,tx);
      if(wr=='ike'||wr=='ikze'){const y=td().slice(0,4),lim=limitOf(a,y,S.hraw?.limits),p=paidInYear(liveOf(S.tx),a.id,y);extra+=`<div class="mini">🛡️ ${wr.toUpperCase()} ${y}: wpłacono ${zl0(p)} z ${zl0(lim)}</div>`}
      if(inv){const st=invAccStats(S.cfg,tx,a.id,tom),ago=st.last?Math.floor((Date.now()-new Date(st.last+'T12:00:00'))/864e5):null;
        extra=`${st.own||st.emp?`<div class="mini">🏦 moje wpłaty <b style="color:var(--fg)">${zl0(st.own)}</b> · pracodawca <b style="color:var(--fg)">${zl0(st.emp)}</b></div>`:''}<div class="mini">wpłacono ${zl0(st.paid)} · <b class="${st.chg>=0?'t-inc':'t-exp'}">${st.chg>=0?'+':''}${zl0(st.chg)}${st.pct!==null?' ('+(st.chg>=0?'+':'')+st.pct.toFixed(1).replace('.',',')+'%)':''}</b></div><div class="mini">${st.last?`wartość z ${st.last.split('-').reverse().join('.')}${ago>30?' · <b class="t-exp">warto zaktualizować</b>':ago>0?' ('+ago+' dni temu)':' (dziś)'}`:'wartości jeszcze nie aktualizowano'}</div>`}
      return`<div class="acc"><div style="min-width:0;flex:1"><div class="r1"><b>${inv?'<span class="badge">inwest.</span>':''}${esc(a.name)}</b>${a.archived?'<span class="mini">usunięte</span>':`<button class="btn sm" style="padding:3px 9px" aria-label="Edytuj konto" onclick="editSavAcc('${a.id}')">⋯</button>`}</div><div class="mini">w tym miesiącu: <span class="${dlt>0?'t-inc':dlt<0?'t-exp':''}">${dlt>0?'+':''}${money(dlt,CUR(a))}</span>${coinSum(S.ym,null,a.id)?` · 🪙 drobne ${money(coinSum(S.ym,null,a.id),CUR(a))}`:''}</div>${extra}${saveInH(a.id)}
        ${a.archived?'':`<div class="btns" style="gap:6px;margin-top:6px"><button class="chip" onclick="openTx(null,{type:'tr',to:'${a.id}'})">↓ Wpłać</button><button class="chip" onclick="openTx(null,{type:'tr',from:'${a.id}'})">↑ Wypłać</button>${!inv?`<button class="chip" style="background:#fef3c7;color:#92400e" onclick="editInt('${a.id}')">💰 Oprocentowanie</button>`:''}${inv?`<button class="chip" style="background:#e0f2fe;color:#075985" onclick="openInst('${a.id}')">📊 Instrumenty${instsOf(a.id).length?' ('+instsOf(a.id).length+')':''}</button>`:''}</div>`}</div><div class="r"><b class="num">${money(e,CUR(a))}</b></div></div>`};
    const goalsH=owner=>{const goals=Object.entries(S.goals).map(([id,g])=>({id,...g,pr:goalProgress(g,S.cfg,tx,td())})).filter(g=>goalOwner(g)==owner).sort((a,b)=>(a.ts||0)-(b.ts||0));
      const pool=poolNow(S.cfg,tx,owner),alloc=goals.filter(g=>inPool(S.cfg,g)).reduce((a,g)=>a+g.pr.saved,0),free=pool-alloc;
      let x=`<div class="r1" style="padding:0 4px"><span class="h2" style="margin:0">${owner=='Wspólne'?'Wspólne cele':'Cele: '+owner}</span><button class="btn sm dark" onclick="editGoal(null,'${owner}')">+ Dodaj cel</button></div>`;
      if(goals.length)x+=`<div class="envtop ${free<0?'neg':''}"><div><div class="mini">${free<0?'Przydzielono więcej, niż jest na kontach':'Do przydzielenia'}</div><div class="num big">${zl(free)}</div></div><div class="mini" style="text-align:right">na kontach ${zl0(pool)}<br>w celach ${zl0(alloc)}<br><small>bez poduszki, IKE, IKZE, PPK</small></div></div>`;
      if(free<0)x+=`<div class="note bad">⚠️ Na kontach jest mniej, niż przydzieliliście do celów. Zabierzcie ${zl(-free)} z któregoś celu.</div>`;
      if(!goals.length)x+=catsEmpty(`Cele działają jak koperty: część pieniędzy z kont powyżej przydzielacie na konkretny cel, np. ${owner=='Wspólne'?'Wakacje, Remont':'Nowy laptop, Kurs'}.`,1,'envelope');
      x+=goals.map(g=>{const p=g.pr,wd=Math.min(100,p.pct);
        return`<div class="goal"><div class="r1"><b>${p.done?'🎉 ':''}${esc(g.name)}</b><span class="pill ${p.done?'ok':'low'}">${Math.floor(p.pct)}%</span></div><div class="gbar${p.done?' bloom':''}"><i style="width:${wd.toFixed(1)}%"></i></div>
          <div class="r1 mini"><span><b class="num" style="color:var(--fg)">${zl0(p.saved)}</b> z ${zl0(g.target)}</span><span>${p.done?'Cel osiągnięty!':'brakuje '+zl0(p.left)}</span></div>
          ${g.acc?`<div class="mini">🏦 zbieracie na koncie <b>${esc(accN(g.acc))}</b> – przydzielacie z jego wolnych pieniędzy</div>`:''}
          ${p.perMonth?`<div class="mini">Do ${MNG[+g.deadline.slice(5,7)-1]} ${g.deadline.slice(0,4)}: przydzielajcie ok. <b style="color:var(--fg)">${zl0(p.perMonth)}</b> miesięcznie (${p.months} mies.)</div>`:''}
          <div class="btns" style="gap:6px"><button class="btn sm primary" onclick="allocGoal('${g.id}',1)">+ Przydziel</button>${p.saved>0?`<button class="btn sm" onclick="allocGoal('${g.id}',-1)">− Zabierz</button>`:''}<button class="btn sm" onclick="editGoal('${g.id}')">Edytuj</button></div></div>`}).join('');
      return x};

    if(S.sub=='all'){
      h+=`<div class="worth"><div class="l">Oszczędności i inwestycje razem</div><div class="v num">${zl(savEnd)} ${trendH(savDelta)}</div>${fxTxt(ownFx(null,end))?`<div class="s">${esc(fxPlus(ownFx(null,end)).trim())} (bez przeliczania)</div>`:''}<div class="s">${OWN.map(o=>`${o} ${zl0(ownAt(o,end))}`).join(' · ')}</div></div>`;
      h+=actH('all')+autoValH()+limitPropH()+matH();
      /* who saves how much: the line under the total and the tabs Mati / Wercia / Wspólne (no separate card) */
      /* the year so far: January … the shown month */
      const yF=Array.from({length:+S.ym.slice(5)},(_,i)=>savFlow(S.cfg,tx,SVI,S.ym.slice(0,5)+String(i+1).padStart(2,'0'))).reduce((a,x)=>({flow:a.flow+x.flow,gain:a.gain+x.gain}),{flow:0,gain:0}),put=flowM.flow,coins=coinSum(S.ym,null,null,SVI);
      const gainL=(g,when)=>g?`<div class="mini">📈 Zyski ${when}: <b class="${g>0?'t-inc':'t-exp'}">${g>0?'+':'−'}${zl(Math.abs(g))}</b> – zmiana kursów i wycen oraz 💰 odsetki, nie liczą się do odłożonych.</div>`:'';
      h+=`<section class="chart"><div class="ct"><b>Ile odłożyliście</b><span class="mini">wpłaty na oszczędności i inwestycje (z PPK) minus wypłaty – bez zmiany kursów</span></div>
        <div class="kpis" style="gap:8px"><div class="kpi k-em"><div class="l">${MN[+S.ym.slice(5)-1]}</div><div class="v num ${put<0?'t-exp':''}">${put>0?'+':''}${zl(put)}</div>${tg?`<div class="s">cel ${zl0(tg)} · ${Math.max(0,Math.round(put/tg*100))}%</div>`:''}</div><div class="kpi k-sk"><div class="l">Rok ${S.ym.slice(0,4)}</div><div class="v num ${yF.flow<0?'t-exp':''}">${yF.flow>0?'+':''}${zl(yF.flow)}</div>${tg?`<div class="s">cel ${zl0(tg*(+S.ym.slice(5)))} do końca ${MNG[+S.ym.slice(5)-1]}</div>`:''}</div></div>
        ${tg?`<div class="gbar stem${put>=tg?' bloom':''}"><i style="width:${Math.min(100,Math.max(0,put/tg*100)).toFixed(1)}%"></i></div><div class="mini">${put>=tg?'🎉 Cel na ten miesiąc osiągnięty!':`Do celu w tym miesiącu brakuje ${zl0(tg-Math.max(0,put))}.`}</div>`:''}
        ${gainL(flowM.gain,'w tym miesiącu')}${yF.gain&&yF.gain!=flowM.gain?gainL(yF.gain,'w '+S.ym.slice(0,4)+' r.'):''}
        ${coins?`<div class="mini">🪙 w tym z drobnych: <b style="color:var(--fg)">${zl(coins)}</b>${put-coins?` · reszta: <b style="color:var(--fg)">${zl(put-coins)}</b>`:''}</div>`:''}
        <button class="btn sm" style="align-self:flex-start" onclick="setSavTarget()">${tg?'Zmień cel miesięczny ('+zl0(tg)+')':'+ Ustaw cel: ile odkładać co miesiąc'}</button></section>`;
      if(tg&&put>=tg&&S.ym==td().slice(0,7)&&!ls.get('mw_conf_'+S.ym)){ls.set('mw_conf_'+S.ym,'1');setTimeout(()=>celebrate(CELEBRATE.saving(S.who)),300)}
      /* the order: what you look at most often first – put aside, goals, then 🧭 the advisor and 🥧 the wheel, cushion; FIRE and the long chart at the end */
      const gl=Object.entries(S.goals).map(([id,g])=>({id,...g,pr:goalProgress(g,S.cfg,tx,td())}));
      if(gl.length)h+=`<section class="chart"><div class="ct"><b>Wszystkie cele</b></div>${hbarsH(gl.map(g=>({l:g.name+' · '+goalOwner(g),v:g.pr.saved,c:OWN_COL[goalOwner(g)],dot:OWN_COL[goalOwner(g)],note:`${Math.floor(g.pr.pct)}% z ${zl0(g.target)}`})))}</section>`;
      /* 🧭 the advisor and the wealth wheel after what you look at every month (put aside, goals) – Mati 14.11 */
      h+=advCardH('all')+allocH('all');
      h+=etfCardH('all')+cushion()+limitsH()+intCardH()+gainH(S.cfg.accs.filter(a=>shown(a)),'Wszystkie konta')+fireH(savAt(tom),monthlySave())}
    else{const o=S.sub,accs=S.cfg.accs.filter(a=>shown(a)&&ownerOf(a)==o),tE=ownAt(o,end),tD=tE-ownAt(o,start);
      const invV=accs.filter(a=>a.grp=='inv'&&isP(a)).reduce((x,a)=>x+balance(S.cfg,tx,a.id,end),0);
      h+=`<div class="ptab ${o=='Wercia'?'pink':''}">`;
      h+=`<div class="worth ${o=='Mati'?'mati':o=='Wspólne'?'wsp':''}">${o=='Wercia'?'<svg class="flowers" viewBox="0 0 170 120" aria-hidden="true"><g stroke-linecap="round"><path d="M40 120 C40 96 42 80 46 64" stroke="#86c29a" stroke-width="4" fill="none"/><path d="M42 98 C30 92 24 84 22 74 C34 78 40 86 42 98Z" fill="#a7d8b5"/><path d="M46 64 C34 60 30 44 34 30 C40 38 44 40 46 40 C48 40 52 38 58 30 C62 44 58 60 46 64Z" fill="#f472b6"/><path d="M46 40 C44 30 46 22 46 18 C50 24 52 32 50 42Z" fill="#ec4899"/><path d="M118 120 C118 100 116 86 112 74" stroke="#86c29a" stroke-width="4" fill="none"/><path d="M115 100 C126 94 132 86 134 78 C122 80 116 90 115 100Z" fill="#a7d8b5"/><circle cx="112" cy="62" r="17" fill="#fda4af"/><path d="M112 62 m-11 0 a11 11 0 1 1 11 11" fill="none" stroke="#e11d48" stroke-width="3"/><path d="M112 62 m-6 0 a6 6 0 1 1 6 6" fill="none" stroke="#e11d48" stroke-width="2.5"/><path d="M80 120 C80 108 80 100 82 92" stroke="#86c29a" stroke-width="3" fill="none"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(0 82 90)"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(45 82 90)"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(90 82 90)"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(135 82 90)"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(180 82 90)"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(225 82 90)"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(270 82 90)"/><ellipse cx="82" cy="80" rx="4.5" ry="10" fill="#fff" transform="rotate(315 82 90)"/><circle cx="82" cy="90" r="5" fill="#fbbf24"/><g transform="translate(150 96) scale(.6)"><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fbcfe8" transform="rotate(0)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fbcfe8" transform="rotate(60)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fbcfe8" transform="rotate(120)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fbcfe8" transform="rotate(180)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fbcfe8" transform="rotate(240)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fbcfe8" transform="rotate(300)"/><circle r="5" fill="#fde68a"/></g><g transform="translate(14 104) scale(.5)"><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fff" transform="rotate(0)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fff" transform="rotate(60)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fff" transform="rotate(120)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fff" transform="rotate(180)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fff" transform="rotate(240)"/><ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#fff" transform="rotate(300)"/><circle r="5" fill="#f9a8d4"/></g></g></svg>':''}<div class="l">${o=='Wercia'?'🌷 ':''}${o=='Wspólne'?'Wspólne oszczędności':'Oszczędności: '+o}</div><div class="v num">${zl(tE)} ${trendH(tD)}</div><div class="s">oszczędności ${zl0(tE-invV)} · inwestycje, IKE, IKZE ${zl0(invV)}</div></div>`;
      h+=actH(o)+goalsH(o)+(o==S.who?advCardH(o):'')+allocH(o);
      if(o=='Wspólne')h+=cushion('Wspólne');
      const grpL=(g,t)=>{const L=accs.filter(a=>a.grp==g);return L.length?`<div class="list"><div class="grp-h ${g}"><span>${t}</span><span class="num">${zl(L.filter(isP).reduce((x,a)=>x+balance(S.cfg,tx,a.id,end),0))}${fxPlus(fxOf(L,a=>balance(S.cfg,tx,a.id,end)))}</span></div>${L.map(accRow).join('')}</div>`:''};
      h+=`<div class="r1" style="padding:0 4px"><span class="h2" style="margin:0">Razem ${zl(tE)}${fxPlus(ownFx(o,end))}</span><button class="btn sm dark" onclick="addSavAcc('${o}')">+ Dodaj konto</button></div>`+(grpL('sav','OSZCZĘDNOŚCI')+grpL('inv','INWESTYCJE, IKE, IKZE, PPK')||'<div class="acc mini">Brak kont – dodaj pierwsze przyciskiem powyżej.</div>');
      h+=cascadeH(o)+intCardH(o);
      h+=gainH(accs,'Wszystkie konta: '+o);
      h+=`<div style="padding:0 4px">${infoH('invnote','Konta „inwest.” (inwestycje, IKE, IKZE) mają zmienną wartość – automat wycenia je sam na koniec miesiąca, a w każdej chwili zrobisz to przyciskiem „📈 Aktualizuj wartości”. Przycisk ⋯ zmienia nazwę lub usuwa konto (pieniądze przejdą na inne konto).','ⓘ Konta inwestycyjne i przycisk ⋯')}</div>`;
      h+='</div>'}}}

  else if(S.tab=='acc'&&(S.accView=='owe'||S.accView=='lent'))h+=majSegH()+accSegH()+debtsH(S.accView);
  else if(S.tab=='acc'&&S.recon){
    const tom=addDays(td(),1),accs=recAccs(),app=accs.filter(isP).reduce((x,a)=>x+balance(S.cfg,tx,a.id,tom),0),GH={cur:'KONTA BIEŻĄCE',sub:'SUBKONTA',sav:'OSZCZĘDNOŚCI',inv:'INWESTYCJE, IKE, IKZE'};
    h+=`<div class="seg seg2">${[['cur','Bieżące i subkonta'],['sav','Oszczędności']].map(([k,l])=>`<button aria-pressed="${(S.recScope||'cur')==k}" onclick="setRecScope('${k}')">${l}</button>`).join('')}</div>`;
    h+=`<div class="worth rectop"><div class="l">⚖️ ${(S.recScope||'cur')=='cur'?'Konta bieżące i subkonta':'Konta oszczędnościowe'} · stan na dziś ${td().split('-').reverse().join('.')}</div>
      <div class="recgrid"><div><div class="mini">W aplikacji</div><b class="num" id="recApp">${zl(app)}</b></div><div><div class="mini">Wpisane</div><b class="num" id="recReal">${zl(app)}</b></div><div><div class="mini">Różnica</div><b class="num" id="recDiff">0,00 zł</b></div></div><div class="mini" id="recN">nic jeszcze nie wpisano</div></div>
      <div class="note">Wpisz, ile <b>faktycznie</b> jest na kontach (z aplikacji banku). Puste pole = bez zmian. Możesz uzupełnić jedną albo obie zakładki – „Dalej” zapisze wszystko, co wpisałeś. Różnice między kontami zapiszę jako przelewy, a resztę jako wyrównanie. Wartość inwestycji (IKE, IKZE, PPK, maklerskie) zmienisz w 💰 Majątek → Oszczędności → „📈 Aktualizuj wartości”.</div>`;
    let g0='';h+=`<div class="list">`+accs.map(a=>{const b=balance(S.cfg,tx,a.id,tom),hd=a.grp!=g0?`<div class="grp-h ${a.grp=='sub'?'subk':a.grp}"><span>${GH[a.grp]}</span></div>`:'';g0=a.grp;
      return hd+`<div class="recrow"><div style="min-width:0"><b>${esc(a.name)}</b><div class="mini">w aplikacji: <span class="num">${money(b,CUR(a))}</span></div><div class="rdiff" id="rd_${a.id}"></div></div><input id="rv_${a.id}" class="planin" style="max-width:130px" inputmode="decimal" value="${esc((S.recVals||{})[a.id]||'')}" placeholder="${f2(b)}" oninput="recSum()" autocomplete="off"></div>`}).join('')+`</div>`;
    h+=`<div class="g2"><button class="btn" onclick="closeRecon()">Anuluj</button><button class="btn primary" onclick="applyRecon()">Dalej</button></div>`}

  else if(S.tab=='acc'){
    /* wealth by person: Wszyscy / Mati / Wercia / Wspólne, groups: current accounts, subaccounts, savings, investments */
    const o=OWN.includes(S.accSub)?S.accSub:'all',bal=a=>balance(S.cfg,tx,a.id,end);
    const vis=a=>(!a.archived||bal(a)||balance(S.cfg,tx,a.id,start))&&(o=='all'||ownerOf(a)==o);
    const accsO=(ow,g)=>S.cfg.accs.filter(a=>(!ow||ownerOf(a)==ow)&&(!g||a.grp==g)),sumO=(ow,g)=>accsO(ow,g).filter(isP).reduce((x,a)=>x+bal(a),0),fxO=(ow,g)=>fxOf(accsO(ow,g),bal);
    const GL={cur:'bieżące',sub:'subkonta',sav:'oszczędności',inv:'inwestycje'};
    const parts=ow=>['cur','sub','sav','inv'].map(g=>[g,sumO(ow,g)]).filter(([g,v])=>v||g=='cur').map(([g,v])=>`${GL[g]} ${zl0(v)}${fxPlus(fxO(ow,g))}`).join(' · ')+'';
    /* liabilities and receivables do not change what is on the accounts – they are shown beside it */
    /* 🏠 real estate and other assets (assetM) – beside the accounts like debts; the loan of a property is already in „do spłaty”, so here the full value */
    const asv=ow=>assetsP(S.hraw?.assetM,S.debts,tx,td(),{owner:ow||null,exact:true}).reduce((a,x)=>a+x.value,0);
    const dl=ow=>[debtSum('owe',ow)?`🔻 do spłaty ${zl0(debtSum('owe',ow))}`:'',debtSum('lent',ow)?`🔺 pożyczone innym ${zl0(debtSum('lent',ow))}`:'',asv(ow)?`🏠 nieruchomości i inne aktywa ${zl0(asv(ow))}`:''].filter(Boolean).join(' · ');
    /* the three „majątek” numbers have their own names (Mati 29.11): Na kontach (here, big) · Cały majątek (this line) · Pracuje (the koło in Oszczędności) */
    const allW=ow=>total(ow)-debtSum('owe',ow)+debtSum('lent',ow)+asv(ow);
    const dlH=ow=>dl(ow)?`<div class="s">${dl(ow)}</div><div class="s">🧾 <b>Cały majątek</b> (konta + nieruchomości i aktywa − długi + pożyczone innym): <b>${zl0(allW(ow))}</b></div>`:'';
    const total=ow=>sumO(ow),otag=ow=>`<span class="otag o-${ow=='Mati'?'m':ow=='Wercia'?'w':'s'}">${ow}</span>`;
    /* whose accounts: small round buttons inside the card with the total (one row of switches less – Mati 14.11); ⚖️ under the list */
    const wchH=`<div class="wchips">${[['all','Wszyscy'],...OWN.map(x=>[x,x])].map(([k,l])=>`<button aria-pressed="${o==k}" style="--oc:${k=='all'?'#a5b4fc':OWN_COL[k]};--og:${tint(k=='all'?'#a5b4fc':OWN_COL[k],.35)}" onclick="setAccSub('${k}')">${l}${k=='Wercia'?' 🌸':''}</button>`).join('')}</div>`;
    h+=majSegH()+accSegH();
    h+=`<div class="ptab ${o=='Wercia'?'pink':''}">`;
    if(o=='all'){const own=OWN.map(x=>[x,total(x)]),pos=own.filter(([,v])=>v>0),pt=pos.reduce((a,[,v])=>a+v,0);
      h+=`<div class="worth">${wchH}<div class="l">Na kontach – koniec miesiąca</div><div class="v num">${zl(total())}${fxSmall(fxO())}</div><div class="s">${parts()}</div>${dlH()}</div>`;
      h+=`<section class="chart"><div class="ct"><b>Czyj majątek</b><span class="mini">stuknij osobę, żeby zobaczyć tylko jej konta</span></div>${pt>0?`<div class="stack">${pos.map(([x,v])=>`<i style="width:${(v/pt*100).toFixed(2)}%;background:${OWN_COL[x]}" data-tip="${x}: ${zl(v)}"></i>`).join('')}</div>`:''}<div class="owners">${own.map(([x,v])=>`<button class="orow" onclick="setAccSub('${x}')"><i style="background:${OWN_COL[x]}"></i><span class="ot"><b>${x}</b><small>${parts(x)}${dl(x)?'<br>'+dl(x):''}</small></span><b class="num">${zl(v)}</b></button>`).join('')}</div></section>`}
    else h+=`<div class="worth ${o=='Mati'?'mati':o=='Wspólne'?'wsp':''}">${wchH}<div class="l">${o=='Wspólne'?'Na wspólnych kontach':'Na kontach: '+o} – koniec miesiąca</div><div class="v num">${zl(total(o))}${fxSmall(fxO(o))}</div><div class="s">${parts(o)}</div>${dlH(o)}</div>`;
    const GH={cur:'KONTA BIEŻĄCE',sub:'SUBKONTA',sav:'OSZCZĘDNOŚCI',inv:'INWESTYCJE, IKE, IKZE'},groups=['cur','sub','sav','inv'].filter(g=>S.cfg.accs.some(a=>a.grp==g&&vis(a)));
    if(!groups.length)h+=`<div class="empty">Brak kont – dodasz je w ⚙️ Ustawieniach.</div>`;
    h+=groups.map(g=>{const accs=S.cfg.accs.filter(a=>a.grp==g&&vis(a));
      return`<div class="list"><div class="grp-h ${g=='sub'?'subk':g}"><span>${GH[g]}</span><span class="num">${zl(accs.filter(isP).reduce((x,a)=>x+bal(a),0))}${fxPlus(fxOf(accs,bal))}</span></div>${accs.map(a=>{const e=bal(a),s0=balance(S.cfg,tx,a.id,start),dlt=e-s0,M=v=>money(v,CUR(a));
        return`<div class="acc" role="button" style="cursor:pointer" onclick="accEnv('${a.id}')"><div><b>${esc(a.name)}</b>${o=='all'?otag(ownerOf(a)):''}<div class="mini">na początek: ${M(s0)}${isP(a)?'':` · <span class="curtag">${CUR(a)}</span>`}</div>${saveInH(a.id)}${intMini(a,tx)}</div><div class="r"><b class="num${e<0?' t-neg':''}">${M(e)}</b>${e<0?'<div class="mini t-neg">🔴 poniżej zera</div>':''}<div class="mini ${dlt>0?'t-inc':dlt<0?'t-exp':''}">${dlt>0?'+':''}${M(dlt)}</div></div></div>`}).join('')}</div>`}).join('');
    if(groups.length)h+=`<button class="btn" style="width:100%" onclick="openRecon()">⚖️ Wyrównaj wszystkie salda naraz</button>`;
    /* 🔮 the 12-month forecast of current accounts and subaccounts – under the accounts (przegląd 26.12, punkt 8) */
    if(groups.length)h+=forecastH(o);
    h+='</div>'}

  else if(S.help)h+=helpH();
  else{
    const rules=S.cfg.round||[];
    let h0=h;const C={};h='';
    h+=`<div class="card"><div class="rowx" style="border:0;padding:0"><h3>🪙 Drobne</h3><button class="btn sm dark" onclick="editRound()">+ Reguła</button></div><div class="mini">Jak w Revolucie: wydatek z wybranego konta zaokrągla się w górę do 5 albo 10 zł, a różnica (razy mnożnik) trafia na wskazane konto. W okienku wydatku pojawi się złota moneta – odznacz ją, gdy bank nie liczy drobnych (np. przy BLIK-u).</div>${rules.map(r=>`<div class="rowx"><span style="flex:1;min-width:0"><b>${esc(accN(r.from))} → ${esc(accN(r.to))}</b><br><span class="mini">do ${r.step} ${curSym(accCur(r.from))} · ×${r.mult}${r.full?' · pełne drobne przy równej kwocie':''} · w tym miesiącu ${am(coinSum(S.ym,r),r.from)}</span></span><button class="btn sm" onclick="editRound('${r.id}')">Edytuj</button></div>`).join('')||'<div class="mini" style="padding-top:4px">Nie ma jeszcze żadnej reguły.</div>'}</div>`;C.round=h;h='';
    h+=DEMO?demoCardH():pushCardH();C.push=h;h='';
    C.chg=changesH()+deletedH();
    if(!DEMO)h+=`<div class="card"><h3>🗣️ Siri i skróty</h3><div class="mini">„Hej Siri, wydatek” – Siri zapyta o kwotę i notatkę, a aplikacja otworzy się z gotowym okienkiem. Skrót otwiera się w Safari, więc raz zaloguj się tam do aplikacji.<br>📲 Ten sam skrót możesz położyć na ekranie głównym albo blokady jako widżet – jedno stuknięcie otwiera nowy wydatek.<br>💳 Po płatności Apple Pay okienko może otworzyć się samo, z kwotą i sklepem.</div><div class="btns"><button class="btn sm" onclick="siriHelp()">Jak to ustawić</button><button class="btn sm" onclick="widgetHelp()">📲 Przycisk na ekranie</button><button class="btn sm" onclick="payHelp()">💳 Apple Pay → wydatek</button></div></div>`;C.siri=h;h='';
    if(!DEMO){const L=S.market?.maillog||{},f=d=>d?d.split('-').reverse().join('.'):'—';h+=`<div class="card"><h3>📧 Maile</h3><div class="mini">💾 Kopia zapasowa – w pierwszą niedzielę miesiąca, tylko do Matiego. Ostatnio: ${f(L.backupAt)}.<br>🔍 Kopia na koniec miesiąca – 1. dnia tuż po północy, tylko do Matiego (z niej Claude robi raport z analizą). Ostatnio: ${f(L.mbackupAt)}.<br>📊 Podsumowanie miesiąca – 1. dnia miesiąca, do Was obojga. Ostatnio: ${f(L.sumAt)}.<br>Kopię z maila wczytasz przyciskiem „Wczytaj kopię” poniżej (plik .json.gz).${S.email?`<br>Ten telefon: ${esc(S.email)} → ${esc(S.who)}`:''}</div></div>`}C.mail=h;h='';
    if(!DEMO){const r=S.market?.rates;h+=`<div class="card"><h3>🤖 Automat (GitHub)</h3><div class="mini">${r?.date?`Ostatnio: ${r.date.split('-').reverse().join('.')} · kursy walut ${Object.keys(r.fx||{}).length} · ceny ${Object.keys(r.prices||{}).length}${r.gold?' · złoto':''}${r.infl!=null?` · inflacja ${String(r.infl).replace('.',',')}% (${esc(r.inflPer||'')})`:''}${r.nbp!=null?` · stopa NBP ${String(r.nbp).replace('.',',')}%`:''}${Object.keys(r.funds||{}).length?` · fundusze ${Object.keys(r.funds).length}`:''}${S.market?.funds?.list?` · lista PPK ${Object.keys(S.market.funds.list).length}`:''}${S.market?.autoval?.last?` · wycena za ${MN[+S.market.autoval.last.slice(5)-1].toLowerCase()}`:''}`:'Jeszcze nie działa – po włączeniu codziennie w dni robocze pobierze kursy NBP, stopę NBP, inflację i ceny instrumentów z symbolem.'}</div></div>`}C.auto=h;h='';
    C.look=lookH();
    if(!DEMO)h+=`<div class="card"><h3>🧪 Pokaż komuś aplikację</h3><div class="mini">Wersja demonstracyjna z przykładowymi danymi – bez Waszych danych i bez logowania. Każdy zobaczy swoją kopię, a zmiany zostają tylko w jego przeglądarce.</div><div class="btns"><button class="btn sm primary" onclick="shareDemo()">📤 Wyślij link</button><a class="btn sm" href="./demo/" target="_blank" rel="noopener">Otwórz demo</a></div></div>`;C.demo=h;h='';
    h+=`<div class="card"><h3>🐾 Bailey i Ivo</h3><div class="seg seg3">${[['lots','Dużo'],['few','Mało'],['off','Wyłączone']].map(([k,l])=>`<button aria-pressed="${kotki.mode==k}" onclick="setKotki('${k}')">${l}</button>`).join('')}</div><div class="mini">Dużo – rysunki, porady i żarty. Mało – rysunki i tylko ważne komunikaty. Wyłączone – bez kotków. Ustawienie dotyczy tego telefonu.</div></div>`;C.cats=h;h='';
    h+=`<div class="card"><h3>Kto korzysta z tego telefonu?</h3>${S.whoLock?`<div class="r1"><span>👤 Zalogowano jako <b>${esc(S.who)}</b></span></div><div class="mini">${esc(S.email)} · osoba przypisana na stałe do tego loginu – wpisy podpisują się nią same.</div>`:`<div class="seg seg2">${['Mati','Wercia'].map(n=>`<button aria-pressed="${S.who==n}" onclick="setWho('${n}')">${n}</button>`).join('')}</div><div class="mini">Nowe transakcje będą podpisane tym imieniem.</div>${DEMO?'':`<button class="btn sm" onclick="askWhoLock(S.who)">🔒 Przypisz na stałe do tego loginu</button>`}`}${DEMO?'':`<div class="r1"><span class="mini">🎂 Urodziny (${esc(S.who)}): <b style="color:var(--fg)">${S.hraw?.birth?.[S.who]?S.hraw.birth[S.who].split('-').reverse().join('.'):'nie wpisane'}</b></span><button class="btn sm" onclick="askBirth(true)">${S.hraw?.birth?.[S.who]?'Zmień':'+ Wpisz'}</button></div>`}</div>`;C.who=h;h='';
    h+=`<div class="card"><div class="rowx" style="border:0;padding:0"><h3>Konta</h3><button class="btn sm dark" onclick="addAcc()">+ Konto</button></div><div class="seg seg2 acctabs">${Object.entries(ACCTAB).map(([g,l])=>`<button aria-pressed="${S.accTab==g}" onclick="setAccTab('${g}')">${{cur:'💳',sub:'🗂️',sav:'🐷',inv:'📈'}[g]} ${l} (${S.cfg.accs.filter(a=>a.grp==g&&!a.archived).length})</button>`).join('')}</div>${(()=>{const list=S.cfg.accs.filter(a=>a.grp==S.accTab&&!a.archived);
      return list.length?list.map((a,i)=>`<div class="rowx"><span style="flex:1;min-width:0"><b>${esc(a.name)}</b><br><span class="mini">${ownerOf(a)}${isP(a)?'':' · '+CUR(a)} · saldo początkowe ${money(a.open,CUR(a))}${intOf(a)?' · 💰 '+esc(intLabel(intOf(a),td())):''}</span></span><span class="btns" style="gap:4px">${a.grp!='inv'?`<button class="btn sm" aria-label="Oprocentowanie" onclick="editInt('${a.id}')">💰</button>`:''}<button class="btn sm" aria-label="W górę" onclick="moveAcc('${a.id}',-1)"${i==0?' disabled style="opacity:.3"':''}>↑</button><button class="btn sm" aria-label="W dół" onclick="moveAcc('${a.id}',1)"${i==list.length-1?' disabled style="opacity:.3"':''}>↓</button><button class="btn sm" onclick="editAcc('${a.id}')">Edytuj</button></span></div>`).join(''):`<div class="mini" style="padding:6px 0">Nie ma tu jeszcze kont – dodasz je przyciskiem „+ konto”.</div>`})()}<div class="mini">Strzałkami zmienisz kolejność – w tej kolejności konta pokazują się w całej aplikacji. Rodzaj konta zmienisz w „Edytuj”.</div></div>
`;C.acc=h;h='';
    h+=`<div class="card"><div class="rowx" style="border:0;padding:0"><h3>Kategorie i pozycje budżetu</h3><button class="btn sm dark" onclick="addCat()">+ Kategoria</button></div><div class="mini">Stuknij kategorię albo pozycję, żeby zmienić nazwę, 🙈 ukryć albo usunąć. Strzałkami zmienisz kolejność.</div>${S.cfg.cats.map((c,ci)=>`<div class="rowx"${c.hidden?' style="opacity:.6"':''}><button class="catname" onclick="editCat(${ci})">${catIcon(c)} ${esc(catL(c))}${c.hidden?' 🙈':''}&nbsp;✏️</button><span class="btns" style="gap:4px"><button class="btn sm" aria-label="W górę" onclick="moveCat(${ci},-1)"${ci==0?' disabled style="opacity:.3"':''}>↑</button><button class="btn sm" aria-label="W dół" onclick="moveCat(${ci},1)"${ci==S.cfg.cats.length-1?' disabled style="opacity:.3"':''}>↓</button><button class="btn sm" onclick="addSub(${ci})">+ Pozycja</button></span><div class="tags" style="width:100%">${c.subs.map((s,si)=>s.hidden?'':`<span class="tag"><button onclick="subMenu(${ci},${si})">${esc(s.name)}</button></span>`).join('')}</div>${c.subs.some(s=>s.hidden)?`<div class="mini" style="width:100%">🙈 Ukryte: ${c.subs.map((s,si)=>s.hidden?`${esc(s.name)} <button class="lnk" onclick="hideSub(${ci},${si},false)">↺ przywróć</button>`:'').filter(Boolean).join(' · ')}</div>`:''}</div>`).join('')}</div>
`;C.catc=h;h='';
    h+=`<div class="card"><h3>Kopia danych</h3><div class="mini">Pobierz kopię co jakiś czas. Tym samym miejscem wczytasz też kopię ze starej wersji aplikacji.</div><div class="btns"><button class="btn primary" onclick="exportJson()">Pobierz kopię</button><button class="btn" onclick="$('fileIn').click()">Wczytaj kopię (.json)</button>${DEMO?'':'<button class="btn" onclick="logout()">Wyloguj</button>'}</div>${phMeterH()}<div class="mini">Zalogowano: ${esc(auth.currentUser?.email||'')}</div><div class="diag">${scrInfo()}<br>Diagnostyka: ${esc(S.last||'brak błędów')} · transakcji: ${tx.length} · wersja <span class="appver">${esc(S.appVer||'…')}</span>${DEMO?'':` · pamięć telefonu: <span class="persist">${esc(S.persist||'…')}</span>`}</div></div>`;C.backup=h;
    /* ⚙️ = tiles; a tap opens one group on its own page („‹ Ustawienia” goes back); nothing opens by itself */
    const helpC=`<div class="card"><h3>📖 Pomoc</h3><div class="mini">Każda funkcja aplikacji krok po kroku, z wyszukiwarką.</div><div class="btns"><button class="btn sm primary" onclick="openHelp()">📖 Co nowego i jak to działa</button><button class="btn sm" onclick="showTour()">Pokaż pierwsze kroki</button></div></div><div class="card"><h3>📊 Czego używamy</h3><div class="mini">Które ekrany, przyciski i karty otwieracie (Mati i Wercia osobno) – i czego nikt nie używa od 3 miesięcy. Liczby tylko w Waszym Firebase.</div><div class="btns"><button class="btn sm" onclick="openUsage()">📊 Pokaż</button></div></div>`;
    const P=[['acc','🏦','Konta','dodaj, zmień, oprocentowanie, archiwum',C.acc],['cat','🗂️','Kategorie i drobne','pozycje budżetu, 🪙 drobne',C.catc+C.round],
      ['tel','📱','Ten telefon','wygląd, tryb dyskretny, kotki, kto korzysta',C.look+C.cats+C.who],['bez','🛡️','Bezpieczeństwo','kopia danych, usunięte, zmiany',C.backup+C.chg],
      ['auto','🤖','Automaty',(DEMO?'':S.pushOk?'powiadomienia, ':'⚠️ powiadomienia wyłączone · ')+'maile, automat, Siri',C.push+C.mail+C.auto+C.siri],['pom','📖','Pomoc','jak to działa, pokaż komuś aplikację',helpC+C.demo]].filter(x=>x[4]);
    const pg=P.find(x=>x[0]==S.setPage);
    h=h0+(pg?`<div class="spage"><button class="sback" onclick="setPage(null)">‹ Ustawienia</button><h2>${pg[1]} ${pg[2]}</h2>${pg[4]}</div>`
      :`<div class="stiles">${P.map(([k,i,t,sub])=>`<button class="stile st-${k}" onclick="setPage('${k}')"><span class="si">${i}</span><b>${t}</b><small>${sub}</small></button>`).join('')}</div>`)}
  if(priv.on)h=`<div class="demob hideb">🙈 Tryb dyskretny – kwoty są ukryte <button onclick="setHide(0)">Pokaż kwoty</button></div>`+h;
  if(DEMO)h=`<div class="demob">🧪 Wersja demonstracyjna · przykładowe dane, tylko w tej przeglądarce <button onclick="MW_DEMO.reset()">Zacznij od nowa</button></div>`+h;
  $('app').innerHTML=h;mountCats();updToday();fitNums();useScreen();
  {const key=[S.tab,S.ym,S.sub,S.fixSub,S.accView,S.ana,!!S.instAcc,S.setPage].join('|'),a=$('app');if(key!=S.animKey){const first=!S.animKey;S.animKey=key;if(!first){a.classList.remove('anim','sl','sr');void a.offsetWidth;a.classList.add('anim',S.swipe>0?'sl':S.swipe<0?'sr':'up');clearTimeout(S.animT);S.animT=setTimeout(()=>a.classList.remove('anim','sl','sr','up'),650)}}S.swipe=0}if(S.tab=='acc'&&S.recon&&$('recApp'))recSum();if(S.tab=='fix'&&S.slip)slipCalc()}
function setAna(k){S.ana=k;render()}
export function showEmpty(id){S.showEmpty[id]=!S.showEmpty[id];render()}
export function showCat(id){S.showCat[id]=true;S.open[id]=true;render()}
function tog(id){if(S.bf!='all')S.fold[id]=!S.fold[id];else S.open[id]=!S.open[id];render()}
function autoPlan(){const ym=S.ym,cur=td().slice(0,7);
  if(!S.plansSrv||S.plans[ym]||S.autoPlanned[ym]||ym<cur||ym>addMonths(cur,1))return;
  const prev=Object.keys(S.plans).filter(k=>k<ym&&Object.values(S.plans[k]).some(v=>v)).sort().pop();if(!prev)return;
  S.autoPlanned[ym]=1;w(setDoc(doc(PLC(),ym),{...S.plans[prev]},{merge:true}));
  toast(`Plan na ${MN[+ym.slice(5)-1].toLowerCase()} skopiowany z: ${MN[+prev.slice(5)-1].toLowerCase()}`)}

/* ---------- wiring ---------- */
$('findBtn').onclick=openFind;
/* 🙈 hold the month name for ~0,6 s: discreet mode on / off (a quick way besides ⚙️ → Wygląd) */
{let t=null;const m=document.querySelector('.mlab'),stop=()=>{clearTimeout(t);t=null};
  m.addEventListener('pointerdown',()=>{stop();t=setTimeout(()=>{t=null;if(!S.cfg)return;if(navigator.vibrate)navigator.vibrate(15);setHide(!priv.on)},600)});
  ['pointerup','pointerleave','pointercancel'].forEach(k=>m.addEventListener(k,stop));m.addEventListener('contextmenu',e=>e.preventDefault())}$('prevM').onclick=()=>mv(-1);$('nextM').onclick=()=>mv(1);
function mv(d){if(S.tab=='ana'&&S.ana=='y')d*=12;S.swipe=Math.sign(d);S.ym=addMonths(S.ym,d);render()}
/* ✋ hold an entry in the Register: duplicate, refund, delete */
function txMenu(id){const t=liveById(id);if(!t)return;use('f:txmenu');const d=$('dlg'),sm=subsMap(S.cfg);
  const special=t.slip||t.slipOf||t.ppk||t.refundOf||t.roundOf||t.lendOf||t.debtIn||['adj','lend','inv','invs'].includes(t.type);
  const left=t.type=='exp'?t.amount-refundsOf(t.id).reduce((a,x)=>a+x.amount,0):0;
  $('dlgBody').innerHTML=`<h2>${esc(stripFx(t.note)||sm[t.sub]?.name||'Wpis')}</h2><p class="dtext">${am(t.amount,t.acc)} · ${t.date.split('-').reverse().join('.')}${sm[t.sub]?' · '+esc(sm[t.sub].name):''}</p>
    <div class="menu">${special?'':'<button class="btn" data-m="dup">📋 Duplikuj</button>'}${left>0?'<button class="btn" data-m="ref">↩️ Zwrot</button>':''}<button class="btn" data-m="open">✏️ Otwórz</button><button class="btn" data-m="del" style="color:var(--exp)">🗑️ Usuń</button><button class="btn" data-m="">Anuluj</button></div>`;
  d.hidden=false;d.onclick=e=>{if(e.target===d){d.hidden=true;return}const b=e.target.closest('[data-m]');if(!b)return;d.hidden=true;const m=b.dataset.m;
    if(m=='dup')openTx(null,{type:t.type,amount:t.amount,note:stripFx(t.note),sub:t.sub,acc:t.acc,...(t.type=='tr'?{to:t.to}:{})});else if(m=='ref')markRefund(id);else if(m=='open')openTx(id);else if(m=='del')delTx(id)}}
{let lp=null;const app=$('app'),stop=()=>{if(lp){clearTimeout(lp.t);lp=null}};
  app.addEventListener('pointerdown',e=>{const b=e.target.closest('.tx[data-id]');if(!b)return;stop();lp={x:e.clientX,y:e.clientY,t:setTimeout(()=>{lp=null;S.lpAt=Date.now();try{navigator.vibrate?.(12)}catch(x){}txMenu(b.dataset.id)},550)}});
  ['pointerup','pointercancel','pointerleave'].forEach(k=>app.addEventListener(k,stop));
  app.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10)stop()});
  app.addEventListener('contextmenu',e=>{const b=e.target.closest('.tx[data-id]');if(!b)return;e.preventDefault();stop();if(Date.now()-(S.lpAt||0)>900){S.lpAt=Date.now();txMenu(b.dataset.id)}});
  document.addEventListener('click',e=>{if(S.lpAt&&Date.now()-S.lpAt<900&&e.target.closest('#app .tx[data-id]')){e.preventDefault();e.stopPropagation();S.lpAt=0}},true)}
{let lastY=0;const scr=$('scr');scr.addEventListener('scroll',()=>{const y=scr.scrollTop,f=$('addBtn');if(!f)return;if(y>lastY+6&&y>120)f.classList.add('away');else if(y<lastY-6||y<120)f.classList.remove('away');lastY=y},{passive:true})}
/* 📱 iPhone, the app from the Home Screen: a page that does not scroll gets a viewport shorter than the screen by the clock bar (59 px),
   which left an empty strip under the tab bar (Mati 2.01.2027). Measured, not assumed: 0 when iOS gives the whole screen. */
const scrInfo=()=>`ekran ${screen.width}×${screen.height} · okno ${innerHeight} · strona ${document.documentElement.scrollHeight} · dół ${
  document.documentElement.style.getPropertyValue('--gap')||'0px'}`; /* ⚙️ → Bezpieczeństwo: numbers for a screenshot when the layout is wrong */
function gapFix(){let g=0;
  if(navigator.standalone===true){const e=document.createElement('div');e.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none';
    document.body.append(e);const h=e.getBoundingClientRect().height;e.remove();
    const a=screen.width,b=screen.height,full=matchMedia('(orientation:landscape)').matches?Math.min(a,b):Math.max(a,b);
    g=full-h;if(g<1||g>100)g=0} /* more than 100 px = something else (iPad window) – leave it */
  document.documentElement.style.setProperty('--gap',g+'px')}
gapFix();['resize','orientationchange','pageshow','load'].forEach(k=>window.addEventListener(k,()=>{gapFix();setTimeout(gapFix,400)}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(gapFix,100)});
/* the document is a bit taller than the window (style.css, html) – should it move, put it back (not while typing: the keyboard moves it) */
window.addEventListener('scroll',()=>{if(window.scrollY&&S.cfg&&!$('main').hidden&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))
  window.scrollTo(0,0)},{passive:true});
/* 🚫🔍 no zoom on a double tap anywhere (iPhone Safari zooms on a fast second tap on text and cards even with touch-action).
   The second quick tap is stopped; when it landed on a button / link / tappable row, that one gets its click anyway. Pinch with two fingers still zooms. */
{let last=0,st=null;
  document.addEventListener('touchstart',e=>{st=e.touches.length==1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
  document.addEventListener('touchend',e=>{const now=Date.now(),t=e.changedTouches[0],tap=st&&t&&Math.abs(t.clientX-st.x)<12&&Math.abs(t.clientY-st.y)<12&&!e.touches.length;
    if(!tap){last=0;return}
    if(now-last<350&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();const b=e.target.closest('button,a,label,summary,[onclick],[role=button]');if(b)b.click();last=0;return}
    last=now},{passive:false})}
/* 👆 swipe left / right on the screen: the next / previous month */
{let sw=null;const app=$('app'),scrollsX=el=>{for(let x=el;x&&x!==app;x=x.parentElement)if(x.scrollWidth>x.clientWidth+4&&/(auto|scroll)/.test(getComputedStyle(x).overflowX))return true;return false};
  app.addEventListener('touchstart',e=>{sw=null;if(e.touches.length!=1||!['dash','tx','fix','ana'].includes(S.tab)||S.slip||S.proj||!$('sheet').hidden||!$('dlg').hidden)return;
    const el=e.target;if(el.closest('input,select,textarea,.noswipe')||scrollsX(el))return;sw={x:e.touches[0].clientX,y:e.touches[0].clientY,at:Date.now()}},{passive:true});
  app.addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,dt=Date.now()-sw.at;sw=null;
    if(Math.abs(dx)>80&&Math.abs(dy)<Math.abs(dx)*0.5&&dt<800){use('f:swipe');mv(dx<0?1:-1)}},{passive:true})}
/* 📖 every feature: a list by section, tap = what it is for and how to use it */
function openReport(y){S.report=y;toTop();render()}
function closeReport(){S.report=null;toTop();render()}
function openHelp(open){goTab('set');S.help=true;S.helpOpen=open||'';render()}
function closeHelp(){S.help=false;toTop();render()}
function helpFilter(v){const q=v.trim().toLowerCase();document.querySelectorAll('#app details.hlp').forEach(d=>{d.hidden=!!q&&!d.textContent.toLowerCase().includes(q)});
  document.querySelectorAll('#app .hlpsec').forEach(c=>{c.hidden=!!q&&![...c.querySelectorAll('details.hlp')].some(d=>!d.hidden)})}
/* ⚡ HELP (help.js) loaded the first time the guide or the 🔍 search needs it (C2); until then a one-line placeholder, then a redraw */
let HELP=null;const loadHelp=()=>HELP?Promise.resolve(HELP):import('./help.js').then(m=>HELP=m.HELP);
function helpH(){if(!HELP){loadHelp().then(()=>render());return '<div class="mini">Ładuję przewodnik… 🐾</div>'}const isNew=x=>x.v&&x.v>=NEWS_V-2;
  const item=x=>`<details class="hlp"${S.helpOpen==x.t?' open':''}><summary><span class="hi">${x.i}</span><span class="ht"><b>${esc(x.t)}${isNew(x)?' <em class="newb">nowe</em>':''}</b><small>${esc(x.s)}</small></span><span class="hchev">›</span></summary><div class="hbody"><p>${esc(x.w)}</p><ol>${x.h.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div></details>`;
  const fresh=HELP.flatMap(s=>s.items).filter(isNew).sort((a,b)=>b.v-a.v);
  let h=`<button class="btn sm" style="align-self:flex-start" onclick="closeHelp()">‹ Ustawienia</button>
    <div class="greet"><div class="gtxt"><b>📖 Co nowego i jak to działa</b><span>Stuknij funkcję, żeby zobaczyć, do czego służy i jak jej używać.</span></div></div>
    <input class="pq" type="search" placeholder="🔍 Szukaj funkcji, np. paragon, PPK, gwarancja" oninput="helpFilter(this.value)" autocomplete="off">`;
  if(fresh.length)h+=`<div class="card hlpsec"><h3>🆕 Ostatnio dodane</h3>${fresh.map(item).join('')}</div>`;
  h+=HELP.map(s=>`<div class="card hlpsec"><h3>${esc(s.s)}</h3>${s.items.map(item).join('')}</div>`).join('');
  return h+`<div class="btns" style="justify-content:center"><button class="btn sm" onclick="showNews(true)">🎞️ Slajdy „Co nowego”</button><button class="btn sm" onclick="showTour()">🐾 Pierwsze kroki</button></div>`}
/* 🔍 one search: entries, positions, accounts, instruments, fixed payments */
function openFind(){if(!S.cfg)return;use('f:find');const d=$('dlg');
  $('dlgBody').innerHTML=`<div class="r1"><h2>🔍 Szukaj</h2><button class="btn sm" data-x="1">Zamknij</button></div><input id="fdQ" class="pq" type="search" enterkeyhint="search" placeholder="np. Biedronka, prąd, 120, >200" autocomplete="off"><div id="fdRes" class="fdres"></div>`;
  d.hidden=false;const q=$('fdQ');q.oninput=()=>findRun(q.value);findRun('');setTimeout(()=>q.focus(),60);if(!HELP)loadHelp().then(()=>{if(!d.hidden&&q.value)findRun(q.value)});
  d.onclick=e=>{if(e.target===d||e.target.closest('[data-x]')){d.hidden=true;return}const b=e.target.closest('[data-go],.tx');if(!b)return;d.hidden=true;if(b.dataset.go)findGo(b.dataset.go)}}
function findRun(raw){const v=raw.trim(),el=$('fdRes');if(!v){el.innerHTML='<div class="mini">Szukam we wpisach (notatka, pozycja, konto, kwota), w pozycjach budżetu, kontach, instrumentach i opłatach stałych.</div>';return}
  const low=s=>String(s||'').toLowerCase(),q=low(v),sm=subsMap(S.cfg),grp=(t,L)=>L.length?`<div class="h2">${t}</div>${L.join('')}`:'',row=(go,ic,t,s)=>`<button class="fhit" data-go="${go}"><span>${ic}</span><b>${esc(t)}</b><small>${esc(s)}</small></button>`;
  const subs=S.cfg.cats.flatMap(c=>c.subs.map(s=>({s,c}))).filter(x=>low(x.s.name).includes(q)).slice(0,5).map(x=>row('sub:'+x.s.id,catIcon(x.c),x.s.name,cleanCat(x.c.name)));
  const accs=S.cfg.accs.filter(a=>!a.archived&&low(a.name).includes(q)).slice(0,4).map(a=>row('acc:'+a.id,'👛',a.name,ACCTAB[a.grp]||''));
  const ins=Object.entries(S.hold).filter(([,x])=>!x.deleted&&(low(x.name).includes(q)||low(x.ticker).includes(q))).slice(0,4).map(([,x])=>row('inst:'+x.acc,IICON[x.kind]||'📈',x.name,accN(x.acc)));
  const fx=(S.cfg.fixed||[]).filter(f=>low(f.name).includes(q)).slice(0,4).map(f=>row('fix:'+f.id,'📌',f.name,'opłata stała'));
  const hl=(HELP||[]).flatMap(s=>s.items).filter(x=>low(x.t+' '+x.s).includes(q)).slice(0,3).map(x=>row('help:'+x.t,x.i,x.t,'📖 jak to działa'));
  const AQ=amtQuery(v),F={scope:'a',q:v,type:'',who:'',acc:'',cat:''},L=liveOf(S.tx).filter(t=>txMatches(t,sm,{...F,q:AQ.q},S.ym,AQ)).sort((a,b)=>b.date.localeCompare(a.date)||(b.ts||0)-(a.ts||0));
  const txs=L.slice(0,30).map(t=>txRowH(t,sm));
  el.innerHTML=grp('Jak to działa',hl)+grp('Pozycje budżetu',subs)+grp('Opłaty stałe',fx)+grp('Konta',accs)+grp('Instrumenty',ins)
    +grp(`Wpisy${L.length>30?` (30 z ${L.length})`:L.length?` (${L.length})`:''}`,txs.length?[findSumH(L),...txs]:[])||'<div class="mini">Nic nie znalazłem 🐾</div>'}
/* 🧮 the sum above the found entries – all of them, not only the 30 shown (Mati 29.11) */
function findSumH(L){const r=findSumP(S.cfg,L,td());if(!r.n)return'';
  const sp=r.exp?`Wydane: <b>${zl(r.exp)}</b>${r.from?.slice(0,4)!=td().slice(0,4)?` · w tym roku ${zl(r.y)}`:''} · w tym miesiącu ${zl(r.m)}`:'';
  const inc=r.inc?`Wpłynęło: <b>${zl(r.inc)}</b>`:'';
  return`<div class="note fdsum">🧮 ${[sp,inc].filter(Boolean).join('<br>')||'Same wpisy bez kwot w złotych'}
    <div class="mini">${r.n} ${plu(r.n,'wpis','wpisy','wpisów')} od ${dmy(r.from)}${r.fx?` · ${r.fx} w innej walucie – pominięte`:''}</div></div>`}
function findGo(g){const i=g.indexOf(':'),k=g.slice(0,i),id=g.slice(i+1);if(k=='help')return openHelp(id);
  if(k=='sub'){const s=subsMap(S.cfg)[id];S.f={...S.f,q:s?.name||'',scope:'y'};return goTab('tx')}
  if(k=='fix'){S.fixSub='fix';goTab('fix');return editFixed(id)}
  if(k=='acc'){const a=accById(id);return goTab(a&&(a.grp=='sav'||a.grp=='inv')?'sav':'acc')}
  if(k=='inst'){goTab('sav');return openInst(id)}}
export const goTab=t=>{S.help=false;S.adv=null;S.setPage=null;S.report=null;if(t=='maj')t=ls.get('mw_maj')=='acc'?'acc':'sav';if(t=='sav'||t=='acc')ls.set('mw_maj',t);S.tab=t;S.recon=false;S.recBack=null;S.slip=null;S.proj=null;S.close=null;S.instAcc=null;S.values=false;toTop();render()};
document.querySelectorAll('.tabs [data-tab]').forEach(b=>b.onclick=()=>goTab(b.dataset.tab));
$('gearBtn').onclick=()=>goTab(S.tab=='set'&&!S.setPage&&!S.help?'dash':'set');
/* ⚙️ one group on its own page (null = the tiles) */
export function setPage(k){S.setPage=k;toTop();render();if(k=='auto')loadAutoInfo()}
$('addBtn').onclick=()=>openTx();
$('mt').querySelectorAll('button').forEach(b=>b.onclick=()=>setType(b.dataset.v));
$('mc').onchange=()=>{if($('mto').value==$('mc').value){const o=[...$('mto').options].find(o=>o.value!=$('mc').value);if(o)$('mto').value=o.value}autoWho();updCoin();updFx();updSave();updGoal()};
$('todayBtn').onclick=()=>{if(S.cfg)showToday()};
$('shCancel').onclick=closeSheet;$('shSave').onclick=()=>saveTx();$('shNext').onclick=()=>saveTx(true);$('shDel').onclick=()=>S.edit&&delTx(S.edit);
$('sheet').onclick=e=>{if(e.target===$('sheet'))closeSheet()};
$('fileIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importFile(f)};
function showTip(e){const m=e.target.closest('[data-tip]');if(!m)return;const box=m.closest('.chart');if(!box)return;const t=box.querySelector('.tip');if(t){t.textContent=m.dataset.tip;t.classList.add('on')}
  box.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));m.classList.add('sel')}
$('app').addEventListener('click',showTip);$('app').addEventListener('mouseover',e=>{if(matchMedia('(hover:hover)').matches)showTip(e)});
document.addEventListener('focusout',()=>{if(S.pend)setTimeout(render,60)});
document.addEventListener('keydown',e=>{if(e.key!='Escape'||!$('dlg').hidden)return;if(!$('pick').hidden)closePick();else if(!$('sheet').hidden)closeSheet()});
window.addEventListener('unhandledrejection',e=>err(e.reason||'błąd'));

function syncLabel(md){$('sync').textContent=md.hasPendingWrites?'zapisywanie…':md.fromCache?'offline – zapisze się później':'zsynchronizowano'}
let unsub=[];
setPersistence(auth,browserLocalPersistence).catch(()=>{});
applySeason();if(kotki.mode!='off')$('lcats').innerHTML=scene('duo');
async function login(){$('lerr').textContent='';$('loginBtn').disabled=true;
  try{await signInWithEmailAndPassword(auth,$('em').value.trim(),$('pw').value)}
  catch(e){$('lerr').textContent=({'auth/invalid-credential':'Zły e-mail lub hasło.','auth/invalid-email':'To nie wygląda na adres e-mail.','auth/too-many-requests':'Za dużo prób. Spróbuj za kilka minut.','auth/network-request-failed':'Brak internetu.','auth/unauthorized-domain':'Ten adres strony nie jest dodany w Firebase (Authentication → Settings → Authorized domains).'})[e.code]||('Błąd logowania: '+e.code)}
  finally{$('loginBtn').disabled=false}}
$('loginBtn').onclick=login;$('pw').onkeydown=e=>{if(e.key=='Enter')login()};
async function allSynced(){return Promise.race([waitForPendingWrites(fdb).then(()=>true,()=>false),sleep(2500).then(()=>false)])}
async function logout(){
  const ok=navigator.onLine&&await allSynced();
  if(!ok){if(!await ask({title:'Uwaga: niewysłane zmiany',text:'Część wpisów z tego telefonu nie dotarła jeszcze do chmury (brak internetu?).\nJeśli się teraz wylogujesz, mogą przepaść. Połącz się z internetem i poczekaj, aż u góry pojawi się „zsynchronizowano”.',ok:'Wyloguj mimo to',cancel:'Zostań zalogowany',danger:true}))return}
  else if(!await ask({title:'Wylogować?',text:'Wszystko jest zapisane w chmurze. Na tym telefonie trzeba będzie zalogować się ponownie.',ok:'Wyloguj',danger:true}))return;
  signOut(auth)}
/* ⚡ market: the small documents live; 🌡️ market/thermo (~5 years of daily prices, rewritten by the automat every day – each time sent
   whole to both phones and redrawn) read once at the start and again when the app comes back after 6 h; market/eom is only for the automat */
const MKT_DOCS=['rates','funds','limits','pushlog','vapid'];let thermoAt=0;
/* ⚡ market/maillog and market/autoval (when the last mail / month-end valuation went) are shown only in ⚙️ → 🤖 Automaty – read when it opens (C2) */
function loadAutoInfo(){if(!S.uid)return;Promise.all(['maillog','autoval'].map(k=>getDoc(doc(MARKET(),k)).then(d=>[k,d.exists()?clone(d.data()):null])))
  .then(L=>{const m={...S.market};for(const[k,v]of L)if(v)m[k]=v;else delete m[k];S.market=m;renderSoon()}).catch(()=>{})}
function loadThermo(){if(!S.uid||Date.now()-thermoAt<6*36e5)return;thermoAt=Date.now();
  getDoc(doc(MARKET(),'thermo')).then(d=>{const m={...S.market};if(d.exists())m.thermo=clone(d.data());else delete m.thermo;S.market=m;renderSoon()}).catch(()=>{thermoAt=0})}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible')loadThermo()});
/* 🔸 one-time (Y2, przegląd 13.12.2026): the big October purchases marked as jednorazowe – only ids are here (the repo is public);
   on the first logged-in phone, once both the household and the entries came from the server; only entries that exist,
   are not deleted and have no „once” yet (so a mark removed later by hand stays removed); then onceMig = the date in households/main */
const ONCE_MIG=('tmvwob138qfqy tmvo4e0u9caqr tmvfmdz9aafjn tmvfm1cb1srli tmvfm0y39gcoy tmvfm3a8qfjgq tmvfm44w59xox tmvfm0i5xqn6l tmvfm3kekeri5'
  +' tmvfm3su18nhe tmvs09tu9atbg tmvs0acgvczd9 tmvee4x7rzswo tmvee5dhx78zy tmvblgk1v2svw tmvee4g88ig7l tmvee3rw5suvk').split(' ');
let onceMigRun=false;
async function onceMig(){if(DEMO||onceMigRun||!S.hSrv||!S.txSrv||!S.hraw||S.hraw.onceMig)return;onceMigRun=true;
  const ids=new Set(ONCE_MIG),L=S.tx.filter(t=>ids.has(t.id)&&!t.deleted&&!('once' in t)&&t.type=='exp').map(t=>[t.date.slice(0,7),t.id,{once:true}]);
  if(L.length&&!await putTxs(L)){onceMigRun=false;return}
  merge(H,{onceMig:td()})}
onAuthStateChanged(auth,u=>{unsub.forEach(f=>f());unsub=[];
  $('login').hidden=!!u;$('main').hidden=!u;
  if(!u){S.cfg=null;return}
  S.uid=u.uid;S.email=u.email||'';S.whoLock=false;const uref=doc(collection(H,'users'),u.uid);merge(uref,{email:S.email,seen:td()});
  /* 👤 whose login this is: locked → that person; not yet → one question at the start (maybeIntro) */
  if(!DEMO)getDoc(uref).then(d=>{const x=d.exists()?d.data():null;if(x?.lock&&(x.who=='Mati'||x.who=='Wercia'))return lockWho(x.who);
    S.whoAsk=x?.who||S.who;if(S.introDone){if($('dlg').hidden&&$('sheet').hidden){const w=S.whoAsk;S.whoAsk=null;askWhoLock(w)}}}).catch(()=>{});
  $('app').innerHTML=`<div class="load">${kotki.mode=='off'?'':scene('window')}Wczytywanie budżetu…</div>`;
  const onErr=e=>{err(e);if(e?.code=='permission-denied')$('app').innerHTML='<div class="load">Brak dostępu do danych.<br><br>Sprawdź reguły Firestore albo czy ten e-mail jest na liście.</div>'};
  unsub.push(onSnapshot(H,s=>{
    if(s.exists()){const raw=s.data(),c=fromDoc(clone(raw));const leg=c.legacy;delete c.legacy;S.hraw=raw;S.hSrv=!s.metadata.fromCache;onceMig();S.cfg=c;if(!S.pushReady)S.pushReady=checkPush();S.savTarget=raw.savTarget||0;renderSoon();setTimeout(maybeIntro,700);if(leg&&!s.metadata.fromCache)saveCfg();
      /* (one-time changes of 2025–26 – IKE/IKZE/PPK/shared accounts, „Zwroty”, subaccounts – removed in Oct 2026: done long ago, and the default accounts have them) */
      if(!leg&&!s.metadata.fromCache&&c.cats.some(k=>k.hue==null))c.cats.forEach((k,i)=>{if(k.hue==null){k.hue=HUES[i%HUES.length];saveCat(k)}});}
    else if(!s.metadata.fromCache&&!seeding){seeding=true;S.cfg=seed();renderSoon();saveCfg()}
  },onErr));
  /* only the sync state changed (e.g. the server confirmed a write) – the label, not the whole list and screen again */
  unsub.push(onSnapshot(MC(),{includeMetadataChanges:true},s=>{if(!s.metadata.fromCache&&!S.txSrv){S.txSrv=true;setTimeout(onceMig,0)}
    /* ↑ the server's answer often changes only the metadata (the cache was up to date) – 🔸 onceMig waits for it (fix 14.12) */
    if(S.months&&s.docChanges&&!s.docChanges().length)return syncLabel(s.metadata);const all=[];S.months=new Set();
    s.docs.forEach(d=>{S.months.add(d.id);const m=d.data()?.tx||{};for(const[id,t]of Object.entries(m))all.push({id,...t})});
    S.tx=all;onceMig();syncLabel(s.metadata);renderSoon()},onErr));
  unsub.push(onSnapshot(PLC(),{includeMetadataChanges:true},s=>{const p={};s.docs.forEach(d=>p[d.id]={...d.data()});S.plans=p;S.plansSrv=!s.metadata.fromCache;renderSoon()},onErr));
  unsub.push(onSnapshot(META(),s=>{S.backup=s.exists()?s.data():null;renderSoon()},onErr));
  unsub.push(onSnapshot(RMETA(),s=>{S.rcptMeta=s.exists()?s.data():null;if(S.tab=='set')renderSoon()},onErr));
  for(const k of MKT_DOCS)unsub.push(onSnapshot(doc(MARKET(),k),s=>{const m={...S.market};if(s.exists())m[k]=clone(s.data());else delete m[k];S.market=m;renderSoon()},onErr));
  thermoAt=0;loadThermo();
  unsub.push(onSnapshot(DEBTS(),s=>{const p={};s.docs.forEach(d=>p[d.id]=clone(d.data()));S.debts=p;renderSoon()},onErr));
  unsub.push(onSnapshot(HOLD(),s=>{const p={};s.docs.forEach(d=>p[d.id]=clone(d.data()));S.hold=p;renderSoon()},onErr));
  unsub.push(onSnapshot(SLIPS(),s=>{const p={};s.docs.forEach(d=>p[d.id]=clone(d.data().s||{}));S.slips=p;renderSoon()},onErr));
  unsub.push(onSnapshot(GOALS(),s=>{const g={},del={};s.docs.forEach(d=>{const x=clone(d.data());(x.deleted?del:g)[d.id]=x});S.goals=g;S.goalsDel=del;renderSoon()},onErr)); // deleted goals only in 🗑️
});
/* 🔄 a new version: sw.js downloads all its files first, then takes over – the page reloads itself when nothing is being typed (sw.js) */
if(!DEMO&&'serviceWorker' in navigator){const SW=navigator.serviceWorker,had=!!SW.controller;SW.register('./sw.js').then(r=>{document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible')r.update().catch(()=>{})})}).catch(()=>{});
  const reload=()=>{const busy=document.querySelector('.ov:not([hidden])')||!$('sheet').hidden||S.slip||S.recon||S.close||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''); /* also an open payslip, „Wyrównaj wszystkie” or month closing – typed amounts live only on the screen */if(busy)return setTimeout(reload,3000);location.reload()};
  SW.addEventListener('controllerchange',()=>{if(had)reload()});SW.addEventListener('message',e=>{const u=e.data?.go;if(u){const g=goFromHash(new URL(u,location.href).hash);if(g){use('f:link');runGo(g)}}})}
window.addEventListener('hashchange',()=>{const g=goFromHash(location.hash);if(g&&S.cfg){use('f:link');window.history.replaceState(null,'',location.pathname+location.search);runGo(g)}});
S.goPending=goFromHash(location.hash);if(S.goPending)window.history.replaceState(null,'',location.pathname+location.search);
Object.assign(window,{payShared,joinShared,editShared,shTx,shLink,editMeter,meterRead,meterHist,docsOpen,petRems,accEnv,envMove,envFill,forRet,forOff,restoreGoal,openSand,sandCalc,saveWish,wishSet,openGoals,setRentPrice,setBondM,saveAdvice,delAdvice,advFixed,advTile,advClose,openWhere,calcWhere,advGrp,pickCls,newCls,editAsset,openAnk,openPlan,closeAdv,ankSet,ankTog,ankGo,approvePlan,editPlan,toggleAnkW,infoTog,subTx,setPay,openUsage,openSubs,subKeep,subEdit,subDrop,setPage,askWhoLock,setFixWho,editInt,bookInt,askBirth,planToFixed,togF,openClose,closeClose,closeRecAll,reconOk,closeStep,closePlan,subMenu,hideSub,fixPlan,addTerm,payoffDebt,restoreTx,setHide,openReport,closeReport,openHelp,closeHelp,helpFilter,shareDemo,showEmpty,showCat,setLook,setUnits,bondRatesDlg,ulgaInfo,widgetHelp,payHelp,siriHelp,todayGo,ignoreCheck,enablePush,disablePush,saveAutoVal,acceptLimits,showToday,goTab,setAnaMode,exportCsv,wrapped,fillAvg,editProj,openProj,closeProj,editRem,doneRem,setCascade,setAccView,editDebt,setDebtLeft,lentBack,moveLent,openInst,closeInst,editInst,addLot,setPrice,saveInstVal,openValues,saveValues,editLimits,setGain,odloz,setYearAcc,editYear,payYear,editRound,setFixSub,setPayView,editInc,openSlip,closeSlip,slipCalc,slipRow,slipCopy,slipSuggest,slipNetto,slipReal,linkInc,saveSlip,delSlip,setKotki,showTour,showNews,setAccTab,moveAcc,setBF,setAccSub,showWealth,setRecScope,openRecon,closeRecon,recSum,applyRecon,addSavAcc,editSavAcc,allocGoal,setSavTarget,setSub,setAna,editGoal,setQ,setF,clearF,editCat,addCat,moveCat,$,S,render,tog,openTx,setPlan,copyPlan,addAcc,editAcc,addSub,setWho,editFixed,toggleFixed,exportJson,logout});
