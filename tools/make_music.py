#!/usr/bin/env python3
"""Compose and render the music and the ambience loops.

    python3 tools/make_music.py [name ...]
    (needs numpy, scipy, pyfluidsynth, FluidSynth, ffmpeg and the soundfont)

Original music; the instruments are in tools/synth.py. Sa is D. One idea runs
through every track, the Maruti motif: a leap up the scale to high Sa, S G P S',
then a tumble back down. Each place bends it into its own raga colour.

Files are written as [end of loop][loop][start of loop], PAD seconds each side,
because AAC decoders add silence at the front by different amounts. src/audio.js loops the
middle, so the seam is silent whatever the decoder does.
"""
import subprocess
import sys
import wave
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import synth as s
from synth import SR, Mix, chord, parse

OUT = Path(__file__).resolve().parent.parent / "assets" / "audio"
PAD = 0.25
SA = 62                                          # D4


class Song(Mix):
    def __init__(self, step, per_bar, bars, number):
        super().__init__(step * per_bar * bars)
        s.seed(number)
        self.step, self.per_bar, self.bars = step, per_bar, bars

    def at(self, bar, step=0.0):
        return (bar * self.per_bar + step) * self.step

    def human(self, amount=0.005):
        return s.rng.normal(0, amount)

    def breath(self, bar, text, inst=s.bansuri, octave=0, vel=0.42, pan=0.05, send=0.4):
        """A legato line; rests are where the player breathes."""
        pos, phrase, start = 0.0, [], 0.0
        for semi, length, glide in parse(text) + [(None, 0, False)]:
            if semi is None:
                if phrase:
                    self.add(inst(phrase, vel), self.at(bar, start) + 0.004, pan, 1, send)
                phrase = []
            else:
                if not phrase:
                    start = pos
                phrase.append((SA + 12 * octave + semi, length * self.step, glide))
            pos += length

    def notes(self, bar, text, play, octave=0, vel=0.3, pan=0.0, send=0.25):
        """Struck or plucked notes; play(midi, seconds, velocity)."""
        pos = 0.0
        for semi, length, _ in parse(text):
            if semi is not None:
                v = vel * s.rng.uniform(0.86, 1.08) * (1.12 if pos % (self.per_bar / 2) == 0 else 1)
                self.add(play(SA + 12 * octave + semi, length * self.step, v),
                         self.at(bar, pos) + self.human(), pan, 1, send)
            pos += length

    def beat(self, bars, pattern, kit, vel=0.5, pan=0.0, send=0.15, div=1):
        """pattern: one character per step (div characters per step), . is a rest."""
        cells = pattern.replace(" ", "")
        for b in bars:
            for i, c in enumerate(cells):
                if c != ".":
                    accent = 1.1 if i == 0 else s.rng.uniform(0.72, 0.95)
                    self.add(kit(c, vel * accent), self.at(b, i / div) + self.human(0.004), pan, 1, send)

    def pads(self, bar, chords, octave=-1, vel=0.2, attack=0.5, bright=1400, send=0.35, every=1):
        for i, c in enumerate(chords):
            self.add(s.strings([SA + 12 * octave + d for d in chord(c)], every * self.per_bar * self.step, vel, attack, bright),
                     self.at(bar + i * every), 0, 1, send)

    def drone(self, vel=0.10, step=2.0, octave=-1, pan=-0.2, fifth="P,"):
        pat, t, i = chord(f"{fifth} S S S,"), 0.0, 0
        while t < self.length - 0.01:
            self.add(s.pluck("tanpura", SA + 12 * octave + pat[i % 4], 4.5, vel), t + self.human(0.012), pan, 1, 0.35)
            i += 1
            t += step * self.step


# instruments in the shape notes() wants
sitar = lambda m, d, v: s.pluck("sitar", m, max(1.0, d + 0.7), v * 1.5)
pizz = lambda m, d, v: s.pluck("pizz", m, 0.7, v)
bass = lambda m, d, v: s.pluck("bass", m, 1.3, v * 0.52)
harp = lambda m, d, v: s.pluck("harp", m, 1.9, v)
sant = lambda m, d, v: s.santoor(m, 1.8, v * 1.35)
marimba = lambda m, d, v: s.bar("marimba", m, v)
kalimba = lambda m, d, v: s.bar("kalimba", m, v)
glock = lambda m, d, v: s.bar("glock", m, v * 2.2)
tab = lambda c, v: s.tabla(c, 74, v)
dhol = lambda c, v: s.dhol(c, v)
shake = lambda c, v: s.shaker(v * 1.6)
bells = lambda c, v: s.ghungroo(v * 2.6)
cym = lambda c, v: s.manjira(v * 2.2, c == "x")
claps = lambda c, v: s.clap(v * 3.5)

# The motif, eight bars of six, as first heard on the way out of the cave.
MOTIF_A = "S1 G1 P1 S'3 | N2 P1 G2 -1 | R1 G1 P1 N3 | P5 -1"
MOTIF_B = "S1 G1 P1 S'3 | R'~2 S'1 N2 -1 | P2 G1 R2 G1 | S5 -1"
LIFT = "G'3 R'2 S'1 | N2 S'1 P2 -1 | G'3 R'2 S'1 | R'5 -1 | N2 S'1 R'2 N1 | P2 N1 G2 -1 | R2 G1 P2 N1 | S'5 -1"
HOME = ["S P G'", "S P G'", "P, R N", "P, R N", "S P G'", "D, G S'", "P, R N", "S P G'"]
AWAY = ["D, G S'", "D, G S'", "R, P N", "P, R N", "R, P N", "G, P N", "P, R N", "S P G'"]
ROOT = {"S": "S", "P": "P,", "D": "D,", "R": "R", "G": "G", "m": "m", "n": "n,", "d": "d,", "N": "N,", "g": "g", "M": "M,"}


def roots(chords): return [ROOT[c.split()[0][0]] for c in chords]


def title():
    """Morning, before anybody is up."""
    q = Song(0.30, 6, 24, 10)
    q.drone(0.10, 3)
    prog = (HOME + AWAY + HOME)
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1", harp, 0, 0.20, 0.25, 0.4)
        if i % 2 == 0:
            q.notes(i, f"{ROOT[a[0]]}6", bass, -1, 0.32, 0, 0.2)
    q.pads(4, prog[4:], vel=0.17, attack=0.7, bright=1100)
    q.breath(4, MOTIF_B, vel=0.34)
    q.breath(8, LIFT, vel=0.36)
    q.breath(16, MOTIF_A + "|" + MOTIF_B, vel=0.36)
    q.notes(16, "-3 S'1 G'1 P'1 | -6 | -3 N1 R'1 P'1 | -6 | -3 S'1 G'1 P'1 | -6 | -6 | S''6", glock, 0, 0.07, -0.35, 0.6)
    for b in (0, 8, 16):
        q.add(s.bell(74, 5, 0.13), q.at(b), 0.2, 1, 0.6)
    q.beat(range(8, 24), "g..t.k", tab, 0.17, 0.12, 0.3)
    return q.render(2.8, 2800), -20


