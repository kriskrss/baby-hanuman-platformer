"use strict";
/* Baby Hanuman: Jungle of Kishkindha
   A one-level hand-drawn 2D platformer. Vanilla JS + canvas, no build step.
   Run with any static server, e.g. `python3 -m http.server`. */

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const VIEW_W = 960, VIEW_H = 540;
const WORLD_W = 7000;
const GRAV = 2050;

/* ------------------------------------------------------------------ assets */
const SPRITES = {};
const SPRITE_NAMES = [
  "hanuman-idle", "hanuman-run", "hanuman-jump", "hanuman-fall",
  "hanuman-attack", "hanuman-hurt", "thorn-vine", "cobra", "bee", "langur",
  "vine", "stone-platform", "diya-shrine", "mango", "lotus", "temple-door",
  ...Array.from({ length: 12 }, (_, i) => `hanuman-run-${i}`),
];
let assetsReady = false;
(function loadAssets() {
  let left = SPRITE_NAMES.length + 1;
  const done = () => { if (--left === 0) assetsReady = true; };
  for (const name of SPRITE_NAMES) {
    const img = new Image();
    img.onload = done; img.onerror = done;
    img.src = `assets/sprites/${name}.png`;
    SPRITES[name] = img;
  }
  const bg = new Image();
  bg.onload = done; bg.onerror = done;
  bg.src = "assets/backgrounds/jungle-dawn.webp";
  SPRITES.background = bg;
})();

/* ------------------------------------------------------------------- audio */
const AudioSys = {
  ctx: null, master: null, buffers: {}, music: null, muted: false,
  buzzGain: null,
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    const names = ["jump", "land", "gada-swing", "gada-hit", "hurt", "dash",
      "mango-pickup", "checkpoint-bell", "heal", "bee-buzz", "cobra-hiss",
      "langur-chatter", "boulder-pickup", "boulder-throw", "boulder-smash",
      "splash", "death", "win"];
    for (const name of names) {
      fetch(`assets/audio/sfx/${name}.wav`)
        .then(r => r.arrayBuffer())
        .then(buf => this.ctx.decodeAudioData(buf))
        .then(decoded => {
          this.buffers[name] = decoded;
          if (name === "bee-buzz") this.startBuzz();
        })
        .catch(() => { /* a missing sfx should never break the game */ });
    }
    // Older iPhone Safari cannot play Ogg Vorbis; AAC covers it.
    const probe = document.createElement("audio");
    const themeSrc = probe.canPlayType('audio/ogg; codecs="vorbis"')
      ? "assets/audio/theme.ogg" : "assets/audio/theme.m4a";
    this.music = new Audio(themeSrc);
    this.music.loop = true;
    this.music.volume = this.muted ? 0 : 0.42;
    this.music.play().catch(() => {});
  },
  startBuzz() {
    if (!this.ctx || this.buzzGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers["bee-buzz"];
    src.loop = true;
    this.buzzGain = this.ctx.createGain();
    this.buzzGain.gain.value = 0;
    src.connect(this.buzzGain).connect(this.master);
    src.start();
  },
  play(name, vol = 1, rate = 1) {
    if (!this.ctx || !this.buffers[name]) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name];
    src.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.master);
    src.start();
  },
  setBuzz(level) {
    if (this.buzzGain) {
      this.buzzGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.15);
    }
  },
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    if (this.music) this.music.volume = this.muted ? 0 : 0.42;
    return this.muted;
  },
};

/* ------------------------------------------------------------------- input */
const keys = { left: false, right: false, down: false, jump: false };
const pressed = new Set();
const heldBy = { keyboard: new Set(), touch: new Set(), gamepad: new Set() };
function refreshKeys() {
  for (const a of Object.keys(keys)) {
    keys[a] = heldBy.keyboard.has(a) || heldBy.touch.has(a) || heldBy.gamepad.has(a);
  }
}
function pressAction(action, source) {
  if (action in keys) heldBy[source].add(action);
  pressed.add(action);
  refreshKeys();
  handleGlobalKey(action);
}
function releaseAction(action, source) {
  heldBy[source].delete(action);
  refreshKeys();
}
const KEYMAP = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  ArrowDown: "down", KeyS: "down",
  ArrowUp: "jump", KeyW: "jump", Space: "jump",
  KeyJ: "attack", KeyX: "attack",
  ShiftLeft: "dash", ShiftRight: "dash", KeyK: "dash",
  KeyE: "pickup", KeyF: "heal", KeyP: "pause", KeyR: "restart", KeyM: "mute",
};
window.addEventListener("keydown", e => {
  const action = KEYMAP[e.code];
  if (!action) return;
  e.preventDefault();
  AudioSys.init();
  if (!e.repeat) pressAction(action, "keyboard");
});
window.addEventListener("keyup", e => {
  const action = KEYMAP[e.code];
  if (action) releaseAction(action, "keyboard");
});

/* ------------------------------------------------------------------- level */
/* Platform types: ground (solid), stone/branch (one-way), crumble, lotus
   (moving, one-way), wall (solid, breakable by boulder). */
function buildLevel() {
  const P = [];
  const ground = (x, y, w) => P.push({ x, y, w, h: VIEW_H - y + 80, type: "ground" });
  const stone = (x, y, w = 150) => P.push({ x, y, w, h: 26, type: "stone" });
  const branch = (x, y, w = 210) => P.push({ x, y, w, h: 20, type: "branch" });
  const crumble = (x, y, w = 120) =>
    P.push({ x, y, w, h: 24, type: "crumble", state: "idle", timer: 0, oy: y });
  const lotus = (x, y, range, speed, phase) =>
    P.push({ x, y, w: 140, h: 22, type: "lotus", ox: x, oy: y, range, speed, phase, dx: 0, dy: 0 });

  /* 1. Dawn clearing — learn to run, jump, bonk */
  ground(-80, 468, 1240);
  stone(430, 372, 170);
  branch(720, 300, 220);
  stone(1010, 384, 150);

  /* 2. Thorn hollow — crumbling stone over thorns, first cobra */
  crumble(1205, 400);
  crumble(1385, 352);
  ground(1520, 468, 700);
  stone(1660, 366, 160);
  branch(1900, 292, 210);

  /* 3. Lotus pond — moving lotus pads over water */
  ground(2220, 468, 240);               // diya island
  lotus(2560, 428, 110, 0.55, 0);
  stone(2830, 372, 140);
  lotus(3060, 420, 120, 0.7, 2.1);
  ground(3340, 468, 420);

  /* 4. Banyan canopy — vine swings over a thorn bed, langur above */
  ground(3760, 492, 900);
  branch(3820, 356, 230);
  branch(4240, 330, 230);
  stone(4520, 400, 150);

  /* 5. The cracked shrine wall — boulder puzzle */
  ground(4660, 468, 900);
  stone(4880, 364, 150);
  branch(5320, 330, 200);
  const wall = { x: 5140, y: 296, w: 58, h: 172, type: "wall", broken: false };
  P.push(wall);

  /* 6. Temple steps — everything together, then the door */
  stone(5620, 404, 150);
  crumble(5810, 348);
  crumble(5980, 300);
  ground(6130, 438, 950);
  branch(6300, 318, 220);
  stone(6560, 356, 150);

  return {
    platforms: P,
    wall,
    hazards: [
      { x: 1150, y: 502, w: 380, h: 60, kind: "thorns" },
      { x: 2460, y: 498, w: 880, h: 70, kind: "water" },
      { x: 3920, y: 486, w: 560, h: 54, kind: "thorns" },
    ],
    vines: [
      { ax: 3980, ay: 54, len: 320, angle: 0.35, angVel: 0 },
      { ax: 4400, ay: 44, len: 340, angle: -0.3, angVel: 0 },
    ],
    checkpoints: [
      { x: 120, y: 468, lit: true },
      { x: 2320, y: 468, lit: false },
      { x: 4740, y: 468, lit: false },
      { x: 6220, y: 438, lit: false },
    ],
    mangoes: [
      [500, 322], [820, 250], [1080, 334], [1440, 300], [1740, 316],
      [2000, 242], [2380, 410], [2620, 372], [2900, 322], [3120, 364],
      [3520, 408], [3920, 306], [4340, 280], [4590, 350], [5000, 314],
      [5280, 246], [5880, 296], [6050, 250], [6400, 268], [6630, 306],
    ].map(([x, y]) => ({ x, y, taken: false })),
    boulders: [
      { homeX: 4900, homeY: 468 },
      { homeX: 6360, homeY: 438 },
    ].map(b => ({ ...b, x: b.homeX, y: b.homeY - 26, vx: 0, vy: 0,
                  r: 27, state: "idle", respawn: 0, spin: 0 })),
    enemies: [
      { kind: "bee", x: 950, y: 330 },
      { kind: "cobra", x: 1830, y: 468 },
      { kind: "bee", x: 2700, y: 300 },
      { kind: "bee", x: 3180, y: 320 },
      { kind: "langur", x: 4330, y: 330 },
      { kind: "cobra", x: 5450, y: 468 },
      { kind: "bee", x: 5750, y: 280 },
      { kind: "langur", x: 6390, y: 318 },
      { kind: "cobra", x: 6520, y: 438 },
    ].map(e => ({ ...e, homeX: e.x, homeY: e.y, vx: 0, vy: 0,
                  hp: e.kind === "bee" ? 2 : 3, maxHp: e.kind === "bee" ? 2 : 3,
                  facing: -1, timer: Math.random() * 1.5, flash: 0, dead: false,
                  w: e.kind === "bee" ? 44 : 52, h: e.kind === "bee" ? 36 : 74 })),
    signs: [
      { x: 300, y: 468, text: "A / D to run. Space to leap — hold it to leap higher!" },
      { x: 640, y: 468, text: "J swings the gada. Shift is a tail-dash. Bonk the bee!" },
      { x: 1120, y: 468, text: "Thorns below, crumbling stone above. Keep moving, little one." },
      { x: 2260, y: 468, text: "A diya shrine. Its light remembers you. F heals with prana." },
      { x: 3400, y: 468, text: "Grab a hanging vine mid-leap. Pump A / D, then Space to fly off!" },
      { x: 4800, y: 468, text: "That wall is cracked... E to lift a boulder. J or E to throw it!" },
      { x: 6160, y: 438, text: "The temple door is near. The Sun-Mango waits beyond it." },
    ],
    goal: { x: 6760, y: 438 },
  };
}

