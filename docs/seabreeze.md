# 海风湾游乐园 3D（`public/games/seabreeze/`）

第三人称 3D 海滨游乐园自由漫游。独立页面、整页打开（入口是 `public/games/seabreeze/index.html`，`kind: 'iframe'`，自带 `#backlib` 返回游戏库）。**全园免费**：没有币/票/付费系统，所有设施、气球、小吃、沙滩饮料站的咖啡 / 鲜榨果汁直接互动即可（`game.coins / tickets` 仅为兼容旧自检 API 保留恒 0）。**吃吃喝喝没有任何增益**（不加速、不跳更高）：咖啡和果汁买完会摆到沙滩休憩区的小桌上，配着两张躺椅慢慢享用。

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` | HUD 结构（品牌 / 时段 / 设施胶囊与介绍卡 / 提示条 / toast 文案池 / 小地图 / 键盘提示 / 触屏控件 / 旋转引导 / 帮助 / 加载） |
| `css/style.css` | 单刻度响应式 HUD（全部尺寸走 `--s`） |
| `js/main.js` | 渲染器、输入（键盘 + 鼠标 + 触屏）、交互状态机、第三人称相机、HUD、`window.__park` 调试 API |
| `js/character.js` | 程序化人物、移动/跳跃/坐姿；`inp.mf/ms` 支持摇杆模拟量 |
| `js/park.js` `rides.js` `npc.js` `environment.js` `world.js` `textures.js` `audio.js` | 场景 / 设施 / 游客 / 环境 / 碰撞 / 贴图 / 程序化音频 |

## 操作

**桌面（键鼠）**

| 输入 | 动作 |
|---|---|
| `W A S D` / 方向键 | 相对镜头方向移动 |
| `Shift` | 奔跑（6.6 m/s，步行 3 m/s） |
| `Space` | 跳跃 |
| 鼠标左键 / 拖动 | 锁定指针（Esc 释放）或按住拖动转视角：向上拖仰望天空、向下拖俯视；乘坐时环视 |
| 滚轮 | 镜头拉近 / 拉远（2.4–14 m） |
| `单击画面里的设施` | 直接展开该设施介绍卡并 **pinned**（不会 8s 自动收起，点 × 关闭） |
| 小地图下方按钮栏 `目的地 L` / `地图 F` / `+ −` 或鼠标滚轮 | 地图面板两档切换：最小（角落小地图 + 按钮栏）↔ 最大（居中悬浮大地图 + 右侧园区导览侧边栏）；`地图 F` 与 `+` 等效 |
| `F` | 打开 / 收起园区导览大地图：1× → 放大并把焦点放到侧边栏列表（优先当前选中项，否则第一行），打开时先释放锁定的鼠标指针（`exitPointerLock()`）并清空按住的移动键；已放大 → 收起回 1×，焦点还给 `地图` 入口按钮 |
| `L` | 开关 1× 的「目的地」弹窗 `#mm-list`（同按钮，同步 `aria-expanded`）；大地图打开时把焦点移到侧边栏列表第一行 |
| `↑` `↓` `Home` `End`（地图打开时） | 在侧栏列表（放大）或 `#mm-list` 弹窗（1×）里移动焦点 / 高亮行（roving tabindex，只当前行 `tabIndex=0`）；**方向键此时不写入移动用的 `keys`，也不会驱动角色**，关闭地图后恢复 |
| `Enter`（地图打开时） | 激活当前高亮行：开始导航 / 已在导航的同一项再按一次取消；焦点就在按钮上时走原生点击，不会双触发 |
| `Esc` | 依次关闭：1× 目的地弹窗（焦点回 `#mm-list-btn`）→ 侧栏列表焦点（第一次 Esc 退出列表，地图仍开）→ 大地图（焦点回 `地图` 入口按钮）；不退出游戏、也不触发浏览器/游戏外的退出 |
| 小地图标记（鼠标悬停） | 桌面鼠标悬停标记：canvas 画奶油色高亮圈、`#map-tip` 显示设施名、光标变 `pointer`；移出 / 拖动时清除；触屏不依赖悬停（点按仍是导航） |
| 小地图标记 / 目的地图 / 侧边栏列表 | 开始步行导航：地图画沿步道的路线折线，导航条显示指向箭头 + 距离；到达自动结束。选中行同时加 `.on` 与 `aria-current="true"` |
| `E` | 互动：乘坐 / 下车、领气球 / 吃小吃 / 饮料站买咖啡或果汁（免费，饮品摆到沙滩休憩区小桌）、巡航时退出 |
| `N` / `C` / `M` / `H` / `R` | 时段三态 / 自动巡航 / 静音 / 说明 / 回入口（地图打开时 `N/C/M/H` 仍可用；`R` 与移动 / 奔跑 / 跳跃 / `E` 一起暂停） |
| `H` / 右上 `? 说明` / `Esc` | 打开 / 关闭操作说明弹窗（`#help`，`aria-expanded` 同步在 `#btn-help` 上）；`H` 或 `Esc` 都能关，焦点在「开始游玩」按钮上时 `Enter` 也可关 |

**操作说明是模态的**：`#help.show` 期间 `W A S D` / 方向键 / `Shift` / `Space` / `E` / `R` / `F` / `L` / `N` / `C` / `M` 全部不生效（打开瞬间清空 `keys`、待执行跳跃并释放指针锁），只有 `H` / `Esc` / `Tab` 与聚焦按钮的原生 `Enter`·`Space` 可用；关闭后恢复。

**地图打开期间（大地图 `body.map-open` 或 1× `#mm-list` 弹窗打开）**：`W A S D`、方向键（作为列表导航）、`Shift`、`Space`、`E`、`R` 被拦截且不写入 `keys`，角色不移动、不跳、不互动；打开瞬间清空 `keys` 与待执行跳跃，关掉后恢复（按住中的键需要重新按下）。`keydown` 里 `e.target` 为 `INPUT/TEXTAREA` 时忽略，`e.repeat` 不重复触发。

**手机 / 平板（横屏，`body.touch`）**

- 左下虚拟摇杆：移动（模拟量，推到底自动奔跑）；松手即停。
- 画面任意处拖动：转视角（向上拖仰望天空、向下拖俯视）；乘坐时环视。轻点（位移 < 10px）是"单击设施看介绍"（直接展开并 pinned）。
- 设施介绍不再自动常驻：首次走进设施半径只弹出单行小胶囊（ⓘ + 设施名 +「点开」，高 ≥ 44px），点它才展开（触屏从底部出抽屉，见下）。
- 右下动作键：`跑`（点按切换，再点取消）、`跳`、`互动`（乘坐/下车/领气球吃小吃/饮料站买咖啡果汁 → 摆到沙滩休憩区小桌/退出巡航）。有可互动目标时 `互动` 键金色脉冲、提示条也可直接点。
- 小地图：右侧 `+ / −` 按钮（44px）或双指捏合在两档间切换（角落小地图 ↔ 自带侧边栏的大地图）；「目的地」按钮 / 轻点地图标记 / 侧边栏列表开始导航，导航条箭头指路并显示实时距离。触屏 1× 布局仍是 `目的地 | + − | 导航条` 一行；桌面专属的 `地图 F` 按钮与 `kbd` 提示在 `body.touch` 下隐藏（`.map-bar` 用 `display: contents`，`+ −` 与目的地按钮仍绝对定位在 `.minimap-wrap` 上，位置与改版前逐像素一致）。
- 右上按钮：时段 / 巡航 / 声音 / 说明（触屏下隐藏 `kbd` 键位与 fps）。
- 竖屏时显示 `#rotate-hint`「请把设备横过来」，可点「继续竖屏」关闭（`body.allow-portrait`）。
- `body.touch` 由 `main.js` 判定：`(pointer: coarse)` 或 `(hover: none) && maxTouchPoints > 0`。
- 开局引导：加载遮罩移除后自动弹出 `#help` 操作说明（触屏显示「触屏操作」段，桌面显示键位表），点「开始游玩」或按 `Esc` / `H` 关闭；之后点右上「? 说明」或按 `H` 可再打开。

## 开局引导 / 操作说明弹窗（`#help`）

