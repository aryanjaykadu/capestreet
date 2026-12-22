# Cape Street

**The more you LARP, the less you LARP.**

Everyone in finance is wearing a costume. Cape Street hands you one, then makes you earn it. Turn a photo into a comic-book hero, learn money, stocks, options and quant, trade live prices with practice money, and bluff your way through scenes that show you exactly what you don't know yet.

Built from a blank repo during LARPATHON on December 22, 2026.

## What's in it

- **Hero studio.** Drop in a photo and a face model running in your browser builds a matching hero. The photo is never uploaded. Then change the hair, eyes, glasses, suit, cape, emblem and more.
- **Learn.** Six tracks (money, stocks, options, quant, economy, risk) with over a thousand levels. Questions are generated from hand-written templates and the answers are worked out in code, not by a language model. The Tower is a hand-written story mode with seven bosses.
- **Trade.** Practice money against live crypto prices from Coinbase and recent stock prices from Yahoo Finance. You choose the starting cash. Free accounts get 10 orders a day.
- **Lab.** An options strategy builder with Greeks, Monte Carlo runs, backtests on real price history, a Kelly bet sizer, a market-making game and a portfolio optimiser.
- **LARP Room.** Pitch a stock to a bear, survive a quant interview or defend a trade to the risk desk. A coach quotes your weak line back to you, moves the bluff meter and sends you to the level that fixes it.
- **Squad.** Add a friend with a code. Your heroes chat, share trades and fight quiz duels, browser to browser.
- **Blue Chip.** The premium tier, with a 7-day trial that needs no card, and Stripe Checkout once a key is set.

## Where the AI is

| Feature | What runs |
| --- | --- |
| Photo to hero | MediaPipe face landmarks and segmentation, on your device. |
| LARP coach | A rule-based coach on your device. With a Claude key, `claude-opus-5-6` plays the scene instead, and quotes are checked against what you typed. |
| Lesson forge | Claude writes a lesson. A second call gets the questions **without the answers** and solves them. Only questions where both agree reach you. |
| Ask Pip | Claude explains the misunderstanding behind your exact wrong answer. |

The app says which coach is running, and it never calls the rule-based one AI.

## Run it

```bash
npm install
cp .env.example .env   # optional: add ANTHROPIC_API_KEY
npm run dev            # app and API on http://localhost:5173
npm test
```

Everything except the lesson forge, Ask Pip and custom scenes works without a key.

## Deploy

Import the repo into [Vercel](https://vercel.com/new). Add `ANTHROPIC_API_KEY` to switch on Claude and a Stripe test key as `STRIPE_SECRET_KEY` to switch on checkout. Redeploy after changing either.

## Honest limits

- Progress, heroes and chats are saved in the browser. There are no accounts, so clearing site data clears your progress.
- Squad connects browsers directly, so friends you accept can see your network address. Messages wait until both of you are online.
- Stock prices come from an unofficial Yahoo Finance endpoint and can be delayed. Crypto is live.
- The weekly board is made of game characters, not other people.
- It teaches ideas with practice money. It isn't financial advice.

## Stack

React, TypeScript, Vite, Material UI, Motion, Zustand, WebGL, MediaPipe, Lightweight Charts, Trystero, the Anthropic SDK and Vercel Functions. All characters, icons, sounds and music are made in code. Built with Claude Code running Claude Opus 5.6 with parallel agents.
