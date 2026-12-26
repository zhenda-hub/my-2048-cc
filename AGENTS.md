# AGENTS.md

给在这个仓库里写代码的 agent 看的。**人看 [README.md](README.md) / [README.en.md](README.en.md)；算法细节看 `docs/`。** 这里只写：地图、契约、验证方式、禁区。

## 项目是什么

浏览器小游戏合集（Vue 3 + TS + Vite），每个游戏内置一个会自己玩的机器人。线上：<https://zhenda-hub.github.io/my-2048-cc/>，`base = /my-2048-cc/`。

三个**互不耦合**的子系统：

| 子系统 | 位置 | 形态 | 有没有测试 |
|---|---|---|---|
| 库壳（首页 / 游戏切换） | `src/App.vue` + `src/games/registry.ts` | Vue | 无 |
| 2048 | `src/components/Game2048.vue` + `composables/` + `utils/` | Vue 组件，逻辑纯函数化 | **78 用例** |
| 霓虹跑酷 3D | `public/games/neon-runner.html` | 自包含单文件 + Three.js(r128 本地)，**整页打开** | 无 |
| 贪吃蛇 | `public/games/snake.html` | 自包含单文件 + Canvas 2D + WebAudio，零外部依赖，**整页打开** | 无（机器人用 Node 镜像模拟验证） |
| 长征 3D | `public/games/changzheng/` | 三文件（index.html + game.js + 本地 three），**整页打开** | 无（道具/吸附用 CDP 量数据验证） |
| 过山车 3D | `public/games/coaster/` | 单文件 index.html + 本地 three(r170)，**整页打开** | 无（乘骑/离线用 CDP 量数据验证） |

## 这些游戏是从哪来的（追溯过，别再猜）

五个游戏出自两个 agent：**2048 和霓虹是 Claude Code 写的，贪吃蛇和长征是 pi 写的**。只有 2048 是在
本仓库里从零写的，另外三个是整份搬进来的。

| 游戏 | 谁写的 | 落地提交 |
|---|---|---|
| 2048 | Claude Code | `962f1ef`… |
| 霓虹跑酷 3D | Claude Code | `7148b35` |
| 贪吃蛇 | pi | `a9396b1` |
| 长征 3D | pi | `279a7d0` |
| 过山车 3D | Claude Code | `61e1339`（源自 `roller-coaster-cc`，选 C 方案） |

## 硬约束（改代码前先读）

