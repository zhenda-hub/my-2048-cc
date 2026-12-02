<template>
  <div class="game-library">
    <!-- 游戏库首页 -->
    <div v-if="currentGame === 'home'" class="home">
      <h1 class="lib-title">星图与尘埃的游戏库</h1>
      <p class="lib-sub">Starchart &amp; Dust Game Library</p>
      <a
        class="repo-link"
        :href="REPO_URL"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub · zhenda-hub/my-2048-cc ↗
      </a>
      <div class="game-grid">
        <button
          v-for="game in GAMES"
          :key="game.id"
          class="game-card"
          @click="open(game.id)"
        >
          <div class="card-icon">{{ game.icon }}</div>
          <div class="card-title">{{ game.name }}</div>
          <div class="card-desc">{{ game.desc }}</div>
        </button>
      </div>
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
import { GAMES, getGame } from '@/games/registry';
import type { GameId } from '@/games/registry';

/** 'home' = 游戏库列表；其余为注册表里的游戏 id */
const currentGame = ref<GameId | 'home'>('home');
const REPO_URL = 'https://github.com/zhenda-hub/my-2048-cc';

const activeGame = computed(() => (currentGame.value === 'home' ? undefined : getGame(currentGame.value)));

// 用 BASE_URL 拼接，兼容 base 前缀（如 GitHub Pages 的 /my-2048-cc/）
const iframeSrc = computed(() =>
  activeGame.value?.entry ? `${import.meta.env.BASE_URL}${activeGame.value.entry}` : ''
);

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
  background: radial-gradient(80% 80% at 50% 30%, #16203a 0%, #0b0f1a 70%);
  color: #eafcff;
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
  border-top: 1px solid rgba(94, 242, 255, 0.16);
  text-align: center;
  font-size: calc(var(--fs) * 0.72);
  letter-spacing: 0.06em;
  line-height: 1.7;
  color: rgba(234, 252, 255, 0.62);
  text-wrap: balance;
  word-break: keep-all;   /* 中文名不许被拆开（"星图与尘 / 埃" 很难看） */
}

/* 主视觉标题：跟 --fs 放大，同时用 vw 封顶防止手机上一行放不下 */
.lib-title {
  font-size: min(calc(var(--fs) * 1.9), 10.5vw);
  letter-spacing: 0.04em;
  line-height: 1.2;
  color: #00e5ff;
  text-shadow: 0 0 28px rgba(0, 229, 255, 0.55);
}

.lib-sub {
  margin-top: calc(var(--s) * 0.7);
  font-size: calc(var(--fs) * 0.72);
  letter-spacing: 0.22em;
  line-height: 1.6;
  color: #7fa8c8;
}

.game-grid {
  margin-top: calc(var(--s) * 3.9);
  display: flex;
  gap: calc(var(--s) * 2.1);
  flex-wrap: wrap;
  justify-content: center;
}

.game-card {
  width: calc(var(--fs) * 14);
  padding: calc(var(--s) * 2.6) calc(var(--s) * 1.75);
  border-radius: 16px;
  cursor: pointer;
  background: rgba(11, 15, 26, 0.72);
  border: 1px solid rgba(94, 242, 255, 0.35);
  color: #eafcff;
  text-align: center;
  font-family: inherit;
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.game-card:hover {
  transform: translateY(-5px);
  border-color: #00e5ff;
  box-shadow: 0 14px 34px rgba(0, 229, 255, 0.25);
}

/* 首页标题下方：仓库地址 */
.repo-link {
  margin-top: calc(var(--s) * 1.6);
  display: inline-flex;
  align-items: center;
  gap: calc(var(--s) * 0.7);
  padding: calc(var(--s) * 0.8) calc(var(--s) * 1.4);
  border-radius: 999px;
  border: 1px solid rgba(94, 242, 255, 0.28);
  background: rgba(11, 15, 26, 0.6);
  color: #9feaff;
  font-size: calc(var(--fs) * 0.72);
  letter-spacing: 0.04em;
  text-decoration: none;
  transition: color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}

.repo-link:hover {
  color: #fff;
  border-color: #00e5ff;
  box-shadow: 0 0 18px rgba(0, 229, 255, 0.3);
}


.card-icon {
  font-size: calc(var(--fs) * 2.9);
  line-height: 1;
}

.card-title {
  margin-top: calc(var(--s) * 1.25);
  font-size: calc(var(--fs) * 1.18);
  font-weight: 700;
}

.card-desc {
  margin-top: calc(var(--s) * 0.7);
  font-size: calc(var(--fs) * 0.72);
  color: #8fb8d8;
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
  background: #0b0f1a;
  border-bottom: 1px solid rgba(94, 242, 255, 0.22);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  min-height: calc(var(--fs) * 2.6);   /* iOS 触摸高度下限 44px */
  background: transparent;
  border: 1px solid rgba(94, 242, 255, 0.45);
  color: #9feaff;
  border-radius: 8px;
  padding: calc(var(--s) * 0.6) calc(var(--s) * 1.4);
  cursor: pointer;
  font-size: calc(var(--fs) * 0.82);
  font-family: inherit;
}

.back-btn:hover {
  background: rgba(94, 242, 255, 0.16);
}

.game-name {
  color: #7fa8c8;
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
  background: #0b0f1a;
}
</style>
