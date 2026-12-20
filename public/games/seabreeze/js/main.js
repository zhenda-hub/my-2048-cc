// Entry point: renderer, input, interaction state machine, third-person camera rig, HUD & debug API.
import * as THREE from './vendor/three.module.js';
import { buildMaterials, rng, signTextAudit } from './textures.js';
import { GeoBuilder, Colliders, walkH, waterDepth, WORLD, coastI, ISLANDS, islandNorm, isOnPier, isOnFerryDock } from './world.js';
import { createEnvironment } from './environment.js';
import { createSea, waveY } from './sea.js';
import { buildPark, drawParkMap } from './park.js';
import { mapXY as navMapXY, mapToClient, clientToBacking, clientToMapWorld, buildRoute, buildNavTargets, MAP_BOUNDS } from './mapnav.js';
import { buildRides } from './rides.js';
import { createRideRiders } from './riders.js';
import { createCrowd } from './npc.js';
import { createPlayer } from './character.js';
import { createDog } from './dog.js';
import { createFountain } from './fountain.js';
import { createLightShow } from './show.js';
import { createParade } from './parade.js';
import { createStageShow } from './stage.js';
import { createAudio } from './audio.js';
import { createSwimFx } from './swimfx.js';
import { createReef } from './reef.js';
import { createFishing } from './fishing.js';
import { BUMP_NAME } from './jetski.js';
import { createVehicles, VEHICLE_BUMP_NAME } from './vehicles.js';
import { createHeadlights } from './headlights.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerpAngle = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

// ---------------------------------------------------------------- renderer / scene
const isTouch = (() => { try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches); } catch (_) { return false; } })();
document.body.classList.toggle('touch', isTouch);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// Adaptive pixel ratio. Phones are usually DPR 3 (or 2.625/3.5): the old touch cap of 1.5 rendered at half
// resolution and looked blurry. Start sharp (touch: min(dpr, 2.25), desktop: min(dpr, 2)) and let the tuner
// step down ×0.8 after 2 low-fps samples (< 42) / back up ×1.15 after 2 high-fps samples (> 55), never below
// 1.5 and never above min(dpr, 3) on touch / min(dpr, 2) on desktop. ?dpr= or __park.setPixelRatio() overrides.
const DPR_RAW = window.devicePixelRatio || 1;
const PR_MAX = Math.max(1, Math.min(DPR_RAW, isTouch ? 3 : 2));
const PR_MIN = Math.min(PR_MAX, 1.5);
const PR_INIT = Math.min(DPR_RAW, isTouch ? 2.25 : 2);
const PR_LOW_FPS = 42, PR_HIGH_FPS = 55, PR_DOWN = 0.8, PR_UP = 1.15;
let pixelRatio = PR_INIT;
let prManual = false;        // ?dpr= / __park.setPixelRatio() debug override pauses the auto tuner
let prLowStreak = 0, prHighStreak = 0, prCooldown = 0, prSampleT = performance.now();
let fpsOverride = null;      // test hook: __park.setFpsOverride(v) feeds a synthetic fps into the tuner
function applyPixelRatio(pr, { manual = false, settle = true } = {}) {
  const next = clamp(pr, PR_MIN, PR_MAX);
  if (manual) prManual = true;
  if (settle) { prLowStreak = 0; prHighStreak = 0; }
  if (Math.abs(next - pixelRatio) > 1e-3) {
    const dropped = next < pixelRatio;
    pixelRatio = next;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);   // CSS size stays 100% (no inline style)
    if (settle) prCooldown = dropped ? 1 : 0;                        // extra hysteresis after a downgrade
  }
  return pixelRatio;
}
function tunePixelRatio() {
  if (prManual || document.hidden) { prLowStreak = 0; prHighStreak = 0; return; }
  if (prCooldown > 0) { prCooldown -= 1; return; }
  const fps = fpsOverride != null ? fpsOverride : game.fpsAvg;
  if (fps < PR_LOW_FPS) { prLowStreak += 1; prHighStreak = 0; }
  else if (fps > PR_HIGH_FPS) { prHighStreak += 1; prLowStreak = 0; }
  else { prLowStreak = 0; prHighStreak = 0; }
  if (prLowStreak >= 2 && pixelRatio > PR_MIN + 1e-3) applyPixelRatio(pixelRatio * PR_DOWN);
  else if (prHighStreak >= 2 && pixelRatio < PR_MAX - 1e-3) applyPixelRatio(Math.min(PR_MAX, pixelRatio * PR_UP));
}
function resizeRenderer() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);   // keeps the current pixel-ratio tier
}
{
  const dprParam = parseFloat(new URLSearchParams(window.location.search).get('dpr'));
  if (Number.isFinite(dprParam) && dprParam > 0) { pixelRatio = dprParam; prManual = true; }
  pixelRatio = clamp(pixelRatio, PR_MIN, PR_MAX);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.15, 1500);

const { M, T } = buildMaterials();
const env = createEnvironment(scene, renderer, T);
const col = new Colliders(8);
const fx = { bulbs: [] };
const atlas = M._atlas;
const B = new GeoBuilder(M, atlas);
const ctx = { B, M, T, atlas, col, fx, facilities: [], interactables: [], scene };
buildPark(ctx);
const sea = createSea(ctx);   // L1 sea dressing (static parts merge into B; animated parts update in frame())
ctx.sea = sea;
const reef = createReef(ctx);   // underwater reef / fish / seaweed / jellyfish (static parts merge into B)
const rides = buildRides(ctx);
// instanced NPC companions riding the multi-seat rides (bound to seat anchors inside the rides' kinematics)
const rideRiders = createRideRiders({ scene, rides });
// front-court rental vehicles (3 bicycles + 2 motorcycles) — static parking zone merges into B, rides go into `rides`
const vehicles = createVehicles(ctx, rides);
// night headlights (motorcycles + every rideable watercraft, only while ridden): additive beam cones + ground / sea light pools + 1 pooled spotlight
const headlights = createHeadlights({ scene, vehicles: vehicles.list, jetskis: rides.waterFleet || rides.jetskiFleet || [], M });
const staticMeshes = B.finalize(scene);
const staticTris = B.tris;
const fountain = createFountain(scene);
// Light show audio anchors: stage / fountain / ferris wheel / main-street midpoint. The show music is heard when the
// player is near ANY main show area (the nearest anchor distance drives the proximity fade; radii live in audio.js).
const SHOW_AUDIO_ANCHORS = [[73, -62], [2, -45], [-62, 6], [0, 50]];
// night light show (72 s loop, auto when the time of day is night) + the parade procession (one lap every ~90 s)
const show = createLightShow({
  scene, fx, rides,
  onChange: (on, manual) => {
    document.body.classList.toggle('show-on', on);
    if (on) { audio.showStart(); toast('show-start', 3400); }
    else if (manual) toast('show-stop', 2200);
    refreshShowUi();
  },
});
const parade = createParade({
  scene,
  onStart: (manual) => {
    audio.paradeFanfare();
    toast('parade-start', 3400);
    refreshShowUi();
  },
  onStop: () => { refreshShowUi(); },
});
// night beach-stage performance: singer + dancers on the deck and an NPC audience in front (follows the light show)
const stageShow = createStageShow({ scene, col, show });

// night emissive materials: [key, dayIntensity, nightIntensity]
const NIGHT_EMISSIVE = [
  ['glassLamp', 0.25, 3.6], ['bulbWarm', 0.9, 3.4], ['lanternGlass', 0.04, 0.42], ['neonPink', 1.2, 3.2], ['neonCyan', 1.2, 3.2], ['_sign', 0.36, 1.55],
  ['facadeCream', 0, 1.15], ['facadeCoral', 0, 1.15], ['facadeTeal', 0, 1.15], ['facadeNavy', 0, 1.15], ['facadeMint', 0, 1.15], ['mapBoard', 0.25, 1.2],
  ['guideBoard', 0.3, 1.15],
];

// additive glow sprites at every bulb position (visible at night)
const glow = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,225,170,1)'); g.addColorStop(0.25, 'rgba(255,190,110,0.65)'); g.addColorStop(0.6, 'rgba(255,150,70,0.18)'); g.addColorStop(1, 'rgba(255,140,60,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(fx.bulbs, 3));
  const mat = new THREE.PointsMaterial({ map: t, size: 1.05, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffcf8a, opacity: 0, fog: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.name = 'bulb-glow'; scene.add(pts);
  return pts;
})();

// real point lights that only switch on at night (no shadows: cheap, ~9 extra forward lights)
const NIGHT_LIGHTS = [
  // [x, y, z, color, intensity, distance] — main street ×3, plaza, ferris wheel, lighthouse, pier, garden fountain, beach
  [0, 5.2, 74, 0xffc27a, 55, 30], [0, 5.2, 46, 0xffc27a, 55, 30], [0, 5.2, 16, 0xffb46a, 55, 30],
  [0, 6.5, 103, 0xffd08a, 80, 38], [-62, 11, 10, 0xff9ec0, 110, 52], [92, 25, -92, 0xffe0ad, 90, 55],
  [126, 5.0, 20, 0xffc27a, 55, 30], [2, 4.5, -34, 0x9fe0ff, 55, 28], [68, 4.5, 46, 0xffb46a, 50, 30],
];
const nightLights = NIGHT_LIGHTS.map(([x, y, z, c, base, dist]) => {
  const l = new THREE.PointLight(c, 0, dist, 2); l.position.set(x, y, z); l.visible = false; scene.add(l); return { l, base };
});
// ALL night-only lights (the 9 street/plaza point lights + the 2 fountain lights + the 2 stage spotlights) switch
// on/off TOGETHER through this single gate, instead of each one flipping `.visible` on its own intensity threshold.
// Why: three.js bakes the number of *visible* lights into every material's shader program key. Every distinct
// combination (9 vs 11 point lights, 0 vs 2 spot lights…) made every material fetch a brand-new program, and
// ANGLE/D3D11 links programs synchronously on the main thread (~0.35–0.42 s each, measured via
// `getProgramInfoLog`) → 2–4 s freeze on a time-of-day click, with the program count growing on every switch.
// With one gate there are exactly two lighting states (day: 0 extra lights, night: 11 point + 2 spot) and the
// night state is precompiled asynchronously right after boot (`warmNightShaders`), so switching only does cache hits.
const NIGHT_LIGHT_ON = 0.006;   // night blend above which the night lights are visible (≈ intensity 0.3)
function setNightLightsVisible(on) {
  for (const o of nightLights) o.l.visible = on;
  if (fountain.lights) { fountain.lights.under.visible = on; fountain.lights.crown.visible = on; }
  for (const sp of show.spots) sp.visible = on;
}

const audio = createAudio();
ctx.audio = audio;   // rides.js (bumper collisions) play their one-shot sfx through the same sfx bus
const crowd = createCrowd(scene, col);
const player = createPlayer(scene, col);
const swimFx = createSwimFx(scene);   // surface ripple rings + splash droplets while swimming (fixed pool)
// rental bikes: wire player sync + feedback (collisions name what was hit; the sea / park edge gets its own notice)
for (const v of vehicles.list) {
  v.setPlayer(player);
  v.onBump((tag, impact, name) => { if (game.mode === 'riding' && game.activeRide === v) { toast('bike-hit', 1600, { name: name || VEHICLE_BUMP_NAME[tag] || '障碍物' }); audio.bikeBump(true); } });
  v.onEdge((kind) => { if (game.mode === 'riding' && game.activeRide === v) { toast(kind === 'water' ? 'bike-water' : 'bike-bound', 1700); audio.bikeBump(false); } });
}
// watercraft fleet (3 jet skis + sailboat / speedboat / dinghy): wire player sync + feedback for every boat
for (const j of rides.waterFleet || rides.jetskiFleet || []) {
  j.setPlayer(player);
  j.onBump((tag) => { if (game.mode === 'riding' && game.activeRide === j) { toast('jetski-hit', 1700, { name: BUMP_NAME[tag] || '障碍物' }); audio.jetskiBump(true); } });
  j.onEdge((tag) => { if (game.mode === 'riding' && game.activeRide === j) { toast(tag === 'shore' ? 'jetski-shallow' : 'jetski-edge', 1800); audio.jetskiBump(false); } });
}
function returnJetskisHome() { for (const j of rides.waterFleet || rides.jetskiFleet || []) if (j.returnHome) j.returnHome(); }
const dog = createDog(scene, col, player);

// ---------------------------------------------------------------- park checklist board (游玩攻略 / 游园清单) progress
// The checklist is drawn on the guide board texture (ctx.guideBoard from park.js). Completing something in the park
// ticks the matching row on the board (redraw + texture upload — only on change, never per frame).
const GUIDE_KEYS = ['rides', 'balloon', 'snack', 'drink', 'lounge', 'jetski', 'island', 'night'];
const GUIDE_RIDE_IDS = ['ferris', 'coaster', 'drop', 'pendulum', 'carousel', 'bumper', 'ferry'];
const guideDone = new Set();
const guideRides = new Set();
const guideIslandZones = new Set(ISLANDS.map((i) => i.name));
function guideCheck(key) {
  const idx = GUIDE_KEYS.indexOf(key);
  if (idx < 0 || guideDone.has(idx)) return false;
  guideDone.add(idx);
  if (ctx.guideBoard) ctx.guideBoard.setProgress(guideDone);
  return true;
}
// fishing: rod + line + bobber visuals + cast/wait/bite/reel state machine (events → toasts, audio, HUD)
const fishing = createFishing({ scene, player, onEvent: onFishingEvent });

// ---------------------------------------------------------------- game state
const game = {
  mode: 'walk',           // 'walk' | 'riding' | 'cruise'
  activeRide: null,
  night: 0, nightTarget: 0, noon: 0, noonTarget: 0, timeIdx: 0,   // 0 dusk · 1 night · 2 noon
  npcPush: 0, rideLookYaw: 0,
  coins: 0, tickets: 0, boost: 0, juice: 0,   // 全园免费：coins/tickets 仅保留字段以兼容旧自检 API，恒为 0；boost/juice 也已无增益，只为 __park.state 兼容保留恒 0
  toastKey: '', toastUntil: 0,
  prompt: '', promptKey: '', nearest: null,
  zone: '', fpsAvg: 60, frameMs: 16,
  infoFac: null,          // 当前展开介绍卡的设施（null = 收起）
  eCooldown: 0,           // 互动防抖截止时间（200 ms，见 tryInteract；空点不设冷却）
  freeCam: null,
  started: performance.now(),
};
const cam = { yaw: 0, pitch: 0.11, dist: 9.0, pos: new THREE.Vector3(0, 2.9, 132.4), look: new THREE.Vector3(0, 1.9, 116), fov: 58 };
const rideLook = { yaw: 0, pitch: 0 };   // free-look offset while riding (relative to the ride camera)
const CAM_DEFAULT = { pitch: 0.22, dist: 7.2 };
const CAM_PITCH_MIN = -0.85, CAM_PITCH_MAX = 1.25;   // <0 looks up at the sky (camera dips toward the ground), >0 looks down

// toast: fixed phrases live in #toast as a static pool (so browser translation keeps them in English);
// only the facility-name value nodes are ever written, and the shown phrase is toggled via .on.
const toastPool = new Map([...document.querySelectorAll('#toast .toast-i')].map((el) => [el.dataset.k, el]));
let toastCur = null;
// touch: long templates collapse to their shorter .toast-short twin and never linger — every touch toast ends within
// 3.5 s (the long-trip ones drop to 3 s). Desktop keeps the full text and the original durations.
const TOUCH_TOAST_CAP_MS = 3500;
const TOUCH_TOAST_MS = {
  welcome: 3500, 'fs-unsupported': 3500, 'fish-catch': 3500, 'show-start': 3000, 'parade-start': 3000,
  ferris: 3000, jetski: 3000, sailboat: 3000, speedboat: 3000, dinghy: 3000,
  'bumper-touch': 3000, 'bike-start-touch': 3000, 'moto-start-touch': 3000,
};
function toastTouchMs(key, ms) { return Math.min(ms, TOUCH_TOAST_MS[key] ?? TOUCH_TOAST_CAP_MS); }
// visible variant text (touch reads .toast-short when the template has long/short twins)
function toastText(el) {
  if (!el) return '';
  const v = el.querySelector(isTouch ? '.toast-short' : '.toast-long');
  return (v || el).textContent.trim();
}
function toast(key, ms = 2800, vars) {
  const el = toastPool.get(key); if (!el) return;
  if (toastCur && toastCur !== el) toastCur.classList.remove('on');
  if (vars) {
    if (vars.name !== undefined) for (const n of el.querySelectorAll('.toast-name')) if (n.textContent !== String(vars.name)) n.textContent = vars.name;
    if (vars.kg !== undefined) for (const n of el.querySelectorAll('.toast-w')) if (n.textContent !== String(vars.kg)) n.textContent = vars.kg;
    if (vars.cm !== undefined) for (const n of el.querySelectorAll('.toast-l')) if (n.textContent !== String(vars.cm)) n.textContent = vars.cm;
  }
  el.classList.add('on'); toastCur = el;
  if (isTouch) ms = toastTouchMs(key, ms);
  game.toastKey = key; game.toastUntil = performance.now() + ms;
  topLayoutDirty = true;
}
function hideToast() {
  if (toastCur) { toastCur.classList.remove('on'); toastCur = null; }
  game.toastKey = '';
  topLayoutDirty = true;
}

// ---------------------------------------------------------------- input
const keys = new Set();
const inp = { f: false, b: false, l: false, r: false, run: false, jump: false, mf: undefined, ms: undefined };
let jumpQueued = false;
const joy = { id: null, nx: 0, ny: 0, mag: 0 };   // touch joystick vector, screen space (nx right, ny down), |v| <= 1

