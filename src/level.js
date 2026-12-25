"use strict";
/* The level kit, and World 1, Kishkindha, as plain data. Worlds 2 to 6 are in world2.js
   and so on. y grows downwards; platform y is the surface Hanuman stands on.
   Levels are copied by the playtester, so they hold data only, never functions.
   After any change run: node tools/playtest.js */
const WORLDS = [], LEVELS = [], BOSSES = {};
function addWorld(w) {
  WORLDS.push(w);
  w.first = LEVELS.length;
  w.levels.forEach((lv, i) => LEVELS.push({ echo: 0.06, ...lv, world: w, n: i + 1 }));
}
const VIEW_W = 960, VIEW_H = 540;
const GRAV = 2050;

/* Skies. trees are the species seen behind the path. */
const DAWN = { sky: "dawn-hills", haze: "#b9d3bf", trees: ["banyan", "palm", "bamboo", "banana"] };
const LAKE = { sky: "lotus-lake", haze: "#bcd9d2", trees: ["palm", "pillar", "banana", "palm"] };
const SHADE = { sky: "jungle-dawn", haze: "#6f9c8c", trees: ["banyan", "bamboo", "banyan", "pillar"] };
const GOLD = { sky: "golden-temples", haze: "#e3bd8c", trees: ["pillar", "palm", "pillar", "banyan"] };
const DUSK = { sky: "banyan-dusk", haze: "#6f8fa8", trees: ["banyan"] };
const HALL = { sky: "sunken-hall", haze: "#3f6a6c", trees: ["pillar"] };
const zones = (...list) => list.map(([to, z]) => ({ to, ...z }));

/* Platform types: ground, wall and glaze (the great gada breaks it) are solid, everything else is one-way.
   crumble falls after a moment; lotus and mover drift; bud is a spring; bank is a long
   floating floor; goose flies from x to x + span and starts again. */
function pieces() {
  const P = [];
  const add = o => { P.push(o); return o; };
  const drift = (type, h) => (x, y, w, rx, ry, speed, phase = 0) =>
    add({ x, y, w, h, type, ox: x, oy: y, rx, ry, speed, phase, dx: 0, dy: 0 });
  return {
    P,
    ground: (x, y, w) => add({ x, y, w, h: VIEW_H - y + 80, type: "ground" }),
    stone: (x, y, w = 150) => add({ x, y, w, h: 26, type: "stone" }),
    branch: (x, y, w = 210) => add({ x, y, w, h: 20, type: "branch" }),
    crumble: (x, y, w = 120) => add({ x, y, w, h: 24, type: "crumble", state: "idle", timer: 0, oy: y }),
    lotus: (x, y, range, speed, phase = 0) => drift("lotus", 22)(x, y, 140, range, 8, speed, phase),
    mover: drift("mover", 24),
    bud: (x, y, power = 1080) => add({ x, y, w: 84, h: 20, type: "bud", power, squash: 0 }),
    bank: (x, y, w) => add({ x, y, w, h: 40, type: "bank" }),
    goose: (x, y, span, speed = 150, phase = 0) => add({ x, y, w: 104, h: 22, type: "goose", ox: x, oy: y,
      span, speed, phase, dip: 0, dx: 0, dy: 0 }),
    wall: (x, floor) => add({ x, y: 90, w: 58, h: floor - 90, type: "wall", broken: false }),
  };
}

const ENEMY = { hawk: [2, 56, 44], wasp: [2, 50, 38], "bronze-cobra": [4, 52, 74], ram: [3, 76, 60], crow: [2, 50, 40], boar: [3, 76, 54],
  firebird: [2, 54, 46], coal: [2, 50, 50], scorpion: [3, 72, 52], bee: [2, 44, 36], cobra: [3, 52, 74], langur: [3, 52, 74], imp: [2, 50, 46], hush: [1, 46, 44],
  guard: [9, 56, 78], clockbird: [9, 64, 50] };
