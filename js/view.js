// Where the keys are, and where they land on the screen. No 3D library here, so the page can find a key
// under your finger straight away while the picture is drawn on another thread.
export const LEN = 6, BLEN = 3.7, BACK = -LEN / 2 - .12; // BACK is where the lacquered fallboard stands
const WHITE = [0, 2, 4, 5, 7, 9, 11], HAS_BLACK = [1, 1, 0, 1, 1, 1, 0], TOP = .475, BTOP = 1.095;

export function view(w, h, strip) {
  const small = w < 640, first = small ? 48 : 36, n = small ? 22 : 36; // C3 to C6, or C2 to C7
  const across = small ? 8.6 : Math.max(12, Math.min(25, w / 74)), mid = small ? 10 : 18; // the white key in the middle of the screen
  const keys = [];
  for (let i = 0; i < n; i++) {
    const d = i % 7, midi = first + Math.floor(i / 7) * 12 + WHITE[d], x = i - mid;
    keys.push({ midi, x, black: false });
    if (HAS_BLACK[d] && i < n - 1) keys.push({ midi: midi + 1, x: x + .5, black: true });
  }
  const D = across * .78 + 3, F = w / across * (D - 2), cx = w / 2;
  let el = .6, cy = 0, P, fwd, up;
  const set = e => {
    el = e; P = [0, Math.sin(el) * D, Math.cos(el) * D]; fwd = [0, -Math.sin(el), -Math.cos(el)]; up = [0, Math.cos(el), -Math.sin(el)];
    cy = 0; cy = h + 7 - at(0, -.42, LEN / 2)[1]; // the front edge of the keys sits on the bottom of the screen
  };
  const at = (x, y, z) => { // world to pixels
    const dy = y - P[1], dz = z - P[2], f = dy * fwd[1] + dz * fwd[2];
    return [cx + F * x / f, cy - F * (dy * up[1] + dz * up[2]) / f];
  };
  let lo = .25, hi = 1.35; // tilt the camera until the keys fill the strip the page gives them
  for (let i = 0; i < 24; i++) { set((lo + hi) / 2); if (h - at(0, .55, BACK)[1] < strip) lo = el; else hi = el; }
  const onto = (px, py, axis, level) => { // pixel to the plane y = level or z = level
    const a = px - cx, b = cy - py, dir = [a, b * up[1] + F * fwd[1], b * up[2] + F * fwd[2]], s = (level - P[axis]) / dir[axis];
    return s > 0 ? [dir[0] * s, P[1] + dir[1] * s, P[2] + dir[2] * s] : [1e9, 1e9, 1e9];
  };
  const blacks = keys.filter(k => k.black), whites = keys.filter(k => !k.black), front = -LEN / 2 + BLEN;
  const near = (list, x, r) => list.find(k => Math.abs(k.x - x) <= r);
  function pick(px, py) {
    const t = onto(px, py, 1, BTOP), f = onto(px, py, 2, front), a = onto(px, py, 1, TOP), lip = onto(px, py, 2, LEN / 2);
    return t[2] > BACK && t[2] <= front && near(blacks, t[0], .3) || f[1] > TOP && f[1] <= BTOP && near(blacks, f[0], .3)
      || a[2] > BACK && a[2] <= LEN / 2 && near(whites, a[0], .5) || lip[1] <= TOP && lip[1] > -1 && near(whites, lip[0], .5) || null;
  }
  return { w, h, small, keys, P, el, F, cx, cy, at, pick };
}
