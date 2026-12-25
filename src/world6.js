"use strict";
/* World 6, The Sun's School: he keeps up with Surya's chariot by running backwards, so the
   screen scrolls right to left. Levels are written left to right as usual and turned round
   by backwards(). He has only what he started with. Boss: the examination. */
const EAST_SEA = { sky: "eastsea", haze: "#efd9cf", trees: [] };
const PLAINS = { sky: "plains", haze: "#d5e6ee", trees: [] };
const NOON = { sky: "noon", haze: "#fbeccb", trees: [] };
const GHATS = { sky: "ghats", haze: "#dccf9f", trees: ["banyan", "palm", "banana"] };
const EVENING = { sky: "evening", haze: "#d9806a", trees: [] };
const GOLDEN = { stone: ["goldcloud", 24, 0.08, 0.92], crumble: ["wisp", 36], mover: ["goldcloud", 24, 0.08, 0.92], beat: ["book", 34], bank: ["cloudbank", 62] };

function backwards(o) {
  const W = o.width, f = (x, w = 0) => W - x - w, at = q => ({ ...q, x: f(q.x) });
  for (const p of o.platforms) {
    p.x = f(p.x, p.w);
    if (p.rx !== undefined) { p.ox = f(p.ox, p.w); p.rx = -p.rx; }
  }
  const second = l => (l || []).map(([k, x, ...rest]) => [k, f(x), ...rest]), first = l => (l || []).map(([x, ...rest]) => [f(x), ...rest]);
  return level({ dir: -1, backward: true, forget: true, ...o, lesson: o.lesson ? at(o.lesson) : null, spawn: at(o.spawn || { x: 120, y: 468 }), goal: at(o.goal),
    checkpoints: o.checkpoints.map(at), signs: (o.signs || []).map(at), mangoes: first(o.mangoes), enemies: second(o.enemies),
    bolts: first(o.bolts), boulders: first(o.boulders), lamps: first(o.lamps), sleepers: second(o.sleepers),
    hazards: (o.hazards || []).map(h => ({ ...h, x: f(h.x, h.w) })), arena: o.arena ? { ...o.arena, x0: f(o.arena.x1), x1: f(o.arena.x0) } : null });
}
const schoolLevel = o => backwards({ open: true, step: "step-soft", fade: true, skin: GOLDEN, ...o });
/* ghost: seen once, then only remembered. beat: solid on its half of the chant. */
function lessons(P) {
  return {
    ghost: (x, y, w = 160) => P.push({ x, y, w, h: 26, type: "stone", ghost: true, seen: 0 }),
    beat: (x, y, half, w = 160) => P.push({ x, y, w, h: 24, type: "beat", half }),
  };
}

/* --------------------------------------------------------- 1. First Light */
function firstLight() {
  const { P, bank, wall } = pieces(), { ghost } = lessons(P);
  bank(-80, 468, 720);
  ghost(720, 400); ghost(950, 340); ghost(1190, 390); ghost(1430, 320);
  bank(1660, 456, 460);
  ghost(2190, 390); ghost(2420, 320); ghost(2650, 250); ghost(2890, 320); ghost(3130, 390);
  bank(3360, 450, 400); wall(3650, 450);
  ghost(3830, 380); ghost(4060, 310); ghost(4300, 240); ghost(4540, 330);
  bank(4770, 450, 640);
  return schoolLevel({
    platforms: P, width: 5320, zones: zones([1e9, EAST_SEA]),
    boulders: [[1900, 456], [3540, 450]],
    checkpoints: [{ x: 1760, y: 456 }, { x: 3460, y: 450 }],
    mangoes: [[420, 410], [800, 340], [1030, 280], [1270, 330], [1510, 260], [1950, 400], [2270, 330], [2500, 260], [2730, 190],
      [2970, 260], [3210, 330], [3640, 390], [3910, 320], [4140, 250], [4380, 180], [4620, 270]],
    enemies: [["firebird", 1350, 180], ["firebird", 2800, 130], ["coal", 3600, 200], ["firebird", 4420, 100]],
    signs: [
      { x: 230, y: 468, text: "Surya: \"I cannot stop the sun for one pupil. Keep up. Face me while I speak.\" So he runs backwards." },
      { x: 400, y: 468, text: "\"What you were given can be forgotten. What you learned was only waiting.\" His legs remember the great leap." },
      { x: 560, y: 468, text: "\"First lesson: attention. I show the path once. After that, it is only there.\"" },
    ],
    goal: { x: 5220, y: 450 },
  });
}

