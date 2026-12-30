#!/usr/bin/env node
/* Proves a level can be finished, by playing it.

     node tools/playtest.js            every level, in parallel
     node tools/playtest.js 2          just level 2 (levels count on across worlds)
     node tools/playtest.js 6-10       a range
     EASY=1 node tools/playtest.js     the same in easy mode

   Loads the real level.js, audio.js and main.js with a stub page, then runs a beam search
   over button presses. Prints the route time, or how far the best attempt got. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const { fork } = require("child_process"), os = require("os");
const SRC = path.join(__dirname, "..", "src");

function loadGame() {
  const el = () => new Proxy(function () {}, {
    get: (t, k) => k === Symbol.toPrimitive ? () => "" : k in t ? t[k] : (t[k] = el()),
    set: (t, k, v) => { t[k] = v; return true; },
    apply: () => el(),
  });
  const node = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, setAttribute() {}, append() {}, querySelector: () => ({}), querySelectorAll: () => [], style: {}, blur() {}, dataset: {} });
  const ids = {};
  const sandbox = {
    console, URLSearchParams, structuredClone, Math, performance: { now: () => 0 },
    document: { getElementById: id => ids[id] || (ids[id] = node()), addEventListener() {},
      createElement: () => el(), body: node(), documentElement: { style: { setProperty() {} } }, querySelector: () => null, querySelectorAll: () => [], hidden: false },
    location: { search: "" }, navigator: {}, requestAnimationFrame() {},
    Image: class {}, localStorage: { getItem: () => (process.env.EASY ? '{"unlocked":0,"best":[],"easy":true}' : null), setItem() {} }, HTMLButtonElement: class {},
    ambient() {}, drawWorld() {}, touchOn: () => false, setTimeout() {}, clearTimeout() {}, ambientTime: 0, fetch: () => new Promise(() => {}),
  };
  sandbox.window = { addEventListener() {} };
  vm.createContext(sandbox);
  const code = ["level.js", ...fs.readdirSync(SRC).filter(f => /^world\d/.test(f)).sort(), "mechanics.js", "foes.js", "powers.js", "moves.js", "anim.js", "grand.js", "audio.js", "story.js", "voiced.js", "narrator.js", "offline.js", "main.js"].map(f => fs.readFileSync(path.join(SRC, f), "utf8")).join("\n") +
    "\n;puff = () => {};" +                         // nothing is drawn here
    "\n;globalThis.T = { game, keys, pressed, update, resetGame, respawn, FLIERS, startLevel: typeof startLevel === 'function' ? startLevel : null," +
    " count: typeof LEVELS === 'undefined' ? 1 : LEVELS.length };";
  vm.runInContext(code, sandbox);
  return sandbox.T;
}

/* held keys, one press, frames */
const MOVES = [
  [["right"], null, 14], [["right", "jump"], "jump", 22], [["right", "jump"], "jump", 44],
  [["right"], "dash", 20], [["right"], "attack", 16], [["left"], null, 14],
  [["left", "jump"], "jump", 40], [[], null, 20], [["jump"], "jump", 44],
  [[], "attack", 16], [["right"], "pickup", 12],
];

