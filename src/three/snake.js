/**
 * Procedural 3D rainforest scene with a small, calm vine snake (original design,
 * no real species, brand or external asset).
 *
 * The forest is the star: a misty golden-hour backdrop, layered foliage planes that
 * drift with a slow camera parallax (time-driven, no pointer or gyro), soft light
 * shafts, pollen and fireflies, drifting leaves and water-drop glints on leaf tips.
 * A slender pale-green snake rests coiled around a leafy branch. It breathes slowly
 * and tilts its head now and then. Closed mouth, round friendly eyes, no tongue.
 *
 * recoil() is kept as the export name the app already wires up (ABSTAIN): it now
 * plays a calm retreat. The head lowers and the snake slides back along the branch
 * until it is behind a leaf.
 *
 * - prefers-reduced-motion: one still, fully composed frame. No loop.
 * - Low power (phones, few cores, save-data): pixel ratio <= 1.5, no MSAA, fewer
 *   particles and segments, smaller textures, simpler materials, 30 fps cap.
 * - Pauses when off-screen or the tab is hidden. dispose() frees all GPU resources.
 *
 * Usage:
 *   import { createSnake, recoil } from './three/snake.js';
 *   const scene = createSnake(containerEl, { variant: 'hero' | 'compact' });
 *   scene.recoil();       // or recoil() to trigger every live instance
 *   scene.dispose();
 */
import * as THREE from 'three';

const live = new Set();

/** Phones and low-end machines get the light path (see header). */
export function isLowPower() {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 8;
  const saveData = navigator.connection?.saveData === true;
  return !!(coarse || cores <= 4 || mem <= 4 || saveData);
}

/** Trigger the calm retreat on every live scene (used when ABSTAIN is shown). */
export function recoil() {
  live.forEach((s) => s.recoil());
}

/* ---------- small helpers ---------- */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

/** Deterministic random numbers so every load composes the same picture. */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(w));
  c.height = Math.max(2, Math.round(h));
  return [c, c.getContext('2d')];
}

/* ---------- branch geometry (shared by the branch and the snake's track) ---------- */

// Branch centre line: gentle upward arc to the right, ends bending away from the camera.
const axisY = (x) => 0.06 * x + 0.008 * x * x;
const axisZ = (x) => -0.015 * x * x;
const RB = 0.13; // branch radius near the snake
const rbAt = (x) => RB * (x < 0 ? 1 - x * 0.04 : Math.max(0.45, 1 - x * 0.11));

/** Local frame of the branch at x: tangent t, up-ish normal n, side b (b points toward the camera). */
function branchFrame(x, P, t, n, b) {
  P.set(x, axisY(x), axisZ(x));
  t.set(1, 0.06 + 0.016 * x, -0.03 * x).normalize();
  n.set(0, 1, 0).addScaledVector(t, -t.y).normalize();
  b.crossVectors(t, n).normalize();
}

/* ---------- textures ---------- */

function makeSkinTextures(k) {
  // u (x) along the body, v (y) around it: v=0 dorsal, v=0.5 belly, v=1 dorsal.
  const W = 512;
  const H = 256;
  const [color, c] = makeCanvas(W * k, H * k);
  const [bump, b] = makeCanvas(W * k, H * k);
  c.scale(k, k);
  b.scale(k, k);
  const g = c.createLinearGradient(0, 0, 0, H);
  const stops = [
    [0, '#7dbb7d'],
    [0.16, '#98cf8a'],
    [0.28, '#b6df9b'],
    [0.325, '#eef4cf'],
    [0.36, '#dcebb4'],
    [0.5, '#e8f0c4'],
    [0.64, '#dcebb4'],
    [0.675, '#eef4cf'],
    [0.72, '#b6df9b'],
    [0.84, '#98cf8a'],
    [1, '#7dbb7d'],
  ];
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  b.fillStyle = '#000';
  b.fillRect(0, 0, W, H);
  const sw = 16;
  const sh = 10;
  const cols = W / sw;
  const r = rng(7);
  for (let row = -1; row * sh < H + sh; row++) {
    const y = row * sh;
    const v = y / H;
    const belly = v > 0.4 && v < 0.6;
    if (belly) continue;
    const off = row % 2 ? sw / 2 : 0;
    for (let col = -1; col <= cols + 1; col++) {
      const x = col * sw + off;
      c.beginPath();
      scale(c, x, y, sw * 0.52, sh * 0.62);
      c.strokeStyle = 'rgba(40, 92, 70, 0.28)';
      c.lineWidth = 1.2;
      c.stroke();
      c.fillStyle = 'rgba(255, 255, 228, 0.10)';
      c.fill();
      if (r() < 0.07) {
        c.fillStyle = 'rgba(70, 190, 180, 0.16)'; // faint turquoise flecks under the iridescence
        c.fill();
      }
      const bg = b.createRadialGradient(x, y - 1, 0.5, x, y, sw * 0.55);
      bg.addColorStop(0, '#fff');
      bg.addColorStop(0.75, '#7a7a7a');
      bg.addColorStop(1, '#000');
      b.fillStyle = bg;
      b.beginPath();
      scale(b, x, y, sw * 0.5, sh * 0.6);
      b.fill();
    }
  }
  for (let x = 0; x < W; x += 12) {
    c.fillStyle = 'rgba(120, 130, 70, 0.14)';
    c.fillRect(x, H * 0.4, 1.5, H * 0.2);
    const pg = b.createLinearGradient(x, 0, x + 12, 0);
    pg.addColorStop(0, '#333');
    pg.addColorStop(0.35, '#ccc');
    pg.addColorStop(1, '#555');
    b.fillStyle = pg;
    b.fillRect(x, H * 0.4, 12, H * 0.2);
  }
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bump);
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  return { map, bumpMap };
}

function scale(ctx, x, y, rx, ry) {
  ctx.moveTo(x, y - ry);
  ctx.quadraticCurveTo(x + rx, y - ry * 0.4, x + rx * 0.9, y + ry * 0.2);
  ctx.quadraticCurveTo(x + rx * 0.4, y + ry, x, y + ry);
  ctx.quadraticCurveTo(x - rx * 0.4, y + ry, x - rx * 0.9, y + ry * 0.2);
  ctx.quadraticCurveTo(x - rx, y - ry * 0.4, x, y - ry);
  ctx.closePath();
}

