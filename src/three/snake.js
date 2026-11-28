/**
 * Procedural 3D snake (original design, no real species or brand).
 *
 * - Body: a tube swept along an animated CatmullRom spline. Geometry is built
 *   once with THREE.TubeGeometry (indices + UVs) and its vertex positions are
 *   rewritten every frame with a stable "world-up" frame, so the dorsal pattern
 *   never twists and the belly stays underneath.
 * - Skin: canvas-generated scale texture + matching bump map (no image files).
 * - Head: deformed sphere, glossy eyes with slit pupils, forked tongue that flicks.
 * - Motion: travelling lateral wave (slither), head follows the pointer,
 *   recoil() pulls the head back and raises it (used for the ABSTAIN state).
 * - prefers-reduced-motion: renders a single still pose, no loop, no pointer follow.
 * - Pauses when off-screen or tab hidden. dispose() frees all GPU resources.
 *
 * Usage:
 *   import { createSnake, recoil } from './three/snake.js';
 *   const snake = createSnake(containerEl, { variant: 'hero' | 'compact' });
 *   snake.recoil();       // or recoil() to trigger every live instance
 *   snake.dispose();
 */
import * as THREE from 'three';

const live = new Set();

/**
 * Phones and low-end machines: capped pixel ratio, no MSAA, fewer segments, simpler material,
 * 30 fps cap. Keeps the main thread free for the emergency UI.
 */
export function isLowPower() {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 8;
  const saveData = navigator.connection?.saveData === true;
  return !!(coarse || cores <= 4 || mem <= 4 || saveData);
}

/** Trigger recoil on every live snake instance (e.g. when ABSTAIN is shown). */
export function recoil() {
  live.forEach((s) => s.recoil());
}

const PALETTE = {
  dorsal: '#3b5d3a',
  dorsalDark: '#1a2c1d',
  band: '#0d1f16',
  accent: '#b8923a',
  belly: '#cfc79a',
};

/* ---------- textures ---------- */

