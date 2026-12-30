"""Effects built from real recordings, made to live in the same room as the music (score.py).

  1. Few layers, each with one job: a crack, a body, a tail.
  2. What happens all the time is quiet; what matters is big.
  3. Anything with a note is played by the instruments of the score: felt piano, celesta,
     harp, choir, contrabass. No slides, no springs, nothing that winks.
  4. The top is soft (DARK), and audio.js puts the same air around everything.

Recordings are public domain (tools/recordings, see docs/CREDITS.md). A list of takes keeps
repeats from sounding alike. The number after the name is how loud the loudest twentieth of a
second should be, in dB; that is the mix, and src/audio.js mostly plays everything at 1.
"""
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np

import synth as s
from synth import SR, TAU, band, high, low, noise, tt

HERE = Path(__file__).resolve().parent / "recordings"
D4, D5, D6 = 62, 74, 86
LOUD, FOLEY = {}, {}


@lru_cache(None)
def _load(name):
    path = next(HERE.glob(name + ".*"))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout
    x = np.frombuffer(raw, "<f4").astype(float)
    x = x / np.abs(x).max()
    start = max(0, int(np.argmax(np.abs(x) > 0.06)) - int(0.002 * SR))       # it must start when the button is pressed
    return x[start:]


def rec(name, rate=1.0, hp=None, lp=None, dur=None, at=0.0):
    """A recording: rate changes speed and pitch, dur cuts it short with a fade."""
    x = _load(name)[int(at * SR):]
    if rate != 1:
        x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), low(x, SR * 0.45 / rate) if rate > 1 else x)
    if hp:
        x = high(x, hp)
    if lp:
        x = low(x, lp)
    if dur:
        x = x[:int(dur * SR)]
    x = s.edges(x, 0.0008, min(0.08, len(x) / SR / 3))
    return x / np.abs(x).max()


def foley(name, loud, takes=1):
    def keep(fn):
        for k in range(takes):
            FOLEY[f"{name}-{k + 1}" if takes > 1 else name] = (fn, k)
            LOUD[f"{name}-{k + 1}" if takes > 1 else name] = loud
        return fn
    return keep


from make_sfx import SFX, crunch, flame, mix, thud, voice, whoosh, OOK  # noqa: E402
from score import celesta, felt, harp  # noqa: E402

old = lambda name: low(SFX[name][0](SFX[name][1]), 3800)              # a drawn-up sound, as one dark layer
DARK = 6500                                                           # nothing in this world glitters


def tone(play, *notes, d=0.5, gap=0.0):
    """Notes above D on one instrument, together or one after another."""
    return mix(gap * len(notes) + d + 2.2, *[(i * gap, 1, play(D4 + n, d, 1.0)) for i, n in enumerate(notes)])


def aah(notes, secs, bright=1700):
    """A choir that is simply there, and then is not."""
    x = low(s.sampled("choir", tuple(D4 + n for n in notes), secs, 1.4, 84), bright)
    x = x.mean(1) if x.ndim == 2 else x
    t = np.arange(len(x)) / SR
    x = x * np.clip(t / (secs * 0.45), 0, 1) ** 1.3
    return x / np.abs(x).max()


def boom(f=46, secs=1.0):
    """The floor of a big sound."""
    return low(thud(f, secs, 0.9, 5 / secs), 160)


def knock(m, secs=0.5, hollow=1.0):
    """The gada: a heavy, hollow golden head. Struck modes, straight, no bend."""
    t, f = tt(secs), s.hz(m)
    x = sum(a * np.sin(TAU * f * r * t + r) * np.exp(-t * d) for r, a, d in
            ((1, 1, 15), (1.51, .45 * hollow, 20), (2.76, .40, 28), (4.1, .16, 42), (5.4, .10, 55)))
    return x * np.clip(t / 0.0012, 0, 1)


SAND = ["Fantozzi-SandL1", "Fantozzi-SandR1", "Fantozzi-SandL2", "Fantozzi-SandR2", "Fantozzi-SandL3", "Fantozzi-SandR3"]
STONE = [n.replace("Sand", "Stone") for n in SAND]

