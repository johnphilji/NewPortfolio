import { projects, more, story } from './data.js';
import { down, up, load } from './sound.js';
import { shade } from './color.js';
import { piano } from './piano.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, poster = matchMedia('(max-width: 900px) and (orientation: portrait)');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* The menu gets out of the way while you scroll down, and comes back when you scroll up. */
const nav = $('.nav'), hero = $('.hero'); let lastY = 0;
const placeNav = () => {
  const y = Math.max(0, scrollY); nav.classList.toggle('solid', y > hero.offsetHeight * .6);
  if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > 90); lastY = y; }
};
addEventListener('scroll', placeNav, { passive: true }); placeNav();

/* Hero: a piano that only plays when you do. Each note paints the next letter of the name. */
const letters = $$('.hero h1 b'), typed = "awsedftgyhujkolp;'"; // C4 upwards, like a keyboard laid over your keyboard
let keyboard, painted = 0;
function press(midi) {
  down(midi);
  const l = letters[painted++ % letters.length]; l.style.color = shade(midi); clearTimeout(l.t); l.t = setTimeout(() => { l.style.color = ''; }, 2600);
}
function label(V) { // the letter to type, printed on each key
  $('#labels').innerHTML = [...typed].map((c, i) => {
    const k = V.keys.find(k => k.midi === 60 + i); if (!k) return ''; const [x, y] = V.at(k.x, k.black ? 1.1 : .48, k.black ? .15 : 2.3);
    return x < 12 || x > V.w - 12 ? '' : `<i class="${k.black ? 'b' : ''}" style="left:${x.toFixed(1)}px;bottom:${(V.h - y).toFixed(1)}px">${c.toUpperCase()}</i>`;
  }).join('');
}
try {
  keyboard = piano($('#piano'), $('#stage'), () => poster.matches ? [] : $$('.hero h1, .lead, .who'), { calm, onDown: press, onUp: up, onSize: label,
    onDrawn: () => hero.classList.add('drawn'), onLost: () => hero.classList.remove('drawn'), onFail: () => hero.classList.add('flat') });
} catch { hero.classList.add('flat'); }
// Fetch the recordings once the page itself has arrived, unless the visitor is saving data.
if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(load, 200));

const pressed = new Map();
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = e.key.length === 1 ? typed.indexOf(e.key.toLowerCase()) : -1; if (i < 0 || hero.getBoundingClientRect().bottom < 120) return;
  pressed.set(e.code, 60 + i); press(60 + i); keyboard?.down(60 + i);
});
const release = code => { const m = pressed.get(code); if (m === undefined) return; pressed.delete(code); up(m); keyboard?.up(m); };
addEventListener('keyup', e => release(e.code)); addEventListener('blur', () => [...pressed.keys()].forEach(release));

/* ASHA Saathi: the demo sentence, word by word */
const speech = [['Aaj Sunita ke ghar gayi.', 'name'], ['Battis hafte.', 'weeks'], ['Wajan chhappan kilo,', 'weight'], ['nahi nahi, wajan chauvan kilo.', 'fix'], ['Blood pressure ek sau adtalis bata chhiyanve.', 'bp']];
const said = $('#said'), visit = $('#visit');
said.innerHTML = speech.map(([s, f]) => `<span data-s="${f}">${s.split(' ').map(w => `<i>${w}</i>`).join(' ')}</span>`).join(' ');
async function speak() {
  visit.classList.add('live'); await wait(400);
  for (const [, f] of speech) {
    for (const w of $$(`[data-s="${f}"] i`, said)) { w.classList.add('in'); await wait(170); }
    const row = $(`tr[data-f="${f === 'fix' ? 'weight' : f}"]`, visit);
    row.classList.add('in'); if (f === 'fix') row.classList.add('fixed');
    await wait(380);
  }
}
if (!calm) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); speak(); } }, { threshold: .5 }).observe(visit);

/* Work */
$('#tiles').innerHTML = projects.map(p => `<article class="tile" style="--c:${p.color}">
  <figure class="${p.fit || ''}"><img src="assets/img/${p.img}" alt="${p.alt}" loading="lazy"></figure>
  <h3>${p.name}</h3>
  <p class="big">${p.line}</p>
  <p>${p.text}</p>
  <p class="meta">${p.by}<br>${p.tech}</p>
  <p class="links">${p.links.map(([t, u]) => `<a href="${u}" aria-label="${p.name}: ${t}">${t}</a>`).join('')}</p>
</article>`).join('');
$('#more').innerHTML = more.map(p => `<li><a href="${p.link}"><strong>${p.name}</strong><span>${p.text}</span><small>${p.tech}</small></a></li>`).join('');

/* Milestones: notes on a staff */
$('#notes').innerHTML = story.map(s => `<li style="--s:${s.step};--c:${s.color || 'var(--ink)'}">
  <span class="head${s.step > 4 ? ' down' : ''}" aria-hidden="true"></span>
  <div><time>${s.when}</time><h3>${s.what}</h3><p>${s.more}</p></div></li>`).join('');

/* Contact */
$('#copy').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('johnphilji@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Select it above'; }
  setTimeout(() => { b.textContent = 'Copy email'; }, 1800);
};