/* --------------------------------------------------------- 2. Mid-Morning */
function midMorning() {
  const { P, bank, stone, wall } = pieces(), { beat } = lessons(P);
  bank(-80, 468, 700);
  beat(690, 410, 0); beat(910, 350, 1); beat(1130, 410, 0); beat(1350, 340, 1);
  bank(1580, 456, 440);
  beat(2080, 390, 0); beat(2300, 320, 1); beat(2520, 250, 0); stone(2740, 200, 150); beat(2960, 270, 1); beat(3180, 350, 0);
  bank(3400, 450, 420); wall(3710, 450);
  beat(3880, 390, 1); beat(4100, 330, 0); beat(4320, 270, 1); beat(4540, 330, 0); beat(4760, 390, 1);
  bank(4990, 450, 640);
  return schoolLevel({
    platforms: P, width: 5540, zones: zones([1e9, PLAINS]),
    lesson: { x: 345, y: 468, power: "sun" }, boulders: [[3590, 450]],
    checkpoints: [{ x: 1680, y: 456 }, { x: 3500, y: 450 }],
    mangoes: [[430, 410], [770, 350], [990, 290], [1210, 350], [1430, 280], [1860, 400], [2160, 330], [2380, 260], [2600, 190], [2815, 140],
      [3040, 210], [3260, 290], [3700, 390], [3960, 330], [4180, 270], [4400, 210], [4620, 270], [4840, 330]],
    enemies: [["coal", 1800, 210], ["firebird", 2850, 60], ["coal", 3650, 210], ["firebird", 4450, 120]],
    signs: [
      { x: 300, y: 468, text: "\"Second lesson: speech. A verse is made of sound and of silence.\"" },
      { x: 540, y: 468, text: "Some pages are open on the first half of the chant, some on the second. They flutter before they close." },
    ],
    goal: { x: 5440, y: 450 },
  });
}

/* ---------------------------------------------------------------- 3. Noon */
function noon() {
  const { P, bank, stone, crumble } = pieces();
  bank(-80, 468, 660);
  stone(660, 400, 160); bank(910, 440, 640);
  crumble(1620, 380, 140); crumble(1830, 320, 140); stone(2040, 270, 190); crumble(2300, 330, 140);
  bank(2500, 440, 660);
  stone(3230, 370, 150); crumble(3450, 310, 140);
  bank(3650, 440, 600);
  return schoolLevel({
    platforms: P, width: 4160, zones: zones([1e9, NOON]), heat: true,
    bolts: [[740, 90, 400, 3.2], [1040, 100, 440, 3.0], [1230, 100, 440, 3.0, 1.0], [1420, 100, 440, 3.0, 2.0], [2135, 100, 270, 3.4, 0.6],
      [2620, 100, 440, 2.9], [2790, 100, 440, 2.9, 0.95], [2960, 100, 440, 2.9, 1.9], [3305, 90, 370, 3.2, 0.4], [3800, 100, 440, 3.0]],
    checkpoints: [],
    mangoes: [[430, 410], [740, 330], [1135, 390], [1325, 390], [1690, 320], [1900, 260], [2135, 200], [2370, 270], [2705, 390], [2875, 390],
      [3305, 300], [3520, 250]],
    enemies: [["coal", 1500, 160], ["firebird", 2400, 160], ["coal", 3100, 150]],
    signs: [{ x: 300, y: 468, text: "\"Third lesson: endurance. There is no shade at noon, and no shrine. It is short. Breathe.\"" }],
    goal: { x: 4050, y: 440 },
  });
}

/* -------------------------------------------------- 4. The Long Afternoon */
function longAfternoon() {
  const { P, ground, stone, branch, crumble, mover } = pieces();
  ground(-80, 468, 1000); ground(1040, 468, 520); stone(1640, 408, 170);
  ground(1890, 440, 620); stone(2590, 380, 160); stone(2830, 310, 160); branch(3070, 360, 190);
  ground(3330, 440, 700); mover(4120, 410, 170, 40, 0, 0.8); ground(4400, 440, 520);
  crumble(5000, 390, 160); ground(5230, 440, 900);
  return backwards({
    platforms: P, width: 6060, zones: zones([1e9, GHATS]), hazards: moats(P), tortoise: true, noDash: false,
    boulders: [[330, 468]],
    checkpoints: [{ x: 1120, y: 468 }, { x: 1980, y: 440 }, { x: 3430, y: 440 }, { x: 4500, y: 440 }],
    mangoes: [[560, 410], [820, 410], [980, 360], [1300, 410], [1725, 340], [2100, 380], [2350, 380], [2670, 320], [2910, 250], [3165, 300],
      [3600, 380], [3850, 380], [4205, 330], [4700, 380], [5080, 320], [5450, 380], [5700, 380]],
    enemies: [["scorpion", 1430, 468], ["firebird", 2250, 230], ["scorpion", 3760, 440], ["firebird", 4650, 230], ["scorpion", 5560, 440]],
    signs: [
      { x: 230, y: 468, text: "\"Fourth lesson. This is Kurma. He would like to see the evening. He is not fast.\" E lifts him.",
        touch: "\"Fourth lesson. This is Kurma. He would like to see the evening. He is not fast.\" Lift picks him up." },
      { x: 1960 + 120, y: 440, text: "Put him down to fight. If he falls, he is found again at the last lit shrine, quite calm about it." },
    ],
    goal: { x: 5940, y: 440 },
  });
}