function makeBarkTexture(k) {
  const W = 512;
  const H = 128;
  const [cv, c] = makeCanvas(W * k, H * k);
  c.scale(k, k);
  const r = rng(11);
  c.fillStyle = '#4f3f2b';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) {
    const y = r() * H;
    c.strokeStyle = r() < 0.5 ? 'rgba(30, 22, 14, 0.45)' : 'rgba(132, 110, 76, 0.35)';
    c.lineWidth = 1 + r() * 2.5;
    c.beginPath();
    const x0 = r() * W;
    c.moveTo(x0, y);
    c.bezierCurveTo(x0 + 40, y + (r() - 0.5) * 6, x0 + 90, y + (r() - 0.5) * 6, x0 + 60 + r() * 120, y + (r() - 0.5) * 4);
    c.stroke();
  }
  // moss and lichen patches
  for (let i = 0; i < 46; i++) {
    const x = r() * W;
    const y = r() * H;
    const rad = 4 + r() * 16;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const moss = r() < 0.75;
    g.addColorStop(0, moss ? 'rgba(112, 150, 72, 0.85)' : 'rgba(196, 204, 160, 0.6)');
    g.addColorStop(1, 'rgba(112, 150, 72, 0)');
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** One leaf, drawn with midrib and veins; transparent outside the blade. */
function makeLeafTexture(k, base, tip, vein) {
  const W = 256;
  const H = 512;
  const [cv, c] = makeCanvas(W * k, H * k);
  c.scale(k, k);
  const blade = new Path2D();
  blade.moveTo(W / 2, H * 0.995);
  blade.bezierCurveTo(W * 0.02, H * 0.78, W * 0.0, H * 0.32, W / 2, H * 0.01);
  blade.bezierCurveTo(W * 1.0, H * 0.32, W * 0.98, H * 0.78, W / 2, H * 0.995);
  const g = c.createLinearGradient(0, H, 0, 0);
  g.addColorStop(0, base);
  g.addColorStop(1, tip);
  c.fillStyle = g;
  c.fill(blade);
  c.save();
  c.clip(blade);
  // soft sheen across the blade
  const sg = c.createLinearGradient(0, 0, W, 0);
  sg.addColorStop(0, 'rgba(0,0,0,0.18)');
  sg.addColorStop(0.5, 'rgba(255,255,220,0.08)');
  sg.addColorStop(1, 'rgba(0,0,0,0.22)');
  c.fillStyle = sg;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = vein;
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(W / 2, H);
  c.quadraticCurveTo(W * 0.52, H * 0.5, W / 2, H * 0.04);
  c.stroke();
  c.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = H * (0.86 - i * 0.085);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(W / 2, y);
      c.quadraticCurveTo(W / 2 + side * W * 0.22, y - H * 0.03, W / 2 + side * W * 0.44, y - H * 0.11);
      c.stroke();
    }
  }
  c.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A forest layer: trunks, vines, canopy and ferns as one silhouette, tinted per depth. */
