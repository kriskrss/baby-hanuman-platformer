#!/usr/bin/env python3
"""Cut the painted sheets for Worlds 2 to 6 into sprites, skies and story panels.

    python3 tools/process_worlds.py <folder of originals>

The originals (magenta sheets and 3:2 skies) were painted with Muse. Copies of the sheets
are kept in assets/concept/. Needs: pillow numpy scipy
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from process_assets import key_magenta, save, crop, ROOT

SHEETS = {
    "w2-terrain": {"cloudbank": (40, 88, 1500, 378), "cloud": (45, 435, 470, 605), "wisp": (495, 448, 1022, 602),
                   "star": (1055, 468, 1492, 597), "kite": (50, 685, 855, 958), "stormcloud": (930, 668, 1490, 926)},
    "w2-cast": {"goose-up": (20, 285, 364, 588), "goose-down": (384, 468, 738, 676), "imp": (784, 408, 996, 625), "rahu": (1035, 280, 1534, 715)},
    "w3-sheet": {"still-ground": (48, 84, 1488, 219), "leaf": (40, 360, 586, 506), "glass": (600, 380, 1115, 522), "still-hut": (1118, 255, 1502, 586),
                 "bowl": (60, 545, 352, 932), "deer": (440, 660, 702, 936), "drum": (808, 645, 1074, 944), "stillness": (1155, 640, 1492, 942)},
    "w4-sheet": {"marble-floor": (36, 60, 1500, 212), "marble": (24, 345, 618, 542), "gear": (660, 260, 968, 576), "gold": (998, 312, 1498, 550),
                 "clockbird": (48, 690, 344, 942), "guard": (420, 645, 704, 962), "lampstand": (804, 590, 1002, 974), "glaze": (1070, 680, 1494, 948)},
    "w4-airavata": {"airavata": (30, 240, 640, 800), "airavata-charge": (850, 225, 1534, 800)},
    "w5-sheet": {"pot": (40, 208, 276, 442), "pot-broken": (340, 200, 706, 466), "goat": (760, 183, 1072, 480), "hut": (1118, 122, 1508, 484),
                 "sage": (38, 528, 230, 892), "bridge": (246, 655, 782, 856), "straw": (795, 670, 1114, 844), "yoke": (1134, 612, 1494, 864)},
    "wave": {"wave": (0, 190, 1530, 972)},
    "flood": {"flood": (0, 60, 1530, 962)},
    "w6-sheet": {"chariot": (328, 122, 1192, 604), "goldcloud": (16, 683, 446, 872), "book": (436, 720, 896, 862), "tortoise": (904, 682, 1238, 877), "ember": (1248, 648, 1492, 886)},
}
# deepened so a thing to run from stands clear of its own sky
TINT = {"wave": (0.42, 0.78, 0.82)}
SKIES = ["clouds", "storm", "stars", "sun", "still", "sea", "breath", "river", "lamps", "forge", "rainbow",
         "ashram", "moon", "eastsea", "plains", "noon", "ghats", "evening"]


def original(folder, name):
    return Image.open(next(iter((folder / name).glob("out.*")))).convert("RGB")


def main(folder):
    for sheet, table in SHEETS.items():
        img = original(folder, sheet)
        img.save(ROOT / "assets/concept" / f"{sheet}.webp", quality=88, method=6)
        a = np.asarray(img).astype(np.float32)
        for name, box in table.items():
            rgb, alpha = key_magenta(crop(a, box))
            big = max(box[2] - box[0], box[3] - box[1])
            if name in TINT:
                light = (rgb.mean(axis=2, keepdims=True) / 255) ** 1.5       # leave the foam white
                rgb = rgb * (np.array(TINT[name], np.float32) * (1 - light) + light)
            save(name, rgb, alpha)
            limit = 1155 if name in ("cloudbank", "still-ground", "marble-floor", "chariot", "wave", "flood") else 460
            path = ROOT / "assets/sprites" / f"{name}.webp"
            out = Image.open(path)
            if max(out.size) > limit:
                out.thumbnail((limit, limit), Image.LANCZOS)
                out.save(path, quality=90, method=6, alpha_quality=95)
    for sky in SKIES:
        original(folder, f"sky-{sky}").resize((1344, 896), Image.LANCZOS).save(ROOT / "assets/backgrounds" / f"{sky}.webp", quality=86, method=6)
    for f in sorted(folder.glob("st[2-6][a-c]")):
        original(folder, f.name).save(ROOT / "assets/story" / f"{f.name.replace('st', 'world')}.webp", quality=84, method=6)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
