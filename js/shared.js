/* Budżet M&W – 👥 wspólny cel przelewów (Mati 27.12): jedna pozycja w 📌 Stałe, np. „Na konto wspólne – 4 000 zł”, a kto ile wpłaci – obojętne.
   Odhacza się sama, gdy wpłaty miesiąca pokryją całość. Obliczenia: goalStat, goalParts, goalPairsP w logic.js, przypomnienie: goalDueP w today.js.
   Dane: fixedM{id:{kind:'tr',goal:true,name,amount (razem),day,to,acc,accs:{Mati,Wercia},ids:[dawne stałe przelewy],who:'Wspólne'}},
   a wpłata to zwykły przelew (type:'tr') z fixedId = id celu. */
import {deleteField} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {balDrop,fixedDate,goalPairsP,goalStat,liveOf,ownerOf} from './logic.js';
import {$,MN,clone,dmy,esc,f2,isDate,pg,pnum,rid,td,zl} from './util.js';
import {S,H,accCur,accOpts,accWho,am,ask,guard,merge,negStop,putTx,saveFixed,delFixedDb,strip,toast} from './core.js';
import {openTx} from './sheet.js';
import {accN,render} from './app.js';
import {use} from './usage.js';

const byId=id=>(S.cfg.fixed||[]).find(f=>f.id===id&&f.goal);
const accOf=id=>S.cfg.accs.find(a=>a.id===id);
const stat=f=>goalStat(S.cfg,liveOf(S.tx),f,S.ym);
/* „Mati 2 500 zł · Wercia 1 000 zł” */
const byTxt=st=>['Mati','Wercia','Wspólne'].filter(p=>st.by[p]).map(p=>`${p} ${zl(st.by[p])}`).join(' · ');
const leftTxt=st=>st.done?st.over?`<span class="shok">+${zl(st.over)} ponad cel</span>`:'<span class="shok">cała kwota wpłacona</span>':`<span class="late">brakuje ${zl(st.miss)}</span>`;
const barH=st=>{const w=v=>(v/Math.max(st.sum,st.amount,1)*100).toFixed(1);
  return`<div class="shbar" aria-hidden="true">${[['m','Mati'],['w','Wercia'],['s','Wspólne']].map(([c,p])=>st.by[p]?`<i class="${c}" style="width:${w(st.by[p])}%"></i>`:'').join('')}</div>`};
/* a row of the 📌 Stałe list */
export function sharedRowH(f,st){const go=`onclick="payShared('${f.id}')"`;
  return`<div class="fx ${st.done?'done':''}"><button class="box${st.done&&S.justChecked==f.id?' pop':''}" role="checkbox" aria-checked="${st.done}" aria-label="${esc(f.name)}" ${go}>${st.done?'✓':''}</button>
    <button class="info" ${go}><b>👥 ${esc(f.name)}</b>${barH(st)}<span class="mini">${byTxt(st)?byTxt(st)+' · ':''}${leftTxt(st)}<br>termin do ${f.day}. · → ${esc(accN(f.to))}</span></button>
    <span class="num">${zl(f.amount)}</span></div>`}
export const newSharedH=()=>`<button class="btn sm" style="align-self:flex-start" onclick="editShared()">👥 + Wspólny cel (składamy się)</button>`;
/* two separate transfers to one shared account → the offer to join them */
export const joinSharedH=()=>goalPairsP(S.cfg).map(p=>`<div class="shjoin"><span>👥 <b>${esc(accN(p.to))}</b>: Mati ${zl(p.Mati.amount)} i Wercia ${zl(p.Wercia.amount)} osobno. Zrobić z tego jeden cel ${zl(p.amount)}?</span>
    <button class="chip" onclick="joinShared('${p.to}')">Połącz</button></div>`).join('');
