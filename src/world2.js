"use strict";
/* World 2, The Sky Road: no ground anywhere. Every floor is cloud, goose, kite or star,
   and the sun grows larger behind each level. Boss: Rahu. */
const SKY_MORNING = { sky: "clouds", haze: "#e2d6d4" };
const SKY_STORM = { sky: "storm", haze: "#8297a8" };
const SKY_STARS = { sky: "stars", haze: "#4d5a98" };
const SKY_SUN = { sky: "sun", haze: "#ebbfc6" };
/* Painting, then how far down it (in its own pixels) Hanuman's feet go, then which part of its width is floor. */
const CLOUDS = { stone: ["cloud", 40], crumble: ["wisp", 36], mover: ["kite", 8, 0.02, 0.8] };
const STORMS = { ...CLOUDS, stone: ["stormcloud", 40] };
const STARS = { ...CLOUDS, stone: ["star", 8], mover: ["star", 8] };
const skyLevel = o => level({ open: true, fade: true, step: "step-soft", skin: CLOUDS, ...o });

/* ------------------------------------------------------ 1. Above the Mist */
function aboveTheMist() {
  const { P, bank, stone, crumble, mover, wall } = pieces();
  bank(-80, 468, 720); stone(430, 366, 160);
  crumble(700, 416, 130); crumble(890, 372, 130); stone(1090, 330, 170);
  crumble(1330, 380, 120); crumble(1510, 424, 120);
  bank(1690, 456, 560); stone(1840, 346, 150);
  crumble(2310, 404); crumble(2490, 346); crumble(2670, 288); stone(2850, 236, 180);
  crumble(3090, 300); crumble(3270, 368);
  bank(3450, 460, 520); wall(3780, 460);
  mover(4050, 390, 150, 70, 0, 0.9); mover(4350, 330, 150, 0, 60, 1); stone(4610, 280, 140);
  crumble(4810, 330); crumble(4980, 270); mover(5190, 300, 150, 80, 40, 0.8);
  bank(5470, 430, 780);
  return skyLevel({
    platforms: P, width: 6120, zones: zones([1e9, SKY_MORNING]),
    boulders: [[1960, 456], [3640, 460]],
    checkpoints: [{ x: 1790, y: 456 }, { x: 3560, y: 460 }],
    mangoes: [[510, 316], [765, 360], [955, 316], [1175, 276], [1390, 326], [1570, 370], [1915, 290], [2370, 350],
      [2550, 290], [2730, 232], [2940, 180], [3330, 312], [3700, 400], [4125, 320], [4425, 250], [4680, 224], [5040, 214], [5265, 230]],
    enemies: [["hawk", 1150, 220], ["imp", 2100, 250], ["hawk", 2900, 110], ["imp", 3800, 250], ["hawk", 4680, 160], ["imp", 5780, 210]],
    signs: [
      { x: 260, y: 468, text: "He leaned on the wind, and the wind took him this far. Do not look down. Look up!" },
      { x: 590, y: 468, text: "White cloud holds you. Thin blue cloud melts while you stand on it, then gathers again." },
      { x: 3640, y: 460, text: "A hailstone as big as he is. It would go very well with that wall. E lifts it.", touch: "A hailstone as big as he is. It would go very well with that wall. Lift it!" },
      { x: 3900, y: 460, text: "Somebody's kite! It would be rude not to." },
    ],
    goal: { x: 6000, y: 430 },
  });
}

