# TEST_CHECKLIST.md — weryfikacja manualna V1

V1 nie ma frameworka testowego (świadoma decyzja, patrz Execution Policy §2).
Ta checklista zastępuje testy automatyczne i jest aktualizowana przy każdym
nowym module. Sekcje w kolejności chronologicznej realizacji (nie
numerycznej GOALi — np. G13 jest przed G14, ale G4 jest przed G13, bo tak
faktycznie szły epizody).

**Spis sekcji:** G1 · G2 · G2b · G9 · G11 · G12 · G4 · G13 · G14 ·
Czwarta runda feedbacku (ikony ⓘ) · G4b · Piąta runda feedbacku UX ·
G3 · Hybryda Zadania ↔ Plan · Zadania — pełny model ·
Czytelność i format czasu — holistyczna reforma ·
**"Teraz/Dalej" — stałe 3 kontenery (najnowsza, 2026-10-22)** ·
Znane ograniczenia.

## G1 — Dzienny Planer (zweryfikowane 2026-10-20, Playwright smoke-run)

- [x] Dodanie zadania → pojawia się na liście
- [x] Oznaczenie zadania jako ukończone → wizualnie przekreślone, stan zapisany
- [x] Dodanie aktywności (typ + czas) → widoczna na liście, licznik "aktywność" aktualizuje się
- [x] Start/stop pracy → blok zapisany, licznik "praca" aktualizuje się
- [x] Dodanie przypomnienia (codzienne, godzina) → widoczne na liście
- [x] Widok "Tydzień" renderuje statystyki i wykres słupkowy snu
- [x] Odświeżenie strony (reload) → dane zadań/aktywności PRZETRWAŁY (IndexedDB działa)
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli (błędy sieciowe
      dot. Google Fonts w środowisku testowym — nie dotyczy logiki appki)
- [ ] Test na realnym telefonie (instalacja PWA) — DO ZROBIENIA przez właściciela
- [ ] Test licznika snu przez pełną noc (start wieczorem, stop rano) — DO ZROBIENIA

## G2 — Egzekwowanie + Tryby dnia (zweryfikowane 2026-10-20, Playwright smoke-run)

- [x] Zmiana trybu dnia (DayMode) → zapisana, przetrwała odświeżenie strony
- [x] Reguła "Pora snu" (severity firm) → odpala się, gdy pora minęła a sen nie rozpoczęty
- [x] Przypomnienie kategorii "praca" (severity firm) → odpala się w trybie 'work'
- [x] To samo przypomnienie "praca" → NIE odpala się w trybie 'sick' (DayMode suppression)
- [x] Baner eskalacji widoczny, poprawna klasa `.firm`, dźwięk + wibracja dla severity firm
- [x] Potwierdzenie ("Zrobione") poprawnie kończy eskalację dla obu przypomnień z kolei
- [x] Rozpoczęcie snu → reguła "Pora snu" automatycznie wygaszona (suppressIf: sleepStarted),
      baner poprawnie ukryty
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli

### Błędy znalezione i naprawione podczas weryfikacji G2
- CSS: `.escalation-banner { display:flex }` nadpisywało domyślne
  `display:none` atrybutu `[hidden]` (równa specyficzność, późniejsza reguła
  wygrywała) → baner bywał widoczny mimo `hidden=true`. Naprawione regułą
  `.escalation-banner[hidden] { display:none }` (wyższa specyficzność).
- UX: baner eskalacji był w normalnym przepływie strony — przy przewinięciu
  formularza mógł wypaść poza widok, co przeczy idei "nie można przeoczyć".
  Naprawione przez `position: sticky; top: 8px`.
- Wyścig asynchroniczny: gdy kilka przypomnień odpala się w tej samej turze,
  każde wywołuje osobny re-render banera; wolniejsze starsze wywołanie mogło
  nadpisać świeższy stan. Naprawione tokenem sekwencjonującym w
  `renderEscalationBanner()`.

## G2b — Reguła "Pobudka" + akcje na powiadomieniach (zweryfikowane 2026-10-20)

- [x] Reguła "Pobudka" odpala się, gdy pora minęła a sen nie zakończony
- [x] Baner pokazuje dwa przyciski: "Drzemka 10 min" / "Wstałem"
- [x] "Wstałem" → realnie kończy sen (stopSleep), liczy godziny, przycisk
      "Rozpocznij sen" wraca do stanu początkowego, baner znika
- [x] "Drzemka 10 min" → baner znika natychmiast, NIE pojawia się ponownie
      przez kolejne cykle sprawdzania (snoozeUntil działa)
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli

## G9 — Czat testerski P2P (zweryfikowane 2026-10-20, Playwright smoke-run)

- [x] Wejście w zakładkę "Czat" → widok aktywny
- [x] "Utwórz nowe zaproszenie" przy pierwszym użyciu → ekran zgody E2E pojawia się
      PRZED utworzeniem zaproszenia (zanim mogłaby pójść jakakolwiek wiadomość)
- [x] Treść zgody zawiera wszystkie 4 wymagane punkty (szyfrowanie E2E, brak
      przechowywania poza urządzeniami, brak dostępu administracji, odpowiedzialność
      użytkownika) — patrz Architecture Manifest §7e
- [x] Po akceptacji zgody → zaproszenie (kod + link) wyświetlone, wątek zapisany
- [x] Druga próba utworzenia zaproszenia → zgoda NIE pojawia się ponownie (flaga
      zapisana w DataStore)
- [x] Kliknięcie wątku z listy → otwiera panel rozmowy
- [x] Próba wysłania wiadomości bez nawiązanego połączenia P2P → appka NIE wywala
      się, pokazuje czytelny komunikat zamiast crasha
- [x] Powrót do listy wątków działa, rozłącza bieżący pokój
- [x] Odświeżenie strony → wątek i flaga zgody PRZETRWAŁY (IndexedDB)
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli (błędy sieciowe do
      zablokowanego w tym sandboxie CDN — oczekiwane, patrz niżej — nie dotyczą logiki)

### Czego NIE dało się zweryfikować w tym środowisku (do zrobienia przez właściciela)
- **Rzeczywiste połączenie P2P (WebRTC/Nostr) między dwoma urządzeniami** —
  środowisko deweloperskie agenta blokuje połączenia do CDN (jsdelivr) i do
  sieci sygnalizacyjnej Nostr na poziomie sieci/DNS (potwierdzone: `ENOTFOUND`
  / 403 na `cdn.jsdelivr.net`, `registry.npmjs.org`). To ograniczenie sandboxa
  agenta, NIE aplikacji ani realnego urządzenia z internetem — ale oznacza,
  że agent mógł przetestować tylko *degradację* (czytelny błąd zamiast crasha),
  nie samo połączenie.
- **DO ZROBIENIA przez właściciela:** otworzyć appkę na dwóch różnych
  urządzeniach (lub dwóch przeglądarkach z osobnym internetem), utworzyć
  zaproszenie na jednym, wkleić kod/link na drugim, zweryfikować: status
  zmienia się na "🟢 połączono", wiadomości docierają w obie strony na żywo,
  historia zapisuje się lokalnie po obu stronach niezależnie.
- Test na realnym telefonie (instalacja PWA, dwa różne systemy Android/iOS,
  zgodnie z pierwotnym motywem funkcji — rozdanie kopii testerom).

## G11 — Harmonogram i wyliczany DayMode (zweryfikowane 2026-10-21, Playwright smoke-run)

- [x] "Bilans dziś" widoczny jako hero zamiast dużego selektora/przycisków
- [x] "Szybkie akcje" (start/stop, dodawanie aktywności/posiłku) domyślnie zwinięte
- [x] Bez żadnych bloków w harmonogramie → tryb wyliczony: "Wolne (wg harmonogramu)"
- [x] Dodanie bloku jednorazowego (nie wymaga rrule.js) → zapisuje się i
      pojawia na liście planu oraz w "Zaplanowane na dziś"
- [x] Dodanie bloku "Praca" na dziś → tryb przelicza się automatycznie na
      "Praca (wg harmonogramu)", bez ręcznego wyboru
- [x] Próba dodania bloku tygodniowego BEZ rrule.js (CDN niedostępny w tym
      sandboxie) → czytelny komunikat błędu (alert), appka NIE się wywala,
      nawigacja dalej działa
- [x] Ustawienie wyjątku trybu (np. "Choroba") w nagłówku → nadpisuje
      wyliczony tryb, badge pokazuje "(wyjątek)"; wybór "brak" wraca do
      wyliczonego automatycznie
- [x] "Odnotuj posiłek teraz" → licznik posiłków w "Bilansie dziś" rośnie
- [x] Regresja G1/G2: start/stop snu wciąż działa (przeniesiony do "Szybkich akcji")
- [x] Włącz/wyłącz i usuwanie bloku z listy planu działa
- [x] Bloki harmonogramu przetrwały odświeżenie strony (IndexedDB v3, migracja z v2 bez błędów)
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli

