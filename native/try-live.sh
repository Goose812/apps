#!/usr/bin/env bash
# After try.sh: chooses a place in Live and opens the planes, the one part that only works in the real app.
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$PATH"
# Taps the first thing on the screen whose text starts with $1, or is just that when it ends with a dollar sign. With "field": the text box.
tap() {
  for i in 1 2 3 4 5 6 7 8; do
    adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 || true
    spot=$(adb exec-out cat /sdcard/ui.xml | python3 -c '
import re, sys
for m in re.finditer(r"<node [^>]*>", sys.stdin.read()):
    n = m.group(0); text = re.search(r" text=\"([^\"]*)\"", n).group(1) or re.search(r"content-desc=\"([^\"]*)\"", n).group(1)
    x1, y1, x2, y2 = map(int, re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n).groups())
    if (text == sys.argv[1][:-1] if sys.argv[1].endswith("$") else text.startswith(sys.argv[1])) and x2 > x1 and y2 > y1 and ("EditText" in n) == (len(sys.argv) > 2): print((x1 + x2) // 2, (y1 + y2) // 2); break' "$@")
    if [ -n "$spot" ]; then adb shell input tap $spot; sleep 3; return; fi
    [ -z "${SCROLL:-}" ] || adb shell input swipe 500 1600 500 1100 500
    sleep 2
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
tap "" field; adb shell input text "Stockholm"; sleep 6; adb shell input keyevent 111; sleep 2
tap "Stockholm"; sleep 15; adb exec-out screencap -p > 3-home.png
page() { adb shell am start -W -n io.github.goose812.live/.MainActivity --es to "$1" > /dev/null; sleep "${2:-6}"; }
page map 15; adb exec-out screencap -p > 4-map.png
page look 10; adb exec-out screencap -p > 5-look.png
# Notifications: switch on, answer the phone's question, show the example.
page alerts 8
SCROLL=1 tap "Turn on"; adb exec-out screencap -p > 6-question.png; tap 'Allow$'; sleep 8; adb exec-out screencap -p > 7-on.png
tap "Show an example"; adb exec-out screencap -p > 8-example.png
adb shell cmd statusbar expand-notifications; sleep 3; adb exec-out screencap -p > 9-shade.png; adb shell cmd statusbar collapse; sleep 2
# The widget
page settings 6; SCROLL=1 tap "Put the widget"; sleep 3; adb exec-out screencap -p > 10-widget-question.png; tap 'Add to home screen' || true; sleep 5
adb shell input keyevent 3; sleep 20; adb exec-out screencap -p > 11-widget.png
# The regular check: is it planned, and does it work when Android starts it with the app closed?
adb shell dumpsys jobscheduler | grep -A4 "live/.Check" | head -12 || true
before=$(adb logcat -d | wc -l); adb shell am kill io.github.goose812.live; adb shell cmd jobscheduler run -f io.github.goose812.live 1; sleep 15
adb logcat -d | tail -n +"$before" | grep -iE "goose812|FATAL|AndroidRuntime" | tail -20 || true
adb exec-out screencap -p > 12-after-check.png
if adb logcat -d | grep -q "FATAL EXCEPTION"; then adb logcat -d | grep -A12 "FATAL EXCEPTION" | head -40; exit 1; fi
