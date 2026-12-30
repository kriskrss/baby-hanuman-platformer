"use strict";
/* What Worlds 2 to 6 add to the rules, and how those things look: geese, lightning,
   the biting dark and new foes. main.js and render.js call in here; a level switches a
   mechanic on by having its data. */

/* --------------------------------------------------------------- platforms */
/* Returns true if it moved the platform itself. */
function moveSpecial(plat, dt) {
  const p = game.player;
  if (plat.type === "pan") {                       // hangs from a turning gear
    const a = game.time * plat.speed + plat.phase;
    const nx = plat.cx + Math.cos(a) * plat.r - plat.w / 2, ny = plat.cy + Math.sin(a) * plat.r;
    plat.dx = nx - plat.x; plat.dy = ny - plat.y; plat.x = nx; plat.y = ny;
    if (p && p.groundPlat === plat && Math.abs(plat.dx) < 40) { p.x += plat.dx; p.y += plat.dy; }
    return true;
  }
  if (plat.type !== "goose") return false;
  const on = p && p.groundPlat === plat, far = Math.abs(plat.span);
  plat.dip += ((on ? 12 : 0) - plat.dip) * Math.min(1, dt * 8);
  const at = ((game.time * plat.speed + plat.phase * far) % far + far) % far;
  const nx = plat.ox + at, ny = plat.oy + Math.sin(game.time * 1.7 + plat.phase * 9) * 9 + plat.dip;
  plat.dx = nx - plat.x; plat.dy = ny - plat.y;
  plat.x = nx; plat.y = ny;
  if (on) {
    if (Math.abs(plat.dx) > 60) { p.groundPlat = null; p.grounded = false; }   // it flew off; start again
    else { p.x += plat.dx; p.y += plat.dy; }
  }
  return true;
}

/* ------------------------------------------------------------------- boons */
const TOYS = new Set(["guard", "clockbird"]);      // things made by hands: they cannot hurt him
/* Water carries him while he runs. */
const onWater = () => Math.abs(game.player.vx) > 200 && !keys.down;
function swim(p, dt) {
  const L = game.level;
  if (!L.pools.length) return;
  const was = p.wet, pool = L.pools.find(q => p.x + p.w / 2 > q.x && p.x + p.w / 2 < q.x + q.w && p.y + p.h > q.y + 16);
  p.wet = !!pool;
  if (p.wet && !was) { AudioSys.play("splash", 0.7); p.vy = Math.min(p.vy, 240); puff("splash", p.x + p.w / 2, pool.y + 6, 210); burst(p.x + p.w / 2, pool.y, 14, "#e2fbff", 200, 4, 500); }
  if (p.grounded && p.groundPlat.type === "water" && Math.random() < 0.6) burst(p.x + p.w / 2 - p.facing * 12, p.y + p.h, 2, "#effeff", 170, 3.5, 700);
  if (!p.wet) return;
  p.vx *= 1 - 1.1 * dt;
  if (p.jumpBuffer > 0) {                          // one stroke; near the top it clears the bank
    const top = p.y < pool.y + 14;
    p.vy = top ? -660 : -330; p.jumpBuffer = 0; p.jumpHeld = false; p.coyote = 0; p.grounded = false;
    AudioSys.play("splash", 0.35, 1.4);
  }
  if (Math.random() < dt * 5) game.particles.push({ x: p.x + p.w / 2, y: p.y + 8, vx: 0, vy: -50, life: 0.9, maxLife: 0.9, color: "rgba(230, 252, 255, 0.8)", size: 3, grav: -60 });
}
/* Kubera's great gada: longer reach, and blue glaze does not survive it. */
function greatSwing(p, hb) {
  hb.x -= 14; hb.w += 28; hb.y -= 10; hb.h += 20;
  for (const g of game.level.platforms) {
    if (g.type !== "glaze" || g.broken || !overlap(hb, g)) continue;
    g.broken = true;
    AudioSys.play("boulder-smash", 0.9, 1.15, g.x); rumble(0.7, 0.5, 160);
    game.shake = Math.max(game.shake, 9); game.freeze = 0.05;
    game.impacts.push({ x: g.x + g.w / 2, y: g.y + g.h / 2, life: 1, turn: Math.random(), big: true });
    for (const c of ["#2f6fc4", "#7fb4ee", "#e2b04a"]) burst(g.x + g.w / 2, g.y + g.h / 2, 12, c, 340, 6, 900);
  }
}

/* --------------------------------------------------------------- the lessons */
const CHANT = 2.4;                                 // seconds for one line, both halves
/* Seconds this page stays open; 0 or less while it is shut. */
const beatLeft = p => 1.4 - (((game.time - p.half * CHANT / 2) % CHANT) + CHANT) % CHANT;
function platAlpha(plat) {
  if (plat.type === "beat") {
    const left = beatLeft(plat);
    return left <= 0 ? 0.14 : left < 0.4 ? 0.55 + 0.4 * Math.sin(left * 40) : 1;
  }
  if (!plat.ghost) return 1;
  const p = game.player, near = clamp(1 - Math.hypot(plat.x + plat.w / 2 - p.x - 18, plat.y - p.y - 54) / 210, 0, 1);
  return Math.max(clamp((3.2 - plat.seen) / 0.7, 0, 1), near * 0.3, p.groundPlat === plat ? 0.8 : 0);
}
function updateLessons(dt) {
  const L = game.level, on = Math.floor(game.time / (CHANT / 2));
  if (L.platforms.some(f => f.type === "beat") && on !== Math.floor((game.time - dt) / (CHANT / 2))) AudioSys.play("chant", 0.55, on % 2 ? 1.12 : 1);
  const again = game.petalsLost !== L.lostSeen;    // he slipped: show it once more
  L.lostSeen = game.petalsLost;
  for (const f of L.platforms) if (f.ghost) {
    if (again) f.seen = 0;
    if (f.x + f.w > game.camera.x + 30 && f.x < game.camera.x + VIEW_W - 30) f.seen += dt;
  }
}
/* Kurma sits where he is put, and is found at the last shrine if he is dropped. */
function updateTortoise(b, dt) {
  const L = game.level, p = game.player;
  b.vy = Math.min(b.vy + GRAV * 0.9 * dt, 800); b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 3 * dt;
  b.state = "idle";
  for (const f of solidPlatforms()) {
    if (b.x > f.x - 6 && b.x < f.x + f.w + 6 && b.y + b.r >= f.y && b.y + b.r <= f.y + 30 && b.vy >= 0) {
      if (b.vy > 200) AudioSys.play("land", 1, 0.8, b.x);
      b.y = f.y - b.r; b.vy = 0; b.vx = 0;
    }
  }
  if (b.y > VIEW_H + 80 || L.hazards.some(h => b.x > h.x && b.x < h.x + h.w && b.y + b.r > h.y + 6) || Math.abs(b.x - p.x) > 1300) {
    b.x = game.checkpoint.x + 60 * L.dir; b.y = game.checkpoint.y - 90; b.vx = b.vy = 0;
    showHint("Kurma is back at the shrine. He was not worried.", 2.4);
  }
}

