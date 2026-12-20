// Night-time beach-stage performance: a lead singer with a microphone + 4 dancers on the deck, and a crowd of
// NPC spectators (standing, swaying / clapping / cheering, all facing the stage) gathered on the sand in front.
// Trigger: tied to the night light show (show.js) — the stage cast fades in as `show.level` rises at night
// (auto ~2 s after switching to night, or V / the ✦ 灯光秀 button) and fades out when the show stops / day returns.
// Everything is batched: 8 InstancedMeshes shared by performers + audience (legs, arms, torso, head, cap, mouth)
// + 1 merged microphone mesh = 9 draw calls while active, 0 when hidden. Nothing here collides with the player
// (the audience is decorative: the player walks straight through) and the audience spots are pre-checked against
// every static collider (`col`, 0.34 m clearance) + dry land so nobody stands inside the stage / umbrellas / rocks.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { walkH, natH } from './world.js';
import { rng } from './textures.js';

export const STAGE_SHOW = {
  stage: { x: 73, z: -62, ry: 0.15, deckY: 1.02 },   // deck top = natH(x,z) + 1.02 (planks 0.9 + steel cap 0.12), matches park.js
  fadeIn: 2.0,       // same smoothing rate as the light show level
  clearR: 0.34,      // audience stand spots keep this clearance from every static collider (same as npc.js routes)
};

const TAU = Math.PI * 2;
const _col = new THREE.Color();

// ---- stage cast (local coords in the stage frame: +x right, +z toward the audience / front) ----
const PERFORMERS = [
  { role: 'singer', lx: 0.1, lz: 0.75, scale: 1.04, shirt: 0xe2604c, pants: 0xf4ead6, cap: null, skin: 0xf2c9a0 },
  { role: 'dancer', lx: -2.65, lz: -0.65, scale: 0.98, shirt: 0xd98fb0, pants: 0xf4ead6, cap: 0xf2b84b, skin: 0xe0a878 },
  { role: 'dancer', lx: -0.95, lz: -1.25, scale: 0.96, shirt: 0x4fe0d0, pants: 0x22395f, cap: 0xf4ead6, skin: 0xc68863 },
  { role: 'dancer', lx: 0.95, lz: -1.25, scale: 0.97, shirt: 0xf2b84b, pants: 0xf4ead6, cap: 0xe2604c, skin: 0xf7d7b5 },
  { role: 'dancer', lx: 2.65, lz: -0.65, scale: 0.98, shirt: 0x8e6cc9, pants: 0x2b3350, cap: 0xf2b84b, skin: 0x9c6b4a },
];

// ---- audience rows on the sand in front of the stage (local z 4.7 .. 8.8, 1.4 m clear of the deck edge) ----
const AUD_ROWS = [
  { z: 4.7, xs: [-4.6, -2.3, 0.1, 2.4, 4.7] },
  { z: 6.7, xs: [-5.6, -3.3, -1.0, 1.4, 3.7, 5.9] },
  { z: 8.8, xs: [-4.4, -1.6, 1.2, 4.0] },
];
const AUD_STYLES = ['sway', 'clap', 'cheer', 'clap', 'sway', 'clap', 'cheer', 'sway', 'clap', 'sway', 'cheer', 'clap', 'sway', 'clap', 'cheer', 'sway'];
const SHIRTS = [0xe2604c, 0x2f8f8a, 0xf2b84b, 0x22395f, 0xf4ead6, 0xd98fb0, 0x7fb069, 0x8e6cc9, 0xff8c42, 0x4aa3df];
const PANTS = [0x2b3350, 0x4a4f5a, 0x8a7a62, 0x1f3556, 0xd9d2c2, 0x3d5a80];
const SKINS = [0xf2c9a0, 0xe0a878, 0xc68863, 0xf7d7b5, 0x9c6b4a];
const CAPS = [0xf2b84b, 0xe2604c, 0xf4ead6, 0x2f8f8a, 0x22395f, 0xffffff];

