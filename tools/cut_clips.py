#!/usr/bin/env python3
"""Cut the animation clips in docs/animation/ and docs/muse-3/ into sheets the game can draw.

    python3 tools/cut_clips.py [clip ...]

For each clip: take the flat green or pink away, keep the chosen frames, trim them, pack them
into assets/moves/<clip>.webp and note in src/moves.js where each frame sits. A frame is placed
by its anchor: for creatures the middle of the bottom edge of the picture the clip started from,
for Hanuman the ground between his feet. The clips themselves are too large for the repo.
Needs numpy, scipy, pillow and ffmpeg.
"""
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
CLIPS, OUT, INDEX = [ROOT / "docs/muse-3", ROOT / "docs/animation"], ROOT / "assets/moves", ROOT / "src/moves.js"
r = lambda a, b, s=1: list(range(a, b, s))
turn = lambda start, period, n: [round(start + i * period / n) for i in range(n)]      # a loop, evenly sampled

# where he stands in clips that start from each picture; 330 clip pixels are his height
STAND, AIR, FALL, SIT = (663, 609), (650, 482), (637, 478), (624, 607)
# clip: (frames, height of the starting picture, anchor, size kept)
HERO = {
    "hero-idle": (r(0, 120, 3), STAND), "hero-run": (r(29, 41), STAND), "hero-backwards": (r(20, 36, 2), STAND),
    "hero-jump-b": ([25, 28, 31, 34, 40, 46, 52, 55, 58, 61, 64, 67, 70, 76, 82], "feet"),
    "hero-fall": (r(25, 61, 4), FALL), "hero-glide": (r(23, 72, 5), FALL), "hero-swim": (r(61, 91, 3), FALL),
    "hero-swing": ([26, 28, 30, 32, 34, 36, 38, 40], STAND), "hero-swing-back": ([24, 27, 29, 31, 33, 35, 38], STAND),
    "hero-pound": ([33, 36, 39, 42, 45, 48], (650, 535)), "hero-dash": ([33, 36, 39, 42, 48, 54], (663, 482)),
    "hero-hurt": ([32, 34, 36, 38, 42, 46], STAND), "hero-flip": (r(42, 66, 2), AIR),
    "hero-charge": ([12, 18, 24, 36, 42, 48, 60, 72, 84, 90], STAND), "hero-vine": (r(22, 39, 4), "hands"),
    "hero-carry": (r(36, 60, 2), STAND), "hero-throw": ([50, 53, 56, 59, 65, 71], STAND),
    "hero-meditate": (r(0, 60, 3), SIT), "hero-cheer-b": (r(18, 80, 3), STAND),
    "hero-whirl": (r(27, 61, 3), STAND),
}
FOES = {
    "bee-fly": (r(20, 28), 260, 490), "wasp-fly": (r(20, 28), 260, 490), "hawk-fly": (r(46, 70, 3), 340, 530),
    "hawk-dive": ([18, 24, 30, 40, 44, 48], 340, 530), "crow-fly": (r(29, 53, 3), 320, 520), "firebird-fly": (r(24, 48, 3), 320, 520),
    "imp-float": (r(0, 92, 3), 300, 520), "langur-throw": (r(12, 34, 3) + r(34, 92, 3), 330, 610),
    "cobra-sway": (r(0, 96, 3), 330, 610), "cobra-strike": ([24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68], 330, 610),
    "bronze-cobra-sway": (r(0, 96, 8), 330, 610), "ram-charge": (r(16, 28, 2), 320, 610), "boar-charge": (r(13, 28, 2), 290, 610),
    "coal-walk": (r(20, 44, 2), 320, 610), "scorpion-walk": (r(20, 68, 4), 300, 610), "scorpion-sting": ([28, 38, 48, 53, 58, 63, 68, 78], 300, 610),
    "goose-fly": (r(30, 62, 4), 330, 530), "goat-walk": (r(42, 69, 3), 320, 610), "tortoise-walk": (r(5, 30, 3), 230, 610),
    "rahu-loom": (r(0, 96, 4), 430, 580),
    "bronze-cobra-strike": ([9, 15, 20, 24, 27, 29, 31, 33, 36, 41, 46, 50], 330, 610),
    "elder-idle": (turn(4, 91, 15), 447, 640), "elder-throw": ([12, 16, 20, 24, 28, 33, 41, 43, 46, 60, 62, 71, 74, 78, 84, 90], 447, 640),
    "elder-leap-b": ([15, 20, 25, 30, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61], 447, 640), "elder-bow": (r(0, 118, 5), 447, 640),
    "elephant-walk": (turn(26, 49, 16), 372, 640), "elephant-stomp": (r(18, 73, 3), 372, 640), "elephant-happy": (r(0, 120, 6), 372, 640),
    "chariot-gallop": (r(8, 24, 2), 480, 600), "guard-walk-b": (turn(28, 43, 14), 480, 620), "clockbird-hop": (turn(46, 49, 16), 400, 560),
    "deer-breathe": (r(0, 120, 8), 330, 610), "sage-breathe": (r(0, 120, 10), 420, 630), "stillness-drift": (turn(96, 47, 12), 460, 600),
    "wave-roll": (turn(12, 94, 16), 474, 660),
}
# light on black: (frames, height in clip pixels counted as 1, anchor)
BOLT = (r(9, 28, 3), 720, (412, 716)), (r(57, 80, 3), 720, (824, 716))
LIGHT = {
    "fx-hit": (r(9, 30, 3) + r(39, 60, 3) + r(66, 87, 3), 720, (640, 360)), "fx-dust": (r(9, 45, 4), 720, (640, 560)),
    "fx-ring": (r(12, 45, 4), 720, (640, 480)), "fx-splash": (r(6, 48, 4), 720, (640, 660)),
    "fx-boss-slam": (r(6, 39, 3), 720, (650, 680)), "fx-boss-shock": (r(8, 50, 4), 720, (600, 562)), "fx-boss-gather": (r(17, 61, 4), 720, (640, 340)),
    "fx-boss-burst": (r(10, 94, 5), 720, (640, 360)), "fx-boss-roar": (r(7, 36, 3), 720, (636, 345)),
    "fx-lightning": BOLT[0], "fx-lightning-b": BOLT[1], "fx-storm-ring": (turn(46, 49, 14), 720, (640, 360)),
    "fx-shadow": (turn(46, 49, 14), 720, (632, 686)), "fx-sunfire": (r(0, 92, 8), 720, (636, 354)), "fx-breath": (r(0, 96, 6), 720, (640, 360)),
    "fx-lotus-seal": (r(6, 88, 5), 720, (638, 358)), "fx-blessing": (r(0, 96, 7), 720, (646, 716)),
}
FADE = {"fx-boss-gather", "fx-boss-burst", "fx-boss-roar", "fx-breath", "fx-sunfire", "fx-lotus-seal"}      # melt away before the picture's edge
KEEP = {"hero": 0.62, "rahu": 0.62, "fx": 0.42, "wave": 0.8}               # size kept; the rest 0.55


