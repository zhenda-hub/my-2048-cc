import { ref, reactive, computed } from 'vue';
import type { Board, Direction, GameState, GameStatus } from '@/types/game.types';
import {
  initializeGame,
  addRandomTile,
  moveBoard,
  checkGameOver,
  checkWin,
  getCurrentScore,
  getEmptyCells,
} from '@/utils/gameHelpers';
import { WIN_VALUE } from '@/utils/constants';
import { sounds } from '@/utils/sound';

interface Snapshot {
  board: Board;
  score: number;
  moves: number;
  lastMove: Direction | undefined;
  lastGeneratedTile: { row: number; col: number; value: number } | null;
  gameOver: boolean;
  won: boolean;
}

export function useGameState() {
  // Reactive game state
  const board = ref<Board>(initializeGame());
  const score = ref(0);
  const gameOver = ref(false);
  const won = ref(false);
  // 已经点过（或被机器人自动跳过）"继续游戏"，之后不再弹胜利框
  const winAcknowledged = ref(false);
  const moves = ref(0);
  const lastMove = ref<Direction>();
  const lastGeneratedTile = ref<{ row: number; col: number; value: number } | null>(null);

  // 撤回历史（最多保留 3 步）
  const MAX_UNDO = 3;
  const history = ref<Snapshot[]>([]);

  // Computed properties
  const gameStatus = computed<GameStatus>(() => {
    if (won.value) return 'won';
    if (gameOver.value) return 'lost';
    return 'playing';
  });

  const emptyCellsCount = computed(() => getEmptyCells(board.value).length);

  const highestTile = computed(() => {
    let max = 0;
    for (let row = 0; row < board.value.length; row++) {
      for (let col = 0; col < board.value[row].length; col++) {
        const tile = board.value[row][col];
        if (tile && tile.value > max) {
          max = tile.value;
        }
      }
    }
    return max;
  });

  const canUndo = computed(() => history.value.length > 0);
  const undoCount = computed(() => history.value.length);

  // Game actions
  function move(direction: Direction) {
    if (gameOver.value || won.value) return false;

    const result = moveBoard(board.value, direction);

    if (!result.changed) {
      return false;
    }

    // 移动生效前，把当前状态存入撤回历史（最多 3 步）
    pushHistory();
    // 音效：有合并播合并音，否则播移动音
    if (result.score > 0) sounds.merge();
    else sounds.move();

    board.value = result.board;
    score.value += result.score;
    moves.value++;
    lastMove.value = direction;

    // Check for win
    if (!won.value && !winAcknowledged.value && checkWin(board.value)) {
      won.value = true;
      sounds.win();
    }

    // Add new tile
    const addResult = addRandomTile(board.value);
    board.value = addResult.board;

    if (addResult.tile) {
      lastGeneratedTile.value = {
        row: addResult.tile.row,
        col: addResult.tile.col,
        value: addResult.tile.value,
      };
    }

    // Check for game over
    if (!gameOver.value && checkGameOver(board.value)) {
      gameOver.value = true;
      sounds.lose();
    }

    return true;
  }

  function restart() {
    board.value = initializeGame();
    score.value = 0;
    gameOver.value = false;
    won.value = false;
    winAcknowledged.value = false;
    moves.value = 0;
    lastMove.value = undefined;
    lastGeneratedTile.value = null;
    history.value = [];
  }

  /** 破 2048 之后继续玩：只清掉胜利状态，棋盘/分数/步数全部保留 */
  function continueAfterWin() {
    won.value = false;
    // 盘面上那个 2048 一直都在，不记住“已经继续过”的话每一步都会重新弹框
    winAcknowledged.value = true;
  }

  function resetGame() {
    restart();
  }

  function newGame() {
    restart();
  }

  function pushHistory() {
    const snapshot: Snapshot = {
      board: board.value.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
      score: score.value,
      moves: moves.value,
      lastMove: lastMove.value,
      lastGeneratedTile: lastGeneratedTile.value,
      gameOver: gameOver.value,
      won: won.value,
    };
    history.value.push(snapshot);
    if (history.value.length > MAX_UNDO) {
      history.value.shift();
    }
  }

  function undo() {
    const snapshot = history.value.pop();
    if (!snapshot) return false;
    board.value = snapshot.board;
    score.value = snapshot.score;
    moves.value = snapshot.moves;
    lastMove.value = snapshot.lastMove;
    lastGeneratedTile.value = snapshot.lastGeneratedTile;
    gameOver.value = snapshot.gameOver;
    won.value = snapshot.won;
    sounds.undo();
    return true;
  }

  // Keyboard event handler
  function handleKeydown(event: KeyboardEvent) {
    // Ctrl/Cmd + Z 撤回
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
      return;
    }

    if (gameOver.value && won.value) return;

    let direction: Direction | null = null;

    switch (event.key) {
      case 'ArrowUp':
        direction = 'up';
        break;
      case 'ArrowDown':
        direction = 'down';
        break;
      case 'ArrowLeft':
        direction = 'left';
        break;
      case 'ArrowRight':
        direction = 'right';
        break;
      default:
        return;
    }

    if (direction) {
      event.preventDefault();
      move(direction);
    }
  }

  // Initialize
  score.value = getCurrentScore(board.value);
  gameOver.value = checkGameOver(board.value);
  won.value = checkWin(board.value);

  return {
    // State
    board,
    score,
    gameOver,
    won,
    moves,
    lastMove,
    lastGeneratedTile,

    // Computed
    gameStatus,
    emptyCellsCount,
    highestTile,

    // Actions
    move,
    restart,
    continueAfterWin,
    resetGame,
    newGame,
    undo,
    handleKeydown,

    // Undo 状态
    canUndo,
    undoCount,
  };
}

export type GameStateAPI = ReturnType<typeof useGameState>;