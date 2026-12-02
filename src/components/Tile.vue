<template>
  <div
    class="tile"
    :class="[`tile-${tile.value}`, { 'tile-large': tile.value >= 1000 }]"
    :style="tileStyle"
  >
    <span class="tile-value">{{ tile.value }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Tile } from '@/types/game.types';
import { TILE_COLORS, TEXT_COLORS } from '@/utils/constants';

interface Props {
  tile: Tile;
}

const props = defineProps<Props>();

const tileStyle = computed(() => ({
  backgroundColor: TILE_COLORS[props.tile.value] || '#cdc1b4',
  color: TEXT_COLORS[props.tile.value] || '#776e65',
}));
</script>

<style scoped>
.tile {
  width: 100%;
  height: 100%;
  border-radius: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  /* 字号跟格子宽走（格子 = 1cqw 的容器）：42cqw ≈ 原 80px 格子里的 32px */
  font-size: 42cqw;
  transition: all 0.1s ease;
  user-select: none;
  position: absolute;
  top: 0;
  left: 0;
}

.tile-large {
  font-size: 30cqw;
}

.tile-value {
  display: block;
  text-align: center;
  line-height: 1;
}

</style>