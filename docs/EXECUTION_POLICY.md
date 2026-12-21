# EXECUTION POLICY — ControlBalance

Adaptacja zasad pracy właściciela do skali tego projektu (pojedynczy
developer-agent, brak CI, V1 bez zależności zewnętrznych).

## 1. Tryb pracy: AUTO-ADVANCE UNTIL OWNER GATE

Agent wykonuje pracę sekwencyjnie w małych micro-epizodach:

```
Analiza/Implementacja → Weryfikacja (manualny test / smoke check)
  → commit lokalny w Git → wpis w ROADMAP.md (tabela Log postępu)
  → AUTOMATYCZNIE kolejny micro-epizod
```

Agent ZATRZYMUJE SIĘ wyłącznie gdy:
a) Osiągnięty jest formalny Owner Gate (patrz AGENTS.md §5) —
   ukończenie aktywnego GOALa z ROADMAP.
b) Napotkany jest głęboki blocker architektoniczny wymagający decyzji
   właściciela, lub przekroczony limit 2 prób naprawy tego samego błędu.
c) Wymagana byłaby zmiana ROADMAP.md / ARCHITECTURE_MANIFEST.md.

## 2. Inteligentna diagnoza błędów (Smart Failure Handling)

V1 nie ma frameworka testowego (brak build stepu — patrz Architecture
Manifest). Weryfikacja odbywa się przez:
- Smoke-check w headless/browser preview (jeśli dostępny) lub manualną
  checklistę (patrz `docs/TEST_CHECKLIST.md`, tworzony razem z każdym
  modułem).
- Błędy w konsoli JS traktowane jak "czerwona suita" — analiza root-cause:
  czy to błąd logiki, czy błędne założenie w checkliście/teście manualnym.

Zasada: jeśli błąd jest prosty lub teza testu/checklisty była błędna —
agent poprawia i kontynuuje. Limit: **maksymalnie 2 próby naprawy tego
samego błędu** w ramach jednego micro-epizodu. Po 2 nieudanych próbach —
STOP i raport do właściciela (opis błędu, co wypróbowano, hipoteza
dlaczego nie działa).

Gdy w V2 pojawi się backend — wprowadzamy `pytest`/`vitest` i ta sekcja
jest aktualizowana (wymaga wpisu w ROADMAP jako zmiana strategii).

## 3. Faza teorii przed implementacją (dla nietrywialnych problemów)

Dla problemów wykraczających poza "oczywisty kod" (np. niezawodność
powiadomień w tle, strategia synchronizacji offline-first, integracja
z API zdrowia):
1. **Faza teorii:** krótkie rozeznanie w dokumentacji/dyskusjach
   (MDN, dokumentacja API, GitHub Issues relevantnych projektów) —
   zrozumieć ograniczenia i sprawdzone wzorce.
2. **Faza adaptacji:** dopiero potem wybór konkretnego podejścia,
   z notatką w ROADMAP (sekcja "Zarejestrowane ryzyka") jeśli odkryto
   istotne ograniczenie.

To nie dotyczy prostych, lokalnych zadań UI (np. dodanie pola formularza)
— tam faza teorii byłaby przeszacowaniem.

## 4. Zarządzanie problemami pobocznymi

Usterki niezwiązane z aktywnym GOALem → wpis w ROADMAP.md sekcja
"Zarejestrowane ryzyka / wnioski na przyszłość", bez zbaczania z bieżącej
pracy.

## 5. Git

- Repozytorium lokalne (`git init` w katalogu projektu).
- Branch główny: `main`. Bez force-push, bez `--no-verify`.
- Commit po każdym micro-epizodzie (patrz AGENTS.md §4).
