#!/usr/bin/env bash
# After try.sh: chooses a place in Live and opens the planes, the one part that only works in the real app.
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$PATH"
# Taps the first thing on the screen whose text starts with $1.
tap() {
  for i in 1 2 3 4 5 6; do
    adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 || true
    spot=$(adb exec-out cat /sdcard/ui.xml | python3 -c '
import re, sys
for m in re.finditer(r"<node [^>]*>", sys.stdin.read()):
    n = m.group(0); text = re.search(r" text=\"([^\"]*)\"", n).group(1) or re.search(r"content-desc=\"([^\"]*)\"", n).group(1)
    x1, y1, x2, y2 = map(int, re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n).groups())
    if text.startswith(sys.argv[1]) and x2 > x1 and y2 > y1 and ("EditText" in n or len(sys.argv) < 3): print((x1 + x2) // 2, (y1 + y2) // 2); break' "$@")
    if [ -n "$spot" ]; then adb shell input tap $spot; sleep 3; return; fi
    sleep 3
  done
  echo "not on the screen: $1"; adb exec-out screencap -p > missing.png; return 1
}
tap "Choose a place"
tap "" field; adb shell input text "Stockholm"; sleep 6; adb shell input keyevent 111; sleep 2
adb exec-out screencap -p > place.png
tap "Stockholm Sverige" || tap "Stockholm"
sleep 12; adb exec-out screencap -p > home.png
adb shell input swipe 500 1800 500 600 400; sleep 2; adb exec-out screencap -p > home2.png
tap "PLANES" || tap "Planes"
sleep 12; adb exec-out screencap -p > planes.png
