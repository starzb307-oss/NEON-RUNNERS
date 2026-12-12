import * as THREE from 'three';
import { POWER_UP_MAP } from '../data/economy';
import { HoverboardDef, PowerUpType } from '../types/game';
import { CollectibleKind } from '../engine/obstacleRenderer';
import { createCoinEmblemTexture } from './threeUtils';

let sharedCoinMaps: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
function getCoinMaps() {
  if (!sharedCoinMaps) {
    sharedCoinMaps = createCoinEmblemTexture();
    sharedCoinMaps.map.userData.shared = true;
    sharedCoinMaps.bumpMap.userData.shared = true;
  }
  return sharedCoinMaps;
}

function createDeckShapeGeometry(def: HoverboardDef): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const shape = def.visuals.deckShape;

  if (shape === 'twin_prong') {
    s.moveTo(-0.22, -0.78);
    s.lineTo(-0.08, -0.45);
    s.lineTo(0.08, -0.45);
    s.lineTo(0.22, -0.78);
    s.lineTo(0.29, -0.25);
    s.lineTo(0.25, 0.45);
    s.lineTo(0.14, 0.72);
    s.lineTo(-0.14, 0.72);
    s.lineTo(-0.25, 0.45);
    s.lineTo(-0.29, -0.25);
  } else if (shape === 'wide_cruiser') {
    s.moveTo(0, -0.78);
    s.quadraticCurveTo(0.36, -0.64, 0.36, -0.1);
    s.lineTo(0.33, 0.55);
    s.quadraticCurveTo(0, 0.82, -0.33, 0.55);
    s.lineTo(-0.36, -0.1);
    s.quadraticCurveTo(-0.36, -0.64, 0, -0.78);
  } else if (shape === 'diamond_core') {
    s.moveTo(0, -0.86);
    s.lineTo(0.32, -0.15);
    s.lineTo(0.24, 0.62);
    s.lineTo(0, 0.8);
    s.lineTo(-0.24, 0.62);
    s.lineTo(-0.32, -0.15);
  } else if (shape === 'wing_delta') {
    s.moveTo(0, -0.84);
    s.lineTo(0.24, -0.22);
    s.lineTo(0.46, 0.38);
    s.lineTo(0.18, 0.62);
    s.lineTo(-0.18, 0.62);
    s.lineTo(-0.46, 0.38);
    s.lineTo(-0.24, -0.22);
  } else if (shape === 'ring_hover') {
    s.moveTo(0, -0.8);
    s.bezierCurveTo(0.35, -0.6, 0.38, 0.25, 0.24, 0.68);
    s.lineTo(0, 0.76);
    s.lineTo(-0.24, 0.68);
    s.bezierCurveTo(-0.38, 0.25, -0.35, -0.6, 0, -0.8);
  } else if (shape === 'split_tail') {
    s.moveTo(0, -0.85);
    s.lineTo(0.27, -0.3);
    s.lineTo(0.25, 0.35);
    s.lineTo(0.31, 0.78);
    s.lineTo(0.11, 0.54);
    s.lineTo(-0.11, 0.54);
    s.lineTo(-0.31, 0.78);
    s.lineTo(-0.25, 0.35);
    s.lineTo(-0.27, -0.3);
  } else if (shape === 'chrono_arc') {
    s.moveTo(0, -0.84);
    s.quadraticCurveTo(0.38, -0.35, 0.28, 0.45);
    s.lineTo(0.16, 0.76);
    s.lineTo(-0.16, 0.76);
    s.lineTo(-0.28, 0.45);
    s.quadraticCurveTo(-0.38, -0.35, 0, -0.84);
  } else {
    // sleek_blade
    s.moveTo(0, -0.84);
    s.lineTo(0.25, -0.38);
    s.lineTo(0.23, 0.55);
    s.lineTo(0, 0.78);
    s.lineTo(-0.23, 0.55);
    s.lineTo(-0.25, -0.38);
  }
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.042, 0);
  return geo;
}

