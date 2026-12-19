# 海风湾游乐园 3D（`public/games/seabreeze/`）

第三人称 3D 海滨游乐园自由漫游。独立页面、整页打开（入口是 `public/games/seabreeze/index.html`，`kind: 'iframe'`，自带 `#backlib` 返回游戏库）。**全园免费**：没有币/票/付费系统，所有设施、气球、小吃直接互动即可（`game.coins / tickets` 仅为兼容旧自检 API 保留恒 0）。

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` | HUD 结构（品牌 / 时段 / 设施胶囊与介绍卡 / 提示条 / toast 文案池 / 小地图 / 键盘提示 / 触屏控件 / 旋转引导 / 帮助 / 加载） |
| `css/style.css` | 单刻度响应式 HUD（全部尺寸走 `--s`） |
| `js/main.js` | 渲染器、输入（键盘 + 鼠标 + 触屏）、交互状态机、第三人称相机、HUD、`window.__park` 调试 API |
| `js/character.js` | 程序化人物、移动/跳跃/坐姿；`inp.mf/ms` 支持摇杆模拟量 |
| `js/dog.js` | 程序化宠物犬：造型、跟随 / 待命 / 坐下 / 瞬移、腿 / 尾巴 / 耳朵动画；`__park.dog` 调试字段 |
| `js/sea.js` | L1 海面元素：浮标 / 帆船 / 小渔船 / 巡航快艇 / 远岛 / 海鸥 / 岸边泡沫圈 / 码头救生圈与护舷；`waveY()` 与海面着色器同公式；`__park.sea` 调试字段 |
| `js/jetski.js` | L2 可骑摩托艇 `rides.jetski`：造型、驾驶物理、边界 / 障碍反弹、尾迹、追尾相机、下艇落点 |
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
| `E` | 互动：乘坐 / 下车、领气球 / 吃小吃（免费）、巡航时退出；骑摩托艇时再按 `E` 下艇回沙滩 |
| 骑摩托艇时 `W` `S` `A` `D` | `W` 油门（最高约 14 m/s）、`S` 刹车 / 倒车（约 −4.2 m/s）、`A` `D` 转向（带侧倾与少量侧滑惯性），松手滑行减速；鼠标拖动环视 |
| `N` / `C` / `M` / `H` / `R` | 时段三态 / 自动巡航 / 静音 / 说明 / 回入口（地图打开时 `N/C/M/H` 仍可用；`R` 与移动 / 奔跑 / 跳跃 / `E` 一起暂停） |
| `H` / 右上 `? 说明` / `Esc` | 打开 / 关闭操作说明弹窗（`#help`，`aria-expanded` 同步在 `#btn-help` 上）；`H` 或 `Esc` 都能关，焦点在「开始游玩」按钮上时 `Enter` 也可关 |

**操作说明是模态的**：`#help.show` 期间 `W A S D` / 方向键 / `Shift` / `Space` / `E` / `R` / `F` / `L` / `N` / `C` / `M` 全部不生效（打开瞬间清空 `keys`、待执行跳跃并释放指针锁），只有 `H` / `Esc` / `Tab` 与聚焦按钮的原生 `Enter`·`Space` 可用；关闭后恢复。

**地图打开期间（大地图 `body.map-open` 或 1× `#mm-list` 弹窗打开）**：`W A S D`、方向键（作为列表导航）、`Shift`、`Space`、`E`、`R` 被拦截且不写入 `keys`，角色不移动、不跳、不互动；打开瞬间清空 `keys` 与待执行跳跃，关掉后恢复（按住中的键需要重新按下）。`keydown` 里 `e.target` 为 `INPUT/TEXTAREA` 时忽略，`e.repeat` 不重复触发。

**手机 / 平板（横屏，`body.touch`）**

- 左下虚拟摇杆：移动（模拟量，推到底自动奔跑）；松手即停。骑摩托艇时摇杆 `ny` 向上推 = 油门（模拟量）、向下拉 = 刹车 / 倒车、`nx` 左右 = 转向。
- 画面任意处拖动：转视角（向上拖仰望天空、向下拖俯视）；乘坐时环视。轻点（位移 < 10px）是"单击设施看介绍"（直接展开并 pinned）。
- 设施介绍不再自动常驻：首次走进设施半径只弹出单行小胶囊（ⓘ + 设施名 +「点开」，高 ≥ 44px），点它才展开（触屏从底部出抽屉，见下）。
- 右下动作键：`跑`（点按切换，再点取消）、`跳`、`互动`（乘坐/下车/领气球吃小吃/退出巡航）。有可互动目标时 `互动` 键金色脉冲、提示条也可直接点。
- 小地图：右侧 `+ / −` 按钮（44px）或双指捏合在两档间切换（角落小地图 ↔ 自带侧边栏的大地图）；「目的地」按钮 / 轻点地图标记 / 侧边栏列表开始导航，导航条箭头指路并显示实时距离。触屏 1× 布局仍是 `目的地 | + − | 导航条` 一行；桌面专属的 `地图 F` 按钮与 `kbd` 提示在 `body.touch` 下隐藏（`.map-bar` 用 `display: contents`，`+ −` 与目的地按钮仍绝对定位在 `.minimap-wrap` 上，位置与改版前逐像素一致）。
- 右上按钮：时段 / 巡航 / 声音 / 说明（触屏下隐藏 `kbd` 键位与 fps）。
- 竖屏时显示 `#rotate-hint`「请把设备横过来」，可点「继续竖屏」关闭（`body.allow-portrait`）。
- `body.touch` 由 `main.js` 判定：`(pointer: coarse)` 或 `(hover: none) && maxTouchPoints > 0`。
- 开局引导：加载遮罩移除后自动弹出 `#help` 操作说明（触屏显示「触屏操作」段，桌面显示键位表），点「开始游玩」或按 `Esc` / `H` 关闭；之后点右上「? 说明」或按 `H` 可再打开。

## 开局引导 / 操作说明弹窗（`#help`）

