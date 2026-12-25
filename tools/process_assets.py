#!/usr/bin/env python3
"""Cut the painted concept sheets into transparent sprites (assets/sprites/*.webp).

Two kinds of sheet:
  * teal sheets  - character, enemies, shrine. The painting itself contains dark
    teal, so the background is removed by flood fill from outside, not by colour
    alone, and each sprite is isolated as a connected shape (no neighbours, no
    cropped faces).
  * magenta sheets - terrain, trees, scenery. Plain chroma key with despill.

Needs: pip install pillow numpy scipy
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SHEETS = ROOT / "assets" / "concept"
OUT = ROOT / "assets" / "sprites"

# name -> pixel box on the sheet, roomy enough to hold the whole sprite
HERO = {
    "hanuman-idle": (85, 105, 575, 672),
    "hanuman-run": (645, 170, 1160, 655),
    "hanuman-jump": (1215, 85, 1685, 645),
    "hanuman-fall": (90, 745, 600, 1230),
    "hanuman-attack": (640, 700, 1215, 1272),
    "hanuman-hurt": (1205, 860, 1685, 1280),
}
PROPS = {
    "cobra": (470, 215, 800, 600),
    "bee": (815, 235, 998, 408),
    "langur": (1095, 240, 1430, 615),
    "lotus": (1050, 860, 1412, 1130),
}
TERRAIN = {
    "ground": (36, 140, 1308, 306),
    "slab": (30, 435, 444, 610),
    "slab-cracked": (466, 435, 880, 610),
    "branch": (900, 435, 1310, 610),
}
TREES = {
    "banyan": (15, 190, 372, 585),
    "bamboo": (366, 210, 600, 580),
    "palm": (596, 185, 850, 575),
    "pillar": (842, 200, 1052, 585),
    "banana": (1046, 212, 1325, 580),
}
SCENERY = {
    "boulder": (110, 135, 390, 390),
    "wall-block": (565, 60, 780, 395),
    "sign": (965, 120, 1212, 382),
    "fern": (50, 440, 450, 715),
    "flowers": (480, 465, 855, 676),
    "thorns": (880, 545, 1308, 690),
}


def load(name):
    return np.asarray(Image.open(SHEETS / f"{name}.webp").convert("RGB")).astype(np.float32)


def largest_with_friends(mask, keep=0.02):
    """Keep the biggest shape plus sizeable shapes that do not touch the crop edge."""
    lab, n = ndi.label(mask, np.ones((3, 3)))
    if n < 2:
        return mask
    size = ndi.sum(mask, lab, range(1, n + 1))
    edge = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist())
    big = int(np.argmax(size)) + 1
    good = [i + 1 for i, s in enumerate(size)
            if i + 1 == big or (s > keep * size[big - 1] and i + 1 not in edge)]
    return np.isin(lab, good)


def key_teal(rgb, bg, tol=40, hole_tol=16, hole_min=120, keep=0.02):
    dist = np.sqrt(((rgb - bg) ** 2).sum(2))
    near = dist < tol
    lab, _ = ndi.label(near)
    rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    outside = np.isin(lab, rim[rim > 0])
    # see-through gaps fully enclosed by the figure (tail loop, elbow)
    hl, hn = ndi.label((dist < hole_tol) & ~outside)
    if hn:
        hs = ndi.sum(hl > 0, hl, range(1, hn + 1))
        outside |= np.isin(hl, [i + 1 for i, s in enumerate(hs) if s > hole_min])
    solid = largest_with_friends(ndi.binary_opening(~outside, iterations=1), keep)
    core = ndi.binary_erosion(solid, iterations=1)
    alpha = np.clip(ndi.gaussian_filter(core.astype(np.float32), 0.8), 0, 1)
    # bleed clean inner colour outwards so no teal fringe survives
    idx = ndi.distance_transform_edt(~ndi.binary_erosion(solid, iterations=2),
                                     return_distances=False, return_indices=True)
    band = ~ndi.binary_erosion(solid, iterations=2)
    out = np.where(band[..., None], rgb[idx[0], idx[1]], rgb)
    return out, alpha


def key_magenta(rgb, has_pinks=False):
    m = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
    alpha = 1 - np.clip((m - 24) / 130, 0, 1)
    solid = alpha > 0.97
    idx = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    out = np.where(solid[..., None], rgb, rgb[idx[0], idx[1]])
    # despill: nothing on these sheets is naturally purple, except the flowers
    spill = np.maximum(np.minimum(out[..., 0], out[..., 2]) - out[..., 1], 0)
    if has_pinks:
        near_edge = ndi.distance_transform_edt(alpha > 0.5) < 3
        green = out[..., 1] > out[..., 0] * 0.8
        spill = np.where(near_edge & green, spill, 0)
    out = out.copy()
    out[..., 0] -= spill
    out[..., 2] -= spill
    alpha[~largest_with_friends(alpha > 0.3, 0.004)] = 0
    return out, alpha


def traced(shape, polygons):
    """Anti-aliased mask from hand-traced outlines."""
    k = 4
    img = Image.new("L", (shape[1] * k, shape[0] * k))
    for poly in polygons:
        ImageDraw.Draw(img).polygon([(x * k, y * k) for x, y in poly], fill=255)
    return np.asarray(img.resize((shape[1], shape[0]), Image.LANCZOS)).astype(np.float32) / 255


def lift(rgb, gain, warm=0.0):
    """Brighten night-painted props so they sit in the daylight world."""
    g = 255 * (np.clip(rgb, 0, 255) / 255) ** (1 / gain)
    return g * np.array([1 + warm, 1 + warm * 0.35, 1 - warm])


def save(name, rgb, alpha, trim=True):
    img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8))
    if trim:
        box = img.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
        img = img.crop(box)
    img.save(OUT / f"{name}.webp", quality=90, method=6, alpha_quality=95)
    print(f"{name:16s} {img.width}x{img.height}")


def crop(a, box):
    x0, y0, x1, y1 = box
    return a[y0:y1, x0:x1]


LEAF_A = [(41, 52), (50, 38), (65, 26), (85, 21), (105, 24), (118, 34), (127, 50),
          (118, 53), (95, 51), (75, 43), (58, 42)]
STEM = [(116, 74), (124, 52), (145, 32), (156, 29), (161, 36), (158, 43), (144, 52),
        (138, 62), (130, 77)]
LEAF_B = [(138, 60), (155, 61), (172, 74), (186, 98), (191, 120), (187, 140), (178, 154),
          (176, 148), (180, 138), (165, 110), (150, 85)]
FRUIT = [(30, 110), (36, 90), (50, 73), (70, 62), (90, 58), (105, 60), (118, 69), (128, 75),
         (142, 80), (153, 95), (160, 118), (159, 142), (149, 168), (131, 190), (106, 204),
         (80, 211), (58, 213), (38, 207), (22, 195), (16, 178), (19, 160), (27, 143), (27, 125)]
SHRINE_TOP = [(46, 190), (50, 178), (62, 170), (92, 165), (96, 158), (112, 158), (102, 145),
              (100, 136), (112, 125), (140, 121), (180, 121), (208, 125), (219, 136),
              (216, 147), (206, 157), (222, 158), (226, 166), (244, 172), (268, 180), (270, 190)]
# legs on the painted run pose; the game animates its own underneath the dhoti
REAR_LEG = [(0, 218), (0, 160), (30, 118), (50, 116), (62, 126), (70, 139), (90, 147),
            (120, 146), (146, 142), (150, 153), (128, 182), (60, 218)]
FRONT_LEG = [(243, 116), (262, 110), (284, 111), (302, 146), (345, 146), (345, 218),
             (236, 218), (246, 180), (240, 158), (212, 153), (232, 133)]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    hero, props = load("baby-hanuman-sheet"), load("jungle-props-sheet")
    hero_bg = np.median(hero[:12].reshape(-1, 3), 0)
    props_bg = np.median(props[:12].reshape(-1, 3), 0)
    for name, box in HERO.items():
        # keep=1 drops loose speed lines and dust: the game animates its own
        save(name, *key_teal(crop(hero, box), hero_bg, keep=1))
    run = Image.open(OUT / "hanuman-run.webp")
    a = np.asarray(run).astype(np.float32)
    legs = traced(a.shape, [[(x + 40, y + 240) for x, y in p] for p in (REAR_LEG, FRONT_LEG)])
    save("hanuman-run-body", a[..., :3], a[..., 3] / 255 * (1 - legs), trim=False)
    (OUT / "hanuman-run.webp").unlink()

    for name, box in PROPS.items():
        tol = 15 if name == "lotus" else 30
        rgb, alpha = key_teal(crop(props, box), props_bg, tol=tol, hole_tol=9,
                              hole_min=260, keep=0.03)
        if name == "lotus":
            alpha[:140, :14] = 0        # the shrine's halo reaches into this corner
        save(name, lift(rgb, 1.0 if name == "bee" else 1.3), alpha)

    c = crop(props, (425, 785, 745, 1160))
    rgb, alpha = key_teal(c, props_bg, tol=30, keep=0.03)
    top = np.arange(c.shape[0])[:, None] < 188
    outline = traced(c.shape, [SHRINE_TOP])
    save("shrine", lift(np.where(top[..., None], c, rgb), 1.3, 0.05),
         np.where(top, outline, alpha))

    c = crop(props, (790, 860, 990, 1095))
    save("mango", c, traced(c.shape, [LEAF_A, STEM, LEAF_B, FRUIT]))

    rgb, alpha = key_teal(crop(props, (1385, 680, 1785, 1205)), props_bg,
                          tol=17, hole_tol=0, keep=0.05)
    save("temple-door", lift(rgb, 1.6, 0.12), alpha)

    for sheet, table in (("terrain-sheet", TERRAIN), ("trees-sheet", TREES),
                         ("scenery-sheet", SCENERY)):
        a = load(sheet)
        for name, box in table.items():
            rgb, alpha = key_magenta(crop(a, box), has_pinks=name == "flowers")
            if name in ("bamboo", "palm", "fern", "banana"):   # leaf tips back to green
                tip = ndi.distance_transform_edt(alpha > 0.5) < 5
                rgb[..., 1] = np.where(tip, np.maximum(rgb[..., 1], rgb[..., 0] * 1.08), rgb[..., 1])
            if name == "ground":
                rgb, alpha = seamless(rgb, alpha)
            save(name, rgb, alpha)

    # Finale sky: the lotus lake again, mirrored and turned to golden hour
    sky = Image.open(ROOT / "assets/backgrounds/lotus-lake.webp").convert("RGB")
    a = np.asarray(sky)[:, ::-1].astype(np.float32) / 255
    lum = a.mean(2, keepdims=True)
    dusk = np.array([0.36, 0.16, 0.34]) * (1 - lum) + np.array([1.0, 0.80, 0.46]) * lum
    a = np.clip(a * 0.42 + dusk * 0.62 - 0.03, 0, 1)
    Image.fromarray((a * 255).astype(np.uint8)).save(
        ROOT / "assets/backgrounds/golden-temples.webp", quality=88, method=6)


def seamless(rgb, alpha, blend=90):
    """Trim the ground strip to its solid part and cross-fade the ends so it tiles."""
    cols = np.where(alpha[-20] > 0.9)[0]
    x0, x1 = cols[0] + 6, cols[-1] - 6
    y1 = np.where(alpha[:, (x0 + x1) // 2] > 0.9)[0][-1] - 3
    pm = np.dstack([rgb * alpha[..., None], alpha])[:y1, x0:x1]
    t = np.linspace(0, 1, blend)[None, :, None]
    body = pm[:, blend:].copy()
    body[:, -blend:] = body[:, -blend:] * (1 - t) + pm[:, :blend] * t
    a = body[..., 3]
    return body[..., :3] / np.maximum(a, 1e-3)[..., None], a


if __name__ == "__main__":
    main()