def leap():
    """Level 1. Small feet, big plans."""
    q = Song(0.196, 6, 48, 11)
    q.drone(0.07, 3)
    form = [(0, HOME[:4]), (4, HOME), (12, HOME), (20, AWAY), (28, AWAY[:4] * 2), (36, HOME), (44, HOME[4:])]
    for start, chords in form:
        full = start in (12, 20, 36)
        for i, c in enumerate(chords):
            a, b, d = c.split()
            r = ROOT[a[0]]
            q.notes(start + i, f"{r}2 {r}1 {r}'2 {r}1".replace(",'", ""), bass, -1, 0.40, 0, 0.08)
            q.notes(start + i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1", marimba, 0, 0.17, -0.38, 0.2)
            q.notes(start + i, f"-1 {b}1 {d}1 -1 {b}1 {d}1", pizz, 0, 0.17, 0.38, 0.2)
        if full:
            q.pads(start, chords, vel=0.19, attack=0.25, bright=1800)
    q.breath(4, MOTIF_A + "|" + MOTIF_B, vel=0.42)
    q.notes(12, MOTIF_A + "|" + MOTIF_B, sant, 0, 0.24, 0.2, 0.3)
    q.breath(12, "-6 | -3 P'1 G'1 R'1 | -6 | -1 P1 N1 R'1 P'1 -1 | -6 | -6 | -3 P1 N1 R'1 | S'2 -1 G'1 S'1 -1", vel=0.26, pan=-0.2)
    q.breath(20, LIFT, vel=0.42)
    # call and answer: sitar asks, flute and marimba reply
    ask = ["S1 G1 P1 N1 P1 G1", "S'1 N1 P1 N1 S'1 R'1"]
    for k, (x, y) in enumerate([(ask[0], "G'2 S'1 N2 P1"), (ask[1], "G'1 R'1 S'1 N1 P1 G1"),
                                ("P1 P1 N1 S'1 S'1 R'1", "G'1 G'1 R'1 S'2 -1"), ("G'1 R'1 S'1 N1 P1 N1", "S'1 N1 S'1 R'2 -1")]):
        q.notes(28 + 2 * k, x, sitar, 0, 0.26, -0.25, 0.25)
        q.breath(29 + 2 * k, y, vel=0.38)
        q.notes(29 + 2 * k, y, marimba, 0, 0.14, 0.3, 0.2)
    q.breath(36, MOTIF_A + "|" + MOTIF_B, vel=0.42)
    q.notes(36, MOTIF_A + "|" + MOTIF_B, glock, 1, 0.055, 0.3, 0.45)
    q.notes(44, "S'1 P1 G1 S'1 P1 G1 | R'1 N1 P1 R'1 N1 P1 | G1 P1 N1 R1 G1 P1 | S3 S'3", sant, 0, 0.20, 0.2, 0.35)
    q.beat(range(0, 4), "D..n..", tab, 0.36, 0.1)
    q.beat([b for b in range(4, 48) if b % 4 != 3], "D.ng.n", tab, 0.42, 0.1)
    q.beat([b for b in range(4, 48) if b % 4 == 3], "D.nk.k n.gnnk", tab, 0.40, 0.1, div=2)
    q.beat(range(4, 48), ".xx.xx", shake, 0.13, -0.45, 0.05)
    q.beat(range(12, 48), "...o..", cym, 0.05, 0.5, 0.3)
    q.beat(list(range(20, 28)) + list(range(36, 44)), "o..o..", bells, 0.12, -0.3, 0.2)
    q.beat(range(28, 36), "...o..", claps, 0.16, 0.25, 0.25)
    return q.render(1.7, 3600), -18


def lake():
    """Level 2. Raga Yaman: the raised fourth is the light on the water."""
    q = Song(0.232, 6, 40, 12)
    q.drone(0.09, 3)
    A = ["S P G'", "S P G'", "R M D", "R M D", "N, R P", "G, N, G", "R M D", "S P G'"]
    B = ["D, S G", "D, S G", "R M D", "P, R N", "D, S G", "G, N, P", "P, R N", "S P G'"]
    prog = A + A + B + A + B
    for i, c in enumerate(prog):
        a, b, d = c.split()
        up = lambda x: (x + "'").replace(",'", "")
        q.notes(i, f"{a}1 {b}1 {d}1 {up(a)}1 {d}1 {b}1", sant, 0, 0.15, 0.32, 0.35)
        q.notes(i, f"{a}3 {b}3", bass, -1, 0.28, 0, 0.15)
        if i % 2:
            q.notes(i, f"-3 {up(b)}1 {up(d)}1 -1", kalimba, 1, 0.055, -0.5, 0.55)
    q.pads(8, prog[8:], vel=0.20, attack=0.7, bright=1300)
    TUNE = "S2 G1 P3 | N~3 D2 P1 | M3 D2 M1 | R4 -2 | N,2 R1 G3 | P~2 M1 G2 -1 | R1 G1 M1 P2 M1 | G5 -1"
    HIGH = "S'3 N2 D1 | P~3 G2 -1 | M2 D1 N3 | R'5 -1 | S'2 N1 D2 P1 | N2 P1 G2 -1 | M2 D1 N2 R'1 | S'5 -1"
    q.breath(8, TUNE, vel=0.40)
    q.breath(16, HIGH, vel=0.40)
    q.notes(24, TUNE, sitar, 0, 0.20, -0.25, 0.35)
    q.breath(24, "-6 | -6 | -3 M'1 D'1 M'1 | R'3 -3 | -6 | -6 | -3 P'1 M'1 G'1 | -6", vel=0.20, pan=0.35, send=0.7)
    q.breath(32, HIGH, vel=0.42)
    q.beat(range(8, 40), "g.t.nt", tab, 0.27, 0.08, 0.25)
    q.beat(range(16, 40), "..x..x", shake, 0.09, -0.45, 0.1)
    q.beat(range(0, 40, 4), "o.....", cym, 0.06, 0.4, 0.6)
    return q.render(2.6, 3400), -19


def banyan():
    """Level 3. Seven steps to the bar, so the climb always leans forward. Raga Durga."""
    q = Song(0.205, 7, 40, 13)
    q.drone(0.08, 3.5)
    A = ["S P R'", "S P R'", "m, D, m", "m, D, m", "R, P, R", "R, P, R", "P, R P", "P, R P"]
    B = ["D, m S'", "D, m S'", "m, S D", "m, S D", "R, P D", "P, R P", "m, D, m", "S P R'"]
    prog = A + A + B + A + B
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1 {d}1", kalimba, 0, 0.18, -0.35, 0.3)
        q.notes(i, f"{ROOT[a[0]]}3 {ROOT[a[0]]}2 {ROOT[a[0]]}2" if a[0] != "m" else "m,3 m,2 m,2", bass, -1, 0.36, 0, 0.1)
    q.pads(8, prog[8:], vel=0.20, attack=0.35, bright=1500)
    CLIMB = "S1 R1 m1 P2 D2 | P~2 m1 R2 -2 | R1 m1 P1 D2 S'2 | D5 -2 | P1 D1 S'1 R'2 S'2 | D2 P1 m2 -2 | R2 m1 P2 m2 | R5 -2"
    SKY = "S'3 R'2 D2 | S'~5 -2 | m'2 R'1 S'2 D2 | S'5 -2 | R'2 S'1 D2 P2 | D2 P1 m2 R2 | m1 P1 D1 S'2 R'2 | S'5 -2"
    q.breath(8, CLIMB, vel=0.40)
    q.breath(16, SKY, vel=0.42)
    q.notes(24, CLIMB, sant, 0, 0.21, 0.25, 0.35)
    q.breath(24, "-7 | -3 R'2 S'2 | -7 | -3 S'1 D1 P2 | -7 | -3 S'2 D2 | -7 | -3 P1 D1 S'2", vel=0.24, pan=-0.3, send=0.6)
    q.breath(32, SKY, vel=0.42)
    q.notes(32, SKY, glock, 0, 0.05, 0.35, 0.5)
    q.beat(range(4, 40), "D.ng.t.", tab, 0.36, 0.1, 0.2)
    q.beat([b for b in range(8, 40) if b % 4 == 3], "....... ..nknk", tab, 0.26, 0.15, 0.2, div=2)
    q.beat(range(8, 40), "x.xx.x.", shake, 0.11, -0.45, 0.08)
    q.beat(range(16, 40), "o......", cym, 0.05, 0.45, 0.4)
    q.beat(range(16, 40), "...o.o.", bells, 0.08, -0.3, 0.2)
    return q.render(2.1, 3000), -18.5


def temple():
    """Level 4. Raga Bhairav in the dark: flat second and sixth, and a lot of room."""
    q = Song(0.33, 8, 24, 14)
    q.drone(0.15, 4, -1, 0)
    q.drone(0.09, 8, -2, 0.1)
    prog = ["S, P, S", "S, P, S", "r, m, d,", "S, P, S", "m, d, S", "S, G P", "r, m, d,", "S, P, S"] * 3
    q.pads(4, prog[4:], octave=0, vel=0.17, attack=1.1, bright=750, send=0.6)
    for i in range(24):                          # drops falling into the pool
        for _ in range(2):
            semi = s.rng.choice(chord("S' G' P' d' S''"))
            q.add(s.bar("kalimba", SA + semi, 0.055), q.at(i, s.rng.integers(0, 16) / 2), s.rng.uniform(-0.8, 0.8), 1, 1.1)
    ALAP = "S3 r~1 S2 -2 | G~3 m1 G2 -2 | r~2 G1 r1 S2 -2 | S6 -2"
    REST = "P3 d~1 P2 -2 | m2 P1 m1 G2 -2 | G1 m1 G1 r3 -2 | S6 -2"
    q.breath(4, ALAP, octave=-1, vel=0.44, send=0.7)
    q.breath(8, REST, octave=-1, vel=0.44, send=0.7)
    q.notes(12, "S1 G1 m1 P3 -2 | d2 P1 m1 G2 -2 | m1 G1 m1 r3 -2 | S4 -4", sitar, -1, 0.26, -0.2, 0.55)
    q.breath(16, "S1 G1 P1 S'~3 -2 | N2 d1 P1 G2 -2 | m1 P1 d1 m3 -2 | G~2 r1 S3 -2", vel=0.32, send=0.8)
    q.breath(20, REST, octave=-1, vel=0.42, send=0.7)
    for b in range(2, 24):
        q.add(s.frame(0.42), q.at(b), 0, 1, 0.5)
        q.add(s.frame(0.24), q.at(b, 1), 0, 1, 0.5)
        if b >= 8:
            q.add(s.tabla("b", 74, 0.18), q.at(b, 5), 0.15, 1, 0.5)
            q.add(s.tabla("t", 74, 0.10), q.at(b, 6.5), 0.3, 1, 0.6)
    for b in (0, 8, 16):
        q.add(s.bell(62, 6.5, 0.22), q.at(b), -0.1, 1, 0.8)
    return q.render(4.2, 2200), -20


def court():
    """Level 5, up to the elder's door: a procession that is trying to be dignified."""
    q = Song(0.205, 8, 36, 15)
    q.drone(0.08, 4)
    A = ["S P G'", "S P G'", "n, m n", "n, m n", "m, D, m", "m, D, m", "P, R P", "S P G'"]
    B = ["n, m n", "D, m S'", "P, R n", "P, R n", "m, D, m", "n, m n", "P, R P", "S P G'"]
    prog = A[:4] + A + B + A + B
    for i, c in enumerate(prog):
        a, b, d = c.split()
        lo = a if a.endswith(",") else a + ","
        q.notes(i, f"{lo}3 {lo}1 {b}2 {lo}2", bass, -1 if lo[0] in "SPDn" and lo != "S," else 0, 0.34, 0, 0.1)
        q.notes(i, f"-1 {b}1 {d}1 {b}1 -1 {b}1 {d}1 -1", pizz, 0, 0.20, 0.35, 0.2)
        q.notes(i, f"{a}2 -1 {b}1 -2 {d}1 {b}1", marimba, 0, 0.15, -0.35, 0.2)
    q.pads(4, prog[4:], vel=0.18, attack=0.3, bright=1700)
    MARCH = "S1 G1 P2 S'3 -1 | n2 D1 P1 G3 -1 | m1 P1 D2 n3 -1 | D1 n1 D1 P4 -1 | D2 m1 D1 S'3 -1 | n2 D1 P1 m3 -1 | G2 R1 G1 P2 m1 R1 | S6 -2"
    PROUD = "S'2 R'1 S'1 n3 -1 | D1 n1 D1 P1 m3 -1 | R'2 S'1 n1 D3 -1 | P6 -2 | m1 P1 D2 S'3 -1 | R'2 S'1 n1 D3 -1 | P1 D1 n2 D1 P1 m1 R1 | S6 -2"
    q.breath(4, MARCH, s.shehnai, 0, 0.27, -0.1, 0.35)
    q.breath(12, PROUD, vel=0.42)
    q.notes(20, MARCH, sitar, 0, 0.25, 0.2, 0.3)
    q.breath(20, "-8 | -4 G'1 R'1 S'2 | -8 | -4 P1 D1 n2 | -8 | -4 S'1 n1 D2 | -8 | -4 S'1 G'1 S'2", vel=0.26, pan=-0.3)
    q.breath(28, PROUD, s.shehnai, 0, 0.24, -0.15, 0.35)
    q.breath(28, PROUD, vel=0.30, pan=0.2)
    q.beat(range(0, 36), "O..x O.x.", dhol, 0.24, -0.1, 0.2)
    q.beat(range(4, 36), "D.nk g.nn", tab, 0.30, 0.2, 0.2)
    q.beat(range(4, 36), "..o...o.", cym, 0.07, 0.5, 0.25)
    q.beat(range(12, 36), "o...o...", bells, 0.13, -0.35, 0.2)
    q.add(s.conch(62, 2.6, 0.18), q.at(0), 0, 1, 0.6)
    return q.render(2.3, 3400), -18


def boss():
    """The langur elder's test. Fast and cheeky, never cruel. Raga Kirwani."""
    q = Song(0.182, 8, 40, 16)
    A = ["S, P, S g", "S, P, S g", "m, d, S", "P, N, R", "S, P, S g", "d, S g", "m, d, S", "P, N, R"]
    B = ["d, S g", "d, S g", "n, R m", "n, R m", "m, d, S", "m, d, S", "P, N, R", "P, N, R"]
    prog = A + A + B + A + B
    for i, c in enumerate(prog):
        r = c.split()[0]
        q.notes(i, f"{r}1 {r}1 -1 {r}1 {r}1 -1 {r}1 {r}1", pizz, 0, 0.42, -0.15, 0.12)
        q.notes(i, f"{r}3 {r}3 {r}2", bass, 0, 0.40, 0, 0.06)
        for st in (0, 3, 6):
            q.add(s.strings([SA + d for d in chord(c)], 0.16, 0.30, 0.02, 2600), q.at(i, st), 0, 1, 0.2)
    q.pads(16, B, octave=0, vel=0.18, attack=0.25, bright=1900)
    q.pads(32, B, octave=0, vel=0.18, attack=0.25, bright=1900)
    RIFF = "S1 g1 P1 S'2 N1 P1 g1 | R1 g1 m1 P2 -1 S1 -1 | m1 d1 S'1 d1 m1 g1 R1 m1 | P1 m1 g1 R2 -1 N,1 -1"
    END = "S1 g1 P1 S'2 R'1 S'1 N1 | d1 P1 m1 g2 -1 S1 -1 | m1 d1 S'1 d1 m1 g1 m1 d1 | P1 N1 R'1 P2 -1 P1 -1"
    BRAVE = "S'3 R'1 g'3 -1 | R'1 S'1 N1 d1 S'3 -1 | R'3 n1 m'~3 -1 | g'1 R'1 S'1 n1 R'3 -1 | d2 m1 d1 S'3 -1 | g'2 R'1 S'1 d3 -1 | N1 S'1 R'1 N1 P2 N1 R'1 | P'5 -3"
    q.notes(4, "S1 g1 P1 S'2 N1 P1 g1 | S1 g1 P1 S'2 N1 P1 g1 | m1 d1 S'1 d1 m1 g1 R1 m1 | P1 N1 R'1 P2 -1 P1 -1", sitar, 0, 0.20, 0.2, 0.2)
    q.notes(8, RIFF + "|" + END, sitar, 0, 0.29, 0.2, 0.2)
    q.breath(16, BRAVE, vel=0.44)
    q.notes(24, RIFF + "|" + END, sitar, 0, 0.27, 0.2, 0.2)
    q.notes(24, RIFF + "|" + END, sant, 1, 0.09, -0.3, 0.25)
    q.breath(24, "-8 | -4 S'1 R'1 g'2 | -8 | -4 R'1 N1 P2 | -8 | -4 g'1 R'1 S'2 | -8 | -2 P1 N1 R'1 P'3", s.shehnai, 0, 0.19, -0.25)
    q.breath(32, BRAVE, s.shehnai, 0, 0.21, -0.12, 0.3)
    q.breath(32, BRAVE, vel=0.34, pan=0.15)
    q.beat(range(0, 40), "O.xO x.Ox", dhol, 0.40, 0, 0.12)
    q.beat([b for b in range(0, 40) if b % 4 == 3], ".... .... x.xx xxxx", dhol, 0.26, 0.2, 0.15, div=2)
    q.beat(range(4, 40), "nknn kntk nknk nnkn", tab, 0.17, 0.3, 0.1, div=2)
    q.beat(range(8, 40), "xxxxxxxx", shake, 0.11, -0.45, 0.05)
    q.beat(range(8, 40), "..o...o.", claps, 0.20, -0.2, 0.2)
    q.beat(range(8, 40, 4), "o.......", cym, 0.10, 0.4, 0.4)
    return q.render(1.4, 3600), -17


def story():
    """Cutscene: his mother's version of the motif."""
    q = Song(0.40, 6, 20, 17)
    prog = ["S P G'", "S P G'"] + HOME + AWAY[:4] + ["D, G S'", "R, P N", "P, R N", "P, R N", "S P G'", "S P G'"]
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}2 {b}2", harp, 0, 0.24, 0.2, 0.45)
        q.notes(i, f"{ROOT[a[0]]}6", bass, -1, 0.26, 0, 0.25)
        q.notes(i, f"-3 {d}1 -2", glock, 1, 0.035, -0.4, 0.8)
    q.pads(2, prog[2:], vel=0.22, attack=0.9, bright=1200, send=0.5)
    q.breath(2, MOTIF_A + "|" + MOTIF_B, vel=0.36, send=0.55)
    q.breath(10, "G'~3 R'2 S'1 | N2 S'1 P2 -1 | G'3 R'2 S'1 | R'5 -1 | S'2 N1 G2 -1 | R2 G1 P2 N1 | R'5 -1 | -6 | S'5 -1", vel=0.36, send=0.55)
    return q.render(3.2, 2800), -20


