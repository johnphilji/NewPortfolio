import { noteColors } from './data.js';
// One hue per note. Higher notes are lighter: people match high pitch with light colours (Palmer et al., PNAS 2013).
export function shade(midi) {
  const [r, g, b] = noteColors[midi % 12].match(/\w\w/g).map(v => parseInt(v, 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
  const h = !d ? 0 : hi === r ? (g - b) / d % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const lift = Math.max(-.12, Math.min(.12, (midi - 62) * .0065));
  return `hsl(${((h * 60 + 360) % 360).toFixed(1)},${(s * 100).toFixed(1)}%,${(Math.max(.3, Math.min(.9, l + lift)) * 100).toFixed(1)}%)`;
}
