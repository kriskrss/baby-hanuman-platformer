"use strict";
/* Baby Hanuman: Jungle of Kishkindha
   Game logic and input. level.js holds the level data, render.js everything
   that is drawn, audio.js everything that is heard. Vanilla JS + canvas, no build step. */

/* ------------------------------------------------------------------- input */
const keys = { left: false, right: false, up: false, down: false, jump: false, heal: false };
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
  KeyE: "pickup", KeyF: "heal", KeyP: "pause", Escape: "pause", KeyR: "restart", KeyM: "mute",
};
const LOOK_UP = new Set(["ArrowUp", "KeyW"]);       // these leap, and also aim the gada up
window.addEventListener("keydown", e => {
  // Enter presses the main button of whatever card is open, unless another one has the focus
  if (e.code === "Enter" && !e.repeat && openMenu() && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    return game.state === "paused" ? setPaused(false) : handleGlobalKey("jump");
  }
  const action = KEYMAP[e.code];
  if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.type === "range" && e.code.startsWith("Arrow")) return;         // the arrows move the slider
  // let Space / Enter work a focused button in the menus
  if (e.target instanceof HTMLButtonElement && e.code === "Space") return;
  e.preventDefault();
  AudioSys.init();
  if (LOOK_UP.has(e.code)) heldBy.keyboard.add("up");
  if (!e.repeat) pressAction(action, "keyboard");
});
window.addEventListener("keyup", e => {
  const action = KEYMAP[e.code];
  if (LOOK_UP.has(e.code)) heldBy.keyboard.delete("up");
  if (action) releaseAction(action, "keyboard");
});

/* Losing focus never delivers the keyup, so drop held keys and pause. */
function releaseAll() {
  for (const held of Object.values(heldBy)) held.clear();
  pressed.clear();
  refreshKeys();
}
window.addEventListener("blur", () => { releaseAll(); setPaused(true); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { releaseAll(); setPaused(true); }
  if (game.state === "story") Story.hold(document.hidden);
  AudioSys.suspend(document.hidden || (game.state === "paused" && !settingsFrom));
});

/* -------------------------------------------------------------------- game */
const game = {
  state: "title",           // title | playing | paused | dead | cleared | story
  index: 0,                 // which level
  level: null, player: null, camera: { x: 0, y: 0 },
  time: 0, mangoes: 0, checkpoint: { x: 120, y: 468 },
  projectiles: [], particles: [], floaters: [], impacts: [], shake: 0, fade: 0,
  hint: "", hintTimer: 0, banner: 0,
  freeze: 0,                // hit-stop, seconds
  fight: false,             // the boss is awake
  dim: 0,                   // 0 daylight to 1 dark
  lessonTime: 0, airRing: null,
  petalsLost: 0,
  world: 0,                 // which world the title shows
};

/* Easy mode (in the settings): more petals, a longer rest after a knock, and everybody else is slower. */
const PETALS = () => (save.easy ? 8 : 5);
const PACE = () => (save.easy ? 0.72 : 1);

function newPlayer(x, y) {
  return {
    x, y: y - 54, w: 36, h: 54, vx: 0, vy: 0, facing: game.level && game.level.dir < 0 ? -1 : 1,
    hp: PETALS(), maxHp: PETALS(), prana: game.level && game.level.breath ? 100 : 30, slow: 1, choke: 0, grounded: false, groundPlat: null,
    coyote: 0, jumpBuffer: 0, jumpHeld: false, dashTimer: 0, dashSafe: 0, dashCd: 0,
    wet: false, attackTimer: 0, attackCd: 0, attackHit: new Set(), attackDown: false, attackUp: false,
    iframes: 0, healTimer: 0, afterglow: 0, carrying: null, swinging: null, grabCd: 0,
    animTime: 0, runPhase: 0, safeX: x, safeY: y, deadTimer: 0,
    hurtTimer: 0, landTimer: 0, attackPose: 0, sit: false,
    giant: 0, big: 0, gliding: false, stepped: false, airPress: false, leapTrail: 0, waking: false,
    flipPose: 0, throwPose: 0, landPose: 0, cheerPose: 0, still: 0, crouch: 0, backhand: false, lastSwing: -9,
  };
}

function resetGame() {
  game.level = LEVELS[game.index].build();
  game.checkpoint = { ...game.level.spawn };
  game.player = newPlayer(game.checkpoint.x, game.checkpoint.y);
  game.camera.x = game.level.dir < 0 ? cameraTarget() : 0; game.camera.y = 0;
  game.banner = 3;
  game.time = 0; game.mangoes = 0;
  game.projectiles = []; game.particles = []; game.floaters = []; game.impacts = [];
  game.shake = 0; game.fade = 0; game.freeze = 0; game.dim = 0; game.fight = false; game.petalsLost = 0;
  game.lessonTime = 0; game.airRing = null;
}

function startLevel(index) {
  AudioSys.init();
  game.index = index;
  resetGame();
  game.hint = ""; game.hintTimer = 0;
  pressed.clear();                 // the press that closed the menu is not a leap
  game.state = "playing";
  for (const id of ["title", "map", "win", "paused", "story", "settings"]) {
    document.getElementById(id).classList.add("hidden");
  }
  AudioSys.suspend(false);
  if (document.activeElement) document.activeElement.blur();
  Offline.visit(WORLDS.indexOf(LEVELS[index].world));
}
const restartLevel = () => startLevel(game.index);

function showTitle() {
  showWorld(WORLDS.indexOf(LEVELS[Math.min(save.unlocked, LEVELS.length - 1)].world));
  game.state = "title";
  AudioSys.suspend(false);
  AudioSys.setBuzz(0);
  for (const id of ["win", "paused", "story"]) document.getElementById(id).classList.add("hidden");
  document.getElementById("title").classList.remove("hidden");
  if (!save.told.includes("level1")) Story.preload("level1");      // a new player's first tap starts a film
}
/* The title screen is about one world at a time. */
function showWorld(w) {
  game.world = w;
  const world = WORLDS[w], get = id => document.getElementById(id);
  game.index = clamp(save.unlocked, world.first, world.first + world.levels.length - 1);
  resetGame();
  get("place").textContent = world.place;
  get("dots").innerHTML = WORLDS.map((q, i) =>
    `<i class="${i === w ? "here" : q.first > save.unlocked ? "locked" : ""}"></i>`).join("");
  get("prevWorld").disabled = !canShow(w - 1);
  get("nextWorld").disabled = !canShow(w + 1);
  fillLevelList();
}
/* Where each world lies on the painted map, in hundredths. */
const PLACES = [[30, 68], [38, 32], [62, 77], [67, 50], [82, 35], [88, 11]];
function openMap() {
  document.getElementById("places").innerHTML = WORLDS.map((w, i) => `<button type="button" data-w="${i}" ${i === game.world ? "data-here " : ""}style="left:${PLACES[i][0]}%;top:${PLACES[i][1]}%"` +
    `${canShow(i) ? "" : ' class="locked" aria-disabled="true"'}>${i === game.world ? '<img src="assets/sprites/hanuman-idle.webp" alt="">' : ""}<i></i><span>${w.place}</span></button>`).join("");
  document.getElementById("title").classList.add("hidden");
  document.getElementById("map").classList.remove("hidden");
}
function closeMap(w = game.world) {
  document.getElementById("map").classList.add("hidden");
  document.getElementById("title").classList.remove("hidden");
  if (w !== game.world) showWorld(w);
}
/* The settings card, over the title or the pause card. The game stays as it was; only the music
   comes back while it is open, so that the sliders can be heard. */
