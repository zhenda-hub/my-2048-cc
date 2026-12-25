// Parade: a colourful procession (leader, flag bearers, balloon seller, drummer, clown, dancers, float)
// that marches one lap of the park every ~90 s (80 s on the route + 10 s rest), or on demand.
// Route (closed smooth loop): entrance plaza (0, 107) -> main street west lane -> 7/8 loop around the fountain
// (2, -45, r 12.4) -> main street east lane -> U-turn on the plaza. The crowd itself is batched:
// 7 InstancedMeshes for every walker's body parts + a handful of prop instances + one merged vertex-coloured
// float (plus its emissive star and additive light points) = ~17 draw calls for the whole parade.
// Nothing here collides with the player: the procession walks straight through and never blocks movement.
import * as THREE from '../../vendor/three/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { walkH } from './world.js';

export const PARADE = {
  lapSeconds: 80,     // seconds to complete one lap (speed is derived from the route length)
  gapSeconds: 10,     // rest between laps  → auto start every ~90 s
  firstDelay: 8,      // first automatic start after the page boots
  spacing: 1.85,      // metres between consecutive walkers
  bpm: 150,           // parade cadence, kept in sync with audio.js PARADE_STEP = 0.2 s (eighth note → 150 BPM)
};

// Leader's baton twirl (drum-major cone twirl). The baton is held by its lower end (the grip sits in the right hand),
// points up and sweeps a narrow cone around a near-vertical axis tilted slightly forward/outward, one turn every
// `beats` beats (2.5 beats/s → 0.8 s per turn). Uniform angular speed, phase-locked to the parade clock par.t so it
// lands on the music beat; the right arm only pumps a tiny bit on the beat instead of swinging the walk cycle.
const BATON = {
  radius: 0.90,              // local distance grip → outer tip (rod 0.03..0.81 + 0.06 knob)
  cone: 0.44,                // cone half-angle (rad) → tip circle radius 0.90·1.07·sin(0.44) ≈ 0.41 m
  axis: [0.12, 1.0, 0.22],   // cone axis in body frame: near vertical, tilted slightly right (+x) / forward (+z)
  armX: -1.15,               // raised right arm pitch (hand in front, chest height)
  armZ: 0.30,                // arm held out to the right so the twirl clears the head / hat
  pump: 0.05,                // beat-synced arm pump amplitude (rad)
  beats: 2,                  // one twirl per 2 beats (150 BPM → 0.8 s, 7.85 rad/s)
};

// ---------------------------------------------------------------------------
// Route: closed Catmull-Rom loop in the XZ plane (x, z)
// ---------------------------------------------------------------------------
const ROUTE_PTS = [
  // west lane of the main street, marching away from the plaza (z decreasing)
  [-1.8, 98], [-1.8, 78], [-1.8, 56], [-1.8, 34], [-1.8, 12], [-1.8, -4],
  // swing east of the garden lamp at (-3.2, -24) and approach the fountain ring
  [0.2, -14], [0.2, -23], [-1.2, -29.5],
  // loop around the fountain at (2, -45). The radius weaves ~10.6-12.6 m to clear the garden lamps (r 10.4 at 60°/120°),
  // the tree at 145° r 12.4, the sign at 8° r 13.1, the sign at 173° r 12.6, the bins at r 14.2 and the fountain r 8.55.
  [0.94, -32.85], [8.03, -34.56], [12.24, -37.83], [13.1, -43.3], [14.55, -45.6], [12.24, -52.2], [2.0, -57.3], [-6.84, -53.84], [-8.9, -48.97], [-8.7, -45.0], [-6.68, -38.91],
  // back to the east lane of the main street, heading to the plaza (z increasing)
  [-2.0, -29.5], [1.2, -21.0], [1.8, -13], [1.8, 12], [1.8, 34], [1.8, 56], [1.8, 78], [1.8, 98],
  // U-turn on the entrance plaza
  [2.6, 104.5], [0, 107.0], [-2.6, 104.5],
];

// Walkers in front of the float; `off` = metres behind the leader along the route
const WALKERS = [
  { role: 'leader', off: 0.0, scale: 1.07, shirt: 0x22395f, pants: 0xf4ead6, cap: 0x22395f, skin: 0xf2c9a0 },
  { role: 'flag', off: 1.9, scale: 1.0, shirt: 0xe2604c, pants: 0x22395f, cap: 0xf4ead6, skin: 0xe0a878, prop: 0xe2604c },
  { role: 'flag', off: 3.8, scale: 1.0, shirt: 0x1f8a86, pants: 0x2b3350, cap: 0xf4ead6, skin: 0xc68863, prop: 0x1f8a86 },
  { role: 'balloon', off: 5.8, scale: 1.0, shirt: 0xf2b84b, pants: 0x1f3556, cap: 0xe2604c, skin: 0xf7d7b5 },
  { role: 'drum', off: 7.7, scale: 1.04, shirt: 0xf4ead6, pants: 0x22395f, cap: 0xe2604c, skin: 0x9c6b4a },
  { role: 'clown', off: 9.8, scale: 1.08, shirt: 0xff8c42, pants: 0x8e6cc9, cap: 0xe2604c, skin: 0xfaf1e4 },
  { role: 'dancer', off: 11.8, scale: 0.98, shirt: 0xd98fb0, pants: 0xf4ead6, cap: 0xf2b84b, skin: 0xf2c9a0, prop: 0xd98fb0 },
  { role: 'dancer', off: 13.6, scale: 0.98, shirt: 0x7fd0bd, pants: 0xf4ead6, cap: 0xe2604c, skin: 0xe0a878, prop: 0x7fd0bd },
  { role: 'dancer', off: 15.4, scale: 0.98, shirt: 0xf2b84b, pants: 0x2b3350, cap: 0x1f8a86, skin: 0xc68863, prop: 0xf2b84b },
  { role: 'dancer', off: 17.2, scale: 0.98, shirt: 0x8e6cc9, pants: 0xf4ead6, cap: 0xff8c42, skin: 0xf7d7b5, prop: 0x8e6cc9 },
];
const FLOAT_OFF = 23.6;   // centre of the float, metres behind the leader (float is ~5.4 m long)
const CLOWN_IDX = WALKERS.findIndex((w) => w.role === 'clown');
const LEADER_IDX = WALKERS.findIndex((w) => w.role === 'leader');

