/* 🧪 Budżet M&W – demo. Runs before the app: sample data in this browser (localStorage), the visitor's name instead of „Mati” / „Wercia”.
   Inside the data the two people stay 'Mati' and 'Wercia' (the app's keys); only what is shown on screen gets the demo names. */
(function(){
  const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},
    del:k=>{try{localStorage.removeItem(k)}catch(e){}},keys:()=>{try{return Object.keys(localStorage)}catch(e){return[]}}};
  const D=window.MW_DEMO={store:{}};let ready;D.ready=new Promise(r=>{ready=r});
  let saveT=0;D.save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>LS.set('demo_db',JSON.stringify(D.store)),300)};
  D.reset=()=>{if(!window.confirm('Zacząć od nowa? Wszystko, co wpisano w wersji demonstracyjnej, zniknie.'))return;LS.keys().filter(k=>k.startsWith('demo_')).forEach(LS.del);location.reload()};

  /* names: the visitor chooses „dodał” or „dodała” – that decides which of the app's two people they are; the partner gets a random name */
  const F=['Ola','Kasia','Zosia','Ania','Magda','Ewa','Julia','Basia','Natalia','Hania'],M=['Kuba','Tomek','Bartek','Adam','Michał','Kamil','Szymon','Piotr','Janek','Filip'];
  const gen=n=>/ek$/.test(n)?n.slice(0,-2)+'ka':/[sznc]ia$/i.test(n)?n.slice(0,-1):/ia$/i.test(n)?n.slice(0,-1)+'i':/[aeiouy]ja$/i.test(n)?n.slice(0,-2)+'i':/(la|ja|ka|ga)$/.test(n)?n.slice(0,-1)+'i':/a$/.test(n)?n.slice(0,-1)+'y':/[iy]$/.test(n)?n+'ego':n+'a';
  const people=()=>{try{return JSON.parse(LS.get('demo_people')||'null')}catch(e){return null}};
  const names=p=>p.role=='Wercia'?{Mati:p.partner,Wercia:p.me}:{Mati:p.me,Wercia:p.partner};
  let MAP=null;const setMap=p=>{const n=names(p);MAP={Mati:n.Mati,Matiego:gen(n.Mati),Wercia:n.Wercia,Werci:gen(n.Wercia),Weronika:n.Wercia}};
  const RE=/(^|[^\p{L}\d])(Matiego|Mati|Wercia|Werci|Weronika)(?=$|[^\p{L}\d])/gu,sub=s=>s.replace(RE,(m,a,w)=>a+MAP[w]);
  /* what we wrote last into a text or attribute – it is not replaced again, so a name equal to „Mati” / „Wercia” cannot loop or change twice */
  const done=new WeakMap(),put=(n,k,v,set)=>{const m=done.get(n)||{};if(m[k]===v)return;const x=sub(v);m[k]=x;done.set(n,m);if(x!==v)set(x)};
  function fix(root){if(!MAP)return;const w=document.createTreeWalker(root,window.NodeFilter.SHOW_TEXT|window.NodeFilter.SHOW_ELEMENT);let n=root;
    do{if(n.nodeType==3){if(RE.test(n.data)){RE.lastIndex=0;const p=n.parentNode;if(p&&p.nodeName!='TEXTAREA'&&p.nodeName!='SCRIPT'&&p.nodeName!='STYLE')put(n,'#',n.data,x=>{n.data=x})}RE.lastIndex=0}
      else if(n.nodeType==1)for(const a of ['placeholder','aria-label','title']){const v=n.getAttribute&&n.getAttribute(a);if(v&&RE.test(v)){RE.lastIndex=0;const el=n;put(el,a,v,x=>el.setAttribute(a,x))}RE.lastIndex=0}}
    while((n=w.nextNode()))}
  const obs=new window.MutationObserver(L=>{for(const m of L){if(m.type=='characterData')fix(m.target);else m.addedNodes.forEach(x=>{if(x.nodeType==1||x.nodeType==3)fix(x)});if(m.type=='attributes')fix(m.target)}});
  const watch=()=>{fix(document.body);obs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']})};

  /* sample data – a young couple, four months, nothing from the real app */
  const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const addMonths=(ym,k)=>{const[y,m]=ym.split('-').map(Number),d=new Date(y,m-1+k,1);return`${d.getFullYear()}-${pad(d.getMonth()+1)}`};
  const daysIn=ym=>new Date(+ym.slice(0,4),+ym.slice(5),0).getDate();
  function marketFor(today){const ym=today.slice(0,7),inflH={},v=[4.9,4.9,4.9,4.3,4.0,4.1,3.1,2.9,2.9,2.8,2.6,2.4,2.5,2.6,2.7,2.9,3.0,2.9,2.8,2.9,3.0,2.9,2.8,2.9];
    v.forEach((x,i)=>{inflH[addMonths(ym,i-v.length)]=x});const ser=t=>t+pad(+ym.slice(5))+String(+ym.slice(2,4)+({EDO:10,COI:4,ROS:6,ROD:12}[t]||0)).padStart(2,'0');
    return{date:today,ts:Date.now(),fxDate:today,fx:{EUR:4.27,USD:3.98,GBP:5.06,CHF:4.55,CZK:0.171},nbp:4,infl:2.9,inflPer:addMonths(ym,-1),inflH,src:{fx:'demo'},
      prices:{'IWDA.UK':{p:104.2,d:today,src:'demo',cur:'USD'},'VWCE.DE':{p:131.6,d:today,src:'demo',cur:'EUR'},'NVDA.US':{p:142.3,d:today,src:'demo',cur:'USD'}},gold:452.1,goldDate:today,funds:{PZU56:{p:109.75,d:today,cur:'PLN'}},
      bonds:{date:today,EDO:{type:'EDO',series:ser('EDO'),first:5.35,margin:2},COI:{type:'COI',series:ser('COI'),first:4.75,margin:1.5},ROS:{type:'ROS',series:ser('ROS'),first:5.6,margin:2},TOS:{type:'TOS',series:ser('TOS'),first:4.4}}}}
  function build(p){const n=names(p),A=n.Mati,B=n.Wercia,today=iso(new Date()),ym0=today.slice(0,7);
    let seed=20261022;const R=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296},r=(a,b)=>Math.round(a+(b-a)*R()),pick=L=>L[Math.floor(R()*L.length)];
    const HUES=[150,205,28,340,265,48,185,12,295,95,228,320,62,168,245,0];
    const CATS=[['ZAROBKI I WPŁYWY','inc','💰',[`Pensja ${A}`,`Pensja ${B}`,'Premie i dodatki','Zwroty i inne']],['JEDZENIE','exp','🛒',['Zakupy spożywcze','Restauracje','Kawa i przekąski','Jedzenie z dowozem']],
      ['DOM','exp','🏠',['Czynsz','Prąd','Internet i telefon','Środki czystości','Wyposażenie','Ubezpieczenie mieszkania']],['TRANSPORT','exp','🚗',['Paliwo','Komunikacja miejska','Serwis auta','Ubezpieczenie auta']],
      ['ZDROWIE I URODA','exp','💊',['Lekarz','Leki','Fryzjer i kosmetyki']],['UBRANIA','exp','👕',[`Ubrania ${A}`,`Ubrania ${B}`]],['ROZRYWKA','exp','🎉',['Kino i koncerty','Hobby','Wyjazdy']],
      ['SUBSKRYPCJE','exp','📱',['Spotify','Netflix','Chmura i aplikacje']],['ZWIERZAKI','exp','🐱',['Karma','Weterynarz']],['PREZENTY','exp','🎁',['Prezenty','Święta i okazje']],['INNE','exp','📦',['Opłaty bankowe','Inne wydatki']]];
    const catsM={},sid={};CATS.forEach(([name,type,icon,subs],i)=>{const subsM={};subs.forEach((s,j)=>{subsM[`c${i}s${j}`]={name:s,o:j};sid[s]=`c${i}s${j}`});catsM['c'+i]={name,type,icon,hue:HUES[i],o:i,subsM}});
    const ACC=[['aM',`Konto ${A}`,'cur','Mati',420000],['aW',`Konto ${B}`,'cur','Wercia',380000],['aJ','Konto wspólne','cur','Wspólne',150000],['aG','Gotówka','cur','Wspólne',30000],
      ['aS','Oszczędności wspólne','sav','Wspólne',1200000],['aP','Poduszka bezpieczeństwa','sav','Wspólne',1800000],['aI',`IKE ${A}`,'inv','Mati',1002400,'ike'],['aK',`PPK ${B}`,'inv','Wercia',622380,'ppk'],['aO','Obligacje i złoto','inv','Wspólne',2300000],['aY','Subkonto – wydatki roczne','sub','Wspólne',90000]];
    const accsM={};ACC.forEach(([id,name,grp,owner,open,wrap],o)=>{accsM[id]={name,grp,owner,open,o,...(wrap?{wrap}:{})}});
    /* 💰 the shared savings account has interest: 4,5%, a 6% promotion up to 10 000 zł ending in 12 days */
    {const iso=d=>d.toISOString().slice(0,10),n=new Date();accsM.aS.int={rates:{[iso(new Date(Date.UTC(n.getFullYear(),n.getMonth()-4,1)))]:4.5},promo:6,promoTo:iso(new Date(Date.now()+12*864e5)),promoMax:1000000,cap:'m',tax:'bank'}}const own=Object.fromEntries(ACC.map(a=>[a[0],a[3]]));
    const FIX=[['f1','Czynsz',185000,10,'Czynsz','aJ','exp'],['f2','Prąd',18000,15,'Prąd','aJ','exp'],['f3','Internet i telefon',8999,5,'Internet i telefon','aJ','exp'],['f4','Spotify',2999,12,'Spotify','aM','exp'],
      ['f5','Netflix',4300,20,'Netflix','aW','exp']];
    /* 💼 salaries only from payslips (as in the real app): A on the 10th, B on the last day of the month (a weekend → the Friday before).
       The figures are what js/pay.js „Podpowiedz z brutto” gives for 2026 (11 000 zł and 9 400 zł brutto, umowa o pracę; B with PPK 2% + 1,5% and a deduction) –
       the robot checks that every payslip adds up (tests/screens.mjs). */
    const INC={iM:{name:'Biuro projektowe',who:'Mati',kind:'uop',acc:'aM',sub:sid[`Pensja ${A}`],day:10,ppk:'',o:0},
      iW:{name:'Agencja reklamowa',who:'Wercia',kind:'uop',acc:'aW',sub:sid[`Pensja ${B}`],day:30,ppk:'aK',ppkOwnPct:2,ppkEmpPct:1.5,deds:[{n:'Ubezpieczenie grupowe',a:6000,sub:sid['Inne wydatki']}],o:1}};
    const SLIP={iM:{comp:[{n:'Wynagrodzenie zasadnicze',a:1100000,h:0}],zus:150810,health:85427,kup:25000,tax:80900,ppkOwn:0,ppkEmp:0,costs:0,ded:[],net:782863,base:924200},
      iW:{comp:[{n:'Wynagrodzenie zasadnicze',a:940000,h:0}],zus:128874,health:73001,kup:25000,tax:66000,ppkOwn:18800,ppkEmp:14100,costs:0,ded:[{n:'Ubezpieczenie grupowe',a:6000,sub:sid['Inne wydatki']}],net:647325,base:800200}};
    const payDay=(ym,last)=>{let d=new Date(+ym.slice(0,4),+ym.slice(5)-1,last?daysIn(ym):10);while(d.getDay()==0||d.getDay()==6)d.setDate(d.getDate()-1);return d.getDate()};
    const ppkLots={};
    const fixedM={};FIX.forEach(([id,name,amount,day,s,acc,kind],o)=>{fixedM[id]={name,amount,day,sub:sid[s],acc,kind,o}});fixedM.f8={name:'Na oszczędności',amount:100000,day:11,sub:'',acc:'aJ',to:'aS',kind:'tr',o:8};fixedM.f9={name:'Na wspólne',amount:300000,day:11,sub:'',acc:'aM',to:'aJ',kind:'tr',o:9};fixedM.f10={name:'Na wspólne',amount:300000,day:11,sub:'',acc:'aW',to:'aJ',kind:'tr',o:10};
    /* ⏳ a free trial ending in 2 days – „Na dziś” asks whether it stays (przegląd 26.12, punkt 5) */
    {const t2=iso(new Date(Date.now()+2*864e5)),d3=new Date(Date.now()+3*864e5).getDate();fixedM.f11={name:'Disney+',amount:3799,day:d3,sub:sid['Chmura i aplikacje'],acc:'aJ',kind:'exp',trial:t2,o:11}}
    /* 📅 yearly expenses (envelopes on the shared sub-account aY) and dates without an amount – months counted from today, so the demo always has something coming */
    const mOf=k=>addMonths(ym0,k),YEAR={},REM={};
    [['y1','🛡️ OC i AC samochodu',145000,mOf(2),15,'Ubezpieczenie auta'],['y2','🏠 Ubezpieczenie mieszkania',42000,mOf(5),1,'Ubezpieczenie mieszkania'],['y3','🔧 Przegląd auta',25000,mOf(8),20,'Serwis auta'],['y4','🎁 Prezenty świąteczne',120000,ym0.slice(0,4)+'-12',10,'Święta i okazje']]
      .forEach(([id,name,amount,due,day,s],o)=>{YEAR[id]={name,amount,month:+due.slice(5),day,every:12,sub:sid[s],last:addMonths(due,-12),o}});
    [['r1','💉 Szczepienie kotów',`${mOf(3)}-12`,12],['r2','🛞 Wymiana opon',`${mOf(1)}-05`,6]].forEach(([id,name,next,every],o)=>{REM[id]={name,next,every,o}});
    /* 📟 meters: electricity read on the 1st of the last 7 months (this month still to read → „Na dziś”), water every 2 months */
    const mr=(n,step,v0,base,f)=>Object.fromEntries(Array.from({length:n},(_,k)=>[addMonths(ym0,-(n-k)*step+(step>1?step-1:0))+'-0'+f,Math.round((v0+base*k+(k%3)*base*.06)*10)/10]));
    const METERS={m1:{name:'⚡ Prąd',unit:'kWh',price:110,fee:2500,adv:20000,from:addMonths(ym0,-7)+'-01',to:addMonths(ym0,5)+'-01',day:1,who:'',o:0,r:mr(7,1,24310,172,1)},
      m2:{name:'💧 Woda',unit:'m³',price:1400,fee:0,adv:6000,from:addMonths(ym0,-6)+'-05',to:addMonths(ym0,6)+'-05',day:28,who:'',o:1,r:mr(4,2,412.3,8.6,5)}};
    const st={'households/main':{v:2,accsM,catsM,fixedM,roundM:{},incM:INC,yearM:YEAR,yearAcc:'aY',projM:{},remM:REM,meterM:METERS,savTarget:150000,demo:true,birth:{Mati:'1994-05-12',Wercia:'1996-07-01'},
      assetM:{as1:{name:'Nasze mieszkanie',cls:'r_home',value:72000000,valAt:addMonths(ym0,-5)+'-10',owner:'Wspólne',mp:50,every:24,o:0,deleted:false,real:{use:'my',rent:0,debt:'',buy:52000000,buyY:2021,m2:54}},
        as2:{name:'Kawalerka na wynajem',cls:'r_rent',value:38500000,valAt:addMonths(ym0,-8)+'-01',owner:'Wspólne',mp:60,every:24,o:1,deleted:false,real:{use:'rent',rent:220000,debt:'',buy:0,buyY:0,m2:27}},
        as3:{name:'Kolekcja LEGO',cls:'x_coll',value:450000,valAt:addMonths(ym0,-26)+'-10',owner:'Mati',mp:50,every:12,o:2,deleted:false}},
      advM:{Mati:{at:Date.now(),ank:{q2:['uop'],q3:'32',q4:'none',q5:'yes',q6:'perm',q7:'some',q8:'half',q11:'ok',q12:'ok',q13:100000,q14:'m',q15:500000,q18:'ok',q19:'no',q21:['life'],q22:'mid',q23:['ret','trip'],q24:60,q24b:600000,q25:'?',q26:'95',
        q27:[{g:'trip',a:1200000,y:+ym0.slice(0,4)+1,f:false}],q36:'xtb',q37:'none',q40:'maybe',q42:'gt20',q43:'none',q44:'0.25',q45:'5',q46:'no',q47:'basic',q48:'mid',q49:'2-4',q50:'1hm',q51:'m',q52:['infl'],q53:'some',q54:'10',q54b:'etc',q55:'world',q56:['none'],q57:'maybe',q57a:5,q58:'0',
        q60:'Spokojnie. Spadki się zdarzają, plan jest na 20 lat. Nie sprzedaję.',q61:'r25',q62:'year'},plan:{g:{stock:50,gold:10,cash:0,bond:40},split:{s_world:100},real:40,pod:6,save:100000,sand:5,at:Date.now()}}},
      advW:{at:Date.now(),ank:{q9:'maybe',q9y:+ym0.slice(0,4)+2,q10:'no',q17:'6',q20:'no',q28:'no',q29:'yes',q30:40,q34:'maybe',q34a:'rather',q34c:'cash',q63:'part',q64:'cautious',rentPrice:45000000,rentRent:260000,q35:60000}},
      advSand:{sw1:{name:'Nvidia',ticker:'NVDA.US',amt:200000,kind:'single',region:'usa',why:'Wierzę w rozwój sztucznej inteligencji – mały zakład.',sell:'Gdy spadnie o 40% od zakupu albo przestanie rosnąć sprzedaż.',target:150,who:'Mati',at:Date.now(),deleted:false}},
      /* random shop / restaurant notes must not look like a fixed payment by chance (only „Bilet miesięczny” and „Chmura 200 GB” are meant to) */
      checkIgnore:Object.fromEntries(['Biedronka','Lidl','Żabka','Auchan','Warzywniak','Pizzeria','Sushi','Bistro','Pierogarnia','Kawiarnia','Pyszne','Glovo','Orlen','BP','Shell','Sklep zoologiczny','Drogeria','Kino','Sklep z modelami','Fryzjer','Apteka','Prezent urodzinowy','Sklep odzieżowy','Wizyta prywatna','Opłata za kartę'].map(n=>['rec:'+n.toLowerCase(),true]))}};
    const PLAN={'Zakupy spożywcze':140000,'Restauracje':40000,'Kawa i przekąski':15000,'Jedzenie z dowozem':12000,'Czynsz':185000,'Prąd':20000,'Internet i telefon':9000,'Środki czystości':8000,'Paliwo':50000,
      'Komunikacja miejska':11000,'Lekarz':10000,'Leki':6000,'Fryzjer i kosmetyki':10000,[`Ubrania ${A}`]:20000,[`Ubrania ${B}`]:25000,'Kino i koncerty':10000,'Hobby':10000,'Spotify':3000,'Netflix':4300,
      'Chmura i aplikacje':1200,'Karma':25000,'Prezenty':15000,[`Pensja ${A}`]:780000,[`Pensja ${B}`]:650000};
    let k=0;for(let mi=-3;mi<=0;mi++){const ym=addMonths(ym0,mi),last=mi==0?+today.slice(8):daysIn(ym),tx={};
      const add=(day,o)=>{if(day>last)return;const date=`${ym}-${pad(day)}`,who=o.who||(own[o.acc]=='Wercia'?'Wercia':own[o.acc]=='Mati'?'Mati':pick(['Mati','Wercia']));
        tx['d'+(++k)]={type:'exp',to:'',note:'',...o,date,who,by:who,deleted:false,ts:new Date(date+'T12:00:00').getTime()+k}};
      FIX.forEach(([id,name,amount,day,s,acc,kind])=>add(day,{type:kind,amount:kind=='inc'?amount+r(-15000,25000):amount,sub:sid[s],acc,fixedId:id,note:name}));
      add(11,{type:'tr',amount:100000,sub:'',acc:'aJ',to:'aS',fixedId:'f8',note:'Na oszczędności'});
      /* 🛍️ shoes bought online – they can still be returned for 2 more days (przegląd 26.12, punkt 4) */
      if(mi==0){const dd=Math.max(1,last-12);add(dd,{amount:31999,sub:sid[`Ubrania ${B}`],acc:'aW',note:'Buty – Zalando',ret:iso(new Date(Date.now()+2*864e5))})}
      const slips={};for(const[id,src]of Object.entries(INC)){const day=payDay(ym,id=='iW'),sl=SLIP[id];if(day>last)continue;const date=`${ym}-${pad(day)}`,iid='d'+(k+1),ded=sl.ded.reduce((a,x)=>a+x.a,0);
        add(day,{type:'inc',amount:sl.net+ded,sub:src.sub,acc:src.acc,note:'💼 '+src.name,slip:id,who:src.who});
        for(const x of sl.ded)add(day,{type:'exp',amount:x.a,sub:x.sub,acc:src.acc,note:`potrącenie z pensji – ${src.name}: ${x.n}`,slipOf:iid,who:src.who});
        if(sl.ppkOwn)add(day,{type:'inc',amount:sl.ppkOwn,sub:'',acc:src.ppk,note:'PPK – moja wpłata',ppk:'own',ppkOf:iid,who:src.who});
        if(sl.ppkEmp){add(day,{type:'inc',amount:sl.ppkEmp,sub:'',acc:src.ppk,note:'PPK – wpłata pracodawcy',ppk:'emp',ppkOf:iid,who:src.who});ppkLots['l'+ym.replace('-','')]={date,kind:'buy',qty:Math.round((sl.ppkOwn+sl.ppkEmp)/101.2)/100,price:101.2,fx:1,fee:0}}
        slips[id]={...sl,date,young:null,booked:iid,name:src.name,kind:src.kind,who:src.who,est:false,estNet:false,ts:new Date(date+'T12:00:00').getTime()}}
      if(Object.keys(slips).length)st['households/main/slips/'+ym]={s:slips};
      if(mi==-1)add(18,{type:'inc',amount:45000,sub:sid['Zwroty i inne'],acc:'aW',note:'Sprzedaż na Vinted'});
      add(11,{type:'tr',amount:300000,sub:'',acc:'aM',to:'aJ',fixedId:'f9',note:'Na wspólne'});add(11,{type:'tr',amount:300000,sub:'',acc:'aW',to:'aJ',fixedId:'f10',note:'Na wspólne'});
      for(let i=0;i<9;i++)add(r(1,28),{amount:r(4000,26000),sub:sid['Zakupy spożywcze'],acc:'aJ',note:pick(['Biedronka','Lidl','Żabka','Auchan','Warzywniak'])});
      for(let i=0;i<3;i++)add(r(1,28),{amount:r(6000,22000),sub:sid['Restauracje'],acc:pick(['aM','aW']),note:pick(['Pizzeria','Sushi','Bistro','Pierogarnia'])});
      for(let i=0;i<6;i++)add(r(1,28),{amount:r(1200,2800),sub:sid['Kawa i przekąski'],acc:pick(['aM','aW']),note:'Kawiarnia'});
      for(let i=0;i<2;i++)add(r(1,28),{amount:r(5000,9000),sub:sid['Jedzenie z dowozem'],acc:pick(['aM','aW']),note:pick(['Pyszne','Glovo'])});
      for(let i=0;i<2;i++)add(r(1,28),{amount:r(18000,30000),sub:sid['Paliwo'],acc:'aM',note:pick(['Orlen','BP','Shell'])});
      add(2,{amount:11000,sub:sid['Komunikacja miejska'],acc:'aW',note:'Bilet miesięczny'});add(3,{amount:1199,sub:sid['Chmura i aplikacje'],acc:'aM',note:'Chmura 200 GB'});
      for(let i=0;i<2;i++)add(r(1,28),{amount:r(9000,16000),sub:sid['Karma'],acc:'aJ',note:'Sklep zoologiczny'});
      add(r(5,25),{amount:r(3000,8000),sub:sid['Środki czystości'],acc:'aJ',note:'Drogeria'});
      /* 🤝 za kogoś: zakup dla taty w poprzednim miesiącu – poza budżetem, czeka w 🔺 Nam winni (i w Na dziś po 14 dniach) */
      if(mi==-1)add(12,{amount:14900,sub:sid['Hobby'],acc:'aM',note:'Taśmy dla taty',forWho:'Tata'});
      const extra=[['Kino i koncerty',6000,9000,'Kino'],['Hobby',5000,15000,'Sklep z modelami'],['Fryzjer i kosmetyki',7000,12000,'Fryzjer'],['Leki',2500,6000,'Apteka'],['Prezenty',8000,20000,'Prezent urodzinowy'],
        [`Ubrania ${A}`,12000,30000,'Sklep odzieżowy'],[`Ubrania ${B}`,12000,35000,'Sklep odzieżowy'],['Lekarz',15000,25000,'Wizyta prywatna'],['Opłaty bankowe',500,1500,'Opłata za kartę']];
      for(let i=0;i<4;i++){const[s,a,b,note]=pick(extra);add(r(1,28),{amount:r(a,b),sub:sid[s],acc:s.includes(B)?'aW':s.includes(A)?'aM':pick(['aM','aW','aJ']),note})}
      if(mi==-2)add(14,{amount:180000,sub:sid['Wyjazdy'],acc:'aJ',note:'Weekend w górach'});
      /* 🔸 jednorazowe (Y2): a big purchase that will not repeat – in the month, not in the averages */
      if(mi==-2)add(20,{amount:89900,sub:sid['Wyposażenie'],acc:'aM',note:'Odkurzacz',once:true});
      st['households/main/months/'+ym]={tx};const pl={};for(const[s,v]of Object.entries(PLAN))pl[sid[s]]=v;st['households/main/plans/'+ym]=pl}
    const m3=addMonths(ym0,-3)+'-05',m14=addMonths(ym0,-14)+'-10';
    st['households/main/hold/h1']={acc:'aI',kind:'etf',name:'MSCI World',ticker:'IWDA.UK',cur:'USD',price:95,fxNow:3.95,priceDate:m3,lots:{l1:{date:m3,kind:'buy',qty:12,price:95,fx:3.95,fee:0}},deleted:false};
    st['households/main/hold/h2']={acc:'aK',kind:'tfi',name:'PPK inPZU 2040',fund:{id:'PZU56',path:'fundusze-ppk/PZU56/ppk-inpzu-2040',name:'PPK inPZU 2040'},cur:'PLN',price:101.2,priceDate:m3,lots:{l1:{date:m3,kind:'buy',qty:61.5,price:101.2,fx:1,fee:0},...ppkLots},deleted:false};
    st['households/main/hold/h3']={acc:'aO',kind:'obl',name:'EDO 10-letnie',cur:'PLN',bond:{type:'EDO',first:5.6,margin:2},lots:{l1:{date:m14,kind:'buy',qty:100,price:100}},deleted:false};
    st['households/main/hold/h4']={acc:'aI',kind:'etf',name:'Vanguard FTSE All-World (Acc)',ticker:'VWCE.DE',cur:'EUR',price:128,fxNow:4.25,priceDate:m3,lots:{l1:{date:m3,kind:'buy',qty:6,price:128,fx:4.25,fee:0}},deleted:false};
    st['households/main/hold/h5']={acc:'aI',kind:'etf',name:'iShares Core S&P 500 (Acc)',ticker:'CSPX.UK',cur:'USD',price:610,fxNow:3.7,priceDate:m3,lots:{l1:{date:m3,kind:'buy',qty:1,price:610,fx:3.7,fee:0}},deleted:false};
    st['households/main/hold/h6']={acc:'aO',kind:'zloto',name:'Złota moneta 1 oz (31,1 g)',cur:'PLN',price:430,priceDate:m3,lots:{l1:{date:m3,kind:'buy',qty:31.1,price:418,fx:1,fee:0}},deleted:false};
    st['households/main/goals/g1']={name:'Wakacje',target:800000,alloc:250000,deadline:addMonths(ym0,8)+'-01',owner:'Wspólne'};
    /* 💰 cel zbierany na konkretnym koncie – okienko konta „Oszczędności wspólne” pokazuje go jako kopertę */
    st['households/main/goals/g2']={name:'Ubezpieczenie auta',target:180000,alloc:60000,deadline:addMonths(ym0,3),owner:'Wspólne',acc:'aS'};
    st['households/main/market/rates']=marketFor(today);
    {const d={},fx={},t0=Date.parse(today+'T12:00:00Z');for(let i=500;i>=0;i--){const dt=new Date(t0-i*864e5).toISOString().slice(0,10),k=500-i;d[dt]=Math.round((100+k*0.07-Math.max(0,k-430)*0.25+Math.sin(k/9)*1.5)*100)/100;if(i<60)fx[dt]={USD:Math.round((3.9+Math.sin(i/7)*0.08)*10000)/10000,EUR:4.27}}
      st['households/main/market/thermo']={sym:'VWCE.DE',at:today,back:today,d,fx}}
    st['households/main/market/funds']={checked:ym0,date:today,list:{PZU56:'ppk-inpzu-2040',PCS81:'pko-emerytura-2060',PIO78:'pekao-ppk-2060',KAH29:'esaliens-2050',ALL87:'allianz-plan-emerytalny-2050'}};
    st['households/main/meta/backup']={at:Date.now()};
    return st}

  function start(p){setMap(p);let st=null;try{st=JSON.parse(LS.get('demo_db')||'null')}catch(e){}
    if(!st||!st['households/main'])st=build(p);
    const today=iso(new Date());st['households/main/market/rates']={...(st['households/main/market/rates']||{}),...marketFor(today)};st['households/main/meta/backup']={at:Date.now()};
    D.store=st;LS.set('demo_db',JSON.stringify(st));LS.set('demo_mw_who',p.role);if(!LS.get('demo_mw_news'))LS.set('demo_mw_news','9999');
    if(document.body)watch();else document.addEventListener('DOMContentLoaded',watch);
    ready();liveFx();const t=window.setInterval(()=>{if(window.setWho&&window.S?.cfg){window.clearInterval(t);if(window.S.who!=p.role)window.setWho(p.role)}},100)}

  /* real exchange rates from the public NBP table (only public data; prices of shares and funds stay sample ones) */
  function liveFx(){if(!window.fetch)return;const ctl=new window.AbortController(),to=setTimeout(()=>ctl.abort(),6000);
    fetch('https://api.nbp.pl/api/exchangerates/tables/A?format=json',{signal:ctl.signal}).then(r=>r.ok?r.json():null).then(j=>{clearTimeout(to);const t=Array.isArray(j)?j[0]:null,fx={};
      for(const x of t?.rates||[])if(x.code&&x.mid>0)fx[x.code]=x.mid;if(!Object.keys(fx).length)return;
      const r=D.store['households/main/market/rates']||{};D.store['households/main/market/rates']={...r,fx,fxDate:t.effectiveDate||r.fxDate,src:{...(r.src||{}),fx:'NBP'}};D.touch?.()}).catch(()=>{})}
  /* the partner's name can be changed later (⚙️ → Wersja demonstracyjna); names inside the sample data change with it */
  D.rename=()=>{const p=people();if(!p)return;const v=(window.prompt('Imię drugiej osoby:',p.partner)||'').trim().slice(0,20);if(!v||v==p.partner)return;
    const re=new RegExp('(^|[^\\p{L}])'+p.partner.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^\\p{L}])','gu');
    D.store=JSON.parse(JSON.stringify(D.store).replace(re,(m,a)=>a+v));p.partner=v;LS.set('demo_people',JSON.stringify(p));LS.set('demo_db',JSON.stringify(D.store));location.reload()};

  function ask(){const roleF=Math.random()<.5;let role=null;
    const box=document.createElement('div');box.className='ov demo-ov';
    box.innerHTML=`<div class="dlg demo-hi"><img src="../icon-192.png?v=5" alt="" width="72" height="72" style="align-self:center;border-radius:18px"><h2 style="text-align:center">Budżet M&amp;W – wersja demonstracyjna</h2>
      <p class="dtext">Zobacz, jak działa nasz domowy budżet. Dane są przykładowe i zostają tylko w tej przeglądarce – możesz wszystko klikać i zmieniać.</p>
      <label class="fld"><span>Jak masz na imię?</span><input id="dmName" maxlength="20" autocomplete="given-name" placeholder="np. Ania"></label>
      <div class="fld"><span>Jak pisać o Twoich wpisach?</span><div class="seg"><button type="button" data-r="Mati" aria-pressed="false">„dodał”</button><button type="button" data-r="Wercia" aria-pressed="false">„dodała”</button></div></div>
      <label class="fld"><span>Imię drugiej osoby w budżecie (możesz zmienić)</span><input id="dmPart" maxlength="20"></label>
      <button class="btn primary" id="dmGo">Zaczynamy 🐾</button></div>`;
    document.body.appendChild(box);const nm=box.querySelector('#dmName'),pt=box.querySelector('#dmPart');
    const setR=r=>{role=r;box.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.r==r)));if(!pt.dataset.t)pt.value=r=='Wercia'?M[Math.floor(Math.random()*M.length)]:F[Math.floor(Math.random()*F.length)]};
    pt.value=(roleF?M:F)[Math.floor(Math.random()*10)];pt.oninput=()=>{pt.dataset.t='1'};
    box.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>setR(b.dataset.r));
    box.querySelector('#dmGo').onclick=()=>{const me=nm.value.trim().slice(0,20),partner=pt.value.trim().slice(0,20);
      if(!me){nm.focus();nm.placeholder='Wpisz swoje imię 🙂';return}if(!role){box.querySelector('.seg').animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:240});return}
      const p={me,role,partner:partner||(role=='Wercia'?'Kuba':'Ola')};LS.set('demo_people',JSON.stringify(p));box.remove();start(p)};
    setTimeout(()=>nm.focus(),100)}

  const p=people();if(p)start(p);else if(document.body)ask();else document.addEventListener('DOMContentLoaded',ask);
})();