def sky():
    """World 2. The motif with nothing underneath it: Raga Bhupali, all open air."""
    q = Song(0.20, 6, 48, 40)
    q.drone(0.07, 3)
    A = ["S P G'", "S P G'", "D, S G", "D, S G", "R, P R", "R, P R", "P, R D", "S P G'"]
    B = ["D, G S'", "D, G S'", "G, P D", "G, P D", "R, P D", "P, R D", "D, S G", "P, R D"]
    prog = A + A + B + A + B + A
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1", harp, 0, 0.17, 0.3, 0.4)
        q.notes(i, f"{ROOT[a[0]]}3 {ROOT[a[0]]}3", bass, -1, 0.32, 0, 0.12)
        if i % 2 == 0:
            q.notes(i, f"-1 {d}1 -1 {b}1 -1 {d}1", kalimba, 1, 0.06, -0.45, 0.5)
    q.pads(4, prog[4:], vel=0.21, attack=0.6, bright=1600)
    FLY = "S1 G1 P1 S'3 | D2 P1 G2 -1 | P1 D1 S'1 R'3 | S'5 -1 | G'3 R'2 S'1 | D2 S'1 P2 -1 | G1 P1 D1 R2 G1 | S5 -1"
    HIGH = "G'3 P'2 G'1 | R'2 S'1 D2 -1 | S'3 R'2 S'1 | D5 -1 | P1 D1 S'1 R'2 G'1 | R'2 S'1 D2 -1 | P2 D1 S'2 R'1 | S'5 -1"
    q.breath(8, FLY, vel=0.42)
    q.breath(16, HIGH, vel=0.42)
    q.notes(24, FLY, sant, 0, 0.23, 0.2, 0.35)
    q.breath(24, "-6 | -3 G'1 R'1 S'1 | -6 | -3 P1 D1 S'1 | -6 | -3 R'1 S'1 D1 | -6 | -2 P'4", vel=0.26, pan=-0.3, send=0.6)
    q.breath(32, HIGH, vel=0.43)
    q.notes(32, HIGH, glock, 0, 0.05, 0.35, 0.5)
    q.breath(40, FLY, vel=0.34, send=0.6)
    q.beat(range(4, 44), "D.ng.n", tab, 0.33, 0.1, 0.2)
    q.beat(range(8, 48), "x.xx.x", shake, 0.11, -0.45, 0.08)
    q.beat(range(16, 40), "..o..o", cym, 0.05, 0.5, 0.3)
    return q.render(2.3, 3600), -18.5


def storm():
    """The monsoon wall and the shadow. Raga Megh, the raga of rain: drums first."""
    q = Song(0.21, 8, 32, 41)
    q.drone(0.09, 4)
    A = ["S P R'", "S P R'", "n, m R'", "n, m R'", "m, S m", "m, S m", "P, R n", "S P R'"]
    B = ["n, R m", "n, R m", "R, P n", "R, P n", "m, n R'", "n, m P", "P, R n", "P, R n"]
    prog = A + B + A + B
    for i, c in enumerate(prog):
        a, b, d = c.split()
        r = ROOT[a[0]]
        q.notes(i, f"{r}1 -1 {r}1 {r}1 -1 {r}1 {r}2", bass, -1 if a[0] not in "m" else 0, 0.38, 0, 0.08)
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {a}1 {b}1 {d}1 {b}1", pizz, 0, 0.20, 0.3, 0.2)
    q.pads(4, prog[4:], vel=0.22, attack=0.3, bright=1500)
    RAIN = "S2 R1 m2 P1 n2 | P3 m1 R2 -2 | m1 P1 n2 S'3 -1 | n2 P1 m1 R2 -2 | R1 m1 P1 n1 S'2 R'2 | S'2 n1 P1 m2 -2 | R2 m1 P1 n1 P1 m1 R1 | S6 -2"
    HIGH = "S'3 R'1 m'2 R'2 | n2 S'1 R'1 n2 -2 | P1 n1 S'2 R'3 -1 | S'6 -2 | m'3 R'1 S'2 n2 | P2 n1 S'1 P2 -2 | m1 P1 n1 S'1 R'2 n2 | S'6 -2"
    q.breath(8, RAIN, s.shehnai, 0, 0.22, -0.1, 0.35)
    q.breath(16, HIGH, vel=0.44)
    q.notes(24, RAIN, sitar, 0, 0.26, 0.2, 0.25)
    q.breath(24, "-8 | -4 S'1 R'1 n2 | -8 | -4 P1 n1 S'2 | -8 | -4 R'1 S'1 n2 | -8 | -2 P'6", vel=0.28, pan=-0.3)
    q.beat(range(0, 32), "O..xO.x.", dhol, 0.30, 0, 0.18)
    q.beat([b for b in range(4, 32) if b % 4 == 3], "O.xx O.xx OxOx OOOO", dhol, 0.28, 0.15, 0.2, div=2)
    q.beat(range(4, 32), "nkgn nkgk", tab, 0.24, 0.25, 0.15)
    q.beat(range(8, 32), "..o...o.", claps, 0.14, -0.25, 0.25)
    q.beat(range(0, 32, 4), "o.......", cym, 0.09, 0.4, 0.5)
    return q.render(2.4, 3200), -18


