"""Instruments and mixing shared by make_music.py and make_sfx.py.

Strings, sitar, santoor, harp and mallets are recorded samples from the MIT
licensed MuseScore General soundfont (see docs/CREDITS.md for where to get it).
The bansuri, tanpura, tabla and small percussion are modelled here in numpy.
Each instrument returns a mono (n,) or stereo (n, 2) float array at SR.
"""
import ctypes.util
import re
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng(1)


def seed(n):
    global rng
    rng = np.random.default_rng(n)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def noise(n):
    return rng.standard_normal(n)


def filt(x, kind, freq, order=2):
    return sosfilt(butter(order, np.clip(freq, 20, SR * 0.45), kind, fs=SR, output="sos"), x, axis=0)


def low(x, f, order=2): return filt(x, "low", f, order)
def high(x, f, order=2): return filt(x, "high", f, order)
def band(x, a, b, order=2): return filt(x, "band", np.array([a, b]), order)


def edges(x, a=0.002, r=0.01):
    """Short fades so nothing clicks."""
    x = x.copy()
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    ramp = lambda n: 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n)
    e = np.ones(len(x))
    e[:na] *= ramp(na)
    e[-nr:] *= ramp(nr)[::-1]
    return x * (e if x.ndim == 1 else e[:, None])


# ----------------------------------------------------------------- sampled
FONT = Path(__file__).resolve().parent / "soundfonts" / "MuseScore_General.sf3"
GM = {"sitar": 104, "santoor": 15, "pizz": 45, "harp": 46, "bass": 32, "marimba": 12,
      "kalimba": 108, "glock": 9, "strings": 48, "slow strings": 49, "shehnai": 111,
      "taiko": 116, "flute": 73, "bell": 14, "timpani": 47, "choir": 52, "horn": 60}


@lru_cache(None)
def _player():
    find = ctypes.util.find_library          # Homebrew is off the default search path
    ctypes.util.find_library = lambda n: find(n) or next(
        (str(f) for f in Path("/opt/homebrew/lib").glob("libfluidsynth*.dylib") if "fluidsynth" in n), None)
    import fluidsynth
    fs = fluidsynth.Synth(gain=0.6, samplerate=float(SR))
    for unit in ("reverb", "chorus"):
        fs.setting(f"synth.{unit}.active", 0)
    font = fs.sfload(str(FONT))
    if font < 0:
        raise SystemExit(f"Put MuseScore_General.sf3 in {FONT.parent} first (see docs/CREDITS.md)")
    return fs, font


@lru_cache(None)
def _raw(name, midis, hold, ring, hard):
    fs, font = _player()
    fs.program_select(0, font, 0, GM[name])
    for m in midis:
        fs.noteon(0, int(m), hard)
    a = fs.get_samples(int(hold * SR))
    for m in midis:
        fs.noteoff(0, int(m))
    b = fs.get_samples(int(ring * SR))
    fs.cc(0, 120, 0)
    fs.get_samples(2048)
    return np.concatenate([a, b]).reshape(-1, 2) / 32768.0


@lru_cache(None)
def _level(name):
    return np.abs(_raw(name, (67,), 0.8, 0.1, 96)).max()


def sampled(name, midi, hold, ring=0.5, hard=96):
    """A recorded note, levelled so instruments start out equally loud."""
    midis = tuple(midi) if isinstance(midi, (list, tuple)) else (midi,)
    return edges(_raw(name, midis, round(hold, 3), ring, hard), 0.0005, 0.05) / _level(name)


# ------------------------------------------------------------------ sargam
DEG = dict(zip("SrRgGmMPdDnN", range(12)))
TOKEN = re.compile(r"([SrRgGmMPdDnN-])('*|,*)(~?)(\d+(?:\.\d+)?)")


def parse(text):
    """"S1 G1 ~... " -> [(semitones or None, length, glide)]. ' is up an octave,
    , is down, ~ slides in from the note before, - is a rest."""
    out = []
    for word in text.replace("|", " ").split():
        m = TOKEN.fullmatch(word)
        if not m:
            raise ValueError(f"bad note {word!r}")
        n, octv, glide, length = m.groups()
        semi = None if n == "-" else DEG[n] + 12 * (octv.count("'") - octv.count(","))
        out.append((semi, float(length), bool(glide)))
    return out


def chord(text):
    return [parse(w + "1")[0][0] for w in text.split()]


