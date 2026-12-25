// Enlarged offshore islands (椰风岛 / 海鸥岛 / 听潮岛 / 珊瑚岛): sand dome + lawn cap that hugs islandH(), plus a
// themed set of low-poly park furniture per island — all merged into the park GeoBuilder (static:* meshes, zero
// extra draw calls): pavilion / lookout deck / tide pavilion / flower arbour, benches + sun loungers registered as
// real sit / lie rest points, stone & plank paths laid on the dome, palms, flower beds, lamps (bulbWarm glow at
// night), a bilingual island name board, life ring, pennant and shoreline rocks with colliders.
// Every position here is derived from ISLANDS (world.js); the walkable height is islandH(), never hard-coded.
import * as THREE from '../../vendor/three/three.module.js';
import { ISLANDS, islandH } from './world.js';
import { palm, bench, sunLounger, lamp, flowers, pushRestPoint } from './park.js';

const TAU = Math.PI * 2;
const W = (isl, u, v) => { const x = isl.x + u * isl.rx, z = isl.z + v * isl.rz; return { x, z, y: islandH(x, z) }; };

// ---- lawn cap: a polar mesh whose vertices sit exactly 3.5 cm above islandH() (the old squashed hemisphere
// floated up to 0.36 m above the sand dome at its rim and swallowed the player's feet on the slope) ----
function grassCap(B, isl) {
  const rn = 0.66, rings = 5, segs = 28;
  const pos = [], uv = [], idx = [];
  const cx = isl.x, cz = isl.z;
  pos.push(cx, islandH(cx, cz) + 0.035, cz); uv.push(cx / 4, cz / 4);
  for (let r = 1; r <= rings; r++) {
    const rr = rn * r / rings;
    for (let s = 0; s < segs; s++) {
      const a = s / segs * TAU;
      const x = cx + Math.cos(a) * rr * isl.rx, z = cz + Math.sin(a) * rr * isl.rz;
      pos.push(x, islandH(x, z) + (r === rings ? 0.012 : 0.035), z);
      uv.push(x / 4, z / 4);
    }
  }
  for (let s = 0; s < segs; s++) idx.push(0, 1 + (s + 1) % segs, 1 + s);
  for (let r = 1; r < rings; r++) {
    const a0 = 1 + (r - 1) * segs, b0 = 1 + r * segs;
    for (let s = 0; s < segs; s++) {
      const s1 = (s + 1) % segs;
      idx.push(a0 + s, a0 + s1, b0 + s, a0 + s1, b0 + s1, b0 + s);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  B.geo('islandGrass', g, 0, 0, 0);
}

// ---- paths laid on the dome: little stone slabs / plank boards, each sampled at islandH(x,z) ----
function pathTiles(B, pts, o = {}) {
  const key = o.mat || 'plaza', w = o.w || 0.95, tile = o.tile || 0.74, gap = o.gap || 1.02, thick = o.thick || 0.12;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / gap));
    const ry = Math.atan2(bx - ax, bz - az);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const y = islandH(x, z);
      const j = (((i * 7 + k * 13) % 5) - 2) * (o.jitter ?? 0.06);
      B.box(key, w * (0.9 + ((i + k) % 3) * 0.07), thick, tile, x, y + 0.015, z, ry + j);
    }
  }
}

