// Front-court rental vehicles ("租车点 · 免费骑行"): 3 bicycles + 2 motorcycles parked on the west side of the
// entrance forecourt (x ≈ -36…-27, z ≈ 117.6, clear of the two future sign spots at (-10.8, 116.6) / (10.6, 116.6)).
// Free-roam on park land, ground-following (walkH): W/S throttle & brake/reverse, A/D steer, touch joystick analog.
// Collisions go through col.resolve (parked vehicles keep a collider that is disabled while being ridden); riding
// into the sea or out of the park bounds is blocked with a gentle toast. E boards / parks again beside the vehicle.
import * as THREE from '../../vendor/three/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { GeoBuilder, walkH, WORLD, coastI, isOnPier } from './world.js';

// Water test for ground vehicles: the sea starts where the signed inland distance (coastI) drops below ~0.3 m
// (the park plateau itself is walkH = 0, so walkH < 0 is NOT a water test). The wooden pier deck is allowed.
const isWaterAt = (x, z) => coastI(x, z) < 0.3 && !isOnPier(x, z);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- specs
const SPEC = {
  // bicycle: seated steady ride 7.2 m/s; standing on the pedals (Shift / touch 跑 / joystick to the rim) 10.0 m/s
  bike: { maxF: 7.2, standMaxF: 10.0, standAcc: 5.8, maxR: -2.2, acc: 4.8, brake: 8.5, drag: 1.35, roll: 1.95, radius: 0.46, rest: 0.22, side: 1.0, camDist: 4.4, camH: 1.95, camAdd: 0.9 },
  moto: { maxF: 14.5, maxR: -3.2, acc: 8.2, brake: 11.0, drag: 1.15, roll: 1.5, radius: 0.6, rest: 0.22, side: 1.35, camDist: 5.2, camH: 2.15, camAdd: 1.5 },
};

// Bicycle drivetrain geometry (bike-local): bottom bracket, crank arm, pedal offsets and the rider root origin
// (boardRide puts the root at seat local (0,-0.9,0); seat is at y 1.30 → root y 0.40). Shared with character.js
// through player.setBikePedals() so the leg IK hits the exact pedal tops that spinCrank() draws.
const BIKE_GEOM = { rootInBike: [0, 0.4, -0.24], bb: [0, 0.31, -0.06], crank: 0.165, pedalX: 0.075, pedalTop: 0.014, soleY: 0.06, soleZ: 0.055 };
// Motorcycle riding geometry (moto-local): the rider root sits at y 0.64 over the seat (rootInBike), hips are carried
// back over the rear pad by the bodyZ compensation in character.js, legs grip outside the slimmer tank and the shoes
// rest on these foot pegs (top y 0.303 at x ±0.34, z −0.161). Passed to the player as P.motoRig for the arm IK.
const MOTO_GEOM = { rootInBike: [0, 0.64, -0.30], seatTop: 0.9, pegX: 0.355, pegTop: 0.31, pegZ: -0.185, soleY: 0.06, soleZ: 0.055 };

// Parking bay on the west forecourt. `heading` = direction the bike's front points (0 = +z, toward the forecourt).
const PARK = { z: 117.6, x0: -36.5, x1: -27.4, fenceZ: 116.15, signX: -26.5, signZ: 117.6, signRy: 0.32 };
// Two rental points: south (west side of the entrance forecourt, outside the gate) and north (beside the north
// lookout path at the top of the park). Both are facilities (map markers / sidebar / navigation) and both show
// the same "租车点 · 免费骑行" board.
const RENTAL = {
  south: { id: 'rental-south', zone: 'south', name: '租车点（南）', en: 'Bike Rental (South)', x: -31.8, z: 117.8, r: 7,
    desc: '入口前庭西侧（大门左边）的木栅栏车位：3 辆自行车和 2 辆摩托车。走近按 E 上车：自行车可以坐着骑，按住 Shift（触屏点「跑」或把摇杆推到底）还会站起来加速；摩托车更快、转向带侧倾。' },
  north: { id: 'rental-north', zone: 'north', name: '租车点（北）', en: 'Bike Rental (North)', x: 7.0, z: -100.45, r: 7,
    desc: '北侧观景台步道旁的租车点：3 辆自行车和 1 辆摩托车。骑上就能沿北侧步道和花园骑回主街，一路骑到沙滩、码头。' },
};
export const RENTAL_MARKS = Object.values(RENTAL).map((r) => ({ id: r.id, x: r.x, z: r.z }));
const DEFS = [
  // south rental point (west forecourt)
  { id: 'bike1', zone: 'south', type: 'bike', name: '自行车', color: 0xe2604c, x: -35.8, z: PARK.z, heading: 0.10 },
  { id: 'bike2', zone: 'south', type: 'bike', name: '自行车', color: 0x1f8a86, x: -34.4, z: PARK.z, heading: 0.03 },
  { id: 'bike3', zone: 'south', type: 'bike', name: '自行车', color: 0xf0b23a, x: -33.0, z: PARK.z, heading: -0.04 },
  { id: 'moto1', zone: 'south', type: 'moto', name: '摩托车', color: 0xd23c32, x: -30.4, z: PARK.z + 0.2, heading: 0.07 },
  { id: 'moto2', zone: 'south', type: 'moto', name: '摩托车', color: 0x2f6fb5, x: -28.4, z: PARK.z + 0.2, heading: -0.06 },
  // north rental point (beside the north lookout path, x ≈ 7, z ≈ -103…-97; vehicles face west toward the path)
  { id: 'nbike1', zone: 'north', type: 'bike', name: '自行车', color: 0x3b6fd4, x: 6.5, z: -102.6, heading: -Math.PI / 2 + 0.06 },
  { id: 'nbike2', zone: 'north', type: 'bike', name: '自行车', color: 0xe07a3f, x: 6.5, z: -101.2, heading: -Math.PI / 2 },
  { id: 'nbike3', zone: 'north', type: 'bike', name: '自行车', color: 0x6fbf73, x: 6.5, z: -99.8, heading: -Math.PI / 2 - 0.04 },
  { id: 'nmoto1', zone: 'north', type: 'moto', name: '摩托车', color: 0xe0b23a, x: 6.5, z: -98.2, heading: -Math.PI / 2 + 0.05 },
];
const BAY_LINES = [-36.5, -35.1, -33.7, -32.3, -31.4, -29.4, -27.4];
// Bicycle kickstand (侧撑): pivot on the LEFT chain stay behind the crank (+x = bike left, z behind the pedal sweep).
// Deployed: the leg points down/out/back and the foot pad rests on the ground (+0.02 m). Riding: the pivot turns by a
// single quaternion (shortest arc leg → fold) so the leg swings BACKWARD and lies horizontally along the chain stay
// (tip y ≈ pivot y, Δy < 0.01 m) instead of standing up along the seat tube.
const STAND = { pivot: [0.1, 0.29, -0.3], leg: [0.12, -0.27, -0.03], fold: [0.02, 0.004, -0.297] };
const BAY_LINES_N = [-103.3, -101.9, -100.5, -99.1, -97.3];   // north bay dividers (along x, separated in z)