# ---------------------------------------------------------------- melodic
def bansuri(notes, vel=0.5, airy=1.0):
    """One breath: notes = [(midi, seconds, glide)], played legato."""
    total = sum(d for _, d, _ in notes)
    n = int((total + 0.12) * SR)
    ctl = 500                                   # control rate
    m = int((total + 0.12) * ctl) + 2
    pitch, amp, vib = np.zeros(m), np.ones(m), np.zeros(m)
    pos, prev = 0.0, None
    for midi, d, glide in notes:
        i, j = int(pos * ctl), min(m, int((pos + d) * ctl) + 1)
        seg = np.full(m - i, float(midi))
        k = np.arange(m - i) / ctl
        if prev is None:
            seg -= 0.7 * np.exp(-k / 0.022)     # breath finds the note
        else:
            seg += (prev - midi) * np.exp(-(k / (0.085 if glide else 0.014)) ** 1.5)
            amp[i:] *= 1 - (0.12 if glide else 0.42) * np.exp(-k / 0.028)[:m - i]
        pitch[i:] = seg
        if d > 0.38:
            q = np.arange(j - i) / ctl
            vib[i:j] = np.clip((q - 0.22) / 0.35, 0, 1)
            amp[i:j] *= 0.88 + 0.16 * np.sin(np.pi * np.clip(q / d, 0, 1))
        pos += d
        prev = midi
    c = np.arange(m) / ctl
    wob = np.sin(TAU * 5.1 * c + 0.6 * np.sin(TAU * 0.4 * c))
    pitch += 0.17 * vib * wob
    amp *= 1 + 0.10 * vib * wob
    amp *= np.clip(c / 0.045, 0, 1) ** 1.3 * np.clip((total + 0.09 - c) / 0.10, 0, 1)
    t = np.arange(n) / SR
    f = hz(np.interp(t, c, pitch))
    a = np.interp(t, c, amp)
    ph = TAU * np.cumsum(f) / SR + 0.035 * low(noise(n), 900)
    sig = np.sin(ph) + 0.30 * a * np.sin(2 * ph + 0.4) + 0.13 * a ** 2 * np.sin(3 * ph) + 0.035 * np.sin(4 * ph)
    air = band(noise(n), 1400, 6500) * 0.055 + band(noise(n), 400, 1500) * 0.045
    chiff = band(noise(n), 900, 4000) * np.exp(-t / 0.03) * 0.16
    return (sig * a + airy * (air * a + chiff)) * vel * 0.6


@lru_cache(None)
def _string(midi, dur, kind, r):
    """Plucked string by harmonics. On sitar and tanpura a bright band sweeps down
    through the harmonics as the note rings: the buzz of the flat bridge."""
    f, t = hz(midi), tt(dur)
    P = {  # partials, pluck point, tilt, base decay, decay per partial, buzz, sweep time
        "tanpura": (36, 0.27, 1.0, 0.55, 0.045, 5.0, 1.5),
    }[kind]
    K, pos, tilt, d0, dk, buzz, sweep = P
    out = np.zeros(len(t))
    local = np.random.default_rng(int(midi * 10) + r)
    for k in range(1, K + 1):
        fk = f * k * np.sqrt(1 + 0.00006 * k * k)
        if fk > 13000:
            break
        a = abs(np.sin(np.pi * k * pos)) / k ** tilt + 0.02 / k
        e = np.exp(-t * (d0 + dk * k))
        if buzz:
            centre = np.log(3 + 17 * np.exp(-t / sweep))
            e = e * (1 + buzz * np.exp(-((np.log(k) - centre) / 0.33) ** 2)) * 0.6
        out += a * e * np.sin(TAU * fk * t + local.uniform(0, 0.5))
    bend = np.exp(-t / 0.004)
    out += band(local.standard_normal(len(t)), 700, 5000) * bend * (0.25 if kind != "tanpura" else 0.05)
    return edges(out, 0.0015 if kind != "tanpura" else 0.02, 0.05)


def pluck(kind, midi, dur, vel=0.4):
    if kind != "tanpura":
        return sampled(kind, midi, dur, 0.4) * vel * {"sitar": 1.5, "pizz": 1.4, "bass": 1.6, "harp": 1.4}[kind]
    return _string(midi, round(dur, 2), kind, int(rng.integers(3))) * vel


def santoor(midi, dur=1.6, vel=0.3):
    return sampled("santoor", midi, dur, 0.4) * vel * 1.2


def bar(kind, midi, vel=0.3):
    x = sampled(kind, midi, 0.9, 0.5) * vel * 1.2
    return low(x, 5000, 3) if kind == "glock" else x       # the samples have a harsh ping at 7 kHz


