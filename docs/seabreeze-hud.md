# 海风湾 3D HUD / 交互提示系统（`public/games/seabreeze/`）

桌面端与触屏（手机 / 平板横屏，`body.touch`）共用一套 HUD：位置、尺寸、文案、时长只在**刻意差异**处分支。改 HUD 前先读本文件，再读 `public/games/seabreeze/index.html`、`css/style.css`、`js/main.js`。

## 判定与原则

- `isTouch`（`main.js` 顶部）= `(pointer: coarse)` 或 `(hover: none) && maxTouchPoints > 0`，加载时给 `<body>` 加 `.touch`；CSS 用 `body.touch`，JS 用 `isTouch`。
- 尺寸全部走单刻度 `--s`（`clamp(11.3px, 1.9vmin, 16px)`），除发丝线 / 阴影 / `clamp` 端点 / 44px 触控下限外不写死 px。
- **隐藏一律 `opacity` / `visibility` / 0×0 折叠，不用 `display:none`**（隐藏文案留在渲染树里，浏览器翻译才读得到）。例外：触屏隐藏桌面专属控件（`.keys`、`.btns kbd`、`body.touch #prompt kbd`、`.brand`、`#map-open-btn` 等）可以 `display:none`。
- 会变的文案用「静态节点池 + `.on` 切类」或「静态长/短双节点 + `body.touch` 切显示」，JS 不整体重写 `textContent`；只有设施名 / 距离 / 渔获数字等值节点允许写。
- 允许换行：`#prompt-text .pr-i`、`.toast-i`、`#fac-tip-name`、`#jet-warn .jw-i`、`.chip-zone #zone`、`.info-head` 都 `white-space: normal; overflow-wrap: anywhere`，英文翻译变长不撑破 HUD；定位算法（见下）会把提醒推到顶栏下方或左侧带。

## HUD 元素清单