def stars():
    """The star fields: the motif in slow motion, and a great deal of room."""
    q = Song(0.36, 8, 20, 42)
    q.drone(0.09, 4, -1)
    prog = ["S P N", "S P N", "G, N, G", "G, N, G", "M D R'", "M D R'", "D, G N", "P, R N"] * 2 + ["S P N", "G, N, G", "M D R'", "S P N"]
    for i, c in enumerate(prog):
        a, b, d = c.split()
        up = lambda x: (x + "'").replace(",'", "")
        q.notes(i, f"{a}1 {b}1 {d}1 {up(b)}1 {d}1 {up(b)}1 {d}1 {b}1", kalimba, 0, 0.12, 0.35, 0.7)
        q.notes(i, f"-2 {up(d)}1 -3 {up(a)}1 -1", glock, 1, 0.03, -0.5, 0.9)
        q.notes(i, f"{a}8", bass, -1, 0.24, 0, 0.3)
    q.pads(2, prog[2:], octave=0, vel=0.19, attack=1.4, bright=1100, send=0.7)
    q.breath(4, "S2 G1 P1 S'~4 | N3 D1 P2 -2 | M2 D1 N1 R'~3 -1 | S'6 -2 | G'4 R'2 S'2 | N3 D1 P2 -2 | M2 P1 G1 R3 -1 | S6 -2", vel=0.34, send=0.8)
    q.notes(12, "S2 G1 P1 S'4 | N3 D1 P2 -2 | M2 D1 N1 R'3 -1 | S'6 -2", sant, 0, 0.17, -0.2, 0.7)
    q.breath(16, "S'~4 N2 D2 | P~5 -3 | M2 D2 R'3 -1 | S'6 -2", vel=0.32, send=0.9)
    for b in range(0, 20, 4):
        q.add(s.bell(74, 6, 0.10), q.at(b), 0.2, 1, 0.9)
    return q.render(5.0, 3000), -20


def still():
    """World 3. A tanpura and very little else; the motif comes once, unfinished."""
    q = Song(0.5, 8, 15, 43)
    q.drone(0.15, 4, -1)
    q.breath(4, "S4 G4 | P8 | -8", vel=0.20, send=0.9)
    q.breath(9, "P,4 D,4 | S6 -2 | -8", vel=0.18, send=0.9)
    q.notes(7, "-4 P1 -3 | -8", kalimba, 1, 0.07, 0.4, 0.9)
    q.notes(12, "-2 S1 -1 G1 -3 | -8", kalimba, 1, 0.07, -0.4, 0.9)
    return q.render(5.0, 2600), -24


def hush():
    """The Stillness: a tanpura, and a note held longer than is comfortable."""
    q = Song(0.4, 8, 14, 44)
    q.drone(0.14, 4, -1)
    q.pads(2, ["S P S'", "S P S'", "n, m P", "n, m P", "m, S m", "m, S m", "S P S'", "S P S'", "n, m P", "P, R n", "S P S'", "S P S'"],
           octave=-1, vel=0.16, attack=1.8, bright=700, send=0.8)
    q.breath(4, "S~8 | -8 | n,~8 | -8 | P~8 | -4 G4 | S8", vel=0.22, send=0.9)
    return q.render(5.0, 2200), -23


def river():
    """The river court and the treasury. Raga Kafi's bright cousin Khamaj, and a boy with new toys."""
    q = Song(0.20, 8, 36, 45)
    q.drone(0.07, 4)
    A = ["S G P", "S G P", "F, D, S", "F, D, S", "G, B, R", "G, B, R", "S P G'", "P, R G"]
    prog = [c.replace("F", "M").replace("B", "N").replace("G, N, R", "P, N, R") for c in A * 4 + A[:4]]
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {a}1 {d}1 {b}1 {d}1", marimba, 0, 0.17, 0.3, 0.25)
        r = ROOT[a[0]]
        q.notes(i, f"{r}3 {r}1 -2 {r}2", bass, -1, 0.34, 0, 0.1)
    q.pads(8, prog[8:], vel=0.18, attack=0.4, bright=1700)
    RUN = "S1 G1 P1 S'2 P1 G1 P1 | M1 D1 S'2 D1 P2 -1 | P1 N1 R'2 S'1 N2 -1 | D1 P1 M1 G1 R2 -2"
    TOP = "G'2 R'1 S'2 P1 S'2 | D2 S'1 D2 M1 D2 | R'2 S'1 N2 P1 N2 | S'4 -4"
    q.breath(4, RUN, vel=0.42)
    q.notes(8, RUN + " | " + TOP, sant, 0, 0.25, 0.2, 0.3)
    q.breath(16, RUN + " | " + TOP, vel=0.44)
    q.notes(20, TOP, glock, 0, 0.06, 0.35, 0.5)
    q.notes(24, RUN + " | " + TOP, harp, 0, 0.26, -0.2, 0.3)
    q.breath(28, TOP, vel=0.40)
    q.breath(32, RUN, vel=0.36, send=0.5)
    q.beat(range(2, 36), "D.nkD.n.", tab, 0.32, 0.12, 0.18)
    q.beat(range(4, 36), "x.x.x.xx", shake, 0.12, -0.45, 0.08)
    q.beat(range(8, 36), "..o...o.", claps, 0.12, -0.2, 0.25)
    return q.render(2.2, 3600), -18.5


def lamps():
    """The House of Lamps: courteous, slow, and only slightly unnerving."""
    q = Song(0.30, 6, 32, 46)
    q.drone(0.08, 3)
    prog = ["S P S'", "S P S'", "M, D, M", "M, D, M", "R, M D", "P, N, R", "S P G'", "S P G'"] * 4
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {d}1 {b}1 {a}1 {d}1 {b}1", harp, 0, 0.18, 0.25, 0.5)
        q.notes(i, f"{ROOT[a[0]]}4 {ROOT[a[0]]}2", bass, -1, 0.28, 0, 0.15)
    q.pads(2, prog[2:], octave=-1, vel=0.16, attack=0.9, bright=1000, send=0.6)
    TOUR = "P3 D1 P1 M1 | G4 -2 | M3 D1 S'1 D1 | P4 -2 | R3 M1 D2 | N3 D1 P2 | G3 R1 S2 | S4 -2"
    q.breath(8, TOUR, vel=0.38, send=0.6)
    q.notes(16, TOUR, kalimba, 0, 0.2, -0.2, 0.5)
    q.breath(24, TOUR, vel=0.34, send=0.7)
    q.notes(16, "-3 S'1 -1 P1 | -6 | -3 D1 -2 | -6 | -3 M1 -2 | -6 | -3 G1 -2 | -6", glock, 1, 0.05, 0.45, 0.7)
    q.beat(range(8, 32), "D..n..", tab, 0.24, 0.1, 0.35)
    for b in range(0, 32, 8):
        q.add(s.bell(62, 5, 0.14), q.at(b), -0.25, 1, 0.8)
    return q.render(4.0, 2800), -19.5


def forge():
    """The forge and the rainbow gate: anvils in time, and a tune that keeps standing up straighter."""
    q = Song(0.21, 8, 32, 47)
    q.drone(0.06, 4)
    prog = (["S G P", "S G P", "M, D, S", "P, N, R", "S G P", "S G P", "R, M D", "P, N, R"] * 4)
    for i, c in enumerate(prog):
        a, b, d = c.split()
        r = ROOT[a[0]]
        q.notes(i, f"{r}1 -1 {r}1 -1 {r}1 {r}1 -1 {r}1", bass, -1, 0.40, 0, 0.08)
        q.notes(i, f"-1 {b}1 -1 {d}1 -1 {b}1 {d}1 {b}1", pizz, 0, 0.22, 0.3, 0.2)
        for j, (step, m) in enumerate(((2, 86), (5, 81), (6, 86))):     # hammers
            q.add(s.bell(m, 0.5, 0.10 if j else 0.15, True), q.at(i, step), 0.4 - 0.3 * j, 1, 0.25)
    q.pads(8, prog[8:], vel=0.2, attack=0.3, bright=1600)
    MARCH = "S2 G1 P1 S'3 -1 | N1 S'1 R'1 S'1 P3 -1 | D2 S'1 D1 M3 -1 | P1 N1 R'1 N1 P3 -1 | S2 G1 P1 S'2 R'2 | G'3 R'1 S'3 -1 | R'1 S'1 D1 M1 D2 S'2 | N2 R'2 S'3 -1"
    q.breath(4, MARCH.split(" | ")[0] + " | " + " | ".join(MARCH.split(" | ")[1:4]), vel=0.38)
    q.breath(8, MARCH, s.shehnai, 0, 0.18, -0.1, 0.35)
    q.notes(16, MARCH, sant, 0, 0.27, 0.2, 0.25)
    q.breath(24, MARCH, vel=0.44)
    q.notes(24, MARCH, sitar, 0, 0.18, 0.25, 0.25)
    q.beat(range(2, 32), "O..xO.x.", dhol, 0.27, 0, 0.18)
    q.beat(range(4, 32), "D.nkn.nk", tab, 0.22, 0.2, 0.15)
    q.beat(range(8, 32), "x.xxx.xx", shake, 0.11, -0.45, 0.08)
    return q.render(2.2, 3400), -18.2


def sumo():
    """Airavata: a very large animal trying to dance."""
    q = Song(0.20, 8, 32, 48)
    prog = (["S G P", "P, N, R", "S G P", "P, N, R", "M, D, S", "S G P", "R, M D", "P, N, R"] * 4)
    for i, c in enumerate(prog):
        a, b, d = c.split()
        r = ROOT[a[0]]
        q.notes(i, f"{r}2 -2 {r}2 -2", bass, -1, 0.50, 0, 0.1)
        q.notes(i, f"-2 {b}1 {d}1 -2 {b}1 {d}1", pizz, 0, 0.26, 0.3, 0.2)
        q.notes(i, f"-2 {d}2 -2 {d}2", marimba, 0, 0.13, -0.3, 0.25)
    JIG = "P1 S'1 S'1 P1 D1 P1 M1 G1 | R2 G1 M1 P3 -1 | P1 S'1 S'1 P1 D1 S'1 R'2 | N2 D1 N1 P3 -1 | M1 D1 D1 M1 P1 D1 S'2 | G1 P1 P1 G1 M1 G1 S2 | R1 M1 D2 S'1 D1 M2 | P1 N1 R'2 S'3 -1"
    q.notes(0, JIG, marimba, 0, 0.30, 0.1, 0.25)
    q.breath(8, JIG, vel=0.42)
    q.breath(16, JIG, s.shehnai, 0, 0.19, -0.15, 0.3)
    q.notes(16, JIG, glock, 0, 0.05, 0.35, 0.4)
    q.breath(24, JIG, vel=0.42)
    q.notes(24, JIG, sitar, 0, 0.2, 0.25, 0.2)
    q.beat(range(0, 32), "O...O...", dhol, 0.42, 0, 0.2)
    q.beat(range(4, 32), "..xx..xx", dhol, 0.22, 0.2, 0.18)
    q.beat(range(8, 32), "nkgnnkgn", tab, 0.2, 0.25, 0.15)
    q.beat(range(8, 32), "..o...o.", claps, 0.15, -0.25, 0.25)
    return q.render(2.0, 3400), -17.8


