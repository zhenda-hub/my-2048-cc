[English](README.en.md) · **中文**

# 星图与尘埃的游戏库

浏览器小游戏合集。每个游戏都内置一个**会自己玩的机器人**——不按键，看它打通关。

在线玩：<https://zhenda-hub.github.io/my-2048-cc/>

## 游戏

| 游戏 | 玩法 | 内置机器人 |
|---|---|---|
| **2048** | 4×4 合并方块，方向键 / 滑动 / 手机方向键 | expectimax 搜索，**26ms 一步**，实测 **~1000 步合成 2048**，单局最高做到 **16384** |
| **霓虹跑酷 3D** | 三跑道无尽跑酷：跳跃 / 二段跳 / 滑铲 / 收集金币 | **12ms 一次决策**，空车道定位 + 跳滑分工，自动躲到跑不动为止 |

每局顶栏点 **🤖** 交给机器人，再点一次（变成 🛑）交回手动。2048 机器人破 2048 后不会停，会继续冲 4096 / 8192 / 16384。

## 机器人是怎么做到的

**2048** — 16bit 行表预计算走子 + expectimax（概率剪枝 `1e-4`、置换表、30ms 时间预算的迭代加深）+ 经典启发式（空格 270 / 合并机会 700 / 单调性 47 / 总和惩罚 11）。细节见 [docs/2048-bot.md](docs/2048-bot.md)。

实测（本机，无头运行，30ms 预算）：

| 指标 | 数值 |
|---|---|
| 到达 2048 的步数 | 959 / 964 / 971 / 1000（4 局全部达成） |
| 步数理论下限 | ≈950（每步只刷一个新块） |
| 单局最高 | **16384**，14456 步 |
| 单步决策耗时 | 26ms |

**霓虹跑酷 3D** — 每 12ms 读一次内部状态（障碍类型/位置/车道、玩家车道/高度/速度）：优先换到空车道，墙必躲，矮墩跳过，横杆滑过，落地感知决定用不用二段跳。细节见 [docs/neon-runner-bot.md](docs/neon-runner-bot.md)。

## 快速开始

需要 Node.js 20+。

```bash
npm install
npm run dev
```

打开终端里打印的地址（路径前缀是 `/my-2048-cc/`）。

| 命令 | 作用 |
|---|---|
| `npm run dev` | 开发服务器 |
| `npm run build` | 类型检查 + 生产构建到 `dist/` |
| `npm run preview` | 预览生产构建 |
| `npm run test:run` | 跑一次测试 |
| `npm run test` | 监听模式跑测试 |
| `npm run type-check` | 只做类型检查 |

## 项目结构

```
src/
├── App.vue                   # 游戏库外壳（首页 + 游戏切换）
├── games/registry.ts         # 游戏注册表：加游戏只改这里
├── components/
│   ├── Game2048.vue          # 2048 整局（状态 / 机器人循环 / 布局）
│   ├── GameBoard.vue         # 4×4 棋盘
│   ├── GameHeader.vue        # 分数、步数、按钮
│   └── Tile.vue              # 单个方块
├── composables/
│   ├── useGameState.ts       # 2048 状态机（移动 / 撤回 / 胜利 / 机器人续玩）
│   └── useSwipe.ts           # 触控滑动
├── utils/
│   ├── gameHelpers.ts        # 落子规则（滑动 / 合并 / 判负）
│   ├── gameBot.ts            # 2048 机器人（行表 expectimax）
│   ├── constants.ts          # 方块颜色、概率、尺寸
│   └── sound.ts              # 音效
├── types/game.types.ts
└── styles/global.css         # 全局重置与工具类

public/games/
└── neon-runner.html          # 霓虹跑酷 3D：自包含单文件（Three.js），用 iframe 嵌入

docs/
├── 2048-bot.md               # 2048 机器人的算法与参数
└── neon-runner-bot.md        # 跑酷机器人的决策逻辑
```

## 加新游戏

往 `src/games/registry.ts` 加一条记录就行，`App.vue` 不用动：

```ts
// 独立 HTML（像跑酷）：放进 public/games/
{ id: 'snake', name: '贪吃蛇', desc: '经典贪吃蛇', icon: '🐍',
  kind: 'iframe', entry: 'games/snake.html', fullscreen: true }

// Vue 组件（像 2048）
{ id: 'gomoku', name: '五子棋', desc: '人机对弈', icon: '⚫',
  kind: 'component', component: Gomoku }
```

首页卡片、顶栏标题、视图切换全部由注册表驱动。

## 测试

`vitest` + `happy-dom`，共 **78 个用例**，覆盖落子规则、状态机（含破 2048 后继续、不再重复弹胜利）、机器人合法性。

```bash
npm run test:run
```

## 技术栈

Vue 3（Composition API + `<script setup>`） · TypeScript · Vite 5 · Vitest
2048 为纯 CSS 实现；跑酷为单文件 + Three.js（r128，CDN 加载，需联网）。

## 部署

推送到 `main` 由 GitHub Actions（`.github/workflows/deploy.yml`）自动发布到 GitHub Pages，`vite.config.ts` 里的 `base` 已设为 `/my-2048-cc/`。

## 致谢

- 2048 原版 by [Gabriele Cirulli](https://github.com/gabrielecirulli/2048)
- 2048 机器人的启发式与搜索结构参考 [nneonneo/2048-ai](https://github.com/nneonneo/2048-ai)
- Three.js · Vue · Vite

## 许可证

MIT
