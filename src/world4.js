"use strict";
/* World 4, The Hall of Boons: every god gives him something, and he tries it on at full
   speed. Each level switches on one gift. Boss: Airavata, who only wants to play. */
const RIVER = { sky: "river", haze: "#cfe9e2", trees: [] };
const LAMPS = { sky: "lamps", haze: "#24424c", trees: [] };
const FORGE = { sky: "forge", haze: "#f3d2a4", trees: [] };
const RAINBOW = { sky: "rainbow", haze: "#dcebf0", trees: [] };
const MARBLE = { stone: ["marble", 18], crumble: ["marble", 18], mover: ["marble", 18], pan: ["marble", 18],
  ground: ["marble-floor", 14, "#c9ab7c", "#7d5f42", 0.09, 0.91, 76] };
const boonLevel = o => level({ open: true, gate: true, step: "step-stone", skin: MARBLE, ...o });
/* Solid marble with an underside: ceilings, thick floors, hanging walls. */
const beams = P => (x, y, w, h) => P.push({ x, y, w, h, type: "ground", beam: true });

/* ------------------------------------------------------ 1. The River Court */
function riverCourt() {
  const { P, ground, stone } = pieces(), beam = beams(P);
  ground(-80, 320, 720); ground(640, 505, 1240);
  beam(1180, -200, 70, 600);
  ground(1880, 320, 420); ground(2300, 505, 1700);
  beam(2680, -200, 70, 600); beam(3160, 390, 220, 115); beam(3560, -200, 70, 600);
  ground(4000, 320, 460); stone(4110, 210, 150);
  ground(4460, 505, 1100);
  ground(5560, 320, 700);
  return boonLevel({
    platforms: P, width: 6180, spawn: { x: 120, y: 320 }, zones: zones([1e9, RIVER]),
    pools: [{ x: 640, y: 345, w: 1240 }, { x: 2300, y: 345, w: 1700 }, { x: 4460, y: 345, w: 1100 }],
    checkpoints: [{ x: 1980, y: 320 }, { x: 4080, y: 320 }],
    mangoes: [[420, 260], [820, 290], [1000, 290], [1215, 455], [1420, 440], [1640, 290], [2060, 250], [2480, 290], [2715, 455],
      [2920, 430], [3270, 340], [3440, 450], [3595, 455], [3800, 290], [4185, 150], [4700, 290], [4960, 450], [5240, 290], [5800, 260]],
    enemies: [["bee", 900, 150], ["imp", 1560, 110], ["imp", 2440, 110], ["bee", 3330, 200], ["imp", 4800, 100], ["imp", 5250, 100]],
    signs: [
      { x: 260, y: 320, text: "Varuna, lord of the waters: \"No river will ever hurt you, small one. Run on mine, if you are quick!\"" },
      { x: 560, y: 320, text: "Keep running and the water holds you. Slow down and you sink: then Space swims you up." },
    ],
    goal: { x: 6060, y: 320 },
  });
}

