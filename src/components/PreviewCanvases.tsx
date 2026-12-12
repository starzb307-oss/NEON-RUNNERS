import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  CharacterAnimState3D,
  CharacterRig3D,
  buildCharacterRig3D,
  updateCharacterRigAnimation,
} from '../engine3d/characterRig3d';
import { buildHoverboard3D } from '../engine3d/hoverboard3d';
import {
  createStudioRenderer,
  disposeObject3D,
  scheduleFrame,
} from '../engine3d/threeUtils';
import {
  requestCharacterThumbnail,
  requestCrateThumbnail,
  requestHoverboardThumbnail,
} from '../engine3d/thumbnailRenderer3d';
import { RunnerAnimState } from '../engine/characterRenderer';
import { CharacterDef, CrateDef, HoverboardDef } from '../types/game';

interface CharPreviewProps {
  character: CharacterDef;
  hoverboard?: HoverboardDef | null;
  anim?: RunnerAnimState;
  size?: number;
  scale?: number;
  interactive?: boolean;
  className?: string;
}

function mapAnimState(anim: RunnerAnimState): CharacterAnimState3D {
  if (anim === 'idle') return 'idle';
  if (anim === 'jump') return 'jump';
  if (anim === 'slide') return 'slide';
  if (anim === 'hoverboard') return 'hoverboard';
  if (anim === 'gameover') return 'gameover';
  return 'run';
}

const LiveCharacter3DPreview: React.FC<CharPreviewProps> = ({
  character,
  hoverboard = null,
  anim = 'idle',
  size = 160,
  scale = 1,
  interactive = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<RunnerAnimState>(anim);
  const rotRef = useRef({ yaw: Math.PI + 0.35, pitch: 0.08, dragging: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    animRef.current = anim;
  }, [anim]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const bundle = createStudioRenderer(size, size, { highQuality: true, alpha: true });
    const { renderer, isSoftwareGl, applyEnvironment } = bundle;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = applyEnvironment(scene);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(0, 1.15, 3.4 / Math.max(0.7, scale));
    camera.lookAt(0, 0.9, 0);

    // Studio three-point lighting + subtle pedestal disc
    const hemi = new THREE.HemisphereLight('#bae6fd', '#1e293b', 1.1);
    const key = new THREE.DirectionalLight('#ffffff', 2.0);
    key.position.set(3, 4.5, 3.5);
    const rim = new THREE.DirectionalLight(character.visuals.accentColor, 1.15);
    rim.position.set(-3, 2, -3);
    scene.add(hemi, key, rim);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 0.06, 28),
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        metalness: 0.75,
        roughness: 0.25,
      })
    );
    pedestal.position.y = -0.04;
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.02, 8, 32),
      new THREE.MeshBasicMaterial({ color: character.visuals.accentColor })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = -0.01;
    scene.add(pedestal, pedRing);

    const rig: CharacterRig3D = buildCharacterRig3D(character);
    scene.add(rig.root);

    let boardMesh: THREE.Group | null = null;
    if (hoverboard) {
      boardMesh = buildHoverboard3D(hoverboard);
      boardMesh.position.set(0, 0.06, 0);
      rig.boardMount.add(boardMesh);
    }

    const scheduleRef = { rafId: 0, timeoutId: 0 };
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      if (!rotRef.current.dragging && !interactive) {
        rotRef.current.yaw = Math.PI + 0.35 + Math.sin(elapsed * 0.9) * 0.22;
      } else if (!rotRef.current.dragging && interactive) {
        rotRef.current.yaw += dt * 0.35;
      }

      rig.root.rotation.y = rotRef.current.yaw;
      rig.root.rotation.x = rotRef.current.pitch;

      const curAnim = mapAnimState(animRef.current);
      if (boardMesh) {
        boardMesh.visible = curAnim === 'hoverboard' || (!!hoverboard && animRef.current === 'idle');
      }

      updateCharacterRigAnimation(rig, curAnim, dt, elapsed, {
        runSpeedMps: 21,
        isPreview: true,
      });

      renderer.render(scene, camera);
      scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);
    };

    scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);

    return () => {
      disposed = true;
      cancelAnimationFrame(scheduleRef.rafId);
      clearTimeout(scheduleRef.timeoutId);
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
    };
  }, [character, hoverboard, interactive, scale, size]);

  return (
    <div
      ref={mountRef}
      style={{ width: size, height: size }}
      aria-label={character.name}
      className={`${interactive ? 'cursor-grab active:cursor-grabbing touch-none' : ''} ${className}`}
      onPointerDown={
        interactive
          ? (e) => {
              rotRef.current.dragging = true;
              rotRef.current.lastX = e.clientX;
              rotRef.current.lastY = e.clientY;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }
          : undefined
      }
      onPointerMove={
        interactive
          ? (e) => {
              if (!rotRef.current.dragging) return;
              const dx = e.clientX - rotRef.current.lastX;
              const dy = e.clientY - rotRef.current.lastY;
              rotRef.current.lastX = e.clientX;
              rotRef.current.lastY = e.clientY;
              rotRef.current.yaw += dx * 0.014;
              rotRef.current.pitch = THREE.MathUtils.clamp(
                rotRef.current.pitch + dy * 0.008,
                -0.25,
                0.35
              );
            }
          : undefined
      }
      onPointerUp={
        interactive
          ? (e) => {
              rotRef.current.dragging = false;
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
          : undefined
      }
      onPointerCancel={
        interactive
          ? () => {
              rotRef.current.dragging = false;
            }
          : undefined
      }
    />
  );
};