/* ------------------------------------------------------------------ mischief */
function breakPots(hb) {
  const L = game.level;
  for (const q of L.pots) {
    if (q.broken || L.still || !overlap(hb, { x: q.x - 24, y: q.y - 50, w: 48, h: 50 })) continue;
    q.broken = true;
    AudioSys.play("pot-break", 1, 1, q.x);
    game.shake = Math.max(game.shake, 4);
    burst(q.x, q.y - 24, 16, "#c4663a", 260, 5, 800); burst(q.x, q.y - 24, 8, "#9fdcf0", 200, 4, 800);
    floater(q.x, q.y - 60, ["Crash!", "Oops!", "Ha!", "Again!"][q.i % 4], "#ffd9a0");
    if (L.mischief) {                              // it will still be broken when he comes back
      save.broken = save.broken || []; save.broken[q.i] = true;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ }
    }
  }
}

/* -------------------------------------------------------------------- foes */
function updateFoe(e, dt, pcx, pcy, dist) {
  if (e.kind === "imp" || e.kind === "coal") {                          // floats over him and drops sparks
    const ex = e.x + e.w / 2, tx = dist < 420 ? clamp(pcx, e.homeX - 230, e.homeX + 230) : e.homeX + Math.sin(game.time + e.homeX) * 60;
    e.vx += (clamp((tx - ex) * 1.6, -125, 125) - e.vx) * 3 * dt;
    e.vy += ((e.homeY + Math.sin(game.time * 2 + e.homeX) * 12 - e.y) * 3 - e.vy) * 3 * dt;
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.facing = pcx >= ex ? 1 : -1;
    if (e.timer <= 0 && Math.abs(pcx - ex) < 70 && pcy > e.y && pcy - e.y < 420) {
      e.timer = 2.1;
      const hot = e.kind === "coal";
      AudioSys.play(hot ? "whoomp" : "zap", 0.7, hot ? 1.4 : 1, ex);
      game.projectiles.push({ kind: hot ? "ember" : "spark", owner: e, x: ex, y: e.y + e.h, vx: 0, vy: 60, r: hot ? 11 : 9, life: 3 });
    }
  } else if (TOYS.has(e.kind)) {
    const p = game.player;
    if (e.kind === "clockbird") { e.x = e.homeX + Math.sin(game.time * 0.9 + e.homeX) * 26; e.y = e.homeY + Math.sin(game.time * 2.1 + e.homeX) * 10; }
    e.facing = pcx >= e.x + e.w / 2 ? 1 : -1;
    e.sprung = Math.max(0, (e.sprung || 0) - dt * 2.4);
    if (p.vy > 40 && overlap(p, e) && p.y + p.h < e.y + 34) {        // boing
      p.vy = e.kind === "guard" ? -1080 : -880; p.jumpHeld = false; p.y = e.y - p.h;
      e.sprung = 1;
      AudioSys.play("clang", 0.8, 1.25, e.x); AudioSys.play("bud"); AudioSys.voice("v-bud", 0.5);
      burst(p.x + p.w / 2, e.y, 10, "#ffe08a", 190, 4, 300);
    }
  } else if (e.kind === "hush") {                  // a scrap of the Stillness: takes breath, not petals
    const sp = dist < 300 ? 80 : 0;
    e.vx += ((sp ? (pcx - e.x - e.w / 2) / dist * sp : (e.homeX - e.x) * 0.6) - e.vx) * 2 * dt;
    e.vy += ((sp ? (pcy - e.y - e.h / 2) / dist * sp : (e.homeY + Math.sin(game.time) * 14 - e.y) * 0.9) - e.vy) * 2 * dt;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (overlap(game.player, e) && game.player.dashSafe <= 0) game.player.prana = Math.max(0, game.player.prana - 26 * dt);
  }
}

/* ------------------------------------------------------ giving breath, with E */
const WAKE = 18;                                   // breath to wake one thing
/* Uses whatever is beside him. Returns false if nothing was. */
function useNearby() {
  const L = game.level, p = game.player, x = p.x + p.w / 2, y = p.y + p.h;
  const near = L.sleepers.find(s => !s.awake && Math.abs(s.x - x) < 84 && Math.abs(s.y - y) < 120);
  const e = L.boss, boss = e && BOSSES[e.kind].give && game.fight && Math.abs(e.x + e.w / 2 - x) < 190 && e.state !== "away";
  if (!near && !boss) return false;
  const cost = near ? near.cost ?? WAKE : GIFT;
  if (p.prana < cost) { showHint("Not enough breath left to give. Find a bowl of wind."); return true; }
  p.prana -= cost;
  if (cost) for (let i = 0; i < 14; i++) {         // the breath crosses over
    const tx = near ? near.x : e.x + e.w / 2, ty = near ? near.y - 40 : e.y + 60;
    game.particles.push({ x, y: p.y + 14, vx: (tx - x) * 1.7 + (Math.random() - 0.5) * 60, vy: (ty - p.y) * 1.4 + (Math.random() - 0.5) * 70,
      life: 0.6, maxLife: 0.6, color: i % 2 ? "#ffffff" : "#c4e9ff", size: 3 + Math.random() * 3, grav: 0 });
  }
  if (near) wakeUp(near); else BOSSES[e.kind].give(e);
  return true;
}
function wakeUp(s) {
  const L = game.level;
  s.awake = true; s.t = game.time;
  AudioSys.play(s.kind === "goat" ? "bleat" : s.kind === "mend" ? "mend" : "wake", 1, 1, s.x);
  burst(s.x, s.y - (s.kind === "mend" ? 24 : 50), 18, "#fff0c4", 170, 4, -40);
  if (s.kind === "mend") {
    const left = L.sleepers.filter(q => q.kind === "mend" && !q.awake).length;
    floater(s.x, s.y - 70, left ? `${left} to go` : "All of them.", "#ffe6a8");
  }
  if (s.draft) L.drafts.push(s.draft);
  if (s.plat) s.plat.type = "bud";
  for (const w of L.walls) {                       // fog lifts once all before it are awake
    if (!w.fog || w.broken || L.sleepers.some(q => q.x < w.x && !q.awake)) continue;
    w.broken = true; w.lift = game.time;
    showHint(L.liftText || "Everyone is awake. The fog lifts.", 2.6);
  }
}
function updateBreath(dt) {
  const L = game.level, p = game.player, x = p.x + p.w / 2, y = p.y + p.h;
  for (const b of L.bowls) {
    b.empty = Math.max(0, b.empty - dt);
    if (b.empty <= 0 && p.prana < 88 && Math.abs(b.x - x) < 50 && Math.abs(b.y - y) < 100) {
      b.empty = game.fight ? 7 : 12; p.prana = 100;
      AudioSys.play("breathe-in", 1, 1, b.x);
      burst(b.x, b.y - 90, 16, "#d8f2ff", 150, 4, -80);
    }
  }
  p.prana = Math.max(0, p.prana - 3.2 * dt);
  if (p.prana > 0) { p.choke = 0; return; }
  if (!p.choke) showHint("Out of breath! Find a bowl of wind.");
  if ((p.choke += dt) < 4) return;
  p.choke = 0.01;
  hurtPlayer(1, x - p.facing);
}