let settingsFrom = null, settingsNote = "";
function openSettings(from, note = "") {
  settingsNote = note;
  settingsFrom = from;
  document.getElementById(from).classList.add("hidden");
  document.getElementById("settings").classList.remove("hidden");
  AudioSys.init();
  AudioSys.suspend(false);
  Offline.look();
  showSettings();
}
function closeSettings() {
  document.getElementById("settings").classList.add("hidden");
  document.getElementById(settingsFrom).classList.remove("hidden");
  settingsFrom = null;
  AudioSys.suspend(game.state === "paused");
}
function showSettings() {
  const get = id => document.getElementById(id), all = WORLDS.length, n = Offline.saved.size;
  get("musicVol").value = save.music ?? 10;
  get("sfxVol").value = save.sfx ?? 10;
  get("easyBtn").setAttribute("aria-checked", String(!!save.easy));
  get("offlineRow").hidden = !Offline.can;
  get("offlineBtn").hidden = Offline.busy || n === all;
  get("offlineNote").textContent = Offline.busy ? `Saving ${Math.floor(Offline.part * 100)}%. You can go on playing.`
    : settingsNote ? settingsNote
    : n === all ? "The whole game is on this device"
      : Offline.failed ? "That did not work. Is there internet, and enough room?"
        : n ? `Saved: ${[...Offline.saved].sort().map(w => WORLDS[w].place).join(", ")}`
          : `A world is saved once you play it${Offline.megabytes ? `. All: ${Offline.megabytes} MB` : ""}`;
}
Offline.changed = () => { if (settingsFrom) showSettings(); };
function setEasy(on) {
  const p = game.player;
  save.easy = on;
  keepSave();
  p.hp = on ? p.hp + PETALS() - p.maxHp : Math.min(p.hp, PETALS());
  p.maxHp = PETALS();
  showSettings();
}
const canShow = w => WORLDS[w] !== undefined && WORLDS[w].first <= save.unlocked;
function turnWorld(by) {
  if (!canShow(game.world + by)) return;
  AudioSys.play("ui-move");
  showWorld(game.world + by);
}
/* The level the big button starts. */
const nextUp = () => {
  const w = WORLDS[game.world];
  return clamp(save.unlocked, w.first, w.first + w.levels.length - 1);
};
/* A trail of pictures, one per level. Only the next one to play shows its name. */
function fillLevelList() {
  const list = document.getElementById("levels"), world = WORLDS[game.world], up = nextUp();
  list.textContent = "";
  world.levels.forEach((lv, n) => {
    const i = world.first + n, best = save.best[i], locked = i > save.unlocked;
    const b = document.createElement("button");
    b.type = "button";
    b.disabled = locked;
    b.className = locked ? "locked" : i < save.unlocked ? "done" : "";
    if (i === up) b.classList.add("up");
    b.innerHTML = `<span class="pic" style="background-image:url(assets/backgrounds/${lv.on}.webp)">` +
      `<img src="assets/sprites/${lv.pic}.webp" alt=""></span><small></small>`;
    const note = b.querySelector("small");
    if (i === up) note.textContent = lv.name;
    else if (best) note.innerHTML = `<img src="assets/sprites/mango.webp" alt="">${Number(best.mangoes)}`;
    b.title = lv.name;
    b.setAttribute("aria-label", `Level ${n + 1}, ${lv.name}` + (locked ? ", locked"
      : best ? `, best ${clock(best.time)} with ${best.mangoes} mangoes` : ""));
    b.addEventListener("click", () => openLevel(i));
    list.append(b);
  });
  document.getElementById("startBtn").setAttribute("aria-label", `Play level ${LEVELS[up].n}, ${LEVELS[up].name}`);
  document.getElementById("endingBtn").hidden = save.unlocked < world.first + world.levels.length;
}

/* A card that has only just opened ignores leaps and taps meant for what was there before. */
let cardAt = -1e9;
const newCard = () => { cardAt = performance.now(); };
const settled = () => performance.now() - cardAt > 450;
function finishLevel() {
  const L = game.level, lv = LEVELS[game.index], next = LEVELS[game.index + 1];
  const last = lv.n === lv.world.levels.length, w = WORLDS.indexOf(lv.world) + 1;
  game.state = "cleared";
  newCard();
  AudioSys.play("win");
  AudioSys.voice("v-win", 1, 0.5);
  AudioSys.duck(3.2);
  AudioSys.setBuzz(0);
  Story.fetch(`level${game.index + 2}`);           // the next scene's film or pictures, ready early
  const note = recordRun(game.index, game.time, game.mangoes);
  const get = id => document.getElementById(id);
  get("winKicker").textContent = last ? `World ${w} complete: ${lv.world.place}` : `Level ${lv.n} complete`;
  get("winTitle").textContent = last ? lv.world.done : lv.name;
  get("winStats").textContent = `${clock(game.time)}, with ${game.mangoes} of ${L.mangoes.length} mangoes` +
    (game.petalsLost ? "." : " and not one petal lost.");
  get("bestStats").textContent = note;
  get("nextBtn").textContent = !next ? "Back to the first morning" : last ? `On to ${next.world.place}` : `On to ${next.name}`;
  if (last) playEnding(lv.world, () => get("win").classList.remove("hidden"), 2.6);
  else get("win").classList.remove("hidden");
}
function playEnding(world, after, wait = 0) {
  game.state = "story";
  const names = world === WORLDS[WORLDS.length - 1] ? [world.story, "ending"] : [world.story];
  Story.playAll(names, () => { game.state = "cleared"; newCard(); after(); }, wait);
}
function nextLevel() {
  if (game.index === LEVELS.length - 1) showTitle(); else openLevel(game.index + 1);
}
/* Every level begins with its piece of the story, the first time it is opened. After
   that the storybook on the title screen has it. */
function openLevel(i) {
  const name = `level${i + 1}`, w = WORLDS.indexOf(LEVELS[i].world);
  if (Offline.can && navigator.onLine === false && !Offline.saved.has(w) && game.state === "title") {
    openSettings("title", `${WORLDS[w].place} needs the internet the first time`);
    return;
  }
  if (save.told.includes(name)) return startLevel(i);
  AudioSys.init();
  AudioSys.suspend(false);
  AudioSys.setBuzz(0);
  for (const id of ["title", "win", "paused"]) document.getElementById(id).classList.add("hidden");
  game.state = "story";
  newCard();
  Story.play(name, () => { save.told.push(name); keepSave(); startLevel(i); });
}
/* The storybook: this world's story so far, from the beginning, film and all. */
function readWorld(w) {
  const world = WORLDS[w], upTo = Math.min(save.unlocked, world.first + world.levels.length - 1), names = [];
  for (let i = world.first; i <= upTo; i++) names.push(`level${i + 1}`);
  if (save.unlocked >= world.first + world.levels.length) names.push(world.story);
  if (save.unlocked >= LEVELS.length && w === WORLDS.length - 1) names.push("ending");
  AudioSys.init();
  document.getElementById("title").classList.add("hidden");
  game.state = "story";
  Story.playAll(names, () => { showTitle(); showWorld(w); });
}

function setPaused(on) {
  if (on ? game.state !== "playing" : game.state !== "paused") return;
  game.state = on ? "paused" : "playing";
  document.getElementById("paused").classList.toggle("hidden", !on);
  AudioSys.suspend(on);
  if (!on && document.activeElement) document.activeElement.blur();
}

function handleGlobalKey(action) {
  if (action === "mute") {
    toggleSound();
    showHint(AudioSys.muted ? "Sound off" : "Sound on");
  }
  const go = action === "jump" || action === "attack";
  if (settingsFrom) { if (go || action === "pause") closeSettings(); return; }
  if (!document.getElementById("map").classList.contains("hidden")) { if (go || action === "pause") closeMap(); return; }
  if (game.state === "story" && (go || action === "right")) { if (settled()) Story.next(); }
  else if (game.state === "story" && action === "left") Story.back();
  else if (game.state === "story" && action === "pause") Story.skip();
  else if (game.state === "title" && go) openLevel(nextUp());
  else if (game.state === "title" && (action === "left" || action === "right")) turnWorld(action === "left" ? -1 : 1);
  else if (game.state === "cleared" && action === "jump") { if (settled()) nextLevel(); }
  else if (action === "pause" && (game.state === "playing" || game.state === "paused")) {
    setPaused(game.state === "playing");
  } else if (action === "restart" && (game.state === "playing" || game.state === "paused")) restartLevel();
}
function toggleSound() {
  save.muted = AudioSys.toggleMute();
  keepSave();
  showSound();
}
function showSound() {
  for (const b of document.querySelectorAll(".soundBtn:not(.cog)")) {
    b.classList.toggle("off", AudioSys.muted);
    b.setAttribute("aria-label", AudioSys.muted ? "Turn the sound on" : "Turn the sound off");
  }
}
for (const b of document.querySelectorAll(".soundBtn:not(.cog)")) b.addEventListener("click", toggleSound);
for (const [id, act] of Object.entries({
  startBtn: () => openLevel(nextUp()), bookBtn: () => readWorld(game.world), prevWorld: () => turnWorld(-1), nextWorld: () => turnWorld(1),
  endingBtn: () => {
    AudioSys.init();
    document.getElementById("title").classList.add("hidden");
    const w = game.world;
    playEnding(WORLDS[w], () => { showTitle(); showWorld(w); game.state = "title"; });
  },
  titleSet: () => openSettings("title"), pauseSet: () => openSettings("paused"), settingsBack: closeSettings,
  easyBtn: () => setEasy(!save.easy), offlineBtn: () => { settingsNote = ""; Offline.save(WORLDS.map((w, i) => i)); },
  worldMapBtn: openMap, mapBack: () => closeMap(),
  nextBtn: nextLevel, againBtn: restartLevel, resumeBtn: () => setPaused(false),
  restartBtn: restartLevel, mapBtn: showTitle, mapBtn2: showTitle, skipBtn: () => Story.skip(), backBtn: () => Story.back(),
})) document.getElementById(id).addEventListener("click", act);
document.getElementById("places").addEventListener("click", e => {
  const b = e.target.closest("button"), w = b ? +b.dataset.w : -1;
  if (!canShow(w)) return;
  closeMap(w);
});
window.addEventListener("load", () => document.getElementById("boot").classList.add("gone"));
setTimeout(() => document.getElementById("boot").classList.add("gone"), 7000);      // a slow picture must not keep anyone out
/* Swipe the title screen to turn to another world. */
let swipeX = null;
document.getElementById("title").addEventListener("pointerdown", e => { swipeX = e.clientX; });
window.addEventListener("pointerup", e => {
  const d = swipeX === null ? 0 : e.clientX - swipeX;
  swipeX = null;
  if (game.state === "title" && Math.abs(d) > 60 && document.getElementById("map").classList.contains("hidden")) turnWorld(d < 0 ? 1 : -1);
});
/* Phone browsers can report 100dvh taller than what shows, so measure it. */
function fitScreen() {
  const v = window.visualViewport;
  if (v && v.scale > 1.01) return;                // pinched in: leave the size alone
  document.documentElement.style.setProperty("--screen", `${v ? v.height : window.innerHeight}px`);
}
fitScreen();
window.addEventListener("resize", fitScreen);
if (window.visualViewport) window.visualViewport.addEventListener("resize", fitScreen);
document.getElementById("story").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) b.blur();                                // or the next Space would press it again
  else if (settled()) Story.next();
});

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

