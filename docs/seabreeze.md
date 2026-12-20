# 海风湾游乐园 3D（`public/games/seabreeze/`）

第三人称 3D 海滨游乐园自由漫游。独立页面、整页打开（入口是 `public/games/seabreeze/index.html`，`kind: 'iframe'`，自带 `#backlib` 返回游戏库）。**全园免费**：没有币/票/付费系统，所有设施、气球、小吃、沙滩饮料站的咖啡 / 鲜榨果汁直接互动即可（`game.coins / tickets` 仅为兼容旧自检 API 保留恒 0）。**吃吃喝喝没有任何增益**（不加速、不跳更高）：咖啡和果汁买完会摆到沙滩休憩区的小桌上，配着两张躺椅慢慢享用。

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` | HUD 结构（品牌 / 时段 / 设施胶囊与介绍卡 / 提示条 / toast 文案池 / 小地图 / 键盘提示 / 触屏控件 / 旋转引导 / 帮助 / 加载） |
| `css/style.css` | 单刻度响应式 HUD（全部尺寸走 `--s`） |
| `js/main.js` | 渲染器、输入（键盘 + 鼠标 + 触屏）、交互状态机、第三人称相机、HUD、`window.__park` 调试 API |
| `js/character.js` | 程序化人物、移动/跳跃/坐姿、长椅坐姿与躺椅躺姿（`setResting / endResting`，`restBlend / lieBlend`）；`inp.mf/ms` 支持摇杆模拟量 |
| `js/dog.js` | 程序化宠物犬：造型、跟随 / 待命 / 坐下 / 瞬移、腿 / 尾巴 / 耳朵动画；`__park.dog` 调试字段 |
| `js/sea.js` | L1 海面元素：浮标 / 帆船 / 小渔船 / 巡航快艇 / 远岛 / 海鸥 / 岸边泡沫圈 / 码头救生圈与护舷；`waveY()` 与海面着色器同公式；`__park.sea` 调试字段 |
| `js/islands.js` | 四座可登小岛的主题化布置（`buildIslands(ctx)`，`sea.js` 在沙穹之后调用，全部合批进 `B` 静态几何）：草坪贴合 `islandH()`、凉亭 / 观鸟台 / 灯塔亭 / 花棚、真实休息点（`pushRestPoint`）、石板 / 木板小径、棕榈、花坛、路灯（夜亮）、双语岛名牌、救生圈、彩旗、礁石；`__park.islandFeatures` 暴露各岛设施坐标 |
| `js/jetski.js` | L2 可骑摩托艇 `rides.jetski`：造型、驾驶物理、边界 / 障碍反弹、尾迹、追尾相机、下艇落点 |
| `js/park.js` `rides.js` `npc.js` `environment.js` `world.js` `textures.js` `audio.js` | 场景 / 设施 / 游客 / 环境 / 碰撞 / 贴图 / 程序化音频 |
| `js/fountain.js` | 海风喷泉水景（`createFountain(scene)` → `{ group, update, sample, ... }`；水柱/叠水水幕/抛物线水弧/水滴/水雾/涟漪着色器/夜间辉光与 2 盏点光，由 `main.js` 每帧 `fountain.update(dt, elapsed, night)` 驱动，`__park.fountain` 暴露） |

## 操作

**桌面（键鼠）**

| 输入 | 动作 |
|---|---|
| `W A S D` / 方向键 | 相对镜头方向移动 |
| `Shift` | 奔跑（6.6 m/s，步行 3 m/s） |
| `Space` | 跳跃 |
| 鼠标左键 / 拖动 | 锁定指针（Esc 释放）或按住拖动转视角：向上拖仰望天空、向下拖俯视；乘坐时环视。**副屏上不锁定指针**：Chrome 在非主显示器上 Pointer Lock 会把指针瞬移到主屏原点（如 `(18, 97)`），`onSecondaryDisplay()`（`screen.availLeft/availTop != 0`、`screenX/screenY < 0`、或 `screenX/Y >= screen.width/height`，且 `screen.isExtended !== false`）命中时跳过 `requestPointerLock()`，直接用左键拖动转视角兜底；提示条 `#lockhint` 切到「按住鼠标左键拖动转视角 · 滚轮缩放」。可用 `?lock=0` / `?lock=1` 强制关闭/开启锁定，`__park.pointerLock` 看状态、`__park.setPointerLock(on|null)` 切换（null=自动）；每次 `pointerdown` 重新判断（窗口拖到副屏/主屏即时生效）。 |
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
| `E` | 互动：乘坐 / 下车、领气球 / 吃小吃（免费）、沙滩饮料站买咖啡或果汁（免费，饮品摆到沙滩休憩区小桌）、巡航时退出（骑摩托艇时再按 `E` 下艇回沙滩）；长椅坐下休息 / 沙滩躺椅躺下休息，休息中再按 E 起身 |
| `E` | 互动：乘坐 / 下车、领气球 / 吃小吃（免费）、巡航时退出；骑摩托艇时再按 `E` 下艇回沙滩 |
| 骑摩托艇时 `W` `S` `A` `D` | `W` 油门（最高约 14 m/s）、`S` 刹车 / 倒车（约 −4.2 m/s）、`A` `D` 转向（带侧倾与少量侧滑惯性），松手滑行减速；鼠标拖动环视 |
| `N` / `C` / `M` / `H` / `R` | 时段三态 / 自动巡航 / 静音 / 说明 / 回入口（地图打开时 `N/C/M/H` 仍可用；`R` 与移动 / 奔跑 / 跳跃 / `E` 一起暂停） |
| `H` / 右上 `? 说明` / `Esc` | 打开 / 关闭操作说明弹窗（`#help`，`aria-expanded` 同步在 `#btn-help` 上）；`H` 或 `Esc` 都能关，焦点在「开始游玩」按钮上时 `Enter` 也可关 |

**操作说明是模态的**：`#help.show` 期间 `W A S D` / 方向键 / `Shift` / `Space` / `E` / `R` / `F` / `L` / `N` / `C` / `M` 全部不生效（打开瞬间清空 `keys`、待执行跳跃并释放指针锁），只有 `H` / `Esc` / `Tab` 与聚焦按钮的原生 `Enter`·`Space` 可用；关闭后恢复。

**地图打开期间（大地图 `body.map-open` 或 1× `#mm-list` 弹窗打开）**：`W A S D`、方向键（作为列表导航）、`Shift`、`Space`、`E`、`R` 被拦截且不写入 `keys`，角色不移动、不跳、不互动；打开瞬间清空 `keys` 与待执行跳跃，关掉后恢复（按住中的键需要重新按下）。`keydown` 里 `e.target` 为 `INPUT/TEXTAREA` 时忽略，`e.repeat` 不重复触发。

**手机 / 平板（横屏，`body.touch`）**

- 左下虚拟摇杆：移动（模拟量：推一点慢走，推到一半（`mag ≥ 0.5`）即满速步行 3 m/s，推到底自动奔跑 6.6 m/s）；松手即停。骑摩托艇时摇杆 `ny` 向上推 = 油门（模拟量）、向下拉 = 刹车 / 倒车、`nx` 左右 = 转向；左推左转、右推右转。
- 画面任意处拖动：转视角（向上拖仰望天空、向下拖俯视）；乘坐时环视。轻点（位移 < 10px）是"单击设施看介绍"（直接展开并 pinned）。
- 设施介绍不再自动常驻：首次走进设施半径只在屏幕上方弹出单行名称胶囊（ⓘ + 设施名，高 ≥ 44px，**被动提示不可点击**，几秒后自动收起）；要打开介绍卡片，轻点场景里的设施（触屏从底部出抽屉，见下）。
- 右下动作键：`跑`（点按切换，再点取消）、`跳`、`互动`（乘坐/下车/领气球吃小吃/饮料站买咖啡果汁（摆到沙滩休憩区小桌）/退出巡航/坐下休息/躺下休息/起身）。有可互动目标时 `互动` 键金色脉冲、提示条也可直接点。
- 长椅 / 躺椅：靠近长椅或沙滩躺椅点「互动」坐下 / 躺下休息（全部沙滩躺椅都可躺），再点「互动」、按跳或推摇杆起身；休息时仍可拖动画面转视角看天。
  - **「跑」= 常跑开关**：开启后**只要摇杆有前进输入**（`fwd > 0.1`，轻推即可，不必推到底）就以 6.6 m/s 奔跑，不再乘摇杆幅度；再点回到步行。开启态按钮加 `.on`（芥末黄高亮 + 外圈光晕）且 `aria-pressed="true"`，首次开启 toast「已开启奔跑：摇杆向前推一点就全速跑，再点一次取消」（取消 toast「已取消奔跑」）。
  - 推到底自动奔跑（`joy.mag > 0.97` → `inp.run = true`）保留，与 `跑` 开关叠加；摇杆向后 / 不动时不触发奔跑（后退仍是步行 3 m/s，静止 0）；键盘 `Shift` 逻辑不受影响。
  - 旧实现的两个问题（用户反馈「跑按钮点不点都没啥用」）：① `character.js` 的 `targetSpeed = Math.min(1, dl) * speed` 把奔跑速度也乘了摇杆幅度——`mag 0.5` 时开跑只有 3.3 m/s（开/关 3.3 vs 1.5），且 `runBlend` 以 `speed > 4.2` 判定，根本看不到奔跑动画；② 多数人推摇杆本来就会推到底，`mag > 0.97` 已经自动 6.6 m/s，再点「跑」完全没变化。现在步行/奔跑都用 `speedScale`：奔跑恒为 1（6.6 m/s），步行模拟量映射 `clamp((mag − 0.12) / 0.38, 0, 1)`（`mag 0.5 → 3.0`、`mag 0.3 → 1.42`），键盘仍是满速。
- 小地图：右侧 `+ / −` 按钮（44px）或双指捏合在两档间切换（角落小地图 ↔ 自带侧边栏的大地图）；「目的地」按钮 / 轻点地图标记 / 侧边栏列表开始导航，导航条箭头指路并显示实时距离。触屏 1× 布局仍是 `目的地 | + − | 导航条` 一行；桌面专属的 `地图 F` 按钮与 `kbd` 提示在 `body.touch` 下隐藏（`.map-bar` 用 `display: contents`，`+ −` 与目的地按钮仍绝对定位在 `.minimap-wrap` 上，位置与改版前逐像素一致）。
- 右上按钮：时段 / 巡航 / 声音 / 说明 / 清屏 / 全屏（触屏下隐藏 `kbd` 键位与 fps）。「全屏」按钮（`#btn-fullscreen`）进入 / 退出全屏，见下节「手机浏览器全屏」；「清屏」按钮见「清屏按钮（截图模式）」一节。
- 小地图：角落小地图**右侧边缘紧贴着一枚竖排 `+ / −` 胶囊**（两枚 44px 按钮，距地图面板外框 0.3`--s`，像地图自带的缩放控件）；点 `+ / −` 或双指捏合在两档间切换（角落小地图 ↔ 自带侧边栏列表的大地图）。触屏 1× **不显示「目的地」按钮**（`#mm-list-btn` 收成 0×0 + 透明 + `visibility:hidden` + `pointer-events:none`，仍留在 DOM 里供浏览器翻译；键盘 L 在触屏 1× 直接 no-op，`toggleDestList(true)` 也拒绝打开，#mm-list 弹窗只属于桌面）：目的地入口改为**轻点地图标记直接导航**，或点 `+ / 捏合 / F` 放大到大地图后用侧边栏列表。导航条 `#nav-hud`（宽 20`--s`）在触屏 1× 排在缩放胶囊右边、与小地图垂直居中；屏幕宽 ≤560px（窄竖屏）时改排到小地图下方。桌面专属的 `地图 F` 按钮与 `kbd` 提示在 `body.touch` 下隐藏（`.map-bar` 用 `display: contents`）。
- 右上按钮：时段 / 巡航 / 声音 / 说明 / 清屏 / 全屏（触屏下隐藏 `kbd` 键位与 fps）。「全屏」按钮（`#btn-fullscreen`）进入 / 退出全屏，见下节「手机浏览器全屏」；「清屏」按钮见「清屏按钮（截图模式）」一节。
- 竖屏时显示 `#rotate-hint`「请把设备横过来」，可点「继续竖屏」关闭（`body.allow-portrait`）。
- `body.touch` 由 `main.js` 判定：`(pointer: coarse)` 或 `(hover: none) && maxTouchPoints > 0`。
- 开局引导：加载遮罩移除后自动弹出 `#help` 操作说明（触屏显示「触屏操作」段，桌面显示键位表），点「开始游玩」或按 `Esc` / `H` 关闭；之后点右上「? 说明」或按 `H` 可再打开。

## 手机浏览器全屏（Fullscreen API）

手机浏览器里顶部状态栏 + 地址栏占掉了大量空间（横屏 844×390 / 667×375 尤其明显）。现在用 Fullscreen API 让游戏进入真全屏（隐藏系统状态栏和浏览器地址栏，像 App 一样），并支持随时退出。

- **入口**：右上按钮区（`.btns`）最后一个按钮 `#btn-fullscreen`，与「时段 / 巡航 / 声音 / 说明」同一行。未全屏显示 `⛶ 全屏`（`title`＝「进入全屏，隐藏手机状态栏与浏览器地址栏」，`aria-label="进入全屏"`，`aria-pressed="false"`）；全屏时按钮加 `.on`（金色描边）并切换到 `⤢ 退出`（`aria-label="退出全屏"`，`aria-pressed="true"`）。文案是 `.fs-i[data-f=off|on]` 两个静态节点（同 `#btn-mute` 的做法，只切 class，翻译不丢），按钮宽约 60px（844×390，高 44px），触屏下 `min-height: calc(var(--s)*3.9)` ≥ 44px。
- **自动请求**（**所有端，含桌面**；浏览器支持 `requestFullscreen`/`webkitRequestFullscreen` 时）：用户手势里请求一次（`fsAutoTried` 只试一次，失败/被拒静默 `catch`，不弹错、不阻塞游戏）：
  1. 关闭开局说明的「开始游玩」按钮 `#help-close` 点击时（桌面与触屏相同，`requestFullscreen({ navigationUI: 'hide' })`；桌面 `fullscreenchange` 同样驱动 `syncFullscreenUi()`，按钮变「⤢ 退出」、`Esc` / 按钮退出都照旧）；
  2. 仅触屏：若用户用 `Esc` / `H` 关了说明，则之后**首次点击画面**（capture 阶段的 `window` click，跳过 `button / a / input / select / textarea`，避免和按钮自己的手势打架）再尝试一次（桌面不走这条，点了画面不会自动进全屏）。
- **请求方式**：`document.documentElement.requestFullscreen({ navigationUI: 'hide' })`，没有标准 API 时退回 `webkitRequestFullscreen()`；退出用 `document.exitFullscreen()` / `webkitExitFullscreen()`。请求成功/被拒的回调与 `fullscreenchange` / `webkitfullscreenchange` 都汇到 `syncFullscreenUi()`。
- **横屏锁定**：进入全屏的**状态跃迁**（`fsWasOn` false→true）时，触屏上尽力 `screen.orientation.lock('landscape')`（`catch` 忽略失败，不强制）；退出全屏（true→false）时 `screen.orientation.unlock()`（`catch`）。用 `fsWasOn` 去重，`fullscreenchange` 与 promise 回调各触发一次时不会重复 lock/unlock。桌面不做方向锁。
- **布局重排**：`syncFullscreenUi()` 给 `<html>` 和 `<body>` 加/去 `.fullscreen`，并调用 `syncViewportSize()`：更新 `camera.aspect` + `updateProjectionMatrix()`、`renderer.setSize(innerWidth, innerHeight)`、按新视口把地图缩放重新吸附到 1× / `mapZoomMax()` 两档；`resize`、`orientationchange`、`screen.orientation.change` 也走同一个 `syncViewportSize()`（原来两处各自挂的 `resize` 监听合并为这一处）。HUD 仍全部 `position: fixed; inset: 0` + `env(safe-area-inset-*)`，全屏后自动跟随新视口。
- **退出方式**：① 点右上「⤢ 退出」按钮；② 按 `Esc` / 手机返回键（浏览器自己退出全屏，`fullscreenchange` 把 class、文案、`aria-pressed` 同步回来）；③ 帮助弹窗 `.help-touch` / `.help-keys` 里各加了一行「全屏」说明。
- **iOS Safari 降级**：iPhone Safari 没有 `Element.requestFullscreen`（`fsSupported === false`）。此时自动请求直接跳过；点「⛶ 全屏」按钮不报错，只弹 toast 文案池 `#toast .toast-i[data-k="fs-unsupported"]`：「当前浏览器不支持网页全屏 · iPhone 可点「分享 → 添加到主屏幕」后从主屏幕全屏打开」，其余游戏照常可玩。按钮保持「全屏」文案与 `aria-pressed="false"`，不假装进入全屏。
- **调试**：`__park.fullscreen` 返回 `{ active, supported, autoTried }`；`__park.enterFullscreen()`（静默）/ `__park.exitFullscreen()` / `__park.toggleFullscreen()`。`body` / `html` 上的 `.fullscreen` 为状态 class。

## 清屏按钮（截图模式）+ 右上按钮高度统一

### 1. 清屏（只留 3D 画面，方便截图）

- **入口**：右上按钮组 `.btns` 新增 `#btn-hide-hud`（位于 `? 说明` 与 `⛶ 全屏` 之间）：`<span class="hide-lbl">▣ 清屏</span> <kbd>U</kbd>`（静态文案，JS 从不改 `textContent`，只切 `body.hud-hidden` 与 `aria-pressed`；`body.touch` 下 `kbd` 隐藏、按钮高 44px）。
- **快捷键**：`U`（此前未占用）。`#help` 打开时同其它键一样被模态吞掉；地图打开时 `U` 仍可切换。`.keys` 底部键位面板补 `U 清屏`，`.help-keys` 与 `.help-touch` 各补一条「清屏」说明。
- **隐藏范围**：`setHudHidden(true)` 只给 `<body>` 加 `hud-hidden`，CSS：`body.hud-hidden #hud, body.hud-hidden #hud *, body.hud-hidden #backlib, body.hud-hidden #vignette { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }` —— 品牌块、chips、右上按钮 + fps、设施名称胶囊、介绍卡、prompt、toast、lockhint、小地图 + 缩放胶囊 + 导航条 + 目的地弹窗、键位面板、触屏摇杆 / 动作键、`#backlib`、`#vignette` 全部隐藏，只留 `#scene` 3D 画面。**不用 `display:none`**（文字仍在渲染树里，浏览器翻译不受影响；实测隐藏前后 `display` 不变）。进入清屏时还会 `keys.clear()`、`jumpQueued=false`、摇杆归零（退出清屏瞬间不会残留移动）；不改相机 / 角色状态。
- **清屏态下的镜头操作（T 组返工）**：画面拖动 / 滚轮照常可用 —— 桌面按住鼠标左键拖动转视角（`applyLook`，清屏态不请求指针锁）、滚轮拉近拉远（`cam.dist`）；触屏单指在画面上拖动转视角（`touchLook` ← `applyLook`）。但点 / 轻点画面**不拾取设施**（`pointerup` 的 `if (tap && !hudHidden) pickFacilityAt`），也不会恢复 HUD。角色动作键在清屏态被 `keydown` 最前面拦截：只留 `U`（恢复 / 切换），`WASD / 方向键 / Shift / Space / E / R / N / C / M / H / F / L / Esc` 均不生效（不移动、不跳、不互动、不切时段 / 巡航 / 静音 / 说明 / 地图），`Space` 与方向键照旧 `preventDefault()`。
- **恢复（只有两个入口；点画面任意处不再恢复）**：
  1. 右下角 **`#hud-restore`「显示界面」按钮**（在 `#hud` 之外所以不受隐藏影响）：常态 `opacity:0; visibility:hidden; pointer-events:none`；清屏时 `opacity:0.92`、`visibility:visible; pointer-events:auto`、mustard 文字/边框（hover/focus `opacity:1`），桌面 96.4×35.2px、触屏 `min-height: 3.9--s`（844×390 实测 68.6×44.1px）。它固定在右下角、pointerdown/pointerup/click 都在按钮自己身上，不会穿透到 canvas（实测点它不触发拾取 / 不跳 / 不移动 / 不锁指针）；
  2. 再按 `U` 键（`toggleHudHidden`，外接键盘同样可用）。
