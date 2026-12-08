# 过山车：补欧洲 5 + 亚洲 3

目标：把地图上最空的欧洲（现在只有英国、西班牙各 1 个）和缺中国的亚洲补上，全部取 2025 年排行榜上的真实车型。

## 新增 8 个景点

### 欧洲（5）

| id | 名称 | 乐园 | 国家 · 城市 | 坐标 | 速度 | 高度 | 长度 | 翻滚 | 主题 |
|---|---|---|---|---|---|---|---|---|---|
| `zadra` | Zadra | Energylandia | 🇵🇱 波兰 · 扎托尔 | 50.00, 19.43 | 131 | 63.8 | 1102 | 0 | `pineforest` |
| `ride-to-happiness` | Ride to Happiness | Plopsaland | 🇧🇪 比利时 · 德潘讷 | 51.08, 2.57 | 90 | 35 | 920 | 0 | `lakeside` |
| `taron` | Taron | Phantasialand | 🇩🇪 德国 · 布吕尔 | 50.80, 6.72 | 117 | 30 | 1320 | 0 | `deepforest` |
| `toutatis` | Toutatis | Parc Astérix | 🇫🇷 法国 · 普莱利 | 49.13, 2.58 | 107 | 51 | 1075 | 3 | `autumn` |
| `taiga` | Taiga | Linnanmäki | 🇫🇮 芬兰 · 赫尔辛基 | 60.19, 24.94 | 106 | 52 | 1104 | 4 | `alpine` |

选它们的理由：全部进 2025 Captain Coaster / coaster-count 欧洲前十（Zadra 世界榜第 3、Ride to Happiness 第 2）。地理上覆盖波兰 / 比利时 / 德国 / 法国 / 芬兰，欧洲不再只有英国和西班牙。

### 亚洲（3）

| id | 名称 | 乐园 | 国家 · 城市 | 坐标 | 速度 | 高度 | 长度 | 翻滚 | 主题 |
|---|---|---|---|---|---|---|---|---|---|
| `hakugei` | Hakugei | Nagashima Spa Land | 🇯🇵 日本 · 桑名 | 35.03, 136.73 | 82 | 55 | 1530 | 0 | `japan` |
| `t-express` | T Express | Everland | 🇰🇷 韩国 · 龙仁 | 37.29, 127.20 | 104 | 56 | 1641 | 0 | `pineforest` |
| `10-inversion` | 十环过山车 | 长隆欢乐世界 | 🇨🇳 中国 · 广州 | 23.00, 113.32 | 105 | 30 | 850 | 10 | `tropical` |

理由：Hakugei 是 2025 世界第 7，T Express 是木轨常年第一梯队，十环是**世界翻滚数第二**（10 次）——而且中国是全世界过山车最多的国家，现在一个都没有。

## 每条要填的字段（照现有格式）

```js
{
  id, name, park, country,          // country 写「国家 · 城市」
  lat, lon, jitter,                 // 欧洲密集区用 jitter 微调，避免标记重叠
  record,                           // 一句话纪录
  opened, maker, duration, maxG,    // 档案行
  desc,                             // ≤45 字，超了会被 clamp 截断
  stats: { speed, height, length, inv },
  theme, colors: { rail, track, support, car },
  launchSpeed,                      // 弹射车才有，升举车不写
  build: (B) => { … }               // 用现有元素语言拼
}
```

轨道元素只能用现有的：`station / launch / brake / straight / lift / drop / hill / turn / helix / loop / corkscrew / roll / close`。

### 各条的轨道要点

- **Zadra**：木钢混合，升举到 63.8m 后连续三次陡降 + 大侧翻弯，无翻滚 → `lift / drop / hill / turn(带倾角)` 组合
- **Ride to Happiness**：旋转座舱（物理里没有这个自由度）→ 用**双弹射 + 连续小丘**近似，`launch / hill / hill / turn`
- **Taron**：双弹射贴地穿梭 → `launch / straight / turn(大幅倾角) / hill(低)`
- **Toutatis**：弹射 + 3 次翻滚 → `launch / loop / corkscrew / roll`
- **Taiga**：升举 + 4 翻滚 + 贴地弯 → `lift / loop / helix / roll / hill`
- **Hakugei**：木轨急降 + 高速扭转 → `lift / drop / turn / hill`（无 loop）
- **T Express**：木轨长距离起伏 → `lift / drop / hill / hill / turn`
- **十环过山车**：连续 10 个翻滚 → `launch / loop ×2 / roll ×3 / corkscrew ×2`（不要真堆 10 个，会晕；6–7 个即可，靠 `stats.inv: 10` 让 HUD 说真话）

## 验证（每条都要过）

1. `npm run build` + preview，点开每一条：**不报错、能跑完一趟、HUD 数值与 `stats` 一致**
2. 地图标记：欧洲 6 个、亚洲 5 个挤在同一区域 → 截图量 16→24 个标记的**边界框是否有重叠**，必要时加 `jitter`
3. tooltip 顶部不出界（基线：`y ≥ pad + 1.18h`）
4. 11 档视口（360…2560）：横向溢出 0
5. `npm run test:run`（78）、`npm run test:e2e`（8）全绿
6. 音频：新车型不改声音，不用复测

## 顺带修正两条现有数据（未列入本次范围）

- `kingda-ka`：2024-11 已关闭、2025 拆除 → 改成「历史纪录」或直接移出地图
- `falcons-flight` 的 `name` 现在写的是 `Falcon`，全名应为 `Falcon's Flight`

## 分步提交

1. `feat(coaster): 补欧洲 5 条（Zadra / Ride to Happiness / Taron / Toutatis / Taiga）`
2. `feat(coaster): 补亚洲 3 条（Hakugei / T Express / 十环过山车）`
3. `docs(coaster): 景点清单表（国家 / 乐园 / 纪录）`

每步独立可回退，做完一步给你看效果再下一步。
