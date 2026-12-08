// Pure WebAudio synthesiser for Neon Tide Soccer: kicks, passes, referee whistle, goal cheer,
// and looping crowd ambience. Uses zero external audio files and safely no-ops without WebAudio.

function createNoiseBuffer(ctx, durationSeconds) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSeconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.08 * white) / 1.08;
    data[i] = white * 0.55 + last * 1.45;
  }
  return buffer;
}

export function createSoundEngine() {
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let ambienceSource = null;
  let ambienceGain = null;
  let muted = false;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;
      masterGain.connect(ctx.destination);
      noiseBuffer = createNoiseBuffer(ctx, 2.5);
      startAmbience();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function startAmbience() {
    if (!ctx || !noiseBuffer || ambienceSource) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.75;

    const gain = ctx.createGain();
    gain.gain.value = 0.045;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start();

    ambienceSource = source;
    ambienceGain = gain;
  }

  function resume() {
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.02);
    }
  }

  function isMuted() {
    return muted;
  }

  function playKick(power = 0.75) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const clamped = Math.max(0.25, Math.min(1, power));

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 + clamped * 45, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.13);

    oscGain.gain.setValueAtTime(0.42 * clamped, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(oscGain);
    oscGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.16);

    if (noiseBuffer) {
      const burst = ctx.createBufferSource();
      burst.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900 + clamped * 700, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22 * clamped, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      burst.connect(filter);
      filter.connect(nGain);
      nGain.connect(masterGain);
      burst.start(now, Math.random() * 1.2, 0.08);
    }
  }

  function playPass() {
    if (muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.085);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function scheduleWhistleBlast(startTime, duration, pitchOffset = 0) {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(2760 + pitchOffset, startTime);
    oscB.frequency.setValueAtTime(2915 + pitchOffset, startTime);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(34, startTime);
    lfoGain.gain.setValueAtTime(55, startTime);
    lfo.connect(lfoGain);
    lfoGain.connect(oscA.frequency);
    lfoGain.connect(oscB.frequency);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(0.14, startTime + 0.02);
    gain.gain.setValueAtTime(0.13, startTime + Math.max(0.03, duration - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    oscA.connect(gain);
    oscB.connect(gain);
    gain.connect(masterGain);

    lfo.start(startTime);
    oscA.start(startTime);
    oscB.start(startTime);
    lfo.stop(startTime + duration + 0.02);
    oscA.stop(startTime + duration + 0.02);
    oscB.stop(startTime + duration + 0.02);
  }

  function playWhistle(kind = 'short') {
    if (muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (kind === 'fulltime') {
      scheduleWhistleBlast(now, 0.16, 0);
      scheduleWhistleBlast(now + 0.22, 0.16, 30);
      scheduleWhistleBlast(now + 0.44, 0.44, -20);
    } else if (kind === 'halftime') {
      scheduleWhistleBlast(now, 0.18, 0);
      scheduleWhistleBlast(now + 0.25, 0.34, -15);
    } else {
      scheduleWhistleBlast(now, 0.24, 0);
    }
  }

  function playGoalCheer() {
    if (muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (noiseBuffer) {
      const cheer = ctx.createBufferSource();
      cheer.buffer = noiseBuffer;
      cheer.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650, now);
      filter.frequency.linearRampToValueAtTime(1250, now + 0.35);
      filter.frequency.linearRampToValueAtTime(720, now + 1.8);
      filter.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.18);
      gain.gain.setValueAtTime(0.28, now + 0.85);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

      cheer.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      cheer.start(now);
      cheer.stop(now + 1.95);
    }

    if (ambienceGain) {
      ambienceGain.gain.cancelScheduledValues(now);
      ambienceGain.gain.setValueAtTime(0.11, now);
      ambienceGain.gain.exponentialRampToValueAtTime(0.045, now + 2.0);
    }

    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i += 1) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + i * 0.06;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.45);
    }
  }

  return {
    playKick,
    playPass,
    playWhistle,
    playGoalCheer,
    setMuted,
    isMuted,
    resume,
  };
}
