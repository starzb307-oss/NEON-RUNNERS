import * as THREE from 'three';
import { ENVIRONMENTS } from '../data/worlds';
import { GraphicsQuality } from '../types/game';
import {
  createCliffRockTextures,
  createRoadPbrTextures,
  createSkyscraperFacadeTextures,
  createTerrainGroundTexture,
  createWaterfallTexture,
} from './threeUtils';

export const LANE_WIDTH_3D = 2.45;
export const LANE_CENTERS_3D = [-LANE_WIDTH_3D, 0, LANE_WIDTH_3D] as const;

interface BiomePalette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  groundColor: string;
  groundAccent: string;
  mountainLow: string;
  mountainHigh: string;
  foliageColor: string;
  foliageAltColor: string;
  cityTint: string;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hasCliffsWaterfall: boolean;
  hasTrees: boolean;
  hasCity: boolean;
  hasOcean: boolean;
  hasDesert: boolean;
  showStars: number;
}

const BIOME_PALETTES: Record<string, BiomePalette> = {
  // 1. Futuristic Green Valley (Direct Reference Image 1 Target!)
  neon_megacity: {
    skyTop: '#0d409e',
    skyMid: '#3182e2',
    skyBot: '#88c5f7',
    groundColor: '#316a2c',
    groundAccent: '#214c1e',
    mountainLow: '#3d5672',
    mountainHigh: '#d2e4f4',
    foliageColor: '#256128',
    foliageAltColor: '#418a37',
    cityTint: '#b8cbe0',
    fogColor: '#76b9f2',
    sunColor: '#fffbe8',
    sunIntensity: 1.48,
    hemiSky: '#74b8f7',
    hemiGround: '#1e381a',
    hasCliffsWaterfall: true,
    hasTrees: true,
    hasCity: true,
    hasOcean: false,
    hasDesert: false,
    showStars: 0,
  },
  // 2. Advanced City Boulevard
  orbital_station: {
    skyTop: '#1141a0',
    skyMid: '#4993e8',
    skyBot: '#d9c89e',
    groundColor: '#3f4d5e',
    groundAccent: '#2b3644',
    mountainLow: '#4e5d70',
    mountainHigh: '#cbd5e1',
    foliageColor: '#326b37',
    foliageAltColor: '#4c8b47',
    cityTint: '#c2cfde',
    fogColor: '#98c2eb',
    sunColor: '#fff2cf',
    sunIntensity: 1.45,
    hemiSky: '#88beef',
    hemiGround: '#2f3a4a',
    hasCliffsWaterfall: false,
    hasTrees: true,
    hasCity: true,
    hasOcean: false,
    hasDesert: false,
    showStars: 0,
  },
  // 3. Mountain Transit Route
  quantum_facility: {
    skyTop: '#0f398a',
    skyMid: '#4f9ae6',
    skyBot: '#a9d7f5',
    groundColor: '#4b5544',
    groundAccent: '#343c2f',
    mountainLow: '#425260',
    mountainHigh: '#dde6f0',
    foliageColor: '#1b492c',
    foliageAltColor: '#2c683f',
    cityTint: '#b4c2d1',
    fogColor: '#8dc6f0',
    sunColor: '#fffef5',
    sunIntensity: 1.48,
    hemiSky: '#80bce8',
    hemiGround: '#323b2e',
    hasCliffsWaterfall: true,
    hasTrees: true,
    hasCity: false,
    hasOcean: false,
    hasDesert: false,
    showStars: 0,
  },
  // 4. Coastal Futuristic Highway
  cyber_planet: {
    skyTop: '#0852a3',
    skyMid: '#2a9ee6',
    skyBot: '#9fdcf8',
    groundColor: '#c9ad7c',
    groundAccent: '#ad8f5d',
    mountainLow: '#4a6e85',
    mountainHigh: '#cfe7f5',
    foliageColor: '#2e7737',
    foliageAltColor: '#4a9442',
    cityTint: '#cbd5e1',
    fogColor: '#88cef5',
    sunColor: '#fffbe6',
    sunIntensity: 1.52,
    hemiSky: '#6cc2f0',
    hemiGround: '#877048',
    hasCliffsWaterfall: false,
    hasTrees: true,
    hasCity: true,
    hasOcean: true,
    hasDesert: false,
    showStars: 0,
  },
  // 5. Desert Research Facility
  galaxy_highway: {
    skyTop: '#1649ad',
    skyMid: '#5ea1eb',
    skyBot: '#e8cb8e',
    groundColor: '#b57e47',
    groundAccent: '#8e5e2e',
    mountainLow: '#874c31',
    mountainHigh: '#cc8f5a',
    foliageColor: '#4d682e',
    foliageAltColor: '#67803d',
    cityTint: '#cbc7c2',
    fogColor: '#dfba84',
    sunColor: '#ffe7bd',
    sunIntensity: 1.55,
    hemiSky: '#7ab3ed',
    hemiGround: '#8a5a30',
    hasCliffsWaterfall: false,
    hasTrees: false,
    hasCity: true,
    hasOcean: false,
    hasDesert: true,
    showStars: 0,
  },
  // 6. Forest-Edge Settlement
  lunar_colony: {
    skyTop: '#13429e',
    skyMid: '#559fe6',
    skyBot: '#a6dfc0',
    groundColor: '#285426',
    groundAccent: '#1c3e1a',
    mountainLow: '#3a524c',
    mountainHigh: '#c0d6cf',
    foliageColor: '#164621',
    foliageAltColor: '#2c6833',
    cityTint: '#bfc4c2',
    fogColor: '#8fcbb4',
    sunColor: '#fdfae0',
    sunIntensity: 1.4,
    hemiSky: '#7bb5ea',
    hemiGround: '#203d1d',
    hasCliffsWaterfall: true,
    hasTrees: true,
    hasCity: false,
    hasOcean: false,
    hasDesert: false,
    showStars: 0,
  },
  // 7. Futuristic Industrial City
  ai_metropolis: {
    skyTop: '#203047',
    skyMid: '#526a87',
    skyBot: '#dea97e',
    groundColor: '#343e4b',
    groundAccent: '#232b36',
    mountainLow: '#333d4a',
    mountainHigh: '#7a8ea3',
    foliageColor: '#36540f',
    foliageAltColor: '#446b0d',
    cityTint: '#8192a6',
    fogColor: '#c99c7c',
    sunColor: '#fed7aa',
    sunIntensity: 1.38,
    hemiSky: '#7ba3d4',
    hemiGround: '#263140',
    hasCliffsWaterfall: false,
    hasTrees: false,
    hasCity: true,
    hasOcean: false,
    hasDesert: false,
    showStars: 0.14,
  },
  // 8. Highland Spaceport
  void_dimension: {
    skyTop: '#09102e',
    skyMid: '#213163',
    skyBot: '#d9834c',
    groundColor: '#2a313e',
    groundAccent: '#1a2029',
    mountainLow: '#232936',
    mountainHigh: '#546378',
    foliageColor: '#1f3b45',
    foliageAltColor: '#238277',
    cityTint: '#9fb0c4',
    fogColor: '#966346',
    sunColor: '#fdba74',
    sunIntensity: 1.35,
    hemiSky: '#4d87cc',
    hemiGround: '#202736',
    hasCliffsWaterfall: false,
    hasTrees: false,
    hasCity: true,
    hasOcean: false,
    hasDesert: false,
    showStars: 0.78,
  },
};

