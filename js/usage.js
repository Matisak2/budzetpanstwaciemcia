/* Budżet M&W – 📊 „Czego używamy”: a quiet counter of opened screens, used features and cards seen on the screen (≥ 2 s), per person.
   Only to Your own Firebase: households/main/usage/{YYYY-MM} → {c:{osoba:{klucz:liczba}}, d:{osoba:{klucz:'YYYY-MM-DD'}}} (increment, written in batches
   every ~2 minutes and when the app goes to the background). In the backup copy since 27.12 (usageAll / usageBack). In the demo it stays in the guest's browser.
   Keys: e: = a screen, f: = a feature, k: = a card (its title). The view: ⚙️ → 📖 Pomoc → „📊 Czego używamy”. */
import {doc,collection,getDocs,increment} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {$,esc,td,dmy,addMonths,ls} from './util.js';
import {usageNewerP} from './logic.js';
import {S,H,merge} from './core.js';

/* everything the counter knows – so that what nobody opens shows up as „nieużywane” too */
const USAGE_CAT=[
  ['Ekrany',[['e:dash','📊 Budżet'],['e:tx','🧾 Rejestr'],['e:fix','📌 Stałe → Opłaty'],['e:pay','💼 Pensje'],['e:payy','💼 Pensje – widok roku (PIT)'],['e:year','📅 Roczne i terminy'],
    ['e:sav','🐷 Oszczędności – Razem'],['e:savp','🐷 Oszczędności – osoba / Wspólne'],['e:acc','👛 Konta – salda'],['e:owe','🔻 My winni'],['e:lent','🔺 Nam winni'],['e:recon','⚖️ Wyrównaj wszystkie salda'],
    ['e:inst','📈 Instrumenty konta'],['e:ank','🧭 Ankieta doradcy'],['e:plan','🧭 Plan na jednej kartce'],['e:where','💸 Gdzie wpłacić'],['e:goals','🎯 Cele doradcy'],['e:sand','🧪 Piaskownica'],['e:values','📈 Aktualizuj wartości'],['e:anam','📈 Analiza miesiąc – Podstawowa'],['e:anamf','📈 Analiza miesiąc – Pełna'],['e:anay','📈 Analiza rok'],
    ['e:close','🗓️ Zamknięcie miesiąca'],['e:proj','🏷️ Projekt'],['e:report','🖨️ Podsumowanie roku'],['e:help','📖 Przewodnik'],
    ['e:set','⚙️ Ustawienia'],['e:set-acc','⚙️ Konta'],['e:set-cat','⚙️ Kategorie i drobne'],['e:set-tel','⚙️ Ten telefon'],['e:set-bez','⚙️ Bezpieczeństwo'],['e:set-auto','⚙️ Automaty'],['e:set-pom','⚙️ Pomoc']]],
  ['Okienka i przyciski',[['f:today','🔔 Na dziś'],['f:find','🔍 Szukaj wszędzie'],['f:add','➕ Nowy wpis'],['f:edit','✎ Zmiana wpisu'],['f:next','⏩ Zapisz i dodaj kolejny'],['f:slip','💼 Pasek pensji'],
    ['f:fixtick','📌 Odhaczenie opłaty stałej'],['f:goalpay','👥 Wpłata do wspólnego celu'],['f:txmenu','✋ Przytrzymanie wpisu'],['f:swipe','👆 Zmiana miesiąca palcem'],['f:hide','🙈 Tryb dyskretny'],['f:link','🗣️ Siri / skrót / link z powiadomienia'],['f:widget','📲 Instrukcja przycisku na ekranie'],['f:applepay','💳 Instrukcja Apple Pay → wydatek'],['f:petrem','🐾 Przypomnienia weterynarza'],['f:meter','📟 Nowy licznik'],['f:meterread','📝 Odczyt licznika'],['f:docs','📎 Dokumenty przy opłacie / wydatku rocznym'],
    ['f:wrapped','🎁 Money Wrapped'],['f:csv','📤 Eksport CSV'],['f:backup','💾 Pobierz kopię'],['f:subs','📋 Przegląd subskrypcji'],['f:subtx','🔎 Wpisy pozycji z Budżetu'],['f:goal','🎯 Przydziel do celu'],['f:odloz','🐷 Odłóż'],['f:usage','📊 Czego używamy'],['f:gdzie','💸 Gdzie wpłacić – otwarcie'],['f:pay','👥 Kto płaci pozycję'],['f:klasa','🥧 Zmiana klasy aktywa'],['f:wlasnaklasa','✨ Własna klasa aktywa'],['f:aktywo','🏠 Nieruchomość / inne aktywo'],['f:ankieta','📝 Ankieta doradcy'],['f:plan','📄 Plan doradcy'],['f:planok','✓ Zatwierdzenie planu'],['f:kafelek','🧭 Szczegóły kafelka doradcy'],['f:policz','💸 Policz: gdzie wpłacić'],['f:porada','💾 Zapisana porada'],['f:cele','🎯 Cele: emerytura, mieszkanie, kryzys'],['f:piaskownica','🧪 Piaskownica'],['f:analiza','🔎 Analiza pomysłu'],['f:zyczenie','⭐ Lista życzeń']]],
  ['Dodatki we wpisie (zapisane)',[['f:split','✂️ Podział paragonu'],['f:fx','🌍 Obca waluta'],['f:photo','📷 Zdjęcie paragonu'],['f:refund','↩️ Zwrot'],['f:ulga','🧾 Ulga w PIT'],['f:forwho','🤝 Za kogoś (ktoś odda)'],['f:forret','🤝 Oddał – rozliczenie'],['f:env','💰 Koperty na koncie (okienko konta)'],['f:projtx','🏷️ Projekt we wpisie'],
    ['f:debt','🔻 Rata / spłata we wpisie'],['f:war','🛡️ Gwarancja'],['f:coin','🪙 Drobne'],['f:fuel','⛽ Tankowanie (litry, licznik)'],['f:notesug','✍️ Podpowiedź notatki']]],
  ['Karty (widoczne na ekranie co najmniej 2 s)',[...['Podsumowanie miesiąca','Nietypowo dużo','Na co poszły pieniądze','Rok temu','Przepływ pieniędzy','Mati ↔ Wercia','Największe pozycje','Co się zmieniło','Wydatki dzień po dniu',
    'Z jakich kont','Opłaty stałe a reszta','Bailey i Ivo','Gdzie wydajemy','Największe pojedyncze wydatki','Przychody i wydatki','Kategorie w całym roku','Kategorie przez 12 miesięcy','Miesiąc po miesiącu','Najciekawsze miesiące',
    'Plan a rzeczywistość','Majątek na kontach','Oszczędności i inwestycje','Wasza inflacja','Ile odłożyliście','Wszystkie cele','Poduszka bezpieczeństwa','Limity','Odsetki z kont','Wpłacone a wartość',
    'Niezależność finansowa (FIRE)','Kaskada nadwyżek','Prognoza na 12 miesięcy','Czyj majątek','Czy starczy?','Z czego składa się majątek','Analiza funduszy','Doradca','Mój plan','Gdzie','IKE, IKZE czy zwykłe konto?','Na pewno nie tu','W co','Która obligacja da najwięcej?','Zapisane porady','Emerytura','Mieszkanie dla siebie','Test kryzysu w złotych','Strażnik kosztów','Najem','Czy stać Was na zakup?','Piaskownica','Co chcesz kupić?','Lista życzeń','Gdzie wpłacić?','Ankieta','Razem w miesiącu','Netto miesiąc po miesiącu','Cały rok','Struktura kosztów'].map(t=>['k:'+t,t])]]];
