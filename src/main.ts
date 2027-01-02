import './style.css';
import { MATERIALS } from './sim/materials';
import { PixelWorld } from './sim/world';
import { generateWorld, getLayerName } from './sim/worldGen';
import { Player, Corpse, updateCorpses } from './entities/player';
import { WeaponSystem } from './entities/weapons';
import { ParticleSystem } from './entities/particles';
import { GameRenderer } from './render/renderer';
import { SoundEngine } from './audio/sfx';
import { CauseOfDeath, DEATH_REPORTS, InputState } from './types';

const WORLD_W = 512;
const WORLD_H = 1024;
const SURFACE_Y = 112;
const FIXED_DT = 1 / 60;

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudComrade = document.getElementById('hud-comrade') as HTMLElement;
const hudDepth = document.getElementById('hud-depth') as HTMLElement;
const hudLayer = document.getElementById('hud-layer') as HTMLElement;
const hudHpText = document.getElementById('hud-hp-text') as HTMLElement;
const hudHpFill = document.getElementById('hud-hp-fill') as HTMLElement;
const hudO2Text = document.getElementById('hud-o2-text') as HTMLElement;
const hudO2Fill = document.getElementById('hud-o2-fill') as HTMLElement;
const hudWeapon = document.getElementById('hud-weapon') as HTMLElement;
const hudMat = document.getElementById('hud-mat') as HTMLElement;
const hudFps = document.getElementById('hud-fps') as HTMLElement;
const statusBanner = document.getElementById('status-banner') as HTMLElement;
const deathOverlay = document.getElementById('death-overlay') as HTMLElement;
const deathTitle = document.getElementById('death-title') as HTMLElement;
const deathCause = document.getElementById('death-cause') as HTMLElement;
const deathQuip = document.getElementById('death-quip') as HTMLElement;
const deathSchematic = document.getElementById('death-schematic') as HTMLElement;
const btnRedeploy = document.getElementById('btn-redeploy') as HTMLButtonElement;

const world = new PixelWorld(WORLD_W, WORLD_H, SURFACE_Y);
generateWorld(world, 1957);

// Spawn right at the Soviet Rocket Capsule on the concrete launch pad (never over the dig pit!)
const spawnX = (WORLD_W / 2) - 31;
const spawnY = SURFACE_Y - 14;

let comradeCount = 1;
let player = new Player(spawnX, spawnY, comradeCount);
const corpses: Corpse[] = [];
const unlockedDeaths = new Set<CauseOfDeath>();

const weapons = new WeaponSystem();
const particles = new ParticleSystem();
const sfx = new SoundEngine();
const renderer = new GameRenderer(canvas, world);

// Snap camera to spawn immediately
renderer.camX = Math.max(0, player.centerX - renderer.viewW * 0.5);
renderer.camY = Math.max(0, player.centerY - renderer.viewH * 0.48);

const input: InputState = {
  left: false,
  right: false,
  jump: false,
  jumpPressed: false,
  fire: false,
  fireJustPressed: false,
  mouseScreenX: window.innerWidth * 0.5,
  mouseScreenY: window.innerHeight * 0.65,
  mouseWorldX: spawnX + 30,
  mouseWorldY: spawnY + 10,
};

const DEATH_CAM_DELAY = 2.2;
const REDEPLOY_GRACE = 0.55;

let deathHandled = false;
let deathModalShown = false;
let deathElapsed = 0;
let slowMoTimer = 0;
let activeDeathCorpse: Corpse | null = null;
let bannerTimer = 0;

function showBanner(text: string, duration = 2.8): void {
  statusBanner.textContent = text;
  statusBanner.classList.remove('hidden');
  bannerTimer = duration;
}

function redeployCosmonaut(): void {
  comradeCount++;
  player = new Player(spawnX, spawnY, comradeCount);
  deathHandled = false;
  deathModalShown = false;
  deathElapsed = 0;
  slowMoTimer = 0;
  activeDeathCorpse = null;
  deathOverlay.classList.add('hidden');
  // Small rocket capsule deployment steam/spark puff at launch pad
  particles.spawnSparks(spawnX + 4, SURFACE_Y - 2, 0, -1, 10, false);
  showBanner(`COMRADE #${String(comradeCount).padStart(2, '0')} DEPLOYED AT ROCKET PAD!`);
}

