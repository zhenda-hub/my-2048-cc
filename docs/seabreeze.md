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
| `js/jetski.js` | L2 可骑摩托艇 `rides.jetski`：造型、驾驶物理、边界 / 障碍反弹、尾迹、追尾相机、下艇落点 |
| `js/vehicles.js` | 两个租车点（南：前庭西侧 `bike1..3 / moto1..2`；北：观景台步道旁 `nbike1..3 / nmoto1`，共 9 辆）：低多边形造型、地面驾驶物理、`col.resolve` 碰撞 / 水边 / 园区边界阻挡、追尾相机、上下车落点、停车区静态装饰、两处租车点设施与地图标记 `RENTAL_MARKS`；`__park.vehicles / vehicleZones` |
| `js/park.js` `rides.js` `npc.js` `environment.js` `world.js` `textures.js` `audio.js` | 场景 / 设施 / 游客 / 环境 / 碰撞 / 贴图 / 程序化音频 |
| `js/fountain.js` | 海风喷泉水景（`createFountain(scene)` → `{ group, update, sample, ... }`；水柱/叠水水幕/抛物线水弧/水滴/水雾/涟漪着色器/夜间辉光与 2 盏点光，由 `main.js` 每帧 `fountain.update(dt, elapsed, night, show.visual)` 驱动，`__park.fountain` 暴露；灯光秀期间 `uShow/uTint` 染色提亮，level 0 精确还原） |
| `js/show.js` | 夜间灯光秀（`createLightShow({scene, fx, rides, onChange})`）：72 s / 120 BPM 循环，摩天轮轮缘灯（挂在 `rides.ferris.wheel` 上的 1 个 additive Points）、主街串灯追逐（`fx.bulbs` 上 1 个 Points）、海滨舞台 4 束追光 + 2 盏 SpotLight + 灯带 Points、灯塔光束加速/变色；`__park.show` 暴露 |
| `js/parade.js` | 巡游队伍（`createParade({scene, onStart, onStop})`）：10 个行走角色（7 个 InstancedMesh 身体部件 + 旗/气球/鼓/帽子/球/指挥棒道具）+ 1 辆合并顶点色花车（+旋转星徽与灯点），闭合 Catmull-Rom 路线 357 m；`__park.parade` 暴露 |

## 操作

**桌面（键鼠）**

| 输入 | 动作 |
|---|---|
| `W A S D` / 方向键 | 相对镜头方向移动 |
| `Shift` | 奔跑（6.6 m/s，步行 3 m/s） |
| `Space` | 跳跃 |
| 鼠标左键 / 拖动 | **不做 Pointer Lock，按住鼠标左键拖动转视角**：向上拖仰望天空、向下拖俯视；乘坐时环视。之前点击画布会 `requestPointerLock()`，在真实桌面机上出现过光标飘到左上角 / 鼠标被限制在主屏 1920×1080 区域内（曾误判为 Chrome 副屏 bug，加了副屏检测后仍复现），所以已彻底去掉指针锁定（`main.js` 不再调用 `requestPointerLock`，无 `pointerlockchange` 监听、无 `releasePointerLock`），只保留原有的 `dragging` + `movementX/Y` 拖拽兜底；单击（位移 < 6px）仍点选设施。桌面提示条 `#lockhint` 固定为「按住鼠标左键拖动转视角 · 滚轮缩放」；`__park.state.locked` 恒为 `false`。 |
| 滚轮 | 镜头拉近 / 拉远（2.4–14 m） |
| `单击画面里的设施` | 直接展开该设施介绍卡并 **pinned**（不会 8s 自动收起，点 × 关闭） |
| 小地图下方按钮栏 `目的地 L` / `地图 F` / `+ −` 或鼠标滚轮 | 地图面板两档切换：最小（角落小地图 + 按钮栏）↔ 最大（居中悬浮大地图 + 右侧园区导览侧边栏）；`地图 F` 与 `+` 等效 |
| `F` | 打开 / 收起园区导览大地图：1× → 放大并把焦点放到侧边栏列表（优先当前选中项，否则第一行），打开时清空按住的移动键；已放大 → 收起回 1×，焦点还给 `地图` 入口按钮 |
| `L` | 开关 1× 的「目的地」弹窗 `#mm-list`（同按钮，同步 `aria-expanded`）；大地图打开时把焦点移到侧边栏列表第一行 |
| `↑` `↓` `Home` `End`（地图打开时） | 在侧栏列表（放大）或 `#mm-list` 弹窗（1×）里移动焦点 / 高亮行（roving tabindex，只当前行 `tabIndex=0`）；**方向键此时不写入移动用的 `keys`，也不会驱动角色**，关闭地图后恢复 |
| `Enter`（地图打开时） | 激活当前高亮行：开始导航 / 已在导航的同一项再按一次取消；焦点就在按钮上时走原生点击，不会双触发 |
| `Esc` | 依次关闭：1× 目的地弹窗（焦点回 `#mm-list-btn`）→ 侧栏列表焦点（第一次 Esc 退出列表，地图仍开）→ 大地图（焦点回 `地图` 入口按钮）；不退出游戏、也不触发浏览器/游戏外的退出 |
| 小地图标记（鼠标悬停） | 桌面鼠标悬停标记：canvas 画奶油色高亮圈、`#map-tip` 显示设施名、光标变 `pointer`；移出 / 拖动时清除；触屏不依赖悬停（点按仍是导航） |
| 小地图标记 / 目的地图 / 侧边栏列表 | 开始步行导航：地图画沿步道的路线折线，导航条显示指向箭头 + 距离；到达自动结束。选中行同时加 `.on` 与 `aria-current="true"` |
| `E` | 互动：乘坐 / 下车、领气球 / 吃小吃（免费）、沙滩饮料站买咖啡或果汁（免费，饮品摆到沙滩休憩区小桌）、巡航时退出（骑摩托艇时再按 `E` 下艇回沙滩）；前庭租车点靠近自行车 / 摩托车按 `E` 上车、骑行中再按 `E` 下车（车停在原地）；长椅坐下休息 / 沙滩躺椅躺下休息，休息中再按 E 起身 |
| `E` | 互动：乘坐 / 下车、领气球 / 吃小吃（免费）、巡航时退出；骑摩托艇时再按 `E` 下艇回沙滩 |
| 骑摩托艇时 `W` `S` `A` `D` | `W` 油门（最高约 14 m/s）、`S` 刹车 / 倒车（约 −4.2 m/s）、`A` `D` 转向（带侧倾与少量侧滑惯性），松手滑行减速；鼠标拖动环视 |
| 骑自行车 / 摩托车时 `W` `S` `A` `D` | `W` 前进 / 加速、`S` 刹车 / 倒车、`A` `D` 转向（摩托车带明显侧倾）；自行车坐姿 7.2 m/s，**按住 `Shift` 站起蹬 10.0 m/s**；摩托车最高 14.5 m/s；松手滑行减速；鼠标拖动环视；撞围栏 / 建筑 / 设施被挡不穿透，海边与园区边界自动停下并提示；`E` 下车（车停在原地） |
| `N` / `C` / `M` / `H` / `R` | 时段三态 / 自动巡航 / 静音 / 说明 / 回入口（地图打开时 `N/C/M/H` 仍可用；`R` 与移动 / 奔跑 / 跳跃 / `E` 一起暂停） |
| `V` / `P` | 夜间灯光秀 开 / 关 / 重看 / 巡游 立即开始 / 停止（见「夜晚灯光秀 + 巡游」） |
| `H` / 右上 `? 说明` / `Esc` | 打开 / 关闭操作说明弹窗（`#help`，`aria-expanded` 同步在 `#btn-help` 上）；`H` 或 `Esc` 都能关，焦点在「开始游玩」按钮上时 `Enter` 也可关 |

**操作说明是模态的**：`#help.show` 期间 `W A S D` / 方向键 / `Shift` / `Space` / `E` / `R` / `F` / `L` / `N` / `C` / `M` 全部不生效（打开瞬间清空 `keys`、待执行跳跃），只有 `H` / `Esc` / `Tab` 与聚焦按钮的原生 `Enter`·`Space` 可用；关闭后恢复。

**地图打开期间（大地图 `body.map-open` 或 1× `#mm-list` 弹窗打开）**：`W A S D`、方向键（作为列表导航）、`Shift`、`Space`、`E`、`R` 被拦截且不写入 `keys`，角色不移动、不跳、不互动；打开瞬间清空 `keys` 与待执行跳跃，关掉后恢复（按住中的键需要重新按下）。`keydown` 里 `e.target` 为 `INPUT/TEXTAREA` 时忽略，`e.repeat` 不重复触发。

**手机 / 平板（横屏，`body.touch`）**

- 左下虚拟摇杆：移动（模拟量：推一点慢走，推到一半（`mag ≥ 0.5`）即满速步行 3 m/s，推到底自动奔跑 6.6 m/s）；松手即停。骑摩托艇 / 自行车 / 摩托车时摇杆 `ny` 向上推 = 油门（模拟量）、向下拉 = 刹车 / 倒车、`nx` 左右 = 转向；左推左转、右推右转。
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
- 右上按钮：时段 / 巡航 / 声音 / 说明 / 清屏 / 全屏，第二行是 `✦ 灯光秀`（`#btn-show`，V）与 `♪ 巡游`（`#btn-parade`，P）；两行都按 `.btns` 同一套样式与高度（触屏 44px）。触屏下隐藏 `kbd` 键位与 fps。「全屏」按钮（`#btn-fullscreen`）进入 / 退出全屏，见下节「手机浏览器全屏」；「清屏」按钮见「清屏按钮（截图模式）」一节。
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

- **自动弹出**：`main.js` 的 boot 在 `#loading` 淡出并移除（`done` 后 900ms）时调用 `openHelp()`；`#help` 加 `.show`、`#btn-help` 置 `aria-expanded="true"`、清空 `keys`/`jumpQueued`、焦点自动落到「开始游玩」（触屏可滚动查看后点它）。`openHelp / closeHelp / toggleHelp` 是唯一出入口（`H`、`? 说明` 按钮、`开始游玩`、`Esc`、打开时的 `Enter`/`Space`）；关闭时若焦点还在弹窗内会 `blur()`。
- **模态**：`keydown` 第一段专门处理 `isHelpOpen()`，其余游戏键（移动/跳/E/R/F/L/N/C/M）在弹窗打开时不触发，`↑↓←→` / `Space` 不会滚动背后页面。
- **内容**（`index.html`）：顶部 `.help-lead` 说明「全部免费 + 之后按 H 或点右上 ? 说明再打开、Esc 关闭」；`.help-touch`（`body.touch` 显示）覆盖左下摇杆（推满奔跑）/ 右侧拖动（乘坐环视）/ 跑 / 跳 / 互动 / 长椅·躺椅（点「互动」坐下 / 躺下，再点「互动」、按跳或推摇杆起身）/ 提示条可点 / 设施介绍名称胶囊（首次接近在屏幕上方显示设施名、不可点击、自动收起；轻点场景设施打开介绍卡）/ 小地图（右侧紧贴的 + / − 胶囊与双指捏合两档切换、轻点地图标记或大地图侧边栏列表导航、导航条）/ 右上按钮 / 清屏（点「▣ 清屏」隐藏全部界面，清屏时仍可拖动转视角；点右下角「显示界面」按钮或外接键盘 U 恢复，点画面本身不恢复）/ 全屏（点「⛶ 全屏」进入、全屏后变「⤢ 退出」，Esc/返回也能退出；点「开始游玩」关闭说明时自动请求一次全屏，桌面端同样如此，iPhone 用分享→添加到主屏幕）/ 横屏提示 / 外接键盘 F·L·↑↓·Enter·Esc；`.help-keys`（桌面显示）覆盖 WASD·方向键 / Shift（含铁板鱿鱼加速）/ Space / 鼠标左键·拖动（按住左键拖动转视角 + 乘坐环视，无指针锁定）/ 滚轮 / E（所有游乐设施免费可玩：摩天轮、过山车、跳楼机、大摆锤、旋转木马、碰碰车、摆渡船；气球、小吃、饮料站咖啡 / 果汁免费（饮品摆到旁边沙滩休憩区小桌）；长椅 / 躺椅：按 E 坐下 / 躺下休息，再按 E、Space 或移动键起身）/ 设施介绍名称胶囊（不可点）与点击场景设施查看 / 小地图按钮栏与悬停高亮 / F / L / ↑↓ Home End / Enter / Esc / N / C / M / R / H。两段都提到「H 或右上 ? 说明可再次打开」。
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
   - 快捷键：`F` 开/关大地图（`__park.mapOpen`、`body.map-open`、`.minimap-wrap.zoomed`），打开时焦点落在 `.map-dest`（选中项或第一行）、`aria-pressed` 同步（已移除 Pointer Lock，无需再验证释放指针锁）。`L` 开关 `#mm-list` 并同步 `aria-expanded`，打开后焦点在第一行 `.mm-item`；放大态 `L` 把焦点移到侧栏第一行。`↑↓/Home/End` 移动焦点（每张列表只有一个 `tabIndex=0`），`Enter` 选中并开始导航（`__park.nav.state.targetId`），同项再 `Enter` 取消；`Esc` 依次：关弹窗（焦点回 `#mm-list-btn`）→ 退出侧栏列表焦点 → 关大地图（焦点回 `#map-open-btn`）。`#map-close` 点击同样收起并还焦点。
   - 阻塞：地图打开时按住 `W`/`Shift+D`/`Space` 并点按 `E`、`R`，`__park.state.pos`、`distanceWalked`、`onGround`、`mode` 不变，`N` 仍能切时段；关闭后 `W` 与 `ArrowUp` 都能重新移动、`Space` 能跳。1× 弹窗打开时同样阻塞。
   - 悬停：`page.mouse.move` 到 `__park.map.facilityScreen(id)`，断言 `__park.mapHover === id`、`#map-tip` 文本 = 设施名且在视口内、`getComputedStyle(#minimap).cursor === 'pointer'`、canvas `toDataURL()` 前后不同（画了高亮圈）；移开后三者清零，点击标记仍走 `hitTestMapTarget` 开始导航。触屏轻点标记不产生 hover / tip。
   - 布局：1× 按钮栏（目的地 / 地图 / + / −）同一行贴在地图下方；放大态 rect 断言 `.minimap-wrap`、`#minimap`、`.map-side`、`#map-close`（在 `.map-side-head` 内）、`#map-zoom-in/out`（在画布内左下）、`#nav-hud`（在地图顶部、不压侧栏和缩放键）、`.keys`、`.topright` 都在视口内且互不重叠；`documentElement.scrollWidth === clientWidth`；`body.map-open` 时 `.brand/.chiprow/.topright/.keys` 的 opacity ≤ 0.3。
   - 触屏回归（`hasTouch: true`，844×390 / 667×375 / 1024×768 / 568×320）：`body.touch`、无横向溢出、`#map-open-btn` 隐藏、`#mm-list-btn` 0×0 + `visibility:hidden` + `pointer-events:none` 且 `elementFromPoint` 不命中、触屏按 L / 点隐藏按钮不会打开 `#mm-list`（`body.mm-list-open` 不出现）；`+ / −` 是贴在小地图面板右侧边缘的一枚竖排胶囊（按钮 rect 距 `.minimap-wrap` 外框 0.3`--s`，尺寸 ≥44px）；导航激活时 `#nav-hud`（在胶囊右侧，与小地图垂直居中）不与胶囊 / chips / 右上按钮 / 返回入口 / 摇杆 / 动作键 / toast 重叠；触控目标 ≥44px；CDP 触摸推摇杆角色移动、轻点地图标记开始导航、点 `+` 放大后 `body.map-open` + 侧边栏可点行导航 + `#map-close` ≥44px、点 `−` 回 1×、摇杆/动作键仍可见、双指捏合放大 / 捏合回 1×；`#mm-list` 即使被强行加 `.open` 在触屏 1× 仍不可见。桌面 1440×900 仍显示 `目的地 L / 地图 F / + −` 按钮栏，L/F 快捷键、按钮点击、弹窗列表（30 行）与行点击导航正常。
   - 其它回归：`N` 时段、`C` 巡航、`M` 静音、`H` 说明、场景滚轮改 `camDist`、小地图滚轮两档切换（放大后地图移到居中，要先移到新位置再滚）、鼠标左键拖动改 `camYaw`（无 Pointer Lock，直接拖即可）、`R` 回入口、`E` 登上摩天轮。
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
  - `#prompt-text`：41 个 `.pr-i` 模板（balloon / snack / coffee / juice / ferris / coaster / drop / carousel / ferry / pendulum / bumper / jetski / jetski2 / jetski3 + 触屏 / 桌面乘坐 + 巡航 + `bench` 坐下休息 / `lounge` 躺下休息 / `rest-up` 起身 + 宠物犬 `dog / dog-pickup / dog-throw` + 租车点 `bike1..bike3 / moto1 / moto2 / nbike1..nbike3 / nmoto1` 与骑行中 `bike-desk / moto-desk / bike-touch / moto-touch`）；乘坐态设施名是独立的 `.pr-name` 值节点，只在设施变化时写入。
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
- **常驻 update**：`rides.list` 现含 `[ferris, coaster, drop, carousel, pendulum, bumper, ferry, ...jetskiFleet, lighthouseBeam]`（除灯塔光束外的 7 个设施），不乘坐时也会转：摩天轮 66s 一圈、旋转木马 0.42 rad/s、大摆锤环境摆动、摆渡船泊位起伏、碰碰车 4 辆环境巡游；灯塔灯室 + 光束由 `lighthouseBeam.update(dt, t, night)` 驱动（0.32 rad/s，夜晚才可见，见「夜晚灯塔灯光 + 星空」一节）。**`main.js` 主循环的 `rides.list` 循环会跳过 `game.activeRide`** —— 乘坐中的 ride 已由 `game.activeRide.update(dt, elapsed, inp)` 步进一次，不跳过会同一帧双步进（摩天轮 / 摆渡船 = 速度翻倍，过山车 / 跳楼机推进两次）。改这里时两边要一起看。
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
- **集成**：`main.js` 在 `createPlayer` 之后 `createDog(scene, col, player)`，`frame()` 里在 `player.update(...)` 之后、`env.update` 之前调用 `dog.update(dt, elapsed, game.mode)`；入口广场出生点 `(0, 123.2)` 旁 `(-0.8, 125.1)` 初始待命；`index.html` 的操作说明顶部加了一句「园区里还有一条一直跟着你跑的小宠物犬…」（互动玩法说明见下）。

