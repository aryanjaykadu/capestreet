#!/usr/bin/env bash
# Installs the test build on a running emulator or phone, opens the app and the widget gallery, and saves pictures to ./shots.
set -u; mkdir -p shots; APK=android/app/build/outputs/apk/debug/app-debug.apk
adb install -r "$APK" || exit 1
# A slow emulator complains about its own home screen. Those boxes would cover the pictures.
adb shell settings put global hide_error_dialogs 1
adb logcat -c
# First with no internet at all, then it comes back and the app has to open by itself.
adb shell cmd connectivity airplane-mode enable; sleep 3; adb shell am start -W -n app.capestreet/.MainActivity; sleep 8; adb exec-out screencap -p > shots/offline.png
adb shell cmd connectivity airplane-mode disable; sleep 24; adb exec-out screencap -p > shots/app.png
adb logcat -d -s Cape:V AndroidRuntime:E | tail -40 | tee shots/log.txt
adb shell am start -W -n app.capestreet/.Gallery; sleep 9; adb exec-out screencap -p > shots/widgets-1.png
adb shell input swipe 500 1900 500 300 400; sleep 1; adb exec-out screencap -p > shots/widgets-2.png
adb shell "cmd uimode night yes"; adb shell am force-stop app.capestreet; adb shell am start -W -n app.capestreet/.Gallery --ez answered true; sleep 9; adb exec-out screencap -p > shots/widgets-dark-1.png; adb shell input swipe 500 1900 500 300 400; sleep 1; adb exec-out screencap -p > shots/widgets-dark-2.png
adb logcat -d -s Cape:V AndroidRuntime:E | tee -a shots/log.txt
if grep -q "FATAL EXCEPTION" shots/log.txt; then echo "The app crashed"; exit 1; fi
grep -q "gallery ready" shots/log.txt || { echo "The widgets never appeared"; exit 1; }
