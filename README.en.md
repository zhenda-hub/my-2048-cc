[中文](README.md) · **English**

# Starmap & Dust — Game Library

A small browser game library. All three games ship with a **bot that plays them for you** — press nothing, just watch it clear the game.

Play online: <https://zhenda-hub.github.io/my-2048-cc/>

## Games

| Game | How it plays | Built-in bot |
|---|---|---|
| **2048** | 4×4 tile merging; arrow keys / swipe / on-screen pad | expectimax search, **26 ms per move**, **~1000 moves to 2048** measured, best run reached **16384** |
| **Neon Runner 3D** | Endless three-lane runner: jump / double jump / slide / collect coins | decides **every 12 ms**: picks the empty lane, jumps low blocks, slides under bars |
| **Long March 3D** | Three-lane Long March runner: jump / slide / one life, with four pickups — **red star (collect) / straw sandal (6s sprint) / bugle (magnetizes stars, 10s) / bamboo hat (one-shot shield, 6%)** — 25,000 li to the finish | none (manual play) |
| **Coaster 3D** | 16 real-world coasters on a world map (Formula Rossa / Kingda Ka / Steel Dragon 2000 …); tap a marker to ride — first/third person, speed-up, volume, HUD with live speed / height / G-force | none (manual) |
| **Snake** | Neon snake, arrow keys / swipe, in-game 📖 level/ability panel; **nine tiers, all passive abilities**: greedy / dash / scale shield / combo / molt / magnet / double food / immortal. At L9 you become a dragon: food rain, whole-body eating, pass-through — a ~60s devour finale | **Two bots**: 🤖 cycle (Hamiltonian on 22×22, never dies, fills all 484 cells in ~12 min), 🧠 human-like (beelines for food, chases its tail when cornered) |
| **2027 New Year Blessing** | Lunar New Year page: auto-launched fireworks, click to fire, countdown, rotating blessings, 6 color schemes | none (watch only) |

Hit **🤖** in a game's top bar to hand over to the bot; hit it again (🛑) to take back control. The 2048 bot does not stop at 2048 — it keeps going for 4096 / 8192 / 16384.

For the full player's guide and design notes on **Sea Breeze Bay 3D**, see [public/games/seabreeze/README.en.md](public/games/seabreeze/README.en.md) ([中文](public/games/seabreeze/README.md)).

## How the bots work

**2048** — 16-bit row lookup tables for moves + expectimax (probability pruning at `1e-4`, transposition table, iterative deepening inside a 30 ms budget) with the classic heuristic (empty cells 270 / merge chances 700 / monotonicity 47 / sum penalty 11). Details: [docs/2048-bot.md](docs/2048-bot.md).

Measured locally (headless, 30 ms budget):

| Metric | Value |
|---|---|
| Moves to reach 2048 | 959 / 964 / 971 / 1000 (4 of 4 games) |
| Theoretical floor | ≈950 moves (one new tile per move) |
| Best single game | **16384**, 14456 moves |
| Time per decision | 26 ms |

**Neon Runner 3D** — reads internal state (obstacle type/position/lane, player lane/height/speed) every 12 ms: move to the empty lane first, always dodge walls, jump low blocks, slide under bars, and a landing-aware check decides whether a double jump is worth it. Details: [docs/neon-runner-bot.md](docs/neon-runner-bot.md).

## Two audiences: agents read the code, players play the games

This library is built along two lines — **code written for agents to maintain, experience designed for people to play** — and the trade-offs are stated rather than hidden.

**For agents (maintainability)**

