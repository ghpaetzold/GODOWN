import { Material, MATERIALS } from '../sim/materials';
import { PixelWorld } from '../sim/world';
import { SoundEngine } from '../audio/sfx';

export type ParticleKind = 'debris' | 'spark' | 'casing' | 'blood';

export interface DynamicParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: ParticleKind;
  hot: boolean;
  bounces: number;
}

const MAX_PARTICLES = 700;

function abgrToCss(abgr: number): string {
  const r = abgr & 0xff;
  const g = (abgr >>> 8) & 0xff;
  const b = (abgr >>> 16) & 0xff;
  return `rgb(${r},${g},${b})`;
}

export class ParticleSystem {
  readonly items: DynamicParticle[] = [];

  spawn(p: DynamicParticle): void {
    if (this.items.length >= MAX_PARTICLES) {
      this.items.shift();
    }
    this.items.push(p);
  }

  spawnDebrisBurst(x: number, y: number, sampleColors: number[], count: number, nx = 0, ny = -1): void {
    for (let i = 0; i < count; i++) {
      const col = sampleColors.length > 0 ? abgrToCss(sampleColors[i % sampleColors.length]) : '#8c694a';
      const angle = Math.atan2(ny, nx) + (Math.random() - 0.5) * 2.1;
      const speed = 28 + Math.random() * 88;
      this.spawn({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0.25 + Math.random() * 0.45,
        maxLife: 0.7,
        color: col,
        size: Math.random() < 0.35 ? 2 : 1,
        kind: 'debris',
        hot: false,
        bounces: 0,
      });
    }
  }

  spawnSparks(x: number, y: number, nx: number, ny: number, count: number, hot = true): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.9;
      const speed = 55 + Math.random() * 115;
      this.spawn({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.14 + Math.random() * 0.26,
        maxLife: 0.4,
        color: i % 2 === 0 ? '#fff2a6' : '#ff9f2e',
        size: 1,
        kind: 'spark',
        hot,
        bounces: 0,
      });
    }
  }

  spawnShellCasing(x: number, y: number, facing: number): void {
    this.spawn({
      x,
      y,
      vx: -facing * (24 + Math.random() * 24) + (Math.random() - 0.5) * 12,
      vy: -42 - Math.random() * 22,
      life: 1.8 + Math.random() * 0.8,
      maxLife: 2.6,
      color: '#e5be53',
      size: 1.5,
      kind: 'casing',
      hot: false,
      bounces: 0,
    });
  }

  spawnSuitDamage(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 75;
      this.spawn({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0.3 + Math.random() * 0.35,
        maxLife: 0.65,
        color: i % 3 === 0 ? '#e7dfc8' : '#d94336',
        size: 1.5,
        kind: 'blood',
        hot: false,
        bounces: 0,
      });
    }
  }

  update(dt: number, world: PixelWorld, sfx: SoundEngine): void {
    const gravity = 290;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }

      p.vy += gravity * (p.kind === 'spark' ? 0.55 : 1) * dt;
      const nx = p.x + p.vx * dt;
      const ny = p.y + p.vy * dt;
      const gx = nx | 0;
      const gy = ny | 0;

      // Hot sparks can ignite oil or natural gas!
      if (p.hot) {
        const m = world.get(gx, gy);
        const def = MATERIALS[m];
        if (def.flammability > 0 && Math.random() < 0.38) {
          if (def.explosive) {
            world.set(gx, gy, Material.Fire, 36);
            world.pendingExplosions.push({ x: gx, y: gy, radius: 22 });
          } else {
            world.set(gx, gy, Material.Fire, 34);
          }
          p.life = 0;
          continue;
        }
      }

      if (world.isSolid(gx, gy)) {
        if (p.kind === 'casing' || p.kind === 'spark') {
          // Bounce vertically or horizontally
          if (world.isSolid(p.x | 0, gy)) {
            p.vy = -p.vy * 0.48;
            p.vx *= 0.72;
          } else {
            p.vx = -p.vx * 0.5;
          }
          if (p.kind === 'casing' && p.bounces === 0 && Math.abs(p.vy) > 12) {
            sfx.playShellClink();
          }
          p.bounces++;
          if (p.kind === 'spark' && p.bounces > 2) {
            p.life = 0;
          }
        } else {
          p.vx *= 0.3;
          p.vy = 0;
          p.life -= dt * 2;
        }
      } else {
        p.x = nx;
        p.y = ny;
      }
    }
  }
}