function onPlayerDied(cause: CauseOfDeath): void {
  const info = DEATH_REPORTS[cause];
  // Immediately spawn the physical ragdoll corpse so the player watches the death happen!
  let kickVx = player.vx * 0.65;
  let kickVy = player.vy * 0.45 - 45;
  if (cause === 'FALL_DAMAGE') {
    kickVx = (Math.random() - 0.5) * 65;
    kickVy = -62; // comical impact bounce!
  } else if (cause === 'SELF_RICOCHET') {
    kickVx = -player.facing * 65;
    kickVy = -55;
  } else if (cause === 'GAS_EXPLOSION') {
    kickVx = player.vx * 0.9;
    kickVy = Math.min(-70, player.vy * 0.8);
  }

  const corpse: Corpse = {
    comradeNumber: player.comradeNumber,
    x: player.centerX,
    y: player.centerY,
    vx: kickVx,
    vy: kickVy,
    cause,
    facing: player.facing,
  };
  corpses.push(corpse);
  activeDeathCorpse = corpse;

  // Dramatic slow-mo + extra particle burst + screen shake
  slowMoTimer = 0.32;
  renderer.addShake(6.5);
  particles.spawnSuitDamage(player.centerX, player.centerY, 18);
  showBanner(
    `☠ COMRADE #${String(player.comradeNumber).padStart(2, '0')} TERMINATED — ${info.label}`,
    DEATH_CAM_DELAY + 0.4
  );
}

function openDeathModal(cause: CauseOfDeath): void {
  const info = DEATH_REPORTS[cause];
  const isNew = !unlockedDeaths.has(cause);
  unlockedDeaths.add(cause);

  deathTitle.textContent = `COMRADE #${String(player.comradeNumber).padStart(2, '0')} TERMINATED`;
  deathCause.textContent = `CAUSE: ${info.label}`;
  deathQuip.textContent = info.quip;

  if (isNew) {
    deathSchematic.innerHTML = `<strong>NEW SCHEMATIC APPROVED:</strong> ${info.schematicName}<br/><span>${info.schematicDesc}</span>`;
  } else {
    deathSchematic.innerHTML = `<strong>SCHEMATIC ALREADY ON FILE:</strong> ${info.schematicName}<br/><span>Ministry reminds cosmonauts to avoid repeating documented mistakes.</span>`;
  }

  deathOverlay.classList.remove('hidden');
}

// Input listeners
window.addEventListener('resize', () => renderer.resize());

