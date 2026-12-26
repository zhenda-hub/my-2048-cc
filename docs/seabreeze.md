# 海风湾游乐园 3D（`public/games/seabreeze/`）

第三人称 3D 海滨游乐园自由漫游。**HUD 元素清单、提醒栈定位算法与桌面 / 触屏差异对照见 [seabreeze-hud.md](seabreeze-hud.md)（本文件旧章节里桌面底部提示条 / `#lockhint` / `layoutTouchTop` 等描述已过时，以该文件为准）。**独立页面、整页打开（入口是 `public/games/seabreeze/index.html`，`kind: 'iframe'`，自带 `#backlib` 返回游戏库）。**全园免费**：没有币/票/付费系统，所有设施、气球、小吃、沙滩饮料站的咖啡 / 鲜榨果汁直接互动即可（`game.coins / tickets` 仅为兼容旧自检 API 保留恒 0）。**吃吃喝喝没有任何增益**（不加速、不跳更高）：咖啡和果汁买完会摆到沙滩休憩区的小桌上，配着两张躺椅慢慢享用。

## 节日外观

默认（无参数）入口就是圣诞版。右上角第二行「🎄 节日」按钮（或外接键盘 J）随时装上 / 卸下；也可加 `?festival=default` 回原版、`?festival=christmas` 直进圣诞版。切换不刷新页面，卸下即恢复原版风格。不读写存档或本地偏好。N 仍切换黄昏、夜晚和正午，乘坐中也能换装。

圣诞版有迎宾花环、雪松、星灯、礼盒和飘雪。触屏 240 粒、桌面 600 粒，潜水和系统「减少动态效果」时隐藏。沙滩与离岛使用材质副本，按水面波高和陆地高度覆盖露沙，不改变地形或海床。首次手势后播放 24 秒原创循环圆舞曲，园内演出降至原增益的 16%，卸载即复原。M 控制全局静音。乐曲与演出进 music，环境声与动作音进 sfx，再汇入 master 和原有潜水低通。

扩展时在 `js/festivals/` 新建单文件，在 `index.js` 的 registry 登记一行 id、label、load（本地动态导入）。包导出同步 install，参数含独立 group、isTouch、登记私有可释放资源的 own 和登记撤销回调的 onCleanup。可返回 update(dt, cameraPosition, night, noon, dive) 和 uninstall。相机坐标只读，勿注册碰撞或另起帧循环。可选导出 palette（dusk、noon、night 各含六个 THREE.Color，见 christmas.js）、hud（本页 CSS 变量，键省略双横线）、sand（配置沙面副本）和 music（由已解锁的 AudioContext 生成循环 AudioBuffer）。不要释放共享贴图。

调试可用 `await __park.setFestival('christmas')`、`await __park.setFestival('default')`，以 `__park.festivalId` 为准。未知 id 回原版，加载失败保留当前外观，连续请求以最后一次为准。回归测试见 `e2e/seabreeze-festival.e2e.ts`。

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` | HUD 结构（品牌 / 时段 / 设施胶囊与介绍卡 / 提示条 / toast 文案池 / 小地图 / 键盘提示 / 触屏控件 / 旋转引导 / 帮助 / 加载） |
| `css/style.css` | 单刻度响应式 HUD（全部尺寸走 `--s`） |
| `js/main.js` | 渲染器、输入（键盘 + 鼠标 + 触屏）、交互状态机、第三人称相机、HUD、`window.__park` 调试 API |
| `js/character.js` | 程序化人物、移动/跳跃/坐姿、长椅坐姿与躺椅躺姿（`setResting / endResting`，`restBlend / lieBlend`）；`inp.mf/ms` 支持摇杆模拟量 |
| `js/dog.js` | 程序化宠物犬：造型、跟随 / 待命 / 坐下 / 瞬移、腿 / 尾巴 / 耳朵动画；`__park.dog` 调试字段 |
| `js/sea.js` | L1 海面元素：浮标 / 帆船 / 小渔船 / 巡航快艇 / 海鸥 / 码头救生圈与护舷 / **地图边界缆绳**（西侧 WORLD 边界木桩绳索 + 摩托艇 ARENA 海区红白浮筒围栏）；`waveY()` 与海面着色器同公式；`__park.sea` 调试字段（原 9 组「远岛 / 礁石」远景岛影、24 个岸边白色泡沫圈均已删除） |
| `js/islands.js` | 四座可登小岛的主题化布置（`buildIslands(ctx)`，`sea.js` 在沙穹之后调用，全部合批进 `B` 静态几何）：草坪贴合 `islandH()`、凉亭 / 观鸟台 / 灯塔亭 / 花棚、真实休息点（`pushRestPoint`）、石板 / 木板小径、棕榈、花坛、路灯（夜亮）、双语岛名牌、救生圈、彩旗、礁石；`__park.islandFeatures` 暴露各岛设施坐标 |
| `js/jetski.js` | L2 可驾驶水上载具（摩托艇 ×3 + 帆船 / 快艇 / 小艇 各 1，`BOAT_VARIANTS` 按船型区分手感）：造型、驾驶物理、边界 / 障碍反弹、尾迹、追尾相机、下船落点；`rides.jetskiFleet`（3 艘摩托艇）/ `rides.waterFleet`（全部 6 艘） |
| `js/vehicles.js` | 两个租车点（南：前庭西侧 `bike1..3 / moto1..2`；北：观景台步道旁 `nbike1..3 / nmoto1`，共 9 辆）：低多边形造型、地面驾驶物理、`col.resolve` 碰撞 / 水边 / 园区边界阻挡、追尾相机、上下车落点、停车区静态装饰、两处租车点设施与地图标记 `RENTAL_MARKS`；`__park.vehicles / vehicleZones` |
| `js/park.js` `rides.js` `npc.js` `environment.js` `world.js` `textures.js` `audio.js` | 场景 / 设施 / 游客 / 环境 / 碰撞 / 贴图 / 程序化音频（`npc.js` 的 152 个游客路线在加载时按 `col` 碰撞体 + 干地重算，见「游客 NPC 寻路遵守障碍 / 水域」） |
| `js/riders.js` | 设施 NPC 同乘（`createRideRiders({scene, rides})`）：10 个 InstancedMesh 共用全部乘员（+10 draw call，约 +2.3 万三角面），乘员绑定到 `ride.riderMounts` 的座位锚点（挂在车厢 / 轿厢 / 摆臂 / 座舱 / 船体上，随设施运动学走），只做装饰、不碰撞不参与互动；`__park.rideNpcs` / `__park.rides.<id>.riders` 调试接口 |
| `js/swimfx.js` | 游泳水面特效：固定池涟漪环（14）+ 水花水滴（InstancedMesh 24）+ 潜水气泡（InstancedMesh 24），`createSwimFx(scene)` → `{ ripple, splash, bubble, update, counts }`，`__park.swimFx` 暴露计数 |
| `js/reef.js` | 水下生态：静态珊瑚 / 海葵 / 海星 / 贝壳 / 砗磲 / 海胆 / 礁石并入 `ctx.B`（0 额外 draw call）+ 鱼群（1 个 InstancedMesh 168 条、12 群、靠近受惊散开）+ 随浪摇摆海草（InstancedMesh 220 片）+ 漂浮水母（InstancedMesh 16 只，夜间微光）；`__park.reef / reefFish() / reefSchool()` |
| `js/fishing.js` | 钓鱼：鱼竿 / 鱼线 / 浮标 / 跃出水面的渔获模型 + 抛竿→等待→咬钩→收线→渔获状态机与 10 种鱼图鉴（`FISH_SPECIES`、`rollSpecies()`）；`__park.fishing` 调试接口 |
| `js/fountain.js` | 海风喷泉水景（`createFountain(scene)` → `{ group, update, sample, ... }`；水柱/叠水水幕/抛物线水弧/水滴/水雾/涟漪着色器/夜间辉光与 2 盏点光，由 `main.js` 每帧 `fountain.update(dt, elapsed, night, show.visual)` 驱动，`__park.fountain` 暴露；灯光秀期间 `uShow/uTint` 染色提亮，level 0 精确还原） |
| `js/show.js` | 夜间灯光秀（`createLightShow({scene, fx, rides, onChange})`）：72 s / 120 BPM 循环，摩天轮轮缘灯（挂在 `rides.ferris.wheel` 上的 1 个 additive Points）、主街串灯追逐（`fx.bulbs` 上 1 个 Points）、海滨舞台 4 束追光 + 2 盏 SpotLight + 灯带 Points、灯塔光束加速/变色；`__park.show` 暴露 |
| `js/parade.js` | 巡游队伍（`createParade({scene, onStart, onStop})`）：10 个行走角色（7 个 InstancedMesh 身体部件 + 旗/气球/鼓/帽子/球/指挥棒道具）+ 1 辆合并顶点色花车（+旋转星徽与灯点），闭合 Catmull-Rom 路线 357 m；`__park.parade` 暴露 |

## 操作

**桌面（键鼠）**

| 输入 | 动作 |
|---|---|
| `W A S D` / 方向键 | 相对镜头方向移动 |
| `Shift` | 奔跑（6.6 m/s，步行 3 m/s）；游泳时加速游（2.0 → 3.6 m/s） |
| `Space` | 跳跃；游泳时切换 下潜 / 上浮（氧气约 20 s，耗尽自动上浮） |
| `E` | 互动；钓鱼时 抛竿 / 收线；游泳时靠近岸边上岸 |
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
| `E` | 互动：乘坐 / 下车、领气球 / 吃小吃、沙滩饮料站买咖啡或果汁（饮品摆到沙滩休憩区小桌）、巡航时退出（骑摩托艇时再按 `E` 下艇回沙滩）；两个租车点靠近自行车 / 摩托车按 `E` 上车、骑行中再按 `E` 下车（车停在原地）；长椅坐下休息 / 沙滩躺椅躺下休息，休息中再按 E 起身 |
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
- 右下动作键：`跑`（点按切换，再点取消）、`跳`、`互动`（乘坐/下车/领气球吃小吃/饮料站买咖啡果汁（摆到沙滩休憩区小桌）/退出巡航/坐下休息/躺下休息/起身）。有可互动目标时 `互动` 键金色脉冲、提示条也可直接点（触屏提示条在屏幕上方只显示约 3 秒，见「手机端提醒挪到顶部 + 3 秒自动消失」）。
- 长椅 / 躺椅：靠近长椅或沙滩躺椅点「互动」坐下 / 躺下休息（全部沙滩躺椅都可躺），再点「互动」、按跳或推摇杆起身；休息时仍可拖动画面转视角看天。
  - **「跑」= 常跑开关**：开启后**只要摇杆有前进输入**（`fwd > 0.1`，轻推即可，不必推到底）就以 6.6 m/s 奔跑，不再乘摇杆幅度；再点回到步行。开启态按钮加 `.on`（芥末黄高亮 + 外圈光晕）且 `aria-pressed="true"`，首次开启 toast「已开启奔跑：摇杆向前推一点就全速跑，再点一次取消」（取消 toast「已取消奔跑」）。
  - 推到底自动奔跑（`joy.mag > 0.97` → `inp.run = true`）保留，与 `跑` 开关叠加；摇杆向后 / 不动时不触发奔跑（后退仍是步行 3 m/s，静止 0）；键盘 `Shift` 逻辑不受影响。
  - 旧实现的两个问题（用户反馈「跑按钮点不点都没啥用」）：① `character.js` 的 `targetSpeed = Math.min(1, dl) * speed` 把奔跑速度也乘了摇杆幅度——`mag 0.5` 时开跑只有 3.3 m/s（开/关 3.3 vs 1.5），且 `runBlend` 以 `speed > 4.2` 判定，根本看不到奔跑动画；② 多数人推摇杆本来就会推到底，`mag > 0.97` 已经自动 6.6 m/s，再点「跑」完全没变化。现在步行/奔跑都用 `speedScale`：奔跑恒为 1（6.6 m/s），步行模拟量映射 `clamp((mag − 0.12) / 0.38, 0, 1)`（`mag 0.5 → 3.0`、`mag 0.3 → 1.42`），键盘仍是满速。
- 小地图：右侧一枚缩放切换按钮（44px，1× 显示 `+`、放大态显示 `−`，见「紧凑布局 + 单按钮切换」）或双指捏合在两档间切换（角落小地图 ↔ 自带侧边栏的大地图）；「目的地」按钮 / 轻点地图标记 / 侧边栏列表开始导航，导航条箭头指路并显示实时距离。触屏 1× 布局仍是 `目的地 | + − | 导航条` 一行；桌面专属的 `地图 F` 按钮与 `kbd` 提示在 `body.touch` 下隐藏（`.map-bar` 用 `display: contents`，`+ −` 与目的地按钮仍绝对定位在 `.minimap-wrap` 上，位置与改版前逐像素一致）。
- 右上按钮：时段 / 巡航 / 声音 / 说明 / 清屏 / 全屏（触屏下隐藏 `kbd` 键位与 fps，并排成 2×4 紧凑网格）；清屏按钮本身是开关（清屏后原地变「显示界面」）。「全屏」按钮（`#btn-fullscreen`）进入 / 退出全屏，见下节「手机浏览器全屏」；「清屏」按钮见「清屏按钮（截图模式）」一节。
- 小地图：角落小地图**右侧边缘紧贴着一枚圆形缩放切换按钮**（44px，距地图面板外框 0.3`--s`，像地图自带的缩放控件；1× 显示 `+`、放大后在大地图左下显示 `−`）；点它或双指捏合在两档间切换（角落小地图 ↔ 自带侧边栏列表的大地图）。触屏 1× **不显示「目的地」按钮**（`#mm-list-btn` 收成 0×0 + 透明 + `visibility:hidden` + `pointer-events:none`，仍留在 DOM 里供浏览器翻译；键盘 L 在触屏 1× 直接 no-op，`toggleDestList(true)` 也拒绝打开，#mm-list 弹窗只属于桌面）：目的地入口改为**轻点地图标记直接导航**，或点 `+ / 捏合 / F` 放大到大地图后用侧边栏列表。导航条 `#nav-hud` 在触屏 1× 只显示方向箭头 + 剩余距离（不显示地名，宽 10.2`--s`、高 3.3`--s`，见末尾「手机端导航条精简」），排在缩放胶囊右边、与小地图垂直居中，整条可点取消；屏幕宽 ≤560px（窄竖屏）时改排到小地图下方。桌面专属的 `地图 F` 按钮与 `kbd` 提示在 `body.touch` 下隐藏（`.map-bar` 用 `display: contents`）。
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
- **内容**（`index.html`）：顶部 `.help-lead` 说明「全部免费 + 之后按 H 或点右上 ? 说明再打开、Esc 关闭」；`.help-touch`（`body.touch` 显示）覆盖左下摇杆（推满奔跑）/ 右侧拖动（乘坐环视）/ 跑 / 跳 / 互动 / 长椅·躺椅（点「互动」坐下 / 躺下，再点「互动」、按跳或推摇杆起身）/ 提示条可点（屏幕上方约 3 秒自动消失）/ 设施介绍名称胶囊（首次接近在屏幕上方显示设施名、不可点击、自动收起；轻点场景设施打开介绍卡）/ 小地图（右侧紧贴的 + / − 胶囊与双指捏合两档切换、轻点地图标记或大地图侧边栏列表导航、导航条）/ 右上按钮 / 清屏（点「▣ 清屏」隐藏全部界面，清屏时仍可拖动转视角；点右下角「显示界面」按钮或外接键盘 U 恢复，点画面本身不恢复）/ 全屏（点「⛶ 全屏」进入、全屏后变「⤢ 退出」，Esc/返回也能退出；点「开始游玩」关闭说明时自动请求一次全屏，桌面端同样如此，iPhone 用分享→添加到主屏幕）/ 横屏提示 / 外接键盘 F·L·↑↓·Enter·Esc；`.help-keys`（桌面显示）覆盖 WASD·方向键 / Shift（含铁板鱿鱼加速）/ Space / 鼠标左键·拖动（按住左键拖动转视角 + 乘坐环视，无指针锁定）/ 滚轮 / E（所有游乐设施免费可玩：摩天轮、过山车、跳楼机、大摆锤、旋转木马、碰碰车、摆渡船；气球、小吃、饮料站咖啡 / 果汁免费（饮品摆到旁边沙滩休憩区小桌）；长椅 / 躺椅：按 E 坐下 / 躺下休息，再按 E、Space 或移动键起身）/ 设施介绍名称胶囊（不可点）与点击场景设施查看 / 小地图按钮栏与悬停高亮 / F / L / ↑↓ Home End / Enter / Esc / N / C / M / R / H。两段都提到「H 或右上 ? 说明可再次打开」。
- **布局**：`.help-card` 是纵向 flex 列（`max-height: 88dvh; overflow: hidden`），内容在 `.help-scroll` 里独立滚动（`overflow-y:auto; touch-action: pan-y; overscroll-behavior: contain`），底部 `.help-foot` 固定不滚，「开始游玩」`#help-close` 在所有视口都留在卡片内且在视口内（触屏 `min-height: 3.9--s` ≥ 44px）；卡片宽 `min(44--s, 94vw)`，各视口无横向溢出。

## 响应式刻度

- 唯一刻度：`:root { --s: clamp(11.3px, 1.9vmin, 16px); --fs: calc(var(--s) * 1.5) }`。
  实测：手机横屏（vmin 375–412）= 11.3px，平板 1024×768 = 14.6px，1180×820 = 15.6px，桌面 1080p / 2K 封顶 16px。
- HUD 的 `font-size / padding / gap / 圆角 / 小地图 / 摇杆 / 按钮` 全部 `calc(var(--s) * n)`；CSS 里除发丝线（1–3px 边框）、阴影、`clamp` 端点外不写死 px。
- 触屏最小触摸目标 44px：`.btns button` 和 `#help-close` 的 `min-height: calc(var(--s) * 3.9)`，摇杆 11.5`--s`，动作键 4.2 / 4.8 / 5.8`--s`。
- 媒体查询只做布局开关：`@media (max-width: 900px)` 隐藏键盘提示；`@media (max-height: 520px)` 在触屏上隐藏时段 chip；`@media (orientation: portrait)` 显示横屏引导；`@media (min-width: 900px) and (min-height: 600px)`（触屏 = 平板横屏 1024×768 / 1180×820 / 1366×1024）把 `body.touch` 的 `--ctl-lift` 设为 `calc(var(--s) * 4.8)`，摇杆 / 动作键的 `bottom` 都加 `var(--ctl-lift)`（手机 `:root` 默认 `0px`，位置不变）。
- 安全区：`viewport-fit=cover` + `env(safe-area-inset-*)` 用在 `#backlib`、小地图、chiprow、topright、摇杆、动作键、提示条、toast 上；触屏顶部提醒栈（`--pr-drop` / `--toast-drop` / `--tip-drop` / `--jw-drop`）同样以 `env(safe-area-inset-top)` 为基准。
- 手势：`html, body { overscroll-behavior: none }`，`#scene / #joy / .tbtn { touch-action: none }`，帮助弹窗 `touch-action: pan-y` 仍可滚动。

### 触屏布局（`body.touch` 覆盖，不改尺寸只挪位置）

| 区域 | 桌面 | 触屏横屏 |
|---|---|---|
| 品牌 block | 左上 | 隐藏（让给返回入口 + 小地图） |
| 小地图 | 左下（下方按钮栏 `目的地 L / 地图 F / 缩放切换 + ↔ −`） | **左上**（返回入口下方；legend 隐藏；**右侧紧贴一枚缩放切换按钮（+ / −），无「目的地」按钮**，导航条排在按钮右边；导航条只显示箭头 + 距离） |
| 移动 | 键盘 | **左下** 虚拟摇杆（平板横屏整体抬高 4.8`--s`，距底 ≈ 12.5% 视高） |
| 视角 | 鼠标 | 画面拖动（灵敏度 ×1.6） |
| 动作 | `Shift / Space / E` | **右下** 跑 / 跳 / 互动（平板横屏同样抬高 4.8`--s`，距底 ≈ 12.2% 视高） |
| 时段 / 巡航 / 声音 / 说明 | 右上（带 `kbd`） | 右上（无 `kbd`，44px 高） |
| 提示条 | 底部 `[E] …`（常驻） | **顶部居中深色胶囊**（不带 `[E]`，可直接点；每次出现只显示 3 秒后淡出，见「手机端提醒挪到顶部 + 3 秒自动消失」） |
| toast | 底部居中偏上 | **顶部居中**（提示条下方，避开顶栏；按各自时长自动消失） |

## 验证（改完必做）

`public/games/*` 是静态资源，`vue-tsc` 管不到；改完至少跑：

```bash
npm run check:games
npm run build
```

然后用 Playwright（本机 Chrome，`hasTouch: true` 模拟手机/平板）或 CDP 量数据，**不要靠看截图猜**：

1. 视口覆盖：手机横屏 844×390 / 667×375 / 732×412、平板 1024×768 / 1180×820、桌面 1440×900 / 1920×1080 / 2560×1440、竖屏 390×844。
2. 量 `documentElement.scrollWidth - clientWidth === 0`；HUD 各块 `getBoundingClientRect()` 都在视口内且互不重叠（joystick × minimap、joystick × actions、chiprow × topright、minimap × backlib、桌面 prompt × actions、触屏 prompt / toast × 顶栏各块、胶囊 / 抽屉 × 其余 HUD 等）。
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

**P0b（合并 main 后的补充，BE 返工）**：
- 合并 main（3608833，含 BC/BD/BF/BG：帆船/快艇/小艇、摆渡船新航线、巡游指挥棒、跳板白杆等）时只 `index.html` 有冲突：保留 P0 的 `carousel / pendulum / jetski` 的长短双版，并补上 main 新增的 `sailboat / speedboat / dinghy` 短版（「帆船启航！推摇杆前进 · 点「互动」靠岸下船」等）与 `ferry` 新文案「海风号启航 · 环岛观光线」、摩托艇帮助条目的新船说明 + 「屏幕左上方（小地图右侧）」预警位置。
- **巡游开始提醒**：`parade-start` 之前没有触屏短版，长句在窄屏被挤成 2–3 行、宽到贴到屏幕中部；补上 `.toast-short`「巡游开始啦！」后：844×390 落在顶栏空档正中 366.2,10.2–477.8,44.4（中心 7.0%）、667×375 与 732×412 落在左侧带 188.8,41.3–300.4,75.5（中心 15.6% / 14.2%）、1024×768 在 chiprow 下 440.2,52.6–583.8,96.2（中心 9.7%），时长 3000ms；桌面仍是底部 494,641–946,689 的完整句（3400ms、short 隐藏）。`show-stop` 短版：844 188.8,41.3–456.8,75.5（15.0%）、667 188.9,41.3–329.1,110.6（20.2%）、732 188.9,41.3–394.1,93（16.3%）、1024 339.3,118.8–684.7,162.4（18.3%）。顺带给 `show-stop` / `cruise` / `dive-on` / `ride-busy` 补触屏短版，`fs-unsupported` 触屏短版再缩到 19 字（667 左侧带 3 行内能放下）。
- 调试钩子：`__park.debugToast(key, ms, vars)`（走正式 `toast()` 路径），验证脚本 `.agents/p0b-verify.mjs` 用它对**全部 60+ 个 toast 模板**在 844×390 / 667×375 / 732×412 / 1024×768 逐一断言：中心高度 <35%、与顶栏 / 其它提醒零重叠、≤2 条且第二条底 ≤0.32 视高；桌面 `parade-start` 仍是底部完整句（short 隐藏）。 结果 **P0B ALL PASS**（pageerror / console error 0）；截图 `.agents/shots/p0b-after-parade-start-{844x390,667x375,732x412,1024x768}.png`、`p0b-after-show-start-*`、`p0b-after-prompt-parade-*`、`p0b-after-desktop-parade.png`。桌面专用键 `bumper / bike-start / moto-start` 触屏不走（调用处已按 `isTouch` 分流），不在断言内。

## 小地图缩放 + 侧边栏说明

- **放大的是显示区域（面板尺寸）**，不是固定小方块里放大内容：`.minimap-wrap` 上设 CSS 变量 `--mz`，`#minimap` 的 CSS 宽高 = `calc(var(--s) * var(--map-k) * var(--mz))`（`--map-k`：桌面 12.6 / 触屏 9.8），面板盒子随内容撑开；`width/height` 与面板 `left/top` 有 150–180ms 过渡（双指捏合时 `body.map-pinching` 关掉过渡）。
- 倍率只有两档：`1×`（角落小地图）和 `mapZoomMax()`：
  - 高度上限 `vh * 0.9` 减面板 padding/border；宽度上限 `vw * 0.94` 再减侧边栏 17`--s` + flex gap 0.7`--s` + 分隔线 padding 0.7`--s` + 1px；取较小值 ÷ 1× 画布宽，上限 6×。桌面 1440×900 约 3.9×（786px）、平板 1024×768 约 4.7×（669px）、手机 844×390 约 3.0×（333px）、667×375 约 2.9×（320px）。
  `setMapZoom(z)` 以 `(1+max)/2` 为界吸附到两档；`+` 直接到最大、`−` 直接回最小，到档后按钮 `disabled`；滚轮上/下、双指张开/捏合也只是在两档间切换（捏合按相邻两次距离比 ±12% 触发）；`resize` 重新吸附。
- **放大时的侧边栏** `.map-side`（默认 `display:none`，`.zoomed` 时显示，左侧有 1px 分隔线）：宽度 17`--s`，高度 = 地图画布高度（`height: calc(var(--s) * var(--map-k) * var(--mz))`，否则列表会把面板撑成长条并跑到屏幕外——踩过）。结构：标题 + 图例 → **设施信息卡**（未选时提示，选中后显示名称/英文名/描述/实时距离/「关闭」按钮）→ **设施列表**（按 游乐设施 / 地标 / 服务 / 摊位 分组，由 `ctx.facilities` 动态生成（含海风饮料站、沙滩休憩区、3 艘海风摩托艇），`overflow-y:auto` 内部滚动，右侧显示距离）。
- **步行导航（`js/mapnav.js`）**：
  - `mapnav.js` 是纯函数模块（不依赖 DOM/Three，可 Node 直接 import）：`mapXY / mapToClient / clientToBacking / clientToMapWorld` 投影；`buildRoute(px,pz,tx,tz)` 在人工步道图（主街 / 喷泉环 / 步道 / 栈道 / 沙滩 / 码头 / 机械区环路 + 各设施入口）上 Dijkstra 寻路；`buildNavTargets(facilities, interactables)` 生成导航目标（去掉 `zone` 远景地标；有互动锚点的设施用锚点作终点，其余用手工入口 `NAV_OVERRIDES`；饮料站 `drinks → (56.8, 16)`、休憩区 `rest → (63.8, 5)` 为手工入口；3 艘摩托艇各自一个目标）。
  - 选中方式：点大地图/小地图上的设施标记（`hitTestMapTarget`，22 CSS px 内取最近）、桌面 1× 点小地图下方「目的地」按钮（或 `L`）弹出 `#mm-list` 列表、或放大后点侧边栏列表项（两套列表共用 `navTargets`，都调 `selectDestination(id)` / `toggleDestination(id)`）。**触屏 1× 不提供 `#mm-list` 弹窗**（没有「目的地」按钮；目的地从放大后的侧边栏列表或直接点地图标记进入，外接键盘 `L` 在触屏 1× 为 no-op，放大态仍聚焦侧栏第一行）。再点已选中的侧边栏项、`#nav-cancel ×`、`#map-nav-clear`（结束导航）都会取消。
  - 导航条 `#nav-hud`（桌面：箭头 + 名称 + 距离 + ×；触屏：只有箭头 + 距离 + ×，名称由 CSS 隐藏，见「手机端导航条精简」）：1× 时在桌面浮在小地图上方、触屏排在缩放胶囊右侧并与小地图垂直居中（`left: calc(100% + 5.25--s)` 相对 `.minimap-stage`）；放大后浮在大地图顶部居中。**箭头指向**：不用最近的图节点（它在玩家走过节点后还在身后，会导致箭头来回指——踩过），而是 `lookaheadPoint()` 沿「玩家 → 路点」折线取前方 6m 处作为目标（`nav.nextX/nextZ`）；`trimRouteFrom()` 先把在玩家身后、绕路才经过的前导节点剪掉；方位相对**真实相机视线**（`camera.getWorldDirection` 的水平分量，不是 `cam.yaw`），右向量 = `(-fz, fx)`，`atan2(R·V, F·V)` 得 0° 正前、+90° 向右（顺时针，匹配 CSS `rotate()`）。`updateNav()` 在 10Hz HUD tick 里跑：每 0.9s 或离开上次起点 2.5m 重算 `buildRoute`，剪掉 2.2m 内已走过的路点，步行模式下进入 `arriveR` 自动 `completeNav()`（toast「已到达」）。
  - 绘制：`drawMinimap` 在玩家与路点/终点间画金色实线折线（深色描边 + `#f2b84b`，宽 6.8/12.8 × `k`），目标设施点加脉冲描边、终点画珊瑚色圆点 + 脉冲环；**只有导航激活时才有动画**。
  - 侧边栏信息卡与导航共用 `nav.target`：放大时显示所选设施的英文名 / 描述 / 实时距离 /「结束导航」。
- 地图画布保持纯图形：底图只画区域/道路/地标色点，**不写任何汉字**（`drawParkMap` 的 `dot()` 只画圆、不画字；地标名在侧边栏），**不画游客点**（`drawMinimap` 无 crowd dots）和**树木提示点**（`drawParkMap` 已删 trees hint），避免小地图显得乱。
- 小地图上**不画可互动的脉冲光圈**（曾在 `ctx.interactables` 处画过 7 个一直扩散的黄圈，用户反馈太乱已删）；图例只留 设施 / 摊位 / 地标，互动提示由世界里的 `#prompt` 和 `互动` 键负责。
- 交互：`#minimap` 设 `pointer-events:auto; touch-action:none`，`wheel` 阻止冒泡（不带动镜头缩放）；Pointer Events 跟踪多指与位移，单指轻点（位移 <10px 且未捏合）用于点选标记。放大时缩放按钮挪到地图左下角（`.minimap-wrap.zoomed .map-zoom-ctl`，距左/下 0.6`--s`），远离右侧侧边栏；放大时「目的地」弹窗按钮和 `#mm-list` 隐藏（侧边栏列表接替）。**触屏 1× 布局**：`.minimap-wrap` 左上（`--map-k: 9.8`）；`#mm-list-btn` 隐藏成 0×0（`opacity:0; visibility:hidden; pointer-events:none`，不用 `display:none`，翻译仍能读到「目的地」文本），`#mm-list` 弹窗在触屏 1× 永不可见（CSS 用 `body.touch .minimap-wrap:not(.zoomed) .mm-list` 兜底 + JS `toggleDestList` / `mapListShortcut` 拒绝打开）；`.map-zoom-ctl` 绝对定位在 `.minimap-wrap` 右外侧 `left: calc(100% + 0.3--s)`、`top: 0.55--s`（与地图画布顶对齐）。**AP 组返工后**这里只剩一枚圆形切换按钮 `#map-zoom-toggle`（见「紧凑布局 + 单按钮切换」；下面这段是当时两枚按钮的历史记录）。导航条 `.mm-nav` 相对 `.minimap-stage` 定位在 `left: calc(100% + 5.25--s)`（= 0.55 padding + 0.3 间距 + 3.9 胶囊宽 + 0.5 间距）、`top: 50%; transform: translateY(-50%)`，宽 20`--s`，与小地图垂直居中。实测 844×390 / 667×375 / 568×320（`--s` 11.3px）：按钮距面板外框 3.4px（0.30`--s`）、按钮 44.1×44.1px，胶囊底 y=147.0；导航条 (190.8, 86.4, 226×51.7)；568×320 下胶囊底与欢迎 toast 顶（150.7）仍留 3.7px，摇杆顶 169.7。1024×768（`--s` 14.59px）：按钮 56.9px、间距 4.4px（0.30`--s`）。屏幕宽 ≤560px（窄竖屏）时导航条改排到小地图下方（`transform: none`；避免右溢出），缩放胶囊仍在右侧。导航条/侧边栏的距离拆成「数字值节点 + 静态 m 单位」。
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
  - `#prompt-text`：41 个 `.pr-i` 模板（balloon / snack / coffee / juice / ferris / coaster / drop / carousel / ferry / pendulum / bumper / jetski / jetski2 / jetski3 + 触屏 / 桌面乘坐 + 巡航 + `bench` 坐下休息 / `lounge` 躺下休息 / `rest-up` 起身 / dog 三条 / `swim-ashore` 上岸 / `fish-cast` `fish-reel` `fish-bite` 钓鱼 + 租车点 `bike1..bike3 / moto1 / moto2 / nbike1..nbike3 / nmoto1` 与骑行中 `bike-desk / moto-desk / bike-touch / moto-touch`）；**触屏乘坐模板 `ride-touch` 是静态短句「点「互动」下车」（不再带设施名，避免白色长条遮挡）**，桌面 `ride-desk` 仍用独立的 `.pr-name` 值节点，只在设施变化时写入。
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
- **过山车双环支撑（低层环不再被柱子挡）**：`coaster` 的 1.75 圈螺旋（s ≈ 170…304，长 379.75m 中的 134m）是**两圈同心圆**：圆心 (-64, -70)、半径 r ≈ 12m，上一圈（y 12.24→8.37）正下方 4.0m 就是下一圈（y 8.25→4.81）；「两个环」就是这两圈。旧支撑按「每 6.2m 一根地面柱」生成，**上圈的 9 根地面柱（s=177.6 / 183.8 / 190.0 / 196.2 / 202.4 / 208.6 / 214.8 / 221.0 / 227.2，坐标 (-72.60,-62.75)…(-65.40,-81.87)）直接穿过下层环的轨道中心线**（穿插量最深 1.34m，柱轴与下层轨中心线水平距离 0.03–0.47m），另有 s=171.4 那根距下层轨 1.52m（净空仅 0.18m）、s=165.2 那根的红色柱箍贴着上圈回头段（s≈240，水平仅 1.11m）。**改法**（`rides.js` 支撑循环，常量 `HELIX_C {x:-64,z:-70}` / `HELIX_INNER {s0:166,s1:232,setIn:4.8,skipS:165.2}`）：上圈位于下层环上方的 10 根支撑（s=171.4…227.2）改成**环内柱**——立柱沿半径向圆心收进 4.8m（r≈7.2m，落在两圈中间的空地），柱顶（`top-0.05`，即轨道中心 y-0.80）伸一根 0.26×0.26 的**水平悬臂梁**到轨道脊管（梁顶嵌入脊管 0.25m），柱脚 X 撑缩到半径向 ±1.6/±0.9（脚垫 0.8×0.35，都在环内，不碰下层环自己的柱/撑/脚垫）；s=165.2 那根整体去掉（离上圈回头段太近）；**下层环 13 根地面柱保持原样**。碰撞体同步：`col.addCircle` 从轨道点改到**实际柱脚**（仍是 r 0.5、tag `coaster-support`，总数 55→54，`__park.col` 实测新柱脚与园内其它碰撞体重叠 0 处、环心半径 11m 内无其它碰撞体）。**净空实测**（轨道每 0.1m 采样 × 柱/柱箍/脚垫/X 撑/悬臂梁逐点，车体包络取横向 ±1.0m、轨下 0.95m、轨上 2.2m = 坐姿乘客头顶 + 余量）：下层环最小净空 **-1.34m（改前，9 根柱穿插）→ +0.969m（改后，全部为正，最小处在 s≈245.5 的悬臂梁底面到下层轨列车顶）**；悬臂梁底面到下层轨中心 y 差 ≈ 3.2m（净空 ≥0.8m），新柱/梁之间最近 0.62m（改前上/下两套地面柱之间还有 -0.27m 互穿）；上/下层轨本身 4.0m 垂直间距不变。`__park.rides.coaster.board()` 全程 33.6s 跑完无报错。注：出口段（s≈306）追踪相机贴到 s=221 悬臂梁（-0.02m，视觉上一闪），以及 s≈327 相机贴旧柱 #19（-0.13m，改前就有）属相机无碰撞的既有现象，不是轨道穿插。**检查脚本**（留在 `.agents/tools/`，未入库）：`check_lower.mjs before|after`（下层环净空）、`check_coaster.mjs`、`member_pairs.mjs`（支撑互穿）、`cam_check_after.mjs`（追踪相机）；**截图**（`.agents/shots/`，1440×900 headless Chrome）：`seabreeze-coaster-helix-{overview,side,front,north,top,inside,low_close,lowpass,lowpass_inside}-{before,after}.png`（overview 里改前能看到柱子穿过下环轨道，lowpass_inside 是车厢经过低层环时从环心拍的）。
- **过山车顶棚结构修复（白色横柱不再悬空、两块蓝色屋面板不再交叉）**：站台顶棚在 `rides.js` 的 `station, roof, queue` 块（x −119.75…−94.25、z 约 −38.6…−30.6）。**改前两个 bug**：① 两块 `roofTeal` 屋面板（25.5×0.16×4.9，中心 z −35.75 / −33.45、y 7.25）的 `rx` 符号写反（+0.33 / −0.33），两个坡面都朝中间下倾成「中间低、两头高」的倒 V：z −35.794…−33.406（**2.388m**）两板互相穿插，截面重叠 **0.0418 m²**（×25.5m ≈ 1.07 m³），屋脊处顶面只有 y **6.94**（两端反而 8.12）。② 白色横柱（`steelWhite` 25.5×0.16×0.3，原 y 8.05、z −34.6，当屋脊压顶）下方 z −34.6 处屋面顶 6.94 → **悬空 1.029m**，两端 x −119.75 / −94.25 也没有任何构件接着；同时 4 根 `steelDark` 前柱（x −117.5 / −110 / −102.5 / −95.5，z −30.6）从 y **2.45** 起（离地悬空 2.45m），3 根 `steelDark` 纵梁（x −117.5 / −106 / −94.5，z −39…−30.6）有两根对不上立柱（x −106 无柱、x −94.5 与柱 x −95.5 差 1.0m），后端 z −39 也无支撑。**改法**：① 框架改为 4 榀 × 2 排 `steelDark` 立柱（`FRAME_X = [-117.5, -110, -102.5, -95.5]`，z −30.6 前柱 + z −38.75 后柱，均从地面 y 0 到 6.45＝纵梁中线），4 根纵梁（0.2×0.24，顶 y 6.57，z −38.75…−30.6）与立柱同 x，两端正好落在前后柱中心；`stuccoNavy` 正立面招牌/灯泡仍挂在梁前端（z −30.66…−30.44 嵌入梁端 0.06m）。② 屋面改成真正的人字双坡：两块 `roofTeal` 25.5×0.16×**4.123**，中心 z **−36.576 / −32.624**、y **7.314**，`rx` 改为 **−0.33 / +0.33**（屋脊 z −34.6、顶面 y 8.058；檐口底面落在梁顶 y 6.57 上，间隙 0）；两坡在坡底内棱（z −34.6、y 7.906）相接、互不穿插（截面重叠 **0 m²**、z 间隙 0；顶面留 0.104m 小 V 缝）。③ 白色脊梁材质/尺寸不变，y 改 **8.09**（底 8.01）压在两条屋脊边上，底面到坡面 **−0.014m**（嵌入 1.4cm，无悬空），x 跨度与屋面板一致。④ 碰撞体不变：8 个 `station` 碰撞圆与站台 `addBox` 原样，前柱位置/半径未动；后柱在站台碰撞盒内无需新增。**实测**（`__park.scene` 的 `static:*` 合并网格逐三角形取样，脚本 `.agents/tools/coaster-roof-verify.mjs`）：改后 4 根纵梁 / 8 根立柱，柱底 y 全 0、柱顶 6.45，纵梁端点到立柱中心最大偏移 **0**；檐口底 6.57 vs 梁顶 6.57（间隙 **0**）；白梁底 8.01 vs 其下屋面顶 8.024（**−0.014**，接触）；两坡截面重叠 **0 m²**；屋面 x −119.75…−94.25、z −38.552…−30.648，纵梁 z −38.75…−30.6（前后檐都在梁上）。页面 `pageerror` 0、`staticTris 340,348`、`drawCalls 367`。**截图**（1440×900 headless Chrome，`.agents/shots/`）：`seabreeze-coaster-roof-{before,after}-{front,front-close,side-east,side-west,top,quarter,ridge-close,underside,west-end}.png`。未动：AJ 改的低层环内柱/悬臂梁、站台行走面与碰撞体、轨道/列车/互动点（−104, −28.4）、出口台阶、围栏与入口拱门。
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

- 桌面 1× 小地图控件（布局不变）：`<div class="map-bar">` 包住 `#mm-list-btn`（`目的地` + `kbd L`）、`#map-open-btn`（`地图` + `kbd F`，`aria-keyshortcuts="F"`）、`.map-zoom-ctl`（`+ −`，桌面为行内圆形按钮，宽高 2.5`--s`）；`.minimap-cap` 在按钮栏下方。放大态 `.minimap-wrap.zoomed .map-bar { display: contents }`，两个文字按钮隐藏，`.map-zoom-ctl` 绝对定位到 `.minimap-wrap` 左下（`left/bottom: 1.3--s` = 0.7`--s` padding + 0.6`--s` inset，与改版前在画布左下角的位置一致）。触屏 `body.touch .map-bar { display: contents }`：1× 时 `#mm-list-btn` 隐藏成 0×0、`#map-open-btn` `display:none`，`.map-zoom-ctl` 相对 `.minimap-wrap` 定位在右侧（`left: calc(100% + 0.3--s); top: 0.55--s`）；**AP 组返工后**只是单枚圆形切换按钮，见「紧凑布局 + 单按钮切换」；放大态 `.minimap-wrap.zoomed .map-zoom-ctl` 规则（更高优先级）把它放回地图内左下角，圆形按钮样式不变。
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
- 摆渡船互动点不变：(144,20) `nearest='ferry'`、提示「登上「海风号」出海」、`pos.y=1.33`；导航 `pier` 目标仍 5 段航点（72.8m）。`rides.js` 未改（`inter.y` 仍是 1.2，判定容差 1.6，不影响交互）。

## 摆渡船跳板：白杆 + 跳板/浮桥可行走（`world.js` `FERRY_DOCK` · `rides.js` · `npc.js` · `main.js`，BG 组两轮，2026-12）

### 1. 「坡上的白色杆子」

白色杆子是浮桥跳板（x≈144，栈桥东端 z 23.2→25，下到浮桥 `(144,25.6)`）两侧的 `steelWhite` 扶手（`rides.js` ferry 泊位那 7 行 `B.rod`）。根因是两处数值各写各的：

- 旧跳板 `B.box('planks', 1.6, 0.08, 2.8, 144, 1.32, 24.0, 0, 0.42, 0)` 顶面实际是 (z 22.74, y 1.93) → (z 25.29, y 0.79)：上端比桥面（顶面 1.33、边 z 23.2）高 0.60m 并压进桥面 0.46m，下端悬在浮桥面（0.64）上方 0.15m。
- 扶手是按「另一套跳板位置」写的：上端立柱整根埋在跳板里；斜扶手斜率 0.27/m 比跳板 0.45/m 缓，**从跳板面里穿出来**（交点 z≈23.49）；下端 y=1.75 的横杆横跨 1.6m 走道（「门框」），两根立柱下端悬在跳板上方 0.25m、离浮桥面 0.48m；同对横杆还重复画了两遍。

改法：跳板顶面 (z 23.2, y 1.33) → (z 24.95, y 0.64)（与桥面齐平、下端落在浮桥板面）；扶手改成两侧各一榀：立柱在 x=143.28 / 144.72（板边内侧 8cm）的 z 23.34 / 24.81 处**立在跳板面上**（底嵌 0.03），顶横杆 0.95m、中横杆 0.52×0.95，都与跳板同坡；走道中间无横杆。

### 2. 「从板上走下去直接掉水里」

白杆修好后跳板/浮桥仍只是视觉结构：`walkH` 只到栈桥 z≤23（桥面 1.33），跳板与浮桥（板面可见 y 0.64）上没有地面 → 玩家迈过 z=23 就 `walkH = -3.3`（海水）直接触发游泳。

改法（几何与行走面共用一组数）：

- `world.js` 新增导出 `FERRY_DOCK = { x: 144, halfW: 0.8, gz0: 23.2, gy0: 1.33, gz1: 24.95, gy1: 0.64, px0: 139.5, px1: 148.5, pz0: 24.6, pz1: 26.6, py: 0.64 }` + `isOnFerryDock(x, z)`；`rides.js` 的浮桥、跳板、扶手全部读它来建，`walkH` 的码头段也读它。
- `walkH`（栈桥段之后、海岛之前）：跳板 `|x−144| ≤ 0.8 && z ∈ (23, 24.95]` → `1.33 + (0.64−1.33)·clamp((z−23.2)/1.75, 0, 1)`（z 23→23.2 保持 1.33，和栈桥段 z=23 处连续）；浮桥 `x 139.5..148.5, z 24.6..26.6` → `0.64`。跳板先判（最后 35cm 跳板压在浮桥上方，仍按坡面高度）。`waterDepth` = 0 → 不触发游泳；`isDeepWater` 不会命中；从跳板侧面（|x−144|>0.8）或浮桥边缘（x<139.5 / x>148.5 / z>26.6）走出去仍是深水（落海游泳，合理）。
- `main.js` `zoneName`：`coastI < −3` 的「环岛外海」判定加 `&& !isOnFerryDock(x, z)` → 站跳板/浮桥时区域名是「海风码头 · 栈桥」。
- `npc.js`：三位候船 NPC 从 `(142.0 / 143.3 / 144.6, 21.3)`（正好堵在跳板口）挪到西半侧 `(139.6 / 140.85 / 142.1, 21.3)`，让 `(144,20)` 登船点 → 跳板口的走道空出来。
- 没动：浮桥/护舷/系缆柱、摆渡船泊位 `(144,29)` 与 `ROUTE`、登船互动点 `(144,20) r3.4`、`isOnPier`（`vehicles.js` 的 `isWaterAt` 不变，自行车/摩托仍上不了浮桥）、摩托艇 `hitBox(139.5..148.5, 24.4..26.9,'dock')`、栈桥几何与 `walkH` 栈桥段。

验收（Playwright headless Chrome 1440×900 + 844×390，脚本 `.agents/bg/verify.mjs` + `.agents/bg/verify2.mjs`（gitignored），**全 PASS、pageerror / console error 0**；截图 `.agents/shots/`）：

- 白杆（`steelWhite` 泊位区 384 个三角面）：顶点 y − 跳板面最小 −0.044（立柱底嵌入），穿板 0；|x−144| 最小 0.685（走道中心全空）；最远 z 24.84、浮桥端上方悬空 0；立柱底 1.245 / 0.665 对板面 1.275 / 0.695。
- 跳板射线剖面（x=144）：z 22.4–23.2 恒 1.33 → 23.4→24.8 单调 1.251→0.699 → z 25.0–26.0 恒 0.64。
- `walkH`：`(144,23.0)=1.33`、`(144,23.2)=1.33`、`(144,24.2)≈1.0`、`(144,24.95)=0.64`、`(144,25.6)=0.64`、`(144,26.6)=0.64`；`(144,26.7)/(143.15,24)/(144.85,24)/(139.4,25.6)` 均 < −0.35（水深 > 0.95）；`isOnFerryDock` 跳板/浮桥 true、栈桥靠 `isOnPier`、浮桥外 false；区域名 跳板/浮桥 =「海风码头 · 栈桥」、浮桥外 =「环岛外海」。
- 真实按键走（`W`）：`(130,20)` 沿栈桥走到 `(144,20)` 全程 `onGround`、y 1.33、不游泳、`nearest='ferry'` / 提示「登上「海风号」出海」；从 `(144,21.6)` 朝 +z 一直按 `W` 下跳板到浮桥 `(144,26.0~26.5)`：全程 `onGround=true`、`swimming=false`，y 随 z 1.33→0.64 连续下降（采样 `23.45/1.25 · 23.86/1.13 · 24.24/0.99 · 24.82/0.74`，竖直平滑滞后 ≤0.09）；再按 `W` 朝 −z 从浮桥走回栈桥 y 回 1.33；从浮桥侧边 `(146.5,25.6)` 朝 +x 走出 x>148.5 落海（`swimming=true`、`depth≈3.7`）。
- 登船：`(144,20)` `E` 上船 → `activeRide='ferry'`、船离泊；再 `E` 回 `(144,20)`、船 `snapHome()` 回 `(144,29)`。
- 小狗：玩家站浮桥 `(144,25.8)` 时狗 `mode='follow'`、`inDeepWater=false`，沿跳板跟下来（`(144.47,24.64) y 0.76`）。
- 截图：`bg2-dock-top-1440x900.png`、`bg2-dock-{east,west}-34-1440x900.png`、`bg2-dock-from-pier-1440x900.png`、`bg2-gangway-close-1440x900.png`、`bg2-player-{pier-before-gangway,on-gangway,on-pontoon,on-pontoon-by-boat}-1440x900.png`、`bg2-player-on-pontoon-hud-1440x900.png`（HUD 区域名「海风码头 · 栈桥」）、`bg2-walk-on-gangway-{desktop,touch}.png`、`bg2-player-on-pontoon-{desktop,touch}.png`；白杆那轮的 `bg-{before,after}-*` / `bg-clean-*` 保留。

## 宠物犬（`js/dog.js`，`__park.dog`）

- **造型**：纯 Three.js 几何体程序化搭建（无外部模型/贴图），约 0.72m 高（原始 Y 0.00–0.72，含耳朵/尾巴）：奶油黄躯干 + 棕色鞍斑/耳朵 + 深色鼻眼 + 青绿项圈与金色吊牌、四条带爪子的腿、上翘的尾巴；23 个 Mesh，全部 `castShadow = true`，材质 `MeshStandardMaterial`（roughness 0.82），与 `character.js` / 摊位风格一致。
- **跟随**：目标点是玩家身后侧方 `DOG_TUNING.back = 1.9` / `side = 0.8`（≈2.06m）处的专属槽位；死区滞回 `startR = 0.85` → 开始追、`stopR = 0.45` → 停止，静止时不会原地抖动。速度上限：玩家走（`player.speed ≤ 4.2` 且距目标 ≤ 5m）时 `walkMax = 4.4`、其余 `runMax = 8.4`（略快于玩家 3.0 / 6.6 m/s），速度 `min(最大, 距目标 × 2.8)` 并做指数加减速；朝向只在速度 > 0.35 时按 `dt × 9` 平滑转向。垂直方向跟随 `max(walkH, col.groundAt)` 平滑贴地（上下台阶不会悬空/陷地）。
- **碰撞**：`col.resolve(pos, 0.26, y, 0.62)` + 世界边界钳位 + `isDeepWater` 沿岸滑动（与玩家控制器同一套）；狗**不参与玩家碰撞**（不推玩家，玩家也不被它挡）。
- **瞬移**：距玩家 > `snapDist = 15m`、卡住（想走但实际位移 < 期望 25% 持续 2.2s）、玩家远距传送、或乘坐设施 / 巡航结束且距玩家 > 2.5m 时，`snap()` 在玩家身后侧方槽位 → 周围 1.2/1.8/2.4m 环上 8 个方位里找第一个「在边界内、非深水、`col.resolve` 推出 < 0.06m」的点（都不行则回落到玩家位置并推出碰撞体），并累加 `snapCount`。
- **待命与动画**：`game.mode !== 'walk'`（乘坐任何设施 / 巡航）时状态 `wait`，速度清零原地不动、尾巴继续摇；步行时状态为 `follow`（小跑）/ `run`（奔跑）/ `idle`（停 ≥ 0.25 → 尾巴大幅摇 + 左右张望，静止 > 3s 或 `wait` 时坐下 `sit` 1）；步态相位按速度推进（`5.2 + speed×2.4`），对角腿成对小跑/奔跑摆动幅度随速度增大；尾巴始终在摇（`tail.rotation.y = sin(t×(10.5−2.5·run+1.5·sit)) × (0.5−0.18·run+0.08·sit)`；尾巴 Euler 顺序 `YXZ`，所以 `rotation.y` 绕竖直轴左右摆，不是绕尾巴自身转），耳朵周期性轻甩（`sin(t×1.7+0.6)` 脉冲）且奔跑时向后贴。
- **坐姿（`DOG_SIT`，`D.sit` 0→1 混合；摸头 happy / 跟随停下 >3s / 玩家上设施 `wait` 共用这一套）**：后腿拆成两段（髋 → 膝组 `knee` → 爪），站/走时膝角恒 0（轮廓与直腿完全一致），坐下时折叠贴地：`bodyDrop 0.14`（躯干中心 0.40 → 0.26）、`bodyTilt 0.55`（`body.rotation.x = −0.55`，前胸抬起）、前腿 `frontLeg 0.177`（世界角 −0.373 rad，前爪落地）、后腿 `backThigh −1.8` / `backShin 1.102`（大腿向前上方、小腿向后下方落地，爪反向旋转保持水平）、后腿外张 `backSplay 0.045`（折起的后臀从躯干两侧露出）、`headLift 0.42`（抵消躯干后仰，头平视/看人）、`tailRest 1.85`（尾巴向后贴着地面）。实测（`__park.dog` 世界包围盒，脚底相对地面）：臀底 **+0.012m**（改前 +0.100m）、后爪 **−0.017 / −0.019m**（改前 +0.066 / +0.074m 悬空）、前爪 **−0.013 / −0.014m**（改前 −0.043m 陷地）、尾巴最低 **+0.033m**（改前 +0.276m）。
- **集成**：`main.js` 在 `createPlayer` 之后 `createDog(scene, col, player)`，`frame()` 里在 `player.update(...)` 之后、`env.update` 之前调用 `dog.update(dt, elapsed, game.mode)`；入口广场出生点 `(0, 123.2)` 旁 `(-0.8, 125.1)` 初始待命；`index.html` 的操作说明顶部加了一句「园区里还有一条一直跟着你跑的小宠物犬…」（互动玩法说明见下）。

### 宠物犬互动（只有摸头；飞盘玩法已整体移除）

- **提示条（走现有「提示条 + E / 互动键」机制）**：`dog.promptKey()` 返回静态模板键，`findNearestInteractable()` 把宠物犬当作动态互动目标 `DOG_IT = { id: 'dog' }` —— **仅在附近没有设施 / 长椅 / 摩托艇可互动时才让给小狗**（站在摊位 / 长椅 / 摩托艇旁不会抢提示）。提示池里只有一条 `dog` →「摸摸狗狗」：`game.mode === 'walk'`、冷却 `petCool` 结束（`petCooldown = 1.0s`），**并且同时满足三条**（`DOG_PLAY`，BB 组收紧，避免走路时狗跟着也一直弹提示）：① **面朝狗** —— 玩家朝向与「玩家→狗」方向夹角 ≤ **66°**：`(sin h·dx + cos h·dz) / dist ≥ faceCos = 0.41`（`h = player.heading`，`dx/dz = 狗 − 玩家`）；② **距离很近** —— 狗距玩家 ≤ `interactR = 1.9m`（原 2.8m）；③ **静止或慢速** —— `player.speed ≤ calmSpeed = 1.0 m/s`（正常步行 3.0、奔跑 6.6，跟随时狗在身后侧方 2.06m 既不满足距离也不满足朝向）。三条任一不满足 `promptKey()` 返回 `''`、`nearest` 落到设施 / 长椅或 `null`。**配套的「注视停步」（`DOG_PLAY.holdR = 2.8m`，`playerFacesDog()`）**：狗在 `walk` 模式下，若玩家正面朝向它且距离 ≤ 2.8m，狗**原地停下**（`moving=false`，`idleT` 照常累加 → 3s 后坐下）而不是绕到玩家新朝向的身后侧方 —— 否则玩家一转身面向狗，狗就跑到身后去了，永远凑不到 1.9m 以内。玩家朝别处/走开时立刻恢复跟随，正常向前走/跑时狗在身后，不受影响。乘坐 / 巡航 / 开艇时 `promptKey()` 返回 `''`、`findNearestInteractable()` 也不收录小狗，不会误触发。触屏提示条（顶部 3 秒胶囊）本身可点（`body.touch #prompt.show { pointer-events: auto }`），右下「互动」键同效；提示与按钮的 `game.eCooldown` 仍是 350ms。
- **摸头（`dog`）**：`E` → `player.faceToward(dog.x, dog.z, 1.05, 0.2)` —— 玩家在 **0.2s** 内平滑转身（`lerpAngle` + smoothstep）面向宠物犬，并在 1.05s 的摸头动作期间保持面朝狗，摸完朝向就停在面向狗的方向；随后 `player.playGesture('pet', 1.05)` 蹲下弯腰伸右手摸头（`bodyY ≈ −0.3`、`bodyRx ≈ 0.52`、`armRx ≈ −0.95`，带轻拍摆动）。狗 `happyT = 1.8s`：坐下（`sit → 1`，`DOG_SIT` 姿态）、眯眼（`eyeL/R.scale.y → 0.34`）、尾巴快摇（`+7Hz / +0.22 rad`）、小跳 + 身体左右晃、耳朵后贴、原地转向玩家；冷却 `petCooldown = 1.0s`，可重复。音效 `audio.dogHappy()` + `audio.dogBark()`（sfx 总线）。
- **音频（`audio.js`，全部只接 `sfx` 总线，基准 master 0.55 → sfx 1.0，不直连 destination）**：`dogBark()` 两声柔和「汪汪」（triangle 430→255 / 390→235 Hz 过低通 + 一点带通噪声，峰值 0.14 / 0.11）、`dogHappy()` 三连上挑啾音 660/825/990 Hz + 尾巴扫风带通噪声。
- **玩家动作（`character.js`）**：一次性手势 `P.playGesture(kind, dur)`，在 `animate()` 里叠加在常规姿态之后，自行淡入淡出；当前只有 `'pet'`（蹲下弯腰伸手摸头）。`P.faceToward(x, z, hold, turn)` 平滑转向指定点（在 `P.update` 里覆盖移动朝向 `P.faceTurn = 0.2s`，之后保持到 `hold` 结束）。`P.pose()` 里有 `gesture` / `gestureP` / `faceT`。
- **调试**：`__park.dog`：`mode`（`follow | wait | sit`）、`play`（`{ mode, happyT, petCool, petCount, prompt, squint }`）、`dist` / `targetDist` / `tailY` / `legPhase` / `inDeepWater` / `blocked` / `posY` / `x` / `z`、`snapCount`，以及可直接调用的 `pet()` / `promptKey()` / `snap()`。`__park.interact()` 在提示为小狗时走同一套 `dogInteract()`。**飞盘相关字段（`frisbeeInfo` / `frisbee` / `play.holding` / `canPickup` / `landingOk` / `pickupCount` / `throwCount` / `fetchCount` / `awaitT` / `throwT` / `act`）与 `pickup()` / `throwFrisbee()` / `landOk()` 已随飞盘玩法一起删除。**
- **BB 组：飞盘玩法整体移除**（用户要求「把飞盘功能取消掉」）：`dog.js` 删除飞盘网格与全部状态机（`carry/rest/hand/flying/mouth`、`landOk/findLanding/launchFrisbee/updateFlying/catchFrisbee/dropFrisbee/rescueToFrisbee/dropFrisbeeNearPlayer/cancelPlay/syncFrisbee/steerTo`、`onEvent`、`awaitT/throwT/act/fetchCount/pickupCount/throwCount`）；`main.js` 删 `dog.onEvent` 接线、`dogInteract()` 只走摸头；`audio.js` 删 `frisbeeThrow()/frisbeeCatch()`；`character.js` 删 `'pickup'` / `'throw'` 手势（只留 `'pet'`）；`index.html` 删 `pr-i` 的 `dog-pickup` / `dog-throw` 与 `toast-i` 的 `dog-pickup` / `dog-fetch` / `dog-back` / `dog-no-room`，桌面 / 触屏帮助与推荐路线里飞盘描述全部删掉（只写「走近宠物犬出现『摸摸狗狗』，互动后角色转向它蹲下摸头、狗狗开心摇尾」）；`README.md` / `README.en.md` / 本档同步删除飞盘玩法说明。**保留**：跟随 / 等待 / 坐下（`DOG_SIT` 坐姿落地修正，臀底 +0.012m、后爪 −0.017/−0.019m、前爪 −0.013/−0.014m、尾巴最低 +0.033m，见下）、尾巴 `YXZ` 真摇摆、摸头转面向狗 + 蹲下伸手 + happy 坐下眯眼摇尾、`snap()`、乘坐 / 巡航不抢提示。
- **BB 组实测**（Playwright 1440×900 桌面 + 844×390 触屏，无头 Chrome `channel:'chrome'`，pageerror / console error 0；脚本 `.agents/dog-bb-verify.mjs`，截图 `.agents/shots/dogbb-after-*.png`）：
  - 场景里无飞盘网格（`scene` 中 `name === 'frisbee'` 0 个、`__park.dog.frisbeeInfo` 为 `undefined`）；`#prompt-text` 里 `dog-pickup` / `dog-throw` / `dog-fetch` / `dog-back` / `dog-no-room` 均 0 个，只有 `dog`；帮助文本（桌面 + 触屏）不含「飞盘 / 捡起 / 扔」。
  - 出生：`prompt = 摸摸狗狗`、`nearest = 'dog'`、`dist 2.062`；`interact()` → `gesture = 'pet'`、`faceT` 倒计时、朝向误差 → ~0°、`sit → 1`、`squint 0.34`、`happyT` 递减、`petCount 1`；冷却中 `promptKey()` 为 `''`（`petCool > 0`）→ 1s 后恢复「摸摸狗狗」，再次摸头 `petCount 2`。
  - 坐姿落地数值同前（`DOG_SIT` 未改）：臀底 +0.012m、后爪 −0.017 / −0.019m、前爪 −0.013 / −0.014m、尾巴最低 +0.033m；站 / 走 / 跑轮廓不变。
  - 乘坐 / 巡航：`promptKey() === ''`、`nearest !== 'dog'`、狗 `mode wait` 原地不动；远距 `teleport` 后 `snapCount +1`、`dist 2.062`。
  - 触屏 844×390：点「摸摸狗狗」提示条 / 「互动」键 → 摸头动作、狗坐下开心；无飞盘提示、无报错。
  - `npm run check:games` / `npm run build` / `npm run test:run` 全绿。
- **BB-2 组：摸摸狗狗需「面朝 + 很近 + 静止/慢速」（同一 worktree；Playwright 1440×900 桌面 + 844×390 触屏，无头 Chrome `channel:'chrome'`，pageerror / console error 0；脚本 `.agents/dog-bb2-verify.mjs`，截图 `.agents/shots/dogbb2-after-{facing,pet}-{desktop,touch}.png`，数值 `.agents/shots/dogbb2-after-numbers.json`）**：
  - **判定式（`dog.js DOG_PLAY`）**：`promptKey()` 返回 `'dog'` 需同时满足：`prevMode==='walk'`、`petCool<=0`、`player.speed <= calmSpeed = 1.0 m/s`、`dist(玩家,狗) <= interactR = 1.9m`、`facingCos = (sin h·dx + cos h·dz)/dist >= faceCos = 0.41`（h = `player.heading`，dx/dz = 狗 − 玩家，即夹角 ≤ **66°**）；另加注视停步 `holdR = 2.8m`（`dist <= 2.8` 且 `facingCos >= 0.41` 时狗原地等，不绕到身后）。`main.js DOG_IT.r` 同步写成 1.9（仅备注，判定不读它）；`findNearestInteractable()` 仍只在没有设施/长椅时追加狗（设施优先不变）；桌面 `E` / 触屏提示条 / 右下「互动」键都走 `findNearestInteractable() → dog.promptKey()`，`__park.state.prompt/nearest` 与 `dog.promptKey()` 同源。
  - **阈值矩阵实测（`d.promptKey()`，狗在 (0,100)、玩家在狗正南 d 米处）**：0°/30°/60°/64°、1.2m、静止 → `'dog'`；**66°（cos 0.4067 < 0.41）→ `''`**；72°/90°/180° → `''`；0° 1.85m → `'dog'`；**0° 1.95m → `''`**；0° 1.2m 速度 0.8 → `'dog'`、**1.2 / 3.0 / 6.6 m/s → `''`**。桌面与触屏两轮结果一致。
  - **正常行走/奔跑 30s**：真实按键 W 15s + Shift+W 15s（玩家实际移动 24.9m），每 250ms 采样共 120 次：`promptKey==='dog'` / `nearest==='dog'` / `#prompt.show` **0 次**；狗跟随距离 2.36–3.15m，`facingCos` 最大 −0.94。
  - **自然流程（真实按键）**：出生（狗在身后右侧 2.062m、夹角 157.2°）→ 无提示；按住 S 朝狗走 0.38s（狗在原地面向判定下停步 `dogMode follow` 但没有绕到身后）→ 松开停下 → `prompt = 摸摸狗狗`、`nearest = 'dog'`、`#prompt.show` 且 `.pr-i.on` 文案「摸摸狗狗」（dist 1.056m、57.8°、speed 0）→ 按 `E`（触屏点 `#btn-interact`）→ `petCount 1`、`gesture='pet'`、狗 `mode sit`；随后向前走（speed 3）→ 提示立即消失，1.2s 后狗恢复跟随（dist 2.34m）；再停下（狗在身后 160°/2.0–2.4m）→ 无提示。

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
| `coffee` | (56.8, 14.7) r 2.8 | 买一杯咖啡 | 在小桌上摆一杯咖啡（白瓷杯 + 碟 + 棕色咖啡液面 + 杯把 + 3 缕半透明热气，热气在帧循环里轻微上下浮动） | `audio.coffee()`（低音 saw 冲煮 + 三音） | 咖啡已送到沙滩小桌 · 去躺椅上享受海风吧 |
| `juice` | (56.8, 17.3) r 2.8 | 来一杯鲜榨果汁 | 在小桌上摆一杯鲜榨果汁（杯垫 + 半透明玻璃杯 + 橙色果汁 + 吸管 + 黄色水果片） | `audio.juice()`（四音上滑气泡音） | 鲜榨果汁已放到沙滩小桌 · 去躺椅上享受海风吧 |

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
- **地形**（`natH`）：以原来的东岸剖面为底（园内平地 0；东滩 x 52→`shoreX` 由 0 升到 0.3m；东侧海里 −(x−shore)·0.085），北/南岸再刻一条 4m 宽沙埂（水线 0 → 0.3m，再用 3m 缓回底面）；离南北岸 7m 以上的园区内部与改版前完全一致。**北/南沙埂只在东岸水线（`x <= shoreX(z)`）以内生效**：`x > shoreX(z)` 直接返回东侧海床 `h0`，沙埂在最后 4m（`smooth01(0, 4, shoreX − x)`）内收成 0 与海床连续——否则北/南岸线（对所有 x 有定义）会把 +0.3m 沙埂带到东岸外的海面上，在 NE / SE 两个岸角形成露出水面的沙脊（见「海面河床露出修复」）。`walkH` 在栈桥之后先查 `islandH`，再 `natH`；`isDeepWater = walkH < −0.35`，所以三面海岸都能走到水线（北岸可走到 z≈−129，南岸 z≈+145），再往外被深水挡住。`WORLD = { minX:-131, maxX:232, minZ:-200, maxZ:204 }`（2026-12 随小岛扩建放大：原来 maxX 212 / minZ −134 / maxZ 148 会把听潮岛 z<−134 与珊瑚岛 z>148 上的行走钳回海里，导致上岛后走不动）。
- **地形网格**（`environment.js`）：`terrain-beach` 东滩/东海床（x 50..340, z −200..200，随小岛外扩）；`terrain-beach-north`（x −160..50, z −200..−108）与 `terrain-beach-south`（x −160..50, z 124..200）两条沙岸条带（顶点色按 `natH` 干沙/湿沙/浅水/深水着色，与东滩同一套沙色）；`terrain-land` 草地网格在园区内保持 y=−0.02，园区外按 `natH−0.25` 下沉（藏在沙带与海面之下）。
- **海面**：`ocean` 平面扩到 x −170..450、z −435..435（170×220 段）；顶点着色器用 `coastI` 算离岸距离：`off = smoothstep(0, 26, −i)` 调波浪幅度，并向内陆 `−6·smoothstep(0, 24, i)` 下沉，绝不穿出园内地面/沙滩；片元着色器的 `vDepth = max(0, −i)` 驱动三面的岸线泡沫带。
- **小地图**（`park.js drawParkMap` + `mapnav.js MAP_BOUNDS`，两处同步）：范围 `{ x0:-160, x1:240, z0:-196, z1:200 }`（`main.js` 的 `__park.map.state.bounds` 直接读 `MAP_BOUNDS`）；底图先铺整幅海面渐变，再用 `northShore → shoreX → southShore` 画半岛陆地多边形（西侧连大陆），四座小岛按 `ISLANDS` 椭圆画在海上（沙色椭圆 + 奶油色细描边 + 0.66 比例草地椭圆 + 一枚主题色圆点：椰风岛青绿 `#1f8a86` / 海鸥岛灰蓝 `#55617a` / 听潮岛珊瑚红 `#c0392b` / 珊瑚岛粉 `#e88fb0`）。导航节点/路线（都在园区陆地上）不变。
- **区域名**（`zoneName`，`#zone` 静态池 15→22 个 `.zone-i`）：先判四座小岛（`islandNorm < 1.08`）→ `coastI < -3` 且不在栈桥 →「环岛外海」→ `z < -110`「北岸沙滩」→ `z > 129.5`「南岸沙滩」→ 其余沿用原园区分区（栈桥仍是「海风码头 · 栈桥」）。
- 回归：`natH` 在园区所有既有设施点与改版前一致（如 (92,−92)=0.073、(60,−80)=0.256、(84,45)=0.124；机械区/主街/广场均为 0），主街/喷泉/机械区/沙滩/栈桥/灯塔 teleport 均 `onGround=true`；从 (36,−100) 向北走 2.6s 到 (36,−107.8) 仍在步道，从 (0,122) 向南走到 (0,129.6) 可继续到南岸沙滩；北岸/南岸/岛上的小狗跟随正常（`dist 2.06, blocked 0, inDeepWater false`）。

## 海面：原版着色器 + 透明（`js/environment.js` ocean + `js/sea.js` `waveY`，X 组方案 A）

**经过**：第二轮把海面换成 5 波 + 4 组涟漪法线 + 三段水色 + 三层高光 + 白浪（`ocean-after-*`）；第三轮加透明 + 水下生态。用户反馈「现在的海水好，还是原版的海水好？感觉原版的海水也很好，只是需要加个透明」，审批通过 **方案 A：回到 HEAD 原版海面着色器，只叠加透明**。

**两版对比（只读调查结论）**：原版 = 3 组正弦大缓涌浪（振幅 0.34/0.16/0.07，λ 52/21/15 m）+ 一层 fbm 法线（2 次 fbm）+ `uShallow→uDeep` 两色按离岸距离线性混合 + 加法补色 `(0,0.05,0.05)` + 两层高光（pow260×14、pow24×0.35）+ 单条岸边泡沫带，颜色明亮青绿、干净好读，ocean 块 84 行；现版 = 5 波 + 4 组世界涟漪 + 涟漪亮度调制 + 三段水色 + 斑块 + 三层高光 + 域扭曲泡沫 + 陡峰白浪，136 行，细节多但偏碎偏暗，且透明后浅滩被沙底/珊瑚色主导（正午中心海面均值原版 (107,167,177) → 现版 (150,156,137)）。两版 fps 同为 142–144、draw call 相同：**原版观感更耐看，性能同档**。

**改法（只改 2 个文件，`git diff HEAD` 仅 +18/−3 行）**：
- `environment.js` ocean：vertex / fragment 逐行还原为 HEAD 原版（3 波 + 原法线导数、原水色/加法补色、原菲涅尔与天空反射、原两层高光、原岸边泡沫、原 `deepK = smoothstep(1,20,vDepth)`、原雾），不再有 `vCrest` / 涟漪法线 / spark / 白浪。只加透明：
  - 材质 `transparent: true, depthWrite: false`，`ocean.renderOrder = 1`（海草/鱼/礁石/角色/海床是不透明物体先画，水面后混；水母透明 0、水面 1、快艇尾迹 3、游泳涟漪/水花/气泡 6）。
  - 片元末尾（原 `gl_FragColor = vec4(col, 1.0)` 之前）加：`wDepth = vDepth * 0.085`（真实水深）；`alpha = mix(0.22, 0.72, smoothstep(0.15, 6.5, wDepth))`（浅滩 0.22 清澈 → 6.5 m 以上 0.72 仍微透）；`alpha = max(alpha, fres*0.96)`、`max(alpha, clamp(spec*0.04 + spec2*0.8, 0, 1)*0.85)`、`max(alpha, foam*0.92)`（掠射反射 / 太阳闪斑 / 白沫像真水一样近不透明）；水线羽化 `alpha *= smoothstep(0, 0.35, wDepth + 0.06)`；输出 `vec4(col, clamp(alpha, 0, 0.97))`。
  - 保留上一轮为 `WORLD` 扩展加的东侧海床沙带 `addSand(50, 340, −186, 186, 150, 134, 'terrain-beach')`（不回退）。
- `sea.js`：只把 `waveY()` 恢复为原版 3 波公式（与顶点位移逐项一致，振幅和 0.57 m），其余（renderOrder / 泡沫 / 岛屿几何 / 道具）一字未动。
- 依赖 `waveY()` 的全部自动跟随、无需改代码：摩托艇浮沉/艏艉俯仰/尾迹/追尾相机（`jetski.js` 5 处）、游泳浮水/下潜限位/落水判定（`character.js` 3 处）、钓鱼浮标/收线/跃鱼（`fishing.js` 3 处）、`main.js` `surfaceAt/depthUnderwater/出水气泡`（3 处）、鱼群/水母（`reef.js` 3 处）、涟漪/水花/气泡（`swimfx.js` 3 处）、浮标/帆船/小渔船/巡航快艇（`sea.js` 6 处）。
- **微调评估（按计划实测后决定不做）**：试过把 alpha 提到 `0.28–0.82`，中心海面 RGB 只变 ±1–3（颜色主要由透出的海床与远景决定），但深水鱼群/水母可见度下降；按方案默认 **0.22–0.72** 实现并保留（不调 `clearance`：新波更缓，踩水头高出波面实测 0.196 m，仍 >0.1；夜晚压暗沿用原版 0.22）。

**实测**（Playwright headless chrome 1440×900 + 844×390 触屏，`.agents/ocean/plan-a-check.mjs` 7/7、`.agents/ocean/shots.mjs origtrans`，`pageerror 0`、无 shader 编译错误）：
- 材质：`ocean.material.transparent=true / depthWrite=false / renderOrder=1`；`__park.reef` 98/168/220/16 不变。
- 透明可见：浅滩俯视「海面开 vs 关」平均 RGB 差 **33.4**（沙底/珊瑚/鱼/水草透出）；鱼群网格开/关在两处鱼群各 6 个采样点平均 RGB 差 **66.5 / 54.5**；踩水角色开/关（腿部屏幕矩形）平均 RGB 差 **49.1**（透过水面看见双腿）。
- 与 `waveY` 一致：16 个浮标 `|buoy.y − 0.02 − surfaceAt|` 最大 **0.000 m**；停泊摩托艇 `|y − 0.06 − surfaceAt| = 0.000 m`；踩水头部高出当地波面 **0.196 m**。
- 画面：远景海面与 `ocean-before-*` 几乎逐像素一致（平视远处条带：黄昏原版 (194,168,147) vs 新 (193,167,144)、正午 (178,185,185) vs (179,184,181)、夜晚 (106,88,87) vs (107,88,86)），近处浅滩透出水下（正午近区 (107,167,177)→(143,151,133) 即沙底/珊瑚透出，这是透明的目的）；细节 RMS 与旧版同档（8.3→12.1 等为海床/生态透出带来的细节）。
- 性能：fps **142–144**（桌面与触屏 6 视角 × 3 时段），drawCalls **103/105**、tris 494k/497k，与换着色器前一致（+4 draw call 仍来自鱼/海草/水母/气泡，与海面无关）。
- 截图（旧图全部保留）：新 `.agents/shots/ocean-origtrans-{dusk,night,noon}-{level,top}.png`、`ocean-origtrans-shallow-noon.png`（浅滩俯视透出水底）、`ocean-origtrans-swim-tread.png`（踩水透见腿部）；对照 `ocean-before-*`（原版不透明）与 `ocean-after-*`（上一版 5 波透明）。
- 回归：`.agents/swim/verify.mjs` 37/37、`.agents/ocean/dive-fish.mjs` 35/35、`.agents/ocean/shore-swim.mjs` 11/11；`check:games`（23 文件/24 段）、`test:run`（78 passed）、`build` 全绿。

### 从任何岸段都能下水（X 组，第四轮）

**现象**：「人物转身后有一片海，为什么不能马上游？游不过去」——站在南岸 / 北岸某些岸段面朝大海直走，走到齐膝深就再也前进不了，也不会进入 `swimming`，像有无形墙。

**根因**：`character.js moveStep()` 早已没有深水拦截，卡住的是 **`WORLD` 世界边界钳位**：旧 `WORLD = { minZ:-134, maxZ:148 }`。海床坡度是 0.085 m/m，而入水阈值是 `walkH < −0.95`（离岸需 > 11.2 m）：
- 北岸 `northShore(x)` 在不少 x 处 ≈ −123…−125，走到 z=−134 时水深只有 0.80–0.93 m（x = −110/−100/−90/10/20/60 等段）< 0.95 → 永远触发不了入水；
- 南岸 `southShore(x)` 多在 137–141.5，走到 z=148 时水深只有 0.55–0.89 m（x = −120…40 大部分段，含**正门南侧 x=0/10/20 只有 0.55–0.65 m**）→ 同样撞墙；
- 另外听潮岛（z≈−164，椭球南端 −174）、珊瑚岛（z≈+172，北端 +182）整体在旧 `WORLD` 之外，拿着摩托艇能到、人却走/游不过去（也是被 z 钳位挡住）。
- 其余岸段（东岸、栈桥两侧、椰风岛 / 海鸥岛、北/南岸不在上述范围的 x）本来就能游；栈桥尽头被**可见的凉亭**（`col.addCircle(158, 20, 3.4, 'pavilion')`）挡住，属于真实建筑不是无形墙。

**改法**：`world.js` `WORLD` 扩为 `{ minX:-131, maxX:212, minZ:-178, maxZ:184 }`（北岸最深处 4.5 m、南岸 4.2 m，全岸段都能游到 0.95 m 以上；四座岛全部包住）；`environment.js` 东侧海床网格 `addSand(50, 340, −186, 186, 150, 134, 'terrain-beach')`（原 z ±180，配合新边界不让透明海水下面缺口）。`moveStep` 的钳位逻辑、海岸线函数、`natH/walkH/islands`、摩托艇 `ARENA`（−140..214 / −188..192）都没动；`findShoreSpot` / `findFishSpot` / 小狗 `spotOk` 自动跟随新 `WORLD`。西侧 −131（大陆方向）保持原样。

**实测**（Playwright headless chrome 1440×900 + 844×390 触屏，`.agents/ocean/shore-swim.mjs`，`pageerror 0`）：30 个岸段起点传送后按 Shift+W 朝海直走，**30/30 全部在 0.2–4.5 s 内进入 `swimming`**：

| 岸段 | 起点 → 入水位置 | 用时 | 入水深度 |
|---|---|---|---|
| 东岸 z −90 / −55 / −10 / 25 / 60 / 95 | shoreX−2.5 → shoreX+12…14 | 2.0–2.1 s | 0.96–0.98 m |
| 北岸 x −110 / −80 / −50 / −20 / 10 / 40 / 70 | northShore+3 → z −129…−136 | 2.1 s | 0.97–0.98 m |
| 南岸 x −110 / −80 / −50 / −20 / 0 / 20 / 50 / 80 | southShore−3 → z +146…+153 | 2.1 s | 0.97–1.00 m |
| 正门南侧 (0,120) 往南（全程走到海里） | z 137.4 → z 151.9 | 4.5 s | 0.98 m |
| 栈桥北侧 / 南侧 (x=120)、东段北侧 (150) / 南侧 (148) | 从桥面走落水 | 0.2 s | 中段 1.20–1.24 m、东段 3.6–3.8 m |
| 椰风岛东侧 / 海鸥岛东侧 / 听潮岛北侧 / 珊瑚岛南侧 | 岛岸 → 外海 | 0.7–2.1 s | 3.7–8.4 m |
| 触屏 844×390 南岸（正门侧）摇杆 | z 137.4 → 151.9 | 4.5 s | 0.97 m |

回归（同一脚本）：南岸游回浅水自动上岸（depth 0.71）、北岸游上听潮岛（区域「听潮岛」）、东岸继续外游 15 m+、深水潜水 `depthUnderwater 2.4+`、栈桥钓鱼点、泊位 E 上摩托艇、`__park.measure.parkBounds` 新边界——全部通过；原有 `.agents/swim/verify.mjs`（37 项）与 `.agents/ocean/dive-fish.mjs`（35 项）仍全过。

## 水下生态（`js/reef.js`，`__park.reef`）

- **静态部分**（并进公园 `GeoBuilder` = `ctx.B`，并入既有材质，**0 额外 draw call**）：东岸浅滩（离岸 1.5–31 m）、北/南岸、栈桥两侧与摩托艇泊位共 **98 片礁区** —— 枝状珊瑚（steelCoral / steelYellow / steelMint / terracotta / steelRed / neonPink / neonCyan 多枝 + 侧枝 + 球顶）、脑珊瑚、海葵（基座 + 7 根触手）、海星（5 臂）、贝壳（3 只 + 小螺）、砗磲、海胆（球 + 8 根刺）、礁石堆（Dodecahedron）；全部落在 `walkH < −0.45` 的水下海床。
- **鱼群**：`InstancedMesh` 168 条（12 群，几何 = 椭球鱼身 + 锥形尾 + 背鳍，~70 tri/条），每群一个缓慢游走的中心（2.0 m/s 泳姿下绕锚点 ±2.5 m），鱼绕中心公转 + 上下起伏；玩家（踩水/游泳/潜水）进入 3.6 m 内 → 按距离施加 6.5·(1−d/3.6) 的逃离冲量（衰减 exp(−2.4dt)），实测游进鱼群后同一批 13 条鱼平均距离 **1.49 → 2.87 m**；始终保持在海床 +0.22 m 以上、水面 −0.15 m 以下、深度 ≥0.45 m 的水域。实例色 7 种（橙/黄/蓝/青/粉/白/紫）。
- **海草**：`InstancedMesh` 220 片（5 段渐细双面叶片），成簇长在 0.45–3.2 m 水深的海床，高度 `min(0.7+rnd·1.3, 水深·0.9)` 不露出水面；每帧按 `sin(t·sp + ph + x·0.15)` 摆 z 角 ±0.1–0.2 rad（CPU 组矩阵，220 次/帧）。
- **水母**：`InstancedMesh` 16 只（半球伞 + 5 条触手），分布在四岛外海、东/北/南深水 1.1–2.6 m 深处，缓慢漂移 + 伞部脉动（scale y ±10%）；`MeshBasicMaterial` 透明 0.3 + 夜间提高不透明度/亮度（`0.3+0.06sin+0.42·night`，光色偏青白），白天淡蓝半透明。
- 调试：`__park.reef`（`reefPatches 98 / fish 168 / schools 12 / seaweed 220 / jellyfish 16`）、`__park.reefFish(n)`、`__park.reefSchool(i)`。

## 潜水（`character.js` + `main.js` + `audio.js` + `swimfx.js`）

- **操作**：游泳时 `Space`（触屏右下「跳」键，游泳时标签变「潜」、潜水时变「浮」）切换下潜 / 上浮，帮助与键位条已写明。
- **角色**：`P.diving / P.diveBlend`（k=4 渐变）；下潜时 `pos.y → max(seabed+0.45, waveY − diveDepth 2.9)`（k=2.8 平滑下沉，约 1.2 s 到位，不会穿海床）；氧气 `P.oxygen` 初始 20 s，潜水时 −dt，耗尽 `diving=false` 自动上浮（**不会溺水死亡**），浮出水面按 +2.5/s 回充，上岸 / 传送 / clearSwim 直接回满。潜水时 `act = max(moveBlend, 0.78)` 保持俯卧划水（没有输入也慢慢划水），`swimPitch = 俯仰公式 + 0.26·diveBlend`（≈1.49 静止 → 1.68 前游，接近水平略低头）；游速不变 2.0 / 3.6 m/s；`P.toggleDive()`；`teleport / setSitting / setResting / clearSwim / 上岸 / 上艇 / 巡航 / R` 全部清 diving 并回满氧气。
- **滤镜 / 声音 / 气泡**：`#dive-overlay`（径向蓝绿渐变 + 内阴影，opacity = `0.9·diveBlend`，清屏时隐藏）；`audio.setUnderwater(k)` 在 master 后串一个 lowpass（水面 20 kHz → 全潜 900 Hz，实测 20000 → 900 → 19997）；潜水每 0.32 s 在头部生成 1 颗气泡（`swimFx.bubble()`，上限 24，上浮加速、到水面破裂）+ 60% 概率一声 `audio.bubble()`，出水瞬间再冒 5 颗；顶部氧气条 `#oxygen`（游泳且潜水或未回满时显示，≤25% 变橙色，宽 = 氧气比例）。
- **相机**：`_tgt.y += 0.35·diveBlend`，相机仍由 `collideCam` 地板（水面区 ≥0.85 m）托在水面之上俯看水下。
- **调试 / 状态**：`__park.state` 新增 `diving / diveBlend / depthUnderwater（头部低于当地水面的深度，踩水/涉水为 0） / oxygen / oxygenRatio / fishing / fishSpot`；`__park.swim.dive(on?)`、`__park.swim.setOxygen(v)`。
- **实测**（1440×900）：深水 (shoreX(44)+42, 44) 按 Space 后 2.7 s：`depthUnderwater 2.61 m`、氧气 19.8→17.4、`diveBlend 1`、头部低于水面 2.61 m、overlay opacity 0.9、氧气条 `scaleX(0.87)`、`audio.underwater 900`、pose `rootPitch 1.48`、气泡已生成 9+；再按 Space 2.5 s 后 `depthUnderwater 0`、氧气回满 20、overlay 0、lowpass 19997 Hz；`setOxygen(0.35)` 后 ~1 s 自动上浮并弹「氧气不足，正在自动上浮」；R/巡航/游回岸边均清 diving。触屏 844×390：游泳时按钮标签「跳→潜」，点按后潜水、标签「浮」、`depthUnderwater > 2.2`、氧气下降；再点回水面。截图：`dive-underwater-swim.png`、`dive-underwater-cam.png`、`dive-touch-844x390.png`。

## 钓鱼（`js/fishing.js` + `main.js` + `audio.js`）

- **入口条件**（`findFishSpot()`）：步行模式、不在休息/游泳/潜水、且当前没有更近的可互动目标时，从角色朝向 ±8 条射线（±≈78°）在 1.2–14 m 内找第一个水深 > 0.7 m 的水面点；若途中采样点高出玩家脚面 0.45 m 以上（栈桥桥面 / 平台）则该射线作废。所以**沙滩水边、栈桥码头、栈桥侧面、小岛岸边**（岛岸沙穹高于水面，射线越过缓坡落到外海）都能抛竿；园区内部、深水里不出现「抛竿钓鱼」提示。
- **流程**（`fishing.js`）：`idle → casting(0.55 s，浮标从竿尖抛物线飞出) → waiting(2.2–4.5 s，浮标随浪起伏 + 0.7–1.8 s 间随机假口轻抖) → bite(1.9 s，浮标下沉并高频抖动，提示「有鱼咬钩！快收线」，toast 同步) → reeling(0.75 s，浮标被拖回竿尖) → 渔获`。咬钩窗口错过 → 「收线慢了，鱼跑了」；未咬钩按互动 → 「空竿！」；走开 / 任何移动键 / 摇杆 / 跳 / 上艇 / 休息 / 巡航 / 清屏 / 说明 / 传送 → 自动收线（「已收线」）。路人 NPC 挤动不触发收线（按移动输入与 1.5 m 位移判断）。
- **渔获**：10 种 `FISH_SPECIES` —— 小鱼 60%（沙丁鱼 / 小丑鱼 / 蓝吊鱼）、大鱼 30%（真鲷 / 海鲈鱼 / 金枪鱼）、稀有 10%（蓝鳍金枪鱼 / 海星 / 水母 / 扇贝）；重量 / 长度在各自区间随机；成功后鱼模型从水面跃出 1.25 s（`catch-fish` ×`fishGeo` 按品种着色），toast「钓到「名」！x kg · y cm」（`.toast-name / .toast-w / .toast-l` 三个值节点，翻译不破）。顶部 chiprow 里的「🎣 渔获 N · 图鉴 K/10」胶囊（`.chip-fish`，`show` 才显示，数字只在变化时写入）显示数量与已收集种类。
- **视觉**：鱼竿（棕杆 + 深蓝握把 + 金黄绕线轮 + 竿尖球）挂在 `player.root`，钓鱼时 `P.fishing=true → fishBlend` 让双臂前伸握竿、身体略前倾（`character.js`，`fb=0` 时不影响任何其它姿态）；鱼线 `THREE.Line` 每帧连竿尖→浮标；浮标 = 红/白球 + 白杆；竿/浮标/线只在非 idle 时可见。
- **音效**（全部 `sfx` 总线、低频柔和）：`fishCast`（bandpass 520→1500 Hz 噪声 0.07）、`fishSplash`（lowpass 900→260 + 190→90 Hz 正弦）、`fishBite`（三次 240/200/180 Hz 下沉 + 520 Hz 短噪声 + 660 Hz 提示）、`fishReel`（4 下 620→480 Hz 三角波 + 噪声）、`fishCatch`（523/659/784/1046 Hz 上行 + 1568 Hz）、`fishEmpty`（400→260 Hz）；`dive(on)`、`bubble()`。
- **调试**：`__park.fishing = { state, phase, active, book, total, kinds, bobber, rodVisible, catchFishVisible, species, spot(), cast(), reel(), forceBite(id), cancel(r), resetBook() }`。
- **实测**（1440×900 + 844×390，pageerror 0）：栈桥 (120, 20) 朝北 → `fishSpot [120, 16.8]`、提示「抛竿钓鱼」；E 后 0.2 s `casting / rodVisible true`，0.7 s `waiting / bobber (120, −0.01, 16.8)`，自然等待 2.2–4.5 s 后 `bite`（`biteLeft 1.9`、prompt/toast 含「咬钩」、浮标下沉 −0.144）；E → `reeling` → 0.75 s 后 `idle`、`total 1 / kinds 1`、chip `show` 且数字 1/1、toast 含鱼名（如「钓到「水母」！0.93 kg · 39.5 cm」）；未咬钩 E → 「空竿！」且计数不变；错过窗口 → 「鱼跑了」；移动取消 → 「已收线」且鱼竿隐藏；debug `forceBite('bluefin')` 捕获 → `book.bluefin 1 / kinds 2`、跃鱼模型可见、toast 含「蓝鳍金枪鱼」；沙滩 (103, 60) 与小岛 (198, 84) 均有钓点，园区内 (0, 80) 无；摩托艇泊位仍优先给「骑上摩托艇」提示并可上艇。触屏：点「互动」抛竿 / 收线完整走通并钓到小丑鱼、截图 `fish-touch-844x390-bite.png` / `fish-touch-844x390-catch.png`；桌面截图 `fish-pier-waiting.png`、`fish-pier-bite.png`、`fish-pier-catch.png`、`fish-catch-fish-jump.png`。脚本 `.agents/ocean/dive-fish.mjs`（35 项断言）。

## 海面元素（L1，`js/sea.js`，`__park.sea`）

`createSea(ctx)` 在 `buildPark` 之后、`buildRides` 之前调用（`main.js` 里 `ctx.sea = sea` 供摩托艇读障碍），静态道具直接用公园的 `GeoBuilder`（`ctx.B`）合批；动态的是一批小 Group，全部在 `sea.update(dt, elapsed, night, noon)` 里按 `dt/elapsed` 更新。除可到达小岛上的棕榈 / 礁石（给岛上行走进出加 `col` 圆）外不给玩家加碰撞。

| 元素 | 数量 | 位置 / 动效 | 备注 |
|---|---|---|---|
| 可到达小岛 | 4 | **2026-12 扩建（约 2.4–2.8× 占地）**：椰风岛 `(188,84)` rx19/rz15 峰高 3.2m（东海偏南）、海鸥岛 `(190,−82)` rx15/rz13 峰高 2.8m（东海偏北）、**听潮岛** `(−40,−164)` rx20/rz15 峰高 3.0m（北海）、**珊瑚岛** `(−10,172)` rx19/rz15 峰高 3.0m（南海）。沙穹（`sandBeach`）+ 浅滩沙裙合并进 `B`；草坪（`islandGrass`）改为贴合 `islandH()` 的极坐标网格（`islands.js grassCap`，高出 3.5cm；旧版压扁半球在坡缘悬空 0.36m、会把脚吞进去）；主题布置见下节「小岛扩建与主题元素」；几何与 `world.js` 的 `ISLANDS` / `islandH()` 共用同一组 `(rx, rz, h)` | 可行走、可停靠、画进小地图 |
| 航标浮筒 | 16 | 红 `steelCoral` / 绿 `steelMint`：东岸 8 个（栈桥航道 `(118.5,7.5)(118,33)(168,13.5)(166.5,34)`、灯塔外海 `(128,−57)(150,−45)`、南湾 `(139,84)(160,93)`）+ 北岸 4 个（x −72/−36/8/54，距北岸 10–11m）+ 南岸 4 个（x −78/−38/6/52，距南岸 11–12m）；随浪上下 + 轻摆，顶部小灯夜晚变亮 | 摩托艇圆形障碍 r0.85 |
| 帆船 | 7 | 东：`(166,50)(134,−50)(190,30)`；北：`(−94,−148)(78,−140)`；南：`(−82,164)(86,168)`，锚地缓摆 + 主帆/前帆轻飘。**BC 返工**：前帆 `sail-jib` 原几何是竖边在 `z=2.05` 的直角三角形（离桅杆 `z=0.4` 1.65 m，白帆整个飘在船头前面）；现改为真正的三角前帆——帆脚（clew）在桅脚、帆顶（head）在桅顶支索上、帆角（tack）在船头，`position (0,0.42,0.44)`，顶点 `[0,0,0, 0,3.4,0, 0,-0.02,2.5]`；并补一根黑色前支索 `rod(steelDark, 0,4.0,0.4 → 0,0.36,2.94)`、桅杆底端从 y0.45 下探到 y0.2 插入甲板（甲板顶 0.27）、主帆 x 0.08→0.055 贴住桅杆（半径 0.06） | 障碍 r2.4（实时位置） |
| 系泊小渔船 | 3 | 码头凉亭外 `(167,27.5)`、北岸 `(58, northShore−7.5)`、南岸 `(52, southShore+7.5)`，随浪起伏 | 障碍 r1.7 |
| 巡航快艇 | 4 | 东：`(186,−22)` 16×30、`(146,84)` 18×8；北：`(48,−148)` 26×10；南：`(62,164)` 34×11（都避开小岛与岸线）；船头沿切线、随浪起伏 | 障碍 r2.0（实时位置） |
| ~~远岛 / 礁石~~ | 0（已删） | 原 9 组地图外远景岛影（东外海 5 组 + 北/南外海 4 组，rock + hedge 拼的不规则礁石 + 绿顶）已按要求整套删除，海平线只剩天空、薄雾和正常海面 | 见下方「地图边界缆绳」节 |
| 边界缆绳（2026-12） | 陆上 49 桩 / 96 段绳 / 3 块牌；海里 146 浮筒 + 4 个角标浮标 + 149 段浮绳 | 西侧 WORLD 边界木桩 + 双层下垂缆绳（连到南北水线），海里沿 ARENA 外框的红白浮筒 + 浮绳 + 四角带牌浮标 | 纯视觉、不加碰撞；绘制细节 / 调试字段见下方「地图边界缆绳」节 |
| 海鸥 | 10 | 东 6 组 + 北/南 4 组 `(−28,−136)(26,154)(−88,152)(−92,−142)` 盘旋。造型重做：流线白身 + 圆头 + 扇形尾羽合并成一个白网格，黄色尖喙，两段式翅膀（灰色内翼 + 深色翼尖，每只 4 片翼网格，`rotation.y=π` 镜像左翼），每只 6 个 mesh、共享几何与材质；动画 = 绕圈 + 高度起伏 + 转弯压坡度（`rotation.z = −cos(a)·0.32`）+ 拍翅/滑翔包络（`env = ((0.5+0.5·sin(0.42t+…))²`，拍翅时内翼 `0.13+0.58·env·sin(7.6t)`、外翼滞后 0.75rad，滑翔时展平为 0.13/0.07 上反角） | 不进障碍表 |
| ~~岸边泡沫圈~~ | 0（已删） | 原 24 个脉动白色 `RingGeometry(0.55, 1.0)` 圆环（`InstancedMesh`，名字 `shore-foam`，`renderOrder 2`）：栈桥木桩两侧 6 + 东水线 8 + 北岸水线 6 + 南岸水线 4，摆在 `waveY+0.09`（很多落在干沙 / 水线沙滩上），像奇怪的白色圆圈。已连同 `FOAM_N / foamSpots / foam` 建网格与 update 脉动整段删除，`__park.sea.counts.foam` 保留键名、值改为 `0`（兼容旧调试脚本） | 海面着色器自带的岸边泡沫带（`environment.js` 片元 `foamBand`，贴着水线自然淡出）、游泳涟漪 / 水花 / 气泡、快艇尾迹、钓鱼浮标水花均**保留** |
| 码头道具（静态合批） | 13 | 栈桥栏杆救生圈 4 组、摆渡浮桥护舷/轮胎/系缆柱 5 组、泊位旁系泊小浮标 2 个（`(108.2,40.4)(107.9,48.6)`） | 无碰撞体 |

- `waveY(x,z,t)`（`sea.js` 导出）与 `environment.js` 海面顶点着色器同公式，`off = smoothstep(0, 26, −coastI)`；改波浪/海岸线时两处要一起改。
- 调试：`__park.sea.counts`（`buoys 16 / sailboats 7 / skiff 3 / motorboats 4 / gulls 10 / farIslands 0 / reachableIslands 4 / foam 0`）、`__park.sea.islands`、`__park.sea.snapshot`（各类实时位置与 y）、`__park.sea.obstacleList(out)`、`__park.boundary`（`land / sea` 两组边界缆绳的数量与位置，见下节）。
- 实测（1440×900，Playwright，pageerror 0）：1.5s 内帆船位移 0.13–0.17m、快艇 3.0–7.0m、海鸥 3.5–5.8m；桌面 fps ≈144 / drawCalls ≈283（起步广场视角，三角 481k），触屏 844×390 fps ≈144；三面海岸截图见 `.agents/shots/L3-north-coast.png`、`L3-south-coast.png`、`L3-east-beach.png`。
- **岸边白色圆圈已删除（2026-12，用户反馈「靠近海的沙滩上，有白色圆圈，有点奇怪」）**：就是上表原「岸边泡沫圈」24 个 `shore-foam` 实例（`RingGeometry(0.55, 1.0)`，奶白 `0xfff6e8`、透明度 0.46–0.62，摆在 `waveY+0.09`，栈桥木桩两侧与东/北/南水线，不少正好落在干沙/水线沙滩上）。`sea.js` 里 `FOAM_N / foamSpots / foam` 的 InstancedMesh 创建与 `update()` 里脉动循环已整段删除，没有残留几何/材质；`__park.sea.counts.foam === 0`（键名保留兼容旧脚本）。保留：海面着色器的近岸泡沫带（`environment.js` `foamBand`，贴着水线自然淡出，不是圆圈）、`swimfx.js` 游泳涟漪/水花/气泡、快艇尾迹、钓鱼浮标水花。对比截图 `.agents/shots/foam-before-*.png` ↔ `foam-after-*.png`（1440×900 + 844×390，俯视/平视/正午/黄昏/夜晚，东岸/北岸/南岸）。

## 海风摩托艇（L2，`js/jetski.js`，`rides.jetski`）

- **舰队：3 艘可玩摩托艇**（`rides.jetski / jetski2 / jetski3`，`rides.jetskiFleet`，各自独立状态 / 各自泊位 / 各自互动锚点与设施）：
  | 艇 | 涂装 | 泊位（船头） | 互动锚点（干沙） | 小地图/导航 |
  |---|---|---|---|---|
  | `jetski` 珊瑚号 | 珊瑚红身 + 奶油白盖条 + 青绿侧条 + 芥末黄点缀 | 东岸 `(shoreX(44)+3.9 ≈ 110.71, 44)` 朝 +x | `(106,44)`「金湾沙滩·水线」 | `be_jet (102.5,44)` 节点 |
  | `jetski2` 青浪号 | 青绿身 + 奶油白点缀 + 珊瑚红侧条 | 北岸 `(30, northShore(30)−3.8 ≈ −126.60)` 朝 −z | `(30, northShore(30)+4.2 ≈ −118.60)`「北岸沙滩」 | 新增 `north_beach (2,−116)` 节点（连 `g_lookout`），从观景台北侧缺口走到北岸 |
  | `jetski3` 金浪号 | 芥末黄身 + 珊瑚红点缀 + 深蓝侧条 | 南岸 `(−30, southShore(−30)+3.8 ≈ 141.88)` 朝 +z | `(−30, southShore(−30)−4.2 ≈ 133.88)`「南岸沙滩」 | 新增 `south_beach (0,133)` 节点（连 `p_spawn`），从入口广场南侧缺口走到南岸 |
  - 每艘艇的泊位都有一组**醒目停靠标志**（静态并入 `B`）：沙地上 2.3m 彩色停靠圈（`steelCoral/steelTeal/steelYellow` + 白细圈）、一块「海风摩托艇 / JET SKI · 珊瑚号(青浪号/金浪号) · 骑上出发」双语小牌（`B.sign` → `drawSignText` 安全排版，牌面朝园区方向，两根立柱有碰撞）、一根 3.6m 彩色三角旗杆（`fabricCoral/Teal/Yellow`，杆有碰撞）、船头外侧 2 个同色系带小旗的航标浮标。
  - 互动：`interactables` 3 条（id `jetski / jetski2 / jetski3`，prompt「骑上摩托艇」，锚点半径 **6.4m**），`#prompt-text` 增加 `.pr-i[data-pr="jetski2|jetski3"]`；`fac` 3 条（`海风摩托艇 · 珊瑚号 / 青浪号 / 金浪号`），`navTargets` 31→33（导航终点仍是各艇初始锚点快照）；`tryInteract` 仍走 `rides[it.id]`，`ride.kind === 'jetski'` 统一 `toast('jetski')`。`rides.list` 含全部 3 艘（未乘坐时随浪起伏）；`main.js` 为每艘都挂 `setPlayer / onBump / onEdge`。`R` / `__park.teleport` 的 `returnJetskisHome()` 把**所有**艇与锚点复位回各自初始泊位。`__park.jetski`（珊瑚号状态）、`__park.jetskis`（3 艘数组）、`__park.jetskiFleet`。
  - **上艇判定（两种都算命中，取最近的一艘）**：① 到该艇的**动态锚点** < 6.4m 且高度差 < 1.6m；② 站在**艇身旁**：到艇本体 `(ride.x, ride.z)` 的水平距离 < **6.4m** 且 `|玩家 y − 艇 y| < 2.2`（`main.js findNearestInteractable()`，按 `id.startsWith('jetski')` 查 `rides[id]`）。锚点在艇停泊（未乘坐）时每 0.5s 由 `findStandSpot(艇位置)` 重新落到「离艇最近的干沙」并写回 `interactables` 的 x/z/y/r（`jetski.update`；东滩扫描上限从 x≤101 放宽到 x≤109，能落在水线旁的干沙）；`exit()` 时直接写成落点；`returnHome()` 复位为初始锚点。实测：东/北/南三处泊位在锚点、紧贴水线的浅水处、艇身旁 3–4m、北/南岸水线处都命中对应艇且 prompt 出现；走远 14m 不再提示；开出去/岛岸下艇后锚点即落在落点（如椰风岛 `(178.5, 81.8) r6.4`），原地再按 E 可回艇；`R` 后锚点回初始泊位附近（东 `(106.4, 42.5)`、北 `(30.2, −121.4)`、南 `(−29.8, 136.7)`，r 6.4）。
- **造型**：程序化 `GeoBuilder` 合并网格，艇身 / 点缀 / 侧条 / 座椅按上表配色（`_b / _a / _m / _s`），奶油白引擎盖条、青色仪表屏、镀铬灯框暖白前大灯（`glassLamp` 夜里发光）、车头两侧示廓灯、镀铬船头拖环、船尾喷口。**前风挡是真正的弯曲挡风板**：`CylinderGeometry(0.4, 0.4, 0.38, 10, 1, true, −0.62, 1.24)` 的一段圆柱弧面（青色半透明 `screen`，DoubleSide，向后倾 0.46 rad ≈ 26°），上/下沿各一根镀铬圆管 + 两根侧撑杆连到引擎盖；不再是球/椭球罩（之前那颗黑球是 `glass` 大球，已被替换）。握把位置不变（`L(−0.34,0.97,0.33) / R(0.34,0.97,0.33)`），正坐握把姿态保持（手–握把 0.108m）。
- **乘坐与坐姿**：`tryInteract` → `boardRide`；`audio.rideStart('jetski')`（走 `sfx` 总线）；`toast('jetski')`「摩托艇出发！…」。乘客挂 `seat (0, 1.08, -0.35, ry 0)`；`character.js` 的 `animate()` 在 `P.sitting` 时**不**写 `root.rotation`（`if (!P.sitting) root.rotation.set(LIE_PITCH*lb, P.heading, 0)`，见下方 N 组：L→main 合并丢过这行，N 组已恢复）；`P.setRidePose('jetski')`（`boardRide` 按 `ride.id` 调，`setSitting(false)` 清零）混出驾驶姿态：`armLx/armRx −1.0`、`armLz/armRz ∓0.12`、`foreLx/foreRx −0.42`、身体前倾 +0.14；`__park.player.hands()` / `rides.jetski.gripPositions()` 可验证；实测 `rootLocalRotY 0`、前向点积 1、`driveBlend 1`、手–握把 0.108m。摩天轮等其它乘坐 `driveBlend 0 / ridePose null`，不受影响。
- **驾驶**：`main.js` 乘坐分支把 `inp` 作为第 3 参传入 `activeRide.update(dt, t, inp)`。`thrust = inp.mf ?? (f − b)`（W/S、↑↓、摇杆上下）、`steer = inp.ms ?? (r − l)`（D/→ 与摇杆右 = +，A/← 与摇杆左 = −）。纵向 6.4 / 4.2 m/s²（9 / 7 制动），`MAX_F 14`、`MAX_R −4.2`，松手水阻 0.42·v + 0.55 m/s²。**转向**：前向 `(sin h, cos h)`，右侧向量 `(−cos h, sin h)`，`h` 增大是左转，所以右转执行 `h −= yawRate·dt`；`yawRate = steer·(0.25 + 0.95·min(|vf|/6,1))·1.15`，倒车取反；侧倾 `roll = +steer·spK·0.42`；速度存世界向量，转船头后分解出侧滑 `vl`（`exp(−5dt)` 衰减、封顶 `0.38|vf|+0.4`）。
- **海域（`ARENA`，三面海）**：外框 `x[−150, 226] × z[−200, 204]`（2026-12 随小岛扩建放大：椰风岛东缘约 208、听潮岛北缘约 −180、珊瑚岛南缘约 188，边界外留 16–20m 余量；常量已移到 `world.js` 导出、`jetski.js` 引用，海面浮筒围栏 `sea.js` 读同一份），再按 `coastI(x,z) > −3.2` 把艇从任何一段岸线（东/北/南 + 半岛两角）的浅滩推回海里（沿对应海岸法向）。外框撞到 = `onEdge('border')` →「已到海域边界，往回开吧」；浅滩夹取 = `onEdge('shore')` →「前面水太浅了，往回开吧」（静态池 `jetski-edge` / `jetski-shallow`，节流 1.5s，`edges`/`oob` 计数，**不动 `bumps` / `lastBump`**）。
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

## 海风帆船 / 海风快艇 / 海风小艇（每艘摩托艇旁各 1 艘，共用摩托艇驾驶系统）

需求：用户可乘坐的船太单一（除摆渡船只有摩托艇）。新增 **帆船 / 快艇 / 小艇 各 1 艘**，分别停在**三艘摩托艇旁边**，都能乘坐驾驶。实现上不另起一套：`jetski.js` 的 `createJetski(ctx, opts)` 增加 `def.variant`（`jetski | sailboat | speedboat | dinghy`）与 `BOAT_VARIANTS` 参数表，6 艘船走同一套状态机 / 碰撞 / 尾迹 / 相机 / 上下船逻辑。

- **泊位（`rides.js` `BOAT_DEFS`，`anchor` 为初值；未乘坐时每 0.5 s 由 `findStandSpot` 动态贴到最近干沙）**：

  | id | 名字 | variant | 泊位（船头） | 初始锚点 | 与旁边摩托艇距离 | 提示 / toast |
  |---|---|---|---|---|---|---|
  | `sailboat` 白帆号 | 海风帆船 · 白帆号 | sailboat | 东岸 `(shoreX(57)+4.6 ≈ 106.46, 57)` 朝 +x | `(shoreX(57)−1.4 ≈ 100.46, 57)`（实测贴岸后 `(101.55, 55.5)`） | 距珊瑚号 `(110.71,44)` 13.7 m | 「乘坐帆船」/「帆船启航！W/S 前进与减速 · A/D 转舵 · 按 E 靠岸下船」 |
  | `speedboat` 飞鱼号 | 海风快艇 · 飞鱼号 | speedboat | 北岸 `(43, northShore(43)−4.4 ≈ −126.64)` 朝 −z | `(43, northShore(43)+4.2 ≈ −118.04)`（实测 `(43.2, −120.84)`） | 距青浪号 `(30,−126.6)` 13.0 m | 「乘坐快艇」/「快艇出发！W/S 油门与倒车 · A/D 转向 · 按 E 下船」 |
  | `dinghy` 贝壳号 | 海风小艇 · 贝壳号 | dinghy | 南岸 `(−43, southShore(−43)+3.9 ≈ 141.98)` 朝 +z | `(−43, southShore(−43)−4.2 ≈ 133.88)`（实测 `(−42.8, 136.69)`） | 距金浪号 `(−30,141.88)` 13.0 m | 「乘坐小艇」/「小艇出发！W/S 前进与倒车 · A/D 转向 · 按 E 下船」 |

  - 每处泊位同样有静态停靠标志（并入 `B`，0 draw call）：2.3 m 彩色停靠圈（`STEELNAVY / STEELYELLOW / STEELMINT`）、双面小牌（帆船 `signTitle 海风帆船 / SAILBOAT · 白帆号 · 升帆出发`，快艇 `海风快艇 / SPEEDBOAT · 飞鱼号 · 踩下油门`，小艇 `海风小艇 / DINGHY · 贝壳号 · 慢慢出海`）、3.6 m 三角旗杆、船头 2 个带小旗的航标浮标；立柱 / 旗杆有碰撞（标签 `watercraft-sign / watercraft-flag`）。`signAudit` atlas cell 113（≤120）。
  - 装饰船（`sea.js` 的 7 艘帆船 / 3 艘小渔船 / 4 艘巡航快艇）不动；可乘坐的帆船是同款题材但更大（带船舱 + 双帆 + 珊瑚色前帆 + 垂旗），快艇是海军蓝 + 黄甲板流线船，小艇是白壳薄荷舷边木底小舟——与 `BUMP_NAME` 里装饰船的名字（`sailboat 帆船 / skiff 小渔船 / motorboat 快艇`）对应不变，**可乘坐的船互撞时的 tag 是 `jet / sail / speed / dinghy`**（`摩托艇 / 帆船 / 快艇 / 小艇`）。

- **手感（`BOAT_VARIANTS`，m/s）**：

  | 参数 | jetski（原值未动） | sailboat | speedboat | dinghy |
  |---|---|---|---|---|
  | maxF / maxR | 14 / −4.2 | **7.0 / −2.0** | **19.0 / −4.6** | **9.0 / −2.6** |
  | accF / accB（制动更强: accFRev / accBRev） | 6.4 / 4.2（9.0 / 7.0） | 2.6 / 1.6（3.4 / 2.6） | 11.0 / 3.8（13.0 / 9.0） | 4.4 / 2.6（5.6 / 5.0） |
  | 转向 yawBase+yawSp·spK × yawRate（spK 分母） | 0.25+0.95·(v/6) ×1.15 | 0.16+0.62·(v/4.5) ×0.8 | 0.24+0.88·(v/8) ×1.0 | 0.30+0.90·(v/5) ×1.1 |
  | 横向抓地 / 侧滑上限 | 5.0 / 0.38v+0.4 | 5.5 / 0.14v+0.25 | 4.6 / 0.46v+0.5 | 5.2 / 0.30v+0.35 |
  | 侧倾 roll·steer·spK + 缓摆 | 0.42 + 0.03·sin(1.3t) | 0.20 + 0.045·sin(0.9t) | 0.36 + 0.022·sin(1.5t) | 0.30 + 0.035·sin(1.25t) |
  | 碰撞半径 / 靠岸泊位离岸 / 泊位离岸 | 1.05 / 3.8 / 3.9 | 1.65 / 4.6 / 4.6 | 1.45 / 4.2 / 4.4 | 0.95 / 3.8 / 3.9 |
  | 尾迹强度 wakeMul / 尺寸 / 步距 / 水花 | 1 / 1 / 1 / 1 | 0.45 / 0.8 / 1.05 / 0（无） | 1.5 / 1.25 / 1.6 / 1.35 | 0.7 / 0.75 / 0.9 / 0.6 |
  | 相机 dist+sp·Δ / H+sp·Δ / lookAhead / lookY | 6.3+1.3 / 2.55+0.35 / 2.2 / 1.2 | 9.6+1.6 / 4.0+0.5 / 2.8 / 2.3 | 7.6+2.3 / 2.7+0.5 / 2.8 / 1.25 | 5.6+1.1 / 2.35+0.3 / 2.0 / 1.05 |
  | FOV 加成 / 相机平滑 | +6 / 7 | +3 / 4.5 | +9 / 7.5 | +4 / 7 |

  - 实测（1440×900 全油门直行）：帆船 1.24→2.36→3.60→4.82→6.01→**7.00**（~2.5 s 到顶）；快艇 5.38→10.60→15.64→**18.99**（~2 s）；小艇 2.26→4.38→6.51→7.69→**9.00**；摩托艇不变（2.5 s 约 10.3，封顶 14）。D 转向 h 减小、A 转向 h 增大，倒车反向；松手水阻滑停。
  - 尾迹 / 浮沉 / 浪花 / 边界预警（`WARN_DIST 14`、`edgeInfo`、`clampArena`）/ 小岛浅滩 / 栈桥 AABB / `sea.obstacleList` / 摆渡船 / 下船 `findStandSpot` / `R` 复位 全部沿用摩托艇代码；`exit()` 的靠岸偏移改用各船型 `parkOff`。

- **船互撞**：`createJetski` 接收 `opts.fleet`（`rides.waterFleet`，6 艘 ride 对象），`step()` 的碰撞子步里对其它船调用 `hitCircle(o.x, o.z, o.RADIUS, o.bumpTag)`（跳过自己）→ `onBump` → `toast('jetski-hit', {name})`「撞到「摩托艇 / 帆船 / 快艇 / 小艇」了，慢一点」。`BUMP_NAME` 新增 `jet / sail / speed / dinghy`。泊位间距 13–13.7 m，静泊互不接触。
- **造型（`buildVariantModel`，GeoBuilder 合并网格，按材质 1 mesh）**：
  - 帆船：海军蓝船底 + 白舷 + 珊瑚色水线带 + 木甲板 + 船舱（深色玻璃窗）+ 驾驶舱围板 / 木长凳 + 黄铜舵轮（白辐条，握点在轮缘 (±0.34, seatY−0.11)）+ 白色桅杆（高 6.44 m）+ 前后支索（无撑臂：原先桅杆 y3.7 处两根伸向 ±x 的撑杆末端没接任何支索，像悬空横杠，已删）+ **两套独立可动的帆装 `mainRig` / `jibRig`**（见下「BC2 / BC3」）：**奶油色主帆（脚部珊瑚色条）+ 珊瑚色前帆**，默认都**竖直贴在船身中线平面（局部 x = 0）**——帆脚 / 帆顶对正桅杆，帆桁水平沿龙骨方向 (0,1.76,0.55) → (0,1.72,−2.45)，左右对称、静止时不歪；帆脚珊瑚条做成 x ±0.012 双面；前帆三只角落在实体上（帆脚在桅脚 (0,0.90,0.85)、帆顶在桅顶支索 (0,5.10,1.09)、帆角在船头护栏中柱顶 (0,0.92,2.90)，缭绳竖直系回船首）；前支索下端落在护栏前柱顶 (0,0.92,2.90)、后支索落在船尾横梁顶 (0,0.86,−2.72)；**船头护栏 = 拱形镀铬管 + 3 根立柱，柱脚插进甲板 / 船首 10–12 cm**（(±0.36,1.75) 脚 y0.58 入甲板顶 0.68；(±0.28,2.35) 脚 y0.42、船首面 0.54；(0,2.90) 中柱 y0.30、船首面 0.41），**船头小灯（`headlightLamp` 镜头）装在护栏中柱顶 (0,0.90,2.97)**，**拖环贴在船首柱上 (0,0.12,2.93)**，桅顶旗挂到桅杆 (z 0.30)，舵在船尾下。
  - 快艇：海军蓝流线船身（1.96×1.1×6.1）+ 深色龙骨带 + 珊瑚水线带 + 黄色甲板带 / 侧闪光条 + 深蓝舷侧基座（`_s` 填住甲板带与船壳之间）+ 隆起的白色前甲板 + 尖船头 + **后倾弧面挡风玻璃**（`screen` 圆柱弧片 + 镀铬上下沿 / 立柱，立柱脚落在甲板 y0.56）+ 深蓝仪表台 + 黄铜舵轮 + 奶油色长椅（深蓝滚边，坐垫底 y0.60 落在甲板带上）+ 低矮后甲板 + 船尾横梁板（接船壳顶 0.25 与舷外机）+ 舷外机（整流罩 + 黄条 + 下机腿 + 螺旋桨）+ **船头护栏 = 7 点拱形镀铬管 + 5 根立柱，柱脚插进前甲板 / 船首 9–12 cm**（(±0.34,1.45) 脚 y0.40、甲板面 0.49；(±0.32,2.0) 脚 y0.38、面 0.48；(±0.20,2.55) 脚 y0.28、鼻尖面 0.36；中柱 (0,2.98) y0.30、鼻尖面 0.39），**船头大灯装在护栏中柱顶 (0,0.78,3.06)**，两枚黄色舷灯半埋在前甲板 (±0.30, 0.50, 1.95)，**船尾旗杆立在船尾横梁板上 (0.32, 0.5, −2.74) → 顶端 (0.32,1.36,−2.78)**、黄旗挂在杆上。
  - 小艇：珊瑚色船底 + 白色船壳 + 薄荷绿舷边扶手（tube 沿舷）+ 木地板 + 木坐板（前 / 后）+ 小白舵台 + 木轮（黄铜辐条）+ 两支收在舷边的木桨 + 小舷外机 + 船头拖环 + 船头小灯。
  - 座位标记（`def.seat = [y, z]`，约定同摩托艇：坐点 = 骨盆位置，手在 seat + (±0.34, −0.11, +0.68) = 舵轮下沿）：帆船 `(1.22, −1.75)`、快艇 `(1.23, −0.78)`、小艇 `(1.0, −0.55)`；`ridePose: 'jetski'` 沿用原坐姿（`boardRide` 已按 `ride.ridePose` 设，实测 `driveBlend 0.98–0.99`，双手落在舵轮缘）。每艘船新增 mesh：帆船 13 / 快艇 13 / 小艇 9（含 1 个尾迹 InstancedMesh），3 艘合计 +26 draw call 左右；全场景 drawCalls 实测 ~396–402（1440×900，headless swiftshader，128 fps，pixelRatio 1）。
- **音频（`audio.js`，全部走 `sfx` 总线，沿用摩托艇那套 triangle + 0.3 sawtooth → lowpass Q0.7，只是换算不同）**：`isWatercraft(id)` = `jetski*` 或 `sailboat / speedboat / dinghy`；`update()` 按船型：jetski 不变（58–128 Hz / 增益 0.020–0.090 / cutoff 210–650）；speedboat 62–154 Hz / 0.022–0.100 / 230–770；dinghy 50–94 Hz / 0.012–0.048 / 190–420；sailboat 仅船体低鸣 42–68 Hz / 0.008–0.028 / 170–290 + **新增帆声噪声环**（pink noise → bandpass 560 Hz Q0.55 → `sailGain`，帆船时 0.012–0.046、cutoff 520–940，其它船型为 0）。`rideStart`：快艇更响的 triangle 56→140 + 水声；帆船 0.5 s 低通噪声风帆声（无引擎）；小艇短促轻“突突”（46→74）。`rideStop` 把 `jetskiGain / sailGain` 归零。`audio.engine` 增加 `sail:{gain,cutoff}`。实测：帆船 满速 `gain 0.028 / freq 68 / cutoff 290 / sail 0.046@940`；快艇 `gain 0.094 / freq 62→154`（满速约 0.10）；小艇 `gain 0.0398 @ 7.4 m/s`。
- **夜间前照灯（`headlights.js`）**：`rigs` 对 `rides.waterFleet` 逐艘按 `ride.lightType` 取 `SPEC`：`speedboat` 船头大灯（lamp `(0,0.78,3.06)`，外锥长 15.5 / 内锥 10.5 / 光斑 5.4×13 / op 0.34，与原摩托艇同一档亮度上限）、`sailboat` 船头小灯（lamp `(0,0.90,2.97)`，外锥 7.0 / 内锥 4.5 / 光斑 2.6×5.6 / op 0.20）、`dinghy` 船头小灯（lamp `(0,0.52,1.72)`，6.0 / 3.8 / 2.2×4.8 / op 0.18）；`jetski` 原 SPEC 不变。**仍只在玩家乘坐时亮**（停放全灭：`visibleCount 0 / occupied null`），`snapshot.beamOpacity` 增加 `speedboatOuter/Inner / sailboatOuter/Inner / dinghyOuter/Inner`；水面光斑高度判定从 `type==='jetski'` 改为 `type !== 'moto'`。
- **接入**：`index.html` 提示条静态池新增 `data-pr="sailboat|speedboat|dinghy"`（「乘坐帆船 / 乘坐快艇 / 乘坐小艇」），toast 池新增 `sailboat|speedboat|dinghy`（出发提示）；`main.js` `isBoatInteractable(id)`（`jetski*` 或 `rides[id].kind === 'jetski'`）统一替代 `id.startsWith('jetski')`，用于游泳过滤与上船判定；`toast(ride.toastKey)`、`smooth = ride.camSmooth`、FOV 用 `ride.maxF / ride.fovAdd`；`returnJetskisHome` / `headlights` / `rides.list` 改走 `rides.waterFleet`（`rides.jetskiFleet` 仍只含 3 艘摩托艇，兼容旧字段）。**设施 / 导航**：`inter` 6 条、`fac` 6 条（icon `sailboat / speedboat / dinghy`，`kind: 'ride'`）→ 小地图标记、大地图侧边栏、目的地列表、设施介绍卡全部自动带出（导航终点用各自锚点）。`rides.list` 含全部 6 艘（未乘坐时随浪起伏）。小地图玩家箭头 / 视角扇形仍走 `player.root.matrixWorld` + `camera.getWorldDirection()`，上船即跟随船头。`R` / `__park.teleport` 复位全部 6 艘。
- **调试**：`__park.boats`（6 艘状态数组）、`__park.boatFleet`（6 艘 ride 对象）、`__park.sailboat / speedboat / dinghy`（state），`__park.jetski / jetskis / jetskiFleet` 保持原样（3 艘摩托艇）；每艘 `state` 增加 `id / variant / name / maxF / radius`；`__park.rides.sailboat.debugSet(x,z,h)` 等同样可用。
- **实测（Playwright headless Chrome 1440×900 + 844×390 触屏，pageerror 0）**：
  - 岸边：走到三处锚点 → `nearest` 分别为 `sailboat / speedboat / dinghy`，`prompt` 为「乘坐帆船 / 乘坐快艇 / 乘坐小艇」；按 E → `mode riding / activeRide` 对应；toast 文本正确；`ridePose 'jetski'`、`driveBlend 0.98+`；触屏 844×390：提示条与 `.topright / .chiprow / #minimap / #jet-warn / #toast / #fac-tip / #nav-hud` 全部零重叠、`scrollWidth 844 = clientWidth`，点提示条上船、摇杆上推前进（vf 4.3 / 18.4 / 7.4）、点「互动」下船落干沙。
  - 速度 / 转向 / 尾迹 / 松手滑停：见上表；边界 `debugSet(218,70,π/2)` 全油门 → 提前预警（margin 0.5–2.6 m 时 `warn && warnKind='border'`）→ 停在 `x=226.00`、`edge='border'`、顶部 #jet-warn 显示 border；北岸浅滩 `debugSet(10,−136,0)` → `warnKind='shore'` → 停在 `z≈−126.5`（北岸 −123.3 − 3.2）、`edge='shore'`，HUD 显示 shore；撞同岸摩托艇 → `lastBump='jet'`、`lastBumpName='摩托艇'`、toast「撞到「摩托艇」了，慢一点」；快艇撞栈桥 → `pier` /「撞到「栈桥」了，慢一点」。
  - 下船 / 再上：`E` → 干沙 `(102.73, 0, 52.5) onGround true`，锚点跟着挪到落点附近，提示重现「乘坐帆船…」，再 `E` 回到船上；`R` → 船回各自泊位（`x/z == home`）。
  - 夜间：`setTime(1)` 后停放 `occupied null / visibleCount 0`；上船 → `occupied = id`、`visibleCount 1`、光斑 / 光束不透明度和船型匹配（帆船 pool 0.20 / beam 0.062，快艇 0.34 / 0.086，小艇 0.18 / 0.056）；下船即灭。
  - 回归：珊瑚号「骑上摩托艇」→ 上艇 → 2.5 s 10.3 m/s（≤14）；摆渡船提示 / 上船正常；游泳（帆船停在 116,57，玩家在 121,57 游泳）→ 提示「乘坐帆船」→ E 上船；东滩 `(108,70)` 朝海仍有 `fishSpot (110.2,70)`「抛竿钓鱼」。
  - 截图（`.agents/shots/`）：`boats-berth-{sailboat,speedboat,dinghy}-1440x900.png`（岸边提示）、`boats-berth-{…}-side.png`（3/4 侧视）、`boats-{…}-drive-1440x900.png`（驾驶追尾）、`boats-{…}-touch-844x390.png` / `boats-{…}-touch-drive-844x390.png`、`boats-{sailboat,speedboat,dinghy}-night.png`（夜间灯）。


### BC 返工：船头杆 / 灯 / 圆环贴合船体 + 装饰帆船前帆修复

用户反馈：快艇前面的「铁杆子」、帆船的「铁杆子 + 灯 + 圆环」和船体分离；装饰帆船（NPC 帆船）的彩帆正常、白帆和黑色桅杆完全分离。

- **根因**：
  1. 快艇：船头护栏 `tube(chrome, [[±0.5,0.70,2.15], [±0.3,0.82,3.05], [0,0.84,3.4]])` 是悬空拱杆（船首实际表面 y≈0.49 → 0.25），船头灯座 `(0,0.68,2.56)` 与两枚舷灯 `(±0.33,0.52,2.32)` 也悬在船壳上方 0.2–0.3 m；船尾旗杆 `(0,0.7,−2.72)` 起点高于船尾壳顶（0.25）。
  2. 帆船：护栏 `[[±0.42,0.86,2.2], [±0.3,0.98,2.85], [0,1.0,3.1]]` 悬空（船首面 0.41–0.59）、船头灯座 `(0,0.74,3.02)` / 镜头 `(0,0.74,3.07)` 在船壳之外 0.36 m、拖环 `(0,0.36,3.24)` 在船首之外（船首 z 到 2.95）；前支索端点 `(0,0.82,3.15)`、后支索端点 `(0,0.84,−2.86)` 也都悬在船外。
  3. 装饰帆船（`sea.js`）：前帆 `sail-jib` 的几何是 `[0,0,0, 0,2.8,0, 0,0,1.7]` + `position (−0.06,0.95,2.05)` —— 竖边在 z=2.05，离桅杆（z=0.4）1.65 m，整个白帆飘在船头前面；主帆在 x=0.08（离桅杆 8 cm）；桅杆底 y=0.45 悬在甲板（顶 0.27）上方 0.18 m。
- **改法**：见上两条造型描述（护栏改拱形管 + 立柱插进甲板、灯改挂护栏中柱顶、拖环贴船首、支索两端落在护栏 / 船尾横梁、船尾横梁板托住旗杆与舷外机）；装饰帆船前帆改成三角帆（帆脚在桅脚、帆顶在桅顶支索、帆角在船头），补前支索、桅杆底插入甲板、主帆贴桅杆。`headlights.js` 的灯位同步：`speedboat` lamp `(0,0.78,3.06)`、`sailboat` lamp `(0,0.90,2.97)`。
- **程序化量间隙**（`bc-before.mjs` 脚本：对每艘船的几何顶点建 0.08 m 船壳高度场，取船头区部件网格顶点到船壳顶面的最小间隙；灯镜头到镀铬灯座 / 护栏的最小 3D 距离）：

  | 船 / 部件 | 改前最小间隙 | 改后最小间隙 |
  |---|---|---|
  | 帆船 镀铬护栏（`chrome`，含立柱） | **+0.179 m**（悬空） | **−0.378 m**（柱脚插入船壳） |
  | 帆船 船头灯镜头（`headlightLamp` → 船壳） | **+0.358 m** | +0.463 m（不再直接碰船壳，改为装在护栏中柱上） |
  | 帆船 灯镜头 → 镀铬件最小距离 | — | **0.017 m**（贴在灯座上） |
  | 快艇 镀铬护栏（`chrome`） | 护栏脚 y0.68–0.70 ÷ 船首面 ≤0.49 → **≥ +0.19 m**（悬空） | **−0.334 m**（柱脚插入船壳） |
  | 快艇 船头灯镜头 → 镀铬件 | — | **0.018 m** |
  | 快艇 舷灯（`_a`，船头区） | +0.25 m 以上 | **−0.188 m**（半埋在前甲板） |
  | 小艇 镀铬件 / 灯（未动） | −0.224 / +0.008 | −0.224 / +0.008（灯→镀铬 0.011） |
  | 装饰帆船 7 艘 前帆顶点到桅杆轴最小水平距离 | **1.65 m**（z 2.05–3.75） | **0.04 m**（z 0.44–2.94，帆顶 / 帆脚贴桅杆与支索） |
  | 装饰帆船 7 艘 主帆到桅杆轴 | 0.09 m | 0.07 m |

  （快艇「改前」的护栏间隙按原坐标与船壳解析面算：护栏点 (0.5,0.70,2.15) 处船壳顶 0.30 → 0.38 m；(0.3,0.82,3.05) 处 0.26 → 0.54 m。）
- **回归**：三艘新船上下船 / 驾驶 / 边界 / 撞船 / 夜间灯 / 游泳上船 / 钓鱼点（`boats-verify.mjs`）与触屏（`boats-touch.mjs`）全部重跑通过，pageerror 0；`check:games` / `type-check` / `test:run`（78）/ `build` / `test:e2e`（8）全绿；drawCalls ≈ 400、fps ≈ 140（1440×900 headless）。
- **截图**（`.agents/shots/`，改前 / 改后同名加 `bc-before-` / `bc-after-` 前缀，旧图未删）：`bc-{before,after}-speedboat-bow-front34 / -bow-front / -side / -rear34`、`bc-{before,after}-sailboat-bow-front34 / -bow-front / -side / -rear34`、`bc-{before,after}-dinghy-bow-front34 / -side`、`bc-{before,after}-deco-sailboat-a / -b / -c`、`bc-{before,after}-deco-sailboat-a-side / -e-side / -f-side / -d-side`。


### BC2 / BC3：帆船拆掉桅杆横杆 + 帆随转向摆动 + 默认帆面改回竖直居中

用户反馈 1：「帆船杆上怎么有一个横的杆，正常吗？左右移动时帆船的帆是不是也需要动？」→ 反馈 2：「帆船默认的帆为什么不是直的，而是斜的？如果异常就改一下。」

- **根因**：
  1. 横杆：桅杆 y=3.7 处两根 `gb.rod('steelWhite', 0, 3.7, 0.55, ±1.0, 3.7, 0.55, 0.028, 5)` 是「撑臂（spreader）」，但末端没有任何侧支索连到船舷，视觉上就是一根悬空横杠。
  2. 帆不能动：主帆 / 前帆 / 帆桁 / 前帆缭绳原先全合并在船的静态 `GeoBuilder` 网格里（按材质各 1 个 mesh），无法单独旋转。
  3. 帆是斜的：BC 返工时为了让追尾视角能看见帆，把主帆 / 珊瑚条（及帆桁）烘进了 `ry = −0.3 rad`、「前帆」烘进了 `ry = −0.12 rad` 的「顺风对开」角，并把帆脚放到 +x / 前帆角放到 −x 外侧（珊瑚条 x 0.065、前帆缭绳连到护栏 −0.20 处）——静止时看起来就是斜着歪向一边。
- **改法**（`jetski.js` sailboat 分支）：
  - **删掉两根撑杆**（`static:steelWhite` 在 y 3.6–3.8 区间 |x|>0.3 的顶点数 改前 >0 → 改后 **0**；桅杆本身该高度仍有 48 个顶点）。
  - 船体静态 `gb` 只留船壳 / 甲板 / 船舱 / 舵轮 / 桅杆 / 前后支索 / 船头护栏 + 灯 + 拖环 / 舵 / 桅顶旗；新增两个独立 `THREE.Group` 挂在 `boat` 下（各自一个 `GeoBuilder`）：
    - `sail-rig-main`，pivot = 帆桁根部 `(0, 1.72, 0.55)`：帆桁 `rod(steelWhite, 0,0.04,0 → 0,0.0,−3.0, r0.055)`（水平、沿龙骨、x=0）；主帆三角 `[0,0,0, 0,4.5,0, 0,0,−2.95]` `geo(canvasCream, …, 0, 0.06, −0.07, ry 0)`（帆面 x=0，帆缝在桅杆 z 0.48，帆脚到 z −2.47）；珊瑚脚条同几何 `height 0.62` 放两面 `x = ±0.012`（`fabricCoral`）。
    - `sail-rig-jib`，pivot = 桅脚 `(0, 0.90, 0.85)`：前帆三角 `[0,0,0, 0,4.2,0.24, 0,0.02,2.05]` `geo(fabricCoral, …, 0,0,0, ry 0)`（帆面 x=0，帆顶在支索 (0,5.10,1.09)、帆角在护栏中柱顶 (0,0.92,2.90)）；缭绳改为竖直 `rod(steelWhite, 0,0.02,2.05 → 0,−0.34,2.05, r0.012)` 从帆角系回船首。
  - **每帧动画**（`placeBoat()` 末尾，只动视觉、不碰物理 / 航速；`spK = |vf|/maxF`）：
    - `mainRig.rotation.y = 0.28·steer·spK + 0.6·roll + 0.02·sin(1.4t)`
    - `jibRig.rotation.y  = −0.22·steer·spK + 0.5·roll + 0.022·sin(1.1t + 1)`
    - `scale.x = 1 + 0.10·spK + 0.035·sin(2.3t)·(0.3 + 0.7·spK)`（鼓帆；停船只剩 ±0.01 的轻颤）
    - 静止 / 直行（steer 0）时只剩 roll 的缓摆 + 正弦风摆：主帆 ±0.047 rad（±2.7°）、前帆 ±0.045 rad（±2.5°），均值 ≈ 0；转向时 main 到 ±0.38–0.46 rad、jib 到 ∓0.13–0.19 rad，松手滑停后 0.5 s 内回到居中轻摆。
  - `ride.state.sail = { main, jib, bulge }` 暴露实时帆角（调试 / 验收用；摩托艇 / 快艇 / 小艇为 `null`）。船 mesh 数：帆船 13 → 17（主帆组 3 + 前帆组 2，拆走了静态 canvasCream / 部分 fabricCoral、steelWhite）。
- **实测**（Playwright，`bc3-sail-straight.mjs` + `bc2-sail.mjs`，pageerror 0）：
  - 几何：主帆 / 前帆布料顶点 max|x| = **0**（rig 局部中线平面）、珊瑚条 x 范围 [−0.012, +0.012] 对称、帆桁 x ∈ [−0.055, +0.055] 且沿 z 0 → −3.0 水平、主帆 z ∈ [−3.02, −0.07]、前帆 z ∈ [0, 2.05]（+pivot 0.85 → 船首 2.90）、撑杆离轴顶点 **0**。
  - 停泊默认：main ∈ [−0.021, −0.006]、jib ∈ [−0.024, +0.010] rad（|max| ≤ 0.024，均值 ≈ −0.012）、bulge ∈ [0.990, 1.010] → 截图 `bc3-sailboat-default-{chase-1440x900,chase-hudless,side,front,top}.png`：追尾 / 侧面 / 正面 / 俯视均为竖直居中、左右对称，桅杆无横杆。
  - 全油门直行（steer 0，vf 7.0）：main ∈ [+0.017, +0.036]、jib ∈ [−0.014, +0.018] rad（仍 ≤ 0.04，只是轻摆），bulge 1.075。
  - 右转 D（steer +1、roll ≈ +0.17、vf 7）：main **+0.38**、jib **−0.157** rad；左转 A（steer −1、roll ≈ −0.20）：main **−0.394**、jib **+0.127** rad；松手停船：main ∈ [+0.002, +0.014]、jib ∈ [−0.026, +0.040]、vf → 0（帆不影响航速）。
  - 截图：`bc3-sailboat-turn-D-chase.png`、`bc3-sailboat-straight-chase.png`（静止见上）；BC2 回归 `bc2-sailboat-turn-{D-chase,D-side,A-chase}.png`、`bc2-sailboat-berth-side.png` 一并按新几何重截。
  - 回归：`boats-verify.mjs`（三船上下船 / 速度 / 转向 / 边界 / 撞船 / 夜间灯 / 游泳上船 / 钓鱼 / 摩托艇+摆渡船）**ALL CHECKS PASSED**、`boats-touch.mjs` **ALL TOUCH CHECKS PASSED**；`check:games` / `type-check` / `test:run`（78）/ `build` / `test:e2e`（8）全绿；drawCalls ≈ 399–402、fps ≈ 139（1440×900 headless，pixelRatio 1）。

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

## 夜晚圆月 → 弯月（天空球月相）

- **现状/根因**：天空球片元（`environment.js`）里太阳和月亮共用一颗圆盘：`disc = smoothstep(0.99935, 0.99975, dot(d, sunDir))`，而 `sunDir = normalize(mix(mix(uSunDir, uNoonDir, z), uMoonDir, n))` 夜里（`n = uNight → 1`）正好混到 `uMoonDir`，所以夜里就是一轮满月圆盘（半亮角半径 ≈ 1.72°，`1.28°–2.06°` 柔边）。没有独立的月亮 sprite/mesh。
- **改法**（只改天空球片元 `disc` 一段，其余 uniform / 光晕 / 云层 / 星空着色器不动）：
  - 在 `sunDir`（夜里即 `uMoonDir`）的切平面上做两圆月相遮罩：`p = vec2(dot(d, mRt), dot(d, mUp))`（`mRt = normalize(cross(up, mAx))`、`mUp = cross(mAx, mRt)`，`|p| ≈ sin(离月亮中心的角)`）。
  - 外圆半径 `R = 0.030`（= 原圆盘 1.72° 半亮半径，**月亮大小/位置完全不变**），软边 `E = 0.0068`（= 原圆盘 0.78° 的 smoothstep 宽度，1440 宽 58° FOV 下约 3–4 px，无硬锯齿）。
  - 暗圆（"咬掉"的部分）同半径 `R`，圆心 `biteC = -lTan * 0.46 * R`：`lTan` 是「太阳在夜里的方向」`normalize(vec3(uSunDir.x, -abs(uSunDir.y), uSunDir.z))` 投到月亮切平面的单位向量（太阳落到地平线以下的方向），负号把它放到背阳侧 → **亮面（月牙）朝向太阳落下去的方向**（桌面截图里亮面朝屏幕右下/偏右，屏幕投影太阳方向 11.7°，实测亮区质心方向 9.4°）。`0.46R` 偏移对应几何亮区 ≈ 29%、按亮度阈值实测 ≈ 44–47% 的月面。
  - 遮罩：`inDisc = 1 - smoothstep(-E, E, length(p) - R)`（外圆内）、`outBite = smoothstep(-E, E, length(p - biteC) - R)`（暗圆外），`disc = mix(discFull, inDisc * outBite, phaseK)`，`phaseK = smoothstep(0.30, 0.80, uNight)`：黄昏/正午 `phaseK = 0` → 太阳仍是圆盘（切换时段时月牙随 `uNight` 平滑长出来，不跳变）。
  - 月亮色调（`sunC` 夜间 `(0.55,0.66,0.95)`）、`glow`/`halo` 光晕公式、云层（在 `disc` 之后按 `cov` 混 86%，仍能遮挡月亮）全部保持原样；**没有新增假星星**。
  - 星空遮罩不改：仍是 `1 - smoothstep(0.992, 0.9985, dot(dir, uMoonDir))`（3.14° 内全遮，外扩到 7.3° 淡出），而月牙外缘最远 2.06° < 3.14° → **月牙/暗面上不会出现星星**，也没有把遮罩放大（盘内 0 颗、淡出内圈 1 颗，与改前一致；`starInfo.moonMask = [0.992, 0.9985]` 不变）。
- **实测**（Playwright headless Chrome，1440×900 + 844×390；`__park.freeCam` 把相机放在玩家上方 y=6 对准天空球（球心在玩家 y=0）上的月亮点，等待 `#help` 关闭与时段 toast 消失，冻结 `uTime` 到该方向云量最小的时刻；改前=拦截 `environment.js` 返回 HEAD 版本。脚本 `.agents/moon-probe.mjs before|after`，数据 `.agents/moon-probe-{before,after}.json`）：
  - 夜晚月亮（桌面）：亮区占同半径圆盘 **46.7%**（改前 98.5%），外接半径 **28.0 px**（改前 28.0，大小不变），亮区质心偏移 0.38R 且方向指向太阳投影（9.4° vs 11.7°）；外缘 80%→20% 过渡宽 median **3.0 px** / p90 3.25 px（改前圆盘 2.5 px、黄昏太阳 3.25 px，无硬边），最大相邻像素跳变 0.095（对比度 0.32）。
  - 触屏 844×390：亮区 **43.9%**（改前 90.3%），外接半径 12.4 px，边缘 2.0 px，质心偏移 0.355R。
  - 回归：**黄昏**太阳仍圆（fill 0.682 / R 33.3 px，与改前一致），月亮方位无圆盘（area 0，peak 0.589 vs bg 0.569）；**正午**太阳圆（fill 0.990 / R 28.44 px，与改前一致），月亮方位无圆盘（area 0，peak 0.672 vs bg 0.660）→ 白天看不到弯月、太阳不受影响。
  - 云遮挡：扫 `uTime` 380–480，云飘过月亮时 60×60 区最大亮度 0.976 → 0.948、均值 0.755 → 0.681，弯月形状不变（云仍在 disc 之后混合）。
  - 性能：桌面 fps 131.2 / frameMs 7.62 / drawCalls 113（改前 140 / 7.14 / 113，同视角同脚本，无新 draw call、无每帧分配）；触屏 fps 135.9 / 7.36 / 113；pageerror 0、console error 0、无 shader 编译错误（`check:games` 27 文件 / 28 段脚本，`test:run` 78 passed，`build` 全绿）。
- **截图**（`.agents/shots/`，旧图保留）：改后 `seabreeze-moon-night-after-{desktop,mobile}.png` + `-crop.png`、`seabreeze-moon-night-play-after-{desktop,mobile}.png`（常规游玩视角仰拍）、`seabreeze-sky-dusk-after-*.png`、`seabreeze-sky-noon-after-*.png`、`seabreeze-moon-night-clouded-after-desktop.png`；改前同名 `*-before-*`。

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
- **音乐**（`audio.js`，全部走 `music` 总线，不直连 destination）：`main.js` 把 `showLevel / showT / showActive` 放进 `audio.update` 的 `pos`；`music` 总线固定增益 1.0，灯光秀走子增益 `showGain = 0.62·showLevel·showProx`（见「音乐按距离衰减」一节；`showProx` 按玩家到 4 个声源锚点的最近距离衰减）。`showT` 每 0.25 s 一步（120 BPM 八分音符）：三角波旋律（`SHOW_MEL` 32 步）+ 低音（`SHOW_BASS`）+ 每 4 s 换一次的双音铺底（`SHOW_CHORD`）+ 每拍软底鼓（sine 118→46 Hz）+ 反拍高通 hi-hat（噪声 gain 0.022·level）；每步增益都乘 `showLevel`，随淡出平滑消失。开演瞬间 `audio.showStart()` 在 `sfx` 总线播一串四音上行提示（C-E-G-C）。
- **不打断玩法**：灯光秀不碰玩家 / 相机 / 交互状态机，乘坐、开摩托艇、导航、地图、清屏全部照常；清屏（`body.hud-hidden`）下 `V / P` 与其它键一样被拦截（只剩 `U` 恢复）。帮助弹窗打开时同样被模态吞掉；地图打开时 `V / P` 仍可用（和 `N` 同级）。
- **toast（静态池，翻译兼容）**：`#toast .toast-i[data-k="show-start"]`「夜间灯光秀开始了！喷泉、摩天轮轮缘灯、舞台光束与主街串灯随音乐律动」（3.4 s）、`show-stop`「灯光秀已停止 · 按 V 或点「灯光秀」可重新开始」（2.2 s）。`body.show-on` 与 `#btn-show.on` 同步。
- **性能**：灯光秀新增 draw call = 1（轮缘 Points）+ 1（串灯 Points）+ 4（舞台光束）+ 1（舞台灯带）= **7**，外加演出期间最多 2 盏 `SpotLight`（`visible=false` 时不计入前向灯循环）；每帧只写 uniform / 颜色数组（72 + ~灯泡数 + 14 个颜色），几何与材质只建一次。无头 Chrome 1440×900 实测 fps **142**（开 / 关一致）。

### 2. 巡游（Parade）

- **队伍**：11 个成员 —— 领队（高礼帽 + 旋转指挥棒）、2 名旗手（珊瑚 / 青绿旗）、气球小贩（3 只飘动气球）、鼓手（胸前鼓 + 交替鼓槌）、小丑（尖帽 + 头顶 3 颗杂耍球）、4 名舞者（挥臂 + 蹦跳）、末尾 1 辆花车（珊瑚车身 + 奶油饰条 + 青绿侧板 + 4 轮 + 条纹顶棚 + 金色前后拱 + 音箱 + 5 颗气球 + 2 名乘员 + 旋转金色星徽 + 12 点 additive 灯）。全部程序化低多边形，配色沿用游乐园色板。
- **路线**（闭合 `CatmullRomCurve3`，`closed = true`，`centripetal`；`parade.routePoints` 可读）：入口广场掉头（`(0,107)`）→ 主街西侧车道 `x=-1.8`（z 98 → -4）→ 弯向东侧绕开 `(-3.2,-24)` 路灯 → 绕中央花园喷泉环（圆心 `(2,-45)`，半径在 **10.6–12.6 m** 之间摆动：依次避开 60°/120° 的 `r 10.4` 路灯、145° `r 12.4` 的树、8° `r 13.1` 的导览牌、173° `r 12.6` 的牌、`r 14.2` 的 10 个垃圾桶与喷泉 `r 8.55` 碰撞圆）→ 主街东侧车道 `x=+1.8` 返回 → 广场掉头。**路线长度 357.1 m**。
- **节奏**：`PARADE.lapSeconds = 80` → 速度 `speed = 357.1 / 80 = 4.46 m/s`（按路程推进，帧率无关）；跑完一圈休息 `gapSeconds = 10 s` 后自动再出发（约每 90 s 一趟）；页面加载后 `firstDelay = 8 s` 自动第一趟。**手动**：右上第二行 `#btn-parade`（`.parade-i[data-p="off|on"]`：`♪ 巡游` ↔ `♫ 巡游中`，`.on` + `aria-pressed`）或快捷键 **`P`**：未行进时立刻出发，行进中按 = 停止（若用 `__park.paradeStart()` 则在行进中重开、`s = 0`）。开始 toast `parade-start`「巡游开始啦！队伍正从入口广场沿主街走向喷泉环」（3.4 s）+ `audio.paradeFanfare()`（`sfx` 总线四音 + 长音号角）。
- **动画**：10 个行走角色复刻 `npc.js` 的 1.9 m 比例骨架（腿 / 臂 / 躯干 / 头 / 帽 7 个 `InstancedMesh`，共 10 实例）；步态相位按路程推进（每 1.85 m 一个完整两步周期，腿摆 ±0.5 rad、弹跳 0.05 m），各角色用局部姿态覆盖：领队高抬腿 + 右臂持棒上举（拍点小泵动 + 小圆锥 twirl，见下）、旗手右臂上举、气球小贩举手、鼓手双臂交替（`sin(elapsed·9.5)`）、小丑蹦跳 + 摇头、舞者双臂交替挥动；
- **角色附件挂接（Y 组返工，帽子 / 指挥棒 / 杂耍球）**：
  - 骨架新增三个挂点：`hatTopN` / `hatClownN` 是 `headN`（头部节点）的子节点，本地 `y = HAT_LIFT = 0.115`（头球半径 0.125 → 帽底压进头顶 1 cm，不留缝不漂浮）；`batonN` 是 `armR`（右臂节点）的子节点，位于手部 `(0.05, -0.56, 0.10)`。每帧 `root.updateMatrixWorld(true)` 后直接 `node.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)` 把帽 / 棒摆到世界位置 → 自动继承行走弹跳、躯干前倾、头部左右摆动与整体缩放（旧版是**手写世界坐标** `gy + 2.08·scale`，比头顶高 0.4–0.5 m 且不跟 bob / 头部旋转）。
  - **领队指挥棒（BF 组返工）**：旧版问题（用户反馈「杆的运动轨迹很奇怪」）——棒几何是**以中心为原点**的对称杆，`batonN.rotation.set(0.3 + 0.22·sin(elapsed·3.1), 0, elapsed·6.5)` 让棒在**手心上像螺旋桨一样**绕垂直手臂的轴 6.5 rad/s 自转并叠加 X 轴慢摆，同时右臂用 `armRx = -1.15 + 0.45·sin(2·ph)` 按 **2 倍步频（≈4.8 Hz）**来回甩 ±0.45 rad（手上下 1.09 m）；结果棒端轨迹是「高频甩手 + 不随节拍的自转 + 摆动」的叠加，棒端到头顶心最近 **0.199 m**（头半径 0.134 + 棒端球 0.06 = 0.194，几乎擦/穿头）。新版：
    - 几何：握点在棒**下端**（局部原点），杆 +0.03…0.81、远端球心 0.84、外端 `BATON.radius = 0.90`（×leader scale 1.07 = 0.963 m）；`batonN` 仍挂在 `armR` 的手位 `(0.05, -0.56, 0.10)`，所以**握点到手恒为 0**。
    - 轨迹：**行进乐队小圆锥 twirl** —— 棒从握点指向 `d(φ) = a·cos(cone) + (u·cosφ + v·sinφ)·sin(cone)`，`a = normalize(0.12, 1, 0.22)`（近竖直、略偏右前，离竖直 14.1°）、半锥角 `cone = 0.44 rad`（25.2°），φ = 2π·`par.t` / `BATON_PERIOD`，`BATON_PERIOD = beats·60/bpm = 2·60/150 = 0.8 s`（**每 2 拍一圈，7.854 rad/s 匀速**，用 `PARADE.bpm = 150` 与 `audio.js` 的 `PARADE_STEP = 0.2 s` 对齐；`par.t` 归零重开 → 相位锁音乐拍点，不再用 `elapsed`）。棒尖绕握点上方 0.871 m 处的圆心画半径 **0.410 m** 的圆（`0.963·sin 0.44`），棒身始终指向上方（离竖直 11°–39°）。
    - 方向在**角色本地系（仅 root yaw）**里给定，再用 `batonN.quaternion = (R_root·R_torso·R_armR)⁻¹ · R_root · q(UP→d)` 换算到 `armR` 子节点 —— 躯干左右摆和手臂泵动只带着握点走，不会晃锥轴。
    - 右臂：`armRx = -1.15 + 0.05·sin(2π·bpm/60·par.t)`（拍点上的 ±0.05 rad 小泵动，2.5 Hz），`armRz = +0.30`（外展，让 twirl 远离头/礼帽）；左臂仍按步态正常摆。
    - 实测（Playwright 1440×900 与 844×390 触屏各 170 帧，`bf-probe.mjs`）：握点–手 **0.0000 m**（`batonPivotToHand = 0`）；`|tip − grip|` 0.962–0.964 m；棒尖圆半径 **0.409–0.411 m**、锥半角 25.15–25.28°、轴向高 0.870–0.872 m；角速度线性拟合 **−7.854 rad/s（1.250 rev/s）**、拟合残差 rms 0.15° / max 0.34°（完全匀速）；逐帧棒尖轴转角均值 1.1–1.2°/帧（p95 2.3°，随 dt 缩放，无跳变）、棒尖速度（按 `par.t` 折算）均值 4.9 m/s、p95 7.55 m/s、max 8.9 m/s（= 自转 3.2 + 前进 4.46 + 弹跳）；间隙（已扣棒/球包络 0.096 m）：头球 **0.422 m**、礼帽圆柱（r 0.278）**0.190 m**、躯干盒 **0.354 m**，全为正，不穿头/身/手；领队礼帽 `hatOffset = -0.0107 m` 恒定、小丑尖帽 `-0.0108`、3 球（2 空中）与其余 10 个成员、`parade` 状态 / 路线（357.1 m / 4.46 m/s）/ 停走淡出（`count 11 → 0`、`rig → null`）均回归通过，`pageerror` 0。
    - 注：巡游从 `s = 0`（广场 `z = 98`）出发后的前 ~0.5 s 会经过广场北侧台阶（`walkH` 每 0.33 m 掉 0.1 m，`z 96 → 94`），所有成员的 root 高度会逐级跳 0.1 m（旧版同样存在，与指挥棒无关），测棒轨迹时先等领队走到 `z < 93` 再采样。
    - 截图（`.agents/shots/`）：`bf-before-desktop-1440x900-{side,front,top}-{1..4}.png`（旧版）、`bf-after-desktop-1440x900-{side,front,top}-{1..4}.png`、`bf-after-touch-844x390-side-{1..3}.png`。
  - **小丑杂耍**：3 球标准 cascade —— 每 `JUG_SLOT = 0.3 s` 抛一次（3.33 次/秒），球 `j` 在抛掷槽 `n ≡ j (mod 3)` 出手；偶数槽右→左、奇数槽左→右；飞行 `JUG_FLIGHT = 0.6 s`（`x/z` 在手之间线性插值 + 轻前拱 0.18·scale，`y` 叠加抛物线 `4s(1-s)·0.5·scale`），之后 `0.3 s` 被另一只手接住（静止 + 小下沉 0.06·scale）；起抛点 / 落点直接取 `armL/armR` 的世界手位（随蹦跳与抖臂移动），所以接→抛连续、不瞬移。小丑双臂改为前伸外张（`armLx/Rx = -1.55 ± 0.12·sin(10.5t)`、`armLz = -0.32`、`armRz = +0.32`，手心间距 ≈0.886 m）。
- **动画其余**：地面高度始终取 `walkH(x,z)`；花车随路线切线转向（`floatGroup.rotation.y = atan2(tan.x, tan.z)`）并带轻微上下浮动 / 侧倾，星徽自转且 `emissiveIntensity` 随 `level` 与灯光秀 `showLevel` 提亮，花车灯点 `opacity = level·(0.55 + 0.25·sin² + 0.35·showLevel)`。
- **与玩家**：巡游成员**不写入碰撞、也不进入 `crowd.npcs`**，玩家可从队伍中间直接穿过、不会卡住；反之巡游也不会被玩家挡住。
- **音乐**（`music` 总线）：`pos.paradeLevel / paradeT / paradeRunning` 驱动，子增益 `paradeGain = 0.58·paradeLevel·paradeProx`（`paradeProx` 按玩家到巡游队伍中点的距离衰减，见「音乐按距离衰减」一节）；`paradeT` 每 **0.2 s** 一步（150 BPM）：每拍软底鼓（sine 112→48 Hz）、反拍带通噪声军鼓（1900 Hz）、每两步三角波号角旋律（`PARADE_MEL` 16 步）+ 轻微 sawtooth 边音、每 1.6 s 低音；所有增益乘 `paradeLevel`，停止时随淡出消失。开走瞬间的 `paradeFanfare()` 在 `sfx` 总线。
- **性能**：行走角色 7 个 InstancedMesh + 道具 7 个 draw call（旗 ×2 实例、气球 ×3 实例、杂耍球 ×3 实例、鼓 / 礼帽 / 小丑帽 / 指挥棒各 1 个网格）+ 花车 1 个合并顶点色网格 + 星徽 1 + 灯点 1 = **17** 个；停止且淡出后整组 `visible = false`（0 draw call）。
- **帮助 / 发现性**：右上第二行按钮始终可见；`.keys` 键位面板补 `V 灯光秀 · P 巡游`；`#help` 的 `.help-touch` 与 `.help-keys` 各补「灯光秀」「巡游」条目；开始 toast 提示。帮助弹窗 1440×900 桌面 / 844×390 触屏实测：内容变长后 `.help-card` 仍无横向溢出（`scrollWidth == clientWidth`）、「开始游玩」按钮仍在视口内（内容在 `.help-scroll` 内滚动）。
- **调试接口**（`window.__park`）：
  - `__park.paradeRig()` → 当前帧的附件世界坐标（Y 组验证用）：`leader { headCenter, headTop, headUp, hatBase, hatUp, hatTop, hatOffset, hatGap, hand, batonAxis, batonEndA, batonEndB, batonSpin, batonPivotToHand, batonGrip, batonMid, batonTip, batonTwirlSpeed, stepPhase, heading }`、`clown { headCenter, headTop, headUp, hatBase, hatUp, hatOffset, hatGap, handL, handR, balls[{x,y,z,phase,dir,airborne}] }`；巡游隐藏时返回 `null`。BF 组：`batonGrip` = 握点（= `hand`，与 `batonEndB` 相同）、`batonTip` = 远端棒尖（= `batonEndA`，`grip + batonAxis·0.90·1.07`）、`batonMid` = 杆中点（`+0.42·1.07`）、`batonSpin` = 当前 twirl 相位（rad，= 2π·`par.t`/0.8）、`batonTwirlSpeed` = 7.854 rad/s、`stepPhase` = 当前步态相位 `ph`、`heading` = root yaw（把世界向量转回角色本地系用）。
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
  - **BF 组指挥棒返工复测**（Playwright 1440×900 桌面 + 844×390 触屏，巡游走到主街 `z < 93` 后连续 170 帧 rAF 采样 `__park.paradeRig()`，脚本 `.agents/bf-probe.mjs` / `.agents/bf-regress.mjs`）：
    - 握点–手 `|batonGrip − hand| = 0.00000 m`（`batonPivotToHand = 0`）；`|batonTip − batonGrip|` 0.962–0.964 m（= 0.90×1.07）。
    - 棒尖（相对握点、角色本地系）：圆心在锥轴上方 **0.871 m**、半径 **0.409–0.411 m**（均值 0.410）、锥半角 **25.15–25.28°**、轴向高度 0.870–0.872 m；角速度线性拟合 **−7.854 rad/s（1.250 rev/s）**，残差 rms **0.14–0.15°** / max **0.30–0.34°**（匀速、无忽快忽慢）。
    - 平滑：逐帧轴转角均值 1.06–1.20°/帧、p95 2.31°、max 4.63°（仅长帧，随 dt 缩放）；棒尖速度（/Δ`par.t`）均值 4.9 m/s、p95 7.55 m/s、max 8.9 m/s；无跳变/瞬移。
    - 间隙（已扣棒+端球包络 0.096 m）：头球 **0.422 m**、礼帽圆柱（r 0.278）**0.190 m**、躯干盒 **0.354 m**，全正；手–头心最小距离 0.819 m。
    - 回归：领队 `hatOffset -0.0107` 恒定、`hatGap 0.0107`；小丑 `hatOffset -0.0108`、3 球（始终 2 球空中）；`parade` 状态 `count 11 / routeLength 357.1 / speed 4.46 / lapSeconds 80`；`paradeStop()` 淡出后 `running=false, count=0, paradeRig()=null`；`paradeStart()` 重开 `t=0.31, s=1.36`；`paradeToggle()` 停；`pageerror` 0、console error 0。
    - 截图（保留在 `.agents/shots/`）：`bf-before-desktop-1440x900-{side,front,top}-{1..4}.png`（旧版）、`bf-after-desktop-1440x900-{side,front,top}-{1..4}.png`、`bf-after-touch-844x390-side-{1..3}.png`。
  - **截图**（保留在 `.agents/shots/`）：`show-desktop-1440x900-{fountain,ferris,stage,help}.png`、`show-touch-844x390-{fountain,ferris,stage,help}.png`、`parade-desktop-1440x900-{float,leader}.png`、`parade-touch-844x390-{float,leader}.png`。
  - **回归**：`npm run check:games`（22 文件 / 23 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿。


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
- 新增岛屿避开既有海面道具：浮标 / 帆船 / 小渔船 / 巡航快艇 / 栈桥的坐标逐一核对无交叠（最近的是 `(164, 84)` 的巡航快艇航迹，距椰风岛岸 ≈5m）；当时核对过的 9 组远景岛后来已整体删除（见「地图边界缆绳 + 删除地图外远景岛」）。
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

## 手机端提醒挪到顶部 + 3 秒自动消失（R 组）

**问题（用户反馈）**：手机端坐上摩托艇后，底部一直挂着一条白色长标签「「海风摩托艇 · 珊瑚号」 · 点「互动」下车」，正好压在屏幕中下部的画面上，很遮挡视线；靠近设施 / 长椅 / 宠物犬的提示条同样常驻底部，toast 也在中下位置。用户要求：这类提醒都挪到顶部、显示约 3 秒后消失。

**根因**：`#prompt`（奶油白票根、`bottom: calc(var(--s) * 6.6)`）与 `#toast`（`bottom: calc(var(--s) * 10.4)`）的触屏 CSS 都钉在底部；`#prompt` 的 `.show` 一直跟着 `game.promptKey`（乘坐 / 靠近目标期间永久为真），所以整段乘坐期间白色标签一直挡在画面中下方；触屏乘坐模板还拼了长设施名，宽度可达 ~304px。

**改法（只改 `body.touch`，桌面保持原样）**：
- **触屏顶部提醒栈**（**已被下一节「手机弹框优化 P0」改写**：`#jet-warn` 移到左侧 chip 区、其余三种单槽 + 33% 封顶）：`layoutTouchTop()`（`main.js`，每帧按 `topLayoutDirty` / 每 100ms HUD tick 重排）把 `#jet-warn → #prompt → #toast → #fac-tip` 依次放进顶部居中一列。每个元素各自有一个 CSS drop 变量（`--jw-drop / --pr-drop / --toast-drop / --tip-drop`），以 `env(safe-area-inset-top)` + 基准 top 为起点：先与静态顶栏元素（`.topright` 右上按钮两行、`.chiprow` 区域/时段、`#backlib` 返回入口、`.minimap-wrap` 小地图、`.map-zoom-ctl` 缩放胶囊、`#nav-hud` 导航条）求交，水平有交叠就把自身下移到该元素底边 + `0.35--s` 间距，再与已排好的提醒求交，循环 8 次直到无交叠。大地图放大（`body.map-open` / `.minimap-wrap.zoomed`）时全部复位为默认值（被地图面板盖住）。
- **提示条外观**：触屏 `#prompt` 改成与 `#fac-tip` 一致的深色胶囊（`background: var(--panel)`、`color: var(--cream)`、`border: 1px solid rgba(242,184,75,.6)`、`border-radius: 999px`、`box-shadow: var(--shadow)`），`min-height: 3.9--s`（≥44px），`max-width: min(34--s, 72vw)`，可换行、`text-align: center`；触屏 `#toast` 也改到顶部并用 `--toast-drop` 避让。桌面 `#prompt` 仍是原来的奶油白票根底部条。
- **3 秒自动消失**：触屏 `promptTouchSig = promptKey + '|' + promptName`，签名变化（刚上艇 / 换了一辆车 / 进入新互动目标 / 目标切换）时 `promptTouchUntil = now + 3000`（`TOUCH_PROMPT_MS = 3000`），HUD tick 用 `now < promptTouchUntil` 决定 `.show`；同一提示持续保持不续期，目标离开（key 变空）后下次重新出现会再显 3 秒。隐藏只切 `.show`（`opacity` / `visibility`，不 `display:none`，翻译可达）；`#prompt` 显示期间仍可点（`body.touch #prompt.show { pointer-events: auto }`），隐藏后由右下「互动」键操作，`btnInteract.classList.toggle('ready', !!game.promptKey)` 仍按 key 脉冲，不受隐藏影响。桌面不启用该计时（提示条仍随 `promptKey` 常驻）。
- **触屏乘坐文案缩短**：`ride-touch` 从「「<设施名>」 · 点「互动」下车」改为静态短句「点「互动」下车」（设施名已在出发 toast 里；桌面 `ride-desk` 不变）。
- **帮助弹窗**：触屏 `.help-touch` 的「互动」「宠物犬」两条改成「屏幕上方会弹出简短提示条（约 3 秒后自动消失），也可以直接点它」。

**实测（Playwright `channel:'chrome'` headless，`hasTouch: true` 844×390 / 667×375 / 1024×768 + 桌面 1440×900，pageerror / console error 0；截图 `.agents/shots/sb-touch-riding-onshow.png`、`sb-touch-riding-3s.png`、`sb-touch-near-bench.png`、`sb-desktop-riding.png`）**：
- 844×390：提示条按宽度落在两处之一 —— 短的（骑乘「点「互动」下车」128.5×44.1，或长椅 / 躺椅 / 宠物犬提示）放进顶栏空档（`.chiprow` 右缘 305 / `.topright` 左缘 500 之间，中心 y=32.2 < 35% 视口 136.5）；较宽的（靠近摩托艇「骑上摩托艇（免费）」155.7px、右缘超过 `.topright` 左缘 499.6）被推到顶栏下方 107.9–151.9（中心 y=129.9 < 136.5）。与右上按钮、小地图、缩放胶囊、导航条、设施胶囊、预警、返回入口求交 **0 重叠**，`scrollWidth === clientWidth`，高 44.1px（≥44），背景 `rgba(13,31,52,0.82)` / 字 `#fff6e0`。
- 667×375：骑乘 / 靠近目标提示均被推到顶栏下方 107.9–151.9（高 44.1），中心 y=129.9 < 35%（131.3），与顶栏 / 小地图 / 缩放胶囊 / 导航条零重叠；导航条激活时（长椅 + 导航）再被推到导航条下方（y≈142，中心 164）保证零重叠。1024×768：骑乘提示 139.2–196.1（高 56.9），中心 y≈167.7 < 35%（268.8）；长椅 + 导航时中心 y≈211.3 < 268.8。
- 3 秒消失：提示出现 ~3.0s 后 `opacity 0 / visibility hidden`（`.show` 移除），再等 1.2s 仍隐藏、不续期；此时 `btn-interact` 仍带 `.ready`，点它成功下车（`mode` → `walk`）；同目标持续靠近不重显，切换目标（长椅→躺椅）或重新上艇会重新显示 3 秒；上艇时 toast「摩托艇出发！…」排在提示条下方且与顶栏 / 提示条零重叠。
- 桌面 1440×900 回归：无 `body.touch`；乘坐提示仍在底部（y 701.6–764）且保留设施名、3.6s 后仍常驻；toast 容器仍在底部；`__park.state.prompt` 与原有调试字段不变。
- `npm run check:games`（22 文件 / 23 段脚本，OK）、`npm run build`、`npm run test:run` 全绿。

## 手机弹框优化 P0（触屏顶部提醒单槽 + 33% 封顶 + jet-warn 左移 + 长 toast 精简）

**用户反馈**：手机端还是会有各种弹框停在屏幕中间 / 中带挡视线；设施名胶囊和长 toast 挂得久；摩托艇 / 自行车出发时提示条和 toast 说的是同一件事；海域边界预警也压在中带。

**范围**：只改 `body.touch`（桌面布局 / 文案 / 时长 / 位置全部保持原样）。隐藏一律 `opacity` / `visibility`（不 `display:none`），翻译仍能读到；尺寸走 `--s`。

1. **触屏顶部提醒改「单槽 + 33% 封顶」**（`layoutTouchTop()`，`main.js`）
   - 只有三种会变身为顶部提醒：`#prompt`（可操作）> `#toast`（动作反馈）> `#fac-tip`（被动名称）。按优先级依次尝试占位：**同一时刻最多 1 条；第二条只有在底边 ≤ 0.32 视高时才会显示，否则只留优先级更高的一条**（第三条永不显示）。
   - 被挤掉的元素加 `.suppressed`（CSS：`opacity:0; visibility:hidden; pointer-events:none`），`.show` / `.on` 类保留 → 节点一直在 DOM 里；`#prompt` 被压制时也不可点（`.suppressed` 覆盖 `body.touch #prompt.show` 的 `pointer-events:auto`）。
   - 占位算法：先试**顶部居中**（与静态顶栏 `.topright / .chiprow / #backlib / .minimap-wrap / .map-zoom-ctl / #nav-hud / #jet-warn` 求交，有交叠就往下让）；居中放下后底边超过 **0.33 视高**就改走**左侧带**（chiprow 下方、小地图列 + 缩放钮右侧、右上按钮左侧），宽度用 `max-width` 收到这条带的宽度，横向偏移走 `--pr-shift / --toast-shift / --tip-shift`（transform 里 `calc(-50% + var(...))`，桌面没有这个变量 = 0px）。任何提醒都不会被推到 33% 以下；连主提醒都放不下时宁可隐藏（互动键仍会金色脉冲）。
   - 几何读的是布局盒（`width/height` + `left = (vw - w) / 2`），不读 `getBoundingClientRect().left`：提醒有 200ms transform 过渡，而排版每 100ms 重跑，读过渡中的矩形会让偏移越算越偏（踩过）。
   - 大地图放大（`.minimap-wrap.zoomed` / `body.map-open`）时复位所有 drop / shift / max-width 并清掉 `.suppressed`（提醒被地图面板盖住）。

2. **`#fac-tip` 自动收起**（`main.js` `TOUCH_TIP_MS = 3500`）
   - 首次进入设施半径时设一次 `infoNote.tipUntil = now + 3500`，**不续期**；HUD tick 里 `now >= tipUntil` 就 `tipVisible = false`（只切 `.show`）。离开 1.25× 半径仍照旧 reset，再进入会重新显示 3.5 秒。桌面不变（常驻到离开半径）。帮助弹窗触屏文案「几秒后自动收起」保持不变。

3. **`#jet-warn` 触屏 compact + 挪到左侧 chip 区**（`index.html` + `style.css` + `layoutTouchTop()`）
   - 新增静态短文案池 `.jw-short > .jw-s[data-w=border|shore]`（「边界」「浅滩」，配合原有 `⚠` 图标和 `#jet-warn-dist` 距离值）：`body.touch` 显示短版、隐藏原完整句 `.jw-text`（桌面相反：完整句可见、短版 `visibility:hidden` + 绝对定位折叠）。`updateJetWarn()` 仍然只切 `.jw-i/.jw-s` 的 `.on` 与写距离值节点，`kind` 变化时才 setProperty `topLayoutDirty`。
   - 位置由 `layoutTouchTop()` 写三个变量：`--jw-left` = 小地图列 / 缩放钮右缘 + gap，`--jw-top` = chiprow 底边 + gap，`--jw-maxw` = min(`--s`×14.2, 200px, 右上按钮左缘 − gap − left)；CSS 兜底值与之一致。**宽 ≤ 200px（667×375 实测 92–140px），中心高度约 10–15%**，不压 chiprow / topright / minimap / 缩放钮，靠近边界期间持续显示（`.on`）。

4. **长 toast 精简 + 触屏时长收紧**（`index.html` + `style.css` + `main.js`）
   - 模板改成 `.toast-long` / `.toast-short` 两个静态子节点（`.toast-i` 内；桌面显示 long，`body.touch` 显示 short，隐藏的折叠成 0×0 + `opacity:0` 不 `display:none`）；带值节点的模板（`fish-catch`）两个子节点各带一份 `.toast-name / .toast-w / .toast-l`，`toast()` 改成 `querySelectorAll` 全部同步；`__park.state.toast` 返回当前可见版本。
   - 触屏短版：`welcome`「欢迎来到海风湾游乐园！设施全部免费畅玩」、`show-start`「夜间灯光秀开始了！」、`parade-start`「巡游开始啦！」、`show-stop`「灯光秀已停止 · 点「灯光秀」可重新开始」、`cruise`「自动巡航中 · 点「互动」退出」、`fs-unsupported`「不支持网页全屏 · 可添加到主屏幕后全屏打开」、`fish-catch`「钓到「X」w kg · l cm」、`ferris`「轿厢缓缓上升 · 到站后点「互动」下轿厢」、`jetski`「摩托艇出发！推摇杆开艇 · 点「互动」下艇」、`sailboat` / `speedboat` / `dinghy` 触屏版（推摇杆… · 点「互动」下船）、`carousel` / `pendulum` / `rest-sit` / `rest-lie` / `dive-on` / `ride-busy` 改成点「互动」/ 推摇杆的触屏说法。触屏专用键 `bumper-touch` / `bike-start-touch` / `moto-start-touch` 直接缩短（不再带「推左下摇杆…」长句）。
   - 时长：`toastTouchMs()` 统一封顶 3500ms；`show-start` / `parade-start` 3000ms；出发类（`ferris / jetski / sailboat / speedboat / dinghy / bumper-touch / bike-start-touch / moto-start-touch`）3000ms。桌面仍是原时长（welcome / fs-unsupported 5200、fish-catch 4400、show-start / parade-start 3400…）。
   - `body.touch .toast-i` 的 `max-width` 收到 `min(--s×30, 62vw)`，再由左侧带 `max-width` 进一步收窄，不撞小地图列 / 右上按钮。

5. **载具 / 设施出发 prompt 与 toast 去重**（`main.js` HUD tick）
   - 触屏 `game.mode === 'riding'` 时 `#prompt` 不再显示（`promptVisible` 加 `!(isTouch && game.mode === 'riding')`）：出发的控制说明由短 toast 承担（3 秒自灭）。`game.promptKey` / `game.prompt` 原样保留，`btnInteract.classList.toggle('ready', !!game.promptKey)` 不动 → 互动键仍然脉冲、仍能点「互动」下车；桌面照旧显示底部常驻提示条（含设施名 `ride-desk`）。

**实测**（Playwright `channel:'chrome'` headless，默认 GPU；脚本 `.agents/p0-verify.mjs` / `p0-verify-desktop.mjs` / `p0-regress.mjs`，截图 `.agents/shots/p0-before-*` ↔ `p0-after-*`）：

| 视口 | 场景 | 提醒位置（box, 中心高度） | 结论 |
|---|---|---|---|
| 844×390 | show-start（短版「夜间灯光秀开始了！」） | 189.1,41.3–339.6,75.5，中心 58.4（15.0%） | 左侧带（居中时右缘贴到 topright） |
| 844×390 | prompt（坐下休息）+ 同时 toast | prompt 378.1,10.2–465.9,54.2（中心 32.2, 8.3%） / toast 189.1,41.3–361.2,75.5（中心 58.4, 15.0%）；show-stop 长 toast 时 toast 也会被让到 188.9,58.1–499.8,92.3 | 2 条，第二条底 ≤ 0.32×390=124.8 |
| 844×390 | 自行车出发 | 短 toast 189,41.3–495.8,75.5（中心 58.4, 15.0%）；无 prompt | 去重 |
| 844×390 | 摩托艇边界 | jet-warn 188.9,41.1–281.2,76.1（中心 58.6, 15.0%，宽 92.3）；`jetski-edge` toast 195.9,79.7–372.5,114（中心 96.8, 24.8%） | 0 重叠，持续显示 |
| 667×375 | show-start / prompt / 自行车出发 | toast 188.9,41.3–315.4,93（中心 67.1, 17.9%） / prompt 188.9,41.3–276.8,85.3（中心 63.3, 16.9%） / toast 189,41.3–326.8,110.6（中心 75.9, 20.2%） | 左侧带（居中会碰右上按钮） |
| 667×375 | prompt + toast | 只留 prompt（第二条底 123.5 > 0.32×375=120 → 被 `.suppressed`） | 单槽封顶 |
| 732×412 | prompt + toast | prompt 188.9,41.3–276.7,85.3（63.3, 15.4%） / toast 189,89.1–361.1,123.4（106.3, 25.8%，底 123.4 ≤ 131.8） | 2 条 |
| 732×412 | 摩托艇边界 | jet-warn 188.9,41.1–281.2,76.1（58.6, 14.2%） / toast 193.3,79.7–369.8,114（96.8, 23.5%） | 0 重叠 |
| 1024×768 | show-start / 自行车出发 | toast 415.1,118.8–608.9,162.4（140.6, 18.3%） / 314.1,118.8–709.9,162.4（140.6, 18.3%） | 居中（让到顶栏下方） |
| 1024×768 | prompt | 455.6,52.6–568.4,109.5（81.1, 10.6%） | 居中（chiprow 下方） |
| 1024×768 | 摩托艇边界 | jet-warn 234.9,52.5–353.4,97.7（75.1, 9.8%，宽 118.5） | 0 重叠 |
| 1440×900 桌面 | welcome / show-start / prompt / fac-tip / jet-warn | welcome 全文 5200ms、show-start 全文 3400ms；prompt 仍在底部 628,702–812,764；fac-tip 4.5s 后仍在；jet-warn 563,86–877,138 完整句居中、短版隐藏；无 `.suppressed` | 桌面无变化 |

- 触屏时长：welcome / fs-unsupported / fish-catch ≤ 3500ms（welcome 5206 → 触屏日志实测 3500），show-start 3000ms（桌面实测 3439ms），自行车出发 toast 3 秒后消失；`fac-tip` ~3.5s 后隐藏、停在同一设施旁 9s 不复现、离开 1.25× 半径再进入会重新显示。
- 关键操作回归（844×390 触屏）：点提示条触发 `tryInteract`（长椅坐下）；`#btn-interact` 在自行车旁 `.ready` 且 ≥44px、点击上车 / 再点下车（骑乘时 prompt 不显示、`.ready` 仍亮）；`+` 放大 / 收起大地图（放大态无残留 `.suppressed`）；清屏 / 显示界面；说明打开关闭且触屏文案仍有「几秒后自动收起」；导航条正常、提示条不压它；`pageerror` / console error 0。
- 截图：`.agents/shots/p0-before-{welcome,prompt-toast,factip,bike-start,jetwarn}-{844x390,667x375,1024x768,1440x900}.png` 与对应的 `p0-after-*`（另含 `p0-after-{showstart,prompt,prompt-toast,factip,bike-start,jetwarn}-{844x390,667x375,732x412,1024x768}.png`、`p0-after-desktop-*.png`、`p0-after-mapopen-844x390.png`）。
- `npm run check:games`、`npm run build`、`npm run test:run`、`npm run test:e2e` 全绿。

## 地图边界缆绳 + 删除地图外远景岛（2026-12）

**用户反馈**：地图之外还有一些石头 / 岛屿，上面有绿植、看起来很規則，建议直接删掉；地图边界要拉起缆绳，让用户看见这是尽头。

### 1. 删除地图外远景岛（`js/sea.js`）

- 删掉 `createSea()` 里原来的「distant islands on the horizon」整段：9 组用 `DodecahedronGeometry` 不规则巨石 + `hedge` 绿色顶盖拼出来的远景岛（东外海 `(348,−86)(386,92)(318,−196)(366,206)(410,−6)` + 北/南外海 `(70,−330)(−110,300)(250,−305)(225,330)`）。它们原本合进 `B` 的 `rock / hedge` 桶，在可航行边界之外，只在雾里当海平线剪影。
- 保留：四座可登小岛的礁石 / 棕榈（`islands.js`）、岸边与灯塔礁石（`park.js`）、海面浮标 / 帆船 / 小渔船 / 巡航快艇 / 海鸥（岸边泡沫圈后在下一轮也已删除，见海面元素表）。远岛不参与任何碰撞 / 海鸥 / 帆船逻辑，删除后无需连带调整；小地图 / 导览图（`drawParkMap`）本来就没画远岛，不用改。
- `__park.sea.counts.farIslands` 保留键名、值改为 `0`（兼容旧调试脚本）。海平线现在只剩天空 / 薄雾 / 海面（对比截图 `bb-before-east.png` ↔ `bb-after-east.png`、`bb-before-north.png` ↔ `bb-after-north.png`）。

### 2. 边界缆绳（`js/sea.js`，`__park.boundary`）

**为什么只有两处**：玩家 / 摩托艇真正会撞到的「隐形墙」只有两个 ——

- **陆地：`WORLD.minX = -131`（西侧）**：`character.js moveStep()` 把角色钳在 `WORLD` 里；北 / 南 / 东侧走到底是被 `isDeepWater` 挡住的可见海水，只有西侧是草地上一堵看不见的墙（改前截图 `bb-before-west.png`：只有草坪和松树）。西侧栅栏沿 `x = WORLD.minX − 0.8 = -131.8` 立桩，**从北水线一直连到南水线**（`z0 = -122.0 … z1 = 140.5`，用角色同一套 `walkH(x,z) > -0.12` 扫出来，南北两端自然收在沙滩水线处）。
- **海域：`ARENA`（`world.js` 导出，`jetski.js` 引用）**：外框 `x[-150, 226] × z[-200, 204]`。浮标围栏画在外框外扩 1.25 m 的矩形上（`x[-151.25, 227.25] × z[-201.25, 205.25]`），**南 / 东 / 北三条边全铺**；**西边只铺在海面上的两段**（`coastI < -1`：`z ≲ -176.5` 与 `z ≳ 194`，中间那段是大陆，艇开不过去、走也走不到）。围栏与 `clampArena()` 的钳位线之间留 1.25 m，艇被拦下时正停在浮筒 / 浮绳前面。

**布置数值**

| 项 | 陆地（西侧 WORLD 边界） | 海域（ARENA 外框 + 1.25 m） |
|---|---|---|
| 间距 | 木桩每 **5.47 m** 一根（48 跨 / **49 桩**，`z −122.0 … 140.5`，`x = −131.8`） | 浮筒约 **8.0 m** 一个（南 47 / 东 51 / 北 47 段 + 西边海面 6 个，共 **146 个浮筒**） |
| 绳 | 每跨 **2 层**缆绳（离地 0.98 m / 0.58 m，中点下垂 0.16 m）→ **96 段**；`canvasCream` 圆管 r 0.045，合进 `B` | 相邻浮筒之间 1 层浮绳（固定高 y 1.02 m，中点下垂 0.22 m）→ **149 段**（跳过西边跨陆地的那一段）；`canvasCream` 圆管 r 0.05，合进 `B` |
| 桩 / 浮筒造型 | 低多边形木桩（`bark` r 0.10→0.135，高 1.18 m，埋 0.22 m）+ `steelDark` 桩帽 + `steelWhite` 反光带；每 5 根一根带 `bulbWarm` 小灯（推入 `fx.bulbs`，夜里亮） | 浮筒（浮体 + 肩 + 桅杆 + 顶球）用 `InstancedMesh` 合批（1 draw call），`instanceColor` 珊瑚红 `#e2604c` / 奶白 `#f3f0e8` 交替；每个浮筒带一个 `InstancedMesh` 小灯（1 draw call，夜里变亮）；随 `waveY()` 上下 + 轻摆，每帧只更新实例矩阵 |
| 警示牌 | **3 块**（`z = −114.5 / 9.25 / 133`，正对园区 `+x`）：「园区边界 · 请止步 / PARK BOUNDARY · PLEASE TURN BACK」，牌面 2.38×0.66、底框 `stuccoNavy` 2.5×0.78，两根木柱 + 铜球顶 | **4 个转角浮标**（ARENA 四角）：大号珊瑚色浮体 + 高 2.85 m 桅杆 + `bulbWarm` 顶灯 + 一面朝向海区中心的双语牌 2.76×0.68：「海域边界 · 请勿越界 / SEA BOUNDARY · KEEP INSIDE」 |
| 碰撞 | **不加**（`WORLD` 钳位 / ARENA 钳位原样生效） | **不加**（不进 `obstacleList()`，浮筒不算障碍、不触发 `bumps`） |

- 所有牌面都走 `B.sign()` → `SignAtlas` / `drawSignText` 安全框（中文必有英文副行）：陆地 3 块各 1 个 atlas 格、海区 4 块各 1 格 → atlas 用量 **101 → 108**（上限 120），`signTextAudit` 无溢出、无「中文无副标题」；`signAudit` 103 → 110 条。
- 帮助弹窗（`index.html`）同步：桌面端新增「园区边界」一条；桌面 / 触屏「摩托艇」条目补充「海面一圈红白浮筒和浮绳围栏 + 四角带警示牌的浮标」「西侧一排木桩缆绳和警示牌」。
- 调试：`__park.boundary = { land:{ x, z0, z1, posts, spans, ropes, ropeHeights, postSpacing, signs:[{x,z,y}], postPositions:[[x,y,z]…] }, sea:{ box, arena, buoys, corners, ropeSpans, spacing, cornerPositions:[{x,z,ry}], buoyPositions:[[x,z]…] } }`（`__park.sea.boundary` 同一对象）；`__park.sea.counts.farIslands === 0`。

### 3. 验收（Playwright `channel:'chrome'` headless，脚本 `.agents/bb-verify.mjs`，全绿、pageerror / console error 0）

- 1440×900 桌面：
  - `farIslands 0`；远景岛已不存在（`bb-before-east/north/south/ne/se.png` ↔ `bb-after-*`）；东 / 北 / 南 / 东北 / 东南五个朝向的海平线都没有石头 / 绿顶。
  - `land: x −131.8, z −122.0…140.5, posts 49, spans 48, ropes 96, signs 3, spacing 5.47`；`sea: box x[−151.25,227.25] z[−201.25,205.25], buoys 146, corners 4, ropeSpans 149`；7 块边界牌双语、字框全在 `SIGN_SAFE` 内；`atlas 108 / 120`。
  - 走到边界：`teleport(-124, 20, -π/2)` 按 `W` 3.5 s → 停在 `x = -131.00`（`WORLD.minX`，z 不变），第三人称镜头里正前方就是木桩 + 双层缆绳（`bb-verify-west-boundary-walk-1440x900.png`、`bb-verify-west-boundary-look-1440x900.png`）；牌面近景 `bb-verify-land-sign-close.png` 文字清晰（「园区边界 · 请止步 / PARK BOUNDARY · PLEASE TURN BACK」）。
  - 摩托艇：东岸上艇 → `debugSet(215, 60, π/2)` 全油门 → 停在 `x = 226.00`、`edge='border'`、`edges 1`，镜头里船头正对一排红白浮筒 + 浮绳（`bb-verify-jetski-east-border-1440x900.png`）；`debugSet(20, -188, π)` 全油门 → 停在 `z = −200.00`、`edge='border'`（`bb-verify-jetski-north-border-1440x900.png`）。边界钳位与 `onEdge` 提示逻辑未变。
  - 自由机位：转角浮标 + 「海域边界 · 请勿越界」牌（`bb-verify-sea-corner-ne.png`）、东 / 北浮筒线（`bb-verify-sea-east-line.png`、`bb-verify-sea-north-line.png`）、木桩栅栏斜视（`bb-verify-land-fence-oblique.png`）。
  - 夜晚：桩顶灯泡 + 浮筒灯 + 转角顶灯亮起，牌面自发光（`bb-verify-land-fence-night-1440x900.png`、`bb-verify-sea-corner-night-1440x900.png`）。
- 844×390 触屏（`hasTouch: true`，dpr 2）：`body.touch`、`scrollWidth === clientWidth === 844`、pageerror 0；出生视角（`bb-verify-spawn-touch-844x390.png`）、西侧木桩栅栏（`bb-verify-west-fence-touch-844x390.png`）、海上转角浮标（`bb-verify-sea-corner-touch-844x390.png`）均正常。
- **draw call / fps / 几何**（1440×900 headless，起点广场视角）：`staticMaterials 51 → 51`（无新材质桶；缆绳 / 木桩 / 牌框 / 牌面全合进 `B` 现有 `bark / steelDark / steelWhite / brass / canvasCream / stuccoNavy / _sign / bulbWarm`）；`staticTris 287,828 → 299,042`（+11,214）；新实例化网格只多 **2 个 draw call**（`boundary-buoys` + `boundary-buoy-lamps`，二者在广场视角可见时 `drawCalls 327 → 329`；不可见时 0 增量）；总三角 534k → 585k（浮筒在视野内时）；桌面 fps **142 → 142**、触屏 844×390 fps **142**（headless 实测，pixelRatio 1 / 触屏 2）。

## 海面河床露出修复（X 对角线 / 东北·东南岸角，2026-12）

**用户反馈**：地图是个正方形，画 X 交叉线，右上交叉线、右下交叉线的位置河床有问题，有时候海面上会看到河床。

**根因**（`world.js` `natH`）：`natH` 先取东岸剖面 `h0 = natEast(x,z)`，再把北/南岸沙埂 `hNS`（水线 0 → 0.3m，4m 宽 + 3m 缓坡）按权重 `b` 混进去：`natH = h0·(1−b) + hNS·b`。但北岸线 `northShore(x)` / 南岸线 `southShore(x)` 是**对所有 x 定义**的，北岸 / 南岸水面在 `x > shoreX(z)` 处一路向东延到 x=340；那一带 `h0` 已经很深（−(x−shoreX)·0.085），可 `iNS = z − northShore(x)` 很小（0…7m）时 `b≈1`、`hNS>0`，于是 `natH` 被抬到 **>0**：一条沿 `z ≈ northShore(x)`（x 102…130，z −124.5…−113）和 `z ≈ southShore(x)`（x 102…165，z 130.5…141.5）的沙脊横在东侧海面上，最厚 0.119m（(103,−115)）。海面波幅 ±0.57m，波谷时沙脊直接露出水面（「有时候能看到河床」）——正是正方形地图 X 两条对角线在东北 / 东南角穿过的位置（西南→东北对角线过 `(152,−121)` 附近，西北→东南对角线过 `(167,140)` 附近；沙脊主体在 NE 岸角 `(124,−120)` 和 SE 岸角 `(137,140)` 一带）。

**改法**（只改 `world.js` 的 `natH`，`natEast` / 岸线函数 / `walkH` / `isDeepWater` / 岛屿 / ARENA / 缆绳 / 海面着色器均未动）：

```js
const dLand = shoreX(z) - x;          // + 东岸水线以西（陆地），− 以东（东侧海）
if (dLand <= 0) return h0;            // 东岸以东是纯东侧海床：-(x - shoreX) * 0.085，不再被北/南沙埂抬起
...
const corner = smooth01(0, Wn, dLand); // 沙埂在最后 4m（Wn=4）收到 0，在 shoreX 处与海床（h0=0）连续，无台阶
return h0 * (1 - b) + hNS * b * corner;
```

- `x > shoreX(z)` 时 `iNS<=0` 仍走原来的 `min(h0, iNS·0.085)`；`iNS>0`（落在北/南岸线纬度带里）直接返回 `h0`，海床永远 ≤0。
- `x <= shoreX(z)` 的陆地：`iNS<=0` 不变；`iNS>0` 时只在距东岸水线 4m 以内把沙埂渐隐（`corner`），使 `x→shoreX⁻` 与 `x→shoreX⁺` 都收敛到 0（连续性实测：整条东岸两侧 0.05m 处高差 ≤ **0.0046m**，NE/SE 岸角 ±2m 扫描 ≤ 0.0034m）。北/南沙滩（x ≤ 50，距 shoreX ≥ 50m）与园区设施点全部不受影响。

**实测**（Playwright `channel:'chrome'` headless + `--enable-gpu`，脚本 `.agents/diag/xdiag_probe.mjs`、`.agents/diag/xdiag_regress.mjs`；把 `terrain-beach*` 三个真实地形网格按 1m 网格栅格化成高度图，对 ARENA 正方形 `x[-150,226] × z[-200,204]` 的海面格（`coastI <= −1.5` 且不在四岛沙裙 `d<1.16` 内，共 79,156 格）比较「地形顶高 − 海面波谷」`−0.57·(0.18+0.82·off)`；两条 X 对角线各 121 个采样点）：

| 项 | 改前 | 改后 |
|---|---|---|
| 海床高于波谷的格数 `violations` | **219** | **0** |
| 最大超出量 `worst`（格, 高度, 波谷） | **+0.579m** @ (137,140) = 0.009 vs −0.57 | 无（最差格仍低于波谷 0.057m） |
| 顶部 6 格 | (137,140)+(160,140)+(138,140)+(159,140)+(158,140)+(139,140)，另 (124,−120)+(125,−120)+(123,−120) | — |
| X 对角线（NW→SE / SW→NE，各 121 点）最大 gap | −0.057 / −0.076 | −0.057 / −0.076（对角线本身贴水面处未变） |
| 俯视海面色块（中央 36%×50% 裁剪）沙色像素 NE / SE @1440×900 | **4033 px (1.73%) / 1336 px (0.57%)** | **0 / 0** |
| 844×390 触屏俯视沙色像素 | 0（该视口下沙脊只有亚像素宽；几何审计仍 219 格超标） | 0 |
| pageerror / console error | 0 | 0 |

- 回归（`xdiag_regress.mjs`，20 个传送点全部 `onGround=true`）：园区与沙滩高度与文档基线一致（(92,−92)=0.073、(60,−80)=0.256、(84,45)=0.124、(60,16)=0.256、北岸 (0,−124) y −0.22、南岸 (0,136) y 0.08）；北/南岸沙滩仍可走到水线（(30,−118.6) 命中 `jetski2`、( −30,133.9) 命中 `jetski3`、(106,44) 命中 `jetski`，均「骑上摩托艇」）；四岛台基/长椅不变（椰风岛 3.34 / 海鸥岛 3.08 / 听潮岛 3.14 / 珊瑚岛 3.0）；`boundary` 陆地 49 桩 / 96 绳、海上 146 浮筒、`farIslands 0`、`reachableIslands 4`、`ARENA` 不变。SE 岸角水线处玩家不再能沿沙脊走出海（(98,139) y −0.31 已是浅海，改前沙脊上为 +0.09）。
- 系统回归：`npm run check:games`（23 文件 / 24 段脚本）、`npm run test:run`（78 passed）、`npm run type-check`、`npm run build` 全绿。
- 截图（保留在 `.agents/shots/`，各含 NE / SE × 俯视 / 平视 × 黄昏·夜晚·正午 + 全图俯视总览 + 844×390 触屏俯视）：`xdiag-{before,after}-{NE,SE}-{top,side}-{dusk,night,noon}-1440x900.png`、`xdiag-{before,after}-overview-top-noon-1440x900.png`、`xdiag-{before,after}-{NE,SE}-top-noon-844x390.png`（共 32 张）；数据 `xdiag-before.json` / `xdiag-after.json`（`.agents/diag/`）。改前 `xdiag-before-NE-top-noon-1440x900.png` / `xdiag-before-SE-top-noon-1440x900.png` 海面中央有细长沙脊、`xdiag-before-SE-side-noon-1440x900.png` 水面上露出两块沙洲；改后 `xdiag-after-*.png` 均为干净海面。

## 玩家游泳（`character.js` / `main.js` / `world.js` / `audio.js` / `swimfx.js`）

**需求**：玩家走进海里可以游泳。旧版 `character.js moveStep()` 在 `isDeepWater(x,z)`（`world.js`：`!isOnPier && walkH < -0.35`）处把候选位置沿 X/Z 拆开滑回岸边，所以水深超过 0.35 m 就进不去，三面海只能看不能下。

**根因与改动**：

- `world.js`：新增 `waterDepth(x,z) = max(0, -walkH(x,z))`（海床高度取反，陆地 / 广场 / 栈桥都是 0）。`walkH` / `natH` / `isDeepWater` / `ISLANDS` 全部不动 —— 小狗、摩托艇 ARENA / 浅滩夹取、NPC、导航照旧用原函数。
- `character.js`：
  - `moveStep()` 删掉深海拦截，只保留世界边界钳位（`WORLD` 为 x −131..212、z −178..184，游不出去）。
  - 入水判定（update 尾部，**滞回**防抖）：`walkH < -0.95`（水深 > 0.95 m，约离岸 11 m，水到腰）→ `swimming = true`；`walkH > -0.72`（水深 < 0.72 m，膝/大腿）→ `swimming = false` 站回海床。岛岸沙穹在 `d<1` 时 `islandH ≥ −0.12`（全环高于 −0.72），所以游到岛边自动站起走上去；栈桥引桥 / 沙滩 / 园区平台 `walkH ≥ 0`，永远不会误触游泳。从栈桥 / 岛边跳进深水（`vy<0` 且落到水面以下 `waveY − SWIM_SINK`）直接切游泳。
  - 游动速度：`swimSpeed 2.0 m/s`、`swimFast 3.6 m/s`（Shift / 触屏「跑」toggle / 摇杆推到底 `inp.run`），加减速更柔（k=8 / 6）；**游泳时 `running` 恒 false**（无奔跑动画、`runBlend=0`）；`inp.jump` 在游泳分支不读（Space 无效、`queueJump` 也不播跳跃音）。
  - 水面高度：**由当前身体俯仰反推**——`pos.y → waveY(x,z,t) + clearance − headRel + bob`，其中 `headRel = 1.576·cos(swimPitch) + 0.23·sin(swimPitch)`（躯干反弓 −0.38 时的头心到 root 高度），`clearance = 0.27·act + 0.24·(1−act)`，`bob = 0.02·sin(2·swimPhase)·act + 0.05·sin(2.1t)·(1−act)`，k=8 平滑跟随；`act = moveBlend`。这样划水（俯卧）↔ 踩水（直立）过渡时头始终稳定高出波面约 0.16–0.3 m，不会在身体扳起/放平时沉下去。与 `environment.js` 海面着色器 / `sea.js waveY` 同公式；`swimBlend` 在 `animate()` 里 k=6 渐变。
  - 姿态（`animate()` 末尾 `swb = swimBlend` 块，叠加在站 / 走 / 跑 / 跳 / 坐 / 躺 / 驾驶之后，`swb=0` 时全部原值不变；X 组二次返工后）：
    - **动作时钟**：游泳不再用走路 `phase`，单开 `P.swimPhase`：`+dt·(2.2 + sp·1.1)` → 2.0 m/s 时 4.4 rad/s（整臂周期 **1.43 s**）、3.6 m/s 时 6.0 rad/s（**1.02 s**）；旧版 0.89 s / 0.64 s（快约 1.6×）。打腿频率 = 2× 划臂（1.4 / 1.96 次/秒）。游速仍 2.0 / 3.6 m/s 不变。
    - **身体**：`root.rotation.x = LIE_PITCH·lb + swimPitch·swb`，划水 `swimPitch = SWIM_PITCH 1.42 rad`（≈81°，几乎水平俯卧，随划水 1.40–1.44）；踩水 `SWIM_PITCH_TREAD 0.55 rad`（≈32°，略前倾的直立踩水，不是趴在水里）。`torso.rotation.x += −0.38·swb`（背部反弓，把胸和头抬出水面）；`body.rotation.y = (0.30·sin(swimPhase)·act + 0.06·sin(2.3t)·(1−act))·swb`（划水随划臂左右滚转 ±0.30，踩水 ±0.06 轻晃）；`torso.rotation.y = 0.07·sin(swimPhase)·act + 0.05·sin(2.3t)·(1−act)`；`body.position.y = 0.015·sin(2·swimPhase)·act`。
    - **自由泳划臂**（`armAt(u)`，左 `u = swimPhase`、右 `u + π` 反相）：`u∈[0,π]` 水下抱水推水——`armLx = −π + u`（−π 前伸过头 → −π/2 垂直向下 → 0 推到髋旁）、肘弯 `−foreLx = 0.14 + 1.05·sin(π·p^0.72)`（入水伸直 → 高肘抱水 1.19 → 推水伸直 0.14）、外展 `armLz = 0.16 + 0.30·sin(π·p^0.8)`；`u∈[π,2π]` 出水移臂——`armLx = u − π`（髋 0 → 出水 +π/2 → 过头 +π）、高肘 `−fore = 0.12 + 1.4·sin(π·q^0.85)`（最高 1.52）、外展 `0.55 + 0.12·sin(π·q)`（最大 0.67，绕开帽子）。
    - **打腿**：`legLx = 0.26 ± 0.18·sin(2u)`（脚尖绷直 `footLx = 0.42`），膝盖 `kneeLx = 0.15 + 0.38·max(0, −sin(2u − 0.9))`（微屈 0.15–0.53）。
    - **踩水**（`moveBlend → 0`，无输入时明确切换；X 组第四轮重做手腿）：身体直立前倾 0.55 rad、上下轻浮 ±0.05、左右微摆 `bodyRy ±0.09·sin(2.4t)`；
      - **手（sculling）**：大臂贴身略前略外 `armLx = −0.46 ± 0.07·sin(3.0t)`、`armLz = 0.34 ± 0.05·sin(3.0t)`（右臂相位 +0.3 rad 镜像），肘弯 ≈70° 前臂近水平 `foreLx = −1.22 ± 0.12·sin(3.0t+0.6)`；**新增肩/肘绕长轴扭转** `arm.rotation.y = ±0.50·sin(3.0t)`（右镜相 +0.3 rad 滞后）、`fore.rotation.y = ±0.26·sin(3.0t+0.6)` → 前臂像雨刮器一样在胸前/体侧贴着水面左右来回抹水（实测手相对波面 −0.36…−0.11 m，左右手镜像相位差 ≈0.84 s）；
      - **腿（踩单车 / 蛋搅式交替；第四轮再修）**：根因——身体 `rootPitch 0.55` 前倾，旧 `legLx −0.62…−0.10` 扣掉 0.55 后大腿在世界里几乎垂直向下（看着像站着），膝 1.35 又把小腿折到身后；且 `leg.rotation.z > 0` 实际把脚甩向角色右侧，旧 `legLz ±0.09` 是双腿向内交叉（两脚只差 2–5 cm，像一条腿）。现按世界角设计：`liftL = 0.5+0.5·sin(5.0t)`、`liftR = 0.5−0.5·sin(5.0t)`（严格反相，周期 **1.26 s/腿**）→ `legLx = −0.37 − 1.05·lift`（−0.37…−1.42）、`kneeLx = 0.15 + 1.55·lift`（0.15 伸展 … 1.70 ≈97° 屈膝）、`footLx = 0.35 + 0.35·(1−lift)`（脚尖自然下垂 0.35…0.70）、**外张改号** `legLz = −(0.055·act + 0.20·(1−act))`、`legRz = +…`（左负右正 → 真正向外张开；划水打腿的 ±0.055 一并改成外张）。换算到世界（实测）：大腿从竖直向下算 **−11°（后）… +50°（前抬）**，小腿向后下方 18–47°，脚相对波面 **−0.95…−1.31 m**（全在水下）、位于身体前方 0.25–0.48 m，两脚横向间距 **0.44–0.47 m**（不再并腿 / 互穿）；左右腿/膝相位差 **−0.54 s ≈ 半个 1.26 s 周期**（corr 0.98），一腿屈膝提向前下方时另一腿向后下方蹬伸；
      - 头 `headX = −0.25`（面朝前、头稳在水面上）；`moveBlend` k=9 在划水 ↔ 踩水间平滑过渡（约 0.1–0.4 s）。`player.pose()` 新增 `armLy / armRy / foreLy / foreRy`（其余姿态这两组 rotation.y 恒为 0，不影响站走跑跳坐躺/驾驶）。
    - **头**：`headX = −0.78·act − 0.25·(1−act)`；气球束反向抵消 root 俯仰。膝盖球属于 knee 组、球心在枢轴，任意角度仍无缝隙；`body.rotation.y` 只在游泳时写入（其余姿态为 0），`torso.rotation.x` 仍是 `LIE_RECLINE·lb + 0`。`player.pose()` 新增 `bodyRy / swimPitch / swimPhase`。
    - **踩水反馈**：`audio.swimTread()`（bandpass 360 Hz Q0.55 noise + 185→125 Hz 正弦，peak 0.05/0.03，走 sfx 总线），主循环在踩水时每 1.1 s 一枚小涟漪 `swimFx.ripple(…, 0.72)` + 一次 `swimTread`；有输入时仍是划水声 `swimStroke` + 涟漪。踩水 `speed = 0`、`idleDrift 0`（不前进）。
  - `teleport` / `setSitting` / `setResting` / 新增 `clearSwim()` 清 `swimming/swimBlend`；`lastShallow` 记录最后一次干地 / 浅水位置供自动巡航回岸。
- `main.js`：
  - `findNearestInteractable()`：游泳时只保留水域交互（`jetski*`、`ferry`，摆渡船在水中判定半径放宽到 6 m、高度按海平面 0 比）；陆地摊位 / 设施 / 长椅躺椅 / 气球小吃全部过滤。`infoAllowed()` / `updateInfoTick()` 在游泳时不弹名称胶囊、并收起已展开的介绍卡。
  - `findShoreSpot()`（20 条射线 × 最多 10 m，找 `walkH > −0.4` 且无碰撞的最近点）+ `tryInteract()` 在没有可互动目标时按 E 上岸（`__park.state.shoreSpot`）；提示条池新增 `.pr-i[data-pr="swim-ashore"]`「上岸 · 回到浅水沙滩」，触屏 `互动` 键同样触发。
  - `setCruise(true)` 时若在游泳先 `teleport(lastShallow)` 再巡航；`R` / `resetToSpawn` / `__park.teleport` / `exitRide` / `boardRide` 经 `teleport` / `setSitting(true)` 清游泳状态；`exitRide` 落点是 `findStandSpot` 干沙，`boardRide` 自然切出游泳。
  - 相机：`collideCam()` 在 `walkH < 0` 的水面区域把相机地板抬到 `max(walkH+0.45, 0.85)`（陆地仍 `walkH+0.45`），仰视 pitch −0.85 时相机贴水面上方 0.85 m、仰角仍 47.6°；游泳时注视点抬高 `−0.55·swimBlend`。
  - 音效 / 水花：`audio.js` 新增 `swimEnter()`（lowpass 900→240 Hz 噪声 + 170→62 Hz 正弦，peak 0.2/0.16）、`swimStroke(fast)`（bandpass 480/640 Hz Q0.6，peak 0.06/0.085）、`swimExit()`（两下 700/560 Hz lowpass 水珠），全部走 `sfx` 总线、无高频、不刺耳；`swimfx.js` 入水 / 出水 `splash()` 溅环 + 水滴，游动每 0.42 s（加速 0.26 s）一枚涟漪 + 划水声，踩水每 1.2 s 一枚小涟漪。
  - 调试：`__park.state` 新增 `swimming / swimBlend / depth / shoreSpot`，`__park.swim = { depth(x,z), shoreSpot(), ashore(), surfaceAt(x,z) }`，`__park.swimFx` 计数。
- `dog.js`：`findSpot()` 最后兜底改为只有玩家脚下是干地才返回，否则返回 null；`snap()` 拿不到落点就原地不动 —— 玩家游出海面时小狗留在岸上，不会被拉进深水。
- `index.html`：`#prompt-text` 加 `swim-ashore`；键位条「移动 / 游泳」；开局说明桌面 + 触屏各加一条「游泳」。

**数值（Playwright `channel:'chrome'` headless，1440×900 桌面 + 844×390 触屏，`pageerror 0`）**：

- 入水：从东滩 (104.81, 44) 按 W 前进，约 4.0 s 到 (118.1, −0.76, 44)、`depth 0.96`、`swimming true`；`swimBlend → 0.997`。头部中心高出同点波面（改后实测）：划水 0.18–0.35 m（90 帧 6.3 s）、加速游 0.12–0.41 m（70 帧）、踩水 0.16–0.33 m（110 帧）；停输入后的划水→踩水过渡采样（50 ms × 30 帧）头高 0.159–0.709 m，全程 > 0.1 m 不沉水。
- 动画范围（贯穿整周期）：划水 `rootPitch 1.40–1.44`、`torsoRx −0.38`、`headX −0.78`、`bodyRy(roll) ±0.30`；`armLx −3.09…3.13`、`armRx −3.10…3.11`、`armLz 0.17…0.67`、`armRz −0.67…−0.16`、`foreLx −1.52…−0.14`、`foreRx −1.52…−0.15`、`legLx/Rx 0.08…0.44`、`kneeLx/Rx 0.15…0.53`、`runBlend 0`；踩水（第四轮重做，120 帧采样）`rootPitch 0.55`、`headX −0.25`、`bodyRy ±0.09`、`armLx −0.53…−0.39`、`armRx −0.51…−0.37`、`armLz 0.29…0.39`、`armRz −0.39…−0.29`、`armLy/Ry ±0.50`、`foreLx −1.34…−1.10`、`foreRx −1.32…−1.08`、`foreLy/Ry ±0.26`、`legLx/Rx −1.42…−0.37`、`kneeLx/Rx 0.15…1.70`、`footLx/Rx 0.35…0.70`、`legLz −0.20 / legRz +0.20`、`speed 0`、`moveBlend 0`、`idleDrift 0 m`；头中心高出波面 **0.177–0.312 m**；bbox y −1.75…0.85（帽顶/头顶出水，脚 −0.95…−1.31 全在水下，手 −0.36…−0.11 贴水面）；世界角：大腿 −11°…+50°、小腿 −47°…−18°（后下）、两脚横向间距 0.44–0.47 m。截图 `swim2-tread2-{side,front34,top}-{a,b}.png`（上一版）与 `swim2-tread3-{side,front34,top}-{a,b,c}.png`（本轮，三个不同相位），脚本 `.agents/swim/tread.mjs`。
- 周期：2.0 m/s 划臂 4.40 rad/s → **1.43 s/周期**（旧 0.89 s，慢 37%）；3.6 m/s 6.16 rad/s → **1.02 s**（旧 0.64 s）；打腿 1.40 / 1.96 次/秒。游速实测仍 2.00 / 3.60 m/s（verify 断言 2.01 / 3.52，±5% 内）。
- 与水面关系（相对同点波面）：划水身体 bbox y −0.59…0.96（手移臂出水最高 +0.66、脚打水 −0.06…+0.28 刚好破水）；加速游 bbox −0.70…1.14；踩水 bbox −1.32…0.79、脚 −0.94…−0.62（全在水下踩水）、手 −0.21…−0.07（贴着水面轻划）。0 穿模：手臂外展 ≥0.55 绕开头/帽子，双腿 z 外张 ±0.055 不交叉，膝盖球全程重叠 3.4 cm。
- 速度：普通游 2.01 m/s（2.5 s 移动 5.02 m）；Shift 3.52 m/s（2 s 移动 7.05 m，约 1.75×）；Space 时 `onGround=true`、y 只在波面起伏（−1.05 → −0.98）、不跳。
- 相机：游泳时 pitch −0.85 → 相机 y 0.85、仰角 47.6°；pitch 1.25 → y 9.63、俯角 −72°。
- 上岸：按 S 游回，`depth 0.70` 时自动退出游泳（`swimBlend 0.549 → 0.007`），再走上干沙 3.00 m/s；靠岸时 `shoreSpot [111.47, 44]`、提示「上岸 · 回到浅水沙滩」，按 E 落在 (111.47, −0.4, 44)、`swimming false`；游到椰风岛西岸 1.5 s 自动上岸 `(176.24, y 0.4, 84)` 区域「椰风岛」。
- 交互：开阔海面（x 125.3, depth 1.57）`shoreSpot null`、`promptKey ''`、`nearest null`、`facilityTip null`；游到艇旁 (116.8, 44) → `nearest 'jetski'`、提示「骑上摩托艇（免费）」→ 按 E `mode riding / activeRide jetski / swimming false`；再按 E 下艇落在干沙 (106.35, 0, 42.5) `depth 0`、`swimming false`；游泳中按 C → 自动回 `lastShallow (109.75, −0.25, 44)` 并 `mode cruise`，再按 C 站回岸上；游泳中按 R → (0, 0, 123.2)、`swimming false`；导航从陆地选 `ferris` 仍有 16 段航点。
- 触屏：摇杆推上 4.1 s 入水 (118.2, −0.83, 44)、`swimBlend 1`，保持推 1.5 s 移动 3.02 m、`runBlend 0`；往回推 1.15 s 松手 → `shore [111.34, 44]`、提示条 `.show` + `互动` 键 `.ready`，点「互动」上岸 `(111.34, −0.39, 44)`；拖动画面 `camYaw −1.57 → −2.38`。
- 回归 / 构建：`npm run check:games`（21 文件 / 22 段脚本）、`npm run test:run`（78 passed）、`npm run build` 全绿；截图 `.agents/shots/swim-desktop-{enter,stroke,idle,lookup,topdown,opensea,jetski-prompt,shoreprompt,ashore,island-ashore}.png`、`swim2-{side-profile,front34,top,fast-side,tread-side,tread-front34}.png`（X 组二次返工后的新姿态：划水俯卧 / 踩水直立）、`swim-touch-{844x390,shoreprompt}.png`。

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
- **音效**（全部只接 `sfx` 总线，不直连 destination，`audio.js`）：车辆 id 判定用整串正则 `isBike(id) = /^(?:n)?bike\d*$/`、`isMoto(id) = /^(?:n)?moto\d*$/`——南 `bike1..3 / moto1..2` 与北 `nbike1..3 / nmoto1` 都匹配（旧代码是 `id.indexOf('bike'/'moto') === 0`，北侧 id 前面多一个 `n` → `nmoto1` 完全没声、`nbike1..3` 上车不响铃也没有链条声）。`rideStart(id)` 按 id 分派——自行车播**车铃**（两声 1568 / 2093 Hz 正弦 + 高八度泛音，间隔 0.16s）；摩托车播**引擎点着**（triangle 44→100 Hz 0.3s + 轻正弦 88→200 Hz，sfx 峰值约 −19 dBFS）；循环引擎：摩托车 = triangle 主音（52→112 Hz 随速度）+ 0.25 增益失谐 sawtooth → lowpass 220→520 Hz（Q 0.7）→ 增益 0.024→0.086（**比摩托艇略低略柔**：摩托艇 58–128 Hz / cutoff 210–650 / 0.020–0.090）；自行车 = 噪声带通「链条轻响」（700→1500 Hz，增益 ≤ 0.018 随速度）+ 轻 sprocket tick（≤ 0.012）。`rideStop()` 把各路增益压到 0；`audio.bikeBump()` 低频闷响。`audio.engine` 在原有 jetski 字段外有 `moto: { gain, freq, cutoff }`、`bike: { gain, cutoff }`；`main.js` 的 `audio.update` pos 里的 `bikeSpeed` 同时驱动摩托/自行车循环（摩托的 `ride.kind` 也是 `'bike'`）。
  - **「骑摩托没声音」修复（实测 Playwright 1440×900 + 844×390，sfx 总线挂 AnalyserNode 取 peak）**：两处根因——① 北侧 `nmoto1` 因前缀判定被漏掉，`rideId='nmoto1'` 时 `moto.gain` 恒 0、sfx peak −120 dBFS（完全静音）；② 南侧 `moto1 / moto2` 虽有循环但太轻太低：旧值 idle `gain 0.014 / freq 42 / cutoff 150` → sfx peak −37 dBFS（比环境底噪 master −26 dBFS 低 11 dB），42 Hz 基频 + 150 Hz 低通在小喇叭上几乎不出声，用户体感同样是「没声音」。改后三辆实测一致：上车怠速 `moto { gain 0.024, freq 52, cutoff 220 }`、sfx peak **−30.6…−32.9 dBFS**；全油门 14.49 m/s 时 `moto { gain 0.086, freq 112, cutoff 519.9 }`、sfx peak **−19.5 dBFS**（松油门滑行随 `bikeSpeed` 回落 gain/freq/cutoff；下车后 `moto.gain → 0`）；上桥车铃 peak ≈ −20.5 dBFS（`bike2` / `nbike1` 均响）、链条 `bike.gain 0.013 / cutoff 1275`（7.2 m/s）、摩托艇回归不变（idle −32.3 dB / 0.02 / 58 / 210；全油门 −18.9 dB / 0.0895 / 127.2 / 644.8；下艇 0）。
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
  - 摩托车：`E` 上车 `ridePose moto / driveBlend 0.998`、手–握把 0.063m；W 2.3s **速度 14.49 m/s**（≈52 km/h）、`moto.gain 0.086 / freq 112 / cutoff 520`（引擎声调高后的值，见上方音效条目）、FOV 63.2；`W+D` 0.6s 航向 3.142 → 2.225、`roll 0.492`；`E` 下车距车 1.35m、提示回「骑上摩托车」。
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

## 音乐按距离衰减（音乐盒 / 灯光秀 / 巡游）

**用户反馈**：「这个游戏从开始一直有背景乐……」→ 后续澄清是**巡游的声音**（自动每 ~90 s 一趟，之前全园区等音量）；最终要求：**所有音乐都要离近了才听得见，走远了就听不见；音乐盒不删，也改成按距离听**。

### 1. 游戏里的音乐来源（全游戏只有 `audio.js` 创建 WebAudio 节点）

| # | 音乐源 | 内容 | 触发 | 总线 / 子增益 | 声源位置 | 衰减半径 |
|---|---|---|---|---|---|---|
| 1 | **音乐盒 MELODY**（A 小调五声音阶 24 音循环，sine + 八度三角波，0.34 s/音） | 靠近 / 乘坐旋转木马或摩天轮 | `music → boxGain`（`0.75·prox` 木马旁 / `0.9` 乘坐木马、`0.6·prox` 摩天轮旁 / `0.8` 乘坐摩天轮） | 旋转木马中心 `(-48, 47)`、摩天轮中心 `(-62, 6)`（取较大者） | 木马 **R0 10 m / R1 26 m**，摩天轮 **10 / 34 m** |
| 2 | **夜间灯光秀 `showSeq`**（120 BPM，步长 0.25 s：`SHOW_MEL` 三角波旋律 + 八度 sine、`SHOW_CHORD` 每 4 s 双音铺底、`SHOW_BASS`、每拍 sine 118→46 Hz 底鼓、反拍 highpass 5.2 kHz hi-hat） | 夜晚约 2 s 自动开演，或 `V` / 「✦ 灯光秀」 | `music → showGain` = `0.62·showL·showProx` | 取 4 个声源锚点的**最近**：海滨舞台 `(73, −62)`、喷泉 `(2, −45)`、摩天轮 `(−62, 6)`、主街中点 `(0, 50)` | **R0 18 m / R1 60 m** |
| 3 | **巡游 `paradeSeq`**（150 BPM，步长 0.2 s：拍 sine 112→48 Hz 底鼓、反拍 bandpass 1.9 kHz 军鼓噪声、`PARADE_MEL` 三角 + 轻 sawtooth 号角、每 1.6 s 三角 98 Hz 低音） | `P` / 「♪ 巡游」或自动（载入 8 s 后首趟，80 s 一圈 + 10 s 休，约每 90 s 一趟） | `music → paradeGain` = `0.58·paradeL·paradeProx` | **跟随队伍**：`parade.audioPos`（闭合路线曲线 `u = (s − FLOAT_OFF/2)/routeLength`，领队后约 11.8 m 的队伍中点） | **R0 14 m / R1 46 m** |
| 4 | 开演提示 `showStart()` / 巡游号角 `paradeFanfare()` | sfx 总线一次性提示音 | 灯光秀 `onChange(true)` / 巡游 `onStart` | `sfx`，但振幅 × 对应 `showProx` / `paradeProx`（`prox ≤ 0.02` 直接不发声） | 同 #2 / #3 | 同 #2 / #3 |
| — | 环境音 `amb`（海浪 + 风常驻、海鸥每 7–16 s 随机）、乘坐/设施循环音与所有一次性音效（`sfx`） | 非音乐 | — | `amb 0.5` / `sfx 1.0`，**全局，不按距离**（保持不变） | — | — |

> 注：`audio.js` 之前的音乐盒是 X 组之前的**原始提交 `7f1b171`（2026-12-19）** 就有的；旧的 `musicVol` 把「木马/摩天轮距离 + show + parade」取 max 写成 `music.gain`，且 music box 的排音条件只看 `musicVol > 0.02`（所以灯光秀/巡游期间也会顺带排音乐盒音符）——现在三者彻底拆成独立子增益、各自按自己的距离调度。

### 2. 实现
- **总线**：`master(0.55, 静音→0) → sfx(1.0) / amb(0.5) / music(1.0, 固定不再每帧写)`；`music` 下三个子增益 `showGain / paradeGain / boxGain`，每个后面串一个 lowpass（`cutoff = 1500 + 18500·prox`，远处渐暗；`prox=1` 时 20 kHz 直通）。`sfx / amb / 静音路由完全不变`（X 组的 `uwFilter` 仍在 `master → destination` 之间）。
- **衰减函数**（`MUSIC_RADII` + `prox(d, r0, r1)`，都在 `audio.js` 顶部）：`d ≤ R0 → 1`；`R0 < d < R1 → (1 − (d−R0)/(R1−R0))²`；`d ≥ R1 → 0`。水平距离（XZ）。
- **停止排音符**：调度条件加 `showProx / paradeProx / boxProx > 0.02`（`PROX_MIN`），超出即不排任何音符；走近回来时按 `showT / paradeT` 对齐（原有 `k > step + 12` 跳积压逻辑），不会补放。
- **平滑**：所有子增益与 lowpass 用 `setTargetAtTime(..., 0.25)`，走近/走远渐入渐出无爆音；`music.gain` 固定 1.0，`prox = 1` 时输出与改前逐 dB 一致。
- `main.js`：`SHOW_AUDIO_ANCHORS = [[73,-62],[2,-45],[-62,6],[0,50]]`；每帧算 `showDist`（到 4 锚点最小距离）与 `paradeDist`（到 `parade.audioPos()`，仅巡游运行时，否则 1e9），连同 `ferrisDist / carouselDist` 一起传给 `audio.update`。
- `parade.js`：新增 `audioPos()`（复用 `_p` / `_ap`，零分配）；`main.js` 的 `__park.paradeAudioPos` 暴露当前声源点。
- 调试：`__park.audio.musicState` → `{ showP, paradeP, boxP, showDist, paradeDist, showGain, paradeGain, boxGain, showLP, paradeLP, boxLP, musicGain, showStep, paradeStep, boxStep }`；`__park.audio.musicRadii` → 半径表。
- 帮助 `index.html`：`M` 条目恢复「八音盒（旋转木马 / 摩天轮）」并说明「音乐（八音盒、夜间灯光秀、巡游）都按距离远近衰减：走近渐入、离远就听不见」；`V / P` 条目补「声音按距离衰减 / 巡游鼓乐跟着队伍走」。

### 3. 实测（Playwright headless Chrome 1440×900，`createGain` 挂钩给 `master / sfx / amb / music / showGain / paradeGain / boxGain` 各接 `AnalyserNode(2048)`，20 ms 采样；脚本 `.agents/sb-music/prox.mjs`（gitignored，不进仓库）；100 ms `paradeStop()` 守卫压住自动巡游；`pageerror 0`）
- **出生点静止**（2.5 s）：`music / show / parade / box` peak 全 `0 (−∞)`（`showDist 73.2`），`amb` −22.7 dB 正常。
- **音乐盒**：
  - 旋转木马旁（玩家 `(-48, 58.4)`，距中心 11.4 m）：`boxP 0.833`、`boxGain 0.588`、`box` 总线 peak **0.1185（−18.5 dB）**（= `music` peak，show/parade 0）；靠得更近 `(-48, 50.2)`：`boxP 0.907 / boxGain 0.677 / peak −17.6 dB`。
  - 摩天轮旁 `(-62, 19.4)`（距中心 13.4 m）：`boxP 0.737 / boxGain 0.456 / peak −21.5 dB`。
  - **乘坐旋转木马**（`mode='riding', ride='carousel'`）：`boxP 1 / boxGain 0.885 / peak 0.1709（−15.3 dB）`。
  - 远处 `(0, 123)`：`boxP 0 / boxGain 0`、`box` peak `2e-5（−96 dB，淡出残尾）`、`boxStep` 冻结（23 → 23，无音符调度）。
  - 由远走近（x=−48，z 95→52，距中心 48→5 m）：`boxP 0 → 0 → 0.035 → 0.473 → 0.907`、`boxGain 0 → 0 → 0.025 → 0.34 → 0.67`、`boxLP 1500 → 18040 Hz` 单调；瞬移到近处后 1.4 s 每 60 ms 采 `boxGain`：`0.236 → 0.344 → 0.414 → … → 0.679` 单调平滑（无阶跃 / 无爆音）。
- **灯光秀**（`N` 切夜晚，`show.level > 0.3`）：
  - 4 个锚点探针 `showP = 1`：舞台 `showGain 0.385（刚切点还在爬升）/ peak −17.5 dB`、喷泉 `0.615 / −17.3 dB`、摩天轮 `0.620 / −16.7 dB`（此处顺带听到音乐盒 −18.8 dB）、主街中点 `0.620 / −16.8 dB`；舞台停留 2 s：`show` peak 0.128（−17.8 dB）、`showSeq.step +7`。
  - 远处：码头 `(160, 20)`（`showDist 119.6`）、大门 `(0, 120)`（`70`）、椰风岛 `(188, 84)`（`185.9`）：`showP 0 / showGain 0`（码头 1.6 s 后残 0.001）、`show` 与 `music` peak 均 `0 (−∞)`、`showSeq.step` 冻结（delta 0）。
  - 夜 → 主街中点方向（z 110→68，`showDist 60→18`）：`showP 0 → 0.128 → 0.51 → 1`、`showGain 0 → 0.069 → 0.284 → 0.577`、`showLP 1500 → 19997 Hz`；从远处瞬移到 z=68 后 `showGain` 每 60 ms：`0.140 → 0.244 → 0.322 → … → 0.618` 单调平滑。
  - `showStop()` 淡出后 `show / music` peak `0 (−∞)`。
- **巡游**（`paradeStart()`，`level > 0.5`）：
  - 队伍中点旁 3 m：`paradeP 1 / paradeGain 0.516–0.580`、`parade`/`music` peak **0.0862（−21.3 dB）**、`paradeSeq.step +4`；`show` 0。
  - 20 m：`paradeP 0.684 / gain 0.391 / peak −22.1 dB`；30 m：`paradeP 0.265 / gain 0.150 / peak −26.1 dB`（单调衰减）。
  - 距离扫描（跟随声源、每档停 0.8 s）：`60 m → 0 / gain 0 / LP 1501`、`50 m → 0 / 0`、`40 m → 0.090 / 0.041 / 2806 Hz`、`30 m → 0.375 / 0.192 / 7632 Hz`、`20 m → 0.853 / 0.452 / 15933 Hz`、`12 m → 1 / 0.575 / 19837 Hz`。
  - 60 m 外 1.8 s：`parade` / `music` peak `0 (−∞)`、`paradeStep` 冻结；`paradeStop()` 淡出后 peak `0`。
- **两源并存互不干扰**：灯光秀开 + 巡游开（巡游在入口广场附近）——玩家站舞台 `(73, −62)`：`showP 1 / showGain 0.614`、`show` peak 0.1335（−17.5 dB）、`showStep +6`；`paradeP 0 / paradeGain 0`、`paradeStep` 冻结、`parade` peak `0`。玩家贴近巡游（广场）：`paradeP 1 / paradeGain 0.580 / peak −19.1 dB`，`showP 0.208 / showGain 0.115 / show peak −29.6 dB`（广场离主街中点锚点 41 m，灯光秀确实按距离压到约 1/5 音量；离任一锚点 > 60 m 时为 0，见上「远处」）。
- **号角按距离**：`audio.showStart()` 在舞台旁 `sfx` peak **0.1111（−19.1 dB）**、在大门 `(0,120)` `0（−∞）`；`audio.paradeFanfare()` 巡游旁 3 m `0.1089（−19.3 dB）`、60 m 外 `0（−∞）`。
- **不变量**：`M` 静音 `master.gain 0`、采样全 0，恢复 0.55；`sfx` 乘坐旋转木马 `rideStart` peak **0.1196（−18.4 dB）** 与改前一致；`amb` 海浪 −22.7 dB 不变。
- `npm run check:games`（23 文件 / 24 段脚本）、`npm run build`、`npm run test:run`（78 passed）全绿；联动验证走 preview 端口 5942（worktree 的 `dist`）。


## 游客 NPC 寻路遵守障碍 / 水域（`js/npc.js` + `main.js`）

**症状**：游客直接穿过海风喷泉水池、走进售货亭 / 摊位 / 长椅 / 花坛 / 游乐设施。根因是 `createCrowd` 的手工路线只是意图点，采样时只做线性插值，**从不查碰撞**，而点位的摆放本身也有多处压在障碍上（喷泉环 r 15.9–17.3 与座椅 / 花坛重叠、摩天轮平台与钟楼花钟前、摊位前 `x=±8` 正好在花盆里、沙滩舞台 / 救生站 / 旋转木马 / 碰碰车 / 巡游路线之外的机械区环路等）。

**排查**（Playwright headless Chrome，`__park.crowd.npcs` 10 Hz 采样 30 s = 300 帧 × 152 个 NPC，按 `world.js` 同一套圆 / OBB 数学、身体半径 0.26 判穿透，读 `__park.col.items`）：命中 **17 类碰撞体、4,385 个 NPC·帧次**（同一 NPC 同时压两个碰撞体算两次）：

| 碰撞体 tag | 位置 | NPC·帧次 | NPC 数 | 说明 |
|---|---|---|---|---|
| `planter` | 主街 `x=±7.9` 花盆、花园花岛 | 1655 | 12 | 5 个摊位浏览站位 + 花园 / 步道环线穿越 |
| `fountain` | `(2,-45)` r 8.55 | 669 | 6 | 最远进到池心 8.37 m（花园 8 条环线的弦 + 半径 15.9/16.6/17.3 与座椅/花坛错位后的路线） |
| `carousel` | `(-48,47)` r 10.4 | 344 | 3 | 机械区横穿车道 |
| `bench` | 主街 / 花园 / 广场 / 观景台 | 319 | 9 | 花园环线弦线切长椅、主街长椅浏览 |
| `ferris-platform` | 摩天轮站台 | 307 | 2 | 摩天轮排队站位与侧环线压在站台上 |
| `clock` | 花钟 `(19,-98)` r 5.2 | 300 | 1 | 看钟的游客站在花钟圆心旁 |
| `stall` | 摊位 | 296 | 4 | 前庭气球摊 / 步道小吃摊的环线和站姿 |
| `gate` / `booth` | 正门柱 / 游客中心 | 135 / 122 | 2 / 3 | 广场环线 `z=99/108` 与入口柱、游客中心重叠 |
| `stage` | 沙滩舞台 | 65 | 2 | 沙滩闲站游客直接站在舞台上 |
| `flowerbed` | 花园花坛 | 60 | 3 | 花园外环线 r 17.3 穿过花坛 |
| `lifeguard` | 救生站 | 38 | 2 | 沙滩斜穿路线 |
| `bin` / `fence` / `flag` / `tree` / `sign` / `lamp` | 垃圾桶 / 围栏 / 旗杆 / 树 / 牌 / 路灯 | 21 / 20 / 15 / 15 / 2 / 2 | 共 10 | 半径 0.24–0.4 的小碰撞体被路线擦过 |

水域与边界：原路线最东只到沙滩 `x=86`（岸线 `shoreX(z) ≥ 99.5`）、码头 `x≤152.5`（`z 19.2/20.7` 在栈桥内）、最远 `z=-102.2 / 124`，全部在 `WORLD` 内、不在水里——**没有下海 / 出界**（Brute-force 采样同样 0）。巡游队伍（`parade.js` 独立路线）与宠物犬（`dog.js` 已用 `col.resolve` + `isDeepWater`）不在本次问题范围内，复核无穿透。

**改法**（统一在 `npc.js`，`main.js` 只多传一个 `col`：`createCrowd(scene, col)`）：

1. **路线一律在加载时重算**（`createCrowd` 内的一次性 `routeAll`，之后每帧采样不变）：
   - 可行走网格：全部路线包围盒外扩 8 m，1 m 网格；格心须 `walkH(x,z) >= 0`（干地 / 广场 / 栈道 / 码头，**不下水**）且在 `WORLD` 内；对 `col.items`（静态碰撞体，含初始停放的车辆，与 `world.js` 同一套圆 / OBB 判定）做 **0.34 m 净空**判定。
   - 每段原始 intent（车道 `a→b`、环线相邻点、站姿点）先 `nearestFree` 吸附到最近的可站立点（站姿点被吸到障碍外缘，**朝向不变**），再尝试直线；直线被挡（精确胶囊 / OBB / 干地检测，段内 0.25 m 采样 `walkH`）才用 8 邻域 A*（不切角、障碍邻格 1.7× 代价让它走步道中间），最后拉直（string-pull，同样用精确检测），得到的新折线**每一段都 0.34 m 净空**。
   - 结果：环线绕开花坛 / 长椅 / 花盆 / 喷泉，车道绕过旋转木马 / 站台 / 摊位 / 舞台等；摊位浏览者从花盆里被挪到花盆旁仍面朝摊位，摩天轮 / 过山车 / 跳楼机 / 码头排队点与看钟游客各自挪出障碍物边缘。
   - 开销：只在加载时算一次，没有阻挡的段直接直线通过（不跑 A*）；实测页面启动从 ~1.11 s 到 ~1.25 s（**+0.14 s**），每帧成本不变（仍是 152 个 NPC 的折线采样 + 9 辆可移动车辆（`veh-*`）圆的小循环）。
2. **动态碰撞体**（可骑走的自行车 / 摩托车 `veh-*`）：运行时对停着的车做圆推离（`r + 0.3`），玩家把车停在 NPC 路线上也不会穿过去。
3. 路线数据结构统一成 `n.route`（折线）+ `n.seglen / n.total`，`kind` 仍保留 `loop / lane / stand` 仅作调试分类；`sample()` 对 `lane` 按原逻辑沿折线往返、`loop` 环形、`stand` 固定点，朝向平滑（`dt*6`）、停留（dwell）逻辑原样保留。`world.js` 的 `Colliders.resolve` 没改，玩家 / 车辆 / 狗行为不变。

**验收**（Playwright headless Chrome，桌面 1440×900 + 触屏 844×390；脚本 `.agents/npc-verify.mjs` / `.agents/npc-scan.mjs`（gitignored），preview 5987）：

- **穿透**：改后 35 s × 10 Hz（桌面 53,048 / 触屏 53,200 NPC·样本）对全部静态碰撞体（半径 0.26 与 0.34 两档）**命中 0 / 0**；对 152 条新路线按 0.1 m 步长扫描 **151,820 个采样点命中 0**；水里 0、越界 0；离喷泉池心最近 **9.07 m**（= 8.55 + 0.34 净空 + 步长）。改前同脚本 30 s 为 4,385 命中 / 17 类。
- **仍正常走动 / 不卡死 / 不抖动**：116 个行走 NPC 的位置（loop 45 / lane 71）35 s 内每人移动 **21.7–57.7 m（均值 44.8 m，最慢的 0.62 m/s 漫步者理论 21.7 m）**，0 个卡死；相邻 100 ms 位移最大 **0.203 m**（无瞬移）；方向抖动专项（`.agents/npc-jitter.mjs`，12 s × 10 Hz 逐 NPC 统计换向与最大步长）没有在拐角来回抖的 NPC（较高的换向计数只是直线上的坐标符号噪声，路径长度与 `speed × 时间` 吻合）；36 个站姿 NPC 位移 0（被挪出障碍物后原地站住）。pageerror 0、console error 0。
- **截图**（`.agents/shots/`）：`npc-before-fountain-north|fountain-east|beach|street-stalls|carousel-1440x900.png` 与对应 `npc-after-*-1440x900.png`，另 `npc-after-{fountain-north,fountain-east,beach}-844x390.png`。改前可见：NPC 站在喷泉池沿 / 花坛 / 花盆 / 沙滩舞台上、走在旋转木马圆台里；改后全部在障碍外侧的步道 / 沙滩上，环线仍绕喷泉走。
- **回归**：`npm run check:games`、`npm run build`、`npm run test:run` 全绿。

## 平板横屏：触屏摇杆 / 动作键整体上移（2026-12）

**反馈**：平板端左下方向摇杆与右侧三个动作键（跑 / 跳 / 互动）位置太低，手持平板时手指托在底边，按起来别扭。

**定位**：改前触屏控件贴底 —— `#joy { bottom: safe + 1.8--s }`、`.touch-actions { bottom: safe + 1.6--s }`，平板横屏（`--s` 14.59 / 15.58px）距底只有 **26 / 23px（约 3% 视高）**，而手机 844×390 是 20 / 18px（约 5%，比例反而更大）；尺寸本身没问题（摇杆 11.5`--s`、动作键 4.2 / 4.8 / 5.8`--s`，都 ≥44px）。

**改法**（`css/style.css`，只改位置、不改尺寸，仍是 `--s` 单刻度）：
- `:root` 新增 `--ctl-lift: 0px`，`#joy` / `.touch-actions` 的 `bottom` 末尾加 `var(--ctl-lift)`；尺寸、左侧 / 右侧偏移、knob、`gap`、`.tbtn-run` 的 `margin-bottom` 全部不动。
- 布局开关：`@media (min-width: 900px) and (min-height: 600px) { body.touch { --ctl-lift: calc(var(--s) * 4.8); } }` —— 命中平板横屏（1024×768、1180×820、1366×1024），**不命中**手机横屏 844×390 / 667×375 / 732×412（宽 < 900）、竖屏 390×844 与 932×430 这类细长手机；桌面 `body.touch` 不存在，完全不受影响。
- 抬升量 4.8`--s` ≈ 9.1vmin，加上原来的 1.8 / 1.6`--s` 后距底 ≈ 12.5% / 12.2% 视高（`--s` 封顶 16px 后 1366×1024 为 10.3% / 10.0%）。

**实测**（Playwright headless Chrome，`hasTouch: true, isMobile: true`，preview 5948，脚本 `.agents/touchctl-probe.mjs` / `.agents/touchctl-verify.mjs`）：

| 视口 | `#joy` 距底（改前 → 改后） | `.touch-actions` 距底（改前 → 改后） | 抬升 |
|---|---|---|---|
| 1024×768 平板 | 26.3px (3.4%) → **96.3px (12.5%)** | 23.3px (3.0%) → **93.4px (12.2%)** | +70.0 / +70.1px（4.8`--s`） |
| 1180×820 平板 | 28.0px (3.4%) → **102.8px (12.5%)** | 24.9px (3.0%) → **99.7px (12.2%)** | +74.8px |
| 1366×1024 平板 | 28.8px (2.8%) → **105.6px (10.3%)** | 25.6px (2.5%) → **102.4px (10.0%)** | +76.8px |
| 844×390 手机 | 20.3px → 20.3px（不变） | 18.1px → 18.1px（不变） | 0 |
| 667×375 / 732×412 / 390×844 手机 | 不变（y / x / 宽高逐项与改前一致） | 不变 | 0 |

- 尺寸 / 触控目标不变：1024×768 摇杆 167.8px、跑 61.3 / 跳 70.0 / 互动 84.6；手机 129.9 / 47.5 / 54.2 / 65.5，均 ≥44px。
- 与顶部 HUD 零重叠：`#joy` / `.touch-actions` 对所有可见 HUD（`.minimap-wrap`、`.map-zoom-ctl`、`.chiprow`、`.topright`、`#backlib`、`#fac-tip`、`#prompt`、`#toast`、`#nav-hud`、`#oxygen`、`#jet-warn`、`#infocard`）rect 交集为空；提示条 3 秒状态（传送到摩天轮互动点 → `#prompt.show`）同样不压控件；`scrollWidth === clientWidth` 无横溢。
- 触屏操作正常（CDP `Input.dispatchTouchEvent` / `touchscreen.tap`，平板与手机各跑一遍）：推摇杆角色移动（1024×768 800ms 走 2.5m，松手 `joy.mag = 0`）、点「跑」切换 `.on` + `aria-pressed`、点「跳」离地、点「互动」上 / 下摩天轮（`mode: riding → walk`）、清屏隐藏控件 + 右下「显示界面」恢复。
- 放大态大地图（`body.map-open`）仍会盖到控件区域 —— 改前就这样（手机端本次未改位置也同样重叠，地图打开时控件仍保留），不在本次范围；抽屉 `body.info-open` 仍由 CSS 隐藏控件。
- 截图（`.agents/shots/`）：`sb-touchctl-before|after-tablet-1024x768.png`、`sb-touchctl-before|after-tablet-1180x820.png`、`sb-touchctl-before|after-phone-844x390.png`、`sb-touchctl-after-zoomed-tablet-1024x768.png`、`sb-touchctl-after-zoomed-tablet-1180x820.png`。
- 回归：`npm run check:games`、`npm run build`、`npm run test:run` 全绿。

## 夜间前照灯：摩托艇 / 摩托车车头灯（有人骑才亮，光束 + 地面 / 水面光斑，`js/headlights.js`，`__park.headlights`）

> 2026-12 追加：可乘坐的水上载具从 3 艘摩托艇扩到 6 艘（新增帆船 / 快艇 / 小艇，各带自己的 `SPEC`：`speedboat` 船头大灯、`sailboat` / `dinghy` 船头小灯），规则不变「有人乘坐才亮」；见上一节「海风帆船 / 海风快艇 / 海风小艇」。`createHeadlights` 的 `jetskis` 入参现在传 `rides.waterFleet`。

- **两条规则**：
  1. **无人乘坐时全灭**：3 辆摩托车（南租车点红 `moto1` / 蓝 `moto2` + 北租车点黄 `nmoto1`）与 3 艘摩托艇（东 `jetski` / 北 `jetski2` / 南 `jetski3`）停放时没有光束、没有光斑、没有灯罩光晕、没有 SpotLight，车头灯罩也不发光（`headlightLamp.emissiveIntensity = 0.12`，普通玻璃质感；玩家正在骑某辆时其余停放车辆仍全灭）。
  2. **玩家上车才亮**：`headlights.update(dt, elapsed, night, player.pos, game.activeRide)` 只把 `game.activeRide`（`ride.riding`）那一辆点亮——`lit` 按 `FADE_RATE = 9/s` 渐入（约 0.2–0.3 s），下车（`exitRide()` 清空 `activeRide`）后下一帧立即全灭（`lit = 0`、对象隐藏、spot 归零、灯罩自发光回收敛到 0.12）。
- **实现**（`js/headlights.js`，`createHeadlights({scene, vehicles, jetskis, M})`；`main.js` 在 `rides.list` 循环之后调用；`vehicles.js` / `jetski.js` 的 ride 对象新增 `group` 引用，车头灯罩改用独立材质 `headlightLamp`，不再复用整夜常亮的路灯 `glassLamp`）：
  - **双层体积光锥体**（挂在车体 `group` 灯罩处；摩托 `(0,0.92,0.77)`、艇 `(0,0.42,1.41)`；沿局部 +z、下压 0.085 / 0.075 rad；共用 `AdditiveBlending + DoubleSide + depthWrite:false + fog:false` 的 `ShaderMaterial`）：
    - 外层（宽、淡）：半径 `0.07→2.05`（摩托）/ `0.07→1.92`（艇），长 13.5 / 12.5 m，`uOpacity` 0.085 / 0.078，`uSharp 1.7`，`uFill 0.10`，色 `(1.0, 0.88, 0.68)`；
    - 内芯（窄、亮）：半径 `0.05→0.80` / `0.05→0.78`，长 9.5 / 8.5 m，`uOpacity` 0.20 / 0.18，`uSharp 2.6`，`uFill 0.16`，色 `(1.0, 0.94, 0.80)`；
    - 片元：`edge = pow(smoothstep(0, 0.92, facing), uSharp)` 羽化轮廓、`axial = pow(1−vT, 1.55)·(1−smoothstep(0.82,1,vT))·smoothstep(0,0.04,vT)` 从灯罩起亮并沿长度渐隐收口、`body = uFill + (1−uFill)·edge`（保留一点底光，追尾相机沿光束看时不至于消失，但不再像实心塑料楔子）、`dust = 0.92 + 0.08·sin(17·vT − 0.9t + 1.3·sin(5·vT + 0.21t))` 轻微浮尘流动；总透明度乘 `uNight = k·lit`。
  - **地面 / 水面光斑**（`headlight-pool`，贴在车头正前方）：自建 XZ 平面（摩托 5.2×11.5 m 从车前 0.9 m 起 / 艇 4.6×10.5 m 从 1.0 m 起），随 `heading` 旋转；高度摩托 `max(0, walkH(x,z)) + 0.06`、艇 `waveY(x,z,t) + 0.10`（贴浪面，不会悬在陆地上方）；片元用横向高斯（随距离变宽：`w = mix(0.52, 1.0, smoothstep(0, 0.5, v))`，`exp(-q²·3.4)` 羽化边）+ 纵向 `smoothstep(0,0.14,v)·pow(1−v,1.35)·(0.62+0.38·smoothstep(0.05,0.32,v))` + 约 3.8 m 处略亮的热斑 `1 + 0.35·exp(-((v−0.26)/0.20)²)` + 世界坐标 value-noise 斑驳 `0.84 + 0.16·noise(vW·1.7 ± t·0.05)`（淡淡的波光/地面纹理感，不再是规整的圆片）；`uOpacity` 摩托 0.34 / 艇 0.30，色 `(1.0, 0.88, 0.68)`。
  - **灯罩光晕**（Sprite，径向渐变 additive）：大小 0.62 / 0.56，`opacity = 0.62 / 0.58 × k × lit`；小而成点，不再是大光球。
  - **1 盏池化 `SpotLight`**（无阴影，`0xffe2b0`、强度 `74·k·lit`、距离 26、夹角 0.5、半影 0.9、衰减 1.6）：位置 = 被骑车辆的灯罩世界坐标，目标 = 车头前方 6.5 m 的地面 / 水面高度，让 `MeshStandard` 路面与水面真正被照亮；未骑时 `visible=false / intensity 0`。
  - **昼夜**：`night ≤ 0.03` 整组暗（正午与黄昏都是 `night 0`，和灯塔光束一致只在「夜色」档亮）；渐变系数 `k = clamp((night − 0.03)/0.35, 0, 1)`。`night ≤ 0.03` 时连 `headlightLamp` 也回到 0.12 的暗玻璃。
  - 调试接口：`__park.headlights` → `{ night, occupied, visibleCount, spotCount, spotIntensity, beamOpacity:{motoOuter,motoInner,jetskiOuter,jetskiInner}, poolOpacity, haloOpacity, lensEmissive, rigs:[{id,type,occupied,lit,visible,lamp,pool,heading}], spots:[{on,rig,intensity,pos}] }`；`__park.setHeadlights(false)` 临时关掉整套（同帧 A/B 像素对比用）。
- **实测**（Playwright headless Chrome，1440×900 + 844×390，脚本 `.agents/scripts/hl-probe2.mjs`，preview 端口 5993）：
  - **无人时夜晚全灭**：`night 0.997`，`occupied null / visibleCount 0 / spotCount 0 / poolOpacity 0 / haloOpacity 0 / lensEmissive 0.12`，6 组 `visible:false`（截图 `hl2-night-parked-off-1440x900.png`：车位上的摩托 / 自行车灯罩都是暗玻璃）。
  - **上车才亮**：`moto1` 上车后 `occupied 'moto1' / visibleCount 1 / spotCount 1 / spotIntensity 74 / lensEmissive 4.52`，`moto2` 仍 `occupied:false / visible:false / lit:0`；`nmoto1` 上车 `occupied 'nmoto1' / visibleCount 1`；`jetski` 上车 `occupied 'jetski' / visibleCount 1 / spot 74`；`moto1` 光斑中心落在车前 6.65 m（`start 0.9 + len/2`），`W+D` 转向后 `heading 2.857` 光斑仍在正前（align 1.000）；下车（`teleport` 触发 `exitRide`）后 `mode walk / visibleCount 0 / spotCount 0 / lensEmissive 0.12`（立即熄灭）。
  - **同视角 A/A2/B 像素对比**（`setHeadlights(false)`）：摩托追尾被头灯单独提亮 **9,168 px（0.71%），均值 +39.8 luma**；摩托艇追尾 **16,715 px（1.29%），均值 +40.9 luma**。侧视 / 俯视截图可见柔边双锥光束（亮芯 + 淡外晕）、地面 / 水面羽化光斑与真实被照亮的路面（`hl2-night-moto-side` / `hl2-night-moto-top` / `hl2-night-jetski-side` / `hl2-night-jetski-top-1440x900.png`）。
  - **正午 / 黄昏**：骑行中 `night 0.01` → `visibleCount 0 / spotCount 0 / pool 0 / halo 0 / lensEmissive 0.12`；黄昏同样全 0。
  - **性能**（东滩摩托艇追尾视角，骑艇）：draw call 162（关）→ 168（开）**+6**（2 锥 + 1 光斑 + 1 光晕 + 其它被照亮的场景绘制），fps 127–136（基线 130 左右，基本不变）；无人时 0 额外 draw call；触屏 844×390 无人全灭、`moto2` / `jetski2` 上车点亮正常；pageerror 0。
  - **截图**（`.agents/shots/`）：`hl2-night-parked-off-1440x900.png`、`hl2-night-moto-chase-1440x900.png`、`hl2-night-moto-chase-clean-1440x900.png`、`hl2-night-moto-chase-on2-1440x900.png`、`hl2-night-moto-chase-off-1440x900.png`、`hl2-night-moto-side-1440x900.png`、`hl2-night-moto-top-1440x900.png`、`hl2-night-nmoto1-chase-1440x900.png`、`hl2-night-jetski-chase-1440x900.png`、`hl2-night-jetski-chase-clean-1440x900.png`、`hl2-night-jetski-chase-on2-1440x900.png`、`hl2-night-jetski-chase-off-1440x900.png`、`hl2-night-jetski-side-1440x900.png`、`hl2-night-jetski-top-1440x900.png`、`hl2-night-moto-chase-844x390.png`、`hl2-night-jetski2-chase-844x390.png`、`hl2-noon-jetski-chase-1440x900.png`（v1 的 `hl-*` 图也保留未删）。
- **帮助同步**：`index.html` 桌面 / 触屏帮助的「摩托艇」「自行车 / 摩托车」段落写明「夜里骑上后车头灯才会亮起、向正前方投出光束，照亮前方约 8–15 m 的海面 / 路面（无人乘坐时不开灯 / 车灯全灭）」。

## 已知取舍

- 触屏不提供镜头距离缩放（小地图有双指捏合）；镜头距离用默认 7.2 m。
- 手机清晰度靠自适应 DPR（初始 min(dpr, 2.25)，可升到 min(dpr, 3)，低 fps 自动退到 ≥1.5）；超高 DPR 屏（3.5）不追到原生 DPR，以帧率换清晰度。
- 游戏面不做双主题（沿用项目硬约束 11），HUD 配色固定海滨海报色。
- 旋转引导靠 CSS `orientation: portrait` + `body.touch` 判定；`screen.orientation.lock('landscape')` 只在进入全屏时尽力调用一次（`catch` 失败，不强制，非全屏 / 桌面不锁）。

## 手机端小地图界面整理（Q 组）

- **隐藏「目的地」按钮**：触屏 1×（`body.touch`）不显示 `#mm-list-btn`——`width/height/min-width/min-height: 0`、`padding: 0; border: 0; overflow: hidden; opacity: 0; visibility: hidden; pointer-events: none`（不是 `display:none`，按钮里的「目的地」文本仍可被浏览器翻译）；`#mm-list` 在触屏 1× 由 CSS（`body.touch .minimap-wrap:not(.zoomed) .mm-list`）和 JS 双重兜底，即使被强行加 `.open` 也保持 `opacity: 0; visibility: hidden; pointer-events: none`。目的地入口改为：轻点地图标记直接导航，或放大到大地图后用侧边栏列表；桌面 1× 的 `目的地 L / 地图 F / + −` 按钮栏与 `#mm-list` 弹窗完全不变。
- **`+ / −` 紧贴地图（AP 组返工已改为单枚切换按钮）**：触屏 1× 的 `.map-zoom-ctl` 绝对定位在 `.minimap-wrap` 右外侧（`left: calc(100% + 0.3--s)`、`top: calc(0.55--s)` 与画布顶对齐）；现在是一枚 `max(44px, 3.3--s)` 圆形按钮（手机 44px、平板 48.1px），1× 只显示 `+`、放大态只显示 `−`，放大态由 `.minimap-wrap.zoomed .map-zoom-ctl` 放回大地图左下角。详见末尾「紧凑布局 + 单按钮切换（AP 组返工）」。
- **触屏 1× 导航条（AP 组返工后左缘 = `100% + max(44px, 3.3--s) + 1.45--s`，实测手机 191.9 / 平板 238.8）**：`#nav-hud` 在 `.minimap-stage` 内定位 `left: calc(100% + 5.25--s)`（= 0.55 padding + 0.3 间距 + 3.9 胶囊宽 + 0.5 间距）、`top: 50%; transform: translateY(-50%)`。**改版前**宽 20`--s`、高 51.7px（手机）/66.2px（平板），带设施名；**现在**只显示箭头 + 距离，宽 10.2`--s`、高 37.3px（手机）/48.1px（平板），实测数值与截图见「手机端导航条精简（2026-12）」。屏幕宽 ≤560px（窄竖屏）改排到小地图下方（`transform: none; left: 0; top: calc(100% + 0.8--s); width: 10.2--s`）。导航条不与缩放胶囊、chips、右上按钮、返回入口、摇杆、动作键、toast、fac-tip/infocard 重叠，`scrollWidth === clientWidth`。
- **实测（Playwright headless Chrome，`hasTouch: true`，844×390 / 667×375 / 1024×768 / 568×320 + 桌面 1440×900）**：
  - 触屏：`#mm-list-btn` rect 0×0、`visibility:hidden`、`opacity:0`、`pointer-events:none`，`elementFromPoint` 不命中；按 `L` 后 `window.__park.mapListOpen === false`、`body.mm-list-open` 不出现、`#mm-list` 保持 hidden/0；程序调用隐藏按钮 `.click()` 也不打开；强行加 `.open` 仍不可见。
  - 缩放：点 `+` 后 `mapOpen === true`、`zoom = mapZoomMax()`（3.01 / 2.89 / 4.68 / 2.44），侧边栏、`#map-close`、侧栏列表行可见且 ≥44px，点侧栏行开始导航（`nav.state.active`，`#nav-hud.on` 在大地图顶部、不压侧栏/关闭/缩放键）；点 `−` 回 1×；双指捏合张开 → 放大、捏合 → 回 1× 均通过；轻点小地图标记开始导航；CDP 触摸推摇杆角色移动 4.3m 后松手停止；`跑` 切换、`跳` 起跳、`互动` 键可命中。
  - 桌面 1440×900：`body.touch` 不出现；`.map-bar` 仍 flex 一行显示 `目的地 (124×40)`、`地图 (105×40)`、缩放切换按钮（40×40，AP 组返工后由两枚合为一枚）；`L` 开关弹窗（焦点第一行 `.mm-item`、Esc 关闭焦点回 `#mm-list-btn`）；点按钮开弹窗（30 行）、点行开始导航；`F` 开放大地图（焦点 `.map-dest`、`#map-close` 高 36.8px、缩放键在地图内左下）、再按 `F` 收起焦点回 `#map-open-btn`；点 `+` / `−` 两档切换正常。
  - `npm run check:games`、`npm run test:run`、`npm run build` 全绿；pageerror 0。


## 夜间海滨舞台演出 + 台下 NPC 观众（`js/stage.js` + `audio.js` + `main.js`）

**用户反馈**：「海滨舞台在晚上，怎么没人唱歌跳舞？需要有人唱歌跳舞，而且底下有一群 NPC 观众。」

### 1. 触发与周期

- **跟随夜间灯光秀**（不另开时段）：`stage.js` 的 `want = show.want`，`level` 用与灯光秀相同的 `dt × 2.0` 平滑（`fadeIn`），`level` > 0.01 才渲染。
  - 切到夜晚（`N` / `__park.setTime(1)`）→ 约 **2.0 s** 后灯光秀自动开演（`show.js`），舞台演员 + 观众在同一时间淡入（约 1.5–2 s 到满强度）；
  - 右上「✦ 灯光秀」/ `V` 再按一次停止，或切回黄昏 / 正午：灯光秀淡出，演员与观众随之淡出（`level` < 0.012 吸到 0、整组 `visible = false`、0 draw call）；再开灯光秀会重新出现；
  - 白天 / 正午无演出、无观众（与灯光秀一致）。
- **相位**（`__park.stageShow.phase`）：`off`（无演出）→ `fadein`（淡入）→ `on`（`want && level > 0.98`）→ `fadeout`（淡出）。
- **舞台**：沿用 `park.js` 的台面 `(73, -62)`、`ry 0.15`、台面顶 = `natH(73,-62) + 1.02`（实测 y **1.204**）；演员全部站在台面上、朝向观众（局部 +z，世界朝向 ≈ `ry = 0.15`）。舞台追光 / 频闪 / 灯带（`show.js`）照常工作。

### 2. 演员（5 人：1 主唱 + 4 舞者）

- 全部为与园区 NPC 同比例（1.9 m）的程序化低模（腿 / 臂 / 躯干 / 头 / 帽子 / 嘴 8 个 `InstancedMesh`，演员 + 观众共 21 个实例 → **8 draw call**；主唱的麦克风是 1 个合并顶点色网格 → **+1**，合计 **9 draw call**，隐藏时 0）。新增独立几何 1 套 + 嘴（小盒）+ 麦克风，其余与 `npc.js` / `parade.js` 同款骨架。
- **主唱**（台前中央局部 `(0.1, 0.75)`，红衣米裤，`scale 1.04`）：右手持麦克风举到嘴边（麦克风按右手 → 嘴的方向摆放，随手臂 / 头一起动），左手随节拍挥动打手势，髋部左右摇摆（`torsoRz`、`legL/R` 交替点地）、点头，**嘴随唱句开合**（`mouth = 0.22 + 0.9·max(0, sin(8.6t))·(0.5+0.5·beat)`），朝向缓慢左右环视。
- **4 名舞者**（台后一排，局部 x = −2.65 / −0.95 / 0.95 / 2.65，亮色演出服）：**2 s 一个动作循环**，每 2 s 换一个（各自相位错开 0.45）：
  1. 双臂上举交替摆动 + 点膝弹跳；
  2. 左右横跨步（台面局部 x ±0.35 m）+ 双臂平举摆臂；
  3. 原地 360° 转身（相邻舞者反向）+ 双臂展开；
  4. 每拍双手在胸前合掌（开合 `sin(2π·2t)`）+ 弹跳。
  所有弹跳 / 摆幅乘 `beat` 与 `level`（淡入淡出时动作同步柔和）。
- 表演者之间最小间距 ≥ 1.5 m，动作（横跨步 / 转身）不出版面（局部 |x| ≤ 3.1、|z| ≤ 2.3 m）。

### 3. 台下 NPC 观众（15 人，3 排，面朝舞台）

- 站位：舞台正前方沙地，舞台局部 **3 排** z = 4.7 / 6.7 / 8.8 m，x 各自错开（共 16 个候选点位；加载时按 `col` 静态碰撞体做 **0.34 m 净空** + 干地（`walkH ≥ 0`）检查，被遮阳伞 / 岩石挡住的点位沿外法线方向 0.3 m 步进找空位仍不行就跳过；实测最终 **15 人**）。
- 实测净空：到 `stage` 碰撞盒最近 **1.39 m**（台沿外 1.4 m 起排）、最远 5.50 m；对全部静态碰撞体（半径 0.34 m）命中 **0**；两两最小间距 **2.10 m**；全部 `walkH > 0`（干地）；朝向对准主唱，前向点积均值 **0.998**（最小 0.993）。
- 行为（每人固定一种，随拍子跳弹 `0.02–0.045·beat`）：
  - `sway`（摇摆）：身体左右倾、头左右看、偶尔抬右手挥手；
  - `clap`（鼓掌）：每拍双手合掌（开合 2 Hz）+ 轻点头；
  - `cheer`（欢呼）：双手举高交替摆、每隔一阵小跳（`sin^6` 脉冲）、张嘴欢呼。
  - 嘴也随欢呼 / 鼓掌开合；`level` 淡出时动作幅度一起收。
- **不挡玩家 / 不参与碰撞**：观众不写入 `crowd.npcs`、也不加入 `col`，玩家可从人群中间直接穿过（和巡游队伍同样处理）；与巡游路线（绕喷泉 / 主街，离舞台 ≥ 45 m）不冲突；园区常规游客路线（`npc.js` 的东侧沙滩散步线）照常经过舞台前广场，与观众偶有重叠属正常穿行。

### 4. 现场歌声（`audio.js`，`music` 总线，按距离衰减）

- 新增 `music` 总线第 4 个子增益：`music → stageGain(0.42·stageL·stageProx) → stageLP(1500 + 18500·prox) → music → master → uwFilter → destination`（**不直连 destination**，静音 / 水下滤波照常生效）。
- 半径：`MUSIC_RADII.stage = [16, 52]`（声源 = 舞台中心 `(73, −62)`，水平距离，`≤16 m` 满音量、`52 m` 归零；`stageProx ≤ 0.02` 时不排任何音符）。
- 编曲（`STAGE_STEP = 0.25 s`，120 BPM，与灯光秀节拍对齐）：
  - 主唱：`STAGE_MEL` 32 步 C 大调「啦-啦」人声（锯齿波 + 三角波 → bandpass 900 Hz Q1.1「元音」→ lowpass 2600 Hz，带 5.4 Hz 延迟起振的颤音，长音包络 0.4 s，峰值 0.095·stageL）；每步按 `stageT` 调度（与 `showT` 相同的跳积压逻辑）；
  - 和声：`STAGE_HARM` 32 步低三 / 五度，峰值 0.048·stageL；
  - 观众鼓掌：每拍（偶数步）一次软 bandpass 1.4 kHz 噪声，峰值 0.018·stageL。
- `main.js` 每帧传 `stageDist`（玩家到 `(73,−62)`）、`stageLevel / stageT / stageActive`；`__park.audio.musicState` 新增 `stageP / stageDist / stageGain / stageLP / stageStep`，`__park.audio.showSeq` 新增 `stageStep`，`musicRadii.stage = [16, 52]`。
- 实测（Playwright 无头 Chrome 1440×900，`createGain` 挂钩给 `master / music / showGain / stageGain` 接 `AnalyserNode(2048)`，20 ms 采样 3.5 s）：
  - 舞台前 `(73, −56.5)`（距舞台 5.5 m）：`stageP 1`、`stageGain 0.42`、`stageLP 20000 Hz`、`stageStep 65 → 80`；`stage` 峰 **0.1172（−18.6 dBFS）**、`show` 峰 0.1480（−16.6 dBFS，同一条 `music` 总线上的灯光秀音乐）、`master` 峰 0.096（无削波）；
  - 出生点 `(0, 123)`（距舞台 198.9 m）：`stageP 0`、`stageGain → 0.0001`（淡出尾）、`stageLP 1502 Hz`、`stageStep` 冻结、`stage` 峰 **0**。

### 5. 调试接口（`window.__park`）

- `__park.stageShow` → `{ active, visible, level, phase, t, performerCount, audienceCount, stage: { x, z, deckTopY }, performers: [{ role, x, y, z, heading, mouth }], audience: [{ x, y, z, heading, style }] }`（位置每帧更新；关闭时仍返回站位与 `visible=false`）。
- `__park.audio.musicState` / `showSeq` 里新增的 `stage*` 字段（见上）。

### 6. 验证（Playwright headless Chrome，1440×900 桌面 + 844×390 触屏；脚本 `.agents/stage-verify.mjs`（gitignored）；preview 5951；**全部通过、pageerror / console error 0**）

- 白天：`stageShow.active=false / phase off / level 0 / visible=false`、`stage-mic.visible=false`；5 名演员 + 15 名观众。
- 夜晚（`setTime(1)` 自动开演后）：`active=true、phase on、level 0.994`、`visible=true`、麦克风可见；5 名演员全部 `y = 1.204`（台面）且在台面轮廓内；时间推进（`t 2.57 → 4.16 → 6.58`），主唱嘴开合 `0.22 → 0.63`，舞者 4.2 s 内横移 **0.46 m**、转身 **2.31 rad**。
- 观众审计见上（碰撞命中 0、离台 ≥ 1.39 m、间距 2.10 m、朝向点积 0.998、干地）。
- `showStop()`：约 2 s 内 `level → 0`、`visible=false`、麦克风隐藏；切回黄昏同样 `active=false / level 0`。
- 性能：同一视角演出中临时隐藏 `stage-cast-*` + `stage-mic`（灯光秀照常）`drawCalls 215 → 206`（正好 **+9**，8 个 `InstancedMesh` + 1 个麦克风；关灯 / 白天整组 `visible=false` 时 0）；`fps 134 → 134`（无头 GPU），`frameMs 7.4–7.5`；触屏 844×390 `drawCalls 227`、`fps 134`、无横向溢出。
- 截图（保留在 `.agents/shots/`）：`stage-day-1440x900.png`、`stage-night-wide-1440x900.png`、`stage-night-audience-1440x900.png`、`stage-night-performers-1440x900.png`、`stage-stopped-night-1440x900.png`、`stage-night-wide-844x390.png`、`stage-night-audience-844x390.png`。
- 回归：`npm run check:games`、`npm run build`、`npm run test:run` 全绿。

## 时段切换卡顿优化（N 按钮 / `#btn-night`，2026-12）

**症状**：点「时段」（或按 `N`）切换时画面卡住 2–4 秒，首次切到夜晚、以及夜晚 ↔ 正午 / 黄昏来回切都会卡。

**根因（实测打点，Playwright headless Chrome 1440×900 / 844×390 + 包 `WebGLRenderingContext.getProgramInfoLog` / `linkProgram`）**：

- three.js 把**可见灯光数量**（`NUM_POINT_LIGHTS / NUM_SPOT_LIGHTS …`）编进每个材质的着色器程序缓存键。切时段时，`nightLights`（9 盏点光，`I > 0.2`）、喷泉 2 盏夜灯（`uI > 0.3`）、灯光秀 2 盏 `SpotLight`（`I > 0.5`）各自按**不同阈值**翻转 `.visible`，再加上星空 / 灯塔光束 / 光晕的 `.visible`，于是灯光数量在 1 秒内跳好几次组合（0 / 9 / 10 / 11 点 + 0 / 2 聚光）。
- 每次灯光数量组合变化 → 场景里所有 `MeshStandardMaterial / Lambert / Basic`（三十多个材质变体）都要取一个**新的着色器程序**去编译。ANGLE/D3D11 下程序链接在主线程同步阻塞：打点里每个 `getProgramInfoLog` 卡 **350–420 ms**，一次切夜晚 12 个程序 ≈ **4.1 s**；后续切回还会不断命中没见过的新组合，`renderer.info.programs` 从 33 一路涨到 218（桌面）/ 200（移动）。
- 灯塔 / 星空 / 灯秀对象第一次可见时也要首次编译材质（少量，几十 ms 量级，属次要原因）。
- `setTime()` 本身很轻（只改 `game.nightTarget / noonTarget` + 切 HUD 文案），卡顿全部发生在随后几帧的 `renderer.render()` 里。

**改法**（`js/main.js`、`js/fountain.js`、`js/show.js`）：

1. **灯光可见性收口成一个门**：`NIGHT_LIGHT_ON = 0.006`，`setNightLightsVisible(on)` 每帧统一设置 9 盏夜点光 + 喷泉 2 盏灯 + 灯秀 2 盏聚光的 `.visible`；`fountain.js` / `show.js` 只改 `intensity`（`spotVisible` 改为 `intensity > 0.5` 保持 API 语义）。场景只剩两种灯光状态：白天（0 点 0 聚光）和夜晚（11 点 2 聚光）。
2. **启动后异步预热两种状态**（`warmNightShaders()`，loading 帘幕撤掉 + 帮助卡弹出后 600 ms 触发）：临时把所有夜灯置为可见 → `renderer.compileAsync(scene, camera)`（走 `KHR_parallel_shader_compile`，链接在 GPU 进程并行完成，主线程只花 ~25 ms 建程序对象）→ 立刻恢复真实可见性；夜晚态就绪后再编译一次白天态（`compile()` 的 `traverse` 不看 `.visible`，顺带把开场隐藏的巡游花车 / 钓竿等材质的 0 灯程序也编好）。期间 `renderer.debug.checkShaderErrors = false`（否则 three 调 `getProgramInfoLog()` 会同步等待链接），结束恢复。
3. 运行时切时段只是查已编译程序的缓存：`renderer.info.programs` 全程 78 不变，`linkProgram` 也一次不触发。画面 / 过渡 / 灯光秀 2 s 自动开演 / 灯塔 / 星空 / 喷泉灯全部不变（`__park.shaderWarm` 暴露 `pending | compiling | ready | skipped`）。

**实测**（`.agents/bench/timeswitch.mjs`，每视口新开 Chrome（冷 GPU 缓存），点击 `#btn-night` 或按 `N`，每次后观察 4 s，含夜晚自动开演；`longtask` = `PerformanceObserver('longtask')`）：

| 场景 | 改前（主线程长任务 最大 / 总；rAF 最大间隔） | 改后（最大 / 总；rAF 最大间隔） |
|---|---|---|
| 桌面 1440×900 黄昏→夜晚（首次） | **4084 ms** / 4139 ms | **0 ms** / 0 ms（最大间隔 76 ms） |
| 桌面 夜晚→正午（首次） | 0 ms / 0 ms（该次未命中新组合） | 0 ms / 0 ms |
| 桌面 正午→黄昏（首次） | **3491 ms** / 9969 ms（多段） | **0 ms** / 0 ms |
| 桌面 后续 3 次切换 | 最大 437 ms；程序数 156→218 持续增长 | 全部 0 ms；程序数恒定 78 |
| 移动 844×390 黄昏→夜晚（首次） | **4067 ms** / 4124 ms | **0 ms** / 0 ms（最大间隔 76 ms） |
| 移动 正午→黄昏（首次） | **2292 ms** / 4441 ms | **0 ms** / 0 ms |
| 移动 后续 3 次切换 | 最大 425 ms；程序数 139→200 | 全部 0 ms（1 次 51 ms）；程序数恒定 78 |

（改后剩下的 41.8 ms 间隔是空闲时本来就有的 2 Hz 小抖动，改前同样存在。）

**验收**：

- 三时段截图对照（`.agents/shots/{before,after}-{desktop,mobile}-{dusk,night,night-show,noon}.png`；`before-night` 因卡顿还停在亮天，`after-night` 已经是夜色）：黄昏 / 正午 / 夜晚+灯光秀 两两平均像素差 3–10（云、海浪、设施旋转的相位差），色调整体一致。
- 状态断言（`.agents/bench/visual.mjs`）：夜晚 `lightsOn=9`、可见灯光 `11 点 + 2 聚光`、`stars.visible=true`、灯塔光束 `night>0.9 / visible`、喷泉灯 `~[68, 29]`、约 2 s 后 `show.active=true / level=1 / spotVisible [true,true]`；正午灯光收敛为 0、星空 / 灯塔隐藏、喷泉灯 0；`pageerror 0`。
- 启动（`readyAt`）不变：桌面 ~5.6–6.5 s / 移动 ~2.4 s（预热 ~1.2 s 异步发生在加载完成之后，不阻塞首帧）；白天常驻灯光仍是 0，白天 fps 134 不变。
- `npm run check:games` / `npm run test:run` / `npm run build` / `npm run test:e2e` 全绿。

## 旋转木马触屏互动：靠近必能上木马（全周互动环 + 设施优先 + 缩短防抖）

**症状**（用户）：手机端靠近海风旋转木马，点「互动」经常不能玩、很难触发。

**根因（Playwright `hasTouch` + CDP 触摸实测定位）**：

1. **互动锚点只有一个南侧点**：`rides.js` 的 carousel 可互动项是 `{ x: -48, z: 58.4, r: 3.2 }`（木马中心 `(-48, 47)` 正南 11.4 m、半径 3.2 m），而木马平台碰撞是 `col.addCircle(-48, 47, 10.4)`，玩家半径 0.36 → 能站到的最远内圈是 `r ≈ 10.76`。两者相交只在南侧 **±16° 的弧段**（约 6 m 周长 / 68 m 周长），其余方向贴着平台站也没有「骑上旋转木马」；改前实测 8 个方向里只有正南 1/8 能触发，其余 7 个方向提示被跟着你的宠物犬抢走（`nearest: 'dog'`、「摸摸狗狗」）→ 点「互动」变成摸狗，看起来就是「点了没反应」。三个手机视口（844×390 / 667×375 / 732×412）非南侧 7 个方向 **0/21 成功**。
2. **空点也会上冷却**：`tryInteract()` 先 `game.eCooldown = now + 350` 再判断有没有目标——走近途中在提示出现前点一下「互动」（当时无目标），350 ms 内提示出现后再点就被吞掉；下车后立刻再点提示条重上也落在 350 ms 里。
3. **验证过没问题的部分（不用改）**：提示条与「互动」键的命中（`elementFromPoint` 在三视口都落在 `#prompt` / `#btn-interact` 上，`body.touch #prompt.show` 是 `pointer-events: auto`）；提示条 3 s 自动消失后点「互动」键照常能上（`game.nearest` 仍是 carousel）；第三指同时按摇杆 + 点「互动」（真实双指 CDP 触摸）也能上；木马四周 `r = 10.8` 整圈都可站立（`col.resolve` 扫描 24 个角度全部无阻挡 → 不需要改碰撞）。

**改法**：

- `rides.js` carousel 互动项加 `ring: { x: CX, z: CZ, r: 14.0 }` 与 `pri: 1`（`x/z/r` 仍保留为南侧登乘点，`mapnav.js` 的 `carousel_pt` 导航终点不变）。**整圈都能触发**：玩家到木马中心 `< 14.0 m` 且高度差 `< 1.6` 即可，四周任意方向走近都有「骑上旋转木马」；外圈 14.0 比平台碰撞边 10.4 多 3.6 m，正常步行 1 s 左右就到平台边，3 s 提示条不会在走到之前过期。
- `main.js findNearestInteractable()`：支持 `it.ring`（按到圆心的距离判定，`d = min(锚点距离, 圆心距离)`）与 `it.pri`（可选优先级，**数值大的优先**；同优先级仍取最近）。木马 `pri: 1` > 长椅/躺椅/摊位/车辆默认 0 → 与宠物犬（本来只在没有别的目标时才出现）或长椅同时够得着时，设施赢。其它互动项没有 `ring` / `pri`，行为与改前完全一致。
- `main.js tryInteract()`：防抖 350 ms → **200 ms（`INTERACT_COOLDOWN_MS`）**，并且**只有真的执行了互动才设冷却**——空点（附近没有目标 / 没抛竿）不再上锁，不会吞掉紧接着的那次真实点击；下车后 200 ms 以上再点即可重上。
- 提示条 3 s 自动消失、提示文案池、`#prompt` / `#btn-interact` 的 DOM 与 CSS 都没动。

**验证**（Playwright headless Chrome，`hasTouch: true, isMobile: true` + 真实 CDP 触摸（`page.touchscreen.tap`、`Input.dispatchTouchEvent` 推摇杆 / 双指），测试构建产物 `vite preview`）：

| 项 | 改前 | 改后 |
|---|---|---|
| 8 方向贴平台边（r = 11.1）：「骑上旋转木马」+ 点「互动」上木马 | 1/8（仅正南） | **8/8**（844×390 / 667×375 / 732×412 各 8/8，合计 24/24） |
| 非南侧 7 方向（电机/西/北等） | 0/21（三视口），提示是「摸摸狗狗」或无提示 | **21/21** |
| 摇杆走到南侧 → 提示条可见时点提示条 | 可（1/1 每视口） | 3/3 视口成功（`elementFromPoint` 命中 `#prompt`） |
| 提示条 3 s 消失后点「互动」键 | 可 | 3/3 视口成功 |
| 下车后立刻点提示条重上（230 ms 间隔，原 350 ms 冷却内） | 会被吞（停在 riding） | 3/3 视口成功（`riding → walk → riding`） |
| 东侧摇杆走近 + 双指（按住摇杆同时点「互动」） | 无提示 / 摸狗 | 3/3 视口成功上木马 |
| 连续上下车 5 轮（每视口） | — | 5/5 × 3 视口 |
| 桌面 1440×900：键盘 W 走近 → `E` 上 / 下，4 方向 `E` 上 | 仅南侧锚点可触发（几何） | 4/4 |
| 回归：`bench16` 坐下/起身、气球小铺、海风小吃、宠物犬摸头、摆渡船锚点、摩托艇锚点、`fishing.spot()`、木马旁装饰长椅/垃圾桶处 carousel 优先、与狗同时够得着时 carousel 优先 | — | 全通过，`pageerror 0` |

- 每视口尝试数：脚本化 5 项 + 8 方向 + 5 轮上下车 + 东侧双指 = 19 次（三视口共 57 次），改后全部成功；三视口 + 桌面均 `pageerror 0`。
- `npm run check:games` / `npm run build` / `npm run test:run` 全绿。
- 截图（`.agents/shots/`）：`carousel-touch-844x390-prompt-south.png`、`carousel-touch-844x390-riding.png`、`carousel-touch-667x375-prompt-south.png`、`carousel-touch-667x375-riding.png`、`carousel-touch-732x412-riding.png`、`carousel-touch-844x390-south-final.png`、`carousel-touch-desktop-1440x900-prompt.png`、`carousel-touch-desktop-1440x900.png`（另有排查用 `carousel-touch-probe1.png` / `probe2.png`）。
- 调试：`__park.interactables.find(i => i.id === 'carousel')` 可看到 `ring` / `pri`；`__park.state.nearest` / `prompt` / `mode` 仍照常。

### 扩展：全部娱乐设施「靠近必能上」（2026-12 第二轮，用户：「所有的娱乐设施都需要这样做，排查一下哪些设施难以触发互动」）

**排查方法**：Playwright `hasTouch:true, isMobile:true`，用 `col.resolve` + 逐点回读 `__park.state.nearest` 扫「8 方向贴近点」——沿「设施中心 → 方向」从 12–28 m 外直线走向设施、被碰撞挡住的站立点（就是玩家从该方向走到设施跟前的真实位置）；再用真实 CDP 触摸点「互动」看 `mode/activeRide`。

**排查结果（改前）**：

| 互动点 | 改前 8 方向触发 | 根因（哪个方向贴到设施跟前仍无提示） |
|---|---|---|
| 摩天轮 `ferris` | **0/8** | 锚点 (-62,19.4) r 3.4 只在南前庭；沿排队通道走到轮下、或从东/西/北腿柱旁（距锚点 10–13.8 m）、轮座北侧（16.7 m）全无提示 |
| 过山车 `coaster` | **5/8** | 锚点 (-104,-28.4) r 3.0 只在闸门通道；站台背面（北/东北/西北，距锚点 10.8–12.5 m）无提示（东/西端贴栏杆 2.1–2.35 m 还能触发） |
| 跳楼机 `drop` | **0/8** | 锚点在 (-108,56.6) 南门口 r 3.2；6.2 m 围栏其余三边 6.7–9.3 m、从南门走进围栏内 8.35 m 全无提示 |
| 大摆锤 `pendulum` | **0/8** | 锚点 (-78,59) 南门口 r 3.0；26.4×10.4 m 围栏三边 6.4–13.0 m、四角、围栏内全无提示 |
| 旋转木马 `carousel` | **1/8**（AT 前） | 见上一节（南侧 ±16° 弧段） |
| 碰碰车 `bumper` | **0/8** | 锚点 (-102,9.6) 南门口 r 3.2；25.6×17.4 m 围栏其余三边 4.5–19.3 m、四角、场内全无提示 |
| 摆渡船 `ferry` | 1/1 可站立方向 | 码头只有西侧一个干地接近方向（+ 水中 r 6.0），本来就够 → 只加 `pri`，半径不变 |
| 摩托艇 ×3 `jetski*` | 4/4、4/5、2/5 | 没触发到的方向被园区边界树篱挡在 10 m 外 / 起点在海里（游泳走同一锚点），不是互动问题 → 只加 `pri`，半径不变 |
| 气球小铺 / 海风小吃 | 1/8、4/8 | 锚点 r 3.0 的圆够不到柜台两个前角（站在前角距锚点 3.5–3.8 m → 无提示）；其余失败方向是摊位背面 / 前庭围栏 / 路灯（合理） |
| 咖啡 / 果汁 | 2/8、3/8 | 两个锚点已覆盖整条柜台正面（45°/135° 互相命中对方）；失败方向是木栈道栏杆 / 亭子背面 / 躺椅（合理）→ 只加 `pri` |
| 租车点车辆 ×9 | 2–5/8 | 车位有 `bike-fence` 木栅栏分隔，只能从开口侧贴近；开口侧 4 处贴近任一车都能触发（未改） |
| 长椅/躺椅、宠物犬、钓鱼 | — | 无问题（最近的 sit 在 (32,40)，不在任何设施旁；狗只在无设施时兜底；fishing 未受影响） |

共性根因同上一节第 1 条：每个 ride 只有一个「门侧小圆盘」锚点，绕到设施其它方向 → 没提示，或被宠物犬抢成「摸摸狗狗」→ 点「互动」变摸狗。

**改法（全部走同一套 `ring` / `box` / `pri` 机制，`x/z/r` 锚点与 `mapnav` 导航终点不变）**：

| 设施 / 互动点 | 改前 | 改后 | 覆盖到哪 |
|---|---|---|---|
| 摩天轮 `ferris` | 锚点 (-62,19.4) r 3.4 | `ring` (-62,6) **r 15.0** + `pri 1` | 轮脚（外侧站立 13.7 m）、平台、排队通道、轮座；南前庭由原锚点续上 |
| 过山车 `coaster` | 锚点 (-104,-28.4) r 3.0 | `ring` (-104,-28.4) **r 13.0** + `pri 1` | 24.6 m 站台正面 + 闸门 + 站台背后（最远 12.5 m） |
| 跳楼机 `drop` | 锚点 (-108,56.6) r 3.2 | `ring` (-108,48) **r 10.0** + `pri 1` | 6.2 m 围栏整圈（最远 9.25 m）+ 南门通道 + 围栏内 |
| 大摆锤 `pendulum` | 锚点 (-78,59) r 3.0 | `box` (-78,52) **hx 15.5 / hz 7.5** + `pri 1` | 26.4×10.4 m 围栏整圈（四角 14.55 m）+ 外扩 2.3 m + 南门 |
| 旋转木马 `carousel` | 锚点 (-48,58.4) r 3.2 | `ring` (-48,47) **r 14.0** + `pri 1` | 10.4 m 平台整圈（站立 10.76 m） |
| 碰碰车 `bumper` | 锚点 (-102,9.6) r 3.2 | `ring` (-102,0) **r 16.0** + `pri 1` | 25.6×17.4 m 围栏整圈（四角 15.84 m）+ 场内 |
| 摆渡船 `ferry` | 锚点 (144,20) r 3.4（y 1.2） | + `pri 1`，半径不变 | 栈桥尽头走廊 + 水中 r 6.0 |
| 摩托艇 ×3 `jetski*` | 锚点 r 6.4 + 艇身 6.4 | + `pri 1`，半径不变 | 沙滩锚点 + 艇身 |
| 气球小铺 / 海风小吃 | r 3.0 | **r 4.0** + `pri 1` | 补上柜台两个前角（3.5–3.8 m） |
| 咖啡 / 果汁 | r 2.8 | + `pri 1`，半径不变 | 两个锚点已覆盖整条柜台正面 |
| 长椅 / 躺椅、租车点车辆、宠物犬、钓鱼 | — | **未改** | — |

- `main.js findNearestInteractable()` 新增 `box: { x, z, hx, hz }`（轴对齐矩形，给围栏式大摆锤）；`ring` / `pri` 沿用 AT 的实现。`main.js tryInteract()` 200 ms 防抖 / 空点不冷却沿用 AT。
- 相邻设施不互相误触：碰碰车 ring(r 16) 与过山车 ring(r 13) 只在 (-103, -15.4…-16) 有约 0.6 m 重叠，按「同级取最近（锚点距离）」判给过山车；旋转木马 ring 与大摆锤 box 之间留 1.4 m 空隙、跳楼机 ring 与大摆锤 box 之间 4.5 m、摩天轮 ring 离碰碰车中心 40 m。已用测试点验证（重叠缝判给过山车；木马/大摆锤之间空地无提示；大摆锤 box 东缘 (-62.55,52) 判给大摆锤）。
- 玩法 / 动画 / 上下车 / 位置 / 碰撞 / 提示条 3 s 自动消失 / CSS 都没动。

**验证（改后）**：每设施 8 方向贴近点都做了「出现该设施提示 → 点「互动」/E → `mode='riding'` 且 `activeRide===该设施` → 再点下车回 `walk`」：

| 设施 | 改前 8 方向触发 | 改后 844×390 | 改后 667×375 | 改后 732×412 | 改后桌面 1440×900（E） |
|---|---|---|---|---|---|
| 摩天轮 ferris | **0/8** | 8/8 | 8/8 | 8/8 | 8/8 |
| 过山车 coaster | 5/8 | 8/8 | 8/8 | 8/8 | 8/8 |
| 跳楼机 drop | **0/8** | 8/8 | 8/8 | 8/8 | 8/8 |
| 大摆锤 pendulum | **0/8** | 8/8 | 8/8 | 8/8 | 8/8 |
| 旋转木马 carousel | **1/8** | 8/8 | 8/8 | 8/8 | 8/8 |
| 碰碰车 bumper | **0/8** | 8/8 | 8/8 | 8/8 | 8/8 |

- 合计 **6 设施 × 8 方向 × 4 视口 = 192/192**（改前同口径触屏 6/48）。
- 每视口每设施另验：**点提示条**上木马（`elementFromPoint` 命中 `#prompt`）+ **下车后 230 ms 内再点「互动」立刻重上**（旧 350 ms 冷却内）→ 6 × 4 视口全过；旋转木马专项（摇杆走近、东侧双指、提示条过期后点互动、连续上下车 5 轮）仍 `FAILS 0`。
- 回归：`bench16` 坐/起、气球小铺/海风小吃前角与前中、饮料站买咖啡/果汁（`drinksOnTable`）、南/北租车点开口侧 4 处车辆提示 + 互动上车、宠物犬兜底摸头、摆渡船上下、三艘摩托艇锚点、`fishing.spot()`、木马旁装饰长椅/垃圾桶处仍 carousel 优先 → 全通过，所有视口 `pageerror 0`。
- `npm run type-check` / `npm run test:run`（78 用例）/ `npm run check:games` / `npm run build` / `npm run test:e2e`（8 用例）全绿。
- 截图（`.agents/shots/`，旧图未删）：`carousel-touch-allrides-{ferris,coaster,drop,pendulum,carousel,bumper}-north-844x390.png`、`carousel-touch-desktop-1440x900-ferris-north.png`，及上一节列出的 AT 截图。
- 调试：`__park.interactables.find(i => i.id === 'ferris')` 等可看到 `ring` / `box` / `pri`。验证脚本（gitignored）：`.agents/tmp/scan.mjs`（全互动点 8 方向扫描）、`verify-all.mjs`（全设施 8 方向 + 回归）、`verify.mjs`（旋转木马专项）。

## 手机端导航条精简（2026-12）

**问题**：触屏 1× 的 `#nav-hud` 带完整设施名（最长如「海风之眼 · 摩天轮」），固定在 20`--s` 宽、51.7px（手机）/ 66.2px（平板）高，压在左上角视野里遮挡明显。

**做法**（只改 `body.touch`，桌面端样式/布局逐像素不变）：

- **不显示地名**：`body.touch #nav-name { position:absolute; width:0; height:0; overflow:hidden; opacity:0; visibility:hidden; pointer-events:none; }`（不用 `display:none`，名称节点仍留在渲染树里；JS 仍照常写入 `#nav-name`，结构/逻辑不变，侧栏 `#map-nav-name` 仍显示设施名）。触屏 `.nav-text` 改为单列居中 flex，只渲染 `#nav-dist`。
- **尺寸缩小**：`body.touch .mm-nav` 宽 10.2`--s`（手机 115.3px，平板 148.8px）、`min-height: 3.3--s`（手机 37.3px，平板 48.1px）、内边距 0.25`--s`/0.3`--s`/0.25`--s`/0.7`--s`；箭头 1.45`--s`（16.4px / 21.2px）；距离字号 1.45`--s`（16.4px / 21.2px，≥12px）；`#nav-cancel` 缩成 2.6`--s` 圆钮（29.4px / 37.9px）。触屏时**整条导航条可点取消**（`navHud.addEventListener('click', …)`，仅 `isTouch` 且 `.on` 时调 `cancelNav(true)`；点 `×` 时按钮监听先执行并清掉 `.on`，不会二次触发 toast）。≤560px 窄竖屏排到小地图下方时宽度同步用 10.2`--s`。
- **逻辑不变**：`updateNav()` / `refreshNavUi()` 照旧实时写箭头 `rotate()` 与距离数字；到达 `completeNav()` 自动结束；`×`、导航条点击、再点同一目的地、侧栏「结束导航」都能取消。放大态（`.minimap-wrap.zoomed`）的导航条同样只有箭头 + 距离，浮在大地图顶部居中、不压侧栏。

**实测**（Playwright headless Chrome，`hasTouch: true`，导航到 `ferris`「海风之眼 · 摩天轮」；脚本 `.agents/navstrip-probe.mjs`，截图 `.agents/shots/navstrip-{before,after}-*.png`）：

| 视口 | 改前 `#nav-hud` (l, t, w×h) | 改后 `#nav-hud` (l, t, w×h) | 高变化 |
|---|---|---|---|
| 844×390 触屏 | 190.8, 86.4, 226×51.7 | 190.8, 93.6, 115.3×37.3 | −28% |
| 667×375 触屏 | 190.8, 86.4, 226×51.7 | 190.8, 93.6, 115.3×37.3 | −28% |
| 732×412 触屏 | 190.8, 86.4, 226×51.7 | 190.8, 93.6, 115.3×37.3 | −28% |
| 1024×768 触屏 | 246.1, 111.6, 291.8×66.2 | 246.1, 120.6, 148.8×48.1 | −27% |
| 1440×900 桌面 | 40.2, 487.5, 297.7×48.4 | 40.2, 487.5, 297.7×48.4 | 不变 |

- 触屏可见文本：改前 `海 风 之 眼 · 摩 天 轮 121 m ×`，改后只剩 `121 m ×`（`#nav-name` `visibility:hidden`、0×0）；距离字号 16.4px（平板 21.2px），箭头 16.4px（平板 21.2px）。
- 触屏改后：导航条在视口内、无横向溢出（`scrollWidth === clientWidth`）；与 `.minimap-wrap` / `.map-zoom-ctl` / `.chiprow` / 右上每个按钮 / `#backlib` / `#joy` / `.touch-actions` 零重叠；移动后箭头从 `rotate(0deg)` → `rotate(155.1deg)`、距离 121 → 132 m 实时更新；点导航条（距离文字处）与点 `×` 都取消导航（toast「已取消前往…」）；传送到目的地后自动结束（toast「已到达…」）；放大态导航条 122.7×38.1（手机）/157.9×48.7（平板）在大地图顶部居中、不压侧栏。
- 桌面 1440×900：`body.touch` 不出现，导航条仍显示设施名，rect 与改前一致。
- `npm run check:games`、`npm run test:run`、`npm run build` 全绿；pageerror 0。

## 紧凑布局 + 单按钮切换（AP 组返工，2026-12）

> **注：本节的 2×4 网格、清屏按钮在网格内、导航条在小地图右侧三项，已被末尾「AP 组再返工（AP3）」取代**；单按钮缩放与清屏/显示同位置开关保留。

按用户反馈「结构更紧凑、地图加减改一个切换开关、清屏与显示同一位置」重做触屏/平板布局，并把清屏合并成开关（桌面端右上按钮组尺寸不变，仅缩放按钮合一）。

- **地图缩放单按钮**：`#map-zoom-in` / `#map-zoom-out` 合并成 `#map-zoom-toggle`（`.map-zoom-ctl` 内只剩一枚按钮；DOM 里是两枚静态字形 span `.mz-in` `+` / `.mz-out` `−`，按 `.minimap-wrap.zoomed` 切 `opacity/visibility`，翻译仍能读到两段文字）。1× 只显示 `+`、放大态只显示 `−`；点击 `setMapZoom(isMapZoomed() ? MAP_ZOOM_MIN : mapZoomMax())`，`applyMapZoom()` 同步 `aria-pressed`、`aria-label` / `title`（放大地图 ↔ 缩小地图）。桌面 1× 按钮栏里为 2.5`--s`（40px）、放大态在地图左下 2.1`--s`（33.6px）；触屏为圆形 `max(44px, 3.3--s)`（手机 44px、平板 48.1px，原两枚胶囊是 46.1×90.1 / 58.9×115.8），仍贴地图右缘 `left: calc(100% + 0.3--s)`、`top: 0.55--s`，放大态在地图左下。滚轮与双指捏合的两档切换代码未动（实测滚轮收起正常）。
- **清屏 = 同一位置的开关**：右上 `#btn-hide-hud` 不再是纯「清屏」，清屏后留在原位（`.topright` 第一行第 5 格 / 触屏网格第 2 行第 1 格）并显示成「显示界面」：按钮内放两段静态文字 `.hide-i[data-h="off"]`（`▣ 清屏`）/ `[data-h="on"]`（`显示界面`），`body.hud-hidden` 时 CSS 互换（JS 仍不改 textContent，只切 `body.hud-hidden`、`aria-pressed`、`aria-label`、`title`）。清屏态按钮 `opacity: 0.55`、mustard 字/边框（hover / active / focus-visible 时 1）；`#hud-restore` 与右下角恢复按钮、相关 CSS/JS 引用全部删除。CSS 隐藏从 `body.hud-hidden #hud, #hud *` 改为只隐藏 `#hud *` + 把按钮的祖先（`#hud > .topright`、其第一个 `.btns`）与按钮自身/`.hide-lbl` 用更高优先级重新显示，保证按钮不被祖先 `opacity:0` 分组透明吃掉；点画面仍不恢复，`U` 仍切换。按钮预留较宽文案宽度（桌面 `min-width: 8.5--s`、触屏 `5.1--s`），切换「清屏 / 显示界面」时矩形不变、位置不跳。
- **触屏紧凑布局**：`body.touch .topright` 从两行 flex（第一行 6 枚、第二行 2 枚，宽 329.7 / 422.6）改为 `display:grid; grid-template-columns: repeat(4, auto)`，`.btns { display: contents }` 让 8 枚按钮排成 2×4 网格（时段 / 巡航 / 声音 / 说明 · 清屏 / 全屏 / 灯光秀 / 巡游）；`body.touch #hud .btns button` 统一 `min-height: max(44px, 3.3--s)`（手机 44、平板 48.1，原 44.1 / 56.9）、padding `0.3--s 0.5--s`（≤1080px 横排 0.42`--s`）、字号 `1.0--s`、圆角 `--r-sm`、`justify-content:center`。`.minimap-wrap` 位置不变；缩放按钮和导航条左缘同步收紧（导航条 `left: calc(100% + max(44px, 3.3--s) + 1.45--s)`，实测手机 191.9 / 平板 238.8，与缩放按钮留 0.5`--s` 间隙）。桌面 1440×900 的右上按钮尺寸/位置不变（仅 `#btn-hide-hud` 预留宽度后行宽 +14px）。
- **实测**（Playwright headless Chrome，脚本 `.agents/ap2-probe.mjs`，`hasTouch: true`，截图 `.agents/shots/ap2-after-*.png` / `ap2-zoomed-*.png` / `ap2-cleared-*.png`；改前截图 `ap2-before-*.png`）：

| 视口 | 右上按钮块 改前 → 改后 (w×h @ l,t) | 缩放控件 改前 → 改后 (w×h @ l,t) | 导航条 (w×h @ l,t) |
|---|---|---|---|
| 844×390 触屏 | 329.7×93.8 @500.7,10.2 → 220.6×91.4 @609.9,10.2 | 46.1×90.1 @141.1,56.9 → 44×44 @141.1,56.9 | 115.3×37.3 @191.9,93.6 |
| 667×375 触屏 | 329.7×93.8 @323.7,10.2 → 220.6×91.4 @432.9,10.2 | 46.1×90.1 → 44×44 @141.1,56.9 | 115.3×37.3 @191.9,93.6 |
| 732×412 触屏 | 329.7×93.8 @388.7,10.2 → 220.6×91.4 @497.9,10.2 | 46.1×90.1 → 44×44 @141.1,56.9 | 115.3×37.3 @191.9,93.6 |
| 1024×768 触屏 | 422.6×121.1 @583.9,13.1 → 283.2×100.7 @723.3,13.1 | 58.9×115.8 @181.9,73.2 → 48.1×48.1 @181.9,73.2 | 148.8×48.1 @238.8,120.6 |
| 1440×900 桌面 | 806.5×102.2（高/位置不变，行宽 +14.4） | 两枚 40×40 → 一枚 40×40 @282.1,763 | 297.7×48.4 @40.2,487.5 |

  - 缩放切换：1× 只显示 `+`（`mz-out` `visibility:hidden`）、label 放大地图 / `aria-pressed=false`；点按钮 → 放大（zoom ×2.89–4.68），只显示 `−`（`mz-in` hidden）、label 缩小地图 / `aria-pressed=true`，按钮在地图内左下、在视口内且不压侧栏、触屏 44×44（平板 48.1）；再点回 1×；小地图滚轮向下回 1×；旧 `#map-zoom-in/out` 已不在 DOM。
  - 清屏开关：点「▣ 清屏」→ `body.hud-hidden`，`#hud-restore` 不存在，按钮仍可见（清屏态 `opacity 0.55`，触摸/点击后 hover 态 1）且矩形与改前完全一致（844×390：48.8×44 @432.9,57.5；1024×768：62.4×48.1 @723.3,65.6；1440×900：136×46.3 @1107,30.4），文案换成「显示界面」、`aria-label="显示界面"`，其它右上按钮 / 小地图 / chips 全部隐藏；点画面不恢复；点同一按钮恢复且文案回「清屏」；`U` 键两次切换正常。
  - 零重叠 / 无横溢：导航激活（ferris）下 `.topright`、每枚按钮、`.chiprow`、`.minimap-wrap`、`#map-zoom-toggle`、`#nav-hud`、`#backlib`、`#joy`、`.touch-actions` 两两零重叠，`scrollWidth === clientWidth`；触屏 8 枚右上按钮均 ≥44×44（phone 44 高、tablet 48.1 高）。
  - `npm run check:games`、`npm run test:run`、`npm run build` 全绿；pageerror 0。

## AP 组再返工（AP3：清屏角落按钮 / 同尺寸动作键 / 非网格右上按钮 / 底部居中导航条，2026-12）

> **注：其中「缩放按钮放大后在地图左下」「跑/跳/互动排成一条直线」「右上 5+2 两行 flex」「桌面 fps」已被末尾「AP 组再返工 AP4」更新**（清屏角落按钮、底部居中导航条、单按钮切换保留）。

用户反馈：单按钮切换保留；清屏按钮放到屏幕右上角；跑/跳/互动三键统一大小；2×4 网格不好；标签导航条挡视线换位置。

- **清屏 / 显示界面开关独立到屏幕最右上角**：`#btn-hide-hud` 从 `.topright .btns` 移出，放进新的独立 `<div class="btns corner-btns">`（位于 `#hud` 内、`.topright` 之后）：`.corner-btns { position:absolute; top: var(--s5); right: var(--s5); z-index:6 }`；触屏 `top: safe+0.9--s; right: safe+1.2--s`。`.topright` 右缘让出 `--hide-w`（桌面 8.5`--s` = 136px；触屏 5.1`--s` = 57.6 / 74.4px）+ 一档间距：桌面 `right: calc(var(--s5) + var(--hide-w) + var(--s2))`、触屏 `right: safe + 1.2--s + var(--hide-w) + 0.3--s`。清屏隐藏规则仍是 `body.hud-hidden #hud *` + 只把 `#hud > .corner-btns` 这个祖先重新显示（不再需要 `.topright` 例外），清屏态按钮原位显示「显示界面」、`opacity 0.55`（hover/active/focus 1）；`U` 仍切换；点画面不恢复。
- **跑 / 跳 / 互动统一尺寸**：`.tbtn-run, .tbtn-jump, .tbtn-interact { width/height: max(56px, 4.8--s); font-size: 1.5--s; flex:none }` → 手机 56×56（三枚一致，原 4.2/4.8/5.8--s = 47.5/54.2/65.5 且「跑」有 1.3--s 上移）、平板 70×70（原 61.3/70/84.6）；去掉 `跑` 的 `margin-bottom`，三键同一行底对齐、间距 0.9--s 不变；互动键仍保留珊瑚底与 ready 金色脉冲。
- **不再用 2×4 网格**：触屏 `.topright` 回到两行 flex（`align-items:flex-end`，gap 0.3`--s`）：第一行 = 时段 / 巡航 / 声音 / 说明 / 全屏（5 枚），第二行 = 灯光秀 / 巡游（2 枚，右对齐）；所有触屏 `.btns button` `min-width:44px; min-height: max(44px, 3.3--s); padding 0.3/0.5--s（≤1080 横排 0.42）; font-size 1.0--s`，清屏按钮 `min-width: var(--hide-w)`（清屏/显示切换不跳宽）。实测手机整块 247.7×91.4（2×4 时 220.6×91.4，但更规整、清屏独立）、平板 315.6×100.7；667×375 下按钮组左缘 344.7 > chips 右缘 305.3。
- **标签导航条移到屏幕底部正中（触屏 1×）**：`body.touch .mm-nav { position: fixed; left: 50%; top: auto; bottom: calc(safe + 1.6--s); transform: translateX(-50%) }`，位于左下摇杆与右下动作键之间、与动作键底边对齐，不再贴在小地图右侧挡视野；`body.touch.info-open #nav-hud` 与 `mm-list-open` 时隐藏；放大态 `.minimap-wrap.zoomed .mm-nav`（更高优先级）仍在大地图顶部居中。桌面端不变（1× 悬停在小地图上方、放大态地图顶部居中）。箭头 / 距离实时更新、整条点击取消、× 取消、到达自动结束都照旧。≤560px 窄竖屏的旧「排到小地图下方」规则删除。
- **实测**（Playwright headless Chrome，脚本 `.agents/ap3-probe.mjs`，截图 `.agents/shots/ap3-after-*.png` / `ap3-zoomed-*.png` / `ap3-cleared-*.png` / `ap3-navigating-zoomed-*.png`）：

| 视口 | 右上按钮组 (l,t → w×h) | 清屏角落按钮 (l,t w×h) | 跑/跳/互动 (各) | 1× 导航条 (l,t w×h) |
|---|---|---|---|---|
| 844×390 触屏 | 521.7,10.2 → 247.7×91.4 | 772.8,10.2 57.6×44 | 56×56 | 364.4,334.6 115.3×37.3 |
| 667×375 触屏 | 344.7,10.2 → 247.7×91.4 | 595.8,10.2 57.6×44 | 56×56 | 275.9,319.6 115.3×37.3 |
| 732×412 触屏 | 409.7,10.2 → 247.7×91.4 | 660.8,10.2 57.6×44 | 56×56 | 308.4,356.6 115.3×37.3 |
| 1024×768 触屏 | 612.1,13.1 → 315.6×100.7 | 932.1,13.1 74.4×48.1 | 70×70 | 437.6,696.5 148.8×48.1 |
| 1440×900 桌面 | 588.7,30.4 → 675.3×102.2 | 1273.6,30.4 136×46.3 | — | 40.2,487.5 297.7×48.4（不变） |

  - 缩放单按钮：1× 只显示 `+`、label 放大地图；点开大地图只显示 `−`、label 缩小地图，按钮在大地图内左下（触屏 44×44 / 48.1×48.1、桌面 33.6×33.6），不压侧栏；再点回 1×。
  - 清屏开关：点右上角「▣ 清屏」→ `body.hud-hidden`，同一角落位置按钮保持可见（`opacity 0.55`，高亮 1）、文案变「显示界面」、`aria-label` 同步；所有其它 HUD（其它右上按钮 / chips / 小地图 / 摇杆 / 动作键 / 导航条）隐藏；点画面不恢复；再点同一开关恢复「清屏」；无 `#hud-restore`。
  - 重叠/溢出：导航激活下 nav × joy / acts / mini / zoom / chips / top / corner 全部零重叠，按钮之间及与 chips 零重叠；`scrollWidth === clientWidth`；触屏 8 枚右上按钮（含角落清屏）均 ≥44×44；跑/跳/互动三枚同尺寸同行对齐；底部导航条中心 = 视口中心（±0.1px）且底边与动作键底边对齐；点导航条 / × 取消、箭头与距离移动后实时更新（`rotate(0deg)`→`rotate(155.1deg)`，121→132 m）、到达 toast「已到达…」；放大态导航条仍在大地图顶部居中、不压侧栏。
  - 桌面 1440×900：右上组 5+2 行、清屏独立角落，导航条位置/尺寸不变；pageerror 0。
  - `npm run check:games`、`npm run test:run`（78）、`npm run build` 全绿；帮助 / README / README.en / 本文件已同步。

## AP 组再返工 AP4（缩放按钮固定原锚点 / 弧形动作键 / 去 fps / 右上 5 列网格，2026-12）

> **注：其中「右上 5 列网格（第二行对齐第 4/5 列）」已被末尾「AP5」改为 6 列网格（上 6 下 2 靠右对齐），并删除大地图 `#map-close` 按钮。**

用户反馈：大地图后 `−` 跑到左下太远，要在 1× `+` 附近；导航条位置很好不动；跑/跳/互动恢复原来的弧度；桌面右上帧率显示删掉；右上 8 个按钮排列不整齐。

- **缩放切换按钮两态同一屏幕位置**：`.minimap-wrap.zoomed` 的居中从 `left/top:50% + transform: translate(-50%,-50%)` 改为不产生 transform 的 `left/right/top/bottom:0; margin:auto; width/height:max-content; transform:none`（触屏 rule 同步清掉 top/left/transform；否则 `position:fixed` 会被 transform 祖先当成 relative 容器）。`applyMapZoom()` 进入放大态时调 `pinZoomToggleAnchor()`：临时去掉 `.zoomed` / body 类量出按钮 1× 的 `getBoundingClientRect()` 写入 `.minimap-wrap` 的 `--zx/--zy`，放大态 `.minimap-wrap.zoomed .map-zoom-ctl { position:fixed; left:var(--zx); top:var(--zy); z-index:9 }` 把 `−` 钉在原来的 `+` 位置；`resize` / 全屏（`syncViewportSize → applyMapZoom`）会重新量锚点；退出放大态移除变量。触屏 `max(44px,3.3--s)`（44 / 48.1），桌面按钮基础尺寸统一为 2.5`--s`（40×40，放大态不再缩成 33.6）。实测 1× 与放大态 rect **完全一致**：844 `141.1,56.9 44×44`；1024 `181.9,73.2 48.1×48.1`；1440 `282.1,763 40×40`。放大态大面板仍居中（844：146.4,19.4 551.1×351.1，四边留白 146.4/146.5、19.4/19.5）。
- **放大态导航条（触屏）与 1× 同一位置**：`body.touch .minimap-wrap.zoomed .mm-nav { position:fixed; left:50%; top:auto; bottom: safe+1.6--s; transform:translateX(-50%); width:10.2--s; ... }` —— 仍在屏幕底部正中（不会与左上钉住的 − 按钮 / 右侧侧栏 / 右上清屏重叠；667×375 放大态原来居中顶部的导航条会压到 − 按钮，已修）。桌面端放大态导航条仍在大地图顶部居中。1× 底部居中导航条本身不变。
- **跑 / 跳 / 互动恢复弧形**：尺寸仍统一 `max(56px, 4.8--s)`（手机 56×56、平板 70×70），`.tbtn-run { margin-bottom: calc(var(--s) * 1.3) }` 恢复原弧形错落（`跑` 比 `跳` / `互动` 高 14.7px 手机 / 19.0px 平板，`跳` / `互动` 底对齐）；`align-items:flex-end` 与 0.9`--s` 间距不变。
- **去掉 fps 显示**：`.fps { display: none; }`（桌面与触屏都隐藏；`#fps` / `#fps-num` 元素保留，JS 仍写 `stats.fps`，`window.__park.stats.fps` 调试可读，实测为 number）。
- **右上按钮工整化（5 列网格）**：`.topright` 改 `display:grid; grid-template-columns: repeat(5, auto); align-items:stretch; gap: var(--s2)`（触屏 gap 0.3`--s`），`.topright .btns { display: contents }`；第一行 5 枚（时段 / 巡航 / 声音 / 说明 / 全屏），第二行 `#btn-show { grid-column: 4 }`、`#btn-parade { grid-column: 5 }` 对齐在第一行最后两列下方并随列等宽（说明 ↔ 灯光秀同宽、全屏 ↔ 巡游同宽），按钮 `justify-content:center`、同高（桌面 46.3px，触屏 44 / 48.1px）。清屏角落按钮 `.corner-btns` 仍在最右上角独立、`--hide-w` 让位不变。实测列宽：844 `47 / 44.2 / 53 / 58 / 48.8`（第二行 `58 / 48.8` 与第 4/5 列同宽同右缘），组 rect 264.4×91.4 @505.1,10.2；667 组 264.4×91.4 @328.1,10.2；1024 `60.1 / 56.5 / 67.8 / 74.3 / 62.4`（第二行 `74.3 / 62.4`），组 338.6×100.7 @589.1,13.1；1440 `120.2 / 113.9 / 132.3 / 134.3 / 120.6`（第二行 `134.3 / 120.6`），组 659.5×102.2 @604.5,30.4。
- **实测**（Playwright headless Chrome，脚本 `.agents/ap4-probe.mjs`，截图 `.agents/shots/ap4-after-*.png` / `ap4-zoomed-*.png` / `ap4-cleared-*.png` / `ap4-navigating-zoomed-*.png`）：

| 视口 | 1× 缩放按钮 (l,t w×h) | 放大态 − 按钮 (l,t w×h) | 跑/跳/互动 | 右上组 (l,t w×h) | 清屏角落 (l,t w×h) |
|---|---|---|---|---|---|
| 844×390 触屏 | 141.1,56.9 44×44 | 141.1,56.9 44×44 | 各 56×56，跑高 14.7 | 505.1,10.2 264.4×91.4 | 772.8,10.2 57.6×44 |
| 667×375 触屏 | 141.1,56.9 44×44 | 141.1,56.9 44×44 | 各 56×56，跑高 14.7 | 328.1,10.2 264.4×91.4 | 595.8,10.2 57.6×44 |
| 732×412 触屏 | 141.1,56.9 44×44 | 141.1,56.9 44×44 | 各 56×56，跑高 14.7 | 393.1,10.2 264.4×91.4 | 660.8,10.2 57.6×44 |
| 1024×768 触屏 | 181.9,73.2 48.1×48.1 | 181.9,73.2 48.1×48.1 | 各 70×70，跑高 19.0 | 589.1,13.1 338.6×100.7 | 932.1,13.1 74.4×48.1 |
| 1440×900 桌面 | 282.1,763 40×40 | 282.1,763 40×40 | — | 604.5,30.4 659.5×102.2 | 1273.6,30.4 136×46.3 |

  - 1× 与放大态缩放按钮 rect 逐项相等（差 ≤0.6px）；放大态大面板居中且在视口内；− 按钮不与侧栏 / 导航条 / 关闭键 / 清屏 / chips 重叠；导航条 1× 与放大态（触屏）都在底部正中（844 `364.4,334.6 115.3×37.3`），桌面放大态仍在大地图顶部居中（428.3,100.1 300.1×48.4）。
  - 跑/跳/互动同尺寸且弧形（`跑` 上移、`跳`/`互动` 底对齐）；清屏角落开关同位置同尺寸、清屏态变「显示界面」、其它 HUD 全隐藏、点画面不恢复、点它恢复；fps `display:none` 且 `__park.stats.fps` 为数字。
  - 右上 7 枚（不含清屏角落）5 列网格：第一行 5 枚同顶同高、第二行 2 枚与第 4/5 列同宽同右缘；触屏 8 枚按钮均 ≥44×44；与 chips / 小地图 / 导航条 / 动作键 / 摇杆 / 清屏角落零重叠；`scrollWidth === clientWidth`；pageerror 0。
  - `npm run check:games` / `npm run test:run`（78） / `npm run build` 全绿。

## AP 组再改 AP5（右上 6+2 靠右对齐 / 删除大地图 × 关闭按钮，2026-12）

> **注：AP4/AP5 里「跑 / 跳 / 互动」三键与 AP 早期文档里的「跑」常跑开关，已被末尾「AP6」删除跑按钮（只剩 跳 / 互动 两枚同尺寸弧形排布）。**

用户反馈：上面 6 个、下面 2 个，下面两个应该靠最右，不能中间空一个按钮位；大地图右上角 ×（Esc）关闭按钮多余删掉。

- **右上按钮改 6 列网格「上 6 下 2、靠右对齐」**：把 `<div class="btns corner-btns">`（含 `#btn-hide-hud`）移回 `.topright` 内（`.topright .btns { display: contents }`，所以清屏按钮是网格第 1 行第 6 格，仍在屏幕最右上角）。`.topright { display:grid; grid-template-columns: repeat(6, auto); align-items:stretch; gap: var(--s2) }`（触屏 gap 0.3`--s`、`right: safe-right + 1.2--s`），显式定位 `#btn-hide-hud { grid-column:6; grid-row:1 }`、`#btn-show { grid-column:5; grid-row:2 }`、`#btn-parade { grid-column:6; grid-row:2 }` → 第二行「灯光秀 / 巡游」正好在第 5/6 列（「全屏 / 清屏」）下方，与上方等宽、右缘与清屏按钮齐平，不再空一格。清屏隐藏规则把例外祖先改为 `body.hud-hidden #hud > .topright { opacity:1!important; visibility:visible!important }`（其余按钮仍被 `#hud *` 隐藏），清屏态开关原位可见、文案「显示界面」不变。删掉旧的 `.corner-btns` 绝对定位与 `.topright` 右移 `--hide-w` 的规则（`--hide-w` 只留给清屏按钮 `min-width`）。
  - 实测列（含第 6 格清屏）：844 `509.8 / 560.2 / 607.8 / 664.1 / 711.5 / 772.8`，宽 `47 / 44.2 / 53 / 44 / 58 / 57.6`，组 320.6×91.4 @509.8,10.2；第二行 show `711.5 58×44`（= 全屏）、parade `772.8 57.6×44`（= 清屏），右缘 830.5 = 830.5。
  - 667：组 320.6×91.4 @332.8,10.2（列 `332.8/383.2/430.8/487.1/534.5/595.8`），第二行 `534.5`、`595.8`，右缘 653.5；与 chips 右缘 305.3 留 27.5px。
  - 732：组 @397.8,10.2（列 `397.8/448.2/495.8/552.1/599.5/660.8`），第二行 `599.5`、`660.8`，右缘 718.5。
  - 1024：组 409.7×100.7 @596.8,13.1（列 `596.8/661.3/722.2/794.4/853.4/932.1`，宽 `60.1/56.5/67.8/54.7/74.3/74.4`），第二行 `853.4 74.3`、`932.1 74.4`，右缘 1006.5；chips 右缘 552 → 留 44.8px。
  - 1440 桌面：组 798.1×102.2 @611.5,30.4（列 `611.5/741.3/864.7/1006.6/1129.8/1273.6`，宽 `120.2/113.9/132.3/113.5/134.3/136`，高 46.3），第二行 show `1129.8 134.3`、parade `1273.6 136`，右缘 1409.6 = 清屏右缘。
  - 8 枚按钮全部同高（触屏 44 / 48.1，桌面 46.3）；第一行 6 枚同顶、第二行 2 枚同顶且在第一行下方一档 gap；`justify-content:center`。
- **删除大地图 ×（Esc）关闭按钮**：`index.html` 删 `#map-close`（`.map-side-title` 只留 `<h3>园区导览</h3>`）；`main.js` 删 `mapCloseBtn` 常量与 click 监听（无其它引用）；`style.css` 删 `.map-close` 三条规则与 focus-visible 选择器。其它关闭方式保留：Esc 经 `handleMapEsc()` 先退出侧栏列表焦点、再收起大地图；`F` / `L` / 缩放切换按钮（`#map-zoom-toggle`，放大态为 −）/ 滚轮向下 / 双指捏合回 1× 都照旧；触屏与桌面都删。
- **验证**（Playwright headless Chrome，脚本 `.agents/ap5-probe.mjs`，截图 `.agents/shots/ap5-after-*.png` / `ap5-zoomed-*.png` / `ap5-cleared-*.png` / `ap5-navigating-zoomed-*.png`）：
  - 6 个视口（844×390 / 667×375 / 732×412 / 1024×768 触屏 + 1440×900 桌面）全部 PASS：第一行 6 枚（5 主按钮 + 清屏）同顶同高、第二行 2 枚与第 5/6 列同宽同左缘、右缘与清屏右缘差 ≤0.2px；清屏是最右上角格；触屏 8 枚按钮 ≥44×44；无 `#map-close` 元素，放大态 Esc 仍能收起大地图，再点缩放切换可开关两档；清屏态按钮原位可见（opacity 0.55、文案「显示界面」）、其它 HUD 全隐藏、点画面不恢复、点它恢复；1×/放大态缩放按钮 rect 相同（844 `141.1,56.9 44×44`；1024 `181.9,73.2 48.1×48.1`；1440 `282.1,763 40×40`）；导航条底部居中不变、放大态不压侧栏/缩放键/清屏；跑/跳/互动 56/70 弧形；fps 隐藏；`scrollWidth === clientWidth`、pageerror 0。
  - `npm run check:games` / `npm run test:run`（78） / `npm run build` 全绿；帮助 / README / README.en / 本文件已同步。

## AP 组小改 AP6（删除触屏「跑」按钮，2026-12）

> **注：其中「跳比互动高」已被末尾「AP7」对调为「互动（右）比跳（左）高」。**

用户：没什么大问题了，跑按钮可以删了，没啥用。

- **删除 `#btn-run` / `.tbtn-run`**：`index.html` 删按钮；`style.css` 删除 `.tbtn-run` 规约，动作键共享尺寸选择器改为 `.tbtn-jump, .tbtn-interact { width/height: max(56px, 4.8--s); font-size: 1.5--s; flex:none }`（手机 56×56、平板 70×70），`.tbtn-jump { margin-bottom: 1.3--s }` 让「跳」（左）略高于「互动」（右，底对齐），保持两枚同尺寸的弧形排布；`.tbtn-run.on` 一并删除。
- **删除 `sprintToggle` 逻辑**：`main.js` 删 `sprintToggle` 变量、`btnRun` 指针监听（`.on` / `aria-pressed` / `sprint-on|off` toast）、`readInput()` 里 `(sprintToggle && isTouch)` 支路；`inp.run = keys.has('ShiftLeft') || keys.has('ShiftRight')`，触屏仍由 `joy.mag > 0.97` 置 `inp.run = true`（推到底自动奔跑 / 游泳快游 / 自行车站起蹬 / 摩托艇加速全照旧）。`__park.touch` 调试对象去掉 `sprint` 字段。
- **静态文案池 / 帮助 / README 同步**：删 `sprint-on` / `sprint-off` 两个 toast 模板；触屏提示 `bike-touch` / `bike-start-touch` 改成「推到底站起加速」；触屏帮助删掉「跑」条目，横屏提示改「右下按钮跳跃、互动」，自行车 / 游泳说明去掉「点跑键」，摇杆说明保留「推到边缘自动奔跑」；README / README.en / 帮助同步（英文顺带修正 Show UI 位置为右上角）。
- **实测**（Playwright headless Chrome，脚本 `.agents/ap6-probe.mjs`，截图 `.agents/shots/ap6-after-*.png`）：844×390 / 667×375 / 732×412 / 1024×768 触屏：DOM 无 `#btn-run`、`.touch-actions` 只剩 `#btn-jump` + `#btn-interact` 两枚且同尺寸（56 / 70）、跳在左互动在右且跳比互动高 14.7px（手机）/ 19.0px（平板）、底边/右缘在视口内；推摇杆 `mag 0.5` → 3.0 m/s、推到底 `mag 1.0` → 6.6 m/s（`inp.run` 生效）；点「跳」角色离地、点「互动」在设施旁上下车正常；清屏时两键随 `#hud *` 隐藏；AP5 断言（右上 6+2 靠右、清屏角钮、缩放单钮 1×/放大态同位、导航条底部居中、桌面 fps 隐藏、无 `#map-close`、Esc 收起大地图）继续 PASS；无横溢、零重叠、pageerror 0。`check:games` / `test:run`（78） / `build` 全绿。

## AP 组小改 AP7（右下弧形对调：互动在右且高于跳，2026-12）

用户：互动按钮比跳按钮要高，位置适合玩家点击。

- **CSS**：`.tbtn-jump { margin-bottom: 1.3--s }` 改为 `.tbtn-interact { margin-bottom: calc(var(--s) * 1.3) }`。`.touch-actions` 仍是 `align-items:flex-end` 的右下锚定 flex 行：跳在左、底对齐，互动在右、比跳高 1.3`--s`（手机 14.7px、平板 19.0px），两枚仍同尺寸 `max(56px, 4.8--s)`（56×56 / 70×70）、≥44px；导航条底部居中、清屏隐藏、点击监听均不变。
- **实测**（Playwright，`.agents/ap7-probe.mjs`，截图 `.agents/shots/ap7-*.png`）：844 跳 `703.8,315.9 56×56` / 互动 `769.9,301.2 56×56`（互动高 14.7px）；667 跳 `526.8,300.9` / 互动 `592.9,286.2`（高 14.7）；732 跳 `591.8,337.9` / 互动 `657.9,323.2`（高 14.7）；1024 跳 `847.5,674.6 70×70` / 互动 `930.6,655.7 70×70`（高 19.0）。互动 top < 跳 top、互动在右、两枚同尺寸且在视口内、不压导航条/摇杆；点跳离地、点互动上/下摩天轮正常；AP5/AP6 其它断言继续 PASS。`check:games` / `test:run`（78） / `build` 全绿。帮助 / README / README.en 已同步。

## 摆渡船航线重规划 + 码头核查（2026-12）

**需求**：水域面积已扩到原来的约 3 倍（ARENA `x −150..226 × z −200..204`、四座小岛放大），旧摆渡船航线还是小水域时规划的，要重新规划码头与航线。

### 1. 现状问题（旧航线 `rides.js` 10 个控制点）

- 旧曲线长 **275 m**、航速 6.2 m/s，全程约 1 分钟；活动范围只有栈桥东侧 `x 122..185 / z −76..31` 一小圈，ARENA 边界富余 41 m、距四座岛最近 13.9 m（海鸥岛）／其余三岛 42–174 m → 新海域基本没用上。
- **穿过巡航快艇的椭圆航迹**：`motor@(186,−22) rx16 rz30` 的椭圆正好横在旧回程段上，实测最小间隙 **−3.4 m**（摆渡船中心线在快艇航迹圈内），会与巡航快艇擦碰穿模。
- 栈桥/浮桥一带的起步与收尾段紧贴栈桥东端（`box` 中心线距栈桥 0 m）与泊位旁帆船，回程段 `(122,−38)` 还贴着航标浮标 `(128,−57)`。
- 旧结束逻辑按固定 `u > 0.94 → −0.95 m/s²` 刹车，在 275 m 的短线上勉强能停到泊位；拉到 1.2 km 时会在离码头约 50 m 处就停死触发 `done`（所以一起改成按剩余距离刹车的速度曲线）。

### 2. 码头：位置保持不动（`(144, 25.6)` 浮桥 + 栈桥南侧）

- 栈桥 `x 102..160.5 / z 17..23`、桥头凉亭 `(158,20)`、浮桥 `(144,25.6)`（9×2 m）、跳板 `(144,24.0)`、系缆柱、救生圈/护舷、栈桥售票亭 `(110.2,18.4)`、码头 NPC 候船点 `(142..144.6, 21.3)`（BG 组后来挪到西半侧 `(139.6..142.1, 21.3)`，给跳板口让路，见「摆渡船跳板：白杆 + 跳板/浮桥可行走」节）、互动锚点 `(144,20) r3.4 y1.2`（`nearest='ferry'`、提示「登上「海风号」出海」）、`exit()` 落点 `(144,20)`、`walkH` 栈桥段、`isOnPier`、`mapnav` 的 `pier_*` 节点与 `NAV_OVERRIDES.pier (130,20)`、`pier`/`ferry` 设施坐标 `(130,20)`/`(144,20)`、导览图/小地图上的栈桥与点位 —— **全部保持原样**，理由：栈桥尽头本来就是离四座小岛与外海最近的深水泊位（出港即深水、不挡沙滩/摩托艇泊位与栈桥通行），换位置要连带改碰撞/行走面/NPC/导航，收益为负。
- 唯一改动：泊位本身（船体静止位）从 `(144, 27.5)` 挪到 **`(144, 29.0)`**，船头改为朝西（贴着浮桥南侧并排停靠，船体左舷离浮桥南沿 26.6 约 0.1–0.4 m，不再和浮桥穿插）；`hitBox(139.5..148.5, 24.4..26.9,'dock')`、`inter` 与 `exit()` 均不变。

### 3. 新航线「环岛观光线」（`rides.js` `ROUTE`，75 个控制点、centripetal Catmull-Rom 闭合曲线）

走向：**码头（朝西）→ 沿栈桥南侧向西南 → 绕金湾沙滩南侧 → 椰风岛南 → 椰风岛东 → 沿外东海（岛缘与 ARENA 浮筒栏之间）北上 → 海鸥岛东 → 绕过东北岬/灯塔外海 → 北海：避开灯塔帆船与巡航快艇椭圆后进北航道（北岸与听潮岛之间）→ 绕听潮岛一整圈（西→北→东）→ 在快艇椭圆与 ARENA 之间向东返程 → 绕东北岬南侧 → 内东海（西边是沙滩/海滨舞台，东边是海鸥岛）南下 → 绕过栈桥桥头（浮标与帆船之间）→ 从东侧回到码头**。

- **长度 1208 m**（旧 275 m）；巡航 **7.8 m/s**（旧 6.2），按距离的速度曲线：起步/入港按 `√(2a·s)` 缓加缓减（`ACC 1.2 / DEC 0.95 m/s²`，加速/刹车各约 6 s），全程实测 **169.9 s ≈ 2 分 50 秒**（`stat`/信息卡写「约 2 分 50 秒」）；到达泊位后 `done` → `main.js` 自动 `exitRide()` 回到栈桥 `(144,20)`，船回泊位；航行中随时按 `E` / 触屏「互动」可提前下船，同样落回 `(144,20)`，船 `snapHome()` 归位（旧代码中途下船后船留在海上，下次登船才瞬移）。
- **最小间隙**（沿弧长 1200 点采样实际曲线，`.agents/ferry/geo.mjs` + `verify.mjs`）：距陆地（真实岸线，非 `coastI` 近似）**12.0 m**（金湾沙滩南侧 `(118.6,46.4)`，水深 ≈1.0 m）；距岛缘（沙穹椭圆）**9.8 m**（听潮岛南航道 `(−43.6,−139.4)`）；距 ARENA 边界 **8.5 m**（椰风岛东 `(217.5,81.8)`）；距所有静态/移动障碍（浮标 r0.85、帆船摆动包络 r2.4+椭圆 2.4×2.0、小渔船 r1.7、三艘巡航快艇椭圆 r2.0）**4.8 m**（`(169.9,4.4)` 处快艇 `motor@(186,−22)` 椭圆）；距摩托艇泊位 8.1 m；距栈桥/浮桥：泊位区外最小 15.9 m；最小转弯半径 **5.8 m**（在码头原地调头处，低速），其余弯最小 8.3 m。全程 `coastI < 0`（海上）、不进岛、不穿栈桥/缆绳。
- **相机**（沿用随船跟随：船后 15 m、左偏 3 m、高 6.4 m，看向船前 8 m；拖动环视逻辑不变）：全程 1200 点采样，相机离陆地 ≥12 m、离岛缘 ≥8 m、高度恒 6.4 m；接近栈桥桥头时离凉亭屋檐 ≥4.3 m、离栈灯 ≥4.9 m、过浮桥上方高度 6.4 m（浮桥顶 0.64 m）。
- **文字同步**：码头两块招牌 / 船体背面招牌的副标题 `FERRY · 环灯塔航线` → `FERRY · 环岛观光线`；`index.html` toast「海风号启航 · 环岛观光线」；`pier` 设施描述与 `ferry` 设施描述改为新航线 + 时长；`README.md` / `README.en.md` 第 35 行同步。
- **同乘 NPC（BA 组 `riders.js`）**：`ferry` 的 5 个座位锚点（长椅 3 + 船头站立 2）都挂在 `boat` 组上，随新航线/新泊位一起走（合并 main 3330c67 时保留 `riderMounts: ferryMounts` 与 `get excite()`）；实测沿新航线 11 个采样点 `__park.rideNpcs.byRide.ferry = { total: 5, visible: 5 }`，乘客世界坐标随船位移（跨度 x −60..218）且座位局部坐标恒定（最大漂移 0.015 m），不落水不漂移；玩家上船后仍可见 5 人。
- **调试字段**：`__park.rides.ferry.route = { points, home, closed, length: 1208, vmax: 7.8, duration: 170 }`；`progress()` → `{ riding, done, u, dist, length, speed, x, z, heading }`；`debugSet(u)`（仅测试用，跳到曲线归一化位置）；原有 `stat / boatPos / board / canExit / exit` 不变。

### 4. 验收（Playwright headless Chrome 1440×900 + 844×390 触屏；脚本 `.agents/ferry/verify.mjs`，**全部通过、pageerror / console error 0**）

- 现场曲线（`debugSet(i/1200)` 取样）长度 1208.0（= route.length），最小间隙：陆地 12.0 / 岛缘 9.8 / ARENA 8.5 / 障碍 4.8 m / 最小转弯半径 5.8 m；泊位区外离栈桥、浮桥 ≥15.9 m。
- 栈桥 `(144,20)`：`nearest='ferry'`、提示「登上「海风号」出海」、`pos.y=1.33`；`E` 登船 → `mode='riding' / activeRide='ferry'`、toast「海风号启航 · 环岛观光线」；触屏点「互动」同样上船。
- 完整跑一圈（用真实 `update(1/60)` 快进，与主循环同一代码路径）：**169.92 s**、最高速 7.80 m/s、结束时 `done=true`、船回到 `(144,29)`，下一帧自动下船 → `mode='walk'`、落点 `(144,1.33,20)`、`onGround=true`、`nearest='ferry'`；中途（u≈0.53，听潮岛南航道 `(−9.1,−139.5)`）按 `E` → 直接回 `(144,20)`，船归位 `(144,29)`。
- 相机 11 个节点：离陆地 14–109 m、离岛缘 10.7–70 m、高度恒 6.4 m（详见上）；乘坐中提示条为「乘坐中 · 「海风号 · 摆渡船」 · 下车 · 拖动鼠标环视」，小地图箭头角度有效。
- 回归：`signAudit` 无溢出（含 2 块码头招牌 + 船体招牌新文案，共 5 条含 ferry 的牌面）；`facilities 38 / interactables 103`、导览图与 `mapnav` 坐标未变；`check:games`（29 文件 / 30 段）、`build`、`test:run`（78 passed）、`test:e2e`（8 passed）全绿；桌面 `drawCalls 209 / staticTris 340,348`，触屏 844×390 无横向溢出。
- 截图（`.agents/shots/`，保留；副本在仓库根 `.agents/shots/`）：`ferry-01-dock-board-desktop.png`（码头登船）、`ferry-01-dock-desktop.png`、`ferry-02-beach-south-desktop.png`、`ferry-03-coconut-south-desktop.png`、`ferry-04-coconut-east-desktop.png`、`ferry-05-gull-east-desktop.png`、`ferry-06-lighthouse-cape-desktop.png`、`ferry-07-north-channel-desktop.png`、`ferry-08-tide-north-desktop.png`、`ferry-09-north-return-desktop.png`、`ferry-10-stage-sea-desktop.png`、`ferry-11-pier-head-desktop.png`，触屏 `ferry-touch-{coconut-south,tide-north,stage-sea}-844x390.png`。

## 设施同乘 NPC：玩家乘坐时不再「一个人玩」（`js/riders.js`，2026-12）

**症状**（用户）：乘坐跳楼机 / 过山车时只有玩家一个人，看着空荡；要求排查其它可乘设施有无同类现象并一并修复。

**排查清单（改前：玩家上座后，玩家所在载具 / 同场可见的其它乘员数）**：

| 设施 | 改前其它乘员 | 结论 |
|---|---|---|
| 跳楼机 `drop`（8 座环形车厢） | 0（7 个空座） | 空荡 → 补 7 个 NPC |
| 过山车 `coaster`（3 节 × 4 座 = 12 座） | 0（3 节车厢全空） | 空荡 → 补 8 个 NPC（车 0 后排 2 + 车 1 四座 + 车 2 前排 2；玩家占车 0 前排中间） |
| 摩天轮 `ferris`（24 个轿厢） | 0（每个轿厢只有玩家；且轿厢窗带原本是不透明深色金属，里面看不见） | 补 32 个 NPC（每厢 1 人 + 每 3 厢加 1 人），玩家所在轿厢自动隐藏；轿厢窗带改半透明（`glassCabin`），玩家自己也终于能从外面看见 |
| 旋转木马 `carousel`（12 匹木马） | 0（11 匹空马） | 补 11 个 NPC，随木马上下轻晃 |
| 大摆锤 `pendulum`（12 座环形吊舱） | 0（11 个空座） | 补 11 个 NPC（举手 + 尖叫） |
| 碰碰车 `bumper`（4 辆） | 3 辆 NPC 车在场上跑，但**车里没有驾驶员**（无人车） | 补 4 个驾驶员：3 辆巡逻车常驻 + 玩家车（上车后隐藏） |
| 摆渡船 `ferry` | 0（甲板 / 长椅全空） | 补 5 个乘客：长椅 3 人（玩家对侧 + 左侧 2）+ 船头站立 2 人 |
| 摩托艇 `jetski / jetski2 / jetski3` | 单人载具 | 合理，不动 |

**改法**：

- 新增 `js/riders.js` `createRideRiders({scene, rides})`：与 `npc.js` / `stage.js` 同款 1.9 m 低模骨架（大腿 / 小腿分开、上臂、躯干、头、帽子、嘴），**10 个 InstancedMesh 共用全部 78 个乘员**（draw call +10，三角面约 +2.3 万，fps 无变化）。每个乘员有自己的配色 / 体型 / 相位。
- 绑定方式：`rides.js` 在各设施的**运动学节点**上建座位锚点 `makeSeat(...)` 并收集到 `ride.riderMounts`（跳楼机 `car`、过山车各节 `train[k]`、摩天轮各 `gondolas[i]`、旋转木马 `car`、大摆锤 `gond`、碰碰车 `cars[k]`、摆渡船 `boat`）。`riders.update()` 每帧读锚点的 `matrixWorld`，把坐姿（根节点相对座位 `(0,-0.9,0)`、坐姿再下沉 0.36，腿 `-1.42 / 膝 1.38`，与玩家 `boardRide` 的坐姿同一套数值）乘上去 → 乘员与车厢 / 轿厢 / 摆臂 / 座舱 / 船体完全同步，不会漂移或穿模（实测座位局部坐标漂移 ≤ 0.09 m，源自动画本身）。
- 姿态按设施类型（`kind`）与设施兴奋度 `ride.excite`（`0..1`）驱动：`calm` 摩天轮 / 站立摆渡（手放腿上环顾、偶尔挥手）、`rail` 船头站立（一手扶栏看海）、`cheer` 大摆锤（双手高举、随摆角尖叫）、`grip` 跳楼机 / 过山车（静止时扶扶手；高速 / 下坠时**臀部离座 0.42 m 腾空** + 双臂高举成 V 字 + 张嘴，这样也能越过过山车高靠背 / 头枕，从追尾镜头里看得见）、`carousel` 旋转木马（一手抓铜杆、随木马起伏）、`drive` 碰碰车（扶方向盘、转向晃动）。`excite` 由各设施自身状态算：过山车车速、跳楼机时间轴（提升 / 下坠 / 触底）、大摆锤摆角、其余低值常驻。
- 隐藏规则：摩天轮玩家所在轿厢的 NPC 用 `hidden` 隐藏（玩家不会和 NPC 重叠）；碰碰车 0 号车的驾驶员在玩家上车后隐藏（玩家开车）。
- 装饰性：乘员不在 `col` 里、不参与互动 / 提示 / 结算 / 上下车；不改变玩家座位、相机、`timed ones`（跳楼机 / 大摆锤 / 碰碰车时长）与任何 `board()/exit()` 逻辑。白天夜晚都显示。
- 摩天轮窗带：`textures.js` 新增 `glassCabin`（半透明蓝绿色玻璃，`depthWrite:false`），`rides.js` 里摩天轮轿厢的窗带网格改用它（仍是 1 个材质 / 24 个 mesh，draw call 不变）。
- 调试接口：`__park.rideNpcs` → `{ total, visible, drawCalls, byRide: { ferris: { total, visible, kinds }, ... }, riders: [{ ride, kind, hidden, x, y, z }] }`；`__park.rides.<id>.riders` → 该设施当前可见乘员 `{ kind, x, y, z, local }`（`local` 为躯干在座位局部坐标，绑定验证用），`__park.rides.<id>.riderCountTotal` 为总数。

**验证**（Playwright headless Chrome 1440×900 + 844×390，构建产物 `vite preview`，脚本 `.agents/ride-verify.mjs` / `.agents/ride-verify-mobile.mjs`（gitignored））：

| 项 | 结果 |
|---|---|
| 逐个设施上座 + 截图（玩家视角 + 侧视 / 俯视 / 特写） | `drop` 7、`coaster` 8、`ferris` 30/32（玩家轿厢 2 人隐藏）、`carousel` 11、`pendulum` 11、`bumper` 3（+ 玩家车 1 人隐藏）、`ferry` 5 |
| 随设施运动（0.7 s 采样）：玩家位移 vs 乘员位移 + 座位局部坐标漂移 | 全部通过：跳楼机 17.5 m / 漂移 0.002 m；过山车 3.4 m / 0.000 m；摩天轮 1.8 m / 0.000 m；旋转木马 1.9 m / 0.090 m（木马起伏）；大摆锤 3.1 m / 0.047 m；摆渡船 4.1 m / 0.008 m；碰碰车 NPC 车 5.5 m / 0.000 m |
| 性能（`__park.stats`，仪表盘视角） | 同机位开 / 关乘员网格：draw call 198 → 188（**+10**），三角面 +23,166；fps 140 / 140 无变化；白天常驻乘员不增加材质程序（同 8 个 `MeshStandardMaterial`） |
| 夜晚（`setTime(1)`） | 旋转木马 / 跳楼机 / 大摆锤乘员照常显示，`pageerror 0` |
| 移动 844×390（`hasTouch, isMobile`） | 同上，`pageerror 0` |
| `npm run check:games` / `npm run build` / `npm run test:run` | 全绿 |

- 截图（`.agents/shots/`，改前 / 改后对照）：`before-{drop,coaster,ferris,carousel,pendulum,bumper,ferry}-{a,b}.png`、`after-…`、`verify-{ride}-player.png`、`verify-{ride}-side.png`、`verify-drop-top.png` / `verify-drop-fall.png` / `verify-drop-fall-close.png`、`verify-coaster-fast{1..4}.png` / `verify-coaster-sidefast{1,2}.png`、`verify-ferris-low.png` / `verify-ferris-cabins.png`、`verify-ferry-{side,front,deck}.png`、`verify-bumper-top.png`、`verify-{desktop,mobile}-{carousel,drop,pendulum}-night.png`。

## BA 返工：跳楼机裆部白球 / 大摆锤与跳楼机「桌板」/ 摩天轮腿出舱 / 玩家手臂反应（2026-12）

用户反馈逐条定位与修复（`public/games/seabreeze/js/{rides.js,character.js,main.js}`）：

### 1. 跳楼机每个座位裆部的白色圆球 → 删除
- **根因**：`rides.js` 跳楼机座椅循环里 `gb.sphere('bulbWarm', 0.09, px, 0.36, 0.6, { seg: 5 })`——每张座椅正前方 `(px, 0.36, 0.6)`（座位局部 +z 朝外，y 0.36 正好在两腿之间）放了一颗 9 cm 的 `bulbWarm` 白灯泡；它没进 `fx.bulbs`（夜里也不亮），只是装饰残留。玩家和 7 个 NPC 共用同一套车体所以每人裆部都有一颗。
- **改法**：删掉该行（保留注释说明）。其它设施无同款球。

### 2. 大摆锤 & 跳楼机座位上像有张「桌子」→ 都改成压腿杆
- **大摆锤根因**：`rides.js` pendulum `gond` 座椅几何 `gb.box('steelYellow', 0.94, 0.1, 0.5, 0, 1.06, 0.15)`：0.94 × 0.10 × 0.50 m 黄色平板在座位前上方 y = 1.06（坐姿头部中心 ≈ 1.03）→ 每座脸前一块小桌面，把 NPC 全挡住。**改法**：换成压腿杆 `steelYellow 0.94 × 0.09 × 0.16 @ (0, 0.48, 0.27)`（大腿 0.34 / 座面顶 0.69）+ 两根短支架 `steelDark 0.07 × 0.22 × 0.07 @ (±0.42, 0.6, 0.27)`。
- **跳楼机根因**：drop tower 座椅循环里一套「过肩压杆」：两根 0.5 m 立柱 `steelDark 0.08 × 0.5 × 0.08 @ (px ± 0.46, 0.85, 0.5)` + 一块 **0.98 × 0.09 × 0.50 的黄色大板 @ (px, 1.08, 0.28)** + 前横杆 `0.98 × 0.09 × 0.09 @ (px, 1.08, 0.52)`；板子在座位前上方 y = 1.08（坐姿头部中心 ≈ 0.95、胸 ≈ 0.5–0.8）→ 每座眼前一块托盘，像桌子挡人。**改法**：换成压腿杆 `steelYellow 0.98 × 0.08 × 0.12 @ (px, 0.42, 0.30)`（大腿 0.18–0.34 → 杆底 0.38，0.04 间隙）+ 两根短支架 `steelDark 0.07 × 0.22 × 0.07 @ (px ± 0.44, 0.51, 0.30)` 接座面前缘。乘员（含玩家）只是坐在凳子上。
- **顺带排查其它设施座位**（`seat-probe.mjs` 特写 `ba-before-{coaster-seats,carousel-seat,ferry-seats,bumper-seats}.png`）：过山车每座那块 `_trim 0.5 × 0.1 × 0.5 @ y 0.96` 实际埋在车体盒（y 0.41–1.03）内部不可见，座顶是靠背/头枕 → 无桌板、不改；旋转木马（鞍布/马尾）、摆渡船（长椅/棚柱）、碰碰车、摩天轮都无桌面状部件。
- 当时的「尖叫声效」曾加入、经过两版后按用户要求**已整体取消**（`audio.js` 里 `scream*` / 更新里的触发块 / `__park.audio.screams` / `setScreams` 均已删除；`coaster.speedNow` 保留给原有的过山车隆隆声）。

### 3. 摩天轮乘客的腿从轿厢里露出来 → 座位锚点上移 0.30 m
- **根因**：轿厢座位锚点 `makeSeat(g, 0.05, -3.12, 0, π/2)` 太低：坐姿鞋底在舱体 y ≈ -4.02，外壳最低点（底盖 `cyl(1.04, 0.86, 0.26, 0, -3.68, 0)`）在 **-3.81** → 脚/小腿穿出舱底 0.20 m；玩家与 NPC 共用该锚点都会露腿。
- **改法**：锚点 y `-3.12 → -2.82`（+0.30）。鞋底 = -3.72 → 距舱底 **+0.09 m 余量**；帽顶 ≈ -2.34，仍低于顶盖穹顶下沿 -2.12（**+0.22 m**）、在透明窗带（-3.08…-2.26）内；上身（-3.20…-2.62）在窗带可见，腿脚收进下舱壁实体内不再露出。

### 4. 玩家乘坐跳楼机 / 大摆锤时手臂被固定 → 和 NPC 一样有反应动作（`character.js` + `main.js`）
- **根因**：玩家坐姿（`setSitting`）把双臂固定为 `armX -0.45 / foreX -0.9`，只有 `ridePose`（jetski/bike/moto）会改写手臂；drop / pendulum 没设 `ridePose`，玩家两手一直僵在身侧，而旁边 NPC 乘员（`riders.js`）会抓扶手 / 举 V 字。
- **改法**：`character.js` 新增乘坐反应通道 `P.setRideAction({ up, lift, spread })` + `rideActBlend`（12/s 平滑混合，`setSitting(false)` 复位）：
  - `up = 0`：抓扶手 / 压腿杆——上臂 `armX -0.95`、前臂 `foreX -0.70`（肘弯）、两臂略内收 `armZ ±0.10`；
  - `up = 1`：双臂高举成 V——上臂 `armX -2.50`、前臂 `-0.15`（近直）、`armZ ±0.36`、身体后仰 `bodyRx -0.05`、抬头 `headX -0.10`；
  - 中间线性插值；`lift` 让骨盆离座 `bodyY +0.30 × lift`（腾空）。
  - `main.js` 每帧在 `player.update` 之前按当前设施喂值（与 NPC 乘员同一 `excite` 曲线）：跳楼机 `up = clamp((excite − 0.35) / 0.4, 0, 1)`、`lift = up`（上升段 excite 0.1/0.3 → 抓扶手；释放前约 1 s 起到 1 → V 字 + 腾空到触底）；大摆锤 `up = clamp((excite − 0.08) / 0.78, 0, 1)`（`excite = |摆角|/1.35` → 最低点手放压腿杆、摆到最高点双手举高，回摆自然收下）；其它设施 / 下车 / 步行一律 `setRideAction(null)` → `rideActBlend` 回 0，原姿态不变。
- **实测**（Playwright 1440×900 + 844×390，`.agents/ba3-verify.mjs`）：玩家 `armLx`（上臂前抬角，单位 rad）— 跳楼机：平台/上升 0.3 s ≈ **-0.95**（抓扶手）→ 升顶 5.0 s ≈ -0.95 → 下坠 7.8 s ≈ **-2.48**（双臂 V 字，NPC 同刻 -2.55）→ 触底 9.2 s ≈ -2.45 → 回站台 -0.95；`bodyY` 由 -0.36 → -0.06（离座 0.30 m）。大摆锤一周期：最低点（|摆角| < 0.1）`armLx` ≈ **-1.0**，最高点（|摆角| ≈ 1.3）≈ **-2.5**，随摆角连续变化。其它设施（过山车 / 摩天轮 / 木马 / 碰碰车 / 摆渡船）玩家 `armLx` 保持 **-0.45**（原坐姿），下车后恢复步行摆臂。
- 截图（`.agents/shots/`）：`ba3-drop-up.png`（上臂 V 字+腾空）、`ba3-drop-grip.png`（上升抓扶手）、`ba3-drop-close-up.png`；`ba3-pendulum-top.png`（摆到最高双手举高）、`ba3-pendulum-bottom.png`（最低点手放腿上）；`ba3-mobile-drop.png`、`ba3-mobile-pendulum.png`。

### 验证
- `npm run check:games` / `type-check` / `test:run`（78）/ `build` / `test:e2e`（8）全绿；`.agents/ride-verify.mjs` 28/28、`.agents/ride-verify-mobile.mjs` 通过，`pageerror / console error 0`；78 乘员与运动学绑定不变。
- 截图（`.agents/shots/`，旧图保留）：`ba-before-drop-seat-close.png` / `ba-after-drop-seat-close.png`（裆部白球，改前/改后）；`ba-before-pendulum-seat-close.png` / `ba-after-pendulum-seat-close.png`（大摆锤桌板 → 压腿杆）；`ba-after-drop-seat-close.png`（旧托盘）vs `ba-after2-drop-seat-{close,side,front}.png`（压腿杆）；`ba-before/after-ferris-npc-{side,below,front}.png`、`ba-before/after-ferris-player-cabin{,-low}.png`（腿出舱）；座位排查 `ba-before-coaster-seats.png` / `ba-before-carousel-seat.png` / `ba-before-ferry-seats.png` / `ba-before-bumper-seats.png`；`after-{drop,coaster,ferris,carousel,pendulum,bumper,ferry}-{a,b}.png` 玩家视角。
- 脚本（gitignored）：`ba-probe.mjs`、`ferris-close.mjs`、`drop-close.mjs`、`seat-probe.mjs`、`ba3-verify.mjs`。
