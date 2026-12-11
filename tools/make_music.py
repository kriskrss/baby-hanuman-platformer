#!/usr/bin/env python3
"""Compose and render the original looping theme for Baby Hanuman.

Original composition, procedurally synthesized with numpy (no samples):
sparse melancholic piano + string pad (the quiet, wistful mood), with an
Indian twist -- tanpura drone, bansuri-style flute melody in a
Hamsadhwani-flavoured pentatonic (Sa Re Ga Pa Ni), sitar-like
Karplus-Strong plucks, tabla-style percussion -- and a playful 6/8 bounce
for a baby hero. 24 bars, rendered so reverb tails fold back into the
start: the loop is seamless.

Output: assets/audio/theme.ogg (via a temporary wav + ffmpeg).
"""
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 44100
ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)

EIGHTH = 0.34                 # seconds per eighth note (6/8 bounce)
BAR = EIGHTH * 6
BARS = 24
TOTAL = BAR * BARS            # ~49 s loop
rng = np.random.default_rng(7)

mix = np.zeros((int((TOTAL + 4) * SR), 2), dtype=np.float64)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    n = min(len(sig), len(mix) - i)
    if n <= 0:
        return
    left = np.cos((pan + 1) * np.pi / 4)
    right = np.sin((pan + 1) * np.pi / 4)
    mix[i:i + n, 0] += sig[:n] * gain * left
    mix[i:i + n, 1] += sig[:n] * gain * right


def env(n, attack, decay_curve=3.0):
    t = np.arange(n) / SR
    e = np.exp(-decay_curve * t / max(n / SR, 1e-6))
    a = min(int(attack * SR), n)
    if a > 0:
        e[:a] *= np.linspace(0, 1, a) ** 2
    return e


# ---------------------------------------------------------------- instruments
def piano(freq, dur=2.2, vel=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for k, amp in [(1, 1.0), (2, 0.45), (3, 0.22), (4, 0.10), (5, 0.05)]:
        sig += amp * np.sin(2 * np.pi * freq * k * t + 0.001 * k) \
            * np.exp(-t * (1.6 + 0.9 * k))
    sig += 0.15 * np.sin(2 * np.pi * freq * 1.001 * t) * np.exp(-t * 2.2)
    return sig * vel * 0.5


def pad(freqs, dur, vel=0.16):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for f in freqs:
        for det in (-4, 0, 4):  # cents of detune
            fd = f * 2 ** (det / 1200)
            sig += np.sin(2 * np.pi * fd * t) + 0.35 * np.sin(4 * np.pi * fd * t) \
                + 0.12 * np.sin(6 * np.pi * fd * t)
    sig /= max(len(freqs), 1)
    a = int(0.7 * SR)
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a) ** 2
    e[-a:] *= np.linspace(1, 0, a) ** 2
    # slow breathing
    e *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * t)
    return sig * e * vel


