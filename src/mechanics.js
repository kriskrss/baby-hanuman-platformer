"use strict";
/* What Worlds 2 to 6 add to the rules, and how those things look: geese, lightning,
   the biting dark and new foes. main.js and render.js call in here; a level switches a
   mechanic on by having its data. */

/* --------------------------------------------------------------- platforms */
/* Returns true if it moved the platform itself. */
function moveSpecial(plat, dt) {
  const p = game.player;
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

/* -------------------------------------------------------------------- foes */
function updateFoe(e, dt, pcx, pcy, dist) {
  if (e.kind === "imp") {                          // floats over him and drops sparks
    const ex = e.x + e.w / 2, tx = dist < 420 ? clamp(pcx, e.homeX - 230, e.homeX + 230) : e.homeX + Math.sin(game.time + e.homeX) * 60;
    e.vx += (clamp((tx - ex) * 1.6, -125, 125) - e.vx) * 3 * dt;
    e.vy += ((e.homeY + Math.sin(game.time * 2 + e.homeX) * 12 - e.y) * 3 - e.vy) * 3 * dt;
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.facing = pcx >= ex ? 1 : -1;
    if (e.timer <= 0 && Math.abs(pcx - ex) < 70 && pcy > e.y && pcy - e.y < 420) {
      e.timer = 2.1;
      AudioSys.play("zap", 0.7, 1, ex);
      game.projectiles.push({ kind: "spark", owner: e, x: ex, y: e.y + e.h, vx: 0, vy: 60, r: 9, life: 3 });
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
  const cost = near ? WAKE : GIFT;
  if (p.prana < cost) { showHint("Not enough breath left to give. Find a bowl of wind."); return true; }
  p.prana -= cost;
  for (let i = 0; i < 14; i++) {                   // the breath crosses over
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
  AudioSys.play("wake", 1, 1, s.x);
  burst(s.x, s.y - 50, 18, "#fff0c4", 170, 4, -40);
  if (s.draft) L.drafts.push(s.draft);
  if (s.plat) s.plat.type = "bud";
  for (const w of L.walls) {                       // fog lifts once all before it are awake
    if (!w.fog || w.broken || L.sleepers.some(q => q.x < w.x && !q.awake)) continue;
    w.broken = true; w.lift = game.time;
    showHint("Everyone is awake. The fog lifts.", 2.6);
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
const boltTime = b => (game.time + b.phase) % b.every - (b.every - STRIKE);   // 0 and up: striking; -1 to 0: warning
function updateMechanics(dt) {
  const L = game.level, p = game.player;
  for (const b of L.bolts) {
    const on = boltTime(b) >= 0;
    if (on && !b.on) {
      const near = clamp(1.2 - Math.abs(b.x - p.x) / 700, 0, 1);
      if (near > 0) { AudioSys.play("thunder", near, 1, b.x); game.shake = Math.max(game.shake, 5 * near); }
      burst(b.x, b.y1, 12, "#fff3b0", 240, 4, 500);
    }
    b.on = on;
    if (on && p.dashSafe <= 0 && overlap(p, { x: b.x - b.w / 2, y: -3000, w: b.w, h: b.y1 + 3000 })) hurtPlayer(1, b.x);
    if (game.state !== "playing") return;
  }
  if (L.breath) { updateBreath(dt); if (game.state !== "playing") return; }
  if (L.chase) { updateChase(L.chase, dt); if (game.state !== "playing") return; }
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
    c.on = true; c.x = Math.max(c.x, p.x - 760); c.roar = 0;
    AudioSys.play("wave-roar", 1);
    showHint(c.kind === "sea" ? "The wave remembers. RUN!" : "The dam! RUN!", 1.8);
  }
  const gap = p.x - c.x;
  c.x += Math.min(320, c.speed + Math.max(0, gap - 520) * 0.5) * dt;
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
/* Ground from a one-storey painting: the strip on top, plain earth below. */
function drawSkinGround(plat, camX) {
  const [name, top, c0, c1] = game.level.skin.ground, img = SPRITES[name];
  const x = plat.x - camX, y = plat.y, s = 1.1;
  if (!ready(img)) return;
  const tw = img.naturalWidth * s, th = img.naturalHeight * s;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y - 60, plat.w, 900); ctx.clip();
  const g = ctx.createLinearGradient(0, y + 20, 0, y + 190);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.fillRect(x, y + 12, plat.w, 800);
  for (let i = Math.floor(Math.max(plat.x, camX) / tw); i * tw < Math.min(plat.x + plat.w, camX + VIEW_W); i++) {
    ctx.save();
    ctx.translate(i * tw - camX + tw / 2, y - top * s);
    if (i % 2) ctx.scale(-1, 1);                   // mirrored, so the ends always meet
    ctx.drawImage(img, -tw / 2 - 0.5, 0, tw + 1, th);
    ctx.restore();
  }
  const f = ctx.createLinearGradient(0, y + (100 - top) * s - 26, 0, y + (100 - top) * s + 2);
  f.addColorStop(0, "rgba(0, 0, 0, 0)"); f.addColorStop(1, c0);
  ctx.fillStyle = f; ctx.fillRect(x, y + th - top * s - 26, plat.w, 29);
  ctx.restore();
}
function drawFog(w, x) {
  const k = w.broken ? 1 - (game.time - w.lift) / 1.6 : 1;
  if (k <= 0 || x < -260 || x > VIEW_W + 260) return;
  for (let i = 0; i < 26; i++) {
    const t = ambientTime * 0.25 + i, r = 74 + 26 * hash(i);
    glow(x + w.w / 2 + Math.sin(t * 1.3) * 26, w.y + w.h - 20 - i * 34 - (1 - k) * 160, r, "236, 243, 246", 0.75 * k);
  }
}
/* A little key prompt over something he can wake. */
function drawAsk(x, y, able = true) {
  const b = Math.sin(ambientTime * 4) * 3;
  ctx.globalAlpha = able ? 1 : 0.45;
  ctx.fillStyle = "#fff6e2"; ctx.strokeStyle = "#3a1a05"; ctx.lineWidth = 2;
  roundRect(x - 15, y - 15 + b, 30, 28, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#3a1a05"; ctx.font = `700 17px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText(touchOn() ? "\u2191" : "E", x, y + 5 + b);
  ctx.globalAlpha = 1;
}
function drawSleeper(s, camX) {
  const x = s.x - camX, p = game.player;
  if (x < -200 || x > VIEW_W + 200) return;
  const since = game.time - s.t;
  if (s.awake) glow(x, s.y - 50, 90, "255, 214, 140", 0.45);
  if (s.kind === "deer") {
    const hop = s.awake ? Math.max(0, Math.sin(Math.min(since, 1.4) / 0.7 * Math.PI)) * 34 * (since < 1.4) : 0;
    const breath = s.awake ? 1 + Math.sin(ambientTime * 3) * 0.02 : 1;
    ctx.save(); ctx.translate(x, s.y + 5 - hop); ctx.scale(1, breath);
    drawSprite("deer", 0, 0, 98, s.awake && p.x > s.x); ctx.restore();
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
  if (!s.awake && Math.abs(p.x + 18 - s.x) < 84 && Math.abs(p.y + p.h - s.y) < 120) drawAsk(x, s.y - (s.kind === "drum" ? 150 : 124), p.prana >= WAKE);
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
function drawChase(c, camX) {
  const name = c.kind === "sea" ? "wave" : "flood", img = SPRITES[name], x = c.x - camX;
  if (x < -420 || !ready(img)) return;
  const h = 500 + Math.sin(ambientTime * 2.2) * 12, w = h * img.naturalWidth / img.naturalHeight, base = VIEW_H + 14;
  ctx.save();
  ctx.translate(x + 40 - w * 0.72, base - h);
  ctx.transform(1, 0, Math.sin(ambientTime * 1.7) * 0.03, 1, 0, 0);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.scale(-1, 1);                                // the sea behind it, mirrored so the edge meets
  ctx.drawImage(img, 0, 0, img.naturalWidth * 0.5, img.naturalHeight, -1, 0, w * 0.5, h);
  ctx.restore();
  for (let i = 0; i < 22; i++) {                   // spray off the front
    const t = (ambientTime * (0.9 + hash(i) * 0.6) + hash(i + 7)) % 1;
    ctx.fillStyle = `rgba(255, 255, 250, ${0.9 * (1 - t)})`;
    ctx.beginPath(); ctx.arc(x + 30 + t * 120 + hash(i) * 50, base - 60 - hash(i + 2) * 300 - Math.sin(t * Math.PI) * 60, 2 + hash(i + 3) * 5, 0, TAU); ctx.fill();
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
  if (plat.hut) {
    ctx.fillStyle = "rgba(20, 30, 40, 0.18)";
    ctx.beginPath(); ctx.ellipse(x + plat.w / 2, y + 280, 170, 10, 0, 0, TAU); ctx.fill();
    drawSprite("still-hut", x + plat.w / 2, y + 288, 326);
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
  if (plat.type === "goose") {
    const flap = Math.sin(ambientTime * 9 + plat.phase * 20), up = flap > 0;
    const edge = Math.min(plat.x - plat.ox, plat.ox + plat.span - plat.x), a = clamp(edge / 70, 0, 1);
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
/* A ring of light: the way out of levels that have no door to stand on. */
function drawGate(x, y, open) {
  if (x < -200 || x > VIEW_W + 200) return;
  const cy = y - 78;
  glow(x, cy, open ? 170 : 80, "255, 222, 130", open ? 0.9 : 0.35);
  ctx.save();
  ctx.translate(x, cy);
  for (let i = 0; i < 16; i++) {                   // marigolds round the rim
    const a = i / 16 * TAU + ambientTime * (open ? 0.5 : 0.08);
    ctx.fillStyle = i % 2 ? "#ffb02e" : "#f5821f"; ctx.strokeStyle = "#7a3208"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 58, Math.sin(a) * 74, 10, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (open) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 66);
    g.addColorStop(0, "rgba(255, 255, 238, 0.98)"); g.addColorStop(1, "rgba(255, 205, 100, 0.55)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 48, 64, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function drawWeather(camX) {
  const L = game.level;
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
  AudioSys.play("elder-bow"); AudioSys.duck(2.5);
  burst(e.x + e.w / 2, e.y + e.h / 2, 40, "#ffd27a", 300, 5, 200);
  showHint(line, 4);
}
