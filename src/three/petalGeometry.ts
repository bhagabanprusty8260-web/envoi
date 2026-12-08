import * as THREE from 'three';

export interface PetalGeometryOptions {
  width?: number;
  height?: number;
  wSegs?: number;
  hSegs?: number;
  cupDepth?: number;
  archBend?: number;
  tipCurl?: number;
  ruffleAmp?: number;
  ruffleFreq?: number;
  crinkleAmp?: number;
  asymmetry?: number;
}

/**
 * Builds a genuinely curved, cupped, ruffled 3D botanical petal geometry
 * anchored at the claw base (y = 0) and blooming upward (+y).
 */
export function createCurvedPetalGeometry(opts: PetalGeometryOptions = {}): THREE.BufferGeometry {
  const width = opts.width ?? 0.52;
  const height = opts.height ?? 0.68;
  const wSegs = opts.wSegs ?? 10;
  const hSegs = opts.hSegs ?? 14;
  const cupDepth = opts.cupDepth ?? 0.14;
  const archBend = opts.archBend ?? 0.18;
  const tipCurl = opts.tipCurl ?? -0.06;
  const ruffleAmp = opts.ruffleAmp ?? 0.025;
  const ruffleFreq = opts.ruffleFreq ?? 4.5;
  const crinkleAmp = opts.crinkleAmp ?? 0.0;
  const asymmetry = opts.asymmetry ?? 0.03;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= hSegs; iy++) {
    const v = iy / hSegs; // 0 (claw) -> 1 (tip)
    // Width profile: narrow claw at bottom, lush flared upper blade
    const profile = 0.22 + 0.88 * Math.sin(Math.pow(v, 0.72) * Math.PI * 0.84);
    for (let ix = 0; ix <= wSegs; ix++) {
      const uNorm = ix / wSegs; // 0..1
      const u = uNorm * 2 - 1; // -1..1

      const x = u * (width * 0.5) * profile + Math.sin(v * Math.PI) * asymmetry * width;
      const y = v * height;

      // Cup curvature across width (concave bowl toward bloom center)
      const bowl = cupDepth * (1 - u * u) * Math.sin(v * Math.PI * 0.92);
      // Longitudinal arch (positive bends inward/forward, negative reflexes outward)
      const arch = Math.pow(v, 1.55) * archBend + Math.pow(Math.max(0, v - 0.62) / 0.38, 2) * tipCurl;
      // Ruffled petal edge concentrated near upper margin
      const edgeWeight = Math.pow(v, 1.8) * (0.45 + 0.55 * Math.abs(u));
      const ruffle = Math.sin(u * Math.PI * ruffleFreq + v * 2.1) * ruffleAmp * edgeWeight;
      // Optional poppy crepe crinkle
      const crinkle =
        crinkleAmp > 0 ? Math.sin(u * 14.0 + v * 5.0) * crinkleAmp * Math.sin(v * Math.PI) : 0;

      const z = bowl + arch + ruffle + crinkle;

      positions.push(x, y, z);
      uvs.push(uNorm, v);
    }
  }

  for (let iy = 0; iy < hSegs; iy++) {
    for (let ix = 0; ix < wSegs; ix++) {
      const a = iy * (wSegs + 1) + ix;
      const b = a + 1;
      const c = (iy + 1) * (wSegs + 1) + ix;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a torn/asymmetric loose petal fragment ("flower ki tukde") for storms & scatter.
 */
export function createPetalFragmentGeometry(variant: 'torn' | 'floret' | 'leaf'): THREE.BufferGeometry {
  if (variant === 'floret') {
    // 5-lobed tiny delicate star floret (chamomile / jasmine / baby's breath fragment)
    const positions: number[] = [0, 0, 0.02];
    const uvs: number[] = [0.5, 0.5];
    const indices: number[] = [];
    const segs = 25;
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const lobe = 0.065 + 0.055 * Math.abs(Math.sin(ang * 2.5));
      const cup = 0.025 * Math.cos(ang * 5);
      positions.push(Math.cos(ang) * lobe, Math.sin(ang) * lobe, cup);
      uvs.push(0.5 + Math.cos(ang) * 0.45, 0.5 + Math.sin(ang) * 0.45);
      if (i > 0) {
        indices.push(0, i, i + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  if (variant === 'leaf') {
    return createCurvedPetalGeometry({
      width: 0.24,
      height: 0.58,
      wSegs: 6,
      hSegs: 10,
      cupDepth: 0.035,
      archBend: -0.11,
      tipCurl: -0.05,
      ruffleAmp: 0.01,
      asymmetry: 0.05,
    });
  }

  // Torn asymmetric fragment
  return createCurvedPetalGeometry({
    width: 0.26,
    height: 0.34,
    wSegs: 7,
    hSegs: 9,
    cupDepth: 0.08,
    archBend: 0.09,
    tipCurl: -0.04,
    ruffleAmp: 0.03,
    ruffleFreq: 3.2,
    asymmetry: 0.14,
  });
}

/**
 * Builds a gracefully curved foliage leaf geometry anchored at the petiole base.
 */
export function createLeafGeometry(width = 0.3, length = 0.66, arch = -0.16): THREE.BufferGeometry {
  return createCurvedPetalGeometry({
    width,
    height: length,
    wSegs: 8,
    hSegs: 12,
    cupDepth: 0.04,
    archBend: arch,
    tipCurl: -0.08,
    ruffleAmp: 0.012,
    ruffleFreq: 5,
    asymmetry: 0.03,
  });
}
