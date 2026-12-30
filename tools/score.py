"""The quiet, lonely, enormous version of the music: soft piano, bowed strings, choir and
a lot of room, with Hanuman's own voices in front (bansuri, sarangi, tanpura, tabla).

All tunes are original. The Maruti motif, S G P S', still runs through every piece.
make_music.py exports these; Sa is D as everywhere else. PIECES is at the end.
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


def lake():
    """Lotus Lake: still water in Raga Yaman. Every note leaves a ring."""
    q = Song(0.24, 6, 48, 320)
    A = "S2 G1 P3 | N3 D2 P1 | M3 D2 M1 | R5 -1 | N,2 R1 G3 | P3 M1 G2 | R1 G1 M1 P3 | G5 -1"
    B = "S'3 N2 D1 | P4 G2 | M2 D1 N3 | R'5 -1 | S'2 N1 D2 P1 | N2 P1 G2 -1 | M2 D1 N2 R'1 | S'5 -1"
    ca = ["S G P", "S G P", "R M D", "R M D", "N, R P", "G, N, G", "R M D", "S G P"]
    cb = ["D, S G", "D, S G", "R M D", "P, N, R", "D, S G", "G, N, P", "P, N, R", "S G P"]
    form = ca + ca + cb + ca + cb + ca
    for i in range(0, 48, 8):
        c, still_ = form[i:i + 8], i == 24
        roll(q, i, c, harp, "0.2.4." if i in (0, 24) else "024352", 0.13, -1, 0.3, 0.6)
        if i:
            low_end(q, i, c, 0.2)
        if i >= 16 and not still_:
            q.pads(i, c, vel=0.15, attack=0.9, bright=1300, send=0.6)
            roll(q, i, c, pizz, "0..0..", 0.20, -1, -0.15, 0.35)
            q.beat(range(i, i + 8), "g..t..", tab, 0.13, 0.1, 0.5)
    ring = "-3 P'1 -2 | -6 | -4 M'1 -1 | -6 | -3 G'1 -2 | -6 | -4 D'1 -1 | -6"
    for i in (0, 16, 32):
        q.notes(i, ring, celesta, 0, 0.10, 0.4 - i / 40, 1.0)
    q.notes(0, A, felt, 0, 0.21, 0.1, 0.7)
    q.breath(8, A, vel=0.34, send=0.6)
    q.breath(16, B, sarangi, -1, 0.36, -0.2, 0.65)
    q.breath(24, A, vel=0.28, send=0.8)
    choir(q, 24, ca, 0.12)
    q.breath(32, B, vel=0.36, send=0.55)
    q.breath(32, "D6 | P6 | R6 | N6 | P6 | G6 | R3 P3 | S'6", sarangi, -1, 0.28, -0.3, 0.65)
    q.notes(40, A, felt, 0, 0.19, 0.1, 0.7)
    return finish(q, 4.2, 2900), -20.5


def banyan():
    """The Great Banyan at dusk. Seven steps to the bar, so the climb always leans forward. Raga Durga."""
    q = Song(0.215, 7, 40, 321)
    A = "S1 R1 m1 P2 D2 | P3 m2 R2 | R1 m1 P1 D2 S'2 | D6 -1 | P1 D1 S'1 R'2 S'2 | D2 P1 m4 | R2 m1 P2 m2 | R6 -1"
    B = "S'3 R'2 D2 | S'6 -1 | m'2 R'1 S'2 D2 | S'6 -1 | R'2 S'1 D2 P2 | D2 P1 m2 R2 | m1 P1 D1 S'2 R'2 | S'6 -1"
    ca = ["S P R'", "S P R'", "m, D, m", "m, D, m", "R, P, R", "R, P, R", "P, R P", "P, R P"]
    cb = ["D, m S'", "D, m S'", "m, S D", "m, S D", "R, P D", "P, R P", "m, D, m", "S P R'"]
    form = ca + ca + cb + cb + ca
    q.drone(0.05, 7)
    for i in range(0, 40, 8):
        c, open_ = form[i:i + 8], i == 24
        roll(q, i, c, harp if open_ else marim, "0212.1." if not open_ else "0.2.4..", 0.13, 0 if not open_ else -1, 0.3, 0.45)
        if i:
            low_end(q, i, c, 0.24)
        if i >= 8 and not open_:
            roll(q, i, c, pizz, "0..0.0.", 0.24, -1, -0.15, 0.3)
            q.beat(range(i, i + 8), "g.kt.n.", tab, 0.17, 0.12, 0.4)
        if i >= 16:
            q.pads(i, c, vel=0.16, attack=0.7, bright=1300, send=0.55)
    q.notes(0, A, felt, 0, 0.19, 0.1, 0.6)
    q.breath(8, A, vel=0.35, send=0.5)
    q.breath(16, B, sarangi, -1, 0.40, -0.15, 0.6)
    q.breath(24, B, vel=0.32, send=0.8)                                       # among the highest leaves
    choir(q, 24, cb, 0.15)
    q.notes(24, "-4 S''1 -2 | -7 | -5 D'1 -1 | -7 | -4 R''1 -2 | -7 | -5 S''1 -1 | -7", celesta, 0, 0.07, 0.4, 1.0)
    q.breath(32, A, vel=0.35, send=0.5)
    q.breath(32, A, sarangi, -1, 0.28, -0.3, 0.6)
    for b in (8, 16, 32):
        hit(q, b, 0, 0.18)
    return finish(q, 3.8, 2700), -20


def court():
    """The Elder's Court: a procession in a ruin. Everyone in it is long gone except one."""
    q = Song(0.27, 6, 40, 322)
    A = "S2 G1 P2 S'1 | n4 D1 P1 | m2 P1 D2 n1 | P6 | D2 n1 D2 P1 | m2 G1 m3 | R2 G1 P1 m1 R1 | S5 -1"
    B = "S'3 R'2 S'1 | n3 D1 P2 | R'2 S'1 n1 D2 | P6 | m2 P1 D3 | R'2 S'1 n3 | P1 D1 n1 D1 m1 R1 | S5 -1"
    ca = ["S G P", "n, R m", "m, D, S", "P, R n", "D, m S'", "m, D, S", "P, R n", "S G P"]
    cb = ["n, m R'", "n, R m", "m, D, S", "P, R n", "m, D, m", "n, m R'", "P, R n", "S G P"]
    form = ca + ca + cb + cb + ca
    spin = lambda i, v: roll(q, i, form[i:i + 8], harp, "012121", v, -1, 0.3, 0.45)
    for i in range(0, 40, 8):
        c = form[i:i + 8]
        spin(i, 0.12)
        if i:
            low_end(q, i, c, 0.26)
            roll(q, i, c, pizz, "0.2.2." if i % 16 else "0..2..", 0.22, -1, -0.2, 0.35)
        if i >= 16:
            q.pads(i, c, vel=0.17, attack=0.5, bright=1400, send=0.5)
        if i in (8, 24, 32):
            for b in range(i, i + 8):
                hit(q, b, 0, 0.20)
                hit(q, b, 4, 0.08)
    q.notes(0, A, felt, 0, 0.20, 0.1, 0.6)
    q.breath(8, A, sarangi, 0, 0.36, -0.15, 0.55)
    q.breath(16, B, vel=0.36, send=0.55)
    choir(q, 16, cb, 0.13)
    q.notes(24, B, lambda m, d, v: low(sampled("horn", m, d, 0.6, 96), 1300) * v, -1, 0.24, 0.1, 0.6)
    q.breath(24, B, sarangi, 0, 0.34, -0.2, 0.55)
    choir(q, 24, cb, 0.16)
    q.breath(32, A, vel=0.34, send=0.5)
    q.breath(32, A, sarangi, -1, 0.30, -0.3, 0.55)
    q.notes(32, "-3 P'3 | -6 | -3 D'3 | -6 | -3 S''3 | -6 | -3 R''3 | -6", celesta, 0, 0.08, 0.4, 0.8)
    for b in (0, 16, 32):
        q.add(s.bell(50, 6, 0.12), q.at(b), 0, 1, 0.7)
    return finish(q, 3.8, 2700), -20


