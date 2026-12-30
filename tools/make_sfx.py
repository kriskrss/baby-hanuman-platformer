#!/usr/bin/env python3
"""Render every sound effect into assets/audio/sfx/ (mono; WAV, or AAC for LONG ones).

    python3 tools/make_sfx.py [name ...]      (same needs as make_music.py)

Anything with a pitch is tuned to D, the Sa of the music, so effects land in key.
Each entry gives its own peak level: the balance between effects lives here, and
src/audio.js mostly plays them at 1. Names ending -1, -2, -3 are takes of the same
sound; the game picks one at random so repeats do not machine-gun.
"""
import subprocess
import sys
import wave
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import synth as s
from synth import SR, band, high, low, noise, tt

OUT = Path(__file__).resolve().parent.parent / "assets" / "audio" / "sfx"
D3, D4, D5, D6 = 50, 62, 74, 86
LONG = {"checkpoint", "heal", "death", "respawn", "wall-break", "mango-all", "elder-bow", "win", "boss-rise", "wake"}   # as in audio.js
SFX = {}


def sfx(name, level, takes=1):
    def keep(fn):
        for k in range(takes):
            SFX[f"{name}-{k + 1}" if takes > 1 else name] = (fn, k, level)
        return fn
    return keep


def mono(x): return x.mean(1) if x.ndim == 2 else x


def mix(dur, *parts):
    """parts: (start seconds, gain, signal)"""
    out = np.zeros(int(dur * SR))
    for start, gain, sig in parts:
        i = int(start * SR)
        x = mono(sig)[:len(out) - i]
        out[i:i + len(x)] += x * gain
    return out


def whoosh(dur, f0, f1, peak=0.45, width=0.5):
    """Air: noise through a band that slides from f0 to f1."""
    n = int(dur * SR)
    t = np.arange(n) / n
    x, out = noise(n), np.zeros(n)
    centre = np.log(f0) + (np.log(f1) - np.log(f0)) * t
    for f in np.geomspace(min(f0, f1) * 0.7, max(f0, f1) * 1.4, 14):
        out += band(x, f * 0.86, f * 1.16, 1) * np.exp(-((np.log(f) - centre) / (width * 0.6)) ** 2)
    shape = np.where(t < peak, np.sin(np.pi / 2 * t / peak), np.cos(np.pi / 2 * (t - peak) / (1 - peak)))
    out *= shape ** 1.6
    return out / np.abs(out).max()


def glide(f0, f1, dur, decay=6, curve=1.0, second=0.2):
    t = tt(dur)
    f = f0 * (f1 / f0) ** ((t / dur) ** curve)
    ph = s.TAU * np.cumsum(f) / SR
    return (np.sin(ph) + second * np.sin(2 * ph)) * np.exp(-t * decay) * np.clip(t / 0.006, 0, 1)


def thud(f=70, dur=0.3, bend=1.2, decay=13):
    t = tt(dur)
    return np.sin(s.TAU * np.cumsum(f * (1 + bend * np.exp(-t / 0.018))) / SR) * np.exp(-t * decay)


def crunch(dur, grains, f0, f1, decay=5):
    """Grit, leaves or rubble: many tiny filtered ticks, denser at the start."""
    out = np.zeros(int(dur * SR) + 4000)
    for _ in range(grains):
        k = tt(s.rng.uniform(0.004, 0.022))
        f = np.exp(s.rng.uniform(np.log(f0), np.log(f1)))
        g = band(noise(len(k) + 64), f * 0.7, f * 1.4, 1)[64:] * np.exp(-np.arange(len(k)) / len(k) * 5)
        at = min(s.rng.exponential(1 / decay), dur * 0.95)
        i = int(at * SR)
        out[i:i + len(g)] += g * s.rng.uniform(0.2, 1) * np.exp(-at * decay * 0.4)
    return out[:int(dur * SR)]


