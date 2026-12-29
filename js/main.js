import { white, black, story } from './data.js';
import { down, up, play, load, setSound } from './sound.js';
import { shade } from './color.js';
import { piano } from './piano.js';
import { read, write } from './tune.js';
import { readVisit } from './visit.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 900px)'), poster = matchMedia('(max-width: 900px) and (orientation: portrait)');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* Sound switch */
const soundBtn = $('#sound');
soundBtn.onclick = () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', on); soundBtn.textContent = on ? 'Sound on' : 'Sound off'; setSound(on);
};

/* On a phone the menu gets out of the way while you scroll down, and comes back when you scroll up. */
const nav = $('.nav'); let lastY = 0;
addEventListener('scroll', () => {
  const y = Math.max(0, scrollY); nav.classList.toggle('solid', y > 40);
  if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > 90); lastY = y; }
}, { passive: true });

/* Hero: a piano that only plays when you do. Each note paints the next letter of the name. */
const letters = $$('.hero h1 b'), hero = $('.hero'), turn = $('#turn'), tools = $('#tools'), invite = turn.innerHTML;
const typed = "awsedftgyhujkolp;'"; // C4 upwards, like a keyboard laid over your keyboard
let keyboard, brain, duet = null, tape = [], painted = 0, replying = 0, turns = 0, gift = null, settle;
const tell = html => { turn.innerHTML = html; };
function sounded(midi, who) {
  down(midi, who === 'you' ? .9 : .75);
  const l = letters[painted++ % letters.length]; l.style.color = shade(midi); clearTimeout(l.t); l.t = setTimeout(() => { l.style.color = ''; }, 2600);
  if (who !== 'you') return;
  if (replying) hush();
  const at = performance.now(); if (tape.length && at - tape.at(-1).at > 5000) tape = [];
  tape.push({ midi, at }); if (tape.length > 200) tape.shift();
  clearTimeout(settle); settle = setTimeout(() => { // wait for a pause before changing any words
    if (tape.length >= 4) { tools.classList.add('on'); tell('<strong>Nice tune.</strong><span class="has-kb"> Now you can:</span>'); }
  }, 500);
}
const hush = () => { replying = 0; keyboard.hint([]); $('#answer').textContent = gift ? 'Play the tune' : 'Let it answer'; tools.classList.remove('busy'); };
async function perform(notes, done) { // only ever runs from a button, and any note you play stops it
  const me = replying = ++turns; $('#answer').textContent = 'Stop'; tools.classList.add('busy');
  keyboard.hint(notes.slice(0, 3).map(n => n.midi)); await wait(450);
  for (let i = 0; i < notes.length; i++) {
    await wait(notes[i].wait); if (replying !== me) return;
    const { midi, hold } = notes[i]; sounded(midi, 'piano'); keyboard.down(midi); setTimeout(() => { up(midi); keyboard.up(midi); }, hold);
    keyboard.hint(notes.slice(i + 1, i + 4).map(n => n.midi));
  }
  await wait(700); if (replying === me) { gift = null; hush(); tell(done); }
}
$('#answer').onclick = async () => {
  if (replying) { hush(); return tell(invite); }
  if (gift) return perform(gift, 'That was it. <span class="has-kb">Click the keys</span><span class="no-kb">Tap the keys</span> to play one back.');
  const mine = tape.slice(); if (mine.length < 2) return;
  brain ||= await import('./duet.js'); const notes = brain.answer(mine);
  brain.learn(mine.map(n => n.midi), 2); duet = { mine, notes };
  tell('<strong>Its turn.</strong> The glowing keys come next.'); perform(notes, '<strong>Your turn.</strong> It ended on your first note.');
};
$('#share').onclick = async e => {
  const url = `${location.origin}${location.pathname}#tune=${write(tape)}`, b = e.currentTarget;
  try {
    if (navigator.share && matchMedia('(hover: none)').matches) await navigator.share({ title: 'A tune on John Philji’s piano', url });
    else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; setTimeout(() => { b.textContent = 'Share this tune'; }, 2200); }
  } catch (x) { if (x.name !== 'AbortError') { history.replaceState(null, '', url); tell('Copy the address of this page: your tune is in it.'); } }
};
try {
  keyboard = piano($('#piano'), $('#stage'), () => poster.matches ? [] : $$('.hero h1, .lead, #turn'), { calm, onDown: m => sounded(m, 'you'), onUp: up, onSize: label, onDrawn: () => hero.classList.add('drawn'), onLost: () => hero.classList.remove('drawn'), onFail: () => hero.classList.add('flat') });
  const sent = read((location.hash.match(/^#tune=([\w-]+)$/) || [])[1] || '');
  if (sent.length) { gift = sent; tell('<strong>Someone sent you a tune.</strong>'); $('#answer').textContent = 'Play the tune'; tools.classList.add('on', 'gift'); }
} catch { hero.classList.add('flat'); }
// Fetch the recordings once the page itself has arrived, unless the visitor is saving data.
if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(load, 200));

const pressed = new Map();
function label(V) { // the letter to type, printed on each key
  $('#labels').innerHTML = [...typed].map((c, i) => {
    const k = V.keys.find(k => k.midi === 60 + i); if (!k) return ''; const [x, y] = V.at(k.x, k.black ? 1.1 : .48, k.black ? .15 : 2.3);
    return x < 12 || x > V.w - 12 ? '' : `<i class="${k.black ? 'b' : ''}" style="left:${x.toFixed(1)}px;bottom:${(V.h - y).toFixed(1)}px">${c.toUpperCase()}</i>`;
  }).join('');
}
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('#duet').open || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const i = e.key.length === 1 ? typed.indexOf(e.key.toLowerCase()) : -1; if (i < 0 || hero.getBoundingClientRect().bottom < 120) return;
  pressed.set(e.code, 60 + i); sounded(60 + i, 'you'); keyboard?.down(60 + i);
});
const release = code => { const m = pressed.get(code); if (m === undefined) return; pressed.delete(code); up(m); keyboard?.up(m); };
addEventListener('keyup', e => release(e.code)); addEventListener('blur', () => [...pressed.keys()].forEach(release));