def story():
    """While a story is told: his mother's version of the motif, on an old soft piano."""
    q = Song(0.42, 6, 24, 323)
    A = "S1 G1 P1 S'3 | N3 P1 G2 | R1 G1 P1 N3 | P5 -1 | S1 G1 P1 S'3 | R'3 S'1 N2 | P2 G1 R2 G1 | S5 -1"
    B = "G'3 R'2 S'1 | N3 P2 -1 | G'3 R'2 S'1 | R'5 -1 | S'2 N1 G3 | R2 G1 P2 N1 | R3 P,3 | S6"
    ca = ["S G P", "G, P, N,", "P, N, R", "P, N, R", "S G P", "D, S G", "P, N, R", "S G P"]
    cb = ["D, S G", "G, P, N,", "D, S G", "P, N, R", "D, S G", "P, N, R", "P, N, R", "S G P"]
    form = ca + cb + ca
    roll(q, 0, form, felt, "0.1.2.", 0.12, -1, -0.15, 0.6)
    q.notes(0, A, felt, 0, 0.21, 0.1, 0.65)
    q.breath(8, B, vel=0.28, send=0.7)
    low_end(q, 8, form[8:], 0.18)
    q.pads(8, form[8:], vel=0.13, attack=1.2, bright=1100, send=0.6)
    q.breath(16, A, sarangi, -1, 0.30, -0.2, 0.7)
    q.notes(16, "-3 P'3 | -6 | -3 N3 | -6 | -3 P'3 | -6 | -3 R'3 | -6", celesta, 0, 0.07, 0.4, 0.9)
    return finish(q, 4.4, 2500), -21.5