const CachedCharacterThumbnail: React.FC<{
  character: CharacterDef;
  size: number;
  className?: string;
}> = ({ character, size, className = '' }) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    requestCharacterThumbnail(character, (url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [character]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-lg bg-slate-900/70 border border-slate-800/80 ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={character.name}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`object-contain select-none pointer-events-none ${className}`}
    />
  );
};

export const CharacterPreviewCanvas: React.FC<CharPreviewProps> = (props) => {
  const useLive = props.interactive || (props.size ?? 120) >= 130;
  if (useLive) {
    return <LiveCharacter3DPreview {...props} />;
  }
  return (
    <CachedCharacterThumbnail
      character={props.character}
      size={props.size ?? 84}
      className={props.className}
    />
  );
};

interface BoardPreviewProps {
  hoverboard: HoverboardDef;
  width?: number;
  height?: number;
  interactive?: boolean;
  className?: string;
}

const LiveHoverboard3DPreview: React.FC<BoardPreviewProps> = ({
  hoverboard,
  width = 220,
  height = 100,
  interactive = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rotRef = useRef({ yaw: 0.55, pitch: 0.2, dragging: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const bundle = createStudioRenderer(width, height, { highQuality: true, alpha: true });
    const { renderer, isSoftwareGl, applyEnvironment } = bundle;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = applyEnvironment(scene);
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 20);
    camera.position.set(0, 0.85, 2.25);
    camera.lookAt(0, 0.02, 0);

    const hemi = new THREE.HemisphereLight('#bae6fd', '#1e293b', 1.15);
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(2.5, 4, 3);
    const rim = new THREE.DirectionalLight(hoverboard.visuals.glowColor, 1.1);
    rim.position.set(-2.5, 2, -2);
    scene.add(hemi, key, rim);

    const mesh = buildHoverboard3D(hoverboard);
    scene.add(mesh);

    const scheduleRef = { rafId: 0, timeoutId: 0 };
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      if (!rotRef.current.dragging) {
        rotRef.current.yaw += dt * 0.55;
      }
      mesh.rotation.y = rotRef.current.yaw;
      mesh.rotation.x = rotRef.current.pitch;
      mesh.position.y = Math.sin(elapsed * 3.0) * 0.04;

      renderer.render(scene, camera);
      scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);
    };

    scheduleFrame(renderer, isSoftwareGl, tick, scheduleRef);

    return () => {
      disposed = true;
      cancelAnimationFrame(scheduleRef.rafId);
      clearTimeout(scheduleRef.timeoutId);
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
    };
  }, [height, hoverboard, width]);

  return (
    <div
      ref={mountRef}
      style={{ width, height }}
      aria-label={hoverboard.name}
      className={`${interactive ? 'cursor-grab active:cursor-grabbing touch-none' : ''} ${className}`}
      onPointerDown={
        interactive
          ? (e) => {
              rotRef.current.dragging = true;
              rotRef.current.lastX = e.clientX;
              rotRef.current.lastY = e.clientY;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }
          : undefined
      }
      onPointerMove={
        interactive
          ? (e) => {
              if (!rotRef.current.dragging) return;
              const dx = e.clientX - rotRef.current.lastX;
              const dy = e.clientY - rotRef.current.lastY;
              rotRef.current.lastX = e.clientX;
              rotRef.current.lastY = e.clientY;
              rotRef.current.yaw += dx * 0.015;
              rotRef.current.pitch = THREE.MathUtils.clamp(
                rotRef.current.pitch + dy * 0.01,
                -0.45,
                0.6
              );
            }
          : undefined
      }
      onPointerUp={
        interactive
          ? (e) => {
              rotRef.current.dragging = false;
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
          : undefined
      }
      onPointerCancel={
        interactive
          ? () => {
              rotRef.current.dragging = false;
            }
          : undefined
      }
    />
  );
};

const CachedHoverboardThumbnail: React.FC<{
  hoverboard: HoverboardDef;
  width: number;
  height: number;
  className?: string;
}> = ({ hoverboard, width, height, className = '' }) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    requestHoverboardThumbnail(hoverboard, (url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [hoverboard]);

  if (!src) {
    return (
      <div
        style={{ width, height }}
        className={`rounded-lg bg-slate-900/70 border border-slate-800/80 ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={hoverboard.name}
      width={width}
      height={height}
      style={{ width, height }}
      className={`object-contain select-none pointer-events-none ${className}`}
    />
  );
};

export const HoverboardPreviewCanvas: React.FC<BoardPreviewProps> = (props) => {
  const useLive = props.interactive || (props.width ?? 140) >= 160;
  if (useLive) {
    return <LiveHoverboard3DPreview {...props} />;
  }
  return (
    <CachedHoverboardThumbnail
      hoverboard={props.hoverboard}
      width={props.width ?? 112}
      height={props.height ?? 54}
      className={props.className}
    />
  );
};

export const CrateThumbnail3D: React.FC<{
  crate: CrateDef;
  width?: number;
  height?: number;
  className?: string;
}> = ({ crate, width = 88, height = 78, className = '' }) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    requestCrateThumbnail(crate, (url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [crate]);

  if (!src) {
    return (
      <div
        style={{ width, height }}
        className={`rounded-lg bg-slate-900/70 border border-slate-800/80 ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={crate.name}
      width={width}
      height={height}
      style={{ width, height }}
      className={`object-contain select-none pointer-events-none ${className}`}
    />
  );
};
