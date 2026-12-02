<template>
  <div class="game-header">
    <div class="title-section">
      <h1 class="game-title">2048</h1>
      <p class="game-subtitle">合并方块，凑到 2048！</p>
    </div>

    <div class="scores-section">
      <div class="score-container">
        <div class="score-label">分数</div>
        <div class="score-value">{{ score }}</div>
      </div>

      <div class="score-container">
        <div class="score-label">最高分</div>
        <div class="score-value">{{ bestScore }}</div>
      </div>

      <div class="score-container" v-if="highestTile > 0">
        <div class="score-label">最大方块</div>
        <div class="score-value">{{ highestTile }}</div>
      </div>
    </div>

    <div class="controls-section">
      <div class="moves-counter">
        <!-- 标签与数字必须拆成两个节点：同一个文本节点里写「步数：{{ moves }}」时，
             每次移动都会重写整段，浏览器翻译结果被冲掉 → 英译后中英夹杂且一直闪 -->
        <span class="moves-label">步数：</span><b class="moves-value">{{ moves }}</b>
      </div>
      <button class="restart-btn" @click="onRestart">
        {{ gameStatus === 'playing' ? '新游戏' : '再来一局' }}
      </button>
      <button class="undo-btn" @click="onUndo" :disabled="!canUndo">
        撤回 ({{ undoCount }})
      </button>
      <button class="bot-btn" :class="{ on: botRunning }" @click="onBot">
        {{ botRunning ? '🛑 停止自动' : '🤖 自动演示' }}
      </button>
      <button
        class="mute-btn"
        :class="{ off: muted }"
        :aria-label="muted ? '开启声音' : '关闭声音'"
        @click="onMute"
      >
        {{ muted ? '🔇 静音' : '🔊 声音' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GameStatus } from '@/types/game.types';

interface Props {
  score: number;
  bestScore: number;
  highestTile: number;
  moves: number;
  gameStatus: GameStatus;
  canUndo: boolean;
  undoCount: number;
  botRunning: boolean;
  muted: boolean;
}

interface Emits {
  (e: 'restart'): void;
  (e: 'undo'): void;
  (e: 'bot'): void;
  (e: 'mute'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const onRestart = () => {
  emit('restart');
};

const onUndo = () => {
  emit('undo');
};

const onBot = () => {
  emit('bot');
};

const onMute = () => {
  emit('mute');
};
</script>

<style scoped>
.game-header {
  /* 固定三块位置：标题 | 分数，按钮区通栏在下一行。
     原来是 flex-wrap + space-between，换行位置由内容宽度决定 →
     桌面上「声音」会单独掉到第三行右对齐，手机上则跟「步数」挤同一行。 */
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    "title scores"
    "controls controls";
  align-items: center;
  margin-bottom: calc(var(--s) * 1.75);
  gap: calc(var(--s) * 1.4) calc(var(--s) * 1.75);
}

.title-section {
  grid-area: title;
  min-width: 0;
}

.game-title {
  font-size: min(calc(var(--fs) * 2.8), 12vw);
  font-weight: bold;
  color: #776e65;
  margin: 0;
  line-height: 1;
}

.game-subtitle {
  color: #776e65;
  margin: calc(var(--s) * 0.45) 0 0 0;
  font-size: calc(var(--fs) * 0.82);
}

.scores-section {
  grid-area: scores;
  display: flex;
  gap: calc(var(--s) * 0.9);
  flex-wrap: wrap;
  justify-content: flex-end;
}

.score-container {
  background-color: #bbada0;
  color: white;
  padding: calc(var(--s) * 0.9) calc(var(--s) * 1.35);
  border-radius: 3px;
  text-align: center;
  min-width: calc(var(--fs) * 4.7);
}

.score-label {
  font-size: calc(var(--fs) * 0.7);
  font-weight: bold;
  text-transform: uppercase;
  opacity: 0.8;
}

.score-value {
  font-size: calc(var(--fs) * 1.3);
  font-weight: bold;
  margin-top: calc(var(--s) * 0.2);
}

.controls-section {
  /* 4 个按钮均分网格，步数独占一行——按钮宽度不再由文字长短决定 */
  grid-area: controls;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: calc(var(--s) * 0.7);
  align-items: center;
}

.moves-counter {
  grid-column: 1 / -1;
  justify-self: start;
  color: #776e65;
  font-size: calc(var(--fs) * 0.82);
  font-weight: bold;
  /* 英译后标签会变长，允许折行，别把数字挤出去 */
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: calc(var(--s) * 0.3);
  min-width: 0;
}

.moves-label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.moves-value {
  white-space: nowrap;   /* 数字不许折行 */
  font-variant-numeric: tabular-nums;
}

.restart-btn,
.undo-btn {
  background-color: #8f7a66;
  color: white;
  border: none;
  border-radius: 3px;
  padding: calc(var(--fs) * 0.6) calc(var(--fs) * 1.2);
  min-height: calc(var(--fs) * 2.6);   /* 44px 触控下限 */
  font-size: calc(var(--fs) * 0.95);
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.2s;
  min-width: calc(var(--fs) * 7);
}

.restart-btn:hover,
.undo-btn:hover:not(:disabled) {
  background-color: #7c6b5a;
}

.undo-btn:disabled {
  background-color: #d8d4d0;
  cursor: not-allowed;
  opacity: 0.6;
}

.bot-btn {
  background-color: #2ea8a8;
  color: white;
  border: none;
  border-radius: 3px;
  padding: calc(var(--fs) * 0.6) calc(var(--fs) * 1.2);
  min-height: calc(var(--fs) * 2.6);
  font-size: calc(var(--fs) * 0.95);
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.2s;
  min-width: calc(var(--fs) * 7);
}

.bot-btn:hover {
  background-color: #248888;   /* 原来错写成 mute 的深蓝，hover 变蓝很跳 */
}

/* 声音开关：尺寸跟其他按钮一致，静音时降为描边 */
.mute-btn {
  border: none;
  border-radius: 3px;
  padding: calc(var(--fs) * 0.6) calc(var(--fs) * 1.2);
  min-height: calc(var(--fs) * 2.6);
  font-size: calc(var(--fs) * 0.95);   /* 跟其他按钮同号，之前小一档显得不齐 */
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  min-width: calc(var(--fs) * 7);
  background-color: #2765ad;
  color: #ffffff;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.mute-btn:hover {
  background-color: #1f5595;
}

.mute-btn.off {
  background-color: #ffffff;
  color: #5f7083;
  box-shadow: inset 0 0 0 1px #dbe3ee;
}

.mute-btn.off:hover {
  background-color: #f1f4f8;
}

.bot-btn.on {
  background-color: #e05a5a;
  box-shadow: 0 0 8px rgba(224, 90, 90, 0.6);
}

/* Responsive design：只切布局，不改尺寸 */
@media (max-width: 768px) {
  .game-header {
    grid-template-columns: 1fr;
    grid-template-areas:
      "title"
      "scores"
      "controls";
    gap: calc(var(--s) * 1.35);
  }

  .title-section {
    text-align: center;
  }

  .scores-section {
    justify-content: center;
  }

  /* 手机 2×2，两列均分，不再出现「一行 2 个 + 一行 1 个」的参差 */
  .controls-section {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>