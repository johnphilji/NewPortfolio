import { view } from './view.js';

// The keyboard you can touch. Finding the key and making the sound happen here, at once; the picture follows on its own thread.
// onDown(midi) and onUp(midi) fire for your fingers and mouse. Throws, or calls onFail, when there is no WebGL.
export function piano(canvas, stage, words, { calm, onDown, onUp, onSize, onDrawn, onLost, onFail }) {
  let V, send, queue = [];
  const say = (...m) => send ? send(...m) : queue.push(m);
  const ready = f => { send = f; queue.splice(0).forEach(m => f(...m)); };
  async function here() { // no worker: draw on this thread instead
    try {
      const [{ scene }, { drive }] = await Promise.all([import('./scene.js'), import('./drive.js')]);
      ready(drive(() => scene(canvas, { calm }), canvas, onDrawn, onLost)); size();
    } catch { onFail(); }
  }
  if (canvas.transferControlToOffscreen && window.Worker) {
    let w; try { w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); } catch { /* old browser */ }
    if (!w) here(); else {
      const swap = () => { w.terminate(); send = null; const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; here(); };
      w.onmessage = e => { if (e.data === 'ready') ready((...m) => w.postMessage(m)); else if (e.data === 'drawn') onDrawn(); else if (e.data === 'lost') onLost(); else swap(); };
      w.onerror = swap;
      const off = canvas.transferControlToOffscreen(); w.postMessage(['start', off, { calm }], [off]);
    }
  } else here();

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, s = stage.clientHeight; if (!w || !h || !s) return;
    const box = canvas.getBoundingClientRect(), t = words().map(e => e.getBoundingClientRect());
    V = view(w, h, s); say('size', w, h, s, devicePixelRatio, t.length ? Math.max(...t.map(r => r.right)) - box.left : -w, t.length ? Math.max(...t.map(r => r.bottom)) - box.top : 0); onSize?.(V);
  }
  const fingers = new Map(); // one entry per finger or mouse button, so chords work
  const find = e => { const r = stage.getBoundingClientRect(); return V?.pick(e.clientX - r.left, e.clientY - r.bottom + V.h)?.midi; };
  const lift = id => { const m = fingers.get(id); if (m === undefined) return; fingers.delete(id); if (![...fingers.values()].includes(m)) { onUp(m); say('up', m); } };
  const land = (id, m) => { onDown(m); say('down', m); fingers.set(id, m); played = performance.now(); };
  // The piano sits where thumbs scroll. A finger that lands out of nowhere gets a moment to show it is scrolling; once you are playing, every key is instant.
  const resting = new Map(); let played = -1e9;
  const settle = (id, plays) => { const r = resting.get(id); if (!r) return; clearTimeout(r.timer); resting.delete(id); if (plays) land(id, r.m); };
  stage.addEventListener('pointerdown', e => {
    if (e.button) return; const m = find(e); if (m === undefined) return;
    const id = e.pointerId;
    if (e.pointerType === 'touch' && performance.now() - played > 3000) resting.set(id, { m, x: e.clientX, y: e.clientY, timer: setTimeout(() => settle(id, true), 90) }); else land(id, m);
    try { stage.setPointerCapture(id); } catch { /* the pointer has gone */ }
  });
  stage.addEventListener('pointermove', e => { // slide along the keys to play a run
    const r = resting.get(e.pointerId);
    if (r) { const dx = Math.abs(e.clientX - r.x), dy = Math.abs(e.clientY - r.y); if (dy > 7 && dy > dx) settle(e.pointerId, false); else if (dx > 9) settle(e.pointerId, true); else return; }
    if (!fingers.has(e.pointerId)) return; if (!e.buttons) return lift(e.pointerId);
    const m = find(e); if (m !== undefined && m !== fingers.get(e.pointerId)) { lift(e.pointerId); land(e.pointerId, m); }
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, e => { settle(e.pointerId, n === 'pointerup'); lift(e.pointerId); });
  addEventListener('blur', () => { [...resting.keys()].forEach(id => settle(id, false)); [...fingers.keys()].forEach(lift); });
  stage.addEventListener('contextmenu', e => e.preventDefault());

  new ResizeObserver(size).observe(stage.parentElement);
  new IntersectionObserver(([e]) => say('seen', e.isIntersecting)).observe(stage.parentElement); size();
  return { down: m => say('down', m), up: m => say('up', m), hint: m => say('hint', m), get view() { return V; } };
}