def voice(pitch, vowel, rough=0.0):
    """An animal voice: buzzy pulses through mouth resonances. pitch in Hz over time."""
    n = len(pitch)
    jitter = 1 + rough * low(noise(n), 60) * 6
    ph = np.cumsum(pitch * jitter) / SR % 1
    pulse = high((1 - ph) ** 3 + 0.08 * noise(n), 90)
    out = np.zeros(n)
    for f, bw, g in vowel:
        out += band(pulse, f - bw / 2, f + bw / 2, 1) * g
    return out


OOK = [(480, 160, 1), (900, 220, 0.8), (2500, 500, 0.35)]
AAK = [(850, 250, 1), (1500, 350, 0.8), (2900, 600, 0.5)]


def swell(n, up=0.15, power=1.0):
    t = np.arange(n) / n
    return (np.clip(t / up, 0, 1) * np.clip((1 - t) / (1 - up), 0, 1)) ** power


# ---------------------------------------------------------------- moving
@sfx("jump", 0.34, 3)
def jump(k):
    f = [294, 330, 278][k]
    return mix(0.26, (0, 0.55, whoosh(0.2, 700, 2300, 0.3)), (0, 0.5, glide(f, f * 2, 0.2, 9, 0.7)),
               (0, 0.35, crunch(0.06, 10, 900, 4000, 40)))


@sfx("bud", 0.55)
def bud(k):
    t = tt(0.55)
    boing = np.sin(s.TAU * np.cumsum(147 * (1 + 1.1 * t) * (1 + 0.16 * np.exp(-t * 5) * np.sin(s.TAU * 17 * t))) / SR)
    return mix(0.9, (0, 0.8, (boing + 0.3 * np.sin(2 * np.arcsin(np.clip(boing, -1, 1)))) * np.exp(-t * 7)),
               (0.02, 0.45, s.bar("marimba", D4, 1)), (0.08, 0.45, s.bar("marimba", D4 + 7, 1)),
               (0.14, 0.5, s.bar("marimba", D5, 1)), (0, 0.4, whoosh(0.35, 500, 2600, 0.3)))


@sfx("land", 0.30, 2)
def land(k):
    return mix(0.24, (0, 0.8, thud(82 - 8 * k, 0.2, 0.8, 20)), (0, 0.6, crunch(0.14, 26, 500, 3500, 22)))


@sfx("land-hard", 0.5)
def land_hard(k):
    return mix(0.4, (0, 1, thud(62, 0.36, 1.2, 12)), (0, 0.8, crunch(0.3, 60, 350, 3500, 12)))


def step(k, body, grit, f0, f1, grains):
    return mix(0.14, (0, body, thud(s.rng.uniform(100, 135), 0.09, 0.4, 45)),
               (0, grit, crunch(0.1, grains, f0, f1, 38)))


sfx("step-grass", 0.13, 3)(lambda k: step(k, 0.35, 0.9, 1400, 6500, 26))
sfx("step-stone", 0.13, 3)(lambda k: mix(0.14, (0, 1, step(k, 0.6, 0.5, 900, 3800, 9)),
                                        (0, 0.22, glide(820 + 90 * k, 700, 0.05, 90))))
sfx("step-wood", 0.14, 3)(lambda k: mix(0.16, (0, 0.5, step(k, 0.5, 0.3, 700, 2500, 8)),
                                       (0, 0.6, glide(255 + 25 * k, 225, 0.09, 42, 1, 0.5))))


@sfx("dash", 0.66)
def dash(k):
    kick = np.tanh(thud(70, 0.25, 2.4, 14) * 1.8)          # he pushes off the air itself
    return mix(0.5, (0, 0.8, kick), (0, 1.0, whoosh(0.34, 380, 4200, 0.16, 0.8)), (0, 0.4, whoosh(0.26, 2500, 7000, 0.15)),
               (0.10, 0.45, whoosh(0.36, 1500, 350, 0.2)), (0.02, 0.6, s.ghungroo(0.6, 12, 0.14)))


@sfx("vine", 0.36)
def vine(k):
    t = tt(0.3)
    creak = band(np.sign(np.sin(s.TAU * np.cumsum(58 + 45 * t / 0.3) / SR)), 350, 1500) * swell(len(t), 0.3)
    return mix(0.6, (0, 0.7, crunch(0.45, 90, 1500, 7000, 7)), (0.05, 0.25, creak), (0, 0.35, whoosh(0.4, 500, 1500)))


