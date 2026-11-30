<template>
  <div class="game-2048">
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
          @keydown="handleKeydown"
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

        <div class="mobile-controls" v-if="isMobile">
          <div class="direction-buttons">
            <button class="dir-btn up" @click="gameMove('up')">↑</button>
            <div class="horizontal-buttons">
              <button class="dir-btn left" @click="gameMove('left')">←</button>
              <button class="dir-btn down" @click="gameMove('down')">↓</button>
              <button class="dir-btn right" @click="gameMove('right')">→</button>
            </div>
          </div>
        </div>
      </div>

      <div class="game-info">
        <div class="stats">
          <div class="stat">
            <span class="stat-label">空格数：</span>
            <span class="stat-value">{{ emptyCellsCount }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">上一步：</span>
            <span class="stat-value">{{ lastMoveText }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">状态：</span>
            <span class="stat-value">{{ statusText }}</span>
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
  emptyCellsCount,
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
const isMobile = ref(false);
const checkIsMobile = () => {
  isMobile.value = window.innerWidth <= 768;
};

// Game board ref for swipe detection
const gameBoardRef = ref<HTMLElement | null>(null);

// Swipe handling
useSwipe(gameBoardRef, {
  threshold: 30,
  onSwipe: (direction: Direction) => {
    gameMove(direction);
  },
});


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
  if (botRunning.value) {
    stopBot();
  } else {
    botRunning.value = true;
    botLoop(); // 立即走一步
    botTimer = setInterval(botLoop, 130);
  }
}
// 中文文案
const statusText = computed(() => {
  if (gameStatus.value === 'won') return '胜利';
  if (gameStatus.value === 'lost') return '失败';
  return '进行中';
});

const DIRECTION_GLYPHS: Record<Direction, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

const lastMoveText = computed(() => {
  const dirNames: Record<Direction, string> = { up: '上', down: '下', left: '左', right: '右' };
  return lastMove.value ? dirNames[lastMove.value] : '无';
});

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
  checkIsMobile();
  window.addEventListener('resize', checkIsMobile);

  // Focus game area for keyboard input
  if (gameBoardRef.value) {
    gameBoardRef.value.focus();
  }
});

onUnmounted(() => {
  music.stop();
  window.removeEventListener('resize', checkIsMobile);
  if (botTimer) {
    clearInterval(botTimer);
    botTimer = null;
  }
});
</script>

<style scoped>
.game-2048 {
  font-family: 'Clear Sans', 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #776e65;
  min-height: 100vh;
  background-color: #faf8ef;
  padding: 20px;
  box-sizing: border-box;
}

.container {
  max-width: 800px;
  margin: 0 auto;
}

.game-container {
  position: relative;
  margin-bottom: 30px;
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
  padding: 30px;
  background-color: white;
  border-radius: 6px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  max-width: 400px;
}

.message h2 {
  margin: 0 0 15px 0;
  color: #776e65;
}

.message.won h2 {
  color: #5eda92;
}

.message.lost h2 {
  color: #f65e3b;
}

.message p {
  margin: 0 0 20px 0;
  color: #776e65;
}

.continue-btn {
  background-color: #8f7a66;
  color: white;
  border: none;
  border-radius: 3px;
  padding: 12px 24px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.2s;
}

.continue-btn:hover {
  background-color: #7c6b5a;
}

.instructions {
  margin-top: 20px;
  padding: 15px;
  background-color: #f0e8df;
  border-radius: 6px;
  font-size: 14px;
  line-height: 1.5;
}

.instructions p {
  margin: 5px 0;
}

/* 方向指示：4 个箭头，最近一步常亮 */
.move-direction {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 16px;
}

.direction-arrow {
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  background-color: rgba(238, 228, 218, 0.35);
  color: #b9ada1;
  font-size: 18px;
  font-weight: bold;
  line-height: 1;
  transition: background-color 0.1s ease, color 0.1s ease, transform 0.1s ease;
}

.direction-arrow.active {
  background-color: #8f7a66;
  color: #ffffff;
  transform: scale(1.08);
}

.mobile-controls {
  margin-top: 20px;
  display: none;
}

.direction-buttons {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.horizontal-buttons {
  display: flex;
  gap: 10px;
}

.dir-btn {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: none;
  background-color: #8f7a66;
  color: white;
  font-size: 24px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
  user-select: none;
}

.dir-btn:hover {
  background-color: #7c6b5a;
}

.dir-btn.up {
  order: -1;
}

.game-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #f0e8df;
  border-radius: 6px;
}

.stats {
  display: flex;
  justify-content: space-around;
  flex-wrap: wrap;
  gap: 15px;
}

.stat {
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 12px;
  font-weight: bold;
  text-transform: uppercase;
  opacity: 0.8;
  margin-bottom: 5px;
}

.stat-value {
  display: block;
  font-size: 18px;
  font-weight: bold;
}

/* Responsive design */
@media (max-width: 768px) {
  .game-2048 {
    padding: 10px;
  }

  .mobile-controls {
    display: block;
  }

  .game-status-message {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90%;
    max-width: 400px;
    z-index: 1000;
  }

  .message {
    padding: 20px;
  }
}

@media (max-width: 480px) {
  .dir-btn {
    width: 50px;
    height: 50px;
    font-size: 20px;
  }

  .stats {
    flex-direction: column;
    gap: 10px;
  }
}
</style>