window.addEventListener('keydown', (e) => {
  sfx.unlock();
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
  if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
    if (!player.alive && e.code === 'Space' && deathElapsed >= REDEPLOY_GRACE) {
      redeployCosmonaut();
      return;
    }
    if (!input.jump) input.jumpPressed = true;
    input.jump = true;
  }
  if (e.code === 'KeyF') {
    player.headlampOn = !player.headlampOn;
    showBanner(player.headlampOn ? 'HEADLAMP: ON' : 'HEADLAMP: OFF', 1.2);
  }
  if (e.code === 'KeyR') {
    if (player.alive || deathElapsed >= REDEPLOY_GRACE) {
      redeployCosmonaut();
    }
  }
  if (e.code === 'KeyM') {
    sfx.muted = !sfx.muted;
    showBanner(sfx.muted ? 'AUDIO: MUTED' : 'AUDIO: ENABLED', 1.2);
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
  if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') input.jump = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  input.mouseScreenX = e.clientX - rect.left;
  input.mouseScreenY = e.clientY - rect.top;
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  sfx.unlock();
  input.fire = true;
  input.fireJustPressed = true;
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) input.fire = false;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
btnRedeploy.addEventListener('click', () => {
  sfx.unlock();
  redeployCosmonaut();
});

showBanner('COMRADE #01 DEPLOYED — AIM DOWN & SHOOT TO DIG!', 3.6);

let lastTime = performance.now();
let accumulator = 0;
let simTime = 0;
let fpsFrames = 0;
let fpsTimer = 0;
let displayedFps = 60;

function stepSimulation(rawDt: number): void {
  // Brief slow-motion hitstop right as a cosmonaut perishes so the moment is super readable
  let dt = rawDt;
  if (slowMoTimer > 0) {
    slowMoTimer = Math.max(0, slowMoTimer - rawDt);
    dt = rawDt * 0.32;
  }
  simTime += dt;

  // Convert mouse to world coordinates
  const mw = renderer.screenToWorld(input.mouseScreenX, input.mouseScreenY);
  input.mouseWorldX = mw.x;
  input.mouseWorldY = mw.y;

  // Step player
  player.update(dt, input, world, particles, sfx);

  // Fire weapon
  const fireEvt = weapons.tryFire(
    player,
    world,
    particles,
    sfx,
    dt,
    input.fire || input.fireJustPressed
  );
  if (fireEvt.shake > 0) renderer.addShake(fireEvt.shake);

  // Update bullets & ricochets
  const bulletEvt = weapons.update(dt, world, player, particles, sfx);
  if (bulletEvt.shake > 0) renderer.addShake(bulletEvt.shake);

  // Step cellular automata
  world.step(renderer.camX, renderer.camY, renderer.viewW, renderer.viewH);

  // Process any natural gas explosions triggered this tick
  while (world.pendingExplosions.length > 0) {
    const exp = world.pendingExplosions.pop()!;
    const res = world.detonate(exp.x, exp.y, exp.radius);
    particles.spawnDebrisBurst(exp.x, exp.y, res.sampleColors, 18, 0, -1);
    particles.spawnSparks(exp.x, exp.y, 0, -1, 14, true);
    sfx.playExplosion();
    renderer.addShake(7.5);

    const dist = Math.hypot(player.centerX - exp.x, player.centerY - exp.y);
    if (dist < exp.radius * 1.9 && player.alive) {
      const dmg = Math.round((1 - dist / (exp.radius * 1.9)) * 95);
      const pushX = (player.centerX - exp.x) / Math.max(1, dist);
      const pushY = (player.centerY - exp.y) / Math.max(1, dist);
      player.vx += pushX * 150;
      player.vy += pushY * 150 - 50;
      player.damage(dmg, 'GAS_EXPLOSION', particles, sfx);
    }
  }

  // Trigger death cam immediately on death, then show incident dossier after DEATH_CAM_DELAY
  if (!player.alive) {
    if (!deathHandled) {
      deathHandled = true;
      deathElapsed = 0;
      onPlayerDied(player.causeOfDeath ?? 'FALL_DAMAGE');
    } else {
      deathElapsed += rawDt;
      if (!deathModalShown && deathElapsed >= DEATH_CAM_DELAY) {
        deathModalShown = true;
        openDeathModal(player.causeOfDeath ?? 'FALL_DAMAGE');
      }
    }
  }

  // Update dynamic particles & corpses
  particles.update(dt, world, sfx);
  updateCorpses(corpses, dt, world);

  // Update camera (smoothly frames the dying corpse during death cam!)
  const deathFocus = activeDeathCorpse ? { x: activeDeathCorpse.x, y: activeDeathCorpse.y } : null;
  renderer.updateCamera(rawDt, player, world, input.mouseScreenX, input.mouseScreenY, deathFocus);

  if (bannerTimer > 0) {
    bannerTimer -= rawDt;
    if (bannerTimer <= 0) statusBanner.classList.add('hidden');
  }

  // Reset single-frame input edges
  input.jumpPressed = false;
  input.fireJustPressed = false;
}

function updateHud(): void {
  hudComrade.textContent = `COMRADE #${String(player.comradeNumber).padStart(2, '0')}`;
  const refY = activeDeathCorpse ? activeDeathCorpse.y + 5 : player.y + player.height;
  const depthM = Math.max(0, (refY - SURFACE_Y) * 0.5);
  hudDepth.textContent = `${depthM.toFixed(1)} m`;
  hudLayer.textContent = getLayerName(refY, SURFACE_Y);

  const hpPct = Math.round((player.hp / player.maxHp) * 100);
  hudHpText.textContent = `${hpPct}%`;
  hudHpFill.style.width = `${hpPct}%`;

  const o2Pct = Math.round((player.oxygen / player.maxOxygen) * 100);
  hudO2Text.textContent = `${o2Pct}%`;
  hudO2Fill.style.width = `${o2Pct}%`;

  hudWeapon.textContent = weapons.currentWeapon.name;
  const cursorMat = world.get(input.mouseWorldX | 0, input.mouseWorldY | 0);
  hudMat.textContent = MATERIALS[cursorMat].name;
  hudFps.textContent = `${displayedFps}`;
}

function frame(now: number): void {
  const frameDt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += frameDt;

  let steps = 0;
  while (accumulator >= FIXED_DT && steps < 4) {
    stepSimulation(FIXED_DT);
    accumulator -= FIXED_DT;
    steps++;
  }

  const deathFocus = activeDeathCorpse ? { x: activeDeathCorpse.x, y: activeDeathCorpse.y } : null;
  renderer.render(world, player, corpses, weapons.bullets, particles, simTime, deathFocus);

  fpsFrames++;
  fpsTimer += frameDt;
  if (fpsTimer >= 0.4) {
    displayedFps = Math.round(fpsFrames / fpsTimer);
    fpsFrames = 0;
    fpsTimer = 0;
  }

  updateHud();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
