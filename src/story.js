"use strict";
/* Cutscenes: a film if there is one, else painted panels, both with captions. The full script for all six worlds is
   in docs/STORY.md; add a world's scene here when its levels are built. */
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
};

/* A film replaces the panels where the browser can play it. It is silent: the game
   plays the music from the same moment. cuts are the shot starts in seconds, one per
   caption, in the order the lines come above (tools/cut_cutscene.py makes the film). */
const FILMS = {
  world1: { src: "assets/story/world1.mp4", cuts: [0, 4.8, 9.6, 14.4, 19.2, 26.4, 31.2, 36, 40.8], end: 48 },
};

const Story = {
  scene: null, panel: 0, line: 0, done: null, film: null, lines: [], shot: -1, timer: 0,
  /* Start the download early so the film is ready when the level ends. */
  preload(name) {
    const v = document.getElementById("storyFilm"), film = FILMS[name];
    if (!film || !v.canPlayType || !v.canPlayType("video/mp4")) return null;
    if (v.getAttribute("src") !== film.src) { v.src = film.src; v.load(); }
    return v;
  },
  /* wait: seconds of dark first, so the victory tune can finish. */
  play(name, done, wait = 0) {
    this.scene = CUTSCENES[name]; this.panel = 0; this.line = 0; this.done = done;
    this.lines = this.scene.flatMap(p => p.lines);
    this.shot = -1;
    for (const p of this.scene) new Image().src = `assets/story/${p.art}.webp`;
    const box = document.getElementById("story");
    box.classList.remove("hidden");
    const v = this.preload(name);
    if (!v) { this.panels(); return; }
    this.film = { v, ...FILMS[name], rolling: false };
    box.classList.add("film", "waiting");
    v.currentTime = 0;
    this.timer = setTimeout(() => {
      const film = this.film;
      // still nothing after a while (old browser, dead network): use the panels
      this.timer = setTimeout(() => this.panels(), 6000);
      v.onplaying = () => {
        if (this.film !== film || film.rolling) return;
        clearTimeout(this.timer);
        film.rolling = true;
        box.classList.remove("waiting");
        AudioSys.restartMusic("story", v.currentTime);
      };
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
    if (this.film) { this.film.v.onplaying = this.film.v.onended = this.film.v.onerror = null; this.film.v.pause(); }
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
    if (i !== this.shot) { this.shot = i; this.caption(this.lines[i]); }
    const out = (f.cuts[i + 1] || f.end) - 0.35;
    document.getElementById("storyText").classList.toggle("faded", t < f.cuts[i] + 0.35 || t > out);
  },
  /* The page went to the background, or came back. */
  hold(on) {
    if (!this.film || !this.film.rolling) return;
    if (on) this.film.v.pause(); else this.film.v.play().catch(() => {});
  },
  caption([who, text]) {
    document.getElementById("storyText").classList.toggle("narrator", !who);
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
  },
  next() {
    if (!this.scene) return;
    if (this.film) {                              // skip to the next shot
      const f = this.film, to = f.cuts[this.shot + 1];
      if (!f.rolling) return;
      if (to === undefined) return this.end();
      f.v.currentTime = to;
      AudioSys.restartMusic("story", to);
      return;
    }
    if (++this.line < this.scene[this.panel].lines.length) { AudioSys.play("ui-move"); return this.show(false); }
    this.line = 0;
    AudioSys.play("page");
    if (++this.panel < this.scene.length) return this.show(true);
    this.end();
  },
  end() {
    if (!this.scene) return;
    this.stopFilm();
    this.scene = null;
    document.getElementById("story").classList.add("hidden");
    this.done();
  },
};