const HEAL_TIME = 0.55, AFTERGLOW = 0.9;            // seconds to mend a petal, then to sit in peace

/* ------------------------------------------------------------------ combat */
function hurtPlayer(dmg, fromX) {
  const p = game.player;
  if (p.iframes > 0 || p.giant > 0 || game.state !== "playing") return;
  p.hp -= dmg;
  game.petalsLost += dmg;
  game.freeze = 0.07;
  p.hurtTimer = 0.32;
  p.attackTimer = p.attackPose = 0;
  p.iframes = save.easy ? 2 : 1.1;
  p.healTimer = p.afterglow = 0;
  p.swinging = null;
  p.dashTimer = 0;
  if (p.carrying) dropBoulder(p.carrying, 0, 0);
  p.vx = (p.x + p.w / 2 < fromX ? -1 : 1) * 300;
  p.vy = -320;
  game.shake = Math.max(game.shake, 7);
  if (p.hp <= 0 && game.level.chance) {            // Yama looks the other way, once
    game.level.chance = false; p.hp = 3; p.iframes = 2.4;
    AudioSys.play("elder-bow", 0.7);
    burst(p.x + p.w / 2, p.y + p.h / 2, 40, "#ffd27a", 280, 5, -40);
    showHint("Yama: \"I saw nothing. Do go on.\"", 3);
  }
  if (p.hp > 0) { AudioSys.play("hurt"); AudioSys.voice("v-hurt"); }
  AudioSys.duck(0.35);
  rumble(0.65, 0.35, 170);
  burst(p.x + p.w / 2, p.y + p.h / 2, 10, "#ff9d7a", 200, 4);
  if (p.hp <= 0) killPlayer();
}

function killPlayer() {
  const p = game.player;
  game.state = "dead";
  p.deadTimer = 1.6;
  AudioSys.play("death");
  AudioSys.voice("v-fall");
  burst(p.x + p.w / 2, p.y + p.h / 2, 26, "#ffd9a0", 240, 5, 300);
}

function respawn() {
  const hp = game.player.maxHp;
  game.player = newPlayer(game.checkpoint.x, game.checkpoint.y);
  game.player.hp = hp;
  game.player.iframes = 2;      // blinking and safe, as after a hit; longer because the screen is fading in
  game.player.waking = true;    // and safe for as long as he has not moved yet
  game.projectiles = [];
  game.fight = false;
  if (game.level.chase) Object.assign(game.level.chase, { x: game.checkpoint.x - 900, on: false });
  game.camera.x = cameraTarget(); game.camera.y = cameraTargetY();
  for (const e of game.level.enemies) {
    if (e.boss) { if (!e.bowed) BOSSES[e.kind].reset(e); continue; }
    if (Math.hypot(e.homeX - game.checkpoint.x, e.homeY - game.checkpoint.y) < 900) {
      e.dead = false; e.fling = null; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY; e.vx = e.vy = 0; e.mode = "";
    }
  }
  game.state = "playing";
  AudioSys.play("respawn");
  AudioSys.voice("v-back", 1, 0.35);
  game.fade = 1;
}

function damageEnemy(e, dmg, fromX, knock = 260) {
  if (e.dead || e.bowed || e.state === "sleep") return;
  if (TOYS.has(e.kind)) {                          // bronze: clangs, and enjoys it
    e.flash = 0.2; AudioSys.play("clang", 1, 1, e.x);
    game.impacts.push({ x: e.x + e.w / 2, y: e.y + e.h / 2, life: 1, turn: Math.random(), big: false });
    return;
  }
  if (e.boss && BOSSES[e.kind].guard && BOSSES[e.kind].guard(e)) return;
  e.hp -= dmg;
  e.flash = 0.15;
  const out = e.hp <= 0, dir = e.x + e.w / 2 < fromX ? -1 : 1;
  game.freeze = Math.max(game.freeze, out ? 0.11 : 0.065);      // the hit lands, then the world moves
  game.shake = Math.max(game.shake, out ? 9 : 5);
  rumble(out ? 0.9 : 0.5, out ? 0.6 : 0.3, out ? 180 : 90);
  game.impacts.push({ x: e.x + e.w / 2 - dir * e.w * 0.3, y: e.y + e.h * 0.4, big: out, turn: Math.random(), life: 1 });
  const p = game.player;
  p.prana = clamp(p.prana + 13, 0, 100);
  AudioSys.play(out ? "gada-ko" : "gada-hit", 1, e.boss ? 0.8 : 1, e.x);
  if (out) { AudioSys.duck(0.25); AudioSys.voice("v-ko", 0.45, 0.22); }
  if (e.boss && e.hp > 0) AudioSys.play(BOSSES[e.kind].cry || "elder-call", 1, 1.15, e.x);
  burst(e.x + e.w / 2, e.y + e.h / 2, 12, "#ffe6a8", 220, 4);
  if (FLIERS.has(e.kind)) { e.vx += (e.x < fromX ? -1 : 1) * knock; e.vy -= 120; }
  if (e.hp <= 0 && e.boss) { BOSSES[e.kind].beaten(e); return; }
  if (e.hp <= 0) {
    e.dead = true;
    e.fling = { t: 0, vx: dir * (300 + knock * 0.4), vy: -620, dir };   // spins away off the screen
    p.prana = clamp(p.prana + 10, 0, 100);
    burst(e.x + e.w / 2, e.y + e.h / 2, 24, "#bfe8a8", 260, 5, 350);
    floater(e.x + e.w / 2, e.y - 8, FLIERS.has(e.kind) ? "Bonk!" : "Scram!", "#ffe6a8");
    if (e.kind === "langur") AudioSys.play("langur-yelp", 1, 1, e.x);
    if (SNAKES.has(e.kind)) AudioSys.play("cobra-hiss", 0.8, 0.75, e.x);
  }
}

/* ----------------------------------------------------------------- boulder */
function dropBoulder(b, vx, vy) {
  const p = game.player;
  b.state = "thrown"; b.vx = vx; b.vy = vy; b.thrownByPlayer = true;
  b.x = p.x + p.w / 2; b.y = p.y - b.r - 6;
  p.carrying = null;
  if (vx) p.throwPose = THROW;
}

