import type { Board, Direction } from '@/types/game.types';
import { BOARD_SIZE } from './constants';

const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];

// ---------------------------------------------------------------------------
// 启发式权重
//
// 旧版的问题：空格按格累加（2.7/格）压过了其他项，而"最大块在角落"是一个
// 布尔量（在角 +11，离开角直接归零，中间地带没有梯度）。结果机器人反复用
// 角去换空格，再花上百步把角抢回来 —— 就是"走很多无用步"的来源。
//
// 现在这套量级来自成熟 2048 AI：
//   空格 + 可合并机会 = 生存信号；单调性保证大块沿一条边排成阶梯；
//   总和惩罚鼓励尽早合并（同样的质量集中成更少的块分数更高）。
// ---------------------------------------------------------------------------
const LOST_PENALTY = 200_000;
const W_EMPTY = 270;
const W_MERGES = 700;
const W_MONOTONICITY = 47;
const MONOTONICITY_POWER = 4;
const W_SUM = 11;
const SUM_POWER = 3.5;

// 概率剪枝与时间预算
const CPROB_THRESHOLD = 1e-4;
const DEFAULT_TIME_BUDGET_MS = 30;
const DEFAULT_MAX_DEPTH = 7;
const TIME_CHECK_INTERVAL = 1024;

const POW_SUM = new Float64Array(16);
const POW_MONO = new Float64Array(16);
for (let rank = 0; rank < 16; rank++) {
  POW_SUM[rank] = Math.pow(rank, SUM_POWER);
  POW_MONO[rank] = Math.pow(rank, MONOTONICITY_POWER);
}

// ---------------------------------------------------------------------------
// 行表
//
// 棋盘一行 4 格、每格是 2 的指数（1 = 2, 2 = 4, ...），正好塞进一个 16bit 数。
// 于是 65536 种行形态的「左移结果 / 右移结果 / 启发式分数」都能预计算，
// 搜索时每行只查一次表 —— 不再深拷贝棋盘、不再 rotateBoard、不再
// JSON.stringify 比较是否变化。
// ---------------------------------------------------------------------------
type PackedBoard = Uint16Array;

const NIBBLE_ALL = 1 << 16;

/** 把一行滑向低位（左移），返回打包后的一行 */
function slideTowardsLow(row: number): number {
  let out = 0;
  let write = 0;
  let pending = 0; // 等待合并的 rank

  for (let i = 0; i < 4; i++) {
    const rank = (row >> (4 * i)) & 15;
    if (rank === 0) continue;

    if (pending === rank) {
      out |= (rank + 1) << (4 * write++);
      pending = 0;
    } else {
      if (pending !== 0) out |= pending << (4 * write++);
      pending = rank;
    }
  }
  if (pending !== 0) out |= pending << (4 * write);

  return out;
}

/** 把一行滑向高位（右移），返回打包后的一行 */
function slideTowardsHigh(row: number): number {
  let out = 0;
  let write = 3;
  let pending = 0;

  for (let i = 3; i >= 0; i--) {
    const rank = (row >> (4 * i)) & 15;
    if (rank === 0) continue;

    if (pending === rank) {
      out |= (rank + 1) << (4 * write--);
      pending = 0;
    } else {
      if (pending !== 0) out |= pending << (4 * write--);
      pending = rank;
    }
  }
  if (pending !== 0) out |= pending << (4 * write);

  return out;
}

/** 单行的启发式分数 */
function scoreRow(row: number): number {
  const ranks = [(row >> 0) & 15, (row >> 4) & 15, (row >> 8) & 15, (row >> 12) & 15];

  let sum = 0;
  let empty = 0;
  let merges = 0;
  let prev = 0;
  let counter = 0;

  for (let i = 0; i < 4; i++) {
    const rank = ranks[i];
    sum += POW_SUM[rank];

    if (rank === 0) {
      empty++;
    } else {
      if (prev === rank) counter++;
      else if (counter > 0) {
        merges += 1 + counter;
        counter = 0;
      }
      prev = rank;
    }
  }
  if (counter > 0) merges += 1 + counter;

  // 两个方向各算一次单调性，取"更单调"的那个方向的惩罚 —— 保证朝同一侧堆
  let monoLow = 0;
  let monoHigh = 0;
  for (let i = 1; i < 4; i++) {
    const a = ranks[i - 1];
    const b = ranks[i];
    if (a > b) monoLow += POW_MONO[a] - POW_MONO[b];
    else monoHigh += POW_MONO[b] - POW_MONO[a];
  }

  return (
    LOST_PENALTY +
    W_EMPTY * empty +
    W_MERGES * merges -
    W_MONOTONICITY * Math.min(monoLow, monoHigh) -
    W_SUM * sum
  );
}

