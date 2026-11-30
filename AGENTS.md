# AGENTS.md

给在这个仓库里写代码的 agent 看的。**人看 [README.md](README.md) / [README.en.md](README.en.md)；算法细节看 `docs/`。** 这里只写：地图、契约、验证方式、禁区。

## 项目是什么

浏览器小游戏合集（Vue 3 + TS + Vite），每个游戏内置一个会自己玩的机器人。线上：<https://zhenda-hub.github.io/my-2048-cc/>，`base = /my-2048-cc/`。

三个**互不耦合**的子系统：

| 子系统 | 位置 | 形态 | 有没有测试 |
|---|---|---|---|
| 库壳（首页 / 游戏切换） | `src/App.vue` + `src/games/registry.ts` | Vue | 无 |
| 2048 | `src/components/Game2048.vue` + `composables/` + `utils/` | Vue 组件，逻辑纯函数化 | **78 用例** |
| 霓虹跑酷 3D | `public/games/neon-runner.html` | 自包含单文件 + Three.js(CDN)，iframe 嵌入 | 无 |
| 贪吃蛇 | `public/games/snake.html` | 自包含单文件 + Canvas 2D + WebAudio，零外部依赖，iframe 嵌入 | 无 |

## 硬约束（改代码前先读）

1. **加游戏只改 `src/games/registry.ts`**。卡片、顶栏标题、视图切换都由注册表驱动；`App.vue` 里不要再出现任何具体游戏名。
2. **样式必须 `scoped`**。`src/styles/global.css` 只放重置和工具类；不要往全局放组件样式（曾经因为两个非 scoped `<style>` 块导致类名互撞）。
3. **2048 的状态改动走 `useGameState`**，不要在组件里直接改 `board`/`score`。胜利只认一次（`winAcknowledged`），否则盘面上永远有 2048 → 每一步都弹胜利框。
4. **2048 机器人保持纯函数**：`getBestMove(board, opts) → Direction | null`，不读 DOM、不读时间以外的外部状态。搜索里的一切靠 `PackedBoard = Uint16Array(4)`（一行一个 16bit，每格 4bit 存指数）。
5. **跑酷单文件不许拆**（见「禁区」）。
6. 命名：`G.tier` 是**难度**，道具档位叫 `grade`。别混。

## 每次改完必须跑（顺序执行，全绿才算完成）

```bash
npm run type-check      # vue-tsc --noEmit
npm run test:run        # 78 用例
npm run build           # 生产构建，能暴露 <component :is> / 动态 import 之类的问题
```

改了跑酷的 HTML 时额外做语法检查（它是 `public/` 静态资源，`vue-tsc` 管不到）：

```bash
node -e "
const fs=require('fs');
const h=fs.readFileSync('public/games/neon-runner.html','utf8');
const m=[...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).filter(s=>s.trim().length>2000);
fs.writeFileSync(process.env.TEMP+'/nr.mjs', m[0]);
" && node --input-type=module --check < "$TEMP/nr.mjs"
```

## 怎么验证 UI（不要靠猜）

`dist/` 是 gitignore 的；验证走 build + preview + 无头 Chrome / CDP 读**计算样式和几何**，不要只看代码：

```bash
npm run build
node node_modules/vite/bin/vite.js preview --port 5900 --strictPort --host 127.0.0.1   # 后台
# 然后 chrome --headless=new --remote-debugging-port=9223 --user-data-dir=<临时目录> http://127.0.0.1:5900/my-2048-cc/
# CDP: Runtime.evaluate 取 getBoundingClientRect / getComputedStyle / document.scrollingElement.scrollWidth
```

已验证过的基线（改 UI 后可用来做回归对照）：棋盘 4×4 格子间距 = 10px、方块与格子逐格重合；320px 宽下首页/2048/跑酷**均无横向滚动**；2048 方向指示器 4 个箭头、最近一步常亮。

若环境没有视觉模型（本机就没有），**不要假装看过截图**——用 CDP 量数值。