/* ------------------------------------------------------- lightning and dark */
const WARN = 1.0, STRIKE = 0.22;                   // seconds
const strikeLen = () => game.level.heat ? 0.75 : STRIKE;                     // noon light lingers
const boltTime = b => (game.time + b.phase) % b.every - (b.every - strikeLen());   // 0 and up: striking; -1 to 0: warning
function updateMechanics(dt) {
  const L = game.level, p = game.player;
  for (const b of L.bolts) {
    const on = boltTime(b) >= 0;
    if (on && !b.on && L.heat) AudioSys.play("whoomp", clamp(1.1 - Math.abs(b.x - p.x) / 600, 0, 1), 1.4, b.x);
    else if (on && !b.on) {
      const near = clamp(1.2 - Math.abs(b.x - p.x) / 700, 0, 1);
      if (near > 0) { AudioSys.play("thunder", near, 1, b.x); game.shake = Math.max(game.shake, 5 * near); }
      burst(b.x, b.y1, 12, "#fff3b0", 240, 4, 500);
    }
    if (on && L.thunder) {                         // Indra's apology: it throws him instead
      if (!b.on && overlap(p, { x: b.x - b.w / 2, y: b.y1 - 130, w: b.w, h: 140 })) {
        p.vy = -1290; p.grounded = false; p.jumpHeld = false; p.coyote = 0; game.shake = 9;
        AudioSys.voice("v-bud"); burst(p.x + p.w / 2, p.y + p.h, 26, "#fff3b0", 320, 5, 200);
      }
      b.on = on; continue;
    }
    b.on = on;
    if (on && p.dashSafe <= 0 && overlap(p, { x: b.x - b.w / 2, y: -3000, w: b.w, h: b.y1 + 3000 })) hurtPlayer(1, b.x);
    if (game.state !== "playing") return;
  }
  for (const j of L.jets) {
    const t = (game.time + j.phase) % j.every, on = t > j.every - 0.9;
    if (on && !j.on) AudioSys.play("whoomp", clamp(1.1 - Math.abs(j.x - p.x) / 600, 0, 1), 1, j.x);
    j.on = on;
    if (on && p.dashSafe <= 0 && overlap(p, { x: j.x - 24, y: j.y - j.h, w: 48, h: j.h })) hurtPlayer(1, j.x);
    if (game.state !== "playing") return;
  }
  for (const w of L.walls) {                       // Yama's doors
    if (!w.door || w.broken || L.lamps.some(m => m.x < w.x && !m.lit)) continue;
    w.broken = true; w.lift = game.time;
    AudioSys.play("checkpoint", 0.8); game.shake = 5;
    showHint("Every lamp is lit. The door opens.", 2.4);
  }
  if (p.dashTimer > 0 && L.pots.length) breakPots(p);
  if (L.backward) updateLessons(dt);
  if (L.breath) { updateBreath(dt); if (game.state !== "playing") return; }
  if (L.chase) { updateChase(L.chase, save.easy ? dt * 0.86 : dt); if (game.state !== "playing") return; }
  let dark = L.boss && L.boss.dims ? 1 : L.breath && p.prana <= 0 ? 0.55 : 0;
  if (L.bites && !game.fight && (!L.boss || !L.boss.bowed)) {
    const t = game.time % L.bites.every, bite = L.bites.every - L.bites.len;
    if (t > bite) dark = 1;
    if (t > bite && t - dt <= bite) AudioSys.play("chomp", 0.7);
  }
  game.dim += (dark - game.dim) * Math.min(1, dt * 2.2);
}

/* A wall of water behind him. It hurries when he is far ahead, so it is always just there. */
function updateChase(c, dt) {
  const p = game.player;
  if (!c.on) {
    if (p.x < c.from || (game.checkpoint.x > c.from && p.x < game.checkpoint.x + 60)) return;
    c.on = true; c.x = Math.max(c.x, p.x - 760); c.roar = 0; c.beat = 0; c.surge = 0;
    AudioSys.play("wave-roar", 1);
    showHint(c.kind === "sea" ? "The wave remembers. RUN!" : "The dam! RUN!", 1.8);
  }
  const gap = p.x - c.x;
  /* Now and then it rears up, hanging back, and then throws itself forward. */
  c.beat = (c.beat || 0) + dt;
  if (c.beat > 5.6) c.beat = 0;
  const was = c.surge || 0, rear = c.beat > 3.4 && c.beat <= 4.4, lunge = c.beat > 4.4 && gap > 230;
  c.surge = rear ? Math.min(1, was + dt * 1.5) : Math.max(0, was - dt * 1.3);
  if (rear && was === 0) AudioSys.play("wave-roar", clamp(1.3 - gap / 800, 0.3, 1), 0.75, c.x);
  if (lunge && was > 0.95) { game.shake = Math.max(game.shake, 7 * clamp(1.3 - gap / 700, 0.2, 1)); AudioSys.play("splash", 0.8, 0.6, c.x); }
  c.x += Math.min(330, c.speed + Math.max(0, gap - 520) * 0.5 + (rear ? -90 : lunge ? 85 : 0)) * dt;
  for (const e of game.level.enemies) if (!e.dead && e.x < c.x - 10) {               // it is not choosy
    e.dead = true; e.fling = { t: 0, vx: 420, vy: -520, dir: 1 }; burst(e.x + e.w / 2, e.y + e.h / 2, 18, "#eafcff", 280, 5, 500);
  }
  if ((c.roar -= dt) <= 0) { c.roar = 1.6; AudioSys.play("wave-roar", clamp(1.1 - gap / 800, 0.15, 1), 1, c.x); }
  if (gap < 420) game.shake = Math.max(game.shake, 3 * (1 - gap / 420));
  if (p.x < c.x + 20) {
    AudioSys.play("splash");
    c.x = p.x - 560;
    hurtPlayer(1, p.x - 100);
    if (game.state === "playing") { p.vx = 420; p.vy = -560; p.iframes = Math.max(p.iframes, 1.4); }
  }
}

