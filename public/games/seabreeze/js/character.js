// Third-person player: procedural humanoid rig (1.7 m), kinematic controller with collisions,
// walk / run / jump / sit poses, and an optional balloon bunch.
import * as THREE from './vendor/three.module.js';
import { walkH, isDeepWater, WORLD } from './world.js';

const UP = new THREE.Vector3(0, 1, 0);
// Root pitch while lying on the back on a sun lounger: -90° lays the whole body flat (front facing up, head
// towards the backrest / local -Z). The recline on a lounger comes from the torso joint (LIE_RECLINE, same
// direction as the tilted backrest) so the pelvis rests flush on the flat bed instead of the whole body
// being levered up around the feet.
const LIE_PITCH = -Math.PI / 2;
const LIE_RECLINE = 0.42;
const lerpAngle = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export function createPlayer(scene, col) {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, ...o });
  const mSkin = mat(0xf0c097, { roughness: 0.7 }), mShirt = mat(0xe2604c), mShirt2 = mat(0xfff3dd), mShorts = mat(0x22395f),
    mShoe = mat(0xf6f2e8), mSole = mat(0xd94f3d), mHair = mat(0x3a2a22, { roughness: 0.9 }), mPack = mat(0x1f8a86),
    mHat = mat(0xf2b84b), mGlass = mat(0x14202e, { roughness: 0.15, metalness: 0.6 });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = false; parent.add(mesh); return mesh; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  const root = new THREE.Group(); root.name = 'player'; scene.add(root);
  const body = new THREE.Group(); root.add(body);
  // pelvis / shorts
  add(body, B(0.36, 0.2, 0.25), mShorts, 0, 0.92, 0);
  // torso group
  const torso = new THREE.Group(); torso.position.set(0, 1.0, 0); body.add(torso);
  add(torso, B(0.4, 0.46, 0.25), mShirt, 0, 0.22, 0);
  add(torso, B(0.41, 0.1, 0.26), mShirt2, 0, 0.24, 0);      // chest stripe
  add(torso, B(0.3, 0.34, 0.16), mPack, 0, 0.24, -0.19);     // backpack
  add(torso, B(0.24, 0.1, 0.05), mHat, 0, 0.3, -0.28);       // pack pocket
  add(torso, new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8), mSkin, 0, 0.47, 0); // neck
  // head
  const head = new THREE.Group(); head.position.set(0, 0.62, 0); torso.add(head);
  const skull = add(head, new THREE.SphereGeometry(0.135, 14, 10), mSkin, 0, 0, 0); skull.scale.set(0.95, 1.06, 1.0);
  const hair = add(head, new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mHair, 0, 0.02, -0.01);
  add(head, B(0.2, 0.05, 0.05), mGlass, 0, 0.03, 0.115);     // sunglasses
  add(head, new THREE.SphereGeometry(0.035, 6, 5), mSkin, 0, -0.03, 0.13); // nose
  add(head, new THREE.CylinderGeometry(0.2, 0.21, 0.03, 14), mHat, 0, 0.125, 0); // sun hat brim
  add(head, new THREE.CylinderGeometry(0.115, 0.135, 0.1, 14), mHat, 0, 0.17, 0);
  // limbs
  const mkArm = (sx) => {
    const arm = new THREE.Group(); arm.position.set(sx * 0.265, 0.42, 0); torso.add(arm);
    add(arm, B(0.1, 0.3, 0.11), mShirt, 0, -0.15, 0);
    const fore = new THREE.Group(); fore.position.set(0, -0.3, 0); arm.add(fore);
    add(fore, B(0.09, 0.26, 0.1), mSkin, 0, -0.13, 0);
    const hand = add(fore, new THREE.SphereGeometry(0.055, 8, 6), mSkin, 0, -0.29, 0);
    return { arm, fore, hand };
  };
  const mkLeg = (sx) => {
    const leg = new THREE.Group(); leg.position.set(sx * 0.105, 0.88, 0); body.add(leg);
    add(leg, B(0.155, 0.3, 0.17), mShorts, 0, -0.12, 0);
    // lower thigh reaches down to the knee pivot (+0.04 above it) so the knee cap sphere overlaps it
    add(leg, B(0.125, 0.13, 0.14), mSkin, 0, -0.315, 0);
    const knee = new THREE.Group(); knee.position.set(0, -0.42, 0); leg.add(knee);
    // knee joint filler: sphere centred on the knee pivot. It belongs to the knee group and is rotation-invariant
    // about the pivot, so it always bridges thigh → knee → shin at any bend angle (previously the thigh ended at
    // y -0.35 and the shin started at -0.43, leaving an 8cm gap that opened up further when the knee bent).
    const kneeCap = add(knee, new THREE.SphereGeometry(0.074, 12, 8), mSkin, 0, 0, 0); kneeCap.name = 'kneeCap';
    add(knee, B(0.115, 0.37, 0.125), mSkin, 0, -0.185, 0);
    const foot = new THREE.Group(); foot.position.set(0, -0.4, 0); knee.add(foot);
    add(foot, B(0.13, 0.085, 0.27), mShoe, 0, 0.0, 0.055);
    add(foot, B(0.135, 0.03, 0.28), mSole, 0, -0.045, 0.055);
    add(foot, B(0.11, 0.07, 0.07), mShirt2, 0, 0.03, -0.07);
    return { leg, knee, foot };
  };
  const AL = mkArm(-1), AR = mkArm(1), LL = mkLeg(-1), LR = mkLeg(1);

  // balloon bunch (hidden until bought at the balloon stall)
  const balloons = new THREE.Group(); balloons.visible = false; root.add(balloons);
  {
    const cols = [0xe2604c, 0x1f8a86, 0xf2b84b];
    const holder = new THREE.Group(); holder.position.set(0.3, 1.02, 0.12); balloons.add(holder);
    cols.forEach((c, i) => {
      const m = mat(c, { roughness: 0.25, metalness: 0.05 });
      const b = add(holder, new THREE.SphereGeometry(0.23, 14, 10), m, 0.12 + i * 0.2 - 0.1, 1.35 + (i % 2) * 0.24, -0.05 * i);
      b.scale.set(1, 1.2, 1);
      add(holder, new THREE.ConeGeometry(0.035, 0.07, 6), m, b.position.x, b.position.y - 0.3, b.position.z);
      const string = add(holder, new THREE.CylinderGeometry(0.008, 0.008, 1.15, 4), mat(0xfff6e0), b.position.x * 0.5, 0.72, b.position.z * 0.5);
      string.rotation.z = -b.position.x * 0.45; string.rotation.x = b.position.z * 0.5;
    });
  }

  const P = {
    root, pos: new THREE.Vector3(0, 0, 123.2), vel: new THREE.Vector3(), vy: 0, heading: Math.PI,
    radius: 0.36, onGround: true, speed: 0, runBlend: 0, moveBlend: 0, phase: 0, airBlend: 0, sitBlend: 0, driveBlend: 0,
    sitting: false, ridePose: null, boost: 0, hasBalloons: false, frozen: false, distanceWalked: 0,
    resting: null, restBlend: 0, lieBlend: 0,   // bench sit / lounger lie-down rest (see setResting)
    gesture: null,                              // one-shot gesture: { kind: 'pet' | 'pickup' | 'throw', t, dur }
    faceT: 0, faceDur: 0, faceTurn: 0.2, faceFrom: 0, faceTarget: 0,   // smooth turn-to-point (see faceToward)
    walkSpeed: 3.0, runSpeed: 6.6, jumpSpeed: 5.6, gravity: 18, stepUp: 0.62,
  };
  root.rotation.order = 'YXZ';   // heading (Y) first, then the lie-down recline about the local X axis
  // Walkable height at (x,z): terrain function + tops of low furniture / platforms within step-up reach.
  P.groundAt = (x, z, feetY) => Math.max(walkH(x, z), col.groundAt(x, z, feetY === undefined ? P.pos.y : feetY, P.stepUp));
  P.teleport = (x, z, heading) => {
    P.pos.set(x, walkH(x, z), z); P.vel.set(0, 0, 0); P.vy = 0; P.onGround = true; P.speed = 0;
    if (heading !== undefined) P.heading = heading;
    root.position.copy(P.pos); root.rotation.set(0, P.heading, 0);
  };
  P.setSitting = (on) => {
    P.sitting = on; P.vel.set(0, 0, 0); P.speed = 0;
    if (on) { P.sittingBlend = 0; } else { P.pos.set(P.pos.x, walkH(P.pos.x, P.pos.z), P.pos.z); P.sitBlend = 0; P.ridePose = null; P.driveBlend = 0; }
  };
  // Resting on a bench ('sit') or a beach sun lounger ('lie'): the body is parked at the seat anchor and
  // cannot be pushed by movement input or collisions until endResting() is called (main.js handles the input).
  P.setResting = (info) => {
    P.resting = info; P.sitting = false; P.frozen = false;
    P.vel.set(0, 0, 0); P.speed = 0; P.vy = 0; P.onGround = true;
    P.pos.set(info.x, info.y, info.z); P.heading = info.heading;
    root.position.copy(P.pos);
  };
  P.endResting = () => {
    if (!P.resting) return false;
    P.resting = null; P.vel.set(0, 0, 0); P.speed = 0; P.vy = 0; P.onGround = true;
    P.restBlend = 0; P.lieBlend = 0;   // snap back to the normal pose — the caller teleports to the exit spot
    root.rotation.set(0, P.heading, 0);
    return true;
  };
  // Driving pose (jet ski): while seated with ridePose === 'jetski' both arms reach forward and grip the handlebar;
  // everything else (walk / run / jump / sit / balloons) is untouched.
  P.setRidePose = (kind) => { P.ridePose = kind || null; if (!kind) P.driveBlend = 0; };
  P.setBalloons = (on) => { P.hasBalloons = on; balloons.visible = on; };
  // One-shot gestures layered on top of the normal pose (walk / idle / sit): 'pet' crouches and pats the dog,
  // 'pickup' bends down to grab the disc off the ground, 'throw' winds up and whips the right arm forward to fling
  // the frisbee. The pose blends in and out by itself.
  P.playGesture = (kind, dur = 0.8) => { P.gesture = { kind, t: 0, dur }; };
  // Smoothly turn the character to face a world point (petting the dog / picking up the disc): the turn itself takes
  // `turn` seconds, then the body keeps facing that heading for `hold` seconds (1.05 s ≈ the pet gesture length).
  P.faceToward = (x, z, hold = 1.05, turn = 0.2) => {
    const dx = x - P.pos.x, dz = z - P.pos.z;
    if (Math.hypot(dx, dz) < 1e-3) return false;
    P.faceFrom = P.heading; P.faceTarget = Math.atan2(dx, dz);
    P.faceTurn = Math.min(turn, hold); P.faceDur = hold; P.faceT = hold;
    return true;
  };

  const _cand = { x: 0, z: 0 };
  function moveStep(h) {
    const vx = P.vel.x, vz = P.vel.z;
    const px = P.pos.x, pz = P.pos.z;
    _cand.x = px + vx * h; _cand.z = pz + vz * h;
    col.resolve(_cand, P.radius, P.pos.y, P.stepUp);
    // world bounds
    _cand.x = Math.min(WORLD.maxX, Math.max(WORLD.minX, _cand.x));
    _cand.z = Math.min(WORLD.maxZ, Math.max(WORLD.minZ, _cand.z));
    // deep water: slide along the shore instead of entering
    if (isDeepWater(_cand.x, _cand.z)) {
      let nx = _cand.x, nz = pz; if (isDeepWater(nx, nz)) { nx = px; nz = _cand.z; if (isDeepWater(nx, nz)) { nx = px; nz = pz; } }
      _cand.x = nx; _cand.z = nz;
    }
    P.distanceWalked += Math.hypot(_cand.x - px, _cand.z - pz);
    P.pos.x = _cand.x; P.pos.z = _cand.z;
  }

  // inp: { f, b, l, r, run, jump } — or analog { mf, ms } from the touch joystick (forward / strafe, -1..1)
  P.update = (dt, inp, camYaw, t) => {
    if (P.resting) {
      // resting: parked at the anchor, movement/collisions are ignored (main.js stands the player up on input)
      P.vel.set(0, 0, 0); P.speed = 0;
      P.pos.set(P.resting.x, P.resting.y, P.resting.z); P.heading = P.resting.heading;
      root.position.copy(P.pos);
      animate(dt, t);
      return;
    }
    if (P.sitting) { P.sitBlend += (1 - P.sitBlend) * Math.min(1, dt * 8); animate(dt, t); return; }
    if (P.frozen) { P.vel.set(0, 0, 0); P.speed = 0; animate(dt, t); return; }
    const analog = inp.mf !== undefined;
    const fwd = analog ? inp.mf : (inp.f ? 1 : 0) - (inp.b ? 1 : 0);
    const str = analog ? inp.ms : (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
    let dx = -sy * fwd + cy * str, dz = -cy * fwd - sy * str;
    const dl = Math.hypot(dx, dz);
    if (dl > 0.01) { dx /= dl; dz /= dl; }
    const running = !!inp.run && fwd > 0.1 && dl > 0.01;
    const boost = P.boost > 0 ? 1.28 : 1;
    // Joystick speed curve: deadzone ends at 0.12, full walk speed by 0.5 deflection (so a half push really walks at
    // 3 m/s instead of 1.5); running ignores the analog magnitude (touch「跑」toggle / rim push = full 6.6 m/s).
    const analogScale = Math.min(1, Math.max(0, (dl - 0.12) / 0.38));
    const speedScale = running ? 1 : analog ? analogScale : Math.min(1, dl);
    const targetSpeed = dl > 0.01 ? speedScale * (running ? P.runSpeed : P.walkSpeed) * boost : 0;
    const tx = dx * targetSpeed, tz = dz * targetSpeed;
    const k = (dl > 0.01 ? 12 : 14) * dt; const a = Math.min(1, k);
    P.vel.x += (tx - P.vel.x) * a; P.vel.z += (tz - P.vel.z) * a;
    if (Math.hypot(P.vel.x, P.vel.z) < 0.05 && dl < 0.01) { P.vel.x = 0; P.vel.z = 0; }
    // integrate horizontal movement with substeps
    const dist = Math.hypot(P.vel.x, P.vel.z) * dt;
    const steps = Math.max(1, Math.ceil(dist / 0.22));
    for (let i = 0; i < steps; i++) moveStep(dt / steps);
    // vertical (stepping up onto benches / planters / platforms is handled by groundAt + the step-up check)
    const gy = P.groundAt(P.pos.x, P.pos.z, P.pos.y);
    if (P.onGround) {
      if (inp.jump) { P.vy = P.jumpSpeed; P.onGround = false; }
      else if (gy < P.pos.y - 0.62) { P.onGround = false; P.vy = 0; }
      else P.pos.y += (gy - P.pos.y) * Math.min(1, dt * (gy > P.pos.y ? 44 : 16));
    }
    if (!P.onGround) {
      P.vy -= P.gravity * dt; P.pos.y += P.vy * dt;
      const gy2 = P.groundAt(P.pos.x, P.pos.z, Math.max(P.pos.y, gy));
      if (P.pos.y <= gy2 && P.vy <= 0) { P.pos.y = gy2; P.vy = 0; P.onGround = true; }
    }
    P.speed = Math.hypot(P.vel.x, P.vel.z);
    if (P.speed > 0.35) P.heading = lerpAngle(P.heading, Math.atan2(P.vel.x, P.vel.z), Math.min(1, dt * 11));
    // tweened turn-to-point (petting the dog / picking up the disc) overrides the movement heading while active
    if (P.faceT > 0) {
      P.faceT = Math.max(0, P.faceT - dt);
      const p = Math.min(1, (P.faceDur - P.faceT) / Math.max(0.05, P.faceTurn));
      P.heading = lerpAngle(P.faceFrom, P.faceTarget, p * p * (3 - 2 * p));
    }
    root.position.copy(P.pos); root.rotation.set(0, P.heading, 0);
    animate(dt, t);
  };

  function animate(dt, t) {
    const sp = P.speed;
    const runT = sp > 4.2 ? Math.min(1, (sp - 4.2) / 1.6) : 0;
    P.runBlend += (runT - P.runBlend) * Math.min(1, dt * 7);
    P.moveBlend += ((sp > 0.25 ? 1 : 0) - P.moveBlend) * Math.min(1, dt * 9);
    P.airBlend += ((P.onGround ? 0 : 1) - P.airBlend) * Math.min(1, dt * 10);
    P.sitBlend += ((P.sitting ? 1 : 0) - P.sitBlend) * Math.min(1, dt * 8);
    P.restBlend += (((P.resting && P.resting.kind === 'sit') ? 1 : 0) - P.restBlend) * Math.min(1, dt * 8);
    P.lieBlend += (((P.resting && P.resting.kind === 'lie') ? 1 : 0) - P.lieBlend) * Math.min(1, dt * 6);
    P.driveBlend += (((P.ridePose === 'jetski' && P.sitting) ? 1 : 0) - P.driveBlend) * Math.min(1, dt * 12);
    P.phase += dt * (2.2 * P.moveBlend + sp * 1.72);
    const sw = Math.sin(P.phase), cw = Math.cos(P.phase);
    const mb = P.moveBlend, rb = P.runBlend, ab = P.airBlend, sb = P.sitBlend;
    const rs = P.restBlend, lb = P.lieBlend;
    const amp = (0.52 + 0.45 * rb) * mb * (1 - ab);
    // --- legs ---
    const thighL = -sw * amp, thighR = sw * amp;
    const kneeL = (0.12 + (0.55 + 0.55 * rb) * Math.max(0, Math.sin(P.phase + 2.35))) * mb * (1 - ab) + 0.04;
    const kneeR = (0.12 + (0.55 + 0.55 * rb) * Math.max(0, Math.sin(P.phase + 2.35 + Math.PI))) * mb * (1 - ab) + 0.04;
    const jumpThigh = -0.55 - 0.25 * (P.vy > 0 ? 1 : 0), jumpKnee = 1.05;
    let legLx = thighL * (1 - ab) + jumpThigh * ab + (-1.42) * sb;
    let legRx = thighR * (1 - ab) + (jumpThigh - 0.12) * ab + (-1.42) * sb;
    let kneeLx = kneeL * (1 - ab) + jumpKnee * ab + 1.42 * sb;
    let kneeRx = kneeR * (1 - ab) + (jumpKnee - 0.12) * ab + 1.42 * sb;
    let legLz = 0.03 + 0.05 * sb, legRz = -0.03 - 0.05 * sb;
    let footLx = -0.05 + 0.3 * sw * mb * (1 - ab) - 0.2 * ab;
    let footRx = -0.05 - 0.3 * sw * mb * (1 - ab) - 0.2 * ab;
    // --- arms ---
    // Natural human arm swing: the upper arm swings fore/aft around the shoulder and stays beside the
    // torso; the elbow bends forward a moderate amount (a bit more on the forward swing). The total
    // forward reach is capped at ~87° from straight down so the forearm never points up past horizontal
    // (the old swing 1.0 rad + elbow 1.37 rad stacked into an overhead "raised arm" look). The jump
    // (air) pose keeps the arms down beside the body too — only slightly back/out, never raised; sitting /
    // balloon poses keep their dedicated angles.
    const armSwing = (0.36 + 0.22 * rb) * mb * (1 - ab);   // ±0.36 rad walking · ±0.58 rad (~33°) running
    const sL = sw, sR = -sw;                               // +1 = that arm swung back, -1 = forward (opposite its leg)
    const armL = sL * armSwing, armR = sR * armSwing;
    const bendBase = (0.26 + 0.52 * rb) * mb * (1 - ab);   // elbow: ~0.26 rad walking · ~0.78 rad running
    const bendFwd = (0.10 + 0.18 * rb) * mb * (1 - ab);    // extra bend when that arm swings forward
    const maxBend = Math.max(0, 1.52 - armSwing);          // armSwing + bend ≤ 1.52 rad (forearm at most horizontal)
    const bendL = Math.min(bendBase + bendFwd * Math.max(0, -sL), maxBend);
    const bendR = Math.min(bendBase + bendFwd * Math.max(0, -sR), maxBend);
    // jump / airborne: arms stay low at the sides (tiny back swing + small outward splay, light elbow bend)
    const airArmL = 0.12, airArmR = 0.07;                  // slightly back, well under shoulder height
    let armLx = armL + airArmL * ab + (-0.45) * sb;
    let armRx = armR + airArmR * ab + (-0.45) * sb;
    let armLz = 0.1 + 0.05 * mb - 0.07 * ab + 0.1 * sb;
    let armRz = -0.1 - 0.05 * mb + 0.07 * ab - 0.1 * sb;
    let foreLx = -bendL - 0.14 * ab - 0.9 * sb;
    let foreRx = -bendR - 0.14 * ab - 0.9 * sb;
    // right arm holds the balloon strings slightly raised when carrying them (also stays down in the air)
    if (P.hasBalloons) { armRx = -0.55 + sw * 0.08 * mb * (1 - ab) + 0.07 * ab; foreRx = -1.15; }
    // --- body ---
    const bob = Math.abs(sw) * 0.045 * mb * (0.6 + 0.8 * rb) * (1 - ab) + Math.sin(t * 1.9) * 0.007 * (1 - mb);
    let bodyY = bob - 0.36 * sb;
    let bodyRx = (0.05 + 0.14 * rb) * mb * (1 - ab) - 0.06 * ab + 0.06 * sb;
    let bodyRz = cw * 0.02 * mb * (1 - ab);
    let torsoY = -sw * 0.1 * mb * (0.5 + rb);
    let headX = -0.04 - 0.08 * rb * mb + 0.1 * ab + 0.08 * sb;
    // --- bench rest (rs): relaxed seated pose — pelvis lowered onto the seat, legs hanging with shins
    // nearly vertical, hands resting on the thighs, torso leaning back a touch against the backrest ---
    if (rs > 0) {
      const m = (a, b) => a + (b - a) * rs;
      legLx = m(legLx, -1.36); legRx = m(legRx, -1.36);
      kneeLx = m(kneeLx, 1.3); kneeRx = m(kneeRx, 1.3);
      legLz = m(legLz, 0.09); legRz = m(legRz, -0.09);
      footLx = m(footLx, 0.06); footRx = m(footRx, 0.06);
      armLx = m(armLx, -0.34); armRx = m(armRx, -0.34);
      armLz = m(armLz, 0.16); armRz = m(armRz, -0.16);
      foreLx = m(foreLx, -0.78); foreRx = m(foreRx, -0.78);
      bodyY = m(bodyY, -0.36);
      bodyRx = m(bodyRx, -0.05); bodyRz = m(bodyRz, 0);
      torsoY = m(torsoY, 0);
      headX = m(headX, 0.02);
    }
    // --- sun lounger rest (lb): lying on the back. root.rotation.x reclines the whole rig flat
    // (LIE_PITCH · lb: front faces up, feet at the foot end, head towards the backrest); the upper body
    // props up on the backrest via torso.rotation.x (LIE_RECLINE · lb) while knees bend slightly and the
    // arms rest relaxed out at the sides. Blending on top of the values above leaves every other pose
    // untouched when lb === 0. ---
    if (lb > 0) {
      const m = (a, b) => a + (b - a) * lb;
      legLx = m(legLx, -0.16); legRx = m(legRx, -0.24);
      kneeLx = m(kneeLx, 0.32); kneeRx = m(kneeRx, 0.46);
      legLz = m(legLz, 0.12); legRz = m(legRz, -0.12);
      footLx = m(footLx, 0.18); footRx = m(footRx, 0.18);
      armLx = m(armLx, -0.1); armRx = m(armRx, -0.1);
      armLz = m(armLz, 0.34); armRz = m(armRz, -0.34);
      foreLx = m(foreLx, -0.4); foreRx = m(foreRx, -0.4);
      bodyY = m(bodyY, 0);
      bodyRx = m(bodyRx, 0); bodyRz = m(bodyRz, 0);
      torsoY = m(torsoY, 0);
      headX = m(headX, 0.06);
    }
    // jet ski driving (db): both arms reach forward, elbows slightly bent, hands on the handlebar grips (blended in/out)
    const db = P.driveBlend;
    if (db > 0.001) {
      armLx += (-1.0 - armLx) * db;
      armLz += (-0.12 - armLz) * db;
      foreLx += (-0.42 - foreLx) * db;
      armRx += (-1.0 - armRx) * db;
      armRz += (0.12 - armRz) * db;
      foreRx += (-0.42 - foreRx) * db;
      bodyRx += 0.14 * db;   // lean slightly forward towards the handlebar
    }
    // --- one-shot gestures (pet the dog / throw the frisbee) ---
    const g = P.gesture;
    if (g) {
      g.t += dt;
      const p = Math.min(1, g.t / g.dur);
      if (p >= 1) P.gesture = null;
      if (g.kind === 'pet') {
        // crouch down and reach the right hand forward to pat the dog's head, small patting bob
        const w = Math.sin(Math.PI * p);
        const m = (a, b) => a + (b - a) * w;
        legLx = m(legLx, -0.98); legRx = m(legRx, -0.84);
        kneeLx = m(kneeLx, 1.18); kneeRx = m(kneeRx, 1.04);
        legLz = m(legLz, 0.1); legRz = m(legRz, -0.1);
        footLx = m(footLx, 0.06); footRx = m(footRx, 0.06);
        bodyY = m(bodyY, -0.3);
        bodyRx = m(bodyRx, 0.52);
        torsoY = m(torsoY, -0.12);
        armRx = m(armRx, -0.95 + Math.sin(g.t * 15) * 0.12);
        armRz = m(armRz, 0.24);
        foreRx = m(foreRx, -0.42);
        armLx = m(armLx, 0.18); armLz = m(armLz, 0.2); foreLx = m(foreLx, -0.3);
        headX = m(headX, 0.34);
      } else if (g.kind === 'pickup') {
        // bend down and reach the right hand to the ground to pick the disc up
        const w = Math.sin(Math.PI * p);
        const m = (a, b) => a + (b - a) * w;
        legLx = m(legLx, -0.9); legRx = m(legRx, -0.78);
        kneeLx = m(kneeLx, 1.08); kneeRx = m(kneeRx, 0.96);
        legLz = m(legLz, 0.1); legRz = m(legRz, -0.1);
        footLx = m(footLx, 0.06); footRx = m(footRx, 0.06);
        bodyY = m(bodyY, -0.24);
        bodyRx = m(bodyRx, 0.8);
        torsoY = m(torsoY, -0.1);
        armRx = m(armRx, -1.12); armRz = m(armRz, 0.18); foreRx = m(foreRx, -0.12);
        armLx = m(armLx, 0.3); foreLx = m(foreLx, -0.25);
        headX = m(headX, 0.45);
      } else if (g.kind === 'throw') {
        // wind-up (right arm back + torso twist) → forward whip → settle back to the resting pose
        let arm, twist;
        if (p < 0.32) { const w = p / 0.32; arm = 0.95 * w; twist = 0.26 * w; }
        else if (p < 0.58) { const w = (p - 0.32) / 0.26; const e = w * w * (3 - 2 * w); arm = 0.95 + (-1.75 - 0.95) * e; twist = 0.26 + (-0.34 - 0.26) * e; }
        else { const w = (p - 0.58) / 0.42; const e = w * w * (3 - 2 * w); arm = -1.75 * (1 - e); twist = -0.34 * (1 - e); }
        const env = p < 0.92 ? 1 : Math.max(0, (1 - p) / 0.08);
        armRx = armRx * (1 - env) + arm * env;
        armRz = armRz * (1 - env) + (-0.1) * env;
        foreRx = foreRx * (1 - env) + (-0.18) * env;
        torsoY += twist * env;
        bodyRx += 0.12 * env;
        bodyRz += -0.08 * env * (p < 0.6 ? 1 : -0.6);
      }
    }
    LL.leg.rotation.x = legLx; LR.leg.rotation.x = legRx;
    LL.knee.rotation.x = kneeLx; LR.knee.rotation.x = kneeRx;
    LL.leg.rotation.z = legLz; LR.leg.rotation.z = legRz;
    LL.foot.rotation.x = footLx; LR.foot.rotation.x = footRx;
    AL.arm.rotation.x = armLx; AR.arm.rotation.x = armRx;
    AL.arm.rotation.z = armLz; AR.arm.rotation.z = armRz;
    AL.fore.rotation.x = foreLx; AR.fore.rotation.x = foreRx;
    body.position.y = bodyY;
    body.rotation.x = bodyRx;
    body.rotation.z = bodyRz;
    torso.rotation.y = torsoY;
    torso.rotation.x = LIE_RECLINE * lb;
    head.rotation.x = headX;
    // While seated (rides: jet ski / ferris wheel / coaster …) the ride's seat or boat owns the root's facing:
    // boardRide() sets root.rotation to (0,0,0), so the rig points along the seat's +z (the boat's bow). Writing
    // P.heading here every frame twisted the rider sideways on the seat and froze the minimap arrow on their old
    // walking heading (the L→main merge lost this guard once; keep it). Resting (bench / lounger) is NOT sitting.
    if (!P.sitting) root.rotation.set(LIE_PITCH * lb, P.heading, 0);
    if (P.hasBalloons) { balloons.rotation.z = Math.sin(t * 1.7) * 0.07 + P.vel.x * 0.02; balloons.rotation.x = Math.sin(t * 1.3 + 1) * 0.06 + P.speed * 0.015; balloons.position.y = Math.sin(t * 2.1) * 0.04; }
  }
  // debug / verification: the rig groups + a cheap snapshot of the current limb angles
  P.rig = { AL, AR, LL, LR, torso, head, body, balloons };
  P.pose = () => ({
    armLx: AL.arm.rotation.x, armRx: AR.arm.rotation.x, armLz: AL.arm.rotation.z, armRz: AR.arm.rotation.z,
    foreLx: AL.fore.rotation.x, foreRx: AR.fore.rotation.x,
    legLx: LL.leg.rotation.x, legRx: LR.leg.rotation.x,
    kneeLx: LL.knee.rotation.x, kneeRx: LR.knee.rotation.x, legLz: LL.leg.rotation.z, legRz: LR.leg.rotation.z,
    footLx: LL.foot.rotation.x, footRx: LR.foot.rotation.x,
    bodyY: body.position.y, bodyRx: body.rotation.x, bodyRz: body.rotation.z,
    torsoY: torso.rotation.y, torsoRx: torso.rotation.x, headX: head.rotation.x, rootPitch: root.rotation.x,
    runBlend: P.runBlend, moveBlend: P.moveBlend, airBlend: P.airBlend, sitBlend: P.sitBlend,
    restBlend: P.restBlend, lieBlend: P.lieBlend, driveBlend: P.driveBlend, ridePose: P.ridePose, speed: P.speed,
    gesture: P.gesture ? P.gesture.kind : null, gestureP: P.gesture ? +(P.gesture.t / P.gesture.dur).toFixed(3) : 0,
    faceT: +P.faceT.toFixed(3),
  });
  // world-space bounding box of the body rig (balloons excluded) — debug / verification of the lying pose
  P.bbox = () => {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3(), tmp = new THREE.Box3();
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      for (let p = o; p; p = p.parent) if (p === balloons) return;   // skip the (hidden) balloon bunch
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      box.union(tmp);
    });
    return { min: [box.min.x, box.min.y, box.min.z], max: [box.max.x, box.max.y, box.max.z], size: [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z] };
  };
  P.balloonWorldPos = () => { const v = new THREE.Vector3(0.6, 2.6, 0); return balloons.localToWorld(v); };
  // world positions of the two hand centres (used to verify the handlebar grip pose)
  P.hands = () => [AL.hand.getWorldPosition(new THREE.Vector3()), AR.hand.getWorldPosition(new THREE.Vector3())];
  P.teleport(0, 123.2, Math.PI);
  return P;
}