- **与现有模态互不干扰**：清屏只切 `body.hud-hidden`。`body.map-open`（放大地图）时清屏：`map-open` 保留，恢复后 `.brand/.chiprow/.topright/.keys` 回到 0.2 暗化；`#help` 在 `#hud` 外，清屏时 `openHelp()` 照常可见；`.fullscreen` 与清屏互不影响。
- **调试**：`__park.hideHud`（只读布尔）、`__park.setHideHud(on)`、`__park.toggleHideHud()`；状态 class 为 `body.hud-hidden`。
- **实测**（Playwright `channel:'chrome'` headless，脚本 `.agents/hud/verify_t.mjs`，**全部断言通过、pageerror 0**）：
  - 桌面 1440×900：按 `U` 后 `__park.hideHud === true`；`#hud-restore` 可见 `opacity 0.92 / visibility visible / pointer-events auto`（矩形 1324.5, 845.6, 96.4×35.2）。鼠标在画布上按住拖动 10 步 → `cam.yaw` **0 → −0.504**（转视角），`hideHud` 仍为 true、`infoCard=null`、无指针锁（`document.pointerLockElement === null`）；滚轮 300 → `cam.dist` **9 → 11.97**；单击画布 → 仍隐藏、`infoCard=null`、`onGround=true`、位置不变、`locked=false`；按住 `W` 400ms + `Space` → `distanceWalked` 0、位置不变、仍 `onGround=true`、仍隐藏（角色动作被拦）。
  - 恢复：鼠标点 `#hud-restore` → `hideHud=false`、`#hud` 可见、按钮自身回到 hidden；`infoCard=null`、位置不变、`onGround=true`、`locked=false`（未穿透到画布）。恢复后正常点击设施点（stall8 气球小铺）→ `infoCard='气球小铺'`、`infoPinned=true`、指针锁成功；再清屏后点同一设施点 → 仍隐藏、`infoCard=null`、`locked=false`；`U` 恢复。
  - 触屏 844×390（`hasTouch`，CDP `Input.dispatchTouchEvent`）：轻点 `▣ 清屏` 后 `#hud-restore` 68.6×44.1px、opacity 0.92；单指拖动 8 步 → `cam.yaw` **0 → −0.645**（转视角）、仍隐藏、未拾取未跳；轻点画面 `(422,195)` → **仍隐藏**、`infoCard=null`、位置 / `distanceWalked` / `onGround` 不变；轻点 `#hud-restore` → 恢复（`#hud` 与 `#joy` 可见）、位置不变、无拾取无跳；外接键盘 `U` 可隐藏 / 恢复。
  - 截图（保留在 `.agents/shots/`）：`seabreeze-hud-clear-desktop-1440x900.png`、`seabreeze-hud-clear-hidden-desktop-1440x900.png`、`seabreeze-hud-clear-touch-844x390.png`、`seabreeze-hud-clear-hidden-touch-844x390.png`、`seabreeze-hud-clear-touch-667x375.png`（旧版点画面恢复时为 0.3 透明度），T 组返工版：`seabreeze-hud-clear-t-hidden-desktop-1440x900.png`、`seabreeze-hud-clear-t-hidden-touch-844x390.png`（0.92 恢复按钮）。

### 2. 电脑端「全屏」按钮比别的按钮小一圈（根因与修复）

- **根因**：`.btns button` 原来没有统一高度，行高由内容撑开。带 `<kbd>` 的按钮（时段 / 巡航 / 声音 / 说明 / 清屏）内容高由 `kbd` 决定：`font: 700 1.1--s/1.5` → 行高 1.65`--s` + 上下 padding 0.16`--s` = **1.81`--s`**，加按钮 padding 0.96`--s` 与 2px 边框 → **2.77`--s` + 2px**（桌面 `--s=16` → 46.3px）。`#btn-fullscreen` 里只有 `.fs-lbl`（`line-height:1.2`，字号继承 1.05`--s` → 内容 1.26`--s`）没有 `kbd` → 只有 **2.22`--s` + 2px = 37.5px**，比其它按钮矮 **8.8px**；行内 `align-items:center` 又把它居中，顶边低 4.4px（用 Playwright 注入旧样式复测：全屏 37.50px / top 34.77 vs 其余 46.27px / top 30.39）。字号本来就是同一个 16.8px，问题只在高度。
- **修复**：`.btns button` 加 `min-height: calc(var(--s) * 2.77 + 2px)` 与 `line-height: 1.2`（`align-items:center` 已保证文字与 kbd 同一中线）；触屏的 `body.touch #hud .btns button { min-height: 3.9--s }` 优先级更高，仍是 44px 触摸目标。宽度随内容自然（全屏按钮 82.2px）。
- **实测 1440×900**：6 个按钮（时段 / 巡航 / 声音 / 说明 / **清屏** / 全屏）高度全部 **46.31px**、top 全部 **30.39px**（spread 0.00）、`font-size` 16.8px、`padding` 7.68px 13.6px、`line-height` 20.16px 一致；全屏按钮与其他按钮等高。1920×1080 同样 46.31px 一致。触屏 844×390 / 1024×768 全部同高（44.06 / 56.91px）、top spread 0.00。
- **「开始游玩」自动全屏（T 组返工，所有端）**：`helpCloseBtn` 的 click 自动请求去掉了 `!isTouch` 限制；stub `requestFullscreen` 实测（桌面 1440×900 + 触屏 844×390）点 `#help-close` → `req=1`、参数 `{ navigationUI: 'hide' }`、目标是 `documentElement`、`body/html.fullscreen` + 按钮 `.on`/`aria-pressed=true` + `__park.fullscreen.active=true`/`autoTried=true`；之后 `exitFullscreen()` 状态复位且不再请求、点「全屏」按钮可再次进入（`req=2`）、点画布不再触发自动请求（`autoTried` 只一次）。
- **新增按钮后的窄屏防重叠**：`@media (max-width: 1080px)` 下 `body.touch .topright .btns { gap: 0.35--s }` + `body.touch #hud .btns button { padding-left/right: 0.55--s }`（仅触屏窄屏）。实测 1024×768 触屏：`.topright` 左缘 583.9 vs `.chiprow` 右缘 552（不重叠）；667×375：323.7 vs 305.3（不重叠）；844×390 不收紧，439.2 vs 305.3。**已知老问题（非本次引入）**：568×320 与 390×844 竖屏下 `.topright` 会压到 `.chiprow`（去掉清屏按钮用 5 个按钮也重叠），本次未处理。

## 开局引导 / 操作说明弹窗（`#help`）

- **自动弹出**：`main.js` 的 boot 在 `#loading` 淡出并移除（`done` 后 900ms）时调用 `openHelp()`；`#help` 加 `.show`、`#btn-help` 置 `aria-expanded="true"`、清空 `keys`/`jumpQueued` 并释放指针锁、焦点自动落到「开始游玩」（触屏可滚动查看后点它）。`openHelp / closeHelp / toggleHelp` 是唯一出入口（`H`、`? 说明` 按钮、`开始游玩`、`Esc`、打开时的 `Enter`/`Space`）；关闭时若焦点还在弹窗内会 `blur()`。
- **模态**：`keydown` 第一段专门处理 `isHelpOpen()`，其余游戏键（移动/跳/E/R/F/L/N/C/M）在弹窗打开时不触发，`↑↓←→` / `Space` 不会滚动背后页面。
- **内容**（`index.html`）：顶部 `.help-lead` 说明「全部免费 + 之后按 H 或点右上 ? 说明再打开、Esc 关闭」；`.help-touch`（`body.touch` 显示）覆盖左下摇杆（推满奔跑）/ 右侧拖动（乘坐环视）/ 跑 / 跳 / 互动 / 长椅·躺椅（点「互动」坐下 / 躺下，再点「互动」、按跳或推摇杆起身）/ 提示条可点 / 设施介绍名称胶囊（首次接近在屏幕上方显示设施名、不可点击、自动收起；轻点场景设施打开介绍卡）/ 小地图（右侧紧贴的 + / − 胶囊与双指捏合两档切换、轻点地图标记或大地图侧边栏列表导航、导航条）/ 右上按钮 / 清屏（点「▣ 清屏」隐藏全部界面，清屏时仍可拖动转视角；点右下角「显示界面」按钮或外接键盘 U 恢复，点画面本身不恢复）/ 全屏（点「⛶ 全屏」进入、全屏后变「⤢ 退出」，Esc/返回也能退出；点「开始游玩」关闭说明时自动请求一次全屏，桌面端同样如此，iPhone 用分享→添加到主屏幕）/ 横屏提示 / 外接键盘 F·L·↑↓·Enter·Esc；`.help-keys`（桌面显示）覆盖 WASD·方向键 / Shift（含铁板鱿鱼加速）/ Space / 鼠标左键·拖动（锁定指针 + Esc 释放 + 乘坐环视）/ 滚轮 / E（所有游乐设施免费可玩：摩天轮、过山车、跳楼机、大摆锤、旋转木马、碰碰车、摆渡船；气球、小吃、饮料站咖啡 / 果汁免费（饮品摆到旁边沙滩休憩区小桌）；长椅 / 躺椅：按 E 坐下 / 躺下休息，再按 E、Space 或移动键起身）/ 设施介绍名称胶囊（不可点）与点击场景设施查看 / 小地图按钮栏与悬停高亮 / F / L / ↑↓ Home End / Enter / Esc / N / C / M / R / H。两段都提到「H 或右上 ? 说明可再次打开」。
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
| 小地图 | 左下（下方按钮栏 `目的地 L / 地图 F / + −`） | **左上**（返回入口下方；legend 隐藏；**右侧紧贴竖排 `+ / −` 胶囊，无「目的地」按钮**，导航条排在胶囊右边） |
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
4. 触控事件（CDP `Input.dispatchTouchEvent`）：推摇杆 → `player.distanceWalked` 增加、松手停止；拖动画面 → `state.camYaw` 变化；`跳` → `onGround=false`；`跑` → `__park.touch.sprint`、`.on`、`aria-pressed`、toast；传送到摩天轮互动点 → 提示条出现、点提示条或 `互动` 键 → `state.mode === 'riding'`。
   跑按钮实测（844×390 触屏，推摇杆后读 `player.speed`）：off `mag 0.5` → 3.00、`mag 0.8` → 3.00、`mag 0.3` → 1.42、`mag 1.0`（推到底）→ 6.60；点「跑」开启后 `mag 0.5 / 0.3 / 1.0` 均 6.60；开启态静止 0、向后 `mag 0.8` → 3.00（不误跑）；再点关闭 `mag 0.5` → 3.00。桌面 `W` 3.00、`Shift+W` 6.60 不变。按钮 47.5×47.5px（≥44）、`elementFromPoint` 命中自身不被遮挡。
5. 竖屏触屏：`#rotate-hint` 覆盖视口；点「继续竖屏」后 `display:none`。
6. 桌面回归：`body.touch` 不出现，键盘 W 移动、Shift+W ≈ 6.6 m/s、鼠标拖动转视角、触屏控件不可见。
7. 地图快捷键与桌面体验（1366×768 / 1920×1080 / 2560×1440，Playwright `chromium.launch({ channel: 'chrome' })`）：
   - 快捷键：`F` 开/关大地图（`__park.mapOpen`、`body.map-open`、`.minimap-wrap.zoomed`），打开时焦点落在 `.map-dest`（选中项或第一行）、`aria-pressed` 同步；用 `Object.defineProperty(document, 'pointerLockElement', …)` + 桩 `exitPointerLock` 验证打开前指针锁被释放。`L` 开关 `#mm-list` 并同步 `aria-expanded`，打开后焦点在第一行 `.mm-item`；放大态 `L` 把焦点移到侧栏第一行。`↑↓/Home/End` 移动焦点（每张列表只有一个 `tabIndex=0`），`Enter` 选中并开始导航（`__park.nav.state.targetId`），同项再 `Enter` 取消；`Esc` 依次：关弹窗（焦点回 `#mm-list-btn`）→ 退出侧栏列表焦点 → 关大地图（焦点回 `#map-open-btn`）。`#map-close` 点击同样收起并还焦点。
   - 阻塞：地图打开时按住 `W`/`Shift+D`/`Space` 并点按 `E`、`R`，`__park.state.pos`、`distanceWalked`、`onGround`、`mode` 不变，`N` 仍能切时段；关闭后 `W` 与 `ArrowUp` 都能重新移动、`Space` 能跳。1× 弹窗打开时同样阻塞。
   - 悬停：`page.mouse.move` 到 `__park.map.facilityScreen(id)`，断言 `__park.mapHover === id`、`#map-tip` 文本 = 设施名且在视口内、`getComputedStyle(#minimap).cursor === 'pointer'`、canvas `toDataURL()` 前后不同（画了高亮圈）；移开后三者清零，点击标记仍走 `hitTestMapTarget` 开始导航。触屏轻点标记不产生 hover / tip。
   - 布局：1× 按钮栏（目的地 / 地图 / + / −）同一行贴在地图下方；放大态 rect 断言 `.minimap-wrap`、`#minimap`、`.map-side`、`#map-close`（在 `.map-side-head` 内）、`#map-zoom-in/out`（在画布内左下）、`#nav-hud`（在地图顶部、不压侧栏和缩放键）、`.keys`、`.topright` 都在视口内且互不重叠；`documentElement.scrollWidth === clientWidth`；`body.map-open` 时 `.brand/.chiprow/.topright/.keys` 的 opacity ≤ 0.3。
   - 触屏回归（`hasTouch: true`，844×390 / 667×375 / 1024×768 / 568×320）：`body.touch`、无横向溢出、`#map-open-btn` 隐藏、`#mm-list-btn` 0×0 + `visibility:hidden` + `pointer-events:none` 且 `elementFromPoint` 不命中、触屏按 L / 点隐藏按钮不会打开 `#mm-list`（`body.mm-list-open` 不出现）；`+ / −` 是贴在小地图面板右侧边缘的一枚竖排胶囊（按钮 rect 距 `.minimap-wrap` 外框 0.3`--s`，尺寸 ≥44px）；导航激活时 `#nav-hud`（在胶囊右侧，与小地图垂直居中）不与胶囊 / chips / 右上按钮 / 返回入口 / 摇杆 / 动作键 / toast 重叠；触控目标 ≥44px；CDP 触摸推摇杆角色移动、轻点地图标记开始导航、点 `+` 放大后 `body.map-open` + 侧边栏可点行导航 + `#map-close` ≥44px、点 `−` 回 1×、摇杆/动作键仍可见、双指捏合放大 / 捏合回 1×；`#mm-list` 即使被强行加 `.open` 在触屏 1× 仍不可见。桌面 1440×900 仍显示 `目的地 L / 地图 F / + −` 按钮栏，L/F 快捷键、按钮点击、弹窗列表（30 行）与行点击导航正常。
   - 其它回归：`N` 时段、`C` 巡航、`M` 静音、`H` 说明、场景滚轮改 `camDist`、小地图滚轮两档切换（放大后地图移到居中，要先移到新位置再滚）、鼠标拖动改 `camYaw`（拖完记得 `exitPointerLock()` 再继续测指针命中）、`R` 回入口、`E` 登上摩天轮。
8. 开局引导（844×390 / 667×375 / 1024×768 触屏 + 390×844 竖屏触屏 + 1366×768 / 1440×900 / 1920×1080 桌面，脚本 `.agents/taskc/sb-help.mjs` 的思路）：
   - 首次加载后等 `#help.show`（约 1.3s，loading 移除之后），断言 `__park.helpOpen === true`、`#btn-help[aria-expanded=true]`、焦点在 `#help-close`、loading 已移除、无横向溢出；竖屏触屏要先点 `#rotate-dismiss`（`#rotate-hint` z-index 60 在说明之上）。
   - 布局：`.help-card` 与 `#help-close` 的 rect 都在视口内且在卡片内（按钮固定在 `.help-foot` 不随内容滚动），触屏按钮高 ≥44px；`.help-scroll` `overflow-y:auto` 且 `scrollTop` 能滚到底、`#help-close` 的 y 不动；卡片 `scrollWidth <= clientWidth`。
   - 内容：桌面 `.help-keys` 可见 / `.help-touch` 隐藏，触屏相反；文本包含全部要点（桌面 35 词、触屏 29 词 / 含 F·L·Enter·Esc、8 类设施名、气球小吃与饮料站、胶囊、摇杆、双指捏合、横屏、外接键盘）。
   - 模态：弹窗打开时按 W / F / C / E 不移动、不开地图、不进巡航；关掉后 W 能走。关闭途径：点「开始游玩」、`H` 开/关、`Esc` 关、点 `? 说明` 再开、焦点在按钮上按 `Enter` 关。
9. 手机全屏（Playwright `addInitScript` 桩 `Element.prototype.requestFullscreen` / `Document.prototype.exitFullscreen` / `Document.prototype.fullscreenElement` / `screen.orientation`，同时另跑一次不桩的真全屏；844×390、667×375、1024×768 触屏 + 1440×900 桌面 + 844×390 无 API 环境，脚本在临时目录，不进仓库）：
   - 初始：按钮「⛶ 全屏」、`aria-pressed=false`、无 `.fullscreen`、`req=0`；触屏点「开始游玩」→ `requestFullscreen` 调用 1 次且参数 `{ navigationUI: 'hide' }`、`screen.orientation.lock('landscape')` 1 次，`html/body.fullscreen`、按钮 `.on` + 「⤢ 退出」+ `aria-label=退出全屏`；桌面关闭说明不自动请求、不做方向锁。
   - 按钮来回切换：退出调用 `exitFullscreen` 1 次、状态复位、`unlock` 1 次；再点重新进入；外部退出（直接调 `document.exitFullscreen()`，等同 Esc/返回）后 class/文案/`aria-pressed` 同步；自动请求只发生一次（退出后再点画面不再请求）。
   - 无 API（删掉 `requestFullscreen`/`webkitRequestFullscreen`）：关闭说明不报错；点「全屏」只弹 `fs-unsupported` 提示、不进入假全屏、`pageerror` 0；之后键盘 W 仍能移动。
   - 布局（全屏态）：各视口 `scrollWidth <= clientWidth`；`#btn-fullscreen` 高 ≥44px（触屏）、在视口内；右上 5 个按钮互不重叠；`.topright` × `.chiprow`、`.minimap-wrap` × `#backlib`、`#joy` × `.touch-actions`、`.minimap-wrap` × `#joy` 均不重叠（667×375 下 topright x=330 vs chiprow 右缘 305）。帮助弹窗加入全屏说明后 `.help-card` / `#help-close` 仍在视口内、无横溢（844×390 / 667×375 / 1024×768）。
   - 实测：**123/123 断言通过**，`pageerror` 0；真全屏（不桩）下 `__park.fullscreen.active === true`、`#scene` 画布 = 视口尺寸、`aria-label=退出全屏`；`npm run check:games`（17 文件 / 18 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿。

`window.__park.touch` 暴露 `{ isTouch, joy: { active, nx, ny, mag }, sprint }`，`__park.state` 原有字段不变。

## 小地图缩放 + 侧边栏说明

- **放大的是显示区域（面板尺寸）**，不是固定小方块里放大内容：`.minimap-wrap` 上设 CSS 变量 `--mz`，`#minimap` 的 CSS 宽高 = `calc(var(--s) * var(--map-k) * var(--mz))`（`--map-k`：桌面 12.6 / 触屏 9.8），面板盒子随内容撑开；`width/height` 与面板 `left/top` 有 150–180ms 过渡（双指捏合时 `body.map-pinching` 关掉过渡）。
- 倍率只有两档：`1×`（角落小地图）和 `mapZoomMax()`：
  - 高度上限 `vh * 0.9` 减面板 padding/border；宽度上限 `vw * 0.94` 再减侧边栏 17`--s` + flex gap 0.7`--s` + 分隔线 padding 0.7`--s` + 1px；取较小值 ÷ 1× 画布宽，上限 6×。桌面 1440×900 约 3.9×（786px）、平板 1024×768 约 4.7×（669px）、手机 844×390 约 3.0×（333px）、667×375 约 2.9×（320px）。
  `setMapZoom(z)` 以 `(1+max)/2` 为界吸附到两档；`+` 直接到最大、`−` 直接回最小，到档后按钮 `disabled`；滚轮上/下、双指张开/捏合也只是在两档间切换（捏合按相邻两次距离比 ±12% 触发）；`resize` 重新吸附。
