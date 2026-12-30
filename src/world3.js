"use strict";
/* World 3, The Breathless World: Vayu has shut himself away and nothing moves. Prana
   becomes breath, which runs down. He spends it (E) to wake things. Nothing here is an
   enemy, and there are hardly any sounds. Boss: the Stillness, beaten by giving. */
const STILL = { sky: "still", haze: "#4b5d8a" };
const STILL_SEA = { sky: "sea", haze: "#b4b8a8" };
const DEEP = { sky: "breath", haze: "#22365c" };
const FROZEN = { stone: ["glass", 14], crumble: ["leaf", 26], bank: ["still-ground", 33],
  ground: ["still-ground", 33, "#3a4a62", "#1c2740"] };
const stillLevel = o => level({ open: true, breath: true, step: "none", skin: FROZEN, ...o });
/* A drum on its stand: a thing to climb on, and a spring once it wakes. */
function village(P) {
  const drum = (x, y) => {
    const plat = { x: x - 40, y: y - 88, w: 80, h: 20, type: "stone", drum: true, power: 1160, squash: 0 };
    P.push(plat);
    return ["drum", x, y, { plat }];
  };
  const hut = (x, y) => P.push({ x: x - 85, y: y - 278, w: 170, h: 24, type: "stone", hut: true });
  const fog = (x, floor) => P.push({ x, y: -500, w: 58, h: floor + 500, type: "wall", broken: false, fog: true });
  return { drum, hut, fog };
}
/* A breeze asleep on the ground; awake, it is an updraft. */
const breeze = (x, y, d) => ["breeze", x, y, { draft: { x: d[0], y: d[1], w: d[2], h: d[3] } }];

/* ------------------------------------------------------- 1. The Cave Mouth */
function caveMouth() {
  const { P, ground, stone, crumble, wall } = pieces();
  ground(-80, 468, 1100); stone(330, 366, 150); stone(1130, 404, 170); stone(1410, 344, 170);
  ground(1660, 468, 700);
  stone(2470, 170, 190); stone(2750, 230, 170); crumble(3000, 290, 130);
  ground(3200, 468, 640); wall(3530, 468);
  stone(3950, 140, 180); stone(4220, 110, 160); crumble(4460, 170, 130); stone(4670, 240, 160);
  ground(4900, 468, 820);
  return stillLevel({
    platforms: P, width: 5640, zones: zones([1e9, STILL]),
    sleepers: [breeze(2180, 468, [2260, 70, 130, 400]), breeze(3650, 468, [3730, 20, 130, 450]), ["deer", 5120, 468]],
    boulders: [[3430, 468]], enemies: [["hush", 1500, 180], ["hush", 4280, 0], ["hush", 5250, 300]],
    bowls: [[700, 468], [1840, 468], [3360, 468], [5000, 468]],
    checkpoints: [{ x: 1740, y: 468 }, { x: 3270, y: 468 }],
    mangoes: [[405, 310], [860, 410], [1215, 346], [1495, 286], [1980, 410], [2325, 300], [2325, 160], [2565, 112], [2835, 172],
      [3065, 232], [3500, 410], [3795, 280], [3795, 120], [4040, 84], [4300, 54], [4525, 112], [4750, 182], [5300, 410]],
    signs: [
      { x: 250, y: 468, text: "No wind. No birds. The leaves have stopped halfway down. He has only the breath he is holding." },
      { x: 590, y: 468, text: "A bowl of trapped wind. Breathe in! When your breath runs out, the petals begin to fall." },
      { x: 2030, y: 468, text: "A little breeze, asleep. Stand by it and press E to give it some of your breath.",
        touch: "A little breeze, asleep. Stand by it and tap Lift to give it some of your breath." },
    ],
    goal: { x: 5540, y: 468 },
  });
}

