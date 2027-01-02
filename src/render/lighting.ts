import { Material } from '../sim/materials';
import { PixelWorld } from '../sim/world';
import { Player } from '../entities/player';
import { Bullet } from '../entities/weapons';

export const LIGHT_SCALE = 2;

export class LightingSystem {
  readonly gridW: number;
  readonly gridH: number;
  /** Persistent explored map (0 = unexplored pitch dark, 1 = seen before) */
  readonly explored: Uint8Array;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private imgData: ImageData | null = null;
  private viewGridW = 0;
  private viewGridH = 0;
  private lightR = new Uint16Array(0);
  private lightG = new Uint16Array(0);
  private lightB = new Uint16Array(0);

  constructor(worldWidth: number, worldHeight: number) {
    this.gridW = Math.ceil(worldWidth / LIGHT_SCALE);
    this.gridH = Math.ceil(worldHeight / LIGHT_SCALE);
    this.explored = new Uint8Array(this.gridW * this.gridH);

    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize lighting 2D context');
    this.ctx = ctx;
  }

  private ensureViewSize(viewW: number, viewH: number): void {
    const gw = Math.ceil(viewW / LIGHT_SCALE) + 2;
    const gh = Math.ceil(viewH / LIGHT_SCALE) + 2;
    if (gw === this.viewGridW && gh === this.viewGridH) return;
    this.viewGridW = gw;
    this.viewGridH = gh;
    this.canvas.width = gw;
    this.canvas.height = gh;
    this.imgData = this.ctx.createImageData(gw, gh);
    const len = gw * gh;
    this.lightR = new Uint16Array(len);
    this.lightG = new Uint16Array(len);
    this.lightB = new Uint16Array(len);
  }

  private addLight(
    wx: number,
    wy: number,
    camX: number,
    camY: number,
    r: number,
    g: number,
    b: number,
    markExplored: boolean
  ): void {
    const lx = ((wx - camX) / LIGHT_SCALE) | 0;
    const ly = ((wy - camY) / LIGHT_SCALE) | 0;
    if (lx < 0 || lx >= this.viewGridW || ly < 0 || ly >= this.viewGridH) return;
    const idx = ly * this.viewGridW + lx;
    if (r > this.lightR[idx]) this.lightR[idx] = r;
    if (g > this.lightG[idx]) this.lightG[idx] = g;
    if (b > this.lightB[idx]) this.lightB[idx] = b;

    if (markExplored) {
      const ex = (wx / LIGHT_SCALE) | 0;
      const ey = (wy / LIGHT_SCALE) | 0;
      if (ex >= 0 && ex < this.gridW && ey >= 0 && ey < this.gridH) {
        this.explored[ey * this.gridW + ex] = 1;
      }
    }
  }

  private castRay(
    ox: number,
    oy: number,
    angle: number,
    maxDist: number,
    world: PixelWorld,
    camX: number,
    camY: number,
    baseR: number,
    baseG: number,
    baseB: number,
    solidPenetration: number
  ): void {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let solidHits = 0;

    for (let d = 0; d <= maxDist; d += LIGHT_SCALE) {
      const wx = ox + dx * d;
      const wy = oy + dy * d;
      const gx = wx | 0;
      const gy = wy | 0;
      if (!world.inBounds(gx, gy)) break;

      const falloff = 1 - d / maxDist;
      const solid = world.isSolid(gx, gy);
      if (solid) {
        solidHits++;
      }

      const atten = solid ? falloff * Math.max(0.15, 1 - solidHits / (solidPenetration + 1)) : falloff;
      this.addLight(
        wx,
        wy,
        camX,
        camY,
        (baseR * atten) | 0,
        (baseG * atten) | 0,
        (baseB * atten) | 0,
        true
      );

      if (solidHits >= solidPenetration) break;
    }
  }

