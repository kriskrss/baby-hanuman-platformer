"use strict";
/* Frame-by-frame animation. The sheets in assets/moves/ and the list MOVES (moves.js) come from
   tools/cut_clips.py. Hanuman's are fetched at the start, the rest when a level needs them.
   Until a sheet has arrived, the still paintings are drawn instead. */
const CLIPS = {};
const HERO_TALL = 93.8;                            // how high he stands, in the game's pixels
const FOE_CLIPS = {
  bee: ["bee-fly"], wasp: ["wasp-fly"], hawk: ["hawk-fly", "hawk-dive"], crow: ["crow-fly"], firebird: ["firebird-fly"], imp: ["imp-float"],
  langur: ["langur-throw"], cobra: ["cobra-sway", "cobra-strike"], "bronze-cobra": ["bronze-cobra-sway", "bronze-cobra-strike"], ram: ["ram-charge"],
  boar: ["boar-charge"], coal: ["coal-walk"], scorpion: ["scorpion-walk", "scorpion-sting"], rahu: ["rahu-loom"],
  elder: ["elder-idle", "elder-throw", "elder-leap-b", "elder-bow"], airavata: ["elephant-walk", "elephant-stomp", "elephant-happy"],
  stillness: ["stillness-drift"], hush: ["stillness-drift"], exam: ["chariot-gallop"], guard: ["guard-walk-b"], clockbird: ["clockbird-hop"],
};
/* Painted magic, only where there is a boss to use it. */
const BOSS_CLIPS = ["fx-boss-slam", "fx-boss-gather", "fx-boss-burst", "fx-lotus-seal", "fx-blessing"];
const OWN_MAGIC = { elder: ["fx-boss-shock"], rahu: ["fx-shadow"], stillness: ["fx-boss-roar", "fx-breath"],
  airavata: ["fx-boss-roar", "fx-lightning", "fx-lightning-b", "fx-storm-ring"], reflection: ["fx-boss-roar", "fx-boss-shock"], exam: ["fx-sunfire"] };
const forBosses = new Set([...BOSS_CLIPS, ...Object.values(OWN_MAGIC).flat()]);
function loadClip(name) {
  if (name in CLIPS) return Promise.resolve();
  CLIPS[name] = null;
  const url = `assets/moves/${name}.webp`;
  // decoded ahead of time, so the first swing of the gada does not stutter
  return fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b))
    .then(img => { if (name in CLIPS) CLIPS[name] = img; else img.close(); })
    .catch(() => { const img = new Image(); img.onload = () => { CLIPS[name] = img; }; img.onerror = () => { delete CLIPS[name]; }; img.src = url; });
}
const always = Object.keys(MOVES).filter(n => n.startsWith("hero") || (n.startsWith("fx") && !forBosses.has(n)));
["hero-idle", "hero-run", "hero-jump-b", "hero-fall"].reduce((p, n) => p.then(() => loadClip(n)), Promise.resolve())
  .then(() => always.reduce((p, n) => p.then(() => loadClip(n)), Promise.resolve()));
/* Every clip a level needs. */
function clipsFor(L) {
  const want = new Set(always);
  for (const e of [...L.enemies, ...(L.boss ? [L.boss] : [])]) for (const n of FOE_CLIPS[e.kind] || []) want.add(n);
  if (L.platforms.some(q => q.type === "goose")) want.add("goose-fly");
  if (L.sleepers.some(s => s.kind === "goat")) want.add("goat-walk");
  if (L.tortoise) want.add("tortoise-walk");
  if (L.boss) for (const n of [...BOSS_CLIPS, ...OWN_MAGIC[L.boss.kind] || []]) want.add(n);
  if (L.backward) want.add("chariot-gallop");
  if (L.sleepers.some(s => s.kind === "deer" || s.kind === "tired")) want.add("deer-breathe");
  if (L.props.some(q => q[0] === "sage")) want.add("sage-breathe");
  if (L.chase && L.chase.kind === "sea") want.add("wave-roll");
  return want;
}
function loadLevelClips(L) {
  const want = clipsFor(L);
  for (const n in CLIPS) if (!want.has(n)) { if (CLIPS[n] && CLIPS[n].close) CLIPS[n].close(); delete CLIPS[n]; }
  for (const n of want) loadClip(n);
}

