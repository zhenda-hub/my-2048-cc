# 过山车 3D · 线路调研记录（文字描述 + 来源）

记录每条线路的**调研依据**：数据来源、原文描述、以及「描述 → `build(B)` 元素」的对应关系。
重做轨道 / 新增线路前先看这里；`docs/coaster-plan.md` 是待办清单，这里是依据。

> 调研时间：2026-12-24。数据/描述均来自下列公开页面的原文摘录。

## 已实现

### 1. 创极速光轮 TRON Lightcycle Power Run — 上海迪士尼乐园

**来源**
- Wikipedia：<https://en.wikipedia.org/wiki/Tron_Lightcycle_Power_Run>
- Coasterpedia / Coasteride 检索摘要（Vekoma Motorbike Coaster 条目数据）
- 国内投票「中国好玩刺激的十大过山车」：上海迪士尼创极速光轮 **1762 票**（第 1）
- Captain Coaster「China Ranked」榜单：Tron Lightcycle Power Run 前列（另一份第 5）

**POV 视频**：https://www.youtube.com/watch?v=SeHizzqPrgA（FULL POV） · https://www.youtube.com/watch?v=PVNzJCtrAhA（4K On-Ride） · https://www.youtube.com/watch?v=ImXjeJjo6Pg

**数据（原文摘录）**
- Opened: 16 June 2016 · Manufacturer: Vekoma · Model: Motorbike Coaster（Custom Designed Family Coaster）
- Height: 23.8 m (78.1 ft) · Top speed: 95.4 km/h (59.3 mph) · Length: 966 m (3,169 ft)
- Inversions: 0 · Duration: ~1:00 · G-force: 4 g · Ride time ~1 min
- Launch: LSM（linear synchronous motor）

**原文描述**
> "A semi-enclosed, launched Vekoma motorbike roller coaster themed to the TRON films, in which riders straddle lightcycle-style vehicles and are propelled by a linear synchronous motor launch to nearly 60 mph before twisting through a canopy resembling the film's game grid."

要点（中文）：
- LSM 弹射起步（0→约 95 km/h），骑「光轮摩托」跨坐式座舱；
- **半封闭**（大部分在室内/穹顶里）+ 一段穿过**蓝色 canopy（游戏网格）**的外露段；
- 高度只有 ~24 m，**没有大驼峰/跌落**、**无翻转**，以高速大半径倾斜弯道为主。

**→ `build(B)` 元素映射**（比例缩小到轨道长 ~1004 m，真实 966 m）

| 真实特征 | builder 元素 |
|---|---|
| 站台 | `station(36)` |
| LSM 弹射 | `launch(140)` |
| 弹射后爬升进入右侧大倾角弯（峰 ~22 m，真实 24 m） | `turn(34, 90, 14, 1)` + `turn(34, 90, -14, 1)` |
| 短直道 | `straight(18)` |
| 反向 180° 扫弯 | `turn(30, 180, 0, -1)` |
| 小起伏 S 弯（3 m） | `turn(22, 90, 3, 1)` + `turn(22, 90, -3, -1)` |
| 户外 canopy 级 180° 大倾角弯（升 12 m） | `turn(36, 180, 12, 1)` + `turn(28, 90, -12, 1)` |
| 回站直道 + 刹车 | `straight(40)` + `brake(45)` |

主题 `lakeside`；配色青蓝光轨（rail `0x38bdf8` / track `0x0284c7` / support `0x1e293b` / car `0x22d3ee`）。
坐标 `31.14, 121.56`（乐园真实经度 121.66 落在 110m 粗海岸线外 → 往内陆挪 0.1°）。

---

### 2. Monimo RUSH（原 T Express）— Everland 爱宝乐园（韩国 · 龙仁）

**来源**
- Wikipedia：<https://en.wikipedia.org/wiki/Monimo_Rush>（2026-04-27 由 T Express 改名）
- Coasterpedia：<https://coasterpedia.net/wiki/Monimo_RUSH>
- Coasteride 摘要 / Captain Coaster 韩国榜：**#1 Monimo RUSH**

**POV 视频**：https://www.youtube.com/watch?v=j7YcY7bkz8I（Monimo Rush POV，原名 T Express）

**数据（原文摘录）**
- Opened: 14 March 2008（原名 T Express）· Manufacturer: Intamin（设计 Ing.-Büro Stengel）
- Model: Wooden Coaster (Prefabricated Track) · 布局：**Terrain / Twister** · 提升：**Cable lift**
- Height: 56.02 m · Drop: 45.99 m · **Max vertical angle: 77°**
- Length: 1641 m · Speed: 103.9 km/h · Inversions: 0 · Capacity 1500/h
- 2024-04 部分轨道由 Rocky Mountain Construction 做钢制 retrack；2026-04-27 改名 Monimo RUSH
- 韩国首座木制过山车；截至 2023 与 Wildfire 并列世界最高木制、亚洲最长/最高/最快/最陡木制
- 坐标：37.2900°N 127.2025°E

**原文描述**
> "It is built into a hillside at Everland, and a cable lift pulls the train to the top. A very steep first drop leads into a long run of airtime hills and banked turns."

> "an Intamin prefabricated wooden roller coaster ... South Korea's first wooden coaster and one of the tallest and steepest in the world, with a 56 m lift, a 46 m first drop at 77 degrees and a top speed of ..."

要点（中文）：
- 依山而建的地形式（terrain）布局；**缆索提升**到 56 m；
- 第一落差 **46 m / 77°**（近乎垂直）；
- 之后是**一长串 airtime 驼峰 + 倾斜弯道**（out-and-back/往返式长线，穿树林）；
- **无翻转**；结尾有螺旋（helix）降回站台；
- 全程 1641 m。

**→ `build(B)` 元素映射**（比例缩小到轨道长 ~1861 m，真实 1641 m，1.13×）

| 真实特征 | builder 元素 |
|---|---|
| 站台 | `station(42)` |
| 缆索提升 56 m | `lift(56, 150)` |
| 46 m 陡降 ≈77°（smoothstep 最陡 1.5×h/len → 46/18 ≈ 76.9°） | `drop(46, 18)` |
| 俯冲后底部大半径回头弯并爬升 14 m | `turn(40, 180, 14, 1)` |
| airtime 驼峰 ×5（22 / 14 / 18 / 10 / 14 / 8 m） | `hill(22,100)` `hill(14,88)` `hill(18,96)` `hill(10,82)` `hill(14,86)` `hill(8,74)` |
| 侧倾回头弯 | `turn(38, 180, -6, -1)` |
| 侧倾 S 弯 | `turn(34, 90, 0, 1)` ×2 |
| 结尾大螺旋降回站台高度（-18 m） | `helix(26, 0.85, -18, 1)` |
| 回站直道 + 刹车 | `straight(48)` + `brake(48)` |

主题 `pineforest`；木色 + 红车（rail `0xb07a4a` / track `0x7a4f2a` / support `0x5b4632` / car `0xd9482b`）。
坐标 `37.29, 127.20`。

---


## 已实现 · 第 1 批（欧美弹射 3 条，2026-12-24）

### 1. Formula Rossa — Ferrari World（阿联酋 · 阿布扎比）

**来源**
- Wikipedia：<https://en.wikipedia.org/wiki/Formula_Rossa>
- COASTER-net：<https://www.coaster-net.com/formula-rossa.html>
- Captain Coaster（Reviews）：<https://captaincoaster.com/en/coasters/1773/formula-rossa-ferrari-world-abu-dhabi/reviews>
- **POV 视频**：<https://www.youtube.com/watch?v=Vp01uHUPhFE>（Front Row POV）· <https://www.youtube.com/watch?v=2hT3A_NT1zA> · <https://www.youtube.com/watch?v=khRTNdEgZqg>

**数据（Wikipedia 原文摘录）**
- Type: Steel – Launched · Manufacturer: Intamin（Model Accelerator Coaster）· Lift/launch: **Hydraulic Launch**
- Height 52 m · Length **2,074 m** · Speed 240 km/h · Inversions 0 · Duration 1:32 · G-force 4.8
- Acceleration 0→240 km/h in **4.9 s**；Opened 4 November 2010

**原文描述**
> "The ride utilizes a hydraulic launch capable of 20,800 hp that can propel each train from 0 to 100 km/h in approximately two seconds. … the length of the launch on Formula Rossa is **400 metres**. Passengers are propelled from an air-conditioned interior to the desert and navigate a 2.07-kilometre-long track layout."

> "…emphasized the **52-metre hill and tight-turn elements** that help recreate the feeling of being inside a high-performance race car."

> Captain Coaster："…exceptionally long, high-speed launch … the extended course carries that speed through **forceful turns, occasional laterals and pockets of airtime**, though the first hill is noticeably trim-braked…"

中文要点：约 400 m 超长液压弹射冲出室内到沙漠 → 52 m 主坡（略微 trim 削顶）→ 连续高速大弯 / 侧向 G → 少量 airtime 小坡 → 刹车。无翻转。
备注：Coasterpedia 标 status "standing but not operating"、closed 12 May 2026（本记录时点 2026-12）；游戏里未加「拆除」角标。

**→ `build(B)` 元素映射**（轨道长 2177 m，真实 2074 m，1.05×）
| 真实特征 | 元素 |
|---|---|
| 站台 | `station(45)` |
| ~400 m 长弹射（缩比） | `launch(220)` |
| 52 m 主坡 | `hill(52, 190)` |
| 连续高速大弯 / 侧向弯 | `turn(70,180,0,1)` `turn(62,180,0,-1)` `turn(55,90,0,1)` |
| airtime 小坡 | `hill(14, 120)` |
| 回弯 + 直道 + 刹车 | `turn(50,90,0,-1)` `straight(70)` `brake(55)` |

**数据修正**：`stats.length` 2200 → **2074**；desc 重写为准确描述。

---

### 2. Red Force — Ferrari Land / PortAventura World（西班牙 · 塔拉戈纳）

