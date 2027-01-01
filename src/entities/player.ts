import { Material } from '../sim/materials';
import { PixelWorld } from '../sim/world';
import { CauseOfDeath, InputState } from '../types';
import { ParticleSystem } from './particles';
import { SoundEngine } from '../audio/sfx';

export interface Corpse {
  comradeNumber: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  cause: CauseOfDeath;
  facing: number;
}

export class Player {
  // Position is top-left of collision box (world pixels)
  x: number;
  y: number;
  readonly width = 8;
  readonly height = 13;

  vx = 0;
  vy = 0;
  facing = 1;
  grounded = false;
  inWater = false;
  inOil = false;
  headSubmerged = false;

  hp = 100;
  maxHp = 100;
  oxygen = 100;
  maxOxygen = 100;

  aimAngle = 0;
  headlampOn = true;
  walkPhase = 0;
  hurtFlash = 0;
  muzzleFlash = 0;

  alive = true;
  causeOfDeath: CauseOfDeath | null = null;
  comradeNumber = 1;

  private burnTick = 0;
  private peakFallSpeed = 0;

  constructor(spawnX: number, spawnY: number, comradeNumber = 1) {
    this.x = spawnX;
    this.y = spawnY;
    this.comradeNumber = comradeNumber;
  }

  get centerX(): number {
    return this.x + this.width * 0.5;
  }

  get centerY(): number {
    return this.y + this.height * 0.5;
  }

  get gunOriginX(): number {
    return this.centerX + this.facing * 2;
  }

  get gunOriginY(): number {
    return this.y + 6.5;
  }

  applyRecoil(ax: number, ay: number, strength: number): void {
    this.vx -= ax * strength;
    this.vy -= ay * strength;
    // Cap upward recoil kick slightly for pistol
    if (this.vy < -170) this.vy = -170;
    // Shooting downward helps break a fall!
    if (ay > 0.45 && this.vy < this.peakFallSpeed) {
      this.peakFallSpeed = Math.max(0, this.vy);
    }
  }