## 常见任务

### 加一个游戏

1. 独立 HTML → 放 `public/games/<id>.html`（`kind: 'iframe'`，`entry: 'games/<id>.html'`，需要占满视口加 `fullscreen: true`）
2. Vue 组件 → 放 `src/components/<Name>.vue`（`kind: 'component'`，`component: <Name>`）
3. 在 `GAMES` 数组里加一条：`{ id, name, desc, icon, kind, ... }`
4. `npm run test:run` + `build` + preview 点一遍

### 调 2048 机器人的强弱/速度

- 强度：`src/utils/gameBot.ts` 的 `W_EMPTY / W_MERGES / W_MONOTONICITY / W_SUM`（改动前先读 `docs/2048-bot.md`，这几个权重是成组调的，别单独动一个）
- 速度：`DEFAULT_TIME_BUDGET_MS`（默认 30ms，实测 26ms/步）。`CPROB_THRESHOLD` 放大 = 更快更弱
- 改动后必须复测**到 2048 的步数**（基线：959/964/971/1000 步，理论下限 ≈950）。分数和胜率都不是指标，**步数**才是

### 调道具 / 难度（跑酷）

- 道具档位与权重：`GRADE`（当前 普通 50 / 中等 30 / 高级 20）和 `POWER[*].grade`
- 抽取必须走 `rollPowerup()`（先抽档再抽道具）。**不要再写 `Object.keys(POWER)[(Math.random()*N)|0]`** —— 曾经硬编码过 `4`，加道具后新档位永远抽不到
- 单一档位权重改动后，抽样验证：把文件里 `GRADE/POWER/POWER_BY_GRADE/rollPowerup` 那段原样 `new Function` 跑 20 万次看比例

## 禁区 / 已否决的方案（别再提）

| 事项 | 结论 | 原因 |
|---|---|---|
| 拆 `neon-runner.html`（964 行） | **不做** | 0 测试；拆分只是把风险从「一个文件」扩散到「多文件契约」。真要拆先按可测性抽纯逻辑（碰撞/空车道/跳滑），不按 render/input/audio 分层 |
| 用大模型（Laya 之类）下 2048 | **不做** | 实测零样本一致率 15.5%（随机 25%），403ms/步；微调后上限也是 expectimax 老师，白亏 |
| 首页改布局风格 | **不做** | 用户明确说过原来的霓虹卡片式更好，别再重构 |
| 给 2048 加滑动动画 / reduced-motion | 没做，可选 | 现在只有「新块出现」「合并弹出」两段动画；要做两件一起做 |
| 把 2048 挪进 `src/games/2048/` | 缓 | 游戏数到 5 个以上再说 |
| 给贪吃蛇写机器人 | 待办（可选） | 现在它没有机器人，README 已如实标注。要做就走 BFS 追食物 + 安全格检查，约 60–100 行 |

## 环境坑（本仓库踩过的）

- **端口**：Windows 保留了 `5119–5218` 等网段，绑 5173/5180 会 `EACCES`。起服务时换未被排除的端口（5500 / 5900 可用），并用 `--strictPort` 让失败立刻暴露
- **`base`**：`vite.config.ts` 固定 `/my-2048-cc/`，所有静态路径都要拼 `import.meta.env.BASE_URL`
- **跑酷需要联网**：Three.js 从 cdnjs 加载 r128，断网时该游戏会显示"加载失败"，2048 不受影响
- **iframe 游戏**：`public/games/*` 不会被 Vite 处理，改完刷新即可，别指望 HMR
- **`@vitest/coverage-v8` 没装**：`npm run test:coverage` 会失败，别在文档里宣传它

## 提交约定

- 小步、按逻辑单元分提交（代码 / 测试 / 文档分开）；提交前 `git status` + `git diff --staged` 核对
- **不自动 commit / push**，等用户明确说"提交"、"推送"
- 调试脚手架（临时脚本、截图、日志）不要进仓库；`.agents/` 已在 `.gitignore`
