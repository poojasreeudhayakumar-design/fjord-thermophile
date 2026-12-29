// Core 2D simulation for Fjord Thermophile

export const COSTS = {
  pulseHeat: 6,
  seed: 18,
  spawn: 12,
  surge: 22,
};

const SEASONS = [
  { name: "CALM TIDE", ambient: 24, iceRate: 0.45, current: 0.0 },
  { name: "GLACIAL DRIFT", ambient: 12, iceRate: 0.9, current: 18 },
  { name: "GEOTHERMAL SURGE", ambient: 34, iceRate: 0.35, current: -8 },
  { name: "ARCTIC SNAP", ambient: 4, iceRate: 1.25, current: 24 },
  { name: "FJORD EQUINOX", ambient: 28, iceRate: 0.65, current: -12 },
];

const SEASON_DURATION = 26; // seconds

export class FjordSim {
  constructor(width, height, audio) {
    this.width = width;
    this.height = height;
    this.audio = audio;
    this.mode = "menu"; // "menu" | "playing" | "paused" | "gameover"
    this.time = 0;
    this.seasonIndex = 0;
    this.seasonTimer = 0;
    this.seasonsEndured = 1;
    this.score = 0;
    this.peakColony = 1;
    this.energy = 50;
    this.maxEnergy = 100;
    this.toastText = "";
    this.toastTimer = 0;
    this.harvestingRig = null;
    this.deltaT = 0;
    this.emberCount = 0;
    this.gradientEnergy = 0;
    this.batteryA = 100;
    this.batteryB = 100;
    this.dashing = false;
    this.dashCooldown = 0;
    this.dashActiveTimer = 0;
    this.level = 1;
    this.tutorialComplete = false;
    this.tutorialStep = 0;

    this.surfaceY = 78;
    this.floorY = height - 46;

    this.player = null;
    this.vents = [];
    this.rigs = [];
    this.embers = [];
    this.doors = [];
    this.obstacles = [];
    this.bergs = [];
    this.ice = [];
    this.nutrients = [];
    this.cells = [];
    this.pulses = [];
    this.bubbles = [];
    this.snow = [];
    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
      pointerActive: false,
      pointerX: width * 0.5,
      pointerY: height * 0.5,
      dash: false,
    };

