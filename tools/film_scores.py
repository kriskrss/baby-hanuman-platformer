"""Music for the films that open the worlds, begin the game and end it (films 7 to 13).

Each is written to its picture: cue() is the second a shot starts. The Maruti motif, S G P S',
is in all of them. make_music.py exports these; the first films' music is there too.
"""
import synth as s
from make_music import SA, Score, bass, bells, claps, dhol, glock, harp, kalimba, marimba, pizz, sant, shake, sitar, tab
from score import celesta, choir, felt, hit, low_end, roll, sarangi


def tanpura(q, *times, vel=0.14):
    for t in times:
        q.add(s.pluck("tanpura", SA - 12, 5, vel), t + 0.05, -0.2, 1, 0.5)


def swell(q, at, seconds, notes, vel=0.3, bright=1900):
    q.add(s.strings([SA + n for n in notes], seconds, vel, seconds * 0.8, bright), at, 0, 1, 0.45)


def shine(q, at, vel=0.16, note=24):
    q.add(s.bar("glock", SA + note, vel), at, 0.3, 1, 0.9)
    q.add(s.bell(SA + note - 12, 4, vel * 0.7), at, 0.15, 1, 0.8)


def run_up(q, at, vel=0.2):
    q.cue(at, 0.08, 8)
    q.notes(0, "S1 G1 P1 N1 S'1 G'1 P'1 N'1 | S''1", harp, 0, vel, 0.3, 0.55)