// Toast / bump names for colliders the bikes can run into.
export const VEHICLE_BUMP_NAME = {
  fence: '围栏', gate: '大门', booth: '游客中心', mapboard: '导览图板', planter: '花坛', bench: '长椅', tree: '树',
  lamp: '路灯', bin: '垃圾桶', sign: '指示牌', hedge: '树篱', stall: '摊位', flag: '旗杆', lounger: '躺椅', table: '小桌',
  'bike-fence': '木栅栏', 'bike-sign': '租车点牌', 'plaza-edge': '广场护栏', tower: '游乐设施', rock: '礁石', kiosk: '小亭',
};

// ---------------------------------------------------------------- wheels (one vertex-coloured merged geometry → 1 draw call)
let _wheelMat = null, _wheelGeos = {};
function wheelGeo(type) {
  if (_wheelGeos[type]) return _wheelGeos[type];
  const bike = type === 'bike';
  const R = bike ? 0.34 : 0.32, tireR = bike ? 0.032 : 0.075, rimR = bike ? 0.27 : 0.205, spokes = bike ? 8 : 5;
  const parts = [];
  const add = (geo, color, m) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (m) g.applyMatrix4(m);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    const col = new THREE.Color(color);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    parts.push(g);
  };
  const rotY = new THREE.Matrix4().makeRotationY(Math.PI / 2);   // torus XY plane → wheel YZ plane (axle along x)
  add(new THREE.TorusGeometry(R - tireR, tireR, 6, bike ? 18 : 20), bike ? 0x1e2126 : 0x1a1c20, rotY);
  add(new THREE.TorusGeometry(rimR, bike ? 0.014 : 0.02, 5, 18), 0xd6dbe0, rotY);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const m = new THREE.Matrix4().makeRotationZ(a).premultiply(rotY);
    add(new THREE.BoxGeometry(bike ? 0.012 : 0.02, rimR * 2, bike ? 0.012 : 0.02), 0xd6dbe0, m);
  }
  add(new THREE.CylinderGeometry(bike ? 0.035 : 0.05, bike ? 0.035 : 0.05, bike ? 0.09 : 0.14, 8), 0x3b4048, new THREE.Matrix4().makeRotationZ(Math.PI / 2));
  const merged = mergeGeometries(parts, false);
  _wheelGeos[type] = merged;
  return merged;
}
function wheelMat() {
  if (!_wheelMat) _wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.4 });
  return _wheelMat;
}

// ---------------------------------------------------------------- models (forward = +z, origin at ground, origin between wheels)
function buildBikeModel(M, atlas) {
  const paint = new THREE.MeshStandardMaterial({ color: DEFS_COLOR.paint, roughness: 0.42, metalness: 0.35 });
  const gb = new GeoBuilder({ ...M, _paint: paint }, atlas);
  const hubR = [0, 0.34, -0.52], hubF = [0, 0.34, 0.56];
  const BB = [0, 0.3, -0.08];
  // frame tubes (paint)
  gb.rod('_paint', ...BB, 0, 0.8, -0.21, 0.024, 7);                        // seat tube
  gb.rod('_paint', 0, 0.78, -0.19, 0, 0.94, 0.36, 0.024, 7);               // top tube
  gb.rod('_paint', 0, 0.31, -0.06, 0, 0.86, 0.4, 0.026, 7);                // down tube
  for (const sx of [-1, 1]) {
    gb.rod('_paint', sx * 0.05, 0.31, -0.06, sx * 0.06, 0.34, -0.52, 0.016, 6);   // chain stay
    gb.rod('_paint', sx * 0.035, 0.74, -0.2, sx * 0.06, 0.34, -0.52, 0.014, 6);   // seat stay
    // fork blades (slightly raked)
    gb.tube('_paint', [[sx * 0.05, 0.86, 0.43], [sx * 0.065, 0.6, 0.52], [sx * 0.06, 0.34, 0.56]], 0.018, { radial: 6 });
  }
  gb.tube('_paint', [[0, 0.82, 0.45], [0, 0.9, 0.39], [0, 0.96, 0.36]], 0.034, { radial: 8 });   // head tube
  // mudguards: arcs following the wheel circles
  {
    const arc = (cx, cy, cz, rad, a0, a1, r) => {
      const pts = []; const n = 8;
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx, cy + rad * Math.sin(a), cz + rad * Math.cos(a)]); }
      gb.tube('_paint', pts, r, { radial: 5 });
    };
    arc(0, hubR[1], hubR[2], 0.385, 0.4, 2.25, 0.026);
    arc(0, hubF[1], hubF[2], 0.385, 0.75, 2.35, 0.026);
  }
  // stem, handlebar, grips, brake levers
  gb.rod('chrome', 0, 0.96, 0.36, 0, 1.05, 0.37, 0.018, 6);
  gb.rod('chrome', -0.27, 1.05, 0.37, 0.27, 1.05, 0.37, 0.016, 6);
  for (const sx of [-1, 1]) {
    gb.cyl('steelDark', 0.024, 0.024, 0.11, sx * 0.26, 1.05, 0.37, { rz: Math.PI / 2, seg: 8 });   // grip
    gb.rod('chrome', sx * 0.2, 1.04, 0.41, sx * 0.27, 0.99, 0.44, 0.009, 5);                        // brake lever
  }
  // bell on the bar
  gb.sphere('chrome', 0.04, 0.16, 1.09, 0.37, { seg: 8 });
  gb.cyl('chrome', 0.014, 0.016, 0.03, 0.16, 1.06, 0.37, { seg: 6 });
  // saddle + seat post (saddle top ≈ 0.86 = root y 0.40 + seated pelvis 0.46)
  gb.rod('chrome', 0, 0.78, -0.21, 0, 0.83, -0.24, 0.015, 6);
  gb.sphere('steelDark', 0.085, 0, 0.826, -0.32, { seg: 8, sx: 0.95, sy: 0.4, sz: 1.55 });
  gb.sphere('steelDark', 0.06, 0, 0.826, -0.16, { seg: 8, sx: 0.7, sy: 0.42, sz: 1.5 });
  // chain (static runs from the chainring to the rear hub; the crank + pedals are separate spinning objects)
  gb.box('steelDark', 0.012, 0.012, 0.46, 0.06, 0.39, -0.29);               // chain top run
  gb.box('steelDark', 0.012, 0.012, 0.46, 0.06, 0.235, -0.29);              // chain bottom run
  // front wire basket
  {
    const bx = 0, by = 0.87, bz = 0.62, w = 0.28, h = 0.18, d = 0.2;
    gb.box('chrome', w, 0.016, d, bx, by, bz);
    gb.box('chrome', w, h, 0.014, bx, by + h / 2, bz + d / 2);
    gb.box('chrome', w, h, 0.014, bx, by + h / 2, bz - d / 2);
    gb.box('chrome', 0.014, h, d, bx + w / 2, by + h / 2, bz);
    gb.box('chrome', 0.014, h, d, bx - w / 2, by + h / 2, bz);
    gb.rod('chrome', bx, by, bz - d / 2, 0, 0.93, 0.42, 0.012, 5);   // bracket to the head tube
  }
  // (kickstand is a separate folding mesh — see createVehicle / place())
  return gb;
}

