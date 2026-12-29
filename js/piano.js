import { WebGLRenderer, Scene, PerspectiveCamera, Color, MeshPhysicalMaterial, MeshStandardMaterial, Mesh, Group, DirectionalLight, PMREMGenerator, Raycaster, Vector2, Vector3, PCFShadowMap, BoxGeometry, RoomEnvironment, RoundedBoxGeometry } from '../vendor/three.min.js';
import { noteColors } from './data.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11], HAS_BLACK = [1, 1, 0, 1, 1, 1, 0];
const LEN = 6, BLEN = 3.7;

// Returns { press(midi) } or throws when WebGL is missing. onPress(midi, x 0..1, byHand) fires for every key.
export function piano(canvas, { calm, onPress }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), cam = new PerspectiveCamera(28, 1, .1, 100), board = new Group();
  scene.add(board);
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .5;
  const sun = new DirectionalLight('#fff1e0', 1.35);
  sun.position.set(-7, 11, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 1024);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 9, bottom: -9, near: 1, far: 34 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  scene.add(sun);

  const wGeo = new RoundedBoxGeometry(.965, .95, LEN, 4, .07), bGeo = new RoundedBoxGeometry(.56, 1.15, BLEN, 4, .1);
  wGeo.translate(0, 0, LEN / 2); bGeo.translate(0, 0, BLEN / 2);
  const ivory = new Color('#fff4e6'), ebony = new Color('#140810');
  let keys = [], N = 0;

  function build(n) {
    N = n; keys.forEach(k => { k.mesh.material.dispose(); }); board.clear(); keys = [];
    const add = (midi, x, isBlack) => {
      const base = isBlack ? ebony : ivory;
      const mat = new MeshPhysicalMaterial({ color: base, roughness: isBlack ? .28 : .34, clearcoat: 1, clearcoatRoughness: isBlack ? .1 : .2 });
      mat.envMapIntensity = isBlack ? .3 : 1;
      const mesh = new Mesh(isBlack ? bGeo : wGeo, mat), pivot = new Group();
      mesh.castShadow = mesh.receiveShadow = true;
      pivot.position.set(x, isBlack ? .52 : 0, -LEN / 2); pivot.add(mesh); board.add(pivot);
      const k = { midi, x, pivot, mesh, base, lit: new Color(noteColors[midi % 12]), down: 0, glow: 0, until: 0 };
      mesh.userData.key = k; keys.push(k);
    };
    for (let i = 0; i < n; i++) {
      const o = Math.floor(i / 7), d = i % 7, x = i - (n - 1) / 2, midi = (n > 15 ? 36 : 48) + o * 12 + WHITE[d];
      add(midi, x, false);
      if (HAS_BLACK[d] && i < n - 1) add(midi + 1, x + .5, true);
    }
    const bed = new Mesh(new BoxGeometry(n + .6, 5, LEN + .5), new MeshStandardMaterial({ color: '#1a0612', roughness: .6 }));
    bed.position.set(0, -3.21, 0); bed.receiveShadow = true;
    const felt = new Mesh(new BoxGeometry(n + .6, .34, .4), new MeshStandardMaterial({ color: '#c3122f', roughness: 1 }));
    felt.position.set(0, .5, -LEN / 2 - .06); felt.castShadow = true;
    const lid = new Mesh(new RoundedBoxGeometry(n + .9, 1.5, 1.1, 3, .12), new MeshPhysicalMaterial({ color: '#1a0612', roughness: .25, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .3 }));
    lid.position.set(0, .55, -LEN / 2 - .75); lid.castShadow = true;
    board.add(bed, felt, lid);
  }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    // n keys are built; `front` of them fit along the front edge, so the rest run off both sides
    const n = w < 640 ? 15 : 29, front = w < 640 ? 7 : 14.5;
    if (n !== N) build(n);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    cam.aspect = w / h;
    const half = Math.tan(cam.fov * Math.PI / 360), d = front / (2 * half * cam.aspect);
    const el = w < 640 ? .92 : .66; // how steeply we look down
    cam.position.set(0, Math.sin(el) * (d + 2.4), Math.cos(el) * (d + 2.4) + .3);
    cam.lookAt(0, 0, w < 640 ? .2 : -.35); cam.updateProjectionMatrix(); dirty = 3;
  }

  let dirty = 3, seen = true, last = 0, tilt = 0, tiltTo = 0, held = null, touched = 0;
  const hit = new Raycaster(), p = new Vector2(), at = new Vector3();
  const find = e => {
    const r = canvas.getBoundingClientRect();
    p.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    hit.setFromCamera(p, cam);
    return hit.intersectObjects(keys.map(k => k.mesh))[0]?.object.userData.key;
  };
  function strike(k, byHand, ms = 260) {
    k.until = performance.now() + ms; k.glow = 1; dirty = 3;
    at.set(k.x, 0, LEN / 2).project(cam);
    onPress(k.midi, Math.max(0, Math.min(.999, at.x / 2 + .5)), byHand);
  }
  canvas.addEventListener('pointerdown', e => { const k = find(e); if (k) { held = k; touched = performance.now(); strike(k, true); } });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { const r = canvas.getBoundingClientRect(); tiltTo = calm ? 0 : ((e.clientX - r.left) / r.width - .5) * .05; dirty = 3; }
    const k = find(e); canvas.style.cursor = k ? 'pointer' : '';
    if (held && k && k !== held) { held = k; touched = performance.now(); strike(k, true); } // drag for a glissando
  });
  addEventListener('pointerup', () => { held = null; }); addEventListener('pointercancel', () => { held = null; });

  // Until someone plays, the piano plays itself without sound.
  const tune = [0, 7, 12, 16, 12, 7, 5, 9, 12, 17, 12, 9, 2, 7, 11, 14, 11, 7, 0, 4, 7, 12];
  let step = 0, nextAt = 0, gliss = calm ? 1e9 : 0;
  function auto(t) {
    if (calm || t - touched < 5000 && touched) return;
    const w = keys.filter(k => k.base === ivory);
    if (gliss < w.length) { if (t > nextAt) { strike(w[gliss++], false, 160); nextAt = t + 46; } return; }
    if (t > nextAt) { const k = keys.find(k => k.midi === 60 + tune[step++ % tune.length] ); if (k) strike(k, false, 380); nextAt = t + 420; }
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = t; return; }
    const dt = Math.min((t - last) / 1000, .05); last = t;
    auto(t);
    tilt += (tiltTo - tilt) * Math.min(1, dt * 5); board.rotation.y = tilt;
    if (Math.abs(tiltTo - tilt) > .0002) dirty = 3;
    for (const k of keys) {
      const to = t < k.until || held === k ? 1 : 0;
      if (Math.abs(to - k.down) > .001 || k.glow > .002) dirty = 3;
      k.down += (to - k.down) * Math.min(1, dt * (to ? 34 : 13));
      if (!to) k.glow = Math.max(0, k.glow - dt * 1.5);
      k.pivot.rotation.x = k.down * .062;
      k.mesh.material.color.copy(k.base).lerp(k.lit, k.glow);
    }
    if (dirty > 0) { dirty--; renderer.render(scene, cam); }
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; dirty = 3; }).observe(canvas);
  size(); requestAnimationFrame(frame);
  return { press(midi) { const k = keys.find(k => k.midi === midi); if (k) { touched = performance.now(); strike(k, true); } } };
}
