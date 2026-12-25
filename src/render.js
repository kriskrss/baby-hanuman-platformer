"use strict";
/* Everything that is drawn.

   Art direction: a painted storybook jungle in daylight. Depth comes from haze
   (far = pale and soft, near = saturated and outlined), so Hanuman's dark
   outline and warm gold always read on top. The sky changes as he travels:
   dawn hills, lotus lake, banyan shade, golden temples. */

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const TAU = Math.PI * 2;

/* Draw at the screen's real resolution; the game itself stays 960 x 540. */
let viewScale = 1, maxPixels = 1920;
function fitCanvas() {
  const css = canvas.clientWidth || VIEW_W;
  const want = Math.min(css * (window.devicePixelRatio || 1), maxPixels);
  viewScale = Math.max(1, want / VIEW_W);
  canvas.width = Math.round(VIEW_W * viewScale);
  canvas.height = Math.round(VIEW_H * viewScale);
}
window.addEventListener("resize", fitCanvas);
fitCanvas();
/* Slow device? Step the resolution down rather than drop frames. */
let slowTime = 0, frames = 0;
function adaptQuality(ms) {
  if (ms > 200) return;                            // a hidden tab, not a slow one
  slowTime += ms;
  if (++frames < 120) return;
  if (slowTime / frames > 24 && maxPixels > VIEW_W) { maxPixels = Math.max(VIEW_W, maxPixels * 0.75); fitCanvas(); }
  slowTime = frames = 0;
}

/* ------------------------------------------------------------------ assets */
const SPRITES = {};
const SPRITE_NAMES = [
  "hanuman-idle", "hanuman-run-body", "hanuman-jump", "hanuman-fall", "hanuman-attack", "hanuman-whirl", "gada", "hanuman-meditate",
  "hanuman-hurt", "cobra", "bee", "langur", "lotus", "shrine", "mango", "temple-door",
  "ground", "slab", "slab-cracked", "branch", "banyan", "bamboo", "palm", "pillar",
  "banana", "boulder", "wall-block", "sign", "fern", "flowers", "thorns",
];
/* The current level's zones: sky painting, haze colour, trees behind the path. */
const zoneAt = x => game.level.zones.findIndex(z => x < z.to);
function loadArt(name, folder = "sprites") {
  if (SPRITES[name]) return;
  SPRITES[name] = new Image();
  SPRITES[name].src = `assets/${folder}/${name}.webp`;
}
for (const name of SPRITE_NAMES) loadArt(name);
/* Later worlds bring their own art; it is fetched when one of their levels opens. */
let artFor = null;
function loadLevelArt() {
  if (artFor === game.level) return;
  artFor = game.level;
  for (const z of game.level.zones) loadArt(z.sky, "backgrounds");
  for (const name of LEVELS[game.index].world.art || []) loadArt(name);
}
const ready = img => img && img.complete && img.naturalWidth > 0;

/* A copy of a sprite washed toward one colour (haze, silhouettes). Cached. */
const washed = new Map();
function wash(name, color, amount) {
  const key = name + color + amount;
  if (washed.has(key)) return washed.get(key);
  const img = SPRITES[name];
  if (!ready(img)) return null;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = amount;
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  washed.set(key, c);
  return c;
}

/* ----------------------------------------------------------------- helpers */
function drawSprite(name, cx, bottomY, height, flip = false, alpha = 1) {
  const img = SPRITES[name];
  if (!ready(img)) return;
  const w = height * img.naturalWidth / img.naturalHeight;
  ctx.save();
  ctx.globalAlpha *= alpha;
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
function glow(x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${a})`);
  g.addColorStop(0.5, `rgba(${rgb}, ${a * 0.32})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const FONT = 'Georgia, "Times New Roman", serif';

/* ---------------------------------------------------------- drifting petals */
const petals = Array.from({ length: 26 }, (_, i) => ({
  x: hash(i) * VIEW_W, y: hash(i + 50) * VIEW_H, s: 2.4 + hash(i + 90) * 3,
  v: 14 + hash(i + 20) * 22, p: hash(i + 70) * TAU,
}));
let ambientTime = 0;
function ambient(dt) {
  ambientTime += dt;
  for (const q of petals) {
    q.x -= q.v * dt; q.y += q.v * 0.5 * dt;
    if (q.y > VIEW_H + 10) q.y = -10;
  }
}
function drawPetals(camX) {
  const sky = game.level.zones[zoneAt(camX + VIEW_W / 2)].sky;
  const glowing = ["jungle-dawn", "banyan-dusk", "sunken-hall", "stars", "breath", "lamps", "moon"].includes(sky);
  petals.forEach((q, i) => {
    const x = ((q.x - camX * 0.8) % (VIEW_W + 20) + VIEW_W + 20) % (VIEW_W + 20) - 10;
    const y = q.y + Math.sin(ambientTime * 1.4 + q.p) * 8;
    if (glowing) {                                 // fireflies in the shade
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(ambientTime * 1.6 + q.p));
      glow(x, y, 9, "255, 226, 130", 0.8 * tw);
      return;
    }
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ambientTime * 0.8 + q.p);
    ctx.fillStyle = i % 3 ? "rgba(255, 190, 200, 0.8)" : "rgba(255, 176, 70, 0.85)";
    ctx.beginPath(); ctx.ellipse(0, 0, q.s, q.s * 0.5, 0, 0, TAU); ctx.fill();
    ctx.restore();
  });
}