const FLIERS = new Set(["bee", "imp", "hush", "clockbird", "hawk", "wasp", "crow", "firebird", "coal"]);
const SOLID = new Set(["ground", "wall", "glaze"]);
/* y is a flier's own height, or the floor under anything that stands. */
function foe(kind, x, y) {
  const [hp, w, h] = ENEMY[kind], top = FLIERS.has(kind) ? y : y - h;
  return { kind, x, y: top, homeX: x, homeY: top, vx: 0, vy: 0, hp, maxHp: hp, facing: -1,
    timer: Math.random() * 1.5, flash: 0, dead: false, w, h, mode: "", clock: 0 };
}
function langurElder(x, floor) {
  return { kind: "elder", boss: true, x, y: floor - 116, homeX: x, homeY: floor - 116, w: 92, h: 116,
    vx: 0, vy: 0, hp: 12, maxHp: 12, facing: -1, timer: 0, flash: 0, dead: false,
    bowed: false, state: "sleep", move: 0 };
}
/* Fills in defaults so each level only lists what it uses. */
function level(o) {
  const L = { top: 0, vertical: false, dark: false, spawn: { x: 120, y: 468 }, hazards: [],
    vines: [], drafts: [], lamps: [], boulders: [], enemies: [], signs: [], boss: null, arena: null,
    grav: 1, bolts: [], skin: {}, bites: null,
    breath: false, sleepers: [], bowls: [], chase: null, pools: [], jets: [], props: [],
    chance: false, great: false, thunder: false,
    dir: 1, low: false, noDash: false, noGada: false, pots: [], lesson: null, forget: false, ...o };
  if (L.lesson) L.lesson = { ...L.lesson, taken: false };
  L.walls = L.platforms.filter(p => p.type === "wall");
  L.checkpoints = [L.spawn, ...o.checkpoints].map((c, i) => ({ ...c, lit: i === 0 }));
  L.mangoes = o.mangoes.map(([x, y]) => ({ x, y, taken: false }));
  L.vines = L.vines.map(([ax, ay, len, angle]) => ({ ax, ay, len, angle, angVel: 0 }));
  L.lamps = L.lamps.map(([x, y]) => ({ x, y, lit: false }));
  L.boulders = L.boulders.map(([x, y]) => ({ homeX: x, homeY: y, x, y: y - 27, vx: 0, vy: 0,
    r: 27, state: "idle", respawn: 0, spin: 0 }));
  L.bolts = L.bolts.map(([x, w, y1, every, phase = 0]) => ({ x, w, y1, every, phase, on: false }));
  L.pots = L.pots.map(([x, y, broken], i) => ({ x, y, broken, i }));
  L.jets = L.jets.map(([x, y, h, every, phase = 0]) => ({ x, y, h, every, phase, on: false }));
  for (const q of L.pools) L.platforms.push({ x: q.x, y: q.y, w: q.w, h: 26, type: "water" });
  L.sleepers = L.sleepers.map(([kind, x, y, more]) => ({ kind, x, y, awake: false, t: 0, ...more }));
  L.bowls = L.bowls.map(([x, y]) => ({ x, y, empty: 0 }));
  L.enemies = L.enemies.map(e => foe(...e));
  if (L.boss) L.enemies.push(L.boss);
  return L;
}

