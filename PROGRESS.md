# GODOWN — Development Progress Checklist

Tracking our build from initial playable prototype to the Tsar Bomba & Devil's Tea Room finale.
See [`DESIGN.md`](./DESIGN.md) for the full weapon specs, death-unlock tree, stratigraphy, and architecture details.

**Stack:** TypeScript + Vite + HTML5 Canvas / WebGL2 (chunked falling-sand pixel engine + coarse-grid infrastructure).

---

## Milestone 0: Project Setup & Design Foundation
- [x] Define game premise, tech stack, weapon list, death-unlock tree, stratigraphy, and endgame ([`DESIGN.md`](./DESIGN.md))
- [x] Create development progress checklist ([`PROGRESS.md`](./PROGRESS.md))
- [ ] Scaffold Vite + TypeScript project (`package.json`, `tsconfig.json`, `index.html`, `src/` structure)
- [ ] Set up crisp pixel-art Canvas renderer with camera follow, zoom, and fixed-timestep game loop (`60 Hz` sim)

---

## Milestone 1: "Fun in 30 Seconds" Core Toy (Falling Sand + Digging + Shooting)
- [ ] Implement chunked cellular automata engine (`64×64` chunks, dirty/sleep flags, typed arrays, alternating scan direction)
- [ ] Add core materials: Air, Dirt, Sand, Clay, Limestone, Granite, Water, Crude Oil, Natural Gas, Fire, Smoke
- [ ] Render pixel world with subtle per-pixel color variation and live fire/fluid visuals
- [ ] Build tiny pixel-art Cosmonaut controller (walk, jump, climb/step-up, gravity, fluid drag, pixel collision)
- [ ] Implement Starter Weapon: **PM-51 "Iskra" Pistol** (unlimited ammo, cursor aim, ray-marched bullets, muzzle flash, brass shell casings, screen shake)
- [ ] Add material hardness vs. penetration & surface-normal **bullet ricochets** (with friendly fire after bounce!)
- [ ] Add recoil physics (downward shooting slows falls) and flying debris particles on impact
- [ ] Implement limited downward visibility: helmet flashlight cone + radial glow + emissive fire light + explored fog-of-war memory

---

## Milestone 2: Funny Deaths, Corpse Runs & Schematic Unlocks
- [ ] Build unified health, oxygen, temperature, and `CauseOfDeath` tracking system
- [ ] Implement initial funny deaths: Fall Damage, Self-Ricochet, Oil Fire, Drowning in Oil/Water, Crushed by Debris, Gas Explosion
- [ ] Create Soviet Incident Report modal on death (*Comrade #N terminated — Ministry approves Schematic!*)
- [ ] Persist dead cosmonauts as physical **Corpse** entities holding dropped ores/artifacts, with HUD corpse-locator pip and `E` loot recovery
- [ ] Implement surface Rocket Drop respawn (`Comrade #N+1`) preserving all unlocked schematics, surface structures, and dug tunnels
- [ ] Implement **Schematic Unlock & Equipment System** (craft & equip unlocked safety gear: Shock Boots, Deflector Visor, Asbestos Suit, Rebreather, Gas Mask, Titanium Helmet, etc.)

---

## Milestone 3: Expanded Arsenal & Satisfying Gun Feel
- [ ] Add ore/material drops & inventory (Coal, Iron, Copper, Clay, Crystal, Tungsten, Uranium) + buried **Artifact** pickups
- [ ] Build Surface Outpost: Rocket Pad, Schematic/Weapon Workbench, Storage Depot, Radio UI
- [ ] Implement **APS-55 Automatic Pistol** (rapid fire, spread, shell rain, limestone chipping)
- [ ] Implement **TOZ-53 Trench Shotgun** (pellet cone, big craters, jump-boost recoil)
- [ ] Implement **AK-47 "Zemlebur"** (granite/ore penetration, recoil hover, iconic punch)
- [ ] Implement **ROKS-56 Flamethrower** (live liquid-fire stream, melts Permafrost & Tar-Stone, boils water to steam)
- [ ] Implement **PTRS-58 Anti-Tank Rifle** (deep basalt/bunker piercing, hitstop, massive recoil kick)
- [ ] Implement **OKB-1 Ruby Laser** (continuous beam, vaporizes Obsidian/Magma Crust, melts rock & boils water)
- [ ] Implement **BM-8 Micro-Katyusha** (optional rocket salvo for mass cavern excavation)
- [ ] Add procedural Web Audio SFX for every weapon, ricochet ping, oil sizzle, fire crackle, Geiger counter, and death klaxon

---

## Milestone 4: Subterranean Base Building & Logistics (Coarse 16×16 Grid)
- [ ] Build coarse `16×16` building grid overlay + Build Mode UI (`B`) with ghost previews & cost validation
- [ ] Add traversal & lighting structures: Timber/Steel Ladders, Floodlights, Concrete Bulkheads/Hatches
- [ ] Build Fluid Network: **Submersible Oil/Water Pumps** (absorbs fine-grid liquid pixels) + **Pipes/Junctions**
- [ ] Implement **Pipe Rupture Physics** (shooting/blasting a pipe spills raw liquid pixels back into the fine-grid world!)
- [ ] Build Power Network: **Oil-Fired Generators** + **Power Cables/Pylons** (damaged cables spark & can ignite gas/oil)
- [ ] Build Processing & Transit: **Ore Processor/Crusher**, **Oil Refinery**, **Cargo Winch/Elevator**, **Uranium Centrifuge**
- [ ] Add remaining hazard deaths & schematics: Freezing/Thermal Liner, Lava/Magma Greaves, Radiation/Lead Apron + Geiger, Steam/Thermal Visor, Electrocution/Insulated Gloves

---

## Milestone 5: Full World Stratigraphy & Landmarks
- [ ] Build multi-biome procedural world generator across all 5 underground layers + Surface Outpost:
  - [ ] Surface: 1950s Soviet Cosmodrome Outpost
  - [ ] Layer 1: Topsoil & Clay
  - [ ] Layer 2: Limestone, Pressurized Oil Lakes & Red Army Crate
  - [ ] Layer 3: Permafrost, Tar-Stone, Sunken Bunkers & Toxic Gas Caverns
  - [ ] Layer 4: Basalt, Obsidian, Crystal Caves, Uranium Veins & Magma Pockets
  - [ ] Layer 5: Brimstone, Lava Rivers, *Project Ivan Dossier* & Indestructible Hellish Crust
- [ ] Add depth gauge, minimap (explored-only), Soviet propaganda radio chatter / milestone dispatches
- [ ] Add save/load persistence (`localStorage` / compressed chunk serialization)

---

## Milestone 6: Endgame — Tsar Bomba, Tea with the Devil & Polish
- [ ] Implement **Tsar Bomba Rig** placement on the Hellish Crust + 4-module assembly progression
- [ ] Implement Tsar Bomba arming lever, 10-second Soviet countdown klaxon, screen-shattering detonation, crust destruction, and secret *Hero of the Underground* medal
- [ ] Build **The Bottom: Devil's Tea Room** (warm wooden floor, rug, round table, steaming samovar, animated pixel Devil)
- [ ] Implement **Ending Cutscene**: cosmonaut sits down, Devil pours tea, comedic dialogue exchange (with dynamic shoutouts like death count / Hero medal), slow upward pan through the player's actual dug shafts + **Credits Roll**
- [ ] Final balance pass, performance profiling (`60 FPS` check), keyboard/mouse polish, and Title Screen / Pause Menu
