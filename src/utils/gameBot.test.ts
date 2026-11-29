import { describe, it, expect } from 'vitest';
import { getBestMove, evaluateBoard } from './gameBot';
import { initializeBoard } from './gameHelpers';
import type { Board, Tile, TileValue } from '@/types/game.types';

function mk(value: TileValue, row: number, col: number): Tile {
  return { id: row * 4 + col, value, row, col };
}

function boardFrom(rows: Array<Array<TileValue | 0>>): Board {
  const board = initializeBoard();
  rows.forEach((row, r) => {
    row.forEach((value, c) => {
      if (value) board[r][c] = mk(value, r, c);
    });
  });
  return board;
}

describe('gameBot', () => {
  it('对可移动棋盘返回一个合法方向', () => {
    const board = initializeBoard();
    board[0][0] = mk(2, 0, 0);
    board[0][1] = mk(2, 0, 1);
    const dir = getBestMove(board, 2);
    expect(['up', 'down', 'left', 'right']).toContain(dir);
  });

  it('无路可走时返回 null', () => {
    // 填满且相邻无相同，无法移动
    const board: Board = [
      [mk(2, 0, 0), mk(4, 0, 1), mk(2, 0, 2), mk(4, 0, 3)],
      [mk(4, 1, 0), mk(2, 1, 1), mk(4, 1, 2), mk(2, 1, 3)],
      [mk(2, 2, 0), mk(4, 2, 1), mk(2, 2, 2), mk(4, 2, 3)],
      [mk(4, 3, 0), mk(2, 3, 1), mk(4, 3, 2), mk(2, 3, 3)],
    ];
    expect(getBestMove(board, 2)).toBeNull();
  });

  it('死局分数低于还有空格的局面', () => {
    const dead: Board = [
      [mk(2, 0, 0), mk(4, 0, 1), mk(2, 0, 2), mk(4, 0, 3)],
      [mk(4, 1, 0), mk(2, 1, 1), mk(4, 1, 2), mk(2, 1, 3)],
      [mk(2, 2, 0), mk(4, 2, 1), mk(2, 2, 2), mk(4, 2, 3)],
      [mk(4, 3, 0), mk(2, 3, 1), mk(4, 3, 2), mk(2, 3, 3)],
    ];
    const alive = dead.map((row) => row.slice());
    alive[3][3] = null;

    expect(evaluateBoard(alive)).toBeGreaterThan(evaluateBoard(dead));
  });

  it('最大块在角落的棋盘优于最大块在中间', () => {
    // 同一组方块，只把 1024 和角落的 32 换位置
    const cornered = boardFrom([
      [1024, 512, 256, 128],
      [8, 16, 32, 64],
      [2, 4, 8, 16],
      [0, 0, 0, 32],
    ]);
    const centered = boardFrom([
      [32, 512, 256, 128],
      [8, 16, 1024, 64],
      [2, 4, 8, 16],
      [0, 0, 0, 0],
    ]);

    expect(evaluateBoard(cornered)).toBeGreaterThan(evaluateBoard(centered));
  });

  it('倾向于走能保持堆角结构的走法', () => {
    // 大块在左下角，右侧空出来，向左/向下都是"守住角"
    const board = boardFrom([
      [0, 2, 4, 8],
      [0, 4, 8, 16],
      [0, 8, 16, 32],
      [1024, 512, 256, 128],
    ]);
    expect(['left', 'down']).toContain(getBestMove(board, { timeBudgetMs: 50 }));
  });
});