def flute(freq, dur, vel=0.42, glide_from=None):
    """Bansuri-ish: soft sine + breath, delayed vibrato, optional glide (meend)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    if glide_from:
        f = glide_from + (freq - glide_from) * (1 - np.exp(-t / 0.09))
    else:
        f = np.full(n, freq)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.18) / 0.3, 0, 1)
    phase = 2 * np.pi * np.cumsum(f * vib) / SR
    sig = np.sin(phase) + 0.18 * np.sin(2 * phase) + 0.05 * np.sin(3 * phase)
    breath = rng.standard_normal(n)
    breath = np.convolve(breath, np.ones(24) / 24, mode="same") * 0.10
    sig += breath * np.clip(t / 0.05, 0, 1)
    a = int(0.045 * SR)
    r = int(min(0.14, dur * 0.4) * SR)
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)
    if r > 0:
        e[-r:] *= np.linspace(1, 0, r)
    return sig * e * vel


def pluck(freq, dur=1.4, vel=0.4, bright=0.996):
    """Karplus-Strong sitar/tanpura-ish pluck."""
    n = int(dur * SR)
    period = max(int(SR / freq), 2)
    buf = rng.standard_normal(period)
    # soften the excitation a touch
    buf = np.convolve(np.concatenate([buf, buf[:8]]), np.ones(4) / 4, mode="valid")[:period]
    out = np.zeros(n)
    idx = 0
    for i in range(n):
        cur = buf[idx]
        nxt = buf[(idx + 1) % period]
        out[i] = cur
        buf[idx] = bright * 0.5 * (cur + nxt)
        idx = (idx + 1) % period
    return out * vel


def tabla_low(vel=0.7):
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    f = 165 * np.exp(-t * 7) + 82
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    sig += 0.25 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 22)
    click = rng.standard_normal(n) * np.exp(-t * 160) * 0.25
    return (sig + click) * vel


def tabla_high(vel=0.35):
    n = int(0.20 * SR)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * 660 * t) * np.exp(-t * 30)
    sig += 0.6 * np.sin(2 * np.pi * 990 * t) * np.exp(-t * 38)
    sig += rng.standard_normal(n) * np.exp(-t * 90) * 0.18
    return sig * vel


def shaker(vel=0.10):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    hp = np.diff(np.concatenate([[0], noise]))  # crude highpass
    return hp * np.exp(-t * 55) * vel


def bell(freq=1174.7, dur=2.6, vel=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for ratio, amp, dec in [(1, 1, 1.4), (2.02, 0.55, 2.2), (2.74, 0.32, 3.0),
                            (3.76, 0.18, 4.2), (5.4, 0.08, 6.0)]:
        sig += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t * dec)
    return sig * vel


def bird(vel=0.05):
    dur = rng.uniform(0.16, 0.3)
    n = int(dur * SR)
    t = np.arange(n) / SR
    f0 = rng.uniform(2600, 3400)
    f = f0 * (1 + 0.25 * np.sin(2 * np.pi * rng.uniform(9, 15) * t))
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return sig * np.sin(np.pi * t / dur) ** 2 * vel


# ---------------------------------------------------------------- composition
# Chords per bar (midi): D major world, Hamsadhwani colour (D E F# A C#)
CHORDS = {
    "D":  [50, 57, 62, 66],   # D3 A3 D4 F#4
    "Bm": [47, 54, 59, 62],   # B2 F#3 B3 D4
    "G":  [43, 50, 55, 59],   # G2 D3 G3 B3
    "A":  [45, 52, 57, 61],   # A2 E3 A3 C#4
}
PROG = ["D", "D", "Bm", "Bm", "G", "G", "A", "A",
        "D", "D", "Bm", "Bm", "G", "A", "D", "D",
        "Bm", "G", "D", "A", "G", "G", "A", "A"]
assert len(PROG) == BARS

# Bansuri melody: (bar, eighth, midi, length in eighths, glide_from_midi|None)
# Sparse and wistful first, then a bouncier answering phrase. Original tune.
MELODY = [
    (0, 0, 74, 3, None), (0, 3, 71, 2, 74), (0, 5, 69, 1, None),      # D5 C#5 A4
    (1, 0, 66, 4, 69), (1, 4, 64, 2, None),                            # F#4 E4
    (2, 0, 66, 3, None), (2, 3, 69, 3, 66),                            # F#4 A4
    (3, 0, 71, 4, 69), (3, 4, 69, 2, None),                            # C#5 A4
    (4, 0, 74, 3, None), (4, 3, 71, 1, None), (4, 4, 69, 2, None),
    (5, 0, 66, 6, 69),                                                 # long F#4
    (6, 0, 69, 2, None), (6, 2, 71, 2, None), (6, 4, 73, 2, None),    # A C# E5
    (7, 0, 74, 5, 73), (7, 5, 71, 1, None),
    # second statement, a little braver / more playful
    (8, 0, 74, 2, None), (8, 2, 76, 1, None), (8, 3, 74, 1, None), (8, 4, 71, 2, None),
    (9, 0, 69, 2, None), (9, 2, 66, 2, None), (9, 4, 64, 2, None),
    (10, 0, 66, 2, None), (10, 2, 69, 1, None), (10, 3, 71, 1, None), (10, 4, 69, 2, None),
    (11, 0, 66, 6, 69),
    (12, 0, 71, 2, None), (12, 2, 74, 2, None), (12, 4, 76, 2, None),
    (13, 0, 73, 3, 76), (13, 3, 71, 3, None),
    (14, 0, 74, 4, None), (14, 4, 69, 2, None),
    (15, 0, 66, 6, 69),
    # bridge: sitar leads (below), flute answers in short hops
    (18, 3, 74, 1, None), (18, 4, 71, 2, None),
    (19, 0, 73, 3, None), (19, 3, 71, 1, None), (19, 4, 69, 2, None),
    (20, 0, 71, 3, None), (20, 3, 74, 3, 71),
    (21, 0, 76, 2, None), (21, 2, 74, 2, None), (21, 4, 71, 2, None),
    (22, 0, 69, 2, None), (22, 2, 71, 2, None), (22, 4, 73, 2, None),
    (23, 0, 74, 6, 73),  # resolves into the loop's opening D
]

# Sitar answers in the bridge (bars 16-19) + sparkle arpeggios later
SITAR = []
for bar, notes in [(16, [62, 66, 69, 74, 71, 69]), (17, [71, 69, 66, 64, 66, 69]),
                   (18, [74, 71, 69, 66, 69, 71]), (19, [69, 73, 76, 73, 71, 69])]:
    for i, m in enumerate(notes):
        SITAR.append((bar, i, m))
for bar in (20, 21):
    for i, m in enumerate([74, 71, 69, 71, 74, 76]):
        SITAR.append((bar, i, m))


def build():
    # Tanpura drone: Sa Pa Sa' Sa pattern, gentle, whole loop
    drone = [50, 57, 62, 50]  # D3 A3 D4 D3
    step = 0
    t = 0.0
    while t < TOTAL:
        add(pluck(midi(drone[step % 4]), dur=1.6, vel=0.055, bright=0.997),
            t, pan=-0.25)
        step += 1
        t += EIGHTH * 2

    for bar in range(BARS):
        bt = bar * BAR
        chord = CHORDS[PROG[bar]]
        # String pad
        add(pad([midi(m) for m in chord[1:]], BAR + 0.4,
                vel=0.065 if bar < 8 else 0.075), bt, pan=0.0)
        # Sparse piano arpeggio: root, fifth, top, third -- lots of air
        arp = [(0, chord[0] + 12, 0.42), (2, chord[1] + 12, 0.30),
               (3, chord[3] + 12, 0.34), (5, chord[2] + 12, 0.26)]
        if bar >= 8:
            arp.append((4, chord[1] + 24, 0.16))
        for eighth, m, vel in arp:
            add(piano(midi(m), vel=vel), bt + eighth * EIGHTH,
                pan=0.3 if eighth % 2 else -0.1)
        # Low piano root on bar starts, every other bar (the wistful weight)
        if bar % 2 == 0:
            add(piano(midi(chord[0]), dur=3.0, vel=0.5), bt, pan=-0.15)

        # Tabla: enters bar 4, playful 6/8 pattern, rests for the bridge start
        if 4 <= bar < 16 or bar >= 18:
            pattern = [(0, "low", 0.75), (1, "high", 0.30), (2, "high", 0.42),
                       (3, "low", 0.55), (4, "high", 0.30), (5, "high", 0.48)]
            for eighth, kind, vel in pattern:
                sig = tabla_low(vel) if kind == "low" else tabla_high(vel)
                add(sig, bt + eighth * EIGHTH, pan=0.18)
            for eighth in range(6):
                if eighth % 2 == 1:
                    add(shaker(0.07), bt + eighth * EIGHTH, pan=-0.35)

    # Temple bell at the top and halfway
    add(bell(midi(74), vel=0.20), 0.0, pan=0.1)
    add(bell(midi(69), vel=0.12), 12 * BAR, pan=-0.1)

    # Bansuri melody
    for bar, eighth, m, length, glide in MELODY:
        add(flute(midi(m), length * EIGHTH + 0.12,
                  glide_from=midi(glide) if glide else None),
            bar * BAR + eighth * EIGHTH, pan=0.05)

    # Sitar plucks
    for bar, eighth, m in SITAR:
        add(pluck(midi(m), dur=1.1, vel=0.30), bar * BAR + eighth * EIGHTH, pan=-0.3)

    # A few distant birds, dawn jungle
    for _ in range(14):
        add(bird(), rng.uniform(1, TOTAL - 2), pan=rng.uniform(-0.8, 0.8))

    # Simple hall reverb via generated stereo impulse response
    ir_len = int(1.9 * SR)
    t = np.arange(ir_len) / SR
    wet = np.zeros_like(mix)
    for ch in range(2):
        ir = rng.standard_normal(ir_len) * np.exp(-t * 3.4)
        ir[:int(0.012 * SR)] = 0
        nfft = 1 << int(np.ceil(np.log2(len(mix) + ir_len)))
        conv = np.fft.irfft(np.fft.rfft(mix[:, ch], nfft) *
                            np.fft.rfft(ir, nfft), nfft)[:len(mix)]
        wet[:, ch] = conv / (np.max(np.abs(conv)) + 1e-9)
    out = mix + wet * 0.38

    # Fold the tail past the loop point back into the start: seamless loop
    loop_len = int(TOTAL * SR)
    loop = out[:loop_len].copy()
    tail = out[loop_len:]
    loop[:len(tail)] += tail

    # Gentle master: soft clip then normalize to -1 dB peak
    loop = np.tanh(loop * 0.75)
    peak = np.max(np.abs(loop))
    loop *= (10 ** (-1 / 20)) / peak
    return (loop * 32767).astype(np.int16)


def main():
    pcm = build()
    wav_path = OUT_DIR / "theme.wav"
    with wave.open(str(wav_path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    ogg_path = OUT_DIR / "theme.ogg"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav_path),
                    "-c:a", "libvorbis", "-q:a", "5", str(ogg_path)], check=True)
    # AAC twin for older iPhone Safari, which cannot play Ogg Vorbis.
    m4a_path = OUT_DIR / "theme.m4a"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav_path),
                    "-c:a", "aac", "-b:a", "160k",
                    "-movflags", "+faststart", str(m4a_path)], check=True)
    wav_path.unlink()
    print(f"theme.ogg + theme.m4a: {TOTAL:.1f}s loop, "
          f"{ogg_path.stat().st_size // 1024} KiB / "
          f"{m4a_path.stat().st_size // 1024} KiB")


if __name__ == "__main__":
    main()