/* ----------------------------------------------------- 2. The Goose Road */
function gooseRoad() {
  const { P, bank, stone, crumble, goose } = pieces();
  const flock = (n, x, y, span, speed) => { for (let i = 0; i < n; i++) goose(x, y, span, speed, i / n); };
  bank(-80, 468, 700);
  flock(3, 560, 410, 1180, 150);
  bank(1720, 456, 440);
  flock(3, 2060, 400, 900, 160);                   // low road ends; change to the high one
  flock(3, 2620, 296, 1000, 150);
  stone(3640, 250, 170);
  bank(3900, 440, 480);
  flock(3, 4300, 380, 760, 190); flock(3, 4800, 270, 700, 150); flock(3, 5250, 350, 860, 190);
  crumble(6150, 360); crumble(6320, 400);
  bank(6500, 440, 640);
  return skyLevel({
    platforms: P, width: 7000, zones: zones([1e9, SKY_MORNING]),
    lesson: { x: 230, y: 468, power: "glide" }, boulders: [[1900, 456], [4120, 440]],
    checkpoints: [{ x: 1830, y: 456 }, { x: 4010, y: 440 }],
    mangoes: [[400, 410], [820, 340], [1080, 340], [1340, 340], [1940, 400], [2300, 330], [2560, 330], [2820, 226],
      [3080, 226], [3340, 226], [3725, 196], [4140, 384], [4560, 310], [4960, 200], [5220, 200], [5560, 280], [5820, 280], [6380, 346]],
    enemies: [["hawk", 1250, 250], ["imp", 2000, 260], ["hawk", 2700, 170], ["imp", 3180, 80], ["hawk", 4700, 180], ["imp", 5500, 120], ["imp", 6760, 220]],
    signs: [
      { x: 420, y: 468, text: "Bar-headed geese fly over the highest mountains in the world. They do not mind passengers." },
      { x: 2090, y: 456, text: "This flock turns north soon. Change birds before it does!" },
    ],
    goal: { x: 6880, y: 440 },
  });
}

/* ----------------------------------------------------- 3. Monsoon Wall */
function monsoonWall() {
  const { P, bank, stone, crumble, mover, wall } = pieces();
  bank(-80, 468, 900);
  stone(900, 400, 190); stone(1180, 340, 190); stone(1460, 400, 190);
  bank(1740, 460, 620); stone(1900, 350, 160);
  crumble(2420, 400); stone(2600, 340, 200); crumble(2860, 290); stone(3030, 240, 200); crumble(3290, 310);
  bank(3480, 440, 700); wall(3965, 440);
  mover(4260, 370, 150, 80, 0, 0.9); stone(4560, 320, 190); mover(4830, 280, 150, 0, 70, 1); stone(5080, 330, 190);
  crumble(5330, 380); bank(5500, 440, 900);
  return skyLevel({
    platforms: P, width: 6280, zones: zones([700, SKY_MORNING], [1e9, SKY_STORM]), skin: STORMS, rain: true,
    // x, width, floor, seconds between strikes, head start
    bolts: [[600, 90, 468, 3.4], [1275, 90, 340, 3.0, 1], [2060, 90, 460, 2.8, 0.4], [2230, 90, 460, 2.8, 1.8], [2700, 90, 340, 3.0, 0.7],
      [3130, 90, 240, 3.0, 2.1], [3720, 90, 440, 2.6], [3900, 90, 440, 2.6, 0.9], [4080, 90, 440, 2.6, 1.8], [4655, 90, 320, 3.0, 0.5],
      [5175, 90, 330, 3.0, 1.9], [5760, 90, 440, 2.4], [5900, 90, 440, 2.4, 0.8], [6040, 90, 440, 2.4, 1.6]],
    boulders: [[3640, 440]],
    checkpoints: [{ x: 1840, y: 460 }, { x: 3560, y: 440 }],
    mangoes: [[600, 410], [995, 340], [1275, 280], [1555, 340], [1980, 294], [2145, 400], [2700, 280], [2920, 230], [3130, 180],
      [3350, 250], [3810, 380], [4090, 380], [4335, 300], [4655, 260], [4905, 190], [5175, 270], [5830, 380], [5970, 380]],
    enemies: [["imp", 1100, 200], ["imp", 1980, 190], ["imp", 2900, 100], ["imp", 3800, 220], ["hawk", 4700, 170], ["imp", 5250, 140], ["imp", 5850, 220]],
    signs: [
      { x: 330, y: 468, text: "The monsoon. Lightning is polite: it lights up its spot for one breath before it lands." },
      { x: 3560, y: 440, text: "Dash through if you must. Nothing can touch you mid-dash, not even the sky." },
    ],
    goal: { x: 6200, y: 440 },
  });
}

