import * as THREE from 'three';

export interface BotanicalMapSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(rgb: [number, number, number], a = 1): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;
}

/**
 * Generates realistic veined, velvety, ruffled petal albedo, bump, and alpha textures.
 */
export function createPetalMaps(options: {
  baseColor: string;
  midColor: string;
  tipColor: string;
  veinColor?: string;
  speckleColor?: string;
  ruffleEdge?: number;
  crinkleStrength?: number;
}): BotanicalMapSet {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  const aCtx = alphaCanvas.getContext('2d')!;

  const baseRgb = hexToRgb(options.baseColor);
  const midRgb = hexToRgb(options.midColor);
  const tipRgb = hexToRgb(options.tipColor);
  const veinRgb = hexToRgb(options.veinColor ?? options.baseColor);

  // Longitudinal organic gradient (from claw base at bottom y=size to ruffled tip at y=0)
  const grad = ctx.createLinearGradient(size * 0.5, size, size * 0.5, 0);
  grad.addColorStop(0, rgba(baseRgb, 1));
  grad.addColorStop(0.26, rgba(midRgb, 1));
  grad.addColorStop(0.82, rgba(tipRgb, 1));
  grad.addColorStop(1, rgba(tipRgb, 0.96));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft lateral velvety depth
  const radial = ctx.createRadialGradient(
    size * 0.5,
    size * 0.45,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.54
  );
  radial.addColorStop(0, 'rgba(255,255,255,0.12)');
  radial.addColorStop(0.65, 'rgba(255,255,255,0.0)');
  radial.addColorStop(1, 'rgba(30,10,12,0.12)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);

  // Bump base mid-gray
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  // Branching botanical veins from petal claw
  const veinCount = 22;
  for (let i = 0; i < veinCount; i++) {
    const t = i / (veinCount - 1) - 0.5; // -0.5 .. 0.5
    const startX = size * (0.5 + t * 0.16);
    const startY = size * 0.97;
    const midX = size * (0.5 + t * 0.58);
    const midY = size * 0.52;
    const endX = size * (0.5 + t * 0.94 + Math.sin(i * 3.1) * 0.03);
    const endY = size * (0.06 + Math.abs(t) * 0.12);

    ctx.strokeStyle = rgba(veinRgb, 0.14 + (1 - Math.abs(t)) * 0.1);
    ctx.lineWidth = 1.6 - Math.abs(t) * 0.8;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(startX + t * 40, size * 0.72, midX, midY, endX, endY);
    ctx.stroke();

    bCtx.strokeStyle = 'rgba(176,176,176,0.34)';
    bCtx.lineWidth = 2.0 - Math.abs(t) * 0.9;
    bCtx.beginPath();
    bCtx.moveTo(startX, startY);
    bCtx.bezierCurveTo(startX + t * 40, size * 0.72, midX, midY, endX, endY);
    bCtx.stroke();

    // Fine capillary sub-veins
    if (i % 2 === 0) {
      ctx.strokeStyle = rgba(veinRgb, 0.08);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.quadraticCurveTo(
        midX + t * 48,
        size * 0.34,
        endX + Math.sign(t || 1) * 24,
        endY + 34
      );
      ctx.stroke();
    }
  }

  // Optional crepe/crinkle folds (for poppies & sweet peas)
  const crinkle = options.crinkleStrength ?? 0.25;
  for (let i = 0; i < 42; i++) {
    const x = (i / 41) * size;
    const alpha = (0.04 + Math.sin(i * 1.9) * 0.025) * crinkle * 2.2;
    bCtx.strokeStyle = i % 2 === 0 ? `rgba(215,215,215,${alpha})` : `rgba(60,60,60,${alpha})`;
    bCtx.lineWidth = 3 + (i % 3);
    bCtx.beginPath();
    bCtx.moveTo(size * 0.5 + (x - size * 0.5) * 0.2, size);
    bCtx.quadraticCurveTo(x, size * 0.45, x + Math.sin(i * 2.4) * 14, 0);
    bCtx.stroke();
  }

  // Micro-cellular velvet speckle
  for (let i = 0; i < 900; i++) {
    const px = ((i * 7919) % 1000) * 0.001 * size;
    const py = ((i * 104729) % 1000) * 0.001 * size;
    const light = i % 2 === 0;
    bCtx.fillStyle = light ? 'rgba(155,155,155,0.18)' : 'rgba(95,95,95,0.18)';
    bCtx.fillRect(px, py, 2, 2);
  }

  // Optional botanical throat speckles (orchids/hellebores)
  if (options.speckleColor) {
    const spRgb = hexToRgb(options.speckleColor);
    for (let i = 0; i < 65; i++) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = Math.sqrt(i / 65) * size * 0.24;
      const sx = size * 0.5 + Math.cos(a) * r;
      const sy = size * 0.72 + Math.sin(a) * r * 0.7;
      ctx.fillStyle = rgba(spRgb, 0.55);
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Delicate organic petal alpha silhouette
  aCtx.fillStyle = '#000000';
  aCtx.fillRect(0, 0, size, size);

  const ruffle = options.ruffleEdge ?? 0.032;
  aCtx.fillStyle = '#ffffff';
  aCtx.beginPath();
  const steps = 96;
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    // Heart-ovate botanical petal silhouette
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    // Wider near top (cosA < 0 in canvas coords -> y smaller), tapered claw at bottom
    const topBias = 0.5 - 0.5 * cosA; // 0 at bottom, 1 at top
    const widthScale = 0.2 + 0.78 * Math.pow(topBias, 0.45);
    const wave =
      1 +
      Math.sin(angle * 7) * ruffle * 0.65 +
      Math.cos(angle * 13) * ruffle * 0.35;
    const x = size * 0.5 + sinA * size * 0.46 * widthScale * wave;
    const y = size * 0.51 - cosA * size * 0.46 * wave;
    if (i === 0) aCtx.moveTo(x, y);
    else aCtx.lineTo(x, y);
  }
  aCtx.closePath();
  aCtx.fill();

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const alphaMap = new THREE.CanvasTexture(alphaCanvas);

  return { map, bumpMap, alphaMap };
}

/**
 * Generates realistic veined botanical foliage textures.
 */
export function createLeafMaps(leafColor: string, serrated = false): BotanicalMapSet {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;

  const alpha = document.createElement('canvas');
  alpha.width = size;
  alpha.height = size;
  const aCtx = alpha.getContext('2d')!;

  const rgb = hexToRgb(leafColor);
  const dark: [number, number, number] = [
    Math.max(0, rgb[0] - 28),
    Math.max(0, rgb[1] - 26),
    Math.max(0, rgb[2] - 22),
  ];
  const light: [number, number, number] = [
    Math.min(255, rgb[0] + 24),
    Math.min(255, rgb[1] + 26),
    Math.min(255, rgb[2] + 18),
  ];

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, rgba(dark, 1));
  grad.addColorStop(0.55, rgba(rgb, 1));
  grad.addColorStop(1, rgba(light, 1));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  // Midrib
  ctx.strokeStyle = rgba(light, 0.45);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.98);
  ctx.lineTo(size * 0.5, size * 0.06);
  ctx.stroke();

  bCtx.strokeStyle = 'rgb(200,200,200)';
  bCtx.lineWidth = 3.5;
  bCtx.beginPath();
  bCtx.moveTo(size * 0.5, size * 0.98);
  bCtx.lineTo(size * 0.5, size * 0.06);
  bCtx.stroke();

  // Pinnate lateral veins
  for (let i = 1; i <= 7; i++) {
    const y = size * (0.88 - i * 0.11);
    const span = size * (0.34 - Math.abs(i - 3.5) * 0.05);
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = rgba(light, 0.25);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, y);
      ctx.quadraticCurveTo(size * 0.5 + dir * span * 0.55, y - 6, size * 0.5 + dir * span, y - 22);
      ctx.stroke();

      bCtx.strokeStyle = 'rgba(175,175,175,0.5)';
      bCtx.lineWidth = 1.6;
      bCtx.beginPath();
      bCtx.moveTo(size * 0.5, y);
      bCtx.quadraticCurveTo(size * 0.5 + dir * span * 0.55, y - 6, size * 0.5 + dir * span, y - 22);
      bCtx.stroke();
    }
  }

  // Leaf silhouette alpha
  aCtx.fillStyle = '#000';
  aCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#fff';
  aCtx.beginPath();
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const serration = serrated ? 1 + 0.06 * Math.sin(t * 22) : 1;
    const taper = 0.72 + 0.28 * Math.sin(t * 0.5);
    const x = size * 0.5 + sinT * size * 0.34 * taper * serration;
    const y = size * 0.5 - cosT * size * 0.47;
    if (i === 0) aCtx.moveTo(x, y);
    else aCtx.lineTo(x, y);
  }
  aCtx.closePath();
  aCtx.fill();

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bump);
  const alphaMap = new THREE.CanvasTexture(alpha);
  return { map, bumpMap, alphaMap };
}

