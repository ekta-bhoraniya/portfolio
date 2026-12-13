import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Interactive 3D star for the hero.
 *
 * Interaction model
 * - Hover the star: "grab" cursor.
 * - Drag: the star follows the pointer, rotating about the axis perpendicular
 *   to the drag direction (right → spins right, up → tumbles up, diagonals too).
 * - Release: it completes exactly one turn in that direction (to the next full
 *   360°) and stops — no endless momentum.
 * - Idle: gentle up/down float.
 */

const TAU = Math.PI * 2;
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const RAD_PER_PX = 0.006; // drag sensitivity
const REST = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, -0.3, -0.12));

function starShape(r: number): THREE.Shape {
  // Four-pointed star with concave, curved sides (tips on the axes).
  const tips = [
    new THREE.Vector2(r, 0),
    new THREE.Vector2(0, r),
    new THREE.Vector2(-r, 0),
    new THREE.Vector2(0, -r),
  ];
  const s = new THREE.Shape();
  s.moveTo(tips[0].x, tips[0].y);
  for (let i = 0; i < 4; i++) {
    const a = tips[i];
    const b = tips[(i + 1) % 4];
    // Control points pulled toward the centre give the pinched waist.
    const c1 = a.clone().multiplyScalar(0.4).add(b.clone().multiplyScalar(0.1));
    const c2 = b.clone().multiplyScalar(0.4).add(a.clone().multiplyScalar(0.1));
    s.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, b.x, b.y);
  }
  return s;
}

function gradientTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 160, 512, 352);
  g.addColorStop(0.0, '#9fb6ff');
  g.addColorStop(0.28, '#2a3dff');
  g.addColorStop(0.5, '#0008e8');
  g.addColorStop(0.7, '#1f2bff');
  g.addColorStop(1.0, '#d3a6ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Deeper core.
  const r = ctx.createRadialGradient(256, 256, 0, 256, 256, 180);
  r.addColorStop(0, 'rgba(0,0,120,0.55)');
  r.addColorStop(1, 'rgba(0,0,120,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export interface StarOptions {
  /** Scroll progress 0 (hero) → 1 (about view). */
  getProgress?: () => number;
  /** Called every frame after the star is rendered. */
  afterRender?: () => void;
}

/** Where the star sits at the end of the scroll (fractions of the viewport). */
function slideTarget(w: number, h: number) {
  return w < 700
    ? { fx: 0.3, fy: 0.24, scale: 0.85, rz: -0.42 }
    : { fx: 0.17, fy: 0.35, scale: 1.4, rz: -0.42 };
}
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export function initStar(canvas: HTMLCanvasElement, opts: StarOptions = {}) {
  const host = canvas.parentElement as HTMLElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 4, 6);
  const rim = new THREE.DirectionalLight(0xc9a8ff, 2.5);
  rim.position.set(4, -3, -2);
  const cyan = new THREE.PointLight(0x4de0ff, 18, 20);
  cyan.position.set(-4, -2, 3);
  const pink = new THREE.PointLight(0xff5fc8, 14, 20);
  pink.position.set(3, 3, 3);
  scene.add(key, rim, cyan, pink);

  // ---- Geometry ----
  const R = 1.55;
  const depth = 0.5;
  const geo = new THREE.ExtrudeGeometry(starShape(R), {
    depth,
    curveSegments: 96,
    bevelEnabled: true,
    bevelThickness: 0.24,
    bevelSize: 0.14,
    bevelSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();

  // Front/back faces: vivid blue gradient. Cap UVs are raw x/y, map them to 0..1.
  const tex = gradientTexture();
  const span = R + 0.14;
  tex.repeat.set(1 / (2 * span), 1 / (2 * span));
  tex.offset.set(0.5, 0.5);
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    metalness: 0.15,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    iridescence: 0.35,
    envMapIntensity: 1.2,
  });

  // Sides + bevel: glassy, iridescent rim.
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0x5a70ff,
    metalness: 0.0,
    roughness: 0.04,
    transmission: 1,
    thickness: 0.8,
    ior: 1.6,
    attenuationColor: new THREE.Color(0x0a14c8),
    attenuationDistance: 0.35,
    dispersion: 6,
    iridescence: 1,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [100, 1200],
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    specularIntensity: 1,
    envMapIntensity: 2.2,
  });

  const star = new THREE.Mesh(geo, [faceMat, rimMat]);
  const floatGroup = new THREE.Group();
  const slideGroup = new THREE.Group(); // scroll-driven position / scale / tilt
  floatGroup.add(star);
  slideGroup.add(floatGroup);
  scene.add(slideGroup);
  star.quaternion.copy(REST);

  // ---- Rotation state ----
  // Displayed orientation = rotation(axis, angle) * base
  const base = REST.clone();
  const axis = new THREE.Vector3(0, 1, 0);
  let angle = 0;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let spin: { from: number; to: number; t0: number; dur: number } | null = null;

  const tmpQ = new THREE.Quaternion();
  const applyRotation = () => {
    tmpQ.setFromAxisAngle(axis, angle);
    star.quaternion.multiplyQuaternions(tmpQ, base);
  };
  const bake = () => {
    applyRotation();
    base.copy(star.quaternion);
    angle = 0;
    spin = null;
  };

  // ---- Picking ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitsStar = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return false;
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObject(star, false).length > 0;
  };

  const setCursor = (c: string) => {
    document.documentElement.style.cursor = c;
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !hitsStar(e.clientX, e.clientY)) return;
    e.preventDefault();
    if (spin || angle !== 0) bake(); // grabbing mid-spin: keep current pose
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    setCursor('grabbing');
  };

  const onMove = (e: PointerEvent) => {
    if (!dragging) {
      if (e.pointerType === 'mouse') setCursor(hitsStar(e.clientX, e.clientY) ? 'grab' : '');
      return;
    }
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const len = Math.hypot(dx, dy);
    if (len < 0.5) return;
    // Screen right → rotate about +Y; screen down → rotate about +X.
    axis.set(dy / len, dx / len, 0);
    // Express the screen-space axis in the (tilted) slide group's space.
    axis.applyAxisAngle(Z_AXIS, -slideGroup.rotation.z);
    angle = len * RAD_PER_PX;
  };

  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    setCursor(e.pointerType === 'mouse' && hitsStar(e.clientX, e.clientY) ? 'grab' : '');
    // Finish exactly one turn in the drag direction (next full 360°).
    const to = angle < 0.05 ? 0 : Math.max(TAU, Math.ceil(angle / TAU) * TAU);
    const remaining = to - angle;
    spin = { from: angle, to, t0: performance.now(), dur: 500 + 700 * (remaining / TAU) };
  };

  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  // Stop the page from scrolling when a touch starts on the star.
  host.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (t && hitsStar(t.clientX, t.clientY)) e.preventDefault();
    },
    { passive: false },
  );
  host.addEventListener('touchmove', (e) => dragging && e.preventDefault(), { passive: false });

  // ---- Sizing ----
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the star fitting on narrow screens.
    camera.position.z = w / h < 0.8 ? 11 / (w / h / 0.8) : 11;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  // ---- Loop ----
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    if (!reduceMotion) floatGroup.position.y = Math.sin(t * 1.1) * 0.13;

    if (spin) {
      const p = Math.min(1, (performance.now() - spin.t0) / spin.dur);
      angle = spin.from + (spin.to - spin.from) * easeOutCubic(p);
      if (p >= 1) {
        angle = 0; // a whole number of turns == no rotation
        spin = null;
      }
    } else if (!dragging && angle === 0 && base.angleTo(REST) > 1e-4) {
      // If a spin was interrupted, ease back to the resting pose.
      base.slerp(REST, 0.06);
    }

    // Scroll slide: centre → left, larger, tilted.
    const e = smoothstep(Math.min(1, Math.max(0, opts.getProgress?.() ?? 0)));
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * (w / h);
    const tgt = slideTarget(w, h);
    slideGroup.position.set((tgt.fx - 0.5) * visW * e, (0.5 - tgt.fy) * visH * e, 0);
    slideGroup.scale.setScalar(tgt.scale); // same size in hero and second view
    slideGroup.rotation.z = tgt.rz * e;

    applyRotation();
    renderer.render(scene, camera);
    opts.afterRender?.();
  });
}
