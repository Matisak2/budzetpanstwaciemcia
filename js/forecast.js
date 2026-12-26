/* Budżet M&W – 🔮 prognoza pieniędzy na kontach bieżących i subkontach na 12 miesięcy (przegląd 26.12, punkt 8).
   Obliczenia: forecastP w today.js. Karta na dole 💰 Majątek → 👛 Konta (Wszyscy / osoba / Wspólne). */
import {forecastP} from './today.js';
import {barsSvg,chartBox} from './charts.js';
import {OWN_COL} from './data.js';
import {MN,MNG,td,zl0} from './util.js';
import {S,infoH} from './core.js';
import {liveOf} from './logic.js';

const TIGHT=50000;
const mname=ym=>MN[+ym.slice(5)-1].toLowerCase();
export function forecastH(o){const F=forecastP(S.cfg,liveOf(S.tx),S.hraw,S.debts,td());if(!F)return'';
  const own=Object.keys(F.own).filter(w=>o=='all'||w==o);if(!own.length)return'';
  const lab=F.months.map(m=>MN[+m.slice(5)-1].slice(0,3).toLowerCase());
  const series=own.map(w=>({name:w,color:OWN_COL[w]||'#c4b5fd',values:F.own[w].end}));
  const lines=own.map(w=>{const x=F.own[w],lo=x.low,m=F.months[lo.i],bad=lo.v<0,tight=!bad&&lo.v<TIGHT;
    const when=lo.i==0?'pod koniec tego miesiąca':`pod koniec ${MNG[+m.slice(5)-1]} ${m.slice(0,4)}`;
    return`<div class="r1 fcl"><span>${own.length>1?`<i class="dot" style="background:${OWN_COL[w]}"></i>${w=='Wspólne'?'Wspólne':w}: `:''}najmniej ${when}</span>
      <b class="num ${bad?'t-exp':tight?'fcw':''}">${zl0(lo.v)}</b></div>${bad?`<div class="mini t-exp">⚠️ Zabraknie ok. ${zl0(-lo.v)} – warto przesunąć coś z oszczędności albo odłożyć wcześniej.</div>`
      :tight?`<div class="mini">Ciasno – zostaje mniej niż ${zl0(TIGHT)}.</div>`:''}`}).join('');
  const last=own.map(w=>`${own.length>1?w+': ':''}${zl0(F.own[w].end[11])}`).join(' · ');
  const vr=own.map(w=>{const x=F.own[w];return x.n?`${own.length>1?w+': ':''}${zl0(-x.var)}/mies. (średnia ${x.n} ${x.n==1?'miesiąca':'miesięcy'})`:`${own.length>1?w+': ':''}brak pełnych miesięcy`}).join(' · ');
  const leg=own.length>1?`<div class="lg">${own.map(w=>`<span><i style="background:${OWN_COL[w]}"></i>${w}</span>`).join('')}</div>`:'';
  return chartBox('🔮 Prognoza na 12 miesięcy',`konta bieżące i subkonta na koniec każdego miesiąca · za rok ${last}`,
    barsSvg(lab,series,{tipLabel:i=>mname(F.months[i])+' '+F.months[i].slice(0,4)})+`<div class="fcls">${lines}</div>`+
    infoH('forecast',`Zaczynam od dzisiejszego salda i dodaję miesiąc po miesiącu: 💼 pensje (średnia z 3 ostatnich), 📌 przychody, opłaty i przelewy stałe (do końca umowy),
      🔻 raty, 📅 wydatki roczne w ich miesiącach i resztę wydatków jako średnią z 3 pełnych miesięcy – bez 🔸 jednorazowych zakupów, prezentów i zwrotów podatku.<br>
      Pozostałe wydatki: ${vr}.<br>Oszczędności i inwestycje nie są tu liczone – przelew na nie to wydatek z konta bieżącego. To prognoza, nie obietnica: premie, urlopy i duże zakupy ją zmienią.`),leg)}
