// Procedural Web Audio synth: wind rush, pentatonic ring chimes, anchor brass chord & storm thunder.
const PENTATONIC_HZ = [392, 440, 493.88, 587.33, 659.25, 783.99, 880];

export function createAudioEngine(state, bus) {
  let ctx = null; let windGain = null; let windFilter = null; let muted = false;

  function ensureContext() {
    if (muted || ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = (state.rng() * 2 - 1) * 0.45;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 340; windFilter.Q.value = 1.6;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      src.connect(windFilter).connect(windGain).connect(ctx.destination); src.start();
    } catch { ctx = null; }
  }

  function playTone(hz, dur, type = 'triangle', peak = 0.14, delay = 0) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(hz * (1 + (state.rng() - 0.5) * 0.04), now);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(peak, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(ctx.destination); osc.start(now); osc.stop(now + dur + 0.03);
  }

  const playChord = (notes) => notes.forEach(([f, d, t, p, dl]) => playTone(f, d, t, p, dl));
  bus.on('userGesture', () => { ensureContext(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); });
  bus.on('ringBoost', (e) => { const hz = PENTATONIC_HZ[Math.min(6, (e.streak || 1) - 1)]; playChord([[hz, 0.36, 'triangle', 0.16, 0], [hz * 1.5, 0.28, 'sine', 0.09, 0.05]]); });
  bus.on('anchorIgnited', () => playChord([[196, 0.95, 'sawtooth', 0.12, 0], [293.66, 0.9, 'triangle', 0.14, 0.08], [392, 1.05, 'triangle', 0.15, 0.16], [587.33, 1.2, 'sine', 0.12, 0.24]]));
  bus.on('relicCollected', () => playChord([[523.25, 0.32, 'sine', 0.14, 0], [659.25, 0.36, 'sine', 0.14, 0.07], [783.99, 0.55, 'triangle', 0.15, 0.14]]));
  bus.on('grappleLatch', () => playChord([[620, 0.14, 'square', 0.08, 0], [940, 0.18, 'triangle', 0.09, 0.04]]));
  bus.on('stormHazard', () => playChord([[82, 0.72, 'sawtooth', 0.13, 0], [64, 0.85, 'triangle', 0.11, 0.06]]));
  bus.on('summitReached', () => [261.63, 329.63, 392, 523.25, 659.25].forEach((hz, i) => playTone(hz, 1.2, 'triangle', 0.13, i * 0.1)));

  function update() {
    if (!ctx || !windGain || !windFilter || muted || state.phase !== 'playing') {
      if (windGain && ctx) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      return;
    }
    const p = state.player; const spd = Math.hypot(p.vx, p.vy, p.vz);
    windGain.gain.setTargetAtTime(Math.min(0.11, (spd / 45) * (p.mode === 'glide' ? 0.11 : 0.045)), ctx.currentTime, 0.1);
    windFilter.frequency.setTargetAtTime(240 + spd * 26 + state.stormExposure * 360, ctx.currentTime, 0.1);
  }

  return { update, setMuted(m) { muted = m; if (windGain && ctx && muted) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); } };
}