def sky():
    """The Sky Road: Raga Bhupali with nothing underneath it but air."""
    q = Song(0.205, 6, 56, 324)
    A = "S1 G1 P1 S'3 | D2 P1 G3 | P1 D1 S'1 R'3 | S'5 -1 | G'3 R'2 S'1 | D2 S'1 P3 | G1 P1 D1 R2 G1 | S5 -1"
    B = "G'3 P'2 G'1 | R'2 S'1 D3 | S'3 R'2 S'1 | D5 -1 | P1 D1 S'1 R'2 G'1 | R'2 S'1 D3 | P2 D1 S'2 R'1 | S'5 -1"
    ca = ["S G P", "S G P", "D, S G", "D, S G", "R P D", "D, S G", "P, R D", "S G P"]
    cb = ["D, S G", "D, S G", "G, P, D", "G, P, D", "R P D", "P, R D", "D, S G", "P, R D"]
    form = ca + ca + cb + ca + cb + cb + ca
    for i in range(0, 56, 8):
        c, float_ = form[i:i + 8], i == 32
        roll(q, i, c, harp, "024543" if not float_ else "0.2.4.", 0.14, -1, 0.3, 0.5)
        if i >= 8:
            low_end(q, i, c, 0.18)
            q.pads(i, c, octave=0 if i >= 40 else -1, vel=0.12, attack=0.9, bright=1700, send=0.6)
        if i >= 16 and not float_:
            roll(q, i, c, spicc, "0.1.2.", 0.09, 0, -0.3, 0.5)
            q.beat(range(i, i + 8), "g..t.n", tab, 0.15, 0.1, 0.45)
    q.breath(0, A, vel=0.26, send=0.8)
    q.breath(8, A, vel=0.35, send=0.5)
    q.breath(16, B, vel=0.35, send=0.5)
    q.breath(24, A, sarangi, 0, 0.34, -0.2, 0.6)
    q.notes(24, "-3 P'3 | -6 | -3 R''3 | -6 | -3 S''3 | -6 | -3 D'3 | -6", celesta, 0, 0.08, 0.4, 0.8)
    q.breath(32, B, sarangi, -1, 0.36, -0.1, 0.8)
    choir(q, 32, cb, 0.17)
    q.breath(40, B, vel=0.37, send=0.5)
    q.breath(40, "D6 | S'6 | P6 | G6 | R3 P3 | D6 | G3 D3 | R6", sarangi, 0, 0.26, -0.3, 0.6)
    choir(q, 40, cb, 0.12)
    q.breath(48, A, vel=0.33, send=0.6)
    for b in (16, 40):
        q.add(s.manjira(0.10), q.at(b), 0.3, 1, 0.8)
        hit(q, b, 0, 0.2)
    return finish(q, 4.0, 3400), -20


def storm():
    """The monsoon wall. Raga Megh, the raga of rain: low strings running, thunder walking behind."""
    q = Song(0.15, 12, 32, 325)
    A = "S3 R3 m3 P3 | n6 P3 m3 | R3 m3 P3 n3 | S'9 -3 | n3 P3 m3 R3 | m6 R6 | R3 m3 P3 m3 | S9 -3"
    B = "S'6 R'3 m'3 | R'6 n6 | S'3 R'3 n3 P3 | S'9 -3 | m'6 R'3 S'3 | n6 P6 | m3 P3 n3 R'3 | S'9 -3"
    ca = ["S P R'", "n, R m", "R, m, P,", "S P R'", "n, R m", "m, S m", "P, R n", "S P R'"]
    cb = ["S P R'", "n, R m", "P, R n", "S P R'", "m, S m", "n, R m", "P, R n", "S P R'"]
    form = ca + ca + cb + cb
    for i in range(0, 32, 8):
        c, eye = form[i:i + 8], i == 16
        roll(q, i, c, spicc, "001020010210" if not eye else "0..1..2..1..", 0.19 if not eye else 0.10, -1, -0.2, 0.35)
        low_end(q, i, c, 0.34)
        if i:
            q.pads(i, c, vel=0.16, attack=0.6, bright=1300, send=0.5)
        for b in range(i, i + 8):
            for st, v in ((0, .30), (6, .16), (9, .12)) if not eye else ((0, .12),):
                hit(q, b, st, v)
            if i in (8, 24):
                for st, k in ((2, "x"), (5, "x"), (8, "O"), (11, "x")):
                    q.add(s.dhol(k, 0.09), q.at(b, st) + q.human(0.004), 0.25, 1, 0.35)
    q.breath(0, A, sarangi, -1, 0.40, -0.1, 0.55)
    q.breath(8, A, vel=0.40, send=0.5)
    q.breath(16, B, vel=0.36, send=0.75)
    choir(q, 16, cb, 0.20)
    q.breath(24, B, sarangi, 0, 0.42, 0.1, 0.5)
    q.notes(24, "S12 | n,12 | P,12 | S12 | m,12 | n,12 | P,12 | S12", lambda m, d, v: low(sampled("horn", m, d, 0.6, 106), 1500) * v, 0, 0.24, 0.1, 0.5)
    choir(q, 24, cb, 0.18)
    for b in (0, 8, 24):
        hit(q, b, 0, 0.4, "timpani", 38)
    return finish(q, 3.6, 3000), -19


