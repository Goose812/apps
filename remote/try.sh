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
for s in phone home brands use ir accel tag write about; do show $s light; done
# Walk through finding a remote
show try light; tap "Send"; sleep 2; shot light-try-sent; tap "Yes, it reacted"; sleep 2; shot light-try-save; tap "Save"; sleep 2; shot light-try-saved
tap "Volume up"; sleep 1; shot light-use-sent; tap "Numbers"; sleep 1; shot light-use-digits; tap "More"; sleep 1; shot light-use-more; tap "Change this remote"; sleep 2; shot light-use-edit
adb shell cmd uimode night yes; sleep 2
for s in phone use try tag brands write; do show $s dark; done
show phone sv "--ez sv true"; show use sv "--ez sv true"
adb logcat -d | grep -E "FATAL|AndroidRuntime" | head -40 || true
if adb logcat -d | grep -q "FATAL EXCEPTION"; then exit 1; fi
adb shell pidof $ID