interface ScenerySegment {
  group: THREE.Group;
  cliffGroup: THREE.Group;
  treeGroup: THREE.Group;
  desertGroup: THREE.Group;
  cityGroup: THREE.Group;
  saucerTower?: THREE.Group;
  z: number;
}

function createSculptedMountainRidge(
  width: number,
  depth: number,
  maxHeight: number,
  seedOffset: number,
  mat: THREE.Material
): THREE.Mesh {
  const segX = 56;
  const segZ = 8;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Keep central corridor open so city spires shine down the vista
    const centerGap = THREE.MathUtils.smoothstep(Math.abs(x), 14, 48);
    const ridgeMask = 1 - Math.abs(z / (depth * 0.5));
    const n1 = Math.sin(x * 0.045 + seedOffset) * 0.5 + 0.5;
    const n2 = Math.cos(x * 0.11 - seedOffset * 1.7 + z * 0.08) * 0.5 + 0.5;
    const n3 = Math.abs(Math.sin(x * 0.23 + z * 0.17));
    const h = Math.max(0, (n1 * 0.55 + n2 * 0.3 + n3 * 0.28) * maxHeight * ridgeMask * (0.28 + 0.72 * centerGap));
    pos.setY(i, h - 1.5);

    const snowFactor = THREE.MathUtils.smoothstep(h, maxHeight * 0.56, maxHeight * 0.85);
    const c = new THREE.Color('#4d6882').lerp(new THREE.Color('#eef6ff'), snowFactor);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

function buildDetailedTree(
  foliageMat: THREE.Material,
  foliageAltMat: THREE.Material,
  trunkMat: THREE.Material,
  variant: number
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.4, 8), trunkMat);
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  g.add(trunk);

  // Clustered multi-canopy organic tree silhouette (NOT a single cone!)
  const clusters =
    variant % 2 === 0
      ? [
          { x: 0, y: 3.1, z: 0, r: 1.55, m: foliageMat },
          { x: -0.9, y: 2.7, z: 0.4, r: 1.15, m: foliageAltMat },
          { x: 0.85, y: 2.8, z: -0.35, r: 1.2, m: foliageAltMat },
          { x: 0.15, y: 4.15, z: 0.1, r: 1.1, m: foliageAltMat },
        ]
      : [
          { x: 0, y: 2.6, z: 0, r: 1.7, m: foliageMat },
          { x: 0, y: 3.7, z: 0, r: 1.35, m: foliageAltMat },
          { x: 0, y: 4.7, z: 0, r: 0.9, m: foliageMat },
          { x: 0.7, y: 2.9, z: 0.5, r: 0.95, m: foliageAltMat },
        ];

  for (const cl of clusters) {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(cl.r, 1), cl.m);
    crown.position.set(cl.x, cl.y, cl.z);
    crown.scale.set(1.12, 0.88, 1.08);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(crown);
  }
  return g;
}

