# Cape Street

![Cape Street](public/og.png)

**Role-play it until you're not pretending.**

Everyone in finance is wearing a costume. Cape Street hands you one, then makes you earn it. Turn a photo into a comic-book hero, learn money, stocks, options and quant, trade live prices with practice money, and bluff your way through scenes that show you exactly what you don't know yet.

**Live at [capestreet.vercel.app](https://capestreet.vercel.app).** Built from a blank repo on December 22, 2026.

## The idea

Most learning apps ask one thing: did you get it right? Cape Street asks a second: **how sure were you?**

In finance, being wrong costs less than being wrong and certain. So before you see an answer you tap *Guessing*, *Fairly sure* or *Certain*, and the app tracks the gap between how you feel and how you do. Then it works on closing that gap.

- **Mind.** A memory model works out which of the 96 skills you'd still get right today, draws what happens if you stop, and plans each review for just before you forget. Answers you were certain about and got wrong come back first. After 100 answers it compares your first 50 with your latest 50, and only says you've improved when luck can't explain it.
- **Teach Pip.** Explain an idea in your own words to a mouse who believes whatever you tell him. A model trained for this app decides if your explanation holds up, and which idea you mixed it up with. Then Pip sits an exam using what you taught him.
- **The Call.** Put a number on a real market move, then real prices settle it. You're scored against a coin that always says 50%, so being loud doesn't help and being honest does.
- **Find my level.** Up to 20 questions place you in a track. Lucky guesses don't count, because the check asks how sure you were.

## What's in it

- **Hero studio.** Drop in a photo and a face model running in your browser builds a matching hero. The photo is never uploaded. Then change the hair, eyes, glasses, suit, cape, emblem and more.
- **Your page, your way.** Ten widgets to add, drag and drop on the home page. The question widget can float over your other windows in Chrome and Edge, and two widgets pin to the Windows 11 widgets board when you install from Edge.
- **Legends.** Play as Sherlock Holmes, Birbal, the Monkey King, Captain Nemo and other classic characters whose stories are out of copyright, all drawn from scratch. An "Old film" switch turns the whole app into a 1920s reel.
- **App icons.** A smiling stack of cash, plus ten others to choose from. Some have to be earned.
- **Profiles.** Everyone who shares a device gets their own progress, with an optional lock that uses the device's face, fingerprint or PIN. Cloud sign-in (email code, Google, Apple) switches on with a Supabase project.
- **Languages.** Menus and buttons in English, Hindi, Hinglish and Spanish. Where the browser has its own on-device translator, lessons can be translated too, with the English one tap away.
- **Sound and touch.** 41 effects modelled on real things: struck wood, glass, metal, plucked strings, drums and brass. They're recorded on the device in the first few seconds, so nothing downloads. Three styles to pick from, and every sound has a vibration that lands with it.
- **Built for fast screens.** The app learns how fast the screen runs and trades a little sharpness for speed if it falls behind. The iPhone app asks for 120 Hz, but Apple may still hold web content at 60.
- **Refill.** Out of hearts? Wait, practise, spend cheddar, or watch a 15-second ad.
- **Android.** A native app with six home screen widgets (live prices, practice portfolio, streak, word of the day, Ask Pip, and a question you can answer right on the widget), real vibration, price alerts while the app is closed, and the screen's top refresh rate, in [`android/`](android).
- **iPhone.** A SwiftUI app with Apple's Liquid Glass, Core Haptics and five widgets, in [`ios/`](ios).
- **A street that's alive.** The Learn page is a hand-painted 2D cartoon city. The sky follows the clock on your wall, and the weather follows how you play: hit your goal and there's a rainbow or fireworks, lose your streak and it rains, run out of hearts and a storm rolls in.
- **A way in worth watching.** A short film, your age, your hero, then a 30-second game that teaches inflation and compounding before you've read a word.
- **Ask Pip.** Tap and ask any money question out loud, in English or Hindi. Pip answers out loud, the words light up as he says them, and he keeps listening for your next question.
- **The Bell.** Every day the real market becomes a new 90-second lesson: how big today's move is against the past year, which share moved most, and what it would have done to you.
- **Learn.** You fly down a street where every building is a course and every window is a level. Sixteen courses, 120 skills and 2,400 levels: money, money in India, stocks, charts, options, company accounts, quant, economy, risk, crypto, startups and money psychology. Questions are generated from templates and the answers are worked out in code, not by a language model. Every lesson ends with a game you play with your hands. The Tower is a story mode with seven bosses.
- **Easy to start.** Every topic opens with a tiny picture story in plain words. New words are explained before a question uses them, and one sum is worked through before you try your own. Every question has a hint and most give you a second go, and the first three levels of a topic never cost a heart.
- **Scroll to learn.** Fourteen kinds of quick card in a feed you swipe, picked from what you are learning and forgetting. It stops you after a good session.
- **Live.** Trade opens with the day in plain words, prices as they move, and headlines from newspapers and regulators. Each one is labelled as fact or opinion, with what it usually means and a question to ask. Headlines only, always linked to the publisher.
- **Companies.** A list of over 300 names with one time setting, from five days to five years, that sets the change, the chart, the history and a plain-words analysis.
- **Type school.** 47 drills take you from typing one word to writing your own trading signal, with daily puzzles and rivals.
- **Crash Night.** One made-up market that moves only when players buy and sell. Play alone, with a class through a shared word, or with everyone on Sunday nights. Afterwards a replay shows what your own trades did, and your Shadow, a copy of your habits, is the one to beat.
- **Ideas that move.** Fourteen short films, drawn live from the sums behind them. Stop, rewind, or drag a number and the story changes.
- **Python for money.** Sixty small steps from a first line to a small backtest, in real Python, with a view that shows each line running.
- **Graph gym and Focus gym.** Twelve kinds of hands-on chart exercise, and six short attention games. It is practice for those tasks, not a brain booster, and the app says so.
- **Boards and gifts.** Rank yourself against friends by day, week, streak or all time, send gifts, and meet other learners if you are 18 or over.
- **Play.** Thirty-seven mini games with 20 levels each, live points, combos, boosts and a rival to beat on every level, each built around one idea: fly through the right answer, slice your spending, mine a block and catch the forger, stack a leverage tower, buy on the beat, find the lie in a balance sheet. A new challenge every day.
- **Case files.** Six real collapses, from Barings and Enron to Satyam and Silicon Valley Bank. Read the evidence, stake your reputation on a decision, then find out what happened.
- **Trade.** Paper trading in 16 currencies, with 152 Indian companies, US and world shares, funds, crypto, currencies, gold and oil, and a search that covers every exchange the price source knows.
  - Prices stream in as trades happen, with a regular check behind them.
  - A live heat map, movers and indexes for each market.
  - Market, limit and stop orders, targets and stops that cancel each other, same-day trades, regular monthly buys and price alerts.
  - Real charges: Indian transaction tax, stamp duty, GST and depository fees, so practice costs what the real thing costs.
  - A portfolio with your return against the Nifty or S&P 500, a split by sector and country, dividends and share splits, a check-up that points to the lesson you need, and a spreadsheet export.
- **Ranked.** Get matched with a stranger, answer the same seven questions, and climb from Bronze to Legend. Seasons last a month. Matches run over public relays, so neither player sees the other's address, and nobody can type a message. If no one's around in time, you play a bot for half the points.
- **Alpha lab.** Write a trading signal such as `rank(-delta(close, 5))` and test it on 60 made-up companies over four years. The last year stays hidden until you're done, so you find out if you fooled yourself. Twelve missions, 23 operators, and a run on real shares.
- **Python lab.** Real Python with NumPy-style arrays, running on your device and offline. 26 graded challenges, from a loan payment to pricing an option.
- **Code where it helps.** Lessons mix in one-line formulas you tap together from level 2, then Python and signals in the higher levels. Skipping a code task costs nothing.
- **Founder.** Run a startup for 24 months: price it, hire, raise money, and try not to run out of cash.
- **Career paths.** Quant engineer, stock trader or founder. Each step is ticked off by work you did, with notes on what the app can't teach you.
- **Lab.** An options strategy builder with Greeks, Monte Carlo runs, backtests on real price history, a Kelly bet sizer, a market-making game and a portfolio optimiser.
- **Role play.** Pitch a stock to a bear, survive a quant interview or defend a trade to the risk desk. A coach on your device quotes your weak line back to you, moves the bluff meter and sends you to the level that fixes it.
- **Squad.** Add a friend with a code. Your heroes chat, share trades and fight quiz duels, browser to browser.
- **Capes.** Learning is free. Red Cape, Gold Cape and Cosmic Cape take the limits off, with a 7-day Gold trial that needs no card. Stripe Checkout switches on once a key is set.
- **Sign in your way.** Guest first. Google, Apple, Microsoft, phone, email and more switch on when you set them up. See [`docs/logins.md`](docs/logins.md).
- **Ads, clearly marked.** Companies can book a few spaces. No tracking, and none for under-13s or members. See [`docs/advertising.md`](docs/advertising.md).
- **Locked down.** Strict browser rules, checked messages and limits on every server route. See [`docs/security.md`](docs/security.md).
- **Safe for children.** Under 13 there are no ads, no buying, no chat and no online account, and hearts never run out. A grown-up can set a daily time limit and decide whether Pip may listen.

## Where the AI is

There is no API key and no AI server. Every model is open source and runs inside your browser. Each one downloads once, then works offline.

| Job | What runs on your device |
| --- | --- |
| Photo to hero | MediaPipe face landmarks and segmentation read the photo. It is never uploaded. |
| Judging your explanations | **Cape Judge** (14 MB), trained for this app. More below. |
| Understanding what you said | MiniLM (`all-MiniLM-L6-v2`, 23 MB) turns text into meaning. It helps the Role play coach compare your answer with good and weak ones, and finds lessons for any topic you type. |
| Ask Pip | 71 money words written by hand in English and Hindi, plus every term in the lessons, so the common answers are right first time and work offline. Sums are worked out in code. Qwen3 adds longer answers for people 13 and over, if it's awake. Speech uses the browser's own voices and recognition, on the device where the browser supports that. |
| Talking back | Qwen3 1.7B (984 MB, optional) runs on your graphics chip through WebLLM. It speaks for the Role play characters and explains your wrong answers as Pip, and code checks its sums before you see them. Needs WebGPU. |

Reviews are planned by FSRS, the open-source memory model behind Anki, through `ts-fsrs`.

### Cape Judge

When you explain an idea to Pip, something has to decide if you got it. Checking how *similar* your words are to the right answer isn't enough: "a call lets you sell at a fixed price" is one word away from correct and completely wrong. So Cape Street has its own small model, trained to read the idea and your answer together and pick one of three: **it holds up**, **you mixed it up with a neighbour**, or **it doesn't say enough**.

It started from Microsoft's `xtremedistil-l6-h256` (MIT) and was fine-tuned on short answers to the app's own finance ideas. Scores on answers it never saw in training:

| | Right answers accepted | Wrong answers caught | Mix-ups caught |
| --- | --- | --- | --- |
| **Cape Judge**, new answers about known ideas (1,800) | 79% | 93% | 87% |
| **Cape Judge**, ideas it was never trained on (648) | 82% | 88% | 81% |
| Similarity only, new answers | 83% | 56% | 19% |
| Similarity only, new ideas | 69% | 61% | 28% |

It's strict on purpose, so it turns away about one good answer in five. When it does, you can tell Pip you were right.

On 56 fresh answers about the six newer courses, which it never trained on, it accepted 24 of 28 right ones and turned away 26 of 28 wrong ones.

What to keep in mind: the training and test answers were written with the help of a language model, not collected from students. Real people will phrase things in ways it hasn't met, and we haven't measured that yet. The data, training and scoring scripts are in [`training/`](training).

**The language model never keeps score.** A small model can sound sure and be wrong, so a rule-based coach sets the bluff score and picks the quotes, and lesson answers are worked out in code. The model only gets to do the talking. Without it, everything still works with written lines.

## Run it

```bash
npm install
npm run dev            # app and API on http://localhost:5173
npm test
```

The Android app opens in Android Studio from [`android/`](android), or build it with `gradlew assembleDebug` there. Run `npm run android` first to refresh the words and questions its widgets start with.

No keys needed. The only server code fetches market prices, and Stripe Checkout switches on if you add a test key as `STRIPE_SECRET_KEY`.

## Optional extras

Everything works without these. Each one switches on when you set it.

| Setting | What it adds |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Cloud accounts and sync. Run [`cloud/schema.sql`](cloud/schema.sql) once in the Supabase SQL editor. |
| `VITE_ADSENSE_CLIENT` | Google's rewarded ads for web games, in place of Cape Street's own. |
| `VITE_ADSENSE_SLOT` | A Google display ad in spaces no company has booked. |
| `STRIPE_SECRET_KEY` | Payments. |

## Deploy

Import the repo into [Vercel](https://vercel.com/new). That's all.

## Honest limits

- Progress, heroes and chats are saved in the browser. Profiles live on the device unless cloud sign-in is set up. You can save a backup file in Settings and restore it on another device. Friends and chats aren't in it.
- The iPhone app has to be built on a Mac or by GitHub's, and needs an Apple Developer account for the App Store. The Android app isn't on Google Play yet. The Windows widgets need Edge.
- Lessons are written in English. We tried small open translation models and dropped them, because they got finance words wrong.
- Squad connects browsers directly, so friends you accept can see your network address. Messages wait until both of you are online.
- Stock prices come from an unofficial Yahoo Finance source. Some exchanges run about 15 minutes behind, and only prices that are really arriving in real time are marked Live. Crypto is live.
- Phone widgets refresh about every 15 minutes, which is as often as Android and iOS allow. Tapping refresh on Android gets prices at once.
- iPhones can't vibrate from a website since iOS 26.5. The iPhone app can.
- Real Indian share prices in Trade and the Alpha lab are recent. SEBI has rules on using recent market prices for education and virtual trading, so get legal advice and a licensed feed before running this as a business.
- Ranked needs both players online, and the relays are run by volunteers. Results are checked by the two players' devices, not by a server.
- The newest screens (Ranked, the two code labs, Founder, Career paths and Legends) are in English only for now.
- The Alpha lab's companies are invented, with patterns planted in them. A signal that works there may not work on real shares.
- Waiting orders and regular buys only run while Cape Street is open. Price alerts also work while it's closed in the Android app.
- Trading charges use the rates published in 2026. Real brokers differ, and the tax figure is an estimate.
- The weekly board is made of game characters, not other people.
- The Call is practice in judging odds. One-day moves are close to a coin flip, and the app says so.
- It teaches ideas with practice money. It isn't financial advice.

## Stack

React, TypeScript, Vite, Google's Material 3 Expressive (`@material/web`), Material UI, Motion, Zustand, WebGL, WebLLM, Transformers.js, ONNX Runtime, ts-fsrs, MediaPipe, Lightweight Charts, Trystero, Nostr relays, MicroPython and Vercel Functions. All characters, icons, sounds and music are made in code. Built with Claude Code running Claude Opus 5.6 with parallel agents.

## Copyright

© 2026 aryanjaykadu. All rights reserved. This isn't open source: you can read the code, but you can't copy it, reuse it or build from it without written permission. See [`LICENSE`](LICENSE). Parts made by others keep their own licences, listed in [`public/licences.txt`](public/licences.txt).