/* --------------------------------------------------- 2. The House of Lamps */
function houseOfLamps() {
  const { P, ground, stone, crumble, mover } = pieces();
  const door = (x, floor) => P.push({ x, y: -300, w: 50, h: floor + 300, type: "wall", broken: false, door: true });
  ground(-80, 468, 1500); stone(700, 336, 160); stone(980, 216, 160); door(1330, 468);
  stone(1520, 390, 160); stone(1770, 300, 160); crumble(2010, 350, 130);
  ground(2220, 468, 1140); stone(2500, 340, 150); stone(2740, 220, 160); door(3220, 468);
  mover(3440, 390, 150, 60, 0, 0.9); stone(3700, 300, 160); stone(3480, 190, 150); crumble(3930, 360, 130);
  ground(4140, 468, 1300); stone(4380, 340, 150); stone(4620, 220, 150); stone(4860, 330, 150); door(5120, 468);
  return boonLevel({
    platforms: P, width: 5440, zones: zones([1e9, LAMPS]), dark: true, chance: true,
    lamps: [[430, 468], [780, 336], [1060, 216], [1850, 300], [2350, 468], [2820, 220], [3080, 468], [3555, 190], [4260, 468], [4695, 220], [4935, 330]],
    checkpoints: [{ x: 1430, y: 468 }, { x: 2280, y: 468 }, { x: 4200, y: 468 }],
    mangoes: [[560, 410], [700, 280], [940, 160], [1200, 410], [1600, 330], [1770, 240], [2075, 292], [2575, 282], [2900, 160],
      [3515, 320], [3480, 130], [3780, 242], [3995, 300], [4455, 282], [4560, 160], [4800, 240], [5040, 410]],
    enemies: [["cobra", 1180, 468], ["bee", 1650, 220], ["cobra", 2960, 468], ["bee", 2650, 130], ["bee", 3700, 180], ["cobra", 4560, 468], ["bee", 4780, 130]],
    signs: [
      { x: 230, y: 468, text: "Yama, keeper of last things: \"Welcome! You are not on my list. Do mind the step. Everybody does, eventually.\"" },
      { x: 340, y: 468, text: "\"Light every lamp and the doors open. And if you should fall, once, I shall look the other way.\"" },
    ],
    goal: { x: 5330, y: 468 },
  });
}

/* --------------------------------------------------- 3. The Maker's Forge */
function makersForge() {
  const { P, ground, stone } = pieces();
  const wheel = (cx, cy, r, speed, n) => {
    for (let i = 0; i < n; i++) P.push({ x: cx + r - 60, y: cy, w: 120, h: 24, type: "pan", cx, cy, r, speed, phase: i / n * Math.PI * 2, dx: 0, dy: 0, hub: i === 0 });
  };
  ground(-80, 468, 860);
  wheel(990, 340, 145, 0.62, 4);
  ground(1220, 468, 760); stone(1900, 170, 170); stone(2150, 130, 160);
  wheel(2510, 300, 160, -0.6, 4);
  ground(2760, 468, 860);
  stone(3890, 390, 150);
  ground(4300, 468, 1500); stone(4900, 160, 200);
  return boonLevel({
    platforms: P, width: 5680, zones: zones([1e9, FORGE]),
    jets: [[2990, 468, 190, 2.6], [3140, 468, 190, 2.6, 0.5], [3290, 468, 190, 2.6, 1.0], [5050, 468, 190, 2.4], [5180, 468, 190, 2.4, 1.2], [5310, 468, 190, 2.4]],
    checkpoints: [{ x: 1290, y: 468 }, { x: 2830, y: 468 }, { x: 4380, y: 468 }],
    mangoes: [[520, 410], [990, 130], [1140, 280], [850, 280], [1500, 300], [1790, 220], [1985, 110], [2230, 70], [2510, 90], [2670, 240],
      [3065, 410], [3215, 410], [3740, 250], [3965, 330], [4150, 230], [4660, 260], [5000, 100], [5115, 410], [5245, 410]],
    enemies: [["guard", 520, 468], ["guard", 1500, 468], ["guard", 1790, 468], ["clockbird", 3730, 400], ["clockbird", 4140, 400],
      ["guard", 4660, 468], ["clockbird", 5000, 60]],
    signs: [
      { x: 250, y: 468, text: "Vishvakarma, who builds for the gods: \"No made thing can harm you now. Go on, jump on somebody's hat.\"" },
      { x: 1340, y: 468, text: "The bronze guards take their work seriously. Their helmets are very springy." },
      { x: 2880, y: 468, text: "The furnace, however, is only fire. Fire has not promised anything." },
    ],
    goal: { x: 5560, y: 468 },
  });
}