def film7():
    """Son of the wind, the very first thing anyone hears. The motif starts as wind and ends running."""
    q = Score(64.8, 71)
    q.cue(0, 0.4)                                                  # over the forest at sunrise
    tanpura(q, 0, 2.4)
    q.pads(0, ["S G P", "D, S G"], vel=0.26, attack=0.9, bright=1500, send=0.5)
    roll(q, 0, ["S G P", "D, S G"], harp, "012345", 0.17, 0, 0.25, 0.5)
    q.breath(0, "-1 S1 G1 P~3 | S'4 N2", vel=0.36, send=0.6)
    q.cue(4.8, 0.4)                                                # the treetop people
    q.beat([0, 1], "D.t.n. t.D.n.", tab, 0.34, 0.1, 0.2, 2)
    q.notes(0, "S1 G1 P1 S'1 P1 G1 | R1 G1 P1 N1 P1 R1", pizz, 0, 0.30, 0.2, 0.3)
    q.notes(0, "S3 P,3 | R3 P,3", bass, -1, 0.34, 0, 0.15)
    q.breath(0, "S'2 P1 G2 P1 | N2 P1 R3", vel=0.36, send=0.45)
    q.cue(9.6, 0.4)                                                # a shadow grows, and is small again
    tanpura(q, 9.6)
    q.add(s.strings([SA - 24, SA - 12, SA - 5, SA + 4], 4.9, 0.36, 3.6, 1700), 9.7, 0, 1, 0.5)
    choir(q, 0, ["S G P"], 0.15, 0, 2)
    q.breath(0, "S,3 G,3 | P,2 S4", sarangi, 0, 0.34, -0.15, 0.6)
    for t, v in ((13.0, 0.3), (13.4, 0.4)):
        q.cue(t, 0.4); hit(q, 0, 0, v)
    q.cue(15.0, 0.4)
    q.notes(0, "S1 G1 P1 S'1", kalimba, 0, 0.26, 0.1, 0.6)
    q.cue(16.8, 0.4)                                               # mother and father
    roll(q, 0, ["S G P", "D, S G"], felt, "0.1.2.", 0.14, -1, -0.15, 0.55)
    q.notes(0, "S'2 N1 P3 | D1 P1 G1 S3", felt, 0, 0.22, 0.1, 0.6)
    q.pads(0, ["S G P", "D, S G"], vel=0.16, attack=0.8, bright=1100, send=0.5)
    q.cue(21.6, 0.4)                                               # the god of the wind
    q.cue(21.7, 0.1, 24)
    q.notes(0, "P,1 S1 R1 G1 P1 D1 S'1 R'1 G'1 P'1 D'1 S''1 D'1 P'1 G'1 R'1 S'1 D1 P1 G1 R1 S1 -2", harp, 0, 0.18, 0.35, 0.6)
    q.cue(21.6, 0.4)
    choir(q, 0, ["S R P", "P, R D"], 0.20)
    low_end(q, 0, ["S R P", "P, R D"], 0.24)
    q.breath(1, "R'~3 S'3", vel=0.32, send=0.75)
    q.cue(26.4, 0.4)                                               # a blessing; it is in her hands at 29.6
    roll(q, 0, ["S G P", "G, P, N,", "S G P"], celesta, "012343", 0.08, 1, 0.35, 0.8)
    q.pads(0, ["S G P", "G, P, N,", "S G P"], vel=0.24, attack=0.8, bright=1500, send=0.5)
    q.breath(0, "S1 G1 P1 S'~3 | N2 P1 G3 | R1 G1 S4", vel=0.38, send=0.55)
    shine(q, 29.6, 0.15)
    q.cue(33.6, 0.3, 8)                                            # always hungry
    q.notes(0, "S1 -1 G1 -1 P1 G1 S1 -1 | R1 -1 P1 -1 N,1 -1 S1 -1", pizz, 0, 0.36, 0, 0.25)
    q.notes(0, "-1 P1 -1 P1 -1 P1 -1 P1 | -1 P1 -1 P1 -1 R1 -2", marimba, 0, 0.17, 0.3, 0.3)
    q.notes(0, "S2 P,2 S2 P,2 | R2 P,2 S4", bass, -1, 0.34, 0, 0.12)
    q.beat([0, 1], "x..x..x.", shake, 0.2, 0.3, 0.2)
    q.cue(38.4, 0.4)                                               # something in the sky
    tanpura(q, 38.4, 40.8)
    q.breath(0, "-2 G2 P2 | S'~6", vel=0.28, send=0.75)
    swell(q, 40.6, 2.8, (-12, 0, 7, 11), 0.24, 1500)
    run_up(q, 43.0, 0.24)                                          # the biggest mango in the world
    q.cue(43.2, 0.4)
    q.pads(0, ["S G P", "m, D S'"], vel=0.40, attack=0.3, bright=2300)
    q.notes(0, "S6 | m,6", bass, -1, 0.42, 0, 0.15)
    q.breath(0, "S1 G1 P1 S'3 | D2 S'1 G'3", s.shehnai, 0, 0.21, -0.1, 0.45)
    shine(q, 43.9, 0.17); shine(q, 46.4, 0.12, 28)
    q.cue(48.0, 0.3, 8)                                            # one jump, another, and the grass
    q.notes(0, "S1 G1 P1 S'1 -4 | S1 G1 P1 S'1 G'1 -3", pizz, 0, 0.36, 0.1, 0.3)
    q.notes(0, "S2 -6 | S2 -6", bass, 0, 0.34, 0, 0.15)
    q.notes(0, "-4 G'1 D1 G1 S1 | -5 S'1 P1 S,1", marimba, 0, 0.20, 0.3, 0.35)
    q.cue(52.8, 0.4)                                               # behind the door
    tanpura(q, 52.8, 55.2, 57.6, vel=0.17)
    choir(q, 0, ["S r P", "S G P", "S G P"], 0.17, -1)
    low_end(q, 0, ["S r P", "S G P", "S G P"], 0.26)
    q.breath(0, "S2 r1 G3 | m2 G1 P~3 | -6", sarangi, 0, 0.32, -0.2, 0.7)
    shine(q, 56.8, 0.12); shine(q, 58.6, 0.07, 19)
    q.cue(60.0, 0.2, 12)                                           # go!
    q.beat([0], "D.ttD.D.ttD.", tab, 0.5, 0.1, 0.2)
    q.beat([1], "D.ttD.D.....", tab, 0.5, 0.1, 0.2)
    q.beat([0], "O..o..O..o..", dhol, 0.42, 0, 0.2)
    q.notes(0, "S1 S1 G1 G1 P1 P1 S'1 S'1 P1 P1 G1 G1 | R1 G1 P1 N1 S'2 -6", sitar, 0, 0.24, 0.25, 0.3)
    q.notes(0, "S3 S3 G,3 G,3 | P,4 S8", bass, -1, 0.42, 0, 0.12)
    q.pads(0, ["S G P", "S G P"], vel=0.28, attack=0.2, bright=2000)
    q.breath(0, "S2 G2 P2 S'6 | N2 P2 S'8", vel=0.44, send=0.45)
    return q.play(3.2, 3300, [(63.9, 64.7, 99)]), -18.5


