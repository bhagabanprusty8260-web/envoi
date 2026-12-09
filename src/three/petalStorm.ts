import * as THREE from 'three';
import type { CursorState } from './heroRanunculus';
import { createCurvedPetalGeometry } from './petalGeometry';

interface StormParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  wakeOffset: THREE.Vector3;
  wakeRot: THREE.Vector3;
  rot: THREE.Euler;
  rotSpeed: THREE.Vector3;
  scale: number;
  seed: number;
  swirlRadius: number;
  swirlAngle: number;
  swirlZ: number;
  arrivalThreshold: number;
  targetRadius: number;
}

export interface PetalStormRig {
  group: THREE.Group;
  triggerBurst: (direction: 1 | -1, petalIndices: number[], tintHex?: string) => void;
  setActivePetals: (petalIndices: number[], tintHex?: string) => void;
  update: (
    time: number,
    dt: number,
    mode: 'intro-converge' | 'dive' | 'bouquet' | 'finale',
    introProgress?: number,
    stormBoost?: number,
    cursor?: CursorState
  ) => void;
  dispose: () => void;
}

/**
 * Photorealistic 3D Petal & Leaf Storm ("flower ki tukde"):
 * - Opaque alpha-tested crimson/floral cutouts (zero pale ghosting)
 * - Responds to cursor proximity ("halchal"): bringing the cursor near any
 *   swirling or floating petal pushes, spins, and flutters it naturally!
 */
