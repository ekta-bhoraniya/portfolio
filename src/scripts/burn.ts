/**
 * "Burn to reveal" photo stack.
 *
 * - Inside the section the cursor becomes a lighter. It is lit when a burn is
 *   possible and goes out after a burn until the cursor leaves the photo.
 * - Hover the photo for HOLD_MS → it catches fire where the ember touches it.
 * - A WebGL shader grows a ragged burn front outward from that point:
 *   scorched paper → glowing ember line → hole revealing the next photo below.
 * - When the burn finishes, the next photo becomes the burnable one. Loops forever.
 */

const HOLD_MS = 1500;
const BURN_MS = 4200;

const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main() { vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImg;
uniform sampler2D uScorch; // alpha = how long the flame has lingered here
uniform vec2 uOrigin;     // burn start, 0..1 (y down)
uniform float uProgress;  // 0..1
uniform float uAspect;    // width / height of canvas
uniform float uImgAspect; // width / height of image
uniform float uTime;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);

  // object-fit: cover
  vec2 tuv = uv - 0.5;
  if (uAspect > uImgAspect) tuv.y *= uImgAspect / uAspect; else tuv.x *= uAspect / uImgAspect;
  tuv += 0.5;
  vec4 col = texture2D(uImg, tuv);
  // Not burning: the photo is untouched.
  // Scorch marks left by the lighter flame: brown heat stain → black char → specks of ember.
  float sc = texture2D(uScorch, uv).a;
  if (sc > 0.002) {
    float grain = fbm(uv * 34.0 + 9.1);
    float s2 = clamp(sc * 1.25 + (grain - 0.5) * 0.45 * sc, 0.0, 1.0);
    col.rgb = mix(col.rgb, col.rgb * vec3(0.7, 0.47, 0.28), smoothstep(0.04, 0.35, s2) * 0.9);
    col.rgb = mix(col.rgb, vec3(0.07, 0.04, 0.03), smoothstep(0.35, 0.65, s2));
    float speck = step(0.62, noise(uv * 120.0)) * smoothstep(0.7, 0.95, s2);
    float glow = 0.6 + 0.4 * noise(uv * 60.0 + uTime * 5.0);
    col.rgb = mix(col.rgb, vec3(1.0, 0.45, 0.1), speck * glow * 0.85);
  }
  if (uProgress <= 0.0) { gl_FragColor = col; return; }

  // Distance from the ignition point, made ragged with noise.
  // Noise is measured relative to the ignition point so the fire starts exactly there.
  vec2 d = (uv - uOrigin) * vec2(uAspect, 1.0);
  float r = length(d);
  float n = fbm(uv * 5.0 + 3.7) * 0.55 + fbm(uv * 18.0) * 0.12;
  float nO = fbm(uOrigin * 5.0 + 3.7) * 0.55 + fbm(uOrigin * 18.0) * 0.12;
  // Scale (never offset) the distance by noise: 0 only at the ignition point,
  // so nothing can burn anywhere the front hasn't reached yet.
  float field = r * max(0.15, 1.0 + 1.1 * (n - nO));
  float front = uProgress * 2.2; // reaches past the farthest corner + noise

  float dist = field - front;       // < 0 : burned away
  if (dist < 0.0) discard;

  float flicker = 0.75 + 0.25 * noise(uv * 40.0 + uTime * 6.0);

  // Heat-browned paper ahead of the flame.
  float scorch = 1.0 - smoothstep(0.0, 0.16, dist);
  col.rgb = mix(col.rgb, col.rgb * vec3(0.78, 0.55, 0.32), scorch * 0.85);
  // Charred rim.
  float charr = 1.0 - smoothstep(0.0, 0.045, dist);
  col.rgb = mix(col.rgb, vec3(0.06, 0.03, 0.02), charr);
  // Glowing ember line at the very edge.
  float ember = 1.0 - smoothstep(0.0, 0.018, dist);
  vec3 hot = mix(vec3(1.0, 0.35, 0.05), vec3(1.0, 0.85, 0.35), ember * flicker);
  col.rgb = mix(col.rgb, hot, ember * flicker);

  gl_FragColor = vec4(col.rgb, col.a);
}`;

export function createBurn(section: HTMLElement, srcs: string[]) {
  const stack = section.querySelector<HTMLElement>('.burn-stack')!;
  const under = stack.querySelector<HTMLImageElement>('.burn-under')!;
  const canvas = stack.querySelector<HTMLCanvasElement>('.burn-canvas')!;
  const cursor = section.querySelector<HTMLElement>('.lighter-cursor')!;
  const fine = window.matchMedia('(pointer: fine)').matches;

  // ---- Images ----
  const imgs = srcs.map((src) => {
    const im = new Image();
    im.src = src;
    return im;
  });
  let top = 0; // index of the burnable photo
  under.src = srcs[1 % srcs.length];

  // ---- WebGL ----
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true, preserveDrawingBuffer: true })!;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (name: string) => gl.getUniformLocation(prog, name);
  const uOrigin = U('uOrigin'), uProgress = U('uProgress'), uAspect = U('uAspect');
  const uImgAspect = U('uImgAspect'), uTime = U('uTime');

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let texReady = false;
  // Scorch map: a small 2D canvas the flame paints into, uploaded on texture unit 1.
  const SW = 160, SH = 224;
  const scorch = document.createElement('canvas');
  scorch.width = SW;
  scorch.height = SH;
  const sctx = scorch.getContext('2d')!;
  const scorchTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, scorchTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uImg'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uScorch'), 1);
  let scorchDirty = true;
  const clearScorch = () => {
    sctx.clearRect(0, 0, SW, SH);
    scorchDirty = true;
  };
  /** Darken the area under the flame; longer lingering → deeper char, plus stray char dots. */
  const blot = (x: number, y: number, r: number, a: number) => {
    const g = sctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(0.5, `rgba(0,0,0,${a * 0.6})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g;
    sctx.beginPath();
    sctx.arc(x, y, r, 0, Math.PI * 2);
    sctx.fill();
  };
  const paintScorch = (u: number, v: number, dt: number) => {
    const x = u * SW, y = v * SH;
    blot(x, y, SW * (0.045 + Math.random() * 0.02), Math.min(0.6, dt * 1.44));
    // Small black dots spattered near the flame.
    if (Math.random() < dt * 5.4) {
      const ang = Math.random() * Math.PI * 2;
      const dist = SW * (0.03 + Math.random() * 0.07);
      blot(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, SW * (0.008 + Math.random() * 0.014), 0.9);
    }
    scorchDirty = true;
  };
  const uploadScorch = () => {
    if (!scorchDirty) return;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, scorchTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scorch);
    gl.activeTexture(gl.TEXTURE0);
    scorchDirty = false;
  };

  const loadTop = () => {
    const im = imgs[top];
    const upload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      texReady = true;
    };
    texReady = false;
    if (im.complete && im.naturalWidth) upload();
    else im.addEventListener('load', upload, { once: true });
  };
  loadTop();

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---- State ----
  let burning = false;
  let burnStart = 0;
  let origin = [0.5, 0.5];
  let holdStart = 0; // 0 = not holding
  let over = false;
  let needsReenter = false;
  let px = 0, py = 0;
  let active = true; // false while the scroll scene has taken over the stage

  const ignite = () => {
    const r = canvas.getBoundingClientRect();
    origin = [(px - r.left) / r.width, (py - r.top) / r.height];
    burning = true;
    burnStart = performance.now();
    holdStart = 0;
    section.classList.add('is-burning');
  };

  const finish = () => {
    burning = false;
    section.classList.remove('is-burning');
    top = (top + 1) % srcs.length;
    clearScorch(); // the new photo starts unmarked
    loadTop();
    under.src = srcs[(top + 1) % srcs.length];
    // Don't chain burns: the cursor has to leave the photo and come back.
    holdStart = 0;
    needsReenter = over;
  };

  const insideStack = (x: number, y: number) => {
    const r = stack.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  const onMove = (x: number, y: number) => {
    px = x;
    py = y;
    cursor.style.transform = `translate3d(${x}px,${y}px,0)`;
    const now = insideStack(x, y);
    if (!now) {
      holdStart = 0;
      needsReenter = false;
    } else if (!over && !burning && !needsReenter) holdStart = performance.now();
    over = now;
  };

  /** Turn the lighter off and on while the stage is used by the scroll scene. */
  const setActive = (on: boolean) => {
    if (on === active) return;
    active = on;
    if (!on) {
      section.classList.remove('has-lighter');
      over = false;
      holdStart = 0;
    }
  };

  section.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !active) return;
    if (fine) section.classList.add('has-lighter');
    onMove(e.clientX, e.clientY);
  });
  section.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && fine && active) section.classList.add('has-lighter');
  });
  section.addEventListener('pointerleave', () => {
    section.classList.remove('has-lighter');
    over = false;
    holdStart = 0;
  });
  // Touch: press and hold on the photo.
  section.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !active) return;
    px = e.clientX;
    py = e.clientY;
    over = insideStack(px, py);
    needsReenter = false;
    holdStart = over && !burning ? performance.now() : 0;
  });
  const release = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      over = false;
      holdStart = 0;
    }
  };
  section.addEventListener('pointerup', release);
  section.addEventListener('pointercancel', release);
  stack.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- Coverage probe ----
  // The same shader drawn into a tiny offscreen target; if no pixel is left,
  // the photo has fully burned away and the burn ends right then.
  const PW = 64, PH = 90;
  const probeTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, probeTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, PW, PH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  const probeFb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, probeFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, probeTex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const probePx = new Uint8Array(PW * PH * 4);
  const photoGone = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, probeFb);
    gl.viewport(0, 0, PW, PH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.readPixels(0, 0, PW, PH, gl.RGBA, gl.UNSIGNED_BYTE, probePx);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    for (let i = 3; i < probePx.length; i += 4) if (probePx[i] > 8) return false;
    return true;
  };

  // ---- Loop ----
  const t0 = performance.now();
  let frameNo = 0;
  let lastNow = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    // A lit flame over the photo leaves scorch marks where it lingers.
    if (over && !burning && !needsReenter) {
      const r = canvas.getBoundingClientRect();
      paintScorch((px - r.left) / r.width, (py - r.top) / r.height, dt);
    }
    // Hold-to-ignite progress makes the flame grow; the flame is out after a burn.
    const hold = holdStart && !burning ? Math.min(1, (now - holdStart) / HOLD_MS) : 0;
    cursor.style.setProperty('--heat', hold.toFixed(3));
    cursor.classList.toggle('is-off', needsReenter && !burning);
    if (hold >= 1) ignite();

    let prog = 0;
    let k = 0;
    if (burning) {
      k = Math.min(1, (now - burnStart) / BURN_MS);
      prog = k * k * (1.4 - 0.4 * k); // slow catch, then spreads
    }

    if (texReady) {
      const im = imgs[top];
      gl.uniform2f(uOrigin, origin[0], origin[1]);
      gl.uniform1f(uProgress, burning ? prog : 0);
      gl.uniform1f(uAspect, canvas.width / canvas.height);
      gl.uniform1f(uImgAspect, im.naturalWidth / im.naturalHeight);
      gl.uniform1f(uTime, (now - t0) / 1000);
      uploadScorch();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // End the burn the moment nothing of the photo is left on screen.
      frameNo++;
      if (burning && (k >= 1 || (k > 0.15 && frameNo % 2 === 0 && photoGone()))) finish();
    } else if (burning && k >= 1) finish();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return { setActive };
}