function makeScaleTextures(anisotropy, k = 1) {
  // Drawn in 1024x512 units; k < 1 renders a smaller canvas (phones) with the same pattern.
  const W = 1024;
  const H = 512;
  const color = document.createElement('canvas');
  const bump = document.createElement('canvas');
  color.width = bump.width = Math.round(W * k);
  color.height = bump.height = Math.round(H * k);
  const c = color.getContext('2d');
  const b = bump.getContext('2d');
  c.scale(k, k);
  b.scale(k, k);

  // u (x) runs along the body, v (y) runs around it: y=0 top/dorsal, y=H/2 belly.
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, PALETTE.dorsalDark);
  g.addColorStop(0.18, PALETTE.dorsal);
  g.addColorStop(0.34, '#56704a');
  g.addColorStop(0.42, PALETTE.belly);
  g.addColorStop(0.58, PALETTE.belly);
  g.addColorStop(0.66, '#56704a');
  g.addColorStop(0.82, PALETTE.dorsal);
  g.addColorStop(1.0, PALETTE.dorsalDark);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  // Dorsal saddle blotches with a gold rim (tile-able: repeat count divides W).
  const blotches = 4;
  for (let i = 0; i < blotches; i++) {
    const x = (i + 0.5) * (W / blotches);
    for (const yc of [0, H]) {
      c.save();
      c.translate(x, yc);
      c.beginPath();
      c.ellipse(0, 0, W / blotches / 3.2, H * 0.2, 0, 0, Math.PI * 2);
      c.fillStyle = PALETTE.accent;
      c.globalAlpha = 0.55;
      c.fill();
      c.beginPath();
      c.ellipse(0, 0, W / blotches / 3.9, H * 0.17, 0, 0, Math.PI * 2);
      c.globalAlpha = 1;
      c.fillStyle = PALETTE.band;
      c.fill();
      c.restore();
    }
    // lateral spots
    for (const yc of [H * 0.3, H * 0.7]) {
      c.beginPath();
      c.ellipse(x + W / blotches / 2, yc, 16, 12, 0, 0, Math.PI * 2);
      c.fillStyle = PALETTE.band;
      c.globalAlpha = 0.7;
      c.fill();
      c.globalAlpha = 1;
    }
  }

  // Scales: staggered rows of rounded diamonds. Belly gets wide ventral plates.
  b.fillStyle = '#000';
  b.fillRect(0, 0, W, H);
  const sw = 32;
  const sh = 22;
  for (let row = -1; row * sh < H + sh; row++) {
    const y = row * sh;
    const isBelly = y > H * 0.4 && y < H * 0.6;
    const offset = row % 2 ? sw / 2 : 0;
    for (let col = -1; col * sw < W + sw; col++) {
      const x = col * sw + offset;
      if (isBelly) continue;
      // colour pass: soft edge darkening + highlight
      const rg = c.createRadialGradient(x, y - 3, 1, x, y, sw * 0.62);
      rg.addColorStop(0, 'rgba(255,255,230,0.10)');
      rg.addColorStop(0.65, 'rgba(0,0,0,0)');
      rg.addColorStop(1, 'rgba(0,0,0,0.38)');
      c.fillStyle = rg;
      diamond(c, x, y, sw * 0.56, sh * 0.72);
      c.fill();
      // bump pass
      const bg = b.createRadialGradient(x, y - 2, 1, x, y, sw * 0.55);
      bg.addColorStop(0, '#fff');
      bg.addColorStop(0.7, '#8a8a8a');
      bg.addColorStop(1, '#000');
      b.fillStyle = bg;
      diamond(b, x, y, sw * 0.52, sh * 0.68);
      b.fill();
    }
  }
  // ventral plates
  for (let x = 0; x < W; x += 24) {
    c.fillStyle = 'rgba(60,50,20,0.25)';
    c.fillRect(x, H * 0.4, 2, H * 0.2);
    const pg = b.createLinearGradient(x, 0, x + 24, 0);
    pg.addColorStop(0, '#222');
    pg.addColorStop(0.3, '#ddd');
    pg.addColorStop(1, '#555');
    b.fillStyle = pg;
    b.fillRect(x, H * 0.4, 24, H * 0.2);
  }

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bump);
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = anisotropy;
  }
  return { map, bumpMap };
}

function diamond(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.moveTo(x, y - ry);
  ctx.quadraticCurveTo(x + rx * 0.9, y - ry * 0.6, x + rx, y);
  ctx.quadraticCurveTo(x + rx * 0.7, y + ry, x, y + ry);
  ctx.quadraticCurveTo(x - rx * 0.7, y + ry, x - rx, y);
  ctx.quadraticCurveTo(x - rx * 0.9, y - ry * 0.6, x, y - ry);
  ctx.closePath();
}

function makeShadowTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(cv);
}

/* ---------- body shape ---------- */

