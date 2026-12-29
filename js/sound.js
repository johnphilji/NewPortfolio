// A real grand piano: 21 recordings (Salamander Grand by Alexander Holm, CC BY 3.0), the notes between them shifted by at most a semitone.
// Everything is loaded and decoded ahead of time, so pressing a key only has to start a buffer.
const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext, FIRST = 36, LAST = 96, tapes = new Map(), voices = [];
let ctx, out, on = true, loading, late = null;
export const setSound = v => { on = v; if (!v) voices.splice(0).forEach(s => fade(s, .05)); };

function open() {
  if (ctx || !Ctx) return ctx;
  ctx = new Ctx({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = .62;
  const soft = ctx.createWaveShaper(), c = new Float32Array(1025); // big chords bend instead of clipping, with no added delay
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.abs(x) < .6 ? x : Math.sign(x) * (.6 + .4 * Math.tanh((Math.abs(x) - .6) / .4)); }
  soft.curve = c; out.connect(soft).connect(ctx.destination);
  return ctx;
}
// Browsers only allow sound after a touch or a key press. Take the first one, wherever it lands.
const wake = () => { if (open() && ctx.state !== 'running') ctx.resume().then(() => { if (late && performance.now() - late[1] < 900) down(late[0], late[2]); late = null; }, () => {}); };
for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) globalThis.addEventListener?.(e, wake, { passive: true, capture: true });

export function load() {
  return loading ||= Ctx ? Promise.all(Array.from({ length: (LAST - FIRST) / 3 + 1 }, async (_, i) => {
    const midi = FIRST + i * 3, file = await fetch(new URL(`../assets/piano/${midi}.mp3`, import.meta.url)); if (!file.ok) return;
    const buffer = await open().decodeAudioData(await file.arrayBuffer()), d = buffer.getChannelData(0);
    let n = 0; while (n < 8000 && Math.abs(d[n]) < .004) n++; // skip the silence that MP3 adds at the front
    tapes.set(midi, { buffer, from: Math.max(0, n - 30) / buffer.sampleRate });
  })).catch(() => { loading = null; }) : Promise.resolve();
}

function fade(v, s) { const t = ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, s); v.src.stop(t + s * 7); }
export function down(midi, gain = .9) {
  if (!on || !open()) return; load();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only on iPhones: a key you press sounds even with the silent switch on */ }
  if (ctx.state !== 'running') { late = [midi, performance.now(), gain]; return; }
  const near = FIRST + Math.round((Math.max(FIRST, Math.min(LAST, midi)) - FIRST) / 3) * 3, tape = tapes.get(near), g = ctx.createGain(); let src;
  g.gain.value = gain; g.connect(out);
  if (tape) { src = ctx.createBufferSource(); src.buffer = tape.buffer; src.playbackRate.value = 2 ** ((midi - near) / 12); src.connect(g); src.start(0, tape.from); }
  else { // still loading: a plain tone, so a key is never silent
    src = ctx.createOscillator(); src.type = 'triangle'; src.frequency.value = 440 * 2 ** ((midi - 69) / 12); src.connect(g); src.start();
    g.gain.setValueAtTime(gain * .4, ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .5); src.stop(ctx.currentTime + 3);
  }
  const v = { midi, src, g, held: true }; voices.push(v); src.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); g.disconnect(); };
  if (voices.length > 24) fade(voices.shift(), .03);
}
export function up(midi) { voices.forEach(v => { if (v.midi === midi && v.held) { v.held = false; fade(v, .3); } }); }
export function play(midi, gain = .8, ms = 700) { down(midi, gain); setTimeout(() => up(midi), ms); }
