<template>
  <div class="game-2048">
    <!-- 封面：与其他三个游戏一致，点进去先看到一页封面，开始后才进棋盘 -->
    <div v-if="showCover" class="cover">
      <div class="cover-inner">
        <h1 class="cover-title">2048</h1>
        <p class="cover-sub">合并相同数字的方块，凑出 2048</p>
        <div class="cover-tiles" aria-hidden="true">
          <span
            v-for="value in COVER_TILES"
            :key="value"
            class="cover-tile"
            :class="{ 'cover-tile-large': value >= 1000 }"
            :style="coverTileStyle(value)"
          >{{ value }}</span>
        </div>
        <p class="cover-hint">方向键 或 滑动屏幕 移动方块</p>
        <button class="cover-btn" @click="startGame">开 始 游 戏</button>
      </div>
    </div>

    <div class="container">
      <GameHeader
        :score="score"
        :best-score="bestScore"
        :highest-tile="highestTile"
        :moves="moves"
        :game-status="gameStatus"
        :can-undo="canUndo"
        :undo-count="undoCount"
        :bot-running="botRunning"
        :muted="muted"
        @mute="toggleMute"
        @restart="restart"
        @undo="handleUndo"
        @bot="toggleBot"
      />

      <div class="game-container">
        <div
          ref="gameBoardRef"
          class="game-area"
          @keydown="onKeydown"
          tabindex="0"
        >
          <div class="game-status-message" v-if="gameStatus !== 'playing' && !botRunning">
            <div v-if="gameStatus === 'won'" class="message won">
              <h2>你赢了！</h2>
              <p>你凑到了 2048！继续挑战更高分。</p>
              <button @click="continuePlaying" class="continue-btn">
                继续游戏
              </button>
            </div>
            <div v-if="gameStatus === 'lost'" class="message lost">
              <h2>游戏结束！</h2>
              <p>没有可移动的方块了。</p>
            </div>
          </div>

          <GameBoard
            :board="board"
            :last-generated-tile="lastGeneratedTile"
          />

          <!-- 方向指示：最近一步走的是哪个方向，机器人和手动都适用 -->
          <div class="move-direction" aria-hidden="true">
            <span
              v-for="(glyph, dir) in DIRECTION_GLYPHS"
              :key="dir"
              class="direction-arrow"
              :class="{ active: lastMove === dir }"
            >{{ glyph }}</span>
          </div>

          <div class="instructions">
            <p><strong>玩法：</strong>使用<strong>方向键</strong>或<strong>滑动</strong>来移动方块。</p>
            <p>两个相同数字的方块相碰会合并成一个！</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { useGameState } from '@/composables/useGameState';
import { useSwipe } from '@/composables/useSwipe';
import GameHeader from '@/components/GameHeader.vue';
import GameBoard from '@/components/GameBoard.vue';
import type { Direction } from '@/types/game.types';
import { getBestMove } from '@/utils/gameBot';
import { TILE_COLORS, TEXT_COLORS } from '@/utils/constants';
import { music } from '@/utils/music';

// Game state
const {
  board,
  score,
  gameOver,
  won,
  moves,
  lastMove,
  lastGeneratedTile,
  gameStatus,
  highestTile,
  move: gameMove,
  restart,
  continueAfterWin,
  handleKeydown,
  undo,
  canUndo,
  undoCount,
} = useGameState();

// Best score persistence
const bestScore = ref(0);

// Load best score from localStorage
const loadBestScore = () => {
  const saved = localStorage.getItem('2048-best-score');
  if (saved) {
    bestScore.value = parseInt(saved, 10);
  }
};

// Save best score to localStorage
const saveBestScore = () => {
  if (score.value > bestScore.value) {
    bestScore.value = score.value;
    localStorage.setItem('2048-best-score', score.value.toString());
  }
};

// Watch score changes to update best score
watch(score, () => {
  saveBestScore();
});

// Mobile detection
// Game board ref for swipe detection
const gameBoardRef = ref<HTMLElement | null>(null);

// Swipe handling
useSwipe(gameBoardRef, {
  threshold: 30,
  onSwipe: (direction: Direction) => {
    if (showCover.value) return;
    gameMove(direction);
  },
});