/* -------------------------------------------------------------------- game */
const game = {
  state: "title",           // title | playing | paused | dead | win
  level: null, player: null, camera: { x: 0, y: 0 },
  time: 0, mangoes: 0, checkpoint: { x: 120, y: 468 },
  projectiles: [], particles: [], floaters: [], shake: 0, fade: 0,
  hint: "", hintTimer: 0,
};

function newPlayer(x, y) {
  return {
    x, y: y - 54, w: 36, h: 54, vx: 0, vy: 0, facing: 1,
    hp: 5, maxHp: 5, prana: 30, grounded: false, groundPlat: null,
    coyote: 0, jumpBuffer: 0, jumpHeld: false, dashTimer: 0, dashCd: 0,
    attackTimer: 0, attackCd: 0, attackHit: new Set(), attackDown: false,
    iframes: 0, healTimer: 0, carrying: null, swinging: null, grabCd: 0,
    animTime: 0, runPhase: 0, safeX: x, safeY: y, deadTimer: 0,
  };
}

function resetGame() {
  game.level = buildLevel();
  game.checkpoint = { x: 120, y: 468 };
  game.player = newPlayer(120, 468);
  game.camera.x = 0;
  game.time = 0; game.mangoes = 0;
  game.projectiles = []; game.particles = []; game.floaters = [];
  game.shake = 0; game.fade = 0;
}

function startGame() {
  AudioSys.init();
  resetGame();
  game.state = "playing";
  document.getElementById("title").classList.add("hidden");
  document.getElementById("win").classList.add("hidden");
  document.getElementById("paused").classList.add("hidden");
}

function handleGlobalKey(action) {
  if (action === "mute") {
    const muted = AudioSys.toggleMute();
    showHint(muted ? "Sound off" : "Sound on");
  }
  if (game.state === "title" && (action === "jump" || action === "attack")) startGame();
  else if (game.state === "win" && action === "jump") startGame();
  else if (action === "pause" && (game.state === "playing" || game.state === "paused")) {
    game.state = game.state === "playing" ? "paused" : "playing";
    document.getElementById("paused").classList.toggle("hidden", game.state !== "paused");
  } else if (action === "restart" && game.state !== "title") startGame();
}
document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("againBtn").addEventListener("click", startGame);

function showHint(text, secs = 2.2) { game.hint = text; game.hintTimer = secs; }
function floater(x, y, text, color = "#ffd9a0") {
  game.floaters.push({ x, y, text, color, life: 1.4 });
}
function burst(x, y, n, color, speed = 180, size = 4, grav = 500) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.9);
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
      life: 0.5 + Math.random() * 0.6, maxLife: 1.1, color,
      size: size * (0.5 + Math.random()), grav });
  }
}
const overlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ------------------------------------------------------------------ combat */
function hurtPlayer(dmg, fromX) {
  const p = game.player;
  if (p.iframes > 0 || game.state !== "playing") return;
  p.hp -= dmg;
  p.iframes = 1.1;
  p.healTimer = 0;
  p.swinging = null;
  if (p.carrying) dropBoulder(p.carrying, 0, 0);
  p.vx = (p.x + p.w / 2 < fromX ? -1 : 1) * 300;
  p.vy = -320;
  game.shake = Math.max(game.shake, 7);
  AudioSys.play("hurt", 0.9);
  rumble(0.65, 0.35, 170);
  burst(p.x + p.w / 2, p.y + p.h / 2, 10, "#ff9d7a", 200, 4);
  if (p.hp <= 0) killPlayer();
}

function killPlayer() {
  const p = game.player;
  game.state = "dead";
  p.deadTimer = 1.6;
  AudioSys.play("death", 0.9);
  burst(p.x + p.w / 2, p.y + p.h / 2, 26, "#ffd9a0", 240, 5, 300);
}

function respawn() {
  const hp = game.player.maxHp;
  game.player = newPlayer(game.checkpoint.x, game.checkpoint.y);
  game.player.hp = hp;
  game.projectiles = [];
  for (const e of game.level.enemies) {
    if (Math.abs(e.homeX - game.checkpoint.x) < 900) {
      e.dead = false; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY;
    }
  }
  game.state = "playing";
  game.fade = 1;
}

function damageEnemy(e, dmg, fromX, knock = 260) {
  if (e.dead) return;
  e.hp -= dmg;
  e.flash = 0.15;
  const p = game.player;
  p.prana = clamp(p.prana + 13, 0, 100);
  AudioSys.play("gada-hit", 0.9);
  burst(e.x + e.w / 2, e.y + e.h / 2, 12, "#ffe6a8", 220, 4);
  if (e.kind === "bee") { e.vx += (e.x < fromX ? -1 : 1) * knock; e.vy -= 120; }
  if (e.hp <= 0) {
    e.dead = true;
    p.prana = clamp(p.prana + 10, 0, 100);
    burst(e.x + e.w / 2, e.y + e.h / 2, 24, "#bfe8a8", 260, 5, 350);
    floater(e.x + e.w / 2, e.y - 8, e.kind === "bee" ? "Bonk!" : "Scram!", "#ffe6a8");
    if (e.kind === "langur") AudioSys.play("langur-chatter", 0.7, 1.3);
    if (e.kind === "cobra") AudioSys.play("cobra-hiss", 0.6, 0.8);
  }
}

/* ----------------------------------------------------------------- boulder */
function dropBoulder(b, vx, vy) {
  const p = game.player;
  b.state = "thrown"; b.vx = vx; b.vy = vy; b.thrownByPlayer = true;
  b.x = p.x + p.w / 2; b.y = p.y - b.r - 6;
  p.carrying = null;
}

function updateBoulder(b, dt) {
  const p = game.player;
  if (b.state === "carried") {
    b.x = p.x + p.w / 2;
    b.y = p.y - b.r + 4 + Math.sin(game.time * 6) * 2;
    return;
  }
  if (b.state === "gone") {
    b.respawn -= dt;
    if (b.respawn <= 0) {
      b.state = "idle"; b.x = b.homeX; b.y = b.homeY - b.r; b.vx = b.vy = 0;
      burst(b.x, b.y, 10, "#cfe8c8", 120, 3, 200);
    }
    return;
  }
  if (b.state === "thrown") {
    b.vy += GRAV * 0.92 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.spin += b.vx * dt * 0.02;
    // smash enemies (small AoE)
    for (const e of game.level.enemies) {
      if (e.dead) continue;
      const dx = e.x + e.w / 2 - b.x, dy = e.y + e.h / 2 - b.y;
      if (dx * dx + dy * dy < (b.r + 46) ** 2) {
        damageEnemy(e, 2, b.x, 380);
        burst(b.x, b.y, 16, "#d8c9a8", 260, 5);
        AudioSys.play("boulder-smash", 0.8);
        b.state = "gone"; b.respawn = 2.5;
        return;
      }
    }
    // break the cracked wall
    const wall = game.level.wall;
    if (!wall.broken && b.x + b.r > wall.x && b.x - b.r < wall.x + wall.w &&
        b.y + b.r > wall.y && b.y - b.r < wall.y + wall.h) {
      wall.broken = true;
      game.shake = 14;
      rumble(0.95, 0.55, 300);
      AudioSys.play("boulder-smash", 1);
      burst(wall.x + wall.w / 2, b.y, 42, "#b9c4b2", 340, 7, 700);
      burst(wall.x + wall.w / 2, b.y, 18, "#7fae6d", 240, 5, 500);
      floater(wall.x + wall.w / 2, wall.y - 18, "The way is open!", "#ffe6a8");
      showHint("Through the broken shrine wall!");
      b.state = "gone"; b.respawn = 3;
      return;
    }
    // land / smash on solid ground
    for (const plat of game.level.platforms) {
      if (plat.type === "wall" && plat.broken) continue;
      if (b.x > plat.x - 6 && b.x < plat.x + plat.w + 6 &&
          b.y + b.r >= plat.y && b.y + b.r <= plat.y + 34 && b.vy > 0) {
        if (Math.abs(b.vx) > 240 || b.vy > 520) {
          AudioSys.play("boulder-smash", 0.85);
          game.shake = Math.max(game.shake, 6);
          burst(b.x, plat.y, 20, "#cbbfa5", 260, 5, 650);
          b.state = "gone"; b.respawn = 2.5;
        } else {
          b.state = "idle"; b.y = plat.y - b.r; b.vx = b.vy = 0;
          AudioSys.play("land", 0.8, 0.7);
        }
        return;
      }
    }
    if (b.y > VIEW_H + 120) { b.state = "gone"; b.respawn = 2; }
  }
}

