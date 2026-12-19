# 海风湾游乐园 3D（`public/games/seabreeze/`）

第三人称 3D 海滨游乐园自由漫游。独立页面、整页打开（入口是 `public/games/seabreeze/index.html`，`kind: 'iframe'`，自带 `#backlib` 返回游戏库）。

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` | HUD 结构（品牌 / 时段 / 贝壳币 / 设施卡 / 提示条 / 小地图 / 键盘提示 / 触屏控件 / 旋转引导 / 帮助 / 加载） |
| `css/style.css` | 单刻度响应式 HUD（全部尺寸走 `--s`） |
| `js/main.js` | 渲染器、输入（键盘 + 鼠标 + 触屏）、交互状态机、第三人称相机、HUD、小地图导航、`window.__park` 调试 API |
| `js/mapnav.js` | 纯导航/投影逻辑：固定小地图投影、沿真实步道的导航图、Dijkstra 路线、目的地终点/到达半径（不依赖 DOM / three，可在 Node 直接导入自测） |
| `js/character.js` | 程序化人物、移动/跳跃/坐姿；`inp.mf/ms` 支持摇杆模拟量 |
| `js/park.js` `rides.js` `npc.js` `environment.js` `world.js` `textures.js` `audio.js` | 场景 / 设施 / 游客 / 环境 / 碰撞 / 贴图 / 程序化音频 |

## 操作

**桌面（键鼠）**

| 输入 | 动作 |
|---|---|
| `W A S D` / 方向键 | 相对镜头方向移动 |
| `Shift` | 奔跑（6.6 m/s，步行 3 m/s） |
| `Space` | 跳跃 |
| 鼠标左键 / 拖动 | 锁定指针（Esc 释放）或按住拖动转视角；乘坐时环视 |
| 滚轮 | 镜头拉近 / 拉远（2.4–14 m） |
| 小地图 / 目的地 | 点击设施标记或小地图下方「目的地」列表选择导航；导航条箭头按相对镜头朝向指路并显示直线距离；再选目标切换，点 `×` 取消，到达附近自动结束并提示 |
| `E` | 互动：乘坐 / 下车、买气球小吃；巡航时退出 |
| `N` / `C` / `M` / `H` / `R` | 时段三态 / 自动巡航 / 静音 / 说明 / 回入口 |

**手机 / 平板（横屏，`body.touch`）**

- 左下虚拟摇杆：移动（模拟量，推到底自动奔跑）；松手即停。
- 画面任意处拖动：转视角；乘坐时环视。轻点（位移 < 10px）仍然是"单击设施看介绍"。
- 小地图：轻点设施标记，或点小地图右侧「目的地」按钮打开列表选目标；导航条与目的地图层展开在小地图右侧，避开摇杆、动作键与提示条；打开列表时临时隐藏导航条与信息卡；触控目标均 ≥ 44px。
- 右下动作键：`跑`（点按切换，再点取消）、`跳`、`互动`（乘坐/下车/买/退出巡航）。有可互动目标时 `互动` 键金色脉冲、提示条也可直接点。
- 右上按钮：时段 / 巡航 / 声音 / 说明（触屏下隐藏 `kbd` 键位与 fps）。
- 竖屏时显示 `#rotate-hint`「请把设备横过来」，可点「继续竖屏」关闭（`body.allow-portrait`）。
- `body.touch` 由 `main.js` 判定：`(pointer: coarse)` 或 `(hover: none) && maxTouchPoints > 0`。

## 响应式刻度

- 唯一刻度：`:root { --s: clamp(11.3px, 1.9vmin, 16px); --fs: calc(var(--s) * 1.5) }`。
  实测：手机横屏（vmin 375–412）= 11.3px，平板 1024×768 = 14.6px，1180×820 = 15.6px，桌面 1080p / 2K 封顶 16px。
- HUD 的 `font-size / padding / gap / 圆角 / 小地图 / 摇杆 / 按钮` 全部 `calc(var(--s) * n)`；CSS 里除发丝线（1–3px 边框）、阴影、`clamp` 端点外不写死 px。
- 触屏最小触摸目标 44px：`.btns button` 和 `#help-close` 的 `min-height: calc(var(--s) * 3.9)`，目的地按钮 / 导航取消 / 列表关闭 / 列表项均为 `3.9--s`（11.3px 时约 44.1px），摇杆 11.5`--s`，动作键 4.2 / 4.8 / 5.8`--s`。
- 媒体查询只做布局开关：`@media (max-width: 900px)` 隐藏键盘提示；`@media (max-height: 520px)` 在触屏上隐藏时段 chip；`@media (orientation: portrait)` 显示横屏引导。
- 安全区：`viewport-fit=cover` + `env(safe-area-inset-*)` 用在 `#backlib`、小地图、chiprow、topright、摇杆、动作键、提示条、toast 上。
- 手势：`html, body { overscroll-behavior: none }`，`#scene / #joy / .tbtn { touch-action: none }`，帮助弹窗 `touch-action: pan-y` 仍可滚动。

