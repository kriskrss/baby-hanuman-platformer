#!/usr/bin/env node
/* Writes docs/narration/script.json and SCRIPT.md, every line the narrator reads,
   from src/story.js and src/tales.js. Run it after changing any story text. */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const { CUTSCENES, FILMS } = new Function(`${read("story.js")}\n${read("tales.js")}\nreturn { CUTSCENES, FILMS };`)();
const order = [];
for (let w = 1; w <= 6; w++) { for (let n = 1; n <= 5; n++) order.push(`level${(w - 1) * 5 + n}`); order.push(`world${w}`); }
order.push("ending");
const out = [];
for (const name of order) {
  const film = FILMS[name], lines = (film && film.lines) || CUTSCENES[name].flatMap(p => p.lines);
  let before = "";
  lines.forEach(([who, text], i) => {
    if (!text) return;
    // say names plainly, without the reading help, and do not shout words in capitals
    let say = text.replace(/ \([A-Za-z-]+\)/g, "").replace(/\b[A-Z]{2,}\b/g, w => w.toLowerCase()).replace(/^\.\.\./, "");
    say = say[0].toUpperCase() + say.slice(1);
    if (who && who !== before) say = `${/^(Elder|Eldest sage|Sage)$/.test(who) ? "The " + who.toLowerCase() : who} ${/\?$/.test(text) ? "asked" : "said"}: ${say}`;
    before = who;
    const line = { id: `${name}-${i + 1}`, say };
    if (film) {                                       // it has to fit its shot, and any silent shots after it
      let j = i + 1;
      while (j < lines.length && !lines[j][1]) j++;
      line.max = +((film.cuts[j] || film.end) - film.cuts[i] - 0.3).toFixed(1);
    }
    out.push(line);
  });
}
const dir = path.join(ROOT, "docs/narration");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "script.json"), JSON.stringify(out, null, 1) + "\n");
fs.writeFileSync(path.join(dir, "SCRIPT.md"), "# What the narrator reads\n\nWritten by `tools/make_narration.js`. \"Fits\" is the longest a line may be, in seconds, because a film is running.\n\n| Clip | Words | Fits |\n|---|---|---|\n" +
  out.map(l => `| ${l.id} | ${l.say} | ${l.max || ""} |`).join("\n") + "\n");
console.log(out.length, "lines,", out.reduce((n, l) => n + l.say.length, 0), "characters");
