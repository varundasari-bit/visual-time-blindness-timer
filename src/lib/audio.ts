// Zero-asset Web Audio API synthesizer for sensory & neurodivergent-friendly feedback
// 100% offline-capable (no external audio files required)

let audioCtx: AudioContext | null = null;
let roomHumNodes: {
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
} | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTactileClick(volume = 0.4) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.18 * volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.045);
  } catch (e) {
    console.warn('Audio feedback failed', e);
  }
}

export function playEscapementTick(isTock = false, volume = 0.35) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTock ? 980 : 1240, now);
    osc.frequency.exponentialRampToValueAtTime(isTock ? 320 : 410, now + 0.024);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isTock ? 1400 : 1800, now);
    filter.Q.setValueAtTime(2.5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09 * volume, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.036);
  } catch {
    // ignore
  }
}

export function playMilestonePing(volume = 0.5) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [659.25, 987.77]; // E5 -> B5 gentle milestone ping
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.07;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16 * volume, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  } catch {
    // ignore
  }
}

export function playHalfwayChime(volume = 0.5) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25]; // Warm soft C5-E5 sine cue
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.14;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.14 * volume, startTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 1.15);
    });
  } catch {
    // ignore
  }
}

export function playIntervalChime(
  tone: 'marimba' | 'zen-bell' | 'soft-click' | 'crystal' = 'zen-bell',
  volume = 0.5
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (tone === 'soft-click') {
      playTactileClick(volume);
      return;
    }

    const baseFreq = tone === 'crystal' ? 880 : tone === 'marimba' ? 440 : 528;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = tone === 'marimba' ? 'triangle' : 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now);

    const duration = tone === 'marimba' ? 0.35 : 1.2;
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.24 * volume, now + 0.03);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    gain2.gain.setValueAtTime(0.001, now);
    gain2.gain.linearRampToValueAtTime(0.09 * volume, now + 0.03);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.7);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.1);
    osc2.stop(now + duration + 0.1);
  } catch (e) {
    console.warn('Audio chime failed', e);
  }
}

/**
 * Gentler phase-transition cue with slow attack and warm harmonic glide
 * so users never experience a jarring alarm between Ease-In -> Focus -> Wind-Down.
 */
export function playPhaseTransitionCue(
  targetPhase: 'active' | 'packup',
  volume = 0.5
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes =
      targetPhase === 'active'
        ? [392.0, 493.88, 587.33]
        : [523.25, 440.0, 392.0];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.22;
      const duration = 1.1;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.15 * volume, startTime + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.08);
    });
  } catch (e) {
    console.warn('Phase transition cue failed', e);
  }
}

export function playStartSound(volume = 0.5) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [440, 554.37, 659.25];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.08;
      const duration = 0.45;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.18 * volume, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    });
  } catch (e) {
    console.warn('Start sound failed', e);
  }
}

export function playPauseSound(volume = 0.5) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [554.37, 440];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.09;
      const duration = 0.35;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.15 * volume, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    });
  } catch (e) {
    console.warn('Pause sound failed', e);
  }
}

/**
 * Gentle fade-in brass-warmth completion chord (filtered triangle + sine overtones)
 */
export function playCelebrationChime(volume = 0.6) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const chord = [261.63, 329.63, 392.0, 493.88, 523.25]; // Warm Cmaj7 brass pad
    const now = ctx.currentTime;
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(520, now);
    masterFilter.frequency.linearRampToValueAtTime(1450, now + 0.65);
    masterFilter.frequency.exponentialRampToValueAtTime(480, now + 2.4);
    masterFilter.connect(ctx.destination);

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.07;
      const duration = 2.1;

      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.12 * volume, startTime + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(masterFilter);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.1);
    });
  } catch (e) {
    console.warn('Celebration chord failed', e);
  }
}

/**
 * Warm, soft brown-noise Room Hum synthesized offline via Web Audio API.
 */
export function startRoomHum(volume = 0.5) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (roomHumNodes) {
    try {
      roomHumNodes.gain.gain.setTargetAtTime(0.08 * volume, ctx.currentTime, 0.3);
    } catch {
      // ignore
    }
    return;
  }

  try {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08 * volume, ctx.currentTime + 0.6);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    roomHumNodes = { source, filter, gain };
  } catch (e) {
    console.warn('Room hum start failed', e);
  }
}

export function stopRoomHum() {
  if (!roomHumNodes || !audioCtx) return;
  const { source, gain } = roomHumNodes;
  roomHumNodes = null;
  try {
    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    setTimeout(() => {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore
      }
    }, 400);
  } catch {
    // ignore
  }
}