### 宠物犬互动（摸头 + 捡飞盘 / 扔飞盘）

- **提示条（走现有「提示条 + E / 互动键」机制）**：`dog.promptKey()` 返回静态模板键，`findNearestInteractable()` 把宠物犬当作动态互动目标 `DOG_IT = { id: 'dog' }` —— **仅在附近没有设施 / 长椅 / 摩托艇可互动时才让给小狗**（站在摊位 / 长椅 / 摩托艇旁不会抢提示）。提示文案是 `#prompt-text` 静态池里的三条 `pr-i`，只切 `.on`、不逐帧写 `textContent`（翻译兼容）：
  - `dog` →「摸摸狗狗（免费）」：狗距玩家 ≤ `interactR = 2.8m`、飞盘不在地上伸手可及处、也不是手里拿着；
  - `dog-pickup` →「捡起飞盘（免费）」：飞盘在地上（`frisbee.state === 'rest'`）且距玩家 ≤ `pickupR = 2.0m`（**优先于摸头**）；
  - `dog-throw` →「扔飞盘（免费）」：飞盘在玩家手里（`state === 'hand'`）且狗在 `interactR` 内（**优先于摸头**）。
  触屏底部提示条本身可点（`body.touch #prompt.show { pointer-events: auto }`），右下「互动」键同效；提示与按钮的 `game.eCooldown` 仍是 350ms。
- **摸头（`dog`）**：`E` → `player.faceToward(dog.x, dog.z, 1.05, 0.2)` —— 玩家在 **0.2s** 内平滑转身（`lerpAngle` + smoothstep）面向宠物犬，并在 1.05s 的摸头动作期间保持面朝狗，摸完朝向就停在面向狗的方向（不会强行转回）；随后 `player.playGesture('pet', 1.05)` 蹲下弯腰伸右手摸头（`bodyY ≈ −0.17`、`bodyRx ≈ 0.29`、`armRx ≈ −0.52`，带轻拍摆动）。狗 `happyT = 1.8s`：坐下（`sit → 0.99`）、眯眼（`eyeL/R.scale.y → 0.34`）、尾巴快摇（`+7Hz / +0.22 rad`）、小跳 + 身体左右晃、耳朵后贴、原地转向玩家；冷却 `petCooldown = 1.0s`，可重复。**摸头不再解锁任何飞盘动作**（旧版「1.8s 窗口内按 E 直接扔」已删除），提示一直是「摸摸狗狗」。音效 `audio.dogHappy()` + `audio.dogBark()`（sfx 总线）。
- **捡起飞盘（`dog-pickup`，第一步）**：`E` → `dog.pickup()`：`frisbee.state: 'rest' → 'hand'`（飞盘吸在玩家右手 `player.hands()[1]` 上随人移动），玩家做 `player.playGesture('pickup', 0.85)` 弯腰伸手捡起（`bodyRx ≈ 0.66`、`armRx ≈ −0.93`），**不改玩家朝向**（所以接下来扔的方向仍是玩家原本面朝的方向）；狗 `awaitT ≥ 1.2s` 坐下看着摇尾等扔。`toast('dog-pickup')`。
- **扔飞盘（`dog-throw`，第二步）**：手里有飞盘时 `E` → `dog.throwFrisbee()`：**落点方向 = 玩家当前 `player.heading` 面朝方向**（`findLanding()` 用 `sin/cos(heading)` 取前方，键盘用 WASD / 触屏推摇杆让角色转身后再按互动即可控制方向），距离 **5–8m**（基准 6.6 ± 0.9，夹在 5.0–8.0）；玩家做 `player.playGesture('throw', 0.6)` 引臂 → 前甩 → 回落，0.24s 后飞盘从右手沿抛物线飞出（飞行时间 `0.72 + 距离×0.045 s`，弧高 `1.15 + 距离×0.11 m`，边飞边转）。手里有飞盘但不满足落点 → 返回 `null`：不扔、`toast('dog-no-room')`「前面没地方扔飞盘，换个方向试试」，**飞盘保留在手上**。
  - **落点校验 `landOk(x,z)`**：在 `WORLD` 边界内、`!isDeepWater`、`walkH ≥ −0.05`（不落进浅海 / 海床，园区地面 y=0 合法）、高度与玩家脚下差 ≤ 1.8m（不落屋顶 / 悬崖）、用狗半径做 `col.resolve` 推出 < 0.06m（不落进建筑 / 设施 / 碰撞体）。找点顺序：面朝方向 → ±0.22/0.45/0.7/0.95/1.25/1.6/2.1 rad → 正后方，每个角度试基准 / 更远 / 更近三档；**前面是海或建筑就自动往两侧再往后找**。
  - **飞盘造型**：程序化低多边形 10 边形亮黄盘（`0xffd23f`）+ 橙红边圈 / 中心毂（`0xe2604c`），`castShadow`；落地停住（y = 地面 + 0.045），被叼时吸在狗嘴前（`head` 局部 `(0, −0.085, 0.29)` 的世界坐标）随狗移动，在手里时跟右手。
  - **狗的状态机 `D.act`**：`'none'` → 飞盘落地自动进 `'fetch'`（以 8.6 m/s 奔向飞盘，期间**跟随逻辑暂停**、不瞬移跟随；距飞盘 < 0.62m 叼起 `F.state = 'mouth'`、`act = 'return'`、`fetchCount++`）→ `'return'` 叼着跑回玩家身后侧方槽位（距槽位 < 1.05m 或距玩家 < 1.4m）→ 在狗右侧 0.42m 的合法地面**放下飞盘**（`F.state = 'rest'`，`act = 'none'`，`awaitT = 4.0s`：坐下转头看玩家、摇尾加速等摸；4s 后或走远 >5.5m 恢复跟随），再捡起来进入下一轮。追飞盘卡住 2.6s 会就近找一圈合法点跳过去（`rescueToFrisbee()`）兜底；回程卡住 2.2s 走原有 `snap()`。
  - **自动取消**：`game.mode !== 'walk'`（乘坐任何设施 / 自动巡航 / 开摩托艇）或玩家距狗 > `snapDist`（远距离传送）：`cancelPlay()` 立刻结束 play —— 飞行中的飞盘落到已验证的落点地面；嘴里的放到狗脚下；**手里拿着的放到玩家脚边一圈合法点**（`dropFrisbeeNearPlayer()`），`act/happyT/awaitT/throwT` 清零，狗转 `wait`；`game.mode !== 'walk'` 时 `promptKey()` 返回 `''`、`findNearestInteractable()` 也不收录小狗，所以乘坐 / 巡航 / 开艇时**不会误触发**。
- **音频（`audio.js`，全部只接 `sfx` 总线，基准 master 0.55 → sfx 1.0，不直连 destination）**：`dogBark()` 两声柔和「汪汪」（triangle 430→255 / 390→235 Hz 过低通 + 一点带通噪声，峰值 0.14 / 0.11）、`dogHappy()` 三连上挑啾音 660/825/990 Hz + 尾巴扫风带通噪声、`frisbeeThrow()` 带通扫频破风 + 轻正弦、`frisbeeCatch()` 软「啵」（520→250 Hz）。事件接线：`dog.onEvent` → `throw`（破风 + 汪）、`catch`（叼住音 + 开心啾）、`back`（汪 + `toast('dog-back')`）。
- **玩家动作（`character.js`）**：新增一次性手势 `P.playGesture(kind, dur)`，在 `animate()` 里叠加在常规姿态之后，自行淡入淡出：`'pet'` 蹲下弯腰伸手摸头、`'pickup'` 弯腰伸手够地捡飞盘、`'throw'` 引臂 → 前甩 → 回落（含躯干扭转）；以及 `P.faceToward(x, z, hold, turn)` 平滑转向指定点（在 `P.update` 里覆盖移动朝向 `P.faceTurn = 0.2s`，之后保持到 `hold` 结束）。`P.pose()` 多了 `gesture` / `gestureP` / `faceT`。
- **调试**：`__park.dog` 在原有字段之外新增：`mode`（`follow | wait | fetch | return | sit`，由 `act/happyT/awaitT/prevMode` 派生）、`play`（`{ mode, happyT, awaitT, petCool, throwT, petCount, fetchCount, holding, canPickup, pickupCount, throwCount, prompt, squint, landingOk }`）、`frisbee`（场景里的 frisbee Group）、`frisbeeInfo`（`{ state: rest|hand|flying|mouth, x, y, z, landing, flight }`）、`landOk(x,z,refY)` 以及可直接调用的 `pet()` / `pickup()` / `holding()` / `canPickup()` / `throwFrisbee()` / `promptKey()`。`__park.interact()` 在提示为小狗时走同一套 `dogInteract()`。
- **实测（V 组返工；Playwright 1440×900 桌面 + 844×390 触屏，无头 Chrome `channel:'chrome'`，pageerror / console error 0；截图 `.agents/shots/dog2-*-{desktop,touch}.png`）**：
  - 出生站定（飞盘距玩家 2.06m，略超 `pickupR 2.0`）：`prompt = "摸摸狗狗（免费）"`、`nearest = 'dog'`；桌面 `#prompt` 264.5×62.4 @ (587.7, 701.6)，与顶栏 / 按钮 / 小地图 / 键位 / toast 求交 **0 命中**；触屏 148×37.1 @ (348, 278.3) 同样 0 命中（摸 / 捡 / 扔完再测仍 0）。
  - **摸头转面向狗**：出生时玩家朝 180°、狗在 −22.8°（差 **157.1°**）；按 E 后 `faceT 0.975 → 0.815`，朝向误差 **70ms 时 107.5° → 140ms 23.4° → 210ms 0.02°（<5°）**，之后在 1.05s 摸头动作期间保持 **0.02°**；`gesture='pet'`、`sit 1`、`squint 0.34`；摸完 `prompt` 仍是「摸摸狗狗（免费）」，冷却后按 E 再次摸头（`petCount 2`、`gesture='pet'`），不再出现任何直接扔飞盘的提示。
  - **捡起**：走到飞盘 1.2m 内 → 提示「捡起飞盘（免费）」；E 后 `frisbee.state = 'hand'`、`gesture='pickup'`、`bodyRx 0.66`、`armRx −0.93`、`holding true`，提示变「扔飞盘（免费）」，玩家朝向不变。
  - **扔飞盘方向 = 玩家朝向**：广场 (0,104) 面朝东（heading 90°）→ 落点 `(6.23, 104)`、距 6.23m、与朝向夹角 **0°**（`dotFacing 1`）；转 90° 面朝北（heading 180°）→ 落点 `(0, 96.68)`、距 7.32m、夹角 **0°**；两次均 `gesture='throw'`，飞盘状态序列 `hand → flying → rest(fetch) → mouth(return) → rest(sit)`，弧顶 2.93 / 3.04m，全程 `inDeepWater false`、`blocked 0`；叼回后狗距玩家 1.33 / 1.30m、飞盘放在脚边（提示回「捡起飞盘（免费）」），`fetchCount` 1→2。
  - **朝海**：(0,−117) 面朝北（正对海面）→ 落点 `(1.11, −121.98)`、距 5.10m、偏 12.6° 落在干沙上（`landingOk true`、`walkH −0.02`），完整叼回；`landOk` 对 (140,40) 海面 / 越界 / 摩天轮基座 (−62,6) 均 `false`，广场 (0,104) `true`。
  - **持有中被传走 / 巡航**：手里拿着飞盘远距传送 → 飞盘落在玩家脚边 `rest`（`(0, −117.55)`）、狗 `wait`、`canPickup true`；手持时 `setCruise(true)` → 飞盘放到脚边、狗 `wait`、提示切「退出自动巡航（按 C）」且再按 E 只退出巡航；飞行中 `setCruise(true)` → 飞盘立刻停在已验证落点 `(2.646, −122.478)`。
  - **乘坐**：摩天轮互动点提示仍是「乘坐摩天轮（免费）」（设施优先于狗）；上摩天轮后 `dog.mode wait`、提示为乘坐文案、`petCount/pickupCount/throwCount` 不变；下车 `follow`。
  - **触屏**：点提示条「摸摸狗狗」→ `gesture='pet'`、`sit`、朝向误差 **0.02°**；走到飞盘旁提示变「捡起飞盘」，点 → `hand` + `gesture='pickup'` + 提示「扔飞盘」；再点 → 飞出去、落点 `(−3.15, 130.88)` 距 7.46m、狗叼回 `dist 1.33`、`blocked 0`、不落水、`fetchCount 1`。
  - **回归**：`snap`（teleport 78,−20）后 1.5s 内 `snapCount+1`、`dist 2.062`、`blocked 0`、`inDeepWater false`；长椅互动点 `nearest bench1`、提示「坐下休息」；手势解锁后 `audio.stateName = running`，`dogBark/dogHappy/frisbeeThrow/frisbeeCatch` 无异常。
- **V 组返工说明**：摸头后 1.8s 窗口内再按 E 直接扔、`dog-fetch` 模板与 `frisbeeInfo` 旧字段已随 V 组返工替换为「捡起 → 扔」两步；截图 `dog-*.png` 保留在 `.agents/shots/`。

- **旧实测**（Playwright，1440×900 桌面 + 844×390 触屏，`--enable-gpu` 无头 Chrome 144fps，pageerror 0）：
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

