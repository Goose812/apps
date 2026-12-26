#!/usr/bin/env bash
# Installs the debug build on the connected phone or emulator and runs the engine tests there.
# Usage: ./test-device.sh [method name]
cd "$(dirname "$0")"; ADB="${ANDROID_HOME:-$HOME/Android/sdk}/platform-tools/adb"
"$ADB" install -r -t app/build/outputs/apk/debug/app-debug.apk && "$ADB" install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
"$ADB" shell appops set io.github.goose812.media MANAGE_EXTERNAL_STORAGE allow
"$ADB" shell am instrument -w ${1:+-e class app.media.DeviceTest#$1} io.github.goose812.media.test/androidx.test.runner.AndroidJUnitRunner
