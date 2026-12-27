/* 🤖 Robot: czy kopia zapasowa naprawdę się wczytuje. Otwiera czystą wersję demo (bez przykładowych danych), wczytuje kopię
   przez ⚙️ → „Wczytaj kopię” i porównuje z plikiem: wpisy (id i kwoty), konta, pozycje, plany, paski, zobowiązania, instrumenty, cele, salda wszystkich kont i ustawienia zapisane obok (ukryte podpowiedzi, kaskada, subkonto kopert, inflacja, limity, urodziny, zamknięcia, daty sald).
   Wypisuje tylko liczby (dziennik GitHuba jest publiczny).
   node tests/restore.mjs plik.json[.gz]   – sprawdza ten plik (automat po comiesięcznej kopii, .github/workflows/mail.yml)
   node tests/restore.mjs --demo           – robi kopię z przykładowych danych demo i ją sprawdza (robot przy każdej zmianie) */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import {fileURLToPath} from 'node:url';
const pw=await import('playwright').catch(()=>import('/opt/node-tools/node_modules/playwright/index.mjs'));
const {chromium}=pw.default||pw;
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),OUT=path.join(ROOT,'tests','out');fs.mkdirSync(OUT,{recursive:true});
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(0,r));const BASE=`http://localhost:${srv.address().port}`;
const exe=['/opt/pw-browsers/chromium'].find(p=>fs.existsSync(p));const browser=await chromium.launch(exe?{executablePath:exe}:{});
let jsErr=0;
const page=async(clean)=>{const ctx=await browser.newContext({viewport:{width:390,height:800},locale:'pl-PL',acceptDownloads:true});const p=await ctx.newPage();
  p.on('pageerror',()=>jsErr++);
  await p.addInitScript(c=>{if(sessionStorage.getItem('robot'))return;sessionStorage.setItem('robot','1');localStorage.clear();
    localStorage.setItem('demo_people',JSON.stringify({me:'Mati',role:'Mati',partner:'Wercia'}));const t=new Date().toISOString().slice(0,10);
    for(const[k,v] of [['mw_tour','1'],['mw_news','999'],['mw_today',t],['mw_eve',t],['mw_kotki','off']])localStorage.setItem('demo_'+k,v);
    if(c)localStorage.setItem('demo_db',JSON.stringify({'households/main':{v:2}}))},clean);
  await p.goto(BASE+'/demo/');await p.waitForFunction(()=>window.S&&window.S.cfg,null,{timeout:20000});await p.waitForTimeout(500);return{ctx,p}};

let file=process.argv[2];
if(!file||file=='--demo'){const{ctx,p}=await page(false);
  /* settings kept beside the maps (hidden hints, cascade, yearly subaccount, inflation, limits, birthdays, month closing, bank checks) – made up here, so the test sees them come back */
  const b=await p.evaluate(async()=>{const{backupDoc}=await import('/js/logic.js');const a=S.cfg.accs.find(a=>a.grp=='sav')||S.cfg.accs[0];
    S.hraw={...S.hraw,checkIgnore:{'rec:Netflix':true,'pit:2026:Mati':true},cascade:{Mati:{buf:30000,to:a.id}},yearAcc:a.id,macro:{infl:4.2,inflAt:'2026-10-01'},limits:{2026:{ike:2804000,ikze:1121600,ikzeB:1682400}},limitsSeen:{2026:'x'},
      birth:{Mati:'1995-05-12',Wercia:'1996-07-01'},closeM:{'2026-09':{steps:{plan:{by:'Mati',at:1}}}},reconM:{[a.id]:'2026-10-01'},payM:{'2026-11':{x1:'Mati',x2:60}},assetCls:{uz:{name:'Zegarki',icon:'⌚',grp:'alt',risk:'high',hue:200,o:0}},assetM:{as1:{name:'Działka',cls:'r_land',value:5000000,valAt:'2026-01-10',owner:'Wspólne',mp:60,every:24,o:0,deleted:false}},advM:{Mati:{ank:{q42:'gt20',q44:'0.25'},plan:{g:{stock:50,gold:10,cash:0,bond:40},at:1}}},advW:{ank:{q17:'6'},showW:true},advLog:{av1:{at:1,who:'Mati',amt:500000,rows:[],buys:[],deleted:false}},advSand:{sw1:{name:'Nvidia',ticker:'NVDA.US',amt:200000,kind:'single',region:'usa',why:'test',sell:'',target:100,at:1,deleted:false}}};
    return backupDoc(S,new Date(),{usage:{'2026-10':{c:{Mati:{'e:dash':5},Wercia:{'k:Mati ↔ Wercia':2}},d:{Mati:{'e:dash':'2026-10-03'},Wercia:{'k:Mati ↔ Wercia':'2026-10-04'}}}}})});
  file=path.join(OUT,'demo-kopia.json');fs.writeFileSync(file,JSON.stringify(b));await ctx.close()}
let raw=fs.readFileSync(file);if(raw[0]==0x1f&&raw[1]==0x8b)raw=zlib.gunzipSync(raw);const B=JSON.parse(raw.toString('utf8'));