- **放大时的侧边栏** `.map-side`（默认 `display:none`，`.zoomed` 时显示，左侧有 1px 分隔线）：宽度 17`--s`，高度 = 地图画布高度（`height: calc(var(--s) * var(--map-k) * var(--mz))`，否则列表会把面板撑成长条并跑到屏幕外——踩过）。结构：标题 + 图例 → **设施信息卡**（未选时提示，选中后显示名称/英文名/描述/实时距离/「关闭」按钮）→ **设施列表**（按 游乐设施 / 地标 / 服务 / 摊位 分组，由 `ctx.facilities` 动态生成（含海风饮料站、沙滩休憩区、3 艘海风摩托艇），`overflow-y:auto` 内部滚动，右侧显示距离）。
- **步行导航（`js/mapnav.js`）**：
  - `mapnav.js` 是纯函数模块（不依赖 DOM/Three，可 Node 直接 import）：`mapXY / mapToClient / clientToBacking / clientToMapWorld` 投影；`buildRoute(px,pz,tx,tz)` 在人工步道图（主街 / 喷泉环 / 步道 / 栈道 / 沙滩 / 码头 / 机械区环路 + 各设施入口）上 Dijkstra 寻路；`buildNavTargets(facilities, interactables)` 生成导航目标（去掉 `zone` 远景地标；有互动锚点的设施用锚点作终点，其余用手工入口 `NAV_OVERRIDES`；饮料站 `drinks → (56.8, 16)`、休憩区 `rest → (63.8, 5)` 为手工入口；3 艘摩托艇各自一个目标）。
  - 选中方式：点大地图/小地图上的设施标记（`hitTestMapTarget`，22 CSS px 内取最近）、桌面 1× 点小地图下方「目的地」按钮（或 `L`）弹出 `#mm-list` 列表、或放大后点侧边栏列表项（两套列表共用 `navTargets`，都调 `selectDestination(id)` / `toggleDestination(id)`）。**触屏 1× 不提供 `#mm-list` 弹窗**（没有「目的地」按钮；目的地从放大后的侧边栏列表或直接点地图标记进入，外接键盘 `L` 在触屏 1× 为 no-op，放大态仍聚焦侧栏第一行）。再点已选中的侧边栏项、`#nav-cancel ×`、`#map-nav-clear`（结束导航）都会取消。
  - 导航条 `#nav-hud`（箭头 + 名称 + 距离 + ×）：1× 时在桌面浮在小地图上方、触屏排在缩放胶囊右侧并与小地图垂直居中（`left: calc(100% + 5.25--s)` 相对 `.minimap-stage`）；放大后浮在大地图顶部居中。**箭头指向**：不用最近的图节点（它在玩家走过节点后还在身后，会导致箭头来回指——踩过），而是 `lookaheadPoint()` 沿「玩家 → 路点」折线取前方 6m 处作为目标（`nav.nextX/nextZ`）；`trimRouteFrom()` 先把在玩家身后、绕路才经过的前导节点剪掉；方位相对**真实相机视线**（`camera.getWorldDirection` 的水平分量，不是 `cam.yaw`），右向量 = `(-fz, fx)`，`atan2(R·V, F·V)` 得 0° 正前、+90° 向右（顺时针，匹配 CSS `rotate()`）。`updateNav()` 在 10Hz HUD tick 里跑：每 0.9s 或离开上次起点 2.5m 重算 `buildRoute`，剪掉 2.2m 内已走过的路点，步行模式下进入 `arriveR` 自动 `completeNav()`（toast「已到达」）。
  - 绘制：`drawMinimap` 在玩家与路点/终点间画金色实线折线（深色描边 + `#f2b84b`，宽 6.8/12.8 × `k`），目标设施点加脉冲描边、终点画珊瑚色圆点 + 脉冲环；**只有导航激活时才有动画**。
  - 侧边栏信息卡与导航共用 `nav.target`：放大时显示所选设施的英文名 / 描述 / 实时距离 /「结束导航」。
- 地图画布保持纯图形：底图只画区域/道路/地标色点，**不写任何汉字**（`drawParkMap` 的 `dot()` 只画圆、不画字；地标名在侧边栏），**不画游客点**（`drawMinimap` 无 crowd dots）和**树木提示点**（`drawParkMap` 已删 trees hint），避免小地图显得乱。
- 小地图上**不画可互动的脉冲光圈**（曾在 `ctx.interactables` 处画过 7 个一直扩散的黄圈，用户反馈太乱已删）；图例只留 设施 / 摊位 / 地标，互动提示由世界里的 `#prompt` 和 `互动` 键负责。
- 交互：`#minimap` 设 `pointer-events:auto; touch-action:none`，`wheel` 阻止冒泡（不带动镜头缩放）；Pointer Events 跟踪多指与位移，单指轻点（位移 <10px 且未捏合）用于点选标记。放大时缩放按钮挪到地图左下角（`.minimap-wrap.zoomed .map-zoom-ctl`，距左/下 0.6`--s`），远离右侧侧边栏；放大时「目的地」弹窗按钮和 `#mm-list` 隐藏（侧边栏列表接替）。**触屏 1× 布局**：`.minimap-wrap` 左上（`--map-k: 9.8`）；`#mm-list-btn` 隐藏成 0×0（`opacity:0; visibility:hidden; pointer-events:none`，不用 `display:none`，翻译仍能读到「目的地」文本），`#mm-list` 弹窗在触屏 1× 永不可见（CSS 用 `body.touch .minimap-wrap:not(.zoomed) .mm-list` 兜底 + JS `toggleDestList` / `mapListShortcut` 拒绝打开）；`.map-zoom-ctl` 绝对定位在 `.minimap-wrap` 右外侧 `left: calc(100% + 0.3--s)`、`top: 0.55--s`（与地图画布顶对齐），两枚 3.9`--s` 圆形按钮叠成一枚深色竖胶囊（`background: var(--panel); border-radius: 999px`，中间 1px 分隔线，`−` 在 1× 为 `disabled` 但保持 0.5 不透明度可见）；导航条 `.mm-nav` 相对 `.minimap-stage` 定位在 `left: calc(100% + 5.25--s)`（= 0.55 padding + 0.3 间距 + 3.9 胶囊宽 + 0.5 间距）、`top: 50%; transform: translateY(-50%)`，宽 20`--s`，与小地图垂直居中。实测 844×390 / 667×375 / 568×320（`--s` 11.3px）：按钮距面板外框 3.4px（0.30`--s`）、按钮 44.1×44.1px，胶囊底 y=147.0；导航条 (190.8, 86.4, 226×51.7)；568×320 下胶囊底与欢迎 toast 顶（150.7）仍留 3.7px，摇杆顶 169.7。1024×768（`--s` 14.59px）：按钮 56.9px、间距 4.4px（0.30`--s`）。屏幕宽 ≤560px（窄竖屏）时导航条改排到小地图下方（`transform: none`；避免右溢出），缩放胶囊仍在右侧。导航条/侧边栏的距离拆成「数字值节点 + 静态 m 单位」。
- 调试：`__park.mapZoom / mapZoomMax / setMapZoom(z)`、`__park.map.{state, worldToScreen, screenToWorld, facilityScreen, targetScreen}`、`__park.nav.{state, targets(), select(id), cancel()}`；另保留 `selectedFacility / selectFacility(id) / clearSelection() / destScreenPos(id) / facilityScreenPos(id) / pickDestAt / pickFacilityAt(cx, cy)`。`__park.state` 新增 `infoCard`（展开中的设施名）、`infoPinned`、`facilityTip`（胶囊显示中的设施名）；`body` 上会有 `mm-list-open / navigating / info-open / map-zoomed` 状态 class。

## 设施介绍：小胶囊 + 展开卡（不再常驻挡视线）

- **旧行为**：每 0.1s 取最近设施直接常驻显示 `#infocard`（触屏在 844×390 下压住视野）；点画面设施强制显示 7s。
- **新流程**（`main.js` 的 `updateInfoTick` / `showInfo` / `hideInfo` / `syncInfoUi` / `placeInfoTip`）：
  1. **名称胶囊 `#fac-tip`**：仅 `game.mode === 'walk'` 且首次进入某设施 `f.r` 半径时出现一次（ⓘ + 设施名，`min-height: calc(var(--s)*3.9)` → 手机 44px）。同一设施在当前进入期间只提示一次；离开到 **1.25× 半径**外后重新武装。乘坐 / 巡航、导航中、放大地图打开、目的地列表打开时都不自动弹胶囊（条件在 `infoAllowed()`；离开这些状态时若仍在半径内会补弹一次）。
  2. **胶囊是被动名称提示，不可点击、不可聚焦**（S 组返工：「展开按钮不要了，这个功能不要了」）：节点从 `<button>` 改成 `<div id="fac-tip" role="status" aria-live="polite">`，删掉 `.tip-hint`「展开」文案与 `aria-label`，删掉 `infoTip` 的 `click` 监听（不再调 `showInfo` / `audio.click`），CSS 去掉 `cursor:pointer`、`#fac-tip:focus-visible` 与 `.show` 的 `pointer-events:auto` —— 胶囊恒为 `pointer-events:none`，点/划到它身后的画面照常转视角。`#fac-tip-name` 仍是「只在设施切换时写一次」的值节点，其余为静态节点，未改成逐帧写 `textContent`。
  3. **点画面里的设施**（`pickFacilityAt`，鼠标点击或触屏轻点）→ 直接展开并 **pinned**（`infoNote.pinned = true`，不自动收起，只能点 × 关闭）。这是现在唯一从胶囊视图进入 `#infocard` 的路径（仍是桌面顶部居中卡片 / 触屏底部抽屉，未改）。
  4. 关闭：`#info-close`（×）或自动收起。进入乘坐 / 巡航时自动收起。
- **胶囊位置（全端顶部居中，不压屏幕中心）**：
  - 根因：旧版触屏把胶囊放在底部 `16.5--s`（844×390 下 `y=159.5..203.6`、中心 47% 高度；667×375 44%、732×412 49%、1024×768 65%、390×844 75%），正好盖住画面中心/角色视野；桌面放在 `top: 12--s`（25% 高度）。
  - 现在基础规则统一：`top: calc(env(safe-area-inset-top, 0px) + var(--s) * 5.4 + var(--tip-drop, 0px))`（= 右上按钮行 top 0.9/1.9`--s` + 行高 + 0.6`--s` 间隙；手机上 61px、平板 78.8px、桌面 86.4px），入场动画从上方滑入（`translate(-50%, -0.6--s)` → `translate(-50%, 0)`），`max-width: min(24--s, 100vw - 34--s)` 保证居中时左右不碰左侧小地图 + 缩放胶囊（小地图列宽 ≈17`--s`）。
  - 竖屏（`@media (orientation: portrait)` 内）：chiprow 换行到 87.5px、小地图列到 174.9px，胶囊改排到 `top: 16.2--s + --tip-drop`（183px，紧贴小地图列下方）、`max-width: min(34--s, 80vw)`。
  - `--tip-drop`（`placeInfoTip()`，胶囊显示/换设施/`resize` 时跑一次，不是逐帧）：以胶囊水平范围为限，取 `.topright / .chiprow / .brand` 的底边最大值 + 间隙（0.15×min-height）− 基础 top，若为正则把胶囊往下顶到它们下面。默认中文单行 chip 时 drop=0（胶囊就在 5.4`--s`）；英译后 chip 换行（如 1440 桌面 chip 底 201.3、844 触屏 chip 底 69.7）时自动下移，避免与顶部其它 HUD 相交。
- **触屏避让**：抽屉展开时 `body.info-open`，CSS 把 `#joy`、`.touch-actions`、`#prompt`、`#toast` 设成 `opacity:0; visibility:hidden; pointer-events:none`（不是 `display:none`，保留翻译可达）；桌面卡片与 chips、右上按钮、小地图、导航条、prompt、toast、keys 也不相交。
- 几何验证（Playwright 量 rect，S 组返工后；`--s` 手机 11.3px / 平板 14.59px / 桌面 16px）：胶囊只剩「ⓘ 名称」，宽变窄（ferris 海风之眼 · 摩天轮：手机 160.7px、平板 206.9px、桌面 226.7px，高 44.1 / 56.9 / 62.4px）。
  - 844×390 / 667×375 / 732×412 触屏：`y=61..105.1`，中心高度 21% / 22% / 20%。
  - 1024×768 触屏与 1024×768 桌面：`y=78.8..135.7`，中心 14%。
  - 390×844 竖屏触屏：`y=183..227.1`，中心 24%。
  - 1440×900 桌面：`y=86.4..148.8`，中心 13%；1920×1080 桌面：`y=86.4..148.8`，中心 11%。
  - 全部在视口内、位于上半部且不进屏幕中间 1/3 区域；与 chips、brand、右上按钮、小地图、缩放胶囊、导航条、prompt、toast、动作键、摇杆、keys、返回入口零重叠（两两判交），`scrollWidth - clientWidth === 0`，触摸高度 ≥44px。
  - 行为：点/触胶囊中心命中的是 `#scene`（`elementFromPoint`），之后 `infoCard=null`、`body.info-open` 无、胶囊仍在；真实点选场景设施（`stall8` 气球小铺）在 1024×768 / 1440×900 / 1920×1080 桌面与 844×390 / 667×375 触屏均打开 `#infocard`（`infoPinned=true`、`cardShow=true`）。
  - 模拟长英译（zone「Mechanical Ride Area · Eye of the Sea Breeze」+ time「Golden Hour · Dusk Lights」+ 胶囊名「Eye of the Sea Breeze · Ferris Wheel」）后：1440 桌面胶囊被 `--tip-drop` 顶到 `y=210.7..273.5`（中心 27%）、844 触屏到 `y=76.2..121.2`（中心 25%），与 chip/brand/按钮零重叠、仍在上半部。
  - 截图：`.agents/shots/factip-sgroup2-*-{ferris,pendulum,sceneclick}.png`（各视口胶囊 / 点场景设施后卡片）、`.agents/shots/factip-sgroup-*-card-open.png`（点场景设施打开卡片）；更早的 `infotip-after-*` / `infotip-card-*` 为带「展开」旧版对照。

## 浏览器翻译兼容（英译 / 多语言）

- **原则**：翻译器只翻「稳定下来的文本节点」。任何 JS 反复整句重写都会把译文冲回中文；`display:none` 的文本会被跳过。因此会变的文本要么拆成「标签写一次 + 值节点」，要么做成静态节点池只切 class。
- **静态节点池**（隐藏项不用 `display:none`，用 `position:absolute; opacity:0; visibility:hidden`；`.on` 回到文档流）：
  - `#zone`：22 个 `.zone-i`（对应 `zoneName()` 的全部返回，含四座小岛 / 环岛外海 / 北岸沙滩 / 南岸沙滩），`zoneIdxByText` 查表后只 `classList.toggle('on')`。
  - `#timeofday`：3 个 `.time-i`，`setTime()` 只切 `.on`。
  - `#prompt-text`：21 个 `.pr-i` 模板（balloon / snack / coffee / juice / ferris / coaster / drop / carousel / ferry / pendulum / bumper / jetski / jetski2 / jetski3 + 触屏 / 桌面乘坐 + 巡航 + `bench` 坐下休息 / `lounge` 躺下休息 / `rest-up` 起身）；乘坐态设施名是独立的 `.pr-name` 值节点，只在设施变化时写入。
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
  - 窄竖屏（390×844，`allow-portrait` 时才可达）：放大后侧边栏地图很小，`.map-side` 改整列纵向滚动（`@media (orientation: portrait)`），避免卡片被裁掉；`@media (max-width:560px)` 把触屏导航条排到小地图下方（`transform: none`，缩放胶囊仍在右侧，实测两者不重叠）。
- **验收**：模拟翻译探针（TreeWalker 把真实英文写进文本节点，视口 390 触屏 / 844×390 / 667×375 / 768×1024 / 1024×768 触屏+桌面 / 1440×900 / 1920×1080，状态：默认、帮助打开、胶囊+prompt+toast、卡片展开、放大地图+导航、长名导航、目的地列表、1× 导航、取消 toast、乘坐提示）横溢 / 逐元素出视口 / 文本截断问题数均为 **0**；再触发走一步、按 N / M、切区域、开始 / 取消导航、买咖啡 / 果汁摆桌、进入设施展开卡片等 JS 更新后，`#zone / #timeofday / mute / prompt 模板 / toast 模板 / info 类别 / 侧栏分组 / End Navigation` 等标签仍是英文（动态设施名按设计只在切换时写一次）。

## 被裁 / 截断文本修复清单

