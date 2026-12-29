import { white, black, story, noteColors } from './data.js';
import { play, setSound } from './sound.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* Sound switch */
const soundBtn = $('#sound');
soundBtn.onclick = () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', on); soundBtn.textContent = on ? 'Sound on' : 'Sound off'; setSound(on);
};

/* Hero: every key stretches the letter above it. Stop playing and the piano answers. */
const letters = $$('.hero h1 b'), hero = $('.hero'), turn = $('#turn'), invite = turn.innerHTML;
let keyboard, phrase = [], duet = null, pause, tint = () => '#fff', turns = 0;
function onPress(midi, x, who) {
  const l = letters[Math.min(letters.length - 1, Math.floor(x * letters.length))];
  if (!calm) { l.style.setProperty('--k', tint(midi)); l.classList.add('hit'); clearTimeout(l.t); l.t = setTimeout(() => l.classList.remove('hit'), 240); }
  if (who === 'idle') return;
  play(midi, who === 'you' ? .3 : .24);
  if (who === 'you') heard(midi);
}
function heard(midi) {
  const at = performance.now();
  if (replying) { replying = 0; keyboard.hint([]); phrase = []; } // you can always interrupt
  if (phrase.length && at - phrase.at(-1).at > 4000) phrase = [];
  phrase.push({ midi, at }); clearTimeout(pause);
  turn.textContent = phrase.length < 3 ? 'Keep going, a few more notes.' : 'Stop whenever you like.';
  pause = setTimeout(phrase.length < 3 ? () => { turn.innerHTML = invite; } : reply, phrase.length < 3 ? 5000 : 1150);
}
let replying = 0;
async function reply() {
  const mine = phrase, me = replying = ++turns, notes = brain.answer(mine); phrase = [];
  brain.learn(mine.map(n => n.midi), 2); duet = { mine, notes };
  turn.innerHTML = '<strong>Its turn.</strong> Watch the glowing keys.';
  keyboard.hint(notes.slice(0, 3).map(n => n.midi)); await wait(520);
  for (let i = 0; i < notes.length; i++) {
    await wait(notes[i].wait); if (replying !== me) return;
    keyboard.press(notes[i].midi, 'piano', Math.min(notes[i].hold, 700));
    keyboard.hint(notes.slice(i + 1, i + 4).map(n => n.midi));
  }
  await wait(700); if (replying !== me) return;
  replying = 0; turn.innerHTML = '<strong>Your turn.</strong> It ended on your first note.';
}
let brain;
Promise.all([import('./piano.js'), import('./duet.js')]).then(([m, d]) => {
  brain = d; const css = {}; tint = n => css[n] ||= m.colorOf(n).getStyle();
  keyboard = m.piano($('#piano'), $('#stage'), $('.hero-text'), { calm, onPress });
}).catch(() => { $('#stage').classList.add('flat'); });
const typed = "awsedftgyhujkolp;'";
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('#duet').open || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const i = typed.indexOf(e.key.toLowerCase());
  if (i >= 0 && e.key.length === 1 && !(keyboard && hero.getBoundingClientRect().bottom > 80 && keyboard.press(60 + i))) play(60 + i);
});
const rest = $('#rest');
if (calm) rest.hidden = true;
rest.onclick = () => { const on = rest.getAttribute('aria-pressed') !== 'true'; rest.setAttribute('aria-pressed', on); rest.textContent = on ? 'Let it play by itself' : 'Pause the piano'; keyboard?.rest(on); };