const{ctx,p}=await page(true);
await p.setInputFiles('#fileIn',file);
await p.waitForFunction(()=>!document.getElementById('dlg').hidden&&/Wczytać kopię/.test(document.getElementById('dlg').innerText),null,{timeout:20000});
await p.click('#dlg button:has-text("Wczytaj")');
const want=B.tx.filter(t=>/^\d{4}-\d\d-\d\d$/.test(t.date||'')).length;
await p.waitForFunction(n=>S.tx.length>=n,want,{timeout:120000}).catch(()=>{});await p.waitForTimeout(1500);
const R=await p.evaluate(async B=>{const{balance,liveOf,BACKUP_KEYS}=await import('/js/logic.js');const isD=d=>/^\d{4}-\d\d-\d\d$/.test(d||'');
  /* deep: every field of every entry and of every setting item (keys sorted; empty values and the order number `o` do not count) */
  const J=x=>JSON.stringify(x,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([k,x])=>k!='o'&&x!==undefined&&x!==null&&x!=='').sort(([a],[b])=>a<b?-1:1)):v);
  const bt=B.tx.filter(t=>isD(t.date)),byId=new Map(S.tx.map(t=>[t.id,t]));let miss=0,diff=0;
  for(const t of bt){const x=byId.get(t.id);if(!x)miss++;else if(J(x)!==J(t))diff++}
  const deep={};const cmp=(k,a,b)=>{const ia=new Map((a||[]).map(x=>[x.id,x]));let d=0;for(const x of b||[])if(!ia.has(x.id)||J(ia.get(x.id))!==J(x))d++;if(d||(a||[]).length!==(b||[]).length)deep[k]=d||'liczba'};
  for(const k of ['accs','cats','fixed','round','incs','years','projs','rems'])cmp('cfg.'+k,B.cfg[k],S.cfg[k]);
  const map=(k,a,b)=>{let d=0;for(const[id,v]of Object.entries(a||{}))if(J(v)!==J((b||{})[id]))d++;if(d)deep[k]=d};
  map('plans',B.plans,S.plans);map('slips',B.slips,S.slips);map('debts',B.debts,S.debts);map('hold',B.hold,S.hold);
  map('goals',Object.fromEntries(Object.entries(B.goals||{}).filter(([,g])=>!g.deleted)),S.goals);
  /* 📊 the counter (old files without it – nothing to compare): nothing lower than in the file */
  if(B.usage){const{usageAll}=await import('/js/usage.js'),{usageNewerP}=await import('/js/logic.js');
    const d=Object.keys(usageNewerP(await usageAll(),B.usage)).length;if(d)deep.usage=d}
  const n=o=>Object.keys(o||{}).length,live=o=>Object.values(o||{}).filter(x=>!x.deleted).length,subs=c=>c.cats.reduce((a,k)=>a+k.subs.length,0);
  const bTx=liveOf(bt.map(t=>({...t}))),sTx=liveOf(S.tx);let bal=0;for(const a of B.cfg.accs)if(balance(B.cfg,bTx,a.id,'9999-99-99')!==balance(S.cfg,sTx,a.id,'9999-99-99'))bal++;
  return{tx:bt.length,txApp:S.tx.length,miss,diff,acc:[B.cfg.accs.length,S.cfg.accs.length],subs:[subs(B.cfg),subs(S.cfg)],fixed:[(B.cfg.fixed||[]).length,(S.cfg.fixed||[]).length],
    plans:[n(B.plans),n(S.plans)],slips:[n(B.slips),n(S.slips)],debts:[live(B.debts),live(S.debts)],hold:[live(B.hold),live(S.hold)],goals:[live(B.goals),n(S.goals)],bal,deep,accN:B.cfg.accs.length,
    /* settings beside the maps: every one in the file must come back (old files without them – nothing to compare) */
    set:[...BACKUP_KEYS.filter(k=>{const v=B[k];if(!v||(typeof v=='object'&&!Object.keys(v).length))return false;
      const x=S.hraw?.[k];return typeof v=='object'?Object.keys(v).some(i=>JSON.stringify(v[i])!==JSON.stringify(x?.[i])):v!==x}),...((B.savTarget||0)!==(S.savTarget||0)?['savTarget']:[])],
    setN:BACKUP_KEYS.filter(k=>B[k]&&(typeof B[k]!='object'||Object.keys(B[k]).length)).length}},B);
await ctx.close();await browser.close();srv.close();

const pairs=['acc','subs','fixed','plans','slips','debts','hold','goals'].filter(k=>R[k][0]!==R[k][1]);
const dp=Object.entries(R.deep).map(([k,v])=>`${k} (${v})`);
const ok=!R.miss&&!R.diff&&R.txApp===R.tx&&!pairs.length&&!dp.length&&!R.bal&&!R.set.length&&!jsErr;
console.log(`${ok?'✅':'❌'} Kopia: wpisy ${R.txApp} z ${R.tx}${R.miss?`, brakuje ${R.miss}`:''}${R.diff?`, różni się ${R.diff}`:''} · salda ${R.accN-R.bal} z ${R.accN} kont zgodne · konta ${R.acc[1]}/${R.acc[0]} · pozycje ${R.subs[1]}/${R.subs[0]} · plany ${R.plans[1]}/${R.plans[0]} · paski ${R.slips[1]}/${R.slips[0]} · zobowiązania ${R.debts[1]}/${R.debts[0]} · instrumenty ${R.hold[1]}/${R.hold[0]} · cele ${R.goals[1]}/${R.goals[0]} · ustawienia ${R.setN-R.set.length}/${R.setN}${jsErr?` · błędy JavaScript: ${jsErr}`:''}`);
if(pairs.length||R.set.length||dp.length)console.log('❌ Nie zgadza się: '+[...pairs,...R.set,...dp].join(', '));
process.exit(ok?0:1);