/* -------------------------------------------- 2. Leaves That Do Not Fall */
function stillLeaves() {
  const { P, ground, stone, crumble } = pieces();
  ground(-80, 468, 1560);
  stone(300, 356, 170); stone(560, 256, 170); crumble(820, 170, 150); stone(1060, 90, 190);
  stone(940, -410, 200);                           // first breeze lands here
  crumble(740, -490, 140); crumble(550, -570, 140); crumble(360, -650, 140); stone(120, -720, 200);
  stone(400, -830, 180); crumble(650, -915, 150); stone(860, -1010, 210);
  stone(720, -1510, 210);                          // second breeze
  crumble(530, -1595, 140); crumble(340, -1680, 140); stone(110, -1760, 190);
  stone(380, -1870, 170); stone(620, -1970, 460);
  return stillLevel({
    platforms: P, width: 1400, top: -2340, vertical: true, zones: zones([1e9, STILL]),
    sleepers: [breeze(1110, 90, [1170, -560, 130, 650]), breeze(920, -1010, [980, -1660, 130, 650]), ["deer", 760, -1970]],
    lesson: { x: 215, y: 468, power: "step" }, enemies: [["hush", 560, -640], ["hush", 330, -1760]],
    bowls: [[700, 468], [1040, -410], [220, -720], [810, -1510], [200, -1760]],
    checkpoints: [{ x: 990, y: -410 }, { x: 760, y: -1510 }],
    mangoes: [[385, 300], [645, 200], [895, 110], [1235, -60], [1235, -220], [1235, -380], [810, -550], [620, -630], [430, -710],
      [280, -780], [490, -890], [725, -975], [1045, -1180], [1045, -1340], [600, -1655], [410, -1740], [300, -1820], [465, -1930]],
    signs: [
      { x: 190, y: 468, text: "Leaves hang where they were falling. Glass and water will hold him. The leaves remember how to fall." },
      { x: 180, y: -720, text: "It is a long way up, and there is one breath between here and there." },
    ],
    goal: { x: 990, y: -1970 },
  });
}

/* ---------------------------------------------------- 3. The Hushed Village */
function hushedVillage() {
  const { P, ground, stone, crumble } = pieces(), { drum, hut, fog } = village(P);
  ground(-80, 468, 1560);
  hut(1040, 468); fog(1330, 468);
  stone(1560, 400, 160); stone(1820, 350, 160);
  ground(2060, 468, 1500);
  hut(2660, 468); stone(2880, 170, 160); fog(3430, 468);
  stone(3640, 400, 160); crumble(3890, 350, 140);
  ground(4120, 468, 1500);
  hut(4620, 468); stone(4850, 130, 160); hut(5120, 468); fog(5400, 468);
  return stillLevel({
    platforms: P, width: 5620, zones: zones([1e9, STILL]),
    sleepers: [["deer", 520, 468], drum(800, 468), ["deer", 1040, 190],
      drum(2400, 468), ["deer", 2660, 190], ["deer", 3180, 468],
      drum(4350, 468), ["deer", 4930, 130], ["deer", 5120, 190]],
    enemies: [["hush", 1800, 200], ["hush", 3800, 200], ["hush", 4980, 330]],
    bowls: [[330, 468], [1220, 468], [2160, 468], [2960, 170], [3300, 468], [4210, 468], [4860, 468], [5300, 468]],
    checkpoints: [{ x: 2230, y: 468 }, { x: 4160, y: 468 }],
    mangoes: [[430, 410], [660, 400], [800, 230], [960, 130], [1120, 130], [1640, 342], [1900, 292], [2400, 220], [2660, 110],
      [2920, 110], [3060, 400], [3720, 342], [3960, 292], [4350, 220], [4620, 120], [4900, 66], [5120, 110], [5250, 400]],
    signs: [
      { x: 230, y: 468, text: "The festival stopped between two drumbeats. Wake everyone, and the fog will lift." },
      { x: 700, y: 468, text: "The drum has half a beat left in it. Give it breath, then jump on." },
    ],
    goal: { x: 5530, y: 468 },
  });
}

