import * as THREE from 'three';
import { ENVIRONMENTS } from '../data/worlds';
import {
  createRoadSurfaceTexture,
  createTerrainGroundTexture,
} from './threeUtils';

export const LANE_WIDTH_3D = 2.4;
export const LANE_CENTERS_3D = [-LANE_WIDTH_3D, 0, LANE_WIDTH_3D] as const;

interface BiomePalette {
  groundColor: string;
  groundAccent: string;
  mountainColor: string;
  foliageColor: string;
  foliageAltColor: string;
  cityTint: string;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hasTrees: boolean;
  hasCity: boolean;
  hasWater: boolean;
  hasDesert: boolean;
  hasSpaceport: boolean;
  showStars: number;
}

const BIOME_PALETTES: Record<string, BiomePalette> = {
  // 1. Futuristic Green Valley
  neon_megacity: {
    groundColor: '#3f7d3a',
    groundAccent: '#2f622c',
    mountainColor: '#4c6b7a',
    foliageColor: '#2d6a32',
    foliageAltColor: '#4d9142',
    cityTint: '#cbd5e1',
    fogColor: '#bfe0fa',
    sunColor: '#fffbeb',
    sunIntensity: 2.25,
    hemiSky: '#93c5fd',
    hemiGround: '#3d5e37',
    hasTrees: true,
    hasCity: true,
    hasWater: false,
    hasDesert: false,
    hasSpaceport: false,
    showStars: 0,
  },
  // 2. Advanced City Boulevard
  orbital_station: {
    groundColor: '#64748b',
    groundAccent: '#475569',
    mountainColor: '#64748b',
    foliageColor: '#3f7f44',
    foliageAltColor: '#60a557',
    cityTint: '#e2e8f0',
    fogColor: '#dbeafe',
    sunColor: '#fef3c7',
    sunIntensity: 2.2,
    hemiSky: '#bfdbfe',
    hemiGround: '#475569',
    hasTrees: true,
    hasCity: true,
    hasWater: false,
    hasDesert: false,
    hasSpaceport: false,
    showStars: 0,
  },
  // 3. Mountain Transit Route
  quantum_facility: {
    groundColor: '#6b705c',
    groundAccent: '#4f5446',
    mountainColor: '#5c6b73',
    foliageColor: '#1f5132',
    foliageAltColor: '#2f6d46',
    cityTint: '#94a3b8',
    fogColor: '#cfe8f7',
    sunColor: '#ffffff',
    sunIntensity: 2.35,
    hemiSky: '#bae6fd',
    hemiGround: '#52525b',
    hasTrees: true,
    hasCity: false,
    hasWater: false,
    hasDesert: false,
    hasSpaceport: false,
    showStars: 0,
  },
  // 4. Coastal Futuristic Highway
  cyber_planet: {
    groundColor: '#dfc699',
    groundAccent: '#c4a97c',
    mountainColor: '#6e8c9e',
    foliageColor: '#3a8440',
    foliageAltColor: '#549e4f',
    cityTint: '#f1f5f9',
    fogColor: '#bae6fd',
    sunColor: '#fffdf2',
    sunIntensity: 2.4,
    hemiSky: '#7dd3fc',
    hemiGround: '#c4a97c',
    hasTrees: true,
    hasCity: true,
    hasWater: true,
    hasDesert: false,
    hasSpaceport: false,
    showStars: 0,
  },
  // 5. Desert Research Facility
  galaxy_highway: {
    groundColor: '#c9935b',
    groundAccent: '#a87442',
    mountainColor: '#9c5a3c',
    foliageColor: '#5d7a3a',
    foliageAltColor: '#768f48',
    cityTint: '#e7e5e4',
    fogColor: '#f6d699',
    sunColor: '#ffedd5',
    sunIntensity: 2.5,
    hemiSky: '#93c5fd',
    hemiGround: '#b47844',
    hasTrees: false,
    hasCity: true,
    hasWater: false,
    hasDesert: true,
    hasSpaceport: false,
    showStars: 0,
  },
  // 6. Forest-Edge Settlement
  lunar_colony: {
    groundColor: '#356632',
    groundAccent: '#294f26',
    mountainColor: '#486058',
    foliageColor: '#1e572b',
    foliageAltColor: '#387d3f',
    cityTint: '#d6d3d1',
    fogColor: '#c7ebd4',
    sunColor: '#fefce8',
    sunIntensity: 2.15,
    hemiSky: '#93c5fd',
    hemiGround: '#2f522d',
    hasTrees: true,
    hasCity: false,
    hasWater: false,
    hasDesert: false,
    hasSpaceport: false,
    showStars: 0,
  },
  // 7. Futuristic Industrial City
  ai_metropolis: {
    groundColor: '#4b5563',
    groundAccent: '#374151',
    mountainColor: '#475569',
    foliageColor: '#3f6212',
    foliageAltColor: '#4d7c0f',
    cityTint: '#94a3b8',
    fogColor: '#fbd3ad',
    sunColor: '#fed7aa',
    sunIntensity: 2.0,
    hemiSky: '#94a3b8',
    hemiGround: '#3f3f46',
    hasTrees: false,
    hasCity: true,
    hasWater: false,
    hasDesert: false,
    hasSpaceport: true,
    showStars: 0.12,
  },
  // 8. Highland Spaceport
  void_dimension: {
    groundColor: '#3b4252',
    groundAccent: '#2b303c',
    mountainColor: '#2e3440',
    foliageColor: '#264653',
    foliageAltColor: '#2a9d8f',
    cityTint: '#cbd5e1',
    fogColor: '#c08457',
    sunColor: '#fdba74',
    sunIntensity: 1.95,
    hemiSky: '#6366f1',
    hemiGround: '#334155',
    hasTrees: false,
    hasCity: true,
    hasWater: false,
    hasDesert: false,
    hasSpaceport: true,
    showStars: 0.72,
  },
};

