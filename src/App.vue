<template>
  <div class="game-library">
    <!-- 游戏库首页 -->
    <div v-if="currentGame === 'home'" class="home">
      <h1 class="lib-title">星图与尘埃的游戏库</h1>
      <p class="lib-sub">Starchart &amp; Dust Game Library</p>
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
    </div>

    <!-- 游戏视图 -->
    <div
      v-else-if="activeGame"
      class="game-view"
      :class="{ parkour: activeGame.fullscreen }"
    >
      <div class="game-bar">
        <button class="back-btn" @click="currentGame = 'home'">← 返回游戏库</button>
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
import { computed, ref } from 'vue';
import { GAMES, getGame } from '@/games/registry';
import type { GameId } from '@/games/registry';

/** 'home' = 游戏库列表；其余为注册表里的游戏 id */
const currentGame = ref<GameId | 'home'>('home');

const activeGame = computed(() => (currentGame.value === 'home' ? undefined : getGame(currentGame.value)));

// 用 BASE_URL 拼接，兼容 base 前缀（如 GitHub Pages 的 /my-2048-cc/）
const iframeSrc = computed(() =>
  activeGame.value?.entry ? `${import.meta.env.BASE_URL}${activeGame.value.entry}` : ''
);

function open(id: GameId) {
  currentGame.value = id;
}
</script>

<style scoped>
.game-library {
  font-family: 'Clear Sans', 'Helvetica Neue', Arial, sans-serif;
}

/* ---- 首页 ---- */
.home {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: radial-gradient(80% 80% at 50% 30%, #16203a 0%, #0b0f1a 70%);
  color: #eafcff;
  text-align: center;
  box-sizing: border-box;
}

.lib-title {
  font-size: clamp(24px, 6vw, 52px);
  letter-spacing: 0.04em;
  line-height: 1.2;
  color: #00e5ff;
  text-shadow: 0 0 28px rgba(0, 229, 255, 0.55);
}

.lib-sub {
  margin-top: 8px;
  font-size: clamp(11px, 1.5vw, 13px);
  letter-spacing: 0.22em;
  line-height: 1.6;
  color: #7fa8c8;
}

.game-grid {
  margin-top: 44px;
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
  justify-content: center;
}

.game-card {
  width: 240px;
  padding: 30px 20px;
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

.card-icon {
  font-size: 50px;
  line-height: 1;
}

.card-title {
  margin-top: 14px;
  font-size: 20px;
  font-weight: 700;
}

.card-desc {
  margin-top: 8px;
  font-size: 13px;
  color: #8fb8d8;
  line-height: 1.5;
}

/* ---- 游戏视图 ---- */
.game-view {
  min-height: 100vh;
}

.game-bar {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 14px;
  height: 48px;
  padding: 0 16px;
  background: #0b0f1a;
  border-bottom: 1px solid rgba(94, 242, 255, 0.22);
}

.back-btn {
  background: transparent;
  border: 1px solid rgba(94, 242, 255, 0.45);
  color: #9feaff;
  border-radius: 8px;
  padding: 7px 16px;
  cursor: pointer;
  font-size: 14px;
  font-family: inherit;
}

.back-btn:hover {
  background: rgba(94, 242, 255, 0.16);
}

.game-name {
  color: #7fa8c8;
  font-size: 13px;
  letter-spacing: 0.2em;
}

/* 跑酷全屏 */
.game-view.parkour {
  height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.game-view.parkour .game-bar {
  position: static;
  flex: 0 0 auto;
}

.game-frame {
  flex: 1 1 auto;
  width: 100%;
  border: none;
  display: block;
  background: #0b0f1a;
}
</style>
