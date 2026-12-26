// World helpers: terrain height, geometry batcher (merge by material), 2D colliders.
import * as THREE from '../../vendor/three/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

// Playable bounds. North / south seas must extend far enough past the shoreline that the seabed reaches swimming
// depth (walkH < -0.95, i.e. > 11.2 m offshore at the 0.085 slope) everywhere along the coast — otherwise players
// hit an invisible wall in knee-deep water while looking at open sea ("看到海却走不过去"). The bounds also enclose
// all four offshore islands (Tide Song at z ≈ -164, Coral Cay at z ≈ +172).
export const WORLD = {
  // playable bounds: the park peninsula plus the four enlarged offshore islands (east to x≈207, north to z≈-179, south to z≈187)
  minX: -131, maxX: 232, minZ: -200, maxZ: 204,
  waterY: 0,
};

// Jet ski navigable sea (outer box + coast buffer): east + north + south seas around the peninsula (west is mainland),
// with a 16–20 m margin beyond the four islands. Any point closer than `shoreGap` metres to land is pushed back out
// to sea. Shared by jetski.js (clamping / warning) and sea.js (the buoy-and-rope boundary fence drawn just outside it).
export const ARENA = { minX: -150, maxX: 226, minZ: -200, maxZ: 204, shoreGap: 3.2 };

// Reachable offshore islands (L2 rework): elliptical sand domes sitting in the sea east of the beach.
// Height profile: islandH(x,z) = -0.5 + (h + 0.5) * sqrt(1 - d^2), d = normalized elliptical radius.
// The rim sits at -0.5 m (below the waterline) so the sand dome slopes into the sea instead of ending in a raised
// shelf; the walkable shoreline is where h crosses -0.35 m (d ≈ 0.999). The dome mesh in sea.js uses the exact
// same numbers (rx, rz, h) — keep them in sync with walkH().
// Enlarged islands (2026-12): roughly 2.4–2.8× the old footprint so each one fits a pavilion / deck, a path,
// seating and greenery. The dome mesh (islands.js) and the map ellipses both read these numbers.
export const ISLANDS = [
  { id: 'coconut', name: '椰风岛', en: 'Coconut Isle', x: 188, z: 84, rx: 19, rz: 15, h: 3.2 },        // east sea (south) — palm pavilion
  { id: 'gull', name: '海鸥岛', en: 'Gull Rock', x: 190, z: -82, rx: 15, rz: 13, h: 2.8 },             // east sea (north) — bird lookout deck
  { id: 'tide', name: '听潮岛', en: 'Tide Song Isle', x: -40, z: -164, rx: 20, rz: 15, h: 3.0 },       // north sea — tide pavilion / beacon
  { id: 'coral', name: '珊瑚岛', en: 'Coral Cay', x: -10, z: 172, rx: 19, rz: 15, h: 3.0 },            // south sea — flower arbour / loungers
];
export function islandNorm(x, z, isl) {
  const dx = (x - isl.x) / isl.rx, dz = (z - isl.z) / isl.rz;
  return Math.sqrt(dx * dx + dz * dz);
}
export function islandH(x, z) {
  let best = -Infinity;
  for (let i = 0; i < ISLANDS.length; i++) {
    const isl = ISLANDS[i];
    // cheap bounding reject
    if (Math.abs(x - isl.x) > isl.rx * 1.2 || Math.abs(z - isl.z) > isl.rz * 1.2) continue;
    const d = islandNorm(x, z, isl);
    if (d >= 1) continue;
    const hh = -0.5 + (isl.h + 0.5) * Math.sqrt(1 - d * d);
    if (hh > best) best = hh;
  }
  return best;
}