- **可互动点**（`park.js` 的 `addRestPoint(kind, x, z, ry, y0, o)`）：共 **68 个**（17 长椅 + 51 躺椅），`ctx.interactables` 从 9 个增加到 **77** 个。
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
- **乘坐与坐姿**：`tryInteract` → `boardRide`；`audio.rideStart('jetski')`（走 `sfx` 总线）；`toast('jetski')`「摩托艇出发！…」。乘客挂 `seat (0, 1.08, -0.35, ry 0)`；`character.js` 的 `animate()` 在 `P.sitting` 时**不**写 `root.rotation`（`if (!P.sitting) root.rotation.set(LIE_PITCH*lb, P.heading, 0)`，见下方 N 组：L→main 合并丢过这行，N 组已恢复）；`P.setRidePose('jetski')`（`boardRide` 按 `ride.id` 调，`setSitting(false)` 清零）混出驾驶姿态：`armLx/armRx −1.0`、`armLz/armRz ∓0.12`、`foreLx/foreRx −0.42`、身体前倾 +0.14；`__park.player.hands()` / `rides.jetski.gripPositions()` 可验证；实测 `rootLocalRotY 0`、前向点积 1、`driveBlend 1`、手–握把 0.108m。摩天轮等其它乘坐 `driveBlend 0 / ridePose null`，不受影响。
- **驾驶**：`main.js` 乘坐分支把 `inp` 作为第 3 参传入 `activeRide.update(dt, t, inp)`。`thrust = inp.mf ?? (f − b)`（W/S、↑↓、摇杆上下）、`steer = inp.ms ?? (r − l)`（D/→ 与摇杆右 = +，A/← 与摇杆左 = −）。纵向 6.4 / 4.2 m/s²（9 / 7 制动），`MAX_F 14`、`MAX_R −4.2`，松手水阻 0.42·v + 0.55 m/s²。**转向**：前向 `(sin h, cos h)`，右侧向量 `(−cos h, sin h)`，`h` 增大是左转，所以右转执行 `h −= yawRate·dt`；`yawRate = steer·(0.25 + 0.95·min(|vf|/6,1))·1.15`，倒车取反；侧倾 `roll = +steer·spK·0.42`；速度存世界向量，转船头后分解出侧滑 `vl`（`exp(−5dt)` 衰减、封顶 `0.38|vf|+0.4`）。
- **海域（`ARENA`，三面海）**：外框 `x[−140, 214] × z[−188, 192]`，再按 `coastI(x,z) > −3.2` 把艇从任何一段岸线（东/北/南 + 半岛两角）的浅滩推回海里（沿对应海岸法向）。外框撞到 = `onEdge('border')` →「已到海域边界，往回开吧」；浅滩夹取 = `onEdge('shore')` →「前面水太浅了，往回开吧」（静态池 `jetski-edge` / `jetski-shallow`，节流 1.5s，`edges`/`oob` 计数，**不动 `bumps` / `lastBump`**）。另外距边界 / 浅滩夹取线 < 14m 且正在靠近时屏幕顶部提前预警（见下方 N 组：`#jet-warn`、`st.edgeMargin / edgeSide / warn / warnKind`、小地图虚线海区框）。
- **可见障碍才碰撞并点名**：`onBump(tag)` → `toast('jetski-hit', 1700, {name})`「撞到「…」了，慢一点」，`BUMP_NAME = { pier 栈桥, dock 浮桥, ferry 摆渡船, buoy 浮标, sailboat 帆船, skiff 小渔船, motorboat 快艇, island 小岛岸边 }`。栈桥 AABB `x 102..160.5, z 16.8..23.2`、摆渡浮桥 `x 139.5..148.5, z 24.4..26.9`（外扩 0.9m）、`sea.obstacleList()`（浮标/帆船/小渔船/巡航快艇，实时位置与视觉一致）、摆渡船 `ferry.boatPos()` r3.6、四座小岛岸线（归一化半径 1.04）。推出 + 1.25 小反弹、0.35m 子步积分、碰撞速度 ×0.55、节流 700ms。
- **浮沉 / 尾迹 / 相机**：`y = waveY+0.06`，pitch = 浪坡 + 油门抬头，roll = 转向侧倾；尾迹 = 240 片 InstancedMesh 固定池（1 draw call，V 形双泡沫臂 + 船尾搅水 + 加速水花 + 转向外侧弧形水花，自定义 ShaderMaterial 逐片 alpha 渐隐，见下方 N 组）；追尾相机 `pos = 艇后 6.3+1.3·spK`、`y = max(艇 y+2.55+0.35·spK, waveY(cam)+1.25)`，栈桥上方抬到 ≥2.85、小岛沙穹上方抬到 `islandH+1.4`；`smooth 7`，FOV 58→64。
- **下艇 / 停靠 / 再上艇**：`canExit()` 恒真。`exit()` 的 `findStandSpot` 在主大陆东滩（原扫描）、北岸沙埂（`z = northShore(x)+1.4…6.6`）、南岸沙埂（`z = southShore(x)−1.4…6.6`）与四座小岛（`d ≤ 0.86, islandH ≥ 0.22`）里取离艇最近、干沙且无碰撞的点；玩家落在那里并面朝艇，艇停到该岸线外浅水（东 `shoreX+3.8`、北 `northShore−3.8` 船头朝 −z、南 `southShore+3.8` 船头朝 +z、岛 `d=1.07`），**互动锚点跟着挪到落点**（r4.4），原地再按 E 回艇；`board()` 从停靠点出发。`R` 与 `__park.teleport` 先 `exitRide()` 再 `returnHome()`（艇回泊位、锚点回 `(106,44)`）。
- **小地图箭头朝向**：`drawMinimap` 的玩家三角不再用 `player.heading`（乘坐时不再更新），改为读 `player.root.matrixWorld` 的 +z 轴投影到 XZ（`playerFacing()`，`updateWorldMatrix` 后取值）——摩托艇转向时箭头跟随艇头；视野扇形改用 `camera.getWorldDirection()` 的水平投影。`__park.state.heading` 也改为这一真实朝向（弧度，`atan2(fx, fz)`）；`__park.mapArrowAngle()` 返回 `{ headingDeg, camDeg }`（画布角度 = `atan2(fz, fx)` 度；与航向关系 `headingDeg = 90° − h_deg`，因为地图北朝上、箭头画向 +X）。实测骑珊瑚号 W+D：艇航向 1.571→0.842（−41.8°），箭头 `headingDeg` 0→41.78（+41.8°，正好对应右转）；再 W+A 回 −37.03；步行 (0,80) 朝 −z：`headingDeg −90°` / `camDeg −90°`，与原行为一致；摩天轮乘坐时同样有真实朝向。
- **音频（全部摩托艇统一）**：`audio.js` 用 `isJetski(id) = id.startsWith('jetski')` 判断（`jetski / jetski2 / jetski3` 都走同一套）：`rideStart` 启动音（triangle 50→104Hz + lowpass 760Hz 水声）、引擎循环 triangle + 0.3 增益 sawtooth → lowpass 210→650Hz（Q 0.7）→ `jetskiGain`（`sfx` 总线），按 `pos.jetskiSpeed` 调增益 0.020→0.090、音高 58→128Hz（`setTargetAtTime` 0.12s 平滑）；`rideStop` 把引擎 gain 压到 0；`main.js` 的 `jetskiSpeed` 取当前 `activeRide.kind === 'jetski'` 的速度；撞到可见物体 / 边界浅滩时 `audio.jetskiBump(true/false)`（低频闷响 + lowpass 460/340Hz 水拍，均在 `sfx` 总线）。`audio.engine` 暴露 `{ rideId, gain, freq, cutoff, ctx }` 便于验证。实测三艘艇（停泊/加速 -> 下艇）：`jetski` 上艇后全油门 `gain 0.083 / freq 121 / cutoff 605`（约 13.2 m/s）；`jetski2` `gain 0.039 / freq 76.6 / cutoff 327`；`jetski3` `gain 0.039 / freq 76.8 / cutoff 328`；下艇后 `rideId null / gain → 0`。改前/改后的频谱与增益对比见下方「摩托艇体验修复（N 组）」。
- **调试**：`__park.jetski`（state：x/y/z/heading/vf/vl/steer/thrust/roll/pitch/bumps/lastBump/lastBumpName/edges/edge/oob/visitedIsland/anchor/home/arena）、`__park.rides.jetski.debugSet(x,z,h)`、`onBump`、`onEdge`、`gripPositions()`、`returnHome()`。
- **实测**（Playwright，1440×900 桌面 + 844×390 触屏，pageerror 0）：
  - 坐姿：`facingZ=[0,0,1]`、`rootRotY=0`、`driveBlend=1`、手–握把 0.108m；前/侧/后/俯视截图 `L3-jetski-front34.png`、`L3-jetski-side.png`、`L3-jetski-top.png`、`L3-jetski-back.png`。
  - 转向：h0=π/2 时 W+D `dh −1.075`（z +1.84）、W+A `dh +0.864`（z −1.13）；触屏右推 `steer 0.8 → dh −0.586`、左推 `steer −0.8 → dh +0.597`。
  - 四岛远航（从近海直开）：听潮岛 → `lastBump='island'`、toast「撞到「小岛岸边」了，慢一点」、区域「听潮岛」、E 下艇落点 `(−29.5, y 1.31, −160)`、`onGround=true`、`nearest='jetski'`、岛上走 0.6s 到 `(−27.98, y 0.82)`、原地 E 回艇（艇 `(−26.78,−158.97)`）；珊瑚岛落点 `(0.66,1.25,169.7)` 区域「珊瑚岛」；椰风岛 `(178.52,1.39,87.14)`；海鸥岛 `(185.41,1.1,−76.56)`，四座岛均可下艇/行走/回艇。
  - 岸线与边界：从 (0,−135) 朝北岸开停在 `z=−124.67`（北岸 −121.47 + 3.2），`edges=1, edge='shore'`、toast「前面水太浅了，往回开吧」、`bumps` 不变；南岸停在 `z=143.61`（南岸 ≈140.4 + 3.2）同理；北边界 `z=−188` 时 `edge='border'`、toast「已到海域边界，往回开吧」；东 x=208 同理。撞浮标/帆船/栈桥 →「撞到「浮标」/「帆船」/「栈桥」了，慢一点」。
  - 北岸下艇：落点 `(1.6, 0.09, −120.43)` 区域「北岸沙滩」；南岸下艇：`(0.2, 0.09, 139.04)` 区域「南岸沙滩」；`R` 回入口后艇回 `(110.71,44)`、锚点回 `(106,44)`。
  - 回归：摆渡船/摩天轮/巡航/地图 F/夜间/小狗/导航全正常；`npm run check:games`（19 文件 / 20 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿。

## 夜晚灯塔灯光 + 星空（重做）

- **根因（灯塔灯光看着廉价）**：旧版 `rides.js` 第 8 节只有 2 片 `MeshBasicMaterial` 锥体（`CylinderGeometry(0.35, 4.2, 70)`，`opacity = 0.14×night`，无柔边/衰减/DoubleSide 体积感）——夜里是两条硬边灰色扇面，白天也常驻 2 个 draw call；灯室用的是不透明 `glassLamp` 材质，整间像一只发白圆柱，里面只有一颗共享 `bulbWarm` 的灯芯（`emissiveIntensity` 固定档），看不见透镜/玻璃层次；旋转 0.55 rad/s 偏快；灯光与海面无任何呼应。
- **根因（星空规律）**：旧版星星写在天空球片元着色器里：`vec2 sp = floor(d.xz/(d.y+0.35)*190.0); step(0.9965, hash(sp))` —— 按格点采样，每个格子要么整格一颗方形星要么没有，呈现明显的网格/斜行排列，尺寸亮度均一，而且画在云之前（云盖不住星）。
- **改法（灯塔）**：
  - `textures.js` 新增 `lanternGlass`（清玻璃：`transparent:true, opacity:0.2, depthWrite:false, envMapIntensity:1.8, roughness:0.05, emissive:0xffd9a0`）；`park.js` 灯塔灯室柱体改用 `lanternGlass`（其余路灯仍 `glassLamp`），旧 `bulbWarm` 灯芯球移除、交给 `rides.js` 建可动画灯芯；`main.js` `NIGHT_EMISSIVE` 增 `['lanternGlass', 0.04, 0.42]`；`world.js` 静态合并里 `lanternGlass` 不接收阴影（其它 `glassLamp` 不动）。
  - `rides.js` 第 8 节重写 `rides.lighthouseBeam`（组 `lighthouse-rig` @ `fx.lighthouse` = `(92, y+24.4, −92)`）：
    - 灯室：`lighthouse-core` 球 r1.15 暖白 `MeshStandardMaterial`（`emissiveIntensity 0.25→5.25` 随 night）、`lighthouse-hot` 球 r0.6 `MeshBasicMaterial`（color `0.5+3.1n, 0.46+2.75n, 0.4+1.85n`，夜里烧成白芯）、`lighthouse-lens` 开口圆柱 r1.62 h2.5（玻璃罩，`opacity 0.34→0.54`、`emissive 0.1→1.2`，renderOrder 6）。
    - 光晕：2 个 additive `Sprite`（128² canvas 径向渐变贴图 `haloTex`，scale 7.5 / 19，`opacity = 0.9 / 0.42 × night × (0.93+0.07·sin(0.9t))`，renderOrder 9/8）。
    - 光束：朝相反方向 2 组（pivot `rotation.y = 0 / π`），每组外锥（0.45→8.5，长 140，`uOpacity 0.13`）+ 内锥（0.3→2.6，`uOpacity 0.18`），共 4 mesh 共享 2 个 `ShaderMaterial`（`AdditiveBlending` + `DoubleSide` + `depthWrite:false`）；顶点传递 `vT = position.z / uLen`、`vAng = atan(y,x)`；片元 `facing = |dot(normalView, V)|`，`edge = pow(smoothstep(0, 0.85, facing), uSharp)`（轮廓柔化、无硬边），`axial = pow(1−vT, 1.7)·(1−smoothstep(0.86,1,vT))·smoothstep(0,0.02,vT)`（沿长度渐隐、两端收口），叠加慢流动 `streak = 0.86+0.14·sin(26·vT − 0.8·uTime + 3·vAng + 1.5·sin(5·vAng + 0.3·uTime))`；`uColor = (1.0, 0.82, 0.54)`，下倾 0.07 rad；`bg.rotation.y = t × 0.32`（≈19.6s 一圈）。
    - 海面光斑 `lighthouse-seapath`：平面 26×125，`seaTex` 径向渐变，挂在 `bg` 下（位置 `(0, 0.7 − lh.y, 62)` → 世界 y 0.7，随光束方位旋转）；`ShaderMaterial` 复用 `environment.js` 海面的三面海岸公式算 `coastI`，`seaMask = smoothstep(0, 8, −i)` 只保留海面（不会飘到沙滩/草地上），`uOpacity = night × (0.46 + 0.05·sin(0.8t))`。
  - 夜晚上电：共享 `uBeamNight` uniform 驱动束与海面；`night > 0.015` 才把 4 束 + 2 光晕 + 海面设 `visible=true`（白天/正午 0 draw call），切时段沿 `main.js` 的 `game.night` 插值平滑淡入淡出，不残留。
  - `main.js` `NIGHT_LIGHTS` 灯塔点光颜色 `0xbfe6ff`（冷蓝）→ `0xffe0ad`（暖白），强度 90 / 距离 55 不变。
  - 几何/材质/贴图全部只建一次；每帧只改 uniform 与旋转；`__park.rides.lighthouseBeam.snapshot` 暴露 `{night, visible, beamOpacity, beamNight, rotationY, omega, haloOpacity, seaOpacity, coreEmissive}`。
- **改法（星空）**（`environment.js`：删掉天空球片元里的 star 块，换成 1 个 additive `THREE.Points`，`name:'stars'`）：
  - 固定种子 PRNG `mulberry32(0x5ea2b7e)`，共 **3070** 点：主星场 1150（半球等面积均匀采样 `y = rand()`、`r = √(1−y²)`，真随机无极点聚团；星等幂律 `m = rand^2.7` → `aBright = 0.42 + 1.5m`；3.5% 亮星再 ×(1.45–2.05) 且 `aSize += 2.2–5.4`；6 档色温调色板 蓝白16% / 冷白20% / 白26% / 暖黄22% / 橙12% / 橙红4%，±6% 抖动）、银河带 1500（倾斜大圆，法线 `(0.42,0.55,0.72)`，高斯 σ=0.075 rad 散布 + 沿带 `sin` 团块度，偏冷色，σ 外侧亮度随 `fall` 衰减）、银河雾气 420（大尺寸 34–70px、`aBright 0.018–0.038`，大量重叠成连续柔光带）。
  - 半径 640（天空球 780 内）、`depthWrite:false / depthTest:true / fog:false / renderOrder −8`、`frustumCulled=false`，位置随 `focus` 跟天空球移动；`visible = night > 0.015`（白天不绘制、不占 draw call）。
  - 顶点着色器：闪烁 `0.76 + 0.24·sin(uTime·aSpeed + aPhase)`（CPU 零开销）；地平线消光 `smoothstep(−0.005, 0.14, dir.y)`；月亮附近 `1 − smoothstep(0.992, 0.9985, dot(dir, uMoonDir))`（约 7.5°→3° 淡出，不盖月亮/月晕）；**云遮挡**用与天空球同款噪声（3 个八度 ×1.11 归一，`cov = smoothstep(0.50,0.78, fbm3(cp·1.3)·0.72 + fbm3(cp·3.1+4)·0.36)`，`cloudDim = 1 − cov·smoothstep(0,0.16,dir.y)·0.9`）；`vis = smoothstep(0.02,0.75,uNight)·moonFade·hFade·cloudDim`；`gl_PointSize = min(max(aSize·uPixelRatio, 1.5), 110)`。
  - 片元：`aType=0` 星 = 平顶星核 `smoothstep(0.62, 0.16, r)` + `exp(−3.4 r²)·0.16` 光晕（平顶核保证 2–3px 小星也能显亮）；`aType=1` 雾 = `exp(−3.4 r²)²·0.5` 柔斑。
  - `__park.env.stars` / `__park.env.starInfo`（`{main:1150, milky:1500, glow:420, total:3070, moonMask:[0.992,0.9985]}`）暴露。
