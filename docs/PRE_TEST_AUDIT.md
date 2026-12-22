# ControlBalance — audyt: co poprawić/dodać przed testami P2P

Aktualizacja 2026-12-22:
- Dodano przycisk instalacji PWA w menu hamburgera (`beforeinstallprompt`).
- Wygenerowano kod QR do szybkiego otwarcia strony na telefonie/tablecie: `docs/assets/qr-install.png`.
- Uzupełniono `manifest.json` o `categories`, `lang`, `dir`.

## 1. Nazewnictwo i zaufanie do marki ✅ (już naprawione)
- Literówka `ContolBalance` → `ControlBalance` poprawiona w repo, nazwie GitHub, katalogu lokalnym, package.json i dokumentacjach.
- Następny krok: upewnić się, że każdy nowy plik/tłumaczenie używa poprawnej nazwy.

## 2. UX / przyjazność mobilna (PWA) — rekomendacje przed testami

### 2.1 Splash screen i ikony
- Brakuje pliku `/app/apple-touch-icon.png` oraz `<link rel="apple-touch-icon">` w `index.html`.
  Na iOS bez tego ikona „Dodaj do ekranu głównego” będzie niskiej jakości miniaturką strony.
  **Rekomendacja:** wygenerować touch-icon z `icons/icon-512.png` (152×152/180×180) i dodać link.

### 2.2 Status bar / safe-area
- W `manifest.json` jest `theme_color`, ale brak `status_bar` (iOS) i nie ma `viewport-fit=cover` — faktycznie jest.
  Warto dodać `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`.

### 2.3 Inputy mobilne
- Wiele inputów typu `type="number"` dla wag/wzrostu — OK, ale daty/pieniądze powinny mieć `inputmode="decimal"` dla lepszej klawiatury.
- Pola data (`<input type="date">`) są dobre, ale nie wszędzie (np. w budżecie brak szybkiego wyboru daty? Sprawdzić).

### 2.4 Haptic feedback
- W `app.js:1390` wibracja jest używana przy eskalacji. Można dodać krótkie wibracje (`navigator.vibrate(20)`) przy:
  - kliknięciu „Start/Stop sen/praca” (potwierdzenie),
  - oznaczeniu posiłku jako zjedzony,
  - wysłaniu wiadomości w czacie.
  **Uwaga:** iOS Safari nie wspiera Vibration API (połowa użytkowników telefonów tego nie zobaczy — traktować jako progresywne wzbogacenie).

### 2.5 Pull-to-refresh / overscroll
- PWA w standalone na Androidzie często ma domyślny pull-to-refresh, co może być denerwujące przy scrollowaniu listy w dół.
  **Rekomendacja:** dodać `overscroll-behavior-y: none;` na `html, body` w CSS.

### 2.6 Dolnny dock / hamburger
- Obecnie są dwa wejścia: hamburger (pełne menu) i dock (Dziś/Plan/Zadania + moduły).
  To jest OK, ale hamburger otwiera overlay z dużym białym card — na małym telefonie może zajmować za dużo.
  **Rekomendacja:** w wersji mobilnej hamburger powinien otwierać drawer od lewej/dolnej krawędzi z listą zajmującą ~80% ekranu i łatwym zamknięciem (tło klikalne).

### 2.7 Font-size / accessibility
- Sprawdzić czy przyciski są min. 44×44 CSS px (dotyk).
- Niektóre opisy (`.meta`) mogą mieć mały font-size; warto zapewnić minimum 12–14px i kontrast 4.5:1.

### 2.8 Share / invite link
- Czat P2P kopiuje link do schowka. Android/iOS mają Web Share API (`navigator.share`).
  **Rekomendacja:** gdy dostępne, użyć `navigator.share({ title: "ControlBalance zaproszenie", url })` zamiast tylko clipboard.

### 2.9 "Dodaj do ekranu głównego" prompt ✅ (wdrożone)
- Dodano obsługę `beforeinstallprompt` w `app.js` oraz przycisk „Zainstaluj ControlBalance" w menu hamburgera.
- Dla Safari/iOS pokazywana jest instrukcja: Udostępnij → Dodaj do ekranu głównego.
- Wygenerowano kod QR `docs/assets/qr-install.png`, żeby tester mógł szybko otworzyć stronę na telefonie.

## 3. Wykorzystanie zasobów urządzenia — audyt

### 3.1 Internet
- ✅ Trystero CDN, GH Pages — działa.
- ⚠️ Trystero jest ładowany tylko przy otwarciu czatu, więc appka nie wymaga internetu do podstawowych funkcji.
- ⚠️ Czat wymaga wspólnego relaya WebSocket — użytkownik musi sam uruchomić `relay_server.js`. To blocker dla „zwykłego” użytkownika.
  **Rekomendacja:** rozważyć publiczny relay Nostr (zachowując E2E) lub własną usługę GH Actions relay (tylko sygnalizacja), z fallbackiem do local relay. Bez tego testy P2P między urządzeniami będą wymagać komputera w tej samej sieci jako relaya.

