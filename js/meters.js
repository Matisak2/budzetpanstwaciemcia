/* Budżet M&W – 📟 liczniki (prąd, gaz, woda, ciepło; przegląd 26.12, punkt 9): stan licznika raz w miesiącu, zużycie, koszt z ceny za jednostkę
   i prognoza dopłaty / zwrotu przy rozliczeniu. Dane w households/main → meterM{id:{name,unit,price,fee,adv,from,to,day,who,r{data:stan},o}}
   (opis pól i obliczeń: meterStatP w today.js). Ekran: 📌 Stałe → 📅 Roczne i terminy, pod przypomnieniami. */
import {updateDoc,deleteField} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {meterStatP} from './today.js';
import {esc,isDate,pnum,rid,td,zl0,dmy,plu} from './util.js';
import {S,toast,ask,H,w,merge,guard} from './core.js';
import {render} from './app.js';
import {use} from './usage.js';

const PRE=[['prad','⚡ Prąd','kWh','1,10'],['gaz','🔥 Gaz','m³','3,80'],['woda','💧 Woda','m³','14,00'],['cwu','♨️ Ciepła woda','m³','35,00'],['cieplo','🌡️ Ciepło','GJ','110,00']];
export const meters=()=>Object.entries(S.hraw?.meterM||{}).filter(([,m])=>m&&!m.deleted).map(([id,m])=>({id,...m}))
  .sort((a,b)=>(a.o??0)-(b.o??0)||a.name.localeCompare(b.name,'pl'));
const num=v=>String(Math.round(v*1000)/1000).replace('.',',');
const u1=v=>(Math.round(v*10)/10).toLocaleString('pl-PL');
/* zł with grosze, or a price per unit with up to 4 digits after the comma (1,0987 zł) */
const zlU=g=>(g/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:4})+' zł';
const gr4=s=>{const v=pnum(String(s||'').replace(',','.'));return isFinite(v)&&v>0?Math.round(v*1e6)/1e4:0};
/* the local copy (S.hraw) at once, the base in the background – so the screen does not wait for Firestore */
function putLocal(id,m){S.hraw={...S.hraw,meterM:{...(S.hraw?.meterM||{}),[id]:m}}}

export function metersH(){const L=meters(),today=td();
  const head=`<div class="r1" style="padding:0 4px"><span class="h2" style="margin:0">📟 Liczniki</span><button class="btn sm dark" onclick="editMeter()">+ Licznik</button></div>`;
  if(!L.length)return head+`<div class="mini" style="padding:0 6px">Prąd, gaz, woda: raz w miesiącu wpiszesz stan licznika, a policzę zużycie, koszt i czy przy rozliczeniu będzie dopłata, czy zwrot.</div>`;
  return head+`<div class="list">${L.map(m=>{const st=meterStatP(m,today),l=st.last,u=esc(m.unit||''),fc=st.fc;
    const avg=st.avgM!=null?`średnio ${u1(st.avgM)} ${u}/mies.${st.costM!=null?` ≈ ${zl0(st.costM)}`:''}`:'po drugim odczycie (min. 20 dni później) policzę zużycie';
    const fcH=fc?`<div class="mini mtrfc ${fc.diff>0?'up':'dn'}">📅 Rozliczenie ${dmy(fc.to)}: prognoza <b>${Math.abs(fc.diff)<1000?'na zero':fc.diff>0?'dopłata ok. '+zl0(fc.diff):'zwrot ok. '+zl0(-fc.diff)}</b>
      <br>zużycie ok. ${u1(fc.use)} ${u} × ${zlU(+m.price)}${+m.fee?` + opłaty stałe`:''} = ${zl0(fc.cost)} · zaliczki ${zl0(fc.adv)} (${fc.mon} ${plu(fc.mon,'miesiąc','miesiące','miesięcy')})</div>`
      :m.from&&m.to&&+m.price?'<div class="mini">📅 Prognozę rozliczenia pokażę, gdy będą 2 odczyty od ostatniego rozliczenia (min. 20 dni).</div>':'';
    return`<div class="acc"><div style="min-width:0;flex:1"><div class="r1"><b>${esc(m.name)}</b><b class="num">${l?num(l.v)+' '+u:'—'}</b></div>
      <div class="mini">${l?`odczyt ${dmy(l.d)} · `:''}${avg}${+m.day?` · przypomnę ${m.day}. dnia`:''}${m.who?` · 👤 ${esc(m.who)}`:''}</div>${fcH}
      <div class="btns" style="gap:6px;margin-top:6px"><button class="chip" onclick="meterRead('${m.id}')">📝 Odczyt</button><button class="chip" onclick="meterHist('${m.id}')">Historia</button>
      <button class="chip" onclick="editMeter('${m.id}')">Edytuj</button></div></div></div>`}).join('')}</div>`}

