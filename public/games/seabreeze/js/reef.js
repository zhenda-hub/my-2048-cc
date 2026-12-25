// Underwater life: static reef dressing merged into the park's GeoBuilder (0 extra draw calls) + dynamic
// fish schools (1 InstancedMesh), swaying seaweed (1 InstancedMesh) and drifting jellyfish (1 InstancedMesh).
// Everything sits in the sea around the east / north / south shores, the pier and the offshore islands.
import * as THREE from '../../vendor/three/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { walkH, shoreX, northShore, southShore, ISLANDS, islandH, islandNorm, isOnPier } from './world.js';
import { waveY } from './sea.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function makeRng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const nearPier = (x, z) => (x > 100 && x < 162 && z > 13.2 && z < 26.8);

export function createReef(ctx) {
  const { B, scene, M } = ctx;
  const rng = makeRng(20241220);
  const pick = (arr) => arr[(rng() * arr.length) | 0];

  // ---------------------------------------------------------------- static reef (merged into B)
  const CORAL_KEYS = ['steelCoral', 'steelYellow', 'steelMint', 'terracotta', 'steelRed', 'neonPink', 'neonCyan'];
  function coral(x, z, scale) {
    const y = walkH(x, z);
    const key = pick(CORAL_KEYS);
    const n = 3 + ((rng() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, r = rng() * 0.28 * scale, h = (0.35 + rng() * 0.8) * scale;
      const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
      const tilt = (rng() - 0.5) * 0.7, tilt2 = (rng() - 0.5) * 0.7;
      B.cyl(key, 0.045 * scale, 0.085 * scale, h, bx + Math.sin(tilt) * h * 0.4, y + h * 0.45, bz + Math.sin(tilt2) * h * 0.4, { rx: tilt2, rz: -tilt, seg: 5 });
      B.sphere(key, 0.075 * scale, bx + Math.sin(tilt) * h * 0.85, y + h * 0.92, bz + Math.sin(tilt2) * h * 0.85, { seg: 6 });
      // a side twig
      if (rng() < 0.6) {
        const h2 = h * 0.5, tx = bx + (rng() - 0.5) * 0.4 * scale;
        B.cyl(key, 0.035 * scale, 0.06 * scale, h2, tx, y + h * 0.55, bz + (rng() - 0.5) * 0.4 * scale, { rx: (rng() - 0.5) * 1.2, rz: (rng() - 0.5) * 1.2, seg: 5 });
      }
    }
  }
  function brainCoral(x, z, scale) {
    const y = walkH(x, z), key = pick(['steelMint', 'terracotta', 'steelYellow', 'steelCoral']);
    B.sphere(key, 0.3 * scale, x, y + 0.12 * scale, z, { seg: 10, sy: 0.62, sx: 1.1, sz: 1.0 });
    B.sphere(key, 0.18 * scale, x + 0.3 * scale, y + 0.09 * scale, z + 0.12 * scale, { seg: 8, sy: 0.62 });
  }
  function anemone(x, z, scale) {
    const y = walkH(x, z), key = pick(['neonPink', 'steelMint', 'steelCoral', 'neonCyan']);
    B.sphere('terracotta', 0.16 * scale, x, y + 0.08 * scale, z, { seg: 8, sy: 0.55 });
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rng() * 0.3, r = 0.11 * scale;
      const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r, h = (0.22 + rng() * 0.18) * scale;
      B.cyl(key, 0.028 * scale, 0.045 * scale, h, tx + Math.cos(a) * 0.05, y + 0.08 * scale + h * 0.45, tz + Math.sin(a) * 0.05, { rx: -Math.sin(a) * 0.45, rz: Math.cos(a) * 0.45, seg: 5 });
      B.sphere(key, 0.032 * scale, tx + Math.cos(a) * (0.05 + h * 0.22), y + 0.08 * scale + h * 0.95, tz + Math.sin(a) * (0.05 + h * 0.22), { seg: 5 });
    }
  }
  function starfish(x, z, scale) {
    const y = walkH(x, z), key = pick(['steelCoral', 'terracotta', 'steelYellow']);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + rng() * 0.4;
      B.sphere(key, 0.12 * scale, x + Math.cos(a) * 0.17 * scale, y + 0.045 * scale, z + Math.sin(a) * 0.17 * scale, { seg: 6, ry: -a, sx: 1.9, sy: 0.32, sz: 0.62 });
    }
    B.sphere(key, 0.09 * scale, x, y + 0.07 * scale, z, { seg: 6, sy: 0.7 });
  }
  function shells(x, z, scale) {
    const y = walkH(x, z);
    for (let i = 0; i < 3; i++) {
      const ox = (rng() - 0.5) * 0.5 * scale, oz = (rng() - 0.5) * 0.5 * scale;
      const key = pick(['canvasCream', 'steelWhite', 'steelMint']);
      B.sphere(key, 0.13 * scale, x + ox, y + 0.055 * scale, z + oz, { seg: 8, sx: 1.15, sy: 0.5, sz: 0.95, ry: rng() * TAU });
      B.sphere('steelCoral', 0.06 * scale, x + ox + 0.04, y + 0.03 * scale, z + oz + 0.03, { seg: 6, sy: 0.7 });
    }
  }
  function clam(x, z, scale) {
    const y = walkH(x, z);
    B.sphere('terracotta', 0.26 * scale, x, y + 0.07 * scale, z, { seg: 10, sy: 0.42, sx: 1.1 });
    B.sphere('canvasCream', 0.22 * scale, x, y + 0.13 * scale, z, { seg: 10, sx: 1.05, sy: 0.3, sz: 1.0 });
    B.sphere('steelMint', 0.11 * scale, x, y + 0.12 * scale, z, { seg: 8, sy: 0.6 });
  }
  function urchin(x, z, scale) {
    const y = walkH(x, z);
    B.sphere('steelNavy', 0.12 * scale, x, y + 0.1 * scale, z, { seg: 7 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, el = (rng() - 0.5) * 0.9;
      B.cyl('steelNavy', 0.012 * scale, 0.02 * scale, 0.3 * scale, x + Math.cos(a) * 0.16 * scale, y + 0.18 * scale + el * 0.12, z + Math.sin(a) * 0.16 * scale, { rx: Math.sin(a) * 1.1, rz: -Math.cos(a) * 1.1, seg: 4 });
    }
  }
  function rocks(x, z, scale) {
    const y = walkH(x, z);
    for (let i = 0; i < 3; i++) {
      const ox = (rng() - 0.5) * 1.4 * scale, oz = (rng() - 0.5) * 1.4 * scale, r = (0.3 + rng() * 0.5) * scale;
      B.geo('rock', new THREE.DodecahedronGeometry(r, 0), x + ox, y + r * 0.35, z + oz, rng() * 3, rng() * 3, rng() * 3, 1, 0.62, 1);
    }
  }
  function reefPatch(x, z, big = 1) {
    if (!(walkH(x, z) < -0.45)) return;
    const r = rng(), s = (0.75 + rng() * 0.7) * big;
    if (r < 0.26) { rocks(x, z, s); coral(x + 0.4, z, s); }
    else if (r < 0.5) coral(x, z, s);
    else if (r < 0.62) brainCoral(x, z, s);
    else if (r < 0.74) anemone(x, z, s);
    else if (r < 0.84) { starfish(x, z, s); shells(x + 0.6, z + 0.3, s); }
    else if (r < 0.92) clam(x, z, s);
    else urchin(x, z, s);
  }
  // scatter reef patches along the east shelf (0.5–3.5 m of water), the north / south shores and beside the pier
  let reefCount = 0;
  const addPatch = (x, z, big = 1) => { if (isOnPier(x, z) || nearPier(x, z)) return; if (walkH(x, z) < -0.45) { reefPatch(x, z, big); reefCount++; } };
  for (let i = 0; i < 46; i++) {
    const z = -102 + rng() * 204, x = shoreX(z) + 5 + rng() * 26;
    addPatch(x, z, 1.1);
  }
  for (let i = 0; i < 46; i++) addPatch(shoreX(-104 + rng() * 208) + 1.5 + rng() * 5, -104 + rng() * 208, 0.8);   // very shallow wading edge
  for (let i = 0; i < 22; i++) { const x = -116 + rng() * 205; addPatch(x, northShore(x) - 3 - rng() * 8, 1); }
  for (let i = 0; i < 22; i++) { const x = -116 + rng() * 205; addPatch(x, southShore(x) + 3 + rng() * 8, 1); }
  for (const [x, z] of [[112, 12.5], [118, 27.5], [126, 13], [134, 27], [142, 12.8], [150, 26.8], [110, 46], [114, 39], [154, 44], [160, 30]]) addPatch(x, z, 1.2);   // pier & jet-ski berth

  // ---------------------------------------------------------------- seaweed (InstancedMesh, sways each frame)
  const BLADES = 220;
  const bladeGeo = (() => {
    const segs = 5, w0 = 0.10, pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, w = w0 * (1 - 0.82 * t);
      pos.push(-w, t, 0, w, t, 0); uv.push(0, t, 1, t);
      if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const kelpMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const kelp = new THREE.InstancedMesh(bladeGeo, kelpMat, BLADES);
  kelp.name = 'seaweed'; kelp.frustumCulled = false; kelp.renderOrder = 0;
  const blades = [];
  {
    const col = new THREE.Color();
    const GREEN = [0x2e9a52, 0x3fae5a, 0x2a8a6a, 0x5a9a3a, 0x1f7a5a];
    let placed = 0, guard = 0;
    while (placed < BLADES && guard++ < 4000) {
      let x, z;
      const zone = rng();
      if (zone < 0.6) { z = -102 + rng() * 204; x = shoreX(z) + 4 + rng() * 24; }
      else if (zone < 0.8) { x = -116 + rng() * 205; z = northShore(x) - 2.5 - rng() * 8; }
      else { x = -116 + rng() * 205; z = southShore(x) + 2.5 + rng() * 8; }
      if (nearPier(x, z) || isOnPier(x, z)) continue;
      const by = walkH(x, z); const depth = -by;
      if (depth < 0.45 || depth > 3.2) continue;
      // grow in clumps: once a valid spot is found, drop a few blades around it
      const nl = 3 + ((rng() * 4) | 0);
      for (let k = 0; k < nl && placed < BLADES; k++) {
        const bx = x + (rng() - 0.5) * 1.6, bz = z + (rng() - 0.5) * 1.6;
        const bby = walkH(bx, bz);
        if (bby > -0.4) continue;
        const d = -bby;
        const h = Math.min(0.7 + rng() * 1.3, Math.max(0.35, d * 0.9));
        blades.push({ x: bx, y: bby - 0.05, z: bz, h, ry: rng() * TAU, ph: rng() * TAU, sp: 0.8 + rng() * 0.7, amp: 0.1 + rng() * 0.1 });
        col.setHex(GREEN[(rng() * GREEN.length) | 0]); kelp.setColorAt(placed, col);
        placed++;
      }
    }
    while (placed < BLADES) { blades.push({ x: 9999, y: -50, z: 9999, h: 0.01, ry: 0, ph: 0, sp: 1, amp: 0 }); col.setHex(0x2e9a52); kelp.setColorAt(placed, col); placed++; }
    kelp.instanceColor.needsUpdate = true;
  }
  scene.add(kelp);
  const _o = new THREE.Object3D();
  function updateKelp(t) {
    for (let i = 0; i < BLADES; i++) {
      const b = blades[i];
      _o.position.set(b.x, b.y, b.z);
      _o.rotation.set(Math.sin(t * b.sp * 0.7 + b.ph) * b.amp * 0.6, b.ry, Math.sin(t * b.sp + b.ph + b.x * 0.15) * b.amp);
      _o.scale.set(1, b.h, 1);
      _o.updateMatrix();
      kelp.setMatrixAt(i, _o.matrix);
    }
    kelp.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- fish schools (one InstancedMesh)
  const FISH_N = 168;
  const fishGeo = (() => {
    const body = new THREE.SphereGeometry(0.085, 7, 5); body.scale(0.6, 0.95, 1.7);
    const tail = new THREE.ConeGeometry(0.082, 0.17, 4); tail.rotateX(-Math.PI / 2); tail.translate(0, 0, -0.21);
    const fin = new THREE.ConeGeometry(0.045, 0.13, 3); fin.rotateX(-Math.PI / 2); fin.scale(1, 0.3, 1); fin.translate(0, 0.08, 0.02);
    const g = mergeGeometries([body, tail, fin], false);
    g.computeVertexNormals(); return g;
  })();
  const fishMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const fishMesh = new THREE.InstancedMesh(fishGeo, fishMat, FISH_N);
  fishMesh.name = 'fish-schools'; fishMesh.frustumCulled = false; fishMesh.renderOrder = 0;
  const fish = [];
  const schools = [];
  {
    // school anchors: [x, z, orbitRx, orbitRz, count, depthBelowSurface]
    const defs = [
      [shoreX(-56) + 12, -56, 4.5, 3.0, 18, 0.85], [shoreX(-8) + 11, -8, 4.0, 3.2, 18, 0.8],
      [shoreX(44) + 13, 44, 5.0, 3.4, 20, 0.9], [shoreX(78) + 10, 78, 4.0, 2.8, 16, 0.75],
      [shoreX(-84) + 9, -84, 3.5, 2.6, 16, 0.7], [122, 14, 5.0, 2.0, 16, 0.85],
      [-42, northShore(-42) - 7, 4.0, 2.2, 16, 0.55], [34, northShore(34) - 7, 4.0, 2.2, 16, 0.55],
      [-18, southShore(-18) + 7, 4.0, 2.2, 16, 0.55], [48, southShore(48) + 7, 4.0, 2.2, 16, 0.55],
      // around the islands in mid water (1.3–1.8 m below the surface, dive depth)
      [ISLANDS[0].x - ISLANDS[0].rx - 4.5, ISLANDS[0].z + 2, 4.0, 3.0, 16, 1.5],
      [ISLANDS[1].x - ISLANDS[1].rx - 4.0, ISLANDS[1].z - 2, 3.6, 2.8, 16, 1.5],
    ];
    const PALETTE = [0xff8a3c, 0xffd24a, 0x4fb8ff, 0x3fe0c0, 0xff6f91, 0xf4f0e0, 0x9a7bff];
    const col = new THREE.Color();
    defs.forEach(([ax, az, rx, rz, count, dep], si) => {
      const sch = { ax, az, rx, rz, ph: si * 1.7, fish: [] };
      const base = PALETTE[si % PALETTE.length];
      for (let i = 0; i < count && fish.length < FISH_N; i++) {
        const f = {
          si, r: 0.5 + rng() * 2.0, w: (0.35 + rng() * 0.6) * (rng() < 0.5 ? 1 : -1), ph: rng() * TAU,
          x: ax, y: -dep, z: az, jy: (rng() - 0.5) * 0.7, size: 0.55 + rng() * 0.75,
          fx: 0, fy: 0, fz: 0, flee: 0, yaw: 0, roll: 0, wob: rng() * TAU, base: dep,
        };
        fish.push(f); sch.fish.push(fish.length - 1);
        col.setHex(rng() < 0.72 ? base : PALETTE[(rng() * PALETTE.length) | 0]);
        fishMesh.setColorAt(fish.length - 1, col);
      }
      schools.push(sch);
    });
    fishMesh.instanceColor.needsUpdate = true;
  }
  scene.add(fishMesh);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

  function updateFish(dt, t, px, py, pz, playerInWater) {
    // school centres wander slowly around their anchors, kept in >= 0.5 m of water
    for (const sc of schools) {
      sc.cx = sc.ax + Math.sin(t * 0.12 + sc.ph) * sc.rx * 0.5;
      sc.cz = sc.az + Math.cos(t * 0.09 + sc.ph * 1.3) * sc.rz * 0.5;
      if (walkH(sc.cx, sc.cz) > -0.5) { sc.cx = sc.ax; sc.cz = sc.az; }
    }
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i], sc = schools[f.si];
      const ang = t * f.w + f.ph;
      let tx = sc.cx + Math.cos(ang) * f.r, tz = sc.cz + Math.sin(ang) * f.r * 0.8;
      // keep the school in water that is deep enough & inside the world
      if (walkH(tx, tz) > -0.45) { tx = sc.cx; tz = sc.cz; }
      const surf = waveY(tx, tz, t);
      let ty = surf - f.base + f.jy * 0.5 + Math.sin(t * 1.1 + f.wob) * 0.12;
      const floorY = walkH(tx, tz) + 0.3;
      if (ty < floorY) ty = floorY;
      if (ty > surf - 0.25) ty = surf - 0.25;
      // flee from the player when they get close (broadcasting / diving into the school)
      const dx = f.x - px, dy = f.y - py, dz = f.z - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 3.6 * 3.6) {
        const d = Math.sqrt(d2) || 1;
        const k = (1 - d / 3.6) * 6.5;
        f.fx += (dx / d) * k * dt * 6; f.fy += (dy / d) * k * dt * 2.5; f.fz += (dz / d) * k * dt * 6;
        f.flee = 0.85;
      }
      // smooth follow of the orbit target + decaying flee impulse
      const kf = Math.min(1, dt * 2.4);
      f.x += (tx - f.x) * kf + f.fx * dt; f.z += (tz - f.z) * kf + f.fz * dt;
      f.y += (ty - f.y) * Math.min(1, dt * 1.8) + f.fy * dt;
      const damp = Math.exp(-2.4 * dt);
      f.fx *= damp; f.fy *= damp; f.fz *= damp;
      f.flee = Math.max(0, f.flee - dt);
      if (walkH(f.x, f.z) > -0.35) { f.x = tx; f.z = tz; }
      const fy2 = walkH(f.x, f.z) + 0.22, sy2 = waveY(f.x, f.z, t) - 0.15;
      if (f.y < fy2) f.y = fy2; if (f.y > sy2) f.y = sy2;
      // heading: along the orbit tangent (or the flee vector while startled)
      const vx = -Math.sin(ang) * f.r * f.w + f.fx * 1.5, vz = Math.cos(ang) * f.r * 0.8 * f.w + f.fz * 1.5;
      if (vx * vx + vz * vz > 1e-4) f.yaw = Math.atan2(vx, vz);
      f.wob += dt * (7 + 5 * Math.abs(f.w));
      f.roll = Math.sin(f.wob) * 0.22;
      // tail wiggle: gentle yaw oscillation (fish geometry is symmetric about x = 0, so roll reads as body flex)
      _e.set(Math.sin(f.wob * 0.5) * 0.12, f.yaw + Math.sin(f.wob) * 0.12, f.roll);
      _q.setFromEuler(_e);
      _v.set(f.x, f.y, f.z); _s.setScalar(f.size);
      _m4.compose(_v, _q, _s);
      fishMesh.setMatrixAt(i, _m4);
    }
    fishMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- jellyfish (one InstancedMesh, translucent, glows at night)
  const JELLY_N = 16;
  const jellyGeo = (() => {
    const bell = new THREE.SphereGeometry(0.26, 10, 6, 0, TAU, 0, Math.PI * 0.55); bell.scale(1, 0.82, 1);
    const parts = [bell];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, tg = new THREE.CylinderGeometry(0.014, 0.006, 0.55, 4); tg.translate(Math.cos(a) * 0.09, -0.42, Math.sin(a) * 0.09);
      parts.push(tg);
    }
    const g = mergeGeometries(parts, false); g.computeVertexNormals(); return g;
  })();
  const jellyMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.4, depthWrite: false, fog: true });
  const jellies = new THREE.InstancedMesh(jellyGeo, jellyMat, JELLY_N);
  jellies.name = 'jellyfish'; jellies.frustumCulled = false; jellies.renderOrder = 0;
  const jelly = [];
  const jSpots = [
    [ISLANDS[0].x - ISLANDS[0].rx - 7, ISLANDS[0].z - 4], [ISLANDS[0].x - ISLANDS[0].rx - 10, ISLANDS[0].z + 6],
    [ISLANDS[1].x - ISLANDS[1].rx - 6, ISLANDS[1].z + 3], [ISLANDS[2].x + 12, ISLANDS[2].z + 8], [ISLANDS[3].x - 12, ISLANDS[3].z - 8],
    [shoreX(-30) + 26, -30], [shoreX(20) + 30, 20], [shoreX(60) + 24, 60], [shoreX(-70) + 22, -70],
    [148, 36], [166, 22], [-50, northShore(-50) - 18], [38, northShore(38) - 17], [-34, southShore(-34) + 17], [54, southShore(54) + 16], [130, 60],
  ];
  for (let i = 0; i < JELLY_N; i++) {
    const [x, z] = jSpots[i % jSpots.length];
    jelly.push({ x, z, ph: i * 1.9, dx: (rng() - 0.5) * 0.18, dz: (rng() - 0.5) * 0.18, dep: 1.1 + rng() * 1.5, sc: 0.7 + rng() * 0.8 });
  }
  scene.add(jellies);
  function updateJelly(dt, t, night) {
    for (let i = 0; i < JELLY_N; i++) {
      const j = jelly[i];
      const x = j.x + Math.sin(t * 0.08 + j.ph) * 2.2 + j.dx * Math.sin(t * 0.2 + j.ph), z = j.z + Math.cos(t * 0.06 + j.ph * 1.4) * 2.2 + j.dz * Math.cos(t * 0.17);
      const surf = waveY(x, z, t);
      const y = clamp(surf - j.dep + Math.sin(t * 0.7 + j.ph) * 0.3, walkH(x, z) + 0.45, surf - 0.55);
      const pulse = Math.sin(t * 1.7 + j.ph);
      _e.set(Math.sin(t * 0.6 + j.ph) * 0.12, j.ph, Math.cos(t * 0.5 + j.ph) * 0.1);
      _q.setFromEuler(_e);
      _v.set(x, y, z); _s.set(j.sc * (1 + 0.12 * pulse), j.sc * (1 - 0.1 * pulse), j.sc * (1 + 0.12 * pulse));
      _m4.compose(_v, _q, _s);
      jellies.setMatrixAt(i, _m4);
    }
    jellies.instanceMatrix.needsUpdate = true;
    jellyMat.opacity = 0.3 + 0.06 * Math.sin(t * 1.3) + 0.42 * night;
    jellyMat.color.setRGB(0.72 + 0.0 * night, 0.9 - 0.05 * night, 1.0 - 0.15 * night);
    if (night > 0.4) jellyMat.color.multiplyScalar(1 + 0.35 * night);
  }

  function update(dt, t, night, player) {
    updateKelp(t);
    const inWater = !!(player && player.swimming);
    const px = player ? player.pos.x : 9999, py = player ? player.pos.y : 9999, pz = player ? player.pos.z : 9999;
    updateFish(dt, t, px, py, pz, inWater);
    updateJelly(dt, t, night || 0);
  }

  return {
    update,
    get counts() { return { reefPatches: reefCount, fish: fish.length, schools: schools.length, seaweed: BLADES, jellyfish: JELLY_N }; },
    get fish() { return fish; },
    get schools() { return schools; },
    jelly,
    meshes: { fishMesh, kelp, jellies },
  };
}
