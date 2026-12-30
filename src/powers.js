"use strict";
/* What Hanuman learns, one power a world. Each is met on the path of one level (`lesson`)
   and is his from then on, so later levels need fewer springs and stepping stones.
   A level marked `low` (the hermits' curse) takes away all but stillness. In World 6
   (`forget`) what he was given stays lost, and what he learned comes back. */
const POWERS = {
  leap: { at: 2, name: "The Great Leap", rgb: "255, 196, 90", key: "Hold S and press Space: straight to the treetops.", pad: "Pull the stick down and leap: straight to the treetops." },
  glide: { at: 6, name: "The Wind's Son", rgb: "170, 224, 255", key: "In the air, press Space again and hold it to ride the wind down.", pad: "In the air, press leap again and hold it to ride the wind down." },
  step: { at: 11, name: "A Step on the Air", rgb: "226, 244, 255", key: "Press Space in mid-air: one more leap, off nothing at all.", pad: "Press leap in mid-air: one more leap, off nothing at all." },
  giant: { at: 17, gift: true, name: "Mahima, to grow", rgb: "255, 170, 70", key: "Hold S and press Shift: a giant for six seconds. It takes 40 prana.", pad: "Pull the stick down and dash: a giant for six seconds. It takes 40 prana." },
  still: { at: 23, name: "Stillness", rgb: "255, 170, 200", key: "Hold F to sit. Prana comes back by itself, and then the petals.", pad: "Hold heal to sit. Prana comes back by itself, and then the petals." },
  sun: { at: 26, name: "The Sun's Lesson", rgb: "255, 226, 110", key: "What he has learned shines. Each swing of the gada now throws light.", pad: "What he has learned shines. Each swing of the gada now throws light." },
};
const LEAP = 1130, GIANT_TIME = 6, GIANT_COST = 40;
function can(name) {
  const q = POWERS[name], L = game.level;
  if (L.low && name !== "still") return false;
  if (L.forget && q.gift) return false;
  return game.index > q.at || save.unlocked > q.at || !!(L.lesson && L.lesson.taken && L.lesson.power === name);
}

function updateLesson() {
  const s = game.level.lesson, p = game.player;
  if (!s || s.taken || Math.abs(s.x - p.x - p.w / 2) > 60 || Math.abs(s.y - p.y - p.h) > 190) return;
  s.taken = true; game.lessonTime = 6.5; p.cheerPose = CHEER;
  p.prana = Math.max(p.prana, 60);
  AudioSys.play("checkpoint"); AudioSys.voice("v-win", 0.8); AudioSys.duck(2);
  burst(p.x + p.w / 2, p.y + 20, 40, `rgb(${POWERS[s.power].rgb})`, 300, 5, -30);
}

