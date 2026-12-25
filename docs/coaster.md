# 过山车 3D（`public/games/coaster/`）

给改这个游戏的人看的地图。**人看 README；这里只写「改什么去哪里」+ 踩过的坑。**

单文件 3700+ 行不是「随便堆的」：它是**有意保持单文件**（离线可双击打开、一个文件可下载、不动就零风险）。
真要拆，先看文末「为什么不拆」。

## 文件

| 文件 | 作用 |
|---|---|
| `public/games/coaster/index.html` | 全部代码（CSS + 数据 + 3D + UI），3700+ 行 |
| `public/games/vendor/three/three.module.js` | 共享 three r183（ESM，走 importmap；同目录有 three.core.js） |

**three 版本已统一到 r183**：四个 3D 游戏（霓虹跑酷 / 长征 / 过山车 / 海风湾）全部 importmap 指向 `public/games/vendor/three/three.module.js`。
跑酷从 r128 迁过来时：`outputEncoding`→`outputColorSpace`、`ColorManagement.enabled = false`（还原旧色彩管线，否则观感暗 40%+）、`toneMappingExposure` 1.12→1.4；长征 / 过山车无需改代码。

## 章节地图（文件内 `/* ===  x. 标题 === */` 分隔）

行号会漂，按标题搜。

| 章节 | 内容 | 常改什么 |
|---|---|---|
| CSS `0.` | `:root` 设计变量 + 单刻度 | 颜色 token、`--s` / `--fs` 刻度 |
| CSS `1.` | 世界地图启动页样式 | 品牌栏、底部洲标签 + 名录、悬浮卡 |
| CSS `2.` | 乘坐界面样式 | HUD、控制台面板、`#backlib` |
| CSS `3.` | 响应式 | 只放**布局开关**（媒体查询里不许写 px 尺寸） |
| JS `1.` | 数据层 `COASTERS`（18 条：14 可见 + 4 hidden） | 加/改轨道数据、配色、天气主题 |
| JS `1.5` | 回站连接器（Dubins 弧-直线-弧） | 轨道末端怎么接回车站 |
| JS `2.` | `TrackBuilder`（元素语言） | `station/lift/drop/hill/turn/helix/loop/launch/brake` |
| JS `3.` | 轨道几何 / 支撑 / 列车 | 钢轨截面、支撑柱、车身 |
| JS `4.` | 乐园环境 | 天空、云、地形、树、路灯、车站 |
| JS `5.` | 天气系统 | 雨/雪/雾/风、光照随天气 |
| JS `6.` | `AudioEngine` | 风 / 轮轨 / 雨 / 背景和弦垫 |
| JS `7.` | `RideSession` 物理·列车·摄像机 | 速度、G 力、镜头抖动 |
| JS `8.` | 世界地图 UI | 标记、悬浮卡、平移缩放 |
| JS `9.` | 主程序（renderer / 循环 / 事件） | 起停、resize、快捷键 |

## 数据字段（`COASTERS` 每一项）

```js
{
  id, name, park, country, lat, lon, jitter,   // 地图位置
  continent,                                    // 大洲（亚洲/欧洲/北美洲/…），名录第一组标签
  type,                                         // steel / launch / wood / invert，名录第二组标签，决定 chip 圆点颜色
  status,                                       // 可选。写成 '已拆除 · 2025' 会让标记压暗、chip 加红字、悬浮卡出徽章（仍可乘坐）
  record,                                       // 悬浮卡里的「纪录」一句
  opened, maker, duration, maxG, desc,          // 档案（2026-12 从 B 的 26 字段版搬入）
  stats: { speed, height, length, inv },        // HUD 与卡片里的数值
  theme, colors: { rail, track, support, car },
  launchSpeed,                                  // 弹射初速（m/s）
  build: (B) => { … }                           // 用 TrackBuilder 拼轨道
}
```

`stats.inv`（翻滚数）必须和现实一致；`desc` 是卡片里的两行描述（最长约 45 字，超了会被 `-webkit-line-clamp` 截掉）。

**两层筛选**（`buildChips()`）：大洲 × 类型，两组标签并排在 `.tabs-row` 一行里（窄屏整行横滑，不换行不占高）。
类型表是 `TYPE_INFO`（钢制/弹射/木质/倒挂，色值照抄 `roller-coaster-oc` 的 mark 配色，两边是同一套语言）；
类型行只列**当前大洲实际有**的类型，计数跟着大洲走；切洲后如果选中的类型不存在，自动退回「全部」。
新增一条过山车时 `type` 必填，漏了 chip 圆点会退回默认琥珀色。

## 改完必须验（不靠眼睛）

