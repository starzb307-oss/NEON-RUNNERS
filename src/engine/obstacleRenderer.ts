import { POWER_UP_MAP } from '../data/economy';
import { ObstacleDef, PowerUpType } from '../types/game';

export type CollectibleKind = 'coin' | 'key' | 'token' | 'letter' | 'powerup';

export function drawObstacle2D(
  ctx: CanvasRenderingContext2D,
  def: ObstacleDef,
  cx: number,
  groundY: number,
  laneWidth: number,
  scale: number,
  time: number,
  pulseAlpha = 1
) {
  const w = laneWidth * def.widthScale;
  const baseH = 92 * scale;
  ctx.save();
  ctx.globalAlpha = pulseAlpha;

  if (def.category === 'LOW') {
    const h = baseH * def.heightScale;
    if (def.id === 'broken_platform_gap') {
      // Dark chasm gap with warning amber borders
      ctx.fillStyle = '#02050d';
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.48, groundY - 14 * scale, w * 0.96, 18 * scale, 4);
      ctx.fill();
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = Math.max(1.5, 2.5 * scale);
      ctx.stroke();

      // Broken plate edges
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - w * 0.48, groundY - 14 * scale, w * 0.2, 6 * scale);
      ctx.fillRect(cx + w * 0.28, groundY - 14 * scale, w * 0.2, 6 * scale);
    } else if (def.id === 'plasma_spike_strip' || def.id === 'pulse_mine_row') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - w * 0.45, groundY - 8 * scale, w * 0.9, 8 * scale);
      const count = 4;
      for (let i = 0; i < count; i++) {
        const sx = cx - w * 0.34 + (i * w * 0.68) / (count - 1);
        ctx.fillStyle = def.color;
        ctx.strokeStyle = def.accentColor;
        ctx.lineWidth = Math.max(1, 1.5 * scale);
        ctx.beginPath();
        ctx.moveTo(sx - 7 * scale, groundY - 6 * scale);
        ctx.lineTo(sx, groundY - h);
        ctx.lineTo(sx + 7 * scale, groundY - 6 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (def.id === 'cryo_crate_low') {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = Math.max(1.4, 2.2 * scale);
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.42, groundY - h, w * 0.84, h, 5 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.fillRect(cx - w * 0.3, groundY - h * 0.7, w * 0.6, h * 0.35);
    } else {
      // Low energy barrier
      ctx.fillStyle = `${def.color}55`;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = Math.max(1.5, 2.5 * scale);
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.45, groundY - h, w * 0.9, h, 5 * scale);
      ctx.fill();
      ctx.stroke();

      // Jump upward chevron hint
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, 2 * scale);
      ctx.beginPath();
      ctx.moveTo(cx - 8 * scale, groundY - h * 0.38);
      ctx.lineTo(cx, groundY - h * 0.68);
      ctx.lineTo(cx + 8 * scale, groundY - h * 0.38);
      ctx.stroke();
    }
  } else if (def.category === 'HIGH') {
    // Overhead obstacle: open clearance underneath for sliding!
    const topY = groundY - baseH * 1.18;
    const barH = baseH * 0.44;
    const clearanceY = topY + barH;

    // Side pillars anchoring the overhead gate
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.fillRect(cx - w * 0.46, topY, 7 * scale, groundY - topY);
    ctx.fillRect(cx + w * 0.46 - 7 * scale, topY, 7 * scale, groundY - topY);

    // Overhead beam / laser bars
    ctx.fillStyle = `${def.color}99`;
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.48, topY, w * 0.96, barH, 4 * scale);
    ctx.fill();
    ctx.stroke();

    // Horizontal laser beams inside
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    for (let i = 1; i <= 3; i++) {
      const ly = topY + (barH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.42, ly);
      ctx.lineTo(cx + w * 0.42, ly);
      ctx.stroke();
    }

    // Subtle downward slide chevron under beam
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - 7 * scale, clearanceY + 6 * scale);
    ctx.lineTo(cx, clearanceY + 13 * scale);
    ctx.lineTo(cx + 7 * scale, clearanceY + 6 * scale);
    ctx.stroke();
  } else if (def.category === 'FULL_LANE') {
    const h = baseH * def.heightScale;
    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.44, groundY - h, w * 0.88, h, 6 * scale);
    ctx.fill();
    ctx.stroke();

    // Glowing vertical energy core
    ctx.fillStyle = `${def.accentColor}44`;
    ctx.fillRect(cx - w * 0.25, groundY - h * 0.85, w * 0.5, h * 0.7);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - 9 * scale, groundY - h * 0.6);
    ctx.lineTo(cx + 9 * scale, groundY - h * 0.4);
    ctx.moveTo(cx + 9 * scale, groundY - h * 0.6);
    ctx.lineTo(cx - 9 * scale, groundY - h * 0.4);
    ctx.stroke();
  } else if (def.category === 'MOVING') {
    const hoverBob = Math.sin(time * 8) * 4 * scale;
    if (def.id === 'security_drone_patrol' || def.id === 'sentinel_interceptor') {
      const droneY = groundY - baseH * 0.72 + hoverBob;
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, groundY - 2 * scale, w * 0.3, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Drone hull
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = Math.max(1.5, 2.2 * scale);
      ctx.beginPath();
      ctx.ellipse(cx, droneY, w * 0.36, 15 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotor glow rings
      ctx.strokeStyle = '#67e8f9';
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.26, droneY - 8 * scale, 10 * scale, 3 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.26, droneY - 8 * scale, 10 * scale, 3 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Red scanner eye
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, droneY + 2 * scale, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (def.id === 'hover_sweeper_bot') {
      const h = baseH * 0.45;
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = Math.max(1.4, 2 * scale);
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.38, groundY - h + hoverBob * 0.4, w * 0.76, h - 4 * scale, 8 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(cx - w * 0.25, groundY - h * 0.55, w * 0.5, 4 * scale);
    } else {
      // Robotic transport pod
      const h = baseH * 1.05;
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = Math.max(1.6, 2.4 * scale);
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.42, groundY - h, w * 0.84, h, 8 * scale);
      ctx.fill();
      ctx.stroke();
      // Twin headlights
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx - w * 0.2, groundY - h * 0.32, 5 * scale, 0, Math.PI * 2);
      ctx.arc(cx + w * 0.2, groundY - h * 0.32, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // SPECIAL OBSTACLES
    const h = baseH * def.heightScale;
    if (def.id === 'unstable_mag_tile') {
      const flash = 0.5 + 0.5 * Math.sin(time * 16);
      ctx.fillStyle = `rgba(245, 158, 11, ${0.35 + flash * 0.4})`;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(1.4, 2 * scale);
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.44, groundY - h * 0.55, w * 0.88, h * 0.55, 4 * scale);
      ctx.fill();
      ctx.stroke();
    } else if (def.id === 'void_rift_hazard') {
      ctx.strokeStyle = def.accentColor;
      ctx.fillStyle = '#2e1065';
      ctx.lineWidth = Math.max(1.6, 2.5 * scale);
      ctx.beginPath();
      ctx.ellipse(cx, groundY - h * 0.5, w * 0.32, h * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(cx, groundY - h * 0.5, w * 0.18, h * 0.28, time * 4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Pulsing energy gate / Ion storm pylon
      const pulse = 0.65 + 0.35 * Math.sin(time * 10);
      ctx.fillStyle = `${def.color}55`;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = Math.max(1.5, 2.4 * scale);
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.44, groundY - h, w * 0.88, h, 5 * scale);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawCollectible2D(
  ctx: CanvasRenderingContext2D,
  kind: CollectibleKind,
  cx: number,
  cy: number,
  scale: number,
  time: number,
  letter?: string,
  powerUpType?: PowerUpType
) {
  const bob = Math.sin(time * 6 + cx * 0.02) * 4 * scale;
  const y = cy + bob;
  const r = Math.max(7, 15 * scale);

  ctx.save();
  if (kind === 'coin') {
    const spinWidth = Math.max(0.35, Math.abs(Math.cos(time * 4 + cy * 0.02)));
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1.2, 2 * scale);
    ctx.beginPath();
    ctx.ellipse(cx, y, r * spinWidth, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (spinWidth > 0.55) {
      ctx.fillStyle = '#92400e';
      ctx.font = `700 ${Math.round(r * 1.05)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, y + 1);
    }
  } else if (kind === 'key') {
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = Math.max(1.4, 2.2 * scale);
    ctx.beginPath();
    ctx.arc(cx, y - r * 0.35, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - r * 0.16, y + r * 0.15, r * 0.32, r * 0.9);
    ctx.fillRect(cx + r * 0.1, y + r * 0.6, r * 0.35, r * 0.22);
  } else if (kind === 'token') {
    const grad = ctx.createRadialGradient(cx, y, 2, cx, y, r * 1.15);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#e879f9');
    grad.addColorStop(1, 'rgba(139, 92, 246, 0.1)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, y, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'letter') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    ctx.beginPath();
    ctx.roundRect(cx - r * 1.05, y - r * 1.05, r * 2.1, r * 2.1, 6 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 ${Math.round(r * 1.3)}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter || 'N', cx, y + 1);
  } else if (kind === 'powerup' && powerUpType) {
    const pu = POWER_UP_MAP[powerUpType];
    ctx.fillStyle = '#081126';
    ctx.strokeStyle = pu.accentColor;
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    ctx.beginPath();
    ctx.arc(cx, y, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pu.color;
    ctx.beginPath();
    ctx.arc(cx, y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.max(8, Math.round(r * 0.56))}px JetBrains Mono, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pu.shortLabel, cx, y + 1);
  }
  ctx.restore();
}