/* ------------------------------------------------------------------ update */
function solidPlatforms() {
  return game.level.platforms.filter(p =>
    !(p.type === "wall" && p.broken) &&
    !(p.type === "crumble" && p.state === "gone"));
}

function updatePlatforms(dt) {
  const p = game.player;
  for (const plat of game.level.platforms) {
    if (plat.type === "lotus") {
      const nx = plat.ox + Math.sin(game.time * plat.speed + plat.phase) * plat.range;
      const ny = plat.oy + Math.sin(game.time * plat.speed * 1.7 + plat.phase) * 8;
      plat.dx = nx - plat.x; plat.dy = ny - plat.y;
      plat.x = nx; plat.y = ny;
      if (p && p.groundPlat === plat) { p.x += plat.dx; p.y += plat.dy; }
    } else if (plat.type === "crumble") {
      if (plat.state === "shaking") {
        plat.timer -= dt;
        if (plat.timer <= 0) { plat.state = "falling"; plat.timer = 0; }
      } else if (plat.state === "falling") {
        plat.y += 420 * dt;
        if (plat.y > VIEW_H + 80) { plat.state = "gone"; plat.timer = 2.2; }
      } else if (plat.state === "gone") {
        plat.timer -= dt;
        if (plat.timer <= 0) { plat.state = "idle"; plat.y = plat.oy; }
      }
    }
  }
}

function updatePlayer(dt) {
  const p = game.player;
  const L = game.level;
  p.animTime += dt;
  if (p.grounded) {
    const prevFrame = Math.floor(p.runPhase) % 12;
    p.runPhase += Math.abs(p.vx) * dt / 11;  // 12 frames, fast small steps
    const frame = Math.floor(p.runPhase) % 12;
    if (frame !== prevFrame && (frame === 0 || frame === 6) && Math.abs(p.vx) > 120) {
      // footfall dust: plants him in the world
      burst(p.x + p.w / 2 - p.facing * 10, p.y + p.h - 2, 3, "#b9c9a8", 55, 2.4, 130);
    }
  }
  p.iframes = Math.max(0, p.iframes - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.attackCd = Math.max(0, p.attackCd - dt);
  p.grabCd = Math.max(0, p.grabCd - dt);
  if (pressed.has("jump")) p.jumpBuffer = 0.12;
  else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

  /* --- vine swinging --- */
  if (p.swinging) {
    const v = p.swinging;
    const pump = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    v.angVel += (-(GRAV / v.len) * Math.sin(v.angle) + pump * 2.6) * dt;
    v.angVel *= (1 - 0.12 * dt);
    v.angle += v.angVel * dt;
    const ex = v.ax + Math.sin(v.angle) * v.len;
    const ey = v.ay + Math.cos(v.angle) * v.len;
    p.x = ex - p.w / 2; p.y = ey - 18;
    p.vx = Math.cos(v.angle) * v.angVel * v.len;
    p.vy = -Math.sin(v.angle) * v.angVel * v.len;
    p.facing = p.vx >= 0 ? 1 : -1;
    if (pressed.has("jump") || pressed.has("dash")) {
      p.swinging = null;
      p.grabCd = 0.45;
      p.vx = clamp(p.vx * 1.15 + p.facing * 170, -640, 640);
      p.vy = Math.min(p.vy, 0) - 560;
      AudioSys.play("jump", 0.8, 1.15);
      burst(p.x + p.w / 2, p.y + 20, 8, "#bfe8a8", 140, 3, 150);
    }
    return;
  }

  /* --- heal channel --- */
  if (pressed.has("heal") && p.grounded && !p.carrying &&
      p.prana >= 40 && p.hp < p.maxHp && p.healTimer <= 0) {
    p.healTimer = 0.55;
    AudioSys.play("heal", 0.7);
  }
  if (p.healTimer > 0) {
    p.healTimer -= dt;
    p.vx *= 0.8;
    if (Math.random() < 0.5) {
      game.particles.push({ x: p.x + Math.random() * p.w, y: p.y + p.h,
        vx: 0, vy: -90 - Math.random() * 60, life: 0.7, maxLife: 0.7,
        color: "#ffd9a0", size: 3, grav: -120 });
    }
    if (p.healTimer <= 0) {
      p.prana -= 40; p.hp = Math.min(p.maxHp, p.hp + 1);
      floater(p.x + p.w / 2, p.y - 14, "+1 petal", "#ffb7c9");
    }
  }

  /* --- boulder pickup / throw --- */
  if (pressed.has("pickup")) {
    if (p.carrying) {
      const b = p.carrying;
      dropBoulder(b, p.facing * 540 + p.vx * 0.35, -430);
      AudioSys.play("boulder-throw", 0.95);
    } else {
      for (const b of L.boulders) {
        if (b.state === "idle" &&
            Math.abs(b.x - (p.x + p.w / 2)) < 74 &&
            Math.abs(b.y - (p.y + p.h / 2)) < 84) {
          b.state = "carried"; p.carrying = b;
          AudioSys.play("boulder-pickup", 0.95);
          showHint("Got it! J or E to throw the boulder.", 1.8);
          break;
        }
      }
    }
  }

  /* --- attack (or throw, while carrying) --- */
  if (pressed.has("attack") && p.attackCd <= 0 && p.healTimer <= 0) {
    if (p.carrying) {
      const b = p.carrying;
      dropBoulder(b, p.facing * 560 + p.vx * 0.35, keys.down && !p.grounded ? 60 : -440);
      AudioSys.play("boulder-throw", 0.95);
      p.attackCd = 0.3;
    } else {
      p.attackTimer = 0.2; p.attackCd = 0.34;
      p.attackHit.clear();
      p.attackDown = keys.down && !p.grounded;
      AudioSys.play("gada-swing", 0.85);
    }
  }
  if (p.attackTimer > 0) {
    p.attackTimer -= dt;
    const hb = p.attackDown
      ? { x: p.x - 8, y: p.y + p.h - 6, w: p.w + 16, h: 52 }
      : { x: p.facing > 0 ? p.x + p.w - 6 : p.x - 56, y: p.y + 2, w: 62, h: 52 };
    for (const e of L.enemies) {
      if (!e.dead && !p.attackHit.has(e) && overlap(hb, e)) {
        p.attackHit.add(e);
        damageEnemy(e, 1, p.x + p.w / 2);
        if (p.attackDown) p.vy = -620;         // pogo bounce
        else p.vx -= p.facing * 90;             // little recoil
      }
    }
  }

  /* --- dash --- */
  if (pressed.has("dash") && p.dashCd <= 0 && !p.carrying && p.healTimer <= 0) {
    p.dashTimer = 0.16; p.dashCd = 0.5;
    p.vy = Math.min(p.vy, 0);
    AudioSys.play("dash", 0.8);
  }

  /* --- horizontal movement --- */
  const move = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (move !== 0 && p.healTimer <= 0) p.facing = move;
  const maxSpeed = (p.carrying ? 272 : 335);
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.facing * 640;
    p.vy = Math.min(p.vy, 40);
    game.particles.push({ x: p.x + p.w / 2 - p.facing * 14, y: p.y + p.h / 2,
      vx: -p.facing * 60, vy: 0, life: 0.32, maxLife: 0.32,
      color: "#ffcf87", size: 6, grav: 0 });
  } else {
    const accel = p.grounded ? 2600 : 1750;
    const target = move * maxSpeed * (p.healTimer > 0 ? 0 : 1);
    if (p.vx < target) p.vx = Math.min(target, p.vx + accel * dt);
    else if (p.vx > target) p.vx = Math.max(target, p.vx - accel * dt);
  }

  /* --- jumping: coyote + buffer + variable height --- */
  if (p.grounded) p.coyote = 0.1; else p.coyote = Math.max(0, p.coyote - dt);
  if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0) && p.healTimer <= 0) {
    p.vy = p.carrying ? -715 : -800;
    p.grounded = false; p.coyote = 0; p.jumpBuffer = 0; p.jumpHeld = true;
    AudioSys.play("jump", 0.75);
    burst(p.x + p.w / 2, p.y + p.h, 7, "#cfe8c8", 110, 3, 260);
  }
  if (!keys.jump && p.jumpHeld && p.vy < -300) { p.vy = -300; p.jumpHeld = false; }
  if (p.vy >= 0) p.jumpHeld = false;

  p.vy = Math.min(p.vy + GRAV * dt, 980);

  /* --- integrate + collide --- */
  const wasGrounded = p.grounded;
  const prevBottom = p.y + p.h;
  p.x += p.vx * dt;
  p.x = clamp(p.x, 8, WORLD_W - p.w - 8);
  for (const plat of solidPlatforms()) {
    if ((plat.type === "ground" || plat.type === "wall") && overlap(p, plat)) {
      if (p.vx > 0) p.x = plat.x - p.w;
      else if (p.vx < 0) p.x = plat.x + plat.w;
      p.vx = 0;
    }
  }
  p.y += p.vy * dt;
  p.grounded = false; p.groundPlat = null;
  for (const plat of solidPlatforms()) {
    if (!overlap(p, plat)) continue;
    const oneWay = plat.type !== "ground" && plat.type !== "wall";
    if (p.vy >= 0 && prevBottom <= plat.y + 14) {
      p.y = plat.y - p.h; p.vy = 0; p.grounded = true; p.groundPlat = plat;
      if (plat.type === "crumble" && plat.state === "idle") {
        plat.state = "shaking"; plat.timer = 0.55;
      }
    } else if (!oneWay && p.vy < 0 && p.y < plat.y + plat.h) {
      p.y = plat.y + plat.h; p.vy = 0;
    }
  }
  if (p.grounded && !wasGrounded) {
    AudioSys.play("land", 0.55);
    burst(p.x + p.w / 2, p.y + p.h, 6, "#cfe8c8", 100, 3, 300);
  }
  if (p.grounded && p.groundPlat && p.groundPlat.type === "ground") {
    p.safeX = p.x; p.safeY = p.groundPlat.y;
  }

  /* --- grab a vine mid-air --- */
  if (!p.grounded && p.grabCd <= 0 && !p.carrying && p.vy > -260) {
    for (const v of L.vines) {
      // closest point on the lower two-thirds of the rope
      for (let f = 0.45; f <= 1.001; f += 0.11) {
        const rx = v.ax + Math.sin(v.angle) * v.len * f;
        const ry = v.ay + Math.cos(v.angle) * v.len * f;
        const dx = p.x + p.w / 2 - rx, dy = p.y + 16 - ry;
        if (dx * dx + dy * dy < 48 * 48) {
          p.swinging = v;
          v.angVel = clamp(p.vx / v.len, -1.6, 1.6) +
                     (p.vx >= 0 ? 0.35 : -0.35);
          AudioSys.play("dash", 0.4, 0.8);
          showHint("Swing! Pump A / D, Space to let go.", 1.6);
          return;
        }
      }
    }
  }

  /* --- hazards --- */
  for (const hz of L.hazards) {
    if (overlap(p, hz)) {
      if (hz.kind === "water") AudioSys.play("splash", 0.9);
      hurtPlayer(1, p.x + p.w / 2 + (p.vx > 0 ? 60 : -60));
      if (game.state === "playing") {
        p.x = p.safeX; p.y = p.safeY - p.h; p.vx = 0; p.vy = 0;
        p.iframes = Math.max(p.iframes, 1.2);
      }
      return;
    }
  }
  if (p.y > VIEW_H + 90) {
    hurtPlayer(1, p.x);
    if (game.state === "playing") {
      p.x = p.safeX; p.y = p.safeY - p.h; p.vx = 0; p.vy = 0;
    }
    return;
  }

  /* --- pickups, checkpoints, goal --- */
  for (const m of L.mangoes) {
    if (!m.taken && Math.abs(m.x - (p.x + p.w / 2)) < 42 &&
        Math.abs(m.y - (p.y + p.h / 2)) < 52) {
      m.taken = true; game.mangoes++;
      p.prana = clamp(p.prana + 8, 0, 100);
      AudioSys.play("mango-pickup", 0.85);
      burst(m.x, m.y, 14, "#ffc46e", 170, 4, 200);
      floater(m.x, m.y - 24, "Mango!", "#ffc46e");
    }
  }
  for (const c of L.checkpoints) {
    if (!c.lit && Math.abs(c.x - (p.x + p.w / 2)) < 56 && Math.abs(c.y - (p.y + p.h)) < 70) {
      c.lit = true;
      game.checkpoint = { x: c.x, y: c.y };
      AudioSys.play("checkpoint-bell", 0.9);
      burst(c.x, c.y - 60, 20, "#ffd9a0", 160, 4, -60);
      showHint("The diya remembers you. Checkpoint lit.");
    }
  }
  if (Math.abs(L.goal.x - (p.x + p.w / 2)) < 54 && p.y + p.h > L.goal.y - 90) {
    game.state = "win";
    AudioSys.play("win", 0.95);
    const mins = Math.floor(game.time / 60), secs = Math.floor(game.time % 60);
    document.getElementById("winStats").textContent =
      `Through thorn, pond and temple in ${mins}:${String(secs).padStart(2, "0")}, ` +
      `with ${game.mangoes} of ${L.mangoes.length} mangoes gathered. ` +
      `Mother Anjana will be so proud — and so full.`;
    document.getElementById("win").classList.remove("hidden");
  }
}