- **自动弹出**：`main.js` 的 boot 在 `#loading` 淡出并移除（`done` 后 900ms）时调用 `openHelp()`；`#help` 加 `.show`、`#btn-help` 置 `aria-expanded="true"`、清空 `keys`/`jumpQueued` 并释放指针锁、焦点自动落到「开始游玩」（触屏可滚动查看后点它）。`openHelp / closeHelp / toggleHelp` 是唯一出入口（`H`、`? 说明` 按钮、`开始游玩`、`Esc`、打开时的 `Enter`/`Space`）；关闭时若焦点还在弹窗内会 `blur()`。
- **模态**：`keydown` 第一段专门处理 `isHelpOpen()`，其余游戏键（移动/跳/E/R/F/L/N/C/M）在弹窗打开时不触发，`↑↓←→` / `Space` 不会滚动背后页面。
- **内容**（`index.html`）：顶部 `.help-lead` 说明「全部免费 + 之后按 H 或点右上 ? 说明再打开、Esc 关闭」；`.help-touch`（`body.touch` 显示）覆盖左下摇杆（推满奔跑）/ 右侧拖动（乘坐环视）/ 跑 / 跳 / 互动 / 提示条可点 / 设施介绍小胶囊（首次接近出现、点开展开、× 或 8 秒收起、轻点场景设施打开介绍卡）/ 小地图（目的地 | + − | 导航条、弹窗列表、两档放大、双指捏合）/ 右上按钮 / 横屏提示 / 外接键盘 F·L·↑↓·Enter·Esc；`.help-keys`（桌面显示）覆盖 WASD·方向键 / Shift（含铁板鱿鱼加速）/ Space / 鼠标左键·拖动（锁定指针 + Esc 释放 + 乘坐环视）/ 滚轮 / E（所有游乐设施免费可玩：摩天轮、过山车、跳楼机、大摆锤、旋转木马、碰碰车、摆渡船；气球、小吃免费）/ 设施介绍胶囊与点击查看 / 小地图按钮栏与悬停高亮 / F / L / ↑↓ Home End / Enter / Esc / N / C / M / R / H。两段都提到「H 或右上 ? 说明可再次打开」。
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
   - 内容：桌面 `.help-keys` 可见 / `.help-touch` 隐藏，触屏相反；文本包含全部要点（桌面 35 词、触屏 29 词 / 含 F·L·Enter·Esc、8 类设施名、气球小吃、胶囊、摇杆、双指捏合、横屏、外接键盘）。
   - 模态：弹窗打开时按 W / F / C / E 不移动、不开地图、不进巡航；关掉后 W 能走。关闭途径：点「开始游玩」、`H` 开/关、`Esc` 关、点 `? 说明` 再开、焦点在按钮上按 `Enter` 关。

`window.__park.touch` 暴露 `{ isTouch, joy: { active, nx, ny, mag }, sprint }`，`__park.state` 原有字段不变。

## 小地图缩放 + 侧边栏说明

- **放大的是显示区域（面板尺寸）**，不是固定小方块里放大内容：`.minimap-wrap` 上设 CSS 变量 `--mz`，`#minimap` 的 CSS 宽高 = `calc(var(--s) * var(--map-k) * var(--mz))`（`--map-k`：桌面 12.6 / 触屏 9.8），面板盒子随内容撑开；`width/height` 与面板 `left/top` 有 150–180ms 过渡（双指捏合时 `body.map-pinching` 关掉过渡）。
- 倍率只有两档：`1×`（角落小地图）和 `mapZoomMax()`：
  - 高度上限 `vh * 0.9` 减面板 padding/border；宽度上限 `vw * 0.94` 再减侧边栏 17`--s` + flex gap 0.7`--s` + 分隔线 padding 0.7`--s` + 1px；取较小值 ÷ 1× 画布宽，上限 6×。桌面 1440×900 约 3.9×（786px）、平板 1024×768 约 4.7×（669px）、手机 844×390 约 3.0×（333px）、667×375 约 2.9×（320px）。
  `setMapZoom(z)` 以 `(1+max)/2` 为界吸附到两档；`+` 直接到最大、`−` 直接回最小，到档后按钮 `disabled`；滚轮上/下、双指张开/捏合也只是在两档间切换（捏合按相邻两次距离比 ±12% 触发）；`resize` 重新吸附。
- **放大时的侧边栏** `.map-side`（默认 `display:none`，`.zoomed` 时显示，左侧有 1px 分隔线）：宽度 17`--s`，高度 = 地图画布高度（`height: calc(var(--s) * var(--map-k) * var(--mz))`，否则列表会把面板撑成长条并跑到屏幕外——踩过）。结构：标题 + 图例 → **设施信息卡**（未选时提示，选中后显示名称/英文名/描述/实时距离/「关闭」按钮）→ **设施列表**（按 游乐设施 / 地标 / 服务 / 摊位 分组，由 `ctx.facilities` 动态生成共 32 项（31 个导航目标 + 1 个 zone 地标），`overflow-y:auto` 内部滚动，右侧显示距离）。
- **步行导航（`js/mapnav.js`）**：
  - `mapnav.js` 是纯函数模块（不依赖 DOM/Three，可 Node 直接 import）：`mapXY / mapToClient / clientToBacking / clientToMapWorld` 投影；`buildRoute(px,pz,tx,tz)` 在人工步道图（主街 / 喷泉环 / 步道 / 栈道 / 沙滩 / 码头 / 机械区环路 + 各设施入口）上 Dijkstra 寻路；`buildNavTargets(facilities, interactables)` 生成 31 个导航目标（含 `jetski`）（去掉 `zone` 远景地标；有互动锚点的设施用锚点作终点，其余用手工入口 `NAV_OVERRIDES`）。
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
  - `#zone`：22 个 `.zone-i`（对应 `zoneName()` 的全部返回，含四座小岛 / 环岛外海 / 北岸沙滩 / 南岸沙滩），`zoneIdxByText` 查表后只 `classList.toggle('on')`。
  - `#timeofday`：3 个 `.time-i`，`setTime()` 只切 `.on`。
  - `#prompt-text`：16 个 `.pr-i` 模板（balloon / snack / ferris / coaster / drop / carousel / ferry / pendulum / bumper / jetski + 触屏 / 桌面乘坐 + 巡航）；乘坐态设施名是独立的 `.pr-name` 值节点，只在设施变化时写入。
  - `#toast`：每个固定文案一个 `.toast-i[data-k]`（自带气泡样式），`toast(key, ms, {name})` 只加 `.on`；`exit / nav-cancel / nav-arrive` 的设施名是独立的 `.toast-name` 值节点。中文原文逐字保留。
  - `#info-kind`：4 个 `.kind-i`（游乐设施 / 摊位 / 服务 / 地标），`showInfo()` 只切 `.on`；`#info-en` 只写英文名本身（不再拼「类别 · 英文名」）。
  - `#btn-mute`：`.mute-lbl > .mute-i[data-m=off|on]` 两个静态文案，`refreshMute()` 只切按钮 `.off`（不再 `textContent=''` 重建）。
  - `#boost`：静态「加速 / 秒」标签 + 只写 `#boost-num` 数字；`#fps` 只写 `#fps-num`；`#map-zoom-badge` 只写数字；所有距离（导航条 / 侧边栏 / 列表）都是「数字节点 + 静态单位 ` m`」。
