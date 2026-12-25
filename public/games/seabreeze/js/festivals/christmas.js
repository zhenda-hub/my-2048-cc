import * as THREE from '../../../vendor/three/three.module.js';
import { rng } from '../textures.js';

function light(zenith, horizon, fog, sun, hemiSky, hemiGnd) {
  return Object.fromEntries(Object.entries({ zenith, horizon, fog, sun, hemiSky, hemiGnd })
    .map(([key, hex]) => [key, new THREE.Color(hex)]));
}
export const palette = {
  dusk: light(0x554da0, 0xffbdd8, 0xdebdd9, 0xffe4e1, 0xbcd8ff, 0xadaaef),
  night: light(0x151744, 0x496491, 0x303858, 0xb9daff, 0x677fd0, 0x544476),
  noon: light(0x4296d3, 0xe1fcff, 0xd6eef9, 0xfffaf1, 0xd9f4ff, 0xbad2f5),
};
export const hud = {
  navy: '#103b35', 'navy-2': '#8f243e', panel: 'rgba(8, 55, 48, .93)',
  line: 'rgba(255, 219, 142, .58)', coral: '#b52342', mustard: '#ffdc84', cream: '#fff9ea',
};

// Use the same shoreline and wave functions as the water. Keep the original texture
// detail but remove both the warm map tint and the terrain's yellow vertex colours.
export function sand(material, waterGLSL, time) {
  material.customProgramCacheKey = () => 'snow-shore-v1';
  material.onBeforeCompile = shader => {
    shader.uniforms.uCoastTime = time;
    shader.vertexShader = 'varying vec3 vSand;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSand = (modelMatrix * vec4(position, 1.)).xyz;');
    shader.fragmentShader = 'varying vec3 vSand; uniform float uCoastTime;\n' + waterGLSL + '\n' +
      shader.fragmentShader.replace('#include <color_fragment>', /* glsl */`
        #include <color_fragment>
        if (vSand.y >= 0.0) {
          float inland = coastI(vSand.x, vSand.z);
          float sea = waveHeight(vSand.xz, uCoastTime, smoothstep(0., 26., -inland))
                      - 6. * smoothstep(0., 24., inland);
          float dry = smoothstep(0., .018, vSand.y - sea);
          float grain = .43 + .57 * sampledDiffuseColor.r;
          float drift = .94 + .06 * sin(vSand.x * .85 + sin(vSand.z * 1.2) + vSand.z * 1.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.63, .81, .98) * grain * drift, dry);
        }
      `);
  };
}

const TAU = Math.PI * 2;
const pine = 0x086248, ruby = 0xca123b, gold = 0xffbc3d, frost = 0xe5f5ff;
function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, r = i % 2 ? 0.45 : 1;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 1 });
}