1. **加游戏只改 `src/games/registry.ts`**。卡片、顶栏标题、视图切换都由注册表驱动；`App.vue` 里不要再出现任何具体游戏名。
2. **样式必须 `scoped`**。`src/styles/global.css` 只放重置和工具类；不要往全局放组件样式（曾经因为两个非 scoped `<style>` 块导致类名互撞）。
3. **2048 的状态改动走 `useGameState`**，不要在组件里直接改 `board`/`score`。胜利只认一次（`winAcknowledged`），否则盘面上永远有 2048 → 每一步都弹胜利框。
4. **2048 机器人保持纯函数**：`getBestMove(board, opts) → Direction | null`，不读 DOM、不读时间以外的外部状态。搜索里的一切靠 `PackedBoard = Uint16Array(4)`（一行一个 16bit，每格 4bit 存指数）。
5. **跑酷单文件不许拆**（见「禁区」）。
6. 命名：`G.tier` 是**难度**，道具档位叫 `grade`。别混。
7. **长征的道具 / 护盾 / 军号吸附改动前先读 `docs/changzheng.md`**：一条命、斗笠是一次性永久护盾（别改回倒计时）、军号只吸红星不吸道具、`S.xRoad` 是道路坐标而 `mesh.x` 是世界坐标。
8. **主题只作用在主页壳上**（`App.vue` 首页 + 顶栏/返回钮/页脚）。颜色只走 `:root` 里的 token（全在 `src/styles/global.css`），壳里禁止出现 `#hex` / `rgba()` 字面量，连 1px 边框颜色也要走 token。新增 token 必须**同时给 `:root`（亮）和 `:root[data-theme="dark"]`（暗）两个值**，漏一个就是某块不换色。
9. **主题只在 `<head>` 内联脚本里决定一次**（`?theme=` > `localStorage['site-theme']` > 系统 `prefers-color-scheme`），组件里不要再算；切换调 `App.vue` 的 `toggleTheme()`（会写 localStorage + `meta[theme-color]`）。内联脚本存在的原因是没有它首帧会闪白。
10. **iframe 类游戏一律整页打开，禁止用 `<iframe>` 嵌进游戏库壳里**（血泪，见「为什么不能把游戏嵌进 iframe」）。
11. **游戏面一律不做双主题，也不要再提议**：2048 固定经典米色（`#faf8ef` / `#bbada0` / `TILE_COLORS` 色阶），三个独立页面游戏固定自己美术（贪吃蛇/跑酷的 HUD 直接压在深色画布上，换浅色字即不可读）。它们只跟随 `color-scheme` 与 `theme-color`，画布与配色一律不动。
12. **每个页面都要有 SEO 元信息，加新游戏时一并写**。纯静态站没有服务端渲染，`<meta name="description">` 不写就等于搜索引擎只认识标题：
    - 每个游戏页（`public/games/**/index.html`、`public/games/*.html`）+ 游戏库首页 `index.html` 都必须有：
      `<title>`（游戏名 · 站点名）+ `<meta name="description">`（一句话 40~80 字，写清**玩法**：操作方式、核心机制、特色）
    - 放在 `<title>` 后面、`<style>` 前面；不要塞关键词堆砌，就按玩家会搜的说法写
    - 现有 5 个页面已补齐（2048 走 `index.html` 壳；贪吃蛇/跑酷/长征/过山车各自页面各一条）
    - 现状由 `npm run check:games` 保语法，**SEO 元信息目前靠人眼**，加页面时别漏
13. **整页打开的游戏，开始按钮必须在大脚本就绪前就能收下点击**（血泪，见「开始按钮的『点不动』」）：
    按钮写在 HTML、监听挂在脚本末尾，中间那段空窗里的点击**直接丢**，表现为「刚打开点不动，过一会才能点」。
    长征 / 跑酷 / 贪吃蛇用「早期 `<script>` 排队 + 脚本末尾补跑」，过山车用 `body.notready` 置灰；
    改开始/入口按钮、或者加新游戏时，按长征那套写，别在 `game.js` 里再挂第二个监听。

## 每次改完必须跑（顺序执行，全绿才算完成）

```bash
npm run type-check      # vue-tsc --noEmit
npm run test:run        # 78 用例
npm run check:games     # public/games 下内联 <script> 与 *.js 的语法（vue-tsc 管不到）
npm run build           # 生产构建，能暴露 <component :is> / 动态 import 之类的问题
npm run test:e2e        # Playwright 冒烟（路由/分享链接/公告/窄屏不溢出），会用本机 Chrome
```

CI 里 `deploy.yml` 已跑 `test:run` + `check:games` + `build`（`test:e2e` 还不在 CI，要 3~5 分钟）。

E2E 的几个固定设定（改了会出坑）：

- **文件名叫 `*.e2e.ts`**，不要叫 `*.spec.ts` —— vitest 默认 include 是 `*.test./*.spec.`，叫 spec 会被
  `npm run test:run` 当成单测跑，然后在 happy-dom 里报一堆没见过的错
- `playwright.config.ts` 里 `channel: 'chrome'` —— 用本机装的 Chrome，**不要跑 `npx playwright install`**
  （那会额外下载 ~150MB 的 Chromium，本机 Chrome 完全够用）
- 端口固定 5510 + `--strictPort`：避开 Windows 保留段 5119-5218（5501 也会 EACCES，换端口前先 `netsh int ipv4 show excludedportrange protocol=tcp` 对一遍），端口被占就立刻失败，
  不会默默换端口把测试跑到旧服务上