def ashram():
    """The Quiet Ashram, not for long: tiptoe pizzicato that keeps breaking into a run."""
    q = Song(0.20, 8, 36, 49)
    A = ["S G P", "S G P", "R, M D", "P, N, R", "S G P", "M, D, S", "P, N, R", "S P S'"]
    prog = A * 4 + A[:4]
    for i, c in enumerate(prog):
        a, b, d = c.split()
        r = ROOT[a[0]]
        q.notes(i, f"{r}2 -1 {r}1 -2 {r}1 -1", bass, -1, 0.34, 0, 0.08)
        q.notes(i, f"-1 {b}1 -1 {d}1 -1 {b}1 -1 {d}1", pizz, 0, 0.25, 0.3, 0.2)
    TIP = "S1 -1 G1 -1 P1 -1 G1 -1 | S'1 N1 D1 P1 M1 G1 R1 -1 | R1 -1 M1 -1 D1 -1 M1 -1 | P1 D1 N1 S'1 R'2 -2"
    RUN = "G'1 R'1 S'1 N1 S'2 P2 | D1 S'1 N1 D1 P2 -2 | M1 P1 D1 N1 S'1 N1 D1 P1 | S'2 P1 S'1 S'2 -2"
    q.notes(0, TIP, kalimba, 0, 0.26, 0.1, 0.3)
    q.breath(4, TIP + " | " + RUN, vel=0.36)
    q.notes(12, TIP + " | " + RUN, marimba, 0, 0.28, -0.15, 0.25)
    q.breath(20, RUN + " | " + TIP, vel=0.42)
    q.notes(20, RUN + " | " + TIP, glock, 0, 0.05, 0.35, 0.4)
    q.notes(28, TIP + " | " + RUN, sant, 0, 0.25, 0.2, 0.25)
    q.breath(32, RUN, vel=0.40)
    q.beat(range(4, 36), "D..nD.n.", tab, 0.3, 0.1, 0.18)
    q.beat(range(12, 36), "x.x.x.xx", shake, 0.11, -0.45, 0.08)
    q.beat(range(20, 36), "..o...o.", claps, 0.12, -0.2, 0.25)
    return q.render(2.0, 3500), -18.8


def walk():
    """The long walk back. Raga Desh, evening; the motif tries to climb and thinks better of it."""
    q = Song(0.40, 6, 24, 50)
    q.drone(0.08, 3)
    prog = ["S P S'", "S P S'", "n, m R'", "n, m R'", "m, S m", "P, R n", "S P S'", "S P S'"] * 3
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1", harp, 0, 0.17, 0.3, 0.45)
        q.notes(i, f"{ROOT[a[0]]}6", bass, -1, 0.26, 0, 0.2)
    q.pads(4, prog[4:], octave=-1, vel=0.17, attack=0.9, bright=1100, send=0.5)
    HOME = "S2 G1 P3 | P2 m1 G3 | R2 m1 P2 n1 | D3 P3 | m2 G1 R3 | R1 m1 P1 n3 | n1 D1 P1 m1 G1 R1 | S6"
    q.breath(2, "S2 G1 P3 | P2 m1 G3", vel=0.32, send=0.6)
    q.breath(8, HOME, vel=0.40, send=0.5)
    q.notes(16, HOME, sant, 0, 0.2, 0.2, 0.4)
    q.breath(18, "-6 | -3 S'3 | n3 D3 | -6 | S'3 n3 | -6", vel=0.26, pan=-0.3, send=0.7)
    q.beat(range(8, 24), "D..n.n", tab, 0.2, 0.1, 0.3)
    return q.render(4.0, 2800), -19.5


def school():
    """The sun's school: a class chanting at a run. One bar is one line of the chant (2.4 s)."""
    q = Song(0.30, 8, 24, 51)
    q.drone(0.08, 4)
    prog = ["S G P", "S G P", "P, R D", "P, R D", "M, D, S", "S G P", "P, R D", "S P S'"] * 3
    for i, c in enumerate(prog):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {a}1 {d}1 {b}1 {d}1", harp, 0, 0.19, 0.3, 0.3)
        r = ROOT[a[0]]
        q.notes(i, f"{r}2 {r}1 {r}1 {r}2 {r}2", bass, -1, 0.36, 0, 0.1)
    q.pads(4, prog[4:], vel=0.2, attack=0.4, bright=1500)
    VERSE = "S1 G1 P2 S'2 -2 | D1 S'1 P2 G2 -2 | R1 P1 D2 R'2 -2 | P1 D1 P1 R1 D2 -2 | M1 D1 S'2 D2 -2 | P1 G1 P1 S'1 G'2 -2 | R'1 D1 P2 R2 -2 | S1 G1 P1 D1 S'2 -2"
    q.breath(0, VERSE, vel=0.36)
    q.notes(8, VERSE, sant, 0, 0.26, 0.2, 0.3)
    q.breath(8, "-6 S'1 S'1 | -6 G1 G1 | -6 R'1 R'1 | -6 D1 D1 | -6 D1 D1 | -6 G'1 G'1 | -6 R1 R1 | -6 S'1 S'1", s.shehnai, 0, 0.14, -0.35, 0.4)
    q.breath(16, VERSE, vel=0.44)
    q.notes(16, VERSE, glock, 0, 0.05, 0.35, 0.5)
    q.beat(range(2, 24), "D.n.D.nk", tab, 0.32, 0.1, 0.18)
    q.beat(range(8, 24), "xxxxxxxx", shake, 0.09, -0.45, 0.08)
    q.beat(range(4, 24), "o...o...", cym, 0.05, 0.4, 0.4)
    return q.render(2.6, 3500), -18.6


def exam():
    """The examination: the Maruti motif at last in full, grown up, with everybody playing."""
    q = Song(0.24, 8, 30, 52)
    q.drone(0.08, 4)
    prog = (["S G P", "S G P", "M, D, S", "P, N, R", "S G P", "M, D, S", "P, N, R", "S P S'"] * 4)[:30]
    for i, c in enumerate(prog):
        a, b, d = c.split()
        r = ROOT[a[0]]
        q.notes(i, f"{r}2 -1 {r}1 {r}2 {r}2", bass, -1, 0.40, 0, 0.1)
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1 {d}1 {b}1", harp, 0, 0.2, 0.3, 0.3)
    q.pads(2, prog[2:], vel=0.25, attack=0.4, bright=1700)
    MOTIF = "S1 G1 P2 S'4 | S'1 N1 D1 P1 G2 -2 | M1 D1 S'2 D2 M2 | P2 N1 R'1 P4 | S1 G1 P2 S'2 G'2 | R'1 S'1 D2 M2 D2 | N1 R'1 G'1 R'1 N2 P2 | S'6 -2"
    q.breath(2, " | ".join(MOTIF.split(" | ")[:4]), vel=0.38)
    q.breath(6, MOTIF, vel=0.42)
    q.notes(14, MOTIF, sant, 0, 0.27, 0.2, 0.3)
    q.breath(14, MOTIF, s.shehnai, 0, 0.18, -0.2, 0.35)
    q.breath(22, MOTIF, vel=0.46)
    q.notes(22, MOTIF, sitar, 0, 0.22, 0.25, 0.25)
    q.notes(22, MOTIF, glock, 0, 0.05, 0.4, 0.5)
    q.beat(range(2, 30), "O..xO.x.", dhol, 0.26, 0, 0.2)
    q.beat(range(6, 30), "D.nkn.nk", tab, 0.24, 0.2, 0.15)
    q.beat(range(14, 30), "..o...o.", claps, 0.13, -0.25, 0.25)
    q.beat(range(6, 30, 4), "o.......", cym, 0.08, 0.4, 0.5)
    return q.render(2.4, 3500), -18


# ------------------------------------------------------------------- films
class Score(Song):
    """Music for one film: cue() moves the clock to a moment in the picture, in seconds.
    It plays once, so nothing folds back from the end to the start."""
    def __init__(self, seconds, number):
        super().__init__(1.0, 1, 1, number)
        Mix.__init__(self, seconds)
        self.start = 0.0

    def cue(self, start, step, per_bar=6):
        self.start, self.step, self.per_bar = start, step, per_bar

    def at(self, bar, step=0.0):
        return self.start + (bar * self.per_bar + step) * self.step

    def play(self, room_len, dark, cuts):
        """cuts: (from, to, back) fades to nothing between from and to, and returns at back."""
        out = self.render(room_len, dark, fold=False)[:self.n]
        t = np.arange(self.n) / SR
        for a, b, back in cuts:
            out *= np.where(t < back, np.clip((b - t) / (b - a), 0, 1), 1)[:, None] ** 1.5
        return out


def film2():
    """The thunderbolt. It opens on the whole motif, S G P S'. The bolt takes the music away,
    and at the end the motif is tried once more and stops one note short."""
    q = Score(48, 60)
    # 0.0 before the sun: pure joy
    q.cue(0, 0.2)
    for i, c in enumerate(["S G P", "D, S G", "P, R D", "S G P"]):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1", harp, 0, 0.24, 0.3, 0.35)
        q.notes(i, f"{ROOT[a[0]]}3 {ROOT[a[0]]}3", bass, -1, 0.34, 0, 0.1)
        q.notes(i, f"-1 {d}1 -1 {b}1 -1 {d}1", marimba, 0, 0.16, -0.35, 0.2)
    q.pads(0, ["S G P", "D, S G", "P, R D", "S G P"], vel=0.2, attack=0.3, bright=1800)
    JOY = "S1 G1 P1 S'3 | D1 S'1 R'1 G'3 | R'1 G'1 R'1 S'1 D1 P1 | S'5 -1"
    q.breath(0, JOY, vel=0.44)
    q.notes(0, JOY, glock, 0, 0.06, 0.35, 0.5)
    q.beat(range(4), "D.ng.n", tab, 0.3, 0.1, 0.2)
    q.beat(range(4), ".xx.xx", shake, 0.11, -0.45, 0.08)
    # 4.8 Surya: large, slow and charmed
    q.cue(4.8, 0.4)
    q.add(s.bell(62, 5, 0.22), q.at(0), 0, 1, 0.6)
    q.pads(0, ["S G P", "P, R D"], vel=0.32, attack=0.5, bright=1500)
    q.notes(0, "S1 P1 S'1 G'1 S'1 P1 | P,1 R1 D1 R'1 D1 R1", sant, 0, 0.18, 0.3, 0.4)
    q.breath(0, "G~3 P2 G1 | R3 S2 -1", octave=0, vel=0.36)
    q.notes(1, "-3 P'0.5 S''0.5 -2", glock, 0, 0.07, -0.3, 0.6)
    # 9.6 Rahu tells tales: tiptoe pizzicato and a whine; he looks round, and it stops
    q.cue(9.6, 0.2)
    q.notes(0, "S1 -1 g1 -1 S1 -1 | n,1 -1 R1 -1 n,1 -1", pizz, -1, 0.42, -0.1, 0.2)
    q.notes(0, "-1 P1 -1 P1 -1 P1 | -1 m1 -1 m1 -1 m1", pizz, 0, 0.22, 0.3, 0.2)
    q.breath(0, "P2 m~1 g~2 -1 | m2 g~1 R~2 -1 | g2 R~1 S~2 -1", vel=0.38, pan=-0.15, send=0.3)
    q.notes(2, "S1 -1 g1 -1 S1 -1 | d,1 d,1 d,1 S1 -2", pizz, -1, 0.40, -0.1, 0.2)
    # 14.4 Indra does not want to
    q.cue(14.4, 0.4)
    q.pads(0, ["S, P, g", "d, S g", "P, R n"], octave=0, vel=0.27, attack=1.2, bright=1000, send=0.5)
    q.breath(0, "P3 m~1 g2 | R~2 g1 d,3", vel=0.34, send=0.55)
    q.beat(range(3), "o..o..", lambda c, v: s.frame(v), 0.34, 0, 0.4)
    q.add(s.strings([SA + x for x in (12, 15, 19)], 2.6, 0.50, 2.3, 2600), 19.2, 0, 1, 0.5)
    q.add(s.strings([SA + x for x in (24, 27)], 1.9, 0.34, 1.7, 3200), 19.9, 0, 1, 0.5)
    # 21.65 the bolt. Nothing at all until he is seen falling
    q.cue(25.0, 0.55)
    q.breath(0, "S'~4 n2 | P~3 g3", vel=0.11, send=0.95)
    q.notes(0, "-3 g'1 -2 | -2 R'1 -3", kalimba, 0, 0.09, 0.4, 0.95)
    # 31.2 the wind finds him
    q.cue(31.2, 0.4)
    for t in (31.2, 33.6, 36.0):
        q.add(s.pluck("tanpura", SA - 12, 4.5, 0.17), t, -0.2, 1, 0.5)
    q.add(s.strings([SA - 12, SA - 5, SA + 3], 6.6, 0.15, 2.4, 800), 31.4, 0, 1, 0.7)
    q.breath(1, "g3 R~3 | S5 -1", vel=0.13, send=0.8)
    # 38.4 the motif, one note short; the picture stops at 42.0
    q.cue(38.9, 0.8)
    q.notes(0, "S1 G1 P1", kalimba, 0, 0.22, 0, 0.7)
    q.notes(0, "S1 G1 P1", harp, -1, 0.14, 0, 0.7)
    return q.play(4.0, 2900, [(21.62, 21.72, 24.9), (41.3, 42.1, 99)]), -19.5