/* -------------------------------------------------------- 4. The Treasury */
function treasury() {
  const { P, ground, stone, crumble } = pieces(), beam = beams(P);
  const glaze = (x, y, w = 160, h = 50) => P.push({ x, y, w, h, type: "glaze", broken: false });
  const seal = (x, floor) => { beam(x, -300, 90, floor + 90); glaze(x, floor - 210, 90, 105); glaze(x, floor - 105, 90, 105); };
  beam(-80, -300, 640, 50); glaze(560, -300); beam(720, -300, 480, 50);
  beam(-80, -60, 960, 50); glaze(880, -60); beam(1040, -60, 160, 50);
  beam(-80, 190, 480, 50); glaze(400, 190); beam(560, 190, 640, 50);
  beam(1200, -900, 80, 1140);
  ground(-80, 468, 1900); seal(1480, 468);
  stone(1960, 390, 160); crumble(2190, 330); stone(2380, 390, 150);
  ground(2600, 468, 1500); seal(2950, 468); seal(3420, 468);
  stone(3560, 330, 170); glaze(3800, 418, 90, 50); seal(3890, 468);
  ground(4100, 468, 800);
  return boonLevel({
    platforms: P, width: 4760, top: -640, spawn: { x: 120, y: -300 }, zones: zones([1500, LAMPS], [1e9, RIVER]), great: true,
    props: [["gold", 330, -300, 90], ["gold", 1100, -300, 76], ["gold", 180, -60, 86], ["gold", 1120, 190, 80], ["gold", 200, 468, 100],
      ["gold", 760, 468, 90], ["gold", 2760, 468, 96], ["gold", 3200, 468, 90], ["gold", 3660, 468, 90], ["gold", 4420, 468, 110]],
    checkpoints: [{ x: 160, y: 468 }, { x: 1700, y: 468 }, { x: 2660, y: 468 }, { x: 4150, y: 468 }],
    mangoes: [[330, -360], [640, -200], [900, -360], [1100, -120], [960, 60], [700, -120], [480, 330], [700, 130], [1000, 130],
      [500, 410], [980, 410], [1400, 410], [2040, 330], [2250, 270], [2455, 330], [3100, 410], [3300, 410], [3645, 270], [4300, 410]],
    enemies: [["langur", 420, -60], ["cobra", 740, 190], ["langur", 950, 468], ["cobra", 1350, 468], ["langur", 2850, 468],
      ["cobra", 3230, 468], ["langur", 3330, 468], ["langur", 3640, 330], ["cobra", 4350, 468]],
    signs: [
      { x: 230, y: -300, text: "Kubera, lord of treasure: \"Take the big gada. No, the BIG one. Mind the blue glaze, it is only decoration.\"" },
      { x: 440, y: -300, text: "Leap over the blue floor, hold down and swing: S and J together.", touch: "Leap over the blue floor, pull the stick down and swing the gada." },
    ],
    goal: { x: 4640, y: 468 },
  });
}

/* ---------------------------------------------------- 5. The Rainbow Gate */
function rainbowGate() {
  const { P, bank, stone, crumble, goose } = pieces();
  bank(-80, 468, 960);
  stone(960, 170, 190); stone(1240, 230, 160); crumble(1480, 300);
  bank(1700, 456, 640); stone(2430, 150, 190);
  for (let i = 0; i < 3; i++) goose(2640, 210, 760, 160, i / 3);
  bank(3480, 446, 460); stone(4010, 140, 180); crumble(4270, 220);
  bank(4470, 440, 340); bank(4960, 440, 860); bank(6300, 440, 600);
  bank(5800, 440, 560); P[P.length - 1].after = true;          // forms once Airavata is happy
  return boonLevel({
    platforms: P, width: 6800, zones: zones([1e9, RAINBOW]), skin: { ...CLOUDS, bank: ["cloudbank", 62] }, step: "step-soft", fade: true, thunder: true,
    bolts: [[780, 100, 468, 2.3], [2220, 100, 456, 2.3, 0.8], [3830, 100, 446, 2.3, 1.5]],
    boss: airavata(5560, 440), arena: { x0: 4960, x1: 5820, open: true },
    checkpoints: [{ x: 1790, y: 456 }, { x: 3560, y: 446 }, { x: 4600, y: 440 }],
    mangoes: [[480, 410], [780, 300], [780, 160], [1055, 110], [1320, 172], [1545, 240], [1950, 400], [2220, 280], [2220, 150], [2525, 90],
      [2900, 130], [3160, 130], [3830, 280], [3830, 140], [4100, 80], [4330, 160], [4700, 380]],
    enemies: [["imp", 1980, 210], ["bee", 2600, 60], ["imp", 3050, 20], ["bee", 4100, 40]],
    signs: [
      { x: 260, y: 468, text: "Indra, who is trying to say sorry: \"My thunder will not hurt you again. In fact, stand on the bright spot.\"" },
      { x: 4720, y: 440, text: "Airavata, the white elephant. He does not want to fight. He wants to PLAY. Who falls off the cloud first?" },
    ],
    goal: { x: 6660, y: 440 },
  });
}