// ponytail: 有界记忆化（>4096 条清空）—— 地形网格/取高/碰撞热路径对同一批坐标重复调用三角函数；
// 超出容量时清空只是回到原计算成本，不会持续涨内存。
const memo1 = (fn, cap = 4096) => {
  const m = new Map();
  return (v) => { let r = m.get(v); if (r !== undefined) return r; if (m.size >= cap) m.clear(); r = fn(v); m.set(v, r); return r; };
};
// Shoreline x position as a function of z (smooth curve so the beach is not a straight line).
export const shoreX = memo1((z) => 104 + 3 * Math.sin(z * 0.06) + 1.5 * Math.sin(z * 0.17 + 0.8));
// Three-sided sea (east + north + south; the west stays mainland). Coast lines are functions like shoreX(z):
//   east coast: x = shoreX(z);  north coast: z = northShore(x);  south coast: z = southShore(x).
// West of COAST.xWest the north/south coasts bend away (westPush) so the sea wraps around the peninsula.
export const COAST = { xWest: -142 };
export const northShore = memo1((x) => -121 - 2.5 * Math.sin(x * 0.045) - 1.2 * Math.sin(x * 0.11 + 0.4));
export const southShore = memo1((x) => 138 + 2.5 * Math.sin(x * 0.04 + 1.3) + 1.2 * Math.sin(x * 0.1));
export function westPush(x) { return 6 * Math.max(0, COAST.xWest - x); }
// Signed inland distance (metres, + = inland, − = out at sea) from the nearest of the three coasts.
export function coastI(x, z) {
  const push = westPush(x);
  return Math.min(shoreX(z) - x, z - northShore(x) + push, southShore(x) - z + push);
}
const smooth01 = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function isOnPier(x, z) { return z >= 17 && z <= 23 && x >= 102 && x <= 160; }
export function isOnBoardwalk(x, z) { return z >= -111 && z <= 111 && x >= 44 && x <= 52; }
// Ferry dock at the pier's east end: the gangway down from the pier deck edge onto the floating pontoon + the pontoon
// deck itself. Geometry (rides.js, ferry berth) and walkable height (walkH below) both read these numbers — keep them
// in sync or the player floats / sinks / drops into the sea when stepping off the gangway.
//   gangway top face: (z gz0, y gy0) = pier deck edge → (z gz1, y gy1) = pontoon deck, width 1.6 (x 143.2..144.8)
//   pontoon deck: x px0..px1, z pz0..pz1, top y = py
export const FERRY_DOCK = {
  x: 144, halfW: 0.8, gz0: 23.2, gy0: 1.33, gz1: 24.95, gy1: 0.64,
  px0: 139.5, px1: 148.5, pz0: 24.6, pz1: 26.6, py: 0.64,
};
// Walkable range of the ferry dock (gangway from z 23 — where the pier's walkH ends — down onto the pontoon).
export function isOnFerryDock(x, z) {
  if (Math.abs(x - FERRY_DOCK.x) <= FERRY_DOCK.halfW && z > 23 && z <= FERRY_DOCK.gz1) return true;
  return x >= FERRY_DOCK.px0 && x <= FERRY_DOCK.px1 && z >= FERRY_DOCK.pz0 && z <= FERRY_DOCK.pz1;
}