    this.reset(false);
  }

  resize(width, height) {
    const oldW = this.width || width;
    const oldH = this.height || height;
    this.width = width;
    this.height = height;
    this.surfaceY = Math.max(130, Math.min(220, height * 0.25));
    this.floorY = height - Math.max(38, height * 0.07);

    const sx = width / oldW;
    const sy = height / oldH;

    for (const v of this.vents) {
      v.x = this.clamp(v.x * sx, 90, width - 90);
      v.y = this.floorY;
    }
    for (const r of this.rigs) {
      r.x = this.clamp(r.x * sx, 110, width - 110);
      r.y = this.surfaceY + 4;
    }
    for (const c of this.cells) {
      c.x = this.clamp(c.x * sx, 30, width - 30);
      c.y = this.clamp(c.y * sy, this.surfaceY + 18, this.floorY - 12);
    }
    if (this.player) {
      this.player.x = this.clamp(this.player.x * sx, 40, width - 40);
      this.player.y = this.clamp(this.player.y * sy, this.surfaceY + 20, this.floorY - 16);
    }
  }

  reset(startPlaying = true) {
    this.time = 0;
    this.seasonIndex = 0;
    this.seasonTimer = 0;
    this.seasonsEndured = 1;
    this.score = 0;
    this.peakColony = 1;
    this.energy = 52;
    this.toastText = "";
    this.toastTimer = 0;
    this.harvestingRig = null;
    this.deltaT = 0;
    this.emberCount = 0;
    this.gradientEnergy = 0;
    this.batteryA = 100;
    this.batteryB = 100;
    this.dashing = false;
    this.dashCooldown = 0;
    this.dashActiveTimer = 0;
    this.level = 1;
    this.tutorialComplete = false;
    this.tutorialStep = 0;

    this.surfaceY = Math.max(130, Math.min(220, this.height * 0.25));
    this.floorY = this.height - Math.max(38, this.height * 0.07);

    // Pioneer player cell
    this.player = {
      x: this.width * 0.5,
      y: this.height * 0.58,
      vx: 0,
      vy: 0,
      radius: 13,
      heat: 82,
      angle: -Math.PI / 2,
      pulseCooldown: 0,
      trail: [],
    };

    // Hydrothermal vents along the fjord floor
    this.vents = [];
    const ventCount = Math.max(4, Math.min(7, Math.floor(this.width / 230)));
    for (let i = 0; i < ventCount; i++) {
      const t = (i + 0.5) / ventCount;
      const jitter = (Math.random() - 0.5) * 48;
      this.vents.push({
        x: this.clamp(t * this.width + jitter, 95, this.width - 95),
        y: this.floorY,
        width: 24 + Math.random() * 18,
        height: 28 + Math.random() * 34,
        baseHeat: 76 + Math.random() * 26,
        heat: 84,
        phase: Math.random() * Math.PI * 2,
        colonized: i === Math.floor(ventCount / 2),
        surgeTimer: 0,
        emitTimer: 0,
      });
    }

    // Floating glacier platforms carrying thermophile machines (Level 1 tutorial: 2 rigs)
    this.rigs = [];
    this.embers = [];
    const rigPositions = [0.33, 0.67];
    for (let i = 0; i < rigPositions.length; i++) {
      const rx = this.clamp(rigPositions[i] * this.width, 130, this.width - 130);
      this.rigs.push({
        x: rx,
        y: this.surfaceY + 4,
        w: 108,
        h: 18,
        heat: 68,
        targetHeat: 78,
        phase: i * 1.4,
        angle: Math.PI / 2 + (i === 0 ? -0.75 : 0.75),
        targetAngle: Math.PI / 2,
        aligned: false,
        storedEnergy: 12,
        maxEnergy: 100,
      });
    }

    // Locked auxiliary doors powered by collected cooling embers + ΔT heat-gradient energy
    this.doors = [
      {
        x: 64,
        y: this.floorY - 46,
        w: 36,
        h: 72,
        cost: 2,
        energyCost: 30,
        unlocked: false,
        openProgress: 0,
      },
      {
        x: this.width - 64,
        y: this.floorY - 46,
        w: 36,
        h: 72,
        cost: 2,
        energyCost: 30,
        unlocked: false,
        openProgress: 0,
      },
    ];

    // Submerged glacier pillars forming narrow channels (populated in Level 2+)
    this.obstacles = [];

    // Larger moving calving icebergs creating dangerous route blockages
    this.bergs = [];
    const bergCount = this.level >= 2 ? 3 : 2;
    for (let i = 0; i < bergCount; i++) {
      this.bergs.push({
        x: ((i + 0.5) / bergCount) * this.width,
        y: this.surfaceY,
        w: 84 + Math.random() * 34,
        aboveH: 38 + Math.random() * 24,
        keelH: 115 + Math.random() * 65,
        vx: (i % 2 === 0 ? 1 : -1) * (28 + this.level * 10),
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Drifting glacial ice floes
    this.ice = [];
    for (let i = 0; i < 4; i++) {
      this.spawnIce(Math.random() * this.width);
    }

    // Drifting mineral nutrients
    this.nutrients = [];
    for (let i = 0; i < 24; i++) {
      this.spawnNutrient();
    }

    // Companion thermophile cells
    this.cells = [];
    for (let i = 0; i < 7; i++) {
      this.spawnCell(
        this.player.x + (Math.random() - 0.5) * 140,
        this.player.y + (Math.random() - 0.5) * 90
      );
    }

    this.pulses = [];

    // Ambient bubbles & surface snow
    this.bubbles = [];
    for (let i = 0; i < 28; i++) {
      this.bubbles.push({
        x: Math.random() * this.width,
        y: this.surfaceY + Math.random() * (this.floorY - this.surfaceY),
        r: 1.5 + Math.random() * 3.5,
        speed: 14 + Math.random() * 26,
        wobble: Math.random() * Math.PI * 2,
      });
    }

    this.snow = [];
    for (let i = 0; i < 28; i++) {
      this.snow.push({
        x: Math.random() * this.width,
        y: Math.random() * this.surfaceY,
        r: 1 + Math.random() * 2,
        speed: 8 + Math.random() * 14,
      });
    }

    if (startPlaying) {
      this.mode = "playing";
      this.showToast("Stay near warm vents & gather minerals");
    }
  }

  get season() {
    return SEASONS[this.seasonIndex % SEASONS.length];
  }

  showToast(text, duration = 2.4) {
    this.toastText = text;
    this.toastTimer = duration;
  }

  clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  spawnIce(x = null) {
    const fromSide = Math.random() < 0.5 ? -60 : this.width + 60;
    const posX = x !== null ? x : fromSide;
    const w = 52 + Math.random() * 68;
    const h = 24 + Math.random() * 26;
    this.ice.push({
      x: posX,
      y: this.surfaceY + Math.random() * 18,
      w,
      h,
      vx: (Math.random() - 0.5) * 20 + (posX < 0 ? 18 : posX > this.width ? -18 : 0),
      depthOffset: Math.random() * 48,
      cold: 42 + Math.random() * 24,
      melt: 0,
      phase: Math.random() * Math.PI * 2,
    });
  }

  spawnNutrient(x = null, y = null, fromVent = false) {
    this.nutrients.push({
      x: x !== null ? x : 50 + Math.random() * (this.width - 100),
      y: y !== null ? y : this.surfaceY + 40 + Math.random() * (this.floorY - this.surfaceY - 80),
      vx: (Math.random() - 0.5) * 16,
      vy: fromVent ? -(28 + Math.random() * 34) : (Math.random() - 0.5) * 12,
      r: 3.5 + Math.random() * 2.5,
      value: fromVent ? 4.5 : 3.2,
      life: fromVent ? 16 : 28,
      phase: Math.random() * Math.PI * 2,
    });
  }

  spawnCell(x, y) {
    if (this.cells.length >= 65) return;
    this.cells.push({
      x: this.clamp(x, 40, this.width - 40),
      y: this.clamp(y, this.surfaceY + 20, this.floorY - 14),
      vx: (Math.random() - 0.5) * 35,
      vy: (Math.random() - 0.5) * 35,
      radius: 4.5 + Math.random() * 2.2,
      heat: 68 + Math.random() * 20,
      energy: 0.4 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      hue: 22 + Math.random() * 32,
    });
  }

  // Approximate local water temperature in °C at (x, y)
  sampleTemperature(x, y) {
    const seasonAmbient = this.season.ambient;
    const depthRatio = this.clamp((y - this.surfaceY) / Math.max(1, this.floorY - this.surfaceY), 0, 1);
    let temp = seasonAmbient - (1 - depthRatio) * 6;

    // Hydrothermal vent plumes
    for (const v of this.vents) {
      const dx = x - v.x;
      const dy = v.y - y; // positive above vent
      if (dy > -24 && dy < 420) {
        const spread = 56 + Math.max(0, dy) * 0.46;
        const horiz = Math.exp(-(dx * dx) / (2 * spread * spread));
        const vert = dy >= 0 ? Math.exp(-dy / 260) : Math.exp((dy * dy) / -350);
        const surgeBoost = v.surgeTimer > 0 ? 1.55 : 1.0;
        const matBoost = v.colonized ? 1.15 : 1.0;
        temp += v.heat * horiz * vert * surgeBoost * matBoost;
      }
    }

    // Glacial ice cooling plumes
    for (const f of this.ice) {
      const dx = x - f.x;
      const dy = y - (f.y + f.depthOffset);
      if (dy > -20 && dy < 240) {
        const spread = f.w * 0.8 + Math.max(0, dy) * 0.25;
        const horiz = Math.exp(-(dx * dx) / (2 * spread * spread));
        const vert = Math.exp(-Math.max(0, dy) / 150);
        temp -= f.cold * (1 - f.melt * 0.65) * horiz * vert;
      }
    }

    // Active thermal pulses
    for (const p of this.pulses) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < p.radius + 40) {
        const wave = Math.exp(-Math.pow(d - p.radius * 0.7, 2) / 1800);
        temp += 48 * p.alpha * wave;
      }
    }

    return temp;
  }

  triggerDash() {
    if (this.mode !== "playing") return false;
    if (this.dashCooldown > 0) return false;
    if (this.batteryA < 28 || this.batteryB < 24) {
      this.showToast("Low battery (need 28% BAT A / 24% BAT B) — recharge near a heat gradient");
      return false;
    }

    const p = this.player;
    let dx = 0;
    let dy = 0;
    if (this.input.left) dx -= 1;
    if (this.input.right) dx += 1;
    if (this.input.up) dy -= 1;
    if (this.input.down) dy += 1;

    if (dx === 0 && dy === 0) {
      if (this.input.pointerActive) {
        dx = this.input.pointerX - p.x;
        dy = this.input.pointerY - p.y;
      } else {
        dx = Math.cos(p.angle);
        dy = Math.sin(p.angle);
      }
    }

    const len = Math.hypot(dx, dy) || 1;
    p.vx += (dx / len) * 420;
    p.vy += (dy / len) * 420;

    // Instant battery consumption + cooldown (high-stakes battery challenge)
    this.batteryA = Math.max(0, this.batteryA - 28);
    this.batteryB = Math.max(0, this.batteryB - 24);
    this.dashActiveTimer = 0.25;
    this.dashCooldown = 1.25;
    this.audio?.playTone(220, 95, 0.22, 0.06, "sawtooth");
    return true;
  }

  triggerPulse(x = this.player.x, y = this.player.y) {
    if (this.mode !== "playing") return false;
    if (this.player.pulseCooldown > 0 || this.player.heat < 10) return false;

    this.player.pulseCooldown = 0.55;
    this.player.heat = Math.max(8, this.player.heat - COSTS.pulseHeat);
    this.pulses.push({
      x,
      y,
      radius: 14,
      maxRadius: 195,
      alpha: 1,
    });

    // Gently push/thaw nearby ice
    for (const f of this.ice) {
      const d = Math.hypot(f.x - x, f.y + f.depthOffset - y);
      if (d < 210) {
        f.melt = Math.min(1, f.melt + 0.32);
      }
    }

    // Warm nearby cells
    for (const c of this.cells) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < 200) {
        c.heat = Math.min(100, c.heat + 22);
      }
    }

    // Boost nearby floating thermophile rigs
    for (const r of this.rigs) {
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < 240) {
        r.heat = Math.min(100, r.heat + 28);
      }
    }

    this.audio?.pulse();
    return true;
  }

  rotateNearestRig(deltaRad) {
    if (this.mode !== "playing") return false;
    let best = null;
    let bestD = Infinity;
    for (const r of this.rigs) {
      const d = Math.hypot(r.x - this.player.x, r.y - this.player.y);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    if (!best || bestD > 300) {
      this.showToast("Swim closer to a thermophile rig to rotate (Q / E)");
      return false;
    }
    best.angle = ((best.angle + deltaRad) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const diff = Math.abs(Math.atan2(Math.sin(best.angle - best.targetAngle), Math.cos(best.angle - best.targetAngle)));
    const wasAligned = best.aligned;
    best.aligned = diff < 0.28;
    if (best.aligned && !wasAligned) {
      best.angle = best.targetAngle;
      best.heat = Math.min(100, best.heat + 20);
      this.score += 75;
      this.showToast("Rig aligned with vent! 2× ΔT harvest (+75)");
      this.audio?.activate();
    } else if (!best.aligned) {
      this.audio?.playTone(280, 320, 0.08, 0.03, "triangle");
    }
    return true;
  }

  nextLevel() {
    const targetLevel = this.level + 1;
    const savedScore = this.score;
    this.reset(true);
    this.level = targetLevel;
    this.score = savedScore;

    // Scale floating thermophile rigs for higher levels
    const count = Math.min(5, this.level + 2);
    this.rigs = [];
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      this.rigs.push({
        x: this.clamp(t * this.width, 110, this.width - 110),
        y: this.surfaceY + 4,
        w: 96,
        h: 18,
        heat: Math.max(36, 66 - this.level * 6),
        targetHeat: Math.max(44, 76 - this.level * 5),
        phase: i * 1.3,
        angle: Math.PI / 2 + (i % 2 === 0 ? -0.95 : 0.95),
        targetAngle: Math.PI / 2,
        aligned: false,
        storedEnergy: 6,
        maxEnergy: 100,
      });
    }

    // Harder auxiliary door requirements on Level 2+
    for (const d of this.doors) {
      d.cost = Math.min(4, this.level + 1);
      d.energyCost = Math.min(60, 15 + this.level * 15);
    }

    // Narrow glacier channel walls creating difficult underwater routes
    this.obstacles = [];
    const wallCount = Math.min(4, this.level + 1);
    for (let i = 0; i < wallCount; i++) {
      const wx = ((i + 1) / (wallCount + 1)) * this.width;
      const fromTop = i % 2 === 0;
      const wh = (this.floorY - this.surfaceY) * (fromTop ? 0.5 : 0.44);
      this.obstacles.push({
        x: wx,
        y: fromTop ? this.surfaceY : this.floorY - wh,
        w: 44,
        h: wh,
        fromTop,
      });
    }

    this.showToast(`Level ${this.level} — Navigate narrow glacier channels & power the exit!`, 3.6);
  }

  unlockNearestDoor() {
    if (this.mode !== "playing") return false;
    let best = null;
    let bestD = Infinity;
    for (const d of this.doors) {
      if (d.unlocked) continue;
      const dist = Math.hypot(d.x - this.player.x, d.y - this.player.y);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    if (!best || bestD > 200) {
      return false;
    }
    if (this.emberCount < best.cost) {
      this.showToast(`Need ${best.cost} cooling embers to power door (${this.emberCount}/${best.cost})`);
      return false;
    }
    if (this.energy < best.energyCost) {
      this.showToast(`Need ${best.energyCost} energy from heat gradients (${Math.floor(this.energy)}/${best.energyCost})`);
      return false;
    }
    this.emberCount -= best.cost;
    this.energy -= best.energyCost;
    best.unlocked = true;
    this.score += 200;
    this.energy = Math.min(this.maxEnergy, this.energy + 20);
    this.player.heat = Math.min(100, this.player.heat + 20);
    for (let i = 0; i < 6; i++) {
      this.spawnNutrient(best.x + (Math.random() - 0.5) * 44, best.y + (Math.random() - 0.5) * 30, true);
    }
    for (let i = 0; i < 3; i++) {
      this.spawnCell(best.x + (Math.random() - 0.5) * 30, best.y);
    }
    this.showToast("Auxiliary door opened! +200");
    this.audio?.surge();
    return true;
  }

  seedNearestVent() {
    if (this.mode !== "playing") return false;
    if (this.energy < COSTS.seed) {
      this.showToast("Need 18 nutrients to seed a vent");
      return false;
    }

    let best = null;
    let bestD = Infinity;
    for (const v of this.vents) {
      if (v.colonized) continue;
      const d = Math.hypot(v.x - this.player.x, v.y - this.player.y);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    if (!best) {
      this.showToast("All vents are already colonized!");
      return false;
    }

    this.energy -= COSTS.seed;
    best.colonized = true;
    best.surgeTimer = 3.2;
    this.score += 120;
    for (let i = 0; i < 4; i++) {
      this.spawnCell(best.x + (Math.random() - 0.5) * 40, best.y - 38 - Math.random() * 24);
    }
    this.showToast("Vent colonized! +120");
    this.audio?.seed();
    return true;
  }

  spawnSpores() {
    if (this.mode !== "playing") return false;
    if (this.energy < COSTS.spawn) {
      this.showToast("Need 12 nutrients to spawn spores");
      return false;
    }

    this.energy -= COSTS.spawn;
    const count = 4;
    for (let i = 0; i < count; i++) {
      this.spawnCell(
        this.player.x + (Math.random() - 0.5) * 44,
        this.player.y + (Math.random() - 0.5) * 44
      );
    }
    this.score += 25;
    this.showToast("Spawned 4 thermophile spores");
    this.audio?.spawn();
    return true;
  }

  surgeNearestVent() {
    if (this.mode !== "playing") return false;
    if (this.energy < COSTS.surge) {
      this.showToast("Need 22 nutrients for a vent surge");
      return false;
    }

    let best = null;
    let bestD = Infinity;
    for (const v of this.vents) {
      const d = Math.hypot(v.x - this.player.x, v.y - this.player.y);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    if (!best) return false;

    this.energy -= COSTS.surge;
    best.surgeTimer = 7.5;
    for (let i = 0; i < 8; i++) {
      this.spawnNutrient(best.x + (Math.random() - 0.5) * 28, best.y - 26, true);
    }
    this.pulses.push({
      x: best.x,
      y: best.y - 22,
      radius: 18,
      maxRadius: 260,
      alpha: 1,
    });
    this.score += 60;
    this.showToast("Geothermal vent surging!");
    this.audio?.surge();
    return true;
  }

  update(dt) {
    if (this.mode === "paused" || this.mode === "gameover") return;

    this.time += dt;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = "";
    }

    // Season progression
    if (this.mode === "playing") {
      this.seasonTimer += dt;
      if (this.seasonTimer >= SEASON_DURATION) {
        this.seasonTimer = 0;
        this.seasonIndex = (this.seasonIndex + 1) % SEASONS.length;
        this.seasonsEndured += 1;
        this.score += 100;
        this.showToast(`Tide Shift: ${this.season.name}`);
      }
    }

    // Update vents
    for (const v of this.vents) {
      v.phase += dt * 1.4;
      if (v.surgeTimer > 0) v.surgeTimer -= dt;
      v.heat = v.baseHeat + Math.sin(v.phase) * 14 + (v.surgeTimer > 0 ? 34 : 0);

      v.emitTimer -= dt;
      const emitInterval = v.surgeTimer > 0 ? 0.55 : v.colonized ? 1.55 : 2.5;
      if (v.emitTimer <= 0 && this.nutrients.length < 48) {
        v.emitTimer = emitInterval;
        this.spawnNutrient(v.x + (Math.random() - 0.5) * 24, v.y - v.height + 4, true);
      }
    }

    // Update floating thermophile rigs & target vent alignment angles
    for (const r of this.rigs) {
      r.phase += dt * 1.3;
      const seasonalShift = (this.season.ambient - 20) * 0.45;
      const desired = this.clamp(r.targetHeat + seasonalShift + Math.sin(r.phase * 0.7) * 16, 15, 98);
      r.heat += (desired - r.heat) * dt * 0.28;

      let nearestVent = null;
      let minVD = Infinity;
      for (const v of this.vents) {
        const d = Math.abs(v.x - r.x);
        if (d < minVD) {
          minVD = d;
          nearestVent = v;
        }
      }
      if (nearestVent) {
        r.targetAngle = Math.atan2(nearestVent.y - r.y, nearestVent.x - r.x);
      }

      // Per-thermophile energy collection & storage
      if (this.mode === "playing") {
        if (r.aligned) {
          r.storedEnergy = Math.min(r.maxEnergy, r.storedEnergy + (9 + r.heat * 0.1) * dt);
        } else {
          r.storedEnergy = Math.max(0, r.storedEnergy - 1.2 * dt);
        }

        // Player collects stored energy when swimming near the rig
        const dPlayer = Math.hypot(this.player.x - r.x, this.player.y - (r.y + 18));
        if (dPlayer < 130 && r.storedEnergy > 2 && this.energy < this.maxEnergy) {
          const transfer = Math.min(r.storedEnergy, 28 * dt, this.maxEnergy - this.energy);
          if (transfer > 0) {
            r.storedEnergy -= transfer;
            this.energy += transfer;
            this.score += transfer * 1.4;
          }
        }
      }

      // Periodically shed glowing cooling embers around the glacier platform
      if (this.embers.length < 24 && Math.random() < dt * (r.aligned ? 0.9 : 0.45)) {
        this.embers.push({
          x: r.x + (Math.random() - 0.5) * (r.w * 1.5),
          y: r.y + 16 + Math.random() * 54,
          vx: (Math.random() - 0.5) * 14,
          vy: 4 + Math.random() * 10,
          r: 4 + Math.random() * 2.5,
          value: 6,
          life: 14 + Math.random() * 6,
          phase: Math.random() * Math.PI * 2,
          warm: r.aligned || r.heat > 60,
        });
      }
    }

    // Update cooling embers
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const em = this.embers[i];
      em.phase += dt * 3.4;
      em.life -= dt;
      em.x += (em.vx + Math.sin(em.phase) * 10) * dt;
      em.y += em.vy * dt;
      if (em.y > this.floorY - 14 || em.life <= 0) {
        this.embers.splice(i, 1);
      }
    }

    // Animate auxiliary doors sliding open & check if player reaches the open exit
    const unlockedDoors = this.doors.filter((dr) => dr.unlocked).length;
    const allDoorsOpen = unlockedDoors === this.doors.length;
    for (const d of this.doors) {
      if (d.unlocked && d.openProgress < 1) {
        d.openProgress = Math.min(1, d.openProgress + dt * 1.4);
      }
      if (
        this.mode === "playing" &&
        d.unlocked &&
        d.openProgress > 0.65 &&
        this.player &&
        Math.hypot(this.player.x - d.x, this.player.y - d.y) < 56
      ) {
        if (this.level >= 2 && !allDoorsOpen) {
          this.showToast(`Power ALL auxiliary doors to exit! (${unlockedDoors}/${this.doors.length})`, 1.4);
        } else {
          this.score += 300;
          this.mode = "victory";
          this.showToast(`Level ${this.level} Cleared!`, 3.5);
          this.audio?.seed();
          return;
        }
      }
    }

    // Update moving calving icebergs
    for (const b of this.bergs) {
      b.phase += dt * 0.9;
      b.x += b.vx * dt;
      const minX = 110;
      const maxX = this.width - 110;
      if (b.x < minX) {
        b.x = minX;
        b.vx = Math.abs(b.vx);
      } else if (b.x > maxX) {
        b.x = maxX;
        b.vx = -Math.abs(b.vx);
      }
    }

    // Update ice floes
    const current = this.season.current;
    for (let i = this.ice.length - 1; i >= 0; i--) {
      const f = this.ice[i];
      f.phase += dt * 1.1;
      f.x += (f.vx + current * 0.55) * dt;
      f.depthOffset = 10 + Math.sin(f.phase) * 6;
      f.melt = Math.max(0, f.melt - dt * 0.04);

      if (f.melt >= 0.99 || f.x < -180 || f.x > this.width + 180) {
        this.ice.splice(i, 1);
      }
    }
    const desiredIce = Math.round(3 + this.season.iceRate * 3);
    if (this.ice.length < desiredIce && Math.random() < dt * this.season.iceRate * 0.7) {
      this.spawnIce();
    }

    // Update thermal pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += dt * 260;
      p.alpha = this.clamp(1 - p.radius / p.maxRadius, 0, 1);
      if (p.radius >= p.maxRadius) this.pulses.splice(i, 1);
    }

    // Update ambient bubbles & snow
    for (const b of this.bubbles) {
      b.wobble += dt * 2;
      b.y -= b.speed * dt;
      b.x += (Math.sin(b.wobble) * 12 + current * 0.25) * dt;
      if (b.y < this.surfaceY + 4) {
        b.y = this.floorY - Math.random() * 40;
        b.x = Math.random() * this.width;
      }
    }
    for (const s of this.snow) {
      s.y += s.speed * dt;
      s.x += (current * 0.8 + Math.sin(this.time + s.y * 0.1) * 10) * dt;
      if (s.y > this.surfaceY) {
        s.y = -4;
        s.x = Math.random() * this.width;
      }
      if (s.x < 0) s.x += this.width;
      if (s.x > this.width) s.x -= this.width;
    }

    // Update nutrients
    for (let i = this.nutrients.length - 1; i >= 0; i--) {
      const n = this.nutrients[i];
      n.phase += dt * 2.5;
      n.life -= dt;
      n.x += (n.vx + current * 0.35 + Math.sin(n.phase) * 8) * dt;
      n.y += n.vy * dt;
      n.vx *= 0.99;
      n.vy = n.vy * 0.985 + 2.2 * dt; // gently settle

      if (n.x < 20) n.x = this.width - 20;
      if (n.x > this.width - 20) n.x = 20;
      if (n.y < this.surfaceY + 14) {
        n.y = this.surfaceY + 14;
        n.vy = Math.abs(n.vy) * 0.5;
      }
      if (n.y > this.floorY - 8) {
        n.y = this.floorY - 8;
        n.vy = -4;
      }
      if (n.life <= 0) this.nutrients.splice(i, 1);
    }

    // Keep player drifting gently in menu mode
    if (this.mode === "menu") {
      this.player.x = this.width * 0.5 + Math.sin(this.time * 0.45) * 110;
      this.player.y = this.height * 0.58 + Math.cos(this.time * 0.6) * 32;
      this.updateCells(dt, false);
      return;
    }

    // Player movement (snappy keyboard & mouse response + Shift/K high-speed dash & cooldown)
    const p = this.player;
    p.pulseCooldown = Math.max(0, p.pulseCooldown - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.dashActiveTimer = Math.max(0, this.dashActiveTimer - dt);
    const wantsDash = this.dashActiveTimer > 0 || (this.input.dash && this.batteryA > 2 && this.batteryB > 2);
    this.dashing = wantsDash && (this.dashActiveTimer > 0 || this.input.up || this.input.down || this.input.left || this.input.right || this.input.pointerActive);
    const accel = this.dashing ? 1480 : 760;

    if (this.dashing) {
      // Both batteries drain rapidly during high-speed dashes
      this.batteryA = Math.max(0, this.batteryA - 42 * dt);
      this.batteryB = Math.max(0, this.batteryB - 36 * dt);
    } else {
      const recharge = this.harvestingRig ? 16 : 5.5;
      this.batteryA = Math.min(100, this.batteryA + recharge * dt);
      this.batteryB = Math.min(100, this.batteryB + recharge * 0.9 * dt);
    }
    let ax = 0;
    let ay = 0;

    if (this.input.left) ax -= 1;
    if (this.input.right) ax += 1;
    if (this.input.up) ay -= 1;
    if (this.input.down) ay += 1;

    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay);
      p.vx += (ax / len) * accel * dt;
      p.vy += (ay / len) * accel * dt;
    } else if (this.input.pointerActive) {
      const dx = this.input.pointerX - p.x;
      const dy = this.input.pointerY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const pull = Math.min(1, dist / 90);
        p.vx += (dx / dist) * accel * pull * dt;
        p.vy += (dy / dist) * accel * pull * dt;
      }
    }

    // Water drag & subtle fjord current
    p.vx += current * 0.25 * dt;
    const drag = Math.pow(0.08, dt);
    p.vx *= drag;
    p.vy *= drag;

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = this.clamp(p.x, 26, this.width - 26);
    p.y = this.clamp(p.y, this.surfaceY + 18, this.floorY - 16);

    // Collision & chill with moving calving icebergs (dangerous route blockages)
    for (const b of this.bergs) {
      const halfW = b.w * 0.44 + p.radius;
      const top = b.y - 6;
      const bot = b.y + b.keelH + p.radius;
      if (p.x > b.x - halfW && p.x < b.x + halfW && p.y > top && p.y < bot) {
        const pushLeft = Math.abs(p.x - (b.x - halfW));
        const pushRight = Math.abs(b.x + halfW - p.x);
        const pushBot = Math.abs(bot - p.y);
        const m = Math.min(pushLeft, pushRight, pushBot);
        if (m === pushLeft) {
          p.x = b.x - halfW;
          p.vx = Math.min(b.vx - 40, p.vx);
        } else if (m === pushRight) {
          p.x = b.x + halfW;
          p.vx = Math.max(b.vx + 40, p.vx);
        } else {
          p.y = bot;
          p.vy = Math.max(35, p.vy);
        }
        p.heat = Math.max(0, p.heat - 18 * dt);
        if (Math.random() < dt * 2.5) this.audio?.iceCrack();
      }
    }

    // Smooth collision with narrow glacier channel walls
    for (const o of this.obstacles) {
      const halfW = o.w * 0.5 + p.radius;
      const top = o.y - p.radius;
      const bot = o.y + o.h + p.radius;
      if (p.x > o.x - halfW && p.x < o.x + halfW && p.y > top && p.y < bot) {
        const pushLeft = Math.abs(p.x - (o.x - halfW));
        const pushRight = Math.abs(o.x + halfW - p.x);
        const pushTop = Math.abs(p.y - top);
        const pushBot = Math.abs(bot - p.y);
        const m = Math.min(pushLeft, pushRight, pushTop, pushBot);
        if (m === pushLeft) {
          p.x = o.x - halfW;
          p.vx = Math.min(0, p.vx);
        } else if (m === pushRight) {
          p.x = o.x + halfW;
          p.vx = Math.max(0, p.vx);
        } else if (m === pushTop) {
          p.y = top;
          p.vy = Math.min(0, p.vy);
        } else {
          p.y = bot;
          p.vy = Math.max(0, p.vy);
        }
      }
    }

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 8) {
      p.angle = Math.atan2(p.vy, p.vx);
    }

    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.pop();

    // Player thermal balance
    const localTemp = this.sampleTemperature(p.x, p.y);
    const targetHeat = this.clamp(localTemp * 1.15, 0, 100);
    p.heat += (targetHeat - p.heat) * dt * 0.42;

    // Player cooling ember collection
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const em = this.embers[i];
      const d = Math.hypot(em.x - p.x, em.y - p.y);
      if (d < p.radius + em.r + 22) {
        this.emberCount += 1;
        this.energy = Math.min(this.maxEnergy, this.energy + em.value);
        this.score += 18;
        p.heat = Math.min(100, p.heat + 4);
        this.embers.splice(i, 1);
        this.audio?.collect();
      }
    }

    // Player nutrient collection
    for (let i = this.nutrients.length - 1; i >= 0; i--) {
      const n = this.nutrients[i];
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < p.radius + n.r + 18) {
        this.energy = Math.min(this.maxEnergy, this.energy + n.value);
        this.score += 6;
        p.heat = Math.min(100, p.heat + 2.5);
        this.nutrients.splice(i, 1);
        this.audio?.collect();
      }
    }

    // Harvest energy from 3 concentric hot/cold heat gradient zones around floating thermophile machines
    this.harvestingRig = null;
    this.deltaT = 0;
    this.gradientTier = "";
    this.gradientMult = 1;
    for (const r of this.rigs) {
      const dx = p.x - r.x;
      const dy = p.y - (r.y + 18);
      const d = Math.hypot(dx, dy);
      if (d > 26 && d < 160) {
        const hotTemp = r.heat;
        const coldTemp = Math.max(2, this.season.ambient - 14);
        const dtVal = Math.max(0, hotTemp - coldTemp);
        const tier = d < 64 ? "CORE" : d < 112 ? "MID" : "OUTER";
        const zoneMult = tier === "CORE" ? 3.0 : tier === "MID" ? 1.5 : 0.6;
        if (dtVal > 16 && dtVal * zoneMult > this.deltaT * this.gradientMult) {
          this.deltaT = dtVal;
          this.gradientTier = tier;
          this.gradientMult = zoneMult;
          this.harvestingRig = r;
        }
      }
    }
    if (this.harvestingRig) {
      const alignMult = this.harvestingRig.aligned ? 2.2 : 0.35;
      const rate = (this.deltaT / 55) * 4.8 * this.gradientMult * alignMult;
      const gained = Math.min(rate * dt, this.maxEnergy - this.energy);
      this.energy = Math.min(this.maxEnergy, this.energy + rate * dt);
      this.gradientEnergy += Math.max(0, gained);
      this.score += rate * 0.9 * dt;
      p.heat = Math.min(100, p.heat + (this.deltaT * 0.06 * alignMult) * dt);
    }

    // Level 1 Tutorial progress tracking
    if (this.mode === "playing" && this.level === 1 && !this.tutorialComplete) {
      const alignedCount = this.rigs.filter((r) => r.aligned).length;
      if (alignedCount < this.rigs.length) {
        this.tutorialStep = 1;
      } else if (this.energy < 85) {
        this.tutorialStep = 2;
      } else {
        this.tutorialStep = 3;
        this.tutorialComplete = true;
        this.score += 250;
        this.showToast("Level 1 Complete! +250 — Unlock doors (F) & expand your colony!", 4.5);
        this.audio?.surge();
      }
    }

    // Passive score from colonized vents & colony size
    const colonizedCount = this.vents.filter((v) => v.colonized).length;
    this.score += (colonizedCount * 1.8 + this.cells.length * 0.28) * dt;
    this.peakColony = Math.max(this.peakColony, this.cells.length + 1);

    this.updateCells(dt, true);

    // Lose condition
    if (p.heat <= 1.2) {
      p.heat = 0;
      this.mode = "gameover";
      this.showToast("Your core froze out in the fjord", 3.5);
    }
  }

  updateCells(dt, isPlaying) {
    const p = this.player;
    const current = this.season.current;

    for (let i = this.cells.length - 1; i >= 0; i--) {
      const c = this.cells[i];
      c.phase += dt * 4.2;

      // Seek player slightly + nearest warm vent
      let tx = p.x;
      let ty = p.y;
      let bestScore = Infinity;

      for (const v of this.vents) {
        const d = Math.hypot(v.x - c.x, v.y - 70 - c.y);
        const weight = v.colonized ? 0.72 : 1.0;
        if (d * weight < bestScore) {
          bestScore = d * weight;
          tx = v.x + Math.sin(this.time + c.phase * 0.2) * 58;
          ty = v.y - 75 - Math.abs(Math.cos(c.phase * 0.15)) * 75;
        }
      }

      // If player is nearby, orbit gently
      const dp = Math.hypot(p.x - c.x, p.y - c.y);
      if (dp < 210) {
        tx = p.x;
        ty = p.y;
      }

      const dx = tx - c.x;
      const dy = ty - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      c.vx += (dx / dist) * 65 * dt;
      c.vy += (dy / dist) * 65 * dt;

      // Soft separation
      for (let j = 0; j < this.cells.length; j++) {
        if (i === j) continue;
        const o = this.cells[j];
        const sx = c.x - o.x;
        const sy = c.y - o.y;
        const sd = Math.hypot(sx, sy);
        if (sd > 0 && sd < 24) {
          c.vx += (sx / sd) * 90 * dt;
          c.vy += (sy / sd) * 90 * dt;
        }
      }

      c.vx += current * 0.2 * dt;
      const drag = Math.pow(0.18, dt);
      c.vx *= drag;
      c.vy *= drag;
      c.x = this.clamp(c.x + c.vx * dt, 24, this.width - 24);
      c.y = this.clamp(c.y + c.vy * dt, this.surfaceY + 18, this.floorY - 12);

      if (!isPlaying) continue;

      // Thermal survival
      const temp = this.sampleTemperature(c.x, c.y);
      const target = this.clamp(temp * 1.15, 0, 100);
      c.heat += (target - c.heat) * dt * 0.35;

      // Grazing nutrients
      for (let k = this.nutrients.length - 1; k >= 0; k--) {
        const n = this.nutrients[k];
        if (Math.hypot(n.x - c.x, n.y - c.y) < c.radius + n.r + 12) {
          this.energy = Math.min(this.maxEnergy, this.energy + n.value * 0.65);
          c.energy += 0.45;
          c.heat = Math.min(100, c.heat + 8);
          this.score += 3;
          this.nutrients.splice(k, 1);
          break;
        }
      }

      // Autonomous reproduction when warm & fed
      if (c.energy >= 1.25 && c.heat > 48 && this.cells.length < 65) {
        c.energy -= 0.75;
        this.spawnCell(c.x + (Math.random() - 0.5) * 18, c.y + (Math.random() - 0.5) * 18);
      }

      // Freeze loss
      if (c.heat <= 1) {
        this.cells.splice(i, 1);
      }
    }
  }
}
