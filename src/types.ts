export interface Vec2 {
  x: number;
  y: number;
}

export type CauseOfDeath =
  | 'FALL_DAMAGE'
  | 'SELF_RICOCHET'
  | 'OIL_FIRE'
  | 'DROWNING'
  | 'GAS_EXPLOSION'
  | 'CRUSHED';

export interface DeathReportInfo {
  cause: CauseOfDeath;
  label: string;
  quip: string;
  schematicName: string;
  schematicDesc: string;
}

export const DEATH_REPORTS: Record<CauseOfDeath, DeathReportInfo> = {
  FALL_DAMAGE: {
    cause: 'FALL_DAMAGE',
    label: 'VERTICAL DECELERATION TRAUMA',
    quip: '"Excessive gravitational enthusiasm observed during descent."',
    schematicName: 'Pneumatic Shock-Absorber Boots',
    schematicDesc: 'Eliminates fall damage and cushions hard shaft landings.',
  },
  SELF_RICOCHET: {
    cause: 'SELF_RICOCHET',
    label: 'SELF-INFLICTED BALLISTIC RICOCHET',
    quip: '"Unauthorized friendly fire conducted against own helmet visor."',
    schematicName: 'Rubberized Deflector Visor & Flak Collar',
    schematicDesc: 'Deflects your own ricocheted rounds harmlessly away.',
  },
  OIL_FIRE: {
    cause: 'OIL_FIRE',
    label: 'THERMAL INCINERATION (PETROLEUM)',
    quip: '"Unsanctioned combustion of Grade-A State petroleum reserves."',
    schematicName: 'Woven Asbestos Cosmonaut Suit',
    schematicDesc: 'Full fire immunity and heavy resistance to burning oil.',
  },
  DROWNING: {
    cause: 'DROWNING',
    label: 'LIQUID ASPHYXIATION',
    quip: '"Submersion in subterranean fluid without Naval Directorate clearance."',
    schematicName: 'Closed-Circuit Pressurized Rebreather',
    schematicDesc: 'Infinite breathing underwater and under crude oil.',
  },
  GAS_EXPLOSION: {
    cause: 'GAS_EXPLOSION',
    label: 'PREMATURE METHANE DETONATION',
    quip: '"Open muzzle flame introduced to unregistered natural gas pocket."',
    schematicName: 'Bunker-Grade Blast Harness',
    schematicDesc: 'Drastically reduces explosion damage and blast knockback.',
  },
  CRUSHED: {
    cause: 'CRUSHED',
    label: 'GEOLOGICAL COMPRESSION',
    quip: '"Unapproved structural collapse upon state-issued cranium."',
    schematicName: 'Reinforced Titanium Dome Helmet',
    schematicDesc: 'Protects against falling debris and crumbling ceilings.',
  },
};

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpPressed: boolean;
  fire: boolean;
  fireJustPressed: boolean;
  mouseScreenX: number;
  mouseScreenY: number;
  mouseWorldX: number;
  mouseWorldY: number;
}