/* ---------------------------------------------------------------- Airavata */
/* Sumo on a cloud. He charges to the edge and teeters there; that is the moment to push.
   His charge costs no petals, but the cloud has two ends. Three falls and he is happy. */
function airavata(x, floor) {
  return { kind: "airavata", boss: true, x: x - 75, y: floor - 112, homeX: x - 75, homeY: floor - 112, floor, w: 150, h: 112,
    vx: 0, vy: 0, hp: 3, maxHp: 3, facing: -1, timer: 0, flash: 0, dead: false, bowed: false, state: "sleep" };
}
BOSSES.airavata = {
  name: "Airavata", cry: "trumpet",
  reset(e) { Object.assign(e, { x: e.homeX, y: e.homeY, vx: 0, vy: 0, hp: e.maxHp, state: "sleep", timer: 0, facing: -1 }); },
  guard(e) {
    const p = game.player, away = p.x + 18 < e.x + e.w / 2 ? 1 : -1;
    if (["fall", "ride", "sleep"].includes(e.state)) return true;
    e.flash = 0.15; game.freeze = 0.05; game.shake = Math.max(game.shake, 5);
    AudioSys.play("gada-hit", 1, 0.8, e.x);
    game.impacts.push({ x: e.x + e.w / 2 - away * 60, y: e.y + 50, life: 1, turn: Math.random(), big: e.state === "teeter" });
    if (e.state === "teeter" && away === e.edge) {
      e.state = "fall"; e.vx = away * 260; e.vy = -260;
      AudioSys.play("trumpet", 1, 0.8, e.x);
      floater(e.x + e.w / 2, e.y - 20, "Wheee!", "#ffe6a8");
    } else e.vx += away * 150;
    return true;
  },
  beaten(e) {
    e.x = e.homeX; e.y = e.homeY; e.facing = -1;
    bestBoss(e, "Airavata sits down in the cloud and laughs until his bells ring.");
    AudioSys.play("trumpet", 1, 1.1, e.x);
  },
  update(e, dt) {
    const p = game.player, A = game.level.arena, pcx = p.x + p.w / 2, ecx = e.x + e.w / 2, more = e.maxHp - e.hp;
    e.flash = Math.max(0, e.flash - dt); e.timer -= dt;
    if (e.bowed) return;
    if (e.state === "sleep") {
      if (p.x > A.x0 + 60 && p.grounded) { wakeBoss(e, "He bows politely. Then he lowers his head...", 1.2); AudioSys.play("trumpet", 1, 1, ecx); }
      return;
    }
    if (e.state === "fall") {
      e.vy += 1500 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.y > VIEW_H + 160) {
        if (--e.hp <= 0) { this.beaten(e); return; }
        e.state = "ride"; e.timer = 1.6; e.x = (A.x0 + A.x1 - e.w) / 2;
        showHint(e.hp === 2 ? "A small cloud brings him back. Again! Again!" : "One more! He is having a wonderful day.", 2.4);
      }
      return;
    }
    if (e.state === "ride") {                      // set down again by a helpful cloud
      e.y = e.homeY - 420 * Math.max(0, e.timer / 1.6) ** 1.5; e.vx = 0;
      if (e.timer <= 0) { e.y = e.homeY; e.state = "rest"; e.timer = 0.7; game.shake = 6; AudioSys.play("elder-land", 0.8, 1, ecx); }
      return;
    }
    if (e.state === "rest") {
      e.facing = pcx >= ecx ? 1 : -1;
      e.vx += (e.facing * 70 - e.vx) * 3 * dt;
      if (e.timer <= 0) { e.state = "aim"; e.timer = 0.75 - more * 0.1; AudioSys.play("trumpet", 0.8, 1.15, ecx); }
    } else if (e.state === "aim") {
      e.vx *= 1 - 5 * dt;
      if (e.timer <= 0) { e.state = "charge"; e.vx = e.facing * (480 + more * 50); }
    } else if (e.state === "teeter") {
      e.vx = 0;
      if (e.timer <= 0) { e.state = "rest"; e.timer = 1.1 - more * 0.2; }
    }
    e.x += e.vx * dt;
    const lo = A.x0 - 20, hi = A.x1 - e.w + 20;
    if (e.x < lo || e.x > hi) {
      const side = e.x < lo ? -1 : 1;
      e.x = clamp(e.x, lo, hi); e.vx = 0;
      if (e.state === "charge") { e.state = "teeter"; e.edge = side; e.timer = 1.7 - more * 0.15; showHint("He is teetering! Give him a push!", 1.3); }
    }
    if (e.state !== "teeter" && overlap(p, { x: e.x + 10, y: e.y + 8, w: e.w - 20, h: e.h }) && p.dashSafe <= 0 && p.hurtTimer <= 0) {
      const d = pcx >= ecx ? 1 : -1, hard = e.state === "charge";
      p.vx = d * (hard ? 760 : 380); p.vy = hard ? -380 : -200; p.hurtTimer = hard ? 0.4 : 0.2;
      if (hard) { AudioSys.voice("v-hurt"); AudioSys.play("elder-land", 0.8, 1.3, ecx); game.shake = 8; }
    }
  },
  draw(e, cx, feet) {
    const run = e.state === "charge", tip = e.state === "teeter" ? Math.sin(ambientTime * 12) * 0.06 + e.edge * 0.1 : e.state === "fall" ? e.vx * 0.0016 : 0;
    const bob = run ? Math.abs(Math.sin(ambientTime * 14)) * 10 : 0, sy = 1 + Math.sin(ambientTime * 2) * 0.012 - (e.state === "aim" ? 0.07 : 0) - e.flash * 0.6 - (e.bowed ? 0.12 : 0);
    if (e.state === "ride") drawSprite("cloud", cx, feet + 50, 86);
    ctx.save();
    ctx.translate(cx + (tip && e.edge ? e.edge * 50 : 0), feet + 6 - bob); ctx.rotate(tip); ctx.translate(tip && e.edge ? -e.edge * 50 : 0, 0); ctx.scale(2 - sy, sy);
    drawSprite(run || e.state === "aim" || e.bowed ? "airavata-charge" : "airavata", 0, 0, 196, e.facing > 0);
    ctx.restore();
  },
};

addWorld({
  place: "The Hall of Boons", story: "world4", done: "Everything!",
  blurb: "The gods owe the wind an apology, and they give it to his son. Seven presents, one small boy, and nobody has told him to be careful.",
  art: ["marble-floor", "marble", "gear", "gold", "clockbird", "guard", "lampstand", "airavata", "airavata-charge", "cloudbank", "cloud", "wisp", "goose-up", "goose-down", "imp"],
  levels: [
    { name: "The River Court", build: riverCourt, music: "river", amb: "amb-lake" },
    { name: "The House of Lamps", build: houseOfLamps, music: "lamps", amb: null, echo: 0.35 },
    { name: "The Maker's Forge", build: makersForge, music: "forge", amb: null, echo: 0.12 },
    { name: "The Treasury", build: treasury, music: "river", amb: null, echo: 0.22 },
    { name: "The Rainbow Gate", build: rainbowGate, music: "forge", boss: "sumo", amb: "amb-wind" },
  ],
});