$('#how').onclick = () => {
  const { mine, notes } = duet || { mine: [60, 62, 64, 67, 69, 67].map(midi => ({ midi })), notes: [64, 65, 67, 64, 62, 60].map(midi => ({ midi })) };
  const yours = mine.length > 12 ? [mine[0], ...mine.slice(-11)] : mine, all = [...yours, ...notes], hi = Math.max(...all.map(n => n.midi)), lo = Math.min(...all.map(n => n.midi)), w = 640, half = yours.length;
  const y = m => 172 - (m - lo) / Math.max(1, hi - lo) * 108, x = i => 34 + i * (w - 68) / (all.length - 1), goal = mine[0].midi;
  $('#duet-plot').innerHTML = `<svg viewBox="0 0 ${w} 214" role="img" aria-label="Your notes on the left, the reply on the right, ending on the note you started with">
    <text x="24" y="32">${duet ? 'You played' : 'Say you play this'}</text><text x="${x(half) - 10}" y="32">It ${duet ? 'answered' : 'might answer'}</text>
    ${all.slice(1).map((n, i) => i === half - 1 ? '' : `<line x1="${x(i)}" y1="${y(all[i].midi)}" x2="${x(i + 1)}" y2="${y(n.midi)}" stroke="#fff6ec" stroke-opacity=".45" stroke-width="2"/>`).join('')}
    ${all.map((n, i) => `<circle cx="${x(i)}" cy="${y(n.midi)}" r="${i === all.length - 1 || n === mine[0] ? 13 : 8}" fill="${shade(n.midi)}"/>`).join('')}
    <text x="${w - 24}" y="204" text-anchor="end">${(goal - all.at(-1).midi) % 12 ? '' : 'Both big dots are the same note'}</text></svg>`;
  $('#duet').showModal();
};