/* ------------------------------------------------------- 4. The Still Sea */
function stillSea() {
  const { P, bank, stone, crumble } = pieces();
  bank(-80, 468, 960);
  stone(1030, 420, 220); stone(1420, 376, 210); crumble(1800, 416, 150); stone(2110, 376, 220);
  bank(2490, 460, 640);
  stone(3290, 400, 210); stone(3660, 336, 210); crumble(4030, 296, 150); crumble(4330, 350, 150);
  bank(4640, 450, 600);
  stone(5400, 390, 210); stone(5770, 330, 210); crumble(6140, 380, 150);
  bank(6450, 450, 900);
  return stillLevel({
    platforms: P, width: 7300, zones: zones([1e9, STILL_SEA]),
    chase: { kind: "sea", x: -400, from: 620, on: false, speed: 236 },
    bowls: [[420, 468], [1520, 376], [2760, 460], [3760, 336], [4900, 450], [5870, 330], [6650, 450]],
    checkpoints: [{ x: 2600, y: 460 }, { x: 4760, y: 450 }],
    mangoes: [[560, 410], [1140, 350], [1330, 300], [1620, 300], [1875, 350], [2220, 310], [2900, 400], [3200, 330], [3490, 300],
      [3850, 240], [4105, 230], [4405, 290], [5080, 390], [5500, 320], [5690, 270], [6060, 270], [6215, 310], [6900, 390]],
    signs: [{ x: 260, y: 468, text: "The whole sea is holding its breath. When you run past, it may remember what it was doing. Run!" }],
    goal: { x: 7180, y: 450 },
  });
}

/* --------------------------------------------- 5. The Bottom of the Breath */
function bottomOfTheBreath() {
  const { P, ground, stone, crumble, wall } = pieces(), { drum, fog } = village(P);
  ground(-80, 468, 900); stone(880, 400, 170); crumble(1130, 344, 130); stone(1340, 290, 170);
  crumble(1590, 350, 130); ground(1800, 468, 760); wall(2240, 468);
  stone(2660, 130, 190); stone(2930, 190, 170); crumble(3170, 250, 130);
  ground(3380, 468, 1640); fog(3860, 468);
  return stillLevel({
    platforms: P, width: 4960, zones: zones([1e9, DEEP]), dark: true,
    boss: stillness(4370, 468), arena: { x0: 3980, x1: 4760 },
    sleepers: [breeze(2360, 468, [2440, 20, 130, 450]), drum(3520, 468), ["deer", 3680, 468]],
    bowls: [[560, 468], [1420, 290], [1960, 468], [3010, 190], [3440, 468], [4040, 468], [4700, 468]],
    boulders: [[2050, 468]],
    lamps: [[200, 468], [760, 468], [2100, 468], [3600, 468]],
    checkpoints: [{ x: 1860, y: 468 }, { x: 3410, y: 468 }, { x: 3940, y: 468 }],
    mangoes: [[420, 410], [965, 342], [1195, 286], [1500, 232], [1655, 292], [2200, 410], [2505, 280], [2505, 120], [2755, 74],
      [3090, 134], [3235, 192], [3520, 220]],
    enemies: [["hush", 1240, 190], ["hush", 2200, 330], ["hush", 3040, 60]],
    signs: [
      { x: 300, y: 468, text: "Even his footsteps have gone quiet. The small shadows do not bite. They only take a little breath." },
      { x: 3780, y: 468, text: "The Stillness. It has no face, and it is not angry. There is nothing here to hit." },
    ],
    goal: { x: 4860, y: 468 },
  });
}

/* ----------------------------------------------------------- the Stillness */
/* It drifts towards him; near it he slows and his breath goes faster. Four gifts of
   breath (E, close by) and it remembers it was only ever a held one. */
