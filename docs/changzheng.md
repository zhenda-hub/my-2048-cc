# 长征 3D · 道具与机制

`public/games/changzheng/`（`index.html` + `game.js` + `vendor/three.module.js`，本地 three，断网可玩）。
25000 里、240 里/日峰值，`LI_PER_SEC = 59.52`。

## 一条命

撞到障碍直接结算。**唯一的容错是斗笠护盾**，所以护盾的语义很关键。

## 道具表

`PICKS`（权重合计 1000，`rollPick()` 按权重抽）：

| 道具 | 档位 | 权重 | 出现率 | 效果 |
|---|---|---|---|---|
| 红星 ⭐ | 初级 | 520 | 52% | +1 星（**收集物，不是道具**，不计入 `tierGot`） |
| 草鞋 👟 | 中级 | 220 | 22% | 6 秒疾行（`S.shoeT = 6`） |
| 军号 📯 | 中级 | 200 | 20% | 10 秒吸附红星（`S.hornT = 10`） |
| 斗笠 🎩 | 高级 | 60 | **6%** | **永久护盾，只挡一次**（`S.hat = true`） |

- 抽样验证：20 万次得 52.17 / 21.99 / 19.89 / **5.95**
- `S.tierGot[0..2]` 只统计草鞋 / 军号 / 斗笠（初 / 中 / 高），红星不算
- 生成：`pickAccum > 1.7 - 0.45 * diff` 秒刷一串；**斗笠和军号单件刷**，红星和草鞋整串 3~5 颗（45% 概率走高弧 `baseY` 1.0→2.9）
- 手感调参只动 `PICKS` 的 `weight`，别在这里加硬编码

## 护盾（斗笠）

- 拾取 → `S.hat = true`，一直持有，**不随时间消失**
- 撞第一次 → `S.hat = false`，人不死、提示「斗笠 · 挡下一击」
- 撞第二次 → 结算
- 已有护盾时再吃到 → 只提示「已有护盾」，不叠加、不续时

> 曾经的错误实现：`hatT` 倒计时 + 到期前**无限次**免死。护盾是"一次性容错"，不是"无敌 20 秒"。

## 军号吸附（只吸红星，不吸道具）

一条命设计下军号偏辅助，所以只对红星生效 —— **不要顺手把道具也吸过来**，那会让稀有道具变成必得。

每帧（`收集物：推进 / 军号吸附 / 拾取` 段）：

1. `p.d -= worldSpeed * dt`（所有收集物一起后退）
2. **锁定**：`p.type === 'star' && S.hornT > 0` 且前方 `p.d < 16`、横向 `|roadX - S.xRoad| < 5.8`、高度 `|baseY - (S.y+0.9)| < 3.4` → `p.magnet = true`
3. **收敛**：`p.d += (0 - p.d) * k`（等于抵消滚动）、`mesh.x/y` 朝玩家世界坐标收敛，`k = min(1, dt*11)`
4. **拾取**：扫掠窗口（`prevD > -1.2 && p.d < 1.2`）+ 横向/纵向阈值；被吸的用 1.05 贴身球
5. **回收**：`p.d < -14`

### 三个坐标系坑（都踩过，都曾导致"吸附有时不灵"）

| 坑 | 说明 |
|---|---|
| **`S.xRoad` 是道路坐标** | `S.xRoad = S.x - curveAtPlayer`。`mesh.position.x` 是**世界**坐标。直接相减差一个 `curveAtPlayer`（实测 11.66）→ 判定几乎从不成立 |
| **吸附目标要用 `S.x`** | 世界坐标才是玩家真实位置；写 `S.xRoad` 会飞向错误位置 |
| **`MAG_SIDE` 必须 > 车道间距 5.2** | 曾经写 4.6，**对面车道的红星永远吸不到** |

验证：`?debug=1` 后看 `__game.pickPool.filter(o => o.magnet)`，被吸中的 `mesh.position.z` 与 `x - S.x` 都应逐帧收敛到 0。

## 终点（将台堡 25000 里）

冲线后不再有障碍和道具，画面停在门楼前：

- `S.arrived = true` 一次性置位：清空 `obPool` / `pickPool`，停止生成（`!S.arrived` 门控）
- `hit()` 直接 return，冲线后不可能死
- `pace` 收到 0.45，像"走到会师门下"，而不是高速上被结算
- 最后一道门楼（`gates[13]`）**钉在正前方 11 单位、opacity 1**，作为结束画面
- 3.6 秒后 `endGame()`

> 坑：清场时 `p.mesh` 可能是 null（池槽的 mesh 懒创建），必须 `if (p.mesh)`，否则 `update()` 抛异常会把后面的 `endGame()` 整个截断 —— 表现为"到终点永远不结算"。

## 增益特效

吃道具后贴在人形 `soldier` 上的 `FX`（`buildBuffFx()`）：

| 特效 | 形态 |
|---|---|
| `FX.shield` | 金色半透明球罩（拉长 0.95×1.5×0.95）+ 一道旋转腰环，随 `S.hat` 显隐 |
| `FX.horn` | 腰部两道金环反向旋转 + 缩放脉动 |
| `FX.shoe` | 3 道身后速度残影（`PlaneGeometry`）+ 2 团脚下扬尘（`TEX.blob` sprite），透明度错相交错 |

> 草鞋最初做的是"地环 + 气浪"，被否了（丑）→ 换成残影 + 扬尘。改视觉先看这条。

## 调参入口

| 想改 | 改哪里 |
|---|---|
| 道具频率 / 稀有度 | `PICKS[*].weight`（合计 1000） |
| 刷新的疏密 | `pickAccum > 1.7 - 0.45 * diff` |
| 军号范围 | `MAG_RANGE` / `MAG_SIDE` / `MAG_UP` / `MAG_PULL` |
| 持续时间 | `S.shoeT = 6` / `S.hornT = 10`（拾取处） |
| 免死 | `S.hat`（布尔，别改回倒计时） |

## 验证方式

```bash
node --input-type=module --check < public/games/changzheng/game.js   # 语法（public/ 里 vue-tsc 管不到）
npm run build
```

页面带 `?debug=1` 暴露 `window.__game = { S, MILESTONES, ZONES, curveX, LI_TOTAL, SPEED_MAX, DAYS, M_PER_LI, pickPool, FX }`：

```js
__game.S.god = true;            // 无敌，方便测收集
__game.S.forcePick = 'star';    // 只刷某一种道具
__game.S.hornT = 999;           // 常驻军号
__game.S.stars / __game.S.tierGot / __game.S.hat
```

**量数据用 CDP，不要靠猜**：掉帧场景下按「每 1000 里吸到几颗」比较，不要按墙钟秒数 ——
主循环 `dt = Math.min(0.05, clock.getDelta())` 有钳制，CPU 降速时游戏内时间会变慢，秒数对比是错的。