const ROW_LOW = new Uint16Array(NIBBLE_ALL);
const ROW_HIGH = new Uint16Array(NIBBLE_ALL);
const ROW_SCORE = new Float64Array(NIBBLE_ALL);
for (let row = 0; row < NIBBLE_ALL; row++) {
  ROW_LOW[row] = slideTowardsLow(row);
  ROW_HIGH[row] = slideTowardsHigh(row);
  ROW_SCORE[row] = scoreRow(row);
}

// ---------------------------------------------------------------------------
// 棋盘打包 / 变换
// ---------------------------------------------------------------------------
function rankOf(value: number): number {
  const rank = Math.round(Math.log2(value));
  return rank > 15 ? 15 : rank;
}

function toPacked(board: Board): PackedBoard {
  const packed = new Uint16Array(BOARD_SIZE);
  for (let r = 0; r < BOARD_SIZE; r++) {
    let row = 0;
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (cell) row |= rankOf(cell.value) << (4 * c);
    }
    packed[r] = row;
  }
  return packed;
}

/** t[c] 的第 r 个 nibble = board[r] 的第 c 个 nibble */
function transpose(board: PackedBoard): PackedBoard {
  const out = new Uint16Array(BOARD_SIZE);
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row = board[r];
    for (let c = 0; c < BOARD_SIZE; c++) {
      out[c] |= ((row >> (4 * c)) & 15) << (4 * r);
    }
  }
  return out;
}

function slideAll(board: PackedBoard, table: Uint16Array): PackedBoard | null {
  let changed = false;
  const out = new Uint16Array(BOARD_SIZE);
  for (let r = 0; r < BOARD_SIZE; r++) {
    const next = table[board[r]];
    out[r] = next;
    if (next !== board[r]) changed = true;
  }
  return changed ? out : null;
}

const MOVE: Record<Direction, (board: PackedBoard) => PackedBoard | null> = {
  left: (board) => slideAll(board, ROW_LOW),
  right: (board) => slideAll(board, ROW_HIGH),
  up: (board) => {
    const moved = slideAll(transpose(board), ROW_LOW);
    return moved ? transpose(moved) : null;
  },
  down: (board) => {
    const moved = slideAll(transpose(board), ROW_HIGH);
    return moved ? transpose(moved) : null;
  },
};

function evaluatePacked(board: PackedBoard): number {
  const t = transpose(board);
  return (
    ROW_SCORE[board[0]] +
    ROW_SCORE[board[1]] +
    ROW_SCORE[board[2]] +
    ROW_SCORE[board[3]] +
    ROW_SCORE[t[0]] +
    ROW_SCORE[t[1]] +
    ROW_SCORE[t[2]] +
    ROW_SCORE[t[3]]
  );
}

// ---------------------------------------------------------------------------
// expectimax：走子层取最大，刷块层取期望
// ---------------------------------------------------------------------------
const ABORT = Symbol('search-abort');

interface SearchContext {
  depthLimit: number;
  curDepth: number;
  cache: Map<string, number>;
  cacheDepth: Map<string, number>;
  deadline: number;
  nodes: number;
}

function boardKey(board: PackedBoard): string {
  return String.fromCharCode(board[0], board[1], board[2], board[3]);
}

