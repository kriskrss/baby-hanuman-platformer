"use strict";
/* Keeps worlds on the device so that they can be played without the internet. sw.js answers
   for the network; this decides what a world needs and fetches it: by itself once one of the
   world's levels has been opened, or the whole game from the settings card. */
const Offline = {
  list: null, saved: new Set(), busy: false, part: 0, failed: false, queue: [], changed() {},
  can: "serviceWorker" in navigator && typeof caches !== "undefined" &&
    (!["localhost", "127.0.0.1"].includes(location.hostname) || /[?&]offline\b/.test(location.search)),

  start() {
    if (!this.can) return;
    navigator.serviceWorker.register("sw.js").catch(() => { this.can = false; this.changed(); });
    this.look();
  },
  /* Everything a world shows and plays, the parts all worlds share among them. */
  filesFor(w) {
    const world = WORLDS[w], want = new Set(), add = (...paths) => paths.forEach(p => want.add(p));
    for (const path in this.list) if (/^assets\/(sprites|icons|audio\/sfx|story\/faces)\//.test(path)) add(path);
    const music = new Set(["title", "story", "boss", "amb-jungle"]), scenes = [world.story], clips = new Set();
    world.levels.forEach((lv, n) => {
      const L = lv.build();
      add(`assets/backgrounds/${lv.on}.webp`);
      for (const { sky } of L.zones) {
        add(`assets/backgrounds/${sky}.webp`);
        for (const i of AIRY.get(sky) || THREE) add(`assets/middle/${sky}-${i}.webp`);
      }
      for (const name of clipsFor(L)) clips.add(name);
      music.add(lv.music).add(lv.amb).add(lv.boss || "boss");
      scenes.push(`level${world.first + n + 1}`);
    });
    if (w === WORLDS.length - 1) scenes.push("ending");
    for (const name of scenes) {
      for (const p of CUTSCENES[name] || []) add(`assets/story/${p.art}.webp`);
      if (FILMS[name]) { add(FILMS[name].src); music.add(FILMS[name].music || "story"); }
      for (const id in VOICED) if (id.startsWith(`${name}-`)) add(`assets/audio/voice/${id}.m4a`);
    }
    for (const name of music) if (name) add(`assets/audio/${name}.m4a`);
    for (const name of clips) add(`assets/moves/${name}.webp`);
    return [...want].filter(path => this.list[path]);
  },
  key(path) { return new URL(`${path}?h=${this.list[path][0]}`, document.baseURI).href; },
  async missing(w) {
    const files = await caches.open("files"), have = new Set((await files.keys()).map(r => r.url));
    return this.filesFor(w).filter(path => !have.has(this.key(path)));
  },
  /* Which worlds are here already? */
  async look() {
    try {
      this.list = this.list || await (await fetch("offline.json")).json();
      for (let w = 0; w < WORLDS.length; w++) if (!(await this.missing(w)).length) this.saved.add(w); else this.saved.delete(w);
    } catch (e) { /* no list, nothing saved */ }
    this.changed();
  },
  /* A level has been opened: keep its world, once the level itself has loaded. */
  visit(w) {
    if (!this.can || this.saved.has(w) || (navigator.connection && navigator.connection.saveData)) return;
    setTimeout(() => this.save([w]), 9000);
  },
  async save(worlds) {
    if (!this.can) return;
    for (const w of worlds) if (!this.queue.includes(w)) this.queue.push(w);
    if (this.busy) return;
    this.busy = true; this.failed = false; this.part = 0;
    this.changed();
    try {
      if (!this.list) await this.look();
      if (!this.list) throw new Error("no list");
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      const files = await caches.open("files");
      let done = 0;
      while (this.queue.length) {
        const w = this.queue[0], todo = await this.missing(w), size = p => this.list[p][1];
        const later = new Set();
        for (const v of this.queue.slice(1)) for (const p of await this.missing(v)) if (!todo.includes(p)) later.add(p);
        const all = done + [...todo, ...later].reduce((n, p) => n + size(p), 0);
        const one = async () => {
          for (let path; (path = todo.shift());) {
            const res = await fetch(`${path}?save=${this.list[path][0]}`, { cache: "no-store" });
            if (res.status !== 200) throw new Error(path);
            await files.put(this.key(path), res);
            done += size(path);
            this.part = done / all;
            this.changed();
          }
        };
        await Promise.all([one(), one(), one()]);
        this.saved.add(w);
        this.queue.shift();
      }
    } catch (e) { this.failed = true; this.queue = []; }           // no network, or no room left
    this.busy = false;
    this.changed();
  },
  get megabytes() { return this.list ? Math.round(Object.values(this.list).reduce((n, f) => n + f[1], 0) / 1e6) : 0; },
};
