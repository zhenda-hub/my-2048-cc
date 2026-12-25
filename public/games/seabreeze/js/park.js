// Static park content: grounds, entrance, main street stalls, central garden, beach, pier, lighthouse,
// shared street furniture builders (also used by rides.js / npc.js).
import * as THREE from '../../vendor/three/three.module.js';
import { GeoBuilder, walkH, natH, shoreX, northShore, southShore, ISLANDS } from './world.js';
import { rng, drawSignText } from './textures.js';
import { RENTAL_MARKS } from './vehicles.js';

// ============================ shared furniture ============================
export function lamp(B, col, fx, x, z, o = {}) {
  const h = o.h || 5.0, ry = o.ry || 0, y0 = o.y || 0;
  B.cylB('concreteDark', 0.24, 0.32, 0.45, x, y0, z, { seg: 8 });
  B.cylB('steelDark', 0.065, 0.11, h, x, y0 + 0.45, z, { seg: 8 });
  B.cyl('brass', 0.13, 0.13, 0.12, x, y0 + 0.64, z, { seg: 8 });
  B.cyl('brass', 0.1, 0.1, 0.1, x, y0 + 0.45 + h - 0.3, z, { seg: 8 });
  const top = y0 + 0.45 + h;
  const dirs = o.double ? [1, -1] : [o.side ?? 1];
  for (const d of dirs) {
    const ax = Math.cos(ry) * d, az = -Math.sin(ry) * d;
    B.tube('steelDark', [[x, top - 0.32, z], [x + ax * 0.4, top - 0.12, z + az * 0.4], [x + ax * 0.9, top + 0.12, z + az * 0.9]], 0.035, { radial: 5, step: 0.6 });
    const lx = x + ax * 0.9, lz = z + az * 0.9;
    B.cylB('steelDark', 0.2, 0.25, 0.08, lx, top + 0.06, lz, { seg: 8 });
    B.cyl('glassLamp', 0.19, 0.13, 0.46, lx, top - 0.18, lz, { seg: 8 });
    B.cyl('steelDark', 0.03, 0.24, 0.2, lx, top + 0.18, lz, { seg: 8 });
    B.sphere('bulbWarm', 0.11, lx, top - 0.18, lz, { seg: 6 });
    fx.bulbs.push(lx, top - 0.18, lz);
  }
  if (o.banner) {
    const bx = x + Math.cos(ry) * 0.6, bz = z - Math.sin(ry) * 0.6;
    B.box('brass', 0.62, 0.04, 0.04, bx, top - 2.25, bz);
    B.plane(o.bannerMat || 'fabricCoral', 0.52, 1.4, bx, top - 2.98, bz, 0, ry, 0);
  }
  if (col) col.addCircle(x, z, 0.24, 'lamp');
}

export function fence(B, col, x1, z1, x2, z2, o = {}) {
  const h = o.h ?? 1.05, mat = o.mat || 'steelWhite', y0 = o.y || 0;
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < 0.4) return;
  const n = Math.max(1, Math.round(len / (o.step || 2.4)));
  for (let i = 0; i <= n; i++) { const t = i / n; B.boxB(mat, 0.085, h + 0.06, 0.085, x1 + dx * t, y0, z1 + dz * t); }
  B.beam(mat, [x1, y0 + h, z1], [x2, y0 + h, z2], 0.07, 0.07);
  B.beam(mat, [x1, y0 + h * 0.55, z1], [x2, y0 + h * 0.55, z2], 0.05, 0.05);
  if (o.picket) { const m = Math.round(len / 0.3); for (let i = 1; i < m; i++) { const t = i / m; B.boxB(mat, 0.03, h - 0.14, 0.03, x1 + dx * t, y0 + 0.06, z1 + dz * t); } }
  if (o.collide !== false && col) { const seg = col.addSeg(x1, z1, x2, z2, 0.14, 'fence'); if (seg) seg.camTop = y0 + h + 0.15; }
}
// Fence along an arc (angles in radians, measured in XZ: x = cx + R cos a, z = cz + R sin a)
export function fenceArc(B, col, cx, cz, R, a0, a1, o = {}) {
  const n = Math.max(1, Math.round(Math.abs(a1 - a0) * R / 2.4));
  for (let i = 0; i < n; i++) {
    const s = a0 + (a1 - a0) * i / n, e = a0 + (a1 - a0) * (i + 1) / n;
    fence(B, col, cx + Math.cos(s) * R, cz + Math.sin(s) * R, cx + Math.cos(e) * R, cz + Math.sin(e) * R, o);
  }
}

export function bench(B, col, x, z, ry, o = {}) {
  const y0 = o.y || 0;
  B.pushFrame(x, y0, z, ry);
  for (const sx of [-0.78, 0.78]) {
    B.box('steelDark', 0.08, 0.44, 0.5, sx, 0.22, 0.02);
    B.box('steelDark', 0.08, 0.52, 0.08, sx, 0.68, -0.25, 0, -0.2);
    B.box('steelDark', 0.08, 0.05, 0.56, sx, 0.6, 0.02);
  }
  for (let i = 0; i < 3; i++) B.box('planks', 1.82, 0.05, 0.14, 0, 0.46, -0.12 + i * 0.16);
  for (let i = 0; i < 3; i++) B.box('planks', 1.82, 0.13, 0.045, 0, 0.67 + i * 0.16, -0.24 - i * 0.045, 0, -0.2);
  B.popFrame();
  if (col) col.addBox(x, z, 0.95, 0.34, ry, 'bench', y0 + 0.5);
}

// Beach sun lounger (interactive: lie down and rest). Local frame: foot end at +z, tilted backrest at -z.
export function sunLounger(B, col, x, z, ry, o = {}) {
  const y0 = o.y || 0, frame = 'steelWhite', pad = o.pad || 'fabricCoral';
  B.pushFrame(x, y0, z, ry);
  for (const sx of [-0.32, 0.32]) {
    B.box(frame, 0.06, 0.06, 1.55, sx, 0.3, 0.08);
    for (const lz of [-0.45, 0.34, 0.8]) B.box(frame, 0.07, 0.3, 0.07, sx, 0.15, lz);
  }
  B.box('planks', 0.68, 0.06, 1.05, 0, 0.34, 0.38);                        // flat bed
  B.box('planks', 0.68, 0.06, 0.72, 0, 0.52, -0.62, 0, 0.62);              // tilted backrest
  B.box(pad, 0.62, 0.05, 0.98, 0, 0.395, 0.38);                            // cushion
  B.box(pad, 0.62, 0.05, 0.66, 0, 0.575, -0.615, 0, 0.62);
  B.box('fabricTeal', 0.42, 0.03, 0.22, 0.08, 0.44, 0.8);                  // folded towel
  B.box('canvasCream', 0.4, 0.07, 0.2, 0, 0.74, -0.86, 0, 0.62);           // head pillow
  B.popFrame();
  if (col) col.addBox(x, z, 0.45, 0.95, ry, 'lounger', y0 + 0.42);
}

export function bin(B, col, x, z, o = {}) {
  const y0 = o.y || 0, m = o.mat || 'steelTeal';
  B.cylB('steelDark', 0.3, 0.26, 0.08, x, y0, z, { seg: 10 });
  B.cylB(m, 0.3, 0.26, 0.82, x, y0 + 0.08, z, { seg: 10 });
  B.cyl('steelDark', 0.33, 0.33, 0.07, x, y0 + 0.92, z, { seg: 10 });
  B.cyl('steelDark', 0.1, 0.26, 0.12, x, y0 + 1.02, z, { seg: 10 });
  if (col) { const bc = col.addCircle(x, z, 0.34, 'bin'); bc.camTop = y0 + 1.15; }
}

// Flower blob cluster in the current frame (y is the height of the soil surface)
export function flowers(B, n, seed, rx, rz, y) {
  const r = rng(seed);
  const mats = ['steelCoral', 'steelYellow', 'steelWhite', 'stuccoCoral', 'steelMint', 'neonPink'];
  for (let i = 0; i < n; i++) {
    B.box('hedge', 0.3, 0.14, 0.3, (r() - 0.5) * rx, y + 0.05, (r() - 0.5) * rz, r() * 3);
    const m = mats[(r() * (r() < 0.9 ? 5 : 6)) | 0];
    B.sphere(m, 0.07 + r() * 0.07, (r() - 0.5) * rx, y + 0.2 + r() * 0.14, (r() - 0.5) * rz, { seg: 5 });
  }
}
export function planter(B, col, x, z, w, d, ry = 0, o = {}) {
  const h = o.h || 0.5, y0 = o.y || 0;
  B.pushFrame(x, y0, z, ry);
  B.box('concrete', w, h, d, 0, h / 2, 0);
  B.box('curb', w + 0.14, 0.09, d + 0.14, 0, h + 0.01, 0);
  B.box('soil', w - 0.2, 0.08, d - 0.2, 0, h + 0.05, 0);
  if (o.flowers !== false) flowers(B, Math.max(4, Math.round(w * d * 1.6)), o.seed || 7, w - 0.5, d - 0.5, h + 0.08);
  if (o.shrub) { for (let i = 0; i < 3; i++) B.sphere('hedge', 0.42 + (i % 2) * 0.12, (i - 1) * w * 0.26, h + 0.42, 0, { seg: 7 }); }
  B.popFrame();
  if (col) col.addBox(x, z, w / 2 + 0.06, d / 2 + 0.06, ry, 'planter', y0 + h + 0.1);
}
export function hedgeRow(B, col, x, z, w, d, h = 0.85, ry = 0) {
  B.boxB('hedge', w, h, d, x, 0, z, ry);
  B.boxB('hedge', w * 0.96, 0.12, d * 0.9, x, h, z, ry);
  if (col) { const hb = col.addBox(x, z, w / 2, d / 2, ry, 'hedge'); hb.camTop = h + 0.15; }
}
export function treeRound(B, col, x, z, s = 1, o = {}) {
  const y0 = o.y || 0, seed = (x * 13.7 + z * 7.3) | 0;
  const r = rng(Math.abs(seed) + 3);
  B.cylB('bark', 0.13 * s, 0.24 * s, 2.9 * s, x, y0, z, { seg: 7 });
  B.cylB('bark', 0.08 * s, 0.13 * s, 1.3 * s, x + 0.45 * s, y0 + 2.0 * s, z, { seg: 6, rz: -0.55 });
  const blobs = [[0, 4.3, 0, 1.75], [0.95, 3.8, 0.35, 1.25], [-0.9, 3.9, -0.3, 1.3], [0.2, 5.3, -0.2, 1.2], [-0.3, 4.1, 0.95, 1.15], [0.35, 3.6, -0.9, 1.1]];
  for (const [bx, by, bz, br] of blobs) {
    const j = 0.85 + r() * 0.3;
    B.sphere('hedge', br * s * j, x + bx * s, y0 + by * s, z + bz * s, { seg: 7, sy: 0.88 });
  }
  if (col) col.addCircle(x, z, 0.32 * s, 'tree');
}
export function treePine(B, col, x, z, s = 1, o = {}) {
  const y0 = o.y || 0;
  B.cylB('bark', 0.1 * s, 0.2 * s, 2.2 * s, x, y0, z, { seg: 6 });
  for (let i = 0; i < 4; i++) B.cyl('hedge', 0.03, (1.8 - i * 0.36) * s, 2.0 * s, x, y0 + (2.5 + i * 1.22) * s, z, { seg: 8, ry: i * 0.8 });
  if (col) col.addCircle(x, z, 0.28 * s, 'tree');
}
export function palm(B, col, x, z, s = 1, ry = 0, o = {}) {
  const y0 = o.y || 0, dx = Math.cos(ry), dz = -Math.sin(ry);
  const pts = [];
  for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([x + dx * 1.0 * s * t * t, y0 + 5.0 * s * t, z + dz * 1.0 * s * t * t]); }
  B.tube('bark', pts, 0.17 * s, { radial: 6, step: 0.8 });
  const tx = x + dx * 1.0 * s, ty = y0 + 5.0 * s, tz = z + dz * 1.0 * s;
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2 + ry * 0.7, droop = 0.28 + (k % 2) * 0.3;
    B.geo('hedge', new THREE.SphereGeometry(1, 6, 4), tx + Math.cos(a) * 1.45 * s, ty + 0.1 * s - droop * 0.55 * s, tz + Math.sin(a) * 1.45 * s, 0, -a, -droop, 1.75 * s, 0.07 * s, 0.36 * s);
    B.geo('hedge', new THREE.SphereGeometry(1, 5, 3), tx + Math.cos(a + 0.25) * 1.15 * s, ty - 0.05 * s - droop * 0.4 * s, tz + Math.sin(a + 0.25) * 1.15 * s, 0, -(a + 0.25), -droop * 0.7, 1.25 * s, 0.06 * s, 0.28 * s);
  }
  for (let k = 0; k < 3; k++) B.sphere('bark', 0.14 * s, tx + Math.cos(k * 2.1) * 0.26 * s, ty - 0.22 * s, tz + Math.sin(k * 2.1) * 0.26 * s, { seg: 6 });
  if (col) col.addCircle(x, z, 0.3 * s, 'tree');
}
// English second line for every wayfinding blade (navigation signposts are bilingual like all other signage).
const SIGNPOST_EN = {
  '主街 · 摩天轮': 'Main Street · Ferris Wheel',
  '游客中心 →': 'Visitor Centre →',
  '海滨栈道 →': 'Seaside Boardwalk →',
  '机械游乐区 ←': 'Thrill Zone ←',
  '中央花园 ↑': 'Central Garden ↑',
  '海滨沙滩 →': 'Beach →',
  '主街 · 市集 ↑': 'Main Street · Market ↑',
  '摩天轮 ←': 'Ferris Wheel ←',
  '灯塔 →': 'Lighthouse →',
  '喷泉广场 ↑': 'Fountain Plaza ↑',
  '过山车 ↑': 'Coaster ↑',
  '摩天轮 ↖': 'Ferris Wheel ↖',
  '沙滩 · 栈道 →': 'Beach · Boardwalk →',
  '灯塔 ↗': 'Lighthouse ↗',
  '金湾沙滩': 'Golden Bay Beach',
  '灯塔 · 冲浪铺 →': 'Lighthouse · Surf Shack →',
  '海滨舞台 ↑': 'Beach Stage ↑',
  '沙滩入口 →': 'Beach Entrance →',
  '栈桥 · 码头 ↑': 'Pier · Wharf ↑',
  '中央花园 ←': 'Central Garden ←',
  '怒海狂涛 · 过山车 →': 'Raging Tide Coaster →',
  '碰碰车 →': 'Bumper Cars →',
  '海风之眼 ↑': 'Breeze Eye ↑',
  '怒海狂涛 ↑': 'Raging Tide ↑',
  '碰碰车 ↖': 'Bumper Cars ↖',
};
// Fallback token translator so a newly added blade still gets an English line (unknown CJK stays visible to the audit).
const SIGNPOST_TOKENS = [
  ['怒海狂涛', 'Raging Tide'], ['摩天轮', 'Ferris Wheel'], ['海风之眼', 'Breeze Eye'], ['游客中心', 'Visitor Centre'],
  ['海滨栈道', 'Seaside Boardwalk'], ['机械游乐区', 'Thrill Zone'], ['中央花园', 'Central Garden'], ['喷泉广场', 'Fountain Plaza'],
  ['海滨沙滩', 'Beach'], ['金湾沙滩', 'Golden Bay Beach'], ['海滨舞台', 'Beach Stage'], ['沙滩入口', 'Beach Entrance'],
  ['冲浪铺', 'Surf Shack'], ['过山车', 'Coaster'], ['碰碰车', 'Bumper Cars'], ['栈桥', 'Pier'], ['码头', 'Wharf'],
  ['主街', 'Main Street'], ['市集', 'Market'], ['灯塔', 'Lighthouse'], ['沙滩', 'Beach'], ['栈道', 'Boardwalk'],
  [' · ', ' · '], [' ←', ' ←'], [' →', ' →'], [' ↑', ' ↑'], [' ↖', ' ↖'], [' ↗', ' ↗'],
];
function signpostEn(t) {
  if (SIGNPOST_EN[t]) return SIGNPOST_EN[t];
  let s = t;
  for (const [zh, en] of SIGNPOST_TOKENS) s = s.split(zh).join(en);
  return s;
}
export function signpost(B, col, x, z, ry, items) {
  B.cylB('steelDark', 0.055, 0.075, 3.2, x, 0, z, { seg: 8 });
  B.sphere('brass', 0.11, x, 3.25, z, { seg: 8 });
  items.forEach((it, i) => {
    const yy = 2.95 - i * 0.46, off = (i % 2 ? 1 : -1) * 0.5;
    const a = ry + off;
    B.sign(it.t, { bg: it.bg || '#1f3556', fg: '#fff6e0', accent: it.accent || '#f2b84b', sub: it.sub || signpostEn(it.t) }, 1.75, 0.44, x + Math.sin(a) * 0.08, yy, z + Math.cos(a) * 0.08, a);
  });
  if (col) col.addCircle(x, z, 0.16, 'sign');
}

