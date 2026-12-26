#!/usr/bin/env python3
"""Puts the narrator's recordings in the game.

    python3 tools/cut_narration.py [clips folder]

Takes docs/narration/clips/<id>.(wav|mp3|m4a), or clips/redo/<id> if there is one, trims the silence round each line, sets them
all to one loudness, writes assets/audio/voice/<id>.m4a and src/voiced.js, and says what is
missing or too long for its film. Needs ffmpeg."""
import concurrent.futures as cf, json, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
CLIPS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "docs/narration/clips"
OUT = ROOT / "assets/audio/voice"
LOUD, FASTEST = -17.0, 1.12                      # LUFS; how much a film line may be hurried
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03"
TRIM = f"aresample=48000,aformat=channel_layouts=mono,{TRIM},areverse,{TRIM},areverse"


def ff(*a):
    return subprocess.run(["ffmpeg", "-hide_banner", "-y", *map(str, a)], stdin=subprocess.DEVNULL, capture_output=True, text=True)


def seconds(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                                capture_output=True, text=True).stdout)


def cut(line):
    src = next((f for d in (CLIPS / "redo", CLIPS) for e in ("wav", "mp3", "m4a") if (f := d / f"{line['id']}.{e}").exists()), None)
    if not src:
        return line["id"], None, "missing"
    tmp, out = OUT / f"{line['id']}.tmp.wav", OUT / f"{line['id']}.m4a"
    heard = ff("-i", src, "-af", TRIM + ",ebur128", "-f", "null", "-").stderr
    loud = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", heard)[-1])
    ff("-i", src, "-af", TRIM, tmp)
    long, note, speed = seconds(tmp), "", 1.0
    if line.get("max") and long > line["max"]:
        speed = min(FASTEST, long / line["max"])
        note = f"{long:.1f} s, fits {line['max']}: " + ("hurried a little" if long / speed <= line["max"] + 0.02 else "STILL TOO LONG")
    gain = max(-20, min(20, LOUD - loud))
    ff("-i", tmp, "-af", f"atempo={speed:.4f},volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-c:a", "aac", "-b:a", "72k", out)
    tmp.unlink()
    return line["id"], round(seconds(out), 2), note


OUT.mkdir(parents=True, exist_ok=True)
lines = json.loads((ROOT / "docs/narration/script.json").read_text())
with cf.ThreadPoolExecutor(6) as pool:
    done = list(pool.map(cut, lines))
voiced = {i: s for i, s, _ in done if s}
for f in OUT.glob("*.m4a"):
    if f.stem not in voiced:
        f.unlink()                               # a line that is no longer in the script
head = (ROOT / "src/voiced.js").read_text().split("const VOICED")[0]
(ROOT / "src/voiced.js").write_text(head + "const VOICED = " + json.dumps(voiced, separators=(",", ":")).replace(',"', ',\n"') + ";\n")
print(f"{len(voiced)} of {len(lines)} lines, {sum(voiced.values()) / 60:.1f} minutes, {sum(f.stat().st_size for f in OUT.glob('*.m4a')) / 1e6:.1f} MB")
for i, s, note in done:
    if note:
        print(" ", i, note)
