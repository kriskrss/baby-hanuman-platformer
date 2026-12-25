"use strict";
/* World 5, The Hermits' Grove: he has every power there is and is five years old. The
   first level invites him to break things; what he breaks stays broken (save.broken).
   Then he loses one power a level, and mends all of it. Boss: his own reflection. */
const GROVE = { sky: "ashram", haze: "#e9d3b0", trees: ["banyan", "banana", "bamboo", "palm"] };
const MOON = { sky: "moon", haze: "#33486f", trees: ["banyan", "bamboo"] };
const WOOD = { stone: ["straw", 26], crumble: ["bridge", 28], mover: ["bridge", 28] };
const groveLevel = o => level({ skin: WOOD, zones: zones([1e9, GROVE]), ...o });
/* Water in every gap between grounds. */
function moats(P, from = 0) {
  const g = P.filter(f => f.type === "ground").sort((a, b) => a.x - b.x), out = [];
  for (let i = 1; i < g.length; i++) {
    const x = g[i - 1].x + g[i - 1].w, w = g[i].x - x;
    if (w > 2 && x > from) out.push({ x, y: 500, w, h: 70, kind: "water" });
  }
  return out;
}
const POTS = [[420, 468], [490, 468], [870, 190], [930, 190], [1040, 468], [1330, 468], [1400, 468], [1800, 468], [1950, 360],
  [2020, 360], [2320, 468], [2560, 440], [2880, 468], [3020, 190], [3080, 190], [3560, 150], [3630, 150], [4300, 440], [4890, 440]];
/* The grove itself, walked twice: once loudly, once home. */
function grove() {
  const { P, ground, stone, branch, crumble } = pieces();
  const hut = (x, y) => P.push({ x: x - 85, y: y - 278, w: 170, h: 24, type: "stone", hut: "hut" });
  ground(-80, 468, 1180); ground(1230, 468, 1200);
  P.push({ x: 2470, y: 440, w: 190, h: 24, type: "branch", plank: true });
  ground(2700, 468, 1300); ground(4130, 440, 1500);
  hut(900, 468); stone(630, 380, 120); stone(700, 286, 110);
  branch(1890, 360, 190); stone(1770, 414, 100);
  hut(3050, 468); stone(2750, 380, 110); stone(2850, 286, 100);
  branch(3480, 150, 210);
  hut(4700, 440); stone(4430, 350, 110); stone(4510, 256, 100);
  return P;
}

/* ------------------------------------------------------ 1. The Quiet Ashram */
function quietAshram() {
  const P = grove();
  P.push({ x: 3700, y: 90, w: 58, h: 378, type: "wall", broken: false });
  return groveLevel({
    platforms: P, width: 5560, hazards: moats(P), great: true, mischief: true, boulders: [[1480, 468], [3240, 468]],
    pots: POTS.map(([x, y]) => [x, y, false]),
    drafts: [{ x: 3320, y: 60, w: 130, h: 408 }],
    sleepers: [["goat", 1640, 468, { cost: 0 }], ["goat", 3800, 468, { cost: 0 }], ["goat", 5080, 440, { cost: 0 }]],
    props: [["sage", 1500, 468, 122, true], ["sage", 2200, 468, 122, false], ["sage", 3930, 468, 122, false], ["sage", 4560, 440, 122, true]],
    checkpoints: [{ x: 1290, y: 468 }, { x: 2760, y: 468 }, { x: 4200, y: 440 }],
    mangoes: [[560, 410], [690, 320], [755, 226], [900, 130], [1165, 380], [1560, 400], [1985, 300], [2565, 380], [2805, 320],
      [2900, 226], [3050, 130], [3385, 330], [3385, 170], [3590, 90], [4065, 380], [4485, 290], [4560, 196], [4700, 100], [5240, 380]],
    enemies: [["crow", 1700, 260], ["crow", 3300, 330], ["boar", 2380, 468], ["crow", 4400, 200]],
    signs: [
      { x: 250, y: 468, text: "The hermits' grove. Silence, please. (He has every power there is, and he is five.)" },
      { x: 1160 - 50, y: 468, text: "That pot made a very good noise. There are more. Nobody SAID not to." },
      { x: 1560, y: 468, text: "This goat would like to see the world. E unties the knot.", touch: "This goat would like to see the world. Lift unties the knot." },
    ],
    goal: { x: 5440, y: 440 },
  });
}

