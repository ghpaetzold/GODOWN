# GODOWN — Game Design Document

> **Premise:** It is 1957. The Soviet Union isn't just aiming for space—it is also sending expendable cosmonauts *straight down* into the Earth with unlimited-ammo firearms to see what lies beneath. Dig with gunfire, die in absurd physics accidents, learn safety schematics from every corpse, build subterranean oil & ore infrastructure, detonate the Tsar Bomba on the floor of Hell, and share a quiet cup of tea with the Devil.

---

## 1. Visual Style, Tone & Core Loop

- **Art Style:** Tiny, readable pixel-art sprites (cosmonaut ~10×14 px, guns ~6–12 px) rendered crisp (`image-rendering: pixelated`) against a high-density falling-sand particle world.
- **Palette & UI Tone:** 1950s Soviet industrial space-race aesthetic—muted olive, steel gray, safety ochre, crimson propaganda accents, stamped bureaucratic forms, analog gauges, and typewriter fonts.
- **Core Loop:**
  1. **Deploy** from the surface rocket pad with unlimited ammo and limited downward vision.
  2. **Shoot to Dig** through layered soil, rock, fluids, gases, and hazards using physics-driven guns.
  3. **Die Hilariously** (ricochet, oil fire, fall damage, toxic gas, drowning, crushing, lava, radiation).
  4. **Learn by Dying:** Each *new* cause of death triggers a Soviet Safety Directive, permanently unlocking a countermeasure schematic.
  5. **Corpse Run:** The next numbered cosmonaut (`Comrade #02`, `#03`, …) drops in with all unlocked schematics/buildings intact and can recover dropped materials from the previous body.
  6. **Build Infrastructure:** Route pipes, oil pumps, generators, cables, lifts, and ore processors down your shafts to fuel deeper expeditions and craft stronger guns.
  7. **Endgame:** Assemble and detonate the **Tsar Bomba** on the indestructible Hellish Crust, drop into the cavern below, and watch the **Tea with the Devil** ending cutscene + credits.

---

## 2. Tech Stack & Core Architecture

- **Frontend / Engine:** TypeScript + Vite + HTML5 Canvas / WebGL2 (zero-install browser play, instant iteration, easily wrappable for desktop later).
- **World Simulation:** Chunked falling-sand cellular automata (`64×64` pixel chunks with active/sleep flags and dirty rects) stored in flat typed arrays (`Uint8Array` / `Uint16Array`) for 60 FPS performance.
- **Dual-Grid Infrastructure:** Coarse building grid (`16×16` world pixels per machine/pipe tile) overlaid on the fine falling-sand pixel grid:
  - Pumps absorb fine-grid fluid pixels into pressurized pipe networks.
  - Shooting or blowing up a pipe ruptures it, spilling live fluid particles back into the fine pixel simulation.
- **Projectile & Physics Engine:** Sub-stepped ray-marched bullets (no tunneling), surface-normal ricochets off hard rock, recoil impulse (shooting downward slows falls / boosts jumps), ejected shell casings as live particles.
- **Lighting & Fog of War:** Helmet flashlight cone + radial ambient glow + emissive materials (fire, lava, lasers, uranium, powered worklights) + persistent explored-area fog memory.
- **Audio:** Procedural Web Audio API synthesizer + layered retro/industrial SFX (distinct gun punch, shell clinks, bubbling oil, fire roar, Geiger clicks, Soviet radio chimes, Tsar Bomba klaxon).

---

## 3. Weapon Arsenal & Unlock Progression

All firearms have **unlimited ammo** (powered by Soviet industrial determination). Every weapon has a distinct tactile feel, recoil profile, material penetration tier, and comedic way to get yourself killed.

