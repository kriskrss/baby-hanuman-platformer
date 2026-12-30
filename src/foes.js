"use strict";
/* The foes of each world: how they think, and how they are drawn. The imp, the hush and the
   bronze toys are in mechanics.js; bosses live with their worlds.
     World 1 bee, cobra, langur        World 4 wasp, bronze cobra, ram
     World 2 hawk, storm imp           World 5 crow, boar
     World 3 hush                      World 6 firebird, coal, scorpion */
const SNAKES = new Set(["cobra", "bronze-cobra"]), SWOOPERS = new Set(["hawk", "crow", "firebird"]);
const CHARGERS = { ram: 410, boar: 360, scorpion: 310 };   // pixels a second

/* The floor a foe stands on, up to the nearest edge or wall. */
function footing(e) {
  if (e.lo !== undefined) return;
  const L = game.level, floor = e.homeY + e.h, mid = e.homeX + e.w / 2;
  const f = L.platforms.find(q => Math.abs(q.y - floor) < 3 && mid > q.x && mid < q.x + q.w);
  e.lo = f ? f.x + 6 : e.homeX; e.hi = f ? f.x + f.w - 6 : e.homeX + e.w;
  const A = L.arena;                               // never into a boss's court
  if (A && mid < A.x0) e.hi = Math.min(e.hi, A.x0); else if (A && mid > A.x1) e.lo = Math.max(e.lo, A.x1);
  const blocks = [...L.platforms.filter(q => q !== f && SOLID.has(q.type)), ...L.hazards.filter(h => h.kind === "thorns")];
  for (const q of blocks) {
    if (q.y > floor - 2 + (q.kind ? 60 : 0) || q.y + q.h < e.homeY) continue;
    if (q.x + q.w <= mid) e.lo = Math.max(e.lo, q.x + q.w); else if (q.x >= mid) e.hi = Math.min(e.hi, q.x);
  }
}
const heard = (dist, far = 650) => clamp(1.15 - dist / far, 0.15, 1);

/* Close by, a snake coils and leaps. Further off it spits. */
function updateSnake(e, dt, pcx, pcy, dist) {
  const ecx = e.x + e.w / 2, bronze = e.kind !== "cobra";
  footing(e);
  if (e.mode === "coil") {
    if ((e.clock -= dt) > 0) return;
    const T = 0.62, to = clamp(pcx - e.w / 2, Math.max(e.lo, e.x - 270), Math.max(e.lo, Math.min(e.hi - e.w, e.x + 270)));
    e.mode = "leap"; e.vx = (to - e.x) / T; e.vy = -0.5 * 1800 * T;
    AudioSys.play("cobra-hiss", heard(dist), bronze ? 1.1 : 1.35, ecx); AudioSys.play("strike", heard(dist), 1, ecx);
    burst(ecx, e.y + e.h, 7, "#d9cba6", 120, 3, 300);
    return;
  }
  if (e.mode === "leap") {
    e.vy += 1800 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.y < e.homeY || e.vy < 0) return;
    e.y = e.homeY; e.vx = e.vy = 0; e.mode = ""; e.timer = 1.5;
    AudioSys.play("land", heard(dist) * 0.7, 0.8, ecx); burst(ecx, e.y + e.h, 6, "#d9cba6", 110, 3, 300);
    return;
  }
  e.facing = pcx >= ecx ? 1 : -1;
  if (e.timer > 0 || dist > 440 || Math.abs(pcy - e.y - e.h / 2) > 190) return;
  if (Math.abs(pcx - ecx) < 235 && Math.abs(pcy - e.y - e.h / 2) < 130 && e.hi - e.lo > e.w + 60) {
    e.mode = "coil"; e.clock = 0.42; e.timer = 2.3;
    return;
  }
  e.timer = 2.3;
  AudioSys.play("cobra-hiss", heard(dist), 1, ecx);
  if (bronze) {
    AudioSys.play("whoomp", heard(dist) * 0.6, 1.5, ecx);
    game.projectiles.push({ kind: "ember", owner: e, x: ecx + e.facing * 26, y: e.y + 10, vx: e.facing * 360, vy: -170, r: 11, life: 3 });
  } else {
    AudioSys.play("venom-spit", heard(dist), 1, ecx);
    game.projectiles.push({ kind: "venom", owner: e, x: ecx + e.facing * 26, y: e.y + 8, vx: e.facing * 300, vy: -190, r: 9, life: 3 });
  }
}