// ---- octagonal pavilion (roof cone + 8 posts, enterable: low plinth with a walkable top collider) ----
function pavilion(B, col, fx, x, z, o = {}) {
  const gy = islandH(x, z), R = o.r || 2.6, top = gy + 0.14, postH = o.postH || 2.7;
  const postKey = o.postKey || 'steelWhite', roofKey = o.roofKey || 'roofTeal';
  B.cylB('concrete', R * 0.98, R * 1.04, 0.36, x, top - 0.36, z, { seg: 8, ry: Math.PI / 8 });   // plinth top surface = `top` (walkable collider top)
  B.cyl('plaza', R * 0.9, R * 0.92, 0.04, x, top - 0.02, z, { seg: 8, ry: Math.PI / 8 });          // paving inlay, flush with the top
  col.addCircle(x, z, R, 'island-pavilion', top);
  const pr = R - 0.42, pts = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + Math.PI / 8;
    const px = x + Math.cos(a) * pr, pz = z + Math.sin(a) * pr;
    pts.push([px, pz]);
    B.boxB(postKey, 0.16, postH, 0.16, px, top, pz, -a);
    B.box('stuccoNavy', 0.24, 0.2, 0.24, px, top + 0.1, pz, -a);          // post foot
    col.addCircle(px, pz, 0.14, 'island-post');
  }
  for (let i = 0; i < 8; i++) {
    const a = pts[i], b = pts[(i + 1) % 8];
    B.beam(postKey, [a[0], top + postH - 0.1, a[1]], [b[0], top + postH - 0.1, b[1]], 0.12, 0.16);
  }
  // octagonal roof cone + brass finial (kept above the pm wall line so the headroom inside stays clear)
  B.cyl(roofKey, 0.24, R + 0.38, 1.3, x, top + postH + 0.65, z, { seg: 8, ry: Math.PI / 8 });
  B.cyl('brass', R + 0.3, R + 0.34, 0.1, x, top + postH + 0.03, z, { seg: 8, ry: Math.PI / 8 });
  if (o.beacon) {
    // small beacon lantern on the roof apex (glassLamp + bulbWarm → glows at night, sprite in fx.bulbs)
    B.cylB('brass', 0.1, 0.2, 0.34, x, top + postH + 1.3, z, { seg: 8 });
    B.sphere('glassLamp', 0.24, x, top + postH + 1.86, z, { seg: 10 });
    B.sphere('bulbWarm', 0.13, x, top + postH + 1.86, z, { seg: 6 });
    B.cyl('brass', 0.12, 0.44, 0.26, x, top + postH + 2.22, z, { seg: 10 });
    B.sphere('brass', 0.11, x, top + postH + 2.42, z, { seg: 8 });
    fx.bulbs.push(x, top + postH + 1.86, z);
  } else {
    B.cylB('brass', 0.06, 0.1, 0.5, x, top + postH + 1.3, z, { seg: 6 });
    B.sphere('brass', 0.16, x, top + postH + 1.88, z, { seg: 8 });
  }
  return { x, z, y: top, top, R, postH, pr };
}

// ---- rectangular wooden lookout deck (walkable top + corner legs + slat roof + railings) ----
function deckHouse(B, col, x, z, o = {}) {
  const gy = islandH(x, z), hx = o.hx || 2.4, hz = o.hz || 2.0, top = gy + (o.rise ?? 0.28);
  // deck planks + skirt
  B.box('planks', hx * 2, 0.16, hz * 2, x, top - 0.08, z);
  B.box('bark', hx * 2 + 0.12, 0.12, hz * 2 + 0.12, x, top - 0.2, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lx = x + sx * (hx - 0.25), lz = z + sz * (hz - 0.25);
    const lg = islandH(lx, lz);
    B.cylB('bark', 0.13, 0.16, Math.max(0.2, top - 0.26 - lg + 0.25), lx, lg - 0.25, lz, { seg: 7 });
  }
  col.addBox(x, z, hx, hz, 0, 'island-deck', top);
  const postH = o.postH || 2.5;
  const roofKey = o.postKey || 'bark';
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = x + sx * (hx - 0.22), pz = z + sz * (hz - 0.22);
    B.boxB(roofKey, 0.16, postH, 0.16, px, top, pz);
    col.addCircle(px, pz, 0.14, 'island-post');
  }
  // beams + slat roof (planks across the beams)
  const beamY = top + postH - 0.08;
  for (const sz of [-1, 1]) B.beam(roofKey, [x - hx - 0.12, beamY, z + sz * (hz - 0.22)], [x + hx + 0.12, beamY, z + sz * (hz - 0.22)], 0.12, 0.16);
  B.beam(roofKey, [x - hx - 0.12, beamY + 0.06, z], [x + hx + 0.12, beamY + 0.06, z], 0.1, 0.14);
  for (let i = 0; i < 9; i++) {
    const rx = x - hx + 0.2 + i * ((hx * 2 - 0.4) / 8);
    B.box('planks', 0.42, 0.07, hz * 2 + 0.55, rx, beamY + 0.105, z);
  }
  return { x, z, y: top, top, hx, hz, postH };
}