function updateBoulder(b, dt) {
  const p = game.player;
  if (game.level.tortoise && b.state !== "carried") return updateTortoise(b, dt);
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
  if (b.state === "idle") {
    // crumbled or drifted floor: do not hang in the air
    const held = solidPlatforms().some(f => b.x > f.x - 6 && b.x < f.x + f.w + 6 &&
      Math.abs(b.y + b.r - f.y) < 3);
    if (!held) { b.state = "thrown"; b.vx = b.vy = 0; }
    return;
  }
  if (b.state === "thrown") {
    b.vy += GRAV * 0.92 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.spin += b.vx * dt * 0.02;
    // smash enemies (small AoE)
    for (const e of game.level.enemies) {
      if (e.dead || e.bowed) continue;
      const dx = e.x + e.w / 2 - b.x, dy = e.y + e.h / 2 - b.y;
      if (dx * dx + dy * dy < (b.r + 46) ** 2) {
        damageEnemy(e, 3, b.x, 380);
        burst(b.x, b.y, 16, "#d8c9a8", 260, 5);
        AudioSys.play("boulder-smash", 1, 1, b.x);
        b.state = "gone"; b.respawn = 2.5;
        return;
      }
    }
    // break the cracked wall
    for (const wall of game.level.platforms) if ((cracked(wall) || wall.type === "glaze") && !wall.broken && b.x + b.r > wall.x && b.x - b.r < wall.x + wall.w &&
        b.y + b.r > wall.y && b.y - b.r < wall.y + wall.h) {
      smash(wall, b.y);
      b.state = "gone"; b.respawn = 3;
      return;
    }
    // land / smash on solid ground
    for (const plat of game.level.platforms) {
      if ((plat.type === "wall" && plat.broken) || plat.state === "gone") continue;
      if (b.x > plat.x - 6 && b.x < plat.x + plat.w + 6 &&
          b.y + b.r >= plat.y && b.y + b.r <= plat.y + 34 && b.vy > 0) {
        if (Math.abs(b.vx) > 240 || b.vy > 520) {
          AudioSys.play("boulder-smash", 0.9, 1, b.x);
          game.shake = Math.max(game.shake, 6);
          burst(b.x, plat.y, 20, "#cbbfa5", 260, 5, 650);
          b.state = "gone"; b.respawn = 2.5;
        } else {
          b.state = "idle"; b.y = plat.y - b.r; b.vx = b.vy = 0;
          AudioSys.play("land-hard", 1, 0.8, b.x);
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
    !p.broken && !(p.after && !game.level.boss.bowed) && !(p.type === "water" && !onWater()) && !(p.type === "beat" && beatLeft(p) <= 0) &&
    !(p.type === "crumble" && p.state === "gone"));
}

function updatePlatforms(dt) {
  const p = game.player;
  for (const plat of game.level.platforms) {
    if (moveSpecial(plat, dt)) continue;
    if (plat.type === "bud") {
      plat.squash = Math.max(0, plat.squash - dt * 3);
    } else if (plat.type === "lotus" || plat.type === "mover") {
      const nx = plat.ox + Math.sin(game.time * plat.speed + plat.phase) * plat.rx;
      const ny = plat.oy + Math.sin(game.time * plat.speed * (plat.type === "lotus" ? 1.7 : 1) + plat.phase) * plat.ry;
      plat.dx = nx - plat.x; plat.dy = ny - plat.y;
      plat.x = nx; plat.y = ny;
      if (p && p.groundPlat === plat) { p.x += plat.dx; p.y += plat.dy; }
    } else if (plat.type === "crumble") {
      if (plat.state === "shaking") {
        plat.timer -= dt;
        if (plat.timer <= 0) {
          plat.state = game.level.fade ? "gone" : "falling"; plat.timer = game.level.fade ? 1.8 : 0;
          if (!game.level.fade) AudioSys.play("crumble-fall", 1, 1, plat.x);
        }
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

/* What the floor under him sounds like. */
function footstep(p, L) {
  const under = p.groundPlat ? p.groundPlat.type : "ground";
  return L.step ? L.step : ["branch", "mover", "lotus"].includes(under) ? "step-wood"
    : under === "ground" && !L.dark ? "step-grass" : "step-stone";
}

function updatePlayer(dt) {
  const p = game.player;
  const L = game.level;
  p.animTime += dt;
  poseClocks(p, dt);
  if (p.grounded) {
    const prevFrame = Math.floor(p.runPhase) % 12;
    p.runPhase += Math.abs(p.vx) * dt / 10;  // 12 units = one full stride
    const frame = Math.floor(p.runPhase) % 12;
    if (frame !== prevFrame && (frame === 0 || frame === 6) && Math.abs(p.vx) > 120) {
      AudioSys.play(footstep(p, L));
      // footfall dust: plants him in the world
      burst(p.x + p.w / 2 - p.facing * 10, p.y + p.h - 2, 3, "#b9c9a8", 55, 2.4, 130);
    }
  }
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  p.dashSafe = Math.max(0, p.dashSafe - dt);
  p.landTimer = Math.max(0, p.landTimer - dt);
  p.attackPose = Math.max(0, p.attackPose - dt);
  p.iframes = Math.max(0, p.iframes - dt);
  if (p.waking) {
    if (pressed.size || Object.values(keys).some(Boolean)) p.waking = false;
    else p.iframes = Math.max(p.iframes, 0.8);
  }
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
    if (Math.abs(v.angle) > 1.25) { v.angle = Math.sign(v.angle) * 1.25; v.angVel = 0; }
    const ex = v.ax + Math.sin(v.angle) * v.len;
    const ey = v.ay + Math.cos(v.angle) * v.len;
    p.x = ex - p.w / 2; p.y = ey - 18;
    p.vx = Math.cos(v.angle) * v.angVel * v.len;
    p.vy = -Math.sin(v.angle) * v.angVel * v.len;
    p.facing = p.vx >= 0 ? 1 : -1;
    updateGiant(p, dt);
    collect(p, L);
    if (pressed.has("jump") || pressed.has("dash")) {
      p.swinging = null;
      p.grabCd = 0.45;
      p.vx = clamp(p.vx * 1.15 + p.facing * 170, -640, 640);
      p.vy = Math.min(p.vy, 0) - 560; p.flipPose = FLIP;
      AudioSys.play("jump", 1, 1.12);
      AudioSys.voice("v-dash", 0.3);
      AudioSys.play("vine", 0.6, 1.1);
      burst(p.x + p.w / 2, p.y + 20, 8, "#bfe8a8", 140, 3, 150);
    }
    return;
  }

  /* --- heal channel --- */
  const sits = keys.heal && p.grounded && !p.carrying && !keys.left && !keys.right && Math.abs(p.vx) < 60 && can("still");
  if (sits && p.healTimer <= 0 && !game.level.breath && (p.prana < 100 || p.hp < p.maxHp)) {   // stillness fills him up
    p.prana = Math.min(100, p.prana + 20 * dt); p.afterglow = Math.max(p.afterglow, 0.5);
  }
  if ((pressed.has("heal") || sits) && p.grounded && !p.carrying &&
      p.prana >= 40 && p.hp < p.maxHp && p.healTimer <= 0) {
    p.healTimer = HEAL_TIME;
    p.attackPose = 0;
    AudioSys.play("heal");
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
      floater(p.x + p.w / 2, p.y - 30, "+1 petal", "#ffb7c9");
      p.afterglow = AFTERGLOW;
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        game.particles.push({ x: p.x + p.w / 2, y: p.y + 26, vx: Math.cos(a) * 130, vy: Math.sin(a) * 90 - 40, life: 0.8, maxLife: 0.8,
          color: i % 2 ? "#ffb7c9" : "#ffe6a8", size: 4, grav: 30 });
      }
    }
  }
  // he stays sitting for a moment, unless there is something to do
  p.afterglow = keys.left || keys.right || keys.jump || !p.grounded || p.attackPose > 0 || p.dashTimer > 0 || p.carrying
    ? 0 : Math.max(0, p.afterglow - dt);

  /* --- boulder pickup / throw --- */
  if (pressed.has("pickup") && !useNearby()) {
    if (p.carrying) {
      const b = p.carrying;
      if (L.tortoise) dropBoulder(b, p.facing * 90, -120); else dropBoulder(b, p.facing * 540 + p.vx * 0.35, -430);
      AudioSys.play("boulder-throw"); AudioSys.voice("v-swing", 0.4);
    } else {
      for (const b of L.boulders) {
        if (b.state === "idle" &&
            Math.abs(b.x - (p.x + p.w / 2)) < 74 &&
            Math.abs(b.y - (p.y + p.h / 2)) < 84) {
          b.state = "carried"; p.carrying = b;
          AudioSys.play("boulder-pickup");
          AudioSys.voice("v-lift");
          showHint(L.tortoise ? "Kurma: \"Take your time.\"" : "Got it! " + (touchOn() || padActive ? "Swing" : "J or E") + " to throw the boulder.", 1.8);
          break;
        }
      }
    }
  }

  /* --- attack (or throw, while carrying) --- */
  if (pressed.has("attack") && L.noGada) showHint("The gada will not lift. It is only heavy now.", 1.4);
  if (pressed.has("attack") && !L.noGada && p.attackCd <= 0 && p.healTimer <= 0) {
    if (p.carrying) {
      const b = p.carrying;
      dropBoulder(b, p.facing * 560 + p.vx * 0.35, keys.down && !p.grounded ? 60 : -440);
      AudioSys.play("boulder-throw"); AudioSys.voice("v-swing", 0.4);
      p.attackCd = 0.3;
    } else {
      p.attackTimer = 0.2; p.attackPose = SWING; p.attackCd = 0.34;
      p.backhand = !p.backhand && p.animTime - p.lastSwing < 0.7; p.lastSwing = p.animTime;      // forehand, then backhand
      p.attackHit.clear();
      p.attackDown = keys.down && !p.grounded;
      p.attackUp = keys.up && !p.attackDown;
      if (p.attackUp) { p.attackTimer = 0.3; p.attackPose = WHIRL; p.attackCd = 0.46; }
      AudioSys.play("gada-swing", 1, p.attackUp ? 0.86 : 1);
      if (!p.attackUp && !p.attackDown && can("sun")) game.projectiles.push({ kind: "sunbolt", owner: null, reflected: true,
        x: p.x + p.w / 2 + p.facing * 34, y: p.y + 24, vx: p.facing * 540, vy: 0, r: 18, life: 0.6 });
      AudioSys.voice("v-swing", 0.3);
    }
  }
  if (p.attackTimer > 0) {
    p.attackTimer -= dt;
    const hb = p.attackUp ? { x: p.x + p.w / 2 - 88, y: p.y - 94, w: 176, h: 94 + p.h - 16 } : p.attackDown
      ? { x: p.x - 8, y: p.y + p.h - 6, w: p.w + 16, h: 52 }
      : { x: p.facing > 0 ? p.x + p.w - 6 : p.x - 56, y: p.y + 2, w: 62, h: 52 };
    if (p.giant > 0) { hb.x -= 34; hb.w += 68; hb.y -= 60; hb.h += 60; }
    if (L.great) greatSwing(p, hb);
    breakPots(hb);
    for (const e of L.enemies) {
      if (!e.dead && !p.attackHit.has(e) && overlap(hb, e) && (!p.attackUp || inWhirl(p, e))) {
        p.attackHit.add(e);
        damageEnemy(e, L.great || p.giant > 0 ? 2 : 1, p.x + p.w / 2);
        if (p.attackDown) p.vy = -620;         // pogo bounce
        else if (!p.attackUp) p.vx -= p.facing * 90;             // little recoil
      }
    }
    for (const pr of game.projectiles) {        // bat venom and mangoes back
      if (pr.reflected || pr.kind === "wave" || pr.kind === "pillar") continue;
      if (overlap(hb, { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 })) reflect(pr);
    }
  }

  /* --- dash --- */
  updateGiant(p, dt);
  const grew = pressed.has("dash") && tryGiant(p);
  if (pressed.has("dash") && L.noDash) showHint("There was something his legs used to do...", 1.4);
  if (pressed.has("dash") && !grew && !L.noDash && p.dashCd <= 0 && !p.carrying && p.healTimer <= 0) {
    p.dashTimer = 0.16; p.dashCd = 0.5;
    p.vy = Math.min(p.vy, 0);
    p.dashSafe = 0.16 + 0.24;      // stays untouchable for a moment after it ends
    AudioSys.play("dash");
    AudioSys.voice("v-dash", 0.4);
    game.shake = Math.max(game.shake, 4);
    rumble(0.35, 0.5, 90);
    for (let i = 0; i < 12; i++) game.particles.push({ x: p.x + p.w / 2 - p.facing * 10, y: p.y + 6 + Math.random() * p.h,
      vx: -p.facing * (160 + Math.random() * 320), vy: (Math.random() - 0.5) * 130, life: 0.38, maxLife: 0.4,
      color: i % 3 ? "#ffcf87" : "#fff6d8", size: 3 + Math.random() * 4, grav: 60 });
  }

  /* --- horizontal movement --- */
  const move = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (move !== 0 && p.healTimer <= 0) p.facing = move;
  const maxSpeed = (p.carrying ? 272 : 335) * p.slow;
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.facing * 640;
    p.vy = Math.min(p.vy, 40);
    if (Math.random() < 0.3) game.particles.push({ x: p.x + p.w / 2 - p.facing * 14, y: p.y + Math.random() * p.h,
      vx: -p.facing * 60, vy: 0, life: 0.32, maxLife: 0.32,
      color: "#ffcf87", size: 3, grav: 0 });
  } else {
    const accel = p.grounded ? 2600 : 1750;
    const target = move * maxSpeed * (p.healTimer > 0 ? 0 : 1);
    if (p.vx < target) p.vx = Math.min(target, p.vx + accel * dt);
    else if (p.vx > target) p.vx = Math.max(target, p.vx - accel * dt);
  }

  /* --- jumping: coyote + buffer + variable height --- */
  if (p.grounded) p.coyote = 0.1; else p.coyote = Math.max(0, p.coyote - dt);
  swim(p, dt);
  airPowers(p, dt);
  if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0) && p.healTimer <= 0) {
    p.vy = L.low ? -640 : p.carrying ? -715 : -800;
    p.grounded = false; p.coyote = 0; p.jumpBuffer = 0; p.jumpHeld = true;
    AudioSys.play("jump", 1, p.carrying ? 0.85 : 1);
    AudioSys.voice("v-jump", 0.2);
    burst(p.x + p.w / 2, p.y + p.h, 7, "#cfe8c8", 110, 3, 260);
  }
  if (!keys.jump && p.jumpHeld && p.vy < -300) { p.vy = -300; p.jumpHeld = false; }
  if (p.vy >= 0) p.jumpHeld = false;

  p.vy = Math.min(p.vy + GRAV * (p.wet ? 0.3 : L.grav) * dt, p.wet ? 190 : L.grav < 1 ? 520 : 980);
  p.lifted = L.drafts.some(d => overlap(p, d));
  if (p.lifted && p.dashTimer <= 0) {            // Vayu's breath
    if (p.vy > -430) p.vy = Math.max(-430, p.vy - 4400 * dt);
    p.jumpHeld = false;
  }

  /* --- integrate + collide --- */
  const wasGrounded = p.grounded;
  const prevBottom = p.y + p.h;
  p.x += p.vx * dt;
  const pen = game.fight && !L.arena.open;
  const end = pen ? L.arena.x1 : L.boss && !L.boss.bowed && L.arena.open ? L.arena.x1 + 130 : L.width - 8;
  p.x = clamp(p.x, pen ? L.arena.x0 : 8, end - p.w);
  for (const plat of solidPlatforms()) {
    if (SOLID.has(plat.type) && overlap(p, plat) && !(p.y + p.h <= plat.y + 14 && p.vy >= 0)) {
      if (p.vx > 0) p.x = plat.x - p.w;
      else if (p.vx < 0) p.x = plat.x + plat.w;
      p.vx = 0;
    }
  }
  p.y += p.vy * dt;
  p.grounded = false; p.groundPlat = null;
  for (const plat of solidPlatforms()) {
    if (!overlap(p, plat)) continue;
    const oneWay = !SOLID.has(plat.type);
    if (p.vy >= 0 && prevBottom <= plat.y + 14) {
      p.y = plat.y - p.h;
      if (plat.type === "bud") {                 // sprung! hold nothing, just fly
        p.vy = -plat.power; p.jumpHeld = false; p.coyote = 0; plat.squash = 1;
        AudioSys.play("bud");
        AudioSys.voice("v-bud", 0.6);
        burst(p.x + p.w / 2, plat.y, 14, "#ffc2d4", 200, 4, 260);
        break;
      }
      p.fallSpeed = p.vy;
      if (plat.type === "goose" && !wasGrounded) AudioSys.play("honk", 0.7, 1, plat.x);
      p.vy = 0; p.grounded = true; p.groundPlat = plat;
      if (plat.type === "crumble" && plat.state === "idle") {
        plat.state = "shaking"; plat.timer = L.fade ? 0.8 : 0.55;
        AudioSys.play("crumble", 1, 1, plat.x);
      }
    } else if (!oneWay && p.vy < 0 && p.y < plat.y + plat.h) {
      p.y = plat.y + plat.h; p.vy = 0;
    }
  }
  if (p.grounded && !wasGrounded) {
    AudioSys.play(p.fallSpeed > 820 ? "land-hard" : "land", clamp(0.45 + p.fallSpeed / 900, 0.5, 1));
    AudioSys.play(footstep(p, L), 1.3, 0.9);
    p.landTimer = 0.14; p.landPose = LANDING;
    if (p.fallSpeed > 820) puff("dust", p.x + p.w / 2, p.y + p.h + 4, 190);
    burst(p.x + p.w / 2, p.y + p.h, 6, "#cfe8c8", 100, 3, 300);
  }
  if (p.grounded && p.groundPlat && ["ground", "stone", "branch", "bank"].includes(p.groundPlat.type)) {
    // remember firm ground only: never a ledge lip, never inside a hazard
    const g = p.groundPlat, room = { x: p.x - 34, y: p.y, w: p.w + 68, h: p.h + 8 };
    if (p.x > g.x + 20 && p.x + p.w < g.x + g.w - 20 && !L.hazards.some(hz => overlap(room, hz))) {
      p.safeX = p.x; p.safeY = g.y;
    }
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
          p.dashTimer = p.attackTimer = p.attackPose = p.coyote = 0; p.gliding = false;
          v.angVel = clamp(p.vx / v.len, -1.6, 1.6) +
                     (p.vx >= 0 ? 0.35 : -0.35);
          AudioSys.play("vine");
          showHint(touchOn() || padActive ? "Swing! Push left and right, jump to let go." : "Swing! Pump A / D, Space to let go.", 1.6);
          return;
        }
      }
    }
  }

  /* --- hazards --- */
  for (const hz of L.hazards) {
    if (overlap(p, hz)) {
      if (hz.kind === "water") { AudioSys.play("splash"); puff("splash", p.x + p.w / 2, hz.y + 10, 240); }
      hurtPlayer(1, p.x + p.w / 2 + (p.vx > 0 ? 60 : -60));
      if (game.state === "playing") {
        p.x = p.safeX; p.y = p.safeY - p.h; p.vx = 0; p.vy = 0; p.dashTimer = 0;
        p.iframes = Math.max(p.iframes, 1.2);
      }
      return;
    }
  }
  // off the bottom, or in a climb, a long way below the last safe branch
  if (p.y > VIEW_H + 90 || (L.vertical && !p.lifted && p.y > p.safeY + 460)) {
    hurtPlayer(1, p.x);
    if (game.state === "playing") {
      p.x = p.safeX; p.y = p.safeY - p.h; p.vx = 0; p.vy = 0; p.dashTimer = 0;
      game.fade = 0.7;
    }
    return;
  }

  /* --- pickups, checkpoints, goal --- */
  collect(p, L);
  for (const m of L.lamps) {
    if (!m.lit && Math.abs(m.x - (p.x + p.w / 2)) < 90 && Math.abs(m.y - (p.y + p.h)) < 90) {
      m.lit = true;
      AudioSys.play("lamp", 1, 1, m.x);
      burst(m.x, m.y - 22, 8, "#ffd27a", 90, 3, -80);
    }
  }
  for (const c of L.checkpoints) {
    if (!c.lit && Math.abs(c.x - (p.x + p.w / 2)) < 56 && Math.abs(c.y - (p.y + p.h)) < 70) {
      c.lit = true;
      game.checkpoint = { x: c.x, y: c.y };
      AudioSys.play("checkpoint");
      AudioSys.duck(1);
      burst(c.x, c.y - 60, 20, "#ffd9a0", 160, 4, -60);
      showHint("The diya remembers you. Checkpoint lit.");
    }
  }
  if ((!L.boss || L.boss.bowed) && p.grounded && Math.abs(L.goal.x - (p.x + p.w / 2)) < 40 &&
      Math.abs(p.y + p.h - L.goal.y) < 20) {
    if (!L.tortoise || p.carrying || Math.abs(L.boulders[0].x - L.goal.x) < 180) finishLevel();
    else showHint("Where is your friend?");
  }
}

