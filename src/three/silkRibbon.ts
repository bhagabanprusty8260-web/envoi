import * as THREE from 'three';
import { createSilkRibbonMaps } from './botanicalTextures';

export interface SilkRibbonRig {
  mesh: THREE.Mesh;
  setColors: (ribbonHex: string, edgeHex: string) => void;
  update: (time: number, mode: 'orbit' | 'cinch-bow' | 'hidden', centerX?: number) => void;
  dispose: () => void;
}

/**
 * Dynamic 3D orbiting silk ribbon sculpted along a smooth tilted orbital spline
 * passing both IN FRONT OF (z > 0) and BEHIND (z < 0) the bouquet!
 */
export function createSilkRibbon(initialRibbonHex: string, initialEdgeHex: string): SilkRibbonRig {
  const segsAlong = 150;
  const segsAcross = 2;
  const ribbonWidth = 0.088;

  const vertCount = (segsAlong + 1) * (segsAcross + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segsAlong; i++) {
    const u = (i / segsAlong) * 4.0;
    for (let j = 0; j <= segsAcross; j++) {
      const v = j / segsAcross;
      const idx = i * (segsAcross + 1) + j;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let i = 0; i < segsAlong; i++) {
    for (let j = 0; j < segsAcross; j++) {
      const a = i * (segsAcross + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (segsAcross + 1) + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);

  let maps = createSilkRibbonMaps(initialRibbonHex, initialEdgeHex);

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialRibbonHex),
    map: maps.map,
    bumpMap: maps.bumpMap,
    bumpScale: 0.006,
    side: THREE.DoubleSide,
    roughness: 0.36,
    metalness: 0.02,
    sheen: 0.42,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color(initialEdgeHex),
    clearcoat: 0.1,
    clearcoatRoughness: 0.35,
    transparent: true,
    opacity: 0.94,
    depthTest: true,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;

  let lastEdgeHex = initialEdgeHex;
  let lastRibbonHex = initialRibbonHex;

  const pPrev = new THREE.Vector3();
  const pCurr = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  const evalSplinePoint = (
    u: number,
    time: number,
    mode: 'orbit' | 'cinch-bow',
    centerX: number,
    out: THREE.Vector3
  ) => {
    const theta = u * Math.PI * 2 * 1.12 + time * 0.48;
    if (mode === 'cinch-bow') {
      const pinch = Math.exp(-Math.pow((u - 0.5) * 3.0, 2));
      const rx = 0.28 + (1 - pinch) * 0.85;
      const rz = 0.35 + (1 - pinch) * 0.5;
      out.set(
        centerX + Math.cos(theta) * rx + Math.sin(u * Math.PI * 3) * 0.24,
        -0.25 + Math.sin(u * Math.PI * 2 + time * 0.7) * 0.38,
        Math.sin(theta) * rz
      );
      return;
    }

    // Sweeping inclined atelier arc passing across bouquet chest & behind flowers
    const rx = 1.02 + Math.sin(u * Math.PI * 2 + time * 0.5) * 0.16;
    const rz = 0.62;
    const tiltY = Math.cos(theta - 0.55) * 0.38 + Math.sin(u * Math.PI * 2.5 - time * 0.65) * 0.22;
    out.set(centerX + Math.cos(theta) * rx, tiltY + 0.08, Math.sin(theta) * rz);
  };

  return {
    mesh,
    setColors(ribbonHex, edgeHex) {
      mat.color.set(ribbonHex);
      mat.sheenColor.set(edgeHex);
      if (ribbonHex !== lastRibbonHex || edgeHex !== lastEdgeHex) {
        lastRibbonHex = ribbonHex;
        lastEdgeHex = edgeHex;
        const nextMaps = createSilkRibbonMaps(ribbonHex, edgeHex);
        maps.map.dispose();
        maps.bumpMap.dispose();
        maps = nextMaps;
        mat.map = maps.map;
        mat.bumpMap = maps.bumpMap;
        mat.needsUpdate = true;
      }
    },
    update(time, mode, centerX = 0) {
      if (mode === 'hidden') {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;

      const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
      const normAttr = geom.getAttribute('normal') as THREE.BufferAttribute;

      const eps = 1 / segsAlong;
      for (let i = 0; i <= segsAlong; i++) {
        const u = i / segsAlong;
        evalSplinePoint(Math.max(0, u - eps), time, mode, centerX, pPrev);
        evalSplinePoint(u, time, mode, centerX, pCurr);
        evalSplinePoint(Math.min(1, u + eps), time, mode, centerX, pNext);

        tangent.subVectors(pNext, pPrev).normalize();

        const twistAngle = u * Math.PI * 1.4 + time * 0.65 + Math.sin(u * 8 - time * 1.8) * 0.2;
        binormal.crossVectors(tangent, upVec);
        if (binormal.lengthSq() < 0.0001) binormal.set(1, 0, 0);
        binormal.normalize();
        binormal.applyAxisAngle(tangent, twistAngle);
        normal.crossVectors(binormal, tangent).normalize();

        const tailTaper = Math.sin(Math.pow(u, 0.8) * Math.PI) * 0.85 + 0.15;
        const halfW = ribbonWidth * 0.5 * tailTaper;

        for (let j = 0; j <= segsAcross; j++) {
          const across = j / segsAcross - 0.5;
          const idx = i * (segsAcross + 1) + j;
          const ripple = Math.sin(u * 14 - time * 2.5) * 0.01 * Math.abs(across * 2);
          posAttr.setXYZ(
            idx,
            pCurr.x + binormal.x * across * 2 * halfW + normal.x * ripple,
            pCurr.y + binormal.y * across * 2 * halfW + normal.y * ripple,
            pCurr.z + binormal.z * across * 2 * halfW + normal.z * ripple
          );
          normAttr.setXYZ(idx, normal.x, normal.y, normal.z);
        }
      }

      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
    },
    dispose() {
      geom.dispose();
      maps.map.dispose();
      maps.bumpMap.dispose();
      mat.dispose();
    },
  };
}