/* ------------------------------------------------------------- 5. Evening */
function evening() {
  const { P, bank, stone, crumble, wall } = pieces(), { ghost, beat } = lessons(P);
  bank(-80, 468, 660);
  ghost(660, 400); ghost(890, 340); bank(1120, 456, 440);
  beat(1620, 390, 0); beat(1840, 330, 1); beat(2060, 390, 0);
  bank(2290, 450, 420); wall(2590, 450);
  crumble(2770, 380, 140); crumble(2970, 320, 140); ghost(3180, 370);
  bank(3400, 440, 1200);
  stone(3620, 344, 130); stone(3850, 244, 140); stone(4090, 344, 130);
  return schoolLevel({
    platforms: P, width: 4540, zones: zones([1e9, EVENING]), heat: true,
    bolts: [[1330, 100, 456, 3.0]], boulders: [[2470, 450]],
    boss: examination(4540 - 3920, 440), arena: { x0: 3510, x1: 4330 },
    checkpoints: [{ x: 1190, y: 456 }, { x: 2380, y: 450 }, { x: 3460, y: 440 }],
    mangoes: [[420, 410], [740, 330], [970, 270], [1450, 400], [1700, 320], [1920, 260], [2140, 320], [2560, 390], [2840, 310], [3040, 250], [3260, 300]],
    enemies: [["firebird", 1000, 180], ["coal", 1500, 190], ["firebird", 2200, 180], ["coal", 2700, 170]],
    signs: [
      { x: 280, y: 468, text: "\"Fifth lesson: all of it. Nobody is counting but you.\"" },
      { x: 3490, y: 440, text: "The chariot slows. \"One more thing,\" says Surya. \"Five questions.\"" },
    ],
    goal: { x: 4430, y: 440 },
  });
}

