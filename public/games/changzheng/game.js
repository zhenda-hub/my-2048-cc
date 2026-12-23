/* ============================================================
   长征 · 二万五千里  —— 3D 跑酷
   史实锚点：
     · 全程 25,000 里 = 12,500 公里，368 天，纵横 11 省（中央红军 1934.10—1935.10）
     · 平均行军 ~68 里/日（34 公里/日）
     · 峰值 240 里/日（红四团飞夺泸定桥，1935.5.29，一昼夜 240 里）
   ============================================================ */
import * as THREE from 'three';

/* ---------------- 常量 ---------------- */
const LI_TOTAL = 25000;          // 里
const KM_PER_LI = 0.5;           // 1 里 = 0.5 公里
const DAYS = 368;                // 中央红军长征天数
const LI_PER_DAY_AVG = LI_TOTAL / DAYS;        // 67.93 里/日
const SPEED_MAX = 240;           // 里/日（史实峰值）
const BASE_SECONDS = 420;        // 常行军走完全程的游戏时长
const LI_PER_SEC = LI_TOTAL / BASE_SECONDS;    // 59.52 里/秒
const M_PER_LI = 0.2352;                       // 世界米 : 里（全程 5880 米视觉路程）
const WORLD_SPEED = 14;                        // pace=1 时的视觉速度 m/s
const LANE_W = 2.6;
const LANES = [-LANE_W, 0, LANE_W];
const ROAD_W = 9.6;

/* ---------------- 里程碑（史实） ---------------- */
const MILESTONES = [
  { li: 0,     date: '1934.10.10', name: '于都出发',   sub: '中央红军 8.6 万人夜渡于都河，踏上远征路。' },
  { li: 2160, date: '1934.11.27', name: '湘江战役',   sub: '血战五昼夜，突破第四道封锁线，红军锐减至 3 万余人。' },
  { li: 3300, date: '1934.12.12', name: '通道转兵',   sub: '放弃北上湘西，改向贵州，从重兵合围的口袋里钻了出来。' },
  { li: 5430, date: '1935.01.15', name: '遵义会议',   sub: '确立毛泽东的领导地位，队伍重新有了方向。' },
  { li: 6530, date: '1935.02',    name: '四渡赤水',   sub: '三个多月往返穿插，把几十万追兵拖在川黔山间。' },
  { li: 13330, date: '1935.05.03', name: '巧渡金沙江', sub: '皎平渡七条小船，七日七夜渡过全军。' },
  { li: 14880, date: '1935.05.25', name: '强渡大渡河', sub: '安顺场 17 勇士乘一条小船，冲上对岸。' },
  { li: 15120, date: '1935.05.29', name: '飞夺泸定桥', sub: '红四团一昼夜强行军 240 里，22 勇士攀铁索夺桥。' },   // 14880 → 15120 = 240 里，史实原文，1:1 不缩放
  { li: 15800, date: '1935.06.12', name: '翻越夹金山', sub: '海拔 4000 余米的第一座大雪山，缺氧、严寒、风暴。' },
  { li: 19150, date: '1935.08',    name: '过草地',     sub: '松潘草地泥沼无边，七天七夜，草根皮带充饥。' },
  { li: 22910, date: '1935.09.17', name: '突破腊子口', sub: '天险腊子口，攀崖从背后突击，一夜破关。' },
  { li: 25000, date: '1935.10.19', name: '吴起镇',     sub: '中央红军到达陕北，纵横 11 省，行程二万五千里 —— 长征在这里算走完了。整整一年后，红一、二、四方面军才在会宁、将台堡会师。' },
];

/* ---------------- 地貌分区（随行军推进换景） ----------------
   每个分区必须在对应门楼那一刻切开，否则会出现「门楼写着巧渡金沙江、窗外还是赤水的赭黄」；
   li 一律取自 MILESTONES（?debug=1 会逐条校验）。唯一例外：陕北黄土 24200，它没有门楼
   （腊子口之后 290 里进入陕北，再跑 800 里到吴起镇），太晚切就没有黄土可看了。 */
const ZONES = [
  { li: 0,     name: '湘赣边',   sky: ['#dcdcc6', '#bcc2ab'], ground: '#7f8762', road: '#b6ac86', fog: '#ccd0b9', mtn: ['#3c4a3a', '#56634b', '#7f8a6c'], weather: 'rain',  mtnH: [1.0, 0.82, 0.62] , obA: '#8a8f7a', obB: '#6b5a3a', tree: '#3f5a3a', grass: '#4d5a34'},
  { li: 2160, name: '湘江',     sky: ['#d6d4c4', '#b3b8ac'], ground: '#6f7758', road: '#ada382', fog: '#c3c7b4', mtn: ['#333c33', '#4b5544', '#707a62'], weather: 'rain',  mtnH: [0.9, 0.8, 0.66] , obA: '#7d8375', obB: '#5f5136', tree: '#354b33', grass: '#48542f'},
  { li: 3300, name: '黔北赤水', sky: ['#e6dcc0', '#c9bda0'], ground: '#8b8262', road: '#bfb28c', fog: '#d6cbae', mtn: ['#4a4234', '#635a44', '#8b8262'], weather: 'none',  mtnH: [1.0, 0.9, 0.7] , obA: '#9c907a', obB: '#6b5334', tree: '#4a5c38', grass: '#5a5f36'},
  { li: 13330, name: '金沙江',   sky: ['#d3d8d4', '#aebbb8'], ground: '#6c7a70', road: '#a8a894', fog: '#bfcac4', mtn: ['#3a4744', '#4f605c', '#74867f'], weather: 'none',  mtnH: [1.15, 0.95, 0.7] , obA: '#8b938c', obB: '#5b5540', tree: '#38513f', grass: '#46553b'},
  { li: 14880, name: '大渡河',   sky: ['#cfd2ca', '#a7aca4'], ground: '#5f6357', road: '#9d9c8c', fog: '#b6bbb2', mtn: ['#2f3733', '#454e46', '#6b7367'], weather: 'none',  mtnH: [1.25, 1.05, 0.75] , obA: '#84867c', obB: '#514b38', tree: '#2f4536', grass: '#3f4a34'},
  { li: 15800, name: '夹金山',   sky: ['#e9eef2', '#c4ced8'], ground: '#dfe4e8', road: '#d3d7d8', fog: '#e0e7ed', mtn: ['#9aa6b4', '#b3bec9', '#cfd8df'], weather: 'snow',  mtnH: [1.3, 1.1, 0.85] , obA: '#dfe6ea', obB: '#8a8478', tree: '#2f4a3c', grass: '#c8d2d4'},
  { li: 19150, name: '松潘草地', sky: ['#d8dcc8', '#b6bda8'], ground: '#77804f', road: '#9d9c74', fog: '#c6ccb4', mtn: ['#5a6350', '#737c5e', '#98a07c'], weather: 'none',  mtnH: [0.7, 0.55, 0.4] , obA: '#7e8465', obB: '#4b4632', tree: '#4a5a34', grass: '#5e6b3a'},
  { li: 22910, name: '腊子口',   sky: ['#d2cdbf', '#a9a496'], ground: '#6a6558', road: '#a09c8a', fog: '#b8b3a6', mtn: ['#3b3830', '#524e42', '#767162'], weather: 'none',  mtnH: [1.35, 1.1, 0.8] , obA: '#8a857a', obB: '#4a4436', tree: '#33452f', grass: '#42472f'},
  { li: 24200, name: '陕北黄土', sky: ['#e8d9b6', '#cdb994'], ground: '#b39a6e', road: '#c9b58c', fog: '#ddcba6', mtn: ['#8a6f4a', '#a4885e', '#c0a377'], weather: 'none',  mtnH: [0.95, 0.8, 0.6] , obA: '#b6a179', obB: '#7a6440', tree: '#5a6a3c', grass: '#8a7c48'},
];

/* ---------------- 道具分级 ----------------
   初级：常见，微增益        中级：少一些，实用增益        高级：稀有，强力增益 */
const PICKS = {
  star: { tier: 1, weight: 520, name: '红星' },
  horn: { tier: 2, weight: 210, name: '军号' },
  shoe: { tier: 2, weight: 90, name: '草鞋' },
  hat: { tier: 3, weight: 60, name: '斗笠' },
};
// 光环颜色 = 道具身份；光环大小 = 稀有度（tier.halo）。原来三件全是金色，远景糊成一团黄。
const PICK_HALO = { star: 0xff5a3c, shoe: 0x8fd45a, horn: 0xff9a3c, hat: 0xcfe8b0 };

const TIERS = {
  1: { label: '初级', color: 0xd8b98a, halo: 1.7, op: 0.30 },
  2: { label: '中级', color: 0xe8b93c, halo: 2.3, op: 0.42 },   // 光环上色后不用那么浓，太浓会把道具本身糊掉
  3: { label: '高级', color: 0xffd25a, halo: 3.0, op: 0.58 },
};
const PICK_KEYS = Object.keys(PICKS);
const PICK_TOTAL = PICK_KEYS.reduce((a, k) => a + PICKS[k].weight, 0);
function rollPick() {
  let r = Math.random() * PICK_TOTAL;
  for (const k of PICK_KEYS) { r -= PICKS[k].weight; if (r <= 0) return k; }
  return 'star';
}

/* ---------------- 状态 ---------------- */
const S = {
  running: false, over: false, paused: false, t: 0,
  li: 0, pace: 1,
  lane: 1, x: 0, xRoad: 0, y: 0, vy: 0, slide: 0, jumpGrace: 0, jumpBuffer: 0, slideBuffer: 0,
  streak: 0, stars: 0, maxSpeed: 0, dodged: 0, shoeT: 0, hornT: 0, hat: false, arrived: false, tierGot: [0, 0, 0],
  mileIdx: 0, best: 0,
};
const KEY = { left: false, right: false, jump: false, down: false };
const Q = new URLSearchParams(location.search);
const CAM_Z = parseFloat(Q.get('cam')) || 8.9;   // 基准机位距离（?cam=5 拉近看模型，调试）
let camDist = CAM_Z, camFov = 57, camLookZ = -30;  // 由 fitCamera() 按屏幕比例算

/* 竖屏适配：fov 是竖直的，画面越窄水平视野越小，会把外侧车道切出画外。
   做法是把机位整体后退（等比放大取景），并小幅加宽视角，
   保证玩家所在平面至少能看见 ±3.3 米（三条车道 ±2.6 米 + 余量）。 */
const CAM_HALF_W = 3.7;   // 玩家所在平面必须看见的半宽（三条车道 ±2.6 米 + 余量）
const CAM_FOV_CAP = 70;   // 视角上限，超过就变鱼眼
function fitCamera() {
  const a = Math.max(0.35, innerWidth / innerHeight);
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const tanCap = Math.tan(CAM_FOV_CAP * D2R / 2);
  // ① 优先加宽视角；② 视角到顶还不够宽，才后退机位（角色不至于缩太小）
  let k = 1;
  if (tanCap * a * CAM_Z < CAM_HALF_W) k = CAM_HALF_W / (tanCap * a * CAM_Z);
  const vFov = k > 1 ? CAM_FOV_CAP : 2 * Math.atan(CAM_HALF_W / (a * CAM_Z)) * R2D;
  camDist = CAM_Z * k;
  camLookZ = -30 * k;
  camFov = Math.max(57, vFov);
  camera.aspect = a;
  camera.updateProjectionMatrix();
}