function collect(p, L) {
  for (const m of L.mangoes) {
    if (!m.taken && Math.abs(m.x - (p.x + p.w / 2)) < 42 &&
        Math.abs(m.y - (p.y + p.h / 2)) < 52) {
      m.taken = true; game.mangoes++;
      p.prana = clamp(p.prana + 8, 0, 100);
      AudioSys.mango(m.x, game.mangoes === L.mangoes.length);
      burst(m.x, m.y, 14, "#ffc46e", 170, 4, 200);
      floater(m.x, m.y - 24, "Mango!", "#ffc46e");
    }
  }
}

function updateEnemies(dt) {
  const p = game.player;
  let nearestBee = 1e9;
  for (const e of game.level.enemies) {
    if (e.dead) continue;
    if (e.boss) { BOSSES[e.kind].update(e, dt); continue; }
    e.flash = Math.max(0, e.flash - dt);
    e.timer -= dt;
    if (game.fight) {                              // a boss fight is between two: everyone else goes home
      e.mode = ""; e.vx = e.vy = 0; e.timer = Math.max(e.timer, 1);
      e.x += (e.homeX - e.x) * Math.min(1, dt * 4); e.y += (e.homeY - e.y) * Math.min(1, dt * 4);
      continue;
    }
    const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
    const ecx = e.x + e.w / 2, ecy = e.y + e.h / 2;
    const dist = Math.hypot(pcx - ecx, pcy - ecy);

    if (e.kind === "bee" || e.kind === "wasp") nearestBee = Math.min(nearestBee, dist);
    if (e.kind === "bee") {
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
    } else if (SNAKES.has(e.kind)) {
      updateSnake(e, dt, pcx, pcy, dist);
    } else if (e.kind === "langur") {
      e.facing = pcx >= ecx ? 1 : -1;
      if (e.timer <= 0 && dist < 520) {
        e.timer = 2.7;
        AudioSys.play("langur-chatter", clamp(1.1 - dist / 700, 0.2, 1), 1, ecx);
        const flight = 1.05;
        game.projectiles.push({ kind: "mango", owner: e, x: ecx, y: e.y + 6,
          vx: (pcx - ecx) / flight, vy: (pcy - e.y) / flight - 0.5 * 900 * flight,
          r: 13, life: 3, spin: 0 });
      }
    }

    else if (SWOOPERS.has(e.kind)) updateSwooper(e, dt, pcx, pcy, dist);
    else if (e.kind === "wasp") updateWasp(e, dt, pcx, pcy, dist);
    else if (CHARGERS[e.kind]) updateCharger(e, dt, pcx, pcy, dist);
    else updateFoe(e, dt, pcx, pcy, dist);

    if (p.dashSafe <= 0 && e.mode !== "dizzy" && e.kind !== "hush" && !TOYS.has(e.kind) && overlap(p, e)) hurtPlayer(1, ecx);  // dash slips past
  }
  AudioSys.setBuzz(nearestBee < 340 ? clamp(0.4 * (1 - nearestBee / 340), 0, 0.4) : 0);
}