- `webServer` 会先 `npm run build` 再起 preview，测的是**构建产物**，不是 dev server
- 只测「壳」（路由、分享链接、公告页、窄屏溢出）。四个游戏的玩法各有机器人自测（`?selftest=1`）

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

已验证过的基线（改 UI 后可用来做回归对照）：棋盘格子尺寸由棋盘宽度 4 等分（`flex:1` + `aspect-ratio:1`，无断点）、间距 = `calc(var(--s) * 0.9)`（363 宽约 10.2px，桌面 14.6px）、方块与格子逐格重合（±1.5px）、`Tile` 字号 `42cqw`；2048 的 4 个控件按钮是行内换行（手机 2 行 / 桌面 1 行），不要再改回竖排（会多占 240px 高度）；320px 宽下首页/2048/跑酷**均无横向滚动**；2048 方向指示器 4 个箭头、最近一步常亮。

若环境没有视觉模型（本机就没有），**不要假装看过截图**——用 CDP 量数值。

## 为什么不能把游戏嵌进 iframe（真机踩过，别改回去）

**症状**：iPhone 上从游戏库点进霓虹跑酷 / 长征 3D，**上下左右滑动全无反应**；同一个 HTML 直接打开却一切正常。

**根因**：iOS Safari 在「父页面 + iframe」这套结构里把手势归属判给了父页面。父页面当时是
`overflow:hidden` + `touch-action:none` + `position:fixed` 顶栏，iframe 内的 `touchstart` 收不到
（或立刻收到 `touchcancel`），游戏里怎么绑监听都没用。桌面浏览器、Android Chrome、CDP 注入的
合成触摸全都正常，**只有 iOS 真机会死**，所以本机测不出来——别指望用无头浏览器复现这类问题。

**定位方式**：让用户把同一个游戏 URL **直接打开**（不走游戏库壳）。直连能滑 → 问题在外壳/iframe
这一层；直连也不行 → 问题在游戏内部。两次真机反馈就把范围从四个游戏缩到「外壳」这一处。

**现在的做法**：`GameView.vue` 对 `kind: 'iframe'` 的游戏**不渲染 iframe**，直接
`window.location.replace('games/<id>.html?theme=…')` 整页跳过去（用 `replace` 不用 `push`：
历史里不留 `#/game/xxx` 这条废弃记录，手机后退直接回库）。代价是失去统一顶栏，所以每个游戏
页面**必须自带 `#backlib` 返回入口**（e2e 里有断言守着）。

**不要再提「用 postMessage 把父页面的触摸转发进 iframe」**：那等于在父页面重写一遍方向判定、
阈值、多点触控，而且父页面自己的触摸会不会也被 Safari 判成滚动仍未验证。

## 开始按钮的「点不动」（静态 HTML 游戏的结构性空窗）

**症状**：游戏打开后，「开始」按钮**有时候点不动，过一会才能点**。桌面本机几乎复现不出来，
慢网 / 手机上很明显。

**根因**：按钮是 HTML 里写死的，监听却挂在脚本末尾。中间那段「页面已经画出来了、脚本还没跑完」
的空窗里，按钮看得见、点得到，但**页面上根本没有监听器**，那一下直接丢。

量级（本机）：长征要下 1.24MB 的 three 再建场景 = **一个 711ms 的长任务**；跑酷是 603KB 的
`three-r128.min.js`；过山车是 691KB min build + 222KB 内联 module。手机上就是好几秒。

**四个游戏的现状（别再各写一套）**

| 游戏 | 做法 |
|---|---|
| 2048 | 不存在此问题：按钮由 Vue 渲染，节点和 `@click` 同一次渲染里一起产生 |
| 长征 / 跑酷 / 贪吃蛇 | 文档里放大脚本**之前**的早期 `<script>` 只负责排队（`__czQueued` / `__nrQueued` / `__snakeQueued`），脚本末尾设好 `__czStart` / `__nrStart` / `__snakeOvClick` 后补跑 |
| 过山车 | 入口 chip 是 module 动态生成的，加载中没入口；静态控件用 `body.notready` + `button,select{opacity:.45;pointer-events:none}`，启动完摘掉 |

