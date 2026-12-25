// Swimming water FX: a small fixed pool of surface ripple rings + splash droplets.
// No per-frame allocations, no extra draw calls beyond 14 rings + one instanced droplet mesh.
import * as THREE from '../../vendor/three/three.module.js';
import { waveY } from './sea.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createSwimFx(scene) {
  const RINGS = 14, DROPS = 24;
  const ringGeo = new THREE.RingGeometry(0.55, 0.78, 20); ringGeo.rotateX(-Math.PI / 2);
  const rings = [];
  for (let i = 0; i < RINGS; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.renderOrder = 6; m.name = 'swim-ripple'; scene.add(m);
    rings.push({ m, life: 0, dur: 1, x: 0, z: 0, size: 1 });
  }
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.85, depthWrite: false });
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 5, 4), dropMat, DROPS);
  drops.frustumCulled = false; drops.name = 'swim-drops'; drops.renderOrder = 6; scene.add(drops);
  const drops3 = [];
  for (let i = 0; i < DROPS; i++) drops3.push({ life: 0, dur: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < DROPS; i++) drops.setMatrixAt(i, zero);
  drops.instanceMatrix.needsUpdate = true;
  // underwater bubbles (diving): small translucent spheres rising to the surface
  const BUB_N = 24;
  const bubs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: 0xdff7ff, transparent: true, opacity: 0.6, depthWrite: false }), BUB_N);
  bubs.frustumCulled = false; bubs.name = 'swim-bubbles'; bubs.renderOrder = 6; scene.add(bubs);
  const bubState = [];
  for (let i = 0; i < BUB_N; i++) { bubState.push({ life: 0, dur: 1, x: 0, y: 0, z: 0, vy: 0, ph: 0 }); bubs.setMatrixAt(i, zero); }
  bubs.instanceMatrix.needsUpdate = true;
  let ringIdx = 0, dropIdx = 0, bubIdx = 0, tNow = 0, spawnedRings = 0, spawnedDrops = 0, spawnedBubbles = 0;
  const _o = new THREE.Object3D();
  function bubble(x, y, z) {
    const b = bubState[bubIdx]; bubIdx = (bubIdx + 1) % BUB_N;
    b.x = x + (Math.random() - 0.5) * 0.25; b.y = y; b.z = z + (Math.random() - 0.5) * 0.25;
    b.vy = 0.5 + Math.random() * 0.5; b.dur = 2.2 + Math.random() * 1.2; b.life = b.dur; b.ph = Math.random() * 6.28;
    spawnedBubbles++;
  }

  function ring(x, z, size = 1) {
    const r = rings[ringIdx]; ringIdx = (ringIdx + 1) % RINGS;
    r.x = x; r.z = z; r.size = size; r.dur = 0.85 + 0.45 * size; r.life = r.dur;
    r.m.visible = true; spawnedRings++;
  }
  // splash: one big ring + a fan of low droplets that arc out and fall back
  function splash(x, z, power = 1) {
    ring(x, z, 1.5 * power + 0.5);
    ring(x, z, 0.9 * power + 0.3);
    const n = Math.round(clamp(power, 0.4, 1.4) * 11);
    for (let i = 0; i < n; i++) {
      const d = drops3[dropIdx]; dropIdx = (dropIdx + 1) % DROPS;
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, sp = 0.7 + Math.random() * 1.5 * power;
      d.x = x + Math.cos(a) * 0.25; d.z = z + Math.sin(a) * 0.25;
      d.y = waveY(x, z, tNow) + 0.04;
      d.vx = Math.cos(a) * sp; d.vz = Math.sin(a) * sp; d.vy = 1.6 + Math.random() * 1.7 * power;
      d.dur = 0.55 + Math.random() * 0.25; d.life = d.dur;
      spawnedDrops++;
    }
  }
  function update(dt, t) {
    tNow = t;
    for (const r of rings) {
      if (r.life <= 0) continue;
      r.life -= dt;
      if (r.life <= 0) { r.m.visible = false; continue; }
      const p = 1 - r.life / r.dur;                 // 0 → 1 over its life
      const s = r.size * (0.35 + 1.9 * p);
      r.m.position.set(r.x, waveY(r.x, r.z, t) + 0.045, r.z);
      r.m.scale.set(s, 1, s);
      r.m.material.opacity = 0.5 * (1 - p) * (1 - p);
    }
    let anyDrop = false;
    for (let i = 0; i < DROPS; i++) {
      const d = drops3[i];
      if (d.life <= 0) continue;
      anyDrop = true;
      d.life -= dt;
      if (d.life <= 0) { drops.setMatrixAt(i, zero); continue; }
      d.vy -= 9.2 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      const s = clamp(d.life / d.dur, 0, 1) * 1.1;
      _o.position.set(d.x, d.y, d.z); _o.scale.set(s, s, s); _o.updateMatrix();
      drops.setMatrixAt(i, _o.matrix);
    }
    if (anyDrop) drops.instanceMatrix.needsUpdate = true;
    let anyBub = false;
    for (let i = 0; i < BUB_N; i++) {
      const b = bubState[i];
      if (b.life <= 0) continue;
      anyBub = true;
      b.life -= dt;
      if (b.life <= 0) { bubs.setMatrixAt(i, zero); continue; }
      b.y += b.vy * dt; b.vy += 0.25 * dt;                       // bubbles accelerate slightly as they rise
      if (b.y > waveY(b.x, b.z, t) - 0.05) { b.life = 0; bubs.setMatrixAt(i, zero); continue; }   // pop at the surface
      const p = 1 - b.life / b.dur;
      const s = 0.5 + p * 0.9 + 0.15 * Math.sin(t * 9 + b.ph);
      _o.position.set(b.x + Math.sin(t * 3 + b.ph) * 0.06, b.y, b.z + Math.cos(t * 2.6 + b.ph) * 0.06);
      _o.scale.set(s, s, s); _o.updateMatrix();
      bubs.setMatrixAt(i, _o.matrix);
    }
    if (anyBub) bubs.instanceMatrix.needsUpdate = true;
  }
  return {
    ripple: ring, splash, bubble, update,
    get counts() { return { rings: RINGS, drops: DROPS, bubbles: BUB_N, spawnedRings, spawnedDrops, spawnedBubbles, liveRings: rings.filter((r) => r.life > 0).length }; },
  };
}