// Stalls + kiosks registered by buildPark() so drawParkMap() can mark them on the minimap / map board.
const stallMarks = [];

// Interactive rest spots: benches ('sit') and sun loungers ('lie'). Also used by islands.js so the offshore islands
// get real sit / lie rest points (ids keep counting bench1.. / lounge1.. across the whole park).
const restCount = { bench: 0, lounge: 0 };
export function resetRestCounts() { restCount.bench = 0; restCount.lounge = 0; }
export function pushRestPoint(inter, kind, x, z, ry, y0, o = {}) {
  const isLie = kind === 'lie';
  const prefix = isLie ? 'lounge' : 'bench';
  const id = prefix + (++restCount[prefix]);
  const outZ = isLie ? 1.5 : 0.92;                 // exit spot in front of the furniture (clear of its collider)
  const seatTop = o.seatTop !== undefined ? o.seatTop : 0.355;   // top of the flat bed, local y above the furniture base
  const seat = isLie
    ? { x: x + Math.sin(ry) * 0.82, y: y0 + seatTop + 0.125, z: z + Math.cos(ry) * 0.82, heading: ry }
    : { x, y: y0 + 0.025, z, heading: ry };
  const it = {
    id, kind, name: isLie ? '沙滩躺椅' : '长椅', prompt: isLie ? '躺下休息' : '坐下休息',
    x, z, y: y0, r: isLie ? 2.1 : 2.2, iy: 1.0,
    seat, exit: { x: x + Math.sin(ry) * outZ, z: z + Math.cos(ry) * outZ, heading: ry },
  };
  inter.push(it);
  return it;
}