**三个坑**

1. **补跑的调用必须排在脚本收尾的状态重置之后**。跑酷末尾有 `setState(ST.MENU)`、贪吃蛇 boot 里有
   `reset()`：入口交早了，排队的那一下开跑完立刻被打回菜单，表现为「修了还是没修」
2. **不要在脚本里再给同一个按钮挂第二个监听**（双重开跑）—— 监听只留早期那一个
3. 排队补跑时**没有用户手势**，AudioContext 可能是 suspended，音频要等下一次点击才起。
   这是可接受的代价，别为它把按钮改回去

**怎么验（每次改到开始/入口按钮都做一遍）**：用 Playwright 把大脚本人为延迟，在窗口内点一下，
再看游戏是否真的开跑 —— 不是看有没有报错：

```js
// 先把大脚本拖慢：跑酷 `**/three-r128.min.js`、长征 `**/three.module.js`、过山车 `**/three.module.min.js`
await page.route('**/three-r128.min.js', async (r) => { await sleep(1800); await r.continue(); });
await page.goto(url, { waitUntil: 'commit' });
await page.waitForSelector('#startBtn', { state: 'visible' });
await page.evaluate(() => document.getElementById('startBtn').click());   // 此刻监听器还不存在
// 加载完断言 hud.on / #menu.hidden / body 不再是 .notready —— 旧代码这里会是 false
```

贪吃蛇那种内联脚本没法直接延迟：用 `page.route` 改写文档，在「早期监听」和游戏脚本之间插一个
`<script src="./slow-probe.js">`，再延迟那个文件。

> 2026-12 事故：用户报「长征打开后开始按钮有时候点不动」。一开始以为是渲染卡，实际是监听器
> 压根没挂上。顺手查了另外四个：跑酷同款（已实测复现）、过山车半个（静态控件）、贪吃蛇窗口小到
> 感觉不到但同样结构、2048 不存在。**以后加整页游戏，开始按钮一律按长征这套写。**

## 路由与分享链接（hash 模式）

原来游戏切换只是 `App.vue` 里一个 ref，URL 从不变化 → 分享出去的永远是游戏库首页，
后退键也没记录。现在接了 `vue-router`：

- 路由表在 `src/router.ts`：`/` → `views/HomeView.vue`，`/game/:id` → `views/GameView.vue`，其余路径 redirect 回首页
- **用 hash 不用 history**：GitHub Pages 是纯静态托管，没有服务端重写，history 模式下直接访问
  `/my-2048-cc/game/snake` 会 404（要修就得加 `404.html` 兜底，没必要）
- 分享链接形如 `…/my-2048-cc/#/game/snake`，`id` 就是 `registry.ts` 里的 `id`
- 未知/拼错的 id 由路由的 `beforeEnter` 拦回首页。**不要挪回组件里做**：
  组件那时已经开始渲染，会闪一帧空白
- 加游戏仍然只改 `registry.ts`：路由用的是 `:id` 占位，不用动 router
- 回顶部由路由的 `scrollBehavior` 负责，视图里不要再手动 `scrollTo`
- 主题状态是模块级单例 `src/composables/useTheme.ts`（首页与游戏视图各有一个切换按钮，
  必须共用一份），不要在视图里各 `ref` 一个
- `App.vue` 只留 `<RouterView />` + `--vh` 量高；两个视图不要再塞回 `App.vue`

## 常见任务

### 加一个游戏

1. 独立 HTML → 放 `public/games/<id>.html`（`kind: 'iframe'`，`entry: 'games/<id>.html'`，需要占满视口加 `fullscreen: true`）
   - **页面里必须自带一个 `#backlib` 返回游戏库的链接**（`<a id="backlib" href="../">← 游戏库</a>`，多一层目录用 `../../`）：
     游戏是整页打开的，没有它直接打开游戏链接的人就出不去了
   - **`#backlib` 的样式走共享文件** `public/games/_shared/backlib.css`（子目录 `../_shared/backlib.css`，根目录 `./_shared/backlib.css`，放在自己的 `<style>` 之前）；换色/形状只覆盖 CSS 变量（`--backlib-fg/-bg/-border/-op/-radius`）
   - **HUD 避让**：`#backlib` 占左上角 `--backlib-h` × `--backlib-w`（随 --s 缩放、含 safe-area，别写死 px）—— HUD 首行别把文字放进这块（否则会和按钮重叠；窄屏可以改成排在它下方）
   - **补 `<title>` 和 `<meta name="description">`**（硬约束 12）：描述按玩家会搜的说法写，一句 40~80 字，说清操作与玩法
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

