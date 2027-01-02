import {
  Material,
  MaterialCategory,
  MATERIALS,
  computeMaterialColor,
  isSolidMaterial,
} from './materials';

export const CHUNK_SIZE = 64;

export interface ExplosionEvent {
  x: number;
  y: number;
  radius: number;
}

export class PixelWorld {
  readonly width: number;
  readonly height: number;
  readonly chunksX: number;
  readonly chunksY: number;
  readonly surfaceY: number;

  readonly mat: Uint8Array;
  readonly variant: Uint8Array;
  readonly life: Uint8Array;
  readonly updated: Uint8Array;
  readonly colorBuf: Uint32Array;
  readonly chunkAwake: Uint8Array;
  readonly chunkNextAwake: Uint8Array;

  /** Queued explosions caused by gas ignition during cellular automata step */
  readonly pendingExplosions: ExplosionEvent[] = [];

  private tick = 0;
  private rngState = 0x5719a3b1;

  constructor(width: number, height: number, surfaceY: number) {
    this.width = width;
    this.height = height;
    this.surfaceY = surfaceY;
    this.chunksX = Math.ceil(width / CHUNK_SIZE);
    this.chunksY = Math.ceil(height / CHUNK_SIZE);

    const len = width * height;
    this.mat = new Uint8Array(len);
    this.variant = new Uint8Array(len);
    this.life = new Uint8Array(len);
    this.updated = new Uint8Array(len);
    this.colorBuf = new Uint32Array(len);

    const numChunks = this.chunksX * this.chunksY;
    this.chunkAwake = new Uint8Array(numChunks);
    this.chunkNextAwake = new Uint8Array(numChunks);
  }

  private rand(): number {
    // Fast xorshift32
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return (x >>> 0) / 4294967296;
  }

  private randInt(max: number): number {
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return (x >>> 0) % max;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  idx(x: number, y: number): number {
    return y * this.width + x;
  }

  get(x: number, y: number): Material {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return Material.Bedrock;
    }
    return this.mat[y * this.width + x] as Material;
  }

  isSolid(x: number, y: number): boolean {
    return isSolidMaterial(this.get(x, y));
  }