function queueJump() {
  // while swimming, Space / the touch「跳」button toggles diving / surfacing instead of jumping
  if (game.mode === 'walk' && !player.resting && player.swimming) { toggleDive(); return; }
  jumpQueued = true; if (game.mode === 'walk' && !player.resting) audio.jump();
}
function toggleDive() {
  if (game.mode !== 'walk' || player.resting || !player.swimming) return;
  const on = player.toggleDive();
  audio.dive(on);
  toast(on ? 'dive-on' : 'dive-off', on ? 2000 : 1500);
}
// keys that drive the character: ignored while a map panel (zoomed big map or 1× destination popup) is open
const MAP_BLOCKED_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyE', 'KeyR']);
window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
window.addEventListener('keydown', (e) => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  audio.unlock();
  const c = e.code;
  if (e.repeat) return;
  if (isHelpOpen()) {                        // how-to-play dialog is modal: only close it (H / Esc / its focused button)
    if (c === 'KeyH' || c === 'Escape') { e.preventDefault(); closeHelp(); return; }
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') return;   // native activation of the focused 开始游玩 button
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
    return;                                  // character & map shortcuts paused while the instructions are open
  }
  if (hudHidden) {                           // 清屏态：只留镜头操作（拖拽 / 滚轮），角色动作键与其它快捷键全部不生效，仅 U 恢复界面；
    // 例外：骑着自行车 / 摩托车截图时仍可用 W/S/A/D 继续骑（其余动作键、E、R 仍被拦下）
    if (c === 'KeyU') { e.preventDefault(); toggleHudHidden(); }
    else if (game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'bike' && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) {
      if (c.startsWith('Arrow')) e.preventDefault();
      keys.add(c);
    }
    else if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
    return;
  }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
  // --- map shortcuts (F / L / Esc / list focus) come first so they never reach the movement keys ---
  if (c === 'KeyF') { e.preventDefault(); mapFocusShortcut(); return; }
  if (c === 'KeyL') { e.preventDefault(); mapListShortcut(); return; }
  if (c === 'Escape') { if (handleMapEsc()) e.preventDefault(); return; }
  if (isMapOverlayOpen()) {
    if (c === 'ArrowUp' || c === 'ArrowDown' || c === 'Home' || c === 'End') { e.preventDefault(); moveMapListFocus(c); return; }
    if (c === 'Enter' || c === 'NumpadEnter') { activateMapListFocus(); return; }
    if (MAP_BLOCKED_KEYS.has(c)) return;   // character movement / run / jump / interact / reset paused while the map is open
  }
  keys.add(c);
  if (c === 'KeyN') cycleTime();
  else if (c === 'KeyC') setCruise(game.mode !== 'cruise');
  else if (c === 'KeyE') tryInteract();
  else if (c === 'KeyR') resetToSpawn();
  else if (c === 'KeyH') openHelp();
  else if (c === 'KeyM') toggleMute();
  else if (c === 'KeyU') toggleHudHidden();
  else if (c === 'KeyV') toggleShow();
  else if (c === 'KeyP') toggleParade();
  else if (c === 'Space') queueJump();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

function readInput() {
  inp.f = keys.has('KeyW') || keys.has('ArrowUp');
  inp.b = keys.has('KeyS') || keys.has('ArrowDown');
  inp.l = keys.has('KeyA') || keys.has('ArrowLeft');
  inp.r = keys.has('KeyD') || keys.has('ArrowRight');
  inp.run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (joy.id !== null && joy.mag > 0.12) {
    inp.mf = -joy.ny; inp.ms = joy.nx;            // analog: joystick up = forward
    if (joy.mag > 0.97) inp.run = true;           // push the stick to the rim = sprint (touch has no 跑 button)
  } else { inp.mf = undefined; inp.ms = undefined; }
  inp.jump = jumpQueued; jumpQueued = false;
}

function applyLook(dx, dy) {
  if (!dx && !dy) return;
  if (game.mode === 'cruise') return;
  if (game.mode === 'riding') {   // free-look around the ride
    rideLook.yaw -= dx * 0.0042;
    rideLook.pitch = clamp(rideLook.pitch + dy * 0.0028, -0.42, 0.95);
    return;
  }
  cam.yaw -= dx * 0.0042;
  cam.pitch = clamp(cam.pitch + dy * 0.0028, CAM_PITCH_MIN, CAM_PITCH_MAX);
}

// pointer: mouse = hold left button to drag-look / tap to inspect; touch = drag to look / tap to inspect
// Pointer Lock is intentionally NOT used: on real desktops it warped the cursor to the top-left corner and
// sometimes clipped the mouse to the primary screen's 1920×1080 area. The left-drag look below replaces it.
let dragging = false, dragMoved = 0, dragStart = { x: 0, y: 0, t: 0 };
const locked = false;   // kept for state/debug compatibility — Pointer Lock is never requested
let touchLook = null;   // { id, x, y, moved, t }
const TOUCH_LOOK_SENS = 1.6;
canvas.addEventListener('pointerdown', (e) => {
  // 清屏态：画面拖动 / 滚轮照常转视角（恢复只走右下角「显示界面」按钮或 U 键），但不拾取设施
  if (e.pointerType === 'touch') {
    if (touchLook) return;   // one finger looks; a second finger is ignored
    touchLook = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    return;
  }
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  dragging = true; dragMoved = 0; dragStart = { x: e.clientX, y: e.clientY, t: performance.now() };
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') {
    if (!touchLook || e.pointerId !== touchLook.id) return;
    const dx = e.clientX - touchLook.x, dy = e.clientY - touchLook.y;
    touchLook.x = e.clientX; touchLook.y = e.clientY;
    touchLook.moved += Math.abs(dx) + Math.abs(dy);
    applyLook(dx * TOUCH_LOOK_SENS, dy * TOUCH_LOOK_SENS);
    return;
  }
  if (!dragging) return;
  const dx = e.movementX || 0, dy = e.movementY || 0;
  dragMoved += Math.abs(dx) + Math.abs(dy);
  applyLook(dx, dy);
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch') {
    if (!touchLook || e.pointerId !== touchLook.id) return;
    const tap = touchLook.moved < 10 && performance.now() - touchLook.t < 400;
    touchLook = null;
    if (tap && !hudHidden) pickFacilityAt(e.clientX, e.clientY);   // 清屏态轻点不拾取设施
    return;
  }
  if (!dragging) return;
  dragging = false;
  if (dragMoved < 6 && performance.now() - dragStart.t < 400 && !hudHidden) pickFacilityAt(e.clientX, e.clientY);
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerType === 'touch') { if (touchLook && e.pointerId === touchLook.id) touchLook = null; return; }
  dragging = false;
});
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (game.mode === 'walk') cam.dist = clamp(cam.dist * (1 + e.deltaY * 0.0011), 2.4, 14); }, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// single viewport-size sync for resize / orientationchange / fullscreenchange / screen.orientation
// (camera aspect + renderer size keeping the current pixel-ratio tier + map zoom re-snap)
function syncViewportSize() {
  resizeRenderer();
  mapZoom = mapZoom > (MAP_ZOOM_MIN + mapZoomMax()) / 2 ? mapZoomMax() : MAP_ZOOM_MIN;
  applyMapZoom();
  if (infoNote.tipVisible) placeInfoTip();
}
window.addEventListener('resize', syncViewportSize);
window.addEventListener('orientationchange', syncViewportSize);
try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', syncViewportSize); } catch (_) { /* ignore */ }
document.addEventListener('visibilitychange', () => {
  prLowStreak = 0; prHighStreak = 0; prCooldown = 0; prSampleT = performance.now();
});

// touch controls: virtual joystick (bottom-left), action buttons (bottom-right), tappable prompt
const joyEl = $('joy'), joyKnob = $('joy-knob');
function setJoyFromEvent(e) {
  const r = joyEl.getBoundingClientRect();
  if (!r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width * 0.30;
  let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  joy.nx = dx; joy.ny = dy; joy.mag = Math.min(1, len);
  joyKnob.style.transform = `translate(-50%, -50%) translate(${(dx * R).toFixed(1)}px, ${(dy * R).toFixed(1)}px)`;
  joyEl.classList.toggle('active', joy.mag > 0.12);
}
function endJoy(e) {
  if (e.pointerId !== joy.id) return;
  joy.id = null; joy.nx = 0; joy.ny = 0; joy.mag = 0;
  joyKnob.style.transform = '';
  joyEl.classList.remove('active');
}
joyEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joy.id = e.pointerId;
  try { joyEl.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  setJoyFromEvent(e);
});
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) setJoyFromEvent(e); });
joyEl.addEventListener('pointerup', endJoy);
joyEl.addEventListener('pointercancel', endJoy);
joyEl.addEventListener('lostpointercapture', endJoy);

const btnJump = $('btn-jump'), btnInteract = $('btn-interact');
btnJump.addEventListener('pointerdown', (e) => { e.preventDefault(); queueJump(); });
btnInteract.addEventListener('pointerdown', (e) => { e.preventDefault(); tryInteract(); });
$('prompt').addEventListener('pointerdown', (e) => { e.preventDefault(); tryInteract(); });
$('rotate-dismiss').addEventListener('click', () => document.body.classList.add('allow-portrait'));

// HUD buttons
$('btn-night').addEventListener('click', () => cycleTime());
$('btn-cruise').addEventListener('click', () => setCruise(game.mode !== 'cruise'));

// how-to-play dialog (#help): auto-opened once after loading, re-opened with H / the ? 说明 button, closed with 开始游玩 / Esc / H
const helpEl = $('help'), helpCloseBtn = $('help-close'), helpBtn = $('btn-help');
function isHelpOpen() { return helpEl.classList.contains('show'); }
function openHelp() {
  if (isHelpOpen()) return;
  if (fishing.active) fishing.cancel('cancel');
  helpEl.classList.add('show');
  helpBtn.setAttribute('aria-expanded', 'true');
  keys.clear(); jumpQueued = false;
  try { helpCloseBtn.focus({ preventScroll: true }); } catch (_) { helpCloseBtn.focus(); }
}
function closeHelp() {
  if (!isHelpOpen()) return;
  helpEl.classList.remove('show');
  helpBtn.setAttribute('aria-expanded', 'false');
  if (helpEl.contains(document.activeElement)) document.activeElement.blur();
  audio.click();
}
function toggleHelp() { if (isHelpOpen()) closeHelp(); else openHelp(); }
helpBtn.setAttribute('aria-expanded', 'false');
helpBtn.addEventListener('click', () => toggleHelp());
helpCloseBtn.addEventListener('click', () => closeHelp());

// ---------------------------------------------------------------- fullscreen (mobile app-like)
// Fullscreen API with webkit fallback; the browser hides the status bar / URL bar, HUD re-flows via syncViewportSize().
// iPhone Safari has no element fullscreen → the button shows a graceful hint (toast) instead of throwing.
const fsBtn = $('btn-fullscreen');
const fsSupported = (() => { try { return !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen); } catch (_) { return false; } })();
let fsAutoTried = false;   // touch: auto-request fullscreen at most once inside a user gesture
let fsWasOn = false;       // last synced fullscreen state (lock/unlock only on transitions)
function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
function isFullscreen() { return !!fsElement(); }
function syncFullscreenUi() {
  const on = isFullscreen();
  const changed = on !== fsWasOn;
  fsWasOn = on;
  document.documentElement.classList.toggle('fullscreen', on);
  document.body.classList.toggle('fullscreen', on);
  fsBtn.classList.toggle('on', on);
  fsBtn.setAttribute('aria-pressed', String(on));
  const label = on ? '退出全屏' : '进入全屏';
  if (fsBtn.getAttribute('aria-label') !== label) fsBtn.setAttribute('aria-label', label);
  const tip = on ? '退出全屏（Esc 亦可退出）' : '进入全屏，隐藏手机状态栏与浏览器地址栏';
  if (fsBtn.title !== tip) fsBtn.title = tip;
  if (changed && on) {
    // best effort: lock landscape in fullscreen on touch devices (rejects on desktop / unsupported browsers)
    if (isTouch) {
      try {
        const o = screen.orientation;
        const p = o && o.lock && o.lock('landscape');
        if (p && p.catch) p.catch(() => {});
      } catch (_) { /* ignore */ }
    }
  } else if (changed && !on) {
    try { const o = screen.orientation; if (o && o.unlock) o.unlock(); } catch (_) { /* ignore */ }
  }
  syncViewportSize();
}
// `quiet` = auto-request from a gesture: a rejection is swallowed (no toast, never blocks the game)
function attemptFullscreen(quiet) {
  if (isFullscreen()) return true;
  const el = document.documentElement;
  try {
    let p = null;
    if (el.requestFullscreen) p = el.requestFullscreen({ navigationUI: 'hide' });
    else if (el.webkitRequestFullscreen) p = el.webkitRequestFullscreen();
    else { if (!quiet) toast('fs-unsupported', 5200); return false; }
    if (p && typeof p.then === 'function') p.then(syncFullscreenUi, () => { if (!quiet && !isFullscreen()) toast('fs-unsupported', 5200); });
    return true;
  } catch (_) {
    if (!quiet) toast('fs-unsupported', 5200);
    return false;
  }
}
function exitFullscreenSafe() {
  if (!isFullscreen()) return;
  try {
    const fn = document.exitFullscreen || document.webkitExitFullscreen;
    if (fn) {
      const p = fn.call(document);
      if (p && p.catch) p.catch(() => {});
    }
  } catch (_) { /* ignore */ }
}
function toggleFullscreen() {
  audio.unlock();
  if (isFullscreen()) exitFullscreenSafe();
  else attemptFullscreen(false);
}
fsBtn.addEventListener('click', () => toggleFullscreen());
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, syncFullscreenUi);
// onboarding (ALL platforms — desktop included): closing the how-to-play card (「开始游玩」, a real click gesture)
// auto-enters fullscreen once; failure is swallowed (quiet) and only ever tried once (fsAutoTried)
helpCloseBtn.addEventListener('click', () => {
  if (!fsSupported || fsAutoTried || isFullscreen()) return;
  fsAutoTried = true;
  attemptFullscreen(true);
});
// first tap anywhere else after onboarding also tries once (skips buttons/links — they handle their own gesture)
window.addEventListener('click', (e) => {
  if (!isTouch || !fsSupported || fsAutoTried || isFullscreen() || isHelpOpen()) return;
  if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea')) return;
  fsAutoTried = true;
  attemptFullscreen(true);
}, true);

const btnMute = $('btn-mute');
// mute button: two static labels, only the button class flips (no textContent rebuild → translation survives)
function refreshMute() { btnMute.classList.toggle('off', audio.muted); }
function toggleMute() { audio.unlock(); const m = audio.toggleMute(); refreshMute(); toast(m ? 'mute-on' : 'mute-off'); }
btnMute.addEventListener('click', () => toggleMute());

// 清屏（截图模式）：隐藏全部 2D HUD，只留 3D 画面；清屏时画面拖动 / 滚轮仍可转视角、缩放，但不拾取 / 不跳 / 不互动；
// 右上角「▣ 清屏」按钮本身就是一个开关：清屏时在原位置保留（半透明、悬停变亮）并切成「显示界面」态，
// 点它或按 U 恢复（不再有右下角单独的恢复按钮）；点画面本身不会恢复
const btnHideHud = $('btn-hide-hud');
let hudHidden = false;
function setHudHidden(on) {
  on = !!on;
  if (on === hudHidden) return hudHidden;
  hudHidden = on;
  document.body.classList.toggle('hud-hidden', on);
  btnHideHud.setAttribute('aria-pressed', String(on));
  btnHideHud.setAttribute('aria-label', on ? '显示界面' : '清屏');
  btnHideHud.title = on ? '显示界面 (U)' : '清屏：隐藏所有界面，只留 3D 画面，方便截图 (U)';
  if (on) {
    // 进入清屏：清掉按住的移动键 / 排队跳跃 / 摇杆，避免角色在清屏态继续走或跳
    if (fishing.active) fishing.cancel('cancel');
    keys.clear(); jumpQueued = false;
    joy.id = null; joy.nx = 0; joy.ny = 0; joy.mag = 0; joyKnob.style.transform = ''; joyEl.classList.remove('active');
    audio.click();
  }
  return hudHidden;
}
function toggleHudHidden() { return setHudHidden(!hudHidden); }
btnHideHud.addEventListener('click', () => { audio.unlock(); toggleHudHidden(); });

// 灯光秀 / 巡游：手动开关入口（右上第二行按钮 + V / P）。night 时灯光秀自动开始（show.js 延迟 2 s）；
// 白天按「灯光秀」会先切到夜晚再开演；切回黄昏 / 正午时灯光秀自动平滑淡出。
const btnShow = $('btn-show'), btnParade = $('btn-parade');
function triggerShow() {
  audio.unlock();
  if (game.timeIdx !== 1) setTime(1);
  show.start(true);
}
function toggleShow() {
  audio.unlock();
  if (show.want) show.stop(true);
  else triggerShow();
}
function toggleParade() {
  audio.unlock();
  if (parade.running) parade.stop(true);
  else parade.start(true);
}
function refreshShowUi() {
  if (btnShow) { btnShow.classList.toggle('on', show.want); btnShow.setAttribute('aria-pressed', String(show.want)); }
  if (btnParade) { btnParade.classList.toggle('on', parade.running); btnParade.setAttribute('aria-pressed', String(parade.running)); }
}
btnShow.addEventListener('click', () => toggleShow());
btnParade.addEventListener('click', () => toggleParade());

const TIME_NAMES = ['黄金时刻 · 黄昏', '夜色 · 灯光全开', '正午 · 阳光高照'];
// #timeofday is a static pool of 3 spans: only the .on class flips, never textContent (translation survives)
const hudTimeEls = [...document.querySelectorAll('#timeofday .time-i')];
let timeShown = 0;
function setTime(idx) {
  idx = ((idx % 3) + 3) % 3;
  game.timeIdx = idx;
  game.nightTarget = idx === 1 ? 1 : 0;
  game.noonTarget = idx === 2 ? 1 : 0;
  if (timeShown !== idx && hudTimeEls[idx]) {
    hudTimeEls[timeShown].classList.remove('on');
    hudTimeEls[idx].classList.add('on');
    timeShown = idx;
  }
  toast('time-' + idx);
  if (idx === 1) guideCheck('night');
}
function cycleTime() { setTime(game.timeIdx + 1); }
function setNight(v) { setTime(v > 0.5 ? 1 : 0); }   // legacy hook kept for the self-test API
function resetToSpawn() { if (game.mode === 'riding') exitRide(); if (player.resting) player.endResting(); if (fishing.active) fishing.cancel('cancel'); returnJetskisHome(); setCruise(false); player.teleport(0, 123.2, Math.PI); cam.yaw = 0; cam.pitch = 0.13; cam.dist = 9.0; toast('spawn'); }
// get off a rental bike (if riding one) and leave it parked where it stopped — used before cruise / teleport / other rides
function dismountBike() { if (game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'bike') { exitRide(); return true; } return false; }

