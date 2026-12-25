#!/usr/bin/env python3
"""Baby Hanuman's voice: gasps, cheers and giggles.

    python3 tools/make_voice.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin> [name ...]

Speech comes from Kokoro-82M (Apache 2.0; links in docs/CREDITS.md), a neural
voice that is nobody in particular. WORLD then turns it into a small child:
higher pitch, a shorter throat (resonances moved up) and livelier melody.
Needs Python 3.10+, kokoro-onnx, pyworld, soundfile, scipy and "setuptools<81".
"""
import sys
import warnings
from pathlib import Path

import numpy as np

warnings.filterwarnings("ignore")
import pyworld  # noqa: E402
import soundfile  # noqa: E402
from kokoro_onnx import Kokoro  # noqa: E402
from scipy.signal import butter, resample_poly, sosfilt  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "assets" / "audio" / "sfx"
THROAT = 1.20                 # how much shorter than the adult voice
# name: (text, voice, middle pitch in Hz, melody stretch, seconds, peak)
LINES = {
    "v-jump-1": ("Hup!", "af_bella", 400, 1.3, 0.26, 0.40),
    "v-jump-2": ("Hop!", "af_heart", 420, 1.3, 0.26, 0.40),
    "v-jump-3": ("Hah!", "af_bella", 390, 1.4, 0.28, 0.38),
    "v-swing-1": ("Hyah!", "af_bella", 400, 1.5, 0.32, 0.46),
    "v-swing-2": ("Yah!", "af_heart", 420, 1.5, 0.30, 0.46),
    "v-swing-3": ("Hah!", "af_nova", 380, 1.5, 0.28, 0.46),
    "v-dash-1": ("Wheee!", "af_bella", 430, 1.7, 0.52, 0.46),
    "v-dash-2": ("Zoom!", "af_heart", 410, 1.6, 0.44, 0.46),
    "v-bud-1": ("Woo hoo!", "af_bella", 440, 1.6, 0.70, 0.46),
    "v-bud-2": ("Wheee!", "af_heart", 450, 1.8, 0.70, 0.46),
    "v-hurt-1": ("Ow!", "af_bella", 420, 1.6, 0.34, 0.52),
    "v-hurt-2": ("Ouch!", "af_heart", 410, 1.5, 0.38, 0.52),
    "v-fall": ("Oh, no!", "af_bella", 370, 1.5, 0.90, 0.46),
    "v-ko-1": ("Hee hee hee!", "af_bella", 440, 1.6, 0.75, 0.42),
    "v-ko-2": ("Bonk!", "af_heart", 400, 1.6, 0.42, 0.50),
    "v-ko-3": ("Ha ha!", "af_bella", 420, 1.6, 0.55, 0.42),
    "v-mango-1": ("Yum!", "af_bella", 400, 1.5, 0.42, 0.42),
    "v-mango-2": ("Mmm!", "af_heart", 390, 1.6, 0.48, 0.42),
    "v-lift": ("Hmmph!", "af_bella", 340, 1.4, 0.42, 0.44),
    "v-back": ("Again!", "af_bella", 400, 1.5, 0.55, 0.42),
    "v-win": ("Yay!", "af_bella", 440, 1.7, 0.85, 0.52),
}


def trim(x, floor=0.06):
    on = np.where(np.abs(x) > np.abs(x).max() * floor)[0]
    return x[max(0, on[0] - 120):on[-1] + 700]


def child(x, sr, pitch, melody, length):
    x = trim(x).astype(np.float64)
    f0, t = pyworld.harvest(x, sr, f0_floor=90, f0_ceil=700)
    f0 = pyworld.stonemask(x, f0, t, sr)
    sp, ap = pyworld.cheaptrick(x, f0, t, sr), pyworld.d4c(x, f0, t, sr)
    said = f0 > 0
    mid = np.median(f0[said]) if said.any() else 200
    f0[said] = np.clip(pitch * (f0[said] / mid) ** melody, pitch * 0.55, pitch * 1.9)
    bins = np.arange(sp.shape[1])
    warp = lambda m: np.array([np.interp(bins / THROAT, bins, row) for row in m])
    speed = len(x) / sr / length                    # frames closer together: quicker
    y = pyworld.synthesize(f0, np.ascontiguousarray(warp(sp)), np.ascontiguousarray(warp(ap)), sr, 5.0 / speed)
    return y


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    tts = Kokoro(str(folder / "kokoro-v1.0.onnx"), str(folder / "voices-v1.0.bin"))
    for name in sys.argv[2:] or LINES:
        text, who, pitch, melody, length, peak = LINES[name]
        raw, sr = tts.create(text, voice=who, speed=1.0, lang="en-us")
        y = child(raw, sr, pitch, melody, length)
        y = sosfilt(butter(2, 160, "high", fs=44100, output="sos"), resample_poly(y, 44100 // 300, sr // 300))
        fade = min(len(y) // 4, 900)
        y[-fade:] *= np.linspace(1, 0, fade)
        y[:60] *= np.linspace(0, 1, 60)
        y = np.tanh(y / np.abs(y).max() * 1.6)      # a little closer to the ear
        y = y / np.abs(y).max() * peak
        soundfile.write(OUT / f"{name}.wav", y, 44100, subtype="PCM_16")
        f, tm = pyworld.harvest(y.astype(np.float64), 44100, f0_ceil=900)
        v = f[f > 0]
        print(f"{name:11s} {text:13s} {len(y) / 44100:.2f} s  pitch {np.median(v) if len(v) else 0:4.0f} Hz"
              f" ({v.min() if len(v) else 0:.0f} to {v.max() if len(v) else 0:.0f})  voiced {len(v) / len(f) * 100:.0f}%  source {len(trim(raw)) / sr:.2f} s")