- **自动弹出**：`main.js` 的 boot 在 `#loading` 淡出并移除（`done` 后 900ms）时调用 `openHelp()`；`#help` 加 `.show`、`#btn-help` 置 `aria-expanded="true"`、清空 `keys`/`jumpQueued` 并释放指针锁、焦点自动落到「开始游玩」（触屏可滚动查看后点它）。`openHelp / closeHelp / toggleHelp` 是唯一出入口（`H`、`? 说明` 按钮、`开始游玩`、`Esc`、打开时的 `Enter`/`Space`）；关闭时若焦点还在弹窗内会 `blur()`。
- **模态**：`keydown` 第一段专门处理 `isHelpOpen()`，其余游戏键（移动/跳/E/R/F/L/N/C/M）在弹窗打开时不触发，`↑↓←→` / `Space` 不会滚动背后页面。
- **内容**（`index.html`）：顶部 `.help-lead` 说明「全部免费 + 之后按 H 或点右上 ? 说明再打开、Esc 关闭」；`.help-touch`（`body.touch` 显示）覆盖左下摇杆（推满奔跑）/ 右侧拖动（乘坐环视）/ 跑 / 跳 / 互动 / 提示条可点 / 设施介绍小胶囊（首次接近出现、点开展开、× 或 8 秒收起、轻点场景设施打开介绍卡）/ 小地图（目的地 | + − | 导航条、弹窗列表、两档放大、双指捏合）/ 右上按钮 / 横屏提示 / 外接键盘 F·L·↑↓·Enter·Esc；`.help-keys`（桌面显示）覆盖 WASD·方向键 / Shift/ Space / 鼠标左键·拖动（锁定指针 + Esc 释放 + 乘坐环视）/ 滚轮 / E（所有游乐设施免费可玩：摩天轮、过山车、跳楼机、大摆锤、旋转木马、碰碰车、摆渡船；气球、小吃、饮料站咖啡与果汁免费，饮品会摆到旁边沙滩休憩区的小桌）/ 设施介绍胶囊与点击查看 / 小地图按钮栏与悬停高亮 / F / L / ↑↓ Home End / Enter / Esc / N / C / M / R / H。两段都提到「H 或右上 ? 说明可再次打开」。
- **布局**：`.help-card` 是纵向 flex 列（`max-height: 88dvh; overflow: hidden`），内容在 `.help-scroll` 里独立滚动（`overflow-y:auto; touch-action: pan-y; overscroll-behavior: contain`），底部 `.help-foot` 固定不滚，「开始游玩」`#help-close` 在所有视口都留在卡片内且在视口内（触屏 `min-height: 3.9--s` ≥ 44px）；卡片宽 `min(44--s, 94vw)`，各视口无横向溢出。

## 响应式刻度

- 唯一刻度：`:root { --s: clamp(11.3px, 1.9vmin, 16px); --fs: calc(var(--s) * 1.5) }`。
  实测：手机横屏（vmin 375–412）= 11.3px，平板 1024×768 = 14.6px，1180×820 = 15.6px，桌面 1080p / 2K 封顶 16px。
- HUD 的 `font-size / padding / gap / 圆角 / 小地图 / 摇杆 / 按钮` 全部 `calc(var(--s) * n)`；CSS 里除发丝线（1–3px 边框）、阴影、`clamp` 端点外不写死 px。
- 触屏最小触摸目标 44px：`.btns button` 和 `#help-close` 的 `min-height: calc(var(--s) * 3.9)`，摇杆 11.5`--s`，动作键 4.2 / 4.8 / 5.8`--s`。
- 媒体查询只做布局开关：`@media (max-width: 900px)` 隐藏键盘提示；`@media (max-height: 520px)` 在触屏上隐藏时段 chip；`@media (orientation: portrait)` 显示横屏引导。
- 安全区：`viewport-fit=cover` + `env(safe-area-inset-*)` 用在 `#backlib`、小地图、chiprow、topright、摇杆、动作键、提示条、toast 上。
- 手势：`html, body { overscroll-behavior: none }`，`#scene / #joy / .tbtn { touch-action: none }`，帮助弹窗 `touch-action: pan-y` 仍可滚动。

### 触屏布局（`body.touch` 覆盖，不改尺寸只挪位置）

| 区域 | 桌面 | 触屏横屏 |
|---|---|---|
| 品牌 block | 左上 | 隐藏（让给返回入口 + 小地图） |
| 小地图 | 左下 | **左上**（返回入口下方；legend 隐藏） |
| 移动 | 键盘 | **左下** 虚拟摇杆 |
| 视角 | 鼠标 | 画面拖动（灵敏度 ×1.6） |
| 动作 | `Shift / Space / E` | **右下** 跑 / 跳 / 互动 |
| 时段 / 巡航 / 声音 / 说明 | 右上（带 `kbd`） | 右上（无 `kbd`，44px 高） |
| 提示条 | 底部 `[E] …` | 底部不带 `[E]`，可直接点 |

## 验证（改完必做）

`public/games/*` 是静态资源，`vue-tsc` 管不到；改完至少跑：

```bash
npm run check:games
npm run build
```

然后用 Playwright（本机 Chrome，`hasTouch: true` 模拟手机/平板）或 CDP 量数据，**不要靠看截图猜**：

1. 视口覆盖：手机横屏 844×390 / 667×375 / 732×412、平板 1024×768 / 1180×820、桌面 1440×900 / 1920×1080 / 2560×1440、竖屏 390×844。
2. 量 `documentElement.scrollWidth - clientWidth === 0`；HUD 各块 `getBoundingClientRect()` 都在视口内且互不重叠（joystick × minimap、joystick × actions、chiprow × topright、minimap × backlib、prompt × actions、胶囊 / 抽屉 × 其余 HUD 等）。
3. 量字号：`.chip` 手机 12.4px → 平板 16.05 / 17.14px → 1080p 17.6px（单调）；触屏控件均 ≥ 44px；`#keys`、`#lockhint`、`#fps` 在触屏隐藏，桌面显示。
4. 触控事件（CDP `Input.dispatchTouchEvent`）：推摇杆 → `player.distanceWalked` 增加、松手停止；拖动画面 → `state.camYaw` 变化；`跳` → `onGround=false`；`跑` → `__park.touch.sprint`；传送到摩天轮互动点 → 提示条出现、点提示条或 `互动` 键 → `state.mode === 'riding'`。
5. 竖屏触屏：`#rotate-hint` 覆盖视口；点「继续竖屏」后 `display:none`。
6. 桌面回归：`body.touch` 不出现，键盘 W 移动、Shift+W ≈ 6.6 m/s、鼠标拖动转视角、触屏控件不可见。
7. 地图快捷键与桌面体验（1366×768 / 1920×1080 / 2560×1440，Playwright `chromium.launch({ channel: 'chrome' })`）：
   - 快捷键：`F` 开/关大地图（`__park.mapOpen`、`body.map-open`、`.minimap-wrap.zoomed`），打开时焦点落在 `.map-dest`（选中项或第一行）、`aria-pressed` 同步；用 `Object.defineProperty(document, 'pointerLockElement', …)` + 桩 `exitPointerLock` 验证打开前指针锁被释放。`L` 开关 `#mm-list` 并同步 `aria-expanded`，打开后焦点在第一行 `.mm-item`；放大态 `L` 把焦点移到侧栏第一行。`↑↓/Home/End` 移动焦点（每张列表只有一个 `tabIndex=0`），`Enter` 选中并开始导航（`__park.nav.state.targetId`），同项再 `Enter` 取消；`Esc` 依次：关弹窗（焦点回 `#mm-list-btn`）→ 退出侧栏列表焦点 → 关大地图（焦点回 `#map-open-btn`）。`#map-close` 点击同样收起并还焦点。
   - 阻塞：地图打开时按住 `W`/`Shift+D`/`Space` 并点按 `E`、`R`，`__park.state.pos`、`distanceWalked`、`onGround`、`mode` 不变，`N` 仍能切时段；关闭后 `W` 与 `ArrowUp` 都能重新移动、`Space` 能跳。1× 弹窗打开时同样阻塞。
   - 悬停：`page.mouse.move` 到 `__park.map.facilityScreen(id)`，断言 `__park.mapHover === id`、`#map-tip` 文本 = 设施名且在视口内、`getComputedStyle(#minimap).cursor === 'pointer'`、canvas `toDataURL()` 前后不同（画了高亮圈）；移开后三者清零，点击标记仍走 `hitTestMapTarget` 开始导航。触屏轻点标记不产生 hover / tip。
   - 布局：1× 按钮栏（目的地 / 地图 / + / −）同一行贴在地图下方；放大态 rect 断言 `.minimap-wrap`、`#minimap`、`.map-side`、`#map-close`（在 `.map-side-head` 内）、`#map-zoom-in/out`（在画布内左下）、`#nav-hud`（在地图顶部、不压侧栏和缩放键）、`.keys`、`.topright` 都在视口内且互不重叠；`documentElement.scrollWidth === clientWidth`；`body.map-open` 时 `.brand/.chiprow/.topright/.keys` 的 opacity ≤ 0.3。
   - 触屏回归（`hasTouch: true`，844×390 / 667×375 / 1024×768）：`body.touch`、无横向溢出、`#map-open-btn` 隐藏、`目的地 | + − | 导航条` 一行不重叠、触控目标 ≥44px、CDP 触摸推摇杆角色移动、点目的地开弹窗（行 ≥44px）、点行导航、点 `+` 放大后 `body.map-open` 且 `#map-close` ≥44px、摇杆/动作键仍可见、点 `#map-close` 收起。
   - 其它回归：`N` 时段、`C` 巡航、`M` 静音、`H` 说明、场景滚轮改 `camDist`、小地图滚轮两档切换（放大后地图移到居中，要先移到新位置再滚）、鼠标拖动改 `camYaw`（拖完记得 `exitPointerLock()` 再继续测指针命中）、`R` 回入口、`E` 登上摩天轮。