$('#how').onclick = () => {
  const { mine, notes } = duet || { mine: [60, 62, 64, 67, 69, 67].map(midi => ({ midi })), notes: [64, 65, 67, 64, 62, 60].map(midi => ({ midi })) };
  const yours = mine.length > 12 ? [mine[0], ...mine.slice(-11)] : mine, all = [...yours, ...notes], hi = Math.max(...all.map(n => n.midi)), lo = Math.min(...all.map(n => n.midi)), w = 640, half = yours.length;
  const y = m => 172 - (m - lo) / Math.max(1, hi - lo) * 108, x = i => 34 + i * (w - 68) / (all.length - 1), goal = mine[0].midi;
  $('#duet-plot').innerHTML = `<svg viewBox="0 0 ${w} 214" role="img" aria-label="Your notes on the left, the reply on the right, ending on the note you started with">
    <text x="24" y="32">${duet ? 'You played' : 'Say you play this'}</text><text x="${x(half) - 10}" y="32">It ${duet ? 'answered' : 'might answer'}</text>
    ${all.slice(1).map((n, i) => i === half - 1 ? '' : `<line x1="${x(i)}" y1="${y(all[i].midi)}" x2="${x(i + 1)}" y2="${y(n.midi)}" stroke="#fff6ec" stroke-opacity=".45" stroke-width="2"/>`).join('')}
    ${all.map((n, i) => `<circle cx="${x(i)}" cy="${y(n.midi)}" r="${i === all.length - 1 || n === mine[0] ? 13 : 8}" fill="${tint(n.midi)}"/>`).join('')}
    <text x="${w - 24}" y="204" text-anchor="end">${(goal - all.at(-1).midi) % 12 ? '' : 'Both big dots are the same note'}</text></svg>`;
  $('#duet').showModal();
};

/* ASHA Saathi: the demo sentence, word by word */
const speech = [['Aaj Sunita ke ghar gayi.', 'name'], ['Battis hafte.', 'weeks'], ['Wajan chhappan kilo,', 'weight'], ['nahi nahi, wajan chauvan kilo.', 'fix'], ['Blood pressure ek sau adtalis bata chhiyanve.', 'bp']];
const said = $('#said'), visit = $('#visit'), replay = $('#replay');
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
replay.onclick = speak;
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
      <div class="body"><div class="inner"><h3>${b.name}</h3><p>${b.text}</p><p class="meta">${b.by}. ${b.tech}.</p>${links(b.links)}</div></div>
    </article>` : ''}
  </div>`;
}).join('');
const keys = $$('article', octave);
function open(key, on = true) {
  keys.forEach(k => { const o = k === key && on; k.classList.toggle('open', o); $('.cap', k).setAttribute('aria-expanded', o); $('.body', k).inert = !o; if (k.matches('.white')) k.parentElement.classList.toggle('wide', o); });
}
let lastWhite = keys.find(k => k.dataset.note === 'D');
keys.forEach(k => {
  k.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const isOpen = k.classList.contains('open');
    if (isOpen && !e.target.closest('.cap')) return;
    play(midiOf(k.dataset.note));
    if (k.matches('.white')) { open(k, !isOpen); lastWhite = k; } else if (isOpen) open(lastWhite); else open(k);
  });
});
open(lastWhite);

/* Story: notes on a staff */
const notes = $('#notes'), score = $('#score');
notes.innerHTML = story.map(s => `<li style="--s:${s.step};--c:${s.color || '#1a0612'}"${s.open ? ' class="ahead"' : ''}>
  <span class="head${s.step > 4 ? ' down' : ''}" aria-hidden="true"></span>
  <div><time>${s.when}</time><h3>${s.what}</h3><p>${s.more}</p></div></li>`).join('');
const items = $$('li', notes), playBtn = $('#play-story');
const ring = i => { items.forEach(n => n.classList.remove('on')); items[i].classList.add('on'); play(story[i].midi, .28); };
items.forEach((li, i) => { li.onclick = () => ring(i); });
let playing = 0;
const stop = () => { playing = 0; playBtn.textContent = 'Play the years'; items.forEach(n => n.classList.remove('on')); };
playBtn.onclick = async () => {
  if (playing) return stop();
  const me = playing = Date.now(); playBtn.textContent = 'Stop';
  for (let i = 0; i < items.length; i++) {
    score.scrollTo({ left: items[i].offsetLeft - score.clientWidth / 2 + items[i].offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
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
