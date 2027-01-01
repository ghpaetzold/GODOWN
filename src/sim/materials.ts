export const enum Material {
  Air = 0,
  Dirt = 1,
  Sand = 2,
  Clay = 3,
  Coal = 4,
  IronOre = 5,
  Limestone = 6,
  Granite = 7,
  Concrete = 8,
  Snow = 9,
  Water = 10,
  Oil = 11,
  NaturalGas = 12,
  Fire = 13,
  Smoke = 14,
  Steam = 15,
  Bedrock = 16,
}

export const enum MaterialCategory {
  Empty = 0,
  Solid = 1,
  Powder = 2,
  Liquid = 3,
  Gas = 4,
}

export interface MaterialDef {
  id: Material;
  name: string;
  category: MaterialCategory;
  /** Higher density sinks below lower density. */
  density: number;
  /** Minimum weapon penetration tier to carve cleanly. 0=pistol, 1=auto/chip, 2=AK+, 99=indestructible */
  hardness: number;
  /** Base hits to break if weapon tier == hardness */
  durability: number;
  /** Chance 0..1 to ignite when adjacent to fire/spark */
  flammability: number;
  /** Explodes violently on ignition */
  explosive: boolean;
  /** Emissive light radius in world pixels (0 = none) */
  emissive: number;
  /** Base RGB palette (3 shades for crisp pixel noise) */
  palette: [number, number, number][];
}

function packABGR(r: number, g: number, b: number, a = 255): number {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

export const MATERIALS: Record<Material, MaterialDef> = {
  [Material.Air]: {
    id: Material.Air,
    name: 'AIR',
    category: MaterialCategory.Empty,
    density: 0,
    hardness: 0,
    durability: 0,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [[0, 0, 0]],
  },
  [Material.Dirt]: {
    id: Material.Dirt,
    name: 'TOPSOIL DIRT',
    category: MaterialCategory.Solid,
    density: 60,
    hardness: 0,
    durability: 1,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [112, 76, 48],
      [98, 65, 41],
      [124, 86, 55],
    ],
  },
  [Material.Sand]: {
    id: Material.Sand,
    name: 'LOOSE SAND',
    category: MaterialCategory.Powder,
    density: 55,
    hardness: 0,
    durability: 1,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [194, 165, 112],
      [179, 150, 99],
      [208, 179, 124],
    ],
  },
  [Material.Clay]: {
    id: Material.Clay,
    name: 'RED CLAY',
    category: MaterialCategory.Solid,
    density: 62,
    hardness: 0,
    durability: 2,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [148, 82, 62],
      [133, 71, 53],
      [161, 93, 72],
    ],
  },
  [Material.Coal]: {
    id: Material.Coal,
    name: 'COAL SEAM',
    category: MaterialCategory.Solid,
    density: 65,
    hardness: 0,
    durability: 2,
    flammability: 0.08,
    explosive: false,
    emissive: 0,
    palette: [
      [38, 38, 42],
      [28, 28, 32],
      [52, 50, 56],
    ],
  },
  [Material.IronOre]: {
    id: Material.IronOre,
    name: 'IRON ORE',
    category: MaterialCategory.Solid,
    density: 78,
    hardness: 1,
    durability: 3,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [140, 108, 92],
      [115, 92, 84],
      [176, 134, 105],
    ],
  },
  [Material.Limestone]: {
    id: Material.Limestone,
    name: 'LIMESTONE',
    category: MaterialCategory.Solid,
    density: 75,
    hardness: 1,
    durability: 2,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [126, 123, 114],
      [112, 109, 101],
      [140, 136, 126],
    ],
  },
  [Material.Granite]: {
    id: Material.Granite,
    name: 'HARD GRANITE',
    category: MaterialCategory.Solid,
    density: 90,
    hardness: 2,
    durability: 6,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [82, 84, 92],
      [69, 71, 79],
      [98, 98, 106],
    ],
  },
  [Material.Concrete]: {
    id: Material.Concrete,
    name: 'SOVIET CONCRETE',
    category: MaterialCategory.Solid,
    density: 95,
    hardness: 3,
    durability: 10,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [136, 138, 132],
      [122, 124, 118],
      [148, 150, 144],
    ],
  },
  [Material.Snow]: {
    id: Material.Snow,
    name: 'SIBERIAN SNOW',
    category: MaterialCategory.Powder,
    density: 45,
    hardness: 0,
    durability: 1,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [226, 234, 240],
      [208, 219, 228],
      [240, 246, 250],
    ],
  },
  [Material.Water]: {
    id: Material.Water,
    name: 'GROUNDWATER',
    category: MaterialCategory.Liquid,
    density: 25,
    hardness: 0,
    durability: 0,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [48, 124, 178],
      [39, 110, 164],
      [64, 142, 194],
    ],
  },
  [Material.Oil]: {
    id: Material.Oil,
    name: 'CRUDE OIL',
    category: MaterialCategory.Liquid,
    density: 18,
    hardness: 0,
    durability: 0,
    flammability: 0.45,
    explosive: false,
    emissive: 0,
    palette: [
      [26, 22, 28],
      [18, 16, 22],
      [44, 34, 38],
    ],
  },
  [Material.NaturalGas]: {
    id: Material.NaturalGas,
    name: 'NATURAL GAS',
    category: MaterialCategory.Gas,
    density: -10,
    hardness: 0,
    durability: 0,
    flammability: 0.9,
    explosive: true,
    emissive: 0,
    palette: [
      [118, 152, 86],
      [96, 132, 72],
      [138, 168, 98],
    ],
  },
  [Material.Fire]: {
    id: Material.Fire,
    name: 'FIRE',
    category: MaterialCategory.Gas,
    density: -18,
    hardness: 0,
    durability: 0,
    flammability: 0,
    explosive: false,
    emissive: 22,
    palette: [
      [255, 196, 56],
      [255, 118, 28],
      [232, 54, 18],
    ],
  },
  [Material.Smoke]: {
    id: Material.Smoke,
    name: 'SMOKE',
    category: MaterialCategory.Gas,
    density: -14,
    hardness: 0,
    durability: 0,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [58, 56, 54],
      [44, 42, 42],
      [74, 70, 66],
    ],
  },
  [Material.Steam]: {
    id: Material.Steam,
    name: 'STEAM',
    category: MaterialCategory.Gas,
    density: -16,
    hardness: 0,
    durability: 0,
    flammability: 0,
    explosive: false,
    emissive: 0,
    palette: [
      [208, 218, 224],
      [184, 196, 206],
      [228, 235, 240],
    ],
  },
  [Material.Bedrock]: {
    id: Material.Bedrock,
    name: 'HELLISH CRUST',
    category: MaterialCategory.Solid,
    density: 100,
    hardness: 99,
    durability: 255,
    flammability: 0,
    explosive: false,
    emissive: 6,
    palette: [
      [58, 24, 24],
      [42, 16, 18],
      [96, 36, 26],
    ],
  },
};

