#!/usr/bin/env bash
# After try.sh: chooses a place in Live and opens the planes, the one part that only works in the real app.
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$PATH"
# Taps the first thing on the screen whose text starts with $1. With "field": the text box.
tap() {
  for i in 1 2 3 4 5 6; do
    adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 || true
    spot=$(adb exec-out cat /sdcard/ui.xml | python3 -c '
import re, sys
for m in re.finditer(r"<node [^>]*>", sys.stdin.read()):
    n = m.group(0); text = re.search(r" text=\"([^\"]*)\"", n).group(1) or re.search(r"content-desc=\"([^\"]*)\"", n).group(1)
    x1, y1, x2, y2 = map(int, re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n).groups())
    if text.startswith(sys.argv[1]) and x2 > x1 and y2 > y1 and ("EditText" in n) == (len(sys.argv) > 2): print((x1 + x2) // 2, (y1 + y2) // 2); break' "$@")
    if [ -n "$spot" ]; then adb shell input tap $spot; sleep 3; return; fi
    sleep 3
  done
  echo "not on the screen: $1"; adb exec-out screencap -p > missing.png; return 1
}
( while sleep 2; do adb emu geo fix 18.07 59.33 > /dev/null || true; done ) & FIX=$!; trap 'kill $FIX || true' EXIT
tap "Choose a place"
tap "Use my location"; adb exec-out screencap -p > 1-permission.png
tap "While using the app"; sleep 40; adb exec-out screencap -p > 2-location.png
adb shell am force-stop io.github.goose812.live; adb shell am start -W -n io.github.goose812.live/.MainActivity > /dev/null; sleep 8
tap "Near" || { echo "no location in the emulator: searching instead"; tap "Choose a place"; }
# What this machine and the emulator get from the source of alerts, to compare with what the app says.
curl -s -m 20 -o /dev/null -w "alerts from here: %{http_code} in %{time_total} s\n" https://vmaapi.sr.se/api/v3/alerts || true
adb shell ping -c 2 -W 5 vmaapi.sr.se | tail -3 || true
tap "" field; adb shell input text "Amsterdam"; sleep 6; adb shell input keyevent 111; sleep 2
tap "Amsterdam"; sleep 12; adb exec-out screencap -p > 3-home.png
adb shell input swipe 500 1900 500 500 400; sleep 3; adb exec-out screencap -p > 4-more.png
tap "PLANES" || tap "Planes"
sleep 12; adb exec-out screencap -p > 5-planes.png
adb shell input keyevent 4; sleep 60; adb exec-out screencap -p > 6-a-minute-later.png
