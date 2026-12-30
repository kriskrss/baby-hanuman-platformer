"""The quiet, lonely, enormous version of the music: soft piano, bowed strings, choir and
a lot of room, with Hanuman's own voices in front (bansuri, sarangi, tanpura, tabla).

All tunes are original. The Maruti motif, S G P S', still runs through every piece.
make_music.py exports these; Sa is D as everywhere else.
"""
import numpy as np

import synth as s
from make_music import SA, Song, bass, chord, harp, pizz, tab
from synth import SR, TAU, band, high, hz, low, noise, sampled

s.GM.update({"piano": 0, "celesta": 8, "violin": 40, "viola": 41, "cello": 42, "contrabass": 43,
             "tremolo": 44, "brass": 61, "oboe": 68})


def felt(m, d, v):
    """A piano with cloth between hammer and string."""
    x = sampled("piano", m, d + 1.4, 1.6, 62)
    return low(x, 1500 + 14 * m, 1) * v * 2.1


celesta = lambda m, d, v: low(sampled("celesta", m, 1.2, 1.0, 70), 4200) * v
marim = lambda m, d, v: s.bar("marimba", m, v)
spicc = lambda m, d, v: high(low(sampled("strings", m, 0.09, 0.22, 118), 4200), 110) * v * 1.5


def sarangi(notes, vel=0.4, bright=1.0):
    """A bowed voice: one breath of notes = [(midi, seconds, glide)], sliding between them."""
    total = sum(d for _, d, _ in notes)
    ctl, n = 500, int((total + 0.35) * SR)
    m = int((total + 0.35) * ctl) + 2
    pitch, amp, vib, pos, prev = np.zeros(m), np.ones(m), np.zeros(m), 0.0, None
    for midi, d, glide in notes:
        i, k = int(pos * ctl), np.arange(m - int(pos * ctl)) / ctl
        seg = np.full(m - i, float(midi))
        if prev is not None:
            seg += (prev - midi) * np.exp(-(k / (0.13 if glide else 0.045)) ** 1.6)
            amp[i:] *= 1 - 0.22 * np.exp(-k / 0.06)
        pitch[i:] = seg
        j = min(m, i + int(d * ctl))
        q = np.arange(j - i) / ctl
        vib[i:j] = np.clip((q - 0.25) / 0.6, 0, 1) if d > 0.45 else 0
        amp[i:j] *= 0.80 + 0.30 * np.sin(np.pi * np.clip(q / d, 0, 1)) ** 0.8
        pos, prev = pos + d, midi
    c = np.arange(m) / ctl
    pitch += 0.20 * vib * np.sin(TAU * 5.3 * c + 0.8 * np.sin(TAU * 0.31 * c)) + 0.02 * np.sin(TAU * 0.9 * c)
    amp *= np.clip(c / 0.16, 0, 1) ** 1.2 * np.clip((total + 0.30 - c) / 0.32, 0, 1) ** 1.3
    t = np.arange(n) / SR
    f, a = hz(np.interp(t, c, pitch)), np.interp(t, c, amp)
    out = np.zeros(n)
    for det, g in ((0.9985, 0.6), (1.0, 1.0), (1.0017, 0.5)):          # a bow never sits quite still
        ph = TAU * np.cumsum(f * det) / SR + 0.05 * low(noise(n), 400)
        for k in range(1, 19):
            if f.max() * k > 9000:
                break
            out += g * np.sin(k * ph + k * k * 0.7) / k ** 1.05 * a ** (1 + 0.05 * k)
    body = 0.45 * low(out, 700) + 0.9 * band(out, 230, 480, 1) + 0.55 * band(out, 800, 1500, 1) + 0.28 * bright * band(out, 2200, 3600, 1)
    rosin = band(noise(n), 1500, 6000) * a * 0.018
    return (body + rosin) * vel * 0.42


def choir(q, bar, chords, vel=0.16, octave=0, every=1):
    for i, c in enumerate(chords):
        d = every * q.per_bar * q.step
        x = low(sampled("choir", tuple(SA + 12 * octave + n for n in chord(c)), d, 1.6, 84), 2300)
        t = np.arange(len(x)) / SR
        q.add(x * np.clip(t / min(1.4, d * 0.6), 0, 1)[:, None] * vel, q.at(bar + i * every), 0, 1, 0.8)