def film8():
    """Someone reminded him. It picks up the low, unfinished tune of film 6 and lets it finish."""
    q = Score(60, 72)
    q.cue(0, 0.4)                                                  # a prince by a dark sea
    tanpura(q, 0, 3.6)
    q.pads(0, ["S g P", "d, S g", "P, R n"], vel=0.24, attack=1.0, bright=1100, send=0.5)
    low_end(q, 0, ["S g P", "d, S g", "P, R n"], 0.34)
    q.breath(0, "P2 g1 R3 | S2 d,1 S3 | n,2 S1 R~3", sarangi, 0, 0.36, -0.1, 0.6)
    q.cue(3.4, 0.4); hit(q, 0, 0, 0.28); hit(q, 0, 3, 0.2)
    q.cue(7.2, 0.4)                                                # nobody can
    q.pads(0, ["S P R'", "n, m R", "S P R'"], vel=0.17, attack=1.2, bright=900, send=0.6)
    q.breath(0, "-6 | -1 S,1 G,1 P,~3 | -6", vel=0.30, send=0.8)
    q.notes(2, "S,2 G,1 P,3", felt, 0, 0.18, 0, 0.7)
    q.cue(14.4, 0.4)                                               # the bear tells a story
    roll(q, 0, ["S G P", "D, S G"], felt, "0.1.2.", 0.12, -1, -0.15, 0.6)
    q.notes(0, "-3 S1 G1 P1 | S'1 P1 G1 S'3", celesta, 1, 0.09, 0.35, 0.8)
    q.breath(0, "G2 R1 G3 | P2 G1 S3", sarangi, -1, 0.30, -0.2, 0.6)
    q.cue(19.2, 0.4)                                               # that boy was you
    shine(q, 19.8, 0.15)
    q.notes(0, "-1 S1 G1 P2 -1 | S1 G1 P1 S'3", kalimba, 0, 0.26, 0.1, 0.65)
    q.add(s.strings([SA - 24, SA - 12, SA - 5, SA, SA + 4, SA + 7], 3.6, 0.42, 3.2, 2000), 20.6, 0, 1, 0.45)
    q.breath(1, "S1 G1 P1 S'~3", vel=0.40, send=0.55)
    run_up(q, 23.4, 0.26)
    q.cue(24.0, 0.3, 8)                                            # he remembers. He leaps at 27.9
    q.beat([0], "O.o.O.oo", dhol, 0.52, 0, 0.22)
    q.beat([1], "O.ooOOOO", dhol, 0.58, 0, 0.22)
    q.notes(0, "S2 S2 G,2 G,2 | P,2 P,2 N,2 N,2 | S8", bass, -1, 0.50, 0, 0.12)
    q.pads(0, ["S G P", "P, R N", "S G P"], vel=0.42, attack=0.2, bright=2500)
    choir(q, 0, ["S G P", "P, R N", "S G P"], 0.24)
    q.breath(0, "S2 G2 P2 S'2 | N2 P2 R'4 | S'1 G'1 P'6", s.shehnai, 0, 0.25, -0.1, 0.45)
    for t, v in ((24.0, 0.42), (25.2, 0.36), (26.4, 0.42), (27.9, 0.6)):
        q.cue(t, 0.4); hit(q, 0, 0, v)
    run_up(q, 27.5, 0.28)
    shine(q, 28.8, 0.16)
    q.cue(31.2, 0.2, 12)                                           # over the ocean
    q.beat([0, 1], "D.ttD.D.ttD.", tab, 0.46, 0.1, 0.2)
    q.beat([0, 1], "O..o..O..o..", dhol, 0.40, 0, 0.2)
    q.notes(0, "S1 G1 P1 S'1 P1 G1 S1 G1 P1 S'1 P1 G1 | D,1 S1 G1 D1 G1 S1 P,1 R1 N1 R'1 N1 R1", harp, 0, 0.20, 0.3, 0.4)
    q.notes(0, "S6 S6 | D,6 P,6", bass, -1, 0.44, 0, 0.12)
    q.pads(0, ["S G P", "P, R N"], vel=0.34, attack=0.3, bright=2100)
    q.breath(0, "G'4 R'2 S'6 | S'2 D2 S'2 R'6", vel=0.46, send=0.5)
    q.cue(36.0, 0.4)                                               # the ring; together at 40.9
    q.pads(0, ["D, S G", "m, D S'", "S G P"], vel=0.24, attack=0.8, bright=1400, send=0.5)
    roll(q, 0, ["D, S G", "m, D S'", "S G P"], harp, "012321", 0.15, 0, 0.25, 0.5)
    q.breath(0, "P2 G1 S3 | D2 P1 m3 | G1 P1 S'4", sarangi, 0, 0.34, -0.1, 0.55)
    shine(q, 37.8, 0.10); shine(q, 41.0, 0.15)
    q.beat([2], "x..x..", bells, 0.12, 0.2, 0.5)
    q.cue(43.2, 0.4)                                               # a small girl and a lamp; lit at 45.9
    roll(q, 0, ["S G P", "D, S G", "P, R N"], felt, "0.1.2.", 0.13, -1, -0.15, 0.6)
    q.notes(0, "S1 G1 P1 S'3 | N2 P1 G3 | R1 G1 P1 N3", felt, 0, 0.21, 0.1, 0.65)
    q.add(s.bell(SA + 12, 4.5, 0.12), 45.9, 0.1, 1, 0.8)
    choir(q, 1, ["D, S G", "P, R N"], 0.17)
    q.cue(47.6, 0.3)
    q.notes(0, "S'1 G'1 P'1 G'1 S''1 P'1 | N'1 P'1 S''2", glock, 0, 0.05, 0.4, 0.9)    # window after window
    q.cue(50.4, 0.4)                                               # home
    tanpura(q, 50.4, 54.0, 57.0)
    q.pads(0, ["S G P", "D, S G", "P, R N", "S G P"], vel=0.24, attack=0.9, bright=1400, send=0.5)
    roll(q, 0, ["S G P", "D, S G", "P, R N"], harp, "012321", 0.14, 0, 0.25, 0.5)
    q.breath(0, "S1 G1 P1 S'~3 | N2 P1 G3 | P1 G1 R1 G2 R1 | S5 -1", vel=0.40, send=0.55)
    q.notes(2, "-3 S1 G1 P1 | S'4 -2", kalimba, 0, 0.24, 0.1, 0.65)
    shine(q, 58.0, 0.14)
    return q.play(4.2, 3000, [(58.9, 60.0, 99)]), -18.0


