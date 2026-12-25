#!/usr/bin/env python3
"""Cut the World 1 clips into assets/story/world1.mp4 (needs ffmpeg).

    python3 tools/cut_cutscene.py

Every shot starts and ends on a bar of the story music (2.4 s). The film is silent:
the game plays the music and draws the captions, whose times are in src/story.js.
"""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLIPS = ROOT / "docs" / "cutscene-1" / "clips"
# clip, where to start in it, seconds used
CUT = [("shot-1", 0.4, 4.8), ("shot-2", 1.2, 4.8), ("shot-3", 0.4, 4.8), ("shot-4", 0.6, 4.8), ("shot-5", 0.9, 7.2),
       ("shot-6", 0.6, 4.8), ("shot-7", 0.6, 4.8), ("shot-8", 1.0, 4.8), ("shot-9", 0.2, 7.2)]
# 4.8 s is not a whole number of frames at 24 fps, so cut on the running total
args, parts, frames, clock = [], [], 0, 0.0
for i, (name, start, length) in enumerate(CUT):
    clock += length
    n = round(clock * 24) - frames
    frames += n
    args += ["-i", str(CLIPS / f"{name}.mp4")]
    parts.append(f"[{i}:v]trim=start={start},setpts=PTS-STARTPTS,fps=24,trim=end_frame={n},setpts=PTS-STARTPTS,scale=1280:720,setsar=1[v{i}]")
graph = ";".join(parts) + ";" + "".join(f"[v{i}]" for i in range(len(CUT))) + \
    f"concat=n={len(CUT)}:v=1,fade=t=in:d=0.5,fade=t=out:st={clock - 0.6}:d=0.6,format=yuv420p[v]"
has = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
codec = ["libx264", "-crf", "23", "-preset", "slow"] if "libx264" in has else ["h264_videotoolbox", "-b:v", "2600k"]
subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", graph, "-map", "[v]", "-c:v", *codec, "-g", "48",
                "-movflags", "+faststart", str(ROOT / "assets" / "story" / "world1.mp4")], check=True, stdin=subprocess.DEVNULL)
print(frames, "frames,", frames / 24, "seconds")
