import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowDown, ArrowUp, Coins, KeyRound, Pause, Play, Shield, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { COLLECTIBLE_WORDS, POWER_UP_MAP } from '../data/economy';
import { HOVERBOARD_MAP } from '../data/hoverboards';
import { ENVIRONMENTS } from '../data/worlds';
import {
  CharacterAnimState3D,
  buildCharacterRig3D,
  updateCharacterRigAnimation,
} from '../engine3d/characterRig3d';
import { Environment3D, LANE_WIDTH_3D } from '../engine3d/environment3d';
import { buildCollectible3D, buildHoverboard3D } from '../engine3d/hoverboard3d';
import { buildObstacle3D } from '../engine3d/obstacle3d';
import {
  createContactShadowTexture,
  createStudioRenderer,
  disposeObject3D,
  scheduleFrame,
} from '../engine3d/threeUtils';
import { TrackGenerator } from '../engine/trackGenerator';
import { getHoverboardName, getWorldName, isRtl, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import {
  EnvironmentDef,
  GraphicsQuality,
  ObstacleDef,
  PlayerSaveData,
  PowerUpType,
  RunSummary,
} from '../types/game';

interface GameCanvasProps {
  save: PlayerSaveData;
  onRunComplete: (
    run: Omit<RunSummary, 'isNewBest' | 'xpEarned' | 'newlyCompletedMissions' | 'newlyUnlockedAchievements'>
  ) => void;
  onQuitToMenu: () => void;
  onToggleMute?: () => void;
}

interface BurstParticle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface HudSnapshot {
  score: number;
  distance: number;
  coins: number;
  keys: number;
  tokens: number;
  word: string;
  mask: boolean[];
  activePowerUps: { type: PowerUpType; remaining: number; duration: number }[];
  hoverboardActiveSec: number;
  hoverboardCooldownSec: number;
  envName: string;
  wordBanner: string | null;
  sectorBanner: string | null;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  save,
  onRunComplete,
  onQuitToMenu,
  onToggleMute,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(!save.settings.sfxEnabled || save.settings.sfxVolume <= 0.01);

  const selectedChar = CHARACTER_MAP[save.selectedCharacterId] || CHARACTER_MAP.nova;
  const selectedBoard = HOVERBOARD_MAP[save.selectedHoverboardId] || HOVERBOARD_MAP.neon_rider;
  const lang = save.settings.language;
  const rtl = isRtl(lang);

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    distance: 0,
    coins: 0,
    keys: 0,
    tokens: 0,
    word: COLLECTIBLE_WORDS[0].word,
    mask: new Array(COLLECTIBLE_WORDS[0].word.length).fill(false),
    activePowerUps: [],
    hoverboardActiveSec: 0,
    hoverboardCooldownSec: 0,
    envName: getWorldName(lang, ENVIRONMENTS[0]),
    wordBanner: null,
    sectorBanner: null,
  });

  // Mutable engine state ref for zero-re-render 60fps loop
  const engineRef = useRef({
    paused: false,
    ended: false,
    dyingTimer: 0,
    time: 0,
    distance: 0,
    score: 0,
    coins: 0,
    keys: 0,
    tokens: 0,
    obstaclesAvoided: 0,
    powerUpsUsed: 0,
    hoverboardsUsed: 0,
    targetLane: 1,
    visualLane: 1,
    prevVisualLane: 1,
    jumpY: 0,
    jumpVel: 0,
    supportY: 0,
    surfaceType: 'asphalt' as 'asphalt' | 'metal',
    wasOnRoof: false,
    jumpPrepTimer: 0,
    pendingJumpVel: 0,
    landTimer: 0,
    slideTimer: 0,
    invulnTimer: 0,
    shakeTimer: 0,
    hoverboardTimer: 0,
    hoverboardCooldown: 0,
    hoverHumTimer: 0,
    activeWordIndex: 0,
    wordMask: new Array(COLLECTIBLE_WORDS[0].word.length).fill(false) as boolean[],
    wordsCompleted: [] as string[],
    activePowerUps: {} as Partial<Record<PowerUpType, number>>,
    envIndex: 0,
    reachedEnvironments: ['neon_megacity'] as string[],
    wordBannerText: null as string | null,
    wordBannerTimer: 0,
    sectorBannerText: null as string | null,
    sectorBannerTimer: 0,
    generator: new TrackGenerator(),
    lastHudSync: 0,
    footstepTimer: 0,
    cameraX: 0,
    cameraY: 2.68,
    cameraFov: 60,
  });

  // Keep muted state synced with settings
  useEffect(() => {
    setMuted(!save.settings.sfxEnabled || save.settings.sfxVolume <= 0.01);
  }, [save.settings.sfxEnabled, save.settings.sfxVolume]);

  // Keep paused ref & ambience synced
  useEffect(() => {
    engineRef.current.paused = paused;
    if (paused) {
      audioManager.stopAmbience();
    } else if (!engineRef.current.ended && !muted) {
      audioManager.startAmbience(ENVIRONMENTS[engineRef.current.envIndex].id);
    }
  }, [muted, paused]);

  // Stop ambience on unmount
  useEffect(() => {
    return () => {
      audioManager.stopAmbience();
    };
  }, []);

  // Auto-pause when tab/app is backgrounded
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && !engineRef.current.ended) {
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const vibrate = useCallback(
    (ms: number) => {
      if (save.settings.vibration && typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(ms);
        } catch {
          // ignore
        }
      }
    },
    [save.settings.vibration]
  );

  // Player actions
  const moveLeft = useCallback(() => {
    const st = engineRef.current;
    if (st.paused || st.ended || st.dyingTimer > 0) return;
    if (st.targetLane > 0) {
      st.targetLane -= 1;
      if (st.hoverboardTimer > 0) audioManager.playHoverboardMove();
      else audioManager.playLaneSwitch();
    }
  }, []);

  const moveRight = useCallback(() => {
    const st = engineRef.current;
    if (st.paused || st.ended || st.dyingTimer > 0) return;
    if (st.targetLane < 2) {
      st.targetLane += 1;
      if (st.hoverboardTimer > 0) audioManager.playHoverboardMove();
      else audioManager.playLaneSwitch();
    }
  }, []);

  const triggerJump = useCallback(() => {
    const st = engineRef.current;
    if (st.paused || st.ended || st.dyingTimer > 0) return;
    const grounded = st.jumpY <= st.supportY + 0.14 && st.jumpPrepTimer <= 0;
    if (grounded) {
      const hasQuantumJump = (st.activePowerUps.quantum_jump || 0) > 0;
      const launchVel = hasQuantumJump ? 12.2 : 10.7;
      st.slideTimer = 0;
      st.jumpPrepTimer = 0.045;
      st.pendingJumpVel = launchVel;
      audioManager.playJumpPrep();
    }
  }, []);

  const triggerSlide = useCallback(() => {
    const st = engineRef.current;
    if (st.paused || st.ended || st.dyingTimer > 0) return;
    st.jumpPrepTimer = 0;
    if (st.jumpY > st.supportY + 0.12) {
      // Snappy fast-fall dive into protective roll
      st.jumpVel = Math.min(st.jumpVel, -17.5);
    }
    st.slideTimer = 0.68;
    audioManager.playSlide();
  }, []);

  const activateHoverboard = useCallback(() => {
    const st = engineRef.current;
    if (st.paused || st.ended || st.dyingTimer > 0) return;
    if (st.hoverboardTimer <= 0 && st.hoverboardCooldown <= 0) {
      st.hoverboardTimer = selectedBoard.durationSec;
      st.hoverboardsUsed += 1;
      audioManager.playHoverboardActivate();
      vibrate(25);
    }
  }, [selectedBoard.durationSec, vibrate]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (!engineRef.current.ended && engineRef.current.dyingTimer <= 0) {
          setPaused((prev) => !prev);
        }
        return;
      }
      if (engineRef.current.paused) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLeft();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveRight();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        triggerJump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        triggerSlide();
      } else if (e.key === ' ') {
        e.preventDefault();
        activateHoverboard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveLeft, moveRight, triggerJump, triggerSlide, activateHoverboard]);

  // Touch swipe + double-tap gesture tracking
  const touchRef = useRef({
    startX: 0,
    startY: 0,
    swiped: false,
    lastTapAt: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (engineRef.current.paused) return;
    touchRef.current.startX = e.clientX;
    touchRef.current.startY = e.clientY;
    touchRef.current.swiped = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (engineRef.current.paused || touchRef.current.swiped) return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;

    const threshold = save.settings.controlSensitivity === 'high' ? 22 : 34;
    const dx = e.clientX - touchRef.current.startX;
    const dy = e.clientY - touchRef.current.startY;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    touchRef.current.swiped = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) moveLeft();
      else moveRight();
    } else {
      if (dy < 0) triggerJump();
      else triggerSlide();
    }
  };

  const handlePointerUp = () => {
    if (engineRef.current.paused) return;
    if (!touchRef.current.swiped) {
      const now = performance.now();
      if (now - touchRef.current.lastTapAt < 300) {
        activateHoverboard();
        touchRef.current.lastTapAt = 0;
      } else {
        touchRef.current.lastTapAt = now;
      }
    }
  };

  // Main Three.js 3D Scene & 60fps Game Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const initW = Math.max(320, Math.floor(rect.width));
    const initH = Math.max(480, Math.floor(rect.height));
    const effectiveQuality: GraphicsQuality = save.settings.performanceMode
      ? 'low'
      : save.settings.graphicsQuality;
    const highQuality = effectiveQuality === 'high';

    const bundle = createStudioRenderer(initW, initH, {
      highQuality,
      shadows: effectiveQuality !== 'low',
    });
    const { renderer, isSoftwareGl, maxAnisotropy, applyEnvironment } = bundle;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = applyEnvironment(scene);
    scene.environmentIntensity = 0.35;
    const camera = new THREE.PerspectiveCamera(60, initW / initH, 0.2, 320);
    camera.position.set(0, 2.68, 5.45);
    camera.lookAt(0, 1.52, -24);

    // 1. Natural + Futuristic 3D World Environment
    const environment3D = new Environment3D(scene, maxAnisotropy, effectiveQuality);

    // 2. Player Character Rig + Equipped Hoverboard + Contact Shadow + Auras
    const playerContainer = new THREE.Group();
    scene.add(playerContainer);

    const charRig = buildCharacterRig3D(selectedChar);
    playerContainer.add(charRig.root);

    const boardMesh = buildHoverboard3D(selectedBoard);
    boardMesh.visible = false;
    boardMesh.position.set(0, 0.08, 0);
    charRig.boardMount.add(boardMesh);

    const shadowTex = createContactShadowTexture();
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, 0.03, 0);
    scene.add(shadowDisc);

    // Shield & Magnet 3D Auras
    const shieldSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 20, 16),
      new THREE.MeshPhysicalMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.24,
        roughness: 0.1,
        metalness: 0.2,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );
    shieldSphere.position.set(0, 0.95, 0);
    shieldSphere.visible = false;
    playerContainer.add(shieldSphere);

    const magnetRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.035, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.85 })
    );
    magnetRing.rotation.x = Math.PI / 2;
    magnetRing.position.set(0, 0.95, 0);
    magnetRing.visible = false;
    playerContainer.add(magnetRing);

    // 3. Dynamic Pooled Layers for Obstacles, Collectibles & Particles (zero runtime allocations!)
    const obstaclesLayer = new THREE.Group();
    const collectiblesLayer = new THREE.Group();
    const particlesLayer = new THREE.Group();
    scene.add(obstaclesLayer, collectiblesLayer, particlesLayer);

    const activeObsMeshes = new Map<number, { defId: string; mesh: THREE.Group }>();
    const freeObsPools = new Map<string, THREE.Group[]>();

    const acquireObsMesh = (def: ObstacleDef): THREE.Group => {
      const pool = freeObsPools.get(def.id);
      if (pool && pool.length > 0) {
        const mesh = pool.pop()!;
        mesh.visible = true;
        return mesh;
      }
      return buildObstacle3D(def);
    };

    const releaseObsMesh = (defId: string, mesh: THREE.Group) => {
      obstaclesLayer.remove(mesh);
      mesh.visible = false;
      let pool = freeObsPools.get(defId);
      if (!pool) {
        pool = [];
        freeObsPools.set(defId, pool);
      }
      if (pool.length < 8) {
        pool.push(mesh);
      } else {
        disposeObject3D(mesh);
      }
    };

    const activeColMeshes = new Map<number, { key: string; mesh: THREE.Group }>();
    const freeColPools = new Map<string, THREE.Group[]>();

    const acquireColMesh = (
      kind: 'coin' | 'key' | 'token' | 'letter' | 'powerup',
      letter?: string,
      powerUpType?: PowerUpType
    ): { key: string; mesh: THREE.Group } => {
      const key = `${kind}_${letter || ''}_${powerUpType || ''}`;
      const pool = freeColPools.get(key);
      if (pool && pool.length > 0) {
        const mesh = pool.pop()!;
        mesh.visible = true;
        return { key, mesh };
      }
      return { key, mesh: buildCollectible3D(kind, letter, powerUpType) };
    };

    const releaseColMesh = (key: string, mesh: THREE.Group) => {
      collectiblesLayer.remove(mesh);
      mesh.visible = false;
      let pool = freeColPools.get(key);
      if (!pool) {
        pool = [];
        freeColPools.set(key, pool);
      }
      if (pool.length < 24) {
        pool.push(mesh);
      } else {
        disposeObject3D(mesh);
      }
    };

    // Pooled 3D burst particles
    const particleGeo = new THREE.SphereGeometry(0.085, 6, 6);
    const particleSlots: BurstParticle3D[] = [];
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
      const mesh = new THREE.Mesh(particleGeo, mat);
      mesh.visible = false;
      particlesLayer.add(mesh);
      particleSlots.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6 });
    }

    const spawnBurst3D = (x: number, y: number, z: number, color: string, count: number) => {
      const maxCount = save.settings.performanceMode ? Math.min(count, 4) : count;
      let spawned = 0;
      for (const slot of particleSlots) {
        if (spawned >= maxCount) break;
        if (slot.life > 0) continue;
        slot.life = 0.42 + Math.random() * 0.25;
        slot.maxLife = slot.life;
        slot.vx = (Math.random() - 0.5) * 6.5;
        slot.vy = 1.8 + Math.random() * 4.5;
        slot.vz = (Math.random() - 0.5) * 5.0;
        slot.mesh.position.set(x, y, z);
        slot.mesh.scale.setScalar(1);
        (slot.mesh.material as THREE.MeshBasicMaterial).color.set(color);
        slot.mesh.visible = true;
        spawned += 1;
      }
    };

    // ResizeObserver keeps projection crisp on mobile & desktop
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = Math.max(480, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    ro.observe(container);

    engineRef.current.generator.reset();
    if (!engineRef.current.paused && !audioManager.isMasterMuted()) {
      audioManager.startAmbience(ENVIRONMENTS[0].id);
    }

    const scheduleRef = { rafId: 0, timeoutId: 0 };
    let disposed = false;
    let lastTime = performance.now();

    const finishRunNow = () => {
      const st = engineRef.current;
      if (st.ended) return;
      st.ended = true;
      audioManager.stopAmbience();
      onRunComplete({
        score: Math.floor(st.score),
        distance: Math.floor(st.distance),
        coinsCollected: st.coins,
        keysCollected: st.keys,
        tokensCollected: st.tokens,
        wordsCompleted: st.wordsCompleted,
        obstaclesAvoided: st.obstaclesAvoided,
        powerUpsUsed: st.powerUpsUsed,
        hoverboardsUsed: st.hoverboardsUsed,
        reachedEnvironments: st.reachedEnvironments,
      });
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const st = engineRef.current;
      let metersPerSec = 23;

      // --- UPDATE GAMEPLAY & PHYSICS ---
      if (!st.paused && !st.ended) {
        st.time += dt;

        if (st.dyingTimer > 0) {
          st.dyingTimer -= dt;
          if (st.shakeTimer > 0) st.shakeTimer = Math.max(0, st.shakeTimer - dt);
          if (st.dyingTimer <= 0) {
            finishRunNow();
          }
        } else {
          const boostActive = (st.activePowerUps.energy_boost || 0) > 0;
          const speedMult = 1 + Math.min(1.05, st.distance / 3200);
          metersPerSec = 23 * speedMult * (boostActive ? 1.58 : 1);

          st.distance += metersPerSec * dt;
          const scoreMult = (st.activePowerUps.coin_multiplier || 0) > 0 ? 3 : 1;
          st.score += metersPerSec * 2.3 * scoreMult * dt;

          // World progression & natural biome transitions
          let targetEnvIdx = 0;
          for (let i = ENVIRONMENTS.length - 1; i >= 0; i--) {
            if (st.distance >= ENVIRONMENTS[i].unlockDistanceM) {
              targetEnvIdx = i;
              break;
            }
          }
          if (targetEnvIdx !== st.envIndex) {
            st.envIndex = targetEnvIdx;
            const env = ENVIRONMENTS[targetEnvIdx];
            if (!st.reachedEnvironments.includes(env.id)) {
              st.reachedEnvironments.push(env.id);
            }
            st.sectorBannerText = `${tr(lang, 'enteringSector')}: ${getWorldName(lang, env)}`;
            st.sectorBannerTimer = 2.8;
            if (!audioManager.isMasterMuted()) {
              audioManager.startAmbience(env.id);
            }
          }

          // Timers
          if (st.invulnTimer > 0) st.invulnTimer = Math.max(0, st.invulnTimer - dt);
          if (st.shakeTimer > 0) st.shakeTimer = Math.max(0, st.shakeTimer - dt);
          if (st.landTimer > 0) st.landTimer = Math.max(0, st.landTimer - dt);
          if (st.slideTimer > 0) st.slideTimer = Math.max(0, st.slideTimer - dt);
          if (st.wordBannerTimer > 0) {
            st.wordBannerTimer = Math.max(0, st.wordBannerTimer - dt);
            if (st.wordBannerTimer <= 0) st.wordBannerText = null;
          }
          if (st.sectorBannerTimer > 0) {
            st.sectorBannerTimer = Math.max(0, st.sectorBannerTimer - dt);
            if (st.sectorBannerTimer <= 0) st.sectorBannerText = null;
          }

          if (st.hoverboardTimer > 0) {
            st.hoverboardTimer = Math.max(0, st.hoverboardTimer - dt);
            st.hoverHumTimer -= dt;
            if (st.hoverHumTimer <= 0) {
              audioManager.playHoverboardHumTick();
              st.hoverHumTimer = 0.24;
            }
            if (st.hoverboardTimer <= 0) {
              st.hoverboardCooldown = selectedBoard.cooldownSec;
            }
          } else if (st.hoverboardCooldown > 0) {
            st.hoverboardCooldown = Math.max(0, st.hoverboardCooldown - dt);
          }

          // Active Power-up countdowns
          (Object.keys(st.activePowerUps) as PowerUpType[]).forEach((k) => {
            const rem = st.activePowerUps[k];
            if (rem !== undefined) {
              if (rem - dt <= 0) delete st.activePowerUps[k];
              else st.activePowerUps[k] = rem - dt;
            }
          });

          // Jump anticipation -> upward launch
          if (st.jumpPrepTimer > 0) {
            st.jumpPrepTimer -= dt;
            if (st.jumpPrepTimer <= 0) {
              st.jumpVel = st.pendingJumpVel || 10.7;
              st.pendingJumpVel = 0;
              if (st.hoverboardTimer > 0) audioManager.playHoverboardJump();
              else audioManager.playJump();
            }
          }

          // Smooth lateral lane spring
          st.prevVisualLane = st.visualLane;
          st.visualLane = THREE.MathUtils.damp(st.visualLane, st.targetLane, 16, dt);

          // Advance procedural obstacles & collectibles
          st.generator.update(
            dt,
            metersPerSec,
            st.distance,
            st.activeWordIndex,
            st.wordMask,
            () => {
              st.obstaclesAvoided += 1;
            }
          );

          // --- CLIMBABLE TOP-SURFACE HEIGHT & FRONT COLLISION RESOLUTION ---
          let nextSupportY = 0;
          let nextSurface: 'asphalt' | 'metal' = 'asphalt';
          let climbedThisFrame = false;

          const activeObstacles = st.generator.getActiveObstacles();

          for (const obs of activeObstacles) {
            if (obs.hit || obs.def.category !== 'CLIMBABLE') continue;
            const len = obs.def.lengthScale ?? 12;
            const topY = obs.def.climbableTopY ?? 1.9;
            const hasRamp = !!obs.def.hasRamp;

            // Player is at Z = 0, so localZ = -obs.z within [-len/2, +len/2]
            const localZ = -obs.z;
            if (
              Math.abs(obs.lane - st.visualLane) < 0.45 &&
              localZ >= -len * 0.5 - 0.15 &&
              localZ <= len * 0.5 + 0.25
            ) {
              let surfaceH = topY;
              const isOnFrontRamp = hasRamp && localZ > len * 0.5 - 3.45;
              if (isOnFrontRamp) {
                const t = THREE.MathUtils.clamp((len * 0.5 - localZ) / 3.4, 0, 1);
                surfaceH = t * topY;
              }

              // Runner is high enough to stand/walk/climb up on this ramp or roof!
              if (st.jumpY >= surfaceH - 0.54) {
                if (surfaceH > nextSupportY) {
                  nextSupportY = surfaceH;
                  nextSurface = 'metal';
                  climbedThisFrame = true;
                }
              } else if (st.invulnTimer <= 0) {
                // Blocked by solid front wall or tall side wall of truck/train!
                obs.hit = true;
                obs.active = false;
                const px = (st.visualLane - 1) * LANE_WIDTH_3D;
                if (boostActive) {
                  st.obstaclesAvoided += 1;
                  spawnBurst3D(px, 1.1, 0, '#fb923c', 12);
                } else if (st.hoverboardTimer > 0) {
                  st.hoverboardTimer = 0;
                  st.hoverboardCooldown = selectedBoard.cooldownSec;
                  st.invulnTimer = 1.05;
                  st.shakeTimer = 0.28;
                  audioManager.playHoverboardBreak();
                  vibrate(45);
                  spawnBurst3D(px, 0.9, 0, selectedBoard.visuals.glowColor, 16);
                } else if ((st.activePowerUps.shield || 0) > 0) {
                  delete st.activePowerUps.shield;
                  st.invulnTimer = 1.05;
                  st.shakeTimer = 0.28;
                  audioManager.playHoverboardBreak();
                  vibrate(40);
                  spawnBurst3D(px, 1.1, 0, '#22d3ee', 16);
                } else {
                  st.dyingTimer = 0.7;
                  st.shakeTimer = 0.45;
                  audioManager.playCollision();
                  vibrate(90);
                  spawnBurst3D(px, 1.0, 0, '#f43f5e', 24);
                  break;
                }
              }
            }
          }

          if (st.dyingTimer <= 0) {
            if (climbedThisFrame && !st.wasOnRoof) {
              audioManager.playClimbOnto();
            }
            st.wasOnRoof = climbedThisFrame;
            st.supportY = nextSupportY;
            st.surfaceType = nextSurface;

            // Vertical Jump & Roof Landing Physics
            const lowGrav = (st.activePowerUps.gravity_control || 0) > 0;
            const gravity = lowGrav ? 16.5 : 24.5;

            if (st.jumpY > st.supportY || st.jumpVel !== 0) {
              const prevAir = st.jumpY > st.supportY + 0.16;
              st.jumpY += st.jumpVel * dt;
              st.jumpVel -= gravity * dt;

              if (st.jumpY <= st.supportY) {
                st.jumpY = st.supportY;
                st.jumpVel = 0;
                if (prevAir) {
                  st.landTimer = 0.14;
                  audioManager.playLand(st.surfaceType);
                }
              }
            } else {
              // Smoothly hug ramp rise or drop cleanly when running off roof edge
              if (st.supportY > st.jumpY) {
                st.jumpY = st.supportY;
              }
            }

            // Footsteps matched to surface (asphalt road vs. metal train/truck roof)
            if (st.jumpY <= st.supportY + 0.06 && st.slideTimer <= 0 && st.hoverboardTimer <= 0) {
              st.footstepTimer -= dt;
              if (st.footstepTimer <= 0) {
                audioManager.playFootstep(st.surfaceType);
                st.footstepTimer = Math.max(0.18, 0.28 / speedMult);
              }
            }

            // Collectibles (Magnet & Auto Collector attract across 3D lanes & roofs)
            const hasMagnet = (st.activePowerUps.magnet || 0) > 0;
            const hasAuto = (st.activePowerUps.auto_collector || 0) > 0;
            const coinMult =
              ((st.activePowerUps.double_coins || 0) > 0 ? 2 : 1) *
              ((st.activePowerUps.coin_multiplier || 0) > 0 ? 3 : 1);

            for (const col of st.generator.getActiveCollectibles()) {
              if (
                (hasMagnet && col.kind === 'coin' && col.z > -24 && col.z < 1.5) ||
                (hasAuto && col.z > -20 && col.z < 1.5)
              ) {
                col.lane = THREE.MathUtils.damp(col.lane, st.visualLane, 12, dt);
                col.yOffset = THREE.MathUtils.damp(col.yOffset, st.jumpY + 0.9, 10, dt);
              }

              if (Math.abs(col.z) < 1.45 && Math.abs(col.lane - st.visualLane) < 0.56) {
                const playerMidY = st.jumpY + 0.85;
                if (Math.abs(col.yOffset - playerMidY) < 1.25 || hasMagnet || hasAuto) {
                  col.collected = true;
                  const cx = (col.lane - 1) * LANE_WIDTH_3D;
                  const cy = col.yOffset;
                  if (col.kind === 'coin') {
                    st.coins += coinMult;
                    st.score += 15 * coinMult;
                    audioManager.playCoin();
                    spawnBurst3D(cx, cy, 0, '#fbbf24', 6);
                  } else if (col.kind === 'key') {
                    st.keys += 1;
                    st.score += 120;
                    audioManager.playKey();
                    spawnBurst3D(cx, cy, 0, '#38bdf8', 10);
                  } else if (col.kind === 'token') {
                    st.tokens += 1;
                    st.score += 90;
                    audioManager.playKey();
                    spawnBurst3D(cx, cy, 0, '#e879f9', 10);
                  } else if (col.kind === 'letter' && col.letter) {
                    const wordObj = COLLECTIBLE_WORDS[st.activeWordIndex % COLLECTIBLE_WORDS.length];
                    const idx = wordObj.word
                      .split('')
                      .findIndex((ch, i) => ch === col.letter && !st.wordMask[i]);
                    if (idx !== -1) {
                      st.wordMask[idx] = true;
                      audioManager.playLetter();
                      spawnBurst3D(cx, cy, 0, '#f472b6', 12);

                      if (st.wordMask.every(Boolean)) {
                        st.wordsCompleted.push(wordObj.id);
                        st.coins += wordObj.rewardCoins;
                        st.keys += wordObj.rewardKeys;
                        st.tokens += wordObj.rewardTokens;
                        st.score += 600;
                        st.wordBannerText = `${tr(lang, 'wordCompleteBanner')} ${wordObj.word} (+${wordObj.rewardCoins} / +${wordObj.rewardKeys}🔑)`;
                        st.wordBannerTimer = 2.6;
                        audioManager.playWordComplete();
                        spawnBurst3D((st.visualLane - 1) * LANE_WIDTH_3D, st.jumpY + 1.2, 0, '#22d3ee', 20);

                        st.activeWordIndex = (st.activeWordIndex + 1) % COLLECTIBLE_WORDS.length;
                        st.wordMask = new Array(
                          COLLECTIBLE_WORDS[st.activeWordIndex].word.length
                        ).fill(false);
                      }
                    }
                  } else if (col.kind === 'powerup' && col.powerUpType) {
                    const puDef = POWER_UP_MAP[col.powerUpType];
                    st.activePowerUps[col.powerUpType] = puDef.durationSec;
                    st.powerUpsUsed += 1;
                    st.score += 100;
                    audioManager.playPowerUp();
                    spawnBurst3D(cx, cy, 0, puDef.accentColor, 14);
                  }
                }
              }
            }

            // Standard Non-Climbable Obstacle Collision Detection
            if (st.invulnTimer <= 0) {
              for (const obs of activeObstacles) {
                if (obs.hit || obs.def.category === 'CLIMBABLE') continue;
                const halfLen = (obs.def.lengthScale ?? 1.2) * 0.5 + 0.32;
                if (Math.abs(obs.z) < halfLen && Math.abs(obs.lane - st.visualLane) < 0.44) {
                  let cleared = false;
                  if (
                    obs.def.category === 'LOW' ||
                    obs.def.id === 'hover_sweeper_bot' ||
                    obs.def.id === 'unstable_mag_tile'
                  ) {
                    if (st.jumpY > 0.78) cleared = true;
                  } else if (obs.def.category === 'HIGH') {
                    // Sliding OR standing high on a climbable? Only slide clears under low bridges!
                    if (st.slideTimer > 0 && st.jumpY <= 0.35) cleared = true;
                  }

                  if (!cleared) {
                    obs.hit = true;
                    obs.active = false;
                    const px = (st.visualLane - 1) * LANE_WIDTH_3D;
                    if (boostActive) {
                      st.obstaclesAvoided += 1;
                      spawnBurst3D(px, st.jumpY + 1.0, 0, '#fb923c', 12);
                    } else if (st.hoverboardTimer > 0) {
                      st.hoverboardTimer = 0;
                      st.hoverboardCooldown = selectedBoard.cooldownSec;
                      st.invulnTimer = 1.05;
                      st.shakeTimer = 0.28;
                      audioManager.playHoverboardBreak();
                      vibrate(45);
                      spawnBurst3D(px, st.jumpY + 0.9, 0, selectedBoard.visuals.glowColor, 18);
                    } else if ((st.activePowerUps.shield || 0) > 0) {
                      delete st.activePowerUps.shield;
                      st.invulnTimer = 1.05;
                      st.shakeTimer = 0.28;
                      audioManager.playHoverboardBreak();
                      vibrate(40);
                      spawnBurst3D(px, st.jumpY + 1.0, 0, '#22d3ee', 18);
                    } else {
                      st.dyingTimer = 0.7;
                      st.shakeTimer = 0.45;
                      audioManager.playCollision();
                      vibrate(90);
                      spawnBurst3D(px, st.jumpY + 1.0, 0, '#f43f5e', 24);
                      break;
                    }
                  }
                }
              }
            }
          }
        }

        // Update 3D burst particles
        for (const slot of particleSlots) {
          if (slot.life <= 0) continue;
          slot.life -= dt;
          if (slot.life <= 0) {
            slot.mesh.visible = false;
            continue;
          }
          slot.vy -= 14 * dt;
          slot.mesh.position.x += slot.vx * dt;
          slot.mesh.position.y += slot.vy * dt;
          slot.mesh.position.z += slot.vz * dt;
          slot.mesh.scale.setScalar(Math.max(0.1, slot.life / slot.maxLife));
        }

        // Update Environment3D & Sky & Road Scrolling
        environment3D.update(
          dt,
          st.dyingTimer > 0 ? 0 : metersPerSec,
          st.distance,
          st.envIndex,
          st.time
        );
      }

      // --- SYNC 3D MESHES WITH POOL STATE ---
      // 1. Obstacles sync
      const activeObsList = st.generator.getActiveObstacles();
      const aliveObsIds = new Set(activeObsList.map((o) => o.id));
      for (const [id, entry] of activeObsMeshes.entries()) {
        if (!aliveObsIds.has(id)) {
          releaseObsMesh(entry.defId, entry.mesh);
          activeObsMeshes.delete(id);
        }
      }
      for (const obs of activeObsList) {
        let entry = activeObsMeshes.get(obs.id);
        if (!entry) {
          const mesh = acquireObsMesh(obs.def);
          obstaclesLayer.add(mesh);
          entry = { defId: obs.def.id, mesh };
          activeObsMeshes.set(obs.id, entry);
        }
        entry.mesh.position.set((obs.lane - 1) * LANE_WIDTH_3D, 0, obs.z);
        // Subtle lateral tilt for moving drones/sweepers
        if (obs.def.id === 'security_drone_patrol') {
          entry.mesh.rotation.z = -obs.moveDir * 0.14;
          entry.mesh.rotation.y += dt * 1.4;
        }
      }

      // 2. Collectibles sync
      const activeColList = st.generator.getActiveCollectibles();
      const aliveColIds = new Set(activeColList.map((c) => c.id));
      for (const [id, entry] of activeColMeshes.entries()) {
        if (!aliveColIds.has(id)) {
          releaseColMesh(entry.key, entry.mesh);
          activeColMeshes.delete(id);
        }
      }
      for (const col of activeColList) {
        let entry = activeColMeshes.get(col.id);
        if (!entry) {
          entry = acquireColMesh(col.kind, col.letter, col.powerUpType);
          collectiblesLayer.add(entry.mesh);
          activeColMeshes.set(col.id, entry);
        }
        const bob = Math.sin(st.time * 4.2 + col.id) * 0.11;
        entry.mesh.position.set((col.lane - 1) * LANE_WIDTH_3D, col.yOffset + bob, col.z);
        entry.mesh.rotation.y = st.time * 2.8 + col.id * 0.5;
      }

      // 3. Player Character 12-State Animation & Positioning
      const playerX = (st.visualLane - 1) * LANE_WIDTH_3D;
      const laneVel = (st.visualLane - st.prevVisualLane) / Math.max(0.004, dt);

      let animState: CharacterAnimState3D = 'run';
      if (st.dyingTimer > 0) animState = 'collision';
      else if (st.slideTimer > 0 && st.jumpY <= st.supportY + 0.25) animState = 'slide';
      else if (st.jumpPrepTimer > 0) animState = 'jump_prep';
      else if (st.hoverboardTimer > 0) animState = 'hoverboard';
      else if (st.jumpY > st.supportY + 0.16) animState = st.jumpVel > 0.4 ? 'jump' : 'fall';
      else if (st.landTimer > 0) animState = 'land';
      else if ((st.activePowerUps.energy_boost || 0) > 0) animState = 'fast_run';
      else if (st.supportY > 0.35) animState = 'climb_run';

      playerContainer.position.set(playerX, st.jumpY, 0);
      const blinkHide = st.invulnTimer > 0 && Math.floor(st.invulnTimer * 18) % 2 === 0;
      playerContainer.visible = !blinkHide;

      boardMesh.visible = st.hoverboardTimer > 0;
      if (boardMesh.visible) {
        boardMesh.rotation.z = THREE.MathUtils.clamp(-laneVel * 0.08, -0.38, 0.38);
        boardMesh.position.y = 0.07 + Math.sin(st.time * 5.2) * 0.03;
      }

      updateCharacterRigAnimation(charRig, animState, st.paused ? 0 : dt, st.time, {
        runSpeedMps: metersPerSec,
        laneVelocity: laneVel,
      });

      // Contact shadow locks onto current surface (road or truck/train roof!)
      const airHeight = Math.max(0, st.jumpY - st.supportY);
      shadowDisc.position.set(playerX, st.supportY + 0.03, 0);
      shadowDisc.scale.setScalar(Math.max(0.45, 1.0 - airHeight * 0.18));
      (shadowDisc.material as THREE.MeshBasicMaterial).opacity = Math.max(0.22, 0.72 - airHeight * 0.18);

      // Auras
      shieldSphere.visible = (st.activePowerUps.shield || 0) > 0;
      if (shieldSphere.visible) {
        shieldSphere.rotation.y += dt * 1.4;
      }
      magnetRing.visible = (st.activePowerUps.magnet || 0) > 0;
      if (magnetRing.visible) {
        magnetRing.rotation.z += dt * 4.0;
        const pulse = 0.92 + Math.sin(st.time * 8) * 0.08;
        magnetRing.scale.setScalar(pulse);
      }

      // 4. Cinematic Third-Person Chase Camera (Ref 1 heroic framing)
      const targetCamX = playerX * 0.54;
      const targetCamY = 2.68 + st.jumpY * 0.58 - (st.landTimer > 0 ? 0.12 : 0);
      const boostFov = (st.activePowerUps.energy_boost || 0) > 0 ? 67 : 60;
      st.cameraX = THREE.MathUtils.damp(st.cameraX, targetCamX, 9, dt);
      st.cameraY = THREE.MathUtils.damp(st.cameraY, targetCamY, 10, dt);
      st.cameraFov = THREE.MathUtils.damp(st.cameraFov, boostFov, 6, dt);

      let shakeX = 0;
      let shakeY = 0;
      if (st.shakeTimer > 0) {
        shakeX = (Math.random() - 0.5) * st.shakeTimer * 0.75;
        shakeY = (Math.random() - 0.5) * st.shakeTimer * 0.65;
      }

      camera.position.set(st.cameraX + shakeX, st.cameraY + shakeY, 5.45);
      camera.lookAt(st.cameraX * 0.45, 1.52 + st.jumpY * 0.42, -24);
      if (Math.abs(camera.fov - st.cameraFov) > 0.05) {
        camera.fov = st.cameraFov;
        camera.updateProjectionMatrix();
      }

      // Keep sun shadow camera centered horizontally near player for razor-sharp shadows
      environment3D.sunLight.target.position.set(st.cameraX * 0.5, 0, -14);
      environment3D.sunLight.position.set(st.cameraX * 0.5 + 18, 28, 12);

      // Render 3D scene directly with hardware MSAA & calibrated ACES tone mapping
      renderer.render(scene, camera);

      // Throttled HUD sync (~12fps)
      if (now - st.lastHudSync > 80) {
        st.lastHudSync = now;
        const env: EnvironmentDef = ENVIRONMENTS[st.envIndex];
        const wordObj = COLLECTIBLE_WORDS[st.activeWordIndex % COLLECTIBLE_WORDS.length];
        const powerList = (Object.keys(st.activePowerUps) as PowerUpType[]).map((type) => ({
          type,
          remaining: st.activePowerUps[type] || 0,
          duration: POWER_UP_MAP[type].durationSec,
        }));

        setHud({
          score: Math.floor(st.score),
          distance: Math.floor(st.distance),
          coins: st.coins,
          keys: st.keys,
          tokens: st.tokens,
          word: wordObj.word,
          mask: [...st.wordMask],
          activePowerUps: powerList,
          hoverboardActiveSec: st.hoverboardTimer,
          hoverboardCooldownSec: st.hoverboardCooldown,
          envName: getWorldName(lang, env),
          wordBanner: st.wordBannerText,
          sectorBanner: st.sectorBannerText,
        });
      }

      scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);
    };

    scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);

    return () => {
      disposed = true;
      cancelAnimationFrame(scheduleRef.rafId);
      clearTimeout(scheduleRef.timeoutId);
      ro.disconnect();
      audioManager.stopAmbience();
      for (const pool of freeObsPools.values()) {
        pool.forEach((m) => disposeObject3D(m));
      }
      for (const pool of freeColPools.values()) {
        pool.forEach((m) => disposeObject3D(m));
      }
      disposeObject3D(scene);
      envTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, [
    lang,
    onRunComplete,
    save.settings.graphicsQuality,
    save.settings.performanceMode,
    selectedBoard,
    selectedChar,
    vibrate,
  ]);

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    audioManager.setMasterMuted(nextMuted);
    if (!nextMuted && !paused && !engineRef.current.ended) {
      audioManager.startAmbience(ENVIRONMENTS[engineRef.current.envIndex].id);
    }
    onToggleMute?.();
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="relative w-full h-full flex items-center justify-center bg-[#040814] select-none overflow-hidden"
    >
      {/* Responsive 3D viewport: portrait stage on desktop, full viewport on mobile */}
      <div
        className="relative w-full h-full max-w-[600px] md:my-2 md:h-[calc(100%-16px)] md:rounded-2xl overflow-hidden border-0 md:border md:border-sky-400/25 shadow-2xl"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div ref={mountRef} className="w-full h-full touch-none" />

        {/* Unobtrusive Top HUD (Solid/Translucent dark glass WITHOUT backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 p-3 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            {/* Pause & Master Mute + Currency Badges */}
            <div className="flex flex-col gap-1.5 items-start">
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    setPaused((p) => !p);
                  }}
                  aria-label={tr(lang, 'pause')}
                  className="w-10 h-10 rounded-xl bg-slate-950/85 border border-cyan-400/50 text-cyan-200 flex items-center justify-center hover:bg-slate-900 active:scale-95 transition shadow-md"
                >
                  <Pause className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={tr(lang, 'masterMute')}
                  title={tr(lang, 'masterMute')}
                  className="w-10 h-10 rounded-xl bg-slate-950/85 border border-slate-700/80 text-slate-200 flex items-center justify-center hover:bg-slate-900 active:scale-95 transition shadow-md"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-cyan-300" />
                  )}
                </button>
              </div>

              {/* Coins & Keys Sleek Counter Pills (Ref 1 Top-Left Style) */}
              <div className="flex items-center gap-1.5">
                <div className="bg-slate-950/85 border border-amber-400/45 rounded-lg px-2.5 py-1 flex items-center gap-1.5 font-mono-num text-xs shadow-md">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-white font-bold">{hud.coins.toLocaleString()}</span>
                </div>
                <div className="bg-slate-950/85 border border-cyan-400/45 rounded-lg px-2.5 py-1 flex items-center gap-1.5 font-mono-num text-xs shadow-md">
                  <KeyRound className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="text-white font-bold">{hud.keys}</span>
                </div>
              </div>
            </div>

            {/* Score, Distance & Word Progress */}
            <div className="flex flex-col items-end gap-1.5">
              <div className="bg-slate-950/85 border border-cyan-500/40 rounded-xl px-3.5 py-1.5 text-end shadow-md">
                <div className="font-mono-num text-lg font-bold text-white leading-tight">
                  {hud.score.toLocaleString()}
                </div>
                <div className="font-mono-num text-xs text-cyan-300 flex items-center justify-end gap-2">
                  <span>{hud.distance.toLocaleString()}m</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-200 font-sans truncate max-w-[125px]">{hud.envName}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="bg-slate-950/85 border border-fuchsia-500/40 rounded-lg px-2 py-1 font-mono-num text-xs text-fuchsia-300 font-bold">
                  {hud.tokens} E
                </div>
                <div className="bg-slate-950/85 border border-fuchsia-500/35 rounded-lg px-2.5 py-1 flex items-center gap-1">
                  {hud.word.split('').map((ch, idx) => (
                    <span
                      key={idx}
                      className={`font-display text-xs font-bold w-3.5 text-center ${
                        hud.mask[idx] ? 'text-fuchsia-300' : 'text-slate-500'
                      }`}
                    >
                      {hud.mask[idx] ? ch : '_'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Active Power-Up Timers */}
          {hud.activePowerUps.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {hud.activePowerUps.map((pu) => {
                const def = POWER_UP_MAP[pu.type];
                const pct = Math.max(0, Math.min(100, (pu.remaining / pu.duration) * 100));
                return (
                  <div
                    key={pu.type}
                    className="bg-slate-950/85 border border-slate-700 rounded-lg px-2 py-1 flex items-center gap-1.5 text-[11px]"
                  >
                    <span className="font-mono-num font-bold" style={{ color: def.accentColor }}>
                      {def.shortLabel}
                    </span>
                    <div className="w-10 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all duration-100"
                        style={{ width: `${pct}%`, backgroundColor: def.accentColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Center-Top Celebration / Sector Banners */}
        {(hud.wordBanner || hud.sectorBanner) && (
          <div className="pointer-events-none absolute inset-x-4 top-28 flex flex-col items-center gap-1.5">
            {hud.wordBanner && (
              <div className="bg-fuchsia-950/92 border border-fuchsia-400/60 text-fuchsia-100 px-4 py-1.5 rounded-xl text-xs font-bold tracking-wide shadow-lg flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-fuchsia-300" />
                <span>{hud.wordBanner}</span>
              </div>
            )}
            {hud.sectorBanner && (
              <div className="bg-slate-950/92 border border-sky-400/60 text-sky-100 px-4 py-1.5 rounded-xl text-xs font-semibold tracking-wide shadow-lg">
                {hud.sectorBanner}
              </div>
            )}
          </div>
        )}

        {/* Bottom Quick-Action Controls (Jump, Slide, Hoverboard — respects Left-Handed setting) */}
        <div
          dir="ltr"
          className={`pointer-events-none absolute bottom-4 inset-x-4 flex items-end justify-between ${
            save.settings.leftHanded ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          {/* Jump Quick Action Button */}
          <button
            type="button"
            aria-label={tr(lang, 'jump')}
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerJump();
            }}
            className="pointer-events-auto w-14 h-14 rounded-full bg-slate-950/82 border-2 border-cyan-400/75 text-cyan-200 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.35)] hover:bg-slate-900 active:scale-90 transition"
          >
            <ArrowUp className="w-6 h-6 text-cyan-300" />
          </button>

          {/* Right/Handed Cluster: Hoverboard Card above Slide Action Button */}
          <div className="flex flex-col items-end gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                activateHoverboard();
              }}
              disabled={hud.hoverboardActiveSec > 0 || hud.hoverboardCooldownSec > 0}
              className={`pointer-events-auto min-w-[116px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 ${
                hud.hoverboardActiveSec > 0
                  ? 'bg-cyan-600/90 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.45)]'
                  : hud.hoverboardCooldownSec > 0
                    ? 'bg-slate-950/85 border-slate-700 text-slate-400'
                    : 'bg-slate-950/88 border-cyan-400/70 text-cyan-200 hover:bg-slate-900 shadow-lg'
              }`}
            >
              {hud.hoverboardActiveSec > 0 ? (
                <>
                  <Shield className="w-4 h-4 text-cyan-200" />
                  <span className="font-mono-num">{Math.ceil(hud.hoverboardActiveSec)}s</span>
                </>
              ) : hud.hoverboardCooldownSec > 0 ? (
                <>
                  <Zap className="w-4 h-4 text-slate-500" />
                  <span className="font-mono-num">{Math.ceil(hud.hoverboardCooldownSec)}s</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-cyan-300" />
                  <span className="truncate max-w-[96px]">{getHoverboardName(lang, selectedBoard)}</span>
                </>
              )}
            </button>

            <button
              type="button"
              aria-label={tr(lang, 'slide')}
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerSlide();
              }}
              className="pointer-events-auto w-14 h-14 rounded-full bg-slate-950/82 border-2 border-sky-400/75 text-sky-200 flex items-center justify-center shadow-[0_0_16px_rgba(56,189,248,0.32)] hover:bg-slate-900 active:scale-90 transition"
            >
              <ArrowDown className="w-6 h-6 text-sky-300" />
            </button>
          </div>
        </div>

        {/* Pause Overlay Modal (No backdrop-blur over WebGL) */}
        {paused && (
          <div className="absolute inset-0 bg-slate-950/88 flex items-center justify-center p-6 z-20">
            <div className="w-full max-w-xs bg-[#0b132b] border border-cyan-500/40 rounded-2xl p-6 text-center space-y-5 shadow-2xl">
              <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'pausedTitle')}</h2>
              <p className="text-xs text-slate-300 leading-relaxed">{tr(lang, 'controlsHelp')}</p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    setPaused(false);
                  }}
                  className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-4 h-4" />
                  <span>{tr(lang, 'resume')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    audioManager.stopAmbience();
                    onQuitToMenu();
                  }}
                  className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition"
                >
                  {tr(lang, 'mainMenu')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
