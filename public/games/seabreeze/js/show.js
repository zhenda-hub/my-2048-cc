// Night light show: a 72 s looping choreography (120 BPM) that layers on top of the existing night lighting.
// Everything it touches is restored to the exact baseline when the show fades out (level -> 0), so switching
// back to dusk / noon leaves no leftover materials or light intensities.
//   - fountain water tint / glow / point lights      (driven through the `visual` object passed to fountain.update)
//   - ferris wheel rim lamps                          (additive Points parented to the rotating wheel group)
//   - beach stage beams, spotlights + light strip     (4 additive cones + 2 SpotLights + 1 Points strip)
//   - main street / park string-bulb chase            (additive Points over fx.bulbs, per-vertex colours)
//   - lighthouse beam boost                           (writes showLevel / beat / showColor onto rides.lighthouseBeam)
// Draw calls added: 1 (rim) + 1 (bulbs) + 4 (beams) + 1 (stage strip) = 7, plus 2 forward SpotLights only while active.
import * as THREE from '../../vendor/three/three.module.js';
import { natH } from './world.js';

export const SHOW = {
  period: 72,        // seconds per loop
  bpm: 120,
  beat: 0.5,         // seconds per beat (60 / bpm)
  autoDelay: 2.0,    // seconds of night before the automatic show starts
  fadeIn: 2.0,       // level smoothing rate
  stage: { x: 73, z: -62, ry: 0.15 },
};

const TAU = Math.PI * 2;

function radialTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(160,230,255,0.55)') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(0.3, mid); g.addColorStop(0.65, 'rgba(120,200,255,0.14)'); g.addColorStop(1, 'rgba(80,160,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createLightShow({ scene, fx, rides, onChange }) {
  // ---------------- state ----------------
  let want = false;          // show should be running (target)
  let manualHold = false;    // user switched it off during night → stays off until day/noon or a manual start
  let delayAcc = 0;          // seconds spent in night while the auto start delay counts down
  let level = 0;             // smoothed 0..1 show intensity
  let t = 0;                 // show clock (seconds, loops every SHOW.period)
  let beat = 0;              // beat pulse 0..1 (1 on the beat, decays)
  let autoArmed = true;      // auto start only fires once per night entry

  const visual = {
    level: 0, beat: 0,
    tint: new THREE.Color(0x9fe8ff), tint2: new THREE.Color(0xffd0a0),
  };

  // ---------------- ferris wheel rim lamps (parented to the rotating wheel) ----------------
  const ferris = rides.ferris;
  const rimWheel = ferris && ferris.wheel ? ferris.wheel : null;
  const rimInfo = { R: 26, R2: 26 * 0.52, z: 1.53, N: 24 };
  let rim = null, rimPos = null, rimCol = null;
  if (rimWheel) {
    rimPos = [];
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < rimInfo.N; i++) {
        const a = i / rimInfo.N * TAU;
        rimPos.push(Math.cos(a) * (rimInfo.R + 0.1), Math.sin(a) * (rimInfo.R + 0.1), side * rimInfo.z);
      }
    }
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU + 0.13;
        rimPos.push(Math.cos(a) * rimInfo.R2, Math.sin(a) * rimInfo.R2, (side ? 1 : -1) * 1.45);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
    rimCol = new Float32Array((rimPos.length / 3) * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(rimCol, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.PointsMaterial({
      map: radialTexture('rgba(255,255,255,1)', 'rgba(255,220,160,0.6)'),
      size: 2.3, sizeAttenuation: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0, fog: false,
    });
    rim = new THREE.Points(geo, mat);
    rim.name = 'show-ferris-rim'; rim.frustumCulled = false; rim.renderOrder = 7;
    rimWheel.add(rim);
  }

  // ---------------- main street / park bulbs chase (additive Points over fx.bulbs) ----------------
  const bulbSrc = fx && fx.bulbs ? fx.bulbs : [];
  const bulbCount = Math.floor(bulbSrc.length / 3);
  let bulbPts = null, bulbCol = null;
  if (bulbCount > 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(bulbSrc.slice(), 3));
    bulbCol = new Float32Array(bulbCount * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(bulbCol, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.PointsMaterial({
      map: radialTexture('rgba(255,255,255,1)', 'rgba(255,220,150,0.65)'),
      size: 1.5, sizeAttenuation: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0, fog: false,
    });
    bulbPts = new THREE.Points(geo, mat);
    bulbPts.name = 'show-street-bulbs'; bulbPts.frustumCulled = false; bulbPts.renderOrder = 7;
    scene.add(bulbPts);
  }

  // ---------------- beach stage: beams + spotlights + light strip ----------------
  const S = SHOW.stage;
  const stageY = natH(S.x, S.z);
  const stageGroup = new THREE.Group();
  stageGroup.position.set(S.x, stageY, S.z);
  stageGroup.rotation.y = S.ry;
  scene.add(stageGroup);

  const beamColors = [0xff5f8f, 0x4fe0d0, 0xffd166, 0x8e6cff];
  const beams = [];
  {
    const g = new THREE.CylinderGeometry(0.06, 1.35, 15, 10, 1, true);
    g.translate(0, -7.5, 0);   // narrow end at the lamp, widening downwards
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: beamColors[i], transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      });
      const m = new THREE.Mesh(g, mat);
      m.position.set(-3.0 + i * 2.0, 5.92, -2.3);
      m.rotation.order = 'YXZ';
      m.renderOrder = 6; m.frustumCulled = false; m.name = 'show-stage-beam-' + i;
      stageGroup.add(m);
      beams.push({ mesh: m, mat, i });
    }
  }
  const spots = [];
  for (let i = 0; i < 2; i++) {
    const sp = new THREE.SpotLight(0xffffff, 0, 30, 0.55, 0.65, 1.4);
    sp.position.set(i ? 3.4 : -3.4, 6.0, -1.6);
    sp.target.position.set(i ? 0.8 : -0.8, 1.2, 1.8);
    // `.visible` is toggled centrally with the other night lights (main.js `setNightLightsVisible()`); only the
    // intensity is driven here. Toggling a light on its own would create a new light-count combination → shader
    // programs for every material get re-linked on the main thread (the time-switch freeze).
    sp.name = 'show-stage-spot-' + i;
    stageGroup.add(sp); stageGroup.add(sp.target);
    spots.push(sp);
  }
  // light strip: 5 back truss lamps + 9 under the front header
  const stripPos = [];
  for (let i = 0; i < 5; i++) stripPos.push(-3.2 + i * 1.6, 5.82, -2.25);
  for (let i = 0; i < 9; i++) stripPos.push(-3.6 + i * 0.9, 5.42, 2.86);
  const stripCol = new Float32Array((stripPos.length / 3) * 3);
  const stripGeo = new THREE.BufferGeometry();
  stripGeo.setAttribute('position', new THREE.Float32BufferAttribute(stripPos, 3));
  stripGeo.setAttribute('color', new THREE.BufferAttribute(stripCol, 3).setUsage(THREE.DynamicDrawUsage));
  const stripMat = new THREE.PointsMaterial({
    map: radialTexture('rgba(255,255,255,1)', 'rgba(255,200,150,0.6)'),
    size: 1.25, sizeAttenuation: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0, fog: false,
  });
  const strip = new THREE.Points(stripGeo, stripMat);
  strip.name = 'show-stage-strip'; strip.frustumCulled = false; strip.renderOrder = 7;
  stageGroup.add(strip);

  // ---------------- helpers ----------------
  const _c = new THREE.Color(), _c2 = new THREE.Color();
  const _hsl = (h, s, l, out) => out.setHSL(((h % 1) + 1) % 1, s, l);

  function writeRim(sw, tt) {
    if (!rim) return;
    rim.material.opacity = sw * (0.25 + 0.75 * beat);
    if (sw <= 0.001) return;
    const n = rimPos.length / 3;
    for (let i = 0; i < n; i++) {
      const x = rimPos[i * 3], y = rimPos[i * 3 + 1];
      const ang = Math.atan2(y, x) / TAU;
      _hsl(ang * 2 + tt * 0.22, 0.95, 0.55 + 0.2 * beat, _c);
      rimCol[i * 3] = _c.r; rimCol[i * 3 + 1] = _c.g; rimCol[i * 3 + 2] = _c.b;
    }
    rim.geometry.attributes.color.needsUpdate = true;
  }
  function writeBulbs(sw, tt) {
    if (!bulbPts) return;
    bulbPts.material.opacity = sw * (0.45 + 0.45 * beat);
    if (sw <= 0.001) return;
    for (let i = 0; i < bulbCount; i++) {
      const x = bulbSrc[i * 3], z = bulbSrc[i * 3 + 2];
      _hsl(x * 0.028 + z * 0.036 - tt * 0.42, 0.95, 0.55 + 0.15 * beat, _c);
      bulbCol[i * 3] = _c.r; bulbCol[i * 3 + 1] = _c.g; bulbCol[i * 3 + 2] = _c.b;
    }
    bulbPts.geometry.attributes.color.needsUpdate = true;
  }
  function writeStage(sw, tt) {
    const strobe = (t > SHOW.period - 10) ? (Math.sin(tt * TAU * 4) > 0.72 ? 1 : 0) : 0;
    for (const b of beams) {
      const m = b.mesh;
      // two sweeping "followspots" + two faster cross-sweeping beams
      if (b.i < 2) {
        m.rotation.x = -0.72 + Math.sin(tt * 0.7 + b.i * 2.1) * 0.32;
        m.rotation.y = Math.sin(tt * 0.55 + b.i * 1.7) * 0.65;
        b.mat.opacity = sw * (0.12 + 0.22 * beat);
      } else {
        m.rotation.x = -0.55 + Math.sin(tt * 1.9 + b.i * 1.3) * 0.5;
        m.rotation.y = Math.sin(tt * 2.3 + b.i * 0.9) * 0.95;
        b.mat.opacity = sw * (0.08 + 0.5 * Math.pow(beat, 4) + 0.22 * strobe);
      }
      _hsl(tt * 0.12 + b.i * 0.25, 0.85, 0.6, _c);
      b.mat.color.copy(_c);
    }
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      _hsl(tt * 0.18 + i * 0.5, 0.85, 0.6, _c);
      sp.color.copy(_c);
      const I = sw * (110 + 120 * beat);
      sp.intensity = I;
    }
    stripMat.opacity = sw * (0.4 + 0.6 * beat);
    if (sw > 0.001) {
      const n = stripPos.length / 3;
      for (let i = 0; i < n; i++) {
        const px = stripPos[i * 3];
        _hsl(px * 0.12 + tt * 0.9, 0.95, 0.55, _c);
        stripCol[i * 3] = _c.r; stripCol[i * 3 + 1] = _c.g; stripCol[i * 3 + 2] = _c.b;
      }
      stripGeo.attributes.color.needsUpdate = true;
    }
  }

  // ---------------- state transitions ----------------
  function emit(active, manual) { if (onChange) onChange(active, manual); }
  function start(manual = true) {
    const was = want;
    want = true; manualHold = false; delayAcc = 0; autoArmed = false;
    t = 0;    // (re)start the choreography from the top — "重看"
    if (!was) emit(true, manual);
  }
  function stop(manual = true) {
    if (!want) return;
    want = false; manualHold = true;
    emit(false, manual);
  }
  function toggle() { if (want) stop(true); else start(true); }

  function update(dt, elapsed, night, isNight) {
    // auto start while it is night (once per night entry, after SHOW.autoDelay seconds)
    if (isNight) {
      delayAcc += dt;
      if (!want && !manualHold && autoArmed && delayAcc >= SHOW.autoDelay) {
        autoArmed = false; want = true; t = 0; emit(true, false);
      }
    } else {
      delayAcc = 0; autoArmed = true; manualHold = false;
      if (want) { want = false; emit(false, false); }
    }

    const target = want ? 1 : 0;
    level += (target - level) * Math.min(1, dt * SHOW.fadeIn);
    if (!want && level < 0.012) level = 0;            // snap: fully restored, no lingering tint / light
    if (want && level > 0.995) level = 1;

    if (want) {
      t += dt; if (t >= SHOW.period) t -= SHOW.period;
      const p = (t % SHOW.beat) / SHOW.beat;
      const accent = (Math.floor(t / SHOW.beat) % 4 === 0) ? 1 : 0.78;
      beat = Math.pow(1 - p, 2.2) * accent;
    } else {
      beat = 0;
      if (level === 0) t = 0;
    }

    // palette: hue drifts slowly; the secondary tint trails by 1/3 turn
    const hue = (t * 0.045) % 1;
    _hsl(hue, 0.9, 0.58 + 0.08 * beat, visual.tint);
    _hsl(hue + 0.34, 0.9, 0.6, visual.tint2);
    visual.level = level; visual.beat = beat;

    // apply to the scene objects (each helper restores the exact base look when level is 0)
    writeRim(level, t);
    writeBulbs(level, t);
    writeStage(level, t);

    // lighthouse beam: rides.js reads these fields (base look restored when level = 0)
    const lh = rides.lighthouseBeam;
    if (lh) {
      lh.showLevel = level;
      lh.beat = beat;
      _c.setHex(0xfff0c0).lerp(_hsl(hue, 0.85, 0.62, _c2), level);
      lh.showColor.copy(_c);
    }
  }

  function sample() {
    const lh = rides.lighthouseBeam;
    return {
      level: +level.toFixed(3), t: +t.toFixed(2), beat: +beat.toFixed(3),
      tint: '#' + visual.tint.getHexString(),
      rimOpacity: rim ? +rim.material.opacity.toFixed(3) : 0,
      rimColor0: rim && rimCol ? [+rimCol[0].toFixed(3), +rimCol[1].toFixed(3), +rimCol[2].toFixed(3)] : null,
      bulbOpacity: bulbPts ? +bulbPts.material.opacity.toFixed(3) : 0,
      beamOpacity: beams.map((b) => +b.mat.opacity.toFixed(3)),
      stripOpacity: +stripMat.opacity.toFixed(3),
      spotIntensity: spots.map((s) => +s.intensity.toFixed(1)),
      spotVisible: spots.map((s) => s.intensity > 0.5),
      lighthouseOpacity: lh && lh.materials ? +lh.materials.outer.uniforms.uOpacity.value.toFixed(3) : (lh && lh.beamMat ? +lh.beamMat.opacity.toFixed(3) : 0),
      lighthouseColor: lh && lh.materials ? '#' + lh.materials.outer.uniforms.uColor.value.getHexString() : (lh && lh.beamMat ? '#' + lh.beamMat.color.getHexString() : null),
      lighthouseSpeed: lh ? lh.beamSpeed : 0,
    };
  }

  return {
    SHOW, visual, update, start, stop, toggle, sample,
    get want() { return want; }, get level() { return level; }, get t() { return t; }, get beat() { return beat; },
    get period() { return SHOW.period; }, get manualHold() { return manualHold; },
    rim, beams, spots, bulbPts, stageGroup,
  };
}
