# Budżet M&W

Wspólna aplikacja budżetu domowego Matiego i Werci – PWA bez frameworków (HTML, CSS, moduły ES w `js/`), dane w Firebase (Firestore).

- Aplikacja: https://matisak2.github.io/budzetpanstwaciemcia/ · wersja demo: https://matisak2.github.io/budzetpanstwaciemcia/demo/
- Zasady pracy: `CLAUDE.md`; opis architektury i modelu danych: `ARCHITEKTURA.md`; plan rozwoju: `PLAN.md` (historia w `PLAN-archiwum.md`).
- Automaty (GitHub Actions): kursy i ceny (`market.yml`), powiadomienia (`notify.yml`), maile z kopią i podsumowaniem (`mail.yml`), zasady Firebase (`rules.yml`, ręcznie), testy i publikacja (`test.yml`).
- Doradca inwestycyjny: `DORADCA-START.md`; instrukcje dla okien Claude: `PROMPT-*.md` (audyt, raport miesięczny).
- Testy lokalnie (te same co robot – szczegóły w `CLAUDE.md` → Testowanie): `npx eslint -c tests/eslint.config.mjs js/ demo/ sw.js scripts/`, `node --check` każdego pliku, `node tests/calc.mjs`, `node tests/imports.mjs`, `node tests/cache.mjs <commit przed zmianą>`, `node tests/sdk.mjs`, `node tests/screens.mjs`, `node tests/flows.mjs`, `node tests/restore.mjs --demo`.