/* ---------------- 音效（WebAudio 合成，无外部资源） ---------------- */
const Audio_ = (() => {
  let ctx = null, master = null, sfx = null, on = true;
  const init = () => {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { on = false; return; }
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // 音效单独一条总线：以前音效直连 master（增益 1），音乐只经 music（0.15），所以音乐总是被盖住
    sfx = ctx.createGain(); sfx.gain.value = 0.5; sfx.connect(master);   // 音效是瞬态，听感比同电平的音乐响，这里压一档
  };
  const wake = () => { if (ctx && ctx.state === 'suspended') ctx.resume(); };
  const tone = (f, dur, type = 'sine', g = 0.3, slideTo = 0) => {
    if (!on || !ctx) return;
    wake();
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gn.gain.setValueAtTime(g, ctx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + dur);
    o.connect(gn); gn.connect(sfx); o.start(); o.stop(ctx.currentTime + dur + 0.02);
  };
  const noise = (dur, g = 0.25, freq = 900, freqTo = 0) => {
    if (!on || !ctx) return;
    wake();
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, ctx.currentTime + dur);
    const gn = ctx.createGain(); gn.gain.value = g;
    src.connect(f); f.connect(gn); gn.connect(sfx); src.start();
  };
  /* ---------- 背景乐：程序化行军曲（简约版） ----------
     112 BPM 起，随 pace 最高提速到 178；一拍两小步（八分音符 = 一步）
     8 小节一轮：前 4 小节主题、后 4 小节上行变奏
     只有四件乐器：底鼓 + 军鼓（行军节奏）、一小节两下根音低音、单线方波旋律。
     不加定音鼓 / 衬底 / 滚奏 / 齐奏 —— 层次越多越糊，简约版只留骨架 */
  let music = null, bgmTimer = null, bgmStep = 0, bgmNext = 0, bgmBpm = 112, bgmOn = false;
  const NOTE = {
    D2: 73.42, A2: 110, B2: 123.47, E3: 164.81, Fs3: 185,
    A4: 440, B4: 493.88, D5: 587.33, E5: 659.25, Fs5: 739.99, A5: 880,
  };
  /* 8 小节 × 8 步；A 徵调式（A B D E F#）。旋律留了大量 null（休止），不填满 */
  const PHRASES = [
    ['D5', 'D5', null, null, 'E5', null, 'D5', null],      // 1 主题：号角动机
    [null, 'A4', null, 'B4', 'D5', null, null, null],      // 2 落句
    ['D5', 'D5', null, null, 'E5', null, 'Fs5', null],     // 3 主题重复（换尾）
    [null, 'D5', null, 'B4', 'A4', null, null, null],      // 4 落主音
    ['E5', null, 'E5', null, 'A5', null, 'Fs5', null],     // 5 上行变奏
    ['D5', null, 'E5', null, 'Fs5', null, 'A5', null],     // 6 继续上行
    ['A5', null, 'Fs5', 'E5', null, 'D5', null, 'B4'],     // 7 高潮
    ['A4', null, null, null, 'D5', null, null, null],      // 8 收束
  ];
  const BASS_ROOTS = ['D2', 'D2', 'A2', 'A2', 'B2', 'B2', 'D2', 'A2'];
  const BASS_FIFTH = { D2: 'A2', A2: 'E3', B2: 'Fs3' };
  const STEPS_PER_BAR = 8;

  const musicInit = () => {
    init();
    if (!ctx || music) return !!music;
    music = ctx.createGain(); music.gain.value = 0; music.connect(master);
    return true;
  };
  const mKick = (t, soft) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(soft ? 90 : 122, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.13);
    g.gain.setValueAtTime(soft ? 0.22 : 0.38, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    o.connect(g); g.connect(music); o.start(t); o.stop(t + 0.26);
  };
  const mSnare = (t, soft) => {
    const len = Math.floor(ctx.sampleRate * 0.07);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.value = soft ? 0.09 : 0.17;
    src.connect(f); f.connect(g); g.connect(music); src.start(t);
  };
  const mBass = (t, n, dur) => {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(NOTE[n], t);
    f.type = 'lowpass'; f.frequency.setValueAtTime(480, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + dur + 0.03);
  };
  const mLead = (t, n, dur) => {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(NOTE[n], t);
    f.type = 'lowpass'; f.frequency.setValueAtTime(2300, t); f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.095, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + dur + 0.03);
  };

  const schedule = () => {
    if (!bgmOn || !ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const stepDur = 60 / bgmBpm / 2;          // 八分音符
    if (bgmNext < ctx.currentTime - 0.1) bgmNext = ctx.currentTime + 0.05;  // 掉帧后对齐，别补一串
    while (bgmNext < ctx.currentTime + 0.2) {
      const s = bgmStep % STEPS_PER_BAR;
      const bar = Math.floor(bgmStep / STEPS_PER_BAR) % PHRASES.length;
      const n = PHRASES[bar][s];
      const root = BASS_ROOTS[bar];
      if (s === 0 || s === 4) mKick(bgmNext, s === 4);      // 底鼓 1、3 拍
      if (s === 2 || s === 6) mSnare(bgmNext, s === 6);     // 军鼓 2、4 拍
      if (s === 0) mBass(bgmNext, root, stepDur * 3.2);     // 低音一小节两下
      if (s === 4) mBass(bgmNext, BASS_FIFTH[root], stepDur * 2.4);
      if (n) mLead(bgmNext, n, stepDur * 1.1);              // 单线旋律
      bgmNext += stepDur;
      bgmStep++;
    }
  };

  return {
    init,
    on: () => { on = true; init(); },
    bgmStart() {
      if (!musicInit() || bgmOn) return;
      bgmOn = true; bgmStep = 0; bgmNext = ctx.currentTime + 0.08;
      music.gain.cancelScheduledValues(ctx.currentTime);
      music.gain.setValueAtTime(0.0001, ctx.currentTime);
      music.gain.linearRampToValueAtTime(0.45, ctx.currentTime + 1.4);
      bgmTimer = setInterval(schedule, 25);
    },
    bgmStop(fade = 0.5) {
      if (!bgmOn) return;
      bgmOn = false;
      clearInterval(bgmTimer); bgmTimer = null;
      if (music && ctx) {
        music.gain.cancelScheduledValues(ctx.currentTime);
        music.gain.setValueAtTime(music.gain.value, ctx.currentTime);
        music.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + fade);
      }
    },
    bgmTempo(pace) { bgmBpm = 112 + Math.min(66, Math.max(0, (pace - 1) * 26)); },
    bgmState() {
      return {
        on: bgmOn, step: bgmStep, bpm: Math.round(bgmBpm),
        phrases: PHRASES.length,
        loopSec: +(PHRASES.length * STEPS_PER_BAR * (60 / bgmBpm / 2)).toFixed(1),
        // 音名拼错（如 'F#5' 而表里是 'Fs5'）会让 NOTE[n] 变 undefined，
        // 然后 setValueAtTime(undefined) 抛 non-finite，整个调度循环每 tick 断一次 → 听不见旋律
        badNotes: [...new Set([].concat(...PHRASES).filter((n) => n && !(n in NOTE)))],
      };
    },
    star() { init(); tone(1180, 0.14, 'triangle', 0.26); setTimeout(() => tone(1560, 0.16, 'triangle', 0.16), 55); },
    hit() { init(); noise(0.32, 0.5, 260); tone(120, 0.3, 'sawtooth', 0.22, 60); },
    jump() { init(); tone(420, 0.12, 'square', 0.1, 620); },
    // 切道：原来的带通噪声 + 下滑三角波，听着更好，别改
    lane() { init(); noise(0.1, 0.12, 1500); tone(560, 0.09, 'triangle', 0.07, 300); },
    // 滑铲：亮→暗的带通扫频“擦地”（高频起手，和跳跃的开头一样抢耳），
    // 替掉原来 0.3 秒闷鼻音正弦 + 中频噪声
    slide() { init(); noise(0.24, 0.16, 3400, 460); tone(660, 0.2, 'triangle', 0.07, 210); },
    charge() { init(); [392, 523, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.13), i * 75)); },
    mile() { init(); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.42, 'triangle', 0.16), i * 130)); },
    end() { init(); [392, 523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.9, 'triangle', 0.15), i * 180)); },
    mute(v) { on = !v; if (master) master.gain.value = v ? 0 : 0.5; },
  };
})();

/* ---------------- 画布纹理工厂 ---------------- */
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/* 路：横断面渐变（中间亮两侧暗）+ 石板 + 砂砾 */
function roadTexture() {
  const [c, g] = cv(160, 512);
  g.fillStyle = '#d2d0ca'; g.fillRect(0, 0, 160, 512);
  for (let y = 0; y < 512; y += 4) {
    for (let x = 0; x < 160; x += 4) {
      const v = hash(x * 3.1 + y * 7.7);
      g.fillStyle = `rgba(${v > .5 ? 255 : 40},${v > .5 ? 250 : 36},${v > .5 ? 230 : 30},0.05)`;
      g.fillRect(x, y, 4, 4);
    }
  }
  for (let i = 0; i < 190; i++) {
    const x = hash(i * 2.3) * 160, y = hash(i * 5.7) * 512, r = 2 + hash(i * 9.1) * 7;
    g.fillStyle = `rgba(60,52,40,${0.03 + hash(i * 3.3) * 0.09})`;
    g.beginPath(); g.ellipse(x, y, r, r * 0.6, hash(i) * 3, 0, 7); g.fill();
  }
  // 石板纹
  g.strokeStyle = 'rgba(48,40,30,0.16)'; g.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const y = hash(i * 1.7) * 512, w = 30 + hash(i * 4.1) * 90, x = hash(i * 7.9) * 120 - 20;
    g.beginPath(); g.rect(x, y, w, 12 + hash(i * 2.2) * 16); g.stroke();
  }
  // 车辙 / 踩踏痕
  [0.28, 0.72].forEach((u) => {
    const rg = g.createLinearGradient((u - 0.14) * 160, 0, (u + 0.14) * 160, 0);
    rg.addColorStop(0, 'rgba(60,50,36,0)'); rg.addColorStop(0.5, 'rgba(60,50,36,0.14)'); rg.addColorStop(1, 'rgba(60,50,36,0)');
    g.fillStyle = rg; g.fillRect((u - 0.16) * 160, 0, 0.32 * 160, 512);
  });
  // 两侧暗边（版画黑线）
  const grd = g.createLinearGradient(0, 0, 160, 0);
  grd.addColorStop(0, 'rgba(30,24,16,0.72)'); grd.addColorStop(0.09, 'rgba(30,24,16,0.06)');
  grd.addColorStop(0.5, 'rgba(255,250,232,0.10)');
  grd.addColorStop(0.91, 'rgba(30,24,16,0.06)'); grd.addColorStop(1, 'rgba(30,24,16,0.72)');
  g.fillStyle = grd; g.fillRect(0, 0, 160, 512);
  return tex(c, 1, 1);
}

/* 山脉剪影：用 2π 整数倍频率叠加，横向平铺天然无缝 */
function mountainTexture(seed, colors) {
  const W = 1200, H = 420;
  const [c, g] = cv(W, H);
  const ph = (i) => hash(seed * 31.7 + i * 7.3) * 6.283;
  const ridgePath = (amp, base, ks, ps) => {
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) {
      const t = x / W;
      let h = 0.5;
      for (let i = 0; i < ks.length; i++) h += ps[i] * Math.sin(2 * Math.PI * ks[i] * t + ph(i + 1));
      const y = H * (base - amp * Math.max(0, h));
      g.lineTo(x, y);
    }
    g.lineTo(W, H); g.closePath();
    return g;
  };
  // 三层：近→远，越高越淡
  ridgePath(0.62, 0.96, [2, 5, 9, 17], [0.26, 0.13, 0.06, 0.03]);
  g.fillStyle = colors[0]; g.fill();
  ridgePath(0.52, 0.88, [3, 7, 13, 27], [0.24, 0.12, 0.06, 0.03]);
  g.fillStyle = colors[1]; g.fill();
  ridgePath(0.40, 0.76, [2, 8, 19], [0.22, 0.10, 0.05]);
  g.fillStyle = colors[2]; g.fill();
  // 山脚霞气
  const hz = g.createLinearGradient(0, H * 0.55, 0, H);
  hz.addColorStop(0, 'rgba(255,252,242,0)');
  hz.addColorStop(1, 'rgba(255,252,242,0.55)');
  g.fillStyle = hz; g.fillRect(0, H * 0.55, W, H * 0.45);
  // 墨笔皴擦（裁到山体内，避免天空里飘黑线）
  g.save();
  g.beginPath(); g.moveTo(0, H * 0.94);
  for (let x = 0; x <= W; x += 8) {
    const t = x / W; let h = 0.5;
    const ks = [2, 8, 19], ps = [0.22, 0.10, 0.05];
    for (let i = 0; i < ks.length; i++) h += ps[i] * Math.sin(2 * Math.PI * ks[i] * t + ph(i + 1));
    g.lineTo(x, H * (0.76 - 0.40 * Math.max(0, h)));
  }
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.clip();
  for (let i = 0; i < 70; i++) {
    const x = hash(seed + i * 3.1) * W, y = H * (0.5 + hash(seed + i * 5.9) * 0.45);
    g.strokeStyle = `rgba(28,24,16,${0.04 + hash(i + seed) * 0.07})`;
    g.lineWidth = 1 + hash(i * 2.2) * 2.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 24 + hash(i * 4.4) * 60, y - 10 - hash(i * 6.6) * 16); g.stroke();
  }
  g.restore();
  return tex(c, 1, 1);
}

function skyTexture(top, bottom) {
  const [c, g] = cv(8, 256);
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, top); grd.addColorStop(1, bottom);
  g.fillStyle = grd; g.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function blobTexture() {
  const [c, g] = cv(128, 128);
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}

// 坑口贴图。路面是不透明平面，挖到 y<0 的坑壁肉眼根本看不见（已被路面挡住），
// 所以"深度感"只能靠贴图本身：中心死黑 + 渐变到土黄 + 外缘随机啃缺。
function pitTexture() {
  const N = 256, R0 = N / 2, [c, g] = cv(N, N);
  const grd = g.createRadialGradient(R0, R0, 0, R0, R0, R0);
  grd.addColorStop(0.00, '#0a0805');
  grd.addColorStop(0.46, '#130f09');
  grd.addColorStop(0.64, '#2b2013');
  grd.addColorStop(0.80, '#5a4830');
  grd.addColorStop(1.00, '#6f5b3e');
  g.fillStyle = grd; g.beginPath(); g.arc(R0, R0, R0, 0, 7); g.fill();
  g.globalCompositeOperation = 'destination-out';           // 外缘啃掉，别是完美圆
  for (let i = 0; i < 110; i++) {
    const a = Math.random() * 7, rr = R0 * (0.84 + Math.random() * 0.2);
    g.beginPath(); g.arc(R0 + Math.cos(a) * rr, R0 + Math.sin(a) * rr, 2 + Math.random() * 8, 0, 7); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  return new THREE.CanvasTexture(c);
}

function starTex() {
  const [c, g] = cv(128, 128);
  g.translate(64, 64);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 56;
    i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fillStyle = '#c2342a'; g.fill();
  g.strokeStyle = '#2b1f14'; g.lineWidth = 5; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 匾额只画框架，不画字：字由 DOM 层（#gateLabels）覆盖，canvas 里的像素文字浏览器翻译不到
function bannerTexture() {
  const [c, g] = cv(512, 140);
  g.fillStyle = '#efe4c8'; g.fillRect(0, 0, 512, 140);
  g.strokeStyle = '#2b1f14'; g.lineWidth = 7; g.strokeRect(6, 6, 500, 128);
  g.fillStyle = '#a8261f'; g.fillRect(14, 14, 484, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function flagTexture() {
  const [c, g] = cv(256, 160);
  g.fillStyle = '#a8261f'; g.fillRect(0, 0, 256, 160);
  g.save(); g.translate(64, 80); g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 16 : 38;
    i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath(); g.fillStyle = '#e7b93f'; g.fill(); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = { road: roadTexture(), blob: blobTexture(), star: starTex(), flag: flagTexture(), pit: pitTexture() };

/* ---------------- 渲染器 / 场景 ---------------- */
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const FOG_NEAR = 62, FOG_FAR = 335;
scene.fog = new THREE.Fog(0xccd0b9, FOG_NEAR, FOG_FAR);
scene.background = new THREE.Color(0xccd0b9);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0, 5.0, 9.2);
fitCamera();   // 必须在 camera 创建之后（竖屏放宽取景）

/* 光照：三阶卡通 */
function toonGrad() {
  const d = new Uint8Array([80, 80, 150, 150, 235, 235]);
  const t = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
const GRAD = toonGrad();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x241d16, side: THREE.BackSide });
const outline = (mesh, k = 1.07) => {
  const o = new THREE.Mesh(mesh.geometry, OUTLINE);
  o.scale.setScalar(k); mesh.add(o); return mesh;
};

const hemi = new THREE.HemisphereLight(0xfff3d0, 0x6a6a4a, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0cf, 1.35);
sun.position.set(-40, 60, 30); scene.add(sun);
const rim = new THREE.DirectionalLight(0xffd9a0, 0.5);
rim.position.set(30, 20, -60); scene.add(rim);

/* ---------------- 天空 / 远山 / 云 / 日轮 ---------------- */
const skyMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(2600, 1000),
  new THREE.MeshBasicMaterial({ map: skyTexture('#dcdcc6', '#bcc2ab'), depthWrite: false, fog: false })
);
skyMesh.position.set(0, 240, -980); scene.add(skyMesh);

const siku = new THREE.Mesh(
  new THREE.CircleGeometry(58, 48),
  new THREE.MeshBasicMaterial({ color: 0xc2342a, transparent: true, opacity: 0.5, depthWrite: false, fog: false })
);
siku.position.set(-210, 190, -940); scene.add(siku);
const sikuRing = new THREE.Mesh(
  new THREE.RingGeometry(58, 66, 48),
  new THREE.MeshBasicMaterial({ color: 0x8f2a22, transparent: true, opacity: 0.25, depthWrite: false, fog: false })
);
sikuRing.position.copy(siku.position); scene.add(sikuRing);

const clouds = [];
for (let i = 0; i < 7; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(300 + i * 40, 60 + i * 8),
    new THREE.MeshBasicMaterial({ color: 0xf6efd8, transparent: true, opacity: 0.22, depthWrite: false, map: TEX.blob, fog: false }));
  m.position.set(-500 + i * 260, 150 + (i % 3) * 55, -880 - i * 10);
  clouds.push(m); scene.add(m);
}

const mountains = [];
[-1, -2, -3].forEach((k, i) => {
  const zone = ZONES[0];
  const t = mountainTexture(i + 3.1, zone.mtn);
  t.repeat.set(3, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1900, 320),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.96 - i * 0.17, fog: false }));
  m.position.set(0, 92 - i * 10, -430 - i * 190);
  m.userData = { idx: i, tex: t, layer: i };
  mountains.push(m); scene.add(m);
});