function buildSaucerObservationTower(
  metalMat: THREE.Material,
  glassMat: THREE.Material,
  cyanGlowMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Tapered main pedestal column with radial buttress ribs
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.2, 26, 16), metalMat);
  col.position.y = 13;
  col.castShadow = true;
  g.add(col);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.42, 24, 1.3), metalMat);
    rib.position.set(Math.sin(ang) * 1.4, 12, Math.cos(ang) * 1.4);
    rib.rotation.y = ang;
    g.add(rib);
  }

  // Lower observation saucer deck
  const lowerDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 3.8, 1.6, 28), metalMat);
  lowerDeck.position.y = 22.2;
  lowerDeck.castShadow = true;
  g.add(lowerDeck);

  const lowerGlow = new THREE.Mesh(new THREE.TorusGeometry(5.65, 0.16, 10, 36), cyanGlowMat);
  lowerGlow.rotation.x = Math.PI / 2;
  lowerGlow.position.y = 22.3;
  g.add(lowerGlow);

  // Main upper saucer deck (iconic Reference Image 1 right-side tower!)
  const mainDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 6.2, 2.2, 32), metalMat);
  mainDisc.position.y = 26.5;
  mainDisc.castShadow = true;
  g.add(mainDisc);

  const glassBand = new THREE.Mesh(new THREE.CylinderGeometry(7.92, 7.6, 1.05, 32), glassMat);
  glassBand.position.y = 26.8;
  g.add(glassBand);

  const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(8.0, 0.22, 10, 40), cyanGlowMat);
  rimGlow.rotation.x = Math.PI / 2;
  rimGlow.position.y = 26.2;
  g.add(rimGlow);

  // Upper dome & communications spire
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    metalMat
  );
  dome.position.y = 27.5;
  g.add(dome);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.48, 8.5, 10), metalMat);
  spire.position.y = 33.5;
  g.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), cyanGlowMat);
  beacon.position.y = 37.8;
  g.add(beacon);

  return g;
}

function buildScenicMaglevTrain(
  bodyMat: THREE.Material,
  glassMat: THREE.Material,
  cyanGlowMat: THREE.Material,
  amberGlowMat: THREE.Material,
  darkMat: THREE.Material
): THREE.Group {
  const train = new THREE.Group();

  // Streamlined bullet nose + 3 connected passenger coaches facing +Z / moving cleanly along track
  const carLength = 15.5;
  const carW = 2.65;
  const carH = 2.75;

  // Bullet Nose Lead Car Profile (ExtrudeGeometry along X, rotated)
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-carLength * 0.4, 0.35);
  noseShape.lineTo(carLength * 0.42, 0.35);
  noseShape.quadraticCurveTo(carLength * 0.58, 0.55, carLength * 0.62, 1.05);
  noseShape.quadraticCurveTo(carLength * 0.38, carH * 0.86, carLength * 0.05, carH);
  noseShape.lineTo(-carLength * 0.4, carH);
  noseShape.closePath();

  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: carW,
    bevelEnabled: true,
    bevelSize: 0.14,
    bevelThickness: 0.14,
    bevelSegments: 2,
  });
  noseGeo.rotateY(-Math.PI / 2);
  noseGeo.translate(carW / 2, 0, 0);

  const leadBody = new THREE.Mesh(noseGeo, bodyMat);
  leadBody.position.z = 16.5;
  leadBody.castShadow = true;
  train.add(leadBody);

  // Angled cockpit glass windshield
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.84, 0.85, 2.5), glassMat);
  cockpit.position.set(0, 2.05, 16.5 + 6.4);
  cockpit.rotation.x = 0.52;
  train.add(cockpit);

  // Dual bright headlights + glowing cyan nose grille stripe
  for (const sx of [-0.75, 0.75]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.25), amberGlowMat);
    hl.position.set(sx, 0.86, 16.5 + 9.25);
    train.add(hl);
  }
  const noseStrip = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.1, 0.14, 12.2), cyanGlowMat);
  noseStrip.position.set(0, 1.15, 16.5 - 0.3);
  train.add(noseStrip);

  // 2 trailing passenger coaches
  for (let c = 0; c < 2; c++) {
    const cz = -c * 16.2;
    const coach = new THREE.Mesh(new THREE.BoxGeometry(carW, carH - 0.35, 15.2), bodyMat);
    coach.position.set(0, (carH - 0.35) / 2 + 0.35, cz);
    coach.castShadow = true;
    train.add(coach);

    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.08, 0.78, 13.8), glassMat);
    winStrip.position.set(0, 1.95, cz);
    train.add(winStrip);

    const sideCyan = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.1, 0.14, 14.8), cyanGlowMat);
    sideCyan.position.set(0, 1.15, cz);
    train.add(sideCyan);

    const roofPod = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.62, 0.24, 9.5), darkMat);
    roofPod.position.set(0, carH + 0.1, cz);
    train.add(roofPod);

    for (const bz of [-4.8, 4.8]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.85, 0.36, 2.2), darkMat);
      bogie.position.set(0, 0.18, cz + bz);
      train.add(bogie);
    }
  }

  return train;
}

function buildFlyingDropship(
  metalMat: THREE.Material,
  glassMat: THREE.Material,
  cyanGlowMat: THREE.Material
): THREE.Group {
  const ship = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 6.4), metalMat);
  hull.castShadow = false;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 6), metalMat);
  nose.rotation.x = Math.PI / 2;
  nose.scale.set(1.0, 1.0, 0.65);
  nose.position.z = 4.2;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 2.2), glassMat);
  canopy.position.set(0, 0.55, 1.8);
  canopy.rotation.x = 0.25;
  ship.add(hull, nose, canopy);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 2.8), metalMat);
    wing.position.set(side * 2.1, 0.1, -0.4);
    wing.rotation.z = side * -0.1;
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 2.6, 12), metalMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(side * 2.9, -0.15, -0.6);
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.18, 12), cyanGlowMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(side * 2.9, -0.15, -1.92);
    ship.add(wing, nacelle, thruster);
  }
  return ship;
}

