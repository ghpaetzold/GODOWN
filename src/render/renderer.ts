import { PixelWorld } from '../sim/world';
import { Player, Corpse } from '../entities/player';
import { Bullet } from '../entities/weapons';
import { ParticleSystem } from '../entities/particles';
import { LightingSystem } from './lighting';
import { drawCosmonaut, drawCorpse, drawSurfaceOutpost } from './sprites';

export class GameRenderer {
  private displayCanvas: HTMLCanvasElement;
  private displayCtx: CanvasRenderingContext2D;

  private bufCanvas: HTMLCanvasElement;
  private bufCtx: CanvasRenderingContext2D;
  private worldCanvas: HTMLCanvasElement;
  private worldCtx: CanvasRenderingContext2D;
  private worldImgData: ImageData | null = null;

  viewW = 320;
  viewH = 180;
  zoom = 4;

  camX = 0;
  camY = 0;
  shake = 0;

  private lighting: LightingSystem;

  constructor(canvas: HTMLCanvasElement, world: PixelWorld) {
    this.displayCanvas = canvas;
    const dctx = canvas.getContext('2d');
    if (!dctx) throw new Error('Could not initialize main 2D context');
    this.displayCtx = dctx;

    this.bufCanvas = document.createElement('canvas');
    const bctx = this.bufCanvas.getContext('2d');
    if (!bctx) throw new Error('Could not initialize offscreen buffer');
    this.bufCtx = bctx;

    this.worldCanvas = document.createElement('canvas');
    const wctx = this.worldCanvas.getContext('2d');
    if (!wctx) throw new Error('Could not initialize world ImageData buffer');
    this.worldCtx = wctx;

    this.lighting = new LightingSystem(world.width, world.height);
    this.resize();
  }

  resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    this.displayCanvas.width = Math.floor(cssW * dpr);
    this.displayCanvas.height = Math.floor(cssH * dpr);

    // Choose integer pixel zoom so ~190-240 world pixels vertically fill the viewport cleanly
    const targetZoom = Math.max(2, Math.round(cssH / 210));
    this.zoom = targetZoom;
    this.viewW = Math.ceil(cssW / this.zoom);
    this.viewH = Math.ceil(cssH / this.zoom);