- **实测**（Playwright headless Chrome，桌面 1440×900 + 触屏 844×390 `hasTouch`，`setPixelRatio(1)`、清屏 HUD，pageerror 0）：
  - 星空分布（固定种子）：`count 3070 = main 1150 + milky 1500 + glow 420`，半径 640，仰角 0.3°..87.9°；主星场最近邻角距 mean 0.036 rad、min 0.0013 / max 0.1164，**CV 0.553**（泊松随机理论 0.523；格点阵 CV≈0）；6 方位 × 5 等面积高度带计数 `[32,37,37,43,33,43,40,43,47,31,33,35,29,33,47,36,31,45,46,36,26,44,40,45,36,31,41,38,49,43]`，**χ² = 28.7（dof 29，均匀期望 ≈29）**；亮星（aBright>1.6）114 颗；暖色（r−b>0.12）601 / 冷色（b−r>0.08）412；平均色 (0.927, 0.866, 0.817)；落在月亮遮罩内 8 颗（由顶点淡出，不影响月亮盘面）。
  - 灯塔状态：白天 `visible=false / beamNight 0 / 4 个光束网格均 visible=false / haloOpacity 0 / seaOpacity 0 / coreEmissive 0.25 / starsVisible false`；夜晚 `visible=true / beamOpacity 0.13（inner 0.18）/ beamNight 1 / haloOpacity 0.89 / seaOpacity 0.47 / coreEmissive 5.25 / starsVisible true`；正午 `night 0.008 → visible=false / haloOpacity 0.007 / seaOpacity 0.004`。旋转 2s 实测 Δ0.644 rad → **0.322 rad/s**（声明 0.32）。
  - 海面光斑：随光束转动，光束朝北时世界坐标 `[108.6, 0.7, −151.7]`（海上）；A/B（冻结 `uTime`/`env.update`，切 `seapath.material.visible`）差异 15,404 px、平均和差 125、峰值 `[~160,180,185] vs [8,38,62]`，差异只出现在海面区（bbox y 411..668，海岸线以内 0）。
  - 性能（同视角同 PR=1；改前/改后同一脚本 `night-probe`）：灯塔视角夜晚 drawCalls **136 → 145（+9：4 束 + 2 光晕 + 1 海面 + 1 星点 + 灯室 3 − 旧 2 束）**、fps **141.9 → 144**；星空视角 **99 → 100/101**、fps 142 → 144；触屏灯塔视角 **135 → 144**、fps 142 → 144；白天灯塔视角 137 draw call（星与光束隐藏）。无每帧分配。
  - 回归：`npm run check:games`（20 文件 / 21 段脚本）、`npm run test:run`（78 passed）、`npm run build`、`npm run test:e2e`（8 passed）全绿。
  - 截图（`.agents/shots/`，旧图保留）：改前 `task_night_lighthouse_before_desktop.png` / `_b.png` / `_touch.png`、`task_night_stars_before_desktop.png` / `_touch.png`、`task_night_lamp_before_desktop.png`；改后 `task_night_lighthouse_after_desktop.png` / `_b.png` / `_touch.png`、`task_night_lamp_after_desktop_a.png` / `_b.png`、`task_night_seapath_after_desktop.png`、`task_night_stars_after_desktop.png` / `task_night_stars_band_after_desktop.png` / `task_night_stars_band2_after_desktop.png` / `_touch.png`、白天 `task_night_lighthouse_day_desktop.png` / `_day_touch.png`；数值 `task_night_verify.json`、`task_night_probe_before.json`、`task_night_probe_after.json`。

## 摩托艇体验修复（N 组：坐姿 / 音频 / 尾迹 / 地图箭头 / 边界预警）

- **坐姿 + 地图箭头（同一个根因）**：L 组在 `character.js` 的 `animate()` 末尾写了 `if (!P.sitting) root.rotation.set(0, P.heading, 0)`，但 `dbc92a1` 合并 L 时与 E 组的摆臂重写冲突，这行守卫丢了，变成每帧无条件 `root.rotation.set(LIE_PITCH * lb, P.heading, 0)`。人在 `seat` 上（`boardRide` 已把 `root.rotation` 置 0），每帧又被写回**步行时的旧 `P.heading`**：上艇后角色整体绕竖轴转走（典型 180° 背对船头），手臂虽在 `driveBlend=1` 下前伸却够不到握把；小地图箭头读 `player.root.matrixWorld` 的 +z，也就卡在旧步行朝向上，艇怎么转都不动。
  - 修法：恢复守卫 `if (!P.sitting) root.rotation.set(LIE_PITCH * lb, P.heading, 0);`（`resting` 时 `sitting=false`，坐躺椅/长椅照旧；摩天轮等其它 `sitting` 设施同样受益）。`root.rotation` 在乘座期间归 seat / 艇所有 → 本地 +z 即艇头朝向。
  - 实测（珊瑚号泊位，Playwright 1440×900，pageerror 0）：改前 `rootRot [0, 3.1416, 0]`、`rootWorldFwd [-1,0]`、手–握把 **1.597m**、`mapArrowAngle().headingDeg -180`（艇 heading π/2 朝 +x）；改后 `rootRot [0,0,0]`、`rootWorldFwd [1,0]`、`driveBlend 0.999`、`armLx/armRx −1.0`、`armLz/armRz ∓0.12`、`foreLx/foreRx −0.42`、`bodyRx 0.20`、`rootPitch 0`、手–握把 **0.109m**（左右各 0.109）、`headingDeg 0`。
  - 转向跟随：W+D 连续采样 8 点，艇航向 77.9°→−8.3° 时 `headingDeg` 同步 12.1°→98.3°，**箭头与艇头最大误差 0.03°**（`headingDeg = 90° − h`）；步行 (0,80) 朝 −z 仍 `headingDeg −90 / camDeg −89.99`；摩天轮 `rootRot [0,0,0] / worldFwd [1,0] / driveBlend 0`；长椅 `restBlend 1 / rootPitch 0`；躺椅 `lieBlend 0.99 / rootPitch −1.56` 均无回归。
  - 截图：`.agents/shots/N2-jetski-seat-{front,front34,side,top,back}.png`（修复后）；`.agents/shots/probe-seat.png`（修复前，角色面朝船尾）。
- **音频（全部三艘，全部走 `sfx` 总线）**：改前刺耳来源三处：① 启动音 `sawtooth 62→148Hz + square 124→296Hz`（方波奇次谐波直冲 2–3kHz）+ `highpass 1400Hz` 白噪嘶声；② 引擎循环单 `sawtooth 64→192Hz` 过 `lowpass 320→1240Hz Q=1`（谐振峰 + 高次谐波落在人耳敏感带）；③ 撞击 `bandpass 950Hz Q=0.8` 噪声。改后：启动音 `triangle 50→104Hz` + `lowpass 760Hz` 水声（无 square / highpass）；引擎循环 `triangle` 主音 + 0.3 增益 `sawtooth` 微失谐（±5/7 cents）→ `lowpass 210→650Hz Q=0.7`，基频 `58→128Hz`、增益 `0.020→0.090`、变调用 `setTargetAtTime(…, 0.12s)` 平滑；撞击 = `sine 132→46Hz` 低频闷响 + `lowpass 460/340Hz` 水拍，峰值增益 0.30→0.26。`audio.engine` 额外暴露 `cutoff`。
  - `sfx` 总线实测（AnalyserNode 2048，20ms 采样；改前 → 改后）：

    | 场景 | 频谱质心 | >1kHz 能量占比 | >4kHz | rmsPeak (dBFS) | 参数 |
    |---|---|---|---|---|---|
    | 启动音 burst | 634 → **66 Hz** | 5.72% → **0.06%** | 3.80% → **0%** | −25.0 → −25.7 | saw+square+hp1400 → triangle+lp760 |
    | 引擎全油门循环 | 226 → **94 Hz** | 1.17% → **0%** | 0% → 0% | −24.1 → −24.7 | gain 0.124→0.083、freq 181→121、cutoff 1162→605、Q 1→0.7 |
    | 撞击 jetskiBump(true) | 123 → **82 Hz** | 0.25% → **0%** | 0% → 0% | −19.0 → −19.5 | bandpass 950 → lowpass 460 |

  - 三艘都出声：`jetski2` 加速 `engine { rideId:'jetski2', gain 0.039, freq 76.6, cutoff 327 }`、`jetski3` 同（`isJetski()` 按 `jetski*` 前缀判定，未变）。
- **尾迹 / 浪花（`jetski.js`）**：改前是 40 片随机的白色圆片、`MeshBasicMaterial` + `setColorAt(scalar)` 做淡出——instanceColor 是乘到漫反射上的，标量降为 0 只是**变黑**而不是变透明，远看是一串发灰的圆点。改后：
  - 单一 `InstancedMesh` 池 **240 片**（`CircleGeometry(0.5, 12)`，1 draw call）+ 自定义 `ShaderMaterial`（逐片 `aAlpha` InstancedBufferAttribute，片元按 UV 半径 `smoothstep` 软边 + alpha 渐隐，`depthWrite:false`）。
  - 四类粒子，全部随速度缩放：① **V 形泡沫臂**——每 0.42m 左右各发一片（0.52→1.75/2.25m，1.55–2.1s），横向外推 0.5–1.15 m/s 形成两条散开渐隐的泡沫带；② **船尾搅水**——每 0.3m 一片（0.6→1.45–1.7m，0.78–1.08s）填在 V 中间；③ **加速水花**——油门 >0.1 且速度 >2.2 时 `2+16·spK` 片/秒，从船尾向上向后抛出（vy 1.5–2.9、重力 5.6，落回水面即消失）；④ **转向外侧弧线**——`|steer|>0.12` 且速度 >2 时 `6+26·spK` 片/秒，沿船身外侧 0.52m + 前后 1.1m 扇形抛出、侧向 0.9–2.25 m/s，船继续前进 → 弧线甩开。泡沫横向速度按 `exp(−1.1dt)` 衰减，停船/靠岸不产生新粒子，旧粒子按寿命自然淡完。
  - 实测：全速直行 `wakeActive 177/240`、转向中 199–209/240、松手滑行 +0.5s 169 / +1.5s 147 / +3s 61、停船后 0；1440×900 下 fps 142–144、drawCalls 约 95–121（海面视角，尾迹只多 1 个 draw call）。
  - 对比截图（1440×900，`?` 同机位）：改前 `N2-before-wake-straight.png` / `N2-before-wake-straight-top.png` / `N2-before-wake-turn.png` / `N2-before-wake-turn-top.png`；改后 `N2-after-wake-*.png`；追逐视角 `N2-jetski-wake-straight.png`、`N2-jetski-wake-fullspeed.png`、`N2-jetski-wake-turn.png`。
- **海域边界提前预警 + 地图海区框（`jetski.js` + `main.js` + `index.html` + `style.css`）**：
  - `jetski.js` 新增 `edgeInfo()`：算到外框四边与岸线夹取线（`i > −shoreGap` 时触发，余量 = `−shoreGap − i`）的最近余量、所在边（east/west/north/south/shore）与「安全水域法向」；`step()` 里写 `st.edgeMargin / edgeSide / warn / warnKind`，`WARN_DIST = 14`，`warn = margin < 14 && (朝边界分量 closing > 0.25 m/s || margin ≤ 0.08)`——所以泊位静止/平行远离边界不报警，掉头驶离即自动消失。通过 `ride.warn / warnKind / edgeMargin / edgeSide` 与 `state` 暴露（`__park.jetski.edgeMargin` 等）。
  - HUD：`#jet-warn` 顶部居中珊瑚红胶囊（`⚠ 前方是海域边界，掉头吧 · N m` / 岸线为 `靠近岸边浅滩，掉头吧 · N m`），静态文案池 `.jw-i[data-w=border|shore]` 只切 `.on`，距离值单独 `<b id="jet-warn-dist">` 只在整数米变化时改写（翻译兼容）。`updateJetWarn()` 挂在 10Hz HUD tick 里；`body.jet-warn-on` 时 `#fac-tip` 下移 4.8--s 避让。到边界仍保留原 toast「已到海域边界，往回开吧」（`edges` 计数不变）。
  - 地图：`drawMinimap` 在 `mapBg` 之后用 `rides.jetski.arena` 画虚线海区框（`rgba(255,222,160,0.62)`，宽 4.2k），预警期间高亮成珊瑚红加粗 `rgba(255,150,110,0.96)` 6.5k；小地图与 F 键放大的大地图同一套绘制。
  - 实测（1440×900 桌面）：向东边界开 `debugSet(205,60,π/2)` + W，`edgeMargin` 一进 14m 就 `warn true / kind border / hud on / dist 9 → 0`，到 `x=214` 时 `edge:'border', edges:1, toast「已到海域边界，往回开吧」`；掉头西开 1.6s 后 `margin 26.4 / warn false / hud off / body.jet-warn-on false`。向岸开 `debugSet(125,60,−π/2)`：`margin 13.92` 时 `warn kind shore`，HUD 文案切到 `靠近岸边浅滩，掉头吧`（`label` 只一个 `.on`）；下艇后预警立即收起。地图边界像素：平时 `[16,38,63]` → 预警时 `[255,233,176]`。
  - 触屏 844×390（`hasTouch`，真实摇杆触摸拖动油门）：预警胶囊 rect `x 310.7–533.3, y 61.0–97.2`，与 topright(底 54.2)、chiprow、minimap(右 138.7)、prompt、toast、joy、actions、backlib **全部无重叠**（`overlapWith: []`），`scrollWidth === clientWidth === 844`。截图：`N2-jetski-boundary-warn.png`、`N2-jetski-boundary-hit.png`、`N2-jetski-boundary-bigmap.png`、`N2-jetski-boundary-warn-touch.png`、`N2-jetski-shore-warn.png`。
  - 帮助面板两条「摩托艇」说明各补一句提前预警 / 地图虚线边界。
  - 回归：`npm run check:games`（20 文件 / 21 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿，pageerror 0。

## 夜晚灯光秀 + 巡游（`js/show.js` + `js/parade.js`）

### 1. 夜间灯光秀

- **自动触发**：把时段切到「夜晚」（`N` / 右上「☼ 时段」/ `__park.setTime(1)` / `setNight(1)`）后，`show.js` 在夜晚累计 **2.0 s**（`SHOW.autoDelay`）自动开演；每次进入夜晚只自动开一次（`autoArmed`）。切回黄昏 / 正午（`timeIdx !== 1`）立刻把 `want` 置 false，强度 `level` 以 `dt × 2.0` 指数淡出，低于 **0.012 直接吸到 0**（`!want && level < 0.012 → level = 0`），材质 / 灯 / 着色器 uniform 全部回到基线值。
- **手动入口**：右上第二行按钮 `#btn-show`（静态文案池 `.show-i[data-s="off|on"]`：`✦ 灯光秀` ↔ `✧ 灯光秀中`，只切 `.on` 与 `aria-pressed`，翻译不丢）或快捷键 **`V`**（此前未占用）：
  - 白天按 `V` / 点按钮：先 `setTime(1)` 切到夜晚，再立刻 `show.start(true)`（`t = 0` 从头开始）；
  - 演出中再按 / 再点：`show.stop(true)` → `manualHold = true`，**停留在夜晚也不会自动重开**（toast `show-stop`「灯光秀已停止 · 按 V 或点「灯光秀」可重新开始」）；再按一次重新开演（重看）；
  - 切到白天 / 正午再切回夜晚：`manualHold / delayAcc / autoArmed` 在非夜晚分支重置，回夜晚 2 s 后自动重新开演。
- **节拍与循环**：`SHOW.period = 72 s`、`bpm = 120`（`beat = 0.5 s`）；`beat` 脉冲 = `(1 - phase)^2.2`（每 4 拍重音 ×1，其余 ×0.78）；最后 10 s 为「终章」：舞台后两束灯附加四拍频闪（`sin(t·2π·4) > 0.72`）。色相 `hue = t × 0.045` 缓慢漂移，`tint = HSL(hue)`、`tint2 = HSL(hue + 0.34)`。
- **联动对象**（全部用 `level`（0..1）与 `beat`（0..1）驱动，`level = 0` 时精确还原）：
  1. **喷泉**（`fountain.update(dt, elapsed, night, show.visual)`）：水材质新增 uniform `uShow`（0..1）与 `uTint`（`uShow=0` 完全不染色），主水柱不透明度 +0.14·level·beat；`glow`（辉光 Points）颜色向 `tint` 混合、`opacity = night·(0.55 + level·(0.28+0.32·beat))`；两盏点光颜色分别向 `tint / tint2` 混合，强度 `34·night·(1 + level·(0.55+0.75·beat))` / `16·night·(1 + level·(0.45+0.65·beat))`。`level=0` 时颜色还原为 `#a9e8ff`（glow）、`#7fd4ff` / `#ffd0a0`（灯），强度回 `34·night / 16·night`。
  2. **摩天轮轮缘灯**：1 个 additive `Points`（`show-ferris-rim`，72 个点：外缘 R+0.1 两圈各 24、内环 0.52R 两圈各 12）作为 `rides.ferris.wheel` 的子节点跟随轮盘旋转（`rides.js` 新暴露 `ride.wheel` 与 `ride.rim`）；每帧按角度 + 时间算 HSL 彩虹追逐色，`opacity = level·(0.25 + 0.75·beat)`。
  3. **海滨舞台**（`(73, -62)`，`ry 0.15`）：4 束 additive 圆锥追光（2 束慢速扫、2 束快速交叉扫 + 终章频闪）、2 盏 `SpotLight`（只在 `intensity > 0.5` 时 `visible`，强度 `level·(110+120·beat)`、距离 30）、1 个 14 点灯带 `Points`（后桁 5 + 前檐 9，颜色追逐，`opacity = level·(0.4+0.6·beat)`）。
  4. **主街串灯 / 全园灯泡**：在 `fx.bulbs` 全部灯泡位置上叠 1 个 additive `Points`（`show-street-bulbs`，每点按 `x·0.028 + z·0.036 − t·0.42` 的色相做沿街追逐，`opacity = level·(0.45+0.45·beat)`）；原有 `bulb-glow` 与 9 盏 `nightLights` 也按 `1 + 0.3·level·beat` / `1 + 0.12·level·beat` 轻微呼吸（`level = 0` 时系数恒 1）。
  5. **灯塔光束**（`rides.lighthouseBeam`）：`show.js` 每帧写入 `showLevel / beat / showColor`；`rides.js` 改为按 `dt` 累积旋转（`0.55 + 0.6·showLevel` rad/s），`beamMat.opacity = (0.14 + showLevel·(0.16 + 0.26·beat))·night`，颜色 `base(#fff0c0) → showColor`；`showLevel = 0` 时与旧实现一致（0.55 rad/s、0.14·night、#fff0c0）。
