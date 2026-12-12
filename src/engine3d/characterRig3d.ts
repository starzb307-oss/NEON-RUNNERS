import * as THREE from 'three';
import { CharacterDef } from '../types/game';

export type CharacterAnimState3D =
  | 'idle'
  | 'run'
  | 'fast_run'
  | 'jump_prep'
  | 'jump'
  | 'fall'
  | 'land'
  | 'slide'
  | 'climb_run'
  | 'hoverboard'
  | 'collision'
  | 'gameover';

export interface CharacterRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  capeMesh?: THREE.Mesh;
  dronePet?: THREE.Group;
  boardMount: THREE.Group;
  runCyclePhase: number;
  rollAngle: number;
}

function makeClothMat(color: string, roughness = 0.7, metalness = 0.06): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

function makeArmorMat(color: string, roughness = 0.28, metalness = 0.82): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

function makeRubberMat(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    metalness: 0.04,
  });
}

function makeTechAccentMat(color: string, intensity = 0.45): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.4,
  });
}

/**
 * Builds a realistic human-proportioned, 100% strictly faceless 3D character rig.
 * ZERO eyes, eyebrows, noses, mouths, or transparent visors are ever created.
 */
export function buildCharacterRig3D(character: CharacterDef): CharacterRig3D {
  const v = character.visuals;
  const isSpace = character.group === 'space_specialists';
  const isAi = character.group === 'advanced_ai';
  const isLegendary = character.group === 'legendary';

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const boardMount = new THREE.Group();
  root.add(boardMount);

  // Materials with realistic roughness contrast
  const suitMat = makeClothMat(v.primaryColor, isAi ? 0.42 : 0.72, isAi ? 0.35 : 0.08);
  const jacketMat = makeClothMat(v.secondaryColor, 0.62, isSpace ? 0.22 : 0.12);
  const armorMat = makeArmorMat(v.secondaryColor, 0.26, 0.84);
  const darkTrimMat = makeRubberMat('#111827');
  const soleMat = makeRubberMat('#e2e8f0');
  const accentMat = makeTechAccentMat(v.accentColor, isLegendary ? 0.6 : 0.38);
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: v.visorColor,
    roughness: 0.14,
    metalness: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color(v.visorColor),
    emissiveIntensity: 0.22,
  });
  // Strictly smooth, featureless opaque shell for open_face characters
  const smoothHeadMat = new THREE.MeshStandardMaterial({
    color: v.visorStyle === 'open_face' ? v.skinOrCoreColor : v.primaryColor,
    roughness: v.visorStyle === 'open_face' ? 0.56 : 0.34,
    metalness: v.visorStyle === 'open_face' ? 0.04 : 0.45,
  });

  // 1. Pelvis / Hip block (height ~0.92m above ground)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  bodyPivot.add(pelvis);

  const pelvisMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.145, 0.17, 14),
    suitMat
  );
  pelvisMesh.scale.set(1.12, 1, 0.82);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvis.add(pelvisMesh);

  // Tactical belt + front buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.172, 0.055, 14), darkTrimMat);
  belt.scale.set(1.13, 1, 0.84);
  belt.position.y = 0.055;
  belt.castShadow = true;
  pelvis.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.03), accentMat);
  buckle.position.set(0, 0.055, -0.145);
  pelvis.add(buckle);

  // Side hip utility pouches
  for (const side of [-1, 1]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.095, 0.1), darkTrimMat);
    pouch.position.set(side * 0.195, 0.01, 0);
    pouch.castShadow = true;
    pelvis.add(pouch);
  }

  // 2. Spine & Chest / Futuristic Jacket + Exploration Gear
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  const abdomen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.148, 0.22, 14),
    suitMat
  );
  abdomen.scale.set(1.12, 1, 0.82);
  abdomen.position.y = 0.1;
  abdomen.castShadow = true;
  spine.add(abdomen);

  const chest = new THREE.Group();
  chest.position.set(0, 0.21, 0);
  spine.add(chest);

  // Sculpted torso / jacket upper shell
  const torsoWidth = isSpace ? 0.23 : 0.205;
  const chestCore = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoWidth, 0.165, 0.31, 14),
    jacketMat
  );
  chestCore.scale.set(1.16, 1, 0.82);
  chestCore.position.y = 0.145;
  chestCore.castShadow = true;
  chestCore.receiveShadow = true;
  chest.add(chestCore);

  // Jacket collar / EVA neck ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.03, 10, 18),
    isSpace ? armorMat : darkTrimMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.305, 0);
  collar.castShadow = true;
  chest.add(collar);

  // Chest armor harness plate & subtle tech core strip
  const chestPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.19, 0.06),
    isAi || isSpace || isLegendary ? armorMat : darkTrimMat
  );
  chestPlate.position.set(0, 0.165, -0.135);
  chestPlate.castShadow = true;
  chest.add(chestPlate);

  const chestEmblem = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.032, 0.025),
    accentMat
  );
  chestEmblem.position.set(0, 0.185, -0.16);
  chest.add(chestEmblem);

  // 3. Backpack / Accessories (mounted cleanly on chest back +Z)
  if (v.accessory === 'jet_pack' || isSpace || character.group === 'explorers') {
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.145, 0.175);
    chest.add(packGroup);

    const packShell = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), darkTrimMat);
    packShell.castShadow = true;
    packGroup.add(packShell);

    const packAccent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.03), accentMat);
    packAccent.position.set(0, 0.08, 0.06);
    packGroup.add(packAccent);

    for (const side of [-0.075, 0.075]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.24, 12), armorMat);
      pod.position.set(side, -0.02, 0.04);
      pod.castShadow = true;
      packGroup.add(pod);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.04, 10), accentMat);
      nozzle.position.set(side, -0.155, 0.04);
      packGroup.add(nozzle);
    }
  }

  let capeMesh: THREE.Mesh | undefined;
  if (v.accessory === 'data_cape' || v.accessory === 'quantum_scarf') {
    const capeGeo = new THREE.PlaneGeometry(0.34, 0.56, 4, 6);
    capeGeo.translate(0, -0.28, 0);
    const capeMat = new THREE.MeshStandardMaterial({
      color: v.secondaryColor,
      roughness: 0.78,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.set(0, 0.27, 0.15);
    capeMesh.rotation.x = 0.16;
    capeMesh.castShadow = true;
    chest.add(capeMesh);
  }

  if (v.accessory === 'wing_fins') {
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.028), armorMat);
      fin.position.set(side * 0.22, 0.2, 0.14);
      fin.rotation.set(0.2, side * -0.32, side * 0.35);
      fin.castShadow = true;
      chest.add(fin);
    }
  }

  if (v.accessory === 'reactor_ring' || v.hasEnergyAura) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 10, 24), accentMat);
    ring.position.set(0, 0.16, 0.18);
    chest.add(ring);
  }

  let dronePet: THREE.Group | undefined;
  if (v.accessory === 'drone_pet') {
    dronePet = new THREE.Group();
    dronePet.position.set(0.42, 0.48, 0.05);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 1), armorMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 18), accentMat);
    ring.rotation.x = Math.PI / 2;
    dronePet.add(core, ring);
    chest.add(dronePet);
  }

  // 4. Neck & Strictly Faceless Head Assembly
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.08, 12), smoothHeadMat);
  neck.position.set(0, 0.32, 0);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.455, 0);
  chest.add(headGroup);

  // Smooth, completely featureless human cranium / helmet shell
  if (v.headgear === 'ai_cube') {
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.25, 0.23), smoothHeadMat);
    headMesh.castShadow = true;
    headGroup.add(headMesh);
  } else {
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.128, 22, 18), smoothHeadMat);
    headMesh.scale.set(0.95, 1.08, 1.0);
    headMesh.castShadow = true;
    headGroup.add(headMesh);
  }

  // Headgear (hair, hood, helmet crest, horns, crown — NO facial features)
  if (v.headgear === 'hair_spiky') {
    const hairMat = makeClothMat(v.secondaryColor, 0.65, 0.1);
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    crown.position.y = 0.015;
    crown.rotation.x = 0.22;
    crown.castShadow = true;
    headGroup.add(crown);
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 8), hairMat);
      spike.position.set((i - 2) * 0.042, 0.125, -0.02 + Math.abs(i - 2) * 0.025);
      spike.rotation.x = -0.35;
      spike.rotation.z = -(i - 2) * 0.18;
      spike.castShadow = true;
      headGroup.add(spike);
    }
  } else if (v.headgear === 'hair_sleek') {
    const hairMat = makeClothMat(v.secondaryColor, 0.55, 0.12);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.134, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
      hairMat
    );
    cap.position.set(0, 0.015, 0.015);
    cap.rotation.x = 0.35;
    cap.castShadow = true;
    headGroup.add(cap);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 10), hairMat);
    tail.position.set(0, -0.01, 0.13);
    tail.rotation.x = 1.1;
    tail.castShadow = true;
    headGroup.add(tail);
  } else if (v.headgear === 'hood') {
    const hoodShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.78),
      jacketMat
    );
    hoodShell.rotation.x = 0.38;
    hoodShell.castShadow = true;
    headGroup.add(hoodShell);
  } else if (v.headgear === 'exo_helmet' || v.headgear === 'pilot_helm') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.7),
      armorMat
    );
    shell.rotation.x = 0.18;
    shell.castShadow = true;
    headGroup.add(shell);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.19), accentMat);
    crest.position.set(0, 0.135, 0.01);
    headGroup.add(crest);
  } else if (v.headgear === 'antenna_crest') {
    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.14, 8), armorMat);
      ant.position.set(side * 0.115, 0.11, 0);
      ant.rotation.z = -side * 0.25;
      headGroup.add(ant);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), accentMat);
      tip.position.set(side * 0.132, 0.175, 0);
      headGroup.add(tip);
    }
  } else if (v.headgear === 'halo_ring') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 10, 24), accentMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.185;
    headGroup.add(halo);
  } else if (v.headgear === 'cyber_horns') {
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.15, 10), armorMat);
      horn.position.set(side * 0.1, 0.125, -0.02);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = -0.25;
      headGroup.add(horn);
    }
  } else if (v.headgear === 'cosmic_crown') {
    const crownMat = makeArmorMat('#fbbf24', 0.2, 0.92);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.05, 14), crownMat);
    band.position.y = 0.11;
    headGroup.add(band);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), crownMat);
      point.position.set(Math.sin(ang) * 0.11, 0.16, Math.cos(ang) * 0.11);
      headGroup.add(point);
    }
  }

  // Strictly Faceless Visor / Smooth Mask Plates (ZERO eyes, ZERO pupils, ZERO mouth, ZERO nose)
  // Front faces -Z in Three.js running direction
  if (v.visorStyle === 'open_face') {
    // Completely blank, smooth, featureless human head silhouette with subtle forehead tech seam only
    const browBand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, 0.02), accentMat);
    browBand.position.set(0, 0.055, -0.118);
    headGroup.add(browBand);
  } else if (v.visorStyle === 'goggles') {
    // Continuous opaque wraparound tactical shield (zero individual eye holes)
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.062, 0.07), visorMat);
    shield.position.set(0, 0.015, -0.105);
    headGroup.add(shield);
  } else if (v.visorStyle === 'full_visor' || v.visorStyle === 'crown_visor') {
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 20, 14, -Math.PI * 0.85, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.45),
      visorMat
    );
    visor.position.z = -0.016;
    headGroup.add(visor);
  } else if (v.visorStyle === 'hologram_band' || v.visorStyle === 'void_slit') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.044, 20, 1, false, Math.PI * 0.68, Math.PI * 0.64), visorMat);
    band.position.y = 0.012;
    headGroup.add(band);
  } else if (v.visorStyle === 'twin_optics') {
    // Angular opaque geometric chevron visor plate (no eyes/circles)
    const chevron = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.048, 0.04), visorMat);
    chevron.position.set(0, 0.015, -0.116);
    headGroup.add(chevron);
  } else if (v.visorStyle === 'mono_eye') {
    // Abstract geometric diamond prism crest (no pupil or eye)
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), visorMat);
    prism.scale.set(1.2, 0.85, 0.45);
    prism.position.set(0, 0.018, -0.122);
    headGroup.add(prism);
  } else {
    // cyber_mask: smooth upper visor strip + armored respirator guard (featureless)
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.036, 0.036), visorMat);
    strip.position.set(0, 0.024, -0.116);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.055), armorMat);
    guard.position.set(0, -0.045, -0.11);
    headGroup.add(strip, guard);
  }

  // 5. Left & Right Articulated Arms (Upper Arm -> Elbow -> Forearm -> Gloved Hand)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (torsoWidth + 0.055), 0.265, 0);
    chest.add(shoulder);

    if (v.accessory === 'shoulder_pads' || isSpace || isLegendary) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), armorMat);
      pad.scale.set(1.05, 0.75, 1.1);
      pad.position.set(side * 0.015, 0.02, 0);
      pad.castShadow = true;
      shoulder.add(pad);
    }

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.21, 6, 12),
      jacketMat
    );
    upperArm.position.y = -0.13;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.042, 0.19, 6, 12),
      suitMat
    );
    forearm.position.y = -0.115;
    forearm.castShadow = true;
    elbow.add(forearm);

    const wristCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.044, 0.045, 10),
      accentMat
    );
    wristCuff.position.y = -0.195;
    elbow.add(wristCuff);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.09, 0.075), darkTrimMat);
    hand.position.y = -0.255;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 6. Left & Right Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Sneaker)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.04, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.28, 6, 12),
      suitMat
    );
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.39, 0);
    hip.add(knee);

    const kneePad = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.09, 0.06),
      armorMat
    );
    kneePad.position.set(0, 0, -0.055);
    kneePad.castShadow = true;
    knee.add(kneePad);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.29, 6, 12),
      suitMat
    );
    shin.position.y = -0.185;
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.4, 0);
    knee.add(ankle);

    // Layered Futuristic Sneaker (upper + tongue + rubber sole + heel accent)
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.08, 0.23), jacketMat);
    shoeUpper.position.set(0, -0.025, -0.04);
    shoeUpper.castShadow = true;
    ankle.add(shoeUpper);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.036, 0.245), soleMat);
    shoeSole.position.set(0, -0.072, -0.04);
    shoeSole.castShadow = true;
    ankle.add(shoeSole);

    const shoeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.08), accentMat);
    shoeTrim.position.set(0, -0.052, 0.045);
    ankle.add(shoeTrim);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    bodyPivot,
    pelvis,
    spine,
    chest,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    capeMesh,
    dronePet,
    boardMount,
    runCyclePhase: 0,
    rollAngle: 0,
  };
}