def roll(q, bar, chords, play, order, vel, octave=0, pan=0.0, send=0.5):
    """Broken chords. order: one digit per step, 3 up are the same notes an octave higher, . rests."""
    for i, c in enumerate(chords):
        n = chord(c)
        for k, o in enumerate(order):
            if o != ".":
                o = int(o)
                q.add(play(SA + 12 * (octave + o // 3) + n[o % 3], q.step * 2, vel * s.rng.uniform(0.78, 1.05) * (1.15 if k == 0 else 1)),
                      q.at(bar + i, k) + q.human(0.009), pan, 1, send)


def low_end(q, bar, chords, vel=0.3, octave=-2, every=1):
    for i, c in enumerate(chords):
        x = low(sampled("contrabass", SA + 12 * octave + chord(c)[0] % 12, every * q.per_bar * q.step, 0.8, 80), 700)
        t = np.arange(len(x)) / SR
        q.add(x * np.clip(t / 0.5, 0, 1)[:, None] * vel, q.at(bar + i * every), 0, 1, 0.2)


def hit(q, bar, step, vel, kind="taiko", m=43):
    q.add(low(sampled(kind, m, 0.6, 1.4, 112), 1800) * vel, q.at(bar, step), 0, 1, 0.55)


def finish(q, room_len, dark, air=1.0):
    """Mix, then let some air in: the soft instruments and the long room are dark together."""
    x = q.render(room_len, dark)
    wrap = np.concatenate([x[-SR:], x])                    # so that the filter settles before the loop starts
    return x + air * (0.9 * high(wrap, 1800, 1) + 1.6 * high(wrap, 4500, 1))[SR:]


# ------------------------------------------------------------------ pieces
def title():
    """Before anyone is awake. One boy, one lamp, and all that sky."""
    q = Song(0.37, 6, 42, 310)
    A = "S2 g1 P3 | S'4 n2 | P3 m1 g2 | R6 | S2 g1 P3 | n4 D2 | P3 g1 m2 | P6"
    B = "S'3 R'1 g'2 | R'4 n2 | S'3 n1 P2 | m6 | g3 m1 P2 | n3 P1 m2 | g3 R1 n,2 | S6"
    ca = ["S g P", "d, S g", "g, P, n,", "n, R m", "S g P", "m, D, S", "g, P, n,", "P, n, R"]
    cb = ["d, S g", "n, R m", "S g P", "m, D, S", "g, P, n,", "n, R m", "P, n, R", "S g P"]
    q.drone(0.055, 6)
    roll(q, 0, ca, felt, "0..1.2", 0.13, -1, -0.15, 0.6)
    q.notes(0, A, felt, 1, 0.24, 0.12, 0.7)
    roll(q, 8, ca, felt, "0.2132", 0.12, -1, -0.15, 0.6)
    q.breath(8, A, sarangi, -1, 0.36, -0.2, 0.7)
    q.notes(8, "-4 P'2 | -6 | -4 g'2 | -6 | -4 P'2 | -6 | -4 n2 | -6", celesta, 1, 0.07, 0.4, 0.9)
    low_end(q, 8, ca, 0.20)
    roll(q, 16, cb + ca, harp, "024532", 0.13, -1, 0.25, 0.6)
    q.pads(16, cb + ca, vel=0.17, attack=1.1, bright=1200, send=0.6)
    low_end(q, 16, cb + ca, 0.27)
    q.breath(16, B, vel=0.34, send=0.65)
    q.breath(24, A, vel=0.28, send=0.65)
    q.breath(24, "P6 | g6 | n,6 | R4 m2 | P6 | D6 | n4 P2 | R6", sarangi, -1, 0.30, -0.25, 0.7)
    choir(q, 24, ca, 0.13)
    q.beat(range(24, 32), "g.....", tab, 0.13, 0, 0.6)
    roll(q, 32, cb, felt, "0..1.2", 0.13, -1, -0.15, 0.6)
    q.notes(32, B, felt, 1, 0.22, 0.12, 0.7)
    choir(q, 38, ["P, n, R", "S G P"], 0.08)
    roll(q, 40, ["S G P", "S G P"], harp, "012345", 0.10, 0, 0.2, 0.8)          # the light comes up
    q.notes(40, "S'3 G'3 | P'6", celesta, 0, 0.09, 0.3, 0.9)
    for b in (0, 16, 40):
        q.add(s.bell(62, 6, 0.09), q.at(b), 0.2, 1, 0.8)
    return finish(q, 4.6, 2600), -20


def leap():
    """The First Leap: green, overgrown, older than he is, and he runs through it."""
    q = Song(0.205, 6, 64, 311)
    A = "S1 G1 P1 S'3 | N3 D2 P1 | G2 M1 P3 | R5 -1 | S1 G1 P1 S'3 | R'3 N2 D1 | P2 M1 G2 R1 | S5 -1"
    B = "G'3 R'2 N1 | S'3 D2 P1 | M3 P2 D1 | P5 -1 | G'3 R'2 S'1 | N3 P2 G1 | R2 G1 P2 N1 | S'5 -1"
    ca = ["S G P", "D, S G", "G, P, N,", "P, N, R", "S G P", "R M D", "P, N, R", "S G P"]
    cb = ["D, S G", "S G P", "R M D", "P, N, R", "D, S G", "G, P, N,", "P, N, R", "S G P"]
    form = ca + ca + cb + ca + cb + cb + ca + ca
    for i in range(0, 64, 8):
        soft = i in (32,)
        roll(q, i, form[i:i + 8], harp, "024315", 0.15 if not soft else 0.11, -1, 0.3, 0.45)
        if not soft:
            roll(q, i, form[i:i + 8], marim, "0.1.2." if i % 16 else "0..2.1", 0.10, 0, -0.35, 0.35)
        if i >= 8 and not soft:
            roll(q, i, form[i:i + 8], pizz, "0..0..", 0.26, -1, -0.1, 0.3)
            q.beat(range(i, i + 8), "g..t.k" if i < 40 else "g.kt.n", tab, 0.17, 0.12, 0.35)
        if i >= 16:
            q.pads(i, form[i:i + 8], vel=0.13 if i < 40 else 0.18, attack=0.6, bright=1500, send=0.5)
            low_end(q, i, form[i:i + 8], 0.24)
    q.notes(0, A, felt, 0, 0.20, 0.1, 0.55)
    q.breath(8, A, vel=0.36, send=0.45)
    q.breath(16, B, vel=0.36, send=0.45)
    q.breath(24, A, sarangi, 0, 0.36, -0.2, 0.55)
    q.notes(24, "-3 P'3 | -6 | -3 N3 | -6 | -3 P'3 | -6 | -3 R'3 | -6", celesta, 0, 0.09, 0.4, 0.7)
    q.breath(32, B, sarangi, -1, 0.40, -0.1, 0.7)                             # a clearing: only strings and light
    choir(q, 32, cb, 0.13)
    q.breath(40, B, vel=0.38, send=0.45)
    q.breath(40, "D6 | P6 | M6 | R3 P3 | S'6 | N6 | P6 | G6", sarangi, -1, 0.34, -0.3, 0.55)
    q.breath(48, A, vel=0.36, send=0.45)
    q.breath(48, A, sarangi, -1, 0.30, -0.3, 0.55)
    choir(q, 48, ca, 0.10)
    q.notes(56, A, felt, 0, 0.18, 0.1, 0.55)
    for b in (16, 40, 48):
        hit(q, b, 0, 0.22)
        q.add(s.manjira(0.10), q.at(b), 0.3, 1, 0.7)
    return finish(q, 3.4, 3200), -20


def temple():
    """The Sunken Temple: water, stone, and a prayer nobody has said for a long time."""
    q = Song(0.52, 4, 40, 312)
    A = "S3 r1 | G4 | m2 G1 r~1 | S4 | P3 d1 | N2 d~2 | P2 m1 G1 | r4"
    B = "S'3 N1 | d2 P2 | m1 G1 m1 P1 | d~4 | P2 m1 G1 | m2 G1 r~1 | S2 N,1 r1 | S4"
    ca = ["S G P", "S G P", "m, d, S", "S G P", "S G P", "G, P, N,", "m, d, S", "r, m, d,"]
    cb = ["S G P", "m, d, S", "m, d, S", "r, m, d,", "S G P", "m, d, S", "P, N, r", "S G P"]
    q.drone(0.075, 4, -1)
    drip = "-1 S''1 -2 | -2 P'1 -1 | -3 d'1 | -4 | -1 G'1 -2 | -3 N1 | -2 S''1 -1 | -4"
    for i in (0, 8, 24, 32):
        q.notes(i, drip, felt, 0, 0.13, 0.35 if i % 16 else -0.35, 1.0)
    for i, c in ((0, ca), (8, ca), (16, cb), (24, ca), (32, cb)):
        if i:
            low_end(q, i, c, 0.25)
        choir(q, i, c, 0.10 if i in (0, 32) else 0.15, -1 if i == 0 else 0)
    q.breath(8, A, sarangi, -1, 0.42, -0.1, 0.8)
    roll(q, 16, cb, harp, "0213", 0.13, -1, 0.25, 0.7)
    q.pads(16, cb, vel=0.15, attack=1.4, bright=1000, send=0.7)
    q.breath(16, B, vel=0.33, send=0.8)
    q.pads(24, ca, vel=0.16, attack=1.4, bright=1100, send=0.7)
    q.breath(24, A, sarangi, 0, 0.32, 0.15, 0.8)
    q.breath(24, "S4 | P,4 | d,4 | G,2 S2 | S4 | N,4 | d,4 | r4", sarangi, -1, 0.30, -0.3, 0.8)
    q.notes(32, B, felt, 0, 0.20, 0.0, 0.8)
    for b in (0, 8, 16, 24, 32):
        q.add(s.bell(50, 8, 0.13), q.at(b), -0.1, 1, 0.8)
    for b in range(16, 32, 2):
        hit(q, b, 0, 0.11)
    return finish(q, 5.5, 2200), -21


def boss():
    """Something very large has noticed him."""
    q = Song(0.122, 12, 56, 313)
    A = "S6 g3 P3 | S'9 N3 | d6 P3 m3 | P12 | S'6 r'~3 S'3 | d9 P3 | m3 g3 r3 g3 | R12"
    B = "g'6 R'3 S'3 | N12 | S'6 d3 P3 | m12 | P6 d3 N3 | S'9 r'~3 | S'6 N3 d3 | N12"
    ca = ["S g P", "S g P", "d, S g", "P, N, R", "S g P", "r m d", "m, d, S", "P, N, R"]
    cb = ["S g P", "P, N, R", "d, S g", "m, d, S", "P, N, R", "r m d", "d, S g", "P, N, R"]
    form = ca + ca + cb + ca + cb + ca + ca
    bow = lambda i, v, o=-1: roll(q, i, form[i:i + 8], spicc, "001020010210", v, o, -0.2 if o < 0 else 0.3, 0.3)
    for i in range(0, 56, 8):
        quiet = i == 32
        bow(i, 0.13 if quiet else 0.24)
        if i in (24, 48):
            bow(i, 0.13, 0)
        if not quiet:
            low_end(q, i, form[i:i + 8], 0.42)
            roll(q, i, form[i:i + 8], lambda m, d, v: low(sampled("cello", m, 0.12, 0.25, 118), 1800) * v, "0..0..0..0.0", 0.26, -2, 0, 0.25)
            for b in range(i, i + 8):
                for st, v in ((0, .50), (3, .20), (6, .34), (9, .20), (10, .22)):
                    if i or st in (0, 6):
                        hit(q, b, st, v * (0.62 if i < 16 else 0.8))
                if i >= 8:
                    for st, c in ((2, "x"), (5, "x"), (8, "O"), (11, "x")):
                        q.add(s.dhol(c, 0.16), q.at(b, st) + q.human(0.004), 0.25, 1, 0.3)
        else:
            for b in range(i, i + 8):
                hit(q, b, 0, 0.24, "timpani", 38)
                hit(q, b, 2, 0.13, "timpani", 38)
    horns = lambda i, text, v: q.notes(i, text, lambda m, d, vv: low(sampled("horn", m, d, 0.6, 112), 1700) * vv, -1, v, 0.1, 0.5)
    high_s = lambda i, text, v: q.notes(i, text, lambda m, d, vv: low(sampled("strings", (m, m + 12), d, 0.4, 112), 4800) * vv, 0, v, -0.1, 0.45)
    horns(8, A, 0.30)
    q.breath(16, B, sarangi, 0, 0.55, 0.1, 0.45)
    choir(q, 16, cb, 0.20)
    high_s(24, A, 0.24); horns(24, A, 0.26); choir(q, 24, ca, 0.22)
    q.breath(32, B, vel=0.44, send=0.75)                                      # the eye of it: he is still just a boy
    choir(q, 32, cb, 0.22)
    roll(q, 32, cb, felt, "0..1..2..1..", 0.16, -1, 0, 0.6)
    q.breath(40, "S'6 g'3 P'3 | S''9 P'3 | S''6 P'3 g'3 | R'12 | S'6 g'3 P'3 | d'9 P'3 | m'3 g'3 r'3 g'3 | R'12", vel=0.34, send=0.4)
    horns(40, A, 0.30); choir(q, 40, ca, 0.20)
    high_s(48, A, 0.26); horns(48, A, 0.30); choir(q, 48, ca, 0.24)
    q.breath(48, A, sarangi, 0, 0.42, 0.2, 0.4)
    for b in (0, 8, 16, 24, 40, 48):
        hit(q, b, 0, 0.65)
        q.add(s.bell(50, 6, 0.24), q.at(b), 0, 1, 0.6)
    return finish(q, 3.0, 3400), -18


PIECES = {f.__name__: f for f in (title, leap, temple, boss)}
