# Analiza G5 — Konto i synchronizacja w chmurze

Status: analiza gotowa do decyzji właściciela.  
Nie wprowadzono żadnych zmian w kodzie w tym obszarze.

## Stan faktyczny

G5 jest odnotowane w dokumentach jako **wstrzymane** (2026-11-14, decyzja właściciela: „na razie działamy lokalnie, nie przenosimy na serwer zew.”). W kodzie źródłowym **nie ma dedykowanego kodu G5** (brak katalogu `src/sync/`, adaptera sieciowego, modeli konta, endpointów, kluczy API do chmury itp.). Architektura jest jednak świadomie przygotowana pod G5 na poziomie kontraktów:

- **DataStore** (`app/src/datastore.js`) to jedyna abstrakcja dostępu do danych; UI nie odwołuje się bezpośrednio do IndexedDB/localStorage.
- **Sleep/Work** zostały przeniesione z `localStorage` do `DataStore` jako „poprawka inwariantu #1 PRZED G5” (zapisane w `ARCHITECTURE_MANIFEST.md` §7x i `ROADMAP.md`).
- Eksport/import JSON (`G15`) działa jako ręczny most PC↔telefon do czasu G5.
- Czat P2P (`G9`) został właśnie uruchomiony na lokalnym relaya `ws-relay`, więc synchronizacja treści wiadomości odbywa się urządzenie-do-urządzenia, a nie przez serwer aplikacji.

## Co oznacza „martwy kod przygotowany pod G5”

Po przeglądzie repo nie znaleziono fragmentów, które można by uznać za wyraźny „martwy kod G5” (np. nieużywane importy, niepodłączone funkcje sync, puste pliki szkieletowe). Przygotowanie pod G5 przyjmuje formę **decyzji architektonicznych i kontraktów**, nie fizycznego kodu. Koszt jego utrzymania jest więc niski, ale niezerowy:

| Pozycja | Koszt utrzymania | Ryzyko przy wycięciu |
|---------|------------------|----------------------|
| Abstrakcja `DataStore` (async API, migracje, store’y) | Niski — jest aktywnie używana przez całą aplikację; kosztem jest świadome projektowanie pod przyszły adapter, a nie dedykowany kod | Brak — DataStore jest rdzeniem V1 |
| Migracje `sleep.js`/`work.js` do DataStore | Niski — już wdrożone i przetestowane (31 testów przechodzi) | Średnie — cofnięcie do `localStorage` zepsułoby przyszłą synchronizację i wymagałoby ponownej migracji |
| Brak bezpośrednich odwołań UI do localStorage/IndexedDB | Niski — wymaga dyscypliny przy code review | Wysokie — złamanie tej zasady utrudniłoby późniejszy sync adapter |
| Eksport/import JSON (G15) | Niski — używany funkcjonalnie jako backup | Niskie — można usunąć, ale to straci tymczasowy most PC↔telefon |
| `moduleRegistry.js` / `moduleEvents.js` / profile (G8) | Niski/średni — profile są częściowo gotowe lokalnie, ale „udostępnianie innym” (wariant C) czeka na G5 | Średnie — wycięcie profili cofnęłoby G8, które jest już częściowo zaimplementowane i zaakceptowane przez właściciela |

## Opcje decyzyjne

### Opcja A — Zachować przygotowanie pod G5 (rekomendowana)

- Nie usuwać żadnego kodu.
- Utrzymywać kontrakty: DataStore, brak bezpośredniego localStorage w UI, migracje.
- G5 pozostaje wstrzymane do czasu decyzji właściciela o własnej infrastrukturze serwerowej.
- **Zalety:** zero kosztu migracji przy starcie G5; spójność z dokumentacją; chroni wcześniejszą pracę (sleep/work migration).
- **Wady:** niewielki narzut dyscypliny przy każdej nowej funkcji (wszystko przez DataStore).

### Opcja B — Wyciąć „miękkie” przygotowanie pod G5

- To oznaczałoby głównie: złagodzenie zasady „wszystko przez DataStore”, dopuszczenie localStorage dla stanu tymczasowego, ewentualnie rezygnację z async API tam, gdzie nie jest konieczne.
- **Zalety:** krótszy kod w niektórych miejscach, mniejszy overhead mentalny dla V1.
- **Wady:** przywrócenie G5 wymagałoby kosztownej rewizji; zwiększa ryzyko, że nowy kod będzie niezgodny z przyszłym sync adapterem; koliduje z już zakończonym G8 (profile lokalne współdzielą abstrakcję danych).

### Opcja C — Rozpocząć szkielet G5

- Dodać pusty `src/sync/`, interfejs `SyncAdapter`, konfigurację konta.
- **Zalety:** wizualny postęp, łatwiejszy start G5.
- **Wady:** powstaje prawdziwy martwy kod do utrzymania; właściciel wyraźnie powiedział, że na razie nie przenosi na serwer zewnętrzny; przedwczesna optymalizacja.

## Rekomendacja

**Opcja A** — nie wycinać. Obecne „przygotowanie pod G5” to głównie architektura i kontrakty, a nie martwy kod. Wycięcie zaoszczędziłoby niewiele, a znacząco podwyższyłoby koszt ewentualnego powrotu do G5. Jedyny realny kandydat do usunięcia to **Opcja C** jako coś, czego nigdy nie zaczynaliśmy i nie powinniśmy zaczynać bez sygnału właściciela.

## Działania niezależne od decyzji

Nawet przy Opcji A warto monitorować:

1. Czy nowe funkcje dodają bezpośrednie odwołania do `localStorage`/`IndexedDB` poza `DataStore`.
2. Czy `DataStore.exportAll()`/`importAll()` są aktualizowane przy dodawaniu nowych store’ów.
3. Czy migracje jednorazowe są idempotentne, żeby przyszły sync adapter mógł je bezpiecznie uruchomić na nowym urządzeniu.

---

Podsumowanie dla właściciela: **nie ma czego wycinać w obszarze G5**. Obecny stan jest celowy, tani w utrzymaniu i zgodny z wcześniejszą decyzją wstrzymania G5.