# ---------------------------------------------------------------- feet
foley("step-grass", -33, 6)(lambda k: mix(0.24, (0, 1, rec(SAND[k], 1.05, 200, 4200, 0.2)), (0, 0.4, thud(105 + 5 * k, 0.09, 0.3, 45))))
foley("step-stone", -32, 6)(lambda k: mix(0.24, (0, 1, rec(STONE[k], 1.08, 150, 4200, 0.2)), (0, 0.3, thud(130 + 7 * k, 0.07, 0.3, 55))))
foley("step-wood", -32, 4)(lambda k: mix(0.24, (0, 1, rec(f"sfx100v2_footstep_wood_0{k + 1}", 1.1, 80, 3200, 0.2)), (0, 0.25, rec(SAND[k], 1.2, 600, 4000, 0.12))))
foley("step-soft", -34, 4)(lambda k: mix(0.26, (0, 1, rec(SAND[k], 0.72, 160, 1100, 0.24)), (0, 0.4, whoosh(0.2, 600 + 80 * k, 280, 0.25, 0.8))))
foley("jump", -25, 4)(lambda k: mix(0.30, (0, 1, rec(["swosh-11", "swosh-17", "swosh-20", "swosh-15"][k], 1.12, 120, 3800)), (0, 0.5, rec(SAND[k], 1.2, 400, 4200, 0.10))))
foley("land", -27, 4)(lambda k: mix(0.3, (0, 1, rec(["sfx100v2_wood_hit_01", "bfh1_wood_hit_02", "sfx100v2_wood_hit_02", "bfh1_hit_07"][k], 0.95, 55, 1300, 0.16)), (0, 0.7, rec(SAND[k + 1], 0.95, 250, 4200, 0.24))))
foley("land-hard", -17, 2)(lambda k: mix(1.1, (0, 1, rec(["bfh1_hit_02", "slam_02"][k], 0.8, 40, 1800)), (0, 0.7, boom(50, 0.8)), (0.01, 0.5, rec(["bfh1_rock_falling_02", "bfh1_rock_falling_01"][k], 0.85, 120, 4000))))
foley("vine", -25, 2)(lambda k: mix(0.6, (0, 1, rec(["paper_04", "paper_03"][k], 0.8, 350, 4500, 0.4)), (0.03, 0.6, rec(["wood_squeak_01", "wood_squeak_02"][k], 0.62, 150, 2600))))

# ---------------------------------------------------------------- the gada
foley("gada-swing", -22, 5)(lambda k: mix(0.42, (0, 1, rec(["swosh-05", "swosh-14", "swosh-16", "swosh-43", "swosh-42"][k], 0.92, 90, 4800)), (0, 0.6, whoosh(0.26, 1100 + 80 * k, 300, 0.4))))


def strike(k, size=1.0):
    """Crack, hollow golden head, floor."""
    crack = ["hit_01", "bfh1_hit_05", "hit_02", "bfh1_hit_09", "wood_hit_06"][k]
    body = ["bfh1_hit_07", "wood_hit_09", "bfh1_wood_hit_02", "sfx100v2_wood_hit_01", "bfh1_hit_07"][k]
    return mix(0.75 * size, (0, 0.9, rec(crack, 0.92, 350, DARK, 0.12)), (0, 0.8, rec(body, 0.8 / size, 50, 1500)),
               (0, 0.85, knock([50, 53, 48, 50, 45][k] - (5 if size > 1.2 else 0), 0.6 * size)), (0, 0.6, thud(58 / size ** .4, 0.35 * size, 1.4, 13 / size)))


