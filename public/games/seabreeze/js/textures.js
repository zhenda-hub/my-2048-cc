// Procedural CanvasTextures + material library. No external image assets.
import * as THREE from '../../vendor/three/three.module.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function tex(c, { repeat = true, srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}
function speckle(ctx, w, h, n, r, colors, rand) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[(rand() * colors.length) | 0];
    ctx.globalAlpha = 0.15 + rand() * 0.35;
    const s = 1 + rand() * r;
    ctx.fillRect(rand() * w, rand() * h, s, s);
  }
  ctx.globalAlpha = 1;
}

// ---- individual texture painters ----
function texPaving() {
  const [c, x] = makeCanvas(512, 512), rand = rng(11);
  x.fillStyle = '#5d5148'; x.fillRect(0, 0, 512, 512);
  const n = 8, s = 512 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const off = (j % 2) * s * 0.5;
    const h = 24 + rand() * 14, l = 54 + rand() * 12, sat = 28 + rand() * 22;
    x.fillStyle = `hsl(${h},${sat}%,${l}%)`;
    x.fillRect(((i * s + off) % 512) + 2, j * s + 2, s - 4, s - 4);
    if (off > 0 && i === 0) x.fillRect(-2, j * s + 2, s - 2, s - 4);
    x.fillStyle = `hsla(${h},${sat}%,${l + 12}%,0.35)`;
    x.fillRect(((i * s + off) % 512) + 4, j * s + 4, s - 8, 6);
  }
  speckle(x, 512, 512, 2500, 2, ['#2b231d', '#fff3dd', '#8a6a50'], rand);
  return tex(c);
}
function texPlaza() {
  const [c, x] = makeCanvas(512, 512), rand = rng(23);
  x.fillStyle = '#7c766c'; x.fillRect(0, 0, 512, 512);
  const n = 4, s = 512 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = 68 + rand() * 10;
    x.fillStyle = `hsl(${34 + rand() * 8},${16 + rand() * 8}%,${l}%)`;
    x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
    x.fillStyle = 'rgba(255,255,255,0.18)';
    x.fillRect(i * s + 4, j * s + 4, s - 8, 5);
  }
  speckle(x, 512, 512, 1800, 2.5, ['#5a5349', '#ffffff', '#a08f78'], rand);
  for (let i = 0; i < 8; i++) { // soft stains
    const g = x.createRadialGradient(rand() * 512, rand() * 512, 4, rand() * 512, rand() * 512, 80);
    g.addColorStop(0, 'rgba(60,50,40,0.12)'); g.addColorStop(1, 'rgba(60,50,40,0)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  }
  return tex(c);
}
function texAsphalt() {
  const [c, x] = makeCanvas(256, 256), rand = rng(37);
  x.fillStyle = '#3e444d'; x.fillRect(0, 0, 256, 256);
  speckle(x, 256, 256, 5000, 2, ['#262a30', '#6b727c', '#565c66', '#8b9199'], rand);
  for (let i = 0; i < 3; i++) { // cracks
    x.strokeStyle = 'rgba(20,22,26,0.5)'; x.lineWidth = 1.2; x.beginPath();
    let px = rand() * 256, py = rand() * 256; x.moveTo(px, py);
    for (let k = 0; k < 8; k++) { px += (rand() - 0.5) * 50; py += (rand() - 0.5) * 50; x.lineTo(px, py); }
    x.stroke();
  }
  return tex(c);
}
function texPlanks() {
  const [c, x] = makeCanvas(512, 512), rand = rng(41);
  const n = 8, h = 512 / n;
  for (let j = 0; j < n; j++) {
    const l = 36 + rand() * 14;
    x.fillStyle = `hsl(${24 + rand() * 8},${38 + rand() * 12}%,${l}%)`;
    x.fillRect(0, j * h, 512, h);
    for (let k = 0; k < 22; k++) { // grain
      x.strokeStyle = `hsla(${22 + rand() * 10},40%,${l + (rand() - 0.5) * 18}%,0.55)`;
      x.lineWidth = 0.8 + rand();
      const y0 = j * h + 3 + rand() * (h - 6);
      x.beginPath(); x.moveTo(0, y0);
      x.bezierCurveTo(170, y0 + (rand() - 0.5) * 8, 340, y0 + (rand() - 0.5) * 8, 512, y0 + (rand() - 0.5) * 5);
      x.stroke();
    }
    x.fillStyle = 'rgba(15,10,6,0.85)'; x.fillRect(0, j * h, 512, 3);
    x.fillStyle = 'rgba(20,14,8,0.7)';
    for (let k = 0; k < 2; k++) { x.beginPath(); x.arc(40 + k * 256 + rand() * 20, j * h + h * 0.5, 3, 0, 7); x.fill(); }
  }
  return tex(c);
}
function texStucco() {
  const [c, x] = makeCanvas(256, 256), rand = rng(53);
  x.fillStyle = '#efefef'; x.fillRect(0, 0, 256, 256);
  speckle(x, 256, 256, 6000, 3, ['#ffffff', '#c9c9c9', '#dcdcdc', '#b5b5b5'], rand);
  for (let i = 0; i < 14; i++) {
    x.fillStyle = `rgba(${rand() > 0.5 ? 255 : 0},${rand() > 0.5 ? 255 : 0},${rand() > 0.5 ? 255 : 0},0.045)`;
    x.fillRect(rand() * 256, 0, 6 + rand() * 22, 256);
  }
  return tex(c);
}
function texMetal() {
  const [c, x] = makeCanvas(128, 128), rand = rng(61);
  x.fillStyle = '#ececec'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) {
    const g = 200 + (rand() * 55) | 0;
    x.fillStyle = `rgba(${g},${g},${g},0.35)`;
    x.fillRect(rand() * 128, rand() * 128, 10 + rand() * 60, 1);
  }
  for (let i = 0; i < 10; i++) { x.fillStyle = 'rgba(90,70,50,0.10)'; x.fillRect(rand() * 128, rand() * 128, 20 + rand() * 30, 3); }
  return tex(c);
}
function texRoofTile() {
  const [c, x] = makeCanvas(256, 256), rand = rng(67);
  x.fillStyle = '#d0d0d0'; x.fillRect(0, 0, 256, 256);
  const rows = 6, cols = 10, rh = 256 / rows, cw = 256 / cols;
  for (let j = 0; j < rows; j++) {
    for (let i = -1; i < cols; i++) {
      const px = i * cw + (j % 2) * cw * 0.5, py = j * rh;
      const g = 205 + (rand() * 45) | 0;
      x.fillStyle = `rgb(${g},${g},${g})`;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + cw, py); x.lineTo(px + cw, py + rh * 0.72);
      x.quadraticCurveTo(px + cw * 0.5, py + rh * 1.05, px, py + rh * 0.72); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(40,40,40,0.55)'; x.lineWidth = 2; x.stroke();
      x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(px + 2, py + 2, cw * 0.35, 3);
    }
  }
  speckle(x, 256, 256, 900, 3, ['#5a5a5a', '#ffffff', '#8a8a8a'], rand);
  return tex(c);
}
function texFabric(c1, c2) {
  const [c, x] = makeCanvas(256, 256), rand = rng(71);
  const n = 8, w = 256 / n;
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? c2 : c1; x.fillRect(i * w, 0, w, 256); }
  for (let y = 0; y < 256; y += 4) { x.fillStyle = `rgba(0,0,0,${0.04 + rand() * 0.05})`; x.fillRect(0, y, 256, 1.5); }
  for (let i = 0; i <= n; i++) { x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(i * w - 1.5, 0, 3, 256); }
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.14)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return tex(c);
}
function texGrass() {
  const [c, x] = makeCanvas(256, 256), rand = rng(79);
  x.fillStyle = '#6f9648'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const h = 78 + rand() * 34, s = 34 + rand() * 22, l = 30 + rand() * 22;
    x.fillStyle = `hsla(${h},${s}%,${l}%,0.55)`;
    x.fillRect(rand() * 256, rand() * 256, 2 + rand() * 5, 2 + rand() * 5);
  }
  for (let i = 0; i < 26; i++) {
    const g = x.createRadialGradient(rand() * 256, rand() * 256, 2, rand() * 256, rand() * 256, 26 + rand() * 34);
    g.addColorStop(0, `rgba(${rand() > 0.5 ? '150,160,70' : '50,80,35'},0.25)`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  }
  return tex(c);
}
function texSand() {
  const [c, x] = makeCanvas(256, 256), rand = rng(83);
  x.fillStyle = '#e9d4a4'; x.fillRect(0, 0, 256, 256);
  speckle(x, 256, 256, 4500, 2.2, ['#c9b183', '#fff4d8', '#b59d72', '#f7e7c4'], rand);
  for (let j = 0; j < 18; j++) {
    x.strokeStyle = `rgba(160,130,85,${0.10 + rand() * 0.12})`; x.lineWidth = 1.5 + rand() * 2;
    x.beginPath();
    const y0 = rand() * 256;
    x.moveTo(0, y0); x.bezierCurveTo(80, y0 + (rand() - 0.5) * 14, 170, y0 + (rand() - 0.5) * 14, 256, y0 + (rand() - 0.5) * 8);
    x.stroke();
  }
  return tex(c);
}
function texLeaf() {
  const [c, x] = makeCanvas(128, 128), rand = rng(89);
  x.fillStyle = '#4d7a34'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const h = 82 + rand() * 40, l = 22 + rand() * 30;
    x.fillStyle = `hsla(${h},${40 + rand() * 20}%,${l}%,0.7)`;
    x.beginPath(); x.arc(rand() * 128, rand() * 128, 2 + rand() * 4, 0, 7); x.fill();
  }
  return tex(c);
}
// Decorative facade with window grid: returns { map, emissive } textures.
function texFacade(wall, cols, rows, seed) {
  const [c, x] = makeCanvas(256, 256), [ce, xe] = makeCanvas(256, 256), rand = rng(seed || 97);
  x.fillStyle = wall; x.fillRect(0, 0, 256, 256);
  speckle(x, 256, 256, 1500, 3, ['#ffffff', '#000000', '#000000'], rand);
  xe.fillStyle = '#000000'; xe.fillRect(0, 0, 256, 256);
  const mx = 256 / cols, my = 256 / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const wx = i * mx + mx * 0.2, wy = j * my + my * 0.18, ww = mx * 0.6, wh = my * 0.6;
    x.fillStyle = '#f7f3ea'; x.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
    const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
    g.addColorStop(0, '#7fa9c9'); g.addColorStop(0.5, '#2f4f6e'); g.addColorStop(1, '#1d3148');
    x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
    x.fillStyle = '#f7f3ea'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh * 0.45, ww, 3);
    x.fillStyle = 'rgba(20,30,45,0.35)'; x.fillRect(wx - 6, wy + wh + 6, ww + 12, 4);
    const lit = rand() < 0.55;
    xe.fillStyle = lit ? `hsl(${32 + rand() * 14},95%,${56 + rand() * 16}%)` : '#000';
    xe.fillRect(wx, wy, ww, wh);
  }
  return { map: tex(c), emissive: tex(ce) };
}