/* Called before the ordinary jump. */
function airPowers(p, dt) {
  const L = game.level, slow = Math.sqrt(Math.min(1, L.grav)), press = pressed.has("jump");
  p.gliding = false;
  if (p.grounded || p.swinging || p.wet) { p.stepped = p.airPress = false; }
  if (p.grounded && press && keys.down && p.healTimer <= 0 && !p.carrying && can("leap")) {
    p.vy = -LEAP * slow; p.grounded = false; p.coyote = 0; p.jumpBuffer = 0; p.jumpHeld = false;
    AudioSys.play("bud", 0.8, 0.8); AudioSys.voice("v-bud", 0.8);
    game.shake = Math.max(game.shake, 5); rumble(0.5, 0.4, 120);
    burst(p.x + p.w / 2, p.y + p.h, 22, "#ffe0a0", 260, 5, 260);
    p.leapTrail = 0.5; puff("ring", p.x + p.w / 2, p.y + p.h, 190);
    return;
  }
  p.leapTrail = Math.max(0, (p.leapTrail || 0) - dt);
  if (p.leapTrail > 0) game.particles.push({ x: p.x + Math.random() * p.w, y: p.y + p.h, vx: 0, vy: 60, life: 0.4, maxLife: 0.4, color: "#ffd27a", size: 4, grav: 0 });
  if (p.grounded || p.coyote > 0 || p.wet) return;
  if (press) {
    // a floor just below: he means the next jump, not this one
    const near = p.vy > 0 && solidPlatforms().some(f => p.x + p.w > f.x && p.x < f.x + f.w && f.y >= p.y + p.h - 6 && f.y - p.y - p.h < p.vy * 0.12);
    if (!near) {
      p.airPress = true;
      if (!p.stepped && !p.carrying && can("step") && (!L.breath || p.prana > 12)) {
        p.stepped = true; p.flipPose = FLIP; p.jumpBuffer = 0; p.jumpHeld = false; p.vy = -640 * slow;
        if (L.breath) p.prana -= 6;
        AudioSys.play("jump", 1, 1.3); AudioSys.voice("v-jump", 0.3);
        game.airRing = { x: p.x + p.w / 2, y: p.y + p.h, life: 1 };
        burst(p.x + p.w / 2, p.y + p.h, 12, "#eefaff", 170, 4, 60);
      }
    }
  }
  if (keys.jump && p.airPress && p.vy > 0 && p.dashTimer <= 0 && !p.carrying && can("glide")) {
    p.vy = Math.min(p.vy, 125 - GRAV * L.grav * dt); p.gliding = true; p.jumpBuffer = 0;
    if (Math.random() < 0.25) game.particles.push({ x: p.x + Math.random() * p.w, y: p.y + p.h + 8, vx: -p.vx * 0.2, vy: -70, life: 0.6, maxLife: 0.6, color: "#e6f6ff", size: 2.5, grav: 0 });
  }
}

/* Down and dash. Returns true if the button press was used. */
function tryGiant(p) {
  if (!keys.down || !p.grounded || p.carrying || !can("giant") || p.giant > 0) return false;
  if (p.prana < GIANT_COST) { showHint("Not enough prana to grow. Land some hits first.", 1.6); return true; }
  p.prana -= GIANT_COST; p.giant = GIANT_TIME;
  AudioSys.play("elder-land", 1, 0.7); AudioSys.voice("v-lift", 1); AudioSys.duck(0.6);
  game.shake = 12; rumble(0.9, 0.8, 400); puff("ring", p.x + p.w / 2, p.y + p.h, 300);
  burst(p.x + p.w / 2, p.y + 20, 36, "#ffcf6a", 320, 6, 100);
  return true;
}
function updateGiant(p, dt) {
  p.big += ((p.giant > 0 ? 1 : 0) - p.big) * Math.min(1, dt * 9);
  if (p.giant <= 0) return;
  p.giant -= dt;
  if (p.giant <= 0) { p.iframes = Math.max(p.iframes, 0.8); AudioSys.play("elder-bow", 0.5, 1.6); return; }
  const box = { x: p.x - 24, y: p.y - 46, w: p.w + 48, h: p.h + 46 - 4 };
  for (const e of game.level.enemies) {
    if (e.dead || e.boss || TOYS.has(e.kind) || !overlap(box, e)) continue;
    damageEnemy(e, 9, p.x + p.w / 2, 420);
  }
  for (const w of game.level.platforms) if (!w.broken && (w.type === "glaze" || cracked(w)) && overlap({ ...box, x: box.x - 8, w: box.w + 16 }, w)) smash(w, p.y);
  breakPots(box);
}

/* ------------------------------------------------------------ things that break */
const cracked = w => w.type === "wall" && !w.fog && !w.door;
function smash(w, y) {
  w.broken = true;
  const x = w.x + w.w / 2, glaze = w.type === "glaze";
  game.shake = 14; rumble(0.95, 0.55, 300);
  AudioSys.play(glaze ? "boulder-smash" : "wall-break", 1, 1, w.x);
  if (!glaze) { AudioSys.duck(1.2); floater(x, Math.max(w.y, y - 90), "The way is open!", "#ffe6a8"); }
  for (const c of glaze ? ["#2f6fc4", "#7fb4ee", "#e2b04a"] : ["#b9c4b2", "#8c9a86", "#7fae6d"]) burst(x, y, 18, c, 340, 7, 700);
}

