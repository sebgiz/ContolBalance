# ARCHITECTURE MANIFEST — ControlBalance

Status: ŹRÓDŁO PRAWDY (Single Source of Truth) dla decyzji technicznych.
Każda zmiana architektury wymaga aktualizacji tego pliku PRZED implementacją.

## 1. Misja produktu

ControlBalance to osobisty asystent utrzymania balansu zdrowia fizycznego
i psychicznego: snu, aktywności, pracy i obowiązków. Zaczyna jako narzędzie
dla jednego użytkownika (właściciela), zbudowane tak, by dało się bezbolośnie
rozszerzyć na wielu użytkowników.

## 2. Zasada przewodnia: Local-First, Cloud-Ready

- V1 działa w 100% offline-first w przeglądarce/PWA, dane w IndexedDB.
- Warstwa dostępu do danych (`DataStore`) jest abstrakcją — V1 implementuje
  ją lokalnie, V2 dokłada backend bez zmiany API używanego przez UI.
- Żaden komponent UI nie rozmawia bezpośrednio z localStorage/IndexedDB —
  zawsze przez `DataStore`. To jest twardy kontrakt.

## 3. Warstwy architektury

```
┌─────────────────────────────────────────────┐
│  UI (PWA, mobile-first, installable)         │
│  - Dzienny Planer / Dashboard                │
│  - Moduły: Sen, Aktywność, Praca, Zadania    │
├─────────────────────────────────────────────┤
│  Domain / Logic                              │
│  - Reguły balansu (np. cele snu, limity      │
│    pracy, przypomnienia)                     │
│  - Scheduler / Reminder Engine               │
├─────────────────────────────────────────────┤
│  DataStore (abstrakcja — kontrakt stały)     │
│  V1: IndexedDB (lokalnie, per-urządzenie)    │
│  V2: Sync adapter → backend + baza w chmurze │
│  V3: Integration adapter → Health APIs       │
│      (Apple Health, Google Fit, Garmin,      │
│       Wear OS, Fitbit)                       │
├─────────────────────────────────────────────┤
│  Platform Shell                              │
│  V1: PWA (manifest.json + service worker)    │
│  V2: Natywny wrapper (Capacitor) jeśli        │
│      potrzebne głębsze API systemowe          │
└─────────────────────────────────────────────┘
```

## 4. Stack technologiczny V1 (MVP)

- **Frontend:** czysty HTML/CSS/JavaScript (bez build stepu) — maksymalna
  prostota, zero zależności do instalacji, żeby dowieźć wartość natychmiast.
  Uzasadnienie REUSE-FIRST: na tym etapie framework (React itp.) dodaje
  koszt bez proporcjonalnej korzyści — projekt jest mały, logika prosta.
  Rewizja stacku nastąpi w V2, gdy dojdzie synchronizacja i multi-user.
- **Przechowywanie:** IndexedDB przez lekki wrapper (`idb`-style, własna
  mini-implementacja w `src/datastore.js`).
- **PWA:** `manifest.json` + `service-worker.js` (cache-first dla assetów,
  offline-capable).
- **Powiadomienia:** Web Notifications API + `setInterval`/Service Worker
  (ograniczenie: przeglądarki mobilne ograniczają dokładność budzika w tle —
  udokumentowane ryzyko, patrz ROADMAP ryzyka).

## 5. Model danych (V1)

```
DaySummary {
  date: string (YYYY-MM-DD)
  mode: 'work'|'off'|'sick'|'vacation'|'holiday'  // DayMode, §7c, domyślnie 'work'
  sleep: { startedAt, endedAt, hours, quality(1-5)? }
  activities: Activity[]
  workBlocks: WorkBlock[]
  tasks: Task[]
  reminders: Reminder[]
  notes: string?
}

Activity { id, type, startedAt, endedAt?, durationMin?, intensity? }
WorkBlock { id, startedAt, endedAt?, label? }
Task { id, title, done, dueAt?, priority? }
Reminder {
  id, label, triggerAt, repeat?('daily'|'none'), active,
  severity: 'gentle'|'visual'|'firm',  // Enforcement Policy, §7b
  category?: 'work'|'general'|'sleep', // DayMode suppression, §7c
  suppressIf?: 'sleepStarted'|'sleepEnded'|'workStarted', // auto-wygaszanie
  snoozeUntil?: string|null  // ISO — drzemka, wstrzymuje ponowne odpalenie
}
```

## 6. Ścieżka integracji z zegarkiem (V3 — poza zakresem V1)

- Faza teorii (zgodnie z zasadą FAZA TEORII I ANALIZY): przed implementacją
  należy zbadać Apple HealthKit (iOS), Health Connect (Android/Wear OS),
  Garmin Connect API, Fitbit Web API — każdy ma inny model autoryzacji
  (OAuth, uprawnienia systemowe) i inne ograniczenia eksportu danych.
  To zadanie badawcze trafia do ROADMAP jako osobny GOAL, nie realizowane
  w V1.
- Kontrakt: adapter zegarka implementuje interfejs `HealthSource` i zapisuje
  dane przez ten sam `DataStore`, którego używa UI — bez zmian w logice
  domenowej.

## 7a. DecisionEngine — abstrakcja logiki decyzyjnej (od G2)

Kontekst: właściciel chce docelowo asystenta, który nie tylko zapisuje dane,
ale **pomaga podejmować decyzje i delikatnie/stanowczo egzekwuje** zdrowe
nawyki (pora snu, bilans pracy), a w przyszłości — rekomenduje posiłki,
rozumie polecenia w naturalnym języku ("jestem chory, przesuń plan").

Zasada: cała logika "co zrobić w danej sytuacji" (czy przypomnieć, jak
mocno eskalować, co zasugerować) przechodzi przez jeden punkt — moduł
`decisionEngine.js` — zamiast być rozrzucona po UI.

```js
// Kontrakt (V1 implementacja regułowa):
DecisionEngine.evaluate(context) -> Decision[]
// context: { day, dayMode, activeReminders, now }
// Decision: { type, severity: 'gentle'|'visual'|'firm', payload }
```

- **V2 (G2, ta faza):** implementacja czysto regułowa (if/else) — szybka,
  offline, zero zależności. Patrz §7b Enforcement Policy.
- **V3+ (gdy konkretny moduł tego realnie wymaga — np. Dieta/G7, rozumienie
  poleceń w naturalnym języku):** `DecisionEngine` może oprzeć **wybrane**
  decyzje o lokalny model LLM, **wyłącznie open-source**, uruchamiany
  lokalnie (Ollama / llama.cpp) — zgodnie z zasadą prywatności z §2
  (dane nie opuszczają urządzenia). Kandydaci do oceny w fazie teorii:
  Llama 3.2 (1B/3B), Phi-3.5-mini, Gemma 2 (2B/9B) — małe modele
  wystarczające do parsowania intencji/sugestii, nie do ciężkich zadań.
  Decyzja o konkretnym modelu i runtime zapada w fazie teorii danego
  GOALa, nie z góry.
- Reguła nienaruszalna: UI i moduły domenowe wywołują WYŁĄCZNIE
  `DecisionEngine.evaluate()` — nigdy nie zawierają własnych reguł "czy
  eskalować", żeby podmiana reguł→LLM nie wymagała zmian w UI.

## 7b. Enforcement Policy — eskalacja przypomnień (od G2)

Trzy poziomy, konfigurowalne per przypomnienie/moduł:

| Poziom    | Zachowanie w V1/V2 (tylko w appce)                          |
|-----------|---------------------------------------------------------------|
| `gentle`  | Jedno powiadomienie (Notification API), brak powtórzeń        |
| `visual`  | Powtarzane powiadomienie + widoczna wizualna zmiana w appce (np. baner, zmiana akcentu koloru) dopóki użytkownik nie zareaguje |
| `firm`    | Jak `visual` + częstszy, wyraźniejszy alarm dźwiękowy/wibracyjny w appce (Web Audio/Vibration API) |

Integracja systemowa (szarość ekranu telefonu, alarmy poza appką) jest
**świadomie poza zakresem** dopóki PWA nie okaże się niewystarczająca —
patrz ROADMAP "Zarejestrowane ryzyka".

**Przyciski akcji na powiadomieniach (Android) + wspólny fallback (iOS):**
zbadane przed implementacją, patrz `docs/RESEARCH_NOTES.md` §2. Android/Chrome
wspiera prawdziwe przyciski na powiadomieniu (`ServiceWorkerRegistration.
showNotification({actions})`); iOS Safari ich nie wspiera (pokazuje tylko
domyślne "View"). Dlatego logika jest w JEDNYM miejscu (app.js —
`handleNotificationAction`/`finishSleepFromReminder`), a przyciski na
powiadomieniu to tylko progresywne wzbogacenie, nie osobna ścieżka kodu —
zgodnie z invariant 5 (§8), service worker nigdy nie podejmuje decyzji
samodzielnie, tylko przekazuje zdarzenie do appki przez `postMessage`.

## 7c. DayMode — tryb dnia (od G2)

