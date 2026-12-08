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
      // Wait until the petals have physically gathered around the center (>= 0.54)
      group.visible = visibility > 0.01 && assembleProgress > 0.54;
      if (!group.visible) return;

      const easeDive = diveProgress * diveProgress * (3 - 2 * diveProgress);
      group.rotation.z = Math.sin(time * 0.24) * 0.035;

      for (const layer of whorls) {
        const w = layer.index;
        // Sequential spiral unfurl from center heart (0.54..0.76) out to guard petals (0.78..1.00)
        const startP = 0.54 + w * 0.04;
        const span = 0.22;
        const localT = THREE.MathUtils.clamp((assembleProgress - startP) / span, 0, 1);
        const easeT = localT * localT * (3 - 2 * localT);

        layer.mesh.visible = easeT > 0.04;
        if (!layer.mesh.visible) continue;

        // Grow cleanly from inside the dense crimson petal cluster at FULL rich color (no pale ghost opacity!)
        const startScale = w <= 1 ? 0.12 : 0.42 + w * 0.05;
        const assembledScale = THREE.MathUtils.lerp(startScale, 1.0, easeT);
        const diveScale = 1 + easeDive * (1.25 + w * 0.18);

        layer.mesh.scale.setScalar(assembledScale * diveScale);

        const spinDir = w % 2 === 0 ? 1 : -1;
        layer.mesh.rotation.z =
          (1 - easeT) * 1.15 * spinDir + easeDive * (0.14 + w * 0.03) * spinDir;

        layer.mesh.position.z =
          layer.baseZ - (1 - easeT) * (0.14 + w * 0.03) + easeDive * (0.75 + w * 0.16);

        const fadeOutDive = Math.max(0, 1 - easeDive * (0.94 - w * 0.02));
        // Keep opacity crisp (1.0 once past threshold) during assembly so it never looks washed-out grey-pink
        const asmOpacity = THREE.MathUtils.clamp(easeT * 3.2, 0, 1);
        layer.mat.opacity = visibility * asmOpacity * fadeOutDive;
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
