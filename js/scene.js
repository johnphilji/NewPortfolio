// The picture: a keyboard in front of black lacquer. Every note leaves a column of light standing in the polish,
// which lets go when you lift your finger and floats up, so what you play is written on the wall.
import { WebGLRenderer, Scene, PerspectiveCamera, Color, MeshStandardMaterial, ShaderMaterial, Mesh, InstancedMesh, InstancedBufferGeometry, InstancedBufferAttribute, DynamicDrawUsage, Matrix4, SpotLight, PMREMGenerator, Vector2, PCFShadowMap, PlaneGeometry, BoxGeometry, WebGLRenderTarget, DataTexture, DataUtils, HalfFloatType, RGBAFormat, LinearFilter, AdditiveBlending, RoomEnvironment, RoundedBoxGeometry } from '../vendor/three.min.js';
import { view, LEN, BLEN, BACK } from './view.js';
import { shade } from './color.js';

const MAX = 40, SPILL = 160, SPAN = 44, REACH = 15;
// The light the page opens with: a wide chord, held still.
const OPENING = [[69, 5], [72, 13], [74, 8.4], [76, 18], [79, 11], [81, 6.4], [83, 19], [86, 14], [89, 9], [91, 17]], OPENING_SMALL = [[60, 19], [62, 8.5], [64, 19], [67, 12], [69, 19], [71, 10]],
  OPENING_TALL = [[57, 12], [60, 19], [62, 8.5], [64, 18], [67, 11], [69, 19], [71, 9.5], [74, 19], [76, 13]]; // a tablet held upright