/* ----------------------------------------------------------------- drawing */
/* The teacher, always just behind. */
function drawChariot() {
  const L = game.level;
  if (!L.backward || L.tortoise || (L.boss && game.player.x < L.arena.x1 + 500)) return;
  const y = 262 + Math.sin(ambientTime * 1.1) * 9, x = VIEW_W - 150 + Math.sin(ambientTime * 0.6) * 14;
  glow(x + 60, y - 70, 170, "255, 222, 130", 0.75);
  if (!drawMove("chariot-gallop", ambientTime * 13, x, y, 142, true)) drawSprite("chariot", x, y, 142, true, 0.94);
}
/* Ground from a one-storey painting: the strip on top, plain earth below. */
function drawSkinGround(plat, camX) {
  // painting, surface row, earth colours, then the part of the painting that repeats
  const [name, top, c0, c1, x0 = 0, x1 = 1, rows = 100] = game.level.skin.ground, img = SPRITES[name];
  const x = plat.x - camX, y = plat.y, s = 1.1;
  if (!ready(img)) return;
  const sx = img.naturalWidth * x0, sw = img.naturalWidth * (x1 - x0), tw = sw * s, th = rows * s;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y - 60, plat.w, 900); ctx.clip();
  const g = ctx.createLinearGradient(0, y + 20, 0, y + 190);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.fillRect(x, y + 12, plat.w, 800);
  for (let i = Math.floor(Math.max(plat.x, camX) / tw); i * tw < Math.min(plat.x + plat.w, camX + VIEW_W); i++) {
    ctx.save();
    ctx.translate(i * tw - camX + tw / 2, y - top * s);
    if (i % 2) ctx.scale(-1, 1);                   // mirrored, so the ends always meet
    ctx.drawImage(img, sx, 0, sw, rows, -tw / 2 - 0.5, 0, tw + 1, th);
    ctx.restore();
  }
  const f = ctx.createLinearGradient(0, y + (rows - top) * s - 26, 0, y + (rows - top) * s + 2);
  f.addColorStop(0, "rgba(0, 0, 0, 0)"); f.addColorStop(1, c0);
  ctx.fillStyle = f; ctx.fillRect(x, y + th - top * s - 26, plat.w, 29);
  ctx.restore();
}
/* Marble with an underside, banded in gold. */
function drawBeam(b, x) {
  const y = Math.max(b.y, game.camera.y - 40), h = b.y + b.h - y;
  if (h <= 0) return;
  const g = b.w > b.h ? ctx.createLinearGradient(0, b.y, 0, b.y + b.h) : ctx.createLinearGradient(x, 0, x + b.w, 0);
  g.addColorStop(0, "#fbf0d8"); g.addColorStop(0.55, "#e2cba2"); g.addColorStop(1, "#b08d62");
  ctx.fillStyle = g; ctx.strokeStyle = "#5e3f22"; ctx.lineWidth = 2.5;
  roundRect(x, y, b.w, h, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#cf9a3c"; ctx.strokeStyle = "#7a4f18"; ctx.lineWidth = 1.2;
  if (b.w > b.h) {
    ctx.fillRect(x + 2, b.y + 12, b.w - 4, 5);
    for (let i = Math.max(30, Math.ceil(-x / 90) * 90); i < b.w - 20 && x + i < VIEW_W + 20; i += 90) {
      ctx.beginPath(); ctx.ellipse(x + i, b.y + 31, 13, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + i, b.y + 31, 3.4, 0, TAU); ctx.stroke();
    }
  } else {
    ctx.fillRect(x + 9, y, 4, h); ctx.fillRect(x + b.w - 13, y, 4, h);
    ctx.fillRect(x - 5, b.y + b.h - 20, b.w + 10, 14); ctx.strokeRect(x - 5, b.y + b.h - 20, b.w + 10, 14);
  }
}
function drawGlaze(b, x) {
  if (b.broken) return;
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  g.addColorStop(0, "#5d9be6"); g.addColorStop(0.25, "#2c66b8"); g.addColorStop(1, "#173c7c");
  ctx.fillStyle = g; ctx.strokeStyle = "#0e2450"; ctx.lineWidth = 2.5;
  ctx.fillRect(x + 1, b.y, b.w - 2, b.h); ctx.strokeRect(x + 1, b.y, b.w - 2, b.h);
  ctx.strokeStyle = "#e2b04a"; ctx.lineWidth = 2; ctx.strokeRect(x + 7, b.y + 6, b.w - 14, b.h - 12);
  ctx.strokeStyle = "rgba(10, 24, 56, 0.85)"; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 6; i++) {                    // cracks from the middle
    const a = i / 6 * TAU + hash(b.x + i), cx = x + b.w / 2, cy = b.y + b.h / 2;
    ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * b.w * 0.2, cy + Math.sin(a + 0.4) * b.h * 0.24); ctx.lineTo(cx + Math.cos(a) * b.w * 0.42, cy + Math.sin(a) * b.h * 0.42);
  }
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 255, 255, ${0.16 + 0.12 * Math.sin(ambientTime * 3 + b.x)})`; ctx.fillRect(x + 9, b.y + 8, b.w - 18, 5);
}
/* Bars of lamplight; they rise when every lamp before them burns. */
function drawLampDoor(w, x) {
  const k = w.broken ? 1 - (game.time - w.lift) / 1.2 : 1;
  if (k <= 0) return;
  const all = game.level.lamps.filter(m => m.x < w.x), lit = all.filter(m => m.lit).length, bottom = w.y + w.h, y0 = bottom - 300 - (1 - k) * 300;
  glow(x + w.w / 2, y0 + 170, 130, "255, 190, 90", 0.4 * k);
  ctx.globalAlpha = k;
  ctx.fillStyle = "#8a5a22"; ctx.strokeStyle = "#3a1c08"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { roundRect(x + 4 + i * 16, y0 - 400, 10, 700, 4); ctx.fill(); ctx.stroke(); }
  for (const by of [40, 150, 260]) { ctx.fillStyle = "#cf9a3c"; roundRect(x - 6, y0 + by, w.w + 12, 14, 4); ctx.fill(); ctx.stroke(); }
  all.forEach((m, i) => {                          // one small flame per lamp still wanted
    const fx = x + w.w / 2 + (i - (all.length - 1) / 2) * 15;
    ctx.fillStyle = i < lit ? "#ffd27a" : "#4a3018"; ctx.beginPath(); ctx.arc(fx, y0 + 108, 6, 0, TAU); ctx.fill(); ctx.stroke();
  });
  ctx.globalAlpha = 1;
}
/* The painting comes lit; an unlit one is drawn without its flame. */
function drawLampstand(m, x) {
  const img = SPRITES.lampstand, h = 118, w = h * img.naturalWidth / img.naturalHeight, cut = 0.17;
  if (x < -80 || x > VIEW_W + 80) return;
  if (m.lit) glow(x, m.y - 106, 90, "255, 190, 80", 0.8);
  const from = m.lit ? 0 : cut;
  ctx.drawImage(img, 0, img.naturalHeight * from, img.naturalWidth, img.naturalHeight * (1 - from), x - w / 2, m.y + 5 - h * (1 - from), w, h * (1 - from));
}
function drawPools(camX, camY) {
  for (const q of game.level.pools) {
    const x0 = Math.max(q.x - camX, -10), x1 = Math.min(q.x + q.w - camX, VIEW_W + 10), y = q.y - camY;
    if (x1 < x0) continue;
    const g = ctx.createLinearGradient(0, y, 0, y + 190);
    g.addColorStop(0, "rgba(96, 214, 214, 0.42)"); g.addColorStop(1, "rgba(18, 92, 132, 0.62)");
    const top = sx => y + Math.sin(ambientTime * 2.4 + (sx + camX) * 0.03) * 3 + Math.sin(ambientTime * 1.3 + (sx + camX) * 0.011) * 3;
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, y + 176);
    for (let sx = x0; sx <= x1; sx += 10) ctx.lineTo(sx, top(sx));
    ctx.lineTo(x1, top(x1)); ctx.lineTo(x1, y + 176); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(244, 255, 252, 0.95)"; ctx.lineWidth = 3; ctx.beginPath();
    for (let sx = x0; sx <= x1; sx += 10) ctx.lineTo(sx, top(sx));
    ctx.stroke();
    ctx.lineWidth = 2; ctx.lineCap = "round";
    for (let i = Math.floor((x0 + camX) / 70); i * 70 < x1 + camX; i++) {
      const gx = i * 70 - camX + Math.sin(ambientTime * 0.8 + i) * 14, gy = y + 24 + hash(i) * 110;
      if (gx < x0 + 6 || gx > x1 - 34) continue;
      ctx.strokeStyle = `rgba(236, 255, 252, ${0.18 + 0.16 * Math.sin(ambientTime * 1.7 + i * 2)})`;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 14, gy - 5, gx + 28, gy); ctx.stroke();
    }
  }
}
function drawJet(j, camX) {
  const x = j.x - camX, t = (game.time + j.phase) % j.every - (j.every - 0.9);
  if (x < -90 || x > VIEW_W + 90) return;
  ctx.fillStyle = "#4a2a14"; ctx.strokeStyle = "#20100a"; ctx.lineWidth = 2;
  roundRect(x - 30, j.y - 10, 60, 14, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = t > -0.7 ? "#ffb02e" : "#8a3a14"; ctx.fillRect(x - 20, j.y - 8, 40, 4);
  if (t < 0) { if (t > -0.7) glow(x, j.y - 14, 44, "255, 170, 60", 0.5 + 0.5 * (1 + t / 0.7)); return; }
  const k = Math.min(1, t * 9) * Math.min(1, (0.9 - t) * 6);
  glow(x, j.y - j.h * 0.4 * k, 120, "255, 150, 50", 0.7);
  for (const [c, w, tall] of [["#e2451c", 27, 1], ["#ff9a2a", 19, 0.86], ["#fff0a8", 9, 0.62]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w, j.y - 8);
    for (let i = 1; i <= 6; i++) ctx.lineTo(x - w * (1 - i / 7) + Math.sin(ambientTime * 24 + i * 2) * 6, j.y - 8 - j.h * tall * k * i / 6);
    for (let i = 5; i >= 0; i--) ctx.lineTo(x + w * (1 - i / 7) + Math.sin(ambientTime * 21 + i * 3) * 6, j.y - 8 - j.h * tall * k * i / 6);
    ctx.closePath(); ctx.fill();
  }
}
function drawWicket(w, x) {
  const k = w.broken ? clamp((game.time - w.lift) / 0.9, 0, 1) : 0, y = w.y + w.h, W = w.w;
  ctx.save(); ctx.translate(x + W / 2, y + 4); ctx.scale(1 - 0.8 * k, 1); ctx.translate(-W / 2, 0);
  ctx.lineWidth = 2; ctx.strokeStyle = "#3a200c";
  for (let i = 0; i < 4; i++) {                    // bamboo, taller than he can jump
    ctx.fillStyle = i % 2 ? "#b98a45" : "#cda055"; const h = 250 + hash(w.x + i) * 40;
    roundRect(i * 13 - 3, -h, 12, h, 5); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = "#8a5a28";
  for (const by of [-60, -150, -220]) { roundRect(-10, by, W + 20, 12, 5); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
/* Count of pots broken, or mended. */
function drawTally(L) {
  const mends = L.sleepers.filter(s => s.kind === "mend");
  if (!L.mischief && !mends.length) return;
  const n = L.mischief ? L.pots.filter(q => q.broken).length + L.sleepers.filter(s => s.awake).length : mends.filter(s => s.awake).length;
  plaque(VIEW_W - 144, 76, 130, 34, 12);
  ctx.font = `700 14px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = "#ffd591";
  ctx.fillText(L.mischief ? `Mischief ${n}` : `Mended ${n} / ${mends.length}`, VIEW_W - 79, 98);
}
function drawFog(w, x) {
  if (w.wicket) return drawWicket(w, x);
  const k = w.broken ? 1 - (game.time - w.lift) / 1.6 : 1;
  if (k <= 0 || x < -260 || x > VIEW_W + 260) return;
  for (let i = 0; i < 26; i++) {
    const t = ambientTime * 0.25 + i, r = 74 + 26 * hash(i);
    glow(x + w.w / 2 + Math.sin(t * 1.3) * 26, w.y + w.h - 20 - i * 34 - (1 - k) * 160, r, "236, 243, 246", 0.75 * k);
  }
}
/* A little key prompt over something he can wake. */
function drawAsk(x, y, able = true) {
  const b = Math.sin(ambientTime * 4) * 3, key = padActive && padLabels ? padLabels.lift : touchOn() ? "Lift" : "E", w = 15 + (key.length - 1) * 5;
  ctx.globalAlpha = able ? 1 : 0.45;
  ctx.fillStyle = "#fff6e2"; ctx.strokeStyle = "#3a1a05"; ctx.lineWidth = 2;
  roundRect(x - w, y - 15 + b, w * 2, 28, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#3a1a05"; ctx.font = `700 17px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText(key, x, y + 5 + b);
  ctx.globalAlpha = 1;
}
function drawSleeper(s, camX) {
  const x = s.x - camX, p = game.player;
  if (x < -200 || x > VIEW_W + 200) return;
  const since = game.time - s.t;
  if (s.kind === "mend") {
    const pop = s.awake ? 1 + Math.max(0, 0.35 - since) * Math.sin(since * 30) : 1;
    ctx.save(); ctx.translate(x, s.y + 5); ctx.scale(pop, 2 - pop);
    if (s.awake) drawSprite("pot", 0, 0, 52); else drawSprite("pot-broken", 0, 0, 44);
    ctx.restore();
  } else if (s.awake) glow(x, s.y - 50, 90, "255, 214, 140", 0.45);
  if (s.kind === "goat") {                         // untied, it leaves at once
    const run = s.awake ? Math.max(0, since - 0.3) * 260 : 0, k = s.awake ? clamp(1.6 - run / 700, 0, 1) : 1;
    ctx.save(); ctx.globalAlpha = k; ctx.translate(x + run, s.y + 5 - (s.awake ? Math.abs(Math.sin(since * 11)) * 20 : 0));
    if (!drawMove("goat-walk", s.awake ? since * 20 : 3, 0, 0, 92, s.awake)) drawSprite("goat", 0, 0, 92, s.awake);
    ctx.restore();
    ctx.strokeStyle = "#6b4a22"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 62, s.y + 3); ctx.lineTo(x - 62, s.y - 34); ctx.stroke();
    if (!s.awake) { ctx.lineWidth = 2.5; ctx.strokeStyle = "#d8b878"; ctx.beginPath(); ctx.moveTo(x - 62, s.y - 28); ctx.quadraticCurveTo(x - 46, s.y - 8, x - 26, s.y - 44); ctx.stroke(); }
  }
  if (s.kind === "deer" || s.kind === "tired") {
    const hop = s.awake ? Math.max(0, Math.sin(Math.min(since, 1.4) / 0.7 * Math.PI)) * 34 * (since < 1.4) : 0;
    const breath = s.awake ? 1 + Math.sin(ambientTime * 3) * 0.02 : 1;
    ctx.save(); ctx.translate(x, s.y + 5 - hop); ctx.scale(1, breath);
    if (!drawMove("deer-breathe", s.awake ? ambientTime * 7 : 0, 0, 0, 98, s.awake && p.x > s.x)) drawSprite("deer", 0, 0, 98, s.awake && p.x > s.x);
    ctx.restore();
  } else if (s.kind === "breeze" && !s.awake) {
    ctx.lineCap = "round";
    for (const [c, w] of [["rgba(96, 130, 160, 0.7)", 7], ["#eefaff", 3.5]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i <= 44; i++) {              // a curl of wind, wound up tight
        const a = i * 0.3, r = 4 + i * 0.62;
        ctx.lineTo(x + Math.cos(a) * r, s.y - 32 + Math.sin(a) * r * 0.8);
      }
      ctx.stroke();
    }
    glow(x, s.y - 32, 44, "214, 240, 255", 0.5);
  }
  if (!s.awake && Math.abs(p.x + 18 - s.x) < 84 && Math.abs(p.y + p.h - s.y) < 120) drawAsk(x, s.y - (s.kind === "drum" ? 150 : s.kind === "mend" ? 84 : 124), p.prana >= (s.cost ?? WAKE));
}
function drawBowl(b, camX) {
  const x = b.x - camX, full = b.empty <= 0;
  if (x < -120 || x > VIEW_W + 120) return;
  const img = SPRITES.bowl, w = 100, h = 132, cut = 0.42;     // the wind is the top of the painting
  if (!ready(img)) return;
  if (full) glow(x, b.y - 96, 80, "200, 235, 255", 0.6);
  ctx.save();
  ctx.translate(x, b.y + 6);
  const W = img.naturalWidth, H = img.naturalHeight;
  ctx.drawImage(img, 0, H * cut, W, H * (1 - cut), -w / 2 + 8, -h * (1 - cut), w, h * (1 - cut));
  if (full) {
    ctx.transform(1, 0, Math.sin(ambientTime * 2 + b.x) * 0.12, 1, 0, 0);
    ctx.drawImage(img, 0, 0, W, H * cut, -w / 2 + 8, -h, w, h * cut + 0.6);
  }
  ctx.restore();
}
/* The painting is cut in upright strips that ride a swell, so the whole wave rolls. Behind it
   comes a darker one; on it, foam is dragged up the face; under it, the front churns. */
