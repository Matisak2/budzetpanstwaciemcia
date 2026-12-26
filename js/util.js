export const $=id=>document.getElementById(id);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const MNG=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
export const MN=["Styczeń","Luty","Marzec","Kwiecień","Maj","Czerwiec","Lipiec","Sierpień","Wrzesień","Październik","Listopad","Grudzień"];
/* numbers in Polish style, always grouped – also 4-digit ones („5 449,18”, like „14 109,18”; the browser alone writes „5449,18”) */
const NF={};/* one formatter per number of decimals – creating it on every amount was slow with many years of entries */
export const fmtN=(x,d=2)=>{const v=+x||0,s=(NF[d]||(NF[d]=new Intl.NumberFormat('pl-PL',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false}))).format(Math.abs(v)<0.5/10**d?0:v),/* no „-0,00” */[i,f]=s.split(',');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+(f!=null?','+f:'')};
/* 🙈 discreet mode (⚙️ → Wygląd, this phone only): every amount shows as „•••” */
export const priv={on:false};
export const zl=n=>(priv.on?'•••':fmtN(n/100))+' zł';
/* other currencies: amounts in the smallest unit (cents), shown with their symbol; PLN stays „zł” */
const SYM={PLN:'zł',EUR:'€',USD:'$',GBP:'£'};
export const curSym=c=>SYM[c||'PLN']||c;
export const money=(n,c)=>!c||c=='PLN'?zl(n):(priv.on?'•••':fmtN(n/100))+' '+curSym(c);
/* {EUR:4500,USD:-1000} → "45,00 € − 10,00 $"; fxPlus adds them after a złoty sum: " + 45,00 € − 10,00 $" */
const fxList=m=>Object.entries(m||{}).filter(([,v])=>v).sort((a,b)=>a[0].localeCompare(b[0]));
export const fxPlus=m=>fxList(m).map(([c,v])=>(v<0?' − ':' + ')+money(Math.abs(v),c)).join('');
export const fxTxt=m=>fxPlus(m).replace(/^ \+ /,'').replace(/^ − /,'−');
export const zl0=n=>(priv.on?'•••':fmtN(Math.sign(n)*Math.round(Math.abs(n)/100),0))+' zł'; // −2,50 → −3 like 2,50 → 3
/* amounts as typed or pasted: "1 234,56", "1.234,56", "1,234.56", "12,5"; for money a single DOT followed by exactly 3 digits ("1.234") means thousands;
   a comma is always the Polish decimal separator ("1,005" = 1,005 – a pasted fuel price or rate is not taken as a thousand) */
export const pnum=(s,money)=>{s=String(s??'').replace(/\s/g,'').replace(/zł|pln|eur|usd|gbp|chf|€|\$/gi,'');
  const neg=/^[-−]/.test(s);s=s.replace(/^[-−]/,'');
  const nd=(s.match(/\./g)||[]).length,nc=(s.match(/,/g)||[]).length;
  if(nd&&nc){const dec=s.lastIndexOf('.')>s.lastIndexOf(',')?'.':',';s=s.split(dec=='.'?',':'.').join('').replace(',','.')}
  else if(nd+nc>1){if(!/^\d{1,3}([.,]\d{3})+$/.test(s))return 0;s=s.replace(/[.,]/g,'')} // „1.234.567” = thousands; „1,2,3” is not a number
  else if(nd+nc==1){const[a,b]=s.split(nd?'.':',');s=money&&nd&&b.length==3&&/^[1-9]\d{0,2}$/.test(a)?a+b:a+'.'+b}
  if(!/^(\d+\.?\d*|\.\d+)$/.test(s))return 0; // only digits – no „1e3”, „Infinity”
  const v=parseFloat(s);return isNaN(v)?0:neg?-v:v};
export const pg=s=>Math.round(pnum(s,true)*100);
/* 📲 an amount from a link (Siri, Apple Pay „Transakcja” in Shortcuts: „47,30 zł”, „€12,00”, „12,00 CZK”) → {cur,amount in grosze};
   no currency or zł/PLN = PLN */
const PAYC=[[/€|EUR/,'EUR'],[/£|GBP/,'GBP'],[/CHF/,'CHF'],[/KČ|CZK/,'CZK'],[/\$|USD/,'USD']];
export function payAmt(s){s=String(s??'');const u=s.toUpperCase();let cur='PLN';
  if(!/ZŁ|PLN/.test(u)){const c=PAYC.find(([r])=>r.test(u));if(c)cur=c[1];else{const m=/(^|[^A-Z])([A-Z]{3})([^A-Z]|$)/.exec(u);if(m)cur=m[2]}}
  return{cur,amount:pg(s.replace(/[^\d.,\s\-−]/g,''))}}
export const fmtIn=n=>n?(n/100).toFixed(2).replace(/\.00$/,'').replace('.',','):'';
export const f2=n=>(n/100).toFixed(2).replace('.',',');
export const p2=n=>String(n).padStart(2,'0');
/* the day of a moment (ms) in Poland, YYYY-MM-DD – toISOString() gives London's date, a day earlier just after midnight */
const PLD=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'});
export const plDay=ms=>PLD.format(new Date(ms));
export const td=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
export const daysIn=ym=>new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();
export const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const clone=o=>JSON.parse(JSON.stringify(o));
export const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'');
/* phone settings; the demo (/demo/) keeps its own copy so it never touches the real app's settings */
const LSP=globalThis.MW_DEMO?'demo_':'';
export const ls={get(k){try{return localStorage.getItem(LSP+k)}catch(e){return null}},set(k,v){try{localStorage.setItem(LSP+k,v)}catch(e){}}};
/* Polish plural: plu(n,'wpis','wpisy','wpisów'); a date YYYY-MM-DD as DD.MM.YYYY */
export const plu=(n,a,b,c)=>n==1?a:(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?b:c;
export const dmy=d=>String(d||'').split('-').reverse().join('.');
export const addDays=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
export const addMonths=(ym,n)=>{let[y,m]=ym.split('-').map(Number);m+=n;while(m<1){m+=12;y--}while(m>12){m-=12;y++}return y+'-'+p2(m)};
/* Easter Sunday (Gregorian computus) as MM-DD */
export function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1;
  return String(mo).padStart(2,'0')+'-'+String(da).padStart(2,'0')}
/* 🇵🇱 public holidays (days off work): fixed dates, Easter Monday, Corpus Christi (Easter + 60); Wigilia (24.12) is a day off from 2025.
   Easter Sunday and Pentecost are always Sundays. offDay = a weekend or a holiday – a pay due then comes the working day before. */
export function plHoliday(iso){const y=+iso.slice(0,4),md=iso.slice(5,10);
  if(['01-01','01-06','05-01','05-03','08-15','11-01','11-11','12-25','12-26'].includes(md)||(md=='12-24'&&y>=2025))return true;
  const e=easter(y),ed=new Date(Date.UTC(y,+e.slice(0,2)-1,+e.slice(3))),t=Date.UTC(y,+md.slice(0,2)-1,+md.slice(3)),k=Math.round((t-ed)/864e5);
  return k==1||k==60}
export const offDay=iso=>{const w=new Date(iso+'T12:00:00').getDay();return w==0||w==6||plHoliday(iso)};