/**
 * Animates the character rig smoothly across all 12 biomechanical states.
 * Synchronizes stride speed directly to forward running speed so feet never skate.
 */
export function updateCharacterRigAnimation(
  rig: CharacterRig3D,
  anim: CharacterAnimState3D,
  dt: number,
  elapsed: number,
  options?: { runSpeedMps?: number; laneVelocity?: number; isPreview?: boolean }
) {
  const damp = (cur: number, target: number, lambda: number) =>
    THREE.MathUtils.damp(cur, target, lambda, dt);

  const speedMps = options?.runSpeedMps ?? 22;
  const laneVel = options?.laneVelocity ?? 0;

  // Target joint angles
  let bodyPivotY = 0;
  let bodyPivotRotX = 0;
  let bodyPivotRotY = 0;
  let bodyPivotRotZ = THREE.MathUtils.clamp(-laneVel * 0.055, -0.35, 0.35);

  let pelvisY = 0.92;
  let pelvisRotX = 0;
  let pelvisRotY = 0;
  let spineRotX = 0;
  let spineRotY = 0;
  let headRotX = 0;

  let lHipX = 0;
  let lKneeX = 0;
  let lAnkleX = 0;
  let rHipX = 0;
  let rKneeX = 0;
  let rAnkleX = 0;

  let lShX = 0;
  let lShZ = 0.14;
  let lElbX = -0.25;
  let rShX = 0;
  let rShZ = -0.14;
  let rElbX = -0.25;

  if (anim === 'idle') {
    const breathe = Math.sin(elapsed * 2.4);
    pelvisY = 0.92 + breathe * 0.012;
    spineRotX = 0.03 + breathe * 0.015;
    lShZ = 0.16;
    rShZ = -0.16;
    lElbX = -0.32;
    rElbX = -0.32;
    lHipX = -0.04;
    lKneeX = 0.08;
    rHipX = 0.04;
    rKneeX = 0.05;
  } else if (anim === 'run' || anim === 'fast_run' || anim === 'climb_run') {
    const isFast = anim === 'fast_run';
    // Stride frequency synchronized to physical speed (~2.65 strides/sec at 22m/s)
    const cycleRate = THREE.MathUtils.clamp(speedMps * 0.44, 7.2, 15.5) * (isFast ? 1.15 : 1);
    rig.runCyclePhase += dt * cycleRate;
    const p = rig.runCyclePhase;
    const s = Math.sin(p);
    const c = Math.cos(p);

    const strideAmp = isFast ? 1.05 : 0.92;
    pelvisY = 0.89 + Math.abs(c) * 0.075;
    pelvisRotY = s * 0.11;
    spineRotX = isFast ? 0.28 : 0.18;
    spineRotY = -s * 0.16;
    headRotX = -spineRotX * 0.55;

    // Legs: +hip.x swings leg forward (toward -Z), +knee.x bends lower leg backward
    lHipX = s * strideAmp;
    rHipX = -s * strideAmp;
    lKneeX = Math.max(0.12, -c * 1.18 + 0.52);
    rKneeX = Math.max(0.12, c * 1.18 + 0.52);
    lAnkleX = Math.sin(p - 0.8) * 0.35;
    rAnkleX = Math.sin(p + Math.PI - 0.8) * 0.35;

    // Opposite arms pump rhythmically with bent elbows
    lShX = -s * strideAmp * 0.92;
    rShX = s * strideAmp * 0.92;
    lElbX = -1.25 - Math.max(0, -s) * 0.35;
    rElbX = -1.25 - Math.max(0, s) * 0.35;
    lShZ = 0.18;
    rShZ = -0.18;
  } else if (anim === 'jump_prep') {
    pelvisY = 0.72;
    spineRotX = 0.35;
    lHipX = 0.75;
    lKneeX = 1.25;
    rHipX = 0.65;
    rKneeX = 1.15;
    lShX = -0.85;
    rShX = -0.85;
    lElbX = -0.45;
    rElbX = -0.45;
  } else if (anim === 'jump') {
    pelvisY = 0.96;
    spineRotX = 0.12;
    // Athletic split airborne jump pose: lead knee tucked, trailing leg angled back
    lHipX = 1.05;
    lKneeX = 1.12;
    lAnkleX = -0.25;
    rHipX = -0.58;
    rKneeX = 0.78;
    rAnkleX = 0.45;
    // Arms reach upward & forward
    lShX = 1.45;
    rShX = 0.95;
    lShZ = 0.32;
    rShZ = -0.32;
    lElbX = -0.55;
    rElbX = -0.75;
  } else if (anim === 'fall') {
    pelvisY = 0.94;
    spineRotX = 0.16;
    lHipX = 0.55;
    lKneeX = 0.62;
    rHipX = 0.25;
    rKneeX = 0.55;
    lShX = 0.95;
    rShX = 0.85;
    lShZ = 0.58;
    rShZ = -0.58;
    lElbX = -0.45;
    rElbX = -0.45;
  } else if (anim === 'land') {
    pelvisY = 0.7;
    spineRotX = 0.38;
    headRotX = -0.22;
    lHipX = 0.82;
    lKneeX = 1.38;
    lAnkleX = -0.45;
    rHipX = 0.72;
    rKneeX = 1.28;
    rAnkleX = -0.4;
    lShX = 0.45;
    rShX = 0.45;
    lShZ = 0.45;
    rShZ = -0.45;
    lElbX = -0.85;
    rElbX = -0.85;
  } else if (anim === 'slide') {
    // Compact protective rolling curl — keeps human silhouette & outfit intact!
    rig.rollAngle += dt * 11.5;
    bodyPivotY = 0.44;
    bodyPivotRotX = -rig.rollAngle; // Forward tuck roll along -Z
    pelvisY = 0.0;
    spineRotX = 0.85;
    headRotX = 0.45;
    lHipX = 1.55;
    lKneeX = 2.05;
    rHipX = 1.55;
    rKneeX = 2.05;
    lShX = 0.95;
    rShX = 0.95;
    lShZ = -0.15;
    rShZ = 0.15;
    lElbX = -1.65;
    rElbX = -1.65;
  } else if (anim === 'hoverboard') {
    // Natural sideways athletic board-riding stance with knees bent & balance arms
    const hoverFloat = Math.sin(elapsed * 5.2) * 0.03;
    bodyPivotY = 0.16 + hoverFloat;
    bodyPivotRotY = 0.68; // Ride sideways ~40 degrees
    bodyPivotRotZ = THREE.MathUtils.clamp(-laneVel * 0.075, -0.42, 0.42);
    pelvisY = 0.85;
    spineRotX = 0.12;
    lHipX = 0.42;
    lKneeX = 0.68;
    rHipX = -0.18;
    rKneeX = 0.45;
    lShX = 0.25;
    rShX = -0.15;
    lShZ = 0.72;
    rShZ = -0.78;
    lElbX = -0.48;
    rElbX = -0.48;
  } else if (anim === 'collision' || anim === 'gameover') {
    bodyPivotY = 0.08;
    bodyPivotRotX = 0.45;
    pelvisY = 0.78;
    spineRotX = -0.35;
    headRotX = -0.25;
    lHipX = -0.35;
    lKneeX = 0.55;
    rHipX = 0.28;
    rKneeX = 0.65;
    lShX = 1.1;
    rShX = 0.9;
    lShZ = 0.75;
    rShZ = -0.75;
  }

  if (anim !== 'slide') {
    rig.rollAngle = 0;
  }

  const rate = anim === 'slide' ? 22 : 16;

  rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, bodyPivotY, rate);
  rig.bodyPivot.rotation.x = anim === 'slide' ? bodyPivotRotX : damp(rig.bodyPivot.rotation.x, bodyPivotRotX, rate);
  rig.bodyPivot.rotation.y = damp(rig.bodyPivot.rotation.y, bodyPivotRotY, rate);
  rig.bodyPivot.rotation.z = damp(rig.bodyPivot.rotation.z, bodyPivotRotZ, rate);

  rig.pelvis.position.y = damp(rig.pelvis.position.y, pelvisY, rate);
  rig.pelvis.rotation.x = damp(rig.pelvis.rotation.x, pelvisRotX, rate);
  rig.pelvis.rotation.y = damp(rig.pelvis.rotation.y, pelvisRotY, rate);
  rig.spine.rotation.x = damp(rig.spine.rotation.x, spineRotX, rate);
  rig.spine.rotation.y = damp(rig.spine.rotation.y, spineRotY, rate);
  rig.headGroup.rotation.x = damp(rig.headGroup.rotation.x, headRotX, rate);

  rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, lHipX, rate);
  rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, lKneeX, rate);
  rig.leftAnkle.rotation.x = damp(rig.leftAnkle.rotation.x, lAnkleX, rate);

  rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, rHipX, rate);
  rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, rKneeX, rate);
  rig.rightAnkle.rotation.x = damp(rig.rightAnkle.rotation.x, rAnkleX, rate);

  rig.leftShoulder.rotation.x = damp(rig.leftShoulder.rotation.x, lShX, rate);
  rig.leftShoulder.rotation.z = damp(rig.leftShoulder.rotation.z, lShZ, rate);
  rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, lElbX, rate);

  rig.rightShoulder.rotation.x = damp(rig.rightShoulder.rotation.x, rShX, rate);
  rig.rightShoulder.rotation.z = damp(rig.rightShoulder.rotation.z, rShZ, rate);
  rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, rElbX, rate);

  // Secondary cloth & companion drone motion
  if (rig.capeMesh) {
    const wave = anim === 'run' || anim === 'fast_run' || anim === 'hoverboard' ? 0.35 + Math.sin(elapsed * 12) * 0.14 : 0.12 + Math.sin(elapsed * 3) * 0.05;
    rig.capeMesh.rotation.x = damp(rig.capeMesh.rotation.x, wave, 10);
  }
  if (rig.dronePet) {
    rig.dronePet.position.y = 0.48 + Math.sin(elapsed * 4.5) * 0.06;
    rig.dronePet.rotation.y += dt * 2.2;
  }
}
