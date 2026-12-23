# Cape Street

![Cape Street heroes](public/og.png)

**The more you LARP, the less you LARP.**

Everyone in finance is wearing a costume. Cape Street hands you one, then makes you earn it. Turn a photo into a comic-book hero, learn money, stocks, options and quant, trade live prices with practice money, and bluff your way through scenes that show you exactly what you don't know yet.

**Live at [capestreet.vercel.app](https://capestreet.vercel.app).** Built from a blank repo on December 22, 2026.

## The idea

Most learning apps ask one thing: did you get it right? Cape Street asks a second: **how sure were you?**

In finance, being wrong costs less than being wrong and certain. So before you see an answer you tap *Guessing*, *Fairly sure* or *Certain*, and the app tracks the gap between how you feel and how you do. Then it works on closing that gap.

- **Mind.** A memory model works out which of the 60 skills you'd still get right today, draws what happens if you stop, and plans each review for just before you forget. Answers you were certain about and got wrong come back first. After 100 answers it compares your first 50 with your latest 50, and only says you've improved when luck can't explain it.
- **Teach Pip.** Explain an idea in your own words to a mouse who believes whatever you tell him. A model trained for this app decides if your explanation holds up, and which idea you mixed it up with. Then Pip sits an exam using what you taught him.
- **The Call.** Put a number on a real market move, then real prices settle it. You're scored against a coin that always says 50%, so being loud doesn't help and being honest does.
- **Find my level.** Up to 20 questions place you in a track. Lucky guesses don't count, because the check asks how sure you were.

## What's in it

- **Hero studio.** Drop in a photo and a face model running in your browser builds a matching hero. The photo is never uploaded. Then change the hair, eyes, glasses, suit, cape, emblem and more.
- **Your page, your way.** Ten widgets to add, drag and drop on the home page. The question widget can float over your other windows in Chrome and Edge, and two widgets pin to the Windows 11 widgets board when you install from Edge.
- **App icons.** Ten to choose from. Some have to be earned.
- **Learn.** Six tracks (money, stocks, options, quant, economy, risk) with over a thousand levels. Every lesson ends with a game you play with your hands. Questions are generated from templates and the answers are worked out in code, not by a language model. The Tower is a story mode with seven bosses.
- **Play.** Twenty mini games, each built around one idea: fill an order book, shape a candle, balance an options position on a tightrope, run a central bank, spot the scam text. A new challenge every day.
- **Case files.** Six real collapses, from Barings and Enron to Satyam and Silicon Valley Bank. Read the evidence, stake your reputation on a decision, then find out what happened.
- **Trade.** Paper trading in 16 currencies, with 152 Indian companies, US and world shares, funds, crypto, currencies, gold and oil, and a search that covers every exchange the price source knows.
  - A live heat map, movers and indexes for each market.
  - Market, limit and stop orders, targets and stops that cancel each other, same-day trades, regular monthly buys and price alerts.
  - Real charges: Indian transaction tax, stamp duty, GST and depository fees, so practice costs what the real thing costs.
  - A portfolio with your return against the Nifty or S&P 500, a split by sector and country, dividends and share splits, a check-up that points to the lesson you need, and a spreadsheet export.
- **Lab.** An options strategy builder with Greeks, Monte Carlo runs, backtests on real price history, a Kelly bet sizer, a market-making game and a portfolio optimiser.
- **LARP Room.** Pitch a stock to a bear, survive a quant interview or defend a trade to the risk desk. A coach on your device quotes your weak line back to you, moves the bluff meter and sends you to the level that fixes it.
- **Squad.** Add a friend with a code. Your heroes chat, share trades and fight quiz duels, browser to browser.
- **Blue Chip.** The premium tier, with a 7-day trial that needs no card, and Stripe Checkout once a key is set.

## Where the AI is

There is no API key and no AI server. Every model is open source and runs inside your browser. Each one downloads once, then works offline.

| Job | What runs on your device |
| --- | --- |
| Photo to hero | MediaPipe face landmarks and segmentation read the photo. It is never uploaded. |
| Judging your explanations | **Cape Judge** (14 MB), trained for this app. More below. |
| Understanding what you said | MiniLM (`all-MiniLM-L6-v2`, 23 MB) turns text into meaning. It helps the LARP coach compare your answer with good and weak ones, and finds lessons for any topic you type. |
| Talking back | Qwen3 1.7B (984 MB, optional) runs on your graphics chip through WebLLM. It speaks for the LARP characters and explains your wrong answers as Pip, and code checks its sums before you see them. Needs WebGPU. |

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

What to keep in mind: the training and test answers were written with the help of a language model, not collected from students. Real people will phrase things in ways it hasn't met, and we haven't measured that yet. The data, training and scoring scripts are in [`training/`](training).

**The language model never keeps score.** A small model can sound sure and be wrong, so a rule-based coach sets the bluff score and picks the quotes, and lesson answers are worked out in code. The model only gets to do the talking. Without it, everything still works with written lines.

## Run it

```bash
npm install
npm run dev            # app and API on http://localhost:5173
npm test
```

No keys needed. The only server code fetches market prices, and Stripe Checkout switches on if you add a test key as `STRIPE_SECRET_KEY`.

## Deploy

Import the repo into [Vercel](https://vercel.com/new). That's all.

## Honest limits

- Progress, heroes and chats are saved in the browser. There are no accounts. You can save a backup file in Settings and restore it on another device. Friends and chats aren't in it.
- Home screen widgets on iPhone and Android need a native app, so there aren't any. The Windows ones need Edge.
- Squad connects browsers directly, so friends you accept can see your network address. Messages wait until both of you are online.
- Stock prices come from an unofficial Yahoo Finance endpoint, refresh every 15 seconds and can be a few minutes late. Crypto is live.
- Waiting orders, regular buys and alerts only run while Cape Street is open.
- Trading charges use the rates published in 2026. Real brokers differ, and the tax figure is an estimate.
- The weekly board is made of game characters, not other people.
- The Call is practice in judging odds. One-day moves are close to a coin flip, and the app says so.
- It teaches ideas with practice money. It isn't financial advice.

## Stack

React, TypeScript, Vite, Google's Material 3 Expressive (`@material/web`), Material UI, Motion, Zustand, WebGL, WebLLM, Transformers.js, ONNX Runtime, ts-fsrs, MediaPipe, Lightweight Charts, Trystero and Vercel Functions. All characters, icons, sounds and music are made in code. Built with Claude Code running Claude Opus 5.6 with parallel agents.
