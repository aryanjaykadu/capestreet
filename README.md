# Cape Street

![Cape Street heroes](public/og.png)

**The more you LARP, the less you LARP.**

Everyone in finance is wearing a costume. Cape Street hands you one, then makes you earn it. Turn a photo into a comic-book hero, learn money, stocks, options and quant, trade live prices with practice money, and bluff your way through scenes that show you exactly what you don't know yet.

**Live at [capestreet.vercel.app](https://capestreet.vercel.app).** Built from a blank repo during LARPATHON on December 22, 2026.

## What's in it

- **Hero studio.** Drop in a photo and a face model running in your browser builds a matching hero. The photo is never uploaded. Then change the hair, eyes, glasses, suit, cape, emblem and more.
- **Learn.** Six tracks (money, stocks, options, quant, economy, risk) with over a thousand levels. Questions are generated from templates and the answers are worked out in code, not by a language model. The Tower is a story mode with seven bosses.
- **Trade.** Practice money against live crypto prices from Coinbase and recent stock prices from Yahoo Finance. You choose the starting cash. Free accounts get 10 orders a day.
- **Lab.** An options strategy builder with Greeks, Monte Carlo runs, backtests on real price history, a Kelly bet sizer, a market-making game and a portfolio optimiser.
- **LARP Room.** Pitch a stock to a bear, survive a quant interview or defend a trade to the risk desk. A coach on your device quotes your weak line back to you, moves the bluff meter and sends you to the level that fixes it.
- **Squad.** Add a friend with a code. Your heroes chat, share trades and fight quiz duels, browser to browser.
- **Blue Chip.** The premium tier, with a 7-day trial that needs no card, and Stripe Checkout once a key is set.

## Where the AI is

There is no API key and no AI server. Every model is open source and runs inside your browser. Each one downloads once, then works offline.

| Job | What runs on your device |
| --- | --- |
| Photo to hero | MediaPipe face landmarks and segmentation read the photo. It is never uploaded. |
| Understanding what you said | MiniLM (`all-MiniLM-L6-v2`, 23 MB) turns text into meaning. It helps the LARP coach compare your answer with good and weak ones, and finds lessons for any topic you type. |
| Talking back | Qwen3 1.7B (984 MB, optional) runs on your graphics chip through WebLLM. It speaks for the LARP characters and explains your wrong answers as Pip, and code checks its sums before you see them. Needs WebGPU. |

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

- Progress, heroes and chats are saved in the browser. There are no accounts, so clearing site data clears your progress.
- Squad connects browsers directly, so friends you accept can see your network address. Messages wait until both of you are online.
- Stock prices come from an unofficial Yahoo Finance endpoint and can be delayed. Crypto is live.
- The weekly board is made of game characters, not other people.
- It teaches ideas with practice money. It isn't financial advice.

## Stack

React, TypeScript, Vite, Material UI, Motion, Zustand, WebGL, WebLLM, Transformers.js, MediaPipe, Lightweight Charts, Trystero and Vercel Functions. All characters, icons, sounds and music are made in code. Built with Claude Code running Claude Opus 5.6 with parallel agents.
