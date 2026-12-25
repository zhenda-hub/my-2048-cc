// Procedural pet dog: a ~0.68 m low-poly terrier (cream / brown patches, teal collar) that trails the player.
// Styles match character.js (MeshStandardMaterial, castShadow) and it never collides with the player.
// Behaviour: follows a target point behind-and-beside the player (trot at walking pace, gallop when the player runs),
// idles / sits with a wagging tail when the player stops, waits in place while the player is on a ride or cruising,
// and snaps back next to the player when left too far behind, stuck, teleported, or when a ride ends.
// Interaction (driven by main.js via promptKey() / pet()):
//   • pet — the player crouches and pats its head; the dog sits, squints and wags hard, then follows again (1 s cooldown)
import * as THREE from '../../vendor/three/three.module.js';
import { walkH, isDeepWater, WORLD } from './world.js';

const lerpAngle = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const DOG_TUNING = {
  back: 1.9, side: 0.8,        // follow slot: behind the player and a little to the right (~2.06 m away)
  stopR: 0.45, startR: 0.85,   // hysteresis dead zone around the follow slot (no jitter)
  walkMax: 4.4, runMax: 8.4,   // slightly faster than the player (3.0 / 6.6 m/s) so it can keep up
  snapDist: 15,                // further than this from the player → teleport next to them
  radius: 0.26, stepUp: 0.62,
};

// Interaction tuning (see the __park doc / docs/seabreeze.md「宠物犬」)
// "摸摸狗狗" only shows up when ALL THREE hold (so the dog trailing behind you never gets in the way while walking):
//   ① facing — the player's heading points at the dog: (sin h·dx + cos h·dz) / dist ≥ faceCos (≈ 66° off-axis)
//   ② close  — the dog is within interactR (1.9 m)
//   ③ calm   — the player is standing still or barely moving: player.speed ≤ calmSpeed (walking is 3.0, running 6.6 m/s)
export const DOG_PLAY = {
  interactR: 1.9,      // ② distance at which the prompt may appear (player → dog centre, metres)
  faceCos: 0.41,       // ① cos(66°): the dog must be within ±66° of the player's facing direction
  calmSpeed: 1.0,      // ③ player.speed (m/s) above which no prompt is offered (normal walking is 3.0 m/s)
  holdR: 2.8,          // while the player faces the dog from within this range the dog stops and waits (so that it does
                       // not circle round behind you the moment you turn to look at it — you can walk up and pet it)
  petCooldown: 1.0,    // seconds before the dog can be petted again
  petHappy: 1.8,       // after a pat: sits/wags happily for this long, then resumes following
};

// Sitting pose (blended in by D.sit 0→1): the rump rests on the ground, the torso tilts up at the front,
// the front legs brace slightly forward with the paws on the ground and the hind legs fold flat
// (thigh angled up-forward to the knee, shin back down to the paw on the ground).
// World angles (down = 0, forward = negative); converted to body/hip-local rotations inside animate().
export const DOG_SIT = {
  bodyDrop: 0.14,      // body origin 0.40 → 0.26 above the ground (rump bottom ≈ 1 cm above the ground)
  bodyTilt: 0.55,      // body.rotation.x = −0.55 rad (torso front lifted)
  frontLeg: 0.177,     // front legs (hip-local): world angle −0.373 rad → paw bottom exactly on the ground
  backThigh: -1.8,     // hind thigh world angle: forward and slightly up
  backShin: 1.102,     // hind shin world angle: back down to the paw on the ground (paw kept flat)
  backSplay: 0.045,    // hind legs move outward so the folded haunches show beside the torso
  headLift: 0.42,      // head.rotation.x while sitting: compensates the body tilt (head looks ahead / up at you)
  tailRest: 1.85,      // extra tail.rotation.x: the tail lies back along the ground behind the rump
};

