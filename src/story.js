"use strict";
/* Cutscenes: a film if there is one, else painted panels, both with captions. These six
   end the worlds; the scenes before each level and the ending are in tales.js. */
const CUTSCENES = {
  world1: [
    { art: "story-door", move: "in", lines: [
      ["", "Behind the elder's door there was no treasure. There was a mango, and it glowed."],
      ["Maruti", "It is very good. But it is not the one."],
      ["Elder", "Which one, little one?"],
      ["Maruti", "The big one. It was in the sky this morning."],
    ] },
    { art: "story-roof", move: "right", lines: [
      ["Elder", "I have watched that fruit for ninety years. Nobody has ever picked it."],
      ["Maruti", "Did anybody jump?"],
      ["Elder", "...No. I do not believe anybody jumped."],
    ] },
    { art: "story-leap", move: "up", lines: [
      ["", "His mother had told him the wind was his father."],
      ["", "That morning, for the first time, he leaned on it."],
    ] },
  ],
  world2: [
    { art: "world2a", move: "in", lines: [
      ["Maruti", "You are bigger than you looked."],
      ["Surya", "So are you."],
    ] },
    { art: "world2b", move: "right", lines: [
      ["Rahu", "You promised me the sun! There is a monkey eating it!"],
      ["Indra", "If the sun goes out, everything ends. Forgive me, child."],
    ] },
    { art: "world2c", move: "out", lines: [
      ["", "There was one white flash, and no sound at all."],
      ["", "The wind had one son on that mountain."],
      ["", "It lay down beside him, and would not get up."],
    ] },
  ],
  world3: [
    { art: "world3a", move: "in", lines: [
      ["", "The wind had carried his son into a cave, and every breath in the world went with him."],
      ["Brahma", "Vayu. They are dying out there."],
      ["Vayu", "So was he."],
      ["", "Brahma knelt, and laid a hand on the boy. And the wind let go."],
    ] },
    { art: "world3b", move: "out", lines: [
      ["Maruti", "Father? My face hurts."],
      ["", "And every tree in Kishkindha bowed at once."],
    ] },
  ],
  world4: [
    { art: "world4a", move: "in", lines: [
      ["", "They gave him the best seat in heaven. His feet did not reach the edge."],
      ["Brahma", "No weapon of mine will end you."],
      ["Surya", "A hundredth part of my light. And when you are ready, lessons."],
      ["Indra", "I broke your jaw. I cannot unbreak it. But nobody will forget who took my thunderbolt on the chin. Hanuman."],
      ["Hanuman", "Ha-nu-man."],
    ] },
    { art: "world4b", move: "right", lines: [
      ["Anjana", "What did they give you?"],
      ["Hanuman", "Everything!"],
      ["", "She laughed. Then she looked at the size of the gada, and at the size of the world."],
    ] },
  ],
  world5: [
    { art: "world5a", move: "in", lines: [
      ["Eldest sage", "Child, you do not know how strong you are. So: you shall not know how strong you are."],
      ["Hanuman", "I had something. Just now. What was it?"],
      ["Anjana", "For ever?"],
      ["Eldest sage", "Until someone who loves him reminds him, on the day it is needed."],
    ] },
    { art: "world5b", move: "out", lines: [
      ["Hanuman", "Am I still me?"],
      ["Anjana", "You mended nineteen water pots today without being told. You are more you than you were yesterday."],
    ] },
  ],
  world6: [
    { art: "world6a", move: "in", lines: [
      ["Surya", "You have learned it all, and you did it backwards. Go home."],
      ["Hanuman", "I have not paid you."],
      ["Surya", "Watching you was the payment."],
      ["Hanuman", "That is not how it works."],
      ["Surya", "Then look after my son, Sugriva. He will need a friend more than he will need a crown."],
    ] },
    { art: "world6b", move: "right", lines: [
      ["", "The elder was asleep by the door, with a mango in his lap. He had been keeping it for somebody."],
    ] },
    { art: "world6c", move: "out", lines: [
      ["", "Years later, on a southern shore."],
      ["Jambavan", "Why are you so quiet, son of the wind? Have you forgotten?"],
      ["", "The sea went still. Somewhere, a breath was drawn in."],
    ] },
  ],
};