# ---------------------------------------------------------------- fighting
@sfx("gada-swing", 0.34, 3)
def gada_swing(k):
    return mix(0.3, (0, 1, whoosh(0.24 + 0.02 * k, 1500 + 150 * k, 420, 0.42)), (0, 0.45, whoosh(0.22, 330, 150, 0.5)))


def bonk(f, size=1.0):
    """Crack, then a hollow note that drops into place, over a chest-height punch."""
    t = tt(0.5)
    hollow = 0
    for r, a, d in [(1, 1, 17), (2.42, .5, 30), (3.9, .22, 45)]:
        bend = 1 + 0.55 * np.exp(-t / 0.011)
        hollow = hollow + a * np.sin(s.TAU * np.cumsum(f * r * bend) / SR) * np.exp(-t * d / size)
    gold = sum(a * np.sin(s.TAU * f * r * t) * np.exp(-t * d / size) for r, a, d in [(4, .5, 9), (5.98, .3, 11), (8.1, .15, 15)])
    crack = band(noise(700), 1200, 7000) * np.exp(-np.arange(700) / 130)
    x = mix(0.5, (0, 1.0, hollow), (0, 1.25, thud(58 / size ** .3, 0.4, 2.2, 13 / size)), (0, 0.55, crack), (0, 0.22, gold))
    return np.tanh(x * 1.7)


sfx("gada-hit", 0.86, 3)(lambda k: bonk([392, 440, 349][k]))
sfx("gada-ko", 0.95)(lambda k: mix(1.1, (0, 1, bonk(294, 1.5)), (0.03, 0.35, bonk(587)), (0.10, 0.20, glide(420, 1500, 0.55, 3.2, 0.8)),
                                   (0.05, 0.28, s.bar("glock", D6, 1)), (0.12, 0.2, s.bar("glock", D6 + 7, 1)), (0.02, 0.3, whoosh(0.5, 500, 2600, 0.2))))


@sfx("reflect", 0.55)
def reflect(k):
    return mix(0.8, (0, 0.7, bonk(440)), (0.01, 0.5, s.bar("glock", D5 + 7, 1)), (0.05, 0.5, s.bar("glock", D6, 1)),
               (0.02, 0.5, whoosh(0.35, 700, 4200, 0.2)))


@sfx("hurt", 0.58)
def hurt(k):
    fall = s.bansuri([(D5 + 7, 0.07, False), (D5 + 4, 0.08, True), (D5 - 1, 0.2, True)], 1, 1.5)
    return mix(0.55, (0, 0.9, thud(105, 0.25, 1.4, 15)), (0.01, 0.75, fall), (0, 0.3, crunch(0.15, 20, 1000, 5000, 20)))


@sfx("death", 0.5)
def death(k):
    sigh = s.bansuri([(D5 + 7, 0.28, False), (D5 + 4, 0.28, True), (D5 + 2, 0.32, True), (D5 - 1, 0.18, True), (D5, 0.75, True)], 1)
    return mix(2.4, (0, 0.6, thud(70, 0.6, 1, 6)), (0.12, 0.7, sigh), (0.12, 0.3, s.sampled("harp", D4 + 7, 1)),
               (0.68, 0.3, s.sampled("harp", D4 + 2, 1)), (1.18, 0.35, s.sampled("harp", (D3, D4), 1)))


@sfx("respawn", 0.32)
def respawn(k):
    return mix(1.5, *[(i * 0.06, 0.4 + 0.05 * i, s.sampled("harp", D4 + d, 0.8, 0.5)) for i, d in enumerate([0, 4, 7, 11, 12])],
               (0, 0.12, whoosh(0.6, 400, 2500, 0.7)))


@sfx("boulder-pickup", 0.5)
def boulder_pickup(k):
    n = int(0.3 * SR)
    grunt = voice(np.linspace(260, 340, n), OOK, 0.02) * swell(n, 0.25)
    return mix(0.55, (0, 0.8, low(crunch(0.4, 120, 200, 1800, 6), 2200)), (0.04, 2.0, grunt), (0.3, 0.6, thud(80, 0.22, 0.6, 16)))


