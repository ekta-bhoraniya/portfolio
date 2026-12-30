/*
 * Footer block game. Plays itself (a small bot picks where each piece goes);
 * click the board or press Space to take over. Rows the visitor clears light
 * up the letters of "SAY HI"; all five unlock the email button.
 */
const COLS = 16;
const ROWS = 10;
const AUTO_STEP = 85;   // ms per bot move
const GRAVITY = 550;    // ms per row while playing
const IDLE = 15000;     // ms without input before the bot takes back over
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
const rotate = (m: M): M => m[0].map((_, c) => m.map((row) => row[c]).reverse());
const empty = (): Grid => Array.from({ length: ROWS }, () => Array(COLS).fill(0));

function collides(g: Grid, m: M, x: number, y: number) {
  for (let r = 0; r < m.length; r++)
    for (let c = 0; c < m[r].length; c++) {
      if (!m[r][c]) continue;
      const gx = x + c, gy = y + r;
      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
      if (gy >= 0 && g[gy][gx]) return true;
    }
  return false;
}

/** Bot: try every rotation and column, keep the flattest result. */
function plan(g: Grid, m: M) {
  let best = { rot: 0, x: 0, score: -Infinity };
  let shape = m;
  for (let rot = 0; rot < 4; rot++, shape = rotate(shape)) {
    for (let x = 0; x <= COLS - shape[0].length; x++) {
      if (collides(g, shape, x, 0)) continue;
      let y = 0;
      while (!collides(g, shape, x, y + 1)) y++;
      const t = g.map((row) => row.slice());
      shape.forEach((row, r) => row.forEach((v, c) => { if (v) t[y + r][x + c] = 1; }));
      const kept = t.filter((row) => row.some((v) => !v));
      const lines = ROWS - kept.length;
      const full = [...Array(lines).fill(0).map(() => Array(COLS).fill(0)), ...kept];
      let height = 0, holes = 0, bump = 0, prev = -1;
      for (let c = 0; c < COLS; c++) {
        let top = ROWS;
        for (let r = 0; r < ROWS; r++) if (full[r][c]) { top = r; break; }
        const h = ROWS - top;
        height += h;
        for (let r = top + 1; r < ROWS; r++) if (!full[r][c]) holes++;
        if (prev >= 0) bump += Math.abs(h - prev);
        prev = h;
      }
      const score = -0.51 * height + 0.76 * lines - 0.36 * holes - 0.18 * bump + Math.random() * 0.05;
      if (score > best.score) best = { rot, x, score };
    }
  }
  return best;
}

