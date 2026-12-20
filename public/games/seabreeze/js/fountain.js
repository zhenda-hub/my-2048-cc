// Animated water for the Breeze Fountain at (2, -45): central multi-layer column, overflow
// sheets from both bowls, symmetric parabolic water arcs (merged tubes), droplets, mist,
// shader ripples on both pools and night-only coloured lighting / glow. Pure procedural
// Three.js, no external textures or models. Geometry/material objects are created once;
// per frame only uniforms and a few hundred particle positions are written.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

export const FOUNTAIN = {
  x: 2, z: -45,
  outerWaterY: 0.74, outerR: 8.0,      // outer basin water surface (pool disc top y=0.73, r=8.0)
  midWaterY: 2.24, midR: 3.2,          // middle bowl water disc (pool disc top y=2.23, r=3.2)
  topRimY: 4.02, topRimR: 1.15,        // rim of the top terracotta bowl (y 3.8..4.1, r up to 1.3)
  urnY: 0.95, urnR: 7.75,              // the 8 terracotta urn spouts around the rim (r=8.25, y 0.86)
  jetBaseY: 5.58, jetH: 3.35,          // central column rises from just above the brass finial
};

const G = 9.8;
const CX = FOUNTAIN.x, CZ = FOUNTAIN.z;

// deterministic RNG so the fountain looks identical on every load (and in screenshots)
function prng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// time for a projectile launched at y0 with vertical speed vy to drop to yEnd
function flightTime(y0, vy, yEnd) {
  const dy = Math.max(0.001, y0 - yEnd);
  return (vy + Math.sqrt(vy * vy + 2 * G * dy)) / G;
}

