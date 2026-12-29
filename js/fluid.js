// Light moving through lacquer: a small fluid simulation on the GPU, after Jos Stam's "Stable Fluids" (1999).
// Each frame moves the velocity along itself, adds swirl, removes the divergence, then carries the colour.
import { ShaderMaterial, WebGLRenderTarget, HalfFloatType, LinearFilter, NoBlending, OrthographicCamera, Scene, Mesh, PlaneGeometry, Vector2, Color } from '../vendor/three.min.js';

const vert = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (uniforms, body) => new ShaderMaterial({ vertexShader: vert, blending: NoBlending, depthTest: false, depthWrite: false,
  uniforms: Object.fromEntries(Object.entries({ px: null, ...uniforms }).map(([k, value]) => [k, { value }])),
  fragmentShader: `varying vec2 v;uniform vec2 px;
    ${Object.entries(uniforms).map(([k, x]) => `uniform ${x === null ? 'sampler2D' : typeof x === 'number' ? 'float' : x.isColor ? 'vec3' : 'vec2'} ${k};`).join('')}
    void main(){vec2 X=vec2(px.x,0.),Y=vec2(0.,px.y);${body}}` });

export function fluid(renderer, { calm }) {
  const cam = new OrthographicCamera(), scene = new Scene(), quad = new Mesh(new PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const rt = (w, h) => new WebGLRenderTarget(w, h, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const draw = (mat, to) => { quad.material = mat; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const pair = (w, h) => ({ a: rt(w, h), b: rt(w, h), swap() { [this.a, this.b] = [this.b, this.a]; }, free() { this.a.dispose(); this.b.dispose(); } });

  const move = pass({ vel: null, src: null, dt: 0, fade: 0 }, 'vec2 p=v-dt*texture2D(vel,v).xy;gl_FragColor=texture2D(src,p)/(1.+fade*dt);');
  const splat = pass({ src: null, at: new Vector2(), size: new Vector2(), add: new Color() }, 'vec2 d=(v-at)/size;gl_FragColor=vec4(texture2D(src,v).xyz+add*exp(-dot(d,d)),1.);');
  const curl = pass({ vel: null }, 'gl_FragColor=vec4(texture2D(vel,v+X).y-texture2D(vel,v-X).y-texture2D(vel,v+Y).x+texture2D(vel,v-Y).x,0.,0.,1.);');
  const swirl = pass({ vel: null, crl: null, dye: null, dt: 0, k: 0 }, `float l=texture2D(crl,v-X).x,r=texture2D(crl,v+X).x,b=texture2D(crl,v-Y).x,t=texture2D(crl,v+Y).x,c=texture2D(crl,v).x;
    vec2 f=vec2(abs(t)-abs(b),abs(l)-abs(r));f*=k*c/(length(f)+1e-4);f.y+=2.1*min(1.2,length(texture2D(dye,v).xyz)); // light rises
    gl_FragColor=vec4(clamp(texture2D(vel,v).xy+f*dt,-4.,4.),0.,1.);`);
  const diverge = pass({ vel: null }, `float l=texture2D(vel,v-X).x,r=texture2D(vel,v+X).x,b=texture2D(vel,v-Y).y,t=texture2D(vel,v+Y).y;vec2 c=texture2D(vel,v).xy;
    if(v.x<X.x)l=-c.x;if(v.x>1.-X.x)r=-c.x;if(v.y<Y.y)b=-c.y;gl_FragColor=vec4(.5*(r-l+t-b),0.,0.,1.);`);
  const press = pass({ prs: null, div: null }, 'gl_FragColor=vec4((texture2D(prs,v-X).x+texture2D(prs,v+X).x+texture2D(prs,v-Y).x+texture2D(prs,v+Y).x-texture2D(div,v).x)*.25,0.,0.,1.);');
  const project = pass({ vel: null, prs: null }, 'gl_FragColor=vec4(texture2D(vel,v).xy-.5*vec2(texture2D(prs,v+X).x-texture2D(prs,v-X).x,texture2D(prs,v+Y).x-texture2D(prs,v-Y).x),0.,1.);');

  let vel, dye, prs, div, crl, aspect = 1;
  const px = new Vector2(), dpx = new Vector2();
  function size(w, h, small) {
    aspect = w / h; [vel, dye, prs].forEach(p => p?.free()); div?.dispose(); crl?.dispose();
    const fit = n => aspect > 1 ? [Math.round(n * aspect), n] : [n, Math.round(n / aspect)];
    const s = fit(small ? 96 : 132), d = fit(small ? 300 : 480);
    vel = pair(...s); prs = pair(...s); div = rt(...s); crl = rt(...s); dye = pair(...d);
    px.set(1 / s[0], 1 / s[1]); dpx.set(1 / d[0], 1 / d[1]);
    [move, splat, curl, swirl, diverge, press, project].forEach(m => { m.uniforms.px.value = px; });
  }
  const speed = new Color();
  return {
    size, texel: dpx, get texture() { return dye.a.texture; },
    // x, y in 0..1 from the bottom left; dx, dy in screens per second
    splat(x, y, dx, dy, color, r) {
      const u = splat.uniforms; u.at.value.set(x, y); u.size.value.set(r, r * aspect);
      if (!calm) { speed.setRGB(dx, dy, 0); u.add.value = speed; u.src.value = vel.a.texture; draw(splat, vel.b); vel.swap(); }
      if (color) { u.add.value = color; u.src.value = dye.a.texture; draw(splat, dye.b); dye.swap(); }
    },
    step(dt) {
      const set = (m, o) => { for (const k in o) m.uniforms[k].value = o[k]; return m; };
      if (!calm) {
        draw(set(curl, { vel: vel.a.texture }), crl);
        draw(set(swirl, { vel: vel.a.texture, crl: crl.texture, dye: dye.a.texture, dt, k: 4 }), vel.b); vel.swap();
        draw(set(diverge, { vel: vel.a.texture }), div);
        for (let i = 0; i < 14; i++) { draw(set(press, { prs: prs.a.texture, div: div.texture }), prs.b); prs.swap(); }
        draw(set(project, { vel: vel.a.texture, prs: prs.a.texture }), vel.b); vel.swap();
        draw(set(move, { vel: vel.a.texture, src: vel.a.texture, dt, fade: .9 }), vel.b); vel.swap();
      }
      draw(set(move, { vel: vel.a.texture, src: dye.a.texture, dt, fade: calm ? 1.6 : .62 }), dye.b); dye.swap();
      renderer.setRenderTarget(null);
    },
  };
}