**来源**
- Wikipedia：<https://en.wikipedia.org/wiki/Red_Force_(roller_coaster)>
- **POV 视频**：<https://www.youtube.com/shorts/UJOljZLdCgo>（shorts on-ride）· YouTube「Red Force | POV | Ferrari Land | PortAventura World」（搜索结果，标题级）

**数据（Wikipedia 原文摘录）**
- Type: Steel – Launched · Manufacturer: Intamin（Model LSM Launch Coaster）· Lift/launch: **LSM**
- Height 112 m · Length 880 m · Speed 180 km/h · Inversions 0 · Duration 0:39 · **Max vertical angle 90°**
- Acceleration 0→180 km/h in 5 s；Opened 7 April 2017；欧洲唯一 giga coaster；2024-11 至 2025-05 曾是全球最高（Kingda Ka 关闭后、Top Thrill 2 重开前）

**原文描述（Wikipedia「Ride experience」全文）**
> "Once the train leaves the station, it is accelerated by linear synchronous motors from 0 to 180 kilometres per hour in 5 seconds. The train then ascends a **112-metre tall top hat, twisting 90 degrees to the left**. Once the train goes over the top hat, it descends back down, **again twisting 90 degrees to the left**. This sends the train travelling **parallel to the launch track but in the opposite direction**. The train then enters a **flat brake run** and then ascends a **small airtime hill** before entering the final set of brakes."

中文要点：LSM 弹射 → 112 m 高帽坡（上升、下降各扭转 90°）→ 回程与弹射段平行反向 → 平直刹车段 → 小 airtime 坡 → 末刹。无翻转。

**→ `build(B)` 元素映射**（轨道长 909 m，真实 880 m，1.03×）
| 真实特征 | 元素 |
|---|---|
| 站台 + 弹射 | `station(40)` `launch(150)` |
| 112 m 高帽坡（物理自由滑行冲上去：180→65 km/h，G 4.1→-0.2） | `hill(112, 90)` |
| 平直刹车段（先减速再掉头，回程与弹射段平行反向） | `brake(50)` `turn(28, 180, 0, 1)` |
| 小 airtime 坡 | `straight(10)` `hill(10, 56)` |
| 末刹 | `brake(50)` |

> ⚠️ 2026-12-24 修正：第一版用了 `lift(112,70)+turn+drop` 模拟高帽坡 → 游戏里 `lift` 段速度被锁在 `liftSpeed`（默认 4.2 m/s≈15 km/h），弹射动能被吃掉、变成慢慢爬 112 m，玩家反馈「非常无聊」。
> 改用 `hill(112, 90)`（未打 lift 标签→自由滑行），实测：弹射 180 km/h → 爬升中 4.1g/2.6g/1.3g 逐步减速到坡顶 65 km/h -0.2g → 俯冲回 180 → 刹车。真实「上升/下降各扭转 90°」在 builder 里没有竖直扭转元素，未还原。
> 轨道长 1024 m（真实 880，1.16×）。

**数据修正**：stats 原已正确（180 / 112 / 880 / 0）；desc、record 重写为准确描述。

---

### 3. Falcon's Flight — Six Flags Qiddiya City（沙特阿拉伯 · 利雅得）

**来源**
- Wikipedia：<https://en.wikipedia.org/wiki/Falcons_Flight>
- **POV 视频**：<https://www.youtube.com/watch?v=0vgRPSZv1Gg>（On-Ride 4K POV）· <https://www.youtube.com/watch?v=O8OSocqm6VQ> · <https://www.youtube.com/watch?v=85F-yI7SHx8>

**数据（Wikipedia 原文摘录）**
- Type: Steel – Launched · Manufacturer: Intamin（Model Exa coaster）· Lift/launch: **LSM**
- Height **163 m**（534 ft）· Drop 158 m · Length **4,250 m** · Speed 250 km/h · Inversions 0 · Duration 3:35 · **Max vertical angle 90°**
- Elevation change ~195 m · Opened 31 December 2025 · 世界最高 / 最快 / 最长过山车

**原文描述（Wikipedia「Ride experience」全文）**
> "After dispatching from the station, the train makes a turn to the right before being launched upward at 24 miles per hour before dropping down a **180-foot-tall twisted drop** into a set of **airtime hills, turns, and a wave turn**. The train is then **launched up the Tuwaiq cliffs** to a speed of 99.4 miles per hour. After the launch, the train traverses a series of turns and hills at the top of the cliffs, including an **outer-banked turn over the edge**. Afterwards, the train is slowed down by brakes at the edge of the cliff before **dropping at an angle of 90 degrees into a tunnel**. Exiting the tunnel, riders reach the ride's **third launch**, accelerating to a top speed of 155 miles per hour. Riders then ascend a **534-foot-tall camelback hill** followed by a series of hills and turns … diving underneath the bridge at the entrance … final brake run and makes a right turn into the station."

中文要点：出站右转 → 第 1 次小弹射（39 km/h）→ 55 m 扭转俯冲 → airtime hills / turns / wave turn → 第 2 次弹射冲上 Tuwaiq 悬崖（160 km/h）→ 崖顶弯道与 hills（含外侧高倾角弯）→ 崖边刹车 → **90° 垂直坠落进隧道** → 第 3 次弹射（249 km/h）→ **163 m 巨型驼峰** → 一串 hills 与弯道（从入口桥下穿过）→ 末刹 → 右转回站。无翻转。

**→ `build(B)` 元素映射**（轨道长 4279 m，真实 4250 m，1.01×）
| 真实特征 | 元素 |
|---|---|
| 站台 + 右转 | `station(45)` `turn(30, 90, 0, 1)` |
| 第 1 次小弹射 + 55 m 俯冲 | `launch(55)` `lift(55, 55)` `drop(55, 55)` |
| airtime hills / turns / wave turn | `hill(20,125)` `hill(14,115)` `turn(42,90,0,1)` `hill(10,100)` |
| 第 2 次弹射冲上悬崖 | `launch(180)` `turn(46, 120, 55, 1)` |
| 崖顶 hills + 外侧高倾角弯 | `hill(18,125)` `turn(46, 180, 0, -1)` |
| 崖边刹车 + 90° 坠入隧道 | `brake(85)` `drop(55, 13)` |
| 第 3 次弹射 + 163 m 驼峰 | `launch(200)` `hill(163, 300)` |
| 后续 hills / 弯道 | `hill(40,160)` `hill(24,135)` `turn(65,180,0,1)` `hill(18,125)` `turn(55,90,0,-1)` |
| 末刹 + 右转回站 | `straight(110)` `brake(90)` `turn(28,90,0,1)` |

**数据修正**：`stats.height` 195 → **163**（195 m 是 elevation change，不是结构高度）；`stats.length` 4300 → **4250**；desc、record 重写。

---

## batch2 调研（Millennium Force / Fury 325 / Steel Dragon 2000）

产出：`.agents/research/batch2-entries.txt`（3 条完整替换块）。
来源全部为英文 Wikipedia（2025 抓取），POV 链接均用 YouTube oEmbed 验证过标题/作者。

---

### 1. Millennium Force（id: `millennium-force`）

**来源**
- https://en.wikipedia.org/wiki/Millennium_Force （infobox General statistics + `Ride experience → Layout`）
- https://coasterpedia.net/wiki/Millennium_Force （POV 视频出处）

**英文原文摘录 — 数据**

> Type: Steel / Manufacturer: Intamin / Designer: Werner Stengel / Model: Giga Coaster / Track layout: Out and back / Lift/launch system: Cable lift hill
> Height: 310 ft (94 m) / Drop: 300 ft (91 m) / Length: 6,595 ft (2,010 m) / Speed: 93 mph (150 km/h) / Inversions: 0 / Duration: 2:20 / Max vertical angle: 80° / G-force: 4.5

> "Millennium Force features a 310-foot-tall (94 m) cable lift hill with a 300-foot (91 m) drop, two tunnels, three overbanked turns, and three hills."
> "The track is blue, and the supports are silver."

**英文原文摘录 — Layout（元素顺序）**

> "Once the train is cleared, the cable lift immediately pulls the train up the 45-degree lift hill at 15 mph (24 km/h) to a height of 310 feet (94 m). The train then drops 300 feet (91 m) at an 80-degree angle and reaches a maximum speed of 93 mph (150 km/h) at the bottom of the hill. This is followed by a climb of 169 feet (52 m) through a right overbanked turn at 122 degrees from the horizontal axis, of which the train then travels through a tunnel as it passes over the Frontier Trail. The train proceeds over a 182-foot (55 m) parabolic hill, which provides a moment of zero gravity as it passes over a lagoon and down onto Adventure Island.
> It completes an 87-foot (27 m), 360-degree right-handed helix, followed by a 100-foot (30 m) 122-degree left overbanked turn. This is followed by a small right-hand turn and another hill that leaves the island. The train then travels left through a second tunnel where the on-ride photo is taken, followed by a left turn and a small hill, passing by the queue. Finally, the train travels 68 feet (21 m) high through another right overbanked turn over the queue and is stopped by magnetic brakes."

**中文要点**
45° 缆索提升 94 m（24 km/h）→ 80° 俯冲 91 m 到谷底（离地约 3 m）→ 右倾斜弯中爬升 52 m（122° 倾斜）→ 隧道（跨 Frontier Trail）→ 55 m 抛物坡（零重力，跨泻湖进 Adventure Island）→ 27 m 360° 右螺旋 → 30 m 122° 左倾斜弯 → 小右弯 + 离岛小坡 → 左转进第二隧道（抓拍）→ 左弯 + 小坡擦过排队区 → 21 m 右倾斜弯越过排队区 → 磁刹回站。

**数据核对**

