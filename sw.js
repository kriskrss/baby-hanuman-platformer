"use strict";
/* Lets the game be played without the internet.

   Code (the page, src/, the lists) comes from the network whenever there is one, so a new version
   reaches players on their next visit; the last copy is used when there is none.
   Everything in assets/ is kept once it has been fetched. offline.json (tools/make_offline.js) holds
   a fingerprint of each file, so only files that have changed are fetched again.
   src/offline.js fetches a whole world ahead of time. */
const CORE = "core", FILES = "files", ROOT = new URL("./", self.location).href;
const plain = url => { const u = new URL(url); u.search = ""; u.hash = ""; return u.href; };
const keyOf = (path, hash) => `${ROOT}${path}?h=${hash}`;

let list = null, listing = null;
/* The list of files, fresh if possible. Old copies are thrown away when it changes. */
function readList() {
  listing = network(new Request(`${ROOT}offline.json`)).then(r => r.json()).then(async fresh => {
    list = fresh;
    const keep = new Set(Object.entries(fresh).map(([path, [hash]]) => keyOf(path, hash)));
    const files = await caches.open(FILES);
    for (const req of await files.keys()) if (!keep.has(req.url)) await files.delete(req);
  }).catch(() => {});
  return listing;
}
/* From the network, keeping a copy; from the copy if that fails or takes too long. */
async function network(req) {
  const core = await caches.open(CORE), key = plain(req.url), old = await core.match(key);
  const live = fetch(key, { cache: "no-cache" }).then(async r => {
    if (r.ok) await core.put(key, r.clone());
    return r;
  });
  if (!old) return live;
  live.catch(() => {});
  return Promise.race([live.then(r => (r.ok ? r : old)), new Promise(ok => setTimeout(ok, 5000, old))]).catch(() => old);
}
/* Films are asked for in pieces, and Safari insists on getting pieces back. */
async function piece(res, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || "");
  if (!m || (!m[1] && !m[2])) return res;
  const blob = await res.blob(), size = blob.size;
  const from = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), to = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(blob.slice(from, to + 1), { status: 206, headers: {
    "Content-Type": res.headers.get("Content-Type") || "application/octet-stream", "Accept-Ranges": "bytes",
    "Content-Range": `bytes ${from}-${to}/${size}`, "Content-Length": String(to - from + 1) } });
}
async function asset(req, path) {
  if (!list) await (listing || readList());
  else await Promise.race([listing, new Promise(ok => setTimeout(ok, 3000))]);
  if (!list || !list[path]) return fetch(req);
  const files = await caches.open(FILES), key = keyOf(path, list[path][0]), range = req.headers.get("range");
  const kept = await files.match(key);
  if (kept) return range ? piece(kept, range) : kept;
  if (range) return fetch(req);
  const res = await fetch(plain(req.url), { cache: "no-cache" });
  if (res.status === 200) files.put(key, res.clone()).catch(() => {});       // a full disk is no reason to stop
  return res;
}

self.addEventListener("install", e => e.waitUntil((async () => {
  const page = await (await network(new Request(ROOT))).text();
  const code = [...page.matchAll(/(?:src|href)="((?:src\/|manifest)[^"]+)"/g)].map(m => m[1]);
  await Promise.all(code.map(path => network(new Request(ROOT + path))));
  await readList();
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || !url.href.startsWith(ROOT) || url.searchParams.has("save")) return;
  const path = decodeURI(plain(req.url)).slice(ROOT.length);
  if (req.mode === "navigate") { e.waitUntil(readList()); e.respondWith(network(req)); }
  else if (path.startsWith("assets/")) e.respondWith(asset(req, path));
  else e.respondWith(network(req));
});
