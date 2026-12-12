import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = false;
  }
  return cachedSoftwareGl;
}

export interface StudioRendererBundle {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  applyEnvironment: (scene: THREE.Scene) => THREE.Texture;
}

export function createStudioRenderer(
  width: number,
  height: number,
  opts?: { highQuality?: boolean; alpha?: boolean; preserveDrawingBuffer?: boolean }
): StudioRendererBundle {
  const isSoftwareGl = detectSoftwareGl();
  const highQuality = opts?.highQuality ?? true;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && highQuality,
    alpha: opts?.alpha ?? false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: opts?.preserveDrawingBuffer ?? false,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : highQuality ? Math.min(window.devicePixelRatio || 1, 2) : 1
  );
  renderer.setSize(Math.max(1, width), Math.max(1, height), false);
  renderer.shadowMap.enabled = !isSoftwareGl && highQuality;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  const applyEnvironment = (scene: THREE.Scene): THREE.Texture => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTex = pmrem.fromScene(room, 0.04).texture;
    scene.environment = envTex;
    room.dispose();
    pmrem.dispose();
    return envTex;
  };

  return { renderer, isSoftwareGl, maxAnisotropy, applyEnvironment };
}

/**
 * Software-WebGL-safe frame pacing using WebGL2 fenceSync + 80ms pause,
 * and standard requestAnimationFrame on hardware GPUs.
 */
export function scheduleFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  tick: () => void,
  handleRef: { rafId: number; timeoutId: number }
) {
  if (!isSoftwareGl) {
    handleRef.rafId = requestAnimationFrame(tick);
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    handleRef.timeoutId = window.setTimeout(tick, 80);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      handleRef.timeoutId = window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      handleRef.timeoutId = window.setTimeout(tick, 80);
    }
  };
  handleRef.timeoutId = window.setTimeout(poll, 5);
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => disposeMaterial(m));
      } else {
        disposeMaterial(mesh.material);
      }
    }
  });
}

function disposeMaterial(mat: THREE.Material) {
  const m = mat as unknown as Record<string, unknown>;
  const mapKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'];
  for (const key of mapKeys) {
    const tex = m[key];
    if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
      (tex as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

// ---------- PROCEDURAL PBR TEXTURES (ZERO EXTERNAL ASSETS) ----------

export function createRoadSurfaceTexture(
  baseHex: string,
  lineHex: string,
  curbHex: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Realistic asphalt / concrete road base
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mineral aggregate noise
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197 + Math.floor(i / 7) * 13) % 512;
    const shade = i % 3 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer raised curb shoulders
  ctx.fillStyle = curbHex;
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(490, 0, 22, 512);

  // Clean outer edge safety stripes
  ctx.fillStyle = lineHex;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(24, 0, 5, 512);
  ctx.fillRect(483, 0, 5, 512);
  ctx.globalAlpha = 1;

  // Two crisp dashed 3-lane dividers (1/3 and 2/3 across playable width)
  const laneX1 = 22 + ((512 - 44) / 3);
  const laneX2 = 22 + ((512 - 44) * 2) / 3;
  ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(laneX1 - 3, y, 6, 36);
    ctx.fillRect(laneX2 - 3, y, 6, 36);
  }

  // Subtle futuristic inlaid guide seams at lane centers
  const centers = [
    22 + (512 - 44) / 6,
    256,
    22 + ((512 - 44) * 5) / 6,
  ];
  ctx.fillStyle = lineHex;
  ctx.globalAlpha = 0.14;
  for (const cx of centers) {
    ctx.fillRect(cx - 2, 0, 4, 512);
  }
  ctx.globalAlpha = 1;

  // Expansion joint lines across road
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(22, 0, 468, 3);
  ctx.fillRect(22, 256, 468, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainGroundTexture(
  primaryHex: string,
  secondaryHex: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = secondaryHex;
  for (let i = 0; i < 1600; i++) {
    const x = (i * 59) % 256;
    const y = (i * 113) % 256;
    ctx.globalAlpha = 0.08 + (i % 5) * 0.03;
    ctx.fillRect(x, y, 4 + (i % 6), 3 + (i % 5));
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 36);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createCorrugatedMetalTexture(baseHex: string, stripeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Corrugated vertical ribs
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x + 8, 0, 5, 256);
  }
  // Horizontal trim band
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 112, 256, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodCrateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9a6b3e';
  ctx.fillRect(0, 0, 256, 256);

  // Planks
  ctx.strokeStyle = '#5c3c1e';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  // Outer wooden frame + diagonal brace
  ctx.strokeStyle = '#734d28';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(22, 234);
  ctx.lineTo(234, 22);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