/* the window of a goal: who paid how much, the entries (a tap opens one – to change or delete), a new payment */
export async function payShared(id){if(guard())return;const f=byId(id);if(!f)return toast('Tego celu już nie ma','bad');
  const st=stat(f),ym=S.ym,d=$('dlg'),half=Math.ceil(st.amount/2),sug=st.done?0:Math.min(half,st.miss),mine=f.accs?.[S.who];
  const acc=[mine,f.acc].find(a=>a&&accOf(a)&&!accOf(a).archived)||'',date=td().startsWith(ym)?td():fixedDate(f,ym);
  /* transfers to this account typed without the goal (not the small settling ones) – can be counted with one tap */
  const free=liveOf(S.tx).filter(t=>t.type=='tr'&&t.to===f.to&&t.date.startsWith(ym)&&!t.fixedId&&!t.roundOf&&!t.amount2&&t.amount>=5000&&ownerOf(accOf(t.acc))!='Wspólne');
  const row=(t,btn)=>`<div class="shrow"><button class="shtx" onclick="shTx('${t.id}')"><b>${esc(ownerOf(accOf(t.acc))=='Wspólne'?t.who||'':ownerOf(accOf(t.acc)))}</b> · ${dmy(t.date)} · ${esc(accN(t.acc))}</button><span class="num">${am(t.amount,t.acc)}</span>${btn}</div>`;
  const opt=accOpts().map(g=>`<optgroup label="${esc(g.group)}">${g.items.filter(a=>a[0]!=f.to&&accCur(a[0])=='PLN').map(a=>`<option value="${esc(a[0])}">${esc(a[1])}</option>`).join('')}</optgroup>`).join('');
  $('dlgBody').innerHTML=`<h2>👥 ${esc(f.name)}</h2>
    <div class="prog"><div class="r1"><b>${MN[+ym.slice(5)-1]}: ${zl(st.sum)}</b><span class="num">z ${zl(st.amount)}</span></div>${barH(st)}<div class="mini">${byTxt(st)?byTxt(st)+' · ':''}${leftTxt(st)}</div></div>
    ${st.L.length?`<div class="shlist">${st.L.map(t=>row(t,'')).join('')}</div><div class="mini">Stuknij wpłatę, żeby ją zmienić albo usunąć.</div>`:''}
    ${free.length?`<div class="mini"><b>Te przelewy na „${esc(accN(f.to))}” też liczyć do celu?</b></div><div class="shlist">${free.map(t=>row(t,`<button class="chip" onclick="shLink('${f.id}','${t.id}')">Zalicz</button>`)).join('')}</div>`:''}
    <label class="fld"><span>${st.done?'Dopłata ponad cel (zł)':'Ile wpłacasz (zł)'}</span><input id="f_a" inputmode="decimal" autocomplete="off" value="${sug?f2(sug):''}"></label>
    <label class="fld"><span>Z konta</span><select id="f_c">${opt}</select></label>
    <label class="fld"><span>Data</span><input id="f_d" type="date" value="${date}"></label>
    <button type="button" class="btn sm" id="dlgLink" style="align-self:flex-start">✎ Zmień cel</button>
    <div class="g2"><button class="btn" id="dlgNo">Zamknij</button><button class="btn primary" id="dlgOk">Wpłać</button></div>`;
  $('f_c').value=acc;d.hidden=false;
  const close=()=>{d.hidden=true;d.onclick=d.onkeydown=null};let busy=false;
  $('dlgNo').onclick=close;d.onclick=e=>{if(e.target===d)close()};d.onkeydown=e=>{if(e.key=='Escape')close()};
  $('dlgLink').onclick=()=>{close();editShared(id)};
  $('dlgOk').onclick=async()=>{if(busy)return;const amount=pg($('f_a').value),from=$('f_c').value,day=$('f_d').value;
    if(amount<=0)return toast('Podaj kwotę','bad');if(!from)return toast('Wybierz konto','bad');
    if(!isDate(day)||!day.startsWith(ym))return toast('Data musi być w miesiącu '+MN[+ym.slice(5)-1].toLowerCase(),'bad');
    busy=true;close();const v=balDrop(S.cfg,liveOf(S.tx),[{id:'+fix',type:'tr',date:day,amount,acc:from,to:f.to}]);if(v)return negStop(v);
    use('f:goalpay');const left=st.miss-amount;if(!st.done&&left<=0)S.justChecked=f.id;
    if(await putTx(ym,'t'+rid(),{type:'tr',amount,date:day,sub:'',acc:from,to:f.to,who:accWho(from),note:'👥 '+f.name,fixedId:f.id,deleted:false,ts:Date.now()}))
      toast(left>0?`Wpłacone ${zl(amount)} – brakuje jeszcze ${zl(left)}`:left<0?`Cel pełny ✓ (+${zl(-left)} ponad cel)`:'Cel pełny ✓ Cała kwota wpłacona')}}
export function shTx(id){$('dlg').hidden=true;openTx(id)}
export async function shLink(fid,id){if(guard())return;const t=liveOf(S.tx).find(t=>t.id===id);if(!t||!byId(fid))return;
  if(await putTx(t.date.slice(0,7),id,{fixedId:fid}))toast(`Zaliczone do celu: ${zl(t.amount)} ✓`);payShared(fid)}