8. 开局引导（844×390 / 667×375 / 1024×768 触屏 + 390×844 竖屏触屏 + 1366×768 / 1440×900 / 1920×1080 桌面，脚本 `.agents/taskc/sb-help.mjs` 的思路）：
   - 首次加载后等 `#help.show`（约 1.3s，loading 移除之后），断言 `__park.helpOpen === true`、`#btn-help[aria-expanded=true]`、焦点在 `#help-close`、loading 已移除、无横向溢出；竖屏触屏要先点 `#rotate-dismiss`（`#rotate-hint` z-index 60 在说明之上）。
   - 布局：`.help-card` 与 `#help-close` 的 rect 都在视口内且在卡片内（按钮固定在 `.help-foot` 不随内容滚动），触屏按钮高 ≥44px；`.help-scroll` `overflow-y:auto` 且 `scrollTop` 能滚到底、`#help-close` 的 y 不动；卡片 `scrollWidth <= clientWidth`。
   - 内容：桌面 `.help-keys` 可见 / `.help-touch` 隐藏，触屏相反；文本包含全部要点（桌面 35 词、触屏 29 词 / 含 F·L·Enter·Esc、8 类设施名、气球小吃与饮料站、胶囊、摇杆、双指捏合、横屏、外接键盘）。
   - 模态：弹窗打开时按 W / F / C / E 不移动、不开地图、不进巡航；关掉后 W 能走。关闭途径：点「开始游玩」、`H` 开/关、`Esc` 关、点 `? 说明` 再开、焦点在按钮上按 `Enter` 关。

`window.__park.touch` 暴露 `{ isTouch, joy: { active, nx, ny, mag }, sprint }`，`__park.state` 原有字段不变。

## 小地图缩放 + 侧边栏说明

- **放大的是显示区域（面板尺寸）**，不是固定小方块里放大内容：`.minimap-wrap` 上设 CSS 变量 `--mz`，`#minimap` 的 CSS 宽高 = `calc(var(--s) * var(--map-k) * var(--mz))`（`--map-k`：桌面 12.6 / 触屏 9.8），面板盒子随内容撑开；`width/height` 与面板 `left/top` 有 150–180ms 过渡（双指捏合时 `body.map-pinching` 关掉过渡）。
- 倍率只有两档：`1×`（角落小地图）和 `mapZoomMax()`：
  - 高度上限 `vh * 0.9` 减面板 padding/border；宽度上限 `vw * 0.94` 再减侧边栏 17`--s` + flex gap 0.7`--s` + 分隔线 padding 0.7`--s` + 1px；取较小值 ÷ 1× 画布宽，上限 6×。桌面 1440×900 约 3.9×（786px）、平板 1024×768 约 4.7×（669px）、手机 844×390 约 3.0×（333px）、667×375 约 2.9×（320px）。
  `setMapZoom(z)` 以 `(1+max)/2` 为界吸附到两档；`+` 直接到最大、`−` 直接回最小，到档后按钮 `disabled`；滚轮上/下、双指张开/捏合也只是在两档间切换（捏合按相邻两次距离比 ±12% 触发）；`resize` 重新吸附。
- **放大时的侧边栏** `.map-side`（默认 `display:none`，`.zoomed` 时显示，左侧有 1px 分隔线）：宽度 17`--s`，高度 = 地图画布高度（`height: calc(var(--s) * var(--map-k) * var(--mz))`，否则列表会把面板撑成长条并跑到屏幕外——踩过）。结构：标题 + 图例 → **设施信息卡**（未选时提示，选中后显示名称/英文名/描述/实时距离/「关闭」按钮）→ **设施列表**（按 游乐设施 / 地标 / 服务 / 摊位 分组，由 `ctx.facilities` 动态生成共 33 项（含海风饮料站、沙滩休憩区），`overflow-y:auto` 内部滚动，右侧显示距离）。
- **步行导航（`js/mapnav.js`）**：
  - `mapnav.js` 是纯函数模块（不依赖 DOM/Three，可 Node 直接 import）：`mapXY / mapToClient / clientToBacking / clientToMapWorld` 投影；`buildRoute(px,pz,tx,tz)` 在人工步道图（主街 / 喷泉环 / 步道 / 栈道 / 沙滩 / 码头 / 机械区环路 + 各设施入口）上 Dijkstra 寻路；`buildNavTargets(facilities, interactables)` 生成 32 个导航目标（去掉 `zone` 远景地标；有互动锚点的设施用锚点作终点，其余用手工入口 `NAV_OVERRIDES`，饮料站 `drinks → (56.8, 16)`、休憩区 `rest → (63.8, 5)` 为手工入口）。
  - 选中方式：点大地图/小地图上的设施标记（`hitTestMapTarget`，22 CSS px 内取最近）、点 1× 小地图下方「目的地」按钮弹出 `#mm-list` 列表、或放大后点侧边栏列表项（两套列表共用 `navTargets`，都调 `selectDestination(id)` / `toggleDestination(id)`）。再点已选中的侧边栏项、`#nav-cancel ×`、`#map-nav-clear`（结束导航）都会取消。
  - 导航条 `#nav-hud`（箭头 + 名称 + 距离 + ×）：1× 时在桌面浮在小地图上方、触屏排在角落小地图右侧一行（`目的地 | + − | 导航条`）；放大后浮在大地图顶部居中。**箭头指向**：不用最近的图节点（它在玩家走过节点后还在身后，会导致箭头来回指——踩过），而是 `lookaheadPoint()` 沿「玩家 → 路点」折线取前方 6m 处作为目标（`nav.nextX/nextZ`）；`trimRouteFrom()` 先把在玩家身后、绕路才经过的前导节点剪掉；方位相对**真实相机视线**（`camera.getWorldDirection` 的水平分量，不是 `cam.yaw`），右向量 = `(-fz, fx)`，`atan2(R·V, F·V)` 得 0° 正前、+90° 向右（顺时针，匹配 CSS `rotate()`）。`updateNav()` 在 10Hz HUD tick 里跑：每 0.9s 或离开上次起点 2.5m 重算 `buildRoute`，剪掉 2.2m 内已走过的路点，步行模式下进入 `arriveR` 自动 `completeNav()`（toast「已到达」）。
  - 绘制：`drawMinimap` 在玩家与路点/终点间画金色实线折线（深色描边 + `#f2b84b`，宽 6.8/12.8 × `k`），目标设施点加脉冲描边、终点画珊瑚色圆点 + 脉冲环；**只有导航激活时才有动画**。
  - 侧边栏信息卡与导航共用 `nav.target`：放大时显示所选设施的英文名 / 描述 / 实时距离 /「结束导航」。
- 地图画布保持纯图形：底图只画区域/道路/地标色点，**不写任何汉字**（`drawParkMap` 的 `dot()` 只画圆、不画字；地标名在侧边栏），**不画游客点**（`drawMinimap` 无 crowd dots）和**树木提示点**（`drawParkMap` 已删 trees hint），避免小地图显得乱。
- 小地图上**不画可互动的脉冲光圈**（曾在 `ctx.interactables` 处画过 7 个一直扩散的黄圈，用户反馈太乱已删）；图例只留 设施 / 摊位 / 地标，互动提示由世界里的 `#prompt` 和 `互动` 键负责。
- 交互：`#minimap` 设 `pointer-events:auto; touch-action:none`，`wheel` 阻止冒泡（不带动镜头缩放）；Pointer Events 跟踪多指与位移，单指轻点（位移 <10px 且未捏合）用于点选标记。放大时缩放按钮挪到地图左下角（`.minimap-wrap.zoomed .map-zoom-ctl`，距左/下 0.6`--s`），远离右侧侧边栏；放大时「目的地」弹窗按钮和 `#mm-list` 隐藏（侧边栏列表接替）。触屏 1× 时 `目的地` 按钮（`min-width: 5.9--s; max-width: 9.2--s`，英文可换行）、`+ / −`（`10.4--s` 起）和导航条（`19.4--s` 起，宽 20`--s`）排在角落小地图右侧一行；屏幕宽 ≤560px 时导航条改排到小地图下方（避免右溢出）；导航条/侧边栏的距离拆成「数字值节点 + 静态 m 单位」。
- 调试：`__park.mapZoom / mapZoomMax / setMapZoom(z)`、`__park.map.{state, worldToScreen, screenToWorld, facilityScreen, targetScreen}`、`__park.nav.{state, targets(), select(id), cancel()}`；另保留 `selectedFacility / selectFacility(id) / clearSelection() / destScreenPos(id) / facilityScreenPos(id) / pickDestAt / pickFacilityAt(cx, cy)`。`__park.state` 新增 `infoCard`（展开中的设施名）、`infoPinned`、`facilityTip`（胶囊显示中的设施名）；`body` 上会有 `mm-list-open / navigating / info-open / map-zoomed` 状态 class。

