// Night-time headlights — ONLY while the player is riding that vehicle.
// The 3 motorcycles (moto1, moto2, nmoto1) and all 6 rideable watercraft (jetski, jetski2, jetski3, sailboat,
// speedboat, dinghy) are parked with their lamps off (no beam, no pool, no halo, no spotlight, lens emissive dark).
// When the player boards one, its headlight fades in over ~0.25 s; on exit it switches off immediately. Only one rig
// can be lit at a time (the player rides one ride). The speedboat gets the full bright bow headlight; the sailboat
// and the dinghy carry small bow lamps (short, dim cones + small pools); the jet skis keep their original spec.
//
// Each lit rig gets (all additive, hidden in day / dusk → 0 draw calls when unlit):
//   - two nested volumetric cones parented to the vehicle rig (apex at the lens, opening along local +z, tipped down):
//     a wide, very faint outer cone (soft silhouette, axial fade) + a narrow, brighter inner core. The soft
//     facing-based silhouette (same family as the lighthouse beam) avoids the old "solid translucent wedge" look;
//     a small constant fill keeps the beam visible when looking straight down it from the chase camera.
//   - a soft elongated light pool lying flat on the ground / sea surface in front: custom shader with an anisotropic
//     Gaussian cross-falloff, near-end ramp, far-end fade and a subtle animated mottle so it reads as light on the
//     surface instead of a pasted circle.
//   - a small warm halo sprite at the lens.
//   - 1 pooled SpotLight (no shadows) at the lens aimed ~6.5 m ahead so MeshStandard ground / water is really lit.
// The lens material is its own `headlightLamp` (not the shared street-lamp `glassLamp`): dull glass while parked,
// glowing warm white while ridden, driven by the same night blend + mounted level as the rest of the lights.
import * as THREE from '../../vendor/three/three.module.js';
import { walkH } from './world.js';
import { waveY } from './sea.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Per-type rig spec. `lamp` is vehicle-local (bow = +z): moto lens at (0, 0.92, 0.77) — jetski lens at (0, 0.42, 1.41).
// outer / inner: cone radius at the lens (r0) and at the far end (r1), length, opacity, edge sharpness, base fill.
const SPEC = {
  moto: {
    lamp: [0, 0.92, 0.77], tilt: 0.085,
    outer: { len: 13.5, r0: 0.07, r1: 2.05, op: 0.085, sharp: 1.7, fill: 0.10 },
    inner: { len: 9.5, r0: 0.05, r1: 0.80, op: 0.20, sharp: 2.6, fill: 0.16 },
    halo: { scale: 0.62, op: 0.62 },
    pool: { w: 5.2, len: 11.5, start: 0.9, op: 0.34 },
  },
  jetski: {
    lamp: [0, 0.42, 1.41], tilt: 0.075,
    outer: { len: 12.5, r0: 0.07, r1: 1.92, op: 0.078, sharp: 1.7, fill: 0.10 },
    inner: { len: 8.5, r0: 0.05, r1: 0.78, op: 0.18, sharp: 2.6, fill: 0.16 },
    halo: { scale: 0.56, op: 0.58 },
    pool: { w: 4.6, len: 10.5, start: 1.0, op: 0.30 },
  },
  speedboat: {
    lamp: [0, 0.78, 3.06], tilt: 0.07,
    outer: { len: 15.5, r0: 0.08, r1: 2.25, op: 0.086, sharp: 1.7, fill: 0.10 },
    inner: { len: 10.5, r0: 0.055, r1: 0.9, op: 0.20, sharp: 2.6, fill: 0.16 },
    halo: { scale: 0.62, op: 0.62 },
    pool: { w: 5.4, len: 13.0, start: 1.1, op: 0.34 },
  },
  sailboat: {
    lamp: [0, 0.90, 2.97], tilt: 0.09,
    outer: { len: 7.0, r0: 0.05, r1: 1.05, op: 0.062, sharp: 1.7, fill: 0.10 },
    inner: { len: 4.5, r0: 0.035, r1: 0.42, op: 0.14, sharp: 2.6, fill: 0.16 },
    halo: { scale: 0.36, op: 0.50 },
    pool: { w: 2.6, len: 5.6, start: 0.8, op: 0.20 },
  },
  dinghy: {
    lamp: [0, 0.52, 1.72], tilt: 0.1,
    outer: { len: 6.0, r0: 0.045, r1: 0.9, op: 0.056, sharp: 1.7, fill: 0.10 },
    inner: { len: 3.8, r0: 0.03, r1: 0.36, op: 0.13, sharp: 2.6, fill: 0.16 },
    halo: { scale: 0.32, op: 0.48 },
    pool: { w: 2.2, len: 4.8, start: 0.7, op: 0.18 },
  },
};
const BEAM_COLOR_OUTER = new THREE.Color(1.0, 0.88, 0.68);
const BEAM_COLOR_INNER = new THREE.Color(1.0, 0.94, 0.80);
const POOL_COLOR = new THREE.Color(1.0, 0.88, 0.68);
const SPOT_COLOR = 0xffe2b0;
const BEAM_RANGE = 80;      // metres (sanity cull; the ridden rig is always within a few metres of the player)
const NIGHT_ON = 0.03;      // below this the whole system is dark
const FADE_RATE = 9;        // fade-in rate (1/s) when the player boards — ~0.25 s to full
const LENS_IDLE = 0.12;     // headlightLamp emissiveIntensity while parked (dull glass)
const LENS_LIT = 4.4;       // extra emissive when ridden at night