/* ----------------------------------------------------- 4. The Star Fields */
function starFields() {
  const { P, bank, stone, crumble, mover, bud } = pieces();
  bank(-80, 468, 620);
  stone(860, 400, 180); stone(1330, 260, 180); stone(1800, 80, 180);
  mover(2180, 180, 180, 0, 120, 0.7); stone(2620, 40, 180); crumble(3060, 160, 180);
  bank(3420, 300, 420);
  stone(4130, 160, 170); stone(4060, -120, 170); stone(4500, -330, 180);
  mover(4980, -260, 180, 150, 0, 0.6); crumble(5480, -200, 180); stone(5900, -80, 200);
  mover(6340, 60, 190, 0, 110, 0.8, 1); stone(6760, 240, 200);
  bank(7120, 420, 640);
  return skyLevel({
    platforms: P, width: 7700, top: -640, grav: 0.5, zones: zones([1e9, SKY_STARS]), skin: STARS,
    checkpoints: [{ x: 3520, y: 300 }, { x: 4580, y: -330 }],
    mangoes: [[420, 330], [935, 300], [1140, 130], [1405, 160], [1620, -10], [1875, -40], [2245, 40], [2460, -90], [2700, -80], [3130, 60],
      [3640, 220], [4200, 60], [4130, -240], [4340, -440], [4580, -450], [5045, -380], [5570, -310], [5995, -190], [6425, -120], [6855, 130]],
    enemies: [["imp", 1500, 60], ["hawk", 2300, -60], ["imp", 3650, 60], ["hawk", 4300, -40], ["imp", 5250, -470], ["hawk", 6200, -120], ["imp", 7350, 190]],
    signs: [{ x: 300, y: 468, text: "Up here the earth has nearly let go. Leap once, then steer. You will come down eventually." }],
    goal: { x: 7560, y: 420 },
  });
}

/* ----------------------------------------------------------- 5. The Shadow */
function theShadow() {
  const { P, bank, stone, crumble, mover, goose, wall } = pieces();
  bank(-80, 468, 760);
  crumble(740, 410); stone(930, 350, 160); crumble(1160, 300); mover(1350, 330, 150, 80, 0, 0.9);
  bank(1680, 450, 460); wall(1960, 450);
  for (let i = 0; i < 3; i++) goose(2060, 390, 900, 160, i / 3);
  stone(2960, 330, 170); crumble(3190, 380);
  bank(3370, 438, 1680);
  return skyLevel({
    platforms: P, width: 4970, zones: zones([1700, SKY_STARS], [1e9, SKY_SUN]), bites: { every: 11, len: 4.5 },
    boss: rahu(4600, 438), arena: { x0: 3990, x1: 4770 },
    bolts: [[1010, 80, 350, 3.4]], boulders: [[1850, 450], [3560, 438]],
    checkpoints: [{ x: 1780, y: 450 }, { x: 3480, y: 438 }, { x: 3880, y: 438 }],
    mangoes: [[420, 400], [800, 350], [1010, 280], [1220, 240], [1425, 260], [1900, 390], [2320, 320], [2580, 320], [2840, 320],
      [3045, 270], [3250, 320], [3680, 370]],
    enemies: [["imp", 560, 240], ["hawk", 1260, 170], ["imp", 1950, 230], ["hawk", 2600, 200], ["imp", 3650, 200]],
    signs: [
      { x: 320, y: 468, text: "Something is eating the light, one slow bite at a time. Your own glow is enough to see by." },
      { x: 3790, y: 438, text: "Rahu, the shadow. The gada goes straight through smoke. But when he bites the sun, he has to chew..." },
    ],
    goal: { x: 4880, y: 438 },
  });
}

/* -------------------------------------------------------------------- Rahu */
/* rest -> charge across (leap or dash) or spit crumbs of sun (bat them back) ->
   bite the sun: dark, and he sinks down to chew. Only then can the gada find him. */