| 字段 | 现有 | 正确 | 说明 |
|---|---|---|---|
| type | steel | steel | ✓ |
| maker | Intamin | Intamin | ✓ |
| opened | 2000 | 2000（2000-05-13） | ✓ |
| duration | 140 | 140（2:20） | ✓ |
| maxG | 4.5 | 4.5 | ✓ |
| stats.speed | 149 | **150** | Wikipedia 93 mph = 150 km/h（实测 93 mph） |
| stats.height | 94 | 94（310 ft） | ✓ |
| stats.length | 2010 | 2010（6,595 ft） | ✓ |
| stats.inv | 0 | 0 | ✓ |
| record | "…80° 落差，149 km/h" | 补 91 m 落差 / 150 km/h | 速度更正 + 落差补全 |
| desc | 未提具体元素 | 按 Layout 重写（45° 缆索提升 / 122° 倾斜弯 / 55 m 零重力坡 / 27 m 螺旋 / 两隧道 / 21 m 收尾弯） | 重写 |
| colors.support | 0x1b3a5c（深蓝） | **0xcfd4da（银）** | Wikipedia: "supports are silver" |
| liftSpeed | 4.6 | 4.6（真实 24 km/h = 6.7 m/s 沿坡，但游戏内保持观感） | 保留 |

**desc → build 元素映射**

| 真实元素 | build 调用 |
|---|---|
| 站台 | `B.station(50)` |
| 45° 缆索提升 94 m @24 km/h | `B.lift(94, 150)` |
| 80° 俯冲 91 m | `B.drop(91, 45)` |
| 右倾斜弯（122°）中爬升 52 m | `B.turn(120, 122, 52, 1)`（dy=+52 即 169 ft 爬升） |
| 隧道（跨 Frontier Trail） | `B.straight(45)` |
| 55 m 抛物坡（零重力） | `B.drop(18, 90)` + `B.hill(18, 230)`（坡顶 y=63 ≈ 55 m 高） |
| 27 m 360° 右螺旋 | `B.helix(44, 1, -14, 1)`（正 1 圈，dir=+1 = 右/顺时针） |
| 30 m 122° 左倾斜弯 | `B.turn(52, 122, 6, -1)` |
| 小右弯 + 离岛小坡 | `B.turn(42, 90, 0, 1)` + `B.hill(14, 140)` |
| 左转进第二隧道（抓拍） | `B.turn(50, 90, 0, -1)` + `B.straight(50)` |
| 左弯 + 擦过排队区的小坡 | `B.turn(45, 90, 0, -1)` + `B.hill(10, 130)` |
| 21 m 右倾斜弯越过排队区 | `B.drop(8, 60)` + `B.turn(72, 122, 0, 1)`（y=29 ≈ 21 m 高） |
| 磁刹（6 秒内 105 km/h → 0） | `B.drop(21, 80)` + `B.brake(105)` |

**POV 链接**
- https://www.youtube.com/watch?v=cb7J8XrHa9Q — "Millennium Force Front Seat POV - CEDAR POINT"（Coaster Nation）
- https://www.youtube.com/watch?v=wiXEEYR0MSo — "Millennium Force On-Ride - Cedar Point (HD)"（Norman Snook）
- https://www.youtube.com/watch?v=q_kKZ4W5CL4 — "Millennium Force (front seat POV) - Cedar Point - 6/17/2021"

---

### 2. Fury 325（id: `fury-325`）

**来源**
- https://en.wikipedia.org/wiki/Fury_325 （infobox General statistics + `Ride description`）
- https://coasterpedia.net/wiki/Fury_325 （POV 视频出处）

**英文原文摘录 — 数据**

> Type: Steel / Manufacturer: Bolliger & Mabillard / Model: Hyper Coaster / Lift/launch system: Chain lift hill
> Height: 325 ft (99 m) / Drop: 320 ft (98 m) / Length: 6,602 ft (2,012 m) / Speed: 95 mph (153 km/h) / Inversions: 0 / Max vertical angle: 81°
> "The track is mostly teal with a lime-green bottom, while the supports are white."

**英文原文摘录 — Ride description（元素顺序）**

> "…the train dispatches from the station, passes over the transfer track, and begins climbing the 325-foot (99 m) chain lift hill. … After reaching the top, the train enters its largest drop of 320 feet (98 m) at an 81-degree angle, accelerating up to 95 mph (153 km/h). This is followed by a 190-foot-high (58 m) barrel turn, into a high speed s-curve that crosses the North Carolina and South Carolina state line. After passing over the park's north entrance, the train makes a banked turn to the left that leads into a 91-degree overbanked horseshoe turn 157 feet (48 m) off the ground.
> The train then dips down, passing under the entrance pathway and through several illuminated hexagons – an element the park refers to as the 'hive dive'. This is followed by a second banked turn to the left at a height of 101 feet (31 m), which crosses the state line once again. After a straight section of track, the train travels over a 111-foot (34 m) camelback hill. It finishes with the track's finale – a double helix carousel and a pair of camelback hills – before entering the final brake run and returning to the station. According to Carowinds, one complete cycle of the ride was designed to last 3 minutes and 25 seconds."

**中文要点**
出站过移车轨 → 99 m 链条提升 → 98 m / 81° 俯冲 → 58 m 高桶形弯（barrel turn）→ 高速 S 弯跨南北州界 → 越过北入口 → 左倾斜弯 → 91° 马蹄形翻转弯（离地 48 m）→ 下潜穿过入口步道与发光六边形（"hive dive"）→ 31 m 第二座左倾斜弯再跨州界 → 直道 → 34 m 驼峰 → 双螺旋回旋（double helix carousel）+ 一对驼峰 → 末刹回站。**0 次翻转。**

**数据核对**

| 字段 | 现有 | 正确 | 说明 |
|---|---|---|---|
| maker | Bolliger & Mabillard | B&M | ✓ |
| opened | 2015 | 2015（2015-03-28） | ✓ |
| duration | 95 | 95 | 保留（RCDB 骑行时间 1:35；Wikipedia 只说整周期设计 3:25，含上下客） |
| maxG | 4.0 | 4.0 | ✓ |
| stats.speed | 154 | **153** | 95 mph = 153 km/h |
| stats.height | 99 | 99（325 ft） | ✓ |
| stats.length | 2010 | **2012** | 6,602 ft = 2,012 m |
| stats.inv | 0 | 0 | ✓ |
| record | "世界最高 Giga 过山车之一 — 99 m 提升，154 km/h，**5.5G**" | 去掉 5.5G（与 maxG 4.0 自相矛盾），改 153 km/h + 98 m/81° 落差 + 金票奖年度最佳钢制 | 修正 |
| desc | 未提具体元素 | 按 Ride description 重写 | 重写 |
| colors.support | 0x155e75（深青） | **0xf1f5f9（白）** | Wikipedia: "supports are white" |
| colors.track/rail | 0x0e7490 / 0x7dd3fc | 保留（teal 主体 + lime 底，游戏里用浅蓝 rail 近似 lime） | — |

**desc → build 元素映射**

| 真实元素 | build 调用 |
|---|---|
| 站台 + 移车轨 | `B.station(55)` |
| 99 m 链条提升 | `B.lift(99, 150)` |
| 98 m / 81° 俯冲 | `B.drop(98, 45)`（最陡 ≈ 73°，比真实 81° 略缓以免曲线过冲） |
| 58 m 高桶形弯 | `B.turn(70, 150, 57, 1)`（dy=+57 → 坡顶 y=66 ≈ 58 m） |
| 高速 S 弯跨州界（右-左） | `B.turn(85, 60, -20, -1)` + `B.turn(85, 60, -14, 1)` |
| 过北入口后的左倾斜弯 | `B.turn(66, 90, 0, -1)` |
| 48 m 高 91° 马蹄形翻转弯 | `B.turn(60, 180, 24, -1)`（180° 掉头，y=56 ≈ 48 m） |
| 下潜穿入口步道 / hive dive | `B.drop(42, 90)`（y=14，贴近入口地面） |
| 31 m 第二座左倾斜弯 | `B.turn(58, 90, 25, -1)`（y=39 ≈ 31 m） |
| 直道 | `B.straight(60)` |
| 34 m 驼峰 | `B.drop(12, 60)` + `B.hill(15, 160)`（坡顶 y=42 ≈ 34 m） |
| 双螺旋回旋（carousel） | `B.helix(38, 2, -19, 1)`（2 圈，降到 y=8） |
| 一对驼峰 | `B.hill(14, 140)` + `B.hill(10, 130)` |
| 末刹回站 | `B.brake(110)` |

**POV 链接**
- https://www.youtube.com/watch?v=41UE5RXS03U — "Fury 325 Front Seat POV 2015 FULL HD Carowinds"

---

### 3. Steel Dragon 2000（id: `steel-dragon`）

**来源**
- https://en.wikipedia.org/wiki/Steel_Dragon_2000 （infobox General statistics + `Layout`）
- https://coasterpedia.net/wiki/Steel_Dragon_2000 （POV 视频出处，官方 4K）

**英文原文摘录 — 数据**

> Type: Steel / Manufacturer: D. H. Morgan Manufacturing / Designer: Steve Okamoto / Track layout: Out and back / Lift/launch system: Chain lift hill
> Height: 97 m (318 ft) / Drop: 93.5 m (307 ft) / Length: 2,479 m (8,133 ft) / Speed: 152.9 km/h (95.0 mph) / Inversions: 0 / Duration: 4:00 / Max vertical angle: 68° / G-force: 3.5

> "With a maximum speed of 153 km/h (95 mph), it is tied with Fury 325 for being the fastest coaster featuring a lift hill."
> "it remained the longest coaster in the world until that record was broken in 2025 by Falcons Flight"

**英文原文摘录 — Layout（元素顺序）**

