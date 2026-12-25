// Ride companions: instanced low-poly NPC riders bound to kinematics anchors (`ride.riderMounts`) so every
// multi-seat ride looks busy while the player is aboard (drop tower / coaster / pendulum / carousel / ferry /
// bumper cars / ferris wheel). 10 InstancedMeshes shared by every rider on every ride → +10 draw calls total
// (before: 0). Same 1.9 m skeleton, palette and instancing pattern as npc.js / stage.js.
// Riders are decoration only: they never collide with the player and never take part in interaction, and
// their world matrices are derived from the seat anchor's matrixWorld each frame (they ride the exact
// same carriage / gondola / arm / boat, so they follow every motion and never drift out of the model).
import * as THREE from '../../vendor/three/three.module.js';
import { rng } from './textures.js';

const TAU = Math.PI * 2;
const SHIRTS = [0xe2604c, 0x2f8f8a, 0xf2b84b, 0x22395f, 0xf4ead6, 0xd98fb0, 0x7fb069, 0x8e6cc9, 0xff8c42, 0x4aa3df, 0xf6e3c5, 0xc0392b];
const PANTS = [0x2b3350, 0x4a4f5a, 0x8a7a62, 0x1f3556, 0xd9d2c2, 0x3d5a80];
const SKINS = [0xf2c9a0, 0xe0a878, 0xc68863, 0xf7d7b5, 0x9c6b4a];
const CAPS = [0xf2b84b, 0xe2604c, 0xf4ead6, 0x2f8f8a, 0x22395f, 0xffffff];

export const RIDE_RIDER_DRAW_CALLS = 10;