def stars():
    """The Star Fields: the motif in slow motion, and a great deal of room."""
    q = Song(0.40, 8, 20, 326)
    ca = ["S P N", "G, N, G", "M D R'", "P, R N"]
    q.drone(0.05, 8, -1)
    for i in range(0, 20, 4):
        roll(q, i, ca, celesta if i % 8 else felt, "0.2.4.31", 0.10, 0, 0.35, 0.9)
        choir(q, i, ca, 0.10 if i in (0, 16) else 0.17)
        if i:
            low_end(q, i, ca, 0.22)
    q.notes(0, "-4 G4 | -8 | -4 R'4 | -8", felt, 0, 0.17, 0.0, 0.9)
    q.breath(4, "S2 G1 P1 S'4 | N3 D1 P4 | M2 D1 N1 R'4 | R'6 -2", vel=0.31, send=0.85)
    q.breath(8, "S2 G1 P1 S'4 | N3 D1 P4 | M2 D1 N1 R'4 | N6 -2", sarangi, -1, 0.36, -0.2, 0.8)
    q.pads(8, ca + ca, octave=0, vel=0.12, attack=1.6, bright=1200, send=0.8)
    q.breath(12, "G'4 R'2 S'2 | N3 D1 P4 | M2 P1 D1 R'4 | R'6 -2", vel=0.33, send=0.85)
    q.notes(16, "-2 G2 P2 S'2 | N8 | -2 D2 N2 R'2 | N8", felt, 0, 0.18, 0.1, 0.9)
    for b in (0, 8, 16):
        q.add(s.bell(62, 7, 0.09), q.at(b), 0.2, 1, 0.9)
    return finish(q, 5.5, 2800), -21


def still():
    """The Breathless World: no wind, no birds. A few piano notes, and the world holding them."""
    q = Song(0.55, 8, 16, 327)
    ca = ["S P S'", "S P S'", "n, m P", "n, m P", "d, S g", "d, S g", "P, n, R", "S P S'"]
    choir(q, 0, ca[::2], 0.09, 0, 2)
    q.notes(0, "S'4 P4 | -8 | n4 P4 | -8 | g4 S4 | -8 | R4 n,4 | -8", felt, 0, 0.18, -0.15, 1.0)
    q.breath(8, "-2 S'4 g2 | R6 -2 | -2 n4 P2 | m6 -2 | -2 d4 P2 | g6 -2 | R4 n,4 | S8", sarangi, -1, 0.25, 0.1, 0.9)
    q.notes(8, "S'4 -4 | -8 | n4 -4 | -8 | g'4 -4 | -8 | R'4 -4 | -8", felt, 0, 0.13, 0.25, 1.0)
    low_end(q, 8, ca[::2], 0.16, -2, 2)
    q.notes(4, "-6 P'1 -1 | -8 | -5 S''1 -2 | -8", celesta, 0, 0.05, 0.4, 1.0)
    return finish(q, 6.0, 2200), -24