/* -------------------------------------------------------- 2. The Broken Dam */
function brokenDam() {
  const { P, ground, stone, crumble, branch } = pieces();
  ground(-80, 468, 1060); crumble(1040, 430, 170); crumble(1290, 400, 160);
  ground(1520, 468, 420); stone(2010, 400, 150); branch(2230, 340, 200); crumble(2500, 380, 160);
  ground(2730, 460, 640); stone(3000, 360, 140);
  crumble(3440, 410, 160); crumble(3680, 360, 160); branch(3920, 310, 200); stone(4200, 370, 150);
  ground(4420, 468, 560); crumble(5040, 420, 170); stone(5290, 360, 150); crumble(5510, 400, 160);
  ground(5740, 460, 1100);
  return groveLevel({
    platforms: P, width: 6700, hazards: moats(P), chase: { kind: "dam", x: -400, from: 560, on: false, speed: 240 },
    props: [["hut", 330, 468, 230, false], ["goat", 2820, 460, 92, true], ["hut", 4700, 468, 230, false], ["sage", 6260, 460, 122, false], ["sage", 6370, 460, 126, false]],
    checkpoints: [{ x: 2780, y: 460 }, { x: 4480, y: 468 }],
    mangoes: [[520, 410], [820, 380], [1125, 360], [1370, 330], [1700, 380], [2085, 330], [2330, 280], [2580, 320], [3070, 300], [3200, 390],
      [3520, 340], [3760, 290], [4020, 240], [4275, 310], [4860, 390], [5125, 350], [5365, 300], [5590, 330], [6000, 390]],
    enemies: [["crow", 1900, 240], ["crow", 3600, 210], ["boar", 4900, 468], ["crow", 5400, 210]],
    signs: [{ x: 300, y: 468, text: "He only wanted to see what the logs were holding back. It was the river. RUN!" }],
    goal: { x: 6560, y: 460 },
  });
}

/* ---------------------------------------------------- 3. The Long Walk Back */
function longWalkBack() {
  const P = grove();
  return groveLevel({
    platforms: P, width: 5560, dir: -1, low: true, hazards: moats(P), spawn: { x: 5420, y: 440 },
    pots: POTS.map(([x, y], i) => [x, y, !!(save.broken || [])[i]]), still: true,
    props: [["sage", 5150, 440, 122, true], ["sage", 3930, 468, 122, true], ["sage", 2200, 468, 122, true], ["sage", 1500, 468, 122, true]],
    checkpoints: [{ x: 4200, y: 440 }, { x: 2760, y: 468 }, { x: 1290, y: 468 }],
    mangoes: [[5240, 380], [4800, 380], [4485, 290], [4065, 400], [3700, 410], [3400, 410], [2905, 226], [2805, 320], [2565, 380], [1985, 300],
      [1820, 356], [1500, 380], [1165, 400], [755, 226], [690, 320], [560, 410], [330, 410]],
    enemies: [["boar", 4620, 440], ["crow", 3650, 330], ["boar", 3300, 468], ["crow", 2100, 250], ["boar", 1700, 468], ["boar", 620, 468]],
    signs: [
      { x: 5330, y: 440, text: "The same grove, on foot, the other way. His legs feel like ordinary legs. The wind does not answer." },
      { x: 4040 - 90, y: 468, text: "\"You were louder this morning,\" says the sage, not unkindly." },
      { x: 1150 - 80, y: 468, text: "Everything he broke is where he left it. It looks different when you have to walk past it." },
    ],
    goal: { x: 140, y: 468 },
  });
}

