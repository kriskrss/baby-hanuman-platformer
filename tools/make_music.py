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


def real(q, name, vel, hp, lp, rate=1.0):
    """A recording laid end to end around the loop, each piece melting into the next, twice over for width."""
    from foley import rec
    x = rec(name, rate, hp, lp)
    x = x / np.sqrt((x ** 2).mean()) * 0.12 * vel
    n = max(1, round(q.n / SR / (len(x) / SR * 0.7)))
    step = q.n / SR / n                           # a whole number of pieces, so the loop has no seam
    fade = np.clip(len(x) / SR - step, 0.05, 2.5)
    t = np.arange(len(x)) / SR
    x = x * np.sqrt(np.clip(t / fade, 0, 1) * np.clip((t[-1] - t) / fade, 0, 1))
    for side, shift in ((-0.7, 0), (0.7, 0.5)):
        for i in range(n):
            q.add(x, (i + shift) * step, side, 1, 0.15)


def amb_jungle():
    s.seed(30)
    q = Mix(27)
    real(q, "muse-jungle", 0.5, 150, 6500)
    bed(q, 250, 1800, 0.016)
    return q.render(0.8, 4500), -30


def amb_lake():
    s.seed(31)
    q = Mix(27)
    real(q, "muse-lake", 0.5, 110, 6000)
    real(q, "sfx100v2_loop_water_02", 0.18, 120, 2600, 0.8)
    return q.render(1.0, 4500), -30


def amb_wind():
    s.seed(32)
    q = Mix(27)
    real(q, "muse-wind", 0.6, 90, 5000)
    bed(q, 160, 700, 0.03, 0.8)
    return q.render(1.4, 3500), -30


def amb_cave():
    s.seed(33)
    q = Mix(27)
    bed(q, 45, 170, 0.05, 0.6)
    real(q, "muse-cave", 0.6, 70, 5000)
    return q.render(3.0, 3200), -31


def amb_rain():
    s.seed(34)
    q = Mix(27)
    real(q, "muse-rain", 0.4, 120, 6000)
    real(q, "loop_rain", 0.35, 200, 5200, 0.85)
    return q.render(1.2, 5000), -29


def amb_night():
    s.seed(35)
    q = Mix(27)
    real(q, "muse-night", 0.5, 90, 6000)
    bed(q, 90, 380, 0.012, 0.7)
    return q.render(1.2, 4500), -31


TRACKS = {f.__name__.replace("amb_", "amb-"): f for f in
          (film2, film3, film4, film5, film6,
           amb_jungle, amb_lake, amb_wind, amb_cave, amb_rain, amb_night)}


def loudness(path):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True, stdin=subprocess.DEVNULL).stderr
    return float(log.rsplit("I:", 1)[1].split("LUFS")[0])


def write(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def export(name):
    loop, target = everything()[name]()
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


def everything():                                 # the levels' music is in score.py, films 7 to 13 in film_scores.py
    from film_scores import SCORES
    from score import PIECES
    return {**TRACKS, **PIECES, **SCORES}


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(8) as pool:
        for line in pool.map(export, sys.argv[1:] or [*everything()]):
            print(line, flush=True)
