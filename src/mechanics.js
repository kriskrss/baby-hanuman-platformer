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
  }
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
  let dark = L.boss && L.boss.dims ? 1 : 0;
  if (L.bites && !game.fight && (!L.boss || !L.boss.bowed)) {
    const t = game.time % L.bites.every, bite = L.bites.every - L.bites.len;
    if (t > bite) dark = 1;
    if (t > bite && t - dt <= bite) AudioSys.play("chomp", 0.7);
  }
  game.dim += (dark - game.dim) * Math.min(1, dt * 2.2);
}

/* ----------------------------------------------------------------- drawing */
/* A long floor made of one repeating painting. Returns true if it drew the platform. */
function drawSpecial(plat, x, y) {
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