@sfx("boulder-throw", 0.46)
def boulder_throw(k):
    n = int(0.16 * SR)
    hup = voice(np.linspace(420, 330, n), AAK, 0.02) * swell(n, 0.15)
    return mix(0.45, (0, 0.9, whoosh(0.4, 260, 900, 0.3)), (0, 1.4, hup))


def rubble(dur, size=1.0):
    return mix(dur, (0, 1, thud(50 / size ** .3, 0.6, 1.8, 7)), (0, 0.9, low(noise(int(0.4 * SR)), 1100) * np.exp(-tt(0.4) * 11)),
               (0.01, 1.2, crunch(dur, int(220 * size), 250, 3500, 5 / size)), (0.05, 0.7, crunch(dur * .9, int(60 * size), 150, 700, 3.5)))


sfx("boulder-smash", 0.72)(lambda k: rubble(0.9))
sfx("wall-break", 0.88)(lambda k: mix(1.9, (0, 1, rubble(1.8, 2.0)), (0.09, 0.5, rubble(0.9)), (0.12, 0.10, s.bell(D4, 1.7, 1))))


# ---------------------------------------------------------------- creatures
@sfx("bee-buzz", 0.5)
def bee(k):                                      # loops: whole cycles only
    dur = 1.0
    t = tt(dur)
    out = 0
    for f, a in [(183, 1), (186, 0.7), (371, 0.3)]:
        ph = f * t + 0.25 * np.sin(s.TAU * 5 * t) + 0.08 * np.sin(s.TAU * 13 * t + f)
        out = out + a * sum(np.sin(s.TAU * h * ph) / h ** 0.8 for h in range(1, 14))
    return out * (0.85 + 0.15 * np.sin(s.TAU * 24 * t))


@sfx("draft", 0.5)
def draft(k):                                    # Vayu's breath; loops, being built from whole cycles
    n = 4 * SR
    t, f = np.arange(n) / SR, np.fft.rfftfreq(n, 1 / SR)
    air = lambda f0, w: (lambda y: y / y.std())(np.fft.irfft(np.fft.rfft(noise(n)) * np.exp(-(np.log(np.maximum(f, 1) / f0) / w) ** 2), n))
    gust = lambda c, p: 0.65 + 0.35 * np.sin(s.TAU * c * t / 4 + p)
    return air(330, 0.55) * gust(2, 0) + 0.4 * air(760, 0.10) * gust(3, 1) + 0.25 * air(1650, 0.35) * gust(5, 2)


@sfx("cobra-hiss", 0.40)
def hiss(k):
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    return band(noise(n), 3200, 9000) * swell(n, 0.12, 1.3) * (0.8 + 0.2 * np.sin(s.TAU * 23 * t)) + band(noise(n), 1500, 3000) * swell(n, 0.12, 2) * 0.35


@sfx("venom-spit", 0.36)
def spit(k):
    return mix(0.25, (0, 0.8, glide(380, 1300, 0.09, 14, 0.6)), (0.01, 0.6, whoosh(0.2, 2500, 900, 0.2)))


@sfx("splat", 0.32, 2)
def splat(k):
    return mix(0.25, (0, 0.8, low(noise(int(0.1 * SR)), 1500) * np.exp(-tt(0.1) * 45)), (0.015, 0.5, glide(500 + 120 * k, 190, 0.1, 22)),
               (0.03, 0.35, crunch(0.15, 14, 700, 3000, 18)))


def ooks(starts, f0, vowel, step_len=0.10, rough=0.02, drop=0.75):
    parts = []
    for i, st in enumerate(starts):
        n = int(step_len * s.rng.uniform(0.85, 1.2) * SR)
        f = f0 * s.rng.uniform(0.92, 1.12) * np.linspace(drop, 1.12, n) ** (1 if i % 2 else -1)
        parts.append((st, s.rng.uniform(0.7, 1), voice(f, vowel, rough) * swell(n, 0.25)))
    return mix(starts[-1] + step_len * 1.5, *parts)