function radialTex(stops, size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [t, col] of stops) g.addColorStop(t, col);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// build a quad lying in the local XZ plane: x ∈ [-w/2, w/2], z ∈ [0, len], uv.x across, uv.y along forward
function poolQuad(w, len) {
  const g = new THREE.BufferGeometry();
  const x0 = -w / 2, x1 = w / 2;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, 0, x1, 0, 0, x1, 0, len, x0, 0, len], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

export function createHeadlights({ scene, vehicles, jetskis, M }) {
  // rigs: only motorcycles + rideable watercraft (bicycles get no headlight); each boat names its own lamp spec
  const rigs = [];
  for (const r of vehicles || []) if (r.isMoto) rigs.push({ ride: r, type: 'moto', lit: 0 });
  for (const r of jetskis || []) rigs.push({ ride: r, type: SPEC[r.lightType] ? r.lightType : 'jetski', lit: 0 });

  const uTime = { value: 0 };
  const uNight = { value: 0 };

  // ---- cone shader (shared shape; outer / inner / moto / jetski each get a material with their own constants) ----
  const coneMat = (c, opacity, fill, color) => new THREE.ShaderMaterial({
    uniforms: {
      uTime, uNight, uLen: { value: c.len }, uOpacity: { value: opacity }, uSharp: { value: c.sharp },
      uFill: { value: fill }, uColor: { value: color.clone() },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: /* glsl */`
      uniform float uLen;
      varying vec3 vNv; varying vec3 vPv; varying float vT;
      void main() {
        vT = clamp(position.z / uLen, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vPv = mv.xyz;
        vNv = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime, uNight, uOpacity, uSharp, uFill;
      uniform vec3 uColor;
      varying vec3 vNv; varying vec3 vPv; varying float vT;
      void main() {
        vec3 V = normalize(-vPv);
        float facing = abs(dot(normalize(vNv), V));               // 1 where the cone faces us, 0 at its silhouette
        float edge = pow(smoothstep(0.0, 0.92, facing), uSharp);  // feathered silhouette (side view)
        float axial = pow(1.0 - vT, 1.55) * (1.0 - smoothstep(0.82, 1.0, vT)) * smoothstep(0.0, 0.04, vT);
        float body = uFill + (1.0 - uFill) * edge;                // small base fill so a beam seen end-on still shows
        float dust = 0.92 + 0.08 * sin(vT * 17.0 - uTime * 0.9 + 1.3 * sin(vT * 5.0 + uTime * 0.21));
        float a = uOpacity * uNight * axial * body * dust;
        if (a < 0.0015) discard;
        gl_FragColor = vec4(uColor * a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const coneGeo = (c) => {
    const g = new THREE.CylinderGeometry(c.r1, c.r0, c.len, 18, 8, true);
    g.translate(0, c.len / 2, 0);
    g.rotateX(Math.PI / 2);   // +y → +z: cone runs 0..len along local +z
    return g;
  };

  const glowTex = radialTex([[0, 'rgba(255,248,226,1)'], [0.22, 'rgba(255,228,176,0.55)'], [0.55, 'rgba(255,208,144,0.12)'], [1, 'rgba(255,196,124,0)']], 64);
  const haloMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffeac2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

  // ---- light pool material: elongated, feathered, mottled, fades both ways along the beam ----
  const poolMatTemplate = new THREE.ShaderMaterial({
    uniforms: { uTime, uNight, uOpacity: { value: 0.34 }, uColor: { value: POOL_COLOR } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec2 vW;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime, uNight, uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv; varying vec2 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float v = vUv.y;                               // 0 = just ahead of the lamp, 1 = far end
        float u = (vUv.x - 0.5) * 2.0;                 // -1..1 across the beam
        float w = mix(0.52, 1.0, smoothstep(0.0, 0.5, v));    // the lit patch widens with distance
        float q = u / w;
        float across = exp(-q * q * 3.4) * (1.0 - smoothstep(0.8, 1.0, abs(q)));
        float along = smoothstep(0.0, 0.14, v) * pow(1.0 - v, 1.35) * (0.62 + 0.38 * smoothstep(0.05, 0.32, v));
        float hot = 0.35 * exp(-pow((v - 0.26) / 0.20, 2.0));   // slightly hotter patch a few metres ahead
        float mott = 0.84 + 0.16 * vnoise(vW * 1.7 + vec2(uTime * 0.05, -uTime * 0.07));
        float a = uOpacity * uNight * across * along * (1.0 + hot) * mott;
        if (a < 0.002) discard;
        gl_FragColor = vec4(uColor * a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  // shared geometry + materials per type (only one rig is ever visible, so the shared uniforms are exact).
  // The pool material is per type too because the moto / jetski pools have different opacity.
  const geos = {}, mats = {}, poolMats = {};
  for (const type of Object.keys(SPEC)) {
    const S = SPEC[type];
    geos[type] = { outer: coneGeo(S.outer), inner: coneGeo(S.inner), pool: poolQuad(S.pool.w, S.pool.len) };
    mats[type] = {
      outer: coneMat(S.outer, S.outer.op, S.outer.fill, BEAM_COLOR_OUTER),
      inner: coneMat(S.inner, S.inner.op, S.inner.fill, BEAM_COLOR_INNER),
    };
    poolMats[type] = poolMatTemplate.clone();
    poolMats[type].uniforms = THREE.UniformsUtils.clone(poolMatTemplate.uniforms);
    poolMats[type].uniforms.uTime = uTime;        // keep the animated clock shared
    poolMats[type].uniforms.uNight = uNight;
    poolMats[type].uniforms.uOpacity.value = S.pool.op;
  }

  // ---- per-rig objects (created once, hidden until ridden) ----
  for (const rig of rigs) {
    const S = SPEC[rig.type], ride = rig.ride, group = ride.group, G = geos[rig.type], MT = mats[rig.type];
    const mk = (geo, mat, key, parent) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(S.lamp[0], S.lamp[1], S.lamp[2]);
      m.rotation.x = S.tilt;   // +x rotation tips local +z downward → the beam meets the ground / sea
      m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.name = 'headlight-beam-' + key + '-' + ride.id;
      if (parent) parent.add(m); else scene.add(m);
      return m;
    };
    rig.beamOuter = mk(G.outer, MT.outer, 'outer', group);
    rig.beamInner = mk(G.inner, MT.inner, 'inner', group);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(S.lamp[0], S.lamp[1], S.lamp[2] + 0.04);
    halo.scale.setScalar(S.halo.scale); halo.renderOrder = 8; halo.visible = false; halo.name = 'headlight-halo-' + ride.id;
    if (group) group.add(halo); else scene.add(halo);
    rig.halo = halo;
    const pool = new THREE.Mesh(G.pool, poolMats[rig.type]);
    pool.rotation.order = 'YXZ'; pool.frustumCulled = false; pool.renderOrder = 5; pool.visible = false;
    pool.name = 'headlight-pool-' + ride.id; scene.add(pool);
    rig.pool = pool;
  }

  // ---- one pooled spotlight (no shadows): follows the lens of the ridden rig, aims ~6.5 m ahead ----
  const spot = new THREE.SpotLight(SPOT_COLOR, 0, 26, 0.5, 0.9, 1.6);
  spot.visible = false; spot.name = 'headlight-spot'; scene.add(spot); scene.add(spot.target);

  let nightNow = 0, visibleCount = 0, spotCount = 0, enabled = true, activeRig = null, activeId = null, litLevel = 0;
  const _v = new THREE.Vector3();

  function update(dt, t, night, playerPos, activeRide) {
    const n = clamp(night || 0, 0, 1);
    nightNow = n;
    uTime.value = t;
    uNight.value = n;
    const on = enabled && n > NIGHT_ON;
    const k = on ? Math.min(1, (n - NIGHT_ON) / 0.35) : 0;
    // pick the ridden rig (the only ride the player can be on); it must be within range of the player
    let want = null;
    if (on && activeRide) {
      for (const rig of rigs) {
        if (rig.ride !== activeRide) continue;
        if (playerPos && Math.hypot(rig.ride.x - playerPos.x, rig.ride.z - playerPos.z) >= BEAM_RANGE) break;
        want = rig; break;
      }
    }
    activeId = want ? want.ride.id : null;
    visibleCount = 0; spotCount = 0;
    for (const rig of rigs) {
      // fade IN when boarded; switch OFF immediately on exit (rig.lit is only nonzero for the ridden rig)
      if (rig === want) rig.lit = Math.min(1, rig.lit + dt * FADE_RATE);
      else rig.lit = 0;
      const show = !!want && rig === want;
      if (rig.beamOuter.visible !== show) {
        rig.beamOuter.visible = show; rig.beamInner.visible = show; rig.halo.visible = show; rig.pool.visible = show;
      }
      if (!show) continue;
      visibleCount++;
      const level = k * rig.lit;
      const x = rig.ride.x, z = rig.ride.z, h = rig.ride.heading, fx = Math.sin(h), fz = Math.cos(h);
      const P = SPEC[rig.type].pool;
      const px = x + fx * (P.start + P.len / 2), pz = z + fz * (P.start + P.len / 2);
      const py = rig.type !== 'moto' ? waveY(px, pz, t) + 0.10 : Math.max(0, walkH(px, pz)) + 0.06;
      rig.pool.position.set(px, py, pz);
      rig.pool.rotation.y = h;
      // the shared uNight / halo opacity / lens emissive follow this (the only visible) rig's fade level
      litLevel = level;
      haloMat.opacity = SPEC[rig.type].halo.op * level;
    }
    if (!want) { litLevel = 0; haloMat.opacity = 0; }
    uNight.value = litLevel;
    // lens emissive: dull glass while parked, warm glow while ridden at night
    if (M && M.headlightLamp) M.headlightLamp.emissiveIntensity = LENS_IDLE + LENS_LIT * litLevel;
    activeRig = want;
    // spotlight follows the lens
    if (want) {
      const ride = want.ride, S = SPEC[want.type];
      const h = ride.heading, fx = Math.sin(h), fz = Math.cos(h);
      const lx = S.lamp[0], ly = S.lamp[1], lz = S.lamp[2];
      const sx = ride.x + fx * lz + Math.cos(h) * lx, sy = ride.y + ly, sz = ride.z + fz * lz - Math.sin(h) * lx;
      spot.position.set(sx, sy, sz);
      const tx = ride.x + fx * 6.5, tz = ride.z + fz * 6.5;
      const ty = want.type !== 'moto' ? waveY(tx, tz, t) : Math.max(0, walkH(tx, tz));
      spot.target.position.set(tx, ty, tz);
      spot.target.updateMatrixWorld();
      spot.intensity = 74 * k * want.lit;
      spot.visible = true; spotCount = 1;
    } else {
      spot.visible = false; spot.intensity = 0;
    }
  }

  function snapshot() {
    return {
      night: +nightNow.toFixed(3), occupied: activeId, visibleCount, spotCount,
      spotIntensity: +spot.intensity.toFixed(1),
      beamOpacity: {
        motoOuter: +(SPEC.moto.outer.op * litLevel).toFixed(3), motoInner: +(SPEC.moto.inner.op * litLevel).toFixed(3),
        jetskiOuter: +(SPEC.jetski.outer.op * litLevel).toFixed(3), jetskiInner: +(SPEC.jetski.inner.op * litLevel).toFixed(3),
        speedboatOuter: +(SPEC.speedboat.outer.op * litLevel).toFixed(3), speedboatInner: +(SPEC.speedboat.inner.op * litLevel).toFixed(3),
        sailboatOuter: +(SPEC.sailboat.outer.op * litLevel).toFixed(3), sailboatInner: +(SPEC.sailboat.inner.op * litLevel).toFixed(3),
        dinghyOuter: +(SPEC.dinghy.outer.op * litLevel).toFixed(3), dinghyInner: +(SPEC.dinghy.inner.op * litLevel).toFixed(3),
      },
      poolOpacity: activeRig ? +(SPEC[activeRig.type].pool.op * litLevel).toFixed(3) : 0,
      haloOpacity: +haloMat.opacity.toFixed(3),
      lensEmissive: M && M.headlightLamp ? +M.headlightLamp.emissiveIntensity.toFixed(3) : 0,
      rigs: rigs.map((rig) => {
        const S = SPEC[rig.type];
        _v.set(S.lamp[0], S.lamp[1], S.lamp[2]);
        if (rig.ride.group) rig.ride.group.localToWorld(_v);
        return {
          id: rig.ride.id, type: rig.type, occupied: rig === activeRig, lit: +rig.lit.toFixed(3), visible: rig.beamOuter.visible,
          lamp: [+_v.x.toFixed(2), +_v.y.toFixed(2), +_v.z.toFixed(2)],
          pool: rig.pool.visible ? [+rig.pool.position.x.toFixed(2), +rig.pool.position.y.toFixed(2), +rig.pool.position.z.toFixed(2)] : null,
          heading: +rig.ride.heading.toFixed(3),
        };
      }),
      spots: [{ on: spot.visible, rig: activeId, intensity: +spot.intensity.toFixed(1), pos: [+spot.position.x.toFixed(2), +spot.position.y.toFixed(2), +spot.position.z.toFixed(2)] }],
    };
  }

  // debug / verification hook: force the whole system off (pixel-diff A/B against the same night frame)
  function setEnabled(v) { enabled = !!v; return enabled; }

  return { update, snapshot, setEnabled, get count() { return rigs.length; }, spec: SPEC };
}