- **音乐**（`audio.js`，全部走 `music` 总线，不直连 destination）：`main.js` 把 `showLevel / showT / showActive` 放进 `audio.update` 的 `pos`；`music` 总线增益取 `max(原有木马/摩天轮音量, 0.62·showLevel)`。`showT` 每 0.25 s 一步（120 BPM 八分音符）：三角波旋律（`SHOW_MEL` 32 步）+ 低音（`SHOW_BASS`）+ 每 4 s 换一次的双音铺底（`SHOW_CHORD`）+ 每拍软底鼓（sine 118→46 Hz）+ 反拍高通 hi-hat（噪声 gain 0.022·level）；每步增益都乘 `showLevel`，随淡出平滑消失。开演瞬间 `audio.showStart()` 在 `sfx` 总线播一串四音上行提示（C-E-G-C）。
- **不打断玩法**：灯光秀不碰玩家 / 相机 / 交互状态机，乘坐、开摩托艇、导航、地图、清屏全部照常；清屏（`body.hud-hidden`）下 `V / P` 与其它键一样被拦截（只剩 `U` 恢复）。帮助弹窗打开时同样被模态吞掉；地图打开时 `V / P` 仍可用（和 `N` 同级）。
- **toast（静态池，翻译兼容）**：`#toast .toast-i[data-k="show-start"]`「夜间灯光秀开始了！喷泉、摩天轮轮缘灯、舞台光束与主街串灯随音乐律动」（3.4 s）、`show-stop`「灯光秀已停止 · 按 V 或点「灯光秀」可重新开始」（2.2 s）。`body.show-on` 与 `#btn-show.on` 同步。
- **性能**：灯光秀新增 draw call = 1（轮缘 Points）+ 1（串灯 Points）+ 4（舞台光束）+ 1（舞台灯带）= **7**，外加演出期间最多 2 盏 `SpotLight`（`visible=false` 时不计入前向灯循环）；每帧只写 uniform / 颜色数组（72 + ~灯泡数 + 14 个颜色），几何与材质只建一次。无头 Chrome 1440×900 实测 fps **142**（开 / 关一致）。

### 2. 巡游（Parade）

- **队伍**：11 个成员 —— 领队（高礼帽 + 旋转指挥棒）、2 名旗手（珊瑚 / 青绿旗）、气球小贩（3 只飘动气球）、鼓手（胸前鼓 + 交替鼓槌）、小丑（尖帽 + 头顶 3 颗杂耍球）、4 名舞者（挥臂 + 蹦跳）、末尾 1 辆花车（珊瑚车身 + 奶油饰条 + 青绿侧板 + 4 轮 + 条纹顶棚 + 金色前后拱 + 音箱 + 5 颗气球 + 2 名乘员 + 旋转金色星徽 + 12 点 additive 灯）。全部程序化低多边形，配色沿用游乐园色板。
- **路线**（闭合 `CatmullRomCurve3`，`closed = true`，`centripetal`；`parade.routePoints` 可读）：入口广场掉头（`(0,107)`）→ 主街西侧车道 `x=-1.8`（z 98 → -4）→ 弯向东侧绕开 `(-3.2,-24)` 路灯 → 绕中央花园喷泉环（圆心 `(2,-45)`，半径在 **10.6–12.6 m** 之间摆动：依次避开 60°/120° 的 `r 10.4` 路灯、145° `r 12.4` 的树、8° `r 13.1` 的导览牌、173° `r 12.6` 的牌、`r 14.2` 的 10 个垃圾桶与喷泉 `r 8.55` 碰撞圆）→ 主街东侧车道 `x=+1.8` 返回 → 广场掉头。**路线长度 357.1 m**。
- **节奏**：`PARADE.lapSeconds = 80` → 速度 `speed = 357.1 / 80 = 4.46 m/s`（按路程推进，帧率无关）；跑完一圈休息 `gapSeconds = 10 s` 后自动再出发（约每 90 s 一趟）；页面加载后 `firstDelay = 8 s` 自动第一趟。**手动**：右上第二行 `#btn-parade`（`.parade-i[data-p="off|on"]`：`♪ 巡游` ↔ `♫ 巡游中`，`.on` + `aria-pressed`）或快捷键 **`P`**：未行进时立刻出发，行进中按 = 停止（若用 `__park.paradeStart()` 则在行进中重开、`s = 0`）。开始 toast `parade-start`「巡游开始啦！队伍正从入口广场沿主街走向喷泉环」（3.4 s）+ `audio.paradeFanfare()`（`sfx` 总线四音 + 长音号角）。
- **动画**：10 个行走角色复刻 `npc.js` 的 1.9 m 比例骨架（腿 / 臂 / 躯干 / 头 / 帽 7 个 `InstancedMesh`，共 10 实例）；步态相位按路程推进（每 1.85 m 一个完整两步周期，腿摆 ±0.5 rad、弹跳 0.05 m），各角色用局部姿态覆盖：领队高抬腿 + 右臂持棒、旗手右臂上举、气球小贩举手、鼓手双臂交替（`sin(elapsed·9.5)`）、小丑蹦跳 + 摇头、舞者双臂交替挥动；
- **角色附件挂接（Y 组返工，帽子 / 指挥棒 / 杂耍球）**：
  - 骨架新增三个挂点：`hatTopN` / `hatClownN` 是 `headN`（头部节点）的子节点，本地 `y = HAT_LIFT = 0.115`（头球半径 0.125 → 帽底压进头顶 1 cm，不留缝不漂浮）；`batonN` 是 `armR`（右臂节点）的子节点，位于手部 `(0.05, -0.56, 0.10)`。每帧 `root.updateMatrixWorld(true)` 后直接 `node.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)` 把帽 / 棒摆到世界位置 → 自动继承行走弹跳、躯干前倾、头部左右摆动与整体缩放（旧版是**手写世界坐标** `gy + 2.08·scale`，比头顶高 0.4–0.5 m 且不跟 bob / 头部旋转）。
  - **领队指挥棒**：`batonN.rotation.set(0.3 + 0.22·sin(elapsed·3.1), 0, elapsed·6.5)` —— 绕垂直于抬起手臂的 Z 轴匀速自转 6.5 rad/s（约 1.04 圈/秒），叠加 X 轴慢摆 0.22 rad（轻微 8 字晃动）；枢轴就是手（`batonPivotToHand = 0`），随 `armRx = -1.15 + 0.45·sin(2·ph)` 的摆臂一起动，半长 0.42×scale（≈0.45 m），不飞出、不穿手。
  - **小丑杂耍**：3 球标准 cascade —— 每 `JUG_SLOT = 0.3 s` 抛一次（3.33 次/秒），球 `j` 在抛掷槽 `n ≡ j (mod 3)` 出手；偶数槽右→左、奇数槽左→右；飞行 `JUG_FLIGHT = 0.6 s`（`x/z` 在手之间线性插值 + 轻前拱 0.18·scale，`y` 叠加抛物线 `4s(1-s)·0.5·scale`），之后 `0.3 s` 被另一只手接住（静止 + 小下沉 0.06·scale）；起抛点 / 落点直接取 `armL/armR` 的世界手位（随蹦跳与抖臂移动），所以接→抛连续、不瞬移。小丑双臂改为前伸外张（`armLx/Rx = -1.55 ± 0.12·sin(10.5t)`、`armLz = -0.32`、`armRz = +0.32`，手心间距 ≈0.886 m）。
- **动画其余**：地面高度始终取 `walkH(x,z)`；花车随路线切线转向（`floatGroup.rotation.y = atan2(tan.x, tan.z)`）并带轻微上下浮动 / 侧倾，星徽自转且 `emissiveIntensity` 随 `level` 与灯光秀 `showLevel` 提亮，花车灯点 `opacity = level·(0.55 + 0.25·sin² + 0.35·showLevel)`。
- **与玩家**：巡游成员**不写入碰撞、也不进入 `crowd.npcs`**，玩家可从队伍中间直接穿过、不会卡住；反之巡游也不会被玩家挡住。
- **音乐**（`music` 总线）：`pos.paradeLevel / paradeT / paradeRunning` 驱动，`music` 增益 `max(…, 0.58·paradeLevel)`；`paradeT` 每 **0.2 s** 一步（150 BPM）：每拍软底鼓（sine 112→48 Hz）、反拍带通噪声军鼓（1900 Hz）、每两步三角波号角旋律（`PARADE_MEL` 16 步）+ 轻微 sawtooth 边音、每 1.6 s 低音；所有增益乘 `paradeLevel`，停止时随淡出消失。开走瞬间的 `paradeFanfare()` 在 `sfx` 总线。
- **性能**：行走角色 7 个 InstancedMesh + 道具 7 个 draw call（旗 ×2 实例、气球 ×3 实例、杂耍球 ×3 实例、鼓 / 礼帽 / 小丑帽 / 指挥棒各 1 个网格）+ 花车 1 个合并顶点色网格 + 星徽 1 + 灯点 1 = **17** 个；停止且淡出后整组 `visible = false`（0 draw call）。
- **帮助 / 发现性**：右上第二行按钮始终可见；`.keys` 键位面板补 `V 灯光秀 · P 巡游`；`#help` 的 `.help-touch` 与 `.help-keys` 各补「灯光秀」「巡游」条目；开始 toast 提示。帮助弹窗 1440×900 桌面 / 844×390 触屏实测：内容变长后 `.help-card` 仍无横向溢出（`scrollWidth == clientWidth`）、「开始游玩」按钮仍在视口内（内容在 `.help-scroll` 内滚动）。
- **调试接口**（`window.__park`）：
  - `__park.paradeRig()` → 当前帧的附件世界坐标（Y 组验证用）：`leader { headCenter, headTop, headUp, hatBase, hatUp, hatTop, hatOffset, hatGap, hand, batonAxis, batonEndA, batonEndB, batonSpin, batonPivotToHand }`、`clown { headCenter, headTop, headUp, hatBase, hatUp, hatOffset, hatGap, handL, handR, balls[{x,y,z,phase,dir,airborne}] }`；巡游隐藏时返回 `null`。
  - `__park.show` → `{ active, level, t, beat, period, manualHold, bodyClass, sample }`；`sample` = `{ level, t, beat, tint, rimOpacity, rimColor0, bulbOpacity, beamOpacity[4], stripOpacity, spotIntensity[2], spotVisible[2], lighthouseOpacity, lighthouseColor, lighthouseSpeed }`；`__park.showStart() / showStop() / showToggle()`。
  - `__park.parade` → `{ running, s, t, level, wait, nextIn, laps, routeLength, speed, lapSeconds, gapSeconds, count, members[{role,x,z,heading}], float } `（隐藏 / 停止时 `count = 0`）；`__park.paradeStart() / paradeStop() / paradeToggle()`；`__park.paradeRoute`（航点）、`__park.paradePath(n)`（曲线上 n 个采样点，用于碰撞净空检查）。
  - `__park.audio.showSeq` → `{ step, paradeStep }`（两个音乐调度器当前步号）；`__park.fountain.sample()` 新增 `glowColor / lightColors / showLevel / showTint`（原字段不变）。
- **实测**（Playwright `channel:'chrome'` headless，1440×900 桌面 + 844×390 触屏 `hasTouch`，脚本 `.agents/task-show/verify.mjs`；**全部断言通过、`pageerror` 0、console error 0**）：
  - **灯光秀**：`N` 切夜晚 → `timeIdx 1`；约 2.0 s 后自动开演，轮询到 `level = 0.803` 时：`rimOpacity 0.261`、`bulbOpacity 0.397`、`beamOpacity [0.114,0.114,0.064,0.064]`、`spotVisible [true,true]`、`lighthouseOpacity 0.286`、`fountain.showLevel 0.803`、喷泉 glow / 灯已染色（`glowColor ≠ #a9e8ff`）、`lightIntensity[0] > 34`、toast 含「灯光秀开始了」、`body.show-on` + `#btn-show.on` + `aria-pressed=true`。
  - **随时间变化**（间隔 0.7 s 两次采样，桌面）：`show.t` 前进、喷泉 `glowOpacity 0.601 → 0.766`、`lightIntensity[0] 37.86 → 48.69`、轮缘灯色 `(0.984,0.443,0.361) → (0.906,0.978,0.153)`、舞台光束 `[0.113,0.113,0.064,0.064] → [0.264,0.264,0.201,0.201]`；满强度时 `SpotLight` 强度实测 **188.5**、`lighthouseSpeed 1.12 rad/s`（基线 0.55）。
  - **切回黄昏恢复**：`setTime(0)` → `show.active=false`、`level=0`（<0.012 吸附，约 1.5–2 s）、喷泉 `showLevel 0 / glowColor #a9e8ff / lightColors #7fd4ff,#ffd0a0 / glowOpacity 0 / lightIntensity [0,0]`、`rimOpacity 0 / bulbOpacity 0 / stripOpacity 0 / spotVisible [false,false]`、`lighthouseBeam.showLevel 0` 且 `beamMat.opacity 0`、`body.show-on` 移除。
  - **手动**：黄昏按 `V` → `timeIdx 1` + `show.active` + `level 0.957`；点 `#btn-show` → 演出停、`level 0`、继续等 1.2 s 仍保持关闭（`manualHold`）；再按 `V` → 重开（`t < 3`）。音乐：点击画面解锁 AudioContext 后 `audio.showSeq.step = 5`（120 BPM 调度器在走）。
  - **巡游**：`paradeStart()` → `running`、`count 11`、`routeLength 357.1`、`speed 4.46`、`lapSeconds 80`；1.5 s 内 `s 8.03 → 14.72`、领队位移 **6.70 m**、花车位移 **5.11 m**、toast「巡游开始啦…」、`#btn-parade.on`；`paradeStep` 步进到 23；6 s 后花车 / 领队仍持续前进；截屏后 `paradeStop()` → 淡出后 `running=false, count=0`（约 1.5 s）。
  - **自动节奏**（844×390 触屏）：加载后 1 s `wait 7.02` → 10.5 s 已自动开走（`s 10.76, laps 1`，toast 出现）；手动停止后 `nextIn 9.49` → 10.5 s 后 `running, laps 2, s 4.59`。
  - **路线净空**：`paradePath(360)` 逐点 `col.resolve`：行人半径 0.35 与花车半宽 1.15 的**最大推出量均为 0**（全部 360 个采样点无碰撞）；`paradePath(160)` 同样 0。
  - **draw call**：黄昏主街视角同时开灯光秀 + 巡游 `158 → 174`（+16，桌面）/ `196 → 215`（+19，触屏）；关闭后回落；`fps` 142 → 142（桌面）/ 142 → 142（触屏，无头 GPU）。
  - **布局**：1440×900 桌面 8 个右上按钮高度全部 **46.31px**、第二行 `#btn-show` (1145.2,86.3,134.3×46.3) / `#btn-parade` (1289,86.3,120.6×46.3)，`.topright` (602.7,30.4–1409.6,132.6) 与 `.chiprow` / `.brand` 不重叠，按钮中心 `elementFromPoint().closest()` 命中自身；844×390 触屏第二行按钮 **44.06px** 高、`#btn-show` (709.8,59.9,63.2×44.1) / `#btn-parade` (776.9,59.9,53.5×44.1)，`.topright` (500.7,10.2–830.5,103.9) 与 `.chiprow`（右缘 305.3）不重叠、无横向溢出；1024×768 / 732×412 / 667×375 触屏同样不重叠（568×320 为既有老问题）。长设施名「海风摩托艇 · 珊瑚号」胶囊在 844×390 触屏被 `--tip-drop 49.5px` 顶到 y 110.5–154.6（中心 34%），不与两行右上按钮重叠。
  - **Y 组返工复测**（Playwright 1440×900 桌面，巡游中连续 150 帧 rAF 采样 `__park.paradeRig()`）：
    - 领队礼帽相对头顶（帽底到头顶球面顶点沿头 up 轴）`hatOffset = -0.0107 m` 恒定（150 帧 min=max=-0.0107，`hatGap 0.0107`）；帽 up · 头 up 点积 **1.0009**（翻转 0°，随头部摆动）—— 旧版 2.08·scale 时浮空约 0.4–0.5 m。
    - 小丑尖帽 `hatOffset = -0.0108 m` 恒定（150 帧 min=max），up 点积 **0.9996**。
    - 指挥棒：`batonPivotToHand = 0`（枢轴=手），两端到枢轴距离 0.448–0.451 m（= 0.42×1.07 恒定），逐帧轴转角 0.89°–7.97°（均值 3.62°/帧，随帧间隔缩放，无跳变），手–头最小距离下棒身离头心 **0.259 m**（> 头半径 0.134 + 棒端球 0.06，不穿头），棒端最低 y **0.777 m**（不穿地），手部逐帧最大位移 0.117 m（正常步行+摆臂）。
    - 杂耍球：150 帧 3 球 y ∈ [2.040, 2.794]（主街地面 y≈0，离地 ≥ **1.99 m**），相邻两球始终 2 个在空中 / 1 个在手（`airborne = 2` 恒定），球相对头心最小距离 **0.519 m**、相对头轴最小水平前距 **0.332 m**（始终在脸前、不穿头），x 相对双手中点 ±0.441 m（正好在两手之间）；逐帧最大位移 0.099 m（dt 仅 1.9 ms 的连续帧，无瞬移；全程无 NaN）。
    - draw call 不变：黄昏主街视角 158 → 175（+17，桌面）/ 196 → 215（+19，触屏）；fps 141.3 → 142 / 142 → 142。
    - 截图（保留在 `.agents/shots/`）：`parade-y-desktop-1440x900-{leader,clown}-{1,2,3}.png`、`parade-y-touch-844x390-{leader,clown}-{1,2,3}.png`（各角色 3 帧特写，约 0.38 s 间隔）。
  - **截图**（保留在 `.agents/shots/`）：`show-desktop-1440x900-{fountain,ferris,stage,help}.png`、`show-touch-844x390-{fountain,ferris,stage,help}.png`、`parade-desktop-1440x900-{float,leader}.png`、`parade-touch-844x390-{float,leader}.png`。
  - **回归**：`npm run check:games`（22 文件 / 23 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿。