// ---------------------------------------------------------------- interactions
const _v = new THREE.Vector3();
// Rides whose "get off" prompt names the vehicle instead of just the ride.
// Jet skis: you can interact either at the dynamic beach anchor (it.x/z, which follows the boat's nearest dry sand)
// OR whenever you are standing right next to the boat itself (measured to the hull), whichever is closer.
const JETSKI_ANCHOR_R = 6.4, JETSKI_BOAT_R = 6.4;
// every rideable watercraft (3 jet skis + sailboat / speedboat / dinghy) uses the same water-side boarding rules
const isBoatInteractable = (id) => typeof id === 'string' && (id.indexOf('jetski') === 0 || (!!rides[id] && rides[id].kind === 'jetski'));
// the pet dog is a dynamic interaction target (no fixed spot): offered when no facility / bench is in range.
// `dog.promptKey()` decides (close + facing + calm, see DOG_PLAY); `r` here is only informational.
const DOG_IT = { id: 'dog', kind: 'dog', r: 1.9, x: 0, y: 0, z: 0 };
function findNearestInteractable() {
  let best = null, bd = 1e9, bpri = -1;
  const swim = player.swimming;
  // swimming floats near the waterline (pos.y ≈ −0.5 … 0.1) — compare waterfront facilities against sea level 0
  const py = swim ? 0 : player.pos.y;
  for (const it of ctx.interactables) {
    // while out swimming only the water-side interactions stay active (watercraft / ferry); land stalls, rides and
    // benches / loungers never prompt from the water
    if (swim && !(isBoatInteractable(it.id) || it.id === 'ferry')) continue;
    let d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z);
    let ok = d < it.r && Math.abs(py - (it.y || 0)) < 1.6;
    // Interaction zones — the player can walk all the way around a ride, so big rides trigger on the whole
    // standable perimeter instead of one gate anchor (the old single-anchor discs only covered the gate side:
    // approaching from any other side gave no ride prompt, or the pet dog / a bench took it).
    //   ring: { x, z, r }       → anywhere within r of the ride centre (carousel / ferris / coaster / drop / bumper)
    //   box:  { x, z, hx, hz }  → inside an axis-aligned rectangle around a fenced ride (pendulum)
    // `x/z/r` stay the boarding / navigation anchor (mapnav carousel_pt, ferris queue, coaster gate …).
    if (it.ring) {
      const dr = Math.hypot(player.pos.x - it.ring.x, player.pos.z - it.ring.z);
      if (dr < it.ring.r && Math.abs(py - (it.y || 0)) < 1.6) { ok = true; d = Math.min(d, dr); }
    }
    if (it.box) {
      const b = it.box;
      if (Math.abs(player.pos.x - b.x) < b.hx && Math.abs(player.pos.z - b.z) < b.hz && Math.abs(py - (it.y || 0)) < 1.6) ok = true;
    }
    if (swim && it.id === 'ferry') ok = d < 6.0 && Math.abs(py - (it.y || 0)) < 2.4;   // reach the ferry boat from the water
    if (isBoatInteractable(it.id)) {
      const r = rides[it.id];
      if (r) {
        d = Math.min(d, Math.hypot(player.pos.x - r.x, player.pos.z - r.z));
        const nearAnchor = Math.hypot(player.pos.x - it.x, player.pos.z - it.z) < JETSKI_ANCHOR_R && Math.abs(py - (it.y || 0)) < 1.6;
        const nearBoat = Math.hypot(player.pos.x - r.x, player.pos.z - r.z) < JETSKI_BOAT_R && Math.abs(py - Math.max(0, r.y)) < 2.2;
        ok = nearAnchor || nearBoat;
        if (ok) d = Math.min(Math.hypot(player.pos.x - it.x, player.pos.z - it.z), Math.hypot(player.pos.x - r.x, player.pos.z - r.z));
      }
    }
    // `pri` (optional) = interaction priority: a facility with pri beats lower-priority targets (benches / loungers)
    // when both are in reach — standing by the carousel next to a park bench offers the ride, not "sit down".
    if (ok) {
      const pri = it.pri || 0;
      if (pri > bpri || (pri === bpri && d < bd)) { bd = d; bpri = pri; best = it; }
    }
  }
  // facilities / benches win over the dog when both are in reach; otherwise offer the dog if it is close enough
  if (!best && game.mode === 'walk' && !player.resting && dog.promptKey()) best = DOG_IT;
  return best;
}
function boardRide(ride) {
  if (player.resting) player.endResting();
  // boarding another ride while on a rental bike: get off the bike first (it stays parked where it is)
  if (game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'bike' && game.activeRide !== ride) exitRide();
  if (ride.kind === 'jetski') guideCheck('jetski');
  else if (GUIDE_RIDE_IDS.includes(ride.id)) { guideRides.add(ride.id); if (guideRides.size >= GUIDE_RIDE_IDS.length) guideCheck('rides'); }
  if (fishing.active) fishing.cancel('cancel');
  game.mode = 'riding'; game.activeRide = ride;
  rideLook.yaw = 0; rideLook.pitch = 0;
  audio.unlock(); audio.rideStart(ride.id);
  const seat = ride.board();
  seat.add(player.root);
  player.root.position.set(0, -0.9, 0); player.root.rotation.set(0, 0, 0);
  player.setSitting(true);
  // hands on the handlebar while driving the jet ski / bicycle / motorcycle
  player.setRidePose(ride.ridePose || (ride.id === 'jetski' ? 'jetski' : null));
  if (navigator.vibrate) { /* no-op on desktop */ }
}
function exitRide() {
  const r = game.activeRide; if (!r) return;
  const res = r.exit();
  player.root.removeFromParent(); scene.add(player.root);
  player.setSitting(false);
  player.teleport(res.x, res.z, res.heading);
  cam.yaw = res.heading - Math.PI; cam.pitch = CAM_DEFAULT.pitch; cam.dist = CAM_DEFAULT.dist;
  // snap the camera rig so there is no long swoop from the ride view
  cam.pos.set(res.x + Math.sin(cam.yaw) * cam.dist, walkH(res.x, res.z) + 3.2, res.z + Math.cos(cam.yaw) * cam.dist);
  cam.look.set(res.x, walkH(res.x, res.z) + 1.5, res.z);
  game.activeRide = null; game.mode = 'walk'; rideLook.yaw = 0; rideLook.pitch = 0; audio.rideStop();
  toast('exit', 2800, { name: r.name });
}
// ---- beach rest table: drinks bought at the kiosk are placed on the table (up to 4, oldest replaced) ----
const DRINK_SLOTS = [[-0.15, -0.085], [0.15, -0.085], [-0.15, 0.085], [0.15, 0.085]];
const tableDrinks = [];    // [{ type, slot, group }]
const tableSteam = [];     // [{ mesh, baseY, phase, owner }]
function addDrinkToTable(type) {
  const t = ctx.drinkTable; if (!t) return;
  if (tableDrinks.length >= DRINK_SLOTS.length) {   // table is full → remove the oldest cup
    const old = tableDrinks.shift();
    scene.remove(old.group);
    old.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (let i = tableSteam.length - 1; i >= 0; i--) if (tableSteam[i].owner === old.group) tableSteam.splice(i, 1);
  }
  const used = new Set(tableDrinks.map((d) => d.slot));
  let slot = 0; while (used.has(slot) && slot < DRINK_SLOTS.length) slot++;
  const g = new THREE.Group(), [ox, oz] = DRINK_SLOTS[slot];
  g.position.set(t.x + ox, t.topY, t.z + oz);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.02, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh; };
  if (type === 'coffee') {
    add(new THREE.CylinderGeometry(0.085, 0.095, 0.012, 18), mat(0xfff8ec), 0, 0.006, 0);           // saucer
    add(new THREE.CylinderGeometry(0.058, 0.045, 0.07, 16), mat(0xfff8ec), 0, 0.047, 0);           // cup
    add(new THREE.CylinderGeometry(0.047, 0.047, 0.006, 16), mat(0x5a3418, { roughness: 0.35 }), 0, 0.079, 0); // coffee
    const handle = add(new THREE.TorusGeometry(0.028, 0.007, 6, 12), mat(0xfff8ec), 0.062, 0.05, 0); handle.rotation.y = Math.PI / 2;
    for (let i = 0; i < 3; i++) {                                                                  // steam wisps
      const sm = new THREE.Mesh(new THREE.SphereGeometry(0.022 + i * 0.005, 7, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 - i * 0.05, depthWrite: false }));
      sm.position.set(0.012 * Math.sin(i * 2.1), 0.11 + i * 0.055, 0.008 * Math.cos(i * 1.7));
      g.add(sm); tableSteam.push({ mesh: sm, baseY: sm.position.y, phase: i * 1.7, owner: g });
    }
  } else {
    add(new THREE.CylinderGeometry(0.062, 0.052, 0.012, 16), mat(0xf4ead8), 0, 0.006, 0);          // coaster
    add(new THREE.CylinderGeometry(0.052, 0.042, 0.14, 16, 1, true), mat(0xdff1f2, { transparent: true, opacity: 0.42, roughness: 0.1, side: THREE.DoubleSide }), 0, 0.082, 0); // glass
    add(new THREE.CylinderGeometry(0.045, 0.038, 0.095, 16), mat(0xf39a2b, { roughness: 0.35 }), 0, 0.062, 0);  // juice
    const straw = add(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 7), mat(0xe2604c), 0.022, 0.15, 0.012); straw.rotation.z = -0.28; straw.rotation.x = 0.12;
    const fruit = add(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 12), mat(0xffd24a, { roughness: 0.45 }), -0.05, 0.154, 0); fruit.rotation.z = Math.PI / 2; fruit.rotation.y = 0.3;
  }
  scene.add(g);
  tableDrinks.push({ type, slot, group: g });
}

// ---- resting on benches ('sit') / beach sun loungers ('lie') ----
// Interactable ids are 'benchN' / 'loungeN'; the prompt pool only carries one template each ('bench' / 'lounge').
function interactPromptKey(it) {
  if (!it) return '';
  if (it.id === 'dog') return dog.promptKey();   // 'dog' (pat the dog)
  if (it.kind === 'vehicle') return it.id;       // one prompt template per vehicle (bike1..bike3 / moto1..moto2)
  if (it.id.startsWith('bench')) return 'bench';
  if (it.id.startsWith('lounge')) return 'lounge';
  return it.id;
}
// the pet dog: single interaction — pat it. The player turns to face the dog, crouches and pats its head
// (the dog sits, squints, wags and hops happily for petHappy seconds).
function dogInteract() {
  if (game.mode !== 'walk' || player.resting) return;
  if (dog.promptKey() !== 'dog') return;
  if (!dog.pet()) return;
  player.faceToward(dog.pos.x, dog.pos.z, 1.05, 0.2);   // smooth turn (0.2 s) so the pat faces the dog
  audio.dogHappy(); audio.dogBark();
  player.playGesture('pet', 1.05);
  toast('dog-pet', 2400);
}
function startRest(it) {
  if (fishing.active) fishing.cancel('cancel');
  const kind = it.kind === 'lie' ? 'lie' : 'sit';
  player.setResting({ id: it.id, kind, x: it.seat.x, y: it.seat.y, z: it.seat.z, heading: it.seat.heading, exit: it.exit });
  if (kind === 'lie') guideCheck('lounge');
  keys.clear(); jumpQueued = false;
  hideInfo();
  audio.click();
  toast(kind === 'lie' ? 'rest-lie' : 'rest-sit', 2600);
}
// Stand the character back up next to the bench / lounger (front side, resolved out of any collider).
function standUp() {
  const r = player.resting; if (!r) return false;
  const ex = r.exit;
  player.endResting();
  const cand = { x: ex.x, z: ex.z };
  const feetY = walkH(cand.x, cand.z);
  col.resolve(cand, player.radius, feetY, player.stepUp);
  player.teleport(cand.x, cand.z, ex.heading);
  audio.click();
  toast('rest-up', 1400);
  return true;
}
// ---- swimming: climb ashore -------------------------------------------------
// Nearest standable spot within reach: scan 20 rays (up to 10 m) for the first point whose terrain is shallow
// (depth < 0.4 m → walkH > −0.4) and free of colliders. Returns { x, z } or null when out in open deep water.
const _shore = { x: 0, z: 0 };
function findShoreSpot(maxR = 10) {
  const px = player.pos.x, pz = player.pos.z;
  let best = null, bd = 1e9;
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a);
    for (let r = 0.7; r <= maxR; r += 0.7) {
      const x = px + cx * r, z = pz + cz * r;
      if (x < WORLD.minX + 0.5 || x > WORLD.maxX - 0.5 || z < WORLD.minZ + 0.5 || z > WORLD.maxZ - 0.5) break;
      const y = walkH(x, z);
      if (y < -0.4) continue;                         // still deep water (seabed below the shallow limit) → further along
      _shore.x = x; _shore.z = z;
      col.resolve(_shore, player.radius, y, player.stepUp);
      if (Math.hypot(_shore.x - x, _shore.z - z) > 0.05) break;   // a collider blocks this ray
      if (r < bd) { bd = r; best = { x, z }; }
      break;                                          // first standable point on this ray = the shore
    }
  }
  return best;
}
function trySwimAshore() {
  const s = game.shoreSpot || findShoreSpot();
  if (!s) return false;
  player.teleport(s.x, s.z, player.heading);   // clears swimming, stands the character on the sand / shallows
  audio.swimExit();
  swimFx.splash(s.x, s.z, 0.7);
  return true;
}
// ---- fishing: where can the rod be cast from here? ------------------------------------------------
// On foot (shore / pier / island beach), facing within ±≈80°: scan rays for the first water point with
// waterDepth > 0.7 m within 14 m; reject rays whose mid-point runs into a raised surface (pier deck etc.).
function findFishSpot() {
  if (game.mode !== 'walk' || player.resting || player.swimming || player.diving) return null;
  let best = null, bs = 1e9;
  for (let k = -8; k <= 8; k++) {
    const a = player.heading + k * 0.17;
    const dx = Math.sin(a), dz = Math.cos(a);
    for (let r = 1.2; r <= 14; r += 0.5) {
      const x = player.pos.x + dx * r, z = player.pos.z + dz * r;
      if (x < WORLD.minX + 0.5 || x > WORLD.maxX - 0.5 || z < WORLD.minZ + 0.5 || z > WORLD.maxZ - 0.5) break;
      const dpt = waterDepth(x, z);
      if (dpt > 0.7) {
        let blocked = false;
        for (let sm = 1.2; sm < r - 0.5; sm += 1.4) {
          const mx = player.pos.x + dx * sm, mz = player.pos.z + dz * sm;
          if (!isOnPier(mx, mz) && walkH(mx, mz) > player.pos.y + 0.45) { blocked = true; break; }
        }
        if (!blocked) { const score = r + Math.abs(k) * 0.8; if (score < bs) { bs = score; best = { x, z, depth: dpt }; } }
        break;
      }
    }
  }
  return best;
}
const fishCountEl = $('fish-count'), fishKindsEl = $('fish-kinds'), fishChip = $('fish-chip'), fishKindsMaxEl = $('fish-kinds-max');
if (fishKindsMaxEl) fishKindsMaxEl.textContent = String(fishing.kindsMax);
function updateFishChip() {
  const c = String(fishing.total), k = String(fishing.kinds);
  if (fishCountEl && fishCountEl.textContent !== c) fishCountEl.textContent = c;
  if (fishKindsEl && fishKindsEl.textContent !== k) fishKindsEl.textContent = k;
  if (fishChip) fishChip.classList.toggle('show', fishing.total > 0 || fishing.active);
}
function onFishingEvent(type, data) {
  const tgt = fishing.state.target;
  if (type === 'cast') { audio.fishCast(); toast('fish-cast', 2200); updateFishChip(); }
  else if (type === 'splash') { audio.fishSplash(); if (tgt) { swimFx.splash(tgt.x, tgt.z, 0.55); swimFx.ripple(tgt.x, tgt.z, 0.9); } }
  else if (type === 'bite') { audio.fishBite(); toast('fish-bite', 1800); if (tgt) swimFx.ripple(tgt.x, tgt.z, 0.8); }
  else if (type === 'reel') { audio.fishReel(); }
  else if (type === 'catch') {
    audio.fishCatch();
    toast('fish-catch', 4400, { name: data.species.name, kg: data.kg, cm: data.cm });
    if (tgt) { swimFx.splash(tgt.x, tgt.z, 0.8); swimFx.ripple(tgt.x, tgt.z, 1.2); }
    updateFishChip();
  } else if (type === 'empty') { audio.fishEmpty(); toast('fish-empty', 1900); updateFishChip(); }
  else if (type === 'miss') { audio.fishEmpty(); toast('fish-miss', 2100); updateFishChip(); }
  else if (type === 'cancel') { toast('fish-cancel', 1400); updateFishChip(); }
}
// Touch / click debounce for the interact button + prompt. 350 ms swallowed the tap right after an empty tap
// (tapping 互动 while walking up, before the prompt appeared → the next, real tap within 350 ms did nothing) and
// the re-board tap right after getting off. Now it's 200 ms and only armed by taps that actually did something;
// an empty tap (no target in reach) leaves the cooldown alone.
const INTERACT_COOLDOWN_MS = 200;
function tryInteract() {
  const now = performance.now();
  if (now < game.eCooldown) return;
  if (player.resting) { game.eCooldown = now + INTERACT_COOLDOWN_MS; standUp(); return; }
  if (game.mode === 'cruise') { game.eCooldown = now + INTERACT_COOLDOWN_MS; setCruise(false); audio.click(); return; }
  if (game.mode === 'riding') {
    const r = game.activeRide;
    if (r.canExit()) { game.eCooldown = now + INTERACT_COOLDOWN_MS; exitRide(); } else toast('ride-busy');
    return;
  }
  if (fishing.active) { game.eCooldown = now + INTERACT_COOLDOWN_MS; if (fishing.phase !== 'reeling') fishing.reel(); return; }
  const it = (game.fishSpot && game.nearest === DOG_IT) ? null : game.nearest;
  if (!it) {
    if (game.fishSpot && fishing.cast(game.fishSpot.x, game.fishSpot.z, game.fishSpot.depth)) { game.eCooldown = now + INTERACT_COOLDOWN_MS; return; }
    if (player.swimming) trySwimAshore();   // near the shore: E climbs out of the water
    return;
  }
  game.eCooldown = now + INTERACT_COOLDOWN_MS;
  switch (it.id) {
    case 'dog':
      dogInteract();
      break;
    case 'balloon':
      if (player.hasBalloons) { toast('balloon-have'); break; }
      player.setBalloons(true); audio.balloon();
      toast('balloon-got');
      guideCheck('balloon');
      break;
    case 'snack':
      audio.snack();
      toast('snack');
      guideCheck('snack');
      break;
    case 'coffee':
      audio.coffee();
      addDrinkToTable('coffee');
      toast('coffee');
      guideCheck('drink');
      break;
    case 'juice':
      audio.juice();
      addDrinkToTable('juice');
      toast('juice');
      guideCheck('drink');
      break;
    default: {
      if (it.kind === 'sit' || it.kind === 'lie') { startRest(it); break; }   // benches / sun loungers
      const ride = rides[it.id];
      if (!ride) break;
      // 第五轮：取消买票门槛——所有设施免费直接乘坐，不检查也不扣通票
      boardRide(ride);
      if (it.id === 'ferris') toast('ferris', 3600);
      else if (it.id === 'coaster') toast('coaster', 2400);
      else if (it.id === 'drop') toast('drop', 2600);
      else if (it.id === 'ferry') toast('ferry', 2600);
      else if (it.id === 'carousel') toast('carousel', 2600);
      else if (it.id === 'pendulum') toast('pendulum', 2600);
      else if (it.id === 'bumper') toast(isTouch ? 'bumper-touch' : 'bumper', 3200);
      else if (ride.kind === 'jetski') toast(ride.toastKey || 'jetski', 3200);
      else if (ride.kind === 'bike') toast(ride.isMoto ? (isTouch ? 'moto-start-touch' : 'moto-start') : (isTouch ? 'bike-start-touch' : 'bike-start'), 3400);
    }
  }
}

// click-to-inspect: pick the facility closest to the click in screen space
const _proj = new THREE.Vector3();
function pickFacilityAt(cx, cy) {
  if (game.mode !== 'walk') return;
  let best = null, bd = 60;
  for (const f of ctx.facilities) {
    const dx = f.x - camera.position.x, dz = f.z - camera.position.z; if (Math.hypot(dx, dz) > 160) continue;
    const dy = (f.kind === 'ride' ? 8 : 2.2) - camera.position.y;
    _proj.set(f.x, camera.position.y + dy, f.z).project(camera);
    if (_proj.z > 1 || _proj.z < -1) continue;
    const sx = (_proj.x * 0.5 + 0.5) * window.innerWidth, sy = (-_proj.y * 0.5 + 0.5) * window.innerHeight;
    const d = Math.hypot(sx - cx, sy - cy);
    if (d < bd) { bd = d; best = f; }
  }
  if (best) showInfo(best, true);   // clicked a facility in the scene → open pinned (stays until closed)
}

// cruise camera path
const cruiseCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 46, 152), new THREE.Vector3(-58, 40, 78), new THREE.Vector3(-92, 30, 6), new THREE.Vector3(-56, 34, -64),
  new THREE.Vector3(26, 28, -86), new THREE.Vector3(88, 16, -30), new THREE.Vector3(82, 20, 50), new THREE.Vector3(30, 28, 108),
], true, 'centripetal');
let cruiseT = 0;
function setCruise(on) {
  if (on) {
    if (game.mode === 'riding' && !(game.activeRide && game.activeRide.kind === 'bike')) return;
    dismountBike();   // cruising while on a rental bike: get off first, the bike stays parked where it is
    if (player.resting) standUp();   // end any bench / lounger rest before leaving walk mode
    if (player.swimming) { const s = player.lastShallow; player.teleport(s.x, s.z, s.heading); }   // leave the water first
    if (fishing.active) fishing.cancel('cancel');
    game.mode = 'cruise'; player.frozen = true; cruiseT = 0.02; audio.click(); toast('cruise');
  } else if (game.mode === 'cruise') {
    game.mode = 'walk'; player.frozen = false; cam.yaw = player.heading - Math.PI; cam.pitch = CAM_DEFAULT.pitch; cam.dist = CAM_DEFAULT.dist;
    cam.pos.set(player.pos.x + Math.sin(cam.yaw) * cam.dist, player.pos.y + 3.4, player.pos.z + Math.cos(cam.yaw) * cam.dist);
    cam.look.copy(player.pos).add(new THREE.Vector3(0, 1.5, 0));
  }
}

