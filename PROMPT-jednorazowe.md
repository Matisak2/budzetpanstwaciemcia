# Etap Y2. 🔸 Jednorazowe – polecenie dla okna Claude

Jak zacząć w nowym oknie: napisz „Zrób etap według `PROMPT-jednorazowe.md`”.
Pomysł z próbnego raportu miesięcznego (Claude, 11.12.2026). Mati zgodził się 13.12.2026 i zatwierdził próg 300 zł.
Przed pracą przeczytaj `CLAUDE.md` (zasady, testy, praca w wielu oknach). Szczegóły modułów sprawdzaj w `ARCHITEKTURA.md` przez `grep -n`.
Na początku poproś Matiego o kopię (⚙️ → Pobierz kopię).

## Po co
Duże zakupy, które się nie powtórzą, psują „normalny poziom” wydatków.
Przykład z października 2026: jesienne zakupy ubrań Werci, kurs WNL i wyprawka kotów zawyżyły średnie. Przez to:
- „Wypełnij średnimi” podpowiada za dużo,
- porównania w mailu pokazują pozorne „−74%”,
- 🛟 poduszka liczy miesiące od zawyżonej średniej.

## Jak ma działać (uzgodnione z Matim)
1. **Okienko wydatku:** przełącznik „🔸 Jednorazowe”, obok „🤝 Za kogoś”. Krótki opis: „nie psuje średnich – zakup, który się nie powtórzy”.
   - Pokazuje się tylko dla wydatku (`type=='exp'`) od **300 zł** (30000 groszy).
   - Przy edycji pokazuje się zawsze, gdy wpis już jest oznaczony, także gdy kwota spadła poniżej 300 zł. Wtedy da się znacznik zdjąć.
   - Zmień **oba pliki**: `index.html` i `demo/index.html`. Robot porównuje ich treść.
2. **Pole wpisu:** `once:true`. Brak pola = zwykły wydatek, więc stare wpisy nie wymagają migracji. Zapis jak przy `forWho` w `sheet.js` (ok. linia 258):
   - zdjęcie znacznika = `once:false` w zapisie,
   - nigdy nie zmieniaj wpisu w miejscu, tylko nowa lista.
   - Sprawdź `firebase/firestore.rules`: czy pola wpisu nie są na liście dozwolonych. Jeśli są, dopisz `once` i powiedz Matiemu, że trzeba wgrać zasady.
3. **Wydatek liczy się normalnie** (bez zmian) w:
   - saldzie, 🪙 drobnych i sumie wydatków miesiąca (`agg`),
   - planie danego miesiąca (`actuals` – „wydane 3 804 z 500” ma zostać prawdą),
   - Rejestrze, podsumowaniu roku i sklepach.
4. **Nie liczy się do „normalnego poziomu”.** Najprościej jedną flagą w `logic.js`, np. opcja `base` w `actuals`/`agg`/`aggTot`, która pomija `t.once`. Uwaga: `aggTot` zapamiętuje wyniki, więc klucz pamięci musi uwzględniać opcję. Miejsca:
   - `avgActuals` (`logic.js`) – a przez nią: podpowiedź planu i „Wypełnij średnimi” (`debts.js` `toPlanH`/`fillAvg`, `app.js` ok. l. 91), „Na dziś” (`todayui.js` ok. l. 67), zamknięcie miesiąca (`close.js` ok. l. 72) i `anomalies` („🔎 Nietypowo dużo” – średnia bez jednorazowych; sam bieżący miesiąc też bez nich, żeby oznaczony zakup nie krzyczał),
   - `cushionP` – średnie wydatki `avgE` (🛟 poduszka: karta, doradca, mail),
   - `seasonal`, `fireH` w `savings.js` (średnia z 12 mies.), średnie w `advisorui.js` (ok. l. 138 i 358),
   - mail z podsumowaniem `scripts/mail-lib.mjs` `monthStats`: kolumny „średnio 3/6 mies.”, „poprzedni”, „rok temu”, `up/down` („Co się najbardziej zmieniło”), `record` i wnioski `insights` porównują **bez jednorazowych**. Liczby „ten miesiąc” zostają pełne, ale z dopiskiem „w tym 🔸 jednorazowe X zł”. Porównanie „ten miesiąc ↔ średnia” ma iść bez jednorazowych po obu stronach.
