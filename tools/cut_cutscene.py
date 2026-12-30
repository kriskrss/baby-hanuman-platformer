#!/usr/bin/env python3
"""Cut a film's clips into assets/story/ (needs ffmpeg).

    python3 tools/cut_cutscene.py 2            the film after World 2, world2.mp4
    python3 tools/cut_cutscene.py intro        intro.mp4; also ending, and open-2 to open-6

Nearly every shot starts and ends on a bar of the music (2.4 s). The film is silent:
the game plays the music and draws the captions, whose times are in src/story.js.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# clip (3/shot-4 is from film 3), where to start in it, seconds used, and optionally seconds of fade up from white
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
    "intro": [("shot-1", 0.6, 4.8), ("shot-2", 0.9, 4.8), ("shot-3", 1.3, 7.2), ("shot-4", 0.6, 4.8), ("shot-5", 0.8, 4.8), ("shot-6", 0.9, 7.2),
              ("shot-7", 1.0, 4.8), ("shot-8", 0.9, 4.8), ("shot-9", 1.0, 4.8), ("shot-10", 1.0, 4.8), ("shot-11", 1.0, 7.2), ("shot-12", 1.0, 4.8)],
    "ending": [("shot-1", 0.3, 7.2), ("shot-2", 0.9, 7.2), ("shot-3", 1.0, 4.8), ("shot-4", 0.8, 4.8), ("shot-5", 1.0, 7.2),
               # until shot-7b is there: in shot-7 Hanuman is a small monkey, so fly a second longer, then stay close on Sita until the petals
               ("shot-6", 0.05, 5.95), ("shot-7", 2.95, 2.7), ("shot-7", 5.65, 3.35), ("shot-8", 1.0, 7.2), ("shot-9", 1.2, 9.6)],
    "open-6": [("5/shot-1", 1.0, 2.4), ("5/shot-2", 0.6, 4.8), ("5/shot-6", 1.6, 4.8), ("shot-3", 1.0, 4.8), ("shot-4", 0.9, 4.8), ("shot-5", 0.4, 4.8),
               ("shot-6", 0.7, 4.8), ("shot-7", 1.2, 7.2), ("shot-8", 1.0, 4.8), ("shot-9", 1.0, 7.2)],
    "open-2": [("shot-1", 1.0, 4.8), ("shot-2", 0.8, 4.8), ("shot-3", 1.2, 7.2), ("shot-4", 1.0, 4.8), ("shot-5", 0.8, 4.8)],
    # shot-3 stops on his tail and topknot: a second later the boy has a monkey's face
    "open-5": [("shot-1", 0.9, 7.2), ("shot-2", 1.0, 4.8), ("shot-3", 0.3, 6.0), ("shot-4", 0.8, 4.8), ("shot-5", 1.0, 4.8)],
    "open-4": [("3/shot-4", 4.0, 2.4), ("3/shot-8", 1.0, 2.4), ("3/shot-6", 2.6, 2.4), ("3/shot-7", 2.8, 2.4), ("shot-3", 1.2, 7.2), ("shot-4", 0.9, 4.8),
               ("shot-5", 0.6, 4.8), ("shot-6", 1.0, 4.8)],
    "open-3": [("2/shot-3", 0.8, 2.4), ("2/shot-4", 3.4, 4.8), ("2/shot-5", 1.3, 1.6), ("2/shot-6", 0.6, 3.2), ("2/shot-8", 2.0, 4.8),
               ("shot-4", 0.6, 4.8), ("shot-5", 1.1, 4.8), ("shot-6", 0.9, 4.8), ("shot-7", 0.9, 4.8), ("shot-8", 0.9, 4.8)],
}
# Leave out part of a clip: (from, to, seconds of dissolve, how much slower the rest runs).
# In film 5 they float up off the path for a second before they are out of the picture.
SKIP = {(5, "shot-8"): (8.15, 9.6, 0.8, 1.75)}
# Extra filters. Jambavan is gone in the last shot, so time passes in a dip to black; it
# ends on a cut to black, a second before the end.
EXTRA = {(6, "shot-7"): ",fade=t=out:st=6.7:d=0.45", (6, "shot-8"): ",fade=t=in:d=0.7,fade=t=out:st=6.2:d=0.04",
         ("ending", "shot-7", 2.95): ",crop=768:432:512:8,scale=1280:720:flags=lanczos,setsar=1"}
WORLD = sys.argv[1] if len(sys.argv) > 1 else "1"
WORLD = int(WORLD) if WORLD.isdigit() else WORLD
CUT = FILMS[WORLD]
OUT = f"world{WORLD}" if isinstance(WORLD, int) else WORLD
# 4.8 s is not a whole number of frames at 24 fps, so cut on the running total
args, parts, frames, clock = [], [], 0, 0.0
for i, (name, start, length, *white) in enumerate(CUT):
    extra = EXTRA.get((WORLD, name), "") + EXTRA.get((WORLD, name, start), "")
    clock += length
    n = round(clock * 24) - frames
    frames += n
    film, clip = name.split("/") if "/" in name else (WORLD, name)
    args += ["-i", str(ROOT / "docs" / f"cutscene-{film}" / "clips" / f"{clip}.mp4")]
    src = f"[{i}:v]"
    if (WORLD, name) in SKIP:
        a, b, mix, slow = SKIP[WORLD, name]
        parts.append(f"[{i}:v]split[p{i}][q{i}];[p{i}]trim={start}:{a},setpts=PTS-STARTPTS,fps=24,settb=1/24[r{i}];"
                     f"[q{i}]trim=start={b},setpts=(PTS-STARTPTS)*{slow},minterpolate=fps=24:mi_mode=blend,settb=1/24[s{i}];"
                     f"[r{i}][s{i}]xfade=duration={mix}:offset={a - start - mix:.3f}[t{i}]")
        src, start = f"[t{i}]", 0
    parts.append(f"{src}trim=start={start},setpts=PTS-STARTPTS,fps=24,trim=end_frame={n},setpts=PTS-STARTPTS,scale=1280:720,setsar=1"
                 + (f",fade=t=in:d={white[0]}:color=white" if white else "") + extra + f"[v{i}]")
graph = ";".join(parts) + ";" + "".join(f"[v{i}]" for i in range(len(CUT))) + \
    f"concat=n={len(CUT)}:v=1,fade=t=in:d=0.5,fade=t=out:st={clock - 0.6}:d=0.6,format=yuv420p[v]"
has = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
crf = "23" if isinstance(WORLD, int) else "26"      # the later films come without warning, so they have to load faster
codec = ["libx264", "-crf", crf, "-preset", "slow"] if "libx264" in has else ["h264_videotoolbox", "-b:v", "2600k"]
subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", graph, "-map", "[v]", "-c:v", *codec, "-g", "48",
                "-movflags", "+faststart", str(ROOT / "assets" / "story" / f"{OUT}.mp4")], check=True, stdin=subprocess.DEVNULL)
print(frames, "frames,", frames / 24, "seconds")