// ---------------------------------------------------------------- zones & HUD
function zoneName(x, z) {
  // offshore islands + the three-sided ring sea first (they sit outside the park); the pier deck stays "海风码头 · 栈桥"
  for (const isl of ISLANDS) if (islandNorm(x, z, isl) < 1.08) return isl.name;
  if (coastI(x, z) < -3.0 && !isOnPier(x, z) && !isOnFerryDock(x, z)) return '环岛外海';
  if (z < -110) return '北岸沙滩';
  if (z > 129.5) return '南岸沙滩';
  if (z > 114) return '入口广场 · 迎宾前庭';
  if (z >= 94 && Math.abs(x) <= 30) return '入口广场';
  if (z > -15 && Math.abs(x) <= 16) return '市集主街';
  if (x < -25) {
    if (Math.hypot(x + 62, z - 6) < 34) return '机械游乐区 · 海风之眼';
    if (Math.hypot(x + 79, z + 80) < 34 || (z < -28 && x < -40)) return '机械游乐区 · 怒海狂涛';
    if (Math.hypot(x + 108, z - 48) < 14) return '机械游乐区 · 海天极速';
    if (Math.hypot(x + 84, z - 52) < 20) return '机械游乐区 · 怒海摆锤';
    if (Math.hypot(x + 48, z - 47) < 15) return '机械游乐区 · 旋转木马';
    return '机械游乐区';
  }
  if (x >= 104 || (z >= 17 && z <= 23 && x >= 100)) return x >= 104 ? '海风码头 · 栈桥' : '金湾沙滩';
  if (x >= 52) return x > 92 && z < -78 ? '金湾沙滩 · 灯塔岬' : '金湾沙滩';
  if (x >= 44) return '海滨木栈道';
  if (x >= 30) return '滨海步道';
  return '中央花园';
}
// #zone is a static pool of 15 spans (one per zoneName() result): only the .on class flips, never textContent
const hudZonePool = [...document.querySelectorAll('#zone .zone-i')];
const zoneIdxByText = new Map(hudZonePool.map((el, i) => [el.textContent.trim(), i]));
let zoneShown = 0;
const hudFpsNum = $('fps-num');
const hudPrompt = $('prompt'), hudPromptText = $('prompt-text'), hudInfo = $('infocard'), hudLock = $('lockhint');
// #prompt-text is a static template pool; ride templates carry facility-name value nodes that are only written on change
const promptPool = new Map([...hudPromptText.querySelectorAll('.pr-i')].map((el) => [el.dataset.pr, el]));
const promptNames = [...hudPromptText.querySelectorAll('.pr-name')];
let promptShown = '';
// touch: interaction prompts are flash reminders — each new prompt (or a new ride / target) shows for 3 s and then
// fades out instead of sitting at the bottom/centre of the view for the whole ride. Same target sustained = no re-arm.
const TOUCH_PROMPT_MS = 3000;
let promptTouchSig = '', promptTouchUntil = 0;
let topLayoutDirty = true;   // touch: re-run layoutTouchTop() on the next frame after any reminder changes
const toastEl = $('toast');
const infoTip = $('fac-tip'), infoTipName = $('fac-tip-name'), infoClose = $('info-close');
// early jet ski boundary warning (top-centre): static label pool (border / shore) + a value node for the remaining
// distance in whole metres. Only classes flip; the value node is written only when the integer changes.
const jetWarnEl = $('jet-warn'), jetWarnDist = $('jet-warn-dist');
const jetWarnPool = new Map([...jetWarnEl.querySelectorAll('.jw-i')].map((el) => [el.dataset.w, el]));
const jetWarnShortPool = new Map([...jetWarnEl.querySelectorAll('.jw-s')].map((el) => [el.dataset.w, el]));
let jetWarnOn = false, jetWarnKind = '', jetWarnM = -1;
function updateJetWarn() {
  const r = game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'jetski' ? game.activeRide : null;
  const on = !!(r && r.warn);
  if (on !== jetWarnOn) {
    jetWarnOn = on;
    jetWarnEl.classList.toggle('on', on);
    document.body.classList.toggle('jet-warn-on', on);
    topLayoutDirty = true;
    if (!on) {
      for (const pool of [jetWarnPool, jetWarnShortPool]) if (jetWarnKind && pool.get(jetWarnKind)) pool.get(jetWarnKind).classList.remove('on');
      jetWarnKind = ''; jetWarnM = -1;
    }
  }
  if (!on) return;
  const kind = r.warnKind === 'shore' ? 'shore' : 'border';
  if (kind !== jetWarnKind) {
    for (const pool of [jetWarnPool, jetWarnShortPool]) {
      if (jetWarnKind && pool.get(jetWarnKind)) pool.get(jetWarnKind).classList.remove('on');
      pool.get(kind).classList.add('on');
    }
    jetWarnKind = kind;
    topLayoutDirty = true;
  }
  const m = Math.max(0, Math.ceil(r.edgeMargin));
  if (m !== jetWarnM) { jetWarnM = m; jetWarnDist.textContent = String(m); }
}
const infoKindEls = [...document.querySelectorAll('#info-kind .kind-i')];
const infoNameEl = $('info-name'), infoEnEl = $('info-en'), infoDescEl = $('info-desc');

// ---- facility info: capsule on first entering a facility radius → click to expand; scene click → pinned card
const INFO_AUTO_MS = 8000;
// touch: the passive facility-name capsule is a flash reminder like the prompt — shown once per entry for ~3.5 s
const TOUCH_TIP_MS = 3500;
const infoNote = { tipFac: null, tipDone: false, tipVisible: false, pinned: false, until: 0, tipUntil: 0, tipNameFor: null, tipPlaced: false, tipPlacedFor: null };
function infoAllowed() {
  return game.mode === 'walk' && !player.swimming && !nav.target && mapZoom <= MAP_ZOOM_MIN + 0.001 && !mmList.classList.contains('open');
}
// the capsule is a passive, non-clickable name hint at the top centre; --tip-drop pushes it just below the top HUD rows
// when a chip wraps into extra lines (e.g. translated zone names) so it never overlaps chips / brand / top-right buttons
function placeInfoTip() {
  infoTip.style.removeProperty('--tip-drop');
  if (!infoNote.tipVisible || isTouch) return;   // touch: layoutTouchTop() places the capsule in the top-centre stack
  const cs = getComputedStyle(infoTip);
  const gap = (parseFloat(cs.minHeight) || 44) * 0.15;
  const top0 = parseFloat(cs.top) || 0;
  const tr = infoTip.getBoundingClientRect();
  let bottom = 0;
  for (const el of document.querySelectorAll('.topright, .chiprow, .brand')) {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.right <= tr.left || r.left >= tr.right) continue;
    bottom = Math.max(bottom, r.bottom);
  }
  const drop = bottom + gap - top0;
  if (drop > 0.5) infoTip.style.setProperty('--tip-drop', drop.toFixed(1) + 'px');
}
function syncInfoUi() {
  const open = !!game.infoFac;
  if (open) infoNote.tipVisible = false;
  if (infoNote.tipVisible && infoNote.tipFac) {
    if (infoNote.tipNameFor !== infoNote.tipFac) { infoNote.tipNameFor = infoNote.tipFac; infoTipName.textContent = infoNote.tipFac.name; }
  }
  const wasShown = infoTip.classList.contains('show');
  infoTip.classList.toggle('show', infoNote.tipVisible);
  if (!infoNote.tipVisible) { if (infoNote.tipPlaced) { infoNote.tipPlaced = false; placeInfoTip(); } }
  else if (!wasShown || !infoNote.tipPlaced || infoNote.tipPlacedFor !== infoNote.tipFac) { infoNote.tipPlaced = true; infoNote.tipPlacedFor = infoNote.tipFac; placeInfoTip(); }
  hudInfo.classList.toggle('show', open);
  document.body.classList.toggle('info-open', open && isTouch);
  topLayoutDirty = true;
}
function showInfo(fac, pinned = false) {
  if (!fac) return;
  if (game.infoFac !== fac) {
    game.infoFac = fac;
    infoNameEl.textContent = fac.name;
    infoDescEl.textContent = fac.desc || '';
    infoEnEl.textContent = fac.en || '';
    const k = (fac.kind === 'ride' || fac.kind === 'shop' || fac.kind === 'service') ? fac.kind : 'landmark';
    for (const el of infoKindEls) el.classList.toggle('on', el.dataset.kind === k);
  }
  infoNote.pinned = !!pinned;
  infoNote.until = pinned ? 0 : performance.now() + INFO_AUTO_MS;
  syncInfoUi();
}
function hideInfo() {
  if (!game.infoFac) return;
  game.infoFac = null;
  infoNote.pinned = false;
  infoNote.until = 0;
  syncInfoUi();
}
function updateInfoTick(now) {
  // capsule: only on the first entry into a facility's radius, re-armed after leaving 1.25× radius;
  // never during rides/cruise, navigation, the enlarged map or the destination list
  if (game.mode !== 'walk' || player.swimming) {
    infoNote.tipFac = null; infoNote.tipDone = false; infoNote.tipVisible = false;
  } else {
    if (infoNote.tipFac) {
      const f = infoNote.tipFac;
      if (Math.hypot(player.pos.x - f.x, player.pos.z - f.z) > f.r * 1.25) {
        infoNote.tipFac = null; infoNote.tipDone = false; infoNote.tipVisible = false;
      }
    }
    let near = null, bd = 1e9;
    for (const f of ctx.facilities) { const d = Math.hypot(player.pos.x - f.x, player.pos.z - f.z); if (d < f.r && d < bd) { bd = d; near = f; } }
    if (near && near !== infoNote.tipFac) { infoNote.tipFac = near; infoNote.tipDone = false; infoNote.tipVisible = false; }
    const allowed = infoAllowed();
    if (!game.infoFac && infoNote.tipFac && allowed) {
      if (!infoNote.tipDone) { infoNote.tipDone = true; infoNote.tipVisible = true; infoNote.tipUntil = now + TOUCH_TIP_MS; }
    } else {
      infoNote.tipVisible = false;
    }
  }
  if (game.infoFac) {
    if (game.mode !== 'walk' || player.swimming) hideInfo();
    else if (!infoNote.pinned && now >= infoNote.until) hideInfo();
  }
  // touch: no re-arm while the same facility is sustained (tipDone stays true until leaving 1.25× radius)
  if (isTouch && infoNote.tipVisible && now >= infoNote.tipUntil) infoNote.tipVisible = false;
  syncInfoUi();
}
infoClose.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); hideInfo(); });
// any interaction inside the card keeps the 8s auto-collapse timer alive
for (const ev of ['pointerdown', 'pointermove', 'wheel', 'touchstart']) {
  hudInfo.addEventListener(ev, () => { if (game.infoFac && !infoNote.pinned) infoNote.until = performance.now() + INFO_AUTO_MS; }, { passive: true });
}
hudInfo.addEventListener('scroll', () => { if (game.infoFac && !infoNote.pinned) infoNote.until = performance.now() + INFO_AUTO_MS; }, { passive: true });

// minimap — zoom enlarges the map panel itself (1× corner minimap ↔ max centred big map + guide sidebar);
// navigation = walkway pathfinding (mapnav.js) + nav HUD arrow/distance + destination list + sidebar info
const mini = $('minimap'), mctx = mini.getContext('2d');
const MMSIZE = 880;
const mapWrap = mini.closest('.minimap-wrap');
const mapBg = document.createElement('canvas'); mapBg.width = mapBg.height = MMSIZE;
drawParkMap(mapBg, MMSIZE, { bg: '#22384f', border: '#f2b84b' });
function mapXY(wx, wz) { return navMapXY(wx, wz, MMSIZE); }
const KIND_COLOR = { ride: '#ff7a5c', shop: '#ffd166', service: '#ffffff', landmark: '#4fe0d0' };
const facilityColor = (kind) => KIND_COLOR[kind] || '#4fe0d0';

// ---- zoom: only two states, 1× (corner) and mapZoomMax() (enlarged panel + sidebar)
const MAP_ZOOM_MIN = 1;
let mapZoom = 1;
const mapZoomToggle = $('map-zoom-toggle'), mapZoomBadge = $('map-zoom-badge');
const mapOpenBtn = $('map-open-btn'), mapTip = $('map-tip');
// mirrors the CSS token --s: clamp(11.3px, 1.9vmin, 16px) and the 1× map size (12.6--s desktop / 9.8--s touch)
function mapScaleS() { return clamp(1.9 * Math.min(window.innerWidth, window.innerHeight) / 100, 11.3, 16); }
// biggest map that still fits the viewport together with the guide sidebar (width) and 90% of the short side (height)
function mapZoomMax() {
  const s = mapScaleS(), base = s * (isTouch ? 9.8 : 12.6);
  const pad = 1.4 * s + 2;                                  // panel padding + border
  const availH = window.innerHeight * 0.9 - pad;
  const availW = window.innerWidth * 0.94 - pad - s * 18.4 - 1; // sidebar 17--s + gap 0.7--s + divider padding 0.7--s + 1px
  return clamp(Math.min(availW, availH) / base, MAP_ZOOM_MIN, 6);
}
function isMapZoomed() { return mapZoom > MAP_ZOOM_MIN + 0.001; }
function isMapOverlayOpen() { return isMapZoomed() || mmList.classList.contains('open'); }
let mapWasZoomed = false;
// The zoom toggle is a single button; when the big map opens it stays fixed at the exact spot it had at 1×
// (pinned via --zx/--zy). Measure the 1× anchor by briefly leaving the zoomed layout (no paint happens in between).
function pinZoomToggleAnchor() {
  mapWrap.classList.remove('zoomed');
  document.body.classList.remove('map-zoomed', 'map-open');
  mapWrap.style.removeProperty('--zx');
  mapWrap.style.removeProperty('--zy');
  const r = mapZoomToggle.getBoundingClientRect();
  mapWrap.style.setProperty('--zx', r.left.toFixed(1) + 'px');
  mapWrap.style.setProperty('--zy', r.top.toFixed(1) + 'px');
  mapWrap.classList.add('zoomed');
  document.body.classList.add('map-zoomed', 'map-open');
}
function applyMapZoom() {
  mapWrap.style.setProperty('--mz', String(Math.round(mapZoom * 100) / 100));
  const zoomed = isMapZoomed(), wasZoomed = mapWasZoomed;
  mapWasZoomed = zoomed;
  mapWrap.classList.toggle('zoomed', zoomed);
  document.body.classList.toggle('map-zoomed', zoomed);
  document.body.classList.toggle('map-open', zoomed);
  if (zoomed) pinZoomToggleAnchor();            // keep the − button at the 1× + spot (also re-pins on resize)
  else { mapWrap.style.removeProperty('--zx'); mapWrap.style.removeProperty('--zy'); }
  mapOpenBtn.setAttribute('aria-pressed', String(zoomed));
  mapZoomBadge.textContent = `×${(Math.round(mapZoom * 10) / 10).toFixed(1)}`;
  // single toggle: + at 1× / − when enlarged (CSS swaps the static glyph spans); label mirrors the next action
  mapZoomToggle.setAttribute('aria-pressed', String(zoomed));
  mapZoomToggle.setAttribute('aria-label', zoomed ? '缩小地图' : '放大地图');
  mapZoomToggle.title = zoomed ? '缩小地图' : '放大地图';
  if (zoomed) {                                   // when enlarged, the sidebar list replaces the popup destination list
    if (mmList.classList.contains('open')) toggleDestList(false);
    updateSideDistances();
    syncRoving();
  } else if (wasZoomed && mapWrap.contains(document.activeElement)) {
    // leaving the big map (button / Esc) hands focus back to the 1× map entry
    sideFocusId = null;
    mapOpenBtn.focus({ preventScroll: true });
  }
  syncInfoUi();                                   // capsule never shows while the enlarged map is open
}
function setMapZoom(z) {
  const mx = mapZoomMax();
  const nz = (+z || 1) > (MAP_ZOOM_MIN + mx) / 2 ? mx : MAP_ZOOM_MIN;
  if (nz === mapZoom) return;
  const opening = nz > MAP_ZOOM_MIN + 0.001;
  mapZoom = nz;
  if (opening) { keys.clear(); jumpQueued = false; }
  applyMapZoom();
}
mapZoomToggle.addEventListener('click', () => setMapZoom(isMapZoomed() ? MAP_ZOOM_MIN : mapZoomMax()));
mini.addEventListener('wheel', (e) => {
  e.preventDefault(); e.stopPropagation();
  setMapZoom(e.deltaY < 0 ? mapZoomMax() : MAP_ZOOM_MIN);
}, { passive: false });

// ---- destinations & navigation state
const NAV_GROUPS = [['ride', '游乐设施'], ['landmark', '地标'], ['service', '服务'], ['shop', '摊位']];
const navTargets = buildNavTargets(ctx.facilities, ctx.interactables);
const navById = new Map(navTargets.map((t) => [t.id, t]));
const facById = new Map(ctx.facilities.map((f) => [f.id, f]));
// rental points get their own coral badge on the map / lists (see vehicles.js — two 租车点)
const RENTAL_COLOR = '#ff8a5c';
const targetColor = (t) => (t.icon === 'rental' ? RENTAL_COLOR : facilityColor(t.kind));
const nav = { target: null, endpoint: null, arriveR: 0, waypoints: null, routeFrom: null, routeAt: 0, geomDist: 0, nextX: 0, nextZ: 0, arrowDeg: 0 };
const navHud = $('nav-hud'), navArrow = $('nav-arrow'), navNameEl = $('nav-name'), navDistHud = $('nav-dist'), navDistNum = $('nav-dist-num'), navCancel = $('nav-cancel');
const mmListBtn = $('mm-list-btn'), mmList = $('mm-list'), mmListRows = $('mm-list-rows'), mmListClose = $('mm-list-close');
const navEmptyEl = $('map-nav-empty'), navActiveEl = $('map-nav-active');
const sideNameEl = $('map-nav-name'), sideEnEl = $('map-nav-en'), sideDescEl = $('map-nav-desc'), sideDistEl = $('map-nav-dist'), sideDistNum = $('map-nav-dist-num');
const sideListEl = $('map-dest-list');
const sideRows = new Map();        // id -> { btn, kmNum, t }

// sidebar rows (only visible beside the enlarged map), grouped by kind
(function buildSidebar() {
  const frag = document.createDocumentFragment();
  for (const [kind, label] of NAV_GROUPS) {
    const items = navTargets.filter((t) => t.kind === kind);
    if (!items.length) continue;
    const h = document.createElement('div'); h.className = 'map-dest-group'; h.textContent = label; frag.appendChild(h);
    for (const t of items) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'map-dest'; btn.dataset.id = t.id; btn.tabIndex = -1;
      const dot = document.createElement('i'); dot.style.background = targetColor(t);
      const nm = document.createElement('span'); nm.className = 'map-dest-name'; nm.textContent = t.name;
      const km = document.createElement('span'); km.className = 'map-dest-km';
      const kmNum = document.createElement('b'); kmNum.className = 'km-num';
      const kmUnit = document.createElement('span'); kmUnit.className = 'unit'; kmUnit.textContent = ' m';
      km.append(kmNum, kmUnit);
      btn.append(dot, nm, km);
      btn.addEventListener('click', () => toggleDestination(t.id));
      sideRows.set(t.id, { btn, kmNum, t });
      frag.appendChild(btn);
    }
  }
  sideListEl.appendChild(frag);
})();
// popup destination list beside the 1× minimap
(function buildMmList() {
  for (const t of navTargets) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'mm-item'; btn.dataset.id = t.id; btn.tabIndex = -1;
    btn.setAttribute('aria-current', 'false');
    const dot = document.createElement('i'); dot.className = 'mm-dot'; dot.style.background = targetColor(t);
    const name = document.createElement('span'); name.className = 'mm-item-name'; name.textContent = t.name;
    const dist = document.createElement('span'); dist.className = 'mm-item-dist';
    const distNum = document.createElement('b'); distNum.className = 'mm-item-num';
    const distUnit = document.createElement('span'); distUnit.className = 'unit'; distUnit.textContent = ' m';
    dist.append(distNum, distUnit);
    btn.append(dot, name, dist);
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      selectDestination(t.id); toggleDestList(false);
    });
    mmListRows.appendChild(btn);
  }
})();