sfx("langur-chatter", 0.42, 2)(lambda k: ooks([[0, .11, .20, .33, .43], [0, .14, .24, .33]][k], 560 + 60 * k, OOK))
sfx("langur-yelp", 0.45)(lambda k: ooks([0, .10, .17], 830, AAK, 0.12))


@sfx("elder-roar", 0.72)
def elder_roar(k):
    n = int(1.0 * SR)
    t = np.linspace(0, 1, n)
    roar = voice(150 * (1 + 0.5 * np.sin(np.pi * t)), [(520, 260, 1), (1050, 320, 0.8), (2300, 600, 0.3)], 0.05) * swell(n, 0.2)
    return mix(1.3, (0, 2.2, roar), (0, 0.6, s.dhol("O", 1)), (0.95, 0.5, s.dhol("O", 1)))


sfx("elder-call", 0.52)(lambda k: ooks([0, .15, .28], 270, OOK, 0.15, 0.04))
sfx("elder-leap", 0.5)(lambda k: mix(0.6, (0, 0.9, whoosh(0.55, 220, 1100, 0.35)), (0, 0.6, land_hard(0))))
sfx("elder-land", 0.85)(lambda k: mix(0.95, (0, 1.2, thud(46, 0.8, 2.0, 5.5)), (0, 0.8, s.dhol("O", 1)), (0, 0.7, crunch(0.7, 130, 200, 2500, 6))))


@sfx("elder-bow", 0.6)
def elder_bow(k):
    return mix(4.0, (0, 0.8, s.bell(D4, 3.8, 1)), (0.1, 0.35, s.sampled("choir", (D4, D4 + 4, D4 + 7), 1.8, 1.5)),
               *[(0.35 + i * 0.12, 0.4, s.sampled("harp", D4 + d, 1.2, 0.8)) for i, d in enumerate([0, 4, 7, 12, 16, 19])],
               (0.3, 0.4, s.conch(D4, 2.2, 0.8)))


# ---------------------------------------------------------------- world
@sfx("mango", 0.40)
def mango(k):                                    # the game raises it step by step
    return mix(0.75, (0, 0.8, s.bar("glock", D5, 1)), (0, 0.7, s.sampled("harp", D5, 0.5)), (0.06, 0.45, s.bar("glock", D6, 1)),
               (0, 0.25, glide(500, 900, 0.05, 30)))


sfx("mango-all", 0.5)(lambda k: mix(1.7, *[(i * 0.075, 0.5, x) for i, d in enumerate([0, 4, 7, 11, 12, 16, 19, 24])
                                          for x in (s.bar("glock", D5 + d, 1), s.sampled("harp", D4 + d, 0.8))]))


def flame(dur=0.5):
    return whoosh(dur, 220, 900, 0.18) + 0.4 * crunch(dur, 30, 1200, 5000, 6)


sfx("checkpoint", 0.55)(lambda k: mix(3.0, (0, 0.5, flame(0.6)), (0.05, 0.75, s.bell(D5, 2.9, 1)),
                                      *[(0.12 + i * 0.09, 0.35, s.sampled("harp", D4 + d, 1.2, 0.6)) for i, d in enumerate([0, 7, 12, 16])]))
sfx("lamp", 0.26)(lambda k: mix(1.0, (0, 0.7, flame(0.4)), (0.04, 0.5, s.bell(D6, 0.95, 1, small=True))))
sfx("heal", 0.42)(lambda k: mix(1.7, (0, 0.35, s.sampled("choir", (D4, D4 + 7, D5 + 4), 0.6, 0.8)),
                                *[(i * 0.10, 0.4, s.bar("glock", D5 + d, 1)) for i, d in enumerate([0, 4, 7, 11, 12, 16])],
                                (0, 0.10, whoosh(0.9, 900, 5000, 0.6))))