/* ASHA Saathi: the demo sentence, word by word */
const speech = [['Aaj Sunita ke ghar gayi.', 'name'], ['Battis hafte.', 'weeks'], ['Wajan chhappan kilo,', 'weight'], ['nahi nahi, wajan chauvan kilo.', 'fix'], ['Blood pressure ek sau adtalis bata chhiyanve.', 'bp']];
const said = $('#said'), visit = $('#visit');
said.innerHTML = speech.map(([s, f]) => `<span data-s="${f}">${s.split(' ').map(w => `<i>${w}</i>`).join(' ')}</span>`).join(' ');
let run = 0;
async function speak() {
  const me = ++run, rows = $$('tr', visit);
  if (calm) return;
  visit.classList.add('live'); rows.forEach(r => r.classList.remove('in', 'fixed')); $$('i', said).forEach(i => i.classList.remove('in'));
  await wait(500);
  for (const [, f] of speech) {
    for (const w of $$(`[data-s="${f}"] i`, said)) { if (me !== run) return; w.classList.add('in'); await wait(190); }
    const row = $(`tr[data-f="${f === 'fix' ? 'weight' : f}"]`, visit);
    row.classList.add('in'); if (f === 'fix') row.classList.add('fixed');
    await wait(420); if (me !== run) return;
  }
}
$('#try').onsubmit = e => { // the visitor's own sentence, read by the same kind of rules
  e.preventDefault(); const text = $('#say').value.trim(); if (!text) return $('#say').focus();
  run++; visit.classList.remove('live'); const got = readVisit(text), names = { name: 'Name', weeks: 'Pregnancy', weight: 'Weight', bp: 'Blood pressure' }; let at = 0;
  said.replaceChildren(...Object.values(got).sort((a, b) => a.from - b.from).flatMap(v => { const m = document.createElement('mark'), plain = text.slice(at, v.from); m.textContent = text.slice(v.from, v.to); at = v.to; return [plain, m]; }), text.slice(at));
  for (const f in names) {
    const cell = $(`tr[data-f="${f}"] td`, visit), v = got[f]; cell.className = v ? '' : 'ask'; cell.textContent = '';
    if (!v) { cell.textContent = 'Not said, so the app asks'; continue; }
    if (v.was) { const s = document.createElement('s'); s.textContent = v.was; cell.append(s, ' '); }
    cell.append(v.value); if (v.refer) { const em = document.createElement('em'); em.textContent = 'Refer'; cell.append(' ', em); }
  }
};
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); speak(); } }, { threshold: .5 }).observe(visit);

/* Work: one octave */
const midiOf = n => 60 + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n[0]] + (n[1] ? 1 : 0);
const links = l => l.length ? `<p class="links">${l.map(([t, u], i) => `<a${i ? '' : ' class="btn"'} href="${u}">${t}</a>`).join('')}</p>` : '';
const close = '<svg class="x" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14"/></svg>';
const octave = $('#octave');
octave.innerHTML = white.map(p => {
  const b = black.find(b => b.after === p.note);
  return `<div class="slot" style="--c:${p.color};--i:${p.ink}">
    <article class="white" data-note="${p.note}">
      <button class="cap" type="button" aria-label="${p.name}" aria-expanded="false"><span class="n">${p.name}</span><span class="note" aria-hidden="true">${p.note}</span>${close}</button>
      <div class="body"><div class="inner">
        <h3>${p.name}</h3><p class="big">${p.line}</p><p>${p.text}</p>
        <p class="meta">${p.by}. ${p.tech}.</p>${links(p.links)}
        <figure class="${p.fit || ''}"><img src="assets/img/${p.img}" alt="${p.alt}" loading="lazy">${p.cap ? `<figcaption>${p.cap}</figcaption>` : ''}</figure>
      </div></div>
    </article>${b ? `
    <article class="black" data-note="${b.note}" style="--c:${b.color}">
      <button class="cap" type="button" aria-label="${b.name}" aria-expanded="false"><span class="n">${b.name}</span>${close}</button>
      <div class="body"><div class="inner" data-note="${b.note}"><h3>${b.name}</h3><p>${b.text}</p><p class="meta">${b.by}. ${b.tech}.</p>${links(b.links)}</div></div>
    </article>` : ''}
  </div>`;
}).join('');
const keys = $$('article', octave);
function open(key, on = true) {
  keys.forEach(k => { const o = k === key && on; k.classList.toggle('open', o); $('.cap', k).setAttribute('aria-expanded', o); $('.body', k).inert = !o && !phone.matches; if (k.matches('.white')) k.parentElement.classList.toggle('wide', o); });
}
let lastWhite = keys.find(k => k.dataset.note === 'D');
keys.forEach(k => {
  k.addEventListener('click', e => {
    if (phone.matches || e.target.closest('a')) return;
    const isOpen = k.classList.contains('open');
    if (isOpen && !e.target.closest('.cap')) return;
    play(midiOf(k.dataset.note));
    if (k.matches('.white')) { open(k, !isOpen); lastWhite = k; } else if (isOpen) open(lastWhite); else open(k);
  });
});
open(lastWhite); phone.addEventListener('change', () => open(lastWhite));