def strings(midis, dur, vel=0.2, attack=0.5, bright=1500):
    """A held chord. attack shapes the bow, bright is a tone control in Hz."""
    x = low(sampled("strings" if attack < 0.4 else "slow strings", tuple(midis), dur, 0.7), bright * 2.2)
    t = np.arange(len(x)) / SR
    return x * np.clip(t / attack, 0, 1)[:, None] ** 0.8 * vel


def shehnai(notes, vel=0.3):
    """The reed pipe of weddings and processions, played detached."""
    out, t = np.zeros((int((sum(d for _, d, _ in notes) + 0.4) * SR), 2)), 0.0
    for midi, d, _ in notes:
        x = sampled("shehnai", midi, d * 0.97, 0.2)
        i = int(t * SR)
        x = x[:len(out) - i]
        out[i:i + len(x)] += x
        t += d
    return low(out, 5200) * vel * 0.75


def conch(midi, dur, vel=0.4):
    t = tt(dur)
    f = hz(midi) * (1 - 0.10 * np.exp(-t / 0.09)) * (1 + 0.004 * np.sin(TAU * 4.6 * t) * np.clip(t - 0.4, 0, 1))
    ph = TAU * np.cumsum(f) / SR
    swell = np.clip(t / 0.18, 0, 1) * np.clip((dur - t) / 0.35, 0, 1)
    out = sum(np.sin(k * ph) * swell ** (0.6 + 0.35 * k) / k ** 1.15 for k in range(1, 11))
    return (out + band(noise(len(t)), 300, 1800) * 0.12 * swell) * vel * 0.5


def bell(midi, dur=3.0, vel=0.3, small=False):
    f, t = hz(midi), tt(dur)
    modes = [(0.5, 0.35, 0.8), (1, 1, 1.1), (1.19, 0.4, 1.6), (1.5, 0.28, 1.9), (2, 0.6, 2.2),
             (2.51, 0.25, 3.2), (3.01, 0.22, 4), (4.1, 0.14, 6), (5.4, 0.08, 9)]
    if small:
        modes = [(1, 1, 2.6), (2.01, 0.45, 4), (2.76, 0.35, 5), (4.07, 0.16, 8), (5.4, 0.12, 12)]
    out = sum(a * np.sin(TAU * f * r * t) * (1 + 0.12 * np.sin(TAU * (0.9 + r) * t)) * np.exp(-t * d)
              for r, a, d in modes if f * r < 17000)
    out += band(noise(len(t)), 2000, 8000) * np.exp(-t / 0.004) * 0.15
    return edges(out, 0.001, 0.08) * vel * 0.6


# -------------------------------------------------------------- percussion
def _membrane(f, partials, dur, glide=0.0, glide_t=0.05, click=0.2, click_hz=(1500, 6000)):
    t = tt(dur)
    fr = f * (1 + glide * np.exp(-t / glide_t))
    ph = TAU * np.cumsum(fr) / SR
    out = sum(a * np.sin(k * ph) * np.exp(-t * d) for k, a, d in partials)
    out += band(noise(len(t)), *click_hz) * np.exp(-t / 0.004) * click
    return edges(out, 0.0008, 0.02)


def tabla(stroke, sa=74, vel=0.5):
    """The right-hand drum is loaded so that its overtones line up, and it is tuned
    to Sa; the left-hand drum bends in pitch under the heel of the hand."""
    f = hz(sa) / 2
    right = {
        "n": lambda: _membrane(f, [(1, .25, 9), (2, .9, 8), (3, .8, 10), (4, .3, 15), (5, .15, 22)], .5, click=.35),
        "t": lambda: _membrane(f, [(1, .8, 5), (2, .5, 7), (3, .25, 10)], .7, click=.15),
        "k": lambda: _membrane(f * .9, [(1, .3, 60), (2.3, .3, 70), (3.6, .2, 80)], .12, click=.6, click_hz=(700, 3500)),
    }
    left = {
        "g": lambda: _membrane(82, [(1, 1.2, 6), (2, .25, 10), (3, .08, 16)], .6, .55, .06, .12, (300, 1800)),
        "b": lambda: _membrane(74, [(1, 1.2, 4.2), (2, .2, 9)], .8, -.22, .16, .12, (300, 1800)),
    }
    if stroke == "D":                                     # dha: both hands
        a, b = right["n"](), left["g"]()
        out = np.zeros(max(len(a), len(b)))
        out[:len(a)] += a * .8
        out[:len(b)] += b
        return out * vel
    return (right.get(stroke) or left[stroke])() * vel


