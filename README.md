# 🎮 retrogames4.net — Neon Synthwave Retro Arcade Portal

> 🌐 **Language:** **English** | [繁體中文](./README.zh-TW.md)

A browser-based retro neon synthwave arcade games portal built with HTML5, CSS3, JavaScript, HTML5 `<canvas>`, and Tailwind CSS.

---

## ✨ Overview

`retrogames4.net` is an instant-play browser retro arcade platform blending 80s/90s CRT scanlines, neon glow aesthetics, and Web Audio synthesizer sound effects (Tone.js), complete with user registration & login, personal score history, and global leaderboards (Hall of Fame).

### 🕹️ Playable Games

1. **Embedded Arcade Room:**
   - **Retro Breakout:** Classic neon brick-breaker with paddle physics, fullscreen mode, and touch controls.
   - **Cyber Maze (Arcade Edition):** Switch directly inside the arcade cabinet to play a neon maze escape challenge.
2. **Games Vault (Standalone Games):**
   - **🛡️ Avengers: Doomsday** `games/avengers-doomsday/` — Golden Axe-inspired 16-bit Marvel multiverse beat 'em up featuring Captain America (Sam Wilson), Shang-Chi, The Thing, and Cyclops across 4 colliding realities (New York Incursion, X-Mansion Ruins, Latverian Citadel & Collection Vault, and Yggdrasil) to defeat 3-phase God Emperor Doom, complete with unique combos, Hold-Z signatures, rideable mounts, tiered Magic ultimates, and Nexus Campfire Bonus Rounds.
   - **🚀 Raiden** `games/raiden/` — Vertical-scrolling shoot-'em-up across 8 stages featuring weapon upgrades, screen-clearing bombs, and giant boss battles.
   - **🥊 Streets of Neon** `games/streets-of-neon/` — 2.5D retro arcade belt-scrolling beat 'em up supporting 3-hit combos, jump kicks, and whirlwind AoE specials.
   - **🎤 HUNTRIX: K-Pop Demon Hunters** `games/kpop-demon-hunters/` — 4-stage 16-bit pixel-art belt-scrolling beat 'em up (Seoul Rooftops, Hongdae Neon Night Market, Seoul Sky Express, Honmoon Throne) starring Rumi, Mira, and Zoey with interactive props, two-way stage hazards, duo bosses, and final boss Gwi-Ma.
   - **⚔️ LCM Hero Adventure** `games/lcm-hero/` — 2D educational math JRPG featuring 4 math zones, math-shield turn-based combat, a **Short Division tutorial fairy**, equipment shop, and an offline **Adaptive Edge AI** difficulty model.
   - **🌕 Moon Festival: Jade Rabbit** `games/moon-festival/` — Jade Rabbit space shooter defending the full moon across multiple star systems against Grapefruit Monsters.
   - **🧱 Block Stacker** `games/block-stacker/` — Classic neon polyomino puzzle game with Hold queue, combos, and accelerating speed challenges.
   - **👻 Cyber Maze (Standalone)** `games/cyber-maze/` — Navigate the neon grid labyrinth to reach the exit and post high scores.

---

## 📂 Project Structure

```text
.
├── index.html                      # Main portal: themed hero banner, embedded arcade room, Games Vault, leaderboards & auth modals
├── README.md                       # Project documentation (English)
├── README.zh-TW.md                 # Project documentation (Traditional Chinese)
├── AGENTS.md                       # AI coding agent guidelines and architecture reference
├── package.json                    # NPM scripts and Tailwind CSS devDependencies
├── tailwind.config.js              # Tailwind theme configuration (custom neon palette & fonts)
├── css/
│   ├── input.css                   # Tailwind directives entry point
│   ├── styles.css                  # Custom styles: CRT scanlines, neon glows, meteor shower animations & synth grid
│   └── tailwind.css                # Compiled Tailwind CSS output
├── js/
│   ├── main.js                     # Core portal logic: audio, genre filters, authentication, leaderboard API & embedded Cyber Maze
│   └── game.js                     # Embedded Retro Breakout canvas game & fullscreen controls
├── games/                          # Standalone playable games
│   ├── avengers-doomsday/          # 16-bit Marvel multiverse beat 'em up
│   ├── raiden/                     # Vertical-scrolling shoot-'em-up & sprite assets
│   ├── streets-of-neon/            # 2.5D retro arcade beat 'em up
│   ├── kpop-demon-hunters/         # 16-bit K-Pop Demon Hunters beat 'em up
│   ├── lcm-hero/                   # 2D educational math JRPG
│   ├── moon-festival/              # Mid-Autumn Festival space shooter
│   ├── block-stacker/              # Neon polyomino puzzle game
│   └── cyber-maze/                 # Standalone Cyber Maze game
└── docs/
    ├── BEAT_EM_UP_STAGE_DESIGN.md  # Design & engineering blueprint for 2.5D beat 'em up stages
    └── REGISTER_TROUBLESHOOTING.md # Backend cold start, CORS, and registration API troubleshooting guide
```

---

## 🚀 Getting Started

### Prerequisites

Make sure [Node.js](https://nodejs.org/) and `npm` are installed locally.

### 1. Install Dependencies

```bash
npm install
```

### 2. Build Tailwind CSS

```bash
npm run build:css
```
*(Compiles `./css/input.css` into `./css/tailwind.css`)*

### 3. Watch CSS Changes During Development

```bash
npm run watch:css
```

### 4. Run Locally

Open `index.html` directly in your browser, or start any static HTTP server for local preview:

```bash
python3 -m http.server 8080
# Then visit http://localhost:8080 in your browser
```

---

## 🛠️ Tech Stack

- **Frontend Core:** HTML5, CSS3, JavaScript (ES6+), HTML5 `<canvas>`
- **Styling & Icons:** Tailwind CSS, FontAwesome 6.4.0, Google Fonts (`Press Start 2P`, `Rajdhani`)
- **Audio Synthesis:** Tone.js (`14.8.49`) & native Web Audio API synth sound effects
- **Backend Integration:** Connects to the `retrogames-service` REST API (with automatic offline `localStorage` fallback caching)

---

## 🔗 Repository

GitHub: [https://github.com/chunyilu/retrogames4.net](https://github.com/chunyilu/retrogames4.net)

---

## 📄 License

This project is open-sourced under the **GNU General Public License v3.0 (GPLv3)**.