/* Hangs in the air, then dives through where he was standing and out the other side. */
function updateSwooper(e, dt, pcx, pcy, dist) {
  const ecx = e.x + e.w / 2;
  if (e.flash > 0.1 && e.mode) { e.mode = ""; e.timer = 1.2; }                  // a blow ends the dive
  if (e.mode === "aim") {
    e.y -= 34 * dt; e.facing = pcx >= ecx ? 1 : -1;
    if ((e.clock -= dt) > 0) return;
    Object.assign(e, { mode: "dive", clock: 0, fromX: e.x, fromY: e.y, toX: e.x + clamp((pcx - ecx) * 2, -520, 520), low: pcy - e.h / 2 - 4 });
    e.facing = e.toX >= e.x ? 1 : -1;
    AudioSys.play("dive", heard(dist), 1, ecx);
  } else if (e.mode === "dive") {
    const k = Math.min(1, (e.clock += dt / 1.05)), x = e.fromX + (e.toX - e.fromX) * k, y = e.fromY + (e.low - e.fromY) * Math.sin(k * Math.PI);
    e.vx = (x - e.x) / dt; e.vy = (y - e.y) / dt; e.x = x; e.y = y;
    if (e.kind === "firebird" && Math.random() < 0.5) burst(ecx, e.y + e.h / 2, 1, "#ffb03a", 50, 4, 60);
    if (k >= 1) { e.mode = ""; e.timer = 1.5; e.vx *= 0.3; e.vy = 0; }
  } else {
    const tx = e.homeX + Math.sin(game.time * 0.8 + e.homeX) * 70, ty = e.homeY + Math.sin(game.time * 2 + e.homeX) * 16;
    e.vx += (clamp((tx - e.x) * 1.6, -170, 170) - e.vx) * 2.5 * dt; e.vy += (clamp((ty - e.y) * 2, -150, 150) - e.vy) * 3 * dt;
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.facing = Math.abs(e.vx) > 60 ? Math.sign(e.vx) : pcx >= ecx ? 1 : -1;
    if (e.timer <= 0 && Math.abs(pcx - ecx) < 330 && pcy > e.y - 30 && pcy - e.y < 430) { e.mode = "aim"; e.clock = 0.5; }
  }
}

/* Clockwork: stops, takes aim, and darts in one straight line. */
function updateWasp(e, dt, pcx, pcy, dist) {
  const ecx = e.x + e.w / 2, ecy = e.y + e.h / 2;
  if (e.flash > 0.1 && e.mode) { e.mode = ""; e.timer = 1.2; }
  if (e.mode === "aim") {
    e.vx = e.vy = 0; e.facing = pcx >= ecx ? 1 : -1;
    if ((e.clock -= dt) > 0) return;
    e.mode = "dart"; e.clock = 0.7; e.vx = (pcx - ecx) / (dist || 1) * 440; e.vy = (pcy - ecy) / (dist || 1) * 440;
    AudioSys.play("dart", heard(dist), 1, ecx);
  } else if (e.mode === "dart") {
    if ((e.clock -= dt) <= 0) { e.mode = ""; e.timer = 1.5; e.vx *= 0.2; e.vy *= 0.2; }
  } else {
    e.vx += (clamp(e.homeX + Math.sin(game.time + e.homeX) * 60 - e.x, -110, 110) - e.vx) * 3 * dt;
    e.vy += (clamp(e.homeY + Math.sin(game.time * 3 + e.homeX) * 12 - e.y, -110, 110) - e.vy) * 3 * dt;
    e.facing = pcx >= ecx ? 1 : -1;
    if (e.timer <= 0 && dist < 330) { e.mode = "aim"; e.clock = 0.55; }
  }
  e.x += e.vx * dt; e.y += e.vy * dt;
}