function buildMotoModel(M, atlas) {
  const paint = new THREE.MeshStandardMaterial({ color: DEFS_COLOR.paint, roughness: 0.3, metalness: 0.5 });
  const gb = new GeoBuilder({ ...M, _paint: paint }, atlas);
  const hubR = [0, 0.32, -0.70], hubF = [0, 0.32, 0.72];
  // engine block + fins + chrome covers
  gb.box('steelDark', 0.32, 0.34, 0.5, 0, 0.46, 0.0);
  gb.box('steelDark', 0.28, 0.16, 0.28, 0, 0.67, 0.1, 0, 0.35, 0);
  for (let i = 0; i < 3; i++) gb.box('chrome', 0.31, 0.018, 0.26, 0, 0.62 + i * 0.05, 0.1 + i * 0.018, 0, 0.35, 0);
  for (const sx of [-1, 1]) gb.sphere('chrome', 0.11, sx * 0.17, 0.42, -0.06, { seg: 10, sx: 0.45, sy: 1, sz: 1.15 });
  // frame: steering head → down tube, top tube → tail, swingarm, subframe
  gb.rod('steelDark', 0, 0.9, 0.52, 0, 0.42, 0.16, 0.035, 7);
  gb.rod('steelDark', 0, 0.88, 0.5, 0, 0.82, -0.36, 0.035, 7);
  gb.rod('steelDark', 0, 0.82, -0.36, 0, 0.95, -0.84, 0.03, 7);
  for (const sx of [-1, 1]) {
    gb.box('steelDark', 0.045, 0.075, 0.5, sx * 0.11, 0.36, -0.46);                      // swingarm
    gb.rod('chrome', sx * 0.1, 0.95, 0.54, sx * 0.1, 0.32, 0.72, 0.026, 7);              // fork leg
    // foot peg: bracket out from the frame + a horizontal peg at (x ±0.34, top y 0.303, z −0.161) — the shoes rest here
    gb.rod('steelDark', sx * 0.16, 0.34, -0.12, sx * 0.325, 0.286, MOTO_GEOM.pegZ, 0.018, 6);
    gb.cyl('steelDark', 0.024, 0.024, 0.1, sx * MOTO_GEOM.pegX, 0.286, MOTO_GEOM.pegZ, { rz: Math.PI / 2, seg: 8 });
  }
  gb.box('steelDark', 0.26, 0.07, 0.1, 0, 0.93, 0.54);                                    // triple clamp
  // fuel tank (paint) + chrome filler cap + cream racing stripe (0.36 m wide so the knees clear its sides)
  gb.sphere('_paint', 0.24, 0, 0.84, 0.12, { seg: 14, sx: 0.75, sy: 0.62, sz: 1.55 });
  gb.box('chrome', 0.07, 0.02, 0.46, 0, 0.99, 0.08);
  gb.cyl('chrome', 0.035, 0.035, 0.02, 0, 1.0, 0.26, { seg: 8 });
  // seat: rear pad (0.23 wide, top 0.90) + narrow nose (0.15 wide, top 0.88) so the thighs straddle the seat sides
  gb.box('steelDark', 0.21, 0.09, 0.38, 0, 0.855, -0.55);
  gb.box('steelDark', 0.12, 0.07, 0.3, 0, 0.845, -0.19);
  gb.sphere('steelDark', 0.11, 0, 0.915, -0.74, { seg: 8, sx: 1.15, sy: 0.36, sz: 1.3 });
  gb.sphere('_paint', 0.13, 0, 0.9, -0.86, { seg: 8, sx: 1.0, sy: 0.6, sz: 1.3 });
  gb.box('glassLamp', 0.11, 0.045, 0.04, 0, 0.94, -1.0);
  gb.box('chrome', 0.2, 0.12, 0.02, 0, 0.78, -1.02, 0, 0.15, 0);
  gb.rod('steelDark', 0, 0.9, -0.95, 0, 0.84, -1.0, 0.016, 5);
  // exhaust on the right side (local -x): header pipe + chrome muffler
  gb.tube('chrome', [[-0.1, 0.44, 0.22], [-0.16, 0.36, 0.02], [-0.17, 0.35, -0.25], [-0.18, 0.4, -0.46]], 0.028, { radial: 6 });
  gb.cyl('chrome', 0.058, 0.064, 0.5, -0.18, 0.41, -0.66, { rx: Math.PI / 2 - 0.12, seg: 10 });
  gb.cyl('steelDark', 0.045, 0.058, 0.05, -0.18, 0.465, -0.9, { rx: Math.PI / 2 + 0.3, seg: 8 });
  // headlight cowl + chrome bezel + glowing lens + small windscreen
  gb.sphere('_paint', 0.16, 0, 0.92, 0.62, { seg: 12, sx: 1.0, sy: 0.9, sz: 0.75 });
  gb.cyl('chrome', 0.105, 0.12, 0.1, 0, 0.92, 0.72, { rx: Math.PI / 2, seg: 14 });
  gb.sphere('headlightLamp', 0.085, 0, 0.92, 0.77, { seg: 10 });
  gb.geo('screen', new THREE.CylinderGeometry(0.24, 0.24, 0.22, 10, 1, true, -0.72, 1.44), 0, 1.07, 0.5, -0.5, 0, 0);
  // mudguards (paint arcs)
  {
    const arc = (cy, cz, rad, a0, a1, r) => {
      const pts = []; const n = 8;
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([0, cy + rad * Math.sin(a), cz + rad * Math.cos(a)]); }
      gb.tube('_paint', pts, r, { radial: 6 });
    };
    arc(hubF[1], hubF[2], 0.37, 0.95, 2.35, 0.045);
    arc(hubR[1], hubR[2], 0.36, 0.75, 2.3, 0.05);
  }
  // handlebar, risers, grips, mirrors, gauges
  gb.rod('steelDark', 0, 0.95, 0.52, 0, 1.05, 0.48, 0.028, 6);
  gb.rod('steelDark', -0.33, 1.05, 0.46, 0.33, 1.05, 0.46, 0.02, 6);
  for (const sx of [-1, 1]) {
    gb.cyl('steelDark', 0.028, 0.028, 0.13, sx * 0.29, 1.05, 0.46, { rz: Math.PI / 2, seg: 8 });
    gb.rod('chrome', sx * 0.24, 1.06, 0.46, sx * 0.34, 1.23, 0.42, 0.012, 5);
    gb.sphere('steelDark', 0.06, sx * 0.35, 1.26, 0.42, { seg: 8, sx: 1.15, sy: 0.8, sz: 0.3 });
  }
  gb.box('steelDark', 0.2, 0.08, 0.1, 0, 1.02, 0.55, 0, -0.3, 0);
  gb.box('glassLamp', 0.16, 0.012, 0.07, 0, 1.062, 0.55, 0, -0.3, 0);
  return gb;
}
const DEFS_COLOR = { paint: 0xffffff };