foley("gada-hit", -13, 5)(lambda k: np.tanh(strike(k) * 1.5))
foley("gada-ko", -10, 3)(lambda k: np.tanh(mix(1.9, (0, 1, strike(k, 1.5)), (0, 0.7, boom(44, 1.3)), (0.015, 0.45, rec("bfh1_rock_falling_02", 0.8, 100, 3000)),
                                               (0.02, 0.16, rec("gong_01", [0.75, 0.84, 0.67][k], 120, 2600)), (0.03, 0.5, rec("swosh-37", 0.8, 80, 3500))) * 1.35))
foley("reflect", -15, 2)(lambda k: mix(1.3, (0, 0.8, strike(k + 1)), (0, 0.35, rec("sfx100v2_metal_06", 0.75 + 0.08 * k, 300, DARK)), (0.01, 1.6, tone(celesta, 12, 19)), (0.02, 0.5, rec("swosh-26", 1.0, 100, 5000))))
foley("clang", -20, 3)(lambda k: mix(1.1, (0, 1, rec(["metal_08", "metal_10", "metal_05"][k], 0.85, 120, DARK)), (0, 0.5, rec(["metal_hit_01", "bfh1_metal_hit_06", "bfh1_metal_hit_04"][k], 0.8, 200, DARK)), (0, 0.5, thud(90, 0.2, 0.6, 20))))
foley("dash", -16, 2)(lambda k: mix(0.7, (0, 1, rec(["swosh-26", "swosh-15"][k], 0.72, 60, 5200)), (0, 0.6, thud(58, 0.3, 1.2, 12)), (0.02, 0.5, rec("sfx100v2_air_02", 0.95, 500, 5200, 0.5)), (0.03, 0.25, whoosh(0.45, 420, 2400, 0.15, 0.9))))
foley("hurt", -12, 2)(lambda k: np.tanh(mix(1.5, (0, 1, rec(["bfh1_hit_08", "sfx100v2_hit_01"][k], 0.82, 60, 4500)), (0, 0.9, boom(52, 0.9)), (0, 0.45, rec("bfh1_glass_falling_02", 0.6, 300, 3800, 0.6)),
                                             (0.02, 0.35, aah((-12, -11), 0.35, 1200))) * 1.2))

# ---------------------------------------------------------------- stone, clay, wood
foley("boulder-pickup", -23, 2)(lambda k: mix(0.65, (0, 1, rec(["bfh1_rock_falling_03", "bfh1_rock_falling_01"][k], 0.7, 70, 3200, 0.5)), (0.28, 0.6, rec("bfh1_wood_hit_02", 0.8, 45, 800))))
foley("boulder-throw", -20, 2)(lambda k: mix(0.55, (0, 1, rec(["swosh-16", "swosh-05"][k], 0.62, 45, 3500)), (0, 0.4, rec(SAND[k], 0.7, 150, 3500))))


def rubble(k, size=1.0):
    crack, tail = ["bfh1_rock_breaking_01", "bfh1_rock_breaking_03", "bfh1_breaking_02"][k], ["bfh1_rock_falling_01", "bfh1_rock_falling_03", "bfh1_falling_05"][k]
    return mix(1.3 * size, (0, 1, rec(crack, 0.75 / size ** .4, 55, DARK)), (0, 1, rec("bfh1_hit_02", 0.75 / size ** .4, 38, 1300)), (0, 0.5, boom(46, 0.9 * size)),
               (0.05, 0.6, rec(tail, 0.8, 60, 5000)), (0.3, 0.3, rec(["bfh1_rock_falling_08", "sfx100v2_stones_02", "bfh1_rock_falling_04"][k], 0.85, 100, 4500)))


foley("boulder-smash", -12, 3)(lambda k: np.tanh(rubble(k) * 1.2))
foley("wall-break", -9)(lambda k: np.tanh(mix(3.4, (0, 1, rubble(0, 1.8)), (0.09, 0.7, rubble(2, 1.5)), (0.2, 0.5, rec("bfh1_falling_04", 0.75, 80, 4500)), (0.8, 0.3, rec("sfx100v2_stones_03", 0.7, 100, 4000)),
                                              (0.1, 0.30, aah((-12, 0, 7), 1.6))) * 1.2))
