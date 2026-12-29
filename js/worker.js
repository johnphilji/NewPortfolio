// Draws the picture on its own thread, so a slow graphics card can never hold up the sound.
import { scene } from './scene.js';
import { drive } from './drive.js';
let run;
onmessage = ({ data: [name, ...a] }) => {
  if (name !== 'start') return run?.(name, ...a);
  try { run = drive(() => scene(...a), a[0], () => postMessage('drawn'), () => postMessage('lost')); postMessage('ready'); } catch { postMessage('failed'); }
};
