"use strict";
/* The magic of the boss fights. Nothing in here decides who wins: tickGrand() watches the
   boss (awake? hit? half beaten? bowing?) and answers with light, slow motion and sound.
   The spells that touch Hanuman ("pillar") are at the end; they live in game.projectiles. */

const GRAND = {
  elder: { rgb: "255, 196, 92", name: "The Langur Elder", sub: "Keeper of the temple door", from: "crouch" },
  rahu: { rgb: "158, 128, 255", name: "Rahu", sub: "Who swallows suns" },
  stillness: { rgb: "186, 224, 250", name: "The Stillness", sub: "A breath that was never let go" },
  airavata: { rgb: "132, 208, 255", name: "Airavata", sub: "King of elephants, maker of clouds" },
  reflection: { rgb: "170, 206, 255", name: "The Boy in the Pool", sub: "He knows every move" },
  exam: { rgb: "255, 204, 96", name: "Surya's Examination", sub: "Five questions, before the sun goes down" },
};
const CARD = 2.6;                                  // seconds the boss's name is up
const calmEyes = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const grand = { e: null, awake: false, bowed: false, hp: 0, state: "", second: false,
  mood: 0, card: 0, zoom: 0, zoomTo: 0, fx: 0, fy: 0, flash: 0, slow: 0, tick: 0, marks: [], bits: [] };

/* ----------------------------------------------------------------- stamps */
/* Soft light is slow to paint, so each shape is painted once per colour and then stamped. */
const lightStamps = {};
function lightStamp(name, rgb, size, paint) {
  const key = name + rgb;
  if (lightStamps[key]) return lightStamps[key];
  const c = lightStamps[key] = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.translate(size / 2, size / 2);
  paint(g, size / 2, a => `rgba(${rgb}, ${a})`);
  return c;
}
function fadeOut(g, r, stops) {
  const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [at, a] of stops) q.addColorStop(at, `rgba(0, 0, 0, ${a})`);
  g.globalCompositeOperation = "destination-in"; g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
}
const LIGHTS = {
  orb: (g, r, c) => {
    const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
    q.addColorStop(0, c(1)); q.addColorStop(0.3, c(0.42)); q.addColorStop(1, c(0));
    g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
  },
  ring: (g, r, c) => {
    const q = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r);
    q.addColorStop(0, c(0)); q.addColorStop(0.7, c(0.10)); q.addColorStop(0.88, c(0.55)); q.addColorStop(0.92, "rgba(255, 255, 255, 0.8)"); q.addColorStop(0.95, c(0.5)); q.addColorStop(1, c(0));
    g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
  },
  rays: (g, r, c) => {
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * TAU + hash(i) * 0.16, w = 0.02 + hash(i + 40) * 0.07, long = r * (0.6 + hash(i + 80) * 0.4);
      g.fillStyle = c(0.25 + hash(i + 9) * 0.5);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * long, Math.sin(a - w) * long); g.lineTo(Math.cos(a + w) * long, Math.sin(a + w) * long); g.fill();
    }
    fadeOut(g, r, [[0, 0.15], [0.16, 0.45], [0.4, 0.5], [1, 0]]);   // hollow, so that whoever stands in it can be seen
  },
  streak: (g, r, c) => {
    g.scale(1, 0.055); LIGHTS.orb(g, r, c); g.scale(0.7, 0.5); LIGHTS.orb(g, r, a => `rgba(255, 255, 255, ${a})`);
  },
  mandala: (g, r, c) => {                          // a lotus in thin lines of light
    g.lineJoin = "round";
    const row = (n, from, to, wide, turn) => {
      for (let i = 0; i < n; i++) {
        g.save(); g.rotate((i + turn) / n * TAU);
        g.beginPath(); g.moveTo(from, 0); g.bezierCurveTo(from + (to - from) * 0.35, -wide, to * 0.88, -wide * 0.8, to, 0);
        g.bezierCurveTo(to * 0.88, wide * 0.8, from + (to - from) * 0.35, wide, from, 0);
        g.fillStyle = c(0.10); g.fill();
        g.strokeStyle = c(0.35); g.lineWidth = 7; g.stroke(); g.strokeStyle = c(0.95); g.lineWidth = 2; g.stroke();
        g.restore();
      }
    };
    row(20, r * 0.62, r * 0.95, r * 0.085, 0); row(14, r * 0.36, r * 0.66, r * 0.085, 0.5); row(8, r * 0.12, r * 0.38, r * 0.075, 0);
    for (const k of [0.34, 0.60, 0.965]) { g.strokeStyle = c(0.7); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke(); }
  },
};
function light(name, rgb, x, y, w, h, alpha, turn = 0) {
  if (alpha <= 0.004) return;
  const c = lightStamp(name, rgb, name === "orb" ? 256 : name === "ring" ? 512 : 640, LIGHTS[name]);
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha); ctx.translate(x, y); ctx.scale(w / c.width, h / c.height); if (turn) ctx.rotate(turn);
  ctx.drawImage(c, -c.width / 2, -c.height / 2);
  ctx.restore();
}

