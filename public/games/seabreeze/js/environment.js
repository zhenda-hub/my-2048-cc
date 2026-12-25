// Sky dome shader, ocean shader, terrain meshes, sun/hemisphere lights and day-night blend.
import * as THREE from '../../vendor/three/three.module.js';
import { shoreX, natH } from './world.js';

export function createEnvironment(scene, renderer, T) {
  const TAU_ = Math.PI * 2;
  const shared = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uNoon: { value: 0 },
    uNoonDir: { value: new THREE.Vector3(-0.18, 0.92, 0.34).normalize() },
    uSunDir: { value: new THREE.Vector3(-0.72, 0.36, 0.44).normalize() },
    uMoonDir: { value: new THREE.Vector3(0.35, 0.62, 0.45).normalize() },
    uFogColor: { value: new THREE.Color('#e6a57a') },
    uFogDensity: { value: 0.0026 },
  };

  // ---------------- Sky dome ----------------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ...shared, uPalette: { value: false },
      uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() } },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vDir;
      uniform float uTime, uNight, uNoon;
      uniform bool uPalette;
      uniform vec3 uZenith, uHorizon;
      uniform vec3 uSunDir, uMoonDir, uNoonDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03 + vec2(17.3, 9.1); a *= 0.5; } return s; }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        // golden hour
        vec3 zenG = vec3(0.055, 0.17, 0.46), horG = vec3(0.98, 0.56, 0.32), sunG = vec3(1.0, 0.80, 0.48);
        // night
        vec3 zenN = vec3(0.004, 0.010, 0.032), horN = vec3(0.028, 0.05, 0.12), sunN = vec3(0.55, 0.66, 0.95);
        float n = uNight, z = uNoon * (1.0 - n);
        // noon: deep blue zenith, pale horizon, white sun
        vec3 zen = mix(mix(zenG, vec3(0.045, 0.25, 0.72), z), zenN, n);
        vec3 hor = mix(mix(horG, vec3(0.60, 0.80, 0.95), z), horN, n);
        if (uPalette) { zen = uZenith; hor = uHorizon; }
        vec3 sunC = mix(mix(sunG, vec3(1.0, 0.97, 0.90), z), sunN, n);
        vec3 sunDir = normalize(mix(mix(uSunDir, uNoonDir, z), uMoonDir, n));
        float up = clamp(h, 0.0, 1.0);
        vec3 col = mix(hor, zen, pow(up, 0.42));
        // warm band hugging the horizon on the sun side
        float sd = max(dot(d, sunDir), 0.0);
        float band = pow(1.0 - up, 5.0) * (0.35 + 0.65 * pow(sd, 3.0));
        col = mix(col, mix(vec3(1.0, 0.52, 0.26), sunC, 0.5), band * (1.0 - n) * (1.0 - z * 0.85) * 0.75);
        // sun / moon disc + glow. The moon is a crescent at night: two-circle phase mask in the moon's tangent
        // plane (outer circle = old round disc, dark "bite" circle shifted to the anti-sun side so the lit limb
        // faces where the sun sits below the horizon). Phase ramps in with uNight so the setting sun stays round.
        float discFull = smoothstep(0.99935, 0.99975, dot(d, sunDir));
        float phaseK = smoothstep(0.30, 0.80, n);
        float disc = discFull;
        if (phaseK > 0.0) {
          vec3 mAx = normalize(sunDir);
          vec3 mRt = normalize(cross(vec3(0.0, 1.0, 0.0), mAx));
          vec3 mUp = cross(mAx, mRt);
          vec2 p = vec2(dot(d, mRt), dot(d, mUp));             // tangent-plane offset ≈ sin(angle from centre)
          float R = 0.030;                                     // 1.72° half-brightness radius = old round disc
          float E = 0.0068;                                    // soft edge = old 0.78° smoothstep width
          vec3 lDir = normalize(vec3(uSunDir.x, -abs(uSunDir.y), uSunDir.z));   // sun, below the horizon at night
          vec2 lTan = vec2(dot(lDir, mRt), dot(lDir, mUp));
          lTan /= max(length(lTan), 1e-4);
          vec2 biteC = -lTan * (0.46 * R);                     // 0.46R offset → ~29% geometric / ~43% measured lit area
          float inDisc = 1.0 - smoothstep(-E, E, length(p) - R);
          float outBite = smoothstep(-E, E, length(p - biteC) - R);
          disc = mix(discFull, inDisc * outBite, phaseK);      // inside outer disc AND outside the bite circle
        }
        float glow = pow(sd, mix(90.0, 30.0, n)) * mix(0.9, 0.35, n) * (1.0 - z * 0.45);
        float halo = pow(sd, 8.0) * mix(0.28, 0.10, n) * (1.0 - z * 0.5);
        col += sunC * (disc * mix(mix(9.0, 5.0, n), 16.0, z) + glow + halo);
        // clouds
        if (h > 0.0) {
          vec2 cp = d.xz / (d.y + 0.18) * 1.15 + vec2(uTime * 0.006, uTime * 0.002);
          float c = fbm(cp * 1.3);
          float c2 = fbm(cp * 3.1 + 4.0);
          float cov = smoothstep(0.50, 0.78, c * 0.72 + c2 * 0.36);
          float lit = smoothstep(0.35, 0.8, c2 + pow(sd, 2.0) * 0.5);
          vec3 cloudDay = mix(vec3(0.95, 0.55, 0.42), vec3(1.0, 0.86, 0.68), lit);
          cloudDay = mix(cloudDay, mix(vec3(0.80, 0.86, 0.94), vec3(1.0, 1.0, 1.0), lit), z);
          vec3 cloudNight = mix(vec3(0.03, 0.04, 0.075), vec3(0.12, 0.15, 0.25), lit);
          vec3 cc = mix(cloudDay, cloudNight, n);
          col = mix(col, cc, cov * smoothstep(0.0, 0.16, h) * 0.86);
        }
        // (stars are a separate Points field added below — the old in-shader grid hash looked like a lattice)
        // below horizon: hazy sea colour
        vec3 seaHaze = mix(mix(vec3(0.42, 0.36, 0.32), vec3(0.52, 0.66, 0.80), z), vec3(0.015, 0.025, 0.05), n);
        if (h < 0.0) col = mix(col, seaHaze, clamp(-h * 9.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(780, 32, 20), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10; sky.name = 'sky';
  scene.add(sky);

  // ---------------- Star field (night only, one additive Points draw call) ----------------
  // Replaces the old in-shader `floor(dir.xz/(dir.y+0.35)*190)` lattice, which produced visible grid rows of
  // square stars. Real seeded PRNG: uniform-area points on the upper hemisphere, magnitude power law, colour
  // temperature palette, a tilted Milky Way band (dense small stars + soft glow blobs), per-star twinkle in
  // the vertex shader (no per-frame CPU work), moon-proximity + horizon extinction in the shader.
  const starUniforms = {
    uTime: shared.uTime, uNight: shared.uNight, uMoonDir: shared.uMoonDir,
    uPixelRatio: { value: 1 },
  };
  const starInfo = { main: 1150, milky: 0, glow: 0, total: 0, moonMask: [0.992, 0.9985] };
  let stars;
  {
    const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const rnd = mulberry32(0x5ea2b7e);
    const gauss = () => { let u = 0; do { u = rnd(); } while (u < 1e-7); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU_ * rnd()); };
    const R = 640;   // inside the 780 sky dome, well inside camera far=1500
    const pos = [], col = [], size = [], bright = [], phase = [], speed = [], type = [];
    const push = (d, c, s, b, sp, ty) => {
      pos.push(d[0] * R, d[1] * R, d[2] * R);
      col.push(c[0], c[1], c[2]);
      size.push(s); bright.push(b); phase.push(rnd() * TAU_); speed.push(sp); type.push(ty);
    };
    // Colour-temperature palette (weights sum 1): blue-white / cool white / white / warm yellow / orange / red-orange
    const PAL = [
      [[0.72, 0.82, 1.00], 0.16], [[0.86, 0.91, 1.00], 0.20], [[1.00, 0.96, 0.88], 0.26],
      [[1.00, 0.87, 0.68], 0.22], [[1.00, 0.74, 0.52], 0.12], [[1.00, 0.58, 0.42], 0.04],
    ];
    const pickCol = (cool = false) => {
      let u = rnd();
      if (cool) u *= 0.62;   // Milky Way leans cool white/blue
      for (const [c, w] of PAL) { if (u < w) return c; u -= w; }
      return PAL[0][0];
    };
    const tint = (c, jit = 0.06) => [c[0] + (rnd() - 0.5) * jit, c[1] + (rnd() - 0.5) * jit, c[2] + (rnd() - 0.5) * jit];
    // 1) Main field: equal-area sampling on the upper hemisphere (y uniform in cos(elevation) → no pole clustering)
    for (let i = 0; i < starInfo.main; i++) {
      const y = 0.004 + rnd() * 0.996, r = Math.sqrt(Math.max(0, 1 - y * y)), a = rnd() * TAU_;
      const m = Math.pow(rnd(), 2.7);                         // magnitude: lots of faint, few bright
      let b = 0.42 + 1.5 * m, s = 1.7 + 2.3 * Math.pow(m, 1.25);
      if (rnd() < 0.035) { b *= 1.45 + 0.6 * rnd(); s += 2.2 + 3.2 * rnd(); }   // rare bright stars (bigger halo)
      push([r * Math.cos(a), y, r * Math.sin(a)], tint(pickCol()), s, b, 0.55 + 2.1 * rnd(), 0);
    }
    // 2) Milky Way: a tilted great circle with gaussian spread + slow clumping along the band
    const mn = new THREE.Vector3(0.42, 0.55, 0.72).normalize();
    const bu = new THREE.Vector3().crossVectors(mn, new THREE.Vector3(0, 1, 0)).normalize();
    const bv = new THREE.Vector3().crossVectors(mn, bu).normalize();
    const bandDir = (phi, off) => {
      const co = Math.cos(off), so = Math.sin(off), cp = Math.cos(phi), sp2 = Math.sin(phi);
      return [ (bu.x * cp + bv.x * sp2) * co + mn.x * so, (bu.y * cp + bv.y * sp2) * co + mn.y * so, (bu.z * cp + bv.z * sp2) * co + mn.z * so ];
    };
    let guard = 0;
    while (starInfo.milky < 1500 && guard++ < 20000) {
      const phi = rnd() * TAU_, off = gauss() * 0.075;
      const d = bandDir(phi, off);
      if (d[1] < 0.01) continue;
      const clump = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(phi * 2.3 + 0.7)) * (0.6 + 0.4 * Math.sin(phi * 5.1 + 2.0));
      if (rnd() > clump) continue;
      const fall = Math.exp(-(off * off) / (2 * 0.075 * 0.075));
      const b = (0.28 + 0.70 * Math.pow(rnd(), 1.8)) * (0.5 + 0.5 * fall);
      const s = 1.5 + 1.5 * Math.pow(rnd(), 1.5);
      push(d, tint(pickCol(true), 0.05), s, b, 0.4 + 1.4 * rnd(), 0);
      starInfo.milky++;
    }
    while (starInfo.glow < 420 && guard++ < 26000) {
      const phi = rnd() * TAU_, off = gauss() * 0.11;
      const d = bandDir(phi, off);
      if (d[1] < 0.01) continue;
      const clump = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(phi * 2.3 + 0.7));
      if (rnd() > clump) continue;
      // many large, very faint soft blobs overlap into a continuous haze (no discrete blue balls)
      push(d, [0.72, 0.75, 0.88], 34 + 36 * rnd(), 0.018 + 0.02 * rnd(), 0.0, 1);
      starInfo.glow++;
    }
    starInfo.total = starInfo.main + starInfo.milky + starInfo.glow;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
    geo.setAttribute('aBright', new THREE.Float32BufferAttribute(bright, 1));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
    geo.setAttribute('aSpeed', new THREE.Float32BufferAttribute(speed, 1));
    geo.setAttribute('aType', new THREE.Float32BufferAttribute(type, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), R * 1.02);
    const mat = new THREE.ShaderMaterial({
      uniforms: starUniforms,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: /* glsl */`
        attribute vec3 aColor;
        attribute float aSize, aBright, aPhase, aSpeed, aType;
        uniform float uTime, uNight, uPixelRatio;
        uniform vec3 uMoonDir;
        varying vec3 vColor;
        varying float vAlpha, vType;
        // same cloud field as the sky shader (first 3 octaves, rescaled) so stars sit *behind* night clouds
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
        float fbm3(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * noise(p); p = p*2.03 + vec2(17.3, 9.1); a *= 0.5; } return s * 1.11; }
        void main() {
          vec3 dir = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.76 + 0.24 * sin(uTime * aSpeed + aPhase);            // gentle twinkle, CPU-free
          float md = dot(dir, uMoonDir);
          float moonFade = 1.0 - smoothstep(0.992, 0.9985, md);              // keep the moon disc / halo clear
          float hFade = smoothstep(-0.005, 0.14, dir.y);                     // atmospheric extinction near horizon
          float cloudDim = 1.0;
          if (dir.y > 0.0) {
            vec2 cp = dir.xz / (dir.y + 0.18) * 1.15 + vec2(uTime * 0.006, uTime * 0.002);
            float cov = smoothstep(0.50, 0.78, fbm3(cp * 1.3) * 0.72 + fbm3(cp * 3.1 + 4.0) * 0.36);
            cloudDim = 1.0 - cov * smoothstep(0.0, 0.16, dir.y) * 0.9;
          }
          float vis = smoothstep(0.02, 0.75, uNight) * moonFade * hFade * cloudDim;
          vAlpha = aBright * vis * mix(tw, 1.0, aType);
          vColor = aColor;
          vType = aType;
          gl_PointSize = min(max(aSize * uPixelRatio, 1.5), 110.0);
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        varying vec3 vColor;
        varying float vAlpha, vType;
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0;
          float r2 = dot(q, q);
          if (r2 > 1.0) discard;
          float halo = exp(-r2 * 3.4);
          float core = smoothstep(0.62, 0.16, sqrt(r2));     // flat-topped core: survives 2-3 px point sizes
          float starA = core + halo * 0.16 * (1.0 - r2);
          float blobA = halo * halo * 0.5;
          float a = mix(starA, blobA, vType) * vAlpha;
          if (a < 0.001) discard;
          gl_FragColor = vec4(vColor * a, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    stars = new THREE.Points(geo, mat);
    stars.name = 'stars'; stars.frustumCulled = false; stars.renderOrder = -8; stars.visible = false;
    scene.add(stars);
  }

  // ---------------- Ocean ----------------
  const waterGLSL = /* glsl */`
      // Three-sided sea (east + north + south; west stays mainland) — must match world.js shoreX / northShore / southShore / coastI.
      float shoreX(float z){ return 104.0 + 3.0*sin(z*0.06) + 1.5*sin(z*0.17+0.8); }
      float northShore(float x){ return -121.0 - 2.5*sin(x*0.045) - 1.2*sin(x*0.11+0.4); }
      float southShore(float x){ return 138.0 + 2.5*sin(x*0.04+1.3) + 1.2*sin(x*0.1); }
      float coastI(float x, float z){
        float push = 6.0 * max(0.0, -142.0 - x);
        return min(shoreX(z) - x, min(z - northShore(x) + push, southShore(x) - z + push));
      }
      float waveHeight(vec2 p, float t, float off) {
        float w1 = sin(p.x*0.11 + p.y*0.05 + t*1.1) * 0.34;
        float w2 = sin(p.x*0.23 - p.y*0.19 + t*1.7) * 0.16;
        float w3 = sin(p.y*0.41 + p.x*0.07 + t*2.3) * 0.07;
        return (w1 + w2 + w3) * (0.18 + 0.82*off);
      }`;
  const oceanMat = new THREE.ShaderMaterial({
    // transparent water (Plan A: original shader + transparency only): the sheet is blended over the opaque seabed /
    // reef / fish / swimmer (drawn in the opaque pass before it); depthWrite is off so everything below stays visible.
    transparent: true, depthWrite: false,
    uniforms: { ...shared, uDeep: { value: new THREE.Color('#0a2d4d') }, uShallow: { value: new THREE.Color('#1c9a9a') } },
    vertexShader: /* glsl */`
      uniform float uTime, uNight;
      varying vec3 vWorld; varying vec3 vNormalW; varying float vShore; varying float vDepth;
      ${waterGLSL}
      void main() {
        vec3 p = position; // plane is XY, rotated to XZ in geometry
        vec4 wp = modelMatrix * vec4(p, 1.0);
        float i = coastI(wp.x, wp.z);          // + inland, − out at sea
        float off = smoothstep(0.0, 26.0, -i);
        float t = uTime;
        float wy = waveHeight(wp.xz, t, off);
        // sink the sheet under the land (smooth 24 m inland ramp) so it never pokes through park ground / sand
        wp.y += wy - 6.0 * smoothstep(0.0, 24.0, i);
        // analytic-ish normal from wave derivatives
        float dx = (cos(wp.x*0.11 + wp.z*0.05 + t*1.1)*0.34*0.11 + cos(wp.x*0.23 - wp.z*0.19 + t*1.7)*0.16*0.23 + cos(wp.z*0.41 + wp.x*0.07 + t*2.3)*0.07*0.07) * (0.18 + 0.82*off);
        float dz = (cos(wp.x*0.11 + wp.z*0.05 + t*1.1)*0.34*0.05 - cos(wp.x*0.23 - wp.z*0.19 + t*1.7)*0.16*0.19 + cos(wp.z*0.41 + wp.x*0.07 + t*2.3)*0.07*0.41) * (0.18 + 0.82*off);
        vNormalW = normalize(vec3(-dx, 1.0, -dz));
        vWorld = wp.xyz;
        vShore = shoreX(wp.z);
        vDepth = max(0.0, -i);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vWorld; varying vec3 vNormalW; varying float vShore; varying float vDepth;
      uniform float uTime, uNight, uNoon, uFogDensity;
      uniform vec3 uSunDir, uMoonDir, uNoonDir, uFogColor, uDeep, uShallow;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.07 + 3.1; a *= 0.5; } return s; }
      void main() {
        vec3 V = normalize(cameraPosition - vWorld);
        // fine ripple detail in the normal
        vec2 rp = vWorld.xz * 0.55 + vec2(uTime*0.35, uTime*0.22);
        float r1 = fbm(rp) - 0.5, r2 = fbm(rp*2.3 + 7.0) - 0.5;
        vec3 N = normalize(vNormalW + vec3(r1*0.35, 0.0, r2*0.35));
        float n = uNight, z = uNoon * (1.0 - n);
        vec3 sunDir = normalize(mix(mix(uSunDir, uNoonDir, z), uMoonDir, n));
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 R = reflect(-V, N);
        // reflected sky (cheap gradient)
        vec3 zen = mix(mix(vec3(0.10, 0.24, 0.55), vec3(0.06, 0.28, 0.74), z), vec3(0.006, 0.012, 0.035), n);
        vec3 hor = mix(mix(vec3(0.98, 0.58, 0.34), vec3(0.60, 0.80, 0.95), z), vec3(0.03, 0.05, 0.11), n);
        vec3 skyRef = mix(hor, zen, pow(clamp(R.y, 0.0, 1.0), 0.45));
        // water body colour by depth
        float deepK = smoothstep(1.0, 20.0, vDepth);
        vec3 body = mix(uShallow, uDeep, deepK) * mix(mix(1.0, 1.22, z), 0.22, n);
        body += vec3(0.0, 0.05, 0.05) * smoothstep(0.0, 6.0, vDepth);
        // sun glint
        vec3 H = normalize(sunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 260.0) * mix(14.0, 4.0, n);
        float spec2 = pow(max(dot(N, H), 0.0), 24.0) * 0.35;
        vec3 sunC = mix(mix(vec3(1.0, 0.78, 0.45), vec3(1.0, 0.97, 0.90), z), vec3(0.6, 0.7, 1.0), n);
        vec3 col = mix(body, skyRef, fres) + sunC * (spec + spec2);
        // shoreline foam: animated bands + noise, strongest in the first metres
        float foamBand = smoothstep(3.2, 0.15, vDepth + sin(vDepth*3.4 - uTime*1.9) * 0.55);
        float foamN = fbm(vWorld.xz * 1.4 + vec2(uTime*0.25, -uTime*0.18));
        float foam = clamp(foamBand * (0.45 + 0.75*foamN) + smoothstep(0.7, 0.0, vDepth) * 0.8, 0.0, 1.0);
        foam *= smoothstep(0.25, 0.55, foamN + 0.35*foamBand);
        vec3 foamCol = mix(vec3(1.0, 0.94, 0.86), vec3(0.35, 0.42, 0.6), n);
        col = mix(col, foamCol, foam * 0.92);
        // manual exponential fog to match scene.fog
        float dist = length(cameraPosition - vWorld);
        float f = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(f, 0.0, 1.0));
        // --- transparency (the only addition to the original shader): clear shallows (alpha 0.22 → 6.5 m deep 0.72,
        // still slightly see-through) by real water depth; Fresnel reflections, sun glints and foam turn (near) opaque
        // like real water; the waterline feathers out onto the sand.
        float wDepth = vDepth * 0.085;
        float alpha = mix(0.22, 0.72, smoothstep(0.15, 6.5, wDepth));
        alpha = max(alpha, fres * 0.96);
        alpha = max(alpha, clamp(spec * 0.04 + spec2 * 0.8, 0.0, 1.0) * 0.85);
        alpha = max(alpha, foam * 0.92);
        alpha *= smoothstep(0.0, 0.35, wDepth + 0.06);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // covers x in [-170, 450], z in [-435, 435]: the east, north and south seas around the peninsula
  const oceanGeo = new THREE.PlaneGeometry(620, 870, 170, 220);
  oceanGeo.rotateX(-Math.PI / 2);
  oceanGeo.translate(-170 + 310, 0, 0);
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.frustumCulled = false; ocean.name = 'ocean';
  ocean.receiveShadow = false;
  ocean.renderOrder = 1;          // after jellyfish / underwater translucents (0), before shore foam / wake / ripples
  scene.add(ocean);

  // ---------------- Terrain: grass inland + sand coast / sea floor on three sides ----------------
  {
    // sand colour ramp shared by all beach / seabed meshes: dry sand on land → wet sand at the waterline → teal depth
    const dry = new THREE.Color('#f0dcb0'), wet = new THREE.Color('#b99c74'), under = new THREE.Color('#7d8f84'), deep = new THREE.Color('#2c4a55');
    const tc = new THREE.Color();
    const sandColor = (h, x, z, cb, i) => {
      if (h >= 0) tc.copy(wet).lerp(dry, Math.min(1, h / 0.16));
      else tc.copy(under).lerp(deep, Math.min(1, -h / 4.5));
      const v = 0.9 + 0.1 * Math.sin(x * 0.31 + z * 0.17);
      cb[i * 3] = tc.r * v; cb[i * 3 + 1] = tc.g * v; cb[i * 3 + 2] = tc.b * v;
    };
    const sandMat = new THREE.MeshStandardMaterial({ map: T.sand, vertexColors: true, roughness: 0.93 });
    const addSand = (x0, x1, z0, z1, nx, nz, name) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
      g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
      const p = g.attributes.position, uv = g.attributes.uv, cb = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), h = natH(x, z);
        p.setY(i, h); uv.setXY(i, x / 6, z / 6);
        sandColor(h, x, z, cb, i);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cb, 3));
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, sandMat);
      mesh.receiveShadow = true; mesh.name = name;
      scene.add(mesh);
    };
    // 1) east beach + east seabed (x 50..340, z -200..200) — the original wide Jinwan beach, extended for the enlarged islands
    addSand(50, 340, -200, 200, 150, 140, 'terrain-beach');
    // 2) north shore strip (z -200..-108) and 3) south shore strip (z 124..200), x -160..50
    addSand(-160, 50, -200, -108, 70, 26, 'terrain-beach-north');
    addSand(-160, 50, 124, 200, 70, 22, 'terrain-beach-south');

    // inland grass: flat park plateau (y -0.02) where the park lives, natH-based (sunken under the sand strips) elsewhere
    const g = new THREE.PlaneGeometry(620, 680, 48, 54);
    g.rotateX(-Math.PI / 2); g.translate(-520 + 310, 0, 0); // x in [-520, 100], z in [-340, 340]
    const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const inPark = x <= 50 && z > -108 && z < 124 && x > -160;
      p.setY(i, inPark ? -0.02 : natH(x, z) - 0.25);
      uv.setXY(i, x / 9.5, z / 9.5);
      const v = 0.95 + 0.07 * Math.sin(x * 0.13 + z * 0.07) * Math.sin(z * 0.11);
      col[i * 3] = v; col[i * 3 + 1] = v; col[i * 3 + 2] = v * 0.92;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const grass = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: T.grass, vertexColors: true, roughness: 0.96 }));
    grass.receiveShadow = true; grass.name = 'terrain-land';
    scene.add(grass);
  }

  // ---------------- Lights ----------------
  const hemi = new THREE.HemisphereLight(0x9ab8ff, 0xc98f62, 0.85);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xffe6cc, 0.16);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffd2a1, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 340;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  scene.add(sun); scene.add(sun.target);

  scene.fog = new THREE.FogExp2(0xe6a57a, shared.uFogDensity.value);

  // Environment map (PMREM of the golden-hour sky) for glass / metal reflections
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), skyMat);
    envScene.add(s2);
    const rt = pmrem.fromScene(envScene, 0.02);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.55;
    s2.geometry.dispose();
    pmrem.dispose();
  }

  const dayCol = { fog: new THREE.Color('#e6a57a'), sun: new THREE.Color('#ffd2a1'), hemiSky: new THREE.Color('#9ab8ff'), hemiGnd: new THREE.Color('#c98f62') };
  const nightCol = { fog: new THREE.Color('#121a30'), sun: new THREE.Color('#8ea6ff'), hemiSky: new THREE.Color('#2a3c6a'), hemiGnd: new THREE.Color('#1a1a26') };
  const noonCol = { fog: new THREE.Color('#bcd8ee'), sun: new THREE.Color('#fff6e6'), hemiSky: new THREE.Color('#bfe0ff'), hemiGnd: new THREE.Color('#d9c39a') };
  const _dc = new THREE.Color();
  const _sunPos = new THREE.Vector3(), _sd = new THREE.Vector3();
  let palette = null;
  function applyColors(night, z) {
    const dusk = palette?.dusk ?? dayCol, noon = palette?.noon ?? noonCol, dark = palette?.night ?? nightCol;
    const blend = (out, key) => out.copy(_dc.copy(dusk[key]).lerp(noon[key], z)).lerp(dark[key], night);
    blend(sun.color, 'sun');
    blend(hemi.color, 'hemiSky');
    blend(hemi.groundColor, 'hemiGnd');
    blend(shared.uFogColor.value, 'fog');
    scene.fog.color.copy(shared.uFogColor.value);
    if (palette) {
      blend(skyMat.uniforms.uZenith.value, 'zenith');
      blend(skyMat.uniforms.uHorizon.value, 'horizon');
    }
  }

  const env = {
    shared, waterGLSL, sky, ocean, sun, hemi, ambient, stars, starInfo,
    setPalette(next) {
      palette = next;
      skyMat.uniforms.uPalette.value = !!next;
      if (!next) {
        skyMat.uniforms.uZenith.value.set(0xffffff);
        skyMat.uniforms.uHorizon.value.set(0xffffff);
      }
      const night = shared.uNight.value;
      applyColors(night, shared.uNoon.value * (1 - night));
    },
    update(dt, focus, night, noon = 0) {
      const z = noon * (1 - night);
      shared.uTime.value += dt;
      shared.uNight.value = night;
      shared.uNoon.value = noon;
      _sd.copy(shared.uSunDir.value).lerp(shared.uNoonDir.value, z).lerp(shared.uMoonDir.value, night).normalize();
      // snap the shadow frustum to the player, texel-aligned enough to avoid shimmer
      const fx = Math.round(focus.x / 2) * 2, fz = Math.round(focus.z / 2) * 2, fy = Math.round(focus.y / 2) * 2;
      sun.target.position.set(fx, Math.max(0, fy) + 0.5, fz);
      sun.position.set(fx + _sd.x * 170, Math.max(0, fy) + 0.5 + _sd.y * 170, fz + _sd.z * 170);
      sun.target.updateMatrixWorld();
      // dusk -> noon (by z) -> night (by night)
      sun.intensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(3.5, 5.3, z), 0.32, night);
      applyColors(night, z);
      hemi.intensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.85, 0.98, z), 0.34, night);
      ambient.intensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.16, 0.2, z), 0.1, night);
      shared.uFogDensity.value = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.0024, 0.0015, z), 0.0042, night);
      scene.fog.density = shared.uFogDensity.value;
      sky.position.copy(focus).setY(0);
      // star field rides with the sky dome; pixel-scaled point sizes, hidden in daytime (no draw call)
      const pr = renderer.getPixelRatio();
      if (pr !== starUniforms.uPixelRatio.value) starUniforms.uPixelRatio.value = pr;
      stars.position.set(focus.x, 0, focus.z);
      stars.visible = night > 0.015;
      ocean.position.set(0, 0, 0);
    },
  };
  return env;
}
