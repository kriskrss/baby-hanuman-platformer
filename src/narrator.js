"use strict";
/* Reads the story aloud. Every line has a number: level3-2 is the second line before
   level 3, world2-4 is the caption of the fourth shot of film 2. The recordings are
   assets/audio/voice/<number>.m4a; a line without one is simply not read. */
const filmLines = name => (FILMS[name] && FILMS[name].lines) || CUTSCENES[name].flatMap(p => p.lines);
function lineId(name, text) {
  const i = text ? filmLines(name).findIndex(l => l[1] === text) : -1;
  return i < 0 ? null : `${name}-${i + 1}`;
}

const Narrator = {
  src: null, turn: 0, takes: new Map(),
  has(id) { return id !== null && VOICED[id] !== undefined; },
  take(id) {
    if (!this.takes.has(id)) this.takes.set(id, AudioSys.fetchBuffer(`voice/${id}.m4a`).then(b => { if (!b) this.takes.delete(id); return b; }));
    const take = this.takes.get(id);
    while (this.takes.size > 40) this.takes.delete(this.takes.keys().next().value);
    return take;
  },
  /* Have a scene's lines ready before it opens. */
  fetch(name) {
    if (!AudioSys.ctx || !CUTSCENES[name]) return;
    for (const l of filmLines(name)) { const id = lineId(name, l[1]); if (this.has(id)) this.take(id); }
  },
  hush() {
    this.turn++;
    if (this.src) { this.src.onended = null; try { this.src.stop(); } catch (e) { /* not started */ } }
    this.src = null;
  },
  /* after runs when the line has been read to the end, and only if it was heard. */
  say(name, text, after = null) {
    this.hush();
    const id = lineId(name, text), turn = this.turn;
    if (!AudioSys.ctx || !this.has(id)) return;
    this.take(id).then(buf => {
      if (!buf || turn !== this.turn) return;       // the page has been turned already
      const src = this.src = AudioSys.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(AudioSys.voiceBus);
      src.onended = () => {
        if (turn !== this.turn) return;
        this.src = null;
        const go = () => {
          if (turn !== this.turn || AudioSys.muted) return;
          if (document.hidden) setTimeout(go, 900); else after();
        };
        if (after) setTimeout(go, 900);
      };
      src.start(AudioSys.ctx.currentTime + 0.15);
    });
  },
};
