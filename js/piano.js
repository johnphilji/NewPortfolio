import { view } from './view.js';

// The keyboard you can touch. Finding the key and making the sound happen here, at once; the picture follows on its own thread.
// onDown(midi) and onUp(midi) fire for your fingers and mouse. Throws, or calls onFail, when there is no WebGL.
export function piano(canvas, stage, words, { calm, onDown, onUp, onSize, onDrawn, onFail }) {
  let V, send, queue = [];
  const say = (...m) => send ? send(...m) : queue.push(m);
  const ready = f => { send = f; queue.splice(0).forEach(m => f(...m)); };
  async function here() { // no worker: draw on this thread instead
    try {
      const [{ scene }, { drive }] = await Promise.all([import('./scene.js'), import('./drive.js')]);
      ready(drive(scene(canvas, { calm }), onDrawn)); size();
    } catch { onFail(); }
  }
  if (canvas.transferControlToOffscreen && window.Worker) {
    let w; try { w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); } catch { /* old browser */ }
    if (!w) here(); else {
      const swap = () => { w.terminate(); send = null; const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; here(); };
      w.onmessage = e => { if (e.data === 'ready') ready((...m) => w.postMessage(m)); else if (e.data === 'drawn') onDrawn(); else swap(); };
      w.onerror = swap;
      const off = canvas.transferControlToOffscreen(); w.postMessage(['start', off, { calm }], [off]);
    }
  } else here();

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, s = stage.clientHeight; if (!w || !h || !s) return;
    const box = canvas.getBoundingClientRect(), t = words.map(e => e.getBoundingClientRect());
    V = view(w, h, s); say('size', w, h, s, devicePixelRatio, Math.max(...t.map(r => r.right)) - box.left, Math.max(...t.map(r => r.bottom)) - box.top); onSize?.(V);
  }
  const fingers = new Map(); // one entry per finger or mouse button, so chords work
  const find = e => { const r = stage.getBoundingClientRect(); return V?.pick(e.clientX - r.left, e.clientY - r.bottom + V.h)?.midi; };
  const lift = id => { const m = fingers.get(id); if (m === undefined) return; fingers.delete(id); if (![...fingers.values()].includes(m)) { onUp(m); say('up', m); } };
  const land = (id, m) => { onDown(m); say('down', m); fingers.set(id, m); };
  stage.addEventListener('pointerdown', e => {
    if (e.button) return; const m = find(e); if (m === undefined) return;
    land(e.pointerId, m); try { stage.setPointerCapture(e.pointerId); } catch { /* the pointer has gone */ }
  });
  stage.addEventListener('pointermove', e => { // slide along the keys to play a run
    if (!fingers.has(e.pointerId)) return; if (!e.buttons) return lift(e.pointerId);
    const m = find(e); if (m !== undefined && m !== fingers.get(e.pointerId)) { lift(e.pointerId); land(e.pointerId, m); }
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, e => lift(e.pointerId));
  addEventListener('blur', () => [...fingers.keys()].forEach(lift));
  stage.addEventListener('contextmenu', e => e.preventDefault());

  new ResizeObserver(size).observe(stage.parentElement);
  new IntersectionObserver(([e]) => say('seen', e.isIntersecting)).observe(stage.parentElement); size();
  return { down: m => say('down', m), up: m => say('up', m), hint: m => say('hint', m), get view() { return V; } };
}
