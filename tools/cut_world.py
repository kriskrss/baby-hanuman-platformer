"""Turns Muse's world pictures (docs/world-art/) into the game's art.

  sky-NAME.jpg     -> assets/backgrounds/NAME.webp
  pieces-NAME.png  -> assets/middle/NAME-1.webp .. NAME-3.webp   scenery between the sky and the path
  piece-NAME.png   -> assets/sprites/NAME.webp   at the size and place of refs/NAME-shape.png

    python3 tools/cut_world.py        needs numpy, scipy and Pillow
"""
import glob
import os
import sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(HERE, "docs/world-art")
OUT = os.path.join(HERE, "assets")


def cut(path, lo, hi, soft=False):
    """Take the flat colour away: how far a pixel is from it decides how solid the pixel is."""
    a = np.asarray(Image.open(path).convert("RGB")).astype(float)
    h, w = a.shape[:2]
    edge = np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    # the backdrop drifts a little across the picture, so follow it
    flat = np.sqrt(((a - bg) ** 2).sum(2)) < 40
    t, u = a[::8, ::8], flat[::8, ::8] * 1.0
    much = nd.gaussian_filter(u, 7.5)
    small = np.dstack([np.where(much > 0.02, nd.gaussian_filter(t[..., k] * u, 7.5) / np.maximum(much, 1e-3), bg[k]) for k in range(3)])
    near = np.asarray(Image.fromarray(small.round().clip(0, 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(float)
    far = np.sqrt(((a - near) ** 2).sum(2))
    alpha = np.clip((far - lo) / (hi - lo), 0, 1)
    spots, n = nd.label(alpha > 0.1)                   # specks of backdrop grain
    size = nd.sum(np.ones_like(alpha), spots, range(n + 1))
    alpha[(size < 60)[spots] & (spots > 0)] = 0
    alpha[alpha < 0.04] = 0
    colour = np.clip((a - (1 - alpha[..., None]) * near) / np.maximum(alpha[..., None], 0.12), 0, 255)
    if soft:                                           # smoke and mist: no backdrop colour shining through
        edge = np.clip(1.4 - nd.distance_transform_edt(alpha > 0.9) / 34, 0, 1)
        r, g, b = colour[..., 0], colour[..., 1], colour[..., 2]
        if bg[1] > max(bg[0], bg[2]):
            colour[..., 1] = g - np.maximum(g - np.maximum(r, b), 0) * edge
        elif not any(n in path for n in ("eastsea", "banyan", "moon")):
            spill = np.maximum(np.minimum(r, b) - g, 0) * edge
            colour[..., 0] -= spill; colour[..., 2] -= spill
        x = np.arange(w)                               # a hill that runs off the picture fades out
        alpha *= np.clip(np.minimum(x, w - 1 - x) / 70, 0, 1)
    # colour of the backdrop that bled into the rim: borrow from the solid part next to it
    solid = nd.binary_erosion(alpha > 0.97, iterations=2)
    idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    inner = colour[idx[0], idx[1]]
    dist = nd.distance_transform_edt(~solid)
    rim = np.clip(1 - dist / (60 if soft else 8), 0, 1)[..., None] * (1 - solid[..., None]) * (1 if soft else 0.85)
    colour = colour * (1 - rim) + inner * rim
    return np.dstack([colour, alpha * 255]).astype(np.uint8)


def box(alpha, floor=20):
    ys, xs = np.where(alpha > floor)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def shrink(rgba, size):
    """Resize without dark or coloured edges."""
    return Image.fromarray(rgba).convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def skies():
    for p in sorted(glob.glob(f"{ART}/sky-*.jpg")):
        name = os.path.basename(p)[4:-4]
        Image.open(p).convert("RGB").save(f"{OUT}/backgrounds/{name}.webp", quality=84, method=6)


# strips of light and smoke that did not look right in the sky levels
LEFT_OUT = {"clouds-2", "clouds-3", "storm-1", "storm-3", "sun-1", "sun-3"}


def three(p):
    name = os.path.basename(p)[7:-4]
    c = cut(p, 16, 62, soft=True)
    solid = c[..., 3] > 30
    for least in range(1, 60, 3):                      # part them where the picture is emptiest
        runs, n = nd.label(solid.sum(0) > least)
        spans = [s for s in (np.where(runs == i + 1)[0][[0, -1]] for i in range(n)) if s[1] - s[0] > 60]
        if len(spans) >= 3:
            break
    for i, (a, b) in enumerate(spans):
        if f"{name}-{i + 1}" in LEFT_OUT:
            continue
        part = c[:, a:b + 1]
        x0, y0, x1, y1 = box(part[..., 3])
        part = part[y0:y1, x0:x1]
        shrink(part, (part.shape[1] * 3 // 4, part.shape[0] * 3 // 4)).save(f"{OUT}/middle/{name}-{i + 1}.webp", quality=82, method=4)
    return f"{name} {len(spans)}"


def middle():
    os.makedirs(f"{OUT}/middle", exist_ok=True)
    with Pool(4) as pool:
        print(", ".join(pool.map(three, sorted(glob.glob(f"{ART}/pieces-*.png")))))


def pieces():
    for p in sorted(glob.glob(f"{ART}/piece-*.png")):
        name = os.path.basename(p)[6:-4]
        old = Image.open(f"{ART}/refs/{name}-shape.png").convert("RGB")
        dest = f"{OUT}/sprites/{name}.webp"
        # the shape picture is the old sprite on a flat colour: find where it was put
        kept = f"{ART}/refs/{name}-size.txt"
        if os.path.exists(kept):
            W, H, bx0, by0, bx1, by1 = map(int, open(kept).read().split())
        else:
            was = np.asarray(Image.open(dest).convert("RGBA"))[..., 3]
            H, W = was.shape
            bx0, by0, bx1, by1 = box(was, 60)
            open(kept, "w").write(f"{W} {H} {bx0} {by0} {bx1} {by1}\n")
        r = np.asarray(old).astype(float)
        far = np.sqrt(((r - np.median(r[:12].reshape(-1, 3), axis=0)) ** 2).sum(2))
        x0, y0, x1, y1 = box(far, 60)
        s = (x1 - x0) / (bx1 - bx0)
        c = cut(p, 26, 90)
        nx0, ny0, nx1, ny1 = box(c[..., 3], 60)
        print(f"{name:14} scale {s:.2f}/{(y1 - y0) / (by1 - by0):.2f}  shape {x0, y0, x1, y1}  painted {nx0, ny0, nx1, ny1}")
        left, top = x0 - bx0 * s, y0 - by0 * s
        room = 400
        big = np.pad(c, ((room, room), (room, room), (0, 0)))
        l, t = round(left + room), round(top + room)
        shrink(big[t:t + round(H * s), l:l + round(W * s)], (W, H)).save(dest, quality=88, method=6)


if __name__ == "__main__":
    for job in sys.argv[1:] or ["skies", "middle", "pieces"]:
        globals()[job]()