/* ------------------------------------------------------- 1. The First Leap */
function firstLeap() {
  const { P, ground, stone, branch, crumble, lotus, wall } = pieces();
  // dawn clearing: run, jump, bonk
  ground(-80, 468, 1240);
  stone(430, 372, 170); branch(720, 300, 220); stone(1010, 384);
  // thorn hollow: crumbling stone, first cobra
  crumble(1205, 400); crumble(1385, 352);
  ground(1520, 468, 700);
  stone(1660, 366, 160); branch(1900, 292);
  // lotus pond
  ground(2220, 468, 240);
  lotus(2560, 428, 110, 0.55); stone(2830, 372, 140); lotus(3060, 420, 120, 0.7, 2.1);
  ground(3340, 468, 420);
  // banyan canopy: vines over a thorn bed
  ground(3760, 492, 900);
  branch(3820, 356, 230); branch(4240, 330, 230); stone(4520, 400);
  // the cracked wall wants a boulder
  ground(4660, 468, 900);
  stone(4880, 364); branch(5320, 330, 200); wall(5140, 468);
  // temple steps
  stone(5620, 404); crumble(5810, 348); crumble(5980, 300);
  ground(6130, 438, 950);
  branch(6300, 318, 220); stone(6560, 356);
  return level({
    platforms: P, width: 7000,
    zones: zones([2240, DAWN], [3780, LAKE], [5560, SHADE], [1e9, GOLD]),
    hazards: [
      { x: 1150, y: 502, w: 380, h: 60, kind: "thorns" },
      { x: 2460, y: 498, w: 880, h: 70, kind: "water" },
      { x: 3920, y: 486, w: 560, h: 54, kind: "thorns" },
    ],
    vines: [[3980, 54, 320, 0.35], [4400, 44, 340, -0.3]],
    checkpoints: [{ x: 2320, y: 468 }, { x: 4740, y: 468 }, { x: 6220, y: 438 }],
    mangoes: [[500, 322], [820, 250], [1080, 334], [1440, 300], [1740, 316], [2000, 242],
      [2380, 410], [2620, 372], [2900, 322], [3120, 364], [3520, 408], [3920, 306], [4340, 280],
      [4590, 350], [5000, 314], [5280, 246], [5880, 296], [6050, 250], [6400, 268], [6630, 306]],
    boulders: [[4900, 468], [6360, 438]],
    enemies: [["bee", 950, 330], ["cobra", 1830, 468], ["bee", 2700, 300], ["bee", 3180, 320],
      ["langur", 4330, 330], ["cobra", 5450, 468], ["bee", 5750, 280], ["langur", 6390, 318],
      ["cobra", 6520, 438]],
    // `touch` replaces `text` when the on-screen buttons are in use
    signs: [
      { x: 300, y: 468, text: "A / D to run. Space to leap. Hold it to leap higher!",
        touch: "Slide the left stick to run. Hold Jump to leap higher!" },
      { x: 640, y: 468, text: "J swings the gada. Shift is a tail-dash, and nothing can touch you mid-dash.",
        touch: "Gada to bonk. Dash slips you past danger, nothing can touch you mid-dash." },
      { x: 860, y: 468, text: "Bees overhead? Hold W and press J: the gada whirls all the way round.",
        touch: "Bees overhead? Push the stick up and swing: the gada whirls all the way round." },
      { x: 1080, y: 468, text: "Thorns below, crumbling stone above. Keep moving, little one." },
      { x: 1600, y: 468, text: "A cobra spits ahead. Swing the gada at the venom to send it back!" },
      { x: 2262, y: 468, text: "A diya shrine. Its light remembers you. F heals a petal with prana.",
        touch: "A diya shrine. Its light remembers you. Heal mends a petal with prana." },
      { x: 3420, y: 468, text: "Leap into a hanging vine to grab it. Pump A / D, then Space to fly off!",
        touch: "Leap into a hanging vine to grab it. Pump the stick, then Jump to fly off!" },
      { x: 4830, y: 468, text: "That wall is cracked... E lifts a boulder. J or E throws it!",
        touch: "That wall is cracked... Lift a boulder, then Gada to throw it!" },
    ],
    goal: { x: 6780, y: 438 },
  });
}

/* ---------------------------------------------------------- 2. Lotus Lake */
function lotusLake() {
  const { P, ground, stone, branch, lotus, bud, mover } = pieces();
  ground(-80, 468, 700);
  lotus(720, 428, 60, 0.7); bud(990, 440);
  stone(1120, 236, 160); branch(1400, 250); lotus(1720, 420, 110, 0.8, 1);
  bud(2000, 440); stone(2130, 220); stone(2350, 330, 140);
  ground(2500, 468, 420);
  lotus(3000, 424, 70, 0.9); lotus(3290, 424, 100, 0.8, 2);
  bud(3560, 440); bud(3760, 340); stone(3930, 180); branch(4180, 260, 200); lotus(4430, 410, 50, 0.8);
  ground(4620, 468, 500);
  branch(4840, 330, 200);
  mover(5190, 410, 130, 0, 70, 1); mover(5440, 370, 130, 90, 0, 0.9, 1); lotus(5700, 420, 50, 0.8);
  ground(5880, 448, 700);
  return level({
    platforms: P, width: 6500, zones: zones([1e9, LAKE]),
    hazards: [[620, 1880], [2920, 1700], [5120, 760]].map(([x, w]) => ({ x, y: 498, w, h: 70, kind: "water" })),
    boulders: [[2760, 468], [4800, 468]],
    checkpoints: [{ x: 2620, y: 468 }, { x: 4720, y: 468 }],
    mangoes: [[400, 410], [790, 360], [1032, 300], [1032, 210], [1200, 186], [1500, 200], [1790, 350],
      [2042, 230], [2205, 170], [2420, 280], [3070, 360], [3602, 260], [3802, 170], [4005, 130],
      [4280, 210], [4940, 280], [5255, 330], [5505, 310]],
    enemies: [["bee", 1300, 180], ["bee", 1880, 260], ["cobra", 2830, 468], ["bee", 3180, 290],
      ["bee", 4120, 170], ["langur", 4920, 330], ["cobra", 5000, 468], ["bee", 5400, 240],
      ["cobra", 6120, 448]],
    signs: [
      { x: 480, y: 468, text: "Lotus buds are springy. Land on a closed bud and it throws you to the treetops!" },
      { x: 2540, y: 468, text: "The lake is wide, but the pads always drift back. Wait for them." },
    ],
    goal: { x: 6300, y: 448 },
  });
}

