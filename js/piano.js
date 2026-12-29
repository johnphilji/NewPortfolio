import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Color, MeshPhysicalMaterial, MeshStandardMaterial, ShaderMaterial, Mesh, Group, SpotLight, PointLight, Vector4, PMREMGenerator, Raycaster, Vector2, Vector3, PCFShadowMap, PlaneGeometry, BoxGeometry, WebGLRenderTarget, HalfFloatType, RoomEnvironment, RoundedBoxGeometry } from '../vendor/three.min.js';
import { fluid } from './fluid.js';
import { noteColors } from './data.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11], HAS_BLACK = [1, 1, 0, 1, 1, 1, 0];
const LEN = 6, BLEN = 3.7, BACK = -LEN / 2 - .12; // BACK is where the polished fallboard stands

// One hue per note. Higher notes are lighter: people match high pitch with light colours (Palmer et al., PNAS 2013).
export const colorOf = midi => new Color(noteColors[midi % 12]).offsetHSL(0, 0, Math.max(-.14, Math.min(.12, (midi - 62) * .0065)));

// Returns { press, hint, idle } or throws when WebGL is missing.
// onPress(midi, x 0..1, who) fires for every key; who is 'you', 'piano' or 'idle'.
export function piano(canvas, stage, words, { calm, onPress }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.autoClear = false;
  const scene = new Scene(), glass = new Scene(), cam = new PerspectiveCamera(28, 1, .1, 100), board = new Group(), twin = new Group();
  scene.add(board); glass.add(twin);
  twin.scale.z = -1; twin.position.z = 2 * BACK; // the keys as the lacquer sees them
  scene.environment = glass.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .2; glass.environmentIntensity = .6;
  const sun = new SpotLight('#fff1de', 480, 0, .72, 1, 2); // one soft stage light, falling off towards the sides
  sun.position.set(-3.5, 12, 5.5); sun.target.position.set(.5, 0, -.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 4; sun.shadow.camera.far = 30; sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const lamps = [0, 1, 2].map(() => { const l = new PointLight('#fff', 0, 9, 1.6); l.position.set(0, 1.5, BACK + .5); scene.add(l); return l; });
  let lamp = 0;

  const water = fluid(renderer, { calm });
  const mirror = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
  const wall = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { dye: { value: null }, keys: { value: mirror.texture }, px: { value: water.texel }, hinge: { value: .4 }, t: { value: 0 }, ar: { value: 1 }, box: { value: new Vector4() } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D dye,keys;uniform vec2 px;uniform float hinge,t,ar;uniform vec4 box;
      float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec2 X=vec2(px.x*1.5,0.),Y=vec2(0.,px.y*1.5);
        vec3 d=texture2D(dye,v).rgb;
        vec2 g=vec2(length(texture2D(dye,v+X).rgb)-length(texture2D(dye,v-X).rgb),length(texture2D(dye,v+Y).rgb)-length(texture2D(dye,v-Y).rgb));
        vec3 N=normalize(vec3(-g,.9));
        float up=max(0.,v.y-hinge),m=length(d);
        vec2 c=vec2((v.x-.36)*ar,v.y-1.05);
        vec3 lacquer=mix(vec3(.0007,.0006,.0009),vec3(.0048,.0044,.0064),exp(-dot(c,c)*2.2));
        vec2 q=abs(v-box.xy)-box.zw;
        float words=smoothstep(.1,-.06,max(q.x*ar*.6,q.y)); // everything is dimmer behind the words
        vec4 k=texture2D(keys,v+g*.02);
        vec3 col=mix(lacquer,k.rgb*.55,k.a*exp(-up*10.)*.6*(1.-.45*words));
        vec3 glow=1.-exp(-d*1.8*smoothstep(.02,.42,m));
        glow*=mix(vec3(1.,.62,.92),vec3(1.),smoothstep(.15,1.1,m)); // thin light warms, so yellow never turns olive
        glow*=1.-.58*words;
        col=col*(1.-.6*max(glow.r,max(glow.g,glow.b)))+glow*(.8+.35*dot(N,normalize(vec3(-.5,.75,.3))));
        col+=pow(max(0.,dot(N,normalize(vec3(-.3,.5,.8)))),60.)*smoothstep(.2,1.,m)*length(g)*.35;
        col*=smoothstep(1.25,.35,length((v-vec2(.5,.45))*vec2(1.,.8)));
        gl_FragColor=vec4(pow(col,vec3(.4545))+(n(v+fract(t))-.5)*.012,1.);
      }` });
  const wallScene = new Scene(), wallCam = new OrthographicCamera(), sheet = new Mesh(new PlaneGeometry(2, 2), wall);
  sheet.frustumCulled = false; wallScene.add(sheet);

  const wGeo = new RoundedBoxGeometry(.965, .95, LEN, 4, .07), bGeo = new RoundedBoxGeometry(.56, 1.15, BLEN, 4, .1);
  wGeo.translate(0, 0, LEN / 2); bGeo.translate(0, 0, BLEN / 2);
  const ivory = new Color('#f6efe4'), ebony = new Color('#0b090c');
  let keys = [], N = 0;

  function build(n) {
    N = n; keys.forEach(k => { k.mesh.material.dispose(); k.ghost.material.dispose(); }); board.clear(); twin.clear(); keys = [];
    const add = (midi, x, isBlack) => {
      const base = isBlack ? ebony : ivory, geo = isBlack ? bGeo : wGeo;
      const mat = new MeshPhysicalMaterial({ color: base, roughness: isBlack ? .24 : .36, clearcoat: 1, clearcoatRoughness: isBlack ? .08 : .2 });
      const mesh = new Mesh(geo, mat), ghost = new Mesh(geo, new MeshStandardMaterial({ color: base, roughness: .5 }));
      mesh.castShadow = mesh.receiveShadow = true;
      const [pivot, pale] = [[mesh, board], [ghost, twin]].map(([m, to]) => { const g = new Group(); g.position.set(x, isBlack ? .52 : 0, -LEN / 2); g.add(m); to.add(g); return g; });
      const k = { midi, x, pivot, pale, mesh, ghost, base, lit: colorOf(midi), down: 0, glow: 0, hint: 0, hintTo: 0, until: 0, u: .5 };
      mesh.userData.key = k; keys.push(k);
    };
    for (let i = 0; i < n; i++) {
      const o = Math.floor(i / 7), d = i % 7, x = i - (n - 1) / 2, midi = (n > 15 ? 36 : 48) + o * 12 + WHITE[d];
      add(midi, x, false);
      if (HAS_BLACK[d] && i < n - 1) add(midi + 1, x + .5, true);
    }
    const bed = new Mesh(new BoxGeometry(n + .6, 5, LEN + .5), new MeshStandardMaterial({ color: '#0b090c', roughness: .5 }));
    bed.position.set(0, -3.21, 0); bed.receiveShadow = true;
    const felt = new Mesh(new BoxGeometry(n + 6, .3, .2), new MeshStandardMaterial({ color: '#b30d26', roughness: 1 }));
    felt.position.set(0, .5, -LEN / 2 - .02); felt.castShadow = true;
    board.add(bed, felt);
  }

  const at = new Vector3();
  let quality = 2, W = 0, H = 0, hinge = .4;
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, low = stage.clientHeight; if (!w || !h || !low) return;
    const small = w < 640, n = small ? 15 : 29, front = small ? 7 : 14.5; // more keys than fit, so they run off both sides
    if (n !== N) build(n);
    renderer.setPixelRatio(Math.min(devicePixelRatio, [.75, 1, 2][quality])); renderer.setSize(w, h, false);
    // The lens is set for the strip at the bottom, then the picture is extended upwards over the fallboard.
    cam.aspect = w / low;
    const half = Math.tan(cam.fov * Math.PI / 360), d = front / (2 * half * cam.aspect) + 2.4, el = small ? .86 : .6;
    cam.position.set(0, Math.sin(el) * d, Math.cos(el) * d + .3);
    cam.lookAt(0, 0, small ? .1 : -.2); cam.setViewOffset(w, low, 0, low - h, w, h); cam.updateMatrixWorld();
    const gap = (at.set(0, -.3, LEN / 2).project(cam).y + 1) / 2 * h; // on tall screens, slide the keys down to the bottom edge
    if (gap > 0) cam.setViewOffset(w, low, 0, low - h - gap, w, h);
    hinge = at.set(0, .6, BACK).project(cam).y / 2 + .5;
    keys.forEach(k => { k.u = at.set(k.x, .6, BACK).project(cam).x / 2 + .5; });
    if (w !== W || Math.abs(h - H) > 90) { water.size(w, h, small || quality < 2); W = w; H = h; } // ignore the phone's address bar
    mirror.setSize(Math.round(w * .75), Math.round(h * .75));
    const r = words.getBoundingClientRect(), o = canvas.getBoundingClientRect();
    wall.uniforms.box.value.set((r.left + r.width / 2 - o.left) / w, 1 - (r.top + r.height / 2 - o.top) / h, r.width / 2 / w, r.height / 2 / h);
    Object.assign(wall.uniforms, { hinge: { value: hinge }, ar: { value: w / h } });
    awake = 1;
  }

  let awake = 1, seen = true, last = 0, tilt = 0, tiltTo = 0, held = null, touched = 0, resting = calm, frames = 0, spent = 0;
  const hit = new Raycaster(), p = new Vector2(), ink = new Color();
  const find = e => {
    const r = canvas.getBoundingClientRect();
    p.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    hit.setFromCamera(p, cam);
    return hit.intersectObjects(keys.map(k => k.mesh))[0]?.object.userData.key;
  };
  function strike(k, who, ms = 260) {
    k.until = performance.now() + ms; k.glow = 1; k.hintTo = 0; awake = 7;
    if (who !== 'idle') touched = performance.now();
    const l = lamps[lamp++ % 3]; l.color.copy(k.lit); l.intensity = 26; l.position.x = k.x;
    if (calm) water.splat(k.u, hinge + .1, 0, 0, ink.copy(k.lit).multiplyScalar(1.1), .09);
    onPress(k.midi, Math.max(0, Math.min(.999, k.u)), who);
  }
  canvas.addEventListener('pointerdown', e => { const k = find(e); if (k) { held = k; strike(k, 'you'); } });
  canvas.addEventListener('pointermove', e => {
    const k = find(e); canvas.style.cursor = k ? 'pointer' : '';
    if (held && k && k !== held) { held = k; strike(k, 'you'); } // drag for a glissando
  });
  addEventListener('pointerup', () => { held = null; }); addEventListener('pointercancel', () => { held = null; });
  let mx = 0, my = 0, mt = 0;
  canvas.parentElement.addEventListener('pointermove', e => { // the cursor stirs the light
    if (e.pointerType !== 'mouse' || calm) return;
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height, dt = Math.max(8, e.timeStamp - mt) / 1000;
    tiltTo = (x - .5) * .045;
    if (dt < .1 && y > hinge) water.splat(x, y, Math.max(-1.4, Math.min(1.4, (x - mx) / dt * .5)), Math.max(-1.4, Math.min(1.4, (y - my) / dt * .5)), null, .05);
    mx = x; my = y; mt = e.timeStamp; awake = Math.max(awake, 2);
  });

  // Until someone plays, the piano plays itself without sound.
  const tune = [0, 7, 16, 24, 31, 28, 24, 16, 5, 12, 21, 29, 33, 29, 24, 21, 2, 9, 17, 26, 29, 26, 21, 17, 7, 14, 23, 26, 31, 26, 23, 14];
  const find1 = midi => keys.find(k => k.midi === midi);
  let step = 0, nextAt = 700, run = 0;
  function idle(t) {
    if (resting || t < nextAt || touched && t - touched < 9000) return;
    const w = keys.filter(k => k.base === ivory);
    if (run < w.length) { strike(w[run++], 'idle', 150); nextAt = t + 42; return; }
    if (step >= tune.length * 2) return; // two times through, then it rests until you come back
    if (!step) nextAt = t + 900;
    let m = 48 + tune[step++ % tune.length]; while (m > keys.at(-1).midi) m -= 12;
    strike(find1(m), 'idle', 340);
    nextAt = Math.max(nextAt, t + 400);
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = t; frames = spent = 0; return; }
    const real = (t - last) / 1000, dt = Math.min(real, .034); last = t;
    idle(t);
    tilt += (tiltTo - tilt) * Math.min(1, dt * 5); if (Math.abs(tiltTo - tilt) > .0002) awake = Math.max(awake, .1);
    if (awake <= 0) return;
    awake -= real;
    // A slow machine gets a lighter picture instead of a stuttering one.
    if (quality && real < .4) { spent += real; if (++frames === 50) { if (spent / 50 > .03) { quality--; W = 0; size(); } frames = spent = 0; } }

    board.rotation.y = tilt; twin.rotation.y = -tilt;
    for (const k of keys) {
      const to = t < k.until || held === k ? 1 : 0;
      k.down += (to - k.down) * Math.min(1, dt * (to ? 34 : 13));
      k.hint += (k.hintTo - k.hint) * Math.min(1, dt * 7);
      if (!to) k.glow = Math.max(0, k.glow - dt * 1.3);
      if (to && !calm) {
        const low = Math.max(0, (76 - k.midi) / 40), drift = Math.sin(t / 170 + k.midi * 2.1) * .3;
        water.splat(k.u, hinge + .015, drift * dt * 9, (8 + low * 3) * dt, ink.copy(k.lit).multiplyScalar(dt * 21), (.018 + low * .016) * (W < H ? 2.3 : 1));
      }
      k.pivot.rotation.x = k.pale.rotation.x = k.down * .062;
      k.mesh.material.color.copy(k.base).lerp(k.lit, Math.max(k.glow, k.hint * .5)); k.ghost.material.color.copy(k.mesh.material.color);
    }
    for (const l of lamps) l.intensity *= Math.exp(-dt * 2.6);
    water.step(dt);
    wall.uniforms.dye.value = water.texture; wall.uniforms.t.value = t / 1000 % 10;
    renderer.setRenderTarget(mirror); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(glass, cam);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(wallScene, wallCam); renderer.render(scene, cam);
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) step = 1; seen = e.isIntersecting; awake = Math.max(awake, .2); }).observe(canvas);
  size(); requestAnimationFrame(frame);
  return {
    press(midi, who = 'you', ms) { const k = find1(midi); if (k) strike(k, who, ms); return !!k; },
    hint(midis) { keys.forEach(k => { const i = midis.indexOf(k.midi); k.hintTo = i < 0 ? 0 : 1 - i * .28; }); awake = Math.max(awake, 2); },
    rest(on) { resting = on; },
  };
}