def dhol(stroke, vel=0.6):
    if stroke == "O":
        return np.tanh(_membrane(62, [(1, 1.4, 6.5), (1.6, .5, 10), (2.3, .3, 14)], .6, .8, .03, .5, (200, 2500)) * 1.6) * vel
    return _membrane(255, [(1, .7, 20), (1.6, .5, 26), (2.4, .4, 30)], .22, .15, .01, 1.0, (900, 5000)) * vel


def frame(vel=0.5):
    return _membrane(58, [(1, 1.2, 4), (1.6, .35, 7), (2.3, .12, 12)], 1.1, .25, .05, .10, (150, 900)) * vel


def shaker(vel=0.1, dur=0.07):
    t = tt(dur)
    return edges(high(noise(len(t)), 5500) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2 * np.exp(-t * 14), 0.004, 0.01) * vel


def manjira(vel=0.1, closed=False):
    t = tt(0.16 if closed else 1.1)
    out = sum(np.sin(TAU * f * t) * a for f, a in [(2637, 1), (2651, .8), (5430, .5), (7110, .35), (8870, .2)])
    return edges(out * np.exp(-t * (28 if closed else 4.5)), 0.001, 0.03) * vel * 0.4


def ghungroo(vel=0.1, count=9, spread=0.10):
    n = int((spread + 0.12) * SR)
    out = np.zeros(n)
    for _ in range(count):
        t = tt(0.09)
        f = rng.uniform(3800, 7800)
        g = (np.sin(TAU * f * t) + .5 * np.sin(TAU * f * 1.41 * t)) * np.exp(-t * rng.uniform(40, 80))
        i = int(rng.uniform(0, spread) * SR)
        out[i:i + len(g)] += g * rng.uniform(.3, 1)
    return edges(out, 0.001, 0.02) * vel * 0.5


def clap(vel=0.3):
    t, out = tt(0.2), np.zeros(int(0.2 * SR))
    for d, a in [(0, .6), (.011, .7), (.021, 1)]:
        i = int(d * SR)
        out[i:] += (band(noise(len(t)), 800, 3500) * np.exp(-t * 38))[:len(t) - i] * a
    return edges(out, 0.001, 0.02) * vel * 0.6


# ------------------------------------------------------------------ mixing
@lru_cache(None)
def room(length, dark):
    """A stereo reverb tail: early reflections, then noise that darkens as it dies."""
    local = np.random.default_rng(99)
    n = int(length * SR)
    t, ir = np.arange(n) / SR, np.zeros((n, 2))
    for ch in range(2):
        x = local.standard_normal(n)
        body = low(x, dark) * np.exp(-t * 6.9 / length)
        top = high(low(x, dark * 3), dark) * np.exp(-t * 16 / length) * 0.5
        ir[:, ch] = (body + top) * np.clip(t / 0.03, 0, 1)
        for _ in range(9):
            ir[int(local.uniform(0.008, 0.07) * SR), ch] += local.uniform(-1, 1) * 9
    ir = high(ir, 160)
    return ir / np.sqrt((ir ** 2).sum(0).mean())


def pan2(sig, pan):
    if sig.ndim == 2:
        return sig
    a = (pan + 1) * np.pi / 4
    return sig[:, None] * np.array([np.cos(a), np.sin(a)]) * 1.2


class Mix:
    """A loop: anything ringing past the end folds back into the start."""

    def __init__(self, length, tail=7.0):
        self.length = length
        self.n = int(round(length * SR))
        self.dry = np.zeros((self.n + int(tail * SR), 2))
        self.wet = np.zeros_like(self.dry)

    def add(self, sig, t, pan=0.0, gain=1.0, send=0.25):
        s = pan2(sig, pan) * gain
        i = int(max(0, t) * SR)
        s = s[:len(self.dry) - i]
        self.dry[i:i + len(s)] += s
        self.wet[i:i + len(s)] += s * send

    def render(self, room_len=2.2, dark=3200, fold=True):
        wet = fftconvolve(self.wet, room(room_len, dark), axes=0)[:len(self.dry)]
        out = high(self.dry + wet, 32)
        if not fold:
            return out
        loop = out[:self.n].copy()
        rest = out[self.n:]
        while len(rest):
            k = min(len(rest), self.n)
            loop[:k] += rest[:k]
            rest = rest[k:]
        return loop