// ---- island name board (bilingual, drawSignText safe box) ----
function islandSign(B, col, x, z, ry, text, o = {}) {
  const y = islandH(x, z) - 0.08;
  B.pushFrame(x, y, z, ry);
  B.boxB('concrete', 2.6, 0.22, 0.5, 0, 0, 0);
  for (const px of [-1.05, 1.05]) B.boxB('steelWhite', 0.11, 2.3, 0.11, px, 0, 0);
  B.box('stuccoNavy', 2.45, 0.74, 0.1, 0, 1.86, 0.0);
  // B.sign() draws both faces at the same z, so the flipped face would sit behind the board box when seen from
  // the back — call it once per side (z ±0.056) so the island name reads from both directions.
  const sopts = { bg: o.bg || '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: o.sub };
  B.sign(text, sopts, 2.3, 0.66, 0, 1.86, 0.056, 0);
  B.sign(text, sopts, 2.3, 0.66, 0, 1.86, -0.056, 0);
  B.popFrame();
  col.addCircle(x + Math.cos(ry) * 1.05, z - Math.sin(ry) * 1.05, 0.2, 'island-sign');
  col.addCircle(x - Math.cos(ry) * 1.05, z + Math.sin(ry) * 1.05, 0.2, 'island-sign');
  col.addBox(x, z, 1.3, 0.25, ry, 'island-footing', y + 0.24);
}

function islandFlag(B, col, x, z, matKey, ry = 0.4) {
  const y = islandH(x, z) - 0.1;
  B.cylB('steelWhite', 0.05, 0.07, 3.4, x, y, z, { seg: 8 });
  B.sphere('brass', 0.1, x, y + 3.48, z, { seg: 8 });
  B.cylB('concrete', 0.16, 0.22, 0.16, x, y, z, { seg: 8 });
  B.geo(matKey, new THREE.PlaneGeometry(1.25, 0.68).toNonIndexed(), x + 0.64 * Math.cos(ry), y + 3.0, z - 0.64 * Math.sin(ry), 0, ry, 0);
  col.addCircle(x, z, 0.18, 'island-flag');
}

function lifeRing(B, x, y, z, ry) {
  B.torus('steelCoral', 0.28, 0.085, x, y, z, { ry, rs: 6, ts: 14 });
  B.torus('steelWhite', 0.28, 0.035, x + Math.sin(ry) * 0.05, y, z + Math.cos(ry) * 0.05, { ry, rs: 5, ts: 14 });
  B.rod('steelWhite', x, y + 0.3, z, x, y + 0.5, z, 0.02, 5);
}

function flowerBed(B, col, x, z, w, d, n, seed) {
  const y = islandH(x, z);
  B.pushFrame(x, y, z, 0);
  B.boxB('curb', w + 0.2, 0.16, d + 0.2, 0, -0.04, 0);
  B.box('soil', w, 0.1, d, 0, 0.08, 0);
  flowers(B, n, seed, w * 0.86, d * 0.86, 0.1);
  B.popFrame();
  col.addBox(x, z, w / 2 + 0.08, d / 2 + 0.08, 0, 'island-flowerbed', y + 0.2);
}

function islandLamp(B, col, fx, x, z, o = {}) {
  lamp(B, col, fx, x, z, { y: islandH(x, z) - 0.12, h: o.h || 3.8, ry: o.ry || 0, side: 1, banner: false });
}

function islandRock(B, col, isl, u, v, r) {
  const x = isl.x + u * isl.rx, z = isl.z + v * isl.rz, y = islandH(x, z);
  B.geo('rock', new THREE.DodecahedronGeometry(r, 0), x, Math.max(y, -0.1) + r * 0.3, z, u * 2.1, v * 3.7, 0.2, 1, 0.7, 1);
  col.addCircle(x, z, r * 0.8, 'island-rock');
}

function islandPalm(B, col, isl, u, v, s, ry) {
  const p = W(isl, u, v);
  palm(B, col, p.x, p.z, s, ry, { y: p.y - 0.05 });
}

function islandBed(B, col, isl, u, v, w, d, n, seed) {
  const p = W(isl, u, v);
  flowerBed(B, col, p.x, p.z, w, d, n, seed);
}

// ---- per-island themed dressing ----
const THEMES = {
  // 椰风岛 — 椰林凉亭: teal-roofed octagonal pavilion in a palm grove, boardwalk from the south-west shore
  coconut(isl, ctx) {
    const { B, col, fx, interactables: inter } = ctx;
    const pav = pavilion(B, col, fx, isl.x, isl.z, { r: 2.6, postH: 2.75, roofKey: 'roofTeal', postKey: 'steelWhite' });
    // two benches under the roof, facing each other across the plinth (real sit rest points)
    bench(B, col, isl.x, isl.z + 1.4, Math.PI, { y: pav.top }); pushRestPoint(inter, 'sit', isl.x, isl.z + 1.4, Math.PI, pav.top);
    bench(B, col, isl.x, isl.z - 1.4, 0, { y: pav.top }); pushRestPoint(inter, 'sit', isl.x, isl.z - 1.4, 0, pav.top);
    // sea-view bench on the west slope, looking out toward the park
    const vb = W(isl, -0.55, 0.30), vry = Math.atan2(-1, 0.3);
    bench(B, col, vb.x, vb.z, vry, { y: vb.y }); pushRestPoint(inter, 'sit', vb.x, vb.z, vry, vb.y);
    // landing boardwalk (south-west shore) → stepping stones → pavilion
    const shore = W(isl, -0.80, 0.46), mid = W(isl, -0.60, 0.36);
    pathTiles(B, [[shore.x, shore.z], [mid.x, mid.z]], { mat: 'planks', w: 1.45, tile: 0.92, gap: 1.0, thick: 0.1, jitter: 0.015 });
    const p1 = W(isl, -0.44, 0.28), p2 = W(isl, -0.26, 0.16), p3 = W(isl, -0.12, 0.10);
    pathTiles(B, [[mid.x, mid.z], [p1.x, p1.z], [p2.x, p2.z], [p3.x, p3.z]], { mat: 'plaza', w: 0.95 });
    // sign beside the boardwalk, facing the arriving visitor (south-west)
    const sg = W(isl, -0.62, 0.50);
    islandSign(B, col, sg.x, sg.z, -0.64, '椰风岛', { bg: '#1f8a86', sub: 'COCONUT ISLE · PALM PAVILION' });
    // palms, flower beds, lamps, life ring, pennant, rocks
    for (const [u, v, s, ry] of [[-0.40, -0.42, 1.08, 0.5], [0.44, -0.36, 1.15, 2.2], [0.55, 0.30, 0.95, 3.8], [-0.15, 0.62, 1.0, 1.3], [0.18, 0.58, 0.85, 4.4], [0.62, 0.0, 1.05, 5.1], [-0.68, 0.08, 0.95, 2.8]]) islandPalm(B, col, isl, u, v, s, ry);
    islandBed(B, col, isl, -0.30, -0.27, 2.6, 1.7, 11, 601);
    islandBed(B, col, isl, 0.33, -0.22, 2.4, 1.6, 10, 602);
    islandBed(B, col, isl, 0.36, 0.25, 2.6, 1.8, 12, 603);
    const l1 = W(isl, -0.19, 0.17), l2 = W(isl, 0.02, 0.21);
    islandLamp(B, col, fx, l1.x, l1.z, { h: 3.8 }); islandLamp(B, col, fx, l2.x, l2.z, { h: 3.8 });
    const lpr = pav.pr + 0.16;
    lifeRing(B, isl.x + Math.cos(2.749) * lpr, pav.top + 1.12, isl.z + Math.sin(2.749) * lpr, Math.atan2(Math.cos(2.749), Math.sin(2.749)));
    const fl = W(isl, -0.84, 0.34); islandFlag(B, col, fl.x, fl.z, 'fabricCoral', 0.7);
    for (const [u, v, r] of [[0.62, 0.5, 1.3], [-0.55, 0.62, 1.0], [0.2, -0.78, 1.1], [0.42, -0.62, 0.9], [-0.55, -0.62, 0.95]]) islandRock(B, col, isl, u, v, r);
    return { pavilion: { x: pav.x, z: pav.z, y: pav.top, top: pav.top }, sign: { x: sg.x, z: sg.z }, benches: 3, loungers: 0, landing: { x: shore.x, z: shore.z } };
  },

  // 海鸥岛 — 观鸟台: raised wooden deck with slat roof, railings, a brass telescope and two sea-facing benches
  gull(isl, ctx) {
    const { B, col, fx, interactables: inter } = ctx;
    const deck = deckHouse(B, col, isl.x, isl.z, { hx: 2.4, hz: 2.0, rise: 0.28, postH: 2.5, postKey: 'bark' });
    // benches on the deck facing east (open sea / gull colony)
    for (const dz of [-1.0, 1.0]) {
      bench(B, col, isl.x + 0.85, isl.z + dz, Math.PI / 2, { y: deck.top });
      pushRestPoint(inter, 'sit', isl.x + 0.85, isl.z + dz, Math.PI / 2, deck.top);
    }
    // railings: east edge full, north / south edges from the middle eastwards (west edge stays open = entrance)
    fenceLine(B, col, isl.x + 2.34, isl.z - 1.95, isl.x + 2.34, isl.z + 1.95, deck.top);
    fenceLine(B, col, isl.x - 0.6, isl.z - 1.95, isl.x + 2.34, isl.z - 1.95, deck.top);
    fenceLine(B, col, isl.x - 0.6, isl.z + 1.95, isl.x + 2.34, isl.z + 1.95, deck.top);
    // brass telescope at the east railing
    const tx = isl.x + 1.9, tz = isl.z;
    B.cylB('steelDark', 0.05, 0.07, 1.05, tx, deck.top, tz, { seg: 8 });
    B.cyl('brass', 0.08, 0.12, 0.62, tx + 0.12, deck.top + 1.2, tz, { seg: 10, rz: -Math.PI / 2 * 0.82 });
    B.cyl('chrome', 0.05, 0.06, 0.22, tx + 0.38, deck.top + 1.31, tz, { seg: 8, rz: -Math.PI / 2 * 0.82 });
    col.addCircle(tx, tz, 0.2, 'island-scope');
    // stepping-stone path from the west shore to the deck's west edge
    const shore = W(isl, -0.80, 0.10), a = W(isl, -0.56, 0.06), b = W(isl, -0.34, 0.02);
    pathTiles(B, [[shore.x, shore.z], [a.x, a.z], [b.x, b.z], [isl.x - 2.55, isl.z]], { mat: 'plaza', w: 0.95 });
    // sign beside the path, facing the visitor arriving from the west
    const sg = W(isl, -0.58, 0.32);
    islandSign(B, col, sg.x, sg.z, -1.05, '海鸥岛', { bg: '#55617a', sub: 'GULL ROCK · BIRD LOOKOUT' });
    for (const [u, v, s, ry] of [[-0.22, -0.56, 1.0, 0.6], [0.50, -0.42, 1.1, 2.4], [0.42, 0.50, 0.95, 4.0], [-0.36, 0.56, 1.0, 1.5]]) islandPalm(B, col, isl, u, v, s, ry);
    islandBed(B, col, isl, 0.12, 0.56, 2.4, 1.6, 10, 611);
    islandBed(B, col, isl, -0.46, -0.34, 2.2, 1.5, 9, 612);
    const l1 = W(isl, -0.24, 0.14), l2 = W(isl, -0.24, -0.14);
    islandLamp(B, col, fx, l1.x, l1.z, { h: 3.8 }); islandLamp(B, col, fx, l2.x, l2.z, { h: 3.8 });
    lifeRing(B, isl.x + 2.34, deck.top + 0.72, isl.z + 1.2, Math.PI / 2);
    const fl = W(isl, -0.68, -0.18); islandFlag(B, col, fl.x, fl.z, 'fabricTeal', 0.4);
    for (const [u, v, r] of [[0.55, 0.45, 1.1], [-0.5, -0.55, 0.95], [0.15, 0.7, 0.85], [0.62, -0.35, 1.0]]) islandRock(B, col, isl, u, v, r);
    return { deck: { x: deck.x, z: deck.z, y: deck.top, top: deck.top }, sign: { x: sg.x, z: sg.z }, benches: 2, loungers: 0, landing: { x: shore.x, z: shore.z } };
  },

  // 听潮岛 — 潮声灯塔亭: red-roofed octagonal pavilion with a beacon lantern, tide-pool rocks and a north view bench
  tide(isl, ctx) {
    const { B, col, fx, interactables: inter } = ctx;
    const pav = pavilion(B, col, fx, isl.x, isl.z, { r: 2.6, postH: 2.6, roofKey: 'roofRed', postKey: 'steelNavy', beacon: true });
    bench(B, col, isl.x, isl.z + 1.4, Math.PI, { y: pav.top }); pushRestPoint(inter, 'sit', isl.x, isl.z + 1.4, Math.PI, pav.top);
    bench(B, col, isl.x, isl.z - 1.4, 0, { y: pav.top }); pushRestPoint(inter, 'sit', isl.x, isl.z - 1.4, 0, pav.top);
    // sea-view bench on the north-west slope facing the open north sea (ry = π → local +z points to −z)
    const vb = W(isl, 0.55, -0.40);
    bench(B, col, vb.x, vb.z, Math.PI, { y: vb.y }); pushRestPoint(inter, 'sit', vb.x, vb.z, Math.PI, vb.y);
    // landing boardwalk (south shore) → stepping stones → pavilion south entrance
    const shore = W(isl, 0.08, 0.82), mid = W(isl, 0.04, 0.58);
    pathTiles(B, [[shore.x, shore.z], [mid.x, mid.z]], { mat: 'planks', w: 1.45, tile: 0.92, gap: 1.0, thick: 0.1, jitter: 0.015 });
    const b = W(isl, 0.02, 0.36), c = W(isl, 0.0, 0.20);
    pathTiles(B, [[mid.x, mid.z], [b.x, b.z], [c.x, c.z], [isl.x, isl.z + 2.9]], { mat: 'plaza', w: 0.95 });
    const sg = W(isl, 0.30, 0.52);
    islandSign(B, col, sg.x, sg.z, 0.18, '听潮岛', { bg: '#b8482f', sub: 'TIDE SONG ISLE · TIDE PAVILION' });
    for (const [u, v, s, ry] of [[-0.45, 0.35, 1.05, 0.7], [0.52, 0.30, 1.0, 2.5], [-0.35, 0.62, 0.95, 4.2], [-0.20, -0.62, 1.05, 1.5], [0.30, -0.58, 0.9, 3.3]]) islandPalm(B, col, isl, u, v, s, ry);
    islandBed(B, col, isl, -0.28, 0.10, 2.4, 1.6, 10, 621);
    islandBed(B, col, isl, 0.20, -0.20, 2.6, 1.7, 11, 622);
    const l1 = W(isl, -0.12, 0.16), l2 = W(isl, 0.12, 0.16);
    islandLamp(B, col, fx, l1.x, l1.z, { h: 3.8 }); islandLamp(B, col, fx, l2.x, l2.z, { h: 3.8 });
    lifeRing(B, isl.x + Math.cos(2.749) * (pav.pr + 0.16), pav.top + 1.1, isl.z + Math.sin(2.749) * (pav.pr + 0.16), Math.atan2(Math.cos(2.749), Math.sin(2.749)));
    const fl = W(isl, -0.20, 0.66); islandFlag(B, col, fl.x, fl.z, 'fabricYellow', 0.3);
    // tide-pool rocks (west / north-east) + one on the east flank
    for (const [u, v, r] of [[-0.66, 0.22, 1.4], [-0.55, -0.62, 1.1], [0.42, -0.66, 1.3], [0.66, -0.28, 1.0], [0.62, 0.30, 1.0], [-0.36, -0.74, 1.0]]) islandRock(B, col, isl, u, v, r);
    return { pavilion: { x: pav.x, z: pav.z, y: pav.top, top: pav.top }, sign: { x: sg.x, z: sg.z }, benches: 3, loungers: 0, landing: { x: shore.x, z: shore.z } };
  },

  // 珊瑚岛 — 花棚躺椅区: flower arbour + two sea-facing sun loungers with a little table
  coral(isl, ctx) {
    const { B, col, fx, interactables: inter } = ctx;
    const cx = isl.x, cz = isl.z, gy = islandH(cx, cz);
    const postH = 2.75, topY = gy - 0.06 + postH;
    // four posts + cross beams + plank slats
    for (const sx of [-1.7, 1.7]) for (const sz of [-1.25, 1.25]) {
      B.boxB('steelWhite', 0.14, postH, 0.14, cx + sx, gy - 0.06, cz + sz);
      col.addCircle(cx + sx, cz + sz, 0.13, 'island-post');
      B.box('stuccoNavy', 0.22, 0.18, 0.22, cx + sx, gy + 0.04, cz + sz);
    }
    for (const sz of [-1.25, 1.25]) B.beam('steelWhite', [cx - 1.95, topY, cz + sz], [cx + 1.95, topY, cz + sz], 0.1, 0.15);
    for (const sx of [-1.7, 1.7]) B.beam('steelWhite', [cx + sx, topY + 0.05, cz - 1.45], [cx + sx, topY + 0.05, cz + 1.45], 0.1, 0.13);
    for (let i = -3; i <= 3; i++) B.box('planks', 0.32, 0.07, 3.0, cx + i * 0.55, topY + 0.115, cz);
    // flowering vines along the beams + hanging blooms
    for (let i = 0; i < 10; i++) {
      const t = (i % 5) / 4 - 0.5, side = i < 5 ? -1 : 1;
      const vx = cx + t * 3.6, vz = cz + side * 1.25;
      B.sphere('hedge', 0.34 + (i % 2) * 0.08, vx, topY + 0.1, vz, { seg: 7, sy: 0.8 });
      B.sphere(['steelCoral', 'steelYellow', 'neonPink', 'steelMint'][i % 4], 0.11, vx + 0.18, topY + 0.28, vz + side * 0.15, { seg: 5 });
    }
    for (const sx of [-1.7, 1.7]) B.sphere('hedge', 0.42, cx + sx, topY - 0.1, cz + 1.25, { seg: 7, sy: 0.75 });
    // two sun loungers facing south (open sea) + little table between them
    const l1 = W(isl, 0.24, 0.20), l2 = W(isl, 0.44, 0.18), tb = W(isl, 0.34, 0.245);
    sunLounger(B, col, l1.x, l1.z, 0, { y: l1.y, pad: 'fabricCoral' }); pushRestPoint(inter, 'lie', l1.x, l1.z, 0, l1.y, { seatTop: 0.42 });
    sunLounger(B, col, l2.x, l2.z, 0, { y: l2.y, pad: 'fabricTeal' }); pushRestPoint(inter, 'lie', l2.x, l2.z, 0, l2.y, { seatTop: 0.42 });
    B.cylB('bark', 0.28, 0.32, 0.06, tb.x, tb.y - 0.02, tb.z, { seg: 10 });
    B.cylB('steelDark', 0.05, 0.07, 0.66, tb.x, tb.y + 0.04, tb.z, { seg: 8 });
    B.cyl('planks', 0.4, 0.4, 0.06, tb.x, tb.y + 0.72, tb.z, { seg: 16 });
    B.cylB('stuccoTeal', 0.035, 0.05, 0.1, tb.x, tb.y + 0.75, tb.z + 0.2, { seg: 8 });
    B.sphere('stuccoCoral', 0.045, tb.x, tb.y + 0.88, tb.z + 0.2, { seg: 6 });
    col.addCircle(tb.x, tb.z, 0.36, 'island-table');
    // landing boardwalk (north shore) → stepping stones → arbour
    const shore = W(isl, -0.05, -0.82), mid = W(isl, -0.04, -0.60);
    pathTiles(B, [[shore.x, shore.z], [mid.x, mid.z]], { mat: 'planks', w: 1.45, tile: 0.92, gap: 1.0, thick: 0.1, jitter: 0.015 });
    const a = W(isl, -0.03, -0.38), b = W(isl, -0.02, -0.22);
    pathTiles(B, [[mid.x, mid.z], [a.x, a.z], [b.x, b.z], [cx, cz - 1.85]], { mat: 'plaza', w: 0.95 });
    const sg = W(isl, 0.20, -0.62);
    islandSign(B, col, sg.x, sg.z, Math.PI - 0.2, '珊瑚岛', { bg: '#7a2f4f', sub: 'CORAL CAY · FLOWER LOUNGE' });
    for (const [u, v, s, ry] of [[-0.50, 0.30, 1.0, 0.5], [0.55, 0.42, 1.05, 2.3], [-0.52, -0.32, 1.0, 3.9], [0.50, -0.48, 0.95, 1.4]]) islandPalm(B, col, isl, u, v, s, ry);
    islandBed(B, col, isl, -0.28, 0.18, 2.6, 1.8, 12, 631);
    islandBed(B, col, isl, 0.34, -0.18, 2.4, 1.6, 10, 632);
    islandBed(B, col, isl, -0.30, -0.20, 2.4, 1.6, 10, 633);
    const lm1 = W(isl, -0.14, -0.16), lm2 = W(isl, 0.14, -0.16);
    islandLamp(B, col, fx, lm1.x, lm1.z, { h: 3.8 }); islandLamp(B, col, fx, lm2.x, lm2.z, { h: 3.8 });
    lifeRing(B, cx + 1.7 + 0.14, gy + 1.25, cz + 1.25, 0);
    const fl = W(isl, -0.20, -0.66); islandFlag(B, col, fl.x, fl.z, 'fabricCoral', 0.6);
    for (const [u, v, r] of [[-0.60, 0.42, 1.2], [0.64, 0.36, 1.1], [0.50, -0.60, 0.9], [-0.60, -0.30, 1.0]]) islandRock(B, col, isl, u, v, r);
    return { arbour: { x: cx, z: cz, y: gy, top: topY }, sign: { x: sg.x, z: sg.z }, benches: 0, loungers: 2, landing: { x: shore.x, z: shore.z } };
  },
};

// simple white railing along one deck edge (with a collider segment so nobody walks off the deck)
function fenceLine(B, col, x1, z1, x2, z2, y0) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 1.5));
  for (let i = 0; i <= n; i++) { const t = i / n; B.boxB('steelWhite', 0.09, 1.0, 0.09, x1 + dx * t, y0, z1 + dz * t); }
  B.beam('steelWhite', [x1, y0 + 0.98, z1], [x2, y0 + 0.98, z2], 0.07, 0.07);
  B.beam('steelWhite', [x1, y0 + 0.55, z1], [x2, y0 + 0.55, z2], 0.05, 0.05);
  col.addSeg(x1, z1, x2, z2, 0.13, 'island-rail');
}

export function buildIslands(ctx) {
  const features = {};
  for (const isl of ISLANDS) {
    grassCap(ctx.B, isl);
    const fn = THEMES[isl.id];
    features[isl.id] = fn ? fn(isl, ctx) : null;
  }
  return features;
}