- **弹窗可被翻译**：`#help`、`#rotate-hint`、`.map-side`、`#mm-list`、`#nav-hud`、`.map-nav-empty/.map-nav-active`、`#fac-tip`、`#infocard`、`#toast` 模板从 `display:none` 改为 `opacity:0; visibility:hidden; pointer-events:none`（`.show/.open/.on` 恢复；`.map-side` 未放大时收成 `width:0; height:0; overflow:hidden` 不占布局；`.help-touch/.help-keys` 隐藏的一方收成 0×0、`opacity:0`、不覆盖 `visibility`，由 `#help` 自身门控，永不拦截点击）。短屏隐藏 `#timeofday` 也改成 0×0 透明而非 `display:none`。
- **CSS 去中文字形病灶**：
  - 去掉长文本上的 `white-space:nowrap` / `text-overflow:ellipsis`：`#prompt-text`（现在可换行，`#prompt` 有 `max-width: min(54--s, 86vw)`）、`.map-dest-name`、`.mm-item-name`、`.nav-text b`、`#zone`、`.chip-time`、`#lockhint`；去掉 `.nav-text b` 的 `max-width: 11.5--s` 截断、`body.touch #zone` 的 ellipsis。
  - 标签 + 数值改 grid（`minmax(0,1fr) auto`）：`.map-dest`、`.mm-item`、`.nav-text`；名称列 `overflow-wrap:anywhere`，数值列 `justify-self:end; white-space:nowrap`，英译变长也不会把距离挤出视口。
  - `letter-spacing` 收到 ≤0.04em：`brand-sub`(.18→.04) / `chip-time`(.06→.03) / `map-dest-group`(.08→.04) / `#info-en`(.06→.02) / `#backlib`(.06→.04) / `map-side-head h3`(.06→.04) / `minimap-cap`(.06→.04) / `load-card h1`(.1→.06)（均为短标题；长文本更小）。
  - `#prompt kbd` 右侧留白从 3.2`--s` 收到 1.2`--s`（虚线位置 `3.25--s` 跟着收），英文长句下不再空一大洞；`#toast` 圆角从 `999px` 改 `--r-lg`，多行英文不再畸形；`.help-grid` 列改 `minmax(0, 13.5--s) minmax(0, 1fr)`，`kbd` 可换行；`.help-touch/.help-keys/.help-route` 加 `overflow-wrap:anywhere`。
  - 窄竖屏（390×844，`allow-portrait` 时才可达）：放大后侧边栏地图很小，`.map-side` 改整列纵向滚动（`@media (orientation: portrait)`），避免卡片被裁掉；`@media (max-width:560px)` 把触屏导航条排到小地图下方。
- **验收**：模拟翻译探针（TreeWalker 把真实英文写进文本节点，视口 390 触屏 / 844×390 / 667×375 / 768×1024 / 1024×768 触屏+桌面 / 1440×900 / 1920×1080，状态：默认、帮助打开、胶囊+prompt+toast、卡片展开、放大地图+导航、长名导航、目的地列表、1× 导航、取消 toast、乘坐提示）横溢 / 逐元素出视口 / 文本截断问题数均为 **0**；再触发走一步、按 N / M、切区域、开始 / 取消导航、吃小吃触发加速、进入设施展开卡片等 JS 更新后，`#zone / #timeofday / mute / prompt 模板 / toast 模板 / info 类别 / boost 标签 / 侧栏分组 / End Navigation` 等标签仍是英文（动态设施名按设计只在切换时写一次）。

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

- `__park.signAudit` 共 **88** 条（87 块 atlas 牌 + 1 块导览图板）：逐条断言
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
- 14 个摊位仍是纯装饰（不互动），不在可玩设施列表内。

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

## 海风码头栈桥木板（`js/park.js` + `world.js` `walkH`）

「上码头的木板坏了」的根因有两个，都在码头引桥（x 102→107）与桥面（x 107→160.5）上：

1. **引桥坡向装反**：原来 `B.geo('planks', new THREE.BoxGeometry(5.2, 0.1, 6), 104.5, 0.62, 0, 0, 0, -0.2155)` 的 `rz = -0.2155` 把 **+x 端压下去**了（Three 的 Z 旋转正向把 +x 抬向 +y），结果是靠岸的 x=102 端翘到 y≈1.0–1.18、靠桥面的 x=107 端沉到水面 y≈0.04–0.34：一块悬空的「倒坡」，引桥与桥面之间还有约 1.3m 的断崖/空档。而且 `B.geo()` 不缩放 UV，引桥贴图被拉成 5.2×6m 一整张，和桥面 `B.box()` 的 2.6m 平铺对不上。
2. **行走高度与视觉不一致**：桥面箱体 `top = 1.22 + 0.22/2 = 1.33`（售票亭、栏杆、路灯、凉亭、摆渡船跳板的基准全是 1.33），但 `walkH` 桥面写的是 `1.2`、引桥终点也是 `1.2` → 玩家和码头 NPC 全程陷进木板 13cm；桥面箱体 x 从 106.5 起，又比 `walkH` 的 107 多出 0.5m 压住引桥。

现在的做法（**几何与 `walkH` 共用同一组数，改一边必须改另一边**）：

- `world.js` `walkH`：桥面 `x 107..160 → 1.33`；引桥 `x 102..107 → 0.02 + (1.33-0.02)*(x-102)/5`（x=102 处 0.02，与沙滩 `natH(102,20)=0.0196` 齐平）。
- `park.js` 引桥改成按两端点算的斜箱体：`len = hypot(5, 1.31)`、`ang = atan2(1.31, 5)`，`B.box('planks', len, 0.1, 6, mx + sin(ang)*0.05, my − cos(ang)*0.05, 0, 0, 0, ang)`，让**顶面**正好从 (102, 0.02) 连到 (107, 1.33)，同时走 `B.box()` 拿到正确的木板 UV；另加两根侧梁 + 4 根入水木桩（x=105.2 / 106.6，z=±2.6）避免引桥悬空。
- 桥面箱体与侧梁改成 `53.5` 宽、中心 `133.75`（x 107..160.5，顶面 1.33），左端正好接引桥顶边，不再互相压盖。

