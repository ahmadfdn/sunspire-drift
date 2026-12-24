// Zero-asset procedural Web Audio synthesizer: wind rush, pentatonic ring chimes, anchor brass chord, storm thunder.

const PENTATONIC_HZ = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0];

export function createAudioEngine(state, bus) {
  let ctx = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;

  function ensureContext() {
    if (muted || ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      // Continuous filtered white-noise wind rush bed
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = (state.rng() * 2 - 1) * 0.45;
      }
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.6;

      windGain = ctx.createGain();
      windGain.gain.value = 0.0;

      src.connect(windFilter).connect(windGain).connect(ctx.destination);
      src.start();
    } catch {
      ctx = null;
    }
  }

  function playTone(freq, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const detune = 1 + (state.rng() - 0.5) * 0.04;
    osc.frequency.setValueAtTime(freq * detune, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  bus.on('userGesture', () => {
    ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });

  bus.on('ringBoost', (evt) => {
    const idx = Math.min(PENTATONIC_HZ.length - 1, (evt.streak || 1) - 1);
    playTone(PENTATONIC_HZ[idx], 0.36, 'triangle', 0.16);
    playTone(PENTATONIC_HZ[idx] * 1.5, 0.28, 'sine', 0.09, 0.05);
  });

  bus.on('anchorIgnited', () => {
    playTone(196.0, 0.95, 'sawtooth', 0.12, 0);
    playTone(293.66, 0.9, 'triangle', 0.14, 0.08);
    playTone(392.0, 1.05, 'triangle', 0.15, 0.16);
    playTone(587.33, 1.2, 'sine', 0.12, 0.24);
  });

  bus.on('relicCollected', () => {
    playTone(523.25, 0.32, 'sine', 0.14, 0);
    playTone(659.25, 0.36, 'sine', 0.14, 0.07);
    playTone(783.99, 0.55, 'triangle', 0.15, 0.14);
  });

  bus.on('grappleLatch', () => {
    playTone(620, 0.14, 'square', 0.08, 0);
    playTone(940, 0.18, 'triangle', 0.09, 0.04);
  });

  bus.on('stormHazard', () => {
    playTone(82, 0.72, 'sawtooth', 0.13, 0);
    playTone(64, 0.85, 'triangle', 0.11, 0.06);
  });

  bus.on('summitReached', () => {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((hz, i) => {
      playTone(hz, 1.2, 'triangle', 0.13, i * 0.1);
    });
  });

  function update(_dt) {
    if (!ctx || !windGain || !windFilter || muted || state.phase !== 'playing') {
      if (windGain && ctx) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      return;
    }
    const p = state.player;
    const speed = Math.hypot(p.vx, p.vy, p.vz);
    const vol = Math.min(0.11, (speed / 45) * (p.mode === 'glide' ? 0.11 : 0.045));
    windGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.1);
    windFilter.frequency.setTargetAtTime(240 + speed * 26 + state.stormExposure * 360, ctx.currentTime, 0.1);
  }

  function setMuted(isMuted) {
    muted = isMuted;
    if (windGain && ctx && muted) {
      windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    }
  }

  return { update, setMuted };
}