foley("crumble", -24, 2)(lambda k: mix(0.7, (0, 1, rec(["bfh1_rock_falling_09", "bfh1_rock_breaking_02"][k], 0.78, 100, 4500, 0.6)), (0, 0.4, rec("wood_squeak_01", 0.45, 70, 1200))))
foley("crumble-fall", -20, 2)(lambda k: mix(1.0, (0, 1, rec(["bfh1_falling_05", "bfh1_rock_falling_03"][k], 0.75, 70, 4500)), (0, 0.6, rec("bfh1_rock_falling_02", 0.7, 50, 2500))))
foley("pot-break", -16, 4)(lambda k: mix(1.0, (0, 1, rec(["bfh1_breaking_02", "bfh1_breaking_03", "bfh1_hit_01", "bfh1_breaking_01"][k], 0.95, 120, DARK, 0.7)), (0, 0.6, rec(["dishes_04", "dishes_02", "dishes_04", "dishes_03"][k], [.60, .66, .7, .62][k], 200, 4500)),
                                         (0, 0.5, rec("pot_01", 0.8 + 0.07 * k, 80, 4000)), (0.04, 0.3, rec("splash_08", 0.95, 100, 4500))))
foley("mend", -22)(lambda k: mix(2.2, (0, 0.6, rec("wooden_01", 0.9, 100, 4000)), (0.14, 0.6, rec("wooden_01", 1.05, 100, 4000)), (0.26, 1.0, tone(felt, 7, 12, gap=0.10)), (0.36, 0.5, tone(celesta, 19))))

# ---------------------------------------------------------------- water and weather
foley("splash", -17, 3)(lambda k: mix(1.35, (0, 1, rec(["splash_05", "splash_07", "splash_01"][k], 0.8, 70, 5200)), (0, 0.4, rec("splash_04", 1.0, 100, 1000)), (0.12, 0.35, rec("splash_11", 0.9, 100, 4500))))
foley("splat", -23, 3)(lambda k: mix(0.4, (0, 1, rec(["slime_07", "slime_01", "slime_02"][k], 0.88, 80, 4200)), (0, 0.5, rec("splash_10", 0.85 + 0.08 * k, 80, 4000))))
foley("wave-roar", -14)(lambda k: mix(2.8, (0.1, 1, rec("loop_water_03", 0.5, 45, 4500, 2.6) * np.hanning(int(2.6 * SR))), (0.4, 0.6, rec("splash_11", 0.5, 60, 3500)), (0, 0.8, low(noise(int(2.6 * SR)), 140) * np.hanning(int(2.6 * SR)) * 6)))
foley("thunder", -10, 2)(lambda k: np.tanh(mix(3.6, (0, 0.4, rec("bfh1_rock_breaking_01", 0.75, 400, DARK)), (0.02, 1.2, rec("sfx100v2_thunder_01", [0.92, 0.78][k], 32, 4500, 3.5)), (0, 0.8, boom(42, 1.8))) * 1.2))
foley("whoomp", -16, 2)(lambda k: mix(1.3, (0, 0.9, rec("sfx100v2_air_02", 0.5, 70, 2000, 1.2)), (0, 0.7, rec("bfh1_hit_02", 0.65, 40, 600)), (0, 0.6, boom(50, 0.8))))
foley("zap", -20)(lambda k: mix(0.7, (0, 1, rec("sfx100v2_air_03", 0.8, 900, DARK, 0.3)), (0, 0.7, rec("bfh1_rock_breaking_02", 1.2, 900, DARK, 0.2)), (0, 0.5, thud(70, 0.3, 1, 12))))