function updateProjectiles(dt) {
  const p = game.player;
  for (const pr of game.projectiles) {
    pr.life -= dt;
    if (pr.kind === "pillar") { updatePillar(pr, dt); continue; }
    if (pr.kind === "wave") {
      pr.x += pr.vx * dt;
      const wave = { x: pr.x - 16, y: pr.y - 26, w: 32, h: 26 };
      if (p.dashSafe <= 0 && overlap(wave, p)) { hurtPlayer(1, pr.x); pr.life = 0; }
      if (Math.random() < 0.5) burst(pr.x, pr.y - 4, 1, "#d9b98a", 90, 4, 300);
      continue;
    }
    if (pr.kind !== "sunbolt") pr.vy += (pr.kind === "mango" ? 900 : 620) * dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.spin !== undefined) pr.spin += dt * 7;
    const box = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
    if (pr.reflected) {
      const hit = game.level.enemies.find(e => !e.dead && !e.bowed && overlap(box, e));
      if (hit) { damageEnemy(hit, pr.kind === "sunbolt" ? 1 : 2, pr.x - pr.vx); pr.life = 0; continue; }
    } else if (p.dashSafe <= 0 && overlap(box, p)) { hurtPlayer(1, pr.x); pr.life = 0; continue; }
    for (const plat of solidPlatforms()) {
      if (pr.x > plat.x && pr.x < plat.x + plat.w &&
          pr.y + pr.r >= plat.y && (plat.type === "wall" ? pr.y < plat.y + plat.h : pr.y < plat.y + 30 && pr.vy > 0)) {
        pr.life = 0;
        if (Math.abs(pr.x - p.x) < 620) AudioSys.play("splat", 0.8, pr.kind === "venom" ? 1.25 : 0.9, pr.x);
        burst(pr.x, plat.type === "wall" ? pr.y : plat.y, 8, pr.kind === "venom" ? "#9fe870" : "#ffc46e", 130, 3.5);
      }
    }
    if (pr.y > VIEW_H + 60) pr.life = 0;
  }
  game.projectiles = game.projectiles.filter(pr => pr.life > 0);
}

/* Look up and swing: the gada goes once round his raised hands. */
const WHIRL = 0.36;                                // seconds the pose lasts
function inWhirl(p, e) {
  const cx = p.x + p.w / 2, cy = p.y - 6;
  return Math.hypot(clamp(cx, e.x, e.x + e.w) - cx, clamp(cy, e.y, e.y + e.h) - cy) < 90;
}