function makeForestLayer(k, seed, o) {
  const W = 2048;
  const H = 1024;
  const [cv, c] = makeCanvas(W * k, H * k);
  c.scale(k, k);
  const r = rng(seed);
  if (o.blur) c.filter = `blur(${o.blur * k}px)`;
  c.fillStyle = o.color;
  c.strokeStyle = o.color;
  // trunks
  for (let i = 0; i < o.trunks; i++) {
    const x = (i + 0.2 + r() * 0.6) * (W / o.trunks);
    const w = o.trunkW * (0.6 + r() * 0.8);
    const lean = (r() - 0.5) * 60;
    c.beginPath();
    c.moveTo(x - w / 2 + lean, -20);
    c.bezierCurveTo(x - w / 2 + lean * 0.5, H * 0.4, x - w * 0.6, H * 0.7, x - w * 0.9, H + 20);
    c.lineTo(x + w * 0.9, H + 20);
    c.bezierCurveTo(x + w * 0.6, H * 0.7, x + w / 2 + lean * 0.5, H * 0.4, x + w / 2 + lean, -20);
    c.closePath();
    c.fill();
  }
  // hanging vines
  c.lineCap = 'round';
  for (let i = 0; i < o.vines; i++) {
    const x = r() * W;
    const len = H * (0.25 + r() * 0.5);
    c.lineWidth = 2 + r() * 3;
    c.beginPath();
    c.moveTo(x, -10);
    c.bezierCurveTo(x + (r() - 0.5) * 80, len * 0.4, x + (r() - 0.5) * 80, len * 0.8, x + (r() - 0.5) * 40, len);
    c.stroke();
    // little leaves along the vine
    for (let j = 0; j < 6; j++) {
      const t = 0.2 + j * 0.13;
      leafShape(c, x + (r() - 0.5) * 30, len * t, 10 + r() * 10, 5 + r() * 4, (r() - 0.5) * 2);
    }
  }
  // canopy along the top
  for (let i = 0; i < o.canopy; i++) {
    const x = r() * W;
    const y = r() * H * o.canopyDepth;
    leafShape(c, x, y, 40 + r() * 90, 16 + r() * 30, (r() - 0.5) * 3);
  }
  // ferns and broad leaves along the bottom
  for (let i = 0; i < o.ferns; i++) {
    const x = r() * W;
    const y = H - r() * H * 0.18;
    for (let j = 0; j < 5; j++) {
      const a = -Math.PI / 2 + (j - 2) * 0.45 + (r() - 0.5) * 0.3;
      const L = 60 + r() * 80;
      leafShape(c, x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5, L * 0.55, L * 0.16, a + Math.PI / 2);
    }
  }
  // warm backlit rims on the broad leaves near the sun side
  if (o.rim) {
    c.filter = 'none';
    c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(W, 0, W * 0.3, H);
    g.addColorStop(0, o.rim);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function leafShape(c, x, y, len, wid, rot) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(0, -len);
  c.quadraticCurveTo(wid * 1.2, 0, 0, len);
  c.quadraticCurveTo(-wid * 1.2, 0, 0, -len);
  c.fill();
  c.restore();
}

function makeShaftTexture() {
  const [cv, c] = makeCanvas(64, 512);
  const img = c.createImageData(64, 512);
  for (let y = 0; y < 512; y++) {
    const fy = Math.pow(1 - y / 512, 1.4) * smooth(0, 0.08, y / 512);
    for (let x = 0; x < 64; x++) {
      const dx = (x - 31.5) / 32;
      const a = Math.exp(-dx * dx * 5) * fy;
      const i = (y * 64 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  c.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(cv);
}

function makeMistTexture() {
  const [cv, c] = makeCanvas(512, 128);
  const r = rng(53);
  for (let i = 0; i < 26; i++) {
    const x = r() * 512;
    const y = 64 + (r() - 0.5) * 40;
    const rad = 40 + r() * 70;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 128);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function makeBlurLeafTexture(k) {
  const W = 512;
  const H = 512;
  const [cv, c] = makeCanvas(W * k, H * k);
  c.scale(k, k);
  c.filter = `blur(${10 * k}px)`;
  c.fillStyle = '#0a1a12';
  const r = rng(23);
  for (let i = 0; i < 6; i++) {
    leafShape(c, 140 + r() * 220, 140 + r() * 220, 120 + r() * 80, 40 + r() * 30, r() * Math.PI * 2);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- leaf geometry ---------- */

/** Leaf with its base at the origin, growing along +y, face normal +z, gently curled and folded. */
function makeLeafGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 4, 10);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setZ(i, 0.28 * y * y + Math.abs(x) * 0.35);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- shaders ---------- */

const BACKDROP_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BACKDROP_FRAG = /* glsl */ `
varying vec2 vUv;
uniform vec2 uSun;
uniform float uAspect;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
  float y = vUv.y;
  vec3 bot = lin(vec3(0.07, 0.15, 0.11));
  vec3 mid = lin(vec3(0.56, 0.62, 0.43));
  vec3 top = lin(vec3(0.99, 0.84, 0.55));
  vec3 col = mix(bot, mid, smoothstep(0.05, 0.55, y));
  col = mix(col, top, smoothstep(0.45, 1.0, y) * 0.85);
  vec2 d = (vUv - uSun) * vec2(uAspect, 1.0);
  float r2 = dot(d, d);
  col += lin(vec3(1.0, 0.78, 0.42)) * exp(-r2 * 3.0) * 1.0;
  col += lin(vec3(1.0, 0.93, 0.78)) * exp(-r2 * 70.0) * 0.9;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const PARTICLE_VERT = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute float aKind;
uniform float uTime;
uniform float uPixel;
uniform vec3 uMin;
uniform vec3 uSize;
varying float vAlpha;
varying float vKind;
void main() {
  vec3 p = position;
  float t = uTime;
  vKind = aKind;
  if (aKind < 0.5) {
    // pollen: rises very slowly and wanders
    p.y = uMin.y + mod(p.y - uMin.y + t * (0.04 + 0.05 * aPhase), uSize.y);
    p.x += sin(t * 0.17 + aPhase * 6.28) * 0.35;
    p.z += cos(t * 0.13 + aPhase * 9.0) * 0.25;
    vAlpha = 0.55 + 0.45 * sin(t * 0.8 + aPhase * 30.0);
  } else if (aKind < 1.5) {
    // fireflies: slow loops, soft blink
    p.x += sin(t * 0.23 + aPhase * 11.0) * 0.6;
    p.y += sin(t * 0.31 + aPhase * 7.0) * 0.35;
    p.z += cos(t * 0.19 + aPhase * 5.0) * 0.4;
    vAlpha = 0.15 + 0.85 * pow(max(0.0, sin(t * 0.7 + aPhase * 40.0)), 3.0);
  } else {
    // water-drop glints on leaf tips: rare short sparkle over a faint dot
    vAlpha = 0.22 + 0.9 * pow(max(0.0, sin(t * 0.55 + aPhase * 60.0)), 40.0);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * uPixel * (18.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const PARTICLE_FRAG = /* glsl */ `
varying float vAlpha;
varying float vKind;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d2 = dot(uv, uv);
  float soft = exp(-d2 * 22.0);
  vec3 col = vec3(1.0, 0.9, 0.62);
  if (vKind > 0.5 && vKind < 1.5) { col = vec3(0.86, 1.0, 0.55); soft = exp(-d2 * 14.0); }
  if (vKind > 1.5) {
    float ray = max(0.0, 1.0 - abs(uv.x) * 14.0) * max(0.0, 1.0 - abs(uv.y) * 2.2)
              + max(0.0, 1.0 - abs(uv.y) * 14.0) * max(0.0, 1.0 - abs(uv.x) * 2.2);
    soft = exp(-d2 * 60.0) + ray * 0.8;
    col = vec3(0.92, 0.98, 1.0);
  }
  float a = soft * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a);
}`;

/* ---------- main ---------- */

/**
 * @param {HTMLElement} container  element to fill (canvas is appended)
 * @param {{variant?: 'hero'|'compact', label?: string, lowPower?: boolean}} [opts]
 * @returns {{recoil(): void, dispose(): void, setPaused(p: boolean): void, ok: boolean}}
 */
export function createSnake(container, opts = {}) {
  const variant = opts.variant ?? 'hero';
  const compact = variant === 'compact';
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;
  const lowPower = opts.lowPower ?? isLowPower();
  const k = lowPower ? 0.5 : 1; // texture scale

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !lowPower, alpha: false, powerPreference: 'low-power' });
  } catch {
    container.classList.add('snake--no-webgl');
    return { ok: false, recoil() {}, dispose() {}, setPaused() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x10241a, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', opts.label ?? 'A small green snake resting on a branch in a misty forest. Decorative.');
  canvas.className = 'snake-canvas';
  container.appendChild(canvas);

  const textures = [];
  const T = (t) => (textures.push(t), t);

  const scene = new THREE.Scene();
  const MIST = new THREE.Color('#b3ab7c');
  scene.fog = new THREE.FogExp2(MIST, compact ? 0.028 : 0.022);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
  scene.add(camera);
  const target = compact ? new THREE.Vector3(0.35, 0.22, 0.12) : new THREE.Vector3(-0.45, 0.22, 0);

  /* lights: golden backlight from the sun (upper right, behind), cool leaf-green fill */
  scene.add(new THREE.HemisphereLight(0xffe6b0, 0x1d3a2a, 1.1));
  const sun = new THREE.DirectionalLight(0xffcf8a, 2.6);
  sun.position.set(6, 7, -5);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcdeedd, 0.9);
  fill.position.set(-4, 3, 6);
  scene.add(fill);
  const face = new THREE.PointLight(0xfff0d6, 0.6, 4, 2);
  face.position.set(1.2, 0.8, 1.4);
  scene.add(face);

  /* backdrop: golden haze with a soft sun */
  const backdropMat = new THREE.ShaderMaterial({
    vertexShader: BACKDROP_VERT,
    fragmentShader: BACKDROP_FRAG,
    uniforms: { uSun: { value: new THREE.Vector2(0.8, 0.8) }, uAspect: { value: 2 } },
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backdropMat);
  backdrop.position.set(target.x, target.y, -42);
  backdrop.renderOrder = -10;
  scene.add(backdrop);

  /* forest layers, far to near */
  const layerDefs = [
    { z: -26, seed: 3, color: '#47745a', blur: 4, trunks: 7, trunkW: 30, vines: 10, canopy: 60, canopyDepth: 0.25, ferns: 0 },
    { z: -16, seed: 5, color: '#1f4836', blur: 2, trunks: 5, trunkW: 46, vines: 16, canopy: 70, canopyDepth: 0.3, ferns: 14, rim: 'rgba(255, 210, 140, 0.22)' },
    { z: -8, seed: 9, color: '#123326', blur: 1, trunks: 2, trunkW: 70, vines: 12, canopy: 40, canopyDepth: 0.22, ferns: 22, rim: 'rgba(255, 205, 130, 0.30)' },
  ];
  const layers = layerDefs.map((d) => {
    const map = T(makeForestLayer(lowPower ? 0.5 : 1, d.seed, d));
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: true })
    );
    m.position.set(target.x, target.y, d.z);
    m.userData.z = d.z;
    scene.add(m);
    return m;
  });

  /* low mist bands drifting between the layers */
  const mistTex = T(makeMistTexture());
  const mists = [-20, -11, -4.5].map((z, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: mistTex, color: 0xf3e6c4, transparent: true, opacity: 0.32 - i * 0.06, depthWrite: false, fog: false })
    );
    m.position.set(target.x, target.y - 1.2 + i * 0.5, z);
    m.userData = { z, phase: i * 2.1, y: target.y - 1.2 + i * 0.5 };
    scene.add(m);
    return m;
  });

  /* light shafts */
  const shaftTex = T(makeShaftTexture());
  const shafts = [];
  const shaftCount = compact ? 3 : 5;
  for (let i = 0; i < shaftCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: shaftTex,
      color: 0xffd48a,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    const w = lerp(1.4, 3.6, (i * 0.37) % 1);
    m.scale.set(w, 13, 1);
    m.rotation.z = -0.42 + i * 0.03;
    m.position.set(target.x + lerp(-5, 6, i / Math.max(1, shaftCount - 1)), target.y + 2.2, lerp(-3, -10, (i * 0.61) % 1));
    m.userData = { base: 0.26 + ((i * 0.29) % 1) * 0.2, phase: i * 1.7 };
    scene.add(m);
    shafts.push(m);
  }

  /* branch */
  const barkTex = T(makeBarkTexture(k));
  barkTex.repeat.set(10, 1);
  const branchPts = [];
  for (let x = -8; x <= 5.01; x += 0.5) branchPts.push(new THREE.Vector3(x, axisY(x), axisZ(x)));
  const branchCurve = new THREE.CatmullRomCurve3(branchPts);
  const BSEG = lowPower ? 90 : 160;
  const branchGeom = new THREE.TubeGeometry(branchCurve, BSEG, RB, lowPower ? 10 : 16, false);
  {
    const p = branchGeom.attributes.position;
    const C = new THREE.Vector3();
    const V = new THREE.Vector3();
    const ring = (lowPower ? 10 : 16) + 1;
    for (let i = 0; i <= BSEG; i++) {
      branchCurve.getPointAt(i / BSEG, C);
      const f = rbAt(C.x) / RB;
      for (let j = 0; j < ring; j++) {
        const idx = i * ring + j;
        V.fromBufferAttribute(p, idx).sub(C).multiplyScalar(f).add(C);
        p.setXYZ(idx, V.x, V.y, V.z);
      }
    }
    branchGeom.computeVertexNormals();
  }
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, bumpMap: barkTex, bumpScale: 1.5, roughness: 0.92, color: 0xd8ccb8 });
  scene.add(new THREE.Mesh(branchGeom, barkMat));
  // a side twig rising toward the light
  const twigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.0, axisY(2), axisZ(2)),
    new THREE.Vector3(2.6, 0.75, -0.2),
    new THREE.Vector3(3.1, 1.45, -0.45),
    new THREE.Vector3(3.3, 2.1, -0.6),
  ]);
  const twigGeom = new THREE.TubeGeometry(twigCurve, 30, 0.045, 8, false);
  scene.add(new THREE.Mesh(twigGeom, barkMat));

  /* leaves */
  const leafGeom = makeLeafGeometry();
  const leafMats = [
    ['#2f6a3e', '#6fae5a', 'rgba(210, 240, 170, 0.45)'],
    ['#24563a', '#4f8f4c', 'rgba(190, 230, 160, 0.4)'],
    ['#4c7d33', '#a6c25a', 'rgba(250, 240, 180, 0.45)'],
  ].map(([b, t, v]) => {
    const map = T(makeLeafTexture(k, b, t, v));
    return new THREE.MeshStandardMaterial({
      map,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.55,
      emissive: new THREE.Color(0x2a2a08),
      emissiveMap: map,
      emissiveIntensity: 0.6,
    });
  });
  const P = new THREE.Vector3();
  const Tt = new THREE.Vector3();
  const N = new THREE.Vector3();
  const Bv = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const UPY = new THREE.Vector3(0, 1, 0);
  const glintPos = [];

  function addLeaf(origin, dir, len, roll, matIdx) {
    const m = new THREE.Mesh(leafGeom, leafMats[matIdx]);
    m.scale.set(len * 0.42, len, len);
    m.position.copy(origin);
    m.quaternion.setFromUnitVectors(UPY, dir.clone().normalize());
    m.rotateY(roll);
    scene.add(m);
    m.updateMatrixWorld();
    glintPos.push(m.localToWorld(new THREE.Vector3(0, 0.93, 0.3 + 0.02)));
    return m;
  }
  // [x along branch, angle around branch (0 up, +PI/2 toward camera), growth tilt along branch, length, roll, material]
  const leafPlan = [
    [-6.2, 0.3, 0.6, 1.1, 0.4, 1],
    [-5.4, -2.4, -0.4, 0.95, 1.2, 0],
    [-4.6, 0.9, 0.3, 1.2, -0.3, 2],
    [-3.9, -0.9, 0.5, 0.9, 0.8, 1],
    [-3.2, 2.6, -0.2, 1.0, 0.2, 0],
    [-2.6, -1.3, 0.2, 0.8, -0.6, 2],
    [-1.4, -1.2, -0.3, 0.75, 0.5, 1], // behind the coils
    [-0.6, 3.0, 0.4, 0.7, 0.3, 0], // hanging below
    [1.35, -0.8, 0.6, 0.85, -0.4, 2],
    [1.6, 2.7, 0.5, 0.8, 0.9, 1],
    [2.4, 0.4, 0.8, 1.0, 0.1, 0],
    [3.1, -1.6, 0.4, 0.9, -0.8, 2],
    [3.8, 1.2, 0.7, 0.85, 0.6, 1],
    [4.5, -0.3, 0.9, 0.7, 0.2, 0],
  ];
  const plan = lowPower ? leafPlan.filter((_, i) => i % 3 !== 1) : leafPlan;
  for (const [x, ang, tilt, len, roll, mi] of plan) {
    branchFrame(x, P, Tt, N, Bv);
    const radial = tmp.copy(N).multiplyScalar(Math.cos(ang)).addScaledVector(Bv, Math.sin(ang));
    const origin = P.clone().addScaledVector(radial, rbAt(x) * 0.8);
    const dir = radial.clone().addScaledVector(Tt, tilt).add(new THREE.Vector3(0, 0.25, 0));
    addLeaf(origin, dir, len, roll, mi);
  }
  // twig leaves
  for (const [f, dx, dz, len, roll, mi] of [
    [0.55, 0.6, -0.2, 0.8, 0.5, 2],
    [0.8, -0.5, -0.1, 0.75, -0.6, 0],
    [1.0, 0.3, 0.1, 0.7, 0.2, 1],
  ]) {
    twigCurve.getPointAt(f, P);
    addLeaf(P.clone(), new THREE.Vector3(dx, 0.7, dz), len, roll, mi);
  }
  /* drifting leaves */
  const drift = [];
  const driftCount = reduced ? 4 : compact ? 2 : lowPower ? 4 : 8;
  const rd = rng(31);
  for (let i = 0; i < driftCount; i++) {
    const m = new THREE.Mesh(leafGeom, leafMats[i % 3]);
    const s = 0.16 + rd() * 0.1;
    m.scale.set(s * 0.45, s, s);
    m.userData = {
      x: target.x + (rd() - 0.5) * 9,
      y: rd(),
      z: lerp(-3.5, 1.2, rd()),
      speed: 0.08 + rd() * 0.06,
      phase: rd() * 6.28,
      spin: (rd() - 0.5) * 0.8,
    };
    scene.add(m);
    drift.push(m);
  }
  const DRIFT_TOP = target.y + 3.2;
  const DRIFT_H = 6.5;

  /* particles: pollen, fireflies, glints */
  const nPollen = compact ? 30 : lowPower ? 70 : 170;
  const nFlies = compact ? 6 : lowPower ? 12 : 26;
  const glints = glintPos.filter((_, i) => i % 2 === 0);
  const nTotal = nPollen + nFlies + glints.length;
  const pPos = new Float32Array(nTotal * 3);
  const pSize = new Float32Array(nTotal);
  const pPhase = new Float32Array(nTotal);
  const pKind = new Float32Array(nTotal);
  const BOX_MIN = new THREE.Vector3(target.x - 7, target.y - 3, -7);
  const BOX_SIZE = new THREE.Vector3(14, 7, 10);
  const rp = rng(47);
  for (let i = 0; i < nTotal; i++) {
    let kind = i < nPollen ? 0 : i < nPollen + nFlies ? 1 : 2;
    if (kind === 2) {
      const g = glints[i - nPollen - nFlies];
      pPos.set([g.x, g.y, g.z], i * 3);
      pSize[i] = 1.4;
    } else {
      pPos.set([BOX_MIN.x + rp() * BOX_SIZE.x, BOX_MIN.y + rp() * BOX_SIZE.y, BOX_MIN.z + rp() * BOX_SIZE.z], i * 3);
      pSize[i] = kind === 0 ? 0.35 + rp() * 0.55 : 1.0 + rp() * 0.8;
    }
    pPhase[i] = rp();
    pKind[i] = kind;
  }
  const pGeom = new THREE.BufferGeometry();
  pGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeom.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
  pGeom.setAttribute('aPhase', new THREE.BufferAttribute(pPhase, 1));
  pGeom.setAttribute('aKind', new THREE.BufferAttribute(pKind, 1));
  const pMat = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERT,
    fragmentShader: PARTICLE_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uPixel: { value: renderer.getPixelRatio() * 10 },
      uMin: { value: BOX_MIN },
      uSize: { value: BOX_SIZE },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(pGeom, pMat);
  points.frustumCulled = false;
  scene.add(points);

  /* foreground: dark, out-of-focus leaves at the frame corners (camera space) */
  const fgTex = T(makeBlurLeafTexture(lowPower ? 0.5 : 1));
  const fgMat = new THREE.MeshBasicMaterial({ map: fgTex, transparent: true, depthWrite: false, fog: false, opacity: 0.92 });
  const fg = new THREE.Group();
  const fgA = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fgMat);
  const fgB = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fgMat);
  fgB.rotation.z = 2.4;
  fg.add(fgA, fgB);
  fg.renderOrder = 10;
  fgA.renderOrder = fgB.renderOrder = 10;
  camera.add(fg);

  /* ---------- the snake ---------- */
  const RS = 0.05; // body radius: slender vine-snake proportions
  const RR = (x) => rbAt(x) + RS * 0.95; // track distance from the branch axis
  const trackPts = [];
  {
    // A: coils around the branch (tightest near the tail), easing out onto the top
    const turns = 1.85;
    const x0 = -2.15;
    const x1 = -0.35;
    const nA = 70;
    for (let i = 0; i <= nA; i++) {
      const f = i / nA;
      const x = lerp(x0, x1, f);
      const th = turns * Math.PI * 2 * (1 - f) * (1 - f);
      branchFrame(x, P, Tt, N, Bv);
      trackPts.push(P.clone().addScaledVector(N, RR(x) * Math.cos(th)).addScaledVector(Bv, RR(x) * Math.sin(th)));
    }
    // B: resting along the top with a soft S
    const nB = 16;
    for (let i = 1; i <= nB; i++) {
      const f = i / nB;
      const x = lerp(x1, 0.5, f);
      branchFrame(x, P, Tt, N, Bv);
      trackPts.push(P.clone().addScaledVector(N, RR(x)).addScaledVector(Bv, 0.035 * Math.sin(f * Math.PI * 2)));
    }
    // C: neck rises a little and turns toward the camera; the head rests looking out
    const nC = 14;
    for (let i = 1; i <= nC; i++) {
      const f = i / nC;
      const x = lerp(0.5, 0.98, f);
      branchFrame(x, P, Tt, N, Bv);
      const e = smooth(0, 1, f);
      trackPts.push(P.clone().addScaledVector(N, RR(x) + 0.2 * e).addScaledVector(Bv, 0.2 * f));
    }
  }
  const track = new THREE.CatmullRomCurve3(trackPts, false, 'centripetal');
  const TRACK_LEN = track.getLength();
  const RETREAT = 1.05; // how far the snake slides back on ABSTAIN (ends behind the leaf)
  const BODY_LEN = TRACK_LEN - RETREAT - 0.02;

  // The leaf the snake retreats behind: stands up from the branch, face toward the camera,
  // in front of the spot where the head ends after retreat().
  {
    const end = track.getPointAt((TRACK_LEN - RETREAT + 0.07) / TRACK_LEN, new THREE.Vector3());
    const camDir = new THREE.Vector3(0.18, 0.45, 1).normalize();
    const up = new THREE.Vector3(0.12, 1, 0.18).normalize();
    const side = new THREE.Vector3().crossVectors(up, camDir).normalize();
    const face = new THREE.Vector3().crossVectors(side, up).normalize();
    const m = new THREE.Mesh(leafGeom, leafMats[0]);
    const len = 0.8;
    m.scale.set(len * 0.5, len, len * 0.6);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, face));
    // on the line of sight between the resting head and the camera, rising from below the branch
    const camApprox = target.clone().addScaledVector(new THREE.Vector3(0.18, 0.45, 1).normalize(), compact ? 3 : 7);
    const los = camApprox.sub(end).normalize();
    m.position.copy(end).addScaledVector(los, 0.3).addScaledVector(up, -0.36);
    scene.add(m);
  }

  const { map: skinMap, bumpMap: skinBump } = makeSkinTextures(k);
  T(skinMap);
  T(skinBump);
  skinMap.repeat.set(9, 1);
  skinBump.repeat.set(9, 1);
  skinMap.anisotropy = skinBump.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), lowPower ? 2 : 8);
  const skin = lowPower
    ? new THREE.MeshStandardMaterial({ map: skinMap, bumpMap: skinBump, bumpScale: 1.2, roughness: 0.42 })
    : new THREE.MeshPhysicalMaterial({
        map: skinMap,
        bumpMap: skinBump,
        bumpScale: 1.4,
        roughness: 0.34,
        clearcoat: 0.55,
        clearcoatRoughness: 0.3,
        iridescence: 0.75,
        iridescenceIOR: 1.35,
        iridescenceThicknessRange: [180, 520],
        sheen: 0.35,
        sheenColor: new THREE.Color(0xd6ffb8),
      });

  const SEG = lowPower ? (compact ? 110 : 150) : compact ? 160 : 230;
  const RAD = lowPower ? 10 : 14;
  const bodyGeom = new THREE.TubeGeometry(track, SEG, RS, RAD, false);
  const pos = bodyGeom.attributes.position;
  const nrm = bodyGeom.attributes.normal;
  const body = new THREE.Mesh(bodyGeom, skin);
  body.frustumCulled = false;
  scene.add(body);

  const head = new THREE.Group();
  const headGeom = new THREE.SphereGeometry(1, lowPower ? 24 : 36, lowPower ? 16 : 24);
  shapeHead(headGeom);
  const headMat = lowPower
    ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })
    : new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.32,
        clearcoat: 0.6,
        clearcoatRoughness: 0.25,
        iridescence: 0.7,
        iridescenceIOR: 1.35,
        iridescenceThicknessRange: [180, 520],
      });
  const headMesh = new THREE.Mesh(headGeom, headMat);
  headMesh.scale.set(RS * 1.12, RS * 0.86, RS * 2.3);
  headMesh.position.z = RS * 1.25;
  head.add(headMesh);
  // round, friendly eyes: golden iris, big dark pupil, tiny highlight
  const irisMat = new THREE.MeshPhysicalMaterial({ color: 0xc9b24a, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0d140f, roughness: 0.15 });
  const hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const eyeGeom = new THREE.SphereGeometry(RS * 0.34, 18, 14);
  const pupilGeom = new THREE.SphereGeometry(RS * 0.27, 14, 12);
  const hiGeom = new THREE.SphereGeometry(RS * 0.07, 8, 6);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeom, irisMat);
    eye.position.set(side * RS * 0.86, RS * 0.3, RS * 2.05);
    const pupil = new THREE.Mesh(pupilGeom, pupilMat);
    pupil.position.set(side * RS * 0.14, RS * 0.01, RS * 0.03);
    pupil.scale.set(0.55, 1, 1);
    eye.add(pupil);
    const hi = new THREE.Mesh(hiGeom, hiMat);
    hi.position.set(side * RS * 0.3, RS * 0.15, RS * 0.12);
    eye.add(hi);
    head.add(eye);
  }
  scene.add(head);

  /* ---------- per-frame state ---------- */
  let time = 0;
  let retreat = 0; // 0 resting .. 1 behind the leaf
  let retreatTarget = 0;
  let retreatVel = 0;
  let paused = false;
  let visible = true;
  let inView = true;
  let raf = 0;
  let last = performance.now();
  let ready = false;
  const camBase = new THREE.Vector3();
  const fgBase = { ax: 0, ay: 0, bx: 0, by: 0 };
  const Q = new THREE.Quaternion();
  const Qlocal = new THREE.Quaternion();
  const E = new THREE.Euler();
  const basis = new THREE.Matrix4();
  const AX = new THREE.Vector3();

  function frameAt(u, outP, outT, outN, outB) {
    const s = THREE.MathUtils.clamp(u / TRACK_LEN, 0, 1);
    track.getPointAt(s, outP);
    track.getTangentAt(s, outT).normalize();
    // dorsal side faces away from the branch axis
    AX.set(outP.x, axisY(outP.x), axisZ(outP.x));
    outN.subVectors(outP, AX);
    outN.addScaledVector(outT, -outN.dot(outT));
    if (outN.lengthSq() < 1e-8) outN.set(0, 1, 0);
    outN.normalize();
    outB.crossVectors(outT, outN).normalize();
  }

  function radiusAt(s, breath) {
    const tail = Math.pow(Math.min(1, s / 0.5), 0.85);
    const neck = 1 - 0.3 * smooth(0.9, 1, s);
    const belly = 1 + breath * Math.sin(Math.PI * Math.min(1, s * 1.1));
    return Math.max(0.003, RS * tail * neck * belly);
  }

  function updateSnake(t) {
    const uHead = TRACK_LEN - 0.01 - retreat * RETREAT;
    const uTail = uHead - BODY_LEN;
    const breath = reduced ? 0.012 : 0.018 + 0.018 * Math.sin(t * 1.05); // slow breathing
    const calm = 1 - retreat;
    // gentle idle: the neck drifts a few millimetres; occasional head tilt
    const swayN = (0.012 * Math.sin(t * 0.62) + 0.006 * Math.sin(t * 1.3 + 1)) * calm;
    const swayB = 0.018 * Math.sin(t * 0.37 + 0.6) * calm;
    let k = 0;
    for (let i = 0; i <= SEG; i++) {
      const s = i / SEG;
      const u = uTail + s * BODY_LEN;
      frameAt(u, P, Tt, N, Bv);
      const w = smooth(BODY_LEN - 0.55, BODY_LEN, s * BODY_LEN);
      P.addScaledVector(N, swayN * w - 0.03 * retreat * w).addScaledVector(Bv, swayB * w);
      const r = radiusAt(s, breath);
      for (let j = 0; j <= RAD; j++) {
        const a = (j / RAD) * Math.PI * 2;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const flat = cos < 0 ? 0.8 : 1;
        tmp.set(0, 0, 0).addScaledVector(N, cos * flat).addScaledVector(Bv, -sin);
        nrm.setXYZ(k, tmp.x, tmp.y, tmp.z);
        pos.setXYZ(k, P.x + tmp.x * r, P.y + tmp.y * r, P.z + tmp.z * r);
        k++;
      }
    }
    pos.needsUpdate = true;
    nrm.needsUpdate = true;

    frameAt(uHead, P, Tt, N, Bv);
    P.addScaledVector(N, swayN - 0.03 * retreat).addScaledVector(Bv, swayB);
    basis.makeBasis(Bv.clone().negate(), N, Tt);
    Q.setFromRotationMatrix(basis);
    const tilt = (0.16 * Math.sin(t * 0.21) * Math.max(0, Math.sin(t * 0.09 + 1.2))) * calm; // now and then, softly
    const look = 0.12 * Math.sin(t * 0.17 + 2) * calm;
    E.set(0.1 * calm + 0.22 * retreat, look, tilt); // pitch slightly down when resting, more when lowering
    Qlocal.setFromEuler(E);
    head.position.copy(P);
    head.quaternion.copy(Q).multiply(Qlocal);
    head.scale.setScalar(1 + breath * 0.3);
  }

  function updateScene(t, dt) {
    pMat.uniforms.uTime.value = t;
    // slow parallax drift of the camera: near things move more than far things
    const dx = Math.sin(t * 0.055) * 0.22;
    const dy = Math.sin(t * 0.041 + 1) * 0.08;
    camera.position.set(camBase.x + dx, camBase.y + dy, camBase.z);
    camera.lookAt(target);
    fgA.position.x = fgBase.ax - dx * 0.6;
    fgA.position.y = fgBase.ay - dy * 0.6;
    fgB.position.x = fgBase.bx - dx * 0.6;
    fgB.position.y = fgBase.by - dy * 0.6;
    mists.forEach((m) => {
      m.material.map.offset.x = (t * 0.004) % 1;
      m.position.x = target.x + Math.sin(t * 0.03 + m.userData.phase) * 1.5;
    });
    shafts.forEach((m) => {
      m.material.opacity = m.userData.base * (0.7 + 0.3 * Math.sin(t * 0.18 + m.userData.phase));
    });
    drift.forEach((m) => {
      const d = m.userData;
      const y = DRIFT_TOP - ((d.y * DRIFT_H + t * d.speed) % DRIFT_H);
      m.position.set(d.x + Math.sin(t * 0.5 + d.phase) * 0.35, y, d.z);
      m.rotation.set(Math.sin(t * 0.7 + d.phase) * 0.9, t * d.spin + d.phase, Math.cos(t * 0.6 + d.phase) * 0.7);
    });
    // critically damped retreat (about 1.6 s), no overshoot
    const w = 3.2;
    const acc = w * w * (retreatTarget - retreat) - 2 * w * retreatVel;
    retreatVel += acc * dt;
    retreat = THREE.MathUtils.clamp(retreat + retreatVel * dt, 0, 1);
    updateSnake(t);
  }

  function render() {
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      canvas.classList.add('is-ready');
    }
  }

  let lastRender = 0;
  function frame(ts) {
    raf = 0;
    if (lowPower && ts - lastRender < 31) {
      schedule(); // 30 fps cap on phones
      return;
    }
    lastRender = ts;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    updateScene(time, dt);
    render();
    schedule();
  }

  function schedule() {
    if (!raf && !paused && visible && !reduced) raf = requestAnimationFrame(frame);
  }

  const STILL_T = 7.3; // a composed moment: shafts bright, a few glints lit, head gently tilted
  function renderStill() {
    retreat = retreatTarget;
    retreatVel = 0;
    updateScene(STILL_T, 0);
    render();
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    // Keep the snake small: it fills only part of the frame. The forest is the star.
    const span = compact ? 2.3 : 3.4;
    const frac = compact ? 1 : aspect < 1 ? 0.95 : aspect < 1.6 ? 0.55 : 0.4;
    const wantW = span / frac;
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const D = THREE.MathUtils.clamp(wantW / (2 * tanH * aspect), compact ? 2.6 : 4.5, 11);
    const dir = new THREE.Vector3(0.18, 0.45, 1).normalize();
    camBase.copy(target).addScaledVector(dir, D);
    // Where the focus sits in the frame comes from CSS (--scene-fx / --scene-fy) so layouts can leave room for copy.
    const cs = getComputedStyle(container);
    const fx = parseFloat(cs.getPropertyValue('--scene-fx')) || 0.5;
    const fy = parseFloat(cs.getPropertyValue('--scene-fy')) || 0.5;
    camera.setViewOffset(w, h, (0.5 - fx) * w, (0.5 - fy) * h, w, h);
    camera.updateProjectionMatrix();
    // size the backdrop and layers to cover the view (texture aspect 2:1, cropped, never stretched)
    const cover = (dist, m, texAspect) => {
      // centre the plane where the camera's view ray meets it, then cover the frustum with room for drift
      const f = (m.position.z - camBase.z) / (target.z - camBase.z);
      m.position.x = camBase.x + (target.x - camBase.x) * f;
      m.position.y = camBase.y + (target.y - camBase.y) * f;
      const hh = 2 * tanH * dist * 1.9;
      const ww = hh * aspect;
      const W2 = Math.max(ww, hh * texAspect);
      m.scale.set(W2, W2 / texAspect, 1);
    };
    cover(D + 42, backdrop, aspect);
    backdropMat.uniforms.uAspect.value = aspect;
    backdropMat.uniforms.uSun.value.set(compact ? 0.85 : 0.78, compact ? 0.9 : 0.86);
    layers.forEach((m) => cover(D - m.userData.z, m, 2));
    mists.forEach((m) => {
      const hh = 2 * tanH * (D - m.userData.z);
      m.scale.set(hh * aspect * 2.2, hh * 0.45, 1);
    });
    // foreground corner leaves at 1.6 units in front of the camera
    const fd = 1.6;
    const fh = 2 * tanH * fd;
    const fw = fh * aspect;
    const sz = Math.max(fw, fh) * (compact ? 0.5 : 0.42);
    fgA.scale.set(sz, sz, 1);
    fgB.scale.set(sz * 0.9, sz * 0.9, 1);
    fgBase.ax = -fw / 2 - sz * 0.08 + (0.5 - fx) * 0;
    fgBase.ay = -fh / 2 + sz * 0.05;
    fgBase.bx = fw / 2 + sz * 0.12;
    fgBase.by = fh / 2 + sz * 0.05;
    fgA.position.set(fgBase.ax, fgBase.ay, -fd);
    fgB.position.set(fgBase.bx, fgBase.by, -fd);
    if (reduced || paused || !raf) renderStill();
  }

  /* events */
  const onMotion = () => {
    reduced = motionQuery.matches;
    if (reduced) {
      cancelAnimationFrame(raf);
      raf = 0;
      renderStill();
    } else {
      last = performance.now();
      schedule();
    }
  };
  const onVisibility = () => {
    visible = !document.hidden && inView;
    if (visible) {
      last = performance.now();
      schedule();
    }
  };
  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    onVisibility();
  });
  io.observe(container);
  const ro = new ResizeObserver(() => resize());
  ro.observe(container);
  document.addEventListener('visibilitychange', onVisibility);
  motionQuery.addEventListener('change', onMotion);

  time = STILL_T;
  resize();
  renderStill();
  schedule();

  const api = {
    ok: true,
    recoil() {
      retreatTarget = 1;
      if (reduced) renderStill(); // the still frame shows the snake already behind the leaf
    },
    setPaused(p) {
      paused = p;
      if (p) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        last = performance.now();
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
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotion);
      const geoms = new Set();
      const mats = new Set();
      scene.traverse((o) => {
        if (o.geometry) geoms.add(o.geometry);
        (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach((m) => mats.add(m));
      });
      geoms.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
  live.add(api);
  return api;
}

/** Unit sphere -> gentle snake head: long axis +z, rounded snout, flat crown, cream chin and lip line. */
function shapeHead(g) {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const colors = new Float32Array(p.count * 3);
  const top = new THREE.Color('#9fd38c');
  const lip = new THREE.Color('#eef4cf');
  const chin = new THREE.Color('#e3edbd');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const yN = v.y; // before shaping, -1 .. 1
    const front = Math.max(0, v.z);
    const back = Math.max(0, -v.z);
    v.x *= 1 - 0.34 * front * front - 0.22 * back * back;
    if (v.y > 0) v.y *= 0.82;
    v.y *= 1 - 0.2 * back * back;
    v.y -= 0.1 * front * front;
    p.setXYZ(i, v.x, v.y, v.z);
    c.copy(top).lerp(lip, smooth(0.05, -0.15, yN)).lerp(chin, smooth(-0.3, -0.6, yN));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
}
