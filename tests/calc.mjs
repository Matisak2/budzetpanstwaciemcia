/* 🤖 Robot: czy obliczenia pieniędzy dalej dają dobre wyniki. Oczekiwane liczby policzone niezależnie (ręcznie / kalkulatorem), nie skopiowane z kodu.
   Uruchomienie: node tests/calc.mjs   (uruchamiany przez .github/workflows/test.yml). Kwoty w groszach. */
import {suggest,calcNet,totals,fromNet,youngUntil,youngLeft,baseOf,jdgZus} from '../js/pay.js';
import {bondFee,marketQuote,holdAt,instDiffP,intOf,intRate,penceFix,bondLotValue,position,bondYears,instValue,limitOf,fireMonths,intCalc,intPeriod,intMonthly} from '../js/inv.js';
import {forecastP,meterStatP,meterDueP,retP,trialP,priceUpP,rentTaxRaw,saveSplitP,envFillP,automatStale,debtStateP,rataP,recurringP,savedP,todayItems,todayRank,typedToday,checksP,payDateP,closeWinP,closeYmP,salaryTxP,maturitiesP,pitSummaryP,yearPayP,closeDueP,closeStateP,paydayP,payPatternP,nextCloseP,shortP} from '../js/today.js';
import {petCostP,dueAlerts,aggTot,untilOf,findSumP,offBud,forOpenP,shopsP,cushionP,BACKUP_KEYS,yearPlanOf,avgActuals,anomalies,yearLastFor,balance,balDrop,actuals,agg,roundUp,status,savFlow,savIds,planOf,yearDueIn,fixedMatch,fixedTwin,yearMatch,yearDueNear,fixedPlanGap,upToDay,fixedWho,seenBy,yearAgoP,subsReviewP,ytdSpanP,payAuto,payOf,payShare,personBudP,usageNewerP,backupDoc,goalStat,goalParts,goalPairsP,dropJoined} from '../js/logic.js';
import {yearStats} from '../js/report.js';
import {pg,pnum,zl,zl0,fmtN,priv,money,addDays,addMonths,daysIn,plDay,plHoliday,payAmt} from '../js/util.js';
import fs from 'node:fs';
import {greeting} from '../js/guide.js';
import {factOfDay,FACTS} from '../js/facts.js';
import {monthStats,summaryHtml,summaryText,backupDoc as mailBackup} from '../scripts/mail-lib.mjs';
import {pushSlot,mailPlan,marketDay} from '../scripts/when-lib.mjs';
import {dropJumps,eomFix,keepPrev,parseStooqHist,parseYahooHist} from '../scripts/market-lib.mjs';
import {allocP,clsOf,etfOf,etfCur,etfDup,guessCls,etfCheck,realP,assetOldP,assetShare,planP,bandOf,jointPlan,crisisP,devP,diagP,ankList,ankDone,ANK,whereP,wrapCompare,ikzeRank,taxOf,bondAfter,bondPickP,fillP,pickEtf,unitsP,tranchesP,adviceDoneP,crisesP,pensionNet,retireP,homeP,rentP,buyCheckP,costsP,rataOf,thermoP,advRemindP,sandP,sandCheckP,wishHitP} from '../js/advisor.js';

let n=0,bad=0;
/* a check that throws stops the whole file – say after which check it happened (audyt 2) */
let last='(przed pierwszym sprawdzeniem)';process.on('uncaughtException',e=>{console.log(`❌ Wyjątek w obliczeniach zaraz po sprawdzeniu „${last}”: ${e.stack||e}`);process.exit(1)});
const eq=(name,got,exp)=>{n++;last=name;const ok=JSON.stringify(got)===JSON.stringify(exp);if(!ok){bad++;console.log(`❌ ${name}: jest ${JSON.stringify(got)}, powinno być ${JSON.stringify(exp)}`)}};
const N=' ';

