/**
 * PRODUCT BUILDER scroll scene, played on the pinned burn stage.
 *
 *  A  (scroll)  The photo scrolls up and away; PRODUCT / BUILDER slide together
 *               into a centred stack.
 *  B  (scroll)  The stack turns out to be built from rows of small text —
 *               FRONTEND ENGINEER, PRODUCT MANAGER, PRODUCT DESIGNER, growing in
 *               that order — and the camera dives into the I of BUILDER until
 *               only the grey rows on black are left.
 *  C  (timed)   The rows drop away and PRODUCT DESIGNER, PRODUCT MANAGER and
 *               FRONTEND ENGINEER fall, 0.5 s apart, onto PRODUCT BUILDER in the
 *               bottom-right corner. The first landing turns the stage white.
 *  D  (timed)   ABOUT ME reveals on the left.
 */

const SVG = 'http://www.w3.org/2000/svg';
const ROWS = [
  { text: 'FRONTEND ENGINEER', size: 0.75 },
  { text: 'PRODUCT MANAGER', size: 0.87 },
  { text: 'PRODUCT DESIGNER', size: 1 },
];
const CAP = 0.71; // Mona Sans cap height, in em

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface Options {
  /** Called with false while the photo is leaving, so the lighter turns off. */
  onBurnActive?: (on: boolean) => void;
  /** Called when ABOUT ME should reveal (true) or hide again (false). */
  onAbout?: (on: boolean) => void;
}