export class Environment3D {
  public readonly root = new THREE.Group();
  public readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.Fog;

  private readonly skyMat: THREE.ShaderMaterial;
  private readonly roadMaps: ReturnType<typeof createRoadPbrTextures>;
  private readonly roadMat: THREE.MeshStandardMaterial;
  private readonly groundTex: THREE.CanvasTexture;
  private readonly groundMat: THREE.MeshStandardMaterial;
  private readonly waterfallTex: THREE.CanvasTexture;
  private readonly riverMat: THREE.MeshPhysicalMaterial;
  private readonly foliageMat: THREE.MeshStandardMaterial;
  private readonly foliageAltMat: THREE.MeshStandardMaterial;
  private readonly buildingMat: THREE.MeshPhysicalMaterial;
  private readonly facadeMaps: ReturnType<typeof createSkyscraperFacadeTextures>;
  private readonly cyanGlowMat: THREE.MeshStandardMaterial;

  private readonly planetGroup: THREE.Group;
  private readonly planetMesh: THREE.Mesh;
  private readonly planetRing: THREE.Mesh;
  private readonly arches: THREE.Group[] = [];
  private readonly segments: ScenerySegment[] = [];
  private readonly scenicTrain: THREE.Group;
  private readonly dropships: THREE.Group[] = [];

  private scenicTrainZ = -48;
  private currentEnvIdx = 0;

  private curSkyTop = new THREE.Color(BIOME_PALETTES.neon_megacity.skyTop);
  private curSkyMid = new THREE.Color(BIOME_PALETTES.neon_megacity.skyMid);
  private curSkyBot = new THREE.Color(BIOME_PALETTES.neon_megacity.skyBot);
  private curFog = new THREE.Color(BIOME_PALETTES.neon_megacity.fogColor);
  private curGround = new THREE.Color(BIOME_PALETTES.neon_megacity.groundColor);
  private curFoliage = new THREE.Color(BIOME_PALETTES.neon_megacity.foliageColor);
  private curCity = new THREE.Color(BIOME_PALETTES.neon_megacity.cityTint);
  private curSun = new THREE.Color(BIOME_PALETTES.neon_megacity.sunColor);

