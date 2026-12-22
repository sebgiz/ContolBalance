#!/bin/bash
# Uruchamia ControlBalance lokalnie: startuje prosty serwer HTTP w folderze
# site/ (appka MUSI być serwowana przez http://, nie otwierana jako plik —
# Service Worker nie działa z file://, patrz ARCHITECTURE_MANIFEST.md) i
# otwiera aplikację w domyślnej przeglądarce.
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT=8731

cd "$DIR/site" || exit 1

# Jeśli port 8731 jest już zajęty (serwer z poprzedniego uruchomienia wciąż
# działa), ta komenda po prostu zawiedzie po chwili i nic złego się nie
# stanie — otworzymy przeglądarkę na już działający serwer.
(python3 -m http.server "$PORT" >/tmp/controlbalance-server.log 2>&1 &)
sleep 1

xdg-open "http://localhost:$PORT/app/" >/dev/null 2>&1 &