  wakePixel(x: number, y: number): void {
    const cx = (x / CHUNK_SIZE) | 0;
    const cy = (y / CHUNK_SIZE) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      const ncy = cy + dy;
      if (ncy < 0 || ncy >= this.chunksY) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const ncx = cx + dx;
        if (ncx < 0 || ncx >= this.chunksX) continue;
        this.chunkNextAwake[ncy * this.chunksX + ncx] = 4;
      }
    }
  }

  wakeRect(x0: number, y0: number, x1: number, y1: number): void {
    const cx0 = Math.max(0, (x0 / CHUNK_SIZE) | 0);
    const cy0 = Math.max(0, (y0 / CHUNK_SIZE) | 0);
    const cx1 = Math.min(this.chunksX - 1, (x1 / CHUNK_SIZE) | 0);
    const cy1 = Math.min(this.chunksY - 1, (y1 / CHUNK_SIZE) | 0);
    for (let cy = cy0; cy <= cy1; cy++) {
      const row = cy * this.chunksX;
      for (let cx = cx0; cx <= cx1; cx++) {
        if (this.chunkNextAwake[row + cx] < 2) {
          this.chunkNextAwake[row + cx] = 2;
        }
      }
    }
  }

  set(x: number, y: number, m: Material, lifeVal?: number): void {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const i = y * this.width + x;
    this.mat[i] = m;
    const v = this.randInt(256);
    this.variant[i] = v;
    let l = lifeVal ?? 0;
    if (lifeVal === undefined) {
      if (m === Material.Fire) l = 20 + this.randInt(26);
      else if (m === Material.Smoke) l = 28 + this.randInt(36);
      else if (m === Material.Steam) l = 24 + this.randInt(32);
      else l = MATERIALS[m].durability;
    }
    this.life[i] = l;
    this.colorBuf[i] = computeMaterialColor(m, v, l);
    this.wakePixel(x, y);
  }

  private swap(i1: number, i2: number, stamp: number): void {
    const m1 = this.mat[i1];
    const v1 = this.variant[i1];
    const l1 = this.life[i1];
    const c1 = this.colorBuf[i1];

    this.mat[i1] = this.mat[i2];
    this.variant[i1] = this.variant[i2];
    this.life[i1] = this.life[i2];
    this.colorBuf[i1] = this.colorBuf[i2];

    this.mat[i2] = m1;
    this.variant[i2] = v1;
    this.life[i2] = l1;
    this.colorBuf[i2] = c1;

    this.updated[i1] = stamp;
    this.updated[i2] = stamp;
  }

  /**
   * Computes an approximate outward surface normal at solid pixel (x, y)
   * using a 5x5 neighborhood for crisp bullet ricochets.
   */
  computeSurfaceNormal(x: number, y: number): { nx: number; ny: number } {
    let nx = 0;
    let ny = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (!this.isSolid(x + dx, y + dy)) {
          nx += dx;
          ny += dy;
        }
      }
    }
    const len = Math.hypot(nx, ny);
    if (len < 0.001) return { nx: 0, ny: -1 };
    return { nx: nx / len, ny: ny / len };
  }

  /**
   * Carves a circular crater (respecting maxPenetrationTier) and returns
   * sampled carved material colors so callers can spawn debris particles.
   */
  carveCircle(
    cx: number,
    cy: number,
    radius: number,
    maxPenetrationTier: number,
    igniteChance = 0
  ): { carved: number; sampleColors: number[] } {
    const r2 = radius * radius;
    const x0 = Math.max(1, Math.floor(cx - radius));
    const y0 = Math.max(1, Math.floor(cy - radius));
    const x1 = Math.min(this.width - 2, Math.ceil(cx + radius));
    const y1 = Math.min(this.height - 2, Math.ceil(cy + radius));

    let carved = 0;
    const sampleColors: number[] = [];

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > r2) continue;

        const m = this.get(x, y);
        if (m === Material.Air || m === Material.Bedrock) continue;

        const def = MATERIALS[m];
        if (def.category === MaterialCategory.Liquid || def.category === MaterialCategory.Gas) {
          if (igniteChance > 0 && def.flammability > 0 && this.rand() < igniteChance) {
            if (def.explosive) {
              this.set(x, y, Material.Fire, 36);
              this.pendingExplosions.push({ x, y, radius: 18 });
            } else {
              this.set(x, y, Material.Fire, 38);
            }
          }
          continue;
        }

        if (def.hardness <= maxPenetrationTier) {
          const idx = y * this.width + x;
          if (sampleColors.length < 10) {
            sampleColors.push(this.colorBuf[idx]);
          }
          this.set(x, y, Material.Air, 0);
          carved++;
        } else if (def.hardness === maxPenetrationTier + 1) {
          // Chip slightly tougher stone over multiple hits
          const idx = y * this.width + x;
          if (this.life[idx] > 1) {
            this.life[idx]--;
          } else {
            if (sampleColors.length < 10) sampleColors.push(this.colorBuf[idx]);
            this.set(x, y, Material.Air, 0);
            carved++;
          }
        }
      }
    }
    if (carved > 0) {
      this.cleanupTinySpecks(cx, cy, radius + 6, sampleColors);
    }
    return { carved, sampleColors };
  }

  /**
   * Triggers a gas/explosive detonation in the pixel grid.
   */
  detonate(cx: number, cy: number, radius: number): { sampleColors: number[] } {
    const r2 = radius * radius;
    const x0 = Math.max(1, Math.floor(cx - radius));
    const y0 = Math.max(1, Math.floor(cy - radius));
    const x1 = Math.min(this.width - 2, Math.ceil(cx + radius));
    const y1 = Math.min(this.height - 2, Math.ceil(cy + radius));
    const sampleColors: number[] = [];

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const m = this.get(x, y);
        if (m === Material.Bedrock || m === Material.Concrete) continue;

        const def = MATERIALS[m];
        if (m === Material.NaturalGas || m === Material.Oil) {
          this.set(x, y, Material.Fire, 34 + this.randInt(16));
          continue;
        }
        if (def.hardness <= 1) {
          if (sampleColors.length < 16 && m !== Material.Air) {
            sampleColors.push(this.colorBuf[y * this.width + x]);
          }
          if (d2 > r2 * 0.55 && this.rand() < 0.45) {
            this.set(x, y, Material.Fire, 18 + this.randInt(20));
          } else {
            this.set(x, y, Material.Air, 0);
          }
        } else if (m === Material.Air && this.rand() < 0.35) {
          this.set(x, y, Material.Fire, 14 + this.randInt(18));
        }
      }
    }
    this.cleanupTinySpecks(cx, cy, radius + 7, sampleColors);
    return { sampleColors };
  }

  /**
   * Crumbles thin 1px protrusions and small disconnected floating rock/dirt islands (<= 16 px)
   * around a newly carved crater so shafts stay clean and never snag the cosmonaut.
   */
  private cleanupTinySpecks(
    cx: number,
    cy: number,
    radius: number,
    sampleColors: number[]
  ): void {
    const x0 = Math.max(2, Math.floor(cx - radius));
    const y0 = Math.max(2, Math.floor(cy - radius));
    const x1 = Math.min(this.width - 3, Math.ceil(cx + radius));
    const y1 = Math.min(this.height - 3, Math.ceil(cy + radius));

    // Pass 1: Prune razor-thin 1-pixel spikes & isolated crumbs (<= 2 solid 8-neighbors)
    for (let pass = 0; pass < 2; pass++) {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const m = this.get(x, y);
          if (m === Material.Bedrock || m === Material.Concrete || !isSolidMaterial(m)) continue;
          let solidNeighbors = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              if (this.isSolid(x + dx, y + dy)) solidNeighbors++;
            }
          }
          if (solidNeighbors <= 2) {
            if (sampleColors.length < 14) sampleColors.push(this.colorBuf[y * this.width + x]);
            this.set(x, y, Material.Air, 0);
          }
        }
      }
    }

    // Pass 2: Local BFS to crumble small completely floating clumps (<= 16 solid pixels)
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    const visited = new Uint8Array(bw * bh);
    const maxIsland = 16;
    const queueX = new Int32Array(maxIsland + 2);
    const queueY = new Int32Array(maxIsland + 2);

    for (let sy = y0; sy <= y1; sy++) {
      for (let sx = x0; sx <= x1; sx++) {
        const li = (sy - y0) * bw + (sx - x0);
        if (visited[li]) continue;
        const sm = this.get(sx, sy);
        if (sm === Material.Bedrock || sm === Material.Concrete || !isSolidMaterial(sm)) continue;

        let head = 0;
        let tail = 0;
        let anchored = false;
        queueX[tail] = sx;
        queueY[tail] = sy;
        tail++;
        visited[li] = 1;

        while (head < tail) {
          const px = queueX[head];
          const py = queueY[head];
          head++;

          // Touching the local search boundary means connected to larger terrain
          if (px <= x0 || px >= x1 || py <= y0 || py >= y1) {
            anchored = true;
            break;
          }

          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
          for (let d = 0; d < 4; d++) {
            const nx = px + dirs[d][0];
            const ny = py + dirs[d][1];
            const nm = this.get(nx, ny);
            if (!isSolidMaterial(nm)) continue;
            if (nm === Material.Bedrock || nm === Material.Concrete) {
              anchored = true;
              break;
            }
            const nli = (ny - y0) * bw + (nx - x0);
            if (visited[nli]) continue;
            if (tail >= maxIsland) {
              anchored = true;
              break;
            }
            visited[nli] = 1;
            queueX[tail] = nx;
            queueY[tail] = ny;
            tail++;
          }
          if (anchored) break;
        }

        if (!anchored && tail <= maxIsland) {
          for (let k = 0; k < tail; k++) {
            const rx = queueX[k];
            const ry = queueY[k];
            if (sampleColors.length < 16) sampleColors.push(this.colorBuf[ry * this.width + rx]);
            this.set(rx, ry, Material.Air, 0);
          }
        }
      }
    }
  }

  /**
   * Advances the chunked falling-sand cellular automata by one fixed frame.
   */
  step(activeCamX: number, activeCamY: number, viewW: number, viewH: number): void {
    this.tick++;
    const stamp = this.tick & 0xff;
    if (stamp === 0) {
      this.updated.fill(0);
    }

    // Keep chunks around the viewport awake so fluids/gases always respond live
    const margin = 96;
    this.wakeRect(
      activeCamX - margin,
      activeCamY - margin,
      activeCamX + viewW + margin,
      activeCamY + viewH + margin
    );

    // Swap awake buffers
    this.chunkAwake.set(this.chunkNextAwake);
    for (let i = 0; i < this.chunkNextAwake.length; i++) {
      if (this.chunkNextAwake[i] > 0) this.chunkNextAwake[i]--;
    }

    const leftToRight = (this.tick & 1) === 0;
    const w = this.width;
    const h = this.height;

    // Scan chunks bottom-to-top for gravity-driven materials
    for (let cy = this.chunksY - 1; cy >= 0; cy--) {
      const yStart = Math.min(h - 2, (cy + 1) * CHUNK_SIZE - 1);
      const yEnd = Math.max(1, cy * CHUNK_SIZE);

      for (let cxi = 0; cxi < this.chunksX; cxi++) {
        const cx = leftToRight ? cxi : this.chunksX - 1 - cxi;
        if (this.chunkAwake[cy * this.chunksX + cx] === 0) continue;

        const xMin = Math.max(1, cx * CHUNK_SIZE);
        const xMax = Math.min(w - 2, (cx + 1) * CHUNK_SIZE - 1);

        for (let y = yStart; y >= yEnd; y--) {
          const row = y * w;
          for (let xi = 0; xi <= xMax - xMin; xi++) {
            const x = leftToRight ? xMin + xi : xMax - xi;
            const i = row + x;
            if (this.updated[i] === stamp) continue;

            const m = this.mat[i] as Material;
            if (m === Material.Air) continue;

            const def = MATERIALS[m];
            const cat = def.category;
            if (cat === MaterialCategory.Solid) continue;

            if (cat === MaterialCategory.Powder) {
              this.stepPowder(x, y, i, m, def.density, stamp);
            } else if (cat === MaterialCategory.Liquid) {
              this.stepLiquid(x, y, i, m, def.density, stamp);
            } else if (cat === MaterialCategory.Gas) {
              this.stepGas(x, y, i, m, stamp);
            }
          }
        }
      }
    }
  }

  private stepPowder(
    x: number,
    y: number,
    i: number,
    m: Material,
    density: number,
    stamp: number
  ): void {
    const w = this.width;
    const below = i + w;
    const bm = this.mat[below] as Material;
    if (bm === Material.Air || (MATERIALS[bm].category === MaterialCategory.Liquid && MATERIALS[bm].density < density)) {
      this.swap(i, below, stamp);
      this.wakePixel(x, y + 1);
      return;
    }

    const dir = this.randInt(2) === 0 ? -1 : 1;
    const d1 = below + dir;
    const dm1 = this.mat[d1] as Material;
    if (dm1 === Material.Air || (MATERIALS[dm1].category === MaterialCategory.Liquid && MATERIALS[dm1].density < density)) {
      this.swap(i, d1, stamp);
      this.wakePixel(x + dir, y + 1);
      return;
    }

    const d2 = below - dir;
    const dm2 = this.mat[d2] as Material;
    if (dm2 === Material.Air || (MATERIALS[dm2].category === MaterialCategory.Liquid && MATERIALS[dm2].density < density)) {
      this.swap(i, d2, stamp);
      this.wakePixel(x - dir, y + 1);
      return;
    }

    // Snow melts near fire
    if (m === Material.Snow && (this.mat[i - w] === Material.Fire || this.mat[i - 1] === Material.Fire || this.mat[i + 1] === Material.Fire)) {
      this.set(x, y, Material.Water);
    }
  }

  private stepLiquid(
    x: number,
    y: number,
    i: number,
    m: Material,
    density: number,
    stamp: number
  ): void {
    const w = this.width;
    const below = i + w;
    const bm = this.mat[below] as Material;

    // Fall straight down through air, gases, or lighter liquids (e.g., water sinks below oil!)
    if (
      bm === Material.Air ||
      MATERIALS[bm].category === MaterialCategory.Gas ||
      (MATERIALS[bm].category === MaterialCategory.Liquid && MATERIALS[bm].density < density)
    ) {
      // Water extinguishes fire into steam
      if (m === Material.Water && bm === Material.Fire) {
        this.set(x, y + 1, Material.Steam);
        return;
      }
      this.swap(i, below, stamp);
      this.wakePixel(x, y + 1);
      return;
    }

    // Diagonal flow down
    const dir = this.randInt(2) === 0 ? -1 : 1;
    const d1 = below + dir;
    const dm1 = this.mat[d1] as Material;
    if (
      dm1 === Material.Air ||
      MATERIALS[dm1].category === MaterialCategory.Gas ||
      (MATERIALS[dm1].category === MaterialCategory.Liquid && MATERIALS[dm1].density < density)
    ) {
      this.swap(i, d1, stamp);
      this.wakePixel(x + dir, y + 1);
      return;
    }

    const d2 = below - dir;
    const dm2 = this.mat[d2] as Material;
    if (
      dm2 === Material.Air ||
      MATERIALS[dm2].category === MaterialCategory.Gas ||
      (MATERIALS[dm2].category === MaterialCategory.Liquid && MATERIALS[dm2].density < density)
    ) {
      this.swap(i, d2, stamp);
      this.wakePixel(x - dir, y + 1);
      return;
    }

    // Lateral dispersion (water spreads faster than viscous oil)
    const spread = m === Material.Water ? 4 : 2;
    for (let s = 1; s <= spread; s++) {
      const tx = x + dir * s;
      if (tx <= 0 || tx >= w - 1) break;
      const ti = i + dir * s;
      const tm = this.mat[ti] as Material;
      if (tm === Material.Air || MATERIALS[tm].category === MaterialCategory.Gas) {
        this.swap(i, ti, stamp);
        this.wakePixel(tx, y);
        return;
      }
      if (tm !== m) break;
    }

    for (let s = 1; s <= spread; s++) {
      const tx = x - dir * s;
      if (tx <= 0 || tx >= w - 1) break;
      const ti = i - dir * s;
      const tm = this.mat[ti] as Material;
      if (tm === Material.Air || MATERIALS[tm].category === MaterialCategory.Gas) {
        this.swap(i, ti, stamp);
        this.wakePixel(tx, y);
        return;
      }
      if (tm !== m) break;
    }
  }

  private stepGas(x: number, y: number, i: number, m: Material, stamp: number): void {
    const w = this.width;
    this.wakePixel(x, y);

    if (m === Material.Fire) {
      // Decay life & update flickering flame color
      let l = this.life[i];
      if (l <= 1) {
        if (this.rand() < 0.35) {
          this.set(x, y, Material.Smoke, 22 + this.randInt(24));
        } else {
          this.set(x, y, Material.Air, 0);
        }
        return;
      }
      l -= 1 + (this.randInt(3) === 0 ? 1 : 0);
      this.life[i] = l;
      this.colorBuf[i] = computeMaterialColor(Material.Fire, this.variant[i], l);

      // Spread fire to flammable neighbors & react with water
      const neighbors = [i - w, i + w, i - 1, i + 1, i - w - 1, i - w + 1];
      for (let n = 0; n < neighbors.length; n++) {
        const ni = neighbors[n];
        const nm = this.mat[ni] as Material;
        if (nm === Material.Water) {
          this.set(x, y, Material.Steam);
          return;
        }
        const ndef = MATERIALS[nm];
        if (ndef.flammability > 0 && this.rand() < ndef.flammability) {
          const nx = ni % w;
          const ny = (ni / w) | 0;
          if (ndef.explosive) {
            this.set(nx, ny, Material.Fire, 38);
            this.pendingExplosions.push({ x: nx, y: ny, radius: 22 });
          } else {
            this.set(nx, ny, Material.Fire, 36 + this.randInt(24));
          }
        }
      }

      // Rise with turbulent flicker
      const drift = this.randInt(3) - 1;
      const upIdx = i - w + drift;
      if (y > 1 && this.mat[upIdx] === Material.Air) {
        this.swap(i, upIdx, stamp);
      }
      return;
    }

    if (m === Material.Smoke || m === Material.Steam) {
      let l = this.life[i];
      if (l <= 1 || y <= 2) {
        this.set(x, y, Material.Air, 0);
        return;
      }
      l--;
      this.life[i] = l;
      this.colorBuf[i] = computeMaterialColor(m, this.variant[i], l);

      const drift = this.randInt(3) - 1;
      const upIdx = i - w + drift;
      if (this.mat[upIdx] === Material.Air) {
        this.swap(i, upIdx, stamp);
      } else {
        const sideIdx = i + (this.randInt(2) === 0 ? -1 : 1);
        if (this.mat[sideIdx] === Material.Air) {
          this.swap(i, sideIdx, stamp);
        }
      }
      return;
    }

    if (m === Material.NaturalGas) {
      // Drifts upward gently & spreads under ceilings
      if (y > 2 && this.rand() < 0.6) {
        const drift = this.randInt(3) - 1;
        const upIdx = i - w + drift;
        if (this.mat[upIdx] === Material.Air) {
          this.swap(i, upIdx, stamp);
          return;
        }
      }
      if (this.rand() < 0.5) {
        const sideIdx = i + (this.randInt(2) === 0 ? -1 : 1);
        if (this.mat[sideIdx] === Material.Air) {
          this.swap(i, sideIdx, stamp);
        }
      }
    }
  }
}