function updateEnemies(dt) {
  const p = game.player;
  let nearestBee = 1e9;
  for (const e of game.level.enemies) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt);
    e.timer -= dt;
    const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
    const ecx = e.x + e.w / 2, ecy = e.y + e.h / 2;
    const dist = Math.hypot(pcx - ecx, pcy - ecy);

    if (e.kind === "bee") {
      nearestBee = Math.min(nearestBee, dist);
      if (dist < 270) {  // chase
        const sp = 152;
        e.vx += ((pcx - ecx) / (dist || 1) * sp - e.vx) * 2.4 * dt;
        e.vy += ((pcy - 8 - ecy) / (dist || 1) * sp - e.vy) * 2.4 * dt;
      } else {           // patrol around home
        const tx = e.homeX + Math.sin(game.time * 0.9 + e.homeX) * 90;
        const ty = e.homeY + Math.sin(game.time * 2.3 + e.homeX) * 26;
        e.vx += (tx - e.x) * 1.6 * dt; e.vy += (ty - e.y) * 1.6 * dt;
        e.vx *= (1 - 1.8 * dt); e.vy *= (1 - 1.8 * dt);
      }
      e.x += e.vx * dt; e.y += e.vy * dt;
      e.facing = pcx >= ecx ? 1 : -1;
    } else if (e.kind === "cobra") {
      e.facing = pcx >= ecx ? 1 : -1;
      if (e.timer <= 0 && dist < 440 && Math.abs(pcy - ecy) < 190) {
        e.timer = 2.3;
        AudioSys.play("cobra-hiss", clamp(1 - dist / 600, 0.15, 0.8));
        game.projectiles.push({ kind: "venom", x: ecx + e.facing * 26, y: e.y + 8,
          vx: e.facing * 300, vy: -190, r: 9, life: 3 });
      }
    } else if (e.kind === "langur") {
      e.facing = pcx >= ecx ? 1 : -1;
      if (e.timer <= 0 && dist < 520) {
        e.timer = 2.7;
        AudioSys.play("langur-chatter", clamp(1 - dist / 700, 0.15, 0.75));
        const flight = 1.05;
        game.projectiles.push({ kind: "mango", x: ecx, y: e.y + 6,
          vx: (pcx - ecx) / flight, vy: (pcy - e.y) / flight - 0.5 * 900 * flight,
          r: 13, life: 3, spin: 0 });
      }
    }

    if (overlap(p, e)) hurtPlayer(1, ecx);
  }
  AudioSys.setBuzz(nearestBee < 340 ? clamp(0.30 * (1 - nearestBee / 340), 0, 0.3) : 0);
}

function updateProjectiles(dt) {
  const p = game.player;
  for (const pr of game.projectiles) {
    pr.life -= dt;
    pr.vy += (pr.kind === "mango" ? 900 : 620) * dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.spin !== undefined) pr.spin += dt * 7;
    const box = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
    if (overlap(box, p)) { hurtPlayer(1, pr.x); pr.life = 0; }
    for (const plat of solidPlatforms()) {
      if (pr.x > plat.x && pr.x < plat.x + plat.w &&
          pr.y + pr.r >= plat.y && pr.y < plat.y + 30) {
        pr.life = 0;
        burst(pr.x, plat.y, 8, pr.kind === "venom" ? "#9fe870" : "#ffc46e", 130, 3.5);
      }
    }
    if (pr.y > VIEW_H + 60) pr.life = 0;
  }
  game.projectiles = game.projectiles.filter(pr => pr.life > 0);
}

