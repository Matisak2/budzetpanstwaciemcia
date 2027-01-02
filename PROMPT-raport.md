# 🔍 Raport miesięczny Claude – instrukcja dla automatycznej sesji

Uruchamia ją co miesiąc zaplanowane zadanie Claude: 1. dnia miesiąca o 6:00, z zapasem o 8:00, 10:00 i 12:00 (czas polski).
Ostatnia szansa: osobne zadanie w **pierwszą środę miesiąca o 20:20** (Mati 2.01.2027 – 1 stycznia próby przerwał limit użycia Claude). Startuje w każdą środę; gdy dzień miesiąca > 7, kończy od razu.
Raport przychodzi do Matiego i Werci jako mail z Gmaila Matiego. Ustalenia Matiego (11–13.12.2026): **ton bezpośredni**, raport **do obojga**, wzór = próbny raport za listopad 2026 (zaakceptowany).

## 🔒 Prywatność – najważniejsze
- Repozytorium jest **publiczne**. Danych z kopii (kwot, opisów, adresów) **nigdy** nie zapisuj w repo i niczego nie commituj.
- Pliki robocze trzymaj tylko w katalogu tymczasowym sesji (scratchpad).
- Niczego nie zmieniaj w danych aplikacji (Firebase). Raport tylko czyta kopię.
- Adresów e-mail nie wpisuj nigdzie poza samym wysłaniem maila.

## Krok 1 – czy to w ogóle pora
- **M** = poprzedni, właśnie zamknięty miesiąc (np. 1 stycznia 2027 → grudzień 2026). Nazwa po polsku małymi literami, np. „grudzień 2026”.
- **Czy raport już wyszedł?** W Gmailu szukaj `in:sent subject:"Raport miesięczny" newer_than:10d` (pierwsza środa może być 7. dnia). Jeśli jest raport za M (także „poprawiony”), zakończ bez niczego.
- **Kopia:** szukaj `subject:"Kopia na koniec miesiąca" has:attachment newer_than:10d`. Mail musi mieć w temacie nazwę M. Załącznik `budzet-koniec-RRRR-MM.json.gz` pobierz narzędziem do załączników Gmaila.
- **Brak kopii:**
  - przed 12:00 zakończ bez niczego (następny start spróbuje znowu),
  - o 12:00 i w pierwszą środę o 20:20 wyślij **tylko Matiemu** krótki mail „🔍 Raport miesięczny – brak kopii za M”. Napisz w nim, co zrobić: GitHub → Actions → „Maile” → „Run workflow” → tryb `test-koniec`, a potem w aplikacji Claude napisać „zrób raport za M”. Zakończ.

## Krok 2 – liczby
- Repozytorium (publiczne): `https://github.com/matisak2/budzetpanstwaciemcia`. Jeśli nie ma go w sesji, sklonuj je do katalogu tymczasowego.
- Nic nie trzeba instalować: skrypt używa tylko plików `js/` i `scripts/mail-lib.mjs` (Node 18+).
- Uruchom: `node scripts/raport-dane.mjs <plik.json.gz> RRRR-MM > <scratchpad>/dane.json`.
- Co jest w wyniku:
  - `summary` – te same obliczenia co aplikacja i mail z podsumowaniem; **kwoty w groszach**; kategorie (`cat`) i pozycje (`sub`, „Kategoria / Pozycja”) są już po nazwach,
  - pozostałe pola – **kwoty w złotych**: `positions` (każda pozycja miesiąc po miesiącu + plany), `newMonthPlan`, `accounts` (salda na początek i koniec M), `entries` (wszystkie wpisy M), `fixed`, `yearly`, `debts` (tylko niespłacone: `left` = ile zostało na koniec M, `rate` = oprocentowanie), `goals`, `projects`.
- `inflation` – inflacja rok do roku w % (`RRRR-MM: %`, GUS). Za M zwykle jeszcze jej nie ma (GUS podaje ok. 15. dnia następnego miesiąca) – weź ostatnią i napisz, z którego jest miesiąca.
- `usage` – licznik „📊 Czego używamy” (`null` w starszych kopiach): `byPerson` = ile razy w ostatnich 3 miesiącach, `neverOpened` = nikt nigdy nie otworzył, `notLately` = kiedyś tak, ostatnio nie, `firstDay` = od kiedy liczy. `appVersion` = wersja aplikacji.
- `offBudget:true` = projekt poza budżetem (np. wyjazd) albo „🤝 Za kogoś”. Pokaż osobno, nie wliczaj do budżetu.
- `once:true` (po etapie Y2) = 🔸 jednorazowe. Liczy się do miesiąca, ale nie do porównań i średnich. Wypisz je osobno.
- **Poprzedni raport:** znajdź w Gmailu `in:sent subject:"Raport miesięczny"` (najnowszy przed M) i przeczytaj jego rady oraz limity. Sekcja 7 je rozlicza.
- **Odbiorcy:** te same adresy, do których poszedł najnowszy mail „📊 Budżet M&W – podsumowanie miesiąca” (wychodzi 1. dnia ok. 9:00; jeśli dzisiejszego jeszcze nie ma, weź poprzedni). Otwórz cały wątek i skopiuj adresy z pól odbiorców, nie z podglądu wyszukiwania. Jeśli nie da się ustalić obu adresów, wyślij tylko Matiemu, na adres nadawcy maila z kopią.

- **Początek nowego miesiąca:** kopia może już mieć wpisy z 1. dnia i później. Uruchom skrypt także dla nowego miesiąca i sprawdź je przed sekcjami 5 i 6: spłacone długi (`debt`, „Spłata całości” – poza budżetem), wypłaty, przelewy na oszczędności, bieżące salda. (2.01.2027 raport błędnie podał spłacone długi jako czekające.)