/* ------------------------------------------------------------ making magic */
/* The great shapes go behind the fighters; only what strikes or lands goes in front. */
const BEHIND = new Set(["rays", "mandala", "blessing"]);
function mark(kind, x, y, size, secs, rgb, more) { grand.marks.push({ kind, x, y, size, secs, rgb, t: 0, seed: Math.random() * 99, far: BEHIND.has(kind) || (kind === "ring" && size > 400), ...more }); }
function bit(x, y, vx, vy, secs, size, rgb, more) {
  if (grand.bits.length < 240) grand.bits.push({ x, y, vx, vy, life: secs, secs, size, rgb, grav: 0, drag: 1, ...more });
}
/* Threads of light rushing in to a point: something is coming. */
function gather(x, y, rgb, n = 26, r = 190) {
  AudioSys.play("boss-gather", 1, 1, x);
  mark("gather", x, y, r, 0.75, rgb);
  paintOnce("fx-boss-gather", x, y, r * 3.2, 0.8, { soft: true });
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, d = r * (0.6 + Math.random() * 0.7), t = 0.45 + Math.random() * 0.35;
    bit(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, -Math.cos(a) * d / t, -Math.sin(a) * d * 0.8 / t, t, 5, rgb);
  }
}
/* One of the painted effects, played through once. Says no while its sheet is not here. */
function paintOnce(clip, x, y, h, secs, more) {
  if (!CLIPS[clip]) return false;
  mark("paint", x, y, h, secs, "", { clip, ...more });
  return true;
}
/* Something heavy meets the ground. */
function slam(x, y, rgb, size = 1) {
  mark("ring", x, y, 330 * size, 0.55, rgb, { flat: 0.22 });
  if (!paintOnce("fx-boss-slam", x, y + 6, 430 * size, 0.62)) mark("crown", x, y, 170 * size, 0.6, rgb);
  mark("orb", x, y - 10, 300 * size, 0.35, rgb);
  for (let i = 0; i < 26 * size; i++) {
    const side = i % 2 ? 1 : -1;
    bit(x + side * Math.random() * 60, y - 4, side * (80 + Math.random() * 430) * size, -(120 + Math.random() * 460) * size, 0.5 + Math.random() * 0.6, 6, rgb, { grav: 900 });
  }
  puff("ring", x, y, 210 * size);
}
function shine(x, y, rgb, n = 40, speed = 420) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = speed * (0.25 + Math.random());
    bit(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.7 + Math.random() * 1.3, 7, i % 4 ? rgb : "255, 255, 255", { drag: 0.06, grav: 40 });
  }
}
function slashes(x, y, rgb, big) {
  const a = Math.random() * Math.PI;
  for (let i = 0; i < (big ? 5 : 2); i++) mark("streak", x, y, (big ? 760 : 330) * (0.7 + Math.random() * 0.5), big ? 0.5 : 0.22, rgb, { turn: a + (big ? i * 0.63 : i * 1.2) });
  mark("ring", x, y, big ? 520 : 170, big ? 0.6 : 0.28, rgb);
}