## 入口前庭租车点：自行车与摩托车（`js/vehicles.js`，`__park.vehicles`）

大门左侧（前庭西侧，x 为负）原先是空地，现在辟成「租车点 · 免费骑行」：**3 辆自行车（珊瑚红 / 青绿 / 芥末黄）+ 2 辆摩托车（红 / 蓝）**，可自由骑在园区陆地上。**AA 返工 4 起园区共有两个租车点**：这里保留为「租车点（南）」，另在北侧观景台步道旁新增「租车点（北）」（3 辆自行车 + 1 辆摩托车），两处都是设施、都进小地图 / 目的地列表 / 导航，并在小地图与导览图上画橙色自行车徽标 —— 详见下方「两个租车点 + 摩托车骑姿（AA 返工 4）」。

- **停放区（静态并入 `B`，零额外 draw call）**：车位带 x `-36.5…-27.4`、中心 z `117.6`（深 3.2m，`paving` 地垫贴在 y=0.04 的前庭广场上）；黄色车位分隔线 `[-36.5, -35.1, -33.7, -32.3, -31.4, -29.4, -27.4]` + 白色前缘线（z `119.1 / 119.22`）；北侧矮木栅栏（`bark` 柱 + `planks` 两道横杆，z `116.15`，碰撞 `bike-fence`）；东端双语小牌 **「租车点 · 免费骑行 / BIKE & MOTO RENTAL · FREE RIDE」** 在 `(-26.5, 117.6)`、`ry 0.32`（两根立柱各有碰撞 `bike-sign`），走 `B.sign → drawSignText`（实测主标题 51.41px、副标题 26.31px，字形框都在安全框 `[44,24]–[468,100]` 内；`signAudit` 现有 95 条）。
  - 车辆坐标 / 初始朝向（车位朝前庭 +z，略偏）：`bike1` 珊瑚红 `(-35.8, 117.6, 0.10)`、`bike2` 青绿 `(-34.4, 117.6, 0.03)`、`bike3` 芥末黄 `(-33.0, 117.6, -0.04)`、`moto1` 红 `(-30.4, 117.8, 0.07)`、`moto2` 蓝 `(-28.4, 117.8, -0.06)`。离未来导览图板 / 攻略牌 `(-10.8, 116.6)`、`(10.6, 116.6)` 都在 15m 以外；与既有静态碰撞体（路灯 `(-20,118.5)`、长椅 `(-24,123.8)`、花坛、树篱等）无重叠（把车辆碰撞体临时禁用后在场心以自身半径 `col.resolve` 推出量为 0）。
- **造型**（纯程序化低多边形，`GeoBuilder` 按材质合批到每辆车的 `Group`）：
  - 自行车：珊瑚 / 青绿 / 芥末黄车架（座管 / 上管 / 下管 / 后下叉 / 后上叉 / 前叉）、头管 + 把立 + 车把 + 握把 + 刹车把、车铃、座管 + 鞍座（顶面 ≈ 0.86）、链条、前后挡泥板、前车筐（细金属框）、左侧可折叠侧撑（停车支地、上车折起贴座管）；曲柄（两臂 + 中轴 + 牙盘，独立 `crankGroup`）与左右踏板（独立网格、保持水平）随踏频转动；两只车轮是顶点色合并几何（轮胎 + 轮圈 + 8 根辐条 + 花鼓），可随车速转动、前轮随转向偏转。
  - 摩托车：发动机缸体 + 散热片 + 镀铬侧盖、车架 / 三角台 / 后摇臂、前叉、油箱（含镀铬油箱盖与拉花条）、座椅 + 尾部整流罩 + 尾灯（`glassLamp`，夜间发光）+ 车牌、镀铬排气管 + 消音器、前大灯（镀铬灯框 + `glassLamp` 灯芯 + 小风挡）、车把 + 握把 + 后视镜 + 仪表、前后挡泥板、脚踏；轮胎更宽、5 根辐条。
  - 每辆车 draw call：自行车 8（车架漆 3 + 2 轮 + 曲柄 1 + 2 踏板 + 车架 steelDark 计入 3 中）、摩托车 7（漆 4 + 2 轮 + 风挡）；整组 5 辆实测 **+39 draw call**（同视角 374 vs 隐藏车辆后 332），fps ≈ 140–142。
- **骑乘**：每辆车在 `ctx.interactables` 里有一条 `{ id: 'bike1'…'moto2', kind: 'vehicle', r: 2.4 / 2.6 }` 的互动锚点（跟着车走），`findNearestInteractable()` 照常取最近的一辆；`#prompt-text` 静态池新增 **per-vehicle** 模板 `bike1/bike2/bike3 → 「骑上自行车」`、`moto1/moto2 → 「骑上摩托车」`，以及骑行中提示 `bike-desk / moto-desk`、`bike-touch / moto-touch`（只切 `.on`，翻译兼容）。`E` / 触屏「互动」/ 点提示条 → `boardRide(ride)`：`ride.kind === 'bike'`、`ride.ridePose = 'bike' | 'moto'`；`player.setRidePose()` 在 `character.js` 里新增两种驾驶姿态（共用一个 `driveBlend`）：
  - 自行车：双手握把（握把点局部 `(±0.26, 1.05, 0.37)`），身体前倾 0.19，双腿由 2 骨 IK 踩在随踏频转动的踏板上（`pedalT += dt × pedalRate`，`pedalRate = 1.25 × 车速 × (1+0.35·standBlend)`，左右相差 π）；**两种形态**见下方「AA 返工」，脚踩踏板的 IK 与曲柄 / 踏板同步见「AA 返工 2」；
  - 摩托车：更俯身（0.27），双膝夹油箱，握把 `(±0.29, 1.05, 0.46)`；
  - 座位 `Object3D`：自行车 `(0, 1.3825, -0.24)`、摩托车 `(0, 1.405, -0.30)`（`boardRide` 仍把根节点放在座位局部 `(0,-0.9,0)`，鞍座顶 ≈ 0.94 / 0.965，坐姿骨盆正好落在鞍座上）；**手–握把距离实测 0.084m（自行车）/ 0.063m（摩托车）**（摩托艇基线 0.108m）。
  - `E` 再按（或触屏「互动」）→ `exitRide()`：`exit()` 依次试车辆左侧（局部 +x，自行车 1.0m、摩托 1.35m）→ 右侧 → 车后 → 车前，选第一个「不是水 + 无碰撞（`col.resolve` 推出 < 0.05m）」的点，玩家落位并**面朝车辆**；车停在原地、保留当前朝向，碰撞体 `col.setItemPos` 移过去并重新启用，互动锚点同步；实测下车后玩家距车 1.00m（自行车）/ 1.35m（摩托车），提示立刻回到「骑上自行车 / 骑上摩托车」，可再上另一辆，**同一时间只有一辆 `riding`**。
- **驾驶物理**（`SPEC`，与摩托艇同一套「世界速度向量 + 车头朝向」模型，只是贴地）：

  | 参数 | 自行车 | 摩托车 |
  |---|---|---|
  | 最高前进 / 倒车 | 7.2 / −2.2 m/s | 14.5 / −3.2 m/s |
  | 加速 / 刹车 | 4.8 / 8.5 m/s² | 8.2 / 11.0 m/s² |
  | 松手阻力 | 1.35·v + 1.4 m/s² | 1.15·v + 1.4 m/s² |
  | 转向角速度 | 1.95 rad/s（`0.28 + 0.72·spK`，`spK = \|vf\|/(0.45·maxF)`） | 1.5 rad/s（同式） |
  | 碰撞半径 / 反弹系数 | 0.46 / 0.22 | 0.60 / 0.22 |
  | 侧倾 | 0.28·spK | 0.50·spK |
  | 追尾相机 | 后 4.4 + 0.9·spK、高 1.95m | 后 5.2 + 1.5·spK、高 2.15m |

  - `A/D`（或 ←/→、摇杆 `nx`）：`steer > 0` = 右转 → `h` 减小（与摩托艇 / 碰碰车一致），倒车时反向；横向滑移 `exp(−dt·8.5 / 6.5)` 衰减，封顶 `0.12 / 0.2·|vf| + 0.25`；相机 `smooth 8`，FOV 在 58 基础上按速度 +4（自行车）/ +8（摩托车）。
  - **碰撞**：0.25m 子步；`col.resolve(pos, radius, -Infinity, 0, hitOut)` —— `feetY=-Infinity / step 0` 让所有碰撞体（围栏、大门柱、游客中心、摊位、花坛、长椅、树篱、路灯、其它停着的车…）都是实心墙（不会骑上长椅），`hitOut.tag` 报出撞到谁 → 法向按 `0.22` 反弹 + 切向保留，`bumps++`、`bike-hit` toast「撞到「围栏」了，慢一点」+ `audio.bikeBump(true)`（700ms 冷却）；车辆自己的碰撞体在 `board()` 时 `disabled = true`，下车 / `returnHome()` 时恢复（`Colliders.resolve` / `groundAt` 会跳过 `disabled` 的项）。
  - **水边**：`coastI(x,z) < 0.3 && !isOnPier(x,z)` 视为水（园区陆地 `walkH = 0` 不能拿 `walkH < 0` 当水线；栈桥面允许骑上去）；候选点落水时先沿 x / z 滑行，实在不行就速度 ×0.25 停住，`water++`、`bike-water` toast「前面是海边了，掉头吧」+ `audio.bikeBump(false)`（1.5s 节流）。`WORLD` 边界同样钳位并 `bike-bound`「前面是园区边界，掉头吧」。
  - 贴地：`y` 平滑跟随 `max(0, walkH(x,z))`，俯仰由前后 0.6m 地面高差算（上下台阶 / 坡道平滑），车轮 `wheelSpin += 位移 / R`。
- **音效**（全部只接 `sfx` 总线，不直连 destination，`audio.js`）：`rideStart(id)` 按前缀分派——`bike*` 播**车铃**（两声 1568 / 2093 Hz 正弦 + 高八度泛音，间隔 0.16s）；`moto*` 播**引擎点着**（triangle 36→86 Hz 0.3s + 轻正弦）；循环引擎：摩托车 = triangle 主音（42→104 Hz 随速度）+ 0.25 增益失谐 sawtooth → lowpass 150→410 Hz（Q 0.7）→ 增益 0.014→0.064（**比摩托艇更低沉更轻**，实测全油门 `gain 0.0525 / freq 89.1 / cutoff 347.6`）；自行车 = 噪声带通「链条轻响」（700→1500 Hz，增益 ≤ 0.018 随速度）+ 轻 sprocket tick（≤ 0.012）。`rideStop()` 把两路增益压到 0；`audio.bikeBump()` 低频闷响。`audio.engine` 在原有 jetski 字段外新增 `moto: { gain, freq, cutoff }`、`bike: { gain, cutoff }`；`main.js` 的 `audio.update` pos 新增 `bikeSpeed`。
- **兼容**：
  - `setCruise(true)`：骑在自行车 / 摩托车上时先 `dismountBike()`（= `exitRide()`，车停在原地）再进巡航；其它设施乘坐保持原样（`riding` 时 `C` 无效）。
  - `teleport()` / `R`（`resetToSpawn`）/ `boardRide()` 其它设施：先下车、车原地停放。
  - 地图打开（`F` / `L` / 放大）：`MAP_BLOCKED_KEYS` 照常拦截 `keys`，车松油门滑行减速停住（实测 150ms 内 0.21m 后速度 0）；关地图后恢复。
  - 清屏（`U`）：**骑行时可继续用 `W/S/A/D`（方向键）骑**（其它键仍被拦，`E` 下车要先 `U` 恢复）；实测清屏后按 W 1s 前进 2.44m。
  - 帮助弹窗 / 其它模态 / 长椅 / 打气球 / 指南针 / 小地图 左键拖动环视（复用 `rideLook`）：均照常；`infoAllowed()` 在非 walk 模式下不弹设施胶囊；`dog.update` 在骑车时收到 `'walk'` —— 小狗像步行一样跟随（实测骑行 1.4s 后距玩家 3.83m、`mode follow`），骑太快 >15m 时走原有 `snap()`（`snapCount` 累加）。
  - 小地图箭头：骑乘时角色根节点挂在座位下，`playerFacing()` 读世界矩阵 +z → 箭头跟车头（实测箭头角度与 `90° − h` 误差 0.03°）。
  - 其它设施回归：摩天轮（`driveBlend 0 / ridePose null`）与摩托艇（`ridePose 'jetski'`、手–握把 0.108m）不受影响；`R` 只复位摩托艇，**不**把自行车 / 摩托车搬回租车点（`__park.returnVehiclesHome()` 才全部归位）。
