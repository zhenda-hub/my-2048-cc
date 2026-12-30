<template>
  <div class="home">
    <!-- 马头：标题在左、公告与主题切换在右，同一行，不再把游戏卡片挤到下面 -->
    <header class="masthead">
      <div class="masthead-title">
        <h1 class="lib-title">星图与尘埃的游戏库</h1>
        <div class="masthead-sub">
          <p class="lib-sub">Starmap &amp; Dust Game Library</p>
          <p class="lib-note">支持电脑 · 平板 · 手机，任意尺寸自适应</p>
        </div>
      </div>
      <div class="home-top">
        <button class="updates-link" @click="goUpdates">更新公告 · {{ CHANGELOG.length }} 条 ›</button>
        <button class="theme-btn" :aria-label="themeLabel" @click="toggleTheme">{{ themeIcon }}</button>
      </div>
    </header>
    <div class="filter-bar">
      <div class="lib-filters" role="group" aria-label="按来源筛选">
        <button
          v-for="f in FILTERS"
          :key="f.id"
          class="filter-chip"
          :class="{ active: filter === f.id }"
          :aria-pressed="filter === f.id"
          @click="filter = f.id"
        >
          {{ f.label }}<span class="chip-count">{{ counts[f.id] }}</span>
        </button>
      </div>
      <div class="lib-filters" role="group" aria-label="按屏幕方向筛选">
        <button
          v-for="s in SCREENS"
          :key="s.id"
          class="filter-chip"
          :class="{ active: screen === s.id }"
          :aria-pressed="screen === s.id"
          @click="screen = s.id"
        >
          {{ s.label }}<span class="chip-count">{{ screenCounts[s.id] }}</span>
        </button>
      </div>
    </div>
    <div class="game-grid">
      <button
        v-for="game in filteredGames"
        :key="game.id"
        class="game-card"
        @click="open(game.id)"
      >
        <div class="card-icon">{{ game.icon }}</div>
        <div class="card-title">{{ game.name }}</div>
        <div class="card-desc">{{ game.desc }}</div>
      </button>
    </div>
    <zhenda-donate
      class="support"
      :theme="theme"
      text="支持游戏开发"
      description="喜欢这些游戏？请作者喝杯咖啡。"
    ></zhenda-donate>
    <a
      class="star-link"
      :href="REPO_URL"
      target="_blank"
      rel="noopener noreferrer"
    >      <svg class="star-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"
        />
      </svg>
      喜欢就点个 Star ↗
    </a>
    <footer class="site-footer">
      Copyright © 星图与尘埃 Starmap &amp; Dust · Released under the MITNC-1.0 License
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { GAMES, isLimitedExpired } from '@/games/registry';
import type { GameEntry, GameId } from '@/games/registry';
import { CHANGELOG } from '@/data/changelog';
import { useTheme } from '@/composables/useTheme';

const router = useRouter();
const { theme, themeIcon, themeLabel, toggleTheme } = useTheme();

onMounted(() => {
  if ('Capacitor' in window) return;
  const url = 'https://zhenda-donate.pages.dev/donate.js';
  // 可选组件加载失败不影响游戏。ES 模块在返回首页时复用。
  void import(/* @vite-ignore */ url).catch(() => {});
});

const REPO_URL = 'https://github.com/zhenda-hub/my-2048-cc';

/* ---- 分类筛选：全部 / 经典 / 原创 / 限时（卡片上不再挂角标，靠这排过滤钮） ---- */
type Filter = 'all' | GameEntry['origin'] | 'limited';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'classic', label: '经典' },
  { id: 'original', label: '原创' },
  { id: 'limited', label: '限时' },
];
const filter = ref<Filter>('all');

/* 限时到期的游戏从首页隐掉（直链 #/game/xxx 仍可玩）；计数、筛选都只算还在架的 */
const liveGames = computed(() => {
  const now = Date.now();
  return GAMES.filter((g) => !isLimitedExpired(g, now));
});

function matchFilter(g: GameEntry, f: Filter) {
  if (f === 'all') return true;
  if (f === 'limited') return !!g.limited;
  return g.origin === f;
}

/* ---- 屏幕方向筛选：全部 / 横屏 / 竖屏 ---- */
type Screen = GameEntry['screen'];
type ScreenFilter = Screen | 'all';
const SCREENS: { id: ScreenFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'landscape', label: '横屏' },
  { id: 'portrait', label: '竖屏' },
];
const screen = ref<ScreenFilter>('all');

