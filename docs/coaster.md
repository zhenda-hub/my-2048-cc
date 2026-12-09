# 过山车 3D（`public/games/coaster/`）

给改这个游戏的人看的地图。**人看 README；这里只写「改什么去哪里」+ 踩过的坑。**

单文件 3700+ 行不是「随便堆的」：它是**有意保持单文件**（离线可双击打开、一个文件可下载、不动就零风险）。
真要拆，先看文末「为什么不拆」。

## 文件

| 文件 | 作用 |
|---|---|
| `public/games/coaster/index.html` | 全部代码（CSS + 数据 + 3D + UI），3700+ 行 |
| `public/games/coaster/vendor/three.module.min.js` | 本地 three r170（min，691KB，走 importmap） |

**three 版本不可换**：霓虹跑酷用 r128（UMD）、长征用 r160（dev ESM）、这里是 r170（min ESM）。
跑酷那份升到 r170 要改 `outputEncoding`→`outputColorSpace`，光照默认值也变了。

## 章节地图（文件内 `/* ===  x. 标题 === */` 分隔）

行号会漂，按标题搜。

| 章节 | 内容 | 常改什么 |
|---|---|---|
| CSS `0.` | `:root` 设计变量 + 单刻度 | 颜色 token、`--s` / `--fs` 刻度 |
| CSS `1.` | 世界地图启动页样式 | 品牌栏、底部洲标签 + 名录、悬浮卡 |
| CSS `2.` | 乘坐界面样式 | HUD、控制台面板、`#backlib` |
| CSS `3.` | 响应式 | 只放**布局开关**（媒体查询里不许写 px 尺寸） |
| JS `1.` | 数据层 `COASTERS`（16 条） | 加/改轨道数据、配色、天气主题 |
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

## 踩过的坑

1. **这个文件原本是 CRLF**，搬到仓库时整文件被归一成 LF → diff 看起来像全文件重写。以后改之前先确认换行符没变。
2. **悬浮卡的 CSS 是 `translate(-50%, -118%)`**，定位钳制要按 `1.18 × 高度` 算，按 `-100%` 算会让卡片从视口上沿顶出去。
3. **`#backlib` 固定右上**，宽度约 `7 × --fs`；`.topbar` / `.ride-head` 必须 `padding-right` 让出来，否则压住右上状态栏和「返回地图」。
4. **手机控制台默认收起**（宽 ≤720 或高 ≤520）：`#rideScreen.panel-off` 时面板 `translateY(130%)`、只在右下留召唤钮；HUD 同时贴底横排（47px 高），展开面板时才上移 300px。
5. **音频是三条总线**：`master 0.9 → destination`，master 下挂 `music 2.2`（和弦垫 + 铃音）和 `sfx 0.6`（风 / 轮轨 / 啸叫 / 雨 / 过轨接缝），二者互不相连。
   实测音乐峰值比音效峰值高 **9.7 dB**（规范要求 8–11）。改任何一个声音，都只接自己那条总线，**禁止直连 destination**；
   改完用 `?debug=1` 暴露的 `window.__audio` 挂 AnalyserNode 复测（fftSize 2048，20ms 采样，取峰值换算 dBFS）。
6. **媒体查询里只许放布局开关**（`display` / grid 重排 / 定位）。写 px 尺寸会让 721–900 这段没人管，是过去所有错位 bug 的来源。

## 待办（已知，未做）

- 补景点：欧洲 5 + 亚洲 3 的清单与验证步骤见 [coaster-plan.md](coaster-plan.md)

- 没有画质分档：只有一个 `isMobile` 二元开关（云 54/96、地表 1024/2048、雨雪 1400/2800 · 900/1800、dpr 1.75/2）。
- 没有 bloom（`EffectComposer + UnrealBloomPass`）。轨道灯带、车头灯、路灯已有 `emissiveIntensity` 2.6–4，接上就有明显效果；接之前必须先做画质分档。

## 为什么不拆

参考仓库 `AGENTS.md`「禁区」里对 `neon-runner.html` 的结论：**0 测试的单文件，拆分只是把风险从「一个文件」扩散到「多文件契约」**。
这里的章节头（15 个）+ 中文注释（180+ 行）已经把导航成本压下来了。
真要拆，正确顺序是**先按可测性抽纯逻辑**（轨道生成 / 数据 / 物理步进，配单测），而不是按 render / input / audio 切文件。