export function isSolidMaterial(m: Material): boolean {
  const cat = MATERIALS[m].category;
  return cat === MaterialCategory.Solid || cat === MaterialCategory.Powder;
}

export function isLiquidMaterial(m: Material): boolean {
  return MATERIALS[m].category === MaterialCategory.Liquid;
}

export function computeMaterialColor(m: Material, variant: number, life = 0): number {
  if (m === Material.Air) return 0x00000000;
  const def = MATERIALS[m];
  const pal = def.palette;

  if (m === Material.Fire) {
    // Hotter (higher life) = bright yellow-white, cooler = orange-red
    if (life > 28) return packABGR(255, 238, 128, 255);
    if (life > 16) return packABGR(255, 168, 42, 255);
    return packABGR(226, 68, 22, 235);
  }
  if (m === Material.NaturalGas) {
    const c = pal[variant % pal.length];
    return packABGR(c[0], c[1], c[2], 125);
  }
  if (m === Material.Smoke) {
    const c = pal[variant % pal.length];
    const alpha = Math.min(200, Math.max(40, life * 4));
    return packABGR(c[0], c[1], c[2], alpha);
  }
  if (m === Material.Steam) {
    const c = pal[variant % pal.length];
    const alpha = Math.min(180, Math.max(35, life * 4));
    return packABGR(c[0], c[1], c[2], alpha);
  }
  if (m === Material.Water) {
    const c = pal[variant % pal.length];
    return packABGR(c[0], c[1], c[2], 215);
  }
  if (m === Material.Oil) {
    const c = pal[variant % pal.length];
    return packABGR(c[0], c[1], c[2], 242);
  }

  const base = pal[variant % pal.length];
  // Slight subtle brightness jitter from upper bits of variant
  const delta = ((variant >> 3) & 7) - 3;
  const r = Math.max(0, Math.min(255, base[0] + delta * 2));
  const g = Math.max(0, Math.min(255, base[1] + delta * 2));
  const b = Math.max(0, Math.min(255, base[2] + delta * 2));
  return packABGR(r, g, b, 255);
}
