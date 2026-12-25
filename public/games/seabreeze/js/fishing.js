// Fishing minigame: rod + line + bobber visuals and the cast → wait → bite → reel → catch state machine.
// The main loop decides where/when casting is offered (main.js) and feeds the action key into api.reel() / cancel().
import * as THREE from '../../vendor/three/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { waveY } from './sea.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const FISH_SPECIES = [
  // id, display name, tier, body colour, weight kg [min,max], length cm [min,max]
  { id: 'sardine', name: '沙丁鱼', tier: 'small', color: 0xbfd4e6, kg: [0.08, 0.25], cm: [12, 20] },
  { id: 'clown', name: '小丑鱼', tier: 'small', color: 0xff8a3c, kg: [0.1, 0.3], cm: [8, 14] },
  { id: 'tang', name: '蓝吊鱼', tier: 'small', color: 0x4fa8ff, kg: [0.2, 0.5], cm: [12, 20] },
  { id: 'bream', name: '真鲷', tier: 'big', color: 0xff6f7a, kg: [0.8, 2.5], cm: [28, 45] },
  { id: 'bass', name: '海鲈鱼', tier: 'big', color: 0x9fb7c9, kg: [1.0, 4.0], cm: [35, 65] },
  { id: 'tuna', name: '金枪鱼', tier: 'big', color: 0x2f6f9f, kg: [3.0, 12.0], cm: [60, 110] },
  { id: 'bluefin', name: '蓝鳍金枪鱼', tier: 'rare', color: 0x1f4f8f, kg: [15.0, 40.0], cm: [120, 180] },
  { id: 'starfish', name: '海星', tier: 'rare', color: 0xff9a5c, kg: [0.2, 0.6], cm: [15, 25] },
  { id: 'jelly', name: '水母', tier: 'rare', color: 0xbfeaff, kg: [0.3, 1.0], cm: [20, 40] },
  { id: 'scallop', name: '扇贝', tier: 'rare', color: 0xf3e6c8, kg: [0.05, 0.2], cm: [6, 12] },
];
const BY_ID = new Map(FISH_SPECIES.map((s) => [s.id, s]));
const TIERS = { small: FISH_SPECIES.filter((s) => s.tier === 'small'), big: FISH_SPECIES.filter((s) => s.tier === 'big'), rare: FISH_SPECIES.filter((s) => s.tier === 'rare') };
export function rollSpecies(r = Math.random()) {
  if (r < 0.6) { const a = TIERS.small; return a[(Math.random() * a.length) | 0]; }
  if (r < 0.9) { const a = TIERS.big; return a[(Math.random() * a.length) | 0]; }
  const a = TIERS.rare; return a[(Math.random() * a.length) | 0];
}

