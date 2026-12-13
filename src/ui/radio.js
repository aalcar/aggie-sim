/**
 * KDVS 90.3 FM — Davis Campus Radio
 * Zero-asset 100% procedural WebAudio adaptive soundtrack station for Aggie Simulator.
 *
 * Dynamically adapts to DavisBus (`time:tick` and `heat:change`) or manual station cycling:
 *  - CHILL:     Yolo Golden Hour Groove (104 BPM lo-fi Rhodes Fmaj7-Em7-Dm7-Cmaj7 + funk bass + dusty drums)
 *  - SYNTHWAVE: 2:00 AM G Street Heist Synthwave (118 BPM pulsing minor arp + sub-bass + crisp hats)
 *  - CHASE:     Davis PD Pursuit Breakbeat (136 BPM driving bass + punchy breakbeat + tension stabs)
 *  - AUTO:      Automatic selection from heatStars & robbery window
 *
 * Starts OFF by default so headless smoke tests stay silent.
 * Strictly obeys Google H5 Games policy (`ads:showing`) and `audio:mute`.
 */
import { DavisBus, CLOCK_CONFIG } from '../../contracts/WORLD_CONTRACT.js';

export const STATION_NAME = 'KDVS 90.3 FM — Davis Campus Radio';

const MASTER_GAIN = 0.14;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.12;
const STATION_MODES = ['AUTO', 'CHILL', 'SYNTHWAVE', 'CHASE'];

const TRACKS = Object.freeze({
  CHILL: {
    id: 'CHILL',
    name: 'Yolo Golden Hour Groove',
    bpm: 104,
  },
  SYNTHWAVE: {
    id: 'SYNTHWAVE',
    name: '2:00 AM G Street Heist Synthwave',
    bpm: 118,
  },
  CHASE: {
    id: 'CHASE',
    name: 'Davis PD Pursuit Breakbeat',
    bpm: 136,
  },
});

// Musical pitch table (Hz)
const N = Object.freeze({
  A1: 55.00, Bb1: 58.27, B1: 61.74,
  C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25,
});

// ---------- Track Patterns (4 bars x 16 steps = 64 steps) ----------

// 1. CHILL: Fmaj7 - Em7 - Dm7 - Cmaj7
const CHILL_CHORDS = [
  [N.F3, N.A3, N.C4, N.E4, N.G4],  // Fmaj9
  [N.E3, N.G3, N.B3, N.D4],        // Em7
  [N.D3, N.F3, N.A3, N.C4],        // Dm7
  [N.C3, N.E3, N.G3, N.B3, N.D4],  // Cmaj9
];

const CHILL_BASS = [
  // Bar 0 (F)
  { 0: N.F2, 3: N.F2, 6: N.A2, 10: N.C3, 14: N.G2 },
  // Bar 1 (E)
  { 0: N.E2, 3: N.E2, 6: N.G2, 10: N.B2, 14: N.D2 },
  // Bar 2 (D)
  { 0: N.D2, 3: N.D2, 6: N.F2, 10: N.A2, 14: N.G2 },
  // Bar 3 (C)
  { 0: N.C2, 3: N.G2, 6: N.E2, 10: N.G2, 12: N.E2, 14: N.D2 },
];

// 2. SYNTHWAVE: Dm - Bb - C - Am
const SYNTH_SUB = [N.D2, N.Bb1, N.C2, N.A1];
const SYNTH_PADS = [
  [N.D3, N.F3, N.A3],
  [N.Bb2, N.D3, N.F3],
  [N.C3, N.E3, N.G3],
  [N.A2, N.C3, N.E3],
];
const SYNTH_ARP = [
  [N.D3, N.F3, N.A3, N.D4, N.A3, N.F3, N.C4, N.A3],
  [N.Bb2, N.D3, N.F3, N.Bb3, N.F3, N.D3, N.A3, N.F3],
  [N.C3, N.E3, N.G3, N.C4, N.G3, N.E3, N.B3, N.G3],
  [N.A2, N.C3, N.E3, N.A3, N.E3, N.C3, N.G3, N.E3],
];