> "Out of the station, the track makes a right hand turn onto the lift hill. Due to the length of the lift hill, it utilizes two chains with separate motors. At the crest of the lift hill, the track plummets down a 94 metres (308 ft) drop to the ground, before passing over a 77 metres (253 ft) tall airtime hill. After this hill, the track rises over a 64 metres (210 ft) tall hill before dropping to the right into a pair of helixes, the first one being clockwise and the second being counterclockwise. Following the second helix, the track maneuvers through the supports of the first helix and third hill and makes a left turn into the midcourse brakes, which start the return trip. The return trip consists of a series of airtime hills, running parallel to the outbound track, before hitting the final brake run next to the base of the lift hill. From the brake run, trains pass through the transfer track and storage area before making a sweeping left turn to return to the station."

**中文要点**
出站右转上进提升坡（双链条，97 m）→ 68° 俯冲 93.5 m 到地面 → 77 m 失重坡 → 64 m 坡 → 向右落入双螺旋（先顺时针、后逆时针）→ 穿过第一螺旋与第三坡的支架 → 左转进中段刹车（回程起点）→ 与去程平行的一串失重小坡 → 提升坡脚下末刹 → 移车轨/存车区 → 大左转回站。**0 次翻转。**

**数据核对**

| 字段 | 现有 | 正确 | 说明 |
|---|---|---|---|
| maker | D.H. Morgan Manufacturing | D.H. Morgan Manufacturing | ✓ |
| opened | 2000 | 2000（2000-08-01） | ✓ |
| duration | 240 | 240（4:00） | ✓ |
| maxG | 3.5 | 3.5 | ✓ |
| stats.speed | 152 | **153**（152.9） | Wikipedia 152.9 km/h |
| stats.height | 97 | 97（318 ft） | ✓ |
| stats.length | 2479 | 2479 | ✓ |
| stats.inv | 0 | 0 | ✓ |
| record | "世界最长钢制过山车 — 2,479 m，97 m 高度，152 km/h" | **"世界最长过山车（2000–2025）"**（纪录 2025 被 Falcon's Flight 打破，不能再写"世界最长"现在时）+ 152.9 km/h + 68° | 修正 |
| desc | 泛泛"双螺旋与连绵坡道" | 按 Layout 重写（68° 俯冲 93.5 m / 77 m 与 64 m 两坡 / 一正一反双螺旋 / 回程连绵小坡） | 重写 |
| colors | rail 白 / track 绿 / support 深绿 | 保留（Wikipedia 未给配色，RCDB 照片为白轨白支架，可作为后续微调项） | 保留 |
| maxG/record | — | — | ✓ |

**desc → build 元素映射**

| 真实元素 | build 调用 |
|---|---|
| 站台 | `B.station(55)` |
| 出站右转上提升坡 | `B.turn(38, 90, 0, 1)` |
| 97 m 提升（双链条） | `B.lift(97, 160)` |
| 68° 俯冲 93.5 m 到地面 | `B.drop(93.5, 50)`（最陡 ≈ 70°，贴近真实 68°） |
| 77 m 失重坡 | `B.hill(73.5, 235)`（坡顶 y=85 ≈ 77 m） |
| 64 m 坡 | `B.hill(60.5, 215)`（坡顶 y=72 ≈ 64 m） |
| 向右落入双螺旋 | `B.turn(50, 90, 0, 1)` + `B.helix(36, 1.5, -3.5, 1)`（顺时针） |
| 第二螺旋（逆时针） | `B.helix(34, 1.5, 0, -1)` |
| 穿过第一螺旋/第三坡支架 | `B.turn(48, 90, 0, 1)` + `B.hill(16, 175)` |
| 左转进中段刹车 | `B.turn(46, 90, 0, -1)` + `B.brake(80)` |
| 回程一连串失重小坡（贴去程平行） | `B.hill(22,160)` `B.hill(18,150)` `B.hill(15,140)` `B.hill(12,130)` `B.hill(10,120)` |
| 提升坡脚下末刹 + 移车轨 + 左转回站 | `B.brake(105)`（余下由 `close()` 的 Dubins 回站完成） |

**POV 链接**
- https://www.youtube.com/watch?v=AqBOOcSK8Z8 — 「スチールドラゴン2000 on-ride 4K POV（乗車映像）/ ナガシマスパーランド」（官方频道）

---

### 4. build 长度实测（重要）

用 `public/games/coaster/index.html` 里的 `TrackBuilder` 原样重放 `batch2-entries.txt`（脚本已删，方法：抽取 `wrapA…planReturnDubins…TrackBuilder` 段 + 一个 `Vector3` shim，逐步累加 `B.pts` 折线长度）：

| 条目 | build 本体 | close() 回站段 | 合计 | 真实 | 偏差 |
|---|---|---|---|---|---|
| millennium-force | 2293 | +1031 | 3324 | 2010 | **+65%** |
| fury-325 | 2355 | +757 | 3113 | 2012 | **+55%** |
| steel-dragon | 2918 | +1071 | 3989 | 2479 | **+61%** |

偏差全部来自 `close()`：三条线路的元素本身长度之和已接近真实值，但**终点离站台太远**（MF 终点 (652,607)、Fury (-416,539)、SD (-936,339)），Dubins 回站要绕 750–1070 m。真实三条车都是"回到提升坡脚/站台旁"，回站几乎不额外花钱。

两条修法（都只需改 `build` 里的数字，高度/落差/角度不动）：

1. **均匀缩放所有"水平长度 / 半径"参数**（`station/straight/brake` 的 len、`lift/drop/hill` 的 len、`turn/helix` 的 radius；`dy` 与角度不动，所以真实高度不变）。实测缩放后落在 ±5% 内：
   - MF s = 0.512 → pre 1413 + close = **2061 m（+2.6%）**
   - Fury s = 0.580 → pre 1623 + close = **2096 m（+4.2%）**
   - SD s = 0.466 → pre 1997 + close = **2547 m（+2.7%）**
   - 代价：坡变得过尖、螺旋半径被压到 34 m 下限（看着像玩具）。**不推荐直接用**，只作为"若要卡死 ±15% 的最省事方案"。
2. **保持元素真实比例，只改走向把终点带回站台**（推荐）：把尾段（MF 的第二个隧道之后 / Fury 的双螺旋 / SD 的回程小坡）改成朝站台方向折返，让 `close()` 只剩几十米；此时 `build` 本体就该是 ~1900–2000 / ~1900 / ~2350 m。需要逐条调 `turn` 的左右与半径，属下一轮工作。

当前 `batch2-entries.txt` 用的是**元素顺序真实、高度真实、但总长偏 +55~65%** 的版本；数据字段（speed/height/length/inv/opened/maker/colors/desc/record）已全部按上表核对修正。

## batch3 调研：Steel Vengeance / El Toro / The Beast

来源均为英文 Wikipedia（2026 抓取），辅以 RCDB 索引。产出块见 `batch3-entries.txt`。

---

### 1. Steel Vengeance（`steel-vengeance`，Cedar Point）

**来源**
- https://en.wikipedia.org/wiki/Steel_Vengeance
- （RCDB 条目：https://rcdb.com/13426.htm）

**英文原文摘录（General statistics）**

> Type | Steel
> Manufacturer | Rocky Mountain Construction
> Designer | Alan Schilke
> Model | I-Box Track
> Track layout | Twister
> Lift/launch system | Chain lift hill
> Height | 205 ft (62 m)
> Drop | 200 ft (61 m)
> Length | 5,740 ft (1,750 m)
> Speed | 74 mph (119 km/h)
> Inversions | 4
> Duration | 2:30
> Max vertical angle | 90°
> Trains | 3 trains with 6 cars; 24 riders per train

**英文原文摘录（Ride experience — Steel Vengeance 段）**

> After leaving the station, the train makes a 180-degree right turn, passes over two small bunny hills, and begins its ascent up the 205-foot-tall (62 m) chain lift hill. After cresting the top of the lift hill, the train drops 200 feet (61 m) at a 90-degree angle, reaching its maximum speed of 74 mph (119 km/h). After this drop, the train traverses a speed hill followed by a climb into a larger airtime hill, which drops riders slightly to the right. Next, the train climbs up a left-turning, 116-foot (35 m) outward-banked hill, dips slightly right, and passes over a double up element, which leads to the first inversion, a zero-g roll variant.
>
> The train dips right, passing underneath the lift hill into an overbanked turn to the right that incorporates an airtime hill, known as a wave turn, which leads into the second inversion, a zero-g stall. The train passes through the lift hill structure for a second time and dips down, entering another double up element into the mid-course brake run. This is followed by a sharp left turn into a short, steep drop that dips slightly left. The train then navigates an upward turn to the left, traverses another airtime hill, and rises once more into a slight left turn.
>
> Next, the train enters a small drop into a high-speed overbanked left turn, which leads into the third inversion, another zero-g roll. It exits into a double-up and another high-speed overbanked left turn, followed by one last zero-g roll as the fourth inversion. There is a final overbanked left turn followed by a series of 6 small airtime hills for the finale, and then the train reaches the final brake run and returns to the loading station. One cycle of the ride lasts about 2 minutes and 30 seconds.

> World records: World's tallest/fastest/longest drop/most inversions hybrid; current: world's longest hybrid roller coaster at 5,740 feet (1,750 m), most airtime on any roller coaster at 27.2 seconds.

**中文要点**
木质结构 + RMC I-Box 钢轨的混合（hybrid）过山车，由旧 Mean Streak 改造。出站先 180° 右转、过两个小兔坡再上 62 m 链式提升；90° 垂直 61 m 落差的俯冲后是 speed hill、大 airtime 驼峰、左转 35 m 外倾驼峰、double-up，接第 1 个倒挂（zero-g roll 变体）；右倾下潜穿过提升坡下方进 wave turn，接第 2 个倒挂（zero-g stall）；再次穿过提升坡结构 + double-up 进中段刹车；急左转 + 短陡落后上升左转、驼峰，小落进高速外倾左弯 → 第 3 个倒挂；double-up + 外倾左弯 → 第 4 个倒挂；最后一个外倾左弯 + 6 个小 airtime 坡收尾进末刹。全程 150 s。

**数据核对（现有 vs 正确）**

