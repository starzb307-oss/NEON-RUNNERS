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
  opts?: { highQuality?: boolean; shadows?: boolean; alpha?: boolean; preserveDrawingBuffer?: boolean }
): StudioRendererBundle {
  const isSoftwareGl = detectSoftwareGl();
  const highQuality = opts?.highQuality ?? true;
  const enableShadows = opts?.shadows ?? (!isSoftwareGl && highQuality);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && highQuality,
    alpha: opts?.alpha ?? false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: opts?.preserveDrawingBuffer ?? false,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : highQuality ? Math.min(window.devicePixelRatio || 1, 2) : 1
  );
  renderer.setSize(Math.max(1, width), Math.max(1, height), false);
  renderer.shadowMap.enabled = enableShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  const applyEnvironment = (scene: THREE.Scene): THREE.Texture => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTex = pmrem.fromScene(room, 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;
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
  if (mat.userData?.shared) return;
  const m = mat as unknown as Record<string, unknown>;
  const mapKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap'];
  for (const key of mapKeys) {
    const tex = m[key];
    if (
      tex &&
      typeof (tex as THREE.Texture).dispose === 'function' &&
      !(tex as THREE.Texture).userData?.shared
    ) {
      (tex as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

// ---------- HIGH-DETAIL PROCEDURAL PBR TEXTURES ----------

export interface RoadPbrMaps {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export function createRoadPbrTextures(anisotropy = 4): RoadPbrMaps {
  const S = 512;
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  const emisC = document.createElement('canvas');
  albedoC.width = roughC.width = bumpC.width = emisC.width = S;
  albedoC.height = roughC.height = bumpC.height = emisC.height = S;

  const aCtx = albedoC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const bCtx = bumpC.getContext('2d')!;
  const eCtx = emisC.getContext('2d')!;

  // Base brushed dark asphalt road (rich dark charcoal-navy matching Ref 1)
  const bgGrad = aCtx.createLinearGradient(0, 0, S, 0);
  bgGrad.addColorStop(0, '#1a2333');
  bgGrad.addColorStop(0.06, '#0f1622');
  bgGrad.addColorStop(0.5, '#151e2e');
  bgGrad.addColorStop(0.94, '#0f1622');
  bgGrad.addColorStop(1, '#1a2333');
  aCtx.fillStyle = bgGrad;
  aCtx.fillRect(0, 0, S, S);

  // Roughness base: subtle tire-wear reflections without turning asphalt gray
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, S, S);
  const centers = [100, 256, 412];
  for (const cx of centers) {
    const g = rCtx.createLinearGradient(cx - 56, 0, cx + 56, 0);
    g.addColorStop(0, 'rgba(85,85,85,0)');
    g.addColorStop(0.5, 'rgba(85,85,85,0.5)');
    g.addColorStop(1, 'rgba(85,85,85,0)');
    rCtx.fillStyle = g;
    rCtx.fillRect(cx - 56, 0, 112, S);
  }

  // Bump base
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Micro asphalt aggregate grain + brushed motion streaks
  for (let i = 0; i < 6500; i++) {
    const x = (i * 89 + (i % 13) * 17) % S;
    const y = (i * 193 + Math.floor(i / 11) * 7) % S;
    const bright = i % 3 === 0;
    aCtx.fillStyle = bright ? 'rgba(148,184,225,0.04)' : 'rgba(4,8,14,0.18)';
    aCtx.fillRect(x, y, 2, i % 5 === 0 ? 8 : 2);
    bCtx.fillStyle = bright ? 'rgba(220,220,220,0.2)' : 'rgba(40,40,40,0.22)';
    bCtx.fillRect(x, y, 2, 2);
  }

  // Outer beveled metallic curb borders
  aCtx.fillStyle = '#243044';
  aCtx.fillRect(0, 0, 26, S);
  aCtx.fillRect(S - 26, 0, 26, S);

  // Emissive black base
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, S, S);

  // Electric Cyan glowing lane guide inlays along shoulders & lane splits
  const cyanEdges = [30, S - 36];
  for (const ex of cyanEdges) {
    aCtx.fillStyle = '#0ea5e9';
    aCtx.fillRect(ex, 0, 6, S);
    eCtx.fillStyle = '#0891b2';
    eCtx.fillRect(ex, 0, 6, S);
  }

  // Inner lane divider strips: crisp dashed white lines + subtle inlaid cyan light dashes
  const div1 = 178;
  const div2 = 334;
  for (let y = 12; y < S; y += 84) {
    aCtx.fillStyle = 'rgba(226, 232, 240, 0.8)';
    aCtx.fillRect(div1 - 4, y, 8, 44);
    aCtx.fillRect(div2 - 4, y, 8, 44);

    aCtx.fillStyle = '#0ea5e9';
    aCtx.fillRect(div1 - 2, y + 54, 4, 20);
    aCtx.fillRect(div2 - 2, y + 54, 4, 20);
    eCtx.fillStyle = '#0284c7';
    eCtx.fillRect(div1 - 2, y + 54, 4, 20);
    eCtx.fillRect(div2 - 2, y + 54, 4, 20);
  }

  // Expansion joint grooves every 256px
  aCtx.fillStyle = 'rgba(8, 12, 20, 0.45)';
  bCtx.fillStyle = '#222222';
  for (const jy of [0, 256]) {
    aCtx.fillRect(26, jy, S - 52, 4);
    bCtx.fillRect(26, jy, S - 52, 5);
  }

  const makeTex = (c: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(c);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: makeTex(albedoC, true),
    roughnessMap: makeTex(roughC, false),
    bumpMap: makeTex(bumpC, false),
    emissiveMap: makeTex(emisC, true),
  };
}

export function createRoadSurfaceTexture(
  _baseHex: string,
  _lineHex: string,
  _curbHex: string,
  anisotropy = 4
): THREE.CanvasTexture {
  return createRoadPbrTextures(anisotropy).map;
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

  // Richer organic grassy / natural earth blotches
  for (let i = 0; i < 2400; i++) {
    const x = (i * 59) % 256;
    const y = (i * 113) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : secondaryHex;
    ctx.globalAlpha = 0.1 + (i % 5) * 0.04;
    ctx.fillRect(x, y, 3 + (i % 7), 2 + (i % 6));
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 42);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface SkyscraperFacadeMaps {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export function createSkyscraperFacadeTextures(
  tintHex = '#cbd5e1',
  accentHex = '#38bdf8'
): SkyscraperFacadeMaps {
  const W = 256;
  const H = 512;
  const aC = document.createElement('canvas');
  const eC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  aC.width = eC.width = rC.width = W;
  aC.height = eC.height = rC.height = H;

  const aCtx = aC.getContext('2d')!;
  const eCtx = eC.getContext('2d')!;
  const rCtx = rC.getContext('2d')!;

  // Titanium aluminum frame exterior
  aCtx.fillStyle = tintHex;
  aCtx.fillRect(0, 0, W, H);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = '#757575';
  rCtx.fillRect(0, 0, W, H);

  // Curtain-wall window rows & mullions
  const cols = 8;
  const rows = 24;
  const cellW = W / cols;
  const cellH = H / rows;

  for (let row = 0; row < rows; row++) {
    const isMechanicalFloor = row % 8 === 0;
    if (isMechanicalFloor) {
      aCtx.fillStyle = '#334155';
      aCtx.fillRect(0, row * cellH, W, cellH);
      eCtx.fillStyle = accentHex;
      eCtx.fillRect(0, row * cellH + cellH * 0.4, W, 3);
      continue;
    }

    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + 4;
      const wy = row * cellH + 4;
      const ww = cellW - 8;
      const wh = cellH - 7;

      const litSeed = (row * 31 + col * 17) % 11;
      aCtx.fillStyle = litSeed < 4 ? '#38bdf8' : '#0f2744';
      aCtx.fillRect(wx, wy, ww, wh);
      rCtx.fillStyle = '#181818'; // Glossy architectural glass
      rCtx.fillRect(wx, wy, ww, wh);

      if (litSeed < 4) {
        eCtx.fillStyle = litSeed === 0 ? '#bae6fd' : '#0284c7';
        eCtx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  const wrapTex = (c: HTMLCanvasElement, color: boolean) => {
    const tex = new THREE.CanvasTexture(c);
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: wrapTex(aC, true),
    emissiveMap: wrapTex(eC, true),
    roughnessMap: wrapTex(rC, false),
  };
}

export function createCliffRockTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 256;
  const aC = document.createElement('canvas');
  const bC = document.createElement('canvas');
  aC.width = bC.width = S;
  aC.height = bC.height = S;

  const aCtx = aC.getContext('2d')!;
  const bCtx = bC.getContext('2d')!;

  aCtx.fillStyle = '#736556';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Horizontal stratified cliff rock ledges & vertical fissures
  for (let y = 0; y < S; y += 12) {
    const shade = ((y * 19) % 40) - 20;
    aCtx.fillStyle = shade > 0 ? 'rgba(214,196,174,0.2)' : 'rgba(42,35,28,0.28)';
    aCtx.fillRect(0, y, S, 7 + (y % 5));
    bCtx.fillStyle = shade > 0 ? 'rgba(230,230,230,0.28)' : 'rgba(25,25,25,0.32)';
    bCtx.fillRect(0, y, S, 5);
  }
  for (let i = 0; i < 650; i++) {
    const x = (i * 71) % S;
    const y = (i * 137) % S;
    aCtx.fillStyle = i % 4 === 0 ? 'rgba(72,115,54,0.22)' : 'rgba(28,22,18,0.18)';
    aCtx.fillRect(x, y, 4, 8 + (i % 10));
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(30,30,30,0.25)' : 'rgba(215,215,215,0.2)';
    bCtx.fillRect(x, y, 3, 10);
  }

  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

export function createWaterfallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(186, 230, 253, 0.15)');
  g.addColorStop(0.25, '#7dd3fc');
  g.addColorStop(0.5, '#f0f9ff');
  g.addColorStop(0.75, '#7dd3fc');
  g.addColorStop(1, 'rgba(186, 230, 253, 0.15)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  // Silky vertical falling water streaks & white foam
  for (let i = 0; i < 160; i++) {
    const x = (i * 23) % 120 + 4;
    const y = (i * 53) % 256;
    const len = 24 + (i % 48);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.72)' : 'rgba(14,165,233,0.45)';
    ctx.fillRect(x, y, 3 + (i % 4), len);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createHazardStripeTexture(colorA = '#facc15', colorB = '#111827'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = colorA;
  for (let x = -128; x < 384; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x + 24, 128);
    ctx.lineTo(x + 152, 0);
    ctx.lineTo(x + 128, 0);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createCoinEmblemTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 256;
  const aC = document.createElement('canvas');
  const bC = document.createElement('canvas');
  aC.width = bC.width = S;
  aC.height = bC.height = S;

  const aCtx = aC.getContext('2d')!;
  const bCtx = bC.getContext('2d')!;

  const grad = aCtx.createRadialGradient(100, 90, 12, 128, 128, 128);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, '#f59e0b');
  grad.addColorStop(1, '#b45309');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, S, S);

  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, S, S);

  // Outer raised bevel ring
  aCtx.strokeStyle = '#fde047';
  aCtx.lineWidth = 14;
  aCtx.beginPath();
  aCtx.arc(128, 128, 108, 0, Math.PI * 2);
  aCtx.stroke();

  bCtx.strokeStyle = '#ececec';
  bCtx.lineWidth = 14;
  bCtx.beginPath();
  bCtx.arc(128, 128, 108, 0, Math.PI * 2);
  bCtx.stroke();

  // Raised 5-point Star Emblem (Ref 1 gold coin emblem)
  const drawStar = (ctx: CanvasRenderingContext2D, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 72 : 31;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = 128 + Math.cos(a) * r;
      const py = 128 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  drawStar(aCtx, '#fef08a');
  drawStar(bCtx, '#ffffff');

  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bC);
  return { map, bumpMap };
}

export function createTechCrateTextures(
  primaryHex: string,
  glowHex: string
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 256;
  const aC = document.createElement('canvas');
  const eC = document.createElement('canvas');
  const bC = document.createElement('canvas');
  aC.width = eC.width = bC.width = S;
  aC.height = eC.height = bC.height = S;

  const aCtx = aC.getContext('2d')!;
  const eCtx = eC.getContext('2d')!;
  const bCtx = bC.getContext('2d')!;

  aCtx.fillStyle = primaryHex;
  aCtx.fillRect(0, 0, S, S);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Heavy dark gunmetal frame border
  aCtx.strokeStyle = '#1e293b';
  aCtx.lineWidth = 34;
  aCtx.strokeRect(17, 17, S - 34, S - 34);
  bCtx.strokeStyle = '#e0e0e0';
  bCtx.lineWidth = 34;
  bCtx.strokeRect(17, 17, S - 34, S - 34);

  // Diagonal X-bracing bars
  aCtx.strokeStyle = '#334155';
  aCtx.lineWidth = 18;
  bCtx.strokeStyle = '#c8c8c8';
  bCtx.lineWidth = 18;
  for (const ctx of [aCtx, bCtx]) {
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.lineTo(224, 224);
    ctx.moveTo(224, 32);
    ctx.lineTo(32, 224);
    ctx.stroke();
  }

  // Central glowing square core socket (exact Reference Image 1 crate aesthetic)
  aCtx.fillStyle = '#0f172a';
  aCtx.fillRect(82, 82, 92, 92);
  aCtx.strokeStyle = glowHex;
  aCtx.lineWidth = 10;
  aCtx.strokeRect(92, 92, 72, 72);
  aCtx.fillStyle = glowHex;
  aCtx.fillRect(108, 108, 40, 40);

  eCtx.strokeStyle = glowHex;
  eCtx.lineWidth = 12;
  eCtx.strokeRect(92, 92, 72, 72);
  eCtx.fillStyle = '#ffffff';
  eCtx.fillRect(108, 108, 40, 40);

  const map = new THREE.CanvasTexture(aC);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(eC);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bC);
  return { map, emissiveMap, bumpMap };
}

export function createCorrugatedMetalTexture(baseHex: string, stripeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(255,255,255,0.11)';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + 8, 0, 5, 256);
  }
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 112, 256, 24);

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

  ctx.strokeStyle = '#5c3c1e';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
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
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