- 2048 的背景音乐在 `src/utils/music.ts`（与 `sound.ts` 共用一个 AudioContext）：
  **必须先有用户手势才能 `start()`**，静音状态存 localStorage `2048-muted`；组件卸载时 `music.stop()`
- 做新玩法/改手感前先读 `docs/game-design-notes.md`（核心循环 / juice / 心流 / 最小要素清单 / 对照评估）

## 音频：音乐与音效必须分总线（踩过）

症状：背景音乐要么听不见、要么盖住音效；调音量数字怎么调都不对。

**根因是接线不是数值**：音效直连 `master`（gain 1），音乐却多过一道单独 gain
（2048 曾是 `0.15`、贪吃蛇贝斯 `0.05`、长征 `0.15`），相差 6–10 倍。
在一个错误的比值上加减常数，永远调不回来。

固定做法（4 个游戏现已统一）：

- 三条总线：`master → destination`，`master` 下挂 `music` 与 `sfx`，二者互不相连
- 所有音乐音符只接 `music`，所有音效只接 `sfx`；**禁止任何声音直连 `destination`**
- 基准取霓虹跑酷（`public/games/neon-runner.html` 的 `musicGain 0.4 / sfxGain 0.5 / master 0.9`）
- 当前总线值：2048 `music 2.6 / sfx 1.2`、贪吃蛇 `music 4.0 / sfx 0.9`、长征 `music 0.45 / sfx 0.5`、霓虹 `0.4 / 0.5`、
  过山车 `music 2.2 / sfx 0.6`（子总线 `bgmGain 0.18` 也是实测值：音乐峰值 −14 dBFS、比风噪峰值高 ≈9 dB）
- 过山车的 sfx 总线上挂的是**持续风噪/轮轨**而不是瞬态音效：量 dBFS 时窗口要盖住整段乘坐（16s），
  只量开头 8s 会落在慢速段，峰值偏低 4~5 dB，据此调音量就是自欺欺人
  （各游戏自己的音符电平不同，所以总线值不能互相抄）
- 目标听感：**音乐峰值比音效峰值高 8–11 dB**（音乐铺底、音效点缀）。
  <6 dB 音效会顶，>14 dB 音乐发糊

怎么量（不要靠猜，本机没有视觉/听觉模型）：

1. Chrome headless + CDP（`ws` 模块），`Page.addScriptToEvaluateOnNewDocument` 里包
   `AudioContext.prototype.createGain`
2. 给第 1、2 个 gain 节点（master 之后创建的 `sfx` / `music`）各接一个 `AnalyserNode(fftSize = 2048)`
3. 每 20ms 取 `getFloatTimeDomainData` 算 RMS，连采 8–12 秒，取峰值/均值换算 dBFS
4. 音效要靠游戏事件触发：用 `?auto=1&bot=1` 让机器人自己跑（不断跳/滑/切道）
5. 判定：`音乐峰值 − 音效峰值 ∈ [8, 11] dB`

改音乐本身时的额外约束：

- 加鼓/加衬底会让峰值和均值一起涨（长征加定音鼓后峰值从 −20.3 涨到 −17.6 dBFS），**改完必须复测**
- 层数越多越糊：长征最终只留 底鼓 / 军鼓 / 低音 / 单线旋律 四件，定音鼓、衬底、滚奏、齐奏都删了
- 音名表里是 `Fs5` 不是 `F#5`；拼错 → `NOTE[n]` 为 undefined → `setValueAtTime(undefined)` 抛 non-finite
  → 整个调度每 tick 断一次，表现为「背景乐没声」（长征踩过，`?selftest=1` 的 `badNotes` 断言就是防这个）