/* ------------------------------------------------------ 3. The Great Banyan */
function greatBanyan() {
  const { P, ground, stone, branch, crumble } = pieces();
  ground(-80, 468, 1560);
  stone(230, 360); branch(470, 255, 230); branch(800, 160, 220);
  // first breath of Vayu
  branch(690, -330, 200); branch(1110, -400, 220);
  branch(800, -500, 200); crumble(610, -600); branch(320, -690, 220); stone(110, -800, 160);
  // a vine across the hollow
  branch(700, -1010, 250);
  // second breath
  stone(1160, -1330, 140); branch(690, -1600, 230);
  crumble(500, -1700); crumble(300, -1790); branch(80, -1880, 190);
  stone(520, -2090, 440);
  return level({
    platforms: P, width: 1400, top: -2440, vertical: true, trunk: 640,
    zones: zones([1e9, DUSK]), lesson: { x: 210, y: 468, power: "leap" },
    vines: [[430, -1240, 300, 0.3]],
    drafts: [{ x: 960, y: -480, w: 130, h: 650 }, { x: 990, y: -1740, w: 140, h: 760 }],
    checkpoints: [{ x: 1250, y: -400 }, { x: 790, y: -1010 }, { x: 790, y: -1600 }],
    mangoes: [[300, 310], [585, 200], [910, 105], [1025, -40], [1025, -200], [790, -380], [1220, -455],
      [670, -650], [430, -740], [190, -850], [520, -1010], [1060, -1200], [1230, -1385],
      [1060, -1560], [560, -1750], [165, -1935], [362, -2060]],
    enemies: [["bee", 620, 120], ["langur", 760, -330], ["bee", 500, -560], ["langur", 420, -690],
      ["bee", 1080, -1500], ["bee", 700, -1760], ["langur", 90, -1880]],
    signs: [
      { x: 330, y: 468, text: "Up, all the way up. If you slip, the tree catches you on the last safe branch." },
      { x: 190, y: -1880, text: "The top is too high for an ordinary leap. Hold S, then Space.", touch: "The top is too high for an ordinary leap. Stick down, then Jump." },
      { x: 870, y: 160, text: "Feel that? The wind is your father. Step into it and let him lift you." },
    ],
    goal: { x: 850, y: -2090 },
  });
}

