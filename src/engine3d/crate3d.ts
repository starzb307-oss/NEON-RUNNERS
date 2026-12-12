import * as THREE from 'three';
import { CrateDef } from '../types/game';

export interface CrateRig3D {
  root: THREE.Group;
  lidPivot: THREE.Group;
  lockLeft: THREE.Mesh;
  lockRight: THREE.Mesh;
  coreGlow: THREE.Mesh;
  lightBeam: THREE.Mesh;
}

/**
 * Builds a realistic multi-part 3D crate with metallic framing, mechanical locking
 * latches, rear hinges, an articulated pivoting lid, and internal energy reveal beam.
 */
export function buildCrate3D(def: CrateDef): CrateRig3D {
  const root = new THREE.Group();

  const isGold = def.id === 'legendary_galaxy';
  const isEvent = def.id === 'special_event';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: def.primaryColor,
    roughness: isGold ? 0.25 : 0.42,
    metalness: isGold ? 0.82 : 0.62,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: isGold ? '#f59e0b' : isEvent ? '#f43f5e' : '#1e293b',
    roughness: 0.24,
    metalness: 0.88,
  });

  const latchMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.22,
    metalness: 0.92,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: def.glowColor,
    emissive: new THREE.Color(def.glowColor),
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });

  // 1. Lower Armored Crate Body (centered at bottom Y=0)
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.88, 1.16), bodyMat);
  lowerBody.position.y = 0.44;
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  root.add(lowerBody);

  // Corner bumper columns
  for (const sx of [-0.72, 0.72]) {
    for (const sz of [-0.56, 0.56]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), frameMat);
      bumper.position.set(sx, 0.46, sz);
      bumper.castShadow = true;
      root.add(bumper);
    }
  }

  // Front recessed lock plate & glowing core emblem
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.5, 0.08), frameMat);
  frontPlate.position.set(0, 0.46, 0.58);
  root.add(frontPlate);

  const coreGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
  coreGlow.scale.set(1.2, 1.0, 0.45);
  coreGlow.position.set(0, 0.46, 0.62);
  root.add(coreGlow);

  // Side accent trim strips
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.92), glowMat);
    strip.position.set(side * 0.75, 0.46, 0);
    root.add(strip);
  }

  // 2. Articulated Hinged Lid (pivots along rear top edge y=0.88, z=-0.56)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.88, -0.56);
  root.add(lidPivot);

  const lidBase = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.26, 1.2), frameMat);
  lidBase.position.set(0, 0.13, 0.56);
  lidBase.castShadow = true;
  lidPivot.add(lidBase);

  const lidCap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.94), bodyMat);
  lidCap.position.set(0, 0.31, 0.56);
  lidCap.castShadow = true;
  lidPivot.add(lidCap);

  const lidCrest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.24), glowMat);
  lidCrest.position.set(0, 0.39, 0.56);
  lidPivot.add(lidCrest);

  // Rear metallic hinges
  for (const hx of [-0.45, 0.45]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10), latchMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(hx, 0.02, 0);
    lidPivot.add(hinge);
  }

  // 3. Mechanical Side Locking Clamps (retract outward/down during open sequence)
  const lockLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.26), latchMat);
  lockLeft.position.set(-0.78, 0.84, 0);
  lockLeft.castShadow = true;
  root.add(lockLeft);

  const lockRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.26), latchMat);
  lockRight.position.set(0.78, 0.84, 0);
  lockRight.castShadow = true;
  root.add(lockRight);

  // 4. Internal Volumetric Reward Reveal Beam (scales up when lid opens)
  const beamMat = new THREE.MeshBasicMaterial({
    color: def.glowColor,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const lightBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.36, 2.2, 20, 1, true), beamMat);
  lightBeam.position.set(0, 1.5, 0);
  root.add(lightBeam);

  return { root, lidPivot, lockLeft, lockRight, coreGlow, lightBeam };
}