/**
 * Builds a high-detail sculpted 3D hoverboard model for any of the 20 hoverboards.
 * Forward nose points toward -Z; tail thrusters point toward +Z.
 */
export function buildHoverboard3D(def: HoverboardDef): THREE.Group {
  const v = def.visuals;
  const group = new THREE.Group();

  const isMetalDeck = def.rarity === 'legendary' || def.rarity === 'epic';
  const deckMat = new THREE.MeshPhysicalMaterial({
    color: v.deckColor,
    roughness: isMetalDeck ? 0.2 : 0.3,
    metalness: isMetalDeck ? 0.78 : 0.4,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: v.trimColor,
    roughness: 0.24,
    metalness: 0.86,
  });

  const darkCarbonMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.86,
    metalness: 0.15,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: v.glowColor,
    emissive: new THREE.Color(v.glowColor),
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.2,
  });

  const thrusterMat = new THREE.MeshStandardMaterial({
    color: v.thrusterColor,
    emissive: new THREE.Color(v.thrusterColor),
    emissiveIntensity: 1.3,
    roughness: 0.15,
  });

  // 1. Custom sculpted 3D deck body
  const deckGeo = createDeckShapeGeometry(def);
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // 2. Metallic perimeter chassis rails + glowing cyan/neon edge light conduits
  const railX = v.deckShape === 'wide_cruiser' ? 0.35 : 0.245;
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.048, 1.06), trimMat);
    rail.position.set(side * railX, 0.02, 0.04);
    rail.castShadow = true;
    group.add(rail);

    const edgeLight = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.02, 0.98), glowMat);
    edgeLight.position.set(side * (railX + 0.018), 0.022, 0.04);
    group.add(edgeLight);
  }

  // 3. Textured ergonomic grip footpads + raised center spine rib
  for (const zPos of [-0.28, 0.24]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.29), darkCarbonMat);
    pad.position.set(0, 0.064, zPos);
    pad.receiveShadow = true;
    group.add(pad);
  }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 1.16), trimMat);
  spine.position.set(0, 0.066, 0.0);
  group.add(spine);

  // 4. Underside magnetic repulsor discs + luminous plasma coils
  for (const zPos of [-0.36, 0.34]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.042, 18), trimMat);
    housing.position.set(0, -0.048, zPos);
    group.add(housing);

    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.022, 18), glowMat);
    coil.position.set(0, -0.066, zPos);
    group.add(coil);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.014, 8, 22), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.056, zPos);
    group.add(ring);
  }

  // 5. Rear sculpted intake cowls + thruster pods + glowing exhaust cones
  const thrusterCount =
    def.rarity === 'legendary' || v.deckShape === 'split_tail' ? 2 : def.index % 2 === 0 ? 2 : 1;
  if (thrusterCount === 2) {
    for (const side of [-0.145, 0.145]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.058, 0.26, 14), trimMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side, 0.026, 0.68);
      pod.castShadow = true;
      group.add(pod);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 16), glowMat);
      collar.position.set(side, 0.026, 0.8);
      group.add(collar);

      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.17, 12), thrusterMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(side, 0.026, 0.87);
      group.add(nozzle);
    }
  } else {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.078, 0.28, 14), trimMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(0, 0.026, 0.72);
    pod.castShadow = true;
    group.add(pod);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 18), glowMat);
    collar.position.set(0, 0.026, 0.85);
    group.add(collar);

    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.18, 12), thrusterMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.026, 0.92);
    group.add(nozzle);
  }

  // 6. Aerodynamic side stabilizers & signature deck inlays
  if (v.hasSideFins) {
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.024, 0.36), trimMat);
      fin.position.set(side * 0.34, 0.036, 0.36);
      fin.rotation.z = side * 0.24;
      fin.rotation.y = side * -0.18;
      fin.castShadow = true;
      group.add(fin);

      const finTip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.026, 0.34), glowMat);
      finTip.position.set(side * 0.42, 0.056, 0.36);
      finTip.rotation.z = side * 0.24;
      finTip.rotation.y = side * -0.18;
      group.add(finTip);
    }
  }

  if (v.hasHologramStrip) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 1.14), glowMat);
    strip.position.set(0, 0.074, -0.02);
    group.add(strip);
  }

  if (v.deckShape === 'ring_hover' || v.deckShape === 'chrono_arc') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 24), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.074, 0.02);
    group.add(ring);
  }

  if (def.rarity === 'legendary') {
    const noseFin = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.24, 6), trimMat);
    noseFin.rotation.x = -Math.PI / 2;
    noseFin.position.set(0, 0.046, -0.78);
    group.add(noseFin);
  }

  return group;
}