/* ---- 封面 ---- */
const showCover = ref(true);
// 色阶示意：2 → 8 → 64 → 512 → 2048，一眼看懂这是个数字合并游戏
const COVER_TILES = [2, 8, 64, 512, 2048] as const;

function coverTileStyle(value: (typeof COVER_TILES)[number]) {
  return {
    backgroundColor: TILE_COLORS[value],
    color: TEXT_COLORS[value],
  };
}

// 封面期间屏蔽方向键，否则还没开始棋盘就被按动了
function onKeydown(event: KeyboardEvent) {
  if (showCover.value) return;
  handleKeydown(event);
}

function startGame() {
  showCover.value = false;
  startMusicOnce();
  // 下一帧再聚焦，等棋盘渲染完
  requestAnimationFrame(() => gameBoardRef.value?.focus({ preventScroll: true }));
}


// Continue playing after win
const continuePlaying = () => {
  continueAfterWin();
};

// Undo functionality
const handleUndo = () => {
  undo();
};

// 机器人自动演示
// 背景音乐：需要在用户手势后才能启动（浏览器自动播放策略）
const muted = ref(music.muted);
let musicStarted = false;

function startMusicOnce() {
  if (musicStarted || muted.value) return;
  musicStarted = true;
  music.start();
}

function toggleMute() {
  muted.value = music.toggle();
  if (!muted.value) {
    musicStarted = true;
    music.start();
  }
}

const botRunning = ref(false);
let botTimer: ReturnType<typeof setInterval> | null = null;

function stopBot() {
  botRunning.value = false;
  if (botTimer) {
    clearInterval(botTimer);
    botTimer = null;
  }
}

function botLoop() {
  // 走不动了 = 到极限，停表并把棋盘留在屏幕上
  if (gameOver.value) {
    stopBot();
    return;
  }

  // 破 2048 不再停：清掉胜利状态继续冲更高
  if (won.value) continueAfterWin();

  const dir = getBestMove(board.value);
  if (!dir) {
    stopBot();
    return;
  }
  gameMove(dir);
}

function toggleBot() {
  // 封面还在时点自动演示：直接开局，不要跳过演示
  showCover.value = false;
  if (botRunning.value) {
    stopBot();
  } else {
    botRunning.value = true;
    botLoop(); // 立即走一步
    botTimer = setInterval(botLoop, 130);
  }
}
// 中文文案（状态文字现在由结算浮层与顶栏分数表达）
const DIRECTION_GLYPHS: Record<Direction, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

// Initialize
onMounted(() => {
  // 首次交互（按键/点击）再启动音乐：没有手势的自动播放会被浏览器拦截
  const kick = () => {
    startMusicOnce();
    window.removeEventListener('pointerdown', kick);
    window.removeEventListener('keydown', kick);
  };
  window.addEventListener('pointerdown', kick);
  window.addEventListener('keydown', kick);

  loadBestScore();

  // Focus game area for keyboard input
  if (gameBoardRef.value) {
    gameBoardRef.value.focus({ preventScroll: true });
  }
});

onUnmounted(() => {
  music.stop();
  if (botTimer) {
    clearInterval(botTimer);
    botTimer = null;
  }
});
</script>

