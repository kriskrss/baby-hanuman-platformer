#!/usr/bin/env python3
"""Cut generated concept sheets (solid dark-teal background) into transparent sprites.

Alpha comes from colour distance to the sheet background, so soft edges survive.
Each sprite is a hand-picked crop box (fractions of the sheet) tightened to the
non-background pixels inside it.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "sprites"
OUT.mkdir(parents=True, exist_ok=True)

# name -> (sheet, x0, y0, x1, y1) as fractions of sheet size
CROPS = {
    # Baby Hanuman poses (flat storybook sheet, 3 x 2 grid, portrait)
    "hanuman-idle":   ("concept/baby-hanuman-sheet.webp", 0.02, 0.16, 0.32, 0.48),
    "hanuman-run":    ("concept/baby-hanuman-sheet.webp", 0.30, 0.18, 0.68, 0.47),
    "hanuman-jump":   ("concept/baby-hanuman-sheet.webp", 0.64, 0.11, 0.99, 0.46),
    "hanuman-fall":   ("concept/baby-hanuman-sheet.webp", 0.01, 0.56, 0.34, 0.86),
    "hanuman-attack": ("concept/baby-hanuman-sheet.webp", 0.30, 0.53, 0.70, 0.86),
    "hanuman-hurt":   ("concept/baby-hanuman-sheet.webp", 0.70, 0.61, 0.99, 0.87),
    # Jungle props / enemies (flat storybook sheet, two rows, portrait)
    "thorn-vine":  ("concept/jungle-props-sheet.webp", 0.0, 0.13, 0.25, 0.42),
    "cobra":       ("concept/jungle-props-sheet.webp", 0.25, 0.13, 0.42, 0.43),
    "bee":         ("concept/jungle-props-sheet.webp", 0.42, 0.14, 0.6, 0.39),
    "langur":      ("concept/jungle-props-sheet.webp", 0.6, 0.14, 0.8, 0.43),
    "vine":        ("concept/jungle-props-sheet.webp", 0.8, 0.09, 0.97, 0.46),
    "stone-platform": ("concept/jungle-props-sheet.webp", 0.0, 0.52, 0.24, 0.82),
    "diya-shrine": ("concept/jungle-props-sheet.webp", 0.24, 0.52, 0.43, 0.82),
    "mango":       ("concept/jungle-props-sheet.webp", 0.43, 0.53, 0.59, 0.81),
    "lotus":       ("concept/jungle-props-sheet.webp", 0.59, 0.55, 0.79, 0.81),
    "temple-door": ("concept/jungle-props-sheet.webp", 0.79, 0.49, 0.99, 0.84),
}


def key_out(img: Image.Image) -> Image.Image:
    """Make the solid teal sheet background transparent."""
    arr = np.asarray(img.convert("RGB")).astype(np.int16)
    bg = np.median(np.concatenate([
        arr[:8, :8].reshape(-1, 3), arr[:8, -8:].reshape(-1, 3),
        arr[-8:, :8].reshape(-1, 3), arr[-8:, -8:].reshape(-1, 3),
    ]), axis=0)
    dist = np.sqrt(((arr - bg) ** 2).sum(axis=2))
    # 18 -> fully transparent, 70 -> fully opaque, feather between
    alpha = np.clip((dist - 18) / 52.0, 0, 1)
    # Un-multiply the teal fringe on semi-transparent edge pixels
    rgb = arr.astype(np.float32)
    a = alpha[..., None]
    safe = np.maximum(a, 0.15)
    rgb = np.where(a > 0.02, (rgb - bg * (1 - a)) / safe, rgb)
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def drop_edge_slivers(img: Image.Image) -> Image.Image:
    """Remove tiny neighbour fragments touching a crop edge (sheet bleed)."""
    arr = np.asarray(img).copy()
    mask = arr[..., 3] > 24
    labels, n = ndimage.label(mask)
    if n <= 1:
        return img
    sizes = ndimage.sum(mask, labels, range(1, n + 1))
    largest = sizes.max()
    edge = set(np.unique(np.concatenate([
        labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]]))) - {0}
    for i, size in enumerate(sizes, start=1):
        if i in edge and size < 0.02 * largest:
            arr[labels == i, 3] = 0
    return Image.fromarray(arr, "RGBA")


def main() -> None:
    sheets = {}
    for name, (sheet, x0, y0, x1, y1) in CROPS.items():
        if sheet not in sheets:
            sheets[sheet] = key_out(Image.open(ROOT / "assets" / sheet))
        img = sheets[sheet]
        w, h = img.size
        crop = drop_edge_slivers(img.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))))
        bbox = crop.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
        if bbox:
            pad = 6
            bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad),
                    min(crop.width, bbox[2] + pad), min(crop.height, bbox[3] + pad))
            crop = crop.crop(bbox)
        # Sprites render at ~100-200px; 420px tall is plenty and keeps the repo light
        if crop.height > 420:
            crop = crop.resize((round(crop.width * 420 / crop.height), 420),
                               Image.LANCZOS)
        if name == "mango":
            yy, xx = np.mgrid[0:crop.height, 0:crop.width]
            r = np.sqrt(((xx - crop.width / 2) / (crop.width / 2)) ** 2 +
                        ((yy - crop.height / 2) / (crop.height / 2)) ** 2)
            fade = np.clip((1.0 - r) / 0.35, 0, 1)
            arr = np.asarray(crop).astype(np.float32)
            arr[..., 3] *= fade
            crop = Image.fromarray(arr.astype(np.uint8), "RGBA")
        crop.save(OUT / f"{name}.png", optimize=True)
        print(f"{name:16s} {crop.width}x{crop.height}")


def cut_run_cycle() -> None:
    """12-frame run cycle sheet (2 rows of 6) -> hanuman-run-0..11.png."""
    img = key_out(Image.open(ROOT / "assets/concept/baby-hanuman-run-cycle.webp"))
    w, h = img.size
    frames = []
    for row, (ry0, ry1) in enumerate([(0.17, 0.43), (0.52, 0.78)]):
        for col in range(6):
            cell = drop_edge_slivers(img.crop((
                round(col * w / 6), round(ry0 * h),
                round((col + 1) * w / 6), round(ry1 * h))))
            bbox = cell.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
            frames.append(cell.crop(bbox) if bbox else cell)
    cw = max(f.width for f in frames)
    ch = max(f.height for f in frames)
    for i, f in enumerate(frames):
        canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        canvas.paste(f, ((cw - f.width) // 2, 0), f)  # head-aligned; feet lift in tuck frames
        if ch > 420:
            canvas = canvas.resize((round(cw * 420 / ch), 420), Image.LANCZOS)
        canvas.save(OUT / f"hanuman-run-{i}.png", optimize=True)
        print(f"hanuman-run-{i}    {canvas.width}x{canvas.height}")


if __name__ == "__main__":
    main()
    cut_run_cycle()