```bash
npm run build && node node_modules/vite/bin/vite.js preview --port 5900 --strictPort --host 127.0.0.1
# 然后 headless Chrome 量：字号是否随宽度单调、横向溢出是否为 0、tooltip 是否出界
```

已有的验证基线（改 UI 后可对照）：

| 视口 | `--fs` | 品牌字号 | 按钮高 | tooltip 高 |
|---|---|---|---|---|
| 390×844 | 17 | 18 | 41 | 212 |
| 768×1024 | 20.7 | 22 | 50 | 256 |
| 1280×800 | 21.6 | 22.9 | 52 | 268 |
| 2560×1440 | 31.5 | 33.4 | 76 | 390 |

## 站台：月台 / 楼梯 / 人群 / 停站换乘客

站台是全场唯一有「人」和「结构冲突」的区域，动它之前先读这段。坐标都在站台局部系：
`P(along, lat, y)`，`stYaw` 是站台朝向（`P()` 旁边定义，楼梯与人群共用 —— 定义晚了会 TDZ 白屏）。

| 量 | 值 | 说明 |
|---|---|---|
| `ST_LEN` | 46 m | 月台沿轨方向长度 |
| `PLAT_TOP` | 站台基准 `sy - 1.05 + 0.35`（Millennium Force ≈ 7.3） | 月台面高度 |
| 月台面 | `BoxGeometry(ST_LEN, 0.7, 3.6)` at `lat ±3.3` | 人站立区 `lat 1.5~5.1` |
| 门架立柱 | `0.45×colH×0.45` at `lat ±5.9`，along 3/13/23/33/43 | 结构件，**不能动** |
| 雨棚 | `(50, 0.55, 12.6)` at `sy + 6.6` | 打射线要过滤 `y > 10` 的命中 |
| 楼梯 | `ST_LAT=8.2`（梯段 `lat 7.0~9.4`）、`ST_W=2.4`、`ST_BOTTOM=34` | 让开立柱，靠顶部平台接月台 |
| 停机点 | `stopU = stationEndU - 8/len` | 月台末端前 8m，whole 平台都是刹车距离 |

### 三条硬规则

1. **楼梯让柱不让月台**：门架立柱在 `lat ±5.9`，梯段必须外移到 `lat 7.0~9.4`，再用顶部平台
   `BoxGeometry(4.3, 0.2, 2.0)` 横跨 1.9m 缺口压到月台外沿上。楼梯与月台之间**不许留缝**。
2. **楼梯组局部 `+x` 是 `-stRight`**：组旋转 `stYaw` 后，横向坐标是 `lat = ST_LAT - x`。
   第一版按 `x = lat - ST_LAT` 摆顶部平台 → 甩到反方向 1.9m，楼梯跟月台断开。
3. **踏步高要反算**：`ST_RH = PLAT_TOP / ST_STEPS`（不是硬写 0.18），否则最后一级差 8cm 台阶。

路灯避让：`along = -6 + i*8`，落在楼梯那侧且 `raw ∈ (17,36)` 时改到 `raw<26 ? 14 : 38`，该侧最终 2/14/38/50。

### 人群

`InstancedMesh` ×3（压扁胶囊身 / 拉长球头 / 锥台腿），本地 LCG `crSeed=20251209`，8 色上衣走 `instanceColor`，
身高 `0.92~1.08`。**`frustumCulled = false` 必须设**，否则整批人被视锥一裁就凭空消失。

- 数量 `N_CROWD = Math.random() < 0.7 ? 5 + floor(rand*16) : 5 + floor(rand*46)` —— 均匀 5~50 均值 27.5，
  一半时间看着都在挤，实测太密；`Math.random()**2.2` 中位仍 18。最终 70/30 混合，24 次抽样均值 15、中位 14。
- 月台人数 `N_PLAT = round(N_CROWD*0.68)`，间距按人数均摊 `gap = min(2.5, 41/ceil(N_PLAT/2))`，人少时散开。
- **不要照抄参考仓库 D 的圆柱 + 球头**（就是因为它太假才重做的）。

**删掉的那块背墙**：`wallMat2` + `BoxGeometry(ST_LEN*0.9, 7.4, 0.5)` at `P(ST_LEN/2, 7.6, sy+3.4)`
立在月台与排队区之间，从车上看正好挡住 16 个排队的人。删掉比挪位置干净（射线遮挡 44 可见/6 被挡 → 49/1，draw calls −10）。

### 停站换乘客（`STATION_DWELL = 5`）

原来站台分支只减速不刹车（`target = 3.3 + …`，12 km/h 直接滑过去），月台的人纯装饰。现在：