export function createRideRiders({ scene, rides }) {
  const rand = rng(5151);
  const riders = [];
  for (const ride of (rides.list || [])) {
    if (!ride || !ride.riderMounts) continue;
    for (const m of ride.riderMounts) {
      riders.push({
        ride, seat: m.seat, lx: m.lx || 0, lz: m.lz || 0, ry: m.ry || 0,
        kind: m.kind || 'calm', stand: !!m.stand, hidden: m.hidden || null,
        scale: m.scale || (0.88 + rand() * 0.18),
        shirt: SHIRTS[(rand() * SHIRTS.length) | 0], pants: PANTS[(rand() * PANTS.length) | 0],
        skin: SKINS[(rand() * SKINS.length) | 0], cap: rand() < 0.62 ? CAPS[(rand() * CAPS.length) | 0] : null,
        phase: rand() * TAU, hide: false, wx: 0, wy: 0, wz: 0,
      });
    }
  }
  const N = riders.length;

  // ---------- shared skeleton geometry (same proportions as npc.js / stage.js; legs split at the knee for sitting) ----------
  const gThigh = new THREE.BoxGeometry(0.15, 0.46, 0.16); gThigh.translate(0, -0.23, 0);
  const gShin = new THREE.BoxGeometry(0.125, 0.44, 0.14); gShin.translate(0, -0.22, 0);
  const gArm = new THREE.BoxGeometry(0.1, 0.56, 0.11); gArm.translate(0, -0.28, 0);
  const gTorso = new THREE.BoxGeometry(0.42, 0.58, 0.23); gTorso.translate(0, 0.29, 0);
  const gHead = new THREE.SphereGeometry(0.125, 9, 7);
  const gCap = new THREE.SphereGeometry(0.136, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.55); gCap.translate(0, 0.03, 0.01);
  const gBrim = new THREE.BoxGeometry(0.22, 0.03, 0.16); gBrim.translate(0, 0.05, 0.14);
  const gCapFull = new THREE.BufferGeometry();
  {
    const a = gCap.toNonIndexed(), b = gBrim.toNonIndexed();
    const pa = a.attributes.position.array, pb = b.attributes.position.array;
    const na = a.attributes.normal.array, nb = b.attributes.normal.array;
    const outP = new Float32Array(pa.length + pb.length); outP.set(pa); outP.set(pb, pa.length);
    const outN = new Float32Array(na.length + nb.length); outN.set(na); outN.set(nb, na.length);
    gCapFull.setAttribute('position', new THREE.BufferAttribute(outP, 3));
    gCapFull.setAttribute('normal', new THREE.BufferAttribute(outN, 3));
  }
  const gMouth = new THREE.BoxGeometry(0.085, 0.045, 0.03);

  const mkInst = (geo, name) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, N));
    m.name = 'ride-rider-' + name; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m); return m;
  };
  const im = {
    thighL: mkInst(gThigh, 'thighL'), thighR: mkInst(gThigh, 'thighR'),
    shinL: mkInst(gShin, 'shinL'), shinR: mkInst(gShin, 'shinR'),
    armL: mkInst(gArm, 'armL'), armR: mkInst(gArm, 'armR'),
    torso: mkInst(gTorso, 'torso'), head: mkInst(gHead, 'head'), cap: mkInst(gCapFull, 'cap'), mouth: mkInst(gMouth, 'mouth'),
  };
  {
    const c = new THREE.Color();
    riders.forEach((r, i) => {
      im.torso.setColorAt(i, c.setHex(r.shirt));
      im.armL.setColorAt(i, c.setHex(r.shirt)); im.armR.setColorAt(i, c.setHex(r.shirt));
      im.thighL.setColorAt(i, c.setHex(r.pants)); im.thighR.setColorAt(i, c.setHex(r.pants));
      im.shinL.setColorAt(i, c.setHex(r.pants)); im.shinR.setColorAt(i, c.setHex(r.pants));
      im.head.setColorAt(i, c.setHex(r.skin));
      im.cap.setColorAt(i, c.setHex(r.cap != null ? r.cap : r.skin));
      im.mouth.setColorAt(i, c.setHex(0x5a2430));
      r.hasCap = r.cap != null;
    });
    for (const k in im) im[k].instanceColor.needsUpdate = true;
  }

  // ---------- dummy rig: frame (seat world matrix) → root (seat-local seated / standing pose) ----------
  const frame = new THREE.Object3D(); frame.matrixAutoUpdate = false;   // holds a copy of the seat's matrixWorld
  const root = new THREE.Object3D(); frame.add(root);
  const torsoN = new THREE.Object3D(), thighL = new THREE.Object3D(), thighR = new THREE.Object3D(),
    shinL = new THREE.Object3D(), shinR = new THREE.Object3D(),
    armL = new THREE.Object3D(), armR = new THREE.Object3D(), headN = new THREE.Object3D(),
    capN = new THREE.Object3D(), mouthN = new THREE.Object3D();
  root.add(thighL, thighR, torsoN);
  thighL.position.set(-0.105, 0.88, 0); thighR.position.set(0.105, 0.88, 0);
  thighL.add(shinL); thighR.add(shinR);
  shinL.position.set(0, -0.46, 0); shinR.position.set(0, -0.46, 0);
  torsoN.position.set(0, 0.88, 0);
  torsoN.add(armL, armR, headN);
  armL.position.set(-0.27, 0.5, 0); armR.position.set(0.27, 0.5, 0);
  headN.position.set(0, 0.69, 0);
  headN.add(capN, mouthN);
  mouthN.position.set(0, -0.04, 0.118);

  const _hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const _zero = new THREE.Matrix4().makeScale(0, 0, 0);

  // Pose a rider. `e` = ride excitement 0..1 (coaster speed, drop free-fall, pendulum swing angle …).
  // Writes joint angles onto the dummy rig and returns nothing; matrices are collected from matrixWorld.
  function pose(r, t, e) {
    const ph = r.phase, k = r.kind;
    let rootY = r.stand ? -0.9 : -1.26, bob = 0;
    let thighLx = r.stand ? 0 : -1.42, thighRx = r.stand ? 0 : -1.42;
    let kneeLx = r.stand ? 0 : 1.38, kneeRx = r.stand ? 0 : 1.38;
    let thighLz = r.stand ? -0.04 : -0.10, thighRz = r.stand ? 0.04 : 0.10;
    let armLx = -0.7, armRx = -0.7, armLz = 0.2, armRz = -0.2;
    let torsoRx = 0, torsoRy = 0, torsoRz = 0, headRx = 0, headRy = 0, headRz = 0, mouth = 0.12;

    if (k === 'calm') {
      // sightseeing / ferry passengers: hands on the lap, looking around, one quiet wave now and then
      torsoRz = Math.sin(t * 0.9 + ph) * 0.05;
      headRy = Math.sin(t * 0.45 + ph) * 0.55; headRx = -0.04 + Math.sin(t * 0.6 + ph) * 0.05;
      armLx = -0.68 + 0.05 * Math.sin(t * 1.1 + ph); armRx = -0.68 - 0.05 * Math.sin(t * 1.1 + ph);
      armLz = 0.22; armRz = -0.22;
      kneeLx = 1.38 + 0.10 * Math.sin(t * 1.3 + ph); kneeRx = 1.38 - 0.10 * Math.sin(t * 1.3 + ph);
      mouth = 0.10 + 0.12 * Math.max(0, Math.sin(t * 0.7 + ph * 2));
      if (Math.sin(t * 0.27 + ph * 3) > 0.78) {   // brief wave at someone on the ground
        armRx = -2.1 + 0.25 * Math.sin(t * 6 + ph); armRz = -0.45;
      }
    } else if (k === 'cheer') {
      // pendulum: both arms up, screaming louder with the swing
      armLx = -(1.55 + 1.05 * e) + 0.22 * Math.sin(t * 5.2 + ph); armRx = -(1.55 + 1.05 * e) + 0.22 * Math.sin(t * 5.2 + ph + Math.PI);
      armLz = 0.3 + 0.12 * Math.sin(t * 3.1 + ph); armRz = -(0.3 + 0.12 * Math.sin(t * 3.1 + ph + 0.7));
      torsoRx = -0.07 * e; torsoRz = 0.06 * Math.sin(t * 3.4 + ph) * e;
      headRx = -0.12 * e; headRy = Math.sin(t * 1.5 + ph) * 0.22;
      mouth = 0.12 + 0.88 * e * (0.55 + 0.45 * Math.sin(t * 6.4 + ph));
      bob = 0.025 * Math.sin(t * 4.4 + ph) * e;
    } else if (k === 'grip') {
      // drop tower / coaster: holding the restraint at rest; at speed the riders lift off the seat (airtime) with
      // both arms flung high in a V + mouth wide open — this also clears the tall coaster seat backs / headrests
      // so the companions stay visible from the chase camera.
      armLx = -1.05 - 1.55 * e + 0.14 * Math.sin(t * 7 + ph) * e; armRx = -1.05 - 1.55 * e + 0.14 * Math.sin(t * 7 + ph + 1.7) * e;
      armLz = 0.16 + 0.3 * e; armRz = -(0.16 + 0.3 * e);
      rootY += 0.42 * e;                                        // airtime: hips rise off the cushion
      thighLx = -1.42 + 0.25 * e; thighRx = -1.42 + 0.25 * e;
      kneeLx = 1.38 - 0.42 * e; kneeRx = 1.38 - 0.42 * e;
      torsoRx = 0.05 + 0.14 * e; torsoRy = 0.06 * Math.sin(t * 3 + ph) * e;
      headRx = 0.04 - 0.12 * e; headRy = Math.sin(t * 1.1 + ph) * 0.25 * (1 - 0.6 * e);
      mouth = 0.12 + 0.88 * e * (0.55 + 0.45 * Math.sin(t * 8 + ph));
      bob = 0.012 * Math.sin(t * 9 + ph) * e;
    } else if (k === 'carousel') {
      // one hand on the brass pole, the other out to the side, gentle horse-bob
      bob = 0.06 * Math.sin(t * 2.4 + ph);
      armRx = -2.15 + 0.08 * Math.sin(t * 2.4 + ph); armRz = -0.12;
      armLx = -0.5 + 0.12 * Math.sin(t * 2.4 + ph + 1.0); armLz = 0.42 + 0.16 * Math.sin(t * 1.2 + ph);
      torsoRz = 0.06 * Math.sin(t * 2.4 + ph); headRy = Math.sin(t * 0.9 + ph) * 0.45;
      thighLz = -0.2; thighRz = 0.2; kneeLx = 1.45; kneeRx = 1.45;
      mouth = 0.22 + 0.22 * Math.sin(t * 2.4 + ph);
    } else if (k === 'drive') {
      // bumper-car drivers: hands on the wheel, leaning into the turns
      armLx = -1.05 + 0.06 * Math.sin(t * 3 + ph); armRx = -1.05 - 0.06 * Math.sin(t * 3 + ph);
      armLz = 0.12; armRz = -0.12;
      torsoRx = 0.08; torsoRy = 0.12 * Math.sin(t * 1.7 + ph); torsoRz = 0.05 * Math.sin(t * 1.3 + ph);
      headRy = -0.1 * Math.sin(t * 1.7 + ph);
      mouth = 0.12 + 0.3 * Math.max(0, Math.sin(t * 2.1 + ph));
    } else if (k === 'rail') {
      // standing ferry passengers: one hand on the canopy rail, looking at the sea
      torsoRz = 0.05 * Math.sin(t * 1.1 + ph); torsoRx = 0.03 * Math.sin(t * 1.6 + ph);
      armRx = -1.9 + 0.08 * Math.sin(t * 1.3 + ph); armRz = -0.3;
      armLx = -0.32 + 0.1 * Math.sin(t * 1.1 + ph); armLz = 0.18;
      headRy = Math.sin(t * 0.6 + ph) * 0.5; headRx = -0.04;
      thighLx = 0.05 * Math.sin(t * 0.9 + ph); thighRx = -thighLx;
      bob = 0.008 * Math.sin(t * 1.6 + ph);
    }

    root.position.set(r.lx, rootY + bob, r.lz);
    root.rotation.set(0, r.ry, 0);
    root.scale.setScalar(r.scale);
    thighL.rotation.set(thighLx, 0, thighLz); thighR.rotation.set(thighRx, 0, thighRz);
    shinL.rotation.x = kneeLx; shinR.rotation.x = kneeRx;
    torsoN.rotation.set(torsoRx, torsoRy, torsoRz);
    armL.rotation.set(armLx, 0, armLz); armR.rotation.set(armRx, 0, armRz);
    headN.rotation.set(headRx, headRy, headRz);
    mouthN.scale.set(1, 0.55 + 2.0 * Math.max(0.08, mouth), 1);
  }

  function hideRider(i) {
    for (const k in im) im[k].setMatrixAt(i, _zero);
  }

  function update(dt, t) {
    if (!N) return;
    for (let i = 0; i < N; i++) {
      const r = riders[i];
      if (r.hidden && r.hidden()) { r.hide = true; hideRider(i); continue; }
      r.hide = false;
      r.seat.updateWorldMatrix(true, false);
      frame.matrix.copy(r.seat.matrixWorld); frame.matrixWorld.copy(r.seat.matrixWorld);
      const e = r.ride.excite != null ? r.ride.excite : 0;
      pose(r, t, e);
      root.updateMatrixWorld(true);
      im.thighL.setMatrixAt(i, thighL.matrixWorld); im.thighR.setMatrixAt(i, thighR.matrixWorld);
      im.shinL.setMatrixAt(i, shinL.matrixWorld); im.shinR.setMatrixAt(i, shinR.matrixWorld);
      im.armL.setMatrixAt(i, armL.matrixWorld); im.armR.setMatrixAt(i, armR.matrixWorld);
      im.torso.setMatrixAt(i, torsoN.matrixWorld); im.head.setMatrixAt(i, headN.matrixWorld);
      im.cap.setMatrixAt(i, r.hasCap ? capN.matrixWorld : _hide);
      im.mouth.setMatrixAt(i, mouthN.matrixWorld);
      r.wx = torsoN.matrixWorld.elements[12]; r.wy = torsoN.matrixWorld.elements[13]; r.wz = torsoN.matrixWorld.elements[14];
    }
    for (const k in im) im[k].instanceMatrix.needsUpdate = true;
  }

  // ---- per-ride debug hooks: `__park.rides.<id>.riders` (visible riders + world positions) ----
  const byRide = new Map();
  for (const r of riders) { let a = byRide.get(r.ride); if (!a) { a = []; byRide.set(r.ride, a); } a.push(r); }
  for (const [ride, list] of byRide) {
    ride.riderCountTotal = list.length;
    Object.defineProperty(ride, 'riders', {
      get() {
        const v = new THREE.Vector3();
        return list.filter((r) => !r.hide).map((r) => {
          // `local` = torso in the mount seat's own frame: constant while the rig is rigid → proves the rider
          // is bound to the seat (moves with the carriage / gondola / arm / boat instead of drifting)
          r.seat.updateWorldMatrix(true, false);
          v.set(r.wx, r.wy, r.wz); r.seat.worldToLocal(v);
          return { kind: r.kind, x: +r.wx.toFixed(2), y: +r.wy.toFixed(2), z: +r.wz.toFixed(2), local: [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)] };
        });
      },
      configurable: true,
    });
  }
  update(0.0001, 0);

  function state() {
    const per = {};
    for (const [ride, list] of byRide) {
      const vis = list.filter((r) => !r.hide).length;
      per[ride.id] = { total: list.length, visible: vis, kinds: [...new Set(list.map((r) => r.kind))] };
    }
    return {
      total: N, visible: riders.filter((r) => !r.hide).length, drawCalls: RIDE_RIDER_DRAW_CALLS,
      byRide: per,
      riders: riders.map((r) => ({ ride: r.ride.id, kind: r.kind, hidden: r.hide, x: +r.wx.toFixed(2), y: +r.wy.toFixed(2), z: +r.wz.toFixed(2) })),
    };
  }

  return { update, state, riders, meshes: im, count: N, drawCalls: RIDE_RIDER_DRAW_CALLS };
}