/* On a phone: a small keyboard picks a card, and swiping the cards moves the key. Only a tap makes a sound. */
const index = $('#index'), all = keys.map(k => [...white, ...black].find(p => p.note === k.dataset.note));
index.innerHTML = all.map((p, i) => p.after
  ? `<button type="button" class="b" aria-label="${p.name}" style="--c:${p.color};--x:${(white.findIndex(w => w.note === p.after) + 1) / 7 * 100}%"></button>`
  : `<button type="button" class="w" aria-label="${p.name}" style="--c:${p.color};--i:${p.ink}"><i></i></button>`).join('');
const pads = $$('button', index), mark = i => pads.forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-pressed', i === j); });
pads.forEach((b, i) => { b.onclick = () => {
  play(midiOf(all[i].note)); const k = keys[i];
  octave.scrollTo({ left: k.offsetLeft - (octave.clientWidth - k.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
}; });
let sliding; const settleOn = () => {
  const mid = octave.scrollLeft + octave.clientWidth / 2; let best = 0;
  keys.forEach((k, i) => { if (Math.abs(k.offsetLeft + k.offsetWidth / 2 - mid) < Math.abs(keys[best].offsetLeft + keys[best].offsetWidth / 2 - mid)) best = i; }); mark(best);
};
octave.addEventListener('scroll', () => { if (phone.matches) { cancelAnimationFrame(sliding); sliding = requestAnimationFrame(settleOn); } }, { passive: true }); mark(0);

/* Story: notes on a staff */
const notes = $('#notes'), score = $('#score');
notes.innerHTML = story.map(s => `<li style="--s:${s.step};--c:${s.color || '#1a0612'}"${s.open ? ' class="ahead"' : ''}>
  <span class="head${s.step > 4 ? ' down' : ''}" aria-hidden="true"></span>
  <div><time>${s.when}</time><h3>${s.what}</h3><p>${s.more}</p></div></li>`).join('');
const items = $$('li', notes), playBtn = $('#play-story');
const ring = i => { items.forEach(n => n.classList.remove('on')); items[i].classList.add('on'); play(story[i].midi); };
items.forEach((li, i) => { li.onclick = () => ring(i); });
let playing = 0;
const stop = () => { playing = 0; playBtn.textContent = 'Play the years'; items.forEach(n => n.classList.remove('on')); };
playBtn.onclick = async () => {
  if (playing) return stop();
  const me = playing = Date.now(); playBtn.textContent = 'Stop';
  for (let i = 0; i < items.length; i++) {
    score.scrollTo({ left: items[i].offsetLeft - score.clientWidth / 2 + items[i].offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
    if (phone.matches) items[i].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    ring(i); await wait(i === items.length - 2 ? 900 : 620);
    if (playing !== me) return;
  }
  await wait(900); if (playing === me) stop();
};

/* Contact */
$('#copy').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('johnphilji@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Select it above'; }
  setTimeout(() => { b.textContent = 'Copy email'; }, 1800);
};
