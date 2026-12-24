# 过山车：补景点（欧洲 5 + 中国 4 + 韩国 2 + 日本 1）+ 北美隐藏 4

> 调研依据（来源链接 / 原文描述 / 描述 → build 元素映射）见 [coaster-research.md](coaster-research.md)。已完成的创极速光轮、Monimo RUSH 两条已记在里面。

目标：北美过山车太多（现在 10/16），改为**隐藏** 4 条而非删除；补中国、韩国线路；顺带把 TODO 里原定的欧洲 5 条补上。
选线依据：**Golden Ticket Awards 2025**（Amusement Today 主办，官网 2025 结果页，钢制 Top 50 / 木制 Top 50）+ Captain Coaster 中国/韩国榜单 + 国内「中国好玩刺激的十大过山车」投票。

## 一、北美：10 → 6（隐藏 4 条，不删数据）

做法：在 `COASTERS` 条目上加 `hidden: true`（新字段），`buildMap()` / `buildChips()` / 地图聚合统计只取 `!d.hidden` 的条目；
数据留在原处，以后想恢复只要去掉 `hidden`。地图点、底部线路胶囊、洲计数、`topstats` 的「N 条」都按可见条数走。

### 隐藏 4 条（依据：2025 GTA 不在榜 / 低名次 / 已拆除）

| id | 名称 | 依据 |
|---|---|---|
| `kingda-ka` | Kingda Ka | 2024-11 已关闭、2025 已拆除，不在 2025 GTA 榜（历史纪录可留备注） |
| `expedition-everest` | Expedition Everest | 迪士尼主题家庭过山车，不在任何 GTA Top 50 |
| `magnum-xl` | Magnum XL-200 | GTA 2025 Steel #34（名次靠后） |
| `banshee` | Banshee | GTA 2025 Steel #46（并列，名次靠后） |

### 保留 6 条（都在 GTA 2025 前列）

| 名称 | GTA 2025 名次 |
|---|---|
| Fury 325 | **Steel #1**（不能删，上一版计划曾误列删除） |
| VelociCoaster | Steel #2 |
| Steel Vengeance | Steel #3 |
| Millennium Force | Steel #6（并列） |
| El Toro | **Wooden #3** |
| The Beast | **Wooden #4** |

副作用：地图拥挤自动缓解——俄亥俄 3 个同坐标点 → 2 个（Millennium Force / Steel Vengeance）；国王岛 2 个点（The Beast / Banshee）→ 1 个（The Beast）；新泽西 2 个 → 1 个（Kingda Ka 隐藏）。

## 二、欧洲新增 5 条（全部 GTA 2025 Steel Top 50，照原 TODO 数据）

| id | 名称 | 乐园 | 国家 · 城市 | 坐标 | 速度 | 高度 | 长度 | 翻滚 | 主题 | GTA 2025 |
|---|---|---|---|---|---|---|---|---|---|---|
| `zadra` | Zadra | Energylandia | 🇵🇱 波兰 · 扎托尔 | 50.00, 19.43 | 131 | 63.8 | 1102 | 0 | `pineforest` | Steel #6 (tie) |
| `ride-to-happiness` | Ride to Happiness | Plopsaland | 🇧🇪 比利时 · 德潘讷 | 51.08, 2.57 | 90 | 35 | 920 | 0 | `lakeside` | Steel #5 |
| `taron` | Taron | Phantasialand | 🇩🇪 德国 · 布吕尔 | 50.80, 6.72 | 117 | 30 | 1320 | 0 | `deepforest` | Steel #8 |
| `toutatis` | Toutatis | Parc Astérix | 🇫🇷 法国 · 普莱利 | 49.13, 2.58 | 107 | 51 | 1075 | 3 | `autumn` | Steel #44 |
| `taiga` | Taiga | Linnanmäki | 🇫🇮 芬兰 · 赫尔辛基 | 60.19, 24.94 | 106 | 52 | 1104 | 4 | `alpine` | Steel #40 |

## 三、亚洲新增 7 条

### 中国 4 条（按国内人气投票 + Captain Coaster 中国榜）

| id | 名称 | 乐园 | 城市 | 依据 | 类型 |
|---|---|---|---|---|---|
| `10-inversion` | 十环过山车 | 长隆欢乐世界 | 广州 (23.00, 113.32) | 吉尼斯 10 翻转纪录；国内投票 514 票；原 TODO | steel |
| `tron-lightcycle` | 创极速光轮 | 上海迪士尼乐园 | 上海 (31.14, 121.66 ※需往内陆挪) | 国内人气投票 **1762 票第一** | launch |
| `decepticoaster` | 霸天虎过山车 | 北京环球影城 | 北京通州 (39.86, 116.67) | Captain Coaster 中国榜 #5 | launch |
| `parrot-coaster` | 鹦鹉过山车 | 长隆海洋王国 | 珠海 (22.10, 113.50 ※需往内陆挪) | 国内人气投票 **1099 票第二**；B&M 翼式 | steel |

可选第 5 条（待定）：**垂直过山车**（广州长隆，B&M 60m 俯冲，跑男取景地）或 **Dinoconda 过山龙**（常州恐龙园，Captain Coaster 中国榜 #1，S&S 4D）。

### 韩国 2 条

| id | 名称 | 乐园 | 城市 | 依据 | 类型 |
|---|---|---|---|---|---|
| `monimo-rush` | Monimo RUSH（原 T Express） | Everland 爱宝乐园 | 龙仁 (37.29, 127.20) | Captain Coaster 韩国榜 **#1**；⚠️ 2026 已由 T Express 改名 Monimo RUSH | wood |
| `atlantis-adventure` | Atlantis Adventure | 乐天世界 Lotte World | 首尔 (37.51, 127.10) | Captain Coaster 韩国榜 #3–#4 | launch |

