// Instanced visitor crowd (152 NPCs): walking loops, ping-pong lanes and queue standers.
// Every route is re-routed at load time around the static colliders (`col`) and off the water (see the routing block below).
// Six InstancedMeshes (legs, arms, torso, head, cap) -> 6 draw calls for the whole crowd.
import * as THREE from './vendor/three.module.js';
import { walkH, WORLD } from './world.js';
import { rng } from './textures.js';

export function createCrowd(scene, col = null) {
  const rand = rng(4242);
  const SHIRTS = [0xe2604c, 0x2f8f8a, 0xf2b84b, 0x22395f, 0xf4ead6, 0xd98fb0, 0x7fb069, 0x8e6cc9, 0xff8c42, 0x4aa3df, 0xf6e3c5, 0xc0392b];
  const PANTS = [0x2b3350, 0x4a4f5a, 0x8a7a62, 0x1f3556, 0xd9d2c2, 0x3d5a80];
  const SKINS = [0xf2c9a0, 0xe0a878, 0xc68863, 0xf7d7b5, 0x9c6b4a];
  const CAPS = [0xf2b84b, 0xe2604c, 0xf4ead6, 0x2f8f8a, 0x22395f, 0xffffff];

  const std = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 });
  const matTorso = std(0xffffff), matArm = std(0xffffff), matLeg = std(0xffffff), matHead = std(0xffffff), matCap = std(0xffffff);

  // build NPC definitions
  const npcs = [];
  const push = (o) => { o.dwell = o.dwell ?? 0; o.sincePause = 0; o.pauseLeft = 0; o.phase = rand() * 6.28; o.speed = o.speed ?? (1.05 + rand() * 0.5); o.scale = o.scale ?? (0.9 + rand() * 0.17); o.shirt = SHIRTS[(rand() * SHIRTS.length) | 0]; o.pants = PANTS[(rand() * PANTS.length) | 0]; o.skin = SKINS[(rand() * SKINS.length) | 0]; o.cap = rand() < 0.72 ? CAPS[(rand() * CAPS.length) | 0] : null; o.s = o.s0 ?? rand() * 100; o.dir = rand() < 0.5 ? 1 : -1; o.moving = o.kind !== 'stand'; o.heading = o.heading ?? 0; npcs.push(o); };
  const loop = (pts, n, speed) => { for (let i = 0; i < n; i++) push({ kind: 'loop', pts, speed: (speed || 1.2) + rand() * 0.35, s0: rand() * 400 }); };
  const lane = (a, b, n, speed) => { for (let i = 0; i < n; i++) { const off = (rand() - 0.5) * 3.0; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; push({ kind: 'lane', a: [a[0] - dz / l * off * 0.5, a[1] + dx / l * off * 0.5], b: [b[0] - dz / l * off * 0.5, b[1] + dx / l * off * 0.5], speed: (speed || 1.25) + rand() * 0.4, s0: rand() * 200 }); } };
  const stand = (x, z, heading) => push({ kind: 'stand', x, z, heading: heading + (rand() - 0.5) * 0.5, scale: 0.9 + rand() * 0.16, speed: 0 });

  // main street: two long window-shopping lanes + a weaving loop
  loop([[-3.4, 88], [3.4, 88], [3.4, -8], [-3.4, -8]], 10, 1.15);
  loop([[-1.2, -6], [1.4, 86]], 5, 1.0); lane([2.2, 90], [2.2, 0], 4, 1.2); lane([-4.6, 4], [-4.6, 90], 4, 1.15);
  // plaza & forecourt
  loop([[-20, 99], [20, 99], [20, 108], [-20, 108]], 5, 1.0);
  lane([-36, 120], [36, 120], 4, 1.15); lane([-10, 116], [-10, 100], 2, 1.0); lane([12, 100], [12, 116], 2, 1.0);
  // garden: circles around the fountain + north path + east-west path
  for (let k = 0; k < 8; k++) { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + k * 0.37; const r = 15.9 + (k % 3) * 0.7; pts.push([2 + Math.cos(a) * r, -45 + Math.sin(a) * r]); } push({ kind: 'loop', pts, speed: 1.2 + rand() * 0.3, s0: rand() * 120 }); }
  lane([1.0, -17], [1.0, -98], 4, 1.2); lane([3.4, -98], [3.4, -17], 3, 1.15);
  lane([-24, -17.4], [29, -17.4], 4, 1.25); lane([-22, -19.2], [-22, -47], 2, 1.1);
  // promenade & boardwalk & beach
  lane([33.0, -100], [33.0, 100], 5, 1.3); lane([38.6, 100], [38.6, -100], 5, 1.3);
  lane([47.8, -92], [47.8, 92], 4, 1.15); lane([50.0, 90], [50.0, -90], 3, 1.05);
  lane([60, -70], [74, -52], 2, 0.95); lane([78, -10], [72, 30], 2, 0.9); lane([62, 52], [86, 76], 2, 0.9);
  // mechanical zone ring road
  loop([[-116, -21], [-36, -21], [-36, 63], [-116, 63]], 10, 1.3);
  loop([[-113, 61], [-39, 61], [-39, -18.5]], 4, 1.2);
  lane([-100, -23], [-100, -27], 2, 0.8); lane([-66, 20], [-66, 36], 2, 1.1); lane([-55, 36], [-88, 36], 2, 1.1); lane([-46, 32], [-46, 40], 2, 0.9);
  // queue standers
  for (let i = 0; i < 6; i++) stand(-62, 13.6 + i * 0.95, Math.PI);       // ferris wheel queue
  for (let i = 0; i < 5; i++) stand(-104, -25.8 - i * 1.05, Math.PI);     // coaster queue
  for (let i = 0; i < 4; i++) stand(-107.3 + (i % 2) * 1.2 - 0.6 + 0.6, 56.0 + i * 1.0, Math.PI); // drop tower queue
  // ferry queue: kept on the west half of the pier so the walkway from the boarding point (144,20) to the gangway
  // (x 143.2..144.8, z 23.2) stays clear — they used to stand right in the gangway mouth (x 142.0/143.3/144.6).
  for (let i = 0; i < 3; i++) stand(139.6 + i * 1.25, 21.3, Math.PI / 2);  // pier waiting for ferry
  for (let i = 0; i < 3; i++) stand(-35.0 + i * 1.3, 60.6, Math.PI);      // carousel
  // --- round 3: more varied routes -------------------------------------------------
  // pier walkers (out to the pavilion and back), sea-gazing idlers on the boardwalk / lookout, slow strollers with pauses
  lane([107, 20.7], [152.5, 20.7], 3, 1.05); lane([151.5, 19.2], [108, 19.2], 2, 0.95);
  for (const [sx, sz, hd] of [[50.9, 42, Math.PI / 2], [50.9, -14, Math.PI / 2], [51.2, 66, Math.PI / 2], [0.4, -101.6, Math.PI], [3.6, -102.2, Math.PI + 0.3], [20.5, -95.4, -1.9], [-60.2, 46.5, -2.2]]) stand(sx, sz, hd);
  // strollers: window shoppers who stop every so often to look around (dwell seconds)
  for (let i = 0; i < 6; i++) { const off = (i % 2 ? 1 : -1) * (1.6 + (i % 3) * 0.9); push({ kind: 'lane', a: [off, 84], b: [off * 0.8, 2], speed: 0.62 + rand() * 0.18, dwell: 2.6 + rand() * 3.0, s0: rand() * 160 }); }
  for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; pts.push([38 + Math.cos(a) * 3.0, -30 + i * 34 + Math.sin(a) * 9]); } push({ kind: 'loop', pts, speed: 0.7 + rand() * 0.2, dwell: 2.2 + rand() * 2.5, s0: rand() * 80 }); }
  // stall browsers (standing at counters)
  for (const [sx, sz] of [[8.0, 80.5], [8.0, 64.2], [-8.0, 70], [-8.0, 46.5], [8.0, 34.2], [-8.0, 22.5], [8.0, 10.5], [-8.0, -1.0]]) stand(sx, sz, sx > 0 ? Math.PI / 2 : -Math.PI / 2);

  // --- obstacle / water aware routing ---------------------------------------------------
  // The loops / lanes / stand spots above are only intents: as authored several of them run straight through the
  // fountain basin, flower beds, benches, planters, stalls, the carousel / ferris platform, the clock and the
  // stage. Before the crowd is built each intent is re-routed on a 1 m walkability grid (static colliders in `col`
  // + dry land only, `walkH >= 0`) with 8-way A*, then string-pulled with an exact collider check, so every
  // segment the visitors walk keeps the body radius ROUTE_R clear. Stand spots inside an obstacle (stall browsers
  // behind a planter, queue spots inside a ride platform, the clock idler) snap to the nearest free spot and keep
  // their heading. Cost: load-time only; the per-frame sampler just walks the resulting polyline like before.
  const ROUTE_R = 0.34;
  const statics = col ? col.items.filter((it) => !it.disabled) : [];
  // spatial hash of the static colliders for point / segment queries
  const HG = 8, hgrid = new Map();
  const hkey = (cx, cz) => cx * 10007 + cz;
  for (const it of statics) {
    const rr = it.t === 1 ? it.r : Math.hypot(it.hx, it.hz);
    for (let cx = Math.floor((it.x - rr) / HG); cx <= Math.floor((it.x + rr) / HG); cx++)
      for (let cz = Math.floor((it.z - rr) / HG); cz <= Math.floor((it.z + rr) / HG); cz++) {
        const k = hkey(cx, cz); let a = hgrid.get(k); if (!a) { a = []; hgrid.set(k, a); } a.push(it);
      }
  }
  let qstamp = 0;
  function nearItems(x0, z0, x1, z1, R) {
    const stamp = ++qstamp, out = [];
    const c0 = Math.floor((Math.min(x0, x1) - R) / HG), c1 = Math.floor((Math.max(x0, x1) + R) / HG);
    const d0 = Math.floor((Math.min(z0, z1) - R) / HG), d1 = Math.floor((Math.max(z0, z1) + R) / HG);
    for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) {
      const a = hgrid.get(hkey(cx, cz)); if (!a) continue;
      for (const it of a) { if (it._nq === stamp) continue; it._nq = stamp; out.push(it); }
    }
    return out;
  }
  // same collider geometry as world.js Colliders (circle / OBB, ry = Object3D.rotation.y)
  function ptHit(it, x, z, R) {
    if (it.t === 1) { const dx = x - it.x, dz = z - it.z, rr = it.r + R; return dx * dx + dz * dz < rr * rr; }
    const dx = x - it.x, dz = z - it.z, lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c;
    const ex = Math.abs(lx) - it.hx, ez = Math.abs(lz) - it.hz;
    if (ex >= R || ez >= R) return false;
    if (ex <= 0 || ez <= 0) return true;
    return ex * ex + ez * ez < R * R;
  }
  function segAABB(ax, az, bx, bz, hx, hz) {
    let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
    if (Math.abs(dx) < 1e-9) { if (ax < -hx || ax > hx) return false; }
    else { const inv = 1 / dx; let lo = (-hx - ax) * inv, hi = (hx - ax) * inv; if (lo > hi) { const t = lo; lo = hi; hi = t; } if (lo > t0) t0 = lo; if (hi < t1) t1 = hi; if (t0 > t1) return false; }
    if (Math.abs(dz) < 1e-9) { if (az < -hz || az > hz) return false; }
    else { const inv = 1 / dz; let lo = (-hz - az) * inv, hi = (hz - az) * inv; if (lo > hi) { const t = lo; lo = hi; hi = t; } if (lo > t0) t0 = lo; if (hi < t1) t1 = hi; if (t0 > t1) return false; }
    return true;
  }
  function segHit(it, ax, az, bx, bz, R) {
    if (it.t === 1) {
      const vx = bx - ax, vz = bz - az, wx = it.x - ax, wz = it.z - az, l2 = vx * vx + vz * vz;
      let t = l2 > 1e-9 ? (wx * vx + wz * vz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = ax + vx * t - it.x, dz = az + vz * t - it.z, rr = it.r + R;
      return dx * dx + dz * dz < rr * rr;
    }
    const a0x = ax - it.x, a0z = az - it.z, b0x = bx - it.x, b0z = bz - it.z;
    const lax = a0x * it.c - a0z * it.s, laz = a0x * it.s + a0z * it.c;
    const lbx = b0x * it.c - b0z * it.s, lbz = b0x * it.s + b0z * it.c;
    return segAABB(lax, laz, lbx, lbz, it.hx + R, it.hz + R);
  }
  function dryAt(x, z) { return x >= WORLD.minX + 2 && x <= WORLD.maxX - 2 && z >= WORLD.minZ + 2 && z <= WORLD.maxZ - 2 && walkH(x, z) >= 0; }
  function freeAt(x, z) {
    if (!dryAt(x, z)) return false;
    const a = nearItems(x, z, x, z, ROUTE_R);
    for (let i = 0; i < a.length; i++) if (ptHit(a[i], x, z, ROUTE_R)) return false;
    return true;
  }
  function segClear(ax, az, bx, bz) {
    const a = nearItems(ax, az, bx, bz, ROUTE_R);
    for (let i = 0; i < a.length; i++) if (segHit(a[i], ax, az, bx, bz, ROUTE_R)) return false;
    const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.25));
    for (let i = 1; i < n; i++) { const f = i / n; if (!dryAt(ax + (bx - ax) * f, az + (bz - az) * f)) return false; }
    return true;
  }
  function nearestFree(x, z) {
    if (freeAt(x, z)) return [x, z];
    for (let r = 0.25; r <= 6; r += 0.25) {
      let best = null, bd = Infinity; const steps = Math.max(8, Math.ceil(r * 8));
      for (let k = 0; k < steps; k++) {
        const a = k / steps * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (!freeAt(px, pz)) continue;
        const d = (px - x) * (px - x) + (pz - z) * (pz - z);
        if (d < bd) { bd = d; best = [px, pz]; }
      }
      if (best) return best;
    }
    return [x, z];
  }
  // walkability grid over the route bounding box (+8 m)
  const CELL = 1;
  let gx0 = Infinity, gz0 = Infinity, gx1 = -Infinity, gz1 = -Infinity;
  for (const n of npcs) {
    const pts = n.kind === 'loop' ? n.pts : n.kind === 'lane' ? [n.a, n.b] : [[n.x, n.z]];
    for (const p of pts) { if (p[0] < gx0) gx0 = p[0]; if (p[0] > gx1) gx1 = p[0]; if (p[1] < gz0) gz0 = p[1]; if (p[1] > gz1) gz1 = p[1]; }
  }
  gx0 = Math.floor(gx0 - 8); gx1 = Math.ceil(gx1 + 8); gz0 = Math.floor(gz0 - 8); gz1 = Math.ceil(gz1 + 8);
  const GW = Math.round((gx1 - gx0) / CELL) + 1, GH = Math.round((gz1 - gz0) / CELL) + 1;
  const gfree = new Uint8Array(GW * GH), gpen = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) gfree[j * GW + i] = freeAt(gx0 + i * CELL, gz0 + j * CELL) ? 1 : 0;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    let near = 0;
    for (let dj = -1; dj <= 1 && !near; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= GW || jj >= GH || !gfree[jj * GW + ii]) { near = 1; break; } }
    gpen[j * GW + i] = near ? 1.7 : 1;   // mild penalty next to obstacles: keep to the middle of walks / plazas
  }
  const cellCX = (i) => gx0 + i * CELL, cellCZ = (j) => gz0 + j * CELL;
  // nearest free grid cell to (x,z); when fx/fz is given prefer one that is in a clear straight line from it
  function nearestCell(x, z, fx, fz) {
    const ci = Math.round((x - gx0) / CELL), cj = Math.round((z - gz0) / CELL);
    for (let pass = 0; pass < 2; pass++) {
      let best = -1, bd = Infinity;
      for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) {
        const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
        const k = j * GW + i; if (!gfree[k]) continue;
        const cx = cellCX(i), cz = cellCZ(j), d = (cx - x) * (cx - x) + (cz - z) * (cz - z);
        if (d >= bd) continue;
        if (pass === 0 && fx !== undefined && !segClear(fx, fz, cx, cz)) continue;
        bd = d; best = k;
      }
      if (best >= 0 || fx === undefined) return best;
    }
    return -1;
  }
  function astar(ax, az, bx, bz) {
    const sk = nearestCell(ax, az, ax, az), tk = nearestCell(bx, bz, bx, bz);
    if (sk < 0 || tk < 0) return null;
    const ti = tk % GW, tj = (tk / GW) | 0;
    const h = (k) => { const i = k % GW, j = (k / GW) | 0, dx = Math.abs(i - ti), dz = Math.abs(j - tj); return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz); };
    const g = new Float32Array(GW * GH).fill(Infinity), f = new Float32Array(GW * GH).fill(Infinity);
    const came = new Int32Array(GW * GH).fill(-1), state = new Uint8Array(GW * GH);
    const heap = [];
    const hpush = (k) => { heap.push(k); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[heap[i]]) break; const t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } };
    const hpop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l; if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r; if (m === i) break; const t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } } return top; };
    g[sk] = 0; f[sk] = h(sk); hpush(sk);
    while (heap.length) {
      const k = hpop(); if (state[k] === 2) continue; state[k] = 2;
      if (k === tk) { const out = []; let c = k; while (c !== -1) { out.push([cellCX(c % GW), cellCZ((c / GW) | 0)]); c = came[c]; } out.reverse(); return out; }
      const i = k % GW, j = (k / GW) | 0, cx = cellCX(i), cz = cellCZ(j);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        const nk = nj * GW + ni; if (!gfree[nk] || state[nk] === 2) continue;
        if (di && dj && (!gfree[j * GW + ni] || !gfree[nj * GW + i])) continue;   // no corner cutting
        const nx = cellCX(ni), nz = cellCZ(nj);
        if (!segClear(cx, cz, nx, nz)) continue;
        const ng = g[k] + (di && dj ? 1.4142 : 1) * gpen[nk];
        if (ng < g[nk]) { g[nk] = ng; f[nk] = ng + h(nk); came[nk] = k; hpush(nk); }
      }
    }
    return null;
  }
  function simplifyPath(pts) {
    const out = [pts[0]]; let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !segClear(pts[i][0], pts[i][1], pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); i = j;
    }
    return out;
  }
  function routePath(a, b) {
    const A = nearestFree(a[0], a[1]), B = nearestFree(b[0], b[1]);
    if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 1e-4) return [A];
    if (segClear(A[0], A[1], B[0], B[1])) return [A, B];
    const cells = astar(A[0], A[1], B[0], B[1]);
    if (!cells || !cells.length) return [A, B];
    const seq = [A, ...cells, B], out = [seq[0]];
    for (let i = 1; i < seq.length; i++) { const p = seq[i], q = out[out.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) out.push(p); }
    return simplifyPath(out);
  }
  for (const n of npcs) {
    if (n.kind === 'stand') { n.route = [nearestFree(n.x, n.z)]; n.closed = false; }
    else if (n.kind === 'lane') { n.route = routePath(n.a, n.b); n.closed = false; }
    else {
      const src = n.pts, r = [];
      for (let k = 0; k < src.length; k++) {
        const seg = routePath(src[k], src[(k + 1) % src.length]);
        for (let q = (k === 0 ? 0 : 1); q < seg.length; q++) r.push(seg[q]);
      }
      if (r.length > 1 && Math.hypot(r[r.length - 1][0] - r[0][0], r[r.length - 1][1] - r[0][1]) < 1e-3) r.pop();
      if (r.length < 2) { n.route = [r[0] || nearestFree(n.pts[0][0], n.pts[0][1])]; n.closed = false; }
      else { n.route = r; n.closed = true; }
    }
    const R = n.route, L = []; let tot = 0;
    const segs = n.closed ? R.length : R.length - 1;
    for (let k = 0; k < segs; k++) { const a = R[k], b = R[(k + 1) % R.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(l); tot += l; }
    if (tot < 0.05) { n.route = [R[0]]; n.closed = false; n.seglen = []; n.total = 0; n.kind = 'stand'; n.speed = 0; }
    else { n.seglen = L; n.total = tot; }
  }
  // moving colliders (parked rental bikes / motorcycles) are only checked at run time — see sample()
  const dyn = col ? col.items.filter((it) => it.tag && it.tag.indexOf('veh-') === 0) : [];

  const N = npcs.length;
  // geometry (pivot at joint for limbs)
  const gLeg = new THREE.BoxGeometry(0.15, 0.86, 0.16); gLeg.translate(0, -0.43, 0);
  const gArm = new THREE.BoxGeometry(0.1, 0.56, 0.11); gArm.translate(0, -0.28, 0);
  const gTorso = new THREE.BoxGeometry(0.42, 0.58, 0.23); gTorso.translate(0, 0.29, 0);
  const gHead = new THREE.SphereGeometry(0.125, 9, 7);
  const gCap = new THREE.SphereGeometry(0.136, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.55); gCap.translate(0, 0.03, 0.01);
  const gBrim = new THREE.BoxGeometry(0.22, 0.03, 0.16); gBrim.translate(0, 0.05, 0.14);
  const mergeSimple = (a, b) => { const g = a.clone(); const pa = g.attributes.position.array, pb = b.attributes.position.array; const na = g.attributes.normal.array, nb = b.attributes.normal.array; const outP = new Float32Array(pa.length + pb.length); outP.set(pa); outP.set(pb, pa.length); const outN = new Float32Array(na.length + nb.length); outN.set(na); outN.set(nb, na.length); const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.BufferAttribute(outP, 3)); c.setAttribute('normal', new THREE.BufferAttribute(outN, 3)); return c; };
  const gCapFull = mergeSimple(gCap.toNonIndexed(), gBrim.toNonIndexed());

  const mkInst = (geo, mat, count) => { const m = new THREE.InstancedMesh(geo, mat, count); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const im = {
    legL: mkInst(gLeg, matLeg, N), legR: mkInst(gLeg, matLeg, N), armL: mkInst(gArm, matArm, N), armR: mkInst(gArm, matArm, N),
    torso: mkInst(gTorso, matTorso, N), head: mkInst(gHead, matHead, N), cap: mkInst(gCapFull, matCap, N),
  };
  const colTmp = new THREE.Color();
  npcs.forEach((n, i) => {
    im.torso.setColorAt(i, colTmp.setHex(n.shirt));
    im.armL.setColorAt(i, colTmp.setHex(n.shirt)); im.armR.setColorAt(i, colTmp.setHex(n.shirt));
    im.legL.setColorAt(i, colTmp.setHex(n.pants)); im.legR.setColorAt(i, colTmp.setHex(n.pants));
    im.head.setColorAt(i, colTmp.setHex(n.skin));
    im.cap.setColorAt(i, colTmp.setHex(n.cap ?? n.skin));
    n.hasCap = n.cap != null;
  });
  Object.values(im).forEach(m => { m.instanceColor.needsUpdate = true; });

  // shared dummy rig
  const root = new THREE.Object3D(), torsoN = new THREE.Object3D(), armL = new THREE.Object3D(), armR = new THREE.Object3D(), legL = new THREE.Object3D(), legR = new THREE.Object3D(), headN = new THREE.Object3D(), capN = new THREE.Object3D();
  root.add(legL, legR, torsoN); torsoN.add(armL, armR, headN); headN.add(capN);
  legL.position.set(-0.105, 0.88, 0); legR.position.set(0.105, 0.88, 0);
  torsoN.position.set(0, 0.88, 0);
  armL.position.set(-0.27, 0.5, 0); armR.position.set(0.27, 0.5, 0);
  headN.position.set(0, 0.69, 0); capN.position.set(0, 0, 0);

  const _hide = new THREE.Matrix4().makeScale(0, 0, 0);
  function sample(n, dt) {
    let x = 0, z = 0, hx = 0, hz = 0, move = 1;
    const R = n.route, L = n.seglen;
    if (n.kind === 'stand' || n.total <= 0) { x = R[0][0]; z = R[0][1]; hx = Math.sin(n.heading); hz = Math.cos(n.heading); move = 0; }
    else if (n.kind === 'lane') {
      n.s += n.speed * dt * n.dir;
      const P = 2 * n.total;
      const t = ((n.s % P) + P) % P;
      let s, sg = 1;
      if (t <= n.total) s = t; else { s = P - t; sg = -1; }
      let k = 0; while (s > L[k] && k < L.length - 1) { s -= L[k]; k++; }
      const a = R[k], b = R[k + 1], f = L[k] > 1e-6 ? s / L[k] : 0;
      x = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; hx = (b[0] - a[0]) * sg; hz = (b[1] - a[1]) * sg;
    } else {
      n.s += n.speed * dt * n.dir;
      let s = ((n.s % n.total) + n.total) % n.total;
      let k = 0; while (s > L[k] && k < L.length - 1) { s -= L[k]; k++; }
      const a = R[k], b = R[(k + 1) % R.length], f = L[k] > 1e-6 ? s / L[k] : 0;
      x = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; hx = b[0] - a[0]; hz = b[1] - a[1];
    }
    if (move && dyn.length) {
      // a bike / motorcycle parked on top of a route: slide the visitor out of it (routes themselves stay clear)
      for (let d = 0; d < dyn.length; d++) {
        const it = dyn[d]; if (it.disabled) continue;
        const dx = x - it.x, dz = z - it.z, rr = it.r + 0.3, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr) { const dd = Math.sqrt(d2) || 1e-4; x = it.x + dx / dd * rr; z = it.z + dz / dd * rr; }
      }
    }
    n.x = x; n.z = z;
    if (!move) return 0;
    const target = Math.atan2(hx, hz);
    let dh = target - n.heading; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
    n.heading += dh * Math.min(1, dt * 6);
    return move;
  }
  function update(dt, t) {
    for (let i = 0; i < N; i++) {
      const n = npcs[i];
      let move = sample(n, dt);
      // dwell: pause at the current spot for a few seconds, then carry on
      if (n.dwell) {
        if (n.pauseLeft > 0) { n.pauseLeft -= dt; move = 0; }
        else { n.sincePause += dt; if (n.sincePause > n.dwell) { n.pauseLeft = 2.2 + (i % 5) * 0.7; n.sincePause = 0; } }
      }
      const sp = move ? n.speed : 0;
      n.phase += dt * (move ? 3.2 + sp * 2.6 : 0);
      const sw = Math.sin(n.phase), amp = move ? 0.28 + Math.min(0.35, sp * 0.16) : 0;
      let gy = walkH(n.x, n.z);
      if (gy < 0.02) gy = Math.max(gy, 0.02);
      const bob = move ? Math.abs(Math.cos(n.phase)) * 0.035 : Math.sin(t * 0.9 + i) * 0.008;
      root.position.set(n.x, gy + bob, n.z);
      root.rotation.set(0, n.heading, 0);
      root.scale.setScalar(n.scale);
      legL.rotation.x = sw * amp; legR.rotation.x = -sw * amp;
      armL.rotation.x = -sw * amp * 0.85; armR.rotation.x = sw * amp * 0.85;
      armL.rotation.z = 0.07; armR.rotation.z = -0.07;
      torsoN.rotation.x = move ? 0.05 * Math.min(1.6, sp) : Math.sin(t * 1.1 + i) * 0.02;
      torsoN.rotation.y = sw * 0.07 * amp * 2;
      headN.rotation.y = move ? Math.sin(t * 0.7 + i * 1.3) * 0.35 : Math.sin(t * 0.5 + i) * 0.3;
      root.updateMatrixWorld(true);
      im.legL.setMatrixAt(i, legL.matrixWorld); im.legR.setMatrixAt(i, legR.matrixWorld);
      im.armL.setMatrixAt(i, armL.matrixWorld); im.armR.setMatrixAt(i, armR.matrixWorld);
      im.torso.setMatrixAt(i, torsoN.matrixWorld); im.head.setMatrixAt(i, headN.matrixWorld);
      im.cap.setMatrixAt(i, n.hasCap ? capN.matrixWorld : _hide);
    }
    for (const k in im) im[k].instanceMatrix.needsUpdate = true;
  }
  update(0.016, 0);
  return { count: N, update, npcs, meshes: im, ROUTE_R };
}
