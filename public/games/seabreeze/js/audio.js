// Procedural WebAudio: everything is synthesised at runtime (oscillators + noise buffers + filters + gain envelopes).
// No audio files, no network. The AudioContext is created lazily and resumed on the first real user gesture.
// ---- music proximity attenuation ----
// Every music source is a point (or the nearest of a few anchor points) in the park and fades out with the player's
// horizontal distance: full volume inside R0, silent at R1 (quadratic falloff), silent + no note scheduling beyond.
export const MUSIC_RADII = {
  show: [18, 60],        // light show: nearest of the 4 anchors (stage / fountain / ferris / main street) — see main.js
  parade: [14, 46],      // parade: the moving group midpoint (follows the route, see parade.audioPos)
  boxCarousel: [10, 26], // music box: carousel centre
  boxFerris: [10, 34],   // music box: ferris wheel centre
  stage: [16, 52],       // beach-stage live vocal (singer + dancers, anchored at the stage centre 73,-62)
};
function prox(d, r0, r1) { if (!(d > r0)) return 1; if (d >= r1) return 0; const t = (d - r0) / (r1 - r0); return (1 - t) * (1 - t); }
const PROX_MIN = 0.02;   // below this a source is treated as inaudible and its sequencer stops scheduling notes

export function createAudio() {
  let ctx = null, master = null, sfx = null, amb = null, music = null, uwFilter = null;
  let showGain = null, paradeGain = null, boxGain = null, stageGain = null;
  let showLP = null, paradeLP = null, boxLP = null, stageLP = null;
  let muted = false, unlocked = false, noiseBuf = null;
  let nextGull = 4, nextBox = 0, nextBeep = 0, step = 0;
  // last computed proximity gains (0..1) + distances, reused by the start fanfares and the debug getter
  let lastShowP = 0, lastParadeP = 0, lastBoxP = 0, lastStageP = 0, lastShowDist = 1e9, lastParadeDist = 1e9, lastStageDist = 1e9;
  // light show / parade sequencers: step indices are derived from showT / paradeT (seconds since start) so the
  // music stays phase-locked to the visuals; a clock going backwards = restarted, reset the step counter.
  let showStep = -1, lastShowT = 0, paradeStep = -1, lastParadeT = 0, stageStep = -1, lastStageT = 0;
  const SHOW_STEP = 0.25, PARADE_STEP = 0.2, STAGE_STEP = 0.25;   // 120 BPM eighths / 150 BPM eighths / 120 BPM eighths
  const SHOW_MEL = [523.25, 0, 659.25, 783.99, 0, 880, 783.99, 659.25, 587.33, 0, 659.25, 783.99, 0, 1046.5, 880, 0, 783.99, 0, 659.25, 587.33, 523.25, 0, 587.33, 659.25, 783.99, 880, 1046.5, 0, 880, 783.99, 659.25, 0];
  const SHOW_BASS = [130.81, 0, 0, 0, 130.81, 0, 0, 0, 146.83, 0, 0, 0, 130.81, 0, 0, 0];
  const SHOW_CHORD = [[261.63, 329.63], [293.66, 349.23], [329.63, 392.0], [293.66, 392.0]];
  const PARADE_MEL = [392, 0, 523.25, 0, 587.33, 523.25, 392, 0, 440, 0, 523.25, 587.33, 659.25, 0, 587.33, 0];
  // beach-stage live vocals (120 BPM, step 0.25 s): lead "la-la" line in C major + a lower harmony voice on the beats.
  const STAGE_MEL = [523.25, 0, 659.25, 783.99, 880, 0, 783.99, 659.25, 587.33, 0, 659.25, 783.99, 880, 0, 1046.5, 880, 783.99, 0, 880, 783.99, 659.25, 0, 587.33, 659.25, 783.99, 880, 0, 783.99, 659.25, 587.33, 523.25, 0];
  const STAGE_HARM = [329.63, 0, 0, 659.25, 0, 0, 523.25, 0, 392, 0, 0, 659.25, 0, 0, 659.25, 0, 523.25, 0, 698.46, 0, 523.25, 0, 392, 0, 0, 698.46, 0, 0, 523.25, 392, 392, 0];
  // Every jet ski of the fleet shares the engine loop: ids start with "jetski" (jetski / jetski2 / jetski3 …).
  // The three other rideable boats ("海风帆船 / 快艇 / 小艇": sailboat / speedboat / dinghy) reuse the same two-oscillator
  // loop through the same lowpass, only with their own speed→pitch / gain / cutoff mapping; the sailboat adds a soft
  // band-passed "wind in the sails" noise loop on the sfx bus.
  const isJetski = (id) => typeof id === 'string' && id.indexOf('jetski') === 0;
  const isSpeedboat = (id) => id === 'speedboat';
  const isSailboat = (id) => id === 'sailboat';
  const isDinghy = (id) => id === 'dinghy';
  const isWatercraft = (id) => isJetski(id) || isSpeedboat(id) || isSailboat(id) || isDinghy(id);
  // Front-court rental vehicles: bicycles 'bike1..' (bell + chain whirr) and motorcycles 'moto1..' (soft low engine).
  // Both rental points use the same fleet: south 'bike1..3 / moto1..2', north 'nbike1..3 / nmoto1'. The old
  // startsWith('bike'/'moto') check missed the north 'n'-prefixed ids -> nmoto1 was silent and nbike* never rang.
  const isBike = (id) => typeof id === 'string' && /^(?:n)?bike\d*$/.test(id);
  const isMoto = (id) => typeof id === 'string' && /^(?:n)?moto\d*$/.test(id);
  // Drop tower timeline, kept in sync with rides.js: free fall starts at 7.3 s and the carriage hits the catch at 8.95 s.
  const DROP_FALL_T = 7.3, DROP_LAND_T = 8.95;
  const state = { rideId: null, coasterGain: null, dropGain: null, dropFilter: null, lastDropT: 0, jetskiOsc: null, jetskiOsc2: null, jetskiFilter: null, jetskiGain: null,
    sailFilter: null, sailGain: null,
    motoOsc: null, motoOsc2: null, motoFilter: null, motoGain: null, bikeNoise: null, bikeFilter: null, bikeGain: null, nextBikeTick: 0 };

  // A minor pentatonic music-box melody (Hz), one note per beat; 0 = rest. Played near / riding the carousel + ferris wheel.
  const MELODY = [659.3, 0, 784.0, 880.0, 0, 784.0, 659.3, 587.3, 0, 659.3, 784.0, 0, 880.0, 987.8, 880.0, 0, 784.0, 0, 659.3, 587.3, 523.3, 0, 587.3, 659.3];

  function makeNoise() {
    const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3.0; } // pinkish
    return b;
  }
  function noiseSrc(loop = true) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = loop; return s; }
  function env(g, t, a, peak, d, end = 0.0001) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(end, 0.0001), t + a + d); }
  // sustained vowel-ish voice note: sawtooth + triangle through a bandpass "formant" + lowpass, with delayed vibrato
  function voice(f0, when, dur, peak, dest) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'triangle';
    for (const o of [o1, o2]) { o.frequency.setValueAtTime(f0 * 0.955, when); o.frequency.exponentialRampToValueAtTime(f0, when + 0.055); }
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 5.4;
    lg.gain.setValueAtTime(0, when); lg.gain.linearRampToValueAtTime(11, when + Math.min(0.28, dur * 0.7));
    lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune);
    g2.gain.value = 0.7;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.1;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(peak, when + 0.055);
    g.gain.setValueAtTime(peak, when + Math.max(0.07, dur * 0.78));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o1.connect(bp); o2.connect(g2); g2.connect(bp); bp.connect(lp); lp.connect(g); g.connect(dest);
    o1.start(when); o2.start(when); lfo.start(when);
    const end = when + dur + 0.06;
    o1.stop(end); o2.stop(end); lfo.stop(end);
  }
  function tone(type, f0, f1, t, dur, peak, dest, a = 0.008) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, a, peak, dur); o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + a + dur + 0.05);
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); noiseBuf = makeNoise();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55;
    // underwater muffling: a lowpass after master (bypassed at 20 kHz above water); diving slides it down to ~900 Hz
    uwFilter = ctx.createBiquadFilter(); uwFilter.type = 'lowpass'; uwFilter.frequency.value = 20000; uwFilter.Q.value = 0.4;
    master.connect(uwFilter); uwFilter.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = 1.0; sfx.connect(master);
    amb = ctx.createGain(); amb.gain.value = 0.5; amb.connect(master);
    // music bus: fixed gain, three distance-attenuated sub-gains (each with a lowpass that darkens with distance).
    // Only these carry music; sfx / amb / master are untouched.
    music = ctx.createGain(); music.gain.value = 1.0; music.connect(master);
    const mkSub = () => { const g = ctx.createGain(), lp = ctx.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.4; g.connect(lp); lp.connect(music); return [g, lp]; };
    [showGain, showLP] = mkSub(); [paradeGain, paradeLP] = mkSub(); [boxGain, boxLP] = mkSub(); [stageGain, stageLP] = mkSub();

    // --- ambience: surf (slow swell) + wind (airy band) ---
    const surf = noiseSrc(), slp = ctx.createBiquadFilter(), sg = ctx.createGain(), slfo = ctx.createOscillator(), slg = ctx.createGain();
    slp.type = 'lowpass'; slp.frequency.value = 420; slp.Q.value = 0.4; sg.gain.value = 0.16;
    slfo.frequency.value = 0.13; slg.gain.value = 0.085; slfo.connect(slg); slg.connect(sg.gain); slfo.start();
    surf.connect(slp); slp.connect(sg); sg.connect(amb); surf.start();
    const wind = noiseSrc(), wbp = ctx.createBiquadFilter(), wg = ctx.createGain(), wlfo = ctx.createOscillator(), wlg = ctx.createGain();
    wbp.type = 'bandpass'; wbp.frequency.value = 900; wbp.Q.value = 0.7; wg.gain.value = 0.028;
    wlfo.frequency.value = 0.07; wlg.gain.value = 0.018; wlfo.connect(wlg); wlg.connect(wg.gain); wlfo.start();
    wind.connect(wbp); wbp.connect(wg); wg.connect(amb); wind.start();

    // --- ride loops (silent until a ride switches them on) ---
    const cs = noiseSrc(), cbp = ctx.createBiquadFilter(), cg = ctx.createGain();
    cbp.type = 'bandpass'; cbp.frequency.value = 380; cbp.Q.value = 0.7; cg.gain.value = 0;
    cs.connect(cbp); cbp.connect(cg); cg.connect(sfx); cs.start();
    state.coasterGain = cg; state.coasterFilter = cbp;
    const ds = noiseSrc(), df = ctx.createBiquadFilter(), dg = ctx.createGain();
    df.type = 'bandpass'; df.frequency.value = 700; df.Q.value = 0.5; dg.gain.value = 0;
    ds.connect(df); df.connect(dg); dg.connect(sfx); ds.start();
    state.dropGain = dg; state.dropFilter = df;
    // jet ski engine: soft triangle (the tone) + a quiet detuned sawtooth (the two-stroke growl), both through a
    // low lowpass with no resonance. The old single sawtooth through a Q=1 lowpass up to ~1.2 kHz put its 5th–10th
    // harmonics right in the ear's sensitive band -> shrill. Cutoff now stays ≤ 650 Hz, Q 0.7, fundamental 58–128 Hz.
    const jo = ctx.createOscillator(), jo2 = ctx.createOscillator(), jg2 = ctx.createGain(), jf = ctx.createBiquadFilter(), jg = ctx.createGain();
    jo.type = 'triangle'; jo.frequency.value = 58; jo.detune.value = -5;
    jo2.type = 'sawtooth'; jo2.frequency.value = 58; jo2.detune.value = 7; jg2.gain.value = 0.3;
    jf.type = 'lowpass'; jf.frequency.value = 210; jf.Q.value = 0.7; jg.gain.value = 0;
    jo.connect(jf); jo2.connect(jg2); jg2.connect(jf); jf.connect(jg); jg.connect(sfx); jo.start(); jo2.start();
    state.jetskiOsc = jo; state.jetskiOsc2 = jo2; state.jetskiFilter = jf; state.jetskiGain = jg;
    // sailboat "wind in the sails": pink noise through a gentle bandpass, silent until the sailboat is sailed
    const sn = noiseSrc(), sf = ctx.createBiquadFilter(), sgn = ctx.createGain();
    sf.type = 'bandpass'; sf.frequency.value = 560; sf.Q.value = 0.55; sgn.gain.value = 0;
    sn.connect(sf); sf.connect(sgn); sgn.connect(sfx); sn.start();
    state.sailFilter = sf; state.sailGain = sgn;
    // motorcycle engine (front-court rentals): same soft recipe as the jet ski but a bit lower — triangle main
    // tone + a 0.25-gain detuned sawtooth growl through a low lowpass (Q 0.7, cutoff ≤ 520 Hz), fundamental 52–112 Hz.
    // (Was 42–104 Hz / cutoff 150–410 Hz / gain 0.014–0.064: idle peak sat at −37 dBFS on sfx, 11 dB under the surf
    //  bed, and 42 Hz + 150 Hz lowpass is below what laptop/phone speakers reproduce -> "riding the moto has no sound".)
    const mo = ctx.createOscillator(), mo2 = ctx.createOscillator(), mg2 = ctx.createGain(), mf = ctx.createBiquadFilter(), mg = ctx.createGain();
    mo.type = 'triangle'; mo.frequency.value = 52; mo.detune.value = -4;
    mo2.type = 'sawtooth'; mo2.frequency.value = 52; mo2.detune.value = 6; mg2.gain.value = 0.25;
    mf.type = 'lowpass'; mf.frequency.value = 220; mf.Q.value = 0.7; mg.gain.value = 0;
    mo.connect(mf); mo2.connect(mg2); mg2.connect(mf); mf.connect(mg); mg.connect(sfx); mo.start(); mo2.start();
    state.motoOsc = mo; state.motoOsc2 = mo2; state.motoFilter = mf; state.motoGain = mg;
    // bicycle chain whirr: pink noise through a gentle bandpass, silent until a bike is ridden (volume follows speed)
    const bn = noiseSrc(), bf = ctx.createBiquadFilter(), bg = ctx.createGain();
    bf.type = 'bandpass'; bf.frequency.value = 900; bf.Q.value = 0.6; bg.gain.value = 0;
    bn.connect(bf); bf.connect(bg); bg.connect(sfx); bn.start();
    state.bikeNoise = bn; state.bikeFilter = bf; state.bikeGain = bg;
    return true;
  }

  function unlock() {
    if (!ctx) { if (!build()) return; }
    if (!unlocked) {
      unlocked = true;
      const hook = () => { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) hook(); });
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  const ok = () => ctx && ctx.state === 'running' && !muted;

  // ------------------------------------------------ one-shots
  const api = {
    get ctx() { return ctx; },
    get muted() { return muted; },
    get stateName() { return ctx ? ctx.state : 'none'; },
    get volume() { return master ? +master.gain.value.toFixed(2) : 0; },
    unlock,
    setMuted(v) { muted = !!v; if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.03); return muted; },
    toggleMute() { return api.setMuted(!muted); },
    setVolume(v) { if (master) master.gain.setTargetAtTime(muted ? 0 : Math.max(0, Math.min(1, v)), ctx.currentTime, 0.03); },
    // 0 = above water (20 kHz), 1 = fully submerged (~900 Hz)
    setUnderwater(k) {
      if (!uwFilter || !ctx) return;
      const kk = Math.max(0, Math.min(1, k || 0));
      uwFilter.frequency.setTargetAtTime(20000 * Math.pow(0.045, kk), ctx.currentTime, 0.08);
    },
    get underwater() { return uwFilter ? +uwFilter.frequency.value.toFixed(0) : 20000; },
    click() { if (!ok()) return; const t = ctx.currentTime; tone('triangle', 660, 520, t, 0.05, 0.14); },
    ticket() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 1318.5, 1318.5, t, 0.28, 0.16); tone('sine', 1760, 1760, t + 0.07, 0.34, 0.13); tone('triangle', 2637, 2637, t, 0.08, 0.05); },
    coin() { if (!ok()) return; const t = ctx.currentTime; tone('square', 987.8, 987.8, t, 0.07, 0.06); tone('square', 1318.5, 1318.5, t + 0.07, 0.22, 0.06); },
    balloon() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 260, 900, t, 0.16, 0.16, sfx, 0.02); tone('sine', 1900, 420, t + 0.17, 0.09, 0.14); },
    snack() { if (!ok()) return; const t = ctx.currentTime; [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => tone('triangle', f, f, t + i * 0.055, 0.16, 0.13)); },
    coffee() { if (!ok()) return; const t = ctx.currentTime; tone('sawtooth', 196, 174, t, 0.16, 0.06, sfx, 0.02); tone('triangle', 523.3, 392, t + 0.06, 0.2, 0.12); tone('sine', 784, 659.3, t + 0.2, 0.28, 0.1); },
    juice() { if (!ok()) return; const t = ctx.currentTime; [659.3, 880, 1046.5, 1318.5].forEach((f, i) => tone('sine', f, f * 1.06, t + i * 0.05, 0.13, 0.11)); },
    jump() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 300, 620, t, 0.14, 0.14, sfx, 0.01); },
    land() { if (!ok()) return; const t = ctx.currentTime; tone('sine', 150, 55, t, 0.12, 0.28, sfx, 0.004); const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 500; env(g, t, 0.004, 0.16, 0.09); n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.16); },
    horn() {
      if (!ok()) return; const t = ctx.currentTime;
      for (const [f, g] of [[98, 0.2], [146.8, 0.14], [196, 0.08]]) {
        const o = ctx.createOscillator(), gg = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 650;
        gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(g, t + 0.08); gg.gain.setValueAtTime(g, t + 0.95); gg.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
        o.connect(lp); lp.connect(gg); gg.connect(sfx); o.start(t); o.stop(t + 1.4);
      }
    },
    // bumper-car collision: low thump + short rubber squeal on the sfx bus
    bumperHit() {
      if (!ok()) return; const t = ctx.currentTime;
      tone('sine', 150, 62, t, 0.14, 0.3, sfx, 0.004);
      tone('square', 320, 210, t + 0.01, 0.09, 0.05, sfx, 0.004);
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 700; env(g, t, 0.004, 0.16, 0.08);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.16);
    },
    rideStart(id) {
      if (!ok()) return; state.rideId = id; state.lastDropT = 0; const t = ctx.currentTime; nextBeep = 0; step = 0;
      if (id === 'coaster') { tone('triangle', 392, 392, t, 0.12, 0.14); tone('triangle', 523.3, 523.3, t + 0.14, 0.12, 0.14); tone('triangle', 784, 784, t + 0.28, 0.3, 0.16); }
      else if (id === 'drop') { tone('square', 880, 880, t, 0.1, 0.07); }
      else if (id === 'ferry') api.horn();
      else if (id === 'ferris') { tone('sine', 659.3, 659.3, t, 0.4, 0.14); tone('sine', 987.8, 987.8, t + 0.12, 0.5, 0.12); }
      else if (id === 'carousel') { tone('sine', 784, 784, t, 0.3, 0.12); }
      else if (id === 'pendulum') { tone('triangle', 220, 220, t, 0.18, 0.15); tone('triangle', 293.7, 293.7, t + 0.2, 0.22, 0.13); tone('sine', 196, 196, t + 0.42, 0.34, 0.12); }
      else if (id === 'bumper') { tone('square', 147, 196, t, 0.12, 0.08); tone('square', 196, 262, t + 0.14, 0.16, 0.08); }
      else if (isJetski(id)) {
        // engine catching: soft triangle rev-up + low-passed water chuff (no square / high-pass hiss), on the sfx bus.
        // Was: sawtooth 62→148 Hz + square 124→296 Hz (odd harmonics up to ~3 kHz) + highpass 1400 Hz noise.
        tone('triangle', 50, 104, t, 0.34, 0.12, sfx, 0.06);
        const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'lowpass'; f.frequency.value = 760; f.Q.value = 0.5; env(g, t, 0.015, 0.05, 0.28);
        n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.34);
      }
      else if (isSpeedboat(id)) {
        // speedboat: a short, fuller throttle blip (low triangle 56 → 140 Hz) + water chuff — same soft family, louder
        tone('triangle', 56, 140, t, 0.42, 0.15, sfx, 0.05);
        tone('sine', 112, 280, t + 0.02, 0.32, 0.04, sfx, 0.05);
        const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'lowpass'; f.frequency.value = 820; f.Q.value = 0.5; env(g, t, 0.015, 0.06, 0.34);
        n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.42);
      }
      else if (isSailboat(id)) {
        // sailboat: no engine — a soft cloth / wind swell (low-passed noise, 0.5 s)
        const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'bandpass'; f.frequency.value = 640; f.Q.value = 0.5; env(g, t, 0.12, 0.045, 0.42);
        n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.56);
      }
      else if (isDinghy(id)) {
        // dinghy: tiny outboard "putt-putt" — a short quiet triangle rev
        tone('triangle', 46, 74, t, 0.26, 0.09, sfx, 0.05);
        const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'lowpass'; f.frequency.value = 560; f.Q.value = 0.5; env(g, t, 0.015, 0.035, 0.22);
        n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.3);
      }
      else if (isBike(id)) api.bikeBell();
      else if (isMoto(id)) {
        // motorcycle engine catching: a short low triangle rev (mirrors the soft jet ski start, lower and softer)
        tone('triangle', 44, 100, t, 0.3, 0.1, sfx, 0.06);
        tone('sine', 88, 200, t + 0.02, 0.22, 0.03, sfx, 0.05);
      }
    },
    rideStop() {
      if (!ctx) return; state.rideId = null;
      if (state.coasterGain) state.coasterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      if (state.dropGain) state.dropGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      if (state.jetskiGain) state.jetskiGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      if (state.sailGain) state.sailGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      if (state.motoGain) state.motoGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      if (state.bikeGain) state.bikeGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    },
    // bicycle bell: two quick soft "ding-ding" chimes (sine + a quiet octave shimmer) on the sfx bus
    bikeBell() {
      if (!ok()) return; const t = ctx.currentTime;
      for (const [i, f] of [[0, 1568], [1, 2093]]) {
        tone('sine', f, f, t + i * 0.16, 0.34, 0.075, sfx, 0.006);
        tone('sine', f * 2, f * 2, t + i * 0.16, 0.16, 0.02, sfx, 0.006);
      }
    },
    // bicycle / motorcycle bump: soft low thud, no bright noise (same family as the jetski bump)
    bikeBump(strong = true) {
      if (!ok()) return; const t = ctx.currentTime;
      tone('sine', strong ? 128 : 104, strong ? 48 : 72, t, 0.18, strong ? 0.2 : 0.09, sfx, 0.006);
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = strong ? 400 : 300; f.Q.value = 0.6; env(g, t, 0.01, strong ? 0.09 : 0.04, 0.12);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.2);
    },
    // short splash/thud when a jet ski bumps a visible object (or kisses a border) — sfx bus
    jetskiBump(strong = true) {
      if (!ok()) return; const t = ctx.currentTime;
      // low hull thud + short low-passed water slap (the old 950 Hz band-passed noise read as a sharp hiss)
      tone('sine', strong ? 132 : 104, strong ? 46 : 70, t, 0.2, strong ? 0.26 : 0.11, sfx, 0.008);
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = strong ? 460 : 340; f.Q.value = 0.6; env(g, t, 0.012, strong ? 0.13 : 0.055, 0.2);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.26);
    },
    // --- pet dog one-shots (all on the sfx bus, short + rounded so they never get shrill) ---
    // a soft two-syllable "woof": triangle through a lowpass, 400→250 Hz, gentle peak
    dogBark() {
      if (!ok()) return; const t = ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const tt = t + i * 0.17, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'triangle'; o.frequency.setValueAtTime(i ? 390 : 430, tt); o.frequency.exponentialRampToValueAtTime(i ? 235 : 255, tt + 0.085);
        f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 0.6;
        env(g, tt, 0.008, i ? 0.11 : 0.14, 0.1);
        o.connect(f); f.connect(g); g.connect(sfx); o.start(tt); o.stop(tt + 0.22);
        const n = noiseSrc(false), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
        nf.type = 'bandpass'; nf.frequency.value = 700; nf.Q.value = 0.8; env(ng, tt, 0.006, 0.035, 0.06);
        n.connect(nf); nf.connect(ng); ng.connect(sfx); n.start(tt); n.stop(tt + 0.12);
      }
    },
    // happy chirp + tail-wag swish when petted / when the dog brings the disc back
    dogHappy() {
      if (!ok()) return; const t = ctx.currentTime;
      [660, 825, 990].forEach((f, i) => tone('sine', f, f * 1.04, t + i * 0.06, 0.11, 0.085, sfx, 0.012));
      const n = noiseSrc(false), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
      nf.type = 'bandpass'; nf.frequency.setValueAtTime(1500, t); nf.frequency.exponentialRampToValueAtTime(2600, t + 0.16); nf.Q.value = 1.2;
      env(ng, t + 0.04, 0.03, 0.035, 0.16);
      n.connect(nf); nf.connect(ng); ng.connect(sfx); n.start(t); n.stop(t + 0.3);
    },
    // frisbee leaving the hand: a quick airy whoosh (bandpass sweep, no harsh highs)
    frisbeeThrow() {
      if (!ok()) return; const t = ctx.currentTime;
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(520, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.22);
      env(g, t, 0.03, 0.09, 0.22);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.34);
      tone('sine', 300, 460, t, 0.14, 0.05, sfx, 0.02);
    },
    // the disc snapped up in the dog's mouth: a soft pop
    frisbeeCatch() {
      if (!ok()) return; const t = ctx.currentTime;
      tone('sine', 520, 250, t, 0.07, 0.14, sfx, 0.004);
      tone('triangle', 980, 780, t, 0.05, 0.05, sfx, 0.004);
    },
    // light show / parade one-shot cues (sfx bus, but attenuated by the same proximity as their music; g defaults to the
    // last proximity computed in update() so the cue is silent when the player is far from the source)
    showStart(g = lastShowP) { const k = Math.max(0, Math.min(1, g)); if (!ok() || k <= PROX_MIN) return; const t = ctx.currentTime; [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { tone('triangle', f, f, t + i * 0.12, 0.34, 0.1 * k, sfx, 0.012); tone('sine', f * 2, f * 2, t + i * 0.12, 0.22, 0.025 * k, sfx, 0.012); }); },
    paradeFanfare(g = lastParadeP) { const k = Math.max(0, Math.min(1, g)); if (!ok() || k <= PROX_MIN) return; const t = ctx.currentTime; [392, 523.25, 659.25, 783.99].forEach((f, i) => tone('triangle', f, f, t + i * 0.1, 0.22, 0.085 * k, sfx, 0.01)); tone('triangle', 1046.5, 1046.5, t + 0.4, 0.45, 0.1 * k, sfx, 0.012); tone('square', 392, 392, t + 0.4, 0.4, 0.018 * k, sfx, 0.02); },
    get showSeq() { return { step: showStep, paradeStep, stageStep }; },
    // music proximity / gain state (debug / verification)
    get musicState() {
      return {
        showP: +lastShowP.toFixed(3), paradeP: +lastParadeP.toFixed(3), boxP: +lastBoxP.toFixed(3), stageP: +lastStageP.toFixed(3),
        showDist: lastShowDist === 1e9 ? null : +lastShowDist.toFixed(2), paradeDist: lastParadeDist === 1e9 ? null : +lastParadeDist.toFixed(2),
        stageDist: lastStageDist === 1e9 ? null : +lastStageDist.toFixed(2),
        showGain: showGain ? +showGain.gain.value.toFixed(4) : 0, paradeGain: paradeGain ? +paradeGain.gain.value.toFixed(4) : 0, boxGain: boxGain ? +boxGain.gain.value.toFixed(4) : 0,
        stageGain: stageGain ? +stageGain.gain.value.toFixed(4) : 0,
        showLP: showLP ? Math.round(showLP.frequency.value) : 20000, paradeLP: paradeLP ? Math.round(paradeLP.frequency.value) : 20000, boxLP: boxLP ? Math.round(boxLP.frequency.value) : 20000,
        stageLP: stageLP ? Math.round(stageLP.frequency.value) : 20000,
        musicGain: music ? +music.gain.value.toFixed(3) : 0, showStep, paradeStep, stageStep, boxStep: step,
      };
    },
    get musicRadii() { return MUSIC_RADII; },
    // highs, low peaks ≈ 0.06–0.2 so they sit under the music and never feel harsh next to the other one-shots) ---
    swimEnter() {
      if (!ok()) return; const t = ctx.currentTime;
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(240, t + 0.32);
      env(g, t, 0.015, 0.2, 0.34);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.44);
      tone('sine', 170, 62, t + 0.02, 0.22, 0.16, sfx, 0.012);
    },
    swimStroke(fast = false) {
      if (!ok()) return; const t = ctx.currentTime;
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.setValueAtTime(fast ? 640 : 480, t); f.Q.value = 0.6;
      env(g, t, 0.02, fast ? 0.085 : 0.06, 0.2);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.26);
      tone('sine', fast ? 240 : 200, 120, t + 0.01, 0.14, 0.045, sfx, 0.02);
    },
    // treading water: a quiet sculling wobble (softer than a stroke) on the sfx bus
    swimTread() {
      if (!ok()) return; const t = ctx.currentTime;
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.setValueAtTime(360, t); f.Q.value = 0.55;
      env(g, t, 0.04, 0.05, 0.3);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.4);
      tone('sine', 185, 125, t + 0.02, 0.2, 0.03, sfx, 0.03);
    },
    // --- fishing: all on the sfx bus, soft water-ish envelopes (no harsh highs) ---
    fishCast() {
      if (!ok()) return; const t = ctx.currentTime;
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.setValueAtTime(520, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.2); f.Q.value = 0.7;
      env(g, t, 0.03, 0.07, 0.2);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.28);
      tone('triangle', 420, 640, t + 0.02, 0.14, 0.04, sfx, 0.02);
    },
    fishSplash() {
      if (!ok()) return; const t = ctx.currentTime;
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.22);
      env(g, t, 0.012, 0.11, 0.22);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.3);
      tone('sine', 190, 90, t + 0.01, 0.14, 0.08, sfx, 0.01);
    },
    fishBite() {
      if (!ok()) return; const t = ctx.currentTime;
      for (const [dt0, f0, pk] of [[0, 240, 0.14], [0.16, 200, 0.1], [0.3, 180, 0.08]]) {
        tone('sine', f0, f0 * 0.55, t + dt0, 0.14, pk, sfx, 0.012);
        const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.8; env(g, t + dt0, 0.01, 0.07, 0.12);
        n.connect(f); f.connect(g); g.connect(sfx); n.start(t + dt0); n.stop(t + dt0 + 0.18);
      }
      tone('triangle', 660, 660, t, 0.08, 0.05, sfx, 0.01);
    },
    fishReel() {
      if (!ok()) return; const t = ctx.currentTime;
      for (let i = 0; i < 4; i++) {
        tone('triangle', 620 - i * 40, 480 - i * 30, t + i * 0.07, 0.045, 0.055, sfx, 0.006);
        const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'bandpass'; f.frequency.value = 460; f.Q.value = 0.7; env(g, t + i * 0.07, 0.008, 0.04, 0.07);
        n.connect(f); f.connect(g); g.connect(sfx); n.start(t + i * 0.07); n.stop(t + i * 0.07 + 0.12);
      }
    },
    fishCatch() {
      if (!ok()) return; const t = ctx.currentTime;
      [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => tone('sine', f, f, t + i * 0.07, 0.24, 0.1, sfx, 0.012));
      tone('triangle', 1568, 1568, t + 0.28, 0.3, 0.05, sfx, 0.02);
    },
    fishEmpty() {
      if (!ok()) return; const t = ctx.currentTime;
      tone('sine', 400, 260, t, 0.14, 0.06, sfx, 0.015);
    },
    // diving: low muffled splash-down (on) or rising bubbles (off)
    dive(on) {
      if (!ok()) return; const t = ctx.currentTime;
      const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.Q.value = 0.5;
      f.frequency.setValueAtTime(on ? 900 : 260, t); f.frequency.exponentialRampToValueAtTime(on ? 240 : 1200, t + 0.35);
      env(g, t, 0.03, 0.13, 0.35);
      n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.42);
      tone('sine', on ? 200 : 140, on ? 85 : 210, t + 0.02, 0.26, 0.1, sfx, 0.02);
    },
    bubble() {
      if (!ok()) return; const t = ctx.currentTime;
      const f = 260 + Math.random() * 180;
      tone('sine', f, f * 1.9, t, 0.09, 0.035, sfx, 0.015);
    },
    swimExit() {
      if (!ok()) return; const t = ctx.currentTime;
      for (const [dt0, f0, g0] of [[0, 700, 0.09], [0.11, 560, 0.06]]) {
        const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'lowpass'; f.frequency.value = f0; env(g, t + dt0, 0.01, g0, 0.14);
        n.connect(f); f.connect(g); g.connect(sfx); n.start(t + dt0); n.stop(t + dt0 + 0.2);
      }
    },
    // engine loop state (debug / verification): jetski fields as before + moto engine + bike chain whirr
    get engine() {
      return {
        rideId: state.rideId, gain: state.jetskiGain ? +state.jetskiGain.gain.value.toFixed(4) : 0, freq: state.jetskiOsc ? +state.jetskiOsc.frequency.value.toFixed(1) : 0, cutoff: state.jetskiFilter ? +state.jetskiFilter.frequency.value.toFixed(1) : 0, ctx: ctx ? ctx.state : 'none',
        moto: { gain: state.motoGain ? +state.motoGain.gain.value.toFixed(4) : 0, freq: state.motoOsc ? +state.motoOsc.frequency.value.toFixed(1) : 0, cutoff: state.motoFilter ? +state.motoFilter.frequency.value.toFixed(1) : 0 },
        bike: { gain: state.bikeGain ? +state.bikeGain.gain.value.toFixed(4) : 0, cutoff: state.bikeFilter ? +state.bikeFilter.frequency.value.toFixed(1) : 0 },
        sail: { gain: state.sailGain ? +state.sailGain.gain.value.toFixed(4) : 0, cutoff: state.sailFilter ? +state.sailFilter.frequency.value.toFixed(1) : 0 },
      };
    },
    // called every frame; pos = {rideId, coasterSpeed, dropT, jetskiSpeed, ferrisDist, carouselDist, showDist, paradeDist,
    //   stageDist, showLevel, showT, showActive, paradeLevel, paradeT, paradeRunning, stageLevel, stageT, stageActive}
    update(dt, pos) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, on = !muted;
      // gulls (random, only when sound is on)
      nextGull -= dt;
      if (nextGull <= 0) {
        nextGull = 7 + Math.random() * 9;
        if (on) for (let k = 0; k < 2 + ((Math.random() * 2) | 0); k++) { const tt = t + k * 0.28 + Math.random() * 0.08, f = 1500 + Math.random() * 500; tone('sine', f, f * 0.72, tt, 0.22, 0.035, amb, 0.03); tone('sine', f * 1.5, f * 1.1, tt + 0.02, 0.18, 0.018, amb, 0.03); }
      }
      // Music: three sources on the music bus, each faded by the player's distance to its source (see MUSIC_RADII):
      //   1. light show   - nearest of the 4 show anchors (showDist),   base 0.62 * showL
      //   2. parade       - the moving parade group (paradeDist),        base 0.58 * paradeL
      //   3. music box    - carousel / ferris wheel (carouselDist / ferrisDist; you are "on" the source while riding it)
      const showL = Math.max(0, Math.min(1, pos.showLevel || 0));
      const paradeL = Math.max(0, Math.min(1, pos.paradeLevel || 0));
      const stageL = Math.max(0, Math.min(1, pos.stageLevel || 0));
      const R = MUSIC_RADII;
      const showP = prox(pos.showDist ?? 1e9, R.show[0], R.show[1]);
      const paradeP = prox(pos.paradeDist ?? 1e9, R.parade[0], R.parade[1]);
      const stageP = prox(pos.stageDist ?? 1e9, R.stage[0], R.stage[1]);
      const carP = state.rideId === 'carousel' ? 1 : prox(pos.carouselDist ?? 1e9, R.boxCarousel[0], R.boxCarousel[1]);
      const ferP = state.rideId === 'ferris' ? 1 : prox(pos.ferrisDist ?? 1e9, R.boxFerris[0], R.boxFerris[1]);
      const boxP = Math.max(carP, ferP);
      const boxVol = Math.max(
        carP > 0 ? (state.rideId === 'carousel' ? 0.9 : 0.75) * carP : 0,
        ferP > 0 ? (state.rideId === 'ferris' ? 0.8 : 0.6) * ferP : 0);
      lastShowP = showP; lastParadeP = paradeP; lastBoxP = boxP; lastStageP = stageP;
      lastShowDist = pos.showDist ?? 1e9; lastParadeDist = pos.paradeDist ?? 1e9; lastStageDist = pos.stageDist ?? 1e9;
      const setSub = (g, lp, val, p) => { g.gain.setTargetAtTime(on ? val : 0, t, 0.25); lp.frequency.setTargetAtTime(1500 + 18500 * p, t, 0.25); };
      setSub(showGain, showLP, 0.62 * showL * showP, showP);
      setSub(paradeGain, paradeLP, 0.58 * paradeL * paradeP, paradeP);
      setSub(boxGain, boxLP, boxVol, boxP);
      setSub(stageGain, stageLP, 0.42 * stageL * stageP, stageP);

      // ---- light show loop (120 BPM, 8 s phrase): melody + bass + soft kick / hat, all on the music bus ----
      const showT = pos.showT || 0;
      if (showT < lastShowT - 0.01) showStep = -1;
      lastShowT = showT;
      if (on && showL > 0.02 && pos.showActive && showP > PROX_MIN) {
        const k = Math.floor(showT / SHOW_STEP);
        if (k > showStep + 12 || showStep < 0) showStep = k - 1;   // after a tab switch / restart: skip the backlog
        while (showStep < k) {
          showStep++;
          const when = Math.max(t, t + showStep * SHOW_STEP - showT);
          const s = showStep;
          const mn = SHOW_MEL[s % SHOW_MEL.length];
          if (mn) { tone('triangle', mn, mn, when, 0.24, 0.07 * showL, showGain, 0.006); tone('sine', mn * 2, mn * 2, when, 0.12, 0.018 * showL, showGain, 0.006); }
          if (s % 16 === 0) { const ch = SHOW_CHORD[(s / 16) % SHOW_CHORD.length]; tone('sine', ch[0], ch[0], when, 1.9, 0.035 * showL, showGain, 0.08); tone('sine', ch[1], ch[1], when, 1.9, 0.028 * showL, showGain, 0.08); }
          const bs = SHOW_BASS[s % SHOW_BASS.length];
          if (bs) tone('triangle', bs, bs, when, 0.46, 0.08 * showL, showGain, 0.02);
          if (s % 2 === 0) tone('sine', 118, 46, when, 0.16, 0.17 * showL, showGain, 0.004);   // kick on every beat
          if (s % 2 === 1) { const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 5200; env(g, when, 0.004, 0.022 * showL, 0.05); n.connect(f); f.connect(g); g.connect(showGain); n.start(when); n.stop(when + 0.07); }
        }
      }

      // ---- parade cadence (150 BPM): kick / snare / brass melody + bass on the music bus ----
      const paradeT = pos.paradeT || 0;
      if (paradeT < lastParadeT - 0.01) paradeStep = -1;
      lastParadeT = paradeT;
      if (on && paradeL > 0.02 && pos.paradeRunning && paradeP > PROX_MIN) {
        const k = Math.floor(paradeT / PARADE_STEP);
        if (k > paradeStep + 12 || paradeStep < 0) paradeStep = k - 1;
        while (paradeStep < k) {
          paradeStep++;
          const when = Math.max(t, t + paradeStep * PARADE_STEP - paradeT);
          const s = paradeStep;
          if (s % 2 === 0) tone('sine', 112, 48, when, 0.15, 0.16 * paradeL, paradeGain, 0.004);   // kick on the beat
          else { const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8; env(g, when, 0.004, 0.045 * paradeL, 0.08); n.connect(f); f.connect(g); g.connect(paradeGain); n.start(when); n.stop(when + 0.1); }
          if (s % 2 === 0) { const mn = PARADE_MEL[(s / 2) % PARADE_MEL.length]; if (mn) { tone('triangle', mn, mn, when, 0.22, 0.062 * paradeL, paradeGain, 0.008); tone('sawtooth', mn, mn, when, 0.18, 0.016 * paradeL, paradeGain, 0.012); } }
          if (s % 8 === 0) tone('triangle', 98, 98, when, 0.4, 0.07 * paradeL, paradeGain, 0.02);
        }
      }
      // ---- beach stage live vocals (120 BPM): lead singer + harmony voice + soft audience hand-clap, on stageGain ----
      const stageT = pos.stageT || 0;
      if (stageT < lastStageT - 0.01) stageStep = -1;
      lastStageT = stageT;
      if (on && stageL > 0.02 && pos.stageActive && stageP > PROX_MIN) {
        const k = Math.floor(stageT / STAGE_STEP);
        if (k > stageStep + 12 || stageStep < 0) stageStep = k - 1;
        while (stageStep < k) {
          stageStep++;
          const when = Math.max(t, t + stageStep * STAGE_STEP - stageT);
          const s = stageStep;
          const mn = STAGE_MEL[s % STAGE_MEL.length];
          if (mn) voice(mn, when, 0.4, 0.095 * stageL, stageGain);
          const hm = STAGE_HARM[s % STAGE_HARM.length];
          if (hm) voice(hm, when + 0.01, 0.44, 0.048 * stageL, stageGain);
          if (s % 2 === 0) {   // audience clap on the beat: soft band-passed noise
            const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
            f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.9;
            env(g, when, 0.004, 0.018 * stageL, 0.06);
            n.connect(f); f.connect(g); g.connect(stageGain); n.start(when); n.stop(when + 0.09);
          }
        }
      }
      // ---- music box (carousel + ferris wheel, proximity boxP on the boxGain sub-bus) ----
      if (on && boxP > PROX_MIN && t >= nextBox) {
        const f = MELODY[step % MELODY.length]; step++; nextBox = Math.max(t, nextBox) + 0.34;
        if (f) { tone('sine', f, f, nextBox, 0.7, 0.16, boxGain, 0.004); tone('triangle', f * 2, f * 2, nextBox, 0.25, 0.035, boxGain, 0.004); }
      }
      // coaster rumble
      if (on && state.rideId === 'coaster' && state.coasterGain) {
        const sp = Math.min(1, (pos.coasterSpeed || 0) / 23);
        state.coasterGain.gain.setTargetAtTime(0.03 + sp * 0.32, t, 0.08);
        state.coasterFilter.frequency.setTargetAtTime(260 + sp * 480, t, 0.08);
      } else if (state.coasterGain) state.coasterGain.gain.setTargetAtTime(0, t, 0.12);
      // watercraft loop (jet skis + sailboat / speedboat / dinghy): level / pitch follow the boat speed through the
      // same soft triangle + detuned sawtooth → low lowpass (Q 0.7, cutoff ≤ ~800 Hz — never shrill). Per boat type:
      //   jetski   56–128 Hz, gain 0.020–0.090, cutoff 210–650   (unchanged)
      //   speedboat 62–154 Hz, gain 0.022–0.100, cutoff 230–770  (stronger / higher, the fastest boat)
      //   dinghy   50–94 Hz,  gain 0.012–0.048, cutoff 190–420   (small quiet outboard)
      //   sailboat 42–68 Hz,  gain 0.008–0.028, cutoff 170–290   (hull only) + the wind-in-the-sails noise loop
      // Slow time constants (0.12 s) make the rev-up / rev-down glide instead of stepping with the speed value.
      if (on && isWatercraft(state.rideId) && state.jetskiGain) {
        const spd = isSpeedboat(state.rideId) ? 19 : isSailboat(state.rideId) ? 7 : isDinghy(state.rideId) ? 9 : 14;
        const sp = Math.min(1, (pos.jetskiSpeed || 0) / spd);
        let f, g, cut;
        if (isSpeedboat(state.rideId)) { f = 62 + sp * 92; g = 0.022 + sp * 0.078; cut = 230 + sp * 540; }
        else if (isSailboat(state.rideId)) { f = 42 + sp * 26; g = 0.008 + sp * 0.020; cut = 170 + sp * 120; }
        else if (isDinghy(state.rideId)) { f = 50 + sp * 44; g = 0.012 + sp * 0.036; cut = 190 + sp * 230; }
        else { f = 58 + sp * 70; g = 0.020 + sp * 0.070; cut = 210 + sp * 440; }
        state.jetskiGain.gain.setTargetAtTime(g, t, 0.1);
        state.jetskiOsc.frequency.setTargetAtTime(f, t, 0.12);
        if (state.jetskiOsc2) state.jetskiOsc2.frequency.setTargetAtTime(f, t, 0.12);
        state.jetskiFilter.frequency.setTargetAtTime(cut, t, 0.12);
        if (state.sailGain) {
          state.sailGain.gain.setTargetAtTime(isSailboat(state.rideId) ? 0.012 + sp * 0.034 : 0, t, 0.12);
          if (state.sailFilter) state.sailFilter.frequency.setTargetAtTime(520 + sp * 420, t, 0.12);
        }
      } else {
        if (state.jetskiGain) state.jetskiGain.gain.setTargetAtTime(0, t, 0.1);
        if (state.sailGain) state.sailGain.gain.setTargetAtTime(0, t, 0.1);
      }
      // motorcycle engine loop (front-court rentals): level / pitch follow the bike speed; low, soft, never shrill.
      // Idle 0.024 @ 52 Hz / cutoff 220 -> full throttle 0.086 @ 112 Hz / cutoff 520: audible over the surf bed
      // (~−30 → −19 dBFS sfx peak) yet still lower and softer than the jet ski (58–128 Hz, cutoff 210–650, 0.020–0.090).
      if (on && isMoto(state.rideId) && state.motoGain) {
        const sp = Math.min(1, (pos.bikeSpeed || 0) / 14.5);
        const fm = 52 + sp * 60;
        state.motoGain.gain.setTargetAtTime(0.024 + sp * 0.062, t, 0.1);
        state.motoOsc.frequency.setTargetAtTime(fm, t, 0.12);
        if (state.motoOsc2) state.motoOsc2.frequency.setTargetAtTime(fm, t, 0.12);
        state.motoFilter.frequency.setTargetAtTime(220 + sp * 300, t, 0.12);
      } else if (state.motoGain) state.motoGain.gain.setTargetAtTime(0, t, 0.1);
      // bicycle chain whirr + soft sprocket ticks while rolling (quiet, filtered)
      if (on && isBike(state.rideId) && state.bikeGain) {
        const sp = Math.min(1, (pos.bikeSpeed || 0) / 10);   // seated 7.2 → 0.72, standing sprint 10 → 1
        state.bikeGain.gain.setTargetAtTime(sp * 0.018, t, 0.08);
        state.bikeFilter.frequency.setTargetAtTime(700 + sp * 800, t, 0.12);
        if (sp > 0.12 && t >= state.nextBikeTick) {
          state.nextBikeTick = t + 0.17 / (0.35 + sp * 0.65);
          tone('triangle', 1320 + sp * 260, 880, t, 0.018, 0.012 * (0.4 + sp), sfx, 0.002);
        }
      } else if (state.bikeGain) state.bikeGain.gain.setTargetAtTime(0, t, 0.08);
      // drop tower: countdown beeps on the way up, rushing air during the fall, one low thump at the catch
      if (on && state.rideId === 'drop' && state.dropGain) {
        const tt = pos.dropT || 0; let dgv = 0;
        if (tt > 0.9 && tt < 5.4) { if (t >= nextBeep) { nextBeep = t + 0.55; tone('square', 880, 880, t, 0.09, 0.07); } dgv = 0.05; }
        else if (tt >= DROP_FALL_T - 0.05 && tt < DROP_LAND_T + 0.1) dgv = 0.36 * Math.max(0.12, 1 - Math.abs(tt - 8.15) / 1.0);
        state.dropGain.gain.setTargetAtTime(dgv, t, 0.05);
        state.dropFilter.frequency.setTargetAtTime(500 + dgv * 1400, t, 0.06);
        // landing thump: fire once when tNow crosses DROP_LAND_T (skip if the tab resumed mid-ride)
        if (state.lastDropT < DROP_LAND_T && tt >= DROP_LAND_T && tt < DROP_LAND_T + 0.6) {
          tone('sine', 96, 38, t, 0.36, 0.42, sfx, 0.008);
          const n = noiseSrc(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
          f.type = 'lowpass'; f.frequency.value = 320; env(g, t, 0.006, 0.22, 0.22);
          n.connect(f); f.connect(g); g.connect(sfx); n.start(t); n.stop(t + 0.3);
        }
        state.lastDropT = tt;
      } else { if (state.dropGain) state.dropGain.gain.setTargetAtTime(0, t, 0.1); state.lastDropT = 0; }
    },
  };
  return api;
}