/* -------------------------------------------------------------- background */
function drawSky(zone, camX, camY, alpha) {
  const ZONES = game.level.zones;
  const img = SPRITES[ZONES[zone].sky];
  if (!ready(img) || alpha <= 0) return;
  const from = zone ? ZONES[zone - 1].to : 0, to = Math.min(ZONES[zone].to, game.level.width);
  const t = clamp((camX + VIEW_W / 2 - from + 200) / (to - from + 400), 0, 1);
  const w = VIEW_W * 1.3, h = w * img.naturalHeight / img.naturalWidth;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, -(w - VIEW_W) * t, -(h - VIEW_H) * (game.level.vertical ? camY / game.level.top * -0.8 + 0.9 : 0.42), w, h);
  ctx.globalAlpha = 1;
}
/* Haze colours to blend at this point of the journey: [[colour, share], ...] */
function hazeMix(mid) {
  const ZONES = game.level.zones, FADE = 260, z = zoneAt(mid), up = ZONES[z].to - mid, down = z ? mid - ZONES[z - 1].to : 1e9;
  if (up < FADE) return [[ZONES[z].haze, 1], [ZONES[z + 1].haze, 0.5 - up / FADE / 2]];
  if (down < FADE) return [[ZONES[z].haze, 1], [ZONES[z - 1].haze, 0.5 - down / FADE / 2]];
  return [[ZONES[z].haze, 1]];
}
/* One row of trees: species from the zone where the tree is met, haze from the sky. */
function drawTrees(camX, par, spacing, size, base, haze, seed, mix) {
  const off = camX * par, ZONES = game.level.zones;
  for (let i = Math.floor((off - 420) / spacing); i * spacing < off + VIEW_W + 420; i++) {
    const wx = i * spacing + hash(i + seed) * spacing * 0.5;
    const z = ZONES[Math.max(0, zoneAt((wx - VIEW_W / 2) / par + VIEW_W / 2))];
    if (!z.trees.length) continue;
    const name = z.trees[Math.floor(hash(i * 3 + seed) * z.trees.length)];
    const c = wash(name, mix[0][0], haze);
    if (!c) continue;
    const h = size * (0.85 + hash(i + seed * 2) * 0.3) * (name === "banyan" ? 1.12 : name === "banana" ? 0.75 : 1);
    const w = h * c.width / c.height;
    ctx.save();
    ctx.translate(wx - off, base);
    if (hash(i + 7 * seed) > 0.5) ctx.scale(-1, 1);
    if (name !== "pillar") ctx.transform(1, 0, Math.sin(ambientTime * 0.7 + i) * 0.012, 1, 0, 0);
    for (const [color, share] of mix) {
      ctx.globalAlpha = share;
      ctx.drawImage(wash(name, color, haze), -w / 2, -h, w, h);
    }
    ctx.restore();
  }
}
function drawBackground(camX, camY) {
  const ZONES = game.level.zones;
  const mid = camX + VIEW_W / 2, FADE = 260;
  const z = zoneAt(mid);
  drawSky(z, camX, camY, 1);
  const mix = hazeMix(mid);
  const toNext = ZONES[z].to - mid;
  if (toNext < FADE) drawSky(z + 1, camX, camY, 0.5 - toNext / FADE / 2);
  if (z > 0 && mid - ZONES[z - 1].to < FADE) {
    drawSky(z - 1, camX, camY, 0.5 - (mid - ZONES[z - 1].to) / FADE / 2);
  }
  if (game.level.vertical) return drawBoughs(camX, camY);
  drawTrees(camX, 0.28, 330, 330, 520, 0.62, 3, mix);
  for (const [c, a] of mix) mist(c, 300, 0.55 * a);
  drawTrees(camX, 0.52, 520, 470, 560, 0.34, 11, mix);
  for (const [c, a] of mix) mist(c, 360, 0.7 * a);
  // slow shafts of morning light
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  for (let i = 0; i < 4; i++) {
    const x = ((i * 330 - camX * 0.2) % 1320 + 1320) % 1320 - 160;
    const a = 0.28 + 0.14 * Math.sin(ambientTime * 0.5 + i * 2);
    const g = ctx.createLinearGradient(0, 0, 0, 460);
    g.addColorStop(0, `rgba(255, 240, 190, ${a})`); g.addColorStop(1, "rgba(255, 240, 190, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x + 150, 0); ctx.lineTo(x + 240, 0);
    ctx.lineTo(x + 70, 470); ctx.lineTo(x - 80, 470); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
/* Climbing: great hazy boughs slide past at two depths. */
function drawBoughs(camX, camY) {
  const haze = game.level.zones[0].haze;
  for (const [par, gap, w, wash_] of [[0.3, 260, 620, 0.62], [0.55, 360, 900, 0.36]]) {
    const c = wash("branch", haze, wash_);
    if (!c) return;
    if (!c.faded) {                                // let the inner end melt into the mist
      const g = c.getContext("2d"), f = g.createLinearGradient(c.width * 0.35, 0, c.width * 0.92, 0);
      f.addColorStop(0, "rgba(0, 0, 0, 0)"); f.addColorStop(1, "rgba(0, 0, 0, 1)");
      g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1;
      g.fillStyle = f; g.fillRect(0, 0, c.width, c.height);
      c.faded = true;
    }
    const off = camY * par, h = w * c.height / c.width;
    for (let i = Math.floor((off - 400) / gap); i * gap < off + VIEW_H + 200; i++) {
      const left = i % 2 === 0;
      ctx.save();
      ctx.translate((left ? 60 : VIEW_W - 60) - camX * par * 0.5 + (hash(i) - 0.5) * 120, i * gap - off);
      ctx.rotate(left ? -0.16 : 0.16);
      if (!left) ctx.scale(-1, 1);
      ctx.drawImage(c, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }
}
function mist(hex, top, a) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const m = ctx.createLinearGradient(0, top, 0, VIEW_H);
  m.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
  m.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${a})`);
  ctx.fillStyle = m;
  ctx.fillRect(0, top, VIEW_W, VIEW_H - top);
}

/* ----------------------------------------------------------------- terrain */
const GROUND_TOP = 43, GROUND_SCALE = 0.95;      // grass line in the ground strip
function drawGround(plat, camX) {
  const x = plat.x - camX, y = plat.y;
  const img = SPRITES.ground;
  const grounds = game.level.platforms.filter(q => q.type === "ground");
  const openL = !grounds.some(q => q !== plat && Math.abs(q.x + q.w - plat.x) < 2 && q.y <= y);
  const openR = !grounds.some(q => q !== plat && Math.abs(plat.x + plat.w - q.x) < 2 && q.y <= y);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y - 60, plat.w, 700); ctx.clip();
  ctx.fillStyle = "#2b1d14";
  ctx.fillRect(x, y + 20, plat.w, VIEW_H);
  if (ready(img)) {
    const tw = img.naturalWidth * GROUND_SCALE, th = img.naturalHeight * GROUND_SCALE;
    for (let tx = Math.floor(Math.max(plat.x, camX) / tw) * tw; tx < Math.min(plat.x + plat.w, camX + VIEW_W); tx += tw) {
      ctx.drawImage(img, tx - camX, y - GROUND_TOP * GROUND_SCALE, tw + 0.6, th);
    }
  }
  const shade = ctx.createLinearGradient(0, y + 24, 0, VIEW_H);
  shade.addColorStop(0, "rgba(24, 14, 14, 0)"); shade.addColorStop(1, "rgba(24, 14, 14, 0.5)");
  ctx.fillStyle = shade; ctx.fillRect(x, y + 24, plat.w, VIEW_H);
  for (const [open, ex, dir] of [[openL, x, 1], [openR, x + plat.w, -1]]) {
    if (!open) continue;
    const g = ctx.createLinearGradient(ex, 0, ex + dir * 34, 0);
    g.addColorStop(0, "rgba(20, 12, 12, 0.75)"); g.addColorStop(1, "rgba(20, 12, 12, 0)");
    ctx.fillStyle = g; ctx.fillRect(Math.min(ex, ex + dir * 34), y + 9, 34, VIEW_H);
  }
  ctx.restore();
  if (openL) drawSprite("fern", x + 12, y + 26, 46);
  if (openR) drawSprite("fern", x + plat.w - 12, y + 26, 46, true);
}
/* Flowers, ferns and broken pillars standing behind the path. */
function drawDecor(camX) {
  if (game.level.open) return;
  for (const plat of game.level.platforms) {
    if (plat.type !== "ground") continue;
    for (let wx = Math.ceil((plat.x + 70) / 170) * 170; wx < plat.x + plat.w - 60; wx += 170) {
      const x = wx + (hash(wx) - 0.5) * 90 - camX;
      if (x < -160 || x > VIEW_W + 160) continue;
      if (game.level.hazards.some(h => wx > h.x - 90 && wx < h.x + h.w + 90)) continue;
      const k = hash(wx * 1.7);
      if (k < 0.42) drawSprite("flowers", x, plat.y + 6, 40 + k * 40, k < 0.2);
      else if (k < 0.74) drawSprite("fern", x, plat.y + 14, 52 + k * 20, k < 0.6);
      else if (k < 0.86 && !game.level.dark) drawSprite("banana", x, plat.y + 6, 150, k < 0.8);
      else if (game.level.zones[zoneAt(wx)].trees.includes("pillar")) drawSprite("pillar", x, plat.y + 8, 170, k < 0.93);
    }
  }
}
const SLABS = { stone: ["slab", 14], crumble: ["slab-cracked", 10], branch: ["branch", 24], mover: ["slab", 14] };
function drawPlatform(plat, camX) {
  const x = plat.x - camX, y = plat.y;
  if (x + plat.w < -80 || x > VIEW_W + 80) return;
  if (plat.beam) return drawBeam(plat, x);
  if (plat.type === "glaze") return drawGlaze(plat, x);
  if (plat.door) return drawLampDoor(plat, x);
  if (plat.type === "ground") return game.level.skin.ground ? drawSkinGround(plat, camX) : drawGround(plat, camX);
  if (plat.fog) return drawFog(plat, x);
  if (plat.type === "wall") {
    if (plat.broken) {
      for (let i = 0; i < 4; i++) {
        drawSprite(LEVELS[game.index].world.rock || "boulder", x - 14 + i * 28, y + plat.h + 5, 20 + hash(i) * 14, i % 2 === 0);
      }
      return;
    }
    const bw = plat.w + 22, bh = bw * 323 / 197, step = bh * 0.8;
    glow(x + plat.w / 2, y + plat.h - 90, 130, "255, 176, 70", 0.3 + 0.1 * Math.sin(ambientTime * 3));
    const tint = LEVELS[game.index].world.tint, block = tint ? wash("wall-block", tint, 0.42) : SPRITES["wall-block"];
    if (!block || !(block.naturalWidth || block.width)) return;
    for (let by = y + plat.h + 8; by > y; by -= step) ctx.drawImage(block, x + plat.w / 2 - bw / 2, by - bh, bw, bh);
    return;
  }
  if (drawSpecial(plat, x, y)) return;
  if (plat.type === "bud") return drawBud(x + plat.w / 2, y, plat);
  if (plat.type === "lotus") {
    drawSprite("lotus", x + plat.w / 2, y + 44, 100);
    return;
  }
  if (plat.state === "gone") return;
  const [name, top, x0 = 0, x1 = 1] = (plat.plank && ["bridge", 28]) || game.level.skin[plat.type] || SLABS[plat.type], img = SPRITES[name];
  if (!ready(img)) return;
  if (plat.type === "mover") glow(x + plat.w / 2, y + 30, 80, "255, 214, 120", 0.45);
  const w = (plat.w + 18) / (x1 - x0), s = w / img.naturalWidth;
  const jx = plat.state === "shaking" ? (Math.random() - 0.5) * 4 : 0;
  const h = img.naturalHeight * s;
  ctx.save();
  if (game.level.fade && plat.state === "shaking") ctx.globalAlpha = clamp(plat.timer / 0.8, 0.08, 1);
  if (name === "branch" && !plat.plank) {          // round off the sawn ends
    roundRect(x - 9, y - 1, w, 400, 13);
    ctx.rect(x + 8, y - 40, w - 34, 60); ctx.clip();
  }
  ctx.drawImage(img, x - 9 - x0 * w + jx, y - top * s, w, h);
  ctx.restore();
  if (name === "branch") {
    drawSprite("fern", x - 2, y + 30, 34); drawSprite("fern", x + plat.w + 2, y + 30, 34, true);
  }
}

/* A closed lotus bud on its pad: the spring. */
function drawBud(x, y, plat) {
  const q = Math.sin(plat.squash * 9) * plat.squash * 0.35, breathe = Math.sin(ambientTime * 3 + plat.x) * 0.03;
  ctx.lineWidth = 2; ctx.lineJoin = "round";
  ctx.fillStyle = "#2f8a5c"; ctx.strokeStyle = "#143d2c";
  ctx.beginPath(); ctx.ellipse(x, y + 40, 56, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#57b27a";
  ctx.beginPath(); ctx.ellipse(x - 6, y + 37, 40, 6, 0, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(x, y + 40); ctx.scale(1 - q + breathe, 1 + q - breathe);
  for (const [a, c] of [[-0.62, "#d9688f"], [0.62, "#d9688f"], [-0.32, "#ee8bab"], [0.32, "#ee8bab"], [0, "#ffb3c8"]]) {
    ctx.save(); ctx.rotate(a);
    ctx.fillStyle = c; ctx.strokeStyle = "#7a2448";
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-24, -24, 0, -44); ctx.quadraticCurveTo(24, -24, 0, 0);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
/* Vayu's updraft: rising streaks and leaves. */
function drawDraft(d, camX) {
  const x = d.x - camX;
  if (x + d.w < -20 || x > VIEW_W + 20) return;
  const g = ctx.createLinearGradient(x, 0, x + d.w, 0);
  g.addColorStop(0, "rgba(225, 250, 255, 0)"); g.addColorStop(0.5, "rgba(225, 250, 255, 0.22)"); g.addColorStop(1, "rgba(225, 250, 255, 0)");
  ctx.fillStyle = g; ctx.fillRect(x, d.y, d.w, d.h);
  ctx.lineCap = "round"; ctx.lineWidth = 2.5;
  for (let i = 0; i < d.h / 34; i++) {
    const t = (hash(i) + ambientTime * (0.35 + hash(i + 9) * 0.3) * 420 / d.h) % 1;
    const sx = x + 12 + hash(i + 31) * (d.w - 24), sy = d.y + d.h * (1 - t), a = Math.sin(t * Math.PI);
    ctx.strokeStyle = `rgba(240, 253, 255, ${0.75 * a})`;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + 7 * Math.sin(ambientTime * 3 + i), sy - 20, sx, sy - 42); ctx.stroke();
    if (i % 3 === 0) {
      ctx.save(); ctx.translate(sx + 12 * Math.sin(ambientTime * 2 + i), sy); ctx.rotate(ambientTime * 3 + i);
      ctx.fillStyle = `rgba(150, 205, 90, ${a})`;
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
}
function drawLamp(m, camX) {
  if (LEVELS[game.index].world.art && ready(SPRITES.lampstand)) return drawLampstand(m, m.x - camX);
  const x = m.x - camX;
  ctx.fillStyle = "#b8642c"; ctx.strokeStyle = "#3d1a0a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 15, m.y - 12); ctx.quadraticCurveTo(x, m.y + 6, x + 15, m.y - 12); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (m.lit) { glow(x, m.y - 20, 70, "255, 190, 80", 0.7); drawFlame(x, m.y - 11, 0.9); }
}
/* Darkness with holes of light cut into it. */
const nightCanvas = document.createElement("canvas");
function drawDark(camX, camY, k0 = 1) {
  const L = game.level, p = game.player, k = 0.5, g = nightCanvas.getContext("2d");
  nightCanvas.width = VIEW_W * k; nightCanvas.height = VIEW_H * k;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = `rgba(6, 14, 24, ${0.84 * k0})`; g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.globalCompositeOperation = "destination-out";
  const hole = (wx, wy, r, a = 1) => {
    const x = wx - camX, y = wy - camY;
    if (x < -r || x > VIEW_W + r) return;
    const q = g.createRadialGradient(x, y, r * 0.15, x, y, r);
    q.addColorStop(0, `rgba(0, 0, 0, ${a})`); q.addColorStop(0.55, `rgba(0, 0, 0, ${a * 0.6})`); q.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const flick = 1 + Math.sin(ambientTime * 9) * 0.02;
  hole(p.x + p.w / 2, p.y + 10, 230);
  for (const m of L.lamps) hole(m.x, m.y - (L.chance !== undefined && LEVELS[game.index].name === "The House of Lamps" ? 90 : 24), (m.lit ? 210 : 46) * flick, m.lit ? 1 : 0.5);
  for (const c of L.checkpoints) hole(c.x, c.y - 60, (c.lit ? 260 : 90) * flick, c.lit ? 1 : 0.6);
  for (const m of L.mangoes) if (!m.taken) hole(m.x, m.y, 64, 0.8);
  for (const w of L.walls) if (!w.broken) hole(w.x + w.w / 2, w.y + w.h - 110, 170, 0.75);
  for (const pr of game.projectiles) hole(pr.x, pr.y, 80, 0.9);
  for (const b of L.bowls) hole(b.x, b.y - 70, b.empty > 0 ? 70 : 190, 0.9);
  for (const s of L.sleepers) hole(s.x, s.y - 40, s.awake ? 200 : 100, 0.85);
  for (const f of L.platforms) if (f.type === "mover" || f.type === "bud") hole(f.x + f.w / 2, f.y + 10, 100, 0.7);
  for (const e of L.enemies) if (!e.dead && e.kind !== "bee") hole(e.x + e.w / 2 + e.facing * 8, e.y + 4, 46, 0.7);
  if (L.boss) hole(L.boss.x + L.boss.w / 2, L.boss.y + L.boss.h / 2, 260, 0.9);
  hole(L.goal.x, L.goal.y - 110, 240, 0.95);
  g.globalCompositeOperation = "source-over";
  ctx.drawImage(nightCanvas, 0, 0, VIEW_W, VIEW_H);
}

function drawHazard(hz, camX) {
  const x = hz.x - camX;
  if (x + hz.w < -60 || x > VIEW_W + 60) return;
  if (hz.kind === "water") {
    const g = ctx.createLinearGradient(0, hz.y, 0, VIEW_H);
    g.addColorStop(0, "rgba(72, 178, 178, 0.88)"); g.addColorStop(1, "rgba(18, 88, 108, 0.97)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, VIEW_H + 10);
    for (let wx = 0; wx <= hz.w; wx += 12) ctx.lineTo(x + wx, hz.y + Math.sin(ambientTime * 2.2 + (hz.x + wx) * 0.045) * 3);
    ctx.lineTo(x + hz.w, VIEW_H + 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(235, 255, 248, 0.9)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let wx = 0; wx <= hz.w; wx += 12) ctx.lineTo(x + wx, hz.y + Math.sin(ambientTime * 2.2 + (hz.x + wx) * 0.045) * 3);
    ctx.stroke();
    ctx.lineCap = "round"; ctx.lineWidth = 1.6;
    for (let i = 0; i < hz.w / 44; i++) {          // glints
      const gx = x + 20 + i * 44 + Math.sin(ambientTime * 0.7 + i) * 12, gy = hz.y + 12 + (i * 17) % 26;
      ctx.strokeStyle = `rgba(230, 255, 246, ${0.22 + 0.2 * Math.sin(ambientTime * 1.8 + i * 1.9)})`;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 12 + (i % 3) * 7, gy); ctx.stroke();
    }
    drawSprite("lotus", x + 70, hz.y + 26, 44, false);
    drawSprite("lotus", x + hz.w - 80, hz.y + 28, 50, true);
    return;
  }
  const floor = hz.y > 495 ? VIEW_H + 6 : 500;     // open pit, or a bed on the ground
  const back = wash("thorns", "#2c1a24", 0.55), img = SPRITES.thorns;
  if (!back) return;
  if (floor > VIEW_H) {
    const g = ctx.createLinearGradient(0, hz.y - 34, 0, VIEW_H);
    g.addColorStop(0, "rgba(38, 20, 26, 0)"); g.addColorStop(0.6, "rgba(38, 20, 26, 0.9)");
    ctx.fillStyle = g; ctx.fillRect(x, hz.y - 34, hz.w, VIEW_H);
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 8, 0, hz.w + 16, VIEW_H); ctx.clip();
  for (let i = -1; i * 150 < hz.w; i++) ctx.drawImage(back, x + i * 150 + 60, floor - 76, 218, 68);
  for (let i = -1; i * 170 < hz.w; i++) ctx.drawImage(img, x + i * 170 + 20, floor - 62, 206, 64);
  ctx.restore();
}

function drawVine(v, camX) {
  const ax = v.ax - camX;
  if (ax < -420 || ax > VIEW_W + 420) return;
  const ex = ax + Math.sin(v.angle) * v.len, ey = v.ay + Math.cos(v.angle) * v.len;
  const path = () => {
    ctx.beginPath(); ctx.moveTo(ax, v.ay - 70); ctx.lineTo(ax, v.ay);
    ctx.quadraticCurveTo(ax + Math.sin(v.angle) * v.len * 0.45, v.ay + Math.cos(v.angle) * v.len * 0.5, ex, ey);
  };
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [c, w] of [["#2a1c12", 10], ["#6d5433", 6.5], ["#a98a55", 2]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; path(); ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const f = 0.06 + i * 0.105, side = i % 2 ? 1 : -1;
    const lx = ax + Math.sin(v.angle) * v.len * f, ly = v.ay + Math.cos(v.angle) * v.len * f;
    ctx.save();
    ctx.translate(lx, ly); ctx.rotate(side * (0.9 + Math.sin(ambientTime * 1.5 + i) * 0.1) + (side < 0 ? Math.PI : 0));
    ctx.fillStyle = i % 3 ? "#5d9a45" : "#86b84f"; ctx.strokeStyle = "#21351d"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -11, 27, 0); ctx.quadraticCurveTo(12, 9, 0, 0);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  const near = game.player && !game.player.swinging && Math.abs(game.player.x - v.ax) < 420;
  if (near) glow(ex, ey - 14, 40, "255, 226, 140", 0.35 + 0.15 * Math.sin(ambientTime * 4));
}

/* ----------------------------------------------------------------- enemies */
function drawEnemy(e, camX) {
  const cx = e.x + e.w / 2 - camX, feet = e.y + e.h;
  if ((e.dead && !e.fling) || cx < -180 || cx > VIEW_W + 180) return;
  if (e.boss && BOSSES[e.kind].draw) return BOSSES[e.kind].draw(e, cx, feet);
  let name = e.kind, h = 104, flip = e.facing < 0, sx = 1, sy = 1, rot = 0, y = feet + 4;
  if (e.kind === "bee") {
    h = 54; flip = e.facing > 0;                   // painted facing left
    const wob = Math.sin(ambientTime * 26 + e.homeX);
    sy = 1 + wob * 0.04; y = feet + 8 + Math.sin(ambientTime * 5 + e.homeX) * 3;
    rot = clamp(e.vx * 0.0012, -0.25, 0.25);
  } else if (e.kind === "langur") {
    const wind = clamp(1 - e.timer / 0.5, 0, 1);
    sy = 1 + Math.sin(ambientTime * 2 + e.homeX) * 0.012 - wind * 0.09; sx = 2 - sy;
  } else if (FOE_ART[e.kind]) {
    ({ name, h, flip, sx, sy, rot, y } = FOE_ART[e.kind](e, feet));
  } else {                                         // the elder
    name = "langur"; h = 172; y = feet + 6;
    sy = 1 + Math.sin(ambientTime * 1.6) * 0.012;
    if (e.state === "crouch") sy = 0.82 + Math.random() * 0.02;
    else if (e.state === "aim") { sy = 1.05; rot = -e.facing * 0.1; }
    else if (e.state === "leap") { sy = 1.08; rot = clamp(e.vx * 0.0004, -0.25, 0.25); }
    else if (e.bowed) { sy = 0.86; rot = e.facing * 0.2; }
    sx = 2 - sy;
  }
  if (e.flash > 0) { sx *= 1 + e.flash * 1.9; sy *= 1 - e.flash * 1.7; }   // squashed by the blow
  if (e.fling) {
    const f = e.fling, k = Math.max(0, 1 - f.t / 1.4);
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 3);
    ctx.translate(cx, e.y + e.h / 2); ctx.rotate(f.dir * f.t * 13); ctx.scale(sx, sy);
    drawSprite(name, 0, h / 2, h, flip);
    ctx.restore();
    return;
  }
  if (!FLIERS.has(e.kind)) {
    const ground = e.kind === "elder" || e.mode === "leap" ? e.homeY + e.h : feet;
    ctx.fillStyle = "rgba(20, 22, 20, 0.3)";
    ctx.beginPath(); ctx.ellipse(cx, ground + 3, h * 0.36, 6, 0, 0, TAU); ctx.fill();
  }
  ctx.save();
  ctx.translate(cx, y); ctx.rotate(rot); ctx.scale(sx, sy);
  drawSprite(name, 0, 0, h, flip);
  if (e.flash > 0) {
    const c = wash(name, "#fff3d6", 0.8);
    if (c) { if (flip) ctx.scale(-1, 1); const w = h * c.width / c.height; ctx.drawImage(c, -w / 2, -h, w, h); }
  }
  ctx.restore();
  if (e.kind === "elder") {                        // marigold garland of office
    if (e.state !== "leap" && !e.bowed) {
      for (let i = 0; i < 7; i++) {
        const t = i / 6 - 0.5;
        ctx.fillStyle = i % 2 ? "#ffb02e" : "#f5821f"; ctx.strokeStyle = "#7a3208"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx + t * 56 + e.facing * 10, y - h * sy * 0.62 + 17 * (1 - 4 * t * t), 5.2, 0, TAU);
        ctx.fill(); ctx.stroke();
      }
    }
    return;
  }
  drawMood(e, cx);
  if (e.hp < e.maxHp) {
    ctx.fillStyle = "rgba(24, 16, 14, 0.7)"; roundRect(cx - 25, feet - h - 12, 50, 8, 4); ctx.fill();
    ctx.fillStyle = "#ffb43c"; roundRect(cx - 23, feet - h - 10, 46 * e.hp / e.maxHp, 4, 2); ctx.fill();
  }
}

/* A painted starburst where the gada lands. */
function drawImpact(m, camX) {
  const grow = 1 - m.life ** 3, R = (m.big ? 74 : 50) * (0.72 + 0.5 * grow), points = m.big ? 11 : 8;
  ctx.save();
  ctx.translate(m.x - camX, m.y); ctx.rotate(m.turn * TAU);
  ctx.globalAlpha = Math.min(1, m.life * 1.8);
  for (const [color, size] of [["#8a2f0c", 1.12], ["#ffb02e", 1], ["#fff6d8", 0.62]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = i / points * Math.PI, r = R * size * (i % 2 ? 0.42 + grow * 0.2 : 0.82 + 0.18 * Math.sin(i * 2.7 + m.turn * 9));
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/* ----------------------------------------------------------------- hanuman */
/* Painted poses: [feet-centre x, ground y] in sprite pixels. */
const HERO_SCALE = 0.176;
const POSES = {
  "hanuman-idle": [264, 531], "hanuman-run-body": [226, 452], "hanuman-jump": [235, 470],
  "hanuman-fall": [240, 452], "hanuman-attack": [196, 542], "hanuman-whirl": [196, 542], "hanuman-meditate": [225, 440], "hanuman-hurt": [200, 393],
};
/* The run is the painted body over two drawn legs with proper foot plants. */
function drawLeg(hipX, hipY, phase, far) {
  const f = ((phase % 1) + 1) % 1, STANCE = 0.42;
  let fx, fy, toe;
  if (f < STANCE) {
    const t = f / STANCE;
    fx = 66 - 138 * t; fy = 438 - Math.max(0, t - 0.7) * 50; toe = Math.max(0, t - 0.6) * 1.7 - (t < 0.15 ? 0.3 : 0);
  } else {
    const t = (f - STANCE) / (1 - STANCE), e = t * t * (3 - 2 * t);
    fx = -72 + 138 * e; fy = 423 - Math.sin(t * Math.PI) * 44 + t * 12; toe = 0.7 * (1 - t) - 0.35 * t;
  }
  fx += hipX - 4;
  const L = 47;
  let dx = fx - hipX, dy = fy - hipY, d = Math.hypot(dx, dy);
  if (d > L * 1.98) { dx *= L * 1.98 / d; dy *= L * 1.98 / d; d = L * 1.98; }
  const a = Math.atan2(dy, dx) - Math.acos(clamp(d / (2 * L), -1, 1));
  const kx = hipX + Math.cos(a) * L, ky = hipY + Math.sin(a) * L;
  const ax = hipX + dx, ay = hipY + dy;
  const skin = far ? "#c9781f" : "#eda03a", ink = "#3a1906";
  const limb = (color, grow) => {
    ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = 46 + grow; ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.lineWidth = 34 + grow; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.save();
    ctx.translate(ax, ay); ctx.rotate(toe);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(13, 3, 30 + grow / 2, 13 + grow / 2, 0, 0, TAU); ctx.fill();
    ctx.restore();
  };
  limb(ink, 8); limb(skin, 0);
  if (!far) {                                      // rim light down the shin
    ctx.strokeStyle = "rgba(255, 214, 120, 0.75)"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(kx + 9, ky); ctx.lineTo(ax + 8, ay - 8); ctx.stroke();
  }
}

function drawPlayer(camX) {
  const p = game.player;
  if (!p || game.state === "dead" || game.state === "title") return;
  const cx = p.x + p.w / 2 - camX, feet = p.y + p.h;

  // shadow falls on whatever is below him
  let floor = null;
  for (const f of solidPlatforms()) {
    if (p.x + p.w > f.x && p.x < f.x + f.w && f.y >= feet - 6 && (floor === null || f.y < floor)) floor = f.y;
  }
  if (floor !== null) {
    const far = clamp(1 - (floor - feet) / 260, 0.15, 1);
    ctx.fillStyle = `rgba(20, 16, 12, ${0.36 * far})`;
    ctx.beginPath(); ctx.ellipse(cx, floor + 3, 30 * far, 6 * far, 0, 0, TAU); ctx.fill();
  }
  glow(cx, p.y + 14, 84, "255, 214, 120", 0.34);
  drawPowers(p, cx, feet);

  const running = p.grounded && Math.abs(p.vx) > 40 && p.healTimer <= 0;
  const cycle = p.runPhase / 12;
  let pose = "hanuman-idle", lean = clamp(p.vx * 0.0003, -0.12, 0.12), bob = 0, sx = 1, sy = 1;
  const healing = p.healTimer > 0 || p.afterglow > 0;
  if (p.hurtTimer > 0) { pose = "hanuman-hurt"; lean = 0; }
  else if (healing || p.sit) return drawMeditation(p, cx, feet, healing);
  else if (p.attackPose > 0 && p.attackUp) {
    pose = "hanuman-whirl";
    lean = p.facing * (-0.6 + Math.sin((1 - p.attackPose / WHIRL) * Math.PI) * 0.12);
  } else if (p.attackPose > 0) {
    pose = "hanuman-attack";
    const t = 1 - p.attackPose / 0.26, e = 1 - (1 - t) ** 3;
    lean = p.facing * (p.attackDown ? 1.9 : -0.55 + e * 0.75);
  } else if (p.dashTimer > 0) { pose = "hanuman-fall"; lean = p.facing * 0.1; sx = 1.22; sy = 0.84; }
  else if (p.swinging) { pose = "hanuman-jump"; lean = -p.swinging.angle * 0.8; }
  else if (!p.grounded) {
    pose = p.vy < 80 ? "hanuman-jump" : "hanuman-fall";
    sy = clamp(1 + Math.abs(p.vy) * 0.00009, 1, 1.08); sx = 2 - sy;
  } else if (running) {
    pose = "hanuman-run-body";
    bob = -Math.abs(Math.sin(cycle * TAU + 0.5)) * 3.4;
    lean = p.facing * (0.03 + Math.sin(cycle * TAU) * 0.03);
  } else { sy = 1 + Math.sin(p.animTime * 2.6) * 0.012; sx = 2 - sy; }
  if (p.landTimer > 0 && p.grounded) { sy *= 1 - p.landTimer * 0.9; sx *= 1 + p.landTimer * 0.7; }

  // at the sun's school he faces his teacher, whichever way he is running
  const face = game.level.backward && pose !== "hanuman-attack" && pose !== "hanuman-whirl" && p.dashTimer <= 0 && p.hurtTimer <= 0 ? 1 : p.facing;
  if (face !== p.facing) lean = -lean * 0.5;
  // tail-dash afterimages
  const img = SPRITES[pose];
  if (!ready(img)) return;
  const [ox, oy] = POSES[pose];
  const paint = (dx, alpha, tint) => {
    const src = tint ? wash(pose, tint, 0.75) : img;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx + dx, feet + 3);
    if (p.attackDown && pose === "hanuman-attack") ctx.translate(0, -34);
    ctx.rotate(lean);
    ctx.scale(1 + p.big * 0.95, 1 + p.big * 0.95);
    ctx.scale(sx * face * HERO_SCALE, sy * HERO_SCALE);
    ctx.translate(-ox, (p.attackDown && pose === "hanuman-attack" ? 200 : 0) - oy);
    if (pose === "hanuman-run-body") {
      drawLeg(206, 366, cycle + 0.5, true);
      drawLeg(238, 368, cycle, false);
      ctx.translate(0, bob / HERO_SCALE);
    }
    ctx.drawImage(src, 0, 0);
    ctx.restore();
  };
  if (p.dashSafe > 0 && p.hurtTimer <= 0) {        // golden for as long as nothing can touch him
    const k = p.dashSafe / 0.4;
    glow(cx - p.facing * 20, p.y + p.h / 2, 64 + 30 * k, "255, 200, 90", 0.4 * k);
    ctx.lineCap = "round";
    for (let i = 0; i < 6 && p.dashTimer > 0; i++) {
      const y = p.y + 2 + i * 10, len = 70 + ((i * 37) % 50);
      ctx.strokeStyle = `rgba(255, 244, 205, ${0.75 - (i % 3) * 0.18})`; ctx.lineWidth = 3.5 - (i % 3);
      ctx.beginPath(); ctx.moveTo(cx - p.facing * 26, y); ctx.lineTo(cx - p.facing * (26 + len), y); ctx.stroke();
    }
    for (let i = 5; i > 0; i--) paint(-p.facing * (8 + i * 22) * k, (0.42 - i * 0.065) * k, i % 2 ? "#ffb03a" : "#fff0b8");
  }
  const blink = p.iframes > 0 && p.hurtTimer <= 0 && Math.floor(ambientTime * 14) % 2 === 0;
  if (game.level.yoke) drawSprite("yoke", cx - p.facing * 2, p.y + 48 + bob + Math.sin(p.animTime * 5) * 1.5, 62);
  if (pose !== "hanuman-whirl") return paint(0, blink ? 0.4 : 1);
  const dx = (385 - ox) * HERO_SCALE * face, dy = (262 - oy) * HERO_SCALE;       // his fists, leaning back
  const hx = cx + dx * Math.cos(lean) - dy * Math.sin(lean), hy = feet + 3 + dx * Math.sin(lean) + dy * Math.cos(lean);
  const t = 1 - p.attackPose / WHIRL, turn = 0.5 - (1 - (1 - t) ** 1.7) * (TAU + 1.3);
  whirlTrail(hx, hy, turn, face, t);
  paint(0, blink ? 0.4 : 1);
  const mace = SPRITES.gada;
  if (!ready(mace)) return;
  ctx.save();
  ctx.translate(hx, hy); ctx.scale(face, 1); ctx.rotate(turn); ctx.scale(0.185, 0.185);
  ctx.drawImage(mace, -24, -mace.height / 2);
  ctx.restore();
}
/* Eyes shut, palms together. Mending a petal also lifts him off the ground, over a lotus of light. */
function drawMeditation(p, cx, feet, healing) {
  const img = SPRITES["hanuman-meditate"], [ox, oy] = POSES["hanuman-meditate"];
  if (!ready(img)) return;
  const face = game.level.backward ? 1 : p.facing, breath = Math.sin(ambientTime * 2.4);
  const since = p.healTimer > 0 ? HEAL_TIME - p.healTimer : HEAL_TIME + AFTERGLOW - p.afterglow;
  const down = healing ? clamp(since / 0.13, 0, 1) : 1;                          // settling into the pose
  const open = !healing ? 0 : p.healTimer > 0 ? clamp(since / 0.4, 0, 1) : clamp(p.afterglow / 0.45, 0, 1);
  const soft = open * open * (3 - 2 * open), lift = 11 * soft + (healing ? breath * 1.2 * soft : 0);
  const sy = (1.22 - 0.22 * down) * (1 + breath * 0.01), sx = 2 - sy;
  glow(cx, feet - 38, 60 + 50 * soft, "255, 222, 140", 0.22 + 0.5 * soft);
  if (soft > 0) {
    for (const [n, len, wide, rgb, a] of [[8, 82, 21, "255, 140, 176", 0.62], [7, 58, 18, "255, 206, 190", 0.85]]) {
      ctx.fillStyle = `rgba(${rgb}, ${a * soft})`; ctx.strokeStyle = `rgba(255, 246, 222, ${0.8 * soft})`; ctx.lineWidth = 1.5;
      for (let i = 0; i < n; i++) {                  // petals open outwards, behind him
        const t = (i / (n - 1) - 0.5) * 2 * 1.32 * soft, l = len * soft;
        ctx.save(); ctx.translate(cx, feet + 2); ctx.rotate(t); ctx.scale(1, 0.8);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-wide, -l * 0.55, 0, -l); ctx.quadraticCurveTo(wide, -l * 0.55, 0, 0); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  }
  if (p.healTimer <= 0 && healing) {                 // the petal is back: one ring goes out
    const t = 1 - p.afterglow / AFTERGLOW;
    ctx.strokeStyle = `rgba(255, 236, 180, ${0.8 * (1 - t) ** 2})`; ctx.lineWidth = 4 * (1 - t) + 0.5;
    ctx.beginPath(); ctx.arc(cx, feet - 38, 34 + 80 * (1 - (1 - t) ** 3), 0, TAU); ctx.stroke();
  }
  const mace = 376;                                  // the gada, right of here, stays on the ground
  for (const [x0, w, up] of [[mace, img.width - mace, 0], [0, mace, lift]]) {
    ctx.save();
    ctx.translate(cx, feet + 3 - up); ctx.scale(sx * face * HERO_SCALE, sy * HERO_SCALE); ctx.translate(-ox, -oy);
    ctx.drawImage(img, x0, 0, w, img.height, x0, 0, w, img.height);
    ctx.restore();
  }
  if (game.level.yoke) drawSprite("yoke", cx - face * 2, feet - 18 - lift, 62);
}
/* The gada's golden streak: widest at the mace, gone half a turn behind it. */
function whirlTrail(x, y, turn, face, t) {
  const N = 22, reach = Math.min(4.6, 0.5 - turn + 0.05), fade = t < 0.75 ? 1 : (1 - t) * 4;
  ctx.save();
  ctx.translate(x, y); ctx.scale(face, 1);
  for (const [r0, wide, color, a] of [[58, 26, "255, 176, 58", 0.5], [62, 13, "255, 240, 190", 0.85]]) {
    ctx.fillStyle = `rgba(${color}, ${a * fade})`;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const q = turn + reach * i / N, w = wide * (1 - i / N) ** 0.8; ctx.lineTo(Math.cos(q) * (r0 + w / 2), Math.sin(q) * (r0 + w / 2)); }
    for (let i = N; i >= 0; i--) { const q = turn + reach * i / N, w = wide * (1 - i / N) ** 0.8; ctx.lineTo(Math.cos(q) * (r0 - w / 2), Math.sin(q) * (r0 - w / 2)); }
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------- world */
function drawBoulder(x, y, r, spin) {
  if (game.level.tortoise) return drawSprite("tortoise", x, y + r + 4, 58, game.player.facing > 0);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(spin || 0);
  const rock = LEVELS[game.index].world.rock || "boulder";
  drawSprite(rock, 0, r + 2, r * 2.15);
  ctx.restore();
}
function drawFlame(x, y, s) {
  const f = 1 + Math.sin(ambientTime * 11) * 0.08 + Math.sin(ambientTime * 17) * 0.05;
  for (const [c, k] of [["#ff9a2a", 1], ["#ffd45e", 0.7], ["#fffbe0", 0.4]]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y - 22 * s * k * f);
    ctx.quadraticCurveTo(x + 9 * s * k, y - 5 * s * k, x, y);
    ctx.quadraticCurveTo(x - 9 * s * k, y - 5 * s * k, x, y - 22 * s * k * f);
    ctx.fill();
  }
}
function drawDoor(L, camX) {
  const x = L.goal.x - camX, y = L.goal.y;
  if (x < -240 || x > VIEW_W + 240) return;
  const open = !L.boss || L.boss.bowed, prize = !!L.boss;
  if (LEVELS[game.index].world.gate) return drawGate(x, y, open);
  if (open) glow(x, y - 110, 230, "255, 206, 110", 0.75);
  drawSprite("temple-door", x, y + 6, 262);
  if (!open) return;
  const g = ctx.createLinearGradient(0, y - 172, 0, y - 32);
  g.addColorStop(0, "#fff2b8"); g.addColorStop(1, "#ffae3d");
  ctx.fillStyle = g;                               // doorway full of light
  ctx.fillRect(x - 38, y - 172, 80, 140);
  glow(x, y - 100, 120, "255, 246, 200", 0.8);
  if (prize) drawSprite("mango", x, y - 72 + Math.sin(ambientTime * 2) * 5, 66);
}

function drawWorld() {
  const shake = game.shake;
  const camX = game.camera.x + (shake ? (Math.random() - 0.5) * shake : 0);
  const L = game.level, p = game.player;
  loadLevelArt();
  ctx.setTransform(viewScale, 0, 0, viewScale, 0, 0);
  ctx.imageSmoothingQuality = "medium";  // "high" costs two thirds of the frame rate
  ctx.fillStyle = "#cfe0cf"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const camY = game.camera.y;
  drawBackground(camX, camY);
  drawChariot();
  ctx.save();
  ctx.translate(0, -camY + (shake ? (Math.random() - 0.5) * shake * 0.6 : 0));

  drawDecor(camX);
  drawDoor(L, camX);
  for (const c of L.checkpoints) {
    const x = c.x - camX;
    if (x < -120 || x > VIEW_W + 120) continue;
    if (c.lit) glow(x, c.y - 84, 110, "255, 190, 80", 0.75);
    drawSprite("shrine", x, c.y + 5, 80);
    if (c.lit) drawFlame(x + 1, c.y - 65, 1);
  }
  for (const s of L.signs) {
    const x = s.x - camX;
    if (x > -80 && x < VIEW_W + 80) drawSprite("sign", x, s.y + 5, 74);
  }
  for (const hz of L.hazards) if (hz.kind === "water") drawHazard(hz, camX);
  for (const plat of L.platforms) if ((plat.type !== "ground" || plat.beam) && !(plat.after && !L.boss.bowed)) {
    ctx.globalAlpha = platAlpha(plat);
    if (ctx.globalAlpha > 0.01) drawPlatform(plat, camX);
    ctx.globalAlpha = 1;
  }
  for (const plat of L.platforms) if (plat.type === "ground" && !plat.beam) drawPlatform(plat, camX);
  for (const hz of L.hazards) if (hz.kind !== "water") drawHazard(hz, camX);
  for (const v of L.vines) drawVine(v, camX);
  for (const d of L.drafts) drawDraft(d, camX);
  for (const m of L.lamps) drawLamp(m, camX);
  drawMechanics(camX);
  drawLesson(camX);
  drawAirRing(camX);

  for (const m of L.mangoes) {
    const x = m.x - camX;
    if (m.taken || x < -60 || x > VIEW_W + 60) continue;
    const y = m.y + Math.sin(ambientTime * 2.6 + m.x * 0.05) * 5;
    glow(x, y, 40, "255, 226, 120", 0.75);
    drawSprite("mango", x, y + 19, 38);
  }
  for (const e of L.enemies) drawEnemy(e, camX);
  for (const b of L.boulders) {
    if (b.state !== "gone" && b.state !== "carried") drawBoulder(b.x - camX, b.y, b.r, b.spin);
  }
  if (p.carrying) drawBoulder(p.carrying.x - camX, p.carrying.y - 16, p.carrying.r, 0);
  drawPlayer(camX);
  for (const m of game.impacts) drawImpact(m, camX);

  for (const pr of game.projectiles) {
    const x = pr.x - camX;
    if (pr.kind === "wave") {
      ctx.fillStyle = "rgba(232, 200, 146, 0.92)"; ctx.strokeStyle = "#7a5430"; ctx.lineWidth = 2;
      const d = Math.sign(pr.vx);
      ctx.beginPath(); ctx.moveTo(x - d * 30, pr.y + 2);
      ctx.quadraticCurveTo(x - d * 4, pr.y - 8, x + d * 2, pr.y - 34);
      ctx.quadraticCurveTo(x + d * 24, pr.y - 20, x + d * 17, pr.y + 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      continue;
    }
    if (SHOT_ART[pr.kind]) { SHOT_ART[pr.kind](pr, x); continue; }
    glow(x, pr.y, pr.r * 2.6, pr.reflected ? "255, 240, 180" : pr.kind === "venom" ? "150, 230, 90" : "255, 150, 60", 0.7);
    if (pr.kind === "venom") {
      ctx.fillStyle = "#9be04f"; ctx.strokeStyle = "#2f5a18"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, pr.y, pr.r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#efffc4"; ctx.beginPath(); ctx.arc(x - 3, pr.y - 3, 2.6, 0, TAU); ctx.fill();
    } else {
      ctx.save(); ctx.translate(x, pr.y); ctx.rotate(pr.spin || 0);
      drawSprite("mango", 0, 17, 34);
      ctx.restore();
    }
  }
  for (const pt of game.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x - camX, pt.y, pt.size, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = `700 18px ${FONT}`; ctx.textAlign = "center"; ctx.lineJoin = "round";
  for (const f of game.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    inkText(f.text, f.x - camX, f.y, f.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (L.dark || game.dim > 0.02) drawDark(camX, camY, L.dark ? 1 : game.dim);
  drawWeather(camX);
  drawPetals(camX);
  // dark leaves sliding past the lens
  const leaf = wash("fern", "#12261f", 0.82);
  if (leaf && !L.vertical && !L.open) {
    const off = camX * 1.35;
    for (let i = Math.floor((off - 300) / 760); i * 760 < off + VIEW_W + 300; i++) {
      const x = i * 760 + hash(i) * 300 - off, h = 120 + hash(i + 4) * 40;
      ctx.drawImage(leaf, x, VIEW_H - h * 0.45, h * 1.46, h);
    }
  }
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.5, VIEW_W / 2, VIEW_H / 2, VIEW_H * 1.05);
  vg.addColorStop(0, "rgba(40, 20, 20, 0)"); vg.addColorStop(1, "rgba(40, 20, 20, 0.36)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (game.state !== "title") { if (!(game.lessonTime > 0)) drawSignBubble(camX); drawHUD(); drawLessonCard(); }
  if (game.fade > 0) {
    ctx.fillStyle = `rgba(30, 16, 14, ${clamp(game.fade, 0, 1)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

/* --------------------------------------------------------------------- hud */
function inkText(text, x, y, color, ink = "rgba(38, 20, 14, 0.85)") {
  ctx.strokeStyle = ink; ctx.lineWidth = 4;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function plaque(x, y, w, h, r = 12) {
  ctx.fillStyle = "rgba(44, 24, 20, 0.8)"; roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = "rgba(255, 201, 110, 0.75)"; ctx.lineWidth = 1.5; ctx.stroke();
}
const touchOn = () => document.body.classList.contains("touch-on") &&
  !document.body.classList.contains("gamepad-active");

function drawSignBubble(camX) {
  const p = game.player;
  if (game.state !== "playing" || game.banner > 0.4) return;
  const s = game.level.signs.find(q => Math.abs(q.x - (p.x + p.w / 2)) < 110 && Math.abs(q.y - p.y) < 200);
  if (!s) return;
  ctx.font = `16px ${FONT}`; ctx.textAlign = "center";
  const lines = []; let line = "";
  for (const w of ((touchOn() || padActive) && s.touch || s.text).split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > 320 && line) { lines.push(line); line = w; } else line = next;
  }
  lines.push(line);
  const bw = 356, bh = 24 + lines.length * 21;
  const bx = clamp(s.x - camX - bw / 2, 8, VIEW_W - bw - 8), by = 108;
  plaque(bx, by, bw, bh);
  ctx.fillStyle = "#fff1d6";
  lines.forEach((ln, i) => ctx.fillText(ln, bx + bw / 2, by + 28 + i * 21));
}

/* The bar under the petals: prana, or breath in World 3. */
function drawPrana(p, L) {
  if (L.breath) return drawBreath(p);
  const able = p.prana >= 40, x = 26, w = 178;
  ctx.fillStyle = "rgba(0, 0, 0, 0.4)"; roundRect(x, 60, w, 14, 7); ctx.fill();
  if (p.prana > 3) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, able ? "#ff9a2a" : "#8a7a5c"); g.addColorStop(1, able ? "#ffe07a" : "#b3a27c");
    ctx.fillStyle = g; roundRect(x + 2, 62, Math.max(10, (w - 4) * p.prana / 100), 10, 5); ctx.fill();
  }
  ctx.fillStyle = "rgba(255, 241, 214, 0.8)"; ctx.fillRect(x + w * 0.4, 60, 1.5, 14);
  ctx.font = `700 10.5px ${FONT}`; ctx.textAlign = "center";
  ctx.fillStyle = able ? "#3a1c06" : "#fff1d6";
  ctx.fillText(able && p.hp < p.maxHp ? (padActive && padLabels ? `${padLabels.heal} TO HEAL` : touchOn() ? "TAP HEAL" : "F TO HEAL") : "PRANA", x + w * 0.7, 70.8);
}
function drawHUD() {
  const p = game.player, L = game.level;
  plaque(14, 12, 204, 76, 16);
  for (let i = 0; i < p.maxHp; i++) {
    const full = i < p.hp;
    ctx.save();
    ctx.translate(38 + i * 34, 38);
    ctx.fillStyle = full ? "#f58aa8" : "rgba(255, 235, 215, 0.14)";
    ctx.strokeStyle = full ? "#ffe3ea" : "rgba(255, 235, 215, 0.4)"; ctx.lineWidth = 1.4;
    for (const a of [-0.6, 0.6, 0]) {              // a small three-petal lotus
      ctx.save(); ctx.translate(0, 11); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10, -11, 0, -24);
      ctx.quadraticCurveTo(10, -11, 0, 0); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  drawPrana(p, L);
  if (L.chance) { drawFlame(236, 48, 0.8); }     // Yama's one second chance

  plaque(VIEW_W - 144, 12, 130, 58, 16);
  drawSprite("mango", VIEW_W - 118, 58, 36);
  ctx.textAlign = "left"; ctx.fillStyle = "#fff1d6";
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText(`${game.mangoes} / ${L.mangoes.length}`, VIEW_W - 94, 38);
  ctx.font = `14px ${FONT}`; ctx.fillStyle = "#ffd591";
  ctx.fillText(clock(game.time) + (AudioSys.muted ? "  muted" : ""), VIEW_W - 94, 58);

  drawTally(L);
  if (game.fight && !BOSSES[L.boss.kind].noBar) {
    const e = L.boss, bw = 380, bx = (VIEW_W - bw) / 2, by = touchOn() ? 62 : 14;
    plaque(bx - 12, by, bw + 24, 40, 14);
    ctx.font = `700 13px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = "#ffd591";
    ctx.fillText(BOSSES[e.kind].name, VIEW_W / 2, by + 17);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)"; roundRect(bx, by + 24, bw, 9, 4.5); ctx.fill();
    ctx.fillStyle = "#f0772b"; roundRect(bx, by + 24, Math.max(9, bw * e.hp / e.maxHp), 9, 4.5); ctx.fill();
  }
  if (game.banner > 0 && !game.fight) {
    ctx.globalAlpha = clamp(game.banner, 0, 1);
    ctx.textAlign = "center";
    ctx.font = `italic 18px ${FONT}`; inkText(`${LEVELS[game.index].world.place}, level ${LEVELS[game.index].n}`, VIEW_W / 2, 122, "#ffd591");
    ctx.font = `700 46px ${FONT}`; ctx.lineWidth = 8; inkText(LEVELS[game.index].name, VIEW_W / 2, 166, "#fff6e2");
    ctx.globalAlpha = 1;
  }
  if (game.hintTimer > 0 && game.hint) {
    ctx.font = `600 17px ${FONT}`; ctx.textAlign = "center";
    const w = ctx.measureText(game.hint).width + 44, y = VIEW_H - 52;
    ctx.globalAlpha = clamp(game.hintTimer * 2, 0, 1);
    plaque(VIEW_W / 2 - w / 2, y, w, 38, 19);
    ctx.fillStyle = "#fff1d6"; ctx.fillText(game.hint, VIEW_W / 2, y + 25);
    ctx.globalAlpha = 1;
  }
}