## 设施介绍：小胶囊 + 展开卡（不再常驻挡视线）

- **旧行为**：每 0.1s 取最近设施直接常驻显示 `#infocard`（触屏在 844×390 下压住视野）；点画面设施强制显示 7s。
- **新流程**（`main.js` 的 `updateInfoTick` / `showInfo` / `hideInfo` / `syncInfoUi`）：
  1. **胶囊 `#fac-tip`**：仅 `game.mode === 'walk'` 且首次进入某设施 `f.r` 半径时出现一次（ⓘ + 设施名 +「点开」，`min-height: calc(var(--s)*3.9)` → 手机 44px）。同一设施在当前进入期间只提示一次；离开到 **1.25× 半径**外后重新武装。乘坐 / 巡航、导航中、放大地图打开、目的地列表打开时都不自动弹胶囊（条件在 `infoAllowed()`；离开这些状态时若仍在半径内会补弹一次）。
  2. **点击胶囊** → 展开全文 `#infocard`（`showInfo(fac, false)`）：桌面为顶部居中卡片（`top: 12--s`，避开品牌 / chips / 右上按钮），触屏为底部抽屉（`left/right/bottom: 0`、`max-height: 38dvh`、`overflow-y: auto`、贴 `safe-area-inset-bottom`、关闭按钮 `3.9--s` = 44px）。8 秒无操作自动收起；在卡片内 `pointerdown / pointermove / wheel / touchstart / scroll` 会重置 8s 计时（`infoNote.until`）。
  3. **点画面里的设施**（`pickFacilityAt`，鼠标点击或触屏轻点）→ 直接展开并 **pinned**（`infoNote.pinned = true`，不自动收起，只能点 × 关闭）。
  4. 关闭：`#info-close`（×）或自动收起。进入乘坐 / 巡航时自动收起。胶囊展开过一次后本设施本次进入不再弹（`tipDone`）。
- **触屏避让**：抽屉展开时 `body.info-open`，CSS 把 `#joy`、`.touch-actions`、`#prompt`、`#toast` 设成 `opacity:0; visibility:hidden; pointer-events:none`（不是 `display:none`，保留翻译可达）；桌面卡片与 chips、右上按钮、小地图、导航条、prompt、toast、keys 也不相交。胶囊在触屏放在底部 `16.5--s`（高于 prompt + toast 堆叠，低于摇杆顶），桌面在 `top: 12--s` 居中。
- 几何验证（Playwright 量 rect）：844×390 / 667×375 / 1024×768（触屏 + 桌面）/ 1440×900 / 1920×1080 下，胶囊与卡片均不与 chips、右上按钮、小地图、导航条、prompt、actions、toast、keys 重叠。

## 浏览器翻译兼容（英译 / 多语言）

- **原则**：翻译器只翻「稳定下来的文本节点」。任何 JS 反复整句重写都会把译文冲回中文；`display:none` 的文本会被跳过。因此会变的文本要么拆成「标签写一次 + 值节点」，要么做成静态节点池只切 class。
- **静态节点池**（隐藏项不用 `display:none`，用 `position:absolute; opacity:0; visibility:hidden`；`.on` 回到文档流）：
  - `#zone`：15 个 `.zone-i`（对应 `zoneName()` 的全部返回），`zoneIdxByText` 查表后只 `classList.toggle('on')`。
  - `#timeofday`：3 个 `.time-i`，`setTime()` 只切 `.on`。
  - `#prompt-text`：15 个 `.pr-i` 模板（balloon / snack / coffee / juice / ferris / coaster / drop / carousel / ferry + 触屏 / 桌面乘坐 + 巡航）；乘坐态设施名是独立的 `.pr-name` 值节点，只在设施变化时写入。
  - `#toast`：每个固定文案一个 `.toast-i[data-k]`（自带气泡样式），`toast(key, ms, {name})` 只加 `.on`；`exit / nav-cancel / nav-arrive` 的设施名是独立的 `.toast-name` 值节点。中文原文逐字保留。
  - `#info-kind`：4 个 `.kind-i`（游乐设施 / 摊位 / 服务 / 地标），`showInfo()` 只切 `.on`；`#info-en` 只写英文名本身（不再拼「类别 · 英文名」）。
  - `#btn-mute`：`.mute-lbl > .mute-i[data-m=off|on]` 两个静态文案，`refreshMute()` 只切按钮 `.off`（不再 `textContent=''` 重建）。
  - `#fps` 只写 `#fps-num`（原 `#boost`「加速 N 秒」pill 已随增益一起删除）；`#map-zoom-badge` 只写数字；所有距离（导航条 / 侧边栏 / 列表）都是「数字节点 + 静态单位 ` m`」。
- **弹窗可被翻译**：`#help`、`#rotate-hint`、`.map-side`、`#mm-list`、`#nav-hud`、`.map-nav-empty/.map-nav-active`、`#fac-tip`、`#infocard`、`#toast` 模板从 `display:none` 改为 `opacity:0; visibility:hidden; pointer-events:none`（`.show/.open/.on` 恢复；`.map-side` 未放大时收成 `width:0; height:0; overflow:hidden` 不占布局；`.help-touch/.help-keys` 隐藏的一方收成 0×0、`opacity:0`、不覆盖 `visibility`，由 `#help` 自身门控，永不拦截点击）。短屏隐藏 `#timeofday` 也改成 0×0 透明而非 `display:none`。
- **CSS 去中文字形病灶**：
  - 去掉长文本上的 `white-space:nowrap` / `text-overflow:ellipsis`：`#prompt-text`（现在可换行，`#prompt` 有 `max-width: min(54--s, 86vw)`）、`.map-dest-name`、`.mm-item-name`、`.nav-text b`、`#zone`、`.chip-time`、`#lockhint`；去掉 `.nav-text b` 的 `max-width: 11.5--s` 截断、`body.touch #zone` 的 ellipsis。
  - 标签 + 数值改 grid（`minmax(0,1fr) auto`）：`.map-dest`、`.mm-item`、`.nav-text`；名称列 `overflow-wrap:anywhere`，数值列 `justify-self:end; white-space:nowrap`，英译变长也不会把距离挤出视口。
  - `letter-spacing` 收到 ≤0.04em：`brand-sub`(.18→.04) / `chip-time`(.06→.03) / `map-dest-group`(.08→.04) / `#info-en`(.06→.02) / `#backlib`(.06→.04) / `map-side-head h3`(.06→.04) / `minimap-cap`(.06→.04) / `load-card h1`(.1→.06)（均为短标题；长文本更小）。
  - `#prompt kbd` 右侧留白从 3.2`--s` 收到 1.2`--s`（虚线位置 `3.25--s` 跟着收），英文长句下不再空一大洞；`#toast` 圆角从 `999px` 改 `--r-lg`，多行英文不再畸形；`.help-grid` 列改 `minmax(0, 13.5--s) minmax(0, 1fr)`，`kbd` 可换行；`.help-touch/.help-keys/.help-route` 加 `overflow-wrap:anywhere`。
  - 窄竖屏（390×844，`allow-portrait` 时才可达）：放大后侧边栏地图很小，`.map-side` 改整列纵向滚动（`@media (orientation: portrait)`），避免卡片被裁掉；`@media (max-width:560px)` 把触屏导航条排到小地图下方。
- **验收**：模拟翻译探针（TreeWalker 把真实英文写进文本节点，视口 390 触屏 / 844×390 / 667×375 / 768×1024 / 1024×768 触屏+桌面 / 1440×900 / 1920×1080，状态：默认、帮助打开、胶囊+prompt+toast、卡片展开、放大地图+导航、长名导航、目的地列表、1× 导航、取消 toast、乘坐提示）横溢 / 逐元素出视口 / 文本截断问题数均为 **0**；再触发走一步、按 N / M、切区域、开始 / 取消导航、买咖啡 / 果汁摆桌、进入设施展开卡片等 JS 更新后，`#zone / #timeofday / mute / prompt 模板 / toast 模板 / info 类别 / 侧栏分组 / End Navigation` 等标签仍是英文（动态设施名按设计只在切换时写一次）。

## 被裁 / 截断文本修复清单

