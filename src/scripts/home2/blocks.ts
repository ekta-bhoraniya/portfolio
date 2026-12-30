/*
 * Footer block game. The whole footer is the board: pieces fall from its top
 * edge, behind "Let's talk" and the links. A small bot plays until a visitor
 * clicks to take over (move the mouse to aim, click to rotate, double-click to
 * drop). When the stack comes within DANGER px of the links, a bomb drops and
 * blasts the board clear.
 */
const CELL = 64;        // design px per block
const DANGER = 100;     // px between the links and the highest allowed block
const AUTO_STEP = 70;   // ms per bot move
const GRAVITY = 500;    // ms per row while playing
const BOMB_STEP = 45;   // ms per row while the bomb falls
const BOMB_WAIT = 600;  // ms the bomb flashes at the top before it falls
const IDLE = 15000;     // ms without input before the bot takes back over
const DOUBLE = 250;     // ms to wait for a second click before rotating
const SUN = '#fda91b';
const SHAPES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
];

type Grid = number[][]; // 0 empty, 1 bot block, 2 visitor block
type M = number[][];
import { sfx, soundOn, setSound, unlockAudio } from './blockSounds';

const rotate = (m: M): M => m[0].map((_, c) => m.map((row) => row[c]).reverse());

export function createBlocks(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('.blocks__board')!;
  const ctx = canvas.getContext('2d')!;
  const links = root.querySelector<HTMLElement>('.footer__links')!;
  const hint = root.querySelector<HTMLElement>('.blocks__hint')!;
  const soundBtn = root.querySelector<HTMLButtonElement>('.blocks__sound')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // board geometry (CSS px), recomputed on resize
  let cols = 0, rows = 0, cell = 0, offX = 0, offY = 0, danger = 0;
  const empty = (): Grid => Array.from({ length: rows }, () => Array(cols).fill(0));
  let grid: Grid = [];

  const collides = (m: M, x: number, y: number) => {
    for (let r = 0; r < m.length; r++)
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const gx = x + c, gy = y + r;
        if (gx < 0 || gx >= cols || gy >= rows) return true;
        if (gy >= 0 && grid[gy][gx]) return true;
      }
    return false;
  };

  /** Bot: try every rotation and column, keep the flattest result. */
  const plan = (m: M) => {
    let best = { rot: 0, x: 0, score: -Infinity };
    let shape = m;
    for (let rot = 0; rot < 4; rot++, shape = rotate(shape)) {
      for (let x = 0; x <= cols - shape[0].length; x++) {
        if (collides(shape, x, 0)) continue;
        let y = 0;
        while (!collides(shape, x, y + 1)) y++;
        const t = grid.map((row) => row.slice());
        shape.forEach((row, r) => row.forEach((v, c) => { if (v) t[y + r][x + c] = 1; }));
        const kept = t.filter((row) => row.some((v) => !v));
        const lines = rows - kept.length;
        const full = [...Array.from({ length: lines }, () => Array(cols).fill(0)), ...kept];
        let height = 0, holes = 0, bump = 0, prev = -1;
        for (let c = 0; c < cols; c++) {
          let top = rows;
          for (let r = 0; r < rows; r++) if (full[r][c]) { top = r; break; }
          const h = rows - top;
          height += h;
          for (let r = top + 1; r < rows; r++) if (!full[r][c]) holes++;
          if (prev >= 0) bump += Math.abs(h - prev);
          prev = h;
        }
        const score = -0.51 * height + 0.76 * lines - 0.36 * holes - 0.18 * bump + Math.random() * 0.05;
        if (score > best.score) best = { rot, x, score };
      }
    }
    return best;
  };

  let piece = { m: SHAPES[0], x: 0, y: 0 };
  let target = { rot: 0, x: 0 };
  let mode: 'auto' | 'play' = 'auto';
  let bomb: { x: number; y: number; wait: number; loud: boolean } | null = null;
  let sparks: { x: number; y: number; vx: number; vy: number; color: string }[] = [];
  let sparkT = 0;
  let hoverCol = -1;
  const loud = (fn: () => unknown) => { fn(); return true; }; // bot and visitor both make sound
  let acc = 0, last = 0, lastInput = 0, visible = false, raf = 0;

  function tryMove(dx: number, dy: number, m = piece.m) {
    if (collides(m, piece.x + dx, piece.y + dy)) return false;
    piece = { m, x: piece.x + dx, y: piece.y + dy };
    return true;
  }
  const tryRotate = () => [0, -1, 1, -2, 2].some((k) => tryMove(k, 0, rotate(piece.m))); // nudge off walls
  const slideTo = (col: number) => {
    const w = piece.m[0].length;
    const to = Math.max(0, Math.min(cols - w, col - Math.floor(w / 2)));
    const from = piece.x;
    while (piece.x !== to && tryMove(Math.sign(to - piece.x), 0)); // stops early if a block is in the way
    if (piece.x !== from) loud(sfx.move);
  };
  const spin = () => { if (tryRotate()) loud(sfx.rotate); };
  const hardDrop = () => { while (tryMove(0, 1)); loud(sfx.drop); lock(true); };

  const setMode = (m: typeof mode) => {
    if (m === 'play' && mode !== 'play') { unlockAudio(); setTimeout(sfx.start); }
    mode = m;
    root.classList.toggle('is-playing', m === 'play');
    hint.textContent = m === 'play'
      ? 'Move to aim · click to rotate · double-click to drop · Esc to stop'
      : 'Click anywhere to play';
    if (m === 'auto' && cols) target = plan(piece.m);
    lastInput = performance.now();
  };

  const spawn = () => {
    const m = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    piece = { m, x: Math.floor((cols - m[0].length) / 2), y: -m.length };
    if (mode === 'auto') target = plan(m);
    else if (hoverCol >= 0) slideTo(hoverCol);
  };

  /** Highest occupied row, or rows if the board is empty. */
  const stackTop = () => { for (let r = 0; r < rows; r++) if (grid[r].some(Boolean)) return r; return rows; };

  const lock = (dropped = false) => {
    if (!dropped) loud(sfx.land);
    const v = mode === 'play' ? 2 : 1;
    piece.m.forEach((row, r) => row.forEach((on, c) => {
      if (on && piece.y + r >= 0) grid[piece.y + r][piece.x + c] = v;
    }));
    const kept = grid.filter((row) => row.some((c) => !c));
    const n = rows - kept.length;
    grid = [...Array.from({ length: n }, () => Array(cols).fill(0)), ...kept];
    if (n) loud(() => sfx.clear(n));
    if (stackTop() < danger || piece.y < 0) {
      // too close to the links: drop a bomb on the highest column
      let col = 0, best = rows;
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (grid[r][c]) { if (r < best) { best = r; col = c; } break; }
      bomb = { x: col, y: 0, wait: BOMB_WAIT, loud: true };
      if (bomb.loud) sfx.fuse();
      return;
    }
    spawn();
  };

  const explode = () => {
    if (bomb!.loud) sfx.boom();
    const bx = bomb!.x + 0.5, by = bomb!.y + 0.5;
    sparks = [];
    grid.forEach((row, r) => row.forEach((v, c) => {
      if (!v) return;
      const dx = c + 0.5 - bx, dy = r + 0.5 - by, d = Math.hypot(dx, dy) || 1;
      const speed = 0.4 + Math.random() * 0.5;
      sparks.push({ x: c, y: r, vx: (dx / d) * speed, vy: (dy / d) * speed - 0.3, color: v === 2 ? SUN : '#fff' });
    }));
    sparks.push({ x: bomb!.x, y: bomb!.y, vx: 0, vy: -0.4, color: SUN });
    sparkT = 0;
    grid = empty();
    bomb = null;
    spawn();
  };

  const autoStep = () => {
    if (target.rot > 0) { target.rot--; if (tryRotate()) sfx.rotate(); else target.rot = 0; return; }
    if (piece.x !== target.x && tryMove(Math.sign(target.x - piece.x), 0)) return;
    if (!tryMove(0, 1)) lock();
  };

  const draw = () => {
    const dpr = canvas.width / (root.clientWidth || 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * cell, 0, 0, dpr * cell, dpr * offX, dpr * offY); // 1 unit = 1 cell
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; // faint dots across the board
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) ctx.fillRect(c + 0.47, r + 0.47, 0.06, 0.06);
    // blocks up among the text are see-through so it stays readable
    const box = (c: number, r: number, color: string, a = 1, solid = false) => {
      const high = r < danger && !solid; // up among the text: faint white, whatever its colour
      ctx.globalAlpha = a * (high ? 0.3 : 1);
      ctx.fillStyle = high ? '#fff' : color;
      ctx.fillRect(c + 0.05, r + 0.05, 0.9, 0.9);
    };
    grid.forEach((row, r) => row.forEach((v, c) => v && box(c, r, v === 2 ? SUN : '#fff')));
    if (bomb) {
      const on = Math.floor(performance.now() / 120) % 2 === 0;
      box(bomb.x, bomb.y, on ? SUN : '#fff', 1, true);
      ctx.fillStyle = '#1e00ff';
      ctx.fillRect(bomb.x + 0.35, bomb.y + 0.35, 0.3, 0.3); // the bomb's "eye"
    } else {
      if (mode === 'play') { // ghost: where the piece lands
        let gy = piece.y;
        while (!collides(piece.m, piece.x, gy + 1)) gy++;
        piece.m.forEach((row, r) => row.forEach((on, c) => on && box(piece.x + c, gy + r, '#fff', 0.18)));
      }
      const color = mode === 'play' ? SUN : '#fff';
      piece.m.forEach((row, r) => row.forEach((on, c) => on && box(piece.x + c, piece.y + r, color)));
    }
    sparks.forEach((s) => box(s.x, s.y, s.color, Math.max(0, 1 - sparkT / 900)));
    ctx.globalAlpha = 1;
  };

  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight, dpr = devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cell = CELL * Math.min(innerWidth / 1440, innerHeight / 1024);
    const c = Math.max(6, Math.floor(w / cell)), r = Math.max(6, Math.floor(h / cell));
    offX = (w - c * cell) / 2;
    offY = h - r * cell; // board sits on the bottom edge
    const lb = links.getBoundingClientRect().bottom - root.getBoundingClientRect().top;
    danger = Math.max(1, Math.ceil((lb + DANGER - offY) / cell));
    if (c !== cols || r !== rows) { cols = c; rows = r; grid = empty(); bomb = null; spawn(); }
    draw();
  };

  const frame = (t: number) => {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(t - (last || t), 250);
    acc += dt;
    last = t;
    if (mode === 'play' && t - lastInput > IDLE) setMode('auto');
    if (sparks.length) {
      sparkT += dt;
      const k = dt / 16;
      sparks.forEach((s) => { s.x += s.vx * k; s.y += s.vy * k; s.vy += 0.03 * k; });
      if (sparkT > 900) sparks = [];
    }
    if (bomb && bomb.wait > 0) {
      bomb.wait -= dt;
      acc = 0;
      if (bomb.wait <= 0 && bomb.loud) { // starts to fall: whistle down to the stack
        let land = 0;
        while (land + 1 < rows && !grid[land + 1][bomb.x]) land++;
        sfx.fall(((land - bomb.y + 1) * BOMB_STEP) / 1000);
      }
    }
    const step = bomb ? BOMB_STEP : mode === 'play' ? GRAVITY : AUTO_STEP;
    while (acc >= step) {
      acc -= step;
      if (bomb) {
        if (bomb.wait > 0) break;
        const below = bomb.y + 1;
        if (below >= rows || (below >= 0 && grid[below][bomb.x])) { explode(); break; }
        bomb.y++;
      } else if (mode === 'play') { if (!tryMove(0, 1)) lock(); }
      else if (!reduced) autoStep();
    }
    draw();
    raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };

  // keyboard: Space starts; arrows/Space/Esc while playing
  addEventListener('keydown', (e) => {
    if (mode === 'auto') {
      if (e.code === 'Space' && visible) { e.preventDefault(); setMode('play'); }
      return;
    }
    const keys: Record<string, () => unknown> = {
      ArrowLeft: () => tryMove(-1, 0) && loud(sfx.move),
      ArrowRight: () => tryMove(1, 0) && loud(sfx.move),
      ArrowUp: spin,
      ArrowDown: () => tryMove(0, 1) || lock(),
      Space: hardDrop,
      Escape: () => setMode('auto'),
    };
    const fn = keys[e.code];
    if (!fn) return;
    e.preventDefault();
    if (bomb && e.code !== 'Escape') return;
    lastInput = performance.now();
    fn();
    draw();
  });

  // pointer: anywhere on the footer except the links
  const colAt = (e: PointerEvent) => Math.floor((e.clientX - root.getBoundingClientRect().left - offX) / cell);
  const onLink = (e: Event) => !!(e.target as Element).closest('a');
  let pending = 0, startedAt = 0;

  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || mode !== 'play' || bomb) return;
    hoverCol = colAt(e);
    lastInput = performance.now();
    slideTo(hoverCol);
    draw();
  });
  root.addEventListener('pointerleave', () => { hoverCol = -1; });
  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || onLink(e)) return;
    if (mode === 'auto') { // first click only starts the game
      setMode('play');
      startedAt = e.timeStamp;
      hoverCol = colAt(e);
      if (!bomb) slideTo(hoverCol);
      draw();
      return;
    }
    if (bomb || e.timeStamp - startedAt < 400) return;
    lastInput = performance.now();
    const col = colAt(e);
    if (e.pointerType === 'touch') { // no hover: tap a column to move, tap the piece to rotate
      if (col >= piece.x && col < piece.x + piece.m[0].length) spin(); else slideTo(col);
    } else if (pending) { // second click in time: drop
      clearTimeout(pending);
      pending = 0;
      slideTo(col);
      hardDrop();
    } else { // wait to be sure it isn't a double click, then rotate
      pending = window.setTimeout(() => {
        pending = 0;
        if (mode !== 'play' || bomb) return;
        spin();
        if (hoverCol >= 0) slideTo(hoverCol);
        draw();
      }, DOUBLE);
    }
    draw();
  });

  const showSound = () => { soundBtn.title = soundOn ? 'Sound on' : 'Sound off'; soundBtn.setAttribute('aria-pressed', String(soundOn)); };
  soundBtn.addEventListener('pointerdown', (e) => e.stopPropagation()); // don't start the game
  soundBtn.addEventListener('click', () => { setSound(!soundOn); unlockAudio(); if (soundOn) sfx.rotate(); showSound(); });
  showSound();

  // browsers only allow sound after the visitor interacts with the page, so the
  // bot is heard from their first click or keypress anywhere
  addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
  addEventListener('keydown', unlockAudio, { once: true, capture: true });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible && mode === 'play') setMode('auto');
    start();
  }, { threshold: 0.4 }).observe(root);
  addEventListener('resize', resize);

  resize();
  setMode('auto');
  if (reduced) { // a still, low stack; the bot doesn't move
    for (let i = 0; i < 12; i++) { const t = plan(piece.m); for (let r = 0; r < t.rot; r++) piece.m = rotate(piece.m); piece.x = t.x; while (tryMove(0, 1)); lock(); }
    draw();
  }
}
