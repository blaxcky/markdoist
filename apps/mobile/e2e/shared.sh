#!/usr/bin/env bash
# Geteilte Listen (4.15) im Emulator, eigener Lauf: Die App braucht dafür einen Build gegen den Ersatzserver
# (EXPO_PUBLIC_SHARE_BASE_URL=http://localhost:9077 und unverschlüsseltes HTTP, siehe docs/ABNAHME.md, 30.12.2026).
# Voraussetzung sonst wie run.sh. Prüft am Ende Server und Datei.
set -euo pipefail
cd "$(dirname "$0")"
PORT=9077
DIR=/sdcard/Documents/MarkdoistTest
export PATH="$PATH:$HOME/Android/Sdk/platform-tools"
node ../../../tools/share-server.mjs $PORT &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; adb reverse --remove tcp:$PORT >/dev/null 2>&1 || true' EXIT
adb reverse tcp:$PORT tcp:$PORT
SHARE="http://localhost:$PORT" bash run.sh flows/00-choose-folder.yaml shared/geteilt.yaml
web=$(curl -sS "http://localhost:$PORT/lists/482915730264.json")
for t in '"Milch","done":true' '"Kaese","done":false'; do
  if grep -qF -- "$t" <<<"$web"; then echo "OK   im Web: $t"; else echo "FEHL im Web fehlt: $t ($web)"; exit 1; fi
done
text=$(adb shell "cat '$DIR/Wocheneinkauf.md'" | tr -d '\r')
for t in "kind: shared-list" "- [x] Milch" "- [ ] Kaese" "- [ ] Eier für Kuchen" "- [x] Äpfel"; do
  if grep -qF -- "$t" <<<"$text"; then echo "OK   Wocheneinkauf.md enthält: $t"; else echo "FEHL Wocheneinkauf.md enthält nicht: $t"; exit 1; fi
done
