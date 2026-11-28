# 游戏库 Game Library (Vue 3 + TypeScript)

A small web game library built with Vue 3, TypeScript, and Vite. Currently contains two games:

- **2048** — 经典数字合成益智游戏（键盘方向键 + 移动端滑动/按钮）
- **霓虹跑酷 3D** — 无尽 3D 跑酷（三跑道切换 / 跳跃 / 二段跳 / 滑铲 / 收集金币，桌面键盘 + 移动触控，含程序化背景乐与音效）

## 🎮 Features

- **Full 2048 Gameplay**: Classic 4×4 board with tile merging mechanics
- **Keyboard Controls**: Use arrow keys to move tiles
- **Touch Support**: Swipe gestures for mobile devices
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Visual Polish**: Smooth animations and 2048-style colors
- **Score Tracking**: Best score saved in localStorage
- **Game States**: Win/lose detection with status messages

## 🚀 Getting Started

### Prerequisites
- Node.js 20+ and npm

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Then open http://localhost:5173 in your browser.

### Build for Production
```bash
npm run build
```

### Type Checking
```bash
npm run type-check
```

### Preview Production Build
```bash
npm run preview
```

## 🧪 Testing

This project uses **Vitest** for unit testing with **happy-dom** as the test environment.

### Run Tests
```bash
# Run tests in watch mode
npm run test

# Run tests once
npm run test:run

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

### Test Coverage
- **72 tests** covering core game logic and state management
- `src/utils/gameHelpers.test.ts` - Tests for tile movement, merging, win/lose detection
- `src/composables/useGameState.test.ts` - Tests for game state composable

## 🏗️ Project Structure

```
src/
├── App.vue               # 游戏库外壳（首页 + 游戏切换）
├── components/           # Vue components
│   ├── Game2048.vue     # 2048 游戏
│   ├── GameBoard.vue    # 4×4 game board
│   ├── GameHeader.vue   # Score and controls
│   └── Tile.vue         # Individual tile
├── composables/         # Vue composables
│   ├── useGameState.ts  # Game state management
│   └── useSwipe.ts      # Touch gesture handling
├── utils/               # Utility functions
│   ├── gameHelpers.ts   # Core game logic
│   └── constants.ts     # Game constants
├── types/               # TypeScript definitions
│   └── game.types.ts    # Game-related types
└── styles/              # Global styles

public/
└── games/
    └── neon-runner.html  # 霓虹跑酷 3D（自包含单文件，iframe 嵌入）
```

## ➕ 添加新游戏

1. 若新游戏是自包含单文件：放进 `public/games/`，在 `src/App.vue` 的首页 `game-grid` 加一张卡片，并把对应的 `GameId` 与 iframe 分支接上即可。
2. 若新游戏是 Vue 组件：在 `src/components/` 建组件，按 `Game2048.vue` 的方式接入。

## 🎯 How to Play

1. **Goal**: Combine tiles to reach the 2048 tile!
2. **Controls**:
   - Desktop: Use arrow keys (↑, ↓, ←, →)
   - Mobile: Swipe in any direction or use on-screen buttons
3. **Game Rules**:
   - Tiles with the same number merge when they touch
   - Each move generates a new tile (2 or 4)
   - Game ends when no more moves are possible

## 📱 Responsive Design

- Desktop: Full game with keyboard controls
- Tablet: Optimized layout with touch support
- Mobile: Compact layout with on-screen direction buttons

## 🛠️ Technology Stack

- **Vue 3** with Composition API
- **TypeScript** for type safety
- **Vite** for build tooling
- **CSS3** with animations and flexbox/grid

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and build
5. Submit a pull request

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- Original 2048 game by Gabriele Cirulli
- Vue.js team for the amazing framework
- Vite team for the fast build tool