/* One frame with its anchor at x, y; h is the height the still painting would have.
   tint is [colour, how much]. Returns false if the sheet is not here yet. */
const stamp = document.createElement("canvas"), stampCtx = stamp.getContext("2d");
function drawMove(name, i, x, y, h, flip = false, tint = null) {
  const img = CLIPS[name];
  if (!img) return false;
  const m = MOVES[name], n = m.f.length, [sx, sy, w, hh, dx, dy] = m.f[((Math.floor(i) % n) + n) % n], s = h / m.tall;
  let from = img, fx = sx, fy = sy;
  if (tint) {
    stamp.width = w; stamp.height = hh;
    stampCtx.drawImage(img, sx, sy, w, hh, 0, 0, w, hh);
    stampCtx.globalCompositeOperation = "source-atop"; stampCtx.globalAlpha = tint[1];
    stampCtx.fillStyle = tint[0]; stampCtx.fillRect(0, 0, w, hh);
    from = stamp; fx = fy = 0;
  }
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(from, fx, fy, w, hh, dx * s, dy * s, w * s, hh * s);
  ctx.restore();
  return true;
}
/* There and back again: 0 1 2 3 2 1 0 ... */
const sway = (t, n) => { const k = Math.floor(t) % (2 * n - 2); return k < n ? k : 2 * n - 2 - k; };
/* The frame reached at time t, given when each one starts. */
const reached = (t, starts) => { let i = 0; while (i + 1 < starts.length && t >= starts[i + 1]) i++; return i; };