- `#zone`（触屏 `max-width:12--s` + ellipsis nowrap）：长区域名如「机械游乐区 · 怒海狂涛」被截成半截 → 去掉 ellipsis，允许在 chip 内换行（chip 高度自适应）。
- `.nav-text b`（`max-width:11.5--s` + ellipsis nowrap）：长设施名被截断 → 去掉宽度上限与 ellipsis，允许换行；距离列独立成 `auto` 列不被挤压。
- `.map-dest-name` / `.mm-item-name`（ellipsis nowrap）：改为可换行 + `overflow-wrap:anywhere`，行高 1.3，grid 三列对齐（圆点 / 名称 / 距离）。
- `.mm-btn-text`（触屏按钮固定宽 5.9--s + 高 3.9--s）：「目的地」英译成 Destinations 会被裁 / 压到缩放按钮 → 按钮改为 `width:auto; min-width:5.9--s; max-width:9.2--s; height:auto; min-height:3.9--s`，文本可换行；缩放按钮与导航条起点相应右移（10.4--s / 19.4--s）腾位。
- `#prompt-text`（nowrap）：英译长句横向溢出 → 允许换行 + `#prompt` 限宽；kbd 右侧留白收紧。
- `#toast`：长英文换行时 `border-radius:999px` 畸形 → 改 `--r-lg`；每条 toast 独立气泡，宽度由自身内容决定。
- `.help-grid`（固定首列 13.5--s）：`kbd` 内英文/长词挤出列宽 → `minmax(0, …)` 列 + `kbd { max-width:100%; white-space:normal }` + `overflow-wrap:anywhere`。
- `#lockhint`（nowrap）：英文提示超宽 → 限宽 `90vw` + 居中换行。
- `.map-side` 竖屏放大：侧栏高度等于很小的地图高度导致导航卡被 `overflow:hidden` 裁掉 → 竖屏下整列滚动、列表不再内嵌滚动。
- `.nav-text` / `.map-nav-title` / `#info-name` / `#info-desc` / 各列表项补 `overflow-wrap:anywhere`，避免长英文单词撑破容器。
- 探针口径（Playwright，多视口 + 多状态，中英文各跑一遍）：`documentElement/body` 横向溢出、元素自身 `scrollWidth/scrollHeight > clientWidth/clientHeight`（滚动容器只允许纵向滚动）、`text-overflow:ellipsis` 截断、逐文本节点 `Range.getClientRects()` 行框被最近 overflow 容器或视口裁切、逐元素出视口；中英文所有状态问题数均为 0。

## 3D 招牌 / 牌匾 / 导航牌文字（canvas 贴图统一修复）

HUD 是 DOM 文本；3D 世界里的匾额、摊位招牌、站牌、导航牌是 **canvas 贴图**（`SignAtlas` + 公园导览图板），走的是另一条路径，字体像素不是文本，翻译器也不碰。之前 `SignAtlas.add()` 把所有牌子硬编码成 `900 72px`（无副标题 86px）居中绘制、`512×128` 逻辑画布不量宽，副标题 `y=104` 直接压在边框 / 摊位屋顶压条上，导致：

- 「海风之眼 · 摩天轮」「怒海狂涛 · 过山车」等 9 字以上中文左右被裁（「海」「轮」「车」只露一半）；
- 摊位招牌的中文下面那行英文（`COTTON CANDY` 等）下半截被檐口 trim 挡住 `只能看见上半部分`；
- 导航牌（`signpost`）只有中文，没有英文副标题。

**统一方案（不再逐个打补丁）**：

- `textures.js` 新增并导出 `drawSignText(ctx, opts)` + `SIGN_SAFE = { x0:44, y0:24, x1:468, y1:100 }`（逻辑 512×128 画布里的安全内容框，避开外/内描边、角点与摊位屋顶 trim 会遮盖的底部 ~17% 区域）。
  - 每行先用 `measureText()` 量宽/量高（`actualBoundingBoxAscent/Descent`），超宽/超高就自动缩小字号（先宽度拟合 → 再两行一起做高度拟合 → 再宽度校正，最多 4 轮），不再硬编码宽度让字被裁；
  - `textBaseline='middle'`，按实际字形度量在安全框内垂直居中堆叠「中文主标题 + 英文副标题」，主/副标题各自连带 +5 阴影都留在安全框内；
  - 每次绘制记一条审计：`{ label, text, sub, hasSub, canvasW, canvasH, box, main:{size,x0,x1,y0,y1,width,height}, subLine, totalHeight }`，汇总在 `signTextAudit`（`main.js` 通过 `window.__park.signAudit` 暴露）。
- `SignAtlas.add()` 的所有牌（正门匾额、摊位招牌、价签、设施招牌、站牌、导览牌、操作间、码头/沙滩/灯塔牌等 87 块）全部改走 `drawSignText`，逻辑画布仍是 512×128 → 单格 384×96（×0.75），UV 不变。
- `park.js`：
  - `signpost()` 的每一块指引牌自动补英文第二行：`SIGNPOST_EN` 精确表（全部 25 条：主街/游客中心/海滨栈道/机械游乐区/中央花园/海滨沙滩/市集/摩天轮/灯塔/喷泉广场/过山车/沙滩/金湾沙滩/冲浪铺/海滨舞台/沙滩入口/栈桥/码头/怒海狂涛/碰碰车/海风之眼 + 方向箭头）＋ token 兜底翻译；所有 `signpost(...)` 调用点不用再单独改，保证导航牌 100% 双语；
  - 「免费入园」牌补 `sub: 'FREE ENTRY'`；
  - 公园导览图板（`makeParkMapTexture`，768×640）也改走 `drawSignText`（主标题 `海风湾游乐园 导览图` + `SEA BREEZE BAY · PARK MAP`，安全框 `[30,10]-[738,94]`）。
- `rides.js`：摩天轮「操作间」牌补 `sub: 'CONTROL ROOM'`（其余设施牌原本已有英文副标题）。
- 价签（`¥8` 等）没有中文、保持无副标题；`#minimap` 画布上的指北 `N` 是单字母装饰，不走贴图排版。

**验收（Playwright 审计脚本 + 截图）**：

- `__park.signAudit` 共 **91** 条（90 块 atlas 牌 + 1 块导览图板；G 组新增饮料站招牌 + 咖啡 / 鲜榨果汁两块菜单牌）：逐条断言
  1. 主标题与副标题字形框都在 `box` 安全框内（容差 0.5）；
  2. 字形框 + 5px 阴影距画布四边 ≥ 4 逻辑 px（实际 atlas 左右 44 / 上下 24–28、导览图 ≥ 10）；
  3. 所有含中文的主标题都有非空副标题且副标题含拉丁字母（`noSubCjk=[]`、`noLatinSub=[]`）；
  4. 最小/最大字号：主标题 36–86（atlas 最小 45.43 是 11 字的「怒海狂涛 · 过山车 →」），副标题最小 15.48。
  审计 `fails=[]`、`pageErrors=[]`。
- 截图（保留在 `.agents/shots/`）：`seabreeze-fixed-gate.png`、`seabreeze-fixed-ferris.png`、`seabreeze-fixed-coaster.png`、`seabreeze-fixed-stall-west.png`、`seabreeze-fixed-stall-east.png`、`seabreeze-fixed-signpost.png`、`seabreeze-atlas-fixed.png`（修复前对照：`seabreeze-sign-*.png` / `seabreeze-atlas.png`）。肉眼核对：摩天轮「海风之眼 · 摩天轮」完整居中、英文完整；摊位英文 `COTTON CANDY` 完整露出不再被 trim 切半；导航牌三块都是中文 + 英文小字；过山车立牌「怒海狂涛 · 过山车」完整。
- 回归：`npm run check:games`、`npm run build` 通过；HUD / 翻译探针不受影响（只动了 canvas 贴图绘制与 signpost 文本数据）。

**以后加新招牌**：只写 `B.sign('中文主标题', { bg, fg, accent, sub: 'ENGLISH SUBTITLE' }, w, h, x, y, z, ry)` 即可——字号自动适配安全框，不要自己 `fillText`；导航牌新文案记得在 `SIGNPOST_EN` 补一条（否则 fallback 仍可能残留中文，审计脚本会抓出来）。

## 设施可玩性（8 个设施全部可乘 + 常驻动画）