function updateListDistances() {
  const px = player.pos.x, pz = player.pos.z;
  for (const btn of mmListRows.children) {
    const t = navById.get(btn.dataset.id); if (!t) continue;
    const n = btn.querySelector('.mm-item-num');
    if (n) n.textContent = String(Math.round(Math.hypot(t.ex - px, t.ez - pz)));
  }
}
function updateSideDistances() {
  const px = player.pos.x, pz = player.pos.z;
  for (const o of sideRows.values()) o.kmNum.textContent = String(Math.round(Math.hypot(o.t.ex - px, o.t.ez - pz)));
}
function toggleDestList(force) {
  const wasOpen = mmList.classList.contains('open');
  let show = force === undefined ? !wasOpen : !!force;
  // touch 1× has no 目的地 button: the popup is desktop-only (destinations live in the enlarged map's sidebar)
  if (show && isTouch && !isMapZoomed()) show = false;
  mmList.classList.toggle('open', show);
  document.body.classList.toggle('mm-list-open', show);
  mmListBtn.setAttribute('aria-expanded', String(show));
  mmListBtn.classList.toggle('on', show);
  if (show) { keys.clear(); jumpQueued = false; updateListDistances(); syncRoving(); }
  else if (wasOpen && mmList.contains(document.activeElement) && !isTouch) mmListBtn.focus({ preventScroll: true });
  syncInfoUi();   // capsule stays hidden while the destination list is open
}
mmListBtn.addEventListener('click', () => toggleDestList());
mmListClose.addEventListener('click', () => toggleDestList(false));
navCancel.addEventListener('click', () => cancelNav(true));
// touch: the compact strip has no facility name — it reads arrow + distance only, and the whole strip is a cancel
// target (bigger hit area than the small × circle). The × handler runs first and clears .on, so no double toast.
navHud.addEventListener('click', () => { if (isTouch && navHud.classList.contains('on')) cancelNav(true); });

// ---- keyboard focus management for both destination lists (sidebar when zoomed, popup when 1×)
// roving tabindex: exactly one row per list is tabbable; ↑/↓/Home/End move focus, Enter activates (native button click)
let sideFocusId = null, mmFocusId = null;
const sideListBtns = () => Array.from(sideListEl.querySelectorAll('.map-dest'));
const mmItemBtns = () => Array.from(mmListRows.children);
function setRoving(btns, activeBtn) { for (const b of btns) b.tabIndex = b === activeBtn ? 0 : -1; }
function syncRoving() {
  const s = sideListBtns();
  if (s.length) setRoving(s, s.find((b) => b.dataset.id === sideFocusId) || s.find((b) => nav.target && b.dataset.id === nav.target.id) || s[0]);
  const m = mmItemBtns();
  if (m.length) setRoving(m, m.find((b) => b.dataset.id === mmFocusId) || m.find((b) => nav.target && b.dataset.id === nav.target.id) || m[0]);
}
function activeMapList() {
  if (isMapZoomed()) return { kind: 'side', btns: sideListBtns() };
  if (mmList.classList.contains('open')) return { kind: 'mm', btns: mmItemBtns() };
  return null;
}
function focusMapRow(btn, kind) {
  if (!btn) return false;
  const btns = kind === 'side' ? sideListBtns() : mmItemBtns();
  setRoving(btns, btn);
  if (kind === 'side') sideFocusId = btn.dataset.id; else mmFocusId = btn.dataset.id;
  try { btn.focus({ preventScroll: true }); } catch (_) { btn.focus(); }
  if (btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest' });
  return true;
}
function preferredRow(btns, lastId) {
  return (nav.target && btns.find((b) => b.dataset.id === nav.target.id)) || btns.find((b) => b.dataset.id === lastId) || btns[0];
}
function moveMapListFocus(c) {
  const al = activeMapList(); if (!al || !al.btns.length) return false;
  let i = al.btns.indexOf(document.activeElement);
  if (i < 0) i = al.btns.indexOf(preferredRow(al.btns, al.kind === 'side' ? sideFocusId : mmFocusId));
  if (i < 0) i = 0;
  if (c === 'Home') i = 0;
  else if (c === 'End') i = al.btns.length - 1;
  else if (c === 'ArrowUp') i = Math.max(0, i - 1);
  else if (c === 'ArrowDown') i = Math.min(al.btns.length - 1, i + 1);
  return focusMapRow(al.btns[i], al.kind);
}
function activateMapListFocus() {
  const al = activeMapList(); if (!al || !al.btns.length) return false;
  // when a row itself has focus, the browser's native Enter → click already activates it (no double toggle)
  if (document.activeElement && al.btns.includes(document.activeElement)) return false;
  const btn = preferredRow(al.btns, al.kind === 'side' ? sideFocusId : mmFocusId);
  if (!btn) return false;
  btn.click();
  return true;
}
function mapFocusShortcut() {
  if (isMapZoomed()) {
    sideFocusId = null;
    setMapZoom(MAP_ZOOM_MIN);       // applyMapZoom hands focus back to the 1× map entry button
    mapOpenBtn.focus({ preventScroll: true });
    return;
  }
  setMapZoom(mapZoomMax());         // clears held movement keys
  const btns = sideListBtns();
  focusMapRow(preferredRow(btns, null), 'side');
}
function mapListShortcut() {
  if (isMapZoomed()) {
    focusMapRow(sideListBtns()[0], 'side');   // zoomed: the sidebar is the list — focus its first row
    return;
  }
  if (isTouch) return;   // touch 1× has no destination popup: the list lives in the enlarged map's sidebar (+ / pinch / F)
  const show = !mmList.classList.contains('open');
  toggleDestList(show);
  if (show) focusMapRow(preferredRow(mmItemBtns(), mmFocusId), 'mm');
  else mmListBtn.focus({ preventScroll: true });
}
function handleMapEsc() {
  if (mmList.classList.contains('open')) { toggleDestList(false); if (!isTouch) mmListBtn.focus({ preventScroll: true }); return true; }
  if (isMapZoomed()) {
    const ae = document.activeElement;
    if (ae && sideListEl.contains(ae)) {   // first Esc: step out of the list, second Esc: close the big map
      if (ae.dataset && ae.dataset.id) sideFocusId = ae.dataset.id;
      if (ae.blur) ae.blur();
      return true;
    }
    sideFocusId = null;
    setMapZoom(MAP_ZOOM_MIN);
    mapOpenBtn.focus({ preventScroll: true });
    return true;
  }
  return false;
}
mapOpenBtn.addEventListener('click', () => mapFocusShortcut());

function refreshNavUi() {
  const active = !!nav.target;
  navHud.classList.toggle('on', active);
  document.body.classList.toggle('navigating', active);
  if (active) {
    const f = facById.get(nav.target.id);
    const distNum = String(Math.max(0, Math.round(nav.geomDist)));
    if (navNameEl.textContent !== nav.target.name) navNameEl.textContent = nav.target.name;
    navDistNum.textContent = distNum;
    navArrow.style.transform = `rotate(${nav.arrowDeg.toFixed(1)}deg)`;
    if (sideNameEl.textContent !== nav.target.name) sideNameEl.textContent = nav.target.name;
    const en = (f && f.en) || '', desc = (f && f.desc) || '';
    if (sideEnEl.textContent !== en) sideEnEl.textContent = en;
    if (sideDescEl.textContent !== desc) sideDescEl.textContent = desc;
    sideDistNum.textContent = distNum;
  }
  navActiveEl.classList.toggle('on', active);
  navEmptyEl.classList.toggle('on', !active);
  for (const [id, o] of sideRows) {
    const on = active && nav.target.id === id;
    o.btn.classList.toggle('on', on);
    o.btn.setAttribute('aria-current', String(on));
  }
  for (const btn of mmListRows.children) {
    const on = active && btn.dataset.id === nav.target.id;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-current', String(on));
  }
  if (mmList.classList.contains('open')) updateListDistances();
  if (mapZoom > MAP_ZOOM_MIN + 0.001) updateSideDistances();
  syncInfoUi();   // capsule never pops while navigating
}
const _navDir = new THREE.Vector3();
const NAV_LOOKAHEAD = 6;   // metres along the path the arrow points at (smooth, never points backwards)
// drop leading route nodes that sit behind the player (going via them would be a detour)
function trimRouteFrom(wp, px, pz) {
  let i = 0;
  while (i + 1 < wp.length) {
    const a = wp[i], b = wp[i + 1];
    const viaA = Math.hypot(px - a[0], pz - a[1]) + Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (viaA > Math.hypot(px - b[0], pz - b[1]) + 1.0) i += 1;
    else break;
  }
  return i > 0 ? wp.slice(i) : wp;
}
// point on the player → waypoints polyline about NAV_LOOKAHEAD metres ahead of the player
function lookaheadPoint(wp, px, pz) {
  let rem = NAV_LOOKAHEAD, ax = px, az = pz;
  for (const q of wp) {
    const seg = Math.hypot(q[0] - ax, q[1] - az);
    if (seg < 1e-4) { ax = q[0]; az = q[1]; continue; }
    if (seg >= rem) { const f = rem / seg; return [ax + (q[0] - ax) * f, az + (q[1] - az) * f]; }
    rem -= seg; ax = q[0]; az = q[1];
  }
  return [ax, az];
}
function updateNav(t, force = false) {
  if (!nav.target) return;
  const px = player.pos.x, pz = player.pos.z;
  const dx = nav.endpoint.x - px, dz = nav.endpoint.z - pz;
  nav.geomDist = Math.hypot(dx, dz);
  if (game.mode === 'walk' && nav.geomDist <= nav.arriveR) { completeNav(); return; }
  const moved = !nav.routeFrom || Math.hypot(px - nav.routeFrom.x, pz - nav.routeFrom.z) > 2.5;
  if (force || !nav.waypoints || moved || t - nav.routeAt > 0.9) {
    const r = buildRoute(px, pz, nav.endpoint.x, nav.endpoint.z);
    nav.routeFrom = { x: px, z: pz }; nav.routeAt = t;
    nav.waypoints = trimRouteFrom(r.waypoints, px, pz);
  } else {
    nav.waypoints = trimRouteFrom(nav.waypoints, px, pz);
  }
  const wp = nav.waypoints;
  while (wp.length > 1 && Math.hypot(px - wp[0][0], pz - wp[0][1]) < 2.2) wp.shift();
  // point the arrow at a look-ahead point on the path instead of the nearest graph node (which can sit behind the player)
  const nxt = lookaheadPoint(wp, px, pz);
  nav.nextX = nxt[0]; nav.nextZ = nxt[1];
  const vx = nxt[0] - px, vz = nxt[1] - pz;
  // bearing relative to the actual camera view direction (horizontal), so it also stays right while riding / cruising
  camera.getWorldDirection(_navDir);
  let fxv = _navDir.x, fzv = _navDir.z;
  const fl = Math.hypot(fxv, fzv);
  if (fl < 1e-4) { fxv = -Math.sin(cam.yaw); fzv = -Math.cos(cam.yaw); } else { fxv /= fl; fzv /= fl; }
  // right vector = (-fz, fx); 0° = straight ahead, +90° = to the right (clockwise)
  nav.arrowDeg = Math.atan2(-fzv * vx + fxv * vz, fxv * vx + fzv * vz) * 180 / Math.PI;
  if (navHud.classList.contains('on')) {
    const distNum = String(Math.max(0, Math.round(nav.geomDist)));
    if (navDistNum.textContent !== distNum) navDistNum.textContent = distNum;
    if (sideDistNum.textContent !== distNum) sideDistNum.textContent = distNum;
    navArrow.style.transform = `rotate(${nav.arrowDeg.toFixed(1)}deg)`;
  }
  if (mapZoom > MAP_ZOOM_MIN + 0.001) updateSideDistances();
}
function selectDestination(id) {
  const t = navById.get(id); if (!t) return false;
  nav.target = t; nav.endpoint = { x: t.ex, z: t.ez }; nav.arriveR = t.arriveR;
  nav.waypoints = null; nav.routeFrom = null; nav.routeAt = 0;
  nav.geomDist = Math.hypot(t.ex - player.pos.x, t.ez - player.pos.z);
  updateNav(elapsed, true);
  refreshNavUi();
  audio.click();
  return true;
}
function toggleDestination(id) {
  if (nav.target && nav.target.id === id) { cancelNav(false); return; }
  selectDestination(id);
}
function cancelNav(announce = false) {
  if (!nav.target) return false;
  const name = nav.target.name;
  nav.target = null; nav.endpoint = null; nav.arriveR = 0; nav.waypoints = null; nav.routeFrom = null; nav.geomDist = 0;
  refreshNavUi();
  if (announce) toast('nav-cancel', 1800, { name });
  return true;
}
function completeNav() {
  if (!nav.target) return;
  const name = nav.target.name;
  nav.target = null; nav.endpoint = null; nav.arriveR = 0; nav.waypoints = null; nav.routeFrom = null; nav.geomDist = 0;
  refreshNavUi();
  toast('nav-arrive', 2800, { name });
}
$('map-nav-clear').addEventListener('click', () => cancelNav(true));

// nearest destination marker within 22 CSS px of a client point (shared by click/tap and mouse hover)
function findTargetAt(clientX, clientY) {
  const rect = mini.getBoundingClientRect(); if (!rect.width) return null;
  const b = clientToBacking(clientX, clientY, rect, MMSIZE);
  const hitR = 22 * MMSIZE / rect.width;   // 22 CSS px in backing pixels
  let best = null, bd = Infinity;
  for (const t of navTargets) {
    const p = mapXY(t.x, t.z), d = Math.hypot(p.X - b.x, p.Z - b.y);
    if (d <= hitR && d < bd) { bd = d; best = t; }
  }
  return best;
}
// click / tap a facility marker on the minimap (either size) to navigate there
function hitTestMapTarget(clientX, clientY) {
  const best = findTargetAt(clientX, clientY);
  if (best) { if (mmList.classList.contains('open')) toggleDestList(false); toggleDestination(best.id); return best.id; }
  return null;
}

// desktop mouse hover: highlight the marker under the cursor on the canvas + show its name in #map-tip, cursor pointer
let mapHover = null;
function setMapHover(t) {
  const id = t ? t.id : null;
  if (id === mapHover) return;
  mapHover = id;
  mini.style.cursor = id ? 'pointer' : '';
  if (t) { mapTip.textContent = t.name; mapTip.hidden = false; }
  else { mapTip.hidden = true; mapTip.textContent = ''; }
  drawMinimap(elapsed);   // repaint at once instead of waiting for the 10 Hz HUD tick
}
mini.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;      // touch uses tap, never hover
  if (mapPts.size) { setMapHover(null); return; }   // dragging / pinching: no hover highlight
  setMapHover(findTargetAt(e.clientX, e.clientY));
});
mini.addEventListener('pointerleave', () => setMapHover(null));
mini.addEventListener('pointercancel', () => setMapHover(null));

applyMapZoom();
refreshNavUi();

// pinch toggles the two zoom states (touch); a single tap picks a destination marker
const mapPts = new Map();
let lastPinchD = 0, mapTap = null, mapPinched = false;
mini.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  try { mini.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  mapPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (mapPts.size === 1) { mapTap = { x: e.clientX, y: e.clientY, moved: 0 }; mapPinched = false; }
  if (mapPts.size === 2) {
    const [a, b] = [...mapPts.values()];
    lastPinchD = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    mapPinched = true;
    document.body.classList.add('map-pinching');
  }
});
mini.addEventListener('pointermove', (e) => {
  if (!mapPts.has(e.pointerId)) return;
  const prev = mapPts.get(e.pointerId);
  if (mapTap) mapTap.moved += Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y);
  mapPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (mapPts.size === 2 && lastPinchD > 0) {
    const [a, b] = [...mapPts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    if (d > lastPinchD * 1.12 && mapZoom < mapZoomMax() - 0.01) setMapZoom(mapZoomMax());
    else if (d < lastPinchD * 0.88 && mapZoom > MAP_ZOOM_MIN + 0.001) setMapZoom(MAP_ZOOM_MIN);
    lastPinchD = d;
  }
});
const mapPtEnd = (e) => { mapPts.delete(e.pointerId); if (mapPts.size < 2) { lastPinchD = 0; document.body.classList.remove('map-pinching'); } };
mini.addEventListener('pointerup', (e) => {
  const tap = mapPts.size === 1 && mapTap && mapTap.moved < 10 && !mapPinched;
  mapPtEnd(e);
  if (tap) hitTestMapTarget(e.clientX, e.clientY);
  if (mapPts.size === 0) mapTap = null;
});
mini.addEventListener('pointercancel', mapPtEnd);
mini.addEventListener('lostpointercapture', mapPtEnd);
mini.addEventListener('contextmenu', (e) => e.preventDefault());

// true horizontal facing of the player rig (world matrix +z axis): follows the seat/vehicle while riding
const _fwd3 = new THREE.Vector3();
function playerFacing() {
  player.root.updateWorldMatrix(true, false);
  const e = player.root.matrixWorld.elements;
  let x = e[8], z = e[10];
  const l = Math.hypot(x, z);
  if (l < 1e-5) return { x: Math.sin(player.heading), z: Math.cos(player.heading) };
  return { x: x / l, z: z / l };
}
function mapArrowAngle() {
  const f = playerFacing();
  camera.getWorldDirection(_fwd3);
  let cx = _fwd3.x, cz = _fwd3.z;
  if (Math.hypot(cx, cz) < 1e-4) { cx = -Math.sin(cam.yaw); cz = -Math.cos(cam.yaw); }
  // canvas rotation angle: the arrow is drawn pointing +X; heading / camera angle = atan2(z, x)
  return { headingDeg: +(Math.atan2(f.z, f.x) * 180 / Math.PI).toFixed(2), camDeg: +(Math.atan2(cz, cx) * 180 / Math.PI).toFixed(2) };
}

