// Dynamic rides & attractions. Each ride exposes: id, board(), canExit(), exit(), update(dt,t),
// camera(pos, look) and a `done` flag that main.js polls to detach the player.
import * as THREE from '../../vendor/three/three.module.js';
import { GeoBuilder, natH, shoreX, northShore, southShore, walkH, FERRY_DOCK } from './world.js';
import { fence, lamp, bench, bin, planter } from './park.js';
import { createJetski } from './jetski.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _p2 = new THREE.Vector3(), _t2 = new THREE.Vector3();

function makeSeat(parent, x, y, z, ry = 0) {
  const s = new THREE.Object3D();
  s.position.set(x, y, z); s.rotation.y = ry;
  parent.add(s);
  return s;
}
// Merge a small GeoBuilder into a new Group.
function dynGroup(M, atlas, parent, builderFn) {
  const g = new THREE.Group();
  const gb = new GeoBuilder(M, atlas);
  builderFn(gb);
  gb.finalize(g);
  parent.add(g);
  return { group: g, tris: gb.tris };
}

export function buildRides(ctx) {
  const { B, M, atlas, col, fx, facilities: fac, interactables: inter, scene } = ctx;
  const rides = {};

  // =====================================================================
  // 1. FERRIS WHEEL  "海风之眼"  — 57 m to the top, 24 gondolas
  // =====================================================================
  {
    const CX = -62, CZ = 6, HUB = 31, R = 26, N = 24, STEP = TAU / N, OMEGA = TAU / 66;   // one revolution in 66 s
    const legZ = (s, y) => CZ + s * (1.25 + (0.72 - 1.25) * (y - 0.4) / (HUB - 0.7));
    // --- static support frames ---
    for (const sz of [-1, 1]) {
      for (const sx of [-1, 1]) {
        B.beam('steelWhite', [CX + sx * 15.5, 0.4, legZ(sz, 0.4)], [CX + sx * 1.3, HUB - 0.3, legZ(sz, HUB - 0.3)], 0.72, 0.72);
        B.boxB('concrete', 2.4, 0.6, 2.4, CX + sx * 15.5, 0, legZ(sz, 0.4));
        col.addCircle(CX + sx * 15.5, legZ(sz, 0.4), 1.45, 'ferris-leg');
      }
      B.beam('steelWhite', [CX - 15.5, 0.45, legZ(sz, 0.45)], [CX + 15.5, 0.45, legZ(sz, 0.45)], 0.34, 0.34);
      for (const yy of [8.6, 15.8, 23.0]) {
        const half = 15.5 - (15.5 - 1.3) * (yy - 0.4) / (HUB - 0.7);
        B.beam('steelRed', [CX - half, yy, legZ(sz, yy)], [CX + half, yy, legZ(sz, yy)], 0.28, 0.28);
      }
      // diagonal bracing inside each A-frame
      B.beam('steelWhite', [CX - 9.5, 0.5, legZ(sz, 0.5)], [CX + 5.5, 15.8, legZ(sz, 15.8)], 0.16, 0.16);
      B.beam('steelWhite', [CX + 9.5, 0.5, legZ(sz, 0.5)], [CX - 5.5, 15.8, legZ(sz, 15.8)], 0.16, 0.16);
    }
    // connectors between the two frames + axle housing
    for (const [yy, half] of [[8.6, 9.65], [15.8, 6.2], [23.0, 2.85], [HUB - 0.3, 1.3]]) {
      for (const sx of [-1, 1]) B.beam('steelWhite', [CX + sx * half, yy, legZ(-1, yy)], [CX + sx * half, yy, legZ(1, yy)], 0.3, 0.3);
    }
    B.beam('steelRed', [CX - 6.2, 15.8, legZ(-1, 15.8)], [CX + 6.2, 15.8, legZ(1, 15.8)], 0.18, 0.18);
    B.beam('steelRed', [CX + 6.2, 15.8, legZ(-1, 15.8)], [CX - 6.2, 15.8, legZ(1, 15.8)], 0.18, 0.18);
    B.cyl('steelDark', 0.95, 0.95, 7.2, CX, HUB, CZ, { rx: Math.PI / 2, seg: 14 });
    B.cyl('steelCoral', 1.7, 1.7, 1.0, CX, HUB, CZ, { rx: Math.PI / 2, seg: 18 });
    B.sphere('brass', 0.55, CX, HUB, CZ - 3.7, { seg: 10 }); B.sphere('brass', 0.55, CX, HUB, CZ + 3.7, { seg: 10 });
    // --- boarding platform, queue rails and entrance arch ---
    B.boxB('planks', 10.4, 0.36, 3.2, CX, 0, CZ + 6.4);
    B.boxB('concrete', 10.8, 0.36, 0.3, CX, 0, CZ + 4.9);
    col.addBox(CX, CZ + 6.4, 5.2, 1.6, 0, 'ferris-platform', 0.36);
    for (const sx of [-1, 1]) {
      fence(B, col, CX + sx * 5.1, CZ + 4.9, CX + sx * 5.1, CZ + 9.6, { h: 1.0, mat: 'steelWhite' });
      fence(B, col, CX + sx * 5.1, CZ + 9.6, CX + sx * 1.7, CZ + 9.6, { h: 1.0, mat: 'steelWhite' });
      fence(B, col, CX + sx * 1.7, CZ + 9.6, CX + sx * 1.7, CZ + 14.6, { h: 1.0, mat: 'steelWhite' });
      // arch posts
      B.boxB('steelTeal', 0.36, 5.2, 0.36, CX + sx * 2.8, 0, CZ + 14.4);
      col.addCircle(CX + sx * 2.8, CZ + 14.4, 0.3, 'arch');
    }
    B.box('steelTeal', 6.4, 0.4, 0.4, CX, 5.0, CZ + 14.4);
    B.box('stuccoNavy', 6.2, 1.3, 0.2, CX, 5.75, CZ + 14.4);
    B.sign('海风之眼 · 摩天轮', { bg: '#1f3556', fg: '#fff6e0', accent: '#ffd98a', sub: 'FERRIS WHEEL · 57m' }, 6.1, 1.25, CX, 5.75, CZ + 14.52, 0);
    for (let i = 0; i < 9; i++) { B.sphere('bulbWarm', 0.1, CX - 2.8 + i * 0.7, 5.28, CZ + 14.62, { seg: 5 }); fx.bulbs.push(CX - 2.8 + i * 0.7, 5.28, CZ + 14.62); }
    // operator hut
    B.pushFrame(CX + 8.6, 0, CZ + 9.6, -0.5);
    B.boxB('stuccoTeal', 2.8, 2.5, 2.4, 0, 0, 0); B.box('stuccoCream', 3.1, 0.18, 2.7, 0, 2.59, 0);
    B.box('glass', 2.0, 1.0, 0.08, 0, 1.75, 1.22); B.box('planks', 2.2, 0.08, 0.45, 0, 1.2, 1.4);
    B.box('stuccoNavy', 2.6, 0.6, 0.12, 0, 2.95, 1.2); B.sign('操作间', { bg: '#1f3556', fg: '#fff6e0', accent: '#ffd98a', sub: 'CONTROL ROOM' }, 2.4, 0.5, 0, 2.95, 1.27, 0);
    B.popFrame();
    col.addBox(CX + 8.6, CZ + 9.6, 1.6, 1.4, -0.5, 'hut');
    // --- rotating wheel ---
    const wheelGroup = new THREE.Group(); wheelGroup.position.set(CX, HUB, CZ); scene.add(wheelGroup);
    const wg = new GeoBuilder(M, atlas);
    for (const sz of [-1.15, 1.15]) {
      wg.torus('steelWhite', R, 0.32, 0, 0, sz, { rs: 8, ts: 72 });
      wg.torus('steelRed', R - 0.42, 0.12, 0, 0, sz, { rs: 6, ts: 72 });
      wg.torus('steelWhite', R * 0.52, 0.2, 0, 0, sz, { rs: 6, ts: 48 });
      wg.cyl('steelCoral', 2.3, 2.3, 0.55, 0, 0, sz, { rx: Math.PI / 2, seg: 18 });
    }
    for (let i = 0; i < N; i++) {
      const a = i * STEP, c = Math.cos(a), s = Math.sin(a);
      for (const sz of [-1.15, 1.15]) {
        wg.rod('steelWhite', c * 1.8, s * 1.8, sz, c * R, s * R, sz, 0.075, 6);
        wg.sphere('bulbWarm', 0.19, c * (R + 0.1), s * (R + 0.1), sz + (sz > 0 ? 0.38 : -0.38), { seg: 7 });
        wg.sphere('steelYellow', 0.22, c * R * 0.52, s * R * 0.52, sz + (sz > 0 ? 0.3 : -0.3), { seg: 7 });
      }
      const a2 = (i + 0.5) * STEP;
      wg.rod('steelWhite', c * R, s * R, -1.15, Math.cos(a2) * R, Math.sin(a2) * R, 1.15, 0.05, 5);
      wg.rod('steelWhite', c * R, s * R, 1.15, Math.cos(a2) * R, Math.sin(a2) * R, -1.15, 0.05, 5);
      wg.rod('steelCoral', c * R * 0.52, s * R * 0.52, -1.15, Math.cos(a2) * R * 0.52, Math.sin(a2) * R * 0.52, 1.15, 0.045, 5);
    }
    wg.finalize(wheelGroup);
    // --- 24 gondolas (2 meshes each: coloured shell + shared glass band) ---
    const paintKeys = ['steelCoral', 'steelTeal', 'steelYellow'];
    const glassMat = M.glassCabin;   // tinted, see-through: riders inside the cabins stay visible
    const gondolas = [];
    // cached merged geometry per paint colour
    const shellByColor = {};
    for (const pk of paintKeys) {
      const gb = new GeoBuilder({ ...M, _p: M[pk] }, atlas);
      const k = '_p';
      gb.tube(k, [[0, 0, 0], [0, -1.1, 0]], 0.08, { radial: 6, segs: 2 });
      gb.rod(k, -0.98, -1.1, 0, 0.98, -1.1, 0, 0.06, 6);
      for (const sx of [-0.95, 0.95]) gb.tube(k, [[sx, -1.1, 0], [sx * 0.6, -1.45, 0], [sx * 0.5, -1.62, 0]], 0.045, { radial: 5, step: 0.5 });
      gb.sphere(k, 1.04, 0, -1.68, 0, { seg: 14, sy: 0.42 });
      gb.cyl(k, 0.95, 1.02, 0.5, 0, -2.02, 0, { seg: 14 });
      gb.cyl(k, 1.03, 1.03, 0.42, 0, -3.36, 0, { seg: 14 });
      gb.cyl(k, 1.04, 0.86, 0.26, 0, -3.68, 0, { seg: 14 });
      gb.cyl(k, 1.06, 1.06, 0.07, 0, -2.26, 0, { seg: 14 });
      gb.cyl(k, 1.06, 1.06, 0.07, 0, -3.08, 0, { seg: 14 });
      for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + 0.5; gb.box(k, 0.1, 0.84, 0.1, Math.cos(a) * 1.04, -2.67, Math.sin(a) * 1.04, -a); }
      gb.sphere('brass', 0.16, 0, -3.88, 0, { seg: 8 });
      const grp = new THREE.Group(); gb.finalize(grp);
      shellByColor[pk] = grp.children.find(c => c.name === 'static:_p').geometry;
    }
    // glass band geometry (shared)
    const gbGlass = new GeoBuilder({ ...M, _g: glassMat }, atlas);
    gbGlass.cyl('_g', 1.0, 1.0, 0.82, 0, -2.67, 0, { seg: 14, open: true });
    const glassGrp = new THREE.Group(); gbGlass.finalize(glassGrp);
    const glassGeo = glassGrp.children[0].geometry;
    for (let i = 0; i < N; i++) {
      const g = new THREE.Group();
      const pk = paintKeys[i % 3];
      const shell = new THREE.Mesh(shellByColor[pk], M[pk]); shell.castShadow = true; g.add(shell);
      const gl = new THREE.Mesh(glassGeo, glassMat); gl.castShadow = false; g.add(gl);
      // Seat anchor y -2.82 (was -3.12): a seated 1.7 m rider's sole bottom lands at gondola y ≈ -3.72, 0.09 m above
      // the hull bottom (-3.81) instead of poking 0.2 m out through the floor; head (y ≈ -2.51) stays inside the
      // window band (-3.08..-2.26). Fixes player + NPC legs sticking out of the cabin.
      g.userData.seat = makeSeat(g, 0.05, -2.82, 0, Math.PI / 2); // faces radially outward (gondola local +x)
      g.position.set(Math.cos(i * STEP) * R, Math.sin(i * STEP) * R, 0);
      wheelGroup.add(g); gondolas.push(g);
    }
    // NPC companions: one sightseer in every cabin + a second one in every third cabin. Both ride the cabin's own
    // seat anchor (seat local -z/+z = sideways along the rim) so they stay upright and follow the wheel; the
    // rider's own cabin hides its NPCs (hidden) so the player never shares a body with them.
    const ferrisMounts = [];
    for (let i = 0; i < N; i++) {
      ferrisMounts.push({ seat: gondolas[i].userData.seat, lx: 0.21, lz: 0.04, kind: 'calm', hidden: () => riderIdx === i });
      if (i % 3 === 0) ferrisMounts.push({ seat: gondolas[i].userData.seat, lx: -0.21, lz: 0.04, kind: 'calm', hidden: () => riderIdx === i });
    }
    let angle = 0, riderIdx = -1, rotAccum = 0, orbit = 0.6, done = false;
    B.cylB('concrete', 2.2, 2.6, 0.5, CX, 0, CZ, { seg: 16 });
    col.addCircle(CX, CZ, 2.9, 'ferris-base');
    const ride = {
      id: 'ferris', name: '海风之眼 · 摩天轮', done: false, seat: null,
      wheel: wheelGroup, rim: { CX, CZ, HUB, R, N },   // exposed for the night light show (rim lamp chase rides on wheel)
      stat: '轮盘半径 26m · 轮心高 31m · 最高点 57m · 24 个轿厢',
      riderMounts: ferrisMounts,
      get excite() { return 0.12; },
      board() {
        const target = -Math.PI / 2;
        let best = 0, bd = 9;
        for (let i = 0; i < N; i++) { const a = angle + i * STEP; let d = Math.abs(Math.atan2(Math.sin(a - target), Math.cos(a - target))); if (d < bd) { bd = d; best = i; } }
        riderIdx = best; rotAccum = 0; orbit = 0.6; done = false; this.done = false;
        this.seat = gondolas[best].userData.seat; return this.seat;
      },
      canExit() { return riderIdx >= 0; },   // step-off is assisted: any time while riding
      exit() { riderIdx = -1; this.seat = null; return { x: CX, z: CZ + 11.4, heading: 0 }; },
      update(dt, t) {
        const da = OMEGA * dt; angle += da;
        wheelGroup.rotation.z = angle;
        // Gondolas are children of wheelGroup (which rotates by `angle`): keep each cabin on its fixed rim
        // point (local angle i*STEP) and counter-rotate by -angle so its WORLD rotation stays 0 — upright
        // at every wheel angle. (Subtracting i*STEP as well left each cabin tilted by a different fixed
        // angle; and adding `angle` to the local rim angle made it orbit at 2x the wheel speed.)
        for (let i = 0; i < N; i++) { const a0 = i * STEP; gondolas[i].position.set(Math.cos(a0) * R, Math.sin(a0) * R, 0); gondolas[i].rotation.z = -angle; }
        if (riderIdx >= 0) {
          rotAccum += da; orbit += dt * 0.16;
          if (rotAccum >= TAU * 0.985 && Math.sin(angle + riderIdx * STEP) < -0.95) { this.done = true; }
        }
      },
      camera(pos, look) {
        const g = gondolas[riderIdx]; wheelGroup.updateMatrixWorld(true);
        g.getWorldPosition(_p);
        // camera rides on the gondola: radially outside the rim (lifted over the top), always on the park (+z) side of the wheel plane
        const radX = (_p.x - CX) / R, radY = (_p.y - HUB) / R, lift = Math.max(0, radY);
        const out = 4.6 + 3.6 * lift;
        let px = _p.x + radX * out + Math.sin(orbit) * 3.6;
        let py = _p.y + radY * out + 1.9;
        let pz = _p.z + 6.8 + Math.cos(orbit) * 1.6;
        if (py < 2.3) py = 2.3;
        // look mostly back toward the park so the ride doubles as a sight-seeing tour
        let ly = _p.y + (16 - _p.y) * 0.3 + 0.2;
        const lx = _p.x + (-8 - _p.x) * 0.55, lz = _p.z + (0 - _p.z) * 0.55;
        // sight-line guard: if the ray camera->look would cut through the wheel disc (spokes), lift the look target so it passes over the rim
        const t = (pz - CZ) / (pz - lz);
        if (t > 0 && t < 1) {
          const xc = px + (lx - px) * t, yc = py + (ly - py) * t;
          const dxc = xc - CX;
          if (Math.abs(dxc) < R + 2) { const need = HUB + Math.sqrt((R + 2.5) * (R + 2.5) - dxc * dxc) + 0.6; if (yc < need) ly = py + (need - py) / t; }
        }
        pos.set(px, py, pz);
        look.set(lx, ly, lz);
      },
    };
    rides.ferris = ride;
    // ring: the whole wheel footprint (legs at ±15.5, platform, queue corridor, base) — the old south forecourt
    // anchor alone lost the prompt as soon as you walked down the queue or came from any other side.
    inter.push({ id: 'ferris', name: ride.name, prompt: '乘坐摩天轮', x: CX, z: CZ + 13.4, r: 3.4, y: 0, iy: 2.0, pri: 1, ring: { x: CX, z: CZ, r: 15.0 } });
    fac.push({ id: 'ferris', name: ride.name, en: 'Breeze Eye Ferris Wheel', desc: '57m 高的海滨摩天轮，24 个观景轿厢缓缓旋转，登顶可俯瞰全园与大海。', x: CX, z: CZ, icon: 'ferris', kind: 'ride', r: 34 });
  }

  // =====================================================================
  // 2. COASTER  "怒海狂涛"  — closed track ≈ 380 m, crest 26.6 m, 3-car train
  // =====================================================================
  {
    const PTS = [
      [-96.00, 3.00, -36.00], [-118.00, 3.00, -36.00], [-126.00, 3.60, -43.00], [-127.50, 6.00, -56.00],
      [-126.00, 12.00, -72.00], [-124.00, 18.50, -88.00], [-121.50, 24.00, -100.00], [-118.00, 26.50, -106.00],
      [-108.00, 26.00, -107.00], [-97.00, 23.50, -103.00], [-88.00, 16.50, -97.00], [-83.00, 10.60, -91.00],
      [-80.50, 11.20, -82.00], [-76.20, 12.10, -74.60], [-70.99, 12.11, -60.25], [-63.22, 11.62, -58.03],
      [-55.80, 11.14, -61.24], [-52.10, 10.65, -68.43], [-53.81, 10.16, -76.34], [-60.14, 9.68, -81.36],
      [-68.23, 9.19, -81.23], [-74.39, 8.70, -76.00], [-75.84, 8.21, -68.05], [-71.91, 7.72, -60.98],
      [-64.39, 7.24, -58.01], [-56.69, 6.75, -60.48], [-52.31, 6.26, -67.28], [-53.24, 5.77, -75.31],
      [-59.05, 5.29, -80.93], [-67.11, 4.80, -81.59], [-75.00, 4.80, -84.50], [-84.00, 4.90, -82.00],
      [-90.50, 4.50, -74.00], [-92.50, 4.10, -62.00], [-92.00, 3.90, -50.00], [-90.00, 3.70, -42.00],
      [-88.00, 3.50, -36.00],
    ];
    const curve = new THREE.CatmullRomCurve3(PTS.map(p => V3(p[0], p[1], p[2])), true, 'centripetal');
    curve.arcLengthDivisions = 1500; curve.updateArcLengths();
    const L = curve.getLength();
    const NS = 720; let yc = 0, uCrest = 0, uLiftStart = 0.05;
    for (let i = 0; i <= NS; i++) { const y = curve.getPointAt(i / NS).y; if (y > yc) { yc = y; uCrest = i / NS; } }
    for (let i = 0; i <= NS; i++) { if (curve.getPointAt(i / NS).y > 3.13) { uLiftStart = i / NS; break; } }
    // --- track geometry: 2 rails + spine + ties ---
    const railL = [], railR = [], spine = [];
    const nTies = Math.round(L / 1.25);
    for (let i = 0; i < nTies; i++) {
      const u = i / nTies; curve.getPointAt(u, _p); curve.getTangentAt(u, _t);
      const nx = -_t.z, nz = _t.x, nl = Math.hypot(nx, nz) || 1, ax = nx / nl, az = nz / nl;
      railL.push([_p.x + ax * 0.62, _p.y, _p.z + az * 0.62]);
      railR.push([_p.x - ax * 0.62, _p.y, _p.z - az * 0.62]);
      spine.push([_p.x, _p.y - 0.62, _p.z]);
      B.beam('steelDark', [_p.x + ax * 0.82, _p.y - 0.1, _p.z + az * 0.82], [_p.x - ax * 0.82, _p.y - 0.1, _p.z - az * 0.82], 0.12, 0.1);
      if (i % 2 === 0) B.beam('steelWhite', [_p.x, _p.y - 0.6, _p.z], [_p.x + ax * 0.7, _p.y - 0.12, _p.z + az * 0.7], 0.08, 0.08);
      if (i % 2 === 0) B.beam('steelWhite', [_p.x, _p.y - 0.6, _p.z], [_p.x - ax * 0.7, _p.y - 0.12, _p.z - az * 0.7], 0.08, 0.08);
    }
    B.tube('steelRed', railL, 0.15, { radial: 6, closed: true, segs: 420, step: 1 });
    B.tube('steelRed', railR, 0.15, { radial: 6, closed: true, segs: 420, step: 1 });
    B.tube('steelWhite', spine, 0.3, { radial: 6, closed: true, segs: 380, step: 1 });
    // --- supports ---
    // The 1.75-turn helix (s ≈ 170…304) is two concentric turns around (-64, -70) at r ≈ 12 m, one
    // directly 4.0 m above the other. A ground column under the UPPER turn would drop straight through
    // the LOWER turn's rails and train (9 columns used to pierce it; see docs/seabreeze.md
    // "过山车双环支撑"). So the upper-turn supports that sit over the lower turn use a column set
    // HELIX_SETIN m inward (towards the helix centre) with a cantilever arm at spine height; the arm
    // passes ~1.0 m above the lower train's riders (envelope +2.2 m). The lower turn keeps ordinary
    // ground columns. s ≈ 165.2 is dropped: its column sits only 1.1 m from the upper turn's own
    // return track (s ≈ 240), too close for the collar.
    const HELIX_C = { x: -64, z: -70 };
    const HELIX_INNER = { s0: 166, s1: 232, setIn: 4.8, skipS: 165.2 };
    let nSupports = 0;
    for (let s = 4; s < L; s += 6.2) {
      curve.getPointAt(s / L, _p);
      if (_p.y < 3.45) continue;
      if (_p.z > -41 && _p.x > -120 && _p.x < -92) continue; // station structure
      const px = _p.x, py = _p.y, pz = _p.z;
      const top = py - 0.75;
      const inner = py >= 8.4 && s >= HELIX_INNER.s0 && s <= HELIX_INNER.s1;
      if (Math.abs(s - HELIX_INNER.skipS) < 1.0) continue; // dropped: column 1.1 m from the upper turn's return track
      if (!inner) {
        B.boxB('concrete', 1.3, 0.5, 1.3, px, 0, pz);
        B.cylB('steelWhite', 0.24, 0.34, top, px, 0, pz, { seg: 8 });
        B.cyl('steelRed', 0.42, 0.42, 0.35, px, Math.max(0.7, top - 0.2), pz, { seg: 8 });
        if (top > 6.5) {
          B.beam('steelWhite', [px + 2.6, 0.4, pz], [px + 0.1, top * 0.6, pz], 0.16, 0.16);
          B.beam('steelWhite', [px - 2.6, 0.4, pz], [px - 0.1, top * 0.6, pz], 0.16, 0.16);
          B.beam('steelWhite', [px - 1.5, 0.4, pz], [px + 0.1, top * 0.6, pz], 0.12, 0.12);
          B.beam('steelWhite', [px + 1.5, 0.4, pz], [px - 0.1, top * 0.6, pz], 0.12, 0.12);
          B.boxB('concrete', 0.9, 0.35, 0.9, px + 2.6, 0, pz); B.boxB('concrete', 0.9, 0.35, 0.9, px - 2.6, 0, pz);
        }
        col.addCircle(px, pz, 0.5, 'coaster-support');
      } else {
        // inner column: set radially inward from the track point, cantilever arm out to the spine
        const dx = px - HELIX_C.x, dz = pz - HELIX_C.z, dl = Math.hypot(dx, dz) || 1;
        const ux = dx / dl, uz = dz / dl;
        const cx = px - ux * HELIX_INNER.setIn, cz = pz - uz * HELIX_INNER.setIn;
        const armY = top - 0.05;   // arm centre (0.26 box → y armY ± 0.13, embedded 0.25 m into the spine tube)
        B.boxB('concrete', 1.3, 0.5, 1.3, cx, 0, cz);
        B.cylB('steelWhite', 0.24, 0.34, armY, cx, 0, cz, { seg: 8 });
        B.cyl('steelRed', 0.42, 0.42, 0.35, cx, Math.max(0.7, armY - 0.2), cz, { seg: 8 });
        B.beam('steelWhite', [cx, armY, cz], [px, armY, pz], 0.26, 0.26);
        if (top > 6.5) {
          // compact radial X-braces: foot pads at r_in ± 1.6 stay inside the loop, clear of the lower turn's
          // own columns/braces (whose inner foot pads reach r ≈ 9.4)
          B.beam('steelWhite', [cx + ux * 1.6, 0.4, cz + uz * 1.6], [cx - ux * 0.1, top * 0.6, cz - uz * 0.1], 0.16, 0.16);
          B.beam('steelWhite', [cx - ux * 1.6, 0.4, cz - uz * 1.6], [cx + ux * 0.1, top * 0.6, cz + uz * 0.1], 0.16, 0.16);
          B.beam('steelWhite', [cx + ux * 0.9, 0.4, cz + uz * 0.9], [cx - ux * 0.1, top * 0.6, cz - uz * 0.1], 0.12, 0.12);
          B.beam('steelWhite', [cx - ux * 0.9, 0.4, cz - uz * 0.9], [cx + ux * 0.1, top * 0.6, cz + uz * 0.1], 0.12, 0.12);
          B.boxB('concrete', 0.8, 0.35, 0.8, cx + ux * 1.6, 0, cz + uz * 1.6); B.boxB('concrete', 0.8, 0.35, 0.8, cx - ux * 1.6, 0, cz - uz * 1.6);
        }
        col.addCircle(cx, cz, 0.5, 'coaster-support');
      }
      nSupports++;
    }
    // --- station, roof, queue ---
    {
      const zc = -36;
      B.boxB('planks', 24.5, 0.32, 2.7, -107, 2.45, -34.35);
      B.boxB('concrete', 24.5, 2.45, 0.4, -107, 0, -33.2);
      // canopy frame: 4 bents × 2 rows of steelDark columns standing on the ground (y 0 → 6.45, the rafter centre line)
      // at z = -30.6 (front, existing colliders) / -38.75 (rear, inside the station collider), carrying one rafter each.
      const FRAME_X = [-117.5, -110, -102.5, -95.5];
      for (const x of FRAME_X) {
        B.boxB('concrete', 0.5, 2.45, 0.5, x, 0, -33.9);
        B.boxB('steelDark', 0.24, 6.45, 0.24, x, 0, -30.6);
        B.boxB('steelDark', 0.24, 6.45, 0.24, x, 0, -38.75);
        col.addCircle(x, -33.9, 0.45, 'station'); col.addCircle(x, -30.6, 0.3, 'station');
      }
      // rafters (0.2 × 0.24, top y 6.57) run z -38.75 → -30.6: each end sits on its column and the front fascia hangs on them
      for (const x of FRAME_X) B.beam('steelDark', [x, 6.45, -38.75], [x, 6.45, -30.6], 0.2, 0.24);
      // gable roof: two roofTeal slopes (thickness 0.16, pitch 0.33 rad) meet at the ridge (z -34.6, top y 8.057)
      // and rest their eaves on the rafter tops (y 6.57); centres are offset 0.026 m off the ridge so the two
      // slabs do not interpenetrate (the 0.3-wide ridge cap covers the seam).
      B.box('roofTeal', 25.5, 0.16, 4.123, -107, 7.314, -36.576, 0, -0.33, 0);
      B.box('roofTeal', 25.5, 0.16, 4.123, -107, 7.314, -32.624, 0, 0.33, 0);
      // ridge cap: underside y 8.01 sits on both slopes (top y 8.057 at the ridge, 8.023 under the cap edges)
      B.box('steelWhite', 25.5, 0.16, 0.3, -107, 8.09, -34.6);
      B.box('stuccoNavy', 23.5, 1.25, 0.22, -107, 6.15, -30.55);
      for (let i = 0; i < 22; i++) { B.sphere('bulbWarm', 0.12, -118 + i * 1.05, 5.42, -30.35, { seg: 5 }); fx.bulbs.push(-118 + i * 1.05, 5.42, -30.35); }
      B.boxB('stuccoCream', 22, 1.4, 0.22, -107, 2.45, -39.0);
      B.boxB('planks', 2.2, 0.38, 2.2, -105, 0, -30.4); // little step box
      // exit stairs at west end (visual)
      for (let i = 0; i < 7; i++) B.boxB('planks', 2.4, 0.36, 0.36, -119.4, 2.2 - i * 0.36, -34.6 + i * 0.34);
      // queue rails + entrance arch
      for (const sx of [-1, 1]) {
        fence(B, col, -104 + sx * 1.6, -31.2, -104 + sx * 1.6, -25.4, { h: 1.0, mat: 'steelWhite' });
        B.boxB('steelRed', 0.34, 4.4, 0.34, -104 + sx * 2.5, 0, -24.8); col.addCircle(-104 + sx * 2.5, -24.8, 0.28, 'arch');
      }
      B.box('steelRed', 5.7, 0.36, 0.36, -104, 4.2, -24.8);
      B.box('stuccoNavy', 5.4, 1.15, 0.2, -104, 4.95, -24.8);
      B.sign('怒海狂涛 · 过山车', { bg: '#1f3556', fg: '#fff6e0', accent: '#ff8a5c', sub: 'COASTER' }, 4.4, 1.1, -104, 4.95, -24.68, 0);
      col.addBox(-107, -35.6, 12.3, 3.6, 0, 'station');
    }
    // --- train template ---
    const carProto = (() => {
      const gb = new GeoBuilder({ ...M, _body: M.steelRed, _trim: M.steelYellow }, atlas);
      gb.box('steelDark', 1.55, 0.24, 4.1, 0, 0.3, 0);
      gb.box('_body', 1.6, 0.62, 3.7, 0, 0.72, -0.1);
      gb.sphere('_body', 0.8, 0, 0.72, 1.85, { seg: 10, sx: 1.0, sy: 0.55, sz: 1.15 });
      gb.box('_body', 1.66, 0.16, 0.4, 0, 1.06, 1.75);
      gb.box('_trim', 0.16, 0.16, 3.9, 0.82, 0.74, 0); gb.box('_trim', 0.16, 0.16, 3.9, -0.82, 0.74, 0);
      gb.box('steelDark', 1.5, 0.5, 0.16, 0, 0.85, -1.95);
      for (const rz of [-0.5, 0.55]) for (const sx of [-0.4, 0.4]) {
        gb.box('steelNavy', 0.58, 0.14, 0.55, sx, 0.66, rz);
        gb.box('steelNavy', 0.58, 0.78, 0.14, sx, 1.05, rz - 0.34, 0, -0.15);
        gb.box('_trim', 0.38, 0.3, 0.14, sx, 1.52, rz - 0.42, 0, -0.15);
        gb.box('_trim', 0.5, 0.1, 0.5, sx, 0.96, rz + 0.02);
      }
      gb.box('steelDark', 0.9, 0.9, 0.3, 0, 1.0, 1.55);
      for (const wx of [-0.74, 0.74]) for (const wz of [-1.35, 1.35]) gb.cyl('rubber', 0.2, 0.2, 0.16, wx, 0.08, wz, { seg: 10, rz: Math.PI / 2 });
      const grp = new THREE.Group(); gb.finalize(grp);
      return grp;
    })();
    const train = [];
    for (let k = 0; k < 3; k++) { const c = k === 0 ? carProto : carProto.clone(true); c.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(c); train.push(c); }
    const seat = makeSeat(train[0], 0.0, 0.86, 0.58, 0);
    // NPC riders: car 0 back row (2), car 1 all four seats, car 2 front row (2) = 8 companions. The player's seat is
    // the front-row centre of car 0, so those two seats stay empty. Each seat is a child of its car → it follows
    // the exact track motion + banking.
    const coasterMounts = [];
    for (const [carIdx, rz, sxs] of [[0, -0.5, [-0.4, 0.4]], [1, -0.5, [-0.4, 0.4]], [1, 0.55, [-0.4, 0.4]], [2, 0.55, [-0.4, 0.4]]]) {
      for (const sx of sxs) coasterMounts.push({ seat: makeSeat(train[carIdx], sx, 0.86, rz, 0), kind: 'grip' });
    }
    let u = 0, v = 0, riding = false, speedNow = 0;
    const CAR_GAP = 4.9 / L;
    const setCar = (car, uu, lag) => {
      uu = ((uu - lag) % 1 + 1) % 1;
      curve.getPointAt(uu, _p); curve.getTangentAt(uu, _t);
      car.position.set(_p.x, _p.y + 0.12, _p.z);
      car.lookAt(_p.x + _t.x, _p.y + 0.12 + _t.y, _p.z + _t.z);
      curve.getPointAt((uu + 0.006) % 1, _p2); curve.getTangentAt((uu + 0.006) % 1, _t2);
      const ny = _t.z * _t2.x - _t.x * _t2.z; // horizontal curvature proxy
      car.rotateZ(clamp(ny * Math.min(speedNow, 20) * 0.35, -0.42, 0.42));
    };
    const placeTrain = (uu) => { for (let k = 0; k < 3; k++) setCar(train[k], uu, k * CAR_GAP); };
    placeTrain(0);
    const ride = {
      id: 'coaster', name: '怒海狂涛 · 过山车', done: false, seat: null, 
      stat: `轨道总长 ${Math.round(L)}m · 主坡 ${Math.round(yc)}m · 3 节车厢 · 最高约 72km/h`,
      trackLength: L, crestHeight: yc,
      riderMounts: coasterMounts,
      get speedNow() { return speedNow; },   // exposed: audio.js reads it for the coaster rumble
      get excite() { return clamp((speedNow - 5) / 13, 0, 1); },
      board() { u = 0; v = 0; riding = true; this.done = false; speedNow = 0; placeTrain(0); this.seat = seat; return seat; },
      canExit() { return riding; },   // [E] bails out safely to the station
      exit() { riding = false; this.seat = null; return { x: -104, z: -27.6, heading: 0 }; },
      update(dt) {
        if (riding && !this.done) {
          const y = curve.getPointAt(Math.min(u, 0.9999)).y;
          let nv;
          if (u < uLiftStart) nv = Math.min(4.8, v + 3.4 * dt);
          else if (u < uCrest - 0.012) nv = v + (4.8 - v) * Math.min(1, dt * 4);
          else {
            const energy = Math.sqrt(26 + 2 * 9.8 * Math.max(0, yc - y));
            nv = clamp(energy, 5.2, 23.5);
            if (u > 0.95) nv = Math.max(2.8, Math.min(nv, v) - 13 * dt);       // brake run before the station
          }
          if (u > 0.992) nv = Math.max(0, Math.min(nv, v) - 7 * dt);           // final stop at the platform
          v = nv; speedNow = v;
          u = Math.min(0.9998, u + v * dt / L);
          if (v < 0.3 && u > 0.96) this.done = true;                           // rolled to a stop in the station
        } else { speedNow *= 0.9; }
        placeTrain(u);
      },
      camera(pos, look) {
        curve.getPointAt(u, _p); curve.getTangentAt(u, _t);
        pos.set(_p.x - _t.x * 9.0, Math.max(_p.y + 2.2, _p.y - _t.y * 4.5 + 4.2), _p.z - _t.z * 9.0);
        look.set(_p.x + _t.x * 7.0, _p.y + 1.0 + _t.y * 4.0, _p.z + _t.z * 7.0);
      },
    };
    rides.coaster = ride;
    // ring around the station gate covers the whole 24.6 m station frontage (queue rails / east & west ends) and the
    // area behind the station; the gate corridor anchor stays the navigation target.
    inter.push({ id: 'coaster', name: ride.name, prompt: '登上过山车发车', x: -104, z: -28.4, r: 3.0, y: 0, iy: 2.2, pri: 1, ring: { x: -104, z: -28.4, r: 13.0 } });
    fac.push({ id: 'coaster', name: ride.name, en: 'Raging Tide Coaster', desc: `轨道总长 ${Math.round(L)}m 的钢制过山车：26m 提升坡、俯冲、连续驼峰与 1.75 圈螺旋俯冲。`, x: -104, z: -28.4, icon: 'coaster', kind: 'ride', r: 15 });
  }

  // =====================================================================
  // 3. DROP TOWER  "海天极速"  — 40 m tall, 38 m free-fall
  // =====================================================================
  {
    const TX = -108, TZ = 48, TOP = 38.4;
    B.boxB('concrete', 8.4, 0.5, 8.4, TX, 0, TZ);
    B.boxB('stuccoNavy', 8.8, 0.25, 8.8, TX, 0, TZ);
    for (const sx of [-1.1, 1.1]) for (const sz of [-1.1, 1.1]) {
      B.boxB('steelWhite', 0.3, TOP, 0.3, TX + sx, 0.5, TZ + sz);
      B.cyl('steelCoral', 0.34, 0.34, 0.5, TX + sx, 1.2, TZ + sz, { seg: 6 });
      col.addCircle(TX + sx, TZ + sz, 0.4, 'tower');
    }
    const L1 = 3.4;
    for (let y = 0.5, k = 0; y < TOP - 1; y += L1, k++) {
      const ph = k % 2;
      for (const s of [-1.1, 1.1]) {
        B.beam('steelCoral', [TX + s, y, TZ - 1.1], [TX - s, y + L1, TZ - 1.1], 0.11, 0.11);
        B.beam('steelCoral', [TX + s, y, TZ + 1.1], [TX - s, y + L1, TZ + 1.1], 0.11, 0.11);
        B.beam('steelCoral', [TX - 1.1, y, TZ + s], [TX - 1.1, y + L1, TZ - s], 0.11, 0.11);
        B.beam('steelCoral', [TX + 1.1, y, TZ + s], [TX + 1.1, y + L1, TZ - s], 0.11, 0.11);
      }
      B.box('steelWhite', 2.6, 0.14, 0.14, TX, y + L1, TZ - 1.1); B.box('steelWhite', 2.6, 0.14, 0.14, TX, y + L1, TZ + 1.1);
      B.box('steelWhite', 0.14, 0.14, 2.6, TX - 1.1, y + L1, TZ); B.box('steelWhite', 0.14, 0.14, 2.6, TX + 1.1, y + L1, TZ);
    }
    // elevator rails & top machinery cap
    B.box('steelDark', 0.12, TOP + 1, 0.12, TX - 1.6, 0.5, TZ); B.box('steelDark', 0.12, TOP + 1, 0.12, TX + 1.6, 0.5, TZ);
    B.box('steelCoral', 4.6, 1.2, 4.6, TX, TOP + 1.0, TZ);
    B.box('steelNavy', 4.9, 0.3, 4.9, TX, TOP + 0.45, TZ);
    B.geo('roofRed', new THREE.CylinderGeometry(0.05, 1.0, 1.0, 4, 1), TX, TOP + 2.4, TZ, 0, Math.PI / 4, 0, 3.4, 1.4, 3.4);
    B.cylB('brass', 0.06, 0.1, 1.3, TX, TOP + 2.9, TZ, { seg: 6 }); B.sphere('brass', 0.22, TX, TOP + 4.3, TZ, { seg: 8 });
    B.box('stuccoNavy', 3.4, 1.1, 0.2, TX, 34.6, TZ + 1.9);
    B.sign('海天极速', { bg: '#1f3556', fg: '#fff6e0', accent: '#ff8a5c', sub: 'SKY DROP · 40m' }, 3.3, 1.05, TX, 34.6, TZ + 2.02, 0);
    for (let i = 0; i < 18; i++) { const y = 4 + i * 1.95; B.sphere('bulbWarm', 0.11, TX + 1.42, y, TZ + 1.3, { seg: 5 }); fx.bulbs.push(TX + 1.42, y, TZ + 1.3); }
    // fence with a gap on the south side
    fence(B, col, TX - 6.2, TZ - 6.2, TX + 6.2, TZ - 6.2, { h: 1.05 });
    fence(B, col, TX - 6.2, TZ - 6.2, TX - 6.2, TZ + 6.2, { h: 1.05 });
    fence(B, col, TX + 6.2, TZ - 6.2, TX + 6.2, TZ + 6.2, { h: 1.05 });
    fence(B, col, TX - 6.2, TZ + 6.2, TX - 2.0, TZ + 6.2, { h: 1.05 }); fence(B, col, TX + 2.0, TZ + 6.2, TX + 6.2, TZ + 6.2, { h: 1.05 });
    for (const sx of [-1, 1]) {
      B.boxB('steelCoral', 0.3, 4.2, 0.3, TX + sx * 2.6, 0, TZ + 9.0); col.addCircle(TX + sx * 2.6, TZ + 9.0, 0.26, 'arch');
      fence(B, col, TX + sx * 1.4, TZ + 6.3, TX + sx * 1.4, TZ + 8.6, { h: 1.0, mat: 'steelWhite' });
    }
    B.box('steelCoral', 5.8, 0.34, 0.34, TX, 4.0, TZ + 9.0);
    B.box('stuccoNavy', 5.4, 1.05, 0.2, TX, 4.7, TZ + 9.0);
    B.sign('海天极速 · 跳楼机', { bg: '#1f3556', fg: '#fff6e0', accent: '#ff8a5c', sub: 'SKY DROP · 40m · 按 E 入座' }, 5.3, 1.0, TX, 4.7, TZ + 9.12, 0);
    // carriage
    const car = new THREE.Group(); scene.add(car);
    {
      const gb = new GeoBuilder(M, atlas);
      // collar frame (open square around the tower)
      for (const s of [-1, 1]) {
        gb.box('steelYellow', 5.0, 0.5, 0.4, 0, 0, s * 2.05); gb.box('steelYellow', 0.4, 0.5, 4.5, s * 2.3, 0, 0);
        gb.box('steelDark', 0.3, 0.3, 1.0, s * 1.25, 0, 0, 0, 0, 0.6);
      }
      gb.cyl('steelDark', 2.4, 2.4, 0.2, 0, 0.3, 0, { seg: 16 });
      for (let i = 0; i < 8; i++) {
        const side = (i / 2) | 0, k = i % 2 ? 1 : -1;
        const a = side * Math.PI / 2, ox = Math.sin(a) * 2.45, oz = Math.cos(a) * 2.45, sx = Math.cos(a), sz = -Math.sin(a);
        gb.pushFrame(ox, 0, oz, a);
        const px = k * 1.25;
        gb.box('steelCoral', 0.95, 0.14, 0.85, px, 0.55, 0.15); // seat
        gb.box('steelCoral', 0.95, 0.95, 0.14, px, 1.02, -0.32, 0, -0.12); // back
        gb.box('steelYellow', 0.5, 0.26, 0.16, px, 1.5, -0.36, 0, -0.12); // headrest
        // lap bar: a slim yellow bar across the thighs (y 0.42 sits just above the seated thighs at 0.18–0.34) on two
        // short brackets down to the seat front. (Was: two 0.5 m posts up to a 0.98 × 0.09 × 0.50 yellow tray at
        // y 1.08 — at shoulder / head height it read as a little table in front of every seat and hid the riders.)
        gb.box('steelYellow', 0.98, 0.08, 0.12, px, 0.42, 0.3);
        gb.box('steelDark', 0.07, 0.22, 0.07, px + 0.44, 0.51, 0.3); gb.box('steelDark', 0.07, 0.22, 0.07, px - 0.44, 0.51, 0.3);
        // (removed) gb.sphere('bulbWarm', 0.09, px, 0.36, 0.6): a 9 cm white lamp ball sat right in front of every
        // seat at crotch height — it read as a white ball between each rider's legs, nothing else used it.
        gb.popFrame();
      }
      gb.finalize(car);
    }
    const seats = [];
    for (let i = 0; i < 8; i++) {
      const side = (i / 2) | 0, k = i % 2 ? 1 : -1, a = side * Math.PI / 2;
      seats.push(makeSeat(car, Math.sin(a) * 2.45 + Math.cos(a) * k * 1.25, 0.64, Math.cos(a) * 2.45 - Math.sin(a) * k * 1.25, a));
    }
    // use the south-facing seat (a = 0) for boarding
    // NPC riders: the other 7 seats of the same car (seats 1..7) always ride along — arms up / screaming at the drop.
    const dropMounts = seats.slice(1).map((s) => ({ seat: s, kind: 'grip' }));
    let t = 0, riding = false;
    const Y0 = 1.05, YTOP = 33.2, YLAND = 4.6, GRAV = 21;
    const T_FALL = 7.3;                                          // free-fall release
    const T_LAND = T_FALL + Math.sqrt(2 * (YTOP - YLAND) / GRAV); // ≈ 8.95 s: the catch at the bottom
    const T_DESC = T_LAND + 0.15, DESC_DUR = 2.4;                 // slow lowering back to the platform
    const SINK = 0.3, SINK_TAU = 0.12;                            // one damped compression (no periodic bounce)
    const smooth = (x) => x * x * (3 - 2 * x);
    let camY = Y0;                                                // camera vertical reference (lags the carriage slightly)
    let dive = 0;                                                 // 0..1 dive factor from fall speed (view tilts down, FOV widens)
    const ride = {
      id: 'drop', name: '海天极速 · 跳楼机', done: false, seat: null,
      stat: '塔高 40m · 提升 32m · 自由落体 1.65s',
      tLand: T_LAND,
      riderMounts: dropMounts,
      get excite() {
        if (t >= 5.2 && t < T_LAND + 0.45) return clamp(0.45 + (t - 5.2) / 1.6, 0, 1);   // hoist hold + free fall + catch
        return t >= 0.9 && t < 5.4 ? 0.3 : 0.1;
      },
      board() { t = 0; riding = true; camY = Y0; dive = 0; this.done = false; this.seat = seats[0]; return seats[0]; },
      canExit() { return riding; },   // [E] bails out safely to the boarding gate
      exit() { riding = false; this.seat = null; return { x: TX, z: TZ + 11.2, heading: 0 }; },
      update(dt) {
        if (riding) t += dt;
        let y = Y0;
        if (t < 0.9) y = Y0;
        else if (t < 5.4) y = Y0 + (YTOP - Y0) * smooth((t - 0.9) / 4.5);
        else if (t < T_FALL) y = YTOP;
        else if (t < T_LAND) { const tt = t - T_FALL; y = YTOP - 0.5 * GRAV * tt * tt; }      // free fall (monotonic)
        else if (t < T_DESC + DESC_DUR) {
          const u = (t - T_LAND) / SINK_TAU;
          const sink = SINK * u * Math.exp(1 - u);                   // 0 → 0.3 m → 0: one single dip, no ringing
          y = YLAND - sink + (Y0 - YLAND) * smooth(clamp((t - T_DESC) / DESC_DUR, 0, 1));
        } else { y = Y0; if (riding) this.done = true; }
        car.position.set(TX, y, TZ); this.tNow = t; this.yNow = y;
        // camera anchor: 1:1 follow of the carriage. A single exponential filter (k=26 → ~1.35 m / 0.04 s of lag at
        // the 35 m/s catch) keeps the dive attached to the seat; on its own it absorbs the landing (the carriage's
        // single damped sink) without oscillation or second-order ringing.
        camY += (y - camY) * (1 - Math.exp(-dt * (t < T_FALL ? 40 : 26)));
        // dive factor from fall speed: 0 at release → 1 just before the catch, fading out over 0.35 s after landing
        let dv = 0;
        if (t >= T_FALL && t < T_LAND) dv = (t - T_FALL) / (T_LAND - T_FALL);
        else if (t >= T_LAND) dv = Math.max(0, 1 - (t - T_LAND) / 0.35);
        dive += (dv * dv - dive) * (1 - Math.exp(-dt * 18));
        this.camY = camY; this.dive = dive;
        this.fallSpeed = t >= T_FALL && t < T_LAND ? GRAV * (t - T_FALL) : 0;
      },
      camera(pos, look) {
        // one rig for the whole ride (no mid-fall cut): a slightly swaying shot from the south gate side
        pos.set(TX + 2.0 + Math.sin(t * 0.22) * 0.5, camY + 1.6 + 0.35 * dive, TZ + 9.0 + Math.cos(t * 0.18) * 0.35);
        look.set(TX, camY + 0.4 - 2.8 * dive, TZ - 1.2 * dive);   // at speed the view tilts down toward the ground rushing up
        if (pos.y < 2.0) pos.y = 2.0;
      },
    };
    rides.drop = ride;
    // ring around the tower centre: the 6.2 m fence has a south gate — walking in through the gate or up to any other
    // fence side kept you > 3.2 m from the old south-gate anchor (no prompt).
    inter.push({ id: 'drop', name: ride.name, prompt: '乘坐跳楼机', x: TX, z: TZ + 8.6, r: 3.2, y: 0, iy: 2.4, pri: 1, ring: { x: TX, z: TZ, r: 10.0 } });
    fac.push({ id: 'drop', name: ride.name, en: 'Sky Drop Tower', desc: '40m 高的钢桁架跳楼机，升至 33m 高空停留后自由落体 1.65 秒，触底一次减震下沉后缓缓降回站台。', x: TX, z: TZ, icon: 'drop', kind: 'ride', r: 16 });
  }

  // =====================================================================
  // 4. PENDULUM  "怒海摆锤"  (ambient, 31 m frame, ±62° swing)
  // =====================================================================
  {
    const PX = -78, PZ = 52, PY = 26, ARM = 22;
    // A-frame planes at z = PZ ± 4.2 (constant, not tapering): the gondola disc (r 3.5) swings through the middle,
    // so every frame member must stay ≥ 3.8 m off the swing axis at z=PZ (the old ±3.2→±1.98 planes cut through the gondola at 12°/27°).
    const FZ = 4.2;
    for (const sz of [-1, 1]) {
      const z = PZ + sz * FZ;
      for (const sx of [-1, 1]) {
        B.beam('steelNavy', [PX + sx * 12.5, 0.3, z], [PX + sx * 1.5, PY, z], 0.6, 0.6);
        B.boxB('concrete', 2.0, 0.5, 2.0, PX + sx * 12.5, 0, z); col.addCircle(PX + sx * 12.5, z, 1.4, 'pend-leg');
      }
      B.beam('steelNavy', [PX - 12.5, 0.4, z], [PX + 12.5, 0.4, z], 0.3, 0.3);
      // tie beam runs leg to leg at y 12.4 (legs are at x = ±7.32 there), and the X braces land on the same nodes
      const LEGX = 12.5 + (1.5 - 12.5) * (12.4 - 0.3) / (26 - 0.3);
      B.beam('steelCoral', [PX - LEGX, 12.4, z], [PX + LEGX, 12.4, z], 0.26, 0.26);
      B.beam('steelWhite', [PX - 11, 0.5, z], [PX + LEGX, 12.4, z], 0.14, 0.14);
      B.beam('steelWhite', [PX + 11, 0.5, z], [PX - LEGX, 12.4, z], 0.14, 0.14);
    }
    for (const sx of [-1, 1]) B.beam('steelNavy', [PX + sx * 1.5, PY, PZ - FZ], [PX + sx * 1.5, PY, PZ + FZ], 0.3, 0.3);
    // fence (gap on the south side)
    fence(B, col, PX - 13.2, PZ - 5.2, PX + 13.2, PZ - 5.2, { h: 1.05 });
    fence(B, col, PX - 13.2, PZ - 5.2, PX - 13.2, PZ + 5.2, { h: 1.05 }); fence(B, col, PX + 13.2, PZ - 5.2, PX + 13.2, PZ + 5.2, { h: 1.05 });
    fence(B, col, PX - 13.2, PZ + 5.2, PX - 2.4, PZ + 5.2, { h: 1.05 }); fence(B, col, PX + 2.4, PZ + 5.2, PX + 13.2, PZ + 5.2, { h: 1.05 });
    for (const sx of [-1, 1]) { B.boxB('steelNavy', 0.34, 5.4, 0.34, PX + sx * 3.0, 0, PZ + 7.6); col.addCircle(PX + sx * 3.0, PZ + 7.6, 0.28, 'arch'); }
    B.box('steelNavy', 6.6, 0.36, 0.36, PX, 5.2, PZ + 7.6);
    B.box('stuccoNavy', 6.2, 1.2, 0.2, PX, 6.0, PZ + 7.6);
    B.sign('怒海摆锤', { bg: '#7a2f4f', fg: '#ffeede', accent: '#ffd98a', sub: 'PENDULUM · 31m' }, 6.1, 1.15, PX, 6.0, PZ + 7.72, 0);
    const arm = new THREE.Group(); arm.position.set(PX, PY, PZ); scene.add(arm);
    {
      const gb = new GeoBuilder(M, atlas);
      for (const sz of [-1.25, 1.25]) {
        gb.box('steelYellow', 0.5, ARM + 1.2, 0.5, 0, -ARM / 2 + 0.3, sz);
        gb.rod('steelDark', -0.3, -ARM * 0.45, sz, -1.2, -ARM, sz, 0.14, 6); gb.rod('steelDark', 0.3, -ARM * 0.45, sz, 1.2, -ARM, sz, 0.14, 6);
      }
      gb.cyl('steelDark', 0.42, 0.42, FZ * 2 + 0.4, 0, 0, 0, { rx: Math.PI / 2, seg: 10 });
      gb.box('steelCoral', 4.6, 0.5, 3.2, 0, 0.3, 0);
      gb.finalize(arm);
    }
    const gond = new THREE.Group(); gond.position.set(0, -ARM, 0); arm.add(gond);
    {
      const gb = new GeoBuilder(M, atlas);
      gb.cyl('steelCoral', 3.5, 3.3, 0.5, 0, 0, 0, { seg: 20 });
      gb.cyl('steelDark', 3.6, 3.6, 0.12, 0, 0.31, 0, { seg: 24, open: true });
      gb.torus('steelDark', 3.55, 0.08, 0, 0.62, 0, { rx: Math.PI / 2, ts: 28, rs: 6 });
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU, cx = Math.cos(a) * 2.75, cz = Math.sin(a) * 2.75;
        gb.pushFrame(cx, 0, cz, Math.atan2(-Math.cos(a), -Math.sin(a)));
        gb.box('steelNavy', 0.9, 0.18, 0.8, 0, 0.6, 0); gb.box('steelNavy', 0.9, 0.9, 0.16, 0, 1.05, -0.36, 0, -0.15);
        gb.box('steelYellow', 0.5, 0.25, 0.16, 0, 1.52, -0.4, 0, -0.15);
        // lap bar: a 0.94 × 0.09 × 0.16 bar across the thighs at y 0.48 (seat top 0.69, knee/thigh at 0.34) held by two
        // short brackets. (Was a 0.94 × 0.10 × 0.50 plate at y 1.06 / z 0.15 — at head height it read as a table over
        // every seat and hid the riders.)
        gb.box('steelYellow', 0.94, 0.09, 0.16, 0, 0.48, 0.27);
        gb.box('steelDark', 0.07, 0.22, 0.07, 0.42, 0.6, 0.27); gb.box('steelDark', 0.07, 0.22, 0.07, -0.42, 0.6, 0.27);
        gb.popFrame();
        gb.rod('steelDark', Math.cos(a) * 2.2, 0.56, Math.sin(a) * 2.2, Math.cos(a) * 3.5, 0.56, Math.sin(a) * 3.5, 0.045, 5);
        gb.sphere('bulbWarm', 0.13, Math.cos(a + 0.26) * 3.5, 0.1, Math.sin(a + 0.26) * 3.5, { seg: 6 });
      }
      gb.finalize(gond);
    }
    const seats = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, sc = Math.cos(a) * 2.75, ss = Math.sin(a) * 2.75;
      seats.push(makeSeat(gond, sc, 0.72, ss, Math.atan2(-sc, -ss)));
    }
    const RIDER_SEAT = 3;                 // the south-facing chair (a = π/2), nearest the gate
    // NPC riders: the other 11 chairs of the gondola (they swing + spin with the arm, arms up + screaming)
    const pendulumMounts = seats.filter((_, i) => i !== RIDER_SEAT).map((s) => ({ seat: s, kind: 'cheer' }));
    const AMBIENT_AMP = 1.08, RIDE_AMP = 1.38, RIDE_LEN = 60;
    let riding = false, riderSeat = -1, rideT = 0, amp = AMBIENT_AMP;
    // arm.rotation.z = amp * sin(t * 0.78): the gondola swings in the x-y plane through (PX, PY, PZ).
    const ride = {
      id: 'pendulum', name: '怒海摆锤', done: false, seat: null,
      stat: 'A 字支架高 31m · 臂长 22m · 摆角 ±62°（乘坐时加大到 ±79°）· 座舱自转',
      get angle() { return arm.rotation.z; },   // exposed for the self-test / debug API
      riderMounts: pendulumMounts,
      get excite() { return clamp(Math.abs(arm.rotation.z) / 1.35, 0, 1) * (riding ? 1 : 0.82); },
      board() { riding = true; riderSeat = RIDER_SEAT; rideT = 0; this.done = false; this.seat = seats[RIDER_SEAT]; return this.seat; },
      canExit() { return riding; },
      exit() { riding = false; riderSeat = -1; this.seat = null; return { x: PX, z: PZ + 7.0, heading: 0 }; },
      update(dt, t) {
        if (riding) { rideT += dt; if (rideT >= RIDE_LEN) this.done = true; }
        amp += ((riding ? RIDE_AMP : AMBIENT_AMP) - amp) * Math.min(1, dt * 0.7);
        arm.rotation.z = amp * Math.sin(t * 0.78);
        gond.rotation.y = t * 1.1;
      },
      camera(pos, look) {
        const th = arm.rotation.z, s = Math.sin(th), c = Math.cos(th);
        const gx = PX + s * ARM, gy = PY - c * ARM;      // gondola centre (arm swings in the x-y plane)
        // Ride camera: mounted on the arm's arc, 4.2 m inside the gondola (R = 17.8 from the pivot) and 6.4 m south of
        // the swing plane. It swings through the same arc as the gondola (y 8.2 → 22.8, x ±17.5) and looks at the
        // gondola: level-ish at the bottom looking down on the seat, outward and downward at the top of the swing.
        // Clearance: A-frame planes at z=PZ+4.2 (±0.3) → camera at z=PZ+6.4 is ≥1.9 m south of them; the gate sign
        // top is y 6.6 at z=PZ+7.6 → camera stays ≥1.6 m above it; lowest camera height is 8.2 m.
        pos.set(PX + s * 17.8, PY - c * 17.8, PZ + 6.4);
        look.set(gx, gy + 0.8, PZ);
      },
    };
    rides.pendulum = ride;
    // box around the 26.4 × 10.4 m fenced swing area (+2.3 m walk-around margin on every side): the old anchor sat
    // at the south gate only, so walking up to the east / west / north fence or through the gate gave no prompt.
    inter.push({ id: 'pendulum', name: ride.name, prompt: '乘坐大摆锤', x: PX, z: PZ + 7.0, r: 3.0, y: 0, iy: 2.2, pri: 1, box: { x: PX, z: PZ, hx: 15.5, hz: 7.5 } });
    fac.push({ id: 'pendulum', name: '怒海摆锤', en: 'Pendulum', desc: '31m 高的 A 字支架大摆锤，以 ±62° 摆角来回呼啸，座舱同时自转；坐上去摆幅会加大到 ±79°。', x: PX, z: PZ, icon: 'pendulum', kind: 'ride', r: 16 });
  }

  // =====================================================================
  // 5. CAROUSEL  "海风旋转木马"  (boardable)
  // =====================================================================
  {
    const CX = -48, CZ = 47, R = 9;
    B.cylB('concrete', 10.2, 10.6, 0.18, CX, 0, CZ, { seg: 36 });
    col.addCircle(CX, CZ, 10.4, 'carousel');
    // entrance arch + sign (south side, at the boarding spot)
    for (const sx of [-1, 1]) { B.boxB('steelCoral', 0.34, 4.4, 0.34, CX + sx * 3.0, 0, CZ + 11.6); col.addCircle(CX + sx * 3.0, CZ + 11.6, 0.28, 'arch'); }
    B.box('steelCoral', 6.4, 0.36, 0.36, CX, 4.2, CZ + 11.6);
    B.box('stuccoNavy', 5.8, 1.3, 0.2, CX, 4.95, CZ + 11.6);
    B.sign('海风旋转木马', { bg: '#1f3556', fg: '#fff6e0', accent: '#ffd98a', sub: 'CAROUSEL · 12 匹彩绘木马' }, 4.8, 1.2, CX, 4.95, CZ + 11.72, 0);
    const car = new THREE.Group(); car.position.set(CX, 0.18, CZ); scene.add(car);
    {
      const gb = new GeoBuilder(M, atlas);
      gb.cyl('planks', R, R, 0.3, 0, 0.15, 0, { seg: 36 });
      gb.cyl('steelCoral', R + 0.05, R + 0.05, 0.22, 0, 0.02, 0, { seg: 36, open: true });
      gb.cyl('stuccoCoral', 1.15, 1.3, 4.3, 0, 2.45, 0, { seg: 20 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; gb.box('glass', 0.75, 1.5, 0.06, Math.cos(a) * 1.2, 2.6, Math.sin(a) * 1.2, -a + Math.PI / 2); gb.box('brass', 0.84, 0.08, 0.1, Math.cos(a) * 1.22, 1.8, Math.sin(a) * 1.22, -a + Math.PI / 2); gb.box('brass', 0.84, 0.08, 0.1, Math.cos(a) * 1.22, 3.4, Math.sin(a) * 1.22, -a + Math.PI / 2); }
      gb.cyl('brass', 1.42, 1.42, 0.22, 0, 4.7, 0, { seg: 20 });
      // canopy: striped cone + valance + bulbs
      gb.cyl('fabricCoral', 0.35, 9.9, 2.5, 0, 6.0, 0, { seg: 28 });
      gb.cyl('fabricCoral', 10.0, 10.0, 0.55, 0, 4.72, 0, { seg: 28, open: true });
      gb.torus('brass', 9.95, 0.09, 0, 5.02, 0, { rx: Math.PI / 2, ts: 32, rs: 6 });
      gb.torus('brass', 9.9, 0.07, 0, 4.42, 0, { rx: Math.PI / 2, ts: 32, rs: 6 });
      gb.cyl('steelCoral', 0.3, 0.5, 0.8, 0, 7.55, 0, { seg: 10 });
      gb.sphere('brass', 0.36, 0, 8.2, 0, { seg: 10 }); gb.cylB('brass', 0.04, 0.07, 1.2, 0, 8.3, 0, { seg: 6 });
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; gb.sphere('bulbWarm', 0.13, Math.cos(a) * 10.02, 4.42, Math.sin(a) * 10.02, { seg: 6 }); }
      for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * TAU; gb.sphere('bulbWarm', 0.1, Math.cos(a) * 10.04, 5.02, Math.sin(a) * 10.04, { seg: 5 }); }
      gb.cyl('steelCoral', 8.8, 8.8, 0.5, 0, 5.35, 0, { seg: 28, open: false, rx: 0 });
      // horses on brass poles
      const hcols = ['steelCoral', 'steelTeal', 'steelYellow', 'steelMint'];
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU, rr = 6.3, hx = Math.cos(a) * rr, hz = Math.sin(a) * rr, hy = 1.25 + (i % 3) * 0.32;
        gb.cyl('brass', 0.05, 0.05, 3.8, hx, 2.3, hz, { seg: 6 });
        gb.pushFrame(hx, hy, hz, -a + Math.PI / 2);
        const c = hcols[i % 4];
        gb.sphere(c, 0.5, 0, 0, 0, { seg: 10, sx: 0.62, sy: 0.62, sz: 1.45 });
        gb.box(c, 0.26, 0.62, 0.3, 0, 0.35, 0.55, 0, -0.45);
        gb.box(c, 0.24, 0.3, 0.56, 0, 0.66, 0.82, 0, 0.25);
        gb.box(c, 0.07, 0.3, 0.07, 0, 0.86, 0.76); gb.box('steelNavy', 0.1, 0.6, 0.14, 0, 0.42, 0.52, 0, -0.5);
        for (const [lx, lz, rot] of [[-0.16, 0.42, 0.5], [0.16, 0.42, 0.5], [-0.16, -0.42, -0.5], [0.16, -0.42, -0.5]]) gb.box(c, 0.09, 0.5, 0.1, lx, -0.42, lz, 0, rot);
        gb.box('fabricCoral', 0.62, 0.08, 0.5, 0, 0.26, -0.05); gb.box('steelYellow', 0.3, 0.2, 0.5, 0, 0.3, -0.55, 0, 0.4);
        gb.popFrame();
      }
      gb.finalize(car);
    }
    const seats = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, rr = 6.3;
      seats.push(makeSeat(car, Math.cos(a) * rr, 1.78, Math.sin(a) * rr, -a + Math.PI / 2));
    }
    // NPC riders: the other 11 horses (seat 0 is the player's). They bob gently in the saddle with the carousel.
    const carouselMounts = seats.slice(1).map((s) => ({ seat: s, kind: 'carousel' }));
    let riding = false, riderSeat = -1, orbit = 0;
    const ride = {
      id: 'carousel', name: '海风旋转木马', done: false, seat: null,
      stat: '直径 18m · 12 匹木马 · 转速 4 rpm',
      riderMounts: carouselMounts,
      get excite() { return 0.2; },
      board() { riding = true; riderSeat = 0; this.done = false; orbit = 0.9; this.seat = seats[0]; return seats[0]; },
      canExit() { return riding; },
      exit() { riding = false; this.seat = null; return { x: CX, z: CZ + 12.2, heading: 0 }; },
      update(dt, t) {
        car.rotation.y = t * 0.42;
        if (riding) orbit += dt * 0.22;
      },
      camera(pos, look) {
        seats[riderSeat].getWorldPosition(_p);
        pos.set(CX + Math.sin(orbit) * 15.5, 5.6, CZ + Math.cos(orbit) * 15.5);
        look.set(_p.x * 0.6 + CX * 0.4, _p.y + 0.6, _p.z * 0.6 + CZ * 0.4);
      },
    };
    rides.carousel = ride;
    // Boarding works from ANY side: the platform is a 10.4 m collider and the player can stand at r≈10.8 all the
    // way round, so the trigger is a ring around the ride centre (r 14.0). The old single south anchor (−48, 58.4)
    // with r 3.2 only reached a ±16° arc — walking up from the east / west / north gave no 旋转木马 prompt at all.
    // `x/z/r` stay the south boarding spot for navigation (carousel_pt) and `pri: 1` makes the ride win over the
    // nearby park bench / the pet dog when both are in reach.
    inter.push({ id: 'carousel', name: ride.name, prompt: '骑上旋转木马', x: CX, z: CZ + 11.4, r: 3.2, y: 0, iy: 2.0, pri: 1, ring: { x: CX, z: CZ, r: 14.0 } });
    fac.push({ id: 'carousel', name: ride.name, en: 'Carousel', desc: '直径 18m 的经典旋转木马，12 匹彩绘木马在珊瑚色条纹顶棚下起伏。', x: CX, z: CZ, icon: 'carousel', kind: 'ride', r: 13 });
  }

  // =====================================================================
  // 6. BUMPER CARS PAVILION at (-102,0) — 25.2 × 16.4 m rink (2.02× the old 17.6 × 11.6), 4 cars
  // =====================================================================
  {
    const PX = -102, PZ = 0;
    const HX = 12.6, HZ = 8.2;      // asphalt half extents → 25.2 × 16.4 m = 413.3 m² (old 204.2 m²)
    const FX = 12.8, FZ = 8.7;      // fence half extents (0.2 m / 0.5 m outside the asphalt, same margin as before)
    const COLX = [-12.2, -4.1, 4.1, 12.2], ROWZ = [-7.8, 7.8];   // roof-post grid: 4 columns × 2 rows (centre bay stays clear for the gate)
    B.boxB('asphalt', HX * 2, 0.1, HZ * 2, PX, 0, PZ);
    B.boxB('paintWhite', HX * 2 + 1.0, 0.12, 0.18, PX, 0.04, PZ - HZ - 0.3); B.boxB('paintWhite', HX * 2 + 1.0, 0.12, 0.18, PX, 0.04, PZ + HZ + 0.3);
    B.boxB('paintWhite', 0.18, 0.12, HZ * 2 + 1.0, PX - HX - 0.3, 0.04, PZ); B.boxB('paintWhite', 0.18, 0.12, HZ * 2 + 1.0, PX + HX + 0.3, 0.04, PZ);
    for (const sx of COLX) for (const sz of ROWZ) { B.boxB('steelDark', 0.24, 4.3, 0.24, PX + sx, 0.1, PZ + sz); col.addCircle(PX + sx, PZ + sz, 0.22, 'pav-post'); }
    for (const sz of ROWZ) B.box('steelDark', FX * 2, 0.24, 0.24, PX, 4.4, PZ + sz);
    for (const sx of [-12.2, -8.15, -4.1, 0, 4.1, 8.15, 12.2]) B.beam('steelDark', [PX + sx, 4.5, PZ - 7.8], [PX + sx, 4.5, PZ + 7.8], 0.16, 0.16);
    B.box('roofSlate', FX * 2 + 1.0, 0.16, 8.9, PX, 4.95, PZ - 4.35, 0, 0.10, 0); B.box('roofSlate', FX * 2 + 1.0, 0.16, 8.9, PX, 4.95, PZ + 4.35, 0, -0.10, 0);
    B.box('steelWhite', FX * 2 + 1.2, 0.2, 0.3, PX, 5.6, PZ);
    B.box('fabricTeal', FX * 2 + 0.8, 0.7, 0.06, PX, 4.70, PZ + 8.25); B.box('fabricTeal', 0.06, 0.7, FZ * 2 - 0.8, PX + FX - 0.25, 4.70, PZ);
    B.box('stuccoNavy', 8.5, 1.4, 0.22, PX, 5.95, PZ + 8.30);
    B.sign('碰碰车', { bg: '#1f3556', fg: '#fff6e0', accent: '#3fe0ff', sub: 'BUMPER CARS · 海风湾电玩馆' }, 8.4, 1.32, PX, 5.95, PZ + 8.42, 0);
    for (let i = 0; i < 16; i++) { B.sphere('bulbWarm', 0.11, PX - 8.2 + i * 1.09, 4.82, PZ + 8.36, { seg: 5 }); fx.bulbs.push(PX - 8.2 + i * 1.09, 4.82, PZ + 8.36); }
    fence(B, col, PX - FX, PZ + FZ, PX - 2.4, PZ + FZ, { h: 1.0, mat: 'steelYellow' }); fence(B, col, PX + 2.4, PZ + FZ, PX + FX, PZ + FZ, { h: 1.0, mat: 'steelYellow' });
    fence(B, col, PX - FX, PZ - FZ, PX + FX, PZ - FZ, { h: 1.0, mat: 'steelYellow' });
    fence(B, col, PX - FX, PZ - FZ, PX - FX, PZ + FZ, { h: 1.0, mat: 'steelYellow' }); fence(B, col, PX + FX, PZ - FZ, PX + FX, PZ + FZ, { h: 1.0, mat: 'steelYellow' });
    const cols = ['steelCoral', 'steelTeal', 'steelYellow', 'steelMint'];
    const N_CARS = 4;                               // 1 player car (cars[0]) + 3 NPC cars
    const cars = [];
    for (let i = 0; i < N_CARS; i++) {
      const c = new THREE.Group();
      const gb = new GeoBuilder({ ...M, _b: M[cols[i]] }, atlas);
      gb.sphere('_b', 0.95, 0, 0.52, 0, { seg: 12, sx: 1.0, sy: 0.55, sz: 1.25 });
      gb.cyl('rubber', 0.98, 0.98, 0.3, 0, 0.24, 0, { seg: 14 });
      gb.box('steelDark', 0.7, 0.36, 0.5, 0, 0.85, -0.18); gb.sphere('steelDark', 0.24, 0, 1.2, 0, { seg: 8 });
      gb.sphere('steelYellow', 0.1, 0.45, 0.9, 0.6, { seg: 6 }); gb.sphere('steelYellow', 0.1, -0.45, 0.9, 0.6, { seg: 6 });
      gb.finalize(c);
      scene.add(c); cars.push(c);
    }
    const seat = makeSeat(cars[0], 0, 1.04, -0.16, 0);
    // NPC drivers: the three patrol cars always have a driver; car 0 carries one too until the player boards it.
    const bumperMounts = cars.map((c, i) => ({ seat: makeSeat(c, 0, 1.04, -0.16, 0), kind: 'drive', hidden: i === 0 ? () => riding : null }));
    const RIDE_LEN = 25;
    // rink is 25.2 × 16.4 m (x ±12.6, z ±8.2); the car footprint (r ≈ 1.25) stays inside the white line and clear of the fence
    const BX = HX - 1.35, BZ = HZ - 1.45;                          // 11.25 × 6.75 m of car-centre travel
    const CAR_R = 1.0, POST_R = 0.22, POST_CLEAR = CAR_R + POST_R;   // car-car contact = 2·CAR_R
    const POSTS = [];
    for (const sx of COLX) for (const sz of ROWZ) POSTS.push([PX + sx, PZ + sz]);
    const vel = new THREE.Vector2(0, 0);            // player-car velocity (x, z) in m/s — the car MOVES along this vector
    let hdg = Math.PI;                              // player-car heading ry (forward = (sin hdg, cos hdg)); starts facing north
    let riding = false, rideT = 0, bumpCount = 0, bumpCooldown = 0, stun = 0, alignT = 0;
    rides.bumper = {
      id: 'bumper', name: '碰碰车', done: false, seat: null,
      stat: '电玩馆大棚 25.2 × 16.4m · 4 辆碰碰车（1 玩家 + 3 NPC）· 约 25 秒',
      riderMounts: bumperMounts,
      get excite() { return riding ? 0.45 : 0.25; },
      bumpCount: 0,
      get cars() { return cars; },   // exposed for the self-test / debug API
      get speed() { return +(vel.x * Math.sin(hdg) + vel.y * Math.cos(hdg)).toFixed(3); },   // signed speed along the nose
      get vel() { return { x: +vel.x.toFixed(3), z: +vel.y.toFixed(3) }; },
      get heading() { return +hdg.toFixed(4); },
      // debug / self-test hook: place the player car with an explicit velocity (gameplay never calls this)
      debugSet(x, z, heading, vx, vz) { cars[0].position.set(x, 0.12, z); hdg = heading; vel.set(vx, vz); stun = 0; alignT = 0; },
      board() {
        riding = true; rideT = 0; vel.set(0, 0); hdg = Math.PI; bumpCount = 0; bumpCooldown = 0; stun = 0; alignT = 0;
        this.bumpCount = 0; this.done = false; this.seat = seat;
        cars[0].position.set(PX, 0.12, PZ);          // start mid-rink, nose pointing north (NPC loops stay ≥ 2.3 m from the centre → no spawn overlap)
        cars[0].rotation.y = hdg;
        return seat;
      },
      canExit() { return riding; },
      exit() { riding = false; this.seat = null; return { x: PX, z: PZ + FZ + 2.4, heading: 0 }; },   // 2.4 m south of the gate (z = 11.1)
      update(dt, t, inp) {
        if (bumpCooldown > 0) bumpCooldown -= dt;
        if (riding) {
          rideT += dt; if (rideT >= RIDE_LEN) this.done = true;
          const I = inp || {};
          // keyboard W/S or joystick up/down = throttle; A/D, arrows or joystick left/right = steering
          // (heading ry: forward = (sin ry, cos ry) in x/z; a LEFT turn increases ry — so A / joystick-left is +)
          const thr = (I.f ? 1 : 0) - (I.b ? 1 : 0) + (I.mf !== undefined ? clamp(I.mf, -1, 1) : 0);
          const st = (I.l ? 1 : 0) - (I.r ? 1 : 0) - (I.ms !== undefined ? clamp(I.ms, -1, 1) : 0);
          let throttle = clamp(thr, -1, 1);
          const steering = clamp(st, -1, 1);
          const MAX_F = 5.4, MAX_B = 3.0, ACC = 7.5, BRAKE = 9.0, DRAG = 2.4, TURN = 2.0;
          const GRIP = 6.0;         // lateral velocity decay (1/s): arcade grip, a glancing hit still slides along the wall
          const REST = 0.45;        // wall / post restitution on the normal component (tangent is kept)
          const REST_NPC = 0.55;    // car-to-car restitution along the centre-to-centre normal
          const ALIGN = 12.0;       // rad/s: the nose turns smoothly toward the velocity after a bounce (never a snap)
          // short control lock after an impact: holding W must not instantly drive back into the wall and chatter
          if (stun > 0) { stun -= dt; throttle = 0; }
          if (alignT > 0) alignT -= dt;
          // velocity vector in the heading frame: throttle / brake along the nose, drag, lateral grip, steering
          let fx = Math.sin(hdg), fz = Math.cos(hdg);
          let vF = vel.x * fx + vel.y * fz;
          let vS = vel.x * fz - vel.y * fx;
          if (throttle > 0.05) vF += (vF < 0 ? BRAKE : ACC) * throttle * dt;
          else if (throttle < -0.05) vF += (vF > 0 ? BRAKE : ACC * 0.8) * throttle * dt;
          else vF -= vF * Math.min(1, DRAG * dt);
          vF = clamp(vF, -MAX_B, MAX_F);
          vS -= vS * Math.min(1, GRIP * dt);
          // steering only bites while rolling; reversing flips the turn like a real car
          hdg += steering * TURN * clamp(Math.abs(vF) / 2.2, 0, 1) * Math.sign(vF) * dt;
          fx = Math.sin(hdg); fz = Math.cos(hdg);
          vel.set(fx * vF + fz * vS, fz * vF - fx * vS);
          // after a bounce the car travels along its reflected velocity while the nose swings toward that direction at a
          // capped rate (ALIGN) — the position always follows the velocity vector, so the body never teleports/flips
          if (alignT > 0 && vel.length() > 0.35) {
            let d = Math.atan2(vel.x, vel.y) - hdg;
            d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;
            hdg += clamp(d, -ALIGN * dt, ALIGN * dt);
          }
          if (hdg > Math.PI) hdg -= TAU; else if (hdg < -Math.PI) hdg += TAU;
          let x = cars[0].position.x + vel.x * dt, z = cars[0].position.z + vel.y * dt;
          let impact = 0;
          // rink walls: mirror ONLY the normal component, v' = v - (1+e)(v·n)n → the tangent keeps sliding along the wall
          if (x < PX - BX) { x = PX - BX; if (vel.x < 0) { impact = Math.max(impact, -vel.x); vel.x = -vel.x * REST; } }
          if (x > PX + BX) { x = PX + BX; if (vel.x > 0) { impact = Math.max(impact, vel.x); vel.x = -vel.x * REST; } }
          if (z < PZ - BZ) { z = PZ - BZ; if (vel.y < 0) { impact = Math.max(impact, -vel.y); vel.y = -vel.y * REST; } }
          if (z > PZ + BZ) { z = PZ + BZ; if (vel.y > 0) { impact = Math.max(impact, vel.y); vel.y = -vel.y * REST; } }
          // roof posts on the rink border: normal = post centre → car centre
          for (const p of POSTS) {
            const dx = x - p[0], dz = z - p[1], d = Math.hypot(dx, dz);
            if (d > 1e-4 && d < POST_CLEAR) {
              const nx = dx / d, nz = dz / d, vn = vel.x * nx + vel.y * nz;
              x = p[0] + nx * POST_CLEAR; z = p[1] + nz * POST_CLEAR;
              if (vn < 0) { impact = Math.max(impact, -vn); vel.x -= (1 + REST) * vn * nx; vel.y -= (1 + REST) * vn * nz; }
            }
          }
          // NPC cars keep their own patrol paths; on contact the player gets an impulse along the centre-to-centre normal
          // computed from the RELATIVE normal speed (so a head-on hit bounces back, a glancing side hit only deflects a little,
          // and being rammed by a moving NPC pushes the player's car too); then the two bodies are pushed apart
          for (let i = 1; i < N_CARS; i++) {
            const dx = x - cars[i].position.x, dz = z - cars[i].position.z, d = Math.hypot(dx, dz), minD = CAR_R * 2;
            if (d > 1e-4 && d < minD) {
              const nx = dx / d, nz = dz / d;
              const om = 0.42 + (i % 3) * 0.12, a = t * om + i * 0.9, rr = 6.4 + (i % 3) * 1.8;
              const nvx = -Math.sin(a) * rr * 1.10 * om, nvz = Math.cos(a + i) * rr * 0.64 * om;   // NPC patrol velocity
              const vn = (vel.x - nvx) * nx + (vel.y - nvz) * nz;
              if (vn < 0) {
                impact = Math.max(impact, -vn);
                const j = (1 + REST_NPC) * (-vn);
                vel.x += j * nx; vel.y += j * nz;
                const sp = vel.length(); if (sp > 7.0) vel.multiplyScalar(7.0 / sp);   // cap: a hard ram never launches the car
              }
              x = clamp(cars[i].position.x + nx * minD, PX - BX, PX + BX);
              z = clamp(cars[i].position.z + nz * minD, PZ - BZ, PZ + BZ);
            }
          }
          if (impact > 0.8 && bumpCooldown <= 0) {
            bumpCooldown = 0.3; bumpCount++; this.bumpCount = bumpCount;
            if (ctx.audio && ctx.audio.bumperHit) ctx.audio.bumperHit();
          }
          if (impact > 0.3) {
            // soft post-hit (scaled by the normal impact speed) + let the nose turn toward the bounced velocity
            stun = Math.max(stun, clamp(impact * 0.07, 0.10, 0.30));
            alignT = Math.max(alignT, 0.45);
          }
          cars[0].position.set(x, 0.12, z);
          cars[0].rotation.y = hdg;
        }
        // NPC cars (and the player car while nobody is riding) cruise on their own loops
        for (let i = riding ? 1 : 0; i < N_CARS; i++) {
          // three nested patrol loops (|x| ≤ 7.0/9.0/11.0 m, |z| ≤ 4.1/5.3/6.4 m, inside BX/BZ) whose closest approach to the
          // rink centre is ≥ 2.3 m (> the 2.0 m car-car contact distance, so the player's centre spawn is never overlapped)
          const a = t * (0.42 + (i % 3) * 0.12) + i * 0.9, rr = 6.4 + (i % 3) * 1.8;
          const x = PX + Math.cos(a) * rr * 1.10, z = PZ + Math.sin(a * 1.0 + i) * rr * 0.64;
          cars[i].position.set(x, 0.12, z);
          cars[i].rotation.y = a * 1.0 + 1.2 + Math.sin(t * 2.1 + i) * 0.6;
        }
      },
      camera(pos, look) {
        const c = cars[0].position, ry = cars[0].rotation.y;
        const fx = Math.sin(ry), fz = Math.cos(ry);
        pos.set(clamp(c.x - fx * 4.2, PX - FX + 1.1, PX + FX - 1.1), 2.9, clamp(c.z - fz * 4.2, PZ - FZ + 1.6, PZ + FZ - 1.6));   // high enough to see over the other cars, low enough to clear the 4.4 m roof beams; stays inside the posts/fence
        look.set(c.x + fx * 1.2, 1.15, c.z + fz * 1.2);
      },
    };
    // ring around the pavilion centre: the 25.6 × 17.4 m fence only opens at the south gate, so the old anchor there
    // was unreachable from every other side (and from inside the gate). 16.0 covers the fence corners (15.84).
    inter.push({ id: 'bumper', name: '碰碰车', prompt: '坐进碰碰车', x: PX, z: PZ + FZ + 0.9, r: 3.2, y: 0, iy: 2.0, pri: 1, ring: { x: PX, z: PZ, r: 16.0 } });
    fac.push({ id: 'bumper', name: '碰碰车', en: 'Bumper Cars', desc: '海风湾电玩馆里 25 × 16m 的碰碰车大棚，4 辆小车在场内碰撞追逐；坐进去后 W/S 前进倒车、A/D 转向（触屏推摇杆），撞车撞墙会反弹，可按 E 随时下车。', x: PX, z: PZ, icon: 'bumper', kind: 'ride', r: 19 });
  }

  // =====================================================================
  // 7. FERRY BOAT  "海风号" — 环岛观光线, boardable from the pier
  // =====================================================================
  {
    // Route (2026-12, 3× sea): the old 275 m / ~1 min loop never left the pier bay — it cut straight across the
    // cruising motorboat's ellipse (gap −3.4 m) and sat 100+ m from three of the four enlarged islands. The new loop is
    // ~1208 m / ~2 min 51 s at 7.8 m/s and stays in open water the whole way: west under the pier, around the south of
    // the east bay, up the outer east lane past 椰风岛 and 海鸥岛, round the lighthouse cape into the north sea, a full
    // circuit of 听潮岛, back along the north shore, down the inner east lane (beach stage to the west, 海鸥岛 to the
    // east) and around the pier head to the dock. Clearances (verified by sampling the arc length, see docs/seabreeze.md):
    // ≥12 m off land, ≥9.8 m off the island rims, ≥8.4 m inside ARENA, ≥4.7 m off every static / cruising prop.
    // Bow points west at the dock, so the loop passes the dock from the east (pier head turn).
    const HOME = [144, 29.0];
    const ROUTE = [
      // dock → south of the cruising motorboat ellipse → south of 椰风岛
      [144, 29.0], [133, 32], [123, 40], [116, 52], [114, 66], [116, 84], [122, 98], [134, 108], [152, 112],
      // around 椰风岛 (south → east), then north up the outer east lane (between the island rims and the ARENA fence)
      [174, 114], [198, 111], [211, 102], [217, 88], [217, 72], [215, 52], [214, 28], [214, 4], [214, -22], [214, -48],
      // 海鸥岛 east side → north of it, round the NE cape past the lighthouse
      [215, -68], [215, -84], [212, -100], [201, -111], [183, -116], [160, -118],
      [140, -125], [124, -132], [108, -139], [96, -144],
      // north sea: south of the lighthouse sailboat + the cruising motorboat ellipse, then the north channel
      [87, -151], [79, -161], [67, -168], [51, -171], [35, -170],
      [22, -163], [12, -153], [2, -144], [-11, -139], [-25, -138], [-40, -139], [-54, -141], [-67, -146], [-79, -155],
      // full circuit of 听潮岛: west → north → east
      [-86, -168], [-83, -180], [-72, -187], [-56, -190], [-38, -190], [-22, -188], [-9, -181], [2, -176],
      // return east: south of the motorboat ellipse and north of the ARENA fence, back to the NE cape
      [16, -180], [34, -186], [56, -186], [76, -179], [92, -168], [106, -156], [120, -146], [136, -140], [150, -129],
      // inner east lane southbound: beach / stage to the west, 海鸥岛 to the east
      [157, -112], [160, -96], [156, -80], [155, -62], [158, -44], [160, -28], [163, -12], [168, 1], [174, 11], [179, 21],
      // around the pier head (between the ferry buoy and the sailboat) → dock from the east
      [179, 31], [173, 38], [166, 40.5], [158, 39], [151, 34],
    ];
    const path = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => V3(x, 0, z)), true, 'centripetal');
    path.arcLengthDivisions = 2400; path.updateArcLengths();
    const L = path.getLength();
    const VMAX = 7.8, ACC = 1.2, DEC = 0.95;                 // m/s, m/s² (ramp up / brake into the dock)
    const duration = Math.round(L / VMAX + 15.1);            // 170 s (simulated 169.9 s)
    const durTxt = `${Math.floor(duration / 60)} 分 ${String(duration % 60).padStart(2, '0')} 秒`;
    // dock: floating pontoon + gangway + handrail (static). All numbers come from FERRY_DOCK (world.js): walkH() reads
    // the same object, so the walkable surface (pier deck → gangway → pontoon) always matches this geometry.
    B.boxB('planks', FERRY_DOCK.px1 - FERRY_DOCK.px0, 0.22, FERRY_DOCK.pz1 - FERRY_DOCK.pz0, (FERRY_DOCK.px0 + FERRY_DOCK.px1) / 2, FERRY_DOCK.py - 0.22, (FERRY_DOCK.pz0 + FERRY_DOCK.pz1) / 2);
    B.boxB('steelDark', 0.3, 0.6, 2.4, 140.2, -0.2, 25.6); B.boxB('steelDark', 0.3, 0.6, 2.4, 147.8, -0.2, 25.6);
    // Gangway: top face runs exactly from the pier deck edge (z 23.2, y 1.33) onto the pontoon deck (z 24.95, y 0.64).
    // The handrail is two side railings following the same slope: a post standing ON the ramp at each end + a top rail
    // and a mid rail parallel to the deck, both on the ramp edges (never across the walkway). (Old numbers were laid out
    // for a different ramp placement: the low-end "goal post" hovered 0.25-0.9 m above the ramp, its posts stopped in
    // mid-air over the pontoon, and the diagonals pierced the plank surface.)
    {
      const { x: X, halfW, gz0: Z0, gy0: Y0, gz1: Z1, gy1: Y1 } = FERRY_DOCK;
      const W = halfW * 2, T = 0.08;
      const dz = Z1 - Z0, dy = Y1 - Y0, len = Math.hypot(dz, dy), ang = Math.atan2(-dy, dz);   // rx > 0: +z end down
      const yAt = (z) => Y0 + dy * (z - Z0) / dz;                                             // ramp top surface height at z
      B.box('planks', W, T, len, X, (Y0 + Y1) / 2 - Math.cos(ang) * T / 2, (Z0 + Z1) / 2 - Math.sin(ang) * T / 2, 0, ang, 0);
      const H = 0.95, zA = Z0 + 0.14, zB = Z1 - 0.14;                                         // posts stand on the ramp, 14 cm in from each end
      for (const sx of [-1, 1]) {
        const x = X + sx * (halfW - 0.08);                                                    // 143.28 / 144.72 - just inside the plank edges
        for (const z of [zA, zB]) B.rod('steelWhite', x, yAt(z) - 0.03, z, x, yAt(z) + H, z, 0.035, 6);
        for (const hh of [H, H * 0.52]) B.rod('steelWhite', x, yAt(zA) + hh, zA, x, yAt(zB) + hh, zB, 0.035, 6);
      }
    }
    for (const sx of [-4.2, 4.2]) { B.cylB('steelDark', 0.16, 0.2, 1.5, 144 + sx, 0.4, 25.9, { seg: 8 }); B.cyl('steelDark', 0.3, 0.3, 0.14, 144 + sx, 1.9, 25.9, { seg: 10 }); }
    B.pushFrame(146.5, 1.33, 17.6, 0);
    B.boxB('steelTeal', 0.14, 2.6, 0.14, -1.4, 0, 0); B.boxB('steelTeal', 0.14, 2.6, 0.14, 1.4, 0, 0);
    B.box('steelTeal', 3.2, 0.16, 0.16, 0, 2.7, 0); B.box('stuccoNavy', 3.0, 1.0, 0.12, 0, 3.25, 0);
    B.sign('海风号 · 摆渡船', { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: 'FERRY · 按 E 登船' }, 3.0, 0.96, 0, 3.25, 0.07, 0);
    B.sign('海风号 · 摆渡船', { bg: '#1f8a86', fg: '#fff6e0', accent: '#ffd98a', sub: 'FERRY · 环岛观光线' }, 3.0, 0.96, 0, 3.25, -0.07, Math.PI);
    B.popFrame();
    col.addCircle(146.5 - 1.4, 17.6, 0.18, 'p'); col.addCircle(146.5 + 1.4, 17.6, 0.18, 'p');
    // boat model
    const boat = new THREE.Group(); scene.add(boat);
    {
      const gb = new GeoBuilder({ ...M, _h: M.steelWhite, _c: M.stuccoCoral, _t: M.steelTeal }, atlas);
      gb.box('_h', 3.6, 1.1, 8.2, 0, 0.15, -0.3);
      gb.sphere('_h', 1.8, 0, 0.15, 3.7, { seg: 14, sx: 1.0, sy: 0.6, sz: 1.5 });
      gb.box('_t', 3.72, 0.2, 8.3, 0, -0.3, -0.3);
      gb.sphere('_t', 1.86, 0, -0.3, 3.7, { seg: 14, sx: 1.0, sy: 0.13, sz: 1.55 });
      gb.box('planks', 3.4, 0.1, 8.0, 0, 0.78, -0.3);
      gb.box('_h', 3.7, 0.14, 0.16, 0, 1.25, -4.4);
      for (const sx of [-1.72, 1.72]) { gb.rod('_h', sx, 1.2, -4.3, sx, 1.2, 2.2, 0.06, 6); gb.sphere('steelCoral', 0.2, sx * 1.04, 0.95, 0.6, { seg: 8 }); }
      gb.rod('_h', -1.72, 1.2, 2.2, 0, 1.2, 4.9, 0.06, 6); gb.rod('_h', 1.72, 1.2, 2.2, 0, 1.2, 4.9, 0.06, 6);
      // canopy on six posts
      for (const sx of [-1.55, 1.55]) for (const sz of [-3.2, -0.6, 2.0]) gb.cylB('_h', 0.055, 0.065, 2.0, sx, 0.83, sz, { seg: 6 });
      gb.box('fabricCoral', 3.9, 0.12, 6.0, 0, 2.9, -0.6);
      gb.box('fabricCoral', 3.9, 0.34, 0.06, 0, 2.7, 2.42); gb.box('fabricCoral', 3.9, 0.34, 0.06, 0, 2.7, -3.62);
      for (let i = 0; i < 12; i++) gb.sphere('bulbWarm', 0.08, -1.65 + i * 0.3, 2.62, 2.46, { seg: 5 });
      // helm cabin at stern
      gb.box('_c', 2.5, 1.7, 1.9, 0, 1.72, -3.25); gb.box('_h', 2.9, 0.14, 2.3, 0, 2.63, -3.25);
      gb.box('glass', 2.1, 0.7, 0.08, 0, 2.1, -2.28); gb.box('glass', 0.08, 0.7, 1.4, 1.27, 2.1, -3.25); gb.box('glass', 0.08, 0.7, 1.4, -1.27, 2.1, -3.25);
      gb.cyl('steelNavy', 0.34, 0.4, 1.5, 0, 3.45, -3.6, { seg: 10 }); gb.cyl('steelYellow', 0.37, 0.37, 0.26, 0, 3.75, -3.6, { seg: 10 });
      gb.cyl('steelDark', 0.2, 0.24, 0.4, 0, 4.35, -3.6, { seg: 8 });
      // benches
      for (const sx of [-1.05, 1.05]) for (const sz of [-1.0, 0.6]) { gb.box('planks', 0.7, 0.09, 1.4, sx, 1.22, sz); gb.box('planks', 0.1, 0.55, 1.4, sx * 1.32, 1.48, sz); gb.box('steelDark', 0.5, 0.42, 0.1, sx, 1.03, sz - 0.6); gb.box('steelDark', 0.5, 0.42, 0.1, sx, 1.03, sz + 0.6); }
      // bow mast + flag
      gb.cylB('_h', 0.04, 0.06, 2.6, 0, 0.83, 3.6, { seg: 6 }); gb.plane('fabricTeal', 1.1, 0.6, 0.57, 3.1, 3.6, 0, 0, 0);
      gb.finalize(boat);
    }
    const seat = makeSeat(boat, 1.0, 1.3, 0.6, 0);
    // NPC passengers: 3 seated on the benches (the player's bench at +x/0.6 stays free) + 2 standing on the bow deck.
    // Seats are children of the boat → they inherit its heading, pitch and roll.
    const ferryMounts = [
      { seat: makeSeat(boat, -1.05, 1.3, -1.0, 0), kind: 'calm' },
      { seat: makeSeat(boat, -1.05, 1.3, 0.6, 0), kind: 'calm' },
      { seat: makeSeat(boat, 1.05, 1.3, -1.0, 0), kind: 'calm' },
      { seat: makeSeat(boat, -0.62, 1.73, 1.95, 0.35), kind: 'rail', stand: true },
      { seat: makeSeat(boat, 0.66, 1.73, 2.05, -0.25), kind: 'rail', stand: true },
    ];
    let u = 0, v = 0, riding = false, speed = 0;
    const place = (uu) => {
      path.getPointAt(uu % 1, _p); path.getTangentAt(uu % 1, _t);
      boat.position.set(_p.x, Math.sin(uu * L * 0.35) * 0.05, _p.z);
      boat.lookAt(_p.x + _t.x, boat.position.y, _p.z + _t.z);
    };
    place(0);
    // back to the berth at HOME (also used when the player steps off mid-route or the loop finishes at the dock)
    const snapHome = () => { u = 0; v = 0; speed = 0; place(0); };
    const ride = {
      id: 'ferry', name: '海风号 · 摆渡船', done: false, seat: null,
      stat: `航线约 ${Math.round(L)}m · 航速 ${VMAX}m/s · 约 ${durTxt} · 途经椰风岛 / 海鸥岛 / 听潮岛`,
      // NPC passengers (BA): seats are children of the boat → they inherit its heading, pitch, roll and the new route
      riderMounts: ferryMounts,
      get excite() { return 0.12; },
      // debug / verification surface: closed Catmull-Rom control points, length, cruise speed and nominal duration
      route: { points: ROUTE, home: HOME, closed: true, length: +L.toFixed(1), vmax: VMAX, duration },
      boatPos() { return boat.position; },
      board() { u = 0; v = 0; riding = true; speed = 0; this.done = false; this.seat = seat; place(0); return seat; },
      canExit() { return riding; },   // [E] returns to the pier dock at any time (even mid-route)
      exit() { riding = false; this.seat = null; snapHome(); return { x: 144, z: 20, heading: 0 }; },
      // progress sample (0..1 along the loop, metres travelled, speed, world position / heading)
      progress() {
        path.getPointAt(u % 1, _p); path.getTangentAt(u % 1, _t);
        return {
          riding, done: !!this.done, u: +u.toFixed(4), dist: +(u * L).toFixed(1), length: +L.toFixed(1),
          speed: +speed.toFixed(2), x: +_p.x.toFixed(2), z: +_p.z.toFixed(2), heading: +Math.atan2(_t.x, _t.z).toFixed(3),
        };
      },
      // test hook only: jump to a normalised position on the loop (the game logic never calls it)
      debugSet(uu) { u = clamp(uu, 0, 0.9999); v = 0; speed = 0; place(u); return this.progress(); },
      update(dt, t) {
        if (riding && !this.done) {
          // distance-based speed profile: ease out of the berth, cruise at VMAX, brake into the dock so the boat comes to
          // rest exactly at HOME. (The old fixed `u > 0.94 → −0.95 m/s²` rule stopped ~50 m short on a 1.2 km route.)
          const dist = u * L, rem = L - dist;
          const vlim = Math.min(VMAX, Math.sqrt(2 * ACC * Math.max(0, dist - 1.5)) + 0.25, Math.sqrt(2 * DEC * Math.max(0, rem - 0.4)) + 0.08);
          v = v < vlim ? Math.min(vlim, v + ACC * 1.15 * dt) : Math.max(vlim, v - DEC * 1.5 * dt);
          speed = v; u += v * dt / L;
          if (u >= 0.9999 || (rem <= 1.0 && v <= 0.06)) { u = 0; v = 0; speed = 0; this.done = true; }   // docked at HOME
        }
        place(u >= 1 ? 0 : u);
        boat.rotateZ(Math.sin(t * 1.15) * 0.035); boat.rotateX(Math.sin(t * 0.9) * 0.018 + (riding ? clamp(speed * 0.006, 0, 0.04) : 0));
      },
      camera(pos, look) {
        path.getPointAt(Math.min(u, 0.9999), _p); path.getTangentAt(Math.min(u, 0.9999), _t);
        pos.set(_p.x - _t.x * 15 + _t.z * 3, 6.4, _p.z - _t.z * 15 - _t.x * 3);
        look.set(_p.x + _t.x * 8, 1.8, _p.z + _t.z * 8);
      },
    };
    rides.ferry = ride;
    inter.push({ id: 'ferry', name: ride.name, prompt: '登上「海风号」出海', x: 144, z: 20, r: 3.4, y: 1.2, iy: 2.0, pri: 1 });
    fac.push({ id: 'ferry', name: ride.name, en: 'Sea Breeze Ferry', desc: `从海风码头出发的环岛观光线：绕过椰风岛与海鸥岛外海、灯塔岬，进北海绕听潮岛一周，再沿北岸与东海岸返回码头，全程约 ${durTxt}（可在航行中随时按互动回到码头）。`, x: 144, z: 20, icon: 'ferry', kind: 'ride', r: 12 });
  }

  // =====================================================================
  // 7b. WATERCRAFT FLEET  "海风摩托艇" (3 jet skis) + "海风帆船 / 海风快艇 / 海风小艇" (one beside each jet ski)
  // Free-roam boats at the east / north / south shores. Every member shares the jet ski driving system (jetski.js);
  // the three new boats each berth right next to one jet ski so the player picks between the two at that shore.
  // =====================================================================
  {
    const JET_DEFS = [
      {
        id: 'jetski', name: '海风摩托艇 · 珊瑚号', en: 'Sea Breeze Jet Ski · Coral', icon: 'jetski', variant: 'jetski',
        x: shoreX(44) + 3.9, z: 44, h: Math.PI / 2, anchor: { x: 106, z: 44 },
        palette: { body: 'steelCoral', accent: 'steelYellow', flash: 'steelTeal', signBg: '#1f3556', flag: 'fabricCoral', ring: 'steelCoral' },
        along: [0, 1], inland: [-1, 0],
        desc: '停在金湾沙滩水线旁的珊瑚红水上摩托：骑上去自己开——W 油门、S 刹车/倒车、A 左转、D 右转，拖动鼠标环视，三面海与四座小岛都能去；按 E 在最近的沙滩或岛岸下艇，再按 E 原地回到艇上。',
      },
      {
        id: 'jetski2', name: '海风摩托艇 · 青浪号', en: 'Sea Breeze Jet Ski · Teal', icon: 'jetski', variant: 'jetski',
        x: 30, z: northShore(30) - 3.8, h: Math.PI, anchor: { x: 30, z: northShore(30) + 4.2 },
        palette: { body: 'steelTeal', accent: 'canvasCream', flash: 'steelCoral', signBg: '#1f8a86', flag: 'fabricTeal', ring: 'steelTeal' },
        along: [1, 0], inland: [0, 1],
        desc: '停在北岸沙滩水线旁的青绿水上摩托（北岸步道尽头往北即到）：操作同上，出门就是北海，正对听潮岛。',
      },
      {
        id: 'jetski3', name: '海风摩托艇 · 金浪号', en: 'Sea Breeze Jet Ski · Gold', icon: 'jetski', variant: 'jetski',
        x: -30, z: southShore(-30) + 3.8, h: 0, anchor: { x: -30, z: southShore(-30) - 4.2 },
        palette: { body: 'steelYellow', accent: 'steelCoral', flash: 'steelNavy', signBg: '#b8482f', flag: 'fabricYellow', ring: 'steelYellow' },
        along: [1, 0], inland: [0, -1],
        desc: '停在南岸沙滩水线旁的芥末黄水上摩托（入口广场往南走到南岸沙滩即到）：操作同上，出门就是南海，正对珊瑚岛。',
      },
    ];
    // The three new rideable boats — one beside each jet ski berth (same shore, ~13 m along the beach):
    //   east  · 金湾沙滩  (next to 珊瑚号) → 海风帆船 · 白帆号   slow & steady, cream mainsail + coral jib
    //   north · 北岸沙滩  (next to 青浪号) → 海风快艇 · 飞鱼号   fastest, bright headlight at night
    //   south · 南岸沙滩  (next to 金浪号) → 海风小艇 · 贝壳号   light wooden runabout
    const BOAT_DEFS = [
      {
        id: 'sailboat', variant: 'sailboat', name: '海风帆船 · 白帆号', en: 'Sea Breeze Sailboat · White Sail', icon: 'sailboat',
        x: shoreX(57) + 4.6, z: 57, h: Math.PI / 2, anchor: { x: shoreX(57) - 1.4, z: 57 },
        seat: [1.22, -1.75], prompt: '乘坐帆船', toastKey: 'sailboat',
        palette: { body: 'steelWhite', accent: 'steelNavy', flash: 'steelCoral', signBg: '#1f3556', flag: 'fabricCoral', ring: 'steelNavy' },
        signTitle: '海风帆船', signSub: 'SAILBOAT · 白帆号 · 升帆出发',
        along: [0, 1], inland: [-1, 0],
        stat: '帆船 · 最高约 25km/h · 稳而慢，白帆 + 珊瑚色前帆',
        desc: '停在金湾沙滩水线旁的帆船（珊瑚号摩托艇旁）：升帆出海，三艘船里最慢但最稳——W 前进、S 减速/倒车、A/D 转舵，松手慢慢滑停；按 E 在最近的沙滩或岛岸下船，再按 E 回到船上；夜里船头的小灯会亮起。',
      },
      {
        id: 'speedboat', variant: 'speedboat', name: '海风快艇 · 飞鱼号', en: 'Sea Breeze Speedboat · Flying Fish', icon: 'speedboat',
        x: 43, z: northShore(43) - 4.4, h: Math.PI, anchor: { x: 43, z: northShore(43) + 4.2 },
        seat: [1.23, -0.78], prompt: '乘坐快艇', toastKey: 'speedboat',
        palette: { body: 'steelNavy', accent: 'steelYellow', flash: 'steelCoral', signBg: '#1f3556', flag: 'fabricYellow', ring: 'steelYellow' },
        signTitle: '海风快艇', signSub: 'SPEEDBOAT · 飞鱼号 · 踩下油门',
        along: [1, 0], inland: [0, 1],
        stat: '快艇 · 最高约 68km/h · 起步最快，夜里艇头灯最亮',
        desc: '停在北岸沙滩水线旁的快艇（青浪号摩托艇旁）：三艘船里最快、起步最猛——W 油门、S 刹车/倒车、A/D 转向，拖出长长的白色尾浪；夜里骑上后艇头大灯才会亮起，照亮前方约 15 m 海面；按 E 在最近的沙滩或岛岸下船，再按 E 回到船上。',
      },
      {
        id: 'dinghy', variant: 'dinghy', name: '海风小艇 · 贝壳号', en: 'Sea Breeze Dinghy · Seashell', icon: 'dinghy',
        x: -43, z: southShore(-43) + 3.9, h: 0, anchor: { x: -43, z: southShore(-43) - 4.2 },
        seat: [1.0, -0.55], prompt: '乘坐小艇', toastKey: 'dinghy',
        palette: { body: 'steelWhite', accent: 'steelMint', flash: 'steelCoral', signBg: '#1f8a86', flag: 'fabricTeal', ring: 'steelMint' },
        signTitle: '海风小艇', signSub: 'DINGHY · 贝壳号 · 慢慢出海',
        along: [1, 0], inland: [0, -1],
        stat: '小艇 · 最高约 32km/h · 木质小船，轻巧好开',
        desc: '停在南岸沙滩水线旁的木壳小艇（金浪号摩托艇旁）：轻巧好开、速度适中——W/S 前进与倒车、A/D 转向，适合贴着岸边慢慢逛；按 E 在最近的沙滩或岛岸下船，再按 E 回到船上；夜里船头小灯会亮起。',
      },
    ];
    const ALL_DEFS = [...JET_DEFS, ...BOAT_DEFS];
    const fleet = [];      // the 3 jet skis (rides.jetskiFleet, unchanged)
    const waterFleet = []; // all 6 rideable watercraft (rides.waterFleet)
    for (const def of ALL_DEFS) {
      const a = def.anchor;
      const itAnchor = { id: def.id, name: def.name, prompt: def.prompt || '骑上摩托艇', x: a.x, z: a.z, r: 6.4, y: Math.max(0, walkH(a.x, a.z)), iy: 2.0, pri: 1 };
      const craft = createJetski(ctx, { ferry: rides.ferry, anchor: itAnchor, def, fleet: waterFleet });
      rides[def.id] = craft;
      waterFleet.push(craft);
      if (def.variant === 'jetski') fleet.push(craft);
      inter.push(itAnchor);
      fac.push({ id: def.id, name: def.name, en: def.en, desc: def.desc, x: a.x, z: a.z, icon: def.icon, kind: 'ride', r: 10 });
    }
    rides.jetskiFleet = fleet;
    rides.waterFleet = waterFleet;
  }

  // =====================================================================
  // 8. Lighthouse lamp room + rotating volumetric beams (night only)
  // =====================================================================
  // The old version was two flat MeshBasicMaterial cones (hard grey sheet, opacity 0.14) + a glowing
  // opaque glassLamp cylinder: it read as a plastic wedge stuck on a white drum. Now:
  //  - lantern room glazing is clear ('lanternGlass', see textures.js) so the core / lens inside is visible
  //  - animated warm-white core + hot filament sphere + glass lens sleeve + 2 additive halo sprites
  //  - 2 opposing beams, each an outer + inner additive cone with a custom shader: soft silhouette
  //    (fresnel-style facing falloff), axial fade, drifting dust streaks — no hard edges
  //  - a radial-gradient light path plane that rides the beam azimuth on the sea surface
  //  - one shared night uniform drives everything; all night-only meshes hide when night ≈ 0 (day = 0 draw calls)
  {
    const lh = fx.lighthouse;                          // lamp centre (≈ y 24.47)
    const radialTex = (inner, mid, outer) => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, inner); g.addColorStop(0.3, mid); g.addColorStop(1, outer);
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const haloTex = radialTex('rgba(255,248,228,1)', 'rgba(255,224,166,0.40)', 'rgba(255,205,130,0)');
    const seaTex = radialTex('rgba(255,232,190,0.85)', 'rgba(255,212,148,0.26)', 'rgba(255,198,118,0)');

    const uBeamTime = { value: 0 };
    const uBeamNight = { value: 0 };
    const BEAM_LEN = 140, TILT = 0.07, BEAM_OMEGA = 0.32;   // 0.32 rad/s → one sweep every ~19.6 s
    const bg = new THREE.Group(); bg.position.set(lh.x, lh.y, lh.z); bg.name = 'lighthouse-rig'; scene.add(bg);

    // --- lamp core / lens inside the clear lantern room ---
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffd48c, emissiveIntensity: 0.25, roughness: 0.12 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 14), coreMat); core.name = 'lighthouse-core'; bg.add(core);
    const hotMat = new THREE.MeshBasicMaterial({ color: 0x7a7468, fog: false });
    const hot = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), hotMat); hot.name = 'lighthouse-hot'; bg.add(hot);
    const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffe2ac, emissiveIntensity: 0.1, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.34, envMapIntensity: 2.0, depthWrite: false });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 2.5, 20, 1, true), lensMat); lens.name = 'lighthouse-lens'; lens.renderOrder = 6; bg.add(lens);

    // --- two additive halo sprites (soft bloom, no hard disc) ---
    const makeHalo = (scale, opacity, order) => {
      const sm = new THREE.SpriteMaterial({ map: haloTex, color: 0xffedc4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const s = new THREE.Sprite(sm); s.scale.setScalar(scale); s.renderOrder = order; s.name = 'lighthouse-halo'; bg.add(s);
      return { s, sm, scale, opacity };
    };
    const halos = [makeHalo(7.5, 0.9, 9), makeHalo(19, 0.42, 8)];

    // --- beam cones: apex at the lamp, opening along local +z ---
    const coneGeo = (r0, r1) => {
      const g = new THREE.CylinderGeometry(r1, r0, BEAM_LEN, 22, 10, true);
      g.translate(0, BEAM_LEN / 2, 0);
      g.rotateX(Math.PI / 2);   // +y → +z: cone runs 0..BEAM_LEN along local +z
      return g;
    };
    const beamMat = (opacity, sharp) => new THREE.ShaderMaterial({
      uniforms: { uTime: uBeamTime, uNight: uBeamNight, uColor: { value: new THREE.Color(1.0, 0.82, 0.54) }, uOpacity: { value: opacity }, uSharp: { value: sharp }, uLen: { value: BEAM_LEN } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: /* glsl */`
        uniform float uLen;
        varying vec3 vNv; varying vec3 vPv; varying float vT; varying float vAng;
        void main() {
          vT = clamp(position.z / uLen, 0.0, 1.0);
          vAng = atan(position.y, position.x);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vPv = mv.xyz;
          vNv = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uTime, uNight, uOpacity, uSharp;
        uniform vec3 uColor;
        varying vec3 vNv; varying vec3 vPv; varying float vT; varying float vAng;
        void main() {
          vec3 V = normalize(-vPv);
          float facing = abs(dot(normalize(vNv), V));            // 1 on the beam axis, 0 at the silhouette
          float edge = pow(smoothstep(0.0, 0.85, facing), uSharp);
          float axial = pow(1.0 - vT, 1.7) * (1.0 - smoothstep(0.86, 1.0, vT)) * smoothstep(0.0, 0.02, vT);
          float streak = 0.86 + 0.14 * sin(vT * 26.0 - uTime * 0.8 + vAng * 3.0 + sin(vAng * 5.0 + uTime * 0.3) * 1.5);
          float a = uOpacity * uNight * edge * axial * streak;
          if (a < 0.001) discard;
          gl_FragColor = vec4(uColor * a, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const beamMats = { outer: beamMat(0.13, 1.4), inner: beamMat(0.18, 2.0) };
    const baseBeamColor = new THREE.Color(1.0, 0.82, 0.54);
    const BEAM_BASE_OP = { outer: 0.13, inner: 0.18 };
    const geoOuter = coneGeo(0.45, 8.5), geoInner = coneGeo(0.3, 2.6);
    const beams = [];
    for (const a of [0, Math.PI]) {
      const pivot = new THREE.Group(); pivot.rotation.y = a; bg.add(pivot);
      for (const [geo, mat, nm] of [[geoOuter, beamMats.outer, 'outer'], [geoInner, beamMats.inner, 'inner']]) {
        const m = new THREE.Mesh(geo, mat);
        m.rotation.x = TILT; m.frustumCulled = false; m.renderOrder = 7; m.name = 'lighthouse-beam-' + nm;
        pivot.add(m); beams.push(m);
      }
    }

    // --- light path on the sea: radial-gradient plane stretched along the beam azimuth ---
    // Shader-masked to the three-sided sea (same coast formula as environment.js ocean) so it never floats over sand.
    const seaGeo = new THREE.PlaneGeometry(26, 125); seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: seaTex }, uColor: { value: new THREE.Color(1.0, 0.86, 0.62) }, uOpacity: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: /* glsl */`
        varying vec2 vUv; varying vec2 vWorldXZ;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform sampler2D uMap; uniform vec3 uColor; uniform float uOpacity;
        varying vec2 vUv; varying vec2 vWorldXZ;
        float shoreX(float z){ return 104.0 + 3.0*sin(z*0.06) + 1.5*sin(z*0.17+0.8); }
        float northShore(float x){ return -121.0 - 2.5*sin(x*0.045) - 1.2*sin(x*0.11+0.4); }
        float southShore(float x){ return 138.0 + 2.5*sin(x*0.04+1.3) + 1.2*sin(x*0.1); }
        void main() {
          float radial = texture2D(uMap, vUv).a;
          float x = vWorldXZ.x, z = vWorldXZ.y;
          float push = 6.0 * max(0.0, -142.0 - x);
          float i = min(shoreX(z) - x, min(z - northShore(x) + push, southShore(x) - z + push));
          float seaMask = smoothstep(0.0, 8.0, -i);
          float a = radial * uOpacity * seaMask;
          if (a < 0.002) discard;
          gl_FragColor = vec4(uColor * a, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const seaPath = new THREE.Mesh(seaGeo, seaMat);
    seaPath.position.set(0, 0.7 - lh.y, 62);   // world y ≈ 0.7 (just over the wave crests), rotating with bg
    seaPath.renderOrder = 6; seaPath.name = 'lighthouse-seapath'; bg.add(seaPath);

    const nightOnly = [...beams, seaPath, ...halos.map((h) => h.s)];
    rides.lighthouseBeam = {
      id: 'lhbeam', group: bg, materials: beamMats, seapath: seaPath, halos,
      // `showLevel / beat / showColor` are written by show.js: 0 / default colour = the base night beam
      showLevel: 0, beat: 0, showColor: new THREE.Color(0xfff0c0), beamSpeed: BEAM_OMEGA,
      get snapshot() {
        return {
          night: +uBeamNight.value.toFixed(3), visible: bg.visible && beams[0].visible,
          beamOpacity: +beamMats.outer.uniforms.uOpacity.value.toFixed(3),
          beamNight: +uBeamNight.value.toFixed(3),
          rotationY: +bg.rotation.y.toFixed(4), omega: BEAM_OMEGA,
          haloOpacity: +halos[0].sm.opacity.toFixed(3), seaOpacity: +seaMat.uniforms.uOpacity.value.toFixed(3),
          coreEmissive: +coreMat.emissiveIntensity.toFixed(3),
        };
      },
      update(dt, t, night) {
        const n = clamp(night, 0, 1), on = n > 0.015;
        uBeamTime.value = t;
        uBeamNight.value = n;
        const sw = this.showLevel || 0;
        this.beamSpeed = BEAM_OMEGA + 0.6 * sw;
        bg.rotation.y += dt * this.beamSpeed;
        const opBoost = 1 + sw * (1.14 + 1.86 * (this.beat || 0));
        for (const k of ['outer', 'inner']) {
          const u = beamMats[k].uniforms;
          u.uColor.value.copy(baseBeamColor).lerp(this.showColor, sw);
          u.uOpacity.value = BEAM_BASE_OP[k] * opBoost;
        }
        if (nightOnly[0].visible !== on) for (const o of nightOnly) o.visible = on;
        // lamp core / lens / halo follow the night blend smoothly (day = dull glass, night = warm white glare)
        coreMat.emissiveIntensity = 0.25 + 5.0 * n;
        hotMat.color.setRGB(0.5 + 3.1 * n, 0.46 + 2.75 * n, 0.4 + 1.85 * n);
        lensMat.emissiveIntensity = 0.1 + 1.1 * n;
        lensMat.opacity = 0.34 + 0.2 * n;
        const breathe = 0.93 + 0.07 * Math.sin(t * 0.9);
        for (const h of halos) h.sm.opacity = h.opacity * n * breathe;
        seaMat.uniforms.uOpacity.value = n * (0.46 + 0.05 * Math.sin(t * 0.8));
      },
    };
  }

  // Always-updated rides (main.js skips the active ride here — it is stepped once by the riding branch instead).
  rides.list = [rides.ferris, rides.coaster, rides.drop, rides.carousel, rides.pendulum, rides.bumper, rides.ferry, ...(rides.waterFleet || rides.jetskiFleet), rides.lighthouseBeam];
  return rides;
}
