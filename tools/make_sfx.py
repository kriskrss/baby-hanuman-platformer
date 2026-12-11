#!/usr/bin/env python3
"""Render all game sound effects by synthesis (no samples).

Each effect is a short mono 44.1 kHz WAV in assets/audio/sfx/, peak
normalized to -2 dB with short fades so nothing clicks or clips.
"""
import wave
from pathlib import Path

import numpy as np

SR = 44100
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "audio" / "sfx"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(11)


def t_of(dur):
    return np.arange(int(dur * SR)) / SR


def lowpass(x, cutoff):
    a = 1 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def bandpass(x, freq, q=1.2):
    """RBJ biquad bandpass (constant 0 dB peak gain)."""
    w = 2 * np.pi * freq / SR
    alpha = np.sin(w) / (2 * q)
    b0, b1, b2 = alpha, 0, -alpha
    a0, a1, a2 = 1 + alpha, -2 * np.cos(w), 1 - alpha
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        out = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, v, y1, out
        y[i] = out
    return y


def sweep(f0, f1, dur, curve=1.0):
    t = t_of(dur)
    f = f0 + (f1 - f0) * (t / dur) ** curve
    return np.sin(2 * np.pi * np.cumsum(f) / SR), t


def bell(freq, dur, vel=1.0):
    t = t_of(dur)
    sig = np.zeros_like(t)
    for ratio, amp, dec in [(1, 1, 2.2), (2.02, 0.5, 3.4), (2.74, 0.3, 4.6),
                            (3.76, 0.16, 6.0)]:
        sig += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t * dec)
    return sig * vel


def thump(freq0=150, freq1=55, dur=0.22, vel=1.0):
    t = t_of(dur)
    f = freq1 + (freq0 - freq1) * np.exp(-t * 18)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) * vel


def noise(dur):
    return rng.standard_normal(int(dur * SR))


# ------------------------------------------------------------------- effects
def sfx_jump():
    sig, t = sweep(320, 760, 0.20, curve=0.7)
    sig += 0.35 * sweep(640, 1520, 0.20, curve=0.7)[0]
    return sig * np.sin(np.pi * np.clip(t / 0.20, 0, 1)) ** 0.7


def sfx_land():
    t = t_of(0.16)
    return thump(120, 50, 0.16) + lowpass(noise(0.16), 500) * np.exp(-t * 30) * 0.7


def sfx_gada_swing():
    dur = 0.22
    t = t_of(dur)
    x = noise(dur)
    # band centre sweeps down: stack of fixed bandpasses crossfaded
    out = np.zeros_like(x)
    for i, f in enumerate([2400, 1700, 1150, 750]):
        seg = bandpass(x, f, q=1.6)
        w = np.exp(-((t / dur - (i + 0.5) / 4) ** 2) / 0.02)
        out += seg * w
    return out * np.sin(np.pi * t / dur)


def sfx_gada_hit():
    t = t_of(0.28)
    bonk = np.sin(2 * np.pi * 210 * t) * np.exp(-t * 16)
    bonk += 0.6 * np.sin(2 * np.pi * 420 * t) * np.exp(-t * 24)
    bonk += 0.35 * np.sin(2 * np.pi * 1240 * t) * np.exp(-t * 40)  # golden ring
    bonk += lowpass(noise(0.28), 2500) * np.exp(-t * 60) * 0.8
    return bonk


def sfx_hurt():
    sig, t = sweep(980, 520, 0.22, curve=1.4)
    sig += 0.4 * sweep(1960, 1040, 0.22, curve=1.4)[0]
    return sig * np.exp(-t * 6)


def sfx_dash():
    dur = 0.28
    t = t_of(dur)
    x = noise(dur)
    out = np.zeros_like(x)
    for i, f in enumerate([500, 900, 1500, 2100]):
        seg = bandpass(x, f, q=1.1)
        w = np.exp(-((t / dur - (i + 0.5) / 4) ** 2) / 0.03)
        out += seg * w
    return out * np.sin(np.pi * t / dur) ** 1.5


