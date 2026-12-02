// WebAudio synth effects: no audio files, everything is oscillators and noise.
export function createAudio() {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!enabled || !ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain, freq) {
    if (!enabled || !ensure()) return;
    const t = ctx.currentTime;
    const size = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(60, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t);
  }

  return {
    unlock() {
      ensure();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    get enabled() {
      return enabled;
    },
    shoot() {
      tone(880 + Math.random() * 120, 0.07, 'square', 0.05, 220);
    },
    explosion(big) {
      noise(big ? 0.5 : 0.22, big ? 0.5 : 0.28, big ? 900 : 1400);
      tone(big ? 120 : 180, big ? 0.45 : 0.2, 'sawtooth', 0.16, 40);
    },
    hurt() {
      tone(220, 0.3, 'sawtooth', 0.3, 55);
      noise(0.3, 0.3, 700);
    },
    powerup() {
      tone(523, 0.09, 'sine', 0.18);
      setTimeout(() => tone(784, 0.09, 'sine', 0.18), 70);
      setTimeout(() => tone(1047, 0.14, 'sine', 0.2), 140);
    },
    dash() {
      noise(0.14, 0.12, 2400);
    },
    bomb() {
      noise(0.8, 0.6, 600);
      tone(60, 0.7, 'sine', 0.4, 30);
    },
    wave() {
      tone(392, 0.12, 'triangle', 0.2);
      setTimeout(() => tone(587, 0.16, 'triangle', 0.2), 110);
    },
    gameOver() {
      tone(330, 0.25, 'triangle', 0.22, 330);
      setTimeout(() => tone(262, 0.25, 'triangle', 0.22, 262), 220);
      setTimeout(() => tone(196, 0.5, 'triangle', 0.22, 98), 440);
    },
  };
}