interface SceneryCluster {
  group: THREE.Group;
  treeGroup: THREE.Group;
  desertGroup: THREE.Group;
  cityGroup: THREE.Group;
  lampPost: THREE.Group;
  z: number;
}

export class Environment3D {
  public readonly root = new THREE.Group();
  public readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.Fog;

  private readonly skyMat: THREE.ShaderMaterial;
  private readonly roadTex: THREE.CanvasTexture;
  private readonly roadMat: THREE.MeshStandardMaterial;
  private readonly groundTex: THREE.CanvasTexture;
  private readonly groundMat: THREE.MeshStandardMaterial;
  private readonly mountainMat: THREE.MeshStandardMaterial;
  private readonly foliageMat: THREE.MeshStandardMaterial;
  private readonly foliageAltMat: THREE.MeshStandardMaterial;
  private readonly buildingMat: THREE.MeshStandardMaterial;
  private readonly glassMat: THREE.MeshPhysicalMaterial;
  private readonly waterMesh: THREE.Mesh;

  private readonly planetGroup: THREE.Group;
  private readonly planetMesh: THREE.Mesh;
  private readonly planetRing: THREE.Mesh;
  private readonly clouds: THREE.Group[] = [];
  private readonly arches: THREE.Group[] = [];
  private readonly clusters: SceneryCluster[] = [];

  private currentEnvIdx = 0;

  // Color scratch buffers for smooth transitions
  private curSkyTop = new THREE.Color(ENVIRONMENTS[0].skyTop);
  private curSkyMid = new THREE.Color(ENVIRONMENTS[0].skyMid);
  private curSkyBot = new THREE.Color(ENVIRONMENTS[0].skyBottom);
  private curFog = new THREE.Color(BIOME_PALETTES.neon_megacity.fogColor);
  private curGround = new THREE.Color(BIOME_PALETTES.neon_megacity.groundColor);
  private curMountain = new THREE.Color(BIOME_PALETTES.neon_megacity.mountainColor);
  private curFoliage = new THREE.Color(BIOME_PALETTES.neon_megacity.foliageColor);
  private curCity = new THREE.Color(BIOME_PALETTES.neon_megacity.cityTint);
  private curSun = new THREE.Color(BIOME_PALETTES.neon_megacity.sunColor);

