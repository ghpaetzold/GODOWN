import { Material } from './materials';
import { PixelWorld } from './world';

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, scale: number, seed: number): number {
  const fx = x / scale;
  const fy = y / scale;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const ux = tx * tx * (3 - 2 * tx);
  const uy = ty * ty * (3 - 2 * ty);

  const a = hash2d(ix, iy, seed);
  const b = hash2d(ix + 1, iy, seed);
  const c = hash2d(ix, iy + 1, seed);
  const d = hash2d(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, scale: number, seed: number): number {
  return (
    valueNoise(x, y, scale, seed) * 0.6 +
    valueNoise(x, y, scale * 0.5, seed + 17) * 0.28 +
    valueNoise(x, y, scale * 0.25, seed + 43) * 0.12
  );
}

/**
 * Generates a rich vertical slice world for Milestone 1:
 * - Surface Cosmodrome Outpost (y ~ 110) with concrete rocket pad & starter dig pit
 * - Layer 1 (y 110..270): Topsoil Dirt, Sand pockets, Red Clay, Coal, small Water pools & early Granite boulders (for ricochets!)
 * - Layer 2 (y 270..620): Limestone, Iron Ore, Pressurized Crude Oil lakes, Natural Gas pockets, and caves
 * - Layer 3 (y 620..995): Deep Granite veins, massive oil/gas caverns, water pockets
 * - Bottom (y 995..1024): Indestructible Hellish Crust cap
 */
export function generateWorld(world: PixelWorld, seed = 1957): void {
  const { width, height, surfaceY } = world;
  const centerX = (width / 2) | 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // World side walls & bottom Hellish Crust
      if (x <= 3 || x >= width - 4 || y >= height - 22) {
        world.set(x, y, Material.Bedrock);
        continue;
      }

      // Rolling snowy hills at surface, flat near the center Cosmodrome pad
      const distFromCenter = Math.abs(x - centerX);
      const padBlend = Math.min(1, Math.max(0, (distFromCenter - 46) / 28));
      const hillOffset = Math.round((valueNoise(x, 0, 42, seed) - 0.5) * 18 * padBlend);
      const groundY = surfaceY + hillOffset;

      if (y < groundY) {
        world.set(x, y, Material.Air);
        continue;
      }

      // Surface Soviet concrete pad on the left & right of the central shaft opening
      if (y >= surfaceY && y < surfaceY + 7 && distFromCenter >= 16 && distFromCenter <= 54) {
        world.set(x, y, Material.Concrete);
        continue;
      }

      // Thin Siberian snow layer on natural surface
      if (y < groundY + 4 && distFromCenter > 54) {
        world.set(x, y, Material.Snow);
        continue;
      }

      const depth = y - groundY;
      const n1 = fbm(x, y, 28, seed);
      const n2 = fbm(x, y, 16, seed + 101);
      const cave = fbm(x, y, 36, seed + 211);
      const pocket = valueNoise(x, y, 22, seed + 307);

      // Starter shaft soft zone directly beneath spawn so digging feels awesome immediately
      if (distFromCenter < 22 && depth < 55) {
        if (depth < 8 && distFromCenter < 10) {
          world.set(x, y, Material.Sand);
        } else {
          world.set(x, y, n2 > 0.62 ? Material.Clay : Material.Dirt);
        }
        continue;
      }

      // Natural caverns deeper down
      if (depth > 60 && cave > 0.72) {
        world.set(x, y, Material.Air);
        continue;
      }

      // Layer 1: Topsoil & Clay (depth 0..170)
      if (depth < 170) {
        // Early granite boulders scattered so players discover ricochets quickly!
        if (depth > 38 && n2 > 0.77) {
          world.set(x, y, Material.Granite);
        } else if (depth > 50 && pocket > 0.8 && n1 < 0.44) {
          world.set(x, y, Material.Water);
        } else if (depth > 95 && pocket < 0.22 && n1 > 0.56) {
          world.set(x, y, Material.Oil);
        } else if (n1 > 0.66) {
          world.set(x, y, Material.Sand);
        } else if (n2 < 0.28) {
          world.set(x, y, Material.Clay);
        } else if (n1 < 0.22 && depth > 25) {
          world.set(x, y, Material.Coal);
        } else {
          world.set(x, y, Material.Dirt);
        }
        continue;
      }

      // Layer 2: Limestone, Oil Shale & Natural Gas (depth 170..510)
      if (depth < 510) {
        if (cave > 0.64 && pocket > 0.6) {
          world.set(x, y, Material.Oil);
        } else if (cave > 0.63 && pocket < 0.34) {
          world.set(x, y, Material.NaturalGas);
        } else if (cave > 0.64 && pocket >= 0.42 && pocket <= 0.52) {
          world.set(x, y, Material.Water);
        } else if (n2 > 0.73) {
          world.set(x, y, Material.Granite);
        } else if (n1 < 0.24) {
          world.set(x, y, Material.IronOre);
        } else if (n2 < 0.3) {
          world.set(x, y, Material.Dirt);
        } else if (n1 > 0.72) {
          world.set(x, y, Material.Clay);
        } else {
          world.set(x, y, Material.Limestone);
        }
        continue;
      }

      // Layer 3: Deep Granite & Volatile Caverns (depth 510+)
      if (cave > 0.62 && pocket > 0.52) {
        world.set(x, y, Material.Oil);
      } else if (cave > 0.61 && pocket < 0.36) {
        world.set(x, y, Material.NaturalGas);
      } else if (n1 < 0.26) {
        world.set(x, y, Material.IronOre);
      } else if (n2 < 0.38) {
        world.set(x, y, Material.Limestone);
      } else {
        world.set(x, y, Material.Granite);
      }
    }
  }

  // Handcrafted starter pockets right below spawn so the first 30 seconds showcase every mechanic!
  // 1) A shallow granite boulder at (centerX + 26, surfaceY + 46) for immediate ricochet discovery
  stampBlob(world, centerX + 26, surfaceY + 46, 11, 8, Material.Granite);
  // 2) A shallow crude oil pocket at (centerX - 18, surfaceY + 72) ready to ignite or swim in
  stampBlob(world, centerX - 18, surfaceY + 72, 16, 10, Material.Oil);
  // 3) A natural gas + oil cavern at (centerX + 10, surfaceY + 125)
  stampBlob(world, centerX + 10, surfaceY + 125, 22, 14, Material.Air);
  stampBlob(world, centerX + 10, surfaceY + 131, 18, 6, Material.Oil);
  stampBlob(world, centerX + 10, surfaceY + 118, 16, 6, Material.NaturalGas);
  // 4) A small groundwater pool at (centerX - 42, surfaceY + 56)
  stampBlob(world, centerX - 42, surfaceY + 56, 13, 8, Material.Water);

  // Wake all chunks initially so fluids settle into pockets
  world.wakeRect(0, 0, width - 1, height - 1);
}

function stampBlob(
  world: PixelWorld,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  m: Material
): void {
  for (let dy = -ry; dy <= ry; dy++) {
    for (let dx = -rx; dx <= rx; dx++) {
      const nx = dx / rx;
      const ny = dy / ry;
      if (nx * nx + ny * ny <= 1.0) {
        world.set(cx + dx, cy + dy, m);
      }
    }
  }
}

export function getLayerName(y: number, surfaceY: number): string {
  const depthM = Math.max(0, (y - surfaceY) * 0.5);
  if (depthM < 3) return 'SURFACE OUTPOST';
  if (depthM < 85) return 'L1: TOPSOIL & CLAY';
  if (depthM < 255) return 'L2: OIL SHALE & LIMESTONE';
  if (depthM < 430) return 'L3: DEEP GRANITE CAVERNS';
  return 'L4: HELLISH CRUST';
}