function update(dt) {
  game.hintTimer = Math.max(0, game.hintTimer - dt);
  game.shake = Math.max(0, game.shake - dt * 26);
  game.fade = Math.max(0, game.fade - dt * 1.4);
  for (const pt of game.particles) {
    pt.life -= dt; pt.vy += pt.grav * dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
  }
  game.particles = game.particles.filter(pt => pt.life > 0);
  for (const f of game.floaters) { f.life -= dt; f.y -= 34 * dt; }
  game.floaters = game.floaters.filter(f => f.life > 0);

  if (game.state === "dead") {
    game.player.deadTimer -= dt;
    if (game.player.deadTimer <= 0) respawn();
    return;
  }
  if (game.state !== "playing") return;
  game.time += dt;
  updatePlatforms(dt);
  updatePlayer(dt);
  if (game.state !== "playing") return;
  updateEnemies(dt);
  updateProjectiles(dt);
  for (const b of game.level.boulders) updateBoulder(b, dt);
  for (const v of game.level.vines) {
    if (game.player.swinging !== v) {
      v.angVel += (-(GRAV / v.len) * Math.sin(v.angle)) * dt;
      v.angVel *= (1 - 0.25 * dt);
      v.angle += v.angVel * dt;
    }
  }
  // camera: follow with a little look-ahead
  const p = game.player;
  const targetX = clamp(p.x + p.w / 2 - VIEW_W / 2 + p.facing * 70, 0, WORLD_W - VIEW_W);
  game.camera.x += (targetX - game.camera.x) * Math.min(1, dt * 5.5);
}

/* ------------------------------------------------------------------ render */
/* Art-direction rule (contrast, after Hollow Knight): the jungle stays
   cool, dark and slightly desaturated; Hanuman is warm, fully saturated,
   rimmed with a golden aura and a clear shadow, so he never gets lost
   against tree trunks. Hazards/enemies are hue-distinct: pale thorns,
   teal cobra with red tongue, yellow bees. */