| Tier | Weapon | How to Unlock | Penetration / Digging Role | Feel & Special Physics | Primary Self-Kill Hazard |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0 (Start)** | **PM-51 "Iskra" Pistol** | Starting gear | Breaks **Dirt, Sand, Clay, Coal**. Ricochets off Stone/Granite. | Snappy semi-auto, light kick, hot sparks can ignite oil/gas. | Ricocheting off shallow granite right into your own visor. |
| **1** | **APS-55 Auto Pistol** | Craft: `Iron + Copper` | Rapidly shreds soft layers; chips **Limestone / Shale**. | High fire rate, wide spread, bouncy brass casings everywhere. | Spraying rock in a tight shaft → instant bullet blender. |
| **2** | **TOZ-53 Trench Shotgun** | Craft: `Iron + Refined Oil + Copper` | Blasts wide tunnels through dirt/shale/brittle crystal; clears debris fast. | Huge boom, heavy screen shake, **strong downward recoil acts as fall-brake / jump boost**. | Firing near natural gas or blasting out the floor beneath your own feet. |
| **3** | **AK-47 "Zemlebur"** | Artifact: *Buried Red Army Crate* (Layer 2) + Craft: `Steel + Refined Oil` | Cleanly chews **Granite, Limestone, Iron & Copper Veins**. Only glancing angles ricochet. | Iconic rhythmic full-auto, controllable recoil hover, relentless carving speed. | Over-digging straight down into an unseen oil lake or abyss. |
| **4** | **ROKS-56 "Gorynych" Flamethrower** | Artifact: *Igniter Coil* (Layer 3) + Craft: `Steel + Pressurized Oil` | Melts **Permafrost, Tar-Bound Stone, Petrified Roots**; boils water into steam; ignites oil/gas. | Streams live burning liquid-fire particles that splash, pool, and drip down shafts. | Setting a whole oil cavern ablaze while standing inside it. |
| **5** | **PTRS-58 Anti-Tank Rifle** | Artifact: *Ordnance Dossier* (Layer 3–4) + Craft: `Tungsten + Steel + Refined Fuel` | Punches deep straight bores through **Basalt, Armored Bunker Walls, Dense Ore**. | Massive hitstop, thunderous report, violent recoil launches you upward/back. | Collapsing heavy rock ceilings onto your head. |
| **6** | **OKB-1 "Luch" Ruby Laser** | Artifact: *Anomalous Ruby Prism* (Layer 4) + Craft: `Uranium + Crystal + Power Capacitor` | Vaporizes **Obsidian, Uranium Veins, Magma Crust** with zero ricochet; superheats rock into dripping lava. | Continuous sci-fi crimson beam, glowing melt trails, Tesla hum. | Boiling underground water into scalding steam blasts or melting a lava pocket above you. |
| **6B (Optional)** | **BM-8 Micro-Katyusha** | Artifact: *Guidance Tube* (Layer 4) + Craft: `Steel + Refined Fuel + Tungsten` | Carves huge caverns through rock & basalt for building deep bases / bomb rig. | Salvo of whistling mini-rockets with thick smoke trails and huge craters. | Point-blank rocket detonation in a narrow tunnel. |
| **Endgame** | **RDS-220 "Tsar Bomba"** *(Deployable Device)* | Artifact: *Project Ivan Dossier* (Layer 5) + Craft: `Enriched Uranium + Heavy Water + Steel Casing + Detonator` | **Only force capable of breaking the Hellish Crust** at the bottom of the world. | Multi-part assembly on the crust, 10-second Soviet klaxon countdown, screen-shattering whiteout blast. | Failing to evacuate (awards secret *Hero of the Underground* medal!). |

---

## 4. Death-Driven Schematic Unlock Tree ("Ministry of Safety Directives")

The first time a cosmonaut dies to a specific `CauseOfDeath`, the **Ministry of Subterranean Safety** files an incident report and immediately unlocks a permanent schematic. Future cosmonauts can craft and equip it (once crafted or equipped in the loadout locker, it protects you permanently or until replaced/upgraded).