5. **Widoczność:**
   - w Rejestrze / liście wpisów mały znaczek 🔸,
   - w Budżecie (nagłówek miesiąca albo karta wydatków) i w Analizie: „w tym 🔸 jednorazowe X zł · zwykły miesiąc Y zł”, tylko gdy X > 0,
   - w mailu z podsumowaniem lista 🔸 jednorazowych miesiąca (zabezpieczenie przed nadużywaniem znacznika).
6. **Lupa** (`findSumP`): bez zmian.

## Oznaczenie wpisów z października 2026 (Mati: „poznaczaj te wydatki”)
Zrób **jednorazową migrację** przy starcie aplikacji: pierwszy zalogowany telefon oznacza `once:true` te wpisy po `id`, jeśli istnieją, nie są usunięte i nie mają jeszcze pola `once`.
- Zapis zwykłą drogą zapisu wpisów (nowa lista), z flagą w `households/main` (np. `onceMig:1`, dopisz do `BACKUP_KEYS` w `logic.js`), żeby zrobić to tylko raz.
- Bez toastu. Wystarczy jedna linijka w „Co nowego”: „Oznaczyliśmy październikowe duże zakupy jako 🔸”.
- W demo nic nie migruj, ale dodaj przykładowy wpis 🔸 w danych demo.

Lista (wydatki 16–31.10.2026; w repozytorium są tylko identyfikatory, bo repo jest publiczne – kwot nie wpisuj):
- kurs: `tmvwob138qfqy`, `tmvo4e0u9caqr`
- jesienne zakupy ubrań Werci 18–19.10: `tmvfmdz9aafjn`, `tmvfm1cb1srli`, `tmvfm0y39gcoy`, `tmvfm3a8qfjgq`, `tmvfm44w59xox`, `tmvfm0i5xqn6l`, `tmvfm3kekeri5`, `tmvfm3su18nhe`
- wyprawka kotów: `tmvs09tu9atbg`, `tmvs0acgvczd9`, `tmvee4x7rzswo`, `tmvee5dhx78zy`, `tmvblgk1v2svw`, `tmvee4g88ig7l`, `tmvee3rw5suvk`

Część wpisów jest poniżej 300 zł. Migracja oznacza je mimo to, bo to jedne zakupy rozbite na kilka wpisów. Przełącznik przy edycji i tak się pokaże, bo wpis jest już oznaczony (pkt 1).
Wpisy, których nie ma albo są usunięte, pomiń po cichu. Po wdrożeniu powiedz Matiemu, ile wpisów oznaczono: widać to w telefonie, np. w Analizie października.

## Na koniec (jak każdy etap)
- `NEWS` w `help.js` i `NEWS_V` w `guide.js`: kolejny wolny numer `v` (80 zajął raport miesięczny – weź 81, chyba że inne okno zajęło też ten).
- `HELP` w `help.js`: wpis „🔸 Jednorazowe” z `v` = numer NEWS. Opisz różnicę z 🏷️ projektem jednorazowym: projekt wyrzuca wydatek **poza budżet**, a 🔸 zostawia go w budżecie i planie, tylko nie psuje średnich.
- `ARCHITEKTURA.md`: pole `once`, opcja w `logic.js`, migracja `onceMig`.
- Testy:
  - `tests/calc.mjs`: średnie, poduszka i `monthStats` z wpisem 🔸 i bez niego, z niezależnie policzonymi liczbami,
  - `tests/flows.mjs`: zaznacz 🔸 w okienku, zapisz, edytuj, zdejmij,
  - `tests/screens.mjs`, jeśli dochodzi ekran.
- `CACHE` w `sw.js` +1. Lokalnie wszystkie polecenia z `CLAUDE.md`, potem `git pull --no-rebase` i push na `main`.
- Odhacz etap w `PLAN.md` i usuń ten plik (`PROMPT-jednorazowe.md`) w tym samym commicie. Zostanie w historii git.
- Napisz Matiemu po polsku, prosto: co się zmieniło i co zrobić (odświeżyć aplikację).