数值验收（Playwright + `__park` 对 `static:planks` 网格做顶面三角形采样，截图见 `.agents/shots/` 的 `before_*` / `after_*`）：

- 沿 z=20 每 0.25m 对 `static:planks` 网格做顶面三角形采样，x 102→160.5 **无缺失区间**（修复前 x=103 顶面 1.0、x=106 顶面 0.343、x=107.5 突跳到 1.33）；整段 `|walkH − 木板顶面| ≤ 0.005m`（采样步长舍入），相邻 0.25m 最大落差 0.07m（就是引桥坡度）。
- 宽度：引桥顶面 z 17..23.0（宽 6），桥面顶面 z 16.8..23.2（宽 6.4），与 `walkH` 的 z 17..23 区域一致；x=120 处 z 17/20/23 均 1.33，z 16.6/23.4 落水（-1.2）。
- 走行：真实按 `W` 从沙滩 (99,20) 走上引桥，y 0.04→0.83 单调上升、全程 `onGround=true`、无回落；桥面 107..158 用 `W` / 逐点 teleport y 恒 1.33，不触发穿水/掉落。
- 摆渡船互动点不变：(144,20) `nearest='ferry'`、提示「登上「海风号」出海（免费）」、`pos.y=1.33`；导航 `pier` 目标仍 5 段航点（72.8m）。`rides.js` 未改（`inter.y` 仍是 1.2，判定容差 1.6，不影响交互）。

## 宠物犬（`js/dog.js`，`__park.dog`）

- **造型**：纯 Three.js 几何体程序化搭建（无外部模型/贴图），约 0.72m 高（原始 Y 0.00–0.72，含耳朵/尾巴）：奶油黄躯干 + 棕色鞍斑/耳朵 + 深色鼻眼 + 青绿项圈与金色吊牌、四条带爪子的腿、上翘的尾巴；23 个 Mesh，全部 `castShadow = true`，材质 `MeshStandardMaterial`（roughness 0.82），与 `character.js` / 摊位风格一致。
- **跟随**：目标点是玩家身后侧方 `DOG_TUNING.back = 1.9` / `side = 0.8`（≈2.06m）处的专属槽位；死区滞回 `startR = 0.85` → 开始追、`stopR = 0.45` → 停止，静止时不会原地抖动。速度上限：玩家走（`player.speed ≤ 4.2` 且距目标 ≤ 5m）时 `walkMax = 4.4`、其余 `runMax = 8.4`（略快于玩家 3.0 / 6.6 m/s），速度 `min(最大, 距目标 × 2.8)` 并做指数加减速；朝向只在速度 > 0.35 时按 `dt × 9` 平滑转向。垂直方向跟随 `max(walkH, col.groundAt)` 平滑贴地（上下台阶不会悬空/陷地）。
- **碰撞**：`col.resolve(pos, 0.26, y, 0.62)` + 世界边界钳位 + `isDeepWater` 沿岸滑动（与玩家控制器同一套）；狗**不参与玩家碰撞**（不推玩家，玩家也不被它挡）。
- **瞬移**：距玩家 > `snapDist = 15m`、卡住（想走但实际位移 < 期望 25% 持续 2.2s）、玩家远距传送、或乘坐设施 / 巡航结束且距玩家 > 2.5m 时，`snap()` 在玩家身后侧方槽位 → 周围 1.2/1.8/2.4m 环上 8 个方位里找第一个「在边界内、非深水、`col.resolve` 推出 < 0.06m」的点（都不行则回落到玩家位置并推出碰撞体），并累加 `snapCount`。
- **待命与动画**：`game.mode !== 'walk'`（乘坐任何设施 / 巡航）时状态 `wait`，速度清零原地不动、尾巴继续摇；步行时状态为 `follow`（小跑）/ `run`（奔跑）/ `idle`（停 ≥ 0.25 → 尾巴大幅摇 + 左右张望，静止 > 3s 或 `wait` 时坐下 `sit` 1）；步态相位按速度推进（`5.2 + speed×2.4`），对角腿成对小跑/奔跑摆动幅度随速度增大；尾巴始终在摇（`tail.rotation.y = sin(t×(10.5−2.5·run+1.5·sit)) × (0.5−0.18·run+0.08·sit)`），耳朵周期性轻甩（`sin(t×1.7+0.6)` 脉冲）且奔跑时向后贴。
- **集成**：`main.js` 在 `createPlayer` 之后 `createDog(scene, col, player)`，`frame()` 里在 `player.update(...)` 之后、`env.update` 之前调用 `dog.update(dt, elapsed, game.mode)`；入口广场出生点 `(0, 123.2)` 旁 `(-0.8, 125.1)` 初始待命；不新增 HUD，`index.html` 的操作说明顶部加了一句「园区里还有一条一直跟着你跑的小宠物犬…」。
- **调试**：`__park.dog` 暴露 `root / pos / speed / heading / state / moving / snapCount / sit / moveBlend / runBlend / phase` 以及只读 getter `x / z / posY / dist / targetDist / tailY / legPhase / inDeepWater / blocked`（`blocked` = 用狗半径做一次 `col.resolve` 的推出距离，应为 0）和 `snap()`。`__park.dog.root` 即场景里的 `dog` Group。
- **实测**（Playwright，1440×900 桌面 + 844×390 触屏，`--enable-gpu` 无头 Chrome 144fps，pageerror 0）：
  - 初始距玩家 2.062m；静止 1s 尾巴摆幅 0.97 / 0.94；坐姿 `sit → 1`；
  - 按住 W 2s：玩家位移 5.83m / 狗 4.8m，最大距离 3.18m；Shift+W 2s：玩家 11.04m / 狗 9.78m，最大距离 4.30m，狗峰值 6.62 m/s（玩家 6.6）；
  - 停 1.5s：速度 → 0、状态 `idle`、尾巴摆幅 0.94；
  - `teleport(78,-20)` 后 1.5s 内 `snapCount` 0→1、距离回到 2.062m、`blocked = 0`、`inDeepWater = false`；海边 `teleport(101,40)` 同样不落水（狗落点 99.1, 39.2，y 0.045）；
  - 摩天轮互动点 `(-62,19)` 按 `interact` → `riding`，1.2s 内狗位移 0、状态 `wait`、尾巴摆幅 1.07；再 `interact` 下车 → `walk`，1.5s 后距玩家 1.82m、`blocked = 0`，继续按 W 1s 后仍保持跟随（2.48m）；
  - 触屏 844×390：CDP 推摇杆 2s 玩家移动 14.44m、狗 12.13m、最大距离 4.31m，松手 1.5s 后速度 0、状态 `idle`。
  - 回归：`npm run check:games`（17 文件 / 18 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿。