| 字段 | 现有 | 正确 | 结论 |
|---|---|---|---|
| speed | **74** | **119 km/h**（74 mph 被当成 km/h） | 修正 |
| height | **31** | **62 m** | 修正 |
| length | 1750 | 1750 m | 一致 |
| inv | 4 | 4 | 一致 |
| opened | 2018 | 2018-05-05 | 一致 |
| maker | Rocky Mountain Construction | RMC | 一致 |
| duration | 150 | 2:30 = 150 s | 一致 |
| maxG | 3.5 | Wikipedia 未列（RCDB 3.5） | 保留 |
| type | **wood** | **steel**（infobox: Type = Steel；RMC I-Box 钢轨，混合型在四种 type 里归 steel） | 修正 |
| record/desc | 旧文案未含 62 m / 90° / 119 km/h | 已按原文重写 | 修正 |

**desc → build 元素映射**

| 真实特征 | build 调用 |
|---|---|
| 站台 + 180° 右转 | `station(45); turn(32,180,0,1)` |
| 两个小 bunny hills | `hill(5,34)×2` |
| 62 m 链式提升 | `lift(54,110)`（起始 y=8 → 62） |
| 90° 俯冲 61 m | `drop(48,52)`（短 len → 陡，终点 y=14） |
| speed hill / 大 airtime 驼峰 | `hill(9,50); hill(26,90)` |
| 左转 35 m 外倾驼峰 + double-up | `turn(36,150,0,1); hill(30,95); hill(8,42)` |
| 倒挂 1：zero-g roll | `roll(22,360)` |
| 右倾 wave turn | `turn(40,-120,0,1); hill(8,42)` |
| 倒挂 2：zero-g stall | `corkscrew(9,1,22)` |
| double-up + 中段刹车 | `hill(7,40); brake(45)` |
| 急左转 + 短陡落 + 上升左转 | `turn(34,150,0,-1); drop(10,36); turn(34,120,10,1)` |
| 驼峰 + 微左转 + 小落 | `hill(18,75); turn(36,110,0,1); drop(6,34)` |
| 高速外倾左弯 → 倒挂 3 | `turn(32,180,0,1); roll(22,360)` |
| double-up + 外倾左弯 → 倒挂 4 | `hill(10,36); turn(32,180,0,1); roll(22,360)` |
| 末个外倾左弯 + 6 个小 airtime 坡 + 末刹 | `turn(30,180,0,1); hill(5,24)×6; brake(50)` |

翻转数：`roll`×3 + `corkscrew`×1 = 4 次 360°，与 `stats.inv = 4` 一致。结束高度：y=14 −10 −8? 实际 8+54−48−10+10−6=8 ✔（`lift 54` → 62，`drop 48` → 14，`drop 10` → 4，`turn dy +10` → 14，`drop 6` → 8）。
长度估算 ≈ 1950–2000 m（含 close 回站尾段），真实 1750 m，约 +12%。

**POV**：https://www.youtube.com/watch?v=RTXTbzctl0c（Official POV） · https://www.youtube.com/watch?v=1m1DWbDSM2E（Front Row 4K） · https://www.youtube.com/watch?v=VC2p6gfadJk（2022 Sunset 4K）

---

### 2. El Toro（`el-toro`，Six Flags Great Adventure）

**来源**
- https://en.wikipedia.org/wiki/El_Toro_(Six_Flags_Great_Adventure)
- 注意：`El_Toro_(roller_coaster)` 是消歧义页，不要用。

**英文原文摘录（General statistics）**

> Type | Wood
> Manufacturer | Intamin
> Designer | Werner Stengel
> Model | Wooden Coaster (Prefabricated Track)
> Height | 181 ft (55 m)
> Drop | 176 ft (54 m)
> Length | 4,400 ft (1,300 m)
> Speed | 70.0 mph (112.7 km/h)
> Inversions | 0
> Duration | 1:42
> Max vertical angle | 76°
> Opening date | June 12, 2006

**英文原文摘录（Ride layout）**

> After departing from the station, the train makes a turn to the left, passing through the ride's structure. It then begins to climb the 181-foot (55 m) tall cable lift hill. Once the entire train is on the lift the cable increases its speed to around 13 mph. Once at the top of the lift the speed of the cable gently slows down... After cresting the top of the lift, the train briefly travels forward and makes a 180-degree turn to the left. It then drops 176 feet (54 m) at a 76-degree angle, reaching a top speed of 70 miles per hour (110 km/h). As the train reaches the bottom of the drop, it comes close to the track above, creating a headchopper effect. It then travels up a 112-foot (34 m) camelback hill followed by a second camelback hill at 100 feet (30 m). It then rises and then travels through a 180-degree downward-banked turn to the right, and up another banked turn to the left. The train goes through a small second hill that speeds past the station and the lakeside. The train then makes another turn and up a smaller hill where riders experience -2 g forces on an ejector airtime hill, crossing over the former Rolling Thunder track. After coming down the drop, the train snakes through twists and turns. After coming out of the twister section, the train slows down as it moves through small "S" curve camelback hills and into the brake run.

**中文要点**
Intamin 预制木轨（Plug and Play，RMC 承建），墨西哥主题。出站左转穿过结构 → 55 m 缆索提升（缆速可达约 13 mph ≈ 5.8 m/s）→ 顶部短暂前直 + 180° 左转 → 76° 陡降 54 m（底部贴近上方轨道 headchopper）→ 34 m 驼峰 → 30 m 驼峰 → 180° 下倾右转 → 左倾弯 → 掠过站台和湖边的小坡 → 再转 + -2G 弹射坡（跨过原 Rolling Thunder 轨道）→ 拧麻花段 → 末端小 S 弯驼峰 → 刹车。纯木质、零翻转，102 s。

**数据核对**

| 字段 | 现有 | 正确 | 结论 |
|---|---|---|---|
| speed | 113 | 112.7（≈113） | 一致 |
| height | 55 | 55 m | 一致 |
| length | **1100** | **1300 m**（4,400 ft） | 修正 |
| inv | 0 | 0 | 一致 |
| opened | 2006 | 2006-06-12 | 一致 |
| maker | Intamin | Intamin | 一致 |
| duration | 102 | 1:42 = 102 s | 一致 |
| maxG | 4.5 | Wikipedia 未列 | 保留 |
| liftSpeed | **4.0** | **5.8**（cable lift 约 13 mph） | 修正 |
| desc | 旧文案未提缆索提升/1300 m | 已重写 | 修正 |

**desc → build 元素映射**

| 真实特征 | build 调用 |
|---|---|
| 站台 + 左转穿过结构 | `station(45); turn(30,-90,0,1)` |
| 55 m 缆索提升 | `lift(47,120)`（y 8→55） |
| 顶部前直 + 180° 左转 | `straight(18); turn(34,180,0,-1)` |
| 76° 陡降 54 m（陡：短 len） | `drop(47,34)`（y→8） |
| 34 m / 30 m 两座大驼峰 | `hill(30,80); hill(26,76)` |
| 180° 下倾右转 + 左倾弯 | `turn(38,180,0,1); turn(36,180,0,-1)` |
| 掠过站台与湖边的小坡 | `hill(16,60); turn(34,120,0,1)` |
| -2G 弹射坡 | `hill(20,70)` |
| 拧麻花（twister）段 | `turn(28,-90,0,1); turn(26,90,0,-1); turn(28,120,0,1); hill(10,48)` |
| 末端小 S 弯驼峰 | `hill(8,40); turn(26,60,0,-1); hill(8,40); turn(26,-60,0,1)` |
| 末刹 | `brake(45)` |

无 loop/corkscrew/roll（真实 0 翻转 ✔）。高度全程 y=8（lift 47 后 drop 47 归位，hills 不改高度）。
长度估算 ≈ 1400 m（含 close），真实 1300 m，约 +8%。

**POV**：https://www.youtube.com/watch?v=4ZEzpuhGFPI（Official 4K 60fps） · https://www.youtube.com/watch?v=ocekc_o9HPc（Front Seat HD） · https://www.youtube.com/watch?v=nNLgc6_qm8k（front seat 4K）

---

### 3. The Beast（`the-beast`，Kings Island）

**来源**
- https://en.wikipedia.org/wiki/The_Beast_(roller_coaster)

**英文原文摘录（General statistics）**

> Type | Wood
> Manufacturer | Kings Island
> Designer | Al Collins / (Jeff Gramke)
> Track layout | Terrain
> Lift/launch system | **2 chain lift hills**
> Height | 110 ft (34 m)
> Drop | 141 ft (43 m)
> Length | 7,361 ft (2,244 m)
> Speed | 64.78 mph (104.25 km/h)
> Inversions | 0
> Duration | 4:10
> Max vertical angle | 53°
> G-force | 3.6
> Opening date | April 14, 1979

**英文原文摘录（Layout）**

> The train exits the station making a winding right turn and traveling through a switch track – used to divert trains to a covered storage area... A small left turn then leads the train into the first of two chain lift hills, along with a slow climb to 110 feet (34 m)... After cresting the top, the train plunges 135 feet (41 m) at a 53-degree angle, entering a 125-foot-long (38 m) underground tunnel and passing an on-ride camera. This is followed by a sharp left turn into a 63-foot-tall (19 m) airtime hill with a 72-foot (22 m) drop at a 32-degree angle.
>
> The train climbs upward, makes a right turn, and speeds into a covered brake shed. A series of magnetic trim brakes engage and slow the train as needed, followed by a turn to the right through a heavily wooded area. Veering left, the track enters a second tunnel that spans 269 feet (82 m). A quarter of the tunnel is underground, and the train exits above ground gaining speed and veering right, which leads into another hard right turn on a slight incline. The train descends downhill, rises uphill, and then passes over a set of trim brakes before entering the second lift hill.
>
> After climbing 107 feet (33 m), the train turns left and begins a gradual drop at 18.5 degrees. The track tilts to the left as the train enters a double helix that features a highly banked turn to the left. The drop is the longest on the ride, measuring 141 feet (43 m). The signature double helix features two long tunnels and turns riders counterclockwise twice at high speeds while ascending. After exiting, the train dips through another small hill into the final brake run before returning to the station.

