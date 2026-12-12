import { CharacterDef, HoverboardDef } from '../types/game';

export type RunnerAnimState = 'idle' | 'run' | 'jump' | 'slide' | 'hoverboard' | 'fall' | 'gameover';

export function drawHoverboard2D(
  ctx: CanvasRenderingContext2D,
  board: HoverboardDef,
  cx: number,
  cy: number,
  scale: number,
  time: number,
  angle = 0
) {
  const v = board.visuals;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * 6) * 2.5;
  ctx.translate(0, bob);

  // Under-glow shadow
  ctx.save();
  ctx.fillStyle = v.glowColor;
  ctx.globalAlpha = 0.28 + Math.sin(time * 8) * 0.08;
  ctx.beginPath();
  ctx.ellipse(0, 12, 42, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Thruster plumes
  const flicker = 0.8 + Math.sin(time * 24) * 0.25;
  ctx.fillStyle = v.thrusterColor;
  ctx.beginPath();
  ctx.ellipse(-28, 3, 14 * flicker, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(28, 3, 14 * flicker, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Side fins
  if (v.hasSideFins) {
    ctx.fillStyle = v.trimColor;
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.lineTo(-38, -9);
    ctx.lineTo(-32, 3);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(22, -2);
    ctx.lineTo(38, -9);
    ctx.lineTo(32, 3);
    ctx.closePath();
    ctx.fill();
  }

  // Main deck shape
  ctx.fillStyle = v.deckColor;
  ctx.strokeStyle = v.trimColor;
  ctx.lineWidth = 2.4;

  ctx.beginPath();
  if (v.deckShape === 'twin_prong') {
    ctx.moveTo(-36, 0);
    ctx.lineTo(-20, -8);
    ctx.lineTo(24, -8);
    ctx.lineTo(38, -3);
    ctx.lineTo(30, 1);
    ctx.lineTo(38, 6);
    ctx.lineTo(22, 8);
    ctx.lineTo(-22, 8);
    ctx.closePath();
  } else if (v.deckShape === 'diamond_core') {
    ctx.moveTo(-38, 0);
    ctx.lineTo(-14, -9);
    ctx.lineTo(14, -9);
    ctx.lineTo(38, 0);
    ctx.lineTo(14, 9);
    ctx.lineTo(-14, 9);
    ctx.closePath();
  } else if (v.deckShape === 'wing_delta') {
    ctx.moveTo(-38, 2);
    ctx.lineTo(-10, -10);
    ctx.lineTo(36, -4);
    ctx.lineTo(30, 5);
    ctx.lineTo(-18, 9);
    ctx.closePath();
  } else if (v.deckShape === 'ring_hover') {
    ctx.ellipse(0, 0, 36, 9, 0, 0, Math.PI * 2);
  } else if (v.deckShape === 'wide_cruiser') {
    ctx.roundRect(-36, -8, 72, 16, 8);
  } else if (v.deckShape === 'chrono_arc') {
    ctx.moveTo(-38, 3);
    ctx.quadraticCurveTo(0, -14, 38, 3);
    ctx.quadraticCurveTo(0, 12, -38, 3);
    ctx.closePath();
  } else {
    // sleek_blade / split_tail
    ctx.moveTo(-38, 0);
    ctx.quadraticCurveTo(-18, -9, 18, -7);
    ctx.lineTo(39, 0);
    ctx.lineTo(18, 7);
    ctx.quadraticCurveTo(-18, 9, -38, 0);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Hologram center strip
  if (v.hasHologramStrip) {
    ctx.fillStyle = v.glowColor;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.roundRect(-22, -2.5, 44, 5, 2.5);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Center core node
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCharacter2D(
  ctx: CanvasRenderingContext2D,
  char: CharacterDef,
  cx: number,
  cy: number,
  scale: number,
  anim: RunnerAnimState,
  time: number,
  hoverboard?: HoverboardDef | null
) {
  const v = char.visuals;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Energy aura for special characters
  if (v.hasEnergyAura) {
    ctx.save();
    const grad = ctx.createRadialGradient(0, -34, 6, 0, -34, 48);
    grad.addColorStop(0, `${v.trailColor}55`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -34, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pose transforms
  let bodyY = 0;
  let bodyTilt = 0;
  let legPhase = 0;
  let crouchScaleY = 1;

  if (anim === 'run') {
    legPhase = time * 13;
    bodyY = -Math.abs(Math.sin(legPhase)) * 5;
    bodyTilt = 0.08;
  } else if (anim === 'idle') {
    bodyY = Math.sin(time * 3.2) * 2.5;
  } else if (anim === 'jump') {
    bodyY = -6;
    bodyTilt = -0.06;
    legPhase = 1.1;
  } else if (anim === 'slide') {
    crouchScaleY = 0.56;
    bodyY = 16;
    bodyTilt = -0.35;
  } else if (anim === 'hoverboard') {
    bodyY = -12 + Math.sin(time * 6) * 2.5;
    bodyTilt = 0.06;
  } else if (anim === 'fall') {
    bodyTilt = 0.28;
    bodyY = Math.sin(time * 16) * 3;
  } else if (anim === 'gameover') {
    bodyTilt = 1.25;
    bodyY = 22;
  }

  // Draw hoverboard underneath when active
  if (anim === 'hoverboard' && hoverboard) {
    drawHoverboard2D(ctx, hoverboard, 0, -2, 0.92, time, 0.04);
  }

  ctx.translate(0, bodyY);
  ctx.rotate(bodyTilt);
  ctx.scale(1, crouchScaleY);

  // Back accessory (cape / wings / jetpack / reactor)
  if (v.accessory === 'data_cape' || v.accessory === 'quantum_scarf') {
    const wave = Math.sin(time * 10) * 6;
    ctx.fillStyle = v.secondaryColor;
    ctx.strokeStyle = v.accentColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -48);
    ctx.quadraticCurveTo(-24, -24 + wave, -20, -4);
    ctx.lineTo(14, -6);
    ctx.quadraticCurveTo(18, -26 - wave * 0.5, 10, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (v.accessory === 'wing_fins') {
    const flap = Math.sin(time * 8) * 4;
    ctx.fillStyle = v.accentColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(-34, -58 + flap);
    ctx.lineTo(-22, -26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -42);
    ctx.lineTo(34, -58 + flap);
    ctx.lineTo(22, -26);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (v.accessory === 'reactor_ring') {
    ctx.strokeStyle = v.accentColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -38, 22, 0, Math.PI * 2);
    ctx.stroke();
  } else if (v.accessory === 'void_aura') {
    ctx.strokeStyle = v.trailColor;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, -36, 20 + i * 5, time * 2 + i, time * 2 + i + Math.PI * 1.1);
      ctx.stroke();
    }
  } else if (v.accessory === 'jet_pack') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = v.accentColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-17, -46, 34, 20, 5);
    ctx.fill();
    ctx.stroke();
    // Jetpack thrusters
    ctx.fillStyle = v.trailColor;
    ctx.beginPath();
    ctx.arc(-11, -24, 3.5, 0, Math.PI * 2);
    ctx.arc(11, -24, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drone pet orbiting shoulder
  if (v.accessory === 'drone_pet') {
    const dx = 25 + Math.cos(time * 4) * 3;
    const dy = -56 + Math.sin(time * 5) * 4;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = v.accentColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(dx, dy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = v.visorColor;
    ctx.beginPath();
    ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs (animated running stride)
  const leftLegOffset = anim === 'run' ? Math.sin(legPhase) * 9 : anim === 'hoverboard' ? -2 : 0;
  const rightLegOffset = anim === 'run' ? -Math.sin(legPhase) * 9 : anim === 'hoverboard' ? 2 : 0;

  const drawLeg = (lx: number, yOffset: number) => {
    ctx.fillStyle = v.primaryColor;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(lx - 5, -24, 10, 18 + yOffset * 0.4, 4);
    ctx.fill();
    ctx.stroke();
    // Neon boot
    ctx.fillStyle = v.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(lx - 6, -8 + yOffset * 0.4, 12, 8, 3);
    ctx.fill();
    ctx.stroke();
    // Glowing sole
    ctx.fillStyle = v.accentColor;
    ctx.fillRect(lx - 5, -2 + yOffset * 0.4, 10, 2.4);
  };

  drawLeg(-8, leftLegOffset);
  drawLeg(8, rightLegOffset);

  // Torso suit
  ctx.fillStyle = v.primaryColor;
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-14, -50, 28, 28, 7);
  ctx.fill();
  ctx.stroke();

  // Suit armor chevron / neon trim
  ctx.fillStyle = v.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-12, -48);
  ctx.lineTo(12, -48);
  ctx.lineTo(8, -32);
  ctx.lineTo(-8, -32);
  ctx.closePath();
  ctx.fill();

  // Chest core emblem
  ctx.fillStyle = v.accentColor;
  ctx.beginPath();
  ctx.arc(0, -40, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -40, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Shoulder pads
  if (v.accessory === 'shoulder_pads') {
    ctx.fillStyle = v.secondaryColor;
    ctx.strokeStyle = v.accentColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-20, -52, 9, 11, 3);
    ctx.roundRect(11, -52, 9, 11, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Arms swinging
  const armSwing = anim === 'run' ? Math.sin(legPhase) * 7 : 0;
  const drawArm = (ax: number, swing: number) => {
    ctx.fillStyle = v.primaryColor;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(ax - 4, -47 + swing * 0.3, 8, 19, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = v.accentColor;
    ctx.beginPath();
    ctx.arc(ax, -29 + swing * 0.3, 3.6, 0, Math.PI * 2);
    ctx.fill();
  };
  drawArm(-17, -armSwing);
  drawArm(17, armSwing);

  // Head & Helmet / Hair
  ctx.save();
  ctx.translate(0, -63);

  // Halo ring behind head
  if (v.headgear === 'halo_ring') {
    ctx.strokeStyle = v.accentColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -14, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Base head shape — strictly smooth and faceless
  ctx.fillStyle = v.visorStyle === 'open_face' ? v.skinOrCoreColor : v.primaryColor;
  ctx.strokeStyle = v.visorStyle === 'open_face' ? v.accentColor : '#020617';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (v.headgear === 'ai_cube') {
    ctx.roundRect(-13, -13, 26, 24, 5);
  } else {
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Headgear details
  if (v.headgear === 'hair_spiky') {
    ctx.fillStyle = v.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(-10, -18);
    ctx.lineTo(-2, -13);
    ctx.lineTo(3, -21);
    ctx.lineTo(9, -13);
    ctx.lineTo(14, -16);
    ctx.lineTo(12, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (v.headgear === 'hair_sleek') {
    ctx.fillStyle = v.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, -4, 14, Math.PI, 0);
    ctx.lineTo(14, 3);
    ctx.quadraticCurveTo(4, -6, -13, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (v.headgear === 'hood') {
    ctx.strokeStyle = v.accentColor;
    ctx.fillStyle = v.secondaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1, 15.5, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(12, 10);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Smooth featureless inner mask surface
    ctx.fillStyle = v.primaryColor;
    ctx.beginPath();
    ctx.arc(0, 1, 10.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (v.headgear === 'exo_helmet' || v.headgear === 'pilot_helm') {
    ctx.fillStyle = v.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, -2, 14.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = v.accentColor;
    ctx.fillRect(-3, -16, 6, 7);
  } else if (v.headgear === 'antenna_crest') {
    ctx.strokeStyle = v.accentColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, -11);
    ctx.lineTo(-13, -22);
    ctx.moveTo(8, -11);
    ctx.lineTo(13, -22);
    ctx.stroke();
    ctx.fillStyle = v.visorColor;
    ctx.beginPath();
    ctx.roundRect(-15, -24, 4, 4, 1);
    ctx.roundRect(11, -24, 4, 4, 1);
    ctx.fill();
  } else if (v.headgear === 'cyber_horns') {
    ctx.fillStyle = v.accentColor;
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-18, -23);
    ctx.lineTo(-4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(18, -23);
    ctx.lineTo(4, -12);
    ctx.closePath();
    ctx.fill();
  } else if (v.headgear === 'cosmic_crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(-11, -21);
    ctx.lineTo(-4, -14);
    ctx.lineTo(0, -24);
    ctx.lineTo(4, -14);
    ctx.lineTo(11, -21);
    ctx.lineTo(12, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Strictly Faceless Visor / Smooth Mask Plates (ZERO eyes, mouths, noses, or expressions)
  if (v.visorStyle === 'open_face') {
    // Completely blank, smooth, featureless silhouette with subtle forehead tech seam only
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, -4, 7.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (v.visorStyle === 'goggles') {
    // Continuous opaque wraparound tactical shield (no separate eye holes)
    ctx.fillStyle = v.visorColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-11.5, -4.5, 23, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(-8, -3, 10, 1.8);
  } else if (v.visorStyle === 'full_visor' || v.visorStyle === 'crown_visor') {
    // Full opaque smooth helmet visor
    ctx.fillStyle = v.visorColor;
    ctx.beginPath();
    ctx.roundRect(-11, -5.5, 22, 10, 4.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.roundRect(-7.5, -3.5, 9, 2.4, 1);
    ctx.fill();
  } else if (v.visorStyle === 'hologram_band') {
    // Solid glowing holographic band across smooth faceplate
    ctx.fillStyle = v.visorColor;
    ctx.fillRect(-12.5, -3.5, 25, 5.5);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-10, -2, 20, 1.5);
  } else if (v.visorStyle === 'twin_optics') {
    // Angular geometric chevron visor plate (no eyes/circles)
    ctx.fillStyle = v.visorColor;
    ctx.beginPath();
    ctx.moveTo(-11, -4.5);
    ctx.lineTo(0, -1.5);
    ctx.lineTo(11, -4.5);
    ctx.lineTo(10, 1.5);
    ctx.lineTo(0, 4);
    ctx.lineTo(-10, 1.5);
    ctx.closePath();
    ctx.fill();
  } else if (v.visorStyle === 'mono_eye') {
    // Abstract geometric diamond prism crest (no pupil/eye)
    ctx.fillStyle = v.visorColor;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(6.5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-6.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(2.8, 0);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-2.8, 0);
    ctx.closePath();
    ctx.fill();
  } else if (v.visorStyle === 'void_slit') {
    // Smooth featureless mask with abstract angular visor band
    ctx.fillStyle = v.visorColor;
    ctx.beginPath();
    ctx.moveTo(-10, -2.5);
    ctx.lineTo(10, -2.5);
    ctx.lineTo(7, 2.5);
    ctx.lineTo(-7, 2.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // cyber_mask: smooth geometric armored faceplate
    ctx.fillStyle = v.visorColor;
    ctx.fillRect(-10, -4, 20, 4);
    ctx.fillStyle = v.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-8.5, 1.5, 17, 7, 3);
    ctx.fill();
  }

  ctx.restore(); // end head
  ctx.restore(); // end character
}