/* ------------------------------------------------------------ the watcher */
function restGrand() { Object.assign(grand, { e: null, awake: false, bowed: false, hp: 0, state: "", second: false, mood: 0, card: 0, zoom: 0, zoomTo: 0, flash: 0, slow: 0, marks: [], bits: [] }); }
/* Once a frame. Gives back how much time the world may use: less, when a blow should last. */
function tickGrand(dt) {
  if (game.state === "paused") return dt;
  const e = game.level && game.level.boss, G = grand;
  if (dt <= 0) return dt;
  if (!e || (game.state !== "playing" && game.state !== "dead")) { if (G.e) restGrand(); return dt; }
  if (e !== G.e) { restGrand(); G.e = e; G.bowed = e.bowed; }
  const look = GRAND[e.kind], cx = e.x + e.w / 2, cy = e.y + e.h / 2, rgb = look.rgb;
  if (game.fight && !G.awake) {                    // he wakes
    Object.assign(G, { awake: true, hp: e.hp, state: e.state, second: false, card: CARD, zoomTo: 1, fx: cx, fy: cy });
    AudioSys.play("boss-rise"); AudioSys.duck(1.1); rumble(0.7, 0.4, 500);
    for (let i = 0; i < 3; i++) mark("ring", cx, cy, 700, 1.0, rgb, { late: 0.18 * i });
    mark("rays", cx, cy, 900, 1.9, rgb); shine(cx, cy, rgb, 34, 300);
    paintOnce("fx-boss-roar", cx, cy, 900, 1.0, { far: true });
    if (e.kind === "rahu") for (const d of [-150, 0, 150]) paintOnce("fx-shadow", cx + d, cy + 190, 430, 1.5, { soft: true, far: true });
  } else if (!game.fight && G.awake) {             // it is over, one way or the other
    G.awake = false; G.zoomTo = 0;
    if (e.bowed && !G.bowed) finale(e, cx, cy, rgb);
  }
  G.bowed = e.bowed;
  if (G.awake) {
    if (e.hp < G.hp) {
      slashes(cx, cy, rgb, false); shine(cx, cy, rgb, 12, 340);
      if (!G.second && e.hp <= e.maxHp / 2) {      // now he means it
        G.second = true; G.flash = Math.max(G.flash, 0.3); G.slow = 0.35;
        AudioSys.play("boss-blast", 0.8, 1, cx); rumble(0.8, 0.5, 300);
        for (let i = 0; i < 2; i++) mark("ring", cx, cy, 820, 0.8, rgb, { late: 0.14 * i });
        mark("rays", cx, cy, 760, 0.9, rgb); shine(cx, cy, rgb, 40, 520);
        paintOnce("fx-boss-burst", cx, cy, 620, 0.85, { far: true });
      }
    }
    if (e.state !== G.state) turned(e, G.state, cx, cy, rgb);
    during(e, cx, cy, rgb, dt);
  }
  G.hp = e.hp; G.state = e.state;
  const ease = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
  G.mood = ease(G.mood, G.awake ? 1 : 0, G.awake ? 2.2 : 1.1);
  if (G.card > 0 && (G.card -= dt) < CARD - 1.25) G.zoomTo = 0;
  G.zoom = ease(G.zoom, calmEyes ? 0 : G.zoomTo, G.zoomTo ? 5 : 2.4);
  if (G.zoomTo) { G.fx = ease(G.fx, cx, 6); G.fy = ease(G.fy, cy, 6); }
  G.flash = Math.max(0, G.flash - dt * 2.6);
  const rate = G.slow > 0 ? 0.28 : 1;
  G.slow = Math.max(0, G.slow - dt);
  for (const m of G.marks) if ((m.late = (m.late || 0) - dt) <= 0) m.t += dt;
  G.marks = G.marks.filter(m => m.t < m.secs);
  for (const b of G.bits) {
    b.life -= dt; b.vy += b.grav * dt;
    const d = b.drag ** dt; b.vx *= d; b.vy *= d; b.x += b.vx * dt; b.y += b.vy * dt;
  }
  G.bits = G.bits.filter(b => b.life > 0);
  return dt * rate;
}
/* The last blow: the world holds its breath, then light. */
function finale(e, cx, cy, rgb) {
  const G = grand;
  game.freeze = Math.max(game.freeze, 0.2);
  Object.assign(G, { slow: 1.1, flash: 0.5, zoomTo: 0.8, fx: cx, fy: cy, card: 0 });
  setTimeout(() => { if (!G.awake) G.zoomTo = 0; }, 1300);
  AudioSys.play("boss-blast", 1, 0.85); rumble(1, 0.8, 600);
  slashes(cx, cy, "255, 244, 214", true);
  for (const q of game.particles) { q.x += q.vx * 0.22; q.y += q.vy * 0.22; }      // slowed down, they would hang in a clump
  if (!CLIPS["fx-lotus-seal"]) mark("rays", cx, cy, 1500, 2.6, "255, 226, 150");
  paintOnce("fx-lotus-seal", cx, cy, 660, 2.4, { late: 0.35, far: true }) || mark("mandala", cx, cy, 620, 3.4, "255, 216, 130");
  paintOnce("fx-boss-burst", cx, cy, 860, 1.5, { far: true });
  for (let i = 0; i < 4; i++) mark("ring", cx, cy, 1100, 1.3, i % 2 ? rgb : "255, 236, 190", { late: 0.25 * i });
  shine(cx, cy, rgb, 60, 700); shine(cx, cy, "255, 220, 140", 50, 480);
  paintOnce("fx-blessing", cx, (e.floor || e.homeY + e.h) + 8, 640, 5.2, { late: 0.9, loop: 11, soft: true, far: true }) || mark("blessing", cx, cy, 260, 4.6, "255, 226, 150", { late: 0.7 });
}

