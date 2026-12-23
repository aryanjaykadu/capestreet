#!/bin/sh
# Builds the web app, puts it inside the iPhone app and makes the Xcode project. Needs a Mac with Xcode 27, Node 22+ and Homebrew.
set -e
cd "$(dirname "$0")/.."
npm ci
npm run ios
command -v xcodegen >/dev/null || brew install xcodegen
cd ios && xcodegen generate
echo "Ready. Open ios/CapeStreet.xcodeproj, pick your team under Signing, and press Run."
