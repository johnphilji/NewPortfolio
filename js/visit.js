// A simplified version of how ASHA Saathi reads a visit: plain rules, no AI model. Every value keeps the words it came from,
// a correction replaces the earlier value, and anything that wasn't said stays empty.
const words = 'ek do teen char panch chhe saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis bais teis chaubis pachis chhabbis sattais atthais untis tees iktis battis taintis chauntis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chavalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath basath tirsath chausath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satattar athattar unasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve'.split(' ');
const also = { chaar: 4, paanch: 5, che: 6, chhah: 6, sat: 7, aat: 8, dus: 10, gyara: 11, bara: 12, tera: 13, athra: 18, bis: 20, baees: 22, teees: 23, pacchis: 25, chabbis: 26, sattaees: 27, atthaees: 28, tis: 30, ikattis: 31, batis: 32, tetis: 33, chautis: 34, paitis: 35, chattis: 36, saitis: 37, artis: 38, adhtis: 38, chaalis: 40, adtaalis: 48, artalis: 48, pachaas: 50, chawan: 54, chappan: 56, saath: 60, nabbey: 90, chiyanve: 96,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const value = new Map([...words.map((w, i) => [w, i + 1]), ...Object.entries(also)]);

// Numbers in the text as [{ n, from, to }], in digits or in Hindi and English words, "ek sau adtalis" and "thirty two" included.
function numbers(text) {
  const t = [...text.matchAll(/\d+(?:\.\d+)?|\p{L}+/gu)].map(m => ({ w: m[0].toLowerCase(), from: m.index, to: m.index + m[0].length })), out = [];
  for (let i = 0; i < t.length; i++) {
    const { w, from } = t[i]; let n = /^\d/.test(w) ? +w : value.get(w), j = i; if (n === undefined && !/^(sau|hundred)$/.test(w)) continue;
    const touching = k => t[k] && /^[\s-]+$/.test(text.slice(t[k - 1].to, t[k].from)), spoken = k => value.get(t[k]?.w);
    if (n === undefined) n = 100; else if (touching(j + 1) && /^(sau|hundred)$/.test(t[j + 1].w) && n < 10) { n *= 100; j++; }
    if (n % 100 === 0 && n && !/^\d/.test(w)) { if (touching(j + 1) && t[j + 1].w === 'and') j++; if (touching(j + 1) && spoken(j + 1)) n += spoken(++j); }
    if (n % 10 === 0 && n % 100 > 10 && !/^\d/.test(t[j].w) && /ty$/.test(t[j].w) && touching(j + 1) && spoken(j + 1) < 10) n += spoken(++j);
    out.push({ n, from, to: t[j].to }); i = j;
  }
  return out;
}

export function readVisit(text) {
  const nums = numbers(text), low = text.toLowerCase(), found = {}, used = new Set();
  const between = (a, b) => low.slice(a, b), set = (f, v, from, to) => { found[f] = { value: v, from, to, was: found[f]?.value !== v ? found[f]?.value : undefined }; };
  nums.forEach((a, i) => { // blood pressure is the only thing said as a pair
    const b = nums[i + 1]; if (!b || !/^\s*(\/|by|over|bata|bataa|upon|pe|par|-)\s*$/.test(between(a.to, b.from))) return;
    if (a.n >= 70 && a.n <= 260 && b.n >= 30 && b.n <= 160 && a.n > b.n) { set('bp', `${a.n}/${b.n}`, a.from, b.to); found.bp.refer = a.n >= 140 || b.n >= 90; used.add(a).add(b); }
  });
  nums.forEach((a, i) => {
    if (used.has(a)) return;
    const next = nums[i + 1]?.from ?? low.length, prev = nums[i - 1]?.to ?? 0, after = between(a.to, Math.min(next, a.to + 14)), before = between(prev, a.from);
    if (/^\s*(week|wk|hafte|hafta|haftay|saptah)/.test(after) && a.n >= 1 && a.n <= 45) set('weeks', `${a.n} weeks`, a.from, a.to + after.match(/^\s*\p{L}+/u)[0].length);
    else if (/^\s*(kilo|kg|kilogram)/.test(after) && a.n >= 25 && a.n <= 180) set('weight', `${a.n} kg`, a.from, a.to + after.match(/^\s*\p{L}+/u)[0].length);
    else if (/(wajan|vajan|wazan|vazan|weight|weighs)[^.]*$/.test(before) && a.n >= 25 && a.n <= 180) set('weight', `${a.n} kg`, a.from, a.to);
  });
  const no = /^(aaj|today|wajan|weight|blood|bp|she|her|the|visit|visited|patient|main|mai|i|nahi|no|week|weeks)$/i;
  const name = [/(\p{Lu}\p{L}+)\s+(?:ke|ki|ka)\s+(?:ghar|yahan|visit)/u, /(?:[Vv]isited|[Mm]et|[Ss]aw|[Nn]aam|[Nn]ame is|[Nn]ame)\s+(\p{Lu}\p{L}+)/u, /(\p{Lu}\p{L}+)\s+(?:devi|didi|ji|bai)\b/iu, /^\s*(\p{Lu}\p{L}+)\s*[,:]/u, /(\p{Lu}\p{L}+)(?:'s| is | hai)/u].map(r => text.match(r)).find(m => m && !no.test(m[1]) && !value.has(m[1].toLowerCase()));
  if (name) { const from = name.index + name[0].indexOf(name[1]); set('name', name[1], from, from + name[1].length); }
  return found;
}