function decorations(group, own) {
  const matte = own(new THREE.MeshStandardMaterial({ roughness: 0.74 }));
  const glow = own(new THREE.MeshBasicMaterial({ toneMapped: false }));
  const batches = [];
  // One instanced draw per shape. Transforms and individual colours are baked once.
  function batch(name, geometry, material = matte) {
    own(geometry);
    const parts = [];
    batches.push(() => {
      const mesh = own(new THREE.InstancedMesh(geometry, material, parts.length));
      mesh.name = name;
      parts.forEach(({ matrix, color }, i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color); });
      group.add(mesh);
    });
    return (hex, x, y, z, w, h = w, d = w, rz = 0, ry = 0) => {
      const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz, 'YXZ'));
      matrix.scale(new THREE.Vector3(w, h, d)).setPosition(x, y, z);
      parts.push({ matrix, color: new THREE.Color(hex) });
    };
  }
  const box = batch('presents', new THREE.BoxGeometry());
  const fir = batch('firs', new THREE.ConeGeometry(1, 1, 12));
  const gem = batch('baubles', new THREE.IcosahedronGeometry(1, 0));
  const bulb = batch('lanterns', new THREE.SphereGeometry(1, 7, 5), glow);
  const star = batch('stars', starShape(), glow);
  const ring = batch('wreaths', new THREE.TorusGeometry(1, 0.24, 7, 24));
  const ribbon = batch('bows', new THREE.ConeGeometry(1, 1, 6));
  function bow(x, y, z, s) {
    for (const side of [-1, 1]) {
      ribbon(ruby, x + side * s * 0.45, y, z, s * 0.52, s, s * 0.28, side * 1.34);
      box(ruby, x + side * s * 0.34, y - s * 0.65, z, s * 0.34, s * 1.34, 0.12, side * 0.4);
    }
    gem(gold, x, y, z + 0.1, 0.31 * s);
  }
  function tree(x, z, base, scale) {
    box(0x613e32, x, base + 0.55, z, 0.36, 1.1, 0.36);
    for (let i = 0; i < 4; i++) {
      const r = (1.85 - i * 0.34) * scale, h = 2.48 * scale, y = base + (1.95 + i * 1.28) * scale;
      fir(i % 2 ? pine : 0x064739, x, y, z, r, h, r);
      fir(frost, x, y + 0.21 * h, z, r * 0.71, h * 0.7, r * 0.71);
      for (let j = 0; j < 18; j++) {
        const a = TAU * j / 18 + i * 0.42, t = 0.13 + 0.065 * Math.sin(a * 3);
        const bx = x + Math.sin(a) * r * (1 - t), bz = z + Math.cos(a) * r * (1 - t);
        bulb([gold, ruby, 0xfff3bf][j % 3], bx, y + h * (t - 0.5), bz, 0.115 * scale);
      }
    }
    star(0xffcc39, x, base + 7.42 * scale, z, 0.61 * scale);
  }
  for (const side of [-1, 1]) {
    const x = 9.5 * side;
    ring(pine, x, 7.95, 105.66, 1.37);
    for (let i = 0; i < 32; i++) {
      const a = i * TAU / 32, px = x + 1.37 * Math.cos(a), py = 7.95 + 1.37 * Math.sin(a);
      gem(i % 2 ? pine : 0x138557, px, py, 105.8, 0.4);
      bulb(i % 3 ? gold : ruby, px, py, 106.14, i % 3 ? 0.085 : 0.19);
    }
    bow(x, 6.66, 106.29, 1.02);
    // Snow and gifts sit on the existing planter rims, clear of the walkable aisle.
    const tx = side * 14.6;
    box(frost, tx, 1.37, 107.5, 1.74, 0.28, 5.12);
    tree(tx, 106.6, 1.51, 1.22);
    for (let i = 0; i < 2; i++) {
      const px = tx + (i ? 0.38 : -0.38), z = 109.32 - 0.27 * i, h = 0.7 + 0.32 * i;
      box(i ? pine : ruby, px, 1.51 + h / 2, z, 0.73, h, 0.8);
      box(gold, px, 1.51 + h / 2, z, 0.14, h + 0.02, 0.82);
      box(gold, px, 1.51 + h * 0.78, z, 0.75, 0.12, 0.82);
      bow(px, 1.59 + h, z, 0.24);
    }
  }
  // Evergreen swags above the entrance and a trail of stars down Main Street.
  for (let i = -32; i <= 32; i++) {
    const x = i * 0.29, y = 10.92 - 1.55 * Math.abs(Math.sin(x / 9.28 * Math.PI));
    gem(pine, x, y, 105.6, 0.33);
    bulb(i % 4 ? gold : ruby, x, y - 0.12, 105.86, i % 4 ? 0.1 : 0.19);
  }
  for (const x of [-4.64, 0, 4.64]) {
    const y = x === 0 ? 10.9 : 9.37;
    box(gold, x, y - 0.46, 106, 0.045, 0.92, 0.045);
    bow(x, y, 106.1, 0.76);
    star(gold, x, y - 1.23, 105.99, 0.55);
  }
  for (let z = 92; z >= 8; z -= 12) {
    box(gold, 0, 4.64, z, 0.04, 0.18, 0.04);
    star(gold, 0, 4.22, z, 0.43);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 24; j++) {
        const a = j * 0.85;
        bulb(j % 3 ? gold : ruby, side * 7.9 + 0.17 * Math.cos(a), 1.5 + j * 0.13, z + 0.17 * Math.sin(a), 0.092);
      }
    }
  }
  batches.forEach(build => build());
  return glow;
}

