import * as THREE from 'three';
import { ObstacleDef } from '../types/game';
import { createCorrugatedMetalTexture, createWoodCrateTexture } from './threeUtils';

let sharedWoodTex: THREE.CanvasTexture | null = null;
function getWoodTex() {
  if (!sharedWoodTex) sharedWoodTex = createWoodCrateTexture();
  return sharedWoodTex;
}

/**
 * Builds realistic multi-part 3D obstacle models for all 32 obstacle definitions:
 * - Jumpable low barriers, wooden crates, concrete Jersey dividers, steel girders
 * - Slidable high bridges, highway road sign gantries, overhead pipelines
 * - Large Climbable transport trucks, mag-train carriages, sloped cargo ramps, container platforms
 * - Full-lane blast bulkheads, double container stacks, silos
 * - Moving patrol drones, shuttle vans, road sweepers, cargo rovers
 */
export function buildObstacle3D(def: ObstacleDef): THREE.Group {
  const group = new THREE.Group();
  const laneW = 2.15 * def.widthScale;
  const lenZ = def.lengthScale ?? 1.2;

  const mainMat = new THREE.MeshStandardMaterial({
    color: def.color,
    roughness: 0.48,
    metalness: 0.45,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.35,
    metalness: 0.78,
  });

  const darkRubberMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.88,
    metalness: 0.08,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.9,
    metalness: 0.04,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.32,
    metalness: 0.35,
    emissive: new THREE.Color(def.accentColor),
    emissiveIntensity: 0.28,
  });

  // 1. LARGE CLIMBABLE OBJECTS (Trains, Cargo Trucks, Ramps, Platforms)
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
      // Steel support legs + ribbed catwalk deck
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(laneW, 0.24, bodyLen),
        mainMat
      );
      deck.position.set(0, topY - 0.12, bodyCenterZ);
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      const walkStrip = new THREE.Mesh(
        new THREE.BoxGeometry(laneW * 0.72, 0.03, bodyLen - 0.3),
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
            new THREE.CylinderGeometry(0.08, 0.1, topY - 0.24, 10),
            steelMat
          );
          leg.position.set(sx, (topY - 0.24) / 2, pz);
          leg.castShadow = true;
          group.add(leg);
        }
      }
    } else {
      // Vehicles & Freight Containers
      const wheelClearance = isContainer ? 0.0 : 0.38;
      const hullH = topY - wheelClearance;

      if (isContainer) {
        const tex = createCorrugatedMetalTexture(def.color, def.accentColor);
        const contMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.55,
          metalness: 0.45,
        });
        const container = new THREE.Mesh(
          new THREE.BoxGeometry(laneW, hullH, bodyLen),
          contMat
        );
        container.position.set(0, hullH / 2, bodyCenterZ);
        container.castShadow = true;
        container.receiveShadow = true;
        group.add(container);

        // Corner casting frames
        const roofTrim = new THREE.Mesh(
          new THREE.BoxGeometry(laneW + 0.04, 0.08, bodyLen + 0.04),
          steelMat
        );
        roofTrim.position.set(0, topY - 0.04, bodyCenterZ);
        roofTrim.receiveShadow = true;
        group.add(roofTrim);
      } else {
        // Cargo Truck / Mag-Train / Supply Hauler chassis + wheels + roof
        const chassis = new THREE.Mesh(
          new THREE.BoxGeometry(laneW * 0.94, 0.24, bodyLen * 0.98),
          steelMat
        );
        chassis.position.set(0, wheelClearance + 0.12, bodyCenterZ);
        chassis.castShadow = true;
        group.add(chassis);

        const body = new THREE.Mesh(
          new THREE.BoxGeometry(laneW, hullH - 0.18, bodyLen),
          mainMat
        );
        body.position.set(0, wheelClearance + 0.18 + (hullH - 0.18) / 2, bodyCenterZ);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // Flat walkable roof panel with subtle traction ridges
        const roofDeck = new THREE.Mesh(
          new THREE.BoxGeometry(laneW * 0.92, 0.06, bodyLen * 0.96),
          steelMat
        );
        roofDeck.position.set(0, topY - 0.03, bodyCenterZ);
        roofDeck.receiveShadow = true;
        group.add(roofDeck);

        const centerStripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.02, bodyLen * 0.88),
          accentMat
        );
        centerStripe.position.set(0, topY + 0.01, bodyCenterZ);
        group.add(centerStripe);

        // Front aerodynamic cab & opaque tinted windshield (at +Z facing runner if no ramp)
        if (!hasRamp) {
          const cabGlass = new THREE.Mesh(
            new THREE.BoxGeometry(laneW * 0.8, 0.45, 0.12),
            new THREE.MeshPhysicalMaterial({
              color: '#0f172a',
              roughness: 0.1,
              metalness: 0.8,
              clearcoat: 1,
            })
          );
          cabGlass.position.set(0, topY * 0.68, bodyCenterZ + bodyLen / 2 + 0.02);
          group.add(cabGlass);

          // Headlights
          for (const sx of [-laneW * 0.34, laneW * 0.34]) {
            const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.06), accentMat);
            lamp.position.set(sx, wheelClearance + 0.35, bodyCenterZ + bodyLen / 2 + 0.03);
            group.add(lamp);
          }
        }

        // Side train windows or cargo panels
        if (isTrain) {
          const winMat = new THREE.MeshPhysicalMaterial({
            color: '#0f172a',
            roughness: 0.12,
            metalness: 0.85,
          });
          const winCount = Math.max(3, Math.floor(bodyLen / 2.6));
          for (let i = 0; i < winCount; i++) {
            const wz = bodyCenterZ - bodyLen * 0.4 + (i / (winCount - 1)) * (bodyLen * 0.8);
            const win = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.03, 0.42, 1.35), winMat);
            win.position.set(0, topY * 0.68, wz);
            group.add(win);
          }
        } else {
          // Side cargo stripe
          const sideBand = new THREE.Mesh(
            new THREE.BoxGeometry(laneW + 0.03, 0.16, bodyLen * 0.88),
            accentMat
          );
          sideBand.position.set(0, topY * 0.56, bodyCenterZ);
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
      // Rotate so X becomes Z pointing forward (+Z toward runner)
      rampGeo.rotateY(-Math.PI / 2);
      rampGeo.translate(laneW * 0.47, 0, bodyCenterZ + bodyLen / 2);

      const rampMesh = new THREE.Mesh(rampGeo, steelMat);
      rampMesh.castShadow = true;
      rampMesh.receiveShadow = true;
      group.add(rampMesh);

      // Ramp yellow chevron guidance rails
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

  // 2. JUMPABLE LOW OBSTACLES
  if (def.category === 'LOW') {
    const h = def.heightScale * 2.1; // ~0.8 - 1.05m tall
    if (def.id === 'cryo_crate_low') {
      const woodMat = new THREE.MeshStandardMaterial({
        map: getWoodTex(),
        roughness: 0.85,
        metalness: 0.05,
      });
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(laneW, 0.14, 1.05), woodMat);
      pallet.position.y = 0.07;
      const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, h - 0.14, 0.86), woodMat);
      crate1.position.set(-0.46, 0.14 + (h - 0.14) / 2, 0);
      crate1.castShadow = true;
      const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.82, (h - 0.14) * 0.85, 0.82), woodMat);
      crate2.position.set(0.46, 0.14 + ((h - 0.14) * 0.85) / 2, 0);
      crate2.castShadow = true;
      group.add(pallet, crate1, crate2);
    } else if (def.id === 'broken_platform_gap') {
      // Concrete Jersey barrier trapezoid profile
      const s = new THREE.Shape();
      s.moveTo(-0.34, 0);
      s.lineTo(0.34, 0);
      s.lineTo(0.22, h * 0.35);
      s.lineTo(0.14, h);
      s.lineTo(-0.14, h);
      s.lineTo(-0.22, h * 0.35);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: laneW, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
      geo.rotateY(Math.PI / 2);
      geo.translate(-laneW / 2, 0, 0);
      const barrier = new THREE.Mesh(geo, concreteMat);
      barrier.castShadow = true;
      barrier.receiveShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.85, 0.1, 0.32), accentMat);
      stripe.position.y = h - 0.12;
      group.add(barrier, stripe);
    } else if (def.id === 'pulse_mine_row') {
      for (const sx of [-0.6, 0, 0.6]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, h, 14), mainMat);
        drum.position.set(sx, h / 2, 0);
        drum.castShadow = true;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.14, 14), darkRubberMat);
        band.position.set(sx, h * 0.55, 0);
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
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 12), accentMat);
        cap.position.set(sx, h - 0.1, 0);
        group.add(post, cap);
      }
    } else {
      // Standard road construction barrier / fallen girder
      for (const sx of [-laneW * 0.38, laneW * 0.38]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.65), darkRubberMat);
        foot.position.set(sx, 0.07, 0);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, h, 0.14), steelMat);
        post.position.set(sx, h / 2, 0);
        post.castShadow = true;
        group.add(foot, post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(laneW, 0.28, 0.16), mainMat);
      rail.position.y = h - 0.18;
      rail.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.86, 0.12, 0.18), accentMat);
      stripe.position.y = h - 0.18;
      group.add(rail, stripe);
    }
    return group;
  }

  // 3. SLIDABLE HIGH OVERHEAD OBSTACLES (Bottom clearance >= 1.15m so compact roll slides cleanly under)
  if (def.category === 'HIGH') {
    const clearY = 1.18;
    const beamH = 0.95;
    const totalH = clearY + beamH;

    // Left & right support pillars
    for (const sx of [-laneW * 0.46, laneW * 0.46]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, totalH, 0.22), steelMat);
      pillar.position.set(sx, totalH / 2, 0);
      pillar.castShadow = true;
      group.add(pillar);
    }

    if (def.id === 'plasma_conduit_pipe') {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, laneW + 0.15, 16), mainMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.y = clearY + 0.42;
      pipe.castShadow = true;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 16), accentMat);
      ring.rotation.z = Math.PI / 2;
      ring.position.y = clearY + 0.42;
      group.add(pipe, ring);
    } else {
      // Overhead sign / gantry beam
      const beam = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.12, beamH, 0.45), mainMat);
      beam.position.y = clearY + beamH / 2;
      beam.castShadow = true;
      const warning = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.94, 0.16, 0.48), accentMat);
      warning.position.y = clearY + 0.1;
      group.add(beam, warning);
    }
    return group;
  }

  // 4. MOVING OBSTACLES (Drones, Shuttle Vans, Sweepers, Patrol Cars, Cargo Rovers)
  if (def.category === 'MOVING') {
    if (def.id === 'security_drone_patrol') {
      const hoverY = 1.15;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, 0.34, 16), mainMat);
      disc.position.y = hoverY;
      disc.castShadow = true;
      const sensorRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 8, 20), accentMat);
      sensorRing.rotation.x = Math.PI / 2;
      sensorRing.position.y = hoverY + 0.05;
      group.add(disc, sensorRing);
      for (const sx of [-0.65, 0.65]) {
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12), steelMat);
        rotor.position.set(sx, hoverY + 0.24, 0);
        group.add(rotor);
      }
    } else if (def.id === 'hover_sweeper_bot') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.85, 0.68, 1.3), mainMat);
      body.position.y = 0.42;
      body.castShadow = true;
      const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, laneW * 0.9, 14), accentMat);
      brush.rotation.z = Math.PI / 2;
      brush.position.set(0, 0.22, 0.58);
      group.add(body, brush);
    } else {
      // Speeding Shuttle Van / Patrol Car / Cargo Rover
      const h = def.heightScale * 1.85;
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.96, h * 0.55, lenZ), mainMat);
      chassis.position.y = 0.34 + h * 0.275;
      chassis.castShadow = true;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(laneW * 0.84, h * 0.4, lenZ * 0.62),
        new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.14, metalness: 0.82 })
      );
      cabin.position.set(0, 0.34 + h * 0.7, -0.1);
      cabin.castShadow = true;
      group.add(chassis, cabin);
      for (const sx of [-laneW * 0.34, laneW * 0.34]) {
        const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), accentMat);
        headlight.position.set(sx, 0.62, lenZ / 2 + 0.02);
        group.add(headlight);
      }
      for (const sz of [-lenZ * 0.32, lenZ * 0.32]) {
        for (const sx of [-laneW * 0.44, laneW * 0.44]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12), darkRubberMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(sx, 0.32, sz);
          group.add(wheel);
        }
      }
    }
    return group;
  }

  // 5. FULL_LANE & SPECIAL BLOCKING OBSTACLES
  const fullH = Math.max(2.35, def.heightScale * 2.1);
  if (def.id === 'orbital_fuel_tank') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.78, fullH, 18), mainMat);
    tank.position.y = fullH / 2;
    tank.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.26, 18), accentMat);
    band.position.y = fullH * 0.55;
    group.add(tank, band);
  } else if (def.id === 'robotic_cargo_stack') {
    const tex = createCorrugatedMetalTexture(def.color, def.accentColor);
    const contMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.45 });
    const bot = new THREE.Mesh(new THREE.BoxGeometry(laneW, fullH * 0.5, lenZ), contMat);
    bot.position.y = fullH * 0.25;
    bot.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.96, fullH * 0.5, lenZ * 0.92), steelMat);
    top.position.y = fullH * 0.75;
    top.castShadow = true;
    group.add(bot, top);
  } else {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(laneW, fullH, lenZ * 0.75), mainMat);
    wall.position.y = fullH / 2;
    wall.castShadow = true;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.08, 0.22, lenZ * 0.8), steelMat);
    frame.position.y = fullH - 0.11;
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.82, 0.14, lenZ * 0.82), accentMat);
    bar1.position.y = fullH * 0.45;
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(laneW * 0.82, 0.14, lenZ * 0.82), accentMat);
    bar2.position.y = fullH * 0.72;
    group.add(wall, frame, bar1, bar2);
  }

  return group;
}
