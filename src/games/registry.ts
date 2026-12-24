import type { Component } from 'vue';
import Game2048 from '@/components/Game2048.vue';

export type GameId = '2048' | 'neon-runner' | 'snake' | 'changzheng' | 'coaster' | 'seabreeze' | 'newyear';

export interface GameEntry {
  id: GameId;
  /** 卡片标题 / 顶栏游戏名 */
  name: string;
  desc: string;
  icon: string;
  /** classic = 经典复刻，original = 本库原创 */
  origin: 'classic' | 'original';
  /** 限时游戏（首页可筛「限时」） */
  limited?: boolean;
  /** 限时截止日（YYYY-MM-DD，当地时间的当天结束前可见；过期后首页自动不展示，直链仍可玩） */
  limitedUntil?: string;
  /** 游戏画面主方向（首页横屏 / 竖屏筛选） */
  screen: 'landscape' | 'portrait';
  /**
   * component: 直接渲染 Vue 组件（状态和 2048 共享一套工具链）
   * iframe:    加载 public/games 下的独立 HTML 游戏（自带引擎，互不污染）
   */
  kind: 'component' | 'iframe';
  component?: Component;
  /** iframe 游戏入口，相对 BASE_URL */
  entry?: string;
  /** iframe 游戏全屏：隐藏页面滚动，把可视区整个让给游戏 */
  fullscreen?: boolean;
}

/** 加新游戏：往这里加一条 + 放好文件即可，App.vue 不用改 */
export const GAMES: GameEntry[] = [
  {
    id: '2048',
    name: '2048',
    desc: '经典数字合成益智游戏',
    icon: '🔢',
    origin: 'classic',
    screen: 'portrait',
    kind: 'component',
    component: Game2048,
  },
  {
    id: 'neon-runner',
    name: '霓虹跑酷 3D',
    desc: '无尽跑酷 · 跳跃 / 滑铲 · 收集金币',
    icon: '🏃',
    origin: 'original',
    screen: 'portrait',
    kind: 'iframe',
    entry: 'games/neon-runner.html',
    fullscreen: true,
  },
  {
    id: 'changzheng',
    name: '长征 3D',
    desc: '二万五千里 · 泸定桥急行军 · 3D 跑酷',
    icon: '🚩',
    origin: 'original',
    screen: 'portrait',
    kind: 'iframe',
    entry: 'games/changzheng/index.html',
    fullscreen: true,
  },
  {
    id: 'snake',
    name: '贪吃蛇',
    desc: '霓虹贪吃蛇 · 方向键或滑屏',
    icon: '🐍',
    origin: 'original',
    screen: 'portrait',
    kind: 'iframe',
    entry: 'games/snake.html',
    fullscreen: true,
  },
  {
    id: 'coaster',
    name: '过山车 3D',
    desc: '14 条传奇轨道 · 地图选乘 · 第一视角飞驰',
    icon: '🎢',
    origin: 'original',
    screen: 'landscape',
    kind: 'iframe',
    entry: 'games/coaster/index.html',
    fullscreen: true,
  },
  {
    id: 'seabreeze',
    name: '海风湾游乐园 3D',
    desc: '第三人称海滨乐园 · 坐遍设施 · 昼夜切换 · 自动巡航',
    icon: '🎡',
    origin: 'original',
    limited: true,
    limitedUntil: '2027-01-24',   // 限时一个月（2026-12-24 上线）
    screen: 'landscape',
    kind: 'iframe',
    entry: 'games/seabreeze/index.html',
    fullscreen: true,
  },
  {
    id: 'newyear',
    name: '2027新春蒙福',
    desc: '新春烟花贺岁页 · 倒计时 · 6 套配色',
    icon: '🧧',
    origin: 'original',
    limited: true,
    limitedUntil: '2027-02-06',   // 到过年（2027 春节）
    screen: 'landscape',
    kind: 'iframe',
    entry: 'games/newyear/index.html',
    fullscreen: true,
  },
];

export function getGame(id: string): GameEntry | undefined {
  return GAMES.find((game) => game.id === id);
}

/** 限时是否已过期（截止日当天仍可玩，次日零点起过期） */
export function isLimitedExpired(game: GameEntry, now: number = Date.now()): boolean {
  if (!game.limitedUntil) return false;
  const end = new Date(`${game.limitedUntil}T23:59:59.999`).getTime();
  return Number.isFinite(end) && now > end;
}

/** 卡片角标文案：经典（复刻） / 原创（自制玩法） */
export function originLabel(origin: GameEntry['origin']): string {
  return origin === 'classic' ? '经典' : '原创';
}