/* ----------------------------------------------------------------- drawing */
function drawLesson(camX) {
  const s = game.level.lesson;
  if (!s || s.taken) return;
  const q = POWERS[s.power], x = s.x - camX, y = s.y - 74 + Math.sin(ambientTime * 2) * 6;
  if (x < -120 || x > VIEW_W + 120) return;
  glow(x, y, 110, q.rgb, 0.8);
  ctx.save(); ctx.translate(x, y);
  for (const [n, r, w, spin] of [[8, 34, 13, 0.4], [8, 22, 9, -0.6]]) {
    ctx.fillStyle = `rgba(${q.rgb}, ${n * r > 200 ? 0.92 : 1})`; ctx.strokeStyle = "rgba(110, 50, 12, 0.8)"; ctx.lineWidth = 1.4;
    for (let i = 0; i < n; i++) {
      ctx.save(); ctx.rotate(i / n * TAU + ambientTime * spin);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(w, -r * 0.6, 0, -r); ctx.quadraticCurveTo(-w, -r * 0.6, 0, 0); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill();
  ctx.restore();
}
/* The card that says what he has just learned. */
function drawLessonCard() {
  const s = game.level.lesson, t = game.lessonTime;
  if (!s || !(t > 0) || game.state !== "playing") return;
  const q = POWERS[s.power], a = clamp(Math.min(t, (6.5 - t) * 4), 0, 1), w = 560, x = (VIEW_W - w) / 2, y = 104;
  ctx.save(); ctx.globalAlpha = a;
  plaque(x, y, w, 88, 18);
  ctx.textAlign = "center"; ctx.lineJoin = "round";
  ctx.font = `800 25px ${FONT}`; inkText(q.name, VIEW_W / 2, y + 38, `rgb(${q.rgb})`);
  ctx.font = `16.5px ${FONT}`; ctx.fillStyle = "#fff1d6"; ctx.fillText(touchOn() || padActive ? q.pad : q.key, VIEW_W / 2, y + 66);
  ctx.restore();
}
function drawPowers(p, cx, feet) {
  if (p.big > 0.02) {
    glow(cx, feet - 60 * (1 + p.big), 100 + 90 * p.big, "255, 190, 80", 0.6 * p.big * (p.giant > 0 && p.giant < 1.3 ? 0.4 + 0.6 * Math.abs(Math.sin(p.giant * 14)) : 1));
  }
  if (p.gliding) {                                 // his father's hands
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const t = (ambientTime * 1.6 + i * 0.25) % 1, side = i % 2 ? 1 : -1, r = 24 + i * 7;
      ctx.strokeStyle = `rgba(240, 250, 255, ${0.85 * Math.sin(t * Math.PI)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx + side * r * 0.6, feet + 20 - t * 52, r, side > 0 ? 0.3 : Math.PI - 0.3, side > 0 ? 2 : Math.PI - 2, side < 0); ctx.stroke();
    }
    glow(cx, feet + 4, 62, "210, 240, 255", 0.6);
  }
}
function drawAirRing(camX) {
  const r = game.airRing;
  if (!r || r.life <= 0) return;
  const k = 1 - r.life;
  ctx.strokeStyle = `rgba(240, 250, 255, ${r.life})`; ctx.lineWidth = 5 * r.life + 1;
  ctx.beginPath(); ctx.ellipse(r.x - camX, r.y, 16 + 50 * k, 5 + 13 * k, 0, 0, TAU); ctx.stroke();
}
SHOT_ART.sunbolt = (pr, x) => {
  const d = Math.sign(pr.vx), a = clamp(pr.life / 0.25, 0, 1);
  glow(x, pr.y, 60, "255, 220, 110", 0.9 * a);
  ctx.fillStyle = `rgba(255, 246, 200, ${a})`; ctx.strokeStyle = `rgba(230, 140, 30, ${a})`; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x - d * 12, pr.y - 28); ctx.quadraticCurveTo(x + d * 30, pr.y, x - d * 12, pr.y + 28); ctx.quadraticCurveTo(x + d * 8, pr.y, x - d * 12, pr.y - 28);
  ctx.closePath(); ctx.fill(); ctx.stroke();
};