// always the whole park; backing store is 880px so the enlarged panel stays sharp.
// No text labels, crowd dots, tree hints or always-on pulse rings — only facility dots (from navTargets) and the active route.
function drawMinimap(t) {
  mctx.clearRect(0, 0, MMSIZE, MMSIZE);
  mctx.drawImage(mapBg, 0, 0);
  const k = mapZoom > MAP_ZOOM_MIN + 0.001 ? 1.55 : 1;   // bigger markers on the enlarged map
  // jet ski navigable-sea boundary (the arena box the boat cannot leave): dashed frame, coral + thicker while the
  // early boundary warning is active so the player can see where the limit is before hitting it
  const jetRide = rides.jetski;
  if (jetRide && jetRide.arena) {
    const ar = jetRide.arena;
    const b0 = mapXY(ar.minX, ar.minZ), b1 = mapXY(ar.maxX, ar.maxZ);
    const hot = game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'jetski' && game.activeRide.warn;
    mctx.save();
    mctx.setLineDash([16, 10]);
    mctx.lineWidth = (hot ? 6.5 : 4.2) * k;
    mctx.strokeStyle = hot ? 'rgba(255,150,110,0.96)' : 'rgba(255,222,160,0.62)';
    mctx.strokeRect(b0.X, b0.Z, b1.X - b0.X, b1.Z - b0.Z);
    mctx.restore();
  }
  // walkway route (solid gold line with dark casing; no dashed lines or labels)
  if (nav.target && nav.waypoints && nav.waypoints.length) {
    const pts = [[player.pos.x, player.pos.z], ...nav.waypoints];
    mctx.save(); mctx.lineJoin = 'round'; mctx.lineCap = 'round';
    const trace = () => {
      mctx.beginPath();
      for (let i = 0; i < pts.length; i += 1) {
        const q = mapXY(pts[i][0], pts[i][1]);
        if (i) mctx.lineTo(q.X, q.Z); else mctx.moveTo(q.X, q.Z);
      }
    };
    mctx.strokeStyle = 'rgba(16,38,63,0.84)'; mctx.lineWidth = 12.8 * k; trace(); mctx.stroke();
    mctx.strokeStyle = '#f2b84b'; mctx.lineWidth = 6.8 * k; trace(); mctx.stroke();
    mctx.restore();
  }
  // navigable facility markers (the wide zone dot is not a destination); rental points draw as a bigger bike badge below
  for (const ft of navTargets) {
    if (ft.icon === 'rental') continue;
    const p = mapXY(ft.x, ft.z);
    mctx.fillStyle = facilityColor(ft.kind);
    mctx.beginPath(); mctx.arc(p.X, p.Z, 8.4 * k, 0, 7); mctx.fill();
    mctx.strokeStyle = 'rgba(16,38,63,0.9)'; mctx.lineWidth = 3 * k; mctx.stroke();
    if (nav.target && nav.target.id === ft.id) {
      const on = 0.5 + 0.5 * Math.sin(t * 5);
      mctx.strokeStyle = `rgba(242,184,75,${0.75 + 0.25 * on})`; mctx.lineWidth = 4.4 * k;
      mctx.beginPath(); mctx.arc(p.X, p.Z, (14.8 + on * 2.4) * k, 0, 7); mctx.stroke();
    }
  }
  // rental-point badges (租车点（南）/（北）): coral disc + white bicycle glyph so both bays stand out on the minimap
  for (const ft of navTargets) {
    if (ft.icon !== 'rental') continue;
    const p = mapXY(ft.x, ft.z), rr = 15 * k;
    mctx.fillStyle = 'rgba(16,38,63,0.95)'; mctx.beginPath(); mctx.arc(p.X, p.Z, rr + 3.2 * k, 0, 7); mctx.fill();
    mctx.fillStyle = RENTAL_COLOR; mctx.beginPath(); mctx.arc(p.X, p.Z, rr, 0, 7); mctx.fill();
    mctx.strokeStyle = '#fff6e0'; mctx.lineWidth = 2.6 * k; mctx.lineCap = 'round'; mctx.lineJoin = 'round';
    mctx.beginPath();
    mctx.arc(p.X - rr * 0.36, p.Z + rr * 0.16, rr * 0.28, 0, 7);
    mctx.moveTo(p.X + rr * 0.08, p.Z + rr * 0.16); mctx.arc(p.X + rr * 0.36, p.Z + rr * 0.16, rr * 0.28, 0, 7);
    mctx.moveTo(p.X - rr * 0.36, p.Z + rr * 0.16); mctx.lineTo(p.X - rr * 0.08, p.Z - rr * 0.26); mctx.lineTo(p.X + rr * 0.2, p.Z - rr * 0.26); mctx.lineTo(p.X + rr * 0.36, p.Z + rr * 0.16);
    mctx.moveTo(p.X + rr * 0.2, p.Z - rr * 0.26); mctx.lineTo(p.X - rr * 0.36, p.Z + rr * 0.16);
    mctx.stroke();
    if (nav.target && nav.target.id === ft.id) {
      const on = 0.5 + 0.5 * Math.sin(t * 5);
      mctx.strokeStyle = `rgba(242,184,75,${0.75 + 0.25 * on})`; mctx.lineWidth = 4.4 * k;
      mctx.beginPath(); mctx.arc(p.X, p.Z, rr + (5 + on * 2.4) * k, 0, 7); mctx.stroke();
    }
  }
  // hovered marker (desktop mouse): cream highlight ring + name tooltip anchored above the dot
  if (mapHover) {
    const ht = navById.get(mapHover);
    if (ht) {
      const hp = mapXY(ht.x, ht.z);
      const hr = 20 + 1.4 * Math.sin(t * 6);
      mctx.strokeStyle = 'rgba(16,38,63,0.85)'; mctx.lineWidth = 8 * k;
      mctx.beginPath(); mctx.arc(hp.X, hp.Z, hr * k, 0, 7); mctx.stroke();
      mctx.strokeStyle = '#fff6e0'; mctx.lineWidth = 4.4 * k;
      mctx.beginPath(); mctx.arc(hp.X, hp.Z, hr * k, 0, 7); mctx.stroke();
      const rect = mini.getBoundingClientRect();
      if (rect.width && !mapTip.hidden) {
        const lx = clamp(hp.X * rect.width / MMSIZE, rect.width * 0.16, rect.width * 0.84);
        mapTip.style.left = `${lx.toFixed(1)}px`;
        mapTip.style.top = `${(hp.Z * rect.height / MMSIZE).toFixed(1)}px`;
      }
    } else { mapHover = null; mini.style.cursor = ''; mapTip.hidden = true; mapTip.textContent = ''; }
  }
  // destination pin at the endpoint (boarding / entrance spot)
  if (nav.target && nav.endpoint) {
    const p = mapXY(nav.endpoint.x, nav.endpoint.z), pulse = 0.5 + 0.5 * Math.sin(t * 5);
    mctx.strokeStyle = `rgba(255,209,102,${0.55 + 0.35 * pulse})`; mctx.lineWidth = 5.6 * k;
    mctx.beginPath(); mctx.arc(p.X, p.Z, (22 + pulse * 6) * k, 0, 7); mctx.stroke();
    mctx.fillStyle = '#e2604c'; mctx.strokeStyle = '#fff6e0'; mctx.lineWidth = 4 * k;
    mctx.beginPath(); mctx.arc(p.X, p.Z, 11 * k, 0, 7); mctx.fill(); mctx.stroke();
  }
  // player arrow + view cone: true facing = the player root's world +z axis projected on XZ (works while seated on
  // the jet ski, where player.heading is no longer updated); view sector = the real camera forward direction.
  const p = mapXY(player.pos.x, player.pos.z);
  const fa = playerFacing();
  const fx2 = fa.x, fz2 = fa.z;
  const ang = mapArrowAngle().camDeg * Math.PI / 180;
  const grad = mctx.createRadialGradient(p.X, p.Z, 8, p.X, p.Z, 140);
  grad.addColorStop(0, 'rgba(255,220,140,0.42)'); grad.addColorStop(1, 'rgba(255,220,140,0)');
  mctx.fillStyle = grad; mctx.beginPath(); mctx.moveTo(p.X, p.Z); mctx.arc(p.X, p.Z, 140, ang - 0.55, ang + 0.55); mctx.closePath(); mctx.fill();
  mctx.save(); mctx.translate(p.X, p.Z); mctx.rotate(Math.atan2(fz2, fx2)); mctx.scale(k, k);
  mctx.fillStyle = '#ffe9b0'; mctx.strokeStyle = '#10263f'; mctx.lineWidth = 6;
  mctx.beginPath(); mctx.moveTo(26, 0); mctx.lineTo(-18, 16); mctx.lineTo(-8, 0); mctx.lineTo(-18, -16); mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.restore();
  // frame
  mctx.strokeStyle = '#f2b84b'; mctx.lineWidth = 12; mctx.strokeRect(6, 6, MMSIZE - 12, MMSIZE - 12);
  // north marker
  mctx.fillStyle = '#10263f'; mctx.beginPath(); mctx.arc(MMSIZE - 68, 68, 44, 0, 7); mctx.fill();
  mctx.fillStyle = '#f2b84b'; mctx.font = '900 52px Georgia,serif'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle'; mctx.fillText('N', MMSIZE - 68, 70);
}

// ---------------------------------------------------------------- main loop
let lastT = performance.now();
let elapsed = 0, fpsAcc = 0, fpsFrames = 0, fpsT = 0;
let hudT = 0, wasGround = true, wasSwimming = false, swimStrokeT = 0, swimRippleT = 0;
let wasDiving = false, wasDivingBubbles = false, diveBubbleT = 0, diveOverlayShown = -1, bodySwimming = false, bodyDiving = false;
const diveOverlay = $('dive-overlay'), oxygenEl = $('oxygen'), oxygenBar = $('oxygen-bar'), jumpBtnEl = $('btn-jump');
let oxygenShown = false, oxygenLow = false, oxygenPct = -1;
const _desiredPos = new THREE.Vector3(), _desiredLook = new THREE.Vector3(), _tgt = new THREE.Vector3(), _off = new THREE.Vector3(), _viewDir = new THREE.Vector3();
const _probe = { x: 0, z: 0 };

function collideCam(tx, ty, tz, pos) {
  // height-aware: the probe carries its own Y so the camera flies above low props (planters, benches, fences, hedges,
  // bins) instead of being yanked in close to the player — only tall obstacles (walls, gate pillars, poles, trees,
  // sign boards, …) shorten the boom.
  const topY = pos.y, dy = topY - ty;
  for (const f of [1, 0.86, 0.74, 0.62, 0.5, 0.38, 0.26]) {
    _probe.x = tx + (pos.x - tx) * f; _probe.z = tz + (pos.z - tz) * f;
    const px = _probe.x, pz = _probe.z;
    col.resolve(_probe, 0.3, -Infinity, 0.62, ty + dy * f);
    if (Math.hypot(_probe.x - px, _probe.z - pz) < 0.05) { pos.set(_probe.x, ty + dy * f, _probe.z); break; }
  }
  const hh = walkH(pos.x, pos.z);
  // over the sea (terrain below the waterline) keep the camera above the waves (≥ 0.85 m); land is unchanged
  const floor = hh < 0 ? Math.max(hh + 0.45, 0.85) : hh + 0.45;
  if (pos.y < floor) pos.y = floor;
}

// ---------------------------------------------------------------- touch top reminder slot
// Touch keeps reminders out of the middle of the view: everything lives in the top strip (above 33 % of the viewport).
//  - #jet-warn leaves the centre column and becomes a compact pill in the left chip area (under the chiprow, right of
//    the minimap + zoom capsule).
//  - #prompt / #toast / #fac-tip share ONE slot in priority order (prompt > toast > fac-tip): one reminder at a time,
//    or two only when the second one still ends above 32 % of the viewport height. The others are hidden by class
//    (`.suppressed` — opacity/visibility only, node stays in the DOM for translation).
//  - each reminder tries the top-centre position first (pushed below the static top HUD rows when they intersect) and
//    falls back to the left band (under the chiprow, right of the minimap column) when centred would end too low.
// Desktop rules are untouched (this function only runs on touch).
function layoutTopY(el) {
  let y = 0, n = el;
  while (n && n !== document.body) { y += n.offsetTop; n = n.offsetParent; }
  return y;
}
function elShown(el) {
  if (!el) return false;
  const cs = getComputedStyle(el);
  return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
}
function rectInside(r) { return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }
function layoutTouchTop() {
  if (!isTouch) return;
  // enlarged map open: it owns the screen; keep the reminders at their CSS defaults (hidden under the map panel)
  if (mapWrap.classList.contains('zoomed') || document.body.classList.contains('map-open')) {
    for (const [el, prop] of [[jetWarnEl, '--jw-left'], [jetWarnEl, '--jw-top'], [jetWarnEl, '--jw-maxw'], [hudPrompt, '--pr-drop'], [hudPrompt, '--pr-shift'], [toastEl, '--toast-drop'], [infoTip, '--tip-drop'], [infoTip, '--tip-shift']]) el.style.removeProperty(prop);
    for (const el of [hudPrompt, toastCur, infoTip]) if (el) { el.classList.remove('suppressed'); el.style.removeProperty('max-width'); }
    if (toastCur) toastCur.style.removeProperty('--toast-shift');
    return;
  }
  const vw = window.innerWidth, vh = window.innerHeight;
  const s = (parseFloat(getComputedStyle(hudPrompt).fontSize) || 14.1) / 1.25;   // mirrors --s (font-size is 1.25 * --s)
  const gap = Math.max(2, s * 0.35);
  const limit1 = vh * 0.33, limit2 = vh * 0.32;
  const blockers = [];
  for (const el of document.querySelectorAll('.topright, .chiprow, .brand, #backlib, .minimap-wrap, .map-zoom-ctl, #nav-hud')) {
    if (!elShown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0.5 && r.height > 0.5) blockers.push(rectInside(r));
  }
  // ---- #jet-warn: compact pill in the left chip area (under the chiprow, right of the minimap column)
  for (const prop of ['--jw-left', '--jw-top', '--jw-maxw']) jetWarnEl.style.removeProperty(prop);
  if (jetWarnEl.classList.contains('on')) {
    let colRight = 0, chipBottom = 0, trLeft = vw;
    for (const el of document.querySelectorAll('.minimap-wrap, .map-zoom-ctl')) {
      if (!elShown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0.5 && r.top < vh * 0.5) colRight = Math.max(colRight, r.right);
    }
    for (const el of document.querySelectorAll('.chiprow')) {
      if (!elShown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.height > 0.5) chipBottom = Math.max(chipBottom, r.bottom);
    }
    for (const el of document.querySelectorAll('.topright')) {
      if (!elShown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0.5) trLeft = Math.min(trLeft, r.left);
    }
    const jwLeft = colRight + gap;
    const cap = Math.min(s * 14.2, 200);
    const maxW = Math.max(72, Math.min(cap, trLeft - gap - jwLeft));
    const jwTop = chipBottom > 0 ? chipBottom + gap : s * 4.4;
    jetWarnEl.style.setProperty('--jw-left', jwLeft.toFixed(1) + 'px');
    jetWarnEl.style.setProperty('--jw-top', jwTop.toFixed(1) + 'px');
    jetWarnEl.style.setProperty('--jw-maxw', maxW.toFixed(1) + 'px');
    const jr = jetWarnEl.getBoundingClientRect();
    if (jr.width > 0.5 && jr.height > 0.5) blockers.push(rectInside(jr));
  }
  // ---- reminder slot
  const clearPlace = (c) => {
    c.target.style.removeProperty(c.drop);
    c.shiftTarget.classList.remove('suppressed');
    c.shiftTarget.style.removeProperty(c.varName);
    c.shiftTarget.style.removeProperty('max-width');
  };
  const cands = [];
  const mk = (el, target, drop, shiftTarget, varName, visible) => ({ el, target, drop, shiftTarget, varName, visible });
  cands.push(mk(hudPrompt, hudPrompt, '--pr-drop', hudPrompt, '--pr-shift', hudPrompt.classList.contains('show')));
  cands.push(mk(toastCur, toastEl, '--toast-drop', toastCur, '--toast-shift', !!toastCur && toastCur.classList.contains('on')));
  cands.push(mk(infoTip, infoTip, '--tip-drop', infoTip, '--tip-shift', infoTip.classList.contains('show')));
  for (const c of cands) if (c.el) clearPlace(c);
  const pushDown = (top, left, right, h) => {
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      for (const b of blockers) {
        if (right <= b.left || left >= b.right) continue;
        if (top < b.bottom + gap && top + h > b.top - gap) { top = b.bottom + gap; moved = true; }
      }
      if (!moved) break;
    }
    return top;
  };
  // Geometry is read from the layout box, not from the transformed rect: the reminders animate `transform`
  // (200 ms ease-out), so getBoundingClientRect() would return a mid-transition position while we re-measure
  // every HUD tick. All three reminders sit at CSS left:50% (or left:0 in the 50% #toast box) and are centred by
  // translate(-50%), so their untransformed centre is always vw/2 and only width/height matter.
  const tryPlace = (c, limit) => {
    const baseTop = layoutTopY(c.target);
    let r = c.el.getBoundingClientRect(), w = r.width, h = r.height;
    if (w <= 0.5 || h <= 0.5) return null;
    // 1) top-centre (pushed below whatever static top HUD it intersects)
    let left = (vw - w) / 2;
    let top = pushDown(baseTop, left, left + w, h);
    if (top >= 0 && top + h <= limit) {
      if (top - baseTop > 0.5) c.target.style.setProperty(c.drop, (top - baseTop).toFixed(1) + 'px');
      return { left, right: left + w, top, bottom: top + h };
    }
    c.target.style.removeProperty(c.drop);
    // 2) left band (under the chiprow, right of the minimap column, left of the top-right buttons)
    let bandLeft = 0, bandRight = vw;
    for (const el of document.querySelectorAll('.minimap-wrap, .map-zoom-ctl')) {
      if (!elShown(el)) continue;
      const rr = el.getBoundingClientRect();
      if (rr.width > 0.5 && rr.top < vh * 0.5) bandLeft = Math.max(bandLeft, rr.right);
    }
    for (const el of document.querySelectorAll('.topright')) {
      if (!elShown(el)) continue;
      const rr = el.getBoundingClientRect();
      if (rr.width > 0.5) bandRight = Math.min(bandRight, rr.left);
    }
    bandLeft += gap; bandRight -= gap;
    const bandW = bandRight - bandLeft;
    if (bandW < 60) return null;
    c.shiftTarget.style.setProperty('max-width', bandW.toFixed(1) + 'px');
    r = c.el.getBoundingClientRect(); w = r.width; h = r.height;
    if (w <= 0.5 || h <= 0.5) { c.shiftTarget.style.removeProperty('max-width'); return null; }
    c.shiftTarget.style.setProperty(c.varName, (bandLeft - (vw - w) / 2).toFixed(1) + 'px');
    top = pushDown(baseTop, bandLeft, bandLeft + w, h);
    if (top >= 0 && top + h <= limit) {
      if (top - baseTop > 0.5) c.target.style.setProperty(c.drop, (top - baseTop).toFixed(1) + 'px');
      return { left: bandLeft, right: bandLeft + w, top, bottom: top + h };
    }
    c.shiftTarget.style.removeProperty('max-width');
    c.shiftTarget.style.removeProperty(c.varName);
    c.target.style.removeProperty(c.drop);
    return null;
  };
  let shown = 0, stopped = false;
  for (const c of cands) {
    if (!c.el || !c.visible) continue;
    if (stopped) { c.shiftTarget.classList.add('suppressed'); continue; }
    const res = shown < 2 ? tryPlace(c, shown === 0 ? limit1 : limit2) : null;
    if (res) { blockers.push(res); shown++; }
    else {
      c.shiftTarget.classList.add('suppressed');
      if (shown > 0) stopped = true;   // keep only the higher-priority reminder(s) already placed
    }
  }
}