| # | Cause of Death (`CauseOfDeath`) | Soviet Incident Report Quip | Unlocked Schematic | Crafting Cost | Effect |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Fall Damage** | *"Excessive Gravitational Enthusiasm."* | **Pneumatic Shock Boots** | `Iron + Rubber/Oil` | Eliminates fall damage and cushions hard landings. |
| 2 | **Bullet Ricochet** | *"Unauthorized Friendly Fire Against Self."* | **Deflector Visor & Flak Collar** | `Iron + Copper` | Negates damage from your own ricocheted rounds. |
| 3 | **Oil / Fire Burn** | *"Unsanctioned Combustion of State Petroleum."* | **Woven Asbestos Suit** | `Clay + Refined Oil` | Full fire immunity; drastically slows heat buildup. |
| 4 | **Drowning (Oil / Water)** | *"Submersion Without Naval Clearance."* | **Closed-Circuit Rebreather** | `Copper + Refined Oil` | Infinite air while submerged + improved swim propulsion. |
| 5 | **Toxic Gas** | *"Inhalation of Unregistered Subterranean Vapors."* | **GP-5 Soviet Gas Mask** | `Coal + Rubber/Oil` | Full toxic gas & smoke immunity + clearer visibility in fumes. |
| 6 | **Crushed by Falling Rock** | *"Unapproved Geological Compression."* | **Titanium Dome Helmet** | `Steel` | Blocks falling debris damage and crumbles loose overhead grit. |
| 7 | **Explosion Blast** | *"Premature Demolition Protocol."* | **Bunker Blast Harness** | `Steel + Tungsten` | 80% blast damage reduction + heavy knockback damping. |
| 8 | **Permafrost / Freezing** | *"Insufficient Ideological Warmth."* | **Radioisotope Thermal Liner** | `Copper + Coal` | Prevents cold slowness and hypothermia in Permafrost layer. |
| 9 | **Lava / Magma** | *"Direct Contact with Molten Mantle."* | **Tungsten-Ceramic Magma Greaves** | `Tungsten + Crystal` | Allows surviving lava contact & molten splash long enough to escape. |
| 10 | **Radiation Poisoning** | *"Glowing Beyond Acceptable Norms."* | **Lead-Lined Apron & Geiger Counter** | `Steel + Crystal` | Blocks radiation damage + audible Geiger clicks detect Uranium through rock. |
| 11 | **Steam Scalding** | *"Uncontrolled Samovar Conditions."* | **Pressure-Sealed Thermal Visor** | `Crystal + Steel` | Immunity to boiling steam vents and laser-boiled water bursts. |
| 12 | **Electrocution** | *"Improper Grounding of State Apparatus."* | **Insulated High-Voltage Gloves** | `Rubber/Oil + Copper` | Immunity to damaged power cables/arcs + faster machine repairs. |
| ★ | **Tsar Bomba Detonation** *(Secret)* | *"Heroic Proximity to Ultimate Progress."* | **Hero of the Underground Medal** | Free (Badge) | Gold star worn on all future cosmonauts + extra dialogue from the Devil. |

### Corpse Run Mechanics
- Every deceased cosmonaut becomes a persistent **Corpse Entity** with physics (can sink, float in oil, or be knocked down shafts by explosions).
- Corpses hold **100% of the unbanked ores/artifacts** they were carrying.
- A faint compass pip / depth readout on the HUD points to your most recent unrecovered corpse (and older ones remain as comedic environmental storytelling!).
- Standing near a corpse and pressing `E` retrieves all materials and logs *"State Property Reclaimed."*

---

## 5. Infrastructure & Base-Building Tree (Coarse 16×16 Grid)

Built via Build Mode (`B` / right-click toolbar) to solve real logistical bottlenecks as shafts get deeper and power-hungry:

