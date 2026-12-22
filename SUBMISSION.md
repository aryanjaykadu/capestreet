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
- **Learn:** six tracks and over a thousand levels, from budgeting to Greeks and the Kelly bet, plus a story mode with seven bosses.
- **Trade:** practice money you choose, against live crypto prices and recent stock prices.
- **Lab:** options payoffs with Greeks, Monte Carlo runs, backtests on real history, a bet sizer, a market-making game and a portfolio optimizer.
- **LARP Room:** play a finance pro. A coach quotes your weak line back to you, moves a bluff meter, and sends you to the exact level that fixes it.
- **Squad:** add friends by code, chat as your heroes and fight quiz duels, browser to browser.

### AI with no API key
Every model is open source and runs inside your browser. It downloads once, then works offline.
- **MediaPipe** face landmarks and segmentation turn a photo into a hero.
- **MiniLM** (23 MB) understands the meaning of what you type, for the LARP coach and lesson search.
- **Qwen3 1.7B** (984 MB, optional) runs on your graphics chip through WebLLM. It voices the LARP characters and explains your mistakes.

A small model can sound sure and be wrong, which is exactly what this app is about. So the language model never keeps score. Code sets the bluff score, picks the quotes and works out every lesson answer. The model only gets to do the talking, and code checks the sums in Pip's explanations before you see them.

### How we built it
Claude Code, running Claude Opus 5.6, planned the app and split it across parallel agents: avatars, lessons, trading, the quant lab, friends, the LARP coach, the on-device AI and this video. The app is React, TypeScript, Vite, Material UI, Motion and a WebGL backdrop. Friends connect directly with WebRTC. The only server code fetches market prices. The video's voice is Kokoro, an open-source speech model run locally.

### Challenges
Getting a face to look like a face in flat vector art. Keeping the LARP coach fair, so a good answer scores well and confident nonsense doesn't. Generating thousands of questions and proving the math right with tests. Fitting a useful language model into a browser tab.

### What we learned
Asking someone to bluff shows what they don't know faster than any quiz. And a small model is far more useful once you stop trusting it with the score.

### What's next
Accounts, tournaments between squads and more markets.

## Built with
claude, claude-code, react, typescript, vite, material-ui, motion, zustand, webgl, webgpu, webllm, qwen3, transformers.js, mediapipe, webrtc, trystero, lightweight-charts, coinbase, vercel, playwright, ffmpeg, kokoro-tts

## Links
- Live app: https://capestreet.vercel.app
- Public repo: https://github.com/aryanjaykadu/capestreet (created December 22, 2026, 2:34 PM IST, first named pipsqueak-capital)