/* A film replaces the panels where the browser can play it. It is silent: the game
   plays the music from the same moment, its own track if music names one. cuts are the shot starts in seconds, one per
   caption, in the order the lines come above, or in lines where the film tells it
   differently ("" is a shot without words). tools/cut_cutscene.py makes the films. */
const FILMS = {
  world1: { src: "assets/story/world1.mp4", cuts: [0, 4.8, 9.6, 14.4, 19.2, 26.4, 31.2, 36, 40.8], end: 48 },
  world2: { src: "assets/story/world2.mp4", music: "film2", cuts: [0, 4.8, 9.6, 14.4, 21.6, 24, 31.2, 38.4], end: 48, lines: [
    ["Maruti", "You are bigger than you looked."],
    ["Surya", "So are you."],
    ["Rahu", "You promised me the sun! There is a monkey eating it!"],
    ["Indra", "If the sun goes out, everything ends. Forgive me, child."],
    ["", ""],
    ["", ""],
    ["", "The wind had one son on that mountain."],
    ["", "It lay down beside him, and would not get up."],
  ] },
  world3: { src: "assets/story/world3.mp4", music: "film3", cuts: [0, 7.2, 12, 16.8, 24, 28.8, 33.6, 38.4, 43.2], end: 48, lines: [
    ["", "The wind had carried his son into a cave, and every breath in the world went with him."],
    ["Brahma", "Vayu. They are dying out there."],
    ["Vayu", "So was he."],
    ["", ""],
    ["", ""],
    ["", "And the wind let go."],
    ["", ""],
    ["Maruti", "Father? My face hurts."],
    ["", "And every tree in Kishkindha bowed at once."],
  ] },
  world4: { src: "assets/story/world4.mp4", music: "film4", cuts: [0, 4.8, 9.6, 14.4, 19.2, 26.4, 31.2, 36, 40.8], end: 48, lines: [
    ["", "They gave him the best seat in heaven. His feet did not reach the edge."],
    ["Brahma", "No weapon of mine will end you."],
    ["Surya", "A hundredth part of my light. And when you are ready, lessons."],
    ["Indra", "I broke your jaw. I cannot unbreak it."],
    ["Indra", "But nobody will forget who took my thunderbolt on the chin. Hanuman."],
    ["Hanuman", "Ha-nu-man."],
    ["Anjana", "What did they give you?"],
    ["Hanuman", "Everything!"],
    ["", "She laughed. Then she looked at the size of the gada, and at the size of the world."],
  ] },
  world5: { src: "assets/story/world5.mp4", music: "film5", cuts: [0, 4.8, 9.6, 16.8, 21.6, 26.4, 33.6, 38.4], end: 48, lines: [
    ["Eldest sage", "Child, you do not know how strong you are."],
    ["Eldest sage", "So: you shall not know how strong you are."],
    ["", ""],
    ["Hanuman", "I had something. Just now. What was it?"],
    ["Anjana", "For ever?"],
    ["Eldest sage", "Until someone who loves him reminds him, on the day it is needed."],
    ["Hanuman", "Am I still me?"],
    ["Anjana", "You mended nineteen water pots today without being told. You are more you than you were yesterday."],
  ] },
  world6: { src: "assets/story/world6.mp4", music: "film6", cuts: [0, 4.8, 9.6, 14.4, 19.2, 26.4, 33.6, 40.8], end: 48, lines: [
    ["Surya", "You have learned it all, and you did it backwards. Go home."],
    ["Hanuman", "I have not paid you."],
    ["Surya", "Watching you was the payment."],
    ["Hanuman", "That is not how it works."],
    ["Surya", "Then look after my son, Sugriva. He will need a friend more than he will need a crown."],
    ["", "The elder was asleep by the door, with a mango in his lap. He had been keeping it for somebody."],
    ["Jambavan", "Why are you so quiet, son of the wind? Have you forgotten?"],
    ["", ""],
  ] },
  // the first scene, the opening of each world, and the ending: one shot to each line in tales.js
  level1: { src: "assets/story/intro.mp4", music: "film7", cuts: [0, 4.8, 9.6, 16.8, 21.6, 26.4, 33.6, 38.4, 43.2, 48, 52.8, 60], end: 64.8 },
  level6: { src: "assets/story/open-2.mp4", music: "film10", cuts: [0, 4.8, 9.6, 16.8, 21.6], end: 26.4 },
  level11: { src: "assets/story/open-3.mp4", music: "film13", cuts: [0, 7.2, 12, 16.8, 21.6, 26.4, 31.2, 36], end: 40.8 },
  level16: { src: "assets/story/open-4.mp4", music: "film12", cuts: [0, 4.8, 9.6, 16.8, 21.6, 26.4], end: 31.2 },
  level21: { src: "assets/story/open-5.mp4", music: "film11", cuts: [0, 7.2, 12, 18, 22.8], end: 27.6 },
  level26: { src: "assets/story/open-6.mp4", music: "film9", cuts: [0, 7.2, 12, 16.8, 21.6, 26.4, 31.2, 38.4, 43.2], end: 50.4 },
  ending: { src: "assets/story/ending.mp4", music: "film8", cuts: [0, 7.2, 14.4, 19.2, 24, 31.2, 36, 43.2, 50.4], end: 60 },
};

