// The glass eagle over RODI and the glass buttons, bent and lit live by one light (WebGL2).
// Without it, the page shows the banner picture and plain see-through buttons.
// The glass follows Glasskit by Aman Sharma (MIT): light bends in a band along the edge, more towards the rim.
(async () => {
  const c = document.getElementById('glass'), gl = c.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return;
  const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'img/' + s + '.svg'; });
  const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  // f is a place on the screen, in its pixels. The glass is the eagle, or a button when uBox has a size.
  // uUnit is how many screen pixels one unit of the glass covers.
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uBack,uWord,uSdf,uLights;
uniform vec2 uRes,uLight,uBird,uMid,uOff; uniform vec4 uBox; uniform float uScale,uUnit,uHigh,uLit;
out vec4 o;
const float BEZEL=13., BEND=24., DISP=.16;
vec2 uvOf(vec2 p){return p/vec2(1200.,400.);}
vec2 bannerOf(vec2 f){return (f-uMid)/uScale+vec2(600.,200.);}
vec3 scene(vec2 f){
  vec3 b=texture(uBack,(f-.5*uRes)/max(uRes.x,uRes.y)+.5).rgb;
  // the soft lights sit round the first RODI and scroll away with it
  vec2 z=(f-vec2(.5*uRes.x,uMid.y+.08*uRes.y))/max(uRes.x/1200.,uRes.y/800.)/vec2(1200.,800.)+.5, m=smoothstep(vec2(0.),vec2(.06),z)*smoothstep(vec2(0.),vec2(.06),1.-z);
  vec4 k=texture(uLights,z)*uLit*m.x*m.y; b=b*(1.-k.a)+k.rgb;
  vec2 q=uvOf(bannerOf(f));
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 w=textureGrad(uWord,q,vec2(.6/uScale/1200.,0.),vec2(0.,.6/uScale/400.)); b=b*(1.-w.a)+w.rgb;}
  return b;
}
float sd(vec2 f){
  if(uBox.z>0.){float r=min(uBox.z,uBox.w); vec2 q=abs(f-uBox.xy)-uBox.zw+r; return (min(max(q.x,q.y),0.)+length(max(q,0.))-r)/uUnit;}
  vec2 p=bannerOf(f)-uBird, q=clamp(p,vec2(1.),vec2(1199.,399.)); return texture(uSdf,uvOf(q)).r+length(p-q);
}
vec3 shade(vec2 f){
  float d=sd(f), e=1.2*uUnit;
  vec2 g=vec2(sd(f+vec2(e,0.))-sd(f-vec2(e,0.)),sd(f+vec2(0.,e))-sd(f-vec2(0.,e))), n=g/max(length(g),1e-4);
  vec3 col=scene(f);
  float sh=smoothstep(20.,-4.,sd(f+(uLight*7.-vec2(0.,3.))*uUnit)); col*=1.-.17*sh*vec3(1.,1.,.72);
  float a=uBox.z>0.?1.:smoothstep(.6/uUnit,-.6/uUnit,d);
  if(a>0.){
    float t=clamp(-d/BEZEL,0.,1.), m=pow(1.-t,2.2); vec2 v=-n*m*BEND*uUnit;
    vec3 r=vec3(scene(f+v*(1.-DISP)).r,scene(f+v).g,scene(f+v*(1.+DISP)).b);
    r=mix(vec3(dot(r,vec3(.213,.715,.072))),r,1.4); r=mix(r,vec3(1.),.12);
    r*=1.-.13*pow(1.-clamp(-d/16.,0.,1.),1.6)*vec3(1.,1.,.7);
    float k=dot(n,uLight), rim=smoothstep(3.1,.5,-d), edge=smoothstep(7.5,.0,-d);
    r+=rim*(.13+.85*pow(max(k,0.),1.5)+.6*pow(max(-k,0.),2.))+edge*.30*pow(max(k,0.),3.);
    col=mix(col,r,a);
  }
  return clamp(col,0.,1.);
}
void main(){
  vec2 f=vec2(gl_FragCoord.x,uHigh-gl_FragCoord.y)+uOff;
  float d=sd(f); vec3 col;
  if(d>34.) col=scene(f);
  else if(abs(d)<16.+1./uUnit) col=(shade(f+vec2(.125,.375))+shade(f+vec2(-.375,.125))+shade(f+vec2(.375,-.125))+shade(f+vec2(-.125,-.375)))*.25;
  else col=shade(f);
  o=vec4(col+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);
}`;
  // Exact distance to the eagle's outline, from its smooth-edged picture
  function edt(f, n, st, off, d, v, z) {
    v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let i = 0; i < n; i++) d[i] = f[off + i * st];
    let k = 0;
    for (let q = 1; q < n; q++) {
      let s;
      do { const r = v[k]; s = (d[q] - d[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; f[off + q * st] = d[r] + (q - r) * (q - r); }
  }
  const draw2d = (i, W, H) => { const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, W, H); return k; };
  function distance(img, W, H) {
    const A = draw2d(img, W, H).getContext('2d').getImageData(0, 0, W, H).data, N = W * H, I = new Float64Array(N), O = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const a = A[i * 4 + 3] / 255;
      O[i] = a >= 1 ? 0 : a <= 0 ? 1e12 : Math.max(0, .5 - a) ** 2;
      I[i] = a >= 1 ? 1e12 : a <= 0 ? 0 : Math.max(0, a - .5) ** 2;
    }
    const M = Math.max(W, H), d = new Float64Array(M), v = new Uint16Array(M), z = new Float64Array(M + 1);
    for (const f of [I, O]) { for (let i = 0; i < W; i++) edt(f, H, W, i, d, v, z); for (let j = 0; j < H; j++) edt(f, W, 1, j * W, d, v, z); }
    const r = new Float32Array(N), t = new Float32Array(N), G = [.028, .066, .124, .180, .204, .180, .124, .066, .028];
    for (let i = 0; i < N; i++) r[i] = (Math.sqrt(O[i]) - Math.sqrt(I[i])) * 1200 / W;
    // evens out the pixel steps, so light bends smoothly
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 0; for (let j = 0; j < 9; j++) q += G[j] * r[y * W + Math.min(W - 1, Math.max(0, x + j - 4))]; t[y * W + x] = q; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 0; for (let j = 0; j < 9; j++) q += G[j] * t[Math.min(H - 1, Math.max(0, y + j - 4)) * W + x]; r[y * W + x] = q; }
    return r;
  }

  const [back, word, lights, glass] = await Promise.all(['back', 'word', 'lights', 'glass'].map(load));
  const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(h); return h; };
  const P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (u, min, up) => {
    gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); up();
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  };
  const pic = (i, W, H) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, draw2d(i, W, H));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  tex(0, gl.LINEAR, () => pic(back, 1024, 1024));
  tex(1, gl.LINEAR_MIPMAP_LINEAR, () => { pic(word, 3600, 1200); gl.generateMipmap(gl.TEXTURE_2D); });
  tex(3, gl.LINEAR, () => pic(lights, 1800, 1200));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  tex(2, gl.LINEAR, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1800, 600, 0, gl.RED, gl.FLOAT, distance(glass, 1800, 600)));
  const U = Object.fromEntries(['uBack', 'uWord', 'uSdf', 'uLights', 'uRes', 'uLight', 'uBird', 'uMid', 'uOff', 'uBox', 'uScale', 'uUnit', 'uHigh', 'uLit'].map(n => [n, gl.getUniformLocation(P, n)]));
  gl.uniform1i(U.uBack, 0); gl.uniform1i(U.uWord, 1); gl.uniform1i(U.uSdf, 2); gl.uniform1i(U.uLights, 3);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let L = [-.6, -.8], T = [-.6, -.8], queued = 0, was = '', empty = false;
  // RODI is drawn at the top, and again at the end, where the eagle comes back and lands
  const spots = [...document.querySelectorAll('.logo')].map(el => ({ el, page: el.closest('.hero, .last') }));
  // Each button carries its own picture of the glass, so it stays with its words as the page scrolls
  const buttons = [...document.querySelectorAll('.button')].filter(el => !el.closest('.sheet')).map(el => {
    const k = document.createElement('canvas');
    k.setAttribute('aria-hidden', 'true');
    el.prepend(k);
    return { el, k, x: k.getContext('2d', { alpha: false }) };
  });
  function draw(ms) {
    queued = 0;
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    // as sharp as the screen, up to 4.2 million pixels
    const D = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4.2e6 / (w * h))));
    const W = Math.round(w * D), H = Math.round(h * D);
    const size = c.width !== W || c.height !== H;
    if (size) { c.width = W; c.height = H; }
    let turning = 0;
    for (const i of [0, 1]) { const by = T[i] - L[i]; turning += Math.abs(by); L[i] += by * .08; }
    const l = Math.hypot(...L) || 1, s = still.matches ? 0 : ms / 1000;
    const root = document.documentElement.style;
    root.setProperty('--lx', (L[0] / l).toFixed(3)); root.setProperty('--ly', (L[1] / l).toFixed(3));
    // the RODI nearest the screen, how wide its box is (RODI is 748 of the banner's 1200 units), and how far its page has moved
    const at = spots.map(p => ({ r: p.el.getBoundingClientRect(), far: p.page.getBoundingClientRect().top, first: p === spots[0] }))
      .sort((a, b) => Math.abs(a.far) - Math.abs(b.far))[0];
    const scale = at.r.width / 748, mid = at.r.top + at.r.height / 2, seen = mid > -h * .75 && mid < h * 1.4;
    // the buttons change when the page or the light moves; the eagle moves all the time
    const now = [w, h, D, scrollY, document.body.scrollHeight].join(), moved = now !== was, relight = moved || turning > .002;
    was = now;
    gl.uniform2f(U.uRes, W, H);
    gl.uniform2f(U.uLight, L[0] / l, L[1] / l);
    gl.uniform2f(U.uMid, W / 2, (at.r.top + at.r.height / 2) * D);
    gl.uniform1f(U.uLit, at.first ? 1 : 0);
    gl.uniform1f(U.uScale, scale * D);

    let bx = 0, by = 0;
    gl.disable(gl.SCISSOR_TEST);
    gl.uniform1f(U.uUnit, D);
    if (relight) for (const { el, k, x } of buttons) {
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > h) continue;
      const bw = Math.ceil(r.width * D), bh = Math.ceil(r.height * D);
      if (bw > W || bh > H) continue;
      if (k.width !== bw || k.height !== bh) { k.width = bw; k.height = bh; }
      gl.viewport(0, 0, bw, bh);
      gl.uniform1f(U.uHigh, bh);
      gl.uniform2f(U.uOff, r.left * D, r.top * D);
      gl.uniform4f(U.uBox, (r.left + r.width / 2) * D, (r.top + r.height / 2) * D, r.width / 2 * D, r.height / 2 * D);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      x.drawImage(c, 0, H - bh, bw, bh, 0, 0, bw, bh);
      bx = Math.max(bx, bw); by = Math.max(by, bh);
    }

    gl.viewport(0, 0, W, H);
    gl.uniform1f(U.uHigh, H);
    gl.uniform2f(U.uOff, 0, 0);
    gl.uniform4f(U.uBox, 0, 0, 0, 0);
    gl.uniform1f(U.uUnit, scale * D);
    // the eagle drifts, lifts off the letters as you scroll away, and flies in from above to land on the last ones
    const lift = still.matches ? 0 : at.first ? Math.max(0, -at.far) * .35 : Math.max(0, at.far) * 1.7;
    gl.uniform2f(U.uBird, 12 * Math.sin(s * .45), 5 * Math.sin(s * .8) - lift / scale);
    // where to draw: everything after a move, else the eagle's place and the corner the buttons were made in
    const part = (x, y, a, b) => { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b)); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    if (seen ? moved : !empty || size) { gl.drawArrays(gl.TRIANGLES, 0, 3); empty = !seen; }
    else {
      if (bx) part(0, 0, bx, by);
      if (seen) { const hw = 440 * scale * D, hh = 230 * scale * D, y = H - (mid - lift) * D; part(W / 2 - hw, y - hh, hw * 2, hh * 2); }
    }
    if (!still.matches && (seen || turning > .002)) next();
  }
  const next = () => { queued ||= requestAnimationFrame(draw); };
  document.addEventListener('visibilitychange', next);
  addEventListener('pointermove', e => { const x = e.clientX - innerWidth / 2, y = e.clientY - innerHeight * .4, r = Math.hypot(x, y); if (r > 8) T = [x / r, y / r]; if (!still.matches) next(); });
  addEventListener('scroll', next, { passive: true });
  addEventListener('resize', next);
  new ResizeObserver(next).observe(document.body);
  document.documentElement.classList.add('glass');
  draw(0);
})().catch(() => {});