/* Paws the ground, charges to the edge of its floor, then stands there seeing stars. */
function updateCharger(e, dt, pcx, pcy, dist) {
  const ecx = e.x + e.w / 2, p = game.player, level = Math.abs(p.y + p.h - e.y - e.h) < 90;
  footing(e);
  if (e.mode === "aim") {
    e.vx = 0; e.facing = pcx >= ecx ? 1 : -1;
    if (Math.random() < dt * 22) burst(ecx - e.facing * 24, e.y + e.h, 2, "#d9cba6", 120, 3, 300);
    if ((e.clock -= dt) <= 0) { e.mode = "charge"; e.clock = 1.15; AudioSys.play("charge", heard(dist), 1, ecx); }
  } else if (e.mode === "charge") {
    e.vx += (e.facing * CHARGERS[e.kind] - e.vx) * 7 * dt;
    if (Math.random() < 0.35) burst(ecx - e.facing * 30, e.y + e.h, 1, "#d9cba6", 80, 3, 200);
    if ((e.clock -= dt) <= 0) { e.mode = "dizzy"; e.clock = 0.9; }
  } else if (e.mode === "dizzy") {
    e.vx *= 1 - 6 * dt;
    if ((e.clock -= dt) <= 0) { e.mode = ""; e.timer = 0.9; }
  } else {
    const to = clamp(e.homeX + Math.sin(game.time * 0.7 + e.homeX) * 60, e.lo, Math.max(e.lo, e.hi - e.w));
    e.vx = clamp((to - e.x) * 2, -55, 55);
    if (Math.abs(e.vx) > 8) e.facing = Math.sign(e.vx);
    if (e.timer <= 0 && level && dist < 360) { e.mode = "aim"; e.clock = 0.55; }
    else if (e.timer <= 0 && e.kind === "scorpion" && dist < 480 && Math.abs(pcy - e.y) < 220) {
      e.timer = 2.2; e.facing = pcx >= ecx ? 1 : -1;
      AudioSys.play("venom-spit", heard(dist), 0.8, ecx);
      const t = 0.95;
      game.projectiles.push({ kind: "venom", owner: e, x: ecx, y: e.y - 10, vx: (pcx - ecx) / t, vy: (pcy - e.y + 10) / t - 310 * t, r: 9, life: 3 });
    }
  }
  e.step = (e.step || 0) + Math.abs(e.vx) * dt / 16;
  e.x += e.vx * dt;
  const hi = Math.max(e.lo, e.hi - e.w);
  if (e.x < e.lo || e.x > hi) {
    e.x = clamp(e.x, e.lo, hi);
    if (e.mode === "charge") { e.mode = "dizzy"; e.clock = 1.1; game.shake = Math.max(game.shake, 3); }
    e.vx = 0;
  }
}

/* ----------------------------------------------------------------- drawing */
/* All painted facing left. */
const lifeLike = (e, name, h, y, o) => ({ name, h, flip: e.facing > 0, sx: 1, sy: 1, rot: 0, y, ...o });
for (const [kind, h, low, beat] of [["hawk", 92, 26, 9], ["crow", 78, 20, 13], ["firebird", 84, 22, 12]]) {
  FOE_ART[kind] = (e, feet) => {
    const aim = e.mode === "aim", dive = e.mode === "dive", s = Math.sin(ambientTime * (aim ? beat * 1.8 : beat) + e.homeX);
    const sy = dive ? 0.94 : 1 + s * 0.09;           // the wings are most of its height
    return lifeLike(e, kind, h, feet + low - (dive ? 0 : s * 3), { sy, sx: 2 - sy, rot: dive ? e.facing * clamp(e.vy * 0.0013, -0.5, 0.6) : aim ? -e.facing * 0.2 : 0 });
  };
}
FOE_ART.wasp = (e, feet) => lifeLike(e, "wasp", 58, feet + 10 + Math.sin(ambientTime * 6 + e.homeX) * 2, {
  sy: 1 + Math.sin(ambientTime * 40) * 0.03, sx: e.mode === "dart" ? 1.12 : 1,
  rot: e.mode === "aim" ? Math.sin(ambientTime * 50) * 0.06 : e.mode === "dart" ? e.facing * Math.atan2(e.vy, Math.abs(e.vx)) * 0.7 : 0 });