const Story = {
  scene: null, name: "", more: false, panel: 0, line: 0, done: null, film: null, lines: [], shot: -1, timer: 0,
  /* Start the download early so the film is ready when the level ends. */
  preload(name) {
    const v = document.getElementById("storyFilm"), film = FILMS[name];
    if (!film || !v.canPlayType || !v.canPlayType("video/mp4")) return null;
    v.preload = "auto";
    if (v.getAttribute("src") !== film.src || v.error) { v.src = film.src; v.load(); }
    return v;
  },
  /* Get a scene's pictures before they are needed. */
  fetch(name, playing = false) {
    const film = FILMS[name];
    if (film && !playing && !(navigator.connection && navigator.connection.saveData)) fetch(film.src).catch(() => {});
    if (!film) for (const p of CUTSCENES[name] || []) new Image().src = `assets/story/${p.art}.webp`;
    if (CUTSCENES[name]) for (const [who] of filmLines(name)) if (who) new Image().src = this.face(who, name);
    Narrator.fetch(name);
  },
  /* A speaker's portrait. The thunderbolt at the end of World 2 leaves its mark on his jaw, and it stays. */
  face(who, name) {
    const [, kind, n] = /^(level|world)?(\d*)/.exec(name), after = !kind || (kind === "level" ? n > 10 : n > 2);
    return `assets/story/faces/${who === "Maruti" && after ? "hanuman" : who.toLowerCase().replace(" ", "-")}.webp`;
  },
  /* Several scenes, one after the other. Skip leaves the lot. */
  playAll(names, done, wait = 0) {
    const [first, ...rest] = names;
    if (rest[0]) this.fetch(rest[0]);
    this.play(first, () => { if (rest.length) this.playAll(rest, done); else done(); }, wait);
    this.all = done;
    this.more = rest.length > 0;
  },
  skip() {
    if (!this.scene) return;
    if (this.all) this.done = this.all;
    this.end();
  },
  /* wait: seconds of dark first, so the victory tune can finish. */
  play(name, done, wait = 0) {
    this.scene = CUTSCENES[name]; this.panel = 0; this.line = 0; this.done = done; this.all = null; this.name = name; this.more = false;
    this.lines = (FILMS[name] && FILMS[name].lines) || this.scene.flatMap(p => p.lines);
    this.shot = -1;
    this.fetch(name, true);
    const box = document.getElementById("story");
    box.classList.remove("hidden");
    const v = this.preload(name);
    if (!v) { this.panels(); return; }
    this.film = { v, music: "story", ...FILMS[name], rolling: false };
    box.classList.add("film", "waiting");
    v.currentTime = 0;
    this.timer = setTimeout(() => {
      const film = this.film;
      // still nothing after a while (old browser, dead network): use the panels
      this.timer = setTimeout(() => this.panels(), 6000);
      v.onplaying = () => {
        if (this.film !== film) return;
        if (film.rolling) {                       // it had to stop and load: bring the music back to the picture
          if (film.stuck && performance.now() - film.stuck > 400) AudioSys.restartMusic(film.music, v.currentTime);
          film.stuck = 0;
          return;
        }
        clearTimeout(this.timer);
        film.rolling = true;
        box.classList.remove("waiting");
        AudioSys.restartMusic(film.music, v.currentTime);
      };
      v.onwaiting = () => { film.stuck = film.stuck || performance.now(); };
      v.onended = () => { if (this.film === film) this.end(); };
      v.onerror = () => { if (this.film === film) this.panels(); };
      const go = v.play();
      if (go) go.catch(() => { if (this.film === film && !document.hidden) this.panels(); });
    }, wait * 1000);
  },
  /* Fall back to the painted panels. */
  panels() {
    this.stopFilm();
    this.panel = this.line = 0;
    this.show(true);
  },
  stopFilm() {
    clearTimeout(this.timer);
    if (this.film) { this.film.v.onplaying = this.film.v.onwaiting = this.film.v.onended = this.film.v.onerror = null; this.film.v.pause(); }
    this.film = null;
    document.getElementById("story").classList.remove("film", "waiting");
  },
  /* Called every frame: keeps the caption with the picture. */
  tick() {
    const f = this.film;
    if (!f || !f.rolling) return;
    const t = f.v.currentTime;
    let i = f.cuts.length - 1;
    while (i > 0 && t < f.cuts[i] - 0.02) i--;
    if (i !== this.shot) {
      this.shot = i;
      this.caption(this.lines[i]);
      if (this.lines[i][1]) Narrator.say(this.name, this.lines[i][1]);   // a silent shot lets the last line finish
    }
    const out = (f.cuts[i + 1] || f.end) - 0.35;
    document.getElementById("storyText").classList.toggle("faded", !this.lines[i][1] || t < f.cuts[i] + 0.35 || t > out);
  },
  /* The page went to the background, or came back. */
  hold(on) {
    if (!this.film || !this.film.rolling) return;
    if (on) this.film.v.pause(); else this.film.v.play().catch(() => {});
  },
  caption([who, text]) {
    document.getElementById("storyText").classList.toggle("narrator", !who);
    if (who) document.getElementById("storyFace").src = this.face(who, this.name);
    document.getElementById("storyWho").textContent = who;
    document.getElementById("storyLine").textContent = text;
  },
  show(newPanel) {
    const p = this.scene[this.panel];
    if (newPanel) {
      const img = document.getElementById("storyArt");
      img.src = `assets/story/${p.art}.webp`;
      img.className = "";
      void img.offsetWidth;                       // restart the slow camera move
      img.className = `move-${p.move}`;
    }
    document.getElementById("storyText").classList.remove("faded");
    this.caption(p.lines[this.line]);
    // the page turns by itself once it has been read, but the player starts the level
    const last = this.panel === this.scene.length - 1 && this.line === p.lines.length - 1;
    Narrator.say(this.name, p.lines[this.line][1], last && !this.more ? null : () => this.next());
    document.getElementById("backBtn").hidden = this.panel === 0 && this.line === 0;
  },
  next() {
    if (!this.scene) return;
    if (this.film) {                              // skip to the next shot
      const f = this.film, to = f.cuts[this.shot + 1];
      if (!f.rolling) return;
      Narrator.hush();
      if (to === undefined) return this.end();
      f.v.currentTime = to;
      AudioSys.restartMusic(f.music, to);
      return;
    }
    if (++this.line < this.scene[this.panel].lines.length) { AudioSys.play("ui-move"); return this.show(false); }
    this.line = 0;
    AudioSys.play("page");
    if (++this.panel < this.scene.length) return this.show(true);
    this.end();
  },
  /* One page back. In a film, one shot back. */
  back() {
    if (!this.scene) return;
    if (this.film) {
      const f = this.film;
      if (!f.rolling) return;
      const to = f.cuts[Math.max(0, this.shot - 1)];
      Narrator.hush();
      this.shot = -1;                             // so that its line is read again
      f.v.currentTime = to;
      AudioSys.restartMusic(f.music, to);
      return;
    }
    if (this.panel === 0 && this.line === 0) return;
    AudioSys.play("ui-move");
    if (--this.line >= 0) return this.show(false);
    this.panel--;
    this.line = this.scene[this.panel].lines.length - 1;
    this.show(true);
  },
  end() {
    if (!this.scene) return;
    this.stopFilm();
    Narrator.hush();
    this.scene = null;
    document.getElementById("story").classList.add("hidden");
    this.done();
  },
};