- `#zone`（触屏 `max-width:12--s` + ellipsis nowrap）：长区域名如「机械游乐区 · 怒海狂涛」被截成半截 → 去掉 ellipsis，允许在 chip 内换行（chip 高度自适应）。
- `.nav-text b`（`max-width:11.5--s` + ellipsis nowrap）：长设施名被截断 → 去掉宽度上限与 ellipsis，允许换行；距离列独立成 `auto` 列不被挤压。
- `.map-dest-name` / `.mm-item-name`（ellipsis nowrap）：改为可换行 + `overflow-wrap:anywhere`，行高 1.3，grid 三列对齐（圆点 / 名称 / 距离）。
- `.mm-btn-text`（触屏按钮固定宽 5.9--s + 高 3.9--s）：「目的地」英译成 Destinations 会被裁 / 压到缩放按钮 → 按钮改为 `width:auto; min-width:5.9--s; max-width:9.2--s; height:auto; min-height:3.9--s`，文本可换行；缩放按钮与导航条起点相应右移（10.4--s / 19.4--s）腾位。**后续 Q 组**：触屏 1× 直接不再显示「目的地」按钮（收成 0×0 + 透明 + `visibility:hidden` + `pointer-events:none`，文本仍在 DOM 供翻译），缩放按钮改为紧贴地图右侧的竖胶囊、导航条排在胶囊右边；桌面按钮栏不变。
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
- **大摆锤 `pendulum`**（`-78, 52`，A 字支架 31m / 臂长 22m）：吊舱 12 个座位（`makeSeat` 挂 `gond`），乘坐取南侧 3 号座；环境摆幅 ±62°（`amp = 1.08`），乘坐时 `amp` 平滑升到 1.38（±79°），频率不变（`sin(t*0.78)`；只改振幅不改频率，避免相位跳变）。乘坐 60s 自动 `done`，也可随时按 E 下车；`exit()` 回南侧门洞外 `(PX, PZ+7.0)`（围栏缺口 ±2.4、拱门柱在 ±3.0，不在碰撞体内），互动点 `(-78, 59.0) r 3.0`。**A 字支架（legs / 底梁 / 斜撑 / 中横梁 / 顶梁）全部收在 `z = PZ ± 4.2` 两个竖直平面里**（以前从 ±3.2 收到 ±1.98，吊舱 r=3.5 会在摆到 12°/27° 时穿过斜撑和主腿，实测最大穿模 0.96m；现在最小径向净空 0.4m，轴管加长到 8.8m 贯穿两片支架）。**乘坐相机跟着吊舱走同一条圆弧**：`pos = (PX + sinθ·17.8, PY − cosθ·17.8, PZ + 6.4)`，`look = 吊舱中心 + 0.8m`（`θ = arm.rotation.z`）。相机在吊舱内侧 4.2m（半径 17.8 = 臂长 22 − 4.2），整个人随臂绕轴心弧线摆动：底部 y 8.2m 俯瞰座椅、摆到 ±79° 高点 y 22.6m 朝外俯视（俯角 0→27°），有失重/俯冲感；`main.js` 对该 ride `smooth = 18`（底部弧线速度 ~19 m/s，滞后 ~0.05s）。路径全程 `z−PZ = 6.4`：离 A 字支架面（4.5）≥1.9m、离拱门招牌顶（y 6.6 @ z+7.6）≥1.6m、最低 y 8.2m 离地；实测相机轨迹最小净空 1.6m（对 A 字支架），不穿模。
- **碰碰车 `bumper`**（中心 `-102, 0`，大棚 **25.2×16.4m**，面积 413.3m² = 旧 17.6×11.6m 的 **2.02×**；围栏中线 25.6×17.4m = 旧的 1.96×）：**共 4 辆**（`N_CARS = 4`：`cars[0]` 玩家车 + 3 辆 NPC），座位挂在玩家车车身上（y≈1.04）。尺寸常量在 rides 的 bumper 块顶部：`HX 12.6 / HZ 8.2`（沥青半宽/半深）、`FX 12.8 / FZ 8.7`（围栏半宽/半深，沿用旧的外扩余量 0.2/0.5m）、`COLX = [-12.2, -4.1, 4.1, 12.2]`、`ROWZ = [-7.8, 7.8]`（4 列×2 排立柱，中 Bay 留给南门）；顶棚/梁/招牌/灯串/黄围栏/大门缺口（`PX±2.4`）/地面 pad（`park.js`：`plaza 27.6×18.6 @ (-102, 0.2)`）/小地图圆点（`dot(-102, 0, 11.5)`）/`mapnav` 的 `bumper_pt` 与 `NAV_OVERRIDES.bumper` 都按新中心与尺寸重排；新围栏/立柱与周边其它碰撞体（树、灯、长椅、垃圾桶、摩天轮腿、过山车围栏/站台、路径）重叠 0 处。**乘坐后玩家自己开**：`main.js` 主循环把 `inp` 作为第三个参数传给 `game.activeRide.update(dt, elapsed, inp)`；`W/S`（或 ↑/↓）+ 触屏 `inp.mf` = 油门/倒车（`MAX_F 5.4 / MAX_B 3.0 m/s`，`ACC 7.5`，`BRAKE 9.0`，松手 `DRAG 2.4` 指数滑停），`A/D`（或 ←/→）+ 触屏 `inp.ms` = 转向（`TURN 2.0 rad/s`，只有滚动时才转，倒车反向；左转 = `ry` 增大，`A`/摇杆左为正）；活动范围 `BX = HX-1.35 = 11.25 / BZ = HZ-1.45 = 6.75`（车体半径 ≈1.25 → 外缘 12.5 / 8.0，不碰围栏 x±12.8 / z±8.7）；场边 8 根立柱（`x = PX±12.2, PX±4.1`，`z = PZ±7.8`，碰撞圆 r 0.22）按 `POST_CLEAR = CAR_R + POST_R = 1.22m` 圆形碰撞。**碰撞物理（不再撞一下 180° 掉头）**：玩家车状态是**速度向量** `vel (vx,vz)` + 车头朝向 `hdg`（`rotation.y`，前进方向 `(sin hdg, cos hdg)`），位置按速度向量移动；每帧把速度分解到车头前向/侧向（前向受油门/刹车/滑行 `DRAG 2.4`，侧向按 `GRIP 6` 衰减），转向只转车头，车头转时速度随车头方向重建；`__park.rides.bumper.speed` 返回车头方向分量。**撞围栏**：只把法向分量按恢复系数反转 `v_n → −REST·v_n`（`REST 0.45`），切向分量原样保留 → 斜撞只偏转并沿墙继续滑，正面撞是 0.45 倍弹回（不是硬 180°）；**撞立柱**：法线 = 柱心→车心，同样只反转法向并推出到 1.22m；**撞 NPC 车**（接触距离 `2·CAR_R = 2.0m`，NPC 巡逻速度用其巡逻环解析导数算出）：法线 = 两车中心连线（NPC→玩家），按**相对法向速度**给玩家法向冲量 `v += (1+REST_NPC)·(−v_rel·n)·n`（`REST_NPC 0.55`），合成速度上限 7.0 m/s（别被撞飞），擦边撞只偏一点，被 NPC 迎面撞会沿法线被弹开；两车再被推开到 2.0m。**碰撞后的平滑衔接**：`impact > 0.3` 时 `alignT = 0.45s`（车头以 ≤ `ALIGN 12 rad/s` 平滑转向速度方向，144fps 每帧 ≤ ~5°，速度方向/位置始终连续，不会瞬翻）并 `stun = clamp(impact·0.07, 0.10, 0.30)s`（这段时间油门削为 0，按住 W 不会立刻顶回墙造成贴墙抖动；结束后车头已大致朝反弹方向，可正常继续开）。`impact > 0.8 m/s`（法向接近速度）且 0.3s 冷却时 `bumpCount++` 并播 `sfx` 总线的 `audio.bumperHit()`（低频撞击 + 短方波 + 低通噪声）。`board()` 把玩家车放回场心 `(PX, PZ) = (-102, 0)` 朝北，`bumpCount` 清零；3 条 NPC 巡逻环 `rr = 6.4 + (i%3)·1.8`，`x = PX + cos(a)·rr·1.10`、`z = PZ + sin(a+i)·rr·0.64`（|x| ≤ 7.0/9.0/11.0、|z| ≤ 4.1/5.3/6.4，都在 BX/BZ 内；因 x/z 相位差 i，距场心最近分别 ≈4.0/2.5/2.3m，均 > 2.0m 接触距离，场心开局不会被撞）；不乘坐时 4 辆（含 `cars[0]`）都按各自巡逻环巡游。乘坐 25s 自动 `done`，也可按 E / 点「互动」随时下车；`exit()` 回南侧围栏外 `(PX, PZ+FZ+2.4) = (-102, 11.1)`（实测 `col.resolve` 推力 0），互动点 `(-102, 9.6) r 3.2`（门口南侧 0.9m）。追踪相机固定高度 2.9m（大棚梁底约 4.4m，不穿顶），水平位置夹在 `PX±(FX-1.1) = ±11.7 / PZ±(FZ-1.6) = ±7.1`（实测相机 y 2.90–3.07、x −113.7…−90.3、z −7.1…7.0，不越围栏/立柱）。设施信息卡半径 r 19（覆盖整个新场地，近处仍优先于摩天轮 r 34）。提示条/帮助里写明开法：桌面「开碰碰车 · W/S 前进倒车 · A/D 转向 · [E] 下车 · 碰撞 N 次」，触屏「推摇杆开车 · 点「互动」下车 · 碰撞 N 次」；调试/自测：`__park.rides.bumper.cars / speed / vel / heading / bumpCount / debugSet(x,z,heading,vx,vz)`（`debugSet` 只用于测试，游戏逻辑不调用）。
- **常驻 update**：`rides.list` 现含 `[ferris, coaster, drop, carousel, pendulum, bumper, ferry, lighthouseBeam]`（除灯塔光束外的 7 个设施），不乘坐时也会转：摩天轮 66s 一圈、旋转木马 0.42 rad/s、大摆锤环境摆动、摆渡船泊位起伏、碰碰车 4 辆环境巡游。**`main.js` 主循环的 `rides.list` 循环会跳过 `game.activeRide`** —— 乘坐中的 ride 已由 `game.activeRide.update(dt, elapsed, inp)` 步进一次，不跳过会同一帧双步进（摩天轮 / 摆渡船 = 速度翻倍，过山车 / 跳楼机推进两次）。改这里时两边要一起看。
- **音频**：`audio.rideStart` 给 `pendulum`（三音下行的摆锤启动音）和 `bumper`（两声上滑方波）各补了启动音，`audio.bumperHit()` 是碰碰车碰撞音（`main.js` 在 `createAudio()` 之后把 `ctx.audio = audio` 交给 `rides.js`），全部走 `sfx` 总线（不直连 destination）。
- **摩天轮轿厢正立**：24 个轿厢是 `wheelGroup` 的子节点，而 `wheelGroup.rotation.z = angle`，所以轿厢局部必须用**固定轮缘角 `i * STEP`**（不能再加 `angle`，否则世界角 = `2*angle + i*STEP`，脱离辐条按两倍速绕圈）并且 `rotation.z = -angle`（世界旋转恒 0）。旧代码写的是 `position(angle + i*STEP)` + `rotation.z = -(angle + i*STEP)`：世界旋转变成固定 `-i*STEP`，24 个轿厢各自歪在不同角度（约一半上下颠倒），且世界位置按 2 倍轮速绕圈。修好后任意轮转角下每个轿厢世界 up=(0,1,0)、乘客 `root` 世界 up 亦正立，`camera()` 仍走 `gondola.getWorldPosition()`。
- 14 个摊位仍是纯装饰（不互动），不在可玩设施列表内。

- 16 个摊位里只有「气球小铺」「海风小吃」有互动锚点（其余纯装饰、不互动）；「海风饮料站」的咖啡 / 果汁是两个独立互动点（见下节「商店分布与海风饮料站」）。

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
- 相机**全程同一套机位**（南侧 `TX+2.0`、`TZ+9.0`，带 `sin(t*0.22)*0.5` 轻微横摆），没有切点；垂直跟随由 `ride.update` 里的 `camY` 做**近似 1:1 跟随**：`camY += (y - camY)·(1 - exp(-dt·k))`，提升/停留 `k = 40`，自由落体 + 触底 + 缓降 `k = 26`（35 m/s 的落地瞬间约滞后 1.35m / 0.04s，视觉上跟着座椅砸下去）。落地**只靠这一个一阶指数滤波 + 座椅本身的单次阻尼下沉（0.3m，`SINK_TAU 0.12`）**承接，不引入二阶弹簧/回弹：相机垂直速度单调衰减、落地后无方向反转，所以不会再抖。`main.js` 对 drop 的相机 `smooth` 用 16（再叠加约 2.2m / 0.06s 滞后，总滞后 ≈0.1s）。**俯冲观感**：`ride.update` 按自由落体进度算 `dive ∈ [0,1]`（`dv²` 缓入，落地后 0.35s 内淡出，再经 `exp(-18dt)` 平滑），`camera()` 里机位上抬 `+0.35·dive`、视线点下压 `-2.8·dive` 并前移 `TZ-1.2·dive`（俯角 7.6°→约 23°），`main.js` 的 `wantFov = 58 + 10·dive`（以 `dt·8` 快速拉大，衰减回 58 用 `dt·3`）——高速时轻微拉大 FOV + 下看，配合 `audio.js` 原有的下坠风声。
- 实测（Playwright 逐帧，1280×720 headless Chrome 144fps）：自由落体 237 帧 y 单调下降，座椅落 28.61m、相机同期落 25.25m（滞后 ≈3.4m，落地后 0.1s 内追平，无过冲）；**自由落体段相机与座椅逐帧位移相关系数 0.9997**（均值 −0.106 vs −0.120 m/帧）；相机水平每帧最大位移 0.0008m（只有横摆，7.45s 处无阶跃）；整程相机垂直二阶差最大 0.0167m/帧²（出现在触底窗口 `t≈9.01s`，换算 60fps 与 A 组记录的 0.139m/帧² 同量级），落地后 `camY` 方向反转 **0 次**；FOV 峰值 66.5（t=8.6s 时 62.8）；整程 11.5s 自动结束（实测 12.1s 回到 `walk`），出口 `(TX, TZ+11.2)`。

## 大摆锤 / 碰碰车 / 跳楼机 验证记录（D 组）

- 大摆锤（Playwright 逐帧 16s，跳过入座后 2s 的步行相机滑入段）：乘坐摆角 ±1.380 rad（±79°）；相机轨迹到轴心半径 17.77–17.80m（纯圆弧），`z−PZ = 6.40` 恒定；`camX~吊舱 X` 相关 0.9990、`camY~吊舱 Y` 相关 0.9968，相位滞后约 7 帧（~49ms）；相机水平摆幅 34.94m = 吊舱 43.20m 的 0.809 倍（17.8/22），垂直范围 8.23–22.60m（吊舱 4.00–21.83m）；视线俯角 0.1°–27°；逐帧二阶差最大 0.017m/帧²（垂直 0.0099），无抖动；与支架/拱门/围栏/招牌/地面的最小净空 1.60m；60s 自动结束（实测 60.5s），出口 `(-78, 59)`，`col.resolve` 不推动。
- 碰碰车（25.2×16.4m 大场地版）：`cars.length === 4`；碰撞体实测围栏外沿 `x∈[-114.94,-89.06] / z∈[-8.84,8.84]`（中线 25.6×17.4m = 445.4m²，旧 18×12.6=226.8 → **1.96×**），沥青 25.2×16.4=413.3m² = 旧 204.2m² 的 **2.024×**；新围栏/8 根立柱与周边其它碰撞体（树/灯/长椅/垃圾桶/摩天轮腿/过山车围栏/路径）重叠 **0 处**；输入方式/手感不变（见上）。Playwright 用「按下 W + 按航向误差点按 A/D」的 waypoint 控制器从场心绕四角跑完一圈（NW→NE→SE→SW，14.3s 一次乘坐内跑完，未卡住未触发自动结束）：玩家车 x∈[-113.24,-90.75]（= PX±BX）、z∈[-6.75,6.75]（= PZ±BZ），从未越界；相机 y 2.90–3.07m（< 梁底 4.4m）、x∈[-113.70,-90.30]、z∈[-7.10,7.01]（不越围栏 ±8.7 / 立柱 ±7.8）；途中共 5 次碰撞反弹计数，最高速度 5.40m/s；3 辆 NPC 巡逻时 |x|≤11.00、|z|≤6.40、距场心最近 2.34m（> 2.0m 接触距离）；按 E 下车出口 `(-102, 11.1)`（`PZ+FZ+2.4`），`col.resolve` 推力 0；不乘坐时 4 辆车 1.5s 内各移动 2.8–4.7m 且都在 BX/BZ 内。
- 碰碰车碰撞物理（Playwright 逐帧，`debugSet` 注入速度，north wall z=PZ−6.75，144fps）：① 垂直撞墙 `v=(0,−4.36)` → `(0,+1.92)`（法向比 0.44 ≈ REST 0.45，正撞物理上确实反向）；车头逐帧最大变化 4.9°/帧、256ms 内平滑对齐速度方向，倒着滑仅 0.13s，bumps +1。② 与墙面夹角 30° 斜撞：切向 2.78→2.73 保留、法向 −1.60→+0.71，**速度方向只偏 44.6°（<90°）**，车头 ≤4.9°/帧、48ms 对齐。② 与墙面夹角 60° 斜撞：切向 2.10→2.06、法向 −3.63→+1.61，偏 97.9°（非掉头），车头 ≤4.9°/帧、125ms 对齐。③a 正面撞 NPC（相对法向 −4.00）：相对法向变为 +2.30（比值 −0.58 ≈ −REST_NPC），车头逐帧 ≤4.9°、237ms 对齐、倒滑 0.13s、bumps +1。③b 侧擦 NPC（相对法向 3.0 / 切向 5.4）：相对法向 −1.57→+0.86（−0.54），世界速度只偏 30.6°、车头 ≤4.9°/帧、35ms 对齐。④ 擦撞立柱：`v=(4.34,0)` → `(2.72,2.68)`，偏 44.6°、车头 ≤4.9°/帧、48ms 对齐、bumps +1。⑤ 按住 W 正面撞北墙 1.8s：结束后在墙内 `z=−0.17`、speed 5.4 m/s、hdg≈0、bumps 恰好 1（无贴墙抖动）。⑥ 常规驾驶回归：W 0.8s→5.4 m/s；W+A 0.45s 车头左转 +2.35 rad、松手 0.9s 速度 0.46；S 1s→−3.0 m/s 倒车。放大场地后四角巡航 15.1s 跑完、位置仍在 x∈[−113.25,−90.75] / z∈[−6.75,6.75]，相机 y 2.90–3.06、不越围栏/立柱；触屏摇杆 1.2s 前进 4.28m、松手速度衰减、互动下车回 `(-102, 11.1)`。
- 碰碰车（旧 17.6×11.6m 版，保留作手感基线）：`cars.length === 4`；桌面按住 W 0.8s → 前进 2.43m、速度 5.4 m/s，松手 1s 后速度 0.24 m/s；W+A 0.5s 朝向 +0.72 rad（左转）；S 从静止 → 速度 −3.0 m/s 倒车；与 NPC 车最小中心距 2.00m（接触即反弹计数）。触屏（844×390，`hasTouch`）：点提示条入座，CDP 推摇杆向上 0.6s → 速度 4.13 m/s、前进 1.28m；推向右上 → 朝向 −2.19 rad（右转）；松手摇杆归零、速度衰减；点「互动」下车。闲置自动结束实测 25.03s。桌面/触屏提示条分别为「开碰碰车 · W/S 前进倒车 · A/D 转向 · [E] 下车 · 碰撞 N 次」「推摇杆开车 · 点「互动」下车 · 碰撞 N 次」，帮助弹窗（`H`）同步了碰碰车开法。
- 音频：风噪窗口对齐 `7.25s–T_LAND+0.1s`（峰值在 8.15s 附近），`audio.js` 里 `DROP_FALL_T / DROP_LAND_T` 常量需与 `rides.js` 的 `T_FALL / T_LAND` 保持一致；`tNow` 越过 `DROP_LAND_T` 时在 `sfx` 总线上补一次低频落地音（sine 96→38Hz + 低通噪声，不直连 destination）。

- 桌面 1× 小地图控件（布局不变）：`<div class="map-bar">` 包住 `#mm-list-btn`（`目的地` + `kbd L`）、`#map-open-btn`（`地图` + `kbd F`，`aria-keyshortcuts="F"`）、`.map-zoom-ctl`（`+ −`，桌面为行内圆形按钮，宽高 2.5`--s`）；`.minimap-cap` 在按钮栏下方。放大态 `.minimap-wrap.zoomed .map-bar { display: contents }`，两个文字按钮隐藏，`.map-zoom-ctl` 绝对定位到 `.minimap-wrap` 左下（`left/bottom: 1.3--s` = 0.7`--s` padding + 0.6`--s` inset，与改版前在画布左下角的位置一致）。触屏 `body.touch .map-bar { display: contents }`：1× 时 `#mm-list-btn` 隐藏成 0×0、`#map-open-btn` `display:none`，`.map-zoom-ctl` 相对 `.minimap-wrap` 定位成右侧竖胶囊（`left: calc(100% + 0.3--s); top: 0.55--s`，胶囊 `background: var(--panel); border: 1px solid var(--line); border-radius: 999px`，两枚按钮之间 1px 分隔线，`:disabled { opacity: 0.5 }`）；放大态 `.minimap-wrap.zoomed .map-zoom-ctl` 规则（更高优先级）把它放回地图内左下角，圆形按钮样式不变。
- 悬停：`findTargetAt(clientX, clientY)` 是点击与悬停共用的命中函数（22 CSS px 内最近标记），`hitTestMapTarget()` 在其上做点击语义（关弹窗 + `toggleDestination`）；悬停只在 `pointerType !== 'touch'` 且没有指针按下/捏合时生效，状态 `mapHover`，提示浮层 `#map-tip` 在 `.minimap-stage` 内、按 `mapXY → 画布像素 → CSS px` 定位并左右夹在 16%–84%，`drawMinimap` 里画奶油色脉冲圈并逐帧跟随缩放。
- 放大态视觉：`applyMapZoom()` 维护 `body.map-open`（= `isMapZoomed()`）与 `#map-open-btn[aria-pressed]`；`body.map-open` 把 `.brand/.chiprow/.topright/.keys` 压到 `opacity: 0.2`（有 180ms 过渡），触屏摇杆 / 动作键不受影响。侧栏头部改为 `.map-side-title`（标题 + `#map-close`「× 关闭 Esc」按钮，`title`/`aria-label`/`aria-keyshortcuts`，触屏 3.9`--s` 高）。
- 可访问性：`#mm-list` 改为 `role="dialog"`，行是普通 `<button>`；`.map-dest` / `.mm-item` 选中行加 `.on` + `aria-current="true"`；`focus-visible` 焦点环统一 2px mustard 描边（`.map-dest` / `.mm-item` / `#mm-list-btn` / `#map-open-btn` / `.map-close` / 触屏 1× 缩放胶囊内按钮用 `outline-offset: -3px`），`focus` 也给 mustard 边框。两套列表各自 roving tabindex（`sideFocusId` / `mmFocusId`，`syncRoving()` 在放大、开列表、选目标时同步）。触屏 1× 的 `#mm-list-btn` 为 `visibility:hidden`，不可聚焦 / 不进 Tab 序、`elementFromPoint` 不命中。
- 键盘状态机（`main.js` 顶部）：`isMapZoomed()` / `isMapOverlayOpen()`（放大或 `#mm-list` 打开）、`mapFocusShortcut()`（F）、`mapListShortcut()`（L）、`handleMapEsc()`（Esc）、`moveMapListFocus()`、`activateMapListFocus()`；`setMapZoom` 进入放大时 `releasePointerLock()` + `keys.clear()` + `jumpQueued = false`；`MAP_BLOCKED_KEYS` 列出地图打开时不计入 `keys` 的键。**触屏守卫**：`toggleDestList()` 在 `isTouch && !isMapZoomed()` 时强制 `show = false`（不写 `mm-list-open`、不展开弹窗、不把焦点还给隐藏按钮）；`mapListShortcut()` 在触屏 1× 直接 `return`（放大态仍聚焦侧栏第一行）；`handleMapEsc()` 仅在非触屏时把焦点还给 `#mm-list-btn`。
- 快捷键提示：`.keys` 底部新增 `.keys-map` 一行 `F 地图 · L 目的地 · ↑↓ 选择 · Enter 前往 · Esc 关闭`（`body.touch` 下 `.keys` 整体隐藏）；`#help` 的 `.help-touch` 与 `.help-keys` 两套 help-grid 都补了 F / L / ↑↓ Home End / Enter / Esc 的说明。
- 调试：`__park.mapZoom / mapZoomMax / mapOpen / mapHover / mapListOpen / setMapZoom(z)`、`__park.map.{state, worldToScreen, screenToWorld, facilityScreen, targetScreen}`、`__park.nav.{state, targets(), select(id), cancel()}`；另保留 `selectedFacility / selectFacility(id) / clearSelection() / destScreenPos(id) / facilityScreenPos(id) / pickDestAt`。 另外 C 组新增只读调试项：`__park.mapOpen / mapHover / mapListOpen`，以及 `__park.helpOpen / openHelp() / closeHelp()`（见开局引导一节）。

