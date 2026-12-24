// Third-person player: procedural humanoid rig (1.7 m), kinematic controller with collisions,
// walk / run / jump / sit poses, and an optional balloon bunch.
import * as THREE from './vendor/three.module.js';
import { walkH, WORLD, waterDepth } from './world.js';
import { waveY } from './sea.js';

const UP = new THREE.Vector3(0, 1, 0);
// Root pitch while lying on the back on a sun lounger: -90° lays the whole body flat (front facing up, head
// towards the backrest / local -Z). The recline on a lounger comes from the torso joint (LIE_RECLINE, same
// direction as the tilted backrest) so the pelvis rests flush on the flat bed instead of the whole body
// being levered up around the feet.
const LIE_PITCH = -Math.PI / 2;
const LIE_RECLINE = 0.42;
// Swimming: the root pitches forward (positive X) to SWIM_PITCH (≈81°, nearly horizontal prone freestyle) while
// stroking, and SWIM_PITCH_TREAD (≈32°, upright lean, treading water) when there is no move input. The floating
// height is derived from the current pitch so the head stays a steady ~0.24–0.27 m above the local wave surface
// through the whole stroke ↔ tread transition (see update()). SWIM_SINK is only the initial/default offset.
const SWIM_PITCH = 1.42, SWIM_PITCH_TREAD = 0.55;
const SWIM_SINK = 0.18, SWIM_SINK_IDLE = 1.3;
// Water depth (m) hysteresis: waist-deep starts swimming, knee-deep stands back up on the seabed.
const SWIM_ENTER = 0.95, SWIM_EXIT = 0.72;
const lerpAngle = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

const LOOK_MAN = { skin: 0xf0c097, shirt: 0xe2604c, shirt2: 0xfff3dd, shorts: 0x22395f, pack: 0x1f8a86, hat: 0xf2b84b, hair: 0x3a2a22, shoe: 0xf6f2e8, sole: 0xd94f3d };
const LOOK_WOMAN = { skin: 0xf4c9a4, shirt: 0xf27c9a, shirt2: 0xfff3dd, shorts: 0x2f4a7a, pack: 0x7d5bb5, hat: 0xf2b84b, hair: 0x5a2f24, shoe: 0xf6f2e8, sole: 0xd94f3d };