@sfx("splash", 0.55)
def splash(k):
    drops = [(s.rng.uniform(0.12, 0.7), s.rng.uniform(0.08, 0.25), glide(f := s.rng.uniform(500, 1100), f * 1.9, 0.07, 26)) for _ in range(12)]
    return mix(0.95, (0, 0.8, thud(120, 0.2, 1.5, 16)), (0, 1, whoosh(0.7, 2600, 700, 0.12, 0.9)), (0.05, 0.4, crunch(0.7, 120, 900, 6000, 5)), *drops)


sfx("crumble", 0.40)(lambda k: mix(0.6, (0, 1, crunch(0.55, 110, 300, 3500, 3)), (0, 0.3, low(noise(int(0.55 * SR)), 180) * swell(int(0.55 * SR), 0.4))))
sfx("crumble-fall", 0.48)(lambda k: mix(0.8, (0, 0.9, crunch(0.7, 150, 220, 2600, 5)), (0, 0.6, thud(75, 0.3, 0.8, 11)), (0, 0.4, whoosh(0.5, 900, 250, 0.2))))


# ---------------------------------------------------------------- the sky road
@sfx("step-soft", 0.13, 3)
def step_soft(k):                                # a foot in cloud
    return mix(0.22, (0, 1, whoosh(0.18, 700 + 90 * k, 320, 0.25, 0.8)), (0, 0.5, thud(95 + 8 * k, 0.12, 0.5, 26)))


@sfx("thunder", 0.75, 2)
def thunder(k):
    n = int(1.7 * SR)
    roll = low(noise(n), 130) * np.exp(-tt(1.7) * 2.4) * (0.7 + 0.3 * np.sin(s.TAU * (3.1 + k) * tt(1.7)))
    return mix(1.8, (0, 0.9, crunch(0.22, 90, 1200, 8000, 14)), (0, 1.1, thud(52, 0.7, 1.4, 6)), (0.04, 0.8, roll / np.abs(roll).max()))


sfx("zap", 0.26)(lambda k: mix(0.4, (0, 0.6, glide(1900, 520, 0.22, 12)), (0, 0.5, crunch(0.25, 60, 2500, 9000, 10))))
sfx("chomp", 0.7)(lambda k: mix(0.8, (0, 1, thud(82, 0.35, 1.2, 10)), (0.0, 0.9, crunch(0.4, 130, 350, 3800, 7)), (0.2, 0.5, crunch(0.35, 80, 300, 2500, 7))))


@sfx("honk", 0.24, 2)
def honk(k):
    n = int(0.24 * SR)
    p = np.linspace(330 + 30 * k, 285 + 20 * k, n)
    return mix(0.6, (0, 1, voice(p, AAK, 0.06) * swell(n, 0.2)), (0.26, 0.7, voice(p * 1.12, AAK, 0.06) * swell(n, 0.2)))


@sfx("rahu-growl", 0.6)
def rahu_growl(k):
    n = int(1.1 * SR)
    p = 92 + 40 * np.sin(np.pi * np.linspace(0, 1, n)) + 6 * np.sin(s.TAU * 11 * np.linspace(0, 1.1, n))
    return mix(1.2, (0, 1, voice(p, OOK, 0.12) * swell(n, 0.25)), (0, 0.4, voice(p * 0.5, AAK, 0.2) * swell(n, 0.3)))


# ---------------------------------------------------------------- the breathless world
@sfx("wake", 0.5)
def wake(k):                                     # a breath out, and something answers
    bells = [(0.16 + 0.11 * i, 0.5, s.bell(m, 1.6, 0.3, True)) for i, m in enumerate((74, 78, 81))]
    return mix(2.0, (0, 0.8, whoosh(0.5, 500, 1700, 0.4, 0.7)), *bells)


sfx("breathe-in", 0.5)(lambda k: mix(1.1, (0, 1, whoosh(0.95, 380, 2300, 0.75, 0.6)), (0.75, 0.25, s.bell(86, 0.3, 0.2, True))))
sfx("heartbeat", 0.5)(lambda k: mix(0.7, (0, 1, thud(48, 0.3, 0.5, 14)), (0.24, 0.7, thud(44, 0.3, 0.5, 14))))
sfx("wave-roar", 0.6)(lambda k: mix(2.3, (0, 1, whoosh(2.2, 260, 900, 0.45, 0.9)), (0.2, 0.8, crunch(1.8, 260, 500, 5000, 2)), (0, 0.6, thud(46, 1.4, 0.4, 3))))