const WAVES = { sea: ["wave", 0.70, "#dff6f4", "#0f4a50", [[0.99, 0.93], [0.80, 0.55], [0.63, 0.22], [0.47, 0.06], [0.30, 0.10]]],
  dam: ["flood", 0.74, "#fff0cf", "#54481f", [[0.95, 0.94], [0.84, 0.70], [0.76, 0.40], [0.66, 0.16], [0.45, 0.06]]] };
function drawWaveBody(img, x, base, w, h, t, roll) {
  const n = 44, sw = img.width / n, dw = w / n;
  for (let i = 0; i < n; i++) {
    const u = i / n, swell = Math.sin(t * 3.1 - u * 9) * 9 * (1 - u * 0.7) + Math.sin(t * 5.3 - u * 21) * 3.5;
    const tall = h + swell + roll * 46 * Math.sin(Math.min(1, u * 1.25) * Math.PI);
    ctx.drawImage(img, i * sw, 0, Math.min(sw + 1, img.width - i * sw), img.height, x + i * dw, base - tall, dw + 1, tall);
  }
}
/* The sea has a clip of its own: its frame is laid on one canvas, the ground at the bottom edge. */
const waveCell = document.createElement("canvas");
function waveFrame(t) {
  if (!CLIPS["wave-roll"]) return null;
  const H = 580, W = 1000;                         // in clip pixels; the still painting is 474 of them tall
  waveCell.width = 800; waveCell.height = 464;
  const [sx, sy, w, h, dx, dy] = MOVES["wave-roll"].f[Math.floor(t * 7) % MOVES["wave-roll"].f.length];
  waveCell.getContext("2d").drawImage(CLIPS["wave-roll"], sx, sy, w, h, W / 2 * 0.8 + dx, H * 0.8 + dy, w, h);
  return waveCell;
}
function drawChase(c, camX) {
  const [name, edge, foam, deep, face] = WAVES[c.kind], img = SPRITES[name], x = c.x - camX, t = ambientTime, roll = c.surge || 0, base = VIEW_H + 14;
  if (!ready(img)) return;
  if (x < -300) {                                  // out of sight, not gone
    if (c.on) for (let i = 0; i < 9; i++) {
      const k = (t * (0.8 + hash(i) * 0.5) + hash(i + 3)) % 1;
      ctx.fillStyle = `rgba(255, 255, 250, ${0.6 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(k * 110 - 10, base - 60 - hash(i + 5) * 330 - Math.sin(k * 3.1) * 40, 2 + hash(i) * 4, 0, TAU); ctx.fill();
    }
    return;
  }
  const h = 486, w = h * img.naturalWidth / img.naturalHeight, x0 = x + 40 - w * edge, back = wash(name, deep, 0.55);
  if (x0 > -20) { ctx.fillStyle = deep; ctx.fillRect(-20, base - h * 0.72, x0 + 24, h); }
  if (back) drawWaveBody(back, x0 - 150 + Math.sin(t * 0.9) * 26, base, w, h * 1.1, t + 1.7, roll * 0.6);
  const live = c.kind === "sea" && waveFrame(t);
  drawWaveBody(live || img, x0, base, w, live ? h * 580 / 474 : h, t, live ? roll * 0.7 : roll);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (!live) for (let i = 0; i < 6; i++) {         // water climbing the face and going over
    const inset = i * 0.05, sway = Math.sin(t * 2 + i) * 6;
    ctx.setLineDash([34 + hash(i) * 60, 70 + hash(i + 4) * 90]); ctx.lineDashOffset = -t * (330 + hash(i + 2) * 190) - i * 90;
    ctx.strokeStyle = foam; ctx.globalAlpha = 0.5 - i * 0.05; ctx.lineWidth = 5 - i * 0.5;
    ctx.beginPath();
    face.forEach(([u, v], k) => {
      const px = x0 + (u - inset - 0.04) * w + sway * (k / 4), py = base - h * (1 - v) + inset * h * (k > 2 ? 0.9 : 0.2) - roll * 40 * (k / 4);
      if (!k) ctx.moveTo(px, py); else ctx.quadraticCurveTo(px + 26 * (k < 3 ? 1 : 0), py + 40, px, py);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  if (c.kind === "dam") for (let i = 0; i < 3; i++) {   // the logs he was so curious about
    const k = (t * 0.33 + i / 3) % 1, a = k * Math.PI;
    ctx.save(); ctx.translate(x0 + w * (0.42 + 0.5 * k), base - 90 - Math.sin(a) * (300 + 60 * hash(i)) - roll * 40); ctx.rotate(t * (2 + hash(i)) + i);
    ctx.fillStyle = "#7a4a24"; ctx.strokeStyle = "#2f1a0c"; ctx.lineWidth = 2; roundRect(-34, -8, 68, 16, 7); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.2; for (const [u, v, q] of [[-26, -3, 20], [-8, 3, 24], [2, -4, 18]]) { ctx.beginPath(); ctx.moveTo(u, v); ctx.quadraticCurveTo(u + q / 2, v + 2, u + q, v); ctx.stroke(); }
    ctx.fillStyle = "#d9a866"; ctx.beginPath(); ctx.ellipse(32, 0, 4.5, 7.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 16; i++) {                   // mist boiling up from its foot
    const k = (t * (0.5 + hash(i) * 0.4) + hash(i + 11)) % 1;
    glow(x + 110 - hash(i + 1) * 360 + k * 40, base - 26 - hash(i + 5) * 50 - k * 60, 34 + hash(i + 2) * 46, "255, 255, 252", 0.55 * Math.sin(k * Math.PI));
  }
  for (let i = 0; i < 34; i++) {                   // spray, thrown further when it rears
    const k = (t * (0.9 + hash(i) * 0.6) + hash(i + 7)) % 1, far = 120 + roll * 90;
    ctx.fillStyle = `rgba(255, 255, 250, ${0.9 * (1 - k)})`;
    ctx.beginPath(); ctx.arc(x - 60 + k * far + hash(i) * 110, base - 90 - hash(i + 2) * 340 - Math.sin(k * Math.PI) * (60 + roll * 50), 1.5 + hash(i + 3) * 5, 0, TAU); ctx.fill();
  }
}
function drawBreath(p) {
  const x = 26, w = 178, low = p.prana < 25;
  ctx.fillStyle = "rgba(0, 0, 0, 0.4)"; roundRect(x, 60, w, 14, 7); ctx.fill();
  if (p.prana > 3) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, low ? "#ff9d7a" : "#8fc9ea"); g.addColorStop(1, low ? "#ffd0b0" : "#f0fbff");
    ctx.fillStyle = g; roundRect(x + 2, 62, Math.max(10, (w - 4) * p.prana / 100), 10, 5); ctx.fill();
  }
  ctx.font = `700 10.5px ${FONT}`; ctx.textAlign = "center";
  ctx.fillStyle = p.prana > 62 ? "#12334a" : low && ambientTime % 0.6 < 0.3 ? "#ffb49a" : "#fff1d6";
  ctx.fillText("BREATH", x + w * 0.5, 70.8);
}
/* A long floor made of one repeating painting. Returns true if it drew the platform. */
function drawSpecial(plat, x, y) {
  if (plat.type === "water") return true;           // drawn over him, by drawPools
  if (plat.hut) {
    ctx.fillStyle = "rgba(20, 30, 40, 0.18)";
    ctx.beginPath(); ctx.ellipse(x + plat.w / 2, y + 280, 170, 10, 0, 0, TAU); ctx.fill();
    drawSprite(plat.hut === true ? "still-hut" : plat.hut, x + plat.w / 2, y + 288, 326);
    return true;
  }
  if (plat.drum) {
    const q = Math.sin(plat.squash * 9) * plat.squash * 0.25;
    ctx.save(); ctx.translate(x + plat.w / 2, y + 94); ctx.scale(1 - q, 1 + q);
    drawSprite("drum", 0, 0, 104); ctx.restore();
    return true;
  }
  if (plat.type === "bank") {
    const [name, top] = game.level.skin.bank || ["cloudbank", 62], img = SPRITES[name];
    if (!ready(img)) return true;
    const tw = Math.min(560, plat.w + 60), s = tw / img.naturalWidth, h = img.naturalHeight * s * 1.25;
    const n = Math.max(1, Math.ceil((plat.w + 60 - tw) / (tw * 0.6)) + 1), step = n > 1 ? (plat.w + 60 - tw) / (n - 1) : 0;
    for (let i = 0; i < n; i++) {
      const tx = x - 30 + i * step;
      if (tx > VIEW_W || tx + tw < 0) continue;
      ctx.save();
      ctx.translate(tx + tw / 2, y - top * s * 1.25);
      if (i % 2) ctx.scale(-1, 1);
      ctx.drawImage(img, -tw / 2, 0, tw, h);
      ctx.restore();
    }
    return true;
  }
  if (plat.type === "pan" && plat.hub && ready(SPRITES.gear)) {      // the gear the pans hang from
    const cx = plat.cx - (plat.x - x), r = plat.r * 0.8;
    ctx.save(); ctx.translate(cx, plat.cy); ctx.rotate(game.time * plat.speed);
    ctx.drawImage(SPRITES.gear, -r, -r, r * 2, r * 2); ctx.restore();
  }
  if (plat.type === "goose") {
    const flap = Math.sin(ambientTime * 9 + plat.phase * 20), up = flap > 0;
    const edge = Math.min(plat.x - plat.ox, plat.ox + plat.span - plat.x), a = clamp(edge / 70, 0, 1);
    if (CLIPS["goose-fly"]) {
      ctx.save(); ctx.globalAlpha = a;
      drawMove("goose-fly", ambientTime * 11 + plat.phase * 20, x + plat.w / 2, y + 47, 152, plat.speed < 0); ctx.restore();
      return true;
    }
    const name = up ? "goose-up" : "goose-down", img = SPRITES[name];
    if (!ready(img)) return true;
    // both paintings are lined up on the bird's back
    const w = 176, h = w * img.naturalHeight / img.naturalWidth, back = up ? 0.69 : 0.08;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x + plat.w / 2, y);
    if (plat.speed < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -w * (up ? 0.44 : 0.4), -h * back, w, h);
    ctx.restore();
    return true;
  }
  return false;
}
const FOE_ART = {
  imp: (e, feet) => {
    const wind = clamp(1 - e.timer / 0.5, 0, 1), sy = 1 + Math.sin(ambientTime * 5 + e.homeX) * 0.04;
    return { name: "imp", h: 78, flip: e.facing > 0, sx: 2 - sy, sy, rot: Math.sin(ambientTime * 30) * 0.03 * wind, y: feet + 12 };
  },
};
FOE_ART.guard = (e, feet) => {
  const q = Math.sin((e.sprung || 0) * 14) * (e.sprung || 0) * 0.3;
  return { name: "guard", h: 100, flip: e.facing > 0, sx: 1 + q, sy: 1 - q, rot: Math.sin(ambientTime * 3 + e.homeX) * 0.02, y: feet + 4 };
};
FOE_ART.clockbird = (e, feet) => {
  const q = Math.sin((e.sprung || 0) * 14) * (e.sprung || 0) * 0.3 + Math.sin(ambientTime * 14) * 0.02;
  return { name: "clockbird", h: 84, flip: e.facing > 0, sx: 1 + q, sy: 1 - q, rot: 0, y: feet + 16 };
};
FOE_ART.hush = (e, feet) => {
  const sy = 1 + Math.sin(ambientTime * 2 + e.homeX) * 0.06;
  return { name: "stillness", h: 84, flip: false, sx: 2 - sy, sy, rot: 0, y: feet + 18 };
};
const SHOT_ART = {
  spark: (pr, x) => {
    glow(x, pr.y, 34, "255, 236, 130", 0.8);
    ctx.fillStyle = "#fff6c0"; ctx.strokeStyle = "#a86a10"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [dx, dy] of [[3, -16], [-9, 2], [-1, 2], [-4, 16], [10, -3], [2, -3]]) ctx.lineTo(x + dx, pr.y + dy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  },
  ember: (pr, x) => {
    glow(x, pr.y, 46, pr.reflected ? "255, 250, 200" : "255, 150, 60", 0.8);
    ctx.save(); ctx.translate(x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx) - 0.5);
    drawSprite("ember", -10, 22, 46);
    ctx.restore();
  },
};
function jagged(x, y0, y1, seed) {
  ctx.beginPath(); ctx.moveTo(x + (hash(seed) - 0.5) * 40, y0);
  for (let y = y0, i = 0; y < y1; y += 34, i++) ctx.lineTo(x + (hash(seed + i * 3.1) - 0.5) * 46 * Math.min(1, (y1 - y) / 80), y);
  ctx.lineTo(x, y1); ctx.stroke();
}
function drawMechanics(camX) {
  for (const [name, wx, y, h, flip] of game.level.props) if (Math.abs(wx - camX - VIEW_W / 2) < VIEW_W)
    if (name !== "sage" || !drawMove("sage-breathe", ambientTime * 3 + wx, wx - camX, y + 5, h, flip)) drawSprite(name, wx - camX, y + 5, h, flip);
  for (const j of game.level.jets) drawJet(j, camX);
  for (const q of game.level.pots) if (Math.abs(q.x - camX - VIEW_W / 2) < 560) drawSprite(q.broken ? "pot-broken" : "pot", q.x - camX, q.y + 5, q.broken ? 42 : 52);
  for (const b of game.level.bowls) drawBowl(b, camX);
  for (const s of game.level.sleepers) drawSleeper(s, camX);
  if (game.level.chase) drawChase(game.level.chase, camX);
  for (const b of game.level.bolts) {
    const x = b.x - camX, t = boltTime(b), top = game.camera.y - 20;
    if (x < -140 || x > VIEW_W + 140 || t < -WARN) continue;
    if (t < 0) {                                   // the spot glows first
      const k = 1 + t / WARN;
      const g = ctx.createLinearGradient(0, top, 0, b.y1);
      g.addColorStop(0, "rgba(255, 244, 170, 0)"); g.addColorStop(1, `rgba(255, 244, 170, ${0.16 + 0.34 * k})`);
      ctx.fillStyle = g; ctx.fillRect(x - b.w / 2, top, b.w, b.y1 - top);
      ctx.strokeStyle = `rgba(255, 246, 190, ${0.5 + 0.5 * Math.abs(Math.sin(t * 16))})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, b.y1, b.w / 2 * (1.5 - 0.5 * k), 7, 0, 0, TAU); ctx.stroke();
    } else if (game.level.heat) {                  // a shaft of noon
      const k = Math.sin(clamp(t / strikeLen(), 0, 1) * Math.PI) ** 0.4;
      for (const [w, c] of [[1.5, "255, 170, 60"], [1, "255, 226, 140"], [0.5, "255, 255, 240"]]) {
        const g = ctx.createLinearGradient(x - b.w * w / 2, 0, x + b.w * w / 2, 0);
        g.addColorStop(0, `rgba(${c}, 0)`); g.addColorStop(0.3, `rgba(${c}, ${0.7 * k})`); g.addColorStop(0.7, `rgba(${c}, ${0.7 * k})`); g.addColorStop(1, `rgba(${c}, 0)`);
        ctx.fillStyle = g; ctx.fillRect(x - b.w * w / 2, top, b.w * w, b.y1 - top);
      }
      glow(x, b.y1 - 6, 110, "255, 214, 110", 0.9 * k);
    } else {
      glow(x, b.y1 - 10, 150, "255, 250, 210", 0.9);
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      const seed = Math.floor(ambientTime * 24);
      for (const [c, w] of [["rgba(255, 214, 90, 0.55)", 20], ["#fff3b0", 9], ["#ffffff", 4]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; jagged(x, top, b.y1, seed);
      }
    }
  }
}
/* The way out of Worlds 2 to 6: a painted gate, and moving light in its opening. The numbers
   are the opening's left, right, top and bottom as parts of the painting. */