def sfx_mango_pickup():
    out = np.zeros(int(0.5 * SR))
    for start, freq in [(0.0, 1318.5), (0.09, 1760.0), (0.18, 2637.0)]:
        seg = bell(freq, 0.5 - start, vel=0.7)
        i = int(start * SR)
        out[i:i + len(seg)] += seg
    return out


def sfx_checkpoint_bell():
    out = bell(1174.7, 1.6, vel=0.9)
    seg = bell(587.3, 1.6, vel=0.45)
    return out + seg


def sfx_heal():
    out = np.zeros(int(0.9 * SR))
    for i, freq in enumerate([587.3, 739.99, 880.0, 1174.7, 1479.98]):
        start = i * 0.11
        seg = bell(freq, 0.9 - start, vel=0.5)
        j = int(start * SR)
        out[j:j + len(seg)] += seg
    t = t_of(0.9)
    out += bandpass(noise(0.9), 3200, q=0.7) * np.sin(np.pi * t / 0.9) * 0.12
    return out


def sfx_bee_buzz():
    dur = 0.8  # loopable: integer-ish cycles, ends crossfaded in save()
    t = t_of(dur)
    f = 175 + 18 * np.sin(2 * np.pi * 6 * t)
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sign(np.sin(phase)) * 0.35 + np.sin(phase) * 0.5 \
        + 0.3 * np.sin(2 * phase) + 0.15 * np.sin(3 * phase)
    sig *= 0.75 + 0.25 * np.sin(2 * np.pi * 27 * t)  # wing AM
    return lowpass(sig, 2400)


def sfx_cobra_hiss():
    dur = 0.75
    t = t_of(dur)
    x = noise(dur)
    hp = x - lowpass(x, 1800)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    env *= 0.8 + 0.2 * np.sin(2 * np.pi * 13 * t)
    return hp * env


def sfx_langur_chatter():
    out = np.zeros(int(0.7 * SR))
    starts = [0.0, 0.11, 0.21, 0.34, 0.46]
    for i, start in enumerate(starts):
        dur = 0.085
        sig, t = sweep(1500 - i * 130, 900 - i * 90, dur, curve=1.2)
        sig = (sig + 0.5 * np.sign(sig)) * np.sin(np.pi * t / dur)
        j = int(start * SR)
        out[j:j + len(sig)] += sig * (1 - i * 0.1)
    return lowpass(out, 4200)


def sfx_boulder_pickup():
    dur = 0.45
    t = t_of(dur)
    scrape = lowpass(noise(dur), 700) * np.sin(np.pi * t / dur) * 1.4
    grunt, _ = sweep(190, 130, 0.3)
    grunt = grunt * np.exp(-t_of(0.3) * 7) * 0.8
    out = scrape
    out[:len(grunt)] += grunt
    out[int(0.32 * SR):] += thump(110, 55, dur - 0.32, vel=0.7)[:len(out) - int(0.32 * SR)]
    return out


def sfx_boulder_throw():
    dur = 0.4
    t = t_of(dur)
    x = noise(dur)
    out = np.zeros_like(x)
    for i, f in enumerate([350, 550, 800, 600]):
        seg = bandpass(x, f, q=1.0)
        w = np.exp(-((t / dur - (i + 0.5) / 4) ** 2) / 0.035)
        out += seg * w
    grunt, gt = sweep(240, 170, 0.18)
    out[:len(grunt)] += grunt * np.exp(-gt * 9) * 0.5
    return out * np.sin(np.pi * t / dur)


