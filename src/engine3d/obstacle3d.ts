import * as THREE from 'three';
import { ObstacleDef } from '../types/game';
import {
  createCorrugatedMetalTexture,
  createHazardStripeTexture,
  createTechCrateTextures,
} from './threeUtils';

let sharedHazardTex: THREE.CanvasTexture | null = null;
function getHazardTex() {
  if (!sharedHazardTex) {
    sharedHazardTex = createHazardStripeTexture('#facc15', '#111827');
    sharedHazardTex.userData.shared = true;
  }
  return sharedHazardTex;
}

let sharedOrangeCrateMaps: ReturnType<typeof createTechCrateTextures> | null = null;
function getOrangeCrateMaps() {
  if (!sharedOrangeCrateMaps) {
    sharedOrangeCrateMaps = createTechCrateTextures('#ea580c', '#38bdf8');
    sharedOrangeCrateMaps.map.userData.shared = true;
    sharedOrangeCrateMaps.emissiveMap.userData.shared = true;
    sharedOrangeCrateMaps.bumpMap.userData.shared = true;
  }
  return sharedOrangeCrateMaps;
}

let sharedBlueCrateMaps: ReturnType<typeof createTechCrateTextures> | null = null;
function getBlueCrateMaps() {
  if (!sharedBlueCrateMaps) {
    sharedBlueCrateMaps = createTechCrateTextures('#1d4ed8', '#38bdf8');
    sharedBlueCrateMaps.map.userData.shared = true;
    sharedBlueCrateMaps.emissiveMap.userData.shared = true;
    sharedBlueCrateMaps.bumpMap.userData.shared = true;
  }
  return sharedBlueCrateMaps;
}

/**
 * Creates a streamlined aerodynamic bullet-nose cab geometry for futuristic trains and shuttles.
 */
function createStreamlinedCabGeometry(width: number, height: number, noseLen: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.08);
  s.lineTo(noseLen, 0.08);
  s.quadraticCurveTo(noseLen * 0.92, height * 0.45, noseLen * 0.42, height * 0.84);
  s.quadraticCurveTo(noseLen * 0.16, height, 0, height);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  // Rotate so X becomes +Z forward nose
  geo.rotateY(-Math.PI / 2);
  geo.translate(width / 2, 0, 0);
  return geo;
}

/**
 * Helper to build a detailed Ref-1-style armored tech cargo crate mesh of given dimensions.
 */
function buildArmoredCrateBox(
  w: number,
  h: number,
  d: number,
  variant: 'orange' | 'blue'
): THREE.Group {
  const g = new THREE.Group();
  const maps = variant === 'orange' ? getOrangeCrateMaps() : getBlueCrateMaps();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: maps.map,
    emissiveMap: maps.emissiveMap,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: variant === 'blue' ? 0.85 : 0.72,
    bumpMap: maps.bumpMap,
    bumpScale: 0.032,
    roughness: 0.34,
    metalness: 0.56,
    clearcoat: 0.38,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.28,
    metalness: 0.85,
  });

  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  main.position.y = h / 2;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Corner structural steel bumper edges
  for (const sx of [-w * 0.48, w * 0.48]) {
    for (const sz of [-d * 0.48, d * 0.48]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.04, 0.11), trimMat);
      col.position.set(sx, h / 2, sz);
      col.castShadow = true;
      g.add(col);
    }
  }
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.09, d + 0.04), trimMat);
  topTrim.position.y = h - 0.04;
  g.add(topTrim);

  return g;
}

/**
 * Builds high-detail multi-part 3D obstacle models for all obstacle definitions:
 * - Jumpable hazard-striped road barriers, armored cargo crates, concrete dividers
 * - Slidable high bridges, highway road sign gantries, overhead pipelines
 * - Large Climbable bullet-nose mag-trains, cargo haulers, sloped ramps, container platforms
 * - Full-lane armored tech crate stacks, glowing containment cells, blast bulkheads
 * - Moving streamlined shuttles, patrol cars, sweepers, and recon drones
 */