# ---------------------------------------------------------------- the hall of boons
sfx("clang", 0.42, 2)(lambda k: mix(1.1, (0, 1, s.bell(67 + 3 * k, 1.0, 0.4, True)), (0, 0.6, s.bell(74.4 + 3 * k, 0.7, 0.3, True)), (0, 0.5, crunch(0.08, 40, 2500, 9000, 20))))
sfx("whoomp", 0.5)(lambda k: mix(1.1, (0, 1, thud(62, 0.5, 0.8, 7)), (0, 0.9, whoosh(0.95, 300, 1400, 0.2, 0.9)), (0.05, 0.4, crunch(0.8, 120, 400, 3000, 3))))


@sfx("trumpet", 0.6)
def trumpet(k):                                  # an elephant in a very good mood
    n = int(0.95 * SR)
    t = np.linspace(0, 1, n)
    p = np.interp(t, [0, 0.18, 0.5, 0.8, 1], [280, 520, 610, 560, 380]) + 9 * np.sin(s.TAU * 24 * t * 0.95)
    return mix(1.2, (0, 1, voice(p, AAK, 0.10) * swell(n, 0.15)), (0.02, 0.5, voice(p * 1.5, AAK, 0.12) * swell(n, 0.2)))


# ---------------------------------------------------------------- the hermits' grove
@sfx("pot-break", 0.6, 3)
def pot_break(k):                                # clay, then water, then shards still rolling
    bits = [(s.rng.uniform(0.05, 0.45), s.rng.uniform(0.1, 0.3), s.bell(s.rng.uniform(84, 96), 0.12, 0.2, True)) for _ in range(9)]
    return mix(1.0, (0, 1, crunch(0.3, 110, 500, 5200, 9)), (0, 0.7, thud(190 + 25 * k, 0.12, 0.6, 24)), (0.05, 0.5, whoosh(0.5, 1800, 600, 0.1, 0.9)), *bits)


sfx("mend", 0.45)(lambda k: mix(1.3, (0, 0.6, thud(240, 0.08, 0.3, 40)), (0.13, 0.7, thud(300, 0.08, 0.3, 40)), (0.27, 0.6, s.bell(81, 0.9, 0.3, True)), (0.36, 0.5, s.bell(86, 0.9, 0.25, True))))


@sfx("bleat", 0.4)
def bleat(k):
    n = int(0.75 * SR)
    t = np.linspace(0, 0.75, n)
    p = 330 + 26 * np.sin(s.TAU * 9 * t) - 60 * t
    return mix(0.9, (0, 1, voice(p, AAK, 0.05) * (0.6 + 0.4 * np.sin(s.TAU * 9 * t)) * swell(n, 0.15)))


# ---------------------------------------------------------------- the sun's school
@sfx("chant", 0.42)
def chant(k):                                    # a class reciting one syllable, and a small bell
    n = int(0.5 * SR)
    p = np.full(n, 146.8)
    return mix(1.0, (0, 0.8, voice(p, AAK, 0.02) * swell(n, 0.12)), (0.01, 0.6, voice(p * 1.5, OOK, 0.02) * swell(n, 0.12)), (0, 0.5, s.bell(86, 0.8, 0.3, True)))


# ---------------------------------------------------------------- menus and endings
sfx("ui-move", 0.12)(lambda k: mix(0.3, (0, 1, s.bar("marimba", D5, 1))))
sfx("ui-ok", 0.28)(lambda k: mix(0.8, (0, 0.6, s.bar("marimba", D4 + 7, 1)), (0.07, 0.7, s.bar("marimba", D5, 1)), (0.07, 0.4, s.sampled("harp", D5, 0.5))))
sfx("page", 0.24)(lambda k: mix(0.4, (0, 0.8, whoosh(0.3, 1500, 5200, 0.35, 0.8)), (0, 0.4, crunch(0.25, 40, 2500, 8000, 9))))


