import * as THREE from 'three';
import { POWER_UP_MAP } from '../data/economy';
import { HoverboardDef, PowerUpType } from '../types/game';
import { CollectibleKind } from '../engine/obstacleRenderer';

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
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.04, 0);
  return geo;
}

/**
 * Builds a distinct multi-part 3D hoverboard model for any of the 20 hoverboards.
 * Forward nose points toward -Z; tail thrusters point toward +Z.
 */
export function buildHoverboard3D(def: HoverboardDef): THREE.Group {
  const v = def.visuals;
  const group = new THREE.Group();

  const isMetalDeck = def.rarity === 'legendary' || def.rarity === 'epic';
  const deckMat = new THREE.MeshPhysicalMaterial({
    color: v.deckColor,
    roughness: isMetalDeck ? 0.22 : 0.34,
    metalness: isMetalDeck ? 0.75 : 0.35,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: v.trimColor,
    roughness: 0.26,
    metalness: 0.84,
  });

  const gripMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.92,
    metalness: 0.05,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: v.glowColor,
    emissive: new THREE.Color(v.glowColor),
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.2,
  });

  const thrusterMat = new THREE.MeshStandardMaterial({
    color: v.thrusterColor,
    emissive: new THREE.Color(v.thrusterColor),
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });

  // 1. Custom shaped 3D deck body
  const deckGeo = createDeckShapeGeometry(def);
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // 2. Metallic perimeter accent rails
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.045, 1.05), trimMat);
    rail.position.set(side * (v.deckShape === 'wide_cruiser' ? 0.34 : 0.24), 0.018, 0.04);
    rail.castShadow = true;
    group.add(rail);
  }

  // 3. Textured grip footpads (front and rear stance positions)
  for (const zPos of [-0.28, 0.24]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.28), gripMat);
    pad.position.set(0, 0.062, zPos);
    pad.receiveShadow = true;
    group.add(pad);
  }

  // 4. Underside magnetic repulsor discs (2 discs under deck)
  for (const zPos of [-0.36, 0.34]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 16), trimMat);
    housing.position.set(0, -0.048, zPos);
    group.add(housing);

    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.02, 16), glowMat);
    coil.position.set(0, -0.066, zPos);
    group.add(coil);
  }

  // 5. Rear thruster pods + glowing exhaust nozzles
  const thrusterCount = def.rarity === 'legendary' || v.deckShape === 'split_tail' ? 2 : def.index % 2 === 0 ? 2 : 1;
  if (thrusterCount === 2) {
    for (const side of [-0.14, 0.14]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.24, 12), trimMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side, 0.025, 0.68);
      pod.castShadow = true;
      group.add(pod);

      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 12), thrusterMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(side, 0.025, 0.84);
      group.add(nozzle);
    }
  } else {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.26, 14), trimMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(0, 0.025, 0.72);
    pod.castShadow = true;
    group.add(pod);

    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 12), thrusterMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.025, 0.88);
    group.add(nozzle);
  }

  // 6. Optional aerodynamic side stabilizers & shape-specific details
  if (v.hasSideFins) {
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.34), trimMat);
      fin.position.set(side * 0.33, 0.035, 0.36);
      fin.rotation.z = side * 0.24;
      fin.rotation.y = side * -0.18;
      fin.castShadow = true;
      group.add(fin);
    }
  }

  if (v.hasHologramStrip) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 1.12), glowMat);
    strip.position.set(0, 0.068, -0.02);
    group.add(strip);
  }

  if (v.deckShape === 'ring_hover' || v.deckShape === 'chrono_arc') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 24), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.072, 0.02);
    group.add(ring);
  }

  if (def.rarity === 'legendary') {
    const noseFin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), trimMat);
    noseFin.rotation.x = -Math.PI / 2;
    noseFin.position.set(0, 0.045, -0.78);
    group.add(noseFin);
  }

  return group;
}

/**
 * Builds crisp 3D collectibles (coins, keys, tokens, letter cubes, power-up capsules).
 */
export function buildCollectible3D(
  kind: CollectibleKind,
  letter?: string,
  powerUpType?: PowerUpType
): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'coin') {
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.6,
      emissive: new THREE.Color('#78350f'),
      emissiveIntensity: 0.25,
    });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 20), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.castShadow = true;
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.11, 16),
      new THREE.MeshStandardMaterial({ color: '#fde047', metalness: 0.85, roughness: 0.22 })
    );
    inner.rotation.x = Math.PI / 2;
    group.add(rim, inner);
  } else if (kind === 'key') {
    const keyMat = new THREE.MeshPhysicalMaterial({
      color: '#0ea5e9',
      metalness: 0.88,
      roughness: 0.2,
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.45,
    });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 10, 18), keyMat);
    bow.position.y = 0.22;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.44, 10), keyMat);
    shaft.position.y = -0.1;
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.055), keyMat);
    tooth1.position.set(0.08, -0.22, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 0.055), keyMat);
    tooth2.position.set(0.06, -0.12, 0);
    group.add(bow, shaft, tooth1, tooth2);
  } else if (kind === 'token') {
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#c026d3',
      metalness: 0.35,
      roughness: 0.15,
      clearcoat: 1.0,
      emissive: new THREE.Color('#a21caf'),
      emissiveIntensity: 0.45,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalMat);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.03, 8, 22),
      new THREE.MeshStandardMaterial({ color: '#f0abfc', metalness: 0.85, roughness: 0.2 })
    );
    orbit.rotation.x = Math.PI / 3;
    group.add(core, orbit);
  } else if (kind === 'letter') {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#581c87';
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
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.45,
      emissive: new THREE.Color('#701a75'),
      emissiveIntensity: 0.35,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), mat);
    box.castShadow = true;
    group.add(box);
  } else {
    // Power-Up capsule with distinct accent ring
    const pu = powerUpType ? POWER_UP_MAP[powerUpType] : undefined;
    const accent = pu?.accentColor || '#22d3ee';
    const baseCol = pu?.color || '#0284c7';
    const shell = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.34, 8, 16),
      new THREE.MeshPhysicalMaterial({
        color: baseCol,
        roughness: 0.22,
        metalness: 0.65,
        clearcoat: 0.9,
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.04, 8, 22),
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: new THREE.Color(accent),
        emissiveIntensity: 0.85,
      })
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(shell, ring);
  }

  return group;
}