- **7 个可乘设施**：摩天轮 `ferris`、过山车 `coaster`、跳楼机 `drop`、大摆锤 `pendulum`、旋转木马 `carousel`、碰碰车 `bumper`、摆渡船 `ferry`。每个 ride 都实现 `board() / canExit() / exit() / update(dt,t) / camera(pos,look)`，并在 `interactables` 里有一个互动锚点（`main.js` 的 `tryInteract` 通过 `rides[it.id]` 派发，提示条按 `RIDE_GET_OFF` 表显示「下木马 / 下摆锤 / 下碰碰车」）。
- **大摆锤 `pendulum`**（`-78, 52`，A 字支架 31m / 臂长 22m）：吊舱 12 个座位（`makeSeat` 挂 `gond`），乘坐取南侧 3 号座；环境摆幅 ±62°（`amp = 1.08`），乘坐时 `amp` 平滑升到 1.38（±79°），频率不变（`sin(t*0.78)`；只改振幅不改频率，避免相位跳变）。乘坐 60s 自动 `done`，也可随时按 E 下车；`exit()` 回南侧门洞外 `(PX, PZ+7.0)`（围栏缺口 ±2.4、拱门柱在 ±3.0，不在碰撞体内），互动点 `(-78, 59.0) r 3.0`。相机在围栏外南侧随摆锤按 0.5 倍跟摆，视线越过入口拱门（实测拱门上方最小净空 ≈1.1m）。
- **碰碰车 `bumper`**（`-104, -2`，大棚 17.6×11.6m）：`cars[0]` 作为载人车，座位挂在车身上（y≈1.04）；乘坐时该车自动巡游（4.6m/s，慢摆动转向 + 撞大棚四壁/其他车反弹，`BX 7.5 / BZ 4.5` 内），其余 7 辆保持环境巡游。乘坐 25s 自动 `done`，也可按 E 提前下车；`exit()` 回南侧围栏外 `(PX, PZ+8.5)`，互动点 `(-104, 5.2) r 3.2`。场内追尾相机固定高度 2.9m（大棚梁底约 4.4m，不穿顶），水平位置夹在 `PX±8 / PZ±4.7`。
- **常驻 update**：`rides.list` 现含 `[ferris, coaster, drop, carousel, pendulum, bumper, ferry, lighthouseBeam]`（除灯塔光束外的 7 个设施），不乘坐时也会转：摩天轮 66s 一圈、旋转木马 0.42 rad/s、大摆锤环境摆动、摆渡船泊位起伏、碰碰车 8 辆环境巡游。**`main.js` 主循环的 `rides.list` 循环会跳过 `game.activeRide`** —— 乘坐中的 ride 已由 `game.activeRide.update` 步进一次，不跳过会同一帧双步进（摩天轮 / 摆渡船 = 速度翻倍，过山车 / 跳楼机推进两次）。改这里时两边要一起看。
- **音频**：`audio.rideStart` 给 `pendulum`（三音下行的摆锤启动音）和 `bumper`（两声上滑方波）各补了启动音，全部走 `sfx` 总线（不直连 destination）。
- 16 个摊位里只有「气球小铺」「海风小吃」有互动锚点（其余纯装饰、不互动）；「海风饮料站」的咖啡 / 果汁是两个独立互动点（见下节）。

## 跳楼机运动与相机（`rides.drop`）

时间线（`t` 为乘坐后的秒数）：

| 段 | 时间 | 运动 |
|---|---|---|
| 待机 | 0–0.9s | 停在站台 `Y0 = 1.05` |
| 提升 | 0.9–5.4s | `smooth()` 缓动升到 `YTOP = 33.2` |
| 顶部停留 | 5.4–7.3s | 停在 33.2 |
| 自由落体 | 7.3–`T_LAND`（≈8.95s） | `y = YTOP - ½·21·(t-7.3)²`，单调下降，落到底部 `YLAND = 4.6` |
| 触底减震 | `T_LAND`–`T_LAND+0.15s` 起 | **单次**阻尼压缩 `YLAND - 0.3·u·e^(1-u)`（`u=(t-T_LAND)/0.12`）：0 → 下沉 0.3m → 回 0，无周期弹跳；缓降在 `T_LAND+0.15s` 开始，持续 2.4s 回 `Y0` |
| 结束 | ≈11.5s | 回站台，`done = true` 自动下车 |

- 旧实现（已删，别改回去）：触底后在 4.6m 静止 0.55s，再 `4.6 + 9·e^(-3.2tt)·|sin(8.5tt)|` 周期弹跳（振幅 9m、8.5rad/s 尖角反向 = 约 1.35Hz 的抖动），再加上相机在 t≈7.45s 从环绕机位**切到**固定机位（下坠中段水平阶跃约 7m 甩镜），座椅 y 直进相机、`smooth=12` 压不住 → 用户反馈「下降之后明显抖动」。
- 相机现在**全程同一套机位**（南侧 `TX+2.0`、`TZ+9.0`，带 `sin(t*0.22)*0.5` 轻微横摆），没有切点；垂直跟随由 `ride.update` 里的 `camY` 做：提升段 1:1 跟随，自由落体 + 落地段 `soft = YTOP - 0.66·(YTOP - y)`（0.66 倍跟随）经 `exp(-9dt)` 平滑，落地后 2.0s 内权重线性回落到 1:1，缓降段重新跟住车。`main.js` 对 drop 的相机 `smooth` 由 12 提到 14。
- 实测（Playwright 逐帧）：自由落体 220 帧 y 单调下降；触底后方向反向 2 次、最大下沉 0.300m、回弹幅度（相对局部最低点）0.101m；相机主体段水平每帧最大位移 0.0009m、垂直每帧最大 0.159m、垂直二阶差最大 0.022m/帧²（落地窗口 0.139m/帧²，约为旧弹跳段座椅速度 76m/s 的量级以下）。整程约 11.5s 自动结束回 `walk`。
- 音频：风噪窗口对齐 `7.25s–T_LAND+0.1s`（峰值在 8.15s 附近），`audio.js` 里 `DROP_FALL_T / DROP_LAND_T` 常量需与 `rides.js` 的 `T_FALL / T_LAND` 保持一致；`tNow` 越过 `DROP_LAND_T` 时在 `sfx` 总线上补一次低频落地音（sine 96→38Hz + 低通噪声，不直连 destination）。

- 桌面 1× 小地图控件：`<div class="map-bar">` 包住 `#mm-list-btn`（`目的地` + `kbd L`）、`#map-open-btn`（`地图` + `kbd F`，`aria-keyshortcuts="F"`）、`.map-zoom-ctl`（`+ −`，桌面改为行内圆形按钮，宽高 2.5`--s`）；`.minimap-cap` 在按钮栏下方。放大态 `.minimap-wrap.zoomed .map-bar { display: contents }`，两个文字按钮隐藏，`.map-zoom-ctl` 绝对定位到 `.minimap-wrap` 左下（`left/bottom: 1.3--s` = 0.7`--s` padding + 0.6`--s` inset，与改版前在画布左下角的位置一致）。触屏 `body.touch .map-bar { display: contents }`，`+ −` 相对 `.minimap-wrap` 定位（`left: calc(100% + 7.1--s); top: 0.55--s` = 原 stage 基准 `7.65--s` / `0` 加 0.55`--s` padding 偏移）。
- 悬停：`findTargetAt(clientX, clientY)` 是点击与悬停共用的命中函数（22 CSS px 内最近标记），`hitTestMapTarget()` 在其上做点击语义（关弹窗 + `toggleDestination`）；悬停只在 `pointerType !== 'touch'` 且没有指针按下/捏合时生效，状态 `mapHover`，提示浮层 `#map-tip` 在 `.minimap-stage` 内、按 `mapXY → 画布像素 → CSS px` 定位并左右夹在 16%–84%，`drawMinimap` 里画奶油色脉冲圈并逐帧跟随缩放。
- 放大态视觉：`applyMapZoom()` 维护 `body.map-open`（= `isMapZoomed()`）与 `#map-open-btn[aria-pressed]`；`body.map-open` 把 `.brand/.chiprow/.topright/.keys` 压到 `opacity: 0.2`（有 180ms 过渡），触屏摇杆 / 动作键不受影响。侧栏头部改为 `.map-side-title`（标题 + `#map-close`「× 关闭 Esc」按钮，`title`/`aria-label`/`aria-keyshortcuts`，触屏 3.9`--s` 高）。
- 可访问性：`#mm-list` 改为 `role="dialog"`，行是普通 `<button>`；`.map-dest` / `.mm-item` 选中行加 `.on` + `aria-current="true"`；`focus-visible` 焦点环统一 2px mustard 描边（`.map-dest` / `.mm-item` / `#mm-list-btn` / `#map-open-btn` / `.map-close`），`focus` 也给 mustard 边框。两套列表各自 roving tabindex（`sideFocusId` / `mmFocusId`，`syncRoving()` 在放大、开列表、选目标时同步）。
- 键盘状态机（`main.js` 顶部）：`isMapZoomed()` / `isMapOverlayOpen()`（放大或 `#mm-list` 打开）、`mapFocusShortcut()`（F）、`mapListShortcut()`（L）、`handleMapEsc()`（Esc）、`moveMapListFocus()`、`activateMapListFocus()`；`setMapZoom` 进入放大时 `releasePointerLock()` + `keys.clear()` + `jumpQueued = false`；`MAP_BLOCKED_KEYS` 列出地图打开时不计入 `keys` 的键。
- 快捷键提示：`.keys` 底部新增 `.keys-map` 一行 `F 地图 · L 目的地 · ↑↓ 选择 · Enter 前往 · Esc 关闭`（`body.touch` 下 `.keys` 整体隐藏）；`#help` 的 `.help-touch` 与 `.help-keys` 两套 help-grid 都补了 F / L / ↑↓ Home End / Enter / Esc 的说明。
- 调试：`__park.mapZoom / mapZoomMax / mapOpen / mapHover / mapListOpen / setMapZoom(z)`、`__park.map.{state, worldToScreen, screenToWorld, facilityScreen, targetScreen}`、`__park.nav.{state, targets(), select(id), cancel()}`；另保留 `selectedFacility / selectFacility(id) / clearSelection() / destScreenPos(id) / facilityScreenPos(id) / pickDestAt`。 另外 C 组新增只读调试项：`__park.mapOpen / mapHover / mapListOpen`，以及 `__park.helpOpen / openHelp() / closeHelp()`（见开局引导一节）。