// ---- tiny vertex-colour helpers for the microphone ----
function tintBox(g, hex) {
  const ng = g.index ? g.toNonIndexed() : g;
  const n = ng.attributes.position.count, arr = new Float32Array(n * 3);
  _col.setHex(hex);
  for (let i = 0; i < n; i++) { arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (ng.attributes.uv) ng.deleteAttribute('uv');
  return ng;
}
function pCyl(rt, rb, h, y, hex, seg = 8) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(0, y, 0);
  return tintBox(g, hex);
}
function pSph(r, y, hex, seg = 8) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
  g.translate(0, y, 0);
  return tintBox(g, hex);
}

export function createStageShow({ scene, col, show }) {
  const S = STAGE_SHOW.stage;
  const stageY = natH(S.x, S.z);
  const deckTop = stageY + S.deckY;
  const cR = Math.cos(S.ry), sR = Math.sin(S.ry);
  const toWorld = (lx, lz) => [S.x + lx * cR + lz * sR, S.z - lx * sR + lz * cR];

  // ---------- static collider test (same circle / OBB maths as npc.js + world.js Colliders) ----------
  const statics = col ? col.items.filter((it) => !it.disabled && !(it.tag && it.tag.indexOf('veh-') === 0)) : [];
  function ptHit(it, x, z, R) {
    if (it.t === 1) { const dx = x - it.x, dz = z - it.z, rr = it.r + R; return dx * dx + dz * dz < rr * rr; }
    const dx = x - it.x, dz = z - it.z, lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c;
    const ex = Math.abs(lx) - it.hx, ez = Math.abs(lz) - it.hz;
    if (ex >= R || ez >= R) return false;
    if (ex <= 0 || ez <= 0) return true;
    return ex * ex + ez * ez < R * R;
  }
  function spotClear(x, z) {
    if (walkH(x, z) < 0) return false;
    for (let i = 0; i < statics.length; i++) if (ptHit(statics[i], x, z, STAGE_SHOW.clearR)) return false;
    return true;
  }

  // ---------- people list: performers + audience spots (audience spots checked at load) ----------
  const rand = rng(9091);
  const people = [];
  const singerW = toWorld(PERFORMERS[0].lx, PERFORMERS[0].lz);
  for (const p of PERFORMERS) {
    const [wx, wz] = toWorld(p.lx, p.lz);
    people.push({
      role: p.role, kind: 'stage', lx: p.lx, lz: p.lz, x: wx, z: wz, y: deckTop,
      baseHeading: S.ry, heading: S.ry, scale: p.scale, shirt: p.shirt, pants: p.pants, skin: p.skin, cap: p.cap,
      style: null, phase: rand() * TAU, dx: 0, mouth: 0,
    });
  }
  const audience = [];
  for (let r = 0; r < AUD_ROWS.length; r++) {
    const row = AUD_ROWS[r];
    for (let k = 0; k < row.xs.length; k++) {
      const lx0 = row.xs[k], lz0 = row.z;
      let [wx, wz] = toWorld(lx0, lz0), ok = spotClear(wx, wz), usedLx = lx0, usedLz = lz0;
      if (!ok) {
        // nudge outward / sideways in small steps until clear, else skip this spot
        outer: for (let step = 1; step <= 6; step++) {
          for (const [dlx, dlz] of [[0, 0.3], [0.3, 0], [-0.3, 0], [0, 0.6], [0.6, 0], [-0.6, 0]]) {
            const nx = lx0 + dlx * step, nz = lz0 + dlz * step;
            const [tx, tz] = toWorld(nx, nz);
            if (spotClear(tx, tz)) { wx = tx; wz = tz; usedLx = nx; usedLz = nz; ok = true; break outer; }
          }
        }
      }
      if (!ok) continue;
      const heading = Math.atan2(singerW[0] - wx, singerW[1] - wz);
      const style = AUD_STYLES[people.length % AUD_STYLES.length];
      const person = {
        role: 'audience', kind: 'aud', lx: usedLx, lz: usedLz, x: wx, z: wz, y: Math.max(0.02, walkH(wx, wz)),
        baseHeading: heading + (rand() - 0.5) * 0.24, heading, scale: 0.9 + rand() * 0.17,
        shirt: SHIRTS[(rand() * SHIRTS.length) | 0], pants: PANTS[(rand() * PANTS.length) | 0],
        skin: SKINS[(rand() * SKINS.length) | 0], cap: rand() < 0.6 ? CAPS[(rand() * CAPS.length) | 0] : null,
        style, phase: rand() * TAU, dx: 0, mouth: 0,
      };
      people.push(person); audience.push(person);
    }
  }
  const NP = PERFORMERS.length, N = people.length;

  // ---------- shared skeleton geometry (same 1.9 m proportions as npc.js / parade.js) ----------
  const gLeg = new THREE.BoxGeometry(0.15, 0.86, 0.16); gLeg.translate(0, -0.43, 0);
  const gArm = new THREE.BoxGeometry(0.1, 0.56, 0.11); gArm.translate(0, -0.28, 0);
  const gTorso = new THREE.BoxGeometry(0.42, 0.58, 0.23); gTorso.translate(0, 0.29, 0);
  const gHead = new THREE.SphereGeometry(0.125, 9, 7);
  const gCap = new THREE.SphereGeometry(0.136, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.55); gCap.translate(0, 0.03, 0.01);
  const gBrim = new THREE.BoxGeometry(0.22, 0.03, 0.16); gBrim.translate(0, 0.05, 0.14);
  const gCapFull = mergeGeometries([gCap.toNonIndexed(), gBrim.toNonIndexed()], false);
  const gMouth = new THREE.BoxGeometry(0.085, 0.045, 0.03);
  const stdWhite = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const matLeg = stdWhite(), matArm = stdWhite(), matTorso = stdWhite(), matHead = stdWhite(), matCap = stdWhite();
  const matMouth = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const mkInst = (geo, mat, count) => {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.visible = false;
    scene.add(m); return m;
  };
  const im = {
    legL: mkInst(gLeg, matLeg, N), legR: mkInst(gLeg, matLeg, N),
    armL: mkInst(gArm, matArm, N), armR: mkInst(gArm, matArm, N),
    torso: mkInst(gTorso, matTorso, N), head: mkInst(gHead, matHead, N),
    cap: mkInst(gCapFull, matCap, N), mouth: mkInst(gMouth, matMouth, N),
  };
  for (const k in im) im[k].name = 'stage-cast-' + k;
  people.forEach((p, i) => {
    im.torso.setColorAt(i, _col.setHex(p.shirt));
    im.armL.setColorAt(i, _col.setHex(p.shirt)); im.armR.setColorAt(i, _col.setHex(p.shirt));
    im.legL.setColorAt(i, _col.setHex(p.pants)); im.legR.setColorAt(i, _col.setHex(p.pants));
    im.head.setColorAt(i, _col.setHex(p.skin));
    im.cap.setColorAt(i, _col.setHex(p.cap != null ? p.cap : p.skin));
    im.mouth.setColorAt(i, _col.setHex(0x5a2430));
    p.hasCap = p.cap != null;
  });
  Object.values(im).forEach((m) => { m.instanceColor.needsUpdate = true; });

  // ---------- microphone: one merged vertex-coloured mesh held by the singer (shaft along +y, head at the tip) ----------
  const micGeo = mergeGeometries([
    pCyl(0.028, 0.036, 0.22, 0.11, 0x2a2d33),
    pCyl(0.04, 0.04, 0.03, 0.215, 0xf2b84b),
    pSph(0.07, 0.28, 0xd8dde3),
  ], false);
  const micMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 });
  const mic = new THREE.Mesh(micGeo, micMat);
  mic.castShadow = true; mic.frustumCulled = false; mic.visible = false; mic.name = 'stage-mic';
  scene.add(mic);

  // ---------- shared dummy rig ----------
  const root = new THREE.Object3D(), torsoN = new THREE.Object3D(), armL = new THREE.Object3D(), armR = new THREE.Object3D(),
    legL = new THREE.Object3D(), legR = new THREE.Object3D(), headN = new THREE.Object3D(), capN = new THREE.Object3D(), mouthN = new THREE.Object3D();
  root.add(legL, legR, torsoN); torsoN.add(armL, armR, headN); headN.add(capN, mouthN);
  legL.position.set(-0.105, 0.88, 0); legR.position.set(0.105, 0.88, 0);
  torsoN.position.set(0, 0.88, 0);
  armL.position.set(-0.27, 0.5, 0); armR.position.set(0.27, 0.5, 0);
  headN.position.set(0, 0.69, 0); capN.position.set(0, 0, 0);
  mouthN.position.set(0, -0.04, 0.118);
  const _hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const _v = new THREE.Vector3(), _h = new THREE.Vector3(), _m = new THREE.Vector3(), _d = new THREE.Vector3();
  const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _s3 = new THREE.Vector3();
  const _m4 = new THREE.Matrix4();

  // ---------- state ----------
  let want = false, level = 0, t = 0, visibleNow = false;
  const phases = { current: 'off' };

  function update(dt, _elapsed) {
    want = show.want;
    if (want) { level += (1 - level) * Math.min(1, dt * STAGE_SHOW.fadeIn); if (level > 0.995) level = 1; t += dt; }
    else { level += (0 - level) * Math.min(1, dt * STAGE_SHOW.fadeIn); if (level < 0.012) level = 0; }
    if (!want && level === 0) t = 0;
    const beat = show.beat || 0;
    phases.current = (!want && level === 0) ? 'off' : want && level > 0.98 ? 'on' : want ? 'fadein' : 'fadeout';

    const vis = level > 0.01 || want;
    if (!vis) {
      if (visibleNow) {
        visibleNow = false;
        for (const k in im) im[k].visible = false;
        mic.visible = false;
      }
      return;
    }
    if (!visibleNow) {
      visibleNow = true;
      for (const k in im) im[k].visible = true;
      mic.visible = true;
    }

    const a = 0.35 + 0.65 * level;   // animation amplitude (gentle while fading in / out)

    for (let i = 0; i < N; i++) {
      const p = people[i];
      let armLx = 0, armRx = 0, armLz = 0.07, armRz = -0.07, legLx = 0, legRx = 0;
      let torsoRx = 0, torsoRy = 0, torsoRz = 0, headRx = 0, headRy = 0, headRz = 0;
      let bob = 0, dx = 0, yaw = p.baseHeading, mouthOpen = 0, hip = 0;

      if (p.role === 'singer') {
        // lead vocalist: mic in the right hand in front of the chest, free left hand gesturing, hip sway + head bob
        const sw = Math.sin(t * 2.2);
        bob = (0.03 * beat + 0.018 * Math.abs(Math.sin(t * 1.1))) * a;
        yaw = p.baseHeading + Math.sin(t * 1.15) * 0.3 * a;
        torsoRz = Math.sin(t * 1.6) * 0.075 * a;
        torsoRx = (0.03 + 0.035 * beat) * a;
        armRx = -1.32 + 0.1 * Math.sin(t * 2.4) * a; armRz = 0.5;      // right hand holding the mic up
        armLx = (-0.85 + Math.sin(t * 2.2 + 0.6) * 0.7) * a; armLz = 0.42 + Math.sin(t * 1.7) * 0.28 * a;
        legLx = sw * 0.06 * a; legRx = -sw * 0.06 * a;
        headRx = (0.04 + 0.06 * beat) * a; headRy = Math.sin(t * 0.9) * 0.26 * a;
        mouthOpen = 0.22 + 0.9 * Math.max(0, Math.sin(t * 8.6)) * (0.5 + 0.5 * beat);
        hip = 0;
      } else if (p.kind === 'stage') {
        // dancers: a 2 s move cycle (arms-up wave → side-step groove → full spin → clap & bounce), slightly phase-shifted
        const move = Math.floor(t / 2.0) % 4;
        const mv = t - Math.floor(t / 2.0) * 2.0;
        const ph = t * 2 + i * 0.45;
        yaw = p.baseHeading;
        if (move === 0) {
          // arms up, alternating wave, knees bounce on the beat
          armLx = (-2.35 + 0.45 * Math.sin(t * 5.2 + i * 1.6) * a); armRx = (-2.35 + 0.45 * Math.sin(t * 5.2 + i * 1.6 + Math.PI) * a);
          armLz = 0.42; armRz = -0.42;
          torsoRz = 0.13 * Math.sin(t * 2.6 + i * 0.7) * a;
          bob = (0.055 * beat + 0.02) * a;
          legLx = 0.12 * Math.max(0, Math.sin(t * 2.6 + i * 0.6)) * a; legRx = 0.12 * Math.max(0, -Math.sin(t * 2.6 + i * 0.6)) * a;
          yaw += 0.14 * Math.sin(t * 1.3 + i) * a;
        } else if (move === 1) {
          // side-step groove with arms out to the sides
          dx = Math.sin(t * 2.6) * 0.35 * a;
          armLx = -0.3; armRx = -0.3;
          armLz = 1.1 + 0.28 * Math.sin(t * 5.2) * a; armRz = -(1.1 + 0.28 * Math.sin(t * 5.2) * a);
          torsoRz = 0.18 * Math.sin(t * 2.6) * a; torsoRy = 0.12 * Math.sin(t * 2.6) * a;
          bob = (0.045 * beat + 0.015 * Math.abs(Math.sin(t * 2.6))) * a;
          legLx = 0.08 * Math.sin(t * 2.6) * a; legRx = -legLx;
        } else if (move === 2) {
          // full 360° spin (alternating direction per dancer) with arms out
          const dir = i % 2 ? -1 : 1;
          yaw = p.baseHeading + dir * (mv / 2.0) * TAU;
          armLx = -0.55; armRx = -0.55; armLz = 0.95; armRz = -0.95;
          bob = 0.075 * beat * a;
          legLx = 0.06 * Math.sin(t * 7) * a; legRx = -legLx;
        } else {
          // clap on every beat + bounce
          const open = 0.5 + 0.5 * Math.sin(t * TAU * 2 + i * 0.22);
          armLx = (-1.45 + 0.1 * beat) * a; armRx = (-1.45 + 0.1 * beat) * a;
          armLz = 0.68 - 0.38 * open; armRz = -(0.68 - 0.38 * open);
          torsoRx = (0.05 + 0.05 * beat) * a;
          headRx = -0.06 * beat * a;
          bob = (0.07 * beat + 0.012 * Math.abs(Math.sin(ph))) * a;
        }
        mouthOpen = 0.25 + 0.35 * Math.max(0, Math.sin(t * 4.3 + i * 1.1));
      } else {
        // audience: sway / clap / cheer, all facing the stage, bouncing with the show beat
        const ph = p.phase;
        if (p.style === 'sway') {
          torsoRz = Math.sin(t * 1.4 + ph) * 0.09 * a;
          armLx = (-0.15 + 0.22 * Math.sin(t * 1.4 + ph) * a); armRx = (0.12 - 0.22 * Math.sin(t * 1.4 + ph) * a);
          armLz = 0.14; armRz = -0.14;
          headRy = Math.sin(t * 0.8 + ph) * 0.42 * a;
          bob = (0.02 + 0.032 * beat) * a;
          if (Math.sin(t * 0.33 + ph) > 0.72) { armRx = (-1.9 + 0.3 * Math.sin(t * 4 + ph)) * a; armRz = -0.3; }
          mouthOpen = 0.15;
        } else if (p.style === 'clap') {
          const open = 0.5 + 0.5 * Math.sin(t * TAU * 2 + ph);
          armLx = (-1.42 + 0.12 * beat) * a; armRx = (-1.42 + 0.12 * beat) * a;
          armLz = 0.68 - 0.38 * open; armRz = -(0.68 - 0.38 * open);
          torsoRx = 0.04 * a;
          bob = (0.045 * beat + 0.01) * a;
          headRx = 0.05 * beat * a;
          mouthOpen = 0.2 + 0.25 * open;
        } else { // cheer
          armLx = (-2.5 + 0.35 * Math.sin(t * 3.0 + ph) * a); armRx = (-2.5 + 0.35 * Math.sin(t * 3.0 + ph + 2.1) * a);
          armLz = 0.38; armRz = -0.38;
          bob = (0.03 + 0.07 * beat + 0.14 * Math.pow(Math.max(0, Math.sin(t * 1.1 + ph)), 6)) * a;
          torsoRx = -0.04 * a; headRx = -0.1 * a; headRy = Math.sin(t * 1.6 + ph) * 0.25 * a;
          mouthOpen = 0.3 + 0.45 * Math.abs(Math.sin(t * 3.0 + ph));
        }
      }

      // world position
      let wx, wz, wy;
      if (p.kind === 'stage') {
        [wx, wz] = toWorld(p.lx + dx, p.lz);
        wy = deckTop;
      } else {
        wx = p.x; wz = p.z; wy = p.y;
      }
      p.dx = dx; p.cx = wx; p.cz = wz; p.heading = yaw; p.mouth = mouthOpen;

      root.position.set(wx, wy + bob, wz);
      root.rotation.set(0, yaw, hip);
      root.scale.setScalar(p.scale);
      armL.rotation.set(armLx, 0, armLz); armR.rotation.set(armRx, 0, armRz);
      legL.rotation.x = legLx; legR.rotation.x = legRx;
      torsoN.rotation.set(torsoRx, torsoRy, torsoRz);
      headN.rotation.set(headRx, headRy, headRz);
      const mo = Math.max(0.08, mouthOpen);
      mouthN.scale.set(1, 0.55 + 2.0 * mo, 1);
      root.updateMatrixWorld(true);

      im.legL.setMatrixAt(i, legL.matrixWorld); im.legR.setMatrixAt(i, legR.matrixWorld);
      im.armL.setMatrixAt(i, armL.matrixWorld); im.armR.setMatrixAt(i, armR.matrixWorld);
      im.torso.setMatrixAt(i, torsoN.matrixWorld); im.head.setMatrixAt(i, headN.matrixWorld);
      im.cap.setMatrixAt(i, p.hasCap ? capN.matrixWorld : _hide);
      im.mouth.setMatrixAt(i, mouthN.matrixWorld);

      // microphone: from the singer's right hand toward the mouth (base at the hand, head at the tip near the lips)
      if (p.role === 'singer') {
        _h.set(0.02, -0.52, 0.06).applyMatrix4(armR.matrixWorld);
        _m.set(0, -0.035, 0.16).applyMatrix4(headN.matrixWorld);
        _d.subVectors(_m, _h);
        const len = _d.length() || 1e-4;
        _d.multiplyScalar(1 / len);
        _q.setFromUnitVectors(_up, _d);
        _m4.compose(_v.copy(_h).addScaledVector(_d, Math.min(len * 0.62, 0.3) - 0.06), _q, _s3.setScalar(p.scale));
        mic.position.setFromMatrixPosition(_m4);
        mic.quaternion.copy(_q);
        mic.scale.setScalar(p.scale);
      }
    }
    for (const k in im) im[k].instanceMatrix.needsUpdate = true;
  }

  // initial positions (so __park.stageShow reports the cast even before the first night)
  update(0.0001, 0);

  function state() {
    return {
      active: want, visible: visibleNow, level: +level.toFixed(3), phase: phases.current, t: +t.toFixed(2),
      performerCount: NP, audienceCount: audience.length,
      stage: { x: S.x, z: S.z, deckTopY: +deckTop.toFixed(3) },
      performers: people.slice(0, NP).map((p) => ({ role: p.role, x: +(p.cx ?? p.x).toFixed(2), y: +p.y.toFixed(2), z: +(p.cz ?? p.z).toFixed(2), heading: +p.heading.toFixed(3), mouth: +p.mouth.toFixed(2) })),
      audience: audience.map((p) => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), heading: +p.heading.toFixed(3), style: p.style })),
    };
  }

  return {
    STAGE_SHOW, update, state,
    get want() { return want; }, get level() { return level; }, get t() { return t; }, get phase() { return phases.current; },
    get visible() { return visibleNow; },
    meshes: im, mic, performers: people.slice(0, NP), audience,
  };
}