  private stampRadial(
    cx: number,
    cy: number,
    radius: number,
    camX: number,
    camY: number,
    r: number,
    g: number,
    b: number,
    markExplored: boolean
  ): void {
    const r2 = radius * radius;
    for (let dy = -radius; dy <= radius; dy += LIGHT_SCALE) {
      for (let dx = -radius; dx <= radius; dx += LIGHT_SCALE) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const t = 1 - Math.sqrt(d2) / radius;
        const f = t * t;
        this.addLight(
          cx + dx,
          cy + dy,
          camX,
          camY,
          (r * f) | 0,
          (g * f) | 0,
          (b * f) | 0,
          markExplored
        );
      }
    }
  }

  /**
   * Computes lighting & fog-of-war for the visible viewport and returns the offscreen mask canvas.
   */
  renderMask(
    world: PixelWorld,
    player: Player,
    bullets: Bullet[],
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    deathFocus?: { x: number; y: number } | null
  ): HTMLCanvasElement {
    this.ensureViewSize(viewW, viewH);
    const gw = this.viewGridW;
    const gh = this.viewGridH;

    this.lightR.fill(0);
    this.lightG.fill(0);
    this.lightB.fill(0);

    // 1) Daylight above surface + clear ambient memory for previously explored underground tiles
    for (let ly = 0; ly < gh; ly++) {
      const wy = camY + ly * LIGHT_SCALE;
      const ey = (wy / LIGHT_SCALE) | 0;
      const row = ly * gw;

      for (let lx = 0; lx < gw; lx++) {
        const wx = camX + lx * LIGHT_SCALE;
        const gx = wx | 0;
        const gy = wy | 0;

        if (gy <= world.surfaceY + 6) {
          const depthFade = gy > world.surfaceY - 2 ? Math.max(0, 1 - (gy - world.surfaceY + 2) / 10) : 1;
          const sun = (255 * depthFade) | 0;
          this.lightR[row + lx] = sun;
          this.lightG[row + lx] = sun;
          this.lightB[row + lx] = sun;
          if (ey >= 0 && ey < this.gridH) {
            const ex = (wx / LIGHT_SCALE) | 0;
            if (ex >= 0 && ex < this.gridW) this.explored[ey * this.gridW + ex] = 1;
          }
        } else {
          const ex = (wx / LIGHT_SCALE) | 0;
          if (
            ex >= 0 &&
            ex < this.gridW &&
            ey >= 0 &&
            ey < this.gridH &&
            this.explored[ey * this.gridW + ex] === 1
          ) {
            this.lightR[row + lx] = 88;
            this.lightG[row + lx] = 92;
            this.lightB[row + lx] = 104;
          }
        }

        if (world.inBounds(gx, gy)) {
          const m = world.get(gx, gy);
          if (m === Material.Fire) {
            this.stampRadial(wx, wy, 30, camX, camY, 255, 185, 85, true);
          } else if (m === Material.NaturalGas && ((lx + ly) & 3) === 0) {
            // Subtle eerie glow on explosive gas pockets so they read crisply
            this.stampRadial(wx, wy, 10, camX, camY, 80, 145, 55, false);
          }
        }
      }
    }

    // 2) Player short radial helmet aura (or corpse spotlight during death cam!)
    const hx = deathFocus ? deathFocus.x : player.centerX;
    const hy = deathFocus ? deathFocus.y : player.y + 3;
    const auraRays = 36;
    const auraRadius = deathFocus ? 56 : 36;
    for (let i = 0; i < auraRays; i++) {
      const a = (i / auraRays) * Math.PI * 2;
      this.castRay(hx, hy, a, auraRadius, world, camX, camY, 255, 250, 238, 4);
    }

    // 3) Directional helmet headlamp cone (aimed toward cursor while alive)
    if (player.alive && player.headlampOn) {
      const coneHalf = 0.5;
      const coneRays = 36;
      for (let i = 0; i <= coneRays; i++) {
        const t = i / coneRays;
        const a = player.aimAngle - coneHalf + t * coneHalf * 2;
        const edgeFade = 1 - Math.abs(t - 0.5) * 0.45;
        this.castRay(
          hx,
          hy,
          a,
          96,
          world,
          camX,
          camY,
          (255 * edgeFade) | 0,
          (250 * edgeFade) | 0,
          (228 * edgeFade) | 0,
          5
        );
      }
    }

    // 4) Gun muzzle flash illuminates tight shafts dramatically
    if (player.muzzleFlash > 0) {
      const flashR = 58 * (player.muzzleFlash / 0.065);
      this.stampRadial(player.gunOriginX, player.gunOriginY, flashR, camX, camY, 255, 225, 130, true);
    }

    // 5) Bullets cast glowing light streaks
    for (const b of bullets) {
      this.stampRadial(b.x, b.y, 14, camX, camY, 255, b.canHitPlayer ? 110 : 210, 95, false);
    }

    // Write darkness overlay ImageData
    if (this.imgData) {
      const data = this.imgData.data;
      const len = gw * gh;
      for (let i = 0; i < len; i++) {
        const r = Math.min(255, this.lightR[i]);
        const g = Math.min(255, this.lightG[i]);
        const b = Math.min(255, this.lightB[i]);
        const lum = Math.min(255, (r * 0.35 + g * 0.45 + b * 0.2) | 0);
        const p = i * 4;
        data[p] = 8;
        data[p + 1] = 10;
        data[p + 2] = 18;
        data[p + 3] = Math.max(0, 246 - lum);
      }
      this.ctx.putImageData(this.imgData, 0, 0);
    }

    return this.canvas;
  }
}