export function createPetalStorm(): PetalStormRig {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();

  const textures = Array.from({ length: 8 }, (_, idx) => {
    const tex = loader.load(`/assets/petal-${idx}.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });

  const curvedPetalGeom = createCurvedPetalGeometry({
    width: 0.27,
    height: 0.33,
    wSegs: 6,
    hSegs: 8,
    cupDepth: 0.068,
    archBend: 0.075,
    tipCurl: -0.03,
    ruffleAmp: 0.012,
  });
  curvedPetalGeom.center();

  const materials = textures.map(
    (tex) =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: false,
        alphaTest: 0.44,
        depthWrite: true,
        side: THREE.DoubleSide,
      })
  );

  const perSpeciesCount = 54;
  const meshes: THREE.InstancedMesh[] = [];
  const particleBanks: StormParticle[][] = [];

  for (let s = 0; s < 8; s++) {
    const mesh = new THREE.InstancedMesh(curvedPetalGeom, materials[s], perSpeciesCount);
    mesh.frustumCulled = false;
    group.add(mesh);
    meshes.push(mesh);

    const bank: StormParticle[] = [];
    for (let i = 0; i < perSpeciesCount; i++) {
      const idx = s * perSpeciesCount + i;
      const angle = (idx * 2.39996) % (Math.PI * 2);
      const r = 0.8 + ((idx * 37) % 100) * 0.025;
      const frac = i / Math.max(1, perSpeciesCount - 1);

      bank.push({
        pos: new THREE.Vector3(
          Math.cos(angle) * r * 1.4,
          Math.sin(angle) * r * 0.95,
          (((idx * 29) % 100) / 100 - 0.5) * 3.4
        ),
        vel: new THREE.Vector3(
          Math.sin(idx * 3.1) * 0.22,
          -0.22 - ((idx * 13) % 10) * 0.028,
          Math.cos(idx * 2.7) * 0.14
        ),
        wakeOffset: new THREE.Vector3(),
        wakeRot: new THREE.Vector3(),
        rot: new THREE.Euler(idx * 0.5, idx * 0.9, idx * 0.3),
        rotSpeed: new THREE.Vector3(
          1.05 + ((idx * 5) % 10) * 0.2,
          1.25 + ((idx * 7) % 10) * 0.22,
          0.9 + ((idx * 11) % 10) * 0.18
        ),
        scale: 0.52 + ((idx * 41) % 100) * 0.0052,
        seed: idx * 1.37,
        swirlRadius: r,
        swirlAngle: angle,
        swirlZ: (((idx * 23) % 100) / 100 - 0.5) * 2.0,
        arrivalThreshold: 0.62 + frac * 0.36,
        targetRadius: 0.01 + frac * 0.48,
      });
    }
    particleBanks.push(bank);
  }

  let activeIndices = new Set<number>([0, 1, 6, 7]);
  let stormImpulse = 0;
  let stormDir: 1 | -1 = 1;

  const dummy = new THREE.Object3D();

  return {
    group,
    triggerBurst(direction, petalIndices, tintHex = '#ffffff') {
      stormImpulse = 1.0;
      stormDir = direction;
      activeIndices = new Set(petalIndices);
      const tint = new THREE.Color(tintHex);
      materials.forEach((m, i) => {
        if (i < 6) m.color.copy(tint);
      });
    },
    setActivePetals(petalIndices, tintHex = '#ffffff') {
      activeIndices = new Set(petalIndices);
      const tint = new THREE.Color(tintHex);
      materials.forEach((m, i) => {
        if (i < 6) m.color.copy(tint);
      });
    },
    update(time, dt, mode, introProgress = 0, externalBoost = 0, cursor) {
      stormImpulse = Math.max(0, stormImpulse - dt * 0.85);
      const totalStorm = Math.min(1.5, stormImpulse + externalBoost);
      const safeDt = Math.min(dt, 0.05);

      const cx = cursor?.x ?? 99;
      const cy = cursor?.y ?? 99;
      const cvx = cursor?.vx ?? 0;
      const cvy = cursor?.vy ?? 0;
      const cSpeed = Math.min(3.0, cursor?.speed ?? 0);

      for (let s = 0; s < meshes.length; s++) {
        const mesh = meshes[s];
        const bank = particleBanks[s];

        const isAllowed =
          mode === 'intro-converge' || mode === 'dive'
            ? s === 0 || s === 1
            : mode === 'finale'
            ? true // Grand finale showers petals & leaves from ALL 6 bouquets!
            : activeIndices.has(s);

        if (mode === 'intro-converge' && introProgress >= 0.985) {
          mesh.visible = false;
          continue;
        }

        // Restore full vibrant natural colors for the all-6-bouquets finale shower
        if (mode === 'finale') {
          materials[s].color.set('#ffffff');
        }

        mesh.visible = isAllowed;
        if (!mesh.visible) continue;

        for (let i = 0; i < bank.length; i++) {
          const p = bank[i];

          if (mode === 'intro-converge') {
            const localP = THREE.MathUtils.clamp(introProgress / p.arrivalThreshold, 0, 1);
            const easeP = localP * localP * (3 - 2 * localP);

            const halchal = 1 - easeP * 0.85;
            const orbitAngle =
              p.swirlAngle + time * (0.48 + (i % 5) * 0.08) + easeP * 4.4;

            const rx = THREE.MathUtils.lerp(p.swirlRadius * 1.42, p.targetRadius, easeP);
            const ry = THREE.MathUtils.lerp(p.swirlRadius * 0.9, p.targetRadius, easeP);

            const turbX = Math.sin(time * 1.65 + p.seed) * 0.24 * halchal;
            const turbY = Math.cos(time * 1.45 + p.seed * 1.2) * 0.2 * halchal;
            const turbZ = Math.sin(time * 1.3 + p.seed * 0.7) * 0.28 * halchal;

            const targetZ = THREE.MathUtils.lerp(p.swirlZ, -0.22, easeP);

            const px = Math.cos(orbitAngle) * rx + turbX;
            const py = Math.sin(orbitAngle) * ry + turbY;

            // Cursor proximity wake on swirling intro petals ("halchal")
            const dx = px - cx;
            const dy = py - cy;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.95 && dist > 0.001) {
              const force = Math.pow(1 - dist / 0.95, 1.5) * (0.35 + cSpeed * 0.45) * halchal;
              p.wakeOffset.x += ((dx / dist) * force * 0.9 + cvx * force * 0.35) * safeDt * 6;
              p.wakeOffset.y += ((dy / dist) * force * 0.9 + cvy * force * 0.35) * safeDt * 6;
              p.wakeOffset.z += Math.sin(time * 8 + p.seed) * force * 0.4 * safeDt * 6;
              p.wakeRot.x += (1.8 + cSpeed) * force * safeDt * 8;
              p.wakeRot.y += (2.2 + cSpeed) * force * safeDt * 8;
            }
            p.wakeOffset.multiplyScalar(0.92);
            p.wakeRot.multiplyScalar(0.94);

            dummy.position.set(
              px + p.wakeOffset.x,
              py + p.wakeOffset.y,
              targetZ + turbZ + p.wakeOffset.z
            );

            dummy.rotation.set(
              p.rot.x + time * p.rotSpeed.x + Math.sin(time * 2.4 + p.seed) * 0.45 + p.wakeRot.x,
              p.rot.y + time * p.rotSpeed.y + Math.cos(time * 2.1 + p.seed) * 0.45 + p.wakeRot.y,
              p.rot.z + time * p.rotSpeed.z
            );

            const tuckScale = localP > 0.9 ? Math.max(0, 1 - (localP - 0.9) / 0.1) : 1;
            dummy.scale.setScalar(p.scale * (0.94 - easeP * 0.14) * tuckScale);
          } else if (mode === 'dive') {
            const ang = p.swirlAngle + time * 0.38;
            p.pos.x += Math.cos(ang) * safeDt * 3.8;
            p.pos.y += Math.sin(ang) * safeDt * 3.2;
            p.pos.z += safeDt * 5.4;
            if (p.pos.z > 4.2) {
              p.pos.set(Math.cos(ang) * 0.45, Math.sin(ang) * 0.45, -1.6);
            }
            p.rot.x += p.rotSpeed.x * safeDt * 2.5;
            p.rot.y += p.rotSpeed.y * safeDt * 2.5;
            dummy.position.copy(p.pos);
            dummy.rotation.copy(p.rot);
            dummy.scale.setScalar(p.scale * 1.12);
          } else {
            const gustX = stormDir * totalStorm * (8.4 + (i % 5) * 1.25);
            const gustY = totalStorm * Math.sin(p.seed + time * 2.3) * 2.9;
            const halchalX =
              Math.sin(time * 1.45 + p.pos.y * 0.8 + p.seed) * (0.62 + totalStorm * 2.6);
            const halchalY = -0.25 + Math.cos(time * 1.15 + p.pos.x * 0.7 + p.seed) * 0.36;
            const halchalZ = Math.sin(time * 1.25 + p.seed) * 0.28;

            // Cursor wake repulsion & spin near loose bouquet petals
            const dx = p.pos.x - cx;
            const dy = p.pos.y - cy;
            const dist = Math.hypot(dx, dy);
            let pushX = 0;
            let pushY = 0;
            let spinBoost = 0;
            if (dist < 1.05 && dist > 0.001) {
              const f = Math.pow(1 - dist / 1.05, 1.4) * (1.2 + cSpeed * 1.8);
              pushX = (dx / dist) * f + cvx * f * 0.35;
              pushY = (dy / dist) * f + cvy * f * 0.35;
              spinBoost = f * 3.5;
            }

            p.pos.x += (p.vel.x + halchalX + gustX + pushX) * safeDt;
            p.pos.y += (p.vel.y + halchalY + gustY + pushY) * safeDt;
            p.pos.z += (p.vel.z + halchalZ) * safeDt;

            if (p.pos.x > 6.5) p.pos.x = -6.5;
            if (p.pos.x < -6.5) p.pos.x = 6.5;
            if (p.pos.y < -4.2) p.pos.y = 4.2;
            if (p.pos.y > 4.2) p.pos.y = -4.2;
            if (p.pos.z > 3.2) p.pos.z = -2.4;
            if (p.pos.z < -2.4) p.pos.z = 3.2;

            const spin = 1.3 + totalStorm * 4.8 + spinBoost;
            p.rot.x += p.rotSpeed.x * safeDt * spin;
            p.rot.y += p.rotSpeed.y * safeDt * spin;
            p.rot.z += p.rotSpeed.z * safeDt * spin;

            const distCenter = Math.hypot(p.pos.x, p.pos.y);
            const clearScale = totalStorm < 0.2 && distCenter < 1.35 ? 0.68 : 1.0;

            dummy.position.copy(p.pos);
            dummy.rotation.copy(p.rot);
            dummy.scale.setScalar(p.scale * clearScale * (1 + totalStorm * 0.35));
          }

          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      curvedPetalGeom.dispose();
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