def film3():
    """Breathe. Almost nothing, for as long as he is not breathing. His first breath is the
    note that was missing at the end of film 2."""
    q = Score(48, 61)
    for t, v in ((0.05, 0.15), (3.6, 0.09), (7.2, 0.13), (12.0, 0.10)):
        q.add(s.pluck("tanpura", SA - 12, 5.5, v), t, -0.2, 1, 0.6)
    q.add(s.strings([SA - 24, SA - 17], 9.0, 0.09, 3.5, 600), 2.0, 0, 1, 0.8)
    q.cue(8.4, 0.4)
    q.breath(0, "P,3 n,~2 P,3", vel=0.17, send=0.9)
    # 13.2 the three notes again, and the gap after them
    q.cue(13.2, 0.8)
    q.notes(0, "S1 G1 P1", kalimba, 0, 0.13, 0, 0.8)
    # 16.8 Brahma kneels, and the light comes up under his hand
    q.cue(16.8, 0.4)
    q.add(s.bell(62, 5.5, 0.13), 18.4, 0.1, 1, 0.8)
    q.add(s.strings([SA - 12, SA - 5], 7.0, 0.15, 3.0, 900), 17.0, 0, 1, 0.6)
    q.add(s.strings([SA, SA + 4, SA + 7], 5.2, 0.17, 4.2, 1300), 18.8, 0, 1, 0.6)
    q.notes(1, "S1 G1 P1 G1 S1 G1 | S1 G1 P1 G1 P1 -1", harp, 0, 0.10, 0.25, 0.7)
    # 24.0 silence. 25.8 one breath: the fourth note
    n = int(1.5 * SR)
    air = s.band(s.noise(n), 500, 3200) * np.sin(np.linspace(0, np.pi, n)) ** 2
    q.add(air * 0.22, 25.45, 0, 1, 0.5)
    q.cue(26.0, 0.4)
    q.breath(0, "S'~7", vel=0.40, send=0.7)
    q.add(s.strings([SA - 12, SA - 5, SA, SA + 4], 3.1, 0.36, 2.2, 1900), 26.1, 0, 1, 0.5)
    q.add(s.bell(74, 4.5, 0.10), 26.0, 0.2, 1, 0.7)
    # 28.8 the forest is a picture; at 29.8 it moves
    q.cue(29.8, 0.1, 8)
    q.notes(0, "S1 G1 P1 N1 S'1 G'1 P'1 N'1 | S''1 N'1 P'1 G'1 R'1 S'1 N1 P1", harp, 0, 0.24, 0.3, 0.5)
    q.notes(1, "S''1 P'1 N'1 G'1 P'1 R'1 G'1 S'1 | N1 R'1 P1 N1 G1 P1 R1 S1", sant, 0, 0.17, -0.3, 0.5)
    q.cue(30.0, 0.3)
    q.pads(0, ["S G P", "P, R N"], vel=0.32, attack=0.3, bright=2000)
    q.breath(0, "S1 G1 P1 S'3 | N1 S'1 R'1 G'3", vel=0.44)
    q.notes(0, "S6 | P,6", bass, -1, 0.40, 0, 0.15)
    # 34.58 the hand comes down
    q.cue(34.58, 0.2375, 8)
    q.beat([0, 1], "O.xOO.x.", dhol, 0.46, 0, 0.2)
    q.beat([0, 1], "D.nkn.nk", tab, 0.28, 0.2, 0.15)
    q.beat([0, 1], "o.x.o.x.", cym, 0.12, 0.4, 0.3)
    q.beat([0, 1], "..o...o.", claps, 0.20, -0.25, 0.25)
    TURN = "S'1 N1 P1 G1 P1 N1 S'2 | R'1 S'1 N1 P1 S'2 -2"
    q.breath(0, TURN, s.shehnai, 0, 0.24, -0.15, 0.3)
    q.notes(0, TURN, marimba, 0, 0.26, 0.25, 0.2)
    q.notes(0, "S2 P,1 S2 P,1 S2 | P,2 R1 P,2 S1 S2", bass, -1, 0.44, 0, 0.1)
    # 38.4 my face hurts
    q.cue(38.4, 0.4)
    q.notes(0, "S1 P1 G'2 P2 | D,1 G1 S'2 G2", harp, 0, 0.20, 0.2, 0.5)
    q.pads(0, ["S G P", "D, S G"], vel=0.18, attack=0.8, bright=1100, send=0.5)
    q.breath(0, "-1 G2 R1 G2 | P2 G1 R2 -1", vel=0.33, send=0.5)
    # 43.2 every tree
    q.cue(43.2, 0.4)
    q.pads(0, ["S G P", "S G P"], vel=0.40, attack=0.35, bright=2300)
    q.add(s.strings([SA + 12, SA + 16, SA + 19], 4.6, 0.20, 1.2, 2800), 43.3, 0, 1, 0.4)
    q.breath(0, "S1 G1 P1 S'3 | G'2 R'1 S'3", vel=0.48)
    q.notes(0, "S1 G1 P1 S'3 | G'2 R'1 S'3", glock, 0, 0.07, 0.35, 0.5)
    q.notes(0, "S0.5 G0.5 P0.5 S'0.5 P0.5 G0.5 P0.5 S'0.5 G'0.5 S'0.5 P0.5 G0.5 | S0.5 G0.5 P0.5 S'0.5 G'0.5 P'0.5 S''3", sant, 0, 0.18, -0.3, 0.4)
    q.notes(0, "S3 P,3 | S6", bass, -1, 0.46, 0, 0.15)
    q.beat([0, 1], "O..O..", dhol, 0.30, 0, 0.3)
    q.add(s.bell(62, 4.5, 0.22), 45.6, 0, 1, 0.6)
    return q.play(3.4, 3300, [(23.7, 24.1, 25.4), (47.3, 48.0, 99)]), -18.5