## 人物姿态与第三人称相机

### 走路 / 奔跑摆臂（`js/character.js` `animate()`）

- 旧实现把「上臂摆动 `(0.5+0.5*rb)` rad（奔跑 ±1.0 rad）」和「肘部前屈 `0.22+0.85*rb+0.3*|sw|`（奔跑 1.07–1.37 rad）」**直接相加**，奔跑时前臂总角度到 -2.37 rad（从垂下算起 136°，指向前上方、手到头部高度），再加上右肘用 `|cw|`、左肘用 `|sw|` 的相位错位，看起来就是"跑起来举胳膊"。
- 现实现：上臂绕肩在身体两侧前后摆 `armSwing = (0.36 + 0.22*rb) * mb * (1-ab)`（走路 ±0.36 rad ≈20.6°，奔跑 ±0.58 rad ≈33.2°）；左右臂反相（`armL = sw*armSwing`、`armR = -sw*armSwing`，与同侧腿反相）；肘部 `bendBase = (0.26 + 0.52*rb)*mb*(1-ab)`（走路 0.26 → 奔跑 0.78 rad）+ 前摆附加 `bendFwd = (0.10 + 0.18*rb)*mb*(1-ab)`（各自按自己这一侧的朝向算，不再错位），并统一封顶 `armSwing + bend ≤ 1.52 rad`（≈87°，**前臂最多水平**，不会举过头顶/前平举）。奔跑时前臂总角度范围 0.20–1.52 rad（≈11°–87°）。
- 其它姿态：跳跃/腾空（`airBlend`）**不抬胳膊**——手臂留在身体两侧，只略微向后 +0.12 / +0.07 rad（左/右）、`arm.rotation.z` 外张 0.07 rad、肘部轻屈 0.14 rad（原本 `raise = -2.35*ab` 的过头抬手已删除，起跳/落地靠 `ab` 平滑混合）；坐姿 -0.45 / -0.9 rad；带气球时右臂固定在 -0.55±0.08 / 肘 -1.15 牵气球绳（腾空时也保持 -0.55 不再上举），左手照常摆。`arm.rotation.z` 仍为 ±(0.1+0.05·mb)(+空气/坐姿项)，小幅度贴身，不出现平举。
- 调参 / 验收用：`player.rig = { AL, AR, LL, LR, torso, head, body, balloons }`，`player.pose()` 返回当前 `armLx/armRx/armLz/armRz/foreLx/foreRx/legLx/legRx` 与 `runBlend/moveBlend/airBlend/sitBlend/speed`；`window.__park.player` 已指向 player。

### 仰望天空（`js/main.js` 相机）

- `cam.pitch` 是**理想轨道相机在角色上方的高度角**（`<0` = 相机沉到角色下方、视线向上）。范围 `CAM_PITCH_MIN = -0.85` ~ `CAM_PITCH_MAX = 1.25`（原来下限写死 `0.05`，相机永远在角色上方只能俯视）。`applyLook()`（鼠标锁定/拖动与触屏共用）和 `__park.setCam()` 都按这个范围钳位；操作方向沿用原约定：**向上拖 = 抬头看天（pitch 变负）**、向下拖 = 俯视。
- 相机落位：先按原公式算理想机位与目标 `_tgt`，取「理想机位 → 目标」的视线 `_viewDir`；`collideCam()`（碰撞 + `y ≥ walkH + 0.45` 地面钳位）之后再决定看向哪里：`pitch >= 0` 完全沿用原行为（看向角色）；`pitch < 0` 时若请求仰角 `asin(_viewDir.y)` 大于当前机位到目标的实际仰角（即贴地/碰撞把相机钳住了），改为从最终机位沿 `_viewDir` 继续看（`_desiredLook = pos + _viewDir * viewLen`）——所以相机贴地后视线仍继续上仰，而钳位边界处两条视线重合，过渡连续（`cam.pos / cam.look` 仍是原 `smooth = 15` 指数平滑，`setCam` 从 -0.85 拉回 0.22 逐帧仰角最大跳变 ≈6.4°，无跳变）。
- 实测仰角（`elev = asin(camera.getWorldDirection().y)`，步道平地、水平无遮挡）：pitch=-0.85 时 7.2 m 距离 **47.6°**、2.4 m **45.3°**、14 m **48.2°**；相机 y 恒 ≥ `walkH + 0.45`（贴地时等于地面 +0.45）；在正门 / 喷泉 / 码头 / 舞台 / 灯塔 / 机械区 / 摩天轮 / 过山车旁把相机往建筑方向推再抬头，同样 47.6°、`col.resolve` 推出距离 0（不在碰撞体内）。默认 pitch=0.22 时俯视 -14.1°；pitch 上限 1.25 为俯视。
- 不受影响：滚轮缩放（2.4–14 m，独立改 `cam.dist`）、乘坐环视（`rideLook.pitch` 仍 -0.42–0.95，乘坐/退出时不动 `cam.pitch` 的范围逻辑）、巡航模式（`applyLook` 直接 return）、`__park.state.camPitch` 原样反映当前值。

## 商店分布与海风饮料站（G 组）

**摊位分散**（`park.js` 的 `STALLS`，顺序与 `STALL_CFG` 一一对应；`ry` 是门脸朝向，`y = natH(x,z)` 让沙滩摊位落在沙面上）：

| # | 摊位 | 位置 (x, z) | ry | 区域 |
|---|---|---|---|---|
| 0 | 棉花糖 | -11.2, 86 | π/2 | 主街西侧 |
| 1 | 爆米花 | 11.2, 74 | -π/2 | 主街东侧 |
| 2 | 鲜榨果汁 | -11.2, 62 | π/2 | 主街西侧 |
| 3 | 珍珠奶茶 | 11.2, 50 | -π/2 | 主街东侧 |
| 4 | 烤玉米 | -11.2, 38 | π/2 | 主街西侧 |
| 5 | 椰子水 | 11.2, 26 | -π/2 | 主街东侧 |
| 6 | 遮阳帽 | -11.2, 14 | π/2 | 主街西侧 |
| 7 | 章鱼小丸子 | 11.2, 2 | -π/2 | 主街东侧 |
| 8 | 气球小铺（互动） | 26, 118.2 | 0（面朝南/前庭来向） | 入口广场前庭 · 游客中心旁 |
| 9 | 冰淇淋 | 62, -22 | -π/2（面朝木栈道） | 金湾沙滩 · 冲浪小铺旁 |
| 10 | 海风小吃（互动） | 41, 34 | -π/2（面朝步道） | 滨海步道东侧 |
| 11 | 幸运套圈 | 27, -52 | 0（面朝东西向步道） | 中央花园东侧 |
| 12 | 纪念品 | -19, -53 | 0（面朝东西向步道） | 中央花园西侧 |
| 13 | 面部彩绘 | -31.5, 24.5 | -π/2（面朝环路） | 机械游乐区环路东侧 |
| 14 | 海滨照相馆 | 96.5, 11.5 | 0（面朝栈桥入口） | 海风码头栈桥入口旁 |
| 15 | 海风热狗 | 63.5, -86 | 0（面朝灯塔步道） | 灯塔岬步道旁 |

