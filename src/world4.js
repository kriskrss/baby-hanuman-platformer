"use strict";
/* World 4, The Hall of Boons: every god gives him something, and he tries it on at full
   speed. Each level switches on one gift. Boss: Airavata, who only wants to play. */
const RIVER = { sky: "river", haze: "#a0d2c9" };
const LAMPS = { sky: "lamps", haze: "#345b69" };
const FORGE = { sky: "forge", haze: "#e0c29c" };
const RAINBOW = { sky: "rainbow", haze: "#c6dee0" };
const MARBLE = { stone: ["marble", 18], crumble: ["marble", 18], mover: ["marble", 18], pan: ["marble", 18],
  ground: ["marble-floor", 14, "#c9ab7c", "#7d5f42", 0.09, 0.91, 76] };
const boonLevel = o => level({ open: true, step: "step-stone", skin: MARBLE, ...o });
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
    enemies: [["wasp", 900, 150], ["wasp", 1560, 110], ["wasp", 2440, 110], ["wasp", 3330, 200], ["wasp", 4800, 100], ["wasp", 5250, 100]],
    signs: [
      { x: 260, y: 320, text: "Varuna, lord of the waters: \"No river will ever hurt you, small one. Run on mine, if you are quick!\"" },
      { x: 560, y: 320, text: "Keep running and the water holds you. Slow down and you sink: then Space swims you up.",
        touch: "Keep running and the water holds you. Slow down and you sink: then Jump swims you up." },
    ],
    goal: { x: 6060, y: 320 },
  });
}