| 元素 | 定位 / 行为 | 桌面 | 触屏（`body.touch`） |
|---|---|---|---|
| `#backlib` | 左上返回游戏库（共享样式） | 显示 | 显示 |
| `.brand` | 左上品牌块 | 显示 | **隐藏**（让位给小地图） |
| `.chiprow` | 区域名 `#zone` / 时段 `#timeofday` / 渔获 `#fish-chip` | `top: 8.8--s; left: 5--s`，`max-width: 60vw` | `top: 0.9--s + safe-area; left: 13.8--s + safe-area`，`max-width: 40vw`；区域 / 时段各自限宽；`max-height ≤ 520px` 时隐藏时段 chip |
| `.topright` | 两行按钮：`时段 / 巡航 / 声音 / 说明 / 全屏 / 清屏` + `灯光秀 / 巡游`（`#btn-skin` 第二行隐藏，J / `?festival=` 仍可用） | 6 列 grid、`kbd` 键帽显示、按钮约 2.77`--s` 高 | 6 列紧凑 grid、`min 44px`、`kbd` 隐藏、`#btn-hide-hud` 预留 `--hide-w: 5.1--s` |
| `.keys` | 右下操作键位条（一行 `WASD / Shift / Space / 鼠标 / E / H`） | 显示；`max-width ≤ 900px` 时隐藏 | **隐藏** |
| `#joy` / `.touch-actions` | 左下摇杆 + 右下 `跳（潜/浮）/ 互动` | 隐藏 | 显示；平板横屏（`min-width:900 & min-height:600`）整体抬高 `--ctl-lift: 4.8--s`；`info-open` 时隐藏 |
| `#minimap` + `.minimap-wrap` | 小地图、缩放按钮 `#map-zoom-toggle`、导航条 `#nav-hud`、目的地列表 `#mm-list`、大地图侧栏 `.map-side` | **左下**；下方 `.map-bar` = `目的地 L / 地图 F / + −`；导航条在 `#minimap` 上方；`#mm-list` 弹窗在右侧；大地图居中 + 侧栏，导航条在地图顶部居中 | **左上**（返回入口下方）；无 `.map-bar`（`display:contents`）、无 `目的地` 按钮（0×0 透明留 DOM）、无 `地图` 按钮；缩放胶囊贴小地图右缘（≥44px）；1× 导航条固定在**底部中央**（`10.2--s` 宽，只显示箭头 + 距离，整条可点取消，`#nav-name` 折叠）；放大后大地图 + 侧栏，导航条仍固定底部中央 |
| `#fac-tip` | 首次进入设施半径的单行 `ⓘ 设施名` 被动胶囊（`pointer-events:none`，不可点），每次进场亮 **3.5 s**（`FAC_TIP_MS`）后自动收起；离开 1.25× 半径再进入重新计时；打开介绍卡 / 导航 / 大地图 / 目的地列表时不显示 | 顶部居中（`layoutHudReminders` 排位） | 顶部居中（同左，宽度更窄） |
| `#infocard` | 点场景设施 / 单击画布设施点打开的介绍卡，× 关闭，非 pinned 8 s 自动收起（卡内交互会续时） | 顶部居中浮层（`width: min(32--s, 46vw)`） | **底部抽屉**（全宽、圆角只在上方、`max-height: 38dvh`、可滚动、`info-open` 时隐藏 prompt/toast/joy/actions/nav-hud） |
| `#prompt` | 互动提示胶囊（`E` 键帽 + 文案静态池 `#prompt .pr-i`）；每换一次目标 / 模板亮 **3 s**（`PROMPT_MS`）后淡出；乘坐中不显示（由出发 toast 承担），`互动` 键仍按 `game.promptKey` 金色脉冲 | 顶部居中；显示 `E` 键帽；跟随 `layoutHudReminders` 排位 | 顶部居中；**隐藏 `E` 键帽**（`body.touch #prompt kbd{display:none}`）；显示时整条可点（`pointer-events:auto`）触发互动 |
| `#toast` | 固定文案池 `#toast .toast-i[data-k]`；同屏只显示最新一条；`toast(key, ms, vars)` 写设施名 / 重量 / 厘米值节点 | 顶部居中；显示 `.toast-long`（无长短节点则整句）；`max-width: min(54--s, 70vw)` | 顶部居中；显示 `.toast-short`（隐藏 `.toast-long`）；`max-width: min(30--s, 62vw)`；`toastTouchMs()` 把时长压到 ≤3.5 s（出发类 3 s） |
| `#jet-warn` | 摩托艇靠近海域边界 / 浅滩预警（`updateJetWarn`，只切 `.on` + 写距离节点） | 顶部居中完整句 `.jw-text`（`边界 / 浅滩` 两种）；与顶栏相交时由 `--jw-top` 自动下移 | 左侧 chip 区紧凑胶囊：短文案 `.jw-short`（`边界 / 浅滩`）+ 距离；`--jw-left / --jw-top / --jw-maxw` 由 `layoutHudReminders` 计算 |
| `#oxygen` | 潜水 / 上浮氧气条 | 左侧中部 | 同左（位置不变） |
| `#rotate-hint` | 竖屏提示「请把设备横过来」+ 「继续竖屏」（`body.allow-portrait`） | 不显示 | 仅 `@media (orientation: portrait)` 且 `body.touch:not(.allow-portrait)` 显示 |
| `#help` | 操作说明弹窗（开局自动弹出；H / Esc / `? 说明` 开关；模态） | 显示 `.help-keys` | 显示 `.help-touch`（`help-keys` 0×0 折叠） |
| `#look` | 开局选角色 | 共享 | 共享 |
| `#loading` | 加载遮罩 | 共享 | 共享 |
| `body.hud-hidden` | 清屏（截图模式）：只保留 `#btn-hide-hud` 原地切成半透明「显示界面」；`U` 也可切换 | 共享 | 共享 |

死代码清理记录：旧的 `#lockhint`（HTML / CSS / `hudLock`）已删——鼠标操作提示并入 `.keys`；旧的 `.pill / .pill-boost` 加速胶囊 CSS 已删；`placeInfoTip()` 已删（所有提醒统一由 `layoutHudReminders()` 排位）。

## 提醒栈与定位算法

`#prompt`（可操作，优先级最高）> `#toast`（动作反馈）> `#fac-tip`（被动名称）。`#jet-warn` 不进这个单槽竞争，单独常驻。

`layoutHudReminders()`（`main.js`）在 `topLayoutDirty` 为真时运行（提醒 / toast 变化、每 100 ms HUD tick、窗口尺寸变化）。桌面与触屏都运行：