/**
 * Builds crisp commercial-grade 3D collectibles:
 * - Star-embossed beveled gold coins (matching Reference Image 1)
 * - Glowing cyan keys, faceted crystal energy tokens, letter cubes, and power-up capsules
 */
export function buildCollectible3D(
  kind: CollectibleKind,
  letter?: string,
  powerUpType?: PowerUpType
): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'coin') {
    const coinMaps = getCoinMaps();

    const rimMat = new THREE.MeshPhysicalMaterial({
      color: '#fbbf24',
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 0.75,
      emissive: new THREE.Color('#92400e'),
      emissiveIntensity: 0.28,
    });

    const faceMat = new THREE.MeshPhysicalMaterial({
      map: coinMaps.map,
      bumpMap: coinMaps.bumpMap,
      bumpScale: 0.032,
      metalness: 0.88,
      roughness: 0.18,
      clearcoat: 0.8,
      emissive: new THREE.Color('#78350f'),
      emissiveIntensity: 0.24,
    });

    // Multi-material cylinder: [0] = milled gold rim, [1] & [2] = raised Star Emblem caps
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.088, 24),
      [rimMat, faceMat, faceMat]
    );
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;

    // Raised beveled gold outer rim collar
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.028, 10, 24), rimMat);
    group.add(disc, rimRing);
  } else if (kind === 'key') {
    const keyMat = new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      metalness: 0.88,
      roughness: 0.18,
      clearcoat: 0.85,
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.55,
    });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 10, 20), keyMat);
    bow.position.y = 0.23;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.46, 12), keyMat);
    shaft.position.y = -0.1;
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.055), keyMat);
    tooth1.position.set(0.085, -0.23, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.055), keyMat);
    tooth2.position.set(0.065, -0.12, 0);
    group.add(bow, shaft, tooth1, tooth2);
  } else if (kind === 'token') {
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#d946ef',
      metalness: 0.4,
      roughness: 0.12,
      clearcoat: 1.0,
      emissive: new THREE.Color('#a21caf'),
      emissiveIntensity: 0.6,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), crystalMat);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.032, 8, 24),
      new THREE.MeshStandardMaterial({
        color: '#f5d0fe',
        metalness: 0.85,
        roughness: 0.2,
        emissive: new THREE.Color('#e879f9'),
        emissiveIntensity: 0.45,
      })
    );
    orbit.rotation.x = Math.PI / 3;
    group.add(core, orbit);
  } else if (kind === 'letter') {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 128, 128);
    bg.addColorStop(0, '#701a75');
    bg.addColorStop(1, '#3b0764');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 78px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter || 'N', 64, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.22,
      metalness: 0.48,
      clearcoat: 0.75,
      emissive: new THREE.Color('#86198f'),
      emissiveIntensity: 0.4,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), mat);
    box.castShadow = true;
    group.add(box);
  } else {
    // Power-Up capsule with distinct orbiting plasma halo
    const pu = powerUpType ? POWER_UP_MAP[powerUpType] : undefined;
    const accent = pu?.accentColor || '#22d3ee';
    const baseCol = pu?.color || '#0284c7';
    const shell = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.25, 0.36, 8, 18),
      new THREE.MeshPhysicalMaterial({
        color: baseCol,
        roughness: 0.18,
        metalness: 0.72,
        clearcoat: 0.95,
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.042, 8, 24),
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: new THREE.Color(accent),
        emissiveIntensity: 1.0,
      })
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(shell, ring);
  }

  return group;
}
