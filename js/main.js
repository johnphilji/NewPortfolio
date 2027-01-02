import { projects, story, noteColors } from './data.js';
import { down, up, load } from './sound.js';
import { shade } from './color.js';
import { piano } from './piano.js';
import { asha } from './asha.js';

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
const places = { asha: 0, work: 0, story: 1, about: 1, contact: 3 }, menu = $$('.nav nav a'); // mark the part of the page you are in
const here = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) menu.forEach((a, i) => { a.ariaCurrent = i === places[e.target.id] ? 'true' : null; }); }, { rootMargin: '-45% 0px -55%' });
for (const id of ['top', ...Object.keys(places)]) here.observe($('#' + id));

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
  keyboard = piano($('#piano'), $('#stage'), () => poster.matches ? [] : $$('.hero h1, .lead'), { calm, onDown: press, onUp: up, onSize: label,
    onDrawn: () => hero.classList.add('drawn'), onLost: () => hero.classList.remove('drawn'), onFail: () => hero.classList.add('flat') });
} catch { hero.classList.add('flat'); }
// Fetch the recordings once the page itself has arrived, unless the visitor is saving data.
if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(load, 200));

const pressed = new Map();
addEventListener('keydown', e => {
  if (e.target.closest?.('textarea') || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = e.key.length === 1 ? typed.indexOf(e.key.toLowerCase()) : -1; if (i < 0 || hero.getBoundingClientRect().bottom < 120) return;
  pressed.set(e.code, 60 + i); press(60 + i); keyboard?.down(60 + i);
});
const release = code => { const m = pressed.get(code); if (m === undefined) return; pressed.delete(code); up(m); keyboard?.up(m); };
addEventListener('keyup', e => release(e.code)); addEventListener('blur', () => [...pressed.keys()].forEach(release));

/* ASHA Saathi: a working piece of the app, fetched when it is nearly on screen */
const visit = $('#visit');
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); asha(visit, calm).catch(() => {}); } }, { rootMargin: '700px' }).observe(visit);

/* Work: one octave. White keys open a project, black keys only play. On a phone, a small keyboard picks a card and you can swipe between them. */
const WHITE = [60, 62, 64, 65, 67, 69, 71], SHARP = { C: 61, D: 63, F: 66, G: 68, A: 70 }, phone = matchMedia('(max-width: 900px)');
const keys = $('#keys'), mini = $('#mini'), lights = $('#lights');
const black = (p, x = '') => SHARP[p.note] ? `<button class="black" type="button" data-midi="${SHARP[p.note]}" style="--c:${noteColors[SHARP[p.note] - 60]}${x}" aria-label="Play ${p.note} sharp"></button>` : '';
const staff = () => { // a note for each project so far, then an empty one
  const y = s => 176 - s * 13, x = i => 56 + i * 76, head = (i, s, more) => `<ellipse cx="${x(i)}" cy="${y(s)}" rx="17" ry="12" transform="rotate(-20 ${x(i)} ${y(s)})" ${more}/>`;
  return `<svg viewBox="0 0 640 232" role="img" aria-label="Seven notes climbing a staff, then an empty one"><g stroke="#fff" stroke-width="2">${[0, 2, 4, 6, 8].map(s => `<path d="M0 ${y(s)}H640"/>`).join('')}<path d="M30 ${y(-2)}h52"/></g>
    ${projects.map((p, i) => `<g fill="${p.ink || p.color}" stroke="${p.ink || p.color}"><path d="M${x(i) + (i < 6 ? 15 : -15)} ${y(i - 2)}v${i < 6 ? -78 : 78}" stroke-width="3.5"/>${head(i, i - 2, 'stroke="none"')}</g>`).join('')}
    ${head(7, 5, 'fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"')}</svg>`;
};
keys.innerHTML = projects.map((p, i) => `<div class="slot" style="--c:${p.color};--i:${p.ink || 'var(--ink)'}"><article class="white">
  <button class="cap" type="button" data-i="${i}" aria-expanded="false"><span class="n">${p.name}</span><span class="note" aria-hidden="true">${p.note}</span></button>
  <div class="body">
    <h3>${p.name}</h3>
    <p class="big">${p.line}</p>
    <p>${p.text}</p>
    ${p.by ? `<p class="meta">${p.by}. ${p.tech}.</p>` : ''}
    <p class="links">${p.links.map(([t, u], n) => `<a class="${n ? '' : 'btn'}" href="${u}" aria-label="${p.name}: ${t}">${t}</a>`).join('')}</p>
    <figure class="${p.img ? p.fit || '' : 'staff'}">${p.img ? `<img src="assets/img/${p.img}" alt="${p.alt}" loading="lazy">` : staff()}</figure>
  </div></article>${black(p)}</div>`).join('');