/* ----------------------------------------------------- 4. The Sunken Temple */
function sunkenTemple() {
  const { P, ground, stone, branch, crumble, mover, wall } = pieces();
  ground(-80, 468, 900);
  crumble(880, 400); crumble(1070, 370);
  ground(1240, 468, 620); wall(1740, 468);
  ground(1860, 468, 300);
  mover(2230, 390, 130, 0, 80, 1); mover(2470, 330, 130, 80, 0, 0.9); stone(2770, 330, 150);
  ground(3000, 468, 560); stone(3150, 350); wall(3460, 468);
  stone(3790, 210); crumble(4000, 230); crumble(4160, 310);
  ground(4300, 468, 500);
  mover(4870, 410, 120, 0, 70, 1.1); mover(5070, 310, 120, 0, 70, 1.1, 2); crumble(5260, 310);
  ground(5420, 438, 900); branch(5560, 318, 200);
  return level({
    platforms: P, width: 6240, dark: true, zones: zones([1e9, HALL]),
    hazards: [[810, 440], [2150, 860], [3550, 760], [4790, 640]].map(([x, w]) => ({ x, y: 502, w, h: 60, kind: "thorns" })),
    lamps: [[330, 468], [640, 468], [1300, 468], [1600, 468], [2845, 330], [3070, 468], [3225, 350],
      [3865, 210], [4560, 468], [5480, 438], [5760, 438]],
    checkpoints: [{ x: 1980, y: 468 }, { x: 4400, y: 468 }],
    boulders: [[1380, 468], [3250, 350]],
    mangoes: [[480, 400], [940, 340], [1130, 310], [1560, 390], [2295, 290], [2535, 270], [2845, 270],
      [3120, 410], [3682, 300], [3865, 150], [4060, 175], [4220, 250], [4930, 310], [5130, 210],
      [5320, 250], [5660, 262]],
    enemies: [["cobra", 700, 468], ["cobra", 1500, 468], ["bee", 2640, 210], ["cobra", 3340, 468],
      ["bee", 4080, 120], ["cobra", 4680, 468], ["bee", 5180, 180], ["langur", 5640, 318], ["cobra", 5860, 438]],
    signs: [
      { x: 230, y: 468, text: "Under the roots, an old temple sleeps. The little lamps wake as you pass." },
      { x: 1290, y: 468, text: "Listen for the hiss before you see the hood." },
      { x: 3545, y: 468, text: "No lotus down here to throw him. He can do that himself now: S and Space.", touch: "No lotus down here to throw him. He can do that himself now: stick down and Jump." },
    ],
    goal: { x: 6080, y: 438 },
  });
}

/* ------------------------------------------------------ 5. The Elder's Court */
function eldersCourt() {
  const { P, ground, stone, branch, crumble, lotus, mover } = pieces();
  ground(-80, 468, 760);
  crumble(740, 390); mover(960, 330, 130, 70, 0, 1); stone(1180, 250, 140);
  branch(1560, 110, 200); branch(1840, 210, 180);
  ground(1980, 468, 500); branch(2160, 330, 200);
  lotus(2560, 425, 60, 0.9); lotus(2790, 432, 20, 0.7, 1); stone(3230, 330, 130);
  ground(3400, 438, 1680);
  const elder = langurElder(4480, 438);
  return level({
    platforms: P, width: 4970, zones: zones([1e9, GOLD]), boss: elder, arena: { x0: 4010, x1: 4740 },
    hazards: [{ x: 680, y: 502, w: 1300, h: 60, kind: "thorns" }, { x: 2480, y: 498, w: 920, h: 70, kind: "water" }],
    drafts: [{ x: 1380, y: 40, w: 130, h: 460 }],
    vines: [[3040, 0, 300, 0.3]], boulders: [[2130, 468], [3600, 438]],
    checkpoints: [{ x: 2070, y: 468 }, { x: 3520, y: 438 }, { x: 3920, y: 438 }],
    mangoes: [[420, 400], [800, 330], [1020, 270], [1250, 195], [1445, 280], [1445, 150], [1660, 55],
      [1930, 155], [2260, 275], [2630, 350], [2842, 300], [2842, 200], [3040, 330], [3295, 275], [3640, 370]],
    enemies: [["cobra", 540, 468], ["bee", 1080, 180], ["langur", 1640, 110], ["cobra", 2330, 468],
      ["langur", 2240, 330], ["bee", 2700, 260], ["cobra", 3760, 438]],
    signs: [{ x: 3840, y: 438, text: "The langur elder guards the door. Leap his ground wave, bat back his mangoes." }],
    goal: { x: 4860, y: 438 },
  });
}

addWorld({
  place: "Kishkindha", story: "world1", done: "Next, the sky",
  levels: [
    { name: "The First Leap", pic: "bee", on: "dawn-hills", build: firstLeap, music: "leap", amb: "amb-jungle", echo: 0.05 },
    { name: "Lotus Lake", pic: "lotus", on: "lotus-lake", build: lotusLake, music: "lake", amb: "amb-lake" },
    { name: "The Great Banyan", pic: "banyan", on: "dawn-hills", build: greatBanyan, music: "banyan", amb: "amb-wind" },
    { name: "The Sunken Temple", pic: "temple-door", on: "sunken-hall", build: sunkenTemple, music: "temple", amb: "amb-cave", echo: 0.42 },
    { name: "The Elder's Court", pic: "langur", on: "golden-temples", build: eldersCourt, music: "court", amb: "amb-jungle", echo: 0.12 },
  ],
});