def film9():
    """The best teacher. Mother's piano, one question, and then hooves all day long."""
    q = Score(50.4, 73)
    q.cue(0, 0.4)                                                  # the spell, not unkind
    tanpura(q, 0, 3.6, 7.2, 9.8)
    q.pads(0, ["S P g'", "d, S g", "P, R n", "S P g'", "S G P"], vel=0.20, attack=1.0, bright=1000, send=0.55)
    q.breath(0, "P2 m1 g~3 | R2 g1 S3 | n,2 R1 S3 | -6 | S1 G1 P~4", sarangi, 0, 0.30, -0.1, 0.65)
    shine(q, 9.6, 0.10)
    q.cue(12.0, 0.4)                                               # his mother
    roll(q, 0, ["S G P", "D, S G"], felt, "0.1.2.", 0.15, -1, -0.15, 0.55)
    q.notes(0, "S'2 N1 P3 | D2 P1 G3", felt, 0, 0.23, 0.1, 0.6)
    q.pads(0, ["S G P", "D, S G"], vel=0.16, attack=0.8, bright=1100, send=0.5)
    q.cue(16.8, 0.4)                                               # counting on his fingers
    q.notes(0, "S1 -1 R1 -1 G1 -1 | P1 -1 N3 -1", pizz, 0, 0.34, 0, 0.3)
    q.notes(0, "S3 G,3 | P,6", bass, 0, 0.24, 0, 0.15)
    q.cue(21.6, 0.4)                                               # she knows
    q.pads(0, ["m, D S'", "P, R N"], vel=0.20, attack=0.9, bright=1400, send=0.5)
    q.notes(0, "-2 S'1 G'1 P'2 | N'1 P'1 R'4", celesta, 0, 0.12, 0.35, 0.8)
    q.breath(0, "D2 P1 m3 | G1 P1 N~4", vel=0.30, send=0.6)
    q.cue(26.4, 0.4)                                               # she points; he is off at 29.3
    q.pads(0, ["S G P"], vel=0.32, attack=0.4, bright=2000)
    q.notes(0, "S6 | P,3", bass, -1, 0.36, 0, 0.15)
    q.breath(0, "S1 G1 P1 S'3", vel=0.42, send=0.5)
    q.cue(28.8, 0.15, 8)
    q.notes(0, "S1 -1 S1 -1 S1 S1 S1 S1", pizz, 0, 0.32, 0, 0.25)
    run_up(q, 29.7, 0.26)
    q.cue(31.2, 0.2, 12)                                           # the chariot
    q.beat([0, 1, 2], "DttDttDttDtt", tab, 0.42, 0.1, 0.2)
    q.beat([0, 1, 2], "O..o..O..o..", dhol, 0.42, 0, 0.2)
    q.beat([0, 1, 2], "x..x..x..x..", bells, 0.14, 0.3, 0.3)
    q.notes(0, "S6 S6 | m,6 m,6 | P,6 P,6", bass, -1, 0.46, 0, 0.12)
    q.pads(0, ["S G P", "m, D S'", "P, R N"], vel=0.36, attack=0.25, bright=2200)
    q.breath(0, "S'4 N2 P6 | D4 P2 m6 | G2 P2 N2 R'6", s.shehnai, 0, 0.23, -0.1, 0.4)
    q.cue(38.4, 0.2, 12)                                           # an idea, and a somersault at 41
    q.beat([0], "D.....D.t.t.", tab, 0.42, 0.1, 0.2)
    q.notes(0, "S2 -4 S1 G1 P1 S'1 -2", pizz, 0, 0.36, 0, 0.3)
    shine(q, 39.6, 0.15)
    run_up(q, 40.8, 0.28)
    q.add(s.manjira(0.4, False), 41.6, 0.2, 1, 0.6)
    q.cue(43.2, 0.2, 12)                                           # backwards, morning to sunset
    q.beat([0, 1], "D.ttD.D.ttD.", tab, 0.38, 0.1, 0.2)
    q.beat([0, 1], "O..o..O..o..", dhol, 0.32, 0, 0.2)
    q.notes(0, "S'1 P1 G1 S1 G1 P1 S'1 P1 G1 S1 G1 P1 | D1 G1 S1 D,1 S1 G1 D1 G1 S1 D,1 S1 G1 | S1 G1 P1 S'9", harp, 0, 0.21, 0.3, 0.4)
    q.notes(0, "S6 S6 | D,6 D,6 | S12", bass, -1, 0.40, 0, 0.12)
    q.pads(0, ["S G P", "D, S G", "S G P"], vel=0.28, attack=0.4, bright=1700)
    q.breath(0, "S'2 P2 G2 S6 | G2 P2 D2 S'6 | P2 G2 S8", vel=0.44, send=0.5)     # his motif, backwards
    shine(q, 48.6, 0.13)
    return q.play(3.6, 3100, [(49.5, 50.3, 99)]), -18.5