- 主街由 16 个减到 8 个：西侧 z=86/62/38/14、东侧 z=74/50/26/2，两侧错开、同侧间距 24m；主街 x∈[-6,6] 通道保持净空。
- 互动锚点随摊位前移到门脸外 3.2–3.4m：`balloon (26, 121.4) r 3.0`、`snack (37.6, 34) r 3.0`（提示文案与 toast 模板不变）。
- 小地图 / 导览图板不再硬编码主街两排摊位：`stall()` 与饮料亭把 `{x,z,ry}` 记进模块级 `stallMarks`，`drawParkMap()` 按位置和朝向画 6×4.2m 的摊位块。
- 碰撞：新摊位（含旋转后的 6.1×4.3m 占地）与所有静态碰撞体、彼此之间最小间隙 **0.81m**（主街原长椅）/ 其余 ≥1.2m，无重叠；主街、入口广场 x∈[-12,12]、前庭、木栈道、码头栈道、喷泉环 r13.5、5 条沙滩坡道、花园北/东/西步道、z=-18 东西向步道全部保持净空。

**海风饮料站**（`park.js` D2 段，独立小亭，不在 16 摊位数组里）：建在金湾沙滩中段 `(60, 16)`（已从原木栈道 z=0 坡道口挪开：距 z=0 坡道边 14.6m、z=40 坡道边 22.6m、木栈道栏杆 6.21m、最近碰撞体为木栈道围栏 6.21m，水线 shoreX(16)≈105.9 在亭东 ~44m），朝向 `ry=-π/2`（门脸朝西，正对木栈道 / 沙滩来向），`y=natH(60,16)≈0.27`；平台 5.2×3.6m、青绿遮阳篷 + 灯泡、招牌 **海风饮料站 / DRINKS · COFFEE & JUICE**、后墙两块菜单牌 **咖啡 / COFFEE** 与 **鲜榨果汁 / FRESH JUICE**（全部走 `B.sign` → `drawSignText` 安全排版，字形框在安全框内）；碰撞箱 `col.addBox(60, 16, 2.6, 1.85, -π/2, 'drinks')`（世界占位 x 58.15–61.85、z 13.4–18.6）；设施 `id:'drinks'`（名称「海风饮料站」/ `Sea Breeze Drinks`，`kind:'shop'`，位于门脸前 `(56.8, 16)`，`r:7`，小地图 / 侧栏 / 导航可用，导航终点 `NAV_OVERRIDES.drinks = (56.8, 16)`）。

| 互动点 id | 位置 | 提示（`#prompt-text` 静态模板） | 效果（全免费，无任何增益，可重复买） | 音效（`sfx` 总线） | toast |
|---|---|---|---|---|---|
| `coffee` | (56.8, 14.7) r 2.8 | 买一杯咖啡（免费） | 在小桌上摆一杯咖啡（白瓷杯 + 碟 + 棕色咖啡液面 + 杯把 + 3 缕半透明热气，热气在帧循环里轻微上下浮动） | `audio.coffee()`（低音 saw 冲煮 + 三音） | 咖啡已送到沙滩小桌 · 去躺椅上享受海风吧 |
| `juice` | (56.8, 17.3) r 2.8 | 来一杯鲜榨果汁（免费） | 在小桌上摆一杯鲜榨果汁（杯垫 + 半透明玻璃杯 + 橙色果汁 + 吸管 + 黄色水果片） | `audio.juice()`（四音上滑气泡音） | 鲜榨果汁已放到沙滩小桌 · 去躺椅上享受海风吧 |

- **无增益**：`snack`（铁板鱿鱼）`coffee` / `juice` 都不再改 `game.boost / game.juice / player.boost / player.jumpSpeed`；`main.js` 的 `tryInteract` 里只保留音效、toast 与摆杯；`player.boost` 恒 0、`player.jumpSpeed` 恒 5.6；`game.boost / game.juice` 与 `__park.state.boost / state.juice` 仅为兼容保留恒 0；`#boost`「加速 N 秒」pill 已从 `index.html` 与 HUD 逻辑删除；`snack` toast 改为「热腾腾的铁板鱿鱼，趁热慢慢享用～」。帮助弹窗 / prompt / toast 里不再出现「提速 28%」「20 秒内奔跑速度提升」「15 秒内跳得更高」等描述。
- **沙滩休憩区**（`park.js` D3 段）：在饮料站东南约 13m 的干沙上，`(66.2, 3.3)` 与 `(66.2, 6.7)` 两张木躺椅（`ry=+π/2`：本地 +z 是脚端 → 世界 +x 朝大海，靠背在 -x 陆侧，与 J 组 sunLounger 一致；青绿布面 + 珊瑚色卷毛巾在脚端），中间 `(66.4, 5.0)` 一张圆木桌（树皮底座 + 钢柱 + 木板桌面 r0.45，桌面高度 ≈ 地面 +0.70m；桌上木头托盘 0.56×0.38、小花瓶 + 珊瑚花）。碰撞：两张躺椅 `col.addBox(..., 0.42, 1.14, +π/2, 'lounger')`、桌子 `col.addCircle(66.4, 5, 0.4, 'table')`；世界占位不变（躺椅 x 65.06–67.34、z ±0.42），与饮料亭最小间隙 = 饮料亭到最近围栏 6.21m（与休憩区远大于此）、桌与躺椅间隙 0.88m，沙地可自由绕行。设施 `id:'rest'`「沙滩休憩区 / Beach Lounge」（`kind:'landmark'`，`r:6`，`NAV_OVERRIDES.rest = (63.8, 5)` arrive 4.0），小地图画一枚地标点 `dot(66.4, 5, 3.4)`。
- **桌上摆饮品**（`main.js` 的 `addDrinkToTable(type)`）：桌面托盘 4 个杯位 `DRINK_SLOTS = [[-0.15,-0.085],[0.15,-0.085],[-0.15,0.085],[0.15,0.085]]`（相对 `ctx.drinkTable = {x:66.4, z:5.0, topY:≈0.954}` 的托盘上表面，杯底刚好落在托盘上不穿桌）；每买一杯按 `type` 生成 Three.js 程序化杯组（`MeshStandardMaterial`，cast/receiveShadow），占下一个空位；满 4 杯后再买会移除最早的一杯并复用它的杯位（连同热气粒子一起清掉），刷新页面重置。调试：`__park.drinksOnTable → [{type, slot, x, y, z}]`、`__park.drinkTable → {x, z, topY}`。
- 验证（Playwright，5951 预览读取本 worktree 的 `dist`，桌面 1440×900 + 触屏 844×390）：
  - 购买：`snack` / `coffee` / `juice` 的 `nearest` / `prompt` 全对，toast 文本与上表一致；`boost=0, juice=0, jumpSpeed=5.6, player.boost=0`；连买 4 杯桌面 `coffee,juice,coffee,juice`（坐标在桌心 ±0.15 / ±0.085、`y=0.954`），第 5 杯后变成 `juice,coffee,juice,coffee`（最早一杯被替换）；触屏下同样可买、`drinksOnTable` 正常、无横向溢出。
  - 速度：买完所有吃/喝后实测步行 2.99 m/s、Shift 奔跑 6.53 m/s、`jumpSpeed=5.6`，与买之前一致；页面无 `#boost` 元素、帮助文本不含「提速 / 跳得更高 / 加速」。
  - 挪位 / 朝向：饮料亭 `col` 为 `(60,16,hx2.6,hz1.85,ry-π/2)`，距 z=0 坡道边 14.6m、z=40 坡道边 22.6m、栈道围栏 6.21m（无重叠）；`coffee (56.8,14.7)` / `juice (56.8,17.3)` 的 `nearest` / `prompt` 正确，买完仍摆到小桌；两张躺椅 `col` 为 `ry=+1.571`，从侧面看靠背在陆侧、脚端（卷毛巾）指向海面 +x，小桌 / 托盘不穿插。
  - 计数：`facilities=33`、`navTargets=32`、`interactables=11`、`signAudit=91`（饮料站 3 块新牌均在 `SIGN_SAFE` 内、`hasSub=true`）；`pageErrors=[]`。
  - 截图（保留在 `.agents/shots/`）：`taskg-table-drinks.png`（桌上摆着咖啡 / 果汁）、`taskg-rest-area.png`（两张躺椅 + 小桌 + 小桌饮品）、`taskg-rest-sea-facing.png` / `taskg-lounger-profile.png`（躺椅面朝大海 +x，侧视靠背在陆侧、脚端朝海）、`taskg-drinks-beach.png`（新位置饮料亭）、`taskg-balloon-forecourt.png`、`taskg-snack-promenade.png`、`taskg-gelato-beach-surf.png`、`taskg-garden-east.png`、`taskg-garden-west.png`、`taskg-mechzone.png`、`taskg-pier-entrance.png`、`taskg-lighthouse-trail.png`、`taskg-map-zoom.png`。

## 已知取舍

- 触屏不提供镜头距离缩放（小地图有双指捏合）；镜头距离用默认 7.2 m。
- 游戏面不做双主题（沿用项目硬约束 11），HUD 配色固定海滨海报色。
- 旋转引导靠 CSS `orientation: portrait` + `body.touch` 判定，不强制 `screen.orientation.lock()`（需全屏权限）。