function frame() {
  requestAnimationFrame(frame);
  const nowT = performance.now();
  const dt = Math.min(Math.max(0.0001, (nowT - lastT) / 1000), 0.05); lastT = nowT;
  elapsed += dt;
  const now = performance.now();
  readInput();

  // --- night blend ---
  game.night += (game.nightTarget - game.night) * Math.min(1, dt * 1.6);
  if (Math.abs(game.night - game.nightTarget) < 0.002) game.night = game.nightTarget;
  game.noon += (game.noonTarget - game.noon) * Math.min(1, dt * 1.5);
  if (Math.abs(game.noon - game.noonTarget) < 0.002) game.noon = game.noonTarget;
  const night = game.night, noon = game.noon, dayK = 1 - noon;
  for (const [k, d, n] of NIGHT_EMISSIVE) { const m = M[k]; if (m) m.emissiveIntensity = (d + (n - d) * night) * Math.max(0, dayK); }
  // light show runs before the rides loop so the lighthouse beam picks up the current show level / colour
  show.update(dt, elapsed, night, game.timeIdx === 1);
  const sw = show.level, sbeat = show.beat;
  glow.material.opacity = night * 0.85 * dayK * (1 + 0.3 * sw * sbeat);
  for (const o of nightLights) { const I = o.base * night * dayK * (1 + 0.12 * sw * sbeat); o.l.intensity = I; }
  // one shared visibility gate for every night light (see NIGHT_LIGHT_ON above) – never per-light thresholds
  setNightLightsVisible(night > NIGHT_LIGHT_ON);
  scene.environmentIntensity = (0.55 - 0.35 * night) + 0.3 * noon;

  // --- gameplay ---
  // no food/drink buffs any more: player.boost / player.jumpSpeed keep their passive defaults (0 / 5.6)
  for (const st of tableSteam) { st.mesh.position.y = st.baseY + Math.sin(elapsed * 1.6 + st.phase) * 0.012; st.mesh.material.opacity = Math.max(0.06, 0.2 + 0.07 * Math.sin(elapsed * 1.1 + st.phase)); }
  // resting on a bench / sun lounger: any movement input or the jump key stands back up. The input that
  // woke the character is swallowed for this frame so they never move or jump while seated — normal
  // walking resumes from the next frame if the key is still held.
  if (player.resting) {
    const joyMove = inp.mf !== undefined && Math.hypot(inp.mf, inp.ms || 0) > 0.15;
    if (inp.f || inp.b || inp.l || inp.r || inp.jump || joyMove) {
      inp.f = inp.b = inp.l = inp.r = inp.jump = inp.run = false; inp.mf = undefined; inp.ms = undefined; jumpQueued = false;
      standUp();
    }
  }
  if (game.boost > 0) game.boost = Math.max(0, game.boost - dt);
  if (game.mode === 'riding' && game.activeRide) {
    game.activeRide.update(dt, elapsed, inp);   // bumper reads the driving input from here
    if (game.activeRide.done) exitRide();
  }
  // player arm reaction on the drop tower / pendulum: same `excite` curve the NPC riders use (grip → arms up in a V,
  // body lifts with the free fall); every other ride / state passes null → plain seated / walking pose untouched.
  {
    const ar = game.mode === 'riding' && game.activeRide ? game.activeRide : null;
    if (ar && ar.id === 'drop') {
      const up = clamp(((ar.excite || 0) - 0.35) / 0.4, 0, 1);
      player.setRideAction({ up, lift: up, spread: 1 });
    } else if (ar && ar.id === 'pendulum') {
      const up = clamp(((ar.excite || 0) - 0.08) / 0.78, 0, 1);
      player.setRideAction({ up, lift: 0, spread: 1 });
    } else player.setRideAction(null);
  }
  player.update(dt, game.mode === 'walk' ? inp : { f: false, b: false, l: false, r: false, run: false, jump: false }, cam.yaw, elapsed);
  // --- swimming feedback: enter / exit splash + stroke ripples & swish (only while actually walking the beach) ---
  if (player.swimming !== wasSwimming) {
    if (game.mode === 'walk' && !player.resting) {
      if (player.swimming) { audio.swimEnter(); swimFx.splash(player.pos.x, player.pos.z, 1); }
      else { audio.swimExit(); swimFx.splash(player.pos.x, player.pos.z, 0.5); }
    }
    wasSwimming = player.swimming;
  }
  if (player.swimming && game.mode === 'walk') {
    const sp = player.speed;
    if (sp > 0.5) {
      swimRippleT -= dt;
      if (swimRippleT <= 0) { swimRippleT = sp > 2.8 ? 0.26 : 0.42; swimFx.ripple(player.pos.x, player.pos.z, sp > 2.8 ? 1.15 : 0.9); }
      swimStrokeT -= dt;
      if (swimStrokeT <= 0) { swimStrokeT = sp > 2.8 ? 0.3 : 0.46; audio.swimStroke(sp > 2.8); }
    } else {
      swimStrokeT -= dt;
      if (swimStrokeT <= 0) { swimStrokeT = 1.1; swimFx.ripple(player.pos.x, player.pos.z, 0.72); audio.swimTread(); }   // treading: ring + soft scull
    }
  }
  swimFx.update(dt, elapsed);
  // underwater life: fish schools (scatter from the player), swaying seaweed, drifting jellyfish
  reef.update(dt, elapsed, night, player);
  // --- fishing: cancel when the player walks / jumps / leaves walk mode; otherwise step the bobber & timers ---
  if (fishing.active) {
    // cancel on leaving walk mode, jumping, any move input (keys / joystick) or being displaced > 1.5 m
    // (a passing visitor nudging the player must not reel the line in)
    const moveIntent = inp.f || inp.b || inp.l || inp.r || (inp.mf !== undefined && Math.hypot(inp.mf, inp.ms || 0) > 0.12);
    if (game.mode !== 'walk' || player.resting || player.swimming || player.diving) fishing.cancel('cancel');
    else if (!player.onGround || moveIntent || Math.hypot(player.pos.x - fishing.state.origin.x, player.pos.z - fishing.state.origin.z) > 1.5) fishing.cancel('cancel');
  }
  fishing.update(dt, elapsed, night);
  // --- diving feedback: overlay, muffled audio, bubbles & oxygen bar; body classes drive the touch button label ---
  if (player.swimming !== bodySwimming) { bodySwimming = player.swimming; document.body.classList.toggle('swimming', player.swimming); }
  if (player.diving !== bodyDiving) { bodyDiving = player.diving; document.body.classList.toggle('diving', player.diving); }
  if (player.diving !== wasDiving) {
    if (player.diving) { toast('dive-on', 2000); }
    else if (wasDiving) { audio.dive(false); toast(player.oxygen <= 0.01 ? 'dive-low' : 'dive-off', 1700); }
    wasDiving = player.diving;
  }
  if (diveOverlay) {
    const ov = +(player.diveBlend * 0.9).toFixed(3);
    if (ov !== diveOverlayShown) { diveOverlayShown = ov; diveOverlay.style.opacity = String(ov); }
  }
  audio.setUnderwater(player.diveBlend);
  if (player.diving) {
    diveBubbleT -= dt;
    if (diveBubbleT <= 0) {
      diveBubbleT = 0.32;
      player.root.updateMatrixWorld(true);
      const e = player.rig.head.matrixWorld.elements;
      swimFx.bubble(e[12], e[13] + 0.15, e[14]);
      if (Math.random() < 0.6) audio.bubble();
    }
  } else if (wasDivingBubbles) {
    // burst of bubbles when breaking the surface
    player.root.updateMatrixWorld(true);
    const e = player.rig.head.matrixWorld.elements;
    for (let i = 0; i < 5; i++) swimFx.bubble(e[12] + (Math.random() - 0.5) * 0.5, waveY(e[12], e[14], elapsed) - 0.3, e[14] + (Math.random() - 0.5) * 0.5);
  }
  wasDivingBubbles = player.diving;
  // the active ride was already stepped above — don't double-step it here
  for (const r of rides.list) if (r !== game.activeRide) r.update(dt, elapsed, night);
  headlights.update(dt, elapsed, night, player.pos, game.activeRide);
  crowd.update(dt, elapsed);
  parade.update(dt, elapsed, night, sw);
  stageShow.update(dt, elapsed);
  rideRiders.update(dt, elapsed);
  // A: crowd collision — the player is shoved out of any visitor's personal space, then re-resolved against the static colliders
  if (game.mode === 'walk' && !player.resting) {
    const npcs = crowd.npcs;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i]; const dx = player.pos.x - n.x, dz = player.pos.z - n.z; const rr = 0.34 + 0.3 * n.scale;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && player.pos.y - Math.max(0, walkH(n.x, n.z)) < 0.55) {
        const d = Math.sqrt(d2);
        if (d > 1e-4) { player.pos.x = n.x + dx / d * rr; player.pos.z = n.z + dz / d * rr; }
        else { player.pos.x = n.x + Math.sin(n.heading) * rr; player.pos.z = n.z + Math.cos(n.heading) * rr; }
        col.resolve(player.pos, player.radius, player.pos.y, player.stepUp);
        game.npcPush++;
      }
    }
  }
  // the pet dog trails the player (waits in place while riding / cruising; snaps back if left behind).
  // While the player cycles / rides a motorcycle it keeps following like on foot — snap() catches it up if left behind.
  const dogMode = game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'bike' ? 'walk' : game.mode;
  dog.update(dt, elapsed, dogMode);
  env.update(dt, player.pos, night, noon);
  fountain.update(dt, elapsed, night, show.visual);
  sea.update(dt, elapsed, night, noon);
  if (wasGround === false && player.onGround) audio.land();
  wasGround = player.onGround;
  // music proximity: nearest light-show anchor / the moving parade group (radii + falloff live in audio.js)
  let showDist = 1e9;
  for (let i = 0; i < SHOW_AUDIO_ANCHORS.length; i++) {
    const an = SHOW_AUDIO_ANCHORS[i], ddx = player.pos.x - an[0], ddz = player.pos.z - an[1], dd = Math.hypot(ddx, ddz);
    if (dd < showDist) showDist = dd;
  }
  let paradeDist = 1e9;
  if (parade.running || parade.level > 0.01) { const ap = parade.audioPos(); paradeDist = Math.hypot(player.pos.x - ap.x, player.pos.z - ap.z); }
  audio.update(dt, { rideId: game.mode === 'riding' && game.activeRide ? game.activeRide.id : null, coasterSpeed: rides.coaster.speedNow || 0, dropT: game.activeRide && game.activeRide.id === 'drop' ? game.activeRide.tNow || 0 : 0, jetskiSpeed: game.activeRide && game.activeRide.kind === 'jetski' ? game.activeRide.speedNow : 0, bikeSpeed: game.activeRide && game.activeRide.kind === 'bike' ? game.activeRide.speedNow : 0, ferrisDist: Math.hypot(player.pos.x + 62, player.pos.z - 6), carouselDist: Math.hypot(player.pos.x + 48, player.pos.z - 47), showDist, paradeDist, stageDist: Math.hypot(player.pos.x - 73, player.pos.z + 62), showLevel: show.level, showT: show.t, showActive: show.want, paradeLevel: parade.level, paradeT: parade.t, paradeRunning: parade.running, stageLevel: stageShow.level, stageT: stageShow.t, stageActive: stageShow.want });

  // --- prompt / interaction target (static template pool → toggle .on, never rewrite whole sentences) ---
  const restingNow = !!player.resting;
  game.nearest = game.mode === 'walk' && !restingNow ? findNearestInteractable() : null;
  // swimming: is there a shore within reach the E / 互动 key can climb out onto?
  game.shoreSpot = game.mode === 'walk' && !restingNow && player.swimming ? findShoreSpot() : null;
  // fishing: offered while standing on shore / pier / island facing water (only when nothing else is nearer)
  // fishing wins over the pet dog (it follows you to the pier): ignore the dog as a blocker when facing water
  game.fishSpot = !fishing.active && game.mode === 'walk' && !restingNow && !player.swimming && (!game.nearest || game.nearest === DOG_IT) ? findFishSpot() : null;
  const shorePrompt = !game.nearest && !!game.shoreSpot;
  let promptKey = '', promptName = '';
  if (restingNow) {
    promptKey = 'rest-up';
  } else if (isTouch) {
    if (game.mode === 'riding' && game.activeRide) {
      const r = game.activeRide;
      if (r.id === 'carousel') promptKey = 'carousel-touch';
      else if (r.id === 'bumper') promptKey = 'bumper-touch';
      else if (r.kind === 'bike') promptKey = r.isMoto ? 'moto-touch' : 'bike-touch';
      else { promptKey = 'ride-touch'; promptName = r.name; }
    } else if (game.mode === 'walk' && game.nearest) {
      promptKey = interactPromptKey(game.nearest);
    } else if (game.mode === 'walk' && shorePrompt) {
      promptKey = 'swim-ashore';
    } else if (game.mode === 'cruise') promptKey = 'cruise-touch';
  } else if (game.mode === 'riding' && game.activeRide) {
    const r = game.activeRide;
    if (r.id === 'carousel') promptKey = 'carousel-desk';
    else if (r.id === 'bumper') promptKey = 'bumper-desk';
    else if (r.kind === 'bike') promptKey = r.isMoto ? 'moto-desk' : 'bike-desk';
    else { promptKey = 'ride-desk'; promptName = r.name; }
  } else if (game.mode === 'walk' && game.nearest) {
    promptKey = interactPromptKey(game.nearest);
  } else if (game.mode === 'walk' && shorePrompt) {
    promptKey = 'swim-ashore';
  } else if (game.mode === 'cruise') promptKey = 'cruise-desk';
  if (game.fishSpot && game.nearest === DOG_IT) promptKey = '';   // fishing beats the dog when standing at a fishable water edge
  if (fishing.active && !restingNow) promptKey = fishing.phase === 'bite' ? 'fish-bite' : 'fish-reel';
  else if (!promptKey && game.mode === 'walk' && !restingNow && game.fishSpot) promptKey = 'fish-cast';
  if (promptKey && !promptPool.has(promptKey)) promptKey = '';
  // oxygen bar: visible while diving or while the breath meter is refilling; hidden by 清屏 through #hud
  if (oxygenEl) {
    const showOx = player.swimming && (player.diving || player.oxygen < player.oxygenMax - 0.05);
    if (showOx !== oxygenShown) { oxygenShown = showOx; oxygenEl.classList.toggle('show', showOx); }
    if (showOx) {
      const pct = Math.round((player.oxygen / player.oxygenMax) * 100);
      const low = pct <= 25;
      if (low !== oxygenLow) { oxygenLow = low; oxygenEl.classList.toggle('low', low); }
      if (pct !== oxygenPct) { oxygenPct = pct; if (oxygenBar) oxygenBar.style.transform = `scaleX(${(pct / 100).toFixed(3)})`; }
    }
  }
  if (promptKey !== promptShown) {
    if (promptShown) promptPool.get(promptShown).classList.remove('on');
    if (promptKey) promptPool.get(promptKey).classList.add('on');
    promptShown = promptKey;
  }
  if (promptKey && promptName) for (const n of promptNames) if (n.textContent !== promptName) n.textContent = promptName;
  game.promptKey = promptKey;
  game.prompt = promptKey ? promptPool.get(promptKey).textContent : '';
  if (isTouch) {
    const sig = promptKey ? promptKey + '|' + promptName : '';
    if (sig !== promptTouchSig) {
      promptTouchSig = sig;
      promptTouchUntil = sig ? now + TOUCH_PROMPT_MS : 0;
    }
  }

  // --- camera ---
  let smooth = 16;
  if (game.freeCam) {
    _desiredPos.copy(game.freeCam.pos); _desiredLook.copy(game.freeCam.look); smooth = 30;
  } else if (game.mode === 'riding' && game.activeRide) {
    game.activeRide.camera(_desiredPos, _desiredLook);
    if (rideLook.yaw || rideLook.pitch) {
      // orbit the ride's camera around its look target: drag to look around, relative to the ride
      _off.copy(_desiredPos).sub(_desiredLook);
      const r = _off.length();
      const az = Math.atan2(_off.x, _off.z) + rideLook.yaw;
      const el = clamp(Math.asin(clamp(_off.y / r, -1, 1)) + rideLook.pitch, -0.3, 1.25);
      _desiredPos.set(_desiredLook.x + Math.sin(az) * Math.cos(el) * r, _desiredLook.y + Math.sin(el) * r, _desiredLook.z + Math.cos(az) * Math.cos(el) * r);
      if (_desiredPos.y < 1.0) _desiredPos.y = 1.0;
    }
    // drop 16: tight enough to ride the 35 m/s fall 1:1-ish (≈2.2 m / 0.06 s lag) yet smooth through the catch;
    // pendulum 18: stays on the gondola's arc (up to 19 m/s at the bottom) without whipping
    smooth = game.activeRide.id === 'coaster' ? 9 : game.activeRide.id === 'drop' ? 16 : game.activeRide.id === 'bumper' ? 8 : game.activeRide.id === 'pendulum' ? 18 : game.activeRide.kind === 'jetski' ? (game.activeRide.camSmooth || 7) : game.activeRide.kind === 'bike' ? 8 : 4.5;
  } else if (game.mode === 'cruise') {
    cruiseT = (cruiseT + dt / 66) % 1;
    cruiseCurve.getPointAt(cruiseT, _desiredPos);
    cruiseCurve.getPointAt((cruiseT + 0.045) % 1, _desiredLook);
    _desiredLook.y = Math.max(2, _desiredLook.y * 0.32);
    _desiredLook.x = _desiredLook.x * 0.4; _desiredLook.z = _desiredLook.z * 0.4;
    smooth = 2.2;
  } else {
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    _tgt.set(player.pos.x + cy * 0.42, player.pos.y + 1.52 - 0.55 * player.swimBlend + 0.35 * player.diveBlend, player.pos.z - sy * 0.42);
    _desiredPos.set(_tgt.x + sy * cp * cam.dist, _tgt.y + sp * cam.dist + 0.25, _tgt.z + cy * cp * cam.dist);
    const lookY = _tgt.y + 0.05;
    _desiredLook.set(_tgt.x, lookY, _tgt.z);
    // requested view direction (ideal orbit position → look target); cam.pitch < 0 means looking up at the sky
    _viewDir.copy(_desiredLook).sub(_desiredPos);
    const viewLen = _viewDir.length(); _viewDir.divideScalar(viewLen);
    collideCam(_tgt.x, _tgt.y, _tgt.z, _desiredPos);
    if (cam.pitch < 0) {
      // the floor/collider clamp can keep the camera from dipping under the character; keep the requested
      // upward elevation by looking along _viewDir from wherever the camera ended up (continuous at the
      // clamp boundary, where direction-to-target and _viewDir are identical)
      const hd = Math.hypot(_desiredPos.x - _tgt.x, _desiredPos.z - _tgt.z);
      const eWant = Math.asin(clamp(_viewDir.y, -1, 1));
      const eActual = Math.atan2(lookY - _desiredPos.y, hd);
      if (eWant > eActual + 1e-4) _desiredLook.copy(_desiredPos).addScaledVector(_viewDir, viewLen);
    }
    smooth = 15;
  }
  const a = 1 - Math.exp(-smooth * dt);
  cam.pos.lerp(_desiredPos, a); cam.look.lerp(_desiredLook, Math.min(1, a * 1.25));
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  const dropDive = game.mode === 'riding' && game.activeRide && game.activeRide.id === 'drop' ? (game.activeRide.dive || 0) : 0;
  const jetFov = game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'jetski' ? clamp(game.activeRide.speedNow / (game.activeRide.maxF || 14), 0, 1) * (game.activeRide.fovAdd || 6) : 0;
  const bikeFov = game.mode === 'riding' && game.activeRide && game.activeRide.kind === 'bike' ? clamp(game.activeRide.speedNow / (game.activeRide.isMoto ? 14.5 : 7.2), 0, 1) * (game.activeRide.isMoto ? 8 : 4) : 0;
  const wantFov = game.mode === 'riding' && game.activeRide && game.activeRide.id === 'coaster' ? 70 : game.mode === 'cruise' ? 54 : 58 + 10 * dropDive + jetFov + bikeFov;
  if (Math.abs(camera.fov - wantFov) > 0.05) { camera.fov += (wantFov - camera.fov) * Math.min(1, dt * (dropDive > 0 ? 8 : 3)); camera.updateProjectionMatrix(); }

  // --- HUD (throttled to ~10 Hz) ---
  hudT += dt;
  if (hudT > 0.1) {
    hudT = 0;
    const z = zoneName(player.pos.x, player.pos.z);
    if (z !== game.zone) {
      game.zone = z;
      if (guideIslandZones.has(z)) guideCheck('island');
      const zi = zoneIdxByText.get(z);
      if (zi !== undefined && zi !== zoneShown) { hudZonePool[zoneShown].classList.remove('on'); hudZonePool[zi].classList.add('on'); zoneShown = zi; }
    }
    const fpsTxt = String(Math.round(game.fpsAvg));
    if (hudFpsNum.textContent !== fpsTxt) hudFpsNum.textContent = fpsTxt;
    // touch: the prompt only shows for 3 s after it changes (desktop keeps it while the prompt key is active);
    // while riding, the departure toast already carries the control hints, so the "点「互动」下车" prompt stays out
    // of the top slot (the 互动 button still pulses via game.promptKey)
    const promptVisible = !!game.promptKey && !(isTouch && game.mode === 'riding') && (!isTouch || now < promptTouchUntil);
    if (hudPrompt.classList.contains('show') !== promptVisible) {
      hudPrompt.classList.toggle('show', promptVisible);
      topLayoutDirty = true;
    }
    btnInteract.classList.toggle('ready', !!game.promptKey);
    refreshShowUi();
    if (now >= game.toastUntil && toastCur) hideToast();
    // facility info: capsule on first entry, click to expand, 8s idle auto-collapse, pinned when clicked in scene
    updateInfoTick(now);
    updateJetWarn();
    hudLock.classList.toggle('show', game.mode === 'walk' && !isTouch && !hudHidden);
    if (nav.target) updateNav(elapsed);
    if (mmList.classList.contains('open')) updateListDistances();
    drawMinimap(elapsed);
    topLayoutDirty = true;
  }
  if (isTouch && topLayoutDirty) { topLayoutDirty = false; layoutTouchTop(); }

  // --- render + stats ---
  renderer.render(scene, camera);
  fpsAcc += dt; fpsFrames++; fpsT += dt;
  if (fpsAcc >= 0.5) { game.fpsAvg = fpsFrames / fpsAcc; game.frameMs = (fpsAcc / fpsFrames) * 1000; fpsAcc = 0; fpsFrames = 0; }
  if (fpsT > 1) { fpsT = 0; game.lastInfo = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; }
  if (nowT - prSampleT >= 1000) { prSampleT = nowT; tunePixelRatio(); }
}
function nightTargetLabel() { return TIME_NAMES[game.timeIdx]; }