export function createPbScene(track: HTMLElement, stage: HTMLElement, opts: Options = {}) {
  const frame = stage.querySelector<HTMLElement>('.hero-frame')!;
  const card = stage.querySelector<HTMLElement>('.hero-card')!;
  const socials = stage.querySelector<HTMLElement>('.socials');
  const words = [
    stage.querySelector<HTMLElement>('.title-left')!,
    stage.querySelector<HTMLElement>('.title-right')!,
  ];
  const fall = stage.querySelector<HTMLElement>('.pb-fall')!;
  const lines = {
    pd: fall.querySelector<HTMLElement>('.pb-pd')!,
    pm: fall.querySelector<HTMLElement>('.pb-pm')!,
    fe: fall.querySelector<HTMLElement>('.pb-fe')!,
    pb: fall.querySelector<HTMLElement>('.pb-pb')!,
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Zoom layer: the stacked words as SVG, filled with rows of text ----
  const svg = document.createElementNS(SVG, 'svg');
  svg.classList.add('pb-zoom');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('preserveAspectRatio', 'none');
  stage.insertBefore(svg, fall);

  // Layout, measured once per size.
  let W = 0, H = 0;
  let s = 1; // scale of the stacked words
  let from: { x: number; y: number; w: number; h: number }[] = [];
  let to: { x: number; y: number }[] = [];
  let focus = { x: 0, y: 0 };
  let zMax = 30;
  let frameShift = 0;
  let rows: Element | null = null; // the text rows inside the letters

  const el = (tag: string, attrs: Record<string, string | number>, parent?: Element) => {
    const n = document.createElementNS(SVG, tag);
    for (const k in attrs) n.setAttribute(k, String(attrs[k]));
    parent?.appendChild(n);
    return n;
  };

  const fontMetrics = (fs: number) => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.font = `900 ${fs}px "Mona Sans Variable"`;
    const m = ctx.measureText('PRODUCT');
    const asc = m.fontBoundingBoxAscent || fs * 0.96;
    const desc = m.fontBoundingBoxDescent || fs * 0.24;
    return { asc, desc };
  };

  const measure = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    const sr = stage.getBoundingClientRect();
    for (const w of words) w.style.transform = '';
    from = words.map((w) => {
      const r = w.getBoundingClientRect();
      return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height };
    });
    const fr = frame.getBoundingClientRect();
    frameShift = fr.bottom - sr.top + 40;

    // Stacked block: as large as fits comfortably, centred.
    const lh = from[0].h;
    const maxW = Math.max(from[0].w, from[1].w);
    s = Math.min((0.6 * W) / maxW, (0.5 * H) / (2 * lh));
    const top = H / 2 - lh * s;
    to = from.map((f, i) => ({ x: W / 2 - (f.w * s) / 2, y: top + i * lh * s }));

    // Rebuild the SVG at the stacked size, in stage pixels.
    const cs = getComputedStyle(words[0]);
    const fs = parseFloat(cs.fontSize);
    const fsS = fs * s;
    const ls = (parseFloat(cs.letterSpacing) || 0) * s;
    const { asc, desc } = fontMetrics(fs);
    const base = (lh - (asc + desc)) / 2 + asc; // baseline inside the line box
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.replaceChildren();
    const defs = el('defs', {}, svg);
    const font = {
      'font-family': '"Mona Sans Variable", system-ui, sans-serif',
      'font-weight': 900,
      'font-stretch': '75%',
      'letter-spacing': ls,
    };
    const clip = el('clipPath', { id: 'pb-clip' }, defs);
    const texts = words.map((w, i) =>
      el('text', { x: to[i].x, y: to[i].y + base * s, 'font-size': fsS, ...font }, clip),
    );
    texts.forEach((t, i) => (t.textContent = words[i].textContent!.trim().toUpperCase()));
    // A visible copy only for measuring glyphs.
    const probe = el('text', { x: to[1].x, y: to[1].y + base * s, 'font-size': fsS, fill: 'none', ...font }, svg);
    probe.textContent = texts[1].textContent;

    // Dive into the I of BUILDER: its stem centre, mid cap height.
    const baseline = to[1].y + base * s;
    let stemW = fsS * 0.17;
    try {
      const ix = (probe.textContent ?? '').indexOf('I');
      const ext = (probe as SVGTextElement).getExtentOfChar(ix);
      focus = { x: ext.x + (ext.width - ls) / 2, y: baseline - (CAP * fsS) / 2 };
      stemW = Math.max(stemW, (ext.width - ls) * 0.62);
    } catch {
      focus = { x: W / 2, y: baseline - (CAP * fsS) / 2 };
    }
    zMax = Math.max((W * 1.15) / stemW, (H * 1.3) / (CAP * fsS));

    // Rows: at full zoom PRODUCT DESIGNER reads at ~8.5% of the viewport height.
    const unit = (0.085 * H) / zMax;
    const x0 = Math.min(to[0].x, to[1].x) - 20;
    const tileW = Math.max(from[0].w, from[1].w) * s + 40;
    const tileH = ROWS.reduce((a, r) => a + r.size * unit * 0.92, 0);
    const pat = el('pattern', {
      id: 'pb-rows', patternUnits: 'userSpaceOnUse', x: x0, y: to[0].y, width: tileW, height: tileH,
    }, defs);
    el('rect', { width: tileW, height: tileH, fill: '#000' }, pat);
    rows = el('g', { fill: '#fff', 'fill-opacity': 0 }, pat);
    let y = 0;
    ROWS.forEach((r, i) => {
      const size = r.size * unit;
      y += size * 0.92;
      const t = el('text', {
        x: -size * (2 + i * 3.1), y: y - size * 0.1, 'font-size': size,
        ...font, 'letter-spacing': size * 0.01,
      }, rows);
      const reps = Math.ceil(tileW / (r.text.length * 0.42 * size)) + 2;
      t.textContent = Array(reps).fill(r.text).join('  ');
    });
    const g = el('g', { 'clip-path': 'url(#pb-clip)' }, svg);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#pb-rows)' }, g);
    last = -1;
  };

  // ---- Phase C/D: the fall ----
  let fallen = false;
  let timers: number[] = [];
  let anims: Animation[] = [];

  const dropKeys = (dy: number, dx: number, tilt: number): Keyframe[] => [
    { transform: `translate(${dx}px, ${-dy}px) rotate(${tilt}deg)`, offset: 0, easing: 'cubic-bezier(.5,0,.9,.4)' },
    { transform: 'translate(0, 0) rotate(0deg) scaleY(1)', offset: 0.6, easing: 'cubic-bezier(.2,.7,.4,1)' },
    { transform: 'translate(0, 0) scaleY(0.9)', offset: 0.65, easing: 'cubic-bezier(.2,.7,.4,1)' },
    { transform: `translate(0, ${-dy * 0.045}px) rotate(${-tilt * 0.12}deg) scaleY(1.02)`, offset: 0.78, easing: 'cubic-bezier(.5,0,.9,.5)' },
    { transform: 'translate(0, 0) scaleY(0.97)', offset: 0.88, easing: 'ease-out' },
    { transform: `translate(0, ${-dy * 0.01}px)`, offset: 0.94, easing: 'ease-in' },
    { transform: 'none', offset: 1 },
  ];

  const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, reduced ? 0 : ms));

  const startFall = () => {
    fallen = true;
    stage.classList.add('is-dark', 'is-falling');
    // The rows of the zoomed view drop out of sight first.
    anims.push(svg.animate(
      [{ transform: 'none', opacity: 1 }, { transform: `translateY(${H * 1.1}px)`, opacity: 0 }],
      { duration: reduced ? 1 : 750, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' },
    ));
    // PRODUCT BUILDER rises into the corner as the floor the others land on.
    anims.push(lines.pb.animate(
      [{ transform: 'translateY(120%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: reduced ? 1 : 800, easing: 'cubic-bezier(.19,1,.22,1)', fill: 'backwards', delay: reduced ? 0 : 150 },
    ));
    const order = [lines.pd, lines.pm, lines.fe];
    order.forEach((ln, i) => {
      const r = ln.getBoundingClientRect();
      const dy = r.bottom + 40;
      const dx = -W * (0.1 - i * 0.025);
      const tilt = [-7, 5, -4][i];
      const delay = 500 + i * 500;
      const dur = 1150;
      anims.push(ln.animate(dropKeys(dy, dx, tilt), {
        duration: reduced ? 1 : dur, delay: reduced ? 0 : delay, fill: 'backwards',
      }));
      ln.classList.add('is-in');
      // The first one to touch down floods the stage with white.
      if (i === 0) later(delay + dur * 0.6, () => stage.classList.add('is-light'));
    });
    later(500 + 2 * 500 + 1150 * 0.9, () => {
      stage.classList.add('is-about');
      opts.onAbout?.(true);
    });
  };

  const resetFall = () => {
    fallen = false;
    timers.forEach(clearTimeout);
    timers = [];
    anims.forEach((a) => a.cancel());
    anims = [];
    for (const k in lines) lines[k as keyof typeof lines].classList.remove('is-in');
    stage.classList.remove('is-dark', 'is-light', 'is-falling', 'is-about');
    opts.onAbout?.(false);
  };

  // ---- Scroll-driven part ----
  let target = 0;
  let p = 0;
  let last = -1;

  const readScroll = () => {
    const r = track.getBoundingClientRect();
    const span = r.height - stage.clientHeight;
    target = span > 0 ? clamp(-r.top / span) : 0;
  };

  const render = () => {
    // A: frame leaves, words converge.
    const a = easeInOut(range(p, 0.0, 0.15));
    frame.style.transform = `translate(-50%, calc(-50% - ${(a * frameShift).toFixed(1)}px))`;
    frame.style.visibility = a >= 1 ? 'hidden' : '';
    if (socials) socials.style.opacity = String(1 - range(p, 0, 0.06));
    const sc = lerp(1, s, a);
    words.forEach((w, i) => {
      const f = from[i], t = to[i];
      w.style.transform = `translate(${(lerp(f.x, t.x, a) - f.x).toFixed(2)}px, ${(lerp(f.y, t.y, a) - f.y).toFixed(2)}px) scale(${sc.toFixed(4)})`;
    });

    // B: the textured copy fades in over the solid words, then the dive.
    const fade = range(p, 0.15, 0.2);
    card.style.opacity = fade < 1 ? '1' : '0'; // stays solid beneath until the copy is fully in
    svg.style.opacity = String(fade);
    // The rows surface slowly inside the black letters, up to white at 20%.
    rows?.setAttribute('fill-opacity', (0.2 * smooth(range(p, 0.17, 0.36))).toFixed(4));
    const zt = smooth(range(p, 0.2, 0.66));
    const z = Math.pow(zMax, zt);
    const m = smooth(clamp(zt / 0.55));
    const sx = lerp(focus.x, W / 2, m), sy = lerp(focus.y, H / 2, m);
    const vw = W / z, vh = H / z;
    svg.setAttribute('viewBox', `${(focus.x - sx / z).toFixed(3)} ${(focus.y - sy / z).toFixed(3)} ${vw.toFixed(3)} ${vh.toFixed(3)}`);

    opts.onBurnActive?.(p < 0.01);

    if (!fallen && p >= 0.7) startFall();
    else if (fallen && p < 0.66) resetFall();
  };

  const tick = () => {
    readScroll();
    const d = target - p;
    p = Math.abs(d) < 0.0004 ? target : p + d * (reduced ? 1 : 0.14);
    if (p !== last) {
      render();
      last = p;
    }
    requestAnimationFrame(tick);
  };

  const start = () => {
    measure();
    readScroll();
    p = target;
    render();
    requestAnimationFrame(tick);
  };

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const was = fallen;
      measure();
      render();
      if (was && fallen) stage.classList.add('is-dark');
    }, 120);
  });

  (document.fonts?.ready ?? Promise.resolve()).then(start);
}