/* --------------------------------------------------------- the examination */
/* Five short questions, one from each world. The answer is what that world taught. */
function examination(x, floor) {
  return { kind: "exam", boss: true, x: x - 90, y: floor - 370, homeX: x - 90, homeY: floor - 370, floor, w: 180, h: 90, vx: 0, vy: 0,
    hp: 5, maxHp: 5, facing: -1, timer: 0, flash: 0, dead: false, bowed: false, state: "sleep", asked: -1, lost: 0, quiet: 0, calm: 0 };
}
const QUESTIONS = [
  "\"Kishkindha. Somebody throws something at you. What do you do with it?\"",
  "\"The sky road. The sky is angry with you. Where do you stand?\"",
  "\"The quiet world. This one has no breath left. What have you got?\"",
  "\"The hall of gifts. You were given light. What is it for?\"",
  "\"The mirror pool. There is nothing left to do. So?\"",
];
BOSSES.exam = {
  name: "Surya's examination",
  clear() {
    const L = game.level;
    L.bolts = L.bolts.filter(b => !b.exam); L.sleepers = []; L.lamps = L.lamps.filter(m => !m.exam); game.projectiles = [];
  },
  reset(e) { this.clear(); Object.assign(e, { hp: e.maxHp, state: "sleep", timer: 0, asked: -1, quiet: 0, calm: 0 }); },
  guard(e) {
    if (e.state === "ask" && e.asked === 0 && game.projectiles.some(pr => pr.reflected)) this.pass(e);
    return true;
  },
  pass(e) {
    this.clear();
    e.hp--; e.flash = 0.4; e.state = "rest"; e.timer = 1.5; e.quiet = e.calm = 0;
    AudioSys.play("wake", 1, 0.9 + (e.maxHp - e.hp) * 0.07, e.x); game.player.sit = false;
    burst(e.x + e.w / 2, e.y + 60, 30, "#ffe08a", 300, 5, 120);
    if (e.hp <= 0) this.beaten(e);
    else showHint(["", "\"Good.\"", "\"Yes. Exactly that.\"", "\"You did not even think about it.\"", "\"Correct.\""][e.hp], 1.4);
  },
  beaten(e) { bestBoss(e, "Surya: \"You have learned it all, and you did it backwards.\""); },
  update(e, dt) {
    const L = game.level, p = game.player, A = L.arena, mid = (A.x0 + A.x1) / 2;
    e.flash = Math.max(0, e.flash - dt); e.timer -= dt;
    e.y = e.homeY + Math.sin(game.time * 1.4) * 8;
    if (e.bowed) return;
    if (e.state === "sleep") {
      if (p.x > A.x0 + 60 && p.x + p.w < A.x1 - 40 && p.grounded) wakeBoss(e, "Surya: \"Five questions. You know all of the answers already.\"", 2.2);
      return;
    }
    if (e.state === "rest") {
      if (e.timer > 0) return;
      e.state = "ask"; e.asked = e.maxHp - e.hp; e.timer = 1.6; e.lost = game.petalsLost;
      showHint(QUESTIONS[e.asked], 4.5);
      AudioSys.play("chant", 1, 1, e.x);
      if (e.asked === 1) for (let i = 0; i < 5; i++) L.bolts.push({ x: A.x0 + 110 + i * 150, w: 120, y1: e.floor, every: 2.7, phase: 2.7 - (game.time % 2.7) + (i * 2 % 5) * 0.5, on: false, exam: true });
      if (e.asked === 2) { L.sleepers.push({ kind: "tired", x: mid, y: e.floor, awake: false, t: 0, cost: 30 }); p.prana = Math.max(p.prana, 45); }
      if (e.asked === 3) for (const f of L.platforms) if (f.type === "stone" && f.x > A.x0 && f.x < A.x1 && !f.ghost) L.lamps.push({ x: f.x + f.w / 2, y: f.y, lit: false, exam: true });
      return;
    }
    if (e.asked === 0 && e.timer <= 0) {           // an ember, thrown gently
      e.timer = 1.9;
      const x = e.x + e.w / 2, y = e.y + 80, t = 1.25;
      AudioSys.play("zap", 0.7, 0.7, x);
      game.projectiles.push({ kind: "ember", owner: e, x, y, r: 13, life: 3, vx: (p.x + 18 - x) / t, vy: (p.y + 20 - y) / t - 310 * t });
    } else if (e.asked === 1) {
      if (game.petalsLost > e.lost) { e.lost = game.petalsLost; e.timer = 1.6; showHint("\"Again. Look for where the light falls first.\"", 2); }
      if (e.timer < -5.4) this.pass(e);
    } else if (e.asked === 2) { if (L.sleepers.every(s => s.awake)) this.pass(e); }
    else if (e.asked === 3) { if (L.lamps.every(m => !m.exam || m.lit)) this.pass(e); }
    else if (e.asked === 4) {
      const still = !keys.left && !keys.right && !keys.jump && p.grounded && Math.abs(p.vx) < 40;
      e.quiet = still ? e.quiet + dt : 0; p.sit = e.quiet > 0.5; e.calm = Math.min(1, e.quiet / 2.6);
      if (Math.random() < dt * 9) game.particles.push({ x: A.x0 + Math.random() * (A.x1 - A.x0), y: 60, vx: -20, vy: 60, life: 4, maxLife: 4, color: "#ffcf70", size: 3.5, grav: 14 });
      if (e.quiet > 2.6) this.pass(e);
    }
  },
  draw(e, cx) {
    glow(cx, e.y + 40, 230, "255, 214, 110", 0.6 + e.flash);
    drawSprite("chariot", cx, e.y + 118, 176, true);
    if (game.fight) {                              // answered questions, as marigolds
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i < e.maxHp - e.hp ? "#ffb02e" : "rgba(60, 20, 10, 0.5)"; ctx.strokeStyle = "#7a3208"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx - 64 + i * 32, e.y + 140, 10, 0, TAU); ctx.fill(); ctx.stroke();
      }
    }
  },
};

addWorld({
  gate: "gate-sun", rock: "rock-sun", tint: "#d08a5a", place: "The Sun's School", story: "world6", done: "The fee",
  art: ["gate-sun", "goldcloud", "book", "tortoise", "ember", "chariot", "cloudbank", "wisp", "firebird", "coal", "scorpion", "rock-sun", "deer"],
  levels: [
    { name: "First Light", pic: "chariot", on: "eastsea", build: firstLight, music: "school", amb: "amb-wind" },
    { name: "Mid-Morning", pic: "book", on: "plains", build: midMorning, music: "school", amb: null, echo: 0.15 },
    { name: "Noon", pic: "ember", on: "noon", build: noon, music: "forge", amb: "amb-wind" },
    { name: "The Long Afternoon", pic: "kite", on: "plains", build: longAfternoon, music: "walk", amb: "amb-jungle" },
    { name: "Evening", pic: "goldcloud", on: "evening", build: evening, music: "school", boss: "exam", amb: "amb-wind", echo: 0.12 },
  ],
});