- `this.stopped` / `this.dwellT` 两个状态。`stopped` 时 `stepPhysics` **在最前面直接 return**，
  不积分 `u`。只把 `v` 设 0 不够 —— 后面那道「防止卡死」的 `if (v < 1.2) v = 1.2` 会把车悄悄推走 4 米。
- 刹车用**比例律** `v ≤ 0.8·d`（指数收敛，`d` 越小 `v` 越小，数学上冲不过停机点）。
  先写的 `√(2·a·d)` 匀减速曲线理论正确，实测滞后一点点就越线、再没机会停。
- 判停只看距离（`d < 0.15`），不再要求 `v < 0.9` —— 等低速等不到，因为上面那道 1.2 m/s 下限还在。
- 站内那套「前 15% 慢滑 12 km/h，之后加速到 32 km/h」只在**已经过停机点**时才跑，
  否则跟刹车曲线互相打，进站忽快忽慢。
- 6 个乘客复用人群的三件几何（`world.boarding`），3 下 3 上，`lat 1.75 ↔ 4.45` 反向走 2.7m，
  `easeInOutQuad` 2 秒 + 轻微起伏，`delay` 错开；只在 `stopped` 期间 `visible = true`。
- 停车牌 `stopLine` 必须跟 `stopU` 同一个 along。定在站台开头 4m 处时只有 4m 刹车距离，9.5 m/s 的车会被硬拽停。

实测基线（改完对照）：第二圈进站 `v` 收敛 `10.5 → 7.7 → 4.95 → 3.3 → 2.28 → 1.58 → 1.09 → 0.76 → 0.52 → 0.36 → 0.25 → 0.17 → 0.12`，
`d≈0.1m` 判停；停站 5 秒内 `u` 冻结在 `0.01308`；6 人各走 2.47–2.7m。

## 踩过的坑

1. **这个文件原本是 CRLF**，搬到仓库时整文件被归一成 LF → diff 看起来像全文件重写。以后改之前先确认换行符没变。
2. **悬浮卡的 CSS 是 `translate(-50%, -118%)`**，定位钳制要按 `1.18 × 高度` 算，按 `-100%` 算会让卡片从视口上沿顶出去。
3. **`#backlib` 固定左上**（曾放右上，会跟状态栏抢位），乘坐页用 `body:has(#rideScreen.active) #backlib{display:none}` 隐藏；
   「返回地图」只留乘坐头栏右上那一个 `#btnMapTop`（控制台里那个 `#btnMap` 已删）。
4. **控制台是底部横向药丸工具条**，不是右下角可收起的侧面板：桌面单行（约 901×77），手机换行两列（约 363×100）；
   工具条出现后 HUD 必须整体上抬，否则贴底数字被盖住。
5. **音频是三条总线**：`master 0.9 → destination`，master 下挂 `music 2.2`（和弦垫 + 铃音）和 `sfx 0.6`（风 / 轮轨 / 啸叫 / 雨 / 过轨接缝），二者互不相连。
   实测音乐峰值比音效峰值高 **9.7 dB**（规范要求 8–11）。改任何一个声音，都只接自己那条总线，**禁止直连 destination**；
   改完用 `?debug=1` 暴露的 `window.__audio` 挂 AnalyserNode 复测（fftSize 2048，20ms 采样，取峰值换算 dBFS）。
6. **媒体查询里只许放布局开关**（`display` / grid 重排 / 定位）。写 px 尺寸会让 721–900 这段没人管，是过去所有错位 bug 的来源。

## 待办（已知，未做）

- 补景点：欧洲 5 + 亚洲 7（中 4 韩 2 日 1）+ 北美 4 条改隐藏的清单与验证步骤见 [coaster-plan.md](coaster-plan.md)（按 2025 Golden Ticket 排名调研更新，16 → 24 可见 + 4 隐藏）

- 没有画质分档：只有一个 `isMobile` 二元开关（云 54/96、地表 1024/2048、雨雪 1400/2800 · 900/1800、dpr 1.75/2）。
- 没有 bloom（`EffectComposer + UnrealBloomPass`）。轨道灯带、车头灯、路灯已有 `emissiveIntensity` 2.6–4，接上就有明显效果；接之前必须先做画质分档。

## 为什么不拆

参考仓库 `AGENTS.md`「禁区」里对 `neon-runner.html` 的结论：**0 测试的单文件，拆分只是把风险从「一个文件」扩散到「多文件契约」**。
这里的章节头（15 个）+ 中文注释（180+ 行）已经把导航成本压下来了。
真要拆，正确顺序是**先按可测性抽纯逻辑**（轨道生成 / 数据 / 物理步进，配单测），而不是按 render / input / audio 切文件。