### 触屏布局（`body.touch` 覆盖，不改尺寸只挪位置）

| 区域 | 桌面 | 触屏横屏 |
|---|---|---|
| 品牌 block | 左上 | 隐藏（让给返回入口 + 小地图） |
| 小地图 | 左下（含目的地按钮；导航条在上方、目的地在右侧） | **左上**（返回入口下方；legend 隐藏；目的地按钮/导航条/目的地在面板右侧） |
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
2. 量 `documentElement.scrollWidth - clientWidth === 0`；HUD 各块 `getBoundingClientRect()` 都在视口内且互不重叠（joystick × minimap、joystick × actions、chiprow × topright、minimap × backlib、prompt × actions 等）。
3. 量字号：`.chip` 手机 12.4px → 平板 16.05 / 17.14px → 1080p 17.6px（单调）；触屏控件均 ≥ 44px；`#keys`、`#lockhint`、`#fps` 在触屏隐藏，桌面显示。
4. 触控事件（CDP `Input.dispatchTouchEvent`）：推摇杆 → `player.distanceWalked` 增加、松手停止；拖动画面 → `state.camYaw` 变化；`跳` → `onGround=false`；`跑` → `__park.touch.sprint`；传送到摩天轮互动点 → 提示条出现、点提示条或 `互动` 键 → `state.mode === 'riding'`。
5. 竖屏触屏：`#rotate-hint` 覆盖视口；点「继续竖屏」后 `display:none`。
6. 桌面回归：`body.touch` 不出现，键盘 W 移动、Shift+W ≈ 6.6 m/s、鼠标拖动转视角、触屏控件不可见。
7. 导航：点击小地图标记与「目的地」列表均可设目标，标记/列表高亮同步；距离随移动实时更新，镜头转动时箭头相对旋转正确；切换目标重算路线，`×` 取消清空并提示；进入到达半径自动结束并提示；点击/拖动小地图不改变场景 `camYaw` / `camDist`；目的地列表与导航条在各视口不与摇杆、动作键、提示条、顶部按钮、信息卡重叠，触屏目标 ≥ 44px。

`window.__park.touch` 暴露 `{ isTouch, joy: { active, nx, ny, mag }, sprint }`，`__park.state` 原有字段不变。
`window.__park.map` 暴露固定小地图投影辅助：`state`、`worldToScreen(wx,wz)`、`screenToWorld(clientX,clientY)`、`facilityScreen(id)`、`targetScreen()`。
`window.__park.nav` 暴露 `state`（`active/targetId/name/endpoint/arriveR/distance/arrowDeg/next/waypoints`）、`targets()`、`select(id)`、`cancel()`。

## 已知取舍

- 触屏不提供滚轮缩放（未做双指捏合）；镜头距离用默认 7.2 m。
- 小地图保持原示意图画风与固定视图，不新增汉字标注；导航用实线折线（深色描边 + 芥末黄内线）与终点图钉，不使用虚线。
- 导航路线来自 `js/mapnav.js` 中沿真实铺装手工维护的 ~86 节点步道图（主街 / 花园环路 / 滨海步道 / 木栈道 / 沙滩 / 栈桥 / 机械区环路 / 各设施入口），不是通用栅格寻路；终点优先取同 id/同名的互动点（登乘 / 购买位置），无互动点的地标使用可站立入口点；导航条距离为到终点的直线距离，箭头指向下一路径点。改设施坐标时需同步更新该图。
- 3D 画面指针锁定（点击画面进入）期间鼠标事件归画布所有，需先按 `Esc` 释放后再点小地图；触屏不受影响。
- 游戏面不做双主题（沿用项目硬约束 11），HUD 配色固定海滨海报色。
- 旋转引导靠 CSS `orientation: portrait` + `body.touch` 判定，不强制 `screen.orientation.lock()`（需全屏权限）。
