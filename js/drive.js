// Runs a scene: draws while something moves, then stops completely. If the phone takes the graphics memory back
// (it does that when you switch apps), it says so, and builds the scene again when the memory returns.
export function drive(make, canvas, drawn, lost) {
  const next = globalThis.requestAnimationFrame?.bind(globalThis) || (f => setTimeout(() => f(performance.now()), 16));
  let s = make(), on = false, seen = true, size = null, told = false;
  const loop = t => { on = seen && !!s && s.tick(t); if (size && s && !told) { told = true; drawn(); } if (on) next(loop); };
  const wake = () => { if (!on && seen && s) { on = true; next(loop); } };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); s?.dispose(); s = null; told = false; lost(); });
  canvas.addEventListener('webglcontextrestored', () => { s = make(); if (size) s.size(...size); on = false; wake(); });
  return (name, ...a) => {
    if (name === 'seen') { seen = a[0]; if (!seen) on = false; } else { if (name === 'size') size = a; s?.[name](...a); }
    wake();
  };
}