def film10():
    """He jumped at the sun. One breath, and then no ground at all."""
    q = Score(26.4, 74)
    q.cue(0, 0.4)                                                  # not the one
    q.notes(0, "S1 -1 G1 -1 P1 -1 | R1 -1 S1 -3", pizz, 0, 0.30, 0, 0.3)
    q.notes(0, "S3 P,3 | S6", bass, 0, 0.24, 0, 0.15)
    q.breath(1, "-2 P1 S'~3", vel=0.30, send=0.65)
    shine(q, 2.9, 0.12)
    q.cue(4.8, 0.2, 12)                                            # knees bent; he goes at 6.4
    q.beat([0], "t.t.tttt....", tab, 0.36, 0.1, 0.2)
    q.add(s.strings([SA - 12, SA - 5, SA], 1.7, 0.34, 1.6, 1900), 4.8, 0, 1, 0.3)
    run_up(q, 6.2, 0.28)
    q.cue(6.45, 0.4); hit(q, 0, 0, 0.5)
    q.pads(0, ["S G P"], vel=0.42, attack=0.15, bright=2500)
    q.notes(0, "S6", bass, -1, 0.48, 0, 0.12)
    q.breath(0, "S1 G1 P1 S'~4", s.shehnai, 0, 0.23, -0.1, 0.45)
    q.cue(9.6, 0.2, 12)                                            # his father's hand under him
    q.beat([0, 1, 2], "D.ttD.D.ttD.", tab, 0.38, 0.1, 0.2)
    q.beat([1, 2], "O..o..O..o..", dhol, 0.32, 0, 0.2)
    q.pads(0, ["S G P", "m, D S'", "P, R N"], vel=0.30, attack=0.4, bright=1900)
    q.notes(0, "S6 S6 | m,6 m,6 | P,6 P,6", bass, -1, 0.40, 0, 0.12)
    q.notes(0, "S1 G1 P1 S'1 P1 G1 S1 G1 P1 S'1 P1 G1 | S1 m1 D1 S'1 D1 m1 S1 m1 D1 S'1 D1 m1 | R1 P1 N1 R'1 N1 P1 R1 P1 N1 R'1 N1 P1", harp, 0, 0.19, 0.3, 0.45)
    q.breath(0, "G'4 R'2 S'6 | D2 S'2 m'2 G'6 | R'2 S'2 N2 R'6", vel=0.44, send=0.5)
    q.cue(16.8, 0.4)                                               # the light has a face
    q.pads(0, ["S G P", "D, S G"], vel=0.40, attack=0.5, bright=2300)
    choir(q, 0, ["S G P", "D, S G"], 0.22)
    q.notes(0, "S6 | D,6", bass, -1, 0.44, 0, 0.15)
    q.breath(0, "S'3 P3 | G2 P1 S'3", s.shehnai, 0, 0.22, -0.1, 0.45)
    q.beat([0, 1], "x.x.x.", bells, 0.13, 0.3, 0.4)
    q.cue(21.6, 0.4)                                               # and he turns it down
    q.pads(0, ["m, D S'", "S G P"], vel=0.24, attack=0.7, bright=1400, send=0.5)
    roll(q, 0, ["m, D S'"], harp, "012321", 0.15, 0, 0.25, 0.5)
    q.breath(0, "D2 P1 m3 | G1 R1 S4", vel=0.38, send=0.55)
    shine(q, 24.2, 0.13)
    return q.play(3.4, 3100, [(25.6, 26.3, 99)]), -18.5