export function createBlocks(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('.blocks__board')!;
  const ctx = canvas.getContext('2d')!;
  const letters = [...root.querySelectorAll<HTMLElement>('.blocks__letter')];
  const hint = root.querySelector<HTMLElement>('.blocks__hint')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let grid = empty();
  let piece = { m: SHAPES[0], x: 0, y: 0 };
  let target = { rot: 0, x: 0 };
  let mode: 'auto' | 'play' = 'auto';
  let cleared = 0;
  let followHover = () => {};
  let acc = 0, last = 0, lastInput = 0, visible = false, raf = 0;

  const setMode = (m: typeof mode) => {
    mode = m;
    root.classList.toggle('is-playing', m === 'play');
    hint.textContent = m === 'play'
      ? 'Move the mouse to aim · click to rotate · double-click to drop · Esc stop'
      : 'Click the board or press Space to play';
    if (m === 'auto') target = plan(grid, piece.m);
    lastInput = performance.now();
  };

  const spawn = () => {
    const m = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    piece = { m, x: Math.floor((COLS - m[0].length) / 2), y: -m.length + 1 };
    if (collides(grid, m, piece.x, piece.y)) grid = empty(); // board full: start over
    if (mode === 'auto') target = plan(grid, m);
    else followHover();
  };

  const lock = () => {
    const v = mode === 'play' ? 2 : 1;
    piece.m.forEach((row, r) => row.forEach((on, c) => {
      if (on && piece.y + r >= 0) grid[piece.y + r][piece.x + c] = v;
    }));
    if (piece.y < 0) { grid = empty(); spawn(); return; }
    const kept = grid.filter((row) => row.some((c) => !c));
    const n = ROWS - kept.length;
    grid = [...Array.from({ length: n }, () => Array(COLS).fill(0)), ...kept];
    if (n && mode === 'play' && cleared < letters.length) {
      cleared = Math.min(letters.length, cleared + n);
      letters.forEach((l, i) => l.classList.toggle('is-on', i < cleared));
      if (cleared === letters.length) root.classList.add('is-unlocked');
    }
    spawn();
  };

  const tryMove = (dx: number, dy: number, m = piece.m) => {
    if (collides(grid, m, piece.x + dx, piece.y + dy)) return false;
    piece = { m, x: piece.x + dx, y: piece.y + dy };
    return true;
  };
  const tryRotate = () => {
    const m = rotate(piece.m);
    // nudge sideways if rotating into a wall
    return [0, -1, 1, -2, 2].some((k) => tryMove(k, 0, m));
  };

  const autoStep = () => {
    if (target.rot > 0) { target.rot--; if (!tryRotate()) target.rot = 0; return; }
    if (piece.x !== target.x && tryMove(Math.sign(target.x - piece.x), 0)) return;
    if (!tryMove(0, 1)) lock();
  };

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(canvas.width / COLS, 0, 0, canvas.height / ROWS, 0, 0); // 1 unit = 1 cell
    ctx.clearRect(0, 0, COLS, ROWS);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ctx.fillRect(c + 0.45, r + 0.45, 0.1, 0.1);
    const cell = (c: number, r: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(c + 0.06, r + 0.06, 0.88, 0.88); };
    grid.forEach((row, r) => row.forEach((v, c) => v && cell(c, r, v === 2 ? '#fda91b' : '#ffffff')));
    if (mode === 'play') { // ghost: where the piece lands
      let gy = piece.y;
      while (!collides(grid, piece.m, piece.x, gy + 1)) gy++;
      piece.m.forEach((row, r) => row.forEach((on, c) => on && gy + r >= 0 && cell(piece.x + c, gy + r, 'rgba(255,255,255,0.15)')));
    }
    const color = mode === 'play' ? '#fda91b' : '#ffffff';
    piece.m.forEach((row, r) => row.forEach((on, c) => on && piece.y + r >= 0 && cell(piece.x + c, piece.y + r, color)));
  };

  const frame = (t: number) => {
    raf = 0;
    if (!visible) return;
    acc += Math.min(t - (last || t), 250);
    last = t;
    if (mode === 'play' && t - lastInput > IDLE) setMode('auto');
    const step = mode === 'play' ? GRAVITY : AUTO_STEP;
    while (acc >= step) {
      acc -= step;
      if (mode === 'play') { if (!tryMove(0, 1)) lock(); } else if (!reduced) autoStep();
    }
    draw();
    raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };

  addEventListener('keydown', (e) => {
    if (mode === 'auto') {
      if (e.code === 'Space' && visible) { e.preventDefault(); setMode('play'); }
      return;
    }
    const keys: Record<string, () => unknown> = {
      ArrowLeft: () => tryMove(-1, 0),
      ArrowRight: () => tryMove(1, 0),
      ArrowUp: tryRotate,
      ArrowDown: () => tryMove(0, 1) || lock(),
      Space: () => { while (tryMove(0, 1)); lock(); },
      Escape: () => setMode('auto'),
    };
    const fn = keys[e.code];
    if (!fn) return;
    e.preventDefault();
    lastInput = performance.now();
    fn();
    draw();
  });

  // Mouse: click starts playing; then the piece follows the pointer's column
  // (the ghost shows where it will land), a click rotates it, a double click drops it.
  // Touch has no hover: a tap moves the piece to that column, a tap on the piece rotates it.
  let hoverCol = -1;
  const colAt = (e: PointerEvent) =>
    Math.floor(((e.clientX - canvas.getBoundingClientRect().left) / canvas.clientWidth) * COLS);
  const slideTo = (col: number) => {
    const w = piece.m[0].length;
    const to = Math.max(0, Math.min(COLS - w, col - Math.floor(w / 2)));
    while (piece.x !== to && tryMove(Math.sign(to - piece.x), 0)); // stops early if a block is in the way
  };
  followHover = () => { if (mode === 'play' && hoverCol >= 0) slideTo(hoverCol); };

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || mode !== 'play') return;
    hoverCol = colAt(e);
    lastInput = performance.now();
    slideTo(hoverCol);
    draw();
  });
  canvas.addEventListener('pointerleave', () => { hoverCol = -1; });
  // A click waits DOUBLE ms to see whether a second one follows: one click
  // rotates, two drop. Nothing changes until we know which it was.
  const DOUBLE = 250;
  let pending = 0, startedAt = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (mode === 'auto') { // first click only starts the game
      setMode('play');
      startedAt = e.timeStamp;
      hoverCol = colAt(e);
      followHover();
      draw();
      return;
    }
    if (e.timeStamp - startedAt < 400) return; // the rest of the click that started it
    lastInput = performance.now();
    const col = colAt(e);
    if (e.pointerType === 'touch') {
      if (col >= piece.x && col < piece.x + piece.m[0].length) tryRotate(); else slideTo(col);
    } else if (pending) { // second click in time: drop
      clearTimeout(pending);
      pending = 0;
      slideTo(col);
      while (tryMove(0, 1));
      lock();
    } else {
      pending = window.setTimeout(() => {
        pending = 0;
        if (mode !== 'play') return;
        tryRotate();
        followHover(); // keep it under the pointer after the shape changes
        draw();
      }, DOUBLE);
    }
    draw();
  });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible && mode === 'play') setMode('auto');
    start();
  }, { threshold: 0.4 }).observe(canvas);
  addEventListener('resize', draw);

  spawn();
  setMode('auto');
  if (reduced) { // a still, half-built stack; the bot doesn't move
    for (let i = 0; i < 14; i++) { const t = plan(grid, piece.m); for (let r = 0; r < t.rot; r++) piece.m = rotate(piece.m); piece.x = t.x; while (tryMove(0, 1)); lock(); }
  }
  draw();
}
