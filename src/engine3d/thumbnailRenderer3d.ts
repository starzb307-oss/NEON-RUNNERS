import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CharacterDef, CrateDef, HoverboardDef } from '../types/game';
import { buildCharacterRig3D, updateCharacterRigAnimation } from './characterRig3d';
import { buildCrate3D } from './crate3d';
import { buildHoverboard3D } from './hoverboard3d';
import { disposeObject3D } from './threeUtils';

const charThumbCache = new Map<string, string>();
const boardThumbCache = new Map<string, string>();
const crateThumbCache = new Map<string, string>();

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedEnvTex: THREE.Texture | null = null;

function ensureOffscreenRenderer(): {
  renderer: THREE.WebGLRenderer;
  envTex: THREE.Texture;
} | null {
  if (typeof document === 'undefined') return null;
  if (!sharedRenderer) {
    try {
      sharedRenderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      });
      sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
      sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      sharedRenderer.toneMappingExposure = 1.1;
      sharedRenderer.setPixelRatio(1);
      sharedRenderer.setSize(192, 192, false);

      const pmrem = new THREE.PMREMGenerator(sharedRenderer);
      const room = new RoomEnvironment();
      sharedEnvTex = pmrem.fromScene(room, 0.04).texture;
      room.dispose();
      pmrem.dispose();
    } catch {
      return null;
    }
  }
  return sharedRenderer && sharedEnvTex
    ? { renderer: sharedRenderer, envTex: sharedEnvTex }
    : null;
}

function setupThumbLights(scene: THREE.Scene) {
  const hemi = new THREE.HemisphereLight('#bae6fd', '#1e293b', 1.1);
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  key.position.set(2.5, 4.2, 3.6);
  const rim = new THREE.DirectionalLight('#38bdf8', 0.9);
  rim.position.set(-3.2, 2.2, -3.0);
  scene.add(hemi, key, rim);
}

// Serialized lightweight async queue so rendering 50 cards never stalls the UI frame
type QueueJob = () => void;
const jobQueue: QueueJob[] = [];
let draining = false;

function enqueueThumbJob(job: QueueJob) {
  jobQueue.push(job);
  if (!draining) {
    draining = true;
    const step = () => {
      const batch = Math.min(3, jobQueue.length);
      for (let i = 0; i < batch; i++) {
        const fn = jobQueue.shift();
        if (fn) fn();
      }
      if (jobQueue.length > 0) {
        setTimeout(step, 12);
      } else {
        draining = false;
      }
    };
    setTimeout(step, 0);
  }
}

export function renderCharacterThumbnailSync(character: CharacterDef): string | null {
  const cached = charThumbCache.get(character.id);
  if (cached) return cached;

  const ctx = ensureOffscreenRenderer();
  if (!ctx) return null;

  ctx.renderer.setSize(180, 180, false);
  const scene = new THREE.Scene();
  scene.environment = ctx.envTex;
  setupThumbLights(scene);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0.45, 1.28, 3.25);
  camera.lookAt(0, 0.92, 0);

  const rig = buildCharacterRig3D(character);
  // Rotate so character faces front-3/4 toward thumbnail camera (rig front is -Z)
  rig.root.rotation.y = Math.PI + 0.36;
  updateCharacterRigAnimation(rig, 'idle', 0.016, 0.2);
  scene.add(rig.root);

  ctx.renderer.render(scene, camera);
  const url = ctx.renderer.domElement.toDataURL('image/png');
  charThumbCache.set(character.id, url);

  disposeObject3D(rig.root);
  return url;
}

export function requestCharacterThumbnail(
  character: CharacterDef,
  cb: (url: string) => void
) {
  const cached = charThumbCache.get(character.id);
  if (cached) {
    cb(cached);
    return;
  }
  enqueueThumbJob(() => {
    const url = renderCharacterThumbnailSync(character);
    if (url) cb(url);
  });
}

export function renderHoverboardThumbnailSync(board: HoverboardDef): string | null {
  const cached = boardThumbCache.get(board.id);
  if (cached) return cached;

  const ctx = ensureOffscreenRenderer();
  if (!ctx) return null;

  ctx.renderer.setSize(220, 120, false);
  const scene = new THREE.Scene();
  scene.environment = ctx.envTex;
  setupThumbLights(scene);

  const camera = new THREE.PerspectiveCamera(32, 220 / 120, 0.1, 30);
  camera.position.set(1.25, 0.88, 1.65);
  camera.lookAt(0, 0.02, 0);

  const mesh = buildHoverboard3D(board);
  mesh.rotation.y = 0.52;
  mesh.rotation.x = 0.12;
  scene.add(mesh);

  ctx.renderer.render(scene, camera);
  const url = ctx.renderer.domElement.toDataURL('image/png');
  boardThumbCache.set(board.id, url);

  disposeObject3D(mesh);
  return url;
}

export function requestHoverboardThumbnail(
  board: HoverboardDef,
  cb: (url: string) => void
) {
  const cached = boardThumbCache.get(board.id);
  if (cached) {
    cb(cached);
    return;
  }
  enqueueThumbJob(() => {
    const url = renderHoverboardThumbnailSync(board);
    if (url) cb(url);
  });
}

export function renderCrateThumbnailSync(crate: CrateDef): string | null {
  const cached = crateThumbCache.get(crate.id);
  if (cached) return cached;

  const ctx = ensureOffscreenRenderer();
  if (!ctx) return null;

  ctx.renderer.setSize(180, 160, false);
  const scene = new THREE.Scene();
  scene.environment = ctx.envTex;
  setupThumbLights(scene);

  const camera = new THREE.PerspectiveCamera(34, 180 / 160, 0.1, 30);
  camera.position.set(1.85, 1.45, 2.35);
  camera.lookAt(0, 0.56, 0);

  const rig = buildCrate3D(crate);
  rig.root.rotation.y = -0.32;
  scene.add(rig.root);

  ctx.renderer.render(scene, camera);
  const url = ctx.renderer.domElement.toDataURL('image/png');
  crateThumbCache.set(crate.id, url);

  disposeObject3D(rig.root);
  return url;
}

export function requestCrateThumbnail(crate: CrateDef, cb: (url: string) => void) {
  const cached = crateThumbCache.get(crate.id);
  if (cached) {
    cb(cached);
    return;
  }
  enqueueThumbJob(() => {
    const url = renderCrateThumbnailSync(crate);
    if (url) cb(url);
  });
}