export const LABEL=Object.fromEntries(USAGE_CAT.flatMap(([,L])=>L));

/* ---------- counting ---------- */
let buf={},bufD={},timer=0,lastScreen='';
export function use(k){if(!k||!S.who)return;buf[k]=(buf[k]||0)+1;bufD[k]=td();if(!timer)timer=setTimeout(flushUsage,120000)}
function flushUsage(){clearTimeout(timer);timer=0;const who=S.who,keys=Object.keys(buf);if(!who||!keys.length)return;
  const c={},d={};for(const k of keys){c[k]=increment(buf[k]);d[k]=bufD[k]}buf={};bufD={};
  merge(doc(collection(H,'usage'),td().slice(0,7)),{c:{[who]:c},d:{[who]:d}})}
const USE=()=>collection(H,'usage');
/* 💾 for the backup file: all months; at most 3 s – a slow connection must not hold the copy up (then null = the copy without the counter) */
export async function usageAll(){flushUsage();
  try{const s=await Promise.race([getDocs(USE()),new Promise(r=>setTimeout(r,3000,null))]);
    return s&&Object.fromEntries(s.docs.map(x=>[x.id,x.data()]))}catch(e){console.error(e);return null}}
/* „Wczytaj kopię”: false = not compared with the server (no internet), so nothing was written */
export async function usageBack(old){if(!old||typeof old!='object')return true;flushUsage();
  try{const s=await getDocs(USE());if(s.metadata?.fromCache)return false;
    const cur=Object.fromEntries(s.docs.map(x=>[x.id,x.data()]));
    for(const[ym,x]of Object.entries(usageNewerP(cur,old)))merge(doc(USE(),ym),x);return true}catch(e){console.error(e);return false}}