// merge a GeoBuilder's buckets into meshes parented to `group` (keeps the material batching of GeoBuilder.finalize
// but adds to the vehicle group instead of the scene)
function gbToGroup(gb, group, tag) {
  for (const [key, list] of gb.buckets) {
    const mat = gb.M[key];
    if (!mat) continue;
    const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = tag + ':' + key;
    mesh.castShadow = true;
    mesh.receiveShadow = /paint|steelDark/.test(key);
    group.add(mesh);
  }
  gb.buckets.clear();
}

// ---------------------------------------------------------------- one vehicle
function createVehicle(ctx, def) {
  const { M, atlas, scene, col, B } = ctx;
  const S = SPEC[def.type];
  const isMoto = def.type === 'moto';
  const group = new THREE.Group();
  group.name = 'vehicle-' + def.id;
  group.rotation.order = 'YXZ';
  scene.add(group);

  DEFS_COLOR.paint = def.color;
  const gb = isMoto ? buildMotoModel(M, atlas) : buildBikeModel(M, atlas);
  gbToGroup(gb, group, def.id);
  // wheels (separate meshes so they spin / the front wheel steers)
  const wg = wheelGeo(def.type);
  const R = isMoto ? 0.32 : 0.34;
  const rearWheel = new THREE.Mesh(wg, wheelMat()); rearWheel.position.set(0, R, isMoto ? -0.7 : -0.52); rearWheel.castShadow = true; rearWheel.rotation.order = 'YXZ'; group.add(rearWheel);
  const frontWheel = new THREE.Mesh(wg, wheelMat()); frontWheel.position.set(0, R, isMoto ? 0.72 : 0.56); frontWheel.castShadow = true; frontWheel.rotation.order = 'YXZ'; group.add(frontWheel);
  // bicycle drivetrain: spinning crank (two arms + axle + chainring in one mesh) + two level pedals (separate meshes
  // so they stay horizontal while orbiting the bottom bracket); syncCrank() drives all three from the pedal angle.
  let crankGroup = null, pedalA = null, pedalB = null, standPivot = null, standFoldQ = null;
  if (!isMoto) {
    // folding kickstand on the bike's LEFT side (+x): a separate pivot so it can swing back horizontally while riding
    standPivot = new THREE.Group(); standPivot.name = def.id + '-stand';
    standPivot.position.set(STAND.pivot[0], STAND.pivot[1], STAND.pivot[2]);
    group.add(standPivot);
    standFoldQ = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(...STAND.leg).normalize(), new THREE.Vector3(...STAND.fold).normalize());
    {
      const sgb = new GeoBuilder({ ...M }, atlas);
      sgb.rod('steelDark', 0, 0, 0, STAND.leg[0], STAND.leg[1], STAND.leg[2], 0.014, 6);          // leg
      sgb.box('steelDark', 0.05, 0.02, 0.066, STAND.leg[0], STAND.leg[1] - 0.012, STAND.leg[2]);  // foot pad on the ground
      sgb.sphere('steelDark', 0.024, 0, 0, 0, { seg: 6 });                                        // pivot boss
      gbToGroup(sgb, standPivot, def.id + '-stand');
    }
    const cgb = new GeoBuilder({ ...M }, atlas);
    cgb.box('steelDark', 0.026, 0.034, BIKE_GEOM.crank, -BIKE_GEOM.pedalX, 0, -BIKE_GEOM.crank / 2);   // arm → pedal A (−x)
    cgb.box('steelDark', 0.026, 0.034, BIKE_GEOM.crank, BIKE_GEOM.pedalX, 0, BIKE_GEOM.crank / 2);     // arm → pedal B (+x)
    cgb.cyl('steelDark', 0.028, 0.028, 0.19, 0, 0, 0, { rz: Math.PI / 2, seg: 8 });                    // bottom-bracket axle
    cgb.torus('steelDark', 0.085, 0.012, 0.06, 0, 0, { ry: Math.PI / 2, rs: 5, ts: 16 });               // chainring (drive side)
    crankGroup = new THREE.Group(); crankGroup.name = def.id + '-crank';
    crankGroup.position.set(BIKE_GEOM.bb[0], BIKE_GEOM.bb[1], BIKE_GEOM.bb[2]);
    group.add(crankGroup);
    gbToGroup(cgb, crankGroup, def.id + '-crank');
    const pGeo = new THREE.BoxGeometry(0.1, 0.028, 0.07);
    pedalA = new THREE.Mesh(pGeo, M.steelDark); pedalA.name = def.id + '-pedalA'; pedalA.castShadow = true; group.add(pedalA);
    pedalB = new THREE.Mesh(pGeo, M.steelDark); pedalB.name = def.id + '-pedalB'; pedalB.castShadow = true; group.add(pedalB);
  }

  // rider seat (boardRide puts the player root at local (0, -0.9, 0) inside the seat):
  // saddle top (bike 0.94 / moto 0.965) minus the seated pelvis height (0.46 above the root) → root y ≈ 0.48 / 0.50.
  const seat = new THREE.Object3D();
  seat.position.set(0, isMoto ? MOTO_GEOM.rootInBike[1] + 0.9 : 1.3, isMoto ? MOTO_GEOM.rootInBike[2] : -0.24);
  group.add(seat);
  const GRIP_L = isMoto ? [-0.29, 1.05, 0.46] : [-0.26, 1.05, 0.37];
  const GRIP_R = isMoto ? [0.29, 1.05, 0.46] : [0.26, 1.05, 0.37];

  // interactable (nearest one is offered by main.js) + parked collider
  const inter = {
    id: def.id, kind: 'vehicle', vehicleType: def.type, name: def.name,
    prompt: isMoto ? '骑上摩托车（免费）' : '骑上自行车（免费）',
    x: def.x, z: def.z, y: 0, r: def.zone === 'north' ? 2.9 : (isMoto ? 2.6 : 2.4), iy: 2.0,
  };
  ctx.interactables.push(inter);
  const colItem = col.addCircle(def.x, def.z, S.radius, 'veh-' + def.id);
  colItem.disabled = false;

  const vel = { x: 0, z: 0 };
  const st = {
    x: def.x, z: def.z, y: 0, h: def.heading, vf: 0, vl: 0, steer: 0, thrust: 0, roll: 0, pitch: 0, riding: false,
    bumps: 0, lastBump: '', lastBumpName: '', water: 0, bound: 0, edge: '', wheelSpin: 0, dist: 0,
    stand: false, standBlend: 0, pedalT: 0, crank: 0,
    support: 1,   // kickstand: 1 = down (parked), 0 = folded up along the frame (riding)
  };
  let player = null;
  let bumpCB = null, edgeCB = null, lastBumpAt = 0, lastEdgeAt = 0;
  const _hit = { tag: '' }, _pos = { x: 0, z: 0 };

  // spin the crank arms + keep the two pedals level, at pedal angle `phi` (radians, same phase as the rider's legs).
  // Forward pedalling turns the crank the same way as the rolling wheels: rotation.x = +φ about the bottom bracket
  // (clockwise seen from the bike's right side −x) → a pedal travels top → front(+z) → bottom → back.
  // crank-local (0,0,+crank) under rotation.x = φ lands at (y,z) = (−crank·sinφ, +crank·cosφ); the −x pedal is π behind.
  function syncCrank(phi) {
    if (isMoto) return;
    st.crank = phi;
    crankGroup.rotation.x = phi;
    const g = BIKE_GEOM;
    pedalA.position.set(-g.pedalX, g.bb[1] + g.crank * Math.sin(phi), g.bb[2] - g.crank * Math.cos(phi));
    pedalB.position.set(g.pedalX, g.bb[1] - g.crank * Math.sin(phi), g.bb[2] + g.crank * Math.cos(phi));
  }
  function place(dt) {
    if (!isMoto) {
      syncCrank(st.crank);
      // kickstand: the moment the bike is ridden (st.riding → 1) it swings BACK horizontally along the chain stay;
      // as soon as it is parked it swings down again (support = 1 deployed, 0 = folded back / horizontal)
      const supT = st.riding ? 0 : 1;
      if (dt > 0) st.support += (supT - st.support) * Math.min(1, dt * 10); else st.support = supT;
      standPivot.quaternion.identity().slerp(standFoldQ, 1 - st.support);
    }
    const gy = Math.max(0, walkH(st.x, st.z));
    st.y += (gy - st.y) * (dt > 0 ? Math.min(1, dt * 14) : 1);
    const fx = Math.sin(st.h), fz = Math.cos(st.h);
    const gyF = Math.max(0, walkH(st.x + fx * 0.6, st.z + fz * 0.6));
    const gyB = Math.max(0, walkH(st.x - fx * 0.6, st.z - fz * 0.6));
    const pitchT = clamp(-Math.atan2(gyF - gyB, 1.2), -0.35, 0.35);
    st.pitch += (pitchT - st.pitch) * (dt > 0 ? Math.min(1, dt * 10) : 1);
    group.position.set(st.x, st.y, st.z);
    group.rotation.set(st.pitch, st.h, st.roll);
    rearWheel.rotation.x = st.wheelSpin;
    frontWheel.rotation.x = st.wheelSpin;
    frontWheel.rotation.y = st.steer * (isMoto ? 0.22 : 0.3);
  }
  function stopAt(x, z, h) {
    st.x = x; st.z = z; st.h = h; vel.x = 0; vel.z = 0; st.vf = 0; st.vl = 0; st.steer = 0; st.thrust = 0; st.roll = 0;
  }
  // keep the boarding anchor + parked collider on the vehicle's current spot
  function syncAnchors() {
    const y = Math.max(0, walkH(st.x, st.z));
    inter.x = st.x; inter.z = st.z; inter.y = y;
    col.setItemPos(colItem, st.x, st.z);
  }
  function playerSync() {
    if (!player) return;
    player.pos.x = st.x; player.pos.z = st.z; player.pos.y = Math.max(0, st.y);
    player.speed = Math.abs(st.vf);
  }
  function bump(tag, impact) {
    const now = performance.now();
    if (now - lastBumpAt < 700) return;
    lastBumpAt = now;
    st.bumps++; st.lastBump = tag; st.lastBumpName = VEHICLE_BUMP_NAME[tag] || '障碍物';
    vel.x *= 0.45; vel.z *= 0.45;
    if (bumpCB) bumpCB(tag, impact, st.lastBumpName);
  }
  function edge(kind) {
    const now = performance.now();
    st.edge = kind;
    if (kind === 'water') st.water++; else st.bound++;
    if (now - lastEdgeAt > 1500) {
      lastEdgeAt = now;
      if (edgeCB) edgeCB(kind);
    }
  }

  function step(dt, t, inp) {
    const thrust = inp ? (inp.mf !== undefined ? clamp(inp.mf, -1, 1) : (inp.f ? 1 : 0) - (inp.b ? 1 : 0)) : 0;
    const steer = inp ? (inp.ms !== undefined ? clamp(inp.ms, -1, 1) : (inp.r ? 1 : 0) - (inp.l ? 1 : 0)) : 0;
    st.thrust = thrust; st.steer = steer;
    // heading h: forward = (sin h, cos h); the vehicle's RIGHT vector = (-cos h, sin h). Steering right (steer > 0)
    // must DECREASE h (same convention as the jet ski / bumper car).
    let fx = Math.sin(st.h), fz = Math.cos(st.h), rx = -Math.cos(st.h), rz = Math.sin(st.h);
    let vf = vel.x * fx + vel.z * fz;
    let vl = vel.x * rx + vel.z * rz;
    // standing sprint on the bicycle (hold Shift / touch「跑」toggle / push the joystick to the rim): the rider
    // stands on the pedals and pedals faster → 10 m/s instead of the seated 7.2 m/s. Releasing settles back smoothly.
    const wantStand = !isMoto && thrust > 0.04 && !!inp && !!inp.run;
    st.stand = wantStand;
    st.standBlend += ((wantStand ? 1 : 0) - st.standBlend) * Math.min(1, dt * 8);
    const maxF = isMoto ? S.maxF : S.maxF + (S.standMaxF - S.maxF) * st.standBlend;
    const acc = isMoto ? S.acc : S.acc + (S.standAcc - S.acc) * st.standBlend;
    // throttle / brake / reverse
    if (thrust > 0.04) {
      if (vf < 0) vf += S.brake * thrust * dt;
      else if (vf < maxF) vf = Math.min(maxF, vf + acc * thrust * dt);
      else vf = Math.max(maxF, vf - 3.2 * dt);            // released Shift at speed: ease back to the seated limit
    } else if (thrust < -0.04) {
      vf += (vf > 0 ? S.brake : S.acc * 0.55) * thrust * dt;
    }
    vf = clamp(vf, S.maxR, isMoto ? S.maxF : S.standMaxF);
    if (Math.abs(thrust) < 0.04) {
      vf -= S.drag * vf * dt + Math.sign(vf) * Math.min(Math.abs(vf), 1.4 * dt);   // coast / rolling resistance
    } else {
      vf -= vf * 0.05 * dt;
    }
    // steer: authority builds with speed (a stopped bike cannot pivot), reverse inverts (like a car)
    let vx = fx * vf + rx * vl, vz = fz * vf + rz * vl;
    const spK = clamp(Math.abs(vf) / (S.maxF * 0.45), 0, 1);
    const dir = vf < -0.3 ? -1 : 1;
    const yawRate = steer * (0.28 + 0.72 * spK) * S.roll * dir;
    st.h -= yawRate * dt;
    const fx2 = Math.sin(st.h), fz2 = Math.cos(st.h), rx2 = -Math.cos(st.h), rz2 = Math.sin(st.h);
    const vf2 = vx * fx2 + vz * fz2;
    let vl2 = vx * rx2 + vz * rz2;
    vl2 *= Math.exp(-dt * (isMoto ? 6.5 : 8.5));               // tyre grip: lateral slide dies quickly
    const cap = Math.abs(vf2) * (isMoto ? 0.2 : 0.12) + 0.25;
    vl2 = clamp(vl2, -cap, cap);
    vx = fx2 * vf2 + rx2 * vl2; vz = fz2 * vf2 + rz2 * vl2;
    vel.x = vx; vel.z = vz;

    // integrate in substeps so a fast motorcycle cannot tunnel through fences / stalls
    const speed = Math.hypot(vx, vz);
    const sub = Math.max(1, Math.ceil(speed * dt / 0.25));
    const h = dt / sub;
    let pushed = false;
    for (let i = 0; i < sub; i++) {
      let cx = st.x + vel.x * h, cz = st.z + vel.z * h;
      // park boundary box
      if (cx < WORLD.minX + 1 || cx > WORLD.maxX - 1 || cz < WORLD.minZ + 1 || cz > WORLD.maxZ - 1) {
        cx = clamp(cx, WORLD.minX + 1, WORLD.maxX - 1); cz = clamp(cz, WORLD.minZ + 1, WORLD.maxZ - 1);
        if (st.x + vel.x * h !== cx) vel.x = 0;
        if (st.z + vel.z * h !== cz) vel.z = 0;
        edge('bound');
      }
      // sea: never ride into the water — slide along the shore or stop at the waterline
      if (isWaterAt(cx, cz)) {
        let nx = cx, nz = st.z;
        if (isWaterAt(nx, nz)) { nx = st.x; nz = cz; if (isWaterAt(nx, nz)) { nx = st.x; nz = st.z; } }
        if (nx === st.x || nz === st.z) { vel.x *= 0.25; vel.z *= 0.25; }
        edge('water'); cx = nx; cz = nz;
      }
      // static colliders (fences, gate pylons, booths, stalls, planters, other parked vehicles …):
      // feetY = -Infinity / step 0 → every collider is a solid wall (bikes don't hop benches), own collider is disabled
      _pos.x = cx; _pos.z = cz; _hit.tag = '';
      col.resolve(_pos, S.radius, -Infinity, 0, _hit);
      const px = _pos.x - cx, pz = _pos.z - cz;
      if (Math.hypot(px, pz) > 1e-4) {
        const pl = Math.hypot(px, pz), nx = px / pl, nz = pz / pl;
        const vn = vel.x * nx + vel.z * nz;
        if (vn < 0) {
          vel.x -= (1 + S.rest) * vn * nx; vel.z -= (1 + S.rest) * vn * nz;
          if (!pushed) { pushed = true; bump(_hit.tag || 'obstacle', -vn); }
        }
      }
      if (isWaterAt(_pos.x, _pos.z)) { _pos.x = st.x; _pos.z = st.z; vel.x *= 0.2; vel.z *= 0.2; }
      st.x = _pos.x; st.z = _pos.z;
    }
    // recompute forward / lateral speed after collisions
    const f3x = Math.sin(st.h), f3z = Math.cos(st.h);
    st.vf = vel.x * f3x + vel.z * f3z;
    st.vl = vel.x * -Math.cos(st.h) + vel.z * Math.sin(st.h);
    // wheels + pedals + lean
    const moved = Math.hypot(st.x - _lastX, st.z - _lastZ); _lastX = st.x; _lastZ = st.z;
    st.dist += moved;
    st.wheelSpin += (moved / R) * (st.vf >= 0 ? 1 : -1);
    let rollT = steer * clamp(Math.abs(st.vf) / S.maxF, 0, 1) * (isMoto ? 0.5 : 0.28);
    if (!isMoto) {
      st.pedalT += dt * Math.abs(st.vf) * 1.6;
      // gentle frame rock while standing on the pedals (natural out-of-the-saddle sway)
      if (st.standBlend > 0.01) rollT += Math.sin(st.pedalT) * 0.045 * st.standBlend * clamp(Math.abs(st.vf) / 3, 0, 1);
      const cad = st.vf * 1.25 * (1 + 0.35 * st.standBlend);   // signed crank angular speed (rad/s): forward = +, reversing = −
      syncCrank(st.crank + cad * dt);
      if (player) { player.setPedalRate(cad); player.standBike = st.stand; }
    }
    st.roll += (rollT - st.roll) * Math.min(1, dt * 7);
    place(dt);
    playerSync();
  }
  let _lastX = def.x, _lastZ = def.z;

  function findStandSpot() {
    const h = st.h, fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);   // local +x = left
    const side = S.side;
    const cands = [
      [st.x + lx * side, st.z + lz * side], [st.x - lx * side, st.z - lz * side],
      [st.x - fx * (side + 0.5), st.z - fz * (side + 0.5)], [st.x + fx * (side + 0.5), st.z + fz * (side + 0.5)],
    ];
    colItem.disabled = true;
    let best = null;
    for (const [cx, cz] of cands) {
      if (isWaterAt(cx, cz)) continue;
      if (cx < WORLD.minX + 1 || cx > WORLD.maxX - 1 || cz < WORLD.minZ + 1 || cz > WORLD.maxZ - 1) continue;
      _pos.x = cx; _pos.z = cz;
      col.resolve(_pos, 0.36, -Infinity, 0);
      if (Math.hypot(_pos.x - cx, _pos.z - cz) < 0.05) { best = { x: _pos.x, z: _pos.z }; break; }
    }
    if (!best) {
      const cx = st.x + lx * side, cz = st.z + lz * side;
      _pos.x = cx; _pos.z = cz; col.resolve(_pos, 0.36, -Infinity, 0);
      best = { x: _pos.x, z: _pos.z };
    }
    colItem.disabled = false;
    return best;
  }

  const ride = {
    id: def.id, kind: 'bike', subtype: def.type, isMoto, name: def.name, ridePose: def.type, group,
    zone: def.zone || 'south', rentalId: def.zone === 'north' ? 'rental-north' : 'rental-south',
    done: false, seat: null, palette: { color: def.color }, home: { x: def.x, z: def.z, heading: def.heading },
    stat: isMoto ? '摩托车 · 最高约 52 km/h · 园区陆地自由骑行' : '自行车 · 最高约 26 km/h · 园区陆地自由骑行',
    grips: { left: GRIP_L.slice(), right: GRIP_R.slice() },
    get x() { return st.x; }, get z() { return st.z; }, get y() { return st.y; },
    get heading() { return st.h; }, get speedNow() { return Math.abs(st.vf); }, get speed() { return st.vf; },
    get riding() { return st.riding; },
    get state() {
      return {
        id: def.id, type: def.type, name: def.name, zone: def.zone || 'south', rentalId: def.zone === 'north' ? 'rental-north' : 'rental-south', riding: st.riding,
        x: +st.x.toFixed(3), y: +st.y.toFixed(3), z: +st.z.toFixed(3), heading: +st.h.toFixed(3),
        vf: +st.vf.toFixed(2), vl: +st.vl.toFixed(2), speed: +Math.abs(st.vf).toFixed(2), steer: +st.steer.toFixed(2),
        roll: +st.roll.toFixed(3), pitch: +st.pitch.toFixed(3), stand: st.stand, standBlend: +st.standBlend.toFixed(2), crank: +st.crank.toFixed(3),
        kickstand: isMoto ? null : { out: +st.support.toFixed(3), fold: +(1 - st.support).toFixed(3) }, bumps: st.bumps, lastBump: st.lastBump,
        lastBumpName: st.lastBumpName, water: st.water, bound: st.bound, edge: st.edge,
        dist: +st.dist.toFixed(2), wheelSpin: +st.wheelSpin.toFixed(2),
        home: { x: def.x, z: def.z, heading: def.heading },
        anchor: { x: +inter.x.toFixed(2), z: +inter.z.toFixed(2), r: inter.r },
      };
    },
    returnHome() {
      st.riding = false; this.seat = null;
      stopAt(def.x, def.z, def.heading); st.roll = 0; st.pitch = 0; st.water = 0; st.bound = 0; st.edge = ''; st.bumps = 0; st.lastBump = ''; st.lastBumpName = ''; st.stand = false; st.standBlend = 0;
      if (player) { player.standBike = false; player.setPedalRate(0); player.pedalHook = null; player.setBikePedals(null); player.setMotoRig(null); }
      st.y = Math.max(0, walkH(def.x, def.z));
      syncAnchors(); colItem.disabled = false; place(0); playerSync();
    },
    debugSet(x, z, h = st.h) { stopAt(x, z, h); st.roll = 0; st.y = Math.max(0, walkH(x, z)); if (st.riding) { colItem.disabled = true; } place(0); if (st.riding) playerSync(); },
    gripPositions() {
      group.updateMatrixWorld(true);
      return [new THREE.Vector3(...GRIP_L), new THREE.Vector3(...GRIP_R)].map((v) => group.localToWorld(v));
    },
    // world positions of the two pedal top centres (order: [LL side (−x), LR side (+x)]) — debug / verification
    pedalTopPositions() {
      if (isMoto) return null;
      group.updateMatrixWorld(true);
      return [pedalA.localToWorld(new THREE.Vector3(0, BIKE_GEOM.pedalTop, 0)), pedalB.localToWorld(new THREE.Vector3(0, BIKE_GEOM.pedalTop, 0))];
    },
    crankObjects() { return isMoto ? null : { crankGroup, pedalA, pedalB }; },
    // kickstand debug: pivot / tip in bike-local + world coordinates (deployed: tip on the ground left side;
    // folded: tip behind, same height as the pivot → horizontal along the chain stay)
    kickstandInfo() {
      if (isMoto) return null;
      group.updateMatrixWorld(true);
      standPivot.updateWorldMatrix(true, false);
      const tipW = standPivot.localToWorld(new THREE.Vector3(STAND.leg[0], STAND.leg[1], STAND.leg[2]));
      const pivW = standPivot.localToWorld(new THREE.Vector3(0, 0, 0));
      const tipBike = group.worldToLocal(tipW.clone());
      const pivBike = group.worldToLocal(pivW.clone());
      return {
        pivot: pivBike.toArray().map(v => +v.toFixed(3)), tipLocal: tipBike.toArray().map(v => +v.toFixed(3)),
        pivotWorldY: +pivW.y.toFixed(3), tipWorldY: +tipW.y.toFixed(3), tipWorld: tipW.toArray().map(v => +v.toFixed(3)),
        out: +st.support.toFixed(3), fold: +(1 - st.support).toFixed(3),
        tipBike, pivotBike: pivBike,
      };
    },
    onBump(cb) { bumpCB = cb; },
    onEdge(cb) { edgeCB = cb; },
    setPlayer(p) { player = p; },
    board() {
      st.riding = true; this.done = false;
      colItem.disabled = true;                 // the bike no longer blocks itself (or the player) while ridden
      _lastX = st.x; _lastZ = st.z;
      place(0);
      if (player) {
        player.setPedalRate(0); player.standBike = false;
        if (!isMoto) { player.setBikePedals(BIKE_GEOM); player.pedalT = st.crank; player.pedalHook = syncCrank; }
        else { player.setBikePedals(null); player.pedalHook = null; }
        player.setMotoRig(isMoto ? { ...MOTO_GEOM, gripL: GRIP_L.slice(), gripR: GRIP_R.slice() } : null);
      }
      playerSync();
      this.seat = seat; return seat;
    },
    canExit() { return st.riding; },
    exit() {
      st.riding = false; this.seat = null;
      const spot = findStandSpot();
      // park where it stopped (facing the heading it ended with) and re-enable the parked collider
      stopAt(st.x, st.z, st.h); st.roll = 0; st.edge = ''; st.stand = false; st.standBlend = 0;
      if (player) { player.standBike = false; player.pedalHook = null; player.setBikePedals(null); player.setMotoRig(null); }
      st.y = Math.max(0, walkH(st.x, st.z));
      syncAnchors(); colItem.disabled = false;
      if (player) player.setPedalRate(0);
      place(0);
      return { x: spot.x, z: spot.z, heading: Math.atan2(st.x - spot.x, st.z - spot.z) };
    },
    update(dt, t, a) {
      if (st.riding) step(dt, t, a && typeof a === 'object' ? a : null);
      else place(dt);
    },
    camera(pos, look) {
      const fx = Math.sin(st.h), fz = Math.cos(st.h);
      const spK = clamp(Math.abs(st.vf) / S.maxF, 0, 1);
      const dist = S.camDist + spK * S.camAdd;
      const px = st.x - fx * dist, pz = st.z - fz * dist;
      let py = st.y + S.camH + spK * 0.25;
      const gh = walkH(px, pz);
      if (gh > -0.35) py = Math.max(py, gh + 0.8);   // never dip into the ground / steps behind the rider
      pos.set(px, py, pz);
      look.set(st.x + fx * 1.8, st.y + 1.15, st.z + fz * 1.8);
    },
  };
  place(0);
  return ride;
}

