// A tune as a short string for a link: two characters a note, one for the pitch and one for the wait before it.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', LOW = 36, UNIT = 30;
export const write = notes => notes.slice(-80).map((n, i, a) => ABC[n.midi - LOW] + ABC[i ? Math.max(0, Math.min(63, Math.round((n.at - a[i - 1].at) / UNIT))) : 0]).join('');
export const read = code => (/^(?:[\w-]{2}){1,80}$/.test(code) ? code.match(/../g) : []).map(([m, w]) => ({ midi: LOW + ABC.indexOf(m), wait: ABC.indexOf(w) * UNIT, hold: 340 })).filter(n => n.midi <= 96);