/* the screen now shown (called after every render) – counted when it changes */
export function useScreen(){const t=S.tab;let k=t=='dash'?(S.close?'e:close':S.proj?'e:proj':'e:dash'):t=='tx'?'e:tx':t=='fix'?(S.fixSub=='pay'?(S.payView=='y'?'e:payy':'e:pay'):S.fixSub=='year'||S.fixSub=='rem'?'e:year':'e:fix')
    :t=='sav'?(S.values?'e:values':S.instAcc?'e:inst':S.adv=='ank'?'e:ank':S.adv=='plan'?'e:plan':S.adv=='where'?'e:where':S.adv=='goals'?'e:goals':S.adv=='sand'?'e:sand':S.sub=='all'?'e:sav':'e:savp'):t=='acc'?(S.recon?'e:recon':S.accView=='owe'?'e:owe':S.accView=='lent'?'e:lent':'e:acc')
    :t=='ana'?(S.report?'e:report':S.ana=='y'?'e:anay':ls.get('mw_anam')!='basic'?'e:anamf':'e:anam'):t=='set'?(S.help?'e:help':S.setPage?'e:set-'+S.setPage:'e:set'):'';
  if(S.help)k='e:help';if(k&&k!=lastScreen){lastScreen=k;counted.clear();use(k)}watchCards()}
/* a card = section.chart; its title without emoji, year, „: …” or „ – …” */
/* exported for the robot (tests/flows.mjs: every card on the screens has its key in the catalog) */
export const cardKey=t=>{t=(t||'').replace(/^[^\p{L}]+/u,'').split(/:| – | · /)[0].replace(/\s*\d{4}\s*$/,'').replace(/\./g,'').trim();if(t&&t==t.toUpperCase())t=t[0]+t.slice(1).toLowerCase();/* „CZY STARCZY?” (karta w stylu kategorii) = „Czy starczy?” */return t.includes('↔')?'Mati ↔ Wercia':t=='Propozycja planu'?'Mój plan':t};
/* a card counts once per visit of a screen: the screen is drawn again after every change (new elements), so pending 2-second timers of the old
   elements are cancelled and a card already counted on this screen is not counted again */
let io=null,pending=new Map();const counted=new Set();
function watchCards(){if(!('IntersectionObserver' in window))return;if(!io)io=new window.IntersectionObserver(es=>{for(const e of es){const el=e.target;
    if(e.isIntersecting&&e.intersectionRatio>=0.5){if(!pending.has(el))pending.set(el,setTimeout(()=>{pending.delete(el);const k=cardKey(el.querySelector('.ct b')?.textContent);if(k&&!counted.has(k)){counted.add(k);use('k:'+k)}},2000))}
    else{const v=pending.get(el);if(v){clearTimeout(v);pending.delete(el)}}}},{threshold:[0,0.5]});
  io.disconnect();pending.forEach(clearTimeout);pending=new Map();document.querySelectorAll('#app section.chart:not([data-nouse])').forEach(el=>io.observe(el))}
