import * as THREE from 'three';

export interface CursorState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
}

export interface HeroRanunculusRig {
  group: THREE.Group;
  update: (
    time: number,
    assembleProgress: number,
    diveProgress: number,
    visibility: number,
    cursor?: CursorState
  ) => void;
  dispose: () => void;
}

interface WhorlLayer {
  mesh: THREE.Mesh;
  geom: THREE.PlaneGeometry;
  basePos: Float32Array;
  curFlutter: Float32Array;
  mat: THREE.MeshBasicMaterial;
  tex: THREE.Texture;
  index: number;
  baseZ: number;
}

/**
 * Photorealistic 7-Whorl Hero Crimson Rose:
 * - Unfurls sequentially from center out as petals converge (0.62 -> 1.00)
 * - Once formed, responds locally to cursor proximity: brushing the cursor over
 *   any rose petal causes localized velvety lift, curl, and flutter ("halchal")!
 */
export function createHeroRanunculus(): HeroRanunculusRig {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();

  const whorls: WhorlLayer[] = [];
  const size = 1.74;

  for (let w = 0; w < 7; w++) {
    const tex = loader.load(`/assets/hero-whorl-${w}.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const geom = new THREE.PlaneGeometry(size, size, 22, 22);
    const pos = geom.getAttribute('position') as THREE.BufferAttribute;
    const curveDepth = 0.05 + w * 0.018;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r2 = (x * x + y * y) / ((size * 0.5) * (size * 0.5));
      pos.setZ(i, Math.min(1, r2) * curveDepth);
    }
    geom.computeVertexNormals();

    const basePos = new Float32Array(pos.array as Float32Array);
    const curFlutter = new Float32Array(pos.count);

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const baseZ = 0.14 - w * 0.032;
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.z = baseZ;
    group.add(mesh);

    whorls.push({ mesh, geom, basePos, curFlutter, mat, tex, index: w, baseZ });
  }

  return {
    group,
    update(time, assembleProgress, diveProgress, visibility, cursor) {
      group.visible = visibility > 0.01 && assembleProgress >= 0.62;
      if (!group.visible) return;

      const easeDive = diveProgress * diveProgress * (3 - 2 * diveProgress);
      const cx = cursor?.x ?? 99;
      const cy = cursor?.y ?? 99;
      const cSpeed = Math.min(2.5, cursor?.speed ?? 0);
      const cursorDistFromCenter = Math.hypot(cx, cy);
      const isCursorNearRose = cursorDistFromCenter < 1.35 && diveProgress < 0.15;

      // Subtle global sway when cursor brushes the outer bloom
      const tiltTargetX = isCursorNearRose ? -cy * 0.09 : 0;
      const tiltTargetY = isCursorNearRose ? cx * 0.09 : 0;
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, tiltTargetX, 0.1);
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, tiltTargetY, 0.1);
      group.rotation.z = Math.sin(time * 0.24) * 0.035;

      for (const layer of whorls) {
        const w = layer.index;
        const startP = 0.62 + w * 0.035;
        const span = 0.17;
        const localT = THREE.MathUtils.clamp((assembleProgress - startP) / span, 0, 1);
        const easeT = localT * localT * (3 - 2 * localT);

        layer.mesh.visible = localT > 0.02;
        if (!layer.mesh.visible) continue;

        const startScale = w <= 1 ? 0.28 : 0.55 + w * 0.04;
        const assembledScale = THREE.MathUtils.lerp(startScale, 1.0, easeT);
        const diveScale = 1 + easeDive * (1.25 + w * 0.18);

        layer.mesh.scale.setScalar(assembledScale * diveScale);

        const spinDir = w % 2 === 0 ? 1 : -1;
        // Slight cursor-triggered whorl twist ("halchal") when brushing near this ring
        const ringRadiusApprox = 0.1 + w * 0.12;
        const ringProximity = isCursorNearRose
          ? Math.max(0, 1 - Math.abs(cursorDistFromCenter - ringRadiusApprox) / 0.48)
          : 0;
        const cursorWhorlShift =
          ringProximity * Math.sin(time * 8.5 + w * 1.4) * (0.015 + cSpeed * 0.025);

        layer.mesh.rotation.z =
          (1 - easeT) * 1.05 * spinDir +
          easeDive * (0.14 + w * 0.03) * spinDir +
          cursorWhorlShift;

        layer.mesh.position.z =
          layer.baseZ - (1 - easeT) * 0.08 + easeDive * (0.75 + w * 0.16);

        // Localized vertex-level petal flutter ("halchal") right under the cursor!
        if (assembleProgress > 0.92 && diveProgress < 0.15) {
          const posAttr = layer.geom.getAttribute('position') as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          const base = layer.basePos;
          const fl = layer.curFlutter;
          const brushRadius = 0.46;

          for (let i = 0; i < posAttr.count; i++) {
            const bx = base[i * 3];
            const by = base[i * 3 + 1];
            const bz = base[i * 3 + 2];

            const dx = bx - cx;
            const dy = by - cy;
            const d = Math.hypot(dx, dy);

            let targetWave = 0;
            if (d < brushRadius) {
              const falloff = Math.pow(1 - d / brushRadius, 1.7);
              const ripple =
                Math.sin(time * 13.0 + bx * 11.0 + by * 9.0 + w) *
                (0.024 + cSpeed * 0.036);
              targetWave = falloff * (0.038 + ripple);
            }

            fl[i] += (targetWave - fl[i]) * 0.18;

            const pushScale = d > 0.001 && d < brushRadius ? fl[i] * 0.35 : 0;
            arr[i * 3] = bx + (dx / (d || 1)) * pushScale;
            arr[i * 3 + 1] = by + (dy / (d || 1)) * pushScale;
            arr[i * 3 + 2] = bz + fl[i];
          }
          posAttr.needsUpdate = true;
        }

        const fadeOutDive = Math.max(0, 1 - easeDive * (0.94 - w * 0.02));
        layer.mat.opacity = visibility * fadeOutDive;
      }
    },
    dispose() {
      for (const layer of whorls) {
        layer.geom.dispose();
        layer.mat.dispose();
        layer.tex.dispose();
      }
    },
  };
}
