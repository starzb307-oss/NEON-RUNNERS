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
  coatLeftTail?: THREE.Mesh;
  coatRightTail?: THREE.Mesh;
  capeMesh?: THREE.Mesh;
  dronePet?: THREE.Group;
  boardMount: THREE.Group;
  runCyclePhase: number;
  rollAngle: number;
}

function makeTacticalSuitMat(color: string, roughness = 0.72, metalness = 0.14): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

function makeArmorPlateMat(color: string, roughness = 0.24, metalness = 0.68): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
  });
}

function makeCarbonMat(color = '#141a24'): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.58,
    metalness: 0.28,
  });
}

function makeGlowTrimMat(color: string, intensity = 1.4): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.25,
  });
}

/**
 * Builds a realistic athletic human-proportioned, 100% strictly faceless 3D futuristic runner
 * with layered armor plates, tactical carbon undersuit, split jacket coattails,
 * sleek cyan-core backpack, and glowing sole futuristic sneakers.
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

  // Realistic material palette: matte carbon undersuit + metallic clearcoat armor + electric cyan/accent trims
  const suitMat = makeTacticalSuitMat(v.primaryColor, isAi ? 0.45 : 0.74, isAi ? 0.35 : 0.12);
  const armorMat = makeArmorPlateMat(v.secondaryColor, 0.28, isSpace || isLegendary ? 0.75 : 0.42);
  const shellHighlightMat = makeArmorPlateMat('#cbd5e1', 0.32, 0.45);
  const carbonMat = makeCarbonMat('#131922');
  const accentGlowMat = makeGlowTrimMat(v.accentColor, isLegendary ? 0.95 : 0.78);
  const soleGlowMat = makeGlowTrimMat(v.trailColor || v.accentColor, 0.85);

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: v.visorColor,
    roughness: 0.1,
    metalness: 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: new THREE.Color(v.visorColor),
    emissiveIntensity: 0.25,
  });

  // Strictly smooth, opaque, featureless cranium/helmet shell
  const helmetShellMat = new THREE.MeshPhysicalMaterial({
    color: v.visorStyle === 'open_face' ? v.skinOrCoreColor : '#1f2937',
    roughness: v.visorStyle === 'open_face' ? 0.54 : 0.26,
    metalness: v.visorStyle === 'open_face' ? 0.05 : 0.65,
    clearcoat: v.visorStyle === 'open_face' ? 0.1 : 0.85,
  });

  // 1. Athletic Pelvis & Tactical Hip Armor (height 0.94m)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  bodyPivot.add(pelvis);

  const pelvisCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.135, 0.17, 16),
    carbonMat
  );
  pelvisCore.scale.set(1.12, 1, 0.82);
  pelvisCore.castShadow = true;
  pelvis.add(pelvisCore);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.162, 0.05, 16), armorMat);
  belt.scale.set(1.14, 1, 0.84);
  belt.position.y = 0.055;
  belt.castShadow = true;
  pelvis.add(belt);

  const beltGlow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.025), accentGlowMat);
  beltGlow.position.set(0, 0.055, 0.145);
  pelvis.add(beltGlow);

  // Split Flowing Futuristic Jacket Coattails (Ref 1 signature silhouette!)
  const makeCoatTail = (side: -1 | 1) => {
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(0.155, 0);
    tailShape.lineTo(0.21, -0.44);
    tailShape.lineTo(0.02, -0.38);
    tailShape.closePath();

    const geo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    });
    if (side < 0) geo.scale(-1, 1, 1);

    const mesh = new THREE.Mesh(geo, armorMat);
    mesh.position.set(side * 0.015, 0.04, 0.13);
    mesh.rotation.x = 0.24;
    mesh.rotation.y = side * -0.18;
    mesh.castShadow = true;

    const hemTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.036), accentGlowMat);
    hemTrim.position.set(side * 0.11, -0.4, 0.01);
    hemTrim.rotation.z = side * -0.18;
    mesh.add(hemTrim);
    return mesh;
  };

  const coatLeftTail = makeCoatTail(-1);
  const coatRightTail = makeCoatTail(1);
  pelvis.add(coatLeftTail, coatRightTail);

  // 2. Sculpted Athletic Spine & Layered Armored Jacket Chest
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  const waist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.152, 0.142, 0.21, 16),
    suitMat
  );
  waist.scale.set(1.12, 1, 0.8);
  waist.position.y = 0.1;
  waist.castShadow = true;
  spine.add(waist);

  // Lateral glowing ribs
  for (const side of [-1, 1]) {
    const ribStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.035), accentGlowMat);
    ribStrip.position.set(side * 0.165, 0.11, 0.04);
    spine.add(ribStrip);
  }

  const chest = new THREE.Group();
  chest.position.set(0, 0.21, 0);
  spine.add(chest);

  // V-tapered athletic chest core + layered armored jacket vest
  const chestCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.155, 0.31, 16),
    suitMat
  );
  chestCore.scale.set(1.16, 1, 0.8);
  chestCore.position.y = 0.148;
  chestCore.castShadow = true;
  chestCore.receiveShadow = true;
  chest.add(chestCore);

  // Layered protective armored vest panels (white/metallic + color contrast)
  const backArmor = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.24, 0.075), shellHighlightMat);
  backArmor.position.set(0, 0.165, 0.125);
  backArmor.castShadow = true;
  chest.add(backArmor);

  const frontArmor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.075), armorMat);
  frontArmor.position.set(0, 0.17, -0.125);
  frontArmor.castShadow = true;
  chest.add(frontArmor);

  // Sleek raised hood/collar cowl around neck (matches Ref 1 hooded collar!)
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.034, 10, 20),
    shellHighlightMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.31, 0.02);
  collar.castShadow = true;
  chest.add(collar);

  const backHood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.145, 0.09, 14, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
    shellHighlightMat
  );
  backHood.position.set(0, 0.33, 0.055);
  backHood.rotation.x = -0.35;
  chest.add(backHood);

  // 3. Sleek Integrated Armored Backpack & Illuminated Spine Telemetry Core (NO chunky boxes/giant hoops!)
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.16, 0.18);
  chest.add(packGroup);

  const packShell = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.24, 0.09), carbonMat);
  packShell.castShadow = true;
  packGroup.add(packShell);

  const packTrim = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.06, 0.095), armorMat);
  packTrim.position.y = 0.09;
  packGroup.add(packTrim);

  // Central glowing cyan spine core badge (Ref 1 back glowing square!)
  const coreFrame = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.025), shellHighlightMat);
  coreFrame.position.set(0, 0.01, 0.048);
  const coreLight = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.028), accentGlowMat);
  coreLight.position.set(0, 0.01, 0.054);
  packGroup.add(coreFrame, coreLight);

  if (v.accessory === 'jet_pack' || isSpace) {
    for (const side of [-0.068, 0.068]) {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.16, 10), armorMat);
      vent.position.set(side, -0.02, 0.035);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.03, 10), accentGlowMat);
      exhaust.position.set(side, -0.11, 0.035);
      packGroup.add(vent, exhaust);
    }
  }

  let capeMesh: THREE.Mesh | undefined;
  if (v.accessory === 'data_cape' || v.accessory === 'quantum_scarf') {
    const capeGeo = new THREE.PlaneGeometry(0.32, 0.54, 4, 6);
    capeGeo.translate(0, -0.27, 0);
    const capeMat = new THREE.MeshStandardMaterial({
      color: v.secondaryColor,
      roughness: 0.72,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.set(0, 0.28, 0.16);
    capeMesh.rotation.x = 0.22;
    chest.add(capeMesh);
  }

  if (v.accessory === 'wing_fins') {
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.022), armorMat);
      fin.position.set(side * 0.2, 0.2, 0.16);
      fin.rotation.set(0.18, side * -0.35, side * 0.3);
      chest.add(fin);
    }
  }

  if (v.accessory === 'reactor_ring' || v.hasEnergyAura) {
    // Sleek compact spine halo integrated neatly around backpack (NEVER an oversized floating ring!)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 22), accentGlowMat);
    ring.position.set(0, 0.01, 0.065);
    packGroup.add(ring);
  }

  let dronePet: THREE.Group | undefined;
  if (v.accessory === 'drone_pet') {
    dronePet = new THREE.Group();
    dronePet.position.set(0.38, 0.45, 0.06);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 1), armorMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.01, 8, 18), accentGlowMat);
    ring.rotation.x = Math.PI / 2;
    dronePet.add(core, ring);
    chest.add(dronePet);
  }

  // 4. Neck & Strictly Faceless Aerodynamic Helmet / Smooth Head Shell
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.08, 12), carbonMat);
  neck.position.set(0, 0.325, 0);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.45, 0);
  chest.add(headGroup);

  if (v.headgear === 'ai_cube') {
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.24, 0.22), helmetShellMat);
    headMesh.castShadow = true;
    headGroup.add(headMesh);
  } else {
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.124, 24, 18), helmetShellMat);
    headMesh.scale.set(0.94, 1.09, 1.04);
    headMesh.castShadow = true;
    headGroup.add(headMesh);
  }

  // Cyan aerodynamic helmet trim stripe running over crown -> nape (visible from behind like Ref 1!)
  const crownStripe = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.22), accentGlowMat);
  crownStripe.position.set(0, 0.122, 0.01);
  headGroup.add(crownStripe);

  // Headgear variations (hair, hood, helmets — ZERO facial features)
  if (v.headgear === 'hair_spiky') {
    const hairMat = makeTacticalSuitMat(v.secondaryColor, 0.58, 0.18);
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.128, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      hairMat
    );
    crown.position.y = 0.015;
    crown.rotation.x = 0.22;
    headGroup.add(crown);
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.095, 8), hairMat);
      spike.position.set((i - 2) * 0.038, 0.12, -0.015 + Math.abs(i - 2) * 0.02);
      spike.rotation.x = -0.35;
      spike.rotation.z = -(i - 2) * 0.16;
      headGroup.add(spike);
    }
  } else if (v.headgear === 'hair_sleek') {
    const hairMat = makeTacticalSuitMat(v.secondaryColor, 0.48, 0.22);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.129, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.66),
      hairMat
    );
    cap.position.set(0, 0.012, 0.018);
    cap.rotation.x = 0.35;
    headGroup.add(cap);
  } else if (v.headgear === 'hood') {
    const hoodShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.78),
      shellHighlightMat
    );
    hoodShell.rotation.x = 0.38;
    hoodShell.castShadow = true;
    headGroup.add(hoodShell);
  } else if (v.headgear === 'exo_helmet' || v.headgear === 'pilot_helm') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.136, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.72),
      armorMat
    );
    shell.rotation.x = 0.18;
    shell.castShadow = true;
    headGroup.add(shell);
  } else if (v.headgear === 'antenna_crest') {
    for (const side of [-1, 1]) {
      const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 10), armorMat);
      earPod.rotation.z = Math.PI / 2;
      earPod.position.set(side * 0.122, 0.01, 0);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.12, 8), shellHighlightMat);
      ant.position.set(side * 0.122, 0.09, 0.01);
      ant.rotation.z = -side * 0.18;
      headGroup.add(earPod, ant);
    }
  } else if (v.headgear === 'halo_ring') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.011, 10, 24), accentGlowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.175;
    headGroup.add(halo);
  } else if (v.headgear === 'cyber_horns') {
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.13, 10), armorMat);
      horn.position.set(side * 0.095, 0.12, -0.02);
      horn.rotation.z = -side * 0.42;
      horn.rotation.x = -0.25;
      headGroup.add(horn);
    }
  } else if (v.headgear === 'cosmic_crown') {
    const crownMat = makeArmorPlateMat('#fbbf24', 0.2, 0.92);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.114, 0.044, 14), crownMat);
    band.position.y = 0.108;
    headGroup.add(band);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 6), crownMat);
      point.position.set(Math.sin(ang) * 0.108, 0.152, Math.cos(ang) * 0.108);
      headGroup.add(point);
    }
  }

  // Strictly Faceless Opaque Visor / Smooth Mask Plates (-Z forward)
  if (v.visorStyle === 'open_face') {
    // Sleek matte featureless brow accent only — zero eyes/mouth/nose
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.016, 0.02), accentGlowMat);
    brow.position.set(0, 0.05, -0.118);
    headGroup.add(brow);
  } else if (v.visorStyle === 'goggles') {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.056, 0.06), visorMat);
    shield.position.set(0, 0.015, -0.105);
    headGroup.add(shield);
  } else if (v.visorStyle === 'full_visor' || v.visorStyle === 'crown_visor') {
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 20, 14, -Math.PI * 0.85, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.45),
      visorMat
    );
    visor.position.z = -0.016;
    headGroup.add(visor);
  } else if (v.visorStyle === 'hologram_band' || v.visorStyle === 'void_slit') {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.128, 0.128, 0.04, 20, 1, false, Math.PI * 0.68, Math.PI * 0.64),
      visorMat
    );
    band.position.y = 0.012;
    headGroup.add(band);
  } else if (v.visorStyle === 'twin_optics') {
    const chevron = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.044, 0.038), visorMat);
    chevron.position.set(0, 0.015, -0.115);
    headGroup.add(chevron);
  } else if (v.visorStyle === 'mono_eye') {
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), visorMat);
    prism.scale.set(1.2, 0.85, 0.45);
    prism.position.set(0, 0.018, -0.12);
    headGroup.add(prism);
  } else {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.034, 0.034), visorMat);
    strip.position.set(0, 0.024, -0.115);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.072, 0.05), armorMat);
    guard.position.set(0, -0.045, -0.108);
    headGroup.add(strip, guard);
  }

  // 5. Detailed Articulated Arms with Sculpted Shoulder Pauldrons, Bracers & Gloves
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.26, 0.268, 0);
    chest.add(shoulder);

    // Sleek angled metallic pauldron (never a big round toy sphere!)
    const pauldron = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.095, 0.145),
      v.accessory === 'shoulder_pads' || isSpace || isLegendary ? armorMat : shellHighlightMat
    );
    pauldron.position.set(side * 0.012, 0.015, 0);
    pauldron.rotation.z = side * -0.22;
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.21, 6, 12), suitMat);
    upperArm.position.y = -0.135;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.265, 0);
    shoulder.add(elbow);

    const elbowGuard = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.068, 0.08), armorMat);
    elbowGuard.position.set(0, 0, 0.02);
    elbow.add(elbowGuard);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.19, 6, 12), carbonMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const bracer = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.14, 0.095), shellHighlightMat);
    bracer.position.set(0, -0.14, 0);
    bracer.castShadow = true;
    elbow.add(bracer);

    const wristGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.025, 10), accentGlowMat);
    wristGlow.position.y = -0.205;
    elbow.add(wristGlow);

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.088, 0.076), carbonMat);
    glove.position.y = -0.26;
    glove.castShadow = true;
    elbow.add(glove);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 6. Articulated Legs with Armored Shin Greaves & Glowing-Sole Futuristic Sneakers
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.04, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 6, 12), suitMat);
    thigh.position.y = -0.185;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    // Thigh armor plate & cyan side seam
    const thighGuard = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.22, 0.085), armorMat);
    thighGuard.position.set(side * 0.018, -0.18, -0.025);
    thighGuard.castShadow = true;
    hip.add(thighGuard);

    const legCyanStripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.25, 0.025), accentGlowMat);
    legCyanStripe.position.set(side * 0.068, -0.19, 0.01);
    hip.add(legCyanStripe);

    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    hip.add(knee);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.095, 0.075), shellHighlightMat);
    kneePad.position.set(0, 0, -0.052);
    kneePad.castShadow = true;
    knee.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.29, 6, 12), carbonMat);
    shin.position.y = -0.19;
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    // Sculpted white/metallic shin armor & calf guard
    const greave = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.24, 0.115), shellHighlightMat);
    greave.position.set(0, -0.18, -0.01);
    greave.castShadow = true;
    knee.add(greave);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.41, 0);
    knee.add(ankle);

    // High-Tech Futuristic Running Sneakers with Glowing Cyan Energy Tread Soles (visible from behind like Ref 1!)
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.085, 0.24), shellHighlightMat);
    shoeUpper.position.set(0, -0.02, -0.042);
    shoeUpper.castShadow = true;
    ankle.add(shoeUpper);

    const shoeQuarter = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.065, 0.12), armorMat);
    shoeQuarter.position.set(0, -0.015, 0.02);
    ankle.add(shoeQuarter);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.036, 0.255), soleGlowMat);
    shoeSole.position.set(0, -0.072, -0.042);
    shoeSole.castShadow = true;
    ankle.add(shoeSole);

    // Heel cyan thruster ring visible when foot lifts backward in running stride
    const heelLight = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.025), soleGlowMat);
    heelLight.position.set(0, -0.055, 0.086);
    ankle.add(heelLight);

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
    coatLeftTail,
    coatRightTail,
    capeMesh,
    dronePet,
    boardMount,
    runCyclePhase: 0,
    rollAngle: 0,
  };
}

/**
 * Animates the character rig smoothly across all 12 biomechanical states,
 * including dynamic coattail flutter and speed-synchronized leg strides.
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

  const speedMps = options?.runSpeedMps ?? 23;
  const laneVel = options?.laneVelocity ?? 0;

  let bodyPivotY = 0;
  let bodyPivotRotX = 0;
  let bodyPivotRotY = 0;
  let bodyPivotRotZ = THREE.MathUtils.clamp(-laneVel * 0.055, -0.35, 0.35);

  let pelvisY = 0.94;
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
    pelvisY = 0.94 + breathe * 0.012;
    spineRotX = 0.04 + breathe * 0.015;
    lShZ = 0.16;
    rShZ = -0.16;
    lElbX = -0.34;
    rElbX = -0.34;
    lHipX = -0.04;
    lKneeX = 0.08;
    rHipX = 0.04;
    rKneeX = 0.05;
  } else if (anim === 'run' || anim === 'fast_run' || anim === 'climb_run') {
    const isFast = anim === 'fast_run';
    const cycleRate = THREE.MathUtils.clamp(speedMps * 0.44, 7.6, 15.8) * (isFast ? 1.15 : 1);
    rig.runCyclePhase += dt * cycleRate;
    const p = rig.runCyclePhase;
    const s = Math.sin(p);
    const c = Math.cos(p);

    const strideAmp = isFast ? 1.08 : 0.94;
    pelvisY = 0.9 + Math.abs(c) * 0.08;
    pelvisRotY = s * 0.12;
    spineRotX = isFast ? 0.3 : 0.22;
    spineRotY = -s * 0.17;
    headRotX = -spineRotX * 0.6;

    lHipX = s * strideAmp;
    rHipX = -s * strideAmp;
    lKneeX = Math.max(0.14, -c * 1.2 + 0.54);
    rKneeX = Math.max(0.14, c * 1.2 + 0.54);
    lAnkleX = Math.sin(p - 0.8) * 0.35;
    rAnkleX = Math.sin(p + Math.PI - 0.8) * 0.35;

    lShX = -s * strideAmp * 0.92;
    rShX = s * strideAmp * 0.92;
    lElbX = -1.28 - Math.max(0, -s) * 0.35;
    rElbX = -1.28 - Math.max(0, s) * 0.35;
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
    pelvisY = 0.97;
    spineRotX = 0.14;
    lHipX = 1.05;
    lKneeX = 1.15;
    lAnkleX = -0.25;
    rHipX = -0.58;
    rKneeX = 0.78;
    rAnkleX = 0.45;
    lShX = 1.45;
    rShX = 0.95;
    lShZ = 0.32;
    rShZ = -0.32;
    lElbX = -0.55;
    rElbX = -0.75;
  } else if (anim === 'fall') {
    pelvisY = 0.95;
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
    rig.rollAngle += dt * 11.5;
    bodyPivotY = 0.44;
    bodyPivotRotX = -rig.rollAngle;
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
    const hoverFloat = Math.sin(elapsed * 5.2) * 0.03;
    bodyPivotY = 0.16 + hoverFloat;
    bodyPivotRotY = 0.72;
    bodyPivotRotZ = THREE.MathUtils.clamp(-laneVel * 0.075, -0.42, 0.42);
    pelvisY = 0.86;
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

  // Dynamic Jacket Coattail & Cape Motion
  const isMoving = anim === 'run' || anim === 'fast_run' || anim === 'climb_run' || anim === 'hoverboard';
  if (rig.coatLeftTail && rig.coatRightTail) {
    const baseTailX = isMoving ? 0.48 : 0.16;
    rig.coatLeftTail.rotation.x = damp(rig.coatLeftTail.rotation.x, baseTailX + Math.sin(elapsed * 13) * 0.12, 12);
    rig.coatRightTail.rotation.x = damp(rig.coatRightTail.rotation.x, baseTailX + Math.cos(elapsed * 13) * 0.12, 12);
  }
  if (rig.capeMesh) {
    const wave = isMoving ? 0.42 + Math.sin(elapsed * 12) * 0.14 : 0.14 + Math.sin(elapsed * 3) * 0.05;
    rig.capeMesh.rotation.x = damp(rig.capeMesh.rotation.x, wave, 10);
  }
  if (rig.dronePet) {
    rig.dronePet.position.y = 0.45 + Math.sin(elapsed * 4.5) * 0.06;
    rig.dronePet.rotation.y += dt * 2.2;
  }
}