- 改完同时跑 `?selftest=1`（无头 Chrome `--dump-dom` 抓 `<title>SELFTEST PASS`）+ 上面那套 dBFS 实测

## 跑酷 / 贪吃蛇的机器人约定

- 跑酷：12ms 一次决策，空车道优先、墙必躲、low 跳 / bar 滑（`docs/neon-runner-bot.md`）
- 跑酷飞行道具：飞行时**人形整组隐藏**（`humanoid.visible=false`）换 `flyForm`（梭形+尾焰），
  避免人形挡住前方视线；悬停高度由 `FLY_H` 控制（7.0 → 机身中心在屏幕 25% 处）。
  调参用 `?debug=1` 的 `__nr.setFlyH(v)` / `__nr.formBox()`（量世界尺寸与屏幕百分比）
- 贪吃蛇：**网格必须是偶数行**（当前 22×22）才能在哈密顿回路上永不死亡；改成奇数会直接没环可走。
  捷径只能指向食物，不能指向“环上更前的位置”——后者会让身体在环上散开，随后卡死（已踩过，见 `docs/snake-bot.md`）
- 贪吃蛇有两套机器人：`botChooseDir`（回路，能跑满）、`humanChooseDir`（拟人，直奔食物）。改其中一套**不要动另一套**
- 贪吃蛇的等级表 `TIERS`（三档九级，按蛇长）在同文件内，分数倍率在 `eat()` 里乘；`food` 在满屏时为 `null`，任何用到它的地方都要判空
- **等级能力只有一个出口 `tierAbility(len)`**：`step()` / `eat()` / `frame()` 都只读它，不要把 `len >= N` 散落到各处
- 软鳞/鳞甲的范围是"含尾巴"的计数（2 / 6 节）——因为**尾巴那一格每 tick 本来就会让位**，只写"能撞最后一节"等于没能力
- 拟人机器人 `humanChooseDir(cells, food, canWrap, curDir)`：`canWrap` 由调用方按等级传入，候选生成与 BFS 都要穿墙感知
- 能力之间不要重复维度：4 保命（鳞盾）、5 收益（连击）、6 抗压（定鳞）、7 收益（食磁）、8 成长（双食）、9 全免疫（不死）
- **等级与能力的唯一数据源是 `TIER_INFO`**：游戏内 📖 面板和 HUD 的能力名都从它渲染，改能力/文案只改这一处
- 破壁（穿墙）已删除：撞墙在 L1–L7 是死，L8 不再免死（改成了双食），只有 L9 不死
- 食物是**数组** `foods = [{x, y, sub}]`（L8=2 颗，L9 食物雨最多 16 颗）；机器人用 `pickFood()` 选最近的一颗
- 龙级（L9）：`dragonForm` **变身不可逆**（缩尾也不会掉级）；身体任意节都能吃；撞身体=穿身；撞墙免罚
- 龙级一到达就进入**终局定格**（`finaleOn`，`step()` 直接 return）：蛇不再走子，由 `frame()` 每 50ms 调 `paintFrontier(8)` 从已铺区边缘向外扩，铺满后结算
- `paintFrontier` 必须遍历全部已铺格找边缘；**不要随机采样**——会一直抽到内部格子，导致"一格都铺不出去"（踩过）
- 不死时撞墙若找不到"非身体"空方向，允许直接穿身体——否则四面被自己围住会永久卡死（踩过）
- **面积判定必须用 `occupiedCount()` / `freeCellCount()`**，不能用 `cells.length`：穿身会产生重复坐标
- **不要给机器人加"随机换向"的防抖**：A→B→A 时随机改向，很容易又指回上一格 → 永久 A↔B 循环，
  机器人再也吃不到东西（踩过，表现为分数一直 0、长度一直 3）
