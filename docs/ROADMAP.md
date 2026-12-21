# ROADMAP.md — ControlBalance

Status: ŹRÓDŁO PRAWDY dla priorytetów. Praca jest zakotwiczona WYŁĄCZNIE
w aktywnym GOALu poniżej. Nic poza aktywnym GOALem nie jest realizowane
bez świadomej decyzji właściciela.

## STAN NA KONIEC DNIA (2026-10-22, po północy — ciąg dalszy sesji z 10-21) — szybka orientacja na następną sesję

- **Zrealizowane:** G11, G12, G4, G13, G14, bugfix cache'u service workera,
  czwarta runda feedbacku (ikony ⓘ), G4b (WHO-5), holistyczny przegląd
  gotowości architektury na V2/serwer, faza teorii TWA vs Capacitor vs
  G15, zapis kierunku na przyszłość (moduły twórców + wydarzenia z
  prowizją, §7m), piąta runda feedbacku UX (symetria siatki, kolor
  bloków, pierścienie statystyk, domyślne zatwierdzanie, dźwięki alarmu —
  §7n), **G3 — ModuleRegistry** (§7o), **Hybryda Zadania ↔ Plan**
  (opcjonalna godzina zadania + punkt na osi czasu — §7p), **Zadania —
  pełny model** (własny store, data dowolnego dnia, cykliczność,
  "Kiedykolwiek" — §7q, reakcja na ocenę właściciela "Hybryda bez
  sensu"), **Czytelność i format czasu — holistyczna reforma** (nazwana
  skala typograficzna 6 ról, naprawa kontrastu `--muted` do AA,
  `tabular-nums`, jeden format czasu per znaczenie w całej appce — §7r,
  reakcja na ocenę właściciela "poprawki punktowe, chcę holistycznie"),
  **"Teraz/Dalej" — stałe 3 kontenery** (zamiast przełącznika Pokaż
  więcej/mniej; rozłożona siatka 1fr×3, pusty slot = spójny przygaszony
  placeholder — §7s). Pełne DoD każdego — patrz "ZREALIZOWANE GOALE" niżej.
- **Zmiana kolejności (2026-10-21→22):** właściciel doprecyzował realny
  plan testowania (P52 → własny telefon → kilka telefonów → dopiero
  wtedy serwer) — G9/G10 odłożone do etapu "kilka telefonów", G3
  przesunięty przed nie i już zrobiony. Kolejka: **G3 ✅ → G7** (zamiast
  pierwotnego G10→G3→G7).
- **Następny krok:** **G7 — Moduł Diety i Zakupów**, nierozpoczęty, czeka
  na sygnał właściciela (patrz "AKTYWNY GOAL" niżej). To pierwszy
  prawdziwy test, czy wspólny `render()` per moduł (świadomie POZA
  zakresem G3) ma sens — patrz Architecture Manifest §7o.
- **Zarejestrowane, nierozpoczęte zadania w backlogu:** G15 (bezpieczeństwo
  danych: `persist()` + eksport/import — zgłoszone przez właściciela,
  świadomie odłożone), przygotowawcza migracja `sleep.js`/`work.js` z
  `localStorage` do `DataStore` PRZED G5 (patrz "Zarejestrowane ryzyka"),
  "Koryguj" (edycja pojedynczego wystąpienia bloku na dany dzień, bez
  zmiany reguły cyklicznej) — świadomie poza zakresem piątej rundy
  feedbacku, patrz Architecture Manifest §7n.
- **Właściciel testuje na P52 (laptop)**, docelowo przechodzi na własny
  telefon, potem kilka telefonów — **do tego potrzebny GitHub Pages
  (HTTPS)**, instrukcja publikacji przekazana w czacie (nie zapisana
  osobno w docs — jeśli właściciel wróci z pytaniem o deployment, to już
  było omówione).
- **Znana, nierozwiązana sprawa z dzisiejszej sesji:** problem z nawigacją
  w Firefoksie (stary service worker) — zdiagnozowany jako cache, NIE kod;
  poprawka (`cache:"reload"`, CACHE_NAME bumpy) wdrożona, ale właściciel
  nie potwierdził jeszcze ostatecznie, że u niego na PC już działa po
  pełnym zamknięciu Firefoksa. Jeśli wróci z "dalej nie działa" — zacznij
  od weryfikacji, czy faktycznie zrobił pełny restart przeglądarki, nie
  tylko odświeżenie karty.

## DECYZJE STRATEGICZNE (2026-10-20, właściciel)

Właściciel doprecyzował docelową wizję: ControlBalance ma być elastycznym,
**modułowym** asystentem życia w balansie — nie tylko dla siebie, docelowo
dla różnych profili (dzieci: plan szkoły/zajęć, dorośli: praca/dieta/aktywność),
z obsługą zmiennych okoliczności życiowych (utrata pracy, urlop, choroba,
święta). Trzy decyzje, które kształtują ROADMAP i Architecture Manifest
od tego miejsca:

1. **Następny GOAL: Egzekwowanie + Tryby dnia** (G2, patrz niżej) —
   fundament pod kolejne moduły, zamiast od razu przebudowywać architekturę
   lub zaczynać moduł diety.
2. **LLM (open-source, lokalny) — dopiero gdy konkretny moduł tego
   wymaga**, nie teraz. Architektura dostaje jednak już teraz abstrakcję
   `DecisionEngine` (patrz Architecture Manifest §8), żeby podmiana
   reguł → model lokalny (Llama 3.2 / Phi-3.5-mini / Gemma 2 przez
   Ollama/llama.cpp) nie wymagała przepisywania modułów.
3. **Eskalacja przypomnień na start: tylko w ramach appki** (powiadomienia +
   zmiany wizualne w PWA). Integracja systemowa (szarość ekranu telefonu,
   alarmy systemowe) wymaga wyjścia poza PWA — odłożona do czasu, aż G2
   pokaże, czy delikatna eskalacja w appce wystarcza.

## KOLEJNOŚĆ REALIZACJI (ustalona 2026-10-20, zaktualizowana 2026-10-21)

1. ~~**G9** — Czat live~~ ✅ kod gotowy, czeka na test właściciela (2 urządzenia)
2. ~~**G11** — Harmonogram + wyliczany DayMode~~ ✅ (wstawiony 2026-10-21,
   zmiana strategii względem G1/G2 — zgoda właściciela, patrz Architecture
   Manifest §7f) — fundament pod G4, dlatego PRZED nim
3. ~~**G12** — UX: czas od/do, kategorie + własna etykieta, hamburger,
   timeline wyśrodkowana na "teraz"~~ ✅ (wstawiony 2026-10-21, kolejna
   zmiana strategii — zgoda właściciela, patrz Architecture Manifest §7g) —
   poprawka dostępności/UX na bazie G11, PRZED G4, by G4 nie dziedziczył
   tych samych braków
4. ~~**G4** — Dashboard tygodniowy~~ ✅ (korzysta z harmonogramu G11 i UX G12,
   + przełącznik wyglądu jasny/ciemny/automatyczny)
5. ~~**G13** — Design pass: timeline z zaplanowanymi blokami, karta
   Teraz/Dalej w stylu nawigacji, duplikowanie bloków, pigułki dni
   tygodnia, czytelność trybu~~ ✅ (wstawiony 2026-10-21, kolejna runda
   feedbacku po użyciu G12, patrz Architecture Manifest §7i) — poprawka UX
   na bazie G11/G12, PRZED G4b
6. ~~**G14** — Edycja w miejscu, standard podpowiedzi, kolory kategorii~~ ✅
   (wstawiony 2026-10-21, trzecia runda feedbacku po użyciu G13, patrz
   Architecture Manifest §7j) — poprawka UX na bazie G13, PRZED G4b
7. ~~**G4b** — WHO-5~~ ✅ (2026-10-21, patrz Architecture Manifest §7l) —
   poprzedzony holistycznym przeglądem gotowości architektury na V2/serwer
   na żądanie właściciela (potwierdzona kolejność G4b→G10→G3→G7→G5/G8)
8. ~~**G10** — Impulsy push~~ **ODŁOŻONE** (2026-10-21, zmiana kolejności —
   patrz niżej)
9. ~~**G3** — ModuleRegistry~~ ✅ (2026-10-22, przesunięty przed G9/G10,
   patrz "ZMIANA KOLEJNOŚCI" niżej, i Architecture Manifest §7o)
10. ~~**G7** — Dieta i Zakupy~~ ✅ KOD GOTOWY (2026-10-22, patrz Architecture
    Manifest §7t/§7u/§7v) — V1 + doszlifowanie (tryb dnia, generator
    planu); bez integracji gazetek (przeniesiona do G10), bez skanera
    kodów/optymalizacji zakupów (RESEARCH_NOTES §15.4/§15.5)
11. ~~**G15** — Bezpieczeństwo danych~~ ✅ KOD GOTOWY (2026-11-14, patrz
    Architecture Manifest §7w)
12. ~~**[mały krok]** Przeniesienie `sleep.js`/`work.js` z `localStorage`
    do `DataStore`~~ ✅ KOD GOTOWY (2026-11-14, naprawa inwariantu #1,
    patrz Architecture Manifest §7x)
