<template>
  <div class="game-board">
    <div class="grid">
      <div
        v-for="row in BOARD_SIZE"
        :key="`row-${row}`"
        class="row"
      >
        <div
          v-for="col in BOARD_SIZE"
          :key="`cell-${row}-${col}`"
          class="cell"
          :class="{
            'new-tile': isNewTile(row - 1, col - 1),
            'merged-tile': isMergedTile(row - 1, col - 1)
          }"
        >
          <Tile
            v-if="board[row - 1][col - 1]"
            :tile="board[row - 1][col - 1]!"
            @click="handleTileClick(row - 1, col - 1)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Board } from '@/types/game.types';
import { BOARD_SIZE } from '@/utils/constants';
import Tile from './Tile.vue';

interface Props {
  board: Board;
  lastGeneratedTile?: { row: number; col: number; value: number } | null;
}

const props = defineProps<Props>();

const isNewTile = computed(() => (row: number, col: number) => {
  if (!props.lastGeneratedTile) return false;
  return row === props.lastGeneratedTile.row && col === props.lastGeneratedTile.col;
});

const isMergedTile = computed(() => (row: number, col: number) => {
  const tile = props.board[row][col];
  return tile?.mergedFrom !== undefined;
});

const handleTileClick = (row: number, col: number) => {
  const tile = props.board[row][col];
  if (tile) {
    console.log(`Tile clicked: ${tile.value} at (${row}, ${col})`);
    // You could add tile interaction logic here
  }
};
</script>

<style scoped>
.game-board {
  background-color: #bbada0;
  border-radius: 6px;
  padding: calc(var(--s) * 0.9);
  position: relative;
  /* 块级元素默认会被拉满容器，导致棋盘变成横向长条（右侧一条空褐色）；按内容收窄并居中 */
  width: min(100%, calc(var(--fs) * 17));
  margin: 0 auto;
  touch-action: none; /* Prevent scrolling on mobile */
}

.grid {
  display: flex;
  flex-direction: column;
  gap: calc(var(--s) * 0.9);
}

.row {
  display: flex;
  gap: calc(var(--s) * 0.9);
}

.cell {
  /* 格子大小完全由棋盘宽度决定：4 等分 + 正方形，无断点、无写死 px */
  flex: 1 1 0;
  min-width: 0;
  aspect-ratio: 1;
  container-type: inline-size;   /* 让 Tile 的 font-size 用 cqw 跟格子走 */
  background-color: rgba(238, 228, 218, 0.35);
  border-radius: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.cell.new-tile {
  animation: appear 0.2s ease;
}

.cell.merged-tile {
  animation: pop 0.2s ease;
}

@keyframes appear {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes pop {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

</style>