export function createPlayer(scene, col, look = 'man') {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, ...o });
  const mSkin = mat(0xf0c097, { roughness: 0.7 }), mShirt = mat(0xe2604c), mShirt2 = mat(0xfff3dd), mShorts = mat(0x22395f),
    mShoe = mat(0xf6f2e8), mSole = mat(0xd94f3d), mHair = mat(0x3a2a22, { roughness: 0.9 }), mPack = mat(0x1f8a86),
    mHat = mat(0xf2b84b), mPupil = mat(0x241a16, { roughness: 0.25 }),
    mGlint = mat(0xffffff, { roughness: 0.1 }), mMouth = mat(0x8a3a30);
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = false; parent.add(mesh); return mesh; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  const root = new THREE.Group(); root.name = 'player'; scene.add(root);
  const body = new THREE.Group(); root.add(body);
  // pelvis / shorts
  add(body, B(0.36, 0.2, 0.23), mShorts, 0, 0.92, 0);   // depth 0.23 < shirt 0.25: coplanar waist faces z-fought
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
  // hair: smooth cap + scalloped fringe (three rounded lobes, middle one hangs lower) + back/sides to ear level
  add(head, new THREE.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.40), mHair, 0, 0.02, -0.01);
  add(head, new THREE.SphereGeometry(0.141, 16, 10, Math.PI * 0.95, Math.PI * 1.1, 0, Math.PI * 0.52), mHair, 0, 0.02, -0.01);
  for (const [fx, fy, fz] of [[-0.058, 0.086, 0.084], [0, 0.076, 0.099], [0.058, 0.086, 0.084]]) {
    const lobe = add(head, new THREE.SphereGeometry(0.042, 10, 8), mHair, fx, fy, fz);
    lobe.scale.set(1.35, 0.9, 0.45);
  }
  // face: ears + dot eyes + small nose + flat mouth, each half-embedded in the skull so nothing floats
  for (const sx of [-1, 1]) {
    const ear = add(head, new THREE.SphereGeometry(0.032, 8, 6), mSkin, sx * 0.125, -0.005, -0.005);
    ear.scale.set(0.42, 1.0, 0.72);
    const eye = add(head, new THREE.SphereGeometry(0.02, 10, 8), mPupil, sx * 0.046, 0.022, 0.119);
    eye.scale.set(0.9, 1.2, 0.6);
    add(head, new THREE.SphereGeometry(0.005, 6, 4), mGlint, sx * 0.046 - 0.006, 0.032, 0.131);
  }
  const nose = add(head, new THREE.SphereGeometry(0.026, 8, 6), mSkin, 0, -0.018, 0.132);
  nose.scale.set(1, 0.85, 0.9);
  const mouth = add(head, new THREE.SphereGeometry(0.026, 10, 6), mMouth, 0, -0.07, 0.112);
  mouth.scale.set(1, 0.32, 0.4);
  const manOnly = [
    add(head, new THREE.CylinderGeometry(0.2, 0.21, 0.03, 14), mHat, 0, 0.125, 0), // sun hat brim
    add(head, new THREE.CylinderGeometry(0.115, 0.135, 0.1, 14), mHat, 0, 0.17, 0),
  ];
  // woman-only: no hat — long back hair to the shoulders, two face-framing locks, a hair clip
  const womanOnly = [
    add(head, new THREE.SphereGeometry(0.145, 14, 10, Math.PI * 0.98, Math.PI * 1.04, Math.PI * 0.45, Math.PI * 0.5), mHair, 0, 0, -0.02),
  ];
  for (const sx of [-1, 1]) {
    const lock = add(head, new THREE.SphereGeometry(0.048, 8, 8), mHair, sx * 0.112, -0.065, 0.04);
    lock.scale.set(0.45, 1.7, 0.7);
    womanOnly.push(lock);
  }
  womanOnly.push(add(head, new THREE.SphereGeometry(0.022, 8, 6), mShirt, 0.098, 0.088, 0.055)); // hair clip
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
    pedalT: 0, pedalRate: 0,   // bicycle pedalling phase (legs alternate; rate = wheel cadence set by the bike)
    standBike: false, standBlend: 0,   // bicycle standing-pedal stance (Shift / touch 跑): body rises off the saddle
    sitting: false, ridePose: null, rideAct: null, rideActBlend: 0, boost: 0, hasBalloons: false, frozen: false, distanceWalked: 0,
    resting: null, restBlend: 0, lieBlend: 0,   // bench sit / lounger lie-down rest (see setResting)
    gesture: null,                              // one-shot gesture: { kind: 'pet' | 'pickup' | 'throw', t, dur }
    faceT: 0, faceDur: 0, faceTurn: 0.2, faceFrom: 0, faceTarget: 0,   // smooth turn-to-point (see faceToward)
    swimming: false, swimBlend: 0,               // floating / swimming in the sea (see update + animate)
    diving: false, diveBlend: 0, diveDepth: 2.9, oxygen: 20, oxygenMax: 20,   // diving under the surface + breath meter (s)
    fishing: false, fishBlend: 0,               // standing on shore / pier holding the fishing rod (see animate)
    lastShallow: { x: 0, z: 123.2, heading: Math.PI },   // last dry/shallow spot — cruise / teleport helpers return here
    walkSpeed: 3.0, runSpeed: 6.6, jumpSpeed: 5.6, gravity: 18, stepUp: 0.62,
    swimEnter: SWIM_ENTER, swimExit: SWIM_EXIT, swimSpeed: 2.0, swimFast: 3.6, swimSink: SWIM_SINK,
    swimSinkIdle: SWIM_SINK_IDLE, swimPitch: SWIM_PITCH, swimPhase: 0,
  };
  root.rotation.order = 'YXZ';   // heading (Y) first, then the lie-down recline about the local X axis
  // Walkable height at (x,z): terrain function + tops of low furniture / platforms within step-up reach.
  P.groundAt = (x, z, feetY) => Math.max(walkH(x, z), col.groundAt(x, z, feetY === undefined ? P.pos.y : feetY, P.stepUp));
  P.teleport = (x, z, heading) => {
    P.pos.set(x, walkH(x, z), z); P.vel.set(0, 0, 0); P.vy = 0; P.onGround = true; P.speed = 0;
    P.swimming = false; P.swimBlend = 0; P.diving = false; P.diveBlend = 0; P.oxygen = P.oxygenMax;
    if (heading !== undefined) P.heading = heading;
    if (walkH(x, z) > -0.3) P.lastShallow = { x, z, heading: P.heading };
    root.position.copy(P.pos); root.rotation.set(0, P.heading, 0);
  };
  // Drop any swim state immediately (ride / rest / cruise / teleport). Does not move the character.
  P.clearSwim = () => { P.swimming = false; P.swimBlend = 0; P.diving = false; P.diveBlend = 0; P.oxygen = P.oxygenMax; P.vy = 0; P.onGround = true; };
  // Space / the touch「跳」key while swimming: toggle diving under the surface (oxygen-limited, auto-surface)
  P.toggleDive = () => { if (!P.swimming) return false; P.diving = !P.diving; return P.diving; };
  P.setFishing = (on) => { P.fishing = !!on; };
  P.setSitting = (on) => {
    P.sitting = on; P.vel.set(0, 0, 0); P.speed = 0; P.clearSwim();
    if (on) { P.sittingBlend = 0; } else { P.pos.set(P.pos.x, walkH(P.pos.x, P.pos.z), P.pos.z); P.sitBlend = 0; P.ridePose = null; P.driveBlend = 0; P.rideAct = null; P.rideActBlend = 0; }
  };
  // Ride reaction pose while seated on a reactive ride (drop tower / pendulum), set every frame by main.js:
  //   up    = 0 → hands low on the lap bar / restraint, 1 → both arms thrown up in a V (same as the NPC riders)
  //   lift  = 0..1 → body lifts off the seat (airtime on the drop tower free fall)
  // Pass null / omit to return to the plain seated pose (all other rides are untouched).
  P.setRideAction = (a) => { P.rideAct = a && typeof a === 'object' ? { up: +a.up || 0, lift: +a.lift || 0, spread: a.spread ?? 1 } : null; };
  // Resting on a bench ('sit') or a beach sun lounger ('lie'): the body is parked at the seat anchor and
  // cannot be pushed by movement input or collisions until endResting() is called (main.js handles the input).
  P.setResting = (info) => {
    P.resting = info; P.sitting = false; P.frozen = false; P.clearSwim();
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
  // Driving pose (jet ski / bicycle / motorcycle): while seated with a ridePose both arms reach forward to the
  // handlebar grips; 'bike' also alternates the legs on the pedals, 'moto' tucks the knees against the tank.
  // Everything else (walk / run / jump / sit / balloons) is untouched.
  P.setRidePose = (kind) => { P.ridePose = kind || null; P.pedalRate = 0; if (!kind) P.driveBlend = 0; };
  P.setPedalRate = (r) => { P.pedalRate = +r || 0; };   // signed: negative when the bike rolls backwards
  // Bicycle drivetrain description (bike-local): bb = bottom bracket, crank = crank arm length, pedalX = pedal offset,
  // pedalTop / soleY / soleZ = pedal box top / ankle→sole / ankle→sole-forward offsets, rootInBike = rider root origin
  // inside the bike (boardRide puts it at seat local (0,-0.9,0)). The legs are solved with 2-bone IK so the shoes
  // sit exactly on the rotating pedals; P.pedalHook(phi) lets the bike spin its crank / pedals in the same frame.
  P.setBikePedals = (g) => { P.bikePedals = g || null; };
  P.pedalHook = null;
  // Motorcycle riding rig (moto-local): root origin, foot pegs, shoe offsets and handlebar grips. The moto pose uses
  // fixed leg angles (knees outside the tank, shoes on the pegs) + 2-bone arm IK so the hands stay on the grips
  // whatever the torso lean is.
  P.setMotoRig = (g) => { P.motoRig = g || null; };
  P.motoRig = null;
  P.setBalloons = (on) => { P.hasBalloons = on; balloons.visible = on; };
  // One-shot gestures layered on top of the normal pose (walk / idle / sit): 'pet' crouches and pats the dog.
  // The pose blends in and out by itself.
  P.playGesture = (kind, dur = 0.8) => { P.gesture = { kind, t: 0, dur }; };
  // Smoothly turn the character to face a world point (petting the dog): the turn itself takes `turn` seconds, then the
  // body keeps facing that heading for `hold` seconds (1.05 s ≈ the pet gesture length).
  P.faceToward = (x, z, hold = 1.05, turn = 0.2) => {
    const dx = x - P.pos.x, dz = z - P.pos.z;
    if (Math.hypot(dx, dz) < 1e-3) return false;
    P.faceFrom = P.heading; P.faceTarget = Math.atan2(dx, dz);
    P.faceTurn = Math.min(turn, hold); P.faceDur = hold; P.faceT = hold;
    return true;
  };

  const _cand = { x: 0, z: 0 };
// scratch objects for the bicycle leg IK (no per-frame allocation)
const _ikE = new THREE.Euler(), _ikQ = new THREE.Quaternion(), _ikM = new THREE.Matrix4();
  function moveStep(h) {
    const vx = P.vel.x, vz = P.vel.z;
    const px = P.pos.x, pz = P.pos.z;
    _cand.x = px + vx * h; _cand.z = pz + vz * h;
    col.resolve(_cand, P.radius, P.pos.y, P.stepUp);
    // world bounds
    _cand.x = Math.min(WORLD.maxX, Math.max(WORLD.minX, _cand.x));
    _cand.z = Math.min(WORLD.maxZ, Math.max(WORLD.minZ, _cand.z));
    // (no deep-water block any more: walking past the waterline wades in and update() switches to swimming
    // once the water is waist-deep — see the swimEnter / swimExit hysteresis below)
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
    // swimming: no run animation — Shift / the touch「跑」toggle (or rim push) becomes a faster stroke
    const swm = P.swimming;
    const running = !!inp.run && fwd > 0.1 && dl > 0.01 && !swm;
    const boost = P.boost > 0 ? 1.28 : 1;
    // Joystick speed curve: deadzone ends at 0.12, full walk speed by 0.5 deflection (so a half push really walks at
    // 3 m/s instead of 1.5); running ignores the analog magnitude (touch「跑」toggle / rim push = full 6.6 m/s).
    const analogScale = Math.min(1, Math.max(0, (dl - 0.12) / 0.38));
    const speedScale = running ? 1 : analog ? analogScale : Math.min(1, dl);
    const moveSpeed = swm ? (inp.run ? P.swimFast : P.swimSpeed) : (running ? P.runSpeed : P.walkSpeed);
    const targetSpeed = dl > 0.01 ? speedScale * moveSpeed * boost : 0;
    const tx = dx * targetSpeed, tz = dz * targetSpeed;
    const k = (dl > 0.01 ? (swm ? 8 : 12) : (swm ? 6 : 14)) * dt; const a = Math.min(1, k);
    P.vel.x += (tx - P.vel.x) * a; P.vel.z += (tz - P.vel.z) * a;
    if (Math.hypot(P.vel.x, P.vel.z) < 0.05 && dl < 0.01) { P.vel.x = 0; P.vel.z = 0; }
    // integrate horizontal movement with substeps
    const dist = Math.hypot(P.vel.x, P.vel.z) * dt;
    const steps = Math.max(1, Math.ceil(dist / 0.22));
    for (let i = 0; i < steps; i++) moveStep(dt / steps);
    // --- water: wading past waist depth (hysteresis SWIM_ENTER / SWIM_EXIT) starts swimming; coming back into the
    // shallows stands the character up on the seabed. Islands' sand domes (> -0.12 m all around the rim) are walked
    // straight out of the water; land / plazas / pier are never deep enough to trigger it. ---
    const depth = waterDepth(P.pos.x, P.pos.z);
    if (!P.swimming && depth > P.swimEnter) P.swimming = true;
    else if (P.swimming && depth < P.swimExit) P.swimming = false;
    if (!P.swimming) P.diving = false;
    // vertical: swimming floats on the wave surface (SWIM_SINK below it) instead of standing on the seabed
    // (stepping up onto benches / planters / platforms is handled by groundAt + the step-up check)
    const gy = P.groundAt(P.pos.x, P.pos.z, P.pos.y);
    if (P.swimming) {
      P.onGround = true; P.vy = 0;
      if (P.diving) {
        // diving: sink to diveDepth below the surface (but never through the seabed); oxygen runs down and
        // hitting 0 forces the character back up to the surface (no drowning / death)
        const seabed = walkH(P.pos.x, P.pos.z), surf = waveY(P.pos.x, P.pos.z, t);
        const target = Math.max(seabed + 0.45, surf - P.diveDepth);
        P.pos.y += (target - P.pos.y) * Math.min(1, dt * 2.8);
        P.oxygen = Math.max(0, P.oxygen - dt);
        if (P.oxygen <= 0) P.diving = false;
      } else {
        // Keep the head a steady height above the local wave surface whatever the body pitch / move state is:
        // head-centre height above the root = 1.576·cos(pitch) + 0.23·sin(pitch) (torso arch −0.38 rad). That
        // makes the flat-swim ↔ upright-tread transition settle smoothly without the head ever dipping under water.
        // Stroking bobs with the kick; treading bobs gently up and down.
        const act = P.moveBlend;
        const hp = P.swimPitch;
        const headRel = 1.576 * Math.cos(hp) + 0.23 * Math.sin(hp);
        const clearance = 0.27 * act + 0.24 * (1 - act);
        const bob = 0.02 * Math.sin(P.swimPhase * 2) * act + 0.05 * Math.sin(t * 2.1) * (1 - act);
        const floatY = waveY(P.pos.x, P.pos.z, t) + clearance - headRel + bob;
        P.pos.y += (floatY - P.pos.y) * Math.min(1, dt * 8);
        P.oxygen = Math.min(P.oxygenMax, P.oxygen + dt * 2.5);
      }
    } else {
      P.diving = false; P.oxygen = P.oxygenMax;
      if (P.onGround) {
        if (inp.jump) { P.vy = P.jumpSpeed; P.onGround = false; }   // no jumping while swimming (branch above)
        else if (gy < P.pos.y - 0.62) { P.onGround = false; P.vy = 0; }
        else P.pos.y += (gy - P.pos.y) * Math.min(1, dt * (gy > P.pos.y ? 44 : 16));
      }
      if (!P.onGround) {
        P.vy -= P.gravity * dt; P.pos.y += P.vy * dt;
        // diving / dropping into deep water (pier, island jump): break at the surface and start swimming
        if (P.vy < 0 && depth > P.swimEnter && P.pos.y < waveY(P.pos.x, P.pos.z, t) - P.swimSink) {
          P.swimming = true; P.onGround = true; P.vy = 0;
        } else {
          const gy2 = P.groundAt(P.pos.x, P.pos.z, Math.max(P.pos.y, gy));
          if (P.pos.y <= gy2 && P.vy <= 0) { P.pos.y = gy2; P.vy = 0; P.onGround = true; }
        }
      }
    }
    P.speed = Math.hypot(P.vel.x, P.vel.z);
    if (P.speed > 0.35) P.heading = lerpAngle(P.heading, Math.atan2(P.vel.x, P.vel.z), Math.min(1, dt * (P.swimming ? 6 : 11)));
    // tweened turn-to-point (petting the dog / picking up the disc) overrides the movement heading while active
    if (P.faceT > 0) {
      P.faceT = Math.max(0, P.faceT - dt);
      const p = Math.min(1, (P.faceDur - P.faceT) / Math.max(0.05, P.faceTurn));
      P.heading = lerpAngle(P.faceFrom, P.faceTarget, p * p * (3 - 2 * p));
    }
    // remember the last dry / knee-deep spot so cruise / teleport helpers can put the player back on the shore
    if (!P.swimming && depth < 0.25 && P.onGround) { P.lastShallow.x = P.pos.x; P.lastShallow.z = P.pos.z; P.lastShallow.heading = P.heading; }
    root.position.copy(P.pos); root.rotation.set(0, P.heading, 0);
    animate(dt, t);
  };

  function animate(dt, t) {
    // While seated on a ride (jet ski / bike / moto / ferris …) the walk-run cycle must stay completely off:
    // the vehicle keeps P.speed = travel speed (the dog uses it, the minimap arrow reads the root matrix), and
    // feeding that speed into the gait added the whole walking bob / torso sway / limb swing on top of the sit
    // pose — at 14 m/s that showed up as a high-frequency shake of the rider. Gate the gait instead.
    const sp = P.sitting ? 0 : P.speed;
    const runT = (!P.swimming && sp > 4.2) ? Math.min(1, (sp - 4.2) / 1.6) : 0;
    P.runBlend += (runT - P.runBlend) * Math.min(1, dt * 7);
    P.swimBlend += ((P.swimming ? 1 : 0) - P.swimBlend) * Math.min(1, dt * 6);
    P.diveBlend += ((P.diving ? 1 : 0) - P.diveBlend) * Math.min(1, dt * 4);
    P.fishBlend += ((P.fishing ? 1 : 0) - P.fishBlend) * Math.min(1, dt * 10);
    P.moveBlend += ((sp > 0.25 ? 1 : 0) - P.moveBlend) * Math.min(1, dt * 9);
    P.airBlend += ((P.onGround ? 0 : 1) - P.airBlend) * Math.min(1, dt * 10);
    P.sitBlend += ((P.sitting ? 1 : 0) - P.sitBlend) * Math.min(1, dt * 8);
    P.restBlend += (((P.resting && P.resting.kind === 'sit') ? 1 : 0) - P.restBlend) * Math.min(1, dt * 8);
    P.lieBlend += (((P.resting && P.resting.kind === 'lie') ? 1 : 0) - P.lieBlend) * Math.min(1, dt * 6);
    P.driveBlend += (((P.ridePose && P.sitting) ? 1 : 0) - P.driveBlend) * Math.min(1, dt * 12);
    if (P.ridePose === 'bike' && P.sitting) P.pedalT += dt * P.pedalRate;   // signed cadence: pedals reverse when backing up
    P.standBlend += (((P.ridePose === 'bike' && P.sitting && P.standBike) ? 1 : 0) - P.standBlend) * Math.min(1, dt * 8);
    P.phase += dt * (2.2 * P.moveBlend + sp * 1.72);
    // swimming stroke clock, decoupled from the walk cycle: a relaxed freestyle tempo — 2.0 m/s → 4.4 rad/s
    // (1.43 s per full arm cycle), 3.6 m/s → 6.0 rad/s (1.05 s), i.e. slower than the old 0.89 s / 0.64 s
    if (P.swimming) P.swimPhase += dt * (2.2 + sp * 1.1);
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
    let armLy = 0, armRy = 0, foreLy = 0, foreRy = 0;   // shoulder / elbow twist (treading water sculling only)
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
    let bodyZ = 0;   // bicycle standing-pedal stance shifts the pelvis forward over the crank
    let bodyRx = (0.05 + 0.14 * rb) * mb * (1 - ab) - 0.06 * ab + 0.06 * sb;
    let bodyRz = cw * 0.02 * mb * (1 - ab);
    let torsoY = -sw * 0.1 * mb * (0.5 + rb);
    let torsoRx = LIE_RECLINE * lb;   // torso joint pitch (lounger recline; motorcycle adds its racing lean)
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
    // driving poses (db): both arms reach forward, elbows slightly bent, hands on the handlebar grips (blended in/out).
    //   'jetski' — seated on the watercraft, lean +0.14
    //   'bike'   — upright-ish on the bicycle, legs alternate on the pedals (pedalT driven by wheel speed)
    //   'moto'   — tucked behind the bars, knees gripping the tank, lean +0.26
    const db = P.driveBlend;
    if (db > 0.001) {
      const rp = P.ridePose;
      if (rp === 'bike') {
        // two forms: seated (stb = 0) and standing on the pedals (stb = 1, Shift / touch 跑 / joystick to the rim).
        // Standing lifts the pelvis off the saddle and moves it forward over the crank, leans the torso further
        // over the bars and adds a gentle side-to-side rock. Legs are solved with 2-bone IK onto the rotating
        // pedals below (so both seated and standing keep the shoes flat on the pedal surfaces at every crank angle).
        const ps = Math.sin(P.pedalT);
        const stb = P.standBlend;
        // arm angles solved so the hands land on the grips for the lower saddle (seated) and the raised, more
        // leaned torso (standing): upper arm hangs, elbow bent so the forearm reaches the bar
        const ax = -0.09 - 0.286 * stb;
        const af = -1.51 + 0.196 * stb;
        armLx += (ax - armLx) * db;
        armLz += (0.0 - armLz) * db;
        foreLx += (af - foreLx) * db;
        armRx += (ax - armRx) * db;
        armRz += (0.0 - armRz) * db;
        foreRx += (af - foreRx) * db;
        // relaxed fallback leg pose (also what the IK blends from when boardRide first switches the pose on)
        legLx += ((-1.05 + 0.35 * ps) - legLx) * db;
        legRx += ((-1.05 - 0.35 * ps) - legRx) * db;
        kneeLx += ((1.1 - 0.3 * ps) - kneeLx) * db;
        kneeRx += ((1.1 + 0.3 * ps) - kneeRx) * db;
        legLz += (0.04 - legLz) * db; legRz += (-0.04 - legRz) * db;
        footLx += (-0.1 - footLx) * db; footRx += (-0.1 - footRx) * db;
        bodyY += ((-0.36 + 0.16 * stb) - bodyY) * db;   // saddle → standing on the pedals (+0.16 m)
        bodyZ += -0.31 * stb * db;                      // standing: pivot shifts back so the tilted torso keeps the hips over the crank
        bodyRx += (0.19 + 0.23 * stb) * db;             // lean forward toward the handlebar (more when standing)
        bodyRz += 0.055 * ps * stb * db;                // side-to-side rock while standing on the pedals
        torsoY += (0.04 + 0.05 * stb) * ps * db;        // slight side sway with each pedal stroke
        // --- 2-bone leg IK onto the pedals (sagittal plane per leg, splay about Z so the shoe hits the pedal X) ---
        const bp = P.bikePedals;
        if (bp && db > 0.001) {
          const L1 = 0.42, L2 = 0.4;                     // hip → knee pivot, knee pivot → ankle (character rig)
          _ikE.set(bodyRx, 0, bodyRz, 'XYZ'); _ikQ.setFromEuler(_ikE); _ikM.makeRotationFromQuaternion(_ikQ);
          const me = _ikM.elements;                      // column-major rotation matrix (body → root-local)
          const bx = 0, by = bodyY, bz = bodyZ;          // body origin in root-local
          for (let li = 0; li < 2; li++) {
            const side = li === 0 ? -1 : 1;              // li 0 = LL (leg at −x), li 1 = LR (leg at +x)
            // Forward pedalling = the crank turns the same way as the rolling wheels: rotation.x = +φ about the bottom
            // bracket (clockwise seen from the bike's right side −x): a pedal goes top → front(+z) → bottom → back.
            // Crank-mesh local point (0,0,+crank) rotates to (y,z) = (−crank·sinφ, +crank·cosφ); the −x pedal is π behind.
            const ph = P.pedalT + (side > 0 ? 0 : Math.PI);
            const pedX = side * bp.pedalX;
            const pedY = bp.bb[1] - bp.crank * Math.sin(ph);
            const pedZ = bp.bb[2] + bp.crank * Math.cos(ph);
            // ankle target (root-local) so the sole bottom (foot-local (0, −soleY, soleZ)) rests on the pedal top:
            const tx = pedX - bp.rootInBike[0];
            const ty = pedY + bp.pedalTop + bp.soleY - bp.rootInBike[1];
            const tz = pedZ - bp.soleZ - bp.rootInBike[2];
            // world (root-local) offset → body-local: Rᵀ · (t − bodyOrigin)
            const vx = tx - bx, vy = ty - by, vz = tz - bz;
            const lx = me[0] * vx + me[1] * vy + me[2] * vz;
            const ly = me[4] * vx + me[5] * vy + me[6] * vz;
            const lz = me[8] * vx + me[9] * vy + me[10] * vz;
            const hipY = 0.88, hipX = side * 0.105;
            const dy = ly - hipY, dz = lz, dx = lx - hipX;
            const d = Math.hypot(dy, dz);
            const dc = Math.min(L1 + L2 - 0.012, Math.max(Math.abs(L1 - L2) + 0.03, d));
            const thV = Math.atan2(-dz, -dy);
            const thK = Math.acos(Math.min(1, Math.max(-1, (dc * dc - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
            const th1 = thV - Math.atan2(L2 * Math.sin(thK), L1 + L2 * Math.cos(thK));
            // lateral splay: the shoe X follows the pedal X. Rz(γ) is applied before every Rx on the leg chain, so the
            // lateral shift of the ankle is sinγ · (L1 + L2·cos θk) (the shin contributes its sagittal projection).
            const gam = Math.asin(Math.min(0.5, Math.max(-0.5, dx / Math.max(0.2, L1 + L2 * Math.cos(thK)))));
            // keep the shoe level in the bike frame: bodyRx + leg + knee + foot = 0
            const ft = -(bodyRx + th1 + thK);
            if (li === 0) {
              legLx += (th1 - legLx) * db; kneeLx += (thK - kneeLx) * db; legLz += (gam - legLz) * db; footLx += (ft - footLx) * db;
            } else {
              legRx += (th1 - legRx) * db; kneeRx += (thK - kneeRx) * db; legRz += (gam - legRz) * db; footRx += (ft - footRx) * db;
            }
          }
        }
      } else if (rp === 'moto') {
        // Moto riding pose: sport-bike tuck from the waist forward (bodyRx 0.06 → 0.54) while a backward bodyZ shift
        // keeps the hips over the rear seat pad behind the tank; a bit more torso lean (torsoRx +0.34) puts the
        // shoulders within reach of the bars and the head lifts to look ahead. Legs: knees out over the pegged
        // tank sides (splay ±0.29), knee bend 0.95 rad, shoes flat on the foot pegs; hands are solved by arm IK.
        bodyZ += -0.56 * db;
        bodyRx += 0.48 * db;
        torsoRx += 0.34 * db;
        headX -= 0.52 * db;
        legLx += (-1.28 - legLx) * db; legRx += (-1.28 - legRx) * db;
        kneeLx += (0.95 - kneeLx) * db; kneeRx += (0.95 - kneeRx) * db;
        legLz += (-0.37 - legLz) * db; legRz += (0.37 - legRz) * db;
        footLx += (-0.21 - footLx) * db; footRx += (-0.21 - footRx) * db;
        const mg = P.motoRig;
        if (mg && db > 0.001) {
          // 2-bone arm IK (upper 0.30, fore+hand 0.29): shoulder in root-local → target grip in torso-local
          const AL1 = 0.30, AL2 = 0.29, totalRx = bodyRx + torsoRx;
          const ct = Math.cos(totalRx), stn = Math.sin(totalRx), cb = Math.cos(bodyRx), sb2 = Math.sin(bodyRx), ctr = Math.cos(torsoRx), str = Math.sin(torsoRx);
          // body origin in root-local = (0, bodyY, bodyZ); torso joint at body-local (0,1.0,0); shoulder at torso-local (±0.265,0.42,0)
          // shoulder (body-local) = (side·0.265, 1.0 + 0.42·cos(torsoRx), 0.42·sin(torsoRx)); then rotated by bodyRx
          const sy0 = 1.0 + 0.42 * ctr, sz0 = 0.42 * str;
          const shY = bodyY + sy0 * cb - sz0 * sb2, shZ = bodyZ + sy0 * sb2 + sz0 * cb;
          for (let ai = 0; ai < 2; ai++) {
            const side = ai === 0 ? -1 : 1;
            const grip = ai === 0 ? mg.gripL : mg.gripR;
            const shX = side * 0.265;
            // grip target in root-local, then into the arm's (torso-local) frame relative to the shoulder
            const tx = grip[0] - mg.rootInBike[0] - shX;
            const ty = grip[1] - mg.rootInBike[1] - shY;
            const tz = grip[2] - mg.rootInBike[2] - shZ;
            const vx = tx, vy = ty * ct + tz * stn, vz = -ty * stn + tz * ct;   // Rx(−totalRx) · t
            const d = Math.hypot(vy, vz);
            const dc = Math.min(AL1 + AL2 - 0.012, Math.max(Math.abs(AL1 - AL2) + 0.03, d));
            const thV = Math.atan2(-vz, -vy);
            const bend = Math.acos(Math.min(1, Math.max(-1, (dc * dc - AL1 * AL1 - AL2 * AL2) / (2 * AL1 * AL2))));
            const th1 = thV + Math.atan2(AL2 * Math.sin(bend), AL1 + AL2 * Math.cos(bend));   // upper arm (elbow back/down)
            const fore = -bend;
            const splay = Math.asin(Math.min(0.6, Math.max(-0.6, vx / Math.max(0.1, AL1 + AL2 * Math.cos(bend)))));
            if (ai === 0) { armLx += (th1 - armLx) * db; foreLx += (fore - foreLx) * db; armLz += (splay - armLz) * db; }
            else { armRx += (th1 - armRx) * db; foreRx += (fore - foreRx) * db; armRz += (splay - armRz) * db; }
          }
        } else {
          armLx += (-0.88 - armLx) * db;
          armLz += (-0.05 - armLz) * db;
          foreLx += (-0.22 - foreLx) * db;
          armRx += (-0.88 - armRx) * db;
          armRz += (0.05 - armRz) * db;
          foreRx += (-0.22 - foreRx) * db;
        }
      } else {
        armLx += (-1.0 - armLx) * db;
        armLz += (-0.12 - armLz) * db;
        foreLx += (-0.42 - foreLx) * db;
        armRx += (-1.0 - armRx) * db;
        armRz += (0.12 - armRz) * db;
        foreRx += (-0.42 - foreRx) * db;
        bodyRx += 0.14 * db;   // lean slightly forward towards the handlebar
      }
    }
    // ride reaction pose (drop tower / pendulum): blended in over the seated pose. `up` drives both arms from
    // "holding the lap bar" (upper arm forward ~-0.95, elbow bent ~-0.70, hands over the thighs) up to the NPC
    // riders' overhead V (-2.50, elbow almost straight, arms out ±0.36); `lift` raises the body off the seat.
    // rideActBlend fades back to 0 as soon as the player leaves the ride or rides anything else → no effect elsewhere.
    P.rideActBlend += (((P.rideAct && P.sitting) ? 1 : 0) - P.rideActBlend) * Math.min(1, dt * 12);
    const rab = P.rideActBlend;
    if (rab > 0.001) {
      const ra = P.rideAct || { up: 0, lift: 0, spread: 1 };
      const up = Math.max(0, Math.min(1, ra.up)), lift = Math.max(0, Math.min(1, ra.lift)), sp = Math.max(0, Math.min(1, ra.spread));
      const aX = -0.95 - 1.55 * up;                 // upper arm: holding → overhead
      const aZ = 0.10 + (0.26 + 0.12 * sp) * up;    // outward splay in the V
      const aF = -0.70 + 0.55 * up;                 // elbow: bent → nearly straight
      armLx += (aX - armLx) * rab; armRx += (aX - armRx) * rab;
      armLz += (aZ - armLz) * rab; armRz += (-aZ - armRz) * rab;
      foreLx += (aF - foreLx) * rab; foreRx += (aF - foreRx) * rab;
      bodyY += 0.30 * lift * rab;                   // airtime: pelvis rises off the cushion
      bodyRx += (-0.05 * up) * rab;                 // slight lean back with arms up
      headX += (-0.10 * up) * rab;                  // look up / mouth-to-the-sky tilt
    }
    // --- one-shot gestures (pet the dog) ---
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
      }
    }
    // fishing (fb): standing on the shore / pier holding the rod — both arms reach forward, light elbow bend,
    // torso leans forward a touch; blended in/out so every other pose is untouched when fb = 0
    const fb = P.fishBlend;
    if (fb > 0.001) {
      armLx += (-0.95 - armLx) * fb; armLz += (0.14 - armLz) * fb; foreLx += (-0.55 - foreLx) * fb;
      armRx += (-1.15 - armRx) * fb; armRz += (-0.1 - armRz) * fb; foreRx += (-0.5 - foreRx) * fb;
      bodyRx += 0.04 * fb;
    }
    // --- swimming (swb): freestyle crawl on the surface when moving, gentle treading water when still.
    // Root pitch SWIM_PITCH (≈81°) lays the body prone along the water (0.78× when treading → more upright); the
    // torso arches back a little so chest and head lift clear of the surface; one arm cycle = underwater pull
    // (overhead → hip through straight down, high-elbow catch) + over-the-water recovery (hip → out behind the
    // back → overhead, elbow bent high, hand relaxed); flutter kick at twice the arm rate with slightly bent
    // knees; the whole body rolls ±0.3 rad with the stroke. Blended last so walk / run / jump / sit / lie /
    // jetski angles are untouched whenever swb = 0. ---
    const swb = P.swimBlend;
    let swimRoll = 0, swimArch = 0;
    if (swb > 0.001) {
      const m = (a, b) => a + (b - a) * swb;
      const TAU = Math.PI * 2;
      // diving keeps the body prone / paddling even without move input; otherwise moving = crawl, idle = treading
      const act = P.diving ? Math.max(P.moveBlend, 0.78) : P.moveBlend;
      const cyc = (v) => ((v % TAU) + TAU) % TAU;
      // one arm at stroke phase a ∈ [0, 2π): 0..π pull (underwater), π..2π recovery (over the back, out of the water)
      const armAt = (a) => {
        if (a < Math.PI) {
          const p = a / Math.PI;                     // 0 entry overhead → 1 push finished at the hip
          return {
            x: -Math.PI + a,                         // shoulder: -π (overhead) → -π/2 (straight down) → 0 (hip)
            bend: 0.14 + 1.05 * Math.sin(Math.PI * Math.pow(p, 0.72)),   // high-elbow catch, then straightens to push
            out: 0.16 + 0.3 * Math.sin(Math.PI * Math.pow(p, 0.8)),      // elbow out to the side during the catch
          };
        }
        const q = (a - Math.PI) / Math.PI;           // recovery: hip → out behind the back → overhead
        return {
          x: a - Math.PI,
          bend: 0.12 + 1.4 * Math.sin(Math.PI * Math.pow(q, 0.85)),      // relaxed high elbow, extends into the entry
          out: 0.55 + 0.12 * Math.sin(Math.PI * q),                      // arm clears the head / hat on the way round
        };
      };
      const u = P.swimPhase;
      const aL = armAt(cyc(u)), aR = armAt(cyc(u + Math.PI));
      // treading (act → 0): upright-ish, NO forward drive. Hands scull in front of the chest at waist height:
      // upper arms stay near the body (slightly forward / out), elbows bent so the forearms sit ~horizontal,
      // and a small shoulder + elbow twist sweeps the hands side to side like a windscreen wiper (mirrored
      // left / right with a 0.3 rad lag). Legs do an alternating eggbeater / bicycle kick: one thigh lifts
      // forward with the knee bent while the other leg pushes down and extends. Frequencies are slow and soft.
      const wH = 3.0, wL = 5.0;
      const scL = Math.sin(t * wH), scR = Math.sin(t * wH + 0.3);
      const scL2 = Math.sin(t * wH + 0.6), scR2 = Math.sin(t * wH + 0.9);
      armLx = m(armLx, aL.x * act + (-0.46 + 0.07 * scL) * (1 - act));
      armRx = m(armRx, aR.x * act + (-0.44 + 0.07 * scR) * (1 - act));
      armLy = m(armLy, 0.50 * scL * (1 - act));             // shoulder twist: forearm sweeps sideways
      armRy = m(armRy, -0.50 * scR * (1 - act));
      armLz = m(armLz, aL.out * act + (0.34 + 0.05 * scL) * (1 - act));
      armRz = m(armRz, -(aR.out * act + (0.34 + 0.05 * scR) * (1 - act)));
      foreLx = m(foreLx, -aL.bend * act + (-1.22 + 0.12 * scL2) * (1 - act));
      foreRx = m(foreRx, -aR.bend * act + (-1.20 + 0.12 * scR2) * (1 - act));
      foreLy = m(foreLy, 0.26 * scL2 * (1 - act));
      foreRy = m(foreRy, -0.26 * scR2 * (1 - act));
      // legs: flutter kick while stroking / alternating eggbeater-bicycle kick when treading.
      // The body root leans forward 0.55 rad, so leg rotation.x = (world thigh angle from straight down) − 0.55:
      //   lift = 1 (knee up): thigh ~50° forward of vertical (leg.rotation.x −1.42), knee bent ~97° (1.70),
      //                       shin dropping back-down, foot tucked under the hip, toes dangling;
      //   lift = 0 (push down): thigh ~10° behind vertical (−0.37), knee almost straight (0.15), foot deep & back.
      // liftL / liftR are exact antiphase → one knee lifts forward while the other leg pushes down & extends.
      // wL = 5.0 rad/s → one full cycle per leg every 1.26 s; legs spread ±0.20 rad so they never touch.
      const kick = Math.sin(u * 2), kick2 = Math.sin(u * 2 - 0.9);
      const legKickL = 0.26 + 0.18 * kick, legKickR = 0.26 - 0.18 * kick;
      const kneeKickL = 0.15 + 0.38 * Math.max(0, -kick2), kneeKickR = 0.15 + 0.38 * Math.max(0, kick2);
      const liftL = 0.5 + 0.5 * Math.sin(t * wL);           // 1 = left knee lifted forward, 0 = left leg pushing down
      const liftR = 0.5 - 0.5 * Math.sin(t * wL);           // exact antiphase
      legLx = m(legLx, legKickL * act + (-0.37 - 1.05 * liftL) * (1 - act));
      legRx = m(legRx, legKickR * act + (-0.37 - 1.05 * liftR) * (1 - act));
      kneeLx = m(kneeLx, kneeKickL * act + (0.15 + 1.55 * liftL) * (1 - act));
      kneeRx = m(kneeRx, kneeKickR * act + (0.15 + 1.55 * liftR) * (1 - act));
      // NOTE: leg.rotation.z > 0 swings the foot toward body-local +x = the character's RIGHT, so outward spread
      // is negative for the left leg and positive for the right (positive on both sides would cross the legs).
      legLz = m(legLz, -(0.055 * act + 0.20 * (1 - act))); legRz = m(legRz, 0.055 * act + 0.20 * (1 - act));
      footLx = m(footLx, 0.42 * act + (0.35 + 0.35 * (1 - liftL)) * (1 - act));
      footRx = m(footRx, 0.42 * act + (0.35 + 0.35 * (1 - liftR)) * (1 - act));
      bodyY = m(bodyY, 0.015 * Math.sin(u * 2) * act);
      bodyRx = m(bodyRx, 0.03 * Math.sin(u * 2) * act);
      bodyRz = m(bodyRz, 0);
      torsoY = m(torsoY, 0.07 * Math.sin(u) * act + 0.05 * Math.sin(t * 2.4) * (1 - act));   // shoulder reach / gentle tread sway
      headX = m(headX, -0.78 + 0.53 * (1 - act));                      // face forward, above the surface
      swimRoll = (0.3 * Math.sin(u) * act + 0.09 * Math.sin(t * 2.4) * (1 - act)) * swb;
      swimArch = -0.38;
      // prone freestyle when stroking, leaning upright (≈32°) when treading; diving tilts the body level / nose-down
      P.swimPitch = SWIM_PITCH_TREAD + (SWIM_PITCH - SWIM_PITCH_TREAD) * act + 0.02 * Math.sin(u * 2) * act + 0.26 * P.diveBlend;
    } else {
      P.swimPitch = SWIM_PITCH;
    }
    LL.leg.rotation.x = legLx; LR.leg.rotation.x = legRx;
    LL.knee.rotation.x = kneeLx; LR.knee.rotation.x = kneeRx;
    LL.leg.rotation.z = legLz; LR.leg.rotation.z = legRz;
    LL.foot.rotation.x = footLx; LR.foot.rotation.x = footRx;
    // spin the bicycle crank + pedals in lock-step with the pedalling legs (same frame as the IK above)
    if (P.pedalHook && P.ridePose === 'bike' && P.sitting) P.pedalHook(P.pedalT);
    AL.arm.rotation.x = armLx; AR.arm.rotation.x = armRx;
    AL.arm.rotation.z = armLz; AR.arm.rotation.z = armRz;
    AL.arm.rotation.y = armLy; AR.arm.rotation.y = armRy;
    AL.fore.rotation.x = foreLx; AR.fore.rotation.x = foreRx;
    AL.fore.rotation.y = foreLy; AR.fore.rotation.y = foreRy;
    body.position.y = bodyY;
    body.position.z = bodyZ;
    body.rotation.x = bodyRx;
    body.rotation.z = bodyRz;
    body.rotation.y = swimRoll;                 // swimming: roll around the body's long axis with the stroke
    torso.rotation.y = torsoY;
    torso.rotation.x = torsoRx + swimArch * swb;
    head.rotation.x = headX;
    // While seated (rides: jet ski / ferris wheel / coaster …) the ride's seat or boat owns the root's facing:
    // boardRide() sets root.rotation to (0,0,0), so the rig points along the seat's +z (the boat's bow). Writing
    // P.heading here every frame twisted the rider sideways on the seat and froze the minimap arrow on their old
    // walking heading (the L→main merge lost this guard once; keep it). Resting (bench / lounger) is NOT sitting.
    if (!P.sitting) root.rotation.set(LIE_PITCH * lb + P.swimPitch * swb, P.heading, 0);
    if (P.hasBalloons) { balloons.rotation.z = Math.sin(t * 1.7) * 0.07 + P.vel.x * 0.02; balloons.rotation.x = Math.sin(t * 1.3 + 1) * 0.06 + P.speed * 0.015 - SWIM_PITCH * swb; balloons.position.y = Math.sin(t * 2.1) * 0.04; }
  }
  // debug / verification: the rig groups + a cheap snapshot of the current limb angles
  P.rig = { AL, AR, LL, LR, torso, head, body, balloons };
  P.pose = () => ({
    armLx: AL.arm.rotation.x, armRx: AR.arm.rotation.x, armLz: AL.arm.rotation.z, armRz: AR.arm.rotation.z,
    armLy: AL.arm.rotation.y, armRy: AR.arm.rotation.y,
    foreLx: AL.fore.rotation.x, foreRx: AR.fore.rotation.x, foreLy: AL.fore.rotation.y, foreRy: AR.fore.rotation.y,
    legLx: LL.leg.rotation.x, legRx: LR.leg.rotation.x,
    kneeLx: LL.knee.rotation.x, kneeRx: LR.knee.rotation.x, legLz: LL.leg.rotation.z, legRz: LR.leg.rotation.z,
    footLx: LL.foot.rotation.x, footRx: LR.foot.rotation.x,
    bodyY: body.position.y, bodyRx: body.rotation.x, bodyRz: body.rotation.z,
    torsoY: torso.rotation.y, torsoRx: torso.rotation.x, headX: head.rotation.x, rootPitch: root.rotation.x,
    bodyRy: body.rotation.y, swimPitch: P.swimPitch, swimPhase: P.swimPhase,
    runBlend: P.runBlend, moveBlend: P.moveBlend, airBlend: P.airBlend, sitBlend: P.sitBlend,
    restBlend: P.restBlend, lieBlend: P.lieBlend, driveBlend: P.driveBlend, ridePose: P.ridePose, speed: P.speed,
    pedalT: +P.pedalT.toFixed(3), pedalRate: +P.pedalRate.toFixed(2), standBlend: +P.standBlend.toFixed(3), bodyZ: +body.position.z.toFixed(3),
    gesture: P.gesture ? P.gesture.kind : null, gestureP: P.gesture ? +(P.gesture.t / P.gesture.dur).toFixed(3) : 0,
    faceT: +P.faceT.toFixed(3),
    swimBlend: P.swimBlend, swimming: P.swimming,
    diving: P.diving, diveBlend: P.diveBlend, oxygen: P.oxygen, oxygenMax: P.oxygenMax,
    fishing: P.fishing, fishBlend: P.fishBlend,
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
  // character looks: same skeleton/rig, only colours + man/woman hair & hat swap
  P.setLook = (v) => {
    const w = v === 'woman', L = w ? LOOK_WOMAN : LOOK_MAN;
    mSkin.color.setHex(L.skin); mShirt.color.setHex(L.shirt); mShirt2.color.setHex(L.shirt2);
    mShorts.color.setHex(L.shorts); mPack.color.setHex(L.pack); mHat.color.setHex(L.hat);
    mHair.color.setHex(L.hair); mShoe.color.setHex(L.shoe); mSole.color.setHex(L.sole);
    for (const o of manOnly) o.visible = !w;
    for (const o of womanOnly) o.visible = w;
    return v;
  };
  P.setLook(look);
  P.teleport(0, 123.2, Math.PI);
  return P;
}