## 人物姿态与第三人称相机

### 走路 / 奔跑摆臂（`js/character.js` `animate()`）

- 旧实现把「上臂摆动 `(0.5+0.5*rb)` rad（奔跑 ±1.0 rad）」和「肘部前屈 `0.22+0.85*rb+0.3*|sw|`（奔跑 1.07–1.37 rad）」**直接相加**，奔跑时前臂总角度到 -2.37 rad（从垂下算起 136°，指向前上方、手到头部高度），再加上右肘用 `|cw|`、左肘用 `|sw|` 的相位错位，看起来就是"跑起来举胳膊"。
- 现实现：上臂绕肩在身体两侧前后摆 `armSwing = (0.36 + 0.22*rb) * mb * (1-ab)`（走路 ±0.36 rad ≈20.6°，奔跑 ±0.58 rad ≈33.2°）；左右臂反相（`armL = sw*armSwing`、`armR = -sw*armSwing`，与同侧腿反相）；肘部 `bendBase = (0.26 + 0.52*rb)*mb*(1-ab)`（走路 0.26 → 奔跑 0.78 rad）+ 前摆附加 `bendFwd = (0.10 + 0.18*rb)*mb*(1-ab)`（各自按自己这一侧的朝向算，不再错位），并统一封顶 `armSwing + bend ≤ 1.52 rad`（≈87°，**前臂最多水平**，不会举过头顶/前平举）。奔跑时前臂总角度范围 0.20–1.52 rad（≈11°–87°）。
- 其它姿态：跳跃/腾空（`airBlend`）**不抬胳膊**——手臂留在身体两侧，只略微向后 +0.12 / +0.07 rad（左/右）、`arm.rotation.z` 外张 0.07 rad、肘部轻屈 0.14 rad（原本 `raise = -2.35*ab` 的过头抬手已删除，起跳/落地靠 `ab` 平滑混合）；坐姿 -0.45 / -0.9 rad；带气球时右臂固定在 -0.55±0.08 / 肘 -1.15 牵气球绳（腾空时也保持 -0.55 不再上举），左手照常摆。`arm.rotation.z` 仍为 ±(0.1+0.05·mb)(+空气/坐姿项)，小幅度贴身，不出现平举。
- 调参 / 验收用：`player.rig = { AL, AR, LL, LR, torso, head, body, balloons }`，`player.pose()` 返回当前 `armLx/armRx/armLz/armRz/foreLx/foreRx/legLx/legRx` 与 `runBlend/moveBlend/airBlend/sitBlend/speed`；`window.__park.player` 已指向 player。

### 膝盖接缝（大腿 / 小腿之间的空隙，`js/character.js` `mkLeg()`）

- **根因**：`mkLeg()` 里大腿（`leg` 组）的下端和小腿（`knee` 组）的上端本来就**没有接上**——旧几何是
  `leg` 上的皮肤段 `B(0.125, 0.1, 0.14)` 中心 `y=-0.30` → 底边在 `-0.35`，膝关节枢轴在 `-0.42`，小腿 `B(0.115, 0.36, 0.125)`
  中心 `y=-0.19`（相对 knee）→ 顶边在 `-0.43`。中间天然有 **0.08m** 空隙，而且膝枢轴（-0.42）在小腿顶边（-0.43）之上 1cm，
  一弯膝盖两段盒子绕枢轴错开，空隙从 8cm 变到 1–7cm 不等但始终存在（站立/走路/奔跑/跳跃/坐下/躺下都是断的）。
- **修法**（只改 `mkLeg()`，材质/配色沿用 `mSkin`，四肢总长不变：髋 0.88 → 膝枢轴 0.42 → 脚底 0）：
  - 在 `knee` 组原点（就是膝关节枢轴）加一颗**膝盖填充球** `SphereGeometry(0.074, 12, 8)`（`mSkin`，`name='kneeCap'`）。
    它属于 `knee` 组、球心恰在旋转枢轴上 → 绕枢轴旋转时形状不变，**任意弯曲角度下都恒久地架在大腿与小腿之间**；
  - 大腿皮肤段加长到 `B(0.125, 0.13, 0.14)` 中心 `y=-0.315`（底边 -0.38，与短裤段 -0.27 仍有 0.03 重叠，包住膝盖球上半部
    0.034m）；小腿改为 `B(0.115, 0.37, 0.125)` 中心 `y=-0.185`（顶边上移到枢轴平面 0，底边 -0.37 不变，与膝盖球重叠 0.074m）。
  - 没有改任何姿态角（`legLx/kneeLx/restBlend/lieBlend/rootPitch`、坐/躺/腾空/摆臂数值全部原样），也不动比例：膝盖球直径 0.148m，
    比大腿皮肤段宽 2.3cm、比小腿宽 3.3cm，正面/侧面看就是一个略鼓的圆膝盖。
- **测量方法**（Playwright `channel:'chrome'` headless，1280×800，脚本在 `.agents/legs/measure.mjs` / `.agents/legs/shots.mjs`）：
  读取 `__park.player.rig.LL/LR`，取 `leg` 组里的盒子网格（大腿）与 `knee` 组里除 `foot` 外的网格（小腿盒 + `kneeCap` 球），
  在**世界坐标**算两者最小间距（盒↔盒表面采样、球↔盒解析 `dist(球心, 盒) − r`；正值 = 有缝隙，负值 = 重叠深度）。
  姿态通过真实输入驱动（站立 / 按住 W 走路逐帧 / Shift+W 奔跑逐帧 / Space 跳跃逐帧 / `bench1` 长椅坐下 / `lounge1` 躺椅躺下 /
  摩天轮·过山车·旋转木马乘坐），另做 **76 组角度扫描**（膝 -0.2…1.6 rad × 大腿 -1.4…0.5 rad，直接设 `rig.*.rotation` 后同步量）。
- **实测**（改前 → 改后，单位 m，`worst` = 两条腿里较大的「大腿↔膝部」间距）：

  | 姿态 | 改前 worst | 改前 best | 改后 worst / best |
  |---|---|---|---|
  | 站立 | 0.0775 | 0.0775 | **-0.034 / -0.034** |
  | 走路（逐帧 30 样本，膝 0.14–0.70、大腿 ±0.52 rad） | 0.0730 | 0.0372 | -0.034 / -0.034 |
  | 奔跑（逐帧 26 样本，膝 0.09–1.25、大腿 ±0.97 rad） | 0.0741 | 0.0138 | -0.034 / -0.034 |
  | 跳跃（逐帧 26 样本） | 0.0774 | 0.0208 | -0.034 / -0.034 |
  | 长椅坐下（膝 1.30、大腿 -1.36，`restBlend≈1`） | 0.0125 | 0.0125 | -0.034 / -0.034 |
  | 躺椅躺下（膝 0.32、大腿 -0.16，`lieBlend≈1`） | 0.0598 | 0.0512 | -0.034 / -0.034 |
  | 摩天轮（膝 1.46、大腿 -1.42） | 0.0090 | 0.0090 | -0.034 / -0.034 |
  | 过山车 | 0.0090 | 0.0090 | -0.034 / -0.034 |
  | 旋转木马 | 0.0090 | 0.0090 | -0.034 / -0.034 |
  | 角度扫描（76 组） | 0.0800 | 0.0054 | **-0.034 / -0.034** |

  `-0.034` = 大腿皮肤段与 `kneeCap` 稳定重叠 3.4cm（恒定值，因为球心就在枢轴上，弯曲角度不改变这层重叠）；小腿与 `kneeCap`
  重叠 0.074m。改后所有姿态/角度 `worst <= 0`（无缝隙），`pageerror` 0。
- **截图**（`.agents/shots/`，按膝关节屏幕投影裁剪 220×220）：`before_knee_{stand,walk,sit,lie,ferris}.png`（能看到大腿悬空、
  两段之间断开）→ `after_knee_{stand,walk,sit,lie,ferris}.png`（圆膝盖把两段接起来），另有整帧对照 `before_kneefull_*` / `after_kneefull_*`、
  以及全身体态的 `before_legs_*` / `after_legs_*`。
- **回归**：`npm run check:games`（18 文件 / 19 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿；坐/躺/腾空/摆臂姿态角不变。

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

## 沙滩救生站坡道板 + 海滨舞台顶棚（`js/park.js`）

### 1. 救生站「板子反了」——是坡道木板（ramp）坡向装反

- **根因**：救生站框架 `pushFrame(76, natH(76,14), 14, 0.5)` 里的坡道 `B.box('planks', 1.3, 0.08, 4.4, 0, 1.2, 3.4, 0, -0.62)` 把 **+z（远离塔身、朝海）一端抬起来**了：`rx = -0.62` 时 +z 端 y = 1.2 + 2.2·sin0.62 ≈ **2.48**、靠塔端 y ≈ **-0.08**（埋进沙里）。结果是一块悬在 2.5m 高空、和平台完全不相连的「倒坡板」——正面看像一块倒挂的木板、高空看是一块斜浮在沙上的板子。招牌 `救生站 / LIFEGUARD` 本身没反（正面可读、法线朝 +z，与窗、坡道同一侧），朝游客的一面正确。
- **修法**：`rx` 改成正角让 +z 端向下，并按两端点重新定长度/中心：`B.box('planks', 1.3, 0.08, 4.51, 0, 1.197, 3.45, 0, 0.5684)`。
  - 靠塔端（局部 z 1.55）：顶面 y≈2.45，与平台木板顶面 2.44 齐平（实测 2.426，低 1.4cm，正好收在 `stuccoCoral` 包边下）；
  - 落沙端（局部 z 5.35）：板底 y≈-0.064，而该处沙面局部高度是 **-0.016**（世界 `natH≈0.151` 减帧基高 0.167）——埋入沙里约 4.8cm，不悬空也不翘起。
- **数值验收**（用 `__park` 对 `static:planks` 网格在救生站帧内沿局部 z 每 0.2m 采样顶面，世界 y）：
  - z 1.4（平台）2.607 → 1.6（坡道顶）2.593 → 1.8 2.465 → 2.0 2.338 → … → 5.0 0.422 → 5.2 0.294；**单调下降、斜率恒定 0.638（=tan 0.5684），无台阶/断裂**；5.4 处已出坡道落回沙面；
  - 截图：`.agents/shots/k-before-lifeguard_{front,back,side_l,side_r,high}.png` → `k-after-lifeguard_*.png`（修复前正面/侧面能直接看到倒挂板与悬空，修复后坡道从平台前沿自然落到沙面）。

### 2. 海滨舞台「棚子坏了」——顶棚帆布倾角/尺寸/位置全错

- **根因**：顶棚 `B.geo('canvasCream', PlaneGeometry(9.6, 3.4), 0, 3.5, 2.4, -0.9, 0, 0)` 的 `rx = -0.9` 把平面绕 X 转了约 52°、又只放在舞台前部：后缘 (z 1.07, y 4.56)、前缘 (z 3.73, y 2.44)——一张几乎竖着、只盖住前半段、低到快贴到台面的「破帆布」。同时 4 根立柱只有后侧顶部有横梁（y 5.7），两根前柱（z 2.9，顶 5.5）**没有任何横梁连接**且直接穿过帆布高高戳出 3m，整体像塌了一半的棚子。（舞台框架本身 `pushFrame(73, natH(73,-62), -62, 0.15)`、台面、背景条幅 `fabricCoral`（顶 y 6.0）、招牌、灯组、音箱都没问题。）
- **修法**（全部在舞台局部帧内）：
  - 顶棚改成**一整张近水平的帆布盖住整个台面**：`B.geo('canvasCream', PlaneGeometry(9.8, 6.54), 0, 5.86, 0.1, -1.4555, 0, 0)`。`rx = -(π/2 − 0.1153)` 让平面法线朝上、略朝前，后高前低（前低 5.49 / 后高 6.24，落差 0.75m，坡约 6.6°）。局部包络 **x ±4.9、z −3.148..3.348、y 5.484..6.236**。
  - 立柱：后柱（z −2.8，x ±4.3）从 4.8m 加高到 **5.2m**（顶 y 6.1）去够新加的顶部横梁（`box steelDark 9.0×0.16×0.16 @ y 6.12, z −2.8`，覆盖 6.04..6.20）；前柱（z 2.9，x ±4.6）保持 4.6m（顶 5.5），新增**前横梁** `9.4×0.16×0.16 @ y 5.46, z 2.9`（5.38..5.54）；两侧各加一根**斜椽子** `beam([±4.3, 6.12, −2.8] → [±4.6, 5.46, 2.9], 0.12)` 把后柱顶和前柱顶连起来。原有 y 5.7 / 4.6 的后横梁、灯组、招牌、音箱、条幅保持不动。
- **数值验收**（对 `static:canvasCream` 网格采样，舞台局部帧）：
  - 包络 x ±4.9、z −3.148..3.348、y 5.484..6.236 → **完整盖住**台面（x ±4.5, z ±3.0）与四柱（后 ±4.3 / 前 ±4.6），四周有 0.3–0.4m 出檐；
  - 面法线（世界）**(0.017, 0.993, 0.114)** → 朝上略朝前，双面材质，前/后/侧看都不缺面；
  - 支撑对齐：z −2.8 处棚顶 y **6.196** ≈ 后横梁顶 6.20；z 2.9 处棚顶 y **5.536** ≈ 前横梁顶 5.54；棚顶与横梁/立柱之间无悬空（差距 ≤ 0.004m），立柱不穿棚（后柱顶 6.10 < 6.20，前柱顶 5.50 < 5.54）；
  - 不压背景/灯/招牌：z −2.9 处棚顶 6.207 > 条幅顶 6.0；z −2.4 处棚顶 6.15 > 灯组顶 ≈6.122；招牌顶 5.7（z −2.74）在棚下 0.49m；正面平视/略高视角视线仍能从棚檐下看到招牌；
  - 截图：`.agents/shots/k-before-stage_{front,front_hi,side_l,side_r,back,above}.png` → `k-after-stage_*.png`。
- **回归**：只改 `park.js` 两处视觉几何，未动 `col.addBox`（stage 4.8×3.3 @0.15、lifeguard 1.9×1.9 @0.5）、`walkH`、设施坐标 `stage (73,−62)` / 导航点 `stage_pt (73,−56.5)`，实测 `stage`/`surf` 设施与 nav 目标不变、`col.resolve` 探测（舞台前/后/侧 0 推出、中心推出 3.65；救生站中心 2.25、坡道脚 0）与修复前一致，pageerror 0，144fps。`npm run check:games`（17 文件 / 18 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿。

## 渲染分辨率：自适应 DPR（手机清晰度）

- **根因**：`main.js` 原先把像素比写死为 `Math.min(devicePixelRatio, isTouch ? 1.5 : 2)`。手机 DPR 常见 3（或 2.625 / 3.5），触屏封顶 1.5 = 只用约一半多的分辨率渲染，再被屏幕放大 → 糊；桌面封顶 2 只是略降。其余画质设置无触屏降级：`antialias: true`、`PCFShadowMap`、太阳 `shadow.mapSize 2048²`、贴图分辨率都与平台无关，调大贴图/阴影解决不了这个问题。
- **现在的像素比分级**（`main.js` 顶部，常量 `DPR_RAW / PR_MAX / PR_MIN / PR_INIT`）：
  - `PR_MAX = min(dpr, isTouch ? 3 : 2)`、`PR_MIN = min(PR_MAX, 1.5)`（永不低于 1.5，不再往 1.0 掉）、初始 `PR_INIT = min(dpr, isTouch ? 2.25 : 2)`；DPR ≤ 1.5 小屏（如 dpr 1.25）则 min=max=初始=dpr。
  - 桌面初始仍是 `min(dpr, 2)`，行为不变。
  - **自适应调档**（主循环里每 1s 用 `game.fpsAvg` 采样一次）：
    - 连续 2 次采样 `< 42 fps` → 降一档 `× 0.8`（下限 1.5）；降档后 `prCooldown = 1` 多跳过一次采样（额外滞回）。
    - 连续 2 次采样 `> 55 fps` 且低于上限 → 升一档 `× 1.15`（上限 `PR_MAX`）。
    - 42–55 fps 为死区（清零连续计数），不会来回抖；`document.hidden` 时不调档，`visibilitychange` 清零计数并重置采样时刻。
  - 每次调档：`renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false)`（`false` = 不写 canvas 内联 `style.width/height`，CSS `#scene { position:fixed; inset:0; width:100%; height:100% }` 保持满屏）；`resize` 只更新 aspect/size，保持当前档位，不重置回初始值。
  - `__park.stats` 的 `pixelRatio` 改为当前实时值，并新增 `pixelRatioMin / pixelRatioMax / pixelRatioAuto / dpr`；另暴露 `__park.pixelRatio`、`__park.setPixelRatio(v)`（钳到 `[PR_MIN, PR_MAX]` 并暂停自动调档）、`__park.resetPixelRatio()`（回初始档、恢复自动）、`__park.setFpsOverride(v)`（`null` 清除；测试时注入合成 fps 驱动调档，不依赖真机帧率）；`?dpr=2.5` 作为 URL 覆盖（同样钳位并暂停自动调档）。
- **实测**（Playwright `channel: 'chrome'`，`deviceScaleFactor: 3` 触屏 844×390，pageerror 0）：
  - 初始 `pixelRatio = 2.25`、canvas 1899×877，实际像素 / CSS 宽 = 2.25（旧 1.5 → 1266×585，清晰度 1.5×）；高 fps 下继续升档 `2.25 → 2.59 → 2.98 → 3`，canvas 2532×1170，比值 3.00。
  - 注入低 fps（30）：`2.587 → 2.07 → 1.656 → 1.5` 逐级下降，之后保持 1.5 不再降；注入高 fps（60）：`1.5 → 1.725 → 1.984 → 2.281 → 2.624 → 3` 逐级回升到上限。
  - `resize` 667×375 / 回 844×390：档位保持 3，canvas 2001×1125 / 2532×1170，CSS 尺寸正确无拉伸；`setPixelRatio(1)` 钳到 1.5 且暂停自动，`resetPixelRatio()` 回 2.25；`?dpr=2.5` 固定 2.5、低 fps 不变；`?dpr=5` 钳到 3。
  - dpr 2 触屏：初始 2 / 上限 2；dpr 1.25 触屏：初始 1.25。
  - 桌面 1440×900 dpr 2：初始 2（上限 2、下限 1.5），低 fps 可降到 1.5；`W` 3.0 m/s、`Shift+W` 6.6 m/s 不变，触屏控件仍隐藏。

## 长椅坐下 / 沙滩躺椅躺下休息（Task J）

- **可互动点**（`park.js` 的 `pushRestPoint(inter, kind, x, z, ry, y0, o)`，`buildPark` 与 `islands.js` 共用）：共 **80 个**（25 长椅 + 55 躺椅；其中四座小岛新增 8 张长椅 `bench18..bench25` 与 2 张躺椅 `lounge54/55`），`ctx.interactables` 共 **94** 个。
  - `sit`（17 张长椅，`id: bench1..bench17`）：入口广场拱门两侧 2 张（`±12.5, 104, y=0.6`）、前庭 2 张（`±24, 123.8`）、中央花园喷泉环形 8 张（`r=15.2`，deg 30/60/120/150/210/240/300/330）、滨海步道 5 张（`32.2` 处 z=-40/0/40，`34.6` 处 z=10/50）；全部远离主街两排摊位。
  - `lie`（**所有沙滩躺椅**都能躺下，51 张，`id: lounge1..lounge51`）：
    - `lounge1..lounge48`：遮阳伞排里的**装饰躺椅**（`rng(777)` 生成的 24 把伞 × 每把 2 张，`offsets [1.5, 0.4, ry 0.4] / [-1.4, -0.7, ry -0.5]`），在生成循环里逐张 `addRestPoint('lie', lx, lz, ry, ly, { seatTop: 0.355 })`，朝向/高度就是躺椅真实位置与 `natH`。
    - `lounge49..lounge51`：`sunLounger()` 新建的 3 张躺椅（带碰撞体 `col.addBox(..., 'lounger', y0+0.42)`，顶面可踏）：沙滩 `x=58, z=68 / 73 / 78`，`ry=π/2` 面朝大海，位于木栈道坡道与遮阳伞行（`x≥61`）之间的空沙地（`seatTop: 0.42` 含坐垫）。
  - 每个互动点携带 `kind: 'sit'|'lie'`、`seat {x,y,z,heading}`（休息时玩家 root 停放点）与 `exit {x,z,heading}`：`sit` 的 `seat` 在凳子中心（`y = y0+0.025`）、`exit` 在家具正面外 0.92m；`lie` 的 `seat` 在**脚端**（躺椅 local +z 0.82m 处，`y = 地面 + seatTop + 0.125`，头朝靠背 / local -z）、`exit` 在脚端外 1.5m。`r` 分别 2.2 / **2.1**（相邻躺椅最小间距 3.10m，站在任意一张的出口或 8 个方向 1.2m 处都只命中它自己）；`y = 地面高`（对应 `findNearestInteractable` 的纵向判据）。
