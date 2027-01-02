// The ASHA Saathi demo. The sentence can be edited, and the app's own rules (asha-engine.js) fill the form from it.
const SAID = [ // the same visit, the way it would be said in each language
  ['Hinglish', 'hi-Latn', 'Aaj Sunita ke ghar gayi. Battis hafte. Wajan chhappan kilo, nahi nahi, wajan chauvan kilo. Blood pressure ek sau adtalis bata chhiyanve.'],
  ['हिन्दी', 'hi', 'आज सुनीता के घर गई। बत्तीस हफ्ते। वजन छप्पन किलो, नहीं नहीं, वजन चौवन किलो। ब्लड प्रेशर एक सौ अड़तालीस बटा छियानवे।'],
  ['English', 'en', 'Visited Sunita today. She is 32 weeks pregnant. Weight 56 kilos, no sorry, 54 kilos. Blood pressure 148 over 96.'],
  ['मराठी', 'mr', 'आज सुनीताच्या घरी गेले. बत्तीस आठवडे. वजन 56 किलो, नाही नाही, वजन 54 किलो. रक्तदाब 148/96.'],
];
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const wait = ms => new Promise(r => setTimeout(r, ms));
const date = iso => new Date(iso + 'T12:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export async function asha(box, calm) {
  const { read, screen, RULES, SOURCES, readPregnancyDetails } = await import('./asha-engine.js');
  const $ = s => box.querySelector(s), input = $('textarea'), marks = $('.marks'), body = $('tbody'), heard = $('[role=status]');
  const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

  /* What the engine makes of a sentence, as rows: [key, label, value, words it came from, flag] */
  function rows(text) {
    const { fields: f, corrections } = read(text, today), weeks = readPregnancyDetails(text, today).weeks;
    const hits = screen({ bloodPressure: f.blood_pressure.status === 'needs_check' ? '' : f.blood_pressure.value, hemoglobin: f.hemoglobin.value, text });
    const show = { weight_kg: v => v + ' kg', hemoglobin: v => v + ' g/dL', pregnancy_month: v => weeks ? weeks + ' weeks' : 'Month ' + v, iron_given: v => v ? 'Given' : 'Not given', next_visit: date };
    const row = (key, label, always) => {
      const { value, status, span } = f[key]; if (value == null) return always && [key, label];
      const say = show[key] || String, was = corrections.findLast(c => c.field === key && c.from != null && c.from !== value), rule = hits.find(h => h.id === { blood_pressure: 'high_bp', hemoglobin: 'severe_anaemia' }[key]);
      return [key, label, (was ? `<s>${esc(say(was.from))}</s> <ins>${esc(say(value))}</ins>` : esc(say(value)))
        + (rule ? ` <em>Refer</em><small>${rule.id === 'high_bp' ? '140/90 or more' : 'Under 7'}: ${SOURCES[RULES[rule.id].source].book.replace('Supplementary Book for ASHA Certification', 'ASHA certification book')}, page ${RULES[rule.id].page}</small>`
          : status === 'needs_check' ? ' <em class="ask">Please check</em>' : ''), span];
    };
    const sign = hits.find(h => h.id.startsWith('sign_')), at = sign ? text.indexOf(sign.evidence) : -1;
    return [row('woman_name', 'Name', 1), row('pregnancy_month', 'Pregnancy', 1), row('weight_kg', 'Weight', 1), row('blood_pressure', 'Blood pressure', 1), row('hemoglobin', 'Haemoglobin', 1),
      row('iron_given', 'Iron tablets'), row('next_visit', 'Next visit'), sign && ['sign', 'Danger sign', `${esc(sign.evidence)} <em>Refer</em><small>${SOURCES[RULES[sign.id].source].book}, page ${RULES[sign.id].page}</small>`, at < 0 ? null : [at, at + sign.evidence.length]]].filter(Boolean);
  }

  let shown = {};
  function draw(text, said = text.length) { // `said` is how much of the sentence has been spoken so far
    const list = rows(text.slice(0, said)), next = {};
    body.innerHTML = list.map(([key, label, value]) => { next[key] = value; return `<tr data-f="${key}"${value && value !== shown[key] ? ' class="new"' : ''}><th scope="row">${label}</th><td>${value || '<span>Not said yet</span>'}</td></tr>`; }).join('');
    shown = next;
    let at = 0, html = '';
    for (const [key, , , span] of list.filter(r => r[3]).sort((a, b) => a[3][0] - b[3][0])) { if (span[0] < at) continue; html += esc(text.slice(at, span[0])) + `<mark data-f="${key}">${esc(text.slice(...span))}</mark>`; at = span[1]; }
    marks.innerHTML = html + esc(text.slice(at, said)) + (said < text.length ? `<i>${esc(text.slice(said))}</i>` : '') + '\u200b';
  }

  /* Point at a row to see the words it came from */
  const point = e => { const key = e.type === 'pointerleave' ? '' : e.target.closest('tr')?.dataset.f; for (const m of marks.querySelectorAll('mark')) m.classList.toggle('on', m.dataset.f === key); };
  for (const t of ['pointerover', 'pointerleave', 'click']) $('table').addEventListener(t, point);

  let typing = false, frame, telling;
  const tabs = $('.tongues');
  const set = ([, lang, text]) => { typing = false; input.value = text; input.lang = marks.lang = lang; draw(text); press(lang); };
  const press = lang => { for (const b of tabs.children) b.setAttribute('aria-pressed', b.lang === lang); };
  tabs.innerHTML = SAID.map(([name, lang]) => `<button type="button" lang="${lang}" aria-pressed="false">${name}</button>`).join('');
  tabs.onclick = e => { const i = [...tabs.children].indexOf(e.target.closest('button')); if (i >= 0) set(SAID[i]); };
  input.addEventListener('focus', () => { if (typing) { typing = false; draw(input.value); } });
  input.addEventListener('input', () => {
    typing = false; press(''); cancelAnimationFrame(frame); frame = requestAnimationFrame(() => draw(input.value)); clearTimeout(telling);
    telling = setTimeout(() => { heard.textContent = [...body.rows].map(r => r.innerText.replace(/\s+/g, ' ')).join('. '); }, 1200);
  });
  input.readOnly = false; input.maxLength = 320; set(SAID[0]); box.classList.add('live');

  /* The first time it is seen, the sentence is spoken word by word and the form fills as the app would fill it. */
  if (calm) return; typing = true; shown = {}; draw(input.value, 0);
  await new Promise(go => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); go(); } }, { threshold: .5 }).observe(box));
  const text = input.value; await wait(400);
  for (const w of text.matchAll(/\S+\s*/g)) { if (!typing) return; draw(text, w.index + w[0].length); await wait(/[.,]\s*$/.test(w[0]) ? 430 : 180); }
  typing = false;
}
