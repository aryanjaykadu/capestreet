# Pipsqueak Capital

**The more you LARP, the less you LARP.**

Pip is a mouse in cardboard bull horns who faked their way into a hedge fund. Now Pip has to learn finance before anyone notices, and so do you. It's a game that takes you from "what is inflation" to expected value, Sharpe ratios and the Kelly bet.

Built from a blank repo during LARPATHON, December 22, 2026.

## What's in it

- **The climb.** 7 floors, 21 lessons, 105 questions and 7 boss fights on a path shaped like a price line. Seven ways to answer: drag a live curve, swipe myths, tap candles, build formulas, match pairs, type numbers, pick options.
- **LARP Room.** Pitch a stock to a bear, sit a quant interview with a frog, or write your own scene. AI plays the other side, quotes your weak lines back to you and moves a bluff meter. Then it names your biggest gap.
- **Lesson forge.** Turn that gap, or any finance topic, into a playable lesson.
- **Trading floor.** $10,000 of practice money in a simulated market with invented companies. Grizz the bear can review your real trades.
- **Ask Pip.** Get a mistake wrong and Pip explains the misunderstanding behind your exact answer.
- **The game around it.** Hearts, cheddar, streaks, stop-losses, quests, chests, levels, badges, a dressing room with sliders for ear size, five colour themes and dark mode.
- **Blue Chip.** The premium tier, with a 7-day trial that needs no card and Stripe Checkout for a paid month.

## How the AI works

Every call runs server-side on Claude (`claude-opus-5-6`).

| Feature | What happens |
| --- | --- |
| Lesson forge | Call 1 writes a lesson as structured output. Call 2 gets the questions **without the answers** and solves them. Only questions where both agree reach the player. Fewer than four survivors and the lesson is thrown away. |
| LARP Room | Each reply returns a line, a mood, a bluff score and a note. The meter is a running average worked out in code. Quotes are checked against what you typed, so the AI can't put words in your mouth. |
| Ask Pip | Gets your exact answer, the right answer and your recent mistakes, then streams a short explanation. |
| Trade review | Reads your actual positions and trades and names one habit to fix. |

The core lessons are hand-written and don't call an AI. Tests check their maths.

## Run it

```bash
npm install
cp .env.example .env   # then add ANTHROPIC_API_KEY
npm run dev            # app and API on http://localhost:5173
npm test
```

Without keys, the lessons, trading floor, shop and trial all work. AI and payment buttons switch themselves off.

## Deploy

Import the repo into [Vercel](https://vercel.com/new) and add `ANTHROPIC_API_KEY`. Add a Stripe test key as `STRIPE_SECRET_KEY` to switch on checkout. Redeploy after changing either key.

## Honest limits

- Progress and membership are saved in the browser. There are no accounts yet, so clearing site data clears your progress, and a determined player could edit their own save.
- The weekly board is made of game characters, not other people.
- The per-visitor AI limit lives in server memory. Set a spend limit in the Claude Console too.
- It teaches ideas. It isn't financial advice.

## Stack

React, TypeScript, Vite, Material UI, Motion, Zustand, the Anthropic SDK and Vercel Functions. All characters, icons and sounds are made in code. Built with Claude Code.