function play(level, seed = 7, seconds = 90) {
  const T = loadGame(), { game } = T;
  const flip = ([held, press, n]) => [held.map(k => k === "right" ? "left" : k === "left" ? "right" : k), press, n];
  const extra = [[["down"], "attack", 16], [["right", "down"], "attack", 16], [["left"], "jump", 30]];
  const step = (held, press, n) => {
    for (const k in T.keys) T.keys[k] = held.includes(k);
    if (press) T.pressed.add(press);
    for (let i = 0; i < n && game.state === "playing"; i++) {
      if (game.freeze > 0) { game.freeze = 0; }
      T.update(1 / 90);
      T.pressed.clear();
    }
  };
  if (T.startLevel) T.startLevel(level - 1); else T.resetGame();
  game.state = "playing";
  const snap = () => { game.particles = []; game.floaters = []; return structuredClone(game); };
  const score = g => {
    const boss = g.level.enemies.find(e => e.boss);
    const carry = g.player.carrying ? 120 : 0;
    const broken = g.level.platforms.filter(p => p.broken).length;
    const progress = g.level.vertical ? (g.level.spawn.y - g.player.y) * 1.5 : g.level.dir < 0 ? g.level.spawn.x - (g.level.tortoise ? Math.max(g.player.x, g.level.boulders[0].x - 60) : g.player.x) : g.player.x;
    // below every floor in reach he is only falling
    const near = g.level.platforms.filter(f => Math.abs(f.x + f.w / 2 - g.player.x) < 700).map(f => f.y);
    const lost = near.length ? Math.max(0, g.player.y - Math.max(...near)) * 3 : 0;
    const woken = g.level.sleepers.filter(s => s.awake).length * (g.level.mending ? 900 : 260) + (g.level.walls.some(w => w.door) || g.level.lamps.some(m => m.exam) ? g.level.lamps.filter(m => m.lit).length * 260 : 0);
    const breath = g.level.breath ? g.player.prana * (g.fight ? 1.5 : 0.6) : 0;
    // sitting still is the point of the last fight in World 5
    const calm = boss && boss.quiet !== undefined && g.fight ? Math.min(boss.quiet, 1) * 60 + boss.calm * 90 : 0;
    return progress - lost + calm + woken + breath + broken * 500 + carry + (boss ? (boss.maxHp - boss.hp) * (boss.kind === "exam" ? 900 : 160) + (boss.bowed ? 600 : 0) : 0)
      - g.petalsLost * 220 - g.time * 4 + (seed = (seed * 16807) % 2147483647) / 2147483647 * 30;
  };
  const seen = new Set();                          // mangoes any attempt reached
  let beam = [{ s: snap(), v: 0 }], best = beam[0];
  // processor time, not the clock: a busy machine must not make a good level look unwinnable
  const spent = () => process.cpuUsage().user / 1e6, start = spent();
  while (spent() - start < seconds) {
    const bins = new Map();
    for (const node of beam) {
      for (const [held, press, n] of game.level.dir < 0 ? MOVES.map(flip) : game.level.great ? [...MOVES, ...extra] : game.index >= 2 && !game.level.low ? [...MOVES, [["right", "jump", "down"], "jump", 44]] : MOVES) {
        Object.assign(game, structuredClone(node.s));
        step(held, press, n);
        game.level.mangoes.forEach((m, i) => { if (m.taken) seen.add(i); });
        if (game.state === "cleared" || game.state === "story") {
          return { level, ok: true, time: game.time, lost: game.petalsLost, mangoes: game.mangoes,
            missed: game.level.mangoes.map((m, i) => seen.has(i) ? 0 : `${m.x},${m.y}`).filter(Boolean) };
        }
        if (game.state !== "playing") continue;
        const v = score(game), p = game.player, e = game.level.enemies.find(q => q.boss);
        const key = [p.x >> 5, p.y >> 6, !!p.carrying, !!p.swinging, e && game.fight ? e.hp : 0,
          game.level.sleepers.filter(s => s.awake).length + game.level.lamps.filter(m => m.lit).length + game.level.platforms.filter(f => f.broken).length, game.level.breath && game.fight ? p.prana / 30 | 0 : 0, e && e.quiet !== undefined && game.fight ? Math.min(3, e.quiet * 2 | 0) * 9 + (e.calm * 4 | 0) : 0].join();
        if (!bins.has(key) || bins.get(key).v < v) bins.set(key, { s: snap(), v });
      }
    }
    if (!bins.size) return { level, ok: false, why: "every attempt died", x: best.s.player.x | 0, y: best.s.player.y | 0 };
    beam = [...bins.values()].sort((a, b) => b.v - a.v).slice(0, game.level.great || game.level.mending || game.fight ? 110 : game.level.grav < 1 ? 70 : 40);
    if (beam[0].v > best.v) best = beam[0];
  }
  return { level, ok: false, why: "ran out of time", x: best.s.player.x | 0, y: best.s.player.y | 0,
    t: best.s.time | 0, lost: best.s.petalsLost + (best.s.level.boss ? " boss " + best.s.level.boss.state + " " + best.s.level.boss.hp : "") + " asleep: " + best.s.level.sleepers.filter(s => !s.awake).map(s => s.x + "," + s.y).join(" ") };
}

if (require.main !== module) module.exports = { loadGame };      // for check_levels.js
else if (process.send) {
  // seeds make runs repeatable; one unlucky search is not an unwinnable level
  let r;
  for (const seed of [7, 29]) if ((r = play(+process.argv[2], seed)).ok) break;
  process.send(r);
} else {
  const total = loadGame().count, [from, to] = (process.argv[2] || `1-${total}`).split("-").map(Number);
  const queue = Array.from({ length: (to || from) - from + 1 }, (_, i) => from + i);
  const SLOW = [30, 20, 19, 10, 24, 25];           // the longest searches go first
  queue.sort((a, b) => (SLOW.includes(b) - SLOW.includes(a)) || a - b);
  let bad = 0;
  const run = n => new Promise(done => {
    const child = fork(__filename, [n]);
    child.on("message", r => {
      if (!r.ok) bad++;
      console.log(r.ok ? `level ${n}: finished in ${r.time.toFixed(1)}s, ${r.lost} petals lost, ${r.mangoes} mangoes` +
          (r.missed.length ? ` (no attempt passed: ${r.missed.join(" ")})` : "")
        : `level ${n}: NOT finished (${r.why}) best x=${r.x} y=${r.y} t=${r.t} lost=${r.lost}`);
    });
    child.on("exit", done);
  });
  // a few at a time, so the machine stays usable
  const lane = async () => { while (queue.length) await run(queue.shift()); };
  Promise.all(Array.from({ length: Math.max(2, os.cpus().length - 4) }, lane)).then(() => process.exit(bad ? 1 : 0));
}