const _col = new THREE.Color();
// Bake a single vertex colour into a geometry so many parts can be merged into one draw call.
function tint(g, hex) {
  const ng = g.index ? g.toNonIndexed() : g;
  const n = ng.attributes.position.count;
  const arr = new Float32Array(n * 3);
  _col.setHex(hex);
  for (let i = 0; i < n; i++) { arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (ng.attributes.uv) ng.deleteAttribute('uv');
  return ng;
}
// helpers returning already-tinted, positioned parts
function pBox(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
  return tint(g, hex);
}
function pCyl(rt, rb, h, x, y, z, hex, rx = 0, ry = 0, rz = 0, seg = 12) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
  return tint(g, hex);
}
function pSph(r, x, y, z, hex, sy = 1, seg = 10) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(1, sy, 1)));
  return tint(g, hex);
}
function pTorus(R, r, x, y, z, hex, arc = Math.PI * 2, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.TorusGeometry(R, r, 6, 20, arc);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
  return tint(g, hex);
}
function mergeParts(parts) { const g = mergeGeometries(parts, false); parts.forEach((p) => p.dispose()); return g; }
function radialTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,220,150,0.65)'); g.addColorStop(0.68, 'rgba(255,170,90,0.14)'); g.addColorStop(1, 'rgba(255,140,60,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createParade({ scene, onStart, onStop }) {
  // ---------------- route curve ----------------
  const curve = new THREE.CatmullRomCurve3(ROUTE_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5);
  const total = curve.getLength();
  const speed = total / PARADE.lapSeconds;
  const _p = new THREE.Vector3(), _tan = new THREE.Vector3();

  // ---------------- shared body geometry (same 1.9 m proportions as the crowd in npc.js) ----------------
  const gLeg = new THREE.BoxGeometry(0.15, 0.86, 0.16); gLeg.translate(0, -0.43, 0);
  const gArm = new THREE.BoxGeometry(0.1, 0.56, 0.11); gArm.translate(0, -0.28, 0);
  const gTorso = new THREE.BoxGeometry(0.42, 0.58, 0.23); gTorso.translate(0, 0.29, 0);
  const gHead = new THREE.SphereGeometry(0.125, 9, 7);
  const gCap = new THREE.SphereGeometry(0.136, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.55); gCap.translate(0, 0.03, 0.01);
  const gBrim = new THREE.BoxGeometry(0.22, 0.03, 0.16); gBrim.translate(0, 0.05, 0.14);
  const gCapFull = (() => {
    const a = gCap.toNonIndexed(), b = gBrim.toNonIndexed();
    return mergeGeometries([a, b], false);
  })();

  const stdWhite = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const matLeg = stdWhite(), matArm = stdWhite(), matTorso = stdWhite(), matHead = stdWhite(), matCap = stdWhite();
  const mkInst = (geo, mat, count) => {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m); return m;
  };
  const NW = WALKERS.length;
  const im = {
    legL: mkInst(gLeg, matLeg, NW), legR: mkInst(gLeg, matLeg, NW),
    armL: mkInst(gArm, matArm, NW), armR: mkInst(gArm, matArm, NW),
    torso: mkInst(gTorso, matTorso, NW), head: mkInst(gHead, matHead, NW), cap: mkInst(gCapFull, matCap, NW),
  };
  WALKERS.forEach((w, i) => {
    im.torso.setColorAt(i, _col.setHex(w.shirt));
    im.armL.setColorAt(i, _col.setHex(w.shirt)); im.armR.setColorAt(i, _col.setHex(w.shirt));
    im.legL.setColorAt(i, _col.setHex(w.pants)); im.legR.setColorAt(i, _col.setHex(w.pants));
    im.head.setColorAt(i, _col.setHex(w.skin));
    im.cap.setColorAt(i, _col.setHex(w.cap));
  });
  const _hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const _m4 = new THREE.Matrix4();

  // ---------------- props (each one draw call or instanced) ----------------
  const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 });
  const propMatVC = (opts) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05, ...opts });

  // flags (2 instanced): pole + cloth, instanceColor tints the cloth
  const flagGeo = mergeParts([
    pBox(0.035, 1.9, 0.035, 0, 0.95, 0, 0xf4ead6),
    pBox(0.74, 0.5, 0.03, 0.39, 1.6, 0, 0xffffff),
    pBox(0.74, 0.1, 0.032, 0.39, 1.6, 0, 0xfff6e0),
  ]);
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const flags = new THREE.InstancedMesh(flagGeo, flagMat, 2);
  flags.frustumCulled = false; flags.castShadow = true; flags.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flags.setColorAt(0, _col.setHex(0xe2604c)); flags.setColorAt(1, _col.setHex(0x1f8a86));
  scene.add(flags);

  // balloons (3 instanced): sphere + string
  const balloonGeo = mergeParts([
    pSph(0.24, 0, 0, 0, 0xffffff, 1.18, 10),
    pCyl(0.012, 0.012, 0.9, 0, -0.62, 0, 0xffffff, 0, 0, 0, 4),
  ]);
  const balloonMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 });
  const balloons = new THREE.InstancedMesh(balloonGeo, balloonMat, 3);
  balloons.frustumCulled = false; balloons.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  balloons.setColorAt(0, _col.setHex(0xe2604c)); balloons.setColorAt(1, _col.setHex(0xf2b84b)); balloons.setColorAt(2, _col.setHex(0x2fd8d0));
  scene.add(balloons);

  // drum (1): coral shell + cream heads + gold rims, carried in front of the drummer
  const drumGeo = mergeParts([
    pCyl(0.27, 0.27, 0.28, 0, 0, 0, 0xe2604c, Math.PI / 2),
    pCyl(0.29, 0.29, 0.04, 0, 0, 0.14, 0xfff6e0, Math.PI / 2),
    pCyl(0.29, 0.29, 0.04, 0, 0, -0.14, 0xfff6e0, Math.PI / 2),
    pCyl(0.29, 0.29, 0.05, 0, 0, 0.06, 0xf2b84b, Math.PI / 2),
    pCyl(0.29, 0.29, 0.05, 0, 0, -0.06, 0xf2b84b, Math.PI / 2),
  ]);
  const drum = new THREE.Mesh(drumGeo, propMat);
  drum.castShadow = true; drum.frustumCulled = false; scene.add(drum);

  // leader's top hat (1) + clown's party hat (1) + clown's juggling balls (3 instanced) + leader's baton (1)
  const hatTopGeo = mergeParts([
    pCyl(0.15, 0.16, 0.3, 0, 0.15, 0, 0x22395f),
    pCyl(0.26, 0.26, 0.04, 0, 0.02, 0, 0x22395f),
    pCyl(0.161, 0.161, 0.06, 0, 0.06, 0, 0xf2b84b),
  ]);
  const hatTop = new THREE.Mesh(hatTopGeo, propMat); hatTop.castShadow = true; hatTop.frustumCulled = false; scene.add(hatTop);
  const hatClownGeo = mergeParts([
    pCyl(0.02, 0.2, 0.5, 0, 0.25, 0, 0xe2604c, 0, 0, 0.12, 10),
    pSph(0.07, 0, 0.52, 0, 0xf2b84b),
  ]);
  const hatClown = new THREE.Mesh(hatClownGeo, propMat); hatClown.castShadow = true; hatClown.frustumCulled = false; scene.add(hatClown);
  const juggleGeo = new THREE.SphereGeometry(0.09, 8, 6);
  const juggleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const juggle = new THREE.InstancedMesh(juggleGeo, juggleMat, 3);
  juggle.frustumCulled = false; juggle.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  juggle.setColorAt(0, _col.setHex(0xe2604c)); juggle.setColorAt(1, _col.setHex(0xf2b84b)); juggle.setColorAt(2, _col.setHex(0x2fd8d0));
  scene.add(juggle);
  // clown nose is baked as a tiny sphere? keep the head clean; the hat + juggling balls read as "clown"
  // Baton: grip at the local origin (lower knob centre), rod + far knob extend up +Y to y = BATON.radius (0.90).
  // The mesh is placed at batonN (hand) with a quaternion that points +Y along the twirl direction (see update()).
  const batonGeo = mergeParts([
    pCyl(0.03, 0.03, 0.78, 0, 0.42, 0, 0xf4ead6, 0, 0, 0, 6),
    pSph(0.06, 0, BATON.radius - 0.06, 0, 0xf2b84b), pSph(0.06, 0, 0, 0, 0xf2b84b),
  ]);
  const baton = new THREE.Mesh(batonGeo, propMat); baton.castShadow = true; baton.frustumCulled = false; scene.add(baton);

  // ---------------- float (1 merged vertex-coloured mesh + spinning star + additive lights) ----------------
  const floatGroup = new THREE.Group();
  floatGroup.name = 'parade-float';
  scene.add(floatGroup);
  const floatGeo = mergeParts([
    // chassis + trim + deck
    pBox(1.86, 0.55, 5.2, 0, 0.85, 0, 0xe2604c),
    pBox(1.96, 0.16, 5.3, 0, 1.17, 0, 0xfff6e0),
    pBox(2.04, 0.14, 5.4, 0, 1.3, 0, 0x22395f),
    pBox(0.08, 0.5, 3.6, 0.97, 0.86, 0, 0x1f8a86), pBox(0.08, 0.5, 3.6, -0.97, 0.86, 0, 0x1f8a86),
    pBox(0.1, 0.5, 1.3, 0.97, 0.86, 1.85, 0xf2b84b), pBox(0.1, 0.5, 1.3, -0.97, 0.86, 1.85, 0xf2b84b),
    pBox(0.1, 0.5, 1.3, 0.97, 0.86, -1.85, 0xf2b84b), pBox(0.1, 0.5, 1.3, -0.97, 0.86, -1.85, 0xf2b84b),
    // wheels + hubs
    pCyl(0.4, 0.4, 0.24, 0.97, 0.42, 1.7, 0x1c1e22, 0, 0, Math.PI / 2, 14), pCyl(0.4, 0.4, 0.24, -0.97, 0.42, 1.7, 0x1c1e22, 0, 0, Math.PI / 2, 14),
    pCyl(0.4, 0.4, 0.24, 0.97, 0.42, -1.7, 0x1c1e22, 0, 0, Math.PI / 2, 14), pCyl(0.4, 0.4, 0.24, -0.97, 0.42, -1.7, 0x1c1e22, 0, 0, Math.PI / 2, 14),
    pSph(0.14, 1.09, 0.42, 1.7, 0xf2b84b), pSph(0.14, -1.09, 0.42, 1.7, 0xf2b84b),
    pSph(0.14, 1.09, 0.42, -1.7, 0xf2b84b), pSph(0.14, -1.09, 0.42, -1.7, 0xf2b84b),
    // corner posts
    pBox(0.1, 2.25, 0.1, 0.9, 2.45, 2.45, 0xfff6e0), pBox(0.1, 2.25, 0.1, -0.9, 2.45, 2.45, 0xfff6e0),
    pBox(0.1, 2.25, 0.1, 0.9, 2.45, -2.45, 0xfff6e0), pBox(0.1, 2.25, 0.1, -0.9, 2.45, -2.45, 0xfff6e0),
    // striped canopy roof (alternating coral / cream across z)
    pBox(2.3, 0.16, 1.08, 0, 3.58, -2.2, 0xe2604c), pBox(2.3, 0.16, 1.08, 0, 3.58, -1.1, 0xfff6e0),
    pBox(2.3, 0.16, 1.08, 0, 3.58, 0, 0xe2604c), pBox(2.3, 0.16, 1.08, 0, 3.58, 1.1, 0xfff6e0),
    pBox(2.3, 0.16, 1.08, 0, 3.58, 2.2, 0xe2604c),
    pBox(2.36, 0.12, 5.5, 0, 3.46, 0, 0xf2b84b),
    // gold arches front / back
    pTorus(1.02, 0.08, 0, 2.05, 2.55, 0xf2b84b, Math.PI), pTorus(1.02, 0.08, 0, 2.05, -2.55, 0xf2b84b, Math.PI),
    // pedestal + speakers + seat
    pCyl(0.38, 0.46, 0.62, 0, 1.69, 0, 0xf2b84b, 0, 0, 0, 14), pCyl(0.9, 0.9, 0.05, 0, 1.4, 0, 0xf2b84b, 0, 0, 0, 20),
    pBox(0.44, 0.72, 0.4, 0.68, 3.02, 2.28, 0x1c1e22), pBox(0.44, 0.72, 0.4, -0.68, 3.02, 2.28, 0x1c1e22),
    pCyl(0.16, 0.16, 0.06, 0.68, 3.02, 2.5, 0x3b4048, Math.PI / 2), pCyl(0.16, 0.16, 0.06, -0.68, 3.02, 2.5, 0x3b4048, Math.PI / 2),
    // balloons tied to the roof corners
    pSph(0.28, 1.0, 4.15, 2.2, 0xe2604c, 1.15), pSph(0.28, -1.0, 4.2, 2.2, 0xf2b84b, 1.15),
    pSph(0.28, 1.0, 4.2, -2.2, 0x2fd8d0, 1.15), pSph(0.28, -1.0, 4.15, -2.2, 0xd98fb0, 1.15),
    // two "crew" standing on the deck (torso + head + cap)
    pBox(0.42, 0.58, 0.23, 0.42, 1.67, 1.5, 0xf2b84b), pSph(0.125, 0.42, 2.1, 1.5, 0xf2c9a0), pSph(0.14, 0.42, 2.17, 1.5, 0xe2604c, 0.6),
    pBox(0.42, 0.58, 0.23, -0.42, 1.67, -1.5, 0x1f8a86), pSph(0.125, -0.42, 2.1, -1.5, 0xe0a878), pSph(0.14, -0.42, 2.17, -1.5, 0xf4ead6, 0.6),
  ]);
  const floatMesh = new THREE.Mesh(floatGeo, propMat);
  floatMesh.castShadow = true; floatMesh.receiveShadow = false; floatMesh.frustumCulled = false;
  floatGroup.add(floatMesh);

  // spinning emblem star above the pedestal
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb020, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.3 });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), starMat);
  star.scale.set(1, 1.45, 1); star.position.set(0, 4.42, 0); star.frustumCulled = false;
  floatGroup.add(star);

  // additive light points on the float (12): canopy edge, arches, wheels — glow pulses with the show beat
  const flPos = [
    1.0, 3.42, 2.45, -1.0, 3.42, 2.45, 1.0, 3.42, -2.45, -1.0, 3.42, -2.45,
    0, 3.4, 2.45, 0, 3.4, -2.45, 1.0, 3.42, 0, -1.0, 3.42, 0,
    0, 5.15, 0, 0.85, 1.55, 2.65, -0.85, 1.55, 2.65, 0, 1.55, 2.65,
  ];
  const flCol = new Float32Array((flPos.length / 3) * 3);
  {
    const palette = [0xff7a5c, 0xffd166, 0x4fe0d0, 0xff9ec0];
    for (let i = 0; i < flPos.length / 3; i++) { _col.setHex(palette[i % palette.length]); flCol[i * 3] = _col.r; flCol[i * 3 + 1] = _col.g; flCol[i * 3 + 2] = _col.b; }
  }
  const flGeo = new THREE.BufferGeometry();
  flGeo.setAttribute('position', new THREE.Float32BufferAttribute(flPos, 3));
  flGeo.setAttribute('color', new THREE.BufferAttribute(flCol, 3));
  const flMat = new THREE.PointsMaterial({
    map: radialTexture(), size: 1.55, sizeAttenuation: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0.75, fog: false,
  });
  const floatLights = new THREE.Points(flGeo, flMat);
  floatLights.name = 'parade-float-lights'; floatLights.frustumCulled = false; floatLights.renderOrder = 7;
  floatGroup.add(floatLights);

  // ---------------- per-frame rig (shared dummy hierarchy) ----------------
  const root = new THREE.Object3D(), torsoN = new THREE.Object3D(), armL = new THREE.Object3D(), armR = new THREE.Object3D(), legL = new THREE.Object3D(), legR = new THREE.Object3D(), headN = new THREE.Object3D(), capN = new THREE.Object3D();
  // attachment nodes: the leader's top hat / the clown's party hat ride on the HEAD node (so they inherit the walk
  // bob, torso lean and head sway), the leader's baton rides on the right ARM node just past the hand (pivot = hand).
  const hatTopN = new THREE.Object3D(), hatClownN = new THREE.Object3D(), batonN = new THREE.Object3D();
  root.add(legL, legR, torsoN); torsoN.add(armL, armR, headN); headN.add(capN, hatTopN, hatClownN); armR.add(batonN);
  legL.position.set(-0.105, 0.88, 0); legR.position.set(0.105, 0.88, 0);
  torsoN.position.set(0, 0.88, 0);
  armL.position.set(-0.27, 0.5, 0); armR.position.set(0.27, 0.5, 0);
  headN.position.set(0, 0.69, 0); capN.position.set(0, 0, 0);
  const HAT_LIFT = 0.115;            // hat base height above the head-sphere centre (sphere radius 0.125 → 1 cm sunk in, no gap)
  hatTopN.position.set(0, HAT_LIFT, 0);
  hatClownN.position.set(0, HAT_LIFT, 0);
  batonN.position.set(0.05, -0.56, 0.1);   // right hand (arm box spans 0..-0.56 in armR's local Y; nudged forward/out so the twirl clears the head)
  const JUG_SLOT = 0.3, JUG_FLIGHT = 0.6, JUG_APEX = 0.5;   // 3-ball cascade: throw every 0.3 s, 0.6 s airborne, 0.3 s held
  const _hl = new THREE.Vector3(), _hr = new THREE.Vector3(), _vp = new THREE.Vector3(), _vq = new THREE.Vector3(), _vu = new THREE.Vector3();
  // baton cone-twirl scratch: axis a, orthonormal basis (u, v) ⟂ a, direction d
  const BATON_PERIOD = BATON.beats * 60 / PARADE.bpm;   // seconds per twirl (0.8 s at 150 BPM, 2 beats)
  const BATON_BEAT_HZ = PARADE.bpm / 60;                // 2.5 beats/s
  const _bAxis = new THREE.Vector3(...BATON.axis).normalize();
  const _bU = new THREE.Vector3(1, 0, 0).addScaledVector(_bAxis, -_bAxis.x).normalize();
  const _bV = new THREE.Vector3().crossVectors(_bU, _bAxis);
  const _bD = new THREE.Vector3();
  const _qRoot = new THREE.Quaternion(), _qTorso = new THREE.Quaternion(), _qArm = new THREE.Quaternion(), _qLoc = new THREE.Quaternion(), _qPar = new THREE.Quaternion(), _qDes = new THREE.Quaternion();
  const _yAxis = new THREE.Vector3(0, 1, 0);
  // direction of the baton (+Y from grip to tip) on the twirl cone at phase phi: a·cos(cone) + (u·cosφ + v·sinφ)·sin(cone)
  function batonDir(phi, out) {
    const ca = Math.cos(BATON.cone), sa = Math.sin(BATON.cone), cp = Math.cos(phi), sp = Math.sin(phi);
    return out.set(0, 0, 0).addScaledVector(_bAxis, ca).addScaledVector(_bU, sa * cp).addScaledVector(_bV, sa * sp);
  }
  function applyWorld(mesh, node) { node.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale); }
  const V3 = (v) => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
  let rig = null;

  // ---------------- state ----------------
  const par = {
    running: false, s: 0, t: 0, wait: PARADE.firstDelay, laps: 0, level: 0,
    routeLength: total, speed, lapSeconds: PARADE.lapSeconds, gapSeconds: PARADE.gapSeconds,
  };
  let elapsed = 0, showLevel = 0;

  function start(manual = false) {
    const was = par.running;
    par.running = true; par.s = 0; par.t = 0; par.laps++;
    if (!was || manual) { if (onStart) onStart(manual); }
  }
  function stop(manual = true) {
    if (!par.running) return;
    par.running = false; par.wait = PARADE.gapSeconds;
    if (onStop) onStop(manual);
  }
  function toggle() { if (par.running) stop(true); else start(true); }

  // world position of a local offset attached to a walker at (x, z, heading)
  function localToWorld(x, z, h, lx, lz, out) {
    const c = Math.cos(h), s = Math.sin(h);
    out.x = x + lx * c + lz * s;
    out.z = z - lx * s + lz * c;
  }
  const _w = { x: 0, z: 0 };
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3();

  function update(dt, _elapsed, _night, showL = 0) {
    elapsed += dt; showLevel = showL;
    if (par.running) {
      par.t += dt; par.s += speed * dt;
      par.level += (1 - par.level) * Math.min(1, dt * 3.2);
      if (par.s >= total) {
        par.running = false; par.wait = PARADE.gapSeconds;
        par.s = total;
      }
    } else {
      par.level += (0 - par.level) * Math.min(1, dt * 3.2);
      if (par.level < 0.02) par.level = 0;
      if (par.wait > 0) { par.wait -= dt; if (par.wait <= 0) start(false); }
    }
    const visible = par.running || par.level > 0.01;
    if (!visible) {
      rig = null;
      // hide everything cheaply: zero-scale instance matrices + hide groups
      for (const k in im) im[k].visible = false;
      flags.visible = balloons.visible = drum.visible = hatTop.visible = hatClown.visible = juggle.visible = baton.visible = false;
      floatGroup.visible = false;
      return;
    }
    for (const k in im) im[k].visible = true;
    flags.visible = balloons.visible = drum.visible = hatTop.visible = hatClown.visible = juggle.visible = baton.visible = true;
    floatGroup.visible = true;

    const lv = par.level;
    let flagIdx = 0, balloonIdx = 0, jugIdx = 0;
    // baton twirl phase: uniform, phase-locked to the parade clock (par.t) so each turn lands on the 150 BPM beat
    const batonPhi = (par.t / BATON_PERIOD) * Math.PI * 2;
    const batonBeat = par.t * BATON_BEAT_HZ * Math.PI * 2;
    rig = { t: +par.t.toFixed(3), s: +par.s.toFixed(2), leader: null, clown: null };

    for (let i = 0; i < NW; i++) {
      const w = WALKERS[i];
      const s = ((par.s - w.off) % total + total) % total;
      const u = s / total;
      curve.getPointAt(u, _p);
      curve.getTangentAt(u, _tan);
      const targetH = Math.atan2(_tan.x, _tan.z);
      // walk phase advances with distance (2 steps per 1.85 m) — independent of frame rate
      const stride = 1.85;
      const ph = (s / stride) * Math.PI * 2 + i * 0.7;
      const sw = Math.sin(ph), amp = 0.5;
      let bob = Math.abs(Math.cos(ph)) * 0.05;
      let gy = walkH(_p.x, _p.z); if (gy < 0.02) gy = Math.max(gy, 0.02);

      // per-role pose
      let armLx = -sw * amp * 0.85, armRx = sw * amp * 0.85, armLz = 0.07, armRz = -0.07;
      let torsoRx = 0.05, extraY = 0, headY = Math.sin(elapsed * 0.9 + i * 1.3) * 0.3;
      if (w.role === 'leader') {
        // high-step march: legs lift high, right arm swings the baton
        legL.rotation.x = Math.max(0, Math.sin(ph)) * 0.85; legR.rotation.x = Math.max(0, -Math.sin(ph)) * 0.85;
        // right arm holds the baton up and out to the right with a small pump on the beat (no walk-cycle flailing);
        // the twirl itself lives on batonN (see the quaternion block below)
        armRx = BATON.armX + Math.sin(batonBeat) * BATON.pump; armRz = BATON.armZ;
        torsoRx = 0.03; bob = Math.abs(Math.cos(ph)) * 0.07;
      } else if (w.role === 'flag') {
        armRx = -2.45; armRz = -0.18; armLx = sw * 0.25;
        torsoRx = 0.01;
      } else if (w.role === 'balloon') {
        armRx = -1.75 + Math.sin(ph * 1.5) * 0.12; armRz = -0.22;
      } else if (w.role === 'drum') {
        // both sticks beat alternately on the drum
        armLx = -1.15 + Math.sin(elapsed * 9.5 + i) * 0.32; armRx = -1.15 - Math.sin(elapsed * 9.5 + i) * 0.32;
        armLz = 0.16; armRz = -0.16; torsoRx = 0.08;
      } else if (w.role === 'clown') {
        // both hands out in front, slight toss rhythm matching the 0.3 s throw cadence (3.3 throws/s)
        armLx = -1.55 + Math.sin(elapsed * 10.5) * 0.12; armRx = -1.55 - Math.sin(elapsed * 10.5) * 0.12;
        armLz = -0.32; armRz = 0.32; bob = Math.abs(Math.cos(ph * 1.5)) * 0.1; torsoRx = -0.04; headY = Math.sin(elapsed * 5.2) * 0.45;
      } else { // dancer
        armRx = -0.6 + Math.sin(elapsed * 5.5 + i * 1.9) * 0.75; armLx = -0.6 + Math.sin(elapsed * 5.5 + i * 1.9 + Math.PI) * 0.75;
        armRz = -0.35; armLz = 0.35; bob = Math.abs(Math.cos(ph * 1.4)) * 0.08;
        torsoRx = 0.02 + Math.sin(elapsed * 5.5 + i) * 0.05;
      }
      if (w.role !== 'leader') { legL.rotation.x = sw * amp; legR.rotation.x = -sw * amp; }
      const yaw = targetH + (w.role === 'clown' ? Math.sin(elapsed * 3 + i) * 0.12 : 0);
      root.position.set(_p.x, gy + bob, _p.z);
      root.rotation.set(0, yaw, 0);
      root.scale.setScalar(w.scale);
      armL.rotation.set(armLx, 0, armLz); armR.rotation.set(armRx, 0, armRz);
      torsoN.rotation.set(torsoRx, sw * 0.06, 0);
      headN.rotation.y = headY;
      if (w.role === 'leader') {
        // Baton orientation is authored in the walker's body frame (root yaw only) so the torso sway / arm pump
        // carry the grip without wobbling the cone axis. batonN sits on armR at the hand, so convert:
        //   batonN.q = (R_root · R_torso · R_armR)⁻¹ · R_root · R_local(d)
        batonDir(batonPhi, _bD);
        _qLoc.setFromUnitVectors(_yAxis, _bD);
        _qRoot.setFromAxisAngle(_yAxis, yaw);
        _qArm.setFromEuler(armR.rotation);
        _qTorso.setFromEuler(torsoN.rotation);
        _qPar.copy(_qRoot).multiply(_qTorso).multiply(_qArm).invert();
        _qDes.copy(_qRoot).multiply(_qLoc);
        batonN.quaternion.copy(_qPar).multiply(_qDes);
      }
      root.updateMatrixWorld(true);
      im.legL.setMatrixAt(i, legL.matrixWorld); im.legR.setMatrixAt(i, legR.matrixWorld);
      im.armL.setMatrixAt(i, armL.matrixWorld); im.armR.setMatrixAt(i, armR.matrixWorld);
      im.torso.setMatrixAt(i, torsoN.matrixWorld); im.head.setMatrixAt(i, headN.matrixWorld);
      im.cap.setMatrixAt(i, capN.matrixWorld);

      const sc = w.scale;
      if (w.role === 'flag' && flagIdx < 2) {
        // pole in the raised right hand, waving slightly
        localToWorld(_p.x, _p.z, yaw, 0.42 * sc, 0.08, _w);
        _e.set(0.05, yaw, Math.sin(elapsed * 3.2 + flagIdx * 1.4) * 0.12, 'YXZ');
        _m4.compose(_v3.set(_w.x, gy + 1.25 * sc, _w.z), _q.setFromEuler(_e), _s3.setScalar(sc));
        flags.setMatrixAt(flagIdx++, _m4);
      } else if (w.role === 'balloon' && balloonIdx < 3) {
        // three balloons floating above the raised hand, bobbing out of phase
        localToWorld(_p.x, _p.z, yaw, 0.34 * sc + (balloonIdx - 1) * 0.34, 0.05 + (balloonIdx % 2) * 0.16, _w);
        const by = gy + (2.95 + Math.sin(elapsed * 1.6 + balloonIdx * 2.1) * 0.13) * sc;
        _m4.compose(_v3.set(_w.x, by, _w.z), _q.identity(), _s3.setScalar(sc));
        balloons.setMatrixAt(balloonIdx++, _m4);
      } else if (w.role === 'drum') {
        localToWorld(_p.x, _p.z, yaw, 0, 0.34 * sc, _w);
        _e.set(0, yaw, 0, 'YXZ');
        _m4.compose(_v3.set(_w.x, gy + 1.08 * sc, _w.z), _q.setFromEuler(_e), _s3.setScalar(sc));
        drum.position.set(_w.x, gy + 1.08 * sc, _w.z); drum.rotation.set(0, yaw, 0); drum.scale.setScalar(sc);
      } else if (w.role === 'leader') {
        // top hat + baton are placed straight from their rig nodes' world matrices (exact follow of head / arm)
        applyWorld(hatTop, hatTopN);
        applyWorld(baton, batonN);
        if (i === LEADER_IDX) {
          const headC = _v3.set(0, 0, 0).applyMatrix4(headN.matrixWorld).clone();
          const headUp = _vq.set(0, 1, 0).transformDirection(headN.matrixWorld).clone();
          const headTop = headC.clone().addScaledVector(headUp, 0.125 * sc);
          const hatBase = _v3.set(0, 0, 0).applyMatrix4(hatTopN.matrixWorld).clone();
          const hatUp = _vq.set(0, 1, 0).transformDirection(hatTopN.matrixWorld).clone();
          const hatTopW = hatBase.clone().addScaledVector(hatUp, 0.3 * sc);
          const hand = _v3.set(0, 0, 0).applyMatrix4(batonN.matrixWorld).clone();
          const bAxis = _vq.set(0, 1, 0).transformDirection(batonN.matrixWorld).clone().normalize();
          const bTip = hand.clone().addScaledVector(bAxis, BATON.radius * sc);
          const bMid = hand.clone().addScaledVector(bAxis, 0.42 * sc);
          rig.leader = {
            headCenter: V3(headC), headTop: V3(headTop), headUp: V3(headUp),
            hatBase: V3(hatBase), hatUp: V3(hatUp), hatTop: V3(hatTopW),
            hatOffset: +(hatBase.clone().sub(headTop).dot(headUp)).toFixed(4),
            hatGap: +hatBase.distanceTo(headTop).toFixed(4),
            hand: V3(hand), batonAxis: V3(bAxis), batonEndA: V3(bTip), batonEndB: V3(hand),
            batonGrip: V3(hand), batonMid: V3(bMid), batonTip: V3(bTip),
            batonSpin: +batonPhi.toFixed(3), batonTwirlSpeed: +(Math.PI * 2 / BATON_PERIOD).toFixed(3),
            batonPivotToHand: +hand.distanceTo(_v3.set(0.05, -0.56, 0.1).applyMatrix4(armR.matrixWorld)).toFixed(4),
            stepPhase: +ph.toFixed(3), heading: +yaw.toFixed(4),
          };
        }
      } else if (w.role === 'clown') {
        // party hat from its head node + 3-ball cascade between the two hands
        applyWorld(hatClown, hatClownN);
        _hl.set(0.02, -0.5, 0.05).applyMatrix4(armL.matrixWorld);
        _hr.set(-0.02, -0.5, 0.05).applyMatrix4(armR.matrixWorld);
        const balls = [];
        for (let j = 0; j < 3; j++) {
          // ball j is thrown at slots n ≡ j (mod 3); each slot is JUG_SLOT s; even slot = right→left, odd = left→right;
          // 0.6 s airborne (parabola) then 0.3 s held in the catching hand → continuous, no teleport, phase-locked.
          const u = elapsed / JUG_SLOT - j;
          const m = Math.floor(u / 3);
          const n = 3 * m + j;
          const tSince = elapsed - n * JUG_SLOT;
          const fromR = ((n % 2) + 2) % 2 === 0;
          const A = fromR ? _hr : _hl, B = fromR ? _hl : _hr;
          let bx, by, bz;
          if (tSince < JUG_FLIGHT) {
            const s = Math.max(0, tSince / JUG_FLIGHT);
            const arc = 4 * s * (1 - s) * JUG_APEX * sc;
            bx = A.x + (B.x - A.x) * s;
            by = A.y + (B.y - A.y) * s + arc;
            bz = A.z + (B.z - A.z) * s + Math.sin(Math.PI * s) * 0.18 * sc;
          } else {
            const d = Math.min(1, Math.max(0, (tSince - JUG_FLIGHT) / JUG_SLOT));
            const dip = Math.sin(Math.PI * d) * 0.06 * sc;
            bx = B.x; by = B.y - dip; bz = B.z;
          }
          _m4.compose(_vp.set(bx, by, bz), _q.identity(), _s3.setScalar(sc));
          juggle.setMatrixAt(jugIdx++, _m4);
          balls.push({ x: +bx.toFixed(3), y: +by.toFixed(3), z: +bz.toFixed(3), phase: +((tSince < JUG_FLIGHT ? tSince / JUG_FLIGHT * 0.78 : 0.78 + (tSince - JUG_FLIGHT) / JUG_SLOT * 0.22)).toFixed(3), dir: fromR ? 'R>L' : 'L>R', airborne: tSince < JUG_FLIGHT });
        }
        if (i === CLOWN_IDX) {
          const headC = _v3.set(0, 0, 0).applyMatrix4(headN.matrixWorld).clone();
          const headUp = _vq.set(0, 1, 0).transformDirection(headN.matrixWorld).clone();
          const headTop = headC.clone().addScaledVector(headUp, 0.125 * sc);
          const hatBase = _v3.set(0, 0, 0).applyMatrix4(hatClownN.matrixWorld).clone();
          const hatUp = _vq.set(0, 1, 0).transformDirection(hatClownN.matrixWorld).clone();
          rig.clown = {
            headCenter: V3(headC), headTop: V3(headTop), headUp: V3(headUp),
            hatBase: V3(hatBase), hatUp: V3(hatUp),
            hatOffset: +(hatBase.clone().sub(headTop).dot(headUp)).toFixed(4),
            hatGap: +hatBase.distanceTo(headTop).toFixed(4),
            handL: V3(_hl), handR: V3(_hr), balls,
          };
        }
      }
    }
    // extraneous prop instances (only if some were not written this frame) → hide
    while (flagIdx < 2) flags.setMatrixAt(flagIdx++, _hide);
    while (balloonIdx < 3) balloons.setMatrixAt(balloonIdx++, _hide);
    while (jugIdx < 3) juggle.setMatrixAt(jugIdx++, _hide);

    // ---------------- float ----------------
    {
      const s = ((par.s - FLOAT_OFF) % total + total) % total, u = s / total;
      curve.getPointAt(u, _p); curve.getTangentAt(u, _tan);
      const h = Math.atan2(_tan.x, _tan.z);
      const gy = Math.max(0.02, walkH(_p.x, _p.z));
      floatGroup.position.set(_p.x, gy + Math.sin(elapsed * 2.4) * 0.025, _p.z);
      floatGroup.rotation.set(Math.sin(elapsed * 1.7) * 0.012, h, Math.sin(elapsed * 1.3) * 0.01);
      star.rotation.y = elapsed * 1.8;
      const pulse = 1 + 0.06 * Math.sin(elapsed * 6.4);
      star.scale.set(pulse, 1.45 * pulse, pulse);
      starMat.emissiveIntensity = 0.7 + 0.5 * lv + 0.45 * showLevel * (0.5 + 0.5 * Math.sin(elapsed * 6.4));
      flMat.opacity = Math.min(1, lv * (0.55 + 0.25 * Math.sin(elapsed * 5.2) ** 2 + 0.35 * showLevel));
    }

    for (const k in im) im[k].instanceMatrix.needsUpdate = true;
    flags.instanceMatrix.needsUpdate = true;
    balloons.instanceMatrix.needsUpdate = true;
    juggle.instanceMatrix.needsUpdate = true;
  }

  // initial placement (0, 0, 0) so the first rendered frame is consistent
  update(0);

  function state() {
    const members = [];
    if (par.running || par.level > 0.01) {
      for (let i = 0; i < NW; i++) {
        const w = WALKERS[i];
        const s = ((par.s - w.off) % total + total) % total, u = s / total;
        curve.getPointAt(u, _p); curve.getTangentAt(u, _tan);
        members.push({ role: w.role, x: +_p.x.toFixed(2), z: +_p.z.toFixed(2), heading: +Math.atan2(_tan.x, _tan.z).toFixed(3) });
      }
      const s = ((par.s - FLOAT_OFF) % total + total) % total, u = s / total;
      curve.getPointAt(u, _p);
      members.push({ role: 'float', x: +_p.x.toFixed(2), z: +_p.z.toFixed(2), heading: +Math.atan2(curve.getTangentAt(u).x, curve.getTangentAt(u).z).toFixed(3) });
    }
    return {
      running: par.running, s: +par.s.toFixed(2), t: +par.t.toFixed(2), level: +par.level.toFixed(3),
      wait: +Math.max(0, par.wait).toFixed(2), laps: par.laps, routeLength: +total.toFixed(1), speed: +speed.toFixed(2),
      lapSeconds: PARADE.lapSeconds, gapSeconds: PARADE.gapSeconds, nextIn: !par.running ? +Math.max(0, par.wait).toFixed(2) : null,
      count: members.length, members,
      float: { x: members.length ? members[members.length - 1].x : null, z: members.length ? members[members.length - 1].z : null },
      colors: { flags: 2, balloons: 3, drum: 1, juggle: 3 },
    };
  }

  function rigSample() { return rig ? JSON.parse(JSON.stringify(rig)) : null; }

  // audio source point: the middle of the procession (leader → float centre ≈ 11.8 m behind the leader along the route).
  // Reused object (no per-frame allocation); read by main.js to compute the player distance for the music proximity fade.
  const _ap = { x: 0, z: 0 };
  function audioPos() {
    const s = ((par.s - FLOAT_OFF / 2) % total + total) % total, u = s / total;
    curve.getPointAt(u, _p);
    _ap.x = _p.x; _ap.z = _p.z;
    return _ap;
  }

  return {
    PARADE, curve, routePoints: ROUTE_PTS, update, start, stop, toggle, state, rigSample, audioPos,
    get running() { return par.running; }, get s() { return par.s; }, get level() { return par.level; },
    get t() { return par.t; }, get wait() { return par.wait; }, get routeLength() { return total; }, get speed() { return speed; },
    group: floatGroup, flags, balloons, drum, juggle, im,
  };
}
