// Runs a scene: draws while something moves, then stops completely.
export function drive(s, drawn) {
  const next = globalThis.requestAnimationFrame?.bind(globalThis) || (f => setTimeout(() => f(performance.now()), 16));
  let on = false, seen = true, sized = false;
  const loop = t => { on = seen && s.tick(t); if (sized && drawn) { drawn(); drawn = null; } if (on) next(loop); };
  const wake = () => { if (!on && seen) { on = true; next(loop); } };
  return (name, ...a) => { if (name === 'seen') { seen = a[0]; if (!seen) on = false; } else s[name](...a); if (name === 'size') sized = true; wake(); };
}