13. **G5** — Konto i synchronizacja w chmurze. **WSTRZYMANE (2026-11-14,
    decyzja właściciela: "na razie działamy lokalnie, nie przenosimy na
    serwer zew.")** — czeka na sygnał, że właściciel chce przejść do
    infrastruktury serwerowej. Nie blokuje pozostałych pozycji poniżej,
    które są czysto lokalne.
14. ~~**[mały krok]** Przycięcie `.bottom-nav` do rdzenia~~ ✅ KOD GOTOWY
    (2026-11-14, patrz Architecture Manifest §7y) — rdzeń dolnego bara:
    Dziś/Plan/Zadania/Dieta (4 pozycje); Przypomnienia/Tydzień/Czat
    nadal dostępne w pełni przez drawer (☰), nic nie zgubione
15. **G8** — Profile i wybór modułów. **CZĘŚĆ LOKALNA ✅ KOD GOTOWY
    (2026-11-15, patrz Architecture Manifest §7z)** — profile jako
    przełączane WIDOKI na współdzielonych danych (nie odrębne dane per
    profil — ta decyzja właściciela, wybrana z 3 wariantów w
    RESEARCH_NOTES §16, bliższa metaforze "szwedzkiego stołu": jeden
    stały kręgosłup = harmonogram/"Dziś", moduły = opcjonalne dokładane
    elementy). "Udostępnienie innym" (realne multi-device/multi-osoba z
    odrębnymi danymi, wariant C z §16) WCIĄŻ czeka na G5. **Rozszerzony zakres
    (2026-11-14, na żądanie właściciela: "budowa cała musi być
    modułowa, dobieranie/ukrywanie funkcji które mnie interesują"):**
    G8 ma dostarczyć też WYBÓR MODUŁÓW per profil (korzystając z już
    istniejącego `ModuleRegistry` z G3 — żadna nowa architektura, tylko
    UI nad tym, co już jest), nie tylko konta/współdzielenie. To
    dokładnie to, co opis G8 już zakładał nieformalnie (profil "dziecko"
    widzi plan szkoły, profil "dorosły" widzi pracę/dietę/aktywność) —
    teraz jawnie potwierdzone jako wymagana część zakresu, nie tylko
    przykład. Świadomie NIE budowane wcześniej/osobno — robienie tego
    przed G8 (bez systemu profili) oznaczałoby budowę prowizorycznego
    mechanizmu na jednego użytkownika, a potem drugi raz "na serio" przy
    G8 (REUSE-FIRST, AGENTS.md §2).
    **Moduł Budżet** — ✅ KOD GOTOWY (2026-11-15, patrz Architecture
    Manifest §7zb) — miesięczny limit, planowany dochód, cel
    oszczędności, wydatki, osobna domena od G7 (Dieta), bez połączenia
    z innymi modułami (szyna zdarzeń §7za świadomie niepodłączona).
16. **G10** — Impulsy push + integracja z gazetkami — odblokowuje się
    naturalnie, gdy właściciel po G5 realnie dotrze do etapu "kilka
    telefonów/testerów" (patrz "ZMIANA KOLEJNOŚCI" niżej); do tego czasu
    zostaje odłożony
17. **G6** — Badanie integracji z zegarkami (sama faza teorii) — bez
    twardej kolejności, niskie ryzyko/koszt, może wejść równolegle w
    dowolnym momencie, jeśli właściciel zechce (nie blokuje niczego
    powyżej i nic go nie blokuje)

### UZASADNIENIE KOLEJNOŚCI 11-17 (2026-10-22, na żądanie właściciela)

- **G15 pierwszy**, bo jest najtańszy (zero nowych zależności, dwie
  natywne poprawki: `navigator.storage.persist()` + eksport/import JSON)
  i chroni przed REALNĄ stratą danych już TERAZ — appka ma coraz więcej
  historii (sen/praca/dieta/zadania/czat), a właściciel sam zgłosił tę
  obawę 2026-10-21. Backlog G15 już wcześniej zalecał "najlepiej PRZED
  G5" — eksport/import nie powinien kolidować z przyszłym mechanizmem
  sync.
- **Drobna poprawka inwariantu #1 PRZED G5** — `sleep.js`/`work.js`
  piszą bezpośrednio do `localStorage`, z pominięciem `DataStore`
  (złamanie §8). Nieszkodliwe dziś (appka lokalna), ale ten stan NIE
  przepłynie przez przyszłą synchronizację G5, dopóki nie trafi do
  `DataStore.getSetting/setSetting` — taniej to zrobić teraz, osobno,
  niż w środku budowy G5.
- **G5 przed G8** — multi-profile (G8) potrzebuje jakiegoś systemu
  kont/urządzeń, a G5 go dostarcza. Budowanie G8 przed G5 oznaczałoby
  profile bez mechanizmu ich bezpiecznego rozdzielenia/synchronizacji.
- **Przycięcie nawigacji PRZED G8** — G8 (profile) prawdopodobnie dodaje
  kolejne widoki/przełącznik profilu; lepiej najpierw sprowadzić
  `.bottom-nav` do rdzenia (hamburger jako pełne wejście do reszty), niż
  dokładać 8. pozycję do już przeciążonego bottom-bara.
- **G10 po G5, nie przed** — sam Web Push/gazetki nie są pilne, dopóki
  właściciel testuje na jednym urządzeniu; G5 (sync w chmurze) to
  naturalny moment, w którym realnie zacznie się testowanie
  wielourządzeniowe, czyli dokładnie warunek, który właściciel sam
  postawił 2026-10-21 (patrz "ZMIANA KOLEJNOŚCI" niżej) — G10 **nie
  zostaje automatycznie odblokowany przez samo wdrożenie G5**, czeka na
  faktyczny sygnał właściciela "jestem na etapie kilku telefonów",
  tak jak dotychczas.
- **G6 poza sekwencją** — to tylko faza teorii (research, bez kodu
  produkcyjnego), nie blokuje niczego i nic go nie blokuje — może wejść
  w dowolnym wolnym momencie, nawet równolegle z czymś innym, bez
  zmiany tej kolejności.

### ZMIANA KOLEJNOŚCI (2026-10-21, decyzja właściciela)

Właściciel doprecyzował swój realny plan testowania: **P52 (laptop) teraz
→ własny telefon → kilka telefonów → dopiero wtedy ewentualny serwer
pośredni.** To oznacza, że etap "kilka telefonów", od którego zależy
sens G9 (czat P2P — testerzy) i G10 (Web Push — dostarczanie w tle,
realnie wartościowe przy wielu urządzeniach/użytkownikach), jest odległy.
Budowanie G10 teraz byłoby kodowaniem czegoś, czego nie dałoby się
przetestować przez dłuższy czas.

**Decyzja:** G9 i G10 **odłożone** (kod G9 zostaje gotowy, nieaktywny) do
czasu, aż właściciel faktycznie dotrze do etapu "kilka telefonów/testerów".
Kolejka: **G3 → G7**, zamiast G10→G3→G7. G5/G6/G8 bez zmian (już bez
przypisanej kolejności).

## AKTYWNY GOAL

**Brak — przebudowa nawigacji: ikona Profilu w nagłówku + Dock
dynamiczny (§7zi, po trzecim odrzuceniu §7zh) ukończona. OWNER GATE —
czeka na decyzję właściciela.**
Właściciel odrzucił §7zh po TRZECI raz ("Profil dalej nie jest osobnym
kontenerem, a menu dalej zaśmiecone") i zaproponował dwa paski
nawigacyjne (stały: Profil/Menu + wybrane kontenery, może ruchome jak
na Macu). Faza teorii (RESEARCH_NOTES §23): iOS/macOS Dock to STAŁA
pozycja + WYBIERANA zawartość (nie dwa ruchome paski); realne
precedensy (Taskito/Frugalite: zakotwiczone krańce + wybierany środek);
ostrzeżenie z case study Bloomberga (ręczne "Edit"/przeciąganie
historycznie zawodzi). AskUserQuestion z rekomendacją — właściciel
wybrał pełną przebudowę, z dopiskiem "możesz też coś ulepszyć, a nie
tylko kopiować". Zaimplementowano: `#btn-profile-avatar` — stała ikona
w ISTNIEJĄCYM nagłówku appki (REUSE, nie nowy pasek), zwierciadlane
odbicie hamburgera; `renderDock()` w `app.js` — dolny bar renderowany
na nowo przy każdej zmianie, Dziś/Plan zakotwiczone po lewej, Sklep po
prawej, środek = do 2 modułów z własnym widokiem WŁĄCZONYCH w profilu
(sortowane wg `CONTAINER_ORDER`, nadwyżka → drawer, bez trybu
"Edit"/przeciągania — unika ryzyka z Bloomberga, bo mechanizm wyboru
już istnieje w Sklepie). "Profil" usunięty z drawera (ma już ikonę w
nagłówku) — drawer wraca do jednej, czystej roli (9 pozycji + Wygląd/Dane).

**Poprzedni krok: ekran "Profil" jako realny kontener tożsamości (§7zh,
po §7zg) — hero tożsamości (awatar+nazwa) NA GÓRZE własnego ekranu,
pod tym przełącznik profili + dane biometryczne + podgląd BMR/TDEE na
żywo. Odrzucone w kroku powyżej jako wciąż niewystarczające (pozycja na
liście w drawerze, nie "realny kontener").**

**Krok wcześniejszy: dane biometryczne profilu (§7zg, ten sam dzień, po
§7zf) — Shared Kernel `bodyMetrics.js` (BMR/TDEE, Mifflin-St Jeor),
podpowiedź "Użyj" w Diecie (bez nadpisywania ręcznego pola). Przy tej
okazji naprawiony też utajony bug precache w `service-worker.js`
(kilka plików modułów Dieta/Budżet brakowało w `ASSETS`).**

**Wcześniejszy krok: ekran "Sklep" (stały przycisk nawigacji do
zarządzania modułami) ukończony (2026-11-15, §7zf).** Grupowanie UI wg
`container` z §7ze (ta sama sesja, wcześniej tego dnia) okazało się
tylko częściowym zrozumieniem pomysłu właściciela — po doprecyzowaniu
("kontener do pobrania", nawigacja, w przyszłości też od innych
developerów) zbudowano osobny ekran "Sklep": karty modułów z
"Dodaj"/"Odłącz", 5. stały przycisk w dolnym barze. Faza teorii
(RESEARCH_NOTES §20) zbadała precedensy (VS Code, Obsidian, HACS,
Shopify) i zarekomendowała inaczej (Ustawienia/drawer, nie stała
ikona) — **właściciel, poinformowany o tym wniosku, wybrał mimo to
stały przycisk** — jawna decyzja wbrew rekomendacji, nie przeoczenie.
Pozostałe dwie opcje z wcześniejszego pytania (filtr "Tydzień" wg
profilu / szyna zdarzeń Dieta→Budżet) WCIĄŻ czekają w backlogu, jeśli
właściciel zechce ciągnąć dalej lokalnie przed G5. Zejście do
zaległości backlogu (po pytaniu "szyna czy budżet dalej?"): poprawka
`smoke_g14.py` → "Koryguj" → G6 faza teorii → ryzyko iOS Safari →
grupowanie UI wg container (§7ze, nadpisane) → ekran "Sklep" (§7zf).
G15 (§7w), naprawa inwariantu #1 (§7x), przycięcie nawigacji
(§7y), G8 lokalne (§7z), szyna zdarzeń (§7za), moduł Budżet (§7zb),
pole `container` (§7zc) i "Koryguj" (§7zd) wdrożone na sygnały
właściciela. Szyna zdarzeń (`src/moduleEvents.js`) wciąż CZYSTĄ
INFRASTRUKTURĄ — żaden moduł z niej nie korzysta (zero konkretnego
powodu/drugiego konsumenta na razie — właściciel świadomie odrzucił
podłączenie Dieta↔Budżet teraz, mimo że oba końce już istnieją).
**G5 — Konto i synchronizacja w chmurze — WSTRZYMANE** na żądanie
właściciela (2026-11-14: "na razie działamy lokalnie, nie przenosimy
na serwer zew."); podobnie G10 i "udostępnianie innym" z G8 (zależą
strukturalnie od G5). **G6 (RESEARCH_NOTES §18): zero kodu — każda z
czterech dróg integracji z zegarkiem (HealthKit, Health Connect,
chmurowe API dostawców, Web Bluetooth) wymaga albo natywnego wrappera,
albo wyjątku od inwariantu §8.2, albo akceptacji bardzo wąskiego
pokrycia — rekomendacja: nie realizować teraz (Smart Failure Handling,
brak realnego przypadku użycia), decyzja odłożona do Owner Gate gdy
pojawi się konkretna potrzeba. Powiadomienia na zegarku NIE wymagają
osobnej pracy — przyjdą automatycznie z G10/Web Push.** Agent NIE
zaczyna kodować kolejnego kroku bez wyraźnego sygnału właściciela,
zgodnie z dotychczasowym wzorcem Owner Gate.

## ZREALIZOWANE GOALE

- **G15 — Bezpieczeństwo danych** ✅ KOD GOTOWY (2026-11-14) — patrz
  Architecture Manifest §7w. Zgłoszone 2026-10-21, uporządkowane w
  harmonogramie 2026-10-22, wdrożone na sygnał "zaczynaj g15". DoD:
  - [x] `requestPersistentStorage()` — prośba `navigator.storage.persist()`,
        status widoczny w drawerze hamburgera
  - [x] `DataStore.exportAll()` — eksport wszystkich 11 store'ów do
        jednego pliku JSON, przycisk "Pobierz kopię zapasową"
  - [x] `DataStore.importAll()` — przywrócenie z pliku (pełne
        zastąpienie, nie scalanie), z ostrzeżeniem o nieodwracalności,
        pomija nieznane store'y bez udawania 100% przywrócenia
  - [x] Zero nowych widoków nav (świadomie w drawerze, nie na
        przeciążonym już bottom-nav)
  Weryfikacja: `smoke_g15.py` 19/19 + pełna regresja bez zmian (G3,
  G16, G4b, G14 znane, smoke_tasks_*, typography_time, smoke_g7_*).
- **G7 — Moduł Diety i Zakupów** ✅ KOD GOTOWY (2026-10-22) — patrz
  Architecture Manifest §7t (warstwa danych) i §7u (warstwa UI),
  RESEARCH_NOTES §14. Faza teorii pogłębiona na żądanie właściciela
  ("nie idź pierwszym logicznym rozwiązaniem technicznym") przed
  implementacją (§14.3.1-14.5). Zakres V1 potwierdzony przez właściciela
  (AskUserQuestion, 2026-10-22). DoD:
  - [x] Kalorie — statyczna lokalna baza `NUTRITION_SEED` (45 pozycji,
        wzorowana na USDA FoodData Central, §14.1), zero zapytań
        sieciowych w runtime
  - [x] Przepisy + planer posiłków — własny prosty silnik regułowy
        (`suggestRecipes`, §14.2), kalorie/porcję wyliczane z
        `NUTRITION_SEED`
  - [x] Profil z wyborem preferowanych sklepów (§14.4) — pigułki,
        6 sieci, zapisywany w `DataStore` jako `dietProfile`
  - [x] Wirtualna lodówka/spiżarnia (§14.5) — nowy store IndexedDB
        `pantryItems`, agregacja ilości, zejście do zera przy
        oznaczeniu posiłku zjedzonym (nieodwracalne, świadomie)
  - [x] Plan posiłków — nowy store `mealPlanEntries`, lista
        sortowana po (data, pora)
  - [x] Lista zakupów — `generateShoppingList`, plan posiłków minus
        stan spiżarni, tylko brakujące pozycje
  - [x] UI "Dieta" — 5 pod-sekcji (profil/spiżarnia/przepisy/plan/
        lista zakupów), dodana do nawigacji (bottom-nav + hamburger)
  - [x] 5. moduł zarejestrowany w `ModuleRegistry` (pierwszy prawdziwy
        test, czy wspólny `render()` per moduł ma sens — G3, §7o)
  - [x] **Doszlifowanie po Owner Gate (§7v, RESEARCH_NOTES §15):** tryb
        dnia → dobór dania (`suggestRecipes()` + `busyDay`,
        `isBusyDay()`, `Recipe.prepMinutes`/`batchFriendly`) + generator
        planu na okres (`generateMealPlan()`, reguła wariacji)
  - [ ] Skaner kodów kreskowych do spiżarni + optymalizacja zakupów 1
        vs 2 sklepy — ŚWIADOMIE ODŁOŻONE na żądanie właściciela,
        RESEARCH_NOTES §15.4/§15.5
  - [ ] **Integracja z gazetkami sklepów — ŚWIADOMIE PRZENIESIONA do
        G10.** Nie jest to kwestia prawna/kosztu (sieci same publikują
        e-gazetki publicznie — trafna intuicja właściciela), tylko
        techniczna: appka czysto kliencka nie może z przeglądarki
        odczytać treści z innej domeny (CORS) bez własnego
        serwera-pośrednika — ten sam typ infrastruktury co już
        zaplanowany G10 (Web Push). Decyzja właściciela: zrobić obie
        razem, gdy ruszy G10 (jedna świadoma zmiana inwariantu §8, nie
        dwie osobne).
  - [ ] Składnik spoza 45-pozycyjnej listy `NUTRITION_SEED` — świadomie
        poza zakresem V1, baza rozszerzana w kolejnych rundach
  Weryfikacja: `smoke_g7_data.py` 14/14 + `smoke_g7_ui.py` 19/19 + pełna
  regresja (G3 9/9, G16 20/20, G4b 12/12, G14 17/19 — 2 znane
  nieaktualne asercje sprzed tej zmiany, niezwiązane z Dietą,
  smoke_tasks_* i typography_time bez zmian).
- **G1 — MVP V1: Dzienny Planer Balansu** ✅ DONE (2026-10-20) — licznik
  snu, aktywność, praca, zadania, przypomnienia, dashboard dnia/tygodnia.
- **G2 — Egzekwowanie + Tryby dnia** ✅ DONE (2026-10-20) — DecisionEngine,
  DayMode, eskalacja gentle/visual/firm, reguła pory snu z auto-wygaszaniem,
  reguła Pobudka z akcjami Wstałem/Drzemka.
- **G9 — Czat testerski P2P (Trystero)** ✅ KOD GOTOWY (2026-10-20) —
  zaproszenia, czat na żywo, ekran zgody E2E, historia lokalna. Rzeczywiste
  połączenie P2P między dwoma urządzeniami czeka na test właściciela —
  patrz TEST_CHECKLIST.md G9.
- **G11 — Harmonogram (ScheduleBlock + RRULE) i wyliczany DayMode** ✅ KOD
  GOTOWY (2026-10-21) — patrz Architecture Manifest §7f, RESEARCH_NOTES.md
  §6. DoD:
  - [x] rrule.js (RFC 5545) zintegrowane — klasyczny `<script>` UMD z CDN,
        analogicznie do Trystero w G9
  - [x] Nowy magazyn `scheduleBlocks` + model `ScheduleBlock` (typ, czas,
        czas trwania, powtarzalność, tryb-kontekst)
  - [x] Nowy typ bloku "Posiłek", reuse istniejącego mechanizmu aktywności
  - [x] UI "Plan": formularz dodawania bloku (typ/etykieta/godzina/czas
        trwania/powtarzalność/dni tygodnia/do kiedy/tryb-kontekst) + lista
        z włącz/wyłącz/usuń
  - [x] DayMode WYLICZANY z obecności bloku `kind:'work'` danego dnia;
        `day.mode` to już tylko jawny wyjątek (choroba/urlop/święto/ręczna
        praca), ustawiany w nagłówku widoku "Dziś"
  - [x] UI "Dziś": sekcja "Bilans dziś" (hero) zamiast dużego selektora
        trybu + dużych przycisków; "Zaplanowane na dziś" (materializowane
        wystąpienia); Start/Stop i dodawanie aktywności/posiłku przeniesione
        do zwijanej sekcji "Szybkie akcje" (nie usunięte — wciąż napędzają
        reguły G2)
  - [x] Regularność posiłków: licznik + flaga długiej przerwy/późnego
        posiłku w "Bilansie dziś" (bez liczenia kalorii — to G7)
  - [x] DecisionEngine/reminders.js zachowują kontrakt — `reminders.js`
        nakłada wyliczony tryb na kopię dnia przed `evaluate()`
  - [x] Odporność na brak CDN (rrule.js) — degradacja, nie crash
  - [x] Test manualny — 14/14 sprawdzeń Playwright, patrz TEST_CHECKLIST.md G11
  - [ ] Edycja bloków, per-blokowe "odnotuj wykonanie" — świadomie poza
        zakresem V1 (patrz Architecture Manifest §7f, "Świadomie NIE w
        zakresie")
- **G12 — UX: czas od/do, pełny portfel kategorii, hamburger, timeline
  wyśrodkowana na "teraz"** ✅ KOD GOTOWY (2026-10-21) — odpowiedź na
  feedback właściciela po G11, patrz Architecture Manifest §7g,
  RESEARCH_NOTES.md §7. DoD:
  - [x] Formularz "Plan": pola godzina start/koniec (`<input type="time">`,
        natywny graficzny picker) zamiast ręcznego wpisywania czasu trwania
        w minutach; czas trwania liczony automatycznie, z obsługą przejścia
        przez północ (np. Sen 23:00→07:00), z podglądem live ("Xh Ymin")
  - [x] Portfel aktywności rozszerzony o Spotkanie/Relacje, Kultura/Rozrywka,
        Nauka/Rozwój (realizacja 6-modułowego portfela z RESEARCH_NOTES §3,
        wcześniej tylko sport) + pole własnej, dowolnej nazwy aktywności
        (`customLabel`, priorytet nad nazwą kategorii przy wyświetlaniu)
  - [x] Menu dostępne z dwóch miejsc: istniejący dolny bar ORAZ nowa ikona
        hamburgera w nagłówku → szuflada z tymi samymi 6 zakładkami (6
        zakładek przekracza rekomendowane 3-5 dla samego bottom bara —
        RESEARCH_NOTES §7.3); jedna współdzielona funkcja przełączania widoku
  - [x] Pasek czasu przeprojektowany: punkt "teraz" zawsze na środku, okno
        czasowe (6h) przesuwa się wraz z upływem czasu; większe znaczniki co
        godzinę (z etykietą), mniejsze co 15 min — wzorem prawdziwej miarki
  - [x] Stare kropeczki (sen/praca) zastąpione panelem "Teraz / Dalej"
        (wzorem nawigacji samochodowej) z przełącznikiem podglądu 1 lub 2
        kolejnych punktów (zapamiętywane w `localStorage`)
  - [x] Faza teorii przed adaptacją: przegląd standardów czasu (Google/Apple
        Calendar, SAP Fiori), wzorców nawigacji (UX Planet bottom-bar),
        trendów timeline (Oura "Today") — RESEARCH_NOTES.md §7
  - [x] Test manualny — 19/19 sprawdzeń Playwright, patrz TEST_CHECKLIST.md G12
  - [ ] Edycja istniejących bloków z nowym formularzem od/do (dziedziczy
        ograniczenie z G11 — bloki tylko dodaj/usuń/włącz-wyłącz, bez edycji)
- **G4 — Widok tygodniowy i trendy balansu + przełącznik wyglądu** ✅ KOD
  GOTOWY (2026-10-21) — patrz Architecture Manifest §7h, RESEARCH_NOTES.md
  §3. DoD:
  - [x] Rozdzielenie "aktywności fizycznej" od Relacji/Kultury/Nauki w
        `activity.js` (`physicalActivityMinutes()`, `categoryMinutes()`,
        `hasCategoryEntry()`) — naprawia pomieszanie kategorii, które
        powstało po dodaniu portfela life-balance w G12
  - [x] `dashboard.js`: `WEEKLY_TARGETS` (praca alarm >55h/tydz., aktywność
        150-300 min/tydz., relacje ~420 min/tydz., kultura ≥1 dzień/tydz.,
        nauka bez twardego celu) + `weekSummary()` liczy wszystkie 6 modułów
  - [x] UI "Tydzień": nowa lista "Bilans 6 modułów" (ikona/nazwa/wartość/cel,
        kolor ostrzegawczy przy przekroczeniu) + ostrzeżenia tekstowe
        (`#week-risk-notes`) dla pracy/relacji/kultury (sen miał już swoje)
  - [x] Kafelek "Aktywność" na widoku Tydzień przemianowany na "aktywność
        fizyczna" i liczy TYLKO sport, nie całość nie-posiłkowych wpisów
  - [x] Przełącznik wyglądu jasny/ciemny/automatyczny (dodatek właściciela,
        nie w oryginalnym zakresie G4) — `data-theme` na `<html>`,
        `localStorage`, selektor w szufladzie menu, inline-script w `<head>`
        zapobiegający mignięciu złego motywu przy ładowaniu
  - [x] Test manualny — 21/21 sprawdzeń Playwright (w tym regresja hamburger/
        bottom-nav/sen/now-next), patrz TEST_CHECKLIST.md G4
  - [x] ~~WHO-5~~ — świadomie poza zakresem G4, zrealizowane osobno jako
        **G4b** (patrz niżej)
  - [ ] Realne wyzwolenie ostrzeżeń "praca >55h"/"relacje <7h" na danych z
        wielu dni — niemożliwe do zweryfikowania w tym środowisku bez
        historii wielodniowej, patrz TEST_CHECKLIST.md G4
- **G13 — Design pass: timeline, Teraz/Dalej, Plan UX** ✅ KOD GOTOWY
  (2026-10-21) — druga runda feedbacku właściciela po realnym użyciu G12,
  patrz Architecture Manifest §7i, RESEARCH_NOTES.md §8. DoD (4 decyzje
  potwierdzone przez AskUserQuestion, wszystkie "Rekomendowane"):
  - [x] Oś czasu rysuje też zaplanowane (jeszcze niewykonane) bloki z
        `scheduleBlocks` — stylem "tentative" (przerywana obwódka, niższa
        opacity), POD realnymi wpisami (pełny kolor); przerwy między
        blokami podświetlone, nie są "czarną dziurą"
  - [x] Panel "Teraz/Dalej" przebudowany na kartę w stylu nawigacji
        (Waze/Google Maps) — duża ikona+etykieta dla "teraz", mniejsze/
        przygaszone wiersze z ikoną i odliczaniem "za X min" dla "dalej"
  - [x] Przycisk "Duplikuj" na każdym bloku w "Plan" — kopiuje dane do
        formularza (bez zapisu), zmieniasz np. godziny i zapisujesz jako
        nowy, niezależny blok
  - [x] Wybór dni tygodnia: checkboxy → rząd zaokrąglonych "pigułek"
        (P W Ś C P S N), ten sam model danych (`byweekday`)
  - [x] Filtr trybu (`dayModeFilter`) czytelniejszy: jaśniejsza etykieta
        ("Pokazuj ten blok:") + podpis wyjaśniający warunkowość, całość
        zwinięta w `<details>` "Opcje zaawansowane" (domyślnie schowane)
  - [x] Bugfix (bez pytania o decyzję — oczywista poprawka): lista bloków w
        "Plan" sortowana po godzinie startu (wcześniej kolejność dodawania)
  - [x] Test manualny — 16/16 sprawdzeń Playwright (w tym regresja sen/
        hamburger), patrz TEST_CHECKLIST.md G13
- **G14 — Edycja w miejscu, standard podpowiedzi, kolory kategorii** ✅ KOD
  GOTOWY (2026-10-21) — trzecia runda feedbacku właściciela po realnym
  użyciu G13, patrz Architecture Manifest §7j, RESEARCH_NOTES.md §9. DoD
  (3 decyzje potwierdzone przez AskUserQuestion, wszystkie "Rekomendowane"):
  - [x] Prawdziwa edycja bloku "w miejscu" — nowa funkcja
        `updateScheduleBlock(id, input)` w `schedule.js` (nadpisuje ten sam
        `id` przez `DataStore.saveScheduleBlock`/IndexedDB `put`, nie tworzy
        nowego bloku); przycisk "Edytuj" OBOK istniejącego "Duplikuj" na
        każdym bloku w "Plan" — świadomie ODWRACA decyzję z G11/G12 o
        pominięciu edycji (patrz Architecture Manifest §7f/§7g)
  - [x] Jasne rozróżnienie stanu edycji/duplikowania: baner tekstowy
        ("Edytujesz..."/"Duplikujesz...") + przyciemnione tło formularza
        (`.sched-form-editing`) + zmiana nazwy przycisku Zapisz
        ("Zapisz zmiany"/"Zapisz duplikat") + widoczny przycisk "Anuluj"
        przywracający pusty formularz — wzorem GitHub Primer scenario
        patterns (explicit named Save/Cancel, jeden edytor na raz)
  - [x] Podpisy wyjaśniające (`.field-caption`) uogólnione z jednego miejsca
        (filtr trybu z G13) na cały formularz Planu — dodane pod rządem
        pigułek dni tygodnia i pod selektorem częstotliwości
  - [x] Paleta kolorów per kategoria aktywności — `ACTIVITY_TYPE_COLORS` +
        `colorForActivityType()` w `activity.js` (jeden punkt prawdy),
        konsumowana przez `timeline.js` (segmenty na osi czasu) i trzy
        miejsca w `app.js` (dzisiejszy plan, lista aktywności, lista bloków
        planu) — wzorem wytycznych Google Calendar (koduj jeden wymiar)
  - [x] Test manualny — 19/19 sprawdzeń Playwright (w tym regresja
        duplikowania i snu), patrz TEST_CHECKLIST.md G14
  - [ ] Wymuszenie "tylko jeden edytor na raz" (np. ostrzeżenie o
        niezapisanych zmianach przy przełączeniu na inny blok) — świadomie
        poza zakresem tego epizodu, patrz TEST_CHECKLIST.md G14
- **Czwarta runda feedbacku — ikony ⓘ zamiast zawsze widocznych podpisów**
  ✅ DONE (2026-10-21) — patrz Architecture Manifest §7k. DoD:
  - [x] 2 z 3 miejsc z `.field-caption` zamienione na `.info-dot` (ⓘ) +
        dynamiczny `.info-popover` otwierany na klik
  - [x] Trzecie miejsce (wewnątrz już-zwiniętych "Opcji zaawansowanych")
        bez zmian — świadomie, bo i tak nie jest zawsze widoczne
  - [x] Test manualny — 12/12 nowych sprawdzeń Playwright, patrz
        TEST_CHECKLIST.md "Czwarta runda feedbacku"
- **G4b — WHO-5 Well-Being Index** ✅ KOD GOTOWY (2026-10-21) — poprzedzony
  holistycznym przeglądem architektury na żądanie właściciela (potwierdzona
  kolejność G4b→G10→G3→G7→G5/G8), patrz Architecture Manifest §7l,
  RESEARCH_NOTES.md §3.1. DoD:
  - [x] Nowy magazyn IndexedDB `wellbeingCheckins` (DataStore,
        DB_VERSION 3→4), jeden wpis na tydzień ISO
  - [x] `src/wellbeing.js`: oficjalna polska treść 5 pytań WHO-5 + skala
        6-punktowa, `computeWho5()` z poprawionym progiem (suma surowa
        <13 LUB pojedyncze pytanie ≤1 = alert, nie przybliżone "<50%")
  - [x] UI "Tydzień": formularz WHO-5 (wymuszone 5 odpowiedzi) →
        po zapisie wynik % + surowa suma + baner ostrzegawczy (tylko przy
        alert) + historia do 8 tygodni + "Popraw odpowiedzi" (nadpisuje,
        nie duplikuje)
  - [x] Test manualny — 12/12 sprawdzeń Playwright (formularz, walidacja,
        próg alertu, edycja bez duplikatu, regresja snu), patrz
        TEST_CHECKLIST.md G4b
  - [ ] Automatyczne powiadomienie o wypełnieniu WHO-5 — świadomie poza
        zakresem (nakłada się na G10/DecisionEngine), patrz Architecture
        Manifest §7l
  - [ ] Przygotowawcza poprawka PRZED G5 (migracja `sleep.js`/`work.js` z
        `localStorage` do `DataStore`) — zarejestrowana jako ryzyko, NIE
        zrobiona w tym epizodzie (nie blokuje G4b), patrz "Zarejestrowane
        ryzyka" niżej
- **G3 — ModuleRegistry** ✅ DONE (2026-10-22, przesunięty przed G9/G10 —
  patrz "ZMIANA KOLEJNOŚCI" wyżej, poprzedzony fazą teorii w
  RESEARCH_NOTES.md §11, zakres potwierdzony przez właściciela:
  wszystkie 4 moduły naraz) — patrz Architecture Manifest §7o. DoD:
  - [x] `src/moduleRegistry.js` (rejestr + `weeklySummaryAll()`) +
        `src/modules/{sleep,work,activity,tasks}.js` (manifest: key,
        label, icon, dataShape, monetization, opcjonalnie weeklySummary)
  - [x] `src/modules/index.js` — jawna rejestracja 4 modułów wbudowanych
  - [x] `dashboard.js#weekSummary()` deleguje WYŁĄCZNIE do
        `weeklySummaryAll()` — jeden punkt prawdy, zero duplikacji logiki
  - [x] `WEEKLY_TARGETS` wydzielony do `src/weeklyTargets.js` (uniknięcie
        cyklu importów), re-eksportowany z dashboard.js dla zgodności
  - [x] Kontrakt otwarty na moduły zewnętrzne (`monetization`) — zgodnie z
        decyzją właściciela o niezamykaniu architektury (§7m)
  - [x] Test manualny — 9/9 nowych sprawdzeń Playwright (rejestracja,
        duplikat klucza rzuca błąd, kształt `weekSummary()` niezmieniony,
        end-to-end render "Tydzień") + pełna regresja G16 (20/20), G4b
        (12/12), G14 (17/19, nieaktualne asercje sprzed tej zmiany) —
        patrz TEST_CHECKLIST.md G3
  - [ ] Unifikacja UI/render per moduł — świadomie POZA zakresem (każdy
        moduł nadal renderuje się bezpośrednio w app.js), odłożone do G7
        jako pierwszy prawdziwy test, czy wspólny render ma sens, patrz
        Architecture Manifest §7o

- **Hybryda Zadania ↔ Plan** ✅ DONE (2026-10-22, zgłoszone przez
  właściciela: "zadanie nie powinno być w planie?"; opcja wybrana przez
  właściciela z 3 przedstawionych: Hybryda) — patrz Architecture
  Manifest §7p. DoD:
  - [x] `src/tasks.js#addTask()` — parametr `time` (opcjonalny, `'HH:MM'`)
  - [x] `src/modules/tasks.js` — `dataShape` zaktualizowany
  - [x] ⓘ przy nagłówku "Zadania dziś" wyjaśniający różnicę Zadania↔Plan
  - [x] `#task-time` — pole opcjonalnej godziny w formularzu dodawania
  - [x] `renderTasks()` — pokazuje godzinę przy zadaniu, jeśli ustawiona
  - [x] `renderToday()` → `renderDayTimeline()` — zadania z godziną
        renderowane jako PUNKT (nie zakres) na osi czasu, wizualnie
        odróżnione od bloków Planu/aktywności
  - [x] Test manualny — 12/12 nowych sprawdzeń Playwright
        (`smoke_tasks_hybrid.py`) + pełna regresja G3 (9/9), G16 (20/20),
        G4b (12/12), G14 (17/19, te same 2 nieaktualne asercje sprzed tej
        zmiany) — patrz TEST_CHECKLIST.md "Hybryda Zadania ↔ Plan"
  - [ ] Integracja z `rrule`/powtarzalnością zadań — świadomie POZA
        zakresem wybranej opcji (Hybryda ≠ pełna Opcja 2), patrz §7p.
        **Rozwinięte niżej** (nie przez rrule.js, osobny prostszy silnik) —
        patrz "Zadania — pełny model".
  - [ ] Czas trwania zadania (tylko punkt, nie zakres) — świadomie POZA
        zakresem, patrz §7p. Nadal poza zakresem po pełnym modelu.

- **Zadania — pełny model** ✅ DONE (2026-10-22, właściciel ocenił Hybrydę
  jako niewystarczającą: "mogę dać zadanie jedynie w danym dniu, to
  słabe"; poprzedzone fazą teorii — RESEARCH_NOTES.md §12 — i decyzją
  właściciela z 3 wariantów: Pełny model) — patrz Architecture Manifest
  §7q. DoD:
  - [x] Nowy, niezależny store `tasks` w IndexedDB (DB_VERSION 4→5),
        analogiczny statusem do `scheduleBlocks`
  - [x] Task: `date` (dowolny dzień lub `null` = Kiedykolwiek), `time`,
        `recurrence` (none/daily/weekly + byweekday — WŁASNY, prostszy
        silnik niż rrule.js Planu, zgodnie z wnioskiem z badania §12),
        `done`/`doneDates` (ukończenie per-wystąpienie dla cyklicznych)
  - [x] Migracja jednorazowa `day.tasks` → nowy store, w TEJ SAMEJ
        transakcji versionchange co utworzenie store'u (atomowa)
  - [x] `index.html` — pole daty (`#task-date`) + wybór powtarzalności
        (`#task-freq` + pigułki dni tygodnia, ten sam wzorzec co Plan)
  - [x] `app.js`/`dashboard.js` — `renderToday()`, punkty na osi czasu,
        `daySummaryStats()` przełączone z `day.tasks` na nowy store
  - [x] Walidacja: zadanie cykliczne wymaga daty startu
  - [x] Test manualny — 19/19 nowych sprawdzeń Playwright
        (`smoke_tasks_full_model.py`: Kiedykolwiek, zadanie na jutro NIE
        pojawia się dziś, zadanie cykliczne pojawia się z etykietą,
        walidacja, trwałość odhaczenia) + 8/8 osobny test migracji
        (`smoke_tasks_migration.py`: symulacja realnej starej bazy v4) +
        pełna regresja G3 (9/9), G16 (20/20), G4b (12/12), G14 (17/19,
        nieaktualne asercje sprzed tej zmiany), `smoke_tasks_hybrid.py`
        (12/12) — patrz TEST_CHECKLIST.md "Zadania — pełny model"
  - [ ] Widok "Nadchodzące" (podgląd/edycja zadań z przyszłą datą z
        wyprzedzeniem) — świadomie POZA zakresem, patrz §7q
  - [ ] `priority` jako realny mechanizm (pole istnieje, nieużywane) —
        świadomie POZA zakresem

## KOLEJNE GOALE (nieaktywne, następne w kolejce po G3 — patrz "KOLEJNOŚĆ REALIZACJI" wyżej)

Cele V1 (sen 49-63h/tydz., aktywność 2,5-5h/tydz., relacje ~7h/tydz., praca
alarm >55h/tydz., zabawa — ostrzeżenie przy 0 dni/tydz., rozwój/nauka — bez
sztywnego targetu; jeden profil dorosły 26-64 na start) oraz WHO-5 — już
zrealizowane (G4, G4b), patrz "ZREALIZOWANE GOALE" wyżej i
`docs/RESEARCH_NOTES.md` §1 i §3.

- **G10 — Dostarczanie w tle (Web Push "impulsy") + integracja z gazetkami
  sklepów (przeniesione z G7, 2026-10-22, patrz RESEARCH_NOTES §14.3.1)**
  — dopiero PO G9. Mechanizm Web Push: push budzi service worker nawet
  przy zamkniętej appce (impuls 1 = dostarczenie), odbiorca explicite
  odsyła potwierdzenie (impuls 2 = "ptaszek"). Wymaga minimalnego
  własnego serwera (klucze VAPID + subskrypcje, biblioteka `web-push`) na
  darmowym tierze Cloudflare Workers — serwer widzi tylko zaszyfrowane
  bajty. To pierwsza świadoma zmiana invariantu "zero infrastruktury/
  chmury" z Architecture Manifest §8 — wymaga aktualizacji tego
  invariantu przy starcie G10, nie wcześniej. **Gazetki sklepów dołączone
  do tego samego kroku**, bo wymagają dokładnie tego samego typu
  infrastruktury (serwer-pośrednik ominie CORS, pozwoli appce czysto
  klienckiej odczytać e-gazetki sieci) — jedna świadoma zmiana §8, nie
  dwie osobne decyzje w różnym czasie. Patrz `docs/RESEARCH_NOTES.md`
  §5, §14.3.1.
- **G7 — Moduł Diety i Zakupów** ← AKTUALNY GOAL (W TOKU, 2026-10-22):
  kalorie (statyczna lokalna baza), przepisy, planer posiłków dopasowany
  do profilu smakowego i celu, profil z wyborem preferowanych sklepów,
  wirtualna lodówka/spiżarnia, plan zakupów na kilka dni — BEZ integracji
  gazetek (przeniesiona do G10, patrz wyżej) — duży moduł, G3 jako
  fundament już gotowy, patrz Architecture Manifest §7o; pierwszy
  prawdziwy test, czy render per moduł ma sens. Patrz RESEARCH_NOTES §14,
  "AKTYWNY GOAL" wyżej.
- **G5 — Konto i synchronizacja w chmurze** (migracja DataStore na backend,
  logowanie, multi-device sync, wymagane pod multi-profile z G8)
- **G6 — Badanie integracji z zegarkami** (faza teorii: HealthKit / Health
  Connect / Garmin / Fitbit — wybór 1 platformy do pilotażu; tu też kroki)
- **G8 — Profile i udostępnienie innym** (multi-tenant, profile: dziecko
  — plan szkoły/lekcji/zajęć dodatkowych, dorosły — praca/dieta/aktywność;
  onboarding, ewentualna otwarta dystrybucja)
- **G15 — Bezpieczeństwo danych: trwały storage + eksport/import** (zgłoszone
  przez właściciela 2026-10-21: obawa o utratę ustawień/historii czatu przy
  kolejnych aktualizacjach appki). Dwie tanie, natywne poprawki (zero nowych
  zależności):
  1. `navigator.storage.persist()` — prośba do przeglądarki o oznaczenie
     danych appki jako "trwałe" (nie do automatycznego czyszczenia pod
     presją miejsca na dysku).
  2. Eksport/Import — przycisk "Pobierz kopię zapasową" (jeden plik JSON ze
     wszystkimi danymi z `DataStore`) + "Przywróć z pliku". Dodatkowa
     korzyść: ręczny sposób przeniesienia danych PC→telefon, zanim powstanie
     G5 (sync w chmurze).
  Bez przypisanej twardej kolejności — sensowne zrobić w dowolnym momencie,
  najlepiej PRZED G5 (żeby backup/restore nie kolidował z przyszłym
  mechanizmem sync) i przed szerszym testowaniem na wielu urządzeniach.
  Właściciel świadomie zdecydował NIE robić tego natychmiast (2026-10-21) —
  wraca do kolejki G10.

## Log postępu (micro-epizody)

| Data | Micro-epizod | Status | Notatka |
|------|---------------|--------|---------|
| 2026-10-20 | Utworzenie struktury projektu + dokumentów źródłowych | ✅ DONE | ROADMAP, AGENTS, Execution Policy, Architecture Manifest |
| 2026-10-20 | DataStore (IndexedDB) + moduły domenowe (sleep/work/activity/tasks/reminders/dashboard) | ✅ DONE | Zgodnie z kontraktem z Architecture Manifest §5 |
| 2026-10-20 | UI: timeline dnia (SVG), ekrany Dziś/Zadania/Przypomnienia/Tydzień, PWA (manifest + service worker + ikony) | ✅ DONE | Design: paleta świt/zmierzch, Fraunces+Inter |
| 2026-10-20 | Smoke-test (Playwright, headless Chromium w kontenerze) | ✅ DONE | Wszystkie kryteria DoD przeszły — patrz TEST_CHECKLIST.md |
| 2026-10-20 | DecisionEngine (reguły, LLM-ready kontrakt) + DayMode + severity w Reminder | ✅ DONE | Zgodnie z Architecture Manifest §7a-c |
| 2026-10-20 | UI: selektor trybu dnia, reguła "Pora snu", baner eskalacji, alarm (beep+wibracja) | ✅ DONE | |
| 2026-10-20 | Smoke-test G2 (Playwright) + naprawa 1 błędu CSS ([hidden] specificity), 2 usprawnienia UX/stabilności (sticky baner, token sekwencjonujący) | ✅ DONE | Patrz TEST_CHECKLIST.md "Błędy znalezione i naprawione" |
| 2026-10-20 | Faza teorii: cele tygodniowe (sen/aktywność/praca/społeczne) wg nauki + ograniczenia przycisków akcji na powiadomieniach (iOS vs Android) | ✅ DONE | Patrz docs/RESEARCH_NOTES.md |
| 2026-10-20 | Reguła "Pobudka" (symetryczna do Pory snu) z akcjami Wstałem/Drzemka — Android: przyciski na powiadomieniu, iOS: fallback przez otwarcie appki | ✅ DONE | decisionEngine (suppressIf sleepEnded, snoozeUntil), reminders.js, service-worker.js notificationclick, smoke-test przeszedł |
| 2026-10-20 | Faza teorii: modele psychologiczne (PERMA+, Wheel of Life, SDT, Maslach, WHO-5) jako podstawa kategorii modułów i wskaźników przeciążenia | ✅ DONE | Patrz docs/RESEARCH_NOTES.md §3. Zatwierdzone: 6 modułów + WHO-5. Kolejność: najpierw G4, WHO-5 potem (G4b) |
| 2026-10-20 | Faza teorii: czat P2P dla testerów — Trystero vs Matrix, wybór Trystero | ✅ DONE | Patrz docs/RESEARCH_NOTES.md §4. Nowy GOAL: G9. Nie rozpoczęty — czeka na decyzję o kolejności |
| 2026-10-20 | Faza teorii: dostarczanie w tle (Web Push "impulsy") — mechanizm, ograniczenia iOS, biblioteka web-push, ocena ntfy.sh | ✅ DONE | Patrz docs/RESEARCH_NOTES.md §5. Nowy GOAL: G10, po G9. Decyzja: najpierw G9 (czat live), G10 później |
| 2026-10-20 | Reorganizacja ROADMAP wg optymalizacji kolejności (G9→G4→G4b→G10→G3→G7) | ✅ DONE | Usunięto duplikat G9 z backlogu, G3 przesunięty tuż przed G7 |
| 2026-10-20 | Faza adaptacji: próba pobrania/zvendorowania Trystero (npm, CDN) w środowisku agenta — zablokowane siecią sandboxa | ✅ DONE (2 próby, zgodnie z limitem Smart Failure Handling) | Zamiast vendorowania: leniwy `import()` z przypiętego CDN jsdelivr — patrz Architecture Manifest §7e-1 |
| 2026-10-20 | G9: DataStore v2 (settings, chatThreads, chatMessages) + chat.js (Trystero, zaproszenia, konsens) + UI czatu + ekran zgody E2E | ✅ DONE | Smoke-test Playwright: 12/12 sprawdzeń przeszło — patrz TEST_CHECKLIST.md G9. Rzeczywiste połączenie P2P do weryfikacji przez właściciela na 2 urządzeniach |
| 2026-10-21 | Faza teorii: harmonogram jako źródło DayMode — RFC 5545/rrule.js, Google/Apple/Outlook, regularność posiłków (circadian rhythm) | ✅ DONE | Patrz RESEARCH_NOTES.md §6. Zmiana strategii względem G1/G2 — przedstawiona i zatwierdzona przez właściciela (AGENTS.md §5 STOP respektowany) |
| 2026-10-21 | G11: DataStore v3 (scheduleBlocks) + schedule.js (rrule.js, ScheduleBlock, effectiveDayMode) + UI "Plan" + redesign "Dziś" (Bilans dziś hero, Zaplanowane na dziś, Szybkie akcje zwinięte) + regularność posiłków | ✅ DONE | Smoke-test Playwright: 14/14 sprawdzeń przeszło (w tym degradacja bez rrule CDN i regresja G1/G2) — patrz TEST_CHECKLIST.md G11 |
| 2026-10-21 | Faza teorii: UX feedback właściciela po G11 — standardy czasu (Google/Apple Calendar, SAP Fiori), liczba zakładek bottom-bar (UX Planet), wzorce timeline (Oura "Today", GPS/video-playhead ruler), ankiety fitness (Samsung Health) | ✅ DONE | Patrz RESEARCH_NOTES.md §7. Nowy GOAL: G12, przed G4. 4 decyzje zatwierdzone przez właściciela (AskUserQuestion, wszystkie opcje "Recommended") |
| 2026-10-21 | G12: formularz Plan od/do (zamiast minut) z obsługą przejścia przez północ i podglądem live; portfel aktywności +3 kategorie (Relacje/Kultura/Nauka) + własna etykieta; menu hamburger (szuflada) równolegle do bottom-nav; timeline.js przepisane na wyśrodkowane "teraz" z większymi/mniejszymi znacznikami; panel "Teraz/Dalej" zamiast kropeczek | ✅ DONE | Smoke-test Playwright: 19/19 sprawdzeń przeszło (w tym regresja hamburger/bottom-nav, sen/praca, degradacja rrule bez CDN dla freq=weekly) — patrz TEST_CHECKLIST.md G12 |
| 2026-10-21 | G4: rozdzielenie aktywności fizycznej od Relacji/Kultury/Nauki (`activity.js`); `dashboard.js` WEEKLY_TARGETS + `weekSummary()` dla 6 modułów; UI "Tydzień" — lista "Bilans 6 modułów" + scentralizowane ostrzeżenia; dodatek właściciela: przełącznik wyglądu jasny/ciemny/automatyczny (data-theme, localStorage, inline-script bez mignięcia) | ✅ DONE | Smoke-test Playwright: 21/21 sprawdzeń przeszło (w tym regresja hamburger/bottom-nav/sen/now-next) — patrz TEST_CHECKLIST.md G4 |
| 2026-10-21 | Faza teorii: druga runda feedbacku po użyciu G12 — wzorce nawigacji samochodowej (Waze/Google Maps "teraz vs dalej"), wizualizacja przerw w Structured (iOS time-blocking), duplikowanie zdarzeń (Google/Outlook/Apple Calendar), pigułki dni tygodnia (Apple Fitness/Google Fit) | ✅ DONE | Patrz RESEARCH_NOTES.md §8. Nowy GOAL: G13, przed G4b. 4 decyzje zatwierdzone przez właściciela (AskUserQuestion, wszystkie opcje "Recommended", jedna "oba naraz") |
| 2026-10-21 | G13: timeline.js rysuje zaplanowane bloki jako "tentative" (przerywana obwódka) pod realnymi wpisami + podświetlone przerwy; panel "Teraz/Dalej" przebudowany na kartę nawigacyjną (duża ikona+etykieta / mniejsze przygaszone wiersze); przycisk "Duplikuj" w Planie; dni tygodnia jako pigułki; `dayModeFilter` w sekcji "Opcje zaawansowane" z jaśniejszą etykietą i podpisem; bugfix: sortowanie listy Planu po godzinie | ✅ DONE | Smoke-test Playwright: 16/16 sprawdzeń przeszło (w tym regresja sen/hamburger) — patrz TEST_CHECKLIST.md G13 |
| 2026-10-21 | Faza teorii: trzecia runda feedbacku po użyciu G13 — wzorce edycji GitHub Primer (named Save/Cancel, jeden edytor na raz), przewodnik kolorów Google Calendar (koduj jeden wymiar) | ✅ DONE | Patrz RESEARCH_NOTES.md §9. Nowy GOAL: G14, przed G4b. 3 decyzje zatwierdzone przez właściciela (AskUserQuestion, wszystkie opcje "Recommended") |
| 2026-10-21 | G14: `updateScheduleBlock()` w schedule.js (edycja w miejscu, nadpisuje ten sam id) + przycisk "Edytuj" obok "Duplikuj"; baner + przyciemnione tło + "Anuluj" rozróżniające stan edycji/duplikowania; `.field-caption` uogólniony na cały formularz Planu; `ACTIVITY_TYPE_COLORS`/`colorForActivityType()` w activity.js, konsumowane przez timeline.js i 3 miejsca w app.js | ✅ DONE | Smoke-test Playwright: 19/19 sprawdzeń przeszło (w tym regresja duplikowania i snu) — patrz TEST_CHECKLIST.md G14 |
| 2026-10-21 | Bugfix po G14: zgłoszenie właściciela "nie działa przechodzenie, widzę tylko stronę główną" — przyczyna: stary cache service workera (nie kod G14); `service-worker.js` install handler przepisany na `fetch(url,{cache:"reload"})` per-asset, CACHE_NAME→v9, żeby bump wersji zawsze dawał w 100% świeży zestaw plików | ✅ DONE | 19/19 regres G14 bez zmian po poprawce — patrz TEST_CHECKLIST.md "Błąd znaleziony i naprawiony po G14". Właściciel musi ręcznie wyczyścić starego SW na już otwartej karcie (instrukcja przekazana w czacie) |
| 2026-10-21 | Czwarta runda feedbacku: "opisy tłumaczące powinny być ukryte, rozwijać się dla zainteresowanych, później to przeszkadza" — odwraca standard "zawsze widoczny .field-caption" z G14 dla 2 z 3 miejsc; zamiana na ikonki `.info-dot` (ⓘ) + dynamiczny `.info-popover` na żądanie, CACHE_NAME→v10 | ✅ DONE | 12/12 nowych sprawdzeń Playwright, 17/19 starych G14 (2 nieaktualne asercje, nie regresja) — patrz Architecture Manifest §7k, TEST_CHECKLIST.md "Czwarta runda feedbacku" |
| 2026-10-21 | Holistyczny przegląd gotowości architektury na V2/serwer (na żądanie właściciela) — zweryfikowano w kodzie, nie tylko w dokumentacji: `DataStore` w pełni promise-based (gotowe pod G5), jeden realny gap znaleziony (sleep.js/work.js omijają DataStore przez localStorage) — zarejestrowany jako ryzyko do naprawy PRZED G5. Potwierdzona kolejność G4b→G10→G3→G7→G5/G8 (AskUserQuestion, opcja "Zostaw jak jest") | ✅ DONE | Patrz Architecture Manifest §7l "Przegląd gotowości na V2/serwer" |
| 2026-10-21 | G4b: nowy magazyn `wellbeingCheckins` (DataStore v4) + `src/wellbeing.js` (oficjalna polska treść WHO-5, poprawiony próg alertu z fazy teorii: suma surowa <13 lub pojedyncze pytanie ≤1, nie przybliżone "<50%") + UI "Tydzień" (formularz/wynik/historia/baner ostrzegawczy), CACHE_NAME→v11 | ✅ DONE | Smoke-test Playwright: 12/12 sprawdzeń przeszło (w tym regresja snu) — patrz TEST_CHECKLIST.md G4b, RESEARCH_NOTES.md §3.1 |
| 2026-10-21 | Właściciel zgłosił obawę o utratę danych (ustawienia, historia czatu) przy kolejnych aktualizacjach appki — wyjaśniono, że zwykłe update'y (bump CACHE_NAME) i migracje schematu (DB_VERSION) już NIE dotykają IndexedDB (sprawdzone w kodzie, nie tylko zadeklarowane); zidentyfikowano realne ryzyka (czyszczenie storage przez system, "Clear site data", brak synchronizacji) i zaproponowano 2 tanie poprawki | ✅ DONE | Nowy GOAL w backlogu: G15 (persist() + eksport/import). Właściciel zdecydował zaplanować, nie robić teraz — wraca kolejka do G10 |
| 2026-10-21 | Właściciel zgłosił pomysł architektoniczny: moduły zewnętrznych twórców (dieta/trening) + wydarzenia społecznościowe z prowizją od biletów; pytanie "tablica społecznościowa vs kreator funkcji" — przeanalizowano oba kierunki, zarekomendowano: (a) moduły twórców jako domknięcie już zapisanego ModuleRegistry (§7d), (b) wydarzenia NIE jako feed w stylu FB, tylko jako "wydarzenie = typ modułu", inspiracja WeChat/Naver Band/Spond, (c) prowizje/płatności = osobna domena, świadomie NIE projektować teraz | ✅ DONE | Zapisany jako kierunek na przyszłość, nie GOAL — patrz Architecture Manifest §7m, ROADMAP "Zarejestrowane ryzyka". Właściciel potwierdził: tylko nie zamykać architektury, nie implementować |
| 2026-10-21 | Piąta runda feedbacku UX: siatka dni tygodnia niewyrównana (bugfix, 2 kolejne przyczyny), czas trwania aktywności w gołych minutach → godz+min, kolor bloku w Planie (paleta swatchy), "Teraz/Dalej" → poziome karty dla "Dalej", "Zaplanowane na dziś" domyślnie zatwierdzone + odrzucenie jako wyjątek (nie potwierdzenie), pierścienie bilansu tygodniowego (animowane SVG) + porównanie tydzień/miesiąc, dźwięki alarmu (6 syntetyzowanych wzorców Web Audio). 4 decyzje zatwierdzone przez właściciela (AskUserQuestion, wszystkie opcje "Recommended"). CACHE_NAME→v12 | ✅ DONE | Smoke-test Playwright: 20/20 nowych sprawdzeń + regresja G4b (12/12) i G14 (17/19, 2 nieaktualne asercje sprzed tej rundy, nie regresja) — patrz TEST_CHECKLIST.md, Architecture Manifest §7n. "Koryguj" (edycja pojedynczego wystąpienia) świadomie odłożone, zarejestrowane niżej |
| 2026-10-21 | Właściciel doprecyzował realny plan testowania (P52 → własny telefon → kilka telefonów → dopiero wtedy ewentualny serwer) — G9/G10 odłożone do etapu "kilka telefonów", kolejność zmieniona na G3→G7 | ✅ DONE | Patrz ROADMAP "ZMIANA KOLEJNOŚCI". Decyzja właściciela (AskUserQuestion: G3 zamiast G7 wprost lub G15) |
| 2026-10-22 | G3: ModuleRegistry — `src/moduleRegistry.js` + `src/modules/{sleep,work,activity,tasks}.js` (manifest: key/label/icon/dataShape/monetization/weeklySummary) + `src/modules/index.js`; `dashboard.js#weekSummary()` deleguje do `weeklySummaryAll()`; `WEEKLY_TARGETS` wydzielony do `src/weeklyTargets.js`. Zakres świadomie zawężony: kontrakt danych/agregacji tak, unifikacja UI/render NIE (odłożona do G7), `decisionRules` usunięty z fazy teorii (brak realnego konsumenta w DecisionEngine) | ✅ DONE | Poprzedzony fazą teorii (RESEARCH_NOTES.md §11), zakres potwierdzony przez właściciela (AskUserQuestion: wszystkie 4 moduły naraz). Smoke-test Playwright: 9/9 nowych sprawdzeń + regresja G16 (20/20), G4b (12/12), G14 (17/19, nieaktualne asercje sprzed tej zmiany) — patrz TEST_CHECKLIST.md G3, Architecture Manifest §7o. CACHE_NAME→v13 |
| 2026-10-22 | Hybryda Zadania↔Plan — właściciel zauważył, że "Zadania" jest odłączone od "Planu" (brak jako kategoria jak Praca, brak wyjaśnienia). Przedstawiono 3 opcje (zostaw+wyjaśnij / pełna integracja z ScheduleBlock / hybryda z opcjonalną godziną), właściciel wybrał Hybrydę. `src/tasks.js#addTask()` dostał parametr `time` ('HH:MM'), `index.html` ma ⓘ wyjaśniający + pole `#task-time`, `renderDayTimeline()` (timeline.js) dostał 4. parametr `taskPoints` i rysuje zadania z godziną jako PUNKT (romb+kreska), nie zakres — celowo odróżnione od bloków Planu | ✅ DONE | Patrz Architecture Manifest §7p. Smoke-test Playwright `smoke_tasks_hybrid.py`: 12/12 nowych sprawdzeń + regresja G3 (9/9), G16 (20/20), G4b (12/12), G14 (17/19, te same nieaktualne asercje sprzed tej zmiany) — patrz TEST_CHECKLIST.md "Hybryda Zadania ↔ Plan". CACHE_NAME→v14 |
| 2026-10-22 | Zadania — pełny model (po ocenie właściciela: Hybryda "bez sensu", realny problem to "mogę dać zadanie jedynie w danym dniu"). Faza teorii: porównanie Google Tasks+Calendar, Things 3, TickTick, Sunsama, Reclaim.ai (RESEARCH_NOTES §12). Właściciel wybrał "Pełny model" (AskUserQuestion, 3 warianty). Zadania dostały NIEZALEŻNY store `tasks` (IndexedDB DB_VERSION 4→5, analogiczny do `scheduleBlocks`): `date` (dowolny dzień lub null="Kiedykolwiek"), `recurrence` (none/daily/weekly + byweekday, własny prostszy silnik niż rrule.js Planu), `done`/`doneDates` (ukończenie per-wystąpienie). Migracja `day.tasks` → nowy store w tej samej transakcji versionchange (atomowa) | ✅ DONE | Patrz Architecture Manifest §7q, RESEARCH_NOTES.md §12. Smoke-testy Playwright: `smoke_tasks_full_model.py` 19/19 + `smoke_tasks_migration.py` 8/8 (symulacja realnej starej bazy v4) + pełna regresja G3 (9/9), G16 (20/20), G4b (12/12), G14 (17/19, nieaktualne asercje sprzed tej zmiany), `smoke_tasks_hybrid.py` (12/12) — patrz TEST_CHECKLIST.md "Zadania — pełny model". CACHE_NAME→v15 |
| 2026-10-22 | Czytelność i format czasu — holistyczna reforma (po zgłoszeniu właściciela: poprawki dotąd punktowe, chce systemowego podejścia dla CAŁEJ appki, oparte na badaniach, nie na zgadywaniu). Faza teorii: audyt + research światowy — Apple HIG, WCAG (kontrast i 1.4.12), CSS `tabular-nums`, precedens Toggl Track (RESEARCH_NOTES §13). Właściciel zatwierdził ("Tak, implementuj całościowo"). Zaimplementowane: nazwana skala typograficzna 6 ról (`--text-display/title/body/callout/caption/micro`, każda z własnym line-height) zastosowana na ~34 selektorach w `styles.css`; `--muted` naprawione 4.48:1→5.52:1 (AA); `font-variant-numeric: tabular-nums` globalnie; jeden format czasu per znaczenie we WSZYSTKICH widokach (`formatHoursMin()` dla trwania, `formatDecimalHours()` z polskim przecinkiem dla uśrednionych statystyk, usunięte ad hoc warianty w `app.js`) | ✅ DONE | Patrz Architecture Manifest §7r, RESEARCH_NOTES.md §13, TEST_CHECKLIST.md "Czytelność i format czasu — holistyczna reforma". `grep font-size` potwierdza zero osieroconych surowych px dla tekstu (tylko 4 świadomie pominięte ikony piktograficzne). Pełna regresja: G3, G16, G4b, G14, smoke_tasks_hybrid, smoke_tasks_full_model, smoke_tasks_migration — patrz TEST_CHECKLIST.md. CACHE_NAME→v16 |
| 2026-10-22 | "Teraz/Dalej" — stałe 3 kontenery zamiast przełącznika Pokaż więcej/mniej (zgłoszenie właściciela, zaraz po §7r). Poprzedni wzorzec ("duża" karta Teraz + mały przewijany rząd Dalej, upakowany do lewej) zastąpiony 3 równorzędnymi kontenerami w jednej, rozłożonej na całą szerokość siatce (`display:grid; 1fr×3`). Przełącznik i preferencja `localStorage` usunięte — zawsze Teraz + 2 kolejne. Kolejne sloty pokazują punkt w czasie (`o HH:MM`, zgodnie z konwencją z §7r), nie malejący licznik "za X min". Pusty slot (brak zaplanowanego bloku) dostał spójny, przygaszony wygląd: szare tło, przerywana ramka, miękka radialna "plama", ikona, etykieta "Brak planu" — zamiast zniknięcia elementu | ✅ DONE | Patrz Architecture Manifest §7s. Zaktualizowany `smoke_g16.py` (3 kontenery zamiast starych selektorów, 20/20) + `smoke_typography_time.py` (nowy selektor ikony `.nownext-slot-icon`, 19/19) + wizualna weryfikacja (pusty/wypełniony/mieszany stan) + pełna regresja bez zmian (G3, G4b, G14, smoke_tasks_*). CACHE_NAME→v17 |
| 2026-10-22 | G7 — Dieta i Zakupy: START + faza teorii (RESEARCH_NOTES.md §14). Zbadane: (1) baza kaloryczna — USDA FoodData Central (SR Legacy/Foundation Foods, domena publiczna, generyczne składniki) lepiej pasuje niż Open Food Facts (ogromna baza produktów pakowanych) do planera posiłków/przepisów — rekomendacja: statyczny, raz zbudowany JSON, zero zapytań sieciowych w runtime; (2) algorytm planowania posiłków — brak dojrzałej biblioteki open-source, rekomendacja: własny prosty silnik regułowy (scoring wg celu kalorycznego + tagi profilu smakowego), analogicznie do decyzji z §7q/§12 o własnym silniku cykliczności Zadań; (3) **integracja z gazetkami sklepów (Biedronka/Lidl) — ARCHITEKTONICZNY BLOCKER**: brak oficjalnego/darmowego/legalnego API, jedyne opcje to płatne, prawnie niepewne usługi scrapingowe stron trzecich — bezpośrednio koliduje z inwariantem §8 "zero sieci do zewnętrznych serwerów". Analogiczny precedens: G10 (Web Push) już odnotowany jako pierwsza świadoma zmiana tego inwariantu | 🔄 W TOKU | Patrz RESEARCH_NOTES.md §14. Rekomendacja przedstawiona właścicielowi przez AskUserQuestion przed dotknięciem kodu (AGENTS.md §5 — blocker architektoniczny wymaga decyzji właściciela) |
| 2026-10-22 | G7: pogłębienie fazy teorii na żądanie właściciela ("nie idź pierwszym logicznym rozwiązaniem technicznym") + decyzja o zakresie V1 (AskUserQuestion). Pogłębione ustalenia (RESEARCH_NOTES §14.3.1): Grupa Blix (największy polski agregator gazetek) sprawdzona bezpośrednio — model B2B retailer-agregator, brak publicznego API; sieci same publikują e-gazetki publicznie (trafna intuicja właściciela), ale realny problem to CORS — appka czysto kliencka nie odczyta treści z innej domeny bez własnego serwera-pośrednika, czyli dokładnie to samo co już zaplanowany G10. **Decyzja właściciela: integracja gazetek PRZENIESIONA do G10** (zrobić razem — jedna świadoma zmiana §8, nie dwie). **Decyzja właściciela: zakres V1 G7 rozszerzony** o profil z wyborem preferowanych sklepów (§14.4) i wirtualną lodówkę/spiżarnię napędzającą listę zakupów (§14.5, wzorem PantryAI) — oba w pełni offline | 🔄 W TOKU | Patrz RESEARCH_NOTES.md §14.3.1-14.5, ROADMAP "AKTYWNY GOAL" i backlog G10/G7 zaktualizowane. Następny krok: projekt modelu danych (faza adaptacji) |
| 2026-10-22 | G7: warstwa danych (faza adaptacji, część 1). `src/data/nutritionSeed.js` (45 generycznych składników, USDA-based, statyczny, zero sieci), `datastore.js` DB_VERSION 5→6 (3 nowe store'y: `recipes`, `pantryItems`, `mealPlanEntries`), `src/diet.js` (CRUD + `recipeCaloriesPerServing()` + `generateShoppingList()` — potrzeby planu minus spiżarnia + `markMealEaten()` — zdejmuje składniki ze spiżarni + własny prosty silnik `suggestRecipes()`), `src/modules/diet.js` zarejestrowany w ModuleRegistry (5. moduł). UI jeszcze NIE zrobione — kolejny micro-epizod | 🔄 W TOKU | Patrz Architecture Manifest §7t. Nowy `smoke_g7_data.py` (14/14) + pełna regresja (G3 9/9 po drobnej korekcie nieaktualnej asercji liczby modułów, G16 20/20, G4b 12/12, G14 17/19 znane, smoke_tasks_* bez zmian) |
| 2026-10-22 | G7: warstwa UI (faza adaptacji, część 2 — DOKOŃCZENIE GOALA). Nowy widok "Dieta" w `index.html` (profil z pigułkami tagów/sklepów, wirtualna lodówka, przepisy ze "szkicem" składników budowanym w pamięci przed zapisem, plan posiłków z checkboxem "zjedzone", lista zakupów), rendering/wiring w `app.js` (`renderDiet`/`renderPantryList`/`renderRecipeList`/`renderMealPlanList` + `buildTagPillRow`/`getPressedTags`/`setPressedTags` — nowy wzorzec pigułek o zmiennej szerokości, odrębny od `.weekday-pill`), nowe style `.tag-pill`/`.tag-pill-row`/top-level `.field-label` w `styles.css`. "Dieta" dodana symetrycznie do `.bottom-nav` i szuflady hamburgera (teraz 7 pozycji każda — zarejestrowane jako ryzyko, patrz "Zarejestrowane ryzyka" niżej). CACHE_NAME v17→v18. **G7 KOMPLETNY — cały potwierdzony zakres V1 zrobiony, gazetki świadomie przeniesione do G10** | ✅ DONE | Patrz Architecture Manifest §7u. Nowy `smoke_g7_ui.py` (19/19 — nawigacja, trwałość profilu, spiżarnia, budowa i zapis przepisu, plan posiłków, lista zakupów od UI do UI z tymi samymi liczbami co smoke_g7_data.py, oznaczenie zjedzone→spiżarnia spada do zera) + pełna regresja: G3 9/9, G16 20/20, G4b 12/12, G14 17/19 (2 znane nieaktualne asercje, niezwiązane z G7, zarejestrowane niżej), smoke_tasks_hybrid 12/12, smoke_tasks_full_model 19/19, smoke_tasks_migration 8/8, smoke_typography_time 19/19. **OWNER GATE — formalne ukończenie celu, brak kolejnego GOALa w kolejce (G10 odłożony, G5/G6/G8/G15 bez przypisanej kolejności) — potrzebna decyzja właściciela co dalej** |
| 2026-10-22 | G7: doszlifowanie po Owner Gate — właściciel sformułował nadrzędną zasadę "dieta ponad kosztem" i wskazał 4 kierunki do przeanalizowania (bez kodowania): tryb dnia → dobór dania, generator planu na okres, skaner kodów do spiżarni, optymalizacja zakupów 1 vs 2 sklepy. Faza teorii (RESEARCH_NOTES §15): BarcodeDetector nie działa na iOS/WebKit (zweryfikowane), potrzebny cross-platform dekoder + OFF jako lookup; optymalizacja zakupów zależy od tych samych danych cenowych co gazetki (G10). Właściciel zatwierdził AskUserQuestion: realizować TERAZ tryb dnia + generator planu (zero nowych zależności); skaner kodów ODŁOŻONY | ✅ DONE | Patrz RESEARCH_NOTES §15, decyzja właściciela zapisana w pytaniach AskUserQuestion |
| 2026-10-22 | G7: implementacja zatwierdzonego doszlifowania (§7v). `suggestRecipes()` +opcjonalny `busyDay` (effort-first sort), nowa `isBusyDay()` (proxy z istniejącego `effectiveDayMode`), `Recipe` +`prepMinutes`/`batchFriendly`, nowa `generateMealPlan()` (generator N dni z regułą wariacji, zapis przez istniejące `addMealPlanEntry`). UI: pola wysiłku w formularzu przepisu, przycisk "Wygeneruj plan". **Bugfix znaleziony przy weryfikacji:** stepowanie dat przez `toISOString()` cofało datę o 1 dzień w UTC+2 — naprawione w nowym kodzie (`addDaysToDateKey`) ORAZ w już wydanym generatorze listy zakupów z §7u (realny bug produkcyjny dla użytkownika w Polsce, nie tylko testu) | ✅ DONE | Nowy `smoke_g7_mealmode.py` (14/14) + pełna regresja bez zmian (G3 9/9, G16 20/20, G4b 12/12, G14 17/19 znane, smoke_tasks_*, typography_time, smoke_g7_data 14/14, smoke_g7_ui 19/19). Patrz Architecture Manifest §7v. **OWNER GATE pozostaje — nic nowego w kolejce, skaner kodów i optymalizacja zakupów świadomie odłożone** |
| 2026-10-22 | Uporządkowanie harmonogramu backlogu (na żądanie właściciela: "ułóż logicznie harmonogram prac"). Ustalona kolejność: **G15** (bezpieczeństwo danych, najtańsze + chroni przed realną stratą danych teraz) → drobna poprawka inwariantu #1 (`sleep.js`/`work.js` localStorage→DataStore, PRZED G5) → **G5** (konto/sync w chmurze, fundament pod G8) → przycięcie nawigacji do rdzenia (PRZED G8) → **G8** (profile) → **G10** (impulsy push + gazetki, odblokowuje się po G5, gdy właściciel realnie dotrze do "kilku telefonów") → **G6** (zegarki, tylko faza teorii, bez twardej kolejności, może wejść równolegle) | ✅ DONE | Patrz "KOLEJNOŚĆ REALIZACJI" pozycje 11-17 + "UZASADNIENIE KOLEJNOŚCI 11-17", "AKTYWNY GOAL" zaktualizowany (G15 jako następny krok, czeka na sygnał startu — samo ułożenie harmonogramu nie jest zgodą na kodowanie) |
| 2026-11-14 | G15: wdrożony na sygnał właściciela "zaczynaj g15". `requestPersistentStorage()` (navigator.storage.persist, cichy feature-detect) + `DataStore.exportAll()`/`importAll()` (11 store'ów, pełne zastąpienie przy imporcie, pomija nieznane store'y). UI w sekcji "Dane" drawer'a hamburgera (nie nowy widok nav): status trwałości, "Pobierz kopię zapasową", "Przywróć z pliku" z ostrzeżeniem o nieodwracalności. Właściciel w tej samej wiadomości zapytał o spójność architektury modułowej (dodawanie/ukrywanie funkcji, przykład: moduł Budżet) — odpowiedź: spójne, `ModuleRegistry` z G3 już to rozwiązuje dla dodawania; wybór/ukrywanie per użytkownik najlepiej zrobić jako część G8 (profile), nie osobno teraz (REUSE-FIRST) — zakres G8 rozszerzony, Budżet zarejestrowany jako kandydat na nowy moduł | ✅ DONE | Nowy `smoke_g15.py` (19/19) + pełna regresja bez zmian (G3 9/9, G16 20/20, G4b 12/12, G14 17/19 znane, smoke_tasks_*, typography_time, smoke_g7_data 14/14, smoke_g7_ui 19/19, smoke_g7_mealmode 14/14). Patrz Architecture Manifest §7w. Następny krok w kolejce: naprawa inwariantu #1 (sleep.js/work.js), potem G5 — czeka na sygnał startu |
| 2026-11-14 | Naprawa inwariantu #1 (drobny krok z harmonogramu, PRZED G5): `sleep.js`/`work.js` przeniesione z `localStorage` na `DataStore.getSetting/setSetting/deleteSetting` (nowa metoda `deleteSetting`). `isSleepRunning()`/`isWorkRunning()`/`startSleep()`/`startWork()`/`activeWorkLabel()` stały się ASYNC — zaktualizowane wszystkie wywołania w `app.js` (`renderNowNext()` musiało stać się async, jedyne miejsce wywołania dostało `await`). Migracja jednorazowa (`migrateLegacySleepState`/`migrateLegacyWorkState`, wołana przed pierwszym renderem) — bez niej ktoś z licznikiem w toku w momencie aktualizacji straciłby ten stan | ✅ DONE | Nowy `smoke_invariant1.py` (21/21 — start/stop przez DataStore, localStorage nigdy dotykany dla nowych operacji, migracja ze starego klucza działa i czyści za sobą, UI end-to-end) + pełna regresja bez zmian, w tym "sleep toggle regression" w kilku istniejących testach potwierdzające że zmiana sync→async nie zepsuła zachowania UI. Patrz Architecture Manifest §7x. **Następny w kolejce: G5 — czeka na sygnał startu** |
| 2026-11-14 | Decyzja właściciela: "na razie działamy lokalnie, nie przenosimy na serwer zew." — **G5 WSTRZYMANE** (i strukturalnie G10, zależny od G5/własnego serwera). Przedstawiony właścicielowi pełny przegląd backlogu podzielony na to, co może iść dalej lokalnie (pozycja 14 — przycięcie nawigacji, G8 bez "udostępniania innym", deferred "Koryguj" dla jednego wystąpienia harmonogramu, poprawka `smoke_g14.py`, G6 faza teorii) vs to, co wstrzymane wraz z G5 (G10, rewizja frameworka testowego, RESEARCH_NOTES §15.5). Właściciel potwierdził start od pozycji 14 | ✅ DONE | Brak zmian w kodzie — decyzja informacyjna, zapisana tu i w "AKTYWNY GOAL" |
| 2026-11-14 | Przycięcie `.bottom-nav` do rdzenia (pozycja 14, na sygnał właściciela). Dolny bar zredukowany z 7 do 4 pozycji: Dziś/Plan/Zadania/Dieta. Decyzja odstępuje od oryginalnej propozycji z RESEARCH_NOTES §7.3 (Dziś/Plan/Tydzień) — Zadania i Dieta są narzędziami codziennego, wielokrotnego użycia, Tydzień jest przeglądem tygodniowym, nie dziennym. Szuflada hamburgera (`.nav-drawer-list`) bez zmian — wciąż 7 pozycji, nic nie zgubione, Przypomnienia/Tydzień/Czat dostępne przez ☰. Zero zmian w `app.js` (`switchToView`/`navButtons` operują na DOM, nie na zakodowanej liście) | ✅ DONE | Nowy `smoke_nav_trim.py` (9/9 — liczba i kolejność przycisków w dolnym barze, kompletność drawera, przełączanie z obu miejsc, zamykanie drawera) + pełna regresja bez zmian (`smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21, `smoke_g14` 17/19 znane). Patrz Architecture Manifest §7y. **Następny w kolejce: G8 — czeka na sygnał startu** |

| 2026-11-15 | G8 — Profile i wybór modułów, CZĘŚĆ LOKALNA (na sygnał właściciela po fazie teorii, RESEARCH_NOTES §16, AskUserQuestion). Z 3 wariantów (A: globalny wybór modułów bez profili; B: profile jako przełączane widoki na współdzielonych danych; C: pełny multi-tenant z odrębnymi danymi) właściciel wybrał **B**, dookreślając metaforą "szwedzkiego stołu": harmonogram/"Dziś" jako stały kręgosłup (nie moduł), moduły jako opcjonalne dokładane elementy. Nowy `src/profiles.js` (profil = `{id, name, enabledModules}`, w `DataStore.settings` pod `userProfiles`/`activeProfileId` — zero nowego store, G15 `exportAll` obejmuje to automatycznie). Domyślny profil "Ja" ze WSZYSTKIMI modułami (zero zmiany zachowania). UI w drawerze: przełącznik profili + pigułki modułów (reuse `.tag-pill` z G7) + nowy/zmiana nazwy/usuń (odmowa dla ostatniego profilu). `app.js`: `data-module` na blokach Sen/Praca/Aktywność w "Dziś" + mapowanie modułów z własnym widokiem (Zadania/Dieta) na przyciski nav w obu miejscach (dolny bar + drawer); `applyModuleVisibility()` wołane przy starcie i każdej zmianie. **Celowo NIE zrobione:** filtrowanie widoku "Tydzień" wg profilu, event bus między modułami (czeka na realnego konsumenta, np. Budżet) | ✅ DONE | Nowy `smoke_g8_profiles.py` (17/17) + pełna regresja (`smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21, `smoke_nav_trim` 9/9 realnych, `smoke_g7_mealmode` 14/14, `smoke_g14` 17/19 znane). Efekt uboczny znaleziony i naprawiony: `.nav-drawer-card` bez `max-height`/`overflow-y` - treść szuflady wychodziła poza viewport (złapane przez regresję `smoke_g15.py`). Patrz Architecture Manifest §7z. CACHE_NAME v19→v20. **OWNER GATE — brak kolejnego kroku w kolejce, G5/G10/"udostępnianie innym" wstrzymane, czeka na decyzję właściciela** |

| 2026-11-15 | Doprecyzowanie właściciela po G8 lokalnym: przykład Budżetu ("zeskanuj→spiżarnia→portfel") był ILUSTRACJĄ ogólnej zasady przenikania się modułów, nie konkretną funkcją do zbudowania. Faza teorii + AskUserQuestion (3 warianty): zbudować TERAZ ogólną szynę zdarzeń między modułami, bez żadnej konkretnej logiki łączącej (żaden moduł jeszcze nic nie emituje/nasłuchuje) - infrastruktura jako zasada projektowa od teraz, nie łatka dorzucona później. Nowy `src/moduleEvents.js`: `onModuleEvent`/`offModuleEvent`/`emitModuleEvent`, błąd w jednym handlerze nie przerywa innych, konwencja nazw `"<moduleKey>:zdarzenie"`. Odrębne od `DecisionEngine` (invariant #5 bez wyjątków) - szyna przenosi fakty, nigdy decyzje UI | ✅ DONE | Nowy `test_module_events.mjs` (7/7, czysty Node) + regresja `smoke_g8_profiles.py` (17/17, plik jeszcze nieużywany przez appkę). Patrz RESEARCH_NOTES §16.4, Architecture Manifest §7za. **Konkretne połączenia (np. Dieta→Budżet) świadomie odłożone do realnego istnienia obu końców** |

| 2026-11-15 | Moduł Budżet — pierwszy nowy moduł domenowy po G8 lokalnym i szynie zdarzeń (na sygnał właściciela "ok"). Nowy store `budgetEntries` (DB_VERSION 6→7), `src/budget.js` (profil: limit miesięczny/dochód/cel oszczędności + CRUD wpisów wydatek/dochód), `src/modules/budget.js` zarejestrowany jako 6. moduł w `ModuleRegistry`. Własny widok "Budżet" (profil + bilans miesiąca + wpisy), dostępny WYŁĄCZNIE przez drawer (zgodnie z §7y - rdzeń dolnego bara zostaje przy 4 pozycjach). Zero połączenia z innymi modułami - szyna zdarzeń (§7za) pozostaje świadomie niepodlączona | ✅ DONE | Nowy `smoke_budget_module.py` (15/15 - w tym symulacja scenariusza aktualizacji: nowy moduł domyślnie WYŁĄCZONY dla istniejącego profilu, włączony automatycznie tylko dla świeżej instalacji) + pełna regresja po aktualizacji 3 hardkodowanych liczb w starszych testach (5→6 modułów, 7→8 pozycji drawera, 11→12 store'ów - legalny wzrost, nie regresja). Patrz Architecture Manifest §7zb. CACHE_NAME v20→v21. **OWNER GATE — brak kolejnego kroku w kolejce, czeka na decyzję właściciela** |

| 2026-11-15 | Poprawka `smoke_g14.py` (2 nieaktualne asercje, backlog z §7y). Test sprawdzał widoczny tekst "Wybierz dni"/"Jak często" w `#view-schedule`, ale 4. runda feedbacku (§7k, 2026-10-21) zamieniła te zawsze-widoczne opisy na ikonki `.info-dot` z treścią w atrybucie `data-tip` — test był napisany PRZED tą zmianą i nigdy nie zaktualizowany. Zero zmian w appce — tylko test dogania rzeczywistość, sprawdza teraz obecność `.info-dot[aria-label=...]` + zawartość `data-tip` | ✅ DONE | `smoke_g14.py`: 17/19 → 21/21 (4 nowe sprawdzenia zamiast 2 starych, bo rozbite na "dot obecny" + "tooltip ma treść"). Pełna regresja bez zmian: `smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21, `smoke_nav_trim` 9/10 (znana flaka CDN), `smoke_g7_mealmode` 14/14, `smoke_g8_profiles` 17/17, `smoke_budget_module` 15/15 |

| 2026-11-15 | "Koryguj" — edycja JEDNEGO wystąpienia cyklicznego bloku harmonogramu, bez zmiany reguły powtarzania (zaległość deferred od §7n, 2026-10-21; właściciel wybrał tę pozycję z backlogu po ukończeniu poprawki `smoke_g14.py`). Wzorzec RFC 5545 EXDATE + nadpisujące zdarzenie (jak Google/Apple/Outlook Calendar). `schedule.js`: nowe pole `recurrence.exceptions` (daty wyłączone z reguły), `editSingleOccurrence()` (dodaje wyjątek na oryginale + tworzy nowy blok `once` z `correctionOf`/`correctionDate`), `undoSingleOccurrenceCorrection()` (usuwa override, zdejmuje wyjątek). UI WYŁĄCZNIE na widoku "Dziś" (jedyne miejsce z konkretnym dniem w kontekście) — przycisk "Koryguj" dla bloków cyklicznych, przełącza na "Plan", wypełnia istniejący formularz TRZECIM stanem (`correctingState`) z polami częstotliwość/do-kiedy zablokowanymi, baner "Korygujesz... TYLKO dnia X", przycisk "Zapisz korektę". Blok-korekta ma etykietę "skorygowane na dziś" + "Cofnij korektę". **Bugfix znaleziony przy weryfikacji (niezależny od Koryguj):** `timeline.js` dawał ujemny `width` SVG dla bloków całkowicie poza widocznym 6h oknem — naprawione (`clampedRectWidth()`, 3 miejsca) | ✅ DONE | Nowy `smoke_correct_occurrence.py` (21/21 — przycisk tylko dla cyklicznych, blokada pól, brak duplikatu, reguła oryginału nietknięta, Cofnij korektę przywraca stan domyślny, zero nowych błędów JS; używa minimalnego stubu `window.rrule` bo sandbox blokuje CDN) + pełna regresja aktywnego zestawu bez zmian (`smoke_g14` 21/21, `smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21, `smoke_nav_trim` 9/10 znana, `smoke_g7_mealmode` 14/14, `smoke_g8_profiles` 17/17, `smoke_budget_module` 15/15). Patrz Architecture Manifest §7zd. CACHE_NAME v21→v22. **OWNER GATE — jedyna pozycja czysto lokalna wciąż w backlogu: G6 faza teorii (zegarki)** |

| 2026-11-15 | Pytanie koncepcyjne właściciela: czy `ModuleRegistry` nie powinien mieć dwóch poziomów — stały "kontener" (domenowa kategoria, np. Aktywność, Edukacja) + wiele "modułów" (konkretne implementacje, np. "kalistenika", "ćwiczenie dykcji") — zamiast dzisiejszej płaskiej struktury 1:1. Na żądanie właściciela wykonany properny research (dokumentacja, artykuły techniczne, dyskusje społeczności PyPI/GitHub/HuggingFace, bez ograniczeń geograficznych): Home Assistant domain→platform (najbliższy precedens 1:1), Python `entry_points` groups (najprzenośniejszy techniczny wzorzec), DDD Bounded Context vs Module (zakotwiczenie teoretyczne + ostrzeżenie o częstym myleniu terminów), Obsidian core/community plugins (wzorzec "nasz sklep teraz, cudzy twórcy później"), Griply "Life Areas" (precedens w TEJ SAMEJ domenie — planowanie życia), HuggingFace pipeline_tag (rozdzielenie formalnej kategorii od swobodnych tagów). Głosy społeczności (Drupal/Atlassian/Figma) ostrzegają: sztywne UI kategorii nie skaluje się wstecz przy dużej liczbie elementów — ale samo pole metadanych jest tanie od dnia zerowego. **Decyzja właściciela ("ok"): dodać TYLKO opcjonalne pole `container` do manifestu modułu, zero UI grupowania** | ✅ DONE | Pole `container` dodane do 6 manifestów (`sleep`→"zdrowie", `activity`→"zdrowie", `diet`→"zdrowie", `work`→"praca", `tasks`→"organizacja", `budget`→"finanse") + JSDoc w `moduleRegistry.js`. Zero zmian w zachowaniu rejestru/UI. Patrz RESEARCH_NOTES.md §17, Architecture Manifest §7zc. **OWNER GATE pozostaje — brak kolejnego kroku w kolejce, czeka na decyzję właściciela** |
| 2026-11-15 | G6 — faza teorii integracji z zegarkami (jedyna pozostała pozycja lokalnego backlogu, na sygnał właściciela "czyli g6? jezeli tak to działaj"). Czyste badanie, zero kodu. Ustalone: (1) powiadomienia na zegarku (Apple Watch/Wear OS) to NIE osobny problem — system operacyjny mostkuje standardowy Web Push na nadgarstek automatycznie, bez dodatkowego kodu — przychodzą "za darmo" razem z G10; (2) odczyt danych z zegarka (kroki/puls/sen) to realny, nierozwiązany problem architektoniczny z 4 drogami, każda blokowana inaczej: HealthKit i Health Connect wymagają natywnego wrappera (Capacitor) bez wyjątku, nawet dla Health Connect mimo że jego dane są on-device; chmurowe API dostawców (Fitbit/Garmin/Google Health) są dostępne z czystego web, ale przez serwer zewnętrzny — ten sam rodzaj wyjątku od inwariantu §8.2 co już zaakceptowany dla Web Push w G10 (plus odkryty fakt na czasie: stare Fitbit Web API wycofywane w listopadzie 2026, następca to Google Health API); Web Bluetooth GATT jest jedyną drogą zgodną z PWA-only I inwariantem §8.2, ale zero wsparcia w Safari (świadoma decyzja Apple) i realistycznie obejmuje tylko proste czujniki pulsu, nie pełne smartwatche. **Rekomendacja: nie realizować żadnej drogi teraz** (Smart Failure Handling — brak realnego przypadku użycia), decyzja odłożona do Owner Gate, gdy pojawi się konkretna potrzeba | ✅ DONE | Patrz RESEARCH_NOTES.md §18. Zero zmian w kodzie, zero smoke testów (nic do testowania). **OWNER GATE — lokalny backlog jest teraz PUSTY, czeka na decyzję właściciela co dalej** |
| 2026-11-15 | Domknięcie zarejestrowanego ryzyka: czy ograniczenia iOS Safari w wykonywaniu kodu w tle wymagają wrappera natywnego (Capacitor) wcześniej niż planowano w G6. Faza teorii, zero kodu, na wybór właściciela z listy opcji po ukończeniu G6. Ustalone: zwykłe liczniki JS z zamkniętą appką są niemożliwe na iOS niezależnie od wersji (Safari zawieszany po ~3s) — ale ControlBalance nigdy tego nie zakładał. Lokalne "zaplanowane powiadomienia" bez serwera (Notification Triggers API) to potwierdzony martwy punkt — nie wspierane w Safari, formalnie uznane za ślepy zaułek nawet przez Chrome. Jedyna droga działająca na iOS to Web Push wysłany przez serwer w odpowiednim momencie — a to jest już zaplanowane w G10 (czeka na G5), nie nowy wymóg | ✅ DONE | Patrz RESEARCH_NOTES.md §19. Zero zmian w kodzie. **OWNER GATE pozostaje — lokalny backlog jest pusty, czeka na decyzję właściciela** |
| 2026-11-15 | Grupowanie pigułek modułów wg pola `container` w wyborze profilu (G8, drawer) — pierwszy realny konsument pola `container` dodanego w §7zc. Na pytanie właściciela "co teraz, zanim przejdziemy na serwer" (3 opcje: grupowanie UI / filtr "Tydzień" wg profilu / szyna zdarzeń Dieta→Budżet, brak wskazanej preferencji) agent wybrał najtańszą i najbezpieczniejszą — zero sprzężenia między modułami. `renderProfileDrawer()` w `app.js`: pigułki pogrupowane wg `m.container` z etykietą grupy (`.tag-pill-group-label`, nowy styl), kolejność stała (zdrowie→praca→organizacja→finanse). `ModuleRegistry` zostaje płaski — zero zmian w `moduleRegistry.js`, zero zmiany zachowania wyboru modułów | ✅ DONE | Nowy `smoke_container_group.py` (8/9 — 1 znana flaka CDN) + pełna regresja bez zmian (`smoke_g8_profiles` 17/17, `smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21, `smoke_g7_mealmode` 14/14, `smoke_g14` 21/21, `smoke_budget_module` 15/15, `smoke_correct_occurrence` 21/21, `smoke_nav_trim` 9/10 znana flaka). Patrz Architecture Manifest §7ze. CACHE_NAME v22→v23. **NADPISANE kilkadziesiąt minut później, patrz wpis poniżej (§7zf)** |
| 2026-11-15 | Ekran "Sklep" — właściciel doprecyzował, że grupowanie pigułek (powyżej, §7ze) nie było tym, o co prosił: chciał osobnego, stałego ekranu "Sklep" w nawigacji, karty komponentów z "Dodaj"/"Odłącz", przygotowanego koncepcyjnie na przyszły katalog od innych developerów. Faza teorii (RESEARCH_NOTES §20, research na żądanie właściciela: dokumentacja/artykuły/dyskusje społeczności bez ograniczeń geograficznych) zbadała VS Code Extensions, Obsidian Community Plugins, Home Assistant HACS→Marketplace (bardzo aktualny precedens, listopad 2026), Shopify App Store, menedżery pluginów narzędzi agentowych — wniosek: stała ikona nawigacji ma sens tylko przy częstym przeglądaniu (VS Code); przy rzadkim (profil ControlBalance) każdy precedens trzyma to w Ustawieniach/drawerze. AskUserQuestion z tym wnioskiem — **właściciel wybrał mimo to stały przycisk w dolnym barze** (jawna decyzja wbrew rekomendacji). Implementacja: nowy widok `view-store` (karty pogrupowane wg `container`, reuse grupowania z §7ze), nowe pole `description` w manifeście (6 modułów), nowy 5. przycisk w `nav.bottom-nav` + 9. w drawerze (poza `MODULE_NAV_VIEW` — core, nie moduł, zawsze widoczny), usunięcie `#profile-module-list`/pigułek z drawera (sekcja "Profil i moduły" → "Profil") | ✅ DONE | Nowy `smoke_store.py` (17/18 — znana flaka CDN) + zaktualizowane `smoke_g8_profiles.py`/`smoke_budget_module.py` (nowe miejsce zarządzania modułami) + zaktualizowana asercja `smoke_nav_trim.py` (4→5 przycisków dolnego bara, 8→9 w drawerze — świadoma zmiana z §7y, nie regresja) + pełna regresja bez zmian (`smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21, `smoke_g7_mealmode` 14/14, `smoke_g14` 21/21, `smoke_correct_occurrence` 21/21). `smoke_container_group.py` usunięty (testował UI, który już nie istnieje). Patrz Architecture Manifest §7zf. CACHE_NAME v23→v24. **OWNER GATE — pozostałe dwie opcje (filtr Tydzień, szyna Dieta→Budżet) wciąż czekają w backlogu** |
| 2026-11-15 | Dane biometryczne profilu — właściciel zauważył po Sklepie, że przed dalszą rozbudową modułów powinien istnieć jeden "prawdziwy" profil z danymi o osobie (płeć/waga/wzrost), z którego inne moduły (np. Dieta — kalorie) mogłyby korzystać. Zlecony research wg tej samej procedury faz (dokumentacja/artykuły/dyskusje społeczności). Ustalone: wzór Mifflin-St Jeor (BMR/TDEE) wymaga tylko płeć/wiek/wzrost/wagę; FHIR `Patient` jest branżowym precedensem jednego kanonicznego profilu konsumowanego przez wiele zasobów; Home Assistant `person` to ostrzeżenie — projektowany zbyt wąsko, społeczność latami prosi o rozszerzalność; wzorzec DDD to "Shared Kernel". **Rozwiązanie nazewnictwa: to NIE nowy koncept — wzbogacono ISTNIEJĄCY G8 `UserProfile`** (dane biometryczne należą do tej samej osoby, którą profil już reprezentuje), żadnego trzeciego słowa po "kontener"/"container". Implementacja (agent, bez dodatkowego pytania — rozszerzenie istniejącego profilu, nie nowa decyzja architektoniczna wymagająca Owner Gate): `profiles.js` → `setProfileBodyData()` + pola `sex`/`birthYear`/`heightCm`/`weightKg`/`activityLevel` (wszystkie opcjonalne); nowy Shared Kernel `src/bodyMetrics.js` (`calculateBMR`/`calculateTDEE`); UI w drawerze ("Dane osobowe tego profilu"); Dieta pokazuje podpowiedź TDEE z przyciskiem "Użyj" NAD istniejącym, ręcznym polem celu kalorycznego (bez automatycznego nadpisania). Waga jako jedna aktualna wartość, nie historia (świadomie odłożone — nikt nie prosił o trend w czasie). Przy tej okazji naprawiony też utajony bug: `service-worker.js` `ASSETS` nie precache'ował kilku już istniejących plików (`moduleEvents.js`, `profiles.js`, `diet.js`, `budget.js`, `modules/diet.js`, `modules/budget.js`) | ✅ DONE | Nowy `smoke_body_profile.py` (13/13 — formuła BMR/TDEE zweryfikowana liczbowo, zapis/odczyt/trwałość po reload, podpowiedź widoczna/niewidoczna zależnie od kompletności danych, "Użyj" wypełnia pole, pole zostaje edytowalne ręcznie) + pełna regresja: `smoke_g8_profiles` 17/17, `smoke_budget_module` 15/15, `smoke_store` 17/18 (znana flaka CDN), `smoke_nav_trim` 10/11 (znana flaka CDN). Patrz RESEARCH_NOTES.md §21, Architecture Manifest §7zg. CACHE_NAME v24→v25. **OWNER GATE — pozostałe opcje z backlogu (filtr Tydzień, szyna Dieta→Budżet) wciąż czekają** |
| 2026-11-15 | Ekran "Profil" jako realny kontener tożsamości — właściciel odrzucił §7zg: dane biometryczne wylądowały jako pola upchnięte w karcie drawera razem z Wygląd/Dane, nie jako "realny kontener Profil"; zwrócił uwagę na trendy projektowe i estetykę appki. Zlecony ten sam research co zawsze. Ustalone (RESEARCH_NOTES §22): Profil i Ustawienia to odrębny, NAZWANY wzorzec UX, nie podkategoria — analiza 809 aplikacji mobilnych pokazuje Ustawienia w 71,4%, Profil w 58,0%, oba powszechne, ale TRAKTOWANE JAKO ODRĘBNE ekrany; chowanie tożsamości w nierozróżnionej liście pól jest wprost nazywane błędem w literaturze UX (przykład: Spotify chowający Profil/Ustawienia w zakładce Library); wzorzec "hero tożsamości" (awatar+nazwa na górze, dopiero pod tym formularz) to standard (SwiftUI/vp0 profile building blocks); drawer jako punkt wejścia jest słuszny (profil edytuje się rzadko, zgodnie z regułą 3-5 pozycji dolnego bara — ControlBalance ma już 5 po §7zf), ale musi prowadzić do WŁASNEGO EKRANU jak "Sklep", nie do pól w karcie; precedens z tej samej domeny (FeelFine, open-source tracker aktywności) trzyma dane osobowe w dedykowanym `ProfileFragment`, nie w ustawieniach. Implementacja: nowy `view-profile` (hero: awatar z inicjałem + nazwa profilu, Fraunces; pod tym przełącznik profili + karta "Dane biometryczne" przeniesione z karty drawera + nowy podgląd BMR/TDEE na żywo); nowy przycisk "Profil" na SZCZYCIE `.nav-drawer-list`; karta drawera wraca do czystej nawigacji + ogólnych ustawień (Wygląd/Dane); `renderProfileDrawer()` przemianowane na `renderProfileScreen()` | ✅ DONE | `smoke_body_profile.py` rozszerzony do 18/18 (nowe sprawdzenia: nawigacja z drawera na własny ekran, hero pokazuje nazwę/inicjał, podgląd BMR/TDEE na żywo) + zaktualizowane `smoke_g8_profiles.py`/`smoke_nav_trim.py` (nowe miejsce kontrolek profilu, 9→10 pozycji drawera) + pełna regresja bez zmian (`smoke_budget_module` 15/15, `smoke_store` 17/18, `smoke_g7_ui` 19/19, `smoke_g15` 19/19, `smoke_invariant1` 21/21). Patrz RESEARCH_NOTES.md §22, Architecture Manifest §7zh. **OWNER GATE — pozostałe opcje z backlogu (filtr Tydzień, szyna Dieta→Budżet) wciąż czekają** |
| 2026-11-15 | Przebudowa nawigacji — właściciel odrzucił §7zh po TRZECI raz ("Profil dalej nie jest osobnym kontenerem, a menu dalej zaśmiecone") i zaproponował dwa paski nawigacyjne (1 stały: Profil/Menu, 2: wybrane kontenery, może ruchome jak na Macu), z prośbą o review "z punktu widzenia czytelności dla użytkownika w kontekście standardów". Faza teorii (RESEARCH_NOTES §23): iOS/macOS Dock = STAŁA pozycja + WYBIERANA zawartość (nie dwa ruchome paski); realne precedensy Taskito/Frugalite (zablokowane krańce + środek wybierany); ostrzeżenie z case study Bloomberga (ręczne "Edit"/przeciąganie historycznie nie działa — "the dilemma of customization"); Material Design potwierdza, że drawer poprawnie skaluje się do wielu pozycji. AskUserQuestion z rekomendacją (pełna przebudowa / tylko górny pasek / inaczej) — **właściciel wybrał pełną przebudowę z dopiskiem "możesz też coś ulepszyć, a nie tylko kopiować"**. Agent odstąpił od literalnej kopii w 2 miejscach (uzasadnienie w Architecture Manifest §7zi): (1) reużyty istniejący `.app-header` zamiast budowania nowego paska — `#btn-profile-avatar` jako zwierciadlane odbicie hamburgera; (2) Dock bez trybu "Edit"/przeciągania — zamiast tego czysta funkcja istniejącego mechanizmu wyboru (ekran "Sklep"), zero nowego UI do nauczenia się (unika ryzyka z Bloomberga). `renderDock()` w `app.js`: Dziś/Plan zakotwiczone po lewej, Sklep po prawej, środek = do 2 modułów z `MODULE_NAV_VIEW` włączonych w profilu, sortowane wg `CONTAINER_ORDER`; nadwyżka dostępna tylko z drawera (zamierzony overflow). "Profil" usunięty z drawera (ma już ikonę w nagłówku) | ✅ DONE | Zaktualizowane `smoke_nav_trim.py` (Dock 5/5 z nowym, świadomym porządkiem Dieta→Zadania; drawer 9 pozycji), `smoke_g8_profiles.py` 18/18 (klik awatara zamiast hamburger+drawer+Profil; przyciski USUNIĘTE z DOM, nie `hidden`, dla wyłączonych modułów), `smoke_body_profile.py` 17/17, `smoke_store.py` 17/18 (znana flaka CDN). Pełna regresja bez zmian: `smoke_budget_module` 15/15. Patrz RESEARCH_NOTES.md §23, Architecture Manifest §7zi. CACHE_NAME v25→v26. **OWNER GATE — pozostałe opcje z backlogu (filtr Tydzień, szyna Dieta→Budżet) wciąż czekają** |

## Zarejestrowane ryzyka / wnioski na przyszłość

- **Czytelność i format czasu — holistyczna reforma — ROZWIĄZANE
  (2026-10-22):** dotychczasowe poprawki UX (§7n i inne) były punktowe —
  właściciel chciał systemowego, popartego badaniami podejścia do CAŁEJ
  aplikacji: ~19 niespójnych rozmiarów czcionki (brak nazwanego systemu),
  kontrast `--muted` 4.48:1 w jasnym motywie (poniżej progu AA 4.5:1 —
  zmierzone, nie ocena), 6 różnych formatów czasu/czasu trwania w jednej
  appce. Pełny audyt + research (Apple HIG, WCAG, CSS `tabular-nums`,
  realny precedens z Toggl Track) — RESEARCH_NOTES.md §13. Właściciel
  zatwierdził propozycję ("Tak, implementuj całościowo") — zaimplementowane
  w całości: nazwana skala typograficzna (6 ról), naprawa kontrastu,
  tabular-nums, jeden format czasu per znaczenie. Patrz Architecture
  Manifest §7r, Log postępu poniżej.

- **Zadania — ograniczenie "tylko na dziś" — ROZWIĄZANE (2026-10-22):**
  Hybryda (§7p) dodała tylko opcjonalną godzinę, nie rozwiązała realnego
  problemu — `day.tasks` żyło WEWNĄTRZ dokumentu jednego dnia. Po fazie
  teorii (RESEARCH_NOTES.md §12: Google Tasks/Calendar, Things 3,
  TickTick, Sunsama, Reclaim.ai) właściciel wybrał "Pełny model"
  (AskUserQuestion, 3 warianty) — zaimplementowane, patrz "ZREALIZOWANE
  GOALE" → "Zadania — pełny model", Architecture Manifest §7q.
- **"Koryguj" na liście "Zaplanowane na dziś" — ROZWIĄZANE (2026-11-15):**
  edycja pojedynczego wystąpienia zaplanowanego bloku TYLKO na dany
  dzień, bez zmiany reguły cyklicznej (odpowiednik Google Calendar
  "tylko to wydarzenie" vs "cała seria") — RFC 5545 EXDATE + nadpisujące
  zdarzenie. Patrz Architecture Manifest §7zd.
- **Kierunek dalekiej przyszłości (zgłoszony przez właściciela, 2026-10-21,
  NIE planowany na żaden GOAL):** moduły zewnętrznych twórców (dietetyk,
  trener — płatne/darmowe plany) oraz wydarzenia społecznościowe z prowizją
  od biletów (np. lokalny ćwierćmaraton, 5% prowizji). Pełny opis, ocena
  ryzyka i rekomendacja (nie budować "tablicy" w stylu FB, inspiracja:
  WeChat mini-programy, Naver Band/Kakao, Spond) — patrz Architecture
  Manifest §7m. Cel wpisu: nie zamykać dziś architektury (zwłaszcza
  przyszłego kontraktu ModuleRegistry w G3) na te kierunki, bez
  projektowania pod nie na zapas.
- **Przygotowawcze zadanie PRZED G5 (holistyczny przegląd architektury,
  2026-10-21):** `sleep.js`/`work.js` trzymają stan "sen/praca właśnie
  trwa" bezpośrednio w `localStorage`, z pominięciem `DataStore` — łamie
  invariant #1 (Architecture Manifest §8). Nieszkodliwe dziś, ale ten stan
  NIE przepłynie przez przyszłą synchronizację G5, dopóki nie zostanie
  przeniesiony do `DataStore.getSetting`/`setSetting` (mechanizm już
  istnieje). Drobna, tania poprawka — zrobić PRZED startem G5, nie teraz.
  Patrz Architecture Manifest §7l.
- **Web Notifications/budzik w przeglądarce mobilnej — ograniczenia w tle
  na iOS Safari — WYJAŚNIONE (2026-11-15, RESEARCH_NOTES §19):** nie
  potrzeba wrappera natywnego wcześniej niż zakładano. ControlBalance
  nigdy nie zakładał lokalnych liczników z zamkniętą appką (to niemożliwe
  na iOS, niezależnie od wersji — Safari jest zawieszany po ~3s). Jedyna
  droga do powiadomienia o konkretnej godzinie z zamkniętą appką na iOS to
  Web Push wysłany przez serwer w odpowiednim momencie — a to jest już
  zaplanowane w G10 (czeka na G5), nie nowy wymóg. Wrapper natywny byłby
  potrzebny tylko dla lokalnych przypomnień BEZ serwera — czego
  ControlBalance nie planuje.
- Brak frameworka testowego w V1 — świadoma decyzja (brak buildu/zależności).
  Do rewizji w G5 (gdy pojawi się backend, pytest/vitest wchodzi do gry).
- Pełna eskalacja systemowa (szarość ekranu telefonu) wymaga Android
  Digital Wellbeing API / iOS Shortcuts — poza zasięgiem PWA. Jeśli G2
  pokaże, że eskalacja w appce nie wystarcza, to sygnał do rozważenia
  wrappera natywnego wcześniej niż planowano w G6.
- Czat (G9) zależy od jednego zewnętrznego CDN (jsdelivr) do załadowania
  Trystero — jeśli ten CDN padnie, czat przestaje działać do czasu zmiany
  URL w kodzie. Niskie ryzyko na V1 (jsdelivr to duży, stabilny CDN), ale
  do rewizji, jeśli projekt dostanie własną domenę/hosting — wtedy można
  hostować bibliotekę samemu dla niezależności.
- **Nawigacja przekroczyła rekomendowany zakres (G7, 2026-10-22) —
  ROZWIĄZANE (2026-11-14, patrz Architecture Manifest §7y):** dolny bar
  przycięty do rdzenia (Dziś/Plan/Zadania/Dieta), pełna lista 7 pozycji
  zostaje w drawerze hamburgera.
- **`smoke_g14.py` miało 2 nieaktualne asercje — ROZWIĄZANE
  (2026-11-15):** "caption under weekday pills/freq select present"
  sprawdzało stary, zawsze-widoczny `.field-caption` w formularzu
  Planu — wzorzec już wcześniej zastąpiony ikonką ⓘ `.info-dot`
  (feedback właściciela 2026-10-21, §7k). Test zaktualizowany, żeby
  sprawdzał obecność `.info-dot` + treść `data-tip` — 17/19 → 21/21.
  Zero zmian w appce.