def film11():
    """What happens if? Tiptoes. The last note is held back, like the crash."""
    q = Score(27.6, 75)
    q.cue(0, 0.3, 8)                                               # the strongest boy in the world skips home
    q.beat([0, 1, 2], "D.t.D.tt", tab, 0.36, 0.1, 0.2)
    q.notes(0, "S1 -1 G1 P1 S'1 -1 P1 G1 | R1 -1 G1 P1 N1 -1 P1 -1 | S1 G1 P1 G1 S1 -3", sitar, 0, 0.24, 0.2, 0.3)
    q.notes(0, "S2 P,2 S2 P,2 | R2 P,2 R2 P,2 | S2 P,2 S4", bass, -1, 0.38, 0, 0.12)
    q.breath(0, "S'2 P1 G1 P2 S'2 | N2 P1 G1 R4 | G2 P1 G1 S4", vel=0.38, send=0.4)
    q.cue(4.7, 0.4); hit(q, 0, 0, 0.34)                            # the tree
    q.cue(7.2, 0.4)                                                # a boulder and a butterfly
    q.notes(0, "S2 P,1 S3 | -6", bass, -1, 0.42, 0, 0.15)
    q.notes(0, "-3 S''1 N'1 S''1 | G''1 -1 N'1 -3", celesta, 0, 0.10, 0.4, 0.7)
    q.cue(10.7, 0.4); hit(q, 0, 0, 0.42)
    q.notes(0, "S'1 P1 G1 S1", marimba, 0, 0.22, 0.2, 0.3)
    q.cue(12.0, 0.4)                                               # they need it quiet
    tanpura(q, 12.0, 14.4, 16.6)
    q.pads(0, ["S G P", "S G P"], vel=0.16, attack=1.2, bright=1000, send=0.6)
    q.breath(0, "S4 G2 | P~6", sarangi, -1, 0.26, -0.2, 0.7)
    q.cue(16.6, 0.3, 4)
    q.notes(0, "S1 -1 G1 -1", pizz, 0, 0.24, 0.3, 0.3)             # a tail
    q.cue(18.0, 0.3, 8)                                            # one thing leads to another
    q.notes(0, "S1 -1 R1 -1 G1 -1 m1 -1 | P1 D1 N1 S'1 N1 D1 P1 m1", pizz, 0, 0.36, 0, 0.25)
    q.notes(0, "S2 S2 S2 S2 | P,2 P,2 P,2 P,2", bass, -1, 0.34, 0, 0.12)
    q.beat([0], "..x...x.", shake, 0.2, 0.3, 0.2)
    q.beat([1], "D.ttD.tt", tab, 0.40, 0.1, 0.2)
    q.add(s.bell(SA + 19, 2, 0.14, True), 18.8, 0.3, 1, 0.5)
    q.cue(22.8, 0.4)                                               # this one
    q.notes(0, "S1 -1 G1 -1 P1 -1 | N3", pizz, 0, 0.32, 0, 0.35)
    q.add(s.strings([SA + 11, SA + 14], 3.0, 0.16, 0.5, 2200), 24.6, 0.1, 1, 0.4)
    q.cue(25.4, 0.14, 12)
    q.beat([0], "tttttttttt..", tab, 0.24, 0.1, 0.25)              # it begins to lean
    return q.play(2.6, 3300, [(27.0, 27.4, 99)]), -18.5