def film4():
    """A name. The gods are enormous and he is not. Ha-nu-man is three strokes of a drum, and
    his mother's last note is a question."""
    q = Score(48, 62)
    # 0.0 a hall built for giants, and very small feet
    q.cue(0, 0.4)
    q.add(s.bell(62, 5, 0.20), 0.1, 0, 1, 0.6)
    q.pads(0, ["S P S'", "P, R P"], vel=0.34, attack=0.4, bright=1700)
    q.beat([0, 1], "O..O..", dhol, 0.26, 0, 0.4)
    q.breath(0, "S'3 P1 S'2 | R'3 P3", s.shehnai, 0, 0.20, -0.2, 0.45)
    q.notes(0, "-1 S'0.5 G'0.5 P'1 -1 G'0.5 P'0.5 S'1 | -1 R'0.5 P'0.5 N'1 -1 P'0.5 R'0.5 P'1", kalimba, 0, 0.17, 0.35, 0.3)
    # 4.8 Brahma's blessing, with petals
    q.cue(4.8, 0.4)
    q.pads(0, ["S G P", "D, S G"], vel=0.26, attack=0.7, bright=1300, send=0.5)
    q.breath(0, "G~3 P3 | D2 P1 G3", vel=0.36, send=0.55)
    q.notes(0, "-1 S''1 -1 P'1 -1 G'1 | -1 D'1 -1 S''1 -1 P'1", glock, 0, 0.055, 0.35, 0.7)
    # 9.6 a spark of the sun; then he hears the word lessons
    q.cue(9.6, 0.2)
    q.notes(0, "S1 G1 P1 S'1 G'1 P'1 | P1 S'1 G'1 P'1 S''2", harp, 0, 0.21, 0.3, 0.45)
    q.add(s.bell(74, 4, 0.10), 10.6, 0.2, 1, 0.7)
    q.pads(0, ["S G P"], every=3, vel=0.24, attack=0.6, bright=1700)
    q.breath(0, "S'5 N1 | P5 -1", vel=0.36, send=0.5)
    q.notes(2, "-2 P,1 P,1 P,1 P,1 | m,1 -1 m,1 -1 g,1 -1", pizz, 0, 0.34, -0.15, 0.2)
    # 14.4 a king takes off his crown. It touches the step at 17.1
    q.cue(14.4, 0.45)
    q.pads(0, ["S, P, g"], octave=0, vel=0.22, attack=1.0, bright=900, send=0.5)
    q.breath(0, "P2 m~1 g2 R~1", vel=0.28, send=0.6)
    q.add(s.frame(0.30), 17.1, 0, 1, 0.5)
    q.add(s.bell(50, 4.5, 0.12), 17.1, 0, 1, 0.7)
    q.add(s.strings([SA - 12, SA - 5, SA], 2.6, 0.18, 0.9, 900), 17.2, 0, 1, 0.5)
    # 19.2 the name: his motif, slowly, in the hands of a king
    q.cue(19.2, 0.6)
    q.pads(0, ["S P G'", "D, S G"], vel=0.27, attack=1.0, bright=1500, send=0.45)
    q.notes(0, "S1 G1 P1 G1 P1 G1 | D,1 S1 G1 S1 G1 P1", harp, 0, 0.16, 0.3, 0.5)
    q.breath(0, "S2 G1 P3 | N2 D1 S'~3", vel=0.38, send=0.5)
    q.add(s.strings([SA + 12, SA + 16, SA + 19], 3.4, 0.24, 2.6, 2500), 22.9, 0, 1, 0.45)
    # 26.8 Ha, nu, man; 28.5 the grin
    for t, m, c in ((26.75, 0, "O"), (27.25, 4, "O"), (27.75, 7, "O")):
        q.add(s.dhol(c, 0.34), t, 0, 1, 0.2)
        q.add(pizz(SA + m, 0.5, 0.42), t, 0.1, 1, 0.25)
        q.add(marimba(SA + m, 0.5, 0.30), t, -0.1, 1, 0.25)
    q.cue(28.5, 0.225)
    GRIN = "S1 G1 P1 S'3 | N1 S'1 R'1 S'2 -1"
    q.breath(0, GRIN, vel=0.44)
    q.notes(0, GRIN, glock, 0, 0.07, 0.35, 0.4)
    q.pads(0, ["S G P", "P, R N"], vel=0.30, attack=0.2, bright=2000)
    q.beat([0, 1], "D.nkn.", tab, 0.30, 0.1, 0.2)
    q.notes(0, "S3 S3 | P,3 P,2 -1", bass, -1, 0.36, 0, 0.1)
    # 31.2 his mother, running
    q.cue(31.2, 0.2)
    for i, c in enumerate(["S G P", "D, S G", "R M D", "P, R N"]):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1", harp, 0, 0.23, 0.3, 0.3)
        q.notes(i, f"{ROOT[a[0]]}3 {ROOT[a[0]]}3", bass, -1, 0.36, 0, 0.1)
    q.pads(0, ["S G P", "D, S G", "R M D", "P, R N"], vel=0.24, attack=0.25, bright=1800)
    q.breath(0, "G'2 R'1 S'3 | G'2 P'1 G'3 | R'1 G'1 R'1 S'1 N1 D1 | N1 S'1 R'3 -1", vel=0.44)
    q.beat(range(4), "D.ng.n", tab, 0.32, 0.1, 0.2)
    q.beat(range(4), ".xx.xx", shake, 0.12, -0.45, 0.08)
    # 36.0 everything! 38.6 the flowerpot
    q.cue(36.0, 0.3)
    q.breath(0, "S1 G1 P1 S'4", s.shehnai, 0, 0.28, -0.1, 0.3)
    q.notes(0, "S1 G1 P1 S'4", marimba, 0, 0.28, 0.2, 0.2)
    q.pads(0, ["S G P"], vel=0.38, attack=0.15, bright=2200)
    q.beat([0], "O.OOx.", dhol, 0.42, 0, 0.2)
    q.beat([0], "o..o..", cym, 0.12, 0.4, 0.4)
    q.cue(37.9, 0.1)
    q.notes(0, "P'1 G'1 R'1 S'1 N1 P1", pizz, 0, 0.32, 0.35, 0.15)
    q.add(s.dhol("O", 0.34), 38.6, 0.3, 1, 0.15)
    q.cue(39.3, 0.25)
    q.notes(0, "P1 -1 S1 -3", pizz, 0, 0.34, 0.1, 0.25)
    # 40.8 the hug; at 44.4 she sees the size of it
    q.cue(40.8, 0.4)
    q.notes(0, "S1 G1 P1 G'1 P1 G1 | D,1 S1 G1 -3", harp, 0, 0.19, 0.2, 0.5)
    q.pads(0, ["S G P"], vel=0.20, attack=0.7, bright=1200, send=0.5)
    q.breath(0, "G2 R1 G2 P1 | G2 -4", vel=0.35, send=0.55)
    q.add(s.strings([SA - 17, SA - 9, SA - 2], 3.4, 0.24, 1.3, 1000), 44.2, 0, 1, 0.6)
    q.breath(1, "-4 m~2 | R~4 -2", vel=0.24, send=0.8)
    return q.play(3.2, 3200, [(47.2, 48.0, 99)]), -18.5


def film5():
    """Until someone reminds you. As the light leaves him his motif loses a note at a time.
    The one that goes first, high Sa, is the star; he gets it back when he takes her hand."""
    q = Score(48, 63)
    # 0.0 dusk, and five old men who are not angry
    q.cue(0, 0.4)
    for t in (0.05, 2.4, 4.8, 7.2):
        q.add(s.pluck("tanpura", SA - 12, 4.5, 0.15), t, -0.2, 1, 0.45)
    q.pads(0, ["S P g'", "d, S g", "m, S d", "P, R n"], vel=0.20, attack=1.0, bright=950, send=0.5)
    q.breath(0, "P2 m~1 g~3 | R2 g1 S3 | m2 g~1 R~3 | n,2 R1 S3", vel=0.32, send=0.6)
    # 9.6 it goes: S G P S', then S G P, then S G, then S
    for t, line in ((9.8, "S1 G1 P1 S'3"), (11.7, "S1 G1 P1 -3"), (13.3, "S1 G1 -4"), (15.0, "S1 -5")):
        q.cue(t, 0.32)
        q.notes(0, line, kalimba, 0, 0.24, -0.1, 0.7)
        q.notes(0, line, glock, 0, 0.07, 0.3, 0.8)
    q.add(s.strings([SA + 12, SA + 19], 4.6, 0.13, 2.0, 2400), 9.7, 0.2, 1, 0.8)
    q.add(s.bell(86, 3.5, 0.07, True), 14.4, 0.4, 1, 0.9)        # his fingers reach the last spark
    # 16.8 he tries to hum it, and cannot find the end
    q.cue(17.3, 0.4)
    q.notes(0, "S1 G1 -2 S1 R1 | -6", pizz, 0, 0.30, 0, 0.35)
    q.breath(1, "G1 R~3 -2", vel=0.24, send=0.7)
    # 21.6 for ever?
    q.cue(21.6, 0.4)
    q.add(s.pluck("tanpura", SA - 12, 5, 0.13), 21.7, -0.2, 1, 0.5)
    q.pads(0, ["n, m R'"], every=2, vel=0.15, attack=1.6, bright=900, send=0.6)
    q.breath(0, "-1 m2 g~1 R~4", vel=0.28, send=0.7)
    # 26.4 until; the star is out at 31.2
    q.cue(26.4, 0.4)
    q.pads(0, ["d, S g", "n, R m"], vel=0.22, attack=0.8, bright=1200, send=0.5)
    q.breath(0, "g2 R1 g3 | m2 g1 m3", vel=0.32, send=0.55)
    q.add(s.strings([SA - 12, SA - 5, SA + 4, SA + 12], 3.2, 0.28, 1.0, 1900), 31.0, 0, 1, 0.5)
    q.add(s.bell(74, 4, 0.13), 31.2, 0.2, 1, 0.8)
    q.add(s.bar("glock", SA + 24, 0.22), 31.2, 0.3, 1, 0.9)
    q.add(s.bar("glock", SA + 24, 0.12), 32.4, 0.3, 1, 0.9)
    # 33.6 two people walking; at 35.7 one of them stops
    q.cue(33.6, 0.35)
    q.notes(0, "S1 P1 G'1 P1 S'1 P1", harp, 0, 0.18, 0.2, 0.45)
    q.notes(0, "S3 P,3", bass, -1, 0.26, 0, 0.2)
    q.cue(36.0, 0.45)
    q.breath(0, "S1 G1 P~2 -1", vel=0.28, send=0.65)
    # 38.4 her answer. He takes her hand at 43.4, and the motif is whole
    q.cue(38.4, 0.4)
    for i, c in enumerate(["S P G'", "D, G S'"]):
        a, b, d = c.split()
        q.notes(i, f"{a}1 {b}1 {d}1 {b}1 {d}1 {b}1", harp, 0, 0.20, 0.25, 0.45)
        q.notes(i, f"{ROOT[a[0]]}6", bass, -1, 0.28, 0, 0.2)
    q.pads(0, ["S P G'", "D, G S'"], vel=0.22, attack=0.8, bright=1300, send=0.45)
    q.breath(0, "G2 R1 G3 | P2 G1 R2 -1", vel=0.38, send=0.5)
    q.cue(43.4, 0.4)
    q.notes(0, "S1 G1 P1 S'1 P1 G1 | S'1 P1 G1 S2 -1", harp, 0, 0.20, 0.25, 0.5)
    q.breath(0, "S1 G1 P1 S'~5", vel=0.40, send=0.6)
    q.add(s.strings([SA - 12, SA - 5, SA + 4, SA + 7], 3.6, 0.30, 0.9, 1600), 43.5, 0, 1, 0.5)
    q.add(s.bar("glock", SA + 24, 0.20), 46.4, 0.3, 1, 0.9)      # the star is still there
    return q.play(3.8, 2900, [(16.0, 16.8, 17.0), (47.3, 48.0, 99)]), -19.5


