#!/usr/bin/env python3
"""Cut the round portraits beside the story's spoken lines out of the story pictures and films.

    python3 tools/make_faces.py

Needs pillow and ffmpeg. Vayu has no face: he is the wind, so his is the spiral in the cave.
"""
import subprocess
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

STORY = Path(__file__).resolve().parent.parent / "assets/story"
# who: (picture, or film and second; middle and half width as parts of the picture's width)
FACES = {
    "maruti": ("world2", 3.7, .475, .119, .094), "hanuman": ("world4", 28.5, .481, .166, .140), "elder": ("l5", None, .385, .170, .115),
    "anjana": ("w6a", None, .452, .196, .086), "surya": ("world6", 11.2, .378, .150, .122), "indra": ("l20", None, .381, .122, .100),
    "rahu": ("world2", 11.2, .378, .266, .140), "vayu": ("l15", None, .750, .285, .140), "brahma": ("world4", 6.2, .500, .150, .110),
    "kubera": ("l19", None, .344, .150, .112), "yama": ("l17", None, .444, .131, .106), "varuna": ("w4b", None, .381, .150, .100),
    "vishvakarma": ("l18", None, .712, .250, .100), "sage": ("l23", None, .806, .158, .056), "eldest-sage": ("world5", 6.2, .425, .150, .130),
    "jambavan": ("e1", None, .156, .394, .052),
}


def jaw(im):
    """Indra's thunderbolt left its mark on his chin: a small healed scar with a little gold left in it, from World 3 on."""
    big = im.resize((896, 896), Image.LANCZOS)
    for width, blur, colour in ((34, 16, (255, 205, 100, 170)), (10, 2, (176, 74, 40, 225)), (4, 1, (255, 222, 140, 235))):
        light = Image.new("RGBA", big.size, (*colour[:3], 0))
        ImageDraw.Draw(light).line([(738, 640), (716, 676), (730, 694), (700, 738)], fill=colour, width=width, joint="curve")
        big.paste(light, (0, 0), light.filter(ImageFilter.GaussianBlur(blur)).getchannel("A"))
    return big.resize(im.size, Image.LANCZOS)


def picture(name, at):
    if at is None:
        return Image.open(STORY / f"{name}.webp").convert("RGB")
    png = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(at), "-i", str(STORY / f"{name}.mp4"), "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"],
                         capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout
    return Image.open(BytesIO(png)).convert("RGB")


if __name__ == "__main__":
    (STORY / "faces").mkdir(exist_ok=True)
    for who, (name, at, x, y, r) in FACES.items():
        im = picture(name, at)
        w = im.width
        left, top = max(0, x - r) * w, max(0, y - r) * w
        face = im.crop((round(left), round(top), round(left + 2 * r * w), round(top + 2 * r * w))).resize((224, 224), Image.LANCZOS)
        (jaw(face) if who == "hanuman" else face).save(STORY / "faces" / f"{who}.webp", quality=84, method=6)