// ---------------------------------------------------------------- shader warm-up for the night lighting state
// `renderer.compile()` walks the whole scene (whether an object is visible or not) and creates the WebGL program
// for every material × the lights currently in the scene. With KHR_parallel_shader_compile (Chrome/Edge/Firefox/
// Safari all expose it) `compileAsync` links them off the main thread while the game keeps rendering the day
// state; `checkShaderErrors` must be off for the duration because otherwise three queries getProgramInfoLog(),
// which blocks until the link finishes. Result: the night programs are in the cache before the user ever clicks
// the time button, so a switch compiles nothing. Any leftover (hidden) object materials — stars, lighthouse
// beams, the parade float — get compiled here too, since `traverse` ignores `.visible`.
let shaderWarm = 'pending';     // 'pending' | 'compiling' | 'ready' | 'skipped'
function warmNightShaders() {
  if (!renderer.extensions.get('KHR_parallel_shader_compile')) { shaderWarm = 'skipped'; return; }
  shaderWarm = 'compiling';
  const prevCheck = renderer.debug.checkShaderErrors;
  renderer.debug.checkShaderErrors = false;
  // Compile one lighting state (all night lights on, or all off). Synchronous part = creating the program objects,
  // linking runs off-thread; the real (current) light visibility is restored before the next frame renders.
  const compileIn = (lightsOn) => {
    setNightLightsVisible(lightsOn);
    let p;
    try { p = renderer.compileAsync(scene, camera); } catch (_) { p = Promise.resolve(); }
    setNightLightsVisible(game.night > NIGHT_LIGHT_ON);
    return p;
  };
  // Night state (11 point + 2 spot lights) first, then the plain day state. The day pass is what gives the
  // materials of objects that are hidden at boot (parade float, fishing rod…) their 0-light program —
  // `compile()` walks the whole scene, visible or not, so those no longer compile the first time they show up.
  const done = () => { renderer.debug.checkShaderErrors = prevCheck; shaderWarm = 'ready'; };
  compileIn(true).then(() => compileIn(false), () => compileIn(false)).then(done, done);
}

// ---------------------------------------------------------------- boot
const loadingEl = $('loading');
loadingEl.classList.add('done');
setTimeout(() => {
  loadingEl.remove();
  openHelp();   // onboarding: show the how-to-play card once the loading veil is gone
  setTimeout(warmNightShaders, 600);   // after the veil + help card are up (doesn't block the first frames)
}, 900);
toast('welcome', 5200);
refreshNavUi();
drawMinimap(0);
syncFullscreenUi();
frame();

// ---------------------------------------------------------------- debug / self-test API
window.__park = {
  ready: true,
  player, dog, camera, cam, scene, renderer, rides, crowd, game, col, env, fountain, sea,
  get jetski() { return rides.jetski ? rides.jetski.state : null; },
  get jetskis() { return (rides.jetskiFleet || []).map((j) => j.state); },
  get jetskiFleet() { return rides.jetskiFleet || []; },
  get boats() { return (rides.waterFleet || rides.jetskiFleet || []).map((j) => j.state); },
  get boatFleet() { return rides.waterFleet || rides.jetskiFleet || []; },
  get sailboat() { return rides.sailboat ? rides.sailboat.state : null; },
  get speedboat() { return rides.speedboat ? rides.speedboat.state : null; },
  get dinghy() { return rides.dinghy ? rides.dinghy.state : null; },
  get vehicles() { return vehicles.states; },
  get vehicleFleet() { return vehicles.list; },
  get vehicleZones() { return vehicles.zones; },
  returnVehiclesHome() { vehicles.returnHomeAll(); },
  mapArrowAngle() { return mapArrowAngle(); },
  facilities: ctx.facilities, interactables: ctx.interactables,
  parkSigns: ctx.parkSigns || null,          // outside-the-gate map board + checklist board positions / sizes
  islandFeatures: ctx.islandFeatures || null,
  get boundary() { return sea.boundary; },   // west land rope fence + sea ARENA buoy/rope line (counts + positions)
  get guideBoard() {
    return ctx.guideBoard ? {
      items: ctx.guideBoard.items, keys: GUIDE_KEYS.slice(),
      done: [...guideDone].map((i) => GUIDE_KEYS[i]), ridesDone: [...guideRides],
      x: ctx.parkSigns ? ctx.parkSigns.guideBoard.x : null, z: ctx.parkSigns ? ctx.parkSigns.guideBoard.z : null,
      canvasW: ctx.guideBoard.w, canvasH: ctx.guideBoard.h,
    } : null;
  },
  get signAudit() { return signTextAudit; },   // every canvas sign-text draw: text/sub/canvas/box/glyph bounds
  get shaderWarm() { return shaderWarm; },
  get state() {
    player.root.getWorldPosition(_v);
    return {
      rootPos: [+_v.x.toFixed(2), +_v.y.toFixed(2), +_v.z.toFixed(2)],
      infoCard: game.infoFac ? game.infoFac.name : null,
      infoPinned: !!(game.infoFac && infoNote.pinned),
      facilityTip: infoNote.tipVisible && infoNote.tipFac ? infoNote.tipFac.name : null,
      mode: game.mode, activeRide: game.activeRide ? game.activeRide.id : null, coins: game.coins, tickets: game.tickets,
      balloons: player.hasBalloons, boost: 0, juice: 0, night: +game.night.toFixed(3), nightTarget: game.nightTarget,
      noon: +game.noon.toFixed(3), noonTarget: game.noonTarget, timeIdx: game.timeIdx, timeLabel: TIME_NAMES[game.timeIdx],
      lightsOn: nightLights.filter(o => o.l.visible).length, npcPush: game.npcPush, rideLookYaw: +rideLook.yaw.toFixed(3), rideLookPitch: +rideLook.pitch.toFixed(3),
      zone: game.zone, pos: [+player.pos.x.toFixed(2), +player.pos.y.toFixed(2), +player.pos.z.toFixed(2)], heading: +Math.atan2(playerFacing().x, playerFacing().z).toFixed(2),
      camYaw: +cam.yaw.toFixed(2), camDist: +cam.dist.toFixed(2), camPitch: +cam.pitch.toFixed(2),
      distanceWalked: +player.distanceWalked.toFixed(2), onGround: player.onGround, prompt: game.prompt, toast: performance.now() < game.toastUntil && toastCur ? toastText(toastCur) : '',
      locked, nearest: game.nearest ? game.nearest.id : null,
      jetWarn: { on: jetWarnOn, kind: jetWarnKind || null, dist: jetWarnOn ? jetWarnM : null },
      resting: player.resting ? player.resting.kind : null, restId: player.resting ? player.resting.id : null,
      restBlend: +player.restBlend.toFixed(3), lieBlend: +player.lieBlend.toFixed(3), rootPitch: +player.root.rotation.x.toFixed(3),
      swimming: player.swimming, swimBlend: +player.swimBlend.toFixed(3), depth: +waterDepth(player.pos.x, player.pos.z).toFixed(2),
      shoreSpot: game.shoreSpot ? [+game.shoreSpot.x.toFixed(2), +game.shoreSpot.z.toFixed(2)] : null,
      diving: player.diving, diveBlend: +player.diveBlend.toFixed(3),
      // how deep the head is below the local water surface (0 = head above water, e.g. treading / wading)
      depthUnderwater: +Math.max(0, waveY(player.pos.x, player.pos.z, elapsed) - (player.root.updateMatrixWorld(true), player.rig.head.matrixWorld.elements[13])).toFixed(2),
      oxygen: +player.oxygen.toFixed(2), oxygenRatio: +(player.oxygen / player.oxygenMax).toFixed(3),
      fishing: fishing.phase, fishSpot: game.fishSpot ? [+game.fishSpot.x.toFixed(2), +game.fishSpot.z.toFixed(2)] : null,
    };
  },
  get stats() {
    const i = renderer.info;
    return {
      fps: +game.fpsAvg.toFixed(1), frameMs: +game.frameMs.toFixed(2), drawCalls: i.render.calls, triangles: i.render.triangles,
      geometries: i.memory.geometries, textures: i.memory.textures, pixelRatio: +pixelRatio.toFixed(3), staticTris: Math.round(staticTris), staticMaterials: staticMeshes.length,
      pixelRatioMin: PR_MIN, pixelRatioMax: PR_MAX, pixelRatioAuto: !prManual, dpr: DPR_RAW,
      viewport: [window.innerWidth, window.innerHeight],
    };
  },
  get pixelRatio() { return +pixelRatio.toFixed(3); },
  setPixelRatio(v) { return +applyPixelRatio(+v, { manual: true }).toFixed(3); },
  resetPixelRatio() { prManual = false; prCooldown = 0; fpsOverride = null; return +applyPixelRatio(PR_INIT).toFixed(3); },
  setFpsOverride(v) { fpsOverride = v == null ? null : +v; return fpsOverride; },
  measure: {
    parkBounds: { minX: WORLD.minX, maxX: WORLD.maxX, minZ: WORLD.minZ, maxZ: WORLD.maxZ },
    landSize: 'park peninsula x -130..130, z -112..128 (east beach to x≈104), pier to x=160; three-sided sea (east/north/south) with four enlarged islands (east to x≈207, north to z≈-179, south to z≈187), navigable sea x -150..226, z -200..204',
    ferrisTop: 57, ferrisRimRadius: 26, ferrisGondolas: 24,
    coasterLength: +rides.coaster.trackLength.toFixed(1), coasterCrest: +rides.coaster.crestHeight.toFixed(1),
    dropTowerTop: 40.2, pendulumFrame: 31, lighthouseTop: 30.6, gateWidth: 19.0, gateHeight: 14.6, gateTopWithFinial: 16.5,
    npcCount: crowd.count, interactables: ctx.interactables.length, facilities: ctx.facilities.length,
  },
  get drinksOnTable() { return tableDrinks.map((d) => ({ type: d.type, slot: d.slot, x: +d.group.position.x.toFixed(3), y: +d.group.position.y.toFixed(3), z: +d.group.position.z.toFixed(3) })); },
  get drinkTable() { return ctx.drinkTable ? { x: ctx.drinkTable.x, z: ctx.drinkTable.z, topY: ctx.drinkTable.topY } : null; },
  teleport(x, z, heading) { if (game.mode === 'riding') exitRide(); if (player.resting) player.endResting(); if (fishing.active) fishing.cancel('cancel'); returnJetskisHome(); setCruise(false); player.teleport(x, z, heading ?? player.heading); cam.yaw = (heading ?? player.heading) - Math.PI; cam.pos.set(x + Math.sin(cam.yaw) * cam.dist, player.pos.y + 3.2, z + Math.cos(cam.yaw) * cam.dist); cam.look.set(x, player.pos.y + 1.5, z); },
  setNight, setTime, cycleTime, nightLights, setCruise, interact: tryInteract, audio, toggleMute,
  debugToast(key, ms, vars) { toast(key, ms, vars); return game.toastKey; },
  // night light show + parade debug / verification API
  get headlights() { return headlights.snapshot(); },
  setHeadlights(on) { return headlights.setEnabled(on); },
  get show() {
    const smp = show.sample();
    return { active: show.want, level: +show.level.toFixed(3), t: +show.t.toFixed(2), beat: +show.beat.toFixed(3), period: show.period, manualHold: show.manualHold, bodyClass: document.body.classList.contains('show-on'), sample: smp };
  },
  showStart() { triggerShow(); return show.want; },
  showStop() { show.stop(true); return show.want; },
  showToggle() { toggleShow(); return show.want; },
  get parade() { return parade.state(); },
  get paradeAudioPos() { const p = parade.audioPos(); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; },   // music source point (group midpoint along the route)
  paradeStart() { parade.start(true); return parade.running; },
  paradeStop() { parade.stop(true); return parade.running; },
  paradeToggle() { toggleParade(); return parade.running; },
  paradeRoute: parade.routePoints,
  paradeRig() { return parade.rigSample(); },
  paradePath(n = 64) { const out = []; for (let i = 0; i < n; i++) { const p = parade.curve.getPointAt(i / n); out.push([+p.x.toFixed(2), +p.z.toFixed(2)]); } return out; },
  // night beach-stage show (singer + dancers on the deck, NPC audience in front) — follows the light show
  get stageShow() { return stageShow.state(); },
  // ride NPC companions (instanced, bound to each ride's seats): counts + world positions, plus __park.rides.<id>.riders
  get rideNpcs() { return rideRiders.state(); },
  npcNearPlayer(r = 3) { return crowd.npcs.filter(n => Math.hypot(n.x - player.pos.x, n.z - player.pos.z) < r).map(n => ({ x: +n.x.toFixed(2), z: +n.z.toFixed(2), kind: n.kind, dwell: +n.dwell.toFixed(1), pauseLeft: +n.pauseLeft.toFixed(1), speed: +n.speed.toFixed(2) })); },
  setCam(yaw, pitch, dist) { cam.yaw = yaw; if (pitch !== undefined) cam.pitch = clamp(pitch, CAM_PITCH_MIN, CAM_PITCH_MAX); if (dist !== undefined) cam.dist = dist; },
  get touch() { return { isTouch, joy: { active: joy.id !== null, nx: +joy.nx.toFixed(3), ny: +joy.ny.toFixed(3), mag: +joy.mag.toFixed(3) } }; },
  get swimFx() { return swimFx.counts; },
  swim: {
    depth(x, z) { return +waterDepth(x, z).toFixed(3); },
    shoreSpot() { return findShoreSpot(); },
    ashore() { return trySwimAshore(); },
    surfaceAt(x, z) { return +waveY(x, z, elapsed).toFixed(3); },
    dive(on) { if (on === undefined) return player.toggleDive(); player.diving = !!on && player.swimming; return player.diving; },
    setOxygen(v) { player.oxygen = Math.max(0, Math.min(player.oxygenMax, +v)); return player.oxygen; },
  },
  get reef() { return reef.counts; },
  reefFish(n = 12) { return reef.fish.slice(0, n).map((f) => ({ x: +f.x.toFixed(2), y: +f.y.toFixed(2), z: +f.z.toFixed(2), si: f.si })); },
  reefSchool(i = 0) { const sc = reef.schools[i]; return sc ? { cx: +(sc.cx || sc.ax).toFixed(2), cz: +(sc.cz || sc.az).toFixed(2), ax: sc.ax, az: sc.az, n: sc.fish.length } : null; },
  fishing: {
    get state() { return fishing.state; },
    get phase() { return fishing.phase; },
    get active() { return fishing.active; },
    get book() { return fishing.book; },
    get total() { return fishing.total; },
    get kinds() { return fishing.kinds; },
    get bobber() { return fishing.bobber; },
    get rodVisible() { return fishing.rodVisible; },
    get catchFishVisible() { return fishing.catchFishVisible; },
    species: fishing.species,
    spot() { return findFishSpot(); },
    cast() { const s = findFishSpot(); return s ? fishing.cast(s.x, s.z, s.depth) : false; },
    reel() { return fishing.reel(); },
    forceBite(id) { return fishing.forceBite(id); },
    cancel(r) { return fishing.cancel(r || 'cancel'); },
    resetBook() { fishing.resetBook(); updateFishChip(); },
  },
  get helpOpen() { return isHelpOpen(); },
  openHelp, closeHelp,
  get hideHud() { return hudHidden; },
  setHideHud(on) { return setHudHidden(on); },
  toggleHideHud: toggleHudHidden,
  get fullscreen() { return { active: isFullscreen(), supported: fsSupported, autoTried: fsAutoTried }; },
  enterFullscreen() { return attemptFullscreen(true); },
  exitFullscreen() { exitFullscreenSafe(); },
  toggleFullscreen,
  get mapZoom() { return mapZoom; },
  get mapZoomMax() { return mapZoomMax(); },
  get mapOpen() { return isMapZoomed(); },
  get mapHover() { return mapHover; },
  get mapListOpen() { return mmList.classList.contains('open'); },
  setMapZoom,
  map: {
    get state() { const r = mini.getBoundingClientRect(); return { size: MMSIZE, width: r.width, height: r.height, targets: navTargets.length, bounds: { x0: MAP_BOUNDS.x0, x1: MAP_BOUNDS.x1, z0: MAP_BOUNDS.z0, z1: MAP_BOUNDS.z1 } }; },
    worldToScreen(wx, wz) { return mapToClient(wx, wz, mini.getBoundingClientRect(), MMSIZE); },
    screenToWorld(clientX, clientY) { return clientToMapWorld(clientX, clientY, mini.getBoundingClientRect(), MMSIZE); },
    facilityScreen(id) { const t = navById.get(id); return t ? mapToClient(t.x, t.z, mini.getBoundingClientRect(), MMSIZE) : null; },
    targetScreen() { return nav.endpoint ? mapToClient(nav.endpoint.x, nav.endpoint.z, mini.getBoundingClientRect(), MMSIZE) : null; },
  },
  nav: {
    get state() {
      return nav.target ? {
        active: true, targetId: nav.target.id, name: nav.target.name,
        endpoint: { x: nav.endpoint.x, z: nav.endpoint.z }, arriveR: nav.arriveR,
        distance: +nav.geomDist.toFixed(2), arrowDeg: +nav.arrowDeg.toFixed(1),
        next: { x: nav.nextX, z: nav.nextZ },
        waypoints: nav.waypoints ? nav.waypoints.map((p) => [p[0], p[1]]) : [],
      } : { active: false, targetId: null, name: null, distance: 0, arrowDeg: 0, waypoints: [] };
    },
    targets() { return navTargets.map((t) => ({ id: t.id, name: t.name, kind: t.kind, x: t.x, z: t.z, ex: t.ex, ez: t.ez, arriveR: t.arriveR })); },
    select(id) { return selectDestination(id); },
    cancel() { return cancelNav(false); },
  },
  get selectedFacility() { return nav.target ? nav.target.id : null; },
  selectFacility(id) { return selectDestination(id); },
  clearSelection() { return cancelNav(false); },
  pickDestAt: hitTestMapTarget,
  pickFacilityAt(cx, cy) { pickFacilityAt(cx, cy); return game.infoFac ? game.infoFac.id : null; },
  destScreenPos(id) { const t = navById.get(id); if (!t) return null; return mapToClient(t.ex, t.ez, mini.getBoundingClientRect(), MMSIZE); },
  facilityScreenPos(id) { const t = navById.get(id); if (!t) return null; return mapToClient(t.x, t.z, mini.getBoundingClientRect(), MMSIZE); },
  projectFacility(id) { const f = ctx.facilities.find(q => q.id === id); if (!f) return null; _proj.set(f.x, camera.position.y + (f.kind === 'ride' ? 8 : 2.2), f.z).project(camera); return { x: (_proj.x * 0.5 + 0.5) * window.innerWidth, y: (-_proj.y * 0.5 + 0.5) * window.innerHeight, z: _proj.z }; },
  freeCam(px, py, pz, lx, ly, lz) { game.freeCam = { pos: new THREE.Vector3(px, py, pz), look: new THREE.Vector3(lx, ly, lz) }; },
  endFreeCam() { game.freeCam = null; },
  snapCamera() { camera.position.copy(cam.pos); camera.lookAt(cam.look); },
};