// ---------------------------------------------------------------- rental point dressing (static → merged into park B)
function rentalSign(ctx, sx, sz, ry) {
  const { B, col } = ctx;
  B.pushFrame(sx, 0, sz, ry);
  for (const px of [-1.15, 1.15]) {
    B.boxB('steelWhite', 0.1, 2.0, 0.1, px, 0, 0);
    B.boxB('concrete', 0.3, 0.18, 0.3, px, 0, 0);
  }
  B.box('stuccoNavy', 2.7, 0.86, 0.09, 0, 1.86, 0);
  B.box('brass', 2.76, 0.06, 0.11, 0, 2.31, 0);
  const signOpts = { bg: '#1f3556', fg: '#fff6e0', accent: '#f2b84b', sub: 'BIKE & MOTO RENTAL · FREE RIDE' };
  // 两面都要看得见（B.sign 只把两片平面放在同一个 z，背面那面会被 stuccoNavy 板箱遮住 → 前后各写一次）
  B.sign('租车点 · 免费骑行', signOpts, 2.55, 0.78, 0, 1.86, 0.055, 0);
  B.sign('租车点 · 免费骑行', signOpts, 2.55, 0.78, 0, 1.86, -0.055, 0);
  B.popFrame();
  // post colliders (world positions of the local ±1.15 posts)
  const cx = Math.cos(ry), sn = Math.sin(ry);
  for (const px of [-1.15, 1.15]) col.addCircle(sx + px * cx, sz - px * sn, 0.18, 'bike-sign');
}
// North rental bay: beside the north lookout path, strip x 5.2…8.8 / z −103.65…−97.25, vehicles facing west (−x)
function buildNorthRentalZone(ctx) {
  const { B, col } = ctx;
  const lineY = 0.061;
  B.boxB('paving', 3.6, 0.02, 6.4, 7.0, 0.04, -100.45);
  for (const lz of BAY_LINES_N) B.box('steelYellow', 2.6, 0.016, 0.11, 7.0, lineY, lz);
  B.box('steelYellow', 0.11, 0.016, 6.0, 5.52, lineY, -100.3);
  B.box('steelWhite', 0.07, 0.016, 6.0, 5.4, lineY, -100.3);
  // low wooden fence behind the bays (east side, x = 8.72)
  {
    const fx = 8.72, z0 = -103.3, z1 = -97.3;
    for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 6) B.boxB('bark', 0.12, 0.86, 0.12, fx, 0, z);
    B.box('planks', 0.05, 0.1, z1 - z0 + 0.2, fx, 0.72, (z0 + z1) / 2);
    B.box('planks', 0.05, 0.08, z1 - z0 + 0.2, fx, 0.4, (z0 + z1) / 2);
    col.addSeg(fx, z0, fx, z1, 0.1, 'bike-fence');
  }
  // 租车点牌：搬到车位南端外侧、朝南（人沿长廊上来先看到牌，再拐进车位），
  // 不占车位出口转弯区、也不压观景台圆台边缘（原来在 (5.2,-103.95) 贴着车位北端）
  rentalSign(ctx, 7.2, -96.7, 0);
}
function buildRentalZone(ctx) {
  const { B, col, M } = ctx;
  // painted mat + yellow bay lines (thin boxes just above the forecourt plaza at y 0.04)
  B.boxB('paving', 10.4, 0.02, 3.2, -31.95, 0.04, 117.8);
  const lineY = 0.061;
  for (const lx of BAY_LINES) B.box('steelYellow', 0.11, 0.016, 2.6, lx, lineY, 117.8);
  B.box('steelYellow', 9.2, 0.016, 0.11, -31.95, lineY, 119.1);
  B.box('steelWhite', 9.2, 0.016, 0.07, -31.95, lineY, 119.22);
  // low wooden fence along the back (north side) of the bays
  {
    const z = PARK.fenceZ, x0 = PARK.x0, x1 = PARK.x1;
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 6) B.boxB('bark', 0.12, 0.86, 0.12, x, 0, z);
    B.box('planks', x1 - x0 + 0.2, 0.1, 0.05, (x0 + x1) / 2, 0.72, z);
    B.box('planks', x1 - x0 + 0.2, 0.08, 0.05, (x0 + x1) / 2, 0.4, z);
    col.addSeg(x0, z, x1, z, 0.1, 'bike-fence');
  }
  // 租车点 sign board (bilingual, auto-fit via drawSignText → audited by signAudit)
  rentalSign(ctx, PARK.signX, PARK.signZ, PARK.signRy);
  buildNorthRentalZone(ctx);
}