/* A well-timed gada swing sends a shot back to whoever threw it. */
function reflect(pr) {
  const p = game.player, o = pr.owner;
  pr.reflected = true; pr.life = 2;
  const g = pr.kind === "mango" ? 900 : 620, t = 0.45;
  if (o && !o.dead && !o.bowed && Math.abs(o.x - p.x) < 640) {
    pr.vx = (o.x + o.w / 2 - pr.x) / t;
    pr.vy = (o.y + o.h / 2 - pr.y) / t - 0.5 * g * t;
  } else { pr.vx = p.facing * 460; pr.vy = -180; }
  p.prana = clamp(p.prana + 5, 0, 100);
  game.freeze = 0.05;
  AudioSys.play("reflect", 1, 1, pr.x);
  burst(pr.x, pr.y, 10, "#fff0c0", 200, 3.5);
  floater(pr.x, pr.y - 20, "Return!", "#fff0c0");
}

/* ------------------------------------------------------------ langur elder */
/* A gentle boss. He tests Hanuman and bows when bested:
   rest -> crouch -> leap (ground wave on landing) or throw (three mangoes,
   which can be batted back). He only hurts on the way down. */
function resetElder(e) {
  Object.assign(e, { x: e.homeX, y: e.homeY, vx: 0, vy: 0, hp: e.maxHp, state: "sleep",
    timer: 0, move: 0, flash: 0, facing: -1 });
}
function elderBows(e) {
  e.hp = 0; e.bowed = true; e.state = "bow"; e.timer = 0;
  e.y = e.homeY; e.vx = e.vy = 0;
  game.fight = false;
  game.projectiles = [];
  game.shake = 8;
  AudioSys.play("elder-bow");
  AudioSys.duck(2.5); game.player.cheerPose = CHEER;
  burst(e.x + e.w / 2, e.y + 40, 40, "#ffd27a", 300, 5, 200);
  showHint("The elder bows. The temple door opens for you.", 4);
}
BOSSES.elder = { name: "The Langur Elder", update: updateElder, reset: resetElder, beaten: elderBows };
function updateElder(e, dt) {
  const p = game.player, A = game.level.arena;
  const pcx = p.x + p.w / 2, ecx = e.x + e.w / 2;
  e.flash = Math.max(0, e.flash - dt);
  e.timer -= dt;
  const angry = e.hp <= e.maxHp / 2;
  if (e.state !== "leap" && !e.bowed) e.facing = pcx >= ecx ? 1 : -1;
  if (e.state === "sleep") {
    if (p.x > A.x0 + 60 && p.grounded) {
      game.fight = true;
      e.state = "rest"; e.after = ""; e.timer = 1.5;
      if (p.carrying) dropBoulder(p.carrying, 0, 0);
      AudioSys.play("elder-roar", 1, 1, ecx);
      game.shake = 6;
      showHint("The langur elder: \"Show me your heart, little one!\"", 3);
    }
  } else if (e.state === "rest" && e.timer <= 0) {
    e.state = e.move++ % 3 === 1 ? "aim" : "crouch";
    e.timer = angry ? 0.42 : 0.6;
  } else if (e.state === "crouch" && e.timer <= 0) {
    const t = angry ? 0.72 : 0.85;
    const to = clamp(pcx - e.w / 2, A.x0 + 10, A.x1 - e.w - 10);
    e.state = "leap";
    e.vx = (to - e.x) / t; e.vy = -0.5 * GRAV * t;
    AudioSys.play("elder-leap", 1, 1, ecx);
  } else if (e.state === "leap") {
    e.vy += GRAV * dt;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.vy > 0 && p.dashSafe <= 0 && overlap(p, e)) hurtPlayer(1, ecx);
    if (e.y >= e.homeY) {
      e.y = e.homeY; e.vx = e.vy = 0;
      e.state = "rest"; e.after = "leap"; e.rested = e.timer = angry ? 0.95 : 1.3;
      game.shake = 11;
      rumble(0.7, 0.4, 180);
      AudioSys.play("elder-land", 1, 1, ecx);
      burst(ecx, e.y + e.h, 26, "#d9b98a", 280, 6, 500);
      for (const d of [-1, 1]) {
        game.projectiles.push({ kind: "wave", x: ecx + d * 50, y: e.y + e.h, r: 14,
          vx: d * (angry ? 350 : 290), vy: 0, life: 1.5 });
      }
    }
  } else if (e.state === "aim" && e.timer <= 0) {
    e.state = "rest"; e.after = "aim"; e.rested = e.timer = angry ? 1.2 : 1.5;
    AudioSys.play("elder-call", 1, 1, ecx);
    for (const spread of angry ? [-150, -50, 50, 150] : [-120, 0, 120]) {
      const t = 1.05 + Math.abs(spread) * 0.0006;
      game.projectiles.push({ kind: "mango", owner: e, x: ecx, y: e.y + 20, r: 13, life: 3, spin: 0,
        vx: (pcx + spread - ecx) / t, vy: (p.y + p.h / 2 - e.y - 20) / t - 450 * t });
    }
  }
}

/* -------------------------------------------------------------------- save */
const SAVE_KEY = "baby-hanuman-save";
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const save = (() => {
  const fresh = { unlocked: 0, best: [], told: [] };   // unlocked = levels finished in a row, told = scenes seen
  try {
    const old = JSON.parse(localStorage.getItem(SAVE_KEY));
    return old && Array.isArray(old.best) && Number.isInteger(old.unlocked) ? { ...old, told: Array.isArray(old.told) ? old.told : [] } : fresh;
  } catch (e) { return fresh; }
})();
AudioSys.muted = !!save.muted;
AudioSys.setLevels(save.music, save.sfx);
for (const [id, name] of [["musicVol", "music"], ["sfxVol", "sfx"]]) {
  document.getElementById(id).addEventListener("input", e => {
    save[name] = Number(e.target.value);
    keepSave();
    AudioSys.setLevels(save.music, save.sfx);
    if (name === "sfx") AudioSys.play("mango");         // so that it can be heard
  });
}
showSound();
function keepSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
function recordRun(i, time, mangoes) {
  const old = save.best[i];
  save.best[i] = old ? { time: Math.min(old.time, time), mangoes: Math.max(old.mangoes, mangoes) }
    : { time, mangoes };
  save.unlocked = Math.max(save.unlocked, i + 1);
  keepSave();
  if (!old) return "First time through. That is the one to beat.";
  if (time < old.time) return `A new best time! The old one was ${clock(old.time)}.`;
  return `Best so far: ${clock(old.time)}, ${save.best[i].mangoes} mangoes.`;
}

function cameraTarget() {
  const p = game.player;
  if (game.fight) return game.level.arena.x0 - (game.level.arena.open ? 50 : 30);
  return clamp(p.x + p.w / 2 - VIEW_W / 2 + p.facing * 70, 0, game.level.width - VIEW_W);
}
const cameraTargetY = () => clamp(game.player.y - 290, game.level.top, 0);

function update(dt) {
  game.hintTimer = Math.max(0, game.hintTimer - dt);
  game.banner = Math.max(0, game.banner - dt);
  game.shake = Math.max(0, game.shake - dt * 26);
  game.fade = Math.max(0, game.fade - dt * 1.4);
  for (const pt of game.particles) {
    pt.life -= dt; pt.vy += pt.grav * dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
  }
  game.particles = game.particles.filter(pt => pt.life > 0);
  for (const f of game.floaters) { f.life -= dt; f.y -= 34 * dt; }
  game.floaters = game.floaters.filter(f => f.life > 0);

  for (const m of game.impacts) m.life -= dt * (m.big ? 7 : 9);
  game.impacts = game.impacts.filter(m => m.life > 0);
  for (const e of game.level.enemies) if (e.fling) {
    const f = e.fling;
    f.t += dt; f.vy += 1500 * dt;
    e.x += f.vx * dt; e.y += f.vy * dt;
    if (f.t > 1.4) e.fling = null;
  }

  if (game.state === "dead") {
    AudioSys.setBuzz(0);
    game.player.deadTimer -= dt;
    if (game.player.deadTimer <= 0) respawn();
    return;
  }
  if (game.state !== "playing") return;
  game.time += dt;
  game.lessonTime = Math.max(0, game.lessonTime - dt);
  if (game.airRing) game.airRing.life -= dt * 2.6;
  updatePlatforms(dt);
  updatePlayer(dt);
  if (game.state !== "playing") return;
  updateLesson();
  updateEnemies(dt * PACE());
  updateProjectiles(dt * PACE());
  updateMechanics(dt);
  if (game.state !== "playing") return;
  for (const b of game.level.boulders) updateBoulder(b, dt);
  for (const v of game.level.vines) {
    if (game.player.swinging !== v) {
      v.angVel += (-(GRAV / v.len) * Math.sin(v.angle)) * dt;
      v.angVel *= (1 - 0.25 * dt);
      v.angle += v.angVel * dt;
    }
  }
  // camera: follow with a little look-ahead
  game.camera.x += (cameraTarget() - game.camera.x) * Math.min(1, dt * 4.2);
  game.camera.y += (cameraTargetY() - game.camera.y) * Math.min(1, dt * 5);
}