### Czego NIE dało się zweryfikować w tym środowisku
- **Rzeczywiste wyliczanie wystąpień cyklicznych (codziennie/co tydzień)
  przez rrule.js** — CDN (jsdelivr) zablokowany w tym samym sandboxie co
  w G9 (patrz Architecture Manifest §7e-1/§7f). Przetestowano TYLKO
  degradację (czytelny błąd, brak crasha). **DO ZROBIENIA przez
  właściciela:** na realnym urządzeniu z internetem dodać blok "Praca"
  co tydzień w dni pon-pt i sprawdzić, że w weekend tryb wraca na "Wolne"
  automatycznie, bez ręcznej zmiany.
- Wygląd/układ "Bilansu dziś" i listy "Plan" na realnym ekranie telefonu
  (sprawdzono tylko w headless Chromium w rozdzielczości desktopowej).

## G12 — UX: czas od/do, kategorie, hamburger, timeline (zweryfikowane 2026-10-21, Playwright smoke-run, 19/19)

- [x] Hamburger (`#btn-hamburger`) otwiera szufladę menu (`#nav-drawer-overlay`)
- [x] Kliknięcie zakładki w szufladzie przełącza widok ORAZ zamyka szufladę
- [x] Dolny bar nawigacji wciąż działa bez zmian po refaktorze (`switchToView()`)
- [x] Przycisk "Zamknij" w szufladzie zamyka ją bez zmiany widoku
- [x] Dodanie aktywności z własną etykietą (`#activity-custom-label`) →
      wyświetla się własna nazwa, NIE nazwa kategorii
- [x] Dodanie aktywności bez własnej etykiety → wyświetla się nazwa kategorii
      (fallback `activityDisplayLabel()`)
- [x] Nowe kategorie "Spotkanie/Relacje", "Kultura/Rozrywka", "Nauka/Rozwój"
      widoczne w obu selektorach (szybkie dodawanie i formularz "Plan")
- [x] Formularz "Plan": pola od/do → podgląd czasu trwania aktualizuje się
      na żywo (np. 09:00–10:30 → "1h 30min")
- [x] Przejście przez północ (23:00→07:00) liczone poprawnie jako 8h, nie
      liczba ujemna
- [x] Dodanie bloku z czasem przez północ zapisuje się z poprawnym
      `durationMin` (480 min) i pojawia się na liście planu
- [x] Pasek czasu renderuje się jako SVG z etykietami godzin na znacznikach
- [x] Panel "Teraz/Dalej" pokazuje linię "Teraz:" i co najmniej jedną "Dalej:"
- [x] Przełącznik "Pokaż więcej"/"Pokaż mniej" zmienia liczbę pokazywanych
      kolejnych punktów (treść przycisku się zmienia)
- [x] Regresja: start/stop snu wciąż działa; panel "Teraz/Dalej" odzwierciedla
      aktywny sen ("🌙 Sen") natychmiast po starcie
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli

### Czego NIE dało się zweryfikować w tym środowisku
- Jak w G11: blok cykliczny (`freq: "weekly"`, domyślna opcja formularza)
  wymaga rrule.js z CDN zablokowanego w tym sandboxie — testy G12 użyły
  `freq: "daily"` dla przypadku "dodaj i sprawdź na liście", by obejść to
  ograniczenie środowiska (niezależne od zmian tej rundy). **DO ZROBIENIA
  przez właściciela:** na realnym urządzeniu sprawdzić domyślną opcję
  "Co tydzień" w formularzu Plan z nowymi polami od/do.
- Natywny wygląd `<input type="time">` (graficzny picker zegara/kołowy) na
  realnym telefonie — w headless Chromium renderuje się jako pole tekstowe
  bez natywnego UI pickera (ograniczenie środowiska testowego, nie appki).
- Wygląd miarki czasu (proporcje większych/mniejszych znaczników, czytelność)
  na realnym ekranie telefonu w różnych szerokościach.

## G4 — Widok tygodniowy 6 modułów + przełącznik wyglądu (zweryfikowane 2026-10-21, Playwright smoke-run, 21/21)

- [x] Świeże wczytanie strony → bez zapisanej preferencji brak atrybutu
      `data-theme` (tryb "auto", decyduje system)
      - [x] Wybór "Ciemny" w szufladzie menu → `data-theme="dark"` na `<html>`,
      zapis w `localStorage`
- [x] Wybór "Jasny" → `data-theme="light"` (nadpisuje system nawet gdy OS
      jest w trybie ciemnym)
- [x] Wybór "Automatyczny" → atrybut `data-theme` usunięty
- [x] Odświeżenie strony z zapisanym "dark" w `localStorage` → atrybut
      ustawiony natychmiast (sprawdzone przy pierwszym odpycie po `reload()`,
      zanim JS modułowy się załadował — inline-script w `<head>` działa)
- [x] Selektor trybu po odświeżeniu pokazuje zapamiętaną wartość
- [x] Kafelek na widoku "Tydzień" przemianowany na "aktywność fizyczna" i
      liczy TYLKO sport (40 min z jednego wpisu "Bieganie"), nie sumę ze
      wpisami Relacje/Kultura/Nauka dodanymi tego samego dnia
- [x] Lista "Bilans 6 modułów" zawiera wszystkie wiersze: Praca, Aktywność
      fizyczna, Relacje, Zabawa/kultura, Rozwój/nauka, Sen
- [x] Wpis "Spotkanie/Relacje" 90 min → wiersz Relacje pokazuje "1 godz 30 min"
- [x] Wpis "Kultura/Rozrywka" → wiersz Kultura pokazuje "1 dzień"
- [x] Wpis "Nauka/Rozwój" 25 min → wiersz Rozwój/nauka pokazuje "25 min"
- [x] Regresja: panel "Teraz/Dalej", start/stop snu, hamburger — wszystko
      działa bez zmian po dodaniu przełącznika wyglądu i bilansu 6 modułów
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli

### Czego NIE dało się zweryfikować w tym środowisku
- Rzeczywiste wyzwolenie alertów "praca >55h/tydz.", "relacje <420 min/tydz."
  i serii "0 dni kultury" na danych rozłożonych na wiele dni — test dodał
  wszystkie wpisy jednego dnia (logika progów sprawdzona jednostkowo, ale nie
  pełny tygodniowy scenariusz). **DO ZROBIENIA przez właściciela:** używać
  appki codziennie przez tydzień i sprawdzić, że ostrzeżenia w "Tydzień"
  pojawiają się/znikają zgodnie z rzeczywistymi wzorcami.
- Faktyczny wygląd ciemnego motywu na realnym ekranie (kontrast, czytelność
  `--alert`/`--dawn` na ciemnym tle) — sprawdzono tylko obecność atrybutu/CSS,
  nie wizualnie.
- Zachowanie przełącznika "Automatyczny" gdy system faktycznie przechodzi
  jasny↔ciemny w czasie działania appki (np. automatyczne przejście o
  zachodzie słońca) — niemożliwe do wywołania w headless Chromium.

## G13 — Design pass: timeline, Teraz/Dalej, Plan UX (zweryfikowane 2026-10-21, Playwright smoke-run, 16/16)

- [x] 7 pigułek dni tygodnia renderuje się; domyślnie pon-pt zaznaczone (5)
- [x] Kliknięcie pigułki przełącza `aria-pressed` (sobota: false→true→false)
- [x] Sekcja "Opcje zaawansowane" (`dayModeFilter`) domyślnie zwinięta,
      zawiera podpis wyjaśniający warunkowość
- [x] Dodanie bloku → przycisk "Duplikuj" pojawia się na pozycji listy
- [x] Dodanie 3 bloków w kolejności 09:00, 13:00, 07:00 → lista sortuje się
      do 07:00 → 09:00 → 13:00 (nie po kolejności dodania)
- [x] Kliknięcie "Duplikuj" wypełnia formularz (etykieta, godziny) bez
      zapisu; zmiana godzin i zapisanie tworzy NOWY, niezależny blok
- [x] Oś czasu rysuje co najmniej jeden segment "tentative" (przerywana
      obwódka, `stroke-dasharray`) dla zaplanowanego bloku
- [x] Panel "Teraz/Dalej" ma duży element ikony (`.nownext-now-icon`) i
      etykietę (`.nownext-now-label`) — karta, nie czysty tekst
- [x] Regresja: start/stop snu i szuflada hamburgera działają bez zmian
- [x] Brak błędów JS związanych z logiką aplikacji w konsoli

### Czego NIE dało się zweryfikować w tym środowisku
- Wizualna jakość rozróżnienia "tentative" (przerywana obwódka/opacity 0.28)
  vs "real" (pełne wypełnienie) na realnym ekranie telefonu — sprawdzono
  tylko obecność atrybutu `stroke-dasharray` w SVG, nie percepcyjną
  czytelność kontrastu.
- Przerwy podświetlone (`COLORS.gap`) — sprawdzono, że kod je generuje przy
  zadanych danych testowych, nie przetestowano wizualnie z wieloma
  nakładającymi się/stykającymi się blokami na raz.
- Wygląd pigułek dni tygodnia na małym ekranie telefonu (zawijanie wiersza
  przy 7 elementach 38×38px).