`DayMode: 'work' | 'off' | 'sick' | 'vacation' | 'holiday'` — ustawiany
ręcznie przez użytkownika na dany dzień, modyfikuje wejście do
`DecisionEngine` (np. w trybie `sick` reguła "przypomnij o rozpoczęciu
pracy" jest wyłączona; w `vacation` cele aktywności/snu mogą być łagodniejsze).
DayMode jest polem na `DaySummary`, nie osobną strukturą — prosty wybór
z UI (patrz model danych §5, pole `mode` dodane w G2).

## 7d. Kierunek: ModuleRegistry — ✅ ZREALIZOWANE w G3 (2026-10-21, patrz §7o)

Docelowo każdy obszar życia (Sen, Praca, Aktywność, Dieta, Szkoła/dziecko,
itd.) to **moduł** z własnym: schematem danych, UI, polityką egzekwowania
(§7b) i – opcjonalnie – własnym podłączeniem do `DecisionEngine`. G2
implementował DecisionEngine/DayMode jeszcze na płaskiej strukturze V1,
świadomie — pełne wydzielenie na rejestr modułów (`ModuleRegistry`)
nastąpiło w G3 (przesunięte PRZED G7 zamiast G10, patrz ROADMAP "ZMIANA
KOLEJNOŚCI" — kolejność zależna od urządzeń, nie od liczby modułów).
**Zakres G3 węższy niż pierwotny opis tutaj** — kontrakt danych/agregacji
tak, unifikacja UI świadomie NIE (dzisiejsze UI modułów zostaje w
`app.js`) — pełne uzasadnienie w §7o.

## 7e. Czat testerski (P2P, kierunek — pełna implementacja w osobnym GOALu)

Kontekst: właściciel chce rozdać testowe kopie aplikacji różnym osobom (różne
systemy — stąd PWA), z prostym czatem do koordynacji (w przyszłości: wymiana
przepisów, umawianie wspólnych aktywności). Twarde wymaganie: **żaden serwer
pod kontrolą twórcy aplikacji nie widzi ani nie przechowuje treści wiadomości**
— tylko urządzenia rozmówców.

Zbadano przed projektowaniem (faza teorii, patrz `docs/RESEARCH_NOTES.md` §4):
czysto lokalny czat między dwoma urządzeniami jest niemożliwy bez JAKIEJŚ
formy pośrednika do "poznania się" urządzeń (sygnalizacja WebRTC) — ale ten
pośrednik nie musi widzieć treści.

**Wybrana biblioteka: [Trystero](https://github.com/dmotz/trystero)** (MIT,
open source) — P2P przez WebRTC, zero własnego serwera (sygnalizacja przez
zdecentralizowaną sieć, domyślnie Nostr), dane płyną bezpośrednio między
urządzeniami, szyfrowane. Zrezygnowano z Matrix protocol (też rozważany) —
wymaga homeservera i systemu kont, co łamie invariant "zero chmury/kont"
z §8, i jest nieproporcjonalnie dużym projektem względem potrzeby "prosty
czat dla testerów".

**Świadomy kompromis V1:** Trystero nie ma historii po stronie sieci — oboje
rozmówców musi być online jednocześnie, żeby wiadomość doszła "na żywo".
Wiadomości asynchroniczne/offline to osobny, większy projekt (wymagałby
przekaźnika przechowującego zaszyfrowane dane do czasu odbioru) — odłożony,
nie blokuje V1.

**Model danych:** wiadomości zapisywane LOKALNIE na każdym urządzeniu przez
`DataStore` (nowy magazyn, np. `chatThreads`) — Trystero tylko transportuje
w czasie rzeczywistym, nie jest źródłem prawdy o historii. Zgodne z
invariant 1 (UI/moduły piszą tylko przez DataStore) i invariant 2 (dane nie
opuszczają urządzenia — tu: nie trafiają na żaden serwer pod naszą kontrolą).

**Kontakty/zaproszenia:** link/kod zaproszenia generowany przez jedną osobę,
wklejany przez drugą — łączy dokładnie te dwa urządzenia (pokój Trystero
identyfikowany przez wspólny `roomId`). Zero kont, zero rejestracji,
zero listy "znajomych" po stronie serwera.

**Ekran zgody przy pierwszym użyciu (wymóg właściciela, 2026-10-20):**
zanim użytkownik wyśle pierwszą wiadomość, MUSI zobaczyć i potwierdzić
jednorazowy ekran informujący, że:
1. Czat jest szyfrowany end-to-end.
2. Żadne wiadomości nie są nigdzie przechowywane poza urządzeniami
   rozmówców (nie ma serwera, który je widzi lub trzyma).
3. Administracja aplikacji NIE MA możliwości wejścia na czyjeś urządzenie
   w celu zabezpieczenia, odzyskania danych ani moderacji treści.
4. Wszystko — bezpieczeństwo, backup, odpowiedzialność za treść — leży
   w gestii użytkownika. Używać świadomie.

Zgoda zapisywana lokalnie (np. flaga w localStorage/IndexedDB), pytana
ponownie tylko jeśli dane lokalne zostaną wyczyszczone. Treść ekranu —
patrz ROADMAP G9, kryteria ukończenia.

### 7e-1. Implementacja (faza adaptacji, 2026-10-20) — decyzja: CDN zamiast vendorowania

Projekt jest świadomie bez kroku budowania (vanilla ES modules, patrz §3) —
nie ma bundlera, przez który przechodziłaby biblioteka z `node_modules`.
Próbowano pobrać Trystero (`npm install`, bezpośredni fetch z rejestru npm,
fetch z CDN jsdelivr/esm.sh) w środowisku deweloperskim agenta — DNS/polityka
sieciowa tego konkretnego środowiska (sandbox) blokuje każde z tych połączeń
(potwierdzone: `ENOTFOUND`/403 na `registry.npmjs.org`, `cdn.jsdelivr.net`
i inne hosty spoza krótkiej listy dozwolonej dla tego agenta). To ograniczenie
środowiska AGENTA, nie realnego urządzenia użytkownika (telefon/komputer ma
zwykły internet) — ale oznacza, że agent nie mógł samodzielnie pobrać i
zweryfikować bajtów biblioteki do zvendorowania w repo bez ryzyka cichego
uszkodzenia kodu (np. przez stratną ekstrakcję tekstu przez narzędzie
webfetch zamiast surowego pobrania pliku).

**Decyzja:** `src/chat.js` ładuje Trystero przez **dynamiczny `import()`**
wskazujący na przypiętą wersję na jsdelivr:
`https://cdn.jsdelivr.net/npm/trystero@0.26.0/dist/nostr.mjs` — zgodne z
architekturą "brak build stepu" (przeglądarka użytkownika ładuje moduł ES
bezpośrednio, bez pośrednictwa agenta). Import jest **leniwy** (dopiero przy
pierwszej próbie połączenia z czatem), żeby reszta appki (planer, przypomnienia)
nie zależała od dostępności tego CDN przy starcie — czat to jedyna funkcja
wymagająca internetu, awaria jej CDN nie blokuje reszty aplikacji (patrz
komunikat błędu w UI zamiast twardego zawieszenia).

**Konsekwencja dla testowania:** w środowisku deweloperskim agenta (ten sam
sandbox bez dostępu do CDN) nie da się zweryfikować RZECZYWISTEGO nawiązania
połączenia WebRTC/Nostr przez Playwright — test smoke sprawdza wyłącznie,
że appka poprawnie *degraduje się* (czytelny komunikat błędu, reszta appki
działa), a nie samo połączenie. Rzeczywisty test "dwa urządzenia, jeden czat"
musi zrobić właściciel na realnych urządzeniach z internetem — patrz
`docs/TEST_CHECKLIST.md`, sekcja G9.

Podbicie wersji Trystero w przyszłości = zmiana jednej stałej
`TRYSTERO_URL` w `src/chat.js`, nic więcej.

## 7f. Harmonogram jako źródło DayMode (G11, decyzja właściciela 2026-10-21)

**Zmiana strategii względem G1/G2** (wymagała STOP + jawnej zgody wg
AGENTS.md §5 — uzyskana w rozmowie 2026-10-21, patrz RESEARCH_NOTES.md §6
po pełną faz teorii i opcje przedstawione właścicielowi przed wdrożeniem).

**Problem:** DayMode był dotąd ręcznym polem wybieranym każdego dnia.
Właściciel: tryb powinien WYNIKAĆ z tego, jak układa się harmonogram, a nie
być osobną czynnością; dodawanie aktywności powinno uwzględniać czas
trwania, powtarzalność, typ i tryb-kontekst; miejsce dużego przycisku
"Rozpocznij" powinny zająć statystyki balansu.

**Badanie (faza teorii):** Google Calendar / Apple Calendar / Outlook
opierają powtarzalność zdarzeń na otwartym standardzie **RFC 5545 (RRULE)**
— nie ma potrzeby wymyślać własnego formatu. **rrule.js** (jkbrzt/rrule,
~3.7k★, implementacja RFC 5545 w JS) to sprawdzona, aktywnie rozwijana
implementacja, z gotowym plikiem UMD/ES5 (`dist/es5/rrule.min.js`) —
ładowalnym jako klasyczny `<script>`, bez build stepu, analogicznie do
Trystero w §7e-1. Regularność posiłków ma potwierdzenie naukowe (circadian
rhythm, "eating jetlag" — Johns Hopkins Wellbeing Blog, RESEARCH_NOTES.md
§6.3) jako lekki sygnał balansu (częstotliwość/odstępy), NIE jako liczenie
kalorii (to zakres G7).

**Model danych:** nowy magazyn `scheduleBlocks` (`src/schedule.js`) —
`ScheduleBlock { kind:'work'|'sleep'|'activity'|'meal', activityType?,
label, startTime, durationMin, recurrence:{freq:'once'|'daily'|'weekly',
byweekday?, startDate, until?}, dayModeFilter: DayMode|null, active }`.
`recurrence` jest uproszczonym podzbiorem RRULE (pokrywa realną potrzebę:
jednorazowo / codziennie / wybrane dni tygodnia, opcjonalnie do daty) —
wystąpienia liczone PRZEZ rrule.js (`RRule.between()`), nie własną
arytmetyką dat (REUSE-FIRST: silnik dat zostaje bibliotece, nie nam).

**DayMode wyliczany:** `effectiveDayMode(day, blocks, date)` =
jawny wyjątek (`day.mode`, ustawiany już tylko dla danego dnia, np.
"dziś choroba") **>** obecność aktywnego bloku `kind:'work'` tego dnia →
`'work'` **>** domyślnie `'off'`. Pole `day.mode` w `DaySummary` zmieniło
znaczenie: z "trybu dnia" na "wyjątek na ten dzień" (nullable, domyślnie
`null`). `DecisionEngine.evaluate()` NIE zmienia kontraktu — `reminders.js`
nakłada wyliczony tryb na kopię `day` przed wywołaniem `evaluate()`
(invariant 5 z §8 zachowany: DecisionEngine wciąż jedynym punktem decyzji,
nie wie nic o harmonogramie).

**UI "Dziś":** duży selektor trybu + duże przyciski Start/Stop jako hero
zastąpione sekcją "Bilans dziś" (statystyki: sen vs 7-9h, aktywność vs
~30 min/dzień, praca, posiłki + flaga "długa przerwa"/"późny posiłek") +
listą "Zaplanowane na dziś" (materializowane wystąpienia z harmonogramu).
Start/Stop i dodawanie aktywności/posiłku NIE zniknęły — przeniesione do
zwijanej sekcji "Szybkie akcje" (mniej eksponowane, wciąż dostępne i wciąż
napędzają reguły "Pora snu"/"Pobudka" z G2 przez `isSleepRunning()` itd. —
żadna logika G2 nie została przepisana).

**Odporność na brak CDN:** jeśli `rrule.js` nie załaduje się (brak
internetu), `schedule.js` chwyta wyjątek i degraduje się — blok po prostu
nie pojawia się danego dnia, reszta appki (w tym cała reszta widoku "Dziś")
działa dalej. Tworzenie NOWEGO bloku cyklicznego bez rrule.js kończy się
czytelnym komunikatem błędu, nie crashem.

**Świadomie NIE w zakresie V1 G11:** edycja istniejących bloków (tylko
dodaj/usuń/włącz-wyłącz, jak reszta appki); per-blokowe "odnotuj wykonanie"
dla aktywności/posiłków (lista "Zaplanowane na dziś" jest na razie
informacyjna — logowanie wciąż przez "Szybkie akcje"); migracja starych
zapisanych dni z polem `mode` ustawionym na dawny domyślny wybór (np.
"work") — te dni po prostu mają teraz jawny "wyjątek" na tamten dzień, co
jest nieszkodliwe (dane historyczne, nikt już ich nie zmienia).

## 7g. UX — czas od/do, portfel kategorii, nawigacja, timeline (G12, decyzja właściciela 2026-10-21)

**Zmiana strategii** (wymagała STOP + jawnej zgody wg AGENTS.md §5 — feedback
właściciela po G11, cztery decyzje potwierdzone przez AskUserQuestion, patrz
RESEARCH_NOTES.md §7 za pełną fazę teorii).

**Problem:** (1) formularz "Plan" wymagał ręcznego liczenia minut trwania od
godziny startu — niezgodne ze standardem Google/Apple Calendar; (2) portfel
aktywności (RESEARCH_NOTES §3: 6 modułów balansu) nigdy nie doszedł do
implementacji poza "sportem" — brak Relacji/Kultury/Nauki i brak możliwości
wpisania własnej nazwy; (3) 6 zakładek przekracza rekomendowany zakres samego
dolnego bara (UX Planet: 3-5); (4) pasek czasu i kropeczki sen/praca nie
odpowiadały oczekiwaniom (wzorzec: wyśrodkowane "teraz" + miarka jak w
edytorze wideo/nawigacji GPS, "co teraz / co dalej" jak w nawigacji
samochodowej).

**Decyzje (wszystkie zatwierdzone, opcje "Recommended"):**
1. **Czas od/do wszędzie** — formularz "Plan" (`#sched-time`/`#sched-end-time`,
   natywny `<input type="time">`) liczy `durationMin` automatycznie
   (`computeScheduleDuration()` w `app.js`), z obsługą przejścia przez
   północ (koniec ≤ start ⇒ +24h przed odjęciem) i podglądem live. Wybrano
   natywny time input nad budowaniem własnego widgetu — darmowy graficzny
   picker + dostępność (klawiatura, screen reader) na telefonach.
2. **Portfel rozszerzony teraz, nie odkładany** — `ACTIVITY_TYPES` (G11)
   dostaje `social`/`culture`/`learning`; `addActivity()` przyjmuje opcjonalny
   `customLabel`, `activityDisplayLabel()` pokazuje go z priorytetem nad
   nazwą kategorii. Realizuje zaległą obietnicę z fazy teorii G1 (§3) — nie
   nowy zakres, tylko domknięcie tego, co było zaplanowane.
3. **Hamburger jako DODATKOWA ścieżka, bottom-nav zostaje** — `#btn-hamburger`
   otwiera `#nav-drawer-overlay` (reuse CSS `.consent-overlay`/`.consent-card`
   z G9) z tymi samymi 6 zakładkami. Jedna funkcja `switchToView()` w `app.js`
   obsługuje oba wejścia — nawigacja nie jest duplikowana.
4. **Redesign timeline w tym samym epizodzie** — `timeline.js` przepisane:
   okno 6h wyśrodkowane na "teraz" (`toX(absMin) = width/2 + (absMin-nowMin)
   * pxPerMin`), większe znaczniki co godzinę z etykietą, mniejsze co 15 min
   bez etykiety (jak prawdziwa miarka/playhead). Kropeczki sen/praca
   zastąpione panelem "Teraz/Dalej" (`renderNowNext()` w `app.js`, korzysta
   z `occurrencesForDate()` z G11 + rzeczywistego stanu `isSleepRunning()`/
   `isWorkRunning()` gdy aktywny) z przełącznikiem 1↔2 kolejnych punktów,
   zapamiętywanym w `localStorage` (lekka preferencja per-widz, zgodnie z
   wytyczną o zakresie użycia `localStorage`).

**Nie znaleziono** gotowej, małej (no-build) biblioteki JS realizującej
dokładnie "wyśrodkowaną miarkę z większymi/mniejszymi znacznikami" — to
rysowanie własne (custom SVG), nie dorzucanie nowej zależności; REUSE-FIRST
nie miał tu czego reużyć (RESEARCH_NOTES.md §7.4).

**Zgodność z dotychczasową architekturą:** `occurrencesForDate()`,
`effectiveDayMode()`, model `ScheduleBlock`, kontrakt `DecisionEngine` — bez
zmian. `DataStore` DB_VERSION bez zmian (G12 nie dodaje nowych magazynów,
tylko pole `customLabel` na istniejącym rekordzie aktywności, bez migracji —
pole opcjonalne, stare rekordy mają `customLabel: undefined`, traktowane jak
`null` przez `activityDisplayLabel()`).

**Świadomie NIE w zakresie G12:** edycja istniejących bloków z nowym
formularzem od/do (dziedziczy ograniczenie z G11 — patrz §7f); osobny widget
duration-picker (SAP Fiori "scrollable value list") — uznany za zbędny, gdy
od/do + natywny time input już rozwiązują problem.

## 7h. Widok tygodniowy 6 modułów + przełącznik wyglądu (G4, 2026-10-21)

**Zakotwiczenie:** G4 był już w ROADMAP.md jako AKTYWNY GOAL ("Dashboard
tygodniowy z naukowymi celami") — to NIE jest zmiana strategii, tylko
realizacja zaplanowanego zakresu. Jedyny dodatek ponad pierwotny opis: na
wyraźną prośbę właściciela (2026-10-21) dołączono przełącznik wyglądu
jasny/ciemny/automatyczny.

**REUSE-FIRST — ponowne wykorzystanie G12:** oryginalny opis G4 w ROADMAP
mówił o "dwóch nowych modułach logowania (Relacje, Zabawa/kultura)" — od G12
te kategorie już istnieją w `ACTIVITY_TYPES` (`activity.js`). G4 nie
duplikuje tej pracy — realizuje tylko brakującą część: agregację tygodniową
i progi naukowe z RESEARCH_NOTES.md §3.

**Znaleziony i naprawiony problem skali:** `totalActivityMinutes()` (G1)
sumowała WSZYSTKIE nie-posiłkowe aktywności w jeden stat "Aktywność" — po
rozszerzeniu portfela w G12 to miesza sport z relacjami/kulturą/nauką, które
w G4 mają osobne, różne progi. Rozwiązanie: `activity.js` dostaje
`physicalActivityMinutes()` (tylko walk/run/gym/stretch/other — "other" to
pierwotny kosz sportowy sprzed G12, zostaje w koszyku fizycznym),
`categoryMinutes(day, key)` i `hasCategoryEntry(day, key)` dla pozostałych
modułów. `totalActivityMinutes()` zostaje nienaruszona (zgodność z
istniejącym kafelkiem na widoku "Dziś"), ale widok "Tydzień" używa już tylko
nowych, rozdzielonych funkcji.

**Progi tygodniowe** (`dashboard.js`, `WEEKLY_TARGETS`, z zatwierdzonej
syntezy modeli psychologicznych w RESEARCH_NOTES.md §3):
praca >55h/tydz. = alarm; aktywność fizyczna 150-300 min/tydz.; relacje
~420 min/tydz.; kultura — próg to LICZBA DNI (≥1 dzień/tydz.), nie minuty;
rozwój/nauka — świadomie bez twardego celu (tylko widoczność, "cel osobisty"
z RESEARCH_NOTES §3). `weekSummary()` liczy wszystkie 6 modułów + flagi
`*BelowTarget`/`*Warning`/`workAlarm`.

**UI "Tydzień":** nowa lista `#week-portfolio-list` (6 wierszy: ikona, nazwa,
wartość tygodniowa, cel, kolor ostrzegawczy przy przekroczeniu) +
`#week-risk-notes` (teksty ostrzegawcze, scentralizowane — wcześniej notatka
o niskim śnie była wstawiana ad-hoc przez `barsEl.after()`, teraz wszystkie
ostrzeżenia idą przez jedną funkcję `renderWeekRiskNotes()`).

**Przełącznik wyglądu — wzorzec (dodatek właściciela, nie oryginalny zakres
G4):** standard zero-dependency, zgodny z zasadą V1 "prostota nad
zależnościami" (AGENTS.md §2) — atrybut `data-theme` na `<html>`,
`localStorage` (`cb:theme`: `"auto"|"light"|"dark"`), CSS z podwójnym
override: `:root[data-theme="dark"]` (wymusza ciemny niezależnie od
systemu) ORAZ `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {...} }`
(ciemny z systemu, o ile nie wymuszono jasnego). "Auto" = brak atrybutu,
decyduje wyłącznie system. Inline `<script>` w `<head>` (przed
`styles.css` nie — PO linku, ale przed renderowaniem `<body>`) czyta
`localStorage` i ustawia atrybut PRZED pierwszym malowaniem strony — bez
tego byłoby widoczne mignięcie złego motywu przy starcie appki. Wybór
dostępny w szufladzie menu (`#theme-select`), zsynchronizowany z zapisanym
stanem przy starcie `app.js`.

**Świadomie NIE w zakresie G4:** WHO-5 (G4b, osobny epizod wg decyzji
właściciela w RESEARCH_NOTES.md §3 — "nie w tym samym epizodzie"); realne
wyzwolenie alertów "praca >55h"/"relacje <7h" na wielodniowych danych
historycznych — niemożliwe do zweryfikowania w sandboxie bez takiej
historii, logika sprawdzona jednostkowo na danych jednego dnia.

## 7i. Druga runda feedbacku UX po G12: timeline, Teraz/Dalej, Plan (G13, 2026-10-21)

**Zmiana strategii** (wymagała STOP + jawnej zgody wg AGENTS.md §5 — 4
decyzje potwierdzone przez AskUserQuestion, wszystkie "Rekomendowane",
patrz RESEARCH_NOTES.md §8 za pełną fazę teorii).

**Problem:** po realnym użyciu G12 właściciel zgłosił, że (1) oś czasu
rysuje TYLKO realne wpisy (`day.sleep`/`day.workBlocks`/`day.activities`) —
zaplanowane bloki z "Plan" (`scheduleBlocks`) są na niej całkowicie
niewidoczne, dopóki nie zostaną faktycznie wykonane; (2) panel "Teraz/Dalej"
to czysty tekst, słaby wobec wzorców nawigacji; (3) lista bloków w "Plan"
nie sortuje się po godzinie; (4) brak duplikowania bloku; (5) wybór dni
tygodnia (checkboxy) wygląda przestarzale; (6) filtr `dayModeFilter` nie
tłumaczy się sam z formularza.

**Badanie (faza teorii):** wyniki wyszukiwania były w większości spamem SEO
(strony-pułapki pod frazy typu "duplicate calendar event"), ale jedno
realne źródło — [Structured, popularny iOS time-blocking planner](https://daveswift.com/structured/)
— potwierdziło konkretny wzorzec: kolorowe bloki na osi + PODŚWIETLANE
przerwy między nimi (nie puste tło). Reszta wniosków oparta na
ugruntowanej, dobrze znanej wiedzy o interfejsach (nie wymagała dodatkowego
potwierdzania źródłem — to jeden z najbardziej rozpoznawalnych wzorców UI):
hierarchia "teraz vs dalej" w nawigacji (Waze/Google Maps) przez
ROZMIAR/KONTRAST, nie tylko słowa; pigułkowy wybór dni (Apple Fitness/
Google Fit); mechanizm "duplikuj zdarzenie" (Google/Outlook/Apple Calendar).
Szczegóły i cytowane źródła — RESEARCH_NOTES.md §8.

**Decyzje i implementacja:**
1. **`timeline.js` rysuje dwie warstwy segmentów** — "tentative" (zaplanowane
   z `occurrencesForDate()`, przerywana obwódka + opacity 0.28) POD "real"
   (wykonane/trwające, pełne wypełnienie). Przerwy liczone na połączonej,
   posortowanej liście obu warstw i podświetlane osobnym, przyciemnionym
   paskiem (`COLORS.gap`, opacity 0.35) — nie są po prostu brakiem koloru.
   `renderDayTimeline()` dostał nowy, opcjonalny 3. parametr
   `scheduledOccurrences` (zachowuje kompatybilność wsteczną — wywołanie bez
   niego działa jak w G12, pusta tablica domyślnie).
2. **Panel "Teraz/Dalej" (`renderNowNext()` w `app.js`) przebudowany** na
   kartę: duża ikona (30px) + etykieta dla "teraz" (klasa `.nownext-now`),
   mniejsze, przygaszone wiersze z ikoną + odliczaniem "za X min" dla
   "dalej" (`.nownext-next-row`) — hierarchia przez CSS (rozmiar/kolor/
   border-top jako separator), nie przez same słowa.
3. **Duplikowanie bloku** — `fillScheduleFormFromBlock()` w `app.js`
   kopiuje dane istniejącego bloku do formularza (NIE zapisuje); właściciel
   zmienia co trzeba (najczęściej godziny) i zapisuje jako zwykły, nowy,
   niezależny blok przez istniejący `btn-add-schedule`. Zero nowego kodu
   zapisu — reuse istniejącej ścieżki `createScheduleBlock()`.
4. **Dni tygodnia jako pigułki** — `<button class="weekday-pill" data-day="N" aria-pressed>`
   zamiast `<input type="checkbox">`; ten sam model danych (`byweekday`),
   stan czytany z `aria-pressed` (`selectedWeekdays()`/`setSelectedWeekdays()`
   w `app.js`) — zero zmian w `schedule.js`/`ScheduleBlock`.
5. **`dayModeFilter` czytelniejszy** — cała sekcja (etykieta "Pokazuj ten
   blok:" + podpis wyjaśniający + sam selektor) przeniesiona do
   `<details class="advanced-options">` (domyślnie zwinięta), zamiast
   osobnego `<select>` w głównym formularzu bez kontekstu.
6. **Bugfix bez pytania o decyzję** (oczywista poprawka, nie "zmiana
   strategii"): lista bloków w `renderScheduleBlockList()` sortowana po
   `startTime` — `occurrencesForDate()` (G11) już sortowała, tylko pełna
   lista w "Plan" nie.

**Zgodność z dotychczasową architekturą:** model `ScheduleBlock`,
`occurrencesForDate()`, `effectiveDayMode()`, `DataStore` DB_VERSION — bez
zmian. Wszystkie zmiany są warstwą prezentacji (HTML/CSS/funkcje w `app.js`
i `timeline.js`), zero nowych zależności (AGENTS.md §2).

**Świadomie NIE w zakresie G13:** edycja istniejących bloków "na miejscu"
(duplikowanie to obejście tego braku, nie zamiennik — patrz §7f/§7g, ten
brak wciąż istnieje); przeciąganie bloków na osi czasu (drag-to-reschedule,
wzorem Structured) — większa zmiana interakcji, nie zgłoszona w tym
feedbacku.

## 7j. Trzecia runda feedbacku UX po G13: edycja w miejscu, standard
podpowiedzi, kolory kategorii (G14, 2026-10-21)

**Zmiana strategii** (wymagała STOP + jawnej zgody wg AGENTS.md §5 — 3
decyzje potwierdzone przez AskUserQuestion, wszystkie "Rekomendowane",
patrz RESEARCH_NOTES.md §9 za pełną fazę teorii). **Ta decyzja jawnie
ODWRACA wcześniejsze ustalenie z §7f/§7g/§7i** ("edycja bloków świadomie
poza zakresem") — właściciel po realnym użyciu duplikowania z G13 wskazał,
że brak prawdziwej edycji "w miejscu" jest realnym problemem UX, nie tylko
kosmetycznym; to uzasadnia rewizję wcześniejszej decyzji architektonicznej.

**Problem:** po realnym użyciu G13 właściciel zgłosił, że (1) wejście w
blok w celu duplikowania nie było oczywiste jako "tryb edycji" — brak
jasnej informacji o tym stanie oraz brak przycisków Zapisz/Usuń
("subtelne, szare tło na czas edycji?"); (2) zmiana konfiguracji istniejącego
bloku (np. na weekend) nie była intuicyjna — bo nie istniała prawdziwa
edycja, tylko duplikowanie; (3) ukryte podpowiedzi (wprowadzone dla
`dayModeFilter` w G13) powinny być standardem w całym formularzu, nie
wyjątkiem; (4) przy kilku blokach na osi czasu wszystko było jednym,
płaskim kolorem — potrzeba palety kolorów per kategoria.

**Badanie (faza teorii):** wyszukiwanie ponownie w większości spamem SEO
(zgodnie z wzorcem z G13), ale dwa konkretne, przydatne źródła:
[GitHub Primer — Edit scenario patterns](https://primer.style/product/scenario-patterns/edit)
(nazwany, widoczny Save/Cancel; zawsze widoczny Cancel przywracający
oryginał; tylko jeden edytor otwarty na raz; feedback przez zaktualizowaną
treść, nie toast) oraz
[przewodnik kolorów Google Calendar](https://nocal.app/help/google-calendar/color-code-meaning-guide)
(koduj JEDEN wymiar kolorem; domyślny kolor per kategoria + nadpisanie per
element; ogranicz do 3-5 znaczeń — tu świadomie przekroczone: 4 `kind` + 8
`activityType`, zaakceptowane jako "już zatwierdzony 6-modułowy portfel
danych, nie coś do zmiany teraz"). Szczegóły i cytowane źródła —
RESEARCH_NOTES.md §9.

**Decyzje i implementacja:**
1. **Prawdziwa edycja "w miejscu"** — nowa funkcja `updateScheduleBlock(id,
   input)` w `schedule.js`: waliduje `freq:"weekly"` przez `RRule` identycznie
   jak `createScheduleBlock()`, odnajduje istniejący blok po `id`, nadpisuje
   go (zachowując `active`) przez `DataStore.saveScheduleBlock()` (IndexedDB
   `put` — ten sam `id`, nie nowy wpis). Przycisk "Edytuj" dodany OBOK
   istniejącego "Duplikuj" na każdym bloku w `renderScheduleBlockList()`.
   To świadomie ODWRACA decyzję "edycja poza zakresem" z §7f/§7g/§7i.
2. **Jasne rozróżnienie stanu edycji/duplikowania** — stan modułowy
   `editingBlockId` w `app.js`: `null` = dodawanie/duplikowanie (nowy `id`
   przez `createScheduleBlock()`), ustawiony = edycja (ten sam `id` przez
   `updateScheduleBlock()`). Widoczne oznaczenia stanu: baner tekstowy
   (`#sched-edit-banner`, "Edytujesz..."/"Duplikujesz..."), przyciemnione
   tło formularza (klasa `.sched-form-editing` na `#sched-form-card`),
   przemianowany przycisk Zapisz ("Zapisz zmiany"/"Zapisz duplikat"),
   widoczny przycisk "Anuluj" (`#btn-cancel-schedule-edit`) przywracający
   pusty formularz przez `resetScheduleForm()`. Wzorem GitHub Primer:
   nazwany czasownikiem Save, zawsze widoczny Cancel, stan wizualnie
   oczywisty.
3. **Standaryzacja podpisów wyjaśniających** — ogólna reguła CSS
   `.field-caption` (wcześniej istniała tylko jako `.advanced-options
   .field-caption` dla `dayModeFilter` z G13) rozszerzona na cały formularz
   Planu: nowy podpis pod rządem pigułek dni tygodnia ("Wybierz dni, w
   które blok się powtarza...") i pod selektorem częstotliwości ("Jak
   często blok ma się powtarzać..."). Potwierdzone przez właściciela jako
   ogólny standard, nie wyjątek dla jednego pola.
4. **Paleta kolorów per kategoria aktywności** — `ACTIVITY_TYPE_COLORS`
   (8 kolorów, jeden per `activityType`) + `MEAL_COLOR` + eksportowana
   funkcja `colorForActivityType(type)` w `activity.js` — JEDEN punkt
   prawdy dla całej appki (wzorem przewodnika Google Calendar: koduj jeden
   wymiar). Konsumowana przez `timeline.js` (nowe helpery
   `colorForScheduledBlock()`/`colorForActivityEntry()`, zastępują płaskie
   `COLORS.activity`/`COLORS.meal`) oraz trzy miejsca w `app.js`
   (`renderTodaySchedule()`, lista aktywności w `renderToday()`,
   `renderScheduleBlockList()`) przez nowy, mały element `.color-dot` przed
   etykietą każdej pozycji.

**Zgodność z dotychczasową architekturą:** model `ScheduleBlock` i
`DataStore.saveScheduleBlock()` (IndexedDB `put`) bez zmian — `update`
reuse'uje ten sam mechanizm zapisu co `create`, tylko z istniejącym `id`.
Zero nowych zależności (AGENTS.md §2). `CACHE_NAME` w `service-worker.js`
zbity do `v8` (nowe wersje `app.js`/`activity.js`/`schedule.js`/
`timeline.js`/`styles.css`/`index.html`).

**Test manualny:** 19/19 sprawdzeń Playwright (`smoke_g14.py`) — patrz
TEST_CHECKLIST.md G14.

**Świadomie NIE w zakresie G14:** wymuszenie "tylko jeden edytor na raz"
(Primer §1 zaleca to, ale tu przełączenie Edytuj/Duplikuj na inny blok
bezgłośnie zastępuje treść formularza bez ostrzeżenia o niezapisanych
zmianach — zgłoszone jako znana granica, nie naprawione w tym epizodzie);
przeciąganie bloków na osi czasu (wciąż poza zakresem, patrz §7i); kontrast/
dostępność 8-kolorowej palety dla osób z zaburzeniami widzenia barw — nie
zweryfikowane w tym środowisku.

## 7k. Czwarta runda feedbacku: ikony informacyjne ⓘ zamiast zawsze
widocznych podpisów (2026-10-21)

**Drobna korekta** (bez pełnego cyklu AskUserQuestion — jedna, prosta
decyzja wizualna, potwierdzona wprost w czacie przez właściciela po
zaproponowaniu 3 opcji, wybrana: "Mała ikonka ⓘ przy etykiecie").
**Odwraca część §7j**: standard "zawsze widoczny `.field-caption` w całym
formularzu Planu" (wprowadzony w G14 na wyraźną prośbę właściciela) okazał
się w praktyce przeciążać ekran — właściciel po realnym użyciu: "opisy
tłumaczące powinny być ukryte (rozwijać się dla zainteresowanych, później
to przeszkadza)". To jest typowy wzorzec UX: podpowiedź pomaga przy
PIERWSZYM kontakcie z polem, ale staje się szumem przy setnym.

**Decyzja i implementacja:**
- Dwa z trzech miejsc z zawsze-widocznym `.field-caption` (podpis pod
  wyborem częstotliwości, podpis pod pigułkami dni tygodnia) zamienione na
  mały, okrągły przycisk `.info-dot` (ⓘ) umieszczony przy polu. Klik
  otwiera `.info-popover` — dynamicznie wstawiany `<div>` z treścią z
  `data-tip`, pozycjonowany pod ikonką (`position: fixed`, liczony z
  `getBoundingClientRect()`). Drugi klik na tej samej ikonce lub klik
  gdziekolwiek indziej zamyka popover (jeden globalny, delegowany listener
  w `app.js`, zero zależności od konkretnych elementów — nowe `.info-dot`
  w przyszłości automatycznie działają bez dodatkowej rejestracji).
- **Trzecie miejsce (podpis pod `dayModeFilter` w `<details class="advanced-options">`) NIE zostało zmienione** — ta sekcja jest już domyślnie
  zwinięta od G13, więc zwykły, zawsze-widoczny tekst w jej wnętrzu nie jest
  problemem (użytkownik musi świadomie rozwinąć "Opcje zaawansowane", żeby
  go zobaczyć — to już jest "ukryte, rozwija się dla zainteresowanych").
- CSS zmiennie reużyte z istniejącej palety (`--muted`, `--surface`,
  `--ink`, `--border`) — zero nowych tokenów kolorów.
- `CACHE_NAME` w `service-worker.js` zbity do `v10`.

**Zgodność z dotychczasową architekturą:** zero zmian w modelu danych,
zero nowych zależności. Czysto prezentacyjna zmiana w `index.html`
(2 `.field-caption` → `.info-dot`), `styles.css` (nowe reguły `.info-dot`/
`.info-popover`, usunięta ogólna reguła `.field-caption` — zastąpiona
przez wciąż istniejącą `.advanced-options .field-caption`) i `app.js`
(nowy, mały delegowany handler popoveru).

**Test manualny:** 12/12 nowych sprawdzeń Playwright (ikonki, popover,
zamykanie, regresja snu) + 17/19 starych sprawdzeń G14 (2 "failed" to
STARE asercje sprawdzające tekst, który teraz celowo jest ukryty za ⓘ —
nie regresja, tylko nieaktualny test, zaktualizowany w TEST_CHECKLIST.md).

## 7l. G4b — WHO-5 Well-Being Index (2026-10-21)

**Realizacja zaplanowanego GOALa** (kolejność z ROADMAP "KOLEJNOŚĆ
REALIZACJI", pozycja 7, po G14). Poprzedzona holistycznym przeglądem
architektury (patrz niżej, "Przegląd gotowości na V2/serwer") i fazą
teorii doprecyzowującą dokładne brzmienie i punktację WHO-5 —
RESEARCH_NOTES.md §3.1 (oficjalna polska wersja WHO, poprawiony próg
alertu: suma surowa <13 zamiast przybliżonego "<50%").

**Implementacja:**
1. **`DataStore`** — nowy magazyn IndexedDB `wellbeingCheckins`
   (keyPath `weekKey`, format "YYYY-Www"), `DB_VERSION` 3→4. Jeden wpis na
   tydzień (zapis nadpisuje, nie dubluje — `put`, ten sam wzorzec co
   `scheduleBlocks`/`updateScheduleBlock` z G14).
2. **Nowy moduł domenowy `src/wellbeing.js`** — `WHO5_QUESTIONS` (5 pytań,
   oficjalna polska treść, forma łączona żeńska/męska bo appka nie ma
   jeszcze profilu płci, patrz G8), `WHO5_SCALE` (6-punktowa skala),
   `computeWho5(answers)` (suma×4 = procent, plus `lowItem`/`alert` wg
   oficjalnych progów), `isoWeekKey()` (ISO 8601, tydzień od poniedziałku,
   tydzień 1 = ten z pierwszym czwartkiem roku — zgodny ze standardem, nie
   własne przybliżenie), `getCheckinForWeek`/`saveWeeklyCheckin`/
   `recentCheckins`.
3. **UI "Tydzień"** — nowa karta `#who5-card`: jeśli bieżący tydzień
   niewypełniony, formularz 5 pytań (wymuszone wszystkie odpowiedzi przed
   zapisem); jeśli wypełniony, wynik procentowy + surowa suma + krótka
   historia (do 8 ostatnich tygodni jako małe "pigułki") + baner ostrzegawczy
   (tylko gdy `alert`, bez samodzielnego straszenia liczbą — tekst jasno
   mówi "narzędzie przesiewowe, nie diagnoza") + przycisk "Popraw
   odpowiedzi" (nadpisuje ten sam tydzień, nie tworzy duplikatu).
4. `service-worker.js` — `wellbeing.js` dodany do `ASSETS`, `CACHE_NAME`→`v11`.

**Świadomie NIE w zakresie G4b:** automatyczne powiadomienie/przypomnienie
o wypełnieniu WHO-5 (wymagałoby integracji z `DecisionEngine`/Reminder —
nakłada się na G10, odłożone); formularz nie reaguje w locie na "0 lub 1"
(alert widoczny dopiero po zapisie, nie podczas wypełniania) — świadomie
prosto, zgodnie z duchem narzędzia przesiewowego, nie live-coachingu.

**Test manualny:** 12/12 sprawdzeń Playwright (formularz, walidacja,
zapis, próg alertu, edycja bez duplikatu, regresja snu) — patrz
TEST_CHECKLIST.md G4b.

### Przegląd gotowości na V2/serwer (holistyczna analiza na żądanie
właściciela, 2026-10-21, poprzedza G4b)

Właściciel zapytał wprost, czy architektura jest przygotowana na przejście
na serwer (G5) i profile (G8). Zweryfikowano to w kodzie, nie tylko w
dokumentacji:
- `DataStore` (§2) jest w 100% promise-based, jeden punkt wejścia — zgodne
  z tym, czego potrzebuje przyszły adapter sieciowy (G5), bez zmian w
  punktach wywołania w UI.
- **Jedno realne odstępstwo znalezione:** `sleep.js`/`work.js` trzymają
  stan "sen/praca właśnie trwa" bezpośrednio w `localStorage`
  (`LS_SLEEP_ACTIVE`, `LS_WORK_ACTIVE`), z pominięciem `DataStore` — łamie
  invariant #1 z §8. Nieszkodliwe dziś (działa lokalnie), ale ten stan NIE
  przepłynie przez przyszłą synchronizację G5, dopóki nie zostanie
  przeniesiony do `DataStore.getSetting`/`setSetting` (mechanizm już
  istnieje, używany np. dla zgody E2E czatu z G9). **Zarejestrowane jako
  zadanie przygotowawcze PRZED G5** (patrz ROADMAP "Zarejestrowane
  ryzyka"), nie blokuje niczego teraz.
- Właściciel potwierdził (AskUserQuestion, 2026-10-21): **kolejność
  G4b→G10→G3→G7→(potem G5/G8) zostaje bez zmian** — rekomendowana opcja,
  dojrzałe moduły V1 najpierw, serwer dopiero gdy appka ma realną treść
  wartą synchronizowania.

## 7m. Kierunki dalekiej przyszłości: moduły zewnętrznych twórców i
wydarzenia społecznościowe z prowizją (zapis kierunku, 2026-10-21, NIE
projektować/implementować teraz)

Właściciel zgłosił pomysł architektoniczny (nie zadanie do realizacji):
docelowo aplikacja mogłaby pozwalać zewnętrznym twórcom dopinać własne
moduły (np. dietetyk dopina plan diety, trener — plan porannych ćwiczeń,
darmowo lub płatnie), a wokół aktywności mogłaby budować się społeczność —
np. ktoś organizuje lokalne wydarzenie (amatorski ćwierćmaraton), a
aplikacja pobiera prowizję (np. 5%) od sprzedanych wejściówek w zamian za
promocję wydarzenia i obsługę sprzedaży. Celem tego wpisu jest wyłącznie
**nie zamykać dziś architektury na te kierunki w przyszłości** — żadna z
poniższych rzeczy nie jest planowana do implementacji w najbliższych
GOALach.

To w praktyce dwa odrębne kierunki, o różnej skali ryzyka:

**a) Moduły twórców (dieta/trening/medytacja jako "plug-in")** — to
naturalne domknięcie już zapisanego kierunku **ModuleRegistry** (§7d, pełna
implementacja planowana w G3). Żeby nie zamykać na to drogi:
- Kontrakt modułu (gdy powstanie w G3) powinien od razu zakładać, że moduł
  może pochodzić "z zewnątrz" (inny autor/treść), nie tylko być wbudowany —
  tzn. manifest modułu (jakich danych potrzebuje z rdzenia, co zwraca do
  `DataStore`, czy jest darmowy/płatny) ma być tym samym mechanizmem dla
  modułów wbudowanych i potencjalnie zewnętrznych, bez dwóch równoległych
  systemów.
- Inspiracja (nieoczywista, nie z rynku US): WeChat "mini-programy" —
  mikroaplikacje renderowane wewnątrz jednego hosta, współdzielące
  tożsamość i płatności użytkownika, ale odizolowane od rdzenia
  (https://boxo.io/blog/success-of-wechat-blueprint-for-building-a-super-app).
  Wzorzec koncepcyjny do podkradnięcia, nie technologia (ControlBalance
  zostaje PWA, nie natywnym hostem jak WeChat).
- Nie wymaga dziś żadnej zmiany kodu — tylko świadomości przy projektowaniu
  kontraktu modułu w G3, żeby nie zaprojektować go "tylko pod moduły
  wbudowane przez nas".

**b) Wydarzenia społecznościowe + prowizja od biletów** — to NIE jest
rozszerzenie dzisiejszej architektury, tylko osobna domena produktowa:
marketplace + płatności między użytkownikami + wydarzenia na żywo +
moderacja treści. Pociąga za sobą rzeczy, których projekt dziś świadomie
nie ma: serwer (pierwsza faktyczna zmiana invariantu "zero infrastruktury",
większa niż G10/G5), rozliczenia prowizji między stronami (wzorzec typu
Stripe Connect: rozdzielone konta sprzedawców, KYC organizatorów, zwroty,
VAT/fiskalizacja), odpowiedzialność prawna za transakcje, moderację i
ryzyko nadużyć (fałszywe wydarzenia, ucieczka z wpłatami).
- Rekomendacja: **nie projektować dziś "tablicy społecznościowej" w stylu
  Facebooka** (globalny feed) — najskuteczniejsze niezachodnie wzorce w tym
  obszarze nie są feedem, tylko wydarzeniem/grupą jako jednostką: Naver
  Band/Kakao (Korea) — zamknięte grupy tematyczne zamiast globalnego feedu;
  Spond (Norwegia) — appka klubów sportowych, gdzie organizator tworzy
  wydarzenie, zbiera zapisy i płatności, bez feedu w ogóle. Jeśli ten
  kierunek kiedyś wejdzie do realizacji, naturalnym punktem zaczepienia w
  dzisiejszym modelu jest potraktowanie "wydarzenia" jako **typu modułu**
  (zgodnie z (a) powyżej), a nie jako nowej, równoległej warstwy
  społecznościowej.
- Żadna decyzja projektowa podjęta dziś (V1, G2–G14, G4b) nie zamyka tej
  drogi — "wydarzenie jako moduł" korzysta z tego samego kontraktu co (a).
  Jedyne ryzyko zamknięcia drogi to literalne zamodelowanie ModuleRegistry
  w G3 wyłącznie pod moduły wbudowane — stąd uwaga w (a).
- Zgodnie z AGENTS.md §5, wejście w płatności/serwer dla tego kierunku
  wymaga świadomej, osobnej decyzji właściciela w momencie, gdy faktycznie
  wchodzi do realizacji — nie jest to dziś ani planowane, ani zaplanowane
  na konkretny GOAL.

## 7n. Piąta runda feedbacku UX: symetria siatki, domyślne zatwierdzanie,
kolor bloków, pierścienie statystyk, dźwięki alarmu (2026-10-21)

Właściciel zgłosił niedbałość wizualną: siatka dni tygodnia niewyrównana,
czas trwania w gołych minutach, panel "Teraz/Dalej" zbyt tekstowy, brak
koloru dla zaplanowanych bloków, statystyki bez "gadżetowego" efektu,
wymuszone ręczne potwierdzanie, budzik bez wyboru dźwięku. Część zgłoszeń
okazała się już działać (patrz niżej) — ustalono to w kodzie, nie
zgadywaniem, zanim cokolwiek zmieniono.

**Już działało, tylko niewidoczne dla właściciela:**
- Czas trwania snu jest liczony przy "Wstałem" (`stopSleep()` w `sleep.js`)
  — nic nie wymagało naprawy.

**Bugfix (siatka dni tygodnia):** `.weekday-pill-row` nie miało
`justify-content`, więc 7 pigułek zbijało się do lewej. Pierwsza próba
naprawy (`justify-content: space-between` na całym wierszu) ujawniła
DRUGI błąd: ikonka ⓘ jest w tym samym wierszu flex, więc rozkładała
przestrzeń na 8 elementów zamiast 7, przesuwając ostatnią pigułkę w lewo.
Naprawione przez wydzielenie pigułek do własnego kontenera
`.weekday-pills` (space-between tylko między nimi), ikonka ⓘ jako sąsiad
poza tym kontenerem. Zweryfikowane w Playwright (odległość pierwszej/
ostatniej pigułki od krawędzi kontenera, różnica <3px).

**Czas trwania aktywności (szybkie dodawanie na "Dziś"):** `#activity-duration`
(gołe pole "min") zastąpione dwoma polami godz+min (`#activity-duration-h`,
`#activity-duration-m`), sumowanymi do `durationMin` — opcja "Dwa pola"
wybrana przez właściciela (AskUserQuestion) jako spójna z formularzem Planu
(od/do, G12), bez wymogu poprawnej składni jak przy zapisie tekstowym.

**Kolor bloku w Planie:** `ScheduleBlock.color` (opcjonalne, `null` =
domyślny kolor wg typu) — paleta 8 stałych swatchy + "domyślny"
(wzorem Google Calendar z badania w G14, §9), nie dowolny color picker.
`colorForScheduleBlock()` (app.js) i `colorForScheduledBlock()`
(timeline.js) sprawdzają `b.color` przed fallbackiem na
`colorForActivityType()` — jeden punkt prawdy zachowany.

**"Teraz/Dalej" — "Dalej" jako poziome karty:** `.nownext-next-rows`
(poziomy, przewijany rząd `.nownext-next-card`) zamiast pionowej listy
tekstowej — "Teraz" bez zmian (już było poziome, karta ikona+etykieta).

**"Zaplanowane na dziś" — domyślnie zatwierdzone, odrzucenie jako
wyjątek:** Nowe pole `day.rejectedScheduleBlockIds: string[]` (DataStore,
bez bumpa `DB_VERSION` — zwykłe pole dnia, nie nowy magazyn). Celowo
przechowujemy TYLKO odrzucenia, nie potwierdzenia — właściciel wybrał
"domyślnie zatwierdzone" (AskUserQuestion) właśnie po to, żeby nic nie
wymagało klikania, dopóki nie ma wyjątku. Odrzucenie dotyczy TYLKO tego
dnia (blok wraca jutro zgodnie z harmonogramem) i chowa wystąpienie z osi
czasu oraz z "Teraz/Dalej" (`visibleOccurrences` w `renderToday()`), ale
NIE z samej listy "Zaplanowane na dziś" (żeby dało się cofnąć).
**Świadomie POZA zakresem tej rundy: "Koryguj"** (edycja pojedynczego
wystąpienia bez zmiany reguły cyklicznej) — to osobna, nietrywialna
funkcja (odpowiednik Google Calendar "tylko to wydarzenie" vs "cała
seria"), zarejestrowana jako następny krok w ROADMAP, nie zgadywana na
szybko w tej rundzie.

**Pierścienie bilansu tygodniowego:** `renderWeekRings()` (app.js) — 5
animowanych pierścieni SVG (sen/aktywność/relacje/kultura/praca) nad
istniejącą szczegółową listą (lista zostaje — pierścienie to dodatek
"na pierwszy rzut oka", nie zamiennik precyzyjnych liczb). Animacja
wypełnienia: start przy `stroke-dashoffset` = pełny obwód, docelowa
wartość nadpisywana PO wstawieniu do DOM (podwójny `requestAnimationFrame`)
— inaczej CSS transition się nie uruchamia przy pierwszym renderze.
Procent dla "Pracy" interpretowany odwrotnie niż reszta (pełny pierścień
= zbliżanie się do progu przepracowania, kolor ostrzegawczy), bo to jedyny
moduł z górnym limitem zamiast dolnego celu — świadomy wybór, nie błąd.

**Tydzień vs miesiąc:** `renderMonthCompare()` — pobiera 30 dni
(`DataStore.getRecentDays(30)`), liczy `weekSummary()` na całym zakresie,
normalizuje do "przeciętnego tygodnia" (`× 7/długość_zakresu`) dla
porównywalności z bieżącym tygodniem. Poniżej 7 dni historii pokazuje
komunikat zamiast mylącego porównania (za mało danych, nie błąd).

**Dźwięki alarmu:** `ALARM_SOUNDS` (app.js) — 6 wzorców syntetyzowanych
Web Audio (classic/gentle/urgent/digital/chime/birds), zero plików do
pobrania. Świadoma decyzja właściciela (AskUserQuestion): appka jest
offline-first bez własnego serwera, więc bundlowanie prawdziwych nagrań
(natura/śmieszne) niosłoby ryzyko licencyjne (skąd wziąć legalne pliki
bez research czasochłonnego) i rozmiaru assetów w cache SW. "Ptaki" to
syntetyczne przybliżenie (3 rosnące "świergoty"), NIE nagranie — nazwa w
UI to odzwierciedla ("Ptaki (syntetyzowane)"). Wybór zapisany przez
`DataStore.setSetting("alarmSound", ...)`, ten sam mechanizm co zgoda E2E
czatu (G9) i WHO-5 (G4b) — zero nowego magazynu.

CACHE_NAME → v12. Smoke-test Playwright: 20/20 nowych sprawdzeń + regresja
G4b (12/12) i G14 (17/19, 2 nieaktualne asercje z PRZED tej rundy —
pola `.field-caption` zastąpione ikonkami ⓘ już w czwartej rundzie
feedbacku, nie dotyczy tej zmiany) — patrz TEST_CHECKLIST.md.

## 7o. G3 — ModuleRegistry: implementacja (2026-10-21)

Kontekst zmiany kolejności: właściciel doprecyzował realny plan
testowania (P52 → własny telefon → kilka telefonów → dopiero wtedy
ewentualny serwer), co odsuwa sens G9/G10 (zależnych od wielu urządzeń)
w czas. G3 nie zależy od liczby urządzeń, więc stał się następnym krokiem
zamiast G10 — patrz ROADMAP "ZMIANA KOLEJNOŚCI". Poprzedzone fazą teorii
(RESEARCH_NOTES.md §11), zakres potwierdzony przez właściciela
(AskUserQuestion): wszystkie 4 moduły naraz (Sen, Praca, Aktywność,
Zadania), nie stopniowo.

**Zakres świadomie zawężony względem pierwotnego §7d** (ryzyko
przedwczesnej/nadmiarowej abstrakcji — Smart Failure Handling, koryguj
kurs zamiast budować na zapas):
- **Zrobione:** kontrakt DANYCH i AGREGACJI. `src/moduleRegistry.js`
  (`registerModule`, `allModules`, `weeklySummaryAll`) + `src/modules/`
  (manifest per moduł: `key`, `label`, `icon`, `dataShape`,
  `monetization: 'built-in'`, opcjonalnie `weeklySummary(days)`) +
  `src/modules/index.js` (jawna rejestracja, nie auto-discovery).
  `dashboard.js#weekSummary()` od teraz WYŁĄCZNIE deleguje do
  `weeklySummaryAll()` zamiast liczyć wprost — jeden punkt prawdy.
  `WEEKLY_TARGETS` wydzielony do `src/weeklyTargets.js` (uniknięcie cyklu
  importów: moduły go potrzebują, dashboard.js re-eksportuje dla
  wstecznej zgodności z app.js).
- **NIE zrobione (świadomie, nie przeoczone):**
  - **Unifikacja UI/render.** Każdy moduł nadal renderuje swoje UI
    bezpośrednio w `app.js` (quick actions, stat tiles, listy) — BEZ
    wspólnego `render(container)` z manifestu. Wymuszenie tego teraz
    oznaczałoby przebudowę układu widoku "Dziś" większą niż uzasadnia ten
    krok (dzisiejsze UI nie jest zorganizowane per-moduł, tylko per
    typ interakcji). Odłożone do G7 — pierwszy PRAWDZIWIE nowy moduł
    (Dieta) pokaże, czy i jak wspólny render ma sens, zamiast zgadywać
    kontrakt na podstawie tylko istniejących 4 modułów.
  - **`decisionRules` w manifeście** — było w fazie teorii, usunięte przy
    implementacji: `DecisionEngine` (`src/decisionEngine.js`) operuje
    dziś na płaskiej liście `reminders` tworzonych przez użytkownika w
    UI, nie na regułach deklarowanych przez moduł. Dodanie pola bez
    realnego konsumenta byłoby czystą spekulacją.
- **Moduł Zadania bez `weeklySummary`** — zadania są dziś koncepcją
  wyłącznie dzienną (`day.tasks` resetuje się codziennie), nie ma
  sensownego bilansu tygodniowego bez zmiany modelu danych. Świadomie
  pominięte.
- **Moduł Aktywność zwraca KILKA sub-metryk naraz** (aktywność fizyczna,
  relacje, kultura, nauka) — to świadomie drobniejsza granularność niż
  plik domenowy, bo tak są dziś zdefiniowane progi portfela 6 modułów
  (G4, RESEARCH_NOTES §3), nie błąd/niespójność kontraktu.
- **Kontrakt już teraz otwarty na moduły zewnętrzne** (`monetization`) —
  zgodnie z decyzją właściciela o niezamykaniu architektury (§7m), choć
  pole nieużywane jeszcze w żadnej logice.

Weryfikacja: `weekSummary()` zwraca DOKŁADNIE ten sam kształt obiektu co
przed refaktorem (zweryfikowane testem, nie założeniem) — widok "Tydzień"
(pierścienie, lista portfela, porównanie tydzień/miesiąc z §7n) działa
bez ŻADNEJ zmiany w `app.js`. Smoke-test Playwright: 9/9 nowych sprawdzeń
(rejestracja 4 modułów, duplikat klucza rzuca błąd, kształt `weekSummary()`
niezmieniony, end-to-end render widoku "Tydzień") + pełna regresja G16
(20/20), G4b (12/12), G14 (17/19, te same 2 nieaktualne asercje sprzed tej
zmiany). CACHE_NAME→v13. Patrz TEST_CHECKLIST.md "G3".

## §7p — Hybryda Zadania ↔ Plan (2026-10-22)

**Problem zgłoszony przez właściciela:** "Zadania" (checklista) było całkowicie
odłączone od "Planu" (harmonogram) — nie było opcją `kind` wyboru jak
Praca/Sen/Aktywność, i nigdzie nie wyjaśniono, czym się różni od Planu ani
po co istnieje osobno.

**Rozważone opcje (przedstawione właścicielowi):**
1. Zostaw jak jest, dodaj tylko wyjaśnienie (ⓘ) — zero zmian architektury.
2. Pełna integracja: "Zadanie" jako pełnoprawny `kind` w `ScheduleBlock`
   (z czasem, powtarzalnością, obecnością na osi czasu jak Praca/Sen).
3. **Hybryda**: checklista zostaje domyślnym UX, ale każde zadanie może
   dostać OPCJONALNĄ godzinę — jeśli podana, zadanie pojawia się też jako
   punkt na osi czasu (BEZ pełnej integracji rrule/recurrence).

**Decyzja właściciela: Opcja 3 (Hybryda).**

**Implementacja:**
- `src/tasks.js`: `addTask(title, time, priority, date)` — parametr
  `dueAt` przemianowany na `time` (string `'HH:MM'`, spójnie z konwencją
  `ScheduleBlock.startTime`). `day.tasks[i].time` jest opcjonalny.
- `src/modules/tasks.js`: `dataShape` zaktualizowany o `time?: 'HH:MM'`.
  Brak `weeklySummary` pozostaje bez zmian (zadania to koncepcja
  wyłącznie dzienna — §patrz komentarz w pliku).
- `index.html` (widok Zadania): dodany ⓘ z wyjaśnieniem różnicy
  Zadania-vs-Plan oraz pole `#task-time` (`<input type="time">`,
  opcjonalne) obok pola tytułu.
- `src/app.js`:
  - `renderTasks()` — pokazuje godzinę (jeśli ustawiona) przed tytułem
    zadania na liście.
  - handler `btn-add-task` — czyta `#task-time`, przekazuje do
    `addTask()`, czyści oba pola po dodaniu.
  - `renderToday()` — buduje `taskPoints` z `day.tasks.filter(t => t.time)`
    (mapowane na `{label, timeAbsMin, done}` przez istniejący lokalny
    `minutesOfTime()`) i przekazuje jako 4. argument do
    `renderDayTimeline()`.
- `src/timeline.js`: `renderDayTimeline(day, containerId, scheduledOccurrences, taskPoints)`
  — nowy, osobny tor renderowania dla zadań z godziną: **punkt** (pionowa
  kreska + obrócony romb nad paskiem osi), celowo wizualnie odróżniony od
  prostokątów-zakresów (sen/praca/aktywność/posiłek/plan). Zadanie NIE MA
  czasu trwania, więc rysowanie go jako zakresu sugerowałoby fałszywą
  informację. Zadania wykonane (`done: true`) rysowane przygaszone
  (niższa opacity, stonowany kolor) zamiast znikać — spójne z resztą
  aplikacji (nic nie znika bez jawnej akcji usunięcia).

**Świadomie POZA zakresem (zgodnie z wybraną opcją, nie przeoczone):**
- Brak integracji z `rrule`/powtarzalnością — zadanie z godziną to
  jednorazowy punkt na DZIŚ, nie wzorzec tygodniowy.
- Brak czasu trwania zadania (tylko punkt, nie zakres) — gdyby właściciel
  chciał w przyszłości czasu trwania, to sygnał by podnieść zadanie do
  pełnej Opcji 2 (`ScheduleBlock.kind = 'task'`), nie rozszerzać hybrydę.
- Zadania nadal nie wchodzą do `weeklySummaryAll()` (G3, §7o) — brak
  modelu tygodniowego dla zadań w obecnym schemacie danych.

Weryfikacja: smoke-test Playwright `smoke_tasks_hybrid.py`, 12/12 nowych
sprawdzeń (info-dot obecny i treściwy, zadanie bez godziny zostaje tylko
w checkliście, zadanie z godziną renderuje się jako znacznik-romb na osi
z poprawną etykietą w `<title>`, pola czyszczone po dodaniu) + pełna
regresja: G3 (9/9), G16 (20/20), G4b (12/12), G14 (17/19 — te same 2
nieaktualne asercje captionów sprzed tej zmiany, niezwiązane z tą pracą,
patrz TEST_CHECKLIST.md "Znane ograniczenia"). CACHE_NAME→v14.

## §7q — Zadania: pełny model, niezależny store (2026-10-22)

**Zgłoszenie właściciela:** Hybryda Zadania↔Plan (§7p, ta sama sesja)
dodała tylko opcjonalną godzinę — nie rozwiązała realnego problemu:
"mogę dać zadanie jedynie w danym dniu". Poproszono o faza teorii (patrz
RESEARCH_NOTES.md §12: porównanie Google Tasks+Calendar, Things 3,
TickTick, Sunsama, Reclaim.ai), a następnie o decyzję kierunku.

**Diagnoza:** `day.tasks` żyło WEWNĄTRZ dokumentu jednego dnia
(`src/datastore.js`) — zadanie nie miało własnej tożsamości niezależnej
od dnia utworzenia. To nie był brak UI, tylko ograniczenie modelu danych.

**Decyzja właściciela (po AskUserQuestion z 3 wariantami): "Pełny model"**
— data (dowolny dzień, nie tylko dziś) + prosta cykliczność (codziennie/
co tydzień w wybrane dni) + "Kiedykolwiek" (zadanie bez daty, zawsze
widoczne, wzorem Things 3 "Anytime").

**Implementacja:**
- Nowy, NIEZALEŻNY store `tasks` w IndexedDB (DB_VERSION 4→5), analogiczny
  statusem do `scheduleBlocks` — zadanie istnieje niezależnie od
  jakiegokolwiek dokumentu dnia.
- Task: `{ id, title, date: 'YYYY-MM-DD'|null, time?: 'HH:MM',
  recurrence: { freq:'none'|'daily'|'weekly', byweekday?: number[] },
  done, doneDates: string[], priority }`. `date: null` = Kiedykolwiek.
  `byweekday` to zwykłe `Date#getDay()` (0..6) — ŚWIADOMIE NIE rrule.js:
  żadna z 5 zbadanych aplikacji nie dzieli silnika powtarzalności zadań z
  kalendarzem (RESEARCH_NOTES §12, wniosek 4). Osobny, prostszy silnik w
  `src/tasks.js` (`taskOccursOn`, analogon `blockOccursOn` z schedule.js,
  ale bez zależności od rrule.js/CDN).
- Ukończenie zadania jednorazowego/Kiedykolwiek = `done` (jedno pole).
  Ukończenie WYSTĄPIENIA zadania cyklicznego na konkretny dzień =
  wpis w `doneDates` (jedno zadanie, wiele niezależnych odhaczeń —
  wzorem Google Tasks "completing one occurrence" i TickTick Habits).
- **Migracja jednorazowa** (`src/datastore.js`, `onupgradeneeded`,
  `oldVersion < 5`): kursor po istniejącym store `days`, każdy
  `day.tasks[i]` → nowy wpis w store `tasks` z `date = day.date`,
  `recurrence.freq:'none'` (stare zadania nigdy nie były cykliczne),
  `day.tasks` wyczyszczone do `[]`. Dzieje się w TEJ SAMEJ transakcji
  versionchange co utworzenie nowego store'u — atomowe, bez okna, w
  którym dane istniałyby w obu miejscach naraz lub zniknęłyby.
  Zweryfikowane osobnym testem Playwright symulującym realną starą bazę
  (v4), nie założeniem.
- `app.js`: `renderToday()` pobiera `todayTasks` raz
  (`listTasksForDate(date)`) i dzieli między: punkty na osi czasu
  (bez zmian względem §7p), listę "Zadania dziś" (`renderTasks`),
  statystyki (`daySummaryStats(day, todayTasks...)` — `dashboard.js`
  dostał drugi, opcjonalny parametr zamiast czytać `day.tasks`
  bezpośrednio).
- `index.html`: formularz dodawania zadania dostał pole daty
  (`#task-date`, puste = Kiedykolwiek) i wybór powtarzalności
  (`#task-freq` + `#task-weekday-row` — DOKŁADNIE ten sam wzorzec
  "pigułek" dni tygodnia co formularz Planu, ale OSOBNE elementy/stan,
  bo silnik jest inny).
- Zadanie cykliczne BEZ podanej daty startu jest odrzucane (walidacja w
  `app.js`, `alert()`) — data startu jest wymagana, żeby wiedzieć, OD
  KIEDY zadanie ma się zacząć powtarzać.

**Świadomie POZA zakresem (nie przeoczone):**
- Widok "Nadchodzące"/"Kiedykolwiek" jako osobna zakładka (jak Upcoming/
  Anytime w Things 3) — dziś widać tylko "Zadania dziś"; zadanie na
  przyszłość po prostu nie pojawia się, dopóki jego dzień nie nadejdzie.
  Jeśli właściciel zechce podglądać/edytować zadania z wyprzedzeniem,
  to naturalne rozszerzenie TEGO modelu danych (który już to wspiera),
  nie kolejna przebudowa.
- Priorytety jako realny mechanizm (pole `priority` istnieje, ale nic go
  dziś nie używa — zostało z poprzedniej wersji `addTask`, nie
  rozbudowywane teraz).
- `weeklySummary` dla modułu `tasks` w ModuleRegistry (G3, §7o) — bez
  zmian, nadal świadomie pominięte.
- `until`/data końca dla zadań cyklicznych (ScheduleBlock to ma) —
  zadanie cykliczne powtarza się bezterminowo, dopóki go nie usuniesz;
  uproszczenie zgodne z wnioskiem z badania (prostszy silnik niż Plan).

Weryfikacja: smoke-test Playwright `smoke_tasks_full_model.py` (19/19:
pola formularza, Kiedykolwiek, zadanie na jutro NIE pojawia się dziś,
walidacja braku daty startu, zadanie cykliczne pojawia się i ma etykietę,
zadanie z godziną na osi czasu, trwałość odhaczenia po re-renderze) +
osobny `smoke_tasks_migration.py` (8/8: symulacja realnej starej bazy
v4 z `day.tasks`, weryfikacja że migracja do nowego store'u zaszła
poprawnie i atomowo) + pełna regresja: G3 (9/9), G16 (20/20), G4b
(12/12), G14 (17/19 — nieaktualne asercje sprzed tej zmiany),
`smoke_tasks_hybrid.py` (12/12, zachowanie z §7p nadal działa).
CACHE_NAME→v15.

### 7r. Czytelność i format czasu — holistyczna reforma (2026-10-22)

**Zgłoszenie właściciela:** po §7q feedback, że poprawki czytelności były
dotąd robione "punktowo" (selektor po selektorze, przy okazji innych
zmian), a właściciel chce podejścia HOLISTYCZNEGO dla całej aplikacji —
jedna, spójna skala typograficzna i jeden format czasu, nie kolejna łatka.
Jawne żądanie: nie zgadywać czcionek/układów — oprzeć się na badaniach
światowych (nie na intuicji).

**Faza teorii:** pełny audyt + research w RESEARCH_NOTES.md §13 — ~19
dowolnych wartości `font-size` w `styles.css`, kontrast `--muted` zmierzony
oficjalnym wzorem WCAG relative-luminance (4.48:1 light, PONIŻEJ progu AA
4.5:1), 6 niespójnych wariantów zapisu czasu w UI. Cytowane źródła: Apple
HIG (nazwana skala typograficzna — 11 stylów), WCAG 1.4.12 (poprawnie
wyjaśnione jako kryterium odporności, NIE nakaz line-height 1.5× domyślnie
— HIG sam używa ~1.15-1.4×), NSW Digital (gov design system), CSS
`font-variant-numeric: tabular-nums` + potwierdzone wsparcie `tnum` w
Inter, precedens społeczności Toggl Track (skargi na "skaczące" cyfry w
licznikach bez tabular-nums). Uczciwie odnotowana luka: brak solidnego
materiału nt. azjatyckich systemów projektowych.

**Decyzja właściciela (AskUserQuestion):** "Tak, implementuj całościowo
(Rekomendowane)".

**Implementacja (`styles.css`, `app.js`, `dashboard.js`):**
- Nazwana skala typograficzna — 6 ról jako zmienne CSS w `:root`, każda z
  parą font-size + line-height: `--text-display` (28px/1.15 — wielkie
  liczby/nagłówek appki), `--text-title` (19px/1.25 — tytuły sekcji/kart),
  `--text-body` (15px/1.4 — domyślny tekst, listy, przyciski),
  `--text-callout` (13.5px/1.3 — etykiety, drugorzędny nacisk),
  `--text-caption` (12.5px/1.35 — `.meta`, czasy, opisy pomocnicze),
  `--text-micro` (11px/1.25 — najmniejsze dopuszczalne: odznaki, eyebrow).
  Wzorem nazwanej skali Apple HIG — ale wartości WYPROWADZONE z istniejących
  ~19 rozmiarów appki (konsolidacja do 6 kubełków), NIE skopiowane z HIG.
  Zastosowana na ~34 selektorach w całym pliku. ŚWIADOMIE pominięte:
  rozmiary ikon/emoji piktograficznych (`.hamburger-btn`, `.nownext-now-
  icon`, `.nownext-next-icon`, `.ring-icon`) — to nie jest tekst czytany,
  skala typograficzna ich nie dotyczy.
- Poprawka kontrastu: `--muted` `#6B6F8A` (4.48:1, FAIL AA) →
  `#5E6179` (5.52:1, PASS AA) — ten sam odcień niebiesko-fioletowy,
  znaleziony przeszukiwaniem obniżania jasności w HSL przy zachowaniu
  hue/saturation. Dark-mode `--muted` (`#8D91AD`, 5.82:1) już spełniał AA —
  bez zmian.
- `font-variant-numeric: tabular-nums;` globalnie na `html, body` — cyfry o
  stałej szerokości w licznikach/statystykach/czasach trwania, bez nowej
  czcionki/zależności (Inter już wspiera `tnum` natywnie — REUSE-FIRST).
- Jeden format czasu per znaczenie, we WSZYSTKICH widokach (Dziś, Plan,
  Tydzień): (1) punkt w czasie → `HH:MM`; (2) zakres → `HH:MM–HH:MM`
  (en dash, nie łącznik); (3) czas trwania → WYŁĄCZNIE `formatHoursMin()`
  (np. "1 godz 15 min") — usunięte ad hoc warianty typu surowe "Xh Ymin"
  bez spacji oraz separator przecinkiem zamiast "·"; (4) JEDYNY wyjątek:
  statystyki uśrednione/zagregowane (np. "śr. 7,5h/dzień" z wielu dni) —
  nowy helper `formatDecimalHours()` w `dashboard.js`, z przecinkiem (nie
  kropką) zgodnie z polską lokalizacją.
- Dark-mode (`@media (prefers-color-scheme: dark)` i
  `:root[data-theme="dark"]`) nadpisują WYŁĄCZNIE zmienne kolorów (`--bg`,
  `--surface`, `--ink`, `--muted`, `--track`, `--border`) — zmienne skali
  typograficznej są niezależne od motywu, zdefiniowane raz w bazowym
  `:root`, więc nie wymagały żadnych dodatkowych wpisów w blokach dark.

**Świadomie POZA zakresem (nie przeoczone):**
- Osobna skala dla języków CJK/RTL — odnotowana luka badawcza (brak
  solidnego materiału), nie rozwiązywana teraz; bieżąca appka jest
  wyłącznie pl-PL.
- Zmiana rodziny czcionek (Inter/Fraunces) — poza zakresem, problem był
  rozmiarem/spójnością, nie samym krojem.
- Tryb "zwiększony kontrast"/large-text jako osobne ustawienie — nazwana
  skala to podstawa pod taką funkcję w przyszłości, ale sama funkcja nie
  jest budowana teraz.

Weryfikacja: `node --check` na wszystkich zmienionych plikach JS (OK),
`grep -n "font-size" styles.css` — wszystkie wartości to albo
`var(--text-*)`, albo jedna z 4 świadomie pominiętych ikon piktograficznych
(zero "osieroconych" surowych px dla tekstu). Pełna regresja Playwright
(G3, G16, G4b, G14, smoke_tasks_hybrid, smoke_tasks_full_model,
smoke_tasks_migration) — patrz TEST_CHECKLIST.md. CACHE_NAME→v16.

### 7s. "Teraz / Dalej" — stałe 3 kontenery zamiast przełącznika (2026-10-22)

**Zgłoszenie właściciela:** zrezygnować z przełącznika "Pokaż więcej/
mniej" pod paskiem czasu — zamiast tego na stałe 3 kontenery (Teraz + 2
kolejne), rozłożone na całą szerokość (nie upakowane do lewej jak
poprzedni scrollowany rząd kart). Pusty slot (brak zaplanowanego bloku na
danej pozycji) też ma być kontenerem — przygaszonym (np. szarym), ze
stonowaną "plamą"/teksturą, ikoną i informacją "nic nie zaplanowane".
Właściciel świadomie zostawił dobór dokładnej formy wizualnej — "dobierz
coś co będzie pasowało".

**Diagnoza poprzedniego rozwiązania:** karta "Teraz" była duża/dominująca
(30px ikona, tytuł Fraunces), a "Dalej" to osobny, mniejszy, przewijany w
poziomie rząd kart upakowany do lewej krawędzi — asymetryczna hierarchia
wymagała przełącznika 1/2 elementów "Dalej", bo stałe pokazanie 2
elementów nie mieściło się harmonijnie w stylu "duża karta + mały rząd".

**Implementacja:**
- `app.js`: `renderNowNext()` przebudowane — zamiast osobnych gałęzi dla
  "Teraz" (duża karta) i "Dalej" (przewijany rząd kart), buduje tablicę
  dokładnie 3 jednorodnych slotów (`nowNextSlotHtml()`) renderowanych do
  jednej siatki. Przełącznik `nextCountPreference()`/
  `setNextCountPreference()` (localStorage `cb:nextCount`) i przycisk
  `#btn-toggle-next-count` usunięte — `NEXT_COUNT` to teraz stała `2`.
- Format czasu w slotach "kolejne": punkt w czasie `o HH:MM` (zgodnie z
  jednolitą konwencją z §7r — nie malejący licznik "za X min", który
  dezaktualizuje się bez ponownego renderu i jest trudniejszy do szybkiego
  porównania niż stały zegarowy czas).
- `styles.css`: nowa `.nownext-grid` — `display: grid;
  grid-template-columns: repeat(3, 1fr);` — 3 kolumny równej szerokości
  wypełniające całą kartę, naturalnie "rozłożone", bez przewijania (zawsze
  dokładnie 3 elementy, więc overflow nie występuje). Każdy `.nownext-slot`
  ma identyczny kształt karty; `.nownext-slot--now` dostaje tylko cienki
  3px akcent u góry (`var(--dawn)`) — hierarchia przez kolor/akcent, NIE
  przez rozmiar jednego elementu dominujący nad resztą (świadoma zmiana
  względem poprzedniego wzorca "nawigacji samochodowej" z §7n — właściciel
  chciał tym razem równorzędności, nie dominacji).
- Pusty slot (`.nownext-slot--empty`): przygaszone tło (`var(--track)`),
  przerywana ramka, miękka radialna "plama" światła za ikoną
  (`::before` z `radial-gradient`, `rgba(muted, 0.14)`), zmniejszona,
  kursywna etykieta w `var(--muted)`. Treść: `"Brak planu"` — krótka,
  mieści się w jednej linii w wąskiej 1/3 kolumnie bez łamania słów w
  nieładny sposób (dłuższe warianty przetestowane i odrzucone: "Nic nie
  zaplanowane" zawijało się na 3 linie i ucinało w kontenerze ~100px). Dla
  slotu "Teraz" pustego ikoną pozostaje "✓" (zgodność z wcześniejszym
  pozytywnym skojarzeniem "wolne" — checkmark, nie wykrzyknik/błąd); dla
  pustych slotów "kolejne" — "◌" (przerywane kółko, sugeruje "otwarte/
  puste miejsce").

**Świadomie POZA zakresem (nie przeoczone):**
- Personalizacja liczby kolejnych slotów (np. 1 lub 3 zamiast zawsze 2) —
  właściciel wprost zrezygnował z przełącznika, więc nie wraca jako opcja.
- Smudge/plama jako osobny, reużywalny komponent wizualny (np. też dla
  pustych dni w widoku Tydzień) — zastosowane tylko tu, rozszerzenie na
  inne puste stany appki to naturalne, ale osobne rozszerzenie.

Weryfikacja: zaktualizowany `smoke_g16.py` (3 kontenery zamiast starych
selektorów `.nownext-now`/`.nownext-next-rows`, 20/20) +
`smoke_typography_time.py` zaktualizowany o nowy selektor ikony
piktograficznej `.nownext-slot-icon` (19/19) + wizualna weryfikacja
Playwright (pusty/wypełniony/mieszany stan, zrzuty ekranu) + pełna
regresja bez zmian (G3 9/9, G4b 12/12, G14 17/19 znane nieaktualne
asercje, smoke_tasks_* wszystkie bez zmian). CACHE_NAME→v17.

## 7t. G7 — Dieta i Zakupy: warstwa danych (2026-10-22, w toku)

Faza teorii: RESEARCH_NOTES.md §14 (w tym §14.3.1-14.5 — pogłębienie po
feedbacku właściciela "nie idź pierwszym logicznym rozwiązaniem
technicznym"). Zakres V1 potwierdzony przez właściciela (AskUserQuestion):
kalorie, przepisy, planer posiłków, profil z preferowanymi sklepami,
wirtualna lodówka/spiżarnia — BEZ integracji gazetek (przeniesiona do
G10, wymaga tego samego kroku infrastrukturalnego — ominięcie CORS
własnym serwerem-pośrednikiem).

**Ten wpis dokumentuje PIERWSZĄ część (warstwa danych) — UI w kolejnym
micro-epizodzie.**

**Implementacja:**
- `src/data/nutritionSeed.js` — statyczna, ręcznie wyselekcjonowana baza
  45 generycznych składników (kcal/białko/tłuszcz/węglowodany na 100 g/ml),
  zgodna co do rzędu wielkości z USDA FoodData Central (SR Legacy/
  Foundation Foods — domena publiczna), NIE pełny zrzut bazy (za duży na
  appkę bez build stepu, i zbędny — planer posiłków operuje na
  składnikach, nie kodach kreskowych, patrz RESEARCH_NOTES §14.1). Zero
  zapytań sieciowych w runtime — zgodne z §8 inwariant 2 bez zmian.
- `src/datastore.js`: `DB_VERSION` 5→6, 3 nowe NIEZALEŻNE store'y —
  `recipes`, `pantryItems`, `mealPlanEntries` (ten ostatni z indeksem
  `date`). Profil diety (cel kaloryczny, tagi smakowe, preferowane
  sklepy) ŚWIADOMIE NIE dostał osobnego store'u — to pojedynczy rekord,
  więc żyje w już istniejącym `STORE_SETTINGS` pod kluczem "dietProfile"
  (REUSE-FIRST, AGENTS.md §2 — brak powodu na nowy store dla jednego
  obiektu). Brak migracji — store'y nowe, nic wcześniej nie trzymało tych
  danych gdzie indziej.
- `src/diet.js` — logika domenowa: CRUD przepisów/spiżarni/planu
  posiłków/profilu, `recipeCaloriesPerServing()` (suma kalorii
  składników / liczba porcji), `generateShoppingList(fromDate, toDate)`
  (suma składników zaplanowanych posiłków W ZAKRESIE DAT minus stan
  spiżarni, tylko braki > 0), `markMealEaten()` (zdejmuje składniki ze
  spiżarni, przeskalowane wg `servings/recipe.servings`, nie schodzi
  poniżej zera), `suggestRecipes(targetKcalPerMeal, tasteTags)` — WŁASNY
  prosty silnik regułowy (filtr wg tagów + sortowanie wg bliskości do
  celu kalorycznego), bez ML i bez zewnętrznej biblioteki (brak
  dojrzałej opcji open-source, patrz RESEARCH_NOTES §14.2 — analogiczna
  decyzja jak własny silnik cykliczności Zadań w §7q).
- `src/modules/diet.js` + rejestracja w `src/modules/index.js` —
  manifest `{key:'diet', label:'Dieta', icon:'🍲', dataShape, monetization:
  'built-in'}`. Brak `weeklySummary` — analogicznie do modułu Zadania
  (§7q): policzalne, ale świadomie odłożone, nikt jeszcze nie poprosił o
  bilans tygodniowy kalorii.

**Świadomie POZA zakresem tej części (nie przeoczone):**
- Składnik spoza 45-pozycyjnej listy `NUTRITION_SEED` nie da się dodać do
  przepisu/spiżarni — baza będzie rozszerzana w kolejnych rundach, nie
  jednorazowy pełny import.
- Odznaczenie posiłku jako niezjedzonego NIE zwraca składników do
  spiżarni (asymetryczne, świadomie — unikanie przypadkowego "oszukania"
  stanu spiżarni przez wielokrotne zaznacz/odznacz).
- UI — formularze, widok "Dieta", wiring w `app.js`/`index.html`/
  `styles.css` — zob. §7u (ukończone w kolejnym micro-epizodzie).

Weryfikacja: nowy smoke-test Playwright `smoke_g7_data.py` (14/14 —
rejestracja modułu, baza odżywcza, CRUD przepisów, agregacja spiżarni,
poprawność obliczenia kalorii na porcję, poprawność listy zakupów
[uwzględniająca częściowy stan spiżarni], zdjęcie składników po
oznaczeniu "zjedzone" z podłogą przy zerze, trwałość profilu, sugestie
przepisów, usuwanie) + pełna regresja (G16 20/20, G4b 12/12, G14 17/19
znane nieaktualne asercje, smoke_tasks_* wszystkie bez zmian). Jeden
drobny root-cause fix: `smoke_g3.py` miał zahardkodowaną liczbę/listę
zarejestrowanych modułów (4) — zaktualizowany na 5 (dodany `diet`), nie
błąd logiki, tylko nieaktualne założenie testu sprzed tej zmiany (Smart
Failure Handling, 1 próba). CACHE_NAME bez zmian na razie (bump przy
zakończeniu UI, żeby nie wymuszać dwóch kolejnych odświeżeń appki pod
rząd).

## 7u. G7 — Dieta i Zakupy: warstwa UI (2026-10-22)

Dokończenie G7 (patrz §7t dla warstwy danych) — widok "Dieta" w
`index.html`, rendering/wiring w `app.js`, nowe style w `styles.css`.
REUSE-FIRST: żadnego nowego wzorca UI poza tym, co już istniało w
Zadaniach/Planie/Harmonogramie.

**Struktura widoku `view-diet` (index.html), pięć pod-sekcji w jednym
widoku — zgodnie z konwencją `.block-title`/`.inline-form`/`.list`:**
1. **Profil** — cel kaloryczny (number input) + pigułki tagów smakowych
   + pigułki preferowanych sklepów (6 sieci: Biedronka/Lidl/Auchan/
   Kaufland/Carrefour/Netto — stała lista V1, wybór "najbliższych" po
   lokalizacji poza zakresem, RESEARCH_NOTES §14.4) + "Zapisz profil".
2. **Wirtualna lodówka** — select z `NUTRITION_SEED` + ilość + "Dodaj"
   (agreguje przez `addPantryAmount`), lista z przyciskami "Usuń".
3. **Przepisy** — nazwa + porcje + pigułki tagów + dodawanie składników
   "na szkicu" (`recipeIngredientDraft`, trzymany w pamięci JS do
   kliknięcia "Zapisz przepis" — przepis to jeden obiekt z tablicą
   `ingredients`, nie ma sensu zapisywać go składnik-po-składniku).
   Lista przepisów pokazuje kcal/porcję (`recipeCaloriesPerServing`).
4. **Plan posiłków** — data/pora/przepis/porcje + "Dodaj do planu",
   lista sortowana po (data, pora), checkbox "zjedzone" (nieodwracalny —
   `disabled` po zaznaczeniu, zgodnie z asymetrią opisaną w §7t).
5. **Lista zakupów** — input "dni naprzód" (domyślnie 7) + "Oblicz",
   woła `generateShoppingList(dziś, dziś+N-1)`.

**Nowy wzorzec pigułek wielokrotnego wyboru o zmiennej szerokości**
(`.tag-pill`/`.tag-pill-row` w styles.css) — odrębny od istniejącego
`.weekday-pill` (stały okrąg 38px na jeden znak dnia tygodnia), bo treść
tu to słowa o różnej długości ("wegetariańskie", "Biedronka"). Ten sam
mechanizm stanu co `.weekday-pill`/`.color-swatch`: `aria-pressed` na
`<button>`, czytane/ustawiane przy zapisie (`getPressedTags`/
`setPressedTags` w app.js), zbudowane raz przy starcie modułu
(`buildTagPillRow`) i współdzielone między profilem (tagi smakowe +
sklepy) i formularzem przepisu (te same tagi smakowe).

**Nawigacja** — "Dieta" dodana symetrycznie do `.bottom-nav` i
`#nav-drawer-overlay .nav-drawer-list` (zachowanie dwóch identycznych
list bez zmian, teraz po 7 pozycji każda). **Zarejestrowane ryzyko:**
RESEARCH_NOTES §7.3 rekomenduje 3-5 zakładek dla samego bottom-bara;
app już wcześniej przekroczyła ten zakres (6, patrz §7s/§7t), G7
podnosi do 7. Decyzja o przycięciu bottom-nav do rdzenia (hamburger
jako jedyne wejście do pozostałych) była już wcześniej odłożona do
"decyzji przy wdrożeniu" (RESEARCH_NOTES §7.6) i wciąż nie podjęta —
teraz coraz bardziej naglące, ale to osobna decyzja UX wymagająca
własnej zgody właściciela (AGENTS.md §5), poza zakresem G7 (Execution
Policy §4 — rejestrować poboczne problemy, nie zbaczać z aktywnego
celu).

**CACHE_NAME**: v17 → v18 (service-worker.js) — bump przy zakończeniu
całego UI G7, jak zaplanowano w §7t.

Weryfikacja: nowy smoke-test Playwright `smoke_g7_ui.py` (19/19 —
nawigacja do widoku, zapis/trwałość profilu po przeładowaniu widoku,
dodanie pozycji do spiżarni, budowa przepisu ze szkicu składników
(2 pozycje) i zapis, czyszczenie formularza po zapisie, dodanie wpisu
do planu posiłków, poprawność listy zakupów (brakujące 50g kurczaka,
200g ryżu — te same liczby co w smoke_g7_data.py, teraz przez UI od
końca do końca), oznaczenie posiłku zjedzonym i spadek stanu spiżarni
do zera, brak błędów JS) + pełna regresja bez zmian (G3 9/9, G16 20/20,
G4b 12/12, G14 17/19 — 2 znane nieaktualne asercje sprzed tej zmiany,
niezwiązane z Dietą, patrz niżej, smoke_tasks_* wszystkie bez zmian,
typography_time 19/19).

**Nota o smoke_g14.py (17/19, niezmienione przez G7):** dwie asercje
("caption under weekday pills/freq select present") sprawdzają stary
wzorzec zawsze-widocznego `.field-caption` w formularzu Planu — ten
wzorzec został już wcześniej zastąpiony ikonką ⓘ `.info-dot` (feedback
właściciela 2026-10-21, patrz komentarz w styles.css przy `.info-dot`).
To nieaktualne założenie testu z PRZED tej zmiany, niezwiązane z G7 —
zarejestrowane jako znane, nie naprawiane w ramach tego celu (Execution
Policy §4).

## 7v. G7 — doszlifowanie: dieta nadrzędna, tryb dnia + generator planu (2026-10-22)

Po oddaniu G7 (§7t/§7u) właściciel sformułował nadrzędną zasadę: dieta
jest domeną główną appki, koszt/zakupy to tylko pochodna jej realizacji
(RESEARCH_NOTES §15). Z czterech przeanalizowanych kierunków właściciel
zatwierdził do realizacji TERAZ dwa pierwsze (zero nowych zależności,
zero zmian w §8) — skaner kodów kreskowych i optymalizacja zakupów 1 vs
2 sklepy zostają świadomie odłożone (§15.4/§15.5 — zależą od nowej
zależności JS/WASM+sieć do OFF, albo od G10).

**Tryb dnia → dobór dania (§15.2):** `suggestRecipes()` dostał 4. opcjonalny
parametr `{ busyDay }` — gdy `true`, przepisy `batchFriendly` lub o
niskim `prepMinutes` sortowane PRZED dopasowaniem kalorycznym (effort
score jako klucz pierwszego rzędu sortowania, kcal-diff jako drugi).
Domyślnie `false` — zero zmiany zachowania dla istniejących wywołań.
Nowa funkcja `isBusyDay(dateKey)` — proxy "zapracowany dzień" to
WYŁĄCZNIE jawny tryb `work` z już istniejącego `effectiveDayMode()`
(G11/G2). Świadome uproszczenie: to NIE jest 4-kategoriowa klasyfikacja
"siedzący/ruchowy/poprawny/błędny", o której wspomniał właściciel —
tylko to, co appka już wylicza bez nowego modelu danych. `Recipe` dostał
dwa nowe, opcjonalne pola: `prepMinutes: number|null`, `batchFriendly:
boolean` (formularz przepisu w `index.html`, pola `#recipe-prep-minutes`/
`#recipe-batch-friendly`).

**Generator planu na okres (§15.3):** nowa funkcja
`generateMealPlan(fromDate, numDays, {mealSlot, minGapDays})` — wypełnia
`numDays` dni jednym posiłkiem dziennie, dobierając przepis przez
`suggestRecipes()` z `busyDay` z `isBusyDay()` dla danej daty, z regułą
wariacji (nie powtarza tego samego przepisu częściej niż raz na
`minGapDays`, domyślnie 2 dni). Cel kaloryczny na posiłek =
`DietProfile.calorieGoal / 3` (uproszczenie: 3 równe posiłki), albo brak
ograniczenia jeśli cel nie ustawiony. Zapisuje wpisy przez istniejące
`addMealPlanEntry` — użytkownik nadpisuje/usuwa zwykłą ścieżką UI, zero
nowego kontraktu. UI: przycisk "Wygeneruj plan (obiady)" + pole "dni
naprzód" w sekcji "Plan posiłków".

**Bugfix wykryty przy weryfikacji (Smart Failure Handling, root-cause,
1 próba):** stepowanie dat przez `new Date(str + "T00:00:00")` +
`.toISOString().slice(0,10)` cofa datę o 1 dzień w strefie UTC+2
(Polska) — `toISOString()` konwertuje na UTC, a lokalna północ w
UTC+2 to 22:00 poprzedniego dnia UTC. Naprawione w `generateMealPlan`
nową funkcją lokalną `addDaysToDateKey()` (operuje na polach
rok/miesiąc/dzień, nigdy przez UTC-string) — ten sam wzorzec, co już
istniejący `datastore.js#todayKey()`. TEN SAM błąd znaleziony i
naprawiony też w już wcześniej wydanym (§7u) generatorze listy zakupów
w `app.js` (`btn-generate-shopping-list` — liczenie daty "do") —
realny bug produkcyjny (dla użytkownika w Polsce lista "7 dni naprzód"
faktycznie kończyła się 1 dzień wcześniej), nie tylko problem testu.

Weryfikacja: nowy smoke-test `smoke_g7_mealmode.py` (14/14 — tryb dnia
wyliczony poprawnie z bloku harmonogramu, priorytet leniwego przepisu w
dzień pracy, brak kary za wysiłek w dzień wolny, generator planu
przypisuje poprawne przepisy do poprawnych dat PO naprawie buga dat,
reguła wariacji wymusza zmianę przepisu, pola UI obecne i działające) +
pełna regresja bez zmian (G3 9/9, G16 20/20, G4b 12/12, G14 17/19 znane,
smoke_tasks_* i typography_time bez zmian, smoke_g7_data 14/14,
smoke_g7_ui 19/19).

**Świadomie NIE w zakresie tego micro-epizodu (odłożone, RESEARCH_NOTES
§15.4/§15.5):** skanowanie kodów kreskowych do spiżarni (wymaga nowej
zależności JS/WASM z CDN + zapytań sieciowych do Open Food Facts —
rozszerzenie inwariantu §8, odłożone na żądanie właściciela); optymalizacja
zakupów 1 vs 2 sklepy (zależy od danych cenowych z G10, nie wcześniej).

## 7w. G15 — Bezpieczeństwo danych: trwały storage + eksport/import (2026-11-14)

Zgłoszone przez właściciela 2026-10-21 (obawa o utratę ustawień/historii
przy aktualizacjach), uporządkowane w harmonogramie 2026-10-22, wdrożone
2026-11-14 na wyraźny sygnał "zaczynaj g15". Dwie tanie, natywne poprawki,
zero nowych zależności, zgodnie z pierwotnym zakresem z ROADMAP.

**1. Trwały storage.** Nowa funkcja `requestPersistentStorage()` w
`datastore.js` (eksport samodzielny, nie część obiektu `DataStore`) —
woła `navigator.storage.persist()` (prośba do przeglądarki o
oznaczenie danych appki jako niewłaściwych do automatycznego czyszczenia
pod presją miejsca na dysku). Cicha operacja z pełnym feature-detection:
brak wsparcia w przeglądarce = `{supported:false}`, nigdy błąd. Wołana
raz przy starcie `app.js`, status ("włączony"/"nieobsługiwany"/"nie
potwierdzony") wyświetlany w drawerze hamburgera (nowa sekcja "Dane").

**2. Eksport/Import.** Nowe metody `DataStore.exportAll()`/
`importAll(backup)`:
- `exportAll()` — zrzuca WSZYSTKIE 11 store'ów (`ALL_STORES`, jedyne
  miejsce do zaktualizowania przy dodaniu nowego store'a w przyszłości)
  do jednego zwykłego obiektu `{app, dbVersion, exportedAt, stores}`.
  Świadomie bez transakcji globalnej (IndexedDB nie gwarantuje
  atomowości między store'ami przy wielu transakcjach readonly) — dla
  backupu wystarcza migawka "dość świeża", nie ścisła konsystencja.
- `importAll(backup)` — dla każdego store'a obecnego w pliku I
  istniejącego w aktualnym schemacie: `clear()` + `put()` każdego
  rekordu (PEŁNE ZASTĄPIENIE, nie scalanie — backup to "wróć do tego
  stanu"). Store'y z pliku nieznane aktualnej wersji schematu są
  pomijane (świadomie, nie błąd) — zwraca `{restored, skipped}`, żeby
  UI mogło uczciwie poinformować, co się stało, bez udawania 100%
  przywrócenia. Walidacja wejścia: brak pola `stores` → rzuca błąd.
  Jednostka: `#storage-persist-status`, `btn-export-backup`,
  `btn-import-backup`, `import-backup-file` (hidden `<input type=file>`)
  — wszystkie w sekcji "Dane" drawer'a hamburgera, NIE jako nowy widok
  nav (świadomie — bottom-nav już ma 7 pozycji, ryzyko z G7 zostaje
  nienaruszone, patrz "ZMIANA KOLEJNOŚCI"/drobny krok "przycięcie navu"
  przed G8).
- UI: eksport buduje `Blob`+`<a download>` (plik
  `control-balance-backup-YYYY-MM-DD.json`); import czyta plik,
  `window.confirm()` ostrzega że to NIEODWRACALNE zastąpienie danych,
  po potwierdzeniu `importAll()` + `location.reload()` (najprostszy,
  pewny sposób na odświeżenie całego stanu appki po masowej zmianie —
  żadny moduł nie musi osobno "wiedzieć", że dane się zmieniły pod nim).

**Nowy top-level `.meta`** (styles.css) — status trwałego zapisu w
drawerze jest POZA kontekstem `.list-item`/`.chat-thread-item`, gdzie
`.meta` był dotąd zagnieżdżony; dodany szerszy top-level selektor z tym
samym wyglądem (ten sam wzorzec co `.field-label` z G7, §7u).

**Świadomie NIE w zakresie:** żadna automatyczna synchronizacja/chmura
(to G5) — eksport/import to RĘCZNY mechanizm, w tym jako prowizoryczny
sposób przeniesienia danych PC→telefon, zanim powstanie G5.

Weryfikacja: nowy `smoke_g15.py` (19/19 — `requestPersistentStorage()`
zwraca poprawny kształt, status renderuje się w drawer, `exportAll()`
zawiera wszystkie 11 store'ów z realnymi danymi, `importAll()`
poprawnie zastępuje dane i pomija nieznany store, odrzuca plik bez pola
`stores`, przyciski UI obecne, kliknięcie eksportu faktycznie uruchamia
pobieranie pliku `.json`) + pełna regresja bez zmian (G3 9/9, G16
20/20, G4b 12/12, G14 17/19 znane, smoke_tasks_* i typography_time bez
zmian, smoke_g7_data 14/14, smoke_g7_ui 19/19, smoke_g7_mealmode 14/14).

## 7x. Naprawa inwariantu #1: sleep.js/work.js localStorage → DataStore (2026-11-14)

Drobny krok z harmonogramu (pozycja 12), PRZED G5 — żeby stan "licznik w
toku" przepłynął przez przyszłą synchronizację wielu urządzeń (G5).
`localStorage` jest per przeglądarka/urządzenie, nigdy się nie
synchronizuje — stan trzymany tam byłby niewidoczny po G5.

**Zmiana:** `sleep.js`/`work.js` trzymały stan licznika "w toku" (start
snu/pracy przed zapisaniem do dnia) w `localStorage`
(`cb_sleep_active_started_at`/`cb_work_active`), z pominięciem
`DataStore` — złamanie §8 (jedyny punkt dostępu do danych). Przeniesione
do `DataStore.getSetting/setSetting/deleteSetting` (nowa metoda
`deleteSetting`, dotąd nie istniała) pod kluczami `activeSleepStartedAt`/
`activeWork`. Konsekwencja: `isSleepRunning()`, `isWorkRunning()`,
`startSleep()`, `startWork()`, `activeWorkLabel()` stały się ASYNC
(IndexedDB jest z natury asynchroniczne) — zaktualizowane wszystkie
wywołania w `app.js` (`renderToday()` już było async; `renderNowNext()`
musiało stać się async, jego JEDYNE miejsce wywołania dostało `await`).

**Migracja jednorazowa** (`migrateLegacySleepState()`/
`migrateLegacyWorkState()`, wołane przed pierwszym renderem w
inicjalizacji `app.js`): bez tego ktoś z licznikiem w toku w momencie tej
aktualizacji straciłby ten stan bezpowrotnie (nowy kod czyta z
`DataStore`, pusty). Czyta stary klucz z `localStorage`, jeśli istnieje
i `DataStore` nie ma już odpowiadającego ustawienia — przenosi, potem
zawsze czyści stary klucz `localStorage` (bezpieczne wołać wielokrotnie).

Weryfikacja: nowy `smoke_invariant1.py` (21/21 — start/stop snu/pracy
przez `DataStore`, `localStorage` NIGDY dotykany dla nowych operacji,
migracja ze starego klucza `localStorage` działa i poprawnie czyści za
sobą, UI end-to-end) + pełna regresja bez zmian (G3, G16, G4b, G14
znane, smoke_tasks_*, typography_time, smoke_g7_*, smoke_g15) —
"sleep toggle regression" w kilku z nich świadomie potwierdza, że
zmiana sync→async nie zepsuła zachowania widzianego z UI.

## 7y. Przycięcie dolnego bara do rdzenia (2026-11-14)

Kontekst: dolny bar (`nav.bottom-nav`) i szuflada hamburgera
(`.nav-drawer-list`) od G7 (dodanie "Diety") miały po 7 identycznych
pozycji w obu miejscach (Dziś/Plan/Zadania/Dieta/Przypomnienia/Tydzień/
Czat). RESEARCH_NOTES §7.3 cytuje rekomendację UX Planet: bottom tab bar
jest odpowiedni dla **3-5 głównych opcji**, przy 6+ standardem jest
hamburger + drawer jako główne wejście do pozostałych. To był już
zarejestrowany risk (pozycja 14 w KOLEJNOŚCI REALIZACJI), odkładany od
G13, coraz bardziej palący po dodaniu Diety i tym bardziej przed G8
(multi-profil dorzuci kolejne widoki).

**Decyzja (rdzeń = 4 pozycje w dolnym barze):** Dziś / Plan / Zadania /
Dieta. Oryginalna notatka z §7.3 (pisana przed G7/G8) proponowała rdzeń
Dziś/Plan/Tydzień — zmieniono, bo Zadania i Dieta są dziennym,
powtarzalnym narzędziem (wielokrotne dotknięcia na dzień), a Tydzień
jest widokiem przeglądowym/tygodniowym (nie dziennym) i lepiej pasuje do
drawera razem z Przypomnieniami i Czatem, które są rzadziej dotykane w
typowym dniu. Nawigacja NIE duplikuje się już jako dwa identyczne
zestawy — dolny bar to rdzeń, drawer to WSZYSTKIE 7 pozycji (nic nie
zgubione, tylko Przypomnienia/Tydzień/Czat dostępne już tylko przez ☰).

Implementacja: usunięcie 3 przycisków z `<nav class="bottom-nav">` w
`index.html`; `.nav-drawer-list` bez zmian (wciąz 7 pozycji). Zero zmian
w `app.js` — `switchToView()`/`navButtons` operują na tym, co faktycznie
jest w DOM-ie, więc trymowanie listy w HTML jest samowystarczające. CSS
(`flex: 1` + `justify-content: space-around`) skaluje się do 4 bez zmian.

Celowo NIE robione teraz: dodanie przyszłego modułu Budżet (kandydat z
G8 "Rozszerzony zakres") do dolnego bara — rdzeń ma zostać przy 4-5,
nowe moduły domyślnie trafiają do drawera, a do dolnego bara tylko po
świadomej decyzji właściciela, żeby rdzeń nie rozrósł się znów bez
kontroli.

Weryfikacja: nowy `smoke_nav_trim.py` (9/9 realnych asercji — dolny bar
ma dokładnie 4 przyciski w kolejności Dziś/Plan/Zadania/Dieta, drawer ma
wszystkie 7, klik w dolnym barze przełącza widok, klik w drawerze
przełącza do widoku niedostępnego w dolnym barze, drawer zamyka się po
wyborze) + pełna regresja bez zmian (`smoke_g7_ui`, `smoke_g15`,
`smoke_invariant1` — 19/19, 19/19, 21/21; `smoke_g14` — 17/19, te same 2
znane nieaktualne asercje co dotąd, niezmienione).

## 7z. G8 — Profile i wybór modułów, część lokalna (2026-11-15)

Kontekst i decyzja o zakresie: RESEARCH_NOTES §16. Po fazie teorii
(3 warianty: A — tylko globalny wybór modułów bez profili, B — profile
jako PRZEŁĄCZANE widoki na współdzielonych danych, C — pełny
multi-tenant z odrębnymi danymi per profil) właściciel wybrał **B**,
dookreślając metaforą "szwedzkiego stołu": jeden stały "kręgosłup"
(harmonogram/widok "Dziś" — NIE jest modułem w `ModuleRegistry`, zawsze
obecny) + opcjonalne "dokładane" moduły, które się uzupełniają
(przykłady właściciela: zeskanowanie posiłku → spiżarnia, wydatek →
portfel, zjedzenie → kalorie w bio — to wszystko DALSZA wizja, nie
budowane teraz, patrz RESEARCH_NOTES §16 i już wcześniej zarejestrowana
daleka przyszłość "moduły zewnętrznych twórców + komisja" w ROADMAP).

**Model danych** (`src/profiles.js`, nowy plik): profil =
`{id, name, enabledModules: string[]}`, trzymane w `DataStore.settings`
pod kluczami `userProfiles` (lista) i `activeProfileId` — ŻADEN nowy
store (REUSE-FIRST; `settings` już wspiera dowolne klucz-wartość, G15
`exportAll`/`importAll` obejmuje to automatycznie, bo `settings` jest
już w `ALL_STORES`). Rozmyślnie inna nazwa niż istniejący `dietProfile`
(G7, preferencje diety) — inny, niezależny koncept. `ensureDefaultProfile()`
tworzy przy pierwszym uruchomieniu jeden profil "Ja" z WSZYSTKIMI
zarejestrowanymi modułami włączonymi — zero zmiany zachowania dla
istniejącego użytkownika. Dane modułów (dni, zadania, przepisy...)
WSPÓLNE dla wszystkich profili — profil steruje WIDOCZNOŚCIĄ, nie
własnością danych. Wyłączenie modułu NIE usuwa jego danych.

**UI widoczności** (`app.js`): nowy atrybut `data-module="sleep|work|activity"`
na blokach "Dziś" (stat-tile + sekcja w "Szybkie akcje"), które nie mają
własnego widoku nawigacyjnego. Moduły z własnym widokiem (`tasks`→
`view-tasks`, `diet`→`view-diet`) mapowane przez `MODULE_NAV_VIEW` —
wyłączenie chowa przycisk w OBU miejscach nawigacji (dolny bar +
drawer). `applyModuleVisibility()` czyta `activeProfile()`, przełącza
`hidden` na wszystkich `[data-module]` i odpowiednich przyciskach nav;
jeśli właśnie schowany widok był aktywny, wraca na "Dziś". Wołane przy
starcie (PRZED pierwszym renderem, razem z migracjami inwariantu #1) i
po każdej zmianie profilu/przełączniku modułu.

**UI zarządzania** (drawer hamburgera, nowa sekcja "Profil i moduły"
PRZED sekcją "Dane" z G15): `<select>` profili + "Nowy profil"
(`window.prompt` na nazwę, nowy profil startuje z 0 modułami — świadomy
wybór: pusty "talerz", użytkownik dokłada co chce, zgodnie z metaforą
właściciela), pigułki modułów (reuse wzorca `.tag-pill` z G7 —
`aria-pressed` toggle, zapis przy każdym kliknięciu + natychmiastowe
`applyModuleVisibility()` jako live-preview), zmiana nazwy, usunięcie
profilu (odmowa dla OSTATNIEGO profilu — appka musi mieć zawsze co
najmniej jeden, inaczej nic nie wie, co pokazać).

**Celowo NIE zrobione teraz** (zakres V1, zgodnie z rekomendacją z
RESEARCH_NOTES §16.3): (1) widok "Tydzień" (`week-rings`/
`week-portfolio-list`) NIE filtruje jeszcze bilansu wg wybranych modułów
profilu — pokazuje wszystkie zarejestrowane moduły niezależnie od
profilu; (2) aktywność/posiłki widoczne w `#activity-list` historycznie
nie są filtrowane po wyłączeniu modułu (dane zostają widoczne, zgodnie z
zasadą "wyłączenie = chowa WEJŚCIE, nie historię", ale sam wpis
historyczny nie jest dodatkowo oznaczony); (3) żaden mechanizm
współdziałania modułów (event bus/"zeskanowanie → spiżarnia → portfel")
— brak konsumenta (Budżet nie istnieje), byłaby to przedwczesna
abstrakcja (Smart Failure Handling, invariant #5 — taka logika
"przyczyna-skutek" i tak docelowo przechodziłaby przez `DecisionEngine`,
nie przez bezpośrednie wywołania między modułami).

**Znaleziony przy weryfikacji efekt uboczny:** `.nav-drawer-card` nie
miał `max-height`/`overflow-y` — przy dodaniu drugiej nowej sekcji
("Profil i moduły" + istniejąca "Dane" z G15) treść szuflady zaczęła
wychodzić poza viewport bez możliwości przewinięcia (złapane przez
regresję `smoke_g15.py` — przycisk eksportu stał się nieklikalny).
Naprawione (`max-height: calc(100vh - 48px); overflow-y: auto`) —
drawer będzie dalej rósł (przyszłe sekcje), to ogólna naprawa, nie
tylko dla tego kroku.

Weryfikacja: nowy `smoke_g8_profiles.py` (17/17 — domyślny profil z
pełnym zestawem modułów, widoczność bloków/przycisków nav domyślnie,
wyłączenie modułu chowa blok+przyciski nav w obu miejscach i persystuje
w `DataStore`, nowy profil startuje z 0 modułów i od razu chowa
wszystko, usunięcie jednego z dwóch profili działa, odmowa usunięcia
jedynego pozostałego profilu) + pełna regresja po naprawie `.nav-drawer-card`
(`smoke_g15` 19/19, `smoke_g7_ui` 19/19, `smoke_invariant1` 21/21,
`smoke_nav_trim` 9/9 realnych, `smoke_g7_mealmode` 14/14, `smoke_g14`
17/19 znane).

## 7za. Szyna zdarzeń między modułami (2026-11-15)

Kontekst: po §7z właściciel doprecyzował, że przykład Budżetu
("zeskanuj posiłek → spiżarnia → portfel") był ilustracją ogólnej
zasady — moduły powinny się móc PRZENIKAĆ — nie konkretną funkcją do
zbudowania. Faza teorii + decyzja właściciela: RESEARCH_NOTES §16.4.

**Nowy plik `src/moduleEvents.js`** — minimalny publish/subscribe:
`onModuleEvent(eventName, handler)` (zwraca funkcję do wypisania się),
`offModuleEvent(eventName, handler)`, `emitModuleEvent(eventName,
payload)`. Błąd w jednym handlerze jest logowany i NIE przerywa
pozostałych (`try/catch` per handler w pętli) — moduł, który emituje,
nie wie i nie powinien wiedzieć, kto nasłuchuje, więc źle napisany
odbiorca nie może go wywrócić. Konwencja nazw: `"<moduleKey>:zdarzenie"`
(prefiks modułu źródła, np. `"diet:mealEaten"`) — unika kolizji nazw
między modułami bez centralnego rejestru nazw zdarzeń.

**Celowo PUSTE w V1** — żaden moduł dziś nic nie emituje i niczego nie
nasłuchuje. To czysta infrastruktura, nie funkcja. Konkretne połączenia
(np. Dieta→Budżet) dodaje się PO TYM, jak oba końce realnie istnieją i
wiadomo, co ma się przenieść (Smart Failure Handling — nie kodować
konkretnej logiki na zapas, bez realnego konsumenta po drugiej
stronie). Świadomie odrzucone na etapie decyzji: dorzucenie "jednego
dowodowego przykładu" teraz — wymagałoby wymyślenia sztucznego
przepływu tylko żeby coś przetestować, zanim istnieje prawdziwa
potrzeba.

**Odrębność od `DecisionEngine` (invariant #5 — BEZ WYJĄTKÓW):** szyna
przenosi fakty/dane między modułami, NIGDY decyzje UI (czy
przypomnieć, jak eskalować). Przyszły handler zdarzenia, który chciałby
np. "przypomnieć o przekroczeniu budżetu", wywołałby `DecisionEngine`,
nie podejmowałby decyzji sam.

Weryfikacja: nowy `test_module_events.mjs` (7/7, czysty Node, bez
przeglądarki — logika nie dotyka DOM/IndexedDB: emit/listen podstawowy,
wielu słuchaczy, emit bez słuchaczy bezpieczny, błąd w jednym handlerze
nie przerywa innych, unsubscribe przez zwróconą funkcję i przez
`offModuleEvent` bezpośrednio, dedupe tego samego handlera) + regresja
`smoke_g8_profiles.py` (17/17 — plik nieużywany jeszcze przez appkę,
zero ryzyka regresji, potwierdzone).

## 7zb. Moduł Budżet (2026-11-15)

Pierwszy nowy moduł domenowy dodany PO uruchomieniu mechanizmu wyboru
modułów (§7z) i szyny zdarzeń (§7za) — dobry test, czy obie
infrastruktury działają jak zaprojektowano. Osobna domena od G7
(Dieta) — pieniądze, nie jedzenie, bez konfliktu z wcześniejszą decyzją
"G7 nie optymalizuje kosztów" (RESEARCH_NOTES §15).

**Model danych:** nowy store `budgetEntries` (DB_VERSION 6→7,
keyPath `id`, indeks `date`) — wpisy wydatków/dochodów
`{id, type:'expense'|'income', amount, category, note, date}`. Profil
budżetu (limit miesięczny, planowany dochód, cel oszczędności) w
`STORE_SETTINGS` pod kluczem `budgetProfile` (REUSE-FIRST, ten sam
wzorzec co `dietProfile` z G7 — jeden obiekt, nie wart osobnego store'a).
Logika w nowym `src/budget.js`, manifest w `src/modules/budget.js`
(`key:"budget"`, zarejestrowany w `modules/index.js` jako 6. moduł).
Brak `weeklySummary` — ta sama przyczyna co Zadania/Dieta (§7q/§7t):
wpisy żyją we własnym store, nie w dokumencie dnia, `weeklySummaryAll`
operuje tylko na przekazanej tablicy dni. Bilans miesięczny liczony
bezpośrednio w widoku (`src/budget.js#monthTotals`).

**UI:** własny widok `view-budget` (profil + bilans miesiąca: wydano/
pozostało/dochód/saldo + formularz nowego wpisu + lista wpisów z
usuwaniem) — strukturalnie analogiczny do widoku Diety. Dostępny
WYŁĄCZNIE przez drawer hamburgera, NIE dodany do `.bottom-nav` —
zgodnie z decyzją z §7y (rdzeń dolnego bara ma zostać przy 4-5 pozycjach,
nowe moduły domyślnie trafiają do drawera).

**Zero połączenia z innymi modułami** — szyna zdarzeń z §7za pozostaje
niepodłączona, zgodnie z wcześniejszą decyzją (RESEARCH_NOTES §16.4):
to wciąż czeka na konkretny, uzasadniony powód, nie jest budowane "na
dowód", że szyna istnieje.

**Zachowanie wyboru modułów przy aktualizacji:** `ensureDefaultProfile()`
(§7z) jest no-op, gdy profile już istnieją — dla ISTNIEJĄCEGO
użytkownika (profil zapisany PRZED dodaniem Budżetu) nowy moduł zostaje
domyślnie WYŁĄCZONY (nieobecny w jego `enabledModules`), trzeba go
świadomie dołączyć przez pigułkę w drawerze. Dla ŚWIEŻEJ instalacji
(profile jeszcze nie istnieją) domyślny profil "Ja" dostaje WSZYSTKIE
moduły zarejestrowane w danym momencie, Budżet włącznie — to jest
oczekiwane, nie błąd (konsekwencja logiki z §7z, nie nowa decyzja).

Weryfikacja: nowy `smoke_budget_module.py` (15/15 — świeża instalacja
dostaje moduł od razu, symulowany scenariusz aktualizacji z profilem
zapisanym PRZED dodaniem modułu pokazuje go domyślnie schowanym, ręczne
włączenie przez pigułkę odkrywa przycisk nav, zapis profilu budżetu,
dodanie wydatku/dochodu z poprawnym przeliczeniem "pozostało" względem
limitu, usunięcie wpisu, inne moduły niezmienione) + pełna regresja po
aktualizacji hardkodowanych liczb w 3 starszych testach, które
asercjonowały "5 modułów"/"7 pozycji drawera"/"11 store'ów" — te liczby
LEGALNIE wzrosły o 1 wraz z dodaniem Budżetu, to nie regresja appki,
tylko nieaktualne dane w testach napisanych przed tym krokiem
(`smoke_g8_profiles` 17/17, `smoke_g15` 19/19, `smoke_nav_trim` 9/10
realnych — poprawione na 6/6/8/12 odpowiednio).

## 7zc. Pole `container` w manifeście modułu (2026-11-15)

Kontekst: właściciel zadał pytanie koncepcyjne — czy `ModuleRegistry`
nie powinien mieć dwóch poziomów: stały "kontener" (domenowa kategoria,
np. Aktywność, Edukacja) + wiele "modułów" (konkretne implementacje w
środku, np. "kalistenika" i "ćwiczenie dykcji" jako dwa różne moduły).
Poprosił o research realnych rozwiązań przed decyzją — pełny research
w RESEARCH_NOTES.md §17 (Home Assistant domain→platform, Python
entry_points groups, DDD Bounded Context vs Module, Obsidian core/
community plugins, Griply "Life Areas", HuggingFace pipeline_tag;
ostrzeżenie społeczności: sztywne UI kategorii nie skaluje się wstecz
przy setkach elementów, ale samo pole metadanych jest tanie od
dnia zerowego).

**Decyzja (potwierdzona przez właściciela, "ok"):** dodać OPCJONALNE
pole `container` (string) do `ModuleManifest` w `moduleRegistry.js`
(JSDoc typedef) i do 6 istniejących manifestów w `src/modules/`:

- `sleep` → `"zdrowie"`
- `activity` → `"zdrowie"`
- `diet` → `"zdrowie"`
- `work` → `"praca"`
- `tasks` → `"organizacja"`
- `budget` → `"finanse"`

To TYLKO metadana opisowa — analogicznie do `monetization` (§7m),
zadeklarowana z wyprzedzeniem bez konsumenta w logice. `ModuleRegistry`
zostaje w pełni płaski: `registerModule()`, `allModules()` i
`weeklySummaryAll()` bez żadnej zmiany zachowania, zero walidacji tego
pola, zero grupowania.

**Celowo NIE zrobione:** żadne grupowanie modułów w drawerze po
kontenerach; żaden nowy ekran "sklepu modułów"; żadna hierarchiczna
struktura danych (`containers[].modules[]`); żadna zmiana w
`profiles.js` / `applyModuleVisibility()` / UI nawigacji. Budowa UI
grupowania czeka na naturalny trigger: drugi konkretny moduł
konkurujący w tym samym kontenerze (np. pod "zdrowie" poza ogólną
aktywnością pojawia się osobny moduł "kalistenika") — wtedy mamy
realny przypadek użycia, a pole `container` już istnieje, więc nie
trzeba migrować danych.

Weryfikacja: `moduleRegistry.js` nie waliduje kształtu manifestu poza
`key` (sprawdzone w kodzie), więc dodatkowe pole jest z definicji
nieszkodliwe — potwierdzone też uruchomieniem pełnej regresji
(`smoke_g8_profiles`, `smoke_budget_module`, `smoke_g15`) bez zmian w
wynikach.

## 7zd. "Koryguj" — edycja jednego wystąpienia harmonogramu (2026-11-15)

Kontekst: deferred od §7j/§7n (2026-10-21) — ówczesna decyzja dodała
"Edytuj"/"Duplikuj" dla CAŁEGO bloku cyklicznego, ale edycja JEDNEGO
konkretnego dnia (np. "jutro siłownia przesunięta na 20:00, ale reszta
tygodnia bez zmian") wymagałaby albo zmiany reguły dla wszystkich dni,
albo tworzenia duplikatu bez usuwania oryginalnego wystąpienia (kolizja
podwójnego wpisu tego dnia). Zarejestrowane jako zaległość backlogu,
zrealizowane teraz na wybór właściciela z listy zaległości.

**Wzorzec:** RFC 5545 EXDATE + nadpisujące zdarzenie — ten sam, na
którym oparte są Google/Apple/Outlook Calendar (REUSE-FIRST, ten sam
standard co cała reszta `schedule.js`, §7f). Dwa efekty jednej operacji:

1. `recurrence.exceptions` (nowe, opcjonalne pole na `ScheduleBlock`) —
   data trafia do tej listy na ORYGINALE; `blockOccursOn()` sprawdza tę
   listę PRZED wyliczeniem rrule.js i zwraca `false`, jeśli data jest
   wyjątkiem — reguła cykliczna zostaje nietknięta dla wszystkich
   INNYCH dni.
2. Nowy, niezależny blok `once` zakotwiczony na tej samej dacie, z
   polami z formularza — reprezentuje skorygowane wystąpienie.
   `correctionOf`/`correctionDate` wskazują z powrotem na oryginał,
   WYŁĄCZNIE do UI "Cofnij korektę" (nie używane w logice wyliczania
   wystąpień).

`schedule.js`: `editSingleOccurrence(originalId, dateKey, input)` (dwa
zapisy — wyjątek na oryginale + nowy blok) i
`undoSingleOccurrenceCorrection(overrideId)` (usuwa override, zdejmuje
wyjątek z oryginału — przywraca stan domyślny).

**UI — WYŁĄCZNIE na widoku "Dziś"** (`renderTodaySchedule()`), nie w
"Plan": to jedyne miejsce z konkretnym dniem w kontekście — "Plan"
pokazuje samą regułę, nie pojedyncze wystąpienia. Przycisk "Koryguj"
widoczny tylko dla bloków cyklicznych (`freq !== "once"`) i niebędących
już korektą. Kliknięcie przełącza na "Plan" i wypełnia istniejący
formularz Edytuj/Duplikuj TRZECIM stanem (`correctingState`, odrębny od
`editingBlockId`) — pola "częstotliwość" i "do kiedy" ZABLOKOWANE
(disabled), żeby nie było sposobu przypadkiem przerobić korekty na nowy
cykl. Baner: "Korygujesz: {label} — zmiany dotyczą TYLKO dnia DD.MM.RRRR,
reguła powtarzania zostaje bez zmian." Przycisk Zapisz → "Zapisz
korektę". Blok-korekta na liście "Zaplanowane na dziś" ma etykietę
"skorygowane na dziś" i przycisk "Cofnij korektę" zamiast / obok
"Odrzuć".

**Bugfix znaleziony przy weryfikacji (niezależny od Koryguj):**
`timeline.js` liczył `width` prostokąta SVG jako
`Math.min(w, width - Math.max(0, x))` — gdy blok był CAŁKOWICIE poza
widocznym 6-godzinnym oknem (realny przypadek: oglądanie "Dziś" rano
dla bloku zaplanowanego wieczorem), `width - x` wychodziło ujemne,
dając niepoprawny atrybut SVG (`width` ujemny — błąd konsoli, bez
widocznego skutku wizualnego, ale realny bug). Naprawione przez
`clampedRectWidth()` (dodatkowy `Math.max(0, ...)`) w 3 miejscach
(`plannedRects`, `realRects`, `gapRects`).

Weryfikacja: nowy `smoke_correct_occurrence.py` (21/21 — przycisk
Koryguj tylko dla cyklicznych, baner i blokada pól, brak duplikatu po
korekcie, reguła oryginału nietknięta w Planie, Cofnij korektę
przywraca stan domyślny, zero nowych błędów JS poza znaną flaką CDN).
Sandbox nie ma dostępu do CDN rrule.js — test używa minimalnego stubu
`window.rrule` wyłącznie do weryfikacji (obsługuje tylko `freq:'daily'`),
żeby realnie przejść przez `blockOccursOn()` tak, jak zrobiłaby to
prawdziwa biblioteka u użytkownika z działającym internetem. Pełna
regresja aktywnego zestawu testów bez zmian: `smoke_g14` 21/21,
`smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21,
`smoke_nav_trim` 9/10 (znana flaka), `smoke_g7_mealmode` 14/14,
`smoke_g8_profiles` 17/17, `smoke_budget_module` 15/15. CACHE_NAME
v21→v22.

## 7ze. Grupowanie modułów wg `container` w wyborze profilu (2026-11-15)

Kontekst: pole opcjonalne `container` dodane do manifestów w §7zc
(2026-11-15) było WYŁĄCZNIE metadaną, bez żadnego UI — właściciel
zapytał "co teraz, zanim przejdziemy na serwer", wybrał tę pozycję
jako pierwszy realny konsument pola (z opcji: grupowanie UI / filtr
"Tydzień" wg profilu / szyna zdarzeń Dieta→Budżet).

**Zakres — czysto prezentacyjny.** `ModuleRegistry` (§7d, §7zc) zostaje
płaski — żadna zmiana w `moduleRegistry.js`. Zmiana wyłącznie w
`renderProfileDrawer()` (`app.js`): pigułki modułów w drawerze (wybór
modułów per profil, G8 §7z) są teraz grupowane wg `m.container`, z
etykietą grupy nad każdą podgrupą, zamiast jednej płaskiej listy 6
pigułek. Kolejność kontenerów ustalona na stałe (`CONTAINER_ORDER` —
zdrowie, praca, organizacja, finanse), nie alfabetyczna — "zdrowie"
pierwsze, bo ma dziś najwięcej modułów. Moduł bez pola `container`
trafia do grupy "Inne" (fallback, na wypadek przyszłego modułu bez
tego opcjonalnego pola — nie błąd, zarejestrowany fallback).

Nowa klasa `.tag-pill-group-label` (styles.css) — mały, wyciszony
nagłówek nad `.tag-pill-row`, odrębny od `.field-label` (ten służy do
nagłówków CAŁYCH sekcji formularza, nie podgrup wewnątrz jednej).
`#profile-module-list` przestał być samym `.tag-pill-row` — teraz to
neutralny kontener na wiele par (nagłówek grupy + rząd pigułek).

**Zero zmiany zachowania wyboru modułów** — klikanie pigułki,
zapis do `profiles.js` (`setProfileEnabledModules`), `applyModuleVisibility()`
działają identycznie jak w §7z, niezależnie od zagnieżdżenia w grupie.

Weryfikacja: nowy `smoke_container_group.py` (8/9 — 4 nagłówki grup w
ustalonej kolejności, 6 pigułek łącznie, poprawne przypisanie modułów
do grup [Zdrowie: sleep/activity/diet, Praca: work, Organizacja: tasks,
Finanse: budget], klikalność pigułki w grupie nienaruszona, przycisk
nav wciąż chowany po wyłączeniu modułu; 1 znana flaka CDN jak w innych
testach) + pełna regresja bez zmian: `smoke_g8_profiles` 17/17,
`smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21,
`smoke_g7_mealmode` 14/14, `smoke_g14` 21/21, `smoke_budget_module`
15/15, `smoke_correct_occurrence` 21/21, `smoke_nav_trim` 9/10 (znana
flaka). CACHE_NAME v22→v23.

**UWAGA — NADPISANE PRZEZ §7zf w tym samym dniu.** Po zobaczeniu tej
zmiany właściciel sprecyzował, że chodziło mu o coś innego niż
kosmetyczna poprawka pigułek — osobny, stały ekran "Sklep" w nawigacji.
`#profile-module-list`, `.tag-pill-group-label` i `smoke_container_group.py`
opisane wyżej **zostały usunięte/zastąpione** przez §7zf niecałą godzinę
później. Wpis zostaje w historii (prawdziwy stan na ten moment), ale
nieaktualny względem obecnego kodu — patrz §7zf.

## 7zf. Ekran "Sklep" — stały przycisk nawigacji do zarządzania modułami (2026-11-15)

Kontekst: po §7ze właściciel doprecyzował właściwy pomysł — nie
kosmetyczna zmiana pigułek, a osobny ekran "Sklep": karty dostępnych
komponentów (dziś: 6 wbudowanych; w przyszłości: też od innych
developerów), każdy z przyciskiem "Dodaj"/"Odłącz". Ważne rozróżnienie
nazewnictwa odkryte w tej rozmowie: słowo właściciela "kontener"
(pojedynczy, pobieralny komponent) to NIE to samo co pole `container`
z §17/§7zc (kategoria domenowa grupująca kilka modułów) — ten drugi
termin zostaje bez zmian w kodzie, pierwszy to tylko słownik
właściciela przy opisywaniu pomysłu, nie nazwa w kodzie.

**Faza teorii PRZED budową (RESEARCH_NOTES §20):** zbadano precedensy
(VS Code Extensions, Obsidian Community Plugins, Home Assistant
HACS→Marketplace, Shopify App Store, menedżery pluginów narzędzi
agentowych). Wniosek z research: stała ikona w nawigacji ma sens
TYLKO gdy przeglądanie/włączanie jest częstą czynnością (precedens
VS Code — programiści robią to wielokrotnie dziennie); przy rzadkiej
czynności (profil ControlBalance bliższy Obsidian/Shopify/HACS-po-
-2026.11) każdy zbadany precedens trzyma to w Ustawieniach, nie w
stałej ikonie. **Właściciel, po zapoznaniu się z tym wnioskiem, wybrał
MIMO TO stały przycisk w dolnym barze** — jawna, poinformowana decyzja
właściciela, nie przeoczenie badania. Odnotowane w kodzie i tu, żeby
przyszłe "uproszczenie nawigacji" nie usunęło tego bez świadomości, że
to był świadomy wybór wbrew rekomendacji.

**Zakres:**

1. Nowy widok `#view-store` (`index.html`) — karty modułów pogrupowane
   wg `container` (reuse logiki grupowania z §7ze, przeniesionej do
   współdzielonej funkcji `groupModulesByContainer()` w `app.js`), każda
   karta: ikona + etykieta + opis (nowe pole `description` w manifeście,
   patrz niżej) + przycisk "Dodaj"/"Odłącz" (toggle, etykieta zmienia
   się dynamicznie zamiast stanu `aria-pressed` na pigułce).
2. **Nowy, stały 5. przycisk w `nav.bottom-nav`** — "Sklep", obok
   Dziś/Plan/Zadania/Dieta (rdzeń z §7y). NIE jest w `MODULE_NAV_VIEW`
   (ta mapa chowa przyciski modułów, gdy moduł wyłączony) — "Sklep" to
   nawigacja CORE, nie moduł, więc jest zawsze widoczny, niezależnie od
   wybranych modułów profilu. Dodany też do `.nav-drawer-list` (9.
   pozycja) dla symetrii z resztą nawigacji.
3. **Nowe pole `description`** w manifeście modułu (`moduleRegistry.js`
   JSDoc + 6 plików w `src/modules/`) — jedno zdanie po ludzku, do
   czego służy moduł, WYŁĄCZNIE do wyświetlenia w Sklepie. Odrębne od
   `dataShape` (ten jest techniczny, do dokumentacji kontraktu danych,
   nie do UI).
4. **Usunięte z drawera:** `#profile-module-list` i cały mechanizm
   pigułek z §7ze — sekcja "Profil i moduły" w drawerze stała się
   sekcją "Profil" (tylko wybór/dodawanie/zmiana nazwy/usuwanie
   profilu; wybór MODUŁÓW przeniesiony do Sklepu). Info-dot w drawerze
   zaktualizowany, żeby wskazywać na Sklep.

**Zero zmiany architektury pod spodem** — `ModuleRegistry` zostaje
płaski, `setProfileEnabledModules`/`applyModuleVisibility()` działają
identycznie jak w §7z; "Dodaj"/"Odłącz" to wciąż czysty toggle
lokalnej widoczności (zero sieci) — "pobieranie" nie ściąga żadnego
kodu, bo wszystkie 6 modułów są już wbudowane w appkę. Realne
ściąganie komponentów od innych developerów (co ten ekran koncepcyjnie
przygotowuje) wymagałoby serwera i jest odrębną, przyszłą decyzją
(RESEARCH_NOTES §20.4, podobna kategoria do G5/G10).

Weryfikacja: nowy `smoke_store.py` (17/18 — przycisk "Sklep" obecny w
dolnym barze i drawerze, 4 nagłówki grup w ustalonej kolejności, 6 kart
łącznie z poprawnym przypisaniem do grup, każda karta ma opis, etykieta
"Dodaj"/"Odłącz" przełącza się poprawnie w obie strony, wyłączenie/
włączenie modułu z karty chowa/przywraca przycisk nav, "Sklep" nigdy
schowany [to nie moduł], stary `#profile-module-list` faktycznie
usunięty z drawera; 1 znana flaka CDN) + zaktualizowane istniejące
testy pod nowe miejsce zarządzania modułami (`smoke_g8_profiles.py`,
`smoke_budget_module.py` — otwierają Sklep przez dolny bar zamiast
drawera do przełączania modułów) + zaktualizowana asercja w
`smoke_nav_trim.py` (4→5 przycisków dolnego bara, 8→9 w drawerze —
świadoma zmiana zasady z §7y, nie regresja) + pełna regresja bez zmian:
`smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21,
`smoke_g7_mealmode` 14/14, `smoke_g14` 21/21, `smoke_correct_occurrence`
21/21. `smoke_container_group.py` (z §7ze) usunięty — testował UI, który
już nie istnieje, zastąpiony przez `smoke_store.py`. CACHE_NAME v23→v24.

## 7zg. Dane biometryczne profilu (sex/wiek/wzrost/waga) — Shared Kernel dla modułów (2026-11-15)

Kontekst: właściciel zauważył, że przed dalszą rozbudową modułów powinien
istnieć jeden "prawdziwy" profil z danymi o osobie, z którego inne
moduły (np. Dieta — kalorie) mogłyby korzystać, zamiast duplikować dane
po module. Zlecony research wg procedury faz (RESEARCH_NOTES §21) —
BMR/TDEE (Mifflin-St Jeor), precedens FHIR `Patient` (kanoniczny,
współdzielony profil osoby, z którego linkują inne zasoby), słabszy
precedens Home Assistant `person` (projektowany zbyt wąsko, społeczność
latami prosi o możliwość dopisania atrybutów) i wzorzec DDD "Shared
Kernel" (mały, jawny fragment modelu współdzielony przez wiele modułów,
zmieniany ostrożnie).

**Rozwiązanie nazewnictwa (ważne, kontynuacja §7zf):** to NIE trzeci
osobny koncept po "kontener"/"container". Dane biometryczne należą do
TEJ SAMEJ osoby, którą G8 `UserProfile` (`profiles.js`) już
reprezentuje — więc wzbogacamy istniejący profil, nie wymyślamy nowego
słowa. `UserProfile` zyskuje opcjonalne pole `ProfileBodyData`: `sex`
("M"/"K"/null), `birthYear`, `heightCm`, `weightKg`, `activityLevel`
(mnożnik BMR→TDEE 1.2–1.9). Wszystkie opcjonalne — brak zmiany
zachowania dla profilu, który ich nie wypełni.

Implementacja:
1. `profiles.js` — nowa funkcja `setProfileBodyData(id, body)` (merge,
   nie replace); pola body czytane normalnie przez istniejące
   `listProfiles()`/`activeProfile()` — zero nowego store'u.
2. Nowy plik `src/bodyMetrics.js` — Shared Kernel: `calculateBMR(body)`
   i `calculateTDEE(body)`, wzór Mifflin-St Jeor. Jedyne miejsce ze
   wzorem w repo; gotowe do reużycia przez kolejne moduły (np.
   Aktywność — kalorie spalone wg MET×waga — ŚWIADOMIE nie podłączone
   teraz, Smart Failure Handling, nikt o to nie poprosił).
3. UI: sekcja "Dane osobowe tego profilu" w drawerze (tam, gdzie już
   jest wybór/zmiana nazwy profilu — ta sama osoba, ten sam blok), pola
   płeć/rok urodzenia/wzrost/waga/poziom aktywności + przycisk "Zapisz
   dane".
4. Dieta: pod polem "Cel kaloryczny/dzień" nowa podpowiedź (widoczna
   tylko gdy profil ma kompletne dane) — "Szacowane zapotrzebowanie wg
   profilu (TDEE): X kcal/dzień [Użyj]". Przycisk "Użyj" WYPEŁNIA pole,
   NIE nadpisuje go automatycznie — pole zostaje w pełni ręcznie
   edytowalne jak dotąd (zero niespodzianki dla kogoś bez wypełnionych
   danych biometrycznych).
5. Waga jako JEDNA aktualna wartość, nie historia w czasie (patrz
   RESEARCH_NOTES §21.5 — referencyjne schematy trzymają to jako osobny
   log, ale to świadomie odłożone — nikt nie prosił o śledzenie trendu
   wagi; log można dodać później bez zmiany `weightKg`).
6. Przy tej samej okazji naprawiony utajony bug w `service-worker.js`:
   `ASSETS` nie zawierał kilku już istniejących plików
   (`moduleEvents.js`, `profiles.js`, `diet.js`, `budget.js`,
   `modules/diet.js`, `modules/budget.js`) — offline-mode precache był
   niekompletny od czasu dodania modułów Dieta/Budżet. Dodane razem z
   nowym `bodyMetrics.js`. CACHE_NAME v24→v25.

Weryfikacja: nowy `smoke_body_profile.py` (13/13 — formuła BMR/TDEE
zgodna z referencją, zapis/odczyt pól w profilu, trwałość po reload,
podpowiedź widoczna/niewidoczna zależnie od kompletności danych,
przycisk "Użyj" wypełnia pole, pole zostaje edytowalne ręcznie, brak
podpowiedzi dla profilu bez danych). Pełna regresja: `smoke_g8_profiles`
17/17, `smoke_budget_module` 15/15, `smoke_store` 17/18, `smoke_nav_trim`
10/11 (oba "FAIL" to znana flaka blokady CDN jsdelivr w sandboxie, nie
regresja).

## 7zh. Ekran "Profil" jako realny kontener tożsamości (2026-11-15, po §7zg)

Kontekst: właściciel odrzucił implementację z §7zg — dane biometryczne
wylądowały jako kolejny blok pól upchnięty w ogólnej karcie szuflady
(razem z Wygląd/Dane), nie jako "realny kontener Profil". Podkreślił
znaczenie trendów projektowych i estetyki appki. Faza teorii
(RESEARCH_NOTES §22): Profil i Ustawienia to odrębny, nazwany wzorzec
UX, nie podkategoria (analiza 809 aplikacji: Ustawienia 71,4%, Profil
58,0% — oba powszechne, ale TRAKTOWANE JAKO ODRĘBNE ekrany); chowanie
tożsamości w nierozróżnionej liście pól jest wprost nazywane błędem w
literaturze UX; wzorzec "hero tożsamości" (awatar+nazwa na górze,
dopiero pod tym formularz) jest standardem (SwiftUI/vp0 profile
building blocks); drawer jako PUNKT WEJŚCIA jest słuszny (profile edytuje
się rzadko — Instagram/Spotify wzorem), ale musi prowadzić do WŁASNEGO
EKRANU, nie do pól w karcie (jak już zrobiono dla "Sklepu", §7zf) —
NIE jako 6. ikona dolnego bara (przekroczyłaby rekomendowane 3-5
pozycji z literatury, bez uzasadnienia częstotliwością użycia).
Precedens z tej samej domeny: FeelFine (open-source Kotlin/Compose
tracker aktywności) trzyma dane osobowe w dedykowanym
`ui/profile/ProfileFragment`, odrębnym od ekranu wyniku dnia.

Implementacja:
1. Nowy widok `view-profile` (sekcja na górze `<main>`, analogicznie do
   promocji "Sklepu") z hero tożsamości: `.profile-avatar` (koło,
   inicjał imienia profilu, kolor `--dusk`) + nazwa profilu (Fraunces,
   `--text-display`) + krótki podtytuł wyjaśniający czym jest "profil".
2. Pod hero: "Przełącz profil" (select + nowy/zmień nazwę/usuń —
   PRZENIESIONE z karty drawera, zero zmiany logiki) i karta "Dane
   biometryczne" (pola z §7zg, PRZENIESIONE z karty drawera) + nowy
   podgląd na żywo `#profile-bmr-preview` (BMR/TDEE liczone tą samą
   funkcją co podpowiedź w Diecie — natychmiastowy feedback, że dane
   faktycznie coś liczą, zanim właściciel dojdzie do Diety).
3. Wejście: nowy przycisk "Profil" w `.nav-drawer-list` (NA SZCZYCIE
   listy — pierwszy punkt kontaktu, zgodnie z 22.3), zero zmiany w
   `applyModuleVisibility`/`MODULE_NAV_VIEW` (to nie moduł, jak Sklep).
4. Karta drawera WRACA do bycia czystą nawigacją + ogólne ustawienia
   aplikacji (Wygląd, Dane/backup) — nic z tego nie jest danymi o
   osobie, więc zgodnie z 22.1 NIE należy do Profilu.
5. Nowe style CSS: `.profile-header`/`.profile-avatar`/
   `.profile-header-name`/`.profile-header-sub` — reużywają istniejące
   tokeny (`--dusk`, Fraunces, `--text-display`), zero nowego systemu.
6. `renderProfileDrawer()` przemianowane na `renderProfileScreen()` w
   całym `app.js` (nazwa funkcji ma teraz odzwierciedlać realny ekran,
   nie "drawer") — czysto kosmetyczna zmiana nazwy, ta sama logika +
   dopisany render hero/avatara/podglądu BMR.

Weryfikacja: `smoke_body_profile.py` rozszerzony do 18/18 (nowe
sprawdzenia: klik "Profil" w drawerze zamyka drawer i aktywuje
`#view-profile`, hero pokazuje nazwę/inicjał aktywnego profilu, podgląd
BMR/TDEE aktualizuje się po zapisie). Zaktualizowane `smoke_g8_profiles.py`
(nawigacja do `view-profile` przed `#btn-add-profile`/`#btn-delete-profile`
— te kontrolki żyją teraz na ekranie, nie w karcie drawera) i
`smoke_nav_trim.py` (9→10 pozycji drawera — świadomy dodatek "Profil",
nie regresja). Pełna regresja bez zmian: `smoke_budget_module` 15/15,
`smoke_store` 17/18, `smoke_g7_ui` 19/19, `smoke_g15` 19/19,
`smoke_invariant1` 21/21 (pozostałe "FAIL" to znana flaka CDN).

## 7zi. Dwupoziomowa nawigacja: ikona Profilu w nagłówku + Dock dynamiczny (2026-11-15, po §7zh)

Kontekst: właściciel odrzucił §7zh po trzeci raz — "Profil dalej nie jest
osobnym kontenerem, a menu dalej zaśmiecone" — i zaproponował dwa paski
nawigacji (1 stały: Profil/Menu, 2: wybrane kontenery, może ruchome jak
na Macu). Faza teorii: RESEARCH_NOTES.md §23 (iOS/macOS Dock = stała
pozycja + WYBIERANA zawartość, nie dwa ruchome paski; realne precedensy
Taskito/Frugalite — zablokowane krańce + środek wybierany; ostrzeżenie z
case study Bloomberga — ręczne "Edit"/przeciąganie historycznie nie
działa). Właściciel zatwierdził pełną przebudowę (opcja 1) z dopiskiem:
"możesz też coś ulepszyć, a nie tylko kopiować" — stąd decyzje niżej są
świadomie INNE niż literalna kopia Docka, nie przez przypadek.

**Decyzje (różnią się od literalnego skopiowania wzorca — uzasadnienie
każdej):**

1. **Nie nowy pasek górny — REUSE istniejącego `.app-header`.** Appka
   miała już stały, zawsze widoczny nagłówek (hamburger + data + h1).
   Budowanie DRUGIEGO paska byłoby niepotrzebnym nowym elementem chrome
   — zamiast tego `#btn-profile-avatar` (awatar z inicjałem, ten sam
   `--dusk`/Fraunces co hero z §7zh) dodany do TEGO SAMEGO nagłówka,
   zwierciadlane odbicie hamburgera (lewy/prawy górny róg). To daje
   Profilowi realne, zawsze widoczne miejsce — bez budowania nowego UI.
2. **Dock bez trybu "Edit"/przeciągania.** Bloomberg (RESEARCH_NOTES
   §23.3) udokumentował, że ręczna customizacja nawigacji historycznie
   "nie działa" i wymaga zbyt dużo pracy od użytkownika. ControlBalance
   ma już mechanizm wyboru — ekran "Sklep" (§7zf, Dodaj/Odłącz) — więc
   Dock jest czystą FUNKCJĄ tego wyboru (REUSE-FIRST), nie nowym trybem
   do nauczenia się.
3. **Zakotwiczone krańce, deterministyczny środek.** `renderDock()` w
   `app.js`: "Dziś" i "Plan" zakotwiczone po lewej (home + rdzeń appki,
   §7y — nie moduł do wyłączania), "Sklep" zakotwiczone po prawej (stąd
   się zarządza modułami — wzorem "More always last" z Taskito). Środek:
   do 2 modułów z `MODULE_NAV_VIEW` (Zadania/Dieta/Budżet) WŁĄCZONYCH w
   aktywnym profilu, sortowane wg `CONTAINER_ORDER` (ta sama kolejność
   co grupy w Sklepie — jeden system priorytetu, nie dwa). Nadwyżka
   (więcej niż 2 kandydatów) zostaje dostępna tylko z drawera —
   zamierzony, łagodny overflow (Taskito robi to samo), nie błąd. Dla
   domyślnego profilu (wszystkie moduły włączone) daje to Dziś/Plan/
   Dieta/Zadania/Sklep — ten sam ZESTAW co dawny statyczny bar, ale
   Dieta przed Zadaniami (priorytet kontenera "zdrowie" > "organizacja")
   — świadoma, drobna zmiana kolejności, nie regresja.
4. **Dock renderowany od zera przy każdej zmianie, nie hidden-toggle.**
   `nav.bottom-nav` to teraz pusty kontener w HTML (`id="bottom-nav"`),
   wypełniany przez `renderDock()` wywoływane z `applyModuleVisibility`
   (czyli przy starcie, zmianie profilu i każdym Dodaj/Odłącz w Sklepie).
   Przyciski, których moduł jest wyłączony, w ogóle NIE ISTNIEJĄ w DOM
   (zamiast `hidden=true`) — prostsze, zero rozjazdu między stanem
   Sklepu a tym, co faktycznie widać.
5. **Drawer wraca do jednej roli.** "Profil" USUNIĘTY z
   `.nav-drawer-list` (ma już ikonę w nagłówku — dwie drogi do tego
   samego ekranu to szum, nie wygoda). Drawer = pełna lista WSZYSTKICH
   miejsc (9 pozycji, włącznie z tymi bez slotu w Docku, np. Budżet) +
   ogólne ustawienia (Wygląd/Dane) — zgodne z Material Design: drawer
   poprawnie skaluje się do wielu pozycji, dopóki nie miesza ról
   (RESEARCH_NOTES §23.5).
6. CSS: `.profile-avatar-btn` (nowy, zwierciadlane odbicie
   `.hamburger-btn`) + `.app-header` dostał `padding-left: 68px`, żeby
   data/h1 nie wchodziły na nową ikonę (offset `left` elementu absolute
   liczy się od krawędzi paddingu — jedyna potrzebna zmiana layoutu).

Weryfikacja: `smoke_nav_trim.py` (5 w Docku, ustalony nowy porządek,
drawer 9 pozycji), `smoke_g8_profiles.py` 18/18 (klik awatara zamiast
hamburger+drawer+Profil; przyciski usunięte z DOM, nie `hidden`, dla
wyłączonych modułów), `smoke_body_profile.py` 17/17, `smoke_store.py`
17/18, `smoke_budget_module.py` 15/15 (pozostałe "FAIL" to znana flaka
CDN/proxy w sandboxie, zweryfikowane manualnie — niezwiązane ze zmianą).
`service-worker.js` CACHE_NAME → v26.

## 8. Zasady nienaruszalne (invarianty)

1. UI nigdy nie pisze bezpośrednio do storage — tylko przez `DataStore`.
2. Dane użytkownika nigdy nie opuszczają urządzenia w V1 (brak sieci do
   zewnętrznych serwerów poza ewentualnym CDN assetów).
3. Każdy nowy moduł domenowy (np. "Dieta" w przyszłości) dostaje własny
   plik w `src/modules/` i własny typ w modelu danych — zero "god objects".
4. Zmiana tego manifestu = wpis w ROADMAP.md + uzasadnienie.
5. Żadna decyzja "czy przypomnieć / jak mocno eskalować / co zasugerować"
   nie jest zakodowana w UI ani w module domenowym — zawsze przechodzi
   przez `DecisionEngine` (§7a). To jedyny punkt, który w przyszłości
   może sięgnąć po lokalny LLM, bez zmian gdzie indziej.
6. Każdy model AI użyty w aplikacji (gdy już się pojawi) musi być
   open-source i uruchamiany lokalnie na urządzeniu użytkownika —
   zero zewnętrznych API/chmury dla logiki decyzyjnej, zgodnie z zasadą
   prywatności (invariant 2).
