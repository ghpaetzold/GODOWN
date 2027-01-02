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
  /** Base RGB palette (3 cartoon-distinct shades for crisp pixel texture) */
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
      [168, 102, 52],
      [146, 84, 40],
      [188, 118, 64],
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
      [246, 208, 86],
      [230, 188, 62],
      [255, 228, 122],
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
      [222, 92, 54],
      [198, 74, 40],
      [242, 116, 74],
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
      [42, 46, 60],
      [30, 34, 46],
      [96, 110, 138],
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
      [218, 142, 82],
      [142, 152, 170],
      [246, 188, 126],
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
      [212, 206, 174],
      [192, 186, 154],
      [228, 222, 194],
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
      [86, 108, 136],
      [68, 88, 114],
      [122, 148, 178],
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
      [164, 174, 160],
      [144, 154, 140],
      [186, 196, 182],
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
      [238, 248, 255],
      [206, 232, 252],
      [255, 255, 255],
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
      [44, 176, 255],
      [24, 148, 236],
      [108, 208, 255],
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
    // Cartoon glossy dark violet-indigo with unmistakable iridescent oil-slick sheen!
    palette: [
      [58, 26, 86],
      [40, 16, 62],
      [124, 52, 168],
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
    emissive: 8,
    palette: [
      [126, 232, 48],
      [168, 255, 82],
      [88, 198, 28],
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
    emissive: 26,
    palette: [
      [255, 244, 118],
      [255, 146, 24],
      [255, 56, 24],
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
      [96, 98, 108],
      [74, 76, 86],
      [118, 120, 130],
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
      [226, 238, 248],
      [202, 218, 232],
      [246, 250, 255],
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
    emissive: 10,
    palette: [
      [76, 20, 28],
      [52, 12, 18],
      [226, 62, 40],
    ],
  },
};

export function isSolidMaterial(m: Material): boolean {
  const cat = MATERIALS[m].category;
  return cat === MaterialCategory.Solid || cat === MaterialCategory.Powder;
}

export function isPowderMaterial(m: Material): boolean {
  return MATERIALS[m].category === MaterialCategory.Powder;
}

export function isLiquidMaterial(m: Material): boolean {
  return MATERIALS[m].category === MaterialCategory.Liquid;
}

export function computeMaterialColor(m: Material, variant: number, life = 0): number {
  if (m === Material.Air) return 0x00000000;
  const def = MATERIALS[m];
  const pal = def.palette;

  if (m === Material.Fire) {
    if (life > 28) return packABGR(255, 248, 148, 255);
    if (life > 16) return packABGR(255, 162, 34, 255);
    return packABGR(242, 62, 24, 242);
  }
  if (m === Material.NaturalGas) {
    const c = pal[variant % pal.length];
    return packABGR(c[0], c[1], c[2], 185);
  }
  if (m === Material.Smoke) {
    const c = pal[variant % pal.length];
    const alpha = Math.min(205, Math.max(45, life * 4));
    return packABGR(c[0], c[1], c[2], alpha);
  }
  if (m === Material.Steam) {
    const c = pal[variant % pal.length];
    const alpha = Math.min(195, Math.max(40, life * 4));
    return packABGR(c[0], c[1], c[2], alpha);
  }
  if (m === Material.Water) {
    // Sparkling cartoon cyan-blue water
    if (variant > 232) return packABGR(178, 236, 255, 235);
    const c = pal[variant % pal.length];
    return packABGR(c[0], c[1], c[2], 226);
  }
  if (m === Material.Oil) {
    // Glossy cartoon oil with unmistakable rainbow/violet-cyan sheen highlights
    if (variant > 238) return packABGR(72, 224, 245, 255); // cyan sheen glint
    if (variant > 212) return packABGR(188, 86, 242, 255); // magenta-violet slick glint
    const c = pal[variant % pal.length];
    return packABGR(c[0], c[1], c[2], 252);
  }
  if (m === Material.Coal) {
    // Dark coal with bright crisp crystalline glints so it stands out from shadows
    if (variant > 218) return packABGR(120, 138, 168, 255);
    const c = pal[variant % 2];
    return packABGR(c[0], c[1], c[2], 255);
  }
  if (m === Material.IronOre) {
    // Distinct warm metallic ore chunks embedded in cool stone
    if (variant > 180) return packABGR(250, 198, 132, 255);
    const c = pal[variant % pal.length];
    return packABGR(c[0], c[1], c[2], 255);
  }
  if (m === Material.Bedrock) {
    // Glowing hellish magma veins through dark crust
    if (variant > 225) return packABGR(255, 92, 46, 255);
    const c = pal[variant % 2];
    return packABGR(c[0], c[1], c[2], 255);
  }

  const base = pal[variant % pal.length];
  const delta = ((variant >> 3) & 7) - 3;
  const r = Math.max(0, Math.min(255, base[0] + delta * 2));
  const g = Math.max(0, Math.min(255, base[1] + delta * 2));
  const b = Math.max(0, Math.min(255, base[2] + delta * 2));
  return packABGR(r, g, b, 255);
}
