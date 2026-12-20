// L2 — rideable jet ski ("海风摩托艇") moored at the Jinwan beach waterline (z ≈ 44).
// Free-roam watercraft: W/S throttle & reverse, A/D steer (right = turn right), touch joystick analog.
// Third-person chase camera, wave bobbing, lean, wake foam, soft collisions with visible objects only
// (pier / pontoon / ferry / buoys / boats / island shores) and an outer sea border that reports itself as a border.
// The navigable sea reaches the two offshore sand islands (world.js ISLANDS); E parks the jet ski at the nearest
// shoreline (mainland beach or island beach) and drops the player on dry sand.
import * as THREE from './vendor/three.module.js';
import { GeoBuilder, shoreX, northShore, southShore, coastI, westPush, walkH, ISLANDS, islandH, islandNorm } from './world.js';
import { waveY } from './sea.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const _p = new THREE.Vector3();

function makeSeat(parent, x, y, z, ry = 0) {
  const s = new THREE.Object3D();
  s.position.set(x, y, z); s.rotation.y = ry;
  parent.add(s);
  return s;
}

export function createJetski(ctx, opts = {}) {
  const { M, atlas, scene, col, B } = ctx;
  const sea = ctx.sea || null;
  const ferry = opts.ferry || null;
  const anchor = opts.anchor || null;   // interactable entry in ctx.interactables, moved to wherever the player steps off
  // One fleet member: id / name / livery / berth / anchor home. Defaults = the original east-beach berth (珊瑚号).
  const D = opts.def || {};
  const RIDE_ID = D.id || 'jetski';
  const RIDE_NAME = D.name || '海风摩托艇';
  const PAL = D.palette || { body: 'steelCoral', accent: 'steelYellow', flash: 'steelTeal', signBg: '#1f3556', flag: 'fabricCoral', ring: 'steelCoral' };
  const ANCHOR_HOME = D.anchor || { x: 106, z: 44, y: 0, r: 6.2 };
  const ANCHOR_R = 6.4;   // generous beach boarding radius (main.js also allows standing right next to the hull)

  // Home berth: just off its beach waterline, bow pointing out to sea. (Default: east beach z = 44, +x seaward.)
  const HOME_Z = D.z !== undefined ? D.z : 44;
  const HOME_X = D.x !== undefined ? D.x : shoreX(HOME_Z) + 3.9;
  const HOME_H = D.h !== undefined ? D.h : Math.PI / 2;
  // Navigable sea: east + north + south seas around the peninsula (west is mainland), enlarged with the four islands
  // (east to x≈208 off 椰风岛, north to z≈-180 off 听潮岛, south to z≈188 off 珊瑚岛) and a 16–20 m margin to the border.
  // Outer box + a coast buffer: any point closer than `shoreGap` metres to land (coastI > -shoreGap) is pushed back out to sea.
  const ARENA = { minX: -150, maxX: 226, minZ: -200, maxZ: 204, shoreGap: 3.2 };
  const WARN_DIST = 14;   // start warning this many metres before the sea border / shoreline clamp
  const MAX_F = 14.0, MAX_R = -4.2, RADIUS = 1.05;
  // Handlebar grips (boat-local): the rider's hands are posed onto these points in character.js.
  const GRIP_L = [-0.34, 0.97, 0.33], GRIP_R = [0.34, 0.97, 0.33];

  // ---------------------------------------------------------------- model
  const boat = new THREE.Group(); boat.name = 'jetski-' + RIDE_ID;
  boat.rotation.order = 'YXZ';
  scene.add(boat);
  {
    const gb = new GeoBuilder({ ...M, _b: M[PAL.body], _a: M[PAL.accent], _s: M.steelNavy, _m: M[PAL.flash], _t: M.neonCyan }, atlas);
    // dark lower hull + vivid coral upper body (bow toward +z)
    gb.sphere('steelDark', 0.62, 0, -0.06, 0.1, { seg: 12, sx: 0.78, sy: 0.38, sz: 2.08 });
    gb.sphere('_b', 0.62, 0, 0.12, 0.1, { seg: 14, sx: 0.86, sy: 0.42, sz: 2.12 });
    gb.sphere('_b', 0.34, 0, 0.2, 1.18, { seg: 10, sx: 0.9, sy: 0.55, sz: 1.15 });      // nose cone
    // yellow accent stripes + rear boarding step
    gb.box('_a', 0.96, 0.05, 1.55, 0, 0.33, 0.05);
    gb.box('_a', 0.03, 0.13, 1.25, 0.5, 0.12, 0.12); gb.box('_a', 0.03, 0.13, 1.25, -0.5, 0.12, 0.12);
    gb.box('steelWhite', 0.62, 0.07, 0.42, 0, 0.3, -1.1);
    // seat (navy) + backrest (rider sits centred at z ≈ -0.35)
    gb.box('_s', 0.46, 0.2, 1.02, 0, 0.5, -0.4);
    gb.box('_s', 0.46, 0.3, 0.2, 0, 0.66, -0.93, 0, -0.18);
    gb.box('_s', 0.5, 0.08, 0.3, 0, 0.4, -0.92);
    // cream racing stripe along the hood + teal side flash (coral / cream / teal / mustard livery)
    gb.box('canvasCream', 0.3, 0.03, 1.0, 0, 0.345, 0.42);
    gb.box('_m', 0.02, 0.05, 0.9, 0.505, 0.2, 0.62); gb.box('_m', 0.02, 0.05, 0.9, -0.505, 0.2, 0.62);
    // handlebar (close to the rider): column + cross bar + coral grips
    gb.rod('steelDark', 0, 0.42, 0.3, 0, 0.95, 0.33, 0.06, 8);
    gb.box('_a', 0.14, 0.3, 0.1, 0, 0.58, 0.27, 0, 0.25);                               // yellow stem shroud
    gb.box('steelDark', 0.72, 0.06, 0.06, 0, 0.97, 0.33);
    gb.cyl('_b', 0.05, 0.05, 0.16, GRIP_R[0], GRIP_R[1], GRIP_R[2], { seg: 8, rz: Math.PI / 2 });
    gb.cyl('_b', 0.05, 0.05, 0.16, GRIP_L[0], GRIP_L[1], GRIP_L[2], { seg: 8, rz: Math.PI / 2 });
    // instrument pod behind the bars (glowing cyan screen)
    gb.box('steelDark', 0.2, 0.1, 0.16, 0, 0.7, 0.42, 0, -0.35);
    gb.box('_t', 0.15, 0.015, 0.1, 0, 0.753, 0.42, 0, -0.35);
    // real windscreen: a narrow curved sheet (a slice of a vertical cylinder, 10 segments, 0.38 m tall), raked back ~26°,
    // instead of a sphere/ellipsoid ball. Chrome frame follows the top edge + two side struts down to the hood.
    {
      const R = 0.4, HALF = 0.62, HH = 0.38, CX = 0, CY = 0.74, CZ = 0.44, TILT = -0.46;
      const cs = Math.cos(TILT), sn = Math.sin(TILT);
      const arcPt = (ang, yy, rr = R) => {
        const x = rr * Math.sin(ang), y0 = yy, z0 = rr * Math.cos(ang);
        return [CX + x, CY + y0 * cs - z0 * sn, CZ + y0 * sn + z0 * cs];
      };
      // curved glass sheet: open-ended cylinder slice facing +z, only the front arc (thetaStart/-Length)
      const sheet = new THREE.CylinderGeometry(R, R, HH, 10, 1, true, -HALF, HALF * 2);
      gb.geo('screen', sheet, CX, CY, CZ, TILT, 0, 0);
      // chrome top rim (tube through points along the arc) + bottom rim + 2 side struts
      const top = [], bot = [], strutL = [], strutR = [];
      for (let k = 0; k <= 8; k++) {
        const a = -HALF + (HALF * 2) * k / 8;
        top.push(arcPt(a, HH / 2)); bot.push(arcPt(a, -HH / 2 + 0.01));
      }
      for (let k = 0; k <= 6; k++) {
        const q = 1 - k / 6;
        strutL.push(arcPt(-HALF, HH / 2 - 0.02 - (HH * 0.55) * q));
        strutR.push(arcPt(HALF, HH / 2 - 0.02 - (HH * 0.55) * q));
      }
      gb.tube('chrome', top, 0.016, { radial: 5, step: 0.4 });
      gb.tube('chrome', bot, 0.014, { radial: 5, step: 0.4 });
      gb.tube('chrome', [strutL[0], [CX - 0.2 * Math.sin(HALF), 0.42, 0.5], [CX - 0.19 * Math.sin(HALF), 0.38, 0.56]], 0.014, { radial: 5 });
      gb.tube('chrome', [strutR[0], [CX + 0.2 * Math.sin(HALF), 0.42, 0.5], [CX + 0.19 * Math.sin(HALF), 0.38, 0.56]], 0.014, { radial: 5 });
    }
    // chrome-bezelled warm headlight + two small mustard marker lamps on the nose
    gb.cyl('chrome', 0.115, 0.135, 0.1, 0, 0.42, 1.36, { rx: Math.PI / 2, seg: 14 });
    gb.sphere('glassLamp', 0.085, 0, 0.42, 1.41, { seg: 10 });
    gb.sphere('_a', 0.045, 0.3, 0.3, 1.12, { seg: 8 }); gb.sphere('_a', 0.045, -0.3, 0.3, 1.12, { seg: 8 });
    // bow tow eye (chrome) + jet nozzle at the stern
    gb.torus('chrome', 0.06, 0.018, 0, 0.36, 1.62, { rs: 5, ts: 10 });
    gb.cyl('steelDark', 0.1, 0.14, 0.3, 0, 0.04, -1.24, { rx: Math.PI / 2, seg: 10 });
    gb.finalize(boat);
  }
  const seat = makeSeat(boat, 0, 1.08, -0.35, 0);
  const headMat = M.glassLamp;

  // ---------------------------------------------------------------- wake foam + spray (one instanced pool → 1 draw call)
  // A V-shaped foam trail (two diverging arms + churned centre), a rooster-tail spray while accelerating and a
  // lateral arc of spray on the outside of a turn. One fixed pool of soft-edged discs rendered by a single
  // InstancedMesh with a custom shader so each disc fades by alpha (the old MeshBasicMaterial + setColorAt trick
  // could only dim toward black -> the foam faded out as grey spots instead of dissolving into the water).
  const WAKE_N = 240;
  const wakeGeo = new THREE.CircleGeometry(0.5, 12); wakeGeo.rotateX(-Math.PI / 2);
  const wakeAlpha = new THREE.InstancedBufferAttribute(new Float32Array(WAKE_N), 1);
  wakeAlpha.setUsage(THREE.DynamicDrawUsage);
  wakeGeo.setAttribute('aAlpha', wakeAlpha);
  const wakeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color(0xeef8ff) } },
    vertexShader: [
      'attribute float aAlpha;',
      'varying float vAlpha;',
      'varying vec2 vUv;',
      'void main() {',
      '  vAlpha = aAlpha; vUv = uv;',
      '  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'varying float vAlpha;',
      'varying vec2 vUv;',
      'void main() {',
      '  float r = length(vUv - 0.5) * 2.0;',
      '  float a = smoothstep(1.0, 0.2, r) * vAlpha;',
      '  if (a < 0.004) discard;',
      '  gl_FragColor = vec4(uColor, a);',
      '}',
    ].join('\n'),
  });
  const wake = new THREE.InstancedMesh(wakeGeo, wakeMat, WAKE_N);
  wake.name = 'jetski-wake'; wake.frustumCulled = false; wake.renderOrder = 3;
  scene.add(wake);
  const wakeParts = Array.from({ length: WAKE_N }, () => ({ life: 1, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, gy: -99, s0: 0.4, s1: 1.2, a0: 0.8, grav: 0, alpha: 0 }));
  let wakeNext = 0, wakeAccV = 0, wakeAccC = 0, wakeAccS = 0, wakeAccT = 0;

  function spawnWake(x, y, z, vx, vy, vz, s0, s1, max, a0, grav = 0) {
    const w = wakeParts[wakeNext]; wakeNext = (wakeNext + 1) % WAKE_N;
    w.life = 0; w.max = max; w.x = x; w.y = y; w.z = z; w.vx = vx; w.vy = vy; w.vz = vz;
    w.gy = y - 0.04; w.s0 = s0; w.s1 = s1; w.a0 = a0; w.grav = grav; w.alpha = a0;
  }

  // ---------------------------------------------------------------- berth landmark (static, merged into park B): sign + flag + sand ring + marker buoys
  // Makes each jet ski easy to spot from afar: a "海风摩托艇 / JET SKI" board (drawSignText auto-fit), a tall coloured
  // pennant, a coloured ring painted on the sand around the boarding spot and two small coloured marker buoys off the bow.
  if (B) {
    const ax = ANCHOR_HOME.x, az = ANCHOR_HOME.z;
    const ay = walkH(ax, az);
    const along = D.along || [0, 1];      // unit direction along the shore
    const inland = D.inland || [-1, 0];   // unit direction from the water toward the park
    const edgeCol = PAL.ring || PAL.body;
    // ring on the sand around the boarding spot (radius 2.3 m)
    B.torus(edgeCol, 2.3, 0.09, ax, ay + 0.1, az, { rx: Math.PI / 2, rs: 6, ts: 30 });
    B.torus('steelWhite', 2.3, 0.04, ax, ay + 0.115, az, { rx: Math.PI / 2, rs: 5, ts: 30 });
    // sign board beside the ring, facing the park (inland side)
    {
      const sx = ax + along[0] * 3.3 + inland[0] * 0.9, sz = az + along[1] * 3.3 + inland[1] * 0.9;
      const sy = walkH(sx, sz);
      const ry = Math.atan2(inland[0], inland[1]);     // +z (the text side) faces inland, toward the approaching player
      B.pushFrame(sx, sy, sz, ry);
      for (const px of [-1.05, 1.05]) { B.boxB('steelWhite', 0.1, 1.75, 0.1, px, 0, 0); B.boxB('concrete', 0.28, 0.18, 0.28, px, 0, 0); }
      B.box('stuccoNavy', 2.35, 0.66, 0.09, 0, 1.72, 0);
      B.box('stuccoNavy', 2.35, 0.66, 0.09, 0, 1.72, -0.005);
      B.sign('海风摩托艇', { bg: PAL.signBg || '#1f3556', fg: '#fff6e0', accent: '#ffd98a', sub: 'JET SKI · ' + RIDE_NAME.replace('海风摩托艇 · ', '') + ' · 骑上出发' }, 2.2, 0.6, 0, 1.72, 0.055, 0);
      B.popFrame();
      col.addCircle(sx + Math.cos(ry) * 1.05, sz - Math.sin(ry) * 1.05, 0.2, 'jetski-sign');
      col.addCircle(sx - Math.cos(ry) * 1.05, sz + Math.sin(ry) * 1.05, 0.2, 'jetski-sign');
    }
    // tall coloured pennant on a pole on the other side
    {
      const fx = ax - along[0] * 3.2 + inland[0] * 1.0, fz = az - along[1] * 3.2 + inland[1] * 1.0;
      const fy = walkH(fx, fz);
      B.cylB('steelWhite', 0.05, 0.07, 3.6, fx, fy, fz, { seg: 8 });
      B.sphere('brass', 0.1, fx, fy + 3.68, fz, { seg: 8 });
      B.geo(PAL.flag || 'fabricCoral', new THREE.PlaneGeometry(1.35, 0.72).toNonIndexed(), fx + 0.7 * along[0] + 0.02, fy + 3.15, fz + 0.7 * along[1], 0, ryOf(along));
      B.cylB('concrete', 0.16, 0.22, 0.14, fx, fy, fz, { seg: 8 });
      col.addCircle(fx, fz, 0.16, 'jetski-flag');
    }
    // two coloured marker buoys floating just off the bow (lateral along the shore) + tiny pennants
    for (const sgn of [-1, 1]) {
      const bx = HOME_X + along[0] * 3.4 * sgn + Math.sin(HOME_H) * 1.6;
      const bz = HOME_Z + along[1] * 3.4 * sgn + Math.cos(HOME_H) * 1.6;
      const by = waveY(bx, bz, 0);
      B.cylB(edgeCol, 0.3, 0.4, 0.6, bx, by, bz, { seg: 10 });
      B.cyl('steelWhite', 0.34, 0.34, 0.12, bx, by + 0.36, bz, { seg: 10 });
      B.cylB('steelWhite', 0.035, 0.045, 1.25, bx, by + 0.6, bz, { seg: 6 });
      B.geo(PAL.flag || 'fabricCoral', new THREE.PlaneGeometry(0.62, 0.34).toNonIndexed(), bx + 0.33, by + 1.62, bz, 0, 0.2);
    }
  }
  function ryOf(d) { return Math.atan2(d[0], d[1]); }

  // ---------------------------------------------------------------- state
  const vel = { x: 0, z: 0 };
  const st = {
    x: HOME_X, z: HOME_Z, h: HOME_H, y: 0.05,
    vf: 0, vl: 0, steer: 0, thrust: 0, roll: 0, pitch: 0, riding: false,
    bumps: 0, lastBump: '', edges: 0, oob: 0, edge: '',
    edgeMargin: 999, edgeSide: '', warn: false, warnKind: 'border',
  };
  const _obstacles = [];
  const _pt = { x: 0, z: 0 };
  let player = null;      // set by main.js right after createPlayer (minimap / zone / dog sync while riding)

  function stopAt(x, z, h) {
    st.x = x; st.z = z; st.h = h; vel.x = 0; vel.z = 0; st.vf = 0; st.vl = 0;
    st.roll = 0; st.pitch = 0; st.steer = 0; st.thrust = 0;
    st.edgeMargin = 999; st.edgeSide = ''; st.warn = false; st.warnKind = 'border';
  }
  stopAt(HOME_X, HOME_Z, HOME_H);

  // Apply the floating transform (wave height + lean/pitch) for the current state.
  function placeBoat(t, dt) {
    const fx = Math.sin(st.h), fz = Math.cos(st.h);
    const wy = waveY(st.x, st.z, t);
    st.y = wy + 0.06;
    const bowY = waveY(st.x + fx * 1.3, st.z + fz * 1.3, t), sternY = waveY(st.x - fx * 1.3, st.z - fz * 1.3, t);
    const wavePitch = clamp((sternY - bowY) * 0.55, -0.16, 0.16);
    const spK = clamp(Math.abs(st.vf) / MAX_F, 0, 1);
    // right turn (steer > 0) leans the hull to its right: +rotation.z tilts the top toward the model's right (-x local)
    const rollT = st.steer * spK * 0.42 + Math.sin(t * 1.3) * 0.03;
    const pitchT = wavePitch + (st.riding ? -st.thrust * 0.045 - spK * 0.035 : 0);
    const k = dt > 0 ? 1 - Math.exp(-dt * 6.5) : 1;
    st.roll += (rollT - st.roll) * k; st.pitch += (pitchT - st.pitch) * k;
    boat.position.set(st.x, st.y, st.z);
    boat.rotation.set(st.pitch, st.h, st.roll);
  }

  // Soft circle collision with a VISIBLE object: push the boat out and kill the inward velocity (small bounce + bump event).
  function hitCircle(ox, oz, orad, tag) {
    const dx = st.x - ox, dz = st.z - oz, rr = orad + RADIUS, d2 = dx * dx + dz * dz;
    if (d2 >= rr * rr) return false;
    let d = Math.sqrt(d2), nx, nz;
    if (d < 1e-4) { nx = -Math.sin(st.h); nz = -Math.cos(st.h); d = 1; } else { nx = dx / d; nz = dz / d; }
    st.x = ox + nx * rr; st.z = oz + nz * rr;
    const vn = vel.x * nx + vel.z * nz;
    if (vn < 0) { vel.x -= vn * nx * 1.25; vel.z -= vn * nz * 1.25; }
    const impact = Math.max(0, -vn);
    if (impact > 0.8) bump(tag, impact);
    return true;
  }
  // Soft AABB collision for the pier / pontoon.
  function hitBox(x0, x1, z0, z1, tag) {
    const ex = 0.9;
    const ax0 = x0 - ex, ax1 = x1 + ex, az0 = z0 - ex, az1 = z1 + ex;
    if (st.x <= ax0 || st.x >= ax1 || st.z <= az0 || st.z >= az1) return false;
    const dl = st.x - ax0, dr = ax1 - st.x, dn = st.z - az0, ds = az1 - st.z;
    const m = Math.min(dl, dr, dn, ds);
    let nx = 0, nz = 0;
    if (m === dl) { st.x = ax0; nx = -1; } else if (m === dr) { st.x = ax1; nx = 1; } else if (m === dn) { st.z = az0; nz = -1; } else { st.z = az1; nz = 1; }
    const vn = vel.x * nx + vel.z * nz;
    if (vn < 0) { vel.x -= vn * nx * 1.2; vel.z -= vn * nz * 1.2; }
    const impact = Math.max(0, -vn);
    if (impact > 0.8) bump(tag, impact);
    return true;
  }
  // Island shore: the sand dome rises out of the water at normalized radius d = 1; stop the hull in the shallows at d ≈ 1.04.
  function hitIslands(tag) {
    let hit = false;
    for (let i = 0; i < ISLANDS.length; i++) {
      const isl = ISLANDS[i];
      if (Math.abs(st.x - isl.x) > isl.rx * 1.2 || Math.abs(st.z - isl.z) > isl.rz * 1.2) continue;
      const ux = (st.x - isl.x) / isl.rx, uz = (st.z - isl.z) / isl.rz, d = Math.hypot(ux, uz);
      const R0 = 1.04;
      if (d >= R0) continue;
      const k = R0 / (d || 1e-6);
      st.x = isl.x + ux * k * isl.rx; st.z = isl.z + uz * k * isl.rz;
      // outward normal of the ellipse at that point
      let nx = ux / isl.rx, nz = uz / isl.rz; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) { vel.x -= vn * nx * 1.25; vel.z -= vn * nz * 1.25; }
      const impact = Math.max(0, -vn);
      if (impact > 0.8) bump(tag, impact);
      hit = true;
    }
    return hit;
  }

  let bumpCB = null, edgeCB = null;
  let lastBumpAt = 0, lastEdgeAt = 0;
  function bump(tag, impact) {
    const now = performance.now();
    if (now - lastBumpAt < 700) return;
    lastBumpAt = now;
    st.bumps++; st.lastBump = tag;
    vel.x *= 0.55; vel.z *= 0.55;      // scrubbing speed on impact
    if (bumpCB) bumpCB(tag, impact);
  }

  // Outer sea border + three-sided shoreline: neither is a "hit object" bump — they raise `onEdge('border' | 'shore')`
  // with their own wording, and never touch `bumps` / `lastBump`.
  function clampArena() {
    let kind = '';
    if (st.x < ARENA.minX) { st.x = ARENA.minX; if (vel.x < 0) vel.x = 0; kind = 'border'; }
    if (st.x > ARENA.maxX) { st.x = ARENA.maxX; if (vel.x > 0) vel.x = 0; kind = 'border'; }
    if (st.z < ARENA.minZ) { st.z = ARENA.minZ; if (vel.z < 0) vel.z = 0; kind = 'border'; }
    if (st.z > ARENA.maxZ) { st.z = ARENA.maxZ; if (vel.z > 0) vel.z = 0; kind = 'border'; }
    // shallow shoreline of the peninsula (east, north or south): push the hull back out along the sea normal
    const e = shoreX(st.z) - st.x;
    const push = westPush(st.x);
    const n = st.z - northShore(st.x) + push;
    const so = southShore(st.x) - st.z + push;
    const i = Math.min(e, n, so);
    if (i > -ARENA.shoreGap) {
      const ex = i + ARENA.shoreGap;
      if (i === e) { st.x += ex; if (vel.x < 0) vel.x = 0; }
      else if (i === n) { st.z -= ex; if (vel.z < 0) vel.z = 0; }
      else { st.z += ex; if (vel.z > 0) vel.z = 0; }
      kind = 'shore';
    }
    if (kind) {
      st.oob++;
      vel.x *= 0.3; vel.z *= 0.3;
      const now = performance.now();
      if (now - lastEdgeAt > 1500) {
        lastEdgeAt = now; st.edges++; st.edge = kind;
        if (edgeCB) edgeCB(kind);
      }
    }
    return !!kind;
  }

  // Metres to the nearest impassable limit (outer sea border or the shoreline clamp), which side it is on and the
  // unit normal pointing back into safe water. Used for the early boundary warning (long before the boat is stopped).
  const _em = { d: 999, side: 'east', safeX: 0, safeZ: 0 };
  function edgeInfo() {
    let d = ARENA.maxX - st.x, side = 'east', sx = -1, sz = 0;      // border east: safe water lies to −x
    let v = st.x - ARENA.minX; if (v < d) { d = v; side = 'west'; sx = 1; sz = 0; }
    v = st.z - ARENA.minZ; if (v < d) { d = v; side = 'north'; sx = 0; sz = 1; }
    v = ARENA.maxZ - st.z; if (v < d) { d = v; side = 'south'; sx = 0; sz = -1; }
    const e = shoreX(st.z) - st.x, push = westPush(st.x);
    const n = st.z - northShore(st.x) + push, so = southShore(st.x) - st.z + push;
    const i = Math.min(e, n, so);
    const ds = -ARENA.shoreGap - i;         // metres until the coast clamp kicks in (i > -shoreGap → 0 = at the limit)
    if (ds < d) { d = ds; side = 'shore'; if (i === e) { sx = 1; sz = 0; } else if (i === n) { sx = 0; sz = -1; } else { sx = 0; sz = 1; } }
    _em.d = d; _em.side = side; _em.safeX = sx; _em.safeZ = sz;
    return _em;
  }

  function step(dt, t, inp) {
    const thrust = inp ? (inp.mf !== undefined ? clamp(inp.mf, -1, 1) : (inp.f ? 1 : 0) - (inp.b ? 1 : 0)) : 0;
    const steer = inp ? (inp.ms !== undefined ? clamp(inp.ms, -1, 1) : (inp.r ? 1 : 0) - (inp.l ? 1 : 0)) : 0;   // + = right / D
    st.thrust = thrust; st.steer = steer;
    // heading h: forward = (sin h, cos h); the boat's RIGHT vector (what the camera sees on the right) = (-cos h, sin h).
    // Rotating h by +dh swings the bow to the LEFT, so a right turn (steer > 0) must DECREASE h.
    const fx = Math.sin(st.h), fz = Math.cos(st.h), rx = -Math.cos(st.h), rz = Math.sin(st.h);
    let vf = vel.x * fx + vel.z * fz;
    let vl = vel.x * rx + vel.z * rz;
    // throttle / brake / reverse
    if (thrust > 0.04) {
      vf += (vf < 0 ? 9.0 : 6.4) * thrust * dt;          // braking out of reverse is stronger
    } else if (thrust < -0.04) {
      vf += (vf > 0 ? 7.0 : 4.2) * thrust * dt;
    }
    vf = clamp(vf, MAX_R, MAX_F);
    if (Math.abs(thrust) < 0.04) {
      vf -= 0.42 * vf * dt + Math.sign(vf) * Math.min(Math.abs(vf), 0.55 * dt);   // glide / water drag
    } else {
      vf -= vf * 0.06 * dt;
    }
    // keep the world-space velocity, then turn the hull: the velocity lags behind the new heading (= carving inertia)
    let vx = fx * vf + rx * vl, vz = fz * vf + rz * vl;
    const spK = clamp(Math.abs(vf) / 6.0, 0, 1);
    const dir = vf < -0.3 ? -1 : 1;        // backing up: the bow swings the opposite way (like reversing a car)
    const yawRate = steer * (0.25 + 0.95 * spK) * 1.15 * dir;
    st.h -= yawRate * dt;                  // steer right (D / joystick right) → h decreases → bow turns right
    const fx2 = Math.sin(st.h), fz2 = Math.cos(st.h), rx2 = -Math.cos(st.h), rz2 = Math.sin(st.h);
    const vf2 = vx * fx2 + vz * fz2;
    let vl2 = vx * rx2 + vz * rz2;
    vl2 *= Math.exp(-dt * 5.0 - Math.abs(steer) * 1.2 * dt);              // lateral grip (looser while steering → slight slide)
    const driftCap = Math.abs(vf2) * 0.38 + 0.4;
    vl2 = clamp(vl2, -driftCap, driftCap);
    vx = fx2 * vf2 + rx2 * vl2; vz = fz2 * vf2 + rz2 * vl2;
    vel.x = vx; vel.z = vz;

    // integrate in substeps so a fast jet ski cannot tunnel through the pier / island shore
    const sub = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.35));
    for (let i = 0; i < sub; i++) {
      st.x += vel.x * dt / sub; st.z += vel.z * dt / sub;
      hitBox(102, 160.5, 16.8, 23.2, 'pier');
      hitBox(139.5, 148.5, 24.4, 26.9, 'dock');
      if (sea) {
        const list = sea.obstacleList(_obstacles);
        for (let k = 0; k < list.length; k++) { const o = list[k]; hitCircle(o.x, o.z, o.r, o.kind); }
      }
      if (ferry && ferry.boatPos) { const bp = ferry.boatPos(); hitCircle(bp.x, bp.z, 3.6, 'ferry'); }
      hitIslands('island');
      clampArena();
    }
    // recompute forward / lateral speed after collisions (HUD / wake / FOV)
    const f3x = Math.sin(st.h), f3z = Math.cos(st.h);
    st.vf = vel.x * f3x + vel.z * f3z;
    st.vl = vel.x * -Math.cos(st.h) + vel.z * Math.sin(st.h);
    st.steer = steer; st.thrust = thrust;

    // early boundary warning state: within WARN_DIST of a limit AND closing in on it (or already touching it)
    const em = edgeInfo();
    st.edgeMargin = Math.max(0, em.d);
    st.edgeSide = em.side;
    const closing = -(vel.x * em.safeX + vel.z * em.safeZ);    // > 0 = moving toward the limit
    st.warn = st.edgeMargin < WARN_DIST && (closing > 0.25 || st.edgeMargin <= 0.08);
    st.warnKind = em.side === 'shore' ? 'shore' : 'border';

    // wake: V-shaped foam arms + churned centre behind the stern, spray when accelerating, side arc when turning.
    // Everything scales with speed; nothing spawns when stopped / parked, so the trail fades out by itself.
    const wSp = Math.abs(st.vf), wSpK = clamp(wSp / MAX_F, 0, 1);
    const lx = Math.cos(st.h), lz = -Math.sin(st.h);        // hull LEFT in world (boat-local +x)
    const sx0 = st.x - f3x * 1.25, sz0 = st.z - f3z * 1.25;  // stern centre
    const sy0 = waveY(sx0, sz0, t) + 0.07;
    // 1) V arms: overlapping foam discs every 0.42 m travelled, pushed outward → two continuous diverging bands
    wakeAccV += wSp * dt * (0.9 + 0.45 * wSpK);
    while (wakeAccV > 0.42) {
      wakeAccV -= 0.42;
      const out = (0.5 + 0.65 * wSpK) * (0.85 + Math.random() * 0.3);
      for (const side of [-1, 1]) {
        spawnWake(sx0 + lx * side * 0.34, sy0, sz0 + lz * side * 0.34,
          lx * side * out - f3x * 0.15, 0, lz * side * out - f3z * 0.15,
          0.52, 1.75 + 0.5 * wSpK, 1.55 + 0.55 * wSpK, 0.62);
      }
    }
    // 2) centre churn: smaller, shorter-lived foam right behind the jet nozzle (fills the middle of the V)
    wakeAccC += wSp * dt;
    while (wakeAccC > 0.3) {
      wakeAccC -= 0.3;
      const j = (Math.random() - 0.5) * 0.5;
      spawnWake(sx0 + lx * j, sy0 + 0.005, sz0 + lz * j,
        lx * j * 0.9 + (Math.random() - 0.5) * 0.3, 0, lz * j * 0.9 + (Math.random() - 0.5) * 0.3,
        0.6, 1.45 + 0.25 * wSpK, 0.78 + 0.3 * wSpK, 0.55);
    }
    // 3) acceleration spray (rooster tail): droplets thrown up and back from the stern, visible above the hull
    if (thrust > 0.1 && wSp > 2.2) {
      wakeAccS += dt * (2 + 16 * wSpK) * thrust;
      while (wakeAccS > 1) {
        wakeAccS -= 1;
        const side = Math.random() < 0.5 ? -1 : 1;
        const off = 0.1 + Math.random() * 0.22;
        spawnWake(st.x - f3x * (0.85 + Math.random() * 0.35) + lx * side * off, waveY(st.x, st.z, t) + 0.14,
          st.z - f3z * (0.85 + Math.random() * 0.35) + lz * side * off,
          lx * side * (0.3 + Math.random() * 0.55) - f3x * (1.4 + Math.random() * 1.4), 1.5 + Math.random() * 1.4,
          lz * side * (0.3 + Math.random() * 0.55) - f3z * (1.4 + Math.random() * 1.4),
          0.12, 0.34 + 0.12 * wSpK, 0.5 + Math.random() * 0.18, 0.9, 5.6);
      }
    }
    // 4) turn arc: when steering, a fan of spray is thrown out on the OUTSIDE of the turn (turning right → the hull's
    // left side), drifting sideways while the boat moves on → an arc that curves away from the wake
    if (Math.abs(steer) > 0.12 && wSp > 2) {
      wakeAccT += dt * Math.abs(steer) * (6 + 26 * wSpK);
      while (wakeAccT > 1) {
        wakeAccT -= 1;
        const side = steer > 0 ? 1 : -1;     // local +x (left) is the outside of a right turn
        const along = 0.5 - Math.random() * 1.1;   // fan from bow-side to stern-side of the hull
        const out = (0.9 + 1.35 * wSpK) * side;
        spawnWake(st.x + lx * side * 0.52 + f3x * along, waveY(st.x, st.z, t) + 0.1, st.z + lz * side * 0.52 + f3z * along,
          lx * out - f3x * (0.35 + Math.random() * 0.45), 0.2 + Math.random() * 0.5, lz * out - f3z * (0.35 + Math.random() * 0.45),
          0.2, 0.78 + 0.18 * wSpK, 0.8 + Math.random() * 0.35, 0.74);
      }
    }
    placeBoat(t, dt);
  }

  function updateWake(dt) {
    for (let i = 0; i < WAKE_N; i++) {
      const w = wakeParts[i];
      let s = 0, fade = 0;
      if (w.life < w.max) {
        w.life += dt;
        const u = clamp(w.life / w.max, 0, 1);
        w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt;
        if (w.grav > 0) {
          w.vy -= w.grav * dt;
          if (w.y <= w.gy) { w.life = w.max; w.alpha = 0; }   // droplets fall back into the sea
        } else {
          const drag = Math.exp(-1.1 * dt); w.vx *= drag; w.vz *= drag;   // foam loses its sideways push in the water
          w.y += (w.gy + 0.04 - w.y) * Math.min(1, dt * 6);
        }
        if (w.life < w.max) {
          const u1 = w.life / w.max;
          s = w.s0 + (w.s1 - w.s0) * (1 - (1 - u1) * (1 - u1));           // ease-out growth
          fade = w.a0 * (1 - u1) * (1 - u1) * Math.min(1, 0.35 + u1 * 10);
          w.alpha = fade;
        }
      }
      _s3.set(s, 1, s);
      _p3.set(w.x, w.y, w.z);
      _m4.compose(_p3, _q, _s3);
      wake.setMatrixAt(i, _m4);
      wakeAlpha.setX(i, fade);
    }
    wake.instanceMatrix.needsUpdate = true;
    wakeAlpha.needsUpdate = true;
  }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3();

  // ---------------------------------------------------------------- nearest dry, collider-free stand spot
  // Candidates: east beach (old formula), north shore berm, south shore berm, and the beaches of all offshore islands.
  let visitedIsland = -1;   // last island the player stepped onto (-1 = mainland); debug
  let anchorAt = -1e9;      // last time the parked boat refreshed its boarding anchor
  const _best = { d: 1e9, x: 100, z: 40, land: 'east' };
  function _trySpot(x, z, land, fx, fz) {
    const y = walkH(x, z);
    if (y < 0.004) return;
    _pt.x = x; _pt.z = z;
    col.resolve(_pt, 0.4, -Infinity, 0.62);
    if (Math.hypot(_pt.x - x, _pt.z - z) > 0.04) return;
    const d = Math.hypot(x - fx, z - fz);
    if (d < _best.d) { _best.d = d; _best.x = x; _best.z = z; _best.land = land; }
  }
  function findStandSpot(fx, fz) {
    _best.d = 1e9; _best.x = 100; _best.z = 40; _best.land = 'east';
    // 1) mainland east beach: along z ±70 m, x = shoreX - 0.8 … -16
    for (let dz = 0; dz <= 70; dz += 1.5) {
      for (const side of dz === 0 ? [1] : [-1, 1]) {
        const z = clamp(fz + side * dz, -104, 104);
        const sx = shoreX(z);
        for (let dx = 0.8; dx <= 16; dx += 0.7) {
          const x = sx - dx;
          if (x < 55 || x > 109) continue;          // dry sand right up to the waterline (x ≈ shoreX − 0.5 …)
          _trySpot(x, z, 'east', fx, fz);
        }
      }
      if (_best.land === 'east' && _best.d < 1e8 && dz > _best.d + 3) break;
    }
    // 2) north & south shore berms (dry sand on the 4 m berm + inner slope, x from -118 to 96) — only when the boat is near
    const nz0 = fz <= -60 ? 1 : 0, sz0 = fz >= 90 ? 1 : 0;
    if (nz0 || sz0) {
      const x0 = Math.max(-118, fx - 60), x1 = Math.min(96, fx + 60);
      for (let x = x0; x <= x1; x += 1.4) {
        if (nz0) for (let di = 1.4; di <= 6.6; di += 0.4) _trySpot(x, northShore(x) + di, 'north', fx, fz);   // inland of the north coast is +z
        if (sz0) for (let di = 1.4; di <= 6.6; di += 0.4) _trySpot(x, southShore(x) - di, 'south', fx, fz);   // inland of the south coast is −z
      }
    }
    // 3) island beaches: dry sand (islandH ≥ 0.22), collider-free, nearest to the jet ski
    for (let i = 0; i < ISLANDS.length; i++) {
      const isl = ISLANDS[i];
      if (Math.hypot(isl.x - fx, isl.z - fz) > isl.rx + 45) continue;
      for (let ix = -0.86; ix <= 0.86; ix += 0.07) {
        for (let iz = -0.86; iz <= 0.86; iz += 0.07) {
          const x = isl.x + ix * isl.rx, z = isl.z + iz * isl.rz;
          const d = islandNorm(x, z, isl);
          if (d > 0.86 || d < 0.1) continue;
          if (islandH(x, z) < 0.22) continue;
          _trySpot(x, z, 'island:' + i, fx, fz);
        }
      }
    }
    // 4) fallback when the jet ski is in the middle of the open sea: the nearest of the island beaches / east beach already found
    if (_best.d > 1e8) return { x: 100, z: 40, land: 'east' };
    return { x: _best.x, z: _best.z, land: _best.land };
  }

  // ---------------------------------------------------------------- ride object
  const ride = {
    id: RIDE_ID, kind: 'jetski', name: RIDE_NAME, shortName: '海风摩托艇', done: false, seat: null,
    palette: PAL, anchorHome: ANCHOR_HOME,
    stat: '水上摩托 · 最高约 50km/h · 东 / 北 / 南三面海与四座小岛自由驾驶',
    home: { x: HOME_X, z: HOME_Z, heading: HOME_H },
    arena: ARENA,
    islands: ISLANDS,
    grips: { left: GRIP_L.slice(), right: GRIP_R.slice() },
    get x() { return st.x; }, get z() { return st.z; }, get y() { return st.y; },
    get heading() { return st.h; }, get speedNow() { return Math.abs(st.vf); }, get speed() { return st.vf; },
    get warn() { return st.warn; }, get warnKind() { return st.warnKind; },
    get edgeMargin() { return st.edgeMargin; }, get edgeSide() { return st.edgeSide; },
    get riding() { return st.riding; },
    get state() {
      return {
        riding: st.riding, x: +st.x.toFixed(3), y: +st.y.toFixed(3), z: +st.z.toFixed(3), heading: +st.h.toFixed(3),
        vf: +st.vf.toFixed(2), vl: +st.vl.toFixed(2), steer: +st.steer.toFixed(2), thrust: +st.thrust.toFixed(2),
        roll: +st.roll.toFixed(3), pitch: +st.pitch.toFixed(3), bumps: st.bumps, lastBump: st.lastBump,
        edges: st.edges, edge: st.edge, oob: st.oob, visitedIsland, lastBumpName: BUMP_NAME[st.lastBump] || '',
        edgeMargin: +st.edgeMargin.toFixed(2), edgeSide: st.edgeSide, warn: st.warn, warnKind: st.warnKind,
        wakeActive: wakeParts.reduce((n, w) => n + (w.life < w.max ? 1 : 0), 0), wakePool: WAKE_N,
        home: { x: +HOME_X.toFixed(2), z: HOME_Z, heading: HOME_H }, arena: ARENA,
        anchor: anchor ? { x: +anchor.x.toFixed(2), z: +anchor.z.toFixed(2) } : null,
      };
    },
    // R / teleport: put the jet ski back on its home berth and the interactable anchor back on the beach
    returnHome() {
      st.riding = false; this.seat = null; visitedIsland = -1;
      stopAt(HOME_X, HOME_Z, HOME_H); st.lastBump = ''; st.edge = '';
      if (anchor) { anchor.x = ANCHOR_HOME.x; anchor.z = ANCHOR_HOME.z; anchor.y = ANCHOR_HOME.y || 0; anchor.r = ANCHOR_R; }
      placeBoat(0, 1);
    },
    onBump(cb) { bumpCB = cb; },
    onEdge(cb) { edgeCB = cb; },
    // debug / verification hook: drop the jet ski at (x,z) facing heading h with zero velocity
    debugSet(x, z, h = st.h) { stopAt(x, z, h); placeBoat(0, 1); },
    // world positions of the two handlebar grips (to verify the rider's hands)
    gripPositions() {
      boat.updateMatrixWorld(true);
      return [new THREE.Vector3(...GRIP_L), new THREE.Vector3(...GRIP_R)].map((v) => boat.localToWorld(v));
    },
    board() {
      // board wherever the jet ski is parked (home berth or the last shoreline); velocity is already zero
      st.riding = true; this.done = false; wakeAccV = wakeAccC = wakeAccS = wakeAccT = 0;
      placeBoat(0, 1);
      playerSync();
      this.seat = seat; return seat;
    },
    canExit() { return st.riding; },
    // E anywhere: step off at the nearest dry, collider-free sand (east / north / south shore or an island beach)
    // and park the jet ski just offshore of that spot; the interactable anchor moves there so E again re-boards.
    exit() {
      st.riding = false; this.seat = null;
      const spot = findStandSpot(st.x, st.z);
      const islIdx = spot.land.startsWith('island:') ? +spot.land.slice(7) : -1;
      visitedIsland = islIdx;
      let px, pz, ph;
      if (islIdx >= 0) {
        const isl = ISLANDS[islIdx];
        const ux = (spot.x - isl.x) / isl.rx, uz = (spot.z - isl.z) / isl.rz, ul = Math.hypot(ux, uz) || 1;
        px = isl.x + (ux / ul) * 1.07 * isl.rx; pz = isl.z + (uz / ul) * 1.07 * isl.rz;
        ph = Math.atan2(px - spot.x, pz - spot.z);     // bow points out to sea
      } else if (spot.land === 'north') {
        px = spot.x; pz = northShore(spot.x) - 3.8; ph = Math.PI;        // bow to −z (out to the north sea)
      } else if (spot.land === 'south') {
        px = spot.x; pz = southShore(spot.x) + 3.8; ph = 0;              // bow to +z (out to the south sea)
      } else {
        pz = clamp(spot.z, -112, 128);
        px = shoreX(pz) + 3.8;
        ph = HOME_H;                                                    // bow to +x (out to the east sea)
      }
      stopAt(px, pz, ph);
      if (anchor) { anchor.x = spot.x; anchor.z = spot.z; anchor.y = Math.max(0, walkH(spot.x, spot.z)); anchor.r = ANCHOR_R; }
      st.lastBump = ''; st.edge = '';
      placeBoat(0, 1);
      return { x: spot.x, z: spot.z, heading: Math.atan2(px - spot.x, pz - spot.z) };
    },
    setPlayer(p) { player = p; },
    // `a` is the player input object while riding (main.js passes inp), or the night factor when stepped from rides.list.
    update(dt, t, a) {
      st.t = t;
      const input = a && typeof a === 'object' ? a : null;
      if (st.riding) step(dt, t, input);
      else {
        placeBoat(t, dt);
        // parked: keep the boarding anchor on the dry sand nearest to where the boat actually floats (every 0.5 s)
        if (anchor && t - anchorAt > 0.5) {
          anchorAt = t;
          const spot = findStandSpot(st.x, st.z);
          if (spot && spot.x !== undefined) {
            anchor.x = spot.x; anchor.z = spot.z; anchor.y = Math.max(0, walkH(spot.x, spot.z)); anchor.r = ANCHOR_R;
          }
        }
      }
      updateWake(dt);
      if (st.riding) playerSync();
    },
    camera(pos, look) {
      const fx = Math.sin(st.h), fz = Math.cos(st.h);
      const spK = clamp(Math.abs(st.vf) / MAX_F, 0, 1);
      const dist = 6.3 + spK * 1.3;
      const px = st.x - fx * dist, pz = st.z - fz * dist;
      let py = Math.max(st.y + 2.55 + spK * 0.35, waveY(px, pz, st.t || 0) + 1.25);
      // never dip into the pier deck / piles when chasing close to it: lift the camera over the deck
      if (px > 100 && px < 162.5 && pz > 15.2 && pz < 25.4) py = Math.max(py, 2.85);
      // keep the camera above the island sand when chasing along an island shore
      const ih = islandH(px, pz);
      if (ih > -0.35) py = Math.max(py, ih + 1.4);
      pos.set(px, py, pz);
      look.set(st.x + fx * 2.2, st.y + 1.2, st.z + fz * 2.2);
    },
  };

  // keep player.pos in sync while riding (minimap arrow, zone chip, dog distance)
  function playerSync() {
    if (!player) return;
    player.pos.x = st.x; player.pos.z = st.z; player.pos.y = Math.max(0, st.y - 0.6);
  }

  placeBoat(0, 1); updateWake(0);
  ride._headMat = headMat;
  return ride;
}

// Toast name for every real object the jet ski can bump into (main.js builds the toast from this).
export const BUMP_NAME = {
  pier: '栈桥',
  dock: '浮桥',
  ferry: '摆渡船',
  buoy: '浮标',
  sailboat: '帆船',
  skiff: '小渔船',
  motorboat: '快艇',
  island: '小岛岸边',
};