# ---------------------------------------------------------------- creatures
foley("cobra-hiss", -23, 2)(lambda k: rec("muse-hiss", 1 + 0.12 * k, 700, None, 0.85, 0.12))
foley("strike", -20, 2)(lambda k: mix(0.55, (0, 1, rec(["swosh-15", "swosh-20"][k], 1.05, 80)), (0, 0.8, rec("muse-strike", 1 + 0.1 * k, 200, None, 0.4)), (0, 0.3, rec(SAND[k], 1))))
foley("dive", -21, 2)(lambda k: mix(1.1, (0, 0.8, rec("muse-cry", [1, 1.1][k], 500, 6000, 0.95)), (0.1, 0.5, rec("muse-wings", 1.2, 150, 3500, 0.6, 1.3 + 0.2 * k)), (0.12, 1, rec(["swosh-38", "swosh-34"][k], 1.05, 100))))
foley("charge", -20)(lambda k: mix(1.5, (0, 1, rec("muse-snort", 0.92, 60, 6000, 0.3)), (0.22, 0.8, rec("muse-run", 1.1, 60, 5000, 1.2, 1.9)), *[(0.2 + t, g, rec("bfh1_wood_hit_02", 0.95 + 0.07 * (i % 3), 55, 1500, 0.12)) for i, t in enumerate(np.cumsum([0, .09, .16, .09, .14, .08, .13, .08])) for g in [0.45 if i % 2 else 0.3]]))
foley("dart", -23, 2)(lambda k: mix(0.5, (0, 0.6, rec("tools_06", 1.4, 800, None, 0.16)), (0.03, 0.5, rec("sfx100v2_metal_04", 1.2 + 0.1 * k)), (0.06, 1, rec("swosh-22", 1.4, 150))))
foley("venom-spit", -23, 2)(lambda k: mix(0.4, (0, 1, rec(["spit_03", "spit_01"][k], 1.15, 200, None, 0.35)), (0, 0.3, rec("slime_04", 1.1, 150, 3000))))
foley("langur-chatter", -20, 3)(lambda k: rec("muse-chatter", 1.06, 250, None, [0.62, 0.55, 0.66][k], [0, 0.52, 1.12][k]))
foley("langur-yelp", -19, 2)(lambda k: rec("muse-yelp", [1.12, 1.25][k], 250, 7000, 0.65))
foley("elder-call", -17, 2)(lambda k: mix(0.95, (0, 1, rec("muse-whoop", 0.94, 100, None, 0.7, [0, 3.0][k]))))
foley("elder-roar", -11)(lambda k: np.tanh(mix(2.3, (0, 1, rec("muse-call", 0.88, 70)), (0, 0.45, rec("roar_03", 0.52, 50, 3000)), (0, 0.6, boom(44, 1.4))) * 1.2))
foley("elder-leap", -18, 2)(lambda k: mix(0.7, (0, 1, rec(["swosh-16", "swosh-05"][k], 0.62, 45)), (0, 0.6, rec("bfh1_rock_falling_02", 0.9, 80)), (0, 0.4, whoosh(0.55, 220, 1100, 0.35))))
foley("elder-land", -10, 2)(lambda k: np.tanh(mix(1.8, (0, 1.1, rec("bfh1_hit_02", 0.6, 36, 1400)), (0, 0.7, rec("slam_02", 0.75, 45)), (0, 0.9, boom(42, 1.5)), (0.02, 0.6, rec(["bfh1_rock_falling_01", "bfh1_falling_05"][k], 0.8, 100))) * 1.2))
foley("rahu-growl", -13, 2)(lambda k: np.tanh(mix(2.0, (0, 1, rec(["roar_02", "monster_07"][k], [0.66, 0.78][k], 35, 4500)), (0, 0.6, rec("monster_01", 0.6, 150, 3500)), (0, 0.6, boom(40, 1.4))) * 1.1))
foley("chomp", -12)(lambda k: mix(0.85, (0, 1, rec("slam_02", 0.8, 45)), (0, 0.6, rec("eat_01", 0.75, 150)), (0, 0.4, rec("bfh1_rock_breaking_03", 0.8, 300)), (0.2, 0.4, rec("eat_04", 0.7, 200))))
foley("honk", -23, 2)(lambda k: rec(["muse-honk1", "muse-honk2"][k], 1, 150, None, 0.45))
foley("bleat", -23, 2)(lambda k: rec(["muse-bleat", "muse-bleat2"][k], 1.04, 150, None, 1.15))
foley("trumpet", -14)(lambda k: np.tanh(mix(2.0, (0, 1, rec("muse-trumpet", 1, 80)), (0, 0.4, rec("roar_03", 0.7, 60, 1400)), (0, 0.5, boom(46, 1.2))) * 1.1))
foley("ele-rumble", -17)(lambda k: mix(1.5, (0, 1, rec("muse-rumble", 1.25, 45, 5000, 1.4)), (0, 0.4, boom(48, 1.0))))