// ============================ park content ============================
export function buildPark(ctx) {
  const { B, M, atlas, col, fx } = ctx;
  const T = ctx.T;
  const fac = ctx.facilities, inter = ctx.interactables;
  const addFac = (f) => { fac.push(f); return f; };
  stallMarks.length = 0;
  // Interactive rest spots: benches ('sit') and EVERY beach sun lounger ('lie' — the decorative loungers under
  // the umbrellas plus the 3 fixed loungers built with sunLounger()). Each pushes an interactable whose id
  // prefix maps to the prompt-pool keys 'bench' / 'lounge' (main.js interactPromptKey); while resting the
  // prompt switches to 'rest-up'. `seat` is where the player root (feet) is parked: for a lounger the root
  // sits at the foot end (local +z 0.82) and the rig lies flat towards the backrest (local -z), with the
  // pelvis on the flat bed and the torso propped up on the tilted backrest. `exit` is where they stand up.
  resetRestCounts();
  const addRestPoint = (kind, x, z, ry, y0, o = {}) => pushRestPoint(inter, kind, x, z, ry, y0, o);

  // ---------------- A. Grounds: roads & plazas ----------------
  // Forecourt (south of entrance)
  B.boxB('plaza', 86, 0.04, 13, 0, 0.0, 120.5);
  // Main street paving
  B.boxB('paving', 18, 0.05, 109, 0, 0, 39.5);
  // Curb stones along main street
  for (const sx of [-1, 1]) { B.boxB('curb', 0.35, 0.14, 109, sx * 9.15, 0, 39.5); }
  // Raised entrance plaza
  B.boxB('concrete', 56, 0.6, 16, 0, 0, 104);
  B.boxB('plaza', 55.6, 0.06, 15.6, 0, 0.6, 104);
  B.boxB('curb', 56.3, 0.16, 0.4, 0, 0.56, 112.1); B.boxB('curb', 56.3, 0.16, 0.4, 0, 0.56, 95.9);
  // North steps (z 94→96, 6 steps)
  for (let i = 0; i < 6; i++) B.boxB('plaza', 24, 0.1 * (i + 1), 0.34, 0, 0, 94 + i * 0.333 + 0.165);
  // South steps (z 112→114.5)
  for (let i = 0; i < 6; i++) B.boxB('plaza', 28, 0.6 - 0.1 * i, 0.42, 0, 0, 112 + i * 0.416 + 0.2);
  // Colliders + balustrades for the plaza edges
  for (const sx of [-1, 1]) {
    { const pe = col.addSeg(sx * 28, 96, sx * 28, 112, 0.3, 'plaza-edge'); if (pe) pe.camTop = 1.75; }   // 0.6 m plaza + 1.0 m balustrade: camera flies over it
    fence(B, null, sx * 27.8, 96.2, sx * 27.8, 111.8, { h: 1.0, y: 0.6, step: 2.2 });
    fence(B, null, sx * 14.2, 112, sx * 27.8, 112, { h: 1.0, y: 0.6, step: 2.3 });
    fence(B, null, sx * 12.2, 96, sx * 27.8, 96, { h: 1.0, y: 0.6, step: 2.3 });
  }
  // Left/right raised plaza side faces get brick cladding
  for (const sx of [-1, 1]) B.boxB('brick', 0.12, 0.62, 16, sx * 28.06, -0.01, 104);

  // ---------------- B. Entrance arch (18 m wide, 13.5 m high) ----------------
  {
    const gz = 104;
    for (const sx of [-1, 1]) {
      const px = sx * 9.5;
      B.boxB('concrete', 3.4, 0.9, 3.4, px, 0.6, gz);
      B.boxB('stuccoCoral', 2.5, 9.6, 2.5, px, 1.5, gz);
      B.box('stuccoCream', 2.9, 0.4, 2.9, px, 6.4, gz); B.box('stuccoCream', 2.9, 0.4, 2.9, px, 9.4, gz);
      B.box('brass', 3.0, 0.5, 3.0, px, 11.3, gz);
      B.box('stuccoNavy', 3.2, 0.5, 3.2, px, 11.8, gz);
      // fluted pilasters on the front & back faces
      for (const fz of [-1, 1]) for (const fx2 of [-0.75, 0, 0.75]) B.box('stuccoCream', 0.35, 9.0, 0.14, px + fx2, 6.4, gz + fz * 1.28);
      // flag pole + pennant
      B.cylB('steelWhite', 0.05, 0.07, 3.2, px, 12.0, gz, { seg: 6 });
      B.sphere('brass', 0.14, px, 15.25, gz, { seg: 8 });
      B.plane(sx < 0 ? 'fabricCoral' : 'fabricTeal', 1.5, 0.8, px + 0.8, 14.4, gz, 0, 0, 0);
      col.addBox(px, gz, 1.45, 1.45, 0, 'gate');
      // uplight boxes at pylon feet
      B.box('steelDark', 0.5, 0.25, 0.5, px - sx * 1.9, 0.73, gz + 1.2);
      B.sphere('bulbWarm', 0.12, px - sx * 1.9, 0.95, gz + 1.2, { seg: 6 });
    }
    // arch ribs (two parallels) + lattice between
    const archPts = (dz) => [[-9.5, 11.2, gz + dz], [-8.2, 12.5, gz + dz], [-5.5, 13.6, gz + dz], [-2.5, 14.35, gz + dz], [0, 14.6, gz + dz], [2.5, 14.35, gz + dz], [5.5, 13.6, gz + dz], [8.2, 12.5, gz + dz], [9.5, 11.2, gz + dz]];
    B.tube('stuccoCream', archPts(-0.9), 0.45, { radial: 8, step: 0.7 });
    B.tube('stuccoCream', archPts(0.9), 0.45, { radial: 8, step: 0.7 });
    B.tube('steelCoral', archPts(-0.9).map(p => [p[0], p[1] + 0.55, p[2]]), 0.12, { radial: 6, step: 0.7 });
    B.tube('steelCoral', archPts(0.9).map(p => [p[0], p[1] + 0.55, p[2]]), 0.12, { radial: 6, step: 0.7 });
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, a = Math.PI * (1 - t);
      const x = Math.cos(a) * 9.5, y = 11.2 + Math.sin(a) * 3.45;
      B.box('stuccoCoral', 0.16, 0.16, 1.8, x, y, gz);
      if (i % 2 === 0) for (const dz of [-0.9, 0.9]) { B.sphere('bulbWarm', 0.13, x, y + 0.42, gz + dz, { seg: 6 }); fx.bulbs.push(x, y + 0.42, gz + dz); }
    }
    // main sign (both faces)
    B.box('stuccoNavy', 12.6, 2.6, 0.4, 0, 13.15, gz);
    B.box('brass', 12.9, 0.12, 0.5, 0, 14.42, gz); B.box('brass', 12.9, 0.12, 0.5, 0, 11.88, gz);
    atlas.add('海风湾游乐园', { bg: '#1f3556', fg: '#fff3d6', sub: 'S E A   B R E E Z E   B A Y   P A R K', accent: '#f2b84b' });
    const rect = atlas.last;
    for (const [dz, ry] of [[0.22, 0], [-0.22, Math.PI]]) {
      const g = new THREE.PlaneGeometry(12.2, 2.3); const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, rect.u0 + uv.getX(i) * (rect.u1 - rect.u0), rect.v0 + uv.getY(i) * (rect.v1 - rect.v0));
      B.geo('_sign', g, 0, 13.15, gz + dz, 0, ry, 0);
    }
    // top finial: brass star burst
    B.cylB('brass', 0.12, 0.3, 1.2, 0, 14.9, gz, { seg: 8 });
    B.sphere('brass', 0.42, 0, 16.3, gz, { seg: 10 });
    addFac({ id: 'gate', name: '海风湾游乐园 · 正门', en: 'Main Gate', desc: '18m 宽、13.5m 高的珊瑚色迎宾拱门，LED 灯泡串沿弧线排布，是园区的标志。', x: 0, z: 104, icon: 'gate', kind: 'landmark', r: 16 });
  }

  // ---------------- C. Plaza furniture: visitor centre pavilions (free entry — no tickets), map board, flags, planters ----------------
  const booth = (bx, bz, label) => {
    const y0 = 0.6;
    B.pushFrame(bx, y0, bz, 0);
    B.boxB('concrete', 4.6, 0.25, 3.6, 0, 0, 0);
    B.boxB('stuccoCream', 4.2, 2.7, 3.2, 0, 0.25, 0);
    B.boxB('brick', 4.24, 0.5, 3.24, 0, 0.25, 0);
    B.box('stuccoCoral', 4.5, 0.25, 3.5, 0, 3.0, 0);
    // window + counter on the front (+z)
    B.box('glass', 2.6, 1.15, 0.08, 0, 2.05, 1.61);
    B.box('brass', 2.9, 0.08, 0.1, 0, 1.42, 1.64); B.box('brass', 2.9, 0.08, 0.1, 0, 2.68, 1.64);
    B.box('steelDark', 0.08, 1.2, 0.1, 0, 2.05, 1.64); B.box('brass', 0.1, 1.2, 0.12, 0, 2.05, 1.64);
    B.box('planks', 3.0, 0.09, 0.5, 0, 1.38, 1.85);
    B.box('stuccoCream', 3.0, 0.5, 0.16, 0, 1.05, 1.68);
    // awning
    B.plane('fabricCoral', 4.2, 1.5, 0, 3.25, 2.35, -0.95, 0, 0);
    B.box('fabricCoral', 4.2, 0.28, 0.04, 0, 2.58, 3.02);
    // hip roof
    B.geo('roofTeal', new THREE.CylinderGeometry(0.12, 1.0, 1.0, 4, 1), 0, 3.85, 0, 0, Math.PI / 4, 0, 3.6, 1.5, 2.85);
    B.cylB('brass', 0.05, 0.1, 0.7, 0, 4.55, 0, { seg: 6 });
    B.sphere('brass', 0.16, 0, 5.3, 0, { seg: 8 });
    // fascia sign
    B.box('stuccoNavy', 3.8, 0.72, 0.14, 0, 3.36, 1.5);
    B.sign(label, { bg: '#1f3556', fg: '#fff6e0', accent: '#f2b84b', sub: 'FREE ENTRY · 免费入园' }, 3.7, 0.66, 0, 3.36, 1.6, 0);
    // hanging tariff board
    B.box('stuccoNavy', 1.3, 0.8, 0.06, 2.8, 1.9, 1.7);
    B.sign('免费入园', { bg: '#f2b84b', fg: '#1f3556', accent: '#1f3556', sub: 'FREE ENTRY' }, 1.25, 0.5, 2.8, 1.9, 1.74, 0);
    B.popFrame();
    col.addBox(bx, bz, 2.2, 1.75, 0, 'booth');
  };
  booth(-17, 100.2, '游客中心');
  booth(17, 100.2, '游客中心');
  // 第五轮：取消买票门槛——游客中心不再是可互动点，全园设施免费畅玩
  addFac({ id: 'ticket', name: '游客中心 · 免费入园', en: 'Visitor Centre', desc: '全园免费入园：所有设施、小吃和气球全部免费畅玩，无需购票。', x: 17, z: 100.2, icon: 'ticket', kind: 'service', r: 7 });

  // ---- Outside the gate (forecourt, south of the entrance steps): park map board + park checklist board ----
  // Both face +z (south, toward arriving visitors at the spawn) and flank the central approach to the steps;
  // they are OUTSIDE the gate arch (gate is at z=104, the boards sit at z=116.6 on the forecourt).
  {
    const y0 = 0.04, mz = 116.6;                      // forecourt paving top
    // 1) Park map board (west side, x = -10.8)
    const mx = -10.8;
    for (const sx of [-1, 1]) B.boxB('steelNavy', 0.14, 2.9, 0.14, mx + sx * 1.55, y0, mz);
    B.box('concrete', 3.9, 0.14, 0.72, mx, y0 + 0.07, mz);                   // footing
    B.box('steelNavy', 3.5, 2.5, 0.16, mx, y0 + 2.25, mz);
    B.box('stuccoCoral', 3.8, 0.22, 0.3, mx, y0 + 3.55, mz);
    B.plane('mapBoard', 2.64, 2.2, mx, y0 + 2.25, mz + 0.09, 0, 0, 0);   // 768×640 texture → 1.2:1, no stretch
    B.plane('mapBoard', 2.64, 2.2, mx, y0 + 2.25, mz - 0.09, 0, Math.PI, 0);   // 背面也放地图（从园内出来也看得到）
    B.box('stuccoNavy', 3.8, 0.5, 0.2, mx, y0 + 3.95, mz);
    B.sign('园区导览图', { bg: '#1f3556', fg: '#fff6e0', accent: '#f2b84b', sub: 'PARK MAP · OUTSIDE THE GATE' }, 3.7, 0.48, mx, y0 + 3.95, mz + 0.13, 0);
    B.sphere('bulbWarm', 0.11, mx - 1.78, y0 + 3.68, mz + 0.2, { seg: 6 }); fx.bulbs.push(mx - 1.78, y0 + 3.68, mz + 0.2);
    B.sphere('bulbWarm', 0.11, mx + 1.78, y0 + 3.68, mz + 0.2, { seg: 6 }); fx.bulbs.push(mx + 1.78, y0 + 3.68, mz + 0.2);
    col.addBox(mx, mz, 1.9, 0.28, 0, 'mapboard');

    // 2) Park checklist / guide board (east side, x = 10.6) — double-sided (south + north faces both readable)
    const gx = 10.6, gy0 = y0;
    for (const sx of [-1, 1]) B.boxB('steelNavy', 0.15, 4.25, 0.15, gx + sx * 1.32, gy0, mz);
    B.box('concrete', 3.3, 0.14, 0.7, gx, gy0 + 0.07, mz);
    B.box('steelNavy', 2.95, 3.7, 0.14, gx, gy0 + 2.45, mz);
    B.plane('guideBoard', 2.7, 3.5, gx, gy0 + 2.45, mz + 0.081, 0, 0, 0);
    B.plane('guideBoard', 2.7, 3.5, gx, gy0 + 2.45, mz - 0.081, 0, Math.PI, 0);
    B.box('stuccoCoral', 3.25, 0.22, 0.3, gx, gy0 + 4.4, mz);
    for (const sx of [-1.25, 1.25]) { B.sphere('bulbWarm', 0.1, gx + sx, gy0 + 4.5, mz + 0.14, { seg: 6 }); fx.bulbs.push(gx + sx, gy0 + 4.5, mz + 0.14); }
    col.addBox(gx, mz, 1.58, 0.28, 0, 'guideboard');

    ctx.parkSigns = {
      mapBoard: { x: mx, z: mz, y: y0, ry: 0, w: 3.5, h: 2.5, centerY: y0 + 2.25, collider: { hx: 1.9, hz: 0.28 } },
      guideBoard: { x: gx, z: mz, y: y0, ry: 0, w: 2.7, h: 3.5, centerY: y0 + 2.45, collider: { hx: 1.58, hz: 0.28 } },
    };
  }
  // Flag row along the plaza south edge
  {
    let k = 0;
    for (const sx of [-1, 1]) for (const fx2 of [5.5, 9.5, 13.5, 17.5, 21.5, 25.2]) {
      const px = sx * fx2, pz = 111.2;
      B.cylB('steelWhite', 0.045, 0.075, 8.2, px, 0.6, pz, { seg: 6 });
      B.sphere('brass', 0.12, px, 8.9, pz, { seg: 6 });
      B.plane(k % 2 ? 'fabricTeal' : 'fabricCoral', 1.6, 1.0, px + 0.85, 7.85, pz, 0, 0, 0.06);
      col.addCircle(px, pz, 0.16, 'flag');
      k++;
    }
  }
  // Plaza planters, benches, bins, lamps
  for (const sx of [-1, 1]) {
    planter(B, col, sx * 23, 99.0, 2.6, 2.6, 0.3, { y: 0.66, shrub: true, seed: 5 + sx });
    planter(B, col, sx * 23, 109.0, 2.6, 2.6, -0.3, { y: 0.66, shrub: true, seed: 9 + sx });
    planter(B, col, sx * 14.6, 107.5, 1.6, 5.0, 0, { y: 0.66, seed: 21 + sx });
    bench(B, col, sx * 12.5, 104.0, sx * -Math.PI / 2, { y: 0.6 });
    addRestPoint('sit', sx * 12.5, 104.0, sx * -Math.PI / 2, 0.6);
    bin(B, col, sx * 12.6, 106.2, { y: 0.6 });
    lamp(B, col, fx, sx * 26.4, 99.5, { y: 0.6, double: true, banner: false, h: 4.6 });
    lamp(B, col, fx, sx * 26.4, 108.5, { y: 0.6, double: true, banner: false, h: 4.6 });
    lamp(B, col, fx, sx * 4.6, 96.8, { y: 0.6, h: 4.4, banner: false });
    lamp(B, col, fx, sx * 4.6, 111.6, { y: 0.6, h: 4.4, banner: false });
    // forecourt lamps + planters
    lamp(B, col, fx, sx * 20, 118.5, { double: true, h: 5.2, banner: false });
    lamp(B, col, fx, sx * 36, 121.5, { double: true, h: 5.2, banner: false });
    planter(B, col, sx * 30, 124.6, 5.0, 1.6, 0, { shrub: true, seed: 31 + sx });
    planter(B, col, sx * 12, 124.8, 4.0, 1.6, 0, { seed: 33 + sx });
    bench(B, col, sx * 24, 123.8, Math.PI, {});
    addRestPoint('sit', sx * 24, 123.8, Math.PI, 0);
    bin(B, col, sx * 21.5, 124.2, {});
  }
  // Forecourt signs & entrance direction sign
  signpost(B, col, 5.2, 112.6, 0, [{ t: '主街 · 摩天轮' }, { t: '游客中心 →', bg: '#1f8a86' }, { t: '海滨栈道 →', bg: '#b8482f' }]);

  // ---------------- D. Main street stalls ----------------
  const signPalette = [
    { bg: '#1f3556', fg: '#fff6e0', accent: '#f2b84b' }, { bg: '#b8482f', fg: '#fff3dd', accent: '#ffe2a8' },
    { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a' }, { bg: '#f2b84b', fg: '#1f2a44', accent: '#1f2a44' },
    { bg: '#7a2f4f', fg: '#ffeede', accent: '#ffc7a0' },
  ];
  function stall(x, z, ry, cfg, idx, y = 0) {
    const pal = signPalette[idx % signPalette.length];
    const wall = cfg.wall || 'stuccoCream';
    B.pushFrame(x, y, z, ry);
    // platform + body
    B.boxB('planks', 5.8, 0.16, 4.0, 0, 0.02, 0);
    B.boxB(wall, 5.8, 2.95, 0.16, 0, 0.16, -1.92);
    B.boxB(wall, 0.16, 2.95, 3.8, -2.82, 0.16, 0);
    B.boxB(wall, 0.16, 2.95, 3.8, 2.82, 0.16, 0);
    B.box('stuccoNavy', 6.0, 0.22, 4.1, 0, 3.12, 0);
    // counter
    B.boxB('planks', 5.5, 0.96, 0.5, 0, 0.16, 1.62);
    B.box('planks', 5.9, 0.09, 0.78, 0, 1.17, 1.62);
    B.box('stuccoCoral', 5.7, 0.14, 0.56, 0, 0.3, 1.63);
    // front posts
    for (const sx of [-2.7, 2.7]) B.boxB('stuccoCream', 0.14, 3.0, 0.14, sx, 0.16, 1.86);
    // awning (slopes down toward the street) + valance
    B.geo(cfg.fabric || 'fabricCoral', new THREE.PlaneGeometry(6.5, 2.7).toNonIndexed(), 0, 2.86, 2.35, -1.02, 0, 0);
    B.box(cfg.fabric || 'fabricCoral', 6.5, 0.3, 0.05, 0, 2.2, 3.42);
    B.rod('steelDark', -3.25, 2.2, 3.42, 3.25, 2.2, 3.42, 0.03);
    // bulbs along valance
    for (let i = 0; i < 9; i++) { const bx = -2.6 + i * 0.65; B.sphere('bulbWarm', 0.075, bx, 2.04, 3.45, { seg: 5 }); fx.bulbs.push(...B.pt(bx, 2.04, 3.45)); }
    // fascia sign above awning
    B.box('stuccoNavy', 5.4, 1.0, 0.18, 0, 3.62, 1.9);
    B.sign(cfg.name, { ...pal, sub: cfg.en }, 5.25, 0.92, 0, 3.62, 2.0, 0);
    // roof-top border trim
    B.box(pal.bg === '#f2b84b' ? 'steelCoral' : 'steelYellow', 6.0, 0.12, 0.12, 0, 3.26, 2.03);
    // interior shelves + back counter
    B.boxB('planks', 5.4, 0.9, 0.5, 0, 0.16, -1.55);
    B.box('steelDark', 5.0, 0.1, 0.6, 0, 1.9, -1.75);
    B.rod('steelDark', -2.7, 2.6, 1.86, 2.7, 2.6, 1.86, 0.03);
    // hanging bulbs inside
    for (let i = 0; i < 4; i++) { const bx = -1.8 + i * 1.2; B.cyl('steelDark', 0.015, 0.015, 0.45, bx, 2.72, 0.4, { seg: 4 }); B.sphere('glassLamp', 0.16, bx, 2.42, 0.4, { seg: 7 }); B.sphere('bulbWarm', 0.09, bx, 2.42, 0.4, { seg: 5 }); fx.bulbs.push(...B.pt(bx, 2.42, 0.4)); }
    // per-stall goods
    if (cfg.goods) cfg.goods(B, fx);
    // little price board
    if (cfg.price) B.sign(cfg.price, { bg: '#fff6e0', fg: '#b8482f', accent: '#b8482f' }, 1.5, 0.42, 2.05, 1.6, 1.9, -0.25);
    B.popFrame();
    col.addBox(x, z, 3.05, 2.15, ry, 'stall');
    stallMarks.push({ x, z, ry });
    addFac({ id: 'stall' + idx, name: cfg.name, en: cfg.en, desc: cfg.desc || '园区里的特色摊位。', x: x + Math.sin(ry) * 3.0, z: z + Math.cos(ry) * 3.0, icon: 'shop', kind: 'shop', r: 6 });
  }
  const balloonGoods = (B, fx) => { // cluster of balloons tied to the stall
    const cols = ['steelCoral', 'steelYellow', 'steelTeal', 'steelMint', 'paintWhite'];
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, rr = 0.2 + (i % 4) * 0.16, bx = -2.0 + (i % 5) * 0.42, by = 3.6 + (i % 3) * 0.5 + (i % 2) * 0.2, bz = -0.4 + Math.sin(a) * 0.4;
      B.sphere(cols[i % 5], 0.26, bx, by, bz, { seg: 8, sy: 1.18 });
      B.tube('paintWhite', [[bx, by - 0.3, bz], [bx + (i % 3 - 1) * 0.12, 2.6, 0.9]], 0.012, { radial: 4, step: 0.6 });
      fx.bulbs.push(...B.pt(bx, by, bz));
    }
    // counter basket of balloons
    for (let i = 0; i < 6; i++) B.sphere(cols[i % 5], 0.2, -1.9 + i * 0.3, 1.75 + (i % 2) * 0.28, 1.55, { seg: 8, sy: 1.15 });
  };
  const snackGoods = (B, fx) => {
    for (let i = 0; i < 6; i++) { B.box('steelDark', 0.7, 0.18, 0.42, -1.9 + i * 0.72, 1.3, 1.6); B.box('steelDark', 0.6, 0.04, 0.34, -1.9 + i * 0.72, 1.41, 1.6); for (let k = 0; k < 3; k++) B.sphere('stuccoCoral', 0.08, -2.1 + i * 0.72 + k * 0.2, 1.46, 1.52 + (k % 2) * 0.12, { seg: 5, sx: 1.6 }); }
    B.tube('steelDark', [[2.0, 1.21, 1.7], [2.4, 1.21, 1.7]], 0.14, { radial: 8, segs: 4 });
    B.cylB('steelDark', 0.4, 0.34, 0.25, 2.2, 1.21, 1.35, { seg: 10 });
  };
  const genericGoods = (B) => {
    for (let i = 0; i < 5; i++) { B.boxB('planks', 0.5, 0.3, 0.4, -2.0 + i * 0.95, 1.21, 1.62); B.boxB('stuccoYellow', 0.42, 0.14, 0.34, -2.0 + i * 0.95, 1.5, 1.62); }
    for (let i = 0; i < 6; i++) B.boxB(['stuccoCoral', 'stuccoTeal', 'stuccoYellow', 'stuccoMint'][i % 4], 0.3, 0.34, 0.3, -2.2 + i * 0.85, 1.96, -1.6);
  };
  const ringGoods = (B) => {
    for (let i = 0; i < 9; i++) { B.cylB('glass', 0.05, 0.09, 0.34, -2.2 + i * 0.55, 1.21, 1.5 + (i % 2) * 0.15, { seg: 7 }); B.cyl('neonPink', 0.1, 0.1, 0.05, -2.2 + i * 0.55, 1.7, 1.5, { seg: 8, rx: 0.3 }); }
    for (let i = 0; i < 3; i++) B.torus('steelYellow', 0.22, 0.025, 1.6 + i * 0.3, 1.26, 1.7, { rx: Math.PI / 2, ts: 12, rs: 5 });
  };
  const hatGoods = (B) => {
    for (let i = 0; i < 8; i++) { const hx = -1.9 + i * 0.54; B.cyl('stuccoCream', 0.2, 0.22, 0.05, hx, 2.05, -1.74, { seg: 10, rx: 1.2 }); B.cyl(['fabricCoral', 'fabricTeal', 'fabricYellow', 'fabricNavy'][i % 4], 0.12, 0.19, 0.16, hx, 1.99, -1.66, { seg: 10, rx: 1.2 }); }
  };
  const parcelGoods = (B) => {
    for (let i = 0; i < 4; i++) { B.sphere(['steelCoral', 'steelTeal', 'steelYellow', 'steelMint'][i], 0.2, -1.8 + i * 0.55, 1.45, 1.5, { seg: 8 }); B.sphere(['paintWhite', 'steelCoral', 'steelYellow', 'steelTeal'][i], 0.2, -1.8 + i * 0.55, 2.5 + (i % 2) * 0.3, -1.0, { seg: 8 }); B.tube('paintWhite', [[-1.8 + i * 0.55, 2.3, -1.0], [-1.8 + i * 0.55, 2.72, -1.6]], 0.012, { radial: 4, segs: 2 }); }
  };
  const drinkGoods = (B) => {
    for (let i = 0; i < 7; i++) { B.cylB(['stuccoCoral', 'stuccoYellow', 'stuccoMint', 'stuccoCream'][i % 4], 0.11, 0.13, 0.32, -2.1 + i * 0.6, 1.21, 1.5, { seg: 8 }); B.cyl('paintWhite', 0.02, 0.02, 0.3, -2.1 + i * 0.6, 1.68, 1.5, { seg: 4, rz: 0.25 }); }
    for (let i = 0; i < 4; i++) B.cylB('stuccoCoral', 0.32, 0.36, 0.6, -2.0 + i * 1.3, 1.95, -1.65, { seg: 10 });
  };
  // 16 stalls: 8 staggered along the main street (west z 86/62/38/14, east z 74/50/26/2 — 24 m apart on each side),
  // the other 8 spread around the park: forecourt, beach (surf shack), promenade, central garden ×2,
  // thrill-zone ring road, pier entrance, lighthouse trail. ry = facing; y follows natH() so beach stalls sit on the sand.
  const STALLS = [
    // main street — alternating west / east (same cfg order as before, just thinned out)
    [-11.2, 86, Math.PI / 2], [11.2, 74, -Math.PI / 2], [-11.2, 62, Math.PI / 2], [11.2, 50, -Math.PI / 2],
    [-11.2, 38, Math.PI / 2], [11.2, 26, -Math.PI / 2], [-11.2, 14, Math.PI / 2], [11.2, 2, -Math.PI / 2],
    // distributed around the park
    [26, 118.2, 0],              // E 气球小铺 — 入口广场前庭 / 游客中心旁（面朝来向）
    [62, -22, -Math.PI / 2],     // E 冰淇淋 — 金湾沙滩 · 冲浪小铺旁（面朝木栈道）
    [41, 34, -Math.PI / 2],      // E 海风小吃 — 滨海步道东侧（面朝步道）
    [27, -52, 0],                // E 幸运套圈 — 中央花园东侧 · 东西向步道南侧
    [-19, -53, 0],               // E 纪念品 — 中央花园西侧 · 东西向步道南侧
    [-31.5, 24.5, -Math.PI / 2], // E 面部彩绘 — 机械游乐区环路东侧
    [96.5, 11.5, 0],             // E 海滨照相馆 — 海风码头栈桥入口旁
    [63.5, -86, 0],              // E 海风热狗 — 灯塔岬步道旁
  ];
  // order matches STALLS: 8 main-street stalls, then 8 distributed stalls
  const STALL_CFG = [
    /* 0 棉花糖 */ { name: '棉花糖', en: 'COTTON CANDY', fabric: 'fabricCoral', wall: 'stuccoCream', goods: genericGoods, price: '¥8' },
    /* 1 爆米花 */ { name: '爆米花', en: 'POPCORN', fabric: 'fabricYellow', wall: 'stuccoCoral', goods: genericGoods, price: '¥10' },
    /* 2 鲜榨果汁 */ { name: '鲜榨果汁', en: 'FRESH JUICE', fabric: 'fabricYellow', wall: 'stuccoMint', goods: drinkGoods, price: '¥12' },
    /* 3 珍珠奶茶 */ { name: '珍珠奶茶', en: 'BUBBLE TEA', fabric: 'fabricCoral', wall: 'stuccoNavy', goods: drinkGoods, price: '¥12' },
    /* 4 烤玉米 */ { name: '烤玉米', en: 'ROASTED CORN', fabric: 'fabricCoral', wall: 'stuccoCream', goods: snackGoods, price: '¥8' },
    /* 5 椰子水 */ { name: '椰子水', en: 'COCONUT WATER', fabric: 'fabricTeal', wall: 'stuccoYellow', goods: genericGoods, price: '¥10' },
    /* 6 遮阳帽 */ { name: '遮阳帽', en: 'SUN HATS', fabric: 'fabricYellow', wall: 'stuccoNavy', goods: hatGoods, price: '¥18' },
    /* 7 章鱼小丸子 */ { name: '章鱼小丸子', en: 'TAKOYAKI', fabric: 'fabricCoral', wall: 'stuccoCream', goods: snackGoods, price: '¥15' },
    /* 8 气球小铺 */ { name: '气球小铺', en: 'BALLOON SHOP', fabric: 'fabricCoral', wall: 'stuccoCream', goods: balloonGoods, price: '¥5', desc: '入口广场前庭的气球摊，按 E 领一束 3 只海风气球，会一路飘在你的手边。' },
    /* 9 冰淇淋 */ { name: '冰淇淋', en: 'GELATO', fabric: 'fabricTeal', wall: 'stuccoCream', goods: genericGoods, price: '¥12' },
    /* 10 海风小吃 */ { name: '海风小吃', en: 'GRILLED SQUID', fabric: 'fabricTeal', wall: 'stuccoCream', goods: snackGoods, price: '¥10', desc: '滨海步道上的铁板鱿鱼与章鱼烧。按 E 吃一份，奔跑速度短时提升。' },
    /* 11 幸运套圈 */ { name: '幸运套圈', en: 'RING TOSS', fabric: 'fabricYellow', wall: 'stuccoMint', goods: ringGoods, price: '¥10' },
    /* 12 纪念品 */ { name: '纪念品', en: 'SOUVENIRS', fabric: 'fabricNavy', wall: 'stuccoCream', goods: parcelGoods, price: '¥20' },
    /* 13 面部彩绘 */ { name: '面部彩绘', en: 'FACE PAINT', fabric: 'fabricCoral', wall: 'stuccoTeal', goods: genericGoods, price: '¥15' },
    /* 14 海滨照相馆 */ { name: '海滨照相馆', en: 'PHOTO BOOTH', fabric: 'fabricTeal', wall: 'stuccoCream', goods: genericGoods, price: '¥15' },
    /* 15 海风热狗 */ { name: '海风热狗', en: 'HOT DOGS', fabric: 'fabricCoral', wall: 'stuccoYellow', goods: snackGoods, price: '¥10' },
  ];
  STALLS.forEach(([x, z, ry], i) => stall(x, z, ry, STALL_CFG[i], i, natH(x, z)));
  // interactive stall anchors (on the ground in front of each stall, 3.2–3.4 m out along its facing)
  // r 4.0 (+ pri 1): the 3.0 m disc stopped short of the booth's front corners (standing at a corner is 3.5–3.8 m
  // from the counter anchor → no prompt); 4.0 covers the whole counter front. pri 1 keeps a nearby bench from winning.
  inter.push({ id: 'balloon', name: '气球小铺', prompt: '领一束海风气球', x: 26, z: 121.4, r: 4.0, y: 0, iy: 1.8, pri: 1 });
  inter.push({ id: 'snack', name: '海风小吃', prompt: '来一份铁板鱿鱼', x: 37.6, z: 34, r: 4.0, y: 0, iy: 1.8, pri: 1 });

  // ---------------- D2. Beach drink kiosk: coffee & fresh juice (both free) ----------------
  {
    const kx = 60, kz = 16, ky = natH(kx, kz), kry = -Math.PI / 2;   // mid-beach sand at z=16 (well clear of the z=0 / z=40 ramps), facing the boardwalk side
    B.pushFrame(kx, ky, kz, kry);
    // deck + body
    B.boxB('planks', 5.2, 0.16, 3.6, 0, 0.02, 0);
    B.boxB('stuccoCream', 5.2, 2.85, 0.16, 0, 0.16, -1.72);
    B.boxB('stuccoCream', 0.16, 2.85, 3.3, -2.52, 0.16, 0);
    B.boxB('stuccoCream', 0.16, 2.85, 3.3, 2.52, 0.16, 0);
    B.box('stuccoNavy', 5.4, 0.22, 3.7, 0, 3.02, 0);
    // counter
    B.boxB('planks', 4.9, 0.96, 0.5, 0, 0.16, 1.36);
    B.box('planks', 5.3, 0.09, 0.78, 0, 1.17, 1.36);
    B.box('stuccoCoral', 5.1, 0.14, 0.56, 0, 0.3, 1.37);
    for (const sx of [-2.4, 2.4]) B.boxB('stuccoCream', 0.14, 2.9, 0.14, sx, 0.16, 1.58);
    // teal awning + valance + bulbs
    B.geo('fabricTeal', new THREE.PlaneGeometry(5.8, 2.4).toNonIndexed(), 0, 2.76, 2.0, -1.0, 0, 0);
    B.box('fabricTeal', 5.8, 0.28, 0.05, 0, 2.12, 3.02);
    B.rod('steelDark', -2.9, 2.12, 3.02, 2.9, 2.12, 3.02, 0.03);
    for (let i = 0; i < 8; i++) { const bx = -2.3 + i * 0.66; B.sphere('bulbWarm', 0.075, bx, 1.96, 3.05, { seg: 5 }); fx.bulbs.push(...B.pt(bx, 1.96, 3.05)); }
    // fascia sign (bilingual, drawSignText auto-fit safe box)
    B.box('stuccoNavy', 5.0, 1.0, 0.18, 0, 3.5, 1.52);
    B.sign('海风饮料站', { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: 'DRINKS · COFFEE & JUICE' }, 4.85, 0.92, 0, 3.5, 1.62, 0);
    B.box('steelYellow', 5.4, 0.12, 0.12, 0, 3.16, 1.66);
    // menu boards on the back wall
    B.sign('咖啡', { bg: '#1f3556', fg: '#fff6e0', accent: '#f2b84b', sub: 'COFFEE' }, 2.0, 0.55, -1.25, 2.35, -1.6, 0);
    B.sign('鲜榨果汁', { bg: '#b8482f', fg: '#fff3dd', accent: '#ffe2a8', sub: 'FRESH JUICE' }, 2.0, 0.55, 1.25, 2.35, -1.6, 0);
    // counter goods: espresso machine + cups (left), juicer + fruit (right)
    B.box('steelDark', 0.85, 0.55, 0.5, -1.35, 1.48, -1.4);
    B.box('steelWhite', 0.7, 0.18, 0.42, -1.35, 1.82, -1.4);
    B.cylB('steelDark', 0.07, 0.07, 0.2, -1.55, 1.24, -1.4, { seg: 8 }); B.cylB('steelDark', 0.07, 0.07, 0.2, -1.15, 1.24, -1.4, { seg: 8 });
    for (let i = 0; i < 4; i++) B.cylB('paintWhite', 0.075, 0.06, 0.16, -2.05 + i * 0.26, 1.21, 1.3, { seg: 8 });
    B.cylB('steelTeal', 0.24, 0.2, 0.62, 1.35, 1.21, -1.35, { seg: 12 });
    B.cyl('glass', 0.16, 0.2, 0.26, 1.35, 1.95, -1.35, { seg: 12, open: true });
    for (let i = 0; i < 5; i++) B.sphere(['steelCoral', 'steelYellow', 'steelMint', 'steelCoral', 'steelYellow'][i], 0.13, -2.0 + i * 0.36, 1.34, 1.3, { seg: 7 });
    for (let i = 0; i < 3; i++) B.cylB('glass', 0.1, 0.085, 0.28, 0.9 + i * 0.42, 1.21, 1.3, { seg: 8 });
    B.popFrame();
    col.addBox(kx, kz, 2.6, 1.85, kry, 'drinks');
    stallMarks.push({ x: kx, z: kz, ry: kry });
    // interaction anchors on the sand in front of the counter: coffee (local x -1.3) / juice (local x +1.3), 3.2 m out along the facing (-x)
    inter.push({ id: 'coffee', name: '咖啡', prompt: '买一杯咖啡', x: 56.8, z: 14.7, r: 2.8, y: 0, iy: 1.5, pri: 1 });
    inter.push({ id: 'juice', name: '鲜榨果汁', prompt: '来一杯鲜榨果汁', x: 56.8, z: 17.3, r: 2.8, y: 0, iy: 1.5, pri: 1 });
    addFac({ id: 'drinks', name: '海风饮料站', en: 'Sea Breeze Drinks', desc: '金湾沙滩中段的小饮料亭，现磨咖啡与鲜榨果汁都免费。买一杯会摆到不远处的沙滩休憩区小桌上，配上躺椅慢慢享用。', x: 56.8, z: 16, icon: 'shop', kind: 'shop', r: 7 });
  }

  // ---------------- D3. Beach rest set: two loungers facing the sea + a small table between them ----------------
  // Drinks bought at the kiosk are placed on this table in main.js (ctx.drinkTable = tray surface anchor).
  {
    const tx = 66.4, tz = 5.0, gy = natH(tx, tz);
    const lounger = (lx, lz) => {
      const y = natH(lx, lz);
      B.pushFrame(lx, y, lz, Math.PI / 2);   // local +z (foot end) points to +x = out to sea, backrest on the land side
      B.box('planks', 0.7, 0.07, 1.4, 0, 0.3, 0.15);
      B.box('planks', 0.7, 0.07, 0.8, 0, 0.52, -0.66, 0, 0.62);
      B.box('steelWhite', 0.74, 0.28, 0.06, 0, 0.15, 0.78);
      B.box('steelWhite', 0.74, 0.28, 0.06, 0, 0.15, -0.2);
      B.plane('fabricTeal', 0.64, 0.94, 0, 0.35, 0.2, -Math.PI / 2, 0, 0);
      B.cylB('fabricCoral', 0.085, 0.085, 0.46, 0.12, 0.36, 0.55, { seg: 8, rz: Math.PI / 2 });   // rolled towel
      B.popFrame();
      col.addBox(lx, lz, 0.42, 1.14, Math.PI / 2, 'lounger');
      addRestPoint('lie', lx, lz, Math.PI / 2, y, { seatTop: 0.35 });   // interactive: lie down & rest (cushion plane top 0.35)
    };
    lounger(66.2, 3.3); lounger(66.2, 6.7);
    // round wooden table on a pedestal
    B.cylB('bark', 0.3, 0.34, 0.06, tx, gy, tz, { seg: 10 });
    B.cylB('steelDark', 0.055, 0.075, 0.62, tx, gy + 0.06, tz, { seg: 8 });
    B.cyl('planks', 0.45, 0.45, 0.06, tx, gy + 0.67, tz, { seg: 16 });
    // serving tray + tiny vase with a flower
    B.box('planks', 0.56, 0.025, 0.38, tx, gy + 0.72, tz);
    B.cylB('stuccoTeal', 0.035, 0.05, 0.11, tx, gy + 0.73, tz + 0.28, { seg: 8 });
    B.sphere('stuccoCoral', 0.045, tx, gy + 0.87, tz + 0.28, { seg: 6 });
    col.addCircle(tx, tz, 0.4, 'table');
    ctx.drinkTable = { x: tx, z: tz, topY: +(gy + 0.72 + 0.0125 + 0.001).toFixed(4) };   // tray top surface
    addFac({ id: 'rest', name: '沙滩休憩区', en: 'Beach Lounge', desc: '两张面朝大海的躺椅和中间一张小桌：在旁边的海风饮料站买杯咖啡或鲜榨果汁，饮品会摆到这张小桌上。', x: tx, z: tz, icon: 'lounge', kind: 'landmark', r: 6 });
  }

  // Street furniture: lamps between stalls, banners, string lights, benches, bins, trees
  const streetLampZ = [92, 80, 68, 56, 44, 32, 20, 8];
  for (const z of streetLampZ) for (const sx of [-1, 1]) {
    lamp(B, col, fx, sx * 7.9, z, { ry: -sx * Math.PI / 2, side: 1, h: 5.4, banner: true, bannerMat: (z / 12 | 0) % 2 ? 'fabricTeal' : 'fabricCoral' });
  }
  // String lights across the street (catenary + bulbs)
  for (const z of streetLampZ) {
    const pts = [[-7.9, 5.7, z], [-4, 5.0, z], [0, 4.72, z], [4, 5.0, z], [7.9, 5.7, z]];
    B.tube('steelDark', pts, 0.022, { radial: 4, step: 0.9 });
    for (let i = 1; i < 16; i++) {
      const t = i / 16, x = -7.9 + 15.8 * t, sag = 4.72 + 0.98 * Math.pow(Math.abs(x) / 7.9, 2);
      B.sphere('bulbWarm', 0.085, x, sag - 0.1, z, { seg: 5 });
      fx.bulbs.push(x, sag - 0.1, z);
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = 83 - i * 12.2;
    const sx = i % 2 ? 1 : -1;
    bench(B, col, sx * 7.9, z, sx * -Math.PI / 2);
    bin(B, col, sx * 8.0, z - 1.7, { mat: i % 2 ? 'steelTeal' : 'steelNavy' });
    planter(B, col, -sx * 7.9, z + 0.2, 1.4, 1.4, 0, { h: 0.55, shrub: true, seed: 40 + i });
  }
  for (const z of [80, 68, 56, 44, 32, 20, 8]) for (const sx of [-1, 1]) treeRound(B, col, sx * 14.8, z, 0.95 + ((z * 7 + sx) % 3) * 0.06);
  // Street entry signs at both ends of the street
  signpost(B, col, -7.2, 91.5, 0, [{ t: '机械游乐区 ←', bg: '#b8482f' }, { t: '中央花园 ↑' }, { t: '海滨沙滩 →', bg: '#1f8a86' }]);
  signpost(B, col, 7.2, -13.5, Math.PI, [{ t: '主街 · 市集 ↑', bg: '#b8482f' }, { t: '摩天轮 ←' }, { t: '灯塔 →', bg: '#1f8a86' }]);
  // Hedge strips behind the stalls to separate the street from garden/rides zones
  for (const sx of [-1, 1]) {
    B.boxB('hedge', 0.9, 1.0, 84, sx * 15.4, 0, 44);
    col.addSeg(sx * 15.4, 2, sx * 15.4, 86, 0.5, 'hedge');
  }

  // ---------------- E. Central garden ----------------
  {
    const fx0 = 2, fz0 = -45;
    // fountain plaza discs
    const circ = (key, r, x, z, y, seg = 36) => { const g = new THREE.CircleGeometry(r, seg); g.rotateX(-Math.PI / 2); B.geo(key, g, x, y, z); };
    circ('paving', 19.5, fx0, fz0, 0.025);
    circ('plaza', 13.5, fx0, fz0, 0.04);
    // connecting paths
    B.boxB('paving', 5.0, 0.05, 19.5, fx0, 0, -23.2);           // main street end -> fountain
    B.boxB('paving', 14.5, 0.05, 3.6, -18.5, 0, -45);           // fountain -> west gate
    B.boxB('paving', 24.0, 0.05, 4.0, 27.0, 0, -45);            // fountain -> promenade
    B.boxB('paving', 4.2, 0.05, 46, fx0, 0, -81);               // fountain -> north lookout
    B.boxB('paving', 55, 0.05, 4.2, 2.5, 0, -18);               // east-west promenade at z=-18
    // fountain structure
    B.cylB('concrete', 8.15, 8.45, 0.72, fx0, 0, fz0, { seg: 36 });
    // stone rim = open side ring + round torus lip (a solid capped curb disc at y 0.78 would cover the
    // basin top and hide the water surface below it); outer water plane sits at y 0.73 (radius 8.0)
    B.cyl('curb', 8.3, 8.3, 0.14, fx0, 0.72, fz0, { seg: 36, open: true });
    B.torus('curb', 8.15, 0.16, fx0, 0.86, fz0, { rx: Math.PI / 2, ts: 36, rs: 8 });
    B.cyl('pool', 8.0, 8.0, 0.04, fx0, 0.71, fz0, { seg: 36 });
    B.cylB('concrete', 2.3, 2.7, 1.5, fx0, 0.5, fz0, { seg: 20 });
    B.cyl('terracotta', 3.5, 2.6, 0.5, fx0, 1.95, fz0, { seg: 24 });
    B.cyl('pool', 3.2, 3.2, 0.06, fx0, 2.2, fz0, { seg: 24 });
    B.cylB('concrete', 0.55, 0.8, 1.7, fx0, 2.1, fz0, { seg: 12 });
    B.cyl('terracotta', 1.3, 0.7, 0.3, fx0, 3.95, fz0, { seg: 16 });
    B.cylB('brass', 0.12, 0.2, 1.3, fx0, 4.05, fz0, { seg: 8 });
    B.sphere('brass', 0.3, fx0, 5.45, fz0, { seg: 10 });
    // 8 decorative fish/urn spouts around the basin
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.39; B.sphere('terracotta', 0.34, fx0 + Math.cos(a) * 8.25, 0.86, fz0 + Math.sin(a) * 8.25, { seg: 8, sx: 0.8, sy: 1.2 }); }
    // ---- fountain sculpture: stone base ring, gilt bowl trims, shell scallops and a brass "breeze" swirl ----
    B.torus('stuccoCream', 2.86, 0.14, fx0, 0.82, fz0, { rx: Math.PI / 2, ts: 28, rs: 6 });
    B.torus('brass', 3.46, 0.085, fx0, 2.24, fz0, { rx: Math.PI / 2, ts: 36, rs: 6 });
    B.torus('brass', 1.28, 0.06, fx0, 4.12, fz0, { rx: Math.PI / 2, ts: 24, rs: 5 });
    // 16 scallop shells set on the outer rim, halfway between the 8 urn spouts
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + 0.39 + Math.PI / 16;
      B.geo(i % 2 ? 'stuccoCream' : 'terracotta', new THREE.SphereGeometry(1, 8, 6), fx0 + Math.cos(a) * 8.2, 0.93, fz0 + Math.sin(a) * 8.2, 0.34, Math.PI / 2 - a, 0, 0.38, 0.28, 0.2);
    }
    // 12 shell petals tucked under the middle bowl (flower-skirt silhouette)
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + 0.13;
      B.geo(i % 2 ? 'stuccoCream' : 'terracotta', new THREE.SphereGeometry(1, 8, 6), fx0 + Math.cos(a) * 3.02, 1.86, fz0 + Math.sin(a) * 3.02, 0.5, Math.PI / 2 - a, 0, 0.44, 0.16, 0.3);
    }
    // brass "sea-breeze" swirl: three tilted open arcs spiralling around the central jet
    for (let i = 0; i < 3; i++) {
      B.geo('brass', new THREE.TorusGeometry(0.66 + i * 0.2, 0.048, 6, 24, Math.PI * 1.25), fx0, 4.58 + i * 0.5, fz0, 0.62 + i * 0.08, i * 2.1, 0.42);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.9 + 0.6;
      B.sphere('chrome', 0.12, fx0 + Math.cos(a) * (0.78 + (i % 2) * 0.28), 4.95 + (i % 2) * 0.5, fz0 + Math.sin(a) * (0.78 + (i % 2) * 0.28), { seg: 8 });
    }
    col.addCircle(fx0, fz0, 8.55, 'fountain');
    addFac({ id: 'fountain', name: '海风喷泉', en: 'Breeze Fountain', desc: '中央花园的三层喷泉，夜晚水柱被灯光染色。', x: fx0, z: fz0, icon: 'fountain', kind: 'landmark', r: 15 });
    // hedge arcs + flower beds ring at r≈17.3 (leave four openings for paths)
    for (let i = 0; i < 12; i++) {
      const a0 = i / 12 * Math.PI * 2 + 0.06, a1 = a0 + Math.PI * 2 / 12 - 0.12, am = (a0 + a1) / 2;
      const ax = fx0 + Math.cos(am) * 17.6, az = fz0 + Math.sin(am) * 17.6;
      // skip arcs that sit on paths (near 0°, 90°, 180°, 270°)
      const deg = ((am * 180 / Math.PI) % 360 + 360) % 360;
      if (deg < 24 || deg > 336 || Math.abs(deg - 90) < 22 || Math.abs(deg - 180) < 22 || Math.abs(deg - 270) < 22) continue;
      B.pushFrame(ax, 0, az, -am + Math.PI / 2);
      B.boxB('concrete', 3.6, 0.36, 1.5, 0, 0, 0); B.boxB('soil', 3.4, 0.08, 1.3, 0, 0.36, 0); flowers(B, 14, 100 + i, 3.1, 1.0, 0.42); B.cylB('hedge', 0.4, 0.4, 0.7, -1.2, 0.4, 0, { seg: 7 }); B.cylB('hedge', 0.4, 0.4, 0.7, 1.2, 0.4, 0, { seg: 7 });
      B.popFrame();
      col.addBox(ax, az, 1.85, 0.8, -am + Math.PI / 2, 'flowerbed');
    }
    // ring of trees at r=22.5
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + 0.26;
      const deg = ((a * 180 / Math.PI) % 360 + 360) % 360;
      if (deg < 26 || deg > 334 || Math.abs(deg - 90) < 24 || Math.abs(deg - 180) < 24 || Math.abs(deg - 270) < 24) continue;
      treeRound(B, col, fx0 + Math.cos(a) * 22.6, fz0 + Math.sin(a) * 22.6, 1.0 + (i % 3) * 0.08);
    }
    // benches around the fountain facing it
    for (const deg of [30, 60, 120, 150, 210, 240, 300, 330]) {
      const a = deg * Math.PI / 180, r = 15.2;
      const bx = fx0 + Math.cos(a) * r, bz = fz0 + Math.sin(a) * r, bry = Math.atan2(-Math.cos(a), -Math.sin(a));
      bench(B, col, bx, bz, bry);
      addRestPoint('sit', bx, bz, bry, 0);
    }
    // lamps along the paths
    for (const [lx, lz] of [[-3.2, -24], [7.2, -24], [-3.2, -36], [7.2, -36], [-3.0, -62], [7.0, -62], [-3.0, -78], [7.0, -78], [-3.0, -94], [7.0, -94], [-24.5, -42.4], [-16, -42.4], [-24.5, -47.6], [20, -42.4], [30, -42.4], [20, -47.6], [-20, -15.2], [-8, -20.8], [14, -15.2], [26, -20.8]]) {
      lamp(B, col, fx, lx, lz, { double: false, banner: false, h: 4.2, ry: 0, side: 1 });
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.3;
      // i=2 (due south, 2.2, -30.8) and i=7 (due north, 1.8, -59.2) sat in the middle of the fountain <-> main street
      // path and the fountain -> north lookout path; nudge both east to the path edge (paths are x -0.5..4.5 / -0.1..4.1)
      const off = i === 2 || i === 7;
      const bx = off ? fx0 + 3.4 : fx0 + Math.cos(a) * 14.2;
      const bz = fz0 + Math.sin(a) * 14.2;
      bin(B, col, bx, bz, { mat: i % 2 ? 'steelTeal' : 'steelNavy' });
    }
    // lawn planters / flower islands
    for (const [px, pz, pw, pd] of [[-14, -26, 6, 2.2], [18, -26, 6, 2.2], [-16, -64, 2.2, 6], [20, -64, 2.2, 6], [-14, -84, 2.4, 5], [18, -82, 2.4, 5], [-14, -100, 5, 2.2], [18, -102, 5, 2.2]]) planter(B, col, px, pz, pw, pd, 0, { h: 0.45, seed: (px * 3 + pz) | 0, shrub: true });
    // groves of trees
    const grove = (x0, x1, z0, z1, n, seed, kind = 'round') => {
      const r = rng(seed);
      for (let i = 0; i < n; i++) {
        const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = 0.85 + r() * 0.5;
        if (kind === 'pine') treePine(B, col, x, z, s); else treeRound(B, col, x, z, s);
      }
    };
    grove(-23, -8, -104, -68, 11, 201); grove(-23, -8, -104, -68, 4, 202, 'pine');
    grove(10, 28, -104, -72, 10, 203); grove(10, 28, -104, -72, 4, 204, 'pine');
    grove(-23, -6, -38, -24, 5, 205); grove(10, 28, -38, -24, 5, 206);
    grove(-22, -6, -98, -58, 3, 207); // extra behind
    // pergola over the north path
    for (let z = -64; z >= -96; z -= 4) {
      for (const sx of [-0.9, 4.9]) {
        B.boxB('steelWhite', 0.14, 2.9, 0.14, sx, 0, z);
        col.addCircle(sx, z, 0.14, 'pergola');
        B.sphere('hedge', 0.45, sx + (sx < 2 ? 0.2 : -0.2), 3.05, z, { seg: 7, sy: 0.7 });
      }
      B.beam('steelWhite', [-1.3, 2.95, z], [5.3, 2.95, z], 0.12, 0.16);
      B.beam('steelWhite', [-1.3, 3.25, z], [5.3, 3.25, z], 0.1, 0.12);
    }
    // pergola roof slats: horizontal planks lying across the cross beams (x -1.5 → 5.3, bottom rests on the y=3.30 beam top)
    for (let z = -63.8; z >= -96.2; z -= 0.9) B.box('planks', 6.8, 0.08, 0.5, 1.9, 3.35, z - 0.25);
    // North lookout at (2,-105)
    circ('plaza', 6.5, 2, -105, 0.03);
    fenceArc(B, col, 2, -105, 6.2, Math.PI * 0.98, Math.PI * 2.02, { h: 1.0, mat: 'steelWhite' });
    for (const sx of [-3.2, 3.2]) {
      B.cylB('steelDark', 0.06, 0.09, 1.15, 2 + sx, 0, -108.4, { seg: 8 });
      B.sphere('brass', 0.2, 2 + sx, 1.2, -108.4, { seg: 8, sx: 0.8, sy: 0.7 });
      B.cyl('brass', 0.06, 0.12, 0.9, 2 + sx, 1.45, -108.7, { seg: 8, rx: -1.0 });
    }
    // 观景台小牌：立在两个望远镜中间（x=2, z=−108.4），朝南面向圆台入口。
    // 小板 + 短柱 + 牌箱（柱插进牌背）——一眼就能看出是障碍物，不靠人猜能不能穿；
    // 碰撞与牌同泳宽（单块窄盒）。
    {
      const signW = 1.72, signH = 0.46, signCy = 0.95;                     // 牌面 y 0.72…1.18
      const postW = 0.07, postH = 1.12, postX = signW / 2 - 0.09;          // 柱在牌后、牌两端内侧
      const sx = 2, sz = -108.4;
      B.pushFrame(sx, 0, sz, 0);
      for (const px of [-postX, postX]) {
        B.boxB('steelDark', postW, postH, postW, px, 0, -0.03);
        B.boxB('concrete', 0.18, 0.1, 0.18, px, 0, -0.03);
      }
      B.box('stuccoNavy', signW, signH, 0.05, 0, signCy, 0);
      const opts = { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: 'LOOKOUT · 望向大海与灯塔' };
      B.sign('观景台', opts, signW - 0.04, signH - 0.04, 0, signCy, 0.03, 0);
      B.sign('观景台', opts, signW - 0.04, signH - 0.04, 0, signCy, -0.03, 0);
      B.popFrame();
      col.addBox(sx, sz, signW / 2, 0.1, 0, 'sign');
    }
    // flower clock at (19,-98): hedge ring + clock face
    const cx = 19, cz = -98;
    const cg = new THREE.CircleGeometry(4.4, 32); cg.rotateX(-Math.PI / 2); B.geo('soil', cg, cx, 0.04, cz);
    B.cyl('hedge', 4.7, 4.9, 0.55, cx, 0.27, cz, { seg: 28, open: true });
    B.plane('clockFace', 6.6, 6.6, cx, 0.07, cz, -Math.PI / 2, 0, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; flowersAt(B, cx + Math.cos(a) * 5.2, 0.1, cz + Math.sin(a) * 5.2, 1, 500 + i); }
    col.addCircle(cx, cz, 5.2, 'clock');
    // garden signposts
    signpost(B, col, 6.2, -16.5, 0, [{ t: '喷泉广场 ↑' }, { t: '机械游乐区 ←', bg: '#b8482f' }, { t: '海滨栈道 →', bg: '#1f8a86' }]);
    signpost(B, col, -10.5, -43.4, -Math.PI / 2 - 0.3, [{ t: '过山车 ↑', bg: '#b8482f' }, { t: '摩天轮 ↖', bg: '#b8482f' }]);
    signpost(B, col, 15.0, -43.2, Math.PI / 2 + 0.3, [{ t: '沙滩 · 栈道 →', bg: '#1f8a86' }, { t: '灯塔 ↗', bg: '#1f8a86' }]);
  }

  // ---------------- F. Promenade, boardwalk, beach, lighthouse, pier ----------------
  {
    // Promenade x∈[30,44], z∈[-110,110]
    B.boxB('plaza', 14, 0.06, 220, 37, 0, 0);
    B.boxB('curb', 0.3, 0.14, 220, 44.1, 0, 0);
    B.boxB('curb', 0.3, 0.12, 220, 29.9, 0, 0);
    // Boardwalk deck x∈[44,52] at y=0.38
    B.boxB('planks', 8, 0.12, 222, 48, 0.26, 0);
    for (let z = -110; z <= 110; z += 4) B.boxB('bark', 0.22, 1.6, 0.22, 44.3, -1.2, z), B.boxB('bark', 0.22, 1.6, 0.22, 51.7, -1.2, z);
    // beach access ramps from boardwalk east side
    for (const z of [-80, -40, 0, 40, 80]) { B.box('planks', 2.2, 0.1, 2.4, 52.9, 0.2, z, 0, 0, -0.24); }
    // promenade + boardwalk lamps
    for (let z = -98; z <= 98; z += 14) {
      lamp(B, col, fx, 30.6, z, { ry: Math.PI / 2, side: 1, h: 4.8, banner: (z / 14 | 0) % 2 ? 'fabricTeal' : 'fabricCoral' });
      if (z % 28 === 0 || true) { lamp(B, col, fx, 51.1, z + 7, { ry: -Math.PI / 2, side: 1, h: 4.2, banner: false }); }
    }
    for (let z = -100; z <= 100; z += 20) {
      bench(B, col, 32.2, z, Math.PI / 2);
      bench(B, col, 34.6, z + 10, -Math.PI / 2, { y: 0 });
      if (z === -40 || z === 0 || z === 40) addRestPoint('sit', 32.2, z, Math.PI / 2, 0);
      if (z === 0 || z === 40) addRestPoint('sit', 34.6, z + 10, -Math.PI / 2, 0);
      bin(B, col, 31.0, z + 3, { mat: 'steelTeal' });
      planter(B, col, 34.4, z + 5, 2.4, 1.4, 0, { seed: 300 + z, shrub: true });
    }
    // palms along promenade landward edge
    for (let z = -104; z <= 104; z += 13) palm(B, col, 31.6, z + 2, 1.0 + ((z + 200) % 3) * 0.08, (z % 2) * 1.4 + 0.3);
    // railings on the boardwalk seaward edge (leave gaps at access ramps)
    for (const [a, b] of [[-110, -82], [-78, -42], [-38, -2], [2, 38], [42, 78], [82, 110]]) fence(B, col, 51.8, a, 51.8, b, { h: 1.0, y: 0.38, mat: 'steelWhite', step: 2.0 });
    // Pier: ramp x 102→107 (top face 0.02→1.33), deck x 107→160.5 (top face y=1.33), width 6 (z 17..23).
    // Numbers mirror walkH() in world.js — keep them in sync or the player floats/sinks.
    B.pushFrame(0, 0, 20, 0);
    {
      const RX0 = 102, RX1 = 107, RY0 = 0.02, RY1 = 1.33, RT = 0.1;
      const len = Math.hypot(RX1 - RX0, RY1 - RY0), ang = Math.atan2(RY1 - RY0, RX1 - RX0);
      // Rotated box (+ang tilts +x end up): centre sits RT/2 below the top-face midpoint along the normal,
      // so the visible top surface runs exactly (RX0, RY0) → (RX1, RY1). B.box() also scales plank UVs.
      B.box('planks', len, RT, 6, (RX0 + RX1) / 2 + Math.sin(ang) * RT / 2, (RY0 + RY1) / 2 - Math.cos(ang) * RT / 2, 0, 0, 0, ang);
      // side stringers + piles so the ramp reads as a supported wooden gangway (no floating edge)
      for (const sz of [-2.85, 2.85]) B.beam('bark', [RX0, RY0 - 0.14, sz], [RX1, RY1 - 0.14, sz], 0.16, 0.22);
      for (const sx of [105.2, 106.6]) for (const sz of [-2.6, 2.6]) {
        const g = natH(sx, 20 + sz), top = RY0 + (RY1 - RY0) * (sx - RX0) / (RX1 - RX0) - 0.16;
        B.cylB('bark', 0.16, 0.2, top - g, sx, g, sz, { seg: 7 });
      }
    }
    B.box('planks', 53.5, 0.22, 6.4, 133.75, 1.22, 0);   // x 107..160.5, top surface y=1.33 (meets ramp edge exactly)
    for (const sz of [-3.0, 3.0]) {
      B.box('bark', 53.5, 0.28, 0.22, 133.75, 1.0, sz);
      fence(B, col, 107, sz, 133.6, sz, { h: 1.05, y: 1.33, mat: 'steelWhite', step: 2.6 });
    }
    // pier piles down into the seabed
    for (let x = 108; x <= 160; x += 4) for (const sz of [-2.9, 2.9]) {
      const g = natH(x, 20 + sz);
      B.cylB('bark', 0.2, 0.24, 1.3 - g, x, g, sz, { seg: 7 });
    }
    // cross bracing under the pier
    for (let x = 108; x <= 156; x += 8) B.beam('bark', [x, 0.3, -2.9], [x + 4, 1.0, -2.9], 0.1, 0.14), B.beam('bark', [x, 0.3, 2.9], [x + 4, 1.0, 2.9], 0.1, 0.14);
    // pier lamps
    for (let x = 112; x <= 156; x += 11) for (const sz of [-2.75, 2.75]) {
      B.cylB('steelDark', 0.06, 0.09, 3.6, x, 1.33, sz, { seg: 8 });
      B.sphere('glassLamp', 0.2, x, 5.15, sz, { seg: 8 }); B.sphere('bulbWarm', 0.1, x, 5.15, sz, { seg: 6 }); B.cyl('steelDark', 0.04, 0.26, 0.2, x, 5.4, sz, { seg: 8 });
      fx.bulbs.push(x, 5.15, sz);
    }
    // End pavilion (octagonal gazebo) at x=158
    B.cylB('concrete', 3.4, 3.6, 0.3, 158, 1.33, 0, { seg: 8 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.39; B.cylB('steelWhite', 0.1, 0.12, 3.2, 158 + Math.cos(a) * 3.0, 1.6, Math.sin(a) * 3.0, { seg: 7 }); }
    B.cyl('stuccoNavy', 0.2, 3.9, 1.3, 158, 5.4, 0, { seg: 8, ry: Math.PI / 8 });
    B.sphere('brass', 0.22, 158, 6.25, 0, { seg: 8 });
    B.sign('海风码头', { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: 'SEA BREEZE PIER' }, 3.4, 0.85, 158, 4.1, 0, 0);
    B.popFrame();
    col.addCircle(158, 20, 3.4, 'pavilion');
    // pier entrance sign + kiosk for the ferry
    B.pushFrame(0, 0, 20, 0);
    for (const sz of [-3.5, 3.5]) { B.boxB('steelTeal', 0.3, 5.4, 0.3, 104.6, 0.1, sz); col.addCircle(104.6, 20 + sz, 0.25, 'pier-sign'); }
    B.box('stuccoNavy', 0.3, 1.2, 7.6, 104.6, 5.5, 0);
    B.sign('海风码头 · 摆渡船', { bg: '#1f3556', fg: '#fff6e0', accent: '#ffd98a', sub: 'FERRY · 环岛观光线' }, 5.6, 1.1, 104.8, 5.5, 0, Math.PI / 2);
    B.sign('海风码头 · 摆渡船', { bg: '#1f3556', fg: '#fff6e0', accent: '#ffd98a', sub: 'FERRY · 环岛观光线' }, 5.6, 1.1, 104.4, 5.5, 0, -Math.PI / 2);
    // ferry kiosk on the pier deck near the start
    B.boxB('stuccoCream', 2.2, 2.5, 2.0, 110.2, 1.33, -1.6);
    B.box('stuccoCoral', 2.7, 0.18, 2.5, 110.2, 3.92, -1.6);
    for (const [dx, dz] of [[-1.05, -0.95], [1.05, -0.95], [-1.05, 0.95], [1.05, 0.95]]) B.boxB('stuccoCoral', 0.12, 0.45, 0.12, 110.2 + dx, 3.83, -1.6 + dz);
    B.box('glass', 1.8, 1.0, 0.06, 110.2, 2.75, -0.59);
    B.box('planks', 2.0, 0.08, 0.4, 110.2, 2.2, -0.42);
    B.sign('摆渡船票', { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: 'FERRY TICKET ¥10' }, 2.1, 0.55, 110.2, 3.45, -0.56, 0);
    B.popFrame();
    col.addBox(110.2, 18.4, 1.15, 1.05, 0, 'kiosk');
    addFac({ id: 'pier', name: '海风码头', en: 'Sea Breeze Pier', desc: '160m 长的木栈桥伸入海中，码头尽头有八角凉亭，摆渡船从这里出发环岛观光（椰风岛、海鸥岛、听潮岛与灯塔岬外海）。', x: 130, z: 20, icon: 'pier', kind: 'landmark', r: 12 });

    // ---- Beach props ----
    const r = rng(777);
    // umbrellas + loungers
    const umbrellaCols = ['fabricCoral', 'fabricTeal', 'fabricYellow', 'fabricNavy'];
    const spots = [];
    for (let i = 0; i < 26; i++) {
      const z = -100 + (i * 7.9 + r() * 5) % 200, x = 61 + r() * 24 + (Math.abs(z - 20) < 8 ? 10 : 0);
      if (Math.abs(z - 20) < 5 && x < 110) continue;
      const d2 = (x - 92) ** 2 + (z + 92) ** 2; if (d2 < 260) continue;
      if (spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 5.5)) continue;
      spots.push([x, z]);
      const y = natH(x, z);
      if (y < 0.02) continue;
      const ci = umbrellaCols[i % 4];
      B.cylB('steelWhite', 0.035, 0.045, 2.5, x, y, z, { seg: 6 });
      B.cyl(ci, 0.08, 2.3, 0.62, x, y + 2.7, z, { seg: 12 });
      B.cyl(ci, 2.3, 2.25, 0.12, x, y + 2.36, z, { seg: 12, open: true });
      B.sphere('brass', 0.09, x, y + 3.05, z, { seg: 6 });
      col.addCircle(x, z, 0.18, 'umbrella');
      // loungers (both are registered as lie-down rest spots below)
      for (const [ox, oz, ry] of [[1.5, 0.4, 0.4], [-1.4, -0.7, -0.5]]) {
        const lx = x + ox, lz = z + oz, ly = natH(lx, lz);
        B.pushFrame(lx, ly, lz, ry);
        B.box('planks', 0.68, 0.07, 1.35, 0, 0.32, 0.2);
        B.box('planks', 0.68, 0.07, 0.75, 0, 0.5, -0.62, 0, 0.62);
        B.box('steelWhite', 0.72, 0.3, 0.06, 0, 0.16, 0.82); B.box('steelWhite', 0.72, 0.3, 0.06, 0, 0.16, -0.2);
        B.plane(umbrellaCols[(i + 1) % 4], 0.62, 0.9, 0, 0.37, 0.25, -Math.PI / 2, 0, 0);
        B.popFrame();
        addRestPoint('lie', lx, lz, ry, ly, { seatTop: 0.355 });   // flat bed top: planks centre 0.32 + half thickness 0.035
      }
    }
    // Interactive sun loungers on the open sand between the boardwalk ramps and the umbrella rows
    // (fixed spots at x≈58, well clear of the random umbrellas which start at x≥61, and the rocks).
    for (const [lz, pad] of [[68, 'fabricCoral'], [73, 'fabricTeal'], [78, 'fabricYellow']]) {
      const lx = 58.0, ly = natH(lx, lz);
      sunLounger(B, col, lx, lz, Math.PI / 2, { y: ly, pad });   // facing the sea (+x): foot end towards the water, head towards land
      addRestPoint('lie', lx, lz, Math.PI / 2, ly, { seatTop: 0.42 });   // cushion top: centre 0.395 + half height 0.025
    }
    // lifeguard tower at (76, 14)
    {
      const lx = 76, lz = 14, y = natH(lx, lz);
      B.pushFrame(lx, y, lz, 0.5);
      for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) B.beam('steelWhite', [dx * 1.3, 0, dz * 1.3], [dx, 2.3, dz], 0.14, 0.14);
      B.beam('steelWhite', [-1.3, 0.2, -1.3], [1.0, 2.2, 1.0], 0.08, 0.08); B.beam('steelWhite', [1.3, 0.2, -1.3], [-1.0, 2.2, 1.0], 0.08, 0.08);
      B.boxB('planks', 3.0, 0.14, 3.0, 0, 2.3, 0);
      B.boxB('stuccoCream', 2.5, 2.0, 2.3, 0, 2.44, -0.2);
      B.box('glass', 1.8, 0.8, 0.06, 0, 3.5, 0.97);
      B.geo('roofRed', new THREE.CylinderGeometry(0.05, 1.0, 1.0, 4, 1), 0, 5.25, 0, 0, Math.PI / 4, 0, 2.9, 1.0, 2.7);
      B.box('stuccoCoral', 3.2, 0.3, 3.2, 0, 2.3, 0);
      B.sign('救生站', { bg: '#b8482f', fg: '#fff6e0', accent: '#ffd98a', sub: 'LIFEGUARD' }, 2.3, 0.6, 0, 4.05, 1.05, 0);
      // ramp down to sand: top edge flush with the deck lip (z 1.55, top y 2.45), foot buried 4cm into the sand at z 5.35
      // (local sand height there is -0.016, i.e. natH at the world foot 0.151 minus the frame base 0.167).
      // rx > 0 lowers the +z end (rx < 0 raised it into the air and buried the tower end under the sand)
      B.box('planks', 1.3, 0.08, 4.51, 0, 1.197, 3.45, 0, 0.5684);
      B.popFrame();
      col.addBox(lx, lz, 1.9, 1.9, 0.5, 'lifeguard');
    }
    // surf shop kiosk on the promenade edge (beach side) at (55.5, -30)
    {
      const kx = 57, kz = -32, y = natH(kx, kz);
      B.pushFrame(kx, y, kz, -Math.PI / 2);
      B.boxB('stuccoCream', 4.0, 2.6, 3.0, 0, 0, 0);
      B.boxB('brick', 4.04, 0.5, 3.04, 0, 0, 0);
      B.box('glass', 2.4, 1.1, 0.06, 0, 2.0, 1.52);
      B.box('planks', 2.6, 0.08, 0.5, 0, 1.38, 1.75);
      B.geo('roofTeal', new THREE.CylinderGeometry(0.1, 1.0, 1.0, 4, 1), 0, 3.35, 0, 0, Math.PI / 4, 0, 3.4, 1.2, 2.7);
      B.sign('冲浪小铺', { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: 'SURF SHACK' }, 3.4, 0.7, 0, 2.95, 1.58, 0);
      for (let i = 0; i < 4; i++) B.geo('steelYellow', new THREE.SphereGeometry(1, 8, 6), -2.5 - i * 0.1, 1.2, 2.0 + i * 0.32, 0.2, 0.5 * i, 0.12, 0.28, 1.25, 0.05);
      B.popFrame();
      col.addBox(kx, kz, 1.6, 2.1, -Math.PI / 2, 'surf');
      addFac({ id: 'surf', name: '冲浪小铺', en: 'Surf Shack', desc: '沙滩边的租板小屋，彩色的冲浪板插在门口。', x: kx, z: kz, icon: 'shop', kind: 'shop', r: 7 });
    }
    // beach stage at (72,-62): deck, backdrop truss, speakers, lights
    {
      const sx = 73, sz = -62, y = natH(sx, sz);
      B.pushFrame(sx, y, sz, 0.15);
      B.boxB('planks', 9, 0.9, 6, 0, 0, 0);
      B.boxB('steelDark', 9.3, 0.12, 6.3, 0, 0.9, 0);
      // back posts (z -2.8) reach the roof header at y 6.2, front posts (z 2.9) the front header at y 5.54
      for (const px of [-4.3, 4.3]) for (const pz of [-2.8, 2.8]) B.boxB('steelDark', 0.16, pz < 0 ? 5.2 : 4.6, 0.16, px, 0.9, pz);
      B.box('steelDark', 9.0, 0.16, 0.16, 0, 6.12, -2.8); B.box('steelDark', 9.0, 0.16, 0.16, 0, 5.7, -2.8); B.box('steelDark', 9.0, 0.16, 0.16, 0, 4.6, -2.8);
      for (const px of [-4.6, 4.6]) B.boxB('steelDark', 0.1, 4.6, 0.1, px, 0.9, 2.9);
      B.box('steelDark', 9.4, 0.16, 0.16, 0, 5.46, 2.9);   // front header tying the front posts, carries the canopy's front edge
      for (const px of [-4.3, 4.3]) B.beam('steelDark', [px, 6.12, -2.8], [px > 0 ? 4.6 : -4.6, 5.46, 2.9], 0.12, 0.12);   // side rafters
      B.geo('fabricCoral', new THREE.PlaneGeometry(9.4, 5.2).toNonIndexed(), 0, 3.4, -2.9, 0, 0, 0);
      // canopy roof: one sheet over the whole deck (x ±4.9, z -3.15..3.35), falling 0.75m from back to front.
      // back edge y 6.24 clears the backdrop (top y 6.0) and the back lights (top y 6.12); front edge y 5.49 rests on the front header (top 5.54).
      // rx = -(π/2 - 0.1153) lays the plane near-horizontal with its top edge toward -z and its face up (was -0.9 → a 52° flap hanging in front of the stage).
      B.geo('canvasCream', new THREE.PlaneGeometry(9.8, 6.54).toNonIndexed(), 0, 5.86, 0.1, -1.4555, 0, 0);
      B.sign('海滨舞台', { bg: '#7a2f4f', fg: '#ffeede', accent: '#ffd98a', sub: 'BEACH STAGE · 日落乐队 19:30' }, 6.4, 1.2, 0, 5.1, -2.74, 0);
      for (const px of [-3.2, -1.6, 0, 1.6, 3.2]) { B.cyl('steelDark', 0.16, 0.2, 0.2, px, 5.9, -2.4, { seg: 8, rx: 1.2 }); B.sphere('neonPink', 0.13, px, 5.82, -2.25, { seg: 6 }); fx.bulbs.push(...B.pt(px, 5.82, -2.25)); }
      for (const px of [-3.9, 3.9]) { B.boxB('rubber', 0.9, 1.5, 0.8, px, 1.02, 1.9); B.cyl('steelDark', 0.28, 0.28, 0.1, px, 1.6, 2.32, { seg: 10, rx: Math.PI / 2 }); }
      B.popFrame();
      col.addBox(sx, sz, 4.8, 3.3, 0.15, 'stage');
      addFac({ id: 'stage', name: '海滨舞台', en: 'Beach Stage', desc: '日落时分的露天演出舞台，晚上霓虹灯亮起。', x: sx, z: sz, icon: 'stage', kind: 'landmark', r: 10 });
    }
    // beach volleyball net at (66, 34)
    {
      const vx = 68, vz = 36, y = natH(vx, vz);
      for (const dz of [-4.5, 4.5]) { B.cylB('steelWhite', 0.045, 0.06, 2.5, vx, y, vz + dz, { seg: 6 }); col.addCircle(vx, vz + dz, 0.12, 'pole'); }
      B.box('fabricNavy', 0.03, 0.8, 9.0, vx, y + 1.98, vz);   // striped mesh net
      B.box('paintWhite', 0.05, 0.1, 9.0, vx, y + 2.44, vz);
      B.box('paintWhite', 0.05, 0.08, 9.0, vx, y + 1.56, vz);
    }
    // Rocks near lighthouse + scattered beach rocks
    const rock = (x, z, r, s = 1) => { const y = natH(x, z); B.geo('rock', new THREE.DodecahedronGeometry(r, 0), x, y + r * 0.35 * s, z, (x * 3) % 1, (z * 5) % 3, (x + z) % 1, 1, 0.62 * s, 1); col.addCircle(x, z, r * 0.85, 'rock'); };
    for (const [x, z, r] of [[87, -86, 2.4], [97, -84, 2.8], [99, -97, 2.2], [86, -100, 2.6], [99, -89, 1.8], [84, -93, 1.5], [90, -78, 1.2], [64, -108, 1.8], [70, -104, 1.2], [60, 60, 1.3], [74, 74, 1.6], [88, 30, 1.2], [72, -20, 0.9], [86, 88, 1.8]]) rock(x, z, r);

    // ---- Lighthouse at (92,-92), 30 m tall ----
    {
      const lx = 92, lz = -92, y = natH(lx, lz);
      B.cylB('rock', 5.6, 6.6, 1.4, lx, y - 0.3, lz, { seg: 12 });
      B.cylB('concrete', 4.6, 5.0, 0.5, lx, y + 1.1, lz, { seg: 20 });
      const bands = [[1.6, 4.2, 4.6, 0.0, 'stuccoCream'], [4.2, 8.2, 4.6, 4.2, 'stuccoCoral'], [8.2, 8.2, 4.2, 12.4, 'stuccoCream'], [12.4, 8.2, 3.7, 16.6, 'stuccoCoral'], [16.6, 3.7, 3.15, 22.0, 'stuccoCream']];
      // stacked tapered rings: [y0, r0, r1, y1, mat]
      for (const [y0, r0, r1, y1, mat] of [[1.6, 4.6, 4.3, 4.6, 'stuccoCream'], [4.6, 4.3, 4.0, 8.4, 'stuccoCoral'], [8.4, 4.0, 3.6, 12.6, 'stuccoCream'], [12.6, 3.6, 3.2, 17.0, 'stuccoCoral'], [17.0, 3.2, 2.85, 22.2, 'stuccoCream']]) {
        B.cylB(mat, r1, r0, y1 - y0, lx, y + y0, lz, { seg: 24, ry: 0.2 });
      }
      // door + windows
      B.box('steelNavy', 1.3, 2.3, 0.25, lx, y + 2.75, lz + 4.42);
      B.box('glass', 1.1, 1.4, 0.2, lx, y + 4.6, lz + 3.72, 0, 0.04); B.box('stuccoCream', 1.3, 0.14, 0.3, lx, y + 5.38, lz + 3.72);
      B.box('glass', 0.9, 1.2, 0.2, lx, y + 10.2, lz + 3.42, 0, 0.05); B.box('glass', 0.8, 1.1, 0.2, lx, y + 14.8, lz + 2.95, 0, 0.07);
      // gallery deck at y=22.2
      B.cylB('concrete', 3.7, 3.4, 0.35, lx, y + 22.2, lz, { seg: 20 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; B.cylB('steelDark', 0.035, 0.035, 1.0, lx + Math.cos(a) * 3.5, y + 22.55, lz + Math.sin(a) * 3.5, { seg: 5 }); }
      B.torus('steelDark', 3.5, 0.05, lx, y + 23.55, lz, { rx: Math.PI / 2, ts: 28, rs: 5 });
      B.torus('steelDark', 3.5, 0.035, lx, y + 23.05, lz, { rx: Math.PI / 2, ts: 28, rs: 5 });
      // lantern room 22.55..26.6: clear glazing (see-through so the lamp core / lens is visible) + mullions
      B.cylB('lanternGlass', 2.3, 2.3, 3.6, lx, y + 22.55, lz, { seg: 16, open: true });
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; B.cylB('steelDark', 0.07, 0.07, 3.6, lx + Math.cos(a) * 2.32, y + 22.55, lz + Math.sin(a) * 2.32, { seg: 5 }); }
      B.cyl('steelDark', 2.5, 2.6, 0.25, lx, y + 26.3, lz, { seg: 16 });
      // lamp core / lens is built in rides.js (rides.lighthouseBeam) so it can be animated with the night blend
      // roof cone + finial -> total height ≈ 30.6 m
      B.cyl('roofRed', 0.12, 2.85, 2.6, lx, y + 27.7, lz, { seg: 16 });
      B.sphere('brass', 0.34, lx, y + 29.15, lz, { seg: 10 });
      B.cylB('brass', 0.04, 0.06, 1.5, lx, y + 29.1, lz, { seg: 6 });
      col.addCircle(lx, lz, 4.6, 'lighthouse');
      addFac({ id: 'lighthouse', name: '海风灯塔', en: 'Breeze Point Lighthouse', desc: '30m 高的红白条纹灯塔，塔顶玻璃灯室在夜里会旋转光束。', x: lx, z: lz, icon: 'lighthouse', kind: 'landmark', r: 20 });
      fx.lighthouse = { x: lx, y: y + 24.4, z: lz };
      // keeper's cottage beside it
      B.pushFrame(82.5, natH(82.5, -85), -85, 0.5);
      B.boxB('stuccoCream', 6.4, 3.0, 4.6, 0, 0, 0); B.boxB('brick', 6.5, 0.6, 4.7, 0, 0, 0);
      B.geo('roofRed', new THREE.CylinderGeometry(0.2, 1.0, 1.0, 4, 1), 0, 4.35, 0, 0, Math.PI / 4, 0, 5.4, 1.7, 4.0);
      B.box('stuccoCoral', 0.2, 1.9, 0.2, 2.2, 5.1, -1.0); B.box('glass', 1.3, 1.1, 0.1, -1.4, 2.0, 2.32); B.box('steelNavy', 1.2, 2.1, 0.1, 1.2, 1.3, 2.32);
      B.box('glass', 1.0, 1.0, 0.1, -1.6, 2.0, -2.32); B.box('glass', 1.0, 1.0, 0.1, 1.6, 2.0, -2.32);
      B.sign('灯塔看守小屋', { bg: '#1f3556', fg: '#fff6e0', accent: '#f2b84b', sub: "KEEPER'S COTTAGE" }, 2.6, 0.65, 0, 2.9, 2.36, 0);
      B.popFrame();
      col.addBox(82.5, -85, 3.4, 2.5, 0.5, 'cottage');
    }
    // beach name sign at boardwalk ramp z=0
    signpost(B, col, 49.5, 2.6, Math.PI / 2, [{ t: '金湾沙滩', bg: '#1f8a86' }, { t: '灯塔 · 冲浪铺 →', bg: '#b8482f' }, { t: '海滨舞台 ↑' }]);
    signpost(B, col, 36, 10, Math.PI / 2, [{ t: '沙滩入口 →', bg: '#1f8a86' }, { t: '栈桥 · 码头 ↑', bg: '#b8482f' }, { t: '中央花园 ←' }]);
  }

  // ---------------- G. Zone fences & greenery along boundaries ----------------
  // Mechanical zone east boundary fence at x=-25 with openings at z∈[-48,-42] and z∈[-21,-15]
  fence(B, col, -25, -68, -25, -48, { h: 1.0, mat: 'steelWhite' });
  fence(B, col, -25, -42, -25, -21, { h: 1.0, mat: 'steelWhite' });
  fence(B, col, -25, -15, -25, 14, { h: 1.0, mat: 'steelWhite' });
  fence(B, col, -25, 14, -25, 30, { h: 1.0, mat: 'steelWhite' });
  for (const z of [-62, -55, -34, -27, 4, 10, 24]) hedgeRow(B, col, -25.9, z, 1.2, 5.0, 0.9, 0);
  // World edge hedges (south forecourt sides and north edge)
  hedgeRow(B, col, -30, 125.5, 22, 1.2, 1.1, 0); hedgeRow(B, col, 30, 125.5, 22, 1.2, 1.1, 0);
  fence(B, col, -42, 127, -8, 127, { h: 1.0 }); fence(B, col, 8, 127, 42, 127, { h: 1.0 });
  fence(B, col, -42, 114.2, -42, 127, { h: 1.0 }); fence(B, col, 42, 114.2, 42, 127, { h: 1.0 });
  // North edge of park behind lookout (z=-112)
  fence(B, col, -24, -112, -6, -112, { h: 1.0 }); fence(B, col, 10, -112, 29, -112, { h: 1.0 });
  hedgeRow(B, col, -16, -113, 14, 1.2, 1.2, 0); hedgeRow(B, col, 21, -113, 14, 1.2, 1.2, 0);
  // Far-west boundary trees
  for (let z = -108; z <= 68; z += 11) treePine(B, col, -129.5, z, 1.15 + ((z + 200) % 3) * 0.1);
  // Garden south edge hedges with gap for the street path
  hedgeRow(B, col, -19, -15.2, 9, 1.0, 0.9, 0); hedgeRow(B, col, 23, -15.2, 11, 1.0, 0.9, 0);

  // ---------------- H. Mechanical zone paving, paths & greenery ----------------
  {
    const disc = (key, r, x, z, y, seg = 40) => { const g = new THREE.CircleGeometry(r, seg); g.rotateX(-Math.PI / 2); B.geo(key, g, x, y, z); };
    disc('paving', 24, -62, 6, 0.03);                              // ferris wheel plaza
    B.boxB('paving', 7.6, 0.05, 5.0, -34.6, 0, 6.0);              // -> ring east leg
    B.boxB('paving', 4.6, 0.05, 34, -62, 0, 44);                  // -> ring south leg
    disc('paving', 10.2, -108, 48, 0.035);                        // drop tower pad
    B.boxB('paving', 4.6, 0.05, 6.4, -108, 0, 58.0);              // -> ring south leg
    B.boxB('plaza', 30, 0.04, 13.4, -78, 0, 52.4);               // pendulum pad (below the 0.05 paving strips to avoid z-fighting)
    disc('paving', 12.2, -48, 47, 0.04);                          // carousel pad
    B.boxB('plaza', 27.6, 0.05, 18.6, -102, 0, 0.2);              // bumper cars pad (25.2 × 16.4 m rink)
    B.boxB('paving', 5.2, 0.05, 9.9, -104, 0, -14.05);            // -> ring north leg (stops at the plaza pads: no coplanar overlap)
    B.boxB('plaza', 12.5, 0.05, 13.4, -104, 0, -25.7);            // coaster queue forecourt
    // lawn trees & seating inside the mechanical zone
    for (const [tx, tz, s] of [[-96, 32, 1.05], [-74, 34, 1.2], [-52, 32, 1.0], [-44, 14, 1.1], [-94.5, 14.5, 0.95], [-48, -10.5, 1.1], [-72, -14.5, 1.0], [-90, -12.5, 1.15], [-60, -14.5, 0.95], [-98, 21, 1.0], [-116.5, 30, 1.0]]) treeRound(B, col, tx, tz, s);
    treePine(B, col, -118, -16, 1.1); treePine(B, col, -118.5, 58, 0.95); treePine(B, col, -42, -16, 1.0);
    for (const [lx, lz, ry] of [[-68, 31.6, 0], [-56, 31.6, 0], [-86.5, 20, 0.8], [-40.2, 18.5, -0.9], [-34.2, 60.0, 0], [-58.5, 59.4, 0], [-102.5, 60.0, 0], [-113.5, 40.5, 0.5], [-113.5, 55.5, -0.5], [-96, -17.4, 0.4]]) lamp(B, col, fx, lx, lz, { ry, side: 1, h: 4.6, banner: false });
    bench(B, col, -67, 31.9, Math.PI); bench(B, col, -57, 31.9, Math.PI); bin(B, col, -62, 32.2);
    bench(B, col, -70, 60.4, 0); bench(B, col, -54, 60.4, 0); bin(B, col, -76, 60.8); bin(B, col, -46, 60.8);
    bench(B, col, -100.5, -17.4, 0.0); bin(B, col, -97.5, -17.4);
    signpost(B, col, -66, -17.2, 0, [{ t: '怒海狂涛 · 过山车 →', bg: '#b8482f' }, { t: '碰碰车 →', bg: '#1f8a86' }, { t: '海风之眼 ↑' }]);
    signpost(B, col, -40.5, 60.6, Math.PI, [{ t: '怒海狂涛 ↑', bg: '#b8482f' }, { t: '海风之眼 ↑' }, { t: '碰碰车 ↖', bg: '#1f8a86' }]);
    addFac({ id: 'mechzone', name: '机械游乐区', en: 'Thrill Zone', desc: '园区西侧的大型机械游乐区：摩天轮、过山车、跳楼机、大摆锤、旋转木马与碰碰车都集中在这里。', x: -82, z: 20, icon: 'zone', kind: 'landmark', r: 12 });
  }

  // Map board texture + park checklist board texture + clock face texture (generated here because they depend on the layout)
  const mapTex = makeParkMapTexture(ctx);
  M.mapBoard = new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.7, emissive: 0xffffff, emissiveMap: mapTex, emissiveIntensity: 0.25 });
  M.mapBoard.userData = { uvScale: 0, cast: false };
  const guide = makeGuideBoard(ctx);
  M.guideBoard = new THREE.MeshStandardMaterial({ map: guide.texture, roughness: 0.72, emissive: 0xffffff, emissiveMap: guide.texture, emissiveIntensity: 0.3 });
  M.guideBoard.userData = { uvScale: 0, cast: false };
  M.clockFace = new THREE.MeshStandardMaterial({ map: makeClockTexture(), roughness: 0.8 });
  M.clockFace.userData = { uvScale: 0, cast: false };
}
function flowersAt(B, x, y, z, n, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) B.sphere(['steelCoral', 'steelYellow', 'steelWhite', 'steelMint'][(r() * 4) | 0], 0.12 + r() * 0.08, x + (r() - 0.5) * 0.5, y + 0.16, z + (r() - 0.5) * 0.5, { seg: 5 });
}