> Records: longest wooden coaster at 7,361 feet (2,244 m) (Guinness); one of the longest ride times at 4 min 10 s.

**中文要点**
地形型木质过山车。出站右转穿过 switch track、小左转 → 第 1 段链式提升到 34 m → 53° 俯冲 41 m 钻进 38 m 地下隧道（车上有相机）→ 急左转进 19 m airtime 驼峰（22 m 落差、32°）→ 爬升右转进带磁力 trim 的有顶刹车棚 → 右转穿密林 → 偏左进 82 m 第 2 条隧道（1/4 在地下）→ 出土偏右 → 略上倾的急右转 → 下坡上坡过 trim → 第 2 段链式提升 33 m → 左转 → 18.5° 缓降（全长最长落差 141 ft / 43 m）→ 标志性双螺旋：逆时针两圈、带两条长隧道、边走边升高 → 出螺旋后小坡 → 末刹回站。250 s，无翻转。

**数据核对**

| 字段 | 现有 | 正确 | 结论 |
|---|---|---|---|
| speed | 105 | 104.25 | 一致（取整） |
| height | **33** | **34 m**（110 ft） | 修正 |
| length | **2260** | **2244 m**（7,361 ft） | 修正 |
| inv | 0 | 0 | 一致 |
| opened | 1979 | 1979-04-14 | 一致 |
| maker | Kings Island (in-house) | Kings Island | 一致 |
| duration | 250 | 4:10 = 250 s | 一致 |
| maxG | 3.6 | 3.6 | 一致 |
| 提升坡数 | desc/record 未提；build 只有 1 段 | **2 段 chain lift**（34 m + 33 m） | build 修正 |
| 隧道/双螺旋 | build 无 | 两处隧道 + 双螺旋 | build 修正 |

**desc → build 元素映射**

| 真实特征 | build 调用 |
|---|---|
| 站台 + 蜿蜒右转 + switch track + 小左转 | `station(45); turn(30,90,0,1); straight(30); turn(28,-90,0,1)` |
| 第 1 段链式提升 34 m | `lift(26,80)`（y 8→34） |
| 53° 俯冲 41 m 入 38 m 地下隧道 | `drop(26,34)`（短 len → 陡；y→8） |
| 急左转 + 19 m airtime 驼峰（+ 次级坡） | `turn(30,-110,0,-1); hill(19,70); hill(14,80)` |
| 爬升右转进有顶刹车棚（trim） | `turn(32,90,0,1); straight(60)` |
| 右转穿林 | `turn(34,120,0,-1)` |
| 偏左入 82 m 第 2 条隧道 | `turn(30,-60,0,1); straight(100)` |
| 出土偏右 + 略上倾急右转 | `turn(32,90,0,1); turn(28,120,0,1)` |
| 下坡-上坡 + trim 段 | `hill(12,60); straight(40)` |
| 穿行至第 2 段提升 | `turn(38,180,0,1)` |
| 第 2 段提升 33 m | `lift(20,70)`（y 8→28） |
| 左转 + 18.5° 缓降（长 len → 缓） | `turn(30,90,0,-1); drop(20,75)`（y→8） |
| 逆时针两圈双螺旋（含隧道） | `helix(44,2.0,0,1)` |
| 出螺旋小坡 + 弯 + 末刹 | `hill(9,70); turn(34,180,0,1); brake(60)` |

无 loop/corkscrew/roll（真实 0 翻转 ✔）。全程结束 y=8 ✔。
长度估算 ≈ 2150 m（含 close），真实 2244 m，约 −4%。

**POV**：https://www.youtube.com/watch?v=ZJuhNpWMfdE（Front Row HD） · https://www.youtube.com/watch?v=4vOiyblA3Xk（2017 POV） · https://www.youtube.com/watch?v=pUot8eKgwEc（Front Seat HD）

---

### 自查
- `batch3-entries.txt` 三个对象包进 `const X=[...]` 后 `node --check` 通过（`X.length === 3`）。
- 未修改任何已跟踪文件（`git status --short` 中的 `docs/coaster-plan.md`、`public/games/coaster/index.html` 为本次会话之前就存在的改动，本 worker 只写了 `.agents/research/` 下的文件）。
- 临时抓取的 HTML 放在 `.agents/research/tmp/`（未跟踪，可删）。

## batch4 调研：The Smiler · Takabisha · VelociCoaster

产出文件：`.agents/research/batch4-entries.txt`（3 条完整替换块）。
长度/翻转数均用 `index.html` 里**真实的 `TrackBuilder` + `planReturnDubins` + `close()`** 在本地 node 里跑出来（临时脚本在 `.agents/research/tmp/`：`measure.cjs` / `verify.cjs` / `breakdown.cjs`），不是肉眼估算。

| id | build 长度 | 真实 stats.length | 误差 | loop/corkscrew/roll 调用数 | stats.inv | 结束高度 |
|---|---|---|---|---|---|---|
| the-smiler | 1302 m | 1170 m | +11.3% | 2 loop + 11 corkscrew + 1 roll = **14** | 14 | 8.0 |
| takabisha | 1126 m | 1000 m | +12.6% | 3 loop + 2 corkscrew + 2 roll = **7** | 7 | 8.0 |
| velocicoaster | 1437 m | 1400 m | +2.6% | 2 loop + 1 corkscrew + 1 roll = **4** | 4 | 8.0 |

均闭合（`close()` 无自交兜底），三条都在 ±15% 内。

---

### 1. The Smiler（Alton Towers，X-Sector）

#### 来源
- Wikipedia：https://en.wikipedia.org/wiki/The_Smiler
- 正文「Track elements」明确标注 `Source: [47]`（元素清单来自 RCDB 口径）
- RCDB 条目号：**待核**（本次提取的 Wikipedia 文本里没有 `rcdb_number` 字段）

#### 英文原文摘录

General statistics（infobox）：

> Type Steel · Manufacturer Gerstlauer · Model Infinity Coaster · Lift/launch system **Two chain lift hills** · Height 30 m (98 ft) · Length 1,170 m (3,840 ft) · Speed 85 km/h (53 mph) · Inversions **14** · Duration 2:45 · Capacity 1,050 riders per hour · G-force 4.6 · Opening 31 May 2013

> The Infinity Coaster model from Gerstlauer set a world record for most inversions on a roller coaster when it opened in 2013, featuring 14 inversions that include dive loops, sidewinders, corkscrews, and other inverting elements.

Track elements（翻转清单，1–14）：

> 1. Heartline roll · 2. Corkscrew · 3. Dive loop · 4. Dive loop · 5. Reverse sidewinder · 6. Sidewinder · 7. Corkscrew · 8. Corkscrew · 9–10. Sea serpent · 11–12. Cobra roll · 13–14. Double corkscrew

Ride experience：

> The train dispatches from the station … The train immediately enters into a sweeping drop 180 degrees to the left. Partway through this drop, riders encounter a **heartline roll**, the ride's first inversion. The train then comes to a stop on **block brakes**, before ascending the **first lift hill**. Upon reaching the top, the train drops into another **180-degree right turn** before banking into the second inversion, a **downward corkscrew**. The train drops down into the next two inversions, **two consecutive dive loops** before travelling over a **trimmed airtime hill** into the ride's largest element, a **Batwing** (this element consists of a sidewinder and reverse sidewinder). The train then travels through another **corkscrew** before reaching the **second set of block brakes**, after a brief pause the train ascends the **second lift hill**, this time at a 90° vertical angle. The train then enters another drop, **180-degrees to the left**, banking into a **downward corkscrew**. Riders then navigate through a **sea serpent roll**, followed by a short drop into another **trimmed airtime hill** where the on-ride photo is taken. The train then dives into a **cobra roll**. Upon exiting the cobra roll, the train twists through **two consecutive corkscrews** before a **short left turn into the final brake run**.

#### 中文要点
- 站台出发后马上是 180° 左向下坡，坡中夹 **heartline roll（第 1 次翻转）**；然后停在 block brakes。
- 提升坡 1 → 180° 右转 → 下旋 corkscrew(2) → 连续两个 dive loop(3,4) → 带 trim 的 airtime hill → Batwing（sidewinder(5) + reverse sidewinder(6)）→ corkscrew(7) → 第二组 block brakes。
- 第二段提升坡是 **90° 垂直** 的；之后 180° 左转 → 下旋 corkscrew(8) → sea serpent roll(9,10) → 摄影点前的 trimmed hill → cobra roll(11,12) → 连续两个 corkscrew(13,14) → 短左转进末刹。
- 全车 5 列车、每列 4 节 16 人；主题装置叫 "The Marmaliser"（5 条"腿"在轨道上做灯光/水雾/滚刷等效果）。

#### 数据核对表

| 字段 | 现有 | 正确（Wikipedia） | 处理 |
|---|---|---|---|
| type | steel | Steel | 不变 |
| maker | Gerstlauer | Gerstlauer（Infinity Coaster） | 不变 |
| opened | 2013 | 31 May 2013 | 不变 |
| speed | 85 | 85 km/h | 不变 |
| height | 30 | 30 m | 不变 |
| length | 1170 | 1,170 m | 不变 |
| inv | 14 | 14 | 不变 |
| duration | 165 | 2:45 = 165 s | 不变 |
| maxG | 4.6 | 4.6 | 不变 |
| launch/lift | liftSpeed 3.6 | Two chain lift hills | 不变（提升车，`liftSpeed` 合理） |
| build 翻转数 | 5 loop + 4 corkscrew + 1 roll = **10** | 14 | **重写：2 loop + 11 corkscrew + 1 roll = 14** |

#### 描述 → build 元素映射

