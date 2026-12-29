import { FjordAudio } from "./audio.js";
import { COSTS, FjordSim } from "./sim.js";
import { renderFjord } from "./render.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const hudTop = document.getElementById("hud-top");
const hudBottom = document.getElementById("hud-bottom");
const overlayStart = document.getElementById("overlay-start");
const overlayPause = document.getElementById("overlay-pause");
const overlayVictory = document.getElementById("overlay-victory");
const overlayGameOver = document.getElementById("overlay-gameover");
const toastEl = document.getElementById("toast");

const statColony = document.getElementById("stat-colony");
const statHeat = document.getElementById("stat-heat");
const barHeat = document.getElementById("bar-heat");
const statEnergy = document.getElementById("stat-energy");
const barEnergy = document.getElementById("bar-energy");
const statBatA = document.getElementById("stat-bata");
const barBatA = document.getElementById("bar-bata");
const statBatB = document.getElementById("stat-batb");
const barBatB = document.getElementById("bar-batb");
const statSeason = document.getElementById("stat-season");
const statTimer = document.getElementById("stat-timer");
const statDoors = document.getElementById("stat-doors");
const statEmbers = document.getElementById("stat-embers");
const statScore = document.getElementById("stat-score");

const endScore = document.getElementById("end-score");
const endPeak = document.getElementById("end-peak");
const endSeason = document.getElementById("end-season");

const victoryTitle = document.getElementById("victory-title");
const winScore = document.getElementById("win-score");
const winLevel = document.getElementById("win-level");
const winColony = document.getElementById("win-colony");
const btnNextLevel = document.getElementById("btn-next-level");
const btnRestartWin = document.getElementById("btn-restart-win");

const btnStart = document.getElementById("btn-start");
const btnInstructions = document.getElementById("btn-instructions");
const instructionsBox = document.getElementById("instructions-box");
const btnLvl1 = document.getElementById("btn-lvl-1");
const btnLvl2 = document.getElementById("btn-lvl-2");
const btnPause = document.getElementById("btn-pause");
const btnResume = document.getElementById("btn-resume");
const btnRestart = document.getElementById("btn-restart");
const btnRestartPause = document.getElementById("btn-restart-pause");
const btnMenuWin = document.getElementById("btn-menu-win");
const btnMenuOver = document.getElementById("btn-menu-over");
const btnMute = document.getElementById("btn-mute");

const btnPulse = document.getElementById("btn-pulse");
const btnSeed = document.getElementById("btn-seed");
const btnSpawn = document.getElementById("btn-spawn");
const btnSurge = document.getElementById("btn-surge");

const audio = new FjordAudio();
const sim = new FjordSim(window.innerWidth, window.innerHeight, audio);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sim.resize(w, h);
}

window.addEventListener("resize", resize);
resize();

function syncOverlays() {
  const playing = sim.mode === "playing";
  const paused = sim.mode === "paused";
  const menu = sim.mode === "menu";
  const win = sim.mode === "victory";
  const over = sim.mode === "gameover";

  hudTop.classList.toggle("hidden", menu);
  hudBottom.classList.toggle("hidden", menu || over || win);
  overlayStart.classList.toggle("hidden", !menu);
  overlayPause.classList.toggle("hidden", !paused);
  overlayVictory.classList.toggle("hidden", !win);
  overlayGameOver.classList.toggle("hidden", !over);

  if (win) {
    victoryTitle.textContent = `Level ${sim.level} Complete!`;
    winScore.textContent = Math.floor(sim.score).toString();
    winLevel.textContent = String(sim.level);
    winColony.textContent = String(sim.cells.length + 1);
  }

  if (over) {
    endScore.textContent = Math.floor(sim.score).toString();
    endPeak.textContent = sim.peakColony.toString();
    endSeason.textContent = sim.seasonsEndured.toString();
  }
  btnPause.textContent = paused ? "▶" : "⏸";
  if (playing) btnPause.title = "Pause (P)";
}

function startGame() {
  audio.unlock();
  sim.reset(true);
  syncOverlays();
}

function togglePause() {
  if (sim.mode === "playing") sim.mode = "paused";
  else if (sim.mode === "paused") sim.mode = "playing";
  syncOverlays();
}

function toggleMute() {
  audio.unlock();
  const muted = audio.toggleMute();
  btnMute.textContent = muted ? "🔇" : "🔊";
}

// Buttons
btnStart.addEventListener("click", startGame);
btnInstructions.addEventListener("click", () => {
  instructionsBox.classList.toggle("hidden");
});
btnLvl1.addEventListener("click", () => {
  audio.unlock();
  sim.level = 1;
  sim.reset(true);
  syncOverlays();
});
btnLvl2.addEventListener("click", () => {
  audio.unlock();
  sim.level = 1;
  sim.nextLevel();
  syncOverlays();
});
function goToMainMenu() {
  audio.unlock();
  sim.level = 1;
  sim.reset(false);
  sim.mode = "menu";
  syncOverlays();
}

