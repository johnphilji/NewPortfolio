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

/* Hero: every key stretches the letter above it */
const letters = $$('.hero h1 b'), hero = $('.hero');
let back;
function onPress(midi, x, byHand) {
  const l = letters[Math.min(letters.length - 1, Math.floor(x * letters.length))];
  if (!calm) { l.classList.add('hit'); clearTimeout(l.t); l.t = setTimeout(() => l.classList.remove('hit'), 240); }
  if (!byHand) return;
  play(midi);
  hero.style.setProperty('--ground', noteColors[midi % 12]);
  clearTimeout(back); back = setTimeout(() => hero.style.removeProperty('--ground'), 2600);
}
let keyboard;
import('./piano.js').then(m => { keyboard = m.piano($('#piano'), { calm, onPress }); })
  .catch(() => { $('#stage').classList.add('flat'); });
const typed = 'awsedftgyhujk';
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const i = typed.indexOf(e.key.toLowerCase());
  if (i >= 0 && e.key.length === 1) { if (keyboard && hero.getBoundingClientRect().bottom > 80) keyboard.press(60 + i); else play(60 + i); }
});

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