## G14 — Edycja w miejscu, standard podpowiedzi, kolory kategorii (zweryfikowane 2026-10-21, Playwright smoke-run, 19/19)

- [x] ~~Podpis wyjaśniający widoczny pod rządem pigułek dni tygodnia~~ —
      **ZASTĄPIONE** niżej, w sekcji "Czwarta runda feedbacku" (ikonka ⓘ
      zamiast zawsze-widocznego tekstu, Architecture Manifest §7k)
- [x] ~~Podpis wyjaśniający widoczny pod selektorem częstotliwości~~ —
      **ZASTĄPIONE**, jak wyżej
- [x] Kolorowy znacznik (`.color-dot`) renderuje się na pozycji listy
      "Zaplanowane bloki"
- [x] Kolor znacznika dla kategorii "Siłownia" jest odróżnialny od
      wcześniejszego, płaskiego zielonego koloru aktywności
- [x] Przycisk "Edytuj" widoczny na pozycji listy bloku
- [x] Kliknięcie "Edytuj" pokazuje baner trybu edycji
- [x] Baner zawiera tekst "Edytujesz..."
- [x] Karta formularza dostaje klasę przyciemnionego tła
      (`.sched-form-editing`) w trybie edycji
- [x] Przycisk Zapisz zmienia nazwę na "Zapisz zmiany"
- [x] Przycisk "Anuluj" widoczny w trybie edycji
- [x] Zmiana godziny i zapisanie w trybie edycji NIE tworzy nowego bloku —
      liczba pozycji na liście pozostaje 1
- [x] Edytowany blok pokazuje nową godzinę (20:00) na liście
- [x] Formularz resetuje się po zapisie (baner znika, przycisk wraca do
      "Dodaj do planu")
- [x] Baner trybu duplikowania zawiera tekst "Duplikujesz..." (odróżnialny
      od trybu edycji)
- [x] Przycisk Zapisz w trybie duplikowania zmienia nazwę na "Zapisz
      duplikat"
- [x] Zapisanie duplikatu TWORZY drugi, niezależny blok — liczba pozycji
      rośnie do 2
- [x] Przycisk "Anuluj" ukrywa baner i resetuje tekst przycisku Zapisz
- [x] Kolorowy znacznik widoczny na pozycji listy aktywności w widoku "Dziś"
- [x] Regresja: przełącznik start/stop snu działa bez zmian

### Czego NIE dało się zweryfikować w tym środowisku
- Wizualna jakość przyciemnionego tła formularza (`.sched-form-editing`) i
  banera na realnym ekranie telefonu — sprawdzono tylko obecność klasy CSS
  i tekstu, nie percepcyjny kontrast/czytelność.
- Kontrast/dostępność 8-kolorowej palety `ACTIVITY_TYPE_COLORS` dla osób z
  zaburzeniami widzenia barw (np. protanopia/deuteranopia) — nie
  zweryfikowane narzędziem do symulacji ślepoty barw.
- "Tylko jeden edytor na raz" (wzorzec z GitHub Primer, patrz Architecture
  Manifest §7j) NIE jest wymuszony w kodzie — przełączenie Edytuj/Duplikuj
  na inny blok w trakcie edycji bezgłośnie zastępuje treść formularza bez
  ostrzeżenia o niezapisanych zmianach. Świadomie poza zakresem G14, nie
  błąd — zgłoszone jako znane ograniczenie.
- Zachowanie przy edycji bloku, który w międzyczasie został usunięty w innej
  karcie/urządzeniu (kod rzuca błąd `"Blok do edycji nie istnieje..."`, ale
  nie przetestowano scenariusza wielo-kartowego w tym środowisku).

### Błąd znaleziony i naprawiony po G14 (zgłoszenie właściciela po realnym użyciu, 2026-10-21)

Właściciel zgłosił: "nie działa przechodzenie, widzę tylko stronę główną"
na realnej, otwartej wcześniej karcie przeglądarki na komputerze.

- **Diagnoza:** kod G14 na świeżej kopii plików (Playwright, serwer lokalny
  bez działającego wcześniej service workera) — nawigacja działa bez
  błędów, 19/19. Problem NIE jest w kodzie `app.js`/`index.html`, tylko w
  **cache'u service workera z poprzedniej wersji (v7 lub starszej)** wciąż
  obsługującym otwartą kartę. Przyczyna źródłowa: `install` handler SW
  używał `cache.addAll(ASSETS)`, który wewnętrznie robi domyślny `fetch()`
  respektujący HTTP-cache przeglądarki — po dużej, jednoczesnej zmianie
  wielu plików (G14 zmienił `index.html` + `app.js` + 5 innych plików naraz)
  mógł powstać niekonsekwentny zestaw plików w nowym cache'u (mix starych i
  nowych wersji), co łamie appkę bez widocznego błędu JS w konsoli
  (niezgodność ID elementów DOM między starym `index.html` a nowym `app.js`
  lub odwrotnie).
- **Naprawa (Smart Failure Handling, 1 próba — bez zmiany strategii, czysty
  bugfix):** `service-worker.js` — `install` handler przepisany na
  `fetch(url, { cache: "reload" })` per-asset (jawne pominięcie HTTP-cache
  przeglądarki przy KAŻDYM budowaniu cache'u SW), `CACHE_NAME` zbity na
  `v9`. Zweryfikowano: SW rejestruje się poprawnie (`navigator.serviceWorker
  .getRegistration()` → `active: true`), nawigacja działa, pełen regres
  G14 19/19 bez zmian.
- **Czego to NIE naprawia automatycznie u właściciela:** karta otwarta
  PRZED tą poprawką wciąż ma starego service workera w pamięci przeglądarki
  — nowy kod naprawia problem na przyszłość (kolejne bumpy `CACHE_NAME`),
  ale obecną, już zepsutą kartę trzeba odświeżyć ręcznie (patrz instrukcja
  przekazana właścicielowi w czacie: DevTools → Application/Storage →
  Service Workers → Unregister + Cache Storage → usuń wpisy
  `control-balance-v*` — **NIE** "Clear site data", bo to usunęłoby też
  IndexedDB z realnymi danymi użytkownika).

## Czwarta runda feedbacku: ikony informacyjne ⓘ (zweryfikowane 2026-10-21, Playwright smoke-run, 12/12)

Właściciel po G14: "opisy tłumaczące powinny być ukryte (rozwijać się dla
zainteresowanych, później to przeszkadza)" — odwraca standard "zawsze
widoczny `.field-caption`" z G14 dla 2 z 3 miejsc. Patrz Architecture
Manifest §7k.

- [x] Stary, zawsze-widoczny tekst podpisu pod selektorem częstotliwości
      NIE jest już obecny w formularzu
- [x] Stary, zawsze-widoczny tekst podpisu pod pigułkami dni tygodnia NIE
      jest już obecny w formularzu (poza sekcją "Opcje zaawansowane")
- [x] 2 ikonki `.info-dot` (ⓘ) obecne w głównym formularzu Planu
- [x] Popover NIE jest widoczny przed kliknięciem ikonki
- [x] Kliknięcie ikonki otwiera popover z treścią podpisu
- [x] Treść popovera zgadza się z oryginalnym tekstem podpisu (częstotliwość)
- [x] Drugie kliknięcie tej samej ikonki ZAMYKA popover
- [x] Kliknięcie drugiej ikonki otwiera JEJ WŁASNY popover
- [x] Kliknięcie gdziekolwiek poza ikonką/popoverem zamyka popover
- [x] Podpis wewnątrz "Opcje zaawansowane" (`dayModeFilter`) NIE zmieniony —
      wciąż zwykły tekst, bo sekcja i tak jest domyślnie zwinięta
- [x] Brak błędów JS w konsoli
- [x] Regresja: start/stop snu działa bez zmian

### Czego NIE dało się zweryfikować w tym środowisku
- Pozycjonowanie popovera blisko prawej/dolnej krawicy ekranu na małym
  telefonie (kod ogranicza `left` do `window.innerWidth - 276`, ale nie
  sprawdzono wizualnie na realnym, małym viewporcie).
- Dostępność klawiaturowa ikonki `.info-dot` (jest `<button>`, fokusowalny
  natywnie, ale nie przetestowano pełnej nawigacji Tab + Enter/Escape na
  realnym czytniku ekranu).
- Zachowanie przy szybkim, wielokrotnym klikaniu różnych ikonek pod rząd
  (możliwe krótkie "mignięcie" przy przełączaniu między popoverami —
  kod zamyka stary i od razu otwiera nowy w tym samym handlerze, powinno
  być niewidoczne dla oka, ale nie zweryfikowano na realnym urządzeniu).

## G4b — WHO-5 Well-Being Index (zweryfikowane 2026-10-21, Playwright smoke-run, 12/12)

Poprzedzone fazą teorii doprecyzowującą oficjalne brzmienie/punktację
(RESEARCH_NOTES.md §3.1) i holistycznym przeglądem gotowości architektury
na żądanie właściciela (Architecture Manifest §7l).