/** 刷块层：对每个空格 × {2, 4} 求期望 */
function chanceNode(board: PackedBoard, cprob: number, ctx: SearchContext): number {
  if (cprob < CPROB_THRESHOLD || ctx.curDepth >= ctx.depthLimit) {
    return evaluatePacked(board);
  }

  const key = boardKey(board);
  const cachedDepth = ctx.cacheDepth.get(key);
  if (cachedDepth !== undefined && cachedDepth <= ctx.curDepth) {
    return ctx.cache.get(key)!;
  }

  if ((++ctx.nodes & (TIME_CHECK_INTERVAL - 1)) === 0 && performance.now() > ctx.deadline) {
    throw ABORT;
  }

  let open = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row = board[r];
    if ((row & 15) === 0) open++;
    if ((row & 0xf0) === 0) open++;
    if ((row & 0xf00) === 0) open++;
    if ((row & 0xf000) === 0) open++;
  }
  if (open === 0) return evaluatePacked(board);

  const childProb = cprob / open;
  let total = 0;

  for (let r = 0; r < BOARD_SIZE; r++) {
    const row = board[r];
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (((row >> (4 * c)) & 15) !== 0) continue;

      const withTwo = board.slice();
      withTwo[r] = row | (1 << (4 * c));
      total += 0.9 * moveNode(withTwo, childProb * 0.9, ctx);

      const withFour = board.slice();
      withFour[r] = row | (2 << (4 * c));
      total += 0.1 * moveNode(withFour, childProb * 0.1, ctx);
    }
  }

  const value = total / open;
  ctx.cache.set(key, value);
  ctx.cacheDepth.set(key, ctx.curDepth);
  return value;
}

/** 走子层：4 个方向取最大 */
function moveNode(board: PackedBoard, cprob: number, ctx: SearchContext): number {
  let best = 0; // 全方向都动不了 = 死局，给最低分
  ctx.curDepth++;
  for (const dir of DIRECTIONS) {
    const next = MOVE[dir](board);
    if (!next) continue;
    const value = chanceNode(next, cprob, ctx);
    if (value > best) best = value;
  }
  ctx.curDepth--;
  return best;
}

// ---------------------------------------------------------------------------
// 对外接口
// ---------------------------------------------------------------------------
export interface BotOptions {
  /** 走子层最大深度 */
  maxDepth?: number;
  /** 单步思考时间预算（毫秒） */
  timeBudgetMs?: number;
}

/**
 * 计算最佳移动方向；无法移动返回 null。
 *
 * 第二个参数兼容旧用法：传数字表示固定最大深度，传对象可配置时间预算。
 * 实际深度用迭代加深决定 —— 时间预算内能算多深算多深，超预算就用上一层的结果。
 */
export function getBestMove(board: Board, options: number | BotOptions = {}): Direction | null {
  const opts: BotOptions = typeof options === 'number' ? { maxDepth: options } : options;
  const maxDepth = Math.max(1, Math.min(9, opts.maxDepth ?? DEFAULT_MAX_DEPTH));
  const budget = opts.timeBudgetMs ?? DEFAULT_TIME_BUDGET_MS;
  const start = performance.now();

  const packed = toPacked(board);
  const candidates: Array<{ dir: Direction; board: PackedBoard }> = [];
  for (const dir of DIRECTIONS) {
    const next = MOVE[dir](packed);
    if (next) candidates.push({ dir, board: next });
  }
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0].dir;

  // 兜底结果：只按启发式挑一个
  let bestDir = candidates[0].dir;
  let bestValue = -Infinity;
  for (const candidate of candidates) {
    const value = evaluatePacked(candidate.board);
    if (value > bestValue) {
      bestValue = value;
      bestDir = candidate.dir;
    }
  }

  // 迭代加深：每层都完整算完才采纳；被时间预算打断就保留上一层结果
  for (let depth = 1; depth <= maxDepth; depth++) {
    const ctx: SearchContext = {
      depthLimit: depth,
      curDepth: 0,
      cache: new Map(),
      cacheDepth: new Map(),
      deadline: start + budget,
      nodes: 0,
    };

    let roundDir: Direction | null = null;
    let roundValue = -Infinity;
    try {
      for (const candidate of candidates) {
        const value = chanceNode(candidate.board, 1, ctx);
        if (value > roundValue) {
          roundValue = value;
          roundDir = candidate.dir;
        }
      }
    } catch (error) {
      if (error !== ABORT) throw error;
      break;
    }

    if (roundDir) bestDir = roundDir;
    // 剩下的时间不够再深一层，别再起一轮
    if (performance.now() - start > budget * 0.35) break;
  }

  return bestDir;
}

/** 仅供测试/调试：评估棋盘分数（越大越好） */
export function evaluateBoard(board: Board): number {
  return evaluatePacked(toPacked(board));
}