export function createFishing({ scene, player, onEvent }) {
  const emit = (type, data) => { if (onEvent) onEvent(type, data); };
  // ---------------------------------------------------------------- visuals
  const rod = new THREE.Group(); rod.name = 'fishing-rod';
  {
    const mRod = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.7 });
    const mLine = new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.026, 2.3, 6), mRod);
    shaft.position.y = 1.15; shaft.castShadow = true; rod.add(shaft);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.34, 6), new THREE.MeshStandardMaterial({ color: 0x22395f, roughness: 0.8 }));
    grip.position.y = 0.12; rod.add(grip);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0xf2b84b, metalness: 0.3, roughness: 0.4 }));
    reel.rotation.z = Math.PI / 2; reel.position.set(0.07, 0.34, 0); rod.add(reel);
    // rounded tip so the line visibly leaves the rod
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), mLine); tip.position.y = 2.3; rod.add(tip);
    rod.position.set(0.28, 1.0, 0.3);
    rod.rotation.x = 1.18;       // points forward (+z) and a bit up
    rod.visible = false;
    player.root.add(rod);
  }
  const tipAnchor = new THREE.Object3D(); tipAnchor.position.set(0, 2.3, 0); rod.add(tipAnchor);

  const bobber = new THREE.Group(); bobber.name = 'fishing-bobber';
  {
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0xe2604c, roughness: 0.5 }));
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.5 }));
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5), new THREE.MeshStandardMaterial({ color: 0xfff3dd, roughness: 0.6 }));
    stick.position.y = 0.14;
    bobber.add(top, bot, stick);
    bobber.visible = false; scene.add(bobber);
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf6f2e8, transparent: true, opacity: 0.8 }));
  line.frustumCulled = false; line.visible = false; line.renderOrder = 6; scene.add(line);

  // the caught fish model that flips out of the water for a moment on a successful catch
  const fishGeo = (() => {
    const body = new THREE.SphereGeometry(0.14, 8, 6); body.scale(0.55, 0.95, 1.7);
    const tail = new THREE.ConeGeometry(0.13, 0.24, 4); tail.rotateX(-Math.PI / 2); tail.translate(0, 0, -0.3);
    const fin = new THREE.ConeGeometry(0.07, 0.18, 3); fin.rotateX(-Math.PI / 2); fin.scale(1, 0.3, 1); fin.translate(0, 0.13, 0.02);
    const g = mergeGeometries([body, tail, fin], false); g.computeVertexNormals(); return g;
  })();
  const catchFish = new THREE.Mesh(fishGeo, new THREE.MeshLambertMaterial({ color: 0xff8a3c }));
  catchFish.visible = false; catchFish.name = 'catch-fish'; scene.add(catchFish);
  const catchAnim = { t: 0, dur: 1.25, x: 0, z: 0, yaw: 0, size: 1 };

  // ---------------------------------------------------------------- state
  const st = {
    phase: 'idle', t: 0, dur: 0, wait: 0, biteLeft: 0, nibbleT: 0, nibble: 0,
    tx: 0, tz: 0, depth: 0, originX: 0, originZ: 0, species: null, result: null,
  };
  const book = {}; for (const sp of FISH_SPECIES) book[sp.id] = 0;
  let caught = 0, kinds = 0;
  const _tip = new THREE.Vector3(), _bp = new THREE.Vector3();

  function bobberPos(t, out) {
    const dip = st.phase === 'bite' ? 0.2 + 0.07 * Math.sin(t * 22) : st.nibble > 0 ? 0.07 * Math.sin(t * 18) : 0;
    out.set(st.tx, waveY(st.tx, st.tz, t) + 0.02 - dip, st.tz);
    return out;
  }
  function cast(x, z, depth) {
    if (st.phase !== 'idle') return false;
    st.phase = 'casting'; st.t = 0; st.dur = 0.55;
    st.tx = x; st.tz = z; st.depth = depth || 1;
    st.originX = player.pos.x; st.originZ = player.pos.z;
    st.species = null; st.result = null; st.nibble = 0;
    rod.visible = true; bobber.visible = true; line.visible = true;
    player.setFishing(true);
    emit('cast');
    return true;
  }
  function reel() {
    if (st.phase === 'bite') {
      st.phase = 'reeling'; st.t = 0; st.dur = 0.75;
      st.species = st.species || rollSpecies();
      const sp = st.species, kg = +(sp.kg[0] + Math.random() * (sp.kg[1] - sp.kg[0])).toFixed(2), cm = +(sp.cm[0] + Math.random() * (sp.cm[1] - sp.cm[0])).toFixed(1);
      st.result = { species: sp, kg, cm };
      emit('reel');
      return true;
    }
    if (st.phase === 'waiting' || st.phase === 'casting') {
      cancel('empty');
      return true;
    }
    return false;
  }
  function finish() {
    st.phase = 'idle'; st.species = null;
    rod.visible = false; bobber.visible = false; line.visible = false;
    player.setFishing(false);
  }
  function cancel(reason = 'cancel') {
    if (st.phase === 'idle') return false;
    finish();
    emit(reason);
    return true;
  }
  // debug / test hook: force a bite right now (optionally with a fixed species id)
  function forceBite(speciesId) {
    if (st.phase !== 'waiting' && st.phase !== 'casting') return false;
    st.phase = 'bite'; st.biteLeft = 1.9; st.t = 0;
    st.species = speciesId && BY_ID.has(speciesId) ? BY_ID.get(speciesId) : rollSpecies();
    emit('bite');
    return true;
  }
  function update(dt, t, night) {
    // catch fish flips out of the water then falls back
    if (catchFish.visible) {
      catchAnim.t += dt;
      const p = catchAnim.t / catchAnim.dur;
      if (p >= 1) catchFish.visible = false;
      else {
        const x = catchAnim.x, z = catchAnim.z, y0 = waveY(x, z, t);
        const up = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 1.5;
        catchFish.position.set(x + Math.sin(catchAnim.yaw) * p * 0.9, y0 + 0.15 + up, z + Math.cos(catchAnim.yaw) * p * 0.9);
        catchFish.rotation.set(p * 9, catchAnim.yaw, Math.sin(p * 12) * 0.4);
        catchFish.scale.setScalar(catchAnim.size * (1 - 0.5 * Math.max(0, p - 0.75) * 4));
      }
    }
    if (st.phase === 'idle') return;
    st.t += dt;
    if (st.phase === 'casting') {
      // rod swing → bobber flies from the rod tip to the target along an arc
      bobberPos(t, _bp);
      tipAnchor.getWorldPosition(_tip);
      const p = clamp(st.t / st.dur, 0, 1);
      const ex = 1 - (1 - p) * (1 - p);
      const x = _tip.x + (_bp.x - _tip.x) * ex, z = _tip.z + (_bp.z - _tip.z) * ex;
      const y = _tip.y + (_bp.y - _tip.y) * ex + Math.sin(p * Math.PI) * 1.6;
      bobber.position.set(x, y, z);
      setLine(_tip, bobber.position);
      if (p >= 1) { st.phase = 'waiting'; st.t = 0; st.wait = 2.2 + Math.random() * 2.3; st.nibbleT = 0.4 + Math.random() * 0.8; emit('splash'); }
      return;
    }
    bobberPos(t, _bp);
    // bobber jiggles while waiting; a few false nibbles before the real bite
    bobber.position.copy(_bp);
    bobber.rotation.z = st.phase === 'bite' ? Math.sin(t * 26) * 0.25 : st.nibble > 0 ? Math.sin(t * 16) * 0.12 : Math.sin(t * 2.1) * 0.05;
    tipAnchor.getWorldPosition(_tip);
    setLine(_tip, _bp);
    if (st.phase === 'waiting') {
      if (st.nibble > 0) st.nibble -= dt;
      st.nibbleT -= dt;
      if (st.nibbleT <= 0 && st.t < st.wait - 0.5) { st.nibble = 0.28; st.nibbleT = 0.7 + Math.random() * 1.1; }
      if (st.t >= st.wait) { st.phase = 'bite'; st.biteLeft = 1.9; st.t = 0; st.species = st.species || rollSpecies(); emit('bite'); }
    } else if (st.phase === 'bite') {
      st.biteLeft -= dt;
      if (st.biteLeft <= 0) { finish(); emit('miss'); }
    } else if (st.phase === 'reeling') {
      const p = clamp(st.t / st.dur, 0, 1);
      // bobber is dragged back toward the rod tip
      tipAnchor.getWorldPosition(_tip);
      bobber.position.set(st.tx + (_tip.x - st.tx) * p * 0.75, waveY(st.tx, st.tz, t) + 0.05 + p * 0.35, st.tz + (_tip.z - st.tz) * p * 0.75);
      setLine(_tip, bobber.position);
      if (p >= 1) {
        const res = st.result, sp = res.species;
        const isNew = book[sp.id] === 0;
        book[sp.id] += 1; caught += 1; if (isNew) kinds += 1;
        catchAnim.t = 0; catchAnim.x = st.tx; catchAnim.z = st.tz; catchAnim.yaw = player.heading; catchAnim.size = sp.tier === 'rare' ? 1.5 : sp.tier === 'big' ? 1.15 : 0.8;
        catchFish.material.color.setHex(sp.color); catchFish.visible = true;
        finish();
        emit('catch', { species: sp, kg: res.kg, cm: res.cm, isNew, total: caught, kinds });
      }
    }
  }
  function setLine(a, b) {
    const p = lineGeo.attributes.position;
    p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true;
  }

  return {
    cast, reel, cancel, forceBite, update,
    species: FISH_SPECIES,
    get phase() { return st.phase; },
    get active() { return st.phase !== 'idle'; },
    get state() {
      return {
        phase: st.phase, target: st.phase === 'idle' ? null : { x: +st.tx.toFixed(2), z: +st.tz.toFixed(2) },
        waitLeft: st.phase === 'waiting' ? +(st.wait - st.t).toFixed(2) : 0,
        biteLeft: st.phase === 'bite' ? +st.biteLeft.toFixed(2) : 0,
        reelLeft: st.phase === 'reeling' ? +(st.dur - st.t).toFixed(2) : 0,
        origin: { x: +st.originX.toFixed(2), z: +st.originZ.toFixed(2) },
      };
    },
    get book() { return { ...book }; },
    get total() { return caught; },
    get kinds() { return kinds; },
    get kindsMax() { return FISH_SPECIES.length; },
    get bobber() { return { x: +bobber.position.x.toFixed(2), y: +bobber.position.y.toFixed(3), z: +bobber.position.z.toFixed(2), visible: bobber.visible }; },
    get rodVisible() { return rod.visible; },
    get catchFishVisible() { return catchFish.visible; },
    resetBook() { for (const sp of FISH_SPECIES) book[sp.id] = 0; caught = 0; kinds = 0; },
  };
}