def film6():
    """The fee. Sunset, home, and then years later. The star of film 5 comes down with the
    last note of his motif, and the music stops on a breath in."""
    q = Score(48, 64)
    # 0.0 the last day of term: the chariot comes to rest
    q.cue(0, 0.4)
    q.pads(0, ["S G P", "P, R N"], vel=0.32, attack=0.5, bright=2000)
    q.notes(0, "S1 G1 P1 S'1 P1 G1 | P,1 R1 P1 N1 P1 R1", harp, 0, 0.22, 0.25, 0.45)
    q.breath(0, "G2 P1 S'3 | N2 P1 R3", s.shehnai, 0, 0.22, -0.1, 0.4)
    q.notes(0, "S6 | P,6", bass, -1, 0.40, 0, 0.15)
    # 4.8 a small, polite argument: he says it, the sun waves it off, he says it again
    q.cue(4.8, 0.4)
    q.notes(0, "S1 -1 G1 -1 P1 -1 | G1 -1 S2 -2", pizz, 0, 0.32, 0, 0.3)
    q.notes(0, "S,3 P,3 | S,6", bass, 0, 0.22, 0, 0.15)
    q.cue(9.6, 0.4)
    q.pads(0, ["m, D S'", "S G P"], vel=0.22, attack=0.6, bright=1500, send=0.45)
    q.breath(0, "D1 P1 m1 G3 | R1 G1 S4", vel=0.36, send=0.45)
    q.cue(14.4, 0.4)
    q.notes(0, "S1 -1 G1 -1 P2 | S1 -1 S3 -1", pizz, 0, 0.38, 0, 0.25)
    q.notes(0, "S1 -1 G1 -1 P2 | S1 -1 S3 -1", bass, 0, 0.28, 0, 0.15)
    # 19.2 he laughs, and every cloud turns gold
    q.cue(19.3, 0.1, 8)
    q.notes(0, "S1 G1 P1 N1 S'1 G'1 P'1 N'1 | S''1 N'1 P'1 G'1 R'1 S'1 N1 P1", harp, 0, 0.24, 0.3, 0.5)
    q.notes(0, "S'1 G'1 P'1 S''1 P'1 G'1 S'1 P1 | S'1 G'1 P'1 S''4 -1", sant, 0, 0.17, -0.3, 0.5)
    q.cue(19.4, 0.4)
    q.pads(0, ["S G P"], vel=0.42, attack=0.3, bright=2400)
    q.notes(0, "S6", bass, -1, 0.46, 0, 0.15)
    q.breath(0, "S'1 N1 P1 S'3", s.shehnai, 0, 0.24, -0.1, 0.4)
    q.cue(21.8, 0.4)
    q.pads(0, ["m, D S'", "S G P"], vel=0.28, attack=0.7, bright=1500, send=0.45)
    q.breath(0, "D2 P1 S'3 | P1 G1 S4", vel=0.38, send=0.5)
    q.add(s.bell(62, 4.5, 0.15), 23.2, 0, 1, 0.7)                # the hand on his head
    # 26.4 home: the tune of the first clearing, very small
    q.cue(26.4, 0.4)
    q.add(s.pluck("tanpura", SA - 12, 5, 0.13), 26.45, -0.2, 1, 0.5)
    q.add(s.pluck("tanpura", SA - 12, 5, 0.12), 30.0, -0.2, 1, 0.5)
    q.notes(0, "S1 G1 P1 S'3 | P1 G1 R1 S3 | G1 R1 S4", kalimba, 0, 0.25, 0.1, 0.55)
    q.pads(1, ["S G P", "S G P"], vel=0.17, attack=1.0, bright=1100, send=0.5)
    q.breath(1, "-2 S1 G1 R2 | S5 -1", vel=0.26, send=0.6)
    # 33.6 years later. The low end of the same tune, and it does not finish
    q.cue(33.6, 0.4)
    q.add(s.strings([SA - 24, SA - 17], 7.0, 0.20, 1.8, 600), 33.6, 0, 1, 0.7)
    q.breath(0, "S,2 G,1 P,3 | -6 | -1 S,1 G,1 P,~3", vel=0.30, send=0.8)
    # 41.0 the star is coming down
    q.add(s.strings([SA - 24, SA - 12], 3.2, 0.16, 1.4, 700), 40.9, 0, 1, 0.6)
    q.cue(41.0, 0.55, 4)
    q.notes(0, "S1 G1 P1 -1", glock, 0, 0.10, 0.4, 0.9)
    # 43.2 it lands: the note that was missing
    q.add(s.bar("glock", SA + 24, 0.24), 43.2, 0.25, 1, 0.9)
    q.add(s.bell(74, 3.6, 0.16), 43.2, 0.15, 1, 0.8)
    q.add(s.strings([SA - 24, SA - 12, SA - 5], 3.9, 0.34, 3.0, 1500), 43.3, 0, 1, 0.4)
    q.add(s.strings([SA, SA + 4, SA + 7], 3.0, 0.34, 2.6, 2300), 44.2, 0, 1, 0.4)
    q.cue(44.4, 0.4, 8)
    q.breath(0, "S1 G1 P4 -2", vel=0.46, send=0.5)
    q.beat([0], "O..O.OOO", dhol, 0.42, 0, 0.25)
    # one breath in, and black
    n = int(1.7 * SR)
    air = s.band(s.noise(n), 400, 3600) * np.linspace(0, 1, n) ** 2
    q.add(air * 0.30, 45.3, 0, 1, 0.2)
    return q.play(3.4, 3200, [(46.96, 47.04, 99)]), -18.5


# ---------------------------------------------------------------- ambience
def chirp(kind):
    r = s.rng
    if kind == "koel":                            # rising two-note call
        t = s.tt(0.55)
        f = 900 + 520 * np.clip(t / 0.4, 0, 1) ** 2
        e = np.where(t < 0.1, np.sin(np.pi * t / 0.1), np.sin(np.pi * np.clip((t - 0.14) / 0.41, 0, 1)))
    elif kind == "trill":
        t = s.tt(r.uniform(0.35, 0.7))
        f = r.uniform(2900, 4200) + 350 * np.sin(s.TAU * r.uniform(14, 22) * t)
        e = np.sin(np.pi * t / t[-1]) * (0.6 + 0.4 * np.sin(s.TAU * 18 * t))
    else:                                         # a dropping peep
        t = s.tt(r.uniform(0.08, 0.15))
        f = r.uniform(3200, 5200) * (1 - 0.25 * t / t[-1])
        e = np.sin(np.pi * t / t[-1])
    ph = s.TAU * np.cumsum(f) / SR
    return (np.sin(ph) + 0.1 * np.sin(2 * ph)) * e


def bed(q, a, b, level, wobble=0.35):
    """Stereo filtered noise whose level drifts in whole cycles, so it loops."""
    n = q.n
    t = np.arange(n) / SR
    for ch in range(2):
        x = np.fft.rfft(s.noise(n))
        f = np.fft.rfftfreq(n, 1 / SR)
        x *= 1 / (1 + (a / np.maximum(f, 1)) ** 4) / (1 + (f / b) ** 4) / np.sqrt(np.maximum(f, 30) / 300)
        y = np.fft.irfft(x, n)
        y /= y.std()
        drift = 1 + wobble * (np.sin(s.TAU * 2 * t / q.length + ch) + 0.6 * np.sin(s.TAU * 5 * t / q.length + 2 * ch)) / 1.6
        q.dry[:n, ch] += y * drift * level


def birds(q, counts, level):
    for kind, count in counts.items():
        for _ in range(count):
            t, pan = s.rng.uniform(0, q.length), s.rng.uniform(-0.9, 0.9)
            for k in range(int(s.rng.integers(1, 4))):
                q.add(chirp(kind), t + k * s.rng.uniform(0.2, 0.7), pan, level * s.rng.uniform(0.3, 1), 0.8)


def crickets(q, level):
    for v, pan in enumerate((-0.7, 0.6)):
        t, period = 0.2 * v, q.length / (30 + 7 * v)
        while t < q.length - 0.3:
            k = s.tt(0.26)
            q.add(np.sin(s.TAU * (4300 + 330 * v) * k) * (0.5 - 0.5 * np.cos(s.TAU * 31 * k)) * np.sin(np.pi * k / 0.26), t, pan, level, 0.3)
            t += period


def drops(q, count, level):
    for _ in range(count):
        t = s.tt(0.16)
        f0 = s.rng.uniform(600, 1500)
        f = f0 * (1 + 1.1 * (t / 0.16) ** 2)
        q.add(np.sin(s.TAU * np.cumsum(f) / SR) * np.exp(-t * 34), s.rng.uniform(0, q.length), s.rng.uniform(-0.9, 0.9),
              level * s.rng.uniform(0.3, 1), 1.0)


def amb_jungle():
    s.seed(30)
    q = Mix(27)
    bed(q, 250, 1800, 0.030)
    birds(q, {"koel": 3, "trill": 9, "peep": 16}, 0.10)
    crickets(q, 0.012)
    return q.render(1.6, 3500), -30


def amb_lake():
    s.seed(31)
    q = Mix(27)
    bed(q, 300, 2600, 0.035, 0.6)
    bed(q, 90, 380, 0.030, 0.7)
    drops(q, 46, 0.09)
    birds(q, {"trill": 4, "peep": 9}, 0.07)
    return q.render(1.8, 3500), -30


def amb_wind():
    s.seed(32)
    q = Mix(27)
    bed(q, 160, 700, 0.07, 0.8)
    bed(q, 700, 2400, 0.018, 0.9)
    crickets(q, 0.018)
    birds(q, {"koel": 3, "peep": 5}, 0.05)
    return q.render(2.2, 3000), -30


def amb_cave():
    s.seed(33)
    q = Mix(27)
    bed(q, 45, 170, 0.07, 0.6)
    bed(q, 300, 900, 0.010, 0.8)
    drops(q, 26, 0.16)
    return q.render(4.5, 2600), -31


def amb_rain():
    s.seed(34)
    q = Mix(27)
    bed(q, 900, 5200, 0.045, 0.35)
    bed(q, 60, 260, 0.05, 0.8)
    drops(q, 40, 0.05)
    return q.render(1.6, 5000), -29


TRACKS = {f.__name__.replace("amb_", "amb-"): f for f in
          (title, leap, lake, banyan, temple, court, boss, story, sky, storm, stars, still, hush,
           river, lamps, forge, sumo, ashram, walk, school, exam, film2, film3, film4, film5, film6,
           amb_jungle, amb_lake, amb_wind, amb_cave, amb_rain)}


def loudness(path):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True, stdin=subprocess.DEVNULL).stderr
    return float(log.rsplit("I:", 1)[1].split("LUFS")[0])


def write(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def export(name):
    loop, target = TRACKS[name]()
    tmp = OUT / f"{name}.wav"
    loop = loop / np.abs(loop).max() * 0.7
    write(tmp, loop)
    loop *= 10 ** ((target - loudness(tmp)) / 20)
    knee = 0.6                                    # catch only the peaks
    over = np.abs(loop) > knee
    loop[over] = np.sign(loop[over]) * (knee + 0.3 * np.tanh((np.abs(loop[over]) - knee) / 0.3))
    pad = int(PAD * SR)
    write(tmp, np.concatenate([loop[-pad:], loop, loop[:pad]]))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-c:a", "aac", "-b:a",
                    "80k" if name.startswith("amb-") else "144k", "-movflags", "+faststart", str(OUT / f"{name}.m4a")],
                   check=True, stdin=subprocess.DEVNULL)
    tmp.unlink()
    return (f"{name:11s} {len(loop) / SR:9.4f} s  {target} LUFS  peaks shaped {over.mean() * 100:.2f}%  "
            f"{(OUT / f'{name}.m4a').stat().st_size // 1024} KB")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(8) as pool:
        for line in pool.map(export, sys.argv[1:] or TRACKS):
            print(line, flush=True)