- **`botReach` 的目标格（尾巴）不能被 `blocked` 拦住**：它是终点，必须允许抵达。
  否则"吃完还能不能回尾"永远判 false → 所有吃食物的走法都被判不安全 → 机器人不敢吃
- 排查机器人问题用 `?debug=1` 里的 `__snake.botDebug()`（吐出四个候选的 grows/blockedMove/safe/area 与最终选择）
- 贪吃蛇的界面规范在 `docs/snake-ui.md`（token / 底栏 / 说明书 / 验收清单）；**UI 强调色 = 当前等级色 `--accent`**，改界面先读那份
- 改规则后**必须同步更新验证用模拟器**（`snake-bot.md` 里那套镜像规则），否则会拿旧规则得出假死因（踩过）
- 调试钩子：`games/snake.html?debug=1` 暴露 `window.__snake`（`setLen` / `setCells` / `setFood` / `steer` / `play` / `state`），用来验证高阶能力，不要在生产逻辑里依赖它

## 禁区 / 已否决的方案（别再提）

| 事项 | 结论 | 原因 |
|---|---|---|
| 拆 `neon-runner.html`（964 行） | **不做** | 0 测试；拆分只是把风险从「一个文件」扩散到「多文件契约」。真要拆先按可测性抽纯逻辑（碰撞/空车道/跳滑），不按 render/input/audio 分层 |
| 用大模型（Laya 之类）下 2048 | **不做** | 实测零样本一致率 15.5%（随机 25%），403ms/步；微调后上限也是 expectimax 老师，白亏 |
| 首页改布局风格 | **不做** | 用户明确说过原来的霓虹卡片式更好，别再重构 |
| 给 2048 加滑动动画 / reduced-motion | 没做，可选 | 现在只有「新块出现」「合并弹出」两段动画；要做两件一起做 |
| 把 2048 挪进 `src/games/2048/` | 缓 | 游戏数到 5 个以上再说 |

## 环境坑（本仓库踩过的）

- **端口**：Windows 保留了 `5119–5218` 等网段，绑 5173/5180 会 `EACCES`。起服务时换未被排除的端口（5500 / 5900 可用），并用 `--strictPort` 让失败立刻暴露
- **`base`**：`vite.config.ts` 固定 `/my-2048-cc/`，所有静态路径都要拼 `import.meta.env.BASE_URL`
- **Three.js 全部本地化**（不再依赖外网）：`public/games/vendor/three-r128.min.js`（跑酷用，603KB 的 UMD 构建，暴露全局 `THREE`）、`games/changzheng/vendor/three.module.js`（长征用，1.24MB 的 r160 dev 构建，走 importmap）
  - `games/coaster/vendor/three.module.min.js`（过山车用，691KB r170 min 构建，走 importmap）
  - **三个游戏用的不是同一个版本**（跑酷 r128 / 长征 r160 / 过山车 r170）：跑酷的代码按 r128 的 API 写，升级到 r160 要改 `outputEncoding`→`outputColorSpace`、光照与色彩管理默认值，别直接换成长征那份
  - 曾经跑酷从 `cdnjs.cloudflare.com` 加载 r128：国内手机大面积不通 → 白屏「加载失败」，这是把它搬进 `vendor/` 的原因
- **`public/games/*` 是静态资源**：不会被 Vite 处理，改完刷新即可，别指望 HMR；`vue-tsc` 也管不到
- **游戏页不要用 `window` 的 `blur` 暂停**：切窗口、鼠标移出、点浏览器 UI 都会触发 `blur`，表现为“鼠标一离开就暂停”。只用 `visibilitychange` + `document.hidden`（贪吃蛇踩过，已修）
- **`@vitest/coverage-v8` 没装**：`npm run test:coverage` 会失败，别在文档里宣传它

## 提交约定

- 小步、按逻辑单元分提交（代码 / 测试 / 文档分开）；提交前 `git status` + `git diff --staged` 核对
- **不自动 commit / push**，等用户明确说"提交"、"推送"
- 调试脚手架（临时脚本、截图、日志）不要进仓库；`.agents/` 已在 `.gitignore`
