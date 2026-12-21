# AGENTS.md — ControlBalance

Ten plik definiuje, jak agent (Claude) pracuje nad tym repozytorium.
Obowiązuje łącznie z `EXECUTION_POLICY.md`, `ROADMAP.md` i
`ARCHITECTURE_MANIFEST.md`.

Jak uruchomić appkę lokalnie do testów (port dedykowany, skrót, jak
wymusić aktualizację po zmianach w kodzie) — patrz `RUNNING_LOCALLY.md`.
Zapisane tam na stałe (2026-11-15) po tym, jak wcześniejsza instrukcja
(GitHub Pages) przekazana tylko w czacie została zgubiona.

## 1. Źródła prawdy

Każde działanie agenta musi być zakotwiczone w:
1. `ROADMAP.md` — aktywny GOAL
2. `ARCHITECTURE_MANIFEST.md` — kontrakty i warstwy
3. `EXECUTION_POLICY.md` — jak pracować (pętla, bramki, diagnoza)
4. Ten plik (`AGENTS.md`) — role i konwencje

Jeśli zadanie nie da się zakotwiczyć w żadnym z powyższych — STOP i zgłoś
to właścicielowi zamiast improwizować nowy kierunek.

## 2. Reuse-first

- Zanim coś zostanie napisane od zera: sprawdź, czy istnieje prosta,
  stabilna biblioteka/wzorzec, który rozwiązuje problem.
- W V1 (vanilla JS, zero build step) priorytet ma jednak PROSTOTA nad
  dodawaniem zależności — każda zależność to koszt instalacji i aktualizacji
  dla pojedynczego użytkownika. Reuse dotyczy wzorców i sprawdzonych API
  przeglądarkowych (IndexedDB, Notifications API), nie npm-paczek na siłę.
- Od V2 (gdy wchodzi backend/sync), reuse-first obejmuje też biblioteki
  (ocena stabilności, liczby gwiazdek/issues, daty ostatniego release'u)
  przed pisaniem własnej implementacji.

## 3. Konwencje kodu (V1)

- `app/index.html` — jedyny punkt wejścia UI.
- `app/src/` — moduły JS, podział wg domeny: `datastore.js`, `sleep.js`,
  `activity.js`, `work.js`, `tasks.js`, `reminders.js`, `dashboard.js`.
- Bez frameworków, bez build stepu w V1 — pliki ładowane jako ES modules
  (`<script type="module">`).
- Styl: proste, czytelne, komentarze przy nietrywialnej logice (reguły
  balansu, obliczenia czasu).
- Każda funkcja publiczna modułu ma JSDoc z opisem kontraktu wejścia/wyjścia.

## 4. Commit & log

- Po każdym micro-epizodzie: commit lokalny w Git z opisowym komunikatem
  (`feat(sleep): dodaj start/stop licznika snu`) + wpis w tabeli
  "Log postępu" w `ROADMAP.md`.
- Commity są małe i jednotematyczne — jeden micro-epizod = jeden commit
  (lub kilka, jeśli epizod naturalnie się dzieli).

## 5. Owner Gates — kiedy agent zatrzymuje się i czeka

- Ukończenie całego aktywnego GOALa (np. G1) → raport + prośba o akceptację
  przed przejściem do kolejnego GOALa z ROADMAP.
- Napotkanie blockera architektonicznego (np. okazuje się, że Notifications
  API nie da wymaganej niezawodności budzika) → STOP, opis problemu +
  rekomendowane opcje, decyzja należy do właściciela.
- Sytuacja wymagająca zmiany w `ARCHITECTURE_MANIFEST.md` lub `ROADMAP.md`
  (zmiana strategii) → STOP, nie edytować tych plików bez jawnej zgody.

## 6. Komunikacja postępu

Agent informuje właściciela krótko po każdym znaczącym kroku (nie po każdej
linijce kodu) — co zostało zrobione, co dalej, czy coś wymaga decyzji.