// Schematic park map drawn with 2D canvas; reused for the map board and the HUD minimap.
export const MAP_BOUNDS = { x0: -160, x1: 240, z0: -196, z1: 200 };   // three-sided sea + the four enlarged offshore islands (matches mapnav.js + jetski ARENA)
export function drawParkMap(c, size, opts = {}) {
  const x = c.getContext('2d');
  const sc = size / (MAP_BOUNDS.x1 - MAP_BOUNDS.x0);
  const ox = -MAP_BOUNDS.x0 * sc, oz = -MAP_BOUNDS.z0 * sc, zoff = (size - (MAP_BOUNDS.z1 - MAP_BOUNDS.z0) * sc) / 2;
  const X = (wx) => ox + wx * sc, Z = (wz) => zoff + oz + wz * sc;
  const rect = (x0, z0, x1, z1, fill, stroke) => { x.fillStyle = fill; x.fillRect(X(x0), Z(z0), (x1 - x0) * sc, (z1 - z0) * sc); if (stroke) { x.strokeStyle = stroke; x.lineWidth = Math.max(1, sc * 0.5); x.strokeRect(X(x0), Z(z0), (x1 - x0) * sc, (z1 - z0) * sc); } };
  // three-sided sea: fill the whole canvas with the sea gradient, then stamp the peninsula land mass + islands on top
  const g = x.createLinearGradient(0, Z(MAP_BOUNDS.z0), size, Z(MAP_BOUNDS.z1));
  g.addColorStop(0, '#7fd0d6'); g.addColorStop(0.55, '#5fb7c8'); g.addColorStop(1, '#2f7fa8');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  // land polygon: west mainland + peninsula (north coast → east coast → south coast), coast functions from world.js
  x.fillStyle = opts.bg || '#dfe8cf';
  x.beginPath();
  x.moveTo(X(MAP_BOUNDS.x0), Z(MAP_BOUNDS.z0)); x.lineTo(X(-142), Z(MAP_BOUNDS.z0));
  for (let wx = -142; wx <= 108; wx += 3) x.lineTo(X(wx), Z(northShore(wx)));
  for (let wz = northShore(108); wz <= southShore(108); wz += 3) x.lineTo(X(shoreX(wz)), Z(wz));
  for (let wx = 108; wx >= -142; wx -= 3) x.lineTo(X(wx), Z(southShore(wx)));
  x.lineTo(X(-142), Z(MAP_BOUNDS.z1)); x.lineTo(X(MAP_BOUNDS.x0), Z(MAP_BOUNDS.z1)); x.closePath(); x.fill();
  // reachable offshore sand islands (same ellipses as world.js ISLANDS) + a small theme dot (pavilion / deck / beacon / arbour)
  const ISLE_DOT = { coconut: '#1f8a86', gull: '#55617a', tide: '#c0392b', coral: '#e88fb0' };
  for (const isl of ISLANDS) {
    x.fillStyle = '#f0dba8'; x.beginPath(); x.ellipse(X(isl.x), Z(isl.z), isl.rx * sc, isl.rz * sc, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,246,224,0.55)'; x.lineWidth = Math.max(1, sc * 0.7); x.stroke();
    x.fillStyle = '#9ccf7a'; x.beginPath(); x.ellipse(X(isl.x), Z(isl.z), isl.rx * 0.66 * sc, isl.rz * 0.66 * sc, 0, 0, 7); x.fill();
    x.fillStyle = ISLE_DOT[isl.id] || '#1f8a86'; x.beginPath(); x.arc(X(isl.x), Z(isl.z), 3.1 * sc, 0, 7); x.fill();
    x.strokeStyle = '#fff6e0'; x.lineWidth = Math.max(1, sc * 0.45); x.stroke();
  }
  // zones
  rect(-30, -15, 30, 94, '#e9dcc3');                    // main street
  rect(-42, 114, 42, 127, '#efe6d2');                   // forecourt
  rect(-28, 96, 28, 112, '#f3ead8');                    // plaza
  x.fillStyle = '#b9d6a0'; x.beginPath(); x.arc(X(2), Z(-45), 24 * sc, 0, 7); x.fill(); // garden disc
  rect(30, -110, 52, 110, '#ead8b0');                   // promenade + boardwalk
  rect(52, -110, 100, 110, '#f4e2b8');                  // beach
  // roads in the mechanical zone (ring road)
  x.strokeStyle = '#8f8a80'; x.lineWidth = 6 * sc; x.lineJoin = 'round'; x.strokeRect(X(-118), Z(-22), 84 * sc, 86 * sc);
  x.strokeStyle = '#c9c4b8'; x.lineWidth = 5.6 * sc; x.strokeRect(X(-118), Z(-22), 84 * sc, 86 * sc);
  // main street + paths
  rect(-9, -15, 9, 94, '#d9c9a8');
  rect(0, -60, 4.2, -15, '#e6d8bb'); rect(-25, -47, 15, -43, '#e6d8bb'); rect(13, -47, 36, -43, '#e6d8bb');
  rect(50, -111, 52, -111 + 222, '#a9865e'); // boardwalk edge hint
  // pier
  rect(102, 17, 160, 23, '#a9865e');
  // gate
  rect(-11, 103, 11, 105, '#e2604c');
  // ferris wheel
  x.strokeStyle = '#e2604c'; x.lineWidth = Math.max(1.5, sc * 1.2); x.beginPath(); x.arc(X(-62), Z(6), 26 * sc, 0, 7); x.stroke();
  x.strokeStyle = 'rgba(226,96,76,0.45)'; x.lineWidth = Math.max(1, sc * 0.4);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(X(-62), Z(6)); x.lineTo(X(-62 + Math.cos(a) * 26), Z(6 + Math.sin(a) * 26)); x.stroke(); }
  // coaster loop
  const cp = [[-100, -36], [-122, -36], [-125, -60], [-121, -96], [-104, -102], [-88, -94], [-72, -88], [-54, -84], [-42, -74], [-48, -62], [-68, -58], [-86, -52], [-88, -42], [-80, -36]];
  x.strokeStyle = '#c0392b'; x.lineWidth = Math.max(1.5, sc * 1.3); x.beginPath(); cp.forEach(([px, pz], i) => i ? x.lineTo(X(px), Z(pz)) : x.moveTo(X(px), Z(pz))); x.closePath(); x.stroke();
  // other rides
  // landmark dots only — no text labels on the map (the HUD sidebar carries the names)
  const dot = (wx, wz, r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(X(wx), Z(wz), r * sc, 0, 7); x.fill(); };
  dot(-108, 48, 6.5, '#b8482f'); dot(-78, 52, 8, '#d98a2b'); dot(-38, 48, 9.5, '#7a2f4f'); dot(-102, 0, 11.5, '#2f6f8a');
  dot(92, -92, 6.5, '#c0392b'); dot(2, -45, 8.5, '#2f9ac4'); dot(73, -62, 5, '#7a2f4f'); dot(19, -98, 5, '#e88fb0');
  dot(2, -105, 5.5, '#1f8a86'); dot(66.4, 5, 3.4, '#1f8a86');
  // stalls + drink kiosk (registered by buildPark() in stallMarks; rotated to match their facing)
  for (const m of stallMarks) {
    x.save(); x.translate(X(m.x), Z(m.z)); x.rotate(-m.ry);
    x.fillStyle = '#b8482f'; x.fillRect(-3.0 * sc, -2.1 * sc, 6.0 * sc, 4.2 * sc);
    x.restore();
  }
  // rental points (south forecourt + north lookout path): coral badge with a little bicycle glyph
  for (const m of RENTAL_MARKS) {
    const px = X(m.x), pz = Z(m.z), rr = Math.max(8, 3.9 * sc);
    x.fillStyle = '#10263f'; x.beginPath(); x.arc(px, pz, rr + 2.4, 0, 7); x.fill();
    x.fillStyle = '#ff8a5c'; x.beginPath(); x.arc(px, pz, rr, 0, 7); x.fill();
    x.strokeStyle = '#fff6e0'; x.lineWidth = Math.max(1.6, rr * 0.24); x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath();
    x.arc(px - rr * 0.36, pz + rr * 0.16, rr * 0.28, 0, 7);
    x.moveTo(px + rr * 0.08, pz + rr * 0.16); x.arc(px + rr * 0.36, pz + rr * 0.16, rr * 0.28, 0, 7);
    x.moveTo(px - rr * 0.36, pz + rr * 0.16); x.lineTo(px - rr * 0.08, pz - rr * 0.26); x.lineTo(px + rr * 0.2, pz - rr * 0.26); x.lineTo(px + rr * 0.36, pz + rr * 0.16);
    x.moveTo(px + rr * 0.2, pz - rr * 0.26); x.lineTo(px - rr * 0.36, pz + rr * 0.16);
    x.stroke();
  }
  // border
  x.strokeStyle = opts.border || '#1f3556'; x.lineWidth = Math.max(2, size * 0.012); x.strokeRect(1, 1, size - 2, size - 2);
  return { X, Z, sc };
}
function makeParkMapTexture(ctx) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 640;
  const x = c.getContext('2d');
  const sc = 768 / (MAP_BOUNDS.x1 - MAP_BOUNDS.x0);
  const oy = -MAP_BOUNDS.z0 * sc;
  x.save(); x.translate(0, 0); x.scale(1, 1);
  // draw via square canvas helper onto a rect region
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = 640;
  drawParkMap(tmp, 640, { bg: '#e9efe0' });
  x.fillStyle = '#1f3556'; x.fillRect(0, 0, 768, 640);
  x.drawImage(tmp, (768 - 640) / 2, 0);
  // map board title: same auto-fit bilingual helper as every other sign (title + English subtitle)
  drawSignText(x, {
    text: '海风湾游乐园 导览图', sub: 'SEA BREEZE BAY · PARK MAP',
    fg: '#fff6e0', accent: '#f2b84b', shadow: true,
    box: { x0: 30, y0: 10, x1: 738, y1: 94 }, mainBase: 36, subBase: 20, gap: 4,
    canvasW: 768, canvasH: 640, label: 'map-board',
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
// ---- Park checklist board ("游玩攻略 / 游园清单") ----
// Static-layout canvas text (auto-fits every line with measureText), drawn once into a 720×900 texture; the header
// goes through drawSignText() so it lands in signTextAudit like every other bilingual canvas sign.
// `done` is an optional Set of item indexes (0-based) — checked items get a tick + struck-through colour.
export const GUIDE_ITEMS = [
  { lines: ['坐遍 7 大设施', '摩天轮 · 过山车 · 跳楼机 · 大摆锤 · 旋转木马 · 碰碰车 · 摆渡船'], en: 'Ride all 7 rides' },
  { lines: ['领一束海风气球'], en: 'Get a bunch of balloons' },
  { lines: ['吃一份铁板鱿鱼'], en: 'Try the grilled squid' },
  { lines: ['喝咖啡与鲜榨果汁'], en: 'Coffee & fresh juice at the beach bar' },
  { lines: ['躺椅上看海'], en: 'Lounge on the beach and watch the sea' },
  { lines: ['骑摩托艇出海'], en: 'Ride a jet ski out to sea' },
  { lines: ['登上一座小岛'], en: 'Land on one of the four islands' },
  { lines: ['夜晚看灯光'], en: 'See the park lights at night' },
];
const GUIDE_W = 720, GUIDE_H = 900;
const GUIDE_ZH_FONT = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
const GUIDE_EN_FONT = '"Trebuchet MS","Microsoft YaHei",Arial,sans-serif';
export function drawGuideBoard(x, done = null) {
  const W = GUIDE_W, H = GUIDE_H;
  // panel background: deep navy with a warm header band and a thin double frame
  x.fillStyle = '#1f3556'; x.fillRect(0, 0, W, H);
  let sr = 987654321;
  const rnd = () => { sr = (sr * 1664525 + 1013904223) >>> 0; return sr / 4294967296; };
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},0.035)`; x.fillRect(rnd() * W, rnd() * H, 20 + rnd() * 70, 2); }
  x.fillStyle = '#26456e'; x.fillRect(14, 14, W - 28, 136);
  x.strokeStyle = '#f2b84b'; x.lineWidth = 8; x.strokeRect(14, 14, W - 28, H - 28);
  x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 3; x.strokeRect(28, 28, W - 56, H - 56);
  // header (bilingual, auto-fit): title + English subtitle
  drawSignText(x, {
    text: '游玩攻略', sub: 'PARK CHECKLIST · 游园清单',
    fg: '#fff6e0', accent: '#f2b84b', shadow: true,
    box: { x0: 44, y0: 30, x1: W - 44, y1: 136 }, mainBase: 64, subBase: 24, gap: 6,
    canvasW: W, canvasH: H, label: 'guide-board',
  });
  // checklist rows: checkbox (26×26) + Chinese line(s) + English line, each auto-shrunk to fit the safe width
  const x0 = 58, x1 = W - 58, boxS = 26, tx = x0 + boxS + 16, maxW = x1 - tx;
  let y = 168;
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  GUIDE_ITEMS.forEach((it, idx) => {
    const isDone = !!(done && done.has(idx));
    const nZh = it.lines.length;
    const zhSize = 26, zhLead = 31, enSize = 15, enLead = 22;
    const rowH = nZh * zhLead + enLead + 8;
    // checkbox
    x.strokeStyle = isDone ? '#7fe0c8' : '#f2b84b'; x.lineWidth = 4; x.lineJoin = 'round';
    x.strokeRect(x0, y + 2, boxS, boxS);
    if (isDone) {
      x.fillStyle = 'rgba(127,224,200,0.18)'; x.fillRect(x0 + 3, y + 5, boxS - 6, boxS - 6);
      x.strokeStyle = '#7fe0c8'; x.lineWidth = 5; x.beginPath();
      x.moveTo(x0 + 6, y + 17); x.lineTo(x0 + 12, y + 23); x.lineTo(x0 + 21, y + 10); x.stroke();
    }
    // Chinese lines (bold, auto-fit width)
    let cy = y + 21;
    x.fillStyle = isDone ? 'rgba(255,246,224,0.55)' : '#fff6e0';
    for (const line of it.lines) {
      let sz = zhSize;
      x.font = `800 ${sz}px ${GUIDE_ZH_FONT}`;
      let m = x.measureText(line); if (m.width > maxW) { sz *= maxW / m.width; x.font = `800 ${sz.toFixed(2)}px ${GUIDE_ZH_FONT}`; }
      x.fillText(line, tx, cy);
      if (isDone) { const w2 = x.measureText(line).width; x.strokeStyle = 'rgba(127,224,200,0.75)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(tx, cy - 7); x.lineTo(tx + w2, cy - 7); x.stroke(); }
      cy += zhLead;
    }
    // English line (auto-fit width)
    let es = enSize;
    x.font = `600 ${es}px ${GUIDE_EN_FONT}`;
    let em = x.measureText(it.en); if (em.width > maxW) { es *= maxW / em.width; x.font = `600 ${es.toFixed(2)}px ${GUIDE_EN_FONT}`; }
    x.fillStyle = isDone ? 'rgba(160,222,208,0.85)' : '#f2b84b';
    x.fillText(it.en, tx, cy + 2);
    y += rowH + 12;
  });
  // footer note (small, within the inner frame)
  x.font = `600 13px ${GUIDE_EN_FONT}`; x.fillStyle = 'rgba(255,246,224,0.7)'; x.textAlign = 'center';
  x.fillText('海风湾游乐园 · 全部免费 · 完成一项就在牌子上打勾', W / 2, H - 38);
}
function makeGuideBoard(ctx) {
  const c = document.createElement('canvas'); c.width = GUIDE_W; c.height = GUIDE_H;
  const x = c.getContext('2d');
  drawGuideBoard(x, null);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  const board = {
    canvas: c, texture: t, w: GUIDE_W, h: GUIDE_H, items: GUIDE_ITEMS.length,
    setProgress(done) { drawGuideBoard(c.getContext('2d'), done); t.needsUpdate = true; return [...done]; },
  };
  ctx.guideBoard = board;
  return board;
}
function makeClockTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = '#fbf3e0'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
  x.strokeStyle = '#b8482f'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.strokeStyle = '#1f3556'; x.lineWidth = i % 3 ? 5 : 9; x.beginPath(); x.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); x.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); x.stroke(); }
  x.strokeStyle = '#1f3556'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 52, 128 - 38); x.stroke();
  x.lineWidth = 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 20, 128 - 84); x.stroke();
  x.fillStyle = '#b8482f'; x.beginPath(); x.arc(128, 128, 10, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