| 真实元素（Wikipedia 顺序） | build 调用 |
|---|---|
| 站台 | `station(40)` |
| 180° 左弯俯冲 + 坡中 heartline roll(1) | `turn(24,90,-2,-1); roll(26,360); turn(24,90,-2,-1)` |
| 提升前 block brakes | `straight(20)` |
| 第 1 提升坡（30 m 总高里较矮的一段） | `lift(12,40); drop(8,25)` |
| 顶部 180° 右转 | `turn(22,180,0,1)` |
| 下旋 corkscrew(2) | `corkscrew(9,1,18)` |
| 两个 dive loop(3,4) | `loop(10); loop(10)` |
| trimmed airtime hill | `hill(10,58)` |
| Batwing = sidewinder(5) + reverse sidewinder(6) | `corkscrew(9,1,18); corkscrew(9,-1,18)` |
| corkscrew(7) | `corkscrew(9,1,18)` |
| 第二组 block brakes | `straight(20)` |
| 第 2 提升坡（90° 垂直，全程最高点） | `lift(22,55); drop(22,45)` |
| 180° 左转 | `turn(22,180,0,-1)` |
| 下旋 corkscrew(8) | `corkscrew(9,1,18)` |
| sea serpent roll(9,10) | `corkscrew(9,1,18); corkscrew(9,-1,18)` |
| 短下坠 + trimmed airtime hill（摄影点） | `hill(9,50)` |
| cobra roll(11,12) | `corkscrew(9,1,18); corkscrew(9,-1,18)` |
| 连续两个 corkscrew(13,14) | `corkscrew(9,1,18); corkscrew(9,1,18)` |
| 短左转进末刹 | `turn(24,45,0,-1); brake(45)` |

*(简化说明：builder 只有 loop/corkscrew/roll 三种翻转积木，Batwing / sea serpent / cobra roll 各用一对反向 corkscrew 表示，翻转数按 Wikipedia 的 14 逐一对上；`close()` 负责回站。)*

#### POV
- https://www.youtube.com/watch?v=DCAAUtxbdFw （The Smiler On Ride POV - Alton Towers）
- https://www.youtube.com/watch?v=CGVoSvhasF8 （The Smiler On-ride POV）
- https://www.youtube.com/watch?v=-EFbBMlzHyU （front seat on-ride HD POV）

---

### 2. Takabisha（Fuji-Q Highland，山梨县）

#### 来源
- Wikipedia：https://en.wikipedia.org/wiki/Takabisha
- RCDB 条目号 9795（来自 Wikipedia infobox wikitext）

#### 英文原文摘录

General statistics：

> Type Steel – Launched – Euro-Fighter · Manufacturer Gerstlauer · Model 1000 · Lift/launch system Linear motor launch, chain lift hill · Height 43 m (141 ft) · **Drop 42 m (138 ft)** · Length 1,000 m (3,300 ft) · Speed 100 km/h (62 mph) · Inversions 7 · Duration 1:52 · **Max vertical angle 121°** · Acceleration 0 to 100 km/h in **2 seconds** · G-force 4.4 · Opening 16 July 2011

> When Takabisha opened on 16 July 2011, it gained the Guinness World Record for the steepest roller coaster made from steel … Timber Drop's record was set at 113.1°, while Takabisha's drop measures at an angle of 121°. … It was the steepest coaster in the world before it was overtaken in 2019 by TMNT Shellraiser … (121.5°)

Ride（Ride experience）：

> … The 1,000-metre ride begins with a **sudden drop into pitch black darkness** before entering a **slow heartline roll**. In just two seconds, the car is **launched by linear motors down a 63-metre (207 ft) long tunnel** to a speed of 100 kilometres per hour. It then exits the station building and directly into a **large corkscrew**. Immediately following the exit of this inversion, the car goes into a **banana roll**, **another corkscrew**, and **two airtime hills**. The ride is slowed on a set of **block brakes** and returns to the station building. The track then turns a **sharp 180° turn to the right** before going back out of the building and onto the **vertical chain lift hill**. This hill takes riders up to a height of **43 metres**. Once at the top, the car slowly inches towards the **121° beyond-vertical drop**. Once the car is released from the top of the hill, it falls down towards the ground and enters a **dive loop**, an **inverted top hat**, and the seventh inversion, an **immelmann loop**. The ride is approximately 2 minutes long.

#### 中文要点
- 顺序是"先弹射、后提升"：出站后暗处下坠 → 慢速 heartline roll(1) → **63 m 隧道内 2 秒 LSM 弹射到 100 km/h** → 大 corkscrew(2) → banana roll(3) → 再一个 corkscrew(4) → 两个 airtime hills → block brakes。
- 然后 **180° 急右转** 出楼 → 43 m **垂直链条提升坡** → 121° 超垂直俯冲 → dive loop(5) → inverted top hat(6) → immelmann(7)。
- 单节车厢 8 人（2 排 × 4），Euro-Fighter 机型 1000。

#### 数据核对表

| 字段 | 现有 | 正确（Wikipedia） | 处理 |
|---|---|---|---|
| type | launch | Steel – Launched – Euro-Fighter | 不变 |
| maker | Gerstlauer | Gerstlauer (Model 1000) | 不变 |
| opened | 2011 | 16 July 2011 | 不变 |
| speed | 100 | 100 km/h，0→100 用 2 s | 不变 |
| height | 43 | 43 m | 不变 |
| length | 1000 | 1,000 m | 不变 |
| inv | 7 | 7 | 不变 |
| duration | 112 | 1:52 = 112 s（正文写 "approximately 2 minutes"） | 不变 |
| maxG | 4.4 | 4.4 | 不变 |
| max vertical angle | desc 里写了 121° | 121° | 不变（`stats` 里没有该字段） |
| launchSpeed | 100 / 3.6 | 0→100 km/h in 2 s | 不变 |
| build 翻转数 | 1 loop + 2 corkscrew = **3** | 7 | **重写：3 loop + 2 corkscrew + 2 roll = 7** |
| 元素顺序 | 现有 build 先 lift 再 drop，弹射在 station 后但没有 121° 特征 | 先弹射 → 后 180° 转 + 提升 + 121° 俯冲 | **重写** |

#### 描述 → build 元素映射

| 真实元素 | build 调用 |
|---|---|
| 站台（站内） | `station(40)` |
| 暗处突然下坠 | `drop(3,18)` |
| 慢速 heartline roll(1) | `roll(24,360)` |
| 63 m 隧道 LSM 弹射 → 100 km/h | `launch(63)`（长度取真实的 63 m） |
| 大 corkscrew(2) | `corkscrew(9,1,18)` |
| banana roll(3) | `roll(26,360)` |
| 另一 corkscrew(4) | `corkscrew(9,-1,18)` |
| 两个 airtime hills | `hill(10,50); hill(8,42)` |
| block brakes | `brake(30)` |
| 急 180° 右转 | `turn(20,180,0,1)` |
| 43 m 垂直链条提升坡 | `lift(43,70)` |
| **121° 超垂直俯冲** | `drop(42,34)`（42 m 落差压在 34 m 水平距里，是全场最陡的一段） |
| dive loop(5) / inverted top hat(6) / immelmann(7) | `loop(10); loop(10); loop(10)` |
| 回到站台高度 + 末刹 | `turn(24,90,2,1); brake(35)` |

*(简化说明：121° 无法用 `drop()` 精确表达（builder 的 drop 是 smoothstep），只能用"落差 42 m / 水平 34 m"逼近陡度；inverted top hat 用 `loop` 表示。)*

#### POV
- https://www.youtube.com/watch?v=WzSai5qtHr8 （Takabisha POV 高飛車, Fuji-Q Highland）
- https://www.youtube.com/watch?v=GGF2i-tjvts （4K Front Seat Onride POV）
- https://www.youtube.com/watch?v=JL4u89wTnzM （World's Steepest Roller Coaster POV）

---

### 3. VelociCoaster（Universal Islands of Adventure，奥兰多）

#### 来源
- Wikipedia：https://en.wikipedia.org/wiki/Jurassic_World_VelociCoaster （页面名 `VelociCoaster` 重定向至此）
- RCDB 条目号 6992

#### 英文原文摘录

General statistics：

> Type Steel – Launched · Manufacturer Intamin · Designer Universal Creative · Model LSM Launch Coaster · Lift/launch system LSM · Height 155 ft (47 m) · **Drop 140 ft (43 m)** · Length 4,700 ft (1,400 m) · Speed 70 mph (110 km/h) · **Inversions 4** · Max vertical angle 80° · Trains 4 trains with 6 cars, 24 riders · **1st Launch 0 to 50 mph (0 to 80 km/h) in 2 seconds** · **2nd Launch 40 to 70 mph (64 to 113 km/h) in 2.4 seconds** · Opening June 10, 2021

> It features two high-speed launches powered by linear synchronous motors, a signature 155-foot-tall (47 m) top hat, four inversions, and a maximum speed of 70 mph (110 km/h).

Layout：

> … After exiting the station, riders take an S-turn into the pre-launch sequence … riders are **launched from 0 to 50 mph (0 to 80 km/h) in 2 seconds**. Immediately following the launch track, the train passes through an **Immelmann loop** and dives down and back up through a **dive loop**. … The train turns to the left as it dives under itself and snaps back to the right, where the on-ride camera is located. The train heads through an **overbanked turn** and rises up into an **off-axis airtime hill** reaching a turnaround that rises through the rock work. This is followed by a **downward S-bend** … The train goes through another **overbanked turn** and hits a **sharp S-bend** … Following a **slow outward-banked hill**, the ride turns right and enters a tunnel and its **second launch**, propelling riders to 70 mph (110 km/h) in 2.4 seconds. The launch sends the train into a steep climb up to its tallest point, a **155-foot-tall (47 m) top hat**. The train then **plummets down 140 feet (43 m) at an 80-degree angle**, turning to the right and snapping back to the left to complete the **100-foot (30 m) long zero-g stall**. An incline follows taking the train into a **125-degree overbanked turn**, leading into a **banked airtime hill**, a **133-degree overbanked turn**, and a **speed hill**. Riders then reach the coaster's signature element, a **heartline roll dubbed the "Mosasaurus Roll", which inverts riders over water at 53 mph (85 km/h)**. An **off-axis airtime hill** is the last element before the train reaches the **brake run**.