export function scene(canvas, { calm }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
  const room = new Scene(), glass = new Scene(), cam = new PerspectiveCamera();
  room.environment = glass.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  room.environmentIntensity = .26; glass.environmentIntensity = .5;
  const sun = new SpotLight('#fff1de', 520, 0, .8, 1, 2);
  sun.position.set(-4, 12, 6.5); sun.target.position.set(2, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 4; sun.shadow.camera.far = 32; sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  room.add(sun, sun.target);

  // Coloured light that spills from the columns onto the keys, kept as one row of pixels along the keyboard.
  const spill = new Float32Array(SPILL * 4), half = new Uint16Array(SPILL * 4), spillMap = new DataTexture(half, SPILL, 1, RGBAFormat, HalfFloatType); // phones can't blend between full floats
  spillMap.magFilter = spillMap.minFilter = LinearFilter;
  const spilled = (o) => { const m = new MeshStandardMaterial(o); m.onBeforeCompile = s => {
    s.uniforms.spill = { value: spillMap };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <project_vertex>', `#include <project_vertex>
      wp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;uniform sampler2D spill;').replace('#include <emissivemap_fragment>', `
      float far=wp.z-(${BACK.toFixed(2)});vec3 lit=texture2D(spill,vec2(wp.x/${SPAN}.+.5,.5)).rgb;
      totalEmissiveRadiance+=lit*(diffuseColor.rgb*exp(-far*.62)*1.1+max(0.,normalize(vNormal).y)*.1*exp(-far*.22));`);
  }; return m; };
  const wGeo = new RoundedBoxGeometry(.965, .95, LEN, 2, .07), bGeo = new RoundedBoxGeometry(.56, 1.15, BLEN, 2, .1);
  wGeo.translate(0, 0, LEN / 2); bGeo.translate(0, 0, BLEN / 2);
  const ivory = new Color('#f4ece0'), ebony = new Color('#0d0b0e');
  const ivoryMat = spilled({ roughness: .3 }), ebonyMat = spilled({ roughness: .2 }), pale = new MeshStandardMaterial({ roughness: .5 });

  const words = new Vector2(1, 1); // the right and bottom edge of the text, as a share of the screen
  const mirror = new WebGLRenderTarget(4, 4, { samples: 4 }), res = new Vector2();
  const wallMat = new ShaderMaterial({
    uniforms: { keys: { value: mirror.texture }, res: { value: res }, words: { value: words }, spill: { value: spillMap } },
    vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec3 p;uniform sampler2D keys,spill;uniform vec2 res,words;
      float n(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec2 s=gl_FragCoord.xy/res;float y=max(0.,p.y);
        vec3 lacquer=mix(vec3(.0012,.001,.0016),vec3(.0105,.0095,.0135),exp(-(p.x-5.)*(p.x-5.)*.006-(y-6.)*(y-6.)*.012));
        vec4 k=texture2D(keys,s);
        vec3 col=lacquer+k.rgb*k.a*.4*exp(-y*.8)*(.45+.55*smoothstep(words.x-.1,words.x+.1,s.x));
        col+=texture2D(spill,vec2(p.x/${SPAN}.+.5,.5)).rgb*.05*exp(-y*.5);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(n(gl_FragCoord.xy)-.5)/170.;
      }` });
  const wall = new Mesh(new PlaneGeometry(160, 80), wallMat); wall.position.set(0, 39, BACK); room.add(wall);

  // Columns of light: one soft quad each, added over the lacquer.
  const quad = new InstancedBufferGeometry(), base = new PlaneGeometry(1, 1);
  quad.index = base.index; quad.setAttribute('position', base.getAttribute('position'));
  const place = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage), tone = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage);
  quad.setAttribute('place', place); quad.setAttribute('tone', tone); quad.instanceCount = 0;
  const lightMat = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { res: { value: res }, words: { value: words } },
    vertexShader: `attribute vec4 place,tone;varying vec2 q;varying vec4 c;varying vec2 span;varying float seed;
      void main(){float R=2.1;seed=place.w;c=tone;span=place.yz;
        q=vec2(position.x*2.*R,mix(max(-.6,place.y-1.8),place.z+2.4,position.y+.5));
        gl_Position=projectionMatrix*viewMatrix*vec4(place.x+q.x,q.y,${(BACK + .01).toFixed(3)},1.);}`,
    fragmentShader: `uniform vec2 res,words;varying vec2 q;varying vec4 c;varying vec2 span;varying float seed;
      void main(){
        float y=max(0.,q.y),up=y-span.x,len=max(.01,span.y-span.x);
        float x=q.x+sin(y*.42+seed*7.)*.03*y*step(.01,span.x);
        float W=.17+.018*y;                                        // light spreads a little as it climbs
        float head=1.-smoothstep(-1.6-.12*len,.25,q.y-span.y),tail=smoothstep(-.9,.5,q.y-span.x+step(span.x,.01)*2.);
        float core=1.-smoothstep(W*.55,W*1.25,abs(x)),halo=exp(-abs(x)*(2.6-.05*min(20.,y)));
        float grain=.86+.14*sin(x*34.+seed*40.)*sin(x*13.+seed*9.);
        float fall=exp(-y*.075),root=exp(-y*1.1)*step(span.x,.01);
        vec3 body=mix(c.rgb*c.rgb*1.25+c.rgb*.12,vec3(1.),.05*core+.26*root*core);
        float a=(core*.95*grain+halo*.34)*head*tail*fall*(1.+.35*root)*(1.-smoothstep(1.3,2.1,abs(q.x)));
        vec2 s=gl_FragCoord.xy/res;a*=1.-.66*(1.-smoothstep(words.x-.04,words.x+.1,s.x))*smoothstep(words.y-.1,words.y+.03,s.y); // dimmer behind the words
        gl_FragColor=vec4(body*a*c.a,1.);
        #include <colorspace_fragment>
      }` });
  const lights = new Mesh(quad, lightMat); lights.frustumCulled = false; lights.renderOrder = 2; room.add(lights);

  let V = null, keys = [], sets = [], dpr = 1, quality = 1, scale = 1;
  let columns = [], opening = 1, openingTo = 1, quietAt = -1e9, last = 0, awake = true, moved = true, frames = 0, spent = 0;
  const M = new Matrix4(), ink = new Color(), byMidi = new Map();
  function build() {
    sets.forEach(s => { s.on.removeFromParent(); s.in.removeFromParent(); s.on.dispose(); }); room.getObjectByName('bed')?.removeFromParent(); room.getObjectByName('felt')?.removeFromParent();
    keys = V.keys.map(k => ({ ...k, down: 0, held: false, glow: 0, hint: 0, hintTo: 0, lit: new Color(shade(k.midi)) })); byMidi.clear(); keys.forEach(k => byMidi.set(k.midi, k));
    sets = [false, true].map(black => {
      const list = keys.filter(k => k.black === black), on = new InstancedMesh(black ? bGeo : wGeo, black ? ebonyMat : ivoryMat, list.length), twin = new InstancedMesh(black ? bGeo : wGeo, pale, list.length);
      on.castShadow = on.receiveShadow = true; on.frustumCulled = twin.frustumCulled = false;
      on.setColorAt(0, ivory); twin.instanceMatrix = on.instanceMatrix; twin.instanceColor = on.instanceColor;
      twin.scale.z = -1; twin.position.z = 2 * BACK; room.add(on); glass.add(twin); // the keys as the lacquer sees them
      return { list, on, in: twin, base: black ? ebony : ivory, y: black ? .52 : 0 };
    });
    const x0 = keys[0].x, x1 = keys.at(-1).x, bed = new Mesh(new BoxGeometry(x1 - x0 + 2, 5, LEN + .5), new MeshStandardMaterial({ color: '#0b090c', roughness: .5 }));
    bed.name = 'bed'; bed.position.set((x0 + x1) / 2, -3.21, 0); bed.receiveShadow = true;
    const felt = new Mesh(new BoxGeometry(90, .3, .2), new MeshStandardMaterial({ color: '#b30d26', roughness: 1 }));
    felt.name = 'felt'; felt.position.set(0, .5, -LEN / 2 - .02); felt.castShadow = true; room.add(bed, felt); moved = true;
  }
  function resize() {
    scale = Math.min(dpr, (V.small ? 2.5 : 1.35) * [1.3, 1, .75, .52][quality]);
    renderer.setPixelRatio(scale); renderer.setSize(V.w, V.h, false); res.set(Math.floor(V.w * scale), Math.floor(V.h * scale));
    mirror.setSize(Math.ceil(res.x / 2), Math.ceil(res.y / 2)); sun.castShadow = quality < 3; moved = awake = true;
  }
  function size(w, h, s, ratio, right, bottom) {
    words.set(right / w, 1 - bottom / h);
    const was = V; V = view(w, h, s); dpr = ratio;
    cam.position.set(...V.P); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const N = .5, k = N / V.F; cam.near = N; cam.far = 120;
    cam.projectionMatrix.makePerspective(-V.cx * k, (w - V.cx) * k, V.cy * k, (V.cy - h) * k, N, 120); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    if (was?.small !== V.small || !keys.length) build();
    resize();
  }

  function down(midi) {
    const k = byMidi.get(midi); if (!k) return;
    k.held = true; k.glow = 1; k.hintTo = 0; openingTo = 0; quietAt = last;
    columns.push({ k, y0: 0, y1: .5, a: 1, on: true, age: 0, v: 2, seed: Math.random() }); if (columns.length > MAX - OPENING.length) columns.shift();
    awake = moved = true;
  }
  function up(midi) { const k = byMidi.get(midi); if (!k) return; k.held = false; columns.forEach(c => { if (c.k === k) c.on = false; }); awake = moved = true; }
  function hint(midis) { keys.forEach(k => { const i = midis.indexOf(k.midi); k.hintTo = i < 0 ? 0 : 1 - i * .28; }); awake = true; }

  // Returns false once nothing is moving, so a page nobody touches costs nothing.
  function tick(t) {
    const real = Math.min(1, (t - last) / 1000); last = t;
    const idle = !columns.length && !keys.some(k => k.held);
    if (idle && openingTo === 0 && t - quietAt > 2600) openingTo = 1; else if (!idle) quietAt = t;
    if (!awake || !V) return idle && openingTo === 1 && opening === 1 ? false : (awake = true);
    // A slow machine gets a lighter picture, decided within a few frames.
    if (real < .5 && quality < 3 && ++frames > 3) { spent += real; if (frames === 13) { if (spent / 10 > .026) { quality++; resize(); } frames = spent = 0; } }
    const dt = Math.min(real, .12), ease = r => 1 - Math.exp(-dt * r); let busy = !idle;
    for (const k of keys) {
      const to = k.held ? 1 : 0, d = to - k.down; if (Math.abs(d) > .002) { k.down += d * ease(to ? 55 : 16); moved = busy = true; } else k.down = to;
      const h = k.hintTo - k.hint; if (Math.abs(h) > .004) { k.hint += h * ease(9); busy = true; } else k.hint = k.hintTo;
      if (!to && k.glow > 0) { k.glow = Math.max(0, k.glow - dt * 1.6); busy = true; }
    }
    if (opening !== openingTo) { opening = openingTo ? Math.min(1, opening + dt / 1.6) : Math.max(0, opening - dt / .9); busy = true; }
    spill.fill(0); let n = 0;
    const put = (x, y0, y1, a, lit, seed, foot) => {
      if (n >= MAX || a <= .003) return;
      place.setXYZW(n, x, y0, y1, seed); tone.setXYZW(n++, lit.r, lit.g, lit.b, a);
      if (foot > .01) { const c = (x / SPAN + .5) * SPILL; for (let i = Math.max(0, c - 14 | 0); i < Math.min(SPILL, c + 15); i++) { const g = foot * Math.exp(-(((i + .5 - c) / 3.6) ** 2)) * .8; spill[i * 4] += lit.r * g; spill[i * 4 + 1] += lit.g * g; spill[i * 4 + 2] += lit.b * g; } }
    };
    if (opening > 0) (V.small ? OPENING_SMALL : words.x < 0 ? OPENING_TALL : OPENING).forEach(([m, y], i) => {
      const k = byMidi.get(m); if (!k) return; const rise = openingTo ? 0 : (1 - opening) * 5, e = opening * opening * (3 - 2 * opening);
      put(k.x, rise, y + rise, e * .8, k.lit, i * .37 % 1, e * .42 * (rise ? 0 : 1));
    });
    for (const c of columns) {
      if (calm) { c.y1 = 8; if (!c.on) c.a -= dt * 1.6; } else {
        c.age += dt; c.y1 += (REACH - c.y1) * ease(7);                                  // it shoots up like a stage light
        if (!c.on && c.age > .22) { c.v += dt * 26; c.y0 += c.v * dt; c.y1 += c.v * dt * .5; c.a -= dt * 1.05; } // and lets go when you do
      }
      put(c.k.x, c.y0, c.y1, Math.max(0, Math.min(1, c.a * 1.3)) * 1.15, c.k.lit, c.seed, Math.max(0, 1 - c.y0 * .6));
    }
    columns = columns.filter(c => c.a > 0 && c.y0 < 20);
    for (let i = 0; i < half.length; i++) half[i] = DataUtils.toHalfFloat(spill[i]);
    place.needsUpdate = tone.needsUpdate = spillMap.needsUpdate = true; quad.instanceCount = n;
    for (const s of sets) {
      s.list.forEach((k, i) => {
        if (moved) { M.makeRotationX(k.down * .062); M.setPosition(k.x, s.y, -LEN / 2); s.on.setMatrixAt(i, M); }
        s.on.setColorAt(i, ink.copy(s.base).lerp(k.lit, Math.max(k.glow * .85, k.hint * .5)));
      });
      if (moved) s.on.instanceMatrix.needsUpdate = true; s.on.instanceColor.needsUpdate = true;
    }
    if (moved) renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(mirror); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(glass, cam);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(room, cam);
    moved = false; awake = busy; return awake || openingTo === 0;
  }
  return { size, down, up, hint, tick, dispose: () => renderer.dispose(), get quality() { return quality; } };
}