def frames(name, wanted):
    film = next(p for d in CLIPS for p in [d / f"{name.removesuffix('-b')}.mp4", d / f"{name}.mp4"][::-1] if p.exists())
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(film), "-vf", "scale=1280:720", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout
    shot = np.frombuffer(raw, np.uint8).reshape(-1, 720, 1280, 3)
    return [shot[i].astype(np.float32) for i in wanted]


def cut_out(c, hero, throws, loose=False):
    """Colour and alpha, without the background colour bleeding into the edge."""
    bg = np.median(np.concatenate([c[:30].reshape(-1, 3), c[-30:].reshape(-1, 3)]), 0)
    green = bg[1] > 150 and bg[0] < 120
    far = (lambda q: q[..., 1] - np.maximum(q[..., 0], q[..., 2])) if green else (lambda q: np.minimum(q[..., 0], q[..., 2]) - q[..., 1])
    a = np.clip((1 - far(c) / far(bg) - 0.1) / 0.82, 0, 1)
    label, n = ndimage.label(a > 0.3)
    size = ndimage.sum(a > 0.3, label, np.arange(n + 1))
    size[0] = 0
    keep = size >= size.max() if hero and not loose else size > 60
    if throws:                                                # the mango in the air is drawn by the game
        warm = ndimage.mean(c[..., 0] - c[..., 2], label, np.arange(n + 1))
        keep &= (size == size.max()) | (warm < 60)
    a = a * ndimage.binary_dilation(keep[label], iterations=3)
    rgb = np.clip((c - (1 - a[..., None]) * bg) / np.maximum(a[..., None], 0.05), 0, 255)
    edge = a < 1
    if green:
        rgb[..., 1] = np.where(edge, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])), rgb[..., 1])
    else:
        cap = rgb[..., 1] * 1.15
        spill = edge & (np.minimum(rgb[..., 0], rgb[..., 2]) > cap)
        for k in (0, 2):
            rgb[..., k] = np.where(spill, cap, rgb[..., k])
    return rgb, a