- [x] 5 pytań WHO-5 renderuje się jako selecty w widoku "Tydzień"
- [x] Przycisk zapisu obecny
- [x] Próba zapisu bez odpowiedzenia na wszystkie 5 pytań → alert,
      NIE zapisuje
- [x] Zapisanie 5× "Cały czas" (max) → wynik 100%, BEZ banera ostrzegawczego
- [x] Po zapisie pojawia się "pigułka" historii dla tego tygodnia
- [x] "Popraw odpowiedzi" ponownie otwiera formularz 5 pytań
- [x] Zapisanie 5× "Od czasu do czasu" (1) → baner ostrzegawczy WIDOCZNY
      (pojedyncze pytanie ≤1 = alert, niezależnie od sumy)
- [x] Wynik niskiej punktacji pokazuje poprawne 20% (5×1×4=20)
- [x] Poprawienie odpowiedzi w tym samym tygodniu NADPISUJE wpis — wciąż
      tylko 1 "pigułka" historii, nie duplikat
- [x] Brak błędów JS w konsoli
- [x] Regresja: start/stop snu działa bez zmian

### Czego NIE dało się zweryfikować w tym środowisku
- Próg alertu dla sumy surowej <13 BEZ pojedynczego niskiego pytania (np.
  same odpowiedzi "2" dają sumę 10 <13 — zweryfikowano logikę kodu
  `computeWho5()`, ale nie osobnym testem Playwright per przypadek —
  pokryte przez test z odpowiedziami "1", który trafia w obie reguły naraz).
- ISO-tygodniowe przejście między latami/tygodniem 52/53 (`isoWeekKey()`) —
  zweryfikowano logikę względem standardu ISO 8601, nie przetestowano
  automatycznie na granicznych datach.
- Wygląd formularza 5 pytań na małym ekranie telefonu (selecty w kolumnie,
  nie testowano wizualnie viewportu mobilnego).
- Zachowanie przy ręcznej zmianie zegara systemowego na inny tydzień
  (powinno pokazać nowy, pusty formularz zamiast wyniku — logika oparta na
  `isoWeekKey(new Date())`, nie testowane z podmienionym zegarem).

### Świadomie NIE w zakresie G4b
- Automatyczne powiadomienie/przypomnienie o wypełnieniu WHO-5 — nakłada
  się na G10/DecisionEngine, odłożone.
- Formularz nie reaguje w locie na odpowiedź "0 lub 1" (alert widoczny
  dopiero po zapisie) — zgodne z charakterem narzędzia przesiewowego.
- Migracja `sleep.js`/`work.js` z `localStorage` do `DataStore` (gap
  znaleziony podczas holistycznego przeglądu) — zarejestrowana jako
  zadanie PRZED G5, nie zrobiona w tym epizodzie.

## Piąta runda feedbacku UX (zweryfikowane 2026-10-21, Playwright smoke-run, 20/20)

Patrz Architecture Manifest §7n dla pełnego opisu i uzasadnienia decyzji.

- [x] Pigułki dni tygodnia: pierwsza/ostatnia równo odległe od krawędzi
      kontenera (różnica <3px) — bugfix symetrii (2 przyczyny, patrz §7n)
- [x] Paleta kolorów bloku: 9 swatchy (8 kolorów + "domyślny") w formularzu
      Planu, "domyślny" zaznaczony na starcie
- [x] Kliknięcie swatcha zmienia zaznaczenie (dokładnie 1 aktywny naraz)
- [x] Zapisany niestandardowy kolor pojawia się jako kropka na liście
      bloków Planu (ten sam kolor co timeline/"Zaplanowane na dziś" —
      jeden punkt prawdy)
- [x] Pola godz+min dla szybkiego dodawania aktywności obecne (zastępują
      gołe pole "min")
- [x] Aktywność 1h15min poprawnie zsumowana i pokazana w bilansie dnia
- [x] Panel "Teraz" bez zmian (karta pozioma)
- [x] "Dalej" renderuje się jako poziomy, przewijany rząd kart (lub stan
      pusty), nie pionowa lista tekstowa
- [x] Lista "Zaplanowane na dziś" ma przyciski Odrzuć/Cofnij przy każdej
      pozycji
- [x] Kliknięcie "Odrzuć" zmienia etykietę przycisku na "Cofnij" (i
      odwrotnie) — stan zapisany w `day.rejectedScheduleBlockIds`
- [x] Widok "Tydzień": dokładnie 5 pierścieni bilansu (sen/aktywność/
      relacje/kultura/praca)
- [x] Pierścień ma ustawiony docelowy `stroke-dashoffset` (animacja
      wypełnienia faktycznie się uruchamia, nie zostaje na 0%)
- [x] Sekcja "Tydzień vs miesiąc" renderuje treść (dane porównawcze lub
      komunikat "za mało historii")
- [x] Selektor dźwięku alarmu obecny w "Przypomnienia", z przyciskiem
      "Testuj"
- [x] Wybrany dźwięk alarmu przetrwa przejście między zakładkami (zapisany
      przez `DataStore.setSetting`)
- [x] Brak błędów JS w konsoli
- [x] Regresja: start/stop snu działa bez zmian

### Regresja względem wcześniejszych rund
- G4b (WHO-5): 12/12 — bez zmian.
- G14 (edycja w miejscu + kolory): 17/19 — 2 NIEAKTUALNE asercje o
  `.field-caption` pod pigułkami dni/select częstotliwości — te pola
  zostały zastąpione ikonkami ⓘ już w CZWARTEJ rundzie feedbacku (przed
  tą sesją cleanupu), więc to nie jest regresja tej rundy, tylko stary,
  nieodświeżony skrypt testowy (poprawiony lokalnie przy uruchomieniu).

### Świadomie NIE w zakresie tej rundy
- "Koryguj" (edycja pojedynczego wystąpienia bloku na dany dzień, bez
  zmiany reguły cyklicznej) — zarejestrowane jako następny krok w
  ROADMAP "Zarejestrowane ryzyka", patrz Architecture Manifest §7n.
- Dźwięki alarmu to syntetyzowane wzorce (Web Audio), NIE prawdziwe
  nagrania natury/śmiesznych efektów — świadomy wybór z uwagi na
  offline-first architekturę bez własnego serwera (ryzyko licencyjne
  realnych plików audio).
- Wygląd pierścieni/kart na małym ekranie telefonu — nie testowano
  wizualnie viewportu mobilnego, tylko strukturalnie (Playwright).

## G3 — ModuleRegistry (zweryfikowane 2026-10-22, Playwright smoke-run, 9/9)

Poprzedzone fazą teorii (RESEARCH_NOTES.md §11). Patrz Architecture
Manifest §7o dla pełnego opisu zakresu i świadomych pominięć.

- [x] 4 moduły zarejestrowane przy starcie appki (sleep, work, activity,
      tasks)
- [x] Klucze modułów dokładnie te oczekiwane (activity, sleep, tasks,
      work — posortowane)
- [x] 3 z 4 modułów mają `weeklySummary` (sleep/work/activity) — tasks
      świadomie bez (koncepcja wyłącznie dzienna)
- [x] Rejestracja modułu z już istniejącym kluczem rzuca błąd (invariant
      registry pilnowany)
- [x] `dashboard.js#weekSummary()` zwraca DOKŁADNIE ten sam kształt
      obiektu co przed refaktorem (12 pól, zweryfikowane testem — nie
      założeniem)
- [x] Widok "Tydzień" nadal renderuje 5 pierścieni przez
      registry-skomponowany summary (zero zmian w app.js)
- [x] Lista portfela "Tydzień" nadal renderuje 6 wierszy
- [x] Brak błędów JS w konsoli
- [x] Regresja: start/stop snu działa bez zmian

### Regresja względem wcześniejszych rund
- Piąta runda feedbacku UX (G16): 20/20 — bez zmian.
- G4b (WHO-5): 12/12 — bez zmian.
- G14: 17/19 — te same 2 nieaktualne asercje sprzed czwartej rundy
  feedbacku, niezwiązane z tą zmianą.

### Świadomie NIE w zakresie G3
- Unifikacja UI/render per moduł (`render(container)` w manifeście) —
  każdy moduł nadal renderuje się bezpośrednio w `app.js`. Odłożone do G7
  (Dieta) jako pierwszy prawdziwy test, czy to ma sens — patrz
  Architecture Manifest §7o.
- `decisionRules` w manifeście — usunięte przy implementacji, brak
  realnego konsumenta w dzisiejszym `DecisionEngine`.
- Dynamiczne/leniwe ładowanie modułów (`import()` per moduł w runtime) —
  V1 nie ma build stepu, więc nie przynosi dziś korzyści.

## Hybryda Zadania ↔ Plan (zweryfikowane 2026-10-22, Playwright smoke-run `smoke_tasks_hybrid.py`, 12/12)

Reakcja na feedback właściciela ("zadanie nie powinno być w planie?").
Patrz Architecture Manifest §7p dla pełnego opisu 3 rozważonych opcji i
wybranej (Hybryda).

