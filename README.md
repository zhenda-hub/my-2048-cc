[English](README.en.md) · **中文**

# 星图与尘埃的游戏库

浏览器小游戏合集。其中三个游戏内置**会自己玩的机器人**——不按键，看它打通关。

在线玩：<https://zhenda-games.pages.dev/#/>

## 游戏

| 游戏 | 玩法 | 内置机器人 |
|---|---|---|
| **2048** | 4×4 合并方块，方向键 / 滑动 / 手机方向键 | expectimax 搜索，**26ms 一步**，实测 **~1000 步合成 2048**，单局最高做到 **16384** |
| **霓虹跑酷 3D** | 三跑道无尽跑酷：跳跃 / 二段跳 / 滑铲 / 收集金币 | **12ms 一次决策**，空车道定位 + 跳滑分工，自动躲到跑不动为止 |
| **长征 3D** | 三跑道长征跑酷：跳跃 / 滑铲 / 一条命，路上有**红星（收集）/ 草鞋（疾行）/ 军号（吸附红星）/ 斗笠（一次性护盾，6%）** 四种收集物，25000 里走到终点 | 无（全手动） |
| **过山车 3D** | 世界地图上 14 条真实过山车（Formula Rossa / Fury 325 / 创极速光轮 / Steel Dragon 2000…），点标记即乘车：第一/第三人称、倍速、音量，HUD 实时报速度 / 高度 / G 力 | 无（全手动） |
| **贪吃蛇** | 霓虹风贪吃蛇，方向键 / 滑屏，游戏内 📖 可查看九级能力表；**三档九级全被动能力**：贪食 / 短冲 / 鳞盾 / 连击 / 蜕皮 / 食磁 / 双食 / 不死。到 9 级变龙：食物雨、全身进食、穿身免罚，一路把自己铺满全屏后触发「吞噬一空」结局 | **两个机器人**：🤖 回路版（22×22 哈密顿回路，永不死亡，约 12 分钟跑满 484 格）、🧠 拟人版（直奔食物 + 追尾保命） |
| **2027新春蒙福** | 新春贺岁页：满屏烟花自动燃放、点击画面放烟花、倒计时、圣经祝福语轮播，右上角 6 套配色可切 | 无（纯观赏） |

每局顶栏点 **🤖** 交给机器人，再点一次（变成 🛑）交回手动。2048 机器人破 2048 后不会停，会继续冲 4096 / 8192 / 16384。

**海风湾游乐园 3D** 的完整玩法与设计说明见 [public/games/seabreeze/README.md](public/games/seabreeze/README.md)（[English](public/games/seabreeze/README.en.md)）。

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

## 两个读者：agent 读代码，玩家玩游戏

这个库按「**代码给 agent 写，体验给人用**」两条线设计，取舍都摆在明面上。

**面向 agent（可维护性）**

- 游戏之间零耦合：2048 是 Vue 组件，跑酷是 `public/games/` 下的自包含单文件，坏一个不影响另一个
- 加游戏只改 `src/games/registry.ts` 一条记录，`App.vue` 不用动
- 机器人是纯函数（`getBestMove(board)`、跑酷的「状态 → 决策」），输入输出明确，直接可测
- 组件样式全部 `scoped`，没有跨组件的隐式样式依赖
- 单个文件内用 `/* ===== 分区 ===== */` 划块，一处改动落在连续行内，编辑是原子的
- 78 个用例覆盖规则、状态机、机器人合法性；`npm run test:run` 是唯一守门人
- 已知取舍：跑酷 964 行仍是单文件且无单测——**故意不拆**。没有测试时拆分只会把风险从「一个文件」扩散到「多个文件的契约」，agent 反而更容易改错。要拆就先按可测性拆：把碰撞、空车道选择、跳/滑决策抽成无 DOM 的纯模块，而不是按 render/input/audio 分层切。
- 另一处已知缺口：动效只有「新块出现」和「合并弹一下」两段，**没有方块滑动过渡，也没做 `prefers-reduced-motion` 适配**——要做就两件一起做。

**面向玩家（可玩性）**