/* Moments that belong to one boss. */
function turned(e, was, cx, cy, rgb) {
  const now = e.state, k = e.kind, floor = e.floor || e.homeY + e.h, hard = grand.second;
  if (k === "elder") {
    if (now === "crouch" && hard) gather(cx, cy, rgb, 16, 140);
    if (was === "leap" && now === "rest") { slam(cx, floor, rgb, hard ? 1.25 : 1); if (hard) AudioSys.play("boss-blast", 0.55, 1.15, cx); }
  } else if (k === "rahu") {
    if (now === "aim" || now === "puff") gather(cx, cy, rgb, 22, 170);
    if (now === "charge") { mark("ring", cx, cy, 420, 0.4, rgb); shine(cx, cy, rgb, 18, 420); }
    if (now === "chew") {                          // the sun goes out
      grand.flash = Math.max(grand.flash, 0.35); mark("rays", cx, cy, 1300, 1.0, "255, 214, 130");
      for (let i = 0; i < 3; i++) mark("ring", cx, cy, 1200, 0.9, i ? rgb : "255, 214, 130", { late: 0.12 * i });
      AudioSys.play("boss-blast", 0.7, 0.9, cx);
    }
  } else if (k === "airavata") {
    if (now === "aim") gather(cx + e.facing * 70, cy - 10, rgb, 18, 150);
    if (now === "spout") gather(cx + e.facing * 80, cy - 90, rgb, 34, 230);
    if (now === "charge") mark("ring", cx, floor, 380, 0.45, "255, 255, 255", { flat: 0.25 });
    if (now === "teeter") shine(cx, floor, "255, 255, 255", 20, 260);
    if (now === "ride") { mark("bolt", cx, floor, VIEW_H, 0.45, rgb); mark("bolt", cx, floor, VIEW_H, 0.45, "255, 255, 255", { late: 0.12 }); AudioSys.play("thunder", 0.7, 1.1, cx); grand.flash = Math.max(grand.flash, 0.25); }
    if (was === "ride" && now === "rest") { slam(cx, floor, rgb, 1.35); for (const d of [-190, 190]) mark("bolt", cx + d, floor, VIEW_H, 0.4, rgb); }
  } else if (k === "stillness") {
    if (now === "away") {                          // his breath, going in
      const p = game.player;
      for (let i = 0; i < 40; i++) { const t = 0.4 + Math.random() * 0.5; bit(p.x + 18, p.y + 16, (cx - p.x - 18) / t + (Math.random() - 0.5) * 90, (cy - p.y - 16) / t + (Math.random() - 0.5) * 160, t, 6, "255, 226, 170"); }
      mark("mandala", cx, cy, 380, 1.6, "255, 226, 170"); mark("rays", cx, cy, 620, 1.2, "255, 226, 170");
      paintOnce("fx-breath", (cx + p.x) / 2, (cy + p.y) / 2, 420, 1.5, { soft: true, turned: cx > p.x });
    }
  } else if (k === "reflection") {
    if (now === "bluff") { mark("ring", cx, floor, 520, 0.6, rgb, { flat: 0.2 }); gather(cx, cy, rgb, 16, 130); }
  } else if (k === "exam") {
    if (now === "rest") { mark("mandala", cx, cy + 40, 520, 1.5, rgb); mark("rays", cx, cy + 40, 900, 1.2, rgb); }
    if (now === "ask") for (let i = 0; i < 2; i++) mark("ring", cx, cy + 40, 640, 0.9, rgb, { late: 0.15 * i });
  }
}
function during(e, cx, cy, rgb, dt) {
  const G = grand, A = game.level.arena, floor = e.floor || e.homeY + e.h;
  if ((G.tick -= dt) > 0) return;
  G.tick = 0.045;
  const any = (a, b) => a + Math.random() * (b - a);
  if (Math.random() < (G.second ? 0.75 : 0.4)) {   // motes rise from the whole court; the Stillness's hang
    bit(any(A.x0, A.x1), floor - any(0, 60), any(-12, 12), e.kind === "stillness" ? any(-14, 4) : any(-90, -30), any(1.4, 2.6), 4, rgb);
  }
  const fast = Math.abs(e.vx) > 300 || e.state === "leap" || e.state === "charge" || e.state === "bluff";
  if (fast) {                                      // he leaves some of himself behind
    mark("orb", cx, cy, e.h * 2, 0.4, rgb);
    for (let i = 0; i < 2; i++) bit(cx - Math.sign(e.vx) * 30, any(e.y, e.y + e.h), -e.vx * 0.25, any(-40, 40), 0.5, 7, i ? rgb : "255, 255, 255");
  }
  if (e.kind === "airavata" && G.second && Math.random() < 0.03) mark("bolt", any(A.x0 - 200, A.x1 + 200), 330, 330, 0.3, rgb, { far: true });
  if (e.kind === "reflection" && e.quiet > 0.5) bit(any(A.x0, A.x1), floor, 0, any(-70, -30), 2, 6, "255, 248, 214");
}