/* --------------------------------------------------- 2. The House of Lamps */
function houseOfLamps() {
  const { P, ground, stone, crumble, mover } = pieces();
  const door = (x, floor) => P.push({ x, y: -300, w: 50, h: floor + 300, type: "wall", broken: false, door: true });
  ground(-80, 468, 1570); stone(700, 336, 160); stone(980, 216, 160); door(1330, 468);
  stone(1520, 390, 160); stone(1770, 300, 160); crumble(2010, 350, 130);
  ground(2220, 468, 1140); P.push({ x: 2665, y: 90, w: 58, h: 378, type: "wall", broken: false }); stone(2500, 340, 150); stone(2740, 220, 160); door(3220, 468);
  mover(3440, 390, 150, 60, 0, 0.9); stone(3700, 300, 160); stone(3480, 190, 150); crumble(3930, 360, 130);
  ground(4140, 468, 1300); stone(4380, 340, 150); stone(4620, 220, 150); stone(4860, 330, 150); door(5120, 468);
  return boonLevel({
    platforms: P, width: 5440, zones: zones([1e9, LAMPS]), dark: true, chance: true, boulders: [[620, 468], [2430, 468]],
    lamps: [[430, 468], [780, 336], [1060, 216], [1850, 300], [2350, 468], [2820, 220], [3080, 468], [3555, 190], [4260, 468], [4695, 220], [4935, 330]],
    checkpoints: [{ x: 1430, y: 468 }, { x: 2280, y: 468 }, { x: 4200, y: 468 }],
    mangoes: [[560, 410], [700, 280], [940, 160], [1200, 410], [1600, 330], [1770, 240], [2075, 292], [2575, 282], [2900, 160],
      [3515, 320], [3480, 130], [3780, 242], [3995, 300], [4455, 282], [4560, 160], [4800, 240], [5040, 410]],
    enemies: [["bronze-cobra", 1180, 468], ["wasp", 1650, 220], ["bronze-cobra", 2960, 468], ["wasp", 2650, 130], ["wasp", 3700, 180], ["bronze-cobra", 4560, 468], ["wasp", 4780, 130]],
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
    platforms: P, width: 5680, zones: zones([1e9, FORGE]), lesson: { x: 340, y: 468, power: "giant" },
    jets: [[2990, 468, 190, 2.6], [3140, 468, 190, 2.6, 0.5], [3290, 468, 190, 2.6, 1.0], [5050, 468, 190, 2.4], [5180, 468, 190, 2.4, 1.2], [5310, 468, 190, 2.4]],
    checkpoints: [{ x: 1290, y: 468 }, { x: 2830, y: 468 }, { x: 4380, y: 468 }],
    mangoes: [[520, 410], [990, 130], [1140, 280], [850, 280], [1500, 300], [1790, 220], [1985, 110], [2230, 70], [2510, 90], [2670, 240],
      [3065, 410], [3215, 410], [3740, 250], [3965, 330], [4150, 230], [4660, 260], [5000, 100], [5115, 410], [5245, 410]],
    enemies: [["guard", 520, 468], ["guard", 1500, 468], ["guard", 1790, 468], ["clockbird", 3730, 400], ["clockbird", 4140, 400],
      ["guard", 4660, 468], ["clockbird", 5000, 60]],
    signs: [
      { x: 250, y: 468, text: "Vishvakarma, who builds for the gods: \"Nothing I have made in here can harm you. Go on, jump on somebody's hat.\"" },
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
    platforms: P, width: 4760, top: -640, spawn: { x: 120, y: -300 }, zones: zones([1500, LAMPS], [1e9, RIVER]), great: true, boulders: [[1780, 468], [4240, 468]],
    props: [["gold", 330, -300, 90], ["gold", 1100, -300, 76], ["gold", 180, -60, 86], ["gold", 1120, 190, 80], ["gold", 200, 468, 100],
      ["gold", 760, 468, 90], ["gold", 2760, 468, 96], ["gold", 3200, 468, 90], ["gold", 3660, 468, 90], ["gold", 4420, 468, 110]],
    checkpoints: [{ x: 160, y: 468 }, { x: 1700, y: 468 }, { x: 2660, y: 468 }, { x: 4150, y: 468 }],
    mangoes: [[330, -360], [640, -200], [900, -360], [1100, -120], [960, 60], [700, -120], [480, 330], [700, 130], [1000, 130],
      [500, 410], [980, 410], [1400, 410], [2040, 330], [2250, 270], [2455, 330], [3100, 410], [3300, 410], [3645, 270], [4300, 410]],
    enemies: [["ram", 420, -60], ["bronze-cobra", 740, 190], ["ram", 950, 468], ["bronze-cobra", 1350, 468], ["ram", 2850, 468],
      ["bronze-cobra", 3230, 468], ["ram", 3330, 468], ["ram", 3640, 330], ["bronze-cobra", 4350, 468]],
    signs: [
      { x: 230, y: -300, text: "Kubera, lord of treasure: \"Take the big gada. No, the BIG one. Mind the blue glaze, it is only decoration.\"" },
      { x: 440, y: -300, text: "Leap over the blue floor, hold down and swing: S and J together.", touch: "Leap over the blue floor, pull the stick down and swing the gada." },
    ],
    goal: { x: 4640, y: 468 },
  });
}

/* ---------------------------------------------------- 5. The Rainbow Gate */
function rainbowGate() {
  const { P, bank, stone, crumble, goose, wall } = pieces();
  bank(-80, 468, 960);
  stone(960, 170, 190); stone(1240, 230, 160); crumble(1480, 300);
  bank(1700, 456, 640); wall(2060, 456); stone(2430, 150, 190);
  for (let i = 0; i < 3; i++) goose(2640, 210, 760, 160, i / 3);
  bank(3480, 446, 460); stone(4010, 140, 180); crumble(4270, 220);
  bank(4470, 440, 340); bank(4960, 440, 860); bank(6300, 440, 600);
  bank(5800, 440, 560); P[P.length - 1].after = true;          // forms once Airavata is happy
  return boonLevel({
    platforms: P, width: 6800, zones: zones([1e9, RAINBOW]), skin: { ...CLOUDS, bank: ["cloudbank", 62] }, step: "step-soft", fade: true, thunder: true,
    boulders: [[1880, 456], [3650, 446]],
    bolts: [[780, 100, 468, 2.3], [2220, 100, 456, 2.3, 0.8], [3830, 100, 446, 2.3, 1.5]],
    boss: airavata(5560, 440), arena: { x0: 4960, x1: 5820, open: true },
    checkpoints: [{ x: 1790, y: 456 }, { x: 3560, y: 446 }, { x: 4600, y: 440 }],
    mangoes: [[480, 410], [780, 300], [780, 160], [1055, 110], [1320, 172], [1545, 240], [1950, 400], [2220, 280], [2220, 150], [2525, 90],
      [2900, 130], [3160, 130], [3830, 280], [3830, 140], [4100, 80], [4330, 160], [4700, 380]],
    enemies: [["wasp", 1980, 210], ["wasp", 2600, 60], ["wasp", 3050, 20], ["wasp", 4100, 40]],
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
    vx: 0, vy: 0, hp: 3, maxHp: 3, facing: -1, timer: 0, flash: 0, dead: false, bowed: false, state: "sleep",
    look: -1, turn: 0, step: 0, stride: 0, trunk: 0, ear: 0, sink: 0, lean: 0 };
}
/* His limbs follow what he is doing: legs by distance walked, the rest eased. */
function moveLimbs(e, dt) {
  const near = (a, b, k) => a + (b - a) * Math.min(1, dt * k), s = e.state, speed = Math.abs(e.vx);
  e.look += clamp(e.facing - e.look, -7 * dt, 7 * dt);
  e.stride = near(e.stride, s === "fall" ? 0.5 : speed < 12 ? 0 : clamp(0.16 + speed / 1100, 0, 0.5), 8);
  e.step += s === "fall" ? 16 * dt : e.stride > 0.02 ? e.vx * e.facing * Math.PI / (2 * e.stride * 100) * dt : 0;
  e.trunk = near(e.trunk, e.bowed ? 0.25 + 0.2 * Math.sin(game.time * 2) : { aim: 0.95, spout: 1, teeter: 0.75, fall: 1, charge: 0.45, ride: 0.6 }[s] || 0, 6);
  e.ear = near(e.ear, { aim: 1, spout: 1, charge: 0.7, teeter: 0.9, fall: 1 }[s] || 0.15, 7);
  e.sink = near(e.sink, e.bowed ? 1 : s === "aim" ? 0.16 : 0, 5);
  e.lean = near(e.lean, s === "teeter" ? e.edge * (0.16 + 0.05 * Math.sin(game.time * 11)) : s === "fall" ? e.lean + e.vx * 0.012 : s === "charge" ? e.facing * 0.035 : 0, 7);
}
BOSSES.airavata = {
  name: "Airavata", cry: "trumpet",
  reset(e) { Object.assign(e, { x: e.homeX, y: e.homeY, vx: 0, vy: 0, hp: e.maxHp, state: "sleep", timer: 0, facing: -1, turn: 0 }); },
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
    moveLimbs(e, dt);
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
      if (e.timer <= 0 && more && e.turn++ % 2 === 0) {   // he remembers whose clouds these are
        e.state = "spout"; e.timer = 1.5; AudioSys.play("trumpet", 1, 0.9, ecx);
        for (const [i, off] of [0, -170, 170, ...(more > 1 ? [-340, 340] : [])].entries()) {
          const x = pcx + off;
          if (x > A.x0 + 30 && x < A.x1 - 30) pillar(e, x, e.floor, 0.95 + Math.ceil(i / 2) * 0.2, "water");
        }
      } else if (e.timer <= 0) { e.state = "aim"; e.timer = 0.75 - more * 0.1; AudioSys.play("trumpet", 0.8, 1.15, ecx); }
    } else if (e.state === "spout") {
      e.vx *= 1 - 5 * dt;
      if (e.timer <= 0) { e.state = "rest"; e.timer = 0.5; }
    } else if (e.state === "aim") {
      e.vx *= 1 - 5 * dt;
      if (e.timer <= 0) { e.state = "charge"; e.vx = e.facing * 160; }
    } else if (e.state === "charge") {             // three tons take a moment to get going
      e.vx += (e.facing * (500 + more * 50) - e.vx) * 4.5 * dt;
      if (Math.random() < dt * 30) burst(ecx - e.facing * 60, e.floor, 1, "#ffffff", 120, 6, 120);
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
    const s = 196 / 680, look = Math.sign(e.look || -1) * Math.max(0.2, Math.abs(e.look)), breath = Math.sin(ambientTime * 1.7);
    const walk = Math.min(1, e.stride * 4), bob = Math.sin(e.step * 2) * 7 * walk, sink = e.sink * 112 - bob - breath * 2, flail = e.state === "fall" || e.state === "teeter";
    if (e.state === "ride") drawSprite("cloud", cx, feet + 50, 86);
    const part = (name, wx, wy, px, py, rot, k = 1, far = false) => {   // px, py: the joint, in the painting's own pixels
      const img = far ? wash(name, "#4a4a66", 0.34) : SPRITES[name];
      if (!img || !(img.width || img.naturalWidth)) return;
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(rot); ctx.scale(k / 0.66, k / 0.66); ctx.drawImage(img, -px, -py); ctx.restore();
    };
    /* A leg swings forward in the air and back along the ground. */
    const leg = (name, x, px, py, phase, far) => {
      const a = e.step + phase, paw = e.state === "aim" && phase === LEGS.front ? Math.max(0, Math.sin(ambientTime * 15)) : 0;
      const kick = flail ? Math.sin(ambientTime * 17 + phase) * 0.22 : 0;
      const fold = e.sink > 0.4 ? (name === "ele-front" ? 0.5 : -0.35) * e.sink : 0;
      part(name, x, (name === "ele-front" ? 335 : 350) + (far ? -10 : 0) - Math.max(0, Math.cos(a)) * 46 * walk - paw * 26 + e.sink * 26, px, py, Math.sin(a) * e.stride + kick + paw * 0.35 + fold, 1, far);
    };
    if (e.state !== "fall") { ctx.fillStyle = "rgba(20, 22, 40, 0.2)"; ctx.beginPath(); ctx.ellipse(cx, e.floor + 5, 92, 8, 0, 0, TAU); ctx.fill(); }
    ctx.save();
    const pivot = e.state === "teeter" ? e.edge * 62 : 0;
    ctx.translate(cx + pivot, feet + 5); ctx.rotate(e.state === "fall" ? clamp(e.lean, -1.1, 1.1) : e.lean); ctx.translate(-pivot, 0);
    ctx.scale(-look * s, s * (1 - e.flash * 0.5)); ctx.translate(-600, -690);
    part("ele-tail", 925, 205 + sink, 10, 6, -0.25 + Math.sin(ambientTime * 2.3) * 0.18 - e.stride * 0.8, 0.95);
    leg("ele-hind", 762, 71, 58, LEGS.hindFar, true); leg("ele-front", 452, 60, 54, LEGS.frontFar, true);
    leg("ele-hind", 828, 71, 58, LEGS.hind, false); leg("ele-front", 548, 60, 54, LEGS.front, false);
    // the trunk is one painting cut in slices, each a little more bent than the last
    const trunk = SPRITES["ele-trunk"];
    if (ready(trunk)) {
      const n = 14, h = trunk.naturalHeight / n, k = 0.86 / 0.66;
      ctx.save(); ctx.translate(268, 268 + sink); ctx.scale(k, k); ctx.rotate(0.1);
      for (let i = 0; i < n; i++) {
        ctx.rotate(e.trunk * (i < 9 ? 0.21 : 0.1) + Math.sin(ambientTime * (1.5 + e.trunk * 5) - i * 0.34) * (0.018 + e.trunk * 0.03) - e.stride * 0.05 * (1 - e.trunk));
        ctx.drawImage(trunk, 0, i * h, trunk.naturalWidth, Math.min(h + 5, trunk.naturalHeight - i * h), -44, 0, trunk.naturalWidth, Math.min(h + 5, trunk.naturalHeight - i * h));
        ctx.translate(0, h);
      }
      ctx.restore();
    }
    part("ele-body", 165, 13 + sink, 0, 0, Math.sin(e.step) * 0.012 * walk);
    const flapping = Math.sin(ambientTime * (2 + e.ear * 9)) * (0.05 + e.ear * 0.13);
    ctx.save(); ctx.translate(446, 88 + sink); ctx.scale(0.82 + e.ear * 0.2 + flapping, 1); part("ele-ear", 0, 0, 14, 40, -0.12 - e.ear * 0.28 + flapping, 0.86); ctx.restore();
    ctx.restore();
  },
};
const LEGS = { hind: 0, front: -Math.PI / 2, hindFar: Math.PI, frontFar: Math.PI / 2 };   // an elephant's walk: one foot after another

addWorld({
  gate: "gate-boon", rock: "rock-bronze", tint: "#c9a56a", place: "The Hall of Boons", story: "world4", done: "Everything!",
  art: ["gate-boon", "marble-floor", "marble", "gear", "gold", "clockbird", "guard", "lampstand", "ele-body", "ele-front", "ele-hind", "ele-trunk", "ele-ear", "ele-tail", "wasp", "bronze-cobra", "ram", "rock-bronze", "ember", "cloudbank", "cloud", "wisp", "goose-up", "goose-down"],
  levels: [
    { name: "The River Court", pic: "tortoise", on: "river", build: riverCourt, music: "river", amb: "amb-lake" },
    { name: "The House of Lamps", pic: "lampstand", on: "lamps", build: houseOfLamps, music: "lamps", amb: null, echo: 0.35 },
    { name: "The Maker's Forge", pic: "gear", on: "forge", build: makersForge, music: "forge", amb: null, echo: 0.12 },
    { name: "The Treasury", pic: "gold", on: "lamps", build: treasury, music: "river", amb: null, echo: 0.22 },
    { name: "The Rainbow Gate", pic: "guard", on: "rainbow", build: rainbowGate, music: "forge", boss: "sumo", amb: "amb-wind" },
  ],
});
