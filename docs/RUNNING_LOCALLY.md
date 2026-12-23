# Jak uruchomić ControlBalance lokalnie

Zapisane na stałe (2026-12-21), żeby nie zgubić się jak wcześniejsza
instrukcja GitHub Pages, która została przekazana tylko w czacie i nigdy
nie trafiła do dokumentacji.

## Dlaczego appki nie da się po prostu otworzyć jako pliku

ControlBalance używa Service Workera (offline cache, aktualizacje) i ES
modules (`<script type="module">`) — żadne z tych dwóch nie działa
poprawnie otwarte przez `file://`. Appka MUSI być serwowana przez
`http://` (choćby lokalny serwer), nawet do testów na własnym laptopie.

## Dedykowany port: 8731

ControlBalance ma **zastrzeżony, stały port 8731** — NIE 8000/8080/3000,
bo to popularne porty, które łatwo kolidują z innymi projektami na tym
samym komputerze. Port 8731 to też ten sam port, którego agent używa do
testów smoke w środowisku pracy nad appką — spójność, nie przypadek.

**Nigdy nie zmieniaj tego portu bez zapisania tu nowej wartości** — jeśli
kiedyś okaże się zajęty, zaktualizuj ten plik I `start_app.sh` razem.

## Uruchomienie — skrót (zalecane)

W folderze `/projects/kod/ControlBalance/` są dwa pliki:

- `start_app.sh` — skrypt startowy (serwer + otwarcie przeglądarki)
- `Uruchom_ControlBalance.desktop` — klikalna ikona uruchamiająca skrypt

Jednorazowo: nadaj uprawnienia do wykonywania (`.desktop` → Właściwości →
Uprawnienia → "Pozwól na wykonywanie jako program"; przy pierwszym
dwukliku Ubuntu może zapytać o zaufanie — potwierdź). Potem wystarczy
dwuklik.

## Uruchomienie — ręcznie w terminalu

Źródłem prawdy dla aplikacji jest katalog `app/`. Serwuj go bezpośrednio:

```
cd /projects/kod/ControlBalance/app && (python3 -m http.server 8731 &) && sleep 1 && xdg-open http://localhost:8731/
```

Zatrzymanie serwera (jeśli trzeba): `pkill -f "http.server 8731"`.

Katalog `site/app/` jest **generowany automatycznie przez workflow deploy** z
`app/` — nie edytuj go ręcznie, bo zmiany znikną przy kolejnym pushu.

## WAŻNE — aktualizacja appki po zmianach w kodzie

Service Worker cache'uje agresywnie (cache-first). Samo przeładowanie
strony (F5) **często NIE wystarcza**, żeby zobaczyć nową wersję — trzeba:

1. **Zamknąć całkowicie kartę/okno** z appką (nie tylko przeładować).
2. Otworzyć `http://localhost:8731/` od nowa.
3. Jeśli dalej widać starą wersję: DevTools (F12) → Application →
   Service Workers → sprawdź czy jest wpis "waiting to activate", kliknij
   "skipWaiting"/"Update".
4. Awaryjnie: DevTools → Service Workers → "Unregister" + Application →
   Storage → "Clear site data" (czyści tylko cache plików appki, NIE
   dane użytkownika w IndexedDB — te są osobno), potem normalne
   przeładowanie.