/* what a saved entry used (new / edit / extras) */
export function useTx(b,{old,parts,coin,next}){use(old?'f:edit':'f:add');if(next)use('f:next');if(parts)use('f:split');if(b.fxCur||b.amount2)use('f:fx');if(b.rcpt?.length&&!old?.rcpt?.length)use('f:photo');
  if(b.refundOf&&!old)use('f:refund');if(b.ulga)use('f:ulga');if(b.forWho&&!old?.forWho)use('f:forwho');if(b.proj)use('f:projtx');if(b.debt)use('f:debt');if(b.war)use('f:war');if(coin)use('f:coin');if(b.lit||b.odo)use('f:fuel')}

/* ---------- 📊 the view: the last 3 months, the most used first; what nobody opened in 3 months apart ---------- */
export async function openUsage(){use('f:usage');flushUsage();const d=$('dlg');$('dlgBody').innerHTML='<h2>📊 Czego używamy</h2><p class="dtext">Liczę…</p>';d.hidden=false;
  let docs=[];try{docs=(await getDocs(collection(H,'usage'))).docs.map(x=>({id:x.id,...x.data()}))}catch(e){docs=[]}
  const from=addMonths(td().slice(0,7),-2),P=['Mati','Wercia'],cnt={},last={};let first=null;
  for(const x of docs){if(!first||x.id<first)first=x.id;for(const p of P){for(const[k,v]of Object.entries(x.d?.[p]||{}))if(!last[k]||v>last[k])last[k]=v;
    if(x.id>=from)for(const[k,v]of Object.entries(x.c?.[p]||{})){cnt[k]=cnt[k]||{Mati:0,Wercia:0};cnt[k][p]+=+v||0}}}
  const tot=k=>(cnt[k]?.Mati||0)+(cnt[k]?.Wercia||0),lab=k=>k.startsWith('k:')?k.slice(2)+' · karta':LABEL[k]||k;
  const used=Object.keys(cnt).filter(k=>tot(k)>0).sort((a,b)=>tot(b)-tot(a)),unused=USAGE_CAT.map(([g,L])=>[g,L.map(([k])=>k).filter(k=>!tot(k))]).filter(([,L])=>L.length);
  const row=k=>`<div class="r1 urow"><span>${esc(lab(k))}</span><span class="num"><b>${tot(k)}</b><small class="mini"> · Mati ${cnt[k].Mati} · Wercia ${cnt[k].Wercia}</small></span></div>`;
  $('dlgBody').innerHTML=`<h2>📊 Czego używamy</h2><p class="dtext">${first?`Liczę od ${first.slice(5)}.${first.slice(0,4)}. Poniżej ostatnie 3 miesiące. Po 2–3 miesiącach będzie widać, co warto uprościć albo usunąć.`:'Licznik dopiero zaczął – zajrzyjcie tu za kilka tygodni.'}</p>
    <div class="usage">${used.length?`<div class="h2">Najczęściej</div>${used.map(row).join('')}`:''}
    ${unused.length?`<div class="h2">Nieużywane od 3 miesięcy</div>${unused.map(([g,L])=>`<div class="mini" style="font-weight:800;margin-top:6px">${esc(g)}</div>${L.map(k=>`<div class="r1 urow off"><span>${esc(lab(k))}</span><small class="mini">${last[k]?'ostatnio '+dmy(last[k]):'jeszcze nigdy'}</small></div>`).join('')}`).join('')}`:''}</div>
    <div class="mini">Liczby zapisują się tylko w Waszym Firebase i w kopii danych.</div>
    <div class="g2" style="grid-template-columns:1fr"><button class="btn primary" id="usOk">Zamknij</button></div>`;
  $('usOk').onclick=()=>{d.hidden=true};d.onclick=e=>{if(e.target===d)d.hidden=true}}
/* event wiring – app.js calls it once at start */
export function wireUsage(){document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden')flushUsage()});window.addEventListener('pagehide',flushUsage)}
