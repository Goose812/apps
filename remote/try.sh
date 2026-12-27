#!/usr/bin/env bash
# Starts the app in an emulator and takes pictures of the screens, light and dark. The emulator has no infrared or NFC:
# the debug build pretends to (Demo.kt), so the pictures show how it looks and not that it works.
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME" screens
trap 'code=$?; [ $code = 0 ] || tail -40 emulator.log || true; exit $code' EXIT
sudo chmod 666 /dev/kvm
IMG="system-images;android-35;google_apis;x86_64"; ID=io.github.goose812.remote
yes | sdkmanager --install emulator "$IMG" > /dev/null || true
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 > /dev/null
emulator -avd t -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect > emulator.log 2>&1 &
timeout 400 adb wait-for-device shell 'while [ -z "$(getprop sys.boot_completed)" ]; do sleep 2; done'
sleep 15; adb logcat -c

shot() { adb exec-out screencap -p > "screens/$1.png"; }
# The published build first, as it is on a new phone
adb install -r remote.apk > /dev/null; adb shell am start -W -n $ID/app.remote.MainActivity > /dev/null; sleep 10; shot release; adb shell pidof $ID
adb uninstall $ID > /dev/null; adb install -r app/build/outputs/apk/debug/app-debug.apk > /dev/null
show() { adb shell am force-stop $ID; adb shell am start -W -n $ID/app.remote.MainActivity --es show "$1" ${3:-} > /dev/null; sleep 6; shot "$2-$1"; }
tap() { adb shell uiautomator dump /sdcard/u.xml > /dev/null; adb pull /sdcard/u.xml u.xml > /dev/null
  python3 - "$1" <<'P' | xargs -r adb shell input tap
import re,sys
for n in re.findall(r'<node [^>]*>', open('u.xml', encoding='utf8').read()):
    if f'text="{sys.argv[1]}"' in n or f'content-desc="{sys.argv[1]}"' in n:
        a, b, c, d = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups()); print((a + c) // 2, (b + d) // 2); break
P
}
show empty light
for s in home brands use ir tag write about; do show $s light; done
# The drawings, with values that the emulator pretends to feel
feel() { adb emu sensor set "$1" "$2" > /dev/null; }
down() { adb shell input swipe 500 1900 500 500 300; sleep 1; }
drawings() {
  show phone $1 "${2:-}"; down; shot $1-phone2; down; shot $1-phone3
  feel acceleration 1:1.5:9.6; show accel $1 "${2:-}"; feel acceleration 1.2:9.7:0.5; sleep 3; shot $1-accel-up
  feel acceleration 0:0:9.81; feel magnetic-field -22:0:-43; show compass $1 "${2:-}" # north to the left: it should say 90 degrees, east
  feel gyroscope 0:0:0; show gyro $1 "${2:-}"; feel gyroscope 0.3:0.9:0.5; sleep 1; feel gyroscope 0:0:0; sleep 1; shot $1-gyro
  feel light 300; show light $1 "${2:-}"; feel proximity 0; show near $1 "${2:-}"; feel proximity 5
  feel pressure 1013.25; show air $1 "${2:-}"; for p in 1013.15 1013.05 1012.95 1012.90; do feel pressure $p; sleep 1; done; sleep 2; shot $1-air
}
drawings light
# Walk through finding a remote
show try light; tap "Send"; sleep 2; shot light-try-sent; tap "Yes, it reacted"; sleep 2; shot light-try-save; tap "Save"; sleep 2; shot light-try-saved
tap "Volume up"; sleep 1; shot light-use-sent; tap "Numbers"; sleep 1; shot light-use-digits; tap "More"; sleep 1; shot light-use-more; tap "Change this remote"; sleep 2; shot light-use-edit
# Lamps
show brands light; tap "Lamp"; sleep 2; shot light-lamps; down; shot light-lamps2
show alllamps light; tap "Send"; sleep 2; shot light-lamp-sent; for i in 1 2; do tap "No, send the next code"; sleep 1; done; tap "Yes, it went off"; sleep 2; shot light-lamp-save
for n in 24 44 40 21 13 10 8; do show lamp$n light; done; show lamp44 light; tap "Turquoise"; down; shot light-lamp44b; show lamp40 light; down; shot light-lamp40b; show remotes light
adb shell cmd uimode night yes; sleep 2; show lamp24 dark; show brands dark; tap "Lamp"; sleep 2; shot dark-lamps
show lamp44 sv "--ez sv true"; show brands sv "--ez sv true"; tap "Lampa"; sleep 2; shot sv-lamps
for s in use try tag brands write; do show $s dark; done; drawings dark; drawings sv "--ez sv true"
show use sv "--ez sv true"
adb logcat -d | grep -E "FATAL|AndroidRuntime" | head -40 || true
if adb logcat -d | grep -q "FATAL EXCEPTION"; then exit 1; fi
adb shell pidof $ID