def film12():
    """Presents? For me? Everyone breathes in, and heaven has a birthday party."""
    q = Score(31.2, 76)
    q.cue(0, 0.4)                                                  # he opens his eyes
    tanpura(q, 0, vel=0.13)
    q.pads(0, ["S G P"], vel=0.20, attack=1.4, bright=1300, send=0.55)
    q.breath(0, "S1 G1 P1 S'~3", vel=0.32, send=0.65)
    shine(q, 2.4, 0.14)
    q.cue(2.4, 0.4)
    q.notes(0, "S'2 N1 P3", felt, 0, 0.22, 0.1, 0.6)
    run_up(q, 4.4, 0.24)                                           # the wind is back
    q.cue(4.8, 0.2, 12)
    q.pads(0, ["S G P", "m, D S'"], vel=0.34, attack=0.3, bright=2000)
    q.beat([0], "......D.t.t.", tab, 0.4, 0.1, 0.2)
    q.beat([1], "D.ttD.D.ttD.", tab, 0.46, 0.1, 0.2)
    q.beat([1], "O..o..O..o..", dhol, 0.40, 0, 0.2)
    q.notes(0, "S6 S6 | m,6 m,6", bass, -1, 0.42, 0, 0.12)
    q.breath(0, "S'2 P2 S'2 G'6 | R'2 S'2 D2 S'6", vel=0.42, send=0.45)
    q.cue(9.6, 0.4)                                                # the gods bow
    q.pads(0, ["S G P", "D, S G", "P, R N"], vel=0.34, attack=0.6, bright=1900)
    choir(q, 0, ["S G P", "D, S G", "P, R N"], 0.23)
    low_end(q, 0, ["S G P", "D, S G", "P, R N"], 0.28)
    q.breath(0, "S3 G3 | P2 D1 S'3 | N2 S'1 R'3", s.shehnai, 0, 0.23, -0.1, 0.45)
    for i, t in enumerate((11.6, 12.3, 13.0, 13.6, 14.1, 14.5)):
        q.add(s.bar("glock", SA + 12 + (0, 4, 7, 12, 16, 19)[i], 0.10), t, -0.4 + i * 0.16, 1, 0.8)
    q.cue(16.8, 0.3, 8)                                            # for ME? he smiles at 19.3
    q.notes(0, "S1 -1 -2 G1 -1 -2 | P1 -7", pizz, 0, 0.32, 0, 0.3)
    q.cue(19.2, 0.2, 12)
    q.beat([0], "D.ttD.D.ttD.", tab, 0.44, 0.1, 0.2)
    q.beat([0], "x.x.x.x.x.x.", claps, 0.16, 0.2, 0.3)
    q.notes(0, "S'1 G'1 P'1 G'1 S'1 P1 S'1 G'1 P'1 S''3", sant, 0, 0.18, -0.3, 0.45)
    q.pads(0, ["S G P"], vel=0.30, attack=0.2, bright=2200)
    q.notes(0, "S6 S6", bass, -1, 0.40, 0, 0.12)
    q.cue(21.6, 0.4)                                               # the river stands up
    roll(q, 0, ["S G M", "D, R M"], harp, "012345", 0.20, 0, 0.3, 0.6)
    q.pads(0, ["S G P", "D, R M"], vel=0.32, attack=0.6, bright=1700, send=0.5)
    q.notes(0, "S6 | D,6", bass, -1, 0.40, 0, 0.15)
    q.breath(0, "P2 M1 G3 | M1 D1 N1 S'3", sarangi, 0, 0.32, -0.1, 0.55)
    q.cue(26.4, 0.3, 8)                                            # and jump! He is under at 29.2
    q.notes(0, "S1 G1 P1 S'1 -4", pizz, 0, 0.36, 0, 0.3)
    q.notes(0, "S2 P,2 S4", bass, -1, 0.34, 0, 0.12)
    q.cue(28.6, 0.2, 12)
    q.notes(0, "S'1 P1 G1 P1 S'1 G'1 P'1 G'1 S''4", celesta, 0, 0.13, 0.3, 0.9)
    q.pads(0, ["S G P"], vel=0.24, attack=0.5, bright=1100, send=0.7)
    q.breath(0, "G2 P2 S'8", vel=0.32, send=0.8)
    return q.play(3.4, 3200, [(30.4, 31.1, 99)]), -18.5


