"use strict";
/* Level data for Baby Hanuman: Jungle of Kishkindha. */
const VIEW_W = 960, VIEW_H = 540;
const WORLD_W = 8000;
const GRAV = 2050;

/* ------------------------------------------------------------------- level */
/* Platform types: ground (solid), stone/branch (one-way), crumble, lotus
   (moving, one-way), wall (solid, breakable by boulder). */
function buildLevel() {
  const P = [];
  const ground = (x, y, w) => P.push({ x, y, w, h: VIEW_H - y + 80, type: "ground" });
  const stone = (x, y, w = 150) => P.push({ x, y, w, h: 26, type: "stone" });
  const branch = (x, y, w = 210) => P.push({ x, y, w, h: 20, type: "branch" });
  const crumble = (x, y, w = 120) =>
    P.push({ x, y, w, h: 24, type: "crumble", state: "idle", timer: 0, oy: y });
  const lotus = (x, y, range, speed, phase) =>
    P.push({ x, y, w: 140, h: 22, type: "lotus", ox: x, oy: y, range, speed, phase, dx: 0, dy: 0 });

  /* 1. Dawn clearing — learn to run, jump, bonk */
  ground(-80, 468, 1240);
  stone(430, 372, 170);
  branch(720, 300, 220);
  stone(1010, 384, 150);

  /* 2. Thorn hollow — crumbling stone over thorns, first cobra */
  crumble(1205, 400);
  crumble(1385, 352);
  ground(1520, 468, 700);
  stone(1660, 366, 160);
  branch(1900, 292, 210);

  /* 3. Lotus pond — moving lotus pads over water */
  ground(2220, 468, 240);               // diya island
  lotus(2560, 428, 110, 0.55, 0);
  stone(2830, 372, 140);
  lotus(3060, 420, 120, 0.7, 2.1);
  ground(3340, 468, 420);

  /* 4. Banyan canopy — vine swings over a thorn bed, langur above */
  ground(3760, 492, 900);
  branch(3820, 356, 230);
  branch(4240, 330, 230);
  stone(4520, 400, 150);

  /* 5. The cracked shrine wall — boulder puzzle */
  ground(4660, 468, 900);
  stone(4880, 364, 150);
  branch(5320, 330, 200);
  const wall = { x: 5140, y: 90, w: 58, h: 378, type: "wall", broken: false };
  P.push(wall);

  /* 6. Temple steps — everything together, then the door */
  stone(5620, 404, 150);
  crumble(5810, 348);
  crumble(5980, 300);
  ground(6130, 438, 1950);
  branch(6300, 318, 220);
  stone(6560, 356, 150);

  /* 7. The elder's court, then the door */
  const elder = { kind: "elder", x: 7560, y: 438 - 116, homeX: 7560, homeY: 438 - 116,
    w: 92, h: 116, vx: 0, vy: 0, hp: 12, maxHp: 12, facing: -1, timer: 0, flash: 0,
    dead: false, bowed: false, state: "sleep", move: 0 };

  return {
    elder,
    arena: { x0: 7040, x1: 7770 },
    platforms: P,
    wall,
    hazards: [
      { x: 1150, y: 502, w: 380, h: 60, kind: "thorns" },
      { x: 2460, y: 498, w: 880, h: 70, kind: "water" },
      { x: 3920, y: 486, w: 560, h: 54, kind: "thorns" },
    ],
    vines: [
      { ax: 3980, ay: 54, len: 320, angle: 0.35, angVel: 0 },
      { ax: 4400, ay: 44, len: 340, angle: -0.3, angVel: 0 },
    ],
    checkpoints: [
      { x: 120, y: 468, lit: true },
      { x: 2320, y: 468, lit: false },
      { x: 4740, y: 468, lit: false },
      { x: 6220, y: 438, lit: false },
      { x: 6970, y: 438, lit: false },
    ],
    mangoes: [
      [500, 322], [820, 250], [1080, 334], [1440, 300], [1740, 316],
      [2000, 242], [2380, 410], [2620, 372], [2900, 322], [3120, 364],
      [3520, 408], [3920, 306], [4340, 280], [4590, 350], [5000, 314],
      [5280, 246], [5880, 296], [6050, 250], [6400, 268], [6630, 306],
    ].map(([x, y]) => ({ x, y, taken: false })),
    boulders: [
      { homeX: 4900, homeY: 468 },
      { homeX: 6360, homeY: 438 },
    ].map(b => ({ ...b, x: b.homeX, y: b.homeY - 26, vx: 0, vy: 0,
                  r: 27, state: "idle", respawn: 0, spin: 0 })),
    enemies: [
      { kind: "bee", x: 950, y: 330 },
      { kind: "cobra", x: 1830, y: 468 },
      { kind: "bee", x: 2700, y: 300 },
      { kind: "bee", x: 3180, y: 320 },
      { kind: "langur", x: 4330, y: 330 },
      { kind: "cobra", x: 5450, y: 468 },
      { kind: "bee", x: 5750, y: 280 },
      { kind: "langur", x: 6390, y: 318 },
      { kind: "cobra", x: 6520, y: 438 },
    ].map(e => ({ ...e, homeX: e.x, homeY: e.y, vx: 0, vy: 0,
                  hp: e.kind === "bee" ? 2 : 3, maxHp: e.kind === "bee" ? 2 : 3,
                  facing: -1, timer: Math.random() * 1.5, flash: 0, dead: false,
                  w: e.kind === "bee" ? 44 : 52, h: e.kind === "bee" ? 36 : 74 }))
     .map(e => e.kind === "bee" ? e : { ...e, y: e.y - e.h, homeY: e.homeY - e.h })
     .concat(elder),
    // `touch` replaces `text` when the on-screen buttons are in use
    signs: [
      { x: 300, y: 468, text: "A / D to run. Space to leap. Hold it to leap higher!",
        touch: "Slide the left stick to run. Hold Jump to leap higher!" },
      { x: 640, y: 468, text: "J swings the gada. Shift is a tail-dash, and nothing can touch you mid-dash.",
        touch: "Gada to bonk. Dash slips you past danger, nothing can touch you mid-dash." },
      { x: 1080, y: 468, text: "Thorns below, crumbling stone above. Keep moving, little one." },
      { x: 1600, y: 468, text: "A cobra spits ahead. Swing the gada at the venom to send it back!" },
      { x: 2262, y: 468, text: "A diya shrine. Its light remembers you. F heals a petal with prana.",
        touch: "A diya shrine. Its light remembers you. Heal mends a petal with prana." },
      { x: 3420, y: 468, text: "Leap into a hanging vine to grab it. Pump A / D, then Space to fly off!",
        touch: "Leap into a hanging vine to grab it. Pump the stick, then Jump to fly off!" },
      { x: 4830, y: 468, text: "That wall is cracked... E lifts a boulder. J or E throws it!",
        touch: "That wall is cracked... Lift a boulder, then Gada to throw it!" },
      { x: 6880, y: 438, text: "The langur elder guards the door. Leap his ground wave, bat back his mangoes." },
    ],
    goal: { x: 7880, y: 438 },
  };
}

