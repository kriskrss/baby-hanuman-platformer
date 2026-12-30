"use strict";
/* Everything you hear. main.js calls play() for effects and tick() once a frame;
   tick() decides which music and place ambience belong to the moment and fades
   between them. Files come from tools/make_music.py and tools/make_sfx.py. */

/* Exact loop lengths in seconds. Each file carries LOOP_PAD of extra loop at both
   ends, so looping the middle is seamless even though AAC adds a little silence. */
const LOOP_PAD = 0.25;
const LOOPS = {
  title: 93.24, leap: 78.72, lake: 69.12, banyan: 60.2, temple: 83.2,
  court: 64.8, boss: 81.984, story: 60.48, sky: 68.88, storm: 57.6, stars: 64, still: 70.4, hush: 64, river: 60.8, lamps: 74.4, forge: 64, sumo: 76.8, ashram: 67.2, walk: 76.8, school: 76.8, exam: 59.52, film2: 48, film3: 48, film4: 48, film5: 48, film6: 48,
  film7: 64.8, film8: 60, film9: 50.4, film10: 26.4, film11: 27.6, film12: 31.2, film13: 40.8,
  "amb-jungle": 27, "amb-lake": 27, "amb-wind": 27, "amb-cave": 27, "amb-rain": 27, "amb-night": 27,
};
/* Effects, with how many takes each has. Long ones are stored as AAC. */
const TAKES = {
  "step-grass": 6, "step-stone": 6, "step-wood": 4, "step-soft": 4, jump: 4, land: 4, "land-hard": 2,
  "gada-swing": 5, "gada-hit": 5, "gada-ko": 3, dash: 2, hurt: 2, mango: 1, bud: 1, vine: 2, reflect: 2,
  "bee-buzz": 1, draft: 1, "cobra-hiss": 2, "venom-spit": 2, splat: 3, "langur-chatter": 3, "langur-yelp": 2,
  strike: 2, dive: 2, charge: 1, dart: 2,                        // snakes, birds, chargers, clockwork wasps
  "boulder-pickup": 2, "boulder-throw": 2, "boulder-smash": 3, splash: 3, crumble: 2, "crumble-fall": 2,
  lamp: 1, "elder-roar": 1, "elder-call": 2, "elder-leap": 2, "elder-land": 2,
  thunder: 2, zap: 1, chomp: 1, honk: 2, "rahu-growl": 2,
  chant: 1, "pot-break": 4, mend: 1, bleat: 2, "ele-rumble": 1,
  clang: 3, whoomp: 2, trumpet: 1,
  "boss-gather": 1, "boss-blast": 2, "breathe-in": 1, heartbeat: 1, "wave-roar": 1,
  "ui-move": 1, "ui-ok": 1, page: 3,
  // Hanuman himself (tools/make_voice.py)
  "v-jump": 3, "v-swing": 3, "v-dash": 2, "v-bud": 2, "v-hurt": 2, "v-fall": 1, "v-ko": 3, "v-mango": 2,
  "v-lift": 1, "v-back": 1, "v-win": 1,
};
const LONG = ["checkpoint", "heal", "death", "respawn", "wall-break", "mango-all", "elder-bow", "win", "boss-rise", "wake"];
const TUNED = new Set(["mango", "mango-all", "reflect", "bud", "lamp", "ui-move", "ui-ok", "chant", "mend", ...LONG]);
const MIX = { master: 0.9, music: 0.72, amb: 0.8, sfx: 0.95 };
/* Where the two sliders in the settings stand, 0 to 10. Ears hear steps, not amounts, so quiet ones are closer together. */
const slider = v => ((v === undefined ? 10 : v) / 10) ** 1.7;
const ROOM = 0.1;                                  // every place has a little air round it; caves have more
/* The notes a run of mangoes climbs: the raga of the music that is playing. */
const RAGA = { major: [0, 2, 4, 5, 7, 9, 11, 12], minor: [0, 2, 3, 5, 7, 8, 10, 12], yaman: [0, 2, 4, 7, 9, 11, 12, 14], still: [0, 3, 5, 7, 10, 12, 15, 17],
  leap: [0, 2, 4, 7, 11, 12, 14, 16], banyan: [0, 2, 5, 7, 9, 12, 14, 17], temple: [0, 1, 4, 5, 7, 8, 11, 12], khamaj: [0, 2, 4, 5, 7, 9, 10, 12],
  sky: [0, 2, 4, 7, 9, 12, 14, 16], storm: [0, 2, 5, 7, 10, 12, 14, 17], walk: [0, 2, 5, 7, 11, 12, 14, 17] };