/**
 * Generates artisanal cotton-rag / mulberry / kraft florist wrapping paper textures.
 */
export function createPaperWrapMaps(primaryHex: string, secondaryHex: string): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;

  const pRgb = hexToRgb(primaryHex);
  const sRgb = hexToRgb(secondaryHex);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, rgba(pRgb, 1));
  grad.addColorStop(0.55, rgba(sRgb, 0.35));
  grad.addColorStop(1, rgba(pRgb, 1));
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  // Subtle laid-paper horizontal ribs & cotton fibers
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = y % 12 === 0 ? 'rgba(150,150,150,0.28)' : 'rgba(105,105,105,0.28)';
    bCtx.fillRect(0, y, size, 2);
  }

  for (let i = 0; i < 480; i++) {
    const x1 = ((i * 3187) % 1000) * 0.001 * size;
    const y1 = ((i * 7517) % 1000) * 0.001 * size;
    const ang = (i * 1.73) % (Math.PI * 2);
    const len = 8 + (i % 14);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,30,0.05)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    ctx.stroke();

    bCtx.strokeStyle = i % 2 === 0 ? 'rgba(170,170,170,0.2)' : 'rgba(90,90,90,0.2)';
    bCtx.lineWidth = 0.9;
    bCtx.beginPath();
    bCtx.moveTo(x1, y1);
    bCtx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    bCtx.stroke();
  }

  // Fine gold-ink atelier border line near top edge
  ctx.strokeStyle = 'rgba(196, 162, 108, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Generates woven silk ribbon texture with subtle gold selvedge & letterpress typography.
 */
export function createSilkRibbonMaps(ribbonHex: string, edgeHex: string): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;
  const bCtx = bump.getContext('2d')!;

  const rRgb = hexToRgb(ribbonHex);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, rgba(rRgb, 0.92));
  grad.addColorStop(0.5, ribbonHex);
  grad.addColorStop(1, rgba(rRgb, 0.92));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gold-thread woven selvedges
  ctx.fillStyle = edgeHex;
  ctx.fillRect(0, 5, w, 4);
  ctx.fillRect(0, h - 9, w, 4);

  // Diagonal silk twill weave
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, w, h);
  bCtx.strokeStyle = 'rgba(165,165,165,0.32)';
  bCtx.lineWidth = 1.2;
  for (let x = -h; x < w + h; x += 5) {
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x + h, h);
    bCtx.stroke();
  }

  // Subtle letterpress inscription along silk
  ctx.fillStyle = 'rgba(255, 248, 238, 0.42)';
  ctx.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif';
  ctx.textBaseline = 'middle';
  const phrase = 'ENVOI   ·   CHAQUE BOUQUET EST UNE LETTRE   ·   ';
  ctx.fillText(phrase + phrase, 24, h * 0.51);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}