function drawSprite(name, cx, bottomY, height, flip = false, alpha = 1) {
  const img = SPRITES[name];
  if (!img || !img.complete || !img.naturalWidth) return;
  const w = height * img.naturalWidth / img.naturalHeight;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, bottomY);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -height, w, height);
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(camX) {
  const bg = SPRITES.background;
  ctx.fillStyle = "#0a2e2a";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (bg && bg.complete && bg.naturalWidth) {
    const scale = VIEW_H / bg.naturalHeight;
    const w = bg.naturalWidth * scale;
    let off = -(camX * 0.32) % (w * 2);
    if (off > 0) off -= w * 2;
    ctx.save();
    try { ctx.filter = "saturate(0.82) brightness(0.80) contrast(0.97)"; } catch (e) {}
    for (let x = off, i = 0; x < VIEW_W; x += w, i++) {
      ctx.save();
      if (i % 2 === 1) { ctx.translate(x + w, 0); ctx.scale(-1, 1); ctx.drawImage(bg, 0, 0, w, VIEW_H); }
      else ctx.drawImage(bg, x, 0, w, VIEW_H);
      ctx.restore();
    }
    ctx.restore();
  }
  // Cool teal dimming wash: pushes the jungle back, Hanuman pops forward
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "rgba(6, 44, 48, 0.26)");
  grad.addColorStop(0.65, "rgba(5, 36, 38, 0.32)");
  grad.addColorStop(1, "rgba(3, 26, 28, 0.46)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Mid-layer silhouettes: dark cool bamboo + trunks, parallax 0.55
  ctx.save();
  ctx.fillStyle = "rgba(7, 38, 36, 0.62)";
  const spacing = 260;
  let start = -((camX * 0.55) % spacing);
  for (let x = start - spacing, i = 0; x < VIEW_W + spacing; x += spacing, i++) {
    const seed = Math.floor((camX * 0.55 + x) / spacing);
    const sway = Math.sin(game.time * 0.5 + seed * 1.7) * 4;
    if (seed % 3 === 0) {           // bamboo cluster
      for (let b = 0; b < 4; b++) {
        const bx = x + b * 26 + sway * (b * 0.3);
        ctx.fillRect(bx, 60 + (b % 2) * 40, 13, VIEW_H);
        for (let s = 0; s < 5; s++) ctx.fillRect(bx - 2, 110 + s * 92 + (b % 2) * 40, 17, 4);
      }
    } else {                        // banyan trunk with hanging roots
      ctx.beginPath();
      ctx.moveTo(x, VIEW_H); ctx.lineTo(x + 26 + sway, 90);
      ctx.lineTo(x + 74 + sway, 90); ctx.lineTo(x + 104, VIEW_H);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(7, 38, 36, 0.5)";
      ctx.lineWidth = 5;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.moveTo(x + 30 + r * 22 + sway, 96);
        ctx.quadraticCurveTo(x + 24 + r * 26, 260, x + 34 + r * 20, 420);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Fireflies
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const fx = ((i * 379 + game.time * (6 + i % 5) * 4 - camX * 0.7) % (VIEW_W + 40) + VIEW_W + 40) % (VIEW_W + 40) - 20;
    const fy = 90 + (i * 173) % 360 + Math.sin(game.time * 1.3 + i * 2.1) * 16;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 1.7 + i * 1.3));
    ctx.fillStyle = `rgba(255, 214, 130, ${0.5 * tw})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPlatform(plat, camX) {
  const x = plat.x - camX, y = plat.y;
  if (x + plat.w < -60 || x > VIEW_W + 60) return;
  if (plat.type === "ground") {
    ctx.fillStyle = "#123129";                       // dark cool soil
    ctx.fillRect(x, y, plat.w, VIEW_H - y + 40);
    ctx.fillStyle = "#1a4234";
    for (let sx = Math.floor(plat.x / 90) * 90; sx < plat.x + plat.w; sx += 90) {
      ctx.beginPath();
      ctx.ellipse(sx - camX + 40, y + 44 + (sx * 7 % 30), 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#2c6b4c";                       // muted moss lip
    ctx.fillRect(x, y, plat.w, 13);
    ctx.fillStyle = "#3a8560";
    for (let gx = Math.floor(plat.x / 46) * 46; gx < plat.x + plat.w; gx += 46) {
      const hgt = 7 + (gx * 13 % 9);
      ctx.beginPath();
      ctx.moveTo(gx - camX, y + 2); ctx.lineTo(gx - camX + 5, y - hgt);
      ctx.lineTo(gx - camX + 10, y + 2); ctx.closePath(); ctx.fill();
    }
  } else if (plat.type === "wall") {
    if (plat.broken) {  // rubble
      ctx.fillStyle = "#24423c";
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(x + 8 + i * 10, y + plat.h - 6 - (i % 3) * 7, 13, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    ctx.fillStyle = "#2a4742";
    ctx.fillRect(x, y, plat.w, plat.h);
    ctx.strokeStyle = "rgba(10, 30, 30, 0.65)"; ctx.lineWidth = 2;
    for (let ry = y + 26; ry < y + plat.h; ry += 28) {
      ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + plat.w, ry); ctx.stroke();
    }
    ctx.fillStyle = "#35604f"; ctx.fillRect(x - 4, y - 8, plat.w + 8, 12);
    // glowing cracks: this wall wants a boulder
    ctx.strokeStyle = "rgba(255, 196, 110, 0.85)"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    let cxp = x + plat.w * 0.55, cyp = y + 12;
    ctx.moveTo(cxp, cyp);
    for (const [dx, dy] of [[-12, 30], [14, 26], [-16, 34], [10, 30], [-8, 32]]) {
      cxp += dx; cyp += dy; ctx.lineTo(cxp, cyp);
    }
    ctx.stroke();
  } else if (plat.type === "branch") {
    ctx.fillStyle = "#2e2a20";
    roundRect(x, y, plat.w, 17, 8); ctx.fill();
    ctx.fillStyle = "#3d5c3a";
    for (let lx = 8; lx < plat.w; lx += 34) {
      ctx.beginPath();
      ctx.ellipse(x + lx, y - 3, 17, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (plat.type === "lotus") {
    const bob = Math.sin(game.time * 2 + plat.phase) * 2;
    drawSprite("lotus", x + plat.w / 2, y + 34 + bob, 74);
  } else {  // stone / crumble
    if (plat.type === "crumble" && plat.state === "gone") return;
    const shakeX = plat.type === "crumble" && plat.state === "shaking"
      ? (Math.random() - 0.5) * 4 : 0;
    ctx.save();
    try { ctx.filter = "brightness(0.86) saturate(0.82)"; } catch (e) {}
    const img = SPRITES["stone-platform"];
    if (img && img.complete && img.naturalWidth) {
      const hgt = plat.w * img.naturalHeight / img.naturalWidth * 0.62;
      ctx.drawImage(img, x + shakeX, y - 6, plat.w, hgt);
    } else {
      ctx.fillStyle = "#2a4742"; ctx.fillRect(x, y, plat.w, 24);
    }
    ctx.restore();
    if (plat.type === "crumble") {
      ctx.strokeStyle = "rgba(255, 220, 170, 0.5)"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + plat.w * 0.3, y); ctx.lineTo(x + plat.w * 0.42, y + 16);
      ctx.moveTo(x + plat.w * 0.68, y); ctx.lineTo(x + plat.w * 0.6, y + 14);
      ctx.stroke();
    }
  }
}

function drawWorld() {
  const camX = game.camera.x + (game.shake ? (Math.random() - 0.5) * game.shake : 0);
  const L = game.level, p = game.player;
  drawBackground(camX);
  ctx.save();
  if (game.shake) ctx.translate(0, (Math.random() - 0.5) * game.shake * 0.6);

  // Temple door goal with a warm sun-mango glow
  const gx = L.goal.x - camX;
  const glow = ctx.createRadialGradient(gx, L.goal.y - 110, 8, gx, L.goal.y - 110, 190);
  glow.addColorStop(0, "rgba(255, 190, 90, 0.5)");
  glow.addColorStop(1, "rgba(255, 190, 90, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(gx - 200, L.goal.y - 320, 400, 340);
  drawSprite("temple-door", gx, L.goal.y + 4, 252);
  drawSprite("mango", gx, L.goal.y - 196 + Math.sin(game.time * 2) * 5, 58);

  // Checkpoints (diya shrines)
  for (const c of L.checkpoints) {
    const x = c.x - camX;
    if (x < -120 || x > VIEW_W + 120) continue;
    if (c.lit) {
      const g = ctx.createRadialGradient(x, c.y - 74, 4, x, c.y - 74, 110);
      g.addColorStop(0, "rgba(255, 180, 80, 0.55)");
      g.addColorStop(1, "rgba(255, 180, 80, 0)");
      ctx.fillStyle = g; ctx.fillRect(x - 115, c.y - 190, 230, 200);
    }
    drawSprite("diya-shrine", x, c.y + 4, 104, false, c.lit ? 1 : 0.55);
  }

  // Signposts
  ctx.font = "600 14px Georgia, serif";
  for (const s of L.signs) {
    const x = s.x - camX;
    if (x < -80 || x > VIEW_W + 80) continue;
    ctx.fillStyle = "#3a2c1c"; ctx.fillRect(x - 3, s.y - 52, 6, 52);
    ctx.fillStyle = "#5a4326"; roundRect(x - 26, s.y - 84, 52, 34, 5); ctx.fill();
    ctx.strokeStyle = "rgba(255, 210, 150, 0.5)"; ctx.lineWidth = 1.5;
    roundRect(x - 26, s.y - 84, 52, 34, 5); ctx.stroke();
    ctx.fillStyle = "#ffd9a0"; ctx.textAlign = "center";
    ctx.fillText("?", x, s.y - 61);
  }

  for (const plat of L.platforms) drawPlatform(plat, camX);

  // Hazards: pale thorns, bright lotus water
  for (const hz of L.hazards) {
    const x = hz.x - camX;
    if (x + hz.w < -40 || x > VIEW_W + 40) continue;
    if (hz.kind === "water") {
      const wg = ctx.createLinearGradient(0, hz.y, 0, VIEW_H);
      wg.addColorStop(0, "rgba(64, 170, 168, 0.85)");
      wg.addColorStop(1, "rgba(10, 70, 84, 0.95)");
      ctx.fillStyle = wg;
      ctx.fillRect(x, hz.y, hz.w, VIEW_H - hz.y + 20);
      ctx.strokeStyle = "rgba(210, 255, 245, 0.75)"; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let wx = 0; wx <= hz.w; wx += 16) {
        const wy = hz.y + Math.sin(game.time * 2.4 + (hz.x + wx) * 0.045) * 3;
        if (wx === 0) ctx.moveTo(x + wx, wy); else ctx.lineTo(x + wx, wy);
      }
      ctx.stroke();
      drawSprite("lotus", x + 90, hz.y + 22, 52, false, 0.9);
      drawSprite("lotus", x + hz.w - 130, hz.y + 26, 62, true, 0.9);
    } else {
      ctx.fillStyle = "#14291f";
      ctx.fillRect(x, hz.y + 16, hz.w, VIEW_H - hz.y);
      for (let tx = 0; tx < hz.w; tx += 150) {
        drawSprite("thorn-vine", x + tx + 75, hz.y + 46, 92);
      }
      // pale thorn tips so the danger reads instantly
      ctx.fillStyle = "rgba(245, 240, 220, 0.9)";
      for (let tx = 12; tx < hz.w; tx += 37) {
        const th = 20 + (tx * 11 % 16);
        ctx.beginPath();
        ctx.moveTo(x + tx, hz.y + 26); ctx.lineTo(x + tx + 6, hz.y + 26 - th);
        ctx.lineTo(x + tx + 12, hz.y + 26); ctx.closePath(); ctx.fill();
      }
    }
  }

  // Swinging vines
  for (const v of L.vines) {
    const ax = v.ax - camX;
    const ex = ax + Math.sin(v.angle) * v.len;
    const ey = v.ay + Math.cos(v.angle) * v.len;
    ctx.strokeStyle = "#2f5c3a"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(ax, v.ay - 30);
    ctx.quadraticCurveTo(ax + Math.sin(v.angle) * v.len * 0.5,
      v.ay + Math.cos(v.angle) * v.len * 0.5, ex, ey);
    ctx.stroke();
    ctx.fillStyle = "#3f7d4c";
    for (let f = 0.18; f < 1; f += 0.16) {
      const lx = ax + Math.sin(v.angle) * v.len * f;
      const ly = v.ay + Math.cos(v.angle) * v.len * f;
      ctx.beginPath();
      ctx.ellipse(lx + (f * 40 % 2 ? 12 : -12), ly, 15, 7, f * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#57a05e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ex, ey + 12, 13, 0, Math.PI * 2); ctx.stroke();
  }

  // Mangoes
  for (const m of L.mangoes) {
    if (m.taken) continue;
    const x = m.x - camX;
    if (x < -60 || x > VIEW_W + 60) continue;
    const bobY = m.y + Math.sin(game.time * 2.6 + m.x * 0.05) * 5;
    const g = ctx.createRadialGradient(x, bobY, 2, x, bobY, 42);
    g.addColorStop(0, "rgba(255, 190, 90, 0.45)");
    g.addColorStop(1, "rgba(255, 190, 90, 0)");
    ctx.fillStyle = g; ctx.fillRect(x - 44, bobY - 44, 88, 88);
    drawSprite("mango", x, bobY + 20, 42);
  }

  // Enemies (hue-distinct: yellow bee, teal cobra, grey langur)
  for (const e of L.enemies) {
    if (e.dead) continue;
    const cx = e.x + e.w / 2 - camX;
    if (cx < -140 || cx > VIEW_W + 140) continue;
    if (e.flash > 0) {
      ctx.fillStyle = "rgba(255, 90, 70, 0.4)";
      ctx.beginPath(); ctx.arc(cx, e.y + e.h / 2, 52, 0, Math.PI * 2); ctx.fill();
    }
    if (e.kind === "bee") {
      const wob = Math.sin(game.time * 22 + e.homeX) * 3;
      drawSprite("bee", cx, e.y + e.h + 8 + wob, 56, e.facing < 0);
    } else if (e.kind === "cobra") {
      const sway = Math.sin(game.time * 2.2 + e.homeX) * 4;
      drawSprite("cobra", cx + sway, e.y + e.h + 6, 118, e.facing < 0);
    } else {
      drawSprite("langur", cx, e.y + e.h + 8, 112, e.facing < 0);
    }
    if (e.hp < e.maxHp) {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      roundRect(cx - 24, e.y - 16, 48, 7, 3); ctx.fill();
      ctx.fillStyle = "#ffb84d";
      roundRect(cx - 23, e.y - 15, 46 * e.hp / e.maxHp, 5, 2); ctx.fill();
    }
  }

  // Boulders (not the carried one — that draws over Hanuman)
  for (const b of L.boulders) {
    if (b.state === "gone" || b.state === "carried") continue;
    drawBoulder(b.x - camX, b.y, b.r, b.spin);
  }

  drawPlayer(camX);

  if (p && p.carrying) {
    drawBoulder(p.carrying.x - camX, p.carrying.y, p.carrying.r, 0);
  }

  // Projectiles
  for (const pr of game.projectiles) {
    const x = pr.x - camX;
    if (pr.kind === "venom") {
      ctx.fillStyle = "#a8e063";
      ctx.beginPath(); ctx.arc(x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(168, 224, 99, 0.35)";
      ctx.beginPath(); ctx.arc(x - pr.vx * 0.03, pr.y - pr.vy * 0.03, pr.r * 0.8, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.save(); ctx.translate(x, pr.y); ctx.rotate(pr.spin || 0);
      drawSprite("mango", 0, 16, 34);
      ctx.restore();
    }
  }

  // Particles + floaters
  for (const pt of game.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x - camX, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = "700 17px Georgia, serif"; ctx.textAlign = "center";
  for (const f of game.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - camX, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Foreground vignette leaves (dark, cool — frames the warm hero)
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42,
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vg.addColorStop(0, "rgba(2, 18, 18, 0)");
  vg.addColorStop(1, "rgba(2, 18, 18, 0.5)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawSignBubble(camX);
  drawHUD();
  if (game.fade > 0) {
    ctx.fillStyle = `rgba(3, 20, 20, ${game.fade * 0.85})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawSignBubble(camX) {
  const L = game.level, p = game.player;
  if (!p || game.state !== "playing") return;
  for (const s of L.signs) {
    if (Math.abs(s.x - (p.x + p.w / 2)) >= 120) continue;
    const x = s.x - camX;
    ctx.font = "15px Georgia, serif"; ctx.textAlign = "center";
    const words = s.text.split(" ");
    const lines = []; let line = "";
    for (const w of words) {
      if (ctx.measureText(line + " " + w).width > 300 && line) { lines.push(line); line = w; }
      else line = line ? line + " " + w : w;
    }
    lines.push(line);
    const bw = 330, bh = 24 + lines.length * 20;
    const bx = clamp(x - bw / 2, 8, VIEW_W - bw - 8);
    const by = Math.max(12, s.y - 108 - bh);
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    ctx.fillStyle = "rgba(6, 34, 32, 0.94)";
    roundRect(bx, by, bw, bh, 10); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255, 196, 110, 0.75)"; ctx.lineWidth = 1.6;
    roundRect(bx, by, bw, bh, 10); ctx.stroke();
    ctx.fillStyle = "#f7edd6";
    lines.forEach((ln, i) => ctx.fillText(ln, bx + bw / 2, by + 28 + i * 20));
    break;
  }
}

