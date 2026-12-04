// 2048 背景音乐：程序化合成（无音频素材），与音效共用同一个 AudioContext
import { ensureCtx, getMusicBus } from './sound';

/** 在绝对时间点播放一个音（用于音乐调度，避免 setTimeout 抖动） */
function toneAt(freq: number, dur: number, type: OscillatorType, gain: number, at: number) {
  const c = ensureCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g);
  g.connect(getMusicBus() ?? c.destination);
  osc.start(at);
  osc.stop(at + dur + 0.03);
}

// 84 BPM 的八分音符；Cmaj7 → Am7 → Fmaj7 → G7，温和不抢戏
const STEP = 60 / 84 / 2;
const PROG = [
  { bass: 65.41, arp: [261.63, 329.63, 392.0, 493.88] }, // Cmaj7 (C2)
  { bass: 55.0, arp: [220.0, 261.63, 329.63, 392.0] },   // Am7 (A1)
  { bass: 87.31, arp: [174.61, 220.0, 261.63, 329.63] }, // Fmaj7 (F2)
  { bass: 98.0, arp: [196.0, 246.94, 293.66, 349.23] },  // G7 (G2)
];

const MUTE_KEY = '2048-muted';

let timer: number | null = null;
let step = 0;
let nextAt = 0;
let muted = false;

try {
  muted = localStorage.getItem(MUTE_KEY) === '1';
} catch {
  muted = false;
}

function tick() {
  const c = ensureCtx();
  if (!c) return;
  while (nextAt < c.currentTime + 0.3) {
    const bar = Math.floor(step / 8) % 4;
    const s = step % 8;
    const ch = PROG[bar];
    const at = Math.max(nextAt, c.currentTime + 0.01);

    if (s === 0 || s === 4) toneAt(ch.bass, 0.55, 'sine', 0.045, at);          // 低音
    toneAt(ch.arp[s % 4], 0.28, 'triangle', 0.018, at);                        // 琶音
    if (s === 6) toneAt(ch.arp[3] * 2, 0.2, 'sine', 0.01, at);                 // 点缀

    nextAt += STEP;
    step += 1;
  }
}

export const music = {
  /** 需要用户手势后才能启动（浏览器自动播放策略） */
  start() {
    if (muted || timer !== null) return;
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    nextAt = Math.max(nextAt, c.currentTime + 0.06);
    timer = window.setInterval(tick, 80);
  },
  stop() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  },
  get muted() {
    return muted;
  },
  setMuted(value: boolean) {
    muted = value;
    try {
      localStorage.setItem(MUTE_KEY, value ? '1' : '0');
    } catch {
      /* 隐私模式忽略 */
    }
    if (muted) music.stop();
  },
  toggle() {
    music.setMuted(!muted);
    return muted;
  },
  get playing() {
    return timer !== null;
  },
};

// 调试钩子：?debug=1 时可在控制台/CDP 里查音乐状态
if (typeof location !== 'undefined' && location.search.includes('debug')) {
  (window as unknown as { __music?: unknown }).__music = music;
}
