<template>
  <div class="game-library">
    <!-- 游戏库首页 -->
    <div v-if="currentGame === 'home'" class="home">
      <button class="theme-btn" :aria-label="themeLabel" @click="toggleTheme">{{ themeIcon }}</button>
      <h1 class="lib-title">星图与尘埃的游戏库</h1>
      <p class="lib-sub">Starchart &amp; Dust Game Library</p>
      <p class="lib-note">支持电脑 · 平板 · 手机，任意尺寸自适应</p>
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
      <div class="game-grid">
        <button
          v-for="game in filteredGames"
          :key="game.id"
          class="game-card"
          @click="open(game.id)"
        >
          <div class="card-icon">{{ game.icon }}</div>
          <span class="card-badge" :class="game.origin">{{ originLabel(game.origin) }}</span>
          <div class="card-title">{{ game.name }}</div>
          <div class="card-desc">{{ game.desc }}</div>
        </button>
      </div>
      <a
        class="star-link"
        :href="REPO_URL"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg class="star-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"
          />
        </svg>
        喜欢就点个 Star ↗
      </a>
      <footer class="site-footer">
        Copyright © 2023-2026 星图与尘埃 Starmap &amp; Dust · Released under the MIT License
      </footer>
    </div>

    <!-- 游戏视图 -->
    <div
      v-else-if="activeGame"
      class="game-view"
      :class="{ parkour: activeGame.fullscreen }"
    >
      <div class="game-bar">
        <button class="back-btn" @click="goHome">← 返回游戏库</button>
        <span class="game-name">{{ activeGame.name }}</span>
        <button class="theme-btn inline" :aria-label="themeLabel" @click="toggleTheme">{{ themeIcon }}</button>
      </div>

      <component :is="activeGame.component" v-if="activeGame.kind === 'component'" />
      <iframe
        v-else
        class="game-frame"
        :src="iframeSrc"
        :title="activeGame.name"
        allow="gamepad"
      ></iframe>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { GAMES, getGame, originLabel } from '@/games/registry';
import type { GameEntry, GameId } from '@/games/registry';

/** 'home' = 游戏库列表；其余为注册表里的游戏 id */
const currentGame = ref<GameId | 'home'>('home');
const REPO_URL = 'https://github.com/zhenda-hub/my-2048-cc';

const activeGame = computed(() => (currentGame.value === 'home' ? undefined : getGame(currentGame.value)));

/* ---- 来源筛选：全部 / 原版 / 原创 ---- */
type Filter = 'all' | GameEntry['origin'];
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'classic', label: '原版' },
  { id: 'original', label: '原创' },
];
const filter = ref<Filter>('all');
const counts = computed<Record<Filter, number>>(() => ({
  all: GAMES.length,
  classic: GAMES.filter((g) => g.origin === 'classic').length,
  original: GAMES.filter((g) => g.origin === 'original').length,
}));
const filteredGames = computed(() =>
  filter.value === 'all' ? GAMES : GAMES.filter((g) => g.origin === filter.value)
);

/* ---- 主题：初始值由 index.html 的内联脚本写入，这里只负责切换与持久化 ---- */
const theme = ref<'light' | 'dark'>(
  document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
);
const themeIcon = computed(() => (theme.value === 'dark' ? '☀️' : '🌙'));
const themeLabel = computed(() => (theme.value === 'dark' ? '切换到亮色主题' : '切换到暗色主题'));

function applyTheme(t: 'light' | 'dark') {
  document.documentElement.dataset.theme = t;
  document.documentElement.style.colorScheme = t;
  try {
    localStorage.setItem('site-theme', t);
  } catch {
    /* 隐私模式下 localStorage 可能不可用，忽略即可 */
  }
}

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  applyTheme(theme.value);
}

// 用 BASE_URL 拼接，兼容 base 前缀（如 GitHub Pages 的 /my-2048-cc/）
const iframeSrc = computed(() => {
  if (!activeGame.value?.entry) return '';
  const base = `${import.meta.env.BASE_URL}${activeGame.value.entry}`;
  // 带上主题，游戏面才能跟着切（同源 localStorage 也读得到，双保险）
  return `${base}${base.includes('?') ? '&' : '?'}theme=${theme.value}`;
});

function open(id: GameId) {
  currentGame.value = id;
  window.scrollTo(0, 0);
}

function goHome() {
  currentGame.value = 'home';
  window.scrollTo(0, 0);
}

// 手机上 100vh/100dvh 都可能与实际可视区不一致（地址栏伸缩、安全区）；用 JS 量真实高度兜底
function syncViewportHeight() {
  const h = window.visualViewport?.height ?? window.innerHeight;
  document.documentElement.style.setProperty('--vh', h / 100 + 'px');
}

onMounted(() => {
  syncViewportHeight();
  window.addEventListener('resize', syncViewportHeight);
  window.visualViewport?.addEventListener('resize', syncViewportHeight);
});

onUnmounted(() => {
  window.removeEventListener('resize', syncViewportHeight);
  window.visualViewport?.removeEventListener('resize', syncViewportHeight);
});
</script>