const GIFT = 45;
function stillness(x, floor) {
  return { kind: "stillness", boss: true, x: x - 60, y: floor - 190, homeX: x - 60, homeY: floor - 190, floor, w: 120, h: 130,
    vx: 0, vy: 0, hp: 4, maxHp: 4, facing: 1, timer: 0, flash: 0, dead: false, bowed: false, state: "sleep", beat: 0 };
}
BOSSES.stillness = {
  name: "The Stillness", cry: "wake", noBar: false,
  reset(e) { Object.assign(e, { x: e.homeX, y: e.homeY, vx: 0, hp: e.maxHp, state: "sleep", timer: 0, beat: 0 }); },
  guard(e) { floater(e.x + e.w / 2, e.y - 6, "Nothing there to hit", "#cfe6f2"); return true; },
  give(e) {
    e.hp--; e.flash = 0.5; e.state = "away"; e.timer = 1.5;
    e.vx = (e.x + e.w / 2 > game.player.x + 18 ? 1 : -1) * 330;
    AudioSys.play("wake", 1, 1 + (e.maxHp - e.hp) * 0.12, e.x);
    burst(e.x + e.w / 2, e.y + e.h / 2, 26, "#dff4ff", 260, 5, -60);
    if (e.hp <= 0) this.beaten(e);
    else showHint(["", "Almost. It is almost warm.", "It leans closer, to listen.", "It takes the breath, and holds it carefully."][e.hp], 2.6);
  },
  beaten(e) { bestBoss(e, "Far above, very quietly, one leaf lands."); },
  update(e, dt) {
    const p = game.player, A = game.level.arena, pcx = p.x + p.w / 2, ecx = e.x + e.w / 2;
    e.flash = Math.max(0, e.flash - dt); e.timer -= dt;
    p.slow = 1;
    if (e.bowed) { e.y -= 26 * dt; return; }
    if (e.state === "sleep") {
      e.y = e.homeY + Math.sin(game.time) * 8;
      if (p.x > A.x0 + 60 && p.grounded) wakeBoss(e, "It turns to him. It does not say anything. Give it what it has not got.", 1.2);
      return;
    }
    if ((e.beat -= dt) <= 0) { e.beat = 1.1 + e.hp * 0.2; AudioSys.play("heartbeat", 0.8, 1, ecx); }
    if (e.state === "away") {
      e.vx *= 1 - 1.2 * dt;
      if (e.timer <= 0) e.state = "drift";
    } else {
      const want = e.timer > 0 ? 0 : clamp(pcx - ecx, -1, 1) * (62 + (e.maxHp - e.hp) * 20);
      e.vx += (want - e.vx) * 2 * dt;
    }
    e.x = clamp(e.x + e.vx * dt, A.x0 + 20, A.x1 - e.w - 20);
    e.y = e.homeY + Math.sin(game.time * 1.3) * 12;
    const near = clamp(1 - Math.abs(pcx - ecx) / 340, 0, 1);
    p.slow = 1 - 0.55 * near;
    if (near > 0.5) p.prana = Math.max(0, p.prana - 13 * near * dt);
  },
  draw(e, cx, feet) {
    const given = 1 - e.hp / e.maxHp, sy = 1 + Math.sin(ambientTime * (1.2 + given)) * 0.03;
    if (e.bowed && e.y < -300) return;
    if (game.fight) {
      ctx.strokeStyle = "rgba(190, 220, 240, 0.3)"; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {                // slow rings: how far the quiet reaches
        const r = 340 * (((ambientTime * 0.12 + i / 3) % 1));
        ctx.globalAlpha = 1 - r / 340;
        ctx.beginPath(); ctx.ellipse(cx, feet - 70, r, r * 0.6, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    glow(cx, feet - 70, 150 + 60 * given, given > 0.4 ? "255, 224, 170" : "170, 205, 240", 0.35 + 0.5 * given + e.flash);
    ctx.save();
    ctx.translate(cx, feet + 26); ctx.scale(2 - sy, sy);
    const seen = e.bowed ? clamp((e.y + 300) / 600, 0, 1) : 0.94;
    ctx.globalAlpha = seen;
    if (!drawMove("stillness-drift", ambientTime * (6 + given * 3), 0, 0, 210)) drawSprite("stillness", 0, 0, 210, false, seen);
    ctx.restore();
    const p = game.player;
    if (game.fight && Math.abs(p.x + 18 - e.x - e.w / 2) < 190) drawAsk(cx, feet - 176, p.prana >= GIFT);
  },
};

addWorld({
  gate: "gate-still", rock: "rock-glass", tint: "#b7cbd0", place: "The Breathless World", story: "world3", done: "And the wind let go",
  art: ["gate-still", "still-ground", "leaf", "glass", "still-hut", "bowl", "deer", "drum", "stillness", "wave", "rock-glass"],
  levels: [
    { name: "The Cave Mouth", pic: "bowl", on: "breath", build: caveMouth, music: "still", amb: null, echo: 0.3 },
    { name: "Leaves That Do Not Fall", pic: "deer", on: "still", build: stillLeaves, music: "still", amb: null, echo: 0.3 },
    { name: "The Hushed Village", pic: "still-hut", on: "still", build: hushedVillage, music: "still", amb: null, echo: 0.2 },
    { name: "The Still Sea", pic: "wave", on: "sea", build: stillSea, music: "still", amb: null, echo: 0.15 },
    { name: "The Bottom of the Breath", pic: "stillness", on: "breath", build: bottomOfTheBreath, music: "still", boss: "hush", amb: null, echo: 0.45 },
  ],
});