可选第 3 条（待定）：**Sköll & Hati**（RMC，庆州世界 Gyeongju World，韩国榜 #2）。

### 日本 1 条（原 TODO 保留）

| id | 名称 | 乐园 | 城市 | 坐标 | 速度 | 高度 | 长度 | 翻滚 | 主题 | GTA 2025 |
|---|---|---|---|---|---|---|---|---|---|---|
| `hakugei` | Hakugei | Nagashima Spa Land | 🇯🇵 日本 · 桑名 | 35.03, 136.73 | 82 | 55 | 1530 | 0 | `japan` | 2025 世界榜前列（原 TODO 依据） |

## 汇总

| 洲 | 现在 | 隐藏 | 新增 | 之后 |
|---|---|---|---|---|
| 北美洲 | 10 | −4 | 0 | **6** |
| 欧洲 | 2 | 0 | +5 | **7** |
| 亚洲 | 4 | 0 | +7（中 4 + 韩 2 + 日 1） | **11** |
| 合计 | 16 | −4 | +12 | **24** |

## 每条要填的字段（照现有格式）

```js
{
  id, name, park, country,          // country 写「国家 · 城市」
  lat, lon, jitter,                 // 密集区用 jitter 微调，避免标记重叠
  record,                           // 一句话纪录
  opened, maker, duration, maxG,    // 档案行
  desc,                             // ≤45 字，超了会被 clamp 截断
  stats: { speed, height, length, inv },
  theme, colors: { rail, track, support, car },
  launchSpeed,                      // 弹射车才有，升举车不写
  build: (B) => { … },              // 用现有元素语言拼
  hidden: true,                     // 仅「隐藏」的 4 条北美线写；不出地图/胶囊/计数
}
```

`type` 只能用：`launch / steel / wood / invert`。`THEMES` 里已有：`pineforest / lakeside / deepforest / autumn / alpine / japan / tropical`。

轨道元素只能用现有的：`station / launch / brake / straight / lift / drop / hill / turn / helix / loop / corkscrew / roll / close`。

### 各条的轨道要点

- **Zadra**：木钢混合，升举 63.8m 后连续陡降 + 大侧翻弯，无翻滚 → `lift / drop / hill / turn(带倾角)`
- **Ride to Happiness**：旋转座舱（无该自由度）→ 双弹射 + 连续小丘近似
- **Taron**：双弹射贴地穿梭 → `launch / straight / turn(大倾角) / hill(低)`
- **Toutatis**：弹射 + 3 翻滚 → `launch / loop / corkscrew / roll`
- **Taiga**：升举 + 4 翻滚 + 贴地弯 → `lift / loop / helix / roll / hill`
- **Hakugei**：木轨急降 + 高速扭转 → `lift / drop / turn / hill`
- **十环过山车**：连续 10 翻滚 → `launch / loop ×2 / roll ×3 / corkscrew ×2`（别真堆 10 个；`stats.inv: 10` 让 HUD 说真话）
- **创极速光轮**：弹射进穹顶 + 长弯 → `station / launch / turn / hill / straight`
- **霸天虎过山车**：弹射 + 翻转 → `station / launch / hill / loop / turn`
- **鹦鹉过山车**：升举 50m + 翼式翻转 → `lift / drop / turn / roll / helix`
- **Monimo RUSH**：木轨长距离起伏 → `lift / drop / hill / hill / turn`
- **Atlantis Adventure**：弹射水滑道式 → `launch / hill / turn / brake`

## 验证（每条都要过）

1. `npm run build` + preview，点开每一条：**不报错、能跑完一趟、HUD 数值与 `stats` 一致**
2. 地图标记：只画 `!hidden` 的；逐点过 `inLand()`（陆地多边形校验，上海迪士尼 (31.14,121.66) 与珠海 (22.10,113.50) 落在粗海岸线外 → 像 Red Force 那样往内陆挪 0.1~0.3°）；欧洲 7 个、东亚 6 个挤在同一区域 → 量标记边界框无重叠，必要时加 `jitter`
3. tooltip 顶部不出界（基线：`y ≥ pad + 1.18h`）
4. 11 档视口（360…2560）：横向溢出 0
5. `npm run test:run`（78）、`npm run test:e2e` 全绿
6. 数字/文案同步：`coaster/index.html` 的 `<meta description>`、`.topstats`（「16 条传奇轨道 / 3 大洲」→「24 条」）、`src/games/registry.ts` desc、`README.md`、`docs/coaster.md`（「COASTERS（16 条）」→ 24 可见 + 4 隐藏）

## 分步提交

1. `feat(coaster): 北美 4 条改隐藏（hidden 字段 + 地图/胶囊/计数过滤）`
2. `feat(coaster): 补欧洲 5 条（Zadra / Ride to Happiness / Taron / Toutatis / Taiga）`
3. `feat(coaster): 补亚洲 7 条（中国 4 + 韩国 2 + 日本 Hakugei）`
4. `docs(coaster): 更新线路清单与数字（16→24）`
5. `docs(coaster): 删掉本计划或标已完成`

每步独立可回退，做完一步给用户看效果再下一步。

## 待拍板

- 中国第 5 条（垂直过山车 / Dinoconda 过山龙）加不加
- 韩国第 3 条（Sköll & Hati）加不加
- `kingda-ka` 隐藏后是否要在 tooltip/desc 里保留「历史纪录」说明