/* 地平线霞气：让地面与远山自然交融 */
const hazeTex = (() => {
  const [c, g] = cv(8, 128);
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,250,238,0.95)');
  grd.addColorStop(1, 'rgba(255,250,238,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 8, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const haze = new THREE.Mesh(new THREE.PlaneGeometry(2400, 46),
  new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
haze.position.set(0, 14, -395); scene.add(haze);

/* ---------------- 地面 ---------------- */
function groundTexture() {
  const [c, g] = cv(256, 256);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const x = hash(i * 1.1) * 256, y = hash(i * 3.7) * 256, r = 1 + hash(i * 5.3) * 8;
    g.fillStyle = `rgba(60,50,36,${0.02 + hash(i * 7.1) * 0.06})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 2.9) * 256, y = hash(i * 6.1) * 256;
    g.strokeStyle = `rgba(40,44,30,${0.04 + hash(i) * 0.07})`; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + hash(i * 4) * 5, y - 4 - hash(i * 8) * 7); g.stroke();
  }
  return tex(c, 60, 60);
}
const groundMat = new THREE.MeshBasicMaterial({ map: groundTexture(), color: 0x7f8762 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2000), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.7, -700); scene.add(ground);

/* ---------------- 路 ---------------- */
const ROWS = 226, STEP = 1.9, ROW_START = -16;
const roadGeo = new THREE.BufferGeometry();
const roadPos = new Float32Array(ROWS * 2 * 3);
const roadUV = new Float32Array(ROWS * 2 * 2);
const roadIdx = [];
for (let i = 0; i < ROWS - 1; i++) {
  const a = i * 2, b = i * 2 + 1, c2 = i * 2 + 2, d = i * 2 + 3;
  roadIdx.push(a, b, c2, b, d, c2);
}
for (let i = 0; i < ROWS; i++) {
  roadUV[i * 4 + 0] = 0; roadUV[i * 4 + 1] = i * STEP / 16;
  roadUV[i * 4 + 2] = 1; roadUV[i * 4 + 3] = i * STEP / 16;
}
roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPos, 3));
roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUV, 2));
roadGeo.setIndex(roadIdx);
const roadMaterial = new THREE.MeshBasicMaterial({ map: TEX.road, color: 0xb6ac86, side: THREE.DoubleSide });
const road = new THREE.Mesh(roadGeo, roadMaterial);
road.frustumCulled = false;
scene.add(road);

/* 路缘石（两条深色带） */
const edgeGeo = new THREE.BufferGeometry();
const edgePos = new Float32Array(ROWS * 4 * 3);
const edgeIdx = [];
for (let i = 0; i < ROWS - 1; i++) {
  const r0 = i * 4, r1 = (i + 1) * 4;
  edgeIdx.push(r0, r0 + 1, r1, r0 + 1, r1 + 1, r1);          // 左路缘
  edgeIdx.push(r0 + 2, r0 + 3, r1 + 2, r0 + 3, r1 + 3, r1 + 2); // 右路缘
}
edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
edgeGeo.setIndex(edgeIdx);
const edgeMesh = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({ color: 0x2f2a20, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
edgeMesh.frustumCulled = false; scene.add(edgeMesh);

/* 路面顶点只由 travel 决定：待机时 travel 不动，不必每帧重算（见 update）。
   行驶中把 ROWS 行拆成两半、两帧轮流建，单帧只上传被改到的那一半顶点。 */
let roadAt = NaN, roadHalf = 0;
function markRoadUpload(i0, i1) {
  const up = (attr, start, count) => {
    attr.clearUpdateRanges(); attr.addUpdateRange(start, count); attr.needsUpdate = true;
  };
  up(roadGeo.attributes.position, i0 * 6, (i1 - i0) * 6);
  up(roadGeo.attributes.uv, i0 * 4, (i1 - i0) * 4);
  up(edgeGeo.attributes.position, i0 * 12, (i1 - i0) * 12);
}

/* 弯道函数 */
function curveX(z) {
  return 9 * Math.sin(z * 0.0082) + 5.2 * Math.sin(z * 0.0212 + 1.7) + 13 * Math.sin(z * 0.0031 + 0.6);
}
const curveAt = (t, d) => curveX(t + d);

/* ---------------- 跑者 ---------------- */
const soldier = new THREE.Group();
const REF = {};

/* 增益特效（吃道具后贴在人物身上）：斗笠护罩 / 军号光环 / 草鞋地环 */
const FX = {};
(function buildBuffFx() {
  // 斗笠：头上真的戴一顶（竹青锥 + 浅竹檐，压在军帽上方）。
  // 原来那圈淡青地环看不清是护盾、还抢注意力，已删。
  const hatFx = new THREE.Group();
  const hatCap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 16), toon(0x6d8f52));
  hatCap.position.y = 0.11; outline(hatCap, 1.05); hatFx.add(hatCap);
  const hatBrim = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.07, 20), toon(0x9ab86a));
  hatBrim.position.y = 0; outline(hatBrim, 1.03); hatFx.add(hatBrim);
  hatFx.position.y = 2.23;                 // 军帽顶 y≈2.21，檐必须压在它上面，否则扎进军帽里
  hatFx.visible = false; soldier.add(hatFx);
  FX.hat = hatFx;

  // 军号：腰部两道旋转金环（号声扩散）
  const horn = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68 + i * 0.16, 0.028, 6, 26),
      new THREE.MeshBasicMaterial({ color: i ? 0xffe8a8 : 0xd8a12a, transparent: true, opacity: 0.7, depthWrite: false })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = 1.15 + i * 0.22;
    horn.add(ring);
  }
  horn.visible = false; soldier.add(horn); FX.horn = horn;

  // 草鞋：身后拖出的速度残影 + 脚下两团扬尘（原来地环+气浪太丑，换掉）
  const shoe = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const streak = new THREE.Mesh(
      new THREE.PlaneGeometry(0.05, 0.75 + i * 0.14),
      new THREE.MeshBasicMaterial({ color: 0xd8c39a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    streak.position.set(-0.26 + i * 0.26, 0.5 + i * 0.06, 0.8 + i * 0.1);
    streak.rotation.x = Math.PI / 2.4;
    shoe.add(streak);
  }
  for (let i = 0; i < 2; i++) {
    const dust = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TEX.blob, color: 0xcbb98f, transparent: true, opacity: 0, depthWrite: false,
    }));
    dust.scale.setScalar(0.5); dust.position.set(i ? 0.2 : -0.2, 0.18, 0.35);
    shoe.add(dust);
  }
  shoe.visible = false; soldier.add(shoe); FX.shoe = shoe;
})();
(function buildSoldier() {
  const cloth = toon(0x7a8570), cloth2 = toon(0x8f8a66), skin = toon(0xc9a27a);
  const dark = toon(0x3b3a2e), pack = toon(0x6d6242);

  const mkPivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); soldier.add(p); return p; };
  const legL = mkPivot(-0.19, 0.92), legR = mkPivot(0.19, 0.92);
  [legL, legR].forEach((p) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.92, 0.26), cloth);
    m.position.y = -0.46; outline(m, 1.12); p.add(m);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.42), dark);
    boot.position.set(0, -0.94, -0.06); p.add(boot);
    REF[p === legL ? 'legL' : 'legR'] = p;
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.82, 0.36), cloth);
  torso.position.y = 1.34; outline(torso, 1.07); soldier.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.11, 0.4), dark);
  belt.position.y = 0.98; soldier.add(belt);

  const armL = mkPivot(-0.42, 1.62), armR = mkPivot(0.42, 1.62);
  [armL, armR].forEach((p) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.72, 0.19), cloth2);
    m.position.y = -0.36; outline(m, 1.14); p.add(m);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), skin);
    hand.position.y = -0.74; p.add(hand);
    REF[p === armL ? 'armL' : 'armR'] = p;
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 12), skin);
  head.position.y = 1.93; outline(head, 1.08); soldier.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.275, 0.17, 12), cloth2);
  cap.position.y = 2.1; outline(cap, 1.06); soldier.add(cap);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 12), cloth2);
  capTop.position.y = 2.19; soldier.add(capTop);
  const starMat = new THREE.MeshBasicMaterial({ map: TEX.star, transparent: true, side: THREE.DoubleSide });
  const capStar = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), starMat);
  capStar.position.set(0, 2.08, 0.28); capStar.rotation.y = Math.PI; soldier.add(capStar);

  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.26), pack);
  bag.position.set(0, 1.36, 0.3); outline(bag, 1.08); soldier.add(bag);

  // 背包上的红旗
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), dark);
  pole.position.set(0.3, 1.75, 0.36); soldier.add(pole);
  const flagGeo = new THREE.PlaneGeometry(0.86, 0.54, 8, 4);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ map: TEX.flag, side: THREE.DoubleSide }));
  flag.position.set(0.3 + 0.43, 2.28, 0.36); soldier.add(flag);
  REF.flag = flag; REF.flagBase = flagGeo.attributes.position.array.slice();
  soldier.scale.setScalar(0.88);
  REF.soldier = soldier;
  const pivot = new THREE.Group();
  pivot.position.set(0, 0.9, 0);
  soldier.position.set(0, -0.9, 0);
  pivot.add(soldier);
  REF.pivot = pivot;
  scene.add(pivot);
})();

/* 脚下投影（让角色贴地） */
const shadowMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(2.0, 2.0),
  new THREE.MeshBasicMaterial({ map: TEX.blob, color: 0x241d16, transparent: true, opacity: 0.34, depthWrite: false })
);
shadowMesh.rotation.x = -Math.PI / 2; shadowMesh.position.y = 0.03; scene.add(shadowMesh);

/* 冲锋无敌光晕 */

/* ---------------- 障碍 / 收集物 池 ---------------- */
const pool = [];
const obstacles = [];
const picks = [];

const GEO = {
  rock: new THREE.DodecahedronGeometry(0.72, 0),
  log: new THREE.CylinderGeometry(0.26, 0.3, 2.2, 8),
  spike: new THREE.ConeGeometry(0.5, 2.2, 7),
  crate: new THREE.BoxGeometry(1.5, 1.1, 1.1),
  branch: new THREE.CylinderGeometry(0.16, 0.16, 4.6, 6),
  pit: new THREE.CircleGeometry(1.5, 14),
  star: (() => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.27 : 0.62;
      i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false });
    g.center();
    return g;
  })(),

  shoe: new THREE.BoxGeometry(0.62, 0.14, 0.3),
};

function makeObstacle(type, colA, colB) {
  const g = new THREE.Group();
  let mat;
  switch (type) {
    case 'rock': {
      mat = toon(colA);
      const m = new THREE.Mesh(GEO.rock, mat); m.position.y = 0.55; m.scale.set(1.1, 0.9, 1); outline(m, 1.08); g.add(m);
      const m2 = new THREE.Mesh(GEO.rock, toon(colB)); m2.position.set(-0.5, 0.28, 0.3); m2.scale.setScalar(0.55); g.add(m2);
      break;
    }
    case 'log': {
      mat = toon(colB);
      const m = new THREE.Mesh(GEO.log, mat); m.rotation.z = Math.PI / 2; m.position.y = 0.3; outline(m, 1.12); g.add(m);
      break;
    }
    case 'crate': {
      mat = toon(colB);
      const m = new THREE.Mesh(GEO.crate, mat); m.position.y = 0.55; outline(m, 1.05); g.add(m);
      const bandMat = toon(0x3b3a2e); bandMat.userData.fixed = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.16), bandMat);
      band.position.y = 0.55; g.add(band);
      break;
    }
    case 'spike': {
      // 拒马尖桩：3.3 米高、带倒刺、配石座。跳是绝对跳不过的，一眼就能看出来
      const dark = toon(0x3a352c); dark.userData.fixed = true;
      const darker = toon(0x241f18); darker.userData.fixed = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.3, 1.2), darker);
      base.position.y = 0.15; outline(base, 1.04); g.add(base);
      const hs = [2.95, 3.4, 3.1];
      for (let i = 0; i < 3; i++) {
        const h = hs[i], cx = (i - 1) * 0.6;
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.36, h, 7), dark);
        m.position.set(cx, h / 2, 0); m.rotation.y = i * 0.8;
        outline(m, 1.03); g.add(m);
        for (let k = 0; k < 2; k++) {
          const a = i * 1.9 + k * 3.14 + 0.7;
          const b = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.46, 5), dark);
          b.position.set(cx + Math.cos(a) * 0.3, h * (0.42 + k * 0.26), Math.sin(a) * 0.3);
          b.rotation.set(0, a, Math.PI / 2);
          g.add(b);
        }
      }
      mat = dark;
      break;
    }
    case 'branch': {
      // 倒木堆：下沿 1.65 米（只能伏身钻过），上方堆到 3.1 米（跳是绝对跳不过的）
      mat = toon(colB);
      const mkBeam = (y, sc) => {
        const b = new THREE.Mesh(GEO.branch, mat);
        b.rotation.z = Math.PI / 2; b.position.y = y; b.scale.set(1, sc, sc);
        outline(b, 1.08); g.add(b);
      };
      // 下挂尖刺的横梁：净空 1.65 米（只能伏身钻），往上全是尖刺（跳不过，但看得穿）
      const bar = new THREE.Mesh(GEO.branch, mat);
      bar.rotation.z = Math.PI / 2; bar.position.y = 2.42; bar.scale.set(1, 0.62, 0.62);
      outline(bar, 1.08); g.add(bar);
      const spikeMat = toon(colB);
      for (let i = 0; i < 7; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.62, 5), spikeMat);
        sp.position.set(-1.35 + i * 0.45, 2.42 - 0.5, 0);
        sp.rotation.x = Math.PI;              // 尖朝下
        outline(sp, 1.06); g.add(sp);
      }
      [[-1.5, 1.9], [1.5, 1.9]].forEach(([x, h]) => {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, h, 6), toon(colB));
        st.position.set(x, 2.42 + h / 2, 0); g.add(st);
      });
      break;
    }
    case 'pit': {
      const fixedMat = (m) => { m.userData.fixed = true; return m; };   // 坑永远是土色，不跟分区染色
      const hole = new THREE.Mesh(
        new THREE.PlaneGeometry(3.3, 3.3),
        fixedMat(new THREE.MeshBasicMaterial({ map: TEX.pit, transparent: true, depthWrite: false }))
      );
      hole.rotation.x = -Math.PI / 2; hole.position.y = 0.03; hole.renderOrder = 1; g.add(hole);
      const rim = new THREE.Mesh(                                    // 隆起的土沿，给坑口一点立体
        new THREE.TorusGeometry(1.4, 0.09, 6, 26),
        fixedMat(toon(0x8a7350))
      );
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.055; g.add(rim);   // 露出路面，当"翻上来的土沿"
      for (let i = 0; i < 8; i++) {                                  // 坑口散土块，破掉"完美圆"
        const a = (i / 8) * Math.PI * 2 + 0.4;
        const clod = new THREE.Mesh(GEO.rock, fixedMat(toon(0x6b573c)));
        clod.scale.setScalar(0.1 + (i % 3) * 0.05);
        clod.position.set(Math.cos(a) * (1.5 + (i % 2) * 0.22), 0.05, Math.sin(a) * (1.5 + (i % 2) * 0.22));
        clod.rotation.set(i, i * 2.1, i * 3.3);
        g.add(clod);
      }
      break;
    }
  }
  // 记录可染色材质（描边用共享材质，不能动）
  g.userData.mats = [];
  g.traverse((o) => {
    if (o.material && o.material !== OUTLINE && o.material.isMeshToonMaterial && !o.material.userData.fixed) g.userData.mats.push(o.material);
  });
  g.userData.paint = (zone) => {
    g.userData.mats.forEach((m, i) => m.color.set(i === 0 ? zone.obA : zone.obB));
  };
  g.visible = false; scene.add(g);
  return g;
}

function makePick(type) {
  const g = new THREE.Group();
  if (type === 'star') {
    const m = new THREE.Mesh(GEO.star, new THREE.MeshToonMaterial({ color: 0xd0392b, gradientMap: GRAD, emissive: 0x5a1208 }));
    outline(m, 1.09); g.add(m);
  } else if (type === 'shoe') {
    // 草鞋：草黄鞋底 + 三道麻绳
    const sole = new THREE.Mesh(GEO.shoe, toon(0x7f9a4e));          // 草绿：一眼区别于红星/军号
    sole.rotation.z = 0.12; outline(sole, 1.06); g.add(sole);
    for (let i = 0; i < 3; i++) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.36), toon(0x54401f));
      strap.position.set(-0.18 + i * 0.18, 0.06, 0); strap.rotation.z = 0.12; g.add(strap);
    }
  } else if (type === 'horn') {
    // 军号：横置加长 + 大喇叭口，整体右倾 25° —— 远处看是"一根横条"，不会和斗笠的伞形混
    const horn = new THREE.Group();
    horn.rotation.z = 0.44;
    g.add(horn);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 1.1, 10), toon(0xb8622e));   // 红铜
    body.rotation.z = Math.PI / 2; body.position.x = -0.28; outline(body, 1.05); horn.add(body);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.09, 0.34, 14), toon(0xd8792f));   // 亮铜喇叭
    bell.rotation.z = -Math.PI / 2; bell.position.x = 0.42; outline(bell, 1.04); horn.add(bell);
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12), toon(0x6b3f1e));
      ring.rotation.y = Math.PI / 2; ring.position.x = -0.42 - i * 0.2; horn.add(ring);
    }
  } else if (type === 'hat') {
    // 斗笠：竹编锥顶 + 外檐
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.3, 16), toon(0x6d8f52));   // 竹青
    cap.position.y = 0.1; outline(cap, 1.05); g.add(cap);
    const brim = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.1, 20), toon(0x9ab86a));   // 浅竹檐：宽而扁
    brim.position.y = -0.05; outline(brim, 1.03); g.add(brim);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 14), toon(0x445c2c));
    tie.rotation.x = Math.PI / 2; tie.position.y = -0.06; g.add(tie);
  }

  // 等级光环：越大越亮、越稀有；高级再加一圈旋转金环
  const tier = TIERS[PICKS[type].tier];
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: TEX.blob, color: PICK_HALO[type] ?? tier.color, transparent: true, opacity: tier.op, depthWrite: false,
  }));
  halo.scale.setScalar(tier.halo); g.add(halo);
  if (PICKS[type].tier === 3) {
    const halo2 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TEX.blob, color: 0xf0ffe0, transparent: true, opacity: 0.45, depthWrite: false,
    }));
    halo2.scale.setScalar(tier.halo * 0.55); g.add(halo2);
    const spin = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 6, 22),
      new THREE.MeshBasicMaterial({ color: 0xa8d078, transparent: true, opacity: 0.85 }));
    spin.rotation.x = Math.PI / 2; g.add(spin);
    g.userData.spin = spin;
  }
  g.visible = false; scene.add(g);
  return g;
}

/* 障碍池 */
const OB_TYPES = [
  { t: 'rock',  jumpable: true,  w: 16 },
  { t: 'log',   jumpable: true,  w: 12 },
  { t: 'pit',   jumpable: true,  w: 12 },
  { t: 'crate', jumpable: true,  w: 16 },
  { t: 'spike', jumpable: false, w: 22 },   // 只能换道
  { t: 'branch', jumpable: false, w: 20, slide: true },  // 只能伏身
];
const OB_TOTAL = OB_TYPES.reduce((a, o) => a + o.w, 0);
function rollObstacle() {
  if (S.forceOb) return OB_TYPES.find((o) => o.t === S.forceOb) || OB_TYPES[0];
  let r = Math.random() * OB_TOTAL;
  for (const o of OB_TYPES) { r -= o.w; if (r <= 0) return o; }
  return OB_TYPES[0];
}
const obPool = [];
for (let i = 0; i < 26; i++) obPool.push({ mesh: null, type: null });
const pickPool = [];
for (let i = 0; i < 46; i++) pickPool.push({ mesh: null });

function getObMesh(spec, zone) {
  // 同类型空闲槽优先复用
  let slot = obPool.find((o) => !o.active && o.type === spec.t);
  if (!slot) {
    slot = obPool.find((o) => !o.active && !o.type);
    if (!slot) slot = obPool.find((o) => !o.active);   // 兜底：类型用完就改造空闲槽
    if (!slot) return null;
    if (slot.type !== spec.t) {
      if (slot.mesh) { scene.remove(slot.mesh); slot.mesh = null; }
      slot.type = spec.t;
      slot.mesh = makeObstacle(spec.t, zone.obA, zone.obB);
    }
  }
  return slot;
}
function getPickMesh(type) {
  let slot = pickPool.find((p) => !p.active && p.type === type);
  if (!slot) {
    slot = pickPool.find((p) => !p.active && !p.type);
    if (!slot) return null;
    slot.type = type; slot.mesh = makePick(type);
  }
  return slot;
}

/* ---------------- 场景装饰（池化） ---------------- */
const props = [];
function makeProp(kind, zone) {
  const g = new THREE.Group();
  if (kind === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 6), toon(0x4a3a28));
    trunk.position.y = 1.1; g.add(trunk);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.5 - i * 0.35, 1.9, 7), toon(zone.tree || 0x3f5a3a));
      c.position.y = 2.2 + i * 1.0; c.rotation.y = i * 0.7; outline(c, 1.04); g.add(c);
    }
  } else if (kind === 'stone') {
    const m = new THREE.Mesh(GEO.rock, toon(zone.obA)); m.scale.setScalar(1.4 + Math.random()); m.position.y = 0.5; outline(m, 1.06); g.add(m);
  } else if (kind === 'tuft') {
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7 + Math.random() * 0.7, 4), toon(zone.grass || 0x4d5a34));
      m.position.set((Math.random() - 0.5) * 1.6, 0.35, (Math.random() - 0.5) * 1.6);
      m.rotation.z = (Math.random() - 0.5) * 0.4; g.add(m);
    }
  } else if (kind === 'banner') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), toon(0x3b2f22));
    pole.position.y = 1.7; g.add(pole);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ map: TEX.flag, side: THREE.DoubleSide, transparent: true }));
    f.position.set(0.78, 2.6, 0); g.add(f);
  } else { // 雪松 / 枯草
    const m = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 6), toon(zone.tree || 0x3f5a3a));
    m.position.y = 1.3; outline(m, 1.04); g.add(m);
  }
  g.visible = false; scene.add(g);
  g.userData.kind = kind;
  return g;
}
for (let i = 0; i < 74; i++) props.push({ mesh: null, kind: null, d: -1, side: 1, off: 0 });

/* ---------------- 里程碑门 ---------------- */
const gates = [];
MILESTONES.forEach((M, i) => {
  const g = new THREE.Group();
  const postMat = toon(0x5a4a30, { transparent: true });
  // 柱脚到 8.6 米，匾额挂到 7.2 米 —— 高于镜头视线（约 4.9 米），不挡路
  [-2.3, 2.3].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 8.6, 7), postMat);
    p.position.set(x * 2.1, 4.3, 0); outline(p, 1.08); g.add(p);
  });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.4),
    new THREE.MeshBasicMaterial({ map: bannerTexture(), side: THREE.DoubleSide, transparent: true }));
  banner.position.set(0, 7.2, 0); g.add(banner);
  [-4.2, 4.2].forEach((x) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: TEX.flag, side: THREE.DoubleSide, transparent: true }));
    f.position.set(x, 7.7, 0); g.add(f);
  });
  g.visible = false;
  g.userData = { idx: i, li: M.li, flagF: [], mats: [] };
  g.children.forEach((c) => {
    if (!c.material) return;
    if (c.material.map === TEX.flag) g.userData.flagF.push(c);
    g.userData.mats.push(c.material);
  });
  scene.add(g); gates.push(g);
});

/* ---------------- 匾额文字 DOM 层 ---------------- */
// 匾额平面几何：宽 9.8m、高 2.4m，中心在局部 y=7.2
const GATE_W = 9.8, GATE_H = 2.4, GATE_Y = 7.2;
const gateLabelEls = [...document.querySelectorAll('#gateLabels .gate-label')];
const _gl = new THREE.Vector3(), _gr = new THREE.Vector3(), _gp = new THREE.Vector3();
function syncGateLabels() {
  const W = window.innerWidth, H = window.innerHeight;
  for (let i = 0; i < gates.length; i++) {
    const g = gates[i], el = gateLabelEls[i];
    if (!el) continue;
    if (!g.visible) { if (el.dataset.on === '1') { el.style.opacity = '0'; el.dataset.on = '0'; } continue; }
    const x = g.position.x, z = g.position.z;
    _gp.set(x, GATE_Y, z).project(camera);
    if (_gp.z > 1) { el.style.opacity = '0'; el.dataset.on = '0'; continue; }   // 在镜头背后
    _gl.set(x - GATE_W / 2, GATE_Y, z).project(camera);
    _gr.set(x + GATE_W / 2, GATE_Y, z).project(camera);
    const wpx = Math.abs((_gr.x - _gl.x) * 0.5 * W);            // 匾额投影后的屏幕宽
    _gl.set(x, GATE_Y + GATE_H / 2, z).project(camera);
    const hpx = Math.abs((-_gl.y + _gp.y) * 0.5 * H) * 2;        // 匾额投影后的屏幕高
    // 太远（投影不足几像素）/ 太近（被淡出）都不写样式
    const op = g.userData.mats[0] ? g.userData.mats[0].opacity : 1;
    if (wpx < 24 || hpx < 16 || -z > 70 || op < 0.02) { el.style.opacity = '0'; el.dataset.on = '0'; continue; }
    // canvas 里字高 68 / 画布 140 → 字高占匾额 0.486；英文变长时再压一档
    const byH = hpx * 0.486;
    const byW = (wpx * 0.92) / Math.max(4, el.textContent.length) * 1.6;
    const fs = Math.max(8, Math.min(byH, byW));
    el.style.transform = `translate(-50%,-50%) translate(${((_gp.x * 0.5 + 0.5) * W).toFixed(1)}px,${((-_gp.y * 0.5 + 0.5) * H).toFixed(1)}px)`;
    el.style.fontSize = fs.toFixed(1) + 'px';
    el.style.opacity = op.toFixed(2);
    el.dataset.on = '1';
  }
}

/* ---------------- 天气粒子 ---------------- */
const WCOUNT = 420;
const wPos = new Float32Array(WCOUNT * 3);
for (let i = 0; i < WCOUNT; i++) {
  wPos[i * 3] = (Math.random() - 0.5) * 90;
  wPos[i * 3 + 1] = Math.random() * 40;
  wPos[i * 3 + 2] = -Math.random() * 120;
}
const wGeo = new THREE.BufferGeometry();
wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
const wMat = new THREE.PointsMaterial({ color: 0xdfe7ee, size: 0.32, transparent: true, opacity: 0.75, map: TEX.blob, depthWrite: false });
const weather = new THREE.Points(wGeo, wMat);
weather.frustumCulled = false; weather.visible = false; scene.add(weather);

/* ---------------- 分区着色 ---------------- */
const zoneState = {
  ground: new THREE.Color(ZONES[0].ground),
  road: new THREE.Color(ZONES[0].road),
  fog: new THREE.Color(ZONES[0].fog),
  skyT: new THREE.Color(ZONES[0].sky[0]),
  skyB: new THREE.Color(ZONES[0].sky[1]),
  mtn: ZONES[0].mtn.map((c) => new THREE.Color(c)),
  weather: 'rain',
};
let curZoneIdx = -1;
function zoneFor(li) {
  let k = 0;
  for (let i = 0; i < ZONES.length; i++) if (li >= ZONES[i].li) k = i;
  return k;
}
function applyZone(idx) {
  if (idx === curZoneIdx) return;
  curZoneIdx = idx;
  const z = ZONES[idx];
  zoneState.target = {
    ground: new THREE.Color(z.ground),
    road: new THREE.Color(z.road),
    fog: new THREE.Color(z.fog),
    skyT: new THREE.Color(z.sky[0]),
    skyB: new THREE.Color(z.sky[1]),
    mtn: z.mtn.map((c) => new THREE.Color(c)),
    weather: z.weather,
    tree: z.tree,
  };
  if (!zoneState.skyTex) {
    zoneState.skyTex = skyTexture(z.sky[0], z.sky[1]);
    skyMesh.material.map = zoneState.skyTex; skyMesh.material.needsUpdate = true;
  }
  // 远山换纹理
  mountains.forEach((m, i) => {
    const t = mountainTexture(idx * 3.7 + i + 1.3, z.mtn);
    t.repeat.set(3, 1);
    m.material.map = t; m.material.needsUpdate = true;
  });
  weather.visible = z.weather !== 'none';
  wMat.color.set(z.weather === 'rain' ? 0xcfd8d2 : 0xffffff);
  wMat.size = z.weather === 'rain' ? 0.22 : 0.45;
}

/* ---------------- 状态条 / HUD ---------------- */
const $ = (id) => document.getElementById(id);
/* 按位数给数字打标记：CSS 用 [data-len] 分档缩字，槽位固定 5ch，位数涨了也不会挤走邻居 */
function setNum(el, txt) {
  if (el.textContent !== txt) el.textContent = txt;
  const n = (txt.match(/\d/g) || []).length;
  if (el.dataset.len != n) el.dataset.len = n;
}

const hud = {
  distNum: $('distNum'), distBar: $('distBar'),
  starNum: $('starNum'), combo: $('combo'), comboN: $('comboN'), spdNum: $('spdNum'),
  spdfill: $('spdfill'),
  buffs: $('buffs'), biShoe: $('biShoe'), biHorn: $('biHorn'), biHat: $('biHat'),
  biShoeT: $('biShoe').querySelector('b'), biHornT: $('biHorn').querySelector('b'),
  flash: $('flash'), tip: $('tip'),
};
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// 里程碑不弹卡片（会挡跑道），只在顶部通知区走一行
// 提示条是静态节点池（index.html 里 12 条里程碑 + 5 条短提示），这里只切 .on：
// 不再重写文本 → 浏览器翻译的结果不会被冲掉，里程碑地名才能被翻译
function showMile(M, idx) {
  showTipKey('mile-' + idx, 3.4);
}
let tipTimer = 0;
function showTipKey(key, dur = 1.6) {
  const items = hud.tip.querySelectorAll('.tip-item');
  for (const el of items) el.classList.toggle('on', el.dataset.tip === key);
  hud.tip.classList.add('on');
  tipTimer = dur;
}

function flash() {
  hud.flash.style.opacity = 0.55;
  setTimeout(() => { hud.flash.style.opacity = 0; }, 90);
}

/* ---------------- 输入 ---------------- */
function goLane(dir) {
  if (!S.running) return;
  const n = S.lane + dir;
  if (n < 0 || n > 2) return;
  S.lane = n;
  Audio_.lane();
}
function jump() {
  if (!S.running) return;
  if (S.y <= 0.15) { S.vy = 13.8; S.jumpGrace = 0.16; Audio_.jump(); }
  else S.jumpBuffer = 0.16;          // 空中按下 → 落地立刻起跳（跳跃缓冲）
}
const SLIDE_TIME = 0.62;
function setSlide(v) {
  if (!v || S.slide > 0) return;
  if (S.y <= 0.01) { S.slide = SLIDE_TIME; Audio_.slide(); }
  else S.slideBuffer = 0.18;        // 空中滑动 → 落地立刻滑铲（原来直接丢弃，手感像"没反应"）
}

addEventListener('keydown', (e) => {
  const k = e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
  if (!S.running && (k === ' ' || k === 'Enter')) { startGame(); return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') goLane(-1);
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') goLane(1);
  else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') jump();
  else if (k === 'ArrowDown' || k === 's' || k === 'S') setSlide(true);
  else if (k === 'm' || k === 'M') toggleMute();
  else if (k === 'p' || k === 'P') togglePause();
});

let touch = null;
addEventListener('touchstart', (e) => {
  // 开局只认「出 发 / 再来一次」按钮（它们自己的 click 处理负责 startGame）。
  // 原来这里是"碰任何非 BUTTON 元素就开局"，开始页上的标题/诗/说明全是 div，
  // 想滑动读说明，手指一落就开局——说明根本看不完。
  if (!S.running) return;
  touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() };
}, { passive: true });
// 竖直滑动被浏览器当成"滚动 / 下拉刷新"抢走时，touchend 不会到达，只会来 touchcancel，
// 表现就是"下滑没反应"（横滑不可滚动所以一直正常）。运行中拦截滑动，菜单滚动不受影响。
addEventListener('touchmove', (e) => {
  if (S.running && e.cancelable) e.preventDefault();
}, { passive: false });
addEventListener('touchcancel', () => { touch = null; }, { passive: true });

addEventListener('touchend', (e) => {
  if (!touch) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touch.x, dy = t.clientY - touch.y;
  if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) goLane(dx > 0 ? 1 : -1);
  else if (Math.abs(dy) > 30) { dy < 0 ? jump() : setSlide(true); }
  touch = null;
}, { passive: true });

/* ---------------- 生成系统 ---------------- */
let spawnAccum = 0, pickAccum = 0, propAccum = 0;

function laneFree(spawned, lane) { return !spawned.some((s) => s.lane === lane); }

function laneBusy(lane, d, span = 7) {
  return obPool.some((o) => o.active && o.lane === lane && Math.abs(o.d - d) < span);
}

/* 合围检查：放下去之后，是否存在某个距离窗口三条道全被堵死。
   只看「同车道不重叠」是不够的——低速时两组双堵可能只隔 2~3 米，
   各自留一条道，合起来却把三条道封成一个死墙。 */
const WALL_SPAN = 2.2;   // 前后 2.2 米内算同一道墙
function wouldWall(lane, d) {
  const near = [{ lane, d }];
  for (const o of obPool) if (o.active && Math.abs(o.d - d) < WALL_SPAN * 3) near.push(o);
  for (const o of near) {
    for (const dd of [o.d - WALL_SPAN * 0.6, o.d, o.d + WALL_SPAN * 0.6]) {
      const lanes = new Set();
      for (const q of near) if (Math.abs(q.d - dd) < WALL_SPAN) lanes.add(q.lane);
      if (lanes.size >= 3) return true;
    }
  }
  return false;
}

function placeObstacle(lane, d, zone, forceType) {
  if (laneBusy(lane, d)) return null;
  if (wouldWall(lane, d)) return null;
  const spec = forceType ? OB_TYPES.find((o) => o.t === forceType) : rollObstacle();
  const slot = getObMesh(spec, zone);
  if (!slot) return null;
  slot.active = true; slot.tested = false; slot.counted = false; slot.cleared = false;
  slot.lane = lane; slot.d = d;
  slot.jumpable = spec.jumpable; slot.slideOk = !!spec.slide;
  slot.mesh.userData.paint(zone);
  slot.mesh.visible = true;
  slot.mesh.position.set(LANES[lane] + curveAt(travel, d), 0, -d);
  return slot;
}

function spawnObstacle(zone, atD) {
  const d = atD != null ? atD : 320 + Math.random() * 20;
  const speedDiff = Math.min(1, Math.max(0, S.pace - 1) / 2.2);
  const progDiff = Math.min(1, S.li / 15000);
  const diff = Math.min(1, speedDiff * 0.62 + progDiff * 0.38);
  const r = Math.random();

  // ① 单堵
  if (r < 0.20) { placeObstacle(Math.floor(Math.random() * 3), d, zone); return; }

  // ② 台阶式：前后错开 9~14 米堵两条不同车道
  if (r < 0.40) {
    const a = Math.floor(Math.random() * 3);
    let b = a; while (b === a) b = Math.floor(Math.random() * 3);
    placeObstacle(b, d, zone);
    placeObstacle(a, d - (9 + Math.random() * 5), zone);
    return;
  }

  // ③ 双堵：相邻两车道，只留一条边道
  if (r < 0.68) {
    const pair = Math.random() < 0.5 ? [0, 1] : [1, 2];
    pair.forEach((ln) => placeObstacle(ln, d + (Math.random() - 0.5) * 3, zone, diff > 0.5 ? 'spike' : null));
    return;
  }

  // ④ 夹缝：两侧都堵，只留中间
  if (r < 0.86) {
    placeObstacle(0, d, zone); placeObstacle(2, d + (Math.random() - 0.5) * 3, zone);
    return;
  }

  // ⑤ S 形连堵：两段 13~17 米，活路左右对调，必须连换两道
  if (diff > 0.12) {
    const dir = Math.random() < 0.5;
    placeObstacle(dir ? 0 : 1, d, zone);
    placeObstacle(dir ? 1 : 2, d, zone);
    const d2 = d - (13 + Math.random() * 4);
    placeObstacle(dir ? 1 : 0, d2, zone);
    placeObstacle(dir ? 2 : 1, d2, zone);
    return;
  }
  placeObstacle(Math.floor(Math.random() * 3), d, zone);
}

function spawnPicks(atD) {
  const lane = Math.floor(Math.random() * 3);
  let type0 = S.forcePick || rollPick();
  // 每件道具每次生成几件：斗笠/军号单件，草鞋 2~3，红星 3~5。
  // 权重只决定"哪种"，这里决定"多少" —— 草鞋曾经也是 3~5，结果占全部道具的 77%。
  const n = type0 === 'hat' || type0 === 'horn' ? 1
    : type0 === 'shoe' ? 2 + Math.floor(Math.random() * 2)
      : 3 + Math.floor(Math.random() * 3);
  const single = n === 1;
  const arc = single ? false : Math.random() < 0.45;
  const base = atD != null ? atD : 330;
  for (let i = 0; i < n; i++) {
    const d = base + i * 7;
    const type = type0;
    const slot = getPickMesh(type);
    if (!slot) return;
    slot.active = true; slot.tested = false; slot.magnet = false; slot.d = d; slot.lane = lane;
    slot.baseY = arc ? 1.0 + Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 1.9 : 1.25;
    slot.mesh.visible = true;
    slot.mesh.position.set(LANES[lane] + curveAt(travel, d), slot.baseY, -d);
  }
}

const kindPick = () => {
  const r = Math.random();
  return r < 0.42 ? 'tuft' : r < 0.66 ? 'pine' : r < 0.84 ? 'stone' : 'banner';
};
function spawnProp(zone) {
  const slot = props.find((p) => !p.mesh || !p.mesh.visible);
  if (!slot) return;
  const kind = kindPick();
  if (!slot.mesh || slot.mesh.userData.kind !== kind || slot.zone !== curZoneIdx) {
    if (slot.mesh) scene.remove(slot.mesh);
    slot.mesh = makeProp(kind, zone);
    slot.kind = kind; slot.zone = curZoneIdx;
  }
  slot.mesh.visible = true;
  slot.d = 320 + Math.random() * 60;
  slot.side = Math.random() < 0.5 ? -1 : 1;
  slot.off = kind === 'tuft' ? 5.4 + Math.random() * 4 : 7.5 + Math.random() * 9;
  const x = slot.side * slot.off + curveAt(travel, slot.d);
  slot.mesh.position.set(x, 0, -slot.d);
  slot.mesh.rotation.y = Math.random() * 6.28;
  slot.mesh.scale.setScalar(0.85 + Math.random() * 0.6);
}

/* ---------------- 主循环 ---------------- */
let travel = 0;
const clock = new THREE.Clock();
let runPhase = 0;

function resetGame() {
  S.running = false; S.over = false; S.li = 0; S.pace = 1;
  S.lane = 1; S.x = 0; S.xRoad = 0; S.y = 0; S.vy = 0; S.slide = 0; S.jumpGrace = 0; S.jumpBuffer = 0; S.slideBuffer = 0;
  S.streak = 0; S.stars = 0; S.maxSpeed = 0; S.dodged = 0; S.shoeT = 0; S.hornT = 0; S.hat = false; S.arrived = false;
  S.tierGot = [0, 0, 0];
  S.mileIdx = 0; S.endAt = 0; S.openingCard = 0; travel = 0; spawnAccum = 0; pickAccum = 0; propAccum = 0;
  tipTimer = 0;
  document.documentElement.style.removeProperty('--noticeY');
  obstacles.length = 0;
  obPool.forEach((o) => { o.active = false; if (o.mesh) o.mesh.visible = false; });
  pickPool.forEach((p) => { p.active = false; if (p.mesh) p.mesh.visible = false; });
  props.forEach((p) => { if (p.mesh) p.mesh.visible = false; });
  gates.forEach((g) => { g.visible = false; });
  curZoneIdx = -1;
  applyZone(zoneFor(0));
  Object.assign(zoneState, zoneState.target);
  updateHud(0);
}

function startGame() {
  if (S.running) return;
  // 点「出发 / 再来一遍」这一刻（用户手势内）顺手进一次全屏（桌面也一样），失败静默
  if (fsSupported && !fsTried && !isFullscreen()) { fsTried = true; attemptFs(true); }
  resetGame();
  $('start').classList.add('hide');
  $('over').classList.add('hide');
  $('hud').classList.add('on');
  Audio_.on();
  Audio_.bgmStart();
  S.running = true;
  // 开局预铺：障碍从 52 米起铺到 310 米，第 2 秒就能撞上东西
  for (let dd = 75; dd <= 310; dd += 28) spawnObstacle(ZONES[0], dd);
  spawnPicks(64); spawnPicks(150); spawnPicks(240);
  showTipKey('speedup', 3);
  S.mileIdx = 1;
  S.openingCard = 0.8;   // 开场交代「于都出发」
}

function endGame() {
  S.running = false; S.over = true;
  Audio_.bgmStop(1.2);
  Audio_.end();
  $('hud').classList.remove('on');
  const km = S.li * KM_PER_LI;
  $('rDist').textContent = `${fmt(S.li)} 里`;
  $('rKm').textContent = `${fmt(km)} 公里`;
  $('rSpeed').textContent = `${Math.round(S.maxSpeed)} 里 / 日`;
  const ratio = S.maxSpeed / SPEED_MAX;
  const pct = Math.round(ratio * 100);
  $('rRatio').textContent = ratio >= 0.995 ? '追平 · 100%' : `${pct}%`;
  $('rDay').textContent = `第 ${Math.round(S.li / LI_TOTAL * DAYS) || 1} 天`;
  $('rStar').textContent = `${S.stars} / ${S.dodged}`;
  $('rTier').textContent = `${S.tierGot[0]} / ${S.tierGot[1]} / ${S.tierGot[2]}`;
  $('rMile').textContent = `${S.mileIdx} 处`;
  const v = ratio >= 0.995
    ? '一昼夜 240 里 —— 那是红四团跑向泸定桥的速度。二十二名勇士攀着十三根铁索冲过大渡河，这一天写进了军史。'
    : ratio > 0.6
      ? '急行军的速度，已经是当年红军常态。前有堵截、后有追兵，一天几十里山路，一走就是三百六十八天。'
      : '慢慢走，也要走完。二万五千里不是跑出来的，是一天一天熬出来的。';
  const END = endingFor(S.li);
  $('verdict').textContent = S.li >= LI_TOTAL
    ? '1935 年 10 月 19 日，中央红军到达吴起镇。二万五千里，纵横十一个省，翻过十八座大山，渡过二十四条大河 —— 你走完了。整整一年后的 1936 年 10 月，红一、二、四方面军才在会宁、将台堡会师，长征全线告捷。' + v
    : END.text + (ratio >= 0.995 ? '不过你一度跑出了红四团的速度，只是没能跑到底。' : '');
  $('overTitle').textContent = END.title;
  $('overSub').textContent = S.li >= LI_TOTAL
    ? '1935.10.19 · 吴起镇 · 25,000 里'
    : `行至 ${fmt(S.li)} 里 · 第 ${Math.round(S.li / LI_TOTAL * DAYS) || 1} 天 · 尚差 ${fmt(LI_TOTAL - S.li)} 里`;
  hud.tip.classList.remove('on');
  hud.buffs.classList.remove('on');
  $('over').classList.remove('hide');
}

/* 失败结语按走到哪一段走：死在第一步和死在吴起镇门前不是一回事。
   阈值对齐 MILESTONES，标题说的是"下一处没能到的地标"。 */
const ENDINGS = [
  [0,     '湘 江 未 渡', '第四道封锁线横在面前。八万六千人从这里过江，过去的是三万。'],
  [2160,  '遵 义 未 至', '队伍正往贵州转，你没能跟上。'],
  [5430,  '折 戟 赤 水', '四渡赤水，来回穿插。这一次，敌人的包围圈先合上了。'],
  [13330, '大 渡 河 畔', '安顺场的十七勇士已经冲上对岸，你没能挤上那条小船。'],
  [15120, '泸 定 未 夺', '十三根铁索横在大渡河上，二十二名勇士爬上去了，你没有。'],
  [15800, '雪 山 埋 骨', '夹金山海拔四千一百米，空气薄得喘不上气。你留在了雪线以上。'],
  [19150, '草 地 无 归', '松潘草地七天七夜，草根吃完了吃皮带。你没走出那片泥沼。'],
  [22910, '腊 子 口 前', '天险就在眼前，攀崖的绳子还攥在手里。'],
  [24500, '一 步 之 遥', '吴起镇就在前面，陕北的土塬已经望得见了。'],
  [LI_TOTAL, '胜 利 到 达', ''],
];
function endingFor(li) {
  let pick = ENDINGS[0];
  for (const e of ENDINGS) if (li >= e[0]) pick = e;
  return { title: pick[1], text: pick[2] };
}

let lastHit = -9;
function hit() {
  if (S.arrived) return;   // 已到吴起镇（终点），不再判死
  if (S.god) return;
  if (S.t >= lastHit + 1.1) lastHit = S.t; else return;
  // 一条命：斗笠永久持有，撞一次即消耗
  if (S.hat) {
    S.hat = false;
    Audio_.star(); flash();
    showTipKey('hat', 1.2);
    if (navigator.vibrate) navigator.vibrate(40);
    return;
  }
  Audio_.hit(); flash();
  showTipKey('hit', 1.4);
  if (navigator.vibrate) navigator.vibrate(60);
  endGame();
}

/* ---------- 静音 / 暂停（键盘 M/P 与手机按钮共用） ---------- */
const ICON_PAUSE = "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" fill=\"currentColor\" aria-hidden=\"true\"><rect x=\"7\" y=\"5\" width=\"3.4\" height=\"14\" rx=\"1.1\"/><rect x=\"13.6\" y=\"5\" width=\"3.4\" height=\"14\" rx=\"1.1\"/></svg>";
const ICON_PLAY = "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M8.5 5.2l10.2 6.8-10.2 6.8z\"/></svg>";
const ICON_SOUND = "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M4 9.2h3.2L12 5.4v13.2L7.2 14.8H4z\"/><path d=\"M15.4 8.6a4.6 4.6 0 010 6.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"/></svg>";
const ICON_MUTE = "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M4 9.2h3.2L12 5.4v13.2L7.2 14.8H4z\"/><path d=\"M15.4 9.4l4.2 5.2M19.6 9.4l-4.2 5.2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"/></svg>";
const muteBtn = $('muteBtn'), pauseBtn = $('pauseBtn'), pauseMask = $('pauseMask');
function syncCtl() {
  if (muteBtn) muteBtn.innerHTML = KEY.mute ? ICON_MUTE : ICON_SOUND;
  if (pauseBtn) pauseBtn.innerHTML = S.paused ? ICON_PLAY : ICON_PAUSE;
  if (pauseMask) pauseMask.classList.toggle('on', !!S.paused);
  document.getElementById('hud').classList.toggle('paused', !!S.paused);
}
function toggleMute() {
  KEY.mute = !KEY.mute; Audio_.mute(KEY.mute);
  showTipKey(KEY.mute ? 'mute' : 'unmute', 1.1); syncCtl();
}
function togglePause() {
  if (!S.running || S.over) return;             // 没开局 / 已结算时不响应
  S.paused = !S.paused;
  if (S.paused) Audio_.bgmStop(0.3); else Audio_.bgmStart();
  syncCtl();                                  // 暂停页本身已经写着"已暂停"，不再飘一条重复的提示
}
if (muteBtn) muteBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });
if (pauseBtn) pauseBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePause(); });

/* ---------- 全屏（照海风湾 / 过山车：Fullscreen API + webkit 兜底；iPhone 无元素全屏 → 提示条） ---------- */
const ICON_FS_OFF = "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5\"/></svg>";
const ICON_FS_ON = "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5\"/></svg>";
const fsBtn = $('fsBtn');
const isTouch = (() => { try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches); } catch (_) { return false; } })();
const fsSupported = (() => { try { return !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen); } catch (_) { return false; } })();
let fsTried = false;      // 手势内自动请求只试一次，失败静默
let fsWasOn = false;      // 只在状态翻转时锁/解锁横屏
function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
function isFullscreen() { return !!fsElement(); }
function syncFs() {
  const on = isFullscreen();
  const changed = on !== fsWasOn;
  fsWasOn = on;
  document.documentElement.classList.toggle('fullscreen', on);
  if (fsBtn) {
    fsBtn.innerHTML = on ? ICON_FS_ON : ICON_FS_OFF;
    fsBtn.setAttribute('aria-label', on ? '退出全屏' : '进入全屏');
    fsBtn.title = on ? '退出全屏（Esc 亦可退出）' : '进入全屏，隐藏手机状态栏与浏览器地址栏';
  }
  if (changed && on) {
    if (isTouch) { try { const o = screen.orientation; const p = o && o.lock && o.lock('landscape'); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
  } else if (changed && !on) {
    try { const o = screen.orientation; if (o && o.unlock) o.unlock(); } catch (_) {}
  }
  syncViewport();
}
function attemptFs(quiet) {
  if (isFullscreen()) return true;
  const el = document.documentElement;
  try {
    let p = null;
    if (el.requestFullscreen) p = el.requestFullscreen({ navigationUI: 'hide' });
    else if (el.webkitRequestFullscreen) p = el.webkitRequestFullscreen();
    else { if (!quiet) showTipKey('fs-unsupported', 3); return false; }
    if (p && typeof p.then === 'function') p.then(syncFs, () => { if (!quiet && !isFullscreen()) showTipKey('fs-unsupported', 3); });
    syncFs();
    return true;
  } catch (_) {
    if (!quiet) showTipKey('fs-unsupported', 3);
    return false;
  }
}
function toggleFs() {
  if (isFullscreen()) {
    try {
      const fn = document.exitFullscreen || document.webkitExitFullscreen;
      const p = fn && fn.call(document);
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  } else attemptFs(false);
}
if (fsBtn) fsBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFs(); });
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, syncFs);
syncFs();

syncCtl();

// 进度条上的里程碑刻度（静默生成一次，终点不画）
(function buildProgTicks() {
  const box = document.getElementById('progTicks');
  if (!box) return;
  for (const M of MILESTONES) {
    if (!M.li || M.li >= LI_TOTAL) continue;
    const b = document.createElement('b');
    b.style.left = (M.li / LI_TOTAL * 100) + '%';
    box.appendChild(b);
  }
})();

function updateHud(dt) {
  setNum(hud.distNum, fmt(S.li));
  hud.distBar.style.width = Math.min(100, S.li / LI_TOTAL * 100) + '%';
  hud.starNum.textContent = S.stars;
  const spd = 68 * S.pace;
  setNum(hud.spdNum, String(Math.round(spd)));
  hud.spdfill.style.width = Math.min(100, spd / SPEED_MAX * 100) + '%';
  hud.spdfill.classList.toggle('buff', S.shoeT > 0);
  // 道具状态栏：三个槽各自独立显示，吃几个显示几个
  const showShoe = S.shoeT > 0.05, showHorn = S.hornT > 0.05, showHat = !!S.hat;
  hud.biShoe.classList.toggle('on', showShoe);
  hud.biHorn.classList.toggle('on', showHorn);
  hud.biHat.classList.toggle('on', showHat);
  hud.buffs.classList.toggle('on', showShoe || showHorn || showHat);
  if (showShoe) hud.biShoeT.textContent = S.shoeT.toFixed(1);
  if (showHorn) hud.biHornT.textContent = S.hornT.toFixed(1);
  const on = S.streak > 0;
  hud.combo.classList.toggle('on', on);
  if (on && hud.comboN.textContent !== String(S.streak)) hud.comboN.textContent = S.streak;  // 只写数字，标签保持静态才能被翻译
}

function update(dt) {
  S.t += dt;
  if (!S.running) { /* 待机也转动场景 */ }

  // —— 速度与进度 ——
  // 速度 = 基础 1 + 征程渐进 + 连避奖励 + 道具
  // 旧版连避 5 次就给 +1.5，十几秒冲到顶速；现在改成三个慢变量叠加
  const progRamp = 0.70 * Math.pow(S.li / LI_TOTAL, 0.8);        // 越往后越能跑，全程最多 +0.70
  const streakBonus = Math.min(S.streak, 8) * 0.10;              // 连避最多 +0.8（需连续 8 次）
  const buff = S.shoeT > 0 ? 0.4 : 0;                                // 中级增益
  let target = 1 + progRamp + streakBonus + buff;
  if (S.arrived) target = 0.45;            // 冲线后收速，像"走到吴起镇门下"
  target = Math.min(target, SPEED_MAX / 68);
  if (S.running) {
    S.pace += (target - S.pace) * Math.min(1, dt * 1.1);         // 加速更黏，像火车起步
    if (S.shoeT > 0) S.shoeT -= dt;
    if (S.hornT > 0) S.hornT -= dt;
    S.li = Math.min(LI_TOTAL, S.li + LI_PER_SEC * S.pace * dt);
    const spd = 68 * S.pace;
    S.maxSpeed = Math.max(S.maxSpeed, spd);
  } else {
    S.pace += (0.9 - S.pace) * Math.min(1, dt * 1.2);
  }

  travel = S.li * M_PER_LI;
  Audio_.bgmTempo(S.pace);
  const worldSpeed = WORLD_SPEED * S.pace * (S.running ? 1 : 0.35);

  // —— 分区 ——
  applyZone(zoneFor(S.li));
  const tz = zoneState.target;
  if (tz) {
    const k = Math.min(1, dt * 1.1);
    zoneState.ground.lerp(tz.ground, k);
    zoneState.road.lerp(tz.road, k);
    zoneState.fog.lerp(tz.fog, k);
    roadMaterial.color.copy(zoneState.road);
    groundMat.color.copy(zoneState.ground);
    scene.fog.color.copy(zoneState.fog);
    scene.background.copy(zoneState.fog);
    mountains.forEach((m, i) => {
      if (!m.material.map) return;
      m.material.color.copy(zoneState.fog).lerp(new THREE.Color(0xfffaf0), 0.55);
    });
    haze.material.color.copy(zoneState.fog).lerp(new THREE.Color(0xfffaf0), 0.6);
    zoneState.skyT.lerp(tz.skyT, k); zoneState.skyB.lerp(tz.skyB, k);
    if (zoneState.skyTex) {
      const c = zoneState.skyTex.image;
      const g2 = c.getContext('2d');
      const grd = g2.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, '#' + zoneState.skyT.getHexString());
      grd.addColorStop(1, '#' + zoneState.skyB.getHexString());
      g2.fillStyle = grd; g2.fillRect(0, 0, 8, 256);
      zoneState.skyTex.needsUpdate = true;
    }
  }

  // —— 主角 ——
  if (S.running) {
    if (S.y > 0 || S.vy !== 0) {
      S.vy -= 42 * dt; S.y += S.vy * dt;
      if (S.y <= 0) { S.y = 0; S.vy = 0; }
    }
    S.jumpGrace = Math.max(0, (S.jumpGrace || 0) - dt);
    if (S.jumpBuffer > 0) {
      S.jumpBuffer -= dt;
      if (S.y <= 0.15) { S.jumpBuffer = 0; S.vy = 13.8; S.jumpGrace = 0.16; Audio_.jump(); }
    }
    if (S.slideBuffer > 0) {
      S.slideBuffer -= dt;
      if (S.y <= 0.01) { S.slideBuffer = 0; S.slide = SLIDE_TIME; Audio_.slide(); }
    }
    if (S.slide > 0) S.slide -= dt;
    if (S.poseSlide) S.slide = SLIDE_TIME * 0.42;   // 钉在翻滚中段便于观察
  }
  const curveAtPlayer = curveAt(travel, 0);
  const laneTarget = LANES[S.lane] + curveAtPlayer;
  S.x += (laneTarget - S.x) * Math.min(1, dt * 13);
  S.xRoad = S.x - curveAtPlayer;

  runPhase += dt * (6.5 + S.pace * 4);
  const swing = S.y > 0.05 ? 0.35 : 1;
  const sliding = S.slide > 0;
  if (sliding) {
    // 前滚翻：抱腿缩成一团
    REF.legL.rotation.x = -1.9;
    REF.legR.rotation.x = -1.75;
    REF.armL.rotation.x = -1.1;
    REF.armR.rotation.x = -1.25;
  } else {
    REF.legL.rotation.x = Math.sin(runPhase) * 0.95 * swing;
    REF.legR.rotation.x = -Math.sin(runPhase) * 0.95 * swing;
    REF.armL.rotation.x = -Math.sin(runPhase) * 0.8 * swing;
    REF.armR.rotation.x = Math.sin(runPhase) * 0.8 * swing;
  }
  REF.flag.rotation.z = Math.sin(runPhase * 1.6) * 0.12;
  // 旗面飘动
  {
    const p = REF.flag.geometry.attributes.position, base = REF.flagBase;
    for (let i = 0; i < p.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1];
      const w = (bx + 0.43) * 2.2;
      p.array[i * 3 + 2] = Math.sin(S.t * 9 + bx * 5 + by * 2) * 0.13 * w;
      p.array[i * 3 + 1] = by + Math.sin(S.t * 7 + bx * 4) * 0.035 * w;
    }
    p.needsUpdate = true;
  }
  const bob = S.y > 0.05 ? 0 : Math.abs(Math.sin(runPhase)) * 0.07;
  const rollT = sliding ? Math.min(1, Math.max(0, 1 - S.slide / SLIDE_TIME)) : 0;
  if (sliding) {
    // 缩成一团，绕「身体中心」翻转一圈：半径 0.66，最低点刚好贴地
    soldier.scale.setScalar(0.76);
    soldier.position.set(0, -0.73, 0);
    REF.pivot.position.set(S.x, 0.73, 0);
    REF.pivot.rotation.x = -Math.PI * 2 * rollT;
  } else {
    soldier.scale.setScalar(0.88);
    soldier.position.set(0, -0.9, 0);
    REF.pivot.position.set(S.x, 0.9 + S.y + bob, 0);
    REF.pivot.rotation.x = 0;
  }
  shadowMesh.position.set(S.x, 0.03, 0);
  const shScale = Math.max(0.45, 1 - S.y * 0.22);
  shadowMesh.scale.setScalar(shScale);
  shadowMesh.material.opacity = 0.34 * shScale;
  // 增益特效驱动
  FX.hat.visible = !!S.hat;
  if (S.hat) FX.hat.rotation.y += dt * 0.5;                               // 慢转，别像贴图一样死板
  FX.horn.visible = S.hornT > 0;
  if (S.hornT > 0) {
    FX.horn.rotation.y += dt * 3.2;
    FX.horn.scale.setScalar(1 + Math.sin(S.t * 6) * 0.06);
  }
  FX.shoe.visible = S.shoeT > 0;
  if (S.shoeT > 0) {
    FX.shoe.children.forEach((m, i) => {
      const ph = S.t * 12 + i * 1.7;
      if (m.isSprite) {
        m.material.opacity = 0.14 + Math.abs(Math.sin(ph)) * 0.22;
        m.scale.setScalar(0.4 + Math.abs(Math.sin(ph)) * 0.25);
      } else {
        m.material.opacity = 0.18 + Math.abs(Math.sin(ph)) * 0.42;
      }
    });
  }
  soldier.rotation.z = sliding ? 0 : Math.sin(runPhase) * 0.035;
  soldier.rotation.x = sliding ? 0 : (S.y > 0.05 ? 0.14 : 0.05);

  // —— 摄像机 ——
  const camX = S.x;
  const camY = camDist * 0.552 + S.y * 0.28 * (camDist / CAM_Z) + Math.sin(S.t * 2.4) * 0.03;
  camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 6);
  camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 5);
  camera.position.z = camDist;
  const look = new THREE.Vector3(
    S.x * 0.92 + (curveAt(travel, 52) - curveAt(travel, 0)) * 0.55,
    1.55 + S.y * 0.35,
    camLookZ
  );
  camera.lookAt(look);
  const fov = camFov + (S.pace - 1) * 5.5;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }

  // —— 路面几何 ——
  // travel 没变（开始页 / 结算页待机）就整段跳过：顶点一模一样，重算 + 上传都是白烧，
  // 而这些空转正好卡在「刚打开、还没点开始」那几帧上，点开始按钮像没反应。
  if (travel !== roadAt) {
    // 跳得很远（NaN 首帧 / ?seek 快进 / 重开一局）就两侧一起重建，否则只排一半
    const jump = !(Math.abs(travel - roadAt) <= STEP * 2);
    roadAt = travel;
    let i0 = 0, i1 = ROWS;
    if (!jump) {
      i0 = roadHalf ? ROWS >> 1 : 0;
      i1 = roadHalf ? ROWS : ROWS >> 1;
      roadHalf ^= 1;
    }
    for (let i = i0; i < i1; i++) {
      const d = i * STEP + ROW_START;   // 第一排进到镜头身后，避免路在脚边断头
      const cx = curveX(travel + d);
      const z = -d;
      const slope = (curveX(travel + d + 1) - curveX(travel + d - 1)) / 2;
      const off = slope * 0.0; // 断面不倾斜，保持版画平整
      roadPos[i * 6 + 0] = cx - ROAD_W / 2; roadPos[i * 6 + 1] = 0; roadPos[i * 6 + 2] = z;
      roadPos[i * 6 + 3] = cx + ROAD_W / 2; roadPos[i * 6 + 4] = 0; roadPos[i * 6 + 5] = z;
      roadUV[i * 4 + 1] = (travel + d) / 16; roadUV[i * 4 + 3] = (travel + d) / 16;
      // 路缘
      edgePos[i * 12 + 0] = cx - ROAD_W / 2 - 0.55; edgePos[i * 12 + 1] = 0.02; edgePos[i * 12 + 2] = z;
      edgePos[i * 12 + 3] = cx - ROAD_W / 2 + 0.1; edgePos[i * 12 + 4] = 0.02; edgePos[i * 12 + 5] = z;
      edgePos[i * 12 + 6] = cx + ROAD_W / 2 - 0.1; edgePos[i * 12 + 7] = 0.02; edgePos[i * 12 + 8] = z;
      edgePos[i * 12 + 9] = cx + ROAD_W / 2 + 0.55; edgePos[i * 12 + 10] = 0.02; edgePos[i * 12 + 11] = z;
      void off;
    }
    markRoadUpload(i0, i1);
  }

  // —— 远山视差 ——
  mountains.forEach((m, i) => {
    m.position.x = camera.position.x * (0.55 - i * 0.12) - travel * 0.02 * (1 + i * 0.3);
    if (m.material.map) m.material.map.offset.x = travel * 0.00035 * (1 + i);
  });
  clouds.forEach((c, i) => {
    c.position.x = -500 + ((i * 260 + S.t * (3 + i)) % 1600) - 320 + camera.position.x * 0.2;
    c.position.y = 150 + (i % 3) * 55 + Math.sin(S.t * 0.4 + i) * 5;
  });
  siku.position.x = -210 + camera.position.x * 0.15;
  skyMesh.position.x = camera.position.x * 0.08;

  // —— 天气 ——
  if (weather.visible) {
    const rain = zoneState.target && zoneState.target.weather === 'rain';
    const arr = wGeo.attributes.position.array;
    for (let i = 0; i < WCOUNT; i++) {
      arr[i * 3 + 1] -= (rain ? 34 : 3.2) * dt;
      arr[i * 3] -= (rain ? 5 : 1.4) * dt + Math.sin(S.t + i) * (rain ? 0.15 : 0.8) * dt;
      if (arr[i * 3 + 1] < 0) { arr[i * 3 + 1] = 34 + Math.random() * 8; arr[i * 3] = (Math.random() - 0.5) * 90; }
      if (arr[i * 3] < -45) arr[i * 3] += 90;
    }
    wGeo.attributes.position.needsUpdate = true;
    weather.position.set(camera.position.x, 0, 0);
  }

  // —— 生成（按时间，保证高速时反应窗不变） ——
  if (S.running) {
    const diff = Math.min(1, Math.min(1, Math.max(0, S.pace - 1) / 1.9) * 0.58 + Math.min(1, S.li / 12000) * 0.42);
    spawnAccum += dt;
    if (!S.arrived && spawnAccum > 0.88 - 0.44 * diff) { spawnAccum = 0; spawnObstacle(ZONES[Math.max(0, curZoneIdx)]); }
    pickAccum += dt;
    if (!S.arrived && pickAccum > 1.7 - 0.45 * diff) { pickAccum = 0; spawnPicks(); }
    propAccum += dt;
    if (propAccum > 0.13) { propAccum = 0; spawnProp(ZONES[Math.max(0, curZoneIdx)]); }
  }

  // —— 自动驾驶（回归测试） ——
  if (S.bot && S.running) {
    const near = (ln) => {
      let best = null;
      for (const o of obPool) {
        if (!o.active || o.lane !== ln || o.d < 1 || o.d > 34) continue;
        if (!best || o.d < best.d) best = o;
      }
      return best;
    };
    const cur = near(S.lane);
    if (cur && cur.d < 16) {
      const scores = [0, 1, 2].map((ln) => { const o = near(ln); return o ? o.d : 999; });
      let bestLane = S.lane;
      for (const ln of [0, 1, 2]) if (scores[ln] > scores[bestLane] + 2) bestLane = ln;
      if (bestLane !== S.lane && Math.abs(bestLane - S.lane) === 1) S.lane = bestLane;
      else if (cur.d < 12) {
        if (cur.jumpable && S.y <= 0.01 && cur.d < 9) jump();
        else if (cur.slideOk && cur.d < 8) setSlide(true);
      }
    }
    if (!near(S.lane) || near(S.lane).d > 20) {
      for (const ln of [S.lane - 1, S.lane + 1]) {
        if (ln < 0 || ln > 2) continue;
        const o = near(ln);
        if (o && o.d > 6 && o.d < 16 && o.jumpable) { S.lane = ln; break; }
      }
    }
  }

  // —— 障碍推进与碰撞 ——
  for (let i = obPool.length - 1; i >= 0; i--) {
    const o = obPool[i];
    if (!o.active) continue;
    const prevD = o.d;
    o.d -= worldSpeed * dt;
    if (o.d < -26) { o.active = false; o.mesh.visible = false; o.tested = false; o.counted = false; continue; }
    const cx = LANES[o.lane] + curveAt(travel, o.d);
    o.mesh.position.set(cx, 0, -o.d);

    // 在重叠窗口内持续判定：只要有任何一帧是「躲开」状态，就算过去了
    if (S.running && !o.tested) {
      const inLane = Math.abs(S.xRoad - LANES[o.lane]) < 1.2;
      const clearNow =
        !inLane ||
        (o.jumpable && (S.y > 0.9 || S.jumpGrace > 0)) ||
        (o.slideOk && S.slide > 0);
      if (clearNow && o.d < 2.0 && o.d > -2.0) o.cleared = true;
      if (o.d <= -1.2) {
        o.tested = true;
        if (o.cleared) { S.streak++; S.dodged++; }
        else hit();
      }
    }
  }

  // —— 收集物：推进 / 军号吸附 / 拾取 ——
  // 一套机制，不叠补丁：
  //   · p.d 是"距离玩家多远"，每帧统一减去世界推进
  //   · 军号锁定后，p.d 朝 0 收敛（等于抵消滚动），x/y 同时朝玩家胸口收敛
  //   · 拾取只用一条判定：贴身球（被吸过来的用小球，路过的用原来的横向/纵向阈值）
  const MAG_RANGE = 16, MAG_SIDE = 5.8, MAG_UP = 3.4, MAG_PULL = 11;   // SIDE 必须 > 车道间距 5.2，否则对面车道吸不到
  for (let i = pickPool.length - 1; i >= 0; i--) {
    const p = pickPool[i];
    if (!p.active) continue;

    const prevD = p.d;
    p.d -= worldSpeed * dt;

    // ① 军号：只吸红星，进入范围即锁定
    if (p.type === 'star' && !p.magnet && S.hornT > 0 && S.running) {
      // 判定用"道路坐标"（S.xRoad 就是这个空间），别拿世界坐标直接减
      const roadX = LANES[p.lane] + curveAt(travel, p.d) - curveAtPlayer;
      if (p.d < MAG_RANGE && p.d > 0 &&
          Math.abs(roadX - S.xRoad) < MAG_SIDE &&
          Math.abs(p.baseY - (S.y + 0.9)) < MAG_UP) {
        p.magnet = true;
      }
    }

    // ② 位置：被吸的朝玩家收敛，其余沿车道后退
    if (p.magnet) {
      const k = Math.min(1, dt * MAG_PULL);
      p.d += (0 - p.d) * k;                                   // 距离朝 0 收敛
      p.mesh.position.x += (S.x - p.mesh.position.x) * k;   // 玩家世界坐标是 S.x，S.xRoad 是道路坐标
      p.mesh.position.y += ((S.y + 0.9) - p.mesh.position.y) * k;
      p.mesh.position.z = -p.d;
    } else {
      p.mesh.position.set(LANES[p.lane] + curveAt(travel, p.d),
                          p.baseY + Math.sin(S.t * 3 + p.d) * 0.12, -p.d);
    }
    p.mesh.rotation.y += dt * 2.4;
    if (p.mesh.userData.spin) p.mesh.userData.spin.rotation.z += dt * 3.2;

    // ③ 拾取：扫掠窗口（防掉帧跳过）+ 横向/纵向
    const roadXNow = p.magnet ? (p.mesh.position.x - curveAtPlayer) : LANES[p.lane];
    const dx = roadXNow - S.xRoad;
    const dy = p.mesh.position.y - (S.y + 0.9);
    const crossed = prevD > -1.2 && p.d < 1.2;
    const reach = p.magnet ? (Math.hypot(dx, dy) < 1.05) : (Math.abs(dx) < 1.3 && Math.abs(dy) < 1.7);
    // 被吸过来的只要贴身就无条件吃掉，避免它收敛在人物身上却没判定成功（表现为"身边挂个巨星"）
    const grazed = p.magnet && Math.abs(p.d) < 1.2;
    if (S.running && (grazed || (crossed && reach))) {
      p.active = false; p.mesh.visible = false; p.magnet = false;
      if (p.type !== 'star') S.tierGot[PICKS[p.type].tier - 1]++;
      if (p.type === 'star') { S.stars++; Audio_.star(); }
      else if (p.type === 'shoe') { S.shoeT = 6; Audio_.star(); }
      else if (p.type === 'horn') { S.hornT = 10; Audio_.star(); }
      else { S.hat = true; Audio_.star(); }   // 斗笠：永久护盾，只挡一次；已有则不叠
      continue;
    }

    // ④ 回收：擦过人物就立刻藏，别让它退到相机前被放大成"身后一个巨星"
    // （相机在 z≈9.2，收集物 d 从 0 退到 -14 要 0.5 秒左右，正好卡在人身后糊满画面）
    if (p.d < -2.5) { p.active = false; p.mesh.visible = false; p.magnet = false; }
  }

  // —— 装饰推进 ——
  props.forEach((p) => {
    if (!p.mesh || !p.mesh.visible) return;
    p.d -= worldSpeed * dt;
    if (p.d < -30) { p.mesh.visible = false; return; }
    p.mesh.position.x = p.side * p.off + curveAt(travel, p.d);
    p.mesh.position.z = -p.d;
  });

  // —— 里程碑 ——
  while (S.mileIdx < MILESTONES.length && S.li >= MILESTONES[S.mileIdx].li - 0.5) {
    const M = MILESTONES[S.mileIdx];
    showMile(M, S.mileIdx);
    Audio_.mile();
    S.mileIdx++;
    if (M.li >= LI_TOTAL) {
      // 吴起镇到了：不再有障碍和道具，画面就停在门楼前
      S.arrived = true;
      for (const o of obPool) { o.active = false; if (o.mesh) o.mesh.visible = false; }
      for (const p of pickPool) { p.active = false; p.magnet = false; if (p.mesh) p.mesh.visible = false; }   // 池槽的 mesh 是懒创建的，可能是 null
      S.endAt = S.t + 3.6;
    }
  }
  gates.forEach((g, i) => {
    if (i === 0) { g.visible = false; return; }   // 起点门不摆（开局直接用卡片交代）
    const M = MILESTONES[i];
    const last = i === MILESTONES.length - 1;
    const pinned = S.arrived && last;                    // 冲线后门楼钉在正前方 = 结束画面
    const d = pinned ? 11 : (M.li - S.li) * M_PER_LI;
    const op = pinned ? 1 : Math.min(1, Math.max(0, (d - 3) / 10));   // 贴近时淡出，别糊住镜头
    g.visible = op > 0.02;
    if (g.visible) {
      g.userData.mats.forEach((m) => { m.opacity = op; m.depthWrite = op > 0.98; });
      g.position.set(curveAt(travel, Math.max(0, d)), 0, -d);
      g.children.forEach((c) => {
        if (c.material && c.material.map === TEX.flag) {
          c.rotation.y = Math.sin(S.t * 3 + i) * 0.35;
        }
      });
    }
  });
  syncGateLabels();

  if (S.openingCard > 0) {
    S.openingCard -= dt;
    if (S.openingCard <= 0) showMile(MILESTONES[0], 0);
  }

  // —— 计时器 ——
  if (tipTimer > 0) { tipTimer -= dt; if (tipTimer <= 0) hud.tip.classList.remove('on'); }

  if (S.running) updateHud(dt);
  if (S.running && S.endAt && S.t > S.endAt) { S.endAt = 0; endGame(); }
}

/* ---------------- 主循环启动 ---------------- */
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  if (!S.paused && (S.running || !S.over)) update(dt);   // 结算后别再往前推，否则卡片会弹到结算页上
  renderer.render(scene, camera);
}
function syncViewport() {
  fitCamera();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', syncViewport);
addEventListener('orientationchange', () => setTimeout(syncViewport, 120));

/* 起始静态画面 */
resetGame();
updateHud(0);
loop();

/* 调试：?auto=1 自动开局；?seek=里数 快进；?god=1 免伤（截图 / 回归测试用） */
S.god = Q.has('god') && Q.get('god') !== '0';
if (Q.has('over')) { $('start').classList.add('hide'); $('start').style.display = 'none'; S.li = parseFloat(Q.get('over')); S.maxSpeed = 170; S.stars = 12; S.dodged = 40; endGame(); }   // 调试：直接看某个里程的结算页
S.bot = Q.has('bot');
S.forcePick = Q.get('pick') || null;
S.forceOb = Q.get('ob') || null;   // ?ob=spike 只刷这一种障碍   // ?pick=shoe|star|food 只刷一种（截图/调试）
S.poseSlide = Q.get('pose') === 'slide';
if (Q.has('auto') || Q.has('seek') || Q.has('sim')) {
  startGame();
  if (Q.has('seek')) {
    document.getElementById('start').style.display = 'none';   // 截图时去掉淡出残影
    document.getElementById('tip').style.display = 'none';
  }
  if (Q.get('buff') === 'shoe') S.shoeT = 9;      // 调试：常驻草鞋状态
  // ?bot=1&sim=600 —— 不依赖 rAF，直接以 1/60 秒步进模拟，用于难度回归
  if (Q.has('sim')) {
    const steps = Math.round(parseFloat(Q.get('sim') || '600') * 60);
    let i = 0;
    for (; i < steps && S.running; i++) update(1 / 60);
    const el = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'bot-report' }));
    el.style.display = 'none';
    el.textContent = 'SIM ' + JSON.stringify({ li: Math.round(S.li), sec: +(i / 60).toFixed(1), dodged: S.dodged, stars: S.stars, maxSpeed: Math.round(S.maxSpeed), over: S.over });
  } else {
  const seek = parseFloat(Q.get('seek') || '0');
  const report = () => {
    const el = document.getElementById('bot-report') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'bot-report' }));
    el.style.display = 'none';
    el.textContent = JSON.stringify({
      li: Math.round(S.li), maxSpeed: Math.round(S.maxSpeed), stars: S.stars, dodged: S.dodged,
      mile: S.mileIdx, over: S.over, done: S.li >= LI_TOTAL - 0.5, tiers: S.tierGot,
      picks: pickPool.filter((x) => x.active).length, obs: obPool.filter((x) => x.active).length,
      bgm: Audio_.bgmState(),
    });
  };
  if (seek > 0) {
    const n = Math.min(120000, Math.round((seek / (LI_PER_SEC * 1)) * 60));
    for (let i = 0; i < n && S.li < seek; i++) update(1 / 60);
  }
  if (Q.has('lineup')) {   // 四种道具一字排开（截图对照用）
    ['star', 'food', 'shoe'].forEach((t, i) => {
      const slot = getPickMesh(t);
      slot.active = true; slot.tested = false; slot.d = 9 + i * 5; slot.lane = [0, 1, 2, 0][i];
      slot.baseY = 1.35; slot.mesh.visible = true;
    });
  }
  report();
  setTimeout(report, 1600);   // 让定时器/音频跑一会儿再报一次
  }
}

/* ---------------- 按钮 ---------------- */
// 开始按钮的点击由 index.html 里的早期监听收下（三件套还没加载完就先记进 __czQueued），
// 这里只管把入口交出去、并把排队的那一下补上 —— 否则 module 就绪前的点击会直接丢掉。
window.__czStart = startGame;
if (window.__czQueued) { window.__czQueued = 0; startGame(); }
$('againBtn').addEventListener('click', (e) => { e.stopPropagation(); startGame(); });

/* ---------------- 自检（?selftest=1） ---------------- */
window.__game = { S, MILESTONES, ZONES, curveX, LI_TOTAL, SPEED_MAX, DAYS, M_PER_LI, pickPool, obPool, gates, FX, roadGeo };
if (location.search.includes('selftest')) {
  const log = [];
  const ok = (c, m) => log.push((c ? 'ok   ' : 'FAIL ') + m);
  ok(Math.abs(25000 / 368 - 67.934) < 0.01, '平均 68 里/日');
  ok(MILESTONES.every((m, i) => i === 0 || m.li > MILESTONES[i - 1].li), '里程碑顺序递增');
  ok(MILESTONES[MILESTONES.length - 1].li === 25000, '终点 25000 里');
  // 静态提示条必须与 MILESTONES 逐条对齐：两边一旦漂移，游戏里弹出的里程碑就是错的
  const tipItems = document.querySelectorAll('#tip .tip-item[data-tip^="mile-"]');
  ok(tipItems.length === MILESTONES.length, '提示条条数 = 里程碑数');
  ok(MILESTONES.every((m, i) => {
    const el = document.querySelector(`#tip .tip-item[data-tip="mile-${i}"]`);
    return el
      && el.querySelector('.tip-date').textContent === m.date
      && el.querySelector('.tip-name').textContent === m.name
      && el.querySelector('.tip-li').textContent === `${fmt(m.li)} 里`;
  }), '提示条文本与 MILESTONES 一致');
  // 门楼匾额文字已从 canvas 搬到 DOM（canvas 里的像素字浏览器翻译不到），两份同样不能漂
  const gateEls = document.querySelectorAll('#gateLabels .gate-label');
  ok(gateEls.length === MILESTONES.length
    && [...gateEls].every((el, i) => el.textContent.trim() === MILESTONES[i].name), '门楼匾额 DOM 与 MILESTONES 一致');
  // 地貌必须在对应门楼那一刻切开，否则「巧渡金沙江」时窗外还是赤水的赭黄，或「翻越夹金山」还没上山就下雪。
  // 陕北黄土是唯一例外：它没有对应门楼（腊子口之后 290 里进陕北，再 800 里到吴起镇）。
  const zoneDrift = ZONES.filter((z, i) => i > 0 && z.name !== '陕北黄土' && !MILESTONES.some((m) => m.li === z.li));
  ok(zoneDrift.length === 0, '地貌切换点都落在门楼上' + (zoneDrift.length ? '：' + zoneDrift.map((z) => z.name).join('、') : ''));
  ok(ZONES.every((z, i) => i === 0 || z.li > ZONES[i - 1].li), '地貌阈值递增');
  const zoneAt = (li) => ZONES[zoneFor(li)];
  ok(zoneAt(13330).name === '金沙江' && zoneAt(14880).name === '大渡河'
    && zoneAt(15800).name === '夹金山' && zoneAt(19150).name === '松潘草地'
    && zoneAt(22910).name === '腊子口' && zoneAt(25000).name === '陕北黄土', '关键门楼处的景名对得上');
  ok(Math.abs((1 + 0.70 + 0.80 + 1.03) * 68 - 240) < 1.5, '末段拉满 = 240 里/日');
  ok(SPEED_MAX / 68 <= (1 + 0.70 + 0.80 + 1.03) + 1e-9, '速度上限在可达区间内');
  ok(M_PER_LI * 25000 > 5000 && M_PER_LI * 25000 < 7000, '世界路程 5-7 公里');
  ok(MILESTONES.some((m) => m.name === '飞夺泸定桥'), '含飞夺泸定桥');
  ok(Math.abs(curveX(1) - curveX(0)) < 1, '弯道连续');
  // 背景乐：8 句 × 16 步结构完整，一轮循环够长（不然就是两小节无限卡带）
  const bg = Audio_.bgmState();
  ok(bg.phrases >= 2 && bg.loopSec >= 8, `背景乐一轮 ${bg.phrases} 句 / ${bg.loopSec} 秒`);
  ok(bg.badNotes.length === 0, '背景乐音名都在音高表里' + (bg.badNotes.length ? '：' + bg.badNotes.join('、') : ''));
  // 跳跃穿越测试：在 d=trigger 处按跳，看障碍最终是「过」还是「撞」
  const jumpProbe = (trigger) => {
    resetGame(); S.running = true; S.god = false;
    S.y = 0; S.vy = 0; S.jumpBuffer = 0; S.jumpGrace = 0; S.slide = 0;   // 清掉上一轮残留的起跳缓冲
    obPool.forEach((o) => { o.active = false; if (o.mesh) o.mesh.visible = false; });
    const slot = getObMesh({ t: 'rock' }, ZONES[0]);
    if (!slot) return 'no-slot';
    slot.active = true; slot.tested = false; slot.cleared = false; slot.lane = 1; slot.d = 20;
    slot.jumpable = true; slot.slideOk = false; slot.mesh.visible = true;
    let pressed = false;
    for (let i = 0; i < 600 && !slot.tested; i++) {
      if (!pressed && slot.d <= trigger) { pressed = true; jump(); }
      update(1 / 60);
    }
    return slot.cleared ? 'pass' : 'hit';
  };
  // 公平性回归：模拟 180 秒，逐米扫描前方，任何位置都不允许三条道同时被堵死
  const fairProbe = () => {
    resetGame(); S.running = true; S.god = true;
    S.y = 0; S.vy = 0; S.jumpBuffer = 0; S.jumpGrace = 0;
    let bad = 0, worstAt = 0;
    for (let i = 0; i < 60 * 180 && S.running; i++) {
      update(1 / 60);
      if (i % 6) continue;
      for (let d = 3; d <= 36; d += 1) {
        let blocked = 0;
        for (let ln = 0; ln < 3; ln++) {
          if (obPool.some((o) => o.active && o.lane === ln && Math.abs(o.d - d) < 1.4)) blocked++;
        }
        if (blocked >= 3) {
          bad++; worstAt = Math.round(S.li);
          if (!window.__fairDetail) {
            window.__fairDetail = `li${Math.round(S.li)} d${d} :: ` + obPool.filter((o) => o.active && Math.abs(o.d - d) < 1.4)
              .map((o) => `ln${o.lane}@${o.d.toFixed(1)}${o.jumpable ? 'J' : ''}${o.slideOk ? 'S' : ''}`).join(' ');
          }
          break;
        }
      }
    }
    return { bad, worstAt };
  };
  const fair = fairProbe();
  ok(fair.bad === 0, `全程无三道同时堵死 (违例 ${fair.bad} 次${fair.bad ? '，里程 ' + fair.worstAt : ''})`);
  // 路面缓存 + 分帧：跑一段后顶点必须仍与曲线一致，否则「只更新一半」会留接缝
  {
    resetGame(); S.running = true; S.god = true;
    for (let i = 0; i < 90; i++) update(1 / 60);
    const pos = roadGeo.attributes.position.array, tr = S.li * M_PER_LI;
    let worst = 0;
    for (let i = 0; i < ROWS; i++) {
      const cx = curveX(tr + (i * STEP + ROW_START));
      worst = Math.max(worst, Math.abs(pos[i * 6] - (cx - ROAD_W / 2)), Math.abs(pos[i * 6 + 3] - (cx + ROAD_W / 2)));
    }
    ok(worst < 0.2, `路面顶点与曲线一致（误差 ${worst.toFixed(3)} 米）`);
  }

  const probes = [18, 12, 8, 5, 3, 2, 1, 0, -1];
  const res = probes.map((t) => `${t}:${jumpProbe(t)}`).join(' ');
  ok(jumpProbe(5) === 'pass', `提前跳跃能过 (${res})`);
  ok(jumpProbe(-99) === 'hit', `完全不跳会撞 (${res})`);   // -99 = 永不按跳，-1 是「撞上后再跳」不算
  const fails = log.filter((l) => l.startsWith('FAIL'));
  document.title = fails.length ? 'SELFTEST FAIL: ' + fails.join(' | ') + ' :: ' + (window.__fairDetail || '') : 'SELFTEST PASS';
  window.__selftest = log;
  console.log(log.join('\n'));
}