/* --------------------------------------------------------------- hanuman */
const SWING = 0.33, FLIP = 0.42, THROW = 0.3, LANDING = 0.24, CHEER = 2.4;
/* Called once a step: the clocks that only matter for how he looks. */
function poseClocks(p, dt) {
  for (const k of ["flipPose", "throwPose", "landPose", "cheerPose"]) p[k] = Math.max(0, p[k] - dt);
  if (p.grounded || p.swinging || p.attackPose > 0 || p.dashTimer > 0) p.flipPose = 0;
  const calm = p.grounded && Math.abs(p.vx) < 40 && p.attackPose <= 0;
  p.still = calm ? p.still + dt : 0;
  if (!calm) p.cheerPose = 0;
  p.crouch = calm && keys.down && !p.carrying && can("leap") ? p.crouch + dt : 0;
}
/* Which frame shows him now: [clip, frame, lean]. */
function heroMove(p, face) {
  const speed = Math.abs(p.vx), stride = p.runPhase;
  if (p.hurtTimer > 0) return ["hero-hurt", reached(0.32 - p.hurtTimer, [0, 0.04, 0.08, 0.13, 0.2, 0.27]), 0];
  if (p.attackPose > 0) {
    if (p.attackUp) return ["hero-whirl", (1 - p.attackPose / WHIRL) * 11.9, 0];
    const t = SWING - p.attackPose;
    if (p.attackDown) return ["hero-pound", t < 0.03 ? 0 : t < 0.06 ? 1 : 2 + (t * 20) % 4, 0];
    return p.backhand ? ["hero-swing-back", reached(t, [0, 0.03, 0.06, 0.1, 0.15, 0.2, 0.26]), 0]
      : ["hero-swing", reached(t, [0, 0.03, 0.06, 0.11, 0.16, 0.21, 0.26, 0.3]), 0];
  }
  if (p.throwPose > 0) return ["hero-throw", reached(THROW - p.throwPose, [0, 0.04, 0.08, 0.13, 0.2, 0.26]), 0];
  if (p.dashTimer > 0 || (!p.grounded && p.dashSafe > 0.16)) return ["hero-dash", reached(0.4 - p.dashSafe, [0, 0.02, 0.045, 0.07, 0.12, 0.18]), 0];
  if (p.swinging) return ["hero-vine", Math.min(4, Math.abs(p.swinging.angVel) * 2.4), -p.swinging.angle * 0.5];
  if (p.wet) return ["hero-swim", p.animTime * (speed > 40 ? 13 : 8), 0];
  if (p.carrying) return ["hero-carry", p.grounded && speed > 40 ? stride : p.grounded ? 0 : 3, 0];
  if (!p.grounded) {
    if (p.flipPose > 0) return ["hero-flip", (1 - p.flipPose / FLIP) * 12, 0];
    if (p.gliding || p.lifted) return ["hero-glide", sway(p.animTime * 10, 10), 0];
    if (p.vy > 420) return ["hero-fall", sway(p.animTime * 12, 9), 0];
    return ["hero-jump-b", reached(p.vy, [-9999, -9998, -470, -330, -210, -90, 40, 150, 250, 340]), 0];
  }
  if (speed > 40) return face !== p.facing ? ["hero-backwards", stride * 8 / 12, 0] : ["hero-run", stride, p.facing * 0.03];
  if (p.crouch > 0) return ["hero-charge", p.crouch < 0.32 ? p.crouch * 25 : 8 + (p.crouch * 14) % 2, 0];
  if (p.landPose > 0) return ["hero-jump-b", 10 + (1 - p.landPose / LANDING) * 4.9, 0];
  if (p.cheerPose > 0) return ["hero-cheer-b", (1 - p.cheerPose / CHEER) * 21, 0];
  const t = p.still % 9;                           // breathes, and now and then looks round and shifts his feet
  return ["hero-idle", t < 4 ? 28 + sway(t * 7, 12) : t < 9 ? (t - 4) * 8 : 28, 0];
}

/* ------------------------------------------------------------------ foes */
/* Changes to how a foe is drawn when its sheet is here: which clip and frame, and less
   stretching, since the painting now moves by itself. */