FOE_ART.coal = (e, feet) => {
  const wind = clamp(1 - e.timer / 0.5, 0, 1), sy = 1 + Math.sin(ambientTime * 6 + e.homeX) * 0.05 + wind * 0.05;
  return lifeLike(e, "coal", 84, feet + 12, { sy, sx: 2 - sy, rot: Math.sin(ambientTime * 30) * 0.03 * wind });
};
for (const [kind, h] of [["ram", 84], ["boar", 72], ["scorpion", 84]]) {
  FOE_ART[kind] = (e, feet) => {
    const run = e.mode === "charge", trot = Math.sin((e.step || 0) * (run ? 1.6 : 2)), moving = Math.min(1, Math.abs(e.vx) / 50);
    const aim = e.mode === "aim" ? 1 : 0, dizzy = e.mode === "dizzy" ? Math.sin(ambientTime * 9) * 0.06 : 0;
    return lifeLike(e, kind, h, feet + 5 - Math.abs(trot) * (run ? 9 : 3) * moving, {
      sx: 1 + aim * 0.05, sy: 1 - aim * 0.08 + Math.sin(ambientTime * 3 + e.homeX) * 0.012,
      rot: trot * (run ? 0.09 : 0.03) * moving + aim * (e.facing * 0.07 + Math.sin(ambientTime * 34) * 0.02) + dizzy });
  };
}
for (const [kind, h] of [["cobra", 100], ["bronze-cobra", 100]]) {
  FOE_ART[kind] = (e, feet) => {
    const wind = e.mode ? 0 : clamp(1 - e.timer / 0.45, 0, 1), dir = e.facing;
    const o = { flip: kind === "cobra" ? dir < 0 : dir > 0 };
    if (e.mode === "coil") {                         // sinks, shivering, before it springs
      const k = clamp(1 - e.clock / 0.42, 0, 1);
      return lifeLike(e, kind, h, feet + 4, { ...o, sy: 1 - 0.3 * Math.sin(k * Math.PI * 0.62), sx: 1 + 0.22 * k, rot: Math.sin(ambientTime * 40) * 0.025 - dir * 0.08 * k });
    }
    if (e.mode === "leap") return lifeLike(e, kind, h, feet + 4, { ...o, sy: 1.12, sx: 0.94, rot: dir * (0.5 + clamp(e.vy * 0.0009, -0.45, 0.45)) });
    const sy = 1 + Math.sin(ambientTime * 2.2 + e.homeX) * 0.025 + wind * 0.07;
    return lifeLike(e, kind, h, feet + 4, { ...o, sy, sx: 2 - sy, rot: -dir * wind * 0.12 });
  };
}
/* Stars round a dizzy head, and a warning over anything about to spring. */
function drawMood(e, cx) {
  if (e.mode === "dizzy") for (let i = 0; i < 3; i++) {
    const a = ambientTime * 5 + i * TAU / 3, x = cx + e.facing * 20 + Math.cos(a) * 22, y = e.y - 14 + Math.sin(a) * 6;
    ctx.fillStyle = "#ffe07a"; ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let k = 0; k < 10; k++) ctx.lineTo(x + Math.cos(k * Math.PI / 5 - 1.57) * (k % 2 ? 2.6 : 6), y + Math.sin(k * Math.PI / 5 - 1.57) * (k % 2 ? 2.6 : 6));
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (e.mode === "aim" || e.mode === "coil") {
    ctx.font = `800 26px ${FONT}`; ctx.textAlign = "center"; ctx.lineJoin = "round";
    inkText("!", cx, e.y - 26, "#ffd24a");
  }
}
