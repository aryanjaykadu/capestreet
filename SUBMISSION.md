# Devpost submission (paste-ready)

## Name
Cape Street

## Elevator pitch
The more you LARP, the less you LARP. Turn your photo into a finance superhero, learn it, trade live prices with practice money, then bluff until you stop needing to.

## About
### Inspiration
Everyone in finance is wearing a costume. People nod at "yield curve" and hope nobody asks. We wanted an app that hands you the costume on purpose, then makes you earn it.

### What it does
- **Hero studio:** drop in a photo and an on-device face model builds a matching comic hero. The photo never leaves your browser.
- **Learn:** six tracks and over a thousand levels, from budgeting to Greeks and the Kelly bet, plus a hand-written story mode with seven bosses.
- **Trade:** practice money you choose, against live crypto prices and recent stock prices.
- **Lab:** options payoffs with Greeks, Monte Carlo runs, backtests on real history, a bet sizer, a market-making game and a portfolio optimiser.
- **LARP Room:** play a finance pro. A coach quotes your weak line back to you, moves a bluff meter, and sends you to the exact level that fixes it.
- **Squad:** add friends by code, chat as your heroes and fight quiz duels, browser to browser.

### How we built it
Claude Code, running Claude Opus 5.6, planned the app and split it across parallel agents, one each for avatars, lessons, trading, the quant lab, friends, the LARP coach and this video. The app is React, TypeScript, Vite, Material UI, Motion and a WebGL backdrop. MediaPipe reads faces on the device. Trystero connects friends directly. Vercel Functions fetch market data and call Claude.

AI quizzes are often wrong, so ours don't trust themselves. Track answers are worked out in code. In the lesson forge, one Claude call writes the lesson and a second sits it without the answers. Any question they disagree on is thrown away.

### Challenges
Getting a face to look like a face in flat vector art. Keeping the LARP coach fair, so a good answer scores well and confident nonsense doesn't. Generating thousands of questions with maths that is always right.

### What we learned
Asking someone to bluff shows what they don't know faster than any quiz.

### What's next
Accounts, tournaments between squads and more markets.

## Built with
claude, claude-code, anthropic-api, react, typescript, vite, material-ui, motion, zustand, webgl, mediapipe, trystero, webrtc, lightweight-charts, coinbase, vercel, stripe, playwright, ffmpeg, kokoro-tts
