# Shahrbazi (شهربازی)

![Shahrbazi Banner](public/banner.jpg)

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-010101?logo=socket.io&logoColor=white)
![Telegram Mini App](https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?logo=telegram&logoColor=white)
![Languages](https://img.shields.io/badge/i18n-FA%20%7C%20DE%20%7C%20EN-blueviolet)

**Shahrbazi** (*Persian for "Amusement Park"*) is a real-time multiplayer game hub built as a **Telegram Mini App** (and playable directly in any browser). Create rooms, invite friends via deep links, play with AI bots, and climb the monthly leaderboard across **14 classic board, card, logic, and party games**.

---

## Key Features

- **Real-Time Multiplayer (`Socket.IO`)** — Instant room creation, live lobbies, invite links (`t.me/<bot>?startapp=CODE`), and real-time state synchronization
- **Telegram Mini App & Bot Integration (`grammY`)** — Automatic webhook & menu button setup with Telegram `initData` authentication
- **Built-in AI Bots** — Fill empty seats or practice solo in supported games
- **Player Profiles & Leaderboards** — Persistent player statistics, per-game win tracking, and monthly rankings
- **Trilingual UI (`fa` / `de` / `en`)** — Full Persian (RTL with bundled `Vazirmatn` font), German, and English localization
- **Modular Plugin Game Engine** — Unified server-side game interface (`create`, `action`, `view`, `botMove`, `timer`) making new games easy to add
- **Guest Mode for Local Dev** — Run and test locally in any browser without needing a Telegram bot token

---

## Included Games (11 Modules / 14 Games)

| Category | Game | Description |
|---|---|---|
| **Board** | **Chess** | Full rule validation powered by `chess.js` + bot opponent |
| **Board** | **Backgammon** *(Takhte Nard)* | Classic two-player backgammon with dice & bearing off |
| **Board** | **Ludo** *(Mensch ärgere dich nicht)* | Classic 2–4 player board race |
| **Cards** | **Hokm** | Traditional Persian trick-taking trump card game |
| **Cards** | **Shelem** | Bidding & trick-taking partnership card game |
| **Cards** | **Pasur** *(Chahar Barg)* | Classic Persian fishing card game |
| **Cards** | **Mau-Mau** | Fast-paced shedding card game |
| **Party** | **Codenames** | Team word-association strategy game |
| **Party** | **Mafia** | Hidden-role social deduction with day/night phases |
| **Party** | **Spy** | Bluffing & location-guessing party game |
| **Party** | **Draw & Guess** *(Montagsmaler)* | Real-time canvas drawing and live guessing |
| **Word** | **Esm Famil** *(Stadt-Land-Fluss)* | Timed categories word game |
| **Logic** | **Sudoku** | Interactive 9×9 number puzzle |
| **Logic** | **Codebreaker** | Mastermind-style secret code deduction |

---

## Tech Stack

- **Backend:** Node.js (ES Modules, `>= 18`), Express 4, Socket.IO 4, grammY (Telegram Bot API), `chess.js`
- **Frontend:** Vanilla JavaScript, HTML5, CSS3, custom artwork & animated video banners
- **Persistence:** JSON-backed player stats & monthly leaderboard storage (`data/stats.json`)

---

## Quick Start (Local Browser Mode)

You can run Shahrbazi locally **without a Telegram account or bot token** using guest mode:

```bash
git clone https://github.com/Rin0m/Sharebazi.git
cd Sharebazi
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
> **Tip:** To test multiplayer locally, open a second private/incognito browser window and join the room using the room code.

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `BOT_TOKEN` | For Telegram | — | Bot token from `@BotFather` |
| `PUBLIC_URL` | For Telegram | — | Public HTTPS URL of your deployment (no trailing `/`, e.g. `https://shahrbazi.onrender.com`) |
| `BOT_USERNAME` | Optional | `Opwl_bot` | Telegram bot username used for deep invite links |
| `ALLOW_GUEST` | Optional | — | Set to `1` to allow browser login without Telegram `initData` |
| `PORT` | Optional | `3000` | HTTP server port |

---

## Deployment (Render + Telegram Mini App)

1. Push the repository to GitHub.
2. In **Render**, create a **New Web Service** connected to this repository:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Configure the environment variables `BOT_TOKEN`, `PUBLIC_URL`, and `BOT_USERNAME`.
4. Open `@BotFather` → select your bot → **Mini Apps** → configure the Main App with your `PUBLIC_URL` so invite links (`t.me/<BOT_USERNAME>?startapp=<CODE>`) open directly inside Telegram.

On startup, `server.js` automatically registers the Telegram webhook and menu button.

---

## Project Architecture

```text
Sharebazi/
├── server.js               # Express, Socket.IO, grammY bot, auth, rooms, timers & leaderboards
├── games/
│   ├── index.js            # Central game registry
│   ├── chess.js            # Server-side game logic & state validation per game
│   ├── backgammon.js
│   ├── codenames.js
│   ├── draw.js
│   ├── esmfamil.js
│   ├── ludo.js
│   ├── mafia.js
│   ├── spy.js
│   ├── sudoku.js
│   ├── codebreaker.js
│   ├── cards.js            # Card games dispatcher
│   └── cards/              # common.js, hokm.js, shelem.js, pasur.js, maumau.js
└── public/
    ├── index.html          # Single-page Mini App shell
    ├── app.js              # Lobby, room management, themes & socket client
    ├── style.css           # Responsive UI & RTL styling
    ├── i18n.js             # Persian, German & English translations
    ├── games/              # Client-side renderers for each game
    ├── art/                # Game cover artwork
    ├── banners/            # Animated MP4 game banners
    └── fonts/              # Bundled Vazirmatn font
```

---

## Adding a New Game

Every server-side game in `games/` follows a clean, self-contained contract:

```js
export const myGame = {
  min: 2,
  max: 4,
  bots: true,                    // optional: allow AI opponents
  create(playerIds, options) {}, // return initial game state
  action(state, playerId, data) {}, // validate & apply move (throw Error if invalid)
  view(state, playerId) {},      // return player-safe projection (hides secret cards/roles)
  turnOf(state) {},              // optional: active player ID (for bots)
  botMove(state, botId) {},      // optional: automated bot move
  timer(state) {},               // optional: phase timer config
  onTimer(state) {},             // optional: timer expiration handler
  onLeave(state, playerId) {},   // optional: handle player disconnect
};
```

1. Create `games/<your-game>.js` and register it in `games/index.js`.
2. Add the matching renderer in `public/games/<your-game>.js` and hook it into `public/app.js`.
3. Add translations in `public/i18n.js`.