def lit(c):
    a = np.clip((c.max(-1) / 255 - 0.03) * 1.05, 0, 1)
    return np.clip(c / np.maximum(a[..., None], 0.02), 0, 255), a


def feet(rgb, a):
    """Lowest point under his dhoti, so the leaping boy stays where the game says he is."""
    cloth = (a > 0.8) & (rgb[..., 0] > 200) & (rgb[..., 1] > 70) & (rgb[..., 1] < 130) & (rgb[..., 2] < 60)
    x = int(np.median(np.nonzero(cloth)[1]))
    return x + 6, int(np.nonzero((a[:, x - 45:x + 60] > 0.5).any(1))[0][-1])


def hands(a):
    top = int(np.nonzero((a > 0.5).any(1))[0][0])
    return int(np.nonzero((a[top:top + 26] > 0.5).any(0))[0].mean()), top + 14


def cut(name):
    hero, light = name in HERO, name in LIGHT
    if hero:
        (wanted, anchor), tall = HERO[name], 330
    elif light:
        wanted, tall, anchor = LIGHT[name]
    else:
        wanted, tall, base = FOES[name]
        anchor = (640, base)
    k = KEEP.get(name.split("-")[0], 0.55)
    cells = []
    for c in frames(name, wanted):
        rgb, a = lit(c) if light else cut_out(c, hero, name in ("langur-throw", "elder-throw"), name == "hero-whirl")
        if name in FADE:
            y, x = np.mgrid[0:720, 0:1280]
            a = a * np.clip(np.minimum(np.minimum(x, 1279 - x), np.minimum(y, 719 - y)) / 110, 0, 1) ** 1.5
        if name.endswith("cobra-strike") and len(cells) > 4:         # stretched out, it is drawn round its middle
            anchor = (int(np.average(np.arange(1280), weights=a.sum(0))), base)
        if name == "elder-leap-b" and 6 <= len(cells) <= 9:   # in the air: the game does the flying
            anchor = (640, int(np.nonzero((a > 0.5).sum(1) > 6)[0][-1]))
        elif name == "elder-leap-b":
            anchor = (640, base)
        ax, ay = feet(rgb, a) if anchor == "feet" else hands(a) if anchor == "hands" else anchor
        im = Image.fromarray(np.dstack([rgb * a[..., None], a * 255]).astype(np.uint8), "RGBa")      # premultiplied: clean edges
        im = im.resize((round(1280 * k), round(720 * k)), Image.LANCZOS).convert("RGBA")
        box = im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
        cells.append((im.crop(box), box[0] - ax * k, box[1] - ay * k))
    x = y = row = wide = 0
    spots = []
    for im, dx, dy in cells:
        if x + im.width > 2000:
            x, y, row = 0, y + row + 2, 0
        spots.append([x, y, im.width, im.height, round(dx, 1), round(dy, 1)])
        x, row = x + im.width + 2, max(row, im.height)
        wide = max(wide, x)
    sheet = Image.new("RGBA", (wide, y + row))
    for (im, _, _), s in zip(cells, spots):
        sheet.paste(im, tuple(s[:2]))
    sheet.save(OUT / f"{name}.webp", quality=84, alpha_quality=90, method=6)
    return name, {"tall": round(tall * k, 1), "f": spots}, sheet.size, (OUT / f"{name}.webp").stat().st_size


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    every = [*HERO, *FOES, *LIGHT]
    old = json.loads(INDEX.read_text().split("= ", 1)[1].rstrip(";\n")) if INDEX.exists() else {}
    pixels = size = 0
    with ProcessPoolExecutor(6) as pool:
        for name, info, (w, h), b in pool.map(cut, sys.argv[1:] or every):
            old[name] = info
            pixels, size = pixels + w * h, size + b
            print(f"{name:20} {len(info['f']):3} frames  {w}x{h}  {b / 1024:.0f} KB")
    rows = ",\n".join(f'"{n}":{json.dumps(old[n], separators=(",", ":"))}' for n in every if n in old)
    INDEX.write_text("/* Written by tools/cut_clips.py: [x, y, w, h] in the sheet, then where that corner is from the anchor. */\nconst MOVES = {\n" + rows + "\n};\n")
    print(f"total {size / 1e6:.1f} MB, {pixels * 4 / 1e6:.0f} MB unpacked")