// Original 16-bar, 3/4 winter waltz at 120 bpm. Bell melody, pizzicato bass,
// offbeat strings and a sleigh-bell shimmer. Wrap release tails into the first bar.
export function music(ctx) {
  const rate = 22050, buffer = ctx.createBuffer(1, 24 * rate, rate);
  const pcm = buffer.getChannelData(0);
  const score = [
    // bass, upper chord, six eighth-note slots (0 = let ring)
    [43, [59, 62, 66], [71, 74, 79, 0, 78, 74]],
    [40, [59, 64, 67], [76, 0, 71, 0, 67, 71]],
    [36, [55, 60, 64], [69, 72, 76, 79, 0, 76]],
    [38, [57, 62, 66], [74, 0, 0, 0, 69, 72]],
    [47, [59, 62, 66], [71, 74, 78, 0, 81, 78]],
    [40, [55, 59, 64], [79, 0, 76, 74, 71, 0]],
    [45, [57, 60, 64], [72, 0, 71, 69, 76, 72]],
    [38, [57, 60, 66], [74, 0, 0, 69, 0, 74]],
    [36, [55, 60, 64], [79, 0, 84, 83, 79, 76]],
    [47, [59, 62, 67], [74, 79, 83, 0, 81, 79]],
    [45, [57, 60, 64], [76, 0, 81, 79, 76, 72]],
    [38, [57, 62, 66], [78, 0, 0, 74, 69, 0]],
    [43, [59, 62, 67], [71, 74, 79, 0, 83, 79]],
    [36, [55, 60, 64], [76, 0, 72, 76, 79, 0]],
    [38, [57, 60, 66], [78, 74, 69, 72, 71, 69]],
    [43, [55, 59, 62], [67, 0, 0, 0, 62, 66]],
  ];
  // Reuse note samples within this render only. The pack retains no PCM after unload.
  const notes = new Map();
  function note(start, pitch, voice, level) {
    const key = voice * 128 + pitch;
    let samples = notes.get(key);
    if (!samples) {
      const freq = 440 * 2 ** ((pitch - 69) / 12);
      const duration = [1.35, 0.85, 0.47, 0.19][voice];
      samples = new Float32Array(Math.round(duration * rate));
      for (let i = 0; i < samples.length; i++) {
        const t = i / rate, a = t * freq * TAU;
        const envelope = Math.min(1, t / (voice === 2 ? 0.04 : 0.006)) * Math.exp(-6 * t / duration);
        let v;
        if (voice === 0) v = Math.sin(a) + Math.exp(-10 * t) * (0.34 * Math.sin(a * 2.01) + 0.18 * Math.sin(a * 4.13));
        if (voice === 1) v = Math.sin(a) + 0.38 * Math.sin(2 * a) + 0.18 * Math.sin(3 * a);
        if (voice === 2) v = Math.sin(a) + 0.65 * Math.sin(a * 1.006) + 0.28 * Math.sin(2 * a);
        if (voice === 3) v = Math.sin(a + 2 * Math.sin(0.36 * a)) + Math.sin(1.73 * a) + Math.sin(2.23 * a);
        samples[i] = envelope * v;
      }
      notes.set(key, samples);
    }
    const offset = Math.round(start * rate);
    const gain = 1.07 * level; // calibrated against jump / landing on the sfx bus
    for (let i = 0; i < samples.length; i++) pcm[(offset + i) % pcm.length] += gain * samples[i];
  }
  score.forEach(([bass, chord, melody], bar) => {
    const t = bar * 1.5;
    note(t, bass, 1, 0.27);
    chord.forEach(p => { note(t + 0.5, p, 2, 0.083); note(t + 1, p, 2, 0.067); });
    melody.forEach((p, j) => {
      if (p) note(t + j / 4, p, 0, j % 2 ? 0.21 : 0.29);
      if (j % 2 === 0 || j === 5) note(t + j / 4, j === 5 ? 102 : 100, 3, j === 0 ? 0.031 : 0.017);
    });
  });
  return buffer;
}

export function install({ group, own, isTouch }) {
  group.name = 'festival:christmas';
  const lights = decorations(group, own);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const count = isTouch ? 240 : 600, random = rng(1225);
  const geo = own(new THREE.BufferGeometry());
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  for (let i = 0; i < count; i++) positions.setXYZ(i, random() * 30 - 15, random() * 17 - 7, random() * 30 - 15);
  geo.setAttribute('position', positions);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const c = canvas.getContext('2d');
  const dot = c.createRadialGradient(16, 16, 1, 16, 16, 16);
  dot.addColorStop(0, '#fff'); dot.addColorStop(0.52, '#ffffffdc'); dot.addColorStop(1, '#ffffff00');
  c.fillStyle = dot; c.fillRect(0, 0, 32, 32);
  const mat = own(new THREE.PointsMaterial({ map: own(new THREE.CanvasTexture(canvas)), size: 0.113,
    transparent: true, depthWrite: false, opacity: 0.84, toneMapped: false }));
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nif (-mvPosition.z < 1.8 || position.y < 0.1) gl_Position = vec4(2.,2.,2.,1.);');
  };
  const snow = new THREE.Points(geo, mat);
  snow.name = 'flurries'; snow.frustumCulled = false;
  group.add(snow);
  return {
    update(dt, camera, night, noon, dive) {
      lights.color.setScalar(1.12 + 1.9 * night - 0.14 * noon);
      snow.visible = !reduce.matches && dive < 0.05 && camera.y > 0;
      if (!snow.visible) return;
      // Wrap in world space around the camera. Moving forward passes through the flakes.
      const wrap = (v, min, size) => v - Math.floor((v - min) / size) * size;
      for (let i = 0; i < count; i++) {
        positions.setXYZ(i, wrap(positions.getX(i) + dt * 0.53, camera.x - 15, 30),
          wrap(positions.getY(i) - dt * (1 + i % 7 * 0.13), Math.max(0, camera.y - 7), 17),
          wrap(positions.getZ(i), camera.z - 15, 30));
      }
      positions.needsUpdate = true;
    },
  };
}