export function buildObstacle3D(def: ObstacleDef): THREE.Group {
  const group = new THREE.Group();
  const laneW = 2.15 * def.widthScale;
  const lenZ = def.lengthScale ?? 1.2;

  const mainMat = new THREE.MeshStandardMaterial({
    color: def.color,
    roughness: 0.38,
    metalness: 0.55,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.28,
    metalness: 0.82,
  });

  const darkRubberMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.85,
    metalness: 0.12,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.85,
    metalness: 0.06,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.25,
    metalness: 0.35,
    emissive: new THREE.Color(def.accentColor),
    emissiveIntensity: 0.55,
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    map: getHazardTex(),
    roughness: 0.42,
    metalness: 0.22,
  });

  // 1. LARGE CLIMBABLE OBJECTS (Streamlined Bullet Trains, Cargo Trucks, Ramps, Platforms)
  if (def.category === 'CLIMBABLE') {
    const topY = def.climbableTopY ?? 1.9;
    const isTrain =
      def.id === 'climbable_mag_train' || def.id === 'climbable_monorail_car';
    const isPlatform = def.id === 'climbable_platform_bridge';
    const isContainer = def.id === 'climbable_container_deck';
    const hasRamp = !!def.hasRamp;

    const bodyLen = hasRamp ? lenZ - 3.4 : lenZ;
    const bodyCenterZ = hasRamp ? -1.7 : 0; // Front facing player (+Z) has ramp!

    if (isPlatform) {
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(laneW, 0.24, bodyLen),
        steelMat
      );
      deck.position.set(0, topY - 0.12, bodyCenterZ);
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      const walkStrip = new THREE.Mesh(
        new THREE.BoxGeometry(laneW * 0.72, 0.035, bodyLen - 0.3),
        accentMat
      );
      walkStrip.position.set(0, topY + 0.015, bodyCenterZ);
      walkStrip.receiveShadow = true;
      group.add(walkStrip);

      const pillarZCount = 4;
      for (let i = 0; i < pillarZCount; i++) {
        const pz = bodyCenterZ - bodyLen * 0.42 + (i / (pillarZCount - 1)) * (bodyLen * 0.84);
        for (const sx of [-laneW * 0.42, laneW * 0.42]) {
          const leg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.085, 0.105, topY - 0.24, 10),
            steelMat
          );
          leg.position.set(sx, (topY - 0.24) / 2, pz);
          leg.castShadow = true;
          group.add(leg);
        }
      }
    } else if (isContainer) {
      const hullH = topY;
      const tex = createCorrugatedMetalTexture(def.color, def.accentColor);
      const contMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.48,
        metalness: 0.5,
      });
      const container = new THREE.Mesh(
        new THREE.BoxGeometry(laneW, hullH, bodyLen),
        contMat
      );
      container.position.set(0, hullH / 2, bodyCenterZ);
      container.castShadow = true;
      container.receiveShadow = true;
      group.add(container);

      const roofTrim = new THREE.Mesh(
        new THREE.BoxGeometry(laneW + 0.04, 0.09, bodyLen + 0.04),
        steelMat
      );
      roofTrim.position.set(0, topY - 0.045, bodyCenterZ);
      roofTrim.receiveShadow = true;
      group.add(roofTrim);

      for (const sx of [-laneW * 0.46, laneW * 0.46]) {
        const glowEdge = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.04, bodyLen * 0.96),
          accentMat
        );
        glowEdge.position.set(sx, topY + 0.01, bodyCenterZ);
        group.add(glowEdge);
      }
    } else {
      // Streamlined Bullet Trains & Futuristic Cargo Haulers
      const wheelClearance = 0.36;
      const hullH = topY - wheelClearance;
      const noseLen = hasRamp ? 0 : isTrain ? 1.85 : 1.05;
      const mainBodyLen = Math.max(4, bodyLen - noseLen);
      const mainBodyZ = bodyCenterZ - noseLen * 0.5;

      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(laneW * 0.94, 0.24, bodyLen * 0.98),
        steelMat
      );
      chassis.position.set(0, wheelClearance + 0.1, bodyCenterZ);
      chassis.castShadow = true;
      group.add(chassis);

      const bodyMat = isTrain
        ? new THREE.MeshPhysicalMaterial({
            color: '#e2e8f0',
            roughness: 0.2,
            metalness: 0.65,
            clearcoat: 0.85,
          })
        : mainMat;

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(laneW, hullH - 0.16, mainBodyLen),
        bodyMat
      );
      body.position.set(0, wheelClearance + 0.16 + (hullH - 0.16) / 2, mainBodyZ);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      // Flat walkable ribbed roof deck across topY
      const roofDeck = new THREE.Mesh(
        new THREE.BoxGeometry(laneW * 0.92, 0.06, mainBodyLen * 0.96),
        steelMat
      );
      roofDeck.position.set(0, topY - 0.03, mainBodyZ);
      roofDeck.receiveShadow = true;
      group.add(roofDeck);

      const centerStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.025, mainBodyLen * 0.9),
        accentMat
      );
      centerStripe.position.set(0, topY + 0.01, mainBodyZ);
      group.add(centerStripe);

      // Streamlined sloped nose cab facing approaching runner (+Z) when no ramp
      if (!hasRamp && noseLen > 0) {
        const cabGeo = createStreamlinedCabGeometry(laneW * 0.96, hullH - 0.16, noseLen);
        const cabMesh = new THREE.Mesh(cabGeo, bodyMat);
        cabMesh.position.set(0, wheelClearance + 0.16, mainBodyZ + mainBodyLen * 0.5 - 0.05);
        cabMesh.castShadow = true;
        cabMesh.receiveShadow = true;
        group.add(cabMesh);

        // Reflective dark aerodynamic cockpit windshield
        const windshield = new THREE.Mesh(
          new THREE.BoxGeometry(laneW * 0.78, 0.44, noseLen * 0.62),
          new THREE.MeshPhysicalMaterial({
            color: '#09152a',
            roughness: 0.08,
            metalness: 0.88,
            clearcoat: 1.0,
          })
        );
        windshield.rotation.x = 0.52;
        windshield.position.set(
          0,
          wheelClearance + hullH * 0.64,
          mainBodyZ + mainBodyLen * 0.5 + noseLen * 0.36
        );
        group.add(windshield);

        // Glowing amber/cyan headlights on front bumper nose
        const headlightMat = new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: new THREE.Color('#f59e0b'),
          emissiveIntensity: 1.5,
        });
        for (const sx of [-laneW * 0.32, laneW * 0.32]) {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.12), headlightMat);
          lamp.position.set(
            sx,
            wheelClearance + 0.34,
            mainBodyZ + mainBodyLen * 0.5 + noseLen * 0.88
          );
          group.add(lamp);
        }
      }

      // Recessed passenger windows + glowing cyan beltline on trains
      if (isTrain) {
        const winMat = new THREE.MeshPhysicalMaterial({
          color: '#0b1930',
          roughness: 0.1,
          metalness: 0.88,
          emissive: new THREE.Color('#0284c7'),
          emissiveIntensity: 0.25,
        });
        const belt = new THREE.Mesh(
          new THREE.BoxGeometry(laneW + 0.04, 0.09, mainBodyLen * 0.94),
          accentMat
        );
        belt.position.set(0, topY * 0.45, mainBodyZ);
        group.add(belt);

        const winCount = Math.max(3, Math.floor(mainBodyLen / 2.5));
        for (let i = 0; i < winCount; i++) {
          const wz = mainBodyZ - mainBodyLen * 0.4 + (i / (winCount - 1)) * (mainBodyLen * 0.8);
          const win = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.03, 0.44, 1.4), winMat);
          win.position.set(0, topY * 0.72, wz);
          group.add(win);
        }
      } else {
        const sideBand = new THREE.Mesh(
          new THREE.BoxGeometry(laneW + 0.03, 0.14, mainBodyLen * 0.9),
          accentMat
        );
        sideBand.position.set(0, topY * 0.56, mainBodyZ);
        group.add(sideBand);
      }

      // Wheels / Mag-rail bogies
      const axleCount = bodyLen > 14 ? 4 : 3;
      for (let i = 0; i < axleCount; i++) {
        const wz = bodyCenterZ - bodyLen * 0.38 + (i / (axleCount - 1)) * (bodyLen * 0.76);
        for (const sx of [-laneW * 0.44, laneW * 0.44]) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14),
            darkRubberMat
          );
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(sx, 0.36, wz);
          wheel.castShadow = true;
          group.add(wheel);
        }
      }
    }

    // Sloped front access ramp (+Z end facing approaching runner!)
    if (hasRamp) {
      const rampLen = 3.4;
      const rampShape = new THREE.Shape();
      rampShape.moveTo(0, 0);
      rampShape.lineTo(rampLen, 0);
      rampShape.lineTo(0, topY);
      rampShape.closePath();

      const rampGeo = new THREE.ExtrudeGeometry(rampShape, {
        depth: laneW * 0.94,
        bevelEnabled: false,
      });
      rampGeo.rotateY(-Math.PI / 2);
      rampGeo.translate(laneW * 0.47, 0, bodyCenterZ + bodyLen / 2);

      const rampMesh = new THREE.Mesh(rampGeo, steelMat);
      rampMesh.castShadow = true;
      rampMesh.receiveShadow = true;
      group.add(rampMesh);

      const diagLen = Math.hypot(rampLen, topY);
      const slopeAngle = Math.atan2(topY, rampLen);
      for (const sx of [-laneW * 0.42, laneW * 0.42]) {
        const guide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, diagLen), accentMat);
        guide.position.set(sx, topY * 0.5 + 0.04, bodyCenterZ + bodyLen / 2 + rampLen * 0.5);
        guide.rotation.x = slopeAngle;
        group.add(guide);
      }
    }

    return group;
  }

  // 2. JUMPABLE LOW OBSTACLES (Ref 1 Hazard Road Barrier & Armored Low Crates)
  if (def.category === 'LOW') {
    const h = def.heightScale * 2.1;
    if (def.id === 'cryo_crate_low') {
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(laneW, 0.14, 1.05), steelMat);
      pallet.position.y = 0.07;
      group.add(pallet);

      const c1 = buildArmoredCrateBox(0.88, h - 0.14, 0.88, 'orange');
      c1.position.set(-0.46, 0.14, 0);
      const c2 = buildArmoredCrateBox(0.82, (h - 0.14) * 0.88, 0.82, 'blue');
      c2.position.set(0.46, 0.14, 0);
      group.add(c1, c2);
    } else if (def.id === 'broken_platform_gap') {
      const s = new THREE.Shape();
      s.moveTo(-0.34, 0);
      s.lineTo(0.34, 0);
      s.lineTo(0.22, h * 0.35);
      s.lineTo(0.14, h);
      s.lineTo(-0.14, h);
      s.lineTo(-0.22, h * 0.35);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: laneW,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.02,
      });
      geo.rotateY(Math.PI / 2);
      geo.translate(-laneW / 2, 0, 0);
      const barrier = new THREE.Mesh(geo, concreteMat);
      barrier.castShadow = true;
      barrier.receiveShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.88, 0.14, 0.31), hazardMat);
      stripe.position.y = h - 0.14;
      group.add(barrier, stripe);
    } else if (def.id === 'pulse_mine_row') {
      for (const sx of [-0.6, 0, 0.6]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, h, 16), mainMat);
        drum.position.set(sx, h / 2, 0);
        drum.castShadow = true;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.292, 0.292, 0.22, 16), hazardMat);
        band.position.set(sx, h * 0.56, 0);
        group.add(drum, band);
      }
    } else if (def.id === 'plasma_spike_strip') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(laneW, 0.1, 0.45), steelMat);
      base.position.y = 0.05;
      group.add(base);
      for (const sx of [-0.68, -0.22, 0.22, 0.68]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, h, 12), steelMat);
        post.position.set(sx, h / 2, 0);
        post.castShadow = true;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.16, 12), accentMat);
        cap.position.set(sx, h - 0.1, 0);
        group.add(post, cap);
      }
    } else {
      // Signature Ref 1 Yellow/Black Hazard-Striped Road Construction Barrier!
      for (const sx of [-laneW * 0.39, laneW * 0.39]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.72), darkRubberMat);
        foot.position.set(sx, 0.05, 0);
        foot.castShadow = true;
        group.add(foot);

        // Angled A-frame steel legs
        for (const legZ of [-0.18, 0.18]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, h * 0.95, 0.1), steelMat);
          leg.position.set(sx, h * 0.45, legZ);
          leg.rotation.x = legZ > 0 ? -0.24 : 0.24;
          leg.castShadow = true;
          group.add(leg);
        }

        // Top glowing amber warning beacon
        const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 10), accentMat);
        beacon.position.set(sx, h + 0.04, 0);
        group.add(beacon);
      }

      // Main yellow-black diagonal hazard stripe board
      const board = new THREE.Mesh(new THREE.BoxGeometry(laneW, h * 0.48, 0.16), hazardMat);
      board.position.y = h * 0.68;
      board.castShadow = true;
      board.receiveShadow = true;
      group.add(board);

      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.06, 0.08, 0.2), steelMat);
      topFrame.position.y = h * 0.94;
      group.add(topFrame);
    }
    return group;
  }

  // 3. SLIDABLE HIGH OVERHEAD OBSTACLES (Bottom clearance >= 1.18m)
  if (def.category === 'HIGH') {
    const clearY = 1.18;
    const beamH = 0.95;
    const totalH = clearY + beamH;

    for (const sx of [-laneW * 0.46, laneW * 0.46]) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.32), hazardMat);
      boot.position.set(sx, 0.12, 0);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, totalH, 0.24), steelMat);
      pillar.position.set(sx, totalH / 2, 0);
      pillar.castShadow = true;
      group.add(boot, pillar);
    }

    if (def.id === 'plasma_conduit_pipe') {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, laneW + 0.15, 16), mainMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.y = clearY + 0.42;
      pipe.castShadow = true;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 16), accentMat);
      ring.rotation.z = Math.PI / 2;
      ring.position.y = clearY + 0.42;
      group.add(pipe, ring);
    } else {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.14, beamH, 0.46), mainMat);
      beam.position.y = clearY + beamH / 2;
      beam.castShadow = true;
      const hazardEdge = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.16, 0.18, 0.48), hazardMat);
      hazardEdge.position.y = clearY + 0.09;
      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.88, 0.08, 0.5), accentMat);
      neonBar.position.y = clearY + 0.24;
      group.add(beam, hazardEdge, neonBar);
    }
    return group;
  }

  // 4. MOVING OBSTACLES (Patrol Drones, Streamlined Shuttles, Cars, Rovers)
  if (def.category === 'MOVING') {
    if (def.id === 'security_drone_patrol') {
      const hoverY = 1.15;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, 0.34, 18), mainMat);
      disc.position.y = hoverY;
      disc.castShadow = true;
      const sensorRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 8, 22), accentMat);
      sensorRing.rotation.x = Math.PI / 2;
      sensorRing.position.y = hoverY + 0.05;
      group.add(disc, sensorRing);
      for (const sx of [-0.65, 0.65]) {
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14), steelMat);
        rotor.position.set(sx, hoverY + 0.24, 0);
        group.add(rotor);
      }
    } else if (def.id === 'hover_sweeper_bot') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.85, 0.68, 1.3), mainMat);
      body.position.y = 0.42;
      body.castShadow = true;
      const hazardFront = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.87, 0.18, 0.18), hazardMat);
      hazardFront.position.set(0, 0.55, 0.58);
      const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, laneW * 0.9, 14), accentMat);
      brush.rotation.z = Math.PI / 2;
      brush.position.set(0, 0.22, 0.58);
      group.add(body, hazardFront, brush);
    } else {
      const h = def.heightScale * 1.85;
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.96, h * 0.52, lenZ * 0.86), mainMat);
      chassis.position.set(0, 0.34 + h * 0.26, -lenZ * 0.07);
      chassis.castShadow = true;
      const noseGeo = createStreamlinedCabGeometry(laneW * 0.92, h * 0.58, lenZ * 0.28);
      const nose = new THREE.Mesh(noseGeo, mainMat);
      nose.position.set(0, 0.32, lenZ * 0.28);
      nose.castShadow = true;

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(laneW * 0.84, h * 0.38, lenZ * 0.58),
        new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.1, metalness: 0.88, clearcoat: 1 })
      );
      cabin.position.set(0, 0.34 + h * 0.68, -0.14);
      cabin.castShadow = true;
      group.add(chassis, nose, cabin);

      for (const sx of [-laneW * 0.34, laneW * 0.34]) {
        const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), accentMat);
        headlight.position.set(sx, 0.58, lenZ * 0.5);
        group.add(headlight);
      }
      for (const sz of [-lenZ * 0.32, lenZ * 0.26]) {
        for (const sx of [-laneW * 0.44, laneW * 0.44]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14), darkRubberMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(sx, 0.32, sz);
          group.add(wheel);
        }
      }
    }
    return group;
  }

  // 5. FULL_LANE & SPECIAL BLOCKING OBSTACLES (Matches Ref 1 Orange & Glowing Blue Tech Crates!)
  const fullH = Math.max(2.35, def.heightScale * 2.1);
  if (def.id === 'orbital_fuel_tank') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.8, fullH, 20), mainMat);
    tank.position.y = fullH / 2;
    tank.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.81, 0.28, 20), accentMat);
    band.position.y = fullH * 0.55;
    const hazRing = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.81, 0.22, 20), hazardMat);
    hazRing.position.y = 0.25;
    group.add(tank, band, hazRing);
  } else if (def.id === 'robotic_cargo_stack') {
    const bot = buildArmoredCrateBox(laneW, fullH * 0.52, Math.max(1.4, lenZ * 0.65), 'orange');
    const top = buildArmoredCrateBox(laneW * 0.92, fullH * 0.48, Math.max(1.3, lenZ * 0.58), 'blue');
    top.position.y = fullH * 0.52;
    group.add(bot, top);
  } else if (def.id === 'high_energy_wall' || def.id === 'shielded_bulkhead') {
    const variant = def.id === 'high_energy_wall' ? 'blue' : 'orange';
    const crateStack = buildArmoredCrateBox(laneW, fullH, Math.max(1.35, lenZ), variant);
    group.add(crateStack);
  } else {
    // Power Relay Tower / Security Laser Checkpoint / High-Voltage / Cryo Vent
    const coreBox = buildArmoredCrateBox(laneW * 0.92, fullH, Math.max(1.25, lenZ * 0.85), 'blue');
    group.add(coreBox);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.08, 0.16, Math.max(1.3, lenZ * 0.9)), accentMat);
    bar.position.y = fullH * 0.82;
    group.add(bar);
  }

  return group;
}