/* ------------------------------------------------------- 4. Carrying Water */
function carryingWater() {
  const { P, ground, stone, branch } = pieces();
  const gate = x => P.push({ x, y: -500, w: 46, h: 968, type: "wall", broken: false, fog: true, wicket: true });
  const mend = (x, y) => ["mend", x, y, { cost: 0 }];
  ground(-80, 468, 1560); stone(560, 382, 150); stone(960, 382, 120); branch(1100, 292, 190); gate(1390);
  ground(1620, 468, 1480); stone(1980, 382, 130); branch(2140, 294, 200); stone(2560, 382, 150); gate(2960);
  ground(3240, 460, 2140); stone(3520, 374, 130); stone(3680, 284, 130); branch(3860, 200, 200); stone(4240, 374, 150); gate(4700);
  for (const w of P) if (w.wicket && w.x > 4000) w.h = 960;
  return groveLevel({
    platforms: P, width: 5300, hazards: moats(P), low: true, noDash: true, mending: true, yoke: true, lesson: { x: 205, y: 468, power: "still" },
    liftText: "Every pot here is whole again. The gate opens.",
    sleepers: [mend(330, 468), mend(440, 468), mend(635, 382), mend(840, 468), mend(1190, 292), mend(1290, 468),
      mend(1740, 468), mend(1880, 468), mend(2240, 294), mend(2420, 468), mend(2635, 382), mend(2820, 468),
      mend(3360, 460), mend(3460, 460), mend(3960, 200), mend(4080, 460), mend(4315, 374), mend(4480, 460), mend(4580, 460)],
    props: [["hut", 180, 468, 230, false], ["sage", 720, 468, 122, false], ["hut", 2280, 468, 230, false], ["sage", 3180 + 120, 460, 122, true], ["hut", 4850, 460, 230, false]],
    checkpoints: [{ x: 1680, y: 468 }, { x: 3290, y: 460 }],
    mangoes: [[540, 410], [700, 326], [1020, 326], [1190, 230], [1590, 380], [2045, 326], [2300, 236], [2520, 410], [2700, 326], [3170, 380],
      [3585, 316], [3745, 226], [3900, 140], [4200, 400], [4390, 316]],
    enemies: [["crow", 1000, 180], ["boar", 2100, 468], ["crow", 2700, 200], ["boar", 4180, 460]],
    signs: [
      { x: 250, y: 468, text: "Nineteen water pots. Stand by a broken one and press E. It takes a while. Nobody told him to.",
        touch: "Nineteen water pots. Stand by a broken one and tap Lift. It takes a while. Nobody told him to." },
      { x: 1500 - 60, y: 468, text: "There used to be a thing he did, to go faster. He cannot think what it was." },
    ],
    goal: { x: 5170, y: 460 },
  });
}

/* ------------------------------------------------------- 5. The Mirror Pool */
function mirrorPool() {
  const { P, ground, stone, branch, lotus } = pieces();
  ground(-80, 468, 760); lotus(740, 446, 14, 0.7); lotus(960, 446, 18, 0.6, 2);
  ground(1160, 468, 560); stone(1440, 384, 140); branch(1610, 300, 200); stone(1870, 384, 130);
  lotus(2060, 446, 14, 0.7, 1);
  ground(2270, 468, 1700);
  return groveLevel({
    platforms: P, width: 3900, zones: zones([1e9, MOON]), hazards: moats(P), low: true, noDash: true, noGada: true,
    boss: reflection(3340, 468), arena: { x0: 2760, x1: 3560 },
    boulders: [[1390, 468], [2430, 468]],
    lamps: [[300, 468], [1240, 468], [2380, 468], [2600, 468]],
    checkpoints: [{ x: 1200, y: 468 }, { x: 2330, y: 468 }, { x: 2690, y: 468 }],
    mangoes: [[420, 410], [810, 380], [1030, 380], [1330, 410], [1510, 326], [1710, 240], [1935, 326], [2130, 380], [2450, 410]],
    enemies: [["boar", 1680, 468], ["boar", 2540, 468]],
    signs: [
      { x: 200, y: 468, text: "Night. He tries to lift the gada, and it is only heavy. So he walks." },
      { x: 1390, y: 468, text: "A river stone is still only a stone. E lifts it, and E throws it.", touch: "A river stone is still only a stone. Lift it, and Lift again to throw." },
      { x: 2650, y: 468, text: "There is somebody in the pool. He has all the things that were taken. He does whatever you do, only more." },
    ],
    goal: { x: 3760, y: 468 },
  });
}

