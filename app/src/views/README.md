# Widoki per moduł

Ten katalog powstaje w ramach modularności UI. Każdy plik eksportuje:
- `init()` — jednorazowa rejestracja listenerów DOM,
- `render()` — aktualizacja zawartości widoku,
- opcjonalnie `setup()` jeśli widok wymaga inicjalizacji danych.

Widoki ładowane są jako ES modules w `app.js` i podpinane pod `switchToView`.
Nie wprowadzamy frameworka — pozostajemy przy vanilla JS, aby nie zwiększać
kosztu utrzymania i zachować zgodność z obecnym PWA.