const oneAcc=p=>S.cfg.accs.find(a=>a.grp=='cur'&&!a.archived&&ownerOf(a)==p&&accCur(a.id)=='PLN')?.id||'';
/* a new goal / changing one */
export async function editShared(id){if(guard())return;const f=id?byId(id):null,share=S.cfg.accs.find(a=>a.grp=='cur'&&!a.archived&&ownerOf(a)=='Wspólne')?.id||'';
  const r=await ask({title:f?'👥 Wspólny cel':'👥 Nowy wspólny cel',text:'Kwota razem na miesiąc. Kto ile wpłaci – obojętne; pozycja odhaczy się sama, gdy uzbiera się całość.',fields:[
    {id:'n',label:'Nazwa',value:f?.name||'',ph:'np. Na konto wspólne'},{id:'a',label:'Kwota razem (zł)',type:'decimal',value:f?f2(f.amount):'',ph:'np. 4000'},
    {id:'d',label:'Termin – dzień miesiąca (1–31)',type:'int',value:f?.day||11},{id:'t',label:'Na konto',type:'select',value:f?.to||share,options:accOpts()},
    {id:'m',label:'Mati zwykle wpłaca z konta',type:'select',value:f?.accs?.Mati||oneAcc('Mati'),options:accOpts()},
    {id:'w',label:'Wercia zwykle wpłaca z konta',type:'select',value:f?.accs?.Wercia||oneAcc('Wercia'),options:accOpts()}],ok:f?'Zapisz':'Dodaj',alt:f?'Usuń cel':null});
  if(!r)return;
  if(r=='alt'){if(!await ask({title:'Usunąć wspólny cel?',text:f.name+'\nWpłaty już zapisane w Rejestrze zostaną.',ok:'Usuń',danger:true}))return;
    const keep=clone(f);S.cfg.fixed=S.cfg.fixed.filter(x=>x.id!==f.id);render();delFixedDb(f.id);
    return toast('Usunięto „'+f.name+'”','',{label:'Cofnij',fn:()=>{if(S.cfg.fixed.some(x=>x.id==keep.id))return;S.cfg.fixed=[...S.cfg.fixed,keep];render();saveFixed(keep)}})}
  const amount=pg(r.a),day=Math.round(pnum(r.d));if(!r.n.trim()||amount<=0)return toast('Podaj nazwę i kwotę','bad');
  if(!(day>=1&&day<=31))return toast('Dzień miesiąca musi być od 1 do 31','bad');if(!r.t||!r.m||!r.w)return toast('Wybierz konta','bad');
  if([r.m,r.w].includes(r.t))return toast('Konto celu musi być inne niż konta, z których wpłacacie','bad');
  if([r.m,r.w,r.t].some(a=>accCur(a)!='PLN'))return toast('Wspólny cel działa tylko na kontach w złotych','bad');
  const body={...(f||{}),id:f?.id||'f'+rid(),name:r.n.trim(),amount,day,sub:'',kind:'tr',goal:true,to:r.t,acc:r.m,accs:{Mati:r.m,Wercia:r.w},who:'Wspólne'};
  S.cfg.fixed=f?S.cfg.fixed.map(x=>x.id===f.id?body:x):[...S.cfg.fixed,body];render();saveFixed(body);toast('Zapisane ✓')}
/* 👥 „Połącz”: one goal instead of two fixed transfers – in one write; the entries of the old ones still count (ids) */
export async function joinShared(to){if(guard())return;const p=goalPairsP(S.cfg).find(p=>p.to===to);if(!p)return toast('To już jest połączone ✓');
  const r=await ask({title:'👥 Połączyć w jeden cel?',text:`Teraz: Mati ${zl(p.Mati.amount)} („${p.Mati.name}”) i Wercia ${zl(p.Wercia.amount)} („${p.Wercia.name}”).\nPotem: jedna pozycja, każde z Was wpłaca, ile chce, a pozycja odhacza się przy pełnej kwocie. To, co już odhaczyliście, zostaje i liczy się do celu.`,
    fields:[{id:'n',label:'Nazwa',value:p.Mati.name},{id:'a',label:'Kwota razem (zł)',type:'decimal',value:f2(p.amount)},{id:'d',label:'Termin – dzień miesiąca (1–31)',type:'int',value:p.day}],ok:'Połącz'});
  if(!r)return;const amount=pg(r.a),day=Math.round(pnum(r.d));if(!r.n.trim()||amount<=0)return toast('Podaj nazwę i kwotę','bad');
  if(!(day>=1&&day<=31))return toast('Dzień miesiąca musi być od 1 do 31','bad');
  const old=[p.Mati,p.Wercia].map(clone),ids=old.map(f=>f.id),pos=S.cfg.fixed.findIndex(f=>ids.includes(f.id));if(!ids.every(i=>S.cfg.fixed.some(f=>f.id===i)))return toast('Te przelewy zmieniły się na drugim telefonie – spróbuj jeszcze raz','bad');
  const g={id:'f'+rid(),name:r.n.trim(),amount,day,sub:'',kind:'tr',goal:true,to,acc:old[0].acc,accs:{Mati:old[0].acc,Wercia:old[1].acc},who:'Wspólne',ids};
  const swap=(gone,add)=>{const L=S.cfg.fixed.filter(f=>!gone.includes(f.id));L.splice(pos,0,...add);S.cfg.fixed=L;render();
    merge(H,{fixedM:{...Object.fromEntries(gone.map(i=>[i,deleteField()])),...Object.fromEntries(add.map((f,i)=>[f.id,strip(f,pos+i)]))}})};
  swap(ids,[g]);use('f:goalpay');
  toast('Połączone ✓','',{label:'Cofnij',fn:()=>{if(liveOf(S.tx).some(t=>t.fixedId===g.id))return toast('Do celu są już nowe wpłaty – nie cofam','bad');swap([g.id],old)}})}
