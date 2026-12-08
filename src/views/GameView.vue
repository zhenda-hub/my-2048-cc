<template>
  <div v-if="activeGame" class="game-view" :class="{ parkour: activeGame.fullscreen }">
    <div class="game-bar">
      <button class="back-btn" @click="goHome">← 返回游戏库</button>
      <span class="game-name">{{ activeGame.name }}</span>
      <button class="theme-btn inline" :aria-label="themeLabel" @click="toggleTheme">{{ themeIcon }}</button>
    </div>

    <component :is="activeGame.component" v-if="activeGame.kind === 'component'" />
    <p v-else class="redirecting">正在进入 {{ activeGame.name }}…</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { getGame } from '@/games/registry';
import { useTheme } from '@/composables/useTheme';

/* 路由 /game/:id 的 id（router 里 props: true 传进来的） */
const props = defineProps<{ id: string }>();

const router = useRouter();
const { theme, themeIcon, themeLabel, toggleTheme } = useTheme();

const activeGame = computed(() => getGame(props.id));

// 用 BASE_URL 拼接，兼容 base 前缀（如 GitHub Pages 的 /my-2048-cc/）
const gameUrl = computed(() => {
  if (!activeGame.value?.entry) return '';
  const base = `${import.meta.env.BASE_URL}${activeGame.value.entry}`;
  // 带上主题，游戏面才能跟着切（同源 localStorage 也读得到，双保险）
  return `${base}${base.includes('?') ? '&' : '?'}theme=${theme.value}`;
});

/*
 * iframe 类游戏一律「整页打开」，不要在 iframe 里跑。
 * 踩过：iOS Safari 下无论游戏在 iframe 内怎么绑触摸，滑动全部无效（父页面的
 * overflow:hidden + touch-action:none + fixed 顶栏这套组合里，手势归属被父页
 * 面拿走，iframe 收不到 touchstart）；而同一个 HTML 直连打开一切正常。
 * 用 location.replace：历史里不留 #/game/xxx 这条废弃记录，手机后退直接回库。
 */
if (activeGame.value?.kind === 'iframe') {
  window.location.replace(gameUrl.value);
}

function goHome() {
  router.push('/');
}
</script>

<style scoped>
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

/* 主题切换（游戏视图里作顶栏内联按钮） */
.theme-btn.inline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-left: auto;
  width: calc(var(--fs) * 2.2);
  height: calc(var(--fs) * 2.2);
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface-glass);
  color: var(--accent-text);
  font-size: calc(var(--fs) * 0.88);
  line-height: 1;
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.theme-btn.inline:hover {
  border-color: var(--accent);
  box-shadow: 0 0 calc(var(--s) * 1.6) var(--glow);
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

/* iframe 类游戏整页跳转前的一瞬：给个文字提示，不要白屏 */
.redirecting {
  margin: calc(var(--s) * 4) auto 0;
  text-align: center;
  color: var(--text-dim);
  font-size: calc(var(--fs) * 0.86);
  letter-spacing: 0.08em;
}
</style>