  damage(amount: number, cause: CauseOfDeath, particles: ParticleSystem, sfx: SoundEngine): void {
    if (!this.alive || amount <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtFlash = 0.22;
    particles.spawnSuitDamage(this.centerX, this.centerY, Math.min(12, Math.ceil(amount / 4)));

    if (this.hp <= 0) {
      this.alive = false;
      this.causeOfDeath = cause;
      sfx.playDeathAlarm();
    } else {
      sfx.playHurt();
    }
  }

  update(
    dt: number,
    input: InputState,
    world: PixelWorld,
    particles: ParticleSystem,
    sfx: SoundEngine
  ): void {
    if (!this.alive) return;

    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);

    // Aim toward mouse cursor
    this.aimAngle = Math.atan2(
      input.mouseWorldY - this.gunOriginY,
      input.mouseWorldX - this.gunOriginX
    );
    this.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;

    // Sample surrounding fluids & hazards
    this.sampleEnvironment(world, dt, particles, sfx);
    if (!this.alive) return;

    // Horizontal movement (viscous drag in oil/water)
    const moveSpeed = this.inOil ? 34 : this.inWater ? 52 : 78;
    const accel = this.grounded ? 720 : 380;
    let targetVx = 0;
    if (input.left) targetVx -= moveSpeed;
    if (input.right) targetVx += moveSpeed;

    if (targetVx !== 0) {
      const diff = targetVx - this.vx;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), accel * dt);
      this.vx += step;
      this.walkPhase += dt * (this.grounded ? 12 : 4);
    } else {
      const friction = this.grounded ? 520 : this.inOil ? 240 : 85;
      if (Math.abs(this.vx) <= friction * dt) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * friction * dt;
    }

    // Gravity & jumping / swimming
    if (this.inOil || this.inWater) {
      const fluidGravity = this.inOil ? 75 : 105;
      this.vy += fluidGravity * dt;
      if (input.jump) {
        this.vy = Math.max(this.vy - (this.inOil ? 240 : 310) * dt, this.inOil ? -48 : -78);
      }
      const maxSink = this.inOil ? 36 : 62;
      if (this.vy > maxSink) this.vy = maxSink;
      this.peakFallSpeed = 0;
    } else {
      this.vy += 320 * dt;
      if (this.vy > 280) this.vy = 280;
      if (input.jumpPressed && this.grounded) {
        this.vy = -126;
        this.grounded = false;
      }
    }

    // Track peak fall speed while airborne
    if (!this.grounded && this.vy > this.peakFallSpeed) {
      this.peakFallSpeed = this.vy;
    }

    // Move horizontally with 3-pixel automatic step-up so 1px pixel jaggedness never snags
    this.moveHorizontal(this.vx * dt, world);

    // Move vertically & evaluate fall damage on landing
    const wasGrounded = this.grounded;
    this.moveVertical(this.vy * dt, world);

    if (!wasGrounded && this.grounded) {
      // Fall damage threshold tuned so shallow drops are safe, deep shafts hurt/kill hilariously!
      if (this.peakFallSpeed > 195 && !this.inWater && !this.inOil) {
        const dmg = Math.round((this.peakFallSpeed - 185) * 1.15);
        this.damage(dmg, 'FALL_DAMAGE', particles, sfx);
      }
      this.peakFallSpeed = 0;
    }
  }

  private sampleEnvironment(
    world: PixelWorld,
    dt: number,
    particles: ParticleSystem,
    sfx: SoundEngine
  ): void {
    let oilCount = 0;
    let waterCount = 0;
    let fireCount = 0;

    const x0 = Math.floor(this.x);
    const x1 = Math.floor(this.x + this.width);
    const y0 = Math.floor(this.y);
    const y1 = Math.floor(this.y + this.height);

    for (let py = y0; py <= y1; py += 2) {
      for (let px = x0; px <= x1; px += 2) {
        const m = world.get(px, py);
        if (m === Material.Oil) oilCount++;
        else if (m === Material.Water) waterCount++;
        else if (m === Material.Fire) fireCount++;
      }
    }

    this.inOil = oilCount >= 3;
    this.inWater = waterCount >= 3;

    // Check head pixels for drowning
    const headMat = world.get(Math.floor(this.centerX), Math.floor(this.y + 2));
    this.headSubmerged = headMat === Material.Oil || headMat === Material.Water;

    if (this.headSubmerged) {
      // Oil suffocates slightly faster than water
      const drainRate = headMat === Material.Oil ? 22 : 14;
      this.oxygen = Math.max(0, this.oxygen - drainRate * dt);
      if (this.oxygen <= 0) {
        this.burnTick += dt;
        if (this.burnTick >= 0.35) {
          this.burnTick = 0;
          this.damage(18, 'DROWNING', particles, sfx);
        }
      }
    } else {
      this.oxygen = Math.min(this.maxOxygen, this.oxygen + 38 * dt);
    }

    // Fire contact damage
    if (fireCount > 0) {
      this.burnTick += dt;
      if (this.burnTick >= 0.16) {
        this.burnTick = 0;
        this.damage(12 + Math.min(14, fireCount * 2), 'OIL_FIRE', particles, sfx);
      }
    }
  }

  private overlapsSolid(nx: number, ny: number, world: PixelWorld): boolean {
    const x0 = Math.floor(nx);
    const x1 = Math.floor(nx + this.width - 0.01);
    const y0 = Math.floor(ny);
    const y1 = Math.floor(ny + this.height - 0.01);

    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        if (world.isSolid(px, py)) return true;
      }
    }
    return false;
  }

  private moveHorizontal(dx: number, world: PixelWorld): void {
    const steps = Math.ceil(Math.abs(dx));
    if (steps === 0) return;
    const stepX = dx / steps;

    for (let s = 0; s < steps; s++) {
      const nextX = this.x + stepX;
      if (!this.overlapsSolid(nextX, this.y, world)) {
        this.x = nextX;
      } else {
        // Attempt smooth 1..3 px pixel-terrain step-up
        let stepped = false;
        for (let up = 1; up <= 3; up++) {
          if (!this.overlapsSolid(nextX, this.y - up, world)) {
            this.x = nextX;
            this.y -= up;
            stepped = true;
            break;
          }
        }
        if (!stepped) {
          this.vx = 0;
          break;
        }
      }
    }
  }

  private moveVertical(dy: number, world: PixelWorld): void {
    const steps = Math.ceil(Math.abs(dy));
    if (steps === 0) {
      this.grounded = this.overlapsSolid(this.x, this.y + 1, world);
      return;
    }
    const stepY = dy / steps;
    this.grounded = false;

    for (let s = 0; s < steps; s++) {
      const nextY = this.y + stepY;
      if (!this.overlapsSolid(this.x, nextY, world)) {
        this.y = nextY;
      } else {
        if (stepY > 0) {
          this.grounded = true;
        }
        this.vy = 0;
        break;
      }
    }
  }
}

export function updateCorpses(corpses: Corpse[], dt: number, world: PixelWorld): void {
  for (const c of corpses) {
    const m = world.get(c.x | 0, (c.y + 3) | 0);
    if (m === Material.Oil || m === Material.Water) {
      // Corpses bob slightly in oil/water!
      c.vy += -12 * dt;
      c.vy *= 0.9;
    } else {
      c.vy = Math.min(200, c.vy + 260 * dt);
    }
    c.vx *= 0.92;

    const nx = c.x + c.vx * dt;
    if (!world.isSolid(nx | 0, c.y | 0)) {
      c.x = nx;
    } else {
      c.vx = 0;
    }

    const ny = c.y + c.vy * dt;
    if (!world.isSolid(c.x | 0, (ny + 5) | 0)) {
      c.y = ny;
    } else {
      c.vy = 0;
    }
  }
}