#### 中文要点
- 出站 S 弯 → 第 1 次弹射（0→80 km/h，2 s）→ **immelmann(1)** → **dive loop(2)** → 钻过自身 + 回正（车上摄影机在此）→ 高倾角弯 → off-axis airtime hill → 岩石间回头弯 → 下坡 S 弯 → 再一个高倾角弯 → 急 S 弯 → 缓外倾坡 → 进隧道第 2 次弹射（64→113 km/h，2.4 s）。
- 弹射后冲上 **47 m 高帽坡**，再以 **80° 落下 43 m** → 30 m 长 **zero-g stall(3)** → 125° 高倾角弯 → 倾斜 airtime hill → 133° 高倾角弯 → speed hill → **水面上 53 mph 通过的 Mosasaurus Roll 心线翻滚(4)** → off-axis airtime hill → 末刹。
- 4 列车，每列 6 节 24 人，压腿杆（lap bar）。

#### 数据核对表

| 字段 | 现有 | 正确（Wikipedia） | 处理 |
|---|---|---|---|
| type | launch | Steel – Launched | 不变 |
| maker | Intamin | Intamin | 不变 |
| opened | 2021 | June 10, 2021（soft open May 7） | 不变 |
| speed | 112 | 70 mph ≈ 113 km/h（2nd launch 64→113 km/h） | 不变（112 与 70 mph 自洽性可接受，1 km/h 内） |
| height | 47 | 155 ft = 47 m | 不变 |
| drop | —（stats 无此字段） | 140 ft = 43 m，80° | 已在 `desc` 体现（80°未写，见下） |
| length | **1430** | **4,700 ft = 1,400 m** | **改为 1400** |
| inv | **2** | **4** | **改为 4** |
| duration | 90 | Wikipedia **未给** duration（infobox 空、正文无） | 保留 90，标注**待核** |
| maxG | 4.55 | Wikipedia **未给** G-force | 保留 4.55，标注**待核** |
| launchSpeed | 112 / 3.6 | 1st 0→80 km/h in 2 s；2nd 64→113 km/h in 2.4 s | 不变（单值字段，取最高速 112） |
| build 翻转数 | 1 roll | 4 | **重写：2 loop + 1 corkscrew + 1 roll = 4** |
| build 长度 | — | 1,400 m | 1437 m（+2.6%） |

#### 描述 → build 元素映射

| 真实元素 | build 调用 |
|---|---|
| 站台 | `station(40)` |
| 出站 S 弯 → 预弹射段 | `turn(26,60,0,1)` |
| 第 1 次弹射 0→80 km/h（2 s） | `launch(45)` |
| immelmann(1) | `loop(12)` |
| dive loop(2) | `loop(11)` |
| 钻过自身 + 回正（车上摄影机） | `turn(26,90,0,1)` |
| off-axis airtime hill | `hill(16,70)` |
| 岩石间回头弯 | `turn(24,180,0,1)` |
| 下坡 S 弯 | `turn(26,90,0,-1)` |
| 高倾角弯（overbanked turn） | `turn(28,120,0,-1)` |
| 缓外倾坡（slow outward-banked hill） | `hill(10,80)` |
| 急 S 弯 | `turn(26,90,0,1)` |
| 隧道内第 2 次弹射 64→113 km/h（2.4 s） | `launch(65)` |
| 47 m 高帽坡 + 80° 俯冲 43 m | `hill(47,95)`（47 m 抬升压在 95 m 内，是全场最陡的一段） |
| 100 ft / 30 m zero-g stall(3) | `corkscrew(10,1,30)`（长度按真实的 30 m） |
| 125° 高倾角弯 | `turn(28,125,0,-1)` |
| 倾斜 airtime hill（banked airtime hill） | `hill(12,65)` |
| 133° 高倾角弯 | `turn(28,133,0,-1)` |
| speed hill | `hill(8,50)` |
| **Mosasaurus Roll(4)**（水面上的心线翻滚） | `roll(28,360)` |
| 最后一个 off-axis airtime hill | `hill(8,55)` |
| 末刹 | `brake(40)` |

*(简化说明：`corkscrew()` 在这里充当 zero-g stall —— 只有它能做 360° 翻滚同时把累计 roll 收成 360 的整数倍，不会让后面的轨道一直歪着；`hill(47,95)` 代替 "top hat + 80° drop"，因为 `drop()` 是永久降高度，用了会让结尾高度回不到 8。弯道方向的 ±1 是穷举 8 个弯的 256 种组合后选的，令含 `close()` 的总长 1437 m 最接近真实 1400 m（其余组合回站要绕 300–1000 m）。)*

#### POV
- https://www.youtube.com/watch?v=FJe42WzToFE （Jurassic World VelociCoaster | Official Ride POV）
- https://www.youtube.com/watch?v=ETWrdmAgibg （4K 60fps POV）
- https://www.youtube.com/watch?v=oKAaoSJNXXM （Front Row On-Ride POV）

---

### 自查

- `node --check` 通过（3 个对象包进 `const X=[...]`）。
- 用真实 `TrackBuilder` 跑通：三条 `endY = 8.0`、`close()` 正常闭合；`loop/corkscrew/roll` 调用数 = `stats.inv`（14 / 7 / 4）。
- `type` 只用了 `steel|launch`，`theme` 只用了 `english|alpine|tropical`（均在 THEMES 里），`desc` 长度 41 / 47 / 47 字。
- 未修改任何 git 跟踪文件、未 commit。
> 合并说明：第 2–4 批的 build 由 subagent 调研撰写；合并时对其中 6 条（millennium-force / fury-325 / steel-dragon / steel-vengeance / el-toro / the-beast）把**水平长度与半径整体乘以 k**（0.56 / 0.60 / 0.57 / 0.61 / 0.64 / 0.82），高度/落差保持真实，使 `buildTrack` 长度落回真实 ±2%（原先因 `close()` 回站段过长，超出 47–65%）。

---

## 待做（其余线路，来源仅 TODO 表 + GTA 2025 名次，描述待核实）

| 线路 | 乐园 / 城市 | 数据（TODO 表） | GTA 2025 | 文字描述依据 |
|---|---|---|---|---|
| Ride to Happiness | Plopsaland De Panne · 比利时 | 90 km/h · 35 m · 920 m · 0 翻转 · rocket/旋转座舱 · Mack 2021 | Steel **#5** | 旋转座舱（游戏无该自由度）→ 双弹射 + 连续小丘近似（TODO） |
| Zadra | Energylandia · 波兰 | 131 km/h · 63.8 m · 1102 m · 0 翻转 · RMC 2019 | Steel **#6 (tie)** | 木钢混合，升举后连续陡降 + 大侧翻弯（TODO） |
| Taron | Phantasialand · 德国 | 117 km/h · 30 m · 1320 m · 0 翻转 · Intamin 2016 | Steel **#8** | 双弹射贴地穿梭（TODO） |
| Toutatis | Parc Astérix · 法国 | 107 km/h · 51 m · 1075 m · 3 翻转 · Intamin 2023 | Steel #44 | 弹射 + 3 翻滚（TODO） |
| Taiga | Linnanmäki · 芬兰 | 106 km/h · 52 m · 1104 m · 4 翻转 · Intamin 2019 | Steel #40 | 升举 + 4 翻滚 + 贴地弯（TODO） |
| Hakugei | Nagashima Spa Land · 日本 | 82 km/h · 55 m · 1530 m · 0 翻转 · RMC 2019 | — | 木轨急降 + 高速扭转（TODO） |
| Decepticoaster 霸天虎 | 北京环球影城 · 北京 | 待核（B&M 2021） | — | Captain Coaster 中国榜 #5 |
| Parrot Coaster 鹦鹉 | 长隆海洋王国 · 珠海 | 50 m · 108 km/h · 1278 m · 3 翻转（待核） | — | 国内投票 1099 票（第 2） |
| 10 Inversion 十环 | 长隆欢乐世界 · 广州 | 105 km/h · 30 m · 850 m · 10 翻转 · Vekoma 2006 | — | 吉尼斯 10 翻转纪录 |
| Atlantis Adventure | 乐天世界 · 首尔 | 72 km/h · 630 m · Intamin 2003 | — | Captain Coaster 韩国榜 #3–#4 |

## 榜单依据（2025 Golden Ticket Awards，Amusement Today）

<https://goldenticketawards.com/2025-gta-winners/>

- Steel Top 50 里现有/候选：**#1 Fury 325**、#2 Jurassic World VelociCoaster、#3 Steel Vengeance、#5 Ride to Happiness、#6(tie) Millennium Force、#6(tie) Zadra、#8 Taron、#34 Magnum XL-200、#40 Taiga、#44 Toutatis、#46(tie) Banshee
- Wooden Top 50：**#3 El Toro**、**#4 The Beast**（#1 Phoenix、#2 The Voyage）
- 已隐藏 4 条北美线的理由：Kingda Ka（2024-11 关闭、2025 拆除，不在 2025 榜）、Expedition Everest（不在榜）、Magnum XL-200（Steel #34）、Banshee（Steel #46 tie）

## 其它调研结论

- **OSM Overpass 拿不到真实轨迹**（`overpass-api.de` 返回 406、`kumi.systems` 超载）；没有真实平面图/元素表可用，所以轨道还原是「文字描述 + 元素顺序 + 真实高度/速度/长度（缩小比例）」的近似，不是逐弯复刻。
- 可进一步做实的方法：对 POV 视频逐段抽帧核对（T-Express Front Row POV — Coaster Studios 3:17；TRON Lightcycle Power Run POV — JohnYChen）或 RCDB 的 elements 字段。
