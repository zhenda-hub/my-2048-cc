/**
 * 更新公告：唯一数据源。只记「用户能感知」的改动 —— 新增功能 / 修掉的 bug。
 * 内部重构、构建、文档、依赖升级不进这里。
 *
 * 加新条目：往数组最前面加一条（新的在上），date 用 YYYY-MM-DD。
 */
export type ChangeKind = 'new' | 'fix';

export interface ChangeEntry {
  date: string;
  kind: ChangeKind;
  text: string;
}

export const CHANGELOG: ChangeEntry[] = [
  { date: '2026-12-08', kind: 'new', text: '过山车 3D 上线：16 条真实轨道、世界地图选乘、可切第一/第三人称' },
  { date: '2026-12-05', kind: 'new', text: '每个游戏有了独立链接，可以直接分享（网址里的 #/game/… 那一段）' },
  { date: '2026-12-05', kind: 'fix', text: '长征：结算页在手机上一屏装得下，不再溢出边框、字不再穿过框线' },
  { date: '2026-12-04', kind: 'new', text: '长征：背景音乐重做，音乐与音效的音量分开调，听感更平衡' },
  { date: '2026-12-04', kind: 'fix', text: '贪吃蛇 / 2048：背景音乐不再被音效盖住' },
  { date: '2026-12-03', kind: 'fix', text: '贪吃蛇：手动操作速度放慢，更好控制' },
  { date: '2026-12-02', kind: 'new', text: '首页支持亮色 / 暗色主题，默认跟随系统' },
  { date: '2026-12-02', kind: 'new', text: '2048 加了封面开始页；首页可按「经典 / 原创」筛选' },
  { date: '2026-12-02', kind: 'fix', text: '长征：门楼上的地名与窗外地貌对上了' },
  { date: '2026-12-01', kind: 'new', text: '长征 3D 跑酷上线：一条命、斗笠护盾、军号吸附' },
  { date: '2026-12-01', kind: 'fix', text: '长征：手机上下滑不再触发页面刷新' },
  { date: '2026-11-30', kind: 'new', text: '贪吃蛇上线，含九档等级' },
  { date: '2026-11-29', kind: 'new', text: '游戏库上线，收录霓虹跑酷 3D' },
  { date: '2026-01-08', kind: 'new', text: '2048 上线 —— 游戏库的第一个游戏，也是这个项目最初的样子' },
];