// Natural terrain (ground mesh + beach + sea floor).
// Base = the original east-only profile (0 on the park plateau, east beach slope 52→shoreX, sea floor east of shoreX).
// North / south coasts then carve a 4 m sand berm (0 at the waterline → 0.3 m) that eases back into the base profile over 3 m;
// out at sea the north / south depth takes over (same 0.085 slope). The park interior (> 7 m from the north/south coasts) is unchanged.
function natEast(x, z, sx = shoreX(z)) {
  if (x <= 52) return 0;
  if (x <= sx) return 0.3 * (1 - (x - 52) / (sx - 52));
  return -(x - sx) * 0.085;
}
export function natH(x, z) {
  const sx = shoreX(z);                  // 每点只算一次（原来 natEast + dLand 各算一次）
  const h0 = natEast(x, z, sx);
  const push = westPush(x);
  const iNS = Math.min(z - northShore(x) + push, southShore(x) - z + push);
  if (iNS <= 0) return Math.min(h0, iNS * 0.085);
  // East of the east shoreline it is open sea whatever the north / south coast lines (which are defined for all x) say.
  // The north / south berm used to spill past shoreX(z): at the NE / SE coast corners (east beach × north/south shore)
  // the +0.3 m berm raised the seabed above the water as a long sand ridge visible on the sea surface at wave troughs.
  const dLand = sx - x;                  // + west of the east waterline (land), − east of it (east sea)
  if (dLand <= 0) return h0;            // pure east sea floor: -(x - shoreX) * 0.085, never lifted
  const Wn = 4, ramp = 3;
  const hNS = 0.3 * (iNS < Wn ? iNS / Wn : Math.max(0, 1 - (iNS - Wn) / ramp));
  const b = 1 - smooth01(0, Wn + ramp, iNS);
  // taper the berm to 0 in the last Wn metres before the east waterline → continuous with the sea floor (h0 = 0 at shoreX)
  const corner = smooth01(0, Wn, dLand);
  return h0 * (1 - b) + hNS * b * corner;
}
// Height the character walks on (includes raised plaza, exact stair steps matching the visible geometry, boardwalk and pier)
export const STAIR = { nDepth: 0.33333, sDepth: 0.41667 };
export function walkH(x, z) {
  if (x >= -28 && x <= 28 && z >= 96 && z <= 112) return 0.6;
  // north steps: 6 steps, 0.3333m deep, 0.1m rise each (z 94 -> 96)
  if (x >= -12 && x <= 12 && z >= 94 && z < 96) return 0.1 * (Math.min(5, Math.floor((z - 94) / STAIR.nDepth)) + 1);
  // south steps: 6 steps, 0.4167m deep, 0.6 -> 0.1m going south (z 112 -> 114.5)
  if (x >= -14 && x <= 14 && z > 112 && z <= 114.5) return 0.6 - 0.1 * Math.min(5, Math.floor((z - 112) / STAIR.sDepth));
  if (z >= -111 && z <= 111) {
    if (x >= 44 && x <= 52) return 0.38;
    if (x >= 42.5 && x < 44) return 0.38 * (x - 42.5) / 1.5;
  }
  // pier (mirrors park.js: ramp top face x 102→107 rises 0.02→1.33, deck top surface y=1.33)
  if (z >= 17 && z <= 23 && x >= 102) {
    if (x >= 107 && x <= 160) return 1.33;
    if (x >= 102 && x < 107) return 0.02 + (1.33 - 0.02) * (x - 102) / 5;
  }
  // ferry dock (mirrors rides.js ferry berth): gangway from the pier edge (z 23 → 24.95, 1.33 → 0.64) + pontoon deck
  // (y 0.64). The gangway is checked first so its last 35 cm — which lies above the pontoon deck — keeps the ramp height.
  if (Math.abs(x - FERRY_DOCK.x) <= FERRY_DOCK.halfW && z > 23 && z <= FERRY_DOCK.gz1) {
    const t = Math.min(1, Math.max(0, (z - FERRY_DOCK.gz0) / (FERRY_DOCK.gz1 - FERRY_DOCK.gz0)));
    return FERRY_DOCK.gy0 + (FERRY_DOCK.gy1 - FERRY_DOCK.gy0) * t;
  }
  if (x >= FERRY_DOCK.px0 && x <= FERRY_DOCK.px1 && z >= FERRY_DOCK.pz0 && z <= FERRY_DOCK.pz1) return FERRY_DOCK.py;
  // offshore islands: walkable sand dome (rim dips to -0.5 m below the waterline)
  const ih = islandH(x, z);
  if (ih > -0.35) return ih;
  return natH(x, z);
}
export function isDeepWater(x, z) { return !isOnPier(x, z) && walkH(x, z) < -0.35; }
// Water depth at (x,z) in metres: 0 on dry land / shallow rim, positive where the seabed (walkH) is below the
// waterline (waterY = 0). Used by the player's swimming state (character.js) and the shore-climb helper (main.js);
// the seabed slopes at 0.085 m per metre offshore, so swimming starts ~11 m out from the beach.
export function waterDepth(x, z) { return Math.max(0, -walkH(x, z)); }