export function createVehicles(ctx, rides) {
  buildRentalZone(ctx);
  const list = [];
  for (const def of DEFS) {
    const ride = createVehicle(ctx, def);
    rides[def.id] = ride;
    list.push(ride);
  }
  // both rental points are facilities → sidebar / destination list / navigation targets / map markers (hover works)
  ctx.facilities.push(
    { id: RENTAL.south.id, name: RENTAL.south.name, en: RENTAL.south.en, desc: RENTAL.south.desc, x: RENTAL.south.x, z: RENTAL.south.z, icon: 'rental', kind: 'service', r: RENTAL.south.r },
    { id: RENTAL.north.id, name: RENTAL.north.name, en: RENTAL.north.en, desc: RENTAL.north.desc, x: RENTAL.north.x, z: RENTAL.north.z, icon: 'rental', kind: 'service', r: RENTAL.north.r },
  );
  return {
    list,
    defs: DEFS,
    rental: RENTAL,
    get states() { return list.map((r) => r.state); },
    get zones() { return { south: list.filter((r) => r.zone === 'south').map((r) => r.id), north: list.filter((r) => r.zone === 'north').map((r) => r.id) }; },
    byId(id) { return rides[id] || null; },
    returnHomeAll() { for (const r of list) r.returnHome(); },
  };
}