/* ----------------------------------------------------------------- gamepad */
/* Standard mapping (Xbox / PlayStation / 8BitDo / Steam Controller when it
   presents as a standard gamepad): stick + D-pad move and look up, A/Cross jump,
   X/Square gada (throw while carrying), B/Circle or RB/RT dash, Y/Triangle heal,
   LB/LT pick up boulder, Start pause. Stick down with A leaps high, with B grows. In the menus the stick moves a highlight,
   A chooses, B goes back and LB/RB turn the worlds. */
const padPrev = new Map();
let padActive = false, padUsed = 0, padPick = null;
const connectedPads = () => navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : [];
/* On: the on-screen buttons hide. */
function usePad(on) {
  if (on) padUsed = performance.now();
  if (on === padActive) return;
  padActive = on;
  document.body.classList.toggle("gamepad-active", on);
  if (!on) pickButton(null);
}
const padNames = pad => /playstation|dualsense|dualshock|054c|wireless controller/i.test(pad.id) && !/xbox/i.test(pad.id)
  ? { jump: "\u2715", gada: "\u25a1", dash: "\u25cb", heal: "\u25b3", lift: "L1" }
  : { jump: "A", gada: "X", dash: "B", heal: "Y", lift: "LB" };
let padLabels = null;
window.addEventListener("gamepadconnected", e => {
  usePad(true);
  const n = padLabels = padNames(e.gamepad);
  showHint(`${n.jump} leap, ${n.gada} gada, ${n.dash} dash, ${n.heal} heal, ${n.lift} lift`, 6);
});
window.addEventListener("gamepaddisconnected", () => {
  if (connectedPads().length) return;
  heldBy.gamepad.clear(); padPrev.clear(); refreshKeys();
  const wasPlaying = padActive;
  usePad(false);
  if (wasPlaying) setPaused(true);
  showHint("Controller disconnected", 2);
});
/* ---- menus with a controller ---- */
const openMenu = () => document.querySelector(".overlay:not(.hidden)");
function pickButton(b) {
  if (padPick) padPick.classList.remove("picked");
  padPick = b;
  if (b) b.classList.add("picked");
}
const menuButtons = menu => [...menu.querySelectorAll("button, input")].filter(b => !b.disabled && b.offsetParent);
function currentPick(menu) {
  return padPick && menu.contains(padPick) && !padPick.disabled && padPick.offsetParent ? padPick
    : [...menu.querySelectorAll(".go, [data-here]")].find(b => b.offsetParent) || menuButtons(menu)[0];
}
/* To the nearest button that way. */
function movePick(menu, dx, dy) {
  const mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const from = currentPick(menu), [x, y] = mid(from);
  if (dx && from.type === "range") {
    if (dx > 0) from.stepUp(); else from.stepDown();
    from.dispatchEvent(new Event("input"));
    return pickButton(from);
  }
  let best = null, score = Infinity;
  for (const b of menuButtons(menu)) {
    const [bx, by] = mid(b), along = (bx - x) * dx + (by - y) * dy, off = Math.abs((bx - x) * dy) + Math.abs((by - y) * dx);
    if (b !== from && along > 4 && off < along * 3 && along + off * 2 < score) { best = b; score = along + off * 2; }
  }
  pickButton(best || from);
  if (best) AudioSys.play("ui-move");
}
/* Returns true when the menu has used the press. */
function padMenu(action) {
  const menu = openMenu();
  if (!menu) return false;
  if (menu.id === "story") {
    if (action === "pause") Story.skip(); else if (!settled()) return true; else if (action === "jump" || action === "goRight") Story.next(); else if (action === "goLeft") Story.back();
    return true;
  }
  if (menu.id === "win" && action === "jump" && !settled()) return true;
  const step = { goLeft: [-1, 0], goRight: [1, 0], goUp: [0, -1], goDown: [0, 1] }[action];
  if (step) movePick(menu, ...step);
  else if (menu.id === "title" && (action === "pickup" || action === "dash2")) turnWorld(action === "pickup" ? -1 : 1);
  else if (menu.id === "map" && action === "dash") closeMap();
  else if (menu.id === "settings" && (action === "dash" || action === "pause")) closeSettings();
  else if (menu.id === "paused" && (action === "dash" || action === "pause")) setPaused(false);
  else if (action === "jump" || action === "pause") { const b = currentPick(menu); pickButton(null); b.click(); if (openMenu() === menu && b.offsetParent) pickButton(b); }
  return true;
}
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
  const pads = connectedPads();
  if (!pads.length) return;
  const btn = (...list) => pads.some(p => list.some(i => p.buttons[i] && p.buttons[i].pressed));
  const axis = i => pads.reduce((v, p) => Math.abs(p.axes[i] || 0) > Math.abs(v) ? p.axes[i] : v, 0);
  const x = axis(0), y = axis(1), DEAD = 0.28;
  const held = {
    left: x < -DEAD || btn(14), right: x > DEAD || btn(15),
    up: y < -0.5 || btn(12), down: y > 0.55 || btn(13), jump: btn(0), heal: btn(3),
  };
  const edge = {
    jump: btn(0), attack: btn(2), dash: btn(1), dash2: btn(5, 7), heal: btn(3), pickup: btn(4, 6), pause: btn(9),
    goLeft: x < -0.6 || btn(14), goRight: x > 0.6 || btn(15), goUp: y < -0.6 || btn(12), goDown: y > 0.6 || btn(13),
  };
  let any = false;
  const playing = !openMenu();
  for (const [action, on] of Object.entries(held)) {
    any = any || on;
    if (on && playing) heldBy.gamepad.add(action); else heldBy.gamepad.delete(action);
  }
  for (const [action, on] of Object.entries(edge)) {
    const was = padPrev.get(action) || false;
    padPrev.set(action, on);
    if (!on || was) continue;
    any = true;
    AudioSys.init();
    if (padMenu(action) || action.startsWith("go")) continue;
    pressAction(action === "dash2" ? "dash" : action, "gamepad");
  }
  refreshKeys();
  if (any) {
    if (!padLabels) padLabels = padNames(pads[0]);
    usePad(true);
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
    // a controller lying idle must not leave the player without buttons
    if (!connectedPads().length || performance.now() - padUsed > 5000) usePad(false);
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
    set("up", mag > 0.55 && uy < -0.5);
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
      heldBy.touch.delete("down"); heldBy.touch.delete("up");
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
/* Debug entry points: ?level=3 opens a level, &x=900&y=-400 drops you there. */
const params = new URLSearchParams(location.search);
if (params.has("level") || params.get("start") === "1") {
  startLevel(clamp((parseInt(params.get("level"), 10) || 1) - 1, 0, LEVELS.length - 1));
  const sx = parseFloat(params.get("x")), sy = parseFloat(params.get("y"));
  if (!Number.isNaN(sx)) {
    const p = game.player;
    const floor = game.level.platforms.find(f => (f.type === "ground" || f.type === "bank") && sx >= f.x && sx < f.x + f.w);
    p.x = sx;
    p.y = (!Number.isNaN(sy) ? sy : floor ? floor.y : 200) - p.h;
    p.safeX = p.x; p.safeY = p.y + p.h;
    game.camera.x = cameraTarget(); game.camera.y = cameraTargetY();
  }
} else showTitle();
Offline.start();
let lastTime = performance.now();
let titlePan = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = clamp((now - lastTime) / 1000, 0, 0.05);    // the first frame can come out negative
  adaptQuality(now - lastTime);
  lastTime = now;
  pollGamepad();
  AudioSys.tick();
  Story.tick();
  dt = tickGrand(dt);
  if (game.state === "title") {
    game.time += dt;
    titlePan += dt * 26;
    game.camera.x = Math.min(860, game.level.width - VIEW_W) * (0.5 - 0.5 * Math.cos(titlePan * 0.004));
    updatePlatforms(dt);
    ambient(dt);
  } else if (game.state !== "paused" && game.state !== "story") {
    ambient(dt);
    if (game.freeze > 0) {          // hit-stop: hold the frame, keep the input
      game.freeze -= dt;
      drawWorld();
      return;
    }
    if (dt <= 0) return drawWorld();              // two frames with one timestamp: nothing has moved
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