@sfx("win", 0.7)
def win(k):                                      # the Maruti motif, all the way up
    b, parts = 0.17, []
    tune = [(0, 0), (1, 4), (2, 7), (3, 12), (5, 11), (6, 12), (7, 14), (8, 16)]
    parts.append((0, 0.6, s.bansuri([(D5 + d, b * n, g) for d, n, g in
                                     [(0, 1, 0), (4, 1, 0), (7, 1, 0), (12, 2, 0), (11, 1, 0), (12, 1, 0), (14, 1, 0), (16, 7, 1)]], 1)))
    for beat, d in tune:
        parts += [(beat * b, 0.35, s.bar("glock", D5 + d, 1)), (beat * b, 0.35, s.sampled("harp", D4 + d, 0.9))]
    for beat, c in [(0, "D"), (2, "n"), (3, "D"), (5, "n"), (6, "n"), (7, "n"), (8, "D")]:
        parts.append((beat * b, 0.6, s.tabla(c, 74, 1)))
    parts += [(3 * b, 0.35, s.strings((D3, D4, D4 + 4, D4 + 7), 5 * b, 1, 0.05, 2400)),
              (8 * b, 0.45, s.strings((D3, D4, D4 + 7, D5 + 4), 1.5, 1, 0.05, 2600)),
              (8 * b, 0.35, s.bell(D4, 2.4, 1)), (8 * b, 0.5, s.manjira(1)), (8 * b, 0.6, s.dhol("O", 1))]
    return mix(3.9, *parts)


def peak_loudness(x):
    """The loudest twentieth of a second, leaving out what a phone cannot play."""
    win = int(0.05 * SR)
    return 20 * np.log10(np.sqrt(np.convolve(high(x, 200) ** 2, np.ones(win) / win, "same").max()))


def settle(x, target):
    """Bring a sound to its place in the mix; round off the peaks that stand above 0.85."""
    x = x * 10 ** ((target - peak_loudness(x)) / 20)
    over = np.abs(x) > 0.7
    x[over] = np.sign(x[over]) * (0.7 + 0.2 * np.tanh((np.abs(x[over]) - 0.7) / 0.2))
    end = np.flatnonzero(np.abs(x) > 0.0012)[-1] + 1            # no silence to download
    return s.edges(x[:end], 0.0005, min(0.03, end / SR / 4))


def render(name):
    fn, take, level = (*FOLEY[name], SFX[name][2] if name in SFX else 1) if name in FOLEY else SFX[name]
    s.seed(sum(map(ord, name)))
    x = fn(take)
    if name not in ("bee-buzz", "draft"):
        x = high(x, 45)
        x = s.edges(x, 0.001, min(0.05, len(x) / SR / 4))
    x = x / np.abs(x).max() * level if name not in LOUD else settle(x, LOUD[name])
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    if name in LONG:
        wav = OUT / f"{name}.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-c:a", "aac", "-b:a", "96k", str(wav.with_suffix(".m4a"))],
                       check=True, stdin=subprocess.DEVNULL)
        wav.unlink()
    spec = np.abs(np.fft.rfft(x)) ** 2
    centre = (spec * np.fft.rfftfreq(len(x), 1 / SR)).sum() / spec.sum()
    return f"{name:18s}{len(x) / SR:5.2f} s  loudest 50 ms {peak_loudness(x):6.1f} dB  peak {np.abs(x).max():.2f}  centre {centre:5.0f} Hz"


from foley import FOLEY, LOUD  # noqa: E402    recordings replace the drawn-up sounds of the same name


def wanted():
    """Everything the game asks for: a name with takes in FOLEY hides its older self."""
    base = lambda n: n.rsplit("-", 1)[0] if n[-1].isdigit() else n
    real = {base(n) for n in FOLEY}
    return [*FOLEY, *(n for n in SFX if base(n) not in real)]


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(8) as pool:
        for line in pool.map(render, sys.argv[1:] or wanted()):
            print(line)
