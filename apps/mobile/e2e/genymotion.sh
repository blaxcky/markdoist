#!/usr/bin/env bash
# Genymotion ohne sichtbares Fenster starten (Reserve zum Android-Emulator). gmtool hat dafür keinen Schalter,
# darum läuft das Fenster in einer unsichtbaren KWin-Sitzung mit eigenem Bildschirm.
# Aufruf: genymotion.sh [Gerät]   Beenden: ~/genymotion/gmtool admin stop "Google Pixel 7" (die Sitzung endet mit).
set -euo pipefail
export GENY_DEVICE="${1:-${GENY_DEVICE:-Google Pixel 7}}"
GMTOOL="$HOME/genymotion/gmtool"
if [ "${GENY_INNER:-}" = 1 ]; then
  unset WAYLAND_DISPLAY
  export QT_QPA_PLATFORM=xcb
  "$GMTOOL" admin start "$GENY_DEVICE"
  while pgrep -f 'genymotion/player' >/dev/null; do sleep 2; done
  exit 0
fi
if pgrep -f 'genymotion/player' >/dev/null; then echo "Genymotion läuft schon."; exit 0; fi
LOG="${TMPDIR:-/tmp}/markdoist-genymotion.log"
GENY_INNER=1 setsid -f dbus-run-session kwin_wayland --virtual --width 1280 --height 1000 --no-lockscreen \
  --xwayland --socket wayland-geny --exit-with-session "$(realpath "$0")" >"$LOG" 2>&1
ADB="$HOME/Android/Sdk/platform-tools/adb"
for _ in $(seq 1 45); do
  serial=$("$ADB" devices | awk '/^127\.0\.0\.1:[0-9]+\tdevice/{print $1; exit}')
  if [ -n "$serial" ] && [ "$("$ADB" -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; then
    echo "Genymotion bereit: $serial"
    exit 0
  fi
  sleep 2
done
echo "Genymotion ist nach 90 s nicht bereit, siehe $LOG" >&2
exit 1