/* ----------------------------------------------------------- the reflection */
/* It mirrors him and throws every movement back as a wave. It has nothing of its own:
   when he sits still, so does it, and the water quietens. Twice it bluffs. */
function reflection(x, floor) {
  return { kind: "reflection", boss: true, x: x - 20, y: floor - 54, homeX: x - 20, homeY: floor - 54, floor, w: 40, h: 54,
    vx: 0, vy: 0, hp: 6, maxHp: 6, facing: -1, timer: 0, flash: 0, dead: false, bowed: false, state: "sleep", quiet: 0, calm: 0, tip: 0 };
}
BOSSES.reflection = {
  name: "The boy in the pool",
  reset(e) { Object.assign(e, { x: e.homeX, y: e.homeY, hp: e.maxHp, state: "sleep", timer: 0, quiet: 0, calm: 0, tip: 0 }); },
  guard() { return true; },
  beaten(e) { bestBoss(e, "The water goes still. There is only one boy, and the moon."); },
  update(e, dt) {
    const p = game.player, A = game.level.arena, pcx = p.x + p.w / 2;
    e.flash = Math.max(0, e.flash - dt);
    p.sit = false;
    if (e.bowed) { e.x += (p.x - e.x) * dt * 1.5; return; }
    if (e.state === "sleep") {
      if (p.x > A.x0 + 60 && p.grounded) wakeBoss(e, "It looks up when he looks down. It is wearing his face.", 1.4);
      return;
    }
    e.timer -= dt; e.tip += dt;
    const moving = keys.left || keys.right || keys.jump || !p.grounded || Math.abs(p.vx) > 40;
    if (moving) { e.quiet = 0; e.calm = 0; } else e.quiet += dt;
    p.sit = e.quiet > 0.5;
    const mirror = A.x0 + A.x1 - pcx - e.w / 2;
    if (e.state === "bluff") {                     // it runs right at him; it cannot touch a still boy
      const k = clamp(1 - e.timer / 1.1, 0, 1), near = pcx + (mirror > p.x ? 62 : -62) - e.w / 2;
      e.x = mirror + (near - mirror) * Math.sin(k * Math.PI); e.y = e.homeY;
      if (moving && e.timer > 0.15 && Math.abs(e.x - p.x) < 130) {
        hurtPlayer(1, e.x); e.hp = Math.min(e.maxHp, e.hp + 1); e.state = "rest"; e.timer = 1.4;
        showHint("It only wins when he flinches.", 2);
      } else if (e.timer <= 0) { e.state = "rest"; e.timer = 1.2; }
      return;
    }
    e.x += (mirror - e.x) * Math.min(1, dt * 7);
    e.y = e.homeY + (p.y + p.h - e.floor);
    e.facing = -p.facing;
    if (e.quiet > 0.45) for (const pr of game.projectiles) if (pr.kind === "wave") pr.life = Math.min(pr.life, 0.25);
    if (e.quiet < 0.6 && e.timer <= 0) {           // his own restlessness, coming back
      e.timer = 1.5;
      AudioSys.play("splash", 0.6, 1.2, e.x);
      for (const d of [-1, 1]) game.projectiles.push({ kind: "wave", owner: e, x: e.x + e.w / 2 + d * 30, y: e.floor, vx: d * 290, r: 10, life: 3 });
    }
    if (e.tip > 7) { e.tip = -6; showHint("What if he stopped? What if he just sat down?", 2.6); }
    if (e.quiet > 0.8 && (e.calm += dt) > 1.05) {
      e.calm = 0; e.hp--; e.flash = 0.4;
      AudioSys.play("wake", 0.8, 0.8 + (e.maxHp - e.hp) * 0.06, e.x);
      if (e.hp <= 0) { this.beaten(e); return; }
      if (e.hp === 4 || e.hp === 2) { e.state = "bluff"; e.timer = 1.1; AudioSys.play("elder-leap", 0.9, 1.3, e.x); }
    }
  },
  draw(e, cx, feet) {
    const p = game.player, A = game.level.arena, x0 = A.x0 - game.camera.x, w = A.x1 - A.x0, calm = 1 - e.hp / e.maxHp;
    // the pool he is standing in
    const g = ctx.createLinearGradient(0, e.floor - 3, 0, e.floor + 70);
    g.addColorStop(0, "rgba(190, 220, 255, 0.75)"); g.addColorStop(1, "rgba(30, 60, 120, 0.85)");
    ctx.fillStyle = g; roundRect(x0, e.floor - 3, w, 74, 18); ctx.fill();
    ctx.strokeStyle = "rgba(240, 250, 255, 0.8)"; ctx.lineWidth = 2; ctx.beginPath();
    const rough = e.bowed ? 0.2 : game.fight ? 4 * (1 - calm) * (e.quiet > 0.5 ? 0.35 : 1) + 0.4 : 1;
    for (let i = 0; i <= w; i += 10) ctx.lineTo(x0 + i, e.floor + 2 + Math.sin(ambientTime * 5 + i * 0.05) * rough);
    ctx.stroke();
    glow(x0 + w / 2, e.floor + 24, 110, "255, 250, 220", 0.35 + 0.4 * calm);
    const upside = e.bowed || !game.fight;         // at rest, only a reflection
    const sits = p.sit && !upside && e.state !== "bluff";
    const pose = sits ? "hanuman-meditate" : !upside && e.y < e.homeY - 6 ? "hanuman-jump" : "hanuman-idle", img = wash(pose, "#a9d4ff", 0.62);
    if (!img) return;
    const h = img.height * HERO_SCALE, iw = img.width * HERO_SCALE, face = upside ? p.facing : e.facing;
    const at = upside ? (e.bowed ? p.x + 18 - game.camera.x : cx) : cx;
    glow(at, feet - 24, 76, "150, 200, 255", upside ? 0.15 : 0.6);
    ctx.save();
    ctx.globalAlpha = upside ? 0.42 : 0.86;
    ctx.translate(at, upside ? e.floor + 6 : feet + 4);
    ctx.scale(face, upside ? -0.8 : 1);
    ctx.drawImage(img, -iw / 2, -h, iw, h);
    ctx.restore();
  },
};

addWorld({
  gate: "gate-grove", rock: "rock-moss", tint: "#9a8f6a", place: "The Hermits' Grove", story: "world5", done: "Until someone reminds you",
  art: ["gate-grove", "pot", "pot-broken", "goat", "hut", "sage", "bridge", "straw", "yoke", "flood", "crow", "boar", "rock-moss"],
  levels: [
    { name: "The Quiet Ashram", pic: "sage", on: "ashram", build: quietAshram, music: "ashram", amb: "amb-jungle" },
    { name: "The Broken Dam", pic: "flood", on: "ghats", build: brokenDam, music: "storm", amb: "amb-lake" },
    { name: "The Long Walk Back", pic: "goat", on: "ashram", build: longWalkBack, music: "walk", amb: "amb-jungle" },
    { name: "Carrying Water", pic: "pot", on: "ghats", build: carryingWater, music: "walk", amb: "amb-jungle" },
    { name: "The Mirror Pool", pic: "hanuman-idle", on: "moon", build: mirrorPool, music: "stars", boss: "hush", amb: "amb-lake", echo: 0.2 },
  ],
});