  constructor(scene: THREE.Scene, maxAnisotropy: number, quality: GraphicsQuality) {
    const startEnv = ENVIRONMENTS[0];
    const startPal = BIOME_PALETTES[startEnv.id];
    const highQ = quality === 'high';
    const medQ = quality !== 'low';

    this.fog = new THREE.Fog(startPal.fogColor, 118, 290);
    scene.fog = this.fog;
    scene.background = new THREE.Color(startPal.skyMid);

    // 1. Calibrated Daylight + Rim + Hemisphere Lighting (crisp contrast, zero washout)
    this.hemiLight = new THREE.HemisphereLight(startPal.hemiSky, startPal.hemiGround, 0.48);
    this.root.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(startPal.sunColor, startPal.sunIntensity);
    this.sunLight.position.set(20, 32, 16);
    this.sunLight.castShadow = medQ;
    const shadowRes = highQ ? 1536 : 768;
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 96;
    this.sunLight.shadow.camera.left = -16;
    this.sunLight.shadow.camera.right = 16;
    this.sunLight.shadow.camera.top = 26;
    this.sunLight.shadow.camera.bottom = -28;
    this.sunLight.shadow.bias = -0.0005;
    this.root.add(this.sunLight);
    this.root.add(this.sunLight.target);
    this.sunLight.target.position.set(0, 0, -16);

    this.rimLight = new THREE.DirectionalLight('#7dd3fc', 0.32);
    this.rimLight.position.set(-18, 14, -28);
    this.root.add(this.rimLight);

    // 2. Volumetric-Looking FBM Painted Cloud Sky Dome Shader (Replaces white sphere blobs!)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: this.curSkyTop.clone() },
        uMid: { value: this.curSkyMid.clone() },
        uBottom: { value: this.curSkyBot.clone() },
        uSunDir: { value: new THREE.Vector3(0.32, 0.34, -0.88).normalize() },
        uSunColor: { value: new THREE.Color('#fffdf0') },
        uStarAlpha: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBottom;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uStarAlpha;
        uniform float uTime;
        varying vec3 vDir;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i + vec2(0.0, 0.0)), hash2(i + vec2(1.0, 0.0)), u.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 4; i++) {
            v += a * noise2(p);
            p = p * 2.04 + vec2(13.2, 7.7);
            a *= 0.5;
          }
          return v;
        }

        float hash3(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.08, 1.0);

          // Rich sunlit atmospheric blue gradient
          vec3 col = mix(uBottom, uMid, smoothstep(-0.02, 0.25, h));
          col = mix(col, uTop, smoothstep(0.22, 0.86, h));

          // Sun atmospheric glow + sharp solar corona (balanced to avoid blowing out clouds)
          float sunDot = max(dot(d, uSunDir), 0.0);
          col += uSunColor * pow(sunDot, 12.0) * 0.16;
          col += vec3(1.0, 0.98, 0.9) * smoothstep(0.9972, 0.9995, sunDot) * 0.85;

          // Realistic layered sunlit cumulus clouds across upper sky
          if (h > 0.04) {
            vec2 uv = d.xz / (h + 0.22);
            uv.x += uTime * 0.012;
            uv.y -= uTime * 0.008;
            float n = fbm(uv * 1.35);
            float nDetail = fbm(uv * 3.1 + vec2(2.4, -1.3));
            float cloudDensity = smoothstep(0.47, 0.77, n * 0.78 + nDetail * 0.28);
            float horizonFade = smoothstep(0.04, 0.24, h);
            float sunRim = pow(sunDot, 3.0) * 0.14;
            vec3 cloudShadow = mix(uMid * 0.82 + vec3(0.12), vec3(0.62, 0.76, 0.92), 0.6);
            vec3 cloudLit = vec3(0.92, 0.95, 0.99) + uSunColor * sunRim;
            vec3 cloudCol = mix(cloudShadow, cloudLit, smoothstep(0.45, 0.85, nDetail + 0.28));
            col = mix(col, cloudCol, cloudDensity * horizonFade * 0.9);
          }

          // Spaceport / dusk subtle stars
          if (uStarAlpha > 0.01 && h > 0.14) {
            float s = hash3(floor(d * 240.0));
            if (s > 0.995) {
              col += vec3(0.95, 0.98, 1.0) * uStarAlpha * smoothstep(0.14, 0.48, h);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(235, 32, 20), this.skyMat);
    this.root.add(skyDome);

    // 3. Distant Ringed Planet (Visible cleanly in Spaceport/Dusk sector)
    this.planetGroup = new THREE.Group();
    this.planetGroup.position.set(-48, 52, -168);
    this.planetMesh = new THREE.Mesh(
      new THREE.SphereGeometry(12, 20, 16),
      new THREE.MeshStandardMaterial({
        color: '#6366f1',
        roughness: 0.8,
        transparent: true,
        opacity: 0,
      })
    );
    this.planetRing = new THREE.Mesh(
      new THREE.RingGeometry(15.5, 22, 32),
      new THREE.MeshBasicMaterial({
        color: '#cbd5e1',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    this.planetRing.rotation.x = Math.PI / 2.4;
    this.planetRing.rotation.y = 0.25;
    this.planetGroup.add(this.planetMesh, this.planetRing);
    this.root.add(this.planetGroup);

    // 4. Layered Sculpted Alpine Mountain Ranges (NO cartoon cones!)
    const mountainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    });
    const backRidge = createSculptedMountainRidge(320, 56, 46, 0.4, mountainMat);
    backRidge.position.set(0, 0, -178);
    const midRidge = createSculptedMountainRidge(290, 42, 32, 2.6, mountainMat);
    midRidge.position.set(-14, 0, -148);
    this.root.add(backRidge, midRidge);

    // 5. Wide Natural Valley Terrain & Left Shimmering River/Coastal Water
    this.groundTex = createTerrainGroundTexture(startPal.groundColor, startPal.groundAccent, maxAnisotropy);
    this.groundMat = new THREE.MeshStandardMaterial({
      map: this.groundTex,
      color: startPal.groundColor,
      roughness: 0.92,
      metalness: 0.02,
    });
    const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(360, 270), this.groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.set(0, -0.35, -100);
    groundPlane.receiveShadow = true;
    this.root.add(groundPlane);

    this.riverMat = new THREE.MeshPhysicalMaterial({
      color: '#0ea5e9',
      roughness: 0.1,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    const leftRiver = new THREE.Mesh(new THREE.PlaneGeometry(24, 250), this.riverMat);
    leftRiver.rotation.x = -Math.PI / 2;
    leftRiver.position.set(-16.5, -0.22, -95);
    this.root.add(leftRiver);

    // 6. Detailed 3-Lane Reflective Bridge Highway + Glowing Cyan Rail Guards
    this.roadMaps = createRoadPbrTextures(maxAnisotropy);
    this.roadMaps.map.repeat.set(1, 24);
    this.roadMaps.roughnessMap.repeat.set(1, 24);
    this.roadMaps.bumpMap.repeat.set(1, 24);
    this.roadMaps.emissiveMap.repeat.set(1, 24);

    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.roadMaps.map,
      roughnessMap: this.roadMaps.roughnessMap,
      bumpMap: this.roadMaps.bumpMap,
      bumpScale: 0.035,
      emissive: new THREE.Color('#0ea5e9'),
      emissiveMap: this.roadMaps.emissiveMap,
      emissiveIntensity: 0.82,
      roughness: 0.56,
      metalness: 0.18,
    });
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 250), this.roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, -98);
    roadMesh.receiveShadow = true;
    this.root.add(roadMesh);

    const railSteelMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.34,
      metalness: 0.78,
    });
    this.cyanGlowMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.92,
      roughness: 0.18,
      metalness: 0.2,
    });

    // Bridge Concrete Side Beams & Double Glowing Cyan Guardrail Tubes
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 250), railSteelMat);
      curb.position.set(side * 4.25, 0.12, -98);
      curb.receiveShadow = true;
      curb.castShadow = true;
      this.root.add(curb);

      const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 250), railSteelMat);
      upperRail.position.set(side * 4.3, 1.05, -98);
      this.root.add(upperRail);

      const glowingTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 250, 8),
        this.cyanGlowMat
      );
      glowingTube.rotation.x = Math.PI / 2;
      glowingTube.position.set(side * 4.18, 0.72, -98);
      this.root.add(glowingTube);
    }

    // 7. Right-Flank Elevated Maglev Rail Viaduct + Streamlined Bullet Train!
    const viaductBed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 250), railSteelMat);
    viaductBed.position.set(7.7, 2.2, -98);
    viaductBed.receiveShadow = true;
    this.root.add(viaductBed);

    const viaductCyanLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 250), this.cyanGlowMat);
    viaductCyanLine.position.set(6.02, 2.28, -98);
    this.root.add(viaductCyanLine);

    const trainBodyMat = new THREE.MeshPhysicalMaterial({
      color: '#cbd5e1',
      roughness: 0.24,
      metalness: 0.72,
      clearcoat: 0.8,
    });
    const trainGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      roughness: 0.1,
      metalness: 0.85,
      clearcoat: 1.0,
    });
    const amberGlowMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 1.0,
    });
    const trainDarkMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.5,
      metalness: 0.6,
    });

    this.scenicTrain = buildScenicMaglevTrain(
      trainBodyMat,
      trainGlassMat,
      this.cyanGlowMat,
      amberGlowMat,
      trainDarkMat
    );
    this.scenicTrain.position.set(7.7, 2.48, this.scenicTrainZ);
    this.root.add(this.scenicTrain);

    // 8. Sleek Futuristic Highway Gantry Arches (3 looping portals)
    for (let i = 0; i < 3; i++) {
      const arch = new THREE.Group();
      for (const sx of [-4.55, 4.55]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 6.4, 8), railSteelMat);
        leg.position.set(sx, 3.2, 0);
        leg.castShadow = medQ;
        arch.add(leg);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.42, 0.68), railSteelMat);
      beam.position.set(0, 6.3, 0);
      const glowBar = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.1, 0.72), this.cyanGlowMat);
      glowBar.position.set(0, 6.08, 0);
      arch.add(beam, glowBar);
      arch.position.z = -36 - i * 62;
      this.arches.push(arch);
      this.root.add(arch);
    }

    // 9. Shared Materials for Cliffs, Animated Waterfalls, Foliage & Skyscrapers
    const cliffTex = createCliffRockTextures();
    cliffTex.map.repeat.set(2, 2);
    cliffTex.bumpMap.repeat.set(2, 2);
    const cliffMat = new THREE.MeshStandardMaterial({
      map: cliffTex.map,
      bumpMap: cliffTex.bumpMap,
      bumpScale: 0.32,
      roughness: 0.9,
      metalness: 0.04,
    });

    this.waterfallTex = createWaterfallTexture();
    const waterfallMat = new THREE.MeshStandardMaterial({
      map: this.waterfallTex,
      emissive: new THREE.Color('#38bdf8'),
      emissiveMap: this.waterfallTex,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.9,
      roughness: 0.18,
    });
    const foamMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.75,
    });

    this.foliageMat = new THREE.MeshStandardMaterial({
      color: startPal.foliageColor,
      roughness: 0.85,
      metalness: 0.02,
      flatShading: true,
    });
    this.foliageAltMat = new THREE.MeshStandardMaterial({
      color: startPal.foliageAltColor,
      roughness: 0.83,
      metalness: 0.02,
      flatShading: true,
    });

    this.facadeMaps = createSkyscraperFacadeTextures(startPal.cityTint, '#38bdf8');
    this.facadeMaps.map.repeat.set(1, 2);
    this.facadeMaps.emissiveMap.repeat.set(1, 2);
    this.facadeMaps.roughnessMap.repeat.set(1, 2);

    this.buildingMat = new THREE.MeshPhysicalMaterial({
      map: this.facadeMaps.map,
      emissive: new THREE.Color('#38bdf8'),
      emissiveMap: this.facadeMaps.emissiveMap,
      emissiveIntensity: 0.35,
      roughnessMap: this.facadeMaps.roughnessMap,
      roughness: 0.45,
      metalness: 0.52,
      clearcoat: 0.65,
    });

    const trunkMat = new THREE.MeshStandardMaterial({ color: '#563c2d', roughness: 0.92 });
    const mesaMat = new THREE.MeshStandardMaterial({
      color: '#a3603a',
      roughness: 0.92,
      flatShading: true,
    });
    const spireMetalMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.28,
      metalness: 0.82,
    });

    // 10. Pooled Scenic World Chunks (10 segments x 22m = 220m seamless depth!)
    const segCount = quality === 'low' ? 7 : 10;
    const segSpacing = 22;

    for (let i = 0; i < segCount; i++) {
      const zPos = -195 + i * segSpacing;
      const group = new THREE.Group();
      group.position.z = zPos;

      // Guardrail support posts + viaduct piers every segment
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.26), railSteelMat);
        post.position.set(side * 4.3, 0.58, 0);
        group.add(post);
      }
      const viaductPier = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 2.6, 10), railSteelMat);
      viaductPier.position.set(7.7, 0.95, 0);
      group.add(viaductPier);

      // A) Left-Side Dramatic Rocky Cliffs & Cascading Waterfalls!
      const cliffGroup = new THREE.Group();
      const cliffBase = new THREE.Mesh(
        new THREE.DodecahedronGeometry(9.5, 1),
        cliffMat
      );
      cliffBase.scale.set(1.35, 1.45 + (i % 3) * 0.35, 1.45);
      cliffBase.position.set(-29, 7.5, 0);
      cliffBase.receiveShadow = true;
      cliffGroup.add(cliffBase);

      // Grassy plateau crest atop cliff
      const crestGrass = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 8.8, 1.4, 8),
        this.foliageMat
      );
      crestGrass.position.set(-28.5, 14.5 + (i % 3) * 2.5, 0);
      cliffGroup.add(crestGrass);

      // Waterfall cascade every 3rd cliff segment (matches left waterfall vista in Ref 1)
      if (i % 3 === 1) {
        const wfHeight = 15.5;
        const wf = new THREE.Mesh(new THREE.PlaneGeometry(3.6, wfHeight), waterfallMat);
        wf.position.set(-19.8, wfHeight * 0.48, 2.2);
        wf.rotation.y = 0.72;
        cliffGroup.add(wf);

        const splash = new THREE.Mesh(new THREE.RingGeometry(0.6, 3.2, 16), foamMat);
        splash.rotation.x = -Math.PI / 2;
        splash.position.set(-18.2, -0.15, 2.4);
        cliffGroup.add(splash);
      }
      group.add(cliffGroup);

      // B) Natural Multi-Cluster Trees along both valley margins & cliff ledges
      const treeGroup = new THREE.Group();
      const leftTree = buildDetailedTree(this.foliageMat, this.foliageAltMat, trunkMat, i);
      leftTree.position.set(-9.5 - (i % 3) * 2.1, -0.2, (i % 2) * 4 - 2);
      treeGroup.add(leftTree);

      if (i % 2 === 0) {
        const rightTree = buildDetailedTree(this.foliageMat, this.foliageAltMat, trunkMat, i + 1);
        rightTree.position.set(12.2 + (i % 2) * 2.5, -0.2, 3.5);
        treeGroup.add(rightTree);
      }
      group.add(treeGroup);

      // C) Desert Mesas & Cacti (for Desert biome)
      const desertGroup = new THREE.Group();
      for (const s of [-1, 1]) {
        const mesa = new THREE.Mesh(
          new THREE.CylinderGeometry(2.5 + (i % 3), 4.6 + (i % 3), 6.5 + (i % 4) * 2.2, 7),
          mesaMat
        );
        mesa.position.set(s * (15 + (i % 3) * 4), 2.8, 0);
        desertGroup.add(mesa);
      }
      desertGroup.visible = false;
      group.add(desertGroup);

      // D) Detailed Futuristic City Skyscrapers, Tapered Spires & Saucer Observation Towers!
      const cityGroup = new THREE.Group();
      // Right-side foreground/midground futuristic city spires
      const rx = 18.5 + (i % 3) * 7.5;
      const rh = 24 + ((i * 11) % 24);
      const rw = 5.4 + (i % 3) * 1.4;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rw), this.buildingMat);
      tower.position.set(rx, rh * 0.5 - 0.5, 0);
      cityGroup.add(tower);

      // Stepped upper crown + needle spire + cyan vertical edge fin
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(rw * 0.64, rh * 0.25, rw * 0.64),
        this.buildingMat
      );
      crown.position.set(rx, rh + rh * 0.12 - 0.5, 0);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.35, 9, 8), spireMetalMat);
      spire.position.set(rx, rh + rh * 0.24 + 4.0, 0);
      const cyanFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, rh * 0.88, 0.35), this.cyanGlowMat);
      cyanFin.position.set(rx - rw * 0.5, rh * 0.46, rw * 0.45);
      cityGroup.add(crown, spire, cyanFin);

      // Distant left-city spires behind cliffs so skyline stretches wide across horizon
      if (i % 2 === 1) {
        const lx = -24 - (i % 3) * 8;
        const lh = 26 + ((i * 13) % 22);
        const lTower = new THREE.Mesh(new THREE.BoxGeometry(5.8, lh, 5.8), this.buildingMat);
        lTower.position.set(lx, lh * 0.5 - 0.5, -10);
        const lSpire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 8, 6), spireMetalMat);
        lSpire.position.set(lx, lh + 3.4, -10);
        cityGroup.add(lTower, lSpire);
      }

      // Iconic Circular Saucer Observation Towers on right flank every 4 segments!
      let saucerTower: THREE.Group | undefined;
      if (i % 4 === 2) {
        saucerTower = buildSaucerObservationTower(spireMetalMat, trainGlassMat, this.cyanGlowMat);
        saucerTower.position.set(22, -0.4, -4);
        saucerTower.scale.setScalar(0.82);
        cityGroup.add(saucerTower);
      }

      group.add(cityGroup);

      this.segments.push({
        group,
        cliffGroup,
        treeGroup,
        desertGroup,
        cityGroup,
        saucerTower,
        z: zPos,
      });
      this.root.add(group);
    }

    // 11. 2 Flying Transport Dropships cruising smoothly across the sunlit sky (Ref 1 top-left craft!)
    if (medQ) {
      for (let d = 0; d < 2; d++) {
        const ship = buildFlyingDropship(spireMetalMat, trainGlassMat, this.cyanGlowMat);
        ship.scale.setScalar(d === 0 ? 1.05 : 0.85);
        ship.position.set(d === 0 ? -18 : 24, d === 0 ? 17.5 : 22, -62 - d * 48);
        ship.rotation.y = d === 0 ? 0.35 : -0.42;
        this.dropships.push(ship);
        this.root.add(ship);
      }
    }

    scene.add(this.root);
  }

  public update(dt: number, metersPerSec: number, distanceM: number, envIndex: number, elapsed: number) {
    if (envIndex !== this.currentEnvIdx) {
      this.currentEnvIdx = envIndex;
    }

    const env = ENVIRONMENTS[envIndex] || ENVIRONMENTS[0];
    const pal = BIOME_PALETTES[env.id] || BIOME_PALETTES.neon_megacity;

    // 1. Smooth Biome Palette & Atmospheric Transition
    const blend = 1 - Math.exp(-1.6 * dt);
    this.curSkyTop.lerp(new THREE.Color(pal.skyTop), blend);
    this.curSkyMid.lerp(new THREE.Color(pal.skyMid), blend);
    this.curSkyBot.lerp(new THREE.Color(pal.skyBot), blend);
    this.curFog.lerp(new THREE.Color(pal.fogColor), blend);
    this.curGround.lerp(new THREE.Color(pal.groundColor), blend);
    this.curFoliage.lerp(new THREE.Color(pal.foliageColor), blend);
    this.curCity.lerp(new THREE.Color(pal.cityTint), blend);
    this.curSun.lerp(new THREE.Color(pal.sunColor), blend);

    (this.skyMat.uniforms.uTop.value as THREE.Color).copy(this.curSkyTop);
    (this.skyMat.uniforms.uMid.value as THREE.Color).copy(this.curSkyMid);
    (this.skyMat.uniforms.uBottom.value as THREE.Color).copy(this.curSkyBot);
    (this.skyMat.uniforms.uSunColor.value as THREE.Color).copy(this.curSun);
    this.skyMat.uniforms.uStarAlpha.value = THREE.MathUtils.lerp(
      this.skyMat.uniforms.uStarAlpha.value,
      pal.showStars,
      blend
    );
    this.skyMat.uniforms.uTime.value = elapsed;

    this.fog.color.copy(this.curFog);
    this.groundMat.color.copy(this.curGround);
    this.foliageMat.color.copy(this.curFoliage);
    this.foliageAltMat.color.lerp(new THREE.Color(pal.foliageAltColor), blend);
    this.buildingMat.color.copy(this.curCity);
    this.sunLight.color.copy(this.curSun);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, pal.sunIntensity, blend);
    this.hemiLight.color.lerp(new THREE.Color(pal.hemiSky), blend);
    this.hemiLight.groundColor.lerp(new THREE.Color(pal.hemiGround), blend);

    // Distant ringed planet on spaceport biome
    const planetMat = this.planetMesh.material as THREE.MeshStandardMaterial;
    const ringMat = this.planetRing.material as THREE.MeshBasicMaterial;
    const targetPlanetOpacity = pal.showStars > 0.25 ? 0.92 : 0.0;
    planetMat.opacity = THREE.MathUtils.lerp(planetMat.opacity, targetPlanetOpacity, blend);
    ringMat.opacity = THREE.MathUtils.lerp(ringMat.opacity, targetPlanetOpacity * 0.65, blend);
    this.planetGroup.visible = planetMat.opacity > 0.02;

    // 2. Scroll PBR Road Maps, Ground & Animated Waterfall Texture
    const roadRepeatY = (distanceM / 10.4) % 1;
    this.roadMaps.map.offset.y = roadRepeatY;
    this.roadMaps.roughnessMap.offset.y = roadRepeatY;
    this.roadMaps.bumpMap.offset.y = roadRepeatY;
    this.roadMaps.emissiveMap.offset.y = roadRepeatY;

    this.groundTex.offset.y = (distanceM / 7.5) % 1;
    this.waterfallTex.offset.y = (this.waterfallTex.offset.y - dt * 1.45) % 1;

    // 3. Scroll Overhead Highway Arches
    const stepZ = metersPerSec * dt;
    for (const arch of this.arches) {
      arch.position.z += stepZ;
      if (arch.position.z > 14) {
        arch.position.z -= 186;
      }
    }

    // 4. Scroll World Segments (Cliffs, Waterfalls, Trees, City Towers, Saucer Towers)
    const span = this.segments.length * 22;
    for (const seg of this.segments) {
      seg.z += stepZ;
      if (seg.z > 22) {
        seg.z -= span;
      }
      seg.group.position.z = seg.z;
      seg.cliffGroup.visible = pal.hasCliffsWaterfall;
      seg.treeGroup.visible = pal.hasTrees;
      seg.desertGroup.visible = pal.hasDesert;
      seg.cityGroup.visible = pal.hasCity;
    }

    // 5. Animate Streamlined Right-Side Maglev Train gliding dynamically alongside the player!
    this.scenicTrainZ += (metersPerSec * 0.55 + 14) * dt;
    if (this.scenicTrainZ > 36) {
      this.scenicTrainZ = -185;
    }
    this.scenicTrain.position.z = this.scenicTrainZ;

    // 6. Animate Flying Dropships patrolling the upper sky
    for (let i = 0; i < this.dropships.length; i++) {
      const ship = this.dropships[i];
      const dir = i === 0 ? 1 : -1;
      ship.position.x += dir * 3.8 * dt;
      ship.position.y += Math.sin(elapsed * 1.8 + i * 2) * 0.015;
      if (ship.position.x > 65) ship.position.x = -65;
      if (ship.position.x < -65) ship.position.x = 65;
    }
  }
}