// ---------------------------------------------------------------------------
// GeoBuilder: collects transformed geometries per material key, merges at the end
// so that hundreds of parts collapse into one draw call per material.
// ---------------------------------------------------------------------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

export class GeoBuilder {
  constructor(M, atlas) {
    this.M = M; this.atlas = atlas; this.buckets = new Map(); this.tris = 0;
    this.useFrame = false; this.fm = new THREE.Matrix4();
  }
  // Local frame: all following helpers take coordinates in this frame (x,z = origin, ry about Y).
  pushFrame(x, y, z, ry = 0) {
    _e.set(0, ry, 0, 'YXZ'); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(1, 1, 1);
    this.fm.compose(_v, _q, _s); this.useFrame = true;
  }
  popFrame() { this.useFrame = false; }
  // Transform a local point by the current frame.
  pt(x, y, z) {
    _v.set(x, y, z);
    if (this.useFrame) _v.applyMatrix4(this.fm);
    return [_v.x, _v.y, _v.z];
  }

  _push(key, geo) {
    let b = this.buckets.get(key);
    if (!b) { b = []; this.buckets.set(key, b); }
    b.push(geo);
  }
  _uvScale(key) { const m = this.M[key]; return m && m.userData ? m.userData.uvScale : 0; }

  // Box with world-scaled UVs. (x,y,z) = centre.
  box(key, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    const s = this._uvScale(key);
    if (s) {
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
        let u, v;
        if (nx > 0.5) { u = p.getZ(i); v = p.getY(i); }
        else if (ny > 0.5) { u = p.getX(i); v = p.getZ(i); }
        else { u = p.getX(i); v = p.getY(i); }
        uv.setXY(i, u / s, v / s);
      }
    }
    this.geo(key, g, x, y, z, rx, ry, rz);
  }
  // Box resting on yBase, rotated about Y only.
  boxB(key, w, h, d, x, yBase, z, ry = 0) { this.box(key, w, h, d, x, yBase + h / 2, z, ry); }

  // Horizontal rod from (x,y,z) to o.to=[x2,y2,z2] (thin cylinder as a 2-point tube).
  rod(key, x, y, z, x2, y2, z2, r, seg = 5) { this.tube(key, [[x, y, z], [x2, y2, z2]], r, { radial: seg }); }

  // Cylinder / cone / frustum, centre at (x,y,z).
  cyl(key, rt, rb, h, x, y, z, o = {}) {
    const seg = o.seg || 12;
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!o.open, o.t0 || 0, o.tl || Math.PI * 2);
    const s = this._uvScale(key);
    if (s) {
      const uv = g.attributes.uv, r = Math.max(rt, rb), mu = Math.max(1, Math.round((2 * Math.PI * r) / s)), mv = Math.max(1, h / s);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * mu, uv.getY(i) * mv);
    }
    this.geo(key, g, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0);
  }
  // Cylinder with base at yBase.
  cylB(key, rt, rb, h, x, yBase, z, o = {}) { this.cyl(key, rt, rb, h, x, yBase + h / 2, z, o); }

  sphere(key, r, x, y, z, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 10, o.seg ? Math.max(6, o.seg * 0.66 | 0) : 8);
    const s = this._uvScale(key);
    if (s) { const uv = g.attributes.uv, mu = Math.max(1, Math.round(2 * Math.PI * r / s)); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * mu, uv.getY(i) * (r * 2 / s)); }
    this.geo(key, g, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, o.sx || 1, o.sy || 1, o.sz || 1);
  }
  torus(key, R, r, x, y, z, o = {}) {
    const g = new THREE.TorusGeometry(R, r, o.rs || 6, o.ts || 24, o.arc || Math.PI * 2);
    const s = this._uvScale(key);
    if (s) { const uv = g.attributes.uv, mu = Math.max(1, Math.round(2 * Math.PI * R / s)); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * mu, uv.getY(i) * (2 * Math.PI * r / s)); }
    this.geo(key, g, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0);
  }
  // Tube through points [[x,y,z],...] (Catmull-Rom, or straight for 2 points).
  tube(key, pts, r, o = {}) {
    const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = v.length === 2 ? new THREE.LineCurve3(v[0], v[1]) : new THREE.CatmullRomCurve3(v, !!o.closed, 'centripetal', 0.5);
    const segs = o.segs || Math.max(4, Math.round(curve.getLength() / (o.step || 1.5)));
    const g = new THREE.TubeGeometry(curve, Math.min(segs, 400), r, o.radial || 6, !!o.closed);
    const s = this._uvScale(key);
    if (s) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(curve.getLength() / s)), uv.getY(i) * Math.max(1, Math.round(2 * Math.PI * r / s))); }
    this.geo(key, g, 0, 0, 0, 0, 0, 0);
  }
  // Stretched box between two points (truss members, legs, braces).
  beam(key, a, b, w, h = w) {
    _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]);
    const len = _a.distanceTo(_b);
    if (len < 1e-4) return;
    const g = new THREE.BoxGeometry(w, len, h);
    const s = this._uvScale(key);
    if (s) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, (nx > 0.5 ? p.getZ(i) : p.getX(i)) / s, ny > 0.5 ? p.getX(i) / s : p.getY(i) / s); } }
    g.translate(0, len / 2, 0);
    _c.subVectors(_b, _a).normalize();
    _q.setFromUnitVectors(_up, _c);
    _m.compose(_a, _q, _s);
    if (this.useFrame) _m.premultiply(this.fm);
    g.applyMatrix4(_m);
    this._push(key, g.toNonIndexed());
    this.tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
  }
  // Plane (double-sided optional, facing +z before rotation). Useful for signs, awnings, road paint.
  plane(key, w, h, x, y, z, rx = 0, ry = 0, rz = 0, uvRect = null) {
    const g = new THREE.PlaneGeometry(w, h);
    if (uvRect) {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uvRect.u0 + uv.getX(i) * (uvRect.u1 - uvRect.u0), uvRect.v0 + uv.getY(i) * (uvRect.v1 - uvRect.v0));
      }
    } else {
      const s = this._uvScale(key);
      if (s) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / s, uv.getY(i) * h / s); }
    }
    this.geo(key, g, x, y, z, rx, ry, rz);
  }
  // Signboard text from the shared atlas.
  sign(text, opts, w, h, x, y, z, ry = 0, rx = 0) {
    const rect = typeof opts === 'string' || opts == null ? this.atlas.add(text, {}) : this.atlas.add(text, opts);
    // material _sign has uvScale 0 so plane() leaves atlas UVs intact
    for (const flip of [0, Math.PI]) {
      const g = new THREE.PlaneGeometry(w, h);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, rect.u0 + uv.getX(i) * (rect.u1 - rect.u0), rect.v0 + uv.getY(i) * (rect.v1 - rect.v0));
      this.geo('_sign', g, x, y, z, rx, ry + flip, 0);
    }
  }
  // Raw geometry with TRS.
  geo(key, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sx, sy, sz);
    _m.compose(_v, _q, _s);
    if (this.useFrame) _m.premultiply(this.fm);
    const ng = g.index ? g.toNonIndexed() : g;
    ng.applyMatrix4(_m);
    this._push(key, ng);
    this.tris += ng.attributes.position.count / 3;
    _s.set(1, 1, 1);
  }
  // Merge everything and add to the scene. Returns list of meshes.
  finalize(scene) {
    const meshes = [];
    for (const [key, list] of this.buckets) {
      const mat = this.M[key];
      if (!mat) { console.warn('GeoBuilder: unknown material', key); continue; }
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!merged) { console.warn('GeoBuilder: merge failed for', key); continue; }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = 'static:' + key;
      mesh.castShadow = mat.userData.cast !== false && !/fabric|bulb|neon|glassLamp|flag|paint/.test(key);
      mesh.receiveShadow = !/bulb|neon|flag|lanternGlass/.test(key);
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      meshes.push(mesh);
    }
    this.buckets.clear();
    return meshes;
  }
}

