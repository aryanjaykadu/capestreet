# Cape Street for iPhone

A SwiftUI app. The tab bar, top bar, settings, sliders, haptics and widget are native and use Apple's Liquid Glass (iOS 26 and later, built with the iOS 27 SDK). The game itself is the same code as the website, packed inside the app, so it opens instantly and works offline.

**On a Mac** with Xcode 26 or newer: run `ios/setup.sh`, open `ios/CapeStreet.xcodeproj`, choose your team under Signing, press Run.

**Without a Mac:** every push that touches the app builds it on GitHub's Macs (`.github/workflows/ios.yml`), opens it in the simulator and saves a picture.

| File | What it does |
| --- | --- |
| `Game.swift` | Talks to the page: which tab, how many hearts, which settings |
| `Files.swift` | Serves the game from inside the app. Only market prices, search and checkout go online |
| `Root.swift` | Tab bar, glass counters, the "carry on" strip, splash |
| `You.swift` | Native settings and `GlassSlider`, a slider with a real glass thumb |
| `Haptics.swift` | Plays the game's vibration patterns on the Taptic Engine |
| `Widget/` | Word of the day for the Home Screen and Lock Screen |

To put it on the App Store you need an Apple Developer account, which costs $99 a year.