## 三面环海布局（`world.js` / `environment.js`）

园区是西接大陆、东/北/南三面环海的半岛：

- **海岸线函数**（`world.js`，海面着色器里有同款 GLSL，**改一处必须同步另一处**）：
  - 东岸 `shoreX(z) = 104 + 3·sin(0.06z) + 1.5·sin(0.17z+0.8)`（沿用原式）；
  - 北岸 `northShore(x) = -121 − 2.5·sin(0.045x) − 1.2·sin(0.11x+0.4)`（≈ −124.7…−117.3）；
  - 南岸 `southShore(x) = 138 + 2.5·sin(0.04x+1.3) + 1.2·sin(0.1x)`（≈ 134.4…141.5）；
  - `westPush(x) = 6·max(0, −142 − x)`：x 西于 `COAST.xWest = -142` 后南北岸线向外撇开，海在这里收口，西侧保留大陆；
  - `coastI(x,z) = min(shoreX(z)−x, z−northShore(x)+push, southShore(x)−z+push)`：到最近海岸的有符号内陆距离（+ 内陆 / − 海上），供海面波浪、泡沫、摩托艇浅滩夹取和区域名用。
- **地形**（`natH`）：以原来的东岸剖面为底（园内平地 0；东滩 x 52→`shoreX` 由 0 升到 0.3m；东侧海里 −(x−shore)·0.085），北/南岸再刻一条 4m 宽沙埂（水线 0 → 0.3m，再用 3m 缓回底面）；离南北岸 7m 以上的园区内部与改版前完全一致。`walkH` 在栈桥之后先查 `islandH`，再 `natH`；`isDeepWater = walkH < −0.35`，所以三面海岸都能走到水线（北岸可走到 z≈−129，南岸 z≈+145），再往外被深水挡住。`WORLD = { minX:-131, maxX:212, minZ:-134, maxZ:148 }`。
- **地形网格**（`environment.js`）：`terrain-beach` 东滩/东海床（x 50..340, z −180..180，原网格）；新增 `terrain-beach-north`（x −160..50, z −172..−108）与 `terrain-beach-south`（x −160..50, z 124..176）两条沙岸条带（顶点色按 `natH` 干沙/湿沙/浅水/深水着色，与东滩同一套沙色）；`terrain-land` 草地网格在园区内保持 y=−0.02，园区外按 `natH−0.25` 下沉（藏在沙带与海面之下）。
- **海面**：`ocean` 平面扩到 x −170..450、z −435..435（170×220 段）；顶点着色器用 `coastI` 算离岸距离：`off = smoothstep(0, 26, −i)` 调波浪幅度，并向内陆 `−6·smoothstep(0, 24, i)` 下沉，绝不穿出园内地面/沙滩；片元着色器的 `vDepth = max(0, −i)` 驱动三面的岸线泡沫带。
- **小地图**（`park.js drawParkMap` + `mapnav.js MAP_BOUNDS`，两处同步）：范围扩为 `{ x0:-150, x1:230, z0:-178, z1:190 }`（`__park.map.state.bounds` 同值）；底图先铺整幅海面渐变，再用 `northShore → shoreX → southShore` 画半岛陆地多边形（西侧连大陆），四座小岛按 `ISLANDS` 椭圆画在海上。导航节点/路线（都在园区陆地上）不变，`navTargets` 仍 31 个。
- **区域名**（`zoneName`，`#zone` 静态池 15→22 个 `.zone-i`）：先判四座小岛（`islandNorm < 1.08`）→ `coastI < -3` 且不在栈桥 →「环岛外海」→ `z < -110`「北岸沙滩」→ `z > 129.5`「南岸沙滩」→ 其余沿用原园区分区（栈桥仍是「海风码头 · 栈桥」）。
- 回归：`natH` 在园区所有既有设施点与改版前一致（如 (92,−92)=0.073、(60,−80)=0.256、(84,45)=0.124；机械区/主街/广场均为 0），主街/喷泉/机械区/沙滩/栈桥/灯塔 teleport 均 `onGround=true`；从 (36,−100) 向北走 2.6s 到 (36,−107.8) 仍在步道，从 (0,122) 向南走到 (0,129.6) 可继续到南岸沙滩；北岸/南岸/岛上的小狗跟随正常（`dist 2.06, blocked 0, inDeepWater false`）。

## 海面元素（L1，`js/sea.js`，`__park.sea`）

`createSea(ctx)` 在 `buildPark` 之后、`buildRides` 之前调用（`main.js` 里 `ctx.sea = sea` 供摩托艇读障碍），静态道具直接用公园的 `GeoBuilder`（`ctx.B`）合批；动态的是一批小 Group，全部在 `sea.update(dt, elapsed, night, noon)` 里按 `dt/elapsed` 更新。除可到达小岛上的棕榈 / 礁石（给岛上行走进出加 `col` 圆）外不给玩家加碰撞。

