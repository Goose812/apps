#!/usr/bin/env bash
# Starts the finished app once in an emulator and takes a picture. bash try.sh [file] [app id]: Split when nothing is said.
set -euo pipefail
APK="${1:-dela.apk}"; ID="${2:-io.github.goose812.dela}"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
# avdmanager and the emulator look in different folders on GitHub's machines unless told.
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
trap 'code=$?; [ $code = 0 ] || tail -40 emulator.log || true; exit $code' EXIT
sudo chmod 666 /dev/kvm
IMG="system-images;android-35;google_apis;x86_64"
yes | sdkmanager --install emulator "$IMG" > /dev/null || true
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 > /dev/null
emulator -avd t -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect > emulator.log 2>&1 &
timeout 400 adb wait-for-device shell 'while [ -z "$(getprop sys.boot_completed)" ]; do sleep 2; done'
sleep 15; adb install "$APK"; adb logcat -c
adb shell am start -W -n "$ID/.MainActivity"
sleep 25; adb exec-out screencap -p > start.png
adb logcat -d | grep -iE "FATAL|AndroidRuntime|Capacitor/Console|Uncaught" | head -40 || true
adb shell pidof "$ID"
