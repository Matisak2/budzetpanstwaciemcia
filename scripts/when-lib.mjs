// ⏰ When the automats send (pure functions, tested in tests/calc.mjs): notify.mjs – at most one morning and one evening message a day,
// mail.mjs – the backup on the first Sunday of a month (~21:00, second chance on Monday), the summary on the 1st–2nd (9–13), the year on 1–2 January.
/* the notification slot now: 'm' (7–10), 'e' (20–22), 'test'; null = not the time; 'sent' = already sent today (market/pushlog) */
export function pushSlot({hour,today,mode='auto',log={}}){if(mode=='test')return'test';const s=hour>=7&&hour<11?'m':hour>=20&&hour<23?'e':null;
  return !s?null:log[s]==today?'sent':s}
/* which e-mails go now (market/maillog keeps the month / year already sent) */
export function mailPlan({today,hour,weekday,mode='auto',log={}}){const ym=today.slice(0,7),dom=+today.slice(8),auto=mode=='auto';
  /* a second chance the next day (GitHub sometimes skips a scheduled start, Gmail can fail): Monday after the first Sunday, the 2nd of the month */
  const firstSun=(weekday=='Sun'&&dom<=7)||(weekday=='Mon'&&dom>=2&&dom<=8);
  /* 🔍 the month-end backup for Claude's monthly analysis (Mati 11.12): right after midnight on the 1st – the month is closed, so it has everything;
     a late GitHub start (or a skipped one) still sends it on the 1st or 2nd. The first-Sunday backup is skipped on a day the month-end one went. */
  const mbak=mode=='test-koniec'||(auto&&dom<=2&&log.mbackup!=ym);
  /* the month-end backup went today or yesterday → no first-Sunday backup, also not as the Monday second chance (1.08.2027 = Sunday; przegląd 13.12) */
  const y=new Date(today+'T12:00:00Z');y.setUTCDate(y.getUTCDate()-1);const fresh=log.mbackupAt==today||log.mbackupAt==y.toISOString().slice(0,10);
  return{mbak,backup:mode=='test-kopia'||(auto&&firstSun&&hour>=21&&log.backup!=ym&&!fresh),
    year:mode=='test-rok'||(auto&&today.slice(5,7)=='01'&&dom<=2&&hour>=9&&hour<14&&log.year!=today.slice(0,4)),
    sum:mode=='test-podsumowanie'||(auto&&dom<=2&&hour>=9&&hour<14&&log.sum!=ym)}}
/* market.mjs (kursy i ceny): the evening run of a day (from 18:00 Polish time). GitHub sometimes starts scheduled runs many hours late (24–27.11.2026:
   after midnight) – a run before 18:00 counts as the evening of the day before, if that one was not fetched yet. Returns the day the run counts
   for (written to market/rates.sched), or null = nothing to do. „Run workflow” (manual) always runs. */
export function marketDay({today,hour,sched=true,last=''}){if(!sched)return today;
  const d=hour>=18?today:(()=>{const x=new Date(today+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-1);return x.toISOString().slice(0,10)})();
  return last>=d?null:d}
