// Instanced visitor crowd (~80 NPCs): walking loops, ping-pong lanes and queue standers.
// Six InstancedMeshes (legs, arms, torso, head, cap) -> 6 draw calls for the whole crowd.
import * as THREE from './vendor/three.module.js';
import { walkH, natH } from './world.js';
import { rng } from './textures.js';

export function createCrowd(scene) {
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
  for (let i = 0; i < 3; i++) stand(142.0 + i * 1.3, 21.3, Math.PI / 2);  // pier waiting for ferry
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
    // precompute segment lengths
    if (n.kind === 'loop') { n.seglen = []; let tot = 0; for (let k = 0; k < n.pts.length; k++) { const a = n.pts[k], b = n.pts[(k + 1) % n.pts.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); n.seglen.push(l); tot += l; } n.total = tot; }
    else if (n.kind === 'lane') n.total = Math.hypot(n.b[0] - n.a[0], n.b[1] - n.a[1]);
    else n.total = 0;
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
    if (n.kind === 'stand') { x = n.x; z = n.z; hx = Math.sin(n.heading); hz = Math.cos(n.heading); move = 0; }
    else if (n.kind === 'lane') {
      const d = (n.s += n.speed * dt * n.dir);
      let t = ((d % (2 * n.total)) + 2 * n.total) % (2 * n.total);
      let f;
      if (t < n.total) { f = t / n.total; hx = n.b[0] - n.a[0]; hz = n.b[1] - n.a[1]; }
      else { f = 1 - (t - n.total) / n.total; hx = n.a[0] - n.b[0]; hz = n.a[1] - n.b[1]; }
      x = n.a[0] + (n.b[0] - n.a[0]) * f; z = n.a[1] + (n.b[1] - n.a[1]) * f;
    } else {
      n.s += n.speed * dt * n.dir;
      let s = ((n.s % n.total) + n.total) % n.total;
      let k = 0; while (s > n.seglen[k] && k < n.seglen.length - 1) { s -= n.seglen[k]; k++; }
      const a = n.pts[k], b = n.pts[(k + 1) % n.pts.length], f = s / (n.seglen[k] || 1);
      x = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; hx = b[0] - a[0]; hz = b[1] - a[1];
    }
    n.x = x; n.z = z;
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
  return { count: N, update, npcs, meshes: im };
}