const GATES = {
  "gate-sky": [0.286, 0.724, 0.222, 0.892],
  "gate-still": [0.297, 0.725, 0.189, 0.903],
  "gate-boon": [0.284, 0.714, 0.182, 0.874],
  "gate-grove": [0.32, 0.706, 0.259, 0.972],
  "gate-sun": [0.301, 0.699, 0.302, 0.93],
};
function drawGate(x, y, open) {
  if (x < -220 || x > VIEW_W + 220) return;
  const name = LEVELS[game.index].world.gate, img = SPRITES[name], [l, r, top, bottom] = GATES[name], t = ambientTime;
  if (!ready(img)) return;
  const h = 236, w = h * img.naturalWidth / img.naturalHeight, X = v => x + (v - 0.5) * w, Y = v => y + 9 - h + v * h;
  const x0 = X(l), x1 = X(r), y0 = Y(top), y1 = Y(bottom), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rw = (x1 - x0) / 2;
  if (open) glow(x, cy, 200, "255, 222, 130", 0.7 + 0.12 * Math.sin(t * 2));
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0 + rw); ctx.arc(cx, y0 + rw, rw, Math.PI, 0); ctx.lineTo(x1, y1); ctx.closePath(); ctx.clip();
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, h * 0.42);
  if (open) { g.addColorStop(0, "#fffef0"); g.addColorStop(0.45, "#ffe69a"); g.addColorStop(1, "#f59a35"); }
  else { g.addColorStop(0, "rgba(70, 84, 120, 0.75)"); g.addColorStop(1, "rgba(24, 28, 52, 0.85)"); }
  ctx.fillStyle = g; ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  ctx.lineCap = "round";
  for (let arm = 0; arm < 5; arm++) {              // light winding inwards
    ctx.strokeStyle = open ? `rgba(255, 255, 245, ${arm % 2 ? 0.55 : 0.8})` : "rgba(170, 190, 230, 0.16)"; ctx.lineWidth = arm % 2 ? 3 : 5;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) { const k = i / 22, a = arm / 5 * TAU + t * (open ? 1.5 : 0.25) + k * 3.4; ctx.lineTo(cx + Math.cos(a) * k * rw * 1.25, cy + Math.sin(a) * k * h * 0.4); }
    ctx.stroke();
  }
  if (open) { const s = 0.85 + 0.15 * Math.sin(t * 3); glow(cx, cy, 58 * s, "255, 255, 250", 1); }
  ctx.restore();
  ctx.drawImage(img, x - w / 2, y + 9 - h, w, h);
  if (open) for (let i = 0; i < 12; i++) {         // motes drawn in to it
    const k = (t * (0.35 + hash(i) * 0.25) + hash(i + 4)) % 1, a = hash(i + 9) * TAU + t * 0.4, d = 130 * (1 - k);
    glow(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9, 9, "255, 236, 150", Math.sin(k * Math.PI));
  }
}
function drawWeather(camX) {
  const L = game.level;
  drawPools(camX, game.camera.y);
  if (!L.rain) return;
  ctx.strokeStyle = "rgba(214, 232, 246, 0.42)"; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const v = 900 + hash(i) * 500;
    const x = ((hash(i + 5) * 1100 - ambientTime * 170 - camX * 0.9) % 1100 + 1100) % 1100 - 70, y = (hash(i + 9) * 700 + ambientTime * v) % 640 - 50;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 26);
  }
  ctx.stroke();
}

/* ------------------------------------------------------------ shared by bosses */
function wakeBoss(e, line, secs = 1.5) {
  game.fight = true;
  e.state = "rest"; e.timer = secs;
  if (game.player.carrying) dropBoulder(game.player.carrying, 0, 0);
  game.shake = 6;
  showHint(line, 3.4);
}
function bestBoss(e, line) {
  e.hp = 0; e.bowed = true; e.state = "bow"; e.timer = 0; e.vx = e.vy = 0; e.dims = false;
  game.fight = false; game.projectiles = []; game.shake = 8;
  AudioSys.play("elder-bow"); AudioSys.duck(2.5); game.player.cheerPose = CHEER;
  burst(e.x + e.w / 2, e.y + e.h / 2, 40, "#ffd27a", 300, 5, 200);
  showHint(line, 4);
}
