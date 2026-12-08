import * as THREE from 'three';

export interface HeroRanunculusRig {
  group: THREE.Group;
  update: (time: number, assembleProgress: number, diveProgress: number, visibility: number) => void;
  dispose: () => void;
}

interface WhorlLayer {
  mesh: THREE.Mesh;
  geom: THREE.PlaneGeometry;
  mat: THREE.MeshBasicMaterial;
  tex: THREE.Texture;
  index: number;
  baseZ: number;
}

/**
 * Photorealistic 7-Whorl Hero Crimson Rose:
 * Each petal-contoured photographic ring spirals and settles sequentially
 * from center heart (whorl 0) out to outer guard petals (whorl 6) as the
 * user scrolls through the intro, matching the converging swirling petals.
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

    const geom = new THREE.PlaneGeometry(size, size, 18, 18);
    const pos = geom.getAttribute('position') as THREE.BufferAttribute;
    const curveDepth = 0.05 + w * 0.018;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r2 = (x * x + y * y) / ((size * 0.5) * (size * 0.5));
      pos.setZ(i, Math.min(1, r2) * curveDepth);
    }
    geom.computeVertexNormals();

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const baseZ = 0.14 - w * 0.032; // inner whorls sit slightly forward in core, outer curve back
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.z = baseZ;
    group.add(mesh);

    whorls.push({ mesh, geom, mat, tex, index: w, baseZ });
  }

  return {
    group,
    update(time, assembleProgress, diveProgress, visibility) {
      // Only reveal whorls once swirling petals actually reach the center (>= 0.38)
      group.visible = visibility > 0.01 && assembleProgress > 0.38;
      if (!group.visible) return;

      const easeDive = diveProgress * diveProgress * (3 - 2 * diveProgress);
      group.rotation.z = Math.sin(time * 0.24) * 0.035;

      for (const layer of whorls) {
        const w = layer.index;
        // Sequential arrival window from whorl 0 (0.38..0.63) out to whorl 6 (0.75..1.00)
        const startP = 0.38 + w * 0.062;
        const span = 0.25;
        const localT = THREE.MathUtils.clamp((assembleProgress - startP) / span, 0, 1);
        const easeT = localT * localT * (3 - 2 * localT);

        layer.mesh.visible = easeT > 0.01;
        if (!layer.mesh.visible) continue;

        // Inner bud expands slightly outward; outer petals contract inward from swirling halo!
        const startScale = w <= 1 ? 0.55 : 1.18 + w * 0.05;
        const assembledScale = THREE.MathUtils.lerp(startScale, 1.0, easeT);
        const diveScale = 1 + easeDive * (1.25 + w * 0.18);

        layer.mesh.scale.setScalar(assembledScale * diveScale);

        // Spiral twist settles smoothly into locked bloom alignment
        const spinDir = w % 2 === 0 ? 1 : -1;
        layer.mesh.rotation.z =
          (1 - easeT) * 1.15 * spinDir + easeDive * (0.14 + w * 0.03) * spinDir;

        layer.mesh.position.z =
          layer.baseZ - (1 - easeT) * (0.25 + w * 0.05) + easeDive * (0.75 + w * 0.16);

        const fadeOutDive = Math.max(0, 1 - easeDive * (0.94 - w * 0.02));
        layer.mat.opacity = visibility * Math.pow(easeT, 0.75) * fadeOutDive;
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