btnMenuWin.addEventListener("click", goToMainMenu);
btnMenuOver.addEventListener("click", goToMainMenu);
btnRestart.addEventListener("click", startGame);
btnRestartPause.addEventListener("click", startGame);
btnRestartWin.addEventListener("click", startGame);
btnNextLevel.addEventListener("click", () => {
  audio.unlock();
  sim.nextLevel();
  syncOverlays();
});
btnPause.addEventListener("click", togglePause);
btnResume.addEventListener("click", togglePause);
btnMute.addEventListener("click", toggleMute);

btnPulse.addEventListener("click", () => {
  audio.unlock();
  sim.triggerPulse();
});
btnSeed.addEventListener("click", () => {
  audio.unlock();
  sim.seedNearestVent();
});
btnSpawn.addEventListener("click", () => {
  audio.unlock();
  sim.spawnSpores();
});
btnSurge.addEventListener("click", () => {
  audio.unlock();
  sim.surgeNearestVent();
});

// Keyboard controls
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
    e.preventDefault();
  }
  if (k === "w" || k === "arrowup") sim.input.up = true;
  if (k === "s" || k === "arrowdown") sim.input.down = true;
  if (k === "a" || k === "arrowleft") sim.input.left = true;
  if (k === "d" || k === "arrowright") sim.input.right = true;
  if (k === "shift") sim.input.dash = true;

  if (e.repeat) return;

  if (k === " ") {
    audio.unlock();
    if (sim.mode === "menu") startGame();
    else sim.triggerPulse();
  } else if (k === "shift" || k === "k") {
    audio.unlock();
    sim.triggerDash();
  } else if (k === "1") {
    audio.unlock();
    sim.seedNearestVent();
  } else if (k === "2") {
    audio.unlock();
    sim.spawnSpores();
  } else if (k === "3") {
    audio.unlock();
    sim.surgeNearestVent();
  } else if (k === "q") {
    audio.unlock();
    sim.rotateNearestRig(-0.22);
  } else if (k === "e") {
    audio.unlock();
    sim.rotateNearestRig(0.22);
  } else if (k === "f") {
    audio.unlock();
    sim.unlockNearestDoor();
  } else if (k === "p") {
    togglePause();
  } else if (k === "m") {
    toggleMute();
  }
});

window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (k === "w" || k === "arrowup") sim.input.up = false;
  if (k === "s" || k === "arrowdown") sim.input.down = false;
  if (k === "a" || k === "arrowleft") sim.input.left = false;
  if (k === "d" || k === "arrowright") sim.input.right = false;
  if (k === "shift") sim.input.dash = false;
});

// Pointer / touch drag + click pulse
canvas.addEventListener("pointerdown", (e) => {
  audio.unlock();
  if (sim.mode !== "playing") return;
  sim.input.pointerActive = true;
  sim.input.pointerX = e.clientX;
  sim.input.pointerY = e.clientY;
  sim.triggerPulse(sim.player.x, sim.player.y);
});

canvas.addEventListener("pointermove", (e) => {
  if (!sim.input.pointerActive) return;
  sim.input.pointerX = e.clientX;
  sim.input.pointerY = e.clientY;
});

window.addEventListener("pointerup", () => {
  sim.input.pointerActive = false;
});

window.addEventListener("pointercancel", () => {
  sim.input.pointerActive = false;
});

window.addEventListener("blur", () => {
  sim.input.up = false;
  sim.input.down = false;
  sim.input.left = false;
  sim.input.right = false;
  sim.input.pointerActive = false;
});

function updateHUD() {
  const heat = Math.round(sim.player.heat);
  const energy = Math.floor(sim.energy);

  statColony.textContent = String(sim.cells.length + 1);
  statHeat.textContent = `${heat}°C`;
  barHeat.style.width = `${Math.max(0, Math.min(100, heat))}%`;
  statEnergy.textContent = String(energy);
  barEnergy.style.width = `${Math.max(0, Math.min(100, (energy / sim.maxEnergy) * 100))}%`;
  const batA = Math.round(sim.batteryA);
  const batB = Math.round(sim.batteryB);
  statBatA.textContent = `${batA}%`;
  barBatA.style.width = `${batA}%`;
  statBatB.textContent = `${batB}%`;
  barBatB.style.width = `${batB}%`;
  statSeason.textContent = sim.season.name;
  const mins = String(Math.floor(sim.time / 60)).padStart(2, "0");
  const secs = String(Math.floor(sim.time % 60)).padStart(2, "0");
  statTimer.textContent = `${mins}:${secs}`;
  const openDoors = sim.doors.filter((d) => d.unlocked).length;
  statDoors.textContent = `DOORS ${openDoors}/${sim.doors.length}`;
  statEmbers.textContent = `◆ ${sim.emberCount || 0}`;
  statScore.textContent = String(Math.floor(sim.score));

  btnSeed.disabled = energy < COSTS.seed;
  btnSpawn.disabled = energy < COSTS.spawn;
  btnSurge.disabled = energy < COSTS.surge;

  if (sim.toastText) {
    toastEl.textContent = sim.toastText;
    toastEl.classList.remove("hidden");
  } else {
    toastEl.classList.add("hidden");
  }
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  const prevMode = sim.mode;
  sim.update(dt);
  if (sim.mode !== prevMode) syncOverlays();

  renderFjord(ctx, sim);
  if (sim.mode !== "menu") updateHUD();

  requestAnimationFrame(loop);
}

syncOverlays();
requestAnimationFrame(loop);
