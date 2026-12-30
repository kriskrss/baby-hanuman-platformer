#!/usr/bin/env node
/* Looks for things put in the wrong place, in a few seconds:

     node tools/check_levels.js

   Wakes Hanuman at every shrine and lets him stand there, and checks that shrines, signs,
   boulders, walking enemies and goals have a floor, and that no mango is inside a wall.
   Also that offline.json matches the files in assets/. */
"use strict";
const { game, update, startLevel, respawn, count, FLIERS } = require("./playtest.js").loadGame();
const wrong = [];
const offline = require("./make_offline.js");
if (require("fs").readFileSync(offline.file, "utf8") !== offline.build()) wrong.push("offline.json is out of date: run node tools/make_offline.js");
let shrines = 0;
for (let i = 0; i < count; i++) {
  startLevel(i);
  const L = game.level, say = text => wrong.push(`level ${i + 1}: ${text}`);
  const stands = (what, x, y) => {
    if (!L.platforms.some(p => x >= p.x && x <= p.x + p.w && Math.abs(p.y - y) < 6)) say(`${what} at ${x},${y} has no floor`);
  };
  for (const c of L.checkpoints) stands("shrine", c.x, c.y);
  for (const s of L.signs) stands("sign", s.x, s.y);
  for (const b of L.boulders) stands("boulder", b.homeX, b.homeY);
  for (const e of L.enemies) if (!e.boss && !FLIERS.has(e.kind)) stands(e.kind, e.homeX + e.w / 2, e.homeY + e.h);
  stands("goal", L.goal.x, L.goal.y);
  for (const m of L.mangoes) for (const p of L.platforms) {
    if ((p.type === "ground" || p.type === "wall") && !p.fog && m.x > p.x && m.x < p.x + p.w && m.y > p.y + 4 && m.y < p.y + p.h) say(`mango at ${m.x},${m.y} is inside a ${p.type}`);
  }
  for (const { x, y } of L.checkpoints) {
    startLevel(i);
    game.checkpoint = { x, y };
    respawn();
    let low = 0;
    for (let t = 0; t < 360; t++) { update(1 / 120); low = Math.max(low, game.player.y + game.player.h - y); }
    shrines++;
    if (low > 12 || game.player.hp < game.player.maxHp) say(`he is not safe waking at the shrine at ${x},${y}`);
  }
}
console.log(wrong.length ? wrong.join("\n") : `${count} levels and ${shrines} shrines are in order`);
process.exit(wrong.length ? 1 : 0);
