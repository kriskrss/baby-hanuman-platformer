#!/usr/bin/env python3
"""Cut a world's clips into assets/story/worldN.mp4 (needs ffmpeg).

    python3 tools/cut_cutscene.py 2

Every shot starts and ends on a bar of the story music (2.4 s). The film is silent:
the game plays the music and draws the captions, whose times are in src/story.js.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# clip, where to start in it, seconds used, and optionally seconds of fade up from white
FILMS = {
    1: [("shot-1", 0.4, 4.8), ("shot-2", 1.2, 4.8), ("shot-3", 0.4, 4.8), ("shot-4", 0.6, 4.8), ("shot-5", 0.9, 7.2),
       ("shot-6", 0.6, 4.8), ("shot-7", 0.6, 4.8), ("shot-8", 1.0, 4.8), ("shot-9", 0.2, 7.2)],
    # 5 opens on the bolt; 6 starts late enough to reach the jungle; 8 ends on its freeze
    2: [("shot-1", 1.0, 4.8), ("shot-2", 0.6, 4.8), ("shot-3", 1.0, 4.8), ("shot-4", 1.6, 7.2), ("shot-5", 1.4, 2.4),
        ("shot-6", 1.2, 7.2, 1.0), ("shot-7", 1.2, 7.2), ("shot-8", 1.0, 9.6)],
    # shot-2b is a spare: Brahma loses three of his faces in it
    3: [("shot-1", 0.6, 7.2), ("shot-2", 0.6, 4.8), ("shot-3", 0.8, 4.8), ("shot-4", 1.6, 7.2), ("shot-5", 1.2, 4.8),
        ("shot-6", 1.0, 4.8), ("shot-7", 1.0, 4.8), ("shot-8", 0.6, 4.8), ("shot-9", 0.5, 4.8)],
    4: [("shot-1", 0.8, 4.8), ("shot-2", 0.6, 4.8), ("shot-3", 0.8, 4.8), ("shot-4", 1.0, 4.8), ("shot-5", 1.0, 7.2),
        ("shot-6", 0.6, 4.8), ("shot-7", 0.6, 4.8), ("shot-8", 0.6, 4.8), ("shot-9", 1.0, 7.2)],
    5: [("shot-1", 0.8, 4.8), ("shot-2", 0.6, 4.8), ("shot-3", 0.9, 7.2), ("shot-4", 0.6, 4.8), ("shot-5", 0.6, 4.8),
        ("shot-6", 1.6, 7.2), ("shot-7", 1.0, 4.8), ("shot-8", 0.15, 9.6)],
    # shot-4 has jungle behind him in the middle of a talk on the clouds; in shot-4-sky he is
    # cut out and set in front of the sky from shot-2
    6: [("shot-1", 0.6, 4.8), ("shot-2", 0.6, 4.8), ("shot-3", 0.8, 4.8), ("shot-4-sky", 0.6, 4.8), ("shot-5", 0.6, 7.2),
        ("shot-6", 1.0, 7.2), ("shot-7", 1.6, 7.2), ("shot-8", 1.2, 7.2)],
}
# Leave out part of a clip: (from, to, seconds of dissolve, how much slower the rest runs).
# In film 5 they float up off the path for a second before they are out of the picture.
SKIP = {(5, "shot-8"): (8.15, 9.6, 0.8, 1.75)}
# Extra filters. Jambavan is gone in the last shot, so time passes in a dip to black; it
# ends on a cut to black, a second before the end.
EXTRA = {(6, "shot-7"): ",fade=t=out:st=6.7:d=0.45", (6, "shot-8"): ",fade=t=in:d=0.7,fade=t=out:st=6.2:d=0.04"}
WORLD = int(sys.argv[1]) if len(sys.argv) > 1 else 1
CUT = FILMS[WORLD]
CLIPS = ROOT / "docs" / f"cutscene-{WORLD}" / "clips"
# 4.8 s is not a whole number of frames at 24 fps, so cut on the running total
args, parts, frames, clock = [], [], 0, 0.0
for i, (name, start, length, *white) in enumerate(CUT):
    clock += length
    n = round(clock * 24) - frames
    frames += n
    args += ["-i", str(CLIPS / f"{name}.mp4")]
    src = f"[{i}:v]"
    if (WORLD, name) in SKIP:
        a, b, mix, slow = SKIP[WORLD, name]
        parts.append(f"[{i}:v]split[p{i}][q{i}];[p{i}]trim={start}:{a},setpts=PTS-STARTPTS,fps=24,settb=1/24[r{i}];"
                     f"[q{i}]trim=start={b},setpts=(PTS-STARTPTS)*{slow},minterpolate=fps=24:mi_mode=blend,settb=1/24[s{i}];"
                     f"[r{i}][s{i}]xfade=duration={mix}:offset={a - start - mix:.3f}[t{i}]")
        src, start = f"[t{i}]", 0
    parts.append(f"{src}trim=start={start},setpts=PTS-STARTPTS,fps=24,trim=end_frame={n},setpts=PTS-STARTPTS,scale=1280:720,setsar=1"
                 + (f",fade=t=in:d={white[0]}:color=white" if white else "") + EXTRA.get((WORLD, name), "") + f"[v{i}]")
graph = ";".join(parts) + ";" + "".join(f"[v{i}]" for i in range(len(CUT))) + \
    f"concat=n={len(CUT)}:v=1,fade=t=in:d=0.5,fade=t=out:st={clock - 0.6}:d=0.6,format=yuv420p[v]"
has = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
codec = ["libx264", "-crf", "23", "-preset", "slow"] if "libx264" in has else ["h264_videotoolbox", "-b:v", "2600k"]
subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", graph, "-map", "[v]", "-c:v", *codec, "-g", "48",
                "-movflags", "+faststart", str(ROOT / "assets" / "story" / f"world{WORLD}.mp4")], check=True, stdin=subprocess.DEVNULL)
print(frames, "frames,", frames / 24, "seconds")
