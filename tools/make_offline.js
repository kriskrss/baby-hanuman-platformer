#!/usr/bin/env node
/* Writes offline.json: every file in assets/ that the game uses, with a fingerprint and its size.
   Run it whenever something in assets/ has changed (tools/check_levels.js complains if you forget):

     node tools/make_offline.js                                                                  */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
function build() {
  const list = {};
  const walk = dir => {
    for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = `${dir}/${f.name}`;
      if (f.name.startsWith(".") || p === "assets/concept" || p.endsWith("share.jpg")) continue;
      if (f.isDirectory()) { walk(p); continue; }
      const data = fs.readFileSync(path.join(ROOT, p));
      list[p] = [crypto.createHash("sha1").update(data).digest("hex").slice(0, 8), data.length];
    }
  };
  walk("assets");
  return `{\n${Object.entries(list).map(([p, v]) => `${JSON.stringify(p)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`;
}
module.exports = { build, file: path.join(ROOT, "offline.json") };
if (require.main === module) { fs.writeFileSync(module.exports.file, build()); console.log("offline.json written"); }
