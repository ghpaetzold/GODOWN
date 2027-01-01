import { Material, MATERIALS, isSolidMaterial } from '../sim/materials';
import { PixelWorld } from '../sim/world';
import { Player } from './player';
import { ParticleSystem } from './particles';
import { SoundEngine } from '../audio/sfx';

export interface WeaponDef {
  id: string;
  name: string;
  cooldown: number;
  bulletSpeed: number;
  spreadRad: number;
  carveRadius: number;
  penetrationTier: number;
  recoil: number;
  maxBounces: number;
  ricochetDamage: number;
  sparkIgniteChance: number;
}

export const STARTER_PISTOL: WeaponDef = {
  id: 'pm51',
  name: 'PM-51 "ISKRA"',
  cooldown: 0.16,
  bulletSpeed: 410,
  spreadRad: 0.055,
  carveRadius: 4.8,
  penetrationTier: 0,
  recoil: 48,
  maxBounces: 3,
  ricochetDamage: 38,
  sparkIgniteChance: 0.28,
};

export interface Bullet {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  bouncesLeft: number;
  canHitPlayer: boolean;
  weapon: WeaponDef;
}

export interface ShootEvents {
  shake: number;
}

export class WeaponSystem {
  readonly bullets: Bullet[] = [];
  currentWeapon: WeaponDef = STARTER_PISTOL;
  private cooldownTimer = 0;

  tryFire(
    player: Player,
    world: PixelWorld,
    particles: ParticleSystem,
    sfx: SoundEngine,
    dt: number,
    wantFire: boolean
  ): ShootEvents {
    let shake = 0;
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }

    if (!wantFire || !player.alive || this.cooldownTimer > 0) {
      return { shake };
    }

    const w = this.currentWeapon;
    this.cooldownTimer = w.cooldown;

    const angle = player.aimAngle + (Math.random() - 0.5) * w.spreadRad;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    const muzzleX = player.gunOriginX + dx * 6.5;
    const muzzleY = player.gunOriginY + dy * 6.5;

    this.bullets.push({
      x: muzzleX,
      y: muzzleY,
      prevX: muzzleX,
      prevY: muzzleY,
      vx: dx * w.bulletSpeed,
      vy: dy * w.bulletSpeed,
      life: 1.4,
      bouncesLeft: w.maxBounces,
      canHitPlayer: false,
      weapon: w,
    });

    // Recoil & muzzle effects
    player.applyRecoil(dx, dy, w.recoil);
    player.muzzleFlash = 0.065;
    shake = 1.9;

    // Eject bouncing brass casing & muzzle spark
    particles.spawnShellCasing(player.gunOriginX, player.gunOriginY - 1, player.facing);
    particles.spawnSparks(muzzleX, muzzleY, dx, dy, 3, true);
    sfx.playPistolShot();

    // Firing directly inside natural gas ignites it immediately!
    const muzzleMat = world.get(muzzleX | 0, muzzleY | 0);
    if (muzzleMat === Material.NaturalGas) {
      world.set(muzzleX | 0, muzzleY | 0, Material.Fire, 38);
      world.pendingExplosions.push({ x: muzzleX | 0, y: muzzleY | 0, radius: 22 });
    }

    return { shake };
  }

  update(
    dt: number,
    world: PixelWorld,
    player: Player,
    particles: ParticleSystem,
    sfx: SoundEngine
  ): ShootEvents {
    let shake = 0;

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      b.prevX = b.x;
      b.prevY = b.y;

      const totalDx = b.vx * dt;
      const totalDy = b.vy * dt;
      const dist = Math.hypot(totalDx, totalDy);
      const steps = Math.max(1, Math.ceil(dist));
      const stepX = totalDx / steps;
      const stepY = totalDy / steps;

      let alive = true;

      for (let s = 0; s < steps; s++) {
        b.x += stepX;
        b.y += stepY;

        const gx = b.x | 0;
        const gy = b.y | 0;

        // Friendly fire check after ricochet!
        if (
          b.canHitPlayer &&
          player.alive &&
          b.x >= player.x &&
          b.x <= player.x + player.width &&
          b.y >= player.y &&
          b.y <= player.y + player.height
        ) {
          player.damage(b.weapon.ricochetDamage, 'SELF_RICOCHET', particles, sfx);
          particles.spawnSparks(b.x, b.y, -stepX, -stepY, 7, false);
          shake = Math.max(shake, 3.8);
          alive = false;
          break;
        }

        if (!world.inBounds(gx, gy)) {
          alive = false;
          break;
        }

        const mat = world.get(gx, gy);

        // Hot bullets zipping through gas/oil occasionally spark ignition
        if (mat === Material.NaturalGas && Math.random() < 0.08) {
          world.set(gx, gy, Material.Fire, 36);
          world.pendingExplosions.push({ x: gx, y: gy, radius: 22 });
        } else if (mat === Material.Oil && Math.random() < 0.02) {
          world.set(gx, gy, Material.Fire, 34);
        }

        if (!isSolidMaterial(mat)) continue;

        const def = MATERIALS[mat];
        const speed = Math.hypot(b.vx, b.vy);
        const dirX = b.vx / speed;
        const dirY = b.vy / speed;
        const { nx, ny } = world.computeSurfaceNormal(gx, gy);
        const dot = dirX * nx + dirY * ny; // Negative when moving into surface

        // Determine ricochet vs. carve:
        // - Harder rock (Granite/Concrete/Bedrock) always ricochets pistol bullets!
        // - Medium rock (Limestone/IronOre) ricochets on shallow glancing angles, chips straight-on
        const tooHard = def.hardness > b.weapon.penetrationTier + 1;
        const glancingMedium =
          def.hardness === b.weapon.penetrationTier + 1 && Math.abs(dot) < 0.58;

        if ((tooHard || glancingMedium) && b.bouncesLeft > 0) {
          // Reflect velocity across surface normal with slight jitter
          const rx = b.vx - 2 * (b.vx * nx + b.vy * ny) * nx;
          const ry = b.vy - 2 * (b.vx * nx + b.vy * ny) * ny;
          const jitter = (Math.random() - 0.5) * 0.16;
          const cosJ = Math.cos(jitter);
          const sinJ = Math.sin(jitter);
          b.vx = (rx * cosJ - ry * sinJ) * 0.86;
          b.vy = (rx * sinJ + ry * cosJ) * 0.86;
          b.x = gx + nx * 1.8;
          b.y = gy + ny * 1.8;
          b.bouncesLeft--;
          b.canHitPlayer = true; // Ricochets are LETHAL to the cosmonaut!

          particles.spawnSparks(b.x, b.y, nx, ny, 9, true);
          sfx.playRicochet();
          shake = Math.max(shake, 1.4);
          break;
        }

        // Otherwise carve a jagged crater & blast debris!
        const res = world.carveCircle(
          gx,
          gy,
          b.weapon.carveRadius,
          b.weapon.penetrationTier,
          b.weapon.sparkIgniteChance
        );

        if (res.carved > 0) {
          particles.spawnDebrisBurst(gx, gy, res.sampleColors, Math.min(10, 3 + res.carved), nx, ny);
          particles.spawnSparks(gx, gy, nx, ny, 3, true);
          sfx.playDirtCrunch();
          shake = Math.max(shake, 1.6);
        } else {
          // Hard surface with 0 bounces remaining
          particles.spawnSparks(gx, gy, nx, ny, 6, true);
          sfx.playRicochet();
        }

        alive = false;
        break;
      }

      if (!alive) {
        this.bullets.splice(i, 1);
      }
    }

    return { shake };
  }
}