1. **大地图打开时**（`.minimap-wrap.zoomed` / `body.map-open`）：清掉全部 `--jw-* / --pr-drop / --pr-shift / --toast-drop / --toast-shift / --tip-drop / --tip-shift` 与 `.suppressed`，提醒回到 CSS 默认位置（被地图面板盖住）。
2. **静态阻挡块**：收集可见的 `.topright`、`.chiprow`、`.brand`、`#backlib`、`.minimap-wrap`、`.map-zoom-ctl`、`#nav-hud` 矩形；若 `#jet-warn.on`：触屏定位到左侧 chip 区（`--jw-left` = 小地图 / 缩放胶囊右缘 + gap，`--jw-top` = chiprow 底边 + gap，`--jw-maxw` = min(`14.2--s`, 200px, 右上按钮左缘 − gap − left)）；桌面仍顶部居中，但与任何静态阻挡块相交时把 `--jw-top` 推到阻挡块底边 + gap。最后把 `#jet-warn` 自己的矩形也加入阻挡块。
3. **每个可见提醒**按优先级依次尝试：
   - **顶部居中**：`top` 从 CSS 基准（`env(safe-area-inset-top) + 0.9--s + --*-drop`）开始，与阻挡块水平相交就把 `top` 推到阻挡块底边 + `gap`（循环最多 8 次）。放得下（触屏底边 ≤ 33% 视高，桌面 ≤ 50%）就写 `--pr-drop / --toast-drop / --tip-drop`。
   - **左侧带**（居中会太低 / 太宽时）：左界 = 小地图列 / 缩放胶囊右缘，右界 = `.topright` 左缘；用 `max-width` 把该条收进带内，写 `--*-shift`（`transform: translate(calc(-50% + var(--*-shift, 0px)), …)`，桌面无变量 = 0px）。放得下（触屏第二条 ≤ 32% 视高，桌面 ≤ 46%）就写 `--*-drop`。
   - 放不下就给该条加 **`.suppressed`**（`opacity:0; visibility:hidden; pointer-events:none`，节点和 `.show/.on` 保留供翻译），并停止尝试更低优先级的提醒。最多显示两条。
   - 几何只读布局盒（`width/height` + `left = (vw − w) / 2`），不读过渡中的 `getBoundingClientRect().left`（提醒有 160–200 ms transform 过渡）。

## 桌面 vs 触屏差异对照表（刻意保留）

| 项目 | 桌面 | 触屏 |
|---|---|---|
| 品牌 `.brand` | 显示 | 隐藏 |
| 小地图位置 | 左下 + `目的地 L / 地图 F / + −` 按钮栏 | 左上 + 贴右缘单枚 `+ / −` 胶囊；无按钮栏 |
| `#mm-list` 目的地弹窗 | 有（L 键 / 按钮） | 1× 无（0×0 隐藏，L 无效；列表只在大地图侧栏） |
| 导航条 `#nav-hud` | 1× 在小地图上方；放大态在地图顶部；显示地名 + 距离 | 1× / 放大态都固定底部中央；只显示箭头 + 距离，整条可点取消 |
| 交互方式 | WASD + 鼠标拖动 + 滚轮 + `kbd` 键帽 | 左下摇杆 + 右下 `跳 / 互动`（无 `跑` 键，推到底自动奔跑）+ 拖动转视角；无 `kbd` |
| `.keys` 键位条 / `#lockhint` | `.keys` 一行（`max-width ≤ 900px` 隐藏）；`#lockhint` 已删 | `.keys` 隐藏 |
| `#prompt` | 顶部胶囊，显示 `E` 键帽 | 顶部胶囊，隐藏 `E` 键帽，整条可点 |
| `#toast` 文案 / 时长 | `.toast-long`，原时长 | `.toast-short`，≤3.5 s（出发类 3 s） |
| `#fac-tip` | 顶部胶囊，3.5 s 自动收起 | 同左（宽度更窄；竖屏排到顶栏下方） |
| `#jet-warn` | 顶部居中原句 | 左侧 chip 区紧凑短句胶囊 |
| `#infocard` | 顶部居中浮层 | 底部抽屉（`info-open` 时隐藏提醒 / 摇杆 / 动作键 / 导航条） |
| `#rotate-hint` | 无 | 竖屏显示 |
| `#help` 内容 | `.help-keys` | `.help-touch` |
| 摇杆 / 动作键抬升 | 无 | 平板横屏（`min-width:900px & min-height:600px`）`--ctl-lift: 4.8--s` |

## 新增 / 修改提示的检查清单

