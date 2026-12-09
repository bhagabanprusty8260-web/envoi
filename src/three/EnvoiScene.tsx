import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BOUQUETS } from '../data/bouquets';
import { createHeroRanunculus, CursorState } from './heroRanunculus';
import { createPetalStorm } from './petalStorm';
import { createSilkRibbon } from './silkRibbon';

interface EnvoiSceneProps {
  stage: number; // 0: swirl->converge, 1: rose formed, 2: dive, 3..8: bouquets 0..5, 9: finale-1, 10: finale-2
  introProgress: number; // 0..1 continuous scroll-driven petal-to-rose convergence
  selectedFinaleBouquetIdx: number;
  shakePulse: number;
  motionPaused: boolean;
  reducedMotion: boolean;
}

function createDropShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.06,
    size * 0.5,
    size * 0.5,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(20, 12, 10, 0.24)');
  grad.addColorStop(0.55, 'rgba(20, 12, 10, 0.1)');
  grad.addColorStop(1, 'rgba(20, 12, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

export const EnvoiScene: React.FC<EnvoiSceneProps> = ({
  stage,
  introProgress,
  selectedFinaleBouquetIdx,
  shakePulse,
  motionPaused,
  reducedMotion,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef(stage);
  const introProgressRef = useRef(introProgress);
  const prevStageRef = useRef(stage);
  const finaleBouquetRef = useRef(selectedFinaleBouquetIdx);
  const motionPausedRef = useRef(motionPaused);
  const reducedMotionRef = useRef(reducedMotion);
  const shakeEnergyRef = useRef(0);

  const stormTriggerRef = useRef<
    ((dir: 1 | -1, indices: number[], tint?: string) => void) | null
  >(null);
  const activePetalsRef = useRef<((indices: number[], tint?: string) => void) | null>(null);
  const ribbonColorsRef = useRef<((ribbon: string, edge: string) => void) | null>(null);

  useEffect(() => {
    introProgressRef.current = introProgress;
  }, [introProgress]);

  useEffect(() => {
    if (shakePulse > 0) {
      shakeEnergyRef.current = 1.0;
      const activeIdx =
        stageRef.current >= 3 && stageRef.current <= 8
          ? stageRef.current - 3
          : finaleBouquetRef.current;
      const b = BOUQUETS[activeIdx];
      if (b && stormTriggerRef.current) {
        stormTriggerRef.current(1, b.palette.petalIndices, b.palette.petalTint);
      }
    }
  }, [shakePulse]);

  useEffect(() => {
    const prev = prevStageRef.current;
    stageRef.current = stage;
    finaleBouquetRef.current = selectedFinaleBouquetIdx;

    if (stage !== prev) {
      const dir: 1 | -1 = stage > prev ? 1 : -1;
      const activeBouquet =
        stage >= 3 && stage <= 8
          ? BOUQUETS[stage - 3]
          : stage >= 9
          ? BOUQUETS[selectedFinaleBouquetIdx]
          : null;

      if (prev >= 3 && prev <= 8 && stormTriggerRef.current) {
        const outgoing = BOUQUETS[prev - 3];
        stormTriggerRef.current(dir, outgoing.palette.petalIndices, outgoing.palette.petalTint);
      } else if (stage >= 3 && stage <= 8 && activeBouquet && stormTriggerRef.current) {
        stormTriggerRef.current(
          dir,
          activeBouquet.palette.petalIndices,
          activeBouquet.palette.petalTint
        );
      }

      if (activeBouquet) {
        ribbonColorsRef.current?.(activeBouquet.palette.ribbon, activeBouquet.palette.ribbonEdge);
        activePetalsRef.current?.(
          activeBouquet.palette.petalIndices,
          activeBouquet.palette.petalTint
        );
      }
      prevStageRef.current = stage;
    }
  }, [stage, selectedFinaleBouquetIdx]);

  useEffect(() => {
    finaleBouquetRef.current = selectedFinaleBouquetIdx;
    if (stageRef.current >= 9) {
      const b = BOUQUETS[selectedFinaleBouquetIdx];
      ribbonColorsRef.current?.(b.palette.ribbon, b.palette.ribbonEdge);
      activePetalsRef.current?.(b.palette.petalIndices, b.palette.petalTint);
    }
  }, [selectedFinaleBouquetIdx]);

  useEffect(() => {
    motionPausedRef.current = motionPaused;
  }, [motionPaused]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.08,
      50
    );
    camera.position.set(0, 0, 4.35);

    const hemiLight = new THREE.HemisphereLight('#ffffff', '#8c7a70', 1.2);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight('#fff6ec', 1.6);
    keyLight.position.set(2.8, 3.8, 4.0);
    scene.add(keyLight);

    const heroRanunculus = createHeroRanunculus();
    scene.add(heroRanunculus.group);

    const petalStorm = createPetalStorm();
    scene.add(petalStorm.group);
    stormTriggerRef.current = petalStorm.triggerBurst;
    activePetalsRef.current = petalStorm.setActivePetals;

    const silkRibbon = createSilkRibbon(BOUQUETS[0].palette.ribbon, BOUQUETS[0].palette.ribbonEdge);
    scene.add(silkRibbon.mesh);
    ribbonColorsRef.current = silkRibbon.setColors;

    const texLoader = new THREE.TextureLoader();
    const shadowTex = createDropShadowTexture();
    const shadowGeom = new THREE.PlaneGeometry(2.15, 2.5);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });

    interface BouquetMeshSlot {
      group: THREE.Group;
      geom: THREE.PlaneGeometry;
      mat: THREE.MeshBasicMaterial;
      tex: THREE.Texture;
      shadow: THREE.Mesh;
    }

    const bouquetSlots: BouquetMeshSlot[] = BOUQUETS.map((def) => {
      const tex = texLoader.load(def.imagePath);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;

      const geom = new THREE.PlaneGeometry(1.92, 2.28, 18, 18);
      const pos = geom.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const bulge = Math.max(0, 1 - (x * x) / 1.15 - (y * y) / 1.55) * 0.16;
        pos.setZ(i, bulge);
      }
      geom.computeVertexNormals();

      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.14,
        depthWrite: true,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geom, mat);
      const shadow = new THREE.Mesh(shadowGeom, shadowMat.clone());
      shadow.position.set(0.14, -0.18, -0.22);

      const g = new THREE.Group();
      g.add(shadow, mesh);
      g.visible = false;
      scene.add(g);
      return { group: g, geom, mat, tex, shadow };
    });

    const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0, prevWX: 0, prevWY: 0 };
    const cursorWorld: CursorState = { x: 99, y: 99, vx: 0, vy: 0, speed: 0 };
    const rayVec = new THREE.Vector3();
    const rayDir = new THREE.Vector3();
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let clockTime = 0;
    let lastTs = performance.now();
    let smoothAssemble = 0;
    let diveProgress = 0;
    const bouquetPresence = new Float32Array(BOUQUETS.length);
    let animId = 0;
    let isSkipped = false;

    const handleVis = () => {
      isSkipped = document.hidden;
      if (!isSkipped) lastTs = performance.now();
    };
    document.addEventListener('visibilitychange', handleVis);

    const renderLoop = (now: number) => {
      animId = requestAnimationFrame(renderLoop);
      if (isSkipped) return;

      const rawDt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      const dt = motionPausedRef.current || reducedMotionRef.current ? 0 : rawDt;
      clockTime += dt;
      shakeEnergyRef.current = Math.max(0, shakeEnergyRef.current - rawDt * 1.8);

      const curStage = stageRef.current;
      const isMobile = container.clientWidth < 860;

      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.14;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.14;

      // Project pointer onto z=0 world plane for localized petal flutter ("halchal")
      rayVec.set(pointer.smoothX, pointer.smoothY, 0.5).unproject(camera);
      rayDir.copy(rayVec).sub(camera.position).normalize();
      if (Math.abs(rayDir.z) > 0.001) {
        const tZ = -camera.position.z / rayDir.z;
        const wx = camera.position.x + rayDir.x * tZ;
        const wy = camera.position.y + rayDir.y * tZ;
        cursorWorld.vx = (wx - pointer.prevWX) / Math.max(rawDt, 0.008);
        cursorWorld.vy = (wy - pointer.prevWY) / Math.max(rawDt, 0.008);
        cursorWorld.speed = Math.hypot(cursorWorld.vx, cursorWorld.vy) * 0.28;
        cursorWorld.x = wx;
        cursorWorld.y = wy;
        pointer.prevWX = wx;
        pointer.prevWY = wy;
      }

      // 1) Scroll-Driven Petals-to-Rose Assembly + Dive
      const targetAsm = curStage === 0 ? introProgressRef.current : 1.0;
      const targetDive = curStage < 2 ? 0.0 : curStage === 2 ? 0.72 : 1.0;

      smoothAssemble = THREE.MathUtils.lerp(smoothAssemble, targetAsm, rawDt * 7.5);
      diveProgress = THREE.MathUtils.lerp(diveProgress, targetDive, rawDt * 2.4);

      const heroVis = curStage <= 2 ? 1.0 : Math.max(0, 1 - (diveProgress - 0.75) * 4.0);
      heroRanunculus.update(clockTime, smoothAssemble, diveProgress, heroVis, cursorWorld);

      // Camera Choreography
      let targetCamX = pointer.smoothX * 0.14;
      let targetCamY = pointer.smoothY * 0.08;
      let targetCamZ = 4.35 - smoothAssemble * 0.45;

      if (curStage === 1) {
        targetCamZ = 3.9;
      } else if (curStage === 2) {
        targetCamZ = 1.05;
        targetCamX = 0;
        targetCamY = 0;
      } else if (curStage >= 3 && curStage <= 8) {
        targetCamZ = isMobile ? 4.95 : 4.25;
      } else if (curStage === 9) {
        targetCamZ = 4.55;
      } else if (curStage === 10) {
        targetCamZ = isMobile ? 4.8 : 4.15;
      }

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, rawDt * 3.5);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, rawDt * 3.5);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, rawDt * 3.5);
      camera.lookAt(0, 0, 0);

      // 2) Bouquets Presentation
      const activeIdx =
        curStage >= 3 && curStage <= 8
          ? curStage - 3
          : curStage >= 9
          ? finaleBouquetRef.current
          : -1;

      const shakeTilt = Math.sin(clockTime * 24) * 0.09 * shakeEnergyRef.current;

      for (let i = 0; i < bouquetSlots.length; i++) {
        const slot = bouquetSlots[i];
        const isCurrent = i === activeIdx;
        const targetP = isCurrent ? 1.0 : 0.0;
        bouquetPresence[i] = THREE.MathUtils.lerp(
          bouquetPresence[i],
          targetP,
          rawDt * (isCurrent ? 3.8 : 4.8)
        );
        const p = bouquetPresence[i];
        slot.group.visible = p > 0.02;

        if (slot.group.visible) {
          const targetX =
            curStage === 9 ? (isMobile ? 0 : 1.08) : curStage === 10 ? (isMobile ? 0 : 0.92) : 0;
          const targetY = isMobile ? 0.34 : 0.04;
          const blowAwayX = isCurrent ? 0 : (1 - p) * -2.8;
          const blowAwayY = isCurrent ? 0 : (1 - p) * -0.4;

          slot.group.position.set(
            targetX + blowAwayX,
            targetY + blowAwayY + Math.sin(clockTime * 1.1 + i) * 0.028,
            (1 - p) * -0.8
          );
          const sc = (curStage === 9 ? 0.88 : isMobile ? 0.82 : 1.0) * (0.7 + p * 0.3);
          slot.group.scale.setScalar(sc);

          slot.group.rotation.y = pointer.smoothX * 0.2 + Math.sin(clockTime * 0.45 + i) * 0.06;
          slot.group.rotation.x = -pointer.smoothY * 0.1;
          slot.group.rotation.z = shakeTilt + (isCurrent ? 0 : (1 - p) * -0.25);

          slot.mat.opacity = p;
          (slot.shadow.material as THREE.MeshBasicMaterial).opacity = p * 0.95;
        }
      }

      // 3) Orbiting Silk Ribbon
      const ribbonMode =
        curStage <= 2 ? 'hidden' : curStage === 10 ? 'cinch-bow' : 'orbit';
      const ribbonX =
        curStage === 9 ? (isMobile ? 0 : 1.08) : curStage === 10 ? (isMobile ? 0 : 0.92) : 0;
      silkRibbon.update(clockTime, ribbonMode, ribbonX);

      // 4) Photorealistic Petal Storm ("flower ki tukde")
      const stormMode =
        curStage <= 1
          ? 'intro-converge'
          : curStage === 2
          ? 'dive'
          : curStage >= 9
          ? 'finale'
          : 'bouquet';
      petalStorm.update(
        clockTime,
        dt || 0.016,
        stormMode,
        smoothAssemble,
        shakeEnergyRef.current * 0.6,
        cursorWorld
      );

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', handleVis);
      heroRanunculus.dispose();
      petalStorm.dispose();
      silkRibbon.dispose();
      bouquetSlots.forEach((s) => {
        s.geom.dispose();
        s.mat.dispose();
        s.tex.dispose();
        (s.shadow.material as THREE.Material).dispose();
      });
      shadowGeom.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="envoi-canvas-stage" aria-hidden="true" />;
};