| Category | Structure | Unlock Requirement | Inputs / Outputs | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Traversal** | **Timber / Steel Ladder** | Available at start | None | Fast vertical climbing up deep shafts (bullets can shoot through timber; steel resists low-tier rounds). |
| **Traversal** | **Cargo Winch / Elevator** | `Steel + Power` | Requires `5 kW` | High-speed vertical shaft lift for cosmonaut & heavy Tsar Bomba modules. |
| **Lighting** | **Floodlight / Worklamp** | `Copper` | Optional `1 kW` (brighter powered) | Permanently illuminates excavated shafts & caverns. |
| **Fluids** | **Oil Pipe / Junction** | `Iron` | Transports Oil / Water | Routes pumped fluids between depths. **Destructible**—shooting a pipe spills live fluid pixels! |
| **Fluids** | **Submersible Pump** | `Iron + Copper` | `2 kW` + nearby fine-grid fluid → Pressurized Pipe | Sucks crude oil or water out of flooded pockets to drain shafts and feed generators/refineries. |
| **Power** | **Oil Generator** | `Iron + Copper` | Piped Crude Oil → `15 kW` | Generates electricity for deep infrastructure. |
| **Power** | **Power Cable / Pylon** | `Copper` | Routes `kW` | Carries electricity down your tunnels (damaged cables spark and can ignite gas/oil!). |
| **Processing** | **Ore Processor / Crusher** | `Steel + Copper` | `5 kW` + Raw Ores → Refined Ingots | Doubles ingot yield vs. hand-smelting and unlocks Steel & Tungsten smelting. |
| **Processing** | **Oil Refinery** | `Steel + Pipes` | `5 kW` + Crude Oil → Refined Oil / Fuel / Rubber | Produces fuel/rubber needed for Flamethrower, Rockets, Boots, and Gas Mask. |
| **Containment** | **Concrete Bulkhead / Hatch** | `Clay + Iron` | None | Seals off pressurized oil lakes, toxic gas pockets, or lava flows. |
| **Late-Game** | **Uranium Centrifuge** | `Tungsten + Power` | `15 kW` + Uranium Ore + Water → `Enriched Uranium + Heavy Water` | Produces the nuclear payload components for the Tsar Bomba. |
| **Endgame** | **Tsar Bomba Rig** | *Project Ivan Dossier* | 4 Bomb Modules | Placed directly on the Hellish Crust to assemble and detonate the Tsar Bomba. |

---

## 6. World Stratigraphy (Depth Layers)

The world is a tall vertical shaft-world (e.g., `1024 px` wide × `4096+ px` deep, divided into `64×64` chunks) with handcrafted landmarks mixed into procedural cave/pocket generation:

| Depth Band | Layer Name | Dominant Materials | Ores & Artifacts | Signature Hazards |
| :--- | :--- | :--- | :--- | :--- |
| **0 m** | **Surface: Cosmodrome Outpost** | Snow, Concrete, Launch Pad | Rocket Pad, Workbench, Locker, Radio | Safe zone; surface depot for banking materials & building initial refinery. |
| **0 – 120 m** | **Layer 1: Topsoil & Clay** | Dirt, Sand, Clay, Loose Pebbles | Coal, Iron Ore, small Water pockets | Fall damage down deep shafts, early shallow rock ricochets. |
| **120 – 300 m** | **Layer 2: Limestone & Oil Shale** | Limestone, Granite, Crude Oil, Natural Gas | Copper, Iron, **Crude Oil lakes**, *Red Army Crate (AK-47)* | Pressurized oil flooding, oil fires, frequent bullet ricochets, drowning. |
| **300 – 520 m** | **Layer 3: Permafrost & Sunken Bunkers** | Permafrost Ice, Tar-Stone, Rusted Steel, Toxic Gas | Steel scrap, Coal, Oil, *Igniter Coil (Flamethrower)*, *Ordnance Dossier (PTRS-58)* | Freezing cold, dense toxic gas pockets, tar-sealed chambers requiring Flamethrower, crumbling bunker ceilings. |
| **520 – 780 m** | **Layer 4: Basalt & Radioactive Abyss** | Basalt, Obsidian, Crystal Veins, Magma, Water | **Tungsten, Crystal, Uranium**, *Ruby Prism (Laser)*, *Guidance Tube (Katyusha)* | Radiation poisoning, steam explosions, deep lava pockets, hard basalt walls. |
| **780 – 900 m** | **Layer 5: The Hellish Crust** | Brimstone, Lava Lakes, Indestructible Hellstone Floor | High-grade Uranium, *Project Ivan Dossier (Tsar Bomba)* | Extreme heat, lava rivers, indestructible bedrock barrier. |
| **900 m+** | **The Bottom: Devil's Tea Room** | Warm Wood Floor, Persian Rug, Tea Table, Samovar, Warm Lamp | *(No combat)* | **Ending Cutscene!** |