def sfx_boulder_smash():
    dur = 0.65
    t = t_of(dur)
    out = thump(130, 38, dur, vel=1.3)
    out += lowpass(noise(dur), 900) * np.exp(-t * 9) * 1.6
    out += bandpass(noise(dur), 2600, q=0.8) * np.exp(-t * 26) * 0.7
    # falling rubble crackles
    for start in rng.uniform(0.08, 0.45, size=9):
        seg = bandpass(noise(0.05), rng.uniform(900, 2800), q=2.5)
        seg *= np.exp(-t_of(0.05) * 70)
        j = int(start * SR)
        out[j:j + len(seg)] += seg * 0.8
    return out


def sfx_splash():
    dur = 0.7
    t = t_of(dur)
    x = noise(dur)
    out = np.zeros_like(x)
    for i, f in enumerate([1800, 1200, 800, 550]):
        seg = bandpass(x, f, q=0.9)
        w = np.exp(-((t / dur - (i + 0.5) / 4) ** 2) / 0.04)
        out += seg * w
    out *= (1 - np.exp(-t * 40)) * np.exp(-t * 3.2)
    for start in rng.uniform(0.15, 0.55, size=7):  # droplets
        sig, dt = sweep(rng.uniform(900, 1500), 500, 0.07)
        seg = sig * np.sin(np.pi * dt / 0.07) * 0.35
        j = int(start * SR)
        out[j:j + len(seg)] += seg
    return out


def sfx_death():
    out = np.zeros(int(1.5 * SR))
    for i, freq in enumerate([880.0, 739.99, 587.33, 440.0]):
        start = i * 0.26
        seg = bell(freq, 1.5 - start, vel=0.65)
        j = int(start * SR)
        out[j:j + len(seg)] += seg
    return out


def sfx_win():
    out = np.zeros(int(2.2 * SR))
    notes = [(0.0, 587.33), (0.14, 739.99), (0.28, 880.0),
             (0.42, 1174.66), (0.42, 587.33), (0.70, 1479.98)]
    for start, freq in notes:
        seg = bell(freq, 2.2 - start, vel=0.6)
        j = int(start * SR)
        out[j:j + len(seg)] += seg
    for start in (0.0, 0.28, 0.42):  # little tabla celebration
        t = t_of(0.4)
        f = 82 + 83 * np.exp(-t * 7)
        seg = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.8
        j = int(start * SR)
        out[j:j + len(seg)] += seg
    return out


EFFECTS = {
    "jump": sfx_jump, "land": sfx_land, "gada-swing": sfx_gada_swing,
    "gada-hit": sfx_gada_hit, "hurt": sfx_hurt, "dash": sfx_dash,
    "mango-pickup": sfx_mango_pickup, "checkpoint-bell": sfx_checkpoint_bell,
    "heal": sfx_heal, "bee-buzz": sfx_bee_buzz, "cobra-hiss": sfx_cobra_hiss,
    "langur-chatter": sfx_langur_chatter, "boulder-pickup": sfx_boulder_pickup,
    "boulder-throw": sfx_boulder_throw, "boulder-smash": sfx_boulder_smash,
    "splash": sfx_splash, "death": sfx_death, "win": sfx_win,
}
LOOPABLE = {"bee-buzz"}


def save(name, sig):
    sig = np.asarray(sig, dtype=np.float64)
    if name in LOOPABLE:  # crossfade tail into head for a clean loop
        n = int(0.08 * SR)
        fade = np.linspace(0, 1, n)
        sig[:n] = sig[:n] * fade + sig[-n:] * (1 - fade)
        sig = sig[:-n]
    else:  # 4 ms fades, no clicks
        n = int(0.004 * SR)
        sig[:n] *= np.linspace(0, 1, n)
        sig[-n:] *= np.linspace(1, 0, n)
    peak = np.max(np.abs(sig)) or 1.0
    sig = sig / peak * (10 ** (-2 / 20))
    pcm = (sig * 32767).astype(np.int16)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name:18s} {len(pcm) / SR:.2f}s")


if __name__ == "__main__":
    for name, fn in EFFECTS.items():
        save(name, fn())