- **帮助 / 发现性**：`#help` 的 `.help-touch` 与 `.help-keys` 各补「自行车 / 摩托车」一条（位置、上车、操作、速度、碰撞 / 水边、下车与自动下车）；推荐路线与 SEO description 提到租车点；`.keys` 的 E 行改为「互动 / 上下设施 · 自行车与摩托车」。
- **调试**（`window.__park`）：`__park.vehicles` → 5 辆车状态数组 `{ id, type, name, riding, x, y, z, heading, vf, vl, speed, steer, roll, pitch, bumps, lastBump, lastBumpName, water, bound, edge, dist, wheelSpin, home, anchor }`；`__park.vehicleFleet` → ride 对象数组（`debugSet(x,z,h)` / `returnHome()` / `gripPositions()` / `state`）；`__park.rides.bike1…moto2`；`__park.returnVehiclesHome()`。
- **实测**（Playwright `channel:'chrome'` headless，桌面 1440×900 + 触屏 844×390 `hasTouch`；脚本 `.agents/veh/verify_desktop.mjs` / `verify_touch.mjs`；**全部断言通过、pageerror / console error 0**）：
  - 停放：5 辆位置 / 朝向如上，场心与各静态碰撞体推出 0；`bike1..3 / moto1..2` 逐一靠近时 `nearest` 与 `promptKey` 一一对应、提示分别为「骑上自行车」「骑上摩托车」；租车点牌在 `signAudit` 中。
  - 自行车：`E` 上车 → `mode riding / activeRide bike1 / ridePose bike / driveBlend 0.998`、手–握把 0.084m、提示「骑自行车 · W/S 前进刹车 · A/D 转向 · 按住 Shift 站起加速 · 下车 · 环视」、toast「自行车出发！…」；按住 W 1.7s **速度 7.20 m/s**（≈26 km/h）、`wheelSpin 47.5`、`pedalT 8.15`、链条音 `bike.gain 0.0179`；松手 1.8s 滑停到 0；`W+D` 0.7s 航向 3.142 → 2.235（右转、`roll 0.102`），`W+A` 0.9s → 4.441（左转），小地图箭头误差 **0.03°**；撞南侧围栏 `(-14, 126.4)` 停在 **z 126.40**（围栏 127 − 0.14 − 0.46）、`lastBump 'fence'` 2 次反弹、未穿透；撞大门柱 `(-9.5, 108.2)` 停在 **z 105.91**（104 + 1.45 + 0.46）、`lastBump 'gate'`；从 `(98, 40)` 向东开 3.2s 停在 **x 107.18**（岸线 `shoreX(40) = 107.48`，差 0.30m）、`water 160`、`edge 'water'`、toast「前面是海边了，掉头吧」、未进水；`E` 下车 → `walk`、距车 1.00m、`riding false`、锚点移到 `(107.18, 40)`、提示回到「骑上自行车」。
  - 摩托车：`E` 上车 `ridePose moto / driveBlend 0.998`、手–握把 0.063m；W 2.3s **速度 14.49 m/s**（≈52 km/h）、`moto.gain 0.0525 / freq 89.1 / cutoff 347.6`、FOV 63.2；`W+D` 0.6s 航向 3.142 → 2.225、`roll 0.492`；`E` 下车距车 1.35m、提示回「骑上摩托车」。
  - 触屏 844×390：`body.touch`、`scrollWidth === clientWidth (844)`；靠近车提示条 162×37 @ (341,278)、轻点提示条上车（`ridePose bike`）、CDP 触摸推摇杆上推 1.2s **6.14 m/s**、右推 0.5s 航向 3.14 → 2.28（`steer 0.71`）、点「互动」下车距车 1.00m 提示恢复；摩托车上车后摇杆 1.2s **10.4 m/s**、点「互动」下车；提示条 / 摇杆 / 互动键与触屏 HUD 不重叠、无横向溢出。
  - 状态切换：骑自行车按 `C` → `mode cruise`、车停在 `(-34, 106.03)`、引擎声归 0；`teleport` → `walk`、车留在 `(-33, 105)`；地图打开按住 W 车 0.21m 内停住；清屏 `U` 后 W 1s 前进 2.44m；狗狗跟随 3.83m；摩天轮 / 摩托艇上下车照常；同一时间仅一辆车 `riding`（上 `bike2` 时只有 `bike2`）。
  - 性能：停车区视角 draw call 362（显示车辆）vs 332（隐藏车辆）= **+30**，fps 142 / 142。
  - 截图（保留在 `.agents/shots/`）：`veh-park-desktop.png`、`veh-closeup-desktop.png`、`veh-pose-bike-side.png`、`veh-pose-moto-side.png`、`veh-ride-bike-desktop.png`、`veh-ride-moto-desktop.png`、`veh-park-night-desktop.png`、`veh-park-touch.png`、`veh-ride-bike-touch.png`、`veh-ride-moto-touch.png`。

### 自行车两种形态 + 骑乘抖动修复（AA 返工）

- **骑乘时人物高频抖动的根因（已修）**：`main.js` 在 `boardRide` 后把角色根节点挂到 `seat` 上并 `setSitting(true)`，但车辆的 `playerSync()` 每帧把 `player.speed` 写成行驶速度（小狗跟随、其它地方也会读它）。`character.js` 的 `animate()` 用 `P.speed` 驱动整套走/跑步态：`runBlend / moveBlend`、`P.phase += dt·(2.2·moveBlend + sp·1.72)` → `sw = sin(phase)` 的摆臂 / 摆腿、`bob = |sw|·0.045·mb` 的身体上下颠、`bodyRx = (0.05+0.14·rb)·mb` 的前倾、`torsoY = -sw·0.1·mb·(0.5+rb)` 的躯干左右扭、`bodyRz = cw·0.02·mb`、`headX` 的点头；这些项**没有乘以 (1−sitBlend)**（只有腿的摆动乘了 `(1−ab)`），所以坐姿只是「叠加」在奔跑循环上面，速度越高越快：摩托 14.5 m/s 时 `phase` 24 rad/s（约 3.8 Hz），躯干左右摆 ±0.15 rad、身体上下 ±0.045 m。`driveBlend` 只覆盖了四肢和 `bodyRx` 的一部分，躯干 / 身体 / 头部抖动全留着（摩托艇之所以没抖，是因为它的 `playerSync` 从不写 `player.speed`，`P.speed` 恒 0）。
  - **修法**：`animate()` 开头 `const sp = P.sitting ? 0 : P.speed;` —— 坐姿时把步态输入整体归零（`runBlend/moveBlend` 指数衰减到 0、`phase` 停走、所有 bob / 躯干扭 / 点头项归零），坐 / 驾驶姿态只由 `sitBlend / driveBlend / standBlend` 控制；`P.speed` 仍保留给小狗与外部读取，行走 / 奔跑 / 跳跃 / 坐躺椅完全不变。
  - **实测（Playwright `channel:'chrome'` 1440×900，`jitter.mjs`：平直草地全速行驶中连采 90 帧，把头部 / 双手 / 双脚世界坐标换算到**车辆局部坐标**后的相邻帧位移，以及 `body.rotation.z / torso.rotation.y / body.position.y` 的帧间差与全程幅值；改前 → 改后）**：
    - 摩托车（14.5 m/s）：`torsoY` 幅值 **0.300 → 0.000 rad**（相邻帧差均值 0.0180 → 0）；`bodyY` 幅值 **0.0628 → 0.0062 m**（均值 0.00726 → 0.00007）；`bodyRz` 幅值 **0.040 → 0.000**；`footL` 幅值 0.063 → 0.006；手 / 头相邻帧位移峰值 0.0155 / 0.0115 → 0.0002 m（6.6 m/s 基线）且全速下 `head adjMax = 0`；`rootLocalY/rootRotY` 恒 0。
    - 自行车（7.2 m/s 坐姿）：`bodyY` 幅值 **0.061 → 0**、`torsoY` 幅值 **0.340 → 0.080 rad**（剩余的 0.08 是踩踏的 ±0.04 有节奏摆动，相邻帧差均值 0.0016、平滑）、手相邻帧峰值 **0.037 → 0.0028 m**、头部 0；脚幅值 0.22（踩踏本来就会动）。
- **自行车两种形态**（`inp.run`：桌面按住 `Shift`；触屏点右下「跑」开常跑或把摇杆推到底；`vehicles.js` 的 `st.stand/standBlend`、`character.js` 的 `P.standBike/standBlend`）：
  - **坐姿平稳骑（默认）**：坐在鞍座上、双手握把、双腿交替慢蹬，最高 **7.2 m/s**，`pedalRate = 1.25×车速`；
  - **站起蹬（加速）**：按住 `Shift`（或触屏「跑」）且向前踩 → 骨盆抬高 **0.20 m**（`bodyY −0.36 → −0.16`）、身体前倾 **0.25 → 0.42 rad**、手臂更向下够把（`armLx −0.76 → −0.50`），腿蹬得更开（大腿基准 −1.12 → −0.88、膝 1.18 → 0.91、摆幅 ×1.0）、踏频 **×1.35**（7.2 m/s 时 `pedalRate 9.0 → 16.9`），最高 **10.0 m/s**（加速 4.8 → 5.8 m/s²），身体与车架轻微左右摆动（`bodyRz ±0.055 rad`、`torsoY` 摆幅 ±0.09、车体 `roll` ±0.045 rad），手–握把仍 0.067–0.10 m；**松开 Shift / 取消「跑」/ 摇杆推回** → 0.3s 内姿态平滑坐回（`standBlend` dt×8），速度以 3.2 m/s² 缓降回 7.2 m/s（不是硬截断）；站起瞬间 0.3s 内达到 10 m/s（键盘 W+Shift 1.5s：10.0 m/s；触屏摇杆推到边缘 1.4s：10.0 m/s；触屏开「跑」+ 半推 2.8s：10.0 m/s）。
  - 匹配测速：站蹬 **10.0 m/s** > 人奔跑 6.6 m/s、< 摩托车 14.5 m/s ✓；坐姿 7.2 m/s 不变；摩托车没有站蹬形态（`wantStand` 限定 `!isMoto`）。
  - 音频：链条轻响按 `/10` 归一（原来 `/7`），站蹬更快时增益与 tick 频率自然上升。
  - 提示 / 文案：`bike-desk`「骑自行车 · W/S 前进刹车 · A/D 转向 · 按住 Shift 站起加速 · 下车 · 环视」、`bike-touch`「推摇杆骑车 · 点「跑」站起加速 · 点「互动」下车」、`bike-start(-touch)` toast 同步；帮助弹窗 `.help-keys` / `.help-touch` 写明两种骑法；**所有自行车 / 摩托车互动提示去掉「（免费）」**（`bike1..3`「骑上自行车」、`moto1..2`「骑上摩托车」），帮助 / 文档同步（静态牌子仍是「租车点 · 免费骑行」）。
  - 实测姿态 / 数值（`stand_test.mjs` / `stand_touch.mjs`，pageerror 0）：坐姿 `speed 7.20 / standBlend 0 / bodyY −0.36 / bodyRx 0.25 / handGrip 0.080–0.095`；站蹬 `speed 10.00 / standBlend 1 / bodyY −0.16 / bodyRx 0.42 / bodyRz ±0.05 / pedalRate 16.87 / handGrip 0.067–0.100 / 车体 roll 摇摆幅值 0.036 rad`；松开 1.3s 后 `speed 7.20 / standBlend 0 / bodyY −0.36`；站蹬 80 帧采样：`head adjMax 0.025 m/帧`（是 ±0.055 rad 的平稳左右摇摆，非高频抖动）、手 0.0091 m/帧、`bodyRz range 0.11`、`torsoY range 0.18`、`vehRoll range 0.036`；触屏：推到底 `speed 10 / stand true / joyMag 1`、开「跑」+ 半推 `speed 10 / stand true`、取消后回坐姿。
  - 新增截图：`.agents/shots/veh-bike-seated-desktop.png`、`veh-bike-standing-desktop.png`、`veh-pose-bike-standing-side.png`、`veh-bike-standing-touch.png`。

### 自行车脚踩踏板（IK）+ 可转动的曲柄 / 踏板（AA 返工 2）

- **问题**：旧版曲柄 / 踏板是烘焙进车身的静态装饰，腿只按 `sin(pedalT)` 摆动，脚并不在踏板上（实测脚底到对应踏板顶面 **坐姿最大 0.549 m / 平均 0.361 m；站蹬最大 0.529 m / 平均 0.310 m**，脚还因为 `legLz ±0.10` 外张收到 x≈±0.02，踏板在 ±0.075）。另外为了让腿够得到踏板，鞍座偏高。
- **改法**：
  - **几何**（`vehicles.js`）：新增 `BIKE_GEOM = { rootInBike:[0,0.40,-0.24], bb:[0,0.31,-0.06], crank:0.165, pedalX:0.075, pedalTop:0.014, soleY:0.06, soleZ:0.055 }`；鞍座降到顶面 ≈ 0.86（座 `Object3D` y 1.30 → 骑手根节点在车局部 y 0.40，车架座管 / 上管 / 后上叉 / 座管 / 链条同步调整）。曲柄臂 + 中轴 + 牙盘做成一个独立的 `crankGroup`（挂在五通 `bb`，`rotation.x = −φ`，随踏频转）；左右踏板是两个独立 `BoxGeometry(0.10,0.028,0.07)` 网格（**踏板保持水平**，位置 = 五通 + `crank·(0, sinφ, cosφ)`，左右相差 π）。`syncCrank(φ)` 同时驱动三者；`step()` 里 `cad = |vf|·1.25·(1+0.35·standBlend)`、`crank += cad·dt` 并 `player.setPedalRate(cad)`；`character.js` 的 `animate()` 在写完脚部旋转后调用 `P.pedalHook(P.pedalT)`，与腿的 IK 用**同一帧同一个 φ**（曲柄 / 踏板 / 脚零延迟同步）。`board()` 时 `player.setBikePedals(BIKE_GEOM); player.pedalT = st.crank; player.pedalHook = syncCrank`，`exit()/returnHome()` 清掉；摩托车 / 摩托艇不挂。
  - **腿部 IK**（`character.js`，`ridePose === 'bike'`）：每帧把角色 `body` 的变换（`bodyY / bodyZ / bodyRx / bodyRz`：`R = Euler(bodyRx, 0, bodyRz, 'XYZ')`）纳入，把踏板顶面 → 鞋底目标换算到腿的局部矢状面：脚踝目标 = 踏板中心 + 踏板顶 0.014 + 脚踝到鞋底 0.06、并后移 0.055（鞋底中心在脚局部 `(0, −0.06, 0.055)`，鞋面保持水平 → `footRotX = −(bodyRx + θ1 + θk)`）；两段骨骼 `L1 = 0.42`（髋→膝枢轴）、`L2 = 0.40`（膝→踝）解析求解 `θk = acos((d²−L1²−L2²)/(2L1L2))`、`θ1 = θV − atan2(L2 sinθk, L1 + L2 cosθk)`；横向用 `legLz / legRz = asin(Δx / (L1 + L2·cosθk))`（`Rz` 在 `Rx` 之前作用，脚踝横移 = `sinγ·(L1+L2 cosθk)`）把鞋对到踏板 x=±0.075；脚掌保持水平贴合踏板（±0.01 rad）。膝盖球 `kneeCap` 本来就在膝枢轴上，IK 弯曲任意角度都无缝。
  - **站蹬姿态**（与两种形态衔接）：站起时 `bodyY −0.36 → −0.20`（盆骨抬离鞍座 0.16 m）、`bodyZ 0 → −0.31`（抵消前倾旋转，让髋保持在五通上方，脚在曲柄最下端也够得着）、`bodyRx` 0.25 → 0.48；手臂角度按新鞍座 / 站姿解出（坐姿上臂 `−0.09`、前臂 `−1.51`；站姿 `−0.38 / −1.31`），手–握把 坐姿 0.006–0.025 m、站姿 0.01–0.04 m；`bodyRz` 站姿左右摆 ±0.055、车体 `roll` ±0.045 不变。
  - draw call：+1 曲柄网格 + 2 踏板 / 自行车；整组 5 辆实测 **+39 draw call**（374 vs 隐藏车辆 332；改前 +30），fps 140/142。
- **数值验证**（`feet.mjs`，1440×900 Playwright，`pedalTopPositions()` 取踏板顶面世界坐标，`rig.LL/LR.foot.localToWorld(0,−0.06,0.055)` 取鞋底中心；踩踏转两圈以上按 0.22 rad 间隔采 28 个曲柄角度，相位跨度 6.05 rad）：
  - 坐姿：改前 **max 0.5494 m / mean 0.3608 m**（min 0.1932）→ 改后 **max 0.0123 m / mean 0.0070 m**（min 0.0041）；
  - 站蹬：改前 **max 0.5290 m / mean 0.3104 m**（min 0.1970）→ 改后 **max 0.0225 m / mean 0.0082 m**（min 0.0005）；采样中 `dx/dy/dz` 误差各分量均 ≤ 0.02 m（脚底 y 与踏板顶面差 0.000–0.002 m）。
  - 回归：`verify_desktop.mjs` / `verify_touch.mjs` 全部断言通过（FAILS 0 / ERRORS 0）；`stand_test.mjs`：坐姿 7.20 m/s / 站蹬 10.0 m/s → 松开 7.20；站蹬 80 帧头 0.018 m/帧、车体 roll 幅值 0.036；`jitter.mjs`：摩托 `torsoY 0 / bodyY 0.006 m`，自行车坐姿手 0.0011 m/帧（踩踏平滑）。
  - 截图（`.agents/shots/`）：`veh-feet-seated-phase1.png`、`veh-feet-seated-phase2.png`（两个曲柄相位侧视）、`veh-feet-standing.png`（站蹬侧视）；另外用最新构建刷新 `veh-*.png` 其余图。

### 自行车踩踏方向（AA 返工 3）