| 元素 | 数量 | 位置 / 动效 | 备注 |
|---|---|---|---|
| 可到达小岛 | 4 | 椰风岛 `(188,84)` rx12/rz9.5 峰高 2.8m（东海偏南）、海鸥岛 `(190,−82)` rx9/rz8 峰高 2.2m（东海偏北）、**听潮岛** `(−40,−164)` rx14/rz10 峰高 2.6m（北海）、**珊瑚岛** `(−10,172)` rx13/rz10 峰高 2.5m（南海）。沙穹（`sandBeach`）+ 浅滩沙裙 + 草顶（`islandGrass`）+ 环岸礁石 + 棕榈，合并进 `B`；几何与 `world.js` 的 `ISLANDS` / `islandH()` 共用同一组 `(rx, rz, h)` | 可行走、可停靠、画进小地图 |
| 航标浮筒 | 16 | 红 `steelCoral` / 绿 `steelMint`：东岸 8 个（栈桥航道 `(118.5,7.5)(118,33)(168,13.5)(166.5,34)`、灯塔外海 `(128,−57)(150,−45)`、南湾 `(139,84)(160,93)`）+ 北岸 4 个（x −72/−36/8/54，距北岸 10–11m）+ 南岸 4 个（x −78/−38/6/52，距南岸 11–12m）；随浪上下 + 轻摆，顶部小灯夜晚变亮 | 摩托艇圆形障碍 r0.85 |
| 帆船 | 7 | 东：`(166,50)(134,−50)(190,30)`；北：`(−94,−148)(78,−140)`；南：`(−82,164)(86,168)`，锚地缓摆 + 主帆/前帆轻飘 | 障碍 r2.4（实时位置） |
| 系泊小渔船 | 3 | 码头凉亭外 `(167,27.5)`、北岸 `(58, northShore−7.5)`、南岸 `(52, southShore+7.5)`，随浪起伏 | 障碍 r1.7 |
| 巡航快艇 | 4 | 东：`(186,−22)` 16×30、`(146,84)` 18×8；北：`(48,−148)` 26×10；南：`(62,164)` 34×11（都避开小岛与岸线）；船头沿切线、随浪起伏 | 障碍 r2.0（实时位置） |
| 远岛 / 礁石 | 9 组 | 东外海 5 组 `(348,−86)(386,92)(318,−196)(366,206)(410,−6)` + 北/南外海 4 组 `(70,−330)(−110,300)(250,−305)(225,330)`，rock + hedge 合并进 `B`，雾里成海平线剪影 | 都在可航行边界之外 |
| 海鸥 | 10 | 东 6 组 + 北/南 4 组 `(−28,−136)(26,154)(−88,152)(−92,−142)` 盘旋。造型重做：流线白身 + 圆头 + 扇形尾羽合并成一个白网格，黄色尖喙，两段式翅膀（灰色内翼 + 深色翼尖，每只 4 片翼网格，`rotation.y=π` 镜像左翼），每只 6 个 mesh、共享几何与材质；动画 = 绕圈 + 高度起伏 + 转弯压坡度（`rotation.z = −cos(a)·0.32`）+ 拍翅/滑翔包络（`env = ((0.5+0.5·sin(0.42t+…))²`，拍翅时内翼 `0.13+0.58·env·sin(7.6t)`、外翼滞后 0.75rad，滑翔时展平为 0.13/0.07 上反角） | 不进障碍表 |
| 岸边泡沫圈 | 24（`InstancedMesh` × 1） | 栈桥木桩两侧 6 + 东水线 8 + 北岸水线 6 + 南岸水线 4，缩放/透明度脉动，夜晚变暗 | 1 个 draw call |
| 码头道具（静态合批） | 13 | 栈桥栏杆救生圈 4 组、摆渡浮桥护舷/轮胎/系缆柱 5 组、泊位旁系泊小浮标 2 个（`(108.2,40.4)(107.9,48.6)`） | 无碰撞体 |

- `waveY(x,z,t)`（`sea.js` 导出）与 `environment.js` 海面顶点着色器同公式，`off = smoothstep(0, 26, −coastI)`；改波浪/海岸线时两处要一起改。
- 调试：`__park.sea.counts`（`buoys 16 / sailboats 7 / skiff 3 / motorboats 4 / gulls 10 / farIslands 9 / reachableIslands 4 / foam 24`）、`__park.sea.islands`、`__park.sea.snapshot`（各类实时位置与 y）、`__park.sea.obstacleList(out)`。
- 实测（1440×900，Playwright，pageerror 0）：1.5s 内帆船位移 0.13–0.17m、快艇 3.0–7.0m、海鸥 3.5–5.8m；桌面 fps ≈144 / drawCalls ≈283（起步广场视角，三角 481k），触屏 844×390 fps ≈144；三面海岸截图见 `.agents/shots/L3-north-coast.png`、`L3-south-coast.png`、`L3-east-beach.png`。

## 海风摩托艇（L2，`js/jetski.js`，`rides.jetski`）

- **舰队：3 艘可玩摩托艇**（`rides.jetski / jetski2 / jetski3`，`rides.jetskiFleet`，各自独立状态 / 各自泊位 / 各自互动锚点与设施）：
  | 艇 | 涂装 | 泊位（船头） | 互动锚点（干沙） | 小地图/导航 |
  |---|---|---|---|---|
  | `jetski` 珊瑚号 | 珊瑚红身 + 奶油白盖条 + 青绿侧条 + 芥末黄点缀 | 东岸 `(shoreX(44)+3.9 ≈ 110.71, 44)` 朝 +x | `(106,44)`「金湾沙滩·水线」 | `be_jet (102.5,44)` 节点 |
  | `jetski2` 青浪号 | 青绿身 + 奶油白点缀 + 珊瑚红侧条 | 北岸 `(30, northShore(30)−3.8 ≈ −126.60)` 朝 −z | `(30, northShore(30)+4.2 ≈ −118.60)`「北岸沙滩」 | 新增 `north_beach (2,−116)` 节点（连 `g_lookout`），从观景台北侧缺口走到北岸 |
  | `jetski3` 金浪号 | 芥末黄身 + 珊瑚红点缀 + 深蓝侧条 | 南岸 `(−30, southShore(−30)+3.8 ≈ 141.88)` 朝 +z | `(−30, southShore(−30)−4.2 ≈ 133.88)`「南岸沙滩」 | 新增 `south_beach (0,133)` 节点（连 `p_spawn`），从入口广场南侧缺口走到南岸 |
  - 每艘艇的泊位都有一组**醒目停靠标志**（静态并入 `B`）：沙地上 2.3m 彩色停靠圈（`steelCoral/steelTeal/steelYellow` + 白细圈）、一块「海风摩托艇 / JET SKI · 珊瑚号(青浪号/金浪号) · 骑上出发」双语小牌（`B.sign` → `drawSignText` 安全排版，牌面朝园区方向，两根立柱有碰撞）、一根 3.6m 彩色三角旗杆（`fabricCoral/Teal/Yellow`，杆有碰撞）、船头外侧 2 个同色系带小旗的航标浮标。
  - 互动：`interactables` 3 条（id `jetski / jetski2 / jetski3`，prompt「骑上摩托艇（免费）」，锚点半径 **6.4m**），`#prompt-text` 增加 `.pr-i[data-pr="jetski2|jetski3"]`；`fac` 3 条（`海风摩托艇 · 珊瑚号 / 青浪号 / 金浪号`），`navTargets` 31→33（导航终点仍是各艇初始锚点快照）；`tryInteract` 仍走 `rides[it.id]`，`ride.kind === 'jetski'` 统一 `toast('jetski')`。`rides.list` 含全部 3 艘（未乘坐时随浪起伏）；`main.js` 为每艘都挂 `setPlayer / onBump / onEdge`。`R` / `__park.teleport` 的 `returnJetskisHome()` 把**所有**艇与锚点复位回各自初始泊位。`__park.jetski`（珊瑚号状态）、`__park.jetskis`（3 艘数组）、`__park.jetskiFleet`。
  - **上艇判定（两种都算命中，取最近的一艘）**：① 到该艇的**动态锚点** < 6.4m 且高度差 < 1.6m；② 站在**艇身旁**：到艇本体 `(ride.x, ride.z)` 的水平距离 < **6.4m** 且 `|玩家 y − 艇 y| < 2.2`（`main.js findNearestInteractable()`，按 `id.startsWith('jetski')` 查 `rides[id]`）。锚点在艇停泊（未乘坐）时每 0.5s 由 `findStandSpot(艇位置)` 重新落到「离艇最近的干沙」并写回 `interactables` 的 x/z/y/r（`jetski.update`；东滩扫描上限从 x≤101 放宽到 x≤109，能落在水线旁的干沙）；`exit()` 时直接写成落点；`returnHome()` 复位为初始锚点。实测：东/北/南三处泊位在锚点、紧贴水线的浅水处、艇身旁 3–4m、北/南岸水线处都命中对应艇且 prompt 出现；走远 14m 不再提示；开出去/岛岸下艇后锚点即落在落点（如椰风岛 `(178.5, 81.8) r6.4`），原地再按 E 可回艇；`R` 后锚点回初始泊位附近（东 `(106.4, 42.5)`、北 `(30.2, −121.4)`、南 `(−29.8, 136.7)`，r 6.4）。