1. **文案进静态池**：在 `#prompt-text` 加 `.pr-i[data-pr]`（或在 `#toast` 加 `.toast-i[data-k]`），不要在 JS 拼整句；需要设施名 / 数值时用 `.pr-name` / `.toast-name` / `.toast-w` / `.toast-l` 值节点。
2. **长 / 短版本**：桌面完整句 + 触屏短句用 `.toast-long` / `.toast-short` 两个静态子节点（两边都写一份值节点）；不要用 `display:none` 隐藏另一份。
3. **提示时长**：prompt 统一 `PROMPT_MS = 3000`（换目标 / 模板重新计时）；toast 触屏时长进 `TOUCH_TOAST_MS` 或受 `TOUCH_TOAST_CAP_MS` 封顶；`fac-tip` 统一 `FAC_TIP_MS = 3500`。
4. **触屏文案**：不要出现键盘键名（`E` / `WASD` / `Shift` / `Space`），改成「点『互动』/ 推摇杆」；`#prompt kbd` 在触屏隐藏，但桌面仍显示。
5. **定位**：新提示若参与顶部提醒栈，加进 `layoutHudReminders()` 的 `cands`（带自己的 `--*-drop` / `--*-shift`）并写对应 CSS；CSS 基准位置用 `env(safe-area-inset-top) + --s * 0.9 + var(--*-drop, 0px)`；默认态与触屏都要能换行、`max-width` 限宽，不 `nowrap`。
6. **切换只切类**：静态文案切 `.on`，隐藏用 `opacity/visibility` / 折叠成 0×0；值节点只在内容变化时写 `textContent`。
7. **翻译后不挤爆**：英文变长时 prompt / toast / fac-tip / jet-warn 必须换行或由 `layoutHudReminders` 下移 / 进左侧带；改完按下面视口实测重叠。

## 验证方法

```bash
npm run check:games     # public/games 内联脚本 / *.js 语法
npm run type-check
npm run test:run
npm run build
npx playwright test     # 5510 被占时可用已有 127.0.0.1:5920 的 preview：build 后自定义 playwright config 覆盖 baseURL=http://127.0.0.1:5920/my-2048-cc/ 且 webServer:undefined
```

用本机 Chrome headless（`channel: 'chrome'`，不要 `npx playwright install`）在 **390（竖屏触屏，先点「继续竖屏」）/ 844（横屏触屏）/ 1280 / 1920（桌面）** 实测：`documentElement.scrollWidth === clientWidth`；`#prompt / #toast / #fac-tip / #jet-warn` 与 `.topright / .chiprow / .brand / .minimap-wrap / #nav-hud / .keys / #joy / .touch-actions / #infocard` 的 `getBoundingClientRect()` 两两不重叠；触发方式：`__park.debugToast(key)`、`__park.teleport(x,z)` 靠近设施 / 长椅、`__park.setMapZoom`、摩托艇边界 `__park` 航行；同时确认 `body.touch #prompt kbd` 在触屏 `display:none`、桌面可见，提示 3 s 后 `.show` 消失。

改完把实测数据（视口、元素、bbox、结论）补到本文件或 `docs/seabreeze.md`。

### 本轮实测（2026-12，Playwright `channel:'chrome'` headless，`--mute-audio`，5920 的旧 preview 曾混入别的构建，改用本 worktree 独立 preview 5931）

| 视口 | `scrollWidth/clientWidth` | 关键元素 bbox（px） | 结论 |
|---|---|---|---|
| 390×844 触屏竖屏（`allow-portrait`） | 390/390 | `#fac-tip` 107.9,232.9 174.2×44.1；`#jet-warn` 188.9,134.9 67.4×35；`#prompt` 151.1,159.2 87.9×44.1；静态 `topright` 55.8,10.2 320.6×91.4 / `chiprow` 155.9,104 143.7×27.2 / `minimap` 13.5,104 125.1×125.1 | 关键元素两两 0 重叠；`#prompt kbd` `display:none` |
| 844×390 触屏横屏 | 844/844 | `#prompt` 378.1,10.2 87.9×44.1；`#jet-warn` 188.9,40.8 67.4×35；toast 188.9,75.6 280.4×34.2；`#fac-tip` 触发时 3.5 s 自动收起；`#prompt kbd` `display:none` | 0 重叠，pageerror 0 |
| 1280×800 桌面 | 1280/1280 | `#prompt` 551.7,131 176.5×59.3（`kbd display:block`）；toast 284.2,184.7 711.6×45.3；`#jet-warn` 586.7,131.3 106.6×48.6（被推到顶栏下方）；`#fac-tip` 523.1,235.5 233.7×59.3 | 0 重叠，修复了 1280 下 `#jet-warn` 压右上按钮 |
| 1920×1080 桌面 | 1920/1920 | `#prompt` 867.1,14.4 185.7×62.4；toast 585.5,143 748.9×47.6；`#jet-warn` 903.9,86 112.1×51.2；`#fac-tip` 837.1,195.8 245.9×62.4 | 0 重叠 |
| 英文长文案压力（844 / 1280） | 844/844、1280/1280 | 长英文 prompt 在 844 换行到 317.2×67.3、1280 516.8×89.8；长 welcome toast 1280 820.8×68.9 | 换行不溢出、不挤出视口；844 第二条 toast 被单槽封顶 `.suppressed` |
