"use strict";
/* Cutscenes: painted panels with captions. The full script for all six worlds is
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

const Story = {
  scene: null, panel: 0, line: 0, done: null,
  play(name, done) {
    this.scene = CUTSCENES[name]; this.panel = 0; this.line = 0; this.done = done;
    for (const p of this.scene) new Image().src = `assets/story/${p.art}.webp`;
    document.getElementById("story").classList.remove("hidden");
    this.show(true);
  },
  show(newPanel) {
    const p = this.scene[this.panel], [who, text] = p.lines[this.line];
    if (newPanel) {
      const img = document.getElementById("storyArt");
      img.src = `assets/story/${p.art}.webp`;
      img.className = "";
      void img.offsetWidth;                       // restart the slow camera move
      img.className = `move-${p.move}`;
    }
    const cap = document.getElementById("storyText");
    cap.classList.toggle("narrator", !who);
    document.getElementById("storyWho").textContent = who;
    document.getElementById("storyLine").textContent = text;
  },
  next() {
    if (!this.scene) return;
    if (++this.line < this.scene[this.panel].lines.length) { AudioSys.play("ui-move"); return this.show(false); }
    this.line = 0;
    AudioSys.play("page");
    if (++this.panel < this.scene.length) return this.show(true);
    this.end();
  },
  end() {
    if (!this.scene) return;
    this.scene = null;
    document.getElementById("story").classList.add("hidden");
    this.done();
  },
};