<style scoped>
.game-library {
  font-family: 'Clear Sans', 'Helvetica Neue', Arial, sans-serif;
}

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
  justify-content: center;
  padding: calc(var(--s) * 2.1);
  background: radial-gradient(80% 80% at 50% 30%, var(--bg-a) 0%, var(--bg-b) 70%);
  color: var(--text);
  text-align: center;
  box-sizing: border-box;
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
  font-size: min(calc(var(--fs) * 1.9), 10.5vw);
  letter-spacing: 0.04em;
  line-height: 1.2;
  color: var(--accent);
  text-shadow: 0 0 calc(var(--s) * 2.5) var(--glow);
}

.lib-sub {
  margin-top: calc(var(--s) * 0.7);
  font-size: calc(var(--fs) * 0.72);
  letter-spacing: 0.22em;
  line-height: 1.6;
  color: var(--text-dim);
}

/* 能力说明：跟卡片区分开，字号小一号、颜色弱一级 */
.lib-note {
  margin-top: calc(var(--s) * 1.5);
  font-size: calc(var(--fs) * 0.85);
  letter-spacing: 0.06em;
  line-height: 1.6;
  color: var(--text-mute);
}

/* 来源筛选：胶囊按钮，选中态用强调色描边 + 微光，与 game-card 的 hover 同一语言 */
.lib-filters {
  margin-top: calc(var(--s) * 2.1);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: calc(var(--s) * 0.8);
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
  margin-top: calc(var(--s) * 2.6);
  display: flex;
  gap: calc(var(--s) * 2.1);
  flex-wrap: wrap;
  justify-content: center;
}

.game-card {
  width: calc(var(--fs) * 14);
  padding: calc(var(--s) * 2.6) calc(var(--s) * 1.75);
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
.star-link {
  margin-top: calc(var(--s) * 2.6);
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


.card-icon {
  font-size: calc(var(--fs) * 2.9);
  line-height: 1;
}

/* 角标：原版 = 中性描边，原创 = 强调色 */
.card-badge {
  position: absolute;
  top: calc(var(--s) * 0.8);
  right: calc(var(--s) * 0.8);
  padding: calc(var(--s) * 0.18) calc(var(--s) * 0.6);
  border-radius: 999px;
  border: 1px solid var(--line);
  font-size: calc(var(--fs) * 0.72);   /* 手机 12.2px，触底但不再小 */
  line-height: 1.6;
  letter-spacing: 0.08em;
  color: var(--text-dim);
}

.card-badge.original {
  border-color: var(--line-strong);
  color: var(--accent-text);
}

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

/* ---- 游戏视图 ---- */
/* 100vh 在手机上含地址栏高度，会把内容顶出可视区；dvh 跟着可见区域变 */
.game-view {
  min-height: 100vh;
  min-height: 100dvh;
  /* 兜底：JS 写入 --vh（真实可见高度/100），dvh 不生效的安卓/老 Safari 也能对齐 */
  min-height: calc(var(--vh, 1vh) * 100);
  /* 顶栏是 fixed，内容要让出它的高度（含刘海安全区） */
  padding-top: calc(var(--s) * 4.6 + env(safe-area-inset-top));
  box-sizing: border-box;
}

.game-bar {
  /* 用 fixed 而不是 sticky：手机上地址栏伸缩会改变可视区，sticky 在真机上会被滚出屏幕 */
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: calc(var(--s) * 1.25);
  padding: 0 calc(var(--s) * 1.4);
  padding-top: env(safe-area-inset-top);
  height: calc(var(--s) * 4.6 + env(safe-area-inset-top));
  background: var(--bar);
  border-bottom: 1px solid var(--line);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  min-height: calc(var(--fs) * 2.6);   /* iOS 触摸高度下限 44px */
  background: transparent;
  border: 1px solid var(--line-strong);
  color: var(--accent-text);
  border-radius: 8px;
  padding: calc(var(--s) * 0.6) calc(var(--s) * 1.4);
  cursor: pointer;
  font-size: calc(var(--fs) * 0.82);
  font-family: inherit;
}

.back-btn:hover {
  background: var(--glow);
}

/* 主题切换：首页在标题上方的独立一行（不要再给 absolute，窄屏会压住标题），
   游戏视图里作顶栏内联按钮 */
.theme-btn {
  align-self: flex-end;
  margin-bottom: calc(var(--s) * 1.4);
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

.theme-btn.inline {
  flex: none;
  align-self: auto;
  margin-left: auto;
  margin-bottom: 0;
  width: calc(var(--fs) * 2.2);
  height: calc(var(--fs) * 2.2);
  font-size: calc(var(--fs) * 0.88);
}

.game-name {
  color: var(--text-dim);
  font-size: calc(var(--fs) * 0.72);
  letter-spacing: 0.2em;
}

/* 跑酷全屏 */
.game-view.parkour {
  /* iframe 游戏自己处理滑动，父页面不要抢手势（否则会触发滚动/下拉刷新） */
  touch-action: none;
  overscroll-behavior: none;
  height: 100vh;
  height: 100dvh;
  height: calc(var(--vh, 1vh) * 100);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  /* 固定顶栏占位：内容区从栏的下沿开始 */
  padding-top: calc(var(--s) * 4.6 + env(safe-area-inset-top));
  box-sizing: border-box;
}

.game-view.parkour .game-bar {
  position: fixed;
  flex: 0 0 auto;
}

.game-frame {
  touch-action: none;
  flex: 1 1 auto;
  width: 100%;
  border: none;
  display: block;
  background: var(--bg-b);
}
</style>
