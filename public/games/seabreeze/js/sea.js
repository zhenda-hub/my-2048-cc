// L1 — sea & waterfront dressing: buoys, sailboats, moored skiff, cruising motorboats,
// circling seagulls, dock props (life rings / fenders), pulsing shoreline foam rings and the visible boundary
// fences (timber posts + rope along the west WORLD edge, coral / white buoy line + rope around the jet ski ARENA).
// Static props are merged into the park's GeoBuilder (zero extra draw calls); animated props are a handful of
// small Groups / InstancedMeshes updated in update() from dt / elapsed. Nothing here touches the player colliders or walkH.
import * as THREE from './vendor/three.module.js';
import { GeoBuilder } from './world.js';
import { shoreX, northShore, southShore, coastI, ISLANDS, WORLD, ARENA, walkH } from './world.js';
import { buildIslands } from './islands.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Same wave function as the ocean vertex shader in environment.js (keep them in sync or floating props drift).
// Original 3-wave formula (total amplitude ≈ 0.57 m) — restored with the original ocean shader.
// `off` follows the signed inland distance coastI(x,z): 0 at the waterline (east, north or south) → 1 at 26 m out at sea.
export function waveY(x, z, t) {
  const off = clamp(-coastI(x, z) / 26, 0, 1);
  const k = off * off * (3 - 2 * off);
  const w1 = Math.sin(x * 0.11 + z * 0.05 + t * 1.1) * 0.34;
  const w2 = Math.sin(x * 0.23 - z * 0.19 + t * 1.7) * 0.16;
  const w3 = Math.sin(z * 0.41 + x * 0.07 + t * 2.3) * 0.07;
  return (w1 + w2 + w3) * (0.18 + 0.82 * k);
}

// A Group built from a GeoBuilder; returns the group (children are merged meshes named static:<key>).
function builtGroup(M, atlas, fn) {
  const g = new THREE.Group();
  const gb = new GeoBuilder(M, atlas);
  fn(gb);
  gb.finalize(g);
  return g;
}
// Copy one material bucket's geometry onto a fresh mesh with castShadow on.
function meshFrom(template, key, mat, name) {
  const src = template.children.find((c) => c.name === 'static:' + key);
  const m = new THREE.Mesh(src ? src.geometry : new THREE.BufferGeometry(), mat);
  m.castShadow = true; m.receiveShadow = false; m.name = name || key;
  return m;
}