const counts = computed<Record<Filter, number>>(() => {
  const list =
    screen.value === 'all' ? liveGames.value : liveGames.value.filter((g) => g.screen === screen.value);
  return {
    all: list.length,
    classic: list.filter((g) => matchFilter(g, 'classic')).length,
    original: list.filter((g) => matchFilter(g, 'original')).length,
    limited: list.filter((g) => matchFilter(g, 'limited')).length,
  };
});
const screenCounts = computed<Record<ScreenFilter, number>>(() => {
  const list = liveGames.value.filter((g) => matchFilter(g, filter.value));
  return {
    all: list.length,
    landscape: list.filter((g) => g.screen === 'landscape').length,
    portrait: list.filter((g) => g.screen === 'portrait').length,
  };
});
const filteredGames = computed(() =>
  liveGames.value.filter(
    (g) => matchFilter(g, filter.value) && (screen.value === 'all' || g.screen === screen.value)
  )
);

/* 进游戏走路由（改 URL），这样链接可分享、浏览器后退键可用 */
function open(id: GameId) {
  // 全部游戏一个行为：进页后首次触碰 / 点开始 → 自动全屏（由 _shared/fullscreen.js 接管）
  router.push({ name: 'game', params: { id } });
}

function goUpdates() {
  router.push({ name: 'updates' });
}
</script>

<style scoped>
/* ---- 首页 ---- */
.home {
  position: relative;
  /* 全屏页用 dvh；再给一层 --vh JS 兜底（老安卓/老 Safari） */
  min-height: 100vh;
  min-height: 100dvh;
  min-height: calc(var(--vh, 1vh) * 100);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: calc(var(--s) * 1.5) calc(var(--s) * 2);
  background: radial-gradient(80% 80% at 50% 30%, var(--bg-a) 0%, var(--bg-b) 70%);
  color: var(--text);
  text-align: left;
  box-sizing: border-box;
}

/* 内容带：统一最大宽度，标题 / 筛选 / 卡片左边缘对齐 */
.home > * {
  width: 100%;
  max-width: 1120px;
}

/* PC 宽屏：内容带放宽到 1360，卡片固定 4 列 —— 避免党 1120 时 3 列留下一个孤卡，
   也避免马头标题 + 按钮被挤成两行 */
@media (min-width: 1200px) {
  .home > * {
    max-width: 1360px;
  }
}

.masthead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--s) * 1.2);
  flex-wrap: wrap;
}

.masthead-title {
  min-width: 0;
}

.masthead-sub {
  margin-top: calc(var(--s) * 0.35);
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: calc(var(--s) * 1.1);
}

/* 页脚：正常文档流 + margin-top:auto —— 内容不满一屏时贴视口底部，
   内容超一屏时跟在卡片后面随页面滚动（用 fixed 会在滚动中压住卡片） */
.site-footer {
  align-self: stretch;
  margin-top: auto;
  padding: calc(var(--s) * 2.3) 0
    calc(max(calc(var(--s) * 1.8), env(safe-area-inset-bottom, 0px)) + calc(var(--s) * 0.5));
  border-top: 1px solid var(--line);
  text-align: center;
  font-size: calc(var(--fs) * 0.72);
  letter-spacing: 0.06em;
  line-height: 1.7;
  color: var(--text-mute);
  text-wrap: balance;
  word-break: keep-all;   /* 中文名不许被拆开（"星图与尘 / 埃" 很难看） */
}

/* 主视觉标题：跟 --fs 放大，同时用 vw 封顶防止手机上一行放不下 */
.lib-title {
  font-family: var(--font-title);
  font-size: min(calc(var(--fs) * 1.45), 8vw);
  letter-spacing: 0.04em;
  line-height: 1.15;
  color: var(--accent);
  text-shadow: 0 0 calc(var(--s) * 2.5) var(--glow);
}

.lib-sub {
  font-size: calc(var(--fs) * 0.68);
  letter-spacing: 0.18em;
  line-height: 1.5;
  color: var(--text-dim);
}

/* 能力说明：跟卡片区分开，字号小一号、颜色弱一级 */
.lib-note {
  font-size: calc(var(--fs) * 0.68);
  letter-spacing: 0.06em;
  line-height: 1.5;
  color: var(--text-mute);
}

/* 筛选条：两组胶囊并排一行，中间细竖线分隔 */
.filter-bar {
  margin-top: calc(var(--s) * 1.3);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(var(--s) * 0.7) calc(var(--s) * 1.1);
}

.lib-filters {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--s) * 0.6);
}