// 3. CHASE: High-tension Em / Phrygian breakbeat
const CHASE_BASS = [
  { 0: N.E2, 2: N.E2, 3: N.E3, 6: N.E2, 8: N.E2, 10: N.D3, 11: N.E2, 14: N.G2 },
  { 0: N.E2, 2: N.E2, 3: N.G2, 6: N.A2, 8: N.E2, 10: N.G2, 11: N.A2, 14: N.B2 },
  { 0: N.F2, 2: N.F2, 3: N.C3, 6: N.F2, 8: N.G2, 10: N.G2, 11: N.D3, 14: N.G2 },
  { 0: N.B1, 2: N.B1, 3: N.D2, 6: N.Eb2, 8: N.B1, 10: N.D2, 12: N.Eb2, 14: N.E2 },
];
const CHASE_STABS = [
  [N.E3, N.G3, N.B3, N.D4],
  [N.E3, N.A3, N.B3, N.E4],
  [N.F3, N.A3, N.C4, N.E4],
  [N.B2, N.Eb3, N.A3, N.D4],
];

/** @param {{ bus?: typeof DavisBus, audio?: ReturnType<typeof import('./audio.js').createAudio> | null }} [opts] */
export function createRadio({ bus = DavisBus, audio = null } = {}) {
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {DynamicsCompressorNode | null} */
  let busOut = null;
  /** @type {GainNode | null} */
  let masterGain = null;
  /** @type {AudioBuffer | null} */
  let noiseBuffer = null;

  let enabled = false;
  let stationMode = 'AUTO'; // 'AUTO' | 'CHILL' | 'SYNTHWAVE' | 'CHASE'
  let activeTrackId = 'CHILL';

  let heatStars = 0;
  let isRobberyWindow = false;
  let adShowing = false;
  let muted = Boolean(audio?.isMuted?.());
  let disposed = false;

  /** @type {ReturnType<typeof setInterval> | null} */
  let timerId = null;
  let nextNoteTime = 0;
  let currentStep = 0;

  const AudioCtx = (typeof window !== 'undefined')
    ? (window.AudioContext || /** @type {Window & { webkitAudioContext?: typeof AudioContext }} */ (window).webkitAudioContext)
    : null;

  function resolveActiveTrackId() {
    if (stationMode !== 'AUTO') return stationMode;
    if (heatStars >= 2) return 'CHASE';
    if (isRobberyWindow) return 'SYNTHWAVE';
    return 'CHILL';
  }

  function getTrackMeta() {
    return TRACKS[activeTrackId] || TRACKS.CHILL;
  }

  function getTrackName() {
    return getTrackMeta().name;
  }

  function emitState() {
    if (disposed) return;
    const track = getTrackMeta();
    bus.emit('radio:state', {
      enabled,
      mode: stationMode,
      activeMode: track.id,
      trackName: track.name,
      station: STATION_NAME,
      bpm: track.bpm,
    });
  }

  function ensureContext() {
    if (disposed || !AudioCtx) return null;
    if (!ctx) {
      const ac = new AudioCtx();
      ctx = ac;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.008;
      comp.release.value = 0.16;

      const gain = ac.createGain();
      gain.gain.value = 0;
      masterGain = gain;

      comp.connect(gain);
      gain.connect(ac.destination);
      busOut = comp;
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.6);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  }

  function rampMasterGain(target, durationSec) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    try {
      const current = masterGain.gain.value;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(current, now);
      masterGain.gain.linearRampToValueAtTime(target, now + Math.max(0.01, durationSec));
    } catch {
      /* ignore WebAudio scheduling transitions */
    }
  }

  function shouldPlayAudio() {
    return enabled && !adShowing && !muted && !disposed;
  }

  function stopScheduler() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function startScheduler() {
    if (timerId !== null || !ctx || disposed) return;
    nextNoteTime = ctx.currentTime + 0.05;
    timerId = setInterval(schedulerTick, LOOKAHEAD_MS);
  }

  function syncPlaybackState(fadeSec = 0.3) {
    if (disposed) return;

    if (adShowing || muted) {
      stopScheduler();
      if (ctx && masterGain) {
        // Immediate clean mute for Google H5 ad compliance
        rampMasterGain(0, 0.03);
        try {
          if (ctx.state === 'running') ctx.suspend().catch(() => {});
        } catch {
          /* ignore */
        }
      }
      return;
    }

    if (!enabled) {
      stopScheduler();
      if (ctx && masterGain) {
        rampMasterGain(0, fadeSec);
        const capturedCtx = ctx;
        setTimeout(() => {
          if (!shouldPlayAudio() && capturedCtx && capturedCtx.state === 'running') {
            capturedCtx.suspend().catch(() => {});
          }
        }, Math.ceil(fadeSec * 1000) + 40);
      }
      return;
    }

    // Active playback
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    rampMasterGain(MASTER_GAIN, fadeSec);
    startScheduler();
  }

  // ---------- Procedural Instrument Voices ----------

  function playKick(t, { pitchStart = 135, pitchEnd = 42, decay = 0.22, gain = 0.62 } = {}) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchStart, t);
    osc.frequency.exponentialRampToValueAtTime(pitchEnd, t + 0.075);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);

    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.02);
  }

  function playSnare(t, { toneFreq = 190, filterFreq = 1800, decay = 0.16, gain = 0.32 } = {}) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    // Filtered noise burst
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.value = 1.1;

    const ng = ac.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(gain, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + decay);

    src.connect(filter);
    filter.connect(ng);
    ng.connect(out);
    src.start(t);
    src.stop(t + decay + 0.02);

    // Body thump
    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(toneFreq, t);
    osc.frequency.exponentialRampToValueAtTime(toneFreq * 0.55, t + 0.06);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(gain * 0.55, t + 0.002);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    osc.connect(og);
    og.connect(out);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  function playHiHat(t, { open = false, gain = 0.12, cutoff = 7200 } = {}) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    const dur = open ? 0.18 : 0.045;
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(cutoff, t);

    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(hp);
    hp.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(t + dur + 0.015);
  }

  function playRhodesChord(t, freqs, duration, gain = 0.15) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2100, t);
    lp.frequency.exponentialRampToValueAtTime(950, t + duration);
    lp.Q.value = 0.8;
    lp.connect(out);

    const perVoice = gain / Math.max(1, freqs.length * 0.72);
    freqs.forEach((f, idx) => {
      // Warm Rhodes body
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.value = (idx % 2 === 0 ? -3 : 3);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(perVoice, t + 0.012);
      g.gain.exponentialRampToValueAtTime(perVoice * 0.35, t + duration * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + duration + 0.03);

      // Soft Rhodes bell tine overtone
      const tine = ac.createOscillator();
      const tg = ac.createGain();
      tine.type = 'triangle';
      tine.frequency.setValueAtTime(f * 2, t);
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(perVoice * 0.24, t + 0.006);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.28, duration * 0.4));
      tine.connect(tg);
      tg.connect(lp);
      tine.start(t);
      tine.stop(t + 0.32);
    });
  }

  /** @param {number} t @param {number} freq @param {number} duration @param {{ type?: OscillatorType, cutoff?: number, cutoffEnd?: number, gain?: number, q?: number }} [opts] */
  function playBass(t, freq, duration, { type = 'triangle', cutoff = 520, cutoffEnd = 220, gain = 0.34, q = 1.6 } = {}) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    const osc = ac.createOscillator();
    const lp = ac.createBiquadFilter();
    const g = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffEnd), t + duration);
    lp.Q.value = q;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(lp);
    lp.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function playSynthArp(t, freq, duration, gain = 0.16) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    const osc = ac.createOscillator();
    const lp = ac.createBiquadFilter();
    const g = ac.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, t);
    lp.frequency.exponentialRampToValueAtTime(420, t + duration);
    lp.Q.value = 3.2;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(lp);
    lp.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function playPad(t, freqs, duration, gain = 0.11) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, t);
    lp.connect(out);

    const perVoice = gain / Math.max(1, freqs.length);
    freqs.forEach((f, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.value = idx % 2 === 0 ? -7 : 7;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(perVoice, t + 0.25);
      g.gain.setValueAtTime(perVoice * 0.85, t + duration * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + duration + 0.04);
    });
  }

  function playTensionStab(t, freqs, duration, gain = 0.18) {
    if (!ctx || !busOut) return;
    const ac = ctx;
    const out = busOut;
    const bp = ac.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.setValueAtTime(3200, t);
    bp.frequency.exponentialRampToValueAtTime(700, t + duration);
    bp.Q.value = 2.4;
    bp.connect(out);

    const perVoice = gain / Math.max(1, freqs.length * 0.8);
    freqs.forEach((f, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.value = (idx - 1.5) * 6;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(perVoice, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(g);
      g.connect(bp);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    });
  }

  // ---------- Step Sequencer ----------

  function scheduleStep(stepIndex, t, stepSec) {
    const bar = Math.floor(stepIndex / 16) % 4;
    const step = stepIndex % 16;

    if (activeTrackId === 'CHILL') {
      // Subtle lo-fi swing on odd 16ths
      const swung = (step % 2 === 1) ? t + stepSec * 0.14 : t;

      // Warm Rhodes chord voicings
      if (step === 0) {
        playRhodesChord(t, CHILL_CHORDS[bar], stepSec * 9.5, 0.2);
      } else if (step === 10) {
        playRhodesChord(t, CHILL_CHORDS[bar], stepSec * 5.2, 0.14);
      }

      // Bouncy funk bassline
      const bassNote = CHILL_BASS[bar][step];
      if (bassNote) {
        playBass(swung, bassNote, stepSec * 2.1, {
          type: 'triangle',
          cutoff: 680,
          cutoffEnd: 240,
          gain: 0.36,
          q: 1.4,
        });
      }

      // Soft lo-fi drums
      if (step === 0 || step === 7 || step === 10) {
        playKick(swung, { pitchStart: 118, pitchEnd: 44, decay: 0.21, gain: 0.52 });
      }
      if (step === 4 || step === 12) {
        playSnare(t, { toneFreq: 185, filterFreq: 1550, decay: 0.14, gain: 0.24 });
      }
      if (step % 2 === 0) {
        const accent = step % 4 === 2 ? 0.11 : 0.065;
        playHiHat(t, { open: step === 14 && bar === 3, gain: accent, cutoff: 6400 });
      }
      return;
    }

    if (activeTrackId === 'SYNTHWAVE') {
      // Atmospheric minor pad on beat 1 of each bar
      if (step === 0) {
        playPad(t, SYNTH_PADS[bar], stepSec * 15.5, 0.13);
      }

      // Pulsing 16th-note minor arpeggio
      const arpSeq = SYNTH_ARP[bar];
      const arpFreq = arpSeq[step % arpSeq.length];
      playSynthArp(t, arpFreq, stepSec * 1.45, step % 4 === 0 ? 0.17 : 0.12);

      // Driving 8th-note sub-bass pulse
      if (step % 2 === 0) {
        playBass(t, SYNTH_SUB[bar], stepSec * 1.75, {
          type: 'sawtooth',
          cutoff: 380,
          cutoffEnd: 130,
          gain: 0.34,
          q: 2.2,
        });
      }

      // Crisp 80s drums
      if (step === 0 || step === 4 || step === 8 || step === 12) {
        playKick(t, { pitchStart: 145, pitchEnd: 40, decay: 0.2, gain: 0.58 });
      }
      if (step === 4 || step === 12) {
        playSnare(t, { toneFreq: 210, filterFreq: 2300, decay: 0.22, gain: 0.34 });
      }
      if (step === 14) {
        playHiHat(t, { open: true, gain: 0.14, cutoff: 7600 });
      } else if (step % 2 === 1) {
        playHiHat(t, { open: false, gain: 0.11, cutoff: 8200 });
      } else {
        playHiHat(t, { open: false, gain: 0.06, cutoff: 8200 });
      }
      return;
    }

    // CHASE — Davis PD Pursuit Breakbeat (136 BPM)
    const bassNote = CHASE_BASS[bar][step];
    if (bassNote) {
      playBass(t, bassNote, stepSec * 1.5, {
        type: 'sawtooth',
        cutoff: 1150,
        cutoffEnd: 240,
        gain: 0.38,
        q: 3.0,
      });
    }

    // Tension synth stabs
    if (step === 0 || step === 6 || (bar === 3 && step === 12)) {
      playTensionStab(t, CHASE_STABS[bar], stepSec * 1.9, step === 0 ? 0.2 : 0.15);
    }

    // Punchy breakbeat drums
    if (step === 0 || step === 6 || step === 10 || (bar === 3 && step === 14)) {
      playKick(t, { pitchStart: 162, pitchEnd: 44, decay: 0.18, gain: 0.68 });
    }
    if (step === 4 || step === 12) {
      playSnare(t, { toneFreq: 225, filterFreq: 2600, decay: 0.16, gain: 0.4 });
    } else if (step === 7 || step === 9 || step === 15) {
      // Breakbeat ghost snare roll
      playSnare(t, { toneFreq: 240, filterFreq: 2900, decay: 0.08, gain: 0.16 });
    }
    if (step === 2 || step === 10) {
      playHiHat(t, { open: true, gain: 0.13, cutoff: 7400 });
    } else {
      playHiHat(t, { open: false, gain: step % 2 === 0 ? 0.1 : 0.06, cutoff: 8400 });
    }
  }

  function schedulerTick() {
    if (!shouldPlayAudio() || !ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
      return;
    }
    const track = getTrackMeta();
    const stepSec = 60 / track.bpm / 4;

    // Catch up cleanly if tab was backgrounded
    if (nextNoteTime < ctx.currentTime - 0.25) {
      nextNoteTime = ctx.currentTime + 0.04;
    }

    while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      try {
        scheduleStep(currentStep, nextNoteTime, stepSec);
      } catch {
        /* ignore transient WebAudio scheduling errors */
      }
      nextNoteTime += stepSec;
      currentStep = (currentStep + 1) % 64;
    }
  }

  function refreshTrack(forceEmit = false) {
    const nextTrack = resolveActiveTrackId();
    const changed = nextTrack !== activeTrackId;
    if (changed) {
      activeTrackId = nextTrack;
      // Align cleanly to start of a phrase when switching energy modes
      currentStep = 0;
      if (ctx && shouldPlayAudio()) {
        // Gentle brief dip on track switch so transitions feel smooth
        rampMasterGain(MASTER_GAIN * 0.45, 0.08);
        setTimeout(() => {
          if (shouldPlayAudio()) rampMasterGain(MASTER_GAIN, 0.28);
        }, 90);
      }
    }
    if (changed || forceEmit) {
      emitState();
    }
  }

  // ---------- Public Controls ----------

  function setEnabled(flag) {
    if (disposed) return false;
    const next = Boolean(flag);
    if (next === enabled) return enabled;
    enabled = next;
    activeTrackId = resolveActiveTrackId();
    if (enabled) {
      currentStep = 0;
    }
    syncPlaybackState(enabled ? 0.45 : 0.22);
    emitState();
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function isEnabled() {
    return enabled;
  }

  function cycleStation() {
    if (disposed) return getTrackName();
    const idx = STATION_MODES.indexOf(stationMode);
    stationMode = STATION_MODES[(idx + 1) % STATION_MODES.length];
    refreshTrack(true);
    return getTrackName();
  }

  // ---------- DavisBus Wiring ----------

  const offs = [
    bus.on('time:tick', (d) => {
      if (typeof d?.isRobberyWindow === 'boolean') {
        isRobberyWindow = d.isRobberyWindow;
      } else if (Number.isFinite(Number(d?.hourFloat))) {
        const h = ((Number(d.hourFloat) % 24) + 24) % 24;
        isRobberyWindow = h >= CLOCK_CONFIG.robberyStartHour && h < CLOCK_CONFIG.robberyEndHour;
      }
      refreshTrack(false);
    }),

    bus.on('heat:change', (d) => {
      heatStars = Math.max(0, Number(d?.stars) || 0);
      refreshTrack(false);
    }),

    bus.on('ads:showing', (d) => {
      adShowing = Boolean(d?.showing);
      syncPlaybackState(0.25);
    }),

    bus.on('audio:mute', (d) => {
      muted = Boolean(d?.muted);
      syncPlaybackState(0.2);
    }),

    bus.on('radio:toggle', (d) => {
      if (typeof d?.enabled === 'boolean') {
        setEnabled(d.enabled);
      } else {
        toggle();
      }
    }),

    bus.on('radio:cycle', () => {
      cycleStation();
    }),
  ];

  return {
    toggle,
    setEnabled,
    isEnabled,
    getTrackName,
    cycleStation,
    getMode: () => stationMode,
    getActiveTrackId: () => activeTrackId,
    dispose() {
      disposed = true;
      enabled = false;
      stopScheduler();
      offs.forEach((off) => off());
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
        busOut = null;
        masterGain = null;
      }
    },
  };
}
