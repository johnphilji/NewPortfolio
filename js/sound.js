// A small synthesised piano: a few decaying partials, a soft hammer and a short room.
let ctx, out, on = true;
export const setSound = v => { on = v; };

function start() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  out = ctx.createDynamicsCompressor();
  const dry = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver();
  dry.gain.value = .8; wet.gain.value = .28;
  const n = ctx.sampleRate * 1.8, buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  room.buffer = buf;
  out.connect(dry).connect(ctx.destination);
  out.connect(room).connect(wet).connect(ctx.destination);
}

export function play(midi, gain = .3) {
  if (!on || !(window.AudioContext || window.webkitAudioContext)) return;
  if (!ctx) start();
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime, f = 440 * 2 ** ((midi - 69) / 12), life = 2.8 - (midi - 48) * .03;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + .9);
  lp.connect(out);
  [[1, 1], [2, .42], [3, .2], [4, .12], [5, .06], [6, .04]].forEach(([k, a]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f * k * Math.sqrt(1 + .0004 * k * k); // strings are slightly sharp up high
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * a, t + .004);
    g.gain.exponentialRampToValueAtTime(.0001, t + life / (1 + k * .35));
    o.connect(g).connect(lp); o.start(t); o.stop(t + life);
  });
}