const FLAP = { hawk: 13, crow: 16, firebird: 16 };
function foeMove(e, o) {
  const t = ambientTime + (e.homeX % 7), k = e.kind, still = { sx: 1, sy: 1 };
  const show = (clip, i, more) => CLIPS[clip] ? { ...o, clip, i, ...more } : o;
  if (k === "bee") return show("bee-fly", t * 24, still);
  if (k === "wasp") return show("wasp-fly", t * 24, { sy: 1 });
  if (FLAP[k]) {
    const y = e.y + e.h + (k === "hawk" ? 26 : 21);
    if (e.mode === "dive") return k === "hawk" ? show("hawk-dive", e.clock < 0.16 ? e.clock * 18 : 3 + (t * 12) % 3, { ...still, y }) : show(k + "-fly", 1, { ...still, y });
    return show(k + "-fly", t * FLAP[k] * (e.mode === "aim" ? 1.6 : 1), { ...still, y });
  }
  if (k === "imp") return show("imp-float", t * 8, still);
  if (k === "coal") return show("coal-walk", t * 12, still);
  if (k === "langur") {                            // eight frames of winding up, then he lets go
    const since = 2.7 - e.timer, near = Math.abs(game.player.x - e.x) < 620;
    const wind = e.timer > 0 && e.timer < 0.42 && near, flies = e.timer > 0.42 && since < 2.25;
    if (!wind && !flies) return show("langur-throw", 0, still);
    // in the clip he turns away to wind up, then throws to the left
    return show("langur-throw", wind ? (1 - e.timer / 0.42) * 7.9 : 8 + clamp(since * 9, 0, 19), { ...still, flip: e.facing > 0 });
  }
  if (k === "cobra" || k === "bronze-cobra") {
    const strike = { ...still, flip: e.facing > 0, y: e.y + e.h + 4 };
    if (e.mode === "coil") return show(k + "-strike", clamp(1 - e.clock / 0.42, 0, 1) * 4.9, { ...strike, rot: 0 });
    if (e.mode === "leap") return show(k + "-strike", 5 + clamp((e.vy + 560) / 1120, 0, 1) * 6, { ...strike, rot: e.facing * clamp(e.vy * 0.0006, -0.3, 0.3) });
    return show(k + "-sway", t * (k === "cobra" ? 8 : 5));
  }
  if (k === "elder") return elderMove(e, show, { ...still, rot: 0, flip: e.facing > 0, y: e.y + e.h });
  if (k === "guard") return show("guard-walk-b", Math.abs(e.vx) > 5 ? t * 11 : 0, { rot: 0 });
  if (k === "clockbird") return show("clockbird-hop", t * 15);
  if (k === "hush") return show("stillness-drift", t * 6);
  if (k === "scorpion") {
    const y = e.y + e.h + 5;
    if (e.mode === "aim") return show("scorpion-sting", reached(0.55 - e.clock, [0, 0.12, 0.34]), { ...still, y });
    if (!e.mode && e.timer > 1.75) return show("scorpion-sting", 3 + (2.2 - e.timer) * 9, { ...still, y });
    return show("scorpion-walk", t * (e.mode === "charge" ? 22 : 9), { ...still, y, rot: 0 });
  }
  if ((k === "ram" || k === "boar") && Math.abs(e.vx) > 12 && e.mode !== "dizzy") {
    return show(k + "-charge", e.mode === "charge" ? t * 18 : (e.step || 0) * 1.5, { ...still, y: e.y + e.h + 5, rot: 0 });
  }
  return o;
}

/* The elder: how far through each clip he is follows the clock of the fight. */
function elderMove(e, show, o) {
  if (!e.bowed) e.bowAt = 0;
  else {
    e.bowAt = e.bowAt || ambientTime;
    const i = (ambientTime - e.bowAt) * 7;         // puts the mango down, folds his hands, and stays so
    return show("elder-bow", i < 20 ? i : 20 + sway(i / 2, 4), o);
  }
  const k = 1 - e.timer / (e.hp <= e.maxHp / 2 ? 0.42 : 0.6), since = e.rested - e.timer;
  if (e.state === "crouch") return show("elder-leap-b", clamp(k, 0, 1) * 5.9, o);
  if (e.state === "leap") return show("elder-leap-b", 6 + clamp((e.vy + 700) / 1400, 0, 1) * 3.9, o);
  if (e.state === "aim") return show("elder-throw", clamp(k, 0, 1) * 5.9, o);
  if (e.state === "rest" && e.after === "leap" && since < 0.5) return show("elder-leap-b", 10 + clamp(since * 8, 0, 3.9), o);
  if (e.state === "rest" && e.after === "aim" && since < 1.1) return show("elder-throw", 6 + clamp(since * 9, 0, 9.9), o);
  return show("elder-idle", ambientTime * 6, o);
}

/* ----------------------------------------------------------------- effects */
/* A burst of painted light, dust or water, played once. */
const puffs = [];
function puff(name, x, y, h, from = 0, count = MOVES["fx-" + name].f.length, secs = count / 20) {
  puffs.push({ name: "fx-" + name, x, y, h, from, count, secs, born: ambientTime, turn: Math.random() < 0.5 });
}
function drawPuffs(camX) {
  for (let i = puffs.length - 1; i >= 0; i--) {
    const q = puffs[i], k = (ambientTime - q.born) / q.secs;
    if (k >= 1 || k < 0) { puffs.splice(i, 1); continue; }
    drawMove(q.name, q.from + k * q.count, q.x - camX, q.y, q.h, q.turn);
  }
}
