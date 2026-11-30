// 2048 音效（Web Audio 合成，懒加载，首次用户手势自动解锁）
let ctx: AudioContext | null = null;

export function ensureCtx(): AudioContext | null {
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume();
  }
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, glideTo?: number) {
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, now + dur);
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export const sounds = {
  move() {
    tone(220, 0.07, 'sine', 0.05, 280);
  },
  merge() {
    tone(380, 0.12, 'triangle', 0.09, 620);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => {
      window.setTimeout(() => tone(f, 0.2, 'triangle', 0.09), i * 110);
    });
  },
  lose() {
    tone(300, 0.4, 'sawtooth', 0.07, 110);
  },
  undo() {
    tone(360, 0.1, 'sine', 0.06, 200);
  },
};