.lib-filters + .lib-filters {
  padding-left: calc(var(--s) * 1.1);
  border-left: 1px solid var(--line);
}

@media (max-width: 560px) {
  .lib-filters + .lib-filters {
    padding-left: 0;
    border-left: 0;
  }
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--s) * 0.55);
  min-height: calc(var(--fs) * 2.6);   /* 44px 触控下限 */
  padding: 0 calc(var(--s) * 1.5);
  border-radius: 999px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text-dim);
  font-family: inherit;
  font-size: calc(var(--fs) * 0.82);
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease,
    box-shadow 0.15s ease;
}

.filter-chip:hover {
  color: var(--text);
  border-color: var(--line-strong);
}

.filter-chip.active {
  color: var(--accent-text);
  border-color: var(--accent);
  background: var(--glow);
  box-shadow: 0 0 calc(var(--s) * 1.4) var(--glow);
}

.chip-count {
  font-size: calc(var(--fs) * 0.7);
  opacity: 0.72;
}

.game-grid {
  margin-top: calc(var(--s) * 1.4);
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, calc(var(--fs) * 10.5)), 1fr));
  grid-auto-rows: 1fr;   /* 每行等高：描述多一行不会把整行拉长 */
  gap: calc(var(--s) * 1.4);
}

/* PC 宽屏固定 4 列（必须写在 .game-grid 之后才压得住 auto-fill） */
@media (min-width: 1200px) {
  .game-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.game-card {
  width: auto;
  padding: calc(var(--s) * 2) calc(var(--s) * 1.4);
  border-radius: 16px;
  position: relative;
  cursor: pointer;
  background: var(--surface-glass);
  border: 1px solid var(--line);
  color: var(--text);
  text-align: center;
  font-family: inherit;
  box-shadow: var(--card-shadow);
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.game-card:hover {
  transform: translateY(-5px);
  border-color: var(--accent);
  box-shadow: 0 calc(var(--s) * 1.3) calc(var(--s) * 3) var(--glow);
}

/* Star 引导：一行文字链，不加框不加底气，hover 才亮 */
.support:defined {
  margin-top: calc(var(--s) * 2);
  text-align: center;
}

.star-link {
  align-self: center;
  margin-top: calc(var(--s) * 1.8);
  width: auto;
  display: inline-flex;
  align-items: center;
  gap: calc(var(--s) * 0.55);
  font-size: calc(var(--fs) * 0.78);
  letter-spacing: 0.04em;
  color: var(--text-dim);
  text-decoration: none;
  transition: color 0.15s ease;
}

.star-link:hover {
  color: var(--accent-text);
}

.star-icon {
  width: calc(var(--fs) * 0.95);
  height: calc(var(--fs) * 0.95);
  flex: none;   /* 防止被 flex 压扁 */
}

/* 更新公告入口 + 主题切换：马头右侧一行 */
.home-top {
  display: flex;
  align-items: center;
  gap: calc(var(--s) * 0.8);
  flex: none;
}

/* 更新公告入口：顶部左侧的次级文字按钮 */
.updates-link {
  min-height: calc(var(--fs) * 2.6);   /* 44px 触控下限 */
  padding: 0 calc(var(--s) * 1.4);
  border-radius: 999px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text-dim);
  font-family: inherit;
  font-size: calc(var(--fs) * 0.78);
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.updates-link:hover {
  color: var(--accent-text);
  border-color: var(--line-strong);
}

.card-icon {
  font-size: calc(var(--fs) * 2.9);
  line-height: 1;
}

/* 面标已去掉：分类只看顶部过滤钮（卡片上不挂「经典 / 原创」） */
.card-title {
  margin-top: calc(var(--s) * 1.25);
  font-size: calc(var(--fs) * 1.18);
  font-weight: 700;
}

.card-desc {
  margin-top: calc(var(--s) * 0.7);
  font-size: calc(var(--fs) * 0.72);
  color: var(--text-dim);
  line-height: 1.5;
}

/* 主题切换：在顶部条里靠右（容器负责间距，按钮自身不再 align-self） */
.theme-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: calc(var(--fs) * 2.6);   /* 44px 触控下限 */
  height: calc(var(--fs) * 2.6);
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface-glass);
  color: var(--accent-text);
  font-size: calc(var(--fs) * 1);
  line-height: 1;
  cursor: pointer;
  z-index: 5;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.theme-btn:hover {
  border-color: var(--accent);
  box-shadow: 0 0 calc(var(--s) * 1.6) var(--glow);
}
</style>