export async function editMeter(id){if(guard())return;const m0=id?meters().find(x=>x.id==id):null;if(!m0)use('f:meter');
  const F=(k,label,type,value,ph)=>({id:k,label,type,value,ph});
  const r=await ask({title:m0?'📟 '+m0.name:'📟 Nowy licznik',
    text:m0?'':'Ceny i zaliczkę przepiszesz z ostatniej faktury. Cena za jednostkę z opłatami zmiennymi (energia + dystrybucja zmienna); stałe opłaty miesięczne osobno.',
    fields:[...(m0?[]:[{id:'p',label:'Rodzaj',type:'select',value:'prad',options:[...PRE.map(([k,n,u])=>[k,`${n} (${u})`]),['','— własny —']]}]),
      F('n','Nazwa (puste = jak rodzaj)','',m0?.name||'','np. Prąd – mieszkanie'),F('u','Jednostka (puste = jak rodzaj)','',m0?.unit||'','kWh, m³, GJ'),
      ...(m0?[]:[F('v','Obecny stan licznika','decimal','','np. 12345,6'),F('vd','Data odczytu','date',td())]),
      F('c','Cena za jednostkę (zł, opcjonalnie)','decimal',m0?.price?String(m0.price/100).replace('.',','):'','np. 1,10'),
      F('f','Opłaty stałe (zł / miesiąc, opcjonalnie)','decimal',m0?.fee?String(m0.fee/100).replace('.',','):'','np. abonament, dystrybucja stała'),
      F('a','Zaliczka na fakturze (zł / miesiąc, opcjonalnie)','decimal',m0?.adv?String(m0.adv/100).replace('.',','):'','np. 150'),
      F('fr','Ostatnie rozliczenie (data)','date',m0?.from||''),F('to','Następne rozliczenie (data)','date',m0?.to||''),
      {id:'d',label:'Przypominaj o odczycie',type:'select',value:String(m0?.day??1),options:[['0','Nie przypominaj'],['1','1. dnia miesiąca'],['10','10. dnia'],['15','15. dnia'],['20','20. dnia'],['25','25. dnia'],['28','pod koniec miesiąca (28.)']]},
      {id:'wh',label:'👥 Komu przypominać',type:'select',value:m0?.who||'',options:[['','Wspólne – oboje'],['Mati','Mati'],['Wercia','Wercia']]}],
    ok:m0?'Zapisz':'Dodaj',alt:m0?'Usuń licznik':null});
  if(!r)return;
  if(r=='alt'){if(!await ask({title:'Usunąć licznik „'+m0.name+'”?',text:'Zniknie razem z historią odczytów.',ok:'Usuń',danger:true}))return;
    const{id:_,...keep}=m0;putLocal(m0.id,{...keep,deleted:true});render();w(updateDoc(H,{['meterM.'+m0.id]:deleteField()}));
    return toast('Usunięto licznik',null,{label:'Cofnij',fn:()=>{putLocal(m0.id,keep);render();merge(H,{meterM:{[m0.id]:keep}})}})}
  const pre=PRE.find(x=>x[0]==r.p),name=r.n.trim()||(pre?pre[1]:''),unit=r.u.trim()||(pre?pre[2]:'');if(!name)return toast('Podaj nazwę licznika','bad');
  if(r.fr&&r.to&&isDate(r.fr)&&isDate(r.to)&&r.to<=r.fr)return toast('Następne rozliczenie musi być po ostatnim','bad');
  const v=m0?NaN:pnum(String(r.v||'').replace(',','.'));if(!m0&&String(r.v||'').trim()&&!(v>=0))return toast('Stan licznika – wpisz liczbę','bad');
  const nid=m0?.id||'m'+rid(),body={name,unit,price:r.c.trim()?gr4(r.c):0,fee:Math.round(gr4(r.f)),adv:Math.round(gr4(r.a)),from:isDate(r.fr)?r.fr:'',to:isDate(r.to)?r.to:'',
    day:+r.d||0,who:r.wh||'',o:m0?.o??meters().length};
  const reads=m0?{...(S.hraw?.meterM?.[nid]?.r||{})}:v>=0?{[isDate(r.vd)?r.vd:td()]:v}:{};
  putLocal(nid,{...body,r:reads});render();merge(H,{meterM:{[nid]:m0?body:{...body,r:reads}}});toast(m0?'Zapisano':'Dodano licznik 📟')}