  constructor(scene: THREE.Scene, maxAnisotropy: number, highQuality: boolean) {
    const startEnv = ENVIRONMENTS[0];
    const startPal = BIOME_PALETTES[startEnv.id];

    this.fog = new THREE.Fog(startPal.fogColor, 58, 178);
    scene.fog = this.fog;
    scene.background = new THREE.Color(startEnv.skyMid);

    // 1. Lighting Setup (Real outdoor sunlight + hemisphere sky/ground bounce + subtle rim)
    this.hemiLight = new THREE.HemisphereLight(startPal.hemiSky, startPal.hemiGround, 0.92);
    this.root.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(startPal.sunColor, startPal.sunIntensity);
    this.sunLight.position.set(18, 28, 14);
    this.sunLight.castShadow = highQuality;
    this.sunLight.shadow.mapSize.set(highQuality ? 1024 : 512, highQuality ? 1024 : 512);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    this.sunLight.shadow.camera.left = -16;
    this.sunLight.shadow.camera.right = 16;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -28;
    this.sunLight.shadow.bias = -0.0006;
    this.root.add(this.sunLight);
    this.root.add(this.sunLight.target);
    this.sunLight.target.position.set(0, 0, -14);

    this.rimLight = new THREE.DirectionalLight('#bae6fd', 0.45);
    this.rimLight.position.set(-16, 12, -24);
    this.root.add(this.rimLight);

    // 2. Real Sky Dome Shader (Blue sky, golden horizon, optional subtle stars on spaceport)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: this.curSkyTop.clone() },
        uMid: { value: this.curSkyMid.clone() },
        uBottom: { value: this.curSkyBot.clone() },
        uSunDir: { value: new THREE.Vector3(0.32, 0.36, -0.87).normalize() },
        uSunColor: { value: new THREE.Color('#fffbeb') },
        uStarAlpha: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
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
        varying vec3 vWorldDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          float h = clamp(vWorldDir.y, -0.1, 1.0);
          vec3 col = mix(uBottom, uMid, smoothstep(-0.02, 0.28, h));
          col = mix(col, uTop, smoothstep(0.24, 0.85, h));

          // Warm atmospheric sun glow & crisp solar disc
          float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
          col += uSunColor * pow(sunDot, 12.0) * 0.32;
          col += vec3(1.0, 0.98, 0.9) * smoothstep(0.9965, 0.9992, sunDot) * 1.4;

          if (uStarAlpha > 0.01 && h > 0.12) {
            float s = hash(floor(vWorldDir * 240.0));
            if (s > 0.995) {
              col += vec3(0.95, 0.98, 1.0) * uStarAlpha * smoothstep(0.12, 0.45, h);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 24, 16), this.skyMat);
    this.root.add(skyDome);

    // 3. Natural Puffy 3D Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      metalness: 0.0,
    });
    for (let i = 0; i < 14; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(3.2 + (p % 2) * 1.4, 10, 8),
          cloudMat
        );
        puff.scale.set(1.5, 0.65, 1.1);
        puff.position.set((p - (puffs - 1) / 2) * 3.4, (p % 2) * 0.8, (p % 2) * 1.2);
        cg.add(puff);
      }
      cg.position.set(
        ((i % 7) - 3) * 26 + (i % 2) * 7,
        28 + (i % 4) * 5.5,
        -60 - i * 11
      );
      this.clouds.push(cg);
      this.root.add(cg);
    }

    // 4. Subtle Distant Planet visible cleanly in spaceport/twilight sectors
    this.planetGroup = new THREE.Group();
    this.planetGroup.position.set(-46, 46, -155);
    this.planetMesh = new THREE.Mesh(
      new THREE.SphereGeometry(12, 20, 16),
      new THREE.MeshStandardMaterial({
        color: '#6366f1',
        roughness: 0.82,
        metalness: 0.05,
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

    // 5. Distant Horizon Mountain Silhouettes
    this.mountainMat = new THREE.MeshStandardMaterial({
      color: startPal.mountainColor,
      roughness: 0.94,
      metalness: 0.02,
      flatShading: true,
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.85,
      flatShading: true,
    });
    for (let i = 0; i < 18; i++) {
      const mx = -165 + i * 19.5 + (i % 2) * 4;
      if (Math.abs(mx) < 11) continue; // Keep road vista open
      const h = 24 + ((i * 17) % 28);
      const r = 16 + ((i * 11) % 12);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), this.mountainMat);
      peak.position.set(mx, h * 0.42 - 2, -162 - (i % 3) * 12);
      this.root.add(peak);

      if (h > 35) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.34, 6), snowMat);
        cap.position.set(mx, h * 0.77 - 2, peak.position.z);
        this.root.add(cap);
      }
    }

    // 6. Wide Natural Ground Terrain & Coastal Water Strip
    this.groundTex = createTerrainGroundTexture(startPal.groundColor, startPal.groundAccent, maxAnisotropy);
    this.groundMat = new THREE.MeshStandardMaterial({
      map: this.groundTex,
      color: startPal.groundColor,
      roughness: 0.94,
      metalness: 0.02,
    });
    const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(340, 260), this.groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.set(0, -0.14, -95);
    groundPlane.receiveShadow = true;
    this.root.add(groundPlane);

    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(145, 260),
      new THREE.MeshPhysicalMaterial({
        color: '#0284c7',
        roughness: 0.14,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    );
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(78, -0.09, -95);
    this.waterMesh.visible = false;
    this.root.add(this.waterMesh);

    // 7. Physical 3-Lane Road Surface & Side Curbs
    this.roadTex = createRoadSurfaceTexture(
      startEnv.laneBaseColor,
      startEnv.laneLineColor,
      '#64748b',
      maxAnisotropy
    );
    this.roadTex.repeat.set(1, 24);
    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 240), this.roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, -95);
    roadMesh.receiveShadow = true;
    this.root.add(roadMesh);

    const curbMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.72,
      metalness: 0.18,
    });
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 240), curbMat);
      curb.position.set(side * 4.02, 0.06, -95);
      curb.receiveShadow = true;
      curb.castShadow = true;
      this.root.add(curb);
    }

    // 8. Pooled Highway Transit Arches (3 arches spacing 56m apart)
    const archMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.35,
      metalness: 0.78,
    });
    const archAccentMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    for (let i = 0; i < 3; i++) {
      const arch = new THREE.Group();
      for (const sx of [-4.6, 4.6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.2, 0.55), archMat);
        leg.position.set(sx, 3.1, 0);
        leg.castShadow = true;
        arch.add(leg);
      }
      const span = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.52, 0.7), archMat);
      span.position.set(0, 6.1, 0);
      span.castShadow = true;
      const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 0.74), archAccentMat);
      lightStrip.position.set(0, 5.9, 0);
      arch.add(span, lightStrip);
      arch.position.z = -38 - i * 56;
      this.arches.push(arch);
      this.root.add(arch);
    }

    // 9. Pooled Roadside Natural & Futuristic Scenery Clusters
    this.foliageMat = new THREE.MeshStandardMaterial({
      color: startPal.foliageColor,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    });
    this.foliageAltMat = new THREE.MeshStandardMaterial({
      color: startPal.foliageAltColor,
      roughness: 0.86,
      metalness: 0.02,
      flatShading: true,
    });
    this.buildingMat = new THREE.MeshStandardMaterial({
      color: startPal.cityTint,
      roughness: 0.4,
      metalness: 0.32,
    });
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: '#0ea5e9',
      roughness: 0.12,
      metalness: 0.65,
      clearcoat: 1.0,
    });

    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
    const rockMat = new THREE.MeshStandardMaterial({
      color: '#a1623b',
      roughness: 0.94,
      flatShading: true,
    });

    const clusterCount = 14;
    for (let i = 0; i < clusterCount; i++) {
      const zPos = -180 + i * 14.5;
      const side = i % 2 === 0 ? -1 : 1;

      const group = new THREE.Group();
      group.position.set(0, 0, zPos);

      // A) Natural Trees Group (Left & Right forest/valley margins)
      const treeGroup = new THREE.Group();
      for (const s of [-1, 1]) {
        const baseX = s * (7.8 + ((i * 5) % 9));
        // Pine or rounded tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 8), trunkMat);
        trunk.position.set(baseX, 1.0, (i % 3) - 1);
        trunk.castShadow = true;
        treeGroup.add(trunk);

        if ((i + (s > 0 ? 1 : 0)) % 2 === 0) {
          const cone1 = new THREE.Mesh(
            new THREE.ConeGeometry(1.7, 3.4, 7),
            s < 0 ? this.foliageMat : this.foliageAltMat
          );
          cone1.position.set(baseX, 3.1, trunk.position.z);
          cone1.castShadow = true;
          const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.4, 7), this.foliageAltMat);
          cone2.position.set(baseX, 4.6, trunk.position.z);
          cone2.castShadow = true;
          treeGroup.add(cone1, cone2);
        } else {
          const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65, 0), this.foliageAltMat);
          crown.position.set(baseX, 3.2, trunk.position.z);
          crown.castShadow = true;
          treeGroup.add(crown);
        }
      }
      group.add(treeGroup);

      // B) Desert Mesas, Rocks & Cacti Group
      const desertGroup = new THREE.Group();
      for (const s of [-1, 1]) {
        const rx = s * (9.5 + (i % 4) * 3.5);
        const mesa = new THREE.Mesh(
          new THREE.CylinderGeometry(1.8 + (i % 3), 3.4 + (i % 3), 4.5 + (i % 4) * 2, 7),
          rockMat
        );
        mesa.position.set(rx, 2.0, 0);
        mesa.castShadow = true;
        desertGroup.add(mesa);

        if (i % 2 === 0) {
          const cactus = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.6, 5, 8), this.foliageMat);
          cactus.position.set(s * 6.5, 1.0, 2.2);
          desertGroup.add(cactus);
        }
      }
      desertGroup.visible = false;
      group.add(desertGroup);

      // C) Futuristic Glass Skyscrapers / Research Domes / Spaceport Towers
      const cityGroup = new THREE.Group();
      for (const s of [-1, 1]) {
        const bx = s * (16 + ((i * 7) % 10));
        const bh = 12 + ((i * 11 + (s > 0 ? 5 : 0)) % 18);
        const bw = 4.2 + (i % 3) * 1.4;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), this.buildingMat);
        tower.position.set(bx, bh / 2 - 0.1, 0);
        tower.castShadow = true;
        tower.receiveShadow = true;
        cityGroup.add(tower);

        const glassBand = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, bh * 0.72, bw * 0.5), this.glassMat);
        glassBand.position.set(bx, bh * 0.52, 0);
        cityGroup.add(glassBand);
      }
      group.add(cityGroup);

      // D) Road Shoulder Streetlight (alternating sides)
      const lampPost = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8), archMat);
      pole.position.set(side * 4.55, 2.3, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.12), archMat);
      arm.position.set(side * 4.0, 4.55, 0);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.08, 0.2),
        new THREE.MeshBasicMaterial({ color: '#fef9c3' })
      );
      bulb.position.set(side * 3.5, 4.48, 0);
      lampPost.add(pole, arm, bulb);
      group.add(lampPost);

      this.clusters.push({
        group,
        treeGroup,
        desertGroup,
        cityGroup,
        lampPost,
        z: zPos,
      });
      this.root.add(group);
    }

    scene.add(this.root);
  }

  public update(dt: number, metersPerSec: number, distanceM: number, envIndex: number, elapsed: number) {
    if (envIndex !== this.currentEnvIdx) {
      this.currentEnvIdx = envIndex;
    }

    const env = ENVIRONMENTS[envIndex] || ENVIRONMENTS[0];
    const pal = BIOME_PALETTES[env.id] || BIOME_PALETTES.neon_megacity;

    // 1. Smooth Biome Palette & Atmospheric Lerp
    const blend = 1 - Math.exp(-1.6 * dt);
    this.curSkyTop.lerp(new THREE.Color(env.skyTop), blend);
    this.curSkyMid.lerp(new THREE.Color(env.skyMid), blend);
    this.curSkyBot.lerp(new THREE.Color(env.skyBottom), blend);
    this.curFog.lerp(new THREE.Color(pal.fogColor), blend);
    this.curGround.lerp(new THREE.Color(pal.groundColor), blend);
    this.curMountain.lerp(new THREE.Color(pal.mountainColor), blend);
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

    this.fog.color.copy(this.curFog);
    this.groundMat.color.copy(this.curGround);
    this.mountainMat.color.copy(this.curMountain);
    this.foliageMat.color.copy(this.curFoliage);
    this.foliageAltMat.color.lerp(new THREE.Color(pal.foliageAltColor), blend);
    this.buildingMat.color.copy(this.curCity);
    this.sunLight.color.copy(this.curSun);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, pal.sunIntensity, blend);
    this.hemiLight.color.lerp(new THREE.Color(pal.hemiSky), blend);
    this.hemiLight.groundColor.lerp(new THREE.Color(pal.hemiGround), blend);

    // Distant ringed planet appears smoothly on Spaceport/Twilight worlds
    const planetMat = this.planetMesh.material as THREE.MeshStandardMaterial;
    const ringMat = this.planetRing.material as THREE.MeshBasicMaterial;
    const targetPlanetOpacity = pal.showStars > 0.25 ? 0.92 : 0.0;
    planetMat.opacity = THREE.MathUtils.lerp(planetMat.opacity, targetPlanetOpacity, blend);
    ringMat.opacity = THREE.MathUtils.lerp(ringMat.opacity, targetPlanetOpacity * 0.65, blend);
    this.planetGroup.visible = planetMat.opacity > 0.02;

    this.waterMesh.visible = pal.hasWater;
    if (pal.hasWater) {
      this.waterMesh.position.y = -0.09 + Math.sin(elapsed * 2.1) * 0.02;
    }

    // 2. Scroll Road & Ground Textures at exact physical speed
    this.roadTex.offset.y = (distanceM / 10) % 1;
    this.groundTex.offset.y = (distanceM / 7.5) % 1;

    // 3. Scroll Transit Arches & Scenery Clusters toward +Z
    const stepZ = metersPerSec * dt;
    for (const arch of this.arches) {
      arch.position.z += stepZ;
      if (arch.position.z > 14) {
        arch.position.z -= 168;
      }
    }

    const spanClusters = 14 * 14.5;
    for (const c of this.clusters) {
      c.z += stepZ;
      if (c.z > 20) {
        c.z -= spanClusters;
      }
      c.group.position.z = c.z;
      c.treeGroup.visible = pal.hasTrees && !(pal.hasWater && c.z % 2 > 0);
      c.desertGroup.visible = pal.hasDesert;
      c.cityGroup.visible = pal.hasCity;
    }

    // 4. Drift Clouds gently across the sky
    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i];
      cloud.position.x += (0.8 + (i % 3) * 0.35) * dt;
      if (cloud.position.x > 110) cloud.position.x = -110;
    }
  }
}