function drawBoulder(x, y, r, spin) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(spin || 0);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.2, 0, 0, r * 1.15);
  g.addColorStop(0, "#8d9a92"); g.addColorStop(0.6, "#5d6d66"); g.addColorStop(1, "#39463f");
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const rr = r * (0.92 + ((i * 37) % 10) / 60);
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(20, 34, 30, 0.55)"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(-r * 0.1, r * 0.1); ctx.lineTo(r * 0.35, -r * 0.05);
  ctx.moveTo(-r * 0.1, r * 0.1); ctx.lineTo(r * 0.05, r * 0.55);
  ctx.stroke();
  ctx.fillStyle = "rgba(74, 140, 92, 0.8)";  // moss cap
  ctx.beginPath(); ctx.ellipse(-r * 0.25, -r * 0.78, r * 0.45, r * 0.2, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlayer(camX) {
  const p = game.player;
  if (!p || game.state === "dead") return;
  const cx = p.x + p.w / 2 - camX;
  const feet = p.y + p.h;
  const blink = p.iframes > 0 && Math.floor(game.time * 14) % 2 === 0;

  // Clear drop shadow on the ground below
  ctx.save();
  ctx.fillStyle = "rgba(2, 16, 16, 0.45)";
  ctx.beginPath();
  ctx.ellipse(cx, feet + 5, p.grounded ? 30 : 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Warm golden aura: the contrast anchor that keeps him readable
  const aura = ctx.createRadialGradient(cx, p.y + p.h / 2, 6, cx, p.y + p.h / 2, 86);
  aura.addColorStop(0, "rgba(255, 176, 72, 0.34)");
  aura.addColorStop(0.55, "rgba(255, 150, 50, 0.14)");
  aura.addColorStop(1, "rgba(255, 150, 50, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(cx - 90, p.y - 60, 180, 180);

  let sprite = "hanuman-idle", height = 96;
  if (p.attackTimer > 0) { sprite = "hanuman-attack"; height = 100; }
  else if (p.swinging) { sprite = "hanuman-jump"; height = 96; }
  else if (!p.grounded) sprite = p.vy < 60 ? "hanuman-jump" : "hanuman-fall";
  else if (Math.abs(p.vx) > 30)
    sprite = `hanuman-run-${Math.floor(p.runPhase) % 12}`;
  else if (p.healTimer > 0) sprite = "hanuman-hurt";
  const running = sprite.startsWith("hanuman-run-");
  const cycle = p.runPhase / 12 * Math.PI * 2;   // one full stride cycle
  // Body bob: rises between footfalls (frames 0 and 6), settles on each step
  const bob = running ? -Math.abs(Math.sin(cycle)) * 4.5
    : sprite === "hanuman-idle" ? Math.sin(p.animTime * 2.4) * 2 : 0;
  // Lean into the run/dash, plus a gentle rock synced to the stride
  const lean = clamp(p.vx * 0.00034, -0.16, 0.16)
    + (p.dashTimer > 0 ? p.facing * 0.14 : 0)
    + (running ? Math.sin(cycle) * 0.035 * p.facing : 0);
  // Squash on footfall, stretch at the top of the bob and in the air
  const stretch = running ? 1 + Math.abs(Math.sin(cycle)) * 0.035 - 0.02
    : p.grounded ? 1 : clamp(1 + Math.abs(p.vy) * 0.00006, 1, 1.07);

  ctx.save();
  try { ctx.filter = "saturate(1.18) brightness(1.06)"; } catch (e) {}
  ctx.translate(cx, feet + 4);
  ctx.rotate(lean);
  ctx.scale(2 - stretch, stretch);
  ctx.translate(-cx, -(feet + 4));
  drawSprite(sprite, cx, feet + 4 + bob, height, p.facing < 0, blink ? 0.45 : 1);
  if (sprite.startsWith("hanuman-run-") && !blink) {
    const frac = p.runPhase - Math.floor(p.runPhase);
    const next = `hanuman-run-${(Math.floor(p.runPhase) + 1) % 12}`;
    drawSprite(next, cx, feet + 4 + bob, height, p.facing < 0, frac * 0.55);
  }
  ctx.restore();

  // Attack arc swoosh
  if (p.attackTimer > 0 && !p.attackDown) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 160, ${p.attackTimer / 0.2 * 0.8})`;
    ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath();
    const a0 = p.facing > 0 ? -1.15 : Math.PI + 1.15;
    const a1 = p.facing > 0 ? 0.75 : Math.PI - 0.75;
    ctx.arc(cx, p.y + 26, 62, a0, a1, p.facing < 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHUD() {
  if (game.state === "title") return;
  const p = game.player;
  // Lotus-petal health
  for (let i = 0; i < p.maxHp; i++) {
    const x = 34 + i * 34, y = 34;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < p.hp ? "#ff9db8" : "rgba(120, 140, 135, 0.4)";
    ctx.strokeStyle = i < p.hp ? "#ffd3df" : "rgba(160, 180, 172, 0.5)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.quadraticCurveTo(-13, 2, -6, -12);
    ctx.quadraticCurveTo(0, -19, 6, -12);
    ctx.quadraticCurveTo(13, 2, 0, 13);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Prana orb + bar
  const ready = p.prana >= 40;
  ctx.save();
  const og = ctx.createRadialGradient(40, 76, 2, 40, 76, 17);
  og.addColorStop(0, ready ? "#ffe9b0" : "#b9c9bd");
  og.addColorStop(1, ready ? "#f08a1d" : "#5d7a6a");
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.arc(40, 76, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(4, 28, 28, 0.65)";
  roundRect(62, 68, 128, 15, 7); ctx.fill();
  ctx.fillStyle = ready ? "#ffb84d" : "#7fae8d";
  if (p.prana > 0) { roundRect(64, 70, 124 * p.prana / 100, 11, 5); ctx.fill(); }
  ctx.strokeStyle = "rgba(255, 217, 160, 0.55)"; ctx.lineWidth = 1.2;
  roundRect(62, 68, 128, 15, 7); ctx.stroke();
  ctx.beginPath();  // heal-cost tick at 40
  ctx.moveTo(62 + 128 * 0.4, 66); ctx.lineTo(62 + 128 * 0.4, 85); ctx.stroke();
  ctx.font = "12px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillStyle = "#cfe3d4";
  ctx.fillText(ready ? "prana — F to heal" : "prana", 62, 98);
  ctx.restore();

  // Mangoes + timer, top right
  drawSprite("mango", VIEW_W - 118, 52, 36);
  ctx.font = "700 20px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillStyle = "#ffe9c4";
  ctx.fillText(`${game.mangoes} / ${game.level.mangoes.length}`, VIEW_W - 96, 44);
  const mins = Math.floor(game.time / 60), secs = Math.floor(game.time % 60);
  ctx.font = "15px Georgia, serif"; ctx.fillStyle = "#bcd8c6";
  ctx.fillText(`${mins}:${String(secs).padStart(2, "0")}`, VIEW_W - 96, 66);

  // Toast hint
  if (game.hintTimer > 0 && game.hint) {
    ctx.font = "600 17px Georgia, serif"; ctx.textAlign = "center";
    const w = ctx.measureText(game.hint).width + 44;
    ctx.globalAlpha = clamp(game.hintTimer, 0, 1);
    ctx.fillStyle = "rgba(6, 34, 32, 0.85)";
    roundRect(VIEW_W / 2 - w / 2, VIEW_H - 58, w, 38, 19); ctx.fill();
    ctx.strokeStyle = "rgba(255, 196, 110, 0.55)"; ctx.stroke();
    ctx.fillStyle = "#ffe9c4";
    ctx.fillText(game.hint, VIEW_W / 2, VIEW_H - 33);
    ctx.globalAlpha = 1;
  }
  if (AudioSys.muted) {
    ctx.font = "14px Georgia, serif"; ctx.textAlign = "right";
    ctx.fillStyle = "#9fc4ae";
    ctx.fillText("muted (M)", VIEW_W - 18, VIEW_H - 16);
  }
}

/* ----------------------------------------------------------------- gamepad */
/* Standard mapping (Xbox / PlayStation / 8BitDo / Steam Controller when it
   presents as a standard gamepad): stick + D-pad move, A/Cross jump,
   X/Square gada (throw while carrying), B/Circle or RB dash,
   Y/Triangle heal, LB/LT pick up boulder, Start pause. */
const padPrev = new Map();
let padActive = false;
window.addEventListener("gamepadconnected", e => {
  const id = e.gamepad.id.replace(/\s*\(.*\)\s*$/, "").slice(0, 42);
  showHint(`Controller connected: ${id}`, 3.2);
});
window.addEventListener("gamepaddisconnected", () => {
  heldBy.gamepad.clear(); refreshKeys();
  document.body.classList.remove("gamepad-active");
  showHint("Controller disconnected", 2);
});
function rumble(strong, weak, ms) {
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (pad && pad.vibrationActuator && pad.vibrationActuator.playEffect) {
        pad.vibrationActuator.playEffect("dual-rumble", {
          duration: ms, strongMagnitude: strong, weakMagnitude: weak,
        }).catch(() => {});
        break;
      }
    }
  } catch (e) { /* rumble is a garnish, never a crash */ }
}
function pollGamepad() {
  if (!navigator.getGamepads) return;
  let pad = null;
  for (const candidate of navigator.getGamepads()) {
    if (candidate && candidate.connected) { pad = candidate; break; }
  }
  if (!pad) return;
  const btn = i => !!(pad.buttons[i] && pad.buttons[i].pressed);
  const axisX = pad.axes[0] || 0, axisY = pad.axes[1] || 0;
  const DEAD = 0.28;
  const held = {
    left: axisX < -DEAD || btn(14),
    right: axisX > DEAD || btn(15),
    down: axisY > 0.55 || btn(13),
    jump: btn(0),
  };
  const edge = {
    jump: btn(0), attack: btn(2), dash: btn(1) || btn(5),
    heal: btn(3), pickup: btn(4) || btn(6), pause: btn(9),
  };
  let anyInput = false;
  for (const [action, isHeld] of Object.entries(held)) {
    if (isHeld) { heldBy.gamepad.add(action); anyInput = true; }
    else heldBy.gamepad.delete(action);
  }
  for (const [action, isDown] of Object.entries(edge)) {
    const was = padPrev.get(action) || false;
    if (isDown && !was) {
      AudioSys.init();
      pressAction(action, "gamepad");
      anyInput = true;
    }
    padPrev.set(action, isDown);
  }
  refreshKeys();
  if (anyInput && !padActive) {
    padActive = true;
    document.body.classList.add("gamepad-active");  // hides the touch layer
  }
}

/* ------------------------------------------------------------- touch layer */
/* Virtual joystick (left, floating origin) + round buttons (right).
   Multi-touch via Pointer Events with per-pointer tracking, so run +
   jump + gada can all happen at once. Feeds the same input state and
   edge detection as keyboard and gamepad. */
(function setupTouch() {
  const layer = document.getElementById("touch");
  const joyZone = document.getElementById("joyZone");
  const joyBase = document.getElementById("joyBase");
  const joyKnob = document.getElementById("joyKnob");
  const params = new URLSearchParams(location.search);
  const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  if (coarse || params.get("touch") === "1") document.body.classList.add("touch-on");
  window.addEventListener("touchstart", () => {
    document.body.classList.add("touch-on");
    document.body.classList.remove("gamepad-active");
    padActive = false;
  }, { passive: true });
  document.addEventListener("gesturestart", e => e.preventDefault());
  layer.addEventListener("touchmove", e => e.preventDefault(), { passive: false });

  const joyPointers = new Map();   // pointerId -> {ox, oy}
  const RADIUS = 52;
  function joyVector(dx, dy) {
    const len = Math.hypot(dx, dy);
    const cl = Math.min(len, RADIUS);
    const nx = len ? dx / len * cl : 0, ny = len ? dy / len * cl : 0;
    joyKnob.style.transform = `translate(${nx}px, ${ny}px)`;
    const ux = len ? dx / len : 0, uy = len ? dy / len : 0;
    const mag = cl / RADIUS;
    const set = (action, on) => on ? heldBy.touch.add(action) : heldBy.touch.delete(action);
    set("left", mag > 0.3 && ux < -0.45);
    set("right", mag > 0.3 && ux > 0.45);
    set("down", mag > 0.55 && uy > 0.6);
    refreshKeys();
  }
  function joyEnd(id) {
    if (!joyPointers.has(id)) return;
    joyPointers.delete(id);
    if (joyPointers.size === 0) {
      joyBase.classList.remove("active");
      joyBase.style.left = ""; joyBase.style.top = ""; joyBase.style.bottom = "";
      joyKnob.style.transform = "";
      heldBy.touch.delete("left"); heldBy.touch.delete("right");
      heldBy.touch.delete("down");
      refreshKeys();
    }
  }
  joyZone.addEventListener("pointerdown", e => {
    e.preventDefault(); AudioSys.init();
    joyZone.setPointerCapture(e.pointerId);
    const rect = layer.getBoundingClientRect();
    const zone = joyZone.getBoundingClientRect();
    const half = joyBase.offsetWidth / 2 || 48;
    joyPointers.set(e.pointerId, { ox: e.clientX, oy: e.clientY });
    const bx = clamp(e.clientX - rect.left, half + 4, rect.width - half - 4);
    const by = clamp(e.clientY - rect.top, half + 4, rect.height - half - 4);
    joyBase.style.bottom = "auto";
    joyBase.style.left = `${bx - (zone.left - rect.left) - half}px`;
    joyBase.style.top = `${by - (zone.top - rect.top) - half}px`;
    joyBase.classList.add("active");
    joyVector(0, 0);
  });
  joyZone.addEventListener("pointermove", e => {
    const origin = joyPointers.get(e.pointerId);
    if (!origin) return;
    e.preventDefault();
    joyVector(e.clientX - origin.ox, e.clientY - origin.oy);
  });
  for (const ev of ["pointerup", "pointercancel"]) {
    joyZone.addEventListener(ev, e => { e.preventDefault(); joyEnd(e.pointerId); });
  }

  for (const btn of layer.querySelectorAll("button[data-key]")) {
    const action = btn.dataset.key;
    const pointers = new Set();
    btn.addEventListener("pointerdown", e => {
      e.preventDefault(); AudioSys.init();
      btn.setPointerCapture(e.pointerId);
      if (pointers.size === 0) {
        btn.classList.add("pressed");
        pressAction(action, "touch");
      }
      pointers.add(e.pointerId);
    });
    const off = e => {
      e.preventDefault();
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        btn.classList.remove("pressed");
        releaseAction(action, "touch");
      }
    };
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointercancel", off);
    btn.addEventListener("contextmenu", e => e.preventDefault());
  }
})();

/* -------------------------------------------------------------------- loop */
resetGame();
const params = new URLSearchParams(location.search);
if (params.get("start") === "1") {          // screenshot / debug entry point
  startGame();
  const sx = parseFloat(params.get("x") || "120");
  if (!Number.isNaN(sx) && sx > 120) {
    game.player.x = sx;
    game.camera.x = clamp(sx - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  }
}
let lastTime = performance.now();
let titlePan = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  pollGamepad();
  if (game.state === "title") {
    game.time += dt;
    titlePan += dt * 26;
    game.camera.x = 120 + Math.sin(titlePan * 0.004) * 320 + 320;
    updatePlatforms(dt);
  } else {
    // fixed-ish substeps keep collisions honest at low frame rates
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const sub = dt / steps;
    for (let i = 0; i < steps; i++) {
      update(sub);
      pressed.clear();  // edge presses fire once, not once per substep
    }
  }
  pressed.clear();
  drawWorld();
}
requestAnimationFrame(frame);
window.GAME = game;   // handy for debugging in the console