    this.bufCanvas.width = this.viewW;
    this.bufCanvas.height = this.viewH;
    this.worldCanvas.width = this.viewW;
    this.worldCanvas.height = this.viewH;
    this.worldImgData = this.worldCtx.createImageData(this.viewW, this.viewH);
  }

  addShake(amount: number): void {
    this.shake = Math.min(9, Math.max(this.shake, amount));
  }

  screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: this.camX + screenX / this.zoom,
      y: this.camY + screenY / this.zoom,
    };
  }

  updateCamera(
    dt: number,
    player: Player,
    world: PixelWorld,
    mouseScreenX: number,
    mouseScreenY: number,
    deathFocus?: { x: number; y: number } | null
  ): void {
    let targetX: number;
    let targetY: number;

    if (deathFocus) {
      // Frame the dead cosmonaut slightly above center so the bottom incident card never blocks it!
      targetX = deathFocus.x - this.viewW * 0.5;
      targetY = deathFocus.y - this.viewH * 0.38;
    } else {
      const normX = mouseScreenX / Math.max(1, window.innerWidth) - 0.5;
      const normY = mouseScreenY / Math.max(1, window.innerHeight) - 0.5;
      const lookX = normX * 26;
      const lookY = normY * 22;
      targetX = player.centerX - this.viewW * 0.5 + lookX;
      targetY = player.centerY - this.viewH * 0.48 + lookY;
    }

    const lerp = Math.min(1, dt * (deathFocus ? 6.5 : 8.5));
    this.camX += (targetX - this.camX) * lerp;
    this.camY += (targetY - this.camY) * lerp;

    // Clamp to world bounds
    this.camX = Math.max(0, Math.min(world.width - this.viewW, this.camX));
    this.camY = Math.max(0, Math.min(world.height - this.viewH, this.camY));

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 16);
    }
  }

  render(
    world: PixelWorld,
    player: Player,
    corpses: Corpse[],
    bullets: Bullet[],
    particles: ParticleSystem,
    timeSec: number,
    deathFocus?: { x: number; y: number } | null
  ): void {
    const ctx = this.bufCtx;
    const shakeX = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const shakeY = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const cx = Math.max(0, Math.min(world.width - this.viewW, Math.round(this.camX + shakeX)));
    const cy = Math.max(0, Math.min(world.height - this.viewH, Math.round(this.camY + shakeY)));

    // 1) Sky & underground cavern backwall backdrop
    const horizonScreenY = world.surfaceY - cy;
    const cavernStartWorldY = world.surfaceY + 10;
    const cavernScreenY = cavernStartWorldY - cy;

    if (cavernScreenY > 0) {
      // Cold 1957 Siberian twilight sky
      const skyBottom = Math.min(this.viewH, cavernScreenY + 2);
      const skyGrad = ctx.createLinearGradient(0, Math.max(0, horizonScreenY - 120), 0, Math.max(1, horizonScreenY + 10));
      skyGrad.addColorStop(0, '#182433');
      skyGrad.addColorStop(0.65, '#3d5163');
      skyGrad.addColorStop(1, '#7a6c64');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, this.viewW, skyBottom);

      // Subtle distant Soviet hills silhouette
      ctx.fillStyle = '#2b3640';
      for (let x = 0; x < this.viewW; x += 4) {
        const wx = x + cx * 0.35;
        const h = Math.round(Math.sin(wx * 0.03) * 6 + Math.cos(wx * 0.07) * 4 + 8);
        ctx.fillRect(x, horizonScreenY - h, 4, h + 14);
      }
    }

    if (cavernScreenY < this.viewH) {
      const startY = Math.max(0, cavernScreenY);
      // Cool dark slate-navy excavated cavern backwall so warm dirt/sand/clay & vibrant oil pop!
      ctx.fillStyle = '#151824';
      ctx.fillRect(0, startY, this.viewW, this.viewH - startY);

      ctx.fillStyle = '#10121c';
      const step = 12;
      const offX = -(cx % step);
      const offY = -(cy % step);
      for (let y = startY + offY; y < this.viewH; y += step) {
        if (y < startY) continue;
        const rowShift = (((y + cy) / step) | 0) % 2 === 0 ? 0 : 6;
        for (let x = offX + rowShift; x < this.viewW; x += step) {
          ctx.fillRect(x, y, 5, 3);
        }
      }
    }

    // 2) Surface Outpost props behind terrain/player
    drawSurfaceOutpost(ctx, (world.width / 2) | 0, world.surfaceY, cx, cy, timeSec);

    // 3) Blit visible pixel world slice from world.colorBuf
    if (this.worldImgData) {
      const dst32 = new Uint32Array(this.worldImgData.data.buffer);
      const src32 = world.colorBuf;
      const ww = world.width;
      for (let row = 0; row < this.viewH; row++) {
        const wy = cy + row;
        if (wy < 0 || wy >= world.height) continue;
        const srcOff = wy * ww + cx;
        const dstOff = row * this.viewW;
        dst32.set(src32.subarray(srcOff, srcOff + this.viewW), dstOff);
      }
      this.worldCtx.putImageData(this.worldImgData, 0, 0);
      ctx.drawImage(this.worldCanvas, 0, 0);
    }

    // 4) Persistent corpses
    for (const corpse of corpses) {
      drawCorpse(ctx, corpse, cx, cy);
    }

    // 5) Cosmonaut player
    drawCosmonaut(ctx, player, cx, cy);

    // 6) Bullets & glowing tracers (ricocheted lethal rounds glow warning crimson-orange!)
    for (const b of bullets) {
      ctx.strokeStyle = b.canHitPlayer ? '#ff4d36' : '#ffe47a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(b.prevX - cx, b.prevY - cy);
      ctx.lineTo(b.x - cx, b.y - cy);
      ctx.stroke();

      ctx.fillStyle = b.canHitPlayer ? '#ff9b85' : '#ffffff';
      ctx.fillRect(Math.round(b.x - cx), Math.round(b.y - cy), 1, 1);
    }

    // 7) Dynamic particles (debris, brass casings, sparks)
    for (const p of particles.items) {
      const px = Math.round(p.x - cx);
      const py = Math.round(p.y - cy);
      if (px < -2 || px > this.viewW + 2 || py < -2 || py > this.viewH + 2) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, p.size, p.size);
    }

    // 8) Lighting & Fog-of-War overlay
    const lightMask = this.lighting.renderMask(
      world,
      player,
      bullets,
      cx,
      cy,
      this.viewW,
      this.viewH,
      deathFocus
    );
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lightMask, 0, 0, lightMask.width * 2, lightMask.height * 2);
    ctx.restore();

    // 9) Crisp upscaled blit to viewport
    this.displayCtx.imageSmoothingEnabled = false;
    this.displayCtx.clearRect(0, 0, this.displayCanvas.width, this.displayCanvas.height);
    this.displayCtx.drawImage(
      this.bufCanvas,
      0,
      0,
      this.viewW,
      this.viewH,
      0,
      0,
      this.displayCanvas.width,
      this.displayCanvas.height
    );
  }
}