/** Radius profile along the body, s=0 tail tip, s=1 neck (head attaches there). */
function radiusAt(s, R) {
  const tail = Math.pow(Math.min(1, s / 0.38), 0.75); // long tapering tail
  const neck = 1 - 0.22 * smooth(0.86, 1.0, s); // slimmer neck before the head
  const girth = 0.85 + 0.15 * Math.sin(Math.PI * Math.min(1, s * 1.1));
  return Math.max(0.004, R * tail * neck * girth);
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ---------- main ---------- */

/**
 * @param {HTMLElement} container  element to fill (canvas is appended)
 * @param {{variant?: 'hero'|'compact', label?: string}} [opts]
 * @returns {{recoil(): void, dispose(): void, setPaused(p: boolean): void, ok: boolean}}
 */
export function createSnake(container, opts = {}) {
  const variant = opts.variant ?? 'hero';
  const compact = variant === 'compact';
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;
  const lowPower = opts.lowPower ?? isLowPower();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !lowPower, alpha: true, powerPreference: 'low-power' });
  } catch {
    container.classList.add('snake--no-webgl');
    return { ok: false, recoil() {}, dispose() {}, setPaused() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', opts.label ?? 'Animated 3D illustration of a snake');
  canvas.className = 'snake-canvas';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(compact ? 32 : 30, 1, 0.1, 100);
  if (compact) camera.position.set(0, 4.2, 6.6);
  else camera.position.set(0.3, 4.6, 8.2);
  camera.lookAt(0, 0.35, 0.2);

  // Lighting: cool forest-night fill, warm key, emerald rim from behind.
  scene.add(new THREE.HemisphereLight(0x9fdcbc, 0x07100c, 0.9));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.4);
  key.position.set(4, 7, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x2fbf71, 3.2);
  rim.position.set(-5, 3, -6);
  scene.add(rim);
  const under = new THREE.PointLight(0xffb020, 1.2, 12, 2);
  under.position.set(1.5, 0.3, 2.5);
  scene.add(under);

  const { map, bumpMap } = makeScaleTextures(Math.min(renderer.capabilities.getMaxAnisotropy(), lowPower ? 2 : 8), lowPower ? 0.5 : 1);
  map.repeat.set(7, 1);
  bumpMap.repeat.set(7, 1);
  const skin = new THREE.MeshPhysicalMaterial({
    map,
    bumpMap,
    bumpScale: 2.2,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: lowPower ? 0 : 0.6, // 0 skips the clearcoat shader path
    clearcoatRoughness: 0.35,
    sheen: lowPower ? 0 : 0.25,
    sheenColor: new THREE.Color(0x2fbf71),
  });

  /* state */
  const pointer = new THREE.Vector2(0, 0);
  const pointerSmoothed = new THREE.Vector2(0, 0);
  let recoilT = 0;
  let tongueClock = 1.2;
  let time = 0;
  let paused = false;
  let visible = true;
  let raf = 0;
  let last = performance.now();
  const clock = { getDelta() { const n = performance.now(); const d = (n - last) / 1000; last = n; return d; } };

  /* body */
  const R = 0.34;
  const CTRL = 24;
  const SEG = lowPower ? (compact ? 90 : 140) : compact ? 140 : 220;
  const RAD = lowPower ? (compact ? 12 : 16) : compact ? 16 : 24;
  const ctrl = Array.from({ length: CTRL }, () => new THREE.Vector3());
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  layoutControls(0);
  const geom = new THREE.TubeGeometry(curve, SEG, R, RAD, false);
  const pos = geom.attributes.position;
  const nrm = geom.attributes.normal;
  const body = new THREE.Mesh(geom, skin);
  scene.add(body);

  /* head */
  const head = new THREE.Group();
  const headGeom = new THREE.SphereGeometry(1, 40, 28);
  shapeHead(headGeom);
  const headSkin = skin.clone();
  headSkin.map = map.clone();
  headSkin.map.repeat.set(1.2, 1);
  headSkin.map.offset.set(0.1, 0);
  headSkin.bumpMap = bumpMap.clone();
  headSkin.bumpMap.repeat.set(1.2, 1);
  const headMesh = new THREE.Mesh(headGeom, headSkin);
  headMesh.scale.set(R * 1.35, R * 0.92, R * 1.9);
  headMesh.position.z = R * 1.3;
  head.add(headMesh);

  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0xd8a21a, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x3a2400, emissiveIntensity: 0.4 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const eyeGeom = new THREE.SphereGeometry(R * 0.2, 20, 16);
  const pupilGeom = new THREE.SphereGeometry(R * 0.2, 12, 10);
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeom, eyeMat);
    eye.position.set(side * R * 1.02, R * 0.36, R * 2.05);
    const pupil = new THREE.Mesh(pupilGeom, pupilMat);
    pupil.scale.set(0.22, 0.95, 0.5); // vertical slit
    pupil.position.set(side * R * 0.13, 0, R * 0.04);
    eye.add(pupil);
    head.add(eye);
    eyes.push(eye);
  }

  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xc0283a, roughness: 0.35 });
  const tongue = new THREE.Group();
  const stemGeom = new THREE.CylinderGeometry(R * 0.035, R * 0.045, R * 1.1, 6);
  stemGeom.rotateX(Math.PI / 2);
  stemGeom.translate(0, 0, R * 0.55);
  const tipGeom = new THREE.CylinderGeometry(R * 0.012, R * 0.03, R * 0.55, 5);
  tipGeom.rotateX(Math.PI / 2);
  tipGeom.translate(0, 0, R * 0.27);
  tongue.add(new THREE.Mesh(stemGeom, tongueMat));
  const tips = [-1, 1].map((side) => {
    const t = new THREE.Mesh(tipGeom, tongueMat);
    t.position.z = R * 1.05;
    t.rotation.y = side * 0.38;
    tongue.add(t);
    return t;
  });
  tongue.position.set(0, -R * 0.28, R * 2.75);
  tongue.scale.setScalar(0.001);
  head.add(tongue);
  scene.add(head);

  /* soft contact shadow */
  const shadowTex = makeShadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 4.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.31;
  scene.add(shadow);

  /* frame scratch */
  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const B = new THREE.Vector3();
  const N = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  function layoutControls(t) {
    const L = compact ? 5.4 : 6.6;
    const amp = compact ? 0.42 : 0.5;
    const pr = reduced ? 0 : 1;
    const rk = recoilT * recoilT;
    for (let i = 0; i < CTRL; i++) {
      const s = i / (CTRL - 1); // 0 tail .. 1 neck
      const x = (s - 0.62) * L * (1 - 0.1 * rk);
      // lateral wave travelling from head to tail
      const env = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, s * 1.05));
      let z = Math.sin(s * Math.PI * 2.4 - t * 1.9 * pr) * amp * env;
      z += Math.sin(s * Math.PI * 1.6 + 0.3) * 1.05 * (1 - 0.5 * smooth(0.7, 1, s)); // resting S-curve
      let y = 0;
      // raise the front third (alert posture), more when recoiling
      const lift = smooth(0.66, 1, s);
      y += lift * (0.55 + 0.75 * rk);
      // head steering towards pointer
      z += lift * pointerSmoothed.x * 0.9 * pr;
      y += lift * pointerSmoothed.y * 0.35 * pr;
      // recoil pulls the front back
      const back = smooth(0.55, 1, s) * rk * 1.2;
      ctrl[i].set(x - back, y, z);
    }
    curve.updateArcLengths();
  }

  function updateBody() {
    let k = 0;
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG;
      curve.getPointAt(s, P);
      curve.getTangentAt(s, T).normalize();
      B.crossVectors(T, UP);
      if (B.lengthSq() < 1e-6) B.set(1, 0, 0);
      B.normalize();
      N.crossVectors(B, T).normalize(); // points "up" (dorsal)
      const r = radiusAt(s, R);
      for (let j = 0; j <= RAD; j++) {
        // v=0 dorsal (top), v=0.5 belly
        const a = (j / RAD) * Math.PI * 2;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        // flatten belly a little: snakes are not perfect cylinders
        const flat = cos < 0 ? 0.78 : 1;
        // Same winding as TubeGeometry's own (-cos N + sin B) rotated by PI, so v=0 is dorsal.
        tmp.set(0, 0, 0).addScaledVector(N, cos * flat).addScaledVector(B, -sin);
        const idx = k++;
        nrm.setXYZ(idx, tmp.x, tmp.y, tmp.z);
        pos.setXYZ(idx, P.x + tmp.x * r * 1.08, P.y + tmp.y * r, P.z + tmp.z * r * 1.08);
      }
    }
    pos.needsUpdate = true;
    nrm.needsUpdate = true;
    geom.computeBoundingSphere();

    // head at the neck end, oriented along the tangent
    curve.getPointAt(1, P);
    curve.getTangentAt(1, T).normalize();
    B.crossVectors(T, UP).normalize();
    N.crossVectors(B, T).normalize();
    basis.makeBasis(B.clone().negate(), N, T);
    head.position.copy(P);
    head.quaternion.setFromRotationMatrix(basis);
  }

  function updateTongue(dt) {
    if (reduced) {
      tongue.scale.setScalar(0.001);
      return;
    }
    tongueClock -= dt;
    if (tongueClock < 0) tongueClock = 2.2 + Math.random() * 2.2;
    const outFor = 0.45; // seconds the tongue is out
    const tt = tongueClock < outFor ? 1 - tongueClock / outFor : 0;
    const out = tt > 0 ? Math.sin(Math.PI * tt) : 0;
    tongue.scale.set(1, 1, Math.max(0.001, out));
    const flick = Math.sin(time * 48) * 0.25 * out;
    tips[0].rotation.x = flick;
    tips[1].rotation.x = -flick;
  }

  let lastRender = 0;
  function frame(ts) {
    raf = 0;
    if (lowPower && ts - lastRender < 31) {
      schedule(); // 30 fps cap on phones
      return;
    }
    lastRender = ts;
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    pointerSmoothed.lerp(pointer, 1 - Math.pow(0.02, dt));
    recoilT = Math.max(0, recoilT - dt * 0.9);
    layoutControls(time);
    updateBody();
    updateTongue(dt);
    eyes.forEach((e) => e.scale.setScalar(1 + recoilT * 0.15));
    renderer.render(scene, camera);
    schedule();
  }

  function schedule() {
    if (!raf && !paused && visible && !reduced) raf = requestAnimationFrame(frame);
  }

  function renderStill() {
    layoutControls(0.6);
    updateBody();
    updateTongue(0);
    renderer.render(scene, camera);
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole body in frame on narrow screens
    camera.zoom = Math.min(1, (w / h) / (compact ? 1.4 : 2.1));
    camera.updateProjectionMatrix();
    if (reduced || paused) renderStill();
  }

  /* events */
  const onPointer = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1.2, 1.2),
      THREE.MathUtils.clamp(-(((e.clientY - rect.top) / rect.height) * 2 - 1), -1, 1)
    );
  };
  const onLeave = () => pointer.set(0, 0);
  const onMotion = () => {
    reduced = motionQuery.matches;
    if (reduced) {
      cancelAnimationFrame(raf);
      raf = 0;
      renderStill();
    } else {
      clock.getDelta();
      schedule();
    }
  };
  const onVisibility = () => {
    visible = !document.hidden && inView;
    if (visible) {
      clock.getDelta();
      schedule();
    }
  };
  let inView = true;
  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    onVisibility();
  });
  io.observe(container);
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVisibility);
  motionQuery.addEventListener('change', onMotion);

  resize();
  renderStill();
  schedule();

  const api = {
    ok: true,
    recoil() {
      recoilT = 1;
      if (reduced) {
        renderStill(); // still pose shows the recoiled posture
        recoilT = 0;
      }
    },
    setPaused(p) {
      paused = p;
      if (p) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        clock.getDelta();
        schedule();
      }
    },
    dispose() {
      live.delete(api);
      cancelAnimationFrame(raf);
      raf = 0;
      paused = true;
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotion);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach((m) => {
          ['map', 'bumpMap'].forEach((k) => m[k]?.dispose());
          m.dispose();
        });
      });
      [map, bumpMap, shadowTex].forEach((t) => t.dispose());
      stemGeom.dispose();
      tipGeom.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
  live.add(api);
  return api;
}

/** Deform a unit sphere into a snake head: long axis +z, flat top, tapering snout. */
function shapeHead(g) {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const front = Math.max(0, v.z); // 0..1 toward snout
    v.x *= 1 - 0.38 * front * front; // narrow snout
    if (v.y > 0) v.y *= 0.78; // flatter crown
    v.y -= 0.12 * front * front; // snout slightly lower
    if (v.z < 0) v.x *= 1 + 0.08 * -v.z; // jaw bulge at the back
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
}