- 三路输入都能玩：键盘方向键 / 滑动 / 手机方向键按钮
- 机器人是**演示**而不是替代：🤖 一键接管，棋盘下的方向指示器让每一步都可读，破 2048 继续冲更高
- 立即反馈：新块放大出现、合并弹一下、方向箭头常亮，机器人每一步都可读
- 无账号、无加载流程：最高分存在 localStorage，刷新即玩
- 唯一网络依赖是跑酷的 Three.js（CDN）；断网时 2048 照常可玩
- 响应式：320px 宽度下仍无横向滚动

**两条线冲突时**：机器人逻辑优先「可测 + 可解释」（纯函数、能写测试）；界面细节优先「不打断玩」——不加加载动画、不弹确认框、不阻塞输入。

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
├── neon-runner.html          # 霓虹跑酷 3D：自包含单文件（Three.js），用 iframe 嵌入
├── snake.html                # 贪吃蛇：自包含单文件（Canvas 2D + WebAudio），零外部依赖
└── changzheng/               # 长征 3D：index.html + game.js + 本地 three（断网可玩）

docs/
├── 2048-bot.md               # 2048 机器人的算法与参数
├── neon-runner-bot.md        # 跑酷机器人的决策逻辑
├── snake-bot.md              # 贪吃蛇机器人（哈密顿回路）与踩过的坑
└── changzheng.md             # 长征 3D 的道具表 / 护盾 / 军号吸附与坐标坑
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

## 设计参考

做新玩法或调手感前先读 [docs/game-design-notes.md](docs/game-design-notes.md)：核心循环、juice、心流、**最基础小游戏的最小要素清单**，以及对三个游戏的对照评估（含现有缺口）。

## 测试

`vitest` + `happy-dom`，共 **78 个用例**，覆盖落子规则、状态机（含破 2048 后继续、不再重复弹胜利）、机器人合法性。

```bash
npm run test:run
```

## 声音

三个游戏都用 **WebAudio 程序化合成**，仓库里没有任何音频文件：

| 游戏 | 音乐 | 音效 | 开关 |
|---|---|---|---|
| 2048 | 84 BPM 的 Cmaj7–Am7–Fmaj7–G7 循环 | 移动 / 合并 / 胜利 / 失败 / 撤回 | 顶栏 **🔊 声音** 按钮，选择记忆在 localStorage |
| 霓虹跑酷 3D | 无 BGM（环境音） | 跳跃 / 滑铲 / 吃币 / 撞击 | 顶栏 🔊 |
| 贪吃蛇 | 108 BPM 的 Am–F–C–G 循环 | 吃 / 升级 / 撞击 / 终局和弦 | 说明书底部「背景音乐 / 音效」开关（手机可用），桌面 `M` |

> 设计依据：RJ Mical 的调研里"只有 1/3 的爆款有 BGM，但每一款都有高质量音效"——所以音效优先，BGM 压低音量只做氛围。

## 技术栈

Vue 3（Composition API + `<script setup>`） · TypeScript · Vite 5 · Vitest
2048 为纯 CSS 实现；跑酷为单文件 + Three.js r183（共享 `public/games/vendor/three/`，可离线运行）。

## 部署

推送到 `main` 由 GitHub Actions（`.github/workflows/deploy.yml`）自动发布到 GitHub Pages，`vite.config.ts` 里的 `base` 已设为 `/my-2048-cc/`。

## 致谢

- 2048 原版 by [Gabriele Cirulli](https://github.com/gabrielecirulli/2048)
- 2048 机器人的启发式与搜索结构参考 [nneonneo/2048-ai](https://github.com/nneonneo/2048-ai)
- Three.js · Vue · Vite

## 许可证

[MIT](LICENSE) © 星图与尘埃 (Starmap & Dust)

第三方致谢：2048 原版逻辑源自 [Gabriele Cirulli](https://github.com/gabrielecirulli/2048)（MIT）；Three.js（MIT）通过 CDN 加载。

## 打赏入口

网页版首页在游戏列表下方显示“支持游戏开发”，游戏页面不显示。切换主题和从游戏返回后应只有一个按钮。 收款配置由独立的 [zhenda-donate](https://zhenda-donate.pages.dev/) 维护。