def film13():
    """The wind stops. Instruments leave one by one, until there is one breath to give away."""
    q = Score(40.8, 77)
    q.cue(0, 0.4)                                                  # Indra is afraid; the bolt at 7.2
    q.pads(0, ["S g P", "d, S g", "P, R n"], vel=0.26, attack=0.8, bright=1300, send=0.45)
    low_end(q, 0, ["S g P", "d, S g", "P, R n"], 0.32)
    q.breath(0, "g2 R1 S3 | d1 P1 m1 g3 | R2 m1 P~3", sarangi, 0, 0.34, -0.1, 0.5)
    q.add(s.strings([SA - 12, SA - 9, SA - 5, SA - 2], 2.2, 0.34, 2.0, 2000), 5.0, 0, 1, 0.3)
    q.cue(7.9, 0.4); hit(q, 0, 0, 0.5)
    q.cue(8.6, 0.3, 8)                                             # falling
    q.notes(0, "S''1 P'1 g'1 S'1 P1 g1 S1 P,1", harp, 0, 0.20, 0.2, 0.7)
    q.breath(0, "S'3 n~2 P~4", vel=0.32, send=0.75)
    q.cue(12.0, 0.4)                                               # asleep in the grass
    tanpura(q, 12.0, 14.6)
    q.notes(0, "S'2 n1 P3 | m2 g1 R3", felt, 0, 0.21, 0, 0.7)
    q.pads(0, ["S g P", "d, S g"], vel=0.14, attack=1.2, bright=900, send=0.6)
    q.cue(16.8, 0.4)                                               # carried like a sleeping child
    q.pads(0, ["d, S g", "P, R n"], vel=0.22, attack=0.8, bright=1000, send=0.6)
    choir(q, 0, ["d, S g"], 0.17)
    q.breath(0, "g2 R1 S~3 | -6", vel=0.30, send=0.8)
    q.notes(0, "S1 g1 P1 S'1 P1 g1 | S1 g1 P1 -3", harp, 0, 0.15, 0.25, 0.6)
    q.cue(21.6, 0.3, 8)                                            # the village runs down, like a toy
    q.beat([0], "D.t.n.t.", tab, 0.30, 0.1, 0.25)
    q.notes(0, "S1 G1 P1 G1 S'1 -1 P1 -1 | G1 -2 S1 -4", pizz, 0, 0.28, 0.2, 0.35)
    q.add(s.strings([SA - 24, SA - 12], 5.0, 0.18, 2.0, 600), 23.4, 0, 1, 0.7)
    q.cue(26.4, 0.4)                                               # nothing moves
    q.add(s.strings([SA + 12, SA + 19], 4.6, 0.09, 2.0, 1900), 26.5, 0.2, 1, 0.8)
    q.notes(0, "-2 S'1 -3 | -1 g'1 -4", celesta, 0, 0.09, 0.4, 0.95)
    q.breath(1, "-2 P,~4", sarangi, 0, 0.24, -0.2, 0.8)
    q.cue(31.2, 0.4)                                               # a dream gets out of bed
    q.notes(0, "S1 -1 G1 -1 P1 -1 | S'2 -4", kalimba, 0, 0.22, 0.1, 0.8)
    choir(q, 0, ["S G P", "S G P"], 0.14)
    q.breath(1, "-2 S1 G1 P~2", vel=0.24, send=0.8)
    q.cue(36.0, 0.4)                                               # one small breath; the bird wakes at 37.9
    q.breath(0, "S1 G~2 P2 -1", vel=0.30, send=0.7)
    shine(q, 37.9, 0.15)
    q.cue(38.1, 0.12, 8)
    q.notes(0, "S''1 P'1 S''1 G''1 -1 P'1 S''1 -1", glock, 0, 0.07, 0.4, 0.8)
    q.cue(38.4, 0.4)
    q.pads(0, ["S G P"], vel=0.22, attack=0.5, bright=1500, send=0.5)
    q.notes(0, "S1 G1 P1 S'3", harp, 0, 0.18, 0.25, 0.6)
    return q.play(4.2, 2800, [(39.9, 40.7, 99)]), -19.5


SCORES = {f.__name__: f for f in (film7, film8, film9, film10, film11, film12, film13)}