/* ---------- 💼 pensje (zasady 2026) ---------- */
{ // umowa o pracę 10 000 zł brutto, bez PPK, koszty 250 zł, PIT-2 (−300 zł): ZUS 13,71% = 1 371 zł, zdrowotna 9% od 8 629 = 776,61 zł,
  // podstawa 8 379 zł, zaliczka 12% − 300 = 705,48 → 705 zł, netto 7 147,39 zł
  const src={kind:'uop'},sl={comp:[{n:'Pensja',a:1000000}]},o=suggest(src,sl);
  eq('UoP 10 000 – ZUS',o.zus,137100);eq('UoP 10 000 – zdrowotna',o.health,77661);eq('UoP 10 000 – podstawa',o.base,837900);eq('UoP 10 000 – zaliczka',o.tax,70500);
  eq('UoP 10 000 – netto',calcNet(src,{...sl,...o}),714739);
  // ten sam pasek, ale w tym roku już 119 000 zł podstawy: 1 000 zł po 12%, reszta (7 379 zł) po 32% → 120 + 2 361,28 − 300 = 2 181 zł
  eq('UoP – próg 32%',suggest(src,sl,{brutto:0,base:11900000}).tax,218100);
  // limit 30-krotności: do limitu (282 600 zł) zostało 2 600 zł → emerytalna i rentowa tylko od 2 600 zł, chorobowa od całości: 253,76 + 39 + 245
  eq('UoP – limit 30-krotności',suggest(src,sl,{brutto:28000000,base:0}).zus,53776);
  // 2027: limit 300 990 zł – do limitu zostało 2 600 zł przy 298 390 zł w roku; ta sama kwota w 2026 jest już ponad limitem (tylko chorobowa 245 zł)
  eq('UoP – limit 30-krotności 2027',suggest(src,sl,{brutto:29839000,base:0,ym:'2027-11'}).zus,53776);
  eq('UoP – ponad limit 2026',suggest(src,sl,{brutto:29839000,base:0,ym:'2026-11'}).zus,24500);
  eq('UoP – limit 2028 = ostatni znany (2027)',suggest(src,sl,{brutto:29839000,base:0,ym:'2028-11'}).zus,53776);
  // PPK 2% / 1,5%: moje 200 zł, pracodawcy 150 zł – wpłata pracodawcy podnosi podstawę podatku
  const p=suggest({kind:'uop',ppk:true},sl);eq('PPK – moje',p.ppkOwn,20000);eq('PPK – pracodawcy',p.ppkEmp,15000);eq('PPK – podstawa',p.base,852900);
  // dzieło 1 000 zł, koszty 20%: podstawa 800 zł, podatek 12% = 96 zł
  eq('Dzieło 1 000 – podatek',suggest({kind:'dzielo'},{comp:[{a:100000}]}).tax,9600);
  // JDG liniowy: faktury 20 000, koszty 2 000, ZUS 1 600 → dochód 16 400, zdrowotna 4,9% = 803,60, podstawa 15 596, podatek 19% = 2 963,24 → 2 963
  const j=suggest({kind:'b2b',taxf:'liniowy',zusAmt:160000},{comp:[{a:2000000}],costs:200000});eq('JDG liniowy – zdrowotna',j.health,80360);eq('JDG liniowy – podatek',j.tax,296300);
  // 💼 JDG 2026 – ZUS społeczny z minimalnej podstawy (ZUS): pełny 5 652 zł × (19,52 + 8 + 1,67)% = 1 103,27 + 452,16 + 94,39 = 1 649,82 + Fundusz Pracy 138,47 = 1 788,29;
  // z chorobowym (+138,47) 1 926,76; preferencyjny 1 441,80 zł × … = 281,44 + 115,34 + 24,08 = 420,86, z chorobowym (+35,32) 456,18; ulga na start 0
  {let z=jdgZus({zusVar:'full'},'2026-03');eq('ZUS pełny – społeczne',z.soc,164982);eq('ZUS pełny – Fundusz Pracy',z.fp,13847);
   z=jdgZus({zusVar:'full',zusChor:true},'2026-03');eq('ZUS pełny z chorobowym',z.soc+z.fp,192676);
   z=jdgZus({zusVar:'pref'},'2026-03');eq('ZUS preferencyjny',z.soc+z.fp,42086);z=jdgZus({zusVar:'pref',zusChor:true},'2026-03');eq('ZUS preferencyjny z chorobowym',z.soc,45618);
   // 2027: pełny 6 019,80 × 19,52% = 1 175,06 + 8% 481,58 + 1,67% 100,53 = 1 757,17, FP 147,49; preferencyjny 1 485 zł → 289,87 + 118,80 + 24,80 = 433,47
   z=jdgZus({zusVar:'full'},'2027-03');eq('ZUS pełny 2027',[z.soc,z.fp],[175717,14749]);eq('ZUS preferencyjny 2027',jdgZus({zusVar:'pref'},'2027-03').soc,43347);
   // zdrowotna minimalna 2027: od lutego 9% × 4 950 = 445,50, w styczniu jeszcze 432,54 (z 2026)
   eq('Zdrowotna minimalna 2027 (luty, styczeń)',['2027-02','2027-01'].map(ym=>suggest({kind:'b2b',taxf:'skala',zusVar:'start'},{comp:[{a:200000}]},{brutto:0,base:0,ym}).health),[44550,43254]);
   z=jdgZus({zusVar:'start'},'2026-03');eq('Ulga na start',z.soc+z.fp,0);eq('Stara kwota ZUS bez wariantu',jdgZus({zusAmt:160000},'2026-03').soc,160000);
   // skala, pełny ZUS, faktura 10 000: dochód 10 000 − 1 649,82 − 138,47 = 8 211,71; zdrowotna 9% = 739,05; podstawa 8 212; podatek 12% = 985,44 − 300 = 685,44 → 685
   let o=suggest({kind:'b2b',taxf:'skala',zusVar:'full'},{comp:[{a:1000000}]},{brutto:0,base:0,ym:'2026-03'});eq('JDG skala – ZUS',o.zus,178829);eq('JDG skala – zdrowotna',o.health,73905);eq('JDG skala – podatek',o.tax,68500);
   // mały dochód: zdrowotna minimalna – 9% z 4 806 zł = 432,54 (od lutego), w styczniu 2026 jeszcze 314,96
   o=suggest({kind:'b2b',taxf:'skala',zusVar:'start'},{comp:[{a:200000}]},{brutto:0,base:0,ym:'2026-03'});eq('JDG – zdrowotna minimalna',o.health,43254);
   o=suggest({kind:'b2b',taxf:'skala',zusVar:'start'},{comp:[{a:200000}]},{brutto:0,base:0,ym:'2026-01'});eq('JDG – zdrowotna minimalna w styczniu',o.health,31496);
   // liniowy: z limitu 14 100 zł zostało 100 zł → dochód 20 000, zdrowotna 980 (odliczę tylko 100), podstawa 19 900, podatek 19% = 3 781
   o=suggest({kind:'b2b',taxf:'liniowy',zusVar:'start'},{comp:[{a:2000000}]},{brutto:0,base:0,hded:1400000,ym:'2026-11'});eq('Liniowy – zdrowotna',o.health,98000);eq('Liniowy – odliczona część',o.hded,10000);eq('Liniowy – podatek po limicie',o.tax,378100);
   // ryczałt 12%: przychód w roku 55 000 + 10 000 = 65 000 → drugi próg 830,58; podstawa 10 000 − 420,86 − 415,29 = 9 163,85 → 9 164; podatek 1 099,68 → 1 100
   o=suggest({kind:'b2b',taxf:'ryczalt',ryczRate:12,zusVar:'pref'},{comp:[{a:1000000}]},{brutto:5500000,base:0,ym:'2026-06'});eq('Ryczałt – zdrowotna z progu',o.health,83058);eq('Ryczałt – podatek',o.tax,110000);
   o=suggest({kind:'b2b',taxf:'ryczalt',ryczRate:12,zusVar:'pref'},{comp:[{a:1000000}]},{brutto:0,base:0,ym:'2026-06'});eq('Ryczałt – pierwszy próg',o.health,49835);
   o=suggest({kind:'b2b',taxf:'ryczalt',ryczRate:12,zusVar:'pref'},{comp:[{a:1000000}]},{brutto:29500000,base:0,ym:'2026-06'});eq('Ryczałt – trzeci próg',o.health,149504);
   o=suggest({kind:'b2b',taxf:'ryczalt',ryczRate:12,zusVar:'pref',healthAmt:50000},{comp:[{a:1000000}]},{brutto:0,base:0,ym:'2026-06'});eq('Ryczałt – zdrowotna wpisana ręcznie',o.health,50000);
   // 🎓 zlecenie studenta do 26 lat: bez ZUS i zdrowotnej; 3 000 zł → koszty 20% 600, podstawa 2 400, podatek 12% = 288
   o=suggest({kind:'zlec',student:true},{comp:[{a:300000}]});eq('Student – ZUS',o.zus,0);eq('Student – zdrowotna',o.health,0);eq('Student – podatek',o.tax,28800);
   // zlecenie z PPK: ZUS 411,30; PPK pracodawcy 45; koszty 20% z (3 000 + 45 − 411,30) = 526,74; podstawa 2 106,96 → 2 107; podatek 252,84 → 253
   o=suggest({kind:'zlec',ppk:'x'},{comp:[{a:300000}]});eq('Zlecenie z PPK – koszty',o.kup,52674);eq('Zlecenie z PPK – podatek',o.tax,25300)}
  // „Podpowiedz z netto”: 7 147,39 zł na konto → z powrotem ok. 10 000 zł brutto, a rachunek paska zgadza się co do grosza
  {const back=(s,net,ded=0,ytd)=>{const r=fromNet(s,net,ded,ytd);return{b:r.b,net:calcNet(s,{comp:[{a:r.b}],...r,ded:[{a:ded}]})}};
    let r=back(src,714739);eq('Z netto – rachunek się zgadza',r.net,714739);eq('Z netto – brutto ok. 10 000 zł',Math.abs(r.b-1000000)<=2,true);
    // to samo, ale 147,39 zł potrąceń (np. Multisport) poszło od razu z pensji – na konto wpłynęło 7 000 zł
    r=back(src,700000,14739);eq('Z netto z potrąceniami – rachunek',r.net,700000);eq('Z netto z potrąceniami – brutto',Math.abs(r.b-1000000)<=2,true);
    // z PPK (2% moje): 10 000 zł brutto daje na konto 10 000 − składki, podatek i 200 zł PPK
    const sp={kind:'uop',ppk:true},np=calcNet(sp,{comp:[{a:1000000}],...suggest(sp,{comp:[{a:1000000}]})});
    r=back(sp,np);eq('Z netto z PPK – rachunek',r.net,np);eq('Z netto z PPK – brutto',Math.abs(r.b-1000000)<=2,true);
    // powyżej progu 32% i przy zleceniu też trafia
    r=back(src,500000,0,{brutto:0,base:11900000});eq('Z netto po progu 32% – rachunek',r.net,500000);
    const sz={kind:'zlec'};r=back(sz,312345);eq('Z netto – zlecenie',r.net,312345);
    eq('Z netto – JDG nie liczy',fromNet({kind:'b2b'},100000),null);
    // wiele kwot z rzędu: każda daje dokładnie tę kwotę netto (albo różnicę najwyżej 1 zł przy rzadkim skoku zaokrąglenia podatku)
    let worst=0;for(let x=300000;x<=1500000;x+=12347){const q=back(src,x);worst=Math.max(worst,Math.abs(q.net-x))}eq('Z netto – 100 kwot, różnica najwyżej 1 zł',worst<=100,true)}
  eq('Suma pasków',totals([{comp:[{a:100}],net:80},{comp:[{a:50}],net:40}]).net,120);
}
/* ---------- 📌 wpis z ＋ a opłata stała / wydatek roczny (bez podwójnego liczenia) ---------- */
{ const cfg={accs:[{id:'a',grp:'cur'}],cats:[{id:'c',type:'exp',name:'Dom',subs:[{id:'czy',name:'Czynsz'},{id:'net',name:'Netflix'},{id:'pr',name:'Prąd'},{id:'jed',name:'Jedzenie'},{id:'oc',name:'OC'}]}],
    fixed:[{id:'f1',name:'Czynsz',amount:185000,day:10,sub:'czy',acc:'a'},{id:'f2',name:'Netflix',amount:4300,day:20,sub:'net',acc:'a'},{id:'f3',name:'Prąd',amount:18000,day:15,sub:'pr',acc:'a',vary:true},{id:'f4',name:'Spotify',amount:2999,day:12,sub:'jed',acc:'a'}],
    years:[{id:'y1',name:'OC auta',amount:120000,month:11,day:1,every:12,sub:'oc'}]};
  const E=(sub,amount,date,note='')=>({type:'exp',sub,amount,date,note,acc:'a'});
  eq('Czynsz 1 850 → opłata stała',fixedMatch(cfg,[],E('czy',185000,'2026-10-09'))?.id,'f1');
  eq('Czynsz +10% → dalej ta sama',fixedMatch(cfg,[],E('czy',203500,'2026-10-09'))?.id,'f1');
  eq('Czynsz +20% → już nie',fixedMatch(cfg,[],E('czy',222000,'2026-10-09')),null);
  eq('Prąd (zmienna kwota) – każda kwota',fixedMatch(cfg,[],E('pr',31234,'2026-10-15'))?.id,'f3');
  eq('Notatka „Spotify” w innej pozycji',fixedMatch(cfg,[],E('net',2999,'2026-10-12','Spotify premium'))?.id,'f4');
  eq('Zakupy – nic',fixedMatch(cfg,[],E('jed',18500,'2026-10-12','Biedronka')),null);
  const paid=[{id:'t1',...E('czy',185000,'2026-10-10'),fixedId:'f1'}];
  eq('Już odhaczony w tym miesiącu → nie pyta',fixedMatch(cfg,paid,E('czy',185000,'2026-10-12')),null);
  eq('Odhaczony we wrześniu → w październiku pyta',fixedMatch(cfg,[{...paid[0],date:'2026-09-10'}],E('czy',185000,'2026-10-12'))?.id,'f1');
  const typed=[{id:'t2',...E('net',4300,'2026-10-05','Netflix')},{id:'t3',...E('net',4300,'2026-10-06'),fixedId:'f9'},{id:'t4',...E('net',4300,'2026-09-30')}];
  eq('Odhaczanie → jest wpis z ＋',fixedTwin(cfg,typed,cfg.fixed[1],'2026-10')?.id,'t2');
  eq('Odhaczanie → nic w tym miesiącu',fixedTwin(cfg,typed,cfg.fixed[0],'2026-10'),null);
  eq('Odhaczanie → usunięty się nie liczy',fixedTwin(cfg,[{...typed[0],deleted:true}],cfg.fixed[1],'2026-10'),null);
  // OC 1 200 zł do 5 listopada: zapłacone 28 października przez ＋ (1 180 zł) → to ten wydatek roczny; po zapłacie już nie pyta
  eq('OC zapłacone przez ＋',yearMatch(cfg,[],E('oc',118000,'2026-10-28'))?.id,'y1');
  eq('OC w lutym – za daleko od terminu',yearMatch(cfg,[],E('oc',118000,'2026-02-10')),null);
  eq('OC już zapłacone',yearMatch(cfg,[{id:'p',...E('oc',120000,'2026-10-20'),yearId:'y1'}],E('oc',118000,'2026-10-28')),null);
  eq('Termin najbliższy zapłacie – wcześniej',yearDueNear(cfg.years[0],'2026-10'),'2026-11');eq('Termin najbliższy zapłacie – po terminie',yearDueNear(cfg.years[0],'2026-12'),'2026-11');
  eq('Co miesiąc – ten miesiąc',yearDueNear({month:1,every:1},'2026-07'),'2026-07');
  // co kwartał (styczeń, kwiecień, lipiec, październik) 300 zł: zapłacone w lipcu → w październiku znowu w planie i znowu „To ta opłata?”
  {const q={id:'yq',name:'Ubezpieczenie',amount:30000,month:1,every:3,sub:'oc'},cq={...cfg,years:[q]},pd=[{id:'pq',...E('oc',30000,'2026-07-10'),yearId:'yq'}];
   eq('Co kwartał – po zapłacie w lipcu październik w planie',planOf(cq,{},pd,'2026-10').oc,30000);
   eq('Co kwartał – zapłacone 1 miesiąc wcześniej (wrzesień) → październik już nie',planOf(cq,{},[{...pd[0],date:'2026-09-28'}],'2026-10').oc,undefined);
   eq('Co kwartał – nowy wpis w październiku → pyta',yearMatch(cq,pd,E('oc',30000,'2026-10-08'))?.id,'yq');
   const m={id:'ym',name:'Abonament',amount:5000,month:1,every:1,sub:'oc'},cm={...cfg,years:[m]},pm=[{id:'pm',...E('oc',5000,'2026-09-10'),yearId:'ym'}];
   eq('Co miesiąc – zapłacone we wrześniu → październik w planie',planOf(cm,{},pm,'2026-10').oc,5000);
   eq('Co miesiąc – nowy wpis w październiku → pyta',yearMatch(cm,pm,E('oc',5000,'2026-10-08'))?.id,'ym');
   eq('Co miesiąc – już zapłacone w październiku → nie pyta',yearMatch(cm,[{...pm[0],date:'2026-10-02'}],E('oc',5000,'2026-10-08')),null);
   eq('Co rok – zapłacone 2 miesiące wcześniej → nie drugi raz',planOf(cfg,{},[{id:'p2',...E('oc',120000,'2026-09-15'),yearId:'y1'}],'2026-11').oc,undefined)}
  // plan niższy niż opłaty stałe: Czynsz plan 1 800 < 1 850; Netflix plan 43 = opłata → bez uwagi
  const g=fixedPlanGap(cfg,{czy:180000,net:4300,pr:20000,jed:100000});eq('Plan < opłaty stałe',g.map(x=>[x.sub.id,x.fix,x.plan]),[['czy',185000,180000]]);
  // „Na dziś”: Czynsz po terminie, ale jest podobny wpis → propozycja połączenia zamiast „po terminie”
  const D={cfg:{...cfg,years:[]},tx:[{id:'t5',...E('czy',185000,'2026-10-03','czynsz')}],slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2026-10-20T12:00:00').getTime()},hraw:{}};
  const it=todayItems(D,{today:'2026-10-20',checks:false});eq('Na dziś – połącz zamiast po terminie',it.some(x=>x.icon=='💡'&&x.text.startsWith('Czynsz'))&&!it.some(x=>x.text.startsWith('Czynsz')&&x.k=='bad'),true);
}
/* ---------- 💰 odsetki na koncie oszczędnościowym (dzień po dniu, saldo × stawka ÷ 365, Belka 19%) ---------- */
{ const A=(id,int,x={})=>({id,name:'Konto '+id,grp:'sav',open:0,int,...x}),T=(d,v,to='s')=>({id:'t'+d+v,type:'tr',acc:'x',to,amount:v,date:d,sub:''});
  // 6%: 100 zł od 1., +100 zł 6. dnia, +100 zł 21. dnia kwietnia → 6 500 zł·dni × 6% ÷ 365 = 1,07 zł; podatek 0,20 zł; na konto 0,87 zł
  const a=A('s',{rates:{'2026-01-01':6},cap:'m'}),tx=[T('2026-04-01',10000),T('2026-04-06',10000),T('2026-04-21',10000)];
  eq('Odsetki – trzy wpłaty w miesiącu',intCalc({accs:[a]},tx,a,'2026-04-01','2026-04-30',balance),{gross:107,tax:20,net:87,book:87});
  // promocja 7% do 50 000 zł, reszta 3%; 60 000 zł przez 30 dni: 287,67 + 24,66 = 312,33 zł; podatek 59,34 zł
  const b=A('p',{rates:{'2026-01-01':3},promo:7,promoTo:'2026-12-31',promoMax:5000000,cap:'m'},{open:6000000});
  eq('Odsetki – promocja z limitem kwoty',intCalc({accs:[b]},[],b,'2026-04-01','2026-04-30',balance),{gross:31233,tax:5934,net:25299,book:25299});
  // zmiana stawki 16 kwietnia z 4% na 2%, 10 000 zł: 16,44 + 8,22 = 24,66 zł; rozliczane samemu → na konto całość, podatek 4,69 zł do PIT-38
  const c=A('c',{rates:{'2026-01-01':4,'2026-04-16':2},cap:'m',tax:'self'},{open:1000000});
  eq('Odsetki – zmiana stawki w połowie miesiąca, podatek w PIT-38',intCalc({accs:[c]},[],c,'2026-04-01','2026-04-30',balance),{gross:2466,tax:469,net:2466,book:2466});
  const k=A('k',{rates:{'2026-01-01':4},cap:'m'},{open:1000000,name:'IKE obligacje'});
  eq('Odsetki – IKE bez podatku',intCalc({accs:[k]},[],k,'2026-04-01','2026-04-30',balance).tax,0);
  eq('Okres kwartalny',intPeriod({cap:'q'},'2026-08'),{from:'2026-07-01',to:'2026-09-30',key:'2026-09'});
  eq('Szacunek miesięczny: 20 000 zł na 6% po podatku ≈ 81 zł',intMonthly(A('m',{rates:{'2026-01-01':6}}),2000000,'2026-10-28'),8100);
  const cfgI={accs:[a,{...b,id:'p2',int:{...b.int,promoTo:'2026-11-10'}}],cats:[],fixed:[],years:[],incs:[],round:[],projs:[],rems:[]},DI=today=>({cfg:cfgI,tx:[T('2026-09-01',100000)],slips:{},hold:{},debts:{},market:{},backup:{at:new Date(today+'T12:00:00').getTime()},hraw:{}});
  const ti=today=>todayItems(DI(today),{today,checks:false});
  eq('Na dziś: odsetki w ostatnim dniu miesiąca',ti('2026-10-31').some(x=>x.k=='int'&&x.go.acc=='s'&&x.go.key=='2026-10'),true);
  eq('Na dziś: odsetki jeszcze 5 dni później, po 12 dniach już nie',[ti('2026-11-05').some(x=>x.k=='int'&&x.go.key=='2026-10'),ti('2026-11-12').some(x=>x.k=='int'&&x.go.key=='2026-10')],[true,false]);
  eq('Na dziś: wpisane odsetki → bez przypomnienia',todayItems({...DI('2026-10-31'),tx:[T('2026-09-01',100000),{id:'i',type:'adj',val:true,int:true,intP:'2026-10',acc:'s',amount:500,date:'2026-10-31'}]},{today:'2026-10-31',checks:false}).some(x=>x.k=='int'&&x.go.acc=='s'),false);
  eq('Na dziś: koniec promocji za 10 dni',ti('2026-10-31').some(x=>x.k=='promo'&&/za 10 dni/.test(x.text)),true);
  eq('Odsetki to zysk, nie „odłożone”',savFlow({accs:[a]},[{id:'i',type:'adj',val:true,int:true,acc:'s',amount:500,date:'2026-10-31'}],['s'],'2026-10'),{flow:0,gain:500});
}
/* ---------- 👥 czyja opłata stała: „Dotyczy” albo właściciel konta ---------- */
{ const cfg={accs:[{id:'m',name:'ING Mati',owner:'Mati'},{id:'w',name:'Revolut',owner:'Wercia'},{id:'s',name:'Wspólne',owner:'Wspólne'},{id:'x',name:'Revolut Wercia'}]};
  eq('Opłata z konta Matiego → Mati',fixedWho(cfg,{acc:'m'}),'Mati');eq('Ze wspólnego → Wspólne',fixedWho(cfg,{acc:'s'}),'Wspólne');
  eq('„Dotyczy” wygrywa z kontem',fixedWho(cfg,{acc:'s',who:'Wercia'}),'Wercia');eq('Konto bez właściciela – z nazwy',fixedWho(cfg,{acc:'x'}),'Wercia');
  /* 👥 część 2: na telefonie widać swoje i wspólne, nie drugiej osoby; powiadomienia tak samo */
  eq('Swoje i wspólne widać',[seenBy('Mati','Mati'),seenBy('Wspólne','Wercia'),seenBy(null,'Wercia')],[true,true,true]);eq('Cudze nie',seenBy('Mati','Wercia'),false);
  const D={cfg:{...cfg,cats:[],fixed:[{id:'f1',name:'Telefon M',amount:5000,day:10,acc:'s',who:'Mati'},{id:'f2',name:'Prąd',amount:20000,day:10,acc:'s'},{id:'f3',name:'Siłownia',amount:9900,day:10,acc:'w'}],
    years:[{id:'y1',name:'OC auta',amount:120000,month:11,day:1,every:12,sub:'x',who:'Mati'}],rems:[{id:'r1',name:'Fryzjer',next:'2026-10-21',every:0,who:'Wercia'}]},tx:[{id:'t',type:'exp',amount:100,date:'2026-10-01',acc:'m',sub:'x'}],slips:{},hold:{},debts:{},market:{},backup:null,hraw:{}};
  const it=todayItems(D,{today:'2026-10-20',checks:false}),whoOf=t=>it.find(x=>x.text.includes(t))?.who;
  eq('Na dziś: opłata „Dotyczy: Mati” ze wspólnego → Mati',whoOf('Telefon M'),'Mati');eq('Wspólna opłata → oboje',whoOf('Prąd'),null);eq('Z konta Werci → Wercia',whoOf('Siłownia'),'Wercia');
  eq('Wydatek roczny i przypomnienie z „Dotyczy”',[whoOf('OC auta'),whoOf('Fryzjer')],['Mati','Wercia']);eq('Kopia danych – tylko Mati',whoOf('kopii danych'),'Mati');
}
/* ---------- 🐾 kotki na Budżecie: tylko rozmowa (uwagi są w 🔔 „Na dziś”), po południu ciekawostka dnia ---------- */
{ eq('366 ciekawostek, każda inna',[FACTS.length,new Set(FACTS).size],[366,366]);
  eq('Ciekawostka: 1 stycznia, 31 grudnia, 29 lutego, 1 marca w roku przestępnym',['2026-01-01','2026-12-31','2028-02-29','2028-03-01','2026-03-01'].map(d=>factOfDay(d).n),[1,365,366,60,60]);
  const c={name:'Mati',today:'2026-10-20',hour:9,plan:300000,left:-12000,dl:12,coins:0,goal:null,treats:0,births:{}};
  eq('Kotki nie ostrzegają (przekroczony plan jest w „Na dziś”)',/Po terminie|przekroczony|blisko limitu/.test(greeting(c).text),false);
  eq('Po południu → ciekawostka dnia',[greeting({...c,hour:15}).fact,greeting({...c,hour:15}).text.includes(factOfDay('2026-10-20').text)],[true,true]);
  eq('Święto zamiast zwykłej rozmowy',/Narodowe Święto Niepodległości/.test(greeting({...c,today:'2026-11-11'}).text),true);
  eq('Urodziny osoby telefonu',greeting({...c,births:{Mati:'1996-10-20'}}).bday,true);
}
/* ---------- ⏳ trwający miesiąc: poprzedni miesiąc do tego samego dnia ---------- */
{ const cfg={accs:[{id:'a',grp:'cur'}],cats:[{id:'c',type:'exp',name:'Dom',subs:[{id:'s',name:'Jedzenie'}]}]},E=(d,a)=>({id:d,type:'exp',sub:'s',acc:'a',amount:a,date:d});
  const tx=[E('2026-09-03',10000),E('2026-09-25',20000),E('2026-09-26',40000),E('2026-10-02',5000)];
  eq('Wrzesień do 25. dnia',agg(cfg,upToDay(tx,'2026-09',25),'2026-09').exp,30000);eq('Cały wrzesień',agg(cfg,tx,'2026-09').exp,70000);
}
/* ---------- 🗓️ zamknięcie miesiąca ---------- */
{ const tx=[{id:'x',type:'exp',amount:100,date:'2026-09-12',sub:'s',acc:'a'}];
  eq('Zamknięcie – 3 października czeka wrzesień',closeDueP({},tx,'2026-10-03'),{ym:'2026-09',n:0,start:'2026-10-01',pay:null});
  eq('Zamknięcie – kroki z obu telefonów',closeDueP({closeM:{'2026-09':{steps:{bank:{by:'Mati'},plan:{by:'Wercia'},prev:null}}}},tx,'2026-10-05').n,2);
  eq('Zamknięcie – po 10. dniu już nie',closeDueP({},tx,'2026-10-11'),null);
  eq('Zamknięcie – zrobione',closeDueP({closeM:{'2026-09':{done:{by:'Mati'}}}},tx,'2026-10-03'),null);
  eq('Zamknięcie – „Pomiń”',closeDueP({checkIgnore:{'close:2026-09':true}},tx,'2026-10-03'),null);
  eq('Zamknięcie – pusty miesiąc',closeDueP({},tx,'2026-11-03'),null);
  const D={cfg:{accs:[],cats:[],fixed:[],years:[]},tx,slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2026-10-01T12:00:00').getTime()},hraw:{}};
  const c1=todayItems(D,{today:'2026-10-01',checks:false}).find(x=>x.k=='close'),c3=todayItems(D,{today:'2026-10-03',checks:false}).find(x=>x.k=='close');
  eq('Na dziś – zamknięcie, powiadomienie 1. dnia',!!c1&&!c1.quiet&&c3.quiet,true);
}
/* ---------- 💼 dzień wypłaty z pasków → 🗓️ zamknięcie dzień przed wypłatą, osobno dla każdego ---------- */
{ const inc=(id,date,src,amt=500000)=>({id,type:'inc',amount:amt,date,sub:'p',acc:'a',slip:src});
  const cfg={accs:[{id:'a',grp:'cur',owner:'Mati'}],cats:[],fixed:[],years:[],incs:[{id:'sM',who:'Mati',kind:'uop',day:10},{id:'sW',who:'Wercia',kind:'uop',day:28}]};
  /* Mati: 10. lipca (pt), 10. sierpnia (pn), 10. września (czw) → zwykle 10.; 10.10.2026 to sobota → piątek 9.10 */
  const tx=[inc('m7','2026-07-10','sM'),inc('m8','2026-08-10','sM'),inc('m9','2026-09-10','sM'),{id:'e',type:'exp',amount:100,date:'2026-09-12',sub:'s',acc:'a'},{id:'e2',type:'exp',amount:100,date:'2026-10-02',sub:'s',acc:'a'},
    /* Wercia: 31.07 (pt), 31.08 (pn), 30.09 (śr) – zawsze ostatni dzień → „koniec miesiąca”; 31.10.2026 to sobota → piątek 30.10 */
    inc('w7','2026-07-31','sW'),inc('w8','2026-08-31','sW'),inc('w9','2026-09-30','sW')];
  eq('Wypłata – Mati w październiku (sobota → piątek)',paydayP(cfg,tx,'Mati','2026-10').date,'2026-10-09');
  eq('Wypłata – wzór Werci: koniec miesiąca',payPatternP(tx,cfg.incs[1],'2026-10'),{end:true});
  eq('Wypłata – Wercia w październiku',paydayP(cfg,tx,'Wercia','2026-10').date,'2026-10-30');
  /* zawsze 30.: 30.07 (czw, a 31.07 to piątek – dzień roboczy), 28.08 (30.08 to niedziela), 30.09 → „30.”, nie „koniec miesiąca” (31.12 czekałoby dzień za późno) */
  eq('Wypłata 30. dnia to nie koniec miesiąca',payPatternP([inc('x7','2026-07-30','sW'),inc('x8','2026-08-28','sW'),inc('x9','2026-09-30','sW')],cfg.incs[1],'2026-10'),{day:30});
  /* audyt 2: 30.09, 30.10 (31.10 to sobota), 30.11 nie rozstrzyga „30.” czy „koniec” – dzień wpisany przy źródle (30) albo starsza historia (31.08 pn, a wypłata 30.08?) */
  const t30=[inc('y9','2026-09-30','sW'),inc('y10','2026-10-30','sW'),inc('y11','2026-11-30','sW')];
  eq('Wypłata 30. bez rozstrzygnięcia – dzień ze źródła; starsza wypłata 31. = koniec; bez dnia – koniec',[payPatternP(t30,{...cfg.incs[1],day:30},'2026-12'),payPatternP([inc('y7','2026-07-31','sW'),...t30],{...cfg.incs[1],day:30},'2026-12'),payPatternP(t30,{...cfg.incs[1],day:0},'2026-12')],[{day:30},{end:true},{end:true}]);
  eq('Wypłata – Wercia w listopadzie (30.11 to poniedziałek)',paydayP(cfg,tx,'Wercia','2026-11').date,'2026-11-30');
  eq('Zamknięcie – Mati dzień przed wypłatą',closeDueP({},tx,'2026-10-08',cfg,'Mati'),{ym:'2026-09',n:0,start:'2026-10-08',pay:'2026-10-09'});
  eq('Zamknięcie – Mati jeszcze nie 7.10',closeDueP({},tx,'2026-10-07',cfg,'Mati'),null);
  eq('Zamknięcie – Mati ostatni dzień okna (9 dni po wypłacie)',closeDueP({},tx,'2026-10-18',cfg,'Mati')?.ym,'2026-09');
  eq('Zamknięcie – Mati po oknie',closeDueP({},tx,'2026-10-19',cfg,'Mati'),null);
  eq('Zamknięcie – Wercia 29.10 zamyka październik',closeDueP({},tx,'2026-10-29',cfg,'Wercia'),{ym:'2026-10',n:0,start:'2026-10-29',pay:'2026-10-30'});
  eq('Zamknięcie – Wercia 3.11 dalej październik',closeDueP({},tx,'2026-11-03',cfg,'Wercia')?.ym,'2026-10');
  eq('Zamknięcie – Wercia 9.10 jeszcze wrzesień (okno 29.09–9.10)',closeDueP({},tx,'2026-10-09',cfg,'Wercia')?.ym,'2026-09');
  eq('Zamknięcie – Wercia nie 10.10',closeDueP({},tx,'2026-10-10',cfg,'Wercia'),null);
  /* the salary came earlier than expected (7.10) → the real day counts */
  const tx2=[...tx,inc('m10','2026-10-07','sM')];
  eq('Wypłata – prawdziwy dzień, gdy już wpłynęła',paydayP(cfg,tx2,'Mati','2026-10'),{date:'2026-10-07',real:true,nom:10,src:'sM'});
  eq('Zamknięcie – okno od dnia przed prawdziwą wypłatą',closeDueP({},tx2,'2026-10-06',cfg,'Mati')?.start,'2026-10-06');
  /* no payslip yet → the day typed at the source; no source → the first 10 days of a month */
  eq('Wypłata – bez pasków dzień ze źródła',paydayP(cfg,[],'Mati','2026-11').date,'2026-11-10');
  eq('Zamknięcie – bez źródła dochodu od 1. dnia',closeDueP({},tx,'2026-10-03',{...cfg,incs:[]},'Mati')?.ym,'2026-09');
  eq('Następne liczenie nadwyżki – Mati',nextCloseP(cfg,tx,'Mati','2026-10-20'),'2026-11-09');
  /* 20.12.2026 = niedziela → wypłata w piątek 18.12, ale zamyka się grudzień (dzień zwykły = 20.), a nie znowu listopad */
  const c20={...cfg,incs:[{id:'s20',who:'Mati',kind:'uop',day:20}]},t20=[...['2026-09-21','2026-10-20','2026-11-20'].map((d,i)=>inc('x'+i,d,'s20')),{id:'xe',type:'exp',amount:100,date:'2026-12-02',sub:'s',acc:'a'}];
  eq('Wypłata 20. w niedzielę → piątek 18.12',paydayP(c20,t20,'Mati','2026-12').date,'2026-12-18');
  eq('Zamknięcie – wypłata 20. przesunięta na 18.12 zamyka grudzień',closeDueP({},t20,'2026-12-17',c20,'Mati')?.ym,'2026-12');
  eq('Zamknięcie – grudzień też gdy pensja naprawdę wpłynęła 18.12',closeDueP({},[...t20,inc('x9','2026-12-18','s20')],'2026-12-20',c20,'Mati')?.ym,'2026-12');
  /* wypłata 1. dnia: 1.08.2026 = sobota → 31.07; zamyka lipiec, a pensja z 31.07 należy do sierpnia */
  const c1={...cfg,incs:[{id:'s1',who:'Mati',kind:'uop',day:1}]},t1=['2026-05-01','2026-06-01','2026-07-01'].map((d,i)=>inc('y'+i,d,'s1'));
  eq('Wypłata 1. w sobotę → 31.07',paydayP(c1,t1,'Mati','2026-08').date,'2026-07-31');
  eq('Zamknięcie – wypłata 1.08 przesunięta na 31.07 zamyka lipiec',closeDueP({},t1,'2026-07-30',c1,'Mati')?.ym,'2026-07');
  const t1b=[...t1,inc('y9','2026-07-31','s1')];
  eq('Pensja z 31.07 to prawdziwa wypłata sierpnia',paydayP(c1,t1b,'Mati','2026-08'),{date:'2026-07-31',real:true,nom:1,src:'s1'});
  eq('Wypłata 20.06.2026 (sobota) → 19.06, zamyka czerwiec',closeDueP({},[...['2026-03-20','2026-04-20','2026-05-20'].map((d,i)=>inc('z'+i,d,'s20')),{id:'ze',type:'exp',amount:100,date:'2026-06-02',sub:'s',acc:'a'}],'2026-06-18',c20,'Mati')?.ym,'2026-06');
  /* personal and shared steps; steps from before the split count for whoever ticked them */
  const old={closeM:{'2026-09':{steps:{bank:{by:'Mati'},prev:{by:'Wercia'},casc:{by:'Wercia'}}}}};
  eq('Zamknięcie – stare kroki: Mati (bank + wspólny „ponad plan”)',closeStateP(old,'2026-09','Mati').n,2);
  eq('Zamknięcie – stare kroki: Wercia (nadwyżka + wspólny „ponad plan”)',closeStateP(old,'2026-09','Wercia').n,2);
  const nw={closeM:{'2026-09':{steps:{bank:{by:'Mati'},plan:{by:'Mati'}},p:{Mati:{steps:{bank:null,goals:{by:'Mati'}}}}}}};
  eq('Zamknięcie – cofnięty krok nie wraca ze starych',closeStateP(nw,'2026-09','Mati').steps.bank,null);
  eq('Zamknięcie – wspólny plan liczy się Werci',closeStateP(nw,'2026-09','Wercia').n,1);
  eq('Zamknięcie – dawniej zamknięty miesiąc zamknięty u obojga',!!closeStateP({closeM:{'2026-09':{done:{by:'Mati'}}}},'2026-09','Wercia').done,true);
  eq('Zamknięcie – „Pomiń” jednej osoby',closeDueP({checkIgnore:{'close:2026-09:Mati':true}},tx,'2026-10-08',cfg,'Mati'),null);
  const D={cfg,tx,slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2026-10-01T12:00:00').getTime()},hraw:{}};
  const L=todayItems(D,{today:'2026-10-08',checks:false}).filter(x=>x.k=='close');
  eq('Na dziś – 8.10 zamknięcie Matiego z powiadomieniem, Werci po cichu',L.map(x=>[x.who,x.quiet]),[['Mati',false],['Wercia',true]]);
}
/* ---------- ⚠️ nie starczy na rachunki (prognoza salda do końca miesiąca) ---------- */
{ const accs=[{id:'w',grp:'cur',owner:'Wspólne',open:30000},{id:'m',grp:'cur',owner:'Mati',open:500000}],czynsz={id:'fc',name:'Czynsz',amount:185000,day:10,acc:'w',kind:'exp',sub:'s'};
  /* 300 zł na wspólnym, czynsz 1 850 zł 10.11 → brakuje 1 550 zł */
  eq('Nie starczy – 7 dni do przodu: 28.11 widać czynsz z 2.12',shortP({accs,fixed:[{...czynsz,day:2}]},[{id:'pn',type:'exp',amount:185000,date:'2026-11-02',acc:'m',fixedId:'fc',sub:'s'}],'2026-11-28').map(x=>[x.date,x.miss]),[['2026-12-02',155000]]);
  eq('Nie starczy – wydatek roczny z subkonta kopert',shortP({accs:[...accs,{id:'y',grp:'sub',owner:'Wspólne',open:10000}],years:[{id:'oc',name:'OC',amount:90000,month:11,day:20,every:12}]},[],'2026-11-15','y').map(x=>[x.acc,x.name,x.miss]),[['y','📅 OC',80000]]);
  eq('Nie starczy – czynsz',shortP({accs,fixed:[czynsz]},[],'2026-11-03'),[{acc:'w',bal:30000,date:'2026-11-10',name:'Czynsz',amount:185000,miss:155000,fid:'fc'}]);
  /* stały przelew 3 000 zł z konta Matiego 5.11 → wystarczy; ten sam przelew dopiero 12.11 → dalej brakuje */
  eq('Nie starczy – zrzutka przed czynszem',shortP({accs,fixed:[czynsz,{id:'fz',name:'Na wspólne',amount:300000,day:5,acc:'m',to:'w',kind:'tr'}]},[],'2026-11-03'),[]);
  eq('Nie starczy – zrzutka po czynszu',shortP({accs,fixed:[czynsz,{id:'fz',name:'Na wspólne',amount:300000,day:12,acc:'m',to:'w',kind:'tr'}]},[],'2026-11-03')[0]?.miss,155000);
  /* czynsz już odhaczony → nic */
  eq('Nie starczy – zapłacone',shortP({accs,fixed:[czynsz]},[{id:'p',type:'exp',amount:185000,date:'2026-11-02',acc:'w',fixedId:'fc',sub:'s'}],'2026-11-03'),[]);
  /* pensja na to konto zwykle 8. (8.11 to niedziela → piątek 6.11), ostatnia 2 000 zł → pokryje czynsz */
  const sal=[{id:'s10',type:'inc',amount:200000,date:'2026-10-08',acc:'w',slip:'src'},{id:'e10',type:'exp',amount:200000,date:'2026-10-20',acc:'w',sub:'s'}];
  eq('Nie starczy – pensja przyjdzie przed czynszem',shortP({accs,fixed:[czynsz],incs:[{id:'src',who:'Mati',acc:'w',day:8}]},sal,'2026-11-03'),[]);
  /* pensja z paska: wpływ 2 000 zł, ale 300 zł potrąceń (osobne wydatki slipOf na tym samym koncie) → na czynsz jest 300 + 1 700 = 2 000 zł, brakuje 150 zł (audyt 23.11) */
  const salD=[{id:'s10',type:'inc',amount:200000,date:'2026-10-08',acc:'w',slip:'src'},{id:'d10',type:'exp',amount:30000,date:'2026-10-08',acc:'w',sub:'s',slipOf:'s10'},{id:'e10',type:'exp',amount:170000,date:'2026-10-20',acc:'w',sub:'s'}];
  eq('Nie starczy – pensja bez potrąceń z paska',shortP({accs,fixed:[{...czynsz,amount:215000}],incs:[{id:'src',who:'Mati',acc:'w',day:8}]},salD,'2026-11-03').map(x=>x.miss),[15000]);
  const D={cfg:{accs,cats:[],fixed:[czynsz],years:[]},tx:[],slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2026-11-01T12:00:00').getTime()},hraw:{}};
  const it=d=>todayItems(D,{today:d,checks:false}).find(x=>x.icon=='⚠️');
  eq('Na dziś – brak na czynsz, „Przelej” na brakującą kwotę',it('2026-11-03').go,{a:'tr',to:'w',amount:155000});
  eq('Na dziś – brak dla obojga (konto wspólne)',it('2026-11-03').who,null);
  eq('Na dziś – powiadomienie pierwszego dnia (1.11), potem cicho, znowu dzień przed',[it('2026-11-01').quiet,it('2026-11-03').quiet,it('2026-11-09').quiet],[false,true,false]);
  eq('Na dziś – w dniu czynszu pilne',it('2026-11-10').k,'bad');
  /* „Wiem” 28.11 przy czynszu z 2.12 → nie wraca 1.12 (klucz z miesiącem terminu, audyt 23.11) */
  { const c2={...czynsz,day:2},paid=[{id:'pn',type:'exp',amount:185000,date:'2026-11-02',acc:'w',fixedId:'fc',sub:'s'}],D2={...D,cfg:{...D.cfg,fixed:[c2]},tx:paid};
    const k=todayItems(D2,{today:'2026-11-28',checks:false}).find(x=>x.icon=='⚠️')?.key;
    eq('Na dziś – „Wiem” przy terminie w następnym miesiącu działa po 1.',[k,todayItems({...D2,hraw:{checkIgnore:{[k]:true}}},{today:'2026-12-01',checks:false}).some(x=>x.icon=='⚠️')],['short:w:fc:2026-12',false]); }
}
/* ---------- 🔁 powtarzający się przelew → stały przelew ---------- */
{ const accs=[{id:'m',grp:'cur',name:'Konto Mati'},{id:'w',grp:'cur',name:'Konto wspólne'}],T=(id,d,a)=>({id,type:'tr',amount:a,date:d,acc:'m',to:'w',note:'na wspólne'});
  const tx=[T('t8','2026-08-02',300000),T('t9','2026-09-02',300000),T('t10','2026-10-02',310000)];
  const r=recurringP({accs,fixed:[]},tx,'2026-10-25').find(x=>x.kind=='tr');
  eq('Stały przelew – podpowiedź',r&&[r.key,r.name,r.amount,r.day],['rec:tr:m>w','Konto Mati → Konto wspólne',310000,2]);
  eq('Stały przelew – już jest w 📌 Stałe',recurringP({accs,fixed:[{id:'f',kind:'tr',acc:'m',to:'w',amount:300000,day:2}]},tx,'2026-10-25').filter(x=>x.kind=='tr'),[]);
  eq('Stały przelew – „Nie, dzięki”',recurringP({accs,fixed:[]},tx,'2026-10-25',{'rec:tr:m>w':true}).filter(x=>x.kind=='tr'),[]);
  // podpowiedź tylko dla właściciela konta, z którego idzie przelew (Mati); z konta wspólnego – dla obojga
  const D=(A,T2)=>todayItems({cfg:{accs:A,cats:[],fixed:[],years:[]},tx:T2,slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2026-10-25T12:00:00').getTime()},hraw:{}},{today:'2026-10-25'}).find(x=>x.k=='rec');
  eq('Podpowiedź stałego przelewu – czyja',D([{...accs[0],owner:'Mati'},{...accs[1],owner:'Wspólne'}],tx)?.who,'Mati');
  eq('Podpowiedź z konta wspólnego – dla obojga',D([{...accs[0],owner:'Wspólne'},{...accs[1],owner:'Wspólne'}],tx)?.who,null);
}
/* ---------- 🎓 ulga dla młodych (do 26 lat, limit 85 528 zł) ---------- */
{ // 10 000 zł brutto w całości w limicie: ZUS 1 371 i zdrowotna 776,61 jak zwykle, podatku 0 → na konto 7 852,39 zł
  const src={kind:'uop'},sl={comp:[{a:1000000}]},o=suggest(src,sl,undefined,8552800);
  eq('Młodzi – ZUS bez zmian',o.zus,137100);eq('Młodzi – zdrowotna bez zmian',o.health,77661);eq('Młodzi – podatek 0',o.tax,0);eq('Młodzi – zwolnione',o.young,1000000);
  eq('Młodzi – netto',calcNet(src,{...sl,...o}),785239);
  // w limicie zostało 4 000 zł: opodatkowane 6 000 zł, ZUS odliczany w 60% (822,60), koszty 250 → podstawa 4 927,40 → 4 927 zł,
  // 12% = 591,24 − 300 = 291,24 → 291 zł; na konto 10 000 − 1 371 − 776,61 − 291 = 7 561,39 zł
  const q=suggest(src,sl,undefined,400000);eq('Młodzi – część ponad limit, podstawa',q.base,492700);eq('Młodzi – część ponad limit, podatek',q.tax,29100);
  eq('Młodzi – część ponad limit, netto',calcNet(src,{...sl,...q}),756139);
  eq('Młodzi – brak ulgi = jak zwykle',suggest(src,sl,undefined,null).tax,70500);
  // podstawa zapisywana przy pasku (do progu 32% i PIT-11) – bez zwolnionej części
  eq('Młodzi – podstawa paska',baseOf(src,{...sl,zus:137100,kup:25000,young:400000}),492700);eq('Podstawa paska bez ulgi',baseOf(src,{...sl,zus:137100,kup:25000}),837900);
  // z netto: 7 852,39 zł na konto → ok. 10 000 zł brutto
  {const r=fromNet(src,785239,0,undefined,8552800);eq('Młodzi z netto – brutto',Math.abs(r.b-1000000)<=2,true);eq('Młodzi z netto – rachunek',calcNet(src,{comp:[{a:r.b}],...r}),785239)}
  // koniec ulgi: dzień 26. urodzin włącznie; 29 lutego → 28 lutego w zwykłym roku
  eq('26. urodziny',youngUntil('2001-05-12'),'2027-05-12');eq('26. urodziny – 29 lutego',youngUntil('2000-02-29'),'2026-02-28');eq('Bez daty',youngUntil(''),'');
  // limit liczony ze wszystkich pasków tej osoby w roku: 9 000 + 135 PPK pracodawcy (stary pasek bez „young”) + 5 000 zapisane = 14 135 zł → zostaje 71 393 zł
  const slips={'2025-12':{a:{who:'Wercia',kind:'uop',comp:[{a:900000}],date:'2025-12-10'}},'2026-01':{a:{who:'Wercia',kind:'uop',comp:[{a:900000}],ppkEmp:13500,date:'2026-01-10'},m:{who:'Mati',kind:'uop',comp:[{a:900000}],date:'2026-01-10'}},'2026-02':{a:{who:'Wercia',kind:'uop',comp:[{a:900000}],young:500000,date:'2026-02-10'}},'2026-04':{a:{who:'Wercia',kind:'uop',comp:[{a:900000}],date:'2026-04-10'}}};
  const incs=[{id:'a',who:'Wercia',kind:'uop'},{id:'b',who:'Wercia',kind:'zlec'},{id:'m',who:'Mati',kind:'uop'}];
  eq('Młodzi – limit z innych pasków',youngLeft(slips,incs,incs[1],'2001-05-12','2026-03','2026-03-10'),7139300);
  eq('Młodzi – po 26. urodzinach brak',youngLeft(slips,incs,incs[1],'2001-05-12','2027-05','2027-05-13'),null);
  eq('Młodzi – w dniu urodzin jeszcze tak',youngLeft({},incs,incs[1],'2001-05-12','2027-05','2027-05-12'),8552800);
  eq('Młodzi – dzieło bez ulgi',youngLeft(slips,incs,{id:'d',who:'Wercia',kind:'dzielo'},'2001-05-12','2026-03','2026-03-10'),null);
  eq('Młodzi – pasek po urodzinach nie zużywa limitu',youngLeft(slips,incs,incs[1],'2000-03-15','2026-05','2026-03-14'),8552800-900000-13500-500000);
  // „Na dziś” miesiąc przed 26. urodzinami: koniec ulgi i ok. 705 zł mniej (podatek z ostatniego paska 10 000 zł)
  const D={cfg:{accs:[],cats:[],fixed:[],years:[],incs:[{id:'a',who:'Wercia',kind:'uop',day:10}]},tx:[],slips:{'2027-04':{a:{comp:[{a:1000000}]}}},hold:{},debts:{},market:{},backup:null,hraw:{birth:{Wercia:'2001-05-12'}}};
  const yi=todayItems(D,{today:'2027-04-20',checks:false}).find(x=>x.k=='young');eq('Na dziś – koniec ulgi',!!yi&&yi.who=='Wercia'&&yi.text.includes('705,00'),true);
  eq('Na dziś – za wcześnie',todayItems(D,{today:'2027-03-20',checks:false}).some(x=>x.k=='young'),false);
}

/* ---------- 🏛️ obligacje i podatek Belki ---------- */
{ // EDO: 1. rok 6%, 2. rok = inflacja ze stycznia 2025 (4,9%) + marża 2% = 6,9%; po 2 latach 10 000 zł × 1,06 × 1,069 = 11 331,40 zł; Belka 19% od 1 331,40 = 252,97 zł
  const b={type:'EDO',first:6},macro={inflH:{'2025-01':4.9}},it={kind:'obl',bond:b,lots:{a:{date:'2024-03-15',qty:100,price:100}}};
  eq('EDO – oprocentowanie lat',bondYears(b,macro,'2024-03-15').slice(0,2).map(x=>x.r),[6,6.9]);
  const v=instValue(it,{name:'Konto maklerskie'},'2026-03-15',macro);eq('EDO – wartość po 2 latach',v.value,1133140);eq('EDO – podatek Belki',v.tax,25297);eq('EDO – na rękę',v.net,1107843);
  eq('EDO na IKE – bez podatku',instValue(it,{name:'IKE',wrap:'ike'},'2026-03-15',macro).tax,0);
  // COI (odsetki wypłacane co roku): 6,5% i 4,9% + 1,5% = 6,4% → po 2 latach wypłacono 650 + 640 = 1 290 zł, wartość = nominał
  const c=instValue({kind:'obl',bond:{type:'COI',first:6.5},lots:{a:{date:'2024-03-15',qty:100,price:100}}},{name:'Konto'},'2026-03-15',macro);
  eq('COI – wypłacone odsetki',c.paid,129000);eq('COI – wartość',c.value,1000000);
  // akcje: 10 szt. po 100 zł, teraz 130 zł → zysk 300 zł, Belka 57 zł
  const s=instValue({kind:'akcje',price:130,lots:{a:{date:'2026-01-02',kind:'buy',qty:10,price:100,fx:1,fee:0}}},{name:'Konto'},'2026-10-01');
  eq('Akcje – wartość',s.value,130000);eq('Akcje – zysk',s.gain,30000);eq('Akcje – Belka',s.tax,5700);
  eq('Limit IKE 2026',limitOf({name:'IKE',wrap:'ike'},'2026'),2826000);
/* audyt 2 – przepisy bez testu (wyniki policzone niezależnie):
   KUP 300 zł (dojeżdżający); zlecenie z prawami autorskimi 50%: 3 000 − ZUS 13,71% (411,30) = 2 588,70 × 50% = 1 294,35 zł;
   ryczałt najmu 120 000 zł = 100 000 × 8,5% + 20 000 × 12,5% = 11 000 zł; IKZE-JDG 2026 = 16 956 zł;
   wcześniejszy wykup: COI 2 zł, ROR 0,50 zł, DOR 0,70 zł za sztukę, najwyżej odsetki */
  eq('Przepisy: KUP 300 zł, zlecenie KUP 50%, najem 12,5% ponad 100 000 zł, IKZE-JDG 2026',[suggest({kind:'uop',kup:300},{comp:[{a:600000}]}).kup,suggest({kind:'zlec',kup:50},{comp:[{a:300000}]}).kup,rentTaxRaw(12000000),limitOf({grp:'inv',wrap:'ikze',jdg:true},'2026')],[30000,129435,1100000,1695600]);
  eq('Obligacje: opłata za wcześniejszy wykup COI / ROR / DOR (10 szt.), najwyżej odsetki',[bondFee('COI',10,99999),bondFee('ROR',10,99999),bondFee('DOR',10,99999),bondFee('COI',10,1500)],[2000,500,700,1500]);
  eq('FIRE – cel osiągnięty',fireMonths(200,100,10),0);
}

/* ---------- 🔻 zobowiązania i raty ---------- */
{ // kredyt 100 000 zł, 7,2% rocznie, 120 rat równych → 1 171,42 zł (wzór na annuitet, jak w kalkulatorach banków)
  const d={id:'k',dir:'owe',start:10000000,rate:7.2,until:'2036-09-25',mode:'auto'};
  const r=rataP(d,[],'2026-10-25');eq('Rata równa',r.amt,117142);eq('Rata równa – odsetki 1. raty',r.int,60000);
  eq('Rata malejąca',rataP({...d,amort:'dec'},[],'2026-10-25').amt,143333); // 100 000/120 = 833,33 + odsetki 600 zł
  // pożyczka 10 000 zł na 12%: rata 1 000 zł → 100 zł odsetek, 900 zł kapitału; druga wpłata w tym samym miesiącu (500 zł) – cała na kapitał; spłata całości 1 000 zł – sam kapitał
  const p={id:'p',dir:'owe',start:1000000,rate:12,mode:'auto'};
  const T=[{debt:'p',amount:100000,date:'2026-01-10'},{debt:'p',amount:50000,date:'2026-01-20'},{debt:'p',amount:100000,date:'2026-02-10',payoff:true}];
  eq('Pozostało do spłaty',debtStateP(p,T,'2026-03-01').left,760000);
  eq('Pożyczka bez odsetek',debtStateP({id:'z',dir:'owe',start:500000,mode:'auto'},[{debt:'z',amount:100000,date:'2026-01-01'}],'2026-02-01').left,400000);
  eq('Odłożone na spłatę',savedP('p',[{save:{p:30000}},{save:{p:-10000}},{save:{x:5}}]),20000);
}

/* ---------- 👛 salda, budżet, drobne ---------- */
{ const cfg={accs:[{id:'a',open:100000},{id:'b',open:0},{id:'e',open:0,cur:'EUR'}],
    cats:[{id:'ci',type:'inc',subs:[{id:'pen',name:'Pensja'}]},{id:'ce',type:'exp',subs:[{id:'jed',name:'Zakupy'},{id:'kot',name:'Karma'}]}]};
  const tx=[{type:'exp',amount:20000,date:'2026-10-02',acc:'a',sub:'jed',who:'Mati'},{type:'inc',amount:500000,date:'2026-10-10',acc:'a',sub:'pen'},
    {type:'tr',amount:10000,date:'2026-10-11',acc:'a',to:'b'},{type:'adj',amount:5000,date:'2026-10-12',acc:'a'},
    {type:'inc',amount:5000,date:'2026-10-13',acc:'a',sub:'jed',refundOf:'x',who:'Mati'},
    {type:'tr',amount:43000,amount2:10000,date:'2026-10-14',acc:'a',to:'e'},{type:'exp',amount:2000,date:'2026-10-15',acc:'e',sub:'kot'},
    {type:'exp',amount:9900,date:'2026-11-01',acc:'a',sub:'jed'}];
  // 1 000 − 200 + 5 000 − 100 + 50 + 50 (zwrot) − 430 = 5 370 zł do końca października
  eq('Saldo konta',balance(cfg,tx,'a','2026-11-01'),537000);eq('Saldo konta – przelew przychodzący',balance(cfg,tx,'b','2026-11-01'),10000);
  eq('Saldo konta w euro (kwota, która wpłynęła)',balance(cfg,tx,'e','2026-11-01'),8000);
  eq('Wydane na pozycji (zwrot zmniejsza)',actuals(cfg,tx,'2026-10').jed,15000);
  const A=agg(cfg,tx,'2026-10');eq('Budżet – przychody',A.inc,500000);eq('Budżet – wydatki tylko w zł',A.exp,15000);eq('Budżet – euro osobno',A.fx.exp.EUR,2000);
  eq('Budżet – kto wydał (po zwrocie)',A.who.Mati,15000);
  // konto 'a' bez właściciela i bez imienia w nazwie = wspólne: 200 − 50 zwrotu = 150 zł z konta wspólnego
  eq('Budżet – z czyjego konta (po zwrocie)',A.own['Wspólne'],15000);
}
/* ---------- 📅 wydatki roczne w planie miesiąca płatności ---------- */
{ const cfg={accs:[],cats:[],years:[{id:'oc',name:'OC',amount:120000,month:3,every:12,sub:'ub'},{id:'op',name:'Opony',amount:40000,month:4,every:6,sub:'op'},{id:'pr',name:'Przegląd',amount:20000,month:5,every:24,sub:'pr',last:'2026-05'}]};
  const plans={'2027-03':{ub:5000,jed:150000}},tx=[];
  eq('Roczne – marzec: plan pozycji + OC',planOf(cfg,plans,tx,'2027-03').ub,125000);eq('Roczne – reszta planu bez zmian',planOf(cfg,plans,tx,'2027-03').jed,150000);
  eq('Roczne – kwiecień bez OC',planOf(cfg,plans,tx,'2027-04').ub,undefined);
  eq('Roczne – co pół roku: kwiecień i październik',[yearDueIn(cfg.years[1],'2027-04'),yearDueIn(cfg.years[1],'2027-10'),yearDueIn(cfg.years[1],'2027-07')],[true,true,false]);
  eq('Roczne – co 2 lata od ostatniej zapłaty',[yearDueIn(cfg.years[2],'2027-05'),yearDueIn(cfg.years[2],'2028-05')],[false,true]);
  /* 📅 a new / edited „every 2 years” without `last`: the first term = the nearest such month (from 23.11.2026: May → 2027-05, November → 2026-11 now) */
  eq('Co 2 lata – pierwszy termin najbliższy (maj)',yearLastFor(5,24,'2026-11'),'2025-05');
  eq('Co 2 lata – ten miesiąc to już termin',yearLastFor(11,24,'2026-11'),'2024-11');
  eq('Co 2 lata – zmiana miesiąca po zapłacie 2026-04 (następny 2028-04 → marzec 2028)',yearLastFor(3,24,'2026-11','2028-04'),'2026-03');
  eq('Co 2 lata – kwiecień → maj',yearLastFor(5,24,'2026-11','2028-04'),'2026-05');
  eq('Co 2 lata – z yearLastFor plan tylko co drugi rok',[yearDueIn({month:5,every:24,last:yearLastFor(5,24,'2026-11')},'2027-05'),yearDueIn({month:5,every:24,last:'2025-05'},'2028-05')],[true,false]);
  eq('Co rok – bez last',yearLastFor(5,12,'2026-11'),null);
  // OC zapłacone już w lutym (1 150 zł) – w lutym plan = zapłacone, w marcu nie drugi raz
  const paid=[{type:'exp',amount:115000,date:'2027-02-20',sub:'ub',yearId:'oc'}];
  eq('Roczne – zapłacone wcześniej: plan w miesiącu zapłaty',planOf(cfg,{},paid,'2027-02').ub,115000);eq('Roczne – zapłacone wcześniej: bez planu w terminie',planOf(cfg,{},paid,'2027-03').ub,undefined);
}
/* ---------- 📅 przypomnienia: termin wydatku rocznego, podatek od najmu, PIT ---------- */
{ const oc={id:'oc',name:'OC',amount:120000,month:3,day:15,every:12,sub:'ub'};
  eq('Termin rocznego – 10 dni przed',yearPayP(oc,[],'2027-03-05'),{m:'2027-03',due:'2027-03-15',n:10});
  eq('Termin rocznego – za wcześnie (23 dni)',yearPayP(oc,[],'2027-02-20'),null);
  eq('Termin rocznego – po terminie, niezapłacone',yearPayP(oc,[],'2027-04-10')?.n,-26);
  eq('Termin rocznego – zapłacone',yearPayP(oc,[{type:'exp',amount:120000,date:'2027-03-02',yearId:'oc'}],'2027-03-05'),null);
  /* every 3 months / every month: the payment of the previous quarter / month does not hide this one (earlyN) */
  {const q={id:'q3',name:'Kwartalne',amount:30000,month:1,day:15,every:3},m1={id:'m1',name:'Miesięczne',amount:5000,month:1,day:20,every:1};
   eq('Termin kwartalnego – styczniowa zapłata nie ukrywa kwietnia',yearPayP(q,[{type:'exp',amount:30000,date:'2026-01-14',yearId:'q3'}],'2026-04-05'),{m:'2026-04',due:'2026-04-15',n:10});
   eq('Termin kwartalnego – zapłacone w marcu za kwiecień',yearPayP(q,[{type:'exp',amount:30000,date:'2026-03-20',yearId:'q3'}],'2026-04-05'),null);
   eq('Termin miesięcznego – październikowa zapłata nie ukrywa listopada',yearPayP(m1,[{type:'exp',amount:5000,date:'2026-10-20',yearId:'m1'}],'2026-11-10'),{m:'2026-11',due:'2026-11-20',n:10});
   eq('Termin miesięcznego – zapłacone w tym miesiącu',yearPayP(m1,[{type:'exp',amount:5000,date:'2026-11-08',yearId:'m1'}],'2026-11-10'),null)}
  const D=(fixed,tx,today)=>todayItems({cfg:{accs:[{id:'a',grp:'cur',owner:'Wercia'}],cats:[],fixed,years:[]},tx,slips:{},hold:{},debts:{},market:{},backup:{at:new Date(today+'T12:00:00').getTime()},hraw:{}},{today,checks:false});
  const naj={id:'fn',name:'Najem',kind:'inc',amount:300000,day:10,sub:'x',acc:'a',najem:'m'},rent=[{type:'inc',amount:300000,date:'2027-02-10',acc:'a',sub:'x',fixedId:'fn'}];
  const it=D([naj],rent,'2027-03-05').find(x=>x.icon=='🏠'&&/Ryczałt/.test(x.text));eq('Najem – ryczałt 8,5% z 3 000 zł',/255,00/.test(it?.text||''),true);eq('Najem – czyje (właściciel konta)',it?.who,'Wercia');
  eq('Najem co kwartał – w marcu nic',D([{...naj,najem:'q'}],rent,'2027-03-05').some(x=>/Ryczałt/.test(x.text)),false);
  // kwartał styczeń–marzec: 3 000 + 3 000 zł → 8,5% = 510 zł
  eq('Najem co kwartał – w kwietniu za styczeń–marzec',/510,00/.test(D([{...naj,najem:'q'}],[...rent,{...rent[0],date:'2027-01-10'}],'2027-04-05').find(x=>/Ryczałt/.test(x.text))?.text||''),true);
  eq('Najem – PIT-28 w lutym jeszcze nie',D([naj],rent,'2027-02-03').some(x=>/PIT-28/.test(x.text)),false);
  {const p28=D([naj],rent,'2027-03-01').find(x=>/PIT-28/.test(x.text));eq('Najem – PIT-28 od 1 marca, termin 30 kwietnia',[/30 kwietnia/.test(p28?.text||''),p28?.later,p28?.quiet],[true,true,false]);
   eq('Najem – PIT-28 20 kwietnia na dziś',D([naj],rent,'2027-04-20').find(x=>/PIT-28/.test(x.text))?.later,false);
   /* wspólny najem: PIT-28 każdego osobno; „Złożone” Matiego nie chowa Werci, stary wspólny klucz chowa oboje */
   const T=ig=>todayItems({cfg:{accs:[{id:'a',grp:'cur',owner:'Wspólne'}],cats:[],fixed:[naj],years:[]},tx:rent,slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2027-03-05T12:00:00').getTime()},hraw:{checkIgnore:ig}},{today:'2027-03-05',checks:false}).filter(x=>/PIT-28/.test(x.text)).map(x=>x.who);
   eq('Najem wspólny – PIT-28 dla obojga, osobno',[T({}),T({'pit28:2026:Mati':true}),T({'pit28:2026':true})],[['Mati','Wercia'],['Wercia'],[]])}
  const pit=D([],[],'2027-03-01').filter(x=>x.key?.startsWith('pit:'));eq('PIT – w marcu dla obojga',pit.map(x=>x.who),['Mati','Wercia']);eq('PIT – 1 marca powiadomienie',pit[0].quiet,false);
  eq('PIT – 5 marca bez powiadomienia (tylko w „Na dziś”)',D([],[],'2027-03-05').find(x=>x.key?.startsWith('pit:')).quiet,true);eq('PIT – w maju już nie',D([],[],'2027-05-02').some(x=>x.key?.startsWith('pit:')),false);
}
/* ---------- 🐷 odłożone = wpłaty, nie zmiana kursów ---------- */
{ const cfg={accs:[{id:'cur',grp:'cur',owner:'Mati',open:500000},{id:'sav',grp:'sav',owner:'Mati',open:0},{id:'ike',grp:'inv',owner:'Mati',wrap:'ike',open:0},
    {id:'ppk',grp:'inv',owner:'Wercia',wrap:'ppk',open:0},{id:'eur',grp:'sav',owner:'Mati',cur:'EUR',open:0}],cats:[]};
  const tx=[{type:'tr',amount:100000,date:'2026-10-02',acc:'cur',to:'sav'},          // +1 000 odłożone
    {type:'tr',amount:30000,date:'2026-10-03',acc:'sav',to:'ike'},                   // przesunięcie między oszczędnościami: 0
    {type:'adj',val:true,amount:50000,date:'2026-10-31',acc:'ike'},                   // kurs ETF +500: zysk, nie odłożone
    {type:'adj',val:true,amount:-8000,date:'2026-10-31',acc:'ppk'},                   // PPK −80: strata
    {type:'tr',amount:20000,date:'2026-10-20',acc:'sav',to:'cur'},                    // wypłata −200
    {type:'inc',amount:15000,date:'2026-10-10',acc:'ppk',ppk:'own'},                  // PPK z pensji +150
    {type:'tr',amount:43000,amount2:10000,date:'2026-10-05',acc:'cur',to:'eur'},     // na konto w euro – nie w złotych
    {type:'tr',amount:7000,date:'2026-11-02',acc:'cur',to:'sav'}];                   // listopad – nie liczy się w październiku
  const F=savFlow(cfg,tx,savIds(cfg),'2026-10');eq('Odłożone w miesiącu (bez kursów)',F.flow,95000);eq('Zmiana kursów osobno',F.gain,42000);
  eq('Odłożone – rok',savFlow(cfg,tx,savIds(cfg),'2026').flow,102000);
  eq('Odłożone – tylko Mati',savFlow(cfg,tx,savIds(cfg,'Mati'),'2026-10').flow,80000);eq('Odłożone – tylko Wercia (PPK)',savFlow(cfg,tx,savIds(cfg,'Wercia'),'2026-10').flow,15000);
  // wartość na koniec października − na początku = odłożone + zmiana kursów (bez konta w euro)
  const v=d=>savIds(cfg).reduce((a,id)=>a+balance(cfg,tx,id,d),0);eq('Odłożone + kursy = przyrost wartości',v('2026-11-01')-v('2026-10-01'),F.flow+F.gain);
  // drobne: 12,30 zł → do 15 zł = 2,70 zł × 2 = 5,40 zł; równe 15,00 zł z „pełnymi drobnymi” → 5 zł × 2
  eq('Drobne',roundUp(1230,{step:5,mult:2}),540);eq('Drobne – równa kwota',roundUp(1500,{step:5,mult:2,full:true}),1000);eq('Drobne – równa kwota bez pełnych',roundUp(1500,{step:5,mult:2}),0);
  eq('Stan pozycji – przekroczona',status('exp',10000,12000).k,'over');
}

/* ---------- ⚡ szybkie liczenie (zapamiętane wyniki) daje to samo co liczenie po kolei ---------- */
{ let seed=7;const R=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648},pick=L=>L[Math.floor(R()*L.length)];
  const cfg={accs:['a','b','c','d'].map((id,i)=>({id,open:i*1000})),cats:[{id:'ci',type:'inc',subs:[{id:'p'}]},{id:'ce',type:'exp',subs:[{id:'x'},{id:'y'}]}]};
  const tx=[];for(let i=0;i<3000;i++){const y=2020+Math.floor(R()*7),m=1+Math.floor(R()*12),d=1+Math.floor(R()*28),date=R()<0.01?undefined:`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const type=pick(['exp','exp','inc','tr','adj']),acc=pick(['a','b','c','d']),to=type=='tr'?pick(['a','b','c','d']):'';
    tx.push({id:'t'+i,type,date,acc,to,amount:Math.floor(R()*50000)-(type=='adj'?20000:0),amount2:type=='tr'&&R()<0.2?Math.floor(R()*9000):undefined,sub:type=='exp'?pick(['x','y']):type=='inc'?'p':'',deleted:R()<0.05})}
  const naiveBal=(id,before)=>{let b=cfg.accs.find(a=>a.id===id)?.open||0;for(const t of tx){if(t.date>=before)continue;if(t.acc===id){if(t.type=='inc'||t.type=='adj'||t.type=='invs')b+=t.amount;else b-=t.amount}if(t.type=='tr'&&t.to===id)b+=t.amount2??t.amount}return b};
  let badB=0;for(const id of ['a','b','c','d','zz'])for(const before of ['2019-01-01','2021-06-15','2023-01-01','2024-07-31','9999-99-99'])if(balance(cfg,tx,id,before)!==naiveBal(id,before))badB++;
  eq('Szybkie salda = liczone po kolei',badB,0);
  const live=tx.filter(t=>!t.deleted&&/^\d{4}-\d\d-\d\d$/.test(t.date||''));let badA=0;
  for(const pre of ['2021','2022-03','2026-12','2019']){const a=agg(cfg,live,pre),n=live.filter(t=>t.date.startsWith(pre)&&(t.type=='exp'||t.type=='inc'));
    const inc=n.filter(t=>t.type=='inc').reduce((s,t)=>s+t.amount,0),exp=n.filter(t=>t.type=='exp').reduce((s,t)=>s+t.amount,0);if(a.inc!==inc||a.exp!==exp)badA++}
  eq('Szybkie sumy miesiąca i roku = liczone po kolei',badA,0);
}

/* ---------- 📌 wykrywanie stałych opłat ---------- */
{ const cfg={accs:[{id:'a'}],cats:[{id:'c',type:'exp',subs:[{id:'s',name:'Chmura'}]}],fixed:[]};
  const tx=['2026-07-05','2026-08-05','2026-09-06','2026-10-05'].map((date,i)=>({type:'exp',amount:1199+i,date,acc:'a',sub:'s',note:'Chmura 200 GB'}));
  eq('Podpowiedź stałej opłaty',recurringP(cfg,tx,'2026-10-20').map(r=>r.name),['Chmura 200 GB']);
  eq('Podpowiedź – „Nie, dzięki”',recurringP(cfg,tx,'2026-10-20',{'rec:chmura gb':true}).length,0);
}

/* ---------- 🧾 nowy rok: przypomnienie o zasadach pensji ---------- */
{ const D=h=>({cfg:{accs:[],cats:[],fixed:[],incs:[{id:'i',who:'Mati',kind:'uop'}]},tx:[],slips:{},hold:{},debts:{},market:{},backup:{at:Date.now()},hraw:h||{}});
  const has=(d,today)=>todayItems(d,{today,checks:false}).some(x=>x.k=='rules');
  eq('Zasady pensji – styczeń 2027 przypomina',has(D(),'2027-01-05'),true);eq('Zasady pensji – w roku zasad nie przypomina',has(D(),'2026-01-05'),false);
  eq('Zasady pensji – „Załatwione” chowa',has(D({checkIgnore:{'rules:2027':true}}),'2027-01-05'),false);eq('Zasady pensji – w marcu już nie',has(D(),'2027-03-05'),false);
  eq('Zasady pensji 2027 – mówi, czego brakuje',/Brakuje jeszcze: JDG/.test(todayItems(D(),{today:'2027-01-05',checks:false}).find(x=>x.k=='rules')?.text||''),true);
}

/* ---------- ⏳ „Na dziś” według pilności: po terminie → dziś → jutro → reszta; daleko = „Wkrótce” ---------- */
{ const F=(id,name,day,x)=>({id,name,amount:10000,day,sub:'s',acc:'a',kind:'exp',...x});
  const L=todayItems({cfg:{accs:[{id:'a',grp:'cur',owner:'Wspólne'}],cats:[],fixed:[F('f1','Czynsz',10),F('f2','Prąd',20),F('f3','Woda',21),F('f4','Internet',5,{until:'2026-12-09'}),F('f5','Gaz',3,{until:'2026-11-05'})],years:[]},
    tx:[{id:'p4',type:'exp',amount:10000,date:'2026-10-05',acc:'a',sub:'s',fixedId:'f4'},{id:'p5',type:'exp',amount:10000,date:'2026-10-03',acc:'a',sub:'s',fixedId:'f5'}],slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2026-10-20T12:00:00').getTime()},hraw:{}},{today:'2026-10-20',checks:false});
  const by=t=>L.find(x=>x.text.includes(t));
  eq('Pilność – po terminie',[by('Czynsz')?.k,todayRank(by('Czynsz'))],['bad',0]);eq('Pilność – dziś',[by('Prąd')?.n,todayRank(by('Prąd'))],[0,1]);eq('Pilność – jutro',[by('Woda')?.n,todayRank(by('Woda'))],[1,2]);
  // umowa: za 50 dni → „Wkrótce”, za 16 dni też (> 14), opłaty z terminem → na dziś
  eq('Umowa za 50 dni – Wkrótce',by('Internet')?.later,true);eq('Umowa za 16 dni – Wkrótce',by('Gaz')?.later,true);eq('Opłaty na dziś – nie Wkrótce',[by('Czynsz'),by('Prąd'),by('Woda')].map(x=>!!x.later),[false,false,false]);
  eq('Umowa za 14 dni – już na dziś',todayItems({cfg:{accs:[{id:'a',grp:'cur',owner:'Wspólne'}],cats:[],fixed:[F('f5','Gaz',3,{until:'2026-11-03'})],years:[]},tx:[{id:'p5',type:'exp',amount:10000,date:'2026-10-03',acc:'a',sub:'s',fixedId:'f5'}],slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2026-10-20T12:00:00').getTime()},hraw:{}},{today:'2026-10-20',checks:false}).find(x=>x.k=='umowa')?.later,false);
  /* 📄 koniec umowy (przegląd 13.12): po końcu – pytanie „dalej płacicie?” (umowaEnd), także po ponad miesiącu; „przedłuża się sama” = kolejny rok */
  { const Dz=(f,today)=>todayItems({cfg:{accs:[{id:'a',grp:'cur',owner:'Wspólne'}],cats:[],fixed:[f],years:[]},tx:[{id:'p',type:'exp',amount:10000,date:today.slice(0,7)+'-02',acc:'a',sub:'s',fixedId:f.id}],
      slips:{},hold:{},debts:{},market:{},backup:{at:new Date(today+'T12:00:00').getTime()},hraw:{}},{today,checks:false}).find(x=>x.k=='umowa');
    const E=Dz(F('f6','Internet',2,{until:'2026-09-30'}),'2026-12-13'),A=Dz(F('f7','Telefon',2,{until:'2025-12-20',renew:'y'}),'2026-12-13');
    eq('Umowa skończona – pytanie zostaje (74 dni po końcu)',[E?.go?.a,E?.n,/Dalej płacicie/.test(E?.text||'')],['umowaEnd',-74,true]);
    eq('Umowa przedłuża się sama – kolejny koniec za rok, bez pytania',[A?.go?.a,A?.n,/przedłuży się sama/.test(A?.text||'')],['fixEdit',7,true]);
    eq('untilOf: co rok, 29 lutego, bez przedłużania',[untilOf({until:'2024-02-29',renew:'y'},'2026-12-13'),untilOf({until:'2024-02-29',renew:'y'},'2027-03-01'),
      untilOf({until:'2026-09-30'},'2026-12-13'),untilOf({until:'2026-12-13',renew:'y'},'2026-12-13'),untilOf({},'2026-12-13')],['2027-02-28','2028-02-29','2026-09-30','2026-12-13','']) }
  eq('PIT w marcu – Wkrótce, od 20 kwietnia – pilne',[todayItems({cfg:{accs:[],cats:[],fixed:[],years:[]},tx:[],slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2027-03-05T12:00:00').getTime()},hraw:{}},{today:'2027-03-05',checks:false}).find(x=>x.key?.startsWith('pit:'))?.later,
    todayItems({cfg:{accs:[],cats:[],fixed:[],years:[]},tx:[],slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2027-04-21T12:00:00').getTime()},hraw:{}},{today:'2027-04-21',checks:false}).find(x=>x.key?.startsWith('pit:'))?.later],[true,false]);
}

/* ---------- 📅 rok temu: ten sam miesiąc rok wcześniej ---------- */
{ const cfg={accs:[{id:'a',grp:'cur',owner:'Wspólne'},{id:'v',grp:'sav',owner:'Wspólne'}],cats:[{id:'i',type:'inc',name:'WPŁYWY',subs:[{id:'si',name:'Pensja'}]},{id:'c',type:'exp',name:'DOM',subs:[{id:'s',name:'Czynsz'}]},{id:'k',type:'exp',name:'KOTY',subs:[{id:'sk',name:'Karma'}]}]};
  const T=(id,type,amount,date,sub,x)=>({id,type,amount,date,sub,acc:'a',...x});
  const tx=[T('1','exp',50000,'2025-10-05','s'),T('2','exp',30000,'2025-10-25','s'),T('3','inc',400000,'2025-10-10','si'),T('4','tr',20000,'2025-10-11','',{to:'v'}),
    T('5','exp',90000,'2026-10-03','s'),T('6','inc',450000,'2026-10-10','si'),T('7','exp',5000,'2026-10-04','sk')];
  const L=yearAgoP(cfg,tx,'2026-10','2026-10-20');
  // trwa: rok temu do 20. dnia → 500 zł wydatków (bez 300 zł z 25.10), przychody 4 000 zł, odłożone 200 zł
  eq('Rok temu – trwający miesiąc do 20. dnia',[L.ym,L.day,L.then.exp,L.then.inc,L.then.put,L.now.exp,L.now.put],['2025-10',20,50000,400000,20000,95000,0]);
  eq('Rok temu – kategorie (Dom +400 zł, Koty +50 zł)',L.cats.map(x=>[x.id,x.d]),[['c',40000],['k',5000]]);
  eq('Rok temu – po końcu miesiąca cały miesiąc',yearAgoP(cfg,tx,'2026-10','2026-11-02').then.exp,80000);
  eq('Rok temu – brak wpisów sprzed roku',yearAgoP(cfg,tx,'2026-09','2026-10-20'),null);
  /* 28.02.2029 = ostatni dzień lutego → rok temu cały luty 2028, razem z 29.02 (audyt 23.11) */
  { const lt=[T('l1','exp',5000,'2028-02-29','s'),T('l2','exp',7000,'2029-02-10','s')],Y=yearAgoP(cfg,lt,'2029-02','2029-02-28');
    eq('Rok temu – 28.02 po roku przestępnym liczy też 29.02',[Y&&Y.day,Y&&Y.then.exp],[29,5000]);
    eq('Ten sam okres – 28.02 po roku przestępnym liczy też 29.02',ytdSpanP(cfg,lt,'2029','2029-02-28').prev.exp,5000); }
}

/* ---------- 📋 przegląd subskrypcji raz w roku ---------- */
{ const cfg={accs:[{id:'m',grp:'cur',owner:'Mati'},{id:'w',grp:'cur',owner:'Wercia'},{id:'j',grp:'cur',owner:'Wspólne'}],cats:[{id:'c',type:'exp',name:'SUBSKRYPCJE',subs:[{id:'s',name:'Spotify'}]},{id:'d',type:'exp',name:'DOM',subs:[{id:'x',name:'Czynsz'}]}],
    fixed:[{id:'f1',name:'Spotify',amount:2999,sub:'s',acc:'m'},{id:'f2',name:'Netflix',amount:4300,sub:'s',acc:'w'},{id:'f3',name:'Chmura',amount:1199,sub:'s',acc:'j'},{id:'f4',name:'Czynsz',amount:185000,sub:'x',acc:'j'}]};
  const r=subsReviewP(cfg,{},'Mati','2026-10-31');
  // Mati: swoje (Spotify) + wspólne (Chmura), bez Netflixa Werci i bez czynszu; 29,99 + 11,99 = 41,98 zł/mies.
  eq('Przegląd subskrypcji – czyje',r.list.map(f=>f.id),['f1','f3']);eq('Przegląd subskrypcji – suma miesięczna',r.month,4198);eq('Przegląd – klucz',r.key,'subs:Mati:2026-10');
  eq('Przegląd – po przejrzeniu nic przez rok',subsReviewP(cfg,{checkIgnore:{'subs:Mati:2026-10':true}},'Mati','2027-09-15'),null);
  eq('Przegląd – po 12 miesiącach znowu',subsReviewP(cfg,{checkIgnore:{'subs:Mati:2026-10':true}},'Mati','2027-10-01')?.key,'subs:Mati:2027-10');
  eq('Przegląd – przejrzane przez Matiego nie dotyczy Werci',subsReviewP(cfg,{checkIgnore:{'subs:Mati:2026-10':true}},'Wercia','2026-11-01')?.list.map(f=>f.id),['f2','f3']);
}

/* ---------- 🔢 wpisywanie i pokazywanie kwot ---------- */
eq('Kwota „1.234,56”',pg('1.234,56'),123456);eq('Kwota „1 234,56 zł”',pg('1 234,56 zł'),123456);eq('Kwota „12,5”',pg('12,5'),1250);eq('Kwota „1,234.56”',pg('1,234.56'),123456);
  eq('Kwota „1,256” (przecinek = grosze) i „1.005” (kropka = tysiące)',[pg('1,256'),pg('1.005')],[126,100500]);eq('Zaokrąglenie symetryczne −2,50 / 2,50',[zl0(-250),zl0(250)].map(x=>x.replace(/\s/g,' ')),['-3 zł','3 zł']);
  eq('Kwota ujemna',pg('-20'),-2000);eq('Liczba',pnum('3,5'),3.5);
  eq('Zapis 5 449,18 zł',zl(544918),'5'+N+'449,18'+N+'zł');eq('Zapis 14 109 zł',zl0(1410900),'14'+N+'109'+N+'zł');eq('Zapis 999,99 zł',zl(99999),'999,99'+N+'zł');
  eq('Zapis w euro',money(450000,'EUR'),'4'+N+'500,00'+N+'€');eq('Liczba z odstępem',fmtN(1234567.8,1),'1'+N+'234'+N+'567,8');
  priv.on=true;eq('Tryb dyskretny',zl(544918),'•••'+N+'zł');priv.on=false;
  eq('Data + 1 dzień (koniec roku)',addDays('2026-12-31',1),'2027-01-01');

/* ---------- 📧 mail z podsumowaniem miesiąca: porównania z poprzednim miesiącem, średnią i rokiem temu ---------- */
{const cfg={accs:[{id:'a',name:'Konto',grp:'cur',owner:'Mati'},{id:'w',name:'Konto W',grp:'cur',owner:'Wercia'},{id:'s',name:'Oszczędności',grp:'sav',owner:'Wspólne'}],
    cats:[{id:'ci',name:'1. ZAROBKI',type:'inc',subs:[{id:'p',name:'Pensja'}]},{id:'cj',name:'2. JEDZENIE',type:'exp',hue:30,subs:[{id:'j',name:'Zakupy'}]},{id:'cd',name:'3. DOM',type:'exp',hue:200,subs:[{id:'d',name:'Czynsz'}]}],
    fixed:[{id:'f',name:'Czynsz',amount:200000,day:10,sub:'d',acc:'a',kind:'exp'}],years:[],round:[],incs:[],projs:[],rems:[]};
  const T=(id,date,type,amount,sub,acc='a',x={})=>({id,date,type,amount,sub,acc,note:'',...x});
  const tx=[T('i1','2025-10-10','inc',800000,'p'),T('e1','2025-10-05','exp',100000,'j',undefined,{note:'Biedronka'}),
    ...['2026-07','2026-08','2026-09'].flatMap((m,k)=>[T('i'+m,m+'-10','inc',1000000,'p'),T('j'+m,m+'-05','exp',150000,'j',undefined,{note:'Biedronka'}),T('d'+m,m+'-10','exp',200000,'d',undefined,{fixedId:'f'})]),
    T('io','2026-10-10','inc',1000000,'p'),T('jo','2026-10-05','exp',300000,'j','w',{note:'Biedronka'}),T('jo2','2026-10-06','exp',60000,'j',undefined,{note:'Lidl'}),T('do','2026-10-10','exp',200000,'d',undefined,{fixedId:'f'}),
    T('so','2026-10-11','tr',100000,'',undefined,{to:'s'})];
  const st=monthStats({cfg,tx,plans:{'2026-10':{j:250000,d:200000}},goals:{},debts:{},hraw:{savTarget:200000}},'2026-10','2026-11-01');
  eq('Mail: ten miesiąc',[st.inc,st.exp,st.put],[1000000,560000,100000]);
  eq('Mail: poprzedni miesiąc i średnia 3 mies.',[st.cmp.prev.exp,st.cmp.a3.exp,st.cmp.a3.n],[350000,350000,3]);
  eq('Mail: rok temu',st.cmp.ya.exp,100000);
  eq('Mail: przekroczona pozycja',st.over.map(x=>[x.s.name,x.a-x.p]),[['Zakupy',110000]]);
  eq('Mail: kategoria z porównaniem',[st.cats[0].n,st.cats[0].prev,st.cats[0].a3,st.cats[0].ya],['Jedzenie',150000,150000,100000]);
  eq('Mail: Mati ↔ Wercia według konta',st.persons.map(p=>p.exp),[260000,300000,0]);
  eq('Mail: sklepy z notatek (bez opłat stałych)',st.shops.map(x=>[x.n,x.v]),[['Biedronka',300000],['Lidl',60000]]);
  eq('Mail: poduszka = aplikacja 1. dnia następnego miesiąca (średnia z miesięcy do podsumowanego włącznie, audyt 24.11)',st.cushion,cushionP(cfg,tx,{},{ym:'2026-11',at:'2026-11-01'}).months);
  eq('Mail: wnioski na górze',st.notes.length>=3&&/wyższe niż średnio/.test(st.notes[0]),true);
  const h=summaryHtml(st);eq('Mail: części maila',['Na tle innych miesięcy','Plan a rzeczywistość','Na co poszło','Gdzie wydajecie','Mati ↔ Wercia','Oszczędności i majątek','Na nowy miesiąc','rok temu','1 pozycja przekroczyła'].map(x=>h.includes(x)),Array(9).fill(true));
  eq('Mail: wersja tekstowa',/Rok temu: wydatki 1\s000\szł/.test(summaryText(st)),true);
  /* 🔸 jednorazowe (Y2): pralka 4 000 zł w październiku – w sumie miesiąca jest, w porównaniach nie */
  const s2=monthStats({cfg,tx:[...tx,T('ob','2026-10-20','exp',400000,'j',undefined,{once:true,note:'Pralka'})],plans:{},goals:{},debts:{},hraw:{}},'2026-10','2026-11-01');
  eq('Mail 🔸: suma pełna, porównania bez',[s2.exp,s2.expB,s2.once,s2.cats[0].v,s2.cats[0].vb,s2.cmp.a3.exp],[960000,560000,400000,760000,360000,350000]);
  eq('Mail 🔸: wnioski jak bez pralki',s2.notes[0],st.notes[0]);
  eq('Mail 🔸: lista i dopisek',[s2.onceList.map(x=>[x.v,x.note]),summaryHtml(s2).includes('Jednorazowe zakupy'),/w tym 🔸 jednorazowe 4\s000/.test(summaryText(s2))],
    [[[400000,'Pralka']],true,true]);
}

/* ✍️ „dziś coś wpisano”: z dzisiejszą datą albo dopisane dziś (ts w czasie polskim: 22.11 23:30 UTC = 23.11 0:30 w Polsce) */
{const ts=Date.UTC(2026,10,22,23,30);
 eq('Wpisano dziś – wczorajszy wydatek dopisany dziś',typedToday([{id:'a',type:'exp',date:'2026-11-21',ts}],'2026-11-23'),true);
 eq('Wpisano dziś – pasek pensji zapisany dziś się nie liczy (audyt 24.11)',typedToday([{id:'p',type:'inc',date:'2026-11-10',slip:'s1',ts},{id:'q',type:'exp',date:'2026-11-10',slipOf:'p',ts}],'2026-11-23'),false);
eq('Wpisano dziś – zepsuty ts nie wywraca dzwonka',typedToday([{id:'a',type:'exp',date:'2026-11-21',ts:'abc'},{id:'b',type:'exp',date:'2026-11-21',ts:{seconds:1}}],'2026-11-23'),false);
eq('Wpisano dziś – dopisany wczoraj',typedToday([{id:'a',type:'exp',date:'2026-11-21',ts:Date.UTC(2026,10,22,12)}],'2026-11-23'),false);
 eq('Wpisano dziś – odhaczona opłata się nie liczy',typedToday([{id:'a',type:'exp',date:'2026-11-23',fixedId:'f',ts}],'2026-11-23'),false)}
/* 🛡️ strażnik: ten sam wpis żywy dwa razy, pensja z paska, której pasek już nie wskazuje, klucz źródła z każdą brakującą pozycją */
{const cfg={accs:[{id:'a',grp:'cur'}],cats:[{id:'c',type:'exp',subs:[{id:'s'}]},{id:'ci',type:'inc',subs:[{id:'p'}]}],incs:[{id:'i1',name:'Pensja',sub:'p',deds:[{n:'Karta',sub:'gone1'}]}]};
 const tx=[{id:'x',type:'exp',amount:100,date:'2026-10-31',acc:'a',sub:'s'},{id:'x',type:'exp',amount:100,date:'2026-11-02',acc:'a',sub:'s'},
   {id:'w1',type:'inc',amount:500000,date:'2026-11-10',acc:'a',sub:'p',slip:'i1'},{id:'w2',type:'inc',amount:500000,date:'2026-11-10',acc:'a',sub:'p',slip:'i1'}];
 const K=checksP({cfg,tx,slips:{'2026-11':{i1:{booked:'w2',name:'Pensja'}}},hraw:{}},'2026-11-23').map(x=>x.key);
 eq('Strażnik – wpis dwa razy, pensja poza paskiem, brak pozycji potrącenia',[K.includes('twin:x'),K.includes('slip2:w1'),K.includes('slip2:w2'),K.includes('ref:i:i1:gone1')],[true,true,false,true]);
 eq('Strażnik – pasek bez booked (stare dane) bez uwagi',checksP({cfg,tx:tx.slice(2),slips:{'2026-11':{i1:{name:'Pensja'}}},hraw:{}},'2026-11-23').some(x=>/^slip2/.test(x.key)),false)}
/* 🤖 the automat: a site that did not answer today keeps yesterday's value; „stopped” counts from the last day NBP rates came */
{const prev={date:'2026-10-29',ok:'2026-10-29',fx:{EUR:4.3},fxDate:'2026-10-29',src:{fx:'NBP'},nbp:5,gold:410,goldDate:'2026-10-29',prices:{'IWDA.UK':{p:100,d:'2026-10-29',src:'stooq'},'OLD.US':{p:1,d:'2026-01-01'}}};
 const out={date:'2026-10-30',fx:{},prices:{'CDR':{p:120,d:'2026-10-30'}},src:{}};
 eq('Automat – brak odpowiedzi: zostają 4 ostatnie wartości',keepPrev(out,prev,['IWDA.UK','CDR'],true),4);
 eq('Automat – stara cena ze starą datą, sprzedanych nie przenosi',out.prices,{CDR:{p:120,d:'2026-10-30'},'IWDA.UK':{p:100,d:'2026-10-29',src:'stooq'}});
 eq('Automat – kursy, stopa i złoto z wczoraj',[out.fx.EUR,out.fxDate,out.nbp,out.gold,out.ok],[4.3,'2026-10-29',5,410,'2026-10-29']);
 const o2={date:'2026-10-30',fx:{EUR:4.31},fxDate:'2026-10-30',prices:{},src:{fx:'NBP'}};keepPrev(o2,prev,[],false);
 eq('Automat – kursy przyszły dziś',[o2.fx.EUR,o2.ok],[4.31,'2026-10-30']);
 eq('Automat – działa, ale nic nie przychodzi od 3 dni roboczych',automatStale({rates:{date:'2026-11-05',ok:'2026-11-02'}},'2026-11-05'),3);
 eq('Automat – stary zapis bez ok',automatStale({rates:{date:'2026-11-04'}},'2026-11-05'),0)}
/* 🚦 a price jump > 40% waits a day: 100 → 150 (+50%) held back, 100 → 135 (+35%) taken; the next day ±10% of the held one → taken */
{const prev={prices:{A:{p:100,d:'2026-11-02'},B:{p:100,d:'2026-11-02'},C:{p:100,d:'2026-11-02',cur:'GBP'},D:{p:100,d:'2026-11-02'}}};
 const out={date:'2026-11-03',prices:{A:{p:150,d:'2026-11-03'},B:{p:135,d:'2026-11-03'},C:{p:1,d:'2026-11-03',cur:'GBX'},D:{p:1,d:'2026-11-03'}}};
 eq('Automat – skok ceny: 2 wstrzymane',dropJumps(out,prev),2);
 eq('Automat – skok ceny: zostaje wczorajsza, nowa czeka',[out.prices.A.p,out.prices.B.p,out.prices.C.p,out.prices.D.p,out.sus.A.p,out.sus.D.p],[100,135,1,100,150,1]);
 const out2={date:'2026-11-04',prices:{A:{p:155,d:'2026-11-04'},D:{p:3,d:'2026-11-04'}}};
 eq('Automat – skok potwierdzony następnego dnia (±10%) = przyjęty, inny = dalej czeka',[dropJumps(out2,out),out2.prices.A.p,out2.prices.D.p,out2.sus.D.p],[1,155,100,3]);
 const out3={date:'2026-11-05',prices:{A:{p:156,d:'2026-11-05'},D:{p:101,d:'2026-11-05'}}};eq('Automat – bez skoku nie ma pola sus',[dropJumps(out3,out2),'sus' in out3],[0,false]);
 /* audyt 2 (K5): krach 100 → 50 → 44 → 39 – drugi odczyt po tej samej stronie i w 40% od wstrzymanego = przyjęty; dzień bez odpowiedzi nie zeruje czekania */
 const c0={prices:{V:{p:100,d:'2026-11-02'}}},c1={date:'2026-11-03',prices:{V:{p:50,d:'2026-11-03'}}};dropJumps(c1,c0);
 const c2={date:'2026-11-04',prices:{}};dropJumps(c2,c1);const c3={date:'2026-11-05',prices:{V:{p:44,d:'2026-11-05'}}};
 eq('Automat – krach: 50 czeka, dzień bez ceny dalej czeka, 44 przyjęte',[c1.prices.V.p,c1.sus.V.p,c2.sus.V.p,dropJumps(c3,{...c2,prices:c1.prices}),c3.prices.V.p,'sus' in c3],[100,50,50,0,44,false]);
 const u1={date:'2026-11-03',prices:{V:{p:60,d:'2026-11-03'}}},u0={prices:{V:{p:100}},sus:{V:{p:200}}};
 eq('Automat – druga cena po drugiej stronie dalej czeka',[dropJumps(u1,u0),u1.prices.V.p,u1.sus.V.p],[1,100,60]);
 /* złoto i fundusze też */
 const g0={gold:400,goldDate:'2026-11-02',funds:{F:{p:10,d:'2026-11-02'},G:{p:20,d:'2026-11-02'}},prices:{}};const g1={date:'2026-11-03',gold:4,goldDate:'2026-11-03',funds:{F:{p:1000,d:'2026-11-03'},G:g0.funds.G},prices:{}};
 eq('Automat – złoto i fundusz: skok czeka, fundusz bez nowej ceny nie jest sprawdzany',[dropJumps(g1,g0),g1.gold,g1.goldDate,g1.funds.F.p,Object.keys(g1.sus).sort()],[2,400,'2026-11-02',10,['fund:F','gold']]);
 /* wycena końca miesiąca (eom): cena czekająca 31.10 i potwierdzona później liczy się z 31.10; dziś coś czeka → wycena czeka */
 const eom={prices:{V:{p:100,d:'2026-10-31'},W:{p:10}},sus:{V:{p:50,d:'2026-10-31'},W:{p:30}},gold:400,funds:{}};
 const ef=eomFix(eom,{prices:{V:{p:47},W:{p:10.5}}});
 eq('Automat – koniec miesiąca: potwierdzony krach z ceną z 31.10, odrzucony skok zostaje',[ef.prices.V.p,ef.prices.W.p,eomFix(eom,{prices:{},sus:{V:{p:48}}}),eomFix({prices:{V:{p:1}}},{}).prices.V.p],[50,10,null,1])}
/* ⚡ „Co nowego” i przewodnik są w help.js (ładowane na żądanie); numer najnowszego wpisu w guide.js musi się zgadzać (C2) */
{const H=await import('../js/help.js'),G=await import('../js/guide.js');
 eq('Co nowego: NEWS_V w guide.js = najnowszy wpis NEWS w help.js; wpisy od najnowszego, bez powtórzeń',[G.NEWS_V===H.NEWS[0].v,H.NEWS.every((x,i)=>!i||x.v<H.NEWS[i-1].v),H.HELP.length>5],[true,true,true])}
/* ---------- 🚫 bez minusa: wydatek / przelew, na który konta nie stać, nie zapisze się (balDrop) ---------- */
{const cfg={accs:[{id:'k',name:'Konto',grp:'cur',open:30000},{id:'s',name:'Oszczędności',grp:'sav',open:0},{id:'i',name:'IKE',grp:'inv',open:0},{id:'e',name:'Euro',grp:'cur',cur:'EUR',open:0}]};
  const tx=[{id:'t1',type:'inc',amount:100000,date:'2026-11-10',acc:'k'},{id:'t2',type:'exp',amount:90000,date:'2026-11-20',acc:'k'}];
  // na koncie: 300 zł, 10.11 +1 000 → 1 300, 20.11 −900 → 400 zł
  eq('Minus – wydatek 400 zł 25.11 przechodzi (zostaje 0)',balDrop(cfg,tx,[{id:'n',type:'exp',amount:40000,date:'2026-11-25',acc:'k'}]),null);
  eq('Minus – wydatek 400,01 zł 25.11 zablokowany',balDrop(cfg,tx,[{id:'n',type:'exp',amount:40001,date:'2026-11-25',acc:'k'}]),{acc:'k',date:'2026-11-25',bal:-1});
  // wpis wstecz: 500 zł 5.11 (przed wpływem: 300 − 500 = −200 zł)
  eq('Minus – wpis wstecz robi minus w swoim dniu',balDrop(cfg,tx,[{id:'n',type:'exp',amount:50000,date:'2026-11-05',acc:'k'}]),{acc:'k',date:'2026-11-05',bal:-20000});
  // 300 zł 12.11: tego dnia 1 000, ale 20.11 po −900 zostałoby 100 − 300… = 400 − 300 = 100 → przechodzi; 500 zł 12.11 → 20.11 −100 zł
  eq('Minus – późniejszy wpis zrobiłby minus',balDrop(cfg,tx,[{id:'n',type:'exp',amount:50000,date:'2026-11-12',acc:'k'}]),{acc:'k',date:'2026-11-20',bal:-10000});
  // przelew 400 zł na oszczędności przechodzi; z pustych oszczędności 1 zł – nie
  eq('Minus – przelew w granicach salda',balDrop(cfg,tx,[{id:'n',type:'tr',amount:40000,date:'2026-11-25',acc:'k',to:'s'}]),null);
  eq('Minus – przelew z pustych oszczędności',balDrop(cfg,tx,[{id:'n',type:'tr',amount:100,date:'2026-11-25',acc:'s',to:'k'}]),{acc:'s',date:'2026-11-25',bal:-100});
  // zmiana wpisu: wydatek 20.11 z 900 na 1 300 zł → 0, na 1 400 → −100 zł; zmiana wpływu-przelewu na mniejszy też się liczy
  eq('Minus – zmiana kwoty do zera przechodzi',balDrop(cfg,tx,[{...tx[1],amount:130000}]),null);
  eq('Minus – zmiana kwoty ponad saldo',balDrop(cfg,tx,[{...tx[1],amount:140000}]),{acc:'k',date:'2026-11-20',bal:-10000});
  const tx2=[...tx,{id:'t3',type:'tr',amount:20000,date:'2026-11-21',acc:'k',to:'s'},{id:'t4',type:'tr',amount:15000,date:'2026-11-22',acc:'s',to:'k'}];
  eq('Minus – mniejszy przelew na oszczędności, z których już wypłacono',balDrop(cfg,tx2,[{...tx2[2],amount:10000}]),{acc:'s',date:'2026-11-22',bal:-5000});
  // konto inwestycyjne nie jest sprawdzane (wartość zmienia się z kursami); konto w euro – w euro
  eq('Minus – inwestycje bez blokady',balDrop(cfg,tx,[{id:'n',type:'tr',amount:100,date:'2026-11-25',acc:'i',to:'k'}]),null);
  eq('Minus – konto w euro',balDrop(cfg,[{id:'x',type:'tr',amount:40000,amount2:10000,date:'2026-11-01',acc:'k',to:'e'}],[{id:'n',type:'exp',amount:10001,date:'2026-11-02',acc:'e'}]),{acc:'e',date:'2026-11-02',bal:-1});
  // konto, które już ma minus ze starych danych: wpływ przechodzi, kolejny wydatek – nie
  const txm=[...tx,{id:'t5',type:'exp',amount:60000,date:'2026-11-21',acc:'k'}]; // 400 − 600 = −200 zł
  eq('Minus – stary minus: wpływ przechodzi',balDrop(cfg,txm,[{id:'n',type:'inc',amount:5000,date:'2026-11-22',acc:'k'}]),null);
  eq('Minus – stary minus: kolejny wydatek nie',balDrop(cfg,txm,[{id:'n',type:'exp',amount:5000,date:'2026-11-22',acc:'k'}]),{acc:'k',date:'2026-11-22',bal:-25000});
  eq('Minus – stary minus: mniejszy wydatek przechodzi',balDrop(cfg,txm,[{...txm[2],amount:50000}]),null);
  // pożyczka dla kogoś (lend) zmniejsza saldo jak wydatek
  eq('Minus – pożyczka dla kogoś',balDrop(cfg,tx,[{id:'n',type:'lend',amount:50000,date:'2026-11-25',acc:'k'}]),{acc:'k',date:'2026-11-25',bal:-10000});
  // wpływ zabrany inaczej: usunięty (300 − 900 = −600 zł 20.11), zmniejszony do 500 zł (−100 zł), przesunięty na 21.11 (−600 zł 20.11); usunięty wydatek – bez blokady
  eq('Minus – usunięty wpływ',balDrop(cfg,tx,[{...tx[0],deleted:true}]),{acc:'k',date:'2026-11-20',bal:-60000});
  eq('Minus – mniejszy wpływ',balDrop(cfg,tx,[{...tx[0],amount:50000}]),{acc:'k',date:'2026-11-20',bal:-10000});
  eq('Minus – wpływ na późniejszy dzień',balDrop(cfg,tx,[{...tx[0],date:'2026-11-21'}]),{acc:'k',date:'2026-11-20',bal:-60000});
  eq('Minus – usunięty wydatek przechodzi',balDrop(cfg,tx,[{...tx[1],deleted:true}]),null);
  // przywrócony („Przywróć”, „Cofnij”) wydatek 500 zł z 25.11, gdy zostało 400 zł → −100 zł; 300 zł przechodzi
  eq('Minus – przywrócony wydatek',balDrop(cfg,tx,[{id:'d',type:'exp',amount:50000,date:'2026-11-25',acc:'k',deleted:false}]),{acc:'k',date:'2026-11-25',bal:-10000});
  eq('Minus – przywrócony mały wydatek przechodzi',balDrop(cfg,tx,[{id:'d',type:'exp',amount:30000,date:'2026-11-25',acc:'k',deleted:false}]),null)}

/* ---------- 📅 ten sam okres roku: trwający rok (5.11.2026) porównany z 1.01–5.11.2025, listopad do tego samego dnia ---------- */
{const cfg={accs:[{id:'k',name:'Konto',grp:'cur'}],cats:[{id:'ce',name:'1. JEDZENIE',type:'exp',subs:[{id:'j',name:'Zakupy'}]},{id:'ci',name:'2. ZAROBKI',type:'inc',subs:[{id:'p',name:'Pensja'}]}],fixed:[],years:[],projs:[]};
  const T=(id,date,amount,type='exp',sub='j')=>({id,date,type,amount,sub,acc:'k'});
  const tx=[T('a','2025-01-10',100000),T('b','2025-11-03',20000),T('c','2025-11-20',50000),T('d','2026-01-10',110000),T('e','2026-11-04',30000),T('f','2026-11-02',500000,'inc','p'),T('g','2025-11-28',400000,'inc','p')];
  const sp=ytdSpanP(cfg,tx,'2026','2026-11-05');
  eq('Ten sam okres – wydatki 2026 i 2025 do 5.11',[sp.cur.exp,sp.prev.exp,sp.live,sp.day],[140000,120000,true,5]);
  eq('Ten sam okres – przychody (wpływ z 28.11.2025 jeszcze się nie liczy)',[sp.cur.inc,sp.prev.inc],[500000,0]);
  eq('Ten sam okres – kategoria',[sp.cur.cat.ce,sp.prev.cat.ce],[140000,120000]);
  eq('Ten sam okres – skończony rok liczy się cały',ytdSpanP(cfg,tx,'2025','2026-11-05').cur.exp,170000);
  const st=yearStats({cfg,tx,hraw:{}},'2026','2026-11-05');
  eq('Podsumowanie trwającego roku – porównanie z tymi samymi dniami',[st.prev.exp,st.prev.now,st.prev.same],[120000,140000,true]);
  eq('Podsumowanie skończonego roku – cały poprzedni rok',yearStats({cfg,tx,hraw:{}},'2026','2027-01-01').prev.exp,170000)}

/* 👥 Kto płaci i „Czy starczy?” – liczone ręcznie:
   Mati: pensja 8 200 (już wpłynęła) + 200 od Werci = 8 400; wychodzi 1 500 na wspólne (zrobiony), 500 na oszczędności (stały), Na mieście 60% z 500 = 300 → 2 300; zostaje 6 100
   Wercia: pensja 6 000 (jak ostatnio) = 6 000; wychodzi 200 Matiemu, 1 200 na wspólne, 300 na kopertę roczną, paliwo 400 (tylko w listopadzie), Na mieście 200, kosmetyki 200 (na stałe) → 2 500; zostaje 3 500
   Wspólne: 1 500 + 1 200 = 2 700; wychodzi czynsz 2 500 (opłata stała), jedzenie 1 500, mieszkanie – reszta ponad czynsz 100 → 4 100; brakuje 1 400 (OC 1 200 płaci koperta) */
{const accs=[{id:'mc',grp:'cur',owner:'Mati'},{id:'wc',grp:'cur',owner:'Wercia'},{id:'sc',grp:'cur',owner:'Wspólne'},{id:'ms',grp:'sav',owner:'Mati'},{id:'ya',grp:'sub',owner:'Wspólne'}];
  const cats=[{id:'k1',type:'exp',name:'Dom',subs:[{id:'j'},{id:'p'},{id:'m'},{id:'n'},{id:'k',pay:'Wercia'},{id:'r'}]},{id:'k2',type:'inc',name:'Przychody',subs:[{id:'pen'}]}];
  const cfg={accs,cats,incs:[{id:'i1',who:'Mati',acc:'mc',sub:'pen',name:'Pensja M'},{id:'i2',who:'Wercia',acc:'wc',sub:'pen',name:'Pensja W'}],
    fixed:[{id:'f1',kind:'exp',name:'Czynsz',sub:'m',acc:'sc',amount:250000},{id:'f2',kind:'tr',acc:'mc',to:'sc',amount:150000},{id:'f3',kind:'tr',acc:'wc',to:'sc',amount:120000},{id:'f4',kind:'tr',acc:'mc',to:'ms',amount:50000},{id:'f5',kind:'tr',acc:'wc',to:'ya',amount:30000}],
    years:[{id:'y1',name:'OC',amount:120000,month:11,every:12,sub:'r'}]};
  const T=(id,o)=>({id,deleted:false,...o});
  const tx=[T('a',{type:'inc',slip:'i1',sub:'pen',acc:'mc',amount:800000,date:'2026-10-10'}),T('b',{type:'inc',slip:'i2',sub:'pen',acc:'wc',amount:600000,date:'2026-10-28'}),
    ...['08','09','10'].map((m,i)=>T('j'+i,{type:'exp',sub:'j',acc:'sc',amount:100000,date:`2026-${m}-05`})),
    T('p1',{type:'exp',sub:'p',acc:'mc',amount:50000,date:'2026-10-03'}),T('p2',{type:'exp',sub:'p',acc:'wc',amount:10000,date:'2026-09-03'}),
    T('n1',{type:'exp',sub:'n',acc:'mc',amount:60000,date:'2026-10-07'}),T('n2',{type:'exp',sub:'n',acc:'wc',amount:40000,date:'2026-10-08'}),
    T('c1',{type:'inc',slip:'i1',sub:'pen',acc:'mc',amount:820000,date:'2026-11-10'}),T('c2',{type:'tr',acc:'mc',to:'sc',amount:150000,date:'2026-11-10',fixedId:'f2'}),T('c3',{type:'tr',acc:'wc',to:'mc',amount:20000,date:'2026-11-04'})];
  const plans={'2026-11':{j:150000,p:40000,m:260000,n:50000,k:20000}},hraw={yearAcc:'ya',payM:{'2026-11':{p:'Wercia'}}};
  const A=payAuto(cfg,tx,'2026-11');
  eq('Kto płaci – podpowiedź z historii (wspólne konto / Mati 83% / 60:40 / bez historii)',[A.j,A.p,A.n,A.k],['Wspólne','Mati',60,'Wspólne']);
  eq('Kto płaci – na stałe wygrywa z podpowiedzią, miesiąc wygrywa z „na stałe”',[payOf(cfg,hraw,cats[0].subs[4],'2026-11',A).v,payOf(cfg,hraw,cats[0].subs[1],'2026-11',A).v,payOf(cfg,hraw,cats[0].subs[1],'2026-12',A).v],['Wercia','Wercia','Mati']);
  eq('Kto płaci – podział 60% z 333,33 zł bez zgubionego grosza',payShare(60,33333),{Mati:20000,Wercia:13333});
  const R=Object.fromEntries(personBudP(cfg,{plans,tx,hraw},'2026-11').map(r=>[r.who,[r.inc,r.out,r.left]]));
  eq('Czy starczy – Mati',R.Mati,[840000,230000,610000]);
  eq('Czy starczy – Wercia',R.Wercia,[600000,250000,350000]);
  eq('Czy starczy – Wspólne (brakuje 1 400 zł)',R['Wspólne'],[270000,410000,-140000]);
  eq('Czy starczy – pensja Werci to szacunek z ostatniej wypłaty',personBudP(cfg,{plans,tx,hraw},'2026-11').find(r=>r.who=='Wercia').L.find(x=>x.k=='sal:i2').est,'jak ostatnio');
  /* bez subkonta kopert: OC 1 200 jest w planie (bez historii → Wspólne), a przelew Werci na to subkonto to wpływ na wspólne */
  const R2=Object.fromEntries(personBudP(cfg,{plans,tx,hraw:{payM:hraw.payM}},'2026-11').map(r=>[r.who,[r.inc,r.out]]));
  eq('Czy starczy – bez koperty roczne liczą się w planie',R2['Wspólne'],[300000,530000])
  /* od tego, co jest na kontach (15.11; otwarcie: Mati 1 000, Wercia 500, wspólne 4 000; w listopadzie Mati wydał 100 na „Na mieście”, wspólne 500 na jedzenie):
     Mati: teraz 14 700 – 500 na oszczędności – 200 reszty „Na mieście” = 14 000 (bez odejmowania zapasu)
     Wercia: teraz 5 800 + pensja 6 000 (28.11) – 1 200 – 300 – 800 planu = 9 500; najmniej 27.11: 5 800 – 1 500 – 12 dni × 50 = 3 650
     Wspólne: teraz 4 000 – 3 000 jedzenia (sierpień–październik) + 1 500 od Matiego – 500 = 2 000; + 1 200 – czynsz 2 500 – jedzenie 1 000 – mieszkanie 100 = −400; grudzień: start z końca listopada */
  accs[0].open=100000;accs[1].open=50000;accs[2].open=400000;
  const tx2=[...tx,T('n3',{type:'exp',sub:'n',acc:'mc',amount:10000,date:'2026-11-05'}),T('j3',{type:'exp',sub:'j',acc:'sc',amount:50000,date:'2026-11-06'})];
  const o={today:'2026-11-15',payDate:s=>s.id=='i2'?'2026-11-28':'2026-11-10'};
  const L=Object.fromEntries(personBudP(cfg,{plans,tx:tx2,hraw},'2026-11',o).map(r=>[r.who,r]));
  eq('Czy starczy teraz – Mati (na kontach, zostanie na koniec miesiąca)',[L.Mati.start,L.Mati.inc,L.Mati.out,L.Mati.left],[1470000,0,70000,1400000]);
  eq('Czy starczy teraz – Wercia (pensja 28.11, najmniej 27.11)',[L.Wercia.start,L.Wercia.inc,L.Wercia.out,L.Wercia.left,L.Wercia.low,L.Wercia.lowDate],[580000,600000,230000,950000,365000,'2026-11-27']);
  eq('Czy starczy teraz – Wspólne (brakuje)',[L['Wspólne'].start,L['Wspólne'].inc,L['Wspólne'].out,L['Wspólne'].left],[200000,120000,360000,-40000]);
  const Dc=Object.fromEntries(personBudP(cfg,{plans,tx:tx2,hraw},'2026-12',o).map(r=>[r.who,[r.start,r.left]]));
  eq('Czy starczy – grudzień od przewidywanego końca listopada',[Dc.Mati,Dc.Wercia,Dc['Wspólne']],[[1400000,2020000],[950000,1400000],[-40000,-20000]])
  /* etap 2: Mati zapłacił swoją kartą 300 zł za jedzenie (wspólne), Wercia wydała 300 zł na kosmetyki przy swojej części 200 zł:
     wspólnym zostaje z jedzenia 1 000 – 300 = 700 → wspólne −400 + 300 = −100; Mati 14 400 – 700 = 13 700; Wercia 5 500 + 6 000 – 2 100 = 9 400 */
  const tx3=[...tx2,T('j4',{type:'exp',sub:'j',acc:'mc',amount:30000,date:'2026-11-12'}),T('k1',{type:'exp',sub:'k',acc:'wc',amount:30000,date:'2026-11-12'})];
  const E=Object.fromEntries(personBudP(cfg,{plans,tx:tx3,hraw},'2026-11',o).map(r=>[r.who,r]));
  eq('Etap 2 – zapłacone za wspólne zmniejsza resztę wspólnych',[E.Mati.left,E.Wercia.left,E['Wspólne'].left],[1370000,940000,-10000]);
  eq('Etap 2 – podpowiedź: Mati zapłacił 300 zł za wspólne',E.Mati.paidFor,{'Wspólne':30000});
  eq('Etap 2 – część planu i wydane (Mati / Wercia)',[E.Mati.mine.plan,E.Mati.mine.spent,E.Wercia.mine.plan,E.Wercia.mine.spent],[30000,10000,80000,30000]);
  eq('Etap 2 – ponad swoją część: kosmetyki 300 z 200 zł',E.Wercia.mine.over.map(x=>[x.sub,x.spent,x.plan]),[['k',30000,20000]]);}

/* ---------- 🧭 doradca D1a: klasy aktywów, lista ETF-ów, koło majątku ---------- */
{ eq('ETF z listy po symbolu i innej linii notowań (IWDA = SWDA)',[clsOf({kind:'etf',ticker:'iwda.uk'}),etfOf({ticker:'EIMI.UK'})?.isin,etfOf({ticker:'VWCE.DE'})?.ter],['s_dev','IE00BKM4GZ66',0.14]);
  eq('ETF spoza listy = do przypisania, podpowiedź z nazwy',[clsOf({kind:'etf',ticker:'CSPX.UK',name:'iShares Core S&P 500'}),guessCls('iShares Core S&P 500'),guessCls('Leveraged 3x Nasdaq'),guessCls('Xtrackers MSCI Emerging Markets')],['todo','s_us','s_theme','s_em']);
  eq('Klasa z rodzaju: COI indeksowane, TOS stałe, złoto, krypto, lokata, akcje',['COI','TOS'].map(b=>clsOf({kind:'obl',bond:{type:b}})).concat([clsOf({kind:'zloto'}),clsOf({kind:'zloto',ticker:'IGLN.UK'}),clsOf({kind:'krypto'}),clsOf({kind:'lokata'}),clsOf({kind:'akcje'})]),['b_idx','b_fix','g_phys','g_etc','x_crypto','deposit','s_single']);
  eq('Klasa wpisana ręcznie wygrywa, nieznana – domyślna',[clsOf({kind:'etf',ticker:'VWCE',cls:'s_pl'}),clsOf({kind:'etf',cls:'uz'},{uz:{name:'Zegarki',grp:'alt'}}),clsOf({kind:'etf',ticker:'VWCE',cls:'zz'})],['s_pl','uz','s_world']);
  eq('Dublowanie: dwa „całe światy”',etfDup([{ticker:'VWCE.DE'},{ticker:'ISAC.UK'}]).map(x=>x.slice(0,8)),['Macie 2 ']);
  eq('Para z jednej rodziny – bez uwag; z dwóch – jedna uwaga; świat + wschodzące – jedna',[etfDup([{ticker:'SWDA.UK'},{ticker:'EMIM.UK'}]).length,etfDup([{ticker:'SWDA.UK'},{ticker:'VFEA.DE'}]).length,etfDup([{ticker:'VWCE'},{ticker:'EMIM'}]).length],[0,1,1]);
  eq('Analiza: fundusz z listy spełnia kryteria, z dźwignią – flaga',[etfCheck({ticker:'VWCE.DE'}).checks.every(c=>c[0]),etfCheck({ticker:'XX',name:'Daily 3x Leveraged'}).flags.length>0],[true,true]);
  // poduszka 18 000 zł; IKE Mati 10 000 zł: VWCE 10 j. × 110 € × 4,00 = 4 400 zł (kupione po 100 €), EDO 30 szt. kupione dziś = 3 000 zł → gotówka 10 000 + 400 (niezaksięgowany zysk) − 7 400 = 3 000 zł;
  // konto w USD 1 000 $ × 4,00 = 4 000 zł; konto w CHF bez kursu – pominięte; PPK, konto bieżące i zarchiwizowane – nie liczą się
  const cfg={accs:[{id:'p',name:'Poduszka',grp:'sav',owner:'Wspólne',open:1800000},{id:'i',name:'IKE Mati',grp:'inv',owner:'Mati',open:1000000,wrap:'ike'},{id:'k',name:'PPK Wercia',grp:'inv',owner:'Wercia',open:500000,wrap:'ppk'},
    {id:'u',name:'Dolary',grp:'sav',owner:'Mati',open:100000,cur:'USD'},{id:'f',name:'Franki',grp:'sav',owner:'Wercia',open:50000,cur:'CHF'},{id:'c',name:'Bieżące',grp:'cur',owner:'Mati',open:900000},{id:'z',name:'Stare',grp:'sav',owner:'Mati',open:70000,archived:true}]};
  const hold={h1:{acc:'i',kind:'etf',name:'VWCE',ticker:'VWCE.DE',cur:'EUR',price:110,fxNow:4,lots:{l:{date:'2026-10-01',kind:'buy',qty:10,price:100,fx:4,fee:0}}},h2:{acc:'i',kind:'obl',name:'EDO',bond:{type:'EDO',first:5.35},lots:{l:{date:'2026-11-14',kind:'buy',qty:30,price:100}}},
    h3:{acc:'k',kind:'tfi',name:'PPK',price:100,lots:{l:{date:'2026-10-01',kind:'buy',qty:50,price:100,fx:1}}}};
  const A=allocP(cfg,[],hold,'2026-11-14',{},{fx:{USD:4}});
  eq('Koło: razem i grupy (gotówka 18 000 + 3 000 + 4 000, obligacje 3 000, akcje 4 400 zł)',[A.total,A.groups.map(g=>[g.g,g.v])],[3240000,[['cash',2500000],['bond',300000],['stock',440000]]]);
  eq('Koło: pominięte konto bez kursu waluty',A.skipped,[{name:'Franki',cur:'CHF'}]);
  eq('Koło: tylko Mati (IKE + dolary)',allocP(cfg,[],hold,'2026-11-14',{},{fx:{USD:4}},{owner:'Mati'}).total,1440000);
  const cfg2={accs:cfg.accs.map(a=>a.id=='p'?{...a,cls:'uz'}:a)};
  eq('Koło: własna klasa konta trafia do swojej grupy',allocP(cfg2,[],hold,'2026-11-14',{},{fx:{USD:4}},{custom:{uz:{name:'Zegarki',grp:'alt'}}}).groups.find(g=>g.g=='alt')?.v,1800000);}

/* ---------- 🧭 doradca D1b: nieruchomości i inne aktywa, udziały ---------- */
{ // dom wspólny 600 000 zł, kredyt 300 000 zł (bez rat), udział Matiego 50%; kawalerka wspólna 400 000 zł, udział Matiego 60%; LEGO Matiego 5 000 zł wycenione 2 lata temu
  const as={H:{name:'Dom',cls:'r_home',value:60000000,valAt:'2026-06-01',owner:'Wspólne',mp:50,real:{use:'my',debt:'d1'}},R:{name:'Kawalerka',cls:'r_rent',value:40000000,valAt:'2026-01-01',owner:'Wspólne',mp:60,real:{use:'rent',rent:200000}},
    X:{name:'LEGO',cls:'x_coll',value:500000,valAt:'2024-10-01',owner:'Mati',every:12},Z:{name:'Stare',cls:'r_land',value:100,owner:'Mati',deleted:true}},debts={d1:{dir:'owe',start:30000000,mode:'auto'}};
  const all=realP(as,debts,[],'2026-11-14'),M=realP(as,debts,[],'2026-11-14',{owner:'Mati'}),W=realP(as,debts,[],'2026-11-14',{owner:'Wercia'});
  eq('Nieruchomości razem: dom (wartość, kredyt, netto) i pracujące',[all.home,all.work],[{value:60000000,debt:30000000,net:30000000},{value:40000000,debt:0,net:40000000}]);
  eq('Udział Matiego: połowa domu i kredytu, 60% kawalerki',[M.home.net,M.home.debt,M.work.net],[15000000,15000000,24000000]);
  eq('Udział Werci: 40% kawalerki, czynsz w tej proporcji',[W.work.net,W.list.find(x=>x.id=='R').rent],[16000000,80000]);
  eq('Udział: własne 100%, cudze 0, Wspólne w widoku Wspólne w całości',[assetShare({owner:'Mati'},'Mati'),assetShare({owner:'Mati'},'Wercia'),assetShare({owner:'Wspólne',mp:70},'Wspólne'),assetShare({owner:'Wspólne'},'Wercia')],[1,0,1,0.5]);
  eq('Inne aktywo na kole (bez nieruchomości): LEGO u Matiego, u Werci nic',[allocP({accs:[]},[],{},'2026-11-14',{},null,{owner:'Mati',assets:as,debts}).groups.map(g=>[g.g,g.v]),allocP({accs:[]},[],{},'2026-11-14',{},null,{owner:'Wercia',assets:as,debts}).total],[[['alt',500000]],0]);
  eq('Stara wycena (ponad rok przy rocznym przypomnieniu)',assetOldP(as,'2026-11-14').map(x=>x.id),['X']);}

/* ---------- 🧭 doradca D2: ankieta, plan, widełki, diagnoza ---------- */
{ // horyzont > 20 lat (bez limitu), spadek 25% → akcje 2 × 25 = 50%, reakcja „nic” → bez limitu; złoto 10%, suchy proch 5% → obligacje 35%
  eq('Plan: akcje = najniższa granica, reszta obligacje',planP({q42:'gt20',q44:'0.25',q43:'none',q54:'10',q58:'5'}).g,{stock:50,gold:10,cash:5,bond:35});
  // horyzont 5–10 lat → 40%; spadek 40% → 80%; „sprzedaję część” → 40% → akcje 40%; złoto „nie wiem” → ostrożnie 5%
  eq('Plan: „dlaczego” podaje reakcję na spadek (audyt 24.11 – linijka była w komentarzu)',planP({q42:'10-20',q44:'0.5',q43:'all'}).why.some(w=>/reakcja na spadek → akcje do 20%/.test(w)),true);
  eq('Plan: horyzont 5–10 lat i reakcja na spadek',planP({q42:'5-10',q44:'0.4',q43:'part',q54:'?'}).g,{stock:40,gold:5,cash:0,bond:55});
  eq('Plan: krótki horyzont = bez akcji; same „nie wiem” = 30% akcji',[planP({q42:'3-5',q44:'0.4'}).g.stock,planP({}).g.stock,planP({q42:'gt20',q44:'0.1'}).g.stock],[0,30,20]);
  /* „Nie wiem” (?) w pytaniach liczbowych = jak bez odpowiedzi, nigdy NaN (audyt 23.11) */
  { const P=planP({q42:'gt20',q44:'0.25',q29:'yes',q30:'?',q57:'yes',q57a:'?'});eq('Plan: „?” przy nieruchomościach i piaskownicy',[P.real,P.sand,JSON.stringify(P).includes('null')||!JSON.stringify(P).includes('NaN')],[null,10,true]); }
  eq('Plan: podział akcji, nieruchomości, poduszka, piaskownica',(p=>[p.split,p.real,p.pod,p.sand])(planP({q55:'devem',q29:'yes',q30:40,q17:'9',q57:'yes',q57a:15})),[{s_dev:88,s_em:12},40,9,10]);
  eq('Widełki ±5 pkt, a dla małych części ±2,5',[bandOf(40),bandOf(10),bandOf(0)],[[35,45],[7.5,12.5],[0,2.5]]);
  const pa={g:{stock:60}},pb={g:{stock:30}};eq('Wspólny plan = ostrożniejsza osoba',[jointPlan(pa,pb),jointPlan(pa,null),jointPlan(null,null)],[pb,pa,null]);
  // 100 000 zł: akcje 50% × −35% = −17 500, złoto 10% × +38% = +3 800 → −13 700 zł (−13,7%)
  eq('Kryzys 2008 w złotych (wariant ostrożny)',crisisP({stock:50,gold:10,cash:0,bond:40},10000000),{pct:-13.7,zl:-1370000});
  // poduszka 20 000 (poza planem), gotówka 5 000, obligacje 30 000, akcje 60 000, złoto 5 000 → baza 100 000; plan 50/40/10/0
  const A={rows:[{kind:'a',accName:'Poduszka',grp:'cash',v:2000000},{kind:'a',accName:'Konto',grp:'cash',v:500000},{kind:'h',accName:'IKE',grp:'bond',v:3000000},{kind:'h',accName:'IKE',grp:'stock',v:6000000},{kind:'h',accName:'IKE',grp:'gold',v:500000}]};
  const D=devP(A,{g:{stock:50,bond:40,gold:10,cash:0}});
  eq('Jest / ma być: baza bez poduszki, akcje ponad, obligacje i złoto poniżej',[D.base,D.G.map(x=>[x.g,Math.round(x.now),x.st,x.gap])],[10000000,[['cash',5,'high',-500000],['bond',30,'low',1000000],['stock',60,'high',-1000000],['gold',5,'low',500000]]]);
  eq('Kotki: najpierw dokupić to, czego najbardziej brakuje',D.low.map(x=>x.g),['bond','gold']);
  eq('Ankieta: pytania warunkowe (bez dzieci nie pytam o edukację, bez kredytu – o nadpłatę)',[ankList({q9:'no',q20:'no'},{birth:'1990-01-01'}).some(q=>q.id=='q10'||q.id=='q59'||q.id=='q1'),ankList({q9:'yes',q20:'yes'},{birth:''}).filter(q=>['q1','q10','q59'].includes(q.id)).length],[false,3]);
  eq('Ankieta: ok. 60 pytań w katalogu, bez PPK',[ANK.length>=60,ANK.some(q=>/PPK/.test(q.t))],[true,false]);
  eq('Ankieta: licznik odpowiedzi',ankDone({q2:['uop'],q3:'32'},{birth:'1990-01-01'}).n,2);
  // poduszka 30 000 zł / wydatki 6 000 zł = 5 mies.; karta kredytowa 2 000 zł (hipoteka się nie liczy); IKE 28 260 − 10 000 wpłacone = 18 260 zł; 47 dni do 31.12
  const dg=diagP({cushion:3000000,exp:600000,podTarget:6,debts:[{kind:'karta',left:200000},{kind:'hip',left:50000000}],accs:[{id:'i',name:'IKE',wrap:'ike',owner:'Mati'},{id:'z',name:'IKZE W',wrap:'ikze',owner:'Wercia'}],
    tx:[{type:'tr',to:'i',acc:'x',amount:1000000,date:'2026-03-01'}],today:'2026-11-14',owner:'Mati'});
  eq('Diagnoza: poduszka, długi, limity',[dg.pod.m,dg.pod.st,dg.debts,dg.lim,dg.days],[5,'mid',{n:1,sum:200000},[{name:'IKE',w:'ike',left:1826000}],47]);}

/* ---------- 🧭 doradca D3: gdzie wpłacić ---------- */
{ const M={who:'Mati',t:'32',ike:{left:2826000,has:true},ikze:{left:1130400,has:true}},W={who:'Wercia',t:'12',ike:{left:2826000},ikze:{left:1130400}},C={debt:{sum:0},podGap:0,today:'2026-11-14'};
  const sum=r=>r.rows.reduce((s,x)=>s+x.a,0),k=r=>r.rows.map(x=>[x.kind,x.who,x.a]);
  eq('Z poduszki – nic nie inwestujemy',k(whereP({amt:500000,src:'pod'},[M],C)),[['pod','',500000]]);
  // 10 000 zł: dług 3 000, do poduszki 5 000, reszta 2 000 → IKZE Matiego (próg 32%); akcje nie teraz
  const r1=whereP({amt:1000000,src:'surplus',goal:'plan'},[M],{...C,debt:{sum:300000,rate:9.9,name:'Karta'},podGap:500000});
  eq('Bramki: najpierw dług, potem poduszka, reszta IKZE',[k(r1),r1.noStocks,sum(r1)],[[['debt','',300000],['pod','',500000],['ikze','Mati',200000]],true,1000000]);
  // wspólnie 50 000 zł: IKZE Matiego (32%) 11 304, IKE Matiego 28 260, IKE Werci reszta 10 436; IKZE Werci (12%) dopiero po IKE – już nie starcza
  eq('Wspólnie: IKZE wyższego progu, potem IKE obojga',k(whereP({amt:5000000,src:'bonus',goal:'plan'},[M,W],C)),[['ikze','Mati',1130400],['ike','Mati',2826000],['ike','Wercia',1043600]]);
  eq('Przy 12% najpierw IKE, potem IKZE, potem zwykły rachunek',k(whereP({amt:4500000,src:'surplus',goal:'plan'},[W],C)),[['ike','Wercia',2826000],['ikze','Wercia',1130400],['reg','',543600]]);
  eq('Potrzebne w 3 lata – tylko bezpiecznie',k(whereP({amt:300000,src:'surplus',goal:'plan',need3:true},[M],C)),[['safe','',300000]]);
  // nadpłata 30% z 10 000 zł = 3 000; próg opłacalności 7% ÷ 0,81 = 8,64%
  const r2=whereP({amt:1000000,src:'surplus',goal:'plan'},[M],{...C,mort:{rate:7,fee:false},overpay:30});
  eq('Nadpłata kredytu według ankiety i próg opłacalności',[r2.rows[0].kind,r2.rows[0].a,/8,64%/.test(r2.rows[0].why)],['overpay',300000,true]);
  eq('IKZE przy progu 0% – na liście „na pewno nie”',whereP({amt:100000,src:'surplus',goal:'plan'},[{...M,t:'0'}],C).no.some(x=>/IKZE Mati/.test(x.t)),true);
  eq('Kolejność IKZE wg progu i ryczałtu',[ikzeRank('32'),ikzeRank('19'),ikzeRank('12'),ikzeRank('0'),ikzeRank(8.5),ikzeRank(15),ikzeRank(17),taxOf({q3:'r',q3r:8.5}),taxOf({})],['first','first','after','no','no','after','first',8.5,'?']);
  // 10 000 zł, 30 lat, 5%: ×4,3219 → IKE 43 219; zwykły 10 000 + 33 219 × 0,81 = 36 908; IKZE 43 219 × 0,9 + zwrot 3 200 z zyskiem po Belce (3 200 + 10 630 × 0,81) = 50 708
  eq('IKE / IKZE / zwykły rachunek za 30 lat',(c=>[Math.round(c.ike/100),Math.round(c.ikze/100),Math.round(c.reg/100),c.back])(wrapCompare(1000000,30,'32')),[43219,50708,36908,320000]);}

/* ---------- 🧭 doradca D4: w co ---------- */
{ const mc={infl:2.9,nbp:4};
  // TOS 3 lata 4,4%: 10 000 × 1,044³ = 11 378,9 → zysk 1 378,9 − 19% = 11 116,9; EDO 3 lata: 5,35%, potem 2,9 + 2 = 4,9% → 10 000 × 1,0535 × 1,049² = 11 592,8 − opłata 3 zł × 100 szt. = 1 292,8 zysku − 19% = 11 047,2
  eq('Obligacje na 3 lata: TOS i EDO z opłatą za wcześniejszy wykup',[Math.round(bondAfter('TOS',36,{first:4.4},mc)/100),Math.round(bondAfter('EDO',36,{first:5.35,margin:2},mc)/100)],[11117,11047]);
  // ROR co rok 4% wypłacane, po podatku 3,24% × 3 = 972 zł; EDO 10 lat w IKE: 1,0535 × 1,049⁹ = 1,62036 → 16 204 zł
  eq('Obligacje: ROR z odsetkami wypłacanymi i EDO w IKE na 10 lat',[bondAfter('ROR',36,{first:4},mc),Math.round(bondAfter('EDO',120,{first:5.35,margin:2},mc,{taxFree:true})/100)],[1097200,16204]);
  eq('Kalkulator obligacji: najlepsza na 3 lata – TOS',bondPickP(36,1000000,{TOS:{first:4.4},EDO:{first:5.35,margin:2},COI:{first:4.75,margin:1.5},ROS:{first:5.6}},mc,false).map(x=>x.t)[0],'TOS');
  // baza 100 000 zł: gotówka 5%, obligacje 30%, akcje 60%, złoto 5%; plan 0/40/50/10; wpłata 10 000 → po wpłacie 110 000: obligacji brakuje 14 000, złota 6 000 → 7 000 / 3 000
  const D={base:10000000,G:[{g:'cash',now:5},{g:'bond',now:30},{g:'stock',now:60},{g:'gold',now:5}]},P={g:{stock:50,bond:40,gold:10,cash:0}};
  eq('W co: wpłata dokupuje to, czego brakuje (akcje ponad plan – nic)',fillP(1000000,D,P),{cash:0,bond:700000,stock:0,gold:300000});
  // 50 000 zł → 150 000: obligacje 30 000, akcje 15 000, złoto 10 000 = 55 000 > 50 000 → proporcjonalnie 27 273 / 13 636 / 9 091
  eq('W co: większa wpłata – proporcjonalnie do braków',fillP(5000000,D,P),{cash:0,bond:2727274,stock:1363636,gold:909090});
  eq('Wybór funduszu: już posiadany, ta sama rodzina, największy',[pickEtf('s_world',[]).t,pickEtf('s_world',[{ticker:'ISAC.UK'}]).t,pickEtf('s_em',[{ticker:'SWDA.UK'}]).t,pickEtf('s_em',[{ticker:'VHVE.UK'}]).t],['VWCE','ISAC','EMIM','VFEA']);
  // 5 000 zł w EUR: wymiana 0,5% = 25 zł; 4 975 ÷ (130 € × 4,27) = 8,96 j.
  eq('Jednostki w XTB i koszt wymiany waluty',[unitsP(500000,130,'EUR',4.27),unitsP(500000,130,'PLN',1).fee],[{fee:2500,units:8.96},0]);
  eq('Transze: 30% części długoterminowej → 6 zakupów co miesiąc; 5% → od razu',[tranchesP(3000000,10000000,'2026-11-30').map(t=>t.date).slice(0,4),tranchesP(500000,10000000,'2026-11-14').length],[['2026-11-30','2026-12-30','2027-01-30','2027-02-28'],0]);
  const adv={at:Date.parse('2026-11-14T12:00:00Z'),rows:[{kind:'ike',who:'Mati',a:100000}],buys:[{g:'stock',isin:'IE00BK5BQT80',a:100000},{g:'bond',a:50000}]};
  const dn=adviceDoneP(adv,{h:{kind:'etf',ticker:'VWCE.DE',lots:{l:{date:'2026-11-20',kind:'buy',qty:1,price:130}}}},[{type:'tr',to:'i',acc:'c',amount:100000,date:'2026-11-15'}],{accs:[{id:'i',name:'IKE',wrap:'ike',owner:'Mati'}]});
  eq('Porada odhacza się sama: zakup funduszu i przelew na IKE (obligacje jeszcze nie)',[dn.n,dn.of,dn.buys.map(b=>b.done)],[2,3,[true,false]]);}

/* ---------- 🧭 doradca D5: cele, kryzysy, koszty, najem ---------- */
{ // 10 000 zł akcji świata, 2 000 rynki wschodzące, 3 000 złoto, 5 000 EDO: 2008 → −3 300 − 880 + 1 140 + 0 = −3 040 zł (−15,2%); 2000 → −5 000 − 1 000 = −6 000 (−30%)
  const rows=[{cls:'s_world',v:1000000},{cls:'s_em',v:200000},{cls:'g_phys',v:300000},{cls:'b_idx',v:500000}],C=crisesP(rows);
  eq('Test kryzysu: 2008 i 2000 w złotych',C.slice(0,2).map(c=>[c.k,c.zl,c.pct]),[['2008',-324000,-16.2],['2000',-600000,-30]]);
  // emerytura ZUS 3 000 zł brutto: zdrowotna 270, PIT (36 000 − 30 000) × 12% ÷ 12 = 60 → 2 670 zł; 5 000 zł → 5 000 − 450 − 300 = 4 250 zł
  eq('Emerytura z ZUS netto (zasady 2026)',[pensionNet(300000),pensionNet(500000)],[267000,425000]);
  // luka 3 500 zł × 12 × (1 − 1,01^−35) ÷ 0,01 = 42 000 × 29,409 = 1 235 160 zł; 50 000 × 1,025^30 = 104 878; odkładanie: (1 235 160 − 104 878) ÷ 532,84 = 2 121 zł
  const Rt=retireP({age:30,retAge:60,want:600000,zusNet:250000,until:95,cap:5000000,save:100000});
  eq('Luka emerytalna: kapitał, dzisiejsze oszczędności za 30 lat, ile odkładać',[Math.round(Rt.need/100),Math.round(Rt.fv/100),Math.round(Rt.pmt/100),Rt.ok],[1235160,104878,2121,false]);
  // kredyt 600 000 zł na 7% przez 20 lat: rata 4 651,8 zł; 300 000 → 2 325,9
  eq('Rata kredytu (równa)',[rataOf(60000000,7,20),rataOf(30000000,7,20)],[465179,232590]);
  // mieszkanie 750 000: wkład 20% 150 000, koszty 3% 22 500, odłożone 100 000 → brakuje 72 500, przy 3 000 zł/mies. 25 mies.; rata z buforem 9,5% = 5 592,8 zł = 37,3% z 15 000 zł → ponad 30%
  const Hm=homeP({price:75000000,downPct:20,first:true,saved:10000000,surplus:300000,income:1500000,rate:7,exp:600000,podM:6});
  eq('Mieszkanie: brakuje, za ile miesięcy, test 30% z buforem',[Hm.need,Hm.missing,Hm.months,Hm.stress,Hm.share,Hm.ok30],[17250000,7250000,25,559279,37.3,false]);
  eq('Mieszkanie bez kredytu i nie pierwsze (PCC 2%)',(h=>[h.down,h.costs,h.loan])(homeP({price:40000000,first:false,loanOk:false})),[40000000,2000000,0]);
  // najem 400 000 zł, czynsz 2 500 × 10,5 = 26 250 − koszty 7 200 − ryczałt 2 231,25 = 16 818,75 → 4,2%
  eq('Najem: rentowność netto',(n=>[n.net,n.yld])(rentP({value:40000000,rent:250000,costs:60000})),[1681875,4.2]);
  // zakup za gotówkę 300 000 + koszty 3% = 309 000; płynne 400 000, poduszka 6 × 6 000 = 36 000 → zostaje 91 000 ≥ 36 000 ✓; z długiem na karcie – nie
  const bc=a=>buyCheckP({price:30000000,kind:'home',liquid:40000000,exp:600000,podM:6,income:1500000,surplus:300000,consDebt:a,rate:7,loanOk:false,stay:'gt10'});
  eq('Czy stać na zakup: wszystkie warunki / dług blokuje',[bc(0).ok,bc(1).ok,bc(1).c.filter(c=>!c.ok).length],[true,false,1]);
  eq('Strażnik kosztów: VWCE 0,14% od 100 000 zł = 140 zł + fundusz 1,8% od 50 000 = 900 zł → 1 040 zł, flaga',(k=>[k.year,k.bad.length,k.unknown])(costsP([{kind:'h',id:'a',name:'VWCE',v:10000000},{kind:'h',id:'b',name:'TFI',v:5000000},{kind:'a',id:'x',v:100}],{a:{kind:'etf',ticker:'VWCE.DE'},b:{kind:'tfi'}},1.8)),[104000,1,0]);}

/* ---------- 🧭 doradca D6: termometr, przypomnienia ---------- */
{ // 300 dni: przez 200 dni +0,1 dziennie (szczyt 120), potem −0,15 → ostatnia 105,15 = −12,4% od szczytu; średnia z 3 lat (wszystkie dni) 110,04 → −4,4%
  const d={};for(let i=0;i<300;i++)d[new Date(Date.UTC(2025,0,1)+i*864e5).toISOString().slice(0,10)]=Math.round((i<200?100+i*0.1:120-(i-200)*0.15)*100)/100;
  const T=thermoP({d},{infl:2.9,nbp:4,bonds:{EDO:{first:5.35,margin:2}}},{today:'2025-12-31',rule:'r25'});
  eq('Termometr: spadek od szczytu, poziom, złoto (stopa realna 4 − 2,9)',[T.stock.dd,T.stock.lvl,T.gold.real,T.bond.real,T.ruleHit],[-12.4,'calm',1.1,2,false]);
  const d2={...d};for(let i=300;i<420;i++)d2[new Date(Date.UTC(2025,0,1)+i*864e5).toISOString().slice(0,10)]=Math.round((105.15-(i-300)*0.2)*100)/100;
  const T2=thermoP({d:d2},{},{today:'2026-12-31',rule:'r25'});eq('Termometr: przecena i Twoja reguła 25%',[T2.stock.lvl,T2.ruleHit],['sale',true]);
  eq('Termometr: za mało danych',thermoP({d:{'2026-01-01':100}},{}).lvl,'?');
  eq('Historia cen: stooq CSV i Yahoo',[parseStooqHist('Date,Open,High,Low,Close,Volume\n2026-11-12,1,1,1,131.5,10\n2026-11-13,1,1,1,132,10'),parseYahooHist({chart:{result:[{timestamp:[1763035200],indicators:{quote:[{close:[132.123456]}]}}]}})],[{'2026-11-12':131.5,'2026-11-13':132},{'2025-11-13':132.1235}]);
  const base={who:'Mati',plan:null,dev:null,t:'32'};
  const k=o=>advRemindP({...base,...o}).map(x=>x.key);
  eq('Przypomnienia: grudzień – IKE, marzec – zwrot z IKZE (11 304 × 32% = 3 617 zł)',[k({today:'2026-12-05',ikeLeft:100000}),advRemindP({...base,today:'2027-03-02',ikzePrevPaid:1130400}).map(x=>x.text.match(/ok\. ([^z]+)zł/)[1].replace(/\D/g,''))],[['advike:2026:Mati'],['3617']]);
  eq('Przypomnienia: styczeń – poduszka o inflację, listopad – przegląd XTB (tylko Mati), transza po terminie',[k({today:'2027-01-10',podAmt:3600000,infl:3}),k({today:'2026-11-20'}),k({who:'Wercia',today:'2026-11-20'}),k({today:'2026-12-20',trs:[{id:'av1',n:2,of:4,a:100000,date:'2026-12-14',at:'2026-11-14'},{id:'av1',n:3,of:4,a:100000,date:'2027-01-14',at:'2026-11-14'}]})],
    [['advpod:2027'],['advxtb:2026'],[],['advtr:av1:2']]);
  eq('Przypomnienia: kwartalny przegląd tylko gdy poza widełkami',[k({today:'2027-01-05',plan:{},dev:{ok:false,low:[{g:'bond'}],high:[]}}),k({today:'2027-01-05',plan:{},dev:{ok:true,low:[],high:[]}})],[['advq:2027-Q1:Mati'],[]]);}

/* ---------- 🧭 doradca D7: piaskownica ---------- */
{ // część długoterminowa 100 000 zł, plan 5% → limit 5 000; w piaskownicy spółka 3 000 + krypto 1 000 = 4 000 (fundusz świata się nie liczy) → zostaje 1 000
  const s=sandP([{cls:'s_single',v:300000},{cls:'s_world',v:5000000},{cls:'x_crypto',v:100000}],{sand:5},10000000);
  eq('Piaskownica: limit, stan, miejsce',[s.limit,s.now,s.left,s.over,s.pct],[500000,400000,100000,0,4]);
  // pomysł za 2 000 zł → 6 000 > 5 000 – przekroczenie o 1 000; fundusz świata 50 000 × 60% = 30 000 zł w USA
  const c=sandCheckP({amt:200000,kind:'single',region:'usa',sand:s,base:10000000,worldVal:5000000});
  eq('Analiza pomysłu: przekroczenie limitu, udział USA przez fundusz świata, pytania adwokata diabła',[c.over,/30 000/.test(c.facts[0].replace(/\s/g,' ')),c.devil.length,c.facts.length],[100000,true,5,3]);
  eq('Piaskownica 0% w planie – uwaga',sandCheckP({amt:100000,kind:'theme',region:'none',sand:{now:0,limit:0},base:100}).flags.length,2);
  eq('Lista życzeń: cena doszła do celu',wishHitP({a:{name:'X',ticker:'nvda.us',target:100},b:{name:'Y',ticker:'CDR',target:200},c:{name:'Z',ticker:'BTC',target:9,bought:true}},{'NVDA.US':{p:99},'CDR':{p:250},'BTC':{p:5}}).map(w=>w.id),['a']);}
{ const g=planP({q42:'gt20',q44:'0.5',q43:'more',q54:'10',q58:'0'}).g;eq('Plan doradcy – razem zawsze 100% (akcje 100 + złoto 10)',[g.stock+g.gold+g.cash+g.bond,g.stock,g.gold,g.bond],[100,90,10,0]);
  eq('Limity 2027 – IKE i IKZE',[limitOf({grp:'inv',wrap:'ike'},'2027'),limitOf({grp:'inv',wrap:'ikze'},'2027'),limitOf({grp:'inv',wrap:'ikze',jdg:true},'2027')],[3009900,1203960,1805940]);}
eq('Pensy: cena bez waluty ~100× ceny zakupu w GBP → funty',[penceFix({cur:'GBP',lots:{a:{kind:'buy',price:110}}},{p:11058}),penceFix({cur:'GBP',lots:{a:{kind:'buy',price:110}}},{p:111}),penceFix({cur:'GBP',price:110},{p:11058,cur:'GBP'}),penceFix({cur:'USD',price:110},{p:11058})],[110.58,111,11058,11058]);
eq('Waluta innej linii notowań: IWDA, EIMI w USD, SWDA w GBP, VWCE w EUR',['IWDA.UK','EIMI.UK','SWDA.UK','VWCE.DE'].map(t=>etfCur(etfOf({ticker:t}),t)),['USD','USD','GBP','EUR']);
{ const d={id:'dB',dir:'owe',mode:'bank',start:500000,left:{'2026-10-01':100000}},po={id:'po',type:'exp',amount:100000,date:'2026-11-05',acc:'a',debt:'dB',payoff:true};
  eq('Spłata całości (bank): dług 0, a po usunięciu spłaty wraca',[debtStateP(d,[po],'2026-11-20').left,debtStateP(d,[],'2026-11-20').left],[0,100000]);}
{ const z={kind:'zlec',kup:20},sl=a=>({comp:[{a}]});
  eq('Zlecenie po progu 120 000 zł: zaliczka 12% (bez wniosku)',suggest(z,sl(1000000),{brutto:12500000,base:12500000}).tax,82800);
  eq('Zlecenie po progu z wnioskiem o 32%',suggest({...z,pit32:true},sl(1000000),{brutto:12500000,base:12500000}).tax>200000,true);
  eq('Zlecenie do 200 zł: ryczałt 12% przychodu, bez kosztów',[suggest(z,sl(15000)).tax,suggest(z,sl(15000)).kup],[1800,0]);
  eq('Dzieło do 200 zł: ryczałt 12%',suggest({kind:'dzielo'},sl(15000)).tax,1800);
  eq('Zlecenie bez dobrowolnego chorobowego: ZUS 11,26%',suggest({...z,zusChor:false},sl(1000000)).zus,112600);}
{ /* ROR: 1. miesiąc 5,75%, potem NBP 4% + 0; 1000 zł, po 3 pełnych miesiącach wypłacono 1000×(5,75+4+4)%/12 = 11,46 zł */
  eq('ROR – odsetki co miesiąc, wypłacane',bondLotValue({type:'ROR',first:5.75},{date:'2026-01-10',qty:10,price:100},'2026-04-10',{nbp:4}),{value:100000,paid:1146,end:'2027-01-10',cost:100000});
  /* TOS kupione 1.01.2020 (5%), koniec 1.01.2023: w 2026 nie ma go już w wartości – zysk 1000×(1,05³−1) = 157,63 zł po Belce wrócił jako gotówka */
  const tos={kind:'obl',bond:{type:'TOS',first:5},lots:{a:{date:'2020-01-01',kind:'buy',qty:10,price:100}}},v=instValue(tos,{name:'Obligacje'},'2026-11-20',{}),vi=instValue(tos,{name:'IKE',wrap:'ike'},'2026-11-20',{});
  eq('Zapadła obligacja: poza wartością, zysk po Belce jako gotówka (na IKE bez podatku)',[v.value,v.real,vi.real],[0,15763-Math.round(15763*0.19),15763]);
  /* EDO 1000 zł, wcześniejszy wykup po roku: odsetki 6% = 60 zł, opłata 10 × 3 zł = 30 zł → 30 zł zysku przed podatkiem */
  const edo={kind:'obl',bond:{type:'EDO',first:6,margin:2},lots:{a:{date:'2025-01-01',kind:'buy',qty:10,price:100},b:{date:'2026-01-01',kind:'sell',qty:10,price:100}}};
  eq('EDO – wcześniejszy wykup z opłatą (najwyżej odsetki)',[instValue(edo,{name:'IKE',wrap:'ike'},'2026-06-01',{}).real,instValue(edo,{name:'IKE',wrap:'ike'},'2026-06-01',{}).value],[3000,0]);
  eq('Seria z własnym oprocentowaniem 1. roku',bondLotValue({type:'EDO',first:6},{date:'2026-01-01',qty:10,price:100,first:5},'2027-01-01',{}).value,105000);
  eq('Kupno i sprzedaż tego samego dnia – sprzedaż się liczy',position({lots:{z:{date:'2026-03-01',kind:'sell',qty:5,price:12},a:{date:'2026-03-01',kind:'buy',qty:5,price:10}}}).qty,0);}
{ const R=whereP({amt:1000000,src:'surplus',goal:'plan'},[{who:'Mati',t:'12',ike:{left:300000,has:true},ikze:{left:0}}],{podGap:500000,today:'2026-12-05'});
  eq('Wyjątek grudniowy: poduszka najpierw na IKE (limit przepada), reszta na konto',R.rows.slice(0,2).map(r=>[r.kind,r.a]),[['ike',300000],['pod',200000]]);
  const L=whereP({amt:1000000,src:'surplus',goal:'plan'},[{who:'Mati',t:'12',ike:{left:300000,has:true},ikze:{left:0}}],{podGap:500000,today:'2026-11-05'});
  eq('Poza grudniem poduszka zostaje na koncie',L.rows[0].kind,'pod');}
/* ---------- Etap B (audyt 23.11): luki z raportu 07-testy.md ---------- */
/* 📅 podstawy dat: miesiące przez koniec roku, luty w latach przestępnych, dzień w czasie polskim (zmiana czasu), addDays przez zmianę czasu */
{ eq('addMonths przez koniec roku',[addMonths('2026-12',1),addMonths('2026-01',-1),addMonths('2026-03',-14),addMonths('2026-11',25)],['2027-01','2025-12','2025-01','2028-12']);
  eq('daysIn – luty',[daysIn('2028-02'),daysIn('2026-02'),daysIn('2100-02'),daysIn('2000-02'),daysIn('2026-12')],[29,28,28,29,31]);
  // 28.03.2026 23:30 UTC = 29.03 00:30 w Polsce (jeszcze czas zimowy, +1); 24.10.2026 22:30 UTC = 25.10 00:30 (czas letni, +2); 1.07 21:59:59 UTC = 23:59:59 tego dnia
  eq('plDay – dzień w czasie polskim',[plDay(Date.UTC(2026,2,28,23,30)),plDay(Date.UTC(2026,9,24,22,30)),plDay(Date.UTC(2026,6,1,21,59,59))],['2026-03-29','2026-10-25','2026-07-01']);
  const tz=process.env.TZ;process.env.TZ='Europe/Warsaw';
  eq('addDays przez zmianę czasu (telefon w Polsce)',[addDays('2026-03-28',1),addDays('2026-03-29',1),addDays('2026-10-25',-1),addDays('2026-10-24',2),addDays('2026-12-31',1)],['2026-03-29','2026-03-30','2026-10-24','2026-10-26','2027-01-01']);
  if(tz===undefined)delete process.env.TZ;else process.env.TZ=tz}

/* 💼 dzień wypłaty: weekend → piątek, koniec miesiąca, wypłata z 1. przesunięta na 31., 31. w lutym, zmiana roku; okno zamknięcia */
{ const src={id:'s1',who:'Mati',kind:'uop'},cfg={incs:[src],accs:[{id:'a1',grp:'cur',owner:'Mati'}]};
  const sal=(...d)=>d.map((x,i)=>({id:'w'+i+x,type:'inc',slip:'s1',date:x,amount:500000,acc:'a1'}));
  // 10. dnia: 8.01.2027 (10. to niedziela), 10.02, 10.03 → zwykle 10.; 10.04.2027 to sobota → piątek 9.04
  eq('Wypłata 10. w sobotę → piątek',payDateP(sal('2027-01-08','2027-02-10','2027-03-10'),src,'2027-04'),{date:'2027-04-09',real:false,nom:10});
  // ostatni dzień: 30.11, 31.12, 29.01 (31.01.2027 to niedziela) → koniec miesiąca; 28.02.2027 niedziela → piątek 26.02
  eq('Wypłata na koniec miesiąca, luty',payDateP(sal('2026-11-30','2026-12-31','2027-01-29'),src,'2027-02'),{date:'2027-02-26',real:false,nom:28});
  // 🇵🇱 święta (Mati 29.11): 11.11.2026 środa → wtorek 10.11; Wigilia 24.12.2026 czwartek (wolna od 2025) → 23.12;
  // 6. dnia (6.01 to święto → 5.01): Poniedziałek Wielkanocny 6.04.2026 → piątek 3.04 (sobota, niedziela po drodze); 1.01.2027 piątek → czwartek 31.12.2026
  eq('Wypłata w święto 11.11 → dzień roboczy przed',payDateP(sal('2026-08-11','2026-09-11','2026-10-11'),src,'2026-11'),{date:'2026-11-10',real:false,nom:11});
  eq('Wypłata w Wigilię → 23.12',payDateP(sal('2026-09-24','2026-10-23','2026-11-24'),src,'2026-12'),{date:'2026-12-23',real:false,nom:24});
  eq('Wypłata w Poniedziałek Wielkanocny → piątek',payDateP(sal('2026-01-05','2026-02-06','2026-03-06'),src,'2026-04'),{date:'2026-04-03',real:false,nom:6});
  eq('Wypłata 1. w Nowy Rok → 31.12',payDateP(sal('2026-10-01','2026-11-02','2026-12-01'),src,'2027-01'),{date:'2026-12-31',real:false,nom:1});
  eq('Święta: Boże Ciało 2026, Wigilia 2024 jeszcze robocza, zwykły dzień',[plHoliday('2026-06-04'),plHoliday('2024-12-24'),plHoliday('2026-06-05')],[true,false,false]);
  // 1. dnia: 1.08.2026 to sobota – pensja przyszła już w piątek 31.07 → to wypłata sierpnia (prawdziwa), zwykły dzień 1
  const one=sal('2026-05-01','2026-06-01','2026-07-01','2026-07-31');
  eq('Wypłata z 1. przesunięta na 31. poprzedniego miesiąca',payDateP(one,src,'2026-08'),{date:'2026-07-31',real:true,nom:1});
  eq('…a lipcowa to ta z 1.07',payDateP(one,src,'2026-07'),{date:'2026-07-01',real:true,nom:1});
  // okno zamknięcia: od dnia przed wypłatą (30.07); wypłata przed 20. → zamyka miesiąc przed nią, czyli lipiec
  eq('Zamknięcie przy wypłacie 1. przesuniętej na 31.',closeWinP(cfg,one,'Mati','2026-07-31'),{start:'2026-07-30',pay:'2026-07-31',real:true,ym:'2026-07'});
  eq('Zamknięcie otwarte ręcznie po oknie',closeYmP(cfg,one,'Mati','2026-08-20'),'2026-07');
  // bez pasków – dzień ze źródła: 25.04.2026 sobota → 24.04; 31. w lutym 2026 = 28. (sobota) → 27.02
  eq('Dzień ze źródła, sobota',payDateP([],{...src,day:25},'2026-04'),{date:'2026-04-24',real:false,nom:25});
  eq('31. w lutym',payDateP([],{...src,day:31},'2026-02'),{date:'2026-02-27',real:false,nom:28});
  // zmiana roku: 9.10 (10. sobota), 10.11, 10.12 → 10.; 10.01.2027 niedziela → piątek 8.01
  const ten=sal('2026-08-10','2026-09-10','2026-10-09','2026-11-10','2026-12-10');
  eq('Wypłata w styczniu (zmiana roku)',payDateP(ten,src,'2027-01'),{date:'2027-01-08',real:false,nom:10});
  // pensja z 10.11 już jest w danych (real), okno i tak od dnia przed nią
  eq('Okno zamknięcia: dzień przed wypłatą 10.11 → październik',closeWinP(cfg,ten,'Mati','2026-11-09'),{start:'2026-11-09',pay:'2026-11-10',real:true,ym:'2026-10'});
  eq('Po oknie (10 dni) – brak zamknięcia',closeWinP(cfg,ten,'Mati','2026-11-20'),null);
  // 25. dnia (25.10.2026 niedziela → 23.10): 25.11.2026 to środa → okno od 24.11, wypłata od 20. zamyka ten sam miesiąc
  eq('Wypłata 25. zamyka bieżący miesiąc',closeWinP(cfg,sal('2026-08-25','2026-09-25','2026-10-23'),'Mati','2026-11-24')?.ym,'2026-11');
  eq('Pensja = wpływ z paska albo z przychodu stałego źródła',[salaryTxP(cfg,{type:'inc',slip:'s1'}),salaryTxP({incs:[{id:'s2',fixed:'f9'}]},{type:'inc',fixedId:'f9'}),salaryTxP(cfg,{type:'exp',slip:'s1'}),salaryTxP(cfg,{type:'inc'})],[true,true,false,false])}

/* 🧹 strażnik porządku: duplikat (części paragonu nie), konto, którego nie ma, wpis bez pozycji, ten sam wpis dwa razy, wydatek roczny bez
   częstotliwości, opłata z usuniętą pozycją i z kontem w archiwum; „To nie błąd” ukrywa tylko swój punkt */
{ const cfg={accs:[{id:'a1',grp:'cur',owner:'Mati',name:'Konto'},{id:'a2',grp:'cur',owner:'Mati',name:'Stare',archived:true}],cats:[{id:'c1',type:'exp',name:'Dom',subs:[{id:'s1',name:'Jedzenie'}]}],
    fixed:[{id:'f1',name:'Prąd',sub:'gone',acc:'a1',kind:'exp'},{id:'f2',name:'Net',sub:'s1',acc:'a2',kind:'exp'}],years:[{id:'y1',name:'OC',sub:'s1',amount:100}],round:[],incs:[]};
  const e=(id,o)=>({id,type:'exp',amount:1000,date:'2026-11-10',acc:'a1',sub:'s1',...o});
  const tx=[e('d1'),e('d2'),e('p1',{split:'g',date:'2026-11-12'}),e('p2',{split:'g',date:'2026-11-12'}),e('x1',{acc:'zz',date:'2026-11-05'}),e('x2',{sub:'',date:'2026-11-06'}),
    e('tw',{date:'2026-11-01',amount:500}),e('tw',{date:'2026-10-15',amount:500}),e('old',{acc:'zz',date:'2026-08-01'})];
  const keys=h=>checksP({cfg,tx,slips:{},hraw:{checkIgnore:h},debts:{}},'2026-11-20').map(x=>x.key);
  eq('Strażnik – punkty',keys({}),['dup:d1,d2','acc:x1','sub:x2','twin:tw','ref:ye:y1','ref:f:f1:gone','refa:f:f2:a2']);
  eq('Strażnik – „To nie błąd” ukrywa tylko swój punkt',keys({'dup:d1,d2':true,'ref:f:f1:gone':true}),['acc:x1','sub:x2','twin:tw','ref:ye:y1','refa:f:f2:a2'])}

/* 📈 wycena: cena automatu tylko, gdy nowsza niż wpisana; inna waluta notowania – bez ceny; złoto; stan instrumentu na dzień; korekta salda konta */
{ const it={kind:'etf',ticker:'vwce.de',cur:'EUR',price:100,priceDate:'2026-11-01',lots:{a:{date:'2026-01-10',kind:'buy',qty:10,price:100,fx:4.3,fee:0},b:{date:'2026-12-01',kind:'buy',qty:5,price:101,fx:4.3,fee:0}}};
  const m={date:'2026-11-20',fxDate:'2026-11-20',fx:{EUR:4.25,USD:3.9},prices:{'VWCE.DE':{p:110,d:'2026-11-20'}},gold:450,goldDate:'2026-11-19'};
  eq('Cena automatu nowsza niż wpisana',marketQuote(it,{cur:'PLN'},m),{p:110,fx:4.25,d:'2026-11-20'});
  eq('Wpisana ręcznie później – bez ceny i kursu automatu',marketQuote({...it,priceDate:'2026-11-21'},{cur:'PLN'},m),{p:null,fx:null,d:'2026-11-20'});
  eq('Notowanie w innej walucie – bez ceny',marketQuote(it,{cur:'PLN'},{...m,prices:{'VWCE.DE':{p:120,d:'2026-11-20',cur:'USD'}}}).p,null);
  eq('Złoto – cena za gram',marketQuote({kind:'zloto'},{cur:'PLN'},m),{p:450,fx:null,d:'2026-11-19'});
  eq('Konto w euro – bez przeliczania',marketQuote(it,{cur:'EUR'},m),{p:110,fx:null,d:'2026-11-20'});
  eq('Instrument na koniec dnia (późniejsze partie pominięte)',Object.keys(holdAt(it,'2026-11-30').lots),['a']);
  // ETF w zł: 10 szt. po 100 zł, dziś 120 zł → +200 zł; zaksięgowana wycena +50 zł (odsetki konta – nie wycena) → brakuje 150 zł
  const pl={kind:'etf',cur:'PLN',price:120,priceDate:'2026-11-01',lots:{a:{date:'2026-01-10',kind:'buy',qty:10,price:100,fx:1,fee:0}}},acc={id:'i1',cur:'PLN',grp:'inv'};
  const vt=[{acc:'i1',type:'adj',val:true,amount:5000,date:'2026-06-30'},{acc:'i1',type:'adj',val:true,int:true,amount:700,date:'2026-07-31'},{acc:'x',type:'adj',val:true,amount:999,date:'2026-06-30'}];
  eq('Korekta wyceny konta',instDiffP(acc,[pl],vt,'2026-11-20',{},null),15000);
  eq('Korekta z ceną automatu (130 zł)',instDiffP(acc,[{...pl,ticker:'ABC'}],vt,'2026-11-20',{},{date:'2026-11-20',prices:{ABC:{p:130,d:'2026-11-20'}}}),25000)}

/* 💰 oprocentowanie: stawka obowiązująca danego dnia; konto bez stawek > 0 nie ma oprocentowania */
{ const I={rates:{'2026-01-01':5,'2026-06-01':4}};
  eq('Stawka w dniu',[intRate(I,'2025-12-31'),intRate(I,'2026-05-31'),intRate(I,'2026-06-01'),intRate(I,'2027-01-01')],[0,5,4,4]);
  eq('Konto bez oprocentowania',[intOf({int:{rates:{'2026-01-01':0}}}),intOf({}),!!intOf({int:{rates:{},promo:6}})],[null,null,true])}

/* 📅 wydatki roczne w planie, średnia 3 miesięcy, nietypowe wydatki, kończące się obligacje i lokaty, zestawienie ulg */
{ const cfg={accs:[{id:'a1',grp:'cur',owner:'Mati'},{id:'k1',grp:'inv',owner:'Mati',wrap:'ikze',name:'IKZE'}],cats:[{id:'c1',type:'exp',name:'Dom',subs:[{id:'s1',name:'Jedzenie'},{id:'s2',name:'OC'}]}],
    years:[{id:'y1',name:'OC',sub:'s2',amount:120000,month:3,every:12}]};
  eq('Roczny w miesiącu terminu',yearPlanOf(cfg,[],'2027-03').sub,{s2:120000});
  const pd=[{id:'yp',type:'exp',amount:100000,date:'2027-02-15',sub:'s2',acc:'a1',yearId:'y1'}];
  eq('Zapłacony w lutym – w lutym zapłacona kwota, w marcu nic',[yearPlanOf(cfg,pd,'2027-02').sub,yearPlanOf(cfg,pd,'2027-03').sub],[{s2:100000},{}]);
  const ex=(d,a)=>({id:'e'+d,type:'exp',amount:a,date:d,sub:'s1',acc:'a1'});
  const tx=[ex('2026-08-05',30000),ex('2026-09-05',60000),ex('2026-10-05',90000)];
  eq('Średnia 3 miesięcy',avgActuals(cfg,tx,'2026-11'),{avg:{s1:60000},months:3});
  eq('Średnia od pierwszego miesiąca z danymi',avgActuals(cfg,tx.slice(1),'2026-11'),{avg:{s1:75000},months:2});
  // średnio 600 zł: 1 200 zł = +100% (≥ 40% i ≥ 100 zł) – nietypowe; 800 zł = +33% – nie
  eq('Nietypowy wydatek',anomalies(cfg,[...tx,ex('2026-11-05',120000)],'2026-11').map(x=>[x.sub.id,x.pct]),[['s1',100]]);
  eq('Zwykły wydatek',anomalies(cfg,[...tx,ex('2026-11-05',80000)],'2026-11'),[]);
  /* 🔸 jednorazowe (Y2): we wrześniu lodówka 5 000 zł i zwrot 1 000 zł za nią – w miesiącu 4 600 zł, w średniej tylko zwykłe 600 zł */
  const on=[...tx,{...ex('2026-09-20',500000),id:'lod',once:true},{id:'zw',type:'inc',amount:100000,date:'2026-09-25',sub:'s1',acc:'a1',refundOf:'lod'}];
  eq('🔸 w miesiącu pełne',[actuals(cfg,on,'2026-09').s1,agg(cfg,on,'2026-09').exp,agg(cfg,on,'2026-09').once],[460000,460000,400000]);
  eq('🔸 bez jednorazowych (base)',[actuals(cfg,on,'2026-09',true).s1,agg(cfg,on,'2026-09',true).exp,aggTot(cfg,on,'2026-09',true).exp,aggTot(cfg,on,'2026-09').exp],
    [60000,60000,60000,460000]);
  eq('🔸 średnia bez jednorazowych',avgActuals(cfg,on,'2026-11'),{avg:{s1:60000},months:3});
  eq('🔸 jednorazowy w bieżącym miesiącu to nie „nietypowy”',anomalies(cfg,[...on,{...ex('2026-11-08',300000),id:'tv',once:true}],'2026-11'),[]);
  eq('🔸 poduszka: średnie wydatki bez jednorazowych',cushionP(cfg,on,{},{ym:'2026-11',at:'2026-11-01'}).avgE,60000);
  // OTS z 1.09 kończy się 1.12 (za 11 dni); lokata 12 mies. z 15.12.2025 – 15.12.2026 (za 25 dni)
  const hold={o:{kind:'obl',acc:'a1',bond:{type:'OTS'},lots:{l:{date:'2026-09-01',kind:'buy',qty:1,price:100}}},d:{kind:'lokata',acc:'a1',dep:{months:12,rate:5},lots:{l:{date:'2025-12-15',kind:'buy',qty:1,price:1000}}},
    x:{kind:'obl',acc:'a1',deleted:true,bond:{type:'OTS'},lots:{l:{date:'2026-09-01',kind:'buy'}}}};
  eq('Wykupy w 14 dni',maturitiesP(cfg,hold,'2026-11-20',14).map(x=>[x.id,x.end,x.days]),[['o','2026-12-01',11]]);
  eq('Wykupy w 30 dni',maturitiesP(cfg,hold,'2026-11-20',30).map(x=>x.id),['o','d']);
  const ul=[{type:'exp',amount:5000,date:'2026-03-01',ulga:'internet',who:'Mati'},{type:'exp',amount:6000,date:'2026-04-01',ulga:'internet',who:'Wercia',ulgaWho:'Mati'},
    {type:'exp',amount:7000,date:'2026-04-01',ulga:'internet',who:'Mati',ulgaWho:'Wercia'},{type:'exp',amount:9000,date:'2025-04-01',ulga:'internet',who:'Mati'},
    {type:'tr',amount:100000,date:'2026-05-01',acc:'a1',to:'k1'}];
  const ps=pitSummaryP(cfg,ul,'2026','Mati',{});
  eq('Ulgi w PIT osoby',[ps.by,ps.n,ps.ikze.map(x=>x.paid)],[{internet:{sum:11000,n:2}},2,[100000]])}

/* 💾 kopia: każde ustawienie zapisywane w households/main jest w kopii (BACKUP_KEYS) albo w zapisie ustawień (CFG_F w core.js) – nowe łatwo zapomnieć */
{ const src=fs.readdirSync(new URL('../js/',import.meta.url)).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(new URL('../js/'+f,import.meta.url),'utf8')).join('\n');
  const cfgF=(/const CFG_F=\[([^\]]*)\]/.exec(src)||[])[1].match(/'(\w+)'/g).map(x=>x.slice(1,-1));
  const used=new Set([...src.matchAll(/merge\(H,\{(\w+):/g)].map(m=>m[1]).concat([...src.matchAll(/updateDoc\(H,\{\[?['`](\w+)[.'`]/g)].map(m=>m[1])));
  eq('Kopia obejmuje każde ustawienie',[...used].filter(k=>!BACKUP_KEYS.includes(k)&&!cfgF.includes(k)).sort(),[])}
/* ⏰ automaty: powiadomienie najwyżej raz rano i raz wieczorem; kopia w pierwszą niedzielę (druga szansa w poniedziałek), podsumowanie 1.–2. dnia, rok 1.–2.01 */
{ const T='2026-12-06';
  eq('Powiadomienia – pora',[6,7,10,11,19,20,22,23].map(hour=>pushSlot({hour,today:T})),[null,'m','m',null,null,'e','e',null]);
  eq('Powiadomienia – już wysłane dziś / wczoraj',[pushSlot({hour:8,today:T,log:{m:T}}),pushSlot({hour:8,today:T,log:{m:'2026-12-05',e:T}}),pushSlot({hour:3,today:T,mode:'test',log:{m:T}})],['sent','m','test']);
  const P=(today,weekday,hour,log={},mode)=>Object.entries(mailPlan({today,weekday,hour,log,mode})).filter(([,v])=>v).map(([k])=>k);
  // 6.12.2026 to pierwsza niedziela grudnia; 7.12 poniedziałek (druga szansa); 13.12 to już druga niedziela; 1.11.2026 niedziela i 1. dnia
  eq('Maile – kopia w pierwszą niedzielę o 21',[P(T,'Sun',21),P(T,'Sun',20),P(T,'Sun',21,{backup:'2026-12'}),P('2026-12-07','Mon',21),P('2026-12-13','Sun',21),P('2026-12-14','Mon',22)],[['backup'],[],[],['backup'],[],[]]);
  eq('Maile – 1. dnia podsumowanie (i kopia, gdy to pierwsza niedziela; 🔍 kopia na koniec miesiąca, dopóki nie wyszła)',[P('2026-11-01','Sun',9),P('2026-11-01','Sun',21),P('2026-11-02','Mon',13),P('2026-11-02','Mon',14),P('2026-11-02','Mon',10,{sum:'2026-11'})],[['mbak','sum'],['mbak','backup'],['mbak','sum'],['mbak'],['mbak']]);
  eq('Maile – 1 stycznia także rok',[P('2027-01-01','Fri',9),P('2027-01-01','Fri',8),P('2027-01-02','Sat',9,{sum:'2027-01',year:'2027'}),P('2027-01-03','Sun',9)],[['mbak','year','sum'],['mbak'],['mbak'],[]]);
  /* kursy i ceny (market.mjs): wieczór od 18:00; GitHub spóźniony po północy (24–27.11.2026) = wieczór dnia poprzedniego, jeśli go nie było */
  eq('Automat kursów – kiedy pobiera',[marketDay({today:'2026-11-26',hour:18,last:'2026-11-25'}),marketDay({today:'2026-11-26',hour:19,last:'2026-11-26'}),
    marketDay({today:'2026-11-27',hour:2,last:'2026-11-20'}),marketDay({today:'2026-11-27',hour:2,last:'2026-11-26'}),marketDay({today:'2026-11-26',hour:17,last:'2026-11-25'}),
    marketDay({today:'2026-12-01',hour:1,last:'2026-11-27'}),marketDay({today:'2026-11-27',hour:10,sched:false,last:'2026-11-27'})],
    ['2026-11-26',null,'2026-11-26',null,null,'2026-11-30','2026-11-27']);
  /* 🔍 kopia na koniec miesiąca: 1. dnia od północy (spóźniony GitHub – nadal 1. albo 2.), raz w miesiącu; niedzielna kopia nie tego samego dnia */
  eq('Maile – kopia na koniec miesiąca',[P('2026-12-01','Tue',0),P('2026-12-01','Tue',9),P('2026-12-02','Wed',3),P('2026-12-01','Tue',1,{mbackup:'2026-12'}),
    P('2026-11-01','Sun',21,{mbackup:'2026-11',mbackupAt:'2026-11-01'}),P('2026-12-03','Thu',0),P('2026-12-05','Sat',3,{},'test-koniec')],
    [['mbak'],['mbak','sum'],['mbak'],[],[],[],['mbak']]);
  /* 1.08.2027 = niedziela: kopia na koniec miesiąca zastępuje niedzielną także w poniedziałek (druga szansa), ale nie później (przegląd 13.12) */
  eq('Maile – po kopii na koniec miesiąca bez drugiej kopii w poniedziałek',[P('2027-08-02','Mon',21,{mbackup:'2027-08',mbackupAt:'2027-08-01'}),
    P('2027-09-06','Mon',21,{mbackup:'2027-09',mbackupAt:'2027-09-01'})],[[],['backup']]);
  eq('Maile – tryby ręczne',[P('2026-11-20','Fri',3,{},'test-kopia'),P('2026-11-20','Fri',3,{},'test-rok'),P('2026-11-20','Fri',3,{},'test-podsumowanie')],[['backup'],['year'],['sum']])}
/* 🛟 jedna poduszka (karta w Oszczędnościach, doradca, mail): konta oszczędnościowe w zł bez IKE/IKZE + konto „Poduszka” z każdej grupy, minus cele;
   średnie wydatki z miesięcy z wydatkami (do 6 przed miesiącem) */
{ const cfg={accs:[{id:'c',grp:'cur',owner:'Mati',open:10000000},{id:'o',grp:'sav',owner:'Mati',open:3000000},{id:'k',grp:'sav',owner:'Mati',wrap:'ikze',open:1000000},
    {id:'p',grp:'inv',owner:'Wspólne',name:'Poduszka',open:500000},{id:'e',grp:'sav',owner:'Mati',cur:'EUR',open:100000}],cats:[{id:'c1',type:'exp',name:'Dom',subs:[{id:'s1',name:'Jedzenie'}]}]};
  const tx=['2026-01','2026-05','2026-06','2026-08','2026-10'].map((m,i)=>({id:'x'+i,type:'exp',amount:500000,date:m+'-05',sub:'s1',acc:'c'}));
  const goals={g:{alloc:500000},d:{alloc:999,deleted:true},w:{saved:100000,owner:'Wercia'}};
  const C=cushionP(cfg,tx,goals,{ym:'2026-11',at:'2026-11-01'});
  // pula 30 000 + 5 000 = 35 000 zł, cele 5 000 + 1 000 → 29 000 zł; wydatki: 4 miesiące z 6 (maj, czerwiec, sierpień, październik) po 5 000 zł → 5,8 mies.
  eq('Poduszka – konta, cele, średnia',[C.accs.map(a=>a.id),C.pool,C.inGoals,C.free,C.avgE,C.n,C.months,C.pod?.id],[['o','p'],3500000,600000,2900000,500000,4,5.8,'p']);
  const M=cushionP(cfg,tx,goals,{ym:'2026-11',at:'2026-11-01',owner:'Mati'});
  eq('Poduszka osoby – jej konta i jej cele',[M.pool,M.inGoals,M.free],[3000000,0,3000000])
  /* cele najpierw z rachunku maklerskiego bez IKE/IKZE (XTB) – poduszka traci tylko resztę (audyt 2, K4): oszczędności 10 000, XTB 50 000, IKE 40 000, cel 30 000 */
  const cfg2={accs:[{id:'o',grp:'sav',owner:'Mati',open:1000000},{id:'x',grp:'inv',owner:'Mati',name:'XTB',open:5000000},{id:'i',grp:'inv',owner:'Mati',wrap:'ike',open:4000000}],cats:cfg.cats};
  const X=cushionP(cfg2,tx,{a:{alloc:3000000}},{ym:'2026-11',at:'2026-11-01'}),Y=cushionP(cfg2,tx,{a:{alloc:7000000}},{ym:'2026-11',at:'2026-11-01'});
  eq('Poduszka – cel pokryty z rachunku maklerskiego nie zmniejsza poduszki; większy cel zabiera tylko resztę (IKE się nie liczy)',[X.inGoals,X.free,X.goalsAll,X.onInv,Y.inGoals,Y.free],[0,1000000,3000000,5000000,2000000,0])
  /* 💰 cel na własnym koncie (Z2, goal.acc; przegląd 13.12): cel na koncie bieżącym nie zmniejsza poduszki, cel na koncie oszczędnościowym – tak
     (oszczędności 10 000, ROR 8 000; wydatki 5 000/mies. → bez celów 2,0 mies.) */
  const cfg3={accs:[{id:'c',grp:'cur',owner:'Mati',open:800000},{id:'o',grp:'sav',owner:'Mati',open:1000000}],cats:cfg.cats};
  const R=cushionP(cfg3,tx,{a:{alloc:500000,acc:'c'}},{ym:'2026-11',at:'2026-11-01'}),O=cushionP(cfg3,tx,{a:{alloc:500000,acc:'o'}},{ym:'2026-11',at:'2026-11-01'});
  const N=cushionP(cfg3,tx,{a:{alloc:500000,acc:'nieistnieje'}},{ym:'2026-11',at:'2026-11-01'});
  eq('Poduszka – cel na koncie bieżącym jej nie zmniejsza, na oszczędnościach tak, konto usunięte = jak bez konta',
    [R.inGoals,R.free,R.months,O.inGoals,O.free,O.months,N.inGoals],[0,1000000,2,500000,500000,1,500000])}
/* 🤝 za kogoś: zakup 150 zł dla Taty i jego zwrot nie ruszają budżetu (wydatki, przychody, sklepy); niedopłata zostaje do oddania;
   „Nie odda – wlicz do budżetu” = wydatek wraca, a to, co już oddał, zmniejsza go jak zwrot w sklepie (150 − 100 = 50 zł) */
{ const cfg={accs:[{id:'a',grp:'cur',owner:'Mati',name:'Konto'}],cats:[{id:'ce',type:'exp',name:'Dom',subs:[{id:'e',name:'Elektronika'}]},{id:'ci',type:'inc',name:'Przychody',subs:[{id:'p',name:'Prezenty'}]}]};
  const E={id:'x',type:'exp',amount:15000,date:'2026-11-03',sub:'e',acc:'a',note:'Media Markt',forWho:'Tata'},R={id:'r',type:'inc',amount:10000,date:'2026-11-05',sub:'e',acc:'a',forOf:'x'};
  const A=agg(cfg,[E,R],'2026-11'),act=actuals(cfg,[E,R],'2026-11');
  eq('Za kogoś: zakup i zwrot poza budżetem (wydatki, przychody, pozycja, sklepy)',[A.exp,A.inc,act.e||0,shopsP(cfg,[E,R],'2026-11').length],[0,0,0,0]);
  eq('Za kogoś: do oddania zostało 50 zł; po pełnym zwrocie nic',[forOpenP([E,R]).map(x=>[x.who,x.left,x.ret]),forOpenP([E,{...R,amount:15000}]).length],[[['Tata',5000,10000]],0]);
  const B=agg(cfg,[{...E,forBud:true},{...R,refundOf:'x'}],'2026-11');
  eq('Za kogoś: „Nie odda – wlicz do budżetu” = 150 − oddane 100 = 50 zł wydatku, bez przychodu; nie ma już na liście',[B.exp,B.inc,forOpenP([{...E,forBud:true}]).length],[5000,0,0]);
  const DF=(today)=>({cfg:{...cfg,fixed:[],years:[],incs:[],round:[],projs:[],rems:[]},tx:[E],slips:{},hold:{},debts:{},market:{},backup:{at:new Date(today+'T12:00:00').getTime()},hraw:{}});
  const fw=today=>todayItems(DF(today),{today,checks:false}).filter(x=>x.icon=='🤝').map(x=>[x.who,x.quiet,x.go.a]);
  eq('Za kogoś: przypomnienie w Na dziś dopiero po 14 dniach, ciche, dla właściciela konta',[fw('2026-11-16'),fw('2026-11-17')],[[],[['Mati',true,'forret']]]);
  eq('Za kogoś: offBud – projekt poza budżetem, za kogoś, zwrot; zwykły wydatek i zwrot w sklepie w budżecie',[offBud({proj:'j'},new Set(['j'])),offBud(E),offBud(R),offBud({...E,forBud:true}),offBud({...R,refundOf:'x'}),offBud({type:'exp'})],[true,true,true,false,false,false])}
/* 💰 Z2 koperty na koncie: saldo 1 800 zł; pożyczka Tomalka (zostało 2 000, odłożone 1 200), pralka spłacona (odłożone 100 → wraca do wolnych),
   cel „Opony” 300 / 1 000 zł na tym koncie, cel bez konta się nie liczy → w kopertach 1 500, wolne 300; „Rozdziel wolne”: najbliższy termin pierwszy */
{ const cfg={accs:[{id:'s',grp:'sub',owner:'Mati',name:'Spłata zobowiązań',open:0}],cats:[]};
  const debts={dt:{dir:'owe',name:'Tomalek',start:200000,date:'2026-01-01',mode:'auto',saveAcc:'s',until:'2027-06-30'},dp:{dir:'owe',name:'Pralka',start:50000,date:'2026-01-01',mode:'auto',saveAcc:'s'}};
  const tx=[{id:'a',type:'tr',amount:180000,date:'2026-11-02',acc:'x',to:'s',save:{dt:120000,dp:10000}},{id:'b',type:'exp',amount:50000,date:'2026-10-01',acc:'x',debt:'dp',payoff:true}];
  const goals={go:{name:'Opony',target:100000,alloc:30000,acc:'s',deadline:'2027-03'},gx:{name:'Wakacje',target:500000,alloc:50000}};
  const S2=saveSplitP(cfg,tx,debts,'s','2026-11-20',goals);
  eq('Koperty konta: spłacona pralka wraca do wolnych, cel na koncie liczy się, cel bez konta nie',[S2.L.map(x=>[x.d.name,x.saved,x.left]),S2.G.map(x=>[x.g.name,x.alloc]),S2.sum,S2.bal,S2.free],[[['Tomalek',120000,200000]],[['Opony',30000]],150000,180000,30000]);
  eq('Rozdziel wolne: najpierw cel z terminem 2027-03, potem pożyczka do 2027-06; najwyżej brakująca kwota',[envFillP(S2).map(x=>[x.k,x.a]),envFillP({...S2,free:100000}).map(x=>[x.k,x.a])],[[['g:go',30000]],[['g:go',70000],['d:dt',30000]]]);
  eq('Rozdziel wolne: brak wolnych = nic',envFillP({...S2,free:-500}),[])}
/* 🏦 obligacje: prognoza doradcy (bondAfter) i wycena w Oszczędnościach (bondLotValue / instValue) liczą tymi samymi zasadami */
{ const lot=bondLotValue({type:'ROR',first:5.75},{date:'2026-01-10',qty:10,price:100},'2027-01-10',{nbp:4});
  eq('ROR po roku: doradca = wycena (odsetki co miesiąc)',bondAfter('ROR',12,{first:5.75},{nbp:4},{taxFree:true,amount:100000}),100000+lot.paid);
  // EDO 1 000 zł, 6% w 1. roku, wykup po roku na IKE: 60 zł odsetek − 10 × 3 zł opłaty = 30 zł (jak w instValue wyżej)
  eq('EDO wykup po roku: doradca = wycena (opłata)',bondAfter('EDO',12,{first:6,margin:2},{infl:3},{taxFree:true,amount:100000}),103000);
  eq('OTS przed końcem – bez odsetek',bondAfter('OTS',2,{first:3},{},{taxFree:true,amount:100000}),100000)}
/* 🔢 kwoty wpisane albo wklejone: „1,2,3”, „1e3”, „Infinity” to nie kwoty (0 = „Podaj kwotę”), „1.234.567” = tysiące; bez „-0,00” */
{ eq('Dziwne kwoty',[pg('1,2,3'),pg('1e3'),pg('Infinity'),pg('12,3,4'),pg('1.234.567'),pg('1,234,567'),pg('12.'),pg('.5')],[0,0,0,0,123456700,123456700,1200,50]);
  eq('Bez „-0,00”',[fmtN(-0.001),fmtN(-0.004),fmtN(-0.006),fmtN(0)],['0,00','0,00','-0,01','0,00'])}
/* 🧭 doradca: wiek emerytalny już osiągnięty – bez „odkładaj 125 000 zł/mies.”; brak odpowiedzi o spadku = ostrożnie jak „Nie wiem”; termometr bez inflacji / stopy NBP – bez złota */
{ const R=retireP({age:67,retAge:65,want:600000,zusNet:250000,until:95,cap:5000000});
  eq('Emerytura po wieku emerytalnym',[R.n,R.pmt,R.now,R.ok,R.fv,R.m],[0,0,true,false,5000000,28]);
  eq('Brak odpowiedzi o spadku = jak „Nie wiem”',planP({q42:'20'}).g.stock,planP({q42:'20',q43:'?'}).g.stock);
  eq('Termometr bez inflacji i stopy',thermoP(null,{},{today:'2026-11-20'}).gold,undefined)}
{ const P=[{who:'Mati',t:'12',ike:{left:300000,has:true},ikze:{left:0}}],a=whereP({amt:1000000,src:'surplus',goal:'plan'},P,{podGap:500000,today:'2026-12-05'});
  eq('„Gdzie wpłacić” nie zmienia danych osób',[P[0].ike.left,JSON.stringify(whereP({amt:1000000,src:'surplus',goal:'plan'},P,{podGap:500000,today:'2026-12-05'}).rows)==JSON.stringify(a.rows)],[300000,true])}
/* 🔍 suma w lupie: wydatki minus zwroty, przychody osobno, tylko złote, ten rok / ten miesiąc */
{ const cfg={accs:[{id:'a'},{id:'e',cur:'EUR'}]},T=(id,type,amount,date,x={})=>({id,type,amount,date,acc:'a',...x});
  const L=[T(1,'exp',10000,'2025-06-01'),T(2,'exp',5000,'2026-11-03'),T(3,'inc',2000,'2026-11-04',{refundOf:'2'}),T(4,'exp',3000,'2026-02-10'),
    T(5,'inc',90000,'2026-11-10'),T(6,'tr',7000,'2026-11-11'),T(7,'exp',4000,'2026-11-12',{acc:'e'})];
  const r=findSumP(cfg,L,'2026-11-29');
  // wydane 100 + 50 − 20 + 30 = 160 zł; w 2026: 50 − 20 + 30 = 60; w listopadzie 30; wpłynęło 900; 5 wpisów od 1.06.2025, 1 w euro
  eq('Lupa – suma',[r.exp,r.y,r.m,r.inc,r.n,r.from,r.fx],[16000,6000,3000,90000,5,'2025-06-01',1])}
/* ---------- 💳 kwota z linku (Siri, Apple Pay „Transakcja”) ---------- */
eq('Apple Pay „47,30 zł”',payAmt('47,30 zł'),{cur:'PLN',amount:4730});eq('Apple Pay „1\u00a0234,56\u00a0zł”',payAmt('1\u00a0234,56\u00a0zł'),{cur:'PLN',amount:123456});
eq('Apple Pay „€12,00”',payAmt('€12,00'),{cur:'EUR',amount:1200});eq('Apple Pay „12,00 CZK” i „250 Kč”',[payAmt('12,00 CZK'),payAmt('250 Kč')],[{cur:'CZK',amount:1200},{cur:'CZK',amount:25000}]);
eq('Apple Pay „US$5.99”, „£3.50”, „PLN 20”',[payAmt('US$5.99'),payAmt('£3.50'),payAmt('PLN 20')],[{cur:'USD',amount:599},{cur:'GBP',amount:350},{cur:'PLN',amount:2000}]);
eq('Siri – sama liczba',payAmt('12.5'),{cur:'PLN',amount:1250});eq('Apple Pay „8,50 SEK”',payAmt('8,50 SEK'),{cur:'SEK',amount:850});
/* ---------- 📈 podwyżki opłat stałych i wydatków rocznych ---------- */
{const cfg={accs:[{id:'a1'},{id:'e1',cur:'EUR'}],fixed:[{id:'nf',kind:'exp',name:'Netflix',amount:4300},{id:'pr',kind:'exp',name:'Prąd',amount:20000,vary:true},
    {id:'tel',kind:'exp',name:'Telefon',amount:5000},{id:'old',kind:'exp',name:'Siłownia',amount:9900,until:'2026-10-31'}],years:[{id:'oc',name:'OC',amount:90000,every:12}]};
  const T=(id,fixedId,date,amount,x={})=>({id,type:'exp',acc:'a1',fixedId,date,amount,...x});
  const tx=[T('n1','nf','2025-12-05',4300),T('n2','nf','2026-06-05',4600),T('n3','nf','2026-12-05',4900),
    T('p1','pr','2025-12-10',15000),T('p2','pr','2026-12-10',25000),
    T('t1','tel','2025-12-08',5000),T('t2','tel','2026-12-08',5050),
    T('s1','old','2025-10-01',9900),T('s2','old','2026-10-01',12900),
    {id:'o1',type:'exp',acc:'a1',yearId:'oc',date:'2025-11-20',amount:90000},{id:'o2',type:'exp',acc:'a1',yearId:'oc',date:'2026-11-20',amount:104000}];
  const r=priceUpP(cfg,tx,'2026-12-26');
  // Netflix: 43 → 49 zł względem grudnia 2025 (+6 zł, +72 zł rocznie); prąd „zmienny” – pomijany; telefon +0,50 zł (1%) – za mało; siłownia – umowa skończona;
  // OC: 900 → 1 040 zł (+140 zł raz w roku)
  eq('Podwyżki – co znaleziono',r.map(x=>[x.key,x.diff,x.year]),[['up:nf:n3',600,7200],['up:oc:o2',14000,14000]]);
  eq('Podwyżki – porównanie z rokiem temu',r[0].ref.id,'n1');
  eq('Podwyżki – „Wiem” ukrywa',priceUpP(cfg,tx,'2026-12-26',{'up:nf:n3':true}).map(x=>x.key),['up:oc:o2']);
  eq('Podwyżki – stara zapłata (> 62 dni) nie liczy się',priceUpP(cfg,tx,'2027-03-01').map(x=>x.key),['up:oc:o2']);
  const half=priceUpP({...cfg,years:[]},[T('a','nf','2026-06-01',4000),T('b','nf','2026-12-01',4300)],'2026-12-10');
  eq('Podwyżki – bez roku: pół roku temu (+3 zł = 7,5%)',half.map(x=>[x.diff,x.ref.id]),[[300,'a']]);
  eq('Podwyżki – inna waluta nie porównywana',priceUpP({...cfg,years:[]},[T('a','nf','2025-12-01',4000,{acc:'e1'}),T('b','nf','2026-12-01',4900)],'2026-12-10'),[])}
/* ---------- ⏳ okres próbny opłaty stałej ---------- */
{const cfg={accs:[{id:'a'}],fixed:[{id:'d',kind:'exp',name:'Disney+',amount:3799,day:29,acc:'a',trial:'2026-12-28'},{id:'n',kind:'exp',name:'Netflix',amount:4300,day:5,acc:'a'}]};
  eq('Okres próbny – 3 dni przed: jest, za 2',trialP(cfg,'2026-12-25').map(r=>[r.key,r.d]),[['trial:d:2026-12-28',3]]);
  eq('Okres próbny – 4 dni przed: jeszcze nie',trialP(cfg,'2026-12-24'),[]);
  eq('Okres próbny – tydzień po: jest, 8 dni po: nie',[trialP(cfg,'2027-01-04').length,trialP(cfg,'2027-01-05').length],[1,0]);
  eq('Okres próbny – „Zostaje” chowa',trialP(cfg,'2026-12-27',{'trial:d:2026-12-28':true}),[]);
  // termin płatności 29.12 po okresie próbnym – przypomnienie jutro; termin w okresie (np. 20.12) – bez zaległości
  eq('Okres próbny – zapłata po końcu okresu',dueAlerts(cfg.fixed,[],'2026-12-28').filter(x=>x.f.id=='d').map(x=>x.when),['tomorrow']);
  eq('Okres próbny – termin w okresie nie zalega',dueAlerts([{...cfg.fixed[0],day:20}],[],'2026-12-26'),[]);
  eq('Bez okresu próbnego – zaległość jak dotąd',dueAlerts([{...cfg.fixed[0],day:20,trial:''}],[],'2026-12-26').map(x=>x.when),['late'])}
/* ---------- 🛍️ do zwrotu w sklepie ---------- */
{const tx=[{id:'b',type:'exp',amount:30000,date:'2026-12-14',ret:'2026-12-28'},{id:'k',type:'exp',amount:5000,date:'2026-12-14',ret:'2026-12-28'},
    {id:'kr',type:'inc',amount:5000,refundOf:'k',date:'2026-12-20'},{id:'s',type:'exp',amount:9000,date:'2026-12-14',ret:'2026-12-28'},{id:'sr',type:'inc',amount:4000,refundOf:'s',date:'2026-12-20'},
    {id:'x',type:'exp',amount:1000,date:'2026-12-14',ret:'2026-12-28',deleted:true}];
  // buty – całe do oddania; kurtka – zwrócona w całości (nie przypominam); sweter – zwrócono 40 zł z 90 → zostaje 50 zł; usunięty – pomijany
  eq('Do zwrotu – 2 dni przed',retP(tx,'2026-12-26').map(r=>[r.t.id,r.d,r.left]),[['b',2,30000],['s',2,5000]]);
  eq('Do zwrotu – 3 dni przed: jeszcze nie',retP(tx,'2026-12-25'),[]);
  eq('Do zwrotu – 3 dni po: jest, 4 dni po: nie',[retP(tx,'2026-12-31').length,retP(tx,'2027-01-01').length],[2,0]);
  eq('Do zwrotu – „Zostaje” chowa',retP(tx,'2026-12-27',{'ret:b:2026-12-28':true}).map(r=>r.t.id),['s'])}
/* ---------- 🐾 ile kosztują Bailey i Ivo ---------- */
{const cfg={accs:[{id:'a'},{id:'e',cur:'EUR'}],projs:[],cats:[{id:'z',name:'9. ZWIERZAKI',type:'exp',subs:[{id:'k',name:'Karma'},{id:'w',name:'Weterynarz'}]},{id:'j',name:'Jedzenie',type:'exp',subs:[{id:'s',name:'Sklep'}]}]};
  const X=(id,date,sub,amount,note='',x={})=>({id,type:'exp',acc:'a',date,sub,amount,note,...x});
  const tx=[X('1','2026-01-10','k',20000),X('2','2026-06-05','w',30000,'Szczepienie – Bailey'),X('3','2026-12-03','w',15000,'Ivo kontrola'),X('4','2026-12-04','k',10000),
    X('5','2026-12-05','s',99999),X('6','2026-12-06','k',5000,'',{acc:'e'}),{id:'7',type:'inc',acc:'a',date:'2026-12-08',sub:'w',amount:5000,refundOf:'3'},X('8','2025-12-10','k',12000)];
  const r=petCostP(cfg,tx,'2026-12');
  // grudzień: 150 + 100 − 50 (zwrot) = 200 zł (euro i jedzenie poza); rok 2026: 200 + 300 + 200 = 700 zł; średnio 12 mies. (I–XII 2026, grudzień 2025 poza oknem): 700/12 = 58,33 zł
  // Bailey 300 zł, Ivo 150 − 50 = 100 zł; pozycje: weterynarz 400, karma 300
  eq('Kotki – miesiąc, rok, średnia',[r.m,r.y,r.avg,r.n],[20000,70000,5833,12]);eq('Kotki – Bailey i Ivo z notatki',[r.b,r.i],[30000,10000]);
  eq('Kotki – pozycje roku',r.subs,[{id:'w',v:40000},{id:'k',v:30000}]);
  eq('Kotki – bez kategorii zwierząt',petCostP({...cfg,cats:[cfg.cats[1]]},tx,'2026-12'),null)}
/* ---------- 📟 liczniki ---------- */
{const m={name:'Prąd',unit:'kWh',price:110,fee:2500,adv:20000,from:'2026-01-01',to:'2027-01-01',day:1,r:{'2026-01-01':1000,'2026-04-11':1300,'2026-07-20':1600}};
  const st=meterStatP(m,'2026-07-25');
  // 600 kWh w 200 dni = 3 kWh dziennie → 91,32 kWh/mies.; koszt mies. 91,32 × 1,10 + 25 = 125,45 zł
  // rok rozliczenia: 365 dni × 3 = 1095 kWh × 1,10 = 1204,50 zł + 12 × 25 = 300 → 1504,50 zł; zaliczki 12 × 200 = 2400 → zwrot 895,50 zł
  eq('Licznik – średnio na miesiąc',[Math.round(st.avgM*100)/100,st.costM],[91.32,12545]);
  eq('Licznik – prognoza rozliczenia',[Math.round(st.fc.use),st.fc.cost,st.fc.adv,st.fc.diff,st.fc.mon,st.fc.left],[1095,150450,240000,-89550,12,160]);
  eq('Licznik – jeden odczyt: bez średniej i prognozy',(s=>[s.avgM,s.fc])(meterStatP({...m,r:{'2026-01-01':1000}},'2026-02-01')),[null,null]);
  const M={a:m,b:{...m,day:20},c:{...m,day:0}};
  // 3 sierpnia: a (1. dnia) czeka – w sierpniu brak odczytu; b dopiero od 20.; c bez przypomnienia
  eq('Licznik – przypomnienie o odczycie',meterDueP(M,'2026-08-03').map(x=>x.id),['a']);
  eq('Licznik – odczyt w tym miesiącu chowa',meterDueP({a:{...m,r:{...m.r,'2026-08-02':1640}}},'2026-08-03'),[]);
  eq('Licznik – „Nie teraz” chowa do końca miesiąca',meterDueP(M,'2026-08-25',{'meter:a:2026-08':true}).map(x=>x.id),['b'])}
/* ---------- 📅 jeden wydatek roczny = jedna karta w Na dziś (przegląd 26.12) ---------- */
{const cfg={accs:[{id:'aY',name:'Subkonto – wydatki roczne',grp:'sub',owner:'Wspólne',open:90000}],cats:[],fixed:[],incs:[],projs:[],
    years:[{id:'y4',name:'Prezenty',amount:120000,month:12,day:10,every:12,sub:'x'}]};
  const D={cfg,tx:[],slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2027-12-03T12:00:00').getTime()},hraw:{yearAcc:'aY'}};
  // 3.12: do zapłaty za 7 dni 1200 zł, na subkoncie 900 zł → jedna karta 📅 z brakiem 300 zł i przyciskiem „Przelej”
  const L=todayItems(D,{today:'2027-12-03',checks:false}).filter(x=>x.text.includes('Prezenty'));
  eq('Wydatek roczny – jedna karta z brakiem',L.map(x=>[x.icon,x.label,x.go.a,x.go.amount,/zabraknie 300,00/.test(x.text)]),[['📅','Przelej','tr',30000,true]]);
  const L2=todayItems({...D,hraw:{yearAcc:'aY',checkIgnore:{'yearpay:y4:2027-12':true}}},{today:'2027-12-03',checks:false}).filter(x=>x.text.includes('Prezenty'));
  eq('Wydatek roczny – „Załatwione” chowa też brak na subkoncie',L2.map(x=>x.icon),[])}
/* ---------- 🔮 prognoza kont na 12 miesięcy ---------- */
{const cfg={accs:[{id:'a1',name:'Konto Mati',grp:'cur',owner:'Mati',open:100000},{id:'s1',name:'Oszczędności Mati',grp:'sav',owner:'Mati',open:0}],projs:[],
    incs:[{id:'p1',name:'Szpital',who:'Mati',acc:'a1',day:10}],years:[{id:'y1',name:'OC',amount:120000,month:3,every:12}],
    fixed:[{id:'f1',name:'Czynsz',amount:150000,day:5,acc:'a1',kind:'exp'},{id:'f2',name:'Na oszczędności',amount:50000,day:20,acc:'a1',to:'s1',kind:'tr',until:'2027-02-28'}]};
  const X=(id,type,date,amount,x={})=>({id,type,date,amount,acc:'a1',...x});
  const tx=[X('s9','inc','2026-09-10',500000,{slip:'p1'}),X('s10','inc','2026-10-10',520000,{slip:'p1'}),X('s11','inc','2026-11-10',540000,{slip:'p1'}),
    X('c12','exp','2026-12-05',150000,{fixedId:'f1'}),X('v9','exp','2026-09-15',90000),X('v10','exp','2026-10-15',90000),X('v11','exp','2026-11-15',90000),
    X('big','exp','2026-10-20',500000,{once:true}),X('del','exp','2026-11-20',777700,{deleted:true})];
  const F=forecastP(cfg,tx,{yearAcc:'a1'},{},'2026-12-15'),M=F.own.Mati;
  // start: 1000 + 15 600 pensje − 1500 czynsz − 2700 wydatki − 5000 (🔸) = 7400 zł; pensja 5200 (średnia 3), reszta −900/mies.
  // grudzień: +5200 − 500 przelew − 900 × 16/31 (464,52) = 11 635,48; styczeń, luty: +5200 − 1500 − 500 − 900 = +2300
  // marzec: przelew skończył się w lutym, OC −1200 → +1600; kwiecień: +2800
  eq('Prognoza – start i średnie',[M.start,M.var,M.n],[740000,-90000,3]);
  eq('Prognoza – koniec miesięcy',M.end.slice(0,5),[1163548,1393548,1623548,1783548,2063548]);
  eq('Prognoza – najciaśniej',M.low,{i:0,v:1163548});eq('Prognoza – tylko osoby z kontami',Object.keys(F.own),['Mati'])}
/* ---------- 🔎 audyt 27.12: prognoza kont, okres próbny, codzienne przypomnienia ---------- */
{const A=()=>({accs:[{id:'a',name:'ROR',grp:'cur',owner:'Mati',open:0}],cats:[],fixed:[],years:[],incs:[],projs:[]}),t0='2026-06-15';
  const X=(id,date,amount,x={})=>({id,type:'exp',date,amount,acc:'a',who:'Mati',...x}),fc=(cfg,tx,debts={},d=t0)=>forecastP({...A(),...cfg},tx,{},debts,d).own.Mati;
  const F=x=>({id:'f',name:'Opłata',kind:'exp',amount:10000,day:10,acc:'a',...x});
  // rata 100 zł jako opłata stała, zobowiązanie bez id w środku (tak trzyma je aplikacja): 1000 zł − 100 zapłacone → zostaje 9 rat
  const D={D:{name:'Raty',dir:'owe',start:100000,inst:10000,date:'2026-05-01'}};
  eq('Prognoza – rata z opłat stałych schodzi do końca długu',fc({fixed:[F({debt:'D'})]},[X('r1','2026-05-10',10000,{debt:'D',fixedId:'f'})],D).end.at(-1),-100000);
  eq('Prognoza – umowa przedłużana sama nie kończy się',fc({fixed:[F({until:'2026-08-31',renew:'y'})]},[]).end.at(-1),-120000);
  eq('Prognoza – umowa bez przedłużenia kończy się',fc({fixed:[F({until:'2026-08-31'})]},[]).end.at(-1),-30000);
  const S1=(id,d,x={})=>X(id,d,100000,{type:'inc',slip:'s',...x}),inc={incs:[{id:'s',name:'S',who:'Mati',acc:'a'}]};
  // pensja 1000 zł z potrąceniem 200 zł z paska: na koncie zostaje 800 zł miesięcznie
  {const M=fc(inc,[S1('p4','2026-04-10'),X('d4','2026-04-10',20000,{slipOf:'p4'}),S1('p5','2026-05-10'),X('d5','2026-05-10',20000,{slipOf:'p5'})]);
    eq('Prognoza – pensja bez potrąceń z paska',[M.start,M.end[0],M.end[1]],[160000,240000,320000])}
  // pensja za czerwiec (1.06) przyszła 29.05 → w czerwcu nie liczy się drugi raz, w lipcu już tak
  {const M=fc(inc,[S1('p4','2026-04-01'),S1('p5','2026-05-01'),S1('p6','2026-05-29')]);eq('Prognoza – pensja z 1. przysłana wcześniej',[M.start,M.end[0],M.end[1]],[300000,300000,400000])}
  // wpisane z datą naprzód: opłata z 28.06 (już odhaczona) i pensja z 30.06
  eq('Prognoza – opłata z datą naprzód',fc({fixed:[F({day:28})]},[X('x','2026-06-28',10000,{fixedId:'f'})]).end.slice(0,2),[-10000,-20000]);
  eq('Prognoza – pensja z datą naprzód',fc(inc,[S1('p5','2026-05-30'),S1('p6','2026-06-30')]).end.slice(0,2),[200000,300000]);
  // OC z lipca zapłacone w maju: dopiero za rok
  {const M=fc({years:[{id:'y',name:'OC',amount:50000,month:7,every:12}]},[X('o','2026-05-20',50000,{yearId:'y'})]);eq('Prognoza – wydatek roczny zapłacony wcześniej',[M.start,M.end[1],M.end[11]],[-50000,-50000,-50000])}
  const tr=F({day:20,trial:'2026-07-10'});
  eq('Nie starczy – okres próbny to nie opłata',shortP({...A(),fixed:[tr]},[],t0),[]);
  eq('Nie starczy – po okresie próbnym już tak',shortP({...A(),fixed:[F({day:20,trial:'2026-06-19'})]},[],t0).map(x=>x.date),['2026-06-20']);
  eq('Czy starczy – okres próbny to nie opłata',personBudP({...A(),fixed:[tr]},{plans:{},tx:[],hraw:{}},'2026-06',{today:t0}).find(r=>r.who=='Mati').out,0);
  // automat w dni inne niż poniedziałek (checks:false): okres próbny, zwrot i licznik – z powiadomieniem (bez quiet)
  const L=todayItems({cfg:{...A(),fixed:[F({day:20,trial:'2026-06-17'})]},tx:[X('b','2026-06-03',30000,{note:'Buty',ret:'2026-06-17'})],slips:{},hold:{},debts:{},market:{},
    backup:{at:new Date(t0+'T12:00:00').getTime()},hraw:{meterM:{m:{name:'Prąd',unit:'kWh',day:15,r:{}}}}},{today:t0,checks:false}).filter(x=>['trial','ret','meter'].includes(x.k));
  eq('Na dziś – powiadomienia w swoim dniu, nie tylko w poniedziałek',L.map(x=>[x.k,!!x.quiet]).sort(),[['meter',false],['ret',false],['trial',false]])}
/* ---------- 📊 licznik użycia w kopii ---------- */
{const now={'2026-12':{c:{Mati:{'e:dash':10,'e:tx':2}},d:{Mati:{'e:dash':'2026-12-20','e:tx':'2026-12-01'}}}};
  const old={'2026-11':{c:{Wercia:{'e:tx':4}},d:{Wercia:{'e:tx':'2026-11-05'}}},'2026-12':{c:{Mati:{'e:dash':7,'e:tx':5}},d:{Mati:{'e:dash':'2026-12-10','e:tx':'2026-12-03'}}}};
  eq('Licznik z kopii – tylko większe liczby i późniejsze dni',usageNewerP(now,old),{'2026-11':old['2026-11'],'2026-12':{c:{Mati:{'e:tx':5}},d:{Mati:{'e:tx':'2026-12-03'}}}});
  eq('Licznik z kopii – drugi raz nic nie dodaje',usageNewerP(old,old),{});eq('Stara kopia bez licznika',usageNewerP(now,undefined),{});
  eq('Kopia – licznik',backupDoc({cfg:{},tx:[],usage:old}).usage,old);
  const M=mailBackup({cfg:{},txAll:[],usage:old,market:{rates:{inflH:{'2026-11':2.9}}}});
  eq('Kopia z maila – licznik, inflacja, wersja',[M.usage,M.inflH,/^v\d+$/.test(M.app)],[old,{'2026-11':2.9},true]);
  const N=backupDoc({cfg:{},tx:[],appVer:'—'});eq('Kopia bez danych z automatu i bez wersji',['usage','inflH','app'].filter(k=>k in N),[])}
/* 👥 wspólny cel przelewów (Mati 27.12): 4000 zł razem, w dowolnej proporcji; dawne wpisy (ids) liczą się dalej */
{ const accs=[{id:'m',grp:'cur',owner:'Mati',open:1000000},{id:'w',grp:'cur',owner:'Wercia',open:1000000},{id:'s',name:'Wspólne',grp:'cur',owner:'Wspólne',open:0}];
  const g={id:'g',kind:'tr',goal:true,name:'Na wspólne',amount:400000,day:11,to:'s',acc:'m',accs:{Mati:'m',Wercia:'w'},who:'Wspólne',ids:['a','b']};
  const T=(id,acc,amount,date,fixedId='g',x={})=>({id,type:'tr',acc,to:'s',amount,date,fixedId,...x}),cfg={accs,cats:[],fixed:[g],years:[]};
  const st=tx=>{const s=goalStat(cfg,tx,g,'2027-01');return[s.by.Mati,s.by.Wercia,s.miss,s.over,s.done]},parts=tx=>goalParts(cfg,tx,g,'2027-01').map(x=>[x.acc,x.amount]);
  const M=T('1','m',250000,'2027-01-08'),W=T('2','w',100000,'2027-01-01');
  eq('Cel – 2500 + 1000, brakuje 500',st([M,W]),[250000,100000,50000,0,false]);
  eq('Cel – dopłata zamyka',st([M,W,T('3','m',50000,'2027-01-20')]),[300000,100000,0,0,true]);
  eq('Cel – nadwyżka 300 zł',st([M,W,T('3','w',80000,'2027-01-20')]),[250000,180000,0,30000,true]);
  eq('Cel – usunięta wpłata otwiera',st([M,{...W,deleted:true}]),[250000,0,150000,0,false]);
  eq('Cel – dawne wpisy, inny miesiąc i inny przelew',st([T('1','m',200000,'2027-01-08','a'),T('2','w',200000,'2026-12-31','b'),T('3','w',5000,'2027-01-02','x')]),[200000,0,200000,0,false]);
  eq('Cel – jeszcze przyjdzie po połowie',parts([]),[['m',200000],['w',200000]]);
  eq('Cel – resztę dopłaca ten, kto wpłacił mniej',parts([M,W]),[['w',50000]]);
  eq('Cel – pełny, nic nie przyjdzie',parts([T('1','m',400000,'2027-01-08')]),[]);
  eq('Cel – nieparzysta kwota co do grosza',goalParts(cfg,[],{...g,amount:100001},'2027-01').reduce((a,x)=>a+x.amount,0),100001);
  const old=[{id:'a',kind:'tr',name:'A',amount:200000,day:11,acc:'m',to:'s'},{id:'b',kind:'tr',name:'B',amount:200000,day:1,acc:'w',to:'s'}],P=goalPairsP({...cfg,fixed:old});
  eq('Cel – propozycja połączenia',P.map(p=>[p.to,p.amount,p.day,p.Mati.id,p.Wercia.id]),[['s',400000,11,'a','b']]);
  eq('Cel – bez propozycji: jedna osoba, już jest cel, odkładanie na dług',[old.slice(0,1),[g,...old],[old[0],{...old[1],saveFor:'d'}]].map(f=>goalPairsP({...cfg,fixed:f}).length),[0,0,0]);
  eq('Cel – dawne pozycje ze starej kopii nie liczą się drugi raz',dropJoined([...old,g]).map(f=>f.id),['g']);
  const D=(fixed,tx)=>({cfg:{...cfg,fixed},tx,slips:{},hold:{},debts:{},market:{},backup:{at:new Date('2027-01-10T12:00:00').getTime()},hraw:{}});
  const na=(today,tx,f=[g])=>todayItems(D(f,tx),{today,checks:false}).filter(x=>x.icon=='👥').map(x=>[x.go.a,x.k,!!x.quiet,/500,00/.test(x.text)]);
  eq('Cel w Na dziś – za wcześnie',na('2027-01-09',[M,W]),[]);eq('Cel w Na dziś – jutro termin',na('2027-01-10',[M,W]),[['goalPay','',false,true]]);
  eq('Cel w Na dziś – po terminie po cichu',na('2027-01-15',[M,W]),[['goalPay','',true,true]]);
  eq('Cel w Na dziś – koniec miesiąca pilne',na('2027-01-27',[M,W]),[['goalPay','bad',false,true]]);
  eq('Cel w Na dziś – pełny, cisza',na('2027-01-30',[M,W,T('3','m',50000,'2027-01-20')]),[]);
  eq('Cel w Na dziś – propozycja połączenia',na('2027-01-05',[],old),[['goalJoin','goal',true,false]]);
  /* te same liczby co przy dwóch osobnych przelewach */
  const fc=(f,tx)=>{const F=forecastP({...cfg,fixed:f},tx,{},{},'2027-01-05');return['Mati','Wercia','Wspólne'].map(o=>F.own[o].end.slice(0,2))};
  eq('Prognoza – cel jak dwa przelewy',fc([g],[]),fc(old,[]));eq('Prognoza – cel, kwoty',fc([g],[]),[[800000,600000],[800000,600000],[400000,800000]]);
  const cz={id:'c',kind:'exp',name:'Czynsz',amount:350000,day:20,acc:'s'},sh=(f,tx)=>shortP({...cfg,fixed:[...f,cz]},tx,'2027-01-12').map(x=>[x.acc,x.miss]);
  eq('Nie starczy – cel przyjdzie przed czynszem',[sh([g],[]),sh(old,[]),sh([],[])],[[],[],[['s',350000]]]);
  const pb=f=>personBudP({...cfg,fixed:f},{plans:{},tx:[],hraw:{}},'2027-01',{today:'2027-01-05'}).map(r=>[r.who,r.inc,r.out]);
  eq('Czy starczy – cel jak dwa przelewy',pb([g]),pb(old));
  const rt=['2026-10','2026-11','2026-12'].map((m,i)=>({id:'r'+i,type:'tr',acc:'m',to:'s',amount:200000,date:m+'-05'}));
  eq('Podpowiedź stałego przelewu – nie, gdy jest cel',[recurringP({...cfg,fixed:[]},rt,'2027-01-02').length,recurringP(cfg,rt,'2027-01-02').length],[1,0])}
console.log(bad?`\n❌ Obliczenia: ${bad} z ${n} sprawdzeń się nie zgadza.`:`✅ Obliczenia w porządku (${n} sprawdzeń).`);
process.exit(bad?1:0);