<style scoped>
/* ---- 封面：与其他三个游戏的开始页同构（标题 / 一句说明 / 玩法 / 开始钮） ---- */
.cover {
  position: fixed;
  /* 从顶栏下方开始：顶栏（返回游戏库 / 主题钮）是 fixed z-index 30，
     封面原来 inset:0 全屏会把它盖住；这里直接物理让位，不靠 z-index 抢 */
  top: calc(var(--s) * 4.6 + env(safe-area-inset-top));
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: flex;
  padding: calc(var(--s) * 2.3);
  overflow-y: auto;
  background: radial-gradient(80% 70% at 50% 35%, #fffdf6 0%, #faf8ef 55%, #efe7d7 100%);
}

.cover-inner {
  margin: auto;   /* 内容不满一屏就居中，超出时可滚 */
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.cover-title {
  font-size: var(--num);
  line-height: 1;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #776e65;
}

.cover-sub {
  margin-top: calc(var(--s) * 1.2);
  font-size: calc(var(--fs) * 0.95);
  line-height: 1.6;
  color: #776e65;
}

.cover-tiles {
  margin-top: calc(var(--s) * 2.2);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: calc(var(--s) * 0.7);
}

.cover-tile {
  display: flex;
  align-items: center;
  justify-content: center;
  width: min(calc(var(--fs) * 3.1), calc((100vw - 7.4 * var(--s)) / 5));
  height: min(calc(var(--fs) * 3.1), calc((100vw - 7.4 * var(--s)) / 5));   /* 5 块永远一行，320 宽也不换行 */
  border-radius: 6px;
  font-weight: 800;
  font-size: calc(var(--fs) * 1.1);
}

.cover-tile-large {
  font-size: calc(var(--fs) * 0.8);
}

.cover-hint {
  margin-top: calc(var(--s) * 2.1);
  font-size: calc(var(--fs) * 0.82);
  letter-spacing: 0.06em;
  color: #7c6b5a;
}

.cover-btn {
  margin-top: calc(var(--s) * 2.2);
  min-height: calc(var(--fs) * 2.8);   /* 47px，高于 44px 触控下限 */
  padding: 0 calc(var(--fs) * 2.6);
  border: none;
  border-radius: 8px;
  background-color: #8f7a66;
  color: #ffffff;
  font-family: inherit;
  font-size: calc(var(--fs) * 1.05);
  font-weight: 700;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: background-color 0.2s;
}

.cover-btn:hover {
  background-color: #7c6b5a;
}

.game-2048 {
  font-family: 'Clear Sans', 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #776e65;
  min-height: 100vh;
  min-height: 100dvh;
  background-color: #faf8ef;
  padding: calc(var(--s) * 1.75);
  box-sizing: border-box;
}

.container {
  max-width: calc(var(--fs) * 33);
  margin: 0 auto;
}

.game-container {
  position: relative;
  margin-bottom: calc(var(--s) * 2.6);
}

.game-area {
  outline: none; /* Remove focus outline */
}

.game-area:focus {
  outline: 2px solid #8f7a66;
  border-radius: 6px;
}

.game-status-message {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  border-radius: 6px;
}

.message {
  text-align: center;
  padding: calc(var(--s) * 2.6);
  background-color: white;
  border-radius: 6px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  max-width: calc(var(--fs) * 23.5);
}

.message h2 {
  margin: 0 0 calc(var(--s) * 1.35) 0;
  color: #776e65;
}

.message.won h2 {
  color: #5eda92;
}

.message.lost h2 {
  color: #f65e3b;
}

.message p {
  margin: 0 0 calc(var(--s) * 1.75) 0;
  color: #776e65;
}

.continue-btn {
  background-color: #8f7a66;
  color: white;
  border: none;
  border-radius: 3px;
  padding: calc(var(--fs) * 0.7) calc(var(--fs) * 1.4);
  min-height: calc(var(--fs) * 2.6);
  font-size: calc(var(--fs) * 0.95);
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.2s;
}

.continue-btn:hover {
  background-color: #7c6b5a;
}

.instructions {
  margin-top: calc(var(--s) * 1.75);
  padding: calc(var(--s) * 1.35);
  background-color: #f0e8df;
  border-radius: 6px;
  font-size: calc(var(--fs) * 0.82);
  line-height: 1.5;
}

.instructions p {
  margin: calc(var(--s) * 0.45) 0;
}

/* 方向指示：4 个箭头，最近一步常亮 */
.move-direction {
  display: flex;
  justify-content: center;
  gap: calc(var(--s) * 0.55);
  margin-top: calc(var(--s) * 1.4);
}

.direction-arrow {
  width: calc(var(--fs) * 2);
  height: calc(var(--fs) * 2);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  background-color: rgba(238, 228, 218, 0.35);
  color: #b9ada1;
  font-size: calc(var(--fs) * 1.05);
  font-weight: bold;
  line-height: 1;
  transition: background-color 0.1s ease, color 0.1s ease, transform 0.1s ease;
}

.direction-arrow.active {
  background-color: #8f7a66;
  color: #ffffff;
  transform: scale(1.08);
}

/* 窄屏：结算弹框改成屏幕居中（布局开关，不改尺寸） */
@media (max-width: 768px) {
  .game-status-message {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90%;
    max-width: calc(var(--fs) * 23.5);
    z-index: 1000;
  }
}
</style>