## Krok 3 – analiza (tylko z liczb, nic nie zmyślaj)
Ton bezpośredni, ale życzliwy: nazywaj rzeczy po imieniu („to jest dług, który rośnie”), bez moralizowania. Pochwal konkretnie to, co poszło dobrze.
- **Zdrowie, terapia, leki:** nigdy ich nie oceniaj i nie proponuj na nich oszczędzać. Najwyżej urealnij plan.
- **Porównania:** z poprzednim miesiącem, ze średnią z 3 i 6 miesięcy, z tym samym miesiącem rok temu (gdy jest).
  - Gdy historii jest mało, powiedz to uczciwie (aplikacja działa od 22.10.2026, październik częściowo uzupełniany wstecz).
  - Uwzględnij sezon: grudzień to święta i prezenty, styczeń – roczne opłaty itp.
- **Szukaj:**
  - trendów kategorii (lepiej / gorzej),
  - przekroczeń planu i planów nierealnych w obie strony,
  - drobnych częstych zakupów, które razem robią dużą kwotę,
  - subskrypcji (dublujące się usługi, podwyżki),
  - rat i zakupów na raty (Allegro Pay itp.),
  - poduszki bezpieczeństwa (`summary.cushion` = ile miesięcy wydatków) na tle wpłat na IKE/IKZE,
  - nierówności Mati ↔ Wercia (fakty, bez wytykania),
  - wpisów źle przypisanych do kategorii.
- **Inflacja (`inflation`):** to zmiana rok do roku, więc porównuj ją tylko z wydatkami i pensjami sprzed roku. Gdy nie ma jeszcze danych sprzed roku, nie wyciągaj z niej wniosków.
- **Wyliczaj efekt roczny rad** („~640 zł rocznie”).

## Krok 4 – mail
- Temat: **`🔍 Raport miesięczny – <M>`**, np. „🔍 Raport miesięczny – grudzień 2026”. Krok 1 szuka po tym temacie.
- Wysyłka narzędziem Gmail `send_message`: `htmlBody` + krótki `body` tekstowy (3–4 zdania: ocena i kroki).
- **Styl HTML** jak w próbnym raporcie:
  - tło `#fdf6ee`, karty z zaokrągleniem 16px, czcionka `Nunito,Segoe UI,Arial,sans-serif`, max szerokość 580px, tylko style inline,
  - pastele: ocena `#fef3c7`, dobrze `#dcfce7`, źle `#fff1f2`, limity `#eef2ff`, pomysły `#fefce8`, pozostałe `#fff`; zielony `#15803d`, czerwony `#be123c`, szary `#64748b`,
  - na dole przycisk „Otwórz Budżet M&W” (`https://matisak2.github.io/budzetpanstwaciemcia/`, tło `#a7f3d0`) i stopka „Raport przygotował Claude na podstawie kopii z <data>”.
- **Sekcje, w tej kolejności:**
  1. **⚡ Ocena** – jedno zdanie w tytule i 2–3 zdania: lepiej, gorzej czy podobnie i dlaczego.
  2. **📌 Miesiąc w liczbach** – przychody, wydatki w budżecie, osobno poza budżetem (wyjazdy, 🤝) i 🔸 jednorazowe, odłożone (% przychodów), plan (% wykonania), średnio dziennie, poduszka w miesiącach.
  3. **✅ Gdzie się poprawiliście** i **⚠️ Gdzie jest gorzej albo źle** – konkretne kwoty, „było → jest”.
  4. **🕳️ Gdzie pieniądze uciekają bez sensu.**
  5. **🎯 Limity na nowy miesiąc** – tabela: pozycja · Wasz plan (`positions[].plan[newMonth]`, gdy jest) · moja propozycja (+ krótko dlaczego). 8–12 pozycji, które naprawdę coś zmieniają. Zawsze wiersz „🛟 Przelew na Poduszkę”, dopóki poduszka < 3 miesięcy. Pod tabelą: efekt (ile zostaje / ile na poduszkę).
  6. **🧭 Co zrobić – 3–5 kroków** – z efektem rocznym.
  7. **🔁 Czy zeszłe rady zadziałały** – każda rada i limit z poprzedniego raportu: ✅ / ⚠️ / ❌ z liczbą.
  8. **💡 Co warto dodać do aplikacji** – 1–3 pomysły wynikające z danych, oznaczone „do decyzji Matiego”. Nie powtarzaj pomysłów z poprzednich raportów ani tego, co już jest w `PLAN.md` / `PLAN-archiwum.md` (sprawdź `grep`).
     Gdy `usage.firstDay` jest sprzed co najmniej 2 miesięcy: podpowiedz też 1–2 rzeczy do schowania albo uproszczenia z `neverOpened` / `notLately`. Najpierw sprawdź w `NEWS` (`js/help.js`) i `git log`, czy funkcja nie jest nowa, i pomiń rzeczy rzadkie z natury (podsumowanie roku, PIT, wczytanie kopii, instrukcje).
- Kwoty po polsku: spacja tysięcy, „zł”, bez groszy (chyba że < 100 zł).
- Długość: tyle, żeby przeczytać w 3–4 minuty na telefonie.

## Krok 5 – koniec
- Nic nie commituj.
- Dane w scratchpadzie możesz zostawić; sesja i tak zniknie.
- Jeśli coś poszło nie tak (np. skrypt nie działa po zmianach w aplikacji), napraw to na kopii u siebie i zrób raport. **Nie wysyłaj poprawek do repo** – opisz problem Matiemu w krótkim osobnym mailu tylko do niego.