// ---------------------------------------------------------------------------
// 2D colliders (circle vs OBB / circle) with a uniform-grid broad phase.
// ---------------------------------------------------------------------------
export class Colliders {
  constructor(cell = 8) { this.items = []; this.cell = cell; this.grid = new Map(); this.maxR = 1; }
  _key(cx, cz) { return cx * 10007 + cz; }
  _insert(item, x0, x1, z0, z1) {
    const c = this.cell;
    for (let cx = Math.floor(x0 / c); cx <= Math.floor(x1 / c); cx++)
      for (let cz = Math.floor(z0 / c); cz <= Math.floor(z1 / c); cz++) {
        const k = this._key(cx, cz); let a = this.grid.get(k);
        if (!a) { a = []; this.grid.set(k, a); }
        a.push(item);
      }
  }
  // Rotated box: ry same convention as Object3D.rotation.y, (x,z) centre.
  // `top` (optional): world-Y of the obstacle's top surface. Colliders with a finite `top` can be stepped onto
  // when `top <= feetY + step`, and then act as walkable ground (see groundAt).
  addBox(x, z, hx, hz, ry = 0, tag = '', top = undefined) {
    const it = { t: 0, x, z, hx, hz, c: Math.cos(ry), s: Math.sin(ry), tag, top };
    this.items.push(it);
    const r = Math.hypot(hx, hz);
    this.maxR = Math.max(this.maxR, r);
    this._insert(it, x - r, x + r, z - r, z + r);
    return it;
  }
  addCircle(x, z, r, tag = '', top = undefined) {
    const it = { t: 1, x, z, r, tag, top };
    this.items.push(it);
    this.maxR = Math.max(this.maxR, r);
    this._insert(it, x - r, x + r, z - r, z + r);
    return it;
  }
  // Move an existing collider (e.g. a parked bike that was ridden away and parked somewhere else):
  // the item keeps its identity (tag / radius) and is re-inserted into the broad-phase grid at the new cells.
  // Old grid cells still reference the same object, which is harmless (resolve always reads it.x / it.z).
  setItemPos(it, x, z) {
    it.x = x; it.z = z;
    const r = it.t === 1 ? it.r : Math.hypot(it.hx, it.hz);
    this._insert(it, x - r, x + r, z - r, z + r);
    return it;
  }
  // Wall / fence segment from (x1,z1) to (x2,z2), `thick` = half thickness.
  addSeg(x1, z1, x2, z2, thick = 0.15, tag = '') {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    if (len < 1e-4) return null;
    return this.addBox((x1 + x2) / 2, (z1 + z2) / 2, thick, len / 2, Math.atan2(dx, dz), tag);
  }
  // Highest walkable collider top under (x,z) that is reachable from feetY (step up), or -Infinity.
  groundAt(x, z, feetY, step = 0.62) {
    const c = this.cell, cx = Math.floor(x / c), cz = Math.floor(z / c);
    const stamp = ++Colliders._stamp2; let best = -Infinity;
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const a = this.grid.get(this._key(i, j)); if (!a) continue;
      for (const it of a) {
        if (it.disabled || it.top === undefined || it._st2 === stamp) continue; it._st2 = stamp;
        if (it.top > feetY + step || it.top <= best) continue;
        if (it.t === 1) { if (Math.hypot(x - it.x, z - it.z) < it.r + 0.18) best = it.top; }
        else {
          const dx = x - it.x, dz = z - it.z, lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c;
          const ex = Math.max(0, Math.abs(lx) - it.hx), ez = Math.max(0, Math.abs(lz) - it.hz);
          if (Math.hypot(ex, ez) < 0.2) best = it.top;
        }
      }
    }
    return best;
  }
  // Resolve a circle at (px,pz) radius r against all nearby colliders. Mutates and returns pos.
  // feetY + step: colliders whose finite `top` is not higher than feetY + step are ignored (walk onto them).
  // camY (optional): camera-collision mode — a collider whose top is below the camera probe height does not block
  // the camera (so low planters / benches / fences / hedges never pull the third-person camera in); tall walls,
  // pillars, poles, trees and the sign boards (no top / camTop) still block. `top` = walkable furniture surface,
  // `camTop` = explicit camera-blocking height for non-walkable low props (fences, hedges, bins).
  // hitOut (optional): Array — receives the tag of the first collider touched (vehicles use it for bump effects).
  resolve(pos, r, feetY = -Infinity, step = 0.62, camY = null, hitOut = null) {
    const c = this.cell;
    let x = pos.x, z = pos.z;
    const cx = Math.floor(x / c), cz = Math.floor(z / c);
    const reach = Math.ceil((r + this.maxR) / c);
    // gather candidate set (dedupe with a stamp)
    const stamp = ++Colliders._stamp;
    const cand = Colliders._cand; cand.length = 0;
    for (let i = cx - reach; i <= cx + reach; i++) for (let j = cz - reach; j <= cz + reach; j++) {
      const a = this.grid.get(this._key(i, j)); if (!a) continue;
      for (const it of a) { if (it._st !== stamp) { it._st = stamp; cand.push(it); } }
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const it of cand) {
        if (it.disabled) continue;   // parked vehicles are disabled while being ridden (their own physics drives them)
        if (camY !== null) {
          const ct = it.camTop !== undefined ? it.camTop : it.top;
          if (ct !== undefined && camY > ct + 0.2) continue;   // camera flies above this low prop
        } else if (it.top !== undefined && it.top <= feetY + step) continue; // low enough to step onto
        if (it.t === 1) {
          let dx = x - it.x, dz = z - it.z, d2 = dx * dx + dz * dz; const rr = r + it.r;
          if (d2 < rr * rr) {
            let d = Math.sqrt(d2);
            if (d < 1e-5) { dx = 1; dz = 0; d = 1; }
            x = it.x + dx / d * rr; z = it.z + dz / d * rr;
            if (hitOut && it.tag) hitOut.tag = it.tag;
          }
        } else {
          // world -> box local
          const dx = x - it.x, dz = z - it.z;
          const lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c;
          const qx = Math.max(-it.hx, Math.min(it.hx, lx)), qz = Math.max(-it.hz, Math.min(it.hz, lz));
          let ex = lx - qx, ez = lz - qz, d2 = ex * ex + ez * ez;
          if (d2 >= r * r) continue;
          if (hitOut && it.tag) hitOut.tag = it.tag;
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2), k = (r - d) / d;
            ex *= k; ez *= k;
          } else {
            // centre inside the box: push out along the axis of least penetration
            const px = it.hx - Math.abs(lx), pz = it.hz - Math.abs(lz);
            if (px < pz) { ex = (lx >= 0 ? 1 : -1) * (px + r); ez = 0; }
            else { ex = 0; ez = (lz >= 0 ? 1 : -1) * (pz + r); }
          }
          // local -> world
          x += ex * it.c + ez * it.s;
          z += -ex * it.s + ez * it.c;
        }
      }
    }
    pos.x = x; pos.z = z;
    return pos;
  }
}
Colliders._stamp = 0; Colliders._stamp2 = 0; Colliders._cand = [];