export async function meterRead(id){if(guard())return;const m=meters().find(x=>x.id==id);if(!m)return toast('Tego licznika już nie ma');use('f:meterread');
  const l=meterStatP(m,td()).last,u=m.unit||'';
  const r=await ask({title:'📝 Odczyt: '+m.name,text:l?`Ostatnio: ${num(l.v)} ${u} (${dmy(l.d)}).`:'Pierwszy odczyt tego licznika.',
    fields:[{id:'v',label:`Stan licznika (${u||'jednostki'})`,type:'decimal',value:''},{id:'d',label:'Data odczytu',type:'date',value:td()}],ok:'Zapisz'});if(!r)return;
  const v=pnum(String(r.v||'').replace(',','.')),d=isDate(r.d)?r.d:td();if(!(v>=0)||!String(r.v).trim())return toast('Wpisz stan licznika – samą liczbę','bad');
  const prev=[...meterStatP(m,td()).reads].reverse().find(x=>x.d<d);
  if(prev&&v<prev.v&&!await ask({title:'Mniej niż poprzednio?',text:`Poprzedni odczyt (${dmy(prev.d)}) to ${num(prev.v)} ${u}, a teraz ${num(v)} ${u}. Licznik był wymieniony albo to literówka?`,ok:'Zapisz mimo to',cancel:'Popraw'}))return meterRead(id);
  const cur=S.hraw.meterM[id];putLocal(id,{...cur,r:{...(cur.r||{}),[d]:v}});render();merge(H,{meterM:{[id]:{r:{[d]:v}}}});
  const st=meterStatP(meters().find(x=>x.id==id),td()),last=st.reads.at(-2);
  toast(last&&v>=last.v?`Zapisano 📟 – od ${dmy(last.d)} zużyto ${u1(v-last.v)} ${u}`:'Zapisano odczyt 📟')}

export async function meterHist(id){const m=meters().find(x=>x.id==id);if(!m)return;const st=meterStatP(m,td()),R=[...st.reads].reverse(),u=m.unit||'';
  const lines=R.slice(0,24).map((x,i)=>{const p=R[i+1];return`${dmy(x.d)}: ${num(x.v)} ${u}${p&&x.v>=p.v?` (+${u1(x.v-p.v)})`:''}`}).join('\n');
  const r=await ask({title:'📟 '+m.name+' – odczyty',text:lines||'Jeszcze nie ma odczytów.',ok:'Zamknij',cancel:null,alt:R.length?'Usuń ostatni odczyt':null});
  if(r!='alt')return;const x=R[0];if(!await ask({title:'Usunąć odczyt z '+dmy(x.d)+'?',text:`${num(x.v)} ${u}`,ok:'Usuń',danger:true}))return;
  const cur=S.hraw.meterM[id],rr={...(cur.r||{})};delete rr[x.d];putLocal(id,{...cur,r:rr});render();w(updateDoc(H,{[`meterM.${id}.r.${x.d}`]:deleteField()}));toast('Usunięto odczyt')}
