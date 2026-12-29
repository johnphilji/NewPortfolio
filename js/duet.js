// The piano answers you. A small take on François Pachet's Continuator (2002):
// learn which interval tends to follow which from what was just played, then walk that model
// under one constraint, that the last note must be the note you started on. That makes it sound like an answer.
// The constraint is solved backwards first, so the walk never paints itself into a corner.
const LOW = 48, HIGH = 84, SPAN = HIGH - LOW + 1, MAX = 9;

// A few public-domain tunes, so it has some taste before it has heard you. Bach, Beethoven, Mozart, and a folk song.
const seeds = [
  [74, 67, 69, 71, 72, 74, 67, 67, 76, 72, 74, 76, 78, 79, 67, 67],
  [76, 76, 77, 79, 79, 77, 76, 74, 72, 72, 74, 76, 76, 74, 74],
  [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60],
  [60, 62, 64, 60, 60, 62, 64, 60, 64, 65, 67, 64, 65, 67],
];
const one = new Map(), two = new Map();
const add = (m, k, i, w) => { if (!m.has(k)) m.set(k, new Map()); m.get(k).set(i, (m.get(k).get(i) || 0) + w); };
export function learn(notes, w = 1) {
  const iv = notes.slice(1).map((n, i) => n - notes[i]);
  iv.forEach((i, k) => { if (Math.abs(i) > MAX) return; if (k) add(one, iv[k - 1], i, w); if (k > 1) add(two, iv[k - 2] + ',' + iv[k - 1], i, w); add(one, 'any', i, w); });
}
seeds.forEach(s => learn(s, .25));

const major = [0, 2, 4, 5, 7, 9, 11];
function keyOf(notes) { // the major or relative minor scale that holds most of what was played
  let best = 0, top = -1;
  for (let k = 0; k < 12; k++) { const s = notes.filter(n => major.includes((n - k + 120) % 12)).length + (notes[0] % 12 === k ? .5 : 0); if (s > top) { top = s; best = k; } }
  return new Set(major.map(d => (d + best) % 12));
}

// notes: [{ midi, at }] with `at` in ms. Returns [{ midi, wait, hold }].
export function answer(phrase, random = Math.random) {
  const said = phrase.slice(-12), notes = said.map(p => p.midi), n = Math.max(4, notes.length);
  const scale = keyOf(notes), used = new Set(notes.map(m => m % 12));
  const fold = m => { while (m < LOW) m += 12; while (m > HIGH) m -= 12; return m; };
  const goal = fold(phrase[0].midi), start = fold(notes.at(-1)), last = notes.length > 1 ? notes.at(-1) - notes.at(-2) : 0;
  const width = 2 * MAX + 1, id = (p, i) => (p - LOW) * width + i + MAX;
  const cache = new Map();
  const next = (p, i, j) => { // weight of moving from pitch p by interval j, having just moved by i
    const key = p * 1e4 + (i + MAX) * 100 + j; if (cache.has(key)) return cache.get(key);
    const q = p + j; let w = 0;
    if (q >= LOW && q <= HIGH) {
      w = 3 * (one.get(i)?.get(j) || 0) + .5 * (one.get('any')?.get(j) || 0) + .02;
      if (!scale.has(q % 12) && !used.has(q % 12)) w *= .02;
      if (!j) w *= .35;
      w *= Math.exp(-(((q - goal) / 11) ** 2));
    }
    cache.set(key, w); return w;
  };
  const S = SPAN * width, back = [new Float64Array(S)];
  for (let i = -MAX; i <= MAX; i++) if (i) back[0][id(goal, i)] = 1; // must arrive on the goal, by a real step
  for (let t = 1; t < n; t++) {
    const b = new Float64Array(S), a = back[t - 1]; let peak = 0;
    for (let p = LOW; p <= HIGH; p++) for (let i = -MAX; i <= MAX; i++) {
      let s = 0; for (let j = -MAX; j <= MAX; j++) { const w = next(p, i, j); if (w) s += w * a[id(p + j, j)]; }
      b[id(p, i)] = s; if (s > peak) peak = s;
    }
    if (peak) for (let k = 0; k < S; k++) b[k] /= peak;
    back.push(b);
  }
  let p = start, i = Math.abs(last) > MAX ? 0 : last, i0 = null; const out = [];
  for (let t = n - 1; t >= 0; t--) {
    const w = []; let sum = 0;
    for (let j = -MAX; j <= MAX; j++) {
      let x = next(p, i, j); if (!x) continue;
      if (i0 !== null) x += 6 * (two.get(i0 + ',' + i)?.get(j) || 0) * (x > .001 ? 1 : 0);
      x *= back[t][id(p + j, j)]; if (x) { sum += x; w.push([j, x]); }
    }
    let r = random() * sum, j = w[0]?.[0] ?? 0; for (const [k, x] of w) { j = k; if ((r -= x) <= 0) break; }
    p += j; i0 = i; i = j; out.push(p);
  }
  // Rhythm comes from you: the same gaps, starting from a different place.
  const gaps = said.slice(1).map((s, k) => Math.max(110, Math.min(620, s.at - said[k].at))), shift = gaps.length > 3 ? 1 + Math.floor(random() * 2) : 0;
  return out.map((midi, k) => ({ midi, wait: k ? gaps[(k - 1 + shift) % gaps.length] || 260 : 0, hold: k === out.length - 1 ? 900 : 240 }));
}