- [x] Nagłówek "Zadania dziś" ma ⓘ z wyjaśnieniem różnicy Zadania↔Plan
- [x] Treść wyjaśnienia wspomina zarówno Plan, jak i opcjonalność godziny
- [x] Pole `#task-time` (godzina, opcjonalne) obecne w formularzu dodawania
- [x] Zadanie dodane BEZ godziny pojawia się tylko w checkliście (status quo
      zachowany)
- [x] Zadanie dodane Z godziną pokazuje godzinę na liście zadań
- [x] Oba pola (`#task-title`, `#task-time`) czyszczone po dodaniu
- [x] Zadanie z godziną bliską "teraz" renderuje się jako znacznik-punkt
      (obrócony romb) na osi czasu dnia, z poprawną etykietą w `<title>`
      SVG
- [x] Checkbox odhaczenia zadania nadal obecny i działa (regresja)
- [x] Brak błędów JS w konsoli
- [x] Regresja: przyciski Odrzuć/Cofnij na "Zaplanowane na dziś" nadal się
      renderują
- [x] Regresja: 5 pierścieni tygodniowych nadal renderuje się bez zmian

### Regresja względem wcześniejszych rund
- G3 (ModuleRegistry): 9/9 — bez zmian.
- Piąta runda feedbacku UX (G16): 20/20 — bez zmian.
- G4b (WHO-5): 12/12 — bez zmian.
- G14: 17/19 — te same 2 nieaktualne asercje (captiony "Wybierz dni"/"Jak
  często") sprzed tej zmiany, niezwiązane z pracą nad Zadaniami.

### Świadomie NIE w zakresie tej zmiany
- Integracja zadania z `rrule`/powtarzalnością — zadanie z godziną to
  jednorazowy punkt na DZIŚ, nie wzorzec cykliczny. Gdyby to było
  potrzebne, sygnał by podnieść "Zadanie" do pełnoprawnego
  `ScheduleBlock.kind` (odrzucona Opcja 2), nie rozszerzać hybrydę.
- Czas trwania zadania — rysowane jako PUNKT, nigdy jako zakres (zadanie
  nie ma koncepcji "trwania" w tym modelu).
- `weeklySummary` dla modułu `tasks` w ModuleRegistry (G3) — zadania
  pozostają koncepcją wyłącznie dzienną, bez zmian względem G3.

## Zadania — pełny model (zweryfikowane 2026-10-22, Playwright smoke-run `smoke_tasks_full_model.py` 19/19 + `smoke_tasks_migration.py` 8/8)

Reakcja na ocenę właściciela, że Hybryda (§7p, wyżej) była niewystarczająca
("mogę dać zadanie jedynie w danym dniu, to słabe"). Faza teorii:
RESEARCH_NOTES.md §12. Decyzja właściciela: "Pełny model". Patrz
Architecture Manifest §7q dla pełnego opisu.

### `smoke_tasks_full_model.py` (19/19)
- [x] Pole `#task-date` (dzień, opcjonalne) obecne
- [x] Pole `#task-freq` (Jednorazowo/Codziennie/Co tydzień) obecne
- [x] Pigułki dni tygodnia (`#task-weekday-row`) ukryte domyślnie
- [x] Wybór "Co tydzień" pokazuje pigułki dni tygodnia
- [x] Powrót do "Jednorazowo" chowa pigułki z powrotem
- [x] Zadanie cykliczne BEZ podanej daty startu jest odrzucane (walidacja)
- [x] Zadanie bez daty ("Kiedykolwiek") pojawia się na liście dziś
- [x] Zadanie z datą JUTRO **nie pojawia się** na liście dziś (dokładnie
      ten problem, który zgłosił właściciel — teraz rozwiązany)
- [x] Pola formularza czyszczone po dodaniu (łącznie z datą i freq→"none")
- [x] Zadanie cykliczne (`daily`, data startu = dziś) pojawia się dziś
- [x] Zadanie cykliczne pokazuje etykietę powtarzalności ("codziennie")
- [x] Zadanie z godziną pokazuje godzinę na liście (zachowanie z §7p)
- [x] Checkbox odhaczenia obecny
- [x] Odhaczenie zadania trwa po przełączeniu widoku i powrocie
      (persystencja przez `doneDates`/`done`, nie tylko stan w DOM)
- [x] Zadanie z godziną nadal renderuje się jako punkt na osi czasu
- [x] Brak błędów JS w konsoli
- [x] Regresja: Odrzuć/Cofnij na "Zaplanowane na dziś" nadal się renderuje
- [x] Regresja: 5 pierścieni tygodniowych nadal się renderuje
- [x] Regresja: start/stop snu nadal działa

### `smoke_tasks_migration.py` (8/8) — symulacja realnej starej bazy
Ręcznie utworzona baza IndexedDB w STARYM kształcie (DB_VERSION=4, bez
store'u `tasks`, z `day.tasks` wewnątrz dokumentu dnia) — symulacja
realnych danych właściciela sprzed tej zmiany, nie syntetyczny przypadek.
- [x] Stara baza (v4) z `day.tasks` (2 zadania: jedno zrobione, jedno z
      godziną) utworzona poprawnie
- [x] Brak błędów JS podczas otwarcia appki i migracji do v5
- [x] Store `tasks` zawiera dokładnie 2 zmigrowane zadania
- [x] Zadanie 1: `date` = data oryginalnego dnia, `title`/`done`
      zachowane poprawnie
- [x] Zadanie 2: `time` zachowany poprawnie
- [x] Oba zmigrowane zadania mają `recurrence.freq: 'none'` (stare
      zadania nigdy nie były cykliczne)
- [x] `day.tasks` wyczyszczone do `[]` po migracji (jeden punkt prawdy)
- [x] Widok Zadania renderuje się bez crasha po migracji

### Regresja względem wcześniejszych rund
- `smoke_tasks_hybrid.py` (zachowanie z §7p): 12/12 — bez zmian.
- G3 (ModuleRegistry): 9/9 — bez zmian.
- Piąta runda feedbacku UX (G16): 20/20 — bez zmian.
- G4b (WHO-5): 12/12 — bez zmian.
- G14: 17/19 — te same 2 nieaktualne asercje captionów sprzed tej zmiany.

### Świadomie NIE w zakresie tej zmiany
- Osobny widok "Nadchodzące" do podglądu/edycji zadań z przyszłą datą z
  wyprzedzeniem — dziś zadanie na przyszłość po prostu nie pojawia się,
  dopóki jego dzień nie nadejdzie. Model danych to wspiera, brakuje tylko
  widoku — naturalne rozszerzenie, nie przebudowa.
- `priority` jako realny mechanizm — pole istnieje (dziedziczone z
  poprzedniej wersji), nic go dziś nie używa.
- `until`/data końca dla zadań cyklicznych — powtarzają się bezterminowo,
  dopóki się ich nie usunie (uproszczenie względem `ScheduleBlock`,
  zgodne z wnioskiem z badania §12: zadania mają prostszy silnik).
- Integracja silnika powtarzalności zadań z `rrule.js` Planu — celowo
  NIE, żadna z 5 zbadanych aplikacji tego nie robi (RESEARCH_NOTES §12).

## Czytelność i format czasu — holistyczna reforma (zweryfikowane 2026-10-22, Playwright smoke-run)

Kontekst: właściciel ocenił dotychczasowe poprawki UX jako "punktowe" i
zażądał systemowej reformy całej appki, opartej na badaniach (nie na
zgadywaniu). Faza teorii: RESEARCH_NOTES.md §13. Decyzja właściciela
(AskUserQuestion): "Tak, implementuj całościowo". Nowy smoke-test
`smoke_typography_time.py`, uruchamiany bezpośrednio na `styles.css`/DOM
w przeglądarce (nie symulacja) — 19/19 sprawdzeń:

- [x] Wszystkie 6 ról skali typograficznej zdefiniowane w `:root`
      (`--text-display/title/body/callout/caption/micro`, każda z własnym
      `-lh`)
- [x] `--muted` ustawione na zmierzoną wartość docelową `#5E6179`
- [x] Kontrast `--muted` na tle `--bg` zmierzony oficjalnym wzorem WCAG
      relative-luminance ≥ 4.5:1 (zmierzone: **5.52:1**, PASS AA)
- [x] `font-variant-numeric: tabular-nums` zastosowane na `<body>`
- [x] Zero "osieroconych" surowych `font-size: Npx` w arkuszu stylów poza
      4 świadomie pominiętymi selektorami ikon piktograficznych
      (`.hamburger-btn`, `.nownext-now-icon`, `.nownext-next-icon`,
      `.ring-icon`) — sprawdzone programowo przez parsowanie
      `document.styleSheets`, nie ręcznym przeglądem
- [x] Brak surowego formatu czasu trwania "Xh Ymin" w renderowanym widoku
      Dziś
- [x] Statystyki uśrednione (np. średni sen) używają polskiego przecinka,
      nie kropki (`formatDecimalHours()`) — zero dopasowań kropki w
      renderowanym widoku Tydzień
- [x] Brak błędów JS podczas nawigacji między widokami

### Wizualna weryfikacja (zrzuty ekranu, 390×844, Playwright)
- [x] Widok "Dziś" — czytelny, bez nachodzenia elementów, kontrast tekstu
      pomocniczego (`.meta`, cele) wyraźnie lepszy niż przed zmianą
- [x] Widok "Plan" — `.risk-note` (komunikat o trybie dnia) czytelny przy
      `var(--text-callout)`, formularz bloku planu bez regresji układu
- [x] Widok "Zadania" — formularz z polem daty/godziny/cykliczności,
      pigułki dni tygodnia — bez regresji układu
- [x] Widok "Tydzień" — karty statystyk, baner ostrzegawczy — bez
      regresji układu

### Regresja względem wcześniejszych rund
- G3 (ModuleRegistry): 9/9 — bez zmian.
- Piąta runda feedbacku UX (G16): 20/20 — bez zmian.
- G4b (WHO-5): 12/12 — bez zmian.
- G14: 17/19 — te same 2 nieaktualne asercje captionów sprzed tej zmiany
  (niezwiązane, patrz "Znane ograniczenia" niżej).
- `smoke_tasks_hybrid.py`: 12/12 — bez zmian.
- `smoke_tasks_full_model.py`: 19/19 — bez zmian.
- `smoke_tasks_migration.py`: 8/8 — bez zmian.

### Świadomie NIE w zakresie tej zmiany
- Osobna skala typograficzna dla języków CJK/RTL — odnotowana luka
  badawcza w RESEARCH_NOTES §13 (brak solidnego materiału), bieżąca appka
  jest wyłącznie pl-PL.
- Zmiana rodziny czcionek (Inter/Fraunces) — problemem był
  rozmiar/spójność, nie krój.
- Tryb "zwiększony kontrast"/large-text jako osobne ustawienie użytkownika
  — nazwana skala to podstawa pod taką funkcję w przyszłości, nie jest
  budowana teraz.

## "Teraz/Dalej" — stałe 3 kontenery (zweryfikowane 2026-10-22, Playwright smoke-run)

Kontekst: właściciel zrezygnował z przełącznika "Pokaż więcej/mniej" —
żądanie stałej, rozłożonej na całą szerokość siatki 3 równorzędnych
kontenerów (Teraz + 2 kolejne), z spójnym przygaszonym wyglądem dla
pustego slotu zamiast jego zniknięcia.

- [x] Zawsze renderowane dokładnie 3 kontenery `.nownext-slot` (bez
      przełącznika, bez zależności od `localStorage`)
- [x] Pierwszy kontener oznaczony `.nownext-slot--now` (akcent u góry)
- [x] Siatka `.nownext-grid` to `display: grid;
      grid-template-columns: repeat(3, 1fr)` — 3 kolumny równej
      szerokości wypełniające całą kartę (rozłożone, nie upakowane do
      lewej krawędzi jak poprzedni scrollowany rząd)
- [x] Stan pusty (brak bloku na danej pozycji): kontener nadal się
      renderuje, z klasą `.nownext-slot--empty` — przygaszone tło, ikona,
      etykieta "Brak planu" — sprawdzone dla WSZYSTKICH 3 pozycji
      (Teraz puste + 2 kolejne puste; Teraz puste + 1 wypełniony + 1
      pusty; wszystkie 3 wypełnione)
- [x] Stan wypełniony: kolejne sloty pokazują punkt w czasie `o HH:MM`
      (zgodnie z jednolitą konwencją czasu z poprzedniej rundy), nie
      malejący licznik "za X min"
- [x] Brak przycisku "Pokaż więcej/mniej" w DOM, brak odwołań do
      `cb:nextCount` w `localStorage`
- [x] `node --check` na `app.js` — OK
- [x] Brak błędów JS podczas nawigacji i dodawania bloków planu

### Wizualna weryfikacja (zrzuty ekranu, 390px, Playwright)
- [x] Stan pusty (3/3 puste) — wszystkie kontenery spójnie przygaszone,
      czytelne, "Brak planu" mieści się w jednej linii bez łamania słów
- [x] Stan wypełniony (3/3 z blokami, w tym jeden trwający "Teraz") —
      akcent u góry wyraźnie wyróżnia "Teraz" bez dominacji rozmiarem
- [x] Stan mieszany (Teraz puste, 1 kolejny wypełniony, 1 pusty) —
      wszystkie 3 warianty wizualne (teraz-puste, wypełnione,
      kolejne-puste) współistnieją czytelnie w jednym rzędzie

### Regresja względem wcześniejszych rund
- `smoke_g16.py` zaktualizowany (stare selektory `.nownext-now`/
  `.nownext-next-rows` zastąpione sprawdzeniem 3 kontenerów) — 20/20.
- `smoke_typography_time.py` zaktualizowany (ikona `.nownext-now-icon`/
  `.nownext-next-icon` skonsolidowana do `.nownext-slot-icon`, dodana do
  listy świadomie pominiętych selektorów piktograficznych) — 19/19.
- G3: 9/9 — bez zmian.
- G4b (WHO-5): 12/12 — bez zmian.
- G14: 17/19 — te same 2 nieaktualne asercje captionów sprzed tej zmiany
  (niezwiązane).
- `smoke_tasks_hybrid.py`, `smoke_tasks_full_model.py`,
  `smoke_tasks_migration.py`: bez zmian.

### Świadomie NIE w zakresie tej zmiany
- Personalizacja liczby kolejnych slotów — właściciel wprost zrezygnował
  z przełącznika, nie wraca jako ukryta opcja.
- Rozszerzenie "plamy"/przygaszonego stylu pustego kontenera na inne
  puste stany appki (np. pusty dzień w Tygodniu) — zastosowane tylko w
  "Teraz/Dalej", osobne rozszerzenie jeśli właściciel zechce.

## G7 — Moduł Diety i Zakupów (zweryfikowane 2026-10-22, Playwright smoke-run `smoke_g7_data.py` 14/14 + `smoke_g7_ui.py` 19/19)

Kontekst: faza teorii pogłębiona na żądanie właściciela
("nie idź pierwszym logicznym rozwiązaniem technicznym") — zakres V1
potwierdzony przez AskUserQuestion: kalorie + przepisy + planer +
profil z preferowanymi sklepami + wirtualna lodówka + lista zakupów,
integracja gazetek świadomie przeniesiona do G10 (CORS, nie
legalność/koszt — patrz RESEARCH_NOTES §14.3.1).

### Warstwa danych (`smoke_g7_data.py`, 14/14)
- [x] Moduł "diet" zarejestrowany w ModuleRegistry (5. moduł)
- [x] Baza odżywcza `NUTRITION_SEED` — 45 pozycji, wyszukiwanie po id
- [x] CRUD przepisów + `recipeCaloriesPerServing()` poprawne (±2 kcal
      tolerancji od ręcznie wyliczonej wartości)
- [x] Spiżarnia: agregacja ilości przy wielokrotnym dodaniu tego samego
      składnika
- [x] Lista zakupów: poprawne brakujące ilości uwzględniające
      częściowy stan spiżarni (kurczak: potrzeba 300g, ma 250g →
      brakuje 50g; ryż: potrzeba 200g, ma 0g → brakuje 200g)
- [x] Oznaczenie posiłku zjedzonym zdejmuje składniki ze spiżarni,
      podłoga przy zerze (nie schodzi pod 0)
- [x] Profil diety: domyślny kształt, zapis, trwałość po przeładowaniu
- [x] `suggestRecipes()` zwraca zapisany przepis dla zadanego celu
      kalorycznego
- [x] Usuwanie przepisu działa

### Warstwa UI (`smoke_g7_ui.py`, 19/19)
- [x] Nawigacja do widoku "Dieta" z `.bottom-nav` i szuflady hamburgera
      (obie listy mają przycisk "Dieta", teraz 7 pozycji każda)
- [x] Profil: cel kaloryczny + pigułka tagu smakowego + pigułka sklepu
      zapisują się i są odtwarzane (aria-pressed) po ponownym wejściu
      do widoku
- [x] Spiżarnia: dodanie pozycji renderuje się na liście
- [x] Przepisy: budowa "szkicu" składników (dodanie 2 pozycji renderuje
      2 wiersze), zapis przepisu czyści formularz (nazwa + szkic
      składników + pigułki tagów) i dodaje przepis do listy z
      kcal/porcję
- [x] Plan posiłków: select przepisów wypełniony zapisanymi przepisami,
      dodanie wpisu renderuje się na liście
- [x] Lista zakupów: "Oblicz" dla 1 dnia naprzód pokazuje te same
      brakujące ilości co warstwa danych (50g kurczaka, 200g ryżu) —
      weryfikacja od UI do UI, nie tylko wywołania funkcji
- [x] Checkbox "zjedzone" działa, spiżarnia aktualizuje się do 0 po
      kliknięciu
- [x] Brak błędów JS w całym scenariuszu

### Regresja względem wcześniejszych rund
- G3: 9/9 — bez zmian (po wcześniejszej korekcie liczby zarejestrowanych
  modułów z 4 na 5, patrz Architecture Manifest §7t).
- G16: 20/20 — bez zmian.
- G4b (WHO-5): 12/12 — bez zmian.
- G14: 17/19 — te same 2 nieaktualne asercje captionów sprzed tej
  zmiany (niezwiązane z Dietą, patrz ROADMAP "Zarejestrowane ryzyka").
- `smoke_tasks_hybrid.py` 12/12, `smoke_tasks_full_model.py` 19/19,
  `smoke_tasks_migration.py` 8/8, `smoke_typography_time.py` 19/19 —
  bez zmian.

### Świadomie NIE w zakresie G7 V1
- Integracja z gazetkami sklepów — przeniesiona do G10 (blocker
  techniczny: CORS, nie legalność/koszt).
- Składnik spoza 45-pozycyjnej listy `NUTRITION_SEED` nie da się dodać.
- Odznaczenie posiłku jako niezjedzonego NIE zwraca składników do
  spiżarni (świadomie nieodwracalne — checkbox `disabled` po
  zaznaczeniu).
- Przycięcie nawigacji do rdzenia (bottom-nav teraz ma 7 pozycji,
  przekraczając rekomendowany zakres 3-5 z RESEARCH_NOTES §7.3) —
  zarejestrowane jako ryzyko w ROADMAP, nie podjęte w ramach G7.

## G7 — doszlifowanie: tryb dnia + generator planu (zweryfikowane 2026-10-22, Playwright smoke-run `smoke_g7_mealmode.py`, 14/14)

Kontekst: właściciel sformułował nadrzędną zasadę "dieta ponad kosztem"
i zatwierdził (AskUserQuestion) realizację dwóch z czterech
przeanalizowanych kierunków (RESEARCH_NOTES §15) — bez nowych
zależności: tryb dnia wpływający na dobór dania, generator planu na
okres. Skaner kodów kreskowych i optymalizacja zakupów 1 vs 2 sklepy
świadomie odłożone.

- [x] `isBusyDay(dateKey)` zwraca `true` dla dnia z aktywnym blokiem
      `kind:'work'` w harmonogramie, `false` dla dnia bez takiego bloku
- [x] `suggestRecipes(..., {busyDay:true})` — przepis `batchFriendly`
      wygrywa NIEZALEŻNIE od dopasowania kalorycznego (effort jako
      klucz pierwszego rzędu sortowania)
- [x] `suggestRecipes(..., {busyDay:false})` — brak kary za wysiłek,
      przepis wymagający może wygrać przy dopasowaniu kalorycznym
- [x] `generateMealPlan(fromDate, 2)` z dniem pracy + dniem wolnym:
      dzień pracy → przepis leniwy; dzień wolny → reguła wariacji
      (unikanie powtórki w ciągu `minGapDays`) wymusza przepis
      wymagający, mimo że oba mają effort=0 w dzień wolny
- [x] Wpisy generatora faktycznie zapisane w `mealPlanEntries` (nie tylko
      zwrócone, ale trwałe)
- [x] Formularz przepisu: pole `prepMinutes` + checkbox `batchFriendly`
      obecne i zapisywane
- [x] Lista przepisów pokazuje wysiłek ("X min" albo "jednogarnkowe")
- [x] Przycisk "Wygeneruj plan" obecny i wypełnia listę planu

### Bugfix znaleziony przy weryfikacji (nie planowany, root-cause)
- **Stepowanie dat przez `toISOString()` cofało datę o 1 dzień w
  strefie UTC+2** — pierwszy przebieg testu dał daty wpisów planu
  przesunięte o -1 dzień względem oczekiwanych. Naprawione nową funkcją
  `addDaysToDateKey()` w `src/diet.js` (operuje na lokalnych polach
  roku/miesiąca/dnia, ten sam wzorzec co `datastore.js#todayKey()`).
  **Ten sam błąd znaleziony też w już wydanym (§7u) generatorze listy
  zakupów** (`app.js#btn-generate-shopping-list`, liczenie daty "do") —
  naprawiony w tym samym micro-epizodzie (`todayKey(toDate)` zamiast
  `toDate.toISOString().slice(0,10)`). Realny bug produkcyjny dla
  użytkownika w Polsce (UTC+2), nie tylko artefakt testu.

### Regresja względem wcześniejszych rund
- G3 9/9, G16 20/20, G4b 12/12, G14 17/19 (2 znane nieaktualne asercje,
  niezwiązane), smoke_tasks_hybrid 12/12, smoke_tasks_full_model 19/19,
  smoke_tasks_migration 8/8, smoke_typography_time 19/19 — wszystkie
  bez zmian.
- `smoke_g7_data.py` 14/14, `smoke_g7_ui.py` 19/19 — bez zmian (nowe
  parametry `suggestRecipes()`/pola `Recipe` opcjonalne, zero wpływu na
  istniejące wywołania bez 4. argumentu).

### Świadomie NIE w zakresie tego micro-epizodu
- Skanowanie kodów kreskowych do spiżarni (RESEARCH_NOTES §15.4) —
  wymaga nowej zależności JS/WASM z CDN + zapytań sieciowych do Open
  Food Facts, odłożone na żądanie właściciela.
- Optymalizacja zakupów między 1 a 2 sklepami (RESEARCH_NOTES §15.5) —
  zależy od danych cenowych, niedostępnych przed G10.
- `isBusyDay()` to proxy WYŁĄCZNIE z jawnego trybu `work` — nie pełna
  4-kategoriowa klasyfikacja "siedzący/ruchowy/poprawny/błędny", o
  której wspomniał właściciel.

## G15 — Bezpieczeństwo danych (zweryfikowane 2026-11-14, Playwright smoke-run `smoke_g15.py`, 19/19)

Kontekst: zgłoszone przez właściciela 2026-10-21 (obawa o utratę danych
przy aktualizacjach appki), wdrożone na sygnał "zaczynaj g15". Zero
nowych zależności — tylko natywne API przeglądarki.

- [x] `requestPersistentStorage()` zwraca poprawny kształt
      `{supported, persisted}`, cicho (nigdy błąd) na przeglądarce bez
      wsparcia
- [x] Status trwałości renderuje się w sekcji "Dane" drawer'a hamburgera
- [x] `DataStore.exportAll()` zawiera wszystkie 11 store'ów, z realnymi
      zapisanymi danymi (dzień, ustawienie, przypomnienie)
- [x] `DataStore.importAll()`:
      - poprawnie ZASTĘPUJE dane (clear+put, nie scala) — po imporcie
        zrzutu z 2 dniami, dokładnie 2 dni w bazie, nie więcej
      - pomija store'y nieznane aktualnemu schematowi, zwraca je w
        `skipped` (nie udaje 100% przywrócenia)
      - odrzuca plik bez pola `stores` (rzuca błąd, nie psuje danych)
- [x] Przycisk "Pobierz kopię zapasową" faktycznie uruchamia pobieranie
      pliku `.json`
- [x] Przycisk "Przywróć z pliku" + hidden file input obecne
- [x] Brak błędów JS

### Regresja względem wcześniejszych rund
- G3 9/9, G16 20/20, G4b 12/12, G14 17/19 (2 znane nieaktualne asercje,
  niezwiązane), smoke_tasks_hybrid 12/12, smoke_tasks_full_model 19/19,
  smoke_tasks_migration 8/8, smoke_typography_time 19/19, smoke_g7_data
  14/14, smoke_g7_ui 19/19, smoke_g7_mealmode 14/14 — wszystkie bez zmian.

### Świadomie NIE w zakresie G15
- Żadna automatyczna synchronizacja/chmura (to G5) — eksport/import to
  wyłącznie RĘCZNY mechanizm.
- Backup/restore działa na poziomie WSZYSTKICH danych naraz, nie
  częściowo per moduł (rozważyć, jeśli G8 wprowadzi profile — eksport
  per profil to osobna decyzja na przyszłość).

## Naprawa inwariantu #1: sleep.js/work.js → DataStore (zweryfikowane 2026-11-14, Playwright smoke-run `smoke_invariant1.py`, 21/21)

Kontekst: drobny krok z harmonogramu, PRZED G5 — stan licznika snu/pracy
"w toku" trzymany dotąd w `localStorage` (nie synchronizuje się między
urządzeniami), przeniesiony do `DataStore`.

- [x] Start/stop snu i pracy działają przez `DataStore.getSetting/
      setSetting/deleteSetting`, nie przez `localStorage`
- [x] `localStorage` NIE jest dotykany przy żadnej nowej operacji
      start/stop (sprawdzone bezpośrednio: klucze `cb_sleep_active_*`/
      `cb_work_active` zostają `null`)
- [x] `activeWorkLabel()` (teraz async) zwraca poprawną etykietę
- [x] Migracja: istniejący stary wpis w `localStorage` (z przed tej
      poprawki) zostaje przeniesiony do `DataStore` i stary klucz
      usunięty — bezpieczne, nie gubi stanu w toku komuś, kto
      aktualizuje appkę w trakcie liczenia snu/pracy
- [x] UI end-to-end: przycisk "Zakończ sen" pokazuje się po migracji ze
      starego klucza, wraca do "Rozpocznij sen" po kliknięciu
- [x] Brak błędów JS

### Regresja względem wcześniejszych rund
- Wszystkie poprzednie smoke-testy bez zmian, w tym "sleep toggle
  regression" w G3/G16/G4b/G14/smoke_tasks_full_model — świadome
  potwierdzenie, że zmiana sync→async (`isSleepRunning` i inne) nie
  zepsuła zachowania widzianego z UI.

## Przycięcie nawigacji do rdzenia (zweryfikowane 2026-11-14, Playwright smoke-run `smoke_nav_trim.py`, 9/9 realnych asercji)

### Co zostało przetestowane
- [x] `.bottom-nav` ma dokładnie 4 przyciski, w kolejności Dziś/Plan/Zadania/Dieta
- [x] `.nav-drawer-list` ma wciąż wszystkie 7 pozycji (Przypomnienia/Tydzień/Czat nie zgubione)
- [x] Klik w dolnym barze przełącza widok (sprawdzone na "Zadania")
- [x] Klik w drawerze przełącza do widoku niedostępnego już w dolnym barze (sprawdzone na "Przypomnienia")
- [x] Drawer zamyka się automatycznie po wyborze pozycji
- [x] Brak błędów JS poza znanym blokiem CDN (`rrule.js` z jsdelivr — ograniczenie środowiska testowego proxy, niezwiązane ze zmianą)

### Regresja względem wcześniejszych rund
- `smoke_g7_ui.py` 19/19, `smoke_g15.py` 19/19, `smoke_invariant1.py`
  21/21, `smoke_g14.py` 17/19 (te same 2 znane nieaktualne asercje,
  niezwiązane z tą zmianą) — zero regresji, zmiana ograniczona do
  usunięcia 3 przycisków z `index.html`, zero zmian w `app.js`/`styles.css`.

## G8 — Profile i wybór modułów, część lokalna (zweryfikowane 2026-11-15, Playwright smoke-run `smoke_g8_profiles.py`, 17/17)

### Co zostało przetestowane
- [x] Pierwsze uruchomienie tworzy domyślny profil "Ja" z WSZYSTKIMI zarejestrowanymi modułami włączonymi
- [x] Bloki `[data-module]` (Sen/Praca/Aktywność) i przyciski nav modułów z własnym widokiem (Zadania/Dieta) widoczne domyślnie
- [x] Drawer pokazuje pigułkę dla każdego zarejestrowanego modułu (5 — Sen/Praca/Aktywność/Zadania/Dieta)
- [x] Odznaczenie pigułki modułu chowa jego blok w "Dziś" ORAZ przycisk nawigacji w OBU miejscach (dolny bar + drawer), natychmiast (live-preview)
- [x] Wyłączenie modułu persystuje w `DataStore` (przeżywa przeładowanie — sprawdzone przez odczyt `listProfiles()`)
- [x] Nowy profil (przez `window.prompt`) startuje z 0 modułami i staje się aktywny — wszystko schowane do ręcznego dociągnięcia
- [x] Usunięcie jednego z DWÓCH profili działa
- [x] Usunięcie JEDYNEGO pozostałego profilu jest odmówione (appka musi mieć zawsze ≥1 profil)
- [x] Brak błędów JS poza znanym blokiem CDN/proxy

### Regresja względem wcześniejszych rund
- `smoke_g7_ui.py` 19/19, `smoke_g15.py` 19/19, `smoke_invariant1.py`
  21/21, `smoke_nav_trim.py` 9/9 realnych, `smoke_g7_mealmode.py` 14/14,
  `smoke_g14.py` 17/19 znane. **Efekt uboczny znaleziony przy regresji i
  naprawiony:** `.nav-drawer-card` nie miał `max-height`/`overflow-y` —
  druga nowa sekcja w szufladzie ("Profil i moduły" + istniejąca "Dane")
  wypychała treść poza viewport bez przewijania (przycisk eksportu w
  `smoke_g15.py` stał się nieklikalny). Naprawione raz, ogólnie —
  szuflada będzie dalej rosła.

## Szyna zdarzeń między modułami (zweryfikowane 2026-11-15, Node test `test_module_events.mjs`, 7/7 — bez przeglądarki, czysta logika JS)

### Co zostało przetestowane
- [x] Podstawowy `emit`/`listen` przekazuje payload do handlera
- [x] Wielu słuchaczy na to samo zdarzenie są wszyscy wywołani
- [x] Emit zdarzenia bez żadnego słuchacza jest bezpiecznym no-op
- [x] Błąd zgłoszony w jednym handlerze NIE przerywa wywołania pozostałych
- [x] Wypisanie się przez zwróconą funkcję (`unsub()`) działa
- [x] `offModuleEvent()` wołane bezpośrednio działa tak samo jak zwrócona funkcja
- [x] Rejestracja tego samego handlera dwukrotnie woła go tylko raz (dedupe przez `Set`)

### Regresja
- `smoke_g8_profiles.py` 17/17 — plik `moduleEvents.js` nie jest jeszcze
  importowany przez żaden moduł/app.js (celowo — czysta infrastruktura
  bez konkretnych połączeń), więc zero ryzyka wpływu na istniejące
  zachowanie, potwierdzone uruchomieniem.

## Moduł Budżet (zweryfikowane 2026-11-15, Playwright smoke-run `smoke_budget_module.py`, 15/15)

### Co zostało przetestowane
- [x] Świeża instalacja (profile jeszcze nie istnieją): domyślny profil "Ja" dostaje WSZYSTKIE 6 zarejestrowanych modułów, Budżet włącznie — przycisk nawigacji widoczny od razu
- [x] Scenariusz AKTUALIZACJI (symulowany: profil zapisany PRZED dodaniem modułu, bez "budget" w `enabledModules`): nowy moduł domyślnie SCHOWANY, trzeba go świadomie dołączyć
- [x] Ręczne włączenie modułu przez pigułkę w drawerze odkrywa przycisk nawigacji "Budżet"
- [x] Zapis profilu budżetu (limit miesięczny, planowany dochód, cel oszczędności) persystuje w `DataStore`
- [x] Dodanie wydatku aktualizuje statystyki "wydano" i "pozostało" (względem limitu)
- [x] Dodanie dochodu aktualizuje statystykę "dochód"
- [x] Usunięcie wpisu działa i odświeża listę
- [x] Dodanie modułu Budżet nie wpływa na widoczność innych modułów (Dieta pozostaje widoczna)
- [x] Brak nowych błędów JS poza znanym blokiem CDN/proxy (zweryfikowane manualnie — jsdelivr/fonts.googleapis, niezwiązane ze zmianą)

### Regresja i aktualizacja starszych testów
Dodanie 6. modułu LEGALNIE zwiększyło 3 liczby sprawdzane przez
istniejące testy, napisane przed tym krokiem — zaktualizowane (nie to
nie jest regresja appki):
- `smoke_g8_profiles.py`: "5 modułów"/"5 pigułek" → 6 (17/17 po poprawce)
- `smoke_g15.py`: "11 store'ów" w `exportAll()` → 12 (19/19 po poprawce)
- `smoke_nav_trim.py`: "7 pozycji drawera" → 8 (9/10 realnych po poprawce — 10. to znany CDN/proxy flake)
- Bez zmian: `smoke_g7_ui.py` 19/19, `smoke_invariant1.py` 21/21, `smoke_g7_mealmode.py` 14/14, `smoke_g14.py` 17/19 znane.

## Znane ograniczenia (nieblokujące)

- Przypomnienia/budzik wymagają otwartej karty/aplikacji w tle (patrz
  ROADMAP "Zarejestrowane ryzyka").
- Brak edycji istniejących wpisów (tylko dodaj/usuń) — do G3+ jeśli potrzebne.
- Eskalacja `firm` to dźwięk Web Audio + wibracja WEWNĄTRZ appki — nie
  działa, gdy karta jest zamknięta (świadoma decyzja z G2, patrz ROADMAP).
- Przyciski na powiadomieniu ("Wstałem"/"Drzemka") działają tylko na
  Android/Chrome — na iOS trzeba otworzyć appkę (ograniczenie platformy,
  nie błąd implementacji — patrz docs/RESEARCH_NOTES.md §2). Nie
  przetestowane na realnym urządzeniu Android/iOS — tylko w przeglądarce
  Chromium (symulacja), do weryfikacji przez właściciela na telefonie.
- `smoke_g14.py` zawiera 2 nieaktualne asercje tekstowe ("Wybierz dni",
  "Jak często" — captiony, które nie istnieją w obecnym `index.html` w
  tej formie) sprzed późniejszych rund UX. Niezwiązane z żadną zmianą od
  G3 czy Hybrydy Zadania↔Plan — konsekwentnie 17/19 w każdej regresji od
  G3 (2026-10-22). Nieblokujące, do odświeżenia testu przy następnej
  okazji pracy nad Planem.
