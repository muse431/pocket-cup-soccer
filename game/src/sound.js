// Sound from nothing but oscillators and noise: a boot on the ball, the referee's
// whistle, and the crowd's roar when the ball crosses the line. No audio files, so the
// game stays self-contained; the context wakes on the first click or key, as browsers ask.

export function createSound() {
  let ctx = null;
  let master = null;

  function wake() {
    if (ctx !== null) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }

  function blip(freq, seconds, type, gain) {
    if (ctx === null || master === null) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp);
    amp.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  function noise(seconds, gain, filterFreq) {
    if (ctx === null || master === null) return;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    source.start();
  }

  return {
    wake,
    /** A boot striking the ball. */
    kick() {
      blip(120, 0.09, 'square', 0.5);
      noise(0.05, 0.25, 900);
    },
    /** A body or a boot blocking a shot: a duller, lower thud than a kick. */
    thud() {
      blip(82, 0.08, 'triangle', 0.6);
    },
    /** Two short peeps: a foul, a throw, a restart. */
    whistle() {
      blip(2350, 0.09, 'square', 0.22);
      setTimeout(() => blip(2350, 0.13, 'square', 0.22), 110);
    },
    /** Three long peeps for full time. */
    fulltime() {
      blip(2350, 0.16, 'square', 0.22);
      setTimeout(() => blip(2350, 0.16, 'square', 0.22), 200);
      setTimeout(() => blip(2350, 0.42, 'square', 0.26), 400);
    },
    /** The crowd: a swell of noise that falls away over a second and a half. */
    crowd() {
      noise(1.5, 0.9, 620);
      noise(1.1, 0.5, 1100);
    },
  };
}