- Zero coupling between games: 2048 is a Vue component, the runner is a self-contained single file under `public/games/`; one breaking cannot affect the other
- Adding a game means one entry in `src/games/registry.ts`; `App.vue` never changes
- Bots are pure functions (`getBestMove(board)`, the runner's "state → decision"), with explicit inputs and outputs, so they are directly testable
- All component styles are `scoped`; no implicit cross-component style dependencies
- Each file is divided by `/* ===== section ===== */` markers, so a change lands in a contiguous block — edits stay atomic
- 78 test cases cover the rules, the state machine and bot legality; `npm run test:run` is the gatekeeper
- Known trade-off: the 964-line runner is still one file with no unit tests, deliberately. Without tests, splitting only spreads risk from "one file" to "a contract across files" — an agent then has more ways to break it. If it is ever split, split by testability (collision, empty-lane choice, jump/slide decision into a DOM-free module), not by layer (render/input/audio).
- Second known gap: motion is limited to "new tile appears" and "merge pops" — there is **no slide transition and no `prefers-reduced-motion` support**; do both together when picking it up.

**For players (playability)**

- Three input paths: keyboard arrows / swipe / on-screen pad
- The bot is a **demo**, not a replacement: one tap to hand over, a direction indicator under the board makes every move readable, and passing 2048 keeps going
- Immediate feedback: new tiles scale in, merges pop, the direction arrow stays lit, so every bot move is readable
- No accounts, no loading flow: the best score lives in localStorage, refresh and play
- The only network dependency is Three.js for the runner (CDN); 2048 still works offline
- Responsive: no horizontal scroll down to 320px wide

**When the two lines conflict**: bot logic favours "testable and explainable" (pure functions, writable tests); interface detail favours "never interrupt play" — no loading animation, no confirm dialogs, no blocking input.

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (the path is prefixed with `/my-2048-cc/`).

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Type-check + production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run test:run` | Run the test suite once |
| `npm run test` | Watch mode |
| `npm run type-check` | Type-check only |

## Project layout

```
src/
├── App.vue                   # Library shell: home grid + game view
├── games/registry.ts         # Game registry — adding a game means editing only this
├── components/
│   ├── Game2048.vue          # Full 2048 game (state, bot loop, layout)
│   ├── GameBoard.vue         # 4×4 board
│   ├── GameHeader.vue        # Score, moves, buttons
│   └── Tile.vue              # A single tile
├── composables/
│   ├── useGameState.ts       # 2048 state machine (move / undo / win / keep playing)
│   └── useSwipe.ts           # Touch gestures
├── utils/
│   ├── gameHelpers.ts        # Core rules (slide / merge / game over)
│   ├── gameBot.ts            # 2048 bot (row-table expectimax)
│   ├── constants.ts          # Tile colors, probabilities, sizes
│   └── sound.ts              # Sound effects
├── types/game.types.ts
└── styles/global.css         # Global reset and utilities

public/games/
├── neon-runner.html          # Neon Runner 3D: self-contained single file (Three.js), embedded via iframe
└── snake.html                # Snake: self-contained single file (Canvas 2D + WebAudio), zero external deps

docs/
├── 2048-bot.md               # Bot algorithm and parameters (Chinese)
├── neon-runner-bot.md        # Runner bot decision logic (Chinese)
└── snake-bot.md              # Snake bot: Hamiltonian cycle + the two traps hit (Chinese)
```

## Adding a game

Add one entry to `src/games/registry.ts`; `App.vue` needs no changes:

```ts
// Standalone HTML (like the runner): drop it in public/games/
{ id: 'snake', name: 'Snake', desc: 'Classic snake', icon: '🐍',
  kind: 'iframe', entry: 'games/snake.html', fullscreen: true }

// Vue component (like 2048)
{ id: 'gomoku', name: 'Gomoku', desc: 'Play against the computer', icon: '⚫',
  kind: 'component', component: Gomoku }
```

Home cards, the top-bar title and view switching are all driven by the registry.

## Tests

`vitest` + `happy-dom`, **78 cases** covering the rules, the state machine (including "keep playing after 2048" and "no repeated win popup"), and bot legality.

```bash
npm run test:run
```

## Stack

Vue 3 (Composition API + `<script setup>`) · TypeScript · Vite 5 · Vitest.
2048 is pure CSS; the runner is a single file plus Three.js r183 (shared public/games/vendor/three/ — works offline).

## Deployment

Pushing to `main` publishes to GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`). `base` in `vite.config.ts` is `/my-2048-cc/`.

## Credits

- Original 2048 by [Gabriele Cirulli](https://github.com/gabrielecirulli/2048)
- The 2048 bot's heuristic and search structure follow [nneonneo/2048-ai](https://github.com/nneonneo/2048-ai)
- Three.js · Vue · Vite

## License

[MIT](LICENSE) © 星图与尘埃 (Starmap & Dust)

Third-party credits: the original 2048 logic is by [Gabriele Cirulli](https://github.com/gabrielecirulli/2048) (MIT); Three.js (MIT) is loaded from a CDN.