- **问题**：脚虽然踩上踏板了，但曲柄 / 脚在倒着蹬。旧代码 `crankGroup.rotation.x = −φ`、踏板位置用 `bb + crank·(0, +sinφ, +cosφ)`，IK 里 LR 腿相位 +π 又和 −x 侧踏板对调；另外 `cad` 用了 `|vf|`，倒车时曲柄还在正向转。
- **改法**（与车轮同向：前进时 `wheelSpin` 与曲柄 φ 都增大，即从车的右侧（−x 一侧）看顺时针：踏板 上 → 前(+z) → 下 → 后）：
  - `vehicles.js` `syncCrank(φ)`：`crankGroup.rotation.x = +φ`；曲柄局部 `(0,0,+crank)` 转到 `(y,z) = (−crank·sinφ, +crank·cosφ)` → `pedalB (+x 侧) = bb + (0, −crank·sinφ, +crank·cosφ)`，`pedalA (−x 侧) = bb + (0, +crank·sinφ, −crank·cosφ)`（相位差 π）；
  - 踏频改为**带符号**：`cad = vf·1.25·(1+0.35·standBlend)`、`crank += cad·dt`、`player.setPedalRate(cad)`（`character.js` 的 `P.setPedalRate` 不再钳到 ≥0，`pedalT += dt·pedalRate`），倒车时曲柄与脚反向转；
  - `character.js` IK：`ph = pedalT + (side > 0 ? 0 : π)`（+x 腿 = pedalB 相位 φ，−x 腿 = pedalA 相位 φ+π），踏板位置 `y = bb.y − crank·sin(ph)`、`z = bb.z + crank·cos(ph)` —— 与 `syncCrank` 完全同一公式、同一帧。
- **实测**（`dir_test.mjs`，1440×900；前进中连采 120 帧，车辆局部踏板坐标 + `player.pedalT` / `crankGroup.rotation.x` / `wheelSpin` / 位移）：
  - 坐姿 7.2 m/s：`Δφ/帧 +0.0630`、`Δrotation.x/帧 +0.0630`、`ΔwheelSpin/帧 +0.1483`、沿车头位移 `+0.0504 m/帧`（全部同号）；+x 侧踏板在最高点附近（y > 0.14）时局部 `Δz/帧 = +0.00965`（向前），在最低点附近 `Δz/帧 = −0.00977`（向后）→ 顺时针向前蹬；
  - 站蹬 10.0 m/s：`Δφ +0.1191`、`Δrotation +0.1191`、`ΔwheelSpin +0.2076`、前进 `+0.0706 m/帧`，高点 `Δz +0.01829`、低点 `Δz −0.01829`；
  - 倒车（S）：`vf −2.2`、`Δφ −1.394 / 0.5s`、`ΔwheelSpin −3.28 / 0.5s`、车向后 `Δz +1.115 m`（同向反转）；
  - 脚–踏板仍贴合：`feet.mjs` 坐姿 max 0.0121 / mean 0.0069 m、站蹬 max 0.0225 / mean 0.0082 m（28 个相位）；`verify_desktop.mjs` / `verify_touch.mjs` FAILS 0 / ERRORS 0；draw call 增量 39 不变。
  - 截图（`.agents/shots/`）：`veh-feet-seated-phase1.png`、`veh-feet-seated-phase2.png`（两个连续曲柄相位侧视）、`veh-feet-standing.png` 已用修正方向后的构建刷新。

### 两个租车点（南 / 北）+ 地图标注 + 摩托车骑姿（AA 返工 4）

#### 1. 摩托车骑姿：腿不再穿进车身
- **问题（实测改前）**：骑手髋部在 `(±0.105, 0.974, −0.015)`（整身 `bodyRx 0.33` 前倾把髋甩到油箱中段上方），腿几乎沿车体中线向下（`legLz ±0.16` 还是往内收），**大腿穿进油箱 0.206 m、膝盖球穿进油箱/车身 0.191 m**，脚也不在脚踏上。
- **改法**（`character.js` 的 `moto` 姿态 + `vehicles.js` 摩托车几何 `MOTO_GEOM`）：
  - 骑姿改为 **sport-bike 前趴**：`bodyRx 0.06 → 0.54`，同时 `bodyZ 0 → −0.56` 把髋拉回座垫后段（髋落到 `(±0.105, 1.03, −0.408)`，在油箱之后的座垫上方）；再叠 `torso.rotation.x +0.34`（新增 `torsoRx` 变量，与躺椅 `LIE_RECLINE` 共用同一个关节输出）把肩送到车把附近，`headX −0.52` 抬头看路。根节点在车局部 `(0, 0.64, −0.30)`（`seat` y 1.54）。
  - **腿**：`legLx −1.28`、`knee 0.95 rad`（0.9–1.1 要求内）、左右外张 `legLz −0.37 / legRz +0.37`（膝盖在油箱两侧外），`footLx −0.21` 鞋面保持水平贴在脚踏上。
  - **手**：改为 2 骨手臂 IK（上臂 0.30、前臂+手 0.29，肘向下向后）按 `P.motoRig`（`rootInBike / gripL / gripR`）求解，肩点 = `bodyOrigin + Rx(bodyRx)·( (0, 1.0 + 0.42cos torsoRx, 0.42 sin torsoRx) )`，手–握把实测 **0.020 m**（`off (0, 0.012, −0.016)`），身体随车倾斜、无抖动（坐姿步态已被 `sp = P.sitting ? 0` 关掉）。
  - **车身配合**：油箱 `sx 0.84 → 0.75`（宽 0.36 m，膝盖能夹在两侧外）；座椅拆成**后座垫**（0.21×0.38，顶 0.90，z −0.74…−0.36）和**窄座鼻**（0.12×0.30，顶 0.88，z −0.36…−0.04）；脚踏外移前移到 `(±0.355, 顶 0.31, z −0.185)`（支架 + 横杆，`MOTO_GEOM` 同值），尾罩/尾灯同步下移。
- **实测穿插检查**（`moto_clear.mjs`，把腿段按胶囊（大腿 r 0.075 / 小腿 r 0.058 / 膝球 r 0.074）沿 21 个采样点换算到车辆局部，对 油箱椭球 / 发动机 & 缸头盒 / 侧盖球 / 座椅两块盒 求最小净距；“+” = 有间隙，负 = 穿透）：

  | 检查项 | 改前 | 改后 |
  |---|---|---|
  | 腿段 vs 车身（油箱 / 发动机 / 侧盖 / 座椅）最差净距 | **−0.206 m**（大腿 @0.55 在油箱里） | **+0.013 m**（大腿 @0.15 轻贴座垫边，无穿透） |
  | 膝盖球 vs 车身最差净距 | **−0.191 m** | **+0.137 m** |
  | 鞋底 ↔ 脚踏顶面距离 | 脚不在脚踏上（脚踝 `(−0.021, 0.337, 0.103)`） | **0.0159 m**（鞋底 `(±0.37, 0.306, −0.186)`，脚踏 `(±0.355, 0.31, −0.185)`） |
  | 手 ↔ 握把 | — | **0.020 m** |

- 截图（`.agents/shots/`）：`veh-moto-pose-side.png`（侧面）、`veh-moto-pose-front34.png`（前 3/4）、`veh-moto-pose-rear34.png`（后 3/4）。

#### 2. 第二个租车点（北）+ 两处都进设施 / 地图
- **南租车点**（原有，前庭西侧）：`rental-south`，车辆 `bike1..bike3 / moto1 / moto2`（x −35.8…−28.4，z 117.6–117.8）。
- **北租车点**（新增，北侧观景台步道东侧、花钟以北、栈道东边那块空地）：`rental-north`，车位带 x 5.2…8.8、z −103.65…−97.25（`paving` 地垫 + 黄色车位线 `z = −103.3/−101.9/−100.5/−99.1/−97.3` + 白前缘线 + 东侧木栅栏 x 8.72 + 同款「租车点 · 免费骑行 / BIKE & MOTO RENTAL · FREE RIDE」牌 @(5.2, −103.95) ry 0.28 朝南）；车辆 **`nbike1` 蓝 (6.5, −102.6)、`nbike2` 橙 (6.5, −101.2)、`nbike3` 绿 (6.5, −99.8)、`nmoto1` 芥末黄 (6.5, −98.2)**，车头朝西（−x，heading −π/2）对着步道，互动半径 2.9 m（站在步道上也能看到提示）；与既有碰撞体（观景台弧形围栏、指引牌、棚架柱、树、路灯、花钟）零重叠（把 9 辆车碰撞体禁用后逐个 `col.resolve` 推出 0）。
- **设施 / 导航**：`ctx.facilities` 新增 `rental-south`「租车点（南）/ Bike Rental (South)」与 `rental-north`「租车点（北）/ Bike Rental (North)」（`icon: 'rental'`, `kind: 'service'`, r 7）→ 自动进入侧边栏 / 目的地列表 / 导航目标（`facilities 38`、`navTargets 37`）；`mapnav.js` 新增步行节点 `fc_west (−31.8, 122.2)` 连到 `p_spawn`，`NAV_OVERRIDES` 补 `rental-south {x:−31.8, z:121.4, arrive 3.2}`、`rental-north {x:3.4, z:−100.6, arrive 3.0}`；实测 `nav.select('rental-north')` → 23 个路点、距离 222.6 m，侧边栏卡片显示名称 / 英文 / 描述 / 实时距离 / 结束导航。
- **地图标注**：`vehicles.js` 导出 `RENTAL_MARKS`；`park.js drawParkMap`（小地图底图 + 园内导览图板）与 `main.js drawMinimap`（角落小地图 + 放大大地图）都在两处画**珊瑚色 (#ff8a5c) 圆形 + 白色自行车图标徽标**（带深色描边，比普通设施点大）；侧边栏 / 目的地列表圆点也用珊瑚色（`targetColor`），悬停高亮与名称 tooltip 照常（实测悬停 `rental-south` → `mapHover = 'rental-south'`、`#map-tip = 租车点（南）`）；小地图像素检查两处徽标区域都有 480 / 478 个珊瑚色像素与白色图标像素。
- **提示 / 帮助**：`#prompt-text` 新增 `nbike1..nbike3`「骑上自行车」、`nmoto1`「骑上摩托车」；`#help` 桌面 / 触屏的「自行车 / 摩托车」条目改成介绍两个租车点（位置、配色、地图徽标、目的地列表），推荐路线同步。
- **调试**：`__park.vehicles`（9 辆，每条含 `zone: 'south'|'north'`、`rentalId`）、`__park.vehicleFleet`、`__park.vehicleZones → { south: [...5], north: [...4] }`、`__park.rides.nbike1…nmoto1`、`__park.returnVehiclesHome()` 把 9 辆都送回各自车位。
- **实测**（`verify_rentals.mjs` / `verify_rentals_touch.mjs`，1440×900 + 844×390；FAILS 0 / ERRORS 0）：
  - 9 辆 / 两区 `south 5 + north 4`、`overlaps []`、租车点牌 `signAudit` 2 块；北区 `nbike1` / `nmoto1` 提示「骑上自行车」「骑上摩托车」→ 上车 `ridePose bike / moto`，键盘 W 自行车 ≈ 6–7 m/s、触屏摇杆 1.0 s → 6.1 m/s；南区 `bike1` 照常；触屏 844×390 轻点提示条上车、放大后侧边栏两行「租车点（北）/（南）」、无横向溢出。
  - 地图：角落小地图与放大地图都能看到两枚橙色自行车徽标（`rental-south` 屏幕 (103,714)、`rental-north` (123,599) @1440×900），侧边栏列出两行；悬停 / 点选 / 导航正常。
  - 性能：停车区视角 draw call **403 vs 隐藏 9 辆车 332 = +71**（南 5 辆 +39、北 4 辆 +32），fps 129.1 / 129.9；9 辆车静止不占 update。
  - 回归：`verify_desktop.mjs` / `verify_touch.mjs` / `stand_test.mjs` / `feet.mjs` / `dir_test.mjs` / `jitter.mjs` 全通过（自行车坐 / 站两档 7.2 / 10.0 m/s、脚–踏板 max 0.012 / 0.022 m、踩踏方向与车轮同向、摩托 `torsoY 0 / bodyY 0.006 m` 无抖动）；帮助弹窗 1440×900 与 844×390 无横溢、按钮在视口内。
  - 截图（`.agents/shots/`）：`veh-moto-pose-side.png`、`veh-moto-pose-front34.png`、`veh-moto-pose-rear34.png`、`veh-rental-north-desktop.png`、`veh-rental-north-view.png`、`veh-rental-map-zoomed.png`、`veh-rental-map-route.png`、`veh-rental-north-touch.png`、`veh-rental-map-touch.png`。

### 自行车侧撑：改到左侧 + 骑行时收起（AA 返工 5）

- 旧侧撑是烘焙进车身的静态杆，在车体右侧（本地 −x，骑手右脚一侧），骑行时也一直支着。
- 现在：`vehicles.js` 的 `STAND = { pivot: [0.09, 0.29, -0.12], leg: [0.13, -0.27, -0.08], fold: 2.52 }` —— 独立 `standPivot` 组挂在五通左侧（本地 +x = 车体左侧），杆 + 落脚踏板 + 轴座合并成 1 个 `steelDark` 网格；停放时 `support = 1`（`rotation.z = 0`），杆尖落在车局部 `(0.22, 0.02, −0.20)`（左侧支地，离地 2 cm 的踏板贴地）；上车（`board()` → `st.riding = true`）瞬间折起：`place()` 里 `support → 0`（行驶中 dt 平滑 dt×10）、`rotation.z = (1 − support)·2.52`，杆绕 Z 轴折起贴到座管左侧，杆尖到 `(0.142, 0.585, −0.20)`；`exit()` / `returnHome()` 后 `riding = false` 立即放回。摩托车没有侧撑（`kickstand: null`）。
- 实测（`kick_test.mjs`，1440×900，FAILS 0 / errors 0）：
  - 停放：`out 1 / angle 0`，杆尖 `(0.22, 0.02, −0.20)`、世界 y 0.02（在左侧 +x、支地）；上车后 `out 0 / angle 2.52`，杆尖 `(0.142, 0.585, −0.20)`；下车后回到 `out 1 / angle 0 / 杆尖 (0.22, 0.02, −0.20)`。
  - 穿插检查（杆段胶囊 r 0.014 + 落脚踏板 0.03，按实际骨骼 / 曲柄 / 车轮 / 链条局部坐标算最小净距，停放 / 骑行 / 下车后三态）：腿 0.734 / 0.133 / 0.734 m，踏板+曲柄 0.061 m，后轮（x=0 半径 0.372 的环）0.081 m，链条 0.15 / 0.102 / 0.15 m —— 全部为正，不穿脚 / 踏板 / 车轮 / 链条。
  - draw call：每辆自行车侧撑由并入车身改为 1 个独立网格（+1 × 6 辆自行车）。
  - 截图（`.agents/shots/`）：`veh-kickstand-parked-left.png`（停放：黄车左侧支地放下）、`veh-kickstand-riding-left.png`（骑行中：侧撑折起贴座管）、`veh-kickstand-riding.png`（骑行追尾视角）。

### 侧撑折起改为「向后水平收起」（AA 返工 6）

- 反馈：骑行时侧撑折起应该与地面平行（原来绕 Z 折到座管上、杆尖朝上 y 0.585）。
- 改法（`vehicles.js` `STAND`）：支点移到左侧后下叉、曲柄扫掠范围之后 `pivot (0.10, 0.29, −0.30)`；放下时支腿 `leg = (0.12, −0.27, −0.03)` → 杆尖 `(0.22, 0.02, −0.33)`（左侧支地）；收起时 `fold = (0.02, 0.004, −0.297)` —— 用 `Quaternion.setFromUnitVectors(leg, fold)` 的最短弧四元数，`place()` 里 `standPivot.quaternion.slerp(foldQ, 1 − support)`：杆**直接向后摆平**，沿后下叉/链条左侧水平收拢，杆尖 `(0.12, 0.294, −0.597)`。`state.kickstand = { out, fold }`，`kickstandInfo()` 返回 `pivot / tipLocal / pivotWorldY / tipWorldY / tipWorld / out / fold`。
- 实测（`kick_test.mjs`，FAILS 0 / errors 0）：
  - 停放：`out 1 / fold 0`，杆尖 `(0.22, 0.02, −0.33)`（世界 y 0.02 支地，左侧 +x）；
  - 上车 / 骑行中：`out 0 / fold 1`，支点世界 y 0.290、杆尖世界 y 0.294 → **|Δy| = 0.004 m（≤ 0.03，水平）**，杆尖在车后 `z −0.597`；
  - 下车：恢复 `out 1 / fold 0 / 杆尖 (0.22, 0.02, −0.33)`；
  - 穿插净距（停放 / 骑行 / 下车后，全部为正）：腿 8.88 / 0.30–0.36 / 0.73 m、踏板+曲柄扫掠 0.026 m、后轮环 0.133 m、链条 0.083 / 0.052 m、后下叉 0.117 / 0.047 m。
  - 截图：`veh-kickstand-parked-left.png`（黄车侧撑放下支地）、`veh-kickstand-riding-left.png`（骑行中侧撑向后水平收起）、`veh-kickstand-riding.png`（追尾视角）。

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