def swarm(k):
    """The bees, in overlapping pieces round a two second ring: no seam to hear."""
    ring = np.zeros(2 * SR)
    for i in range(16):
        x = rec("muse-bees", 0.96 + 0.03 * (i * 5 % 4), 90, None, None, 0.4)[:int(0.6 * SR)]
        x = x * np.hanning(len(x)) / x.std()
        np.add.at(ring, (np.arange(len(x)) + i * len(ring) // 16) % len(ring), x)
    return np.tanh(ring / ring.std() * 0.5)


FOLEY["bee-buzz"] = (swarm, 0)                     # a loop: levelled like the old one, no fades


# ---------------------------------------------------------------- small, friendly things
foley("bud", -18)(lambda k: mix(1.6, (0, 1, rec("plop_02", 0.75, 80, 3500)), (0, 0.6, whoosh(0.4, 380, 1900, 0.3)), (0, 0.6, thud(82, 0.25, 0.8, 14)), (0.03, 1.3, tone(harp, 0, 7, 12, gap=0.05))))
foley("mango", -22)(lambda k: mix(1.3, (0, 1.5, tone(celesta, 12)), (0, 0.9, tone(felt, 12, d=0.3)), (0, 0.10, rec("plop_01", 0.9, 150, 3500))))
foley("mango-all", -16)(lambda k: mix(3.4, (0, 1.2, tone(harp, 0, 7, 12, 14, 19, 24, gap=0.10)), (0.1, 0.9, tone(celesta, 12, 19, 24, 26, 31, gap=0.12)), (0.1, 0.30, aah((0, 7, 12), 1.4))))
foley("lamp", -25)(lambda k: mix(1.6, (0, 0.5, flame(0.4)), (0, 0.35, rec("sfx100v2_air_03", 0.5, 150, 2500)), (0.05, 0.9, tone(celesta, 19))))
foley("checkpoint", -16)(lambda k: mix(4.2, (0, 0.35, low(flame(0.6), 3000)), (0.02, 0.4, rec("sfx100v2_air_02", 0.5, 80, 1800, 1.0)), (0.08, 0.30, low(s.bell(D4, 4, 1), 2600)), (0.15, 0.32, aah((0, 7, 12), 1.8)),
                                          (0.18, 1.1, tone(harp, 0, 7, 12, 16, gap=0.14))))
foley("heal", -17)(lambda k: mix(2.8, (0, 0.45, whoosh(0.8, 300, 1600, 0.75)), (0.15, 0.55, aah((0, 7, 12), 1.0)), (0.25, 1.1, tone(felt, 0, 7, 12, 19, gap=0.11)), (0.35, 0.6, tone(celesta, 12, 19, gap=0.2))))
foley("death", -14)(lambda k: mix(3.6, (0, 0.9, boom(48, 1.6)), (0, 0.5, rec("bfh1_hit_02", 0.6, 40, 900)), (0.15, 0.40, aah((-12, -5, 0), 1.3, 1100)), (0.25, 1.0, tone(felt, 7, 3, 0, -5, gap=0.42)))) 
foley("respawn", -20)(lambda k: mix(2.6, (0, 0.5, whoosh(1.0, 260, 1500, 0.8)), (0.3, 1.0, tone(harp, -5, 0, 7, 12, gap=0.12)), (0.4, 0.22, aah((0, 7), 0.8))))
foley("elder-bow", -12)(lambda k: mix(5.2, (0, 0.8, boom(44, 1.8)), (0, 0.45, low(s.bell(D4 - 12, 5, 1), 2200)), (0.1, 0.55, aah((-12, 0, 7, 12), 2.4, 2200)), (0.5, 1.0, tone(harp, 0, 7, 12, 16, 19, 24, gap=0.18)), (1.3, 0.6, tone(celesta, 24, 19, 12, gap=0.3))))
foley("wake", -20)(lambda k: mix(3.0, (0, 0.6, whoosh(0.7, 300, 1300, 0.4, 0.7)), (0.2, 1.0, tone(felt, 0, 7, 12, gap=0.16)), (0.3, 0.30, aah((0, 7), 1.0))))
foley("breathe-in", -22)(lambda k: mix(1.2, (0, 1, whoosh(1.0, 260, 1700, 0.8, 0.6))))
foley("heartbeat", -18)(lambda k: mix(0.8, (0, 1, boom(46, 0.35)), (0.25, 0.7, boom(42, 0.35))))
foley("chant", -20)(lambda k: mix(1.6, (0, 1, aah((-12, -5, 0), 0.35, 1500)), (0, 0.5, tone(celesta, 12))))
foley("page", -28, 3)(lambda k: mix(0.62, (0, 1, rec(["paper_01", "paper_03", "paper_04"][k], [.85, .95, .9][k], 150, 5000))))
foley("ui-move", -30)(lambda k: mix(0.5, (0, 1, tone(felt, 12, d=0.05))))
foley("ui-ok", -23)(lambda k: mix(1.6, (0, 1, tone(felt, 0, 7, d=0.3, gap=0.06)), (0.06, 0.4, tone(celesta, 19))))


# ---------------------------------------------------------------- great beings
foley("boss-rise", -11)(lambda k: np.tanh(mix(4.6, (0, 1, boom(40, 2.4)), (0, 0.7, low(noise(int(2.6 * SR)), 170) * np.hanning(int(2.6 * SR)) * 5), (0.2, 0.7, aah((-12, -9, -5), 2.2, 1500)), (0, 0.45, low(s.bell(38, 4.5, 1), 1800)))))
foley("boss-gather", -19)(lambda k: mix(1.3, (0, 1, whoosh(1.1, 180, 2100, 0.9, 0.7)), (0, 0.55, aah((0, 1), 0.9, 1800)[:int(1.05 * SR)])))
foley("boss-blast", -9, 2)(lambda k: np.tanh(mix(2.6, (0, 1, rec("bfh1_hit_02", 0.55, 36, 1500)), (0, 1, boom([42, 45][k], 1.8)), (0, 0.6, rec("bfh1_rock_breaking_01", 0.65, 200, 5000)), (0.02, 0.6, rec("sfx100v2_thunder_01", 1.1, 60, 3500, 2.0)), (0, 0.25, rec("gong_01", 0.55, 60, 2200))) * 1.3))
foley("win", -14)(lambda k: mix(6.0, *[(b * 0.24, 1.0, tone(p, n)) for b, n in [(0, 0), (1, 4), (2, 7), (3, 12), (5, 11), (6, 12), (7, 14), (8, 16)] for p in (felt, harp)],
                                  (0.72, 0.35, aah((-12, 0, 7), 1.4)), (1.92, 0.55, aah((-12, 0, 7, 16), 2.2, 2200)), (1.92, 0.6, boom(46, 1.4)), (1.92, 0.25, low(s.bell(D4, 3.8, 1), 2600)), (1.92, 0.7, tone(celesta, 16, 19, 24, gap=0.2))))


def names():
    """Every recording a recipe uses, for copying from the packs."""
    seen, real = set(), _load
    globals()["_load"] = lambda n: (seen.add(n), np.random.default_rng(1).standard_normal(SR * 8))[1]
    for fn, k in FOLEY.values():
        fn(k)
    globals()["_load"] = real
    return sorted(seen)