mini.innerHTML = projects.map((p, i) => `<button class="w" type="button" data-i="${i}" style="--c:${p.color};--i:${p.ink || 'var(--ink)'}" aria-label="${p.name}"><i></i></button>`).join('')
  + projects.map((p, i) => black(p, `;--x:${(i + 1) / 7 * 100}%`)).join('');

function light(el, color) { // a beam of the note's colour, up from the key
  if (calm) return; const k = el.getBoundingClientRect(), b = document.createElement('i');
  b.style.cssText = `--c:${color};left:${k.left + k.width / 2}px;width:${Math.min(k.width, 80) * 2.4}px`; lights.append(b); setTimeout(() => b.remove(), 1750);
}
const slots = $$('.slot', keys), picks = $$('.w', mini), show = i => {
  slots.forEach((s, n) => { s.classList.toggle('open', n === i); $('.cap', s).setAttribute('aria-expanded', n === i); });
  picks.forEach((w, n) => { w.classList.toggle('on', n === i); w.setAttribute('aria-pressed', n === i); });
};
const slug = p => p.name.toLowerCase().replaceAll(' ', '-');
const share = i => { try { history.replaceState(null, '', '#' + slug(projects[i])); } catch { /* some browsers limit how often */ } }; // the address bar always holds a link to the open project
const slide = (i, behavior) => { const c = $('.white', slots[i]); keys.scrollTo({ left: c.offsetLeft - (keys.clientWidth - c.offsetWidth) / 2, behavior }); };
const fromLink = () => { // johnphilji.github.io/#pyroclass opens that project
  const i = projects.findIndex(p => '#' + slug(p) === location.hash); if (i < 0) return false;
  show(i); if (phone.matches) slide(i, 'instant'); $('#work').scrollIntoView({ behavior: 'instant' }); return true;
};
addEventListener('hashchange', fromLink);
if (!fromLink()) show(phone.matches ? 0 : 1);
const sound = el => { const i = +el.dataset.i, m = WHITE[i]; down(m); setTimeout(up, 700, m); light(el, projects[i].color); };
for (const b of [...$$('.cap', keys), ...picks]) {
  let heard = false; b.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { heard = true; sound(b); } }); // a mouse hears the note at once, a finger might still be scrolling
  b.addEventListener('click', () => {
    if (!heard) sound(b); heard = false; const i = +b.dataset.i;
    share(i); if (phone.matches) slide(i, calm ? 'instant' : 'smooth'); else show(i);
  });
}
let settling; keys.addEventListener('scroll', () => { if (!phone.matches) return; cancelAnimationFrame(settling); settling = requestAnimationFrame(() => {
  const mid = keys.scrollLeft + keys.clientWidth / 2, off = slots.map(s => { const c = $('.white', s); return Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); }); show(off.indexOf(Math.min(...off)));
}); }, { passive: true });

for (const b of $$('.work .black')) {
  const m = +b.dataset.midi; let timer, from;
  const on = () => { clearTimeout(timer); timer = 0; b.classList.add('on'); down(m); light(b, noteColors[m - 60]); };
  const off = () => { clearTimeout(timer); timer = 0; if (b.classList.contains('on')) { b.classList.remove('on'); up(m); } };
  b.addEventListener('pointerdown', e => { if (e.button) return; b.releasePointerCapture?.(e.pointerId); if (e.pointerType === 'mouse') on(); else { from = [e.clientX, e.clientY]; timer = setTimeout(on, 80); } });
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && e.buttons === 1) on(); }); // slide across to play a run
  b.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) { clearTimeout(timer); timer = 0; } });
  b.addEventListener('pointerup', () => { if (timer) { on(); setTimeout(off, 160); } else off(); });
  b.addEventListener('pointerleave', () => { if (!timer) off(); }); b.addEventListener('pointercancel', off);
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('click', e => { if (!e.detail) { on(); setTimeout(off, 300); } }); // Enter or Space
}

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
