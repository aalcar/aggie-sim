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
  let lastRankUpAt = 0;
  const lastPlayedAt = new Map();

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
    muted = !!flag;
    syncOutputState();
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

  function playCowMoo(offset = 0.35) {
    const ac = /** @type {AudioContext} */ (ctx); // callers run after ensureContext()
    const t0 = ac.currentTime + offset;
    const dur = 0.95;

    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(148, t0);
    osc.frequency.linearRampToValueAtTime(182, t0 + 0.22);
    osc.frequency.linearRampToValueAtTime(160, t0 + 0.55);
    osc.frequency.exponentialRampToValueAtTime(112, t0 + dur);

    // Subtle vocal vibrato
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 5.6;
    lfoGain.gain.value = 5.5;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // Dual vowel formants ("Mooo")
    const f1 = ac.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(290, t0);
    f1.frequency.linearRampToValueAtTime(360, t0 + 0.3);
    f1.frequency.linearRampToValueAtTime(250, t0 + dur);
    f1.Q.value = 4.2;

    const f2 = ac.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(720, t0);
    f2.frequency.linearRampToValueAtTime(860, t0 + 0.3);
    f2.frequency.linearRampToValueAtTime(610, t0 + dur);
    f2.Q.value = 5.0;

    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.42, t0 + 0.12);
    env.gain.setValueAtTime(0.38, t0 + 0.62);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(env);
    f2.connect(env);
    env.connect(/** @type {GainNode} */ (master));

    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + dur + 0.03);
    lfo.stop(t0 + dur + 0.03);
  }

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
  };

  function play(name) {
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
      fn();
    } catch {
      /* ignore transient WebAudio scheduling errors */
    }
  }

  function playDebounced(name, minGapMs = 150) {
    const prev = lastPlayedAt.get(name) || 0;
    if (performance.now() - prev < minGapMs) return;
    play(name);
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
      adShowing = !!d?.showing;
      syncOutputState();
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
          playDebounced('cashBank', 180);
          break;
        case 'RIP':
          if (performance.now() - (lastPlayedAt.get('registerRip') || 0) >= 180) {
            playDebounced('smash', 160);
          }
          break;
        case 'BIKE_CUT':
        case 'COW_TIP':
          playDebounced('smash', 140);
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
      const active = !!d?.active;
      if (active && !lastNitroActive) play('boost');
      lastNitroActive = active;
    }),
  ];

  return {
    play,
    unlock,
    setMuted,
    isMuted,
    dispose() {
      disposed = true;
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
