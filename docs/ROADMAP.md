# ROADMAP.md — ControlBalance (V2 foundation)

Status: ŹRÓDŁO PRAWDY dla priorytetów.

## AKTYWNY CEL: V2 foundation — aplikacja gotowa do testowania na telefonie

Aplikacja ma działać jako **PWA instalowana z przeglądarki** (nie plik APK), wyglądać nowocześnie i od razu oferować użytkownikowi:
- jasne instrukcje instalacji na landing page,
- onboarding przy pierwszym uruchomieniu (płeć, wiek, waga, wzrost, cele, włączone moduły),
- przejrzysty, współczesny wygląd głównego ekranu i nawigacji.

Realizacja: **GOAL V2.0** (UX + onboarding + redesign) → **GOAL V2.1** (dokończenie modularności UI) → **GOAL V2.2** (czat P2P między urządzeniami) → **GOAL V2.3** (analiza G5 jako raport).

---

## GOAL V2.0 — UX foundation: landing, onboarding, redesign

### V2.0.1 — Landing page wyjaśnia PWA
- Wyraźny komunikat: „To aplikacja internetowa. Zainstaluj ją z Chrome/Safari → Dodaj do ekranu głównego.”
- Sekcja z krokami instalacji dla Android / iOS / desktop.
- Żaden przycisk nie sugeruje pobierania pliku.

### V2.0.2 — Onboarding przy pierwszym uruchomieniu
- Pełnoekranowy wizard wyświetlany tylko raz (`localStorage/onboardingComplete`).
- Kroki:
  1. Witaj + krótki opis filozofii (dane lokalnie, balans życia).
  2. Profil ciała: płeć, data urodzenia, wzrost, waga.
  3. Cele: sen, praca, dieta, ruch, budżet, zdrowie psychiczne — wybór priorytetów.
  4. Moduły: włączenie/wyłączenie modułów (Dieta, Budżet, Czat, Sklep itp.).
  5. Gotowe — wejdź do aplikacji.
- Dane onboardingowe zapisane do `DataStore` i użyte do:
  - obliczenia BMR/TDEE,
  - spersonalizowanych sugestii na dashboardzie,
  - wstępnego profilu (`profiles.js`).

### V2.0.3 — Redesign głównego ekranu "Dziś"
- Nowoczesna karta podsumowania dnia (hero card).
- Czytelne, większe typografie i lepsze kolory (zachowując obecną paletę).
- Sticky nagłówek z datą i avatarem profilu.
- Szybkie akcje "Dodaj sen", "Dodaj posiłek", "Dodaj wydatek" z głównego ekranu.

### V2.0.4 — Naprawa PWA: instalacja + offline
- **Problem odkryty przy testach QR (2026-12-23):** aplikacja wyglądała jak demo
  serwowane z GitHub Pages. Główne przyczyny:
  1. `site/app/index.html` (wersja produkcyjna) rozjechała się z `app/index.html`
     — miała błędne ścieżki (`app/src/app.js` zamiast `src/app.js`), więc JS się
     nie ładował i przyciski nie działały.
  2. Service Worker nie był rejestrowany w `app/index.html` — brak instalacji PWA
     i offline.
- Rozwiązanie:
  - Rejestracja `service-worker.js` w `app/index.html`.
  - Synchronizacja `site/app/` z `app/` przy każdym deployu (workflow GitHub
    Actions kopiuje `app/` do `site/app/`).
  - Manifest PWA dla landing page (`site/manifest.json`) ze `start_url: ./app/`,
    żeby użytkownik dodający landing page do ekranu głównego trafiał do appki.
- Po zmianach: JS się ładuje, Service Worker aktywowany, manifest poprawny,
  wymagane ikony obecne.
- Porządek w repo: `app/` jest jedynym źródłem prawdy dla aplikacji.
  `site/app/` został usunięty z repozytorium i jest generowany automatycznie
  przez workflow deploy. `start_app.sh` oraz `docs/RUNNING_LOCALLY.md`
  wskazują teraz na `app/` jako katalog serwowany lokalnie.
- Ostateczną weryfikację promptu instalacji wykonuje właściciel na telefonie
  po deployu (wymaga HTTPS + przeglądarki mobilnej).

### V2.0.5 — Landing page i QR jasno prowadzą do instalacji
- **Problem odkryty w testach (2026-12-23):** użytkownik wchodzący ze strony
  głównej widział tylko „Otwórz aplikację”, po czym trafiał do `/app/` w
  przeglądarce bez wyraźnego CTA instalacji. QR prowadził do landing page
  zamiast bezpośrednio do aplikacji.
- Rozwiązanie:
  - Główny CTA na landing page: „Zainstaluj / otwórz aplikację”.
  - Nagłówek wyjaśnia, że to PWA do dodania do ekranu głównego.
  - Sekcja instalacji przemianowana na „Jak zainstalować?” i opisuje instalację,
    nie tylko otwarcie strony.
  - Przyciski per platforma nazywają się „Zainstaluj na …”.
  - QR kod wygenerowany na nowo i prowadzi bezpośrednio do `/app/`.
  - Wewnątrz `/app/` widoczny banner instalacji na ekranie „Dziś” z przyciskiem
    wywołującym systemowy prompt (Android/Chrome) lub instrukcją (iOS/Safari).
  - Wykrywanie WebView skanera QR — jeśli QR otworzy się w wbudowanej
    przeglądarce, użytkownik widzi komunikat „Otwórz w Chrome/Safari”.

---

## GOAL V2.1 — Dokończenie modularności UI

- Wydzielić pozostałe widoki z `app.js` do `app/src/views/`.
- Zachować istniejące API (`init()`, `render()`, opcjonalnie `setup()`).
- Uaktualnienie `app.js` i importów.

---

## GOAL V2.2 — Czat P2P między urządzeniami

- Dokończenie `chat.js`.
- Realny test między dwoma urządzeniami lub symulacją.
- STOP jeśli sandbox blokuje CDN/Nostr.

---

## GOAL V2.3 — Analiza G5 (sync w chmurze)

- Koszt utrzymania martwego kodu przygotowanego pod sync vs wycięcie.
- Tylko analiza i rekomendacja — bez modyfikacji kodu.

---

## HISTORYCZNY ROADMAP V1

Pełna historia goali V1, decyzji strategicznych i logu postępu została
zarchiwizowana w `docs/ROADMAP_HISTORY.md`.

---

## Log postępu

| Data | Krok | Wynik |
|------|------|-------|
| 2026-12-22 | Archiwizacja V1 ROADMAP.md | Nowy ROADMAP.md z GOAL V2.0 jako aktywnym celem |
| 2026-12-22 | V2.0.1 + V2.0.2 | Landing page wyjaśnia PWA + onboarding wizard z profilem, celami i modułami |
| 2026-12-22 | V2.0.3 | Redesign ekranu Dziś: hero card, quick actions bar, today cards |
| 2026-12-23 | V2.0.4 | Naprawa PWA: rejestracja Service Workera, manifest landing page, QR do /app/ |
| 2026-12-23 | V2.0.5 | Landing page i QR jasno prowadzą do instalacji PWA; banner wewnątrz app |

---

## Zarejestrowane ryzyka

- Użytkownik oczekuje pliku APK, a ControlBalance to PWA. Należy wyraźnie komunikować na landing page.
- Brak kont/logowania w V1 — funkcja do zaplanowania po GOAL V2.0.
- Profilowanie zdrowotne (dzieci, kobiety, anemia, otyłość) — moduły do zaprojektowania po V2.0.