export function createSea(ctx) {
  const { B, M, atlas, scene, fx } = ctx;

  // ---------------------------------------------------------------- static dock / pier props (merged into park B)
  {
    // life rings hanging on the pier railings (south / north side), alternating coral + white bands
    for (const [x, z] of [[116, 23.14], [130, 16.86], [142, 23.14], [152, 16.86]]) {
      B.torus('steelCoral', 0.27, 0.085, x, 2.02, z, { rs: 6, ts: 14 });
      B.torus('steelWhite', 0.27, 0.035, x, 2.02, z + (z > 20 ? 0.06 : -0.06), { rs: 5, ts: 14 });
      B.rod('steelWhite', x, 2.3, z, x, 2.52, z, 0.02, 5);
    }
    // fenders + tyre bumpers along the ferry pontoon (outside face, z ≈ 26.6)
    for (const x of [140.7, 144, 147.3]) {
      B.cyl('steelCoral', 0.2, 0.2, 0.72, x, 0.22, 26.65, { seg: 10 });
      B.cyl('steelWhite', 0.21, 0.21, 0.12, x, 0.22, 26.65, { seg: 10 });
      B.rod('steelDark', x, 0.58, 26.65, x, 0.78, 26.0, 0.025, 5);
    }
    for (const x of [141.2, 146.8]) {
      B.torus('rubber', 0.36, 0.12, x, 0.36, 26.62, { rs: 6, ts: 12 });
    }
    // mooring bollards on the pontoon corners
    for (const x of [140.0, 148.0]) {
      B.cylB('steelDark', 0.11, 0.15, 0.42, x, 0.53, 25.4, { seg: 8 });
      B.cyl('steelDark', 0.2, 0.2, 0.09, x, 0.99, 25.4, { seg: 10 });
    }
    // a pair of mooring buoys near the jet ski berth (static visual, small)
    for (const [x, z, key] of [[108.2, 40.4, 'steelCoral'], [107.9, 48.6, 'steelCoral']]) {
      B.cylB(key, 0.32, 0.4, 0.42, x, waveYStatic(x, z), z, { seg: 10 });
      B.cyl('steelWhite', 0.08, 0.1, 0.34, x, waveYStatic(x, z) + 0.55, z, { seg: 6 });
    }
  }
  // static sample of the wave (used once at build time for the mooring buoys above)
  function waveYStatic(x, z) { return waveY(x, z, 0); }

  // ---------------------------------------------------------------- reachable offshore islands (merged into B; walkable via world.js islandH)
  // Sand dome + shallow apron use the exact same (rx, rz, h) numbers as ISLANDS / islandH() in world.js.
  // The themed dressing (pavilion / lookout deck / tide beacon / flower arbour, paths, benches, loungers, lamps,
  // sign boards, palms, flower beds, life rings, flags, rocks) lives in islands.js and merges into the same B.
  for (const isl of ISLANDS) {
    const hemi = () => new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2);
    B.geo('sandBeach', hemi(), isl.x, -0.3, isl.z, 0, 0, 0, isl.rx * 1.14, 0.55, isl.rz * 1.14);
    B.geo('sandBeach', hemi(), isl.x, -0.5, isl.z, 0, 0, 0, isl.rx, isl.h + 0.5, isl.rz);
  }
  const islandFeatures = buildIslands(ctx);
  ctx.islandFeatures = islandFeatures;

  // NOTE: the old distant "horizon islands" (9 groups of irregular dodecahedron rocks with green caps sitting well
  // outside the playable map) were removed on request — the sea horizon is now clean: sky, haze and open water.

  // ---------------------------------------------------------------- boundary rope fences (visible edge of the map)
  // Two fences, one per limit the player can actually bump into:
  //   • LAND — the west WORLD edge (x = WORLD.minX): walking west used to hit an invisible wall in an empty lawn;
  //     low-poly timber posts + two sagging ropes now run from the north waterline to the south waterline, with
  //     bilingual warning boards and warm post lamps (glow at night, pushed to fx.bulbs). Post spacing 5.5 m.
  //   • SEA — the jet ski ARENA perimeter, drawn 1.25 m outside the clamp box: alternating coral / white buoy floats
  //     (one InstancedMesh, ~8 m spacing) joined by a floating rope (merged into B), plus taller corner beacons with
  //     a warning board facing the arena. The west ARENA edge only gets markers where it is open sea (the middle of
  //     that edge lies on the mainland, unreachable for the boat and east of it for walkers).
  // Visual only: NO colliders / jet ski obstacles are added — character.js still clamps to WORLD, jetski.js clampArena
  // still clamps to ARENA; the fence just makes the stop readable.
  const boundary = { land: null, sea: null };
  // --- land: timber posts + sagging rope along the west edge, from waterline to waterline
  {
    const fxPost = WORLD.minX - 0.8;              // 0.8 m beyond the walk clamp so the player stops just in front of the rope
    // dry span along the west edge: first / last z where the character's own walkH() is above the waterline
    let z0 = null, z1 = null;
    for (let z = WORLD.minZ; z <= WORLD.maxZ; z += 0.1) {
      if (walkH(fxPost, z) > -0.12) { if (z0 === null) z0 = z; z1 = z; }
    }
    const spans = Math.max(1, Math.round((z1 - z0) / 5.5));
    const stepZ = (z1 - z0) / spans;
    const posts = [];
    for (let i = 0; i <= spans; i++) { const z = z0 + i * stepZ; posts.push({ z: +z.toFixed(2), y: walkH(fxPost, z), x: +fxPost.toFixed(2) }); }
    const H = 1.18;                                // post height above ground
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      B.cylB('bark', 0.10, 0.135, H + 0.22, fxPost, p.y - 0.22, p.z, { seg: 7 });   // timber post (buried 0.22 m)
      B.cyl('steelDark', 0.125, 0.125, 0.07, fxPost, p.y + H + 0.03, p.z, { seg: 7 });     // cap
      B.cyl('steelWhite', 0.132, 0.132, 0.11, fxPost, p.y + H - 0.24, p.z, { seg: 7 });   // reflective band
      if (i % 5 === 2) {                           // warm lamp cap every ~5 posts (glows at night)
        B.sphere('bulbWarm', 0.085, fxPost, p.y + H + 0.13, p.z, { seg: 6 });
        if (fx && fx.bulbs) fx.bulbs.push(fxPost, p.y + H + 0.13, p.z);
      }
    }
    // two ropes per span (upper at 0.98 m, lower at 0.58 m above the post base), each sagging ~0.16 m at mid-span
    const SAG = 0.16;
    for (const hOff of [0.98, 0.58]) {
      for (let i = 0; i < posts.length - 1; i++) {
        const a = posts[i], b = posts[i + 1];
        const ya = a.y + hOff, yb = b.y + hOff, zm = (a.z + b.z) / 2;
        B.tube('canvasCream', [[fxPost, ya, a.z], [fxPost, (ya + yb) / 2 - SAG, zm], [fxPost, yb, b.z]], 0.045, { radial: 4, step: 1.5 });
      }
    }
    // bilingual warning boards (facing the park, +x) near both waterline ends and in the middle
    const signZ = [z0 + 7.5, (z0 + z1) / 2, z1 - 7.5];
    const signs = [];
    for (const z of signZ) {
      const y = walkH(fxPost, z) - 0.05, sx = fxPost + 0.42;
      for (const dz of [-1.12, 1.12]) {
        B.cylB('bark', 0.075, 0.095, 1.95, sx, y - 0.1, z + dz, { seg: 7 });
        B.sphere('brass', 0.09, sx, y + 1.9, z + dz, { seg: 6 });
      }
      B.box('stuccoNavy', 0.07, 0.78, 2.5, sx, y + 1.38, z);
      // one plane facing +x (the park side); the navy board box hides the flipped back face → 1 atlas cell per board
      B.sign('园区边界 · 请止步', { bg: '#b8482f', fg: '#fff6e0', accent: '#ffe2a8', sub: 'PARK BOUNDARY · PLEASE TURN BACK' }, 2.38, 0.66, sx + 0.042, y + 1.38, z, Math.PI / 2);
      signs.push({ x: +sx.toFixed(2), z: +z.toFixed(2), y: +(y + 1.38).toFixed(2) });
    }
    boundary.land = {
      x: +fxPost.toFixed(2), z0: +z0.toFixed(2), z1: +z1.toFixed(2),
      posts: posts.length, spans, ropes: spans * 2, ropeHeights: [0.98, 0.58], postSpacing: +stepZ.toFixed(2),
      signs, postPositions: posts.map((p) => [p.x, +p.y.toFixed(2), p.z]),
    };
  }

  // --- sea: coral / white buoy line + floating rope around the jet ski ARENA (InstancedMesh × 2 draw calls)
  const seaBuoy = { im: null, lamps: null, lampMat: null, pts: [], quat: null };
  {
    const off = 1.25;
    const x0 = ARENA.minX - off, x1 = ARENA.maxX + off, z0 = ARENA.minZ - off, z1 = ARENA.maxZ + off;
    const ring = [];                              // ordered perimeter markers (rope runs between neighbours)
    const pushEdge = (ax, az, bx, bz, n, openOnly) => {
      for (let i = 0; i < n; i++) {
        const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        if (openOnly && coastI(x, z) > -1.0) continue;      // the west edge only where it is open sea
        ring.push({ x: +x.toFixed(2), z: +z.toFixed(2), corner: i === 0 });
      }
    };
    pushEdge(x0, z1, x1, z1, 47, false);          // south  (x0 → x1)
    pushEdge(x1, z1, x1, z0, 51, false);          // east   (z1 → z0)
    pushEdge(x1, z0, x0, z0, 47, false);          // north  (x1 → x0)
    pushEdge(x0, z0, x0, z1, 51, true);           // west   (z0 → z1, open sea only)
    const corners = ring.filter((p) => p.corner);
    const floats = ring.filter((p) => !p.corner);
    // floating rope between neighbouring markers (fixed height — buoys bob around it); skip the gap across land
    const ROPE_Y = 1.02, ROPE_SAG = 0.22;
    let ropeSpans = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d > 14) continue;                       // open-sea gap on the west edge
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      B.tube('canvasCream', [[a.x, ROPE_Y, a.z], [mx, ROPE_Y - ROPE_SAG, mz], [b.x, ROPE_Y, b.z]], 0.05, { radial: 4, step: 2.0 });
      ropeSpans++;
    }
    // corner beacons: bigger coral float + tall mast + warm lamp + warning board facing the arena centre
    const acx = (ARENA.minX + ARENA.maxX) / 2, acz = (ARENA.minZ + ARENA.maxZ) / 2;
    const signs = [];
    for (const c of corners) {
      B.cylB('steelCoral', 0.55, 0.82, 0.62, c.x, 0.05, c.z, { seg: 12 });
      B.cyl('steelWhite', 0.84, 0.84, 0.16, c.x, 0.36, c.z, { seg: 12 });
      B.cyl('steelCoral', 0.26, 0.55, 0.34, c.x, 0.84, c.z, { seg: 12 });
      B.cylB('steelDark', 0.055, 0.075, 2.85, c.x, 0.95, c.z, { seg: 6 });
      B.sphere('bulbWarm', 0.14, c.x, 3.92, c.z, { seg: 7 });
      if (fx && fx.bulbs) fx.bulbs.push(c.x, 3.92, c.z);
      const dx = acx - c.x, dz = acz - c.z, dl = Math.hypot(dx, dz) || 1, nx = dx / dl, nz = dz / dl;
      const ry = Math.atan2(nx, nz), bx = c.x + nx * 0.12, bz = c.z + nz * 0.12, by = 2.45;
      B.box('stuccoNavy', 2.9, 0.8, 0.06, bx, by, bz, ry);
      B.sign('海域边界 · 请勿越界', { bg: '#b8482f', fg: '#fff6e0', accent: '#ffe2a8', sub: 'SEA BOUNDARY · KEEP INSIDE' }, 2.76, 0.68, bx + nx * 0.042, by, bz + nz * 0.042, ry);
      signs.push({ x: +c.x.toFixed(2), z: +c.z.toFixed(2), ry: +ry.toFixed(3) });
    }
    // buoy float geometry (merged once, instanced): float body + shoulder + mast + mast ball
    const tmpl = builtGroup({ ...M, _b: M.steelWhite }, atlas, (gb) => {
      gb.cyl('_b', 0.34, 0.52, 0.56, 0, 0.32, 0, { seg: 10 });
      gb.cyl('_b', 0.2, 0.34, 0.24, 0, 0.72, 0, { seg: 10 });
      gb.cyl('_b', 0.045, 0.055, 0.9, 0, 1.29, 0, { seg: 6 });
      gb.sphere('_b', 0.085, 0, 1.76, 0, { seg: 7 });
    });
    const buoyGeo = tmpl.children.find((c) => c.name === 'static:_b').geometry;
    const buoyMat = M.steelWhite.clone(); buoyMat.color.set(0xffffff); buoyMat.roughness = 0.5; buoyMat.metalness = 0.25;
    const im = new THREE.InstancedMesh(buoyGeo, buoyMat, floats.length);
    im.name = 'boundary-buoys'; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const cCoral = new THREE.Color(0xe2604c), cWhite = new THREE.Color(0xf3f0e8);
    for (let i = 0; i < floats.length; i++) im.setColorAt(i, i % 2 ? cWhite : cCoral);
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: true });
    const limits = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 8, 6), lampMat, floats.length);
    limits.name = 'boundary-buoy-lamps'; limits.frustumCulled = false; limits.castShadow = false;
    limits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(limits);
    seaBuoy.im = im; seaBuoy.lamps = limits; seaBuoy.lampMat = lampMat; seaBuoy.pts = floats;
    seaBuoy.quat = floats.map((p, i) => i * 1.37);
    boundary.sea = {
      box: { minX: +x0.toFixed(2), maxX: +x1.toFixed(2), minZ: +z0.toFixed(2), maxZ: +z1.toFixed(2) },
      arena: { minX: ARENA.minX, maxX: ARENA.maxX, minZ: ARENA.minZ, maxZ: ARENA.maxZ },
      buoys: floats.length, corners: corners.length, ropeSpans, spacing: 8,
      cornerPositions: signs,
      buoyPositions: floats.map((p) => [p.x, p.z]),
    };
  }

  // ---------------------------------------------------------------- buoys (bobbing, own meshes)
  const buoys = [];
  {
    const mkBuoy = (colorKey, x, z, phase) => {
      const tmpl = builtGroup({ ...M, _b: M[colorKey] }, atlas, (gb) => {
        gb.cyl('_b', 0.46, 0.6, 0.7, 0, 0.05, 0, { seg: 12 });
        gb.cyl('_b', 0.2, 0.46, 0.5, 0, 0.65, 0, { seg: 12 });
        gb.cyl('_b', 0.05, 0.06, 0.9, 0, 1.32, 0, { seg: 6 });
        gb.box('_b', 0.36, 0.1, 0.36, 0, 1.42, 0);
      });
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      grp.add(meshFrom(tmpl, '_b', M[colorKey], 'buoy-body'));
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), lampMat);
      lamp.position.set(0, 1.86, 0); lamp.name = 'buoy-lamp'; lamp.userData.noShadow = true;
      grp.add(lamp);
      scene.add(grp);
      buoys.push({ grp, lamp, x, z, phase, color: colorKey });
    };
    // shared "lamp" material: dim amber by day, bright at night
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: true });
    // red / green channel buoys flanking the pier approach, the lighthouse outer sea and the south bay
    mkBuoy('steelCoral', 118.5, 7.5, 0.0);
    mkBuoy('steelMint', 118.0, 33.0, 0.9);
    mkBuoy('steelCoral', 168.0, 13.5, 1.7);
    mkBuoy('steelMint', 166.5, 34.0, 2.6);
    mkBuoy('steelCoral', 128.0, -57.0, 3.3);
    mkBuoy('steelMint', 150.0, -45.0, 4.1);
    mkBuoy('steelCoral', 139.0, 84.0, 5.0);
    mkBuoy('steelMint', 160.0, 93.0, 5.8);
    // north sea channel (off the north shore) + south sea channel (off the south shore)
    mkBuoy('steelCoral', -72, northShore(-72) - 11, 6.4);
    mkBuoy('steelMint', -36, northShore(-36) - 10, 6.9);
    mkBuoy('steelCoral', 8, northShore(8) - 11, 7.3);
    mkBuoy('steelMint', 54, northShore(54) - 11, 7.8);
    mkBuoy('steelMint', -78, southShore(-78) + 11, 8.2);
    mkBuoy('steelCoral', -38, southShore(-38) + 12, 8.7);
    mkBuoy('steelMint', 6, southShore(6) + 12, 9.1);
    mkBuoy('steelCoral', 52, southShore(52) + 12, 9.5);
  }

  // ---------------------------------------------------------------- sailboats (3, bob + slow swing, flapping sail)
  const sailboats = [];
  {
    for (const [cx, cz, heading, sailKey, hullKey] of [[166, 50, 0.6, 'canvasCream', 'steelWhite'], [134, -50, 2.2, 'fabricCoral', 'steelWhite'], [190, 30, -0.8, 'canvasCream', 'steelNavy'],
      [-94, -148, 1.1, 'canvasCream', 'steelWhite'], [78, -140, -0.7, 'fabricCoral', 'steelNavy'], [-82, 164, 2.6, 'canvasCream', 'steelWhite'], [86, 168, 0.3, 'fabricCoral', 'steelWhite']]) {
      const hull = builtGroup({ ...M, _h: M[hullKey], _t: M.steelCoral }, atlas, (gb) => {
        gb.box('_h', 1.7, 0.62, 4.6, 0, -0.04, 0);
        gb.sphere('_h', 0.85, 0, -0.04, 2.3, { seg: 10, sx: 1.0, sy: 0.55, sz: 1.5 });
        gb.box('_t', 1.76, 0.14, 4.7, 0, -0.3, 0);
        gb.box('_h', 1.2, 0.5, 1.5, 0, 0.5, -1.0);
        gb.rod('steelDark', 0, 0.45, 0.4, 0, 5.2, 0.4, 0.06, 6);        // mast
        gb.rod('steelDark', 0, 1.1, 0.4, 0, 1.1, -1.9, 0.045, 5);       // boom
      });
      const grp = new THREE.Group();
      grp.add(meshFrom(hull, '_h', M[hullKey], 'sail-hull'));
      grp.add(meshFrom(hull, '_t', M.steelCoral, 'sail-trim'));
      const mastMesh = new THREE.Mesh(hull.children.find((c) => c.name === 'static:steelDark').geometry, M.steelDark); mastMesh.castShadow = true; grp.add(mastMesh);
      // triangular mainsail (plane sheared into a right triangle) + jib
      const sailGeo = new THREE.BufferGeometry();
      sailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 3.6, 0, 0, 0, -2.1], 3));
      sailGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 1, 0, 1], 2));
      sailGeo.computeVertexNormals();
      const sail = new THREE.Mesh(sailGeo, M[sailKey]);
      sail.position.set(0.08, 1.15, 0.36); sail.castShadow = true; sail.name = 'sail-main';
      grp.add(sail);
      const jibGeo = new THREE.BufferGeometry();
      jibGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 2.8, 0, 0, 0, 1.7], 3));
      jibGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 1, 0, 1], 2));
      jibGeo.computeVertexNormals();
      const jib = new THREE.Mesh(jibGeo, M.canvasCream);
      jib.position.set(-0.06, 0.95, 2.05); jib.castShadow = true; jib.name = 'sail-jib';
      grp.add(jib);
      grp.position.set(cx, 0, cz); grp.rotation.order = 'YXZ'; grp.rotation.y = heading;
      scene.add(grp);
      sailboats.push({ grp, sail, jib, cx, cz, heading, phase: sailboats.length * 2.1 });
    }
  }

  // ---------------------------------------------------------------- moored skiff near the pier pavilion (bobbing)
  const skiffs = [];
  {
    const tmpl = builtGroup({ ...M, _h: M.steelWhite, _t: M.steelTeal }, atlas, (gb) => {
      gb.box('_h', 1.5, 0.55, 3.6, 0, -0.05, 0);
      gb.sphere('_h', 0.75, 0, -0.05, 1.8, { seg: 10, sx: 1.0, sy: 0.55, sz: 1.3 });
      gb.box('_t', 1.56, 0.12, 3.7, 0, -0.26, 0);
      gb.box('planks', 1.3, 0.07, 3.2, 0, 0.24, -0.1);
      gb.box('_h', 1.1, 0.42, 1.1, 0, 0.48, -0.6);
      gb.box('glass', 0.9, 0.24, 0.06, 0, 0.62, -0.03);
      gb.rod('steelDark', 0.45, 0.24, -1.5, 0.45, 1.2, -1.9, 0.035, 5); // little outboard / tiller
      gb.box('steelDark', 0.26, 0.4, 0.3, 0.45, 0.12, -1.95);
      gb.sphere('steelCoral', 0.16, 0.5, 0.52, -1.35, { seg: 8 });
    });
    const grp = new THREE.Group();
    grp.add(meshFrom(tmpl, '_h', M.steelWhite, 'skiff-hull'));
    grp.add(meshFrom(tmpl, '_t', M.steelTeal, 'skiff-trim'));
    for (const [k, mat] of [['planks', M.planks], ['glass', M.glass], ['steelDark', M.steelDark], ['steelCoral', M.steelCoral]]) {
      const src = tmpl.children.find((c) => c.name === 'static:' + k);
      if (src) { const m = new THREE.Mesh(src.geometry, mat); m.castShadow = true; grp.add(m); }
    }
    const mkSkiff = (x, z, heading, phase) => {
      const g = grp.clone(true);
      g.position.set(x, 0, z); g.rotation.order = 'YXZ'; g.rotation.y = heading;
      scene.add(g);
      skiffs.push({ grp: g, x, z, heading, phase });
    };
    mkSkiff(167, 27.5, 1.9, 1.2);
    mkSkiff(58, northShore(58) - 7.5, 2.6, 2.8);        // moored off the north shore
    mkSkiff(52, southShore(52) + 7.5, 0.5, 4.1);        // moored off the south shore
  }

  // ---------------------------------------------------------------- 2 motorboats cruising offshore (ellipse loops)
  const motorboats = [];
  {
    for (const [cx, cz, rx, rz, omega, phase, trimKey] of [[186, -22, 16, 30, 0.12, 0.4, 'steelCoral'], [146, 84, 18, 8, 0.16, 2.2, 'steelYellow'],
      [48, -148, 26, 10, 0.13, 1.1, 'steelTeal'], [62, 164, 34, 11, 0.14, 3.4, 'steelCoral']]) {
      const tmpl = builtGroup({ ...M, _t: M[trimKey] }, atlas, (gb) => {
        gb.box('steelWhite', 1.8, 0.62, 4.8, 0, 0.0, 0);
        gb.sphere('steelWhite', 0.9, 0, 0.0, 2.45, { seg: 10, sx: 1.0, sy: 0.55, sz: 1.5 });
        gb.box('_t', 1.86, 0.16, 4.9, 0, 0.26, 0);
        gb.box('_t', 1.7, 0.3, 1.6, 0, 0.48, -0.3);
        gb.box('steelWhite', 1.4, 0.62, 1.5, 0, 0.86, -0.9);
        gb.box('glass', 1.1, 0.34, 0.08, 0, 0.98, -0.13);
        gb.rod('steelDark', 0, 0.8, -1.4, 0, 1.9, -1.7, 0.04, 5);
        gb.box('_t', 0.5, 0.22, 0.06, 0.38, 1.72, -1.68);
      });
      const grp = new THREE.Group();
      grp.add(meshFrom(tmpl, 'steelWhite', M.steelWhite, 'mb-hull'));
      grp.add(meshFrom(tmpl, '_t', M[trimKey], 'mb-trim'));
      const gl = tmpl.children.find((c) => c.name === 'static:glass');
      if (gl) { const m = new THREE.Mesh(gl.geometry, M.glass); grp.add(m); }
      const dk = tmpl.children.find((c) => c.name === 'static:steelDark');
      if (dk) { const m = new THREE.Mesh(dk.geometry, M.steelDark); grp.add(m); }
      grp.rotation.order = 'YXZ';
      scene.add(grp);
      motorboats.push({ grp, cx, cz, rx, rz, omega, phase, x: cx, z: cz, heading: 0 });
    }
  }

  // ---------------------------------------------------------------- seagulls (10, circling, flapping + gliding)
  // Shared geometries / materials; each gull = 1 white body+head+tail mesh + 1 yellow beak + 4 two-segment wing meshes
  // (grey inner wing + dark wing tip, left/right) → 6 draw calls per bird, no per-frame allocations.
  const gulls = [];
  {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.82 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xc9d0d8, roughness: 0.85, side: THREE.DoubleSide });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.82, side: THREE.DoubleSide });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf0b23a, roughness: 0.55 });
    // streamlined body + round head + fan tail merged into one white geometry (bird faces +z)
    const bodyG = new THREE.SphereGeometry(1, 10, 7); bodyG.scale(0.092, 0.085, 0.28);
    const headG = new THREE.SphereGeometry(0.064, 8, 6); headG.translate(0, 0.045, 0.31);
    const tailG = new THREE.ConeGeometry(0.07, 0.25, 4); tailG.rotateX(-Math.PI / 2); tailG.scale(1.35, 0.3, 1); tailG.translate(0, 0.03, -0.42);
    const bodyGeo = mergeGeometries([bodyG.toNonIndexed(), headG.toNonIndexed(), tailG.toNonIndexed()], false);
    const beakGeo = new THREE.ConeGeometry(0.024, 0.14, 6); beakGeo.rotateX(Math.PI / 2); beakGeo.translate(0, 0.035, 0.42);
    // tapered wing panels lying in the XZ plane, root at x = 0 and extending toward +x (right wing; left = rotation.y π)
    const quad = (pts) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([].concat(...pts), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2));
      g.computeVertexNormals();
      return g;
    };
    // inner wing: shoulder (x 0) chord 0.34 → elbow (x 0.36) chord 0.29
    const wingInGeo = quad([[0, 0, 0.17], [0, 0, -0.17], [0.36, 0, 0.14], [0.36, 0, -0.15]]);
    // outer wing (dark tip): elbow (x 0) → tip (x 0.36) swept back, chord 0.15
    const wingOutGeo = quad([[0, 0, 0.14], [0, 0, -0.15], [0.36, 0, -0.02], [0.36, 0, -0.17]]);
    const paths = [
      [122, 30, 20, 22, 0.20, 18, 0.0], [96, -42, 24, 19, 0.17, 20, 1.3], [132, 18, 16, 15, 0.24, 16, 2.4],
      [140, -70, 22, 21, 0.15, 19, 3.6], [78, 60, 14, 13, 0.22, 15, 4.4], [112, 6, 12, 12, 0.26, 17, 5.2],
      [-28, -136, 22, 16, 0.18, 17, 0.7], [26, 154, 20, 15, 0.2, 16, 2.1], [-88, 152, 18, 14, 0.22, 18, 4.8], [-92, -142, 20, 15, 0.19, 19, 3.0],
    ];
    for (const [cx, cz, rx, rz, w, alt, ph] of paths) {
      const g = new THREE.Group(); g.name = 'gull'; g.rotation.order = 'YXZ';
      const body = new THREE.Mesh(bodyGeo, whiteMat); g.add(body);
      const beak = new THREE.Mesh(beakGeo, beakMat); g.add(beak);
      // right wing (extends +x) and left wing (extends −x, mirrored via rotation.y = π)
      const rIn = new THREE.Group(); rIn.position.set(0.055, 0.045, 0.02); g.add(rIn);
      const rInM = new THREE.Mesh(wingInGeo, wingMat); rIn.add(rInM);
      const rOut = new THREE.Group(); rOut.position.set(0.36, 0, 0); rIn.add(rOut);
      const rOutM = new THREE.Mesh(wingOutGeo, tipMat); rOut.add(rOutM);
      const lIn = new THREE.Group(); lIn.position.set(-0.055, 0.045, 0.02); lIn.rotation.y = Math.PI; g.add(lIn);
      const lInM = new THREE.Mesh(wingInGeo, wingMat); lIn.add(lInM);
      const lOut = new THREE.Group(); lOut.position.set(0.36, 0, 0); lIn.add(lOut);
      const lOutM = new THREE.Mesh(wingOutGeo, tipMat); lOut.add(lOutM);
      g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      scene.add(g);
      gulls.push({ g, rIn, rOut, lIn, lOut, cx, cz, rx, rz, w, alt, ph, scale: 0.85 + ((ph * 0.37) % 0.22) });
    }
  }

  // ---------------------------------------------------------------- shoreline foam rings (InstancedMesh, pulsing)
  const FOAM_N = 24;
  const foamSpots = [
    // around the pier piles (both sides), plus a few along the east waterline
    [110, 23.9], [118, 16.1], [126, 23.9], [134, 16.1], [142, 23.95], [150, 16.1],
    [100.2, 60], [100.6, 24.6], [101.0, 86], [99.6, -60], [101.4, -70], [98.6, 66], [99.0, 8], [101.6, -30],
    // north and south waterlines (1 m out at sea from the coast function)
    [-118, northShore(-118) - 1.2], [-88, northShore(-88) - 1.2], [-58, northShore(-58) - 1.2], [-28, northShore(-28) - 1.2], [2, northShore(2) - 1.2], [32, northShore(32) - 1.2],
    [-110, southShore(-110) + 1.2], [-80, southShore(-80) + 1.2], [-50, southShore(-50) + 1.2], [-20, southShore(-20) + 1.2],
  ];
  let foam = null;
  {
    const geo = new THREE.RingGeometry(0.55, 1.0, 16); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff6e8, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide });
    foam = new THREE.InstancedMesh(geo, mat, FOAM_N);
    foam.name = 'shore-foam'; foam.frustumCulled = false; foam.renderOrder = 2;
    scene.add(foam);
  }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3();
  const _m4l = new THREE.Matrix4(), _e3 = new THREE.Euler(), _qb = new THREE.Quaternion(), _pl = new THREE.Vector3();

  // ---------------------------------------------------------------- update (dt / elapsed / night)
  function update(dt, t, night = 0, noon = 0) {
    const dayK = 1 - noon;
    // buoy bobbing + lamp glow (dim amber at day, bright warm-white at night)
    if (buoys.length) {
      const lampCol = buoys[0].lamp.material.color;
      const g = 0.72 + 0.28 * night * dayK;
      lampCol.setRGB(g, g * 0.84, g * 0.52);
    }
    for (const b of buoys) {
      const y = waveY(b.x, b.z, t);
      b.grp.position.y = y + 0.02;
      b.grp.rotation.z = Math.sin(t * 0.9 + b.phase) * 0.12;
      b.grp.rotation.x = Math.sin(t * 0.71 + b.phase * 1.3) * 0.09;
      b.lamp.position.y = 1.86 + Math.sin(t * 1.4 + b.phase) * 0.02;
    }
    // sea-boundary buoys: bob + tilt on the waves (InstancedMesh, one matrix pass per frame); lamps follow the mast
    if (seaBuoy.im) {
      const pts = seaBuoy.pts, n = pts.length;
      const lg = 0.72 + 0.28 * night * dayK;
      seaBuoy.lampMat.color.setRGB(lg, lg * 0.84, lg * 0.52);
      for (let i = 0; i < n; i++) {
        const p = pts[i], ph = seaBuoy.quat[i];
        const y = waveY(p.x, p.z, t) + 0.02;
        _e3.set(Math.sin(t * 0.71 + ph * 1.3) * 0.09, 0, Math.sin(t * 0.9 + ph) * 0.12, 'YXZ');
        _qb.setFromEuler(_e3);
        _p3.set(p.x, y, p.z); _s3.set(1, 1, 1);
        _m4.compose(_p3, _qb, _s3);
        seaBuoy.im.setMatrixAt(i, _m4);
        _pl.set(p.x, y + 1.83, p.z);                 // lamp sits on the mast top (local y 1.83)
        _m4l.compose(_pl, _qb, _s3);
        seaBuoy.lamps.setMatrixAt(i, _m4l);
      }
      seaBuoy.im.instanceMatrix.needsUpdate = true;
      seaBuoy.lamps.instanceMatrix.needsUpdate = true;
    }
    // sailboats: ride the waves, slow swing around their anchor, flap the sails
    for (const s of sailboats) {
      const x = s.cx + Math.sin(t * 0.05 + s.phase) * 2.4;
      const z = s.cz + Math.cos(t * 0.043 + s.phase) * 2.0;
      s.grp.position.set(x, waveY(x, z, t) + 0.02, z);
      s.grp.rotation.y = s.heading + Math.sin(t * 0.07 + s.phase) * 0.35;
      s.grp.rotation.z = Math.sin(t * 0.8 + s.phase) * 0.07;
      s.grp.rotation.x = Math.sin(t * 0.63 + s.phase * 1.7) * 0.05;
      s.sail.scale.x = 1 + Math.sin(t * 1.25 + s.phase) * 0.85;   // plane is in the YZ plane → x-scale flaps it about the mast
      s.jib.scale.x = -(1 + Math.sin(t * 1.5 + s.phase + 0.7) * 0.8);
    }
    // moored skiffs (east pier, north shore, south shore)
    for (const k of skiffs) {
      k.grp.position.y = waveY(k.x, k.z, t) + 0.02;
      k.grp.rotation.z = Math.sin(t * 0.85 + k.phase) * 0.08;
      k.grp.rotation.x = Math.sin(t * 0.66 + k.phase * 1.4) * 0.05;
      k.grp.rotation.y = k.heading + Math.sin(t * 0.11 + k.phase) * 0.12;
    }
    // motorboats cruise an ellipse; bow points along the tangent
    for (const m of motorboats) {
      const a = t * m.omega + m.phase;
      const x = m.cx + Math.cos(a) * m.rx, z = m.cz + Math.sin(a) * m.rz;
      const dx = -Math.sin(a) * m.rx, dz = Math.cos(a) * m.rz;
      m.x = x; m.z = z; m.heading = Math.atan2(dx, dz);
      m.grp.position.set(x, waveY(x, z, t) + 0.04, z);
      m.grp.rotation.y = m.heading;
      m.grp.rotation.z = Math.sin(t * 1.1 + m.phase) * 0.06;
      m.grp.rotation.x = Math.sin(t * 0.9 + m.phase) * 0.045 + 0.04;
    }
    // seagulls: circling with altitude swells, banking into turns, two-segment wings that flap in bursts and then glide flat
    for (const gl of gulls) {
      const a = t * gl.w + gl.ph;
      const x = gl.cx + Math.cos(a) * gl.rx, z = gl.cz + Math.sin(a) * gl.rz * 0.72;
      const dx = -Math.sin(a) * gl.rx, dz = Math.cos(a) * gl.rz * 0.72;
      const y = gl.alt + Math.sin(t * 0.55 + gl.ph) * 1.4 + Math.sin(a * 2 + gl.ph) * 0.5;
      gl.g.position.set(x, y, z);
      gl.g.scale.setScalar(gl.scale);
      gl.g.rotation.y = Math.atan2(dx, dz) + Math.sin(t * 0.9 + gl.ph) * 0.1;
      // bank into the turn + gentle nose-up/down with the altitude swell
      gl.g.rotation.z = -Math.cos(a) * 0.32 - Math.sin(t * 0.9 + gl.ph) * 0.05;
      gl.g.rotation.x = -0.07 + Math.cos(t * 0.55 + gl.ph) * 0.08;
      // flap bursts separated by glides (smooth envelope 0 = glide, 1 = frantic flap)
      const env = Math.pow(0.5 + 0.5 * Math.sin(t * 0.42 + gl.ph * 1.7), 2);
      const ph = t * 7.6 + gl.ph * 2.3;
      const inner = 0.13 + env * 0.58 * Math.sin(ph);           // dihedral 0.13 when gliding
      const outer = 0.07 + env * 0.52 * Math.sin(ph - 0.75);
      gl.rIn.rotation.z = inner; gl.rOut.rotation.z = outer;
      gl.lIn.rotation.z = -inner; gl.lOut.rotation.z = -outer;
    }
    // pulsing foam rings
    if (foam) {
      for (let i = 0; i < FOAM_N; i++) {
        const [x, z] = foamSpots[i];
        const k = 0.85 + 0.3 * Math.sin(t * 1.1 + i * 1.9);
        _p3.set(x, waveY(x, z, t) + 0.09, z);
        _s3.set(k, 1, k);
        _m4.compose(_p3, _q, _s3);
        foam.setMatrixAt(i, _m4);
      }
      foam.instanceMatrix.needsUpdate = true;
      foam.material.opacity = (0.46 + 0.16 * Math.sin(t * 0.9)) * (1 - 0.45 * night);
    }
  }

  // Obstacles for the jet ski (circles in the sea): buoys, sailboats, moored skiff and the two cruising motorboats.
  // Positions are sampled live so the moving boats are avoided where they actually are.
  function obstacleList(out) {
    out.length = 0;
    for (const b of buoys) out.push({ x: b.x, z: b.z, r: 0.85, kind: 'buoy' });
    for (const s of sailboats) out.push({ x: s.grp.position.x, z: s.grp.position.z, r: 2.4, kind: 'sailboat' });
    for (const k of skiffs) out.push({ x: k.x, z: k.z, r: 1.7, kind: 'skiff' });
    for (const m of motorboats) out.push({ x: m.x, z: m.z, r: 2.0, kind: 'motorboat' });
    return out;
  }

  update(0, 0, 0, 0);

  return {
    update, obstacleList,
    counts: { buoys: buoys.length, sailboats: sailboats.length, skiff: skiffs.length, motorboats: motorboats.length, gulls: gulls.length, farIslands: 0, reachableIslands: ISLANDS.length, foam: FOAM_N, dockProps: 4 + 5 + 2 + 2 },
    boundary,
    features: islandFeatures,
    islands: ISLANDS,
    get snapshot() {
      return {
        buoys: buoys.map((b) => ({ x: b.x, z: b.z, y: +b.grp.position.y.toFixed(3), color: b.color })),
        sailboats: sailboats.map((s) => ({ x: +s.grp.position.x.toFixed(2), y: +s.grp.position.y.toFixed(3), z: +s.grp.position.z.toFixed(2) })),
        motorboats: motorboats.map((m) => ({ x: +m.x.toFixed(2), z: +m.z.toFixed(2), heading: +m.heading.toFixed(3) })),
        gulls: gulls.map((g) => ({ x: +g.g.position.x.toFixed(2), y: +g.g.position.y.toFixed(2), z: +g.g.position.z.toFixed(2) })),
        skiff: skiffs.map((k) => ({ x: k.x, z: k.z, y: +k.grp.position.y.toFixed(3) })),
        islands: ISLANDS.map((i) => ({ id: i.id, name: i.name, x: i.x, z: i.z, rx: i.rx, rz: i.rz, h: i.h })),
      };
    },
  };
}
