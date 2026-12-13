/**
 * Procedural WebAudio API sound engine for Aggie Simulator.
 * Zero external assets, auto-unlocks on first user gesture, wires onto DavisBus,
 * and strictly suspends/mutes while `ads:showing` is true (Google H5 Games policy).
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

export function createAudio({ bus = DavisBus } = {}) {
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {GainNode | null} */
  let master = null;
  /** @type {AudioBuffer | null} */
  let noiseBuffer = null;
  let muted = false;
  let adShowing = false;
  let disposed = false;

  // State tracking for bus-driven SFX transitions
  /** @type {number | null} */
  let lastBucks = null;
  let lastStars = 0;
  let lastHeistPhase = 'IDLE';
  let lastRipSeconds = -1;
  let lastNitroActive = false;
  let lastMethaneActive = false;
  let hasGoldenCowbell = false;
  let lastRankUpAt = 0;
  let isNight = false;
  /** @type {ReturnType<typeof setInterval> | null} */
  let cricketTimer = null;
  const lastPlayedAt = new Map();
  const pendingTimers = new Set();

  const AudioCtx = (typeof window !== 'undefined')
    ? (window.AudioContext || /** @type {Window & { webkitAudioContext?: typeof AudioContext }} */ (window).webkitAudioContext)
    : null;

  function ensureContext() {
    if (disposed || !AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = (muted || adShowing) ? 0 : 0.72;
      master.connect(ctx.destination);
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 1.2);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  }

  function syncOutputState() {
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const shouldSilence = muted || adShowing;
    try {
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(shouldSilence ? 0 : 0.72, now, 0.015);
      if (adShowing) {
        if (ctx.state === 'running') ctx.suspend().catch(() => {});
      } else if (!muted && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch {
      /* ignore WebAudio state transitions */
    }
  }

  function unlock() {
    if (disposed) return;
    const ac = ensureContext();
    if (!ac) return;
    if (!adShowing && ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
  }

  function setMuted(flag) {
    const next = Boolean(flag);
    const changed = next !== muted;
    muted = next;
    syncOutputState();
    if (changed && !disposed) {
      bus.emit('audio:mute', { muted });
    }
  }

  function isMuted() {
    return muted;
  }

  // ---------- Low-level Synth Helpers ----------

  /** @param {{ type?: OscillatorType, freq?: number, endFreq?: number | null, start?: number, duration?: number, gain?: number, attack?: number, dest?: AudioNode | null }} opts */
  function tone({
    type = 'sine',
    freq = 440,
    endFreq = null,
    start = 0,
    duration = 0.12,
    gain = 0.25,
    attack = 0.005,
    dest = master,
  }) {
    const ac = /** @type {AudioContext} */ (ctx); // callers run after ensureContext()
    const t0 = ac.currentTime + start;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(attack, duration * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(/** @type {AudioNode} */ (dest));
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  /** @param {{ start?: number, duration?: number, gain?: number, filterType?: BiquadFilterType, freq?: number, endFreq?: number | null, q?: number }} opts */
  function noise({
    start = 0,
    duration = 0.15,
    gain = 0.2,
    filterType = 'bandpass',
    freq = 1200,
    endFreq = null,
    q = 1.5,
  }) {
    const ac = /** @type {AudioContext} */ (ctx); // callers run after ensureContext()
    const t0 = ac.currentTime + start;
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    }
    filter.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(/** @type {GainNode} */ (master));
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  function playCowMoo(offset = 0.35, { duration = 0.95, pitchScale = 1, gainScale = 1 } = {}) {
    const ac = /** @type {AudioContext} */ (ctx); // callers run after ensureContext()
    const t0 = ac.currentTime + offset;
    const dur = duration;
    const peakGain = Math.max(0.05, Math.min(0.6, 0.44 * gainScale));

    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(144 * pitchScale, t0);
    osc.frequency.linearRampToValueAtTime(184 * pitchScale, t0 + dur * 0.22);
    osc.frequency.linearRampToValueAtTime(158 * pitchScale, t0 + dur * 0.58);
    osc.frequency.exponentialRampToValueAtTime(108 * pitchScale, t0 + dur);

    // Warm chest sub-harmonic for authentic dairy-barn resonance
    const subOsc = ac.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(72 * pitchScale, t0);
    subOsc.frequency.linearRampToValueAtTime(92 * pitchScale, t0 + dur * 0.24);
    subOsc.frequency.exponentialRampToValueAtTime(54 * pitchScale, t0 + dur);

    // Subtle vocal vibrato
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 5.4;
    lfoGain.gain.value = 5.8 * pitchScale;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // Dual vowel formants ("Mooo")
    const f1 = ac.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(285, t0);
    f1.frequency.linearRampToValueAtTime(365, t0 + dur * 0.32);
    f1.frequency.linearRampToValueAtTime(245, t0 + dur);
    f1.Q.value = 4.0;

    const f2 = ac.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(710, t0);
    f2.frequency.linearRampToValueAtTime(870, t0 + dur * 0.32);
    f2.frequency.linearRampToValueAtTime(600, t0 + dur);
    f2.Q.value = 4.8;

    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakGain, t0 + dur * 0.13);
    env.gain.setValueAtTime(peakGain * 0.9, t0 + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const subGain = ac.createGain();
    subGain.gain.value = 0.45;

    osc.connect(f1);
    osc.connect(f2);
    subOsc.connect(subGain);
    subGain.connect(f1);
    f1.connect(env);
    f2.connect(env);
    env.connect(/** @type {GainNode} */ (master));

    osc.start(t0);
    subOsc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + dur + 0.03);
    subOsc.stop(t0 + dur + 0.03);
    lfo.stop(t0 + dur + 0.03);
  }

  function playBrassCowbell(offset = 0, pitchScale = 1, gainScale = 1) {
    const ac = /** @type {AudioContext} */ (ctx);
    const t0 = ac.currentTime + offset;
    const dur = 0.24;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1120 * pitchScale, t0);
    bp.Q.value = 2.6;

    const env = ac.createGain();
    const peak = Math.max(0.04, 0.24 * gainScale);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peak, t0 + 0.003);
    env.gain.exponentialRampToValueAtTime(peak * 0.28, t0 + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    // Classic 808-style non-harmonic brass cowbell square partials
    [540, 805].forEach((baseFreq) => {
      const osc = ac.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(baseFreq * pitchScale, t0);
      osc.connect(bp);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });

    bp.connect(env);
    env.connect(/** @type {GainNode} */ (master));
    noise({ start: offset, duration: 0.025, gain: 0.09 * gainScale, filterType: 'highpass', freq: 2600, q: 1.4 });
  }

  // Major pentatonic semitone offsets for streak 1..12
  const PENTATONIC_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

  // ---------- Named Sound Effects ----------

  const SFX = {
    click() {
      tone({ type: 'triangle', freq: 860, endFreq: 420, duration: 0.045, gain: 0.16, attack: 0.002 });
    },

    coin() {
      tone({ type: 'sine', freq: 987.77, duration: 0.09, gain: 0.2, start: 0 });
      tone({ type: 'sine', freq: 1318.51, duration: 0.22, gain: 0.22, start: 0.065 });
      tone({ type: 'triangle', freq: 2637.02, duration: 0.16, gain: 0.07, start: 0.065 });
    },

    reelTick() {
      tone({ type: 'triangle', freq: 920, endFreq: 520, duration: 0.028, gain: 0.1, attack: 0.002 });
      noise({ duration: 0.022, gain: 0.06, filterType: 'bandpass', freq: 2400, q: 3 });
    },

    reelStop() {
      tone({ type: 'sine', freq: 195, endFreq: 85, duration: 0.095, gain: 0.28, attack: 0.003 });
      tone({ type: 'triangle', freq: 620, endFreq: 310, duration: 0.05, gain: 0.12, attack: 0.002 });
    },

    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        tone({ type: 'triangle', freq: f, start: i * 0.075, duration: 0.28, gain: 0.2 });
        tone({ type: 'sine', freq: f * 2, start: i * 0.075, duration: 0.2, gain: 0.07 });
      });
    },

    jackpot() {
      // Siren bursts
      for (let i = 0; i < 3; i++) {
        const s = i * 0.28;
        tone({ type: 'sawtooth', freq: 660, endFreq: 1080, start: s, duration: 0.14, gain: 0.12 });
        tone({ type: 'sawtooth', freq: 1080, endFreq: 660, start: s + 0.14, duration: 0.14, gain: 0.12 });
      }
      // Triumphant brass chord progression
      const chord1 = [261.63, 329.63, 392.0, 523.25];
      const chord2 = [293.66, 369.99, 440.0, 587.33];
      const chord3 = [329.63, 415.3, 493.88, 659.25, 1046.5];
      chord1.forEach((f) => tone({ type: 'triangle', freq: f, start: 0.05, duration: 0.35, gain: 0.11 }));
      chord2.forEach((f) => tone({ type: 'triangle', freq: f, start: 0.38, duration: 0.35, gain: 0.11 }));
      chord3.forEach((f) => tone({ type: 'sawtooth', freq: f, start: 0.72, duration: 0.85, gain: 0.08 }));
      // Tercero Cow Moo!
      playCowMoo(0.45);
    },

    ripTick() {
      tone({ type: 'sawtooth', freq: 340, endFreq: 210, duration: 0.06, gain: 0.12, attack: 0.004 });
      noise({ duration: 0.05, gain: 0.08, filterType: 'bandpass', freq: 1500, q: 2.2 });
    },

    registerRip() {
      // Drawer slide + classic metallic cash register ka-ching
      noise({ start: 0, duration: 0.11, gain: 0.16, filterType: 'bandpass', freq: 1600, endFreq: 3200, q: 1.8 });
      tone({ type: 'sine', freq: 2093, start: 0.06, duration: 0.45, gain: 0.24, attack: 0.002 });
      tone({ type: 'triangle', freq: 3136, start: 0.06, duration: 0.34, gain: 0.12, attack: 0.002 });
      tone({ type: 'sine', freq: 4186, start: 0.08, duration: 0.28, gain: 0.08, attack: 0.002 });
    },

    cashBank() {
      const shimmer = [880, 1108.73, 1318.51, 1760];
      shimmer.forEach((f, i) => {
        tone({ type: 'sine', freq: f, start: i * 0.055, duration: 0.26, gain: 0.18 });
      });
      tone({ type: 'triangle', freq: 220, start: 0, duration: 0.36, gain: 0.18 });
    },

    siren() {
      tone({ type: 'sawtooth', freq: 680, endFreq: 980, start: 0, duration: 0.18, gain: 0.14 });
      tone({ type: 'sawtooth', freq: 980, endFreq: 660, start: 0.18, duration: 0.22, gain: 0.14 });
    },

    busted() {
      tone({ type: 'sawtooth', freq: 185, endFreq: 52, start: 0, duration: 0.85, gain: 0.24, attack: 0.01 });
      tone({ type: 'sine', freq: 92.5, endFreq: 38, start: 0, duration: 0.9, gain: 0.32, attack: 0.01 });
      tone({ type: 'triangle', freq: 233.08, endFreq: 110, start: 0.16, duration: 0.65, gain: 0.14 });
    },

    spray() {
      noise({ start: 0, duration: 0.38, gain: 0.28, filterType: 'highpass', freq: 3200, endFreq: 5200, q: 0.8 });
      noise({ start: 0.02, duration: 0.3, gain: 0.16, filterType: 'bandpass', freq: 6200, q: 2.5 });
    },

    bikeBell() {
      [0, 0.14].forEach((offset) => {
        tone({ type: 'sine', freq: 2350, start: offset, duration: 0.24, gain: 0.18, attack: 0.002 });
        tone({ type: 'sine', freq: 4720, start: offset, duration: 0.18, gain: 0.09, attack: 0.002 });
      });
    },

    boost() {
      tone({ type: 'sawtooth', freq: 180, endFreq: 880, start: 0, duration: 0.42, gain: 0.16, attack: 0.02 });
      noise({ start: 0, duration: 0.45, gain: 0.18, filterType: 'bandpass', freq: 500, endFreq: 3400, q: 1.4 });
    },

    achievement() {
      const notes = [739.99, 932.33, 1108.73, 1479.98];
      notes.forEach((f, i) => {
        tone({ type: 'sine', freq: f, start: i * 0.08, duration: 0.42, gain: 0.18, attack: 0.006 });
        tone({ type: 'triangle', freq: f * 0.5, start: i * 0.08, duration: 0.35, gain: 0.08, attack: 0.008 });
      });
    },

    smash() {
      noise({ start: 0, duration: 0.14, gain: 0.28, filterType: 'bandpass', freq: 1100, endFreq: 380, q: 1.2 });
      tone({ type: 'square', freq: 170, endFreq: 55, start: 0, duration: 0.12, gain: 0.2, attack: 0.002 });
      tone({ type: 'sine', freq: 1568, start: 0.04, duration: 0.18, gain: 0.14, attack: 0.002 });
    },

    token(opts = {}) {
      const rawStreak = Number(opts?.streak);
      const streak = Number.isFinite(rawStreak)
        ? Math.max(1, Math.min(12, Math.round(rawStreak)))
        : 1;
      const semitones = PENTATONIC_SEMITONES[streak - 1];
      const base = 523.25 * Math.pow(2, semitones / 12); // C5 upward pentatonic
      const boostGain = Math.min(0.26, 0.19 + (streak - 1) * 0.006);

      tone({ type: 'sine', freq: base, start: 0, duration: 0.11, gain: boostGain, attack: 0.002 });
      tone({ type: 'triangle', freq: base * 1.5, start: 0.038, duration: 0.18, gain: boostGain * 0.82, attack: 0.002 });
      tone({ type: 'sine', freq: base * 2, start: 0.055, duration: 0.22, gain: 0.09, attack: 0.003 });
    },

    rampLaunch() {
      // Spring boing bounce
      const ac = /** @type {AudioContext} */ (ctx);
      const t0 = ac.currentTime;
      const boing = ac.createOscillator();
      const bg = ac.createGain();
      boing.type = 'triangle';
      boing.frequency.setValueAtTime(165, t0);
      boing.frequency.exponentialRampToValueAtTime(520, t0 + 0.09);
      boing.frequency.exponentialRampToValueAtTime(340, t0 + 0.16);
      boing.frequency.exponentialRampToValueAtTime(860, t0 + 0.34);
      bg.gain.setValueAtTime(0.0001, t0);
      bg.gain.linearRampToValueAtTime(0.24, t0 + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
      boing.connect(bg);
      bg.connect(/** @type {GainNode} */ (master));
      boing.start(t0);
      boing.stop(t0 + 0.4);

      // Exhilarating upward synth sweep + airy launch rush
      tone({ type: 'sawtooth', freq: 240, endFreq: 1480, start: 0.03, duration: 0.36, gain: 0.12, attack: 0.015 });
      tone({ type: 'sine', freq: 480, endFreq: 1960, start: 0.05, duration: 0.34, gain: 0.11, attack: 0.012 });
      noise({ start: 0.02, duration: 0.32, gain: 0.14, filterType: 'bandpass', freq: 650, endFreq: 3800, q: 1.4 });
    },

    trickLand() {
      // Triumphant arcade major-9 chord arpeggio + sub landing punch
      tone({ type: 'sine', freq: 145, endFreq: 58, start: 0, duration: 0.14, gain: 0.26, attack: 0.003 });
      const arp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
      arp.forEach((f, i) => {
        const s = 0.02 + i * 0.045;
        tone({ type: 'triangle', freq: f, start: s, duration: 0.28, gain: 0.16, attack: 0.003 });
        tone({ type: 'sine', freq: f * 2, start: s, duration: 0.2, gain: 0.06, attack: 0.003 });
      });
    },

    comboChime(opts = {}) {
      const mult = Math.max(1, Math.min(12, Math.round(Number(opts?.multiplier) || 1)));
      const semi = PENTATONIC_SEMITONES[mult - 1];
      const base = 440 * Math.pow(2, semi / 12);
      tone({ type: 'triangle', freq: base, start: 0, duration: 0.14, gain: 0.15, attack: 0.002 });
      tone({ type: 'sine', freq: base * 1.5, start: 0.04, duration: 0.18, gain: 0.11, attack: 0.003 });
    },

    comboBank(opts = {}) {
      if (opts?.bailed) {
        tone({ type: 'sawtooth', freq: 145, endFreq: 55, start: 0, duration: 0.3, gain: 0.2, attack: 0.005 });
        noise({ start: 0, duration: 0.18, gain: 0.14, filterType: 'lowpass', freq: 650, q: 1.0 });
        return;
      }
      const notes = [659.25, 830.61, 987.77, 1318.51];
      notes.forEach((f, i) => {
        tone({ type: 'sine', freq: f, start: i * 0.045, duration: 0.26, gain: 0.17, attack: 0.003 });
      });
    },

    bossAwaken() {
      // Deep ceramic/bronze midnight gong + ominous harmonic swell
      tone({ type: 'sine', freq: 110, endFreq: 82, start: 0, duration: 1.4, gain: 0.34, attack: 0.01 });
      tone({ type: 'sawtooth', freq: 220, endFreq: 196, start: 0.04, duration: 1.1, gain: 0.16, attack: 0.03 });
      tone({ type: 'triangle', freq: 311.13, endFreq: 293.66, start: 0.12, duration: 0.95, gain: 0.14, attack: 0.02 });
      noise({ start: 0, duration: 0.65, gain: 0.18, filterType: 'bandpass', freq: 420, endFreq: 180, q: 1.8 });
    },

    bossHit() {
      // Ceramic fracture pop + high resonance ping
      noise({ start: 0, duration: 0.11, gain: 0.22, filterType: 'bandpass', freq: 1800, endFreq: 680, q: 1.6 });
      tone({ type: 'triangle', freq: 740, endFreq: 420, start: 0, duration: 0.14, gain: 0.18, attack: 0.002 });
      tone({ type: 'sine', freq: 1480, endFreq: 1120, start: 0.03, duration: 0.18, gain: 0.11, attack: 0.002 });
    },

    bossDefeat() {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      fanfare.forEach((f, i) => {
        const t = i * 0.08;
        tone({ type: 'triangle', freq: f, start: t, duration: 0.55, gain: 0.2, attack: 0.005 });
        tone({ type: 'sine', freq: f * 0.5, start: t, duration: 0.45, gain: 0.12, attack: 0.008 });
      });
    },

    turboWhoosh() {
      // Sub-bass jet thump + wide sweeping filtered white-noise whoosh
      tone({ type: 'sine', freq: 135, endFreq: 42, start: 0, duration: 0.26, gain: 0.34, attack: 0.005 });
      tone({ type: 'sawtooth', freq: 220, endFreq: 940, start: 0.01, duration: 0.34, gain: 0.1, attack: 0.02 });
      noise({ start: 0, duration: 0.48, gain: 0.28, filterType: 'bandpass', freq: 340, endFreq: 3600, q: 1.1 });
      noise({ start: 0.14, duration: 0.36, gain: 0.16, filterType: 'highpass', freq: 2400, endFreq: 800, q: 0.9 });
    },

    driftSpark() {
      // Subtle crisp metallic sizzle tick
      const jitter = 0.88 + Math.random() * 0.28;
      noise({ start: 0, duration: 0.055, gain: 0.09, filterType: 'highpass', freq: 4400 * jitter, endFreq: 7800, q: 1.4 });
      tone({ type: 'triangle', freq: 3300 * jitter, endFreq: 1950 * jitter, start: 0, duration: 0.032, gain: 0.055, attack: 0.002 });
    },

    pileup() {
      // Metallic bicycle clatter crash
      noise({ start: 0, duration: 0.22, gain: 0.26, filterType: 'bandpass', freq: 1450, endFreq: 420, q: 1.3 });
      tone({ type: 'square', freq: 210, endFreq: 68, start: 0, duration: 0.15, gain: 0.18, attack: 0.002 });
      tone({ type: 'triangle', freq: 780, endFreq: 310, start: 0.05, duration: 0.12, gain: 0.14, attack: 0.002 });
      tone({ type: 'triangle', freq: 1120, endFreq: 480, start: 0.11, duration: 0.14, gain: 0.12, attack: 0.002 });
      // Comical wobbly bike bell ring after crash
      [0.14, 0.27].forEach((offset, idx) => {
        const drop = idx === 1 ? 0.92 : 1.0;
        tone({ type: 'sine', freq: 2280 * drop, endFreq: 2140 * drop, start: offset, duration: 0.22, gain: 0.16, attack: 0.002 });
        tone({ type: 'sine', freq: 4580 * drop, start: offset, duration: 0.15, gain: 0.08, attack: 0.002 });
      });
    },

    turkeyGobble() {
      // Hilarious warbling pitched FM wild UC Davis turkey gobble ("gub-gub-gub-gub!")
      const ac = /** @type {AudioContext} */ (ctx);
      const baseT = ac.currentTime;
      const pulses = [
        { offset: 0.0, freq: 455, dur: 0.082 },
        { offset: 0.085, freq: 425, dur: 0.082 },
        { offset: 0.17, freq: 395, dur: 0.085 },
        { offset: 0.258, freq: 335, dur: 0.13 },
      ];

      pulses.forEach(({ offset, freq, dur }) => {
        const t0 = baseT + offset;
        const carrier = ac.createOscillator();
        const mod = ac.createOscillator();
        const modGain = ac.createGain();
        const formant = ac.createBiquadFilter();
        const env = ac.createGain();

        carrier.type = 'sawtooth';
        carrier.frequency.setValueAtTime(freq, t0);
        carrier.frequency.exponentialRampToValueAtTime(freq * 0.78, t0 + dur);

        mod.type = 'sine';
        mod.frequency.setValueAtTime(26, t0);
        modGain.gain.setValueAtTime(115, t0);

        formant.type = 'bandpass';
        formant.frequency.setValueAtTime(1180, t0);
        formant.frequency.exponentialRampToValueAtTime(780, t0 + dur);
        formant.Q.value = 3.4;

        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.32, t0 + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(formant);
        formant.connect(env);
        env.connect(/** @type {GainNode} */ (master));

        carrier.start(t0);
        mod.start(t0);
        carrier.stop(t0 + dur + 0.02);
        mod.stop(t0 + dur + 0.02);
      });
    },

    airhorn() {
      // Punchy 2-tone UC Davis bike bell "ring-ring!" with bright brassy shimmer
      [0, 0.135].forEach((offset, idx) => {
        const pitch = idx === 0 ? 1.0 : 1.06;
        tone({ type: 'sine', freq: 2180 * pitch, start: offset, duration: 0.24, gain: 0.22, attack: 0.002 });
        tone({ type: 'sine', freq: 2860 * pitch, start: offset, duration: 0.2, gain: 0.15, attack: 0.002 });
        tone({ type: 'triangle', freq: 4360 * pitch, start: offset, duration: 0.14, gain: 0.09, attack: 0.002 });
        tone({ type: 'sawtooth', freq: 659.25 * pitch, start: offset, duration: 0.09, gain: 0.06, attack: 0.002 });
      });
    },

    cowTip() {
      // Soft pasture thud + brass Aggie cowbell clank + startled moo + sparkling boost chime
      tone({ type: 'sine', freq: 138, endFreq: 46, start: 0, duration: 0.22, gain: 0.32, attack: 0.004 });
      noise({ start: 0, duration: 0.12, gain: 0.14, filterType: 'bandpass', freq: 420, endFreq: 180, q: 1.1 });
      playBrassCowbell(0.02, 1.0, 0.85);
      playBrassCowbell(0.16, 1.12, 0.55);
      playCowMoo(0.05, { duration: 0.78, pitchScale: 1.08 + (Math.random() - 0.5) * 0.14 });
      const chime = [587.33, 880, 1174.66, 1760];
      chime.forEach((f, i) => {
        tone({ type: 'sine', freq: f, start: 0.08 + i * 0.055, duration: 0.24, gain: 0.15, attack: 0.003 });
        tone({ type: 'triangle', freq: f * 0.5, start: 0.08 + i * 0.055, duration: 0.2, gain: 0.07, attack: 0.004 });
      });
    },

    cowMoo(opts = {}) {
      const pitch = Number.isFinite(Number(opts?.pitchScale))
        ? Number(opts.pitchScale)
        : 0.88 + Math.random() * 0.28;
      const dur = Number.isFinite(Number(opts?.duration))
        ? Number(opts.duration)
        : 0.76 + Math.random() * 0.28;
      const gainScale = Number.isFinite(Number(opts?.gainScale)) ? Number(opts.gainScale) : 1;
      playCowMoo(0.01, { duration: dur, pitchScale: pitch, gainScale });
    },

    cowBell() {
      playBrassCowbell(0, 1.0, 0.95);
      playBrassCowbell(0.13, 1.08, 0.78);
    },

    cowPet() {
      playCowMoo(0.02, { duration: 0.58, pitchScale: 1.24, gainScale: 0.8 });
      tone({ type: 'sine', freq: 659.25, start: 0.05, duration: 0.22, gain: 0.15, attack: 0.004 });
      tone({ type: 'sine', freq: 880.0, start: 0.13, duration: 0.3, gain: 0.17, attack: 0.004 });
    },

    cowStampede() {
      // Rolling pasture hoofbeats + chorus of 3 Tercero cows + ringing brass cowbells
      for (let i = 0; i < 6; i++) {
        tone({ type: 'sine', freq: 115 - (i % 2) * 18, endFreq: 42, start: i * 0.09, duration: 0.11, gain: 0.22, attack: 0.003 });
      }
      playBrassCowbell(0.03, 0.98, 0.9);
      playBrassCowbell(0.24, 1.08, 0.85);
      playCowMoo(0.04, { duration: 0.88, pitchScale: 0.9, gainScale: 0.85 });
      playCowMoo(0.22, { duration: 0.82, pitchScale: 1.12, gainScale: 0.8 });
      playCowMoo(0.42, { duration: 0.92, pitchScale: 1.0, gainScale: 0.75 });
    },

    methaneBoost() {
      // Comical dairy methane ignition pop + sizzling flame rush
      tone({ type: 'sine', freq: 110, endFreq: 310, start: 0, duration: 0.12, gain: 0.28, attack: 0.004 });
      tone({ type: 'sawtooth', freq: 165, endFreq: 760, start: 0.05, duration: 0.42, gain: 0.16, attack: 0.015 });
      noise({ start: 0.03, duration: 0.48, gain: 0.24, filterType: 'bandpass', freq: 420, endFreq: 2900, q: 1.3 });
    },

    turkeySplat() {
      // Wild gobble + bowling-strike feather crash!
      SFX.turkeyGobble();
      tone({ type: 'sine', freq: 175, endFreq: 48, start: 0, duration: 0.16, gain: 0.3, attack: 0.002 });
      noise({ start: 0.01, duration: 0.24, gain: 0.26, filterType: 'bandpass', freq: 1800, endFreq: 550, q: 1.4 });
      tone({ type: 'triangle', freq: 940, endFreq: 420, start: 0.03, duration: 0.08, gain: 0.16, attack: 0.002 });
      tone({ type: 'triangle', freq: 1260, endFreq: 560, start: 0.08, duration: 0.09, gain: 0.14, attack: 0.002 });
      tone({ type: 'triangle', freq: 760, endFreq: 340, start: 0.13, duration: 0.09, gain: 0.12, attack: 0.002 });
    },

    /** @param {{ gainScale?: number, line?: string }} [opts] */
    busHorn(opts = {}) {
      // Deep 2-note Unitrans double-decker bus air horn with subtle line nuance
      const g = Math.max(0.08, Math.min(1.1, Number(opts?.gainScale ?? 1)));
      const code = String(opts?.line || '').charCodeAt(0) || 65;
      const pitch = 0.94 + (code % 7) * 0.02;
      tone({ type: 'sawtooth', freq: 146.83 * pitch, endFreq: 145 * pitch, start: 0, duration: 0.26, gain: 0.14 * g, attack: 0.015 });
      tone({ type: 'sawtooth', freq: 185.0 * pitch, endFreq: 183 * pitch, start: 0, duration: 0.26, gain: 0.12 * g, attack: 0.015 });
      tone({ type: 'triangle', freq: 293.66 * pitch, start: 0, duration: 0.26, gain: 0.1 * g, attack: 0.015 });
      tone({ type: 'sawtooth', freq: 130.81 * pitch, endFreq: 128 * pitch, start: 0.31, duration: 0.44, gain: 0.16 * g, attack: 0.018 });
      tone({ type: 'sawtooth', freq: 164.81 * pitch, endFreq: 162 * pitch, start: 0.31, duration: 0.44, gain: 0.13 * g, attack: 0.018 });
      tone({ type: 'triangle', freq: 261.63 * pitch, start: 0.31, duration: 0.44, gain: 0.1 * g, attack: 0.018 });
    },

    /** @param {{ gainScale?: number }} [opts] */
    busAirbrake(opts = {}) {
      // Pneumatic air-brake hiss + kneeling sigh + gentle 2-note boarding chime
      const g = Math.max(0.08, Math.min(1, Number(opts?.gainScale ?? 1)));
      noise({ start: 0, duration: 0.34, gain: 0.16 * g, filterType: 'bandpass', freq: 2800, endFreq: 650, q: 1.4 });
      tone({ type: 'triangle', freq: 118, endFreq: 68, start: 0.06, duration: 0.28, gain: 0.09 * g, attack: 0.02 });
      tone({ type: 'sine', freq: 659.25, start: 0.18, duration: 0.14, gain: 0.08 * g, attack: 0.008 });
      tone({ type: 'sine', freq: 880, start: 0.29, duration: 0.22, gain: 0.09 * g, attack: 0.008 });
    },

    /** @param {{ gainScale?: number }} [opts] */
    busDepart(opts = {}) {
      // Suspension lift click + diesel spool-up + soft turbo whine
      const g = Math.max(0.08, Math.min(1, Number(opts?.gainScale ?? 1)));
      noise({ start: 0, duration: 0.08, gain: 0.09 * g, filterType: 'highpass', freq: 1800, q: 1.2 });
      tone({ type: 'sawtooth', freq: 58, endFreq: 108, start: 0.03, duration: 0.55, gain: 0.1 * g, attack: 0.04 });
      tone({ type: 'triangle', freq: 116, endFreq: 216, start: 0.03, duration: 0.52, gain: 0.07 * g, attack: 0.04 });
      tone({ type: 'sine', freq: 920, endFreq: 1680, start: 0.08, duration: 0.42, gain: 0.025 * g, attack: 0.05 });
    },

    /** @param {{ gainScale?: number, speed?: number }} [opts] */
    busPassby(opts = {}) {
      // Doppler-shifted low diesel rumble + tire whoosh as a double-decker passes by
      const g = Math.max(0.08, Math.min(1, Number(opts?.gainScale ?? 1)));
      const spd = Math.max(6, Math.min(28, Number(opts?.speed ?? 16)));
      const dur = Math.max(0.45, Math.min(0.95, 11 / spd));
      tone({ type: 'sawtooth', freq: 92, endFreq: 64, start: 0, duration: dur, gain: 0.09 * g, attack: 0.12 });
      tone({ type: 'triangle', freq: 184, endFreq: 128, start: 0, duration: dur, gain: 0.06 * g, attack: 0.12 });
      noise({ start: 0, duration: dur, gain: 0.14 * g, filterType: 'bandpass', freq: 1450, endFreq: 420, q: 0.9 });
    },

    nightCricket() {
      // Subtle Yolo Valley dusk/2 AM cricket pulse
      const p = 0.96 + Math.random() * 0.08;
      for (let c = 0; c < 3; c++) {
        tone({ type: 'sine', freq: 4180 * p, endFreq: 4320 * p, start: c * 0.065, duration: 0.032, gain: 0.026, attack: 0.004 });
      }
    },

    loreUnlock() {
      // Warm resonant UC Davis Lore Codex discovery chord
      const notes = [293.66, 369.99, 440.0, 554.37, 659.25];
      notes.forEach((f, i) => {
        tone({ type: 'sine', freq: f, start: i * 0.065, duration: 0.72, gain: 0.15, attack: 0.018 });
        tone({ type: 'triangle', freq: f * 2, start: i * 0.065 + 0.015, duration: 0.48, gain: 0.055, attack: 0.02 });
      });
    },

    lightClick() {
      // Crisp tactile bike headlight switch click
      tone({ type: 'triangle', freq: 1650, endFreq: 720, start: 0, duration: 0.024, gain: 0.18, attack: 0.001 });
      noise({ start: 0, duration: 0.018, gain: 0.12, filterType: 'highpass', freq: 3400, q: 1.8 });
    },
  };

  function play(name, opts) {
    if (disposed || muted || adShowing) return;
    const fn = SFX[name];
    if (!fn) return;
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    try {
      lastPlayedAt.set(name, performance.now());
      fn(opts);
    } catch {
      /* ignore transient WebAudio scheduling errors */
    }
  }

  function playDebounced(name, minGapMs = 150, opts) {
    const prev = lastPlayedAt.get(name) || 0;
    if (performance.now() - prev < minGapMs) return;
    play(name, opts);
  }

  // ---------- Auto-Unlock on First Gesture ----------

  const onGesture = () => {
    unlock();
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      window.removeEventListener('click', onGesture);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
    window.addEventListener('click', onGesture, { passive: true });
  }

  // ---------- DavisBus Wiring ----------

  const offs = [
    bus.on('ads:showing', (d) => {
      adShowing = Boolean(d?.showing);
      syncOutputState();
    }),

    bus.on('audio:mute', (d) => {
      const next = Boolean(d?.muted);
      if (next !== muted) {
        muted = next;
        syncOutputState();
      }
    }),

    bus.on('wallet:update', (d) => {
      const bucks = Number(d?.aggieBucks);
      if (!Number.isFinite(bucks)) return;
      if (lastBucks !== null && bucks > lastBucks) {
        play('coin');
      }
      lastBucks = bucks;
    }),

    bus.on('heat:change', (d) => {
      const stars = Number(d?.stars) || 0;
      if (stars > lastStars) {
        play('siren');
      }
      lastStars = stars;
    }),

    bus.on('heist:state', (d) => {
      const phase = d?.phase || 'IDLE';
      const secs = Number(d?.secondsLeft ?? -1);
      if (phase === 'RIPPING') {
        if (lastHeistPhase !== 'RIPPING') {
          play('ripTick');
          lastRipSeconds = secs;
        } else if (secs > 0 && secs <= 5 && secs !== lastRipSeconds) {
          play('ripTick');
          lastRipSeconds = secs;
        }
      } else if (phase === 'CARRYING' && lastHeistPhase !== 'CARRYING') {
        play('registerRip');
      } else if (phase === 'CRACKED' && lastHeistPhase !== 'CRACKED') {
        play('cashBank');
      } else if (phase === 'BUSTED' && lastHeistPhase !== 'BUSTED') {
        play('busted');
      }
      lastHeistPhase = phase;
    }),

    bus.on('achievement:unlock', (d) => {
      if (String(d?.id || '').startsWith('RANK_') && performance.now() - lastRankUpAt < 300) return;
      playDebounced('achievement', 150);
    }),
    bus.on('rank:up', () => {
      lastRankUpAt = performance.now();
      playDebounced('achievement', 150);
    }),
    bus.on('crime:done', (d) => {
      switch (d?.kind) {
        case 'CRACK':
        case 'CHOP':
        case 'CAMPUS_HEIST':
          playDebounced('cashBank', 180);
          break;
        case 'RIP':
          if (performance.now() - (lastPlayedAt.get('registerRip') || 0) >= 180) {
            playDebounced('smash', 160);
          }
          break;
        case 'BIKE_CUT':
          playDebounced('smash', 140);
          break;
        case 'COW_TIP':
          if (performance.now() - (lastPlayedAt.get('cowTip') || 0) >= 280) {
            playDebounced('cowTip', 250);
          }
          break;
        case 'BATHROOM':
        case 'COUNTERFEIT':
          playDebounced('coin', 140);
          break;
        case 'COUNTERFEIT_CAUGHT':
          playDebounced('siren', 180);
          break;
        case 'COFFEE':
          playDebounced('boost', 180);
          break;
        case 'ESCAPE':
          playDebounced('win', 200);
          break;
        default:
          break;
      }
    }),
    bus.on('slots:bonusSmashResult', () => play('smash')),
    bus.on('jackpot:won', () => play('jackpot')),
    bus.on('jackpot:remoteWon', () => play('jackpot')),
    bus.on('input:spray', () => play('spray')),

    bus.on('buff:nitro', (d) => {
      const active = Boolean(d?.active);
      if (active && !lastNitroActive) play('boost');
      lastNitroActive = active;
    }),

    bus.on('buff:methane', (d) => {
      const active = Boolean(d?.active);
      if (active && !lastMethaneActive) playDebounced('methaneBoost', 240);
      lastMethaneActive = active;
    }),

    bus.on('garage:update', (d) => {
      if (typeof d?.accessory === 'string') {
        const acc = d.accessory.toLowerCase();
        hasGoldenCowbell = acc === 'cowbell' || acc === 'bell';
      }
    }),

    // Arcade & Campus Sandbox SFX auto-wiring
    bus.on('toy:token', (d) => {
      play('token', { streak: d?.streak });
    }),
    bus.on('toy:boost', () => {
      playDebounced('turboWhoosh', 140);
    }),
    bus.on('stunt:trick', () => {
      playDebounced('trickLand', 180);
    }),
    bus.on('stunt:combo', (d) => {
      if (d?.active && (Number(d?.multiplier) || 1) >= 2) {
        playDebounced('comboChime', 140, { multiplier: d.multiplier });
      }
    }),
    bus.on('stunt:bank', (d) => {
      playDebounced('comboBank', 180, { bailed: Boolean(d?.bailed) });
    }),
    bus.on('egghead:awaken', () => {
      playDebounced('bossAwaken', 500);
    }),
    bus.on('egghead:hit', () => {
      playDebounced('bossHit', 140);
    }),
    bus.on('egghead:defeated', () => {
      playDebounced('bossDefeat', 600);
    }),
    bus.on('toy:pileup', () => {
      playDebounced('pileup', 220);
    }),
    bus.on('player:bell', (d) => {
      if (hasGoldenCowbell) {
        play('cowBell');
      } else {
        play('airhorn');
      }
      if ((Number(d?.turkeysScattered) || 0) > 0) {
        const tid = setTimeout(() => {
          pendingTimers.delete(tid);
          play('turkeyGobble');
        }, 120);
        pendingTimers.add(tid);
      }
      const cowsMooed = Number(d?.cowsMooed) || 0;
      if (cowsMooed > 0) {
        const tid1 = setTimeout(() => {
          pendingTimers.delete(tid1);
          play('cowMoo', { pitchScale: 1.04 });
        }, 140);
        pendingTimers.add(tid1);
        if (cowsMooed >= 2) {
          const tid2 = setTimeout(() => {
            pendingTimers.delete(tid2);
            play('cowMoo', { pitchScale: 0.88, gainScale: 0.78 });
          }, 340);
          pendingTimers.add(tid2);
        }
      }
    }),
    bus.on('cow:tipped', () => {
      playDebounced('cowTip', 250);
    }),
    bus.on('cow:remoteTipped', () => {
      playDebounced('cowMoo', 450, { gainScale: 0.55, pitchScale: 0.95 });
    }),
    bus.on('cow:moo', (d) => {
      playDebounced('cowMoo', 180, d);
    }),
    bus.on('cow:pet', () => {
      playDebounced('cowPet', 200);
    }),
    bus.on('cow:milk', () => {
      playDebounced('cowPet', 200);
    }),
    bus.on('cow:stampede', () => {
      playDebounced('cowStampede', 600);
    }),
    bus.on('net:emote', (d) => {
      if (d?.emoji === '🐄') {
        playDebounced('cowMoo', 320, { pitchScale: 1.06, gainScale: 0.85 });
      }
    }),
    bus.on('turkey:splat', () => {
      playDebounced('turkeySplat', 160);
    }),
    bus.on('unitrans:honk', (d) => {
      playDebounced('busHorn', 500, d);
    }),
    bus.on('unitrans:airbrake', (d) => {
      playDebounced('busAirbrake', 650, d);
    }),
    bus.on('unitrans:depart', (d) => {
      playDebounced('busDepart', 650, d);
    }),
    bus.on('unitrans:passby', (d) => {
      playDebounced('busPassby', 750, d);
    }),
    bus.on('time:tick', (d) => {
      const h = Number(d?.hourFloat);
      const phase = String(d?.lightingPhase || '');
      isNight = (Number.isFinite(h) && (h >= 19.5 || h < 5.5)) || phase === 'ROBBERY_2AM' || phase === 'DUSK';
    }),
    bus.on('lore:discovered', () => {
      playDebounced('loreUnlock', 300);
    }),
    bus.on('player:lights', () => {
      playDebounced('lightClick', 100);
    }),
  ];

  if (typeof setInterval === 'function' && typeof window !== 'undefined') {
    cricketTimer = setInterval(() => {
      if (isNight && !disposed && !muted && !adShowing && ctx && ctx.state === 'running') {
        play('nightCricket');
      }
    }, 6500);
  }

  return {
    play,
    unlock,
    setMuted,
    isMuted,
    dispose() {
      disposed = true;
      if (cricketTimer !== null) {
        clearInterval(cricketTimer);
        cricketTimer = null;
      }
      pendingTimers.forEach((tid) => clearTimeout(tid));
      pendingTimers.clear();
      offs.forEach((off) => off());
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', onGesture);
        window.removeEventListener('keydown', onGesture);
        window.removeEventListener('click', onGesture);
      }
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
        master = null;
      }
    },
  };
}
