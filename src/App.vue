<template>
  <div class="game-library">
    <RouterView />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { RouterView } from 'vue-router';

/* 手机上 100vh/100dvh 都可能与实际可视区不一致（地址栏伸缩、安全区）；用 JS 量真实高度兜底 */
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
</style>