- **交互流程**（`main.js`）：
  - `interactPromptKey(it)`：`bench*` → 池键 `bench`（「坐下休息」），`lounge*` → `lounge`（「躺下休息」），其余照旧用 `it.id`；休息中提示键固定 `rest-up`（「起身」）。`#prompt-text` 池新增这 3 条，`#toast` 池新增 `rest-sit / rest-lie / rest-up`。
  - `tryInteract()`：休息中再按 E → `standUp()`；`switch default` 里 `it.kind === 'sit'|'lie'` → `startRest(it)`（`player.setResting(...)`、清空 `keys/jumpQueued`、收起设施介绍卡、播放 click 音 + toast）。
  - `standUp()`：`player.endResting()` 清状态并把 `restBlend/lieBlend` 立即归 0，再用 `col.resolve(exit, player.radius, walkH, stepUp)` 把起身点推离碰撞体后 `player.teleport(exit.x, exit.z, exit.heading)`；51 张躺椅 + 17 张长椅的起身点碰撞挤出位移均为 0。
  - 移动输入 / 跳键起身：`frame()` 里休息中检测 `inp.f/b/l/r`、摇杆 `|mf,ms| > 0.15` 或 `inp.jump` → **吞掉本帧输入**再 `standUp()`（坐下期间位移恒 0，不会一按 W 就滑走；按住不放则下一帧起正常行走）；`queueJump()` 在休息中不播跳跃音。
  - 自动结束休息：`boardRide()` / `setCruise(true)` / `resetToSpawn()` / `__park.teleport()` 都先 `endResting()`（乘坐前若还在椅子上先起身）。`frame()` 的游客碰撞推挤加了 `&& !player.resting`，NPC 不会把休息中的角色挤下凳子。
  - 休息中相机仍是步行轨道相机（`mode === 'walk'`）：可环绕、可 `cam.pitch < 0` 仰望天空。
- **姿态**（`character.js`）：`root.rotation.order = 'YXZ'`；`P.resting = { id, kind, x, y, z, heading, exit }`，`P.update` 休息分支锁位置/速度后只跑 `animate()`。
  - `restBlend`（dt×8）叠加坐姿：`legLx/legRx -1.36`、`knee 1.3`、`legLz ±0.09`、`foot 0.06`、`armLx -0.34`、`armLz ±0.16`、`fore -0.78`、`bodyY -0.36`、`bodyRx -0.05`（微靠椅背）、`headX 0.02`。
  - `lieBlend`（dt×6）叠加躺姿：`LIE_PITCH = -π/2`（**整身放平**，正面朝上，脚端在 root / 头朝靠背），`root.rotation.x = LIE_PITCH · lieBlend`；上身在靠背处翘起由**躯干关节**承担：`torso.rotation.x = LIE_RECLINE(0.42) · lieBlend`（否则支点在脚底，全身会被撬成斜的、骨盆悬空——返工踩过）；`legLx -0.16 / legRx -0.24`、`knee 0.32 / 0.46`、`legLz ±0.12`、`armLx -0.1`、`armLz ±0.34`、`fore -0.4`、`bodyY 0`、`headX 0.06`。
  - 两个混合权重为 0 时各关节值与原实现逐项相同（`lb === 0` 时 `root.rotation.x = 0`、`torso.rotation.x = 0`），走路/奔跑/跳跃（不抬手）/乘坐坐姿/气球姿态不受影响。实测：漫步 `moveBlend 0.998, armLx/armRx ±0.14`；跳跃 `airBlend 0.809, armLx 0.096, armRx 0.058, fore ±0.115`（手臂贴身低位）；摩天轮乘坐 `sitBlend 0.997, legLx -1.416, bodyY -0.36`；气球 `armRx -0.55, foreRx -1.15`。
- **调试**：`__park.state` 新增 `resting`（`null | 'sit' | 'lie'`）、`restId`、`restBlend`、`lieBlend`、`rootPitch`；`player.pose()` 新增 `kneeLx/kneeRx/legLz/legRz/footLx/footRx/bodyY/bodyRx/bodyRz/torsoY/torsoRx/headX/rootPitch/restBlend/lieBlend`（原有字段不变）；`player.bbox()` 返回人体包围盒（排除气球，用于量躺姿是否水平/贴椅面/不穿地）；`__park.standUp` 暴露起身函数。每个互动点可在 `__park.interactables` 里按 `kind` 筛出，`seat / exit` 坐标直接可读。
- **验证**（Playwright Chrome，桌面 1440×900 + 触屏 844×390；脚本 `.agents/taskj/verify.mjs` 与 `.agents/taskj/probe-lie.mjs`，均 `fails=[]`、`pageErrors=[]`）：
  - `probe-lie.mjs` 遍历**全部 51 张躺椅**：`teleport(exit)` → `nearest` = 该 id、`prompt` = 躺下休息 → `interact()` → `resting='lie'`、`restBlend≈0`、`lieBlend≈0.99`、`rootPitch≈-π/2`、`torsoRx≈0.42`、位置贴 `seat`（误差 < 0.05m）→ 人体包围盒：平均 高 0.725m（站姿约 1.9m）、底边高于站立地面 0.278m（躺在垫子上、不穿地）、身体中心沿椅轴 -0.10m（居中在椅面上）→ 再 `interact()` 起身，`col.resolve` 挤出 0。以每张躺椅为中心、半径 1.2m 的 **8 个方向**走近：**408/408 = 100%** 命中该躺椅；相邻躺椅最小间距 3.10m，无「按 E 躺到隔壁」。
  - `verify.mjs` 桌面：17 张长椅逐张 + 躺椅抽样 6 张（前 3 后 3）走完整流程（含左右环绕/仰望天空 `setCam(1.2,-0.7,6)`、起身后按 W 能走）；另对装饰躺椅 `lounge1` 用真实 `E` 键躺下 / 起身；触屏 844×390：装饰躺椅点提示条躺下 / 起身、新躺椅点「互动」躺下后推摇杆 / 按「跳」起身（不位移、不跳），提示条与 `互动` 键均工作、无横向溢出。
  - 姿态实测：坐 `restBlend 0.999, legLx -1.358, kneeLx 1.298, bodyY -0.36, rootPitch 0`；躺 `lieBlend 0.993, rootPitch -1.56, torsoRx 0.417, legLx -0.159, armLz 0.338`；起身输入：W 当帧 `resting → null` 且位移 < 0.12m，Space 起身不跳，摇杆起身当帧位移 < 0.15m；自动结束：`setCruise(true)` / `teleport()` / `R` 都清 `resting`；不串台：气球小铺 → 只发气球，摩天轮 → `mode 'riding'` 且 `restBlend/lieBlend = 0`。
  - 侧视截图（`.agents/taskj/shots/lie-umbrella.png`、`lie-umbrella-close.png` 装饰躺椅、`lie-sunlounger.png` 新躺椅）：人物仰躺，脚在床尾、骨盆与大腿贴在平床上、上身在靠背处抬起、头枕在靠背顶部，不悬空不穿椅面。
  - 帮助弹窗桌面 `.help-keys` 与触屏 `.help-touch` 都含「长椅 / 躺椅 … 按 E 坐下 / 躺下休息，再按 E 或移动键起身」条目。

## 观景台廊架木板 + 海风喷泉水景（`js/park.js` + 新增 `js/fountain.js` + `js/main.js`）

### 1. 「观望台右侧竖起来很多木板子」

- **根因**：北侧步道（x≈-1.5，z -63…-96）的廊架顶棚本来要铺 12 块木板，写成了
  `B.beam('planks', [-1.5, 3.34, z], [-1.5, 3.34, z - 0.5], 0.08, 3.6)` —— `GeoBuilder.beam(a, b, w, h)` 的 `w/h`
  是盒子横截面（局部 x / z），`len` 才是 a→b 的长度。这里 a→b 只有 0.5m（沿 z），于是 `h=3.6` 落在局部 z 轴上，
  而 `setFromUnitVectors(up, (0,0,-1))` 把局部 z 旋到了世界 **Y** 轴：每块板变成 3.6m 高、0.08m 厚、0.5m 宽的
  **竖板**，从 y 1.54 一直戳到 5.14，12 块排成一列立在步道左侧（从观景台回望/从花园看就是「观望台右侧竖起来很多木板子」）。
  顶棚因此一块板都没有。
- **修法**：改成水平铺设的顶棚木板，搁在廊架横梁（`y 3.25` 梁顶 3.30）上：
  `for (let z = -63.8; z >= -96.2; z -= 0.9) B.box('planks', 6.8, 0.08, 0.5, 1.9, 3.35, z - 0.25)` ——
  x 方向跨 -1.5…5.3（与横梁/立柱同宽），0.5m 宽、0.9m 间距的条板，底面 3.31、顶面 3.39，37 块合并进 `static:planks`，
  零额外 draw call。
- **验收**（Playwright 扫 `static:planks` 在 x -4…7 / z -101…-62 的三角形）：
  - 修复前：`tallTris=96`（y 1.54…5.14，x -1.54…-1.46，z -96.5…-63），水平顶板三角形 `slatTris=0`；
  - 修复后：`tallTris=0`，`slatTris=432`，x -1.5…5.3，z -95.8…-63.8，y 3.31…3.39（最大厚度 0.08），
    不悬空不穿插（枕在横梁顶 3.30 上，底面 3.31）。
  - 截图（`.agents/shots/`）：`taskm_before_lookout_{east,path,back,aerial}.png` → `taskm_after_lookout_{east,path,back,aerial}.png`。

### 2. 「海风喷泉，为什么没有喷泉？」→ 返工「喷泉看着太 low，要做得更好看」

- **根因（两个）**：
  1. **没有水景对象**：park.js 只搭了水池/底座的静态几何，没有任何水柱、水花或粒子；
  2. **外池水面被池沿盖住**：外池 `B.cyl('curb', 8.3, 8.3, 0.12, fx0, 0.72, fz0)` 是**实心带顶盖**的圆柱
     （顶面 y 0.78、半径 8.3），把 y 0.67、半径 7.8 的 `pool` 水面整个压在下面，所以外池看起来就是一整块灰白水泥，
     就算加涟漪也会被挡（中池 `pool` 顶 2.23 高于陶盆顶 2.2，才看得见）。

#### 2a. 本体与水池（`park.js` 静态几何，合并进现有材质，除 `chrome` 外不新增材质）

- **池沿**：改为「开口侧壁圆柱（`open: true`，y 0.72…0.86）+ 圆环石沿 `B.torus('curb', 8.15, 0.16, …)`（顶 1.02）+
  水面圆盘 `B.cyl('pool', 8.0, 8.0, 0.04, fx0, 0.71, fz0)`（顶面 y 0.73，半径 8.0，嵌在圆环内沿 7.99 内）」，
  外池露出青蓝色水面；碰撞圆（r 8.55）、`walkH`、喷泉设施坐标/导航锚点全部没动。
- **雕塑/装饰**（全部 `B.geo/torus/sphere` 并进 `static:*` 网格，零额外 draw call）：
  - 基座石环 `stuccoCream` torus（r 2.86, y 0.82）；中盆金色收边 `brass` torus（r 3.46, y 2.24）；顶盆金色收边（r 1.28, y 4.12）；
  - 外池沿 16 片贝壳扇饰（`stuccoCream`/`terracotta` 相间，椭球 0.38×0.28×0.20，位于 8 个陶罐喷口之间的等分角上）；
  - 中盆下方 12 片贝壳花瓣（`stuccoCream`/`terracotta` 相间，0.44×0.16×0.30，向外下垂的裙边轮廓）；
  - 顶部「海风」铜雕：3 条倾斜的开口铜环（`brass` torus，R 0.66/0.86/1.06、管径 0.048、弧长 1.25π，绕中心轴错开 2.1 rad 螺旋上升 y 4.58/5.08/5.58）
    + 4 颗 `chrome` 珠饰，环绕中央水柱。

#### 2b. 水景（新增 `js/fountain.js`，纯程序化、无外部贴图/模型）

- **水柱 / 水幕（自定义 `ShaderMaterial`，世界 Y 渐变浓淡 + 绕轴流动条纹，夜间自动提亮）**：
  - `fountain-jet-main`：中央主水柱双层锥筒 —— 外层 0.42→0.12、3.35m（y 5.58…8.93），内层亮白芯 0.17→0.04、2.81m；
    `scale.y = 1 + 0.04·sin(7.3t) + 0.022·sin(11.1t+1.2)`（绕底脉动）；
  - `fountain-spill-top`：顶盆溢水幕，开口圆锥 上 r 1.28 → 下 r 1.78、高 1.82（y 2.28…4.10，落入中池 r 3.2 内）；
  - `fountain-spill-mid`：中盆溢水幕，开口圆锥 上 r 3.44 → 下 r 3.92、高 1.50（y 0.74…2.24，落入外池 r 8.0 内）；
  - `fountain-arcs-streams`：**28 股抛物线水弧**（8 股顶盆沿→中池、12 股中盆沿→外池、8 股陶罐喷口→外池），
    沿闭式抛物线采样 13 点 → `TubeGeometry`（16 段 × 6 边，管径 0.032…0.05）全部 `mergeGeometries` 成 **1 个 mesh**；
  - 上述 5 个水体对象共用 5 个水材质（`transparent`, `depthWrite:false`, `FrontSide`，含 `<tonemapping_fragment>` / `<colorspace_fragment>`）。
- **水滴粒子**：2 个 `THREE.Points`（canvas 径向渐变贴图、`DynamicDrawUsage`，每帧只改写 320×3 个 float，不新建对象）——
  72 颗中央主水柱回落水花（中池 r≤3.2）+ 248 颗沿 28 股水弧分布的细水珠（闭式抛物线 `y=y0+vy·t−½gt²`，g=9.8，按相位循环）。
- **水雾**：1 个 `Points`（30 颗大尺寸低不透明度软雾滴，size 1.9 / opacity 0.07→0.12），在外池上方缓慢漂移上升。
- **涟漪**：2 个圆盘 `ShaderMaterial`（`fountain-ripple-outer` r 7.96 @y 0.752、`fountain-ripple-mid` r 3.16 @y 2.252）：
  3 圈同心环按 1/3 周期错开向外扩散并 `(1-ph)²` 淡出 + 全池移动细波纹微光；替代了原先 5 个实心 `RingGeometry`（少 3 个 draw call）。
- **夜间灯光/辉光**：`fountain-glow`（1 个 additive `Points`，25 个辉光 sprite：柱顶 + 顶盆 8 + 中盆 12 + 外池陶罐 8，opacity = night×0.55）+
  **2 盏夜间点光**（`fountain-light-under` 青色 0x7fd4ff @ (2,1.25,-45)，intensity = 34×night / dist 26；
  `fountain-light-crown` 暖色 0xffd0a0 @ (2,5.1,-45)，intensity = 16×night / dist 18；白天强度 0 且 `visible=false`）。
- **性能**：`fountain-water` 组 13 个子对象（11 个可渲染 = 5 个水体 mesh + 2 个水滴 Points + 2 个涟漪圆盘 + 水雾 + 辉光，外加 2 盏点光），**+11 draw calls**；
  粒子合计 350（72+248+30），每帧只改 350×3 float 位置 + 若干 uniform，几何/材质/贴图只建一次；新增 forward light 2 盏。
- `main.js`：`import { createFountain }`，`B.finalize(scene)` 之后 `const fountain = createFountain(scene)`，
  `frame()` 里 `env.update(...)` 后调用 `fountain.update(dt, elapsed, night)`；`window.__park.fountain` 暴露（含 `sample()`）。

#### 验收（Playwright 无头 Chrome，1280×800，pageerror 0）

- 对象：`fountain-water` 组 13 个子对象（`fountain-jet-main/core`、`spill-top`、`spill-mid`、`arcs-streams`、`plume`、`arcs`、
  `ripple-outer`、`ripple-mid`、`mist`、`glow`、`light-under`、`light-crown`），`particleCount=350`、`arcCount=28`；
- 动画：650ms 前后采样，`plumeMoved=72/72`、`arcsMoved=248/248`、`mistMoved=27/30`（位移 > 0.02m），
  `jetScaleY` 0.9969→0.9909（脉动），涟漪 `uTime` 0.387→…（着色器在跑）、`jetOpacity` 0.78→0.808（night 0.24 时）；
- 夜间（night→1）：`glowOpacity=0.55`、灯强度 `[34, 16]`、两盏灯 `visible=true`，白天（night 0）两者为 0 / false；
- 几何/不穿模：中央水柱 x=2、z=-45、底 y=5.58、顶 ≤9.16；主水柱粒子 y 2.46…9.09、r≤2.21（中池半径 3.2）；
  弧线粒子 y 0.82…4.13、r≤7.72（外池水面半径 8.0、池壁 8.55）；水雾 y 1.17…2.68、r≤7.18（全在外池上方/之内）；
- draw calls：喷泉视角下同步渲染 `f.group.visible=false/true` 得 56 → 67（两次复测一致，**+11**）；`__park.stats` 无头软件渲染下 fps 20–27（改前 20–24），未回退；
- 碰撞/行走/导航：`col.resolve` 在 (2,-52)/(2,-53) 推到 r=8.87（=8.55+0.32，与改前一致），(2,-54.5) 推出 0（步道畅通）；
  设施 31 项、导航目标 30 个、互动点 9 个，`fountain` 设施与导航锚点（ex 2, ez -34.5）不变；
- 截图（`.agents/shots/`）：修复前 `taskm_before_fountain_{near,far,top,night}.png`（只有池座、无水面无水柱）→
  返工后 `taskm_after_fountain_{near,side,far,top,night,night_far,night_top}.png`
  （外池青蓝水面 + 动态涟漪、中央双层水柱、两级溢水幕、28 股抛物线水弧、水滴/水雾、金色收边与贝壳扇饰、铜环「海风」顶饰；
  夜晚有青色水下光 + 暖色顶光 + 辉光 sprite，水柱/水幕明显提亮）；
