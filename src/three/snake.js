/**
 * Procedural 3D hero: a glossy emerald tree python resting on a mossy branch in a
 * sunlit morning rainforest (original design, no real asset, no download; every
 * texture is painted on a canvas at load).
 *
 * The snake is the star. It is large, in focus, coiled twice around the branch with a
 * calm raised head: rounded snout, big glossy dark eye with a highlight, closed mouth,
 * no tongue. Jewel-like scales come from a painted diamond pattern plus a normal map;
 * the skin is MeshPhysicalMaterial with clearcoat, sheen and a touch of iridescence.
 * Around it: frangipani flowers, tropical leaves with dew drops, two butterflies,
 * floating pollen, warm light shafts, hazy parallax layers and blurred foreground
 * leaves for a depth-of-field feel. Lighting is a PMREM room environment, a warm key
 * light with soft shadows, a cool rim light and fog for depth.
 *
 * Motion: slow breathing, gentle head sway, slow camera drift and pointer parallax.
 * recoil() (ABSTAIN) plays a calm retreat: the head lowers and slides back behind a leaf.
 *
 * - prefers-reduced-motion: one still, fully composed frame. No loop.
 * - Low power (phones, few cores, save-data): pixel ratio <= 1.5, no MSAA, no shadows,
 *   fewer particles and segments, 30 fps cap.
 * - Pauses when off-screen or the tab is hidden. dispose() frees all GPU resources.
 * - ?scene_t=<seconds> renders one deterministic still frame (screenshots, tests).
 *
 * Usage:
 *   import { createSnake, recoil } from './three/snake.js';
 *   const scene = createSnake(containerEl, { variant: 'hero' | 'compact' });
 *   scene.recoil();       // or recoil() to trigger every live instance
 *   scene.dispose();
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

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

/* ---------- helpers ---------- */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function tex(canvas, color = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Height canvas -> tangent-space normal map. */
function normalFromHeight(hc, strength) {
  const w = hc.width;
  const h = hc.height;
  const src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, ctx] = makeCanvas(w, h);
  const out = ctx.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      out.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      out.data[i + 2] = (1 / len) * 0.5 * 255 + 127;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

/* ---------- textures ---------- */

/**
 * Snake skin. Canvas x runs along the body, y around it: belly at the top and bottom
 * edges, spine in the middle. Emerald flanks, deeper green back with a chain of pale
 * dorsal spots, a lemon-cream belly, and small diamond scales (colour + height).
 */
function makeSkin(k) {
  const W = 1024 * k;
  const Hh = 512 * k;
  const [c, ctx] = makeCanvas(W, Hh);
  const [hc, hx] = makeCanvas(W, Hh);
  const r = rng(7);
  // base colour around the body
  const g = ctx.createLinearGradient(0, 0, 0, Hh);
  const stops = [
    [0, '#f3e27a'],
    [0.08, '#e3d94e'],
    [0.12, '#5fb52a'],
    [0.18, '#0a9a3c'],
    [0.34, '#067a34'],
    [0.5, '#03582a'],
    [0.66, '#067a34'],
    [0.82, '#0a9a3c'],
    [0.88, '#5fb52a'],
    [0.92, '#e3d94e'],
    [1, '#f3e27a'],
  ];
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, Hh);
  hx.fillStyle = '#000';
  hx.fillRect(0, 0, W, Hh);

  // diamond scales on the back and flanks
  const sx = 22 * k;
  const sy = 17 * k;
  for (let row = 0; row * sy < Hh + sy; row++) {
    const y = row * sy;
    const v = y / Hh;
    const belly = v < 0.1 || v > 0.9;
    if (belly) continue;
    for (let col = -1; col * sx < W + sx; col++) {
      const x = col * sx + (row % 2) * sx * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y - sy * 0.62);
      ctx.lineTo(x + sx * 0.5, y);
      ctx.lineTo(x, y + sy * 0.62);
      ctx.lineTo(x - sx * 0.5, y);
      ctx.closePath();
      const light = 0.5 + r() * 0.5;
      ctx.fillStyle = `rgba(${170 + light * 60},255,${120 + light * 60},${0.04 + r() * 0.08})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(3,60,30,0.38)';
      ctx.lineWidth = 1.3 * k;
      ctx.stroke();
      // height: raised scale with a soft dome
      const rg = hx.createRadialGradient(x, y - sy * 0.12, 0, x, y, sx * 0.55);
      rg.addColorStop(0, '#fff');
      rg.addColorStop(0.7, '#9a9a9a');
      rg.addColorStop(1, '#202020');
      hx.fillStyle = rg;
      hx.beginPath();
      hx.moveTo(x, y - sy * 0.55);
      hx.lineTo(x + sx * 0.45, y);
      hx.lineTo(x, y + sy * 0.55);
      hx.lineTo(x - sx * 0.45, y);
      hx.closePath();
      hx.fill();
    }
  }
  // ventral plates on the belly (both edges)
  for (let x = 0; x < W; x += 30 * k) {
    for (const [y0, y1] of [
      [0, Hh * 0.1],
      [Hh * 0.9, Hh],
    ]) {
      ctx.strokeStyle = 'rgba(150,140,40,0.35)';
      ctx.lineWidth = 1.5 * k;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
      const lg = hx.createLinearGradient(x, 0, x + 30 * k, 0);
      lg.addColorStop(0, '#333');
      lg.addColorStop(0.35, '#ddd');
      lg.addColorStop(1, '#555');
      hx.fillStyle = lg;
      hx.fillRect(x, y0, 30 * k, y1 - y0);
    }
  }
  // dorsal chain of pale spots (green tree python style), and a few cream flecks
  for (let x = 40 * k; x < W; x += 128 * k) {
    const y = Hh * 0.5 + (r() - 0.5) * 18 * k;
    ctx.fillStyle = 'rgba(245,255,225,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, 9 * k, 6 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(3,70,35,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + 40 * k, y, 7 * k, 10 * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 70; i++) {
    const x = r() * W;
    const y = Hh * (0.25 + r() * 0.5);
    ctx.fillStyle = `rgba(250,255,200,${0.25 + r() * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, (1.5 + r() * 2.5) * k, 0, Math.PI * 2);
    ctx.fill();
  }
  return { map: tex(c), normal: tex(normalFromHeight(hc, 2.2), false) };
}

function makeBark(k) {
  const W = 512 * k;
  const H = 256 * k;
  const [c, ctx] = makeCanvas(W, H);
  const [hc, hx] = makeCanvas(W, H);
  const r = rng(11);
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(0, 0, W, H);
  hx.fillStyle = '#808080';
  hx.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const y = r() * H;
    const x = r() * W;
    const len = (40 + r() * 140) * k;
    const shade = r();
    ctx.strokeStyle = shade > 0.5 ? `rgba(160,120,80,${0.25 + r() * 0.3})` : `rgba(40,25,15,${0.3 + r() * 0.3})`;
    ctx.lineWidth = (1 + r() * 4) * k;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 8, x + len * 0.6, y + (r() - 0.5) * 8, x + len, y);
    ctx.stroke();
    hx.strokeStyle = shade > 0.5 ? '#c8c8c8' : '#303030';
    hx.lineWidth = ctx.lineWidth;
    hx.beginPath();
    hx.moveTo(x, y);
    hx.lineTo(x + len, y);
    hx.stroke();
  }
  // moss on the top (canvas y around 0.25 .. 0.75 is the upper side, see branch UVs)
  for (let i = 0; i < 900; i++) {
    const x = r() * W;
    const y = H * (0.5 + (r() - 0.5) * 0.55 * (0.4 + r()));
    ctx.fillStyle = `hsla(${85 + r() * 30},${55 + r() * 25}%,${32 + r() * 25}%,${0.35 + r() * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, (2 + r() * 6) * k, 0, Math.PI * 2);
    ctx.fill();
    hx.fillStyle = 'rgba(255,255,255,0.5)';
    hx.beginPath();
    hx.arc(x, y, (2 + r() * 5) * k, 0, Math.PI * 2);
    hx.fill();
  }
  const map = tex(c);
  const normal = tex(normalFromHeight(hc, 3), false);
  [map, normal].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  });
  return { map, normal };
}

function makeLeafTex(k, base, edge) {
  const W = 256 * k;
  const H = 128 * k;
  const [c, ctx] = makeCanvas(W, H);
  ctx.translate(0, H / 2);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.bezierCurveTo(W * 0.25, -H * 0.62, W * 0.7, -H * 0.5, W - 2, 0);
  ctx.bezierCurveTo(W * 0.7, H * 0.5, W * 0.25, H * 0.62, 2, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, edge);
  g.addColorStop(0.45, base);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const rg = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  rg.addColorStop(0, 'rgba(255,255,220,0.18)');
  rg.addColorStop(0.5, 'rgba(255,255,255,0)');
  rg.addColorStop(1, 'rgba(0,40,20,0.22)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, -H / 2, W, H);
  ctx.strokeStyle = 'rgba(235,255,200,0.55)';
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.stroke();
  ctx.lineWidth = 1 * k;
  ctx.strokeStyle = 'rgba(225,255,190,0.3)';
  for (let x = W * 0.08; x < W * 0.92; x += W * 0.07) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + W * 0.06, s * H * 0.15, x + W * 0.12, s * H * 0.36);
      ctx.stroke();
    }
  }
  ctx.restore();
  return tex(c);
}

function makePetalTex(k, tint) {
  const W = 128 * k;
  const H = 64 * k;
  const [c, ctx] = makeCanvas(W, H);
  ctx.translate(0, H / 2);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(W * 0.3, -H * 0.2, W * 0.75, -H * 0.62, W * 0.97, -H * 0.1);
  ctx.bezierCurveTo(W * 1.02, H * 0.25, W * 0.6, H * 0.45, 0, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#ffc21a');
  g.addColorStop(0.32, '#ffe07a');
  g.addColorStop(0.55, tint);
  g.addColorStop(1, tint);
  ctx.fillStyle = g;
  ctx.fill();
  return tex(c);
}

function makeWingTex(k, a, b) {
  const S = 128 * k;
  const [c, ctx] = makeCanvas(S, S);
  ctx.beginPath();
  ctx.moveTo(0, S * 0.5);
  ctx.bezierCurveTo(S * 0.2, S * 0.02, S * 0.95, S * 0.0, S * 0.96, S * 0.35);
  ctx.bezierCurveTo(S * 0.98, S * 0.55, S * 0.6, S * 0.55, S * 0.55, S * 0.6);
  ctx.bezierCurveTo(S * 0.75, S * 0.75, S * 0.6, S * 0.98, S * 0.35, S * 0.92);
  ctx.bezierCurveTo(S * 0.15, S * 0.85, S * 0.05, S * 0.7, 0, S * 0.5);
  ctx.closePath();
  const g = ctx.createRadialGradient(0, S * 0.5, 0, 0, S * 0.5, S);
  g.addColorStop(0, b);
  g.addColorStop(0.55, a);
  g.addColorStop(0.8, '#0a1a2a');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  [
    [0.82, 0.2],
    [0.88, 0.3],
    [0.75, 0.12],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(S * x, S * y, 2.5 * k, 0, Math.PI * 2);
    ctx.fill();
  });
  return tex(c);
}

function makeGlowTex() {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,246,200,0.8)');
  g.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return tex(c);
}

function makeShaftTex() {
  const [c, ctx] = makeCanvas(64, 256);
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, 'rgba(255,240,190,0)');
  g.addColorStop(0.5, 'rgba(255,240,190,1)');
  g.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  ctx.globalCompositeOperation = 'destination-in';
  const v = ctx.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(0,0,0,1)');
  v.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 64, 256);
  return tex(c);
}

/** Luminous morning-forest backdrop: warm sun glow, teal haze, pale trunks, bokeh. */
function makeBackdrop(k) {
  const W = 1024 * k;
  const H = 512 * k;
  const [c, ctx] = makeCanvas(W, H);
  const r = rng(3);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#fbf8dc');
  g.addColorStop(0.3, '#c8efd6');
  g.addColorStop(0.65, '#7fd0b0');
  g.addColorStop(1, '#4aa886');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const sun = ctx.createRadialGradient(W * 0.78, H * 0.12, 0, W * 0.78, H * 0.12, W * 0.5);
  sun.addColorStop(0, 'rgba(255,250,215,1)');
  sun.addColorStop(0.25, 'rgba(255,226,150,0.55)');
  sun.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);
  ctx.filter = `blur(${6 * k}px)`;
  for (let i = 0; i < 9; i++) {
    const x = r() * W;
    const w = (10 + r() * 30) * k;
    ctx.fillStyle = `rgba(${90 + r() * 40},${160 + r() * 40},${130 + r() * 30},${0.2 + r() * 0.2})`;
    ctx.fillRect(x, 0, w, H);
  }
  ctx.filter = `blur(${12 * k}px)`;
  for (let i = 0; i < 40; i++) {
    const x = r() * W;
    const y = r() * H * 0.5;
    ctx.fillStyle = `rgba(${70 + r() * 60},${150 + r() * 50},${90 + r() * 40},${0.22 + r() * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(x, y, (40 + r() * 90) * k, (20 + r() * 40) * k, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.filter = `blur(${2 * k}px)`;
  for (let i = 0; i < 70; i++) {
    const x = W * (0.35 + r() * 0.65);
    const y = r() * H * 0.75;
    const rad = (4 + r() * 18) * k;
    ctx.fillStyle = r() > 0.4 ? `rgba(255,244,200,${0.18 + r() * 0.35})` : `rgba(210,255,230,${0.15 + r() * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.filter = 'none';
  return tex(c);
}

/** Transparent layer of blurred foliage (for haze layers and foreground DOF). */
function makeFoliageLayer(k, seed, { blur, hue, light, alpha, count, band }) {
  const W = 1024 * k;
  const H = 512 * k;
  const [c, ctx] = makeCanvas(W, H);
  const r = rng(seed);
  ctx.filter = `blur(${blur * k}px)`;
  for (let i = 0; i < count; i++) {
    const x = r() * W;
    const y = H * (band[0] + r() * (band[1] - band[0]));
    const len = (60 + r() * 120) * k;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r() * Math.PI * 2);
    ctx.fillStyle = `hsla(${hue + r() * 30},${50 + r() * 30}%,${light + r() * 14}%,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.filter = 'none';
  return tex(c);
}

/* ---------- geometry ---------- */

/** Curved leaf plane: base at origin, tip at +x, gentle cup and droop. */
function leafGeometry() {
  const g = new THREE.PlaneGeometry(1, 0.5, 14, 4);
  g.translate(0.5, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setZ(i, -0.18 * x * x + 0.35 * y * y);
  }
  g.computeVertexNormals();
  return g;
}

function petalGeometry() {
  const g = new THREE.PlaneGeometry(1, 0.5, 8, 3);
  g.translate(0.5, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setZ(i, 0.25 * x * x - 0.1 * x + 0.3 * y * y);
  }
  g.computeVertexNormals();
  return g;
}

/** Unit sphere -> friendly python head: long axis +z, broad cheeks, rounded snout, cream lips. */
function headGeometry(seg) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const col = new Float32Array(p.count * 3);
  const top = new THREE.Color('#045e2c');
  const side = new THREE.Color('#0a9a3c');
  const lip = new THREE.Color('#efe27c');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const yN = v.y;
    const front = Math.max(0, v.z);
    const back = Math.max(0, -v.z);
    v.x *= 0.6 * (1 - 0.3 * front * front) * (1 - 0.45 * back * back) * (1 + 0.08 * (1 - Math.abs(v.z)));
    v.y *= (v.y > 0 ? 0.44 * (1 - 0.18 * front * front) : 0.34) * (1 - 0.3 * back * back);
    v.y -= 0.05 * front * front;
    v.z *= 1;
    p.setXYZ(i, v.x, v.y, v.z);
    c.copy(top)
      .lerp(side, smooth(0.6, 0.1, yN))
      .lerp(lip, smooth(-0.05, -0.35, yN));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/* ---------- scene ---------- */

/**
 * @param {HTMLElement} container
 * @param {{variant?: 'hero'|'compact', label?: string, lowPower?: boolean}} [opts]
 */
export function createSnake(container, opts = {}) {
  const variant = opts.variant ?? 'hero';
  const compact = variant === 'compact';
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;
  const lowPower = opts.lowPower ?? isLowPower();
  const fixedT = parseFloat(new URLSearchParams(location.search).get('scene_t'));
  const frozen = Number.isFinite(fixedT);
  const k = lowPower || compact ? 1 : 2;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !lowPower, alpha: false, powerPreference: 'high-performance' });
  } catch {
    container.classList.add('snake--no-webgl');
    return { ok: false, recoil() {}, setPaused() {}, dispose() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const shadows = !lowPower;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'snake-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', opts.label ?? 'A green tree python resting on a branch. Decorative.');
  container.appendChild(canvas);

  const textures = [];
  const T = (t) => (textures.push(t), t);

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color('#b9e6cf');
  scene.fog = new THREE.Fog(fogColor, 11, 40);
  scene.background = fogColor;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  /* lights */
  scene.add(new THREE.HemisphereLight('#fff3cf', '#2f7a4c', 0.75));
  const key = new THREE.DirectionalLight('#ffd590', 2.8);
  key.position.set(4, 6.5, 5);
  key.castShadow = shadows;
  if (shadows) {
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    key.shadow.radius = 5;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
  }
  scene.add(key);
  const rim = new THREE.DirectionalLight('#c9fff0', 2.6);
  rim.position.set(-4, 2.5, -5);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#a8e6ff', 0.7);
  fill.position.set(-5, 0.5, 4);
  scene.add(fill);

  /* backdrop + haze layers */
  const backdropMat = new THREE.MeshBasicMaterial({ map: T(makeBackdrop(k)), fog: false, toneMapped: false, depthWrite: false });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backdropMat);
  backdrop.position.z = -30;
  scene.add(backdrop);
  const layers = [
    { z: -14, seed: 21, o: { blur: 7, hue: 115, light: 52, alpha: 0.45, count: 60, band: [0, 0.4] } },
    { z: -7, seed: 33, o: { blur: 4, hue: 105, light: 42, alpha: 0.6, count: 40, band: [0.0, 0.25] } },
  ].map(({ z, seed, o }) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: T(makeFoliageLayer(k, seed, o)), transparent: true, depthWrite: false })
    );
    m.position.z = z;
    m.userData.z = z;
    scene.add(m);
    return m;
  });

  /* light shafts */
  const shaftTex = T(makeShaftTex());
  const shafts = [];
  for (let i = 0; i < (compact ? 2 : 5); i++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: shaftTex,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    m.scale.set(0.8 + i * 0.35, 16, 1);
    m.position.set(1.2 + i * 1.3, 4, -4 - i * 1.2);
    m.rotation.z = 0.42;
    m.userData.phase = i * 1.7;
    scene.add(m);
    shafts.push(m);
  }

  /* branch */
  const branchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6, -0.95, -1.0),
    new THREE.Vector3(-3, -0.55, -0.15),
    new THREE.Vector3(-0.5, -0.38, 0.1),
    new THREE.Vector3(2, -0.22, -0.1),
    new THREE.Vector3(4.2, 0.15, -0.7),
    new THREE.Vector3(6.5, 0.7, -1.6),
  ]);
  const BR = 0.17;
  const branchR = (u) => BR * lerp(1.25, 0.6, u);
  const bark = makeBark(k);
  T(bark.map);
  T(bark.normal);
  bark.map.repeat.set(6, 1);
  bark.normal.repeat.set(6, 1);
  const branchGeo = (() => {
    const N = lowPower ? 90 : 160;
    const R = lowPower ? 14 : 22;
    const g = new THREE.TubeGeometry(branchCurve, N, 1, R, false);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const v = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const c = branchCurve.getPointAt(u);
      for (let j = 0; j <= R; j++) {
        const idx = i * (R + 1) + j;
        v.fromBufferAttribute(n, idx);
        const bump = 1 + 0.06 * Math.sin(u * 60 + j) * Math.sin(u * 23);
        p.setXYZ(idx, c.x + v.x * branchR(u) * bump, c.y + v.y * branchR(u) * bump, c.z + v.z * branchR(u) * bump);
      }
    }
    g.computeVertexNormals();
    return g;
  })();
  const branchMat = new THREE.MeshStandardMaterial({
    map: bark.map,
    normalMap: bark.normal,
    roughness: 0.85,
    color: '#ffffff',
    envMapIntensity: 0.6,
  });
  const branch = new THREE.Mesh(branchGeo, branchMat);
  branch.castShadow = branch.receiveShadow = shadows;
  scene.add(branch);
  // a side twig
  const twigCurve = new THREE.CatmullRomCurve3([
    branchCurve.getPointAt(0.66),
    new THREE.Vector3(2.4, 0.4, -0.5),
    new THREE.Vector3(2.7, 1.3, -0.9),
    new THREE.Vector3(2.6, 2.1, -1.2),
  ]);
  const twig = new THREE.Mesh(new THREE.TubeGeometry(twigCurve, 40, 0.06, 10, false), branchMat);
  twig.castShadow = shadows;
  scene.add(twig);

  /* leaves, dew drops */
  const leafGeo = leafGeometry();
  const leafMats = [
    ['#2ea83c', '#13702e'],
    ['#5cc23f', '#2a8a34'],
    ['#168a46', '#0a5530'],
  ].map(
    ([a, b]) =>
      new THREE.MeshStandardMaterial({
        map: T(makeLeafTex(k, a, b)),
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        roughness: 0.42,
        envMapIntensity: 0.9,
      })
  );
  const dewMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0,
    envMapIntensity: 3,
    specularIntensity: 1,
  });
  const dewGeo = new THREE.SphereGeometry(1, 16, 12);
  const leaves = [];
  const r = rng(5);
  function addLeaf(origin, yaw, pitch, roll, len, mi) {
    const m = new THREE.Mesh(leafGeo, leafMats[mi]);
    m.position.copy(origin);
    // roll = direction in the picture plane (0 right, PI left), pitch leans the blade back to catch light
    m.rotation.set(pitch, yaw, roll, 'YXZ');
    m.scale.setScalar(len);
    m.castShadow = shadows;
    m.receiveShadow = shadows;
    m.userData.base = m.rotation.clone();
    m.userData.phase = r() * 6;
    scene.add(m);
    leaves.push(m);
    if (r() > 0.35) {
      const d = new THREE.Mesh(dewGeo, dewMat);
      d.position.set(0.55 + r() * 0.3, (r() - 0.5) * 0.12, 0.03);
      d.scale.setScalar(0.022 + r() * 0.012);
      m.add(d);
    }
    return m;
  }
  const leafSpots = [
    // u, yaw, pitch, roll, size, material
    [0.1, 0.3, -0.9, Math.PI + 0.5, 1.3, 0],
    [0.15, -0.3, -0.6, Math.PI - 0.5, 1.1, 2],
    [0.22, 0.5, -1.1, Math.PI + 0.2, 0.9, 1],
    [0.27, -0.2, -0.5, -0.9, 0.8, 0],
    [0.6, 0.2, -0.7, 0.6, 1.0, 1],
    [0.64, -0.4, -1.0, -0.5, 1.1, 0],
    [0.7, 0.3, -0.6, 1.2, 0.95, 2],
    [0.76, -0.2, -0.9, 0.2, 1.25, 1],
    [0.83, 0.4, -0.5, -0.7, 1.0, 0],
    [0.9, -0.3, -0.8, 0.8, 1.15, 2],
  ];
  leafSpots.forEach(([u, yaw, pitch, roll, len, mi]) => {
    addLeaf(branchCurve.getPointAt(u), yaw, pitch, roll, len, mi);
  });
  // twig leaves
  for (let i = 0; i < 5; i++) {
    const p = twigCurve.getPointAt(0.35 + i * 0.15);
    addLeaf(p, (r() - 0.5) * 0.8, -0.8 + r() * 0.4, (i % 2 ? 0.5 : Math.PI - 0.5) + (r() - 0.5) * 0.6, 0.7 + r() * 0.4, i % 3);
  }
  // the leaf the snake hides behind on ABSTAIN (front, right of the coil)
  if (compact) addLeaf(new THREE.Vector3(-0.1, -0.75, 0.9), -0.2, -0.35, 0.55, 1.4, 1);

  /* frangipani flowers */
  const petalGeo = petalGeometry();
  const petalMats = ['#fffaf0', '#ffd9e6'].map(
    (tint) =>
      new THREE.MeshStandardMaterial({
        map: T(makePetalTex(k, tint)),
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 0.5,
        envMapIntensity: 0.8,
        emissive: new THREE.Color('#fff2d6'),
        emissiveIntensity: 0.18,
      })
  );
  const flowers = [];
  function addFlower(pos, size, mi, tiltX, tiltZ) {
    const f = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const pet = new THREE.Mesh(petalGeo, petalMats[mi]);
      pet.rotation.set(0, 0, (i / 5) * Math.PI * 2);
      pet.rotateY(-0.35);
      pet.castShadow = shadows;
      f.add(pet);
    }
    f.position.copy(pos);
    f.rotation.set(tiltX, 0, tiltZ);
    f.scale.setScalar(size);
    f.userData.phase = r() * 6;
    scene.add(f);
    flowers.push(f);
  }
  addFlower(new THREE.Vector3(2.75, 0.02, 0.3), 0.4, 0, -0.35, -0.2);
  addFlower(new THREE.Vector3(3.35, 0.28, 0.0), 0.32, 1, -0.25, 0.4);
  addFlower(new THREE.Vector3(-2.35, -0.42, 0.4), 0.36, 0, -0.4, 0.3);
  addFlower(new THREE.Vector3(-2.95, -0.55, 0.15), 0.28, 1, -0.3, -0.3);
  if (!compact) addFlower(new THREE.Vector3(2.55, 1.45, -0.6), 0.3, 0, -0.2, -0.5);

  /* butterflies */
  const butterflies = [];
  const wingSets = [
    ['#1e88ff', '#7fe3ff'],
    ['#ff9a1f', '#ffe07a'],
  ];
  (compact ? wingSets.slice(0, 1) : wingSets).forEach(([a, b], i) => {
    const wt = T(makeWingTex(k, a, b));
    const mat = new THREE.MeshStandardMaterial({ map: wt, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.1 });
    const bfly = new THREE.Group();
    const wg = new THREE.PlaneGeometry(0.2, 0.2);
    wg.translate(0.1, 0, 0);
    const L = new THREE.Mesh(wg, mat);
    const R = new THREE.Mesh(wg, mat);
    R.scale.x = -1;
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.07, 4, 8),
      new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.6 })
    );
    body.rotation.x = Math.PI / 2;
    bfly.add(L, R, body);
    bfly.userData = { L, R, phase: i * 2.3, i };
    scene.add(bfly);
    butterflies.push(bfly);
  });

  /* pollen / fireflies */
  const NP = compact ? 40 : lowPower ? 90 : 260;
  const pollenPos = new Float32Array(NP * 3);
  const pollenSeed = [];
  for (let i = 0; i < NP; i++) {
    pollenSeed.push([(r() - 0.5) * 12, (r() - 0.3) * 6, (r() - 0.6) * 8, r() * 6, 0.2 + r() * 0.5]);
  }
  const pollenGeo = new THREE.BufferGeometry();
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollen = new THREE.Points(
    pollenGeo,
    new THREE.PointsMaterial({
      map: T(makeGlowTex()),
      size: compact ? 0.07 : 0.085,
      color: '#ffe6a0',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      fog: false,
    })
  );
  scene.add(pollen);

  /* blurred foreground leaves (depth of field) */
  const fgTex = T(makeFoliageLayer(1, 77, { blur: 9, hue: 100, light: 34, alpha: 0.9, count: 8, band: [0.25, 0.75] }));
  const fgMat = new THREE.MeshBasicMaterial({ map: fgTex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
  const fgA = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), fgMat);
  const fgB = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), fgMat);
  fgB.rotation.z = Math.PI;
  scene.add(fgA, fgB);
  fgA.visible = fgB.visible = !compact;

  /* ---------- the snake ---------- */
  const RS = 0.15; // body radius
  const up = new THREE.Vector3(0, 1, 0);
  const pts = [];
  const hints = [];
  const uA = 0.31;
  const uB = 0.53;
  const turns = 2;
  const helixN = 260;
  const bFrame = (u) => {
    const c = branchCurve.getPointAt(u);
    const t = branchCurve.getTangentAt(u);
    const n = up.clone().addScaledVector(t, -t.dot(up)).normalize();
    const b = new THREE.Vector3().crossVectors(t, n);
    return { c, t, n, b };
  };
  // tail: hangs below the branch on the left with a soft curl, rising to the top of the branch
  const f0 = bFrame(uA);
  const tailCurve = new THREE.CatmullRomCurve3([
    f0.c.clone().add(new THREE.Vector3(-0.55, -0.95, 0.35)),
    f0.c.clone().add(new THREE.Vector3(-0.62, -0.55, 0.42)),
    f0.c.clone().add(new THREE.Vector3(-0.42, -0.1, 0.35)),
    f0.c.clone().add(new THREE.Vector3(-0.15, 0.22, 0.12)),
    f0.c.clone().addScaledVector(f0.n, branchR(uA) + RS * 0.92),
  ]);
  for (let i = 0; i < 60; i++) {
    pts.push(tailCurve.getPoint(i / 60));
    hints.push(new THREE.Vector3(0.3, -1, -0.4).normalize());
  }
  for (let i = 0; i <= helixN; i++) {
    const f = i / helixN;
    const u = lerp(uA, uB, f);
    const { c, n, b } = bFrame(u);
    const th = f * turns * Math.PI * 2;
    const dir = n.clone().multiplyScalar(Math.cos(th)).addScaledVector(b, Math.sin(th));
    pts.push(c.clone().addScaledVector(dir, branchR(u) + RS * 0.92));
    hints.push(dir.clone().negate());
  }
  // neck and head: rises from the top of the branch in a calm S, head facing camera-left
  const fe = bFrame(uB);
  const start = pts[pts.length - 1];
  const neckCurve = new THREE.CatmullRomCurve3([
    start.clone(),
    start.clone().add(new THREE.Vector3(0.35, 0.12, 0.12)),
    start.clone().add(new THREE.Vector3(0.62, 0.5, 0.28)),
    start.clone().add(new THREE.Vector3(0.48, 0.92, 0.45)),
    start.clone().add(new THREE.Vector3(0.12, 1.08, 0.6)),
    start.clone().add(new THREE.Vector3(-0.18, 1.08, 0.72)),
  ]);
  for (let i = 1; i <= 90; i++) {
    pts.push(neckCurve.getPoint(i / 90));
    const w = smooth(0, 0.3, i / 90);
    hints.push(fe.n.clone().negate().lerp(new THREE.Vector3(0, -1, 0.15), w).normalize());
  }
  const bodyCurve = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1), false, 'centripetal');
  // cumulative length fractions for hint lookup
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = cum[cum.length - 1];
  const hintAt = (u) => {
    const L = u * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < L) lo = mid;
      else hi = mid;
    }
    const t = (L - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
    return hints[lo].clone().lerp(hints[hi], t);
  };

  const NR = compact ? 260 : lowPower ? 300 : 520; // rings
  const NA = lowPower || compact ? 20 : 32; // around
  const ringC = [];
  const ringT = [];
  const ringBd = [];
  const ringSide = [];
  const ringW = []; // weight for head motion
  for (let i = 0; i <= NR; i++) {
    const u = i / NR;
    const c = bodyCurve.getPointAt(u);
    const t = bodyCurve.getTangentAt(u);
    const h = hintAt(u);
    const bd = h.addScaledVector(t, -h.dot(t)).normalize();
    ringC.push(c);
    ringT.push(t);
    ringBd.push(bd);
    ringSide.push(new THREE.Vector3().crossVectors(t, bd));
    ringW.push(smooth(0.8, 1, u));
  }
  const radius = (u) => {
    const tail = Math.pow(smooth(0, 0.3, u), 0.75);
    const neck = 1 - 0.2 * smooth(0.9, 0.985, u);
    return RS * Math.max(0.06, tail) * neck * (1 + 0.06 * Math.sin(u * 9) * smooth(0.2, 0.5, u));
  };
  const skin = makeSkin(k);
  T(skin.map);
  T(skin.normal);
  [skin.map, skin.normal].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  });
  const lengthRepeat = Math.round(total / (2 * Math.PI * RS * 2));
  const bodyGeo = new THREE.BufferGeometry();
  const vCount = (NR + 1) * (NA + 1);
  const posArr = new Float32Array(vCount * 3);
  const nrmArr = new Float32Array(vCount * 3);
  const uvArr = new Float32Array(vCount * 2);
  const idx = [];
  for (let i = 0; i <= NR; i++) {
    for (let j = 0; j <= NA; j++) {
      uvArr.set([(i / NR) * lengthRepeat, j / NA], (i * (NA + 1) + j) * 2);
      if (i < NR && j < NA) {
        const a = i * (NA + 1) + j;
        const b = a + NA + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  bodyGeo.setIndex(idx);
  bodyGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  bodyGeo.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));
  bodyGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skin.map,
    normalMap: skin.normal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.34,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.14,
    sheen: 0.25,
    sheenColor: new THREE.Color('#7dffb0'),
    sheenRoughness: 0.5,
    iridescence: lowPower ? 0 : 0.18,
    iridescenceThicknessMinimum: 200,
    iridescenceThicknessMaximum: 420,
    iridescenceIOR: 1.35,
    envMapIntensity: 0.7,
  });
  const body = new THREE.Mesh(bodyGeo, skinMat);
  body.castShadow = body.receiveShadow = shadows;
  body.frustumCulled = false;
  scene.add(body);
  // tail tip cap
  const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), skinMat);
  tip.castShadow = shadows;
  scene.add(tip);

  // head
  const HL = RS * 2.2; // half length
  const headMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    normalMap: skin.normal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    iridescence: 0,
    envMapIntensity: 0.7,
  });
  const head = new THREE.Group();
  const headMesh = new THREE.Mesh(headGeometry(lowPower ? 36 : 56), headMat);
  headMesh.scale.setScalar(HL);
  headMesh.castShadow = shadows;
  head.add(headMesh);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: '#1b1307',
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0,
    envMapIntensity: 2.6,
  });
  const ringMat = new THREE.MeshStandardMaterial({ color: '#e8c25a', roughness: 0.35, metalness: 0.2 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    const er = HL * 0.2;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(er, 24, 18), eyeMat);
    const iris = new THREE.Mesh(new THREE.TorusGeometry(er * 0.98, er * 0.16, 8, 28), ringMat);
    iris.rotation.y = Math.PI / 2;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(er * 0.24, 10, 8), glintMat);
    glint.position.set(s * er * 0.75, er * 0.45, er * 0.35);
    eye.add(ball, iris, glint);
    eye.position.set(s * HL * 0.47, HL * 0.17, HL * 0.42);
    eye.rotation.y = s * 0.25;
    head.add(eye);
  }
  scene.add(head);

  /* ---------- animation state ---------- */
  let retreat = 0;
  let retreatTarget = 0;
  let retreatVel = 0;
  const tmp = new THREE.Vector3();
  const off = new THREE.Vector3();
  const dir = new THREE.Vector3();

  function headOffset(t, out) {
    out.set(Math.sin(t * 0.55) * 0.045, Math.sin(t * 0.37 + 1) * 0.03, Math.cos(t * 0.45) * 0.04);
    out.x += retreat * -0.2;
    out.y += retreat * -1.05;
    out.z += retreat * -0.25;
    return out;
  }

  function updateSnake(t) {
    const breath = 1 + (reduced ? 0 : 0.022 * Math.sin(t * 1.1));
    headOffset(t, off);
    for (let i = 0; i <= NR; i++) {
      const u = i / NR;
      const w = ringW[i];
      const rr = radius(u) * (u > 0.25 && u < 0.92 ? breath : 1);
      const cx = ringC[i].x + off.x * w * w;
      const cy = ringC[i].y + off.y * w * w;
      const cz = ringC[i].z + off.z * w * w;
      for (let j = 0; j <= NA; j++) {
        const a = (j / NA) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        dir.copy(ringBd[i]).multiplyScalar(ca).addScaledVector(ringSide[i], sa);
        // slightly flattened belly
        const flat = ca > 0 ? 1 - 0.18 * ca * ca : 1;
        const n = (i * (NA + 1) + j) * 3;
        posArr[n] = cx + dir.x * rr * flat;
        posArr[n + 1] = cy + dir.y * rr * flat;
        posArr[n + 2] = cz + dir.z * rr * flat;
        nrmArr[n] = dir.x;
        nrmArr[n + 1] = dir.y;
        nrmArr[n + 2] = dir.z;
      }
    }
    bodyGeo.attributes.position.needsUpdate = true;
    bodyGeo.attributes.normal.needsUpdate = true;
    bodyGeo.computeBoundingSphere();
    tip.position.copy(ringC[0]);
    tip.scale.setScalar(radius(0) * 1.02);

    // head: continues the last ring along its tangent
    const last = NR;
    const prev = NR - 6;
    const pL = tmp.copy(ringC[last]).addScaledVector(off, ringW[last] ** 2);
    const pP = new THREE.Vector3().copy(ringC[prev]).addScaledVector(off, ringW[prev] ** 2);
    const fwd = pL.clone().sub(pP).normalize();
    fwd.y -= retreat * 0.6;
    fwd.normalize();
    const upv = ringBd[last].clone().negate();
    upv.addScaledVector(fwd, -upv.dot(fwd)).normalize();
    const side = new THREE.Vector3().crossVectors(upv, fwd);
    const m = new THREE.Matrix4().makeBasis(side, upv, fwd);
    head.quaternion.setFromRotationMatrix(m);
    // gentle curious tilt
    head.rotateZ(Math.sin(t * 0.31) * 0.08);
    head.rotateX(-0.08 + Math.sin(t * 0.23) * 0.05);
    head.position.copy(pL).addScaledVector(fwd, HL * 0.5).addScaledVector(upv, HL * 0.04);
  }

  const target = new THREE.Vector3(-0.15, 0.2, 0.2);
  const camBase = new THREE.Vector3();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const fgBase = { ax: 0, ay: 0, bx: 0, by: 0, d: 2 };

  function updateScene(t, dt) {
    const still = reduced || frozen;
    // pointer parallax (eased) + slow orbit drift
    const ease = still ? 1 : 1 - Math.exp(-dt * 2.5);
    pointer.sx += ((still ? 0 : pointer.x) - pointer.sx) * ease;
    pointer.sy += ((still ? 0 : pointer.y) - pointer.sy) * ease;
    const drift = Math.sin(t * 0.09) * 0.5;
    camera.position.copy(camBase);
    camera.position.x += drift + pointer.sx * 0.55;
    camera.position.y += Math.sin(t * 0.07 + 1) * 0.15 - pointer.sy * 0.3;
    camera.position.z += Math.cos(t * 0.09) * 0.2;
    camera.lookAt(target);
    // foreground leaves follow the camera at a fixed depth (strong parallax against the snake)
    fgA.position.set(fgBase.ax, fgBase.ay, 0).applyQuaternion(camera.quaternion).add(camera.position);
    fgB.position.set(fgBase.bx, fgBase.by, 0).applyQuaternion(camera.quaternion).add(camera.position);
    fgA.position.addScaledVector(camera.getWorldDirection(tmp), fgBase.d);
    fgB.position.addScaledVector(camera.getWorldDirection(tmp), fgBase.d);
    fgA.position.x -= pointer.sx * 0.12;
    fgB.position.x -= pointer.sx * 0.12;
    fgA.quaternion.copy(camera.quaternion);
    fgB.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI));

    shafts.forEach((s) => {
      s.material.opacity = 0.14 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.25 + s.userData.phase));
    });
    leaves.forEach((l) => {
      l.rotation.x = l.userData.base.x + Math.sin(t * 0.8 + l.userData.phase) * 0.035;
      l.rotation.z = l.userData.base.z + Math.sin(t * 0.6 + l.userData.phase) * 0.03;
    });
    flowers.forEach((f) => {
      f.rotation.y = Math.sin(t * 0.5 + f.userData.phase) * 0.06;
    });
    butterflies.forEach((b) => {
      const { L, R, phase, i } = b.userData;
      const tt = t * 0.22 + phase;
      const cx = i === 0 ? 2.2 : -2.4;
      b.position.set(cx + Math.sin(tt) * 0.9, 0.9 + Math.sin(tt * 1.7) * 0.35 + i * 0.4, 0.4 + Math.cos(tt) * 0.6);
      b.rotation.set(0.2, -Math.cos(tt) * 1.2 + Math.PI / 2, 0);
      const flap = Math.sin(t * 9 + phase) * 0.9;
      L.rotation.y = flap;
      R.rotation.y = -flap;
    });
    for (let i = 0; i < NP; i++) {
      const [x, y, z, ph, sp] = pollenSeed[i];
      pollenPos[i * 3] = x + Math.sin(t * 0.2 * sp + ph) * 0.4;
      pollenPos[i * 3 + 1] = ((y + t * 0.06 * sp + 3) % 6) - 2;
      pollenPos[i * 3 + 2] = z + Math.cos(t * 0.17 * sp + ph) * 0.3;
    }
    pollenGeo.attributes.position.needsUpdate = true;

    // critically damped retreat (about 1.6 s)
    const w = 3.2;
    if (dt > 0) {
      const acc = w * w * (retreatTarget - retreat) - 2 * w * retreatVel;
      retreatVel += acc * dt;
      retreat = THREE.MathUtils.clamp(retreat + retreatVel * dt, 0, 1);
    }
    updateSnake(t);
  }

  let ready = false;
  function render() {
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      canvas.classList.add('is-ready');
      container.dataset.sceneReady = '1';
    }
  }

  let raf = 0;
  let paused = false;
  let inView = true;
  let visible = !document.hidden;
  let time = frozen ? fixedT : 6;
  let last = performance.now();
  let lastRender = 0;
  function frame(ts) {
    raf = 0;
    if (lowPower && ts - lastRender < 31) {
      schedule();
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
    if (!raf && !paused && visible && !reduced && !frozen) raf = requestAnimationFrame(frame);
  }
  const STILL_T = 6;
  function renderStill() {
    retreat = retreatTarget;
    retreatVel = 0;
    updateScene(frozen ? fixedT : STILL_T, 0);
    render();
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    // The snake is the star: its coil spans about half of a desktop hero, nearly all of a phone.
    const span = compact ? 3.2 : 3.6;
    const frac = compact ? 0.95 : aspect < 1 ? 0.98 : aspect < 1.6 ? 0.6 : 0.47;
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const wantW = span / frac;
    let D = wantW / (2 * tanH * aspect);
    if (aspect < 1) D = Math.min(D, 3.4 / (2 * tanH) / 0.55); // keep height in frame on tall phones
    D = THREE.MathUtils.clamp(D, 4, 16);
    const dirv = new THREE.Vector3(0.12, 0.2, 1).normalize();
    camBase.copy(target).addScaledVector(dirv, D);
    // fog only hazes what is behind the snake; the snake and branch stay crisp
    scene.fog.near = D + 2.5;
    scene.fog.far = D + 34;
    const cs = getComputedStyle(container);
    const fx = parseFloat(cs.getPropertyValue('--scene-fx')) || 0.5;
    const fy = parseFloat(cs.getPropertyValue('--scene-fy')) || 0.5;
    camera.setViewOffset(w, h, (0.5 - fx) * w, (0.5 - fy) * h, w, h);
    camera.updateProjectionMatrix();
    const cover = (m, dist, texAspect, extra = 1.5) => {
      const hh = 2 * tanH * dist * extra;
      const ww = hh * aspect;
      const W2 = Math.max(ww, hh * texAspect);
      m.scale.set(W2, W2 / texAspect, 1);
    };
    // planes sit on the camera's view ray so they always fill the frame
    const ray = target.clone().sub(camBase).normalize();
    const onRay = (m, dist) => m.position.copy(camBase).addScaledVector(ray, dist);
    cover(backdrop, D + 30, 2, 2.2);
    onRay(backdrop, D + 30);
    layers.forEach((m) => {
      cover(m, D - m.userData.z, 2, 2);
      onRay(m, D - m.userData.z);
      m.position.y += 2 * tanH * (D - m.userData.z) * 0.12;
    });
    const fd = 2;
    const fh = 2 * tanH * fd;
    const fw = fh * aspect;
    const sz = Math.max(fw, fh) * 0.42;
    fgA.scale.set(sz, sz, 1);
    fgB.scale.set(sz * 0.85, sz * 0.85, 1);
    fgBase.d = fd;
    fgBase.ax = -fw / 2 + sz * 0.12;
    fgBase.ay = -fh / 2 + sz * 0.1;
    fgBase.bx = fw / 2 - sz * 0.05;
    fgBase.by = fh / 2 - sz * 0.02;
    if (reduced || paused || frozen || !raf) renderStill();
  }

  /* events */
  const onPointer = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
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
  if (!compact) window.addEventListener('pointermove', onPointer, { passive: true });

  resize();
  renderStill();
  schedule();

  const api = {
    ok: true,
    recoil() {
      retreatTarget = 1;
      if (reduced || frozen) renderStill();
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
      window.removeEventListener('pointermove', onPointer);
      const geoms = new Set();
      const mats = new Set();
      scene.traverse((o) => {
        if (o.geometry) geoms.add(o.geometry);
        (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach((m) => mats.add(m));
      });
      geoms.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
  live.add(api);
  return api;
}