/* ---------------------------------------------------------------- drawing */
/* Behind everything: the sky darkens so that he stands out, and answers him. */
function drawAwe(camX, camY) {
  const G = grand, e = G.e, m = G.mood;
  if (!e || (m < 0.01 && !G.marks.length)) return;
  const { rgb } = GRAND[e.kind], x = e.x + e.w / 2 - camX, y = e.y + e.h / 2 - camY, t = ambientTime;
  ctx.fillStyle = `rgba(12, 10, 32, ${(G.second ? 0.46 : 0.34) * m})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  light("orb", rgb, x, y, 760, 620, 0.34 * m);
  light("rays", rgb, x, y, 1250, 1250, (G.second ? 0.30 : 0.17) * m, t * 0.05);
  light("rays", rgb, x, y, 900, 900, (G.second ? 0.24 : 0.12) * m, -t * 0.08);
  if (e.kind === "exam") {                         // the sun's own lotus, brighter with each answer
    const right = 1 - e.hp / e.maxHp;
    light("mandala", rgb, x, y + 30, 560, 560, (0.28 + 0.5 * right) * m, t * 0.07);
    ctx.globalAlpha = (0.35 + 0.6 * right) * m; drawMove("fx-sunfire", sway(t * 9, 12), x, y + 30, 640); ctx.globalAlpha = 1;
    light("mandala", "255, 240, 200", x, y + 30, 340, 340, (0.15 + 0.5 * right) * m, -t * 0.11);
  } else if (e.kind === "reflection") {
    const calm = 1 - e.hp / e.maxHp;
    light("orb", "255, 248, 220", VIEW_W / 2, 120, 420 + 240 * calm, 420 + 240 * calm, (0.25 + 0.5 * calm) * m);
    light("mandala", "220, 232, 255", VIEW_W / 2, 120, 330, 330, 0.5 * calm * m, t * 0.04);
  } else if (e.kind === "stillness") light("mandala", "255, 226, 170", x, y, 430, 430, 0.7 * (1 - e.hp / e.maxHp) * m, t * 0.05);
  if (e.kind === "airavata" && (G.second || e.state === "ride" || e.state === "spout") && CLIPS["fx-storm-ring"]) {
    ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 0.9 * m; drawMove("fx-storm-ring", t * 14, x, 150, 470); ctx.restore();
  }
  for (const q of G.marks) if (q.far) drawMark(q, camX);
  ctx.restore();
  if (e.kind === "rahu" && e.dims) {               // a black sun with a burning edge
    const sx = VIEW_W / 2, sy = 118;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    light("rays", "255, 196, 110", sx, sy, 640, 640, 0.75, t * 0.12); light("ring", "255, 206, 130", sx, sy, 236, 236, 1);
    ctx.restore();
    ctx.fillStyle = "#0b0716"; ctx.beginPath(); ctx.arc(sx, sy, 88, 0, TAU); ctx.fill();
  }
}
function drawBolt(x, y0, y1, rgb, a, seed) {
  ctx.lineCap = ctx.lineJoin = "round";
  const pts = [[x, y1]], n = 9;
  for (let i = 1; i <= n; i++) pts.push([x + (hash(seed + i) - 0.5) * 80 * (i / n) + (hash(seed) - 0.5) * 120 * i / n, y1 + (y0 - y1) * i / n]);
  const line = (p, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); p.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke(); };
  const twig = [pts[5], [pts[5][0] + 46, pts[5][1] + 34], [pts[5][0] + 62, pts[5][1] + 82]];
  for (const [w, c] of [[17, `rgba(${rgb}, ${0.22 * a})`], [8, `rgba(${rgb}, ${0.55 * a})`], [2.6, `rgba(255, 255, 255, ${a})`]]) { line(pts, w, c); line(twig, w * 0.5, c); }
}
function drawMark(q, camX) {
  if (q.late > 0) return;
  const k = q.t / q.secs, out = 1 - (1 - k) ** 3, x = q.x - camX, a = 1 - k, s = q.size;
  if (q.kind === "paint") {
    const n = MOVES[q.clip].f.length;
    ctx.save(); ctx.globalCompositeOperation = "source-over";      // laid on like paint: light on light only turns white
    ctx.globalAlpha = q.soft ? Math.min(1, k * 6, a * 3) : 1;
    drawMove(q.clip, q.loop ? q.t * q.loop : Math.min(n - 1, k * n), x, q.y, s, !!q.turned);
    ctx.restore();
  } else if (q.kind === "ring") light("ring", q.rgb, x, q.y, s * out + 20, (s * out + 20) * (q.flat || 1), a * 0.8);
  else if (q.kind === "orb") light("orb", q.rgb, x, q.y, s, s, a * 0.5);
  else if (q.kind === "rays") light("rays", q.rgb, x, q.y, s * (0.4 + 0.6 * out), s * (0.4 + 0.6 * out), Math.min(1, k * 8) * a, q.seed + k * 0.5);
  else if (q.kind === "streak") light("streak", q.rgb, x, q.y, s * (0.5 + 0.5 * out), s * (0.5 + 0.5 * out), a, q.turn);
  else if (q.kind === "mandala") light("mandala", q.rgb, x, q.y, s * out, s * out, Math.min(1, k * 5) * a * 0.95, k * 1.1);
  else if (q.kind === "gather") {
    light("ring", q.rgb, x, q.y, s * 2 * (1 - out) + 14, s * 2 * (1 - out) + 14, k * 0.8);
    light("orb", q.rgb, x, q.y, 40 + 130 * k, 40 + 130 * k, k * (k > 0.93 ? 0.4 : 0.9));
  } else if (q.kind === "crown") {                 // light thrown up like water
    for (let i = 0; i < 11; i++) {
      const u = i / 5 - 1, tall = s * (1.15 - 0.7 * Math.abs(u)) * (0.7 + 0.5 * hash(q.seed + i)) * Math.sin(Math.min(1, k * 1.25) * Math.PI);
      if (tall > 2) light("streak", q.rgb, x + u * s * (0.35 + 0.6 * out), q.y - tall * 0.42, tall * 1.5, tall * 1.5, a * 0.9, -Math.PI / 2 + u * 0.6);
    }
  } else if (q.kind === "bolt") {
    const flick = Math.sin(q.t * 70) > -0.4 ? a : a * 0.25, clip = q.seed * 10 % 1 < 0.5 ? "fx-lightning" : "fx-lightning-b";
    if (CLIPS[clip]) { drawMove(clip, k * MOVES[clip].f.length, x, q.y + 6, s); return; }
    drawBolt(x, q.y - s, q.y, q.rgb, flick, Math.floor(q.seed + q.t * 14)); light("orb", q.rgb, x, q.y, 230, 90, flick);
  } else if (q.kind === "blessing") {
    const on = Math.min(1, k * 4, a * 3), g = ctx.createLinearGradient(x - s / 2, 0, x + s / 2, 0);
    g.addColorStop(0, `rgba(${q.rgb}, 0)`); g.addColorStop(0.5, `rgba(${q.rgb}, ${0.42 * on})`); g.addColorStop(1, `rgba(${q.rgb}, 0)`);
    ctx.fillStyle = g; ctx.fillRect(x - s / 2, -400, s, VIEW_H + 800);
  }
}
/* In front of the fighters. */
function drawMagic(camX) {
  const G = grand;
  if (!G.marks.length && !G.bits.length) return;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const q of G.marks) if (!q.far) drawMark(q, camX);
  for (const b of G.bits) {
    const x = b.x - camX;
    if (x < -40 || x > VIEW_W + 40) continue;
    const v = Math.hypot(b.vx, b.vy), long = b.size * 2.4 + v * 0.07;
    const c = lightStamp("streak", b.rgb, 640, LIGHTS.streak);
    ctx.globalAlpha = clamp(b.life / b.secs * 1.6, 0, 1);
    ctx.save(); ctx.translate(x, b.y);
    if (v > 60) { ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.drawImage(c, -long, -b.size * 5, long * 2, b.size * 10); }
    else ctx.drawImage(lightStamp("orb", b.rgb, 256, LIGHTS.orb), -b.size * 1.6, -b.size * 1.6, b.size * 3.2, b.size * 3.2);
    ctx.restore();
  }
  ctx.restore();
}
/* Over the picture and under the petals and prana: flash, dark edges, his name. */
function drawCurtain() {
  const G = grand;
  if (!G.e) return;
  const { rgb, name, sub } = GRAND[G.e.kind], low = G.second ? 0.34 : 0.16;
  if (G.mood > 0.02) {
    const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.62, VIEW_W / 2, VIEW_H / 2, VIEW_H * 1.05);
    v.addColorStop(0, `rgba(${rgb}, 0)`); v.addColorStop(1, `rgba(${rgb}, ${low * G.mood * (0.8 + 0.2 * Math.sin(ambientTime * 2.4))})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (G.flash > 0) { ctx.fillStyle = `rgba(255, 250, 236, ${G.flash * (calmEyes ? 0.2 : 0.7)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (G.card <= 0) return;
  const t = CARD - G.card, a = clamp(Math.min(t * 3, G.card * 1.8), 0, 1), bar = 46 * a, y = 262;
  ctx.fillStyle = "rgba(8, 5, 14, 0.92)"; ctx.fillRect(0, 0, VIEW_W, bar); ctx.fillRect(0, VIEW_H - bar, VIEW_W, bar);
  ctx.globalAlpha = a; ctx.textAlign = "center";
  const band = ctx.createLinearGradient(0, y - 66, 0, y + 54);
  band.addColorStop(0, "rgba(8, 5, 14, 0)"); band.addColorStop(0.5, "rgba(8, 5, 14, 0.62)"); band.addColorStop(1, "rgba(8, 5, 14, 0)");
  ctx.fillStyle = band; ctx.fillRect(0, y - 66, VIEW_W, 120);
  ctx.font = `700 58px ${FONT}`; ctx.lineWidth = 8; ctx.lineJoin = "round";
  ctx.shadowColor = `rgba(${rgb}, 0.9)`; ctx.shadowBlur = 26; ctx.fillStyle = "#fffaf0"; ctx.fillText(name, VIEW_W / 2, y + 6); ctx.shadowBlur = 0;
  ctx.font = `italic 21px ${FONT}`; ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(sub, VIEW_W / 2, y + 40);
  const wide = 210 * (1 - (1 - clamp(t * 1.4, 0, 1)) ** 3);
  ctx.fillRect(VIEW_W / 2 - wide, y + 54, wide * 2, 1.5);
  ctx.globalAlpha = 1;
}
/* The camera leans in, about the boss. */
function grandZoom(camX, camY) {
  const G = grand, z = 1 + 0.13 * G.zoom;
  if (z < 1.001) return;
  const x = clamp(G.fx - camX, 0, VIEW_W), y = clamp(G.fy - camY, 0, VIEW_H);
  ctx.transform(z, 0, 0, z, x * (1 - z), y * (1 - z));
}

/* ----------------------------------------------------------------- spells */
/* A pillar shines on the ground where it will come up, and then it does.
   shadow (Rahu) costs a petal; water (Airavata) only throws him high in the air. */
const PILLAR = { half: 34, tall: 330, up: 0.5 };
function pillar(e, x, floor, wait, style) {
  game.projectiles.push({ kind: "pillar", owner: e, style, x, y: floor, r: 0, vx: 0, vy: 0, wait, up: false, hit: false, life: wait + PILLAR.up });
}
function updatePillar(pr, dt) {
  const p = game.player, water = pr.style === "water";
  pr.wait -= dt;
  if (pr.wait > 0) return;
  if (!pr.up) {
    pr.up = true; game.shake = Math.max(game.shake, 6);
    AudioSys.play(water ? "splash" : "whoomp", 1, water ? 0.6 : 0.8, pr.x);
    if (!water) AudioSys.play("boss-blast", 0.5, 1.2, pr.x);
    burst(pr.x, pr.y - 6, 14, water ? "#e8f8ff" : "#6a4fc0", 340, 6, 700);
  }
  if (pr.hit || pr.life < 0.14 || p.dashSafe > 0 || !overlap(p, { x: pr.x - PILLAR.half + 6, y: pr.y - PILLAR.tall, w: PILLAR.half * 2 - 12, h: PILLAR.tall })) return;
  pr.hit = true;
  if (water) { p.vy = -860; p.grounded = false; p.jumpHeld = true; floater(p.x + p.w / 2, p.y - 10, "Whoosh!", "#d8f2ff"); }
  else hurtPlayer(1, pr.x);
}
if (typeof SHOT_ART !== "undefined") SHOT_ART.pillar = (pr, x) => {
  const water = pr.style === "water", rgb = water ? "150, 220, 255" : "150, 110, 255", t = ambientTime;
  ctx.save();
  if (!pr.up) {                                    // the warning: a lotus on the ground, closing
    const k = clamp(1 - pr.wait / 0.9, 0, 1);
    ctx.globalCompositeOperation = "lighter";
    light("mandala", rgb, x, pr.y - 2, 150 - 40 * k, 34 - 8 * k, 0.5 + 0.5 * k, t * 2);
    light("orb", rgb, x, pr.y - 4, 150, 50, 0.4 + 0.6 * k);
    light("streak", rgb, x, pr.y - 60 * k, 180 * k, 180 * k, k * 0.7, Math.PI / 2);
  } else {
    const k = 1 - pr.life / PILLAR.up, tall = PILLAR.tall * Math.min(1, k * 5), w = PILLAR.half * 2 * (k > 0.7 ? (1 - k) / 0.3 : 1);
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    if (water) { g.addColorStop(0, "rgba(90, 180, 230, 0.55)"); g.addColorStop(0.5, "rgba(240, 252, 255, 0.95)"); g.addColorStop(1, "rgba(90, 180, 230, 0.55)"); }
    else { g.addColorStop(0, "rgba(150, 100, 255, 0.85)"); g.addColorStop(0.28, "rgba(24, 12, 54, 0.96)"); g.addColorStop(0.72, "rgba(24, 12, 54, 0.96)"); g.addColorStop(1, "rgba(150, 100, 255, 0.85)"); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * 0.75, pr.y + 3);
    const edge = (side, i) => x + side * (w / 2 + Math.sin(t * 24 + i * 1.3 + side) * 5);
    for (let i = 0; i <= 8; i++) ctx.lineTo(edge(-1, i), pr.y - tall * (0.06 + i / 8 * 0.94));
    ctx.quadraticCurveTo(x, pr.y - tall - (water ? 46 : 80), edge(1, 8), pr.y - tall);
    for (let i = 8; i >= 0; i--) ctx.lineTo(edge(1, i), pr.y - tall * (0.06 + i / 8 * 0.94));
    ctx.lineTo(x + w * 0.75, pr.y + 3); ctx.closePath(); ctx.fill();
    if (!water && CLIPS["fx-shadow"]) {            // smoke with stars in it
      ctx.save(); ctx.translate(x, pr.y + 6); ctx.scale(0.62 * w / PILLAR.half / 2, 1); drawMove("fx-shadow", t * 20 + pr.x, 0, 0, tall * 1.3); ctx.restore();
    }
    ctx.globalCompositeOperation = "lighter";
    light("orb", rgb, x, pr.y - tall / 2, w * 4, tall * 1.3, 0.55); light("orb", rgb, x, pr.y, 260, 80, 0.9);
  }
  ctx.restore();
};