def hush():
    """The Stillness itself. One long bow, one heart that is not sure."""
    q = Song(0.40, 8, 20, 328)
    ca = ["S P S'", "d, S g", "n, m P", "r m d"]
    for i in range(0, 20, 4):
        choir(q, i, ca, 0.12 + 0.02 * (i // 4), -1 if i < 8 else 0)
        low_end(q, i, ca, 0.22)
        for b in range(i, i + 4):
            hit(q, b, 0, 0.17, "timpani", 38)
            hit(q, b, 1, 0.09, "timpani", 38)
    q.pads(4, ca * 4, vel=0.13, attack=2.0, bright=800, send=0.8)
    q.breath(4, "S8 | r4 S4 | n,8 | d,4 P,4", sarangi, 0, 0.30, -0.1, 0.85)
    q.breath(8, "g8 | d4 P4 | m8 | r4 d,4", sarangi, 0, 0.32, 0.1, 0.85)
    q.notes(12, "S'2 -2 P2 -2 | g2 -6 | n2 -2 P2 -2 | r2 -6", felt, 0, 0.18, 0.2, 1.0)
    q.breath(16, "S'4 G'4 | P'6 -2 | R'4 S'4 | S'6 -2", vel=0.24, send=1.0)     # one warm breath
    return finish(q, 5.5, 2300), -22


def river():
    """The river court: white stone, green water, and a boy who has been given toys."""
    q = Song(0.19, 8, 40, 329)
    A = "S1 G1 P2 S'2 P2 | M1 D1 S'2 D2 P2 | P1 N1 R'2 S'2 N2 | D2 P1 M1 G2 R2 | S1 G1 P2 S'2 G'2 | R'2 S'1 D1 M2 D2 | N2 R'2 N1 D1 P2 | S'6 -2"
    B = "G'4 R'2 S'2 | D4 M2 D2 | R'4 S'2 N2 | P6 -2 | G'2 M'2 G'2 R'2 | S'2 D2 P2 M2 | G2 M1 P1 N2 R'2 | S'6 -2"
    ca = ["S G P", "M, D, S", "P, N, R", "R M D", "S G P", "M, D, S", "P, N, R", "S G P"]
    cb = ["D, S G", "M, D, S", "P, N, R", "P, N, R", "D, S G", "R M D", "P, N, R", "S G P"]
    ca, cb = ([c.replace("M", "m") for c in x] for x in (ca, cb))
    A, B = A.replace("M", "m"), B.replace("M", "m")
    form = ca + ca + cb + cb + ca
    for i in range(0, 40, 8):
        c, pool = form[i:i + 8], i == 24
        roll(q, i, c, harp, "02432432" if not pool else "0.2.4.2.", 0.13, -1, 0.3, 0.45)
        if i:
            low_end(q, i, c, 0.22)
        if i >= 8 and not pool:
            roll(q, i, c, marim, "0..1..2.", 0.10, 0, -0.35, 0.35)
            roll(q, i, c, pizz, "0...0.0.", 0.22, -1, -0.1, 0.3)
            q.beat(range(i, i + 8), "g..t.nk.", tab, 0.17, 0.12, 0.35)
        if i >= 16:
            q.pads(i, c, vel=0.15, attack=0.5, bright=1500, send=0.5)
    q.notes(0, A, felt, 0, 0.19, 0.1, 0.55)
    q.breath(8, A, vel=0.36, send=0.45)
    q.breath(16, B, sarangi, 0, 0.36, -0.15, 0.55)
    q.breath(24, B, vel=0.30, send=0.8)
    choir(q, 24, cb, 0.15)
    q.breath(32, A, vel=0.36, send=0.45)
    q.notes(32, A, celesta, 0, 0.07, 0.4, 0.7)
    for b in (16, 32):
        hit(q, b, 0, 0.2)
    return finish(q, 3.4, 3200), -20


def lamps():
    """The House of Lamps: courteous, slow, and only slightly unnerving."""
    q = Song(0.31, 6, 40, 330)
    A = "P3 d1 P2 | g4 -2 | m3 d1 S'2 | P5 -1 | R3 m1 d2 | n3 d1 P2 | g3 R1 S2 | S5 -1"
    B = "S'3 n1 d2 | P4 m2 | g'3 R'1 S'2 | n5 -1 | d3 n1 S'2 | P3 m1 g2 | R3 g1 n,2 | S5 -1"
    ca = ["S g P", "S g P", "m, d, S", "S g P", "n, R m", "P, n, R", "S g P", "S g P"]
    cb = ["d, S g", "g, P, n,", "d, S g", "n, R m", "m, d, S", "S g P", "P, n, R", "S g P"]
    form = ca + ca + cb + cb + ca
    roll(q, 0, form, lambda m, d, v: celesta(m, d, v * 0.7), "0.2.1.", 0.11, 0, 0.35, 0.8)      # a clock somewhere
    roll(q, 8, form[8:], pizz, "0..2..", 0.19, -1, -0.2, 0.5)
    low_end(q, 8, form[8:], 0.22)
    q.notes(0, A, felt, -1, 0.21, -0.1, 0.7)
    q.breath(8, A, sarangi, -1, 0.36, -0.15, 0.7)
    q.breath(16, B, vel=0.32, send=0.7)
    q.pads(16, form[16:], vel=0.13, attack=1.2, bright=1000, send=0.6)
    choir(q, 24, cb, 0.14)
    q.breath(24, B, sarangi, 0, 0.30, 0.15, 0.7)
    q.notes(32, A, felt, 0, 0.19, 0.0, 0.8)
    choir(q, 32, ca, 0.09)
    for b in (0, 16, 32):
        q.add(s.bell(50, 7, 0.11), q.at(b), -0.2, 1, 0.8)
    return finish(q, 4.6, 2400), -20.5


def forge():
    """The Maker's Forge: hammers far away in the dark, and a tune that keeps standing up straighter."""
    q = Song(0.20, 8, 40, 331)
    A = "S2 g1 P1 S'4 | n1 S'1 R'2 P4 | d2 S'1 d1 m4 | P2 n1 R'1 n4 | S2 g1 P1 S'2 R'2 | g'4 R'2 S'2 | R'1 S'1 d1 m1 d2 S'2 | n2 R'2 S'4"
    B = "g'4 P'2 g'2 | R'4 n4 | S'4 d2 S'2 | P6 -2 | g'4 R'2 S'2 | d4 S'2 d2 | m2 d2 n2 R'2 | S'6 -2"
    ca = ["S g P", "P, n, R", "m, d, S", "P, n, R", "S g P", "d, S g", "m, d, S", "P, n, R"]
    cb = ["d, S g", "P, n, R", "m, d, S", "S g P", "d, S g", "m, d, S", "m, d, S", "P, n, R"]
    form = ca + ca + cb + cb + ca
    anvil = lambda v, m: low(s.bell(m, 1.1, v, True), 3200)
    for i in range(0, 40, 8):
        c, glow = form[i:i + 8], i == 16
        roll(q, i, c, spicc, "0.10.020" if not glow else "0...1...", 0.17, -1, -0.2, 0.35)
        low_end(q, i, c, 0.32)
        for b in range(i, i + 8):
            hit(q, b, 0, 0.24 if not glow else 0.10)
            if not glow:
                hit(q, b, 5, 0.12)
                q.add(anvil(0.05, 74), q.at(b, 2), 0.45, 1, 0.9)
                q.add(anvil(0.035, 69), q.at(b, 6), -0.4, 1, 0.9)
        if i >= 8:
            q.pads(i, c, vel=0.16, attack=0.5, bright=1300, send=0.5)
    q.notes(0, A, felt, -1, 0.22, 0.1, 0.5)
    q.breath(8, A, sarangi, 0, 0.38, -0.1, 0.5)
    q.breath(16, B, vel=0.34, send=0.7)
    choir(q, 16, cb, 0.18)
    q.notes(24, B, lambda m, d, v: low(sampled("horn", m, d, 0.6, 108), 1500) * v, -1, 0.26, 0.1, 0.5)
    choir(q, 24, cb, 0.18)
    q.breath(32, A, vel=0.38, send=0.45)
    q.breath(32, A, sarangi, -1, 0.32, -0.3, 0.5)
    return finish(q, 3.2, 3000), -19.5


def sumo():
    """Airavata: an enormous waltz for someone who has never been asked to dance."""
    q = Song(0.16, 12, 40, 332)
    A = "P3 S'6 P3 | D6 m6 | R3 G3 m3 D3 | P12 | P3 S'6 P3 | D3 S'3 R'6 | n3 D3 m3 G3 | R12"
    B = "m'6 G'3 R'3 | S'6 D6 | G'6 R'3 S'3 | P12 | m3 D3 S'3 D3 | P3 S'3 G'6 | R'3 S'3 n3 R'3 | S'9 -3"
    ca = ["S G P", "m, D, S", "n, R m", "P, n, R", "S G P", "m, D, S", "n, R m", "P, n, R"]
    cb = ["m, D, S", "D, S G", "S G P", "P, n, R", "m, D, S", "S G P", "n, R m", "S G P"]
    form = ca + ca + cb + cb + ca
    for i in range(0, 40, 8):
        c, sway_ = form[i:i + 8], i == 16
        low_end(q, i, c, 0.40)
        roll(q, i, c, spicc, "...1..2..1.." if not sway_ else "0..1..2..1..", 0.17, -1, -0.2, 0.35)
        roll(q, i, c, lambda m, d, v: low(sampled("cello", m, 0.2, 0.3, 116), 1500) * v, "0.....0.....", 0.34, -2, 0, 0.3)
        for b in range(i, i + 8):
            hit(q, b, 0, 0.44 if not sway_ else 0.20)
            if not sway_:
                hit(q, b, 6, 0.22)
                if i:
                    for st in (3, 9, 11):
                        q.add(s.dhol("x", 0.12), q.at(b, st) + q.human(0.004), 0.25, 1, 0.35)
        if i:
            q.pads(i, c, vel=0.17, attack=0.4, bright=1500, send=0.45)
    horns = lambda i, text, v: q.notes(i, text, lambda m, d, vv: low(sampled("horn", m, d, 0.6, 110), 1600) * vv, -1, v, 0.1, 0.5)
    horns(0, A, 0.28)
    q.breath(8, A, vel=0.42, send=0.4)
    horns(8, A, 0.24)
    q.breath(16, B, sarangi, 0, 0.40, -0.1, 0.6)
    choir(q, 16, cb, 0.18)
    horns(24, B, 0.28)
    q.breath(24, B, vel=0.40, send=0.45)
    choir(q, 24, cb, 0.20)
    horns(32, A, 0.30)
    q.breath(32, A, sarangi, 0, 0.42, 0.2, 0.45)
    q.breath(32, A, vel=0.34, send=0.5)
    for b in (0, 8, 24, 32):
        hit(q, b, 0, 0.55)
    return finish(q, 3.0, 3200), -18.5


def ashram():
    """The Hermits' Grove, not quiet for long: tiptoe strings among old trees."""
    q = Song(0.21, 8, 40, 333)
    A = "S1 -1 G1 -1 P1 -1 G1 -1 | S'2 n1 D1 P2 -2 | R1 -1 m1 -1 D1 -1 m1 -1 | P2 D1 n1 P2 -2 | S1 -1 G1 -1 P1 -1 S'1 -1 | R'2 S'1 n1 D2 -2 | m1 P1 D1 P1 m1 G1 R1 -1 | S4 -4"
    B = "G'4 R'2 S'2 | n4 D2 P2 | m2 D2 S'4 | P6 -2 | G'4 R'2 S'2 | D2 n1 D1 P4 | m2 G1 m1 P2 R2 | S6 -2"
    ca = ["S G P", "S G P", "n, R m", "P, n, R", "S G P", "n, R m", "m, D, S", "S G P"]
    cb = ["D, S G", "n, R m", "m, D, S", "S G P", "D, S G", "m, D, S", "n, R m", "S G P"]
    form = ca + ca + cb + ca + cb
    for i in range(0, 40, 8):
        c, calm = form[i:i + 8], i == 16
        if calm:
            roll(q, i, c, harp, "0.2.4.2.", 0.13, -1, 0.3, 0.6)
        else:
            roll(q, i, c, pizz, "0..2.0.1", 0.23, -1, -0.15, 0.35)
            q.beat(range(i, i + 8), "g..t..n.", tab, 0.15, 0.12, 0.4)
        if i:
            low_end(q, i, c, 0.18)
        if i >= 16:
            q.pads(i, c, vel=0.14, attack=0.7, bright=1300, send=0.55)
    q.notes(0, A, marim, 0, 0.17, 0.1, 0.45)
    q.breath(8, A, vel=0.34, send=0.45)
    q.notes(8, A, celesta, 0, 0.05, 0.4, 0.7)
    q.breath(16, B, sarangi, -1, 0.38, -0.15, 0.65)
    choir(q, 16, cb, 0.12)
    q.notes(24, A, felt, 0, 0.21, 0.1, 0.5)
    q.notes(24, A, marim, 0, 0.12, -0.25, 0.4)
    q.breath(32, B, vel=0.35, send=0.55)
    q.breath(32, "D8 | P8 | m8 | G8 | D8 | m8 | R4 P4 | S8", sarangi, -1, 0.26, -0.3, 0.6)
    return finish(q, 3.4, 2900), -20.5


def walk():
    """The Long Walk Back. Raga Desh, evening; the motif tries to climb and thinks better of it."""
    q = Song(0.40, 6, 32, 334)
    A = "S2 G1 P3 | P2 m1 G3 | R2 m1 P2 n1 | D3 P3 | m2 G1 R3 | R1 m1 P1 n3 | n1 D1 P1 m1 G1 R1 | S6"
    ca = ["S G P", "S G P", "n, R m", "D, S G", "m, D, S", "n, R m", "P, n, R", "S G P"]
    form = ca * 4
    roll(q, 0, form, felt, "0.2.1.", 0.12, -1, -0.15, 0.6)
    q.notes(0, "S2 G1 P3 | -6 | R2 m1 P3 | -6 | m2 G1 R3 | -6 | n,3 R3 | S6", felt, 0, 0.18, 0.1, 0.7)
    low_end(q, 8, form[8:], 0.22)
    q.breath(8, A, sarangi, -1, 0.38, -0.15, 0.7)
    q.pads(16, form[16:], vel=0.15, attack=1.2, bright=1100, send=0.6)
    q.breath(16, A, vel=0.34, send=0.65)
    q.breath(16, "P6 | G6 | n6 | D6 | R6 | m6 | P6 | S'6", sarangi, -1, 0.26, -0.3, 0.7)
    choir(q, 16, ca, 0.11)
    q.breath(24, "S'3 n1 D2 | P6 | -6 | S'3 R'3 | m3 G1 R2 | n,6 | R3 n,3 | S6", vel=0.26, send=0.8)
    choir(q, 24, ca, 0.13)
    q.notes(24, "-4 P'2 | -6 | -4 n2 | -6 | -4 R'2 | -6 | -4 P'2 | -6", celesta, 0, 0.06, 0.4, 0.9)
    return finish(q, 4.8, 2500), -21


def school():
    """The sun's school: a class chanting at a run. One bar is one line of the chant (2.4 s)."""
    q = Song(0.30, 8, 32, 335)
    V = "S1 G1 P2 S'4 | D1 S'1 P2 G4 | R1 P1 D2 R'4 | P1 D1 P1 R1 D4 | M1 D1 S'2 D4 | P1 G1 P1 S'1 G'4 | R'1 D1 P2 R4 | S1 G1 P1 D1 S'4"
    V = V.replace("M", "m")
    ca = ["S G P", "D, S G", "P, R D", "P, R D", "m, D, S", "S G P", "P, R D", "S G P"]
    form = ca * 4
    for i in range(0, 32, 8):
        c, hush_ = form[i:i + 8], i == 16
        roll(q, i, c, harp, "02432432", 0.14, -1, 0.3, 0.45)
        if i:
            low_end(q, i, c, 0.24)
            q.pads(i, c, vel=0.15, attack=0.8, bright=1500, send=0.55)
        if i in (8, 24):
            roll(q, i, c, spicc, "0010200.", 0.11, 0, -0.3, 0.45)
            q.beat(range(i, i + 8), "g..tg.n.", tab, 0.17, 0.1, 0.4)
            for b in range(i, i + 8):
                hit(q, b, 0, 0.14)
    q.notes(0, V, felt, 0, 0.20, 0.1, 0.6)
    q.breath(8, V, vel=0.35, send=0.5)
    q.breath(16, V, sarangi, -1, 0.38, -0.15, 0.7)
    for i, v in ((8, 0.10), (16, 0.17), (24, 0.15)):
        choir(q, i, ca, v)
    q.breath(24, V, vel=0.36, send=0.5)
    q.breath(24, "P8 | G8 | R8 | D8 | m8 | G8 | R8 | P8", sarangi, 0, 0.28, -0.3, 0.6)
    q.notes(24, "-4 S''2 -2 | -8 | -4 R''2 -2 | -8 | -4 D'2 -2 | -8 | -4 P'2 -2 | -8", celesta, 0, 0.07, 0.4, 0.8)
    q.add(s.bell(62, 6, 0.10), q.at(0), 0, 1, 0.8)
    return finish(q, 3.6, 3300), -20


def exam():
    """The examination: the Maruti motif at last in full, grown up, with everybody playing."""
    q = Song(0.155, 12, 32, 336)
    A = "S3 G3 P3 S'3 | N6 P3 G3 | R3 G3 P3 N3 | P9 -3 | S3 G3 P3 S'3 | R'6 S'3 N3 | P3 G3 R3 N,3 | S9 -3"
    B = "G'6 R'3 S'3 | N6 P6 | S'6 D3 S'3 | R'9 -3 | G'6 P'3 G'3 | R'6 S'3 N3 | P3 N3 R'3 N3 | S'9 -3"
    ca = ["S G P", "G, P, N,", "P, N, R", "P, N, R", "S G P", "D, S G", "P, N, R", "S G P"]
    cb = ["D, S G", "G, P, N,", "D, S G", "P, N, R", "D, S G", "P, N, R", "P, N, R", "S G P"]
    form = ca + ca + cb + ca
    horns = lambda i, text, v: q.notes(i, text, lambda m, d, vv: low(sampled("horn", m, d, 0.6, 112), 1800) * vv, -1, v, 0.1, 0.5)
    for i in range(0, 32, 8):
        c, alone = form[i:i + 8], i == 16
        roll(q, i, c, spicc if not alone else harp, "001020010210" if not alone else "0.2.4.5.4.2.", 0.17 if not alone else 0.13, -1, -0.2, 0.4)
        low_end(q, i, c, 0.34)
        q.pads(i, c, vel=0.16, attack=0.5, bright=1500, send=0.5)
        if not alone:
            for b in range(i, i + 8):
                for st, v in ((0, .36), (6, .22), (9, .14)):
                    hit(q, b, st, v * (0.7 if i == 0 else 1))
                if i:
                    for st, k in ((2, "x"), (5, "x"), (8, "O"), (11, "x")):
                        q.add(s.dhol(k, 0.11), q.at(b, st) + q.human(0.004), 0.25, 1, 0.35)
    q.breath(0, A, sarangi, -1, 0.42, -0.1, 0.5)
    horns(8, A, 0.28)
    q.breath(8, A, vel=0.42, send=0.45)
    choir(q, 8, ca, 0.16)
    q.breath(16, B, vel=0.40, send=0.7)                                       # one question he has to answer alone
    choir(q, 16, cb, 0.22)
    horns(24, A, 0.32)
    q.breath(24, A, sarangi, 0, 0.42, 0.2, 0.45)
    q.breath(24, A, vel=0.40, send=0.5, octave=1)
    choir(q, 24, ca, 0.24)
    for b in (0, 8, 24):
        hit(q, b, 0, 0.6)
        q.add(s.bell(50, 6, 0.18), q.at(b), 0, 1, 0.6)
    return finish(q, 3.4, 3400), -18.5


PIECES = {f.__name__: f for f in (title, leap, temple, boss, lake, banyan, court, story, sky, storm, stars, still, hush,
                                  river, lamps, forge, sumo, ashram, walk, school, exam)}
