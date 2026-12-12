import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles } from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { HOVERBOARD_MAP } from '../data/hoverboards';
import { buildCharacterRig3D, updateCharacterRigAnimation } from '../engine3d/characterRig3d';
import { buildCrate3D } from '../engine3d/crate3d';
import { buildCollectible3D, buildHoverboard3D } from '../engine3d/hoverboard3d';
import {
  createStudioRenderer,
  disposeObject3D,
  scheduleFrame,
} from '../engine3d/threeUtils';
import { getCharacterName, getCrateName, getHoverboardName, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { CrateDef, CrateOpenResult, Language } from '../types/game';

interface CrateOpening3DProps {
  crate: CrateDef;
  result: CrateOpenResult;
  lang: Language;
  onCollect: () => void;
}

/**
 * Full real-time 3D animated crate opening scene:
 * 1. Crate drops & floats onto illuminated pedestal as camera zooms in
 * 2. Mechanical side latches retract outward with metallic click
 * 3. Hinged lid swings open upward as volumetric light beam & sparks erupt
 * 4. Real 3D reward object (unlocked character, hoverboard, or currency crystal/coin/key bundle) rises and spins
 * 5. Reward title & Collect button appear for player confirmation
 */
export const CrateOpening3D: React.FC<CrateOpening3DProps> = ({
  crate,
  result,
  lang,
  onCollect,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [readyToCollect, setReadyToCollect] = useState(false);

  const unlockedChar = result.unlockedCharacterId
    ? CHARACTER_MAP[result.unlockedCharacterId]
    : undefined;
  const unlockedBoard = result.unlockedHoverboardId
    ? HOVERBOARD_MAP[result.unlockedHoverboardId]
    : undefined;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(360, Math.floor(rect.height));

    const bundle = createStudioRenderer(w, h, { highQuality: true });
    const { renderer, isSoftwareGl, applyEnvironment } = bundle;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071022');
    scene.fog = new THREE.Fog('#071022', 8, 22);
    const envTex = applyEnvironment(scene);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 40);
    camera.position.set(0, 2.5, 5.6);
    camera.lookAt(0, 0.9, 0);

    // Stage lighting
    const hemi = new THREE.HemisphereLight('#bae6fd', '#0f172a', 1.1);
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(3.2, 6, 4.5);
    key.castShadow = true;
    const rim = new THREE.DirectionalLight(crate.glowColor, 1.6);
    rim.position.set(-3.5, 3, -3);
    const coreLight = new THREE.PointLight(crate.glowColor, 0, 8);
    coreLight.position.set(0, 1.3, 0.4);
    scene.add(hemi, key, rim, coreLight);

    // Metallic Platform Floor + Pedestal Disc
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 40),
      new THREE.MeshStandardMaterial({ color: '#0b152b', roughness: 0.42, metalness: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.65, 0.16, 32),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.85 })
    );
    pedestal.position.y = 0.08;
    pedestal.receiveShadow = true;
    const pedGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.03, 10, 36),
      new THREE.MeshBasicMaterial({ color: crate.glowColor })
    );
    pedGlow.rotation.x = Math.PI / 2;
    pedGlow.position.y = 0.16;
    scene.add(pedestal, pedGlow);

    // Build 3D Crate Rig
    const crateRig = buildCrate3D(crate);
    crateRig.root.position.set(0, 0.16, 0);
    scene.add(crateRig.root);

    // Build Actual 3D Reward Model inside crate
    const rewardPivot = new THREE.Group();
    rewardPivot.position.set(0, 0.55, 0);
    rewardPivot.scale.setScalar(0.01);
    rewardPivot.visible = false;
    scene.add(rewardPivot);

    let charRig: ReturnType<typeof buildCharacterRig3D> | null = null;
    if (unlockedChar) {
      charRig = buildCharacterRig3D(unlockedChar);
      charRig.root.rotation.y = Math.PI;
      charRig.root.scale.setScalar(0.82);
      rewardPivot.add(charRig.root);
    } else if (unlockedBoard) {
      const board = buildHoverboard3D(unlockedBoard);
      board.scale.setScalar(1.25);
      board.rotation.x = 0.28;
      board.rotation.y = 0.45;
      rewardPivot.add(board);
    } else {
      // Currency reward bundle (coins, keys, crystal tokens)
      const coinMesh = buildCollectible3D('coin');
      coinMesh.scale.setScalar(1.45);
      coinMesh.position.set(result.keys > 0 || result.tokens > 0 ? -0.45 : 0, 0.45, 0);
      rewardPivot.add(coinMesh);

      if (result.keys > 0) {
        const keyMesh = buildCollectible3D('key');
        keyMesh.scale.setScalar(1.35);
        keyMesh.position.set(0.45, 0.52, 0.12);
        rewardPivot.add(keyMesh);
      }
      if (result.tokens > 0) {
        const tokMesh = buildCollectible3D('token');
        tokMesh.scale.setScalar(1.25);
        tokMesh.position.set(0, 0.78, -0.15);
        rewardPivot.add(tokMesh);
      }
    }

    // Burst Sparks Pool
    const sparkGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const sparks: {
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      active: boolean;
    }[] = [];
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(
        sparkGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? crate.glowColor : '#fde047' })
      );
      m.visible = false;
      scene.add(m);
      sparks.push({ mesh: m, vx: 0, vy: 0, vz: 0, active: false });
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = Math.max(320, Math.floor(entry.contentRect.width));
        const ch = Math.max(320, Math.floor(entry.contentRect.height));
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch, false);
      }
    });
    ro.observe(container);

    const scheduleRef = { rafId: 0, timeoutId: 0 };
    let disposed = false;
    let lastTime = performance.now();
    let t = 0;
    let playedLocks = false;
    let playedLid = false;
    let playedReveal = false;
    let markedReady = false;

    const triggerSparks = () => {
      for (const s of sparks) {
        s.active = true;
        s.mesh.visible = true;
        s.mesh.position.set((Math.random() - 0.5) * 0.6, 1.0, (Math.random() - 0.5) * 0.4);
        s.vx = (Math.random() - 0.5) * 4.8;
        s.vy = 2.4 + Math.random() * 4.5;
        s.vz = (Math.random() - 0.5) * 4.8;
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      t += dt;

      // Phase 1 (0..0.55s): Crate floats and camera zooms smoothly closer
      if (t < 0.55) {
        const p = t / 0.55;
        const ease = 1 - Math.pow(1 - p, 3);
        camera.position.set(0, THREE.MathUtils.lerp(2.6, 2.0, ease), THREE.MathUtils.lerp(5.6, 3.85, ease));
        camera.lookAt(0, THREE.MathUtils.lerp(0.85, 1.15, ease), 0);
        crateRig.root.position.y = 0.16 + Math.sin(p * Math.PI) * 0.25;
        crateRig.root.rotation.y = (1 - ease) * 1.4;
      }

      // Phase 2 (0.55..0.95s): Latches unlock & retract outward
      if (t >= 0.55 && t < 0.95) {
        if (!playedLocks) {
          playedLocks = true;
          audioManager.playCrateLock();
        }
        const p = (t - 0.55) / 0.4;
        crateRig.root.rotation.y = THREE.MathUtils.damp(crateRig.root.rotation.y, 0, 12, dt);
        crateRig.lockLeft.position.x = THREE.MathUtils.lerp(-0.78, -1.06, p);
        crateRig.lockLeft.rotation.z = p * 0.48;
        crateRig.lockRight.position.x = THREE.MathUtils.lerp(0.78, 1.06, p);
        crateRig.lockRight.rotation.z = -p * 0.48;
        crateRig.coreGlow.scale.setScalar(1 + p * 0.35);
      }

      // Phase 3 (0.95..1.45s): Hinged lid swings open + volumetric light beam flares
      if (t >= 0.95) {
        if (!playedLid) {
          playedLid = true;
          audioManager.playCrateLidOpen();
          triggerSparks();
        }
        const lidP = Math.min(1, (t - 0.95) / 0.48);
        const lidEase = 1 - Math.pow(1 - lidP, 3);
        crateRig.lidPivot.rotation.x = -lidEase * 2.05;
        const beamMat = crateRig.lightBeam.material as THREE.MeshBasicMaterial;
        beamMat.opacity = Math.min(0.42, lidEase * 0.48);
        coreLight.intensity = lidEase * 5.0;
      }

      // Phase 4 (1.3s+): 3D Reward rises smoothly out of crate & rotates cleanly
      if (t >= 1.3) {
        if (!playedReveal) {
          playedReveal = true;
          audioManager.playCrateReveal();
        }
        const revP = Math.min(1, (t - 1.3) / 0.62);
        const revEase = 1 - Math.pow(1 - revP, 3);
        rewardPivot.visible = true;
        rewardPivot.position.y = THREE.MathUtils.lerp(0.65, unlockedChar ? 1.38 : 1.75, revEase);
        rewardPivot.scale.setScalar(THREE.MathUtils.lerp(0.15, 1.0, revEase));
        rewardPivot.rotation.y += dt * 1.15;

        if (charRig) {
          updateCharacterRigAnimation(charRig, 'idle', dt, t, { isPreview: true });
        }

        // Camera frames emerging reward gracefully
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 2.25, 4, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, 4.15, 4, dt);
        camera.lookAt(0, 1.55, 0);
      }

      if (t >= 1.9 && !markedReady) {
        markedReady = true;
        setReadyToCollect(true);
      }

      // Sparks simulation
      for (const s of sparks) {
        if (!s.active) continue;
        s.vy -= 9.5 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        if (s.mesh.position.y < 0.05) {
          s.active = false;
          s.mesh.visible = false;
        }
      }

      renderer.render(scene, camera);
      scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);
    };

    scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);

    return () => {
      disposed = true;
      cancelAnimationFrame(scheduleRef.rafId);
      clearTimeout(scheduleRef.timeoutId);
      ro.disconnect();
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
    };
  }, [crate, result.keys, result.tokens, unlockedBoard, unlockedChar]);

  const unlockedTitle = unlockedChar
    ? getCharacterName(lang, unlockedChar)
    : unlockedBoard
      ? getHoverboardName(lang, unlockedBoard)
      : null;

  return (
    <div className="fixed inset-0 bg-[#040814]/95 z-50 flex flex-col items-center justify-center p-4">
      <div className="relative w-full max-w-lg h-[540px] max-h-[88vh] rounded-2xl overflow-hidden border border-cyan-400/45 bg-[#071022] shadow-2xl flex flex-col">
        {/* Live 3D Crate Opening Viewport */}
        <div ref={mountRef} className="w-full h-full flex-1" />

        {/* Top Crate Header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 p-4 text-center">
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            {getCrateName(lang, crate)}
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
            {readyToCollect ? tr(lang, 'rewards') : tr(lang, 'openCrate')}
          </h2>
        </div>

        {/* Bottom Reward Details & Collect Button (Appears cleanly after lid opens & reward emerges) */}
        {readyToCollect && (
          <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#040814] via-[#040814]/95 to-transparent space-y-3 text-center">
            {unlockedTitle && (
              <div className="inline-flex items-center gap-2 font-display text-xl font-extrabold text-amber-300">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>{unlockedTitle}</span>
              </div>
            )}

            <div className="py-2.5 px-4 rounded-xl bg-slate-900/90 border border-slate-700 font-mono-num text-sm text-cyan-200 font-semibold">
              {lang === 'ar' ? result.summaryAr : result.summary}
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playCrateCollect();
                onCollect();
              }}
              className="w-full py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-base transition active:scale-[0.98]"
            >
              {tr(lang, 'collectReward')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