// ---- shared canvas sign-text layout: auto-fit + safe margins + bilingual lines ----
// All canvas signage (the SignAtlas signs, the park map board, …) goes through drawSignText():
//   * every line is measured with measureText() and auto-shrunk until it fits the safe content box
//     (no more hard-coded font sizes that clip CJK glyphs at the left/right edge);
//   * glyphs are placed with textBaseline='middle' using actualBoundingBox metrics and stacked
//     inside SIGN_SAFE, so nothing sits under the decorative border or under the stall roof trim
//     (which covers the bottom ~17% of a shop fascia — that used to cut the English subtitle in half);
//   * each draw is recorded in signTextAudit (text, sub, canvas size, box, per-line glyph bounds)
//     so tests can assert safe margins and "every sign with Chinese text also has an English line".
export const signTextAudit = [];
const MAIN_FAMILY = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
const MAIN_WEIGHT = 900;
const SUB_FAMILY = '"Trebuchet MS","Microsoft YaHei",Arial,sans-serif';
const SUB_WEIGHT = 700;
// logical sign space is 512×128. Border strokes: outer 10 (5..123), inner 4 (18..110).
// Keep text inside x 44..468, y 24..100: clears the borders, corner dots and the bottom trim band.
export const SIGN_SAFE = Object.freeze({ x0: 44, y0: 24, x1: 468, y1: 100 });
const glyphAsc = (m, size) => (Number.isFinite(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : size * 0.78);
const glyphDesc = (m, size) => (Number.isFinite(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : size * 0.18);
const glyphH = (m, size) => glyphAsc(m, size) + glyphDesc(m, size);

function fitLine(ctx, text, weight, family, size, maxW, maxH) {
  const apply = (s) => { ctx.font = `${weight} ${s.toFixed(2)}px ${family}`; };
  let s = size;
  apply(s);
  let m = ctx.measureText(text);
  const w0 = m.width || 1, h0 = glyphH(m, s) || 1;
  // metrics scale ~linearly with font size → compute one combined scale instead of separate width/height passes
  if (w0 > maxW || h0 > maxH) {
    s *= Math.min(maxW / w0, maxH / h0);
    apply(s);
    m = ctx.measureText(text);
    const w1 = m.width || 1, h1 = glyphH(m, s) || 1;
    if (w1 > maxW || h1 > maxH) {
      s *= Math.min(maxW / w1, maxH / h1);
      apply(s);
      m = ctx.measureText(text);
    }
  }
  return { size: s, width: m.width, asc: glyphAsc(m, s), desc: glyphDesc(m, s), height: glyphH(m, s) };
}

export function drawSignText(ctx, opts = {}) {
  const {
    text = '', sub = '', fg = '#fff6e0', accent = '#f2b84b', shadow = true,
    box = SIGN_SAFE, mainBase = sub ? 72 : 86, subBase = 27, gap = 5,
    canvasW = 512, canvasH = 128, label = 'sign', meta = null,
  } = opts;
  const { x0, y0, x1, y1 } = box;
  const maxW = x1 - x0, maxH = y1 - y0;
  const cx = (x0 + x1) / 2;
  let mainSize = mainBase, subSize = subBase;
  let mm = fitLine(ctx, text, MAIN_WEIGHT, MAIN_FAMILY, mainSize, maxW, maxH);
  let ms = sub ? fitLine(ctx, sub, SUB_WEIGHT, SUB_FAMILY, subSize, maxW, maxH) : null;
  // vertical fit: shrink both lines together until glyph boxes + gap fit the safe height
  for (let k = 0; k < 3; k++) {
    const total = mm.height + (ms ? gap + ms.height : 0);
    if (total <= maxH + 0.05) break;
    const f = (maxH - 0.02) / total;   // aim just inside maxH so one pass usually converges
    mainSize = mm.size * f; subSize = ms ? ms.size * f : subSize;
    mm = fitLine(ctx, text, MAIN_WEIGHT, MAIN_FAMILY, mainSize, maxW, maxH);
    ms = sub ? fitLine(ctx, sub, SUB_WEIGHT, SUB_FAMILY, subSize, maxW, maxH) : null;
  }
  const total = mm.height + (ms ? gap + ms.height : 0);
  const top = y0 + (maxH - total) / 2;
  const mainY = top + mm.asc;
  const mainBottom = mainY + mm.desc;
  const subY = ms ? mainBottom + gap + ms.asc : 0;
  const subBottom = ms ? subY + ms.desc : mainBottom;
  const draw = (mainFill, subFill, dx, dy) => {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = mainFill;
    ctx.font = `${MAIN_WEIGHT} ${mm.size.toFixed(2)}px ${MAIN_FAMILY}`;
    ctx.fillText(text, cx + dx, mainY + dy);
    if (ms) {
      ctx.fillStyle = subFill;
      ctx.font = `${SUB_WEIGHT} ${ms.size.toFixed(2)}px ${SUB_FAMILY}`;
      ctx.fillText(sub, cx + dx, subY + dy);
    }
  };
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (shadow) draw('rgba(0,0,0,0.5)', 'rgba(0,0,0,0.5)', 5, 5);
  draw(fg, accent, 0, 0);
  ctx.restore();
  signTextAudit.push({
    label, meta,
    text, sub, hasSub: !!ms,
    canvasW, canvasH,
    box: [x0, y0, x1, y1],
    main: { size: +mm.size.toFixed(2), x0: cx - mm.width / 2, x1: cx + mm.width / 2, y0: mainY - mm.asc, y1: mainBottom, width: mm.width, height: mm.height },
    subLine: ms ? { size: +ms.size.toFixed(2), x0: cx - ms.width / 2, x1: cx + ms.width / 2, y0: subY - ms.asc, y1: subBottom, width: ms.width, height: ms.height } : null,
    totalHeight: total,
  });
  return { mainSize: mm.size, subSize: ms ? ms.size : 0, totalHeight: total };
}

// ---- sign atlas: draws Chinese signage into one canvas shared by a single material ----
export class SignAtlas {
  constructor() {
    // 5 × 24 cells of 384×96 px (drawn at 512×128 logical units, scaled by 0.75) => up to 120 signs in one texture
    this.cols = 5; this.rows = 24; this.cw = 384; this.ch = 96;
    [this.c, this.x] = makeCanvas(this.cols * this.cw, this.rows * this.ch);
    this.x.fillStyle = '#222'; this.x.fillRect(0, 0, this.c.width, this.c.height);
    this.next = 0;
    this.cache = new Map();   // 同文案 + 同配色只占一格：正/背面重复调用 B.sign 时不浪费 atlas 格子
    this.texture = tex(this.c, { repeat: false, aniso: 8 });
  }
  // opts: { bg, fg, sub, accent }
  add(text, opts = {}) {
    const key = [text, opts.bg || '', opts.fg || '', opts.accent || '', opts.sub || ''].join('|');
    const hit = this.cache.get(key);
    if (hit) { this.last = hit; return hit; }
    const idx = this.next++;
    if (idx >= this.cols * this.rows) throw new Error('sign atlas full');
    const col = idx % this.cols, row = (idx / this.cols) | 0;
    const ox = col * this.cw, oy = row * this.ch, w = this.cw, h = this.ch;
    const x = this.x, bg = opts.bg || '#1f3556', fg = opts.fg || '#fff6e0', accent = opts.accent || '#f2b84b';
    x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip();
    x.translate(ox, oy); x.scale(0.75, 0.75); // logical 512×128 space
    const LW = 512, LH = 128;
    x.fillStyle = bg; x.fillRect(0, 0, LW, LH);
    // wood / panel texture
    for (let i = 0; i < 80; i++) {
      x.fillStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},0.04)`;
      x.fillRect(Math.random() * LW, Math.random() * LH, 20 + Math.random() * 60, 2);
    }
    // border
    x.strokeStyle = accent; x.lineWidth = 10; x.strokeRect(10, 10, LW - 20, LH - 20);
    x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 4; x.strokeRect(20, 20, LW - 40, LH - 40);
    // corner dots
    x.fillStyle = accent;
    for (const [dx, dy] of [[34, 34], [LW - 34, 34], [34, LH - 34], [LW - 34, LH - 34]]) { x.beginPath(); x.arc(dx, dy, 7, 0, 7); x.fill(); }
    // bilingual main + sub text: auto-fit, safe margins, shared helper (never hard-coded width)
    drawSignText(x, {
      text, sub: opts.sub || '', fg, accent,
      box: SIGN_SAFE, canvasW: LW, canvasH: LH,
      label: 'atlas', meta: { cell: idx, col, row },
    });
    x.restore();
    this.texture.needsUpdate = true;
    // UV rect for PlaneGeometry (v=1 at top of cell)
    const u0 = ox / this.c.width, u1 = (ox + w) / this.c.width;
    const v1 = 1 - oy / this.c.height, v0 = 1 - (oy + h) / this.c.height;
    const rect = { u0, v0, u1, v1 };
    this.cache.set(key, rect);
    this.last = rect;
    return rect;
  }
}

// ---- Material library ----
export function buildMaterials() {
  const atlas = new SignAtlas();
  const T = {
    paving: texPaving(), plaza: texPlaza(), asphalt: texAsphalt(), planks: texPlanks(),
    stucco: texStucco(), metal: texMetal(), roof: texRoofTile(), grass: texGrass(), sand: texSand(), leaf: texLeaf(),
    stripeCoral: texFabric('#e2604c', '#fbf1df'), stripeTeal: texFabric('#1f8a86', '#fbf1df'),
    stripeYellow: texFabric('#f0b23a', '#fff6e0'), stripeNavy: texFabric('#22395f', '#fbf1df'),
  };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {};
  const def = (key, mat, uvScale = 4, cast = true) => { mat.userData = { uvScale, cast }; M[key] = mat; };
  // grounds
  def('sandBeach', std({ map: T.sand, color: 0xf0dcb0, roughness: 0.94 }), 5.0, false);   // offshore island sand dome
  def('islandGrass', std({ map: T.grass, color: 0x9fd07a, roughness: 0.95 }), 4.0, false); // offshore island grass cap
  def('paving', std({ map: T.paving, roughness: 0.92 }), 3.2, false);
  def('plaza', std({ map: T.plaza, roughness: 0.86 }), 5.0, false);
  def('asphalt', std({ map: T.asphalt, roughness: 0.95 }), 4.0, false);
  def('planks', std({ map: T.planks, roughness: 0.86 }), 2.6, true);
  def('concrete', std({ map: T.stucco, color: 0xb8b2a6, roughness: 0.92 }), 3, true);
  def('concreteDark', std({ map: T.stucco, color: 0x7d7a74, roughness: 0.95 }), 3, true);
  def('curb', std({ map: T.stucco, color: 0xd9d3c6, roughness: 0.85 }), 2, true);
  // walls
  def('stuccoCream', std({ map: T.stucco, color: 0xf4ead6, roughness: 0.9 }), 3, true);
  def('stuccoCoral', std({ map: T.stucco, color: 0xe2705b, roughness: 0.88 }), 3, true);
  def('stuccoTeal', std({ map: T.stucco, color: 0x2f8f8a, roughness: 0.88 }), 3, true);
  def('stuccoNavy', std({ map: T.stucco, color: 0x22395f, roughness: 0.88 }), 3, true);
  def('stuccoYellow', std({ map: T.stucco, color: 0xf0b84a, roughness: 0.88 }), 3, true);
  def('stuccoMint', std({ map: T.stucco, color: 0x9fd6c4, roughness: 0.88 }), 3, true);
  def('brick', std({ map: T.paving, color: 0xc98a6a, roughness: 0.95 }), 1.6, true);
  // roofs
  def('roofRed', std({ map: T.roof, color: 0xc8503c, roughness: 0.8 }), 2.4, true);
  def('roofTeal', std({ map: T.roof, color: 0x2c7f86, roughness: 0.8 }), 2.4, true);
  def('roofSlate', std({ map: T.roof, color: 0x55617a, roughness: 0.82 }), 2.4, true);
  def('roofCream', std({ map: T.roof, color: 0xf3ead4, roughness: 0.8 }), 2.4, true);
  // metals
  def('steelWhite', std({ map: T.metal, color: 0xf3f0e8, metalness: 0.35, roughness: 0.42 }), 3, true);
  def('steelRed', std({ map: T.metal, color: 0xd9483a, metalness: 0.3, roughness: 0.45 }), 3, true);
  def('steelTeal', std({ map: T.metal, color: 0x1f8a86, metalness: 0.3, roughness: 0.45 }), 3, true);
  def('steelYellow', std({ map: T.metal, color: 0xf0b23a, metalness: 0.3, roughness: 0.45 }), 3, true);
  def('steelNavy', std({ map: T.metal, color: 0x22395f, metalness: 0.35, roughness: 0.45 }), 3, true);
  def('steelCoral', std({ map: T.metal, color: 0xe2604c, metalness: 0.3, roughness: 0.45 }), 3, true);
  def('steelMint', std({ map: T.metal, color: 0x7fd0bd, metalness: 0.3, roughness: 0.45 }), 3, true);
  def('steelDark', std({ map: T.metal, color: 0x3b4048, metalness: 0.55, roughness: 0.5 }), 2, true);
  def('brass', std({ color: 0xc9a24a, metalness: 0.85, roughness: 0.3 }), 1, true);
  def('chrome', std({ color: 0xd6dbe0, metalness: 0.92, roughness: 0.16 }), 1, true);
  def('paintWhite', std({ color: 0xf5f2ea, roughness: 0.7 }), 1, false);
  def('paintYellow', std({ color: 0xf2c230, roughness: 0.7 }), 1, false);
  def('rubber', std({ color: 0x1c1e22, roughness: 0.95 }), 1, true);
  def('terracotta', std({ map: T.stucco, color: 0xb86a45, roughness: 0.9 }), 2, true);
  def('rock', std({ map: T.stucco, color: 0x8a8378, roughness: 1 }), 2.5, true);
  def('soil', std({ map: T.stucco, color: 0x5a4634, roughness: 1 }), 1.5, true);
  def('hedge', std({ map: T.leaf, color: 0x9fd07a, roughness: 0.95 }), 1.4, true);
  def('bark', std({ map: T.stucco, color: 0x6b4a32, roughness: 0.95 }), 1.2, true);
  def('pool', std({ color: 0x2fa9c4, roughness: 0.05, metalness: 0.55, envMapIntensity: 1.5 }), 1, false);
  def('glass', std({ color: 0x16324a, metalness: 0.88, roughness: 0.07, envMapIntensity: 1.5 }), 1, true);
  def('glassLamp', std({ color: 0xfff3d0, emissive: 0xffc36b, emissiveIntensity: 0.25, roughness: 0.3 }), 1, false);
  // ferris-wheel cabin window band: tinted see-through glazing so the riders inside (player + NPC companions) show
  def('glassCabin', std({ color: 0x2c5a70, metalness: 0.55, roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.5 }), 1, false);
  // vehicle headlight lens (moto + jet ski): its own material so headlights.js can keep it dull while the vehicle is
  // parked and light it up only while the player rides it (the shared glassLamp follows the street lamps all night)
  def('headlightLamp', std({ color: 0xf1ead6, emissive: 0xffd48c, emissiveIntensity: 0.12, roughness: 0.16, metalness: 0.15, envMapIntensity: 1.4 }), 1, false);
  // lighthouse lantern room glazing: clear glass so the lamp core / lens inside stays visible at night
  def('lanternGlass', std({ color: 0xe4f0ff, emissive: 0xffd9a0, emissiveIntensity: 0.04, metalness: 0.12, roughness: 0.05, transparent: true, opacity: 0.2, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide }), 1, false);
  def('screen', std({ color: 0x9fe6ff, metalness: 0.25, roughness: 0.06, transparent: true, opacity: 0.42, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }), 1, false); // jet ski curved windscreen sheet
  def('bulbWarm', std({ color: 0xfff1c9, emissive: 0xffb85c, emissiveIntensity: 0.9, roughness: 0.4 }), 1, false);
  def('neonPink', std({ color: 0xff8fb8, emissive: 0xff4f98, emissiveIntensity: 1.2, roughness: 0.4 }), 1, false);
  def('neonCyan', std({ color: 0x9ff0ff, emissive: 0x2fd8ff, emissiveIntensity: 1.2, roughness: 0.4 }), 1, false);
  def('flagCoral', std({ map: T.stripeCoral, roughness: 0.85 }), 0.8, false);
  def('flagTeal', std({ map: T.stripeTeal, roughness: 0.85 }), 0.8, false);
  // fabrics
  def('fabricCoral', std({ map: T.stripeCoral, roughness: 0.92, side: THREE.DoubleSide }), 1.2, true);
  def('fabricTeal', std({ map: T.stripeTeal, roughness: 0.92, side: THREE.DoubleSide }), 1.2, true);
  def('fabricYellow', std({ map: T.stripeYellow, roughness: 0.92, side: THREE.DoubleSide }), 1.2, true);
  def('fabricNavy', std({ map: T.stripeNavy, roughness: 0.92, side: THREE.DoubleSide }), 1.2, true);
  def('canvasCream', std({ map: T.stucco, color: 0xf6eedd, roughness: 0.9, side: THREE.DoubleSide }), 2, true);
  // facades (with lit-window emissive maps)
  const facades = [
    ['facadeCream', '#f1e4cc', 4, 4, 101], ['facadeCoral', '#d06a58', 4, 4, 103],
    ['facadeTeal', '#2e7f7c', 4, 4, 107], ['facadeNavy', '#2a3f66', 4, 4, 109], ['facadeMint', '#8fc9b8', 4, 4, 113],
  ];
  for (const [k, col, c, r, sd] of facades) {
    const f = texFacade(col, c, r, sd);
    const m = std({ map: f.map, emissiveMap: f.emissive, emissive: 0xffffff, emissiveIntensity: 0.0, roughness: 0.85 });
    def(k, m, 4.2, true);
  }
  // signs (atlas-backed)
  M._sign = std({ map: atlas.texture, emissive: 0xffffff, emissiveMap: atlas.texture, emissiveIntensity: 0.38, roughness: 0.6 });
  M._sign.userData = { uvScale: 0, cast: false };
  M._atlas = atlas;
  return { M, T };
}
