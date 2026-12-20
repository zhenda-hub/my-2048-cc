// Procedural pet dog: a ~0.68 m low-poly terrier (cream / brown patches, red collar) that trails the player.
// Styles match character.js (MeshStandardMaterial, castShadow) and it never collides with the player.
// Behaviour: follows a target point behind-and-beside the player (trot at walking pace, gallop when the player runs),
// idles / sits with a wagging tail when the player stops, waits in place while the player is on a ride or cruising,
// and snaps back next to the player when left too far behind, stuck, teleported, or when a ride ends.
// Play (interactions, driven by main.js via promptKey() / pet() / pickup() / throwFrisbee()):
//   • pet     — the player crouches and pats its head; the dog sits, squints and wags hard, then follows again (1 s cooldown)
//   • frisbee — two separate steps: first PICK UP the disc off the ground (it is carried in the right hand), then THROW it
//               in the direction the player is facing (5–8 m onto walkable land); the dog chases it, picks it up, runs back
//               and drops it at the player's side, then sits waiting for a pat. Fetching pauses the follow logic;
//               riding / cruising / jet-ski cancels the whole game automatically (a held disc is dropped on the ground).
import * as THREE from './vendor/three.module.js';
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
export const DOG_PLAY = {
  interactR: 2.8,      // the prompt appears when the dog is this close to the player
  pickupR: 2.0,        // "pick up the frisbee" appears when the resting disc is this close to the player
  petCooldown: 1.0,    // seconds before the dog can be petted again
  petHappy: 1.8,       // after a pat: sits/wags happily for this long, then resumes following
  throwDelay: 0.24,    // wind-up before the disc leaves the player's hand
  throwDist: 6.6,      // preferred landing distance in front of the player's facing direction (5–8 m, jittered ±0.9)
  throwMin: 5.0, throwMax: 8.0,
  flightBase: 0.72, flightPerM: 0.045,   // flight time = base + distance × perM
  fetchSpeed: 8.6, returnSpeed: 8.6,
  catchR: 0.62, returnR: 1.05,
  fetchStuck: 2.6,     // stuck this long chasing the disc → hop next to it
  awaitPet: 4.0,       // after dropping the disc the dog sits and waits for a pat this long (or until you walk off)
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

  // tail: pivot at the rump, tilted up, wags about Y
  const tail = new THREE.Group(); tail.position.set(0, 0.08, -0.27); body.add(tail);
  tail.rotation.x = 0.7;
  const tailGeo = new THREE.CylinderGeometry(0.028, 0.05, 0.27, 7); tailGeo.translate(0, 0.135, 0);
  add(tail, tailGeo, mBrown, 0, 0, 0);

  // four legs (pivot at the hip); diagonal pairs swing together in a trot
  const mkLeg = (sx, z, matLeg) => {
    const leg = new THREE.Group(); leg.position.set(sx * 0.095, -0.1, z); body.add(leg);
    add(leg, B(0.075, 0.25, 0.085), matLeg, 0, -0.125, 0);
    add(leg, B(0.085, 0.07, 0.125), mCreamLt, 0, -0.265, 0.022);   // paw
    return leg;
  };
  const FL = mkLeg(-1, 0.2, mCream), FR = mkLeg(1, 0.2, mCream), BL = mkLeg(-1, -0.2, mCream), BR = mkLeg(1, -0.2, mCream);

  // frisbee: procedural low-poly bright disc (10-sided body + contrasting rim + hub), rests on the ground when idle
  const frisbee = new THREE.Group(); frisbee.name = 'frisbee';
  {
    const mDisc = mat(0xffd23f, { roughness: 0.45, metalness: 0.05 });
    const mRim = mat(0xe2604c, { roughness: 0.5 });
    add(frisbee, new THREE.CylinderGeometry(0.24, 0.21, 0.03, 10), mDisc, 0, 0.02, 0);
    add(frisbee, new THREE.CylinderGeometry(0.13, 0.17, 0.035, 10), mDisc, 0, 0.05, 0);
    const rim = add(frisbee, new THREE.TorusGeometry(0.225, 0.024, 5, 10), mRim, 0, 0.022, 0); rim.rotation.x = Math.PI / 2;
    add(frisbee, new THREE.CylinderGeometry(0.055, 0.065, 0.05, 8), mRim, 0, 0.03, 0);
  }
  scene.add(frisbee);

  // frisbee state: 'rest' (on the ground at x/y/z) · 'hand' (picked up, carried in the player's right hand; while
  // D.throwT > 0 it is the wind-up) · 'flying' (parabolic flight from → landing {x,y,z}) · 'mouth' (carried by the dog)
  const F = { state: 'rest', x: 0, y: 0, z: 0, spin: 0, t: 0, dur: 1, arc: 1.6, prev: { x: 0, y: 0, z: 0 }, land: { x: 0, y: 0, z: 0 } };
  const _tmpV = new THREE.Vector3();

  const D = {
    root, pos: new THREE.Vector3(), vx: 0, vz: 0, y: 0, heading: player.heading,
    speed: 0, state: 'idle', moving: false, phase: 0, moveBlend: 0, runBlend: 0, sit: 0, idleT: 0,
    snapCount: 0, stuckT: 0, prevMode: 'walk', radius: T.radius,
    // ---- play state ----
    act: 'none',          // 'none' | 'fetch' (chasing the disc) | 'return' (carrying it back)
    happyT: 0,            // > 0: just petted → sits + wags, E throws the frisbee during this window
    awaitT: 0,            // > 0: dropped the disc → sits waiting for a pat
    throwT: 0,            // > 0: wind-up countdown before the disc leaves the hand
    petCool: 0, petCount: 0, fetchCount: 0, pickupCount: 0, throwCount: 0,
    frisbee: F, onEvent: null,
  };
  const emit = (ev) => { if (D.onEvent) D.onEvent(ev); };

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
  // where the frisbee may land: dry walkable land (no sea / deep water / inside a building / on a roof)
  function landOk(x, z, refY) {
    if (x < WORLD.minX + 1.0 || x > WORLD.maxX - 1.0 || z < WORLD.minZ + 1.0 || z > WORLD.maxZ - 1.0) return false;
    if (isDeepWater(x, z)) return false;
    const h = walkH(x, z);
    if (h < -0.05) return false;                             // keep the disc out of the surf / sea floor (park ground is y=0)
    const y = groundAt(x, z, 1);
    if (Math.abs(y - refY) > 1.8) return false;              // cliff / roof far above or below the player
    _cand.x = x; _cand.z = z;
    col.resolve(_cand, 0.34, y, T.stepUp);
    return Math.hypot(_cand.x - x, _cand.z - z) < 0.06;      // inside a collider → reject
  }
  D.landOk = landOk;
  // search a landing spot 5–8 m ahead of the player, fanning out sideways then behind when the front is sea / blocked
  function findLanding() {
    const h = player.heading, px = player.pos.x, pz = player.pos.z, py = player.pos.y;
    const base = clamp(G.throwDist + (Math.random() * 2 - 1) * 0.9, G.throwMin + 0.2, G.throwMax - 0.2);
    const dists = [base, Math.min(G.throwMax - 0.1, base + 1.0), Math.max(G.throwMin + 0.1, base - 1.3)];
    const angs = [0, 0.22, -0.22, 0.45, -0.45, 0.7, -0.7, 0.95, -0.95, 1.25, -1.25, 1.6, -1.6, 2.1, -2.1, Math.PI];
    for (const a of angs) for (const d of dists) {
      const x = px + Math.sin(h + a) * d, z = pz + Math.cos(h + a) * d;
      if (landOk(x, z, py)) return { x, z, y: groundAt(x, z, py), dist: +Math.hypot(x - px, z - pz).toFixed(2) };
    }
    return null;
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

  // ---------------------------------------------------------------- play (pet / frisbee)
  const distPlayerNow = () => Math.hypot(player.pos.x - D.pos.x, player.pos.z - D.pos.z);

  // prompt key offered to the main interaction system ('' = nothing): static templates in index.html.
  // Priority: pick the disc up off the ground (within reach) > throw it (held in hand, dog nearby) > pat the dog.
  D.promptKey = () => {
    if (D.prevMode !== 'walk') return '';
    if (D.act !== 'none' || D.throwT > 0 || F.state === 'flying' || F.state === 'mouth') return '';
    if (F.state === 'hand') return distPlayerNow() <= G.interactR ? 'dog-throw' : '';
    if (F.state === 'rest' && Math.hypot(player.pos.x - F.x, player.pos.z - F.z) <= G.pickupR) return 'dog-pickup';
    if (distPlayerNow() > G.interactR) return '';
    if (D.petCool > 0) return '';
    return 'dog';                             // pat the dog (also right after it brings the disc back)
  };
  D.canPickup = () => D.act === 'none' && D.throwT <= 0 && F.state === 'rest' && Math.hypot(player.pos.x - F.x, player.pos.z - F.z) <= G.pickupR;
  D.holding = () => F.state === 'hand' && D.throwT <= 0;
  // step 1: pick the resting disc up — it is carried in the player's right hand until thrown
  D.pickup = () => {
    if (!D.canPickup()) return false;
    F.state = 'hand'; D.pickupCount++;
    D.happyT = 0; D.awaitT = Math.max(D.awaitT, 1.2);   // the dog sits, watches and wags, waiting for the throw
    return true;
  };
  // pet: sit, squint, happy hops (cooldown 1 s)
  D.pet = () => {
    if (D.petCool > 0 || D.act !== 'none' || D.throwT > 0) return false;
    if (F.state === 'flying' || F.state === 'hand' || F.state === 'mouth') return false;
    D.petCool = G.petCooldown; D.happyT = G.petHappy; D.awaitT = 0; D.petCount++;
    return true;
  };
  // step 2: throw — only while the disc is held in hand. The landing spot is 5–8 m in front of the player's facing
  // direction (findLanding fans out sideways / behind if that is sea or blocked).
  // returns true = throw started, false = busy, null = no room to land (the disc stays in hand)
  D.throwFrisbee = () => {
    if (D.act !== 'none' || D.throwT > 0 || F.state !== 'hand') return false;
    const land = findLanding();
    if (!land) return null;
    D.landing = land;
    D.happyT = 0; D.awaitT = 0; D.throwT = G.throwDelay; D.throwCount++;
    return true;
  };
  function launchFrisbee() {
    const land = D.landing;
    const hs = player.hands(); const hand = hs[1];
    const dx = land.x - hand.x, dz = land.z - hand.z;
    const dist = Math.hypot(dx, dz);
    F.state = 'flying'; F.t = 0;
    F.dur = G.flightBase + dist * G.flightPerM;
    F.arc = 1.15 + dist * 0.11;
    F.x = hand.x; F.y = hand.y + 0.05; F.z = hand.z;
    F.prev.x = F.x; F.prev.y = F.y; F.prev.z = F.z;   // release point (flight interpolation start)
    emit('throw');
  }
  function updateFlying(dt) {
    F.t += dt / F.dur;
    const p = Math.min(1, F.t);
    const land = D.landing;
    const hy = land.y + 0.045;
    F.x = F.prev.x + (land.x - F.prev.x) * p;    // F.prev holds the release point (set in launchFrisbee)
    F.z = F.prev.z + (land.z - F.prev.z) * p;
    F.y = F.prev.y + (hy - F.prev.y) * p + Math.sin(Math.PI * p) * F.arc;
    F.spin += dt * 19;
    if (p >= 1) {
      F.x = land.x; F.z = land.z; F.y = hy; F.spin = 0; F.state = 'rest';
      if (D.act === 'none' && D.prevMode === 'walk') { D.act = 'fetch'; D.stuckT = 0; D.moving = true; D.throwT = 0; }
    }
  }
  function catchFrisbee() {
    F.state = 'mouth'; D.act = 'return'; D.stuckT = 0; D.moving = true; D.fetchCount++;
    emit('catch');
  }
  function dropFrisbee() {
    const rx = Math.cos(D.heading), rz = -Math.sin(D.heading);
    let x = D.pos.x + rx * 0.42, z = D.pos.z + rz * 0.42;
    if (!spotOk(x, z)) { x = D.pos.x - rx * 0.3; z = D.pos.z - rz * 0.3; }
    if (!spotOk(x, z)) { x = D.pos.x; z = D.pos.z; }
    F.x = x; F.z = z; F.y = groundAt(x, z, D.y) + 0.045; F.state = 'rest'; F.spin = 0;
    D.act = 'none'; D.awaitT = G.awaitPet; D.moving = false; D.vx = 0; D.vz = 0; D.idleT = 0; D.throwT = 0; D.stuckT = 0;
    emit('back');
  }
  // hop next to the disc if the direct chase got wedged behind an obstacle
  function rescueToFrisbee() {
    for (const r of [0.5, 0.9, 1.3]) for (const a of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const x = F.x + Math.sin(a) * r, z = F.z + Math.cos(a) * r;
      if (spotOk(x, z)) {
        D.pos.x = x; D.pos.z = z; D.y = groundAt(x, z, D.y); D.vx = 0; D.vz = 0; D.stuckT = 0;
        return;
      }
    }
    // no reachable spot at all → give up and bring the disc back to the player
    F.x = D.pos.x; F.z = D.pos.z;
    D.act = 'return';
    F.state = 'mouth'; D.stuckT = 0;
  }
  // put the disc down on a valid spot right next to the player (used when a held disc is cancelled mid-play)
  function dropFrisbeeNearPlayer() {
    const h = player.heading;
    for (const r of [0.55, 0.9, 1.3]) for (const a of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const x = player.pos.x + Math.sin(h + a) * r, z = player.pos.z + Math.cos(h + a) * r;
      if (spotOk(x, z)) { F.x = x; F.z = z; F.y = groundAt(x, z, player.pos.y) + 0.045; F.state = 'rest'; F.spin = 0; return; }
    }
    F.x = D.pos.x; F.z = D.pos.z; F.y = groundAt(D.pos.x, D.pos.z, D.y) + 0.045; F.state = 'rest'; F.spin = 0;
  }
  // stop any frisbee play (player got on a ride / started cruising / drove off on the jet ski / reset / teleported)
  function cancelPlay() {
    if (F.state === 'flying') { F.x = D.landing.x; F.z = D.landing.z; F.y = D.landing.y + 0.045; F.state = 'rest'; F.spin = 0; }
    else if (F.state === 'mouth') {
      let x = D.pos.x, z = D.pos.z; if (!spotOk(x, z)) { x = F.prev.x; z = F.prev.z; }
      F.x = x; F.z = z; F.y = groundAt(x, z, D.y) + 0.045; F.state = 'rest'; F.spin = 0;
    } else if (F.state === 'hand') {
      dropFrisbeeNearPlayer();
    }
    D.act = 'none'; D.throwT = 0; D.happyT = 0; D.awaitT = 0; D.stuckT = 0;
  }
  function syncFrisbee() {
    if (F.state === 'rest') {
      frisbee.position.set(F.x, F.y, F.z);
      frisbee.rotation.set(0, D.heading, 0);
    } else if (F.state === 'flying') {
      frisbee.position.set(F.x, F.y, F.z);
      frisbee.rotation.set(-0.2, F.spin, 0.14);
    } else if (F.state === 'mouth') {
      head.updateWorldMatrix(true, false);
      _tmpV.set(0, -0.085, 0.29); head.localToWorld(_tmpV);
      frisbee.position.copy(_tmpV);
      F.x = _tmpV.x; F.y = _tmpV.y; F.z = _tmpV.z;
      frisbee.rotation.set(0.12, D.heading, 0.05 * Math.sin(D.phase));
    } else if (F.state === 'hand') {
      const hs = player.hands(); const h = hs[1];
      frisbee.position.set(h.x, h.y + 0.06, h.z);
      F.x = h.x; F.y = h.y + 0.06; F.z = h.z;
      frisbee.rotation.set(0.12, player.heading, 0);
    }
  }

  // shared steering for fetch / return (same integrator + stuck detection as the follow logic)
  function steerTo(dt, dx, dz, dist, maxSp, gain) {
    const want = dist > 1e-3 ? Math.min(maxSp, dist * gain) : 0;
    const tx = dist > 1e-3 ? (dx / dist) * want : 0, tz = dist > 1e-3 ? (dz / dist) * want : 0;
    const k = Math.min(1, dt * 9);
    D.vx += (tx - D.vx) * k; D.vz += (tz - D.vz) * k;
    const sp = Math.hypot(D.vx, D.vz);
    let moved = 0;
    const steps = Math.max(1, Math.ceil(sp * dt / 0.2));
    for (let i = 0; i < steps; i++) moved += moveStep(dt / steps);
    D.speed = moved / Math.max(dt, 1e-4);
    if (sp > 0.35) D.heading = lerpAngle(D.heading, Math.atan2(D.vx, D.vz), Math.min(1, dt * 9));
    if (want > 0.6) {
      const expect = want * dt;
      if (moved < expect * 0.25) D.stuckT += dt; else D.stuckT = Math.max(0, D.stuckT - dt * 2);
    } else D.stuckT = 0;
    return moved;
  }

  // dt, t, mode ('walk' | 'riding' | 'cruise')
  D.update = (dt, t, mode) => {
    if (D.petCool > 0) D.petCool = Math.max(0, D.petCool - dt);
    if (D.awaitT > 0) D.awaitT = Math.max(0, D.awaitT - dt);
    if (D.happyT > 0) D.happyT = Math.max(0, D.happyT - dt);
    const walking = mode === 'walk';
    const distPlayer = distPlayerNow();
    let moved = 0;

    if (!walking) {
      // player is on a ride / cruising / driving the jet ski: cancel any frisbee play, wait where we are
      if (D.act !== 'none' || D.throwT > 0 || F.state === 'flying' || F.state === 'hand' || F.state === 'mouth') cancelPlay();
      D.happyT = 0; D.awaitT = 0;
      D.vx = 0; D.vz = 0; D.speed = 0; D.moving = false; D.stuckT = 0;
      D.state = 'wait';
    } else {
      // just got off a ride / ended cruise → regroup next to the player if we are not already close
      if (D.prevMode !== 'walk' && distPlayer > 2.5) snap();
      if (distPlayer > T.snapDist) {
        if (D.act !== 'none' || F.state === 'flying' || F.state === 'hand' || F.state === 'mouth') cancelPlay();
        snap();
      }

      // wind-up: the disc sits in the player's hand, then flies
      if (D.throwT > 0) {
        D.throwT -= dt;
        if (D.throwT <= 0) { D.throwT = 0; launchFrisbee(); }
      }
      if (F.state === 'flying') updateFlying(dt);

      // drop the sit-and-wait states when the player walks off
      if (distPlayer > 5.5) { D.happyT = 0; D.awaitT = 0; }

      if (D.act === 'fetch') {
        // chase the landed disc
        const dx = F.x - D.pos.x, dz = F.z - D.pos.z, dist = Math.hypot(dx, dz);
        moved = steerTo(dt, dx, dz, dist, G.fetchSpeed, 3.4);
        D.state = 'fetch';
        if (dist < G.catchR) catchFrisbee();
        else if (D.stuckT > G.fetchStuck) rescueToFrisbee();
      } else if (D.act === 'return') {
        // carry it back to the follow slot beside the player
        slot(_slot);
        const dx = _slot.x - D.pos.x, dz = _slot.z - D.pos.z, dist = Math.hypot(dx, dz);
        moved = steerTo(dt, dx, dz, dist, G.returnSpeed, 3.0);
        D.state = 'return';
        if (dist < G.returnR || distPlayer < 1.4) dropFrisbee();
        else if (D.stuckT > 2.2) { snap(); D.stuckT = 0; }
      } else if (D.throwT > 0 || D.happyT > 0) {
        // just petted / winding up: sit, face the player and wag (no follow)
        D.vx = 0; D.vz = 0; D.speed = 0; D.moving = false; D.stuckT = 0;
        D.heading = lerpAngle(D.heading, Math.atan2(player.pos.x - D.pos.x, player.pos.z - D.pos.z), Math.min(1, dt * 8));
        D.state = 'happy';
      } else if (D.awaitT > 0 && distPlayer < 3.2) {
        // dropped the disc at your feet: sit facing you, wait for a pat
        D.vx = 0; D.vz = 0; D.speed = 0; D.moving = false; D.stuckT = 0;
        D.heading = lerpAngle(D.heading, Math.atan2(player.pos.x - D.pos.x, player.pos.z - D.pos.z), Math.min(1, dt * 6));
        D.state = 'idle';
      } else {
        if (D.awaitT > 0) D.awaitT = 0;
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
    syncFrisbee();
  };

  let squint = 1;   // blended eye-open factor (1 = open, 0.34 = happy squint)
  function animate(dt, t) {
    const sp = D.speed;
    const moving = sp > 0.25;
    D.moveBlend += ((moving ? 1 : 0) - D.moveBlend) * Math.min(1, dt * 9);
    const runT = clamp((sp - 3.6) / 2.6, 0, 1);
    D.runBlend += (runT - D.runBlend) * Math.min(1, dt * 6);
    const happy = D.happyT > 0 && D.act === 'none';
    const awaiting = D.awaitT > 0 && D.act === 'none' && !happy;
    const eager = D.act === 'fetch';
    // sit down when idle for a while, waiting while the player rides, or right after a pat / bringing the disc back
    const sitWant = (!moving && (D.state === 'wait' || happy || awaiting || D.idleT > 3.0)) ? 1 : 0;
    D.sit += (sitWant - D.sit) * Math.min(1, dt * 5);
    const mb = D.moveBlend, rb = D.runBlend, sb = D.sit;

    // gait: trot at walking pace, faster gallop when running — phase driven by speed
    if (moving) D.phase += dt * (5.2 + sp * 2.4);
    const sw = Math.sin(D.phase), cw = Math.cos(D.phase);
    const amp = (0.22 + 0.42 * Math.min(1, sp / T.runMax)) * mb * (1 - sb * 0.7);
    FL.rotation.x = sw * amp + 0.35 * sb; BR.rotation.x = sw * amp - 1.15 * sb;
    FR.rotation.x = -sw * amp + 0.35 * sb; BL.rotation.x = -sw * amp - 1.15 * sb;

    // happy hop: little bounces while being petted (and once when the disc comes home)
    const hopT = happy ? D.happyT : 0;
    const hop = happy ? Math.max(0, Math.sin(hopT * 17)) * 0.09 : 0;
    // body: bob with the gait, lean in when running, tilt back on the haunches when sitting
    body.position.y = 0.40 + Math.abs(sw) * 0.035 * mb * (0.6 + 0.7 * rb) + Math.sin(t * 1.8) * 0.004 * (1 - mb) - 0.1 * sb + hop;
    body.rotation.x = 0.06 * rb * mb - 0.3 * sb;
    body.rotation.z = cw * 0.025 * mb + (happy ? Math.sin(t * 17) * 0.045 : 0);
    // head: stays up when sitting, looks around when idle, bobs a little with the trot; looks down when petted
    head.rotation.x = 0.3 * sb - 0.08 * rb * mb + Math.sin(D.phase * 2) * 0.03 * mb + (happy ? 0.12 : 0);
    head.rotation.y = (1 - mb) * Math.sin(t * 0.7) * 0.24 + Math.sin(t * 0.31 + 1) * 0.08 * mb + (eager ? Math.sin(t * 9) * 0.05 : 0);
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
    const wagFreq = 10.5 - 2.5 * rb + 1.5 * sb + (happy || awaiting ? 7 : 0) + (eager ? -2 : 0);
    const wagAmp = 0.5 - 0.18 * rb + 0.08 * sb + (happy || awaiting ? 0.22 : 0);
    tail.rotation.x = 0.7 + 0.15 * mb + 0.1 * sb;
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
    // high-level mode: follow | wait | fetch | return | sit
    mode: {
      get() {
        if (D.prevMode !== 'walk') return 'wait';
        if (D.act === 'fetch') return 'fetch';
        if (D.act === 'return') return 'return';
        if (D.happyT > 0 || D.awaitT > 0) return 'sit';
        return 'follow';
      },
    },
    // frisbee snapshot: state ('rest' | 'hand' | 'flying' | 'mouth'), current world position, landing target
    frisbeeInfo: {
      get() {
        return {
          state: F.state, x: +F.x.toFixed(3), y: +F.y.toFixed(3), z: +F.z.toFixed(3),
          landing: D.landing ? { x: +D.landing.x.toFixed(2), z: +D.landing.z.toFixed(2), y: +D.landing.y.toFixed(2), dist: D.landing.dist } : null,
          flight: F.state === 'flying' ? +Math.min(1, F.t).toFixed(3) : 0,
        };
      },
    },
    // interaction snapshot for verification
    play: {
      get() {
        return {
          mode: D.mode, happyT: +D.happyT.toFixed(2), awaitT: +D.awaitT.toFixed(2), petCool: +D.petCool.toFixed(2),
          throwT: +D.throwT.toFixed(2), petCount: D.petCount, fetchCount: D.fetchCount,
          holding: D.holding(), canPickup: D.canPickup(), pickupCount: D.pickupCount, throwCount: D.throwCount,
          prompt: D.promptKey(), squint: +squint.toFixed(2), landingOk: D.landing ? landOk(D.landing.x, D.landing.z, player.pos.y) : null,
        };
      },
    },
    frisbee: { get() { return frisbee; } },
  });

  // spawn next to the player at the entrance plaza; the frisbee rests on the ground beside the dog
  {
    const s = findSpot();
    D.pos.set(s.x, 0, s.z);
    D.y = groundAt(s.x, s.z, player.pos.y);
    D.heading = player.heading;
    place();
    D.idleT = 0;
    animate(0.016, 0);
    let fx = s.x + 0.55, fz = s.z + 0.15;
    if (!spotOk(fx, fz)) { fx = s.x; fz = s.z; }
    F.x = fx; F.z = fz; F.y = groundAt(fx, fz, D.y) + 0.045; F.state = 'rest';
    syncFrisbee();
  }
  return D;
}