- **造型**：程序化 `GeoBuilder` 合并网格，艇身 / 点缀 / 侧条 / 座椅按上表配色（`_b / _a / _m / _s`），奶油白引擎盖条、青色仪表屏、镀铬灯框暖白前大灯（`glassLamp` 夜里发光）、车头两侧示廓灯、镀铬船头拖环、船尾喷口。**前风挡是真正的弯曲挡风板**：`CylinderGeometry(0.4, 0.4, 0.38, 10, 1, true, −0.62, 1.24)` 的一段圆柱弧面（青色半透明 `screen`，DoubleSide，向后倾 0.46 rad ≈ 26°），上/下沿各一根镀铬圆管 + 两根侧撑杆连到引擎盖；不再是球/椭球罩（之前那颗黑球是 `glass` 大球，已被替换）。握把位置不变（`L(−0.34,0.97,0.33) / R(0.34,0.97,0.33)`），正坐握把姿态保持（手–握把 0.108m）。
- **乘坐与坐姿**：`tryInteract` → `boardRide`；`audio.rideStart('jetski')`（走 `sfx` 总线）；`toast('jetski')`「摩托艇出发！…」。乘客挂 `seat (0, 1.08, -0.35, ry 0)`；`character.js` 的 `animate()` 在 `P.sitting` 时不再用 `P.heading` 覆盖 `root.rotation`（旧版侧坐的根因）；`P.setRidePose('jetski')`（`boardRide` 按 `ride.id` 调，`setSitting(false)` 清零）混出驾驶姿态：`armLx/armRx −1.0`、`armLz/armRz ∓0.12`、`foreLx/foreRx −0.42`、身体前倾 +0.14；`__park.player.hands()` / `rides.jetski.gripPositions()` 可验证；实测 `rootLocalRotY 0`、前向点积 1、`driveBlend 1`、手–握把 0.108m。摩天轮等其它乘坐 `driveBlend 0 / ridePose null`，不受影响。
- **驾驶**：`main.js` 乘坐分支把 `inp` 作为第 3 参传入 `activeRide.update(dt, t, inp)`。`thrust = inp.mf ?? (f − b)`（W/S、↑↓、摇杆上下）、`steer = inp.ms ?? (r − l)`（D/→ 与摇杆右 = +，A/← 与摇杆左 = −）。纵向 6.4 / 4.2 m/s²（9 / 7 制动），`MAX_F 14`、`MAX_R −4.2`，松手水阻 0.42·v + 0.55 m/s²。**转向**：前向 `(sin h, cos h)`，右侧向量 `(−cos h, sin h)`，`h` 增大是左转，所以右转执行 `h −= yawRate·dt`；`yawRate = steer·(0.25 + 0.95·min(|vf|/6,1))·1.15`，倒车取反；侧倾 `roll = +steer·spK·0.42`；速度存世界向量，转船头后分解出侧滑 `vl`（`exp(−5dt)` 衰减、封顶 `0.38|vf|+0.4`）。
- **海域（`ARENA`，三面海）**：外框 `x[−140, 214] × z[−188, 192]`，再按 `coastI(x,z) > −3.2` 把艇从任何一段岸线（东/北/南 + 半岛两角）的浅滩推回海里（沿对应海岸法向）。外框撞到 = `onEdge('border')` →「已到海域边界，往回开吧」；浅滩夹取 = `onEdge('shore')` →「前面水太浅了，往回开吧」（静态池 `jetski-edge` / `jetski-shallow`，节流 1.5s，`edges`/`oob` 计数，**不动 `bumps` / `lastBump`**）。
- **可见障碍才碰撞并点名**：`onBump(tag)` → `toast('jetski-hit', 1700, {name})`「撞到「…」了，慢一点」，`BUMP_NAME = { pier 栈桥, dock 浮桥, ferry 摆渡船, buoy 浮标, sailboat 帆船, skiff 小渔船, motorboat 快艇, island 小岛岸边 }`。栈桥 AABB `x 102..160.5, z 16.8..23.2`、摆渡浮桥 `x 139.5..148.5, z 24.4..26.9`（外扩 0.9m）、`sea.obstacleList()`（浮标/帆船/小渔船/巡航快艇，实时位置与视觉一致）、摆渡船 `ferry.boatPos()` r3.6、四座小岛岸线（归一化半径 1.04）。推出 + 1.25 小反弹、0.35m 子步积分、碰撞速度 ×0.55、节流 700ms。
- **浮沉 / 尾迹 / 相机**：`y = waveY+0.06`，pitch = 浪坡 + 油门抬头，roll = 转向侧倾；尾迹 40 片 InstancedMesh 固定池（每 0.62m 一片，1.25–1.6s 淡出）；追尾相机 `pos = 艇后 6.3+1.3·spK`、`y = max(艇 y+2.55+0.35·spK, waveY(cam)+1.25)`，栈桥上方抬到 ≥2.85、小岛沙穹上方抬到 `islandH+1.4`；`smooth 7`，FOV 58→64。
- **下艇 / 停靠 / 再上艇**：`canExit()` 恒真。`exit()` 的 `findStandSpot` 在主大陆东滩（原扫描）、北岸沙埂（`z = northShore(x)+1.4…6.6`）、南岸沙埂（`z = southShore(x)−1.4…6.6`）与四座小岛（`d ≤ 0.86, islandH ≥ 0.22`）里取离艇最近、干沙且无碰撞的点；玩家落在那里并面朝艇，艇停到该岸线外浅水（东 `shoreX+3.8`、北 `northShore−3.8` 船头朝 −z、南 `southShore+3.8` 船头朝 +z、岛 `d=1.07`），**互动锚点跟着挪到落点**（r4.4），原地再按 E 回艇；`board()` 从停靠点出发。`R` 与 `__park.teleport` 先 `exitRide()` 再 `returnHome()`（艇回泊位、锚点回 `(106,44)`）。
- **小地图箭头朝向**：`drawMinimap` 的玩家三角不再用 `player.heading`（乘坐时不再更新），改为读 `player.root.matrixWorld` 的 +z 轴投影到 XZ（`playerFacing()`，`updateWorldMatrix` 后取值）——摩托艇转向时箭头跟随艇头；视野扇形改用 `camera.getWorldDirection()` 的水平投影。`__park.state.heading` 也改为这一真实朝向（弧度，`atan2(fx, fz)`）；`__park.mapArrowAngle()` 返回 `{ headingDeg, camDeg }`（画布角度 = `atan2(fz, fx)` 度；与航向关系 `headingDeg = 90° − h_deg`，因为地图北朝上、箭头画向 +X）。实测骑珊瑚号 W+D：艇航向 1.571→0.842（−41.8°），箭头 `headingDeg` 0→41.78（+41.8°，正好对应右转）；再 W+A 回 −37.03；步行 (0,80) 朝 −z：`headingDeg −90°` / `camDeg −90°`，与原行为一致；摩天轮乘坐时同样有真实朝向。
- **音频（全部摩托艇统一）**：`audio.js` 用 `isJetski(id) = id.startsWith('jetski')` 判断（`jetski / jetski2 / jetski3` 都走同一套）：`rideStart` 启动音（sawtooth 62→148Hz + 短噪声）、引擎循环 sawtooth→lowpass→`jetskiGain`（`sfx` 总线）按 `pos.jetskiSpeed` 调增益 0.028→0.133、音高 64→192Hz；`rideStop` 把引擎 gain 压到 0；`main.js` 的 `jetskiSpeed` 取当前 `activeRide.kind === 'jetski'` 的速度；撞到可见物体 / 边界浅滩时 `audio.jetskiBump(true/false)`（低频 + 带通噪声，均在 `sfx` 总线）。`audio.engine` 暴露 `{ rideId, gain, freq, ctx }` 便于验证。实测三艘艇：上艇 `gain 0.028 / freq 64`，W 加速到 ~9.8 m/s 时 `gain 0.098 / freq ≈150`，下艇后 `rideId null / gain ≈0.001 → 0`。
- **调试**：`__park.jetski`（state：x/y/z/heading/vf/vl/steer/thrust/roll/pitch/bumps/lastBump/lastBumpName/edges/edge/oob/visitedIsland/anchor/home/arena）、`__park.rides.jetski.debugSet(x,z,h)`、`onBump`、`onEdge`、`gripPositions()`、`returnHome()`。
- **实测**（Playwright，1440×900 桌面 + 844×390 触屏，pageerror 0）：
  - 坐姿：`facingZ=[0,0,1]`、`rootRotY=0`、`driveBlend=1`、手–握把 0.108m；前/侧/后/俯视截图 `L3-jetski-front34.png`、`L3-jetski-side.png`、`L3-jetski-top.png`、`L3-jetski-back.png`。
  - 转向：h0=π/2 时 W+D `dh −1.075`（z +1.84）、W+A `dh +0.864`（z −1.13）；触屏右推 `steer 0.8 → dh −0.586`、左推 `steer −0.8 → dh +0.597`。
  - 四岛远航（从近海直开）：听潮岛 → `lastBump='island'`、toast「撞到「小岛岸边」了，慢一点」、区域「听潮岛」、E 下艇落点 `(−29.5, y 1.31, −160)`、`onGround=true`、`nearest='jetski'`、岛上走 0.6s 到 `(−27.98, y 0.82)`、原地 E 回艇（艇 `(−26.78,−158.97)`）；珊瑚岛落点 `(0.66,1.25,169.7)` 区域「珊瑚岛」；椰风岛 `(178.52,1.39,87.14)`；海鸥岛 `(185.41,1.1,−76.56)`，四座岛均可下艇/行走/回艇。
  - 岸线与边界：从 (0,−135) 朝北岸开停在 `z=−124.67`（北岸 −121.47 + 3.2），`edges=1, edge='shore'`、toast「前面水太浅了，往回开吧」、`bumps` 不变；南岸停在 `z=143.61`（南岸 ≈140.4 + 3.2）同理；北边界 `z=−188` 时 `edge='border'`、toast「已到海域边界，往回开吧」；东 x=208 同理。撞浮标/帆船/栈桥 →「撞到「浮标」/「帆船」/「栈桥」了，慢一点」。
  - 北岸下艇：落点 `(1.6, 0.09, −120.43)` 区域「北岸沙滩」；南岸下艇：`(0.2, 0.09, 139.04)` 区域「南岸沙滩」；`R` 回入口后艇回 `(110.71,44)`、锚点回 `(106,44)`。
  - 回归：摆渡船/摩天轮/巡航/地图 F/夜间/小狗/导航全正常；`npm run check:games`（19 文件 / 20 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿。

## 已知取舍

- 触屏不提供镜头距离缩放（小地图有双指捏合）；镜头距离用默认 7.2 m。
- 游戏面不做双主题（沿用项目硬约束 11），HUD 配色固定海滨海报色。
- 旋转引导靠 CSS `orientation: portrait` + `body.touch` 判定，不强制 `screen.orientation.lock()`（需全屏权限）。