export function createDog(scene, col, player) {
  const T = DOG_TUNING, G = DOG_PLAY;
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...o });
  const mCream = mat(0xf3d7a3), mCreamLt = mat(0xf9e8c8), mBrown = mat(0xb8743e), mBrownDk = mat(0x8f5a2e),
    mDark = mat(0x2a211d, { roughness: 0.45 }), mCollar = mat(0x1f8a86), mTag = mat(0xf2b84b, { roughness: 0.4, metalness: 0.35 });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = false; parent.add(mesh); return mesh; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  const root = new THREE.Group(); root.name = 'dog'; scene.add(root);
  const body = new THREE.Group(); body.position.set(0, 0.40, 0); root.add(body);

  // torso (cream) + brown saddle patch + chest
  add(body, B(0.26, 0.24, 0.56), mCream, 0, 0, 0);
  add(body, B(0.27, 0.2, 0.14), mCreamLt, 0, -0.02, 0.26);
  const spot1 = add(body, new THREE.SphereGeometry(0.12, 10, 7), mBrown, 0.05, 0.09, -0.06); spot1.scale.set(1.05, 0.5, 1.25);
  const spot2 = add(body, new THREE.SphereGeometry(0.08, 9, 6), mBrown, -0.07, 0.09, 0.14); spot2.scale.set(0.9, 0.5, 1.15);
  // collar + tag
  const collar = add(body, new THREE.TorusGeometry(0.115, 0.025, 6, 16), mCollar, 0, 0.12, 0.24); collar.rotation.x = Math.PI / 2;
  add(body, new THREE.SphereGeometry(0.032, 7, 5), mTag, 0, 0.03, 0.34);

  // head
  const head = new THREE.Group(); head.position.set(0, 0.14, 0.31); body.add(head);
  const skull = add(head, new THREE.SphereGeometry(0.13, 12, 9), mCream, 0, 0.02, 0.02); skull.scale.set(1.0, 0.95, 1.05);
  const patch = add(head, new THREE.SphereGeometry(0.075, 9, 7), mBrown, 0.065, 0.06, 0.05); patch.scale.set(1.0, 0.95, 1.0);
  add(head, B(0.11, 0.085, 0.15), mCreamLt, 0, -0.035, 0.15);                   // snout
  add(head, new THREE.SphereGeometry(0.033, 8, 6), mDark, 0, -0.008, 0.228);     // nose
  const eyeL = add(head, new THREE.SphereGeometry(0.024, 7, 5), mDark, -0.058, 0.05, 0.118);  // eyes (squint when petted)
  const eyeR = add(head, new THREE.SphereGeometry(0.024, 7, 5), mDark, 0.058, 0.05, 0.118);
  // floppy ears (pivot at the top so they can flick)
  const mkEar = (sx) => {
    const ear = new THREE.Group(); ear.position.set(sx * 0.105, 0.085, 0.0); head.add(ear);
    const m = add(ear, B(0.08, 0.17, 0.05), mBrownDk, 0, -0.085, 0);
    m.rotation.z = sx * -0.12;
    return ear;
  };
  const earL = mkEar(-1), earR = mkEar(1);

  // tail: pivot at the rump, tilted up, wags about the vertical axis (Euler YXZ: rotation.x tilts, rotation.y wags)
  const tail = new THREE.Group(); tail.position.set(0, 0.08, -0.27); body.add(tail);
  tail.rotation.order = 'YXZ';
  tail.rotation.x = 0.7;
  const tailGeo = new THREE.CylinderGeometry(0.028, 0.05, 0.27, 7); tailGeo.translate(0, 0.135, 0);
  add(tail, tailGeo, mBrown, 0, 0, 0);

  // four legs (pivot at the hip); diagonal pairs swing together in a trot.
  // The hind legs are two-segment (hip → knee → paw) so they can fold flat against the ground when sitting;
  // while standing / walking the knee stays at 0 and the silhouette is identical to a straight leg.
  const mkLeg = (sx, z, matLeg, split) => {
    const leg = new THREE.Group(); leg.position.set(sx * 0.095, -0.1, z); body.add(leg);
    if (!split) {
      add(leg, B(0.075, 0.25, 0.085), matLeg, 0, -0.125, 0);
      add(leg, B(0.085, 0.07, 0.125), mCreamLt, 0, -0.265, 0.022);   // paw
      return leg;
    }
    add(leg, B(0.075, 0.125, 0.085), matLeg, 0, -0.0625, 0);          // thigh
    const knee = new THREE.Group(); knee.position.set(0, -0.125, 0); leg.add(knee);
    add(knee, B(0.075, 0.125, 0.085), matLeg, 0, -0.0625, 0);         // shin
    const paw = add(knee, B(0.085, 0.07, 0.125), mCreamLt, 0, -0.14, 0.022);   // paw (kept flat on the ground when sitting)
    leg.userData.knee = knee; leg.userData.paw = paw;
    return leg;
  };
  const FL = mkLeg(-1, 0.2, mCream), FR = mkLeg(1, 0.2, mCream), BL = mkLeg(-1, -0.2, mCream, true), BR = mkLeg(1, -0.2, mCream, true);
  const kneeBL = BL.userData.knee, kneeBR = BR.userData.knee, pawBL = BL.userData.paw, pawBR = BR.userData.paw;

  const D = {
    root, pos: new THREE.Vector3(), vx: 0, vz: 0, y: 0, heading: player.heading,
    speed: 0, state: 'idle', moving: false, phase: 0, moveBlend: 0, runBlend: 0, sit: 0, idleT: 0,
    snapCount: 0, stuckT: 0, prevMode: 'walk', radius: T.radius,
    // ---- play state ----
    happyT: 0,            // > 0: just petted → sits + wags happily for this long
    petCool: 0, petCount: 0,
  };

  // walkable height under the dog: terrain / plaza / boardwalk / pier + low collider tops
  const groundAt = (x, z, y) => Math.max(walkH(x, z), col.groundAt(x, z, y, T.stepUp));

  const _cand = { x: 0, z: 0 };
  // a point is a valid dog spot if it is in bounds, not deep water, and not inside any collider
  function spotOk(x, z) {
    if (x < WORLD.minX + 0.5 || x > WORLD.maxX - 0.5 || z < WORLD.minZ + 0.5 || z > WORLD.maxZ - 0.5) return false;
    if (isDeepWater(x, z)) return false;
    _cand.x = x; _cand.z = z;
    const y = groundAt(x, z, 1);
    col.resolve(_cand, 0.32, y, T.stepUp);
    return Math.hypot(_cand.x - x, _cand.z - z) < 0.06;
  }
  // the follow slot beside/behind the player
  function slot(out) {
    const h = player.heading, fx = Math.sin(h), fz = Math.cos(h);
    out.x = player.pos.x - fx * T.back + fz * T.side;   // right vector = (cos h, -sin h)
    out.z = player.pos.z - fz * T.back - fx * T.side;
    return out;
  }
  const _slot = { x: 0, z: 0 };
  function findSpot() {
    slot(_slot);
    // preference order: the follow slot, then rings around the player (right/left/behind/front)
    const cands = [[_slot.x, _slot.z]];
    for (const r of [1.8, 2.4, 1.2]) for (const a of [0.6, -0.6, 0, Math.PI, 1.2, -1.2, 2.2, -2.2]) {
      const h = player.heading + a;
      cands.push([player.pos.x - Math.sin(h) * r, player.pos.z - Math.cos(h) * r]);
    }
    for (const [x, z] of cands) if (spotOk(x, z)) return { x, z };
    // last resort: the player's own spot, resolved out of colliders — only if it is dry ground. When the player
    // swims out at sea there is no valid spot next to them: return null so the dog stays on the shore.
    if (!spotOk(player.pos.x, player.pos.z)) return null;
    _cand.x = player.pos.x; _cand.z = player.pos.z;
    col.resolve(_cand, 0.32, groundAt(_cand.x, _cand.z, player.pos.y), T.stepUp);
    return { x: _cand.x, z: _cand.z };
  }
  function snap() {
    const s = findSpot();
    if (!s) { D.vx = 0; D.vz = 0; D.speed = 0; D.moving = false; D.stuckT = 0; return false; }
    D.pos.x = s.x; D.pos.z = s.z;
    D.y = groundAt(s.x, s.z, player.pos.y);
    D.vx = 0; D.vz = 0; D.speed = 0; D.moving = false; D.stuckT = 0; D.idleT = 0;
    D.heading = player.heading + 0.6;
    D.snapCount++;
    D.state = 'snap';
    place();
    return true;
  }
  D.snap = snap;

  function moveStep(h) {
    const px = D.pos.x, pz = D.pos.z;
    _cand.x = px + D.vx * h; _cand.z = pz + D.vz * h;
    col.resolve(_cand, T.radius, D.y, T.stepUp);
    _cand.x = clamp(_cand.x, WORLD.minX + 0.4, WORLD.maxX - 0.4);
    _cand.z = clamp(_cand.z, WORLD.minZ + 0.4, WORLD.maxZ - 0.4);
    if (isDeepWater(_cand.x, _cand.z)) {   // slide along the shore instead of entering the sea
      let nx = _cand.x, nz = pz;
      if (isDeepWater(nx, nz)) { nx = px; nz = _cand.z; if (isDeepWater(nx, nz)) { nx = px; nz = pz; } }
      _cand.x = nx; _cand.z = nz;
    }
    const moved = Math.hypot(_cand.x - px, _cand.z - pz);
    D.pos.x = _cand.x; D.pos.z = _cand.z;
    return moved;
  }

  function place() {
    root.position.set(D.pos.x, D.y, D.pos.z);
    root.rotation.set(0, D.heading, 0);
  }

  // ---------------------------------------------------------------- play (pet)
  const distPlayerNow = () => Math.hypot(player.pos.x - D.pos.x, player.pos.z - D.pos.z);

  // cos of the angle between the player's facing direction and the player → dog direction (-1..1); 1 = dead ahead
  function facingCos() {
    const dx = D.pos.x - player.pos.x, dz = D.pos.z - player.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-3) return 1;
    const h = player.heading;
    return (Math.sin(h) * dx + Math.cos(h) * dz) / dist;
  }
  // the player is looking at the dog from close by (used both for the prompt and for the dog pausing in place)
  const playerFacesDog = () => distPlayerNow() <= G.holdR && facingCos() >= G.faceCos;

  // prompt key offered to the main interaction system ('' = nothing): static template `dog` in index.html.
  // Only when the player is calm, close and actually facing the dog (see DOG_PLAY) — walking / running past the dog
  // or having it trail at your side / behind you never raises the prompt.
  D.promptKey = () => {
    if (D.prevMode !== 'walk') return '';
    if (D.petCool > 0) return '';
    if (player.speed > G.calmSpeed) return '';
    if (distPlayerNow() > G.interactR) return '';
    if (facingCos() < G.faceCos) return '';
    return 'dog';                             // pat the dog
  };
  // pet: sit, squint, happy hops (cooldown 1 s)
  D.pet = () => {
    if (D.petCool > 0) return false;
    D.petCool = G.petCooldown; D.happyT = G.petHappy; D.petCount++;
    return true;
  };

  // dt, t, mode ('walk' | 'riding' | 'cruise')
  D.update = (dt, t, mode) => {
    if (D.petCool > 0) D.petCool = Math.max(0, D.petCool - dt);
    if (D.happyT > 0) D.happyT = Math.max(0, D.happyT - dt);
    const walking = mode === 'walk';
    const distPlayer = distPlayerNow();
    let moved = 0;

    if (!walking) {
      // player is on a ride / cruising / driving the jet ski: wait where we are
      D.happyT = 0;
      D.vx = 0; D.vz = 0; D.speed = 0; D.moving = false; D.stuckT = 0;
      D.state = 'wait';
    } else {
      // just got off a ride / ended cruise → regroup next to the player if we are not already close
      if (D.prevMode !== 'walk' && distPlayer > 2.5) snap();
      if (distPlayer > T.snapDist) snap();

      // drop the sit-and-wait state when the player walks off
      if (distPlayer > 5.5) D.happyT = 0;

      if (D.happyT > 0) {
        // just petted: sit, face the player and wag (no follow)
        D.vx = 0; D.vz = 0; D.speed = 0; D.moving = false; D.stuckT = 0;
        D.heading = lerpAngle(D.heading, Math.atan2(player.pos.x - D.pos.x, player.pos.z - D.pos.z), Math.min(1, dt * 8));
        D.state = 'happy';
      } else if (playerFacesDog()) {
        // the player turned to face the dog from close by: stay put (sit after a moment) instead of circling round
        // behind them — this is what lets the player walk up to the dog and pet it
        D.moving = false; D.vx = 0; D.vz = 0; D.speed = 0; D.stuckT = 0;
        if (D.state !== 'snap') D.state = 'idle';
        D.idleT += dt;
      } else {
        slot(_slot);
        const dx = _slot.x - D.pos.x, dz = _slot.z - D.pos.z;
        const dist = Math.hypot(dx, dz);
        // hysteresis dead zone: start moving past startR, stop once within stopR (no jitter when idle)
        if (!D.moving && dist > T.startR) D.moving = true;
        else if (D.moving && dist < T.stopR) D.moving = false;
        const running = player.speed > 4.2 || dist > 5;
        const maxSp = running ? T.runMax : T.walkMax;
        const want = D.moving && dist > 1e-3 ? Math.min(maxSp, dist * 2.8) : 0;
        const tx = dist > 1e-3 ? (dx / dist) * want : 0, tz = dist > 1e-3 ? (dz / dist) * want : 0;
        const k = Math.min(1, dt * (want > 0 ? 8 : 12));
        D.vx += (tx - D.vx) * k; D.vz += (tz - D.vz) * k;
        if (!D.moving && Math.hypot(D.vx, D.vz) < 0.25) { D.vx = 0; D.vz = 0; }
        const sp = Math.hypot(D.vx, D.vz);
        // integrate with substeps (same step size as the player controller)
        const steps = Math.max(1, Math.ceil(sp * dt / 0.2));
        for (let i = 0; i < steps; i++) moved += moveStep(dt / steps);
        D.speed = moved / Math.max(dt, 1e-4);
        if (sp > 0.35) D.heading = lerpAngle(D.heading, Math.atan2(D.vx, D.vz), Math.min(1, dt * 9));
        // stuck detection: wanted to move but the colliders / shore blocked us → walk-to-snap
        if (want > 0.6) {
          const expect = want * dt;
          if (moved < expect * 0.25) D.stuckT += dt; else D.stuckT = Math.max(0, D.stuckT - dt * 2);
          if (D.stuckT > 2.2) { snap(); D.stuckT = 0; }
        } else D.stuckT = 0;
        if (D.state !== 'snap') D.state = D.speed > 0.25 ? (running ? 'run' : 'follow') : 'idle';
        if (D.speed < 0.25) D.idleT += dt; else D.idleT = 0;
      }
    }
    D.prevMode = mode;

    // vertical: follow the ground height smoothly
    const gy = groundAt(D.pos.x, D.pos.z, D.y);
    D.y += (gy - D.y) * Math.min(1, dt * (gy > D.y ? 22 : 12));
    if (Math.abs(gy - D.y) > 1.5) D.y = gy;      // snapped across a level change
    place();
    animate(dt, t);
  };

  let squint = 1;   // blended eye-open factor (1 = open, 0.34 = happy squint)
  function animate(dt, t) {
    const sp = D.speed;
    const moving = sp > 0.25;
    D.moveBlend += ((moving ? 1 : 0) - D.moveBlend) * Math.min(1, dt * 9);
    const runT = clamp((sp - 3.6) / 2.6, 0, 1);
    D.runBlend += (runT - D.runBlend) * Math.min(1, dt * 6);
    const happy = D.happyT > 0;
    // sit down when idle for a while, waiting while the player rides, or right after a pat
    const sitWant = (!moving && (D.state === 'wait' || happy || D.idleT > 3.0)) ? 1 : 0;
    D.sit += (sitWant - D.sit) * Math.min(1, dt * 5);
    const mb = D.moveBlend, rb = D.runBlend, sb = D.sit;

    // gait: trot at walking pace, faster gallop when running — phase driven by speed
    if (moving) D.phase += dt * (5.2 + sp * 2.4);
    const sw = Math.sin(D.phase), cw = Math.cos(D.phase);
    const amp = (0.22 + 0.42 * Math.min(1, sp / T.runMax)) * mb * (1 - sb * 0.7);
    const S = DOG_SIT;
    FL.rotation.x = sw * amp + S.frontLeg * sb; BR.rotation.x = sw * amp + (S.backThigh + S.bodyTilt) * sb;
    FR.rotation.x = -sw * amp + S.frontLeg * sb; BL.rotation.x = -sw * amp + (S.backThigh + S.bodyTilt) * sb;
    // hind knees: shin world angle = bodyTilt + hip + knee → knee = shin − thigh (hip already includes +bodyTilt)
    const kneeSit = (S.backShin - S.backThigh) * sb;
    kneeBL.rotation.x = kneeSit; kneeBR.rotation.x = kneeSit;
    pawBL.rotation.x = pawBR.rotation.x = -S.backShin * sb;   // counter-rotate the paws so they lie flat on the ground
    BL.position.x = -(0.095 + S.backSplay * sb); BR.position.x = 0.095 + S.backSplay * sb;

    // happy hop: little bounces while being petted
    const hopT = happy ? D.happyT : 0;
    const hop = happy ? Math.max(0, Math.sin(hopT * 17)) * 0.09 : 0;
    // body: bob with the gait, lean in when running, tilt back on the haunches when sitting
    body.position.y = 0.40 + Math.abs(sw) * 0.035 * mb * (0.6 + 0.7 * rb) + Math.sin(t * 1.8) * 0.004 * (1 - mb) - S.bodyDrop * sb + hop;
    body.rotation.x = 0.06 * rb * mb - S.bodyTilt * sb;
    body.rotation.z = cw * 0.025 * mb + (happy ? Math.sin(t * 17) * 0.045 : 0);
    // head: stays up when sitting, looks around when idle, bobs a little with the trot; looks down when petted
    head.rotation.x = S.headLift * sb - 0.08 * rb * mb + Math.sin(D.phase * 2) * 0.03 * mb + (happy ? 0.12 : 0);
    head.rotation.y = (1 - mb) * Math.sin(t * 0.7) * 0.24 + Math.sin(t * 0.31 + 1) * 0.08 * mb;
    head.position.y = 0.14 + Math.abs(sw) * 0.012 * mb + hop * 0.25;
    // ears: hang down, flick now and then (periodic narrow pulses); flatten back when petted
    const flick = Math.max(0, Math.sin(t * 1.7 + 0.6) - 0.975) / 0.025;
    const earBack = -0.25 * rb - (happy ? 0.45 : 0);
    earL.rotation.x = earBack - 0.5 * flick; earR.rotation.x = earBack - 0.35 * flick * (0.6 + 0.4 * Math.sin(t * 2.3));
    earL.rotation.z = -0.1 - 0.25 * flick - (happy ? 0.2 : 0); earR.rotation.z = 0.1 + 0.2 * flick + (happy ? 0.2 : 0);
    // eyes: squint happily while being petted (smooth blend so the lids ease shut / open)
    squint += ((happy ? 0.34 : 1) - squint) * Math.min(1, dt * 10);
    eyeL.scale.y = eyeR.scale.y = squint;
    // tail: always wagging — fast and wide when happy/idle, a little tighter while running
    const wagFreq = 10.5 - 2.5 * rb + 1.5 * sb + (happy ? 7 : 0);
    const wagAmp = 0.5 - 0.18 * rb + 0.08 * sb + (happy ? 0.22 : 0);
    tail.rotation.x = 0.7 + 0.15 * mb + S.tailRest * sb;
    tail.rotation.y = Math.sin(t * wagFreq + 0.4) * wagAmp;
  }

  // debug / verification getters used by the Playwright checks and docs
  Object.defineProperties(D, {
    dist: { get() { return +distPlayerNow().toFixed(3); } },
    targetDist: { get() { slot(_slot); return +Math.hypot(_slot.x - D.pos.x, _slot.z - D.pos.z).toFixed(3); } },
    tailY: { get() { return +tail.rotation.y.toFixed(4); } },
    legPhase: { get() { return +D.phase.toFixed(3); } },
    inDeepWater: { get() { return isDeepWater(D.pos.x, D.pos.z); } },
    blocked: { get() { _cand.x = D.pos.x; _cand.z = D.pos.z; col.resolve(_cand, T.radius, D.y, T.stepUp); return +Math.hypot(_cand.x - D.pos.x, _cand.z - D.pos.z).toFixed(3); } },
    posY: { get() { return +D.y.toFixed(3); } },
    x: { get() { return +D.pos.x.toFixed(3); } },
    z: { get() { return +D.pos.z.toFixed(3); } },
    // high-level mode: follow | wait | sit
    mode: {
      get() {
        if (D.prevMode !== 'walk') return 'wait';
        if (D.happyT > 0) return 'sit';
        return 'follow';
      },
    },
    // interaction snapshot for verification
    play: {
      get() {
        return {
          mode: D.mode, happyT: +D.happyT.toFixed(2), petCool: +D.petCool.toFixed(2), petCount: D.petCount,
          prompt: D.promptKey(), squint: +squint.toFixed(2),
        };
      },
    },
  });

  // spawn next to the player at the entrance plaza
  {
    const s = findSpot();
    D.pos.set(s.x, 0, s.z);
    D.y = groundAt(s.x, s.z, player.pos.y);
    D.heading = player.heading;
    place();
    D.idleT = 0;
    animate(0.016, 0);
  }
  return D;
}