### 3.2 Krokomierz / Activity API
- ❌ Brak. Aktualnie aktywność jest wpisywana ręcznie.
- **Web APK + Sensors API:**
  - `Accelerometer`, `Gyroscope`, `LinearAccelerationSensor` — dostępne w Chrome na Android (ale wymagają HTTPS i Permissions Policy).
  - iOS Safari: brak wsparcia dla Generic Sensor API; ale od iOS 13 w górę jest `DeviceMotionEvent` (wymaga pozwolenia użytkownika).
- **Rekomendacja V1:** nie budować własnego krokomierza (kosztowne, niedokładne). Zamiast tego:
  - Dodać przycisk „Zapisz spacer/bieg” z ręcznym czasem + opcjonalnie geolokacja.
  - Geolokacja (`navigator.geolocation.watchPosition`) pozwala policzyć dystans i prędkość dla aktywności outdoor (np. spacer, rower, bieg).
  - Wibracja start/stop dla potwierdzenia.
  - W przyszłości (V3) podpiąć Apple Health / Google Fit przez wrapper Capacitor albo Web API (gdy będą dostępne).

### 3.3 Obiektyw / Camera API
- ❌ Brak.
- **Use cases:**
  - Zrobienie zdjęcia posiłku i przypisanie do wpisu (dieta).
  - Skanowanie paragonu / rachunku (budżet) — OCR wymaga backendu lub biblioteki (np. Tesseract.js), niewskazane w V1 offline.
- **Rekomendacja V1:** dodać opcję „Zrób zdjęcie posiłku" używając `<input type="file" accept="image/*" capture="environment">`. Nie wymaga żadnych uprawnień runtime; zdjęcie zapisać jako File/Blob w IndexedDB.

### 3.4 Geolokacja
- ❌ Brak.
- **Use case:** aktywność outdoor (spacer, bieg, rower) — track GPS, później dystans i prędkość średnia.
- **Rekomendacja:** dodać tryb „śledź aktywność" w module Aktywność — `watchPosition` co 5–10s, zapis w IndexedDB, stop przy zatrzymaniu. Ekonomia: GPS jest stosunkowo drogi, więc śledzenie powinno być jawne (użytkownik klika START/STOP), nie działające w tle.

### 3.5 Powiadomienia w tle
- ✅ Używane `setInterval` + Notification API.
- ⚠️ `setInterval` w foregroundu co 20s jest akceptowalne, ale na telefonie PWA w tle zostaje zawieszona.
- ⚠️ Brak Periodic Background Sync / Background Fetch. Na iOS niemożliwe; na Android Chrome częściowo możliwe, ale wymaga osobnego research i jest ograniczone.
- **Rekomendacja:** pozostać przy powiadomieniach tylko gdy appka jest otwarta (V1), zaplanować Web Push (serwer) w G10.

### 3.6 Wake Lock
- ❌ Brak.
- **Use case:** podczas śledzenia aktywności geolokacją ekran nie gaśnie.
- **Rekomendacja:** użyć Screen Wake Lock API (`navigator.wakeLock.request("screen")`) gdy trwa aktywność ze śledzeniem GPS. iOS Safari nie wspiera — fallback: nic nie rób.

### 3.7 Storage / ekonomia danych
- ✅ IndexedDB, requestPersistentStorage — jest.
- ⚠️ Czat P2P zapisuje historię lokalnie. Wraz z obrazkami (gdy dodamy) może rosnąć.
- **Rekomendacja:** dodać settings „Limit historii czatu" / „Wyczyść stare/obrazki".

## 4. Gotowość do testów P2P — checklista
- [x] Repo publiczne i GitHub Pages działa.
- [x] Nazwa poprawna.
- [x] UI czatu jest obecny zgodnie z ARCHITECTURE_MANIFEST §7e.
- [ ] Potwierdzić w przeglądarce (np. Chrome Desktop + DevTools mobile), że czat UI się otwiera bez błędów CDN.
- [ ] Uruchomić `relay_server.js` i test lokalny dwie karty.
- [ ] Test między urządzeniami z relaya w tej samej sieci.

## 5. Podsumowanie: co najpierw wdrożyć przed testami
Priorytet wysoki, niski koszt:
1. `apple-touch-icon` + status-bar meta.
2. Web Share API dla zaproszenia czatu.
3. `overscroll-behavior-y: none`.
4. Krótki haptic feedback dla głównych akcji (start/stop sen-praca, wyślij czat, oznacz posiłek).
Priorytet średni:
5. Dodanie aktywności z geolokacją (spacer/bieg/rower).
6. Zdjęcie posiłku w diecie.
7. Prompt PWA (beforeinstallprompt).
Nie na teraz (V2/V3):
8. Integracja HealthKit/Google Fit.
9. OCR paragonów.
10. Własny/globalny relay dla P2P (wymaga decyzji architektonicznej i ewentualnie serwera).