function rahu(x, floor) {
  return { kind: "rahu", boss: true, x, y: floor - 330, homeX: x, homeY: floor - 330, floor, w: 118, h: 96,
    vx: 0, vy: 0, hp: 10, maxHp: 10, facing: -1, timer: 0, flash: 0, dead: false, bowed: false,
    state: "sleep", move: 0, taken: 0, dims: false, side: 1 };
}
BOSSES.rahu = {
  name: "Rahu, who swallows suns", cry: "rahu-growl",
  reset(e) {
    Object.assign(e, { x: e.homeX, y: e.homeY, vx: 0, vy: 0, hp: e.maxHp, state: "sleep", timer: 0, move: 0, dims: false, side: 1, taken: 0 });
  },
  /* true: the blow does nothing */
  guard(e) {
    if (e.state === "chew" || e.state === "hurt") {
      if (++e.taken >= 4) { e.state = "hurt"; e.timer = Math.min(e.timer, 0.25); }
      return false;
    }
    if (e.flash <= 0) { floater(e.x + e.w / 2, e.y - 6, "Only smoke!", "#c9c6ff"); e.flash = 0.01; }
    return !game.projectiles.some(pr => pr.reflected && pr.kind === "ember" && Math.abs(pr.x - e.x - e.w / 2) < 120);
  },
  beaten(e) {
    bestBoss(e, "Rahu: \"I am telling INDRA!\"");
    AudioSys.play("rahu-growl", 1, 1.5, e.x);
  },
  update(e, dt) {
    const p = game.player, A = game.level.arena, pcx = p.x + p.w / 2, ecx = e.x + e.w / 2;
    e.flash = Math.max(0, e.flash - dt);
    e.timer -= dt;
    const angry = e.hp <= e.maxHp / 2;
    const glide = (x, y, k) => { e.x += (x - e.x) * Math.min(1, dt * k); e.y += (y - e.y) * Math.min(1, dt * k); };
    if (e.bowed) {                                 // off to tell tales
      if (e.y > -400) { e.vx += 500 * dt; e.x += e.vx * dt; e.y -= 190 * dt; e.facing = 1; }
      return;
    }
    if (!["charge", "chew"].includes(e.state)) e.facing = pcx >= ecx ? 1 : -1;
    const edge = e.side > 0 ? A.x1 - e.w - 10 : A.x0 + 10;
    if (e.state === "sleep") {
      e.y = e.homeY + Math.sin(game.time * 1.4) * 14;
      if (p.x > A.x0 + 60 && p.grounded) {
        wakeBoss(e, "Rahu: \"That is MY sun. I have an appointment!\"");
        AudioSys.play("rahu-growl", 1, 1, ecx);
      }
    } else if (e.state === "rest") {
      glide(edge, e.floor - 270 + Math.sin(game.time * 3) * 12, 3);
      if (e.timer <= 0) {
        const act = ["charge", "spit", "bite"][e.move++ % 3];
        e.state = act === "charge" ? "aim" : act === "spit" ? "puff" : "rise";
        e.timer = act === "charge" ? 0.85 : act === "spit" ? 0.7 : 1.0;
        if (act === "bite" && angry) for (let i = 0; i < 5; i++) {   // the dark comes up out of the ground on his way to the sun
          const x = i ? A.x0 + 90 + (i - 1) * (A.x1 - A.x0 - 180) / 3 : pcx;
          pillar(e, x, e.floor, i ? 1.0 + i * 0.16 : 0.9, "shadow");
        }
        if (act === "charge") AudioSys.play("rahu-growl", 0.8, 1.2, ecx);
      }
    } else if (e.state === "aim") {                // drops to his height and shakes
      glide(edge, e.floor - e.h - 2, 7);
      if (e.timer <= 0) { e.state = "charge"; e.vx = -e.side * (angry ? 660 : 540); AudioSys.play("elder-leap", 1, 0.8, ecx); }
    } else if (e.state === "charge") {
      e.x += e.vx * dt;
      if (e.side > 0 ? e.x <= A.x0 + 10 : e.x >= A.x1 - e.w - 10) {
        e.side = -e.side; e.vx = 0; e.state = "rest"; e.timer = angry ? 0.7 : 1.1;
      }
    } else if (e.state === "puff") {
      glide(edge, e.floor - 210, 5);
      if (e.timer <= 0) {
        e.state = "rest"; e.timer = angry ? 1.3 : 1.6;
        AudioSys.play("zap", 1, 0.7, ecx);
        for (const spread of angry ? [-170, -60, 60, 170] : [-120, 0, 120]) {
          const t = 1.15 + Math.abs(spread) * 0.0007;
          game.projectiles.push({ kind: "ember", owner: e, x: ecx, y: e.y + e.h * 0.6, r: 13, life: 3,
            vx: (pcx + spread - ecx) / t, vy: (p.y + p.h / 2 - e.y - e.h * 0.6) / t - 310 * t });
        }
      }
    } else if (e.state === "rise") {               // up to the sun, and CHOMP
      glide((A.x0 + A.x1 - e.w) / 2, e.floor - 380, 5);
      if (e.timer <= 0) {
        e.state = "chew"; e.timer = angry ? 2.9 : 3.4; e.dims = true; e.taken = 0;
        AudioSys.play("chomp"); game.shake = 8;
        showHint("He is chewing! Now!", 1.6);
      }
    } else if (e.state === "chew" || e.state === "hurt") {
      glide((A.x0 + A.x1 - e.w) / 2, e.floor - e.h - 4, 4);
      if (e.timer <= 0) {
        e.state = "rest"; e.timer = 1.1; e.dims = false;
        e.side = pcx < (A.x0 + A.x1) / 2 ? 1 : -1;
      }
    }
    if (["charge", "rest", "puff"].includes(e.state) && p.dashSafe <= 0 && overlap(p, { x: e.x + 14, y: e.y + 12, w: e.w - 28, h: e.h - 16 })) hurtPlayer(1, ecx);
  },
  draw(e, cx, feet) {
    const chew = e.state === "chew", s = Math.sin(ambientTime * (chew ? 16 : 3));
    const h = 178, sy = 1 + s * (chew ? 0.06 : 0.02) - (e.flash > 0 ? 0.12 : 0), rot = e.state === "aim" ? Math.sin(ambientTime * 40) * 0.05 : e.state === "charge" ? -0.12 * e.facing : 0;
    glow(cx, feet - 60, 150, chew ? "255, 190, 90" : "80, 70, 190", chew ? 0.8 : 0.5);
    ctx.save();
    ctx.translate(cx - e.facing * 22, feet + 34); ctx.rotate(rot); ctx.scale(2 - sy, sy);
    const wide = e.state === "aim" ? 7 + clamp(1 - e.timer / 0.6, 0, 1) * 5 : e.state === "charge" || e.state === "rise" ? 13 + sway(ambientTime * 10, 5) : sway(ambientTime * 6, 6);
    const moves = drawMove("rahu-loom", wide, 0, 0, h, e.facing > 0, e.flash > 0.02 ? ["#fff3d6", 0.7] : null);
    if (!moves) drawSprite("rahu", 0, 0, h, e.facing > 0);
    if (e.flash > 0.02 && !moves) {
      const c = wash("rahu", "#fff3d6", 0.7), w = c && h * c.width / c.height;
      if (c) { if (e.facing > 0) ctx.scale(-1, 1); ctx.drawImage(c, -w / 2, -h, w, h); }
    }
    ctx.restore();
    if (chew) {                                    // cheeks full of daylight
      for (let i = 0; i < 3; i++) glow(cx + e.facing * (34 + 12 * Math.sin(ambientTime * 9 + i)), feet - 44 + i * 12, 26, "255, 220, 120", 0.9);
      ctx.font = `700 17px ${FONT}`; ctx.textAlign = "center";
      inkText("munch munch", cx, feet - 158 + s * 3, "#ffe6a8");
    }
  },
};

addWorld({
  gate: "gate-sky", rock: "rock-storm", tint: "#7f9fc0", place: "The Sky Road", story: "world2", done: "Then the sky went white",
  art: ["gate-sky", "cloudbank", "cloud", "wisp", "star", "kite", "stormcloud", "goose-up", "goose-down", "imp", "hawk", "rock-storm", "rahu", "ember"],
  levels: [
    { name: "Above the Mist", pic: "cloud", on: "clouds", build: aboveTheMist, music: "sky", amb: "amb-wind" },
    { name: "The Goose Road", pic: "goose-up", on: "clouds", build: gooseRoad, music: "sky", amb: "amb-wind" },
    { name: "Monsoon Wall", pic: "imp", on: "storm", build: monsoonWall, music: "storm", amb: "amb-rain" },
    { name: "The Star Fields", pic: "star", on: "stars", build: starFields, music: "stars", amb: null, echo: 0.25 },
    { name: "The Shadow", pic: "rahu", on: "sun", build: theShadow, music: "storm", amb: "amb-wind" },
  ],
});