- 回归：`npm run check:games`（18 文件 / 19 段脚本）、`npm run build`、`npm run test:run`（78 passed）全绿。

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
- **休憩区两张躺椅可躺下休息**（合并 J 组休息系统后）：`lounger()` 里同时调 `addRestPoint('lie', lx, lz, Math.PI / 2, y, { seatTop: 0.35 })`（id `loungeN`，提示「躺下休息」，交互半径 2.1m）；躺下时角色根节点落在脚端 `x+0.82`、平躺朝靠背（`lieBlend → 1`、`rootPitch ≈ -1.57`），起身位置在脚端外 1.5m 的沙地上 `(67.7, z)`。配合 J 组「所有沙滩躺椅都能躺」，这两张也能直接躺。
- **桌上摆饮品**（`main.js` 的 `addDrinkToTable(type)`）：桌面托盘 4 个杯位 `DRINK_SLOTS = [[-0.15,-0.085],[0.15,-0.085],[-0.15,0.085],[0.15,0.085]]`（相对 `ctx.drinkTable = {x:66.4, z:5.0, topY:≈0.954}` 的托盘上表面，杯底刚好落在托盘上不穿桌）；每买一杯按 `type` 生成 Three.js 程序化杯组（`MeshStandardMaterial`，cast/receiveShadow），占下一个空位；满 4 杯后再买会移除最早的一杯并复用它的杯位（连同热气粒子一起清掉），刷新页面重置。调试：`__park.drinksOnTable → [{type, slot, x, y, z}]`、`__park.drinkTable → {x, z, topY}`。
- 验证（Playwright，5951 预览读取本 worktree 的 `dist`，桌面 1440×900 + 触屏 844×390）：
  - 购买：`snack` / `coffee` / `juice` 的 `nearest` / `prompt` 全对，toast 文本与上表一致；`boost=0, juice=0, jumpSpeed=5.6, player.boost=0`；连买 4 杯桌面 `coffee,juice,coffee,juice`（坐标在桌心 ±0.15 / ±0.085、`y=0.954`），第 5 杯后变成 `juice,coffee,juice,coffee`（最早一杯被替换）；触屏下同样可买、`drinksOnTable` 正常、无横向溢出。
  - 速度：买完所有吃/喝后实测步行 2.99 m/s、Shift 奔跑 6.53 m/s、`jumpSpeed=5.6`，与买之前一致；页面无 `#boost` 元素、帮助文本不含「提速 / 跳得更高 / 加速」。
  - 挪位 / 朝向：饮料亭 `col` 为 `(60,16,hx2.6,hz1.85,ry-π/2)`，距 z=0 坡道边 14.6m、z=40 坡道边 22.6m、栈道围栏 6.21m（无重叠）；`coffee (56.8,14.7)` / `juice (56.8,17.3)` 的 `nearest` / `prompt` 正确，买完仍摆到小桌；两张躺椅 `col` 为 `ry=+1.571`，从侧面看靠背在陆侧、脚端（卷毛巾）指向海面 +x，小桌 / 托盘不穿插。
  - 计数：`facilities=33`、`navTargets=32`、`interactables=11`、`signAudit=91`（饮料站 3 块新牌均在 `SIGN_SAFE` 内、`hasSub=true`）；`pageErrors=[]`。
  - 截图（保留在 `.agents/shots/`）：`taskg-table-drinks.png`（桌上摆着咖啡 / 果汁）、`taskg-rest-area.png`（两张躺椅 + 小桌 + 小桌饮品）、`taskg-rest-sea-facing.png` / `taskg-lounger-profile.png`（躺椅面朝大海 +x，侧视靠背在陆侧、脚端朝海）、`taskg-drinks-beach.png`（新位置饮料亭）、`taskg-balloon-forecourt.png`、`taskg-snack-promenade.png`、`taskg-gelato-beach-surf.png`、`taskg-garden-east.png`、`taskg-garden-west.png`、`taskg-mechzone.png`、`taskg-pier-entrance.png`、`taskg-lighthouse-trail.png`、`taskg-map-zoom.png`。

## 三面环海布局（`world.js` / `environment.js`）

园区是西接大陆、东/北/南三面环海的半岛：

- **海岸线函数**（`world.js`，海面着色器里有同款 GLSL，**改一处必须同步另一处**）：
  - 东岸 `shoreX(z) = 104 + 3·sin(0.06z) + 1.5·sin(0.17z+0.8)`（沿用原式）；
  - 北岸 `northShore(x) = -121 − 2.5·sin(0.045x) − 1.2·sin(0.11x+0.4)`（≈ −124.7…−117.3）；
  - 南岸 `southShore(x) = 138 + 2.5·sin(0.04x+1.3) + 1.2·sin(0.1x)`（≈ 134.4…141.5）；
  - `westPush(x) = 6·max(0, −142 − x)`：x 西于 `COAST.xWest = -142` 后南北岸线向外撇开，海在这里收口，西侧保留大陆；
  - `coastI(x,z) = min(shoreX(z)−x, z−northShore(x)+push, southShore(x)−z+push)`：到最近海岸的有符号内陆距离（+ 内陆 / − 海上），供海面波浪、泡沫、摩托艇浅滩夹取和区域名用。
- **地形**（`natH`）：以原来的东岸剖面为底（园内平地 0；东滩 x 52→`shoreX` 由 0 升到 0.3m；东侧海里 −(x−shore)·0.085），北/南岸再刻一条 4m 宽沙埂（水线 0 → 0.3m，再用 3m 缓回底面）；离南北岸 7m 以上的园区内部与改版前完全一致。`walkH` 在栈桥之后先查 `islandH`，再 `natH`；`isDeepWater = walkH < −0.35`，所以三面海岸都能走到水线（北岸可走到 z≈−129，南岸 z≈+145），再往外被深水挡住。`WORLD = { minX:-131, maxX:232, minZ:-200, maxZ:204 }`（2026-12 随小岛扩建放大：原来 maxX 212 / minZ −134 / maxZ 148 会把听潮岛 z<−134 与珊瑚岛 z>148 上的行走钳回海里，导致上岛后走不动）。
- **地形网格**（`environment.js`）：`terrain-beach` 东滩/东海床（x 50..340, z −200..200，随小岛外扩）；`terrain-beach-north`（x −160..50, z −200..−108）与 `terrain-beach-south`（x −160..50, z 124..200）两条沙岸条带（顶点色按 `natH` 干沙/湿沙/浅水/深水着色，与东滩同一套沙色）；`terrain-land` 草地网格在园区内保持 y=−0.02，园区外按 `natH−0.25` 下沉（藏在沙带与海面之下）。
- **海面**：`ocean` 平面扩到 x −170..450、z −435..435（170×220 段）；顶点着色器用 `coastI` 算离岸距离：`off = smoothstep(0, 26, −i)` 调波浪幅度，并向内陆 `−6·smoothstep(0, 24, i)` 下沉，绝不穿出园内地面/沙滩；片元着色器的 `vDepth = max(0, −i)` 驱动三面的岸线泡沫带。
- **小地图**（`park.js drawParkMap` + `mapnav.js MAP_BOUNDS`，两处同步）：范围 `{ x0:-160, x1:240, z0:-196, z1:200 }`（`main.js` 的 `__park.map.state.bounds` 直接读 `MAP_BOUNDS`）；底图先铺整幅海面渐变，再用 `northShore → shoreX → southShore` 画半岛陆地多边形（西侧连大陆），四座小岛按 `ISLANDS` 椭圆画在海上（沙色椭圆 + 奶油色细描边 + 0.66 比例草地椭圆 + 一枚主题色圆点：椰风岛青绿 `#1f8a86` / 海鸥岛灰蓝 `#55617a` / 听潮岛珊瑚红 `#c0392b` / 珊瑚岛粉 `#e88fb0`）。导航节点/路线（都在园区陆地上）不变。
- **区域名**（`zoneName`，`#zone` 静态池 15→22 个 `.zone-i`）：先判四座小岛（`islandNorm < 1.08`）→ `coastI < -3` 且不在栈桥 →「环岛外海」→ `z < -110`「北岸沙滩」→ `z > 129.5`「南岸沙滩」→ 其余沿用原园区分区（栈桥仍是「海风码头 · 栈桥」）。
- 回归：`natH` 在园区所有既有设施点与改版前一致（如 (92,−92)=0.073、(60,−80)=0.256、(84,45)=0.124；机械区/主街/广场均为 0），主街/喷泉/机械区/沙滩/栈桥/灯塔 teleport 均 `onGround=true`；从 (36,−100) 向北走 2.6s 到 (36,−107.8) 仍在步道，从 (0,122) 向南走到 (0,129.6) 可继续到南岸沙滩；北岸/南岸/岛上的小狗跟随正常（`dist 2.06, blocked 0, inDeepWater false`）。

## 海面元素（L1，`js/sea.js`，`__park.sea`）

`createSea(ctx)` 在 `buildPark` 之后、`buildRides` 之前调用（`main.js` 里 `ctx.sea = sea` 供摩托艇读障碍），静态道具直接用公园的 `GeoBuilder`（`ctx.B`）合批；动态的是一批小 Group，全部在 `sea.update(dt, elapsed, night, noon)` 里按 `dt/elapsed` 更新。除可到达小岛上的棕榈 / 礁石（给岛上行走进出加 `col` 圆）外不给玩家加碰撞。

| 元素 | 数量 | 位置 / 动效 | 备注 |
|---|---|---|---|
| 可到达小岛 | 4 | **2026-12 扩建（约 2.4–2.8× 占地）**：椰风岛 `(188,84)` rx19/rz15 峰高 3.2m（东海偏南）、海鸥岛 `(190,−82)` rx15/rz13 峰高 2.8m（东海偏北）、**听潮岛** `(−40,−164)` rx20/rz15 峰高 3.0m（北海）、**珊瑚岛** `(−10,172)` rx19/rz15 峰高 3.0m（南海）。沙穹（`sandBeach`）+ 浅滩沙裙合并进 `B`；草坪（`islandGrass`）改为贴合 `islandH()` 的极坐标网格（`islands.js grassCap`，高出 3.5cm；旧版压扁半球在坡缘悬空 0.36m、会把脚吞进去）；主题布置见下节「小岛扩建与主题元素」；几何与 `world.js` 的 `ISLANDS` / `islandH()` 共用同一组 `(rx, rz, h)` | 可行走、可停靠、画进小地图 |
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
- **海域（`ARENA`，三面海）**：外框 `x[−150, 226] × z[−200, 204]`（随小岛扩建放大：椰风岛东缘约 208、听潮岛北缘约 −180、珊瑚岛南缘约 188，边界外留 16–20m 余量），再按 `coastI(x,z) > −3.2` 把艇从任何一段岸线（东/北/南 + 半岛两角）的浅滩推回海里（沿对应海岸法向）。外框撞到 = `onEdge('border')` →「已到海域边界，往回开吧」；浅滩夹取 = `onEdge('shore')` →「前面水太浅了，往回开吧」（静态池 `jetski-edge` / `jetski-shallow`，节流 1.5s，`edges`/`oob` 计数，**不动 `bumps` / `lastBump`**）。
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


## 小岛扩建与主题元素（2026-12）

**需求**：原来 4 座小岛上只有沙穹 + 少量棕榈 / 礁石，元素太少；同时把 4 座小岛与可航海域整体放大（每座岛都要能放下一组建筑 + 步行小径）。

### 1. 尺寸 / 边界（world.js · jetski.js · environment.js · mapnav.js · main.js）

| 项目 | 旧 | 新 |
|---|---|---|
| 椰风岛 `coconut` (188, 84) | rx12 / rz9.5 / 峰高 2.8 | **rx19 / rz15 / 峰高 3.2** |
| 海鸥岛 `gull` (190, −82) | rx9 / rz8 / 2.2 | **rx15 / rz13 / 峰高 2.8** |
| 听潮岛 `tide` (−40, −164) | rx14 / rz10 / 2.6 | **rx20 / rz15 / 峰高 3.0** |
| 珊瑚岛 `coral` (−10, 172) | rx13 / rz10 / 2.5 | **rx19 / rz15 / 峰高 3.0** |
| `islandH` 剖面 | `−0.12 + (h+0.12)·√(1−d²)` | `−0.5 + (h+0.5)·√(1−d²)`：岛缘沉到水面以下 0.5m，沙穹自然斜插进海里（旧版岛缘 −0.12 叠在上凸的浅滩沙裙上，远看像一块架高的沙饼）；可行走岸线仍是 `h > −0.35`（≈ d 0.999） |
| `WORLD`（角色 / 狗的活动边界） | `maxX 212 / minZ −134 / maxZ 148` | **`maxX 232 / minZ −200 / maxZ 204`** —— 旧边界会把听潮岛（z<−134）与珊瑚岛（z>148）上按 W 的位移钳回海里（`character.js moveStep` 的 WORLD 钳位先于深水判定），导致这两座岛传送上去后**走不动** |
| 摩托艇 `ARENA` | `x[−140,214] × z[−188,192]` | **`x[−150,226] × z[−200,204]`**（椰风岛东缘 ≈208、听潮岛北缘 ≈−180、珊瑚岛南缘 ≈188，边界外留 16–20m；`border` / `shore` 提示逻辑不变） |
| 小地图 / 导览图 `MAP_BOUNDS`（`park.js` + `mapnav.js`） | `{x0:-150,x1:230,z0:-178,z1:190}` | **`{x0:-160,x1:240,z0:-196,z1:200}`**（`main.js` 的 `__park.map.state.bounds` 直接读 `MAP_BOUNDS`，不再写死） |
| `environment.js` 地形条带 | 东滩 z −180..180；北 −172..−108；南 124..176 | 东滩 z **−200..200**；北 **−200..−108**；南 124..**200**（海面平面原本就覆盖 x −170..450 / z ±435，无需改） |

- 岸线函数 `shoreX / northShore / southShore / coastI / westPush` 与海面着色器 GLSL **没动**（大陆原有布局、走向、`natH` 完全不变）。
- 区域名 `zoneName()` 用 `islandNorm < 1.08` → 自动跟着新半径走（4 个 `.zone-i` 名称不变）；`#zone` 池不用改。
- 新增岛屿避开既有海面道具：浮标 / 帆船 / 小渔船 / 巡航快艇 / 栈桥 / 远岛的坐标逐一核对无交叠（最近的是 `(164, 84)` 的巡航快艇航迹，距椰风岛岸 ≈5m）。
- 小地图 `drawParkMap` 的岛屿：沙色椭圆 + `rgba(255,246,224,0.55)` 细描边 + 0.66 比例草地椭圆 + 一枚主题色圆点（椰风岛 `#1f8a86`、海鸥岛 `#55617a`、听潮岛 `#c0392b`、珊瑚岛 `#e88fb0`）。

### 2. 主题布置（`js/islands.js`，全部合并进 `B` 的静态材质桶 → 0 个新增 draw call，仅新材质 `guideBoard` +1）

| 岛 | 主题 | 主要元素（世界坐标 / 设施位） | 休息点 |
|---|---|---|---|
| 椰风岛 | **椰林凉亭** | 八角凉亭 `(188, 84)` R2.6、青瓦锥顶 `roofTeal` + 白柱 + 黄铜顶饰，石台基 `top = 3.34m`（`col.addCircle(..., top)` 可走上去）；亭内两张对坐长椅；西坡一张望海长椅 `(177.55, 88.5)`；西南岸木板坡道 `(172.8, 90.9)→(176.6, 89.4)` 接石板小径到亭前；岛名牌 `(176.22, 91.5)` 朝西南；7 棵棕榈、3 个花坛、2 盏路灯、救生圈、珊瑚旗、5 块礁石 | `bench18/19`（亭内）、`bench20`（望海） |
| 海鸥岛 | **观鸟台** | 抬高木平台 `(190, −82)` 4.8×4.0m、`top = 3.08m`（可走 `top` 碰撞体 + 四角木腿）；木柱板条顶棚；东 / 北 / 南三面白栏杆（`island-rail` 碰撞段，西侧留入口）；两张朝东看海长椅；东栏杆旁黄铜望远镜；西岸石板小径 `(178, −80.7)→平台西缘`；岛名牌 `(181.3, −77.84)` 朝西；4 棵棕榈、2 个花坛、2 盏路灯、救生圈、青绿旗、4 块礁石 | `bench21/22`（平台上） |
| 听潮岛 | **潮声灯塔亭** | 八角亭 `(−40, −164)` R2.6、红瓦锥顶 `roofRed` + 深蓝柱，顶上一盏**航标灯**（`glassLamp` + `bulbWarm` + `fx.bulbs` 夜间发光），石台基 `top = 3.14m`；亭内两张长椅；北坡一张面朝北海的长椅 `(−29, −170)`；南岸木板坡道 `(−38.4, −151.7)→(−39.2, −155.6)` 接石板路到亭前；岛名牌 `(−34, −156.2)` 朝南；5 棵棕榈、2 个花坛、2 盏路灯、救生圈、芥末黄旗、6 块礁石（潮池礁石集中在西 / 北侧） | `bench23/24`（亭内）、`bench25`（望海） |
| 珊瑚岛 | **花棚躺椅区** | 花棚 `(−10, 172)`：4 根白柱（3.6×2.5m、净高 2.75m）+ 横梁 + 7 根木板条 + 藤蔓花球；棚南 2 张面朝南海的躺椅 `(−5.44, 175.0)` / `(−1.64, 174.7)` + 中间一张小圆桌（花瓶）；北岸木板坡道 `(−10.95, 159.7)→(−10.76, 163.3)` 接石板路到棚前；岛名牌 `(−6.2, 162.7)` 朝北；4 棵棕榈、3 个花坛、2 盏路灯、救生圈、珊瑚旗、4 块礁石 | `lounge54/55`（躺下） |

- **草坪**：旧的 `islandGrass` 压扁半球在坡缘高出沙穹最多 0.36m（放大后更宽）会把角色小腿吞进去；改成 `grassCap()` 极坐标网格（中心 + 5 圈 × 28 段），每个顶点取 `islandH(x,z)+0.035`（最外圈 +0.012），与可行走面完全贴合。
- **小径**：`pathTiles()` 沿折线每 ~1.0m 铺一块石板（`plaza` 0.95×0.12×0.74）或木板（`planks` 1.45×0.10×0.92），每块按自身中心 `islandH` 落位并带 ±0.06 rad 随机转角；网格坡度 ≤0.17，埋深 0.06 / 露出 0.06，不悬空不穿模。
- **路灯**：复用 `park.js lamp()`（`glassLamp`/`bulbWarm` 夜间自发光 + `fx.bulbs` 光晕精灵），灯座按 `islandH−0.12` 埋进坡里；可碰撞圆 r0.24。听潮岛航标灯也推入 `fx.bulbs`。
- **岛名牌**：`islandSign()` 走 `B.sign` → `drawSignText` 安全框（新增 4 块 atlas 牌，**每块调用两次 `B.sign` 放在 z ±0.056**——`B.sign` 原本把正反两面画在同一个 z，背面那一面会被 0.1m 厚的牌板盒挡住；珊瑚岛牌朝北，从南侧看就是背面，所以必须双面）。双语：`椰风岛 / COCONUT ISLE · PALM PAVILION`、`海鸥岛 / GULL ROCK · BIRD LOOKOUT`、`听潮岛 / TIDE SONG ISLE · TIDE PAVILION`、`珊瑚岛 / CORAL CAY · FLOWER LOUNGE`。牌脚有 `top` 碰撞盒（可跨上去），两根立柱是 r0.2 圆碰撞。
- **碰撞体**（`col` 标签）：`island-pavilion`×2（圆，带可走 top）、`island-deck`×1（盒，带可走 top）、`island-post`×24、`island-rail`×3、`island-sign`×8、`island-footing`×4、`island-flowerbed`×10、`island-flag`×4、`island-rock`×19、`island-scope`×1、`island-table`×1。**登陆走廊留空**：礁石全部挪出各岛面向园区的登陆方向（椰风 / 海鸥西南、听潮南、珊瑚北）到中心的直线（实测：旧摆法里椰风岛一颗 r1.3 礁石正好挡在落点 → 亭子的直线上，按 W 0.25m 就被顶住）；`findStandSpot` 的岛岸扫描（`d ≤ 0.86, islandH ≥ 0.22`）在四岛各方向都能找到无碰撞干沙点。
- **可走高度**：平台 / 台基统一用 `col.addCircle/addBox(..., top)`（`groundAt` 在 `feetY + step(0.62)` 内可踏上去），`walkH` / `islandH` 的定义不变，所以角色 / 狗在岛上的贴地仍是 `max(walkH, groundAt)`，不会穿台基。
- **休息点**：`park.js` 把 `addRestPoint` 提成模块级 `pushRestPoint(inter, kind, x, z, ry, y0, o)` + `resetRestCounts()`（`buildPark` 与 `islands.js` 共用，编号连续）。四座岛共 **8 张长椅（`bench18..25`）+ 2 张躺椅（`lounge54/55`）**；全园 `interactables` 94 个（`sit` 25 + `lie` 55 + 其他 14）。
- **调试**：`__park.islandFeatures` / `__park.sea.features` → `{ coconut:{pavilion:{x,z,y,top},sign:{x,z},benches,landing}, gull:{deck,sign,...}, tide:{pavilion,...}, coral:{arbour:{x,z,y(地面),top(花棚梁高)},loungers,...} }`。

### 3. 验收（Playwright `channel:'chrome'` headless，脚本 `.agents/islands/verify.mjs`，**全绿、pageerror 0**）

