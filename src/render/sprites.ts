import { Player, Corpse } from '../entities/player';

/**
 * Draws the tiny 1950s Soviet Cosmonaut pixel-art sprite (10x14 visual footprint).
 */
export function drawCosmonaut(
  ctx: CanvasRenderingContext2D,
  player: Player,
  camX: number,
  camY: number
): void {
  if (!player.alive) return;

  const sx = Math.round(player.x - camX);
  const sy = Math.round(player.y - camY);
  const f = player.facing;
  const flash = player.hurtFlash > 0 && Math.floor(player.hurtFlash * 30) % 2 === 0;

  const suit = flash ? '#ff594d' : '#e6dec6';
  const shade = flash ? '#c0392b' : '#b7ae95';
  const pack = '#73796c';
  const visor = '#e5a93c';
  const red = '#cf2e24';
  const boot = '#393836';

  // Oxygen backpack (behind player)
  ctx.fillStyle = pack;
  ctx.fillRect(f > 0 ? sx - 1 : sx + 7, sy + 4, 2, 5);
  ctx.fillStyle = '#53574d';
  ctx.fillRect(f > 0 ? sx - 1 : sx + 7, sy + 8, 2, 1);

  // Legs / walking animation
  const stride = player.grounded && Math.abs(player.vx) > 6 ? Math.round(Math.sin(player.walkPhase)) : 0;
  ctx.fillStyle = shade;
  ctx.fillRect(sx + 1, sy + 9, 2, 3);
  ctx.fillRect(sx + 5, sy + 9, 2, 3);
  ctx.fillStyle = boot;
  ctx.fillRect(sx + 1 + stride, sy + 11, 2, 2);
  ctx.fillRect(sx + 5 - stride, sy + 11, 2, 2);

  // Torso (bulky pressure suit + red chest stripe)
  ctx.fillStyle = suit;
  ctx.fillRect(sx + 1, sy + 5, 6, 5);
  ctx.fillStyle = red;
  ctx.fillRect(sx + 2, sy + 6, 4, 1);

  // Helmet dome
  ctx.fillStyle = suit;
  ctx.fillRect(sx + 1, sy, 6, 5);
  ctx.fillRect(sx, sy + 1, 8, 3);

  // Tiny Soviet red star on helmet forehead
  ctx.fillStyle = red;
  ctx.fillRect(sx + 3, sy, 2, 1);

  // Reflective amber visor
  ctx.fillStyle = visor;
  if (f > 0) {
    ctx.fillRect(sx + 4, sy + 2, 4, 2);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(sx + 6, sy + 2, 1, 1);
  } else {
    ctx.fillRect(sx, sy + 2, 4, 2);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(sx + 1, sy + 2, 1, 1);
  }

  // Aimed PM-51 "Iskra" Pistol
  const gx = player.gunOriginX - camX;
  const gy = player.gunOriginY - camY;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(player.aimAngle);

  // Arm & gun silhouette
  ctx.fillStyle = suit;
  ctx.fillRect(0, -1, 3, 2);
  ctx.fillStyle = '#2d3033';
  ctx.fillRect(2, -1.5, 5, 2); // Slide / barrel
  ctx.fillStyle = '#6c452d';
  ctx.fillRect(2, 0.5, 2, 2); // Bakelite grip

  // Muzzle flash
  if (player.muzzleFlash > 0) {
    ctx.fillStyle = '#fff5b0';
    ctx.fillRect(7, -2, 4, 3);
    ctx.fillStyle = '#ff922b';
    ctx.fillRect(9, -1, 3, 1);
  }
  ctx.restore();
}

/**
 * Draws a slumped deceased Cosmonaut corpse left behind in the shaft.
 */
export function drawCorpse(
  ctx: CanvasRenderingContext2D,
  corpse: Corpse,
  camX: number,
  camY: number
): void {
  const sx = Math.round(corpse.x - camX);
  const sy = Math.round(corpse.y - camY);

  // Lying horizontal body (11x5)
  ctx.fillStyle = '#bfb69c';
  ctx.fillRect(sx - 4, sy + 1, 7, 4);
  ctx.fillStyle = '#9c251d';
  ctx.fillRect(sx - 2, sy + 2, 2, 2);
  // Boots
  ctx.fillStyle = '#2e2c2a';
  ctx.fillRect(sx - 6, sy + 2, 2, 3);
  // Helmet with cracked dark visor
  ctx.fillStyle = '#d4ccb4';
  ctx.fillRect(sx + 3, sy, 4, 4);
  ctx.fillStyle = '#4c3e26';
  ctx.fillRect(sx + 5, sy + 1, 2, 2);
}

/**
 * Draws the 1957 Soviet Surface Cosmodrome Outpost (rocket capsule, gantry, crimson flag, shaft sign).
 */
export function drawSurfaceOutpost(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  surfaceY: number,
  camX: number,
  camY: number,
  timeSec: number
): void {
  const baseX = Math.round(centerX - camX);
  const baseY = Math.round(surfaceY - camY);

  // Only draw if surface is near viewport
  if (baseY < -80 || baseY > ctx.canvas.height + 80) return;

  // Launch gantry tower (left of shaft)
  const gx = baseX - 44;
  ctx.fillStyle = '#5c605a';
  ctx.fillRect(gx, baseY - 46, 3, 46);
  ctx.fillRect(gx + 10, baseY - 46, 3, 46);
  ctx.fillStyle = '#7c8178';
  for (let y = baseY - 42; y < baseY; y += 8) {
    ctx.fillRect(gx, y, 13, 2);
  }

  // Retro 1957 Soviet Rocket Capsule sitting beside gantry
  const rx = baseX - 31;
  ctx.fillStyle = '#d4d6ce';
  ctx.fillRect(rx, baseY - 26, 9, 20);
  // Nose cone
  ctx.fillStyle = '#c83428';
  ctx.fillRect(rx + 1, baseY - 31, 7, 5);
  ctx.fillRect(rx + 3, baseY - 35, 3, 4);
  ctx.fillRect(rx + 4, baseY - 38, 1, 3);
  // Fins
  ctx.fillStyle = '#9e261d';
  ctx.fillRect(rx - 3, baseY - 8, 3, 8);
  ctx.fillRect(rx + 9, baseY - 8, 3, 8);
  // Porthole
  ctx.fillStyle = '#405d70';
  ctx.fillRect(rx + 3, baseY - 20, 3, 3);

  // Shaft gantry sign (right of shaft) + waving red Soviet flag
  const fx = baseX + 28;
  ctx.fillStyle = '#8b9088';
  ctx.fillRect(fx, baseY - 32, 2, 32);
  const wave = Math.round(Math.sin(timeSec * 5));
  ctx.fillStyle = '#cc2920';
  ctx.fillRect(fx + 2, baseY - 31, 6, 8);
  ctx.fillRect(fx + 8, baseY - 31 + wave, 6, 8);
  // Tiny yellow emblem dot on flag
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(fx + 4, baseY - 29, 2, 2);

  // Downward arrow hazard marker pointing into the dig pit
  ctx.fillStyle = '#e0a84b';
  ctx.fillRect(baseX - 18, baseY - 12, 2, 12);
  ctx.fillStyle = '#2b2822';
  ctx.fillRect(baseX - 24, baseY - 18, 14, 7);
  ctx.fillStyle = '#e0a84b';
  ctx.fillRect(baseX - 18, baseY - 16, 2, 3);
  ctx.fillRect(baseX - 19, baseY - 14, 4, 1);
}
