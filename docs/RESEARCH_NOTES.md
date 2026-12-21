# RESEARCH_NOTES.md — ControlBalance

Ustalenia z fazy teorii (Execution Policy §3), które wpływają na przyszłe
GOALe. Nie są jeszcze zaimplementowane jako kod, o ile ROADMAP nie mówi
inaczej — to referencja do wykorzystania przy G4 (Widok tygodniowy) i dalej.

## 1. Tygodniowy bilans — zalecane wartości wg nauki (2026-10-20)

Właściciel zakładał wstępnie ~9h/tydzień na każdą kategorię. Po sprawdzeniu
w źródłach, realne zalecenia są inne i różnią się mocno między kategoriami:

| Kategoria | Zalecenie | Źródło |
|---|---|---|
| Sen (dorosły 26-64) | 7-9h/dobę → **49-63h/tydzień** | National Sleep Foundation (via disabled-world.com) |
| Sen (młody dorosły 18-25, senior 65+) | 7-9h / 7-8h dobę odpowiednio | j.w. |
| Aktywność fizyczna (dorośli) | 150-300 min umiarkowanej LUB 75-150 min intensywnej/tydz. + siła 2×/tydz. = **~2,5-5h/tydzień** | [WHO 2020 Guidelines](https://www.acefitness.org/resources/pros/expert-articles/7751/who-releases-new-guidelines-on-physical-activity-and-sedentary-behavior/) |
| Kontakt społeczny | min. **~7h/tydzień** (1h/dzień jakościowego kontaktu), 5 różnych osób/tydz., 3 bliskie relacje pielęgnowane | [Kasley Killam, reguła "5-3-1"](https://www.upworthy.com/how-often-do-adults-see-their-friends/?nb=1) (Harvard) |
| Praca | Standard 35-40h/tydz.; **alarm >55h/tydz.** (zwiększone ryzyko sercowo-naczyniowe) | WHO/ILO 2021 |
| Kultura/rozrywka | **Brak twardego naukowego zalecenia** — kategoria subiektywna, nie powinna mieć sztywnego targetu | — |

Dodatkowe, mniej jednoznaczne źródło: [Gallup/Tom Rath](https://news.gallup.com/businessjournal/151499/Business-Good-Friends.aspx)
— największy wzrost nastroju przy 20-40% czasu czuwania spędzonym towarzysko,
zero dodatkowej korzyści >60%. Potraktowane jako kontekst, nie jako target
(zbyt duża rozpiętość, inna metodologia niż "5-3-1").

**Decyzja właściciela:** użyć powyższych wartości jako edytowalnych wartości
domyślnych w przyszłym dashboardzie tygodniowym (G4). Na razie **tylko dla
jednego profilu (dorosły 26-64)** — selektor grupy wiekowej/płci odłożony do
G8 (profile/multi-user), zgodnie z zasadą "nie przebudowuj przed czasem".

## 2. Przyciski akcji na powiadomieniach — ograniczenia iOS (2026-10-20)

Przed wdrożeniem budzika z przyciskami ("Wstałem"/"Drzemka") sprawdzono stan
wsparcia międzyplatformowego zamiast zakładać, że działa wszędzie tak samo:

- **Android/Chrome:** `actions` w `ServiceWorkerRegistration.showNotification()`
  działają w pełni — prawdziwe przyciski na powiadomieniu.
  ([developer.chrome.com/blog/notification-actions](https://developer.chrome.com/blog/notification-actions))
- **iOS Safari:** przyciski akcji **nie działają** — iOS pokazuje wyłącznie
  domyślne "View", kliknięcie zawsze tylko otwiera appkę na stronę startową.
  Potwierdzone w [Apple Developer Forums, wątek 726793](https://developer.apple.com/forums/thread/726793)
  (status na listopad 2024: "iOS is not supported yet"; może się zmienić,
  do zweryfikowania ponownie, jeśli iOS wprowadzi wsparcie).
- Dodatkowo iOS: subskrypcje Web Push wygasają po tygodniach nieużywania
  appki ([tappwa.com, 2026](https://tappwa.com/blog/ios-pwa-limitations-2026)),
  Background Sync niewspierany.
- Pełna niezawodność budzika (dzwoni nawet przy całkowicie zamkniętej appce,
  dokładnie o czasie) pozostaje problemem rozwiązywanym w branży wyłącznie
  natywnie (np. pakiet Flutter [`alarm2`](https://pub.dev/packages/alarm2)
  opakowuje natywne API systemowe) — potwierdza to istniejące ryzyko w
  ROADMAP (wrapper natywny potrzebny do pełnej niezawodności w tle).

## 3. Kategorie modułów i wskaźniki przeciążenia — modele psychologiczne (2026-10-20)

Zamiast wymyślać kategorie "od zera", sprawdzono uznane modele psychologiczne
dobrostanu i narzędzia coachingowe:

- **[PERMA+ (Seligman)](https://positivepsychology.com/perma-model/):**
  Positive emotion, Engagement, Relationships, Meaning, Accomplishment +
  rozszerzenie: optymizm, aktywność fizyczna, odżywianie, sen.
- **[Wheel of Life](https://positivepsychology.com/wheel-of-life-coaching/):**
  standardowe narzędzie coachingowe, 10 obszarów (finanse, kariera, zdrowie,
  zabawa/rekreacja, otoczenie, społeczność, rodzina/przyjaciele, związek,
  rozwój osobisty, duchowość).
- **Self-Determination Theory:** 3 bazowe potrzeby psychologiczne — autonomia,
  kompetencja, relacje (pokrywa się z PERMA-R).
- **[Maslach — 3 rdzeniowe objawy wypalenia](https://www.wework.com/ideas/worklife/how-to-spot-the-signs-of-work-burnout-in-yourself-and-what-to-do-next):**
  wyczerpanie (zmęczenie już rano, nie tylko wieczorem), cynizm/drażliwość
  wobec pracy i ludzi, poczucie porażki — wszystkie trzy muszą wystąpić
  łącznie dla klinicznego wypalenia. Trudne do automatycznego wykrycia z
  samych danych kalendarzowych (to subiektywne odczucia) — stąd WHO-5 jako
  uzupełnienie (patrz niżej), nie zamiennik.
- **[WHO-5 Well-Being Index](https://qxmd.com/calculate/calculator_535/who-five-well-being-index-who-5):**
  walidowane narzędzie kliniczne (Topp i in., *Psychotherapy and
  Psychosomatics* 2015), 5 pytań, 1 minuta, wynik 0-100, **próg <50 = sygnał
  do uwagi**. Rozsądniej wbudować realny WHO-5 niż tworzyć własny
  "wskaźnik nastroju" (reuse-first).
- **Gotowe rozwiązania open source:** sprawdzono [Super Productivity](https://opensource.com/article/20/12/super-productivity)
  (MIT) — ma przerwy/Pomodoro/idle-detection, ale jest skupiony na pracy,
  nie na pełnym bilansie życia. Nic gotowego nie pokrywa dokładnie naszego
  zakresu — modułowa architektura (G3) nie jest wyważaniem otwartych drzwi.

**Zatwierdzona przez właściciela synteza (2026-10-20)** — 6 modułów zamiast
pełnych 10 z Wheel of Life (bez finansów i duchowości — poza zakresem apki
zdrowia/balansu), plus WHO-5 jako ogólny cotygodniowy check-in:

| Moduł | Źródło w modelach | Wskaźnik przeciążenia/niedoboru |
|---|---|---|
| Praca | Wheel of Life, PERMA-A | >55h/tydz. (już w RESEARCH_NOTES §1) |
| Sen | PERMA+ | <6h przez 3+ dni (już w dashboard V1) |
| Aktywność fizyczna | PERMA+, WHO | <2,5h/tydz. |
| Relacje/kontakt społeczny | PERMA-R, SDT, Wheel of Life | <7h/tydz. |
| Zabawa/kultura/rekreacja | Wheel of Life | 0 dni/tydz. bez żadnej aktywności tego typu |
| Rozwój/nauka | Wheel of Life, PERMA-A/E | brak twardego targetu — cel osobisty |
| **WHO-5 (ogólny check-in)** | **walidowane narzędzie kliniczne** | cotygodniowy, wynik <50 = alert |

**Kolejność wdrożenia (decyzja właściciela):** najpierw G4 (dashboard
tygodniowy z już zbieranymi godzinami: sen/aktywność/praca + rozszerzenie o
relacje/zabawę/rozwój jako nowe moduły do logowania), WHO-5 jako rozszerzenie
po G4 — nie w tym samym epizodzie.

### 3.1. G4b — faza teorii doprecyzowująca WHO-5 (2026-10-21)

Przed implementacją (reuse-first = użyj realnego, oficjalnego narzędzia, nie
przybliżenia) sprawdzono dokładną treść i punktację:

- **Oficjalna polska wersja kwestionariusza** — [WHO-5 polski PDF](https://cdn.who.int/media/docs/default-source/mental-health/five-well-being-index-%28who-5%29/who-5_polish.pdf),
  pytanie o okres "w ciągu ostatnich dwóch tygodni", 5 stwierdzeń, skala
  6-punktowa (5=Cały czas … 0=Nigdy). Dokładne brzmienie (forma łączona
  żeńska/męska, bo appka nie ma jeszcze profilu płci — patrz G8 w
  backlogu):
  1. "Czułam/Czułem się wesoła/wesoły i w dobrym nastroju"
  2. "Czułam/Czułem się spokojna/spokojny i odprężona/odprężony"
  3. "Czułam/Czułem się aktywna/aktywny i energiczna/energiczny"
  4. "Budziłam/Budziłem się z uczuciem świeżości i wypoczęta/wypoczęty"
  5. "Moje życie codzienne było wypełnione interesującymi mnie sprawami"
- **Punktacja (oficjalna, [psytoolkit.org](https://www.psytoolkit.org/survey-library/who5.html)):**
  suma 5 odpowiedzi (0-25) × 4 = wynik procentowy 0-100.
- **Korekta progu alertu** — wcześniejszy zapis w tym dokumencie ("wynik
  <50 = alert") był przybliżeniem sprzed realnego sprawdzenia źródła.
  Oficjalny próg kliniczny to **suma surowa <13 (czyli <52%)**, PLUS
  niezależna reguła: **jakiekolwiek pojedyncze pytanie ocenione na 0 lub 1**
  również jest sygnałem do uwagi, niezależnie od sumy całkowitej. Obie
  reguły wdrożone w `wellbeing.js` (`computeWho5()`).
- **Zmiana uznawana za istotną:** różnica ≥10 punktów procentowych
  między tygodniami — używane do prostego trendu "poprawa/pogorszenie"
  w UI, nie tylko wynik bieżący.
- Zakres pozostaje jak zaplanowano: cotygodniowy check-in widoczny w
  widoku "Tydzień", bez automatycznego powiadomienia/przypomnienia (to
  nakładałoby się na `DecisionEngine`/G10 — poza zakresem tego epizodu,
  świadomie odłożone).

## 4. Czat P2P między testerami — biblioteki open source (2026-10-20)

Właściciel chce rozdać testowe kopie aplikacji różnym osobom (różne systemy)
z prostym czatem, przy twardym wymaganiu: żaden serwer pod kontrolą twórcy
nie widzi/przechowuje treści; wiadomości mają zostać lokalnie na urządzeniu.

**Sprawdzone opcje:**
- **[Trystero](https://github.com/dmotz/trystero)** (MIT, ~2.7k★, 1267+
  commitów, aktywny) — P2P przez WebRTC, sygnalizacja przez zdecentralizowaną
  sieć (domyślnie Nostr, też BitTorrent/IPFS/MQTT/własny WebSocket relay).
  Zero serwera do utrzymania. Brak historii po stronie sieci — oboje muszą
  być online jednocześnie. **Wybrane dla V1.**
- **[matrix-js-sdk](https://npmjs.com/package/matrix-js-sdk)** (Matrix
  protocol) — E2EE (Olm/Megolm, w trakcie migracji na matrix-rust-sdk),
  obsługuje offline/async (store-and-forward), ale wymaga homeservera i
  kont użytkowników. Odrzucone dla V1 — łamie zasadę "zero kont/chmury",
  nieproporcjonalny rozmiar projektu względem potrzeby.

**Decyzja właściciela (2026-10-20):** Trystero na start (wystarcza prosty
czat na żywo); offline/async odłożone na później jako osobny, większy
projekt. Zapraszanie: link/kod wklejany przez drugą osobę (bez kont,
bez QR na razie).

**Faza adaptacji (2026-10-20) — jak dostarczyć bibliotekę bez build stepu:**
Próba pobrania Trystero w środowisku deweloperskim agenta (npm install,
bezpośredni fetch z rejestru npm, fetch z CDN jsdelivr/esm.sh) — zablokowana
przez politykę sieciową tego sandboxa (DNS/proxy odrzuca połączenia poza
krótką listą dozwolonych hostów; potwierdzone `ENOTFOUND`/403, nie problem
z samą biblioteką). To ograniczenie środowiska AGENTA, nie urządzenia
użytkownika. Po 2 nieudanych próbach (limit Smart Failure Handling) — decyzja:
zamiast vendorować plik biblioteki do repo, `src/chat.js` ładuje Trystero
przez leniwy `import()` wskazujący bezpośrednio na przypiętą wersję na
jsdelivr (`trystero@0.26.0/dist/nostr.mjs`). To rozwiązanie pasuje do
architektury "zero build stepu" i jest tym, co faktycznie pobiera i
wykonuje przeglądarka użytkownika — agent nie musiał (i nie mógł) przejść
przez ten sam fetch. Szczegóły i konsekwencje dla testowania —
`ARCHITECTURE_MANIFEST.md` §7e-1.

## 5. Dostarczanie w tle (Web Push) — mechanizm "impulsów" (2026-10-20)

Właściciel zaproponował mechanizm: impuls budzący odbiorcę w tle (nawet przy
zamkniętej appce) → wiadomość czeka w "poczekalni" jeśli brak odpowiedzi →
impuls potwierdzający dostarczenie (jak dwa "ptaszki" w WhatsApp). Sprawdzono
czy i jak to zrobić, zamiast zgadywać:

- **Mechanizm = Web Push API + Service Worker.** Potwierdzone na realnym
  przykładzie ([dev.to, budzenie service workera przez Cloudflare Worker](https://dev.to/mfauveau/waking-a-dead-service-worker-with-web-push-from-a-cloudflare-worker-1jnm)):
  push budzi uśpiony service worker nawet przy zamkniętej appce.
- **"Poczekalnia" działa częściowo za darmo** — gdy odbiorca offline, APNs/FCM
  (infrastruktura Apple/Google) same trzymają powiadomienie i doręczają po
  powrocie online. Własna kolejka potrzebna tylko dla dłuższych przerw/edge
  case'ów.
- **"Impuls 2" (potwierdzenie dostarczenia) trzeba zbudować samemu** —
  [źródło o APNs/FCM](https://www.techinterview.org/post/3233474987/design-mobile-push-notifications-apns-fcm/?format=md):
  ani Apple, ani Google nie potwierdzają faktycznego dostarczenia na
  poziomie systemu, tylko przyjęcie do wysyłki. Prawdziwe potwierdzenie
  wymaga explicit odesłania przez odbiorcę po odebraniu i odszyfrowaniu.
- **Ograniczenia iOS:** ciche pushe są limitowane przez system (nadużycie =
  opóźnienia/utrata), każde obudzenie ma ~30s czasu działania w tle —
  wystarcza na odebranie krótkiej wiadomości + odesłanie potwierdzenia,
  nie więcej.
- **Wymaga własnego serwera** (minimalnego, np. Cloudflare Worker) — trzyma
  klucze VAPID i adresy subskrypcji push użytkowników. To zmienia
  dotychczasowe założenie "zero infrastruktury" z Trystero. Serwer NIE musi
  widzieć treści, jeśli wiadomość jest najpierw zaszyfrowana E2E (ta sama
  warstwa co w czacie Trystero), a przekaźnik wysyła już zaszyfrowane bajty.
- **Biblioteka do użycia: [`web-push`](https://docsearch.algolia.com/mcp/docs/repo/web-push-libs/web-push)**
  (npm, dojrzała) — NIE pisać własnego szyfrowania ręcznie. Autor
  przykładu z Cloudflare Workera ostrzega: ręczna implementacja RFC 8291
  jest zdradliwa, błędy bywają nieme (serwer przyjmuje z kodem 201, a
  telefon mimo to nie odszyfruje wiadomości).
- **Sprawdzone gotowe rozwiązanie (ntfy.sh):** [open source, self-hostowany
  serwer powiadomień](https://docs.ntfy.sh/known-issues/) — ale ma
  udokumentowane, poważne problemy na iOS (gubione powiadomienia, crash
  PWA po wznowieniu, brak dźwięku w Safari). Nie jest "gotowe i bezproblemowe",
  nie przyjęte jako baza — lepiej zbudować cienką własną warstwę na
  bibliotece `web-push`.

## 6. Harmonogram jako źródło trybu dnia + regularność posiłków (2026-10-21)

Właściciel zaproponował zmianę modelu: tryb dnia (DayMode) powinien WYNIKAĆ
z zaplanowanego harmonogramu, nie być osobnym ręcznym przełącznikiem;
dodawanie aktywności powinno od razu uwzględniać czas trwania, powtarzalność,
typ i przypisany tryb; miejsce przycisku "Rozpocznij" powinny zająć statystyki
balansu. Zbadano, jak ten problem rozwiązują liderzy rynku i jaki jest
otwarty standard, zamiast projektować format powtarzalności od zera.

### 6.1 Standard powtarzalności: RFC 5545 RRULE

[RFC 5545 §3.8.5.3](https://icalendar.org/iCalendar-RFC-5545/3-8-5-3-recurrence-rule.html)
("Recurrence Rule") to otwarty standard IETF definiujący reguły powtarzania
zdarzeń (`FREQ=DAILY/WEEKLY/MONTHLY...`, `BYDAY`, `INTERVAL`, `UNTIL`, `COUNT`,
wyjątki przez `EXDATE`/nadpisania pojedynczych wystąpień). To jest format,
na którym opierają się **Google Calendar, Apple Calendar i Outlook** —
potwierdza to brak potrzeby wymyślania własnego schematu powtarzalności:
to już jest "rozwiązany problem" w otwartym standardzie, zgodnie z
REUSE-FIRST.

**Biblioteka JS: [rrule.js (jkbrzt/rrule)](https://github.com/jkbrzt/rrule)**
— ~3.7k★, 713 commitów, aktywnie rozwijana (CI, codecov), implementuje
RFC 5545 RRULE w JS/TS (częściowy port `dateutil` z Pythona). Dostępna
jako gotowy, pojedynczy plik UMD `dist/es5/rrule.min.js` (ES5, bez build
stepu — ładowalny bezpośrednio `<script>`-em, tak jak zrobiono dla Trystero
w G9 — patrz Architecture Manifest §7e-1 po analogiczną decyzję o CDN).
API: `new RRule({freq: RRule.WEEKLY, byweekday: [...], dtstart, until})`,
`.all()` / `.between()` zwraca konkretne wystąpienia, `.toText()` generuje
czytelny opis ("co tydzień w pon, śr do 31 grudnia"). Pokrywa dokładnie
potrzebę: "codziennie", "w te dni tygodnia", "do kiedy" — bez pisania
własnego silnika dat.

### 6.2 Jak tryb dnia może wynikać z harmonogramu

Obserwacja z Google Calendar/Apple Calendar/Outlook: te narzędzia NIE mają
koncepcji "trybu dnia" wprost — ale mają kalendarze/etykiety nałożone na
powtarzające się zdarzenia (np. "Praca" jako osobny kalendarz z blokami
pon-pt 9-17), a dzień "wolny" to po prostu dzień bez takich blokad. To
mapuje się czysto na propozycję właściciela: **DayMode przestaje być polem
ręcznie wybieranym każdego dnia — staje się WYLICZONY** z obecności/nieobecności
zaplanowanych bloków typu "praca" (lub innych blokad-definiujących-tryb) na
dany dzień tygodnia. Manualne pola (`sick`/`vacation`/`holiday`) zostają —
to zdarzenia niemożliwe do przewidzenia z cyklicznego harmonogramu z
wyprzedzeniem — ale stają się WYJĄTKIEM/nadpisaniem konkretnego dnia, a nie
codzienną czynnością. To zgadza się z wzorcem RFC 5545 "EXDATE"/nadpisanie
wystąpienia: harmonogram cykliczny + lista wyjątków dla konkretnych dat.

### 6.3 Regularność posiłków — nauka

Sprawdzono w źródłach (nie zakładając z góry), czy regularność posiłków ma
potwierdzenie naukowe jako kategoria balansu:

- [Johns Hopkins Wellbeing Blog](https://wellbeing.jhu.edu/blog/2022/12/09/timing-is-everything-why-eating-on-a-regular-schedule-supports-overall-well-being):
  regularne posiłki wspierają zarówno zdrowie fizyczne, jak i psychiczne;
  niezgodność rytmu jedzenia ze snem ("eating jetlag"/"social jetlag")
  wiązana z wyższym ryzykiem otyłości, cukrzycy typu 2, chorób
  sercowo-naczyniowych. Mechanizm: rytm dobowy (circadian) reguluje też
  apetyt, nie tylko sen — jedzenie i spanie powinny być wzajemnie
  zsynchronizowane.
- Konkretne, praktyczne wskazania z tego źródła: pierwszy posiłek w ciągu
  ~2h od wstania; odstępy między posiłkami 3-4h (zapobiega spadkom cukru);
  kolacja przed ~20:00 (później = gorszy sen, mniejsze spalanie w spoczynku);
  nie ignorować sygnałów głodu (ignorowanie → zawroty głowy, rozdrażnienie,
  spadek koncentracji).
- **Wniosek dla V1:** regularność posiłków jest zasadna jako LEKKA kategoria
  bilansu (częstotliwość + odstępy + czy ostatni posiłek nie jest za późno),
  NIE jako liczenie kalorii — to już zakres G7 (Dieta), osobnego, większego
  modułu. Tu chodzi o wzorzec "czy jem regularnie", analogicznie do "czy
  śpię wystarczająco" — prosty sygnał przeciążenia/zaniedbania, nie plan
  żywieniowy.

### 6.4 Wniosek praktyczny — kierunek do potwierdzenia przez właściciela

Research wskazuje na: (a) dodanie `rrule.js` (CDN, ES5 UMD, analogicznie do
Trystero) jako silnika powtarzalności, (b) nowy model `ScheduleBlock`
(typ, czas, czas trwania, reguła powtarzania, opcjonalny tryb-kontekst)
zamiast płaskiego logowania start/stop jako GŁÓWNEGO sposobu wprowadzania
danych, (c) DayMode wyliczany z harmonogramu + manualny wyjątek na dni
nieplanowalne, (d) nowy typ bloku "Posiłek" z regularnością jako sygnałem
balansu. To ZMIANA STRATEGII/ARCHITEKTURY względem już wdrożonych G1/G2
(AGENTS.md §5: taka zmiana wymaga STOP i jawnej zgody właściciela przed
edycją ARCHITECTURE_MANIFEST.md/ROADMAP.md) — stąd decyzje proponowane do
potwierdzenia w rozmowie, nie wdrażane automatycznie.

## 7. UX/dostępność — czas, kategorie, nawigacja, timeline (2026-10-21)

Właściciel zgłosił feedback po G11: ręczne liczenie minut trwania z godziny
startu to "jakiś żart" (brak standardu godzina-start+godzina-koniec);
aktywność ogranicza się do sportu, mimo że research (RESEARCH_NOTES §3)
dał portfel 6 modułów życia w balansie; brak możliwości dodania własnej
aktywności; koncept górnego paska czasu wymaga przeprojektowania (punkt
"teraz" wyśrodkowany, tło-miarka przesuwa się, większe znaczniki dla
pełnych godzin / mniejsze co 10-15 min, "co dalej" jak w nawigacji
samochodowej zamiast kropek); menu powinno być dostępne też z ikony
hamburgera. Zbadano, zamiast zgadywać, co jest aktualnym standardem.

### 7.1 Wejście czasu: start+koniec vs start+trwanie

[SAP Fiori Design — Pickers usage](https://www.sap.com/design-system/fiori-design-android/v24-12/components/input-and-selection/pickers/usage):
zasada "użyj pickera dopasowanego do decyzji, którą podejmuje użytkownik" —
**duration picker** (przewijana lista wartości, podgląd sąsiednich) do
wyboru SAMEGO czasu trwania; **time picker** (zegar/tarcza, też klawiatura)
do wyboru KONKRETNEJ godziny. Nie ma gotowego wzorca "oblicz trwanie z
start+koniec" w tym źródle, ale to już dziś STANDARD w narzędziach
kalendarzowych (Google Calendar, Apple Calendar: zawsze start+koniec,
trwanie jest tylko wyświetlane, nigdy nie trzeba go samemu liczyć).
**Wniosek:** zamienić pole "czas trwania (min)" na **godzinę końca**
(`<input type="time">`) — przeglądarka mobilna i tak pokazuje natywny,
"graficzny" selektor (tarcza zegara / kółko przewijane na iOS/Android),
więc to jednocześnie odpowiada na żądanie "łatwiejszego, graficznego
ustawiania" bez pisania własnego komponentu od zera (REUSE-FIRST — to,
czego szuka właściciel, jest już wbudowane w `<input type="time">`,
tylko nie było wykorzystane, bo liczyliśmy czas trwania wprost).
Czas trwania w minutach zostaje jako WYLICZANA, read-only wartość.

### 7.2 Kategorie aktywności — portfel "life balance" + własna aktywność

Już w RESEARCH_NOTES §3 (2026-10-20) ustalono 6 modułów (praca, odpoczynek/
sen, aktywność/sport, kultura/rozrywka, relacje/społeczne, nauka/rozwój) +
WHO-5 — zaplanowane na G4, ale lista typów aktywności w G1/G11 (`ACTIVITY_TYPES`
w `activity.js`) wciąż ma tylko podtypy sportowe (spacer/bieganie/siłownia/
rozciąganie/inne) + "Posiłek" z G11. To realny deficyt — właściciel ma
rację, że portfel nie jest widoczny w logowaniu, tylko w planach na
przyszłość. **Wniosek:** rozszerzyć `ACTIVITY_TYPES` o kategorie z
pozostałych modułów (Społeczne, Kultura/Rozrywka, Nauka/Rozwój — "Praca"
i "Sen" mają już własne, dedykowane mechanizmy start/stop) ORAZ dodać
możliwość wpisania WŁASNEJ etykiety (custom) niezależnie od wybranej
kategorii — to nie wymaga żadnej nowej biblioteki, tylko rozszerzenia
istniejącego, już reuse-first zaprojektowanego mechanizmu.

### 7.3 Nawigacja: bottom bar + hamburger

[UX Planet — Bottom Tab Bar Navigation Design Best Practices](https://uxplanet.org/bottom-tab-bar-navigation-design-best-practices-48d46a3b0c36):
bottom tab bar jest odpowiedni dla **3-5 głównych opcji**; przy **6+**
standardem jest **hamburger + drawer** (boczne menu). Aplikacja ma już 5
zakładek (Dziś/Plan/Zadania/Przypomnienia/Tydzień/Czat — czyli **6** po
dodaniu Czatu w G9!) — to już przekracza rekomendowany zakres samego
bottom bara. **Wniosek:** potwierdza to prośbę właściciela — dodać ikonę
hamburgera (☰) w nagłówku, otwierającą te same pozycje w drawerze/liście
(nawigacja NIE duplikuje się jako dwa różne zestawy, tylko jest dostępna
dwiema drogami), a bottom bar można w kolejnym kroku ograniczyć do
rdzenia (Dziś/Plan/Tydzień), przenosząc resztę wyłącznie do hamburgera —
do decyzji przy wdrożeniu.

### 7.4 Timeline: wyśrodkowane "teraz" + miarka + "co dalej"

Nie znaleziono gotowej, małej (bez frameworka) biblioteki JS realizującej
DOKŁADNIE "poziomą miarkę czasu z wyśrodkowanym punktem teraz, przesuwające
się tło" — to wzorzec znany z edytorów wideo ("playhead ruler") i sprzętu
nawigacyjnego (GPS), nie ma go jako gotowego npm-pakietu wartego dodania
(ryzyko zależności dla czegoś, co jest głównie rysowaniem SVG — i tak
mielibyśmy to budować). [Oura — new app experience](https://ouraring.com/blog/new-oura-app-experience/):
nowy Oura "Today" ma oś czasu, do której można dopisywać tagi/aktywności i
"przeglądać, jak dzień się rozwinął" — potwierdza ogólny trend (timeline z
kontekstem aktywności), ale nie opisuje szczegółów miarki. **Wniosek:**
budujemy to SAMI w istniejącym `timeline.js` (już własny SVG, zero
zależności) — nie importujemy biblioteki, tylko przepisujemy rysowanie:
(a) oś przesuwa się tak, że "teraz" jest zawsze na środku; (b) większe
znaczniki co 60 min, mniejsze co 15 min; (c) pod paskiem — lista "Teraz" +
"Dalej" (1-2 kolejne zaplanowane bloki z harmonogramu G11, z opcją
rozwinięcia), zamiast samych kolorowych kropek u dołu. To bezpośrednio
wykorzystuje już istniejący model `ScheduleBlock`/`occurrencesForDate` z
G11 — dobry przykład, że G11 było właściwym fundamentem przed tym krokiem.

### 7.5 Dostępność (WCAG) — co faktycznie sprawdzono

Źródła o dedykowanych "duration pickerach" (Telerik/Kendo TimeDurationPicker,
PatternFly) wspierają klawiaturę i `aria-*`, ale nie dały uniwersalnej
listy wymagań WCAG dla tego typu pól — naywny `<input type="time">`
(wybrane rozwiązanie w §7.1) ma wsparcie dostępności WBUDOWANE przez
przeglądarkę (etykietowanie, klawiatura, czytniki ekranu) bezpłatnie, co
jest dodatkowym argumentem za tym wyborem względem budowania własnego
widgetu od zera.

### 7.6 Wniosek praktyczny — kierunek do potwierdzenia przez właściciela

(a) Zamiana "czas trwania" na "godzina końca" w formularzach aktywności i
harmonogramu (czas trwania wyliczany, nieedytowalny). (b) Rozszerzenie
`ACTIVITY_TYPES` o Społeczne/Kulturę/Rozrywkę/Naukę + pole własnej etykiety.
(c) Ikona hamburgera w nagłówku z pełną listą zakładek, bottom bar bez
zmian na razie (decyzja o jego okrojeniu odłożona). (d) Przebudowa
`timeline.js`: wyśrodkowane "teraz", miarka godzin/15-min, lista
Teraz/Dalej pod paskiem zamiast kropek. To zmiana w kilku warstwach UI
na raz (AGENTS.md §5: zmiana strategii) — stąd potwierdzenie przed
wdrożeniem, nie wdrażane automatycznie.

**Decyzja właściciela (2026-10-20):** najpierw prosty czat na żywo (G9,
Trystero), impulsy push w tle jako osobny GOAL (G10) później — nie teraz.
Jeśli dojdzie do G10: przekaźnik na darmowym tierze Cloudflare Workers.

**Przyjęte rozwiązanie (zaimplementowane w G2):** wspólna ścieżka działająca
na obu systemach — kliknięcie powiadomienia (jakiekolwiek) otwiera/fokusuje
appkę, appka pokazuje baner z kontekstowymi przyciskami. Przyciski na samym
powiadomieniu (`actions`) to tylko progresywne wzbogacenie dla Androida —
nie duplikujemy logiki, oba wywołania kończą w tym samym miejscu w kodzie

## 8. Głęboka analiza designu — oś czasu, plan, dni tygodnia (2026-10-21)

Feedback właściciela po użyciu G12: (1) zaplanowane bloki z "Plan" nie
pojawiają się WCALE na osi czasu, dopóki nie zostaną faktycznie wykonane —
oś rysuje tylko sen/pracę/aktywność z realnych wpisów (`day.sleep`,
`day.workBlocks`, `day.activities`), nie `scheduleBlocks`; (2) panel
"Teraz/Dalej" to czysty tekst, "słabe" wobec wzorców nawigacji; (3) lista
bloków w "Plan" nie sortuje się po godzinie — przy kilku pozycjach to
bałagan; (4) brak duplikowania bloku (np. "2. część pracy" po przerwie na
lunch trzeba wpisywać od zera); (5) wybór dni tygodnia (checkboxy) wygląda
przestarzale; (6) selektor `dayModeFilter` nie jest intuicyjny — nie jest
jasne z samego formularza, że to "warunkowa widoczność", a nie np. głośność/
kolor.

### 8.1 Nawigacja samochodowa — wzorzec "teraz vs dalej"

Źródła z realnymi opisami wizualnymi były ubogie (większość wyników
wyszukiwania to spam SEO, nie faktyczne case studies) — [artykuł o redesignie
Google Maps](https://www.gizchina.com/2024/02/11/google-maps-revolutionizes-navigation-with-a-stunning-redesign/)
potwierdza tylko ogólny kierunek: unoszące się karty z zaokrąglonymi
narożnikami, karta na dole ekranu z czasem dojazdu, rozwijana karta ze
szczegółami trasy — bez szczegółów o samym "teraz vs dalej". Reszta wniosków
oparta na ugruntowanym, powszechnie znanym wzorcu Google Maps/Waze/Apple
Maps (nie wymaga dodatkowego potwierdzania źródłem — to jeden z
najbardziej rozpoznawalnych wzorców UI na świecie): **duża, dominująca
karta z dużą ikoną + liczbą** dla "teraz" (np. wielka strzałka + odległość),
**mniejsza, przygaszona karta/wiersz poniżej** dla "dalej" (mniejsza ikona +
nazwa + odległość/czas) — hierarchia wizualna przez ROZMIAR i KONTRAST, nie
przez same słowa "Teraz"/"Dalej".

### 8.2 Wizualizacja wielu bloków z przerwami między nimi

[Structured — popularny iOS time-blocking planner](https://daveswift.com/structured/):
"czysta wizualna osia dnia, z kolorowymi blokami dla każdego zadania";
przerwy między blokami są PODŚWIETLANE jako wolna przestrzeń (nie puste
tło) — użytkownik "natychmiast zauważa przerwy w planie". To odpowiedź na
pytanie właściciela ("czy jest widoczna przerwa/odpoczynek") — przerwa nie
powinna być po prostu brakiem koloru, powinna mieć WŁASNY, delikatny
wizualny sygnał (np. jaśniejszy odcień tła segmentu, nie czarna dziura).

### 8.3 Zaplanowane vs wykonane — rozróżnienie wizualne

Żadne ze sprawdzonych źródeł nie opisało explicite rozróżnienia
"zaplanowane" vs "wykonane" na jednej osi (większość kalendarzy nie ma tego
problemu — Google Calendar pokazuje wszystko jako "zaplanowane", appki
fitness jak Samsung Health pokazują tylko "wykonane"). ControlBalance ma
OBA rodzaje danych naraz (harmonogram G11 + realne logowanie G1) — to
specyficzna potrzeba tego projektu, nie coś do skopiowania 1:1. Rozsądny,
samodzielny wniosek: zaplanowane bloki jako **wypełnienie z przerywaną
("dashed") obwódką / niższą opacity**, wykonane/trwające jako **pełne,
nasycone wypełnienie** — ten sam kod kolorów kategorii, różna "pewność"
wizualna (konwencja znana z Google Calendar — wydarzenia "tentative" są
jaśniejsze/przerywane).

### 8.4 Duplikowanie wpisu

Źródła o Google Calendar/TickTick/Notion Calendar w wyszukiwaniu były
zdominowane przez spam SEO (strony-pułapki pod frazy "duplicate calendar
event"), bez realnej treści. Mechanizm "duplikuj zdarzenie" jest jednak
standardową, dobrze znaną funkcją w Google Calendar, Outlook i Apple
Calendar (opcja w menu kontekstowym zdarzenia) — kopiuje wszystkie pola do
nowego wpisu, który user od razu edytuje (zwykle zmieniając tylko godzinę).
Dokładnie to, o co prosi właściciel: "skopiować, zmieniając jakieś dane, np.
godziny".

### 8.5 Wybór dni tygodnia — wzorzec "pigułek"

[Habit Tracker UI (studium projektowe)](https://contra.com/p/leqEL7AM-habit-tracker-ui)
i ugruntowany wzorzec z Apple Fitness/Google Fit/Duolingo: dni tygodnia jako
**rząd zaokrąglonych "pigułek"** (często jedna litera: P W Ś C P S N),
wybrany dzień = wypełniony/kontrastowy, niewybrany = obrys. To zamiennik
rzędu `<input type="checkbox">` z `<label>` — ten sam model danych
(`byweekday`), inna warstwa prezentacji (czysty CSS, zero zależności —
zgodne z AGENTS.md §2).

### 8.6 Czytelność `dayModeFilter`

Właściciel potwierdził (w rozmowie), że mechanizm jest sam w sobie
zrozumiały po wyjaśnieniu, ale **opis w formularzu nie prowadzi do tego
zrozumienia samodzielnie**. Rozwiązanie bez researchu zewnętrznego
(czysto UX-redakcyjne): jaśniejsza etykieta nad selektorem ("Pokazuj ten
blok:") + krótki podpis pod polem wyjaśniający warunkowość ("Domyślnie
widoczny każdego dnia — wybierz tryb, żeby pokazywać go tylko w
określone dni").

### 8.7 Wniosek praktyczny — kierunek do potwierdzenia przez właściciela

(a) Oś czasu rysuje też zaplanowane bloki z `scheduleBlocks` (nie tylko
realne wpisy) — stylem "tentative" (przerywana obwódka/niższa opacity),
przerwy między blokami jako delikatnie podświetlone wolne miejsce, nie
czarna dziura. (b) Panel "Teraz/Dalej" przebudowany na kartę w stylu
nawigacji — duża ikona + tekst dla "teraz", mniejsza/przygaszona dla
"dalej", hierarchia przez rozmiar/kontrast, nie tylko słowa. (c) Lista
bloków w "Plan" i "Zaplanowane na dziś" sortowane po godzinie startu — to
oczywista poprawka, nie wymaga decyzji właściciela. (d) Przycisk "Duplikuj"
na każdym bloku w "Plan" — kopiuje dane do formularza, użytkownik zmienia co
trzeba (najczęściej godziny) i zapisuje jako nowy blok. (e) Wybór dni
tygodnia jako rząd pigułek zamiast checkboxów. (f) Jaśniejsza etykieta +
podpis pod selektorem `dayModeFilter`. To zmiana w kilku warstwach UI na
raz (timeline.js, app.js, index.html, styles.css) — stąd potwierdzenie przed
wdrożeniem, nie wdrażane automatycznie (AGENTS.md §5).

## 9. Trzecia runda feedbacku: jasność edycji, standard podpowiedzi, kolory kategorii (2026-10-21)

Feedback właściciela po użyciu G13: (1) kliknięcie "Duplikuj" wypełnia
formularz, ale nic nie mówi, że to jest "duplikat do edycji" — brak banera
"edytujesz", brak jasnych przycisków Zapisz/Usuń, brak wizualnego
wyróżnienia (np. szare tło na czas edycji); (2) wejście w pierwszy
utworzony blok, żeby zmienić dni tygodnia na weekendowe, nie było
intuicyjne — bo nie ma faktycznej edycji "w miejscu", jest tylko duplikat;
(3) podpis-wyjaśnienie pod `dayModeFilter` (z G13) jest dobrym wzorcem i
powinien być STANDARDEM w całej appce, nie wyjątkiem dla jednego pola; (4)
obawa o kolory: jeśli powstanie kilka bloków, czy oś czasu będzie
monochromatyczna (`timeline.js` koloruje dziś TYLKO po `kind`, nie po
`activityType` — więc faktycznie "Siłownia", "Kultura" i "Nauka" jako
bloki `kind:'activity'` wszystkie wyszłyby tym samym zielonym kolorem).

### 9.1 Jednoznaczność trybu edycji — GitHub Primer (design system)

[GitHub Primer, wzorce "Edit"](https://primer.style/product/scenario-patterns/edit) —
dojrzały, publicznie dokumentowany system projektowy, konkretne reguły:
- Każdy spust edycji oznaczony ikoną (np. ✏️) + nazwą celu ("Edytuj: Praca").
- **Tylko jeden edytor otwarty naraz**, jeśli strona ma wiele edytowalnych
  elementów (dokładnie problem właściciela — wejście w "pierwszy blok" bez
  pewności, co jest aktualnie w edycji).
- Fokus przenosi się automatycznie do pola przy otwarciu edycji, wraca do
  przycisku przy zamknięciu.
- **Zapisz jest zawsze jawny** (nie auto-save) — nazwany CZASOWNIKIEM +
  obiektem, np. "Zapisz zmiany", nigdy gołe "OK"/"Zatwierdź".
- **Anuluj jest ZAWSZE widoczny**, przywraca pierwotną wartość (Escape też
  anuluje).
- Potwierdzona treść po zapisie jest własnym dowodem sukcesu (zaktualizowany
  widok) — dodatkowy komunikat tylko gdy zmiana nie jest widoczna na stronie.

### 9.2 Kolory jako kategorie — przewodnik Google Calendar

[Przewodnik po kolorach Google Calendar](https://nocal.app/help/google-calendar/color-code-meaning-guide):
11 nazwanych kolorów (Tomato, Flamingo, Tangerine, Banana, Sage, Basil,
Peacock, Blueberry, Lavender, Grape, Graphite), **bez wbudowanego
znaczenia — znaczenie nadaje użytkownik**. Kluczowe zasady: **koduj JEDEN
wymiar** (tu: typ aktywności, nie np. nastrój i typ naraz — inaczej system
jest nie do utrzymania); **domyślny kolor na poziomie kategorii**, z
możliwością nadpisania pojedynczego wpisu; **ogranicz liczbę znaczeń do
3-5** (u nas: 4 `kind` + do 8 `activityType` — więcej niż rekomendowane 3-5,
ale to twarde dane z już zatwierdzonego portfela 6 modułów, nie coś do
zmiany teraz). Przykładowe mapowanie z przewodnika: Tomato = głęboki fokus,
Sage = przerwy/aktywność — potwierdza intuicję, że "odpoczynek/aktywność"
i "praca" powinny być wizualnie przeciwstawne (ciepłe vs chłodne/stonowane).

### 9.3 Wniosek praktyczny — kierunek do potwierdzenia przez właściciela

(a) **Jasny tryb edycji/duplikatu**: baner nad formularzem Planu (np.
"✏️ Edytujesz kopię: <etykieta>" / "✏️ Edytujesz: <etykieta>"), subtelne
tło formularza w tym stanie, przycisk Zapisz nazwany czasownikiem+celem
("Zapisz duplikat" / "Zapisz zmiany"), zawsze widoczny "Anuluj" (czyści
formularz i wraca do stanu "nowy blok"). (b) **Faktyczna edycja w miejscu**
— obok "Duplikuj" dodać "Edytuj" (ten sam formularz, ale Zapisz
NADPISUJE istniejący blok, nie tworzy nowego) — odpowiedź na drugi problem
właściciela (zmiana dni na weekendowe w istniejącym blocku, nie przez
tworzenie kopii). To odwraca wcześniejszą decyzję "edycja bloków świadomie
poza zakresem" z G11/G12 (ARCHITECTURE_MANIFEST §7f/§7g) — stąd wymaga
jawnego potwierdzenia, nie jest robione automatycznie. (c) **Podpis-wzorzec
jako standard** — krótki, wyciszony tekst pod polem, które nie jest
samo-wyjaśniające się, zastosowany konsekwentnie (nie tylko `dayModeFilter`,
też np. pigułki dni tygodnia: "Wybierz dni, w które blok się powtarza").
(d) **Paleta kolorów per `activityType`** — osobny kolor dla każdej z 8
kategorii aktywności (zamiast jednego zielonego dla `kind:'activity'`),
`kind` (sleep/work/meal) zostaje bez zmian (już rozróżnialne). Kolorowa
"pigułka"/kropka przy pozycji na liście w "Plan" i "Dziś" + w osi czasu —
jeden kod kolorów w całej appce. To zmiana w kilku warstwach (`activity.js`
nowy eksport palety, `timeline.js`, `app.js`, `index.html`/`styles.css`) —
stąd potwierdzenie przed wdrożeniem (AGENTS.md §5).

## 10. Czy "osobna aplikacja" (TWA) rozwiązuje problem backupu danych przy
zmianie telefonu? (2026-10-21)

Właściciel zapytał, czy ControlBalance powinien być osobną aplikacją
korzystającą z Chrome (Trusted Web Activity w Google Play), skoro zwykły
transfer Android/Google (Bluetooth/kabel/konto Google przy konfiguracji
nowego telefonu) nie gwarantuje przeniesienia IndexedDB appki (patrz
dyskusja w czacie, 2026-10-21) — to zmiana strategii platformy, więc
wymaga fazy teorii przed jakąkolwiek decyzją.

**Ustalenia:**
- **[Trusted Web Activity (TWA)](https://web.dev/using-a-pwa-in-your-android-app/?hl=en)** —
  oficjalny mechanizm Google na spakowanie PWA jako aplikacji w Google Play
  (ikonka, bez paska adresu, obecność w sklepie), budowany narzędziem
  [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) (aktywnie
  utrzymywane, GoogleChromeLabs) lub graficznie przez PWABuilder. Wymaga
  Digital Asset Links (`assetlinks.json`) i publikacji w Play (nawet jako
  zamknięty test).
- **Kluczowe ustalenie (wprost z oficjalnej dokumentacji web.dev):** TWA
  **"shares storage with the browser"** — dane strony (w tym IndexedDB)
  żyją w TYM SAMYM miejscu co w zwykłym Chrome, nie w osobnym katalogu
  danych "aplikacji". To świadoma cecha (ciągłość logowania między appką a
  przeglądarką), ale ma efekt uboczny: **TWA NIE izoluje danych w sposób,
  który Android mógłby osobno zbackupować przez swój mechanizm Auto
  Backup** (ten mechanizm backupuje `/data/data/<package>/`, a storage
  strony w TWA nie jest tam, tylko we współdzielonym storage Chrome).
- **Wniosek:** TWA rozwiązuje DYSTRYBUCJĘ (obecność w Google Play, ikonka,
  branding), NIE rozwiązuje PRZENOŚNOŚCI DANYCH przy zmianie telefonu —
  to dwa osobne problemy, łatwe do pomylenia.
- **Co faktycznie rozwiązuje problem przenośności danych:**
  1. **Capacitor** (natywny wrapper) — już zaplanowany w Architecture
     Manifest §3 jako ścieżka V2 "gdy potrzebne głębsze API systemowe".
     Własny WebView = własny katalog danych aplikacji = kwalifikuje się
     do Android Auto Backup. Duży koszt wdrożenia (osobny toolchain,
     build, publikacja) — sensowny, gdy POTRZEBNY z innego powodu (np.
     niezawodniejsze przypomnienia w tle, już udokumentowane ryzyko V1),
     nie tylko dla samego backupu.
  2. **G15 (eksport/import)** — już zaplanowany, tani, rozwiązuje
     dokładnie ten scenariusz ręcznie (plik JSON ze starego na nowy
     telefon), bez żadnego z powyższych kosztów.
  3. **G5 (konto w chmurze)** — już zaplanowany, docelowe, pełne
     rozwiązanie (dane niezależne od telefonu).
- **Rekomendacja:** NIE podciągać TWA/Capacitor teraz tylko dla backupu —
  G15 rozwiązuje ten konkretny problem taniej i szybciej. Capacitor zostaje
  tematem V2, oceniany razem z potrzebą głębszych API systemowych (np.
  przy G10/G6), nie w oderwaniu od niej.

## 11. G3 — ModuleRegistry: kontrakt modułu (faza teorii, 2026-10-21)

Kontekst zmiany kolejności: właściciel doprecyzował realny plan testowania
(P52 → własny telefon → kilka telefonów → dopiero wtedy ewentualny
serwer), co odsuwa sens G9/G10 w czas. G3 (ModuleRegistry) nie zależy od
liczby urządzeń, więc staje się następnym krokiem zamiast G10. Poniżej
faza teorii PRZED pisaniem kodu (EXECUTION_POLICY §2) — co dokładnie ma
być "kontraktem modułu", żeby ekstrakcja istniejących modułów (Sen, Praca,
Aktywność, Zadania, Przypomnienia) i przyszłych (Dieta w G7, potencjalnie
zewnętrzne w dalekiej przyszłości — §7m Architecture Manifest) odbyła się
raz, bez przebudowy przy G7.

### Stan obecny (zweryfikowany w kodzie, nie zgadywany)

Każdy "moduł" domenowy (`sleep.js`, `work.js`, `activity.js`, `tasks.js`)
ma dziś WSPÓLNY, ale NIEFORMALNY kształt:
- własny plik w `src/`, własne funkcje eksportowane (reuse-first, §8.3
  Architecture Manifest już to wymusza nieformalnie);
- czyta/pisze przez `DataStore` (`getDay`/`saveDay`) — poza
  udokumentowanym wyjątkiem `sleep.js`/`work.js` (stan "trwa teraz" w
  `localStorage`, zarejestrowane jako zadanie PRZED G5);
- `app.js` (1513 linii) ręcznie importuje i "okablowuje" każdy moduł do
  UI — rejestracja jest w głowie programisty, nie w kodzie. To jest
  dokładnie to, co ModuleRegistry ma zformalizować.

### Proponowany kontrakt (manifest modułu)

Każdy moduł eksportuje jeden obiekt `moduleManifest` (nazwa robocza) z
polami:
- `key` (string, unikalny identyfikator — np. `"sleep"`, `"diet"`)
- `label`, `icon` — do UI (nav, listy, kolory)
- `dataShape` — opis pola(-ów) w `DaySummary`, które moduł posiada
  (dziś: `day.sleep`, `day.activities`, itd.) — czysto deklaratywne, do
  dokumentacji/walidacji, NIE osobny silnik schematów (REUSE-FIRST — bez
  dodawania zależności typu zod/ajv w V1)
- `render(container, day, ctx)` — funkcja rysująca sekcję modułu na
  widoku "Dziś" (zastępuje dzisiejsze ręczne wywołania w `renderToday()`)
- `weeklySummary(days)` *(opcjonalne)* — wkład modułu do bilansu
  tygodniowego (dziś zakodowane na sztywno w `dashboard.js`/
  `WEEK_PORTFOLIO_ROWS`)
- `decisionRules` *(opcjonalne)* — reguły do zarejestrowania w
  `DecisionEngine` (dziś część reguł jest wpisana wprost w `reminders.js`)
- `monetization: 'built-in' | 'free-external' | 'paid-external'`
  *(opcjonalne, domyślnie `'built-in'`)* — pole deklarowane JUŻ TERAZ, nie
  używane jeszcze nigdzie w logice, wyłącznie po to, żeby kontrakt nie
  zamykał drogi na moduły zewnętrzne (decyzja właściciela 2026-10-21,
  Architecture Manifest §7m) — unikamy przebudowy manifestu przy G7/później

`ModuleRegistry` to prosty obiekt (`src/moduleRegistry.js`): tablica
zarejestrowanych manifestów + funkcje `renderAllModules(container, day)`,
`weeklySummaryAll(days)` — iterujące po module.* zamiast ręcznych wywołań
w `app.js`. Rejestracja modułów wbudowanych to JEDNA lista importów w
nowym pliku `src/modules/index.js` (jawna, czytelna — nie "magiczne"
auto-discovery, zgodne z REUSE-FIRST/prostotą V1).

### Co NIE wchodzi w zakres G3 (świadomie odłożone)

- Dynamiczne ładowanie modułów w runtime (lazy `import()` per moduł) —
  V1 ma zero build stepu, więc to nie przynosi dziś korzyści (wszystkie
  moduły i tak trafiają do tego samego bundla plików). Odłożone do
  momentu, aż liczba modułów realnie zacznie obciążać czas ładowania.
- Sandboxing/izolacja modułu zewnętrznego (bezpieczeństwo, gdyby kiedyś
  faktycznie pojawił się kod od zewnętrznego twórcy) — przedwczesne przed
  jakimkolwiek realnym modułem zewnętrznym.
- Migracja `sleep.js`/`work.js` z `localStorage` do `DataStore` — osobne,
  już zarejestrowane zadanie PRZED G5, niezależne od G3 (ale naturalny
  moment, żeby zrobić je PRZY OKAZJI ekstrakcji tych modułów w G3, skoro
  i tak dotykamy tych plików).

### Rozstrzygnięcie zakresu (2026-10-22)

Pytanie z fazy teorii — czy G3 obejmuje wszystkie 4 dzisiejsze moduły
naraz, czy zaczynamy od 1-2 jako dowodu słuszności kontraktu — rozstrzygnięte
przez właściciela (AskUserQuestion): **wszystkie 4 naraz** (Sen, Praca,
Aktywność, Zadania). Zaimplementowane i przetestowane — patrz Architecture
Manifest §7o, ROADMAP "ZREALIZOWANE GOALE" G3, TEST_CHECKLIST.md G3.

## 12. Zadania: prawdziwy problem po Hybrydzie (faza teorii, 2026-10-22)

### Zgłoszenie właściciela

Po wdrożeniu "Hybrydy Zadania↔Plan" (opcjonalna godzina + punkt na osi
czasu, §7p) właściciel ocenił rozwiązanie jako **"bez sensu"**: realny
problem nie był brak godziny, tylko to, że zadanie da się dodać WYŁĄCZNIE
na dziś. Prośba: sprawdzić, jak ten (dobrze znany) problem rozwiązują
istniejące aplikacje, i udokumentować optymalne połączenie, zanim
cokolwiek zmienimy w kodzie.

### Diagnoza w kodzie ControlBalance (dlaczego to nie jest tylko brak UI)

`day.tasks` (patrz `src/datastore.js#emptyDay()`) żyje WEWNĄTRZ dokumentu
pojedynczego dnia w IndexedDB (`STORE_DAYS`, klucz = data). Zadanie jest
więc strukturalnie częścią jednego dnia — nie ma osobnego bytu "Task" z
własnym polem daty, które dałoby się odpytać z dowolnego dnia. To inaczej
niż `ScheduleBlock` (Plan), który ma WŁASNY store i własną datę/rrule
(`src/schedule.js`), niezależny od konkretnego dnia. Dlatego "dodaj
zadanie na jutro" albo "zadanie co tydzień" nie da się zrobić bez zmiany
MODELU DANYCH, nie tylko formularza — właściciel trafił w realne
ograniczenie architektury, nie kosmetyczny brak.

### Jak to rozwiązują istniejące aplikacje (przegląd)

| Aplikacja | Data/godzina zadania | Zadanie na przyszłość / cykliczne | Relacja do kalendarza/planu |
|---|---|---|---|
| **Google Tasks + Calendar** ([tasksboard.com](https://tasksboard.com/blog/google-tasks-calendar-integration)) | Due date to TYLKO dzień (bez godziny) — Tasks API "stores only the due day"; godzina to już osobny obiekt: wydarzenie kalendarza. | Task ma własną datę, niezależną od dnia, w którym go stworzono — widoczny na liście zawsze, na kalendarzu tylko w dniu due date, jako wpis całodniowy. Powtarzalność: daily/weekly/monthly/yearly, każde wystąpienie osobno na kalendarzu, ukończenie jednego przesuwa na kolejne. | Zadanie i wydarzenie to DWA różne obiekty; połączenie wyłącznie wizualne (oba renderowane w tym samym widoku tygodnia), bez automatycznej konwersji. |
| **Things 3** ([macstories.net](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)) | **Start date** (kiedy task ma się pojawić w "Dziś") i **Deadline** (twardy termin) to DWA osobne pola. Przypomnienie-o-godzinie to trzecie, niezależne pole. | "Anytime" = zadania bez daty, dostępne zawsze. "Someday" = świadomy backlog, bez zobowiązania do daty. "Upcoming" = zadania z datą w przyszłości, pogrupowane po dniu/tygodniu/miesiącu. Brak wbudowanej cykliczności opisanej w recenzji (jest w appce, ale osobno). | Wydarzenia systemowego kalendarza są TYLKO wyświetlane nad listą zadań danego dnia (inny kolor), nie da się ich edytować z Things — zero konwersji zadanie↔wydarzenie. |
| **TickTick** ([clickup.com](https://clickup.com/learn/topic/task-management/tools/ticktick/)) | Zadanie może mieć datę, datę+godzinę, albo nic — ustawiane też językiem naturalnym ("w czwartek o 10"). | Cykliczność przez parser języka naturalnego (dokładny format nieudokumentowany publicznie). Osobna, prostsza funkcja "Habits" (codziennie/co tydzień + licznik serii) — INNY model danych niż zadania. | Zadania i wydarzenia kalendarza (w tym zewnętrzne: Google/Outlook/Apple) renderowane RAZEM w jednym widoku kalendarza; przeciągnięcie zadania na slot czasowy "blokuje" dzień, ale nie jest jasne, czy to zapisuje czas NA zadaniu, czy tworzy osobny wpis. |
| **Sunsama** ([reclaim.ai/blog](https://reclaim.ai/blog/sunsama-vs-reclaim)) | Czas bloku to zawsze RĘCZNA decyzja właściciela kalendarza — "roughly at" tylko pomaga sortować, nie jest twardym zobowiązaniem. | Zadania cykliczne WRACAJĄ na listę (nowa instancja), ale user i tak planuje je ręcznie każdego dnia. Niedokończone zadania nie przesuwają się same — jest rytuał "Daily Shutdown" (świadome zamknięcie dnia), zgodny z filozofią "planowanie = akt uwagi", nie automat. | Zadanie staje się wpisem w kalendarzu Google/Outlook DOPIERO gdy user je "timeboxuje" — explicit, jednokierunkowa konwersja na żądanie. |
| **Reclaim.ai** ([reclaim.ai/blog](https://reclaim.ai/blog/sunsama-vs-reclaim)) | Automatyczne — algorytm sam znajduje wolny slot wg priorytetu (P1–P4), czasu trwania i terminu. | Zadania/"Habits" z regułami (okna czasowe, priorytet) są SAME przestawiane przy konflikcie, chyba że user je "zablokuje" na stałe miejsce. | Zadanie to "AI event" — w pełni scalone z kalendarzem, system je przesuwa; zwykłe wydarzenie nigdy nie jest ruszane przez algorytm. |

### Wnioski (wspólne wzorce mimo różnych filozofii)

1. **Nikt nie trzyma zadania jako part jednego dnia.** Każda z powyższych
   aplikacji ma zadanie jako NIEZALEŻNY byt z własnym polem daty (lub
   brakiem daty = "zawsze dostępne"/"someday"), niezależnie od tego, w
   jakim dniu je utworzono. To jest DOKŁADNIE to, czego ControlBalance dziś
   nie ma — i jest to zmiana modelu danych, nie tylko UI.
2. **Data i godzina to dwa osobne, opcjonalne pola** (nie jedno łączne
   "kiedy") — wzorzec widoczny u wszystkich: Google (due day vs. event
   time), Things (start date / deadline / reminder-godzina to TRZY
   różne pola), TickTick (data, data+godzina, albo nic).
3. **Konwersja zadanie→blok czasowy jest zawsze JEDNOKIERUNKOWA i
   albo w pełni ręczna (Sunsama, częściowo Things/TickTick), albo w
   pełni automatyczna (Reclaim)** — nikt nie robi "pół-automatu" bez
   jawnej zgody użytkownika na dany tryb. To pasuje do inwariantu
   ControlBalance (§8.5: żadna decyzja "co zasugerować" nie jest
   zakodowana poza `DecisionEngine`) — gdyby kiedyś pojawił się
   auto-scheduling zadań, to też powinno przejść przez `DecisionEngine`,
   nie przez ad-hoc logikę w `app.js`.
4. **Cykliczność zadań to ZAWSZE osobny, prostszy mechanizm niż
   pełne `rrule` wydarzeń** (Google: 4 stałe opcje; TickTick: parser
   języka naturalnego; Sunsama/Reclaim: zadanie po prostu "wraca" na
   listę). Nikt nie każe zadaniu dzielić silnika powtarzalności z
   kalendarzem — to zgadza się z wcześniejszą decyzją (Hybryda, §7p),
   żeby NIE ciągnąć zadań do pełnego `ScheduleBlock`/`rrule`.
5. **"Someday"/backlog (Things) i priorytety (Reclaim) to dodatkowy,
   niezależny wymiar**, nie zastępują daty — osobna warstwa, do
   rozważenia OSOBNO, nie teraz.

### Rekomendacja kierunku (do decyzji właściciela, NIE zaimplementowane)

Rdzeń problemu: wydzielić Zadania z `day.tasks` (część dokumentu dnia) do
**własnego store'u**, analogicznie do `ScheduleBlock` (`src/schedule.js`),
z polami: `id`, `title`, `date` (dzień, do którego należy — niekoniecznie
"dziś"), `time?` (opcjonalna godzina — zostaje z Hybrydy, §7p),
`recurrence?` (prosty wzorzec: brak / codziennie / co tydzień w wybrane
dni — PROSTSZY niż `rrule` Planu, zgodnie z wnioskiem 4 powyżej), `done`,
`priority`. Lista "Zadania dziś" renderuje się jako zapytanie "wszystkie
zadania z `date === dziś` LUB bez daty (Anytime, wzorem Things) LUB
wystąpienie reguły powtarzalności na dziś" — zamiast dzisiejszego
`day.tasks`.

To wymaga zmiany `ARCHITECTURE_MANIFEST.md` (nowy, niezależny store —
analogiczny status do `ScheduleBlock`) i jest realną zmianą strategii wg
`AGENTS.md` §5 Owner Gate — **świadomie NIE ruszane bez decyzji
właściciela**. Trzy konkretne warianty do wyboru:

1. **Minimalne rozszerzenie**: zadanie dostaje tylko `date` (dowolny
   przyszły dzień, nie tylko dziś) — bez cykliczności. Najmniejsza zmiana,
   rozwiązuje dokładnie zgłoszony problem ("mogę dać tylko na dziś").
2. **Pełny model wzorem badania powyżej**: `date` + prosta cykliczność +
   `Anytime`/bez daty (jak Things) — większy zakres, ale zamyka temat
   zadań na dłużej, zamiast wracać do niego po raz trzeci.
3. **Zostaw na razie, wróć przy G7**: zadania wiążą się z zakupami/dietą
   (G7 w kolejce), więc model zadań i tak prawdopodobnie będzie trzeba
   poszerzyć przy tamtej okazji — można połączyć oba wysiłki.

Źródła: [Google Tasks + Calendar integration](https://tasksboard.com/blog/google-tasks-calendar-integration),
[Things 3 review — macstories.net](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/),
[TickTick review — ClickUp](https://clickup.com/learn/topic/task-management/tools/ticktick/),
[Sunsama vs Reclaim — reclaim.ai blog](https://reclaim.ai/blog/sunsama-vs-reclaim).

## 13. Czytelność i format czasu — holistyczna faza teorii (2026-10-22)

### Zgłoszenie właściciela

Po kilku rundach PUNKTOWYCH poprawek UX (symetria siatki, kolory, pierścienie
— §7n) właściciel zgłosił, że to podejście jest niewystarczające: czcionka
nie zawsze jest czytelna, dwa osobne pola godz/min "nie zdają egzaminu",
a czas jest pokazywany wszędzie inaczej (godzina:minuta, od-do, "o której").
Wyraźne zastrzeżenie: **nie zgadywać** czcionek/układów — sprawdzić, co na
ten temat mówią badania i standardy z całego świata, i zaprojektować to
HOLISTYCZNIE dla całej aplikacji, nie kolejną punktową łatką.

### Audyt obecnego stanu (fakty z kodu, nie opinia)

**Fragmentacja rozmiarów czcionki** — `styles.css` używa dziś **~19 różnych
wartości `font-size`** bez nazwanych ról: 10.5px, 11px, 12px, 12.5px, 13px,
13.5px, 14px, 14.5px, 15px, 17px, 18px, 19px, 22px(brak), 26px, 28px, 30px —
żadna nie ma przypisanej "roli" (np. "to zawsze etykieta", "to zawsze
wartość statystyki"), więc podobne elementy UI kończą z losowo różnymi
rozmiarami.

**Kontrast `--muted` (szary tekst pomocniczy, używany m.in. w `.meta` —
czasy, czasy trwania, etykiety powtarzalności) policzony wg wzoru WCAG:**
- jasny motyw: `#6B6F8A` na `#F6F4EF` → **4.48:1** — **PONIŻEJ** progu AA
  dla zwykłego tekstu (4.5:1). To jest MIERZALNA przyczyna "czcionka nie
  zawsze czytelna", nie subiektywne wrażenie.
- ciemny motyw: `#8D91AD` na `#15161F` → 5.82:1 — przechodzi AA.

**Format czasu — znalezione w kodzie DOKŁADNIE te niespójne warianty:**
| Miejsce | Format | Przykład |
|---|---|---|
| Lista "Zaplanowane na dziś" | `HH:MM · N min` | `14:00 · 45 min` |
| Lista bloków Planu | `HH:MM, N min · opis` | `14:00, 45 min · co tydzień: pon` |
| Podgląd czasu trwania (tworzenie bloku) | `Xh Ymin` (bez spacji) | `1h 45min` |
| `formatHoursMin()` (statystyki dnia/tygodnia) | `X godz Y min` (pełne słowa) | `1 godz 15 min` |
| Średnia snu (tydzień) | liczba dziesiętna + `h` | `śr. 7.5h/dzień` |
| Zadanie z godziną | goły `HH:MM` bez jednostki/przedrostka | `14:30` |

Sześć różnych konwencji dla tego samego pojęcia (czas/czas trwania) w
jednej aplikacji. To dokładnie odpowiada temu, co zgłosił właściciel.

### Co mówią badania i standardy (nie zgadywanie — źródła)

**Rozmiar i czytelność tekstu:**
- Oficjalna tabela Apple Human Interface Guidelines ([developer.apple.com/design/human-interface-guidelines/typography](https://developer.apple.com/design/human-interface-guidelines/typography)):
  cały system iOS/iPadOS opiera się na **11 NAZWANYCH stylach** (Large
  Title, Title 1-3, Headline, Body, Callout, Subhead, Footnote, Caption
  1-2), każdy z jednym, stałym rozmiarem/leading/wagą — NIE na dowolnych
  pikselach dobieranych ad hoc per ekran. Domyślne rozmiary (skala
  "Large"): Large Title 34pt, Title 1 28pt, Title 2 22pt, Title 3 20pt,
  Headline/Body 17pt, Callout 16pt, Subhead 15pt, Footnote 13pt,
  Caption 1 12pt, Caption 2 11pt. Leading (interlinia) to ok. **1.2–1.4×**
  rozmiaru czcionki dla tekstu UI (nie 1.5× — to częsty mit, patrz niżej).
- WCAG 2.1, kryterium 1.4.12 (Text Spacing) — często błędnie cytowane
  jako "ustaw interlinię na 1.5×". W rzeczywistości kryterium mówi: UI
  MUSI pozostać użyteczne, GDY użytkownik SAM narzuci interlinię 1.5×,
  odstęp między akapitami 2×, odstęp liter 0.12× przez własny arkusz
  stylów — to wymóg ODPORNOŚCI na zmianę, nie nakaz domyślnej wartości.
  Zweryfikowane przez [Digital NSW (rządowy design system, Australia)](https://www.digital.nsw.gov.au/delivery/accessibility-and-inclusivity-toolkit/design/typography)
  i [kittl.com, mobile typography + WCAG](https://www.kittl.com/blogs/mobile-first-typography-wcag-standards-fnt/).
  Kontrast: **4.5:1 min. dla zwykłego tekstu (AA), 3:1 dla dużego tekstu
  (>18pt lub >14pt bold)**, 7:1 (AAA) — to NIE jest odporność, to twardy
  próg dla widoczności tekstu, i to właśnie na nim `--muted` (4.48:1)
  dziś ledwo nie przechodzi.
- Praktyczne minimum body-text na telefonie: **16px**, poniżej wymusza
  pinch-zoom (konflikt z WCAG 1.4.4) — [kittl.com](https://www.kittl.com/blogs/mobile-first-typography-wcag-standards-fnt/).

**Cyfry/liczby (bezpośrednio odpowiada na "2 bloki czasowe nie zdają
egzaminu" — problem wyrównania/skakania liczb):**
- `font-variant-numeric: tabular-nums` — natywna właściwość CSS (wsparta
  we wszystkich głównych przeglądarkach, [webreference.com](https://webreference.com/css/properties/font-variant-numeric/)):
  wymusza stałą szerokość cyfr, żeby liczby w kolumnie/liście/zegarze NIE
  "skakały" przy zmianie wartości. **Inter (czcionka już używana w
  ControlBalance) wspiera tę cechę natywnie** (`tnum`,
  [potwierdzone w PR Blendera](https://projects.blender.org/blender/blender/pulls/112795))
  — REUSE-FIRST: zero nowej zależności, jedna linijka CSS.
- Analiza typografii zegara iOS ([pimpmytype.com](https://pimpmytype.com/ios-clock/)):
  cyfry "liniowe" (lining, na wysokości wersalików) są właściwym wyborem
  dla UI i wyświetlaczy czasu — cyfry starostylowe (zróżnicowana
  wysokość) dobre są do biegłego tekstu, nie do danych.
- Konkretna rekomendacja implementacyjna ([seyfeddin.synaps.media](https://seyfeddin.synaps.media/writing/tabular-numbers-in-ios)):
  `tabular-nums` powinien być domyślny dla KAŻDEJ liczby, która się
  zmienia lub ma być porównywana w kolumnie: liczniki, ceny, wyniki,
  statystyki na żywo — dokładnie przypadek "Teraz/Dalej", pierścieni
  tygodniowych, porównania tydzień/miesiąc w ControlBalance.

**Niespójność formatu czasu w JEDNEJ aplikacji — potwierdzone realnym
zgłoszeniem użytkowników, nie teorią:**
- Wątek społeczności Toggl Track ([community.toggl.com](https://community.toggl.com/t/times-format-hhss-vs-x-x-hours/5001)):
  użytkowniczka zgłasza DOKŁADNIE ten sam problem co właściciel —
  appka miesza `hh:mm` i liczbę dziesiętną godzin w różnych widokach i
  prosi o JEDEN spójny format w całej aplikacji. Nie jest to więc
  hipotetyczne ryzyko — to udokumentowany, powtarzalny błąd projektowy
  w kategorii aplikacji "czas/zadania".

**Uczciwa luka w badaniu:** właściciel prosił wcześniej o inspirację
spoza Zachodu (Azja, niszowe platformy europejskie). W tej turze
research nie znalazł wiarygodnego, konkretnego materiału o azjatyckich
systemach projektowych pod kątem typografii/formatu czasu (próby
znalezienia np. koreańskiego Toss Design System zwróciły głównie
niskiej jakości wyniki) — zamiast zgadywać, zgłaszam to wprost: jeśli
właściciel chce, można to dogłębniej zbadać osobno, ale rekomendacja
niżej NIE opiera się na niepotwierdzonych źródłach z tego obszaru.

### Rekomendacja (do decyzji właściciela, NIE zaimplementowane)

**A. Nazwany, ograniczony system typograficzny** (wzorem Apple HIG, nie
dowolne piksele) — zamiast ~19 rozmiarów, ok. 7-8 nazwanych ról jako
zmienne CSS (np. `--text-display`, `--text-title`, `--text-headline`,
`--text-body`, `--text-callout`, `--text-caption`, `--text-micro`),
każda z ustalonym `font-size` + `line-height` + `font-weight`, używana
WSZĘDZIE zamiast lokalnych wartości per-selektor.

**B. Naprawa kontrastu `--muted`** — podniesienie do progu ≥4.5:1 w
jasnym motywie (konkretna nowa wartość do ustalenia przy implementacji,
np. przyciemnienie o 1-2 stopnie), zachowując charakter koloru.

**C. `font-variant-numeric: tabular-nums` globalnie dla liczb** — na
klasach używanych do czasu/statystyk/liczników (`.meta`, wartości
pierścieni, porównania tydzień/miesiąc, "Teraz/Dalej").

**D. JEDEN format na KAŻDE znaczenie czasu** (zamiast 6 wariantów):
- **Punkt w czasie** (konkretna godzina, np. zadanie, "o której"):
  `HH:MM` (24h, zera wiodące) — bez dopisków, cyfry tabularne.
- **Zakres** (od-do bloku): `HH:MM–HH:MM` (en dash `–`, NIE "od ... do
  ...", NIE przecinek) — jeden znak rozdzielający, jedna konwencja.
- **Czas trwania** (długość, bez zakotwiczenia w zegarze):
  `formatHoursMin()` WSZĘDZIE (np. "1 godz 15 min" / "45 min") —
  dziś istnieje, ale nie jest używana konsekwentnie; usunąć ad hoc
  warianty (`Xh Ymin`, goły `N min`).
- **Średnia/zagregowana statystyka** (szum pojedynczej minuty nieistotny):
  liczba dziesiętna + jednostka, np. "7,5h/dzień" — **przecinek, nie
  kropka** (polska lokalizacja), jedyny uzasadniony wyjątek od reguły
  godz+min, bo tu liczy się trend, nie precyzja co do minuty.

**Zakres zmiany:** to dotyka `styles.css` (globalnie) oraz wszystkich
miejsc renderujących czas w `app.js`/`dashboard.js`/`schedule.js`/
`tasks.js`/`timeline.js` — zmiana PRZEKROJOWA, nie jeden plik. Zgodnie
z AGENTS.md §5 (zmiana obejmująca całą aplikację) — przedstawiona tu do
decyzji właściciela przed dotknięciem kodu.

## 14. G7 — Dieta i Zakupy: faza teorii (2026-10-22)

Zakres z backlogu (ROADMAP.md): kalorie, planer posiłków dopasowany do
profilu smakowego i celu, integracja z gazetkami sklepów (Biedronka,
Lidl itd.), plan zakupów na kilka dni, przepisy. Duży moduł — faza teorii
wymagana (Execution Policy §3: dane kaloryczne, algorytm planowania,
potencjalna integracja zewnętrzna — nie "oczywisty kod UI").

### 14.1. Baza danych kalorycznych/odżywczych

Dwie realne opcje open-data, obie REUSE-FIRST (istniejące, utrzymywane,
nie wymyślanie własnej bazy od zera):

- **Open Food Facts** (openfoodfacts.org, ma polską instancję
  pl.openfoodfacts.org) — otwarta baza PRODUKTÓW PAKOWANYCH (kod kreskowy
  → skład/kalorie), miliony wpisów, współtworzona przez społeczność.
  Dobra do skanowania kodów kreskowych konkretnych produktów sklepowych,
  ale ogromna (pełny eksport to wiele GB) — nie nadaje się do
  zbundlowania w całości w lekkiej aplikacji bez build stepu.
- **USDA FoodData Central** (fdc.nal.usda.gov, dane rządu USA, domena
  publiczna — zero ograniczeń licencyjnych) — zestawy "Foundation Foods"/
  "SR Legacy" to wyselekcjonowane, dużo mniejsze bazy GENERYCZNYCH
  składników (np. "pierś z kurczaka", "ryż biały", "oliwa z oliwek") —
  dokładnie to, czego potrzebuje planer POSIŁKÓW/PRZEPISÓW (nie
  skanowanie kodów kreskowych konkretnych marek).

**Wniosek:** dla planera posiłków/przepisów (nie skanera kodów
kreskowych) USDA SR Legacy/Foundation Foods pasuje lepiej — mniejszy,
generyczny, domena publiczna. Rekomendacja: zbudować RAZ (poza
runtime appki, skrypt pomocniczy, nie zależność) wyselekcjonowany,
statyczny JSON z kilkuset najpopularniejszych składników (polskie nazwy
dopisane ręcznie/tłumaczone), zacommitowany do repo jak każdy inny plik
`src/` — zero zapytań sieciowych w runtime, zgodne z Architecture
Manifest §8 (inwariant 2) bez żadnych zmian.

### 14.2. Algorytm planowania posiłków

Przegląd dostępnych projektów (GitHub, Hacktoberfest submissions, prace
dyplomowe) — brak dojrzałej, "standardowej" biblioteki do planowania
posiłków (w przeciwieństwie do np. rrule.js dla cykliczności). Większość
znalezionych projektów to bespoke, mało utrzymywane repozytoria uczelniane
lub hackathonowe (niska jakość, nie nadają się do reuse). To obszar, gdzie
PROSTY WŁASNY silnik regułowy (REUSE-FIRST nie na siłę — AGENTS.md §2:
"priorytet ma jednak PROSTOTA nad dodawaniem zależności") jest właściwym
wyborem, analogicznie do decyzji o własnym silniku cykliczności Zadań
zamiast integrować rrule.js (§7q, wniosek z §12): dobór posiłków z
lokalnej bazy przepisów wg prostego scoringu (dopasowanie do celu
kalorycznego/makro + tagi profilu smakowego, np. wegetariańskie/bez
laktozy/preferowane składniki) — bez ML, bez zewnętrznej biblioteki.

### 14.3. Integracja z gazetkami sklepów (Biedronka, Lidl) — ARCHITEKTONICZNY BLOCKER

**Nie istnieje żadne oficjalne, darmowe, legalne API gazetek/promocji
polskich sieci handlowych** (Biedronka, Lidl) — przeszukane: brak API w
dokumentacji deweloperskiej obu sieci, brak otwartych danych rządowych na
ten temat. Jedyne znalezione rozwiązania to KOMERCYJNE usługi scrapingowe
stron trzecich (np. Apify "Lidl Product Scraper" i podobne) —
płatne (per-request/subskrypcja), prawnie niepewne (scraping stron bez
zgody zwykle narusza Regulamin/ToS sklepu — ryzyko blokady IP lub
roszczeń), i co kluczowe: wymagają STAŁEJ zależności od zewnętrznej,
płatnej infrastruktury w runtime.

To bezpośrednio koliduje z Architecture Manifest §8, inwariant 2: **"Dane
użytkownika nigdy nie opuszczają urządzenia w V1 (brak sieci do
zewnętrznych serwerów poza ewentualnym CDN assetów)."** Ta funkcja z
definicji wymaga regularnych (gazetki zmieniają się co tydzień) zapytań
sieciowych do zewnętrznego, płatnego, prawnie niepewnego serwisu — nie da
się jej zrobić "trochę" bez naruszenia inwariantu, w przeciwieństwie do
np. kalorii/przepisów (da się w pełni offline).

**Precedens w projekcie:** G10 (Web Push) już został odnotowany jako
"pierwsza świadoma zmiana inwariantu zero-infrastruktury" (ROADMAP.md,
backlog G10) — wymagający aktualizacji §8 PRZY STARCIE G10, nie wcześniej.
Integracja z gazetkami byłaby DRUGĄ taką zmianą, i to z dodatkowym
ryzykiem prawnym (ToS stron trzecich) i kosztem (usługa płatna), którego
G10 nie ma.

### 14.3.1. Pogłębienie (2026-10-22, po feedbacku właściciela: "nie idź
pierwszym logicznym rozwiązaniem technicznym")

Właściciel słusznie zakwestionował wstępną konkluzję 14.3 — nie
przeszukałem wystarczająco oficjalnych kanałów ani polskiego rynku
agregatorów gazetek, zanim uznałem płatny scraping za jedyną opcję.
Pogłębione ustalenia:

- **"Grupa Blix" (blix.pl)** — największy polski agregator gazetek
  promocyjnych (realnie istniejąca, duża firma, KRS, własna "Grupa
  Blix"). Ma stronę współpracy `grupablix.pl/wspolpraca/retail/` —
  sprawdzona bezpośrednio (WebFetch): opisuje WYŁĄCZNIE współpracę z
  SIECIAMI HANDLOWYMI (retailer płaci/współpracuje z Blix, żeby Blix
  publikował ich gazetkę + reklamy typu ADINSERT/SUPERBANNER) — model
  B2B "retailer → agregator → konsument w apce Blix", NIE "zewnętrzna
  apka → Blix API". Brak wzmianki o publicznym/darmowym API dla osób
  trzecich. Wniosek: nawet duży, ugruntowany agregator nie oferuje
  prostego darmowego dostępu — to też jest biznes oparty na płatnych
  umowach z sieciami, nie otwarte dane.
- **Same sieci (Biedronka, Lidl) publikują "e-gazetki" na własnych
  stronach** — potwierdzone pośrednio (np. "Lidl wycofuje drukowane
  gazetki... oferta e-gazetki", wiadomoscihandlowe.pl) — to RZECZYWIŚCIE
  publiczna treść, którą sieć CHCE, żeby klienci zobaczyli (zgodnie z
  intuicją właściciela: "same sklepy oferują informacje, bo są
  zainteresowane sprzedażą"). TO jest trafna obserwacja i zmienia ocenę
  ryzyka PRAWNEGO — pobieranie własnej, publicznej treści promocyjnej
  sieci z jej własnej strony to zupełnie inna sytuacja niż płatny
  scraper strony trzeciej z niepewnym ToS.
- **Realny problem nie jest już prawny — jest TECHNICZNY: CORS.**
  ControlBalance V1 to appka działająca WYŁĄCZNIE w przeglądarce
  użytkownika (zero własnego serwera/backendu — Architecture Manifest
  §8). Przeglądarka z zasady (Same-Origin Policy / CORS) blokuje
  odczyt treści odpowiedzi z innej domeny przez JavaScript, chyba że
  serwer docelowy jawnie ustawi nagłówek `Access-Control-Allow-Origin`
  pozwalający na to. Strony biedronka.pl/lidl.pl (jak zdecydowana
  większość witryn e-commerce) tego nie robią dla dowolnych zewnętrznych
  aplikacji — w efekcie appka z samym JS w przeglądarce użytkownika NIE
  JEST W STANIE pobrać i odczytać treści ich e-gazetki, NIEZALEŻNIE od
  tego, czy dane są darmowe i legalne do odczytu. Ten sam problem
  dotyczyłby Open Food Facts API czy jakiegokolwiek innego źródła live
  (stąd rekomendacja z 14.1, żeby bazę kaloryczną zbudować RAZ jako
  statyczny plik, a nie odpytywać API w runtime).
  - **To oznacza:** jakikolwiek automatyczny odczyt gazetek (darmowy
    czy płatny, od sieci czy od agregatora) wymaga POŚREDNIKA
    działającego POZA przeglądarką użytkownika — czyli jakiegoś
    własnego, choćby minimalnego backendu/proxy (serverless function,
    np. darmowy tier Cloudflare Workers — DOKŁADNIE ten sam typ
    infrastruktury, co już zaplanowany dla G10/Web Push). To NIE jest
    kwestia kosztu/licencji danych (może być darmowe), tylko
    architektury: appka czysto kliencka (dzisiejsze V1) fizycznie nie
    może tego zrobić sama. Konsekwencja: integracja gazetek i G10 to w
    istocie TA SAMA zmiana architektoniczna (pierwszy własny, minimalny
    serwer) — mają sens do zrobienia RAZEM, nie osobno.

### 14.4. Profil użytkownika — wybór sklepów (nowy element zakresu)

Słuszna uwaga właściciela: appka nie powinna "przeciążać się" danymi ze
wszystkich sieci — użytkownik powinien wybrać kilka (najbliższych) sklepów
w profilu, i tylko te mają znaczenie dla planu zakupów/promocji. To
NIE jest blocker technologiczny, tylko decyzja o modelu danych: nowe pole
profilu `preferredStores: string[]` (np. `['biedronka','lidl']`), używane
do filtrowania/ograniczania zakresu (istotne także dla fazy z gazetkami —
mniej źródeł do obsłużenia = mniejszy koszt/złożoność ewentualnego
backendu z 14.3.1).

### 14.5. "Wirtualna lodówka" — stan spiżarni jako rdzeń planowania z wyprzedzeniem

Słuszna uwaga właściciela: bez wiedzy, co użytkownik już MA w domu, planer
posiłków i lista zakupów są oderwane od rzeczywistości — nie da się
"planować z wyprzedzeniem", jeśli appka nie wie, czego brakuje. To
ugruntowany wzorzec (sprawdzone istniejące rozwiązania: PantryAI (open
source, GitHub), liczne komercyjne "pantry tracker" na iOS/Android) —
wspólny, prosty model danych: pozycja spiżarni = `{ nazwa, ilość,
jednostka, (opcjonalnie) data ważności }`; ubywa automatycznie, gdy
użytkownik "zjada" zaplanowany posiłek z przepisu korzystającego z danego
składnika; lista zakupów = SUMA składników z zaplanowanych posiłków MINUS
to, co już jest w spiżarni (nie: wszystkie składniki od zera). To w pełni
lokalna, offline funkcja (nowy store IndexedDB `pantryItems`, analogiczny
do `tasks`/`scheduleBlocks`) — zero konfliktu z §8, i to WŁAŚNIE ten
element (nie gazetki) daje realną wartość "planowania z wyprzedzeniem",
o które chodziło właścicielowi.

### Rekomendacja (do decyzji właściciela, NIE zaimplementowane)

Zaktualizowana wersja — przedstawiona w AskUserQuestion z nowym,
pełniejszym zakresem V1 (kalorie + przepisy + planer posiłków + **profil
z wyborem sklepów** + **wirtualna lodówka/spiżarnia napędzająca listę
zakupów** — wszystko w pełni offline, zero zmian w §8) i jaśniej
sformułowanym blockerem gazetek: to nie jest "płatny scraper vs nic" —
to "żaden automatyczny odczyt gazetek (nawet darmowy/legalny) nie zadziała
z czysto klienckiej appki bez CORS-pośrednika, więc wymaga tego samego
kroku architektonicznego co G10 (własny minimalny backend) — sensowne do
zrobienia razem z G10, nie osobno i nie teraz".

## 15. G7 — przemodelowanie logiki: Dieta jako nadrzędna domena (faza teorii, 2026-10-22, po użyciu)

Po oddaniu G7 (V1: kalorie + przepisy + planer + profil + spiżarnia +
lista zakupów, §14) właściciel sformułował głębszą, nadrzędną zasadę,
której wcześniejszy zakres nie uchwycił w pełni: **appka nie jest
narzędziem do oszczędzania pieniędzy — jest narzędziem balansu życiowego,
w którym DIETA jest domeną nadrzędną, a zakupy/koszty są tylko
pochodną jej realizacji** (nie odwrotnie). Właściciel wskazał cztery
konkretne elementy do przeanalizowania, bez kodowania (faza teorii,
Execution Policy §3): (a) bazę potraw na okres do przodu (tydzień/2
tygodnie/miesiąc), (b) powiązanie wyboru dań z trybem funkcjonowania dnia
(siedzący/ruchowy/poprawny/błędny), (c) skanowanie kodów jako wygodniejszą
alternatywę dla ręcznego wprowadzania do spiżarni, (d) optymalizację
zakupów między 1 a 2 sklepami w zależności od tego, co akurat korzystniej
w danym tygodniu.

### 15.1. Hierarchia: dieta nadrzędna nad kosztem

To nie zmienia modelu danych, zmienia PRIORYTET w logice sugestii i
planowania: `suggestRecipes()`/generator planu mają optymalizować pod
cel kaloryczny + profil smakowy + dopasowanie do dnia (15.2) NAJPIERW;
koszt/sklep (15.4) wchodzi do gry tylko na etapie listy zakupów, jako
"gdzie kupić to, co już wybrane z powodów dietetycznych", nigdy jako
czynnik wpływający na WYBÓR potrawy. Innymi słowy: zakupy są funkcją
diety, nie dieta funkcją zakupów. Konsekwencja dla już istniejącego
`generateShoppingList()` (§14.5): zostaje bez zmian koncepcyjnych (plan
posiłków minus spiżarnia) — zmiana dotyczy TYLKO tego, co się dzieje z
wynikową listą PO jej wygenerowaniu (15.4), nie tego, jak lista powstaje.

### 15.2. Tryb funkcjonowania dnia → dobór potraw (nie tylko kalorie)

Aplikacja już liczy/wylicza tryb dnia (G11 `effectiveDayMode`,
G4 `weekSummary`/`totalActivity` z portfela aktywności) — to dokładnie
sygnał, o który prosi właściciel, tylko jeszcze nie podłączony do
Diety. Dwa niezależne, ale uzupełniające się mechanizmy:

- **Kaloryczny**: standardowa nauka o odżywianiu (TDEE = BMR ×
  współczynnik PAL — Physical Activity Level; sedentary ≈1.2, lekko
  aktywny ≈1.375, umiarkowanie aktywny ≈1.55, bardzo aktywny ≈1.725)
  — to właśnie ten mechanizm stoi za tym, że appki fitness (MyFitnessPal,
  Fitbit/Garmin Connect) PODNOSZĄ dzienny cel kaloryczny w dni z wyższą
  wykrytą aktywnością. U nas: `DietProfile.calorieGoal` może zostać
  jednym stałym celem bazowym (jak teraz) + opcjonalny modyfikator dnia
  wyliczany z już śledzonej aktywności/trybu — bez zmiany modelu
  profilu, tylko nowa funkcja czytająca istniejące dane G2/G4/G11.
- **Wyboru przepisu (nowość, realna wartość praktyczna)**: dzień
  "siedzący"/zapracowany (mało czasu, np. praca + brak dużego okna na
  gotowanie) → sugeruj dania "leniwe"/jednogarnkowe/przygotowane z
  wyprzedzeniem (batch cooking); dzień "wolny"/aktywny → dania
  wymagające więcej czasu/kroków. To ugruntowany wzorzec w istniejących
  aplikacjach do planowania posiłków (filtr "czas przygotowania" w
  Mealime/Plan to Eat/Paprika; osobna kategoria "batch cooking/meal
  prep" w wielu popularnych planerach) — potwierdza, że to nie jest
  nisza, tylko standardowy wymiar klasyfikacji przepisu. Wymaga DWÓCH
  nowych, prostych pól na `Recipe`: `prepMinutes` (liczba) i/lub
  `batchFriendly` (bool, "da się ugotować raz na kilka dni") — żadnej
  nowej zależności, tylko rozszerzenie istniejącego modelu i scoringu w
  `suggestRecipes()`.

### 15.3. Baza potraw na okres do przodu (tydzień/2 tygodnie/miesiąc)

To, co już istnieje (`recipes` + `mealPlanEntries` + `suggestRecipes()`,
§14.5), jest WŁAŚNIE tą bazą — brakuje tylko GENERATORA, który wypełnia
N dni naraz z reguł (zamiast dodawania co posiłek z ręki). Naturalne
rozszerzenie `suggestRecipes()`, nie nowy moduł: dla zadanego okresu
(7/14/30 dni) i profilu wygeneruj propozycję planu, z regułami: (1)
unikaj powtórki tego samego przepisu częściej niż raz na X dni (wariacja
— to samo zastrzeżenie, które pojawia się w niemal każdym opisie
"meal plan generator" w zbadanych aplikacjach), (2) dopasuj `effort`/
`batchFriendly` do przewidywanego trybu dnia z 15.2, (3) trzymaj się
celu kalorycznego/makro i tagów profilu smakowego — to już działa.
Użytkownik może zawsze nadpisać wygenerowaną propozycję ręcznie (istniejące
`addMealPlanEntry`/`removeMealPlanEntry` — zero zmian kontraktu).

### 15.4. Skanowanie kodów do spiżarni — DODATEK do ręcznego wpisu, nie zamiennik

**Ograniczenie kluczowe dla appki wieloplatformowej (telefon + komputer,
RESEARCH_NOTES — appka ma działać wszędzie z internetem):** wbudowane w
przeglądarkę `BarcodeDetector` (Shape Detection API) **nie jest
zaimplementowane w WebKit, czyli NIE DZIAŁA w żadnej przeglądarce na
iOS (łącznie z Chrome/Firefox na iOS, bo wszystkie używają WebKita pod
spodem)** — potwierdzone bezpośrednio ([eringen.substack.com — "Barcode
scanning on iOS: the missing piece"](https://eringen.substack.com/p/barcode-scanning-on-ios-the-missing)).
Oparcie się wyłącznie na natywnym API przeglądarki wykluczyłoby połowę
realnych urządzeń właściciela.

**Rozwiązanie REUSE-FIRST, cross-platform:** czysto JS/WASM dekoder
kodów kreskowych działający na surowym strumieniu kamery (`getUserMedia`,
już dostępne API, zero nowej infrastruktury serwerowej) — biblioteki typu
ZXing-js lub zbar-wasm (skompilowany ZBar do WebAssembly) czytają piksele
z klatek wideo i rozpoznają kod niezależnie od wsparcia przeglądarki dla
Shape Detection API. Działa identycznie na Android Chrome i iOS Safari.
To dokładnie ten sam wzorzec, co już przyjęty dla rrule.js (G11)/Trystero
(G9) — gotowa, stabilna biblioteka z CDN jako klasyczny `<script>`, zero
build stepu.

**Co zeskanowany kod daje:** sam kod kreskowy to tylko identyfikator —
potrzebny lookup nazwy/wielkości opakowania/wartości odżywczych. Tu
**Open Food Facts wraca do gry, ale w INNEJ roli niż odrzucona w §14.1.**
§14.1 słusznie odrzucił OFF jako źródło GENERYCZNEJ bazy do ręcznego
budowania przepisów (zbyt duża, zorientowana na konkretne marki). Ale
**rozpoznawanie KONKRETNEGO zeskanowanego produktu marketowego to
dokładnie use case, do którego OFF został zaprojektowany** — darmowe,
publiczne REST API (world.openfoodfacts.org, polska instancja
pl.openfoodfacts.org), zasada "1 zapytanie = 1 realny skan użytkownika"
to WŁAŚNIE nasz przypadek (nie masowe pobieranie/cache całej bazy, tylko
pojedyncze zapytania na żądanie), zero problemu CORS (API zaprojektowane
dla stron trzecich/appek skanujących, w przeciwieństwie do stron
sklepowych z §14.3). Zeskanowany produkt można dociągnąć z OFF (nazwa,
kcal/100g, makro) i zapisać LOKALNIE w IndexedDB jako rozszerzenie
`NUTRITION_SEED` "on the fly" — bez wstępnego importu całej bazy.

**Świadome ograniczenie, które i tak zostaje:** produkty SYPKIE/ŚWIEŻE
(jabłko, cebula, luzem) nie mają kodu kreskowego — tam ręczny wybór z
`NUTRITION_SEED` (już zbudowany w G7) zostaje jedyną ścieżką, niezależnie
od dodania skanera. Skanowanie to DRUGA, wygodniejsza ścieżka wejścia dla
produktów pakowanych, nie zamiennik obecnego UI.

### 15.5. Optymalizacja zakupów między 1 a 2 sklepami — zależna od G10, ale algorytm prosty

Sama IDEA (różne zestawy zakupów różnie korzystne w zależności od liczby
sklepów, do których użytkownik akurat chce pójść w danym tygodniu) nie
wymaga nowego modelu danych — `DietProfile.preferredStores` (§14.4) już
istnieje jako ograniczony zbiór sklepów do rozważenia. **Realny blocker
pozostaje identyczny jak w §14.3/14.3.1: bez cen per sklep (gazetki,
odłożone do G10 z przyczyn CORS, nie prawnych) nie ma czego optymalizować
— to nie nowy problem, to ten sam problem, teraz dokładniej opisany z
perspektywy zastosowania.**

Dodatkowy, nieprzebadany do końca sygnał na przyszłość: siostrzany
projekt Open Food Facts, **Open Prices** (prices.openfoodfacts.org) —
crowdsourced baza cen produktów per lokalizacja/sklep, z własnym REST
API, zaprojektowana do konsumpcji przez strony trzecie (więc
teoretycznie bez problemu CORS, w przeciwieństwie do stron samych
sieci handlowych). **Nie udało się zweryfikować w tej rundzie faktycznego
pokrycia dla Polski/konkretnych sieci** (strona dokumentacji renderuje
się przez JS, niedostępna do bezpośredniego sprawdzenia w tej sesji) —
traktować jako KANDYDATA do zbadania przy starcie G10 (razem z gazetkami),
nie jako gotowe rozwiązanie zastępujące je.

**Sam algorytm przydziału, gdy dane cenowe się pojawią (zaprojektować
teraz koncepcyjnie, zaimplementować przy/po G10):**
- **1 sklep wybrany na dany tydzień:** zsumuj ceny wszystkich pozycji
  listy zakupów w KAŻDYM z `preferredStores`, wskaż sklep z najniższą
  sumą — trywialne, O(pozycje × sklepy).
- **2 sklepy wybrane na dany tydzień:** przydział "zachłanny" — każda
  pozycja niezależnie trafia do tego z dwóch sklepów, gdzie jest tańsza
  (brak współzależności między pozycjami przy stałej liczbie sklepów =
  brak potrzeby bardziej złożonej optymalizacji/ILP). Opcjonalny próg
  UX: nie proponuj podziału, jeśli łączna oszczędność nie przekracza
  progu wartego dodatkowej wizyty (wartość progu — do ustalenia z
  właścicielem przy G10, nie teraz).
- Więcej niż 2 sklepy — świadomie poza zakresem (właściciel mówił o 1-2),
  dodać dopiero, jeśli się okaże potrzebne.

### Rekomendacja (do decyzji właściciela, NIC z tego NIE zaimplementowane)

Cztery niezależne kawałki o różnym koszcie/zależności — proponowana
kolejność:

1. **Najmniejszy, można od razu (doszlifowanie G7, bez zmiany
   architektury):** `prepMinutes`/`batchFriendly` na `Recipe` + zasilenie
   `suggestRecipes()` dzisiejszym/planowanym trybem dnia (15.2) +
   generator planu na okres (15.3) jako rozszerzenie istniejącego
   silnika. Zero nowych zależności, zero zmian w §8.
2. **Średni, nowa zależność (biblioteka JS/WASM z CDN) + nowe wywołanie
   sieciowe do OFF (wyjątek od "zero sieci" analogiczny do assets CDN,
   wymaga jawnej zgody na rozszerzenie inwariantu §8, p. AGENTS.md §5):**
   skanowanie kodów kreskowych do spiżarni (15.4).
3. **Zależny od G10, nie wcześniej:** optymalizacja zakupów 1 vs 2
   sklepy (15.5) — zaprojektowany koncepcyjnie teraz, zaimplementowany
   gdy G10 dostarczy dane cenowe (gazetki i/lub zbadany Open Prices).

Żadna z tych zmian nie wymaga przebudowy już wdrożonego modelu danych
G7 (§7t/§7u) — to rozszerzenia (nowe pola, nowe funkcje), nie zmiana
fundamentu.
## 16. G8 — Profile i wybór modułów: faza teorii (2026-11-15)

### 16.1. Kontekst i co już jest gotowe

`ModuleRegistry` (G3, §11) już rozwiązuje "dodawanie" modułów — każdy
moduł domenowy (`sleep`/`work`/`activity`/`tasks`/`diet`) rejestruje się
jawnie w `src/modules/index.js`. Czego NIE ma: (a) koncepcji profilu
(kto używa appki), (b) mechanizmu włączania/wyłączania modułu per
użytkownik, (c) żadnego scopingu danych per profil — dziś WSZYSTKIE
store'y (`days`, `tasks`, `recipes`, `pantryItems`, `mealPlanEntries`,
`scheduleBlocks`, `settings`, `chatThreads`/`chatMessages`,
`wellbeing`, `reminders` — 11 store'ów z G15 `ALL_STORES`) są globalne,
jedna płaska baza na urządzenie.

Oryginalna wizja G8 (ROADMAP.md, linia ~572, sformułowana przed
pauzą G5): "multi-tenant, profile: dziecko — plan szkoły, dorosły —
praca/dieta/aktywność". To zakłada PRAWDZIWE multi-user (różne osoby,
różne dane) i jawnie zależało od G5 ("Konto i synchronizacja" — żeby
rozróżnić, kto jest zalogowany, i trzymać dane rozdzielone bezpiecznie
np. między urządzeniami). G5 jest teraz wstrzymane na żądanie
właściciela — ale pytanie "co właściciel faktycznie chce teraz" dotyczy
czegoś węższego: wypowiedź z 2026-11-14 ("dobieranie funkcji lub
ukrywanie które mnie interesują... w ten sposób można dodawać lub
odejmować w zależności co kto potrzebuje") brzmi bardziej jak
PERSONALIZACJA WIDOKU (który moduł mnie interesuje) niż konto dla
drugiej, odrębnej osoby z własnymi danymi.

### 16.2. Trzy możliwe zakresy V1 (rosnący koszt/złożoność)

**A. Tylko wybór modułów, bez profili (najmniejszy).** Jedno globalne
ustawienie `enabledModules: string[]` w `DataStore.settings` (klucz,
nie nowy store). UI: lista modułów z `allModules()` + checkboxy w
drawerze hamburgera (sekcja "Moduły", analogicznie do "Dane" z G15).
`ModuleRegistry`/`allModules()` bez zmian — filtrowanie na poziomie
renderowania (`app.js`: jeśli moduł wyłączony, nie renderuj jego
sekcji w widoku Dziś/Tydzień i nie pokazuj go w nawigacji, jeśli ma
własny widok jak Dieta). Zero migracji danych — dane modułu zostają w
bazie nawet gdy wyłączony (wyłączenie = ukrycie UI, nie usunięcie
danych), można włączyć z powrotem bez straty historii. To rozwiązuje
DOKŁADNIE to, co właściciel opisał (przykład Budżet) — "dodawać lub
odejmować [moduły] w zależności co komu potrzebne" — bez budowania
konta/multi-tenant, którego właściciel nie prosił wprost.

**B. Profile jako "widoki/role" na tych samych, współdzielonych
danych (średni).** Profil = nazwany zestaw włączonych modułów +
etykieta (np. "Ja", "Dziecko"), przełączany jak theme (`themeSelect`,
już wzorzec w app.js) — nowy `activeProfileId` w settings + nowy
niewielki store `profiles` (`{id, name, enabledModules}`). Dane
(dni, zadania, przepisy) WCIĄŻ globalne/współdzielone — profil steruje
tylko tym, co widać, nie czyje są dane. Dobre dla "jedno urządzenie,
różne konteksty użycia tej samej osoby" (np. "tryb prosty" vs "tryb
pełny") lub rzeczywiście różnych osób, które i tak współdzielą
kalendarz/zadania domowe. Nie rozwiązuje potrzeby odrębnej, prywatnej
historii snu/pracy dla dwóch różnych ludzi na jednym urządzeniu.

**C. Pełny multi-profil z odrębnymi danymi (duży, jak oryginalna
wizja G8).** Każdy profil ma WŁASNE dane — wymaga `profileId` jako
pola na każdym rekordzie we WSZYSTKICH 11 store'ach, migracji
istniejących danych do profilu domyślnego ("Ja"), przełącznika
profilu widocznego stale (nie tylko w ustawieniach), i przemyślenia
czy coś jest per-profil (sen, zadania, dieta) czy współdzielone
(harmonogram domowy?). To jest realna zmiana fundamentu danych, nie
rozszerzenie — bliższa skali G5 niż "małego kroku", i best sens ma,
gdy naprawdę wchodzi druga osoba z realnie odrębnym życiem (dziecko),
a nie tylko odrębnymi *widokami* tej samej appki.

### 16.3. Rekomendacja

Zakres **A** najlepiej odpowiada temu, co właściciel faktycznie opisał
(konfigurowalność modułów, przykład Budżet) i jest zgodny z REUSE-FIRST
— nie buduje mechanizmu kont/profili, którego nikt jeszcze nie
potrzebuje, podczas gdy appka ma dziś jednego realnego użytkownika.
Zakres **C** (prawdziwe multi-tenant z dziecko/dorosły) ma sens TYLKO
gdy właściciel potwierdzi, że to naprawdę wchodzi w grę teraz (inna
osoba, realnie odrębne dane) — inaczej to przedwczesna budowa "na
zapas" (Smart Failure Handling: koryguj kurs wtedy, gdy problem
się realnie pojawi). Zakres **B** jest kompromisem, ale dodaje
koncepcję "profilu" bez jej właściwego sensu (odrębność danych) —
ryzyko zbudowania czegoś w połowie drogi, które i tak trzeba przebudować
przy prawdziwym multi-tenant później.

**Pytanie do właściciela (Owner Gate, bo to decyzja o zakresie, nie
szczegół implementacyjny):** czy G8 teraz to (A) tylko
włączanie/wyłączanie modułów dla appki, czy właściciel faktycznie myśli
o drugiej osobie z odrębnymi danymi na tym samym urządzeniu (C)?

### 16.4. Doprecyzowanie właściciela: przykład Budżetu był holistyczny, nie jeden przepływ (2026-11-15)

Po dostawie §16.1-16.3 (profile jako przełączane widoki) właściciel
skorygował zrozumienie: przykład "zeskanuj posiłek → spiżarnia →
portfel" nie był konkretną funkcją do zbudowania, tylko ILUSTRACJĄ
ogólnej zasady — moduły powinny móc się PRZENIKAĆ, nie tylko
koegzystować pod jednym rdzeniem/nawigacją. To wymaga mechanizmu, nie
istniejącego dziś: `ModuleRegistry` daje tylko rejestrację manifestu +
zbieranie `weeklySummary` — żaden moduł nie ma sposobu, żeby
poinformować inny, że coś się stało.

**Decyzja (AskUserQuestion, 3 warianty):** zbudować TERAZ ogólną szynę
zdarzeń (`src/moduleEvents.js`) — publish/subscribe między modułami,
BEZ żadnej konkretnej logiki łączącej (żaden moduł dziś nie emituje,
żaden nie nasłuchuje). Odrzucone warianty: (a) szyna + jeden
"dowodowy" przykład połączenia teraz — odrzucone, bo wymagałoby
wymyślenia konkretnego przepływu na siłę, zanim istnieje realny drugi
koniec (Budżet); (b) poczekać z szyną do Budżetu — odrzucone,
właściciel chce infrastruktury jako zasady projektowej OD TERAZ, nie
jako łatki dorzuconej później.

**Odrębność od `DecisionEngine` (invariant #5):** szyna przenosi
DANE/FAKTY ("coś się stało tam"), nigdy decyzje UI ("czy przypomnieć",
"jak eskalować") — te zostają wyłącznie w `DecisionEngine`. Gdyby
przyszły moduł chciał np. "przypomnieć o przekroczeniu budżetu",
przechodziłoby to przez `DecisionEngine`, nie przez bezpośredni handler
zdarzenia z szyny.

## 17. Container → Moduł: koncepcja vs rozwiązania istniejące (2026-11-15)

### 17.1. Pytanie właściciela

Po zbudowaniu G8 (profile) i szyny zdarzeń właściciel zadał pytanie
koncepcyjne: czy `ModuleRegistry` nie powinien mieć DWÓCH poziomów —
stały "kontener" (domenowa kategoria, np. Aktywność, Edukacja) + wiele
"modułów" (konkretne implementacje w środku, np. "kalistenika" i
"ćwiczenie dykcji" jako dwa różne moduły pod kontenerem Aktywność/
Edukacja) — zamiast dzisiejszej płaskiej struktury 1:1, gdzie każdy
moduł JEST domeną. Właściciel poprosił o properny research (dokumentacja,
opisy naukowe, artykuły techniczne, dyskusje społeczności — PyPI,
GitHub, HuggingFace, bez ograniczeń geograficznych/politycznych) przed
podjęciem decyzji.

### 17.2. Najbliższe realne precedensy

**Home Assistant (domain → platform)** — najdokładniejsze dopasowanie
1:1 do pytania właściciela. Każda integracja jest odpowiedzialna za
konkretną domenę (np. "light", "sensor"); każda domena ma wiele
platform — konkretnych implementacji tej domeny, każda jako osobny
plik/moduł (np. domena "light" ma platformy "hue", "lifx"). Usługi są
publikowane na poziomie domeny integracji, nie pojedynczej platformy —
czyli logika wspólna żyje w kontenerze, specyfika w module.

**Python `entry_points` (groups)** — najbardziej przenośny techniczny
wzorzec, mechanicznie najbliższy temu, co mamy w `moduleRegistry.js`.
Pakiet ogłasza przynależność do GRUPY punktów wejścia (kontener); każdy
nazwany entry point w tej grupie to konkretna implementacja (moduł).
Konsument odkrywa je przez `importlib.metadata.entry_points(group=...)`.
Mechanizm to czyste metadane tekstowe — żadnej ciężkiej infrastruktury.

**DDD: Bounded Context vs Module** — formalne zakotwiczenie teoretyczne.
Bounded Context to granica, w której dany model jest dobrze
zdefiniowany; w modularnym monolicie każdy moduł mapuje się na jeden
bounded context — granica modułu JEST granicą kontekstu. WAŻNE
zastrzeżenie: termin "module" jest w DDD regularnie mylony z "subdomain"
i "bounded context" nawet przez uczestników szkoleń — zanim nazwiemy
coś Container a coś Module, warto zapisać jednoznaczną definicję obu
poziomów, żeby uniknąć tego samego zamieszania.

**Obsidian (core vs community plugins + kategorie)** — najbliższy
wzorzec do wizji "nasz sklep teraz, cudzy twórcy później". Core plugins
są budowane i wspierane oficjalnie, wbudowane w aplikację; community
plugins są tworzone przez użytkowników, nieoficjalnie wspierane, w
ogromnej liczbie (1700–3400+). Kategorie/tagi do przeglądania (automation,
integration, AI, writing...) pojawiły się jako potrzeba społeczności
DOPIERO przy tej skali — nie od dnia zerowego.

**Griply ("Life Areas")** — precedens w TEJ SAMEJ domenie co
ControlBalance (planowanie życia/habity). Formalna hierarchia: Life
Area → Vision → Goal → Subgoal → Project → Task/Habit. Life Areas są
opisane jako szerokie kategorie definiujące to, co ważne (Praca,
Zdrowie, Finanse, Nauka, Relacje), używane do stworzenia holistycznego
obrazu życia; każdy taki kontener przechowuje wizję, cele i wszystko z
nimi związane (habity, zadania, postęp); użytkownik może usuwać
domyślne life areas i dodawać własne. To strukturalnie bardzo bliskie
"harmonogram jako kręgosłup + kontenery + moduły" z pytania właściciela.

**HuggingFace (pipeline_tag vs opisowe tagi)** — dodatkowy głos:
rozdzielenie formalnej, zamkniętej kategorii (pipeline_tag, jak
container) od swobodnych tagów opisowych (jak keywords) na tym samym
obiekcie — te dwa pytania nie muszą mieć tej samej odpowiedzi, a lista
formalnych kategorii nie jest zamierzona jako kompletna ontologia
wszystkiego.

### 17.3. Ostrzeżenie społeczności: metadane ≠ UI

Głosy z dużych ekosystemów pluginów (Drupal, Atlassian Marketplace,
Figma) konsekwentnie pokazują, że sztywna kategoryzacja jako WIDOCZNY,
hierarchiczny UI (grupowanie, osobne ekrany) boleśnie nie skaluje się
wstecz: istniejące kategorie stają się za grube/za wąskie, tracą
spójność, a tylko niewielki procent użytkowników widzi w nich wartość
— to problemy, które pojawiają się przy setkach/tysiącach elementów, nie
przy kilku. Z drugiej strony npm (brak ustrukturyzowanych kategorii,
tylko wolne keywords) pokazuje odwrotny problem — odnajdywalność
degraduje się bez JAKIEGOKOLWIEK formalnego pola od początku.

Wniosek: **pole metadanych (`container`) jest tanie i bezpieczne od
dnia zerowego; UI grupowania/hierarchii jest wartościowe i warte
budowy tylko wtedy, gdy realnie pojawi się kolizja — kilka modułów w
jednym kontenerze.**

### 17.4. Rekomendacja

Dodać opcjonalne pole `container` (string) do manifestu modułu w
`ModuleRegistry` — zero zmian w strukturze rejestru (zostaje płaski),
zero zmian w UI, zero migracji danych. Precedensowane przez Python
entry_points groups, domenę Home Assistant i pipeline_tag HuggingFace.

**Celowo NIE robione teraz:** żadne grupowanie w drawerze po
kontenerach; żaden nowy ekran "sklepu modułów"; żadna hierarchiczna
struktura danych (`containers[].modules[]`) w `moduleRegistry.js`;
żadna zmiana w `profiles.js` / `applyModuleVisibility()`. Budowa UI
grupowania czeka na naturalny trigger: **drugi konkretny moduł
konkurujący w tym samym kontenerze** (np. pod "activity" oprócz
ogólnej aktywności pojawia się osobny moduł "kalistenika"). Wtedy mamy
realny przypadek użycia do zaprojektowania grupowania — i mamy już
gotowe pole `container`, które to umożliwi bez migracji.

**Potwierdzone przez właściciela:** "ok" (2026-11-15) — wdrożenie
ograniczone do dodania pola `container` w 6 istniejących manifestach
(sleep, work, activity, tasks, diet, budget) + ten wpis badawczy. Bez
Owner Gate na dalsze kroki, bo decyzja o zakresie już podjęta.

## 18. G6 — Integracja z zegarkami: faza teorii (2026-11-15)

Zakres z ROADMAP (pozycja 17, "UZASADNIENIE KOLEJNOŚCI"): zbadać
HealthKit/Health Connect/Garmin/Fitbit, wybrać 1 platformę do
pilotażu — WYŁĄCZNIE faza teorii, zero kodu. Kluczowy wniosek: temat
"zegarki" to w rzeczywistości DWA zupełnie odrębne problemy, z bardzo
różnym poziomem trudności.

### 18.1. Powiadomienia na zegarku — w praktyce JUŻ rozwiązane przez G10

Nie trzeba żadnej dodatkowej integracji — standardowy Web Push (G10,
dziś wstrzymany wraz z G5) automatycznie trafia na zegarek po stronie
systemu operacyjnego, bez dodatkowego kodu:

- **Apple Watch:** od iOS 16.4 Web Push działa dla PWA zainstalowanych
  na ekranie głównym; <cite index="162-1">pierwsze wydanie z obsługą Web Push dla aplikacji webowych na ekranie głównym — powiadomienia push pojawiały się na ekranie blokady, w centrum powiadomień i na Apple Watch</cite>. Potwierdzone bezpośrednio: <cite index="161-1">tak, pod warunkiem że Apple Watch jest sparowany z iPhone'em i powiadomienia są przekazywane, powiadomienia push pojawią się bezpośrednio na nadgarstku</cite>.
- **Wear OS:** <cite index="160-1">powiadomienia mogą się pojawić na zegarku w dwóch sposobach: aplikacja mobilna tworzy powiadomienie i system automatycznie mostkuje to powiadomienie na zegarek, lub aplikacja na zegarek tworzy powiadomienie</cite> — <cite index="159-1">Android Native SDK jest w pełni kompatybilny z aplikacjami Wear OS, zapewniając bezproblemową integrację bez dodatkowej konfiguracji</cite> dla podstawowej funkcjonalności.

**Wniosek:** gdy G5 odblokuje G10, powiadomienia na zegarku przyjdą
"za darmo" — nie są odrębnym zadaniem G6, tylko efektem ubocznym G10.
Zarejestrowane tu, żeby nie liczyć tego dwa razy w przyszłym
planowaniu.

### 18.2. Odczyt danych z zegarka (kroki/puls/sen) — realny, nierozwiązany problem architektoniczny

To jest właściwy temat "integracji z zegarkami". Trzy drogi, każda z
innym rodzajem blokady:

**A. Apple HealthKit — wymaga natywnej apki, bez wyjątku.**
<cite index="221-1">HealthKit wymaga natywnych aplikacji iOS. Nie istnieje żadne API backendowe do zdalnego dostępu do danych z aplikacji Apple Health</cite>. <cite index="222-1">Dane Apple Health są przechowywane wyłącznie na iPhone'ach. W chmurze nie ma nic, z czym można by się połączyć. Apple nie udostępnia API dla developerów, które mogłoby zdalnie pobrać dane użytkownika</cite>. To zamyka drzwi dla PWA całkowicie — nie ma żadnego obejścia przez web.

**B. Health Connect (Android) — też wymaga natywnej apki, mimo że dane są lokalne.**
Dane w Health Connect są faktycznie on-device i prywatne — <cite index="191-1">dane w Health Connect są w całości na urządzeniu i zaszyfrowane</cite> — ale dostęp do nich odbywa się WYŁĄCZNIE przez natywne Android SDK (Kotlin/Jetpack), nie przez stronę WWW. Ironicznie: ta platforma jest architektonicznie najbliższa filozofii ControlBalance (dane lokalnie, nie w chmurze), ale wciąż wymaga natywnego wrappera, bo nie ma web-API.

**C. Fitbit/Garmin/Oura/Google Health API — jedyna droga dostępna z czystego web, ale przez CHMURĘ dostawcy.**
Te platformy mają prawdziwe REST API z OAuth 2.0, wywoływalne z przeglądarki/serwera bez natywnej apki — ale dane fizycznie przechodzą przez serwery zewnętrzne (Google/Garmin/Oura), co jest DOKŁADNYM złamaniem inwariantu §8.2 ("dane użytkownika nigdy nie opuszczają urządzenia"), tej samej kategorii wyjątku, co już zarejestrowany dla Web Push w G10. Dodatkowo — istotne, bardzo aktualne odkrycie: <cite index="213-1">Google Health API jest strategiczną ewolucją dawnego Fitbit Web API, zbudowaną od podstaw na nowoczesnej infrastrukturze Google</cite>, a <cite index="213-1">10/2026 w Google wycofuje [stare Fitbit Web API], kompletując konsolidację, którą zaczęło przebudowując swój stos zdrowotny: dostęp w chmurze do danych Fitbit przenosi się do nowego Google Health API, dostęp on-device na Androidzie do Health Connect</cite> — <cite index="214-1">w [listopadzie] 2026 stare Fitbit Web API zostanie wycofane i nie będzie już synchronizować danych do/z użytkowników Fitbit. Wszystkie istniejące integracje... muszą zostać w pełni zmigrowane do nowego Google Health API i Google OAuth 2.0 przed tym terminem</cite> — to dzieje się W TYM MIESIĄCU (2 listopada 2026 według części źródeł), więc każda integracja z Fitbit zaczęta dziś musiałaby od razu celować w nowe, dopiero co ustabilizowane Google Health API, nie w stary Fitbit Web API. Garmin z kolei <cite index="207-1">wymaga formalnej aplikacji i zatwierdzenia przez program partnerski Garmin</cite> — nie jest to otwarty self-service signup.

**D. Web Bluetooth (BLE GATT) — jedyna droga 100% lokalna z przeglądarki, ale z fundamentalną dziurą na iOS.**
Dla urządzeń eksponujących standardowy profil BLE GATT (np. "heart_rate") strona WWW może połączyć się z czujnikiem BEZ żadnego serwera pośredniczącego — kod wygląda tak proste jak `navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}]})`. To jedyna opcja w pełni zgodna z inwariantem §8.2 (zero sieci zewnętrznej) I bez potrzeby natywnego wrappera. Haczyk: <cite index="167-1">obie wersje, desktopowa i mobilna, Safari NIE wspierają Web Bluetooth. Wynika to głównie ze ścisłych wytycznych Apple w zakresie bezpieczeństwa i prywatności</cite> — potwierdzone wprost jako świadoma decyzja polityczna Apple: <cite index="232-1">Apple powiedziało w 2020, że nie zaimplementuje pewnych API, które mogłyby być użyte do fingerprintingu użytkowników: Web Bluetooth, Web MIDI API, ...</cite>. Istnieją polyfille/rozszerzenia (Bluefy, iOSWebBLE, WebBLE) łatające to na iOS Safari instalacją DODATKOWEGO rozszerzenia/apki — realne obciążenie dla użytkownika, nie coś, na czym można polegać dla głównego scenariusza. Dodatkowe zastrzeżenie: Web Bluetooth realistycznie dotyczy prostych czujników/pasków fitness (np. Polar H10) eksponujących standardowy profil GATT, NIE pełnoprawnych smartwatchy (Apple Watch, Galaxy Watch) — te łączą się z telefonem przez własny, zamknięty protokół firmowy, niedostępny dla przeglądarki nawet na Androidzie.

### 18.3. Synteza — dlaczego to NIE jest "wybierz 1 platformę i zrób pilota"

Oryginalne założenie z ROADMAP ("wybór 1 platformy do pilotażu") było
za optymistyczne — żadna z czterech dróg nie jest "po prostu
zintegruj i gotowe" w obrębie dzisiejszej architektury (PWA, zero
wrappera natywnego, zero serwera zewnętrznego dla danych użytkownika):

| Droga | Dostępna z czystego PWA? | Zgodna z inwariantem §8.2 (zero zewn. serwera)? | Pokrywa Apple Watch? | Pokrywa Wear OS/zegarki Android? |
|---|---|---|---|---|
| HealthKit | ❌ (wymaga natywnej apki) | ✅ (dane nie wychodzą z urządzenia) | ✅ | ❌ |
| Health Connect | ❌ (wymaga natywnej apki) | ✅ (dane nie wychodzą z urządzenia) | ❌ | ✅ |
| Fitbit/Garmin/Google Health API | ✅ | ❌ (dane przez chmurę dostawcy) | częściowo (zależnie od marki) | częściowo |
| Web Bluetooth GATT | ✅ na Androidzie/desktopie, ❌ na iOS Safari | ✅ | ❌ (zamknięty protokół) | tylko proste czujniki, nie pełne smartwatche |

Każda droga wymaga albo złamania jednej z dwóch dotychczasowych
fundamentalnych zasad architektury (PWA-only / zero zewnętrznego
serwera dla danych), albo akceptacji bardzo wąskiego pokrycia
(Web Bluetooth tylko dla dedykowanych pasków pulsu, nie smartwatchy).

### 18.4. Rekomendacja

Nie realizować żadnej z czterech dróg teraz — żadna nie jest "tanim,
naturalnym rozszerzeniem" dzisiejszej architektury, a ControlBalance
nie ma dziś realnego, zgłoszonego przypadku użycia wymagającego
odczytu danych z zegarka (Smart Failure Handling — nie budować
infrastruktury na zapas, bez realnego konsumenta). Jeśli/kiedy
pojawi się konkretna potrzeba, decyzja do podjęcia wtedy (Owner Gate,
bo każda opcja łamie dziś obowiązującą zasadę architektury):

- Jeśli priorytetem jest Apple Watch: jedyna droga to natywny wrapper
  (np. Capacitor) + HealthKit — świadoma, większa zmiana architektury,
  nie rozszerzenie.
- Jeśli priorytetem są proste czujniki pulsu (nie pełne smartwatche):
  Web Bluetooth na Androidzie/desktopie, z jawnie udokumentowanym
  brakiem wsparcia na iOS Safari (nie obejście przez polyfille/
  rozszerzenia dla głównego scenariusza).
- Jeśli priorytetem jest szeroki zasięg marek (Garmin/Fitbit/Oura)
  bez wrappera natywnego: jedyna droga to zaakceptowanie wyjątku od
  inwariantu §8.2, analogicznie do już zarejestrowanego wyjątku dla
  Web Push w G10 — wymaga jawnej zgody właściciela, nie domyślnego
  założenia.

**Powiadomienia na zegarku NIE wymagają żadnej z powyższych decyzji**
— przychodzą automatycznie z G10 (§18.1), gdy ten zostanie
odblokowany przez G5.

## 19. Przypomnienia/alarm w tle na iOS Safari — czy potrzebny wrapper natywny wcześniej niż planowano (2026-11-15)

Zarejestrowane ryzyko ("Zarejestrowane ryzyka" w ROADMAP): czy
ograniczenia iOS Safari w wykonywaniu kodu w tle oznaczają, że
ControlBalance potrzebuje natywnego wrappera (Capacitor) wcześniej,
niż zakładał plan (dopiero przy G6). Faza teorii, zero kodu.

### 19.1. Dwa odrębne mechanizmy, które łatwo pomylić

- **Zwykły JS `setTimeout`/licznik działający, gdy appka jest
  zminimalizowana** — (cite index="6-1">masz około trzech sekund, zanim zostaniesz zawieszony, bo cały Safari jest zawieszany — Safari wstrzymuje wykonywanie JavaScript, wszystko — to samo dzieje się z zainstalowaną PWA</cite>. Zero szans na "cichy" timer działający w tle, nawet na chwilę, niezależnie od roku/wersji iOS — to fundamentalna zasada systemu, nie błąd do naprawienia.
- **Web Push doręczony przez serwer w konkretnym momencie** — zupełnie inny mechanizm, nie zależy od tego, czy appka/Safari działa: (cite index="21-1">powiadomienia push będą docierać nawet gdy appka nie jest uruchomiona</cite>, bo to system operacyjny (Apple Push Notification service) budzi Service Worker na chwilę tylko do obsłużenia konkretnego push-a, nie appka sama licząca czas.

### 19.2. "Lokalne, zaplanowane na przyszłość" powiadomienia (bez serwera) — potwierdzony martwy punkt

Dokładnie to, czego by ControlBalance chciał dla przypomnień typu "o 7:00 pobudka" bez własnego backendu (czyli dziś, przed G5) — **Notification Triggers API** — istniało jako eksperyment w Chrome, ale: (cite index="50-1">brak wsparcia w przeglądarce, zarówno w Firefox jak i Safari, czyni to obecnie trochę ślepym zaułkiem dla mojego przypadku użycia</cite>. Potwierdzone wprost na forum Apple Developer: (cite index="32-1">jeśli chodzi o "zaplanowane powiadomienia" z punktu widzenia standardów webowych, to coś takiego nie istnieje w standardzie Notifications API</cite> — (cite index="32-1">ktoś prosił o to wiele lat temu, ale to było przed tym, jak jakakolwiek implementacja Web Push zaczęła działać bez uruchomionej przeglądarki</cite>. Google formalnie wycofał się z tego kierunku dla PWA: dokument projektowy Notification Triggers wylicza jako jedną z zaakceptowanych alternatyw (cite index="42-1">zaplanuj lokalne zdarzenie w kalendarzu [systemowym]</cite> — czyli nie przez web.

### 19.3. Background Sync / Periodic Background Sync na iOS — zamknięte, nie "jeszcze niezaimplementowane"

Zweryfikowane na 2026, nie z przestarzałego źródła: (cite index="13-1">Background Sync API — niezaimplementowane; Periodic Background Sync — niedostępne; Background Fetch — niewsparte; Web Background Synchronization — niedostępna</cite>, w konsekwencji PWA (cite index="13-1">nie mogą synchronizować danych, gdy appka jest zamknięta</cite>. Potwierdzone niezależnie, z realnym pomiarem: (cite index="62-1">na iOS synchronizacja w tle zatrzymuje się po 30 sekundach, ograniczając funkcjonalność</cite>. Tabela kompatybilności z niezależnego źródła referencyjnego potwierdza to jako stan na bieżąco aktualizowany, nie archaiczny: (cite index="63-1">Background Sync: nie; Periodic Background Sync: nie; Background Fetch: nie</cite>.

(Jedno znalezione źródło twierdziło przeciwnie — że Periodic Background Sync działa na Safari 16.4+ i "ciachnęło ruch polling o 40%" — ale ten sam artykuł miesza to z File System Access API w tej samej tabeli w sposób niespójny z każdym innym źródłem, w tym bezpośrednią dokumentacją WebKit/Apple Developer Forums i MDN; odrzucone jako niewiarygodne, nie wzięte pod uwagę w konkluzji).

### 19.4. Wniosek — wrapper natywny NIE jest potrzebny wcześniej niż zakładano

Sformułowanie ryzyka w ROADMAP zakładało, że problem to "czy potrzebujemy natywnego kodu, bo web nie da sobie poradzić z przypomnieniami w tle". Po zbadaniu: ControlBalance **nigdy nie zakładał lokalnych liczników działających z zamkniętą appką** — już dziś przypomnienia/alarm działają tylko, gdy appka jest otwarta (fundamentalna zasada V1, niezależna od iOS). Jedyna droga do powiadomienia o konkretnej godzinie z zamkniętą appką, która realnie działa na iOS, to **Web Push wysłany przez serwer w odpowiednim momencie** — a to jest dokładnie to, co **G10 już zakłada** (serwer wysyłający push), nie nowy wymóg. Innymi słowy: problem opisany w ryzyku jest już rozwiązany przez istniejący plan (G5 → G10), nie wymaga ani wcześniejszego wrappera natywnego, ani zmiany kolejności. Wrapper natywny byłby potrzebny tylko w jednym scenariuszu, którego ControlBalance nie planuje: chcieć lokalnych, zaplanowanych przypomnień **bez żadnego serwera** — tego web nie potrafi na iOS w żadnej obecnie dostępnej formie (§19.2), ale to nie jest dzisiejszy cel.

**Rekomendacja:** zamknąć ten punkt ryzyka jako wyjaśniony, bez zmiany planu. Żadna akcja teraz.

## 20. Projekt ekranu "Sklep" (marketplace komponentów) — faza teorii (2026-11-15)

Kontekst: po grupowaniu modułów wg `container` (§7ze) właściciel sprecyzował
właściwy pomysł — nie kosmetyczna zmiana pigułek, a osobny, stały ekran
"Sklep", gdzie użytkownik przegląda dostępne komponenty (dziś: 6
wbudowanych; w przyszłości: też od innych developerów), każdy jako
samodzielny, "pobieralny" element (w słowniku właściciela: "kontener" —
UWAGA na konflikt nazewnictwa: to NIE to samo co pole `container` z §17,
które jest kategorią domenową grupującą kilka modułów, nie pojedynczym
modułem). Właściciel zdecydował: zastąpić obecny mechanizm pigułek
całkowicie (nie współistnieć), ale na pytanie "gdzie w nawigacji" zlecił
właściwy research (dokumentacja, artykuły, dyskusje społeczności —
PyPI/GitHub/HuggingFace i inne, bez ograniczeń geograficznych) zamiast
wybierać z gotowych opcji z góry.

### 20.1. Rozróżnienie, które się powtarza w KAŻDYM zbadanym precedensie

Każdy zbadany system plugin/marketplace rozdziela dwa różne tryby, nawet
jeśli żyją w jednym miejscu UI:

1. **Zarządzanie już obecnymi elementami** (włącz/wyłącz/odinstaluj) —
   zawsze prosta, zwarta lista.
2. **Odkrywanie nowych elementów** (przeglądanie katalogu, opisy,
   oceny, wyszukiwanie) — zawsze bogatszy widok z kartami/opisami.

Potwierdzone na najnowszym, aktywnym przykładzie narzędzi agentowych:
(cite index="139-1">strona Pluginów ma trzy zakładki: Zainstalowane — zarządzanie zainstalowanymi pluginami; Marketplace — przeglądanie i instalacja z konfigurowanych marketplace'ów; Wszystkie dostępne — wyszukiwanie across all marketplaces</cite>. Ten sam wzorzec w natywnym menedżerze CLI: (cite index="142-1">interaktywny panel CLI do zarządzania pluginami — Tab (albo kliknięcie zakładki), by przełączać się między Zainstalowane i Odkryj</cite>, ze spacją do (cite index="142-1">przełączania włącz/wyłącz na zainstalowanym pluginie</cite>.

### 20.2. Gdzie to miejsce żyje w nawigacji — najważniejsze, bardzo aktualne odkrycie

**Home Assistant Community Store (HACS)** jest tu kluczowym precedensem,
bo przeszedł pełny cykl życia TEJ SAMEJ decyzji, jaką teraz podejmuje
ControlBalance — i zrobił to w listopadzie 2026, czyli w trakcie tej
sesji badawczej:

- **Faza "zewnętrzny dodatek, osobna, widoczna ikona":** (cite index="122-1">HACS to menedżer trzecich stron, który dokłada interfejs sklepu do Twojego sidebara, pozwalając przeglądać, instalować i aktualizować integracje</cite> — dokładnie to, o co prosi właściciel (stały, widoczny punkt nawigacji).
- **Faza "wchłonięcie do jądra produktu, listopad 2026":** (cite index="116-1">Home Assistant wciąga HACS do Core jako wbudowany komponent nazwany Marketplace, dający społecznościowym integracjom, kartom dashboardu, tematom i szablonom miejsce w Ustawieniach</cite> — potwierdzone niezależnie: (cite index="123-1">Home Assistant 2026.11 wbudowuje HACS na stałe: Community Store nazywa się teraz Marketplace i znajduje się w Ustawieniach</cite>, z zakładkami Odkryj/Przeglądaj/Zainstalowane.

**Wniosek z tego pojedynczego, ale bardzo wymownego precedensu:** gdy
funkcja była zewnętrznym dodatkiem bez pełnej integracji, dostała
WŁASNĄ, stałą ikonę w głównej nawigacji — to był sposób na "zaistnienie"
obok reszty produktu. Gdy ta sama funkcja stała się częścią jądra
produktu (pierwszej klasy, nie dodatkiem), deweloperzy przenieśli ją
Z POWROTEM do Ustawień — bo "zarządzanie zainstalowanymi elementami
appki" jest naturalnie czynnością konfiguracyjną, nie codziennym
narzędziem zasługującym na osobne miejsce w głównej nawigacji.

### 20.3. Pozostałe precedensy potwierdzają ten sam wzorzec

- **Obsidian (narzędzie do notatek, podobny profil użycia do
  ControlBalance — rzadkie zmiany konfiguracji, nie częste jak w IDE):**
  (cite index="90-1">Otwórz Ustawienia → Community plugins → Browse, by przeglądać dostępne wtyczki, wybierz wtyczkę → Zainstaluj</cite>. Zarządzanie już zainstalowanymi: (cite index="97-1">sekcja listuje wszystkie zainstalowane wtyczki community — można włączyć/wyłączyć, odinstalować, wejść w ustawienia wtyczki</cite>. Zero osobnej ikony w głównej nawigacji — wszystko w Ustawieniach, "Browse" jako dodatkowy krok W GŁĘBI tej samej sekcji.
- **Shopify (profil użycia bliższy ControlBalance Budżetowi niż IDE —
  rzadkie przeglądanie, częste korzystanie z już zainstalowanego):**
  zarządzanie zainstalowanymi appkami żyje w głównej nawigacji sklepu
  ("Apps"), ale to WYNIK tego, że jest tam dziesiątki realnych,
  zewnętrznych aplikacji do zarządzania — (cite index="153-1">strona Moje Aplikacje pokazuje wszystkie aktualnie zainstalowane aplikacje... przypnij często używane aplikacje do lewego sidebara... Przejdź do Shopify App Store, by znaleźć dodatkowe aplikacje</cite> — odkrywanie NOWYCH aplikacji to osobny, cięższy ekran (App Store), nie ten sam co zarządzanie już zainstalowanymi.
- **VS Code (jedyny zbadany precedens, gdzie przeglądanie/włączanie
  wtyczek JEST stałą ikoną głównej nawigacji)** — ale to nie przypadek:
  dyskusja projektowa nad podobnym wyborem w konkurencyjnym edytorze
  wylicza to jako OSTATNIĄ z trzech rozważanych opcji, wybraną tylko
  dlatego, że "(cite index="69-1">przy VS Code często włączam/wyłączam wtyczki — sidebar sprawia, że to szybsze</cite>", czyli ekstremalnie wysoka częstotliwość akcji (programiści robią to wielokrotnie dziennie), nieobecna w ControlBalance (włączanie modułu to rzadka, jednorazowa decyzja, nie codzienna czynność). Ta sama dyskusja nazywa wariant "Ustawienia" wprost: "(cite index="69-1">łatwy dostęp / dobra wykrywalność, bo użytkownik i tak prawdopodobnie otworzy Ustawienia</cite>" — z jedynym minusem "(cite index="69-1">nie wygląda, jakbyśmy mieli 'App Store' wewnątrz appki</cite>" — czysto estetyczny koszt, nie funkcjonalny.

### 20.4. Wniosek i rekomendacja

Rozróżnienie częstotliwości użycia jest decydujące, nie samo istnienie
funkcji "sklep". ControlBalance jest dziś bliżej profilu
Obsidian/Shopify-installed-apps/HACS-po-2026.11 (rzadkie włączanie
modułu, raz na jakiś czas) niż profilu VS Code (dziesiątki przełączeń
dziennie) — **nic nie uzasadnia dawania temu ekranowi osobnej, stałej
ikony w dolnym barze obok Dziś/Plan/Zadania/Dieta**, które są
narzędziami codziennego, wielokrotnego użycia (ta sama zasada, którą
właściciel już zatwierdził przy przycinaniu nawigacji w §7y).

**Rekomendacja — dwupoziomowa struktura W TYM SAMYM miejscu, gdzie
dziś żyją pigułki (drawer ☰ → "Profil i moduły"), nie nowa ikona:**

1. **Dziś (zero zewnętrznego katalogu, 6 wbudowanych modułów):** ekran
   "Sklep" zastępuje pigułki — karty z ikoną/opisem/przyciskiem
   "Dodaj"/"Odłącz" per moduł, pogrupowane wg `container` (reuse
   grupowania z §7ze) — czysto wizualna poprawka (karty > pigułki),
   zero nowej architektury, bo "pobranie" to wciąż tylko toggle
   lokalnej widoczności (zero sieci, jak dziś).
2. **W przyszłości (realny katalog od innych developerów, wymaga
   serwera — G5+):** dokładnie ten sam ekran dostaje drugą zakładkę
   "Przeglądaj"/"Odkryj" (wzorem Obsidian Browse / HACS Marketplace /
   antigravity Discover) — WYŁĄCZNIE wtedy ma sens osobna, stała ikona
   w nawigacji, bo wtedy przeglądanie/odkrywanie staje się realną,
   częstą czynnością, nie jednorazowym ustawieniem.

Innymi słowy: budować "Sklep" TERAZ jako lepszy, karciany odpowiednik
dzisiejszego miejsca (drawer), żeby był gotowy konceptualnie na
przyszłe "Przeglądaj" — ale NIE jako nowy, stały przycisk dolnego bara
już teraz, bo research wprost pokazuje, że to przedwczesne (ten sam typ
błędu, przed którym ostrzega Smart Failure Handling — budowanie
infrastruktury/promocji funkcji na zapas, bez realnego dzisiejszego
uzasadnienia częstotliwością użycia).

## 21. "Prawdziwy" profil — dane osobowe (płeć/waga/wzrost) wspólne dla modułów, faza teorii (2026-11-15)

Kontekst: właściciel zauważył, że zanim buduje się kolejne moduły, powinien
istnieć jeden "prawdziwy" profil z danymi o osobie (płeć, waga, wzrost
itp.), z którego inne moduły (np. Dieta — kalorie) mogłyby korzystać,
zamiast każdy moduł trzymał własne, izolowane dane. Explicite zlecony
research wg tej samej procedury co §20: dokumentacja, opisy naukowe,
artykuły techniczne i dyskusje społeczności (PyPI, GitHub, HuggingFace
itd., bez ograniczeń geograficznych/politycznych), przed implementacją.

### 21.1. Wzór na BMR/TDEE — jaki standard i jakie pola realnie wymaga

Mifflin-St Jeor (1990) jest zgodnie wskazywany (Academy of Nutrition and
Dietetics, liczne źródła wtórne) jako najlepiej zweryfikowany ogólny wzór
BMR dla zdrowych dorosłych — trafność ±10% dla 82% osób, lepsza niż
starszy Harris-Benedict (73%):

> Mifflin-St Jeor Equations: Men: BMR = (10 x weight_kg) + (6.25 x
> height_cm) - (5 x age) + 5; Women: ... - 161

Kluczowe: wzór wymaga WYŁĄCZNIE 4 pól — płeć, wiek, wzrost, waga. TDEE =
BMR × mnożnik aktywności (1.2–1.9 wg poziomu ruchu). To jest realny,
minimalny, dobrze zdefiniowany zestaw danych, nie spekulacja.

Dokładnie ten sam zestaw pól (płeć/wiek/wzrost/waga + poziom aktywności)
powtarza się jako "profil użytkownika" w KAŻDYM przeglądniętym projekcie
open-source liczącym kalorie (NutriGuide-Flutter `user_profile.dart`,
Supabase schema z `app-features` przewodnika, Django NutriLog, MCP
Nutrition server z zasobem `nutrition://profile` konsumowanym przez
`nutrition://targets`) — zawsze jako JEDEN wspólny obiekt, z którego
liczy się kalorie, nigdy jako duplikat per-funkcja.

### 21.2. Precedens: FHIR Patient resource — kanoniczny, współdzielony "profil osoby"

Najsilniejszy, branżowy precedens dla dokładnie tego wzorca (jeden
kanoniczny zbiór danych o osobie, z którego korzysta wiele niezależnych
modułów/zasobów) to zasób `Patient` w standardzie HL7 FHIR:

> Because the Patient resource is central to nearly every FHIR-based
> integration, it often serves as the foundation for linking other data
> such as encounters, conditions, lab results, or clinical documents.

Innymi słowy: FHIR nie duplikuje danych demograficznych w każdym module
klinicznym — każdy moduł (`Observation`, `Condition`, `Encounter`...)
odwołuje się do jednego `Patient`. To jest dokładnie kierunek, o który
pyta właściciel.

### 21.3. Słabszy precedens z przeciwnym ostrzeżeniem: Home Assistant "person"

Home Assistant ma encję `person`, ale HISTORYCZNIE zaprojektowaną wąsko
(głównie lokalizacja/device_tracker) — społeczność od lat zgłasza prośby
o możliwość dopisania własnych atrybutów, bez pełnego wsparcia:

> Allow integrations to extend the UI fields of persons (or other
> integrations) — It would be great if integrations could extend the data
> you can add to other aspects of home assistant like the person
> integration

Wniosek stąd: jeśli centralny profil projektuje się ZBYT wąsko od
początku, późniejsze dociąganie pól przez inne moduły jest bolesne. Dla
ControlBalance: lepiej dać profilowi od razu kilka pól (nie dokładać
jednego na szybko dla Diety), żeby Aktywność/inne mogły skorzystać bez
przebudowy.

### 21.4. Nazewnictwo i wzorzec DDD: to NIE nowy koncept, to "Shared Kernel"

Krytyczne dla uniknięcia KOLEJNEGO konfliktu nazewnictwa (po "kontener"
z §20) — właściciel używa słowa "profil" dla tego pomysłu, a "profil" W
TYM REPOZYTORIUM już oznacza coś konkretnego: G8 `UserProfile`
(`profiles.js`) — nazwany zestaw włączonych modułów, czyli "osoba
używająca appki i to, co ma włączone". Dobra wiadomość: to NIE trzeci,
osobny koncept — dane biometryczne (płeć/wiek/wzrost/waga) naturalnie
należą do TEJ SAMEJ osoby, którą G8 `UserProfile` już reprezentuje.
Rozwiązanie: wzbogacić istniejący profil, nie wymyślać nowego.

Nazwa wzorca z Domain-Driven Design dla "małego fragmentu danych
współdzielonego świadomie przez wiele modułów, bez duplikacji": Shared
Kernel.

> In some situations, despite our desire to have completely isolated and
> decoupled components, it makes sense for some domain code to be shared
> by multiple components. [...] we should keep the shared kernel small,
> and be very careful when changing it so we don't inadvertedly break
> other code using it.

To dokładnie opisuje, co ma się stać: mały, jawny zestaw pól na profilu
+ jedna funkcja licząca (`bodyMetrics.js`), którą Dieta (dziś) i
Aktywność (potencjalnie w przyszłości — spalanie kalorii wg MET × waga)
mogą obie konsumować, bez duplikowania wzoru czy pól.

### 21.5. Waga: pole statyczne czy historia w czasie?

Jeden przegląd referencyjnego schema (Supabase, przewodnik
`rapidevelopers.com`) explicite ROZDZIELA dane statyczne (`user_profiles`:
dob, height_cm, gender) od wagi, którą trzyma jako OSOBNY log w czasie
(`weight_logs: user_id, date, weight_kg`) — bo wzrost/płeć się nie
zmieniają, a waga owszem.

Decyzja dla V1 (Smart Failure Handling — nie budować funkcji śledzenia
wagi w czasie, o którą nikt nie prosił): `weightKg` jako JEDNA, aktualna
wartość na profilu, nie historia/log. Jeśli w przyszłości pojawi się
realna potrzeba trendu wagi (np. moduł "Waga" albo wykres w Aktywności),
naturalnym krokiem będzie dodanie osobnego logu analogicznego do
`weight_logs` z referencji — bez zmiany już istniejącego pola
`weightKg` (ono zostaje jako "aktualna wartość", log by był dodatkiem).

### 21.6. Wniosek / rekomendacja

1. Wzbogacić istniejący G8 `UserProfile` (profiles.js) o opcjonalne pola:
   `sex`, `birthYear`, `heightCm`, `weightKg`, `activityLevel` — zero
   nowego konceptu/nazwy, zero nowego store'u.
2. Nowy mały wspólny moduł `bodyMetrics.js` (Shared Kernel) z
   `calculateBMR`/`calculateTDEE` (Mifflin-St Jeor) — jedyne miejsce ze
   wzorem, gotowe do reużycia przez kolejne moduły.
3. Dieta konsumuje to jako PODPOWIEDŹ (przycisk "Użyj" przy istniejącym,
   ręcznym polu celu kalorycznego) — nie automatyczne nadpisanie. Zero
   zmiany zachowania dla kogoś, kto nie wypełni nowych pól.
4. Waga jako pojedyncza aktualna wartość, nie historia (patrz 21.5) —
   świadomie odłożone na przyszłość, nie teoria bez potrzeby.

Zaimplementowane tego samego dnia, patrz ARCHITECTURE_MANIFEST.md §7zg.

## 22. Ekran "Profil" jako realny kontener tożsamości, nie pola w drawerze — faza teorii (2026-11-15)

Kontekst: właściciel odrzucił wdrożenie z §21 — dane biometryczne
wylądowały jako kolejny blok pól upchnięty w ogólnej karcie szuflady
(razem z Wygląd/Dane/eksport), nie jako "realny kontener Profil".
Podkreślił: trendy projektowe i estetyka appki mają znaczenie, nie tylko
funkcja. Zlecony ten sam research co zawsze: dokumentacja, artykuły,
dyskusje społeczności.

### 22.1. Profil ≠ Ustawienia — to jest realne, nazwane rozróżnienie w UX

Nie jest to subiektywna preferencja właściciela — to utrwalony wzorzec:

> A profile screen lets users see and edit their identity and reach
> settings. [...] The profile is a hub, not a dumping ground; the best
> ones surface the few things people actually came for and tuck the rest
> away neatly. [...] Put identity and the few most-used actions on the
> profile, and move the long tail (notifications, privacy, account
> management) into a settings screen one tap away.

Dane ilościowe z analizy 809 aplikacji mobilnych potwierdzają, że
"Profil" to osobny, powszechny typ ekranu, nie podkategoria Ustawień:
Ustawienia występują w 71,4% (578/809) aplikacji, Profil w 58,0%
(469/809) — oba powszechne, ale TRAKTOWANE JAKO ODRĘBNE ekrany w
większości analizowanych aplikacji.

### 22.2. Ostrzeżenie: chowanie Profilu/Ustawień głęboko w zakładce jest złym wzorcem

> placing Profile and Settings under the Library tab is quite wrong.
> There is a great irony here. You are hiding Profile and Settings in
> Library while trying to give user an easier experience.

To jest dokładnie błąd, który popełniłem w §21 — nie schowanie w
zakładce, ale schowanie w NIEROZRÓŻNIONEJ liście pól wewnątrz ogólnej
karty ustawień, bez własnej tożsamości wizualnej.

### 22.3. Wzorzec "hero tożsamości" na górze ekranu/karty

> Account section at the top. The user's profile is the first thing
> they see — it anchors them and confirms they are in the right place.
> The navigation link leads to a detail screen for editing profile
> fields.

> Identity header: Avatar, name, maybe one stat. [...] How much personal
> data should a profile show? Only what is needed.

### 22.4. Gdzie w nawigacji — drawer jako wejście, ale WŁASNY ekran, nie pole w karcie

> The hamburger menu shines when used for secondary features like
> Settings, Profile, or Help - areas users visit occasionally rather
> than frequently.

> Bottom navigation works best when your app has three to five main
> destinations.

ControlBalance ma już 5 pozycji w dolnym barze (§7zf, decyzja właściciela
o stałym "Sklepie") — to górna granica rekomendowana w źródłach. Dodanie
"Profilu" jako 6. ikony dolnego bara przekroczyłoby ją bez uzasadnienia
częstotliwością (edycja danych biometrycznych to rzadka czynność, nie
codzienna). Drawer jako punkt wejścia jest więc prawidłowym miejscem —
ALE musi prowadzić do WŁASNEGO ekranu (jak "Sklep"), nie do pól wewnątrz
karty szuflady.

### 22.5. Precedens z TEJ SAMEJ domeny (open-source, health/mood tracker)

FeelFine (GitHub, Kotlin/Compose, tracker samopoczucia/aktywności — ta
sama domena co ControlBalance) trzyma dane osobowe (płeć/waga/data
urodzenia) w DEDYKOWANYM onboardingu + odrębnym ekranie `ProfileFragment`
(`ui/profile/`), oddzielnym od ekranu wyniku dnia (`ui/score/`) — nie
jako pola w ogólnym ustawieniu.

### 22.6. Wniosek / rekomendacja

1. "Profil" staje się WŁASNYM ekranem (`view-profile`), analogicznie do
   promocji "Sklepu" (§7zf) — nie polami w karcie drawera.
2. Wejście z drawera (☰ → "Profil") — zgodnie z 22.4, nie jako 6. ikona
   dolnego bara (przekroczyłaby rekomendowane 3-5 pozycji bez
   uzasadnienia częstotliwością).
3. Ekran ma hero tożsamości na górze (inicjał w kole + nazwa profilu),
   DOPIERO pod tym przełącznik profili i karta danych biometrycznych —
   identyfikacja przed formularzem (22.3).
4. Generyczne ustawienia aplikacji (Wygląd, Dane/backup) ZOSTAJĄ w
   drawerze — to nie są dane o osobie, nie należą do Profilu (22.1).

Zaimplementowane tego samego dnia, patrz ARCHITECTURE_MANIFEST.md §7zh.

## 23. Dwupoziomowa nawigacja (stały pasek systemowy + "Dock" modułów) — faza teorii (2026-11-15)

Kontekst: właściciel wciąż niezadowolony po §22 — "Profil dalej nie jest
osobnym kontenerem", a szuflada (menu) wciąż zaśmiecona (10 płaskich
przycisków + ustawienia w jednej karcie). Zaproponował koncepcję: DWA
paski nawigacji — jeden STAŁY (Profil, Menu, może coś innego), drugi z
WYBRANYMI kontenerami, ewentualnie "ruchomy jak na Macu" (dock).
Zlecony ten sam research co zawsze.

### 23.1. iOS/macOS Dock: STAŁA POZYCJA, ZMIENNA ZAWARTOŚĆ — nie dwa ruchome paski

Kluczowe odkrycie — Dock nie jest "ruchomym paskiem". Jest JEDNYM
paskiem o STAŁEJ pozycji (zawsze w tym samym miejscu ekranu), którego
ZAWARTOŚĆ jest konfigurowalna przez użytkownika (przeciąganie ikon):

> The dock is the row of apps that stays visible across all home
> screen pages. Because it's always within reach, it's best reserved
> for apps you open constantly.

> On both macOS and iOS, the Dock is a translucent rectangle [...] that
> contains a customizable group of icons representing our most-used
> apps. [...] We can add, subtract, or rearrange the icons on the Dock
> with simple drag gestures.

To rozwiązuje nieporozumienie z prośby właściciela: nie potrzeba
DWÓCH ruchomych pasków — potrzeba JEDNEGO paska o stałej roli (dzisiejszy
dolny bar), którego zawartość user świadomie WYBIERA, zamiast dostawać
5 na stałe zakodowanych przycisków.

### 23.2. Realne, zweryfikowane precedensy: "zablokowane kotwice + wybierane środkowe pozycje"

Dokładnie ten wzorzec (nie teoria — działające produkty) występuje
wielokrotnie:

> Open More → Personalize in the Taskito Android app. From there,
> select which pages you want in the bottom bar and drag them into the
> order you prefer. [...] You can have up to 5 tabs in total, including
> Timeline (always first) and More (always last). That gives you up to
> 3 fully customizable middle tabs.

> I've implemented a feature where users can reorder their bottom
> navigation items, with the top 4 showing directly and the rest going
> into an overflow menu. There's also a settings screen where they can
> drag and reorder screens as they like. [...] this probably does sit
> somewhere between global nav and customizable content.

Ten sam wzorzec (pozycje zablokowane na brzegach, środek wybierany przez
użytkownika) potwierdzony też w Salla, Tapcart, Jellywatch/jellyfin —
to nie eksperyment jednej appki, to powtarzający się, działający wzorzec
w wielu niezależnych produktach.

### 23.3. OSTRZEŻENIE z realnego case study — ręczne "Edit"-owanie menu zwykle PRZEGRYWA

Ważne dla rzetelności (nie tylko argumenty za): udokumentowany pivot
Bloomberg Professional (prawdziwy produkt, nie teoria):

> In the second iteration of the menu redesign [...] customization
> functionality was also introduced. Via an "Edit" button, users could
> not only reorder, but also resize, the menu items. [...] Edit requires
> too much work. For those who knew about the feature, there was another
> hurdle to overcome – getting them to actually put in the work. This is
> the dilemma of customization. [...] The editable menu provided all the
> flexibility, but it relied heavily on the users. It didn't work.

Bloomberg przeszedł na PERSONALIZACJĘ (system sam proponuje, na bazie
zachowania), nie czystą "edycję" wymagającą osobnego trybu "Edit" +
przeciągania. Akademicki przegląd (CHI '04, Springer) daje niuans: users
CAN engage effectively z adaptable menus, gdy mechanizm jest "flexible,
easy-to-use and easy-to-understand" — awaria Bloomberga była w
WYKONANIU (osobny tryb Edit, zmiana rozmiaru), nie w samej koncepcji
wyboru pozycji.

**Dla ControlBalance to akurat NIE jest ryzykiem** — mechanizm wyboru
JUŻ ISTNIEJE i działa (ekran "Sklep", Dodaj/Odłącz, §7zf) — nie trzeba
budować NOWEGO trybu "Edit" z przeciąganiem. Trzeba tylko POŁĄCZYĆ
istniejący wybór z zawartością dolnego bara, zamiast trzymać je jako
dwie niezależne rzeczy (Sklep włącza/wyłącza widoczność modułu GDZIEKOLWIEK,
ale to co faktycznie trafia do dolnego bara jest wciąż zakodowane na
sztywno w HTML).

### 23.4. Top app bar jako miejsce dla elementów systemowych (Profil, Menu)

> The top app bar contains actions and content based on the current
> screen in an app. [...] the top app bar can also contain consistent
> elements across an app.

To jest dokładnie to, czego "Profil" potrzebuje, żeby poczuć się jak
realny, ODRĘBNY kontener: stała ikona w PRAWDZIWIE stałym miejscu (nie
pozycja #1 na liście 10 pozycji w drawerze), widoczna z KAŻDEGO ekranu,
nie wymagająca otwierania szuflady żeby się do niej dostać.

### 23.5. Drawer jako lista WSZYSTKICH miejsc jest poprawnym wzorcem (jeśli nie miesza ról)

> Although the navigation drawer can hold more than five navigation
> destinations, the pattern is not as ideal as the navigation bar.

Drawer skalując się do wielu pozycji jest zgodny z wzorcem — problem w
§21/§22 nie był "za dużo pozycji w drawerze", był MIESZANIEM ról
(nawigacja + tożsamość + ustawienia aplikacji w jednej niezróżnicowanej
karcie).

### 23.6. Wniosek / rekomendacja

Trzyczęściowa struktura (nie dwa ruchome paski, jeden dodatkowy STAŁY +
przedefiniowanie roli istniejącego):

1. **Nowy, mikroskopijny pasek górny (stały, systemowy)**: ikona
   Profilu (awatar z inicjałem, §22) po lewej + ikona Menu (☰) po
   prawej. Zawsze te same 2 ikony, na każdym ekranie, zero
   konfigurowalności — to jest odpowiedź na "Profil jako realny
   kontener": własne, zawsze widoczne miejsce, nie pozycja na liście.
2. **Dolny bar = "Dock"**: ta sama fizyczna belka co dziś, ale jej
   zawartość to moduły, które user WŁĄCZYŁ w Sklepie (Dodaj/Odłącz),
   nie sztywno zakodowane 5 przycisków. "Dziś" zostaje zakotwiczone na
   stałe po lewej (zawsze potrzebny punkt odniesienia, wzorem "Timeline
   always first" z Taskito), "Sklep" zakotwiczone po prawej (zawsze
   trzeba móc dodać/odłączyć kolejny moduł, wzorem "More always last").
   Środek (do 3 pozycji, mobile-first limit 3-5 z §7.3) wypełniają
   WŁĄCZONE moduły z własnym widokiem, w kolejności włączenia — bez
   nowego trybu "Edit"/przeciągania (ryzyko z 23.3), bo mechanizm wyboru
   już istnieje (Sklep).
3. **Drawer wraca do jednej, czystej roli**: lista WSZYSTKICH miejsc
   (łącznie z tymi bez slotu w Dock) + ogólne ustawienia aplikacji —
   bez Profilu (ma już własną ikonę) i bez pretensji do bycia czymkolwiek
   innym.

Zaimplementowane tego samego dnia, patrz ARCHITECTURE_MANIFEST.md §7zi.