const SCALES = { lake: "yaman", stars: "yaman", court: "khamaj", ashram: "khamaj", river: "major", school: "major", lamps: "minor", forge: "minor", hush: "still" };

const AudioSys = {
  ctx: null, muted: false, buffers: {}, tracks: new Map(), loops: {},
  last: {}, recent: {}, level: { music: 1, sfx: 1 },
  music: null, amb: null, chain: 0, chainAt: 0, duckedUntil: 0, voiceUntil: 0,

  init() {
    if (this.ctx) {
      if (this.ctx.state !== "running" && game.state !== "paused") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const limiter = ctx.createDynamicsCompressor();
    Object.entries({ threshold: -9, knee: 6, ratio: 8, attack: 0.003, release: 0.18 })
      .forEach(([k, v]) => { limiter[k].value = v; });
    limiter.connect(ctx.destination);
    this.master = gain(this.muted ? 0 : MIX.master, limiter);
    this.tone = ctx.createBiquadFilter();           // closes when Hanuman falls
    this.tone.type = "lowpass"; this.tone.frequency.value = 18000; this.tone.Q.value = 0.4;
    this.tone.connect(this.master);
    this.musicOut = gain(this.level.music, this.tone);
    this.musicBus = gain(MIX.music, this.musicOut);
    this.ambBus = gain(MIX.amb * this.level.sfx, this.tone);
    this.sfxBus = gain(MIX.sfx * this.level.sfx, this.master);
    this.voiceBus = gain(this.level.sfx, this.master);        // the storyteller
    const cave = ctx.createConvolver();
    cave.buffer = this.caveEcho();
    cave.connect(this.master);
    this.echo = gain(0, cave);
    this.sfxBus.connect(this.echo);

    const load = (name, ext, again = true) => this.fetchBuffer(`sfx/${name}.${ext}`).then(b => {
      if (!b) { if (again) setTimeout(() => load(name, ext, false), 5000); return; }
      this.buffers[name] = b;
      if (name === "bee-buzz" || name === "draft") this.startLoop(name);
    });
    for (const [name, n] of Object.entries(TAKES)) {
      if (n === 1) load(name, "wav");
      else for (let i = 1; i <= n; i++) load(`${name}-${i}`, "wav");
    }
    for (const name of LONG) load(name, "m4a");
  },
  /* A missing or undecodable file should never break the game. */
  fetchBuffer(file) {
    return fetch(`assets/audio/${file}`)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(data => new Promise((ok, no) => this.ctx.decodeAudioData(data, ok, no)))
      .catch(() => null);
  },
  caveEcho() {
    const rate = this.ctx.sampleRate, n = Math.floor(rate * 1.9), buf = this.ctx.createBuffer(2, n, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let soft = 0;
      for (let i = 0; i < n; i++) {
        const t = i / rate;
        soft += (0.55 * Math.exp(-t * 1.6) + 0.04) * (Math.random() * 2 - 1 - soft);  // darkens as it fades
        d[i] = soft * Math.exp(-t * 3.4) * Math.min(1, t / 0.012);
      }
    }
    return buf;
  },

  /* ---------------------------------------------------------------- effects */
  /* x is a place in the world: things to the left sound from the left, and things
     off the screen fade with distance. No take is heard twice in a row, and the same
     sound starting twice within a blink, or a fourth time in a third of a second, is
     dropped: copies only add loudness and mud. */
  play(name, vol = 1, rate = 1, x = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime, side = x === null ? 0 : x - game.camera.x - VIEW_W / 2;
    vol *= Math.max(0, Math.min(1, 1.6 - Math.abs(side) / VIEW_W));
    const recent = this.recent[name] = (this.recent[name] || []).filter(t => now - t < 0.33);
    if (vol < 0.02 || recent.length > 2 || now - recent[recent.length - 1] < 0.03) return;
    const takes = TAKES[name] || 1;
    let take = 1 + Math.floor(Math.random() * takes);
    if (takes > 1 && take === this.last[name]) take = take % takes + 1;
    const buf = this.buffers[takes > 1 ? `${name}-${take}` : name];
    if (!buf) return;
    this.last[name] = take; recent.push(now);
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = buf;
    src.playbackRate.value = rate * (TUNED.has(name) ? 1 : 0.95 + Math.random() * 0.1);
    g.gain.value = vol;
    src.connect(g);
    if (x !== null && this.ctx.createStereoPanner) {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = Math.max(-0.75, Math.min(0.75, side / (VIEW_W * 0.6)));
      g.connect(pan).connect(this.sfxBus);
    } else g.connect(this.sfxBus);
    src.start();
  },
  /* His voice. chance keeps him from shouting at every step, and he finishes one
     sound before starting another unless it matters (chance 1). */
  voice(name, chance = 1, wait = 0) {
    if (!this.ctx || Math.random() > chance) return;
    const now = this.ctx.currentTime;
    if (chance < 1 && now < this.voiceUntil) return;
    this.voiceUntil = now + wait + 0.9;
    if (wait) setTimeout(() => this.play(name, 0.6), wait * 1000); else this.play(name, 0.6);
  },
  /* Mangoes picked quickly climb the scale; the last one in a level rings out. */
  mango(x, last) {
    this.chain = game.time - this.chainAt < 1.8 && game.time >= this.chainAt ? this.chain + 1 : 0;
    this.chainAt = game.time;
    const tune = LEVELS[game.index].music, scale = RAGA[SCALES[tune] || tune] || RAGA.leap;
    this.play("mango", 1, 2 ** (scale[Math.min(this.chain, scale.length - 1)] / 12), x);
    if (last) { this.play("mango-all", 1); this.voice("v-win", 1, 0.3); } else this.voice("v-mango", 0.15);
  },
  startLoop(name) {
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = this.buffers[name];
    src.loop = true;
    g.gain.value = 0;
    src.connect(g).connect(this.sfxBus);
    src.start();
    this.loops[name] = g;
  },
  setLoop(name, level, ease = 0.15) {
    if (this.loops[name]) this.loops[name].gain.setTargetAtTime(level, this.ctx.currentTime, ease);
  },
  setBuzz(level) { this.setLoop("bee-buzz", level); },

  /* ------------------------------------------------------------------ music */
  /* Decoded music is large, so only the last few tracks are kept. */
  track(name) {
    let t = this.tracks.get(name);
    if (!t) t = this.fetchBuffer(`${name}.m4a`).then(b => { if (!b) this.tracks.delete(name); return b; });
    this.tracks.delete(name);
    this.tracks.set(name, t);
    while (this.tracks.size > 5) this.tracks.delete(this.tracks.keys().next().value);
    return t;
  },
  /* Start a track from a given moment, to stay with a film. */
  restartMusic(name, from) {
    if (!this.ctx) return;
    this.fadeTo("music", null, 0.3);
    this.fadeTo("music", name, 0.3, from);
  },
  /* slot is "music" or "amb"; name may be null for silence. */
  fadeTo(slot, name, secs, from = null) {
    const old = this[slot];
    if ((old ? old.name : null) === name) return;
    const now = this.ctx.currentTime;
    if (old && old.src) {
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setTargetAtTime(0, now, secs / 4);
      old.src.stop(now + secs * 1.5);
    }
    if (!name) { this[slot] = null; return; }
    const cur = this[slot] = { name, src: null, gain: null };
    this.track(name).then(buf => {
      if (this[slot] !== cur) return;               // the moment has passed
      if (!buf) {                                   // the network dropped: tick() asks again in a while
        setTimeout(() => { if (this[slot] === cur) this[slot] = null; }, 5000);
        return;
      }
      const src = cur.src = this.ctx.createBufferSource(), g = cur.gain = this.ctx.createGain();
      const t = this.ctx.currentTime, late = t - now;    // it may have had to load first
      src.buffer = buf;
      src.loop = true;
      src.loopStart = LOOP_PAD;
      src.loopEnd = LOOP_PAD + LOOPS[name];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + secs * 0.5);
      src.connect(g).connect(slot === "music" ? this.musicBus : this.ambBus);
      src.start(t, LOOP_PAD + (from === null ? 0 : (from + late) % LOOPS[name]));
    });
  },
  /* Lower the music for a moment so a big sound has room. */
  duck(secs) { if (this.ctx) this.duckedUntil = Math.max(this.duckedUntil, this.ctx.currentTime + secs); },

  tick() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime, st = game.state, place = LEVELS[game.index];
    const front = st === "title" || st === "story";
    const film = st === "story" && Story.film;
    if (film && !film.rolling) this.track(film.music);      // quiet until the film starts
    const music = film ? (film.rolling ? film.music : null) : front ? st : game.fight ? place.boss || "boss" : place.music;
    this.fadeTo("music", music, game.fight ? 0.6 : 1.6);
    this.fadeTo("amb", st === "title" ? "amb-jungle" : front ? null : place.amb, 2);
    if (st === "playing" && game.level.boss) { this.track(place.boss || "boss"); this.track(place.music); }
    if (game.fight) Story.preload(place.world.story);
    this.musicBus.gain.setTargetAtTime(MIX.music * (now < this.duckedUntil ? 0.3 : Narrator.src ? 0.42 : 1), now, now < this.duckedUntil ? 0.05 : 0.5);
    this.tone.frequency.setTargetAtTime(st === "dead" ? 480 : 18000, now, st === "dead" ? 0.12 : 0.35);
    this.echo.gain.setTargetAtTime(ROOM + (front ? 0 : place.echo), now, 0.2);
    this.setLoop("draft", st === "playing" && game.player.lifted ? 0.5 : 0, 0.18);
    if (st !== "playing") this.setBuzz(0);
  },

  /* Quiet everything while paused or in a background tab. */
  suspend(on) { if (this.ctx) { if (on) this.ctx.suspend(); else this.ctx.resume(); } },
  /* The sliders: music on its own; effects, places and voices together. */
  setLevels(music, sfx) {
    this.level = { music: slider(music), sfx: slider(sfx) };
    if (!this.ctx) return;
    const now = this.ctx.currentTime, to = (bus, v) => bus.gain.setTargetAtTime(v, now, 0.04);
    to(this.musicOut, this.level.music);
    to(this.ambBus, MIX.amb * this.level.sfx); to(this.sfxBus, MIX.sfx * this.level.sfx); to(this.voiceBus, this.level.sfx);
  },
  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : MIX.master, this.ctx.currentTime, 0.02);
    return this.muted;
  },
};

/* Menu sounds. */
for (const kind of ["click", "pointerover", "focusin"]) {
  document.addEventListener(kind, e => {
    const b = e.target.closest && e.target.closest(".overlay button");
    if (!b || b.disabled) return;
    if (kind === "click") { AudioSys.init(); AudioSys.play("ui-ok"); }
    else if (kind === "focusin" || !b.contains(e.relatedTarget)) AudioSys.play("ui-move");
  });
}
/* Browsers only allow sound after a first press, so the title music waits for one. */
for (const kind of ["pointerdown", "touchend"]) document.addEventListener(kind, () => AudioSys.init(), { passive: true });