// ---------------------------------------------------------------------------
// Water jet shader: translucent "flowing" surface driven by world Y (density gradient)
// and swirling streaks around the fountain centre. Brightens slightly at night.
// ---------------------------------------------------------------------------
function makeWaterMaterial({ color, nightColor, opacity, y0, y1, a0, a1, streak = 1, flow = 1, swirl = 1 }) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 }, uNight: { value: 0 }, uOpacity: { value: opacity },
      uColor: { value: new THREE.Color(color) }, uNightColor: { value: new THREE.Color(nightColor) },
      uY0: { value: y0 }, uY1: { value: y1 }, uA0: { value: a0 }, uA1: { value: a1 },
      uStreak: { value: streak }, uFlow: { value: flow }, uSwirl: { value: swirl },
      // light-show overlay: uShow 0..1 + tint colour (show.js); 0 = untouched base look
      uShow: { value: 0 }, uTint: { value: new THREE.Color(0xffffff) },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vWorld;
      uniform float uTime, uNight, uOpacity, uY0, uY1, uA0, uA1, uStreak, uFlow, uSwirl, uShow;
      uniform vec3 uColor, uNightColor, uTint;
      void main() {
        float yK = clamp((vWorld.y - uY0) / max(0.001, uY1 - uY0), 0.0, 1.0);
        float a = mix(uA0, uA1, smoothstep(0.0, 1.0, yK));
        // streaks that travel with the flow (radial ribs around the fountain axis)
        float ang = atan(vWorld.z + 45.0, vWorld.x - 2.0);
        float s1 = sin(ang * 11.0 * uSwirl + vWorld.y * 2.6 - uTime * 9.0 * uFlow * uStreak);
        float s2 = sin(ang * 19.0 * uSwirl - vWorld.y * 1.9 + uTime * 6.3 * uFlow * uStreak + 1.7);
        a *= 0.70 + 0.20 * s1 + 0.10 * s2;
        a *= 1.0 + 0.35 * uNight;
        vec3 col = mix(uColor, uNightColor, uNight);
        col = mix(col, uTint, clamp(uShow, 0.0, 1.0) * 0.6);   // light-show colour wash
        gl_FragColor = vec4(col, clamp(a * uOpacity, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Pool surface ripple shader: expanding concentric rings + a faint moving shimmer.
function makeRippleMaterial({ opacity, period, nightColor }) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 }, uNight: { value: 0 }, uOpacity: { value: opacity },
      uPeriod: { value: period }, uNightColor: { value: new THREE.Color(nightColor) },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uNight, uOpacity, uPeriod;
      uniform vec3 uNightColor;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = 0.0;
        // 3 rings expanding outward at 1/3-period offsets, fading as they grow
        for (int k = 0; k < 3; k++) {
          float ph = fract(uTime / uPeriod + float(k) / 3.0);
          float rr = 0.06 + ph * 0.86;
          float w = 0.022 + 0.03 * ph;
          a += smoothstep(w, 0.0, abs(r - rr)) * (1.0 - ph) * (1.0 - ph);
        }
        // soft shimmer bands over the whole surface (moving ripples)
        a += 0.10 * (0.5 + 0.5 * sin(r * 44.0 - uTime * 3.2)) * smoothstep(0.02, 0.25, r);
        a *= uOpacity * smoothstep(1.0, 0.84, r) * (1.0 + 0.45 * uNight);
        vec3 col = mix(vec3(0.93, 0.99, 1.0), mix(vec3(0.80, 0.94, 1.0), uNightColor, 0.35), uNight);
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function dropletTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(236,249,255,0.9)');
  g.addColorStop(0.72, 'rgba(200,236,255,0.35)');
  g.addColorStop(1, 'rgba(180,228,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(230,250,255,1)');
  g.addColorStop(0.28, 'rgba(150,225,255,0.55)');
  g.addColorStop(0.62, 'rgba(90,190,255,0.16)');
  g.addColorStop(1, 'rgba(60,160,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createFountain(scene) {
  const group = new THREE.Group();
  group.name = 'fountain-water';
  scene.add(group);

  // ---------------- 1. water columns & overflow sheets ----------------
  const waterMats = [];
  const addWaterMesh = (geo, mat, name, order = 3) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.renderOrder = order; m.frustumCulled = false;
    group.add(m); waterMats.push(mat);
    return m;
  };

  // central jet: translucent sheath + bright inner core, both scaled from their base
  const JET_H = FOUNTAIN.jetH, JET_BASE = FOUNTAIN.jetBaseY;
  const sheathGeo = new THREE.CylinderGeometry(0.12, 0.42, JET_H, 18, 2, true);
  sheathGeo.translate(0, JET_H / 2, 0);
  const sheathMat = makeWaterMaterial({ color: 0xd9f4ff, nightColor: 0xa9e6ff, opacity: 0.78, y0: JET_BASE, y1: JET_BASE + JET_H, a0: 0.95, a1: 0.22, streak: 1.0, flow: 1.0, swirl: 1.0 });
  const jet = addWaterMesh(sheathGeo, sheathMat, 'fountain-jet-main', 4);
  jet.position.set(CX, JET_BASE, CZ);

  const CORE_H = JET_H * 0.84;
  const coreGeo = new THREE.CylinderGeometry(0.04, 0.17, CORE_H, 12, 2, true);
  coreGeo.translate(0, CORE_H / 2, 0);
  const coreMat = makeWaterMaterial({ color: 0xffffff, nightColor: 0xeafaff, opacity: 1.0, y0: JET_BASE, y1: JET_BASE + CORE_H, a0: 1.0, a1: 0.28, streak: 1.9, flow: 1.4, swirl: 1.6 });
  const core = addWaterMesh(coreGeo, coreMat, 'fountain-jet-core', 5);
  core.position.set(CX, JET_BASE, CZ);

  // overflow sheet spilling off the top bowl into the middle bowl
  const spillH1 = 1.82;
  const spill1Geo = new THREE.CylinderGeometry(1.28, 1.78, spillH1, 28, 2, true);
  spill1Geo.translate(0, -spillH1 / 2, 0);
  const spill1Mat = makeWaterMaterial({ color: 0xdff6ff, nightColor: 0x9fe0ff, opacity: 0.62, y0: 4.10 - spillH1, y1: 4.10, a0: 0.14, a1: 0.60, streak: 1.2, flow: 1.1, swirl: 1.0 });
  const spill1 = addWaterMesh(spill1Geo, spill1Mat, 'fountain-spill-top', 3);
  spill1.position.set(CX, 4.10, CZ);

  // overflow sheet spilling off the middle bowl into the outer pool
  const spillH2 = 1.50;
  const spill2Geo = new THREE.CylinderGeometry(3.44, 3.92, spillH2, 40, 2, true);
  spill2Geo.translate(0, -spillH2 / 2, 0);
  const spill2Mat = makeWaterMaterial({ color: 0xe3f8ff, nightColor: 0x9fe0ff, opacity: 0.36, y0: 2.24 - spillH2, y1: 2.24, a0: 0.10, a1: 0.55, streak: 1.1, flow: 1.05, swirl: 1.0 });
  const spill2 = addWaterMesh(spill2Geo, spill2Mat, 'fountain-spill-mid', 3);
  spill2.position.set(CX, 2.24, CZ);

  // ---------------- 2. parabolic arc jets (merged tubes, one draw call) ----------------
  const arcDefs = [];
  const addArc = (ang, r0, vr, y0, vy, yEnd, radius) => arcDefs.push({ ang, r0, vr, y0, vy, yEnd, radius });
  // 8 jets off the top bowl rim into the middle bowl
  for (let k = 0; k < 8; k++) addArc(k / 8 * Math.PI * 2 + 0.2, 1.30, 1.18, 4.06, 0.78, FOUNTAIN.midWaterY, 0.032);
  // 12 jets off the middle bowl rim into the outer pool
  for (let k = 0; k < 12; k++) addArc(k / 12 * Math.PI * 2 + 0.05, 3.46, 1.55, 2.24, 2.0, FOUNTAIN.outerWaterY + 0.07, 0.045);
  // 8 urn spouts around the rim shooting inward into the outer pool
  for (let k = 0; k < 8; k++) addArc(k / 8 * Math.PI * 2 + 0.39, FOUNTAIN.urnR, -2.3, FOUNTAIN.urnY, 2.4, FOUNTAIN.outerWaterY + 0.07, 0.05);

  const arcGeos = [];
  for (const a of arcDefs) {
    const life = flightTime(a.y0, a.vy, a.yEnd);
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const tau = life * i / 12;
      const r = a.r0 + a.vr * tau;
      const y = Math.max(a.yEnd, a.y0 + a.vy * tau - 0.5 * G * tau * tau);
      pts.push(new THREE.Vector3(CX + Math.cos(a.ang) * r, y, CZ + Math.sin(a.ang) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    arcGeos.push(new THREE.TubeGeometry(curve, 16, a.radius, 6, false));
  }
  const arcMerged = mergeGeometries(arcGeos, false);
  for (const g of arcGeos) g.dispose();
  const arcMat = makeWaterMaterial({ color: 0xe6f9ff, nightColor: 0xabdcff, opacity: 0.9, y0: 0.75, y1: 4.1, a0: 0.35, a1: 0.85, streak: 1.6, flow: 1.5, swirl: 1.4 });
  addWaterMesh(arcMerged, arcMat, 'fountain-arcs-streams', 4).frustumCulled = false;

  // ---------------- 3. droplets (2 Points systems, closed-form ballistic cycles) ----------------
  const dropTex = dropletTexture();
  const rnd = prng(20261220);
  const plume = [];   // spray falling from the top of the central jet into the middle bowl
  const arcs = [];    // droplet trails along the same arcs as the tubes

  const PLUME_N = 72;
  for (let i = 0; i < PLUME_N; i++) {
    const a = rnd() * Math.PI * 2, sp = 0.55 + rnd() * 1.45;
    const y0 = JET_BASE + JET_H - 0.05 + rnd() * 0.22, vy = 0.25 + rnd() * 1.0;
    plume.push({ x0: CX, z0: CZ, y0, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy, life: flightTime(y0, vy, FOUNTAIN.midWaterY), phase: rnd() });
  }
  for (const a of arcDefs) {
    const n = a.r0 > 3 ? 10 : (a.r0 > 2 ? 7 : 6);
    const vr = a.vr * (0.94 + rnd() * 0.12), vy = a.vy * (0.94 + rnd() * 0.12);
    const y0 = a.y0 + rnd() * 0.05;
    const life = flightTime(y0, vy, a.yEnd);
    for (let j = 0; j < n; j++) {
      arcs.push({ ang: a.ang + (rnd() - 0.5) * 0.09, r0: a.r0 + (rnd() - 0.5) * 0.08, vr, y0, vy, life, phase: j / n + rnd() * 0.05 });
    }
  }

  function makePoints(list, size, opacity, name) {
    const arr = new Float32Array(list.length * 3);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      arr[i * 3] = p.x0 !== undefined ? p.x0 : CX + Math.cos(p.ang) * p.r0;
      arr[i * 3 + 1] = p.y0;
      arr[i * 3 + 2] = p.z0 !== undefined ? p.z0 : CZ + Math.sin(p.ang) * p.r0;
    }
    const geo = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(arr, 3);
    attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', attr);
    const mat = new THREE.PointsMaterial({
      map: dropTex, size, sizeAttenuation: true, transparent: true, depthWrite: false,
      opacity, color: 0xeaf8ff, blending: THREE.NormalBlending, fog: true,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 6; pts.name = name;
    group.add(pts);
    return { pts, arr, attr, list, baseOpacity: opacity };
  }
  const plumeSys = makePoints(plume, 0.25, 0.85, 'fountain-plume');
  const arcSys = makePoints(arcs, 0.14, 0.9, 'fountain-arcs');

  // ---------------- 4. ripple discs on the two pools ----------------
  const disc = (r) => { const g = new THREE.CircleGeometry(r, 64); g.rotateX(-Math.PI / 2); return g; };
  const ripOuterMat = makeRippleMaterial({ opacity: 0.62, period: 2.8, nightColor: 0x8fe6ff });
  const ripOuter = new THREE.Mesh(disc(FOUNTAIN.outerR - 0.04), ripOuterMat);
  ripOuter.position.set(CX, FOUNTAIN.outerWaterY + 0.012, CZ); ripOuter.name = 'fountain-ripple-outer'; ripOuter.renderOrder = 2; ripOuter.frustumCulled = false;
  group.add(ripOuter);
  const ripMidMat = makeRippleMaterial({ opacity: 0.7, period: 2.1, nightColor: 0x8fe6ff });
  const ripMid = new THREE.Mesh(disc(FOUNTAIN.midR - 0.04), ripMidMat);
  ripMid.position.set(CX, FOUNTAIN.midWaterY + 0.012, CZ); ripMid.name = 'fountain-ripple-mid'; ripMid.renderOrder = 2; ripMid.frustumCulled = false;
  group.add(ripMid);
  const rippleMats = [ripOuterMat, ripMidMat];

  // ---------------- 5. mist / spray veil over the pools ----------------
  const MIST_N = 30;
  const mist = [];
  for (let i = 0; i < MIST_N; i++) {
    const a = rnd() * Math.PI * 2, r = 1.2 + rnd() * 6.2;
    mist.push({ a, r, baseY: 0.95 + rnd() * 1.1, phase: rnd(), sp: 0.35 + rnd() * 0.5, drift: 0.08 + rnd() * 0.1, y: 0 });
  }
  const mistSys = makePoints(mist.map((m) => ({ x0: CX, z0: CZ, y0: m.baseY })), 1.9, 0.085, 'fountain-mist');
  mistSys.pts.material.color.set(0xe8f8ff);
  mistSys.pts.renderOrder = 7;

  // ---------------- 6. night glow sprites (additive, one Points call) ----------------
  const glowPts = [];
  glowPts.push(CX, JET_BASE + JET_H + 0.05, CZ);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; glowPts.push(CX + Math.cos(a) * 1.2, 4.18, CZ + Math.sin(a) * 1.2); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.26; glowPts.push(CX + Math.cos(a) * 3.6, 2.28, CZ + Math.sin(a) * 3.6); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.39; glowPts.push(CX + Math.cos(a) * 7.35, 1.0, CZ + Math.sin(a) * 7.35); }
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowPts, 3));
  const glowMat = new THREE.PointsMaterial({
    map: glowTexture(), size: 1.5, sizeAttenuation: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xa9e8ff, opacity: 0, fog: false,
  });
  const glow = new THREE.Points(glowGeo, glowMat);
  glow.name = 'fountain-glow'; glow.frustumCulled = false; glow.renderOrder = 8;
  group.add(glow);

  // ---------------- 7. two night-only point lights (cyan underwater + warm crown) ----------------
  // `.visible` is driven centrally by main.js `setNightLightsVisible()` (same gate as every other night light, so
  // the scene has exactly two lighting states and no extra shader programs are compiled mid-game); here we only
  // ever write their intensity / colour.
  const lightUnder = new THREE.PointLight(0x7fd4ff, 0, 26, 2);
  lightUnder.position.set(CX, 1.25, CZ); lightUnder.name = 'fountain-light-under'; lightUnder.visible = false;
  group.add(lightUnder);
  const lightCrown = new THREE.PointLight(0xffd0a0, 0, 18, 2);
  lightCrown.position.set(CX, 5.1, CZ); lightCrown.name = 'fountain-light-crown'; lightCrown.visible = false;
  group.add(lightCrown);

  const BASE_GLOW = new THREE.Color(0xa9e8ff), BASE_UNDER = new THREE.Color(0x7fd4ff), BASE_CROWN = new THREE.Color(0xffd0a0);

  // ---------------- per-frame update ----------------
  // `show` (optional) = { level 0..1, beat 0..1, tint, tint2 } from show.js; absent / level 0 = original look
  const mistArr = mistSys.arr;
  function update(dt, elapsed, night = 0, show = null) {
    const t = elapsed;
    const sw = show ? Math.max(0, Math.min(1, show.level || 0)) : 0;
    const sbeat = show ? (show.beat || 0) : 0;
    // central column: breathing pulse (scaled from the base)
    const pulse = 1 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 11.1 + 1.2) * 0.022;
    jet.scale.set(1 + (pulse - 1) * 0.5, pulse, 1 + (pulse - 1) * 0.5);
    core.scale.set(1, 1 + Math.sin(t * 9.1 + 0.6) * 0.06 + Math.sin(t * 13.7) * 0.025, 1);
    for (const m of waterMats) {
      m.uniforms.uTime.value = t; m.uniforms.uNight.value = night;
      m.uniforms.uShow.value = sw;
      if (show && show.tint) m.uniforms.uTint.value.copy(show.tint);
    }
    jet.material.uniforms.uOpacity.value = 0.78 + 0.12 * night + 0.14 * sw * sbeat;
    for (const m of rippleMats) { m.uniforms.uTime.value = t; m.uniforms.uNight.value = night; }

    // droplets: closed-form ballistic arcs, phase-cycled
    for (const sys of [plumeSys, arcSys]) {
      const list = sys.list, arr = sys.arr;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        let u = (t / p.life + p.phase) % 1; if (u < 0) u += 1;
        const tau = u * p.life;
        let x, y, z;
        if (p.x0 !== undefined) {
          x = p.x0 + p.vx * tau; z = p.z0 + p.vz * tau;
        } else {
          const r = p.r0 + p.vr * tau;
          x = CX + Math.cos(p.ang) * r; z = CZ + Math.sin(p.ang) * r;
        }
        y = p.y0 + p.vy * tau - 0.5 * G * tau * tau;
        arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
      }
      sys.attr.needsUpdate = true;
      sys.pts.material.opacity = sys.baseOpacity + 0.08 * night;
    }

    // mist: slow drifting/hovering soft puffs over the outer pool
    for (let i = 0; i < mist.length; i++) {
      const m = mist[i];
      const a = m.a + Math.sin(t * m.sp + m.phase * 6.28) * 0.3;
      const r = m.r + Math.cos(t * m.sp * 0.7 + m.phase * 4.0) * 0.55;
      const y = m.baseY + Math.sin(t * m.sp * 1.3 + m.phase * 9.0) * 0.38 + ((t * m.drift + m.phase) % 1) * 0.7;
      mistArr[i * 3] = CX + Math.cos(a) * r; mistArr[i * 3 + 1] = y; mistArr[i * 3 + 2] = CZ + Math.sin(a) * r;
    }
    mistSys.attr.needsUpdate = true;
    mistSys.pts.material.opacity = 0.07 + 0.05 * night;

    // night glow + lights (light show tints / pulses them; level 0 restores the exact base colours)
    if (sw > 0.001) {
      const tint = show.tint, tint2 = show.tint2 || show.tint;
      glowMat.color.copy(BASE_GLOW).lerp(tint, sw);
      glowMat.opacity = night * (0.55 + sw * (0.28 + 0.32 * sbeat));
      lightUnder.color.copy(BASE_UNDER).lerp(tint, sw);
      lightCrown.color.copy(BASE_CROWN).lerp(tint2, sw);
      const uI = 34 * night * (1 + sw * (0.55 + 0.75 * sbeat));
      const cI = 16 * night * (1 + sw * (0.45 + 0.65 * sbeat));
      lightUnder.intensity = uI;
      lightCrown.intensity = cI;
    } else {
      glowMat.color.copy(BASE_GLOW);
      glowMat.opacity = night * 0.55;
      lightUnder.color.copy(BASE_UNDER); lightCrown.color.copy(BASE_CROWN);
      const uI = 34 * night, cI = 16 * night;
      lightUnder.intensity = uI;
      lightCrown.intensity = cI;
    }
  }

  // initial placement so the fountain is already populated on the first rendered frame
  update(0, 0, 0);

  return {
    group, jet, core, spill1, spill2, rippleOuter: ripOuter, rippleMid: ripMid,
    points: [plumeSys.pts, arcSys.pts, mistSys.pts],
    lights: { under: lightUnder, crown: lightCrown },
    particleCount: plume.length + arcs.length + MIST_N,
    arcCount: arcDefs.length,
    bounds: {
      x: [CX - FOUNTAIN.outerR, CX + FOUNTAIN.outerR], z: [CZ - FOUNTAIN.outerR, CZ + FOUNTAIN.outerR],
      jetTopY: +(JET_BASE + JET_H * 1.07).toFixed(2),
    },
    update,
    // debug snapshot (positions + shader/ripple state) for automated verification
    sample() {
      return {
        plume: Array.from(plumeSys.arr),
        arcs: Array.from(arcSys.arr),
        mist: Array.from(mistArr),
        jetScaleY: +jet.scale.y.toFixed(4),
        jetOpacity: +jet.material.uniforms.uOpacity.value.toFixed(3),
        rippleTime: rippleMats.map((m) => +m.uniforms.uTime.value.toFixed(3)),
        ripples: [
          { name: 'fountain-ripple-outer', opacity: +ripOuterMat.uniforms.uOpacity.value.toFixed(3), y: +ripOuter.position.y.toFixed(3) },
          { name: 'fountain-ripple-mid', opacity: +ripMidMat.uniforms.uOpacity.value.toFixed(3), y: +ripMid.position.y.toFixed(3) },
        ],
        glowOpacity: +glowMat.opacity.toFixed(3),
        glowColor: '#' + glowMat.color.getHexString(),
        lightIntensity: [+lightUnder.intensity.toFixed(2), +lightCrown.intensity.toFixed(2)],
        lightColors: ['#' + lightUnder.color.getHexString(), '#' + lightCrown.color.getHexString()],
        showLevel: +(waterMats[0] ? waterMats[0].uniforms.uShow.value : 0).toFixed(3),
        showTint: waterMats[0] ? '#' + waterMats[0].uniforms.uTint.value.getHexString() : null,
      };
    },
  };
}