---

## 7. Materials & Cellular Automata Rules

| Material | Category | Density | Hardness (Min Gun Tier) | Special Reactions |
| :--- | :--- | :---: | :---: | :--- |
| **Air** | Empty | 0 | — | Conducts light and projectiles. |
| **Dirt / Sand** | Powder / Soft Solid | 50 | 0 (Pistol) | Sand falls in piles; dirt holds shape until chipped. |
| **Clay** | Soft Solid | 55 | 0 (Pistol) | Slightly tougher than dirt; useful for Asbestos Suit / Concrete. |
| **Limestone / Shale** | Medium Rock | 70 | 1–2 (Auto/Shotgun/AK) | Pistol rounds ricochet; heavier rounds shatter it. |
| **Granite / Basalt** | Hard Rock | 85 | 3 (AK-47 / PTRS) | High ricochet angle; spawns heavy falling debris chunks. |
| **Permafrost / Tar-Stone** | Special Solid | 75 | 4 (Flamethrower melts) | Resists bullets; melts into Water or Burning Tar under fire. |
| **Obsidian / Magma Crust** | Extreme Solid | 95 | 6 (Laser) | Deflects ballistic rounds; melts under Laser beam. |
| **Hellstone Crust** | Indestructible | 100 | Tsar Bomba only | Immune to all guns; cracked open by Tsar Bomba detonation. |
| **Water** | Liquid | 20 | — | Extinguishes fire; boils to **Steam** on lava/flamethrower/laser; freezes near permafrost. |
| **Crude Oil** | Liquid | 15 | — | Floats on water; viscous (slows movement); **highly flammable**; pumpable into pipes. |
| **Lava / Magma** | Liquid | 40 | — | Emits bright orange glow; ignites oil/wood; cools into Obsidian when touching water. |
| **Toxic Gas** | Gas | -5 | — | Drifts slowly/pools in low caves; drains health without Gas Mask; mildly explosive. |
| **Natural Gas** | Gas | -10 | — | Rises to cave ceilings; **violently explosive** on any spark or muzzle flash! |
| **Fire / Smoke / Steam** | Reaction | -15 to -20 | — | Short-lived; Fire spreads to Oil/Gas/Wood and emits light; Steam scalds and condenses. |

---

## 8. Endgame: Tsar Bomba & Tea with the Devil

1. **Discovery:** Reaching the Hellish Crust (`~900 m`) shows bullets, lasers, and rockets bouncing harmlessly off glowing obsidian-brimstone runes. Scanning/finding the *Project Ivan Dossier* reveals the only solution: **RDS-220 Tsar Bomba**.
2. **Assembly:** Build the **Tsar Bomba Rig** on the crust and deliver/craft the 4 modules (`Steel Casing`, `Enriched Uranium Core`, `Heavy Water Moderator`, `Detonator Assembly`).
3. **Detonation:** Pull the arming lever. A red Soviet countdown timer (`10.0s`) and klaxon blare as the camera shakes.
   - If you escape up the lift/shaft behind a bulkhead → you survive and descend into the crater.
   - If you stay next to it → you vaporize gloriously, earn the **Hero of the Underground Medal**, and the next cosmonaut rides down into the newly blown chasm!
4. **The Tea Room Cutscene:**
   - Dropping through the shattered Hellish Crust, the fiery gloom suddenly gives way to a cozy, warmly lit room with wooden floorboards, a patterned rug, a small round table, a steaming brass **samovar**, and a tiny pixel-art **Devil** calmly sipping tea.
   - Controls hand over to a scripted pixel-art cutscene: the cosmonaut dust themselves off, walks over, takes a seat opposite the Devil.
   - The Devil pours a steaming cup of tea from the samovar and slides it across the table.
   - Short comedic dialogue exchange (text bubbles + gentle warm music) about the sheer stubbornness of shooting through the entire Earth's crust with a pistol and a nuclear bomb, followed by the two clinking cups and chatting as the camera slowly pans up through the entire vertical shaft you dug—showing all your pipes, lights, abandoned corpses, and caverns—while the **Credits** roll.