- 桌面 1440×900：`interactables 94 / sit 25 / lie 55 / facilities 36 / signAudit 103`；`signAudit` 全部字形框在 `box` 内、距画布四边 ≥4px、含中文必有含拉丁字母的副标题（`fails=[]`）；4 块岛名牌双语（正反两面共 8 条审计）。
- 四岛逐岛实走：传送到东滩 `(106,44)` → 等 `nearest='jetski'` → `E` 上艇 → `debugSet` 泊到岛岸外 1.28R → `E` 下艇 → 落点 `zone` 就是岛名、`onGround=true`、`nearest='jetski'`（可再按 E 回艇）：
  - 椰风岛落点 `(172.99, 1.48, 79.5)` → 按 W 前进 1.7m 正常（此前 WORLD 钳位问题已验证修复）；走到台基中心 `(188, 84)` 站上 `y=3.34`（= `top`，`col.resolve` 推出 0）→ `bench18` 坐下（`restId=bench18`、`resting='sit'`）→ 起身 `resting=null`。
  - 海鸥岛落点 `(178.15, 1.26, −85.9)` → 走 1.72m → 平台上 `(190, −82)` 站到 `y=3.08` → `bench21` 坐下 / 起身。
  - 听潮岛落点 `(−55.8, 1.37, −168.5)`（旧 WORLD minZ −134 会在这里走不动）→ 走 1.7m → 亭台 `(−40, −164)` 站到 `y=3.14` → `bench23` 坐下 / 起身。
  - 珊瑚岛落点 `(−10.38, 1.5, 184.3)` → 走 1.7m → 花棚中心 `(−10, 172)` 站地面 `y=3.0` → `lounge54` 躺下（`resting='lie'`）/ 起身。
  - 注：无头软件渲染实测只有 ~0.3 fps（`fpsAvg` 初值 60 是旧值），所以按 W 1.8m 耗时 5–8s；这是测试环境帧率，不是角色速度（逻辑仍是 3 m/s × dt ≤ 0.05 钳位）。
- 触屏 844×390：`body.touch`、无横向溢出；同样在东滩上艇 → 泊椰风岛 → `E` 下艇 → `zone='椰风岛'`、`mode='walk'`、`onGround=true`；`pageerror 0`。
- 截图（`.agents/shots/`，保留）：`islands-gate-approach-desktop-1440x900.png`（出生视角左右两块牌）、`islands-gate-mapboard-desktop.png`、`islands-gate-guideboard-desktop.png`、`islands-gate-guideboard-progress-desktop.png`（打勾态）、`islands-gate-guideboard-touch-844x390.png`、`islands-gate-mapboard-touch-844x390.png`、`islands-spawn-touch-844x390.png`、`islands-coconut-desktop-1440x900.png`、`islands-gull-desktop-1440x900.png`、`islands-tide-desktop-1440x900.png`、`islands-coral-desktop-1440x900.png`、`islands-tide-night-desktop-1440x900.png`、`islands-coconut-night-desktop-1440x900.png`、`islands-coral-night-desktop-1440x900.png`、`islands-map-open-desktop-1440x900.png`（放大导览图含新岛轮廓）。
- **draw call / 几何**：岛屿所有新几何都进 `B` 的现有材质桶（`planks / plaza / curb / concrete / steelWhite / steelNavy / roofTeal / roofRed / hedge / bark / rock / soil / sandBeach / islandGrass / fabric* / glassLamp / bulbWarm / brass / _sign`），不产生独立网格；全场景 `staticMaterials = 50`，其中相对改前**唯一新增的静态材质是 `guideBoard`**（导览图板原本就有 `mapBoard`）→ **静态 draw call 净增 +1**（导览图板最后一帧仍只画 1 次，它在广场视角可见）；实测出生广场视角 `drawCalls 313 / staticTris 287,972 / triangles 526,989`，触屏 844×390 广场视角 `drawCalls 337`，四座小岛在岛上视角同样只画现有材质桶，不新增 draw call。

## 大门外园区导览图 + 游玩攻略牌子（游园清单）

- **根因**：旧园区导览图板 `(-8.6, 99.2)` 摆在入口广场的**拱门内侧**（拱门在 z=104，广场 z 96..112），游客从前庭（z 114..127，出生点 `(0, 123.2)`）进园时先看到的是背面 / 侧面，回头才看得见。
- **现在（`park.js` C 段，前庭 `y0 = 0.04`）**：
  - **园区导览图板**移到大门外西侧 `(−10.8, 116.6)`，`ry = 0`（面朝 +z = 南，正对进园游客）；两根钢柱 + 混凝土基座 + `steelNavy` 板 3.5×2.5 + 珊瑚檐 + 顶匾 `园区导览图 / PARK MAP · OUTSIDE THE GATE` + 两枚暖光灯泡；`mapBoard` 平面改为 **2.64×2.2**（768×640 纹理 = 1.2:1，旧 3.2×2.2 把地图横向拉宽 21%）；`col.addBox(mx, mz, 1.9, 0.28, 0, 'mapboard')`。
  - **游玩攻略牌（游园清单）** 放在东侧 `(10.6, 116.6)`，与导览图板对称夹住中央通道（中间 x −4..4 净空，不挡台阶），**双面**（`+z` 与 `-z` 各一块 2.7×3.5 平面，南北两侧都能读）；钢柱 + 基座 + `steelNavy` 板 2.95×3.7 + 珊瑚檐 + 2 枚暖光灯泡；`col.addBox(gx, mz, 1.58, 0.28, 0, 'guideboard')`。
  - 两块牌都 **面向来客**、在出生点相机视野内（出生相机在 `(0, 2.9, 132.4)` 看向 `(0, 1.9, 116)`，两块牌中心与视线夹角 ≈33.8° < 水平半视角 41.5°），实测截图左右各一块清晰可见。
- **牌面绘制（`drawGuideBoard(ctx, done)` → `makeGuideBoard(ctx)`，720×900 画布）**：
  - 深蓝底 + 顶部浅蓝标题带 + 金色双线框；标题走 `drawSignText`：`游玩攻略 / PARK CHECKLIST · 游园清单`（进 `signTextAudit`，`label='guide-board'`）。
  - **8 行清单**（只列场地提供的娱乐方式 / 体验；每行：自绘方框 checkbox + 中文（可多行）+ 英文副标题，**每行用 `measureText()` 量宽后自动缩字号**，行高固定排版，不出框；字号 26/15px、行距 12px，重排后底部留白更大）：
    1. 坐遍 7 大设施 — 摩天轮 · 过山车 · 跳楼机 · 大摆锤 · 旋转木马 · 碰碰车 · 摆渡船 / Ride all 7 rides
    2. 领一束海风气球 / Get a bunch of balloons
    3. 吃一份铁板鱿鱼 / Try the grilled squid
    4. 喝咖啡与鲜榨果汁 / Coffee & fresh juice at the beach bar
    5. 躺椅上看海 / Lounge on the beach and watch the sea
    6. 骑摩托艇出海 / Ride a jet ski out to sea
    7. 登上一座小岛 / Land on one of the four islands
    8. 夜晚看灯光 / See the park lights at night
    （「和宠物犬玩」「试试清屏截图」不是场地娱乐方式，已按要求删掉）
  - 背景木纹噪点用固定种子（`1664525/1013904223`），重绘不会闪；`GUIDE_ITEMS` 从 `park.js` 导出。
- **进度联动（简单可靠，只在事件发生时重绘一次纹理）**：`main.js` 的 `guideDone`（Set）+ `GUIDE_KEYS = ['rides','balloon','snack','drink','lounge','jetski','island','night']`（8 项，与牌面 8 行一一对应）→ `guideCheck(key)` 写入后调用 `ctx.guideBoard.setProgress(guideDone)`（重画画布 + `texture.needsUpdate`，正反两面共用同一材质）。
  - `rides`：`boardRide` 记录 7 个可乘设施（ferris / coaster / drop / pendulum / carousel / bumper / ferry），集齐 7 个才打勾；
  - `balloon / snack / drink`：`tryInteract` 的 balloon / snack / coffee / juice 分支；`lounge`：`startRest` 且 `kind==='lie'`；
  - `jetski`：`boardRide` 且 `ride.kind==='jetski'`；`island`：HUD 区域名切到任一岛名；
  - `night`：`setTime(1)`。
  - （「和宠物犬玩」与「清屏截图」两项连同 `dog` / `hud` 进度键已删除。）
  - 打勾样式：青绿勾 + 方框底色 + 中文划掉 + 英文变青绿（见截图 `islands-gate-guideboard-progress-desktop.png`）。
- **夜间**：`NIGHT_EMISSIVE` 新增 `['guideBoard', 0.3, 1.15]`（`mapBoard` 原本就有）。
- **调试**：`__park.parkSigns = { mapBoard:{x,z,y,ry,w,h,centerY,collider}, guideBoard:{...} }`；`__park.guideBoard = { items, keys, done:[key...], ridesDone, x, z, canvasW, canvasH }`。
- **验收**（W 组返工后复测）：`__park.parkSigns` 两块牌 z=116.6 > 台阶外沿 114.5、`ry=0`、`mapboard/guideboard` 碰撞体各 1；`signAudit` 103 条（导览图板 `map-board` + 攻略牌 `guide-board` 头图在内）全部在安全框内；`__park.guideBoard.items === 8`、`keys` 8 项不含 `dog`/`hud`；进度联动实测：上摩托艇 / 登岛 / 躺椅 / 夜晚灯光 / 气球 / 鱿鱼 / 咖啡 7 项在真实操作后打勾（`done` 7/8，`rides` 需集齐 7 个设施保持未勾），清屏与陪狗不再触发打勾；牌面 8 行文字重截，见 `islands-gate-guideboard-desktop.png` / `islands-gate-guideboard-progress-desktop.png`；截图见上节列表。

- **不做靠近特写镜头 / 自动相机**（W 组最终决定：用户「算了，不要特写镜头，只要有这两个牌子就行了」）：此前试过的 2D 覆盖面板与走近推近镜头两版方案都已整套删除（含 HTML / CSS / JS 与调试字段，当前源码无残留）；两块牌就是 3D 世界里的静态牌面，相机始终是普通第三人称（`cam.pos` 不被覆盖、无任何自动相机行为），`__park.parkSigns` 仍暴露两块牌的位置 / 尺寸便于验收。

### 相机避障高度感知：站在牌旁不再莫名「放大」（W 组收尾）

**用户反馈**：「人物站在游玩攻略右侧或者站在园区导览图左侧，有明显放大镜头，这是为什么？」（上一轮已删除特写镜头，所以与牌子功能无关。）

**复现与根因（`.agents/islands/camzoom-before.log` / `camzoom-repro.mjs` / `camzoom-who.mjs`）**
- 根因不在两块牌，也不存在任何自动相机：是 `main.js collideCam()` 的遮挡判定**只有 2D、把所有碰撞体都当成无限高**。前庭在两块牌外侧 `(±12, 124.8)` 各有一个 0.5m 高的花坛（`planter` 碰撞盒 2.0×0.8，`top = 0.6`）；玩家站在游玩攻略牌右侧（x≈12.2–13.6）或导览图板左侧（x≈−12.2–−13.6）、面朝北时，默认第三人称相机在身后 8.9m、高度 y≈2.94m，**正好悬在花坛上方**——却因花坛碰撞盒被当成墙，`collideCam` 逐档回缩到 f=0.74/0.62，相机水平距离从 8.92m 被拉到 **6.6m（近 26%）**，观感就是「明显放大」。同理 1m 高的栅栏（前庭 z=127 围栏 `fence`）、绿篱 `hedge`、1m 垃圾桶 `bin`、花圃台 `flowerbed` 等低矮物也会误挡相机。
- 改前实测（1440×900，`cam.dist=9, pitch=0.13`，期望水平相机→目标距离 8.92m）：
  - 实时相机：`guide-right (12.4,116.6)` 默认 yaw 0° → `camToTarget = 6.36m`（camPos z=122.96，控制点 (0,120) 同 yaw 为 8.65m）；`map-left (−12.4,116.6)` 扫描 6.6m。
  - 24 个朝向扫描：`guide-right-near` 3 次被拉近、最近 **4.46m**；`guide-right-far` 3/24、4.46m；`map-left-far` 3/24、4.46m；`map-left-south` 4/24；`guide-back`/`map-back` 还被 12m 高的拱门柱（gate）拉近（属正常遮挡）。

**改法（高度感知的相机避障，玩家碰撞零改动）**
- `world.js` `Colliders.resolve(pos, r, feetY = -Infinity, step = 0.62, camY = null)` 新增第 5 参数 `camY`（相机探针高度）：`camY !== null` 时，碰撞体的相机遮挡高度取 `camTop ?? top`，若 `camY > 该高度 + 0.2` 则**对相机忽略**（相机从上方飞过）；无 `top` / `camTop` 的墙体、门柱、灯杆、树、牌板、牌脚等照常遮挡。`camY = null` 时逻辑与原实现逐行一致（`top <= feetY + step` 可踏上去），玩家行走 / 跳跃 / 碰撞完全不变。
- `main.js` `collideCam(tx, ty, tz, pos)`：沿「目标点 → 期望相机位」逐档（1 / 0.86 / 0.74 / 0.62 / 0.5 / 0.38 / 0.26）先算探针高度 `ty + (pos.y − ty)·f`，再 `col.resolve(_probe, 0.3, -Infinity, 0.62, 探针高度)`；相机避障仍然只有「期望机位落在高障碍里才回缩」，不穿墙、不穿牌。
- `park.js` 给低矮且不可踏的碰撞体补 `camTop`：`fence()` → `y0 + h + 0.15`、`hedgeRow()` → `h + 0.15`、`bin()` → `y0 + 1.15`、`plaza-edge` → 1.75（0.6m 台 + 1.0m 栏杆）；`planter / bench / sunLounger / island-footing / island-flowerbed / island-table` 等已有 `top` 的直接沿用。
- 未动牌子的碰撞盒（玩家仍不能穿过牌板 / 撞到牌脚）；没有任何贴近特写或自动相机。

**修后实测（`.agents/islands/camzoom-after.log`）**
- 实时相机（同点位）：`guide-right` yaw 0° → **8.60m**（camPos z=125.2，+35% 回到正常，改前 6.36m）；`map-left` yaw 0° → **8.64m**；控制点 (0,120) 同条件 8.62–8.65m（≤0.5% 偏差），90°/180°/270° 各点 8.77–8.94m 与控制点一致。
- 24 朝向扫描（改前 → 改后）：
  - `guide-right-near`：3/24 次拉近、最近 4.46m → **0/24**、8.92m；
  - `guide-right-south`：4/24、7.67m → **0/24**、8.92m；`guide-right-diag`：3/24 → **0/24**；
  - `map-left-south`：4/24 → **0/24**；`map-left-north`：3/24 → **0/24**；`map-left-diag`：2/24 → **0/24**；`map-left-far`：3/24、4.46m → **0/24**；
  - `map-left-near` 仅 yaw 120° 落在 5m 灯杆上 → 7.67m（改前 4/24），`guide-right-far` 仅 yaw 240° 落在指示牌立柱上 → 7.67m；`guide-back`/`map-back` yaw 180° 仍是 12m 拱门柱（gate）7.67m —— 均为高障碍正常遮挡，园区别处同样如此（如灯杆 / 摊位 / 树）。
- 两牌周围 1.5 / 2.5 / 3.5 / 4m × 正 / 背 / 左 / 右 / 四对角 × 8 朝向（`.agents/islands/camzoom-who.mjs`）：除 3.5–4m 外落到摊位/拱门柱/灯杆的个别朝向外，其余全部 0 次拉近（8.92m）。
- 截图（`.agents/shots/`，保留）：`camzoom-before-guide-right.png`、`camzoom-before-map-left.png`、`camzoom-after-guide-right-yaw0.png`、`camzoom-after-map-left-yaw0.png`、`camzoom-after-control-yaw0.png`（默认 yaw 0 下改后相机回到正常 9m 距离）、`camzoom-before/after-control.png`。
## 已知取舍

- 触屏不提供镜头距离缩放（小地图有双指捏合）；镜头距离用默认 7.2 m。
- 手机清晰度靠自适应 DPR（初始 min(dpr, 2.25)，可升到 min(dpr, 3)，低 fps 自动退到 ≥1.5）；超高 DPR 屏（3.5）不追到原生 DPR，以帧率换清晰度。
- 游戏面不做双主题（沿用项目硬约束 11），HUD 配色固定海滨海报色。
- 旋转引导靠 CSS `orientation: portrait` + `body.touch` 判定；`screen.orientation.lock('landscape')` 只在进入全屏时尽力调用一次（`catch` 失败，不强制，非全屏 / 桌面不锁）。

## 手机端小地图界面整理（Q 组）

- **隐藏「目的地」按钮**：触屏 1×（`body.touch`）不显示 `#mm-list-btn`——`width/height/min-width/min-height: 0`、`padding: 0; border: 0; overflow: hidden; opacity: 0; visibility: hidden; pointer-events: none`（不是 `display:none`，按钮里的「目的地」文本仍可被浏览器翻译）；`#mm-list` 在触屏 1× 由 CSS（`body.touch .minimap-wrap:not(.zoomed) .mm-list`）和 JS 双重兜底，即使被强行加 `.open` 也保持 `opacity: 0; visibility: hidden; pointer-events: none`。目的地入口改为：轻点地图标记直接导航，或放大到大地图后用侧边栏列表；桌面 1× 的 `目的地 L / 地图 F / + −` 按钮栏与 `#mm-list` 弹窗完全不变。
- **`+ / −` 紧贴地图**：触屏 1× 的 `.map-zoom-ctl` 绝对定位在 `.minimap-wrap` 右外侧（`left: calc(100% + 0.3--s)`、`top: calc(0.55--s)` 与画布顶对齐），两枚 3.9`--s` 按钮（手机 44.1px、平板 56.9px）叠成一枚深色竖胶囊（`border-radius: 999px`、中间 1px 分隔线、`−` 在 1× `disabled` 但保留 `opacity: 0.5` 可见），按钮 rect 距面板外框 0.30`--s`（手机 3.4px、平板 4.4px）；`title` / `aria-label` 保留。放大态由 `.minimap-wrap.zoomed .map-zoom-ctl`（更高优先级）放回大地图左下角，圆形按钮样式不变。
- **触屏 1× 导航条**：`#nav-hud` 在 `.minimap-stage` 内定位 `left: calc(100% + 5.25--s)`（= 0.55 padding + 0.3 间距 + 3.9 胶囊宽 + 0.5 间距）、`top: 50%; transform: translateY(-50%)`，宽 20`--s`、高 51.7px（手机）/66.2px（平板）；屏幕宽 ≤560px（窄竖屏）改排到小地图下方（`transform: none; left: 0; top: calc(100% + 0.8--s); width: 22--s`）。实测 844×390 / 667×375 / 1024×768 / 568×320：导航条不与缩放胶囊、chips、右上按钮、返回入口、摇杆、动作键、toast、fac-tip/infocard 重叠，`scrollWidth === clientWidth`；568×320 下胶囊底 y=147.0、欢迎 toast 顶 y=150.7、摇杆顶 y=169.7。
- **实测（Playwright headless Chrome，`hasTouch: true`，844×390 / 667×375 / 1024×768 / 568×320 + 桌面 1440×900）**：
  - 触屏：`#mm-list-btn` rect 0×0、`visibility:hidden`、`opacity:0`、`pointer-events:none`，`elementFromPoint` 不命中；按 `L` 后 `window.__park.mapListOpen === false`、`body.mm-list-open` 不出现、`#mm-list` 保持 hidden/0；程序调用隐藏按钮 `.click()` 也不打开；强行加 `.open` 仍不可见。
  - 缩放：点 `+` 后 `mapOpen === true`、`zoom = mapZoomMax()`（3.01 / 2.89 / 4.68 / 2.44），侧边栏、`#map-close`、侧栏列表行可见且 ≥44px，点侧栏行开始导航（`nav.state.active`，`#nav-hud.on` 在大地图顶部、不压侧栏/关闭/缩放键）；点 `−` 回 1×；双指捏合张开 → 放大、捏合 → 回 1× 均通过；轻点小地图标记开始导航；CDP 触摸推摇杆角色移动 4.3m 后松手停止；`跑` 切换、`跳` 起跳、`互动` 键可命中。
  - 桌面 1440×900：`body.touch` 不出现；`.map-bar` 仍 flex 一行显示 `目的地 (124×40)`、`地图 (105×40)`、`+ −`（各 40×40）；`L` 开关弹窗（焦点第一行 `.mm-item`、Esc 关闭焦点回 `#mm-list-btn`）；点按钮开弹窗（30 行）、点行开始导航；`F` 开放大地图（焦点 `.map-dest`、`#map-close` 高 36.8px、缩放键在地图内左下）、再按 `F` 收起焦点回 `#map-open-btn`；点 `+` / `−` 两档切换正常。
  - `npm run check:games`、`npm run test:run`、`npm run build` 全绿；pageerror 0。
