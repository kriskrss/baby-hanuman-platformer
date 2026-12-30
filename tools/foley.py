"""Effects built from real recordings, laid over the tuned parts of make_sfx.py.

Each recipe layers short public-domain recordings (tools/recordings, see docs/CREDITS.md):
usually a body, a crack or texture, and something in key. A list of takes keeps repeats
from sounding alike. The number after the name is how loud the loudest twentieth of a
second should be, in dB; that is the mix, and src/audio.js mostly plays everything at 1.
"""
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np

import synth as s
from synth import SR, band, high, low, noise, tt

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


from make_sfx import SFX, bonk, crunch, flame, glide, mix, ooks, thud, voice, whoosh, OOK, AAK  # noqa: E402

old = lambda name: SFX[name][0](SFX[name][1])                         # the earlier version, as one layer
SAND = ["Fantozzi-SandL1", "Fantozzi-SandR1", "Fantozzi-SandL2", "Fantozzi-SandR2", "Fantozzi-SandL3", "Fantozzi-SandR3"]
STONE = [n.replace("Sand", "Stone") for n in SAND]

# ---------------------------------------------------------------- feet
foley("step-grass", -30, 6)(lambda k: mix(0.24, (0, 1, rec(SAND[k], 1.18, 260, 7500, 0.2)), (0, 0.35, thud(120 + 6 * k, 0.09, 0.4, 45))))
foley("step-stone", -30, 6)(lambda k: mix(0.24, (0, 1, rec(STONE[k], 1.2, 180, 7000, 0.2)), (0, 0.3, thud(150 + 7 * k, 0.07, 0.4, 55))))
foley("step-wood", -29, 4)(lambda k: mix(0.24, (0, 1, rec(f"sfx100v2_footstep_wood_0{k + 1}", 1.25, 90, 5000, 0.2)), (0, 0.35, rec(SAND[k], 1.3, 900, 6000, 0.12))))
foley("step-soft", -31, 4)(lambda k: mix(0.26, (0, 1, rec(SAND[k], 0.8, 200, 1400, 0.24)), (0, 0.5, whoosh(0.2, 700 + 90 * k, 320, 0.25, 0.8))))
foley("jump", -20, 4)(lambda k: mix(0.32, (0, 1, rec(["swosh-11", "swosh-17", "swosh-20", "swosh-15"][k], 1.35, 120)), (0, 0.45, rec(SAND[k], 1.4, 700, 8000, 0.09)),
                                    (0, 0.28, glide([294, 330, 278, 312][k], [588, 660, 556, 624][k], 0.2, 9, 0.7)), (0, 0.25, whoosh(0.2, 900, 2600, 0.3))))
foley("land", -23, 4)(lambda k: mix(0.3, (0, 1, rec(["sfx100v2_wood_hit_01", "bfh1_wood_hit_02", "sfx100v2_wood_hit_02", "bfh1_hit_07"][k], 1.2, 70, 2500, 0.16)), (0, 0.8, rec(SAND[k + 1], 1.05, 300, 7000, 0.24))))
foley("land-hard", -16, 2)(lambda k: mix(0.7, (0, 1, rec(["bfh1_hit_02", "slam_02"][k], 0.95, 45, 3000)), (0.005, 0.55, rec(["bfh1_rock_falling_02", "bfh1_rock_falling_01"][k], 1, 150)), (0, 0.5, rec(SAND[k], 0.8))))
foley("vine", -22, 2)(lambda k: mix(0.6, (0, 1, rec(["paper_04", "paper_03"][k], 0.95, 500, 9000, 0.4)), (0.03, 0.6, rec(["wood_squeak_01", "wood_squeak_02"][k], 0.8, 200, 4000)), (0, 0.4, rec("swosh-22"))))

# ---------------------------------------------------------------- the gada
foley("gada-swing", -19, 5)(lambda k: mix(0.42, (0, 1, rec(["swosh-05", "swosh-14", "swosh-16", "swosh-43", "swosh-42"][k], 1.15, 150)), (0, 0.85, whoosh(0.27, 1900 + 130 * k, 560, 0.4)),
                                          (0.02, 0.25, rec("sfx100v2_air_03", 0.9 + 0.06 * k, 1500))))


def strike(k, size=1.0):
    """Chest, crack, hollow golden body, ring."""
    body = ["bfh1_hit_07", "wood_hit_09", "bfh1_wood_hit_02", "sfx100v2_wood_hit_01", "bfh1_hit_07"][k]
    crack = ["hit_01", "bfh1_hit_05", "hit_02", "bfh1_hit_09", "wood_hit_06"][k]
    ring = ["metal_10", "metal_05", "metal_09", "metal_10", "metal_05"][k]
    return mix(0.62 * size, (0, 0.55, rec(body, 0.95 / size, 70, 1800)), (0, 0.5, thud(66 / size ** .3, 0.4, 2.2, 15 / size)), (0, 0.85, rec(crack, 1, 600)),
               (0, 0.95, bonk([392, 440, 349, 415, 370][k], size)), (0.004, 0.30, rec(ring, [1.0, 1.12, 1.5, 0.89, 0.94][k] / size, 250, 6000)))


foley("gada-hit", -12, 5)(lambda k: np.tanh(strike(k) * 1.3))
foley("gada-ko", -10, 3)(lambda k: np.tanh(mix(1.25, (0, 1, strike(k, 1.5)), (0, 0.6, rec("bfh1_hit_02", 0.8, 40, 900)), (0.01, 0.28, rec("gong_01", [1, 1.12, 0.89][k], 300, 5000)),
                                               (0.10, 0.14, glide(420, 1500, 0.55, 3.2, 0.8)), (0.05, 0.22, s.bar("glock", D6, 1)), (0.12, 0.16, s.bar("glock", D6 + 7, 1)), (0.03, 0.4, rec("swosh-37", 1.1))) * 1.2))
foley("reflect", -15, 2)(lambda k: mix(0.85, (0, 0.9, strike(k + 1)), (0, 0.4, rec("sfx100v2_metal_06", 0.9 + 0.1 * k, 500, 9000)), (0.01, 0.4, s.bar("glock", D5 + 7, 1)), (0.05, 0.4, s.bar("glock", D6, 1)), (0.02, 0.5, rec("swosh-26", 1.3))))
foley("clang", -19, 3)(lambda k: mix(1.1, (0, 1, rec(["metal_08", "metal_10", "metal_05"][k], 1.15, 150, 9000)), (0, 0.45, rec(["metal_hit_01", "bfh1_metal_hit_06", "bfh1_metal_hit_04"][k], 1, 700)), (0, 0.5, old(f"clang-{k % 2 + 1}"))))
foley("dash", -13, 2)(lambda k: mix(0.62, (0, 0.6, np.tanh(thud(70, 0.25, 2.4, 14) * 1.8)), (0, 1, rec(["swosh-26", "swosh-15"][k], 0.85, 60)), (0.02, 0.6, whoosh(0.34, 420, 4200, 0.16, 0.8)),
                                    (0.03, 0.4, rec("sfx100v2_air_02", 1.3, 1200, 9000, 0.42)), (0.02, 0.45, s.ghungroo(0.6, 12, 0.14))))
foley("hurt", -14, 2)(lambda k: mix(0.6, (0, 1, rec(["bfh1_hit_08", "sfx100v2_hit_01"][k], 0.95, 60)), (0, 0.45, rec("bfh1_hit_03", 1.1, 400)),
                                    (0.01, 0.55, s.bansuri([(D5 + 7, 0.07, False), (D5 + 4, 0.08, True), (D5 - 1, 0.2, True)], 1, 1.5))))

# ---------------------------------------------------------------- stone, clay, wood
foley("boulder-pickup", -21, 2)(lambda k: mix(0.65, (0, 1, rec(["bfh1_rock_falling_03", "bfh1_rock_falling_01"][k], 0.85, 90, 5000, 0.5)), (0.28, 0.6, rec("bfh1_wood_hit_02", 0.9, 45, 900))))
foley("boulder-throw", -19, 2)(lambda k: mix(0.55, (0, 1, rec(["swosh-16", "swosh-05"][k], 0.72, 45)), (0, 0.45, rec(SAND[k], 0.8, 200)), (0, 0.35, whoosh(0.4, 260, 900, 0.3))))


def rubble(k, size=1.0):
    crack, tail = ["bfh1_rock_breaking_01", "bfh1_rock_breaking_03", "bfh1_breaking_02"][k], ["bfh1_rock_falling_01", "bfh1_rock_falling_03", "bfh1_falling_05"][k]
    return mix(1.15 * size, (0, 1, rec(crack, 0.85 / size ** .4, 60)), (0, 1, rec("bfh1_hit_02", 0.85 / size ** .4, 38, 1500)), (0.05, 0.6, rec(tail, 0.9)),
               (0.25, 0.32, rec(["bfh1_rock_falling_08", "sfx100v2_stones_02", "bfh1_rock_falling_04"][k])), (0.48, 0.18, rec("bfh1_rock_falling_06", 0.9)))


foley("boulder-smash", -12, 3)(lambda k: np.tanh(rubble(k) * 1.2))
foley("wall-break", -10)(lambda k: np.tanh(mix(2.4, (0, 1, rubble(0, 1.8)), (0.07, 0.7, rubble(2, 1.4)), (0.2, 0.5, rec("bfh1_falling_04", 0.85, 100)), (0.7, 0.3, rec("sfx100v2_stones_03", 0.8)), (0.12, 0.08, s.bell(D4, 1.7, 1))) * 1.2))
foley("crumble", -22, 2)(lambda k: mix(0.7, (0, 1, rec(["bfh1_rock_falling_09", "bfh1_rock_breaking_02"][k], 0.9, 120, 7000, 0.6)), (0, 0.5, rec("wood_squeak_01", 0.55, 80, 1500))))
foley("crumble-fall", -19, 2)(lambda k: mix(1.0, (0, 1, rec(["bfh1_falling_05", "bfh1_rock_falling_03"][k], 0.85, 90)), (0, 0.7, rec("bfh1_rock_falling_02", 0.8, 60)), (0.05, 0.35, rec("swosh-37", 0.8))))
foley("pot-break", -15, 4)(lambda k: mix(1.0, (0, 1, rec(["bfh1_breaking_02", "bfh1_breaking_03", "bfh1_hit_01", "bfh1_breaking_01"][k], 1.1, 150, 8000, 0.7)), (0, 0.8, rec(["dishes_04", "dishes_02", "dishes_04", "dishes_03"][k], [.72, .8, .82, .75][k], 250, 6500)),
                                         (0, 0.5, rec("pot_01", 0.9 + 0.08 * k)), (0.08, 0.3, rec(["bfh1_glass_falling_01", "bfh1_glass_falling_04", "bfh1_glass_falling_02", "bfh1_glass_falling_01"][k], 0.7, 600, 5200)), (0.04, 0.35, rec("splash_08", 1.1))))
foley("mend", -20)(lambda k: mix(1.4, (0, 0.7, rec("wooden_01", 1.1)), (0.13, 0.8, rec("wooden_01", 1.3)), (0, 0.8, old("mend"))))

# ---------------------------------------------------------------- water and weather
foley("splash", -15, 3)(lambda k: mix(1.35, (0, 1, rec(["splash_05", "splash_07", "splash_01"][k], 0.92, 80)), (0, 0.35, rec("splash_04", 1.2, 140, 1200)), (0.1, 0.4, rec("splash_11", 1.1)), (0, 0.22, thud(120, 0.2, 1.5, 20))))
foley("splat", -21, 3)(lambda k: mix(0.4, (0, 1, rec(["slime_07", "slime_01", "slime_02"][k], 1.05)), (0, 0.6, rec("splash_10", 1 + 0.1 * k)), (0, 0.4, rec("slime_04", 1.2, 100, 2000))))
foley("wave-roar", -15)(lambda k: mix(2.6, (0, 0.8, old("wave-roar")), (0.1, 0.9, rec("loop_water_03", 0.62, 60, 6000, 2.4) * np.hanning(int(2.4 * SR))), (0.5, 0.6, rec("splash_11", 0.6)), (0.9, 0.5, rec("splash_04", 0.6))))
foley("thunder", -11, 2)(lambda k: np.tanh(mix(3.2, (0, 0.5, rec("bfh1_rock_breaking_01", 0.9, 700)), (0.02, 1.2, rec("sfx100v2_thunder_01", [1.05, 0.88][k], 32, None, 3.1)), (0, 0.6, thud(48, 0.9, 1.4, 4))) * 1.2))
foley("whoomp", -15, 2)(lambda k: mix(1.1, (0, 0.8, old("whoomp")), (0, 0.8, rec("sfx100v2_air_02", 0.62, 90, 2600, 0.9)), (0, 0.6, rec("bfh1_hit_02", 0.75, 40, 700))))

# ---------------------------------------------------------------- creatures
foley("cobra-hiss", -23, 2)(lambda k: mix(0.8, (0, 1, rec("sfx100v2_air_01", 0.95 + 0.12 * k, 2600, 11000, 0.66, 0.35 * k) * np.minimum(1, np.arange(int(0.66 * SR)) / (0.06 * SR))), (0, 0.35, old("cobra-hiss"))))
foley("strike", -19, 2)(lambda k: mix(0.55, (0, 1, rec(["swosh-15", "swosh-20"][k], 1.05, 80)), (0, 0.55, rec("sfx100v2_air_03", 0.9, 1800)), (0, 0.3, rec(SAND[k], 1))))
foley("dive", -22, 2)(lambda k: mix(1.0, *[(i * 0.075, 0.55 - 0.1 * i, rec("paper_02", 1.5 + 0.1 * k, 250, 3500, 0.09)) for i in range(3)], (0.12, 1, rec(["swosh-38", "swosh-34"][k], 1.05, 100)), (0.15, 0.4, whoosh(0.7, 700, 2100, 0.6))))
foley("charge", -20)(lambda k: mix(1.2, *[(t, g, x) for i, t in enumerate(np.cumsum([0, .09, .16, .09, .14, .08, .13, .08, .12, .08])) for g, x in
                                         ((0.9 if i % 2 else 0.65, rec("bfh1_wood_hit_02", 0.95 + 0.07 * (i % 3), 55, 1500, 0.12)), (0.35, rec(SAND[i % 6], 0.9, 200, 5000, 0.12)))]))
foley("dart", -23, 2)(lambda k: mix(0.5, (0, 0.6, rec("tools_06", 1.4, 800, None, 0.16)), (0.03, 0.5, rec("sfx100v2_metal_04", 1.2 + 0.1 * k)), (0.06, 1, rec("swosh-22", 1.4, 150))))
foley("venom-spit", -23, 2)(lambda k: mix(0.4, (0, 1, rec(["spit_03", "spit_01"][k], 1.15, 200, None, 0.35)), (0, 0.4, old("venom-spit"))))
foley("langur-chatter", -19, 3)(lambda k: mix(0.75, *[(t, 0.9 - 0.08 * i, rec("barking_01", 1.35 + 0.09 * ((i * 2 + k) % 4), 250, None, 0.16)) for i, t in enumerate([[0, .12, .22, .36, .47], [0, .15, .26, .37], [0, .10, .20, .30, .46]][k])],
                                                 (0, 0.3, old(f"langur-chatter-{k % 2 + 1}"))))
foley("langur-yelp", -16, 2)(lambda k: mix(0.45, (0, 1, rec("barking_02", 1.75 + 0.15 * k, 300)), (0.01, 0.5, rec("cute_05", 1.5 + 0.1 * k)), (0, 0.3, old("langur-yelp"))))
foley("elder-call", -17, 2)(lambda k: mix(0.7, *[(t, 1 - 0.1 * i, rec("barking_01", 0.78 + 0.05 * ((i + k) % 3), 120)) for i, t in enumerate([0, .17, .32])], (0, 0.35, old("elder-call"))))
foley("elder-roar", -12)(lambda k: np.tanh(mix(1.4, (0, 1, rec("roar_03", 0.62, 70)), (0, 0.9, rec("troll_02", 0.8, 70)), (0, 0.55, old("elder-roar"))) * 1.1))
foley("elder-leap", -18, 2)(lambda k: mix(0.7, (0, 1, rec(["swosh-16", "swosh-05"][k], 0.62, 45)), (0, 0.6, rec("bfh1_rock_falling_02", 0.9, 80)), (0, 0.4, whoosh(0.55, 220, 1100, 0.35))))
foley("elder-land", -10, 2)(lambda k: np.tanh(mix(1.1, (0, 1.1, rec("bfh1_hit_02", 0.68, 36, 1400)), (0, 0.7, rec("slam_02", 0.75, 45)), (0, 0.4, s.dhol("O", 1)), (0.02, 0.6, rec(["bfh1_rock_falling_01", "bfh1_falling_05"][k], 0.8, 100))) * 1.2))
foley("rahu-growl", -14, 2)(lambda k: np.tanh(mix(1.6, (0, 1, rec(["roar_02", "monster_07"][k], [0.8, 0.95][k], 40)), (0, 0.6, rec("monster_01", 0.6, 150, 3500)), (0, 0.5, old("rahu-growl"))) * 1.1))
foley("chomp", -12)(lambda k: mix(0.85, (0, 1, rec("slam_02", 0.8, 45)), (0, 0.6, rec("eat_01", 0.75, 150)), (0, 0.4, rec("bfh1_rock_breaking_03", 0.8, 300)), (0.2, 0.4, rec("eat_04", 0.7, 200))))

# ---------------------------------------------------------------- small, friendly things
foley("bud", -15)(lambda k: mix(1.0, (0, 1, old("bud")), (0, 0.22, rec("spring_01", 1.15, 200, 5000)), (0, 0.3, rec("plop_02", 1))))
foley("mango", -18)(lambda k: mix(0.75, (0, 1, old("mango")), (0, 0.25, rec("plop_01", 1.1)), (0, 0.10, rec("paper_04", 1.4, 1500, 9000, 0.12))))
foley("lamp", -23)(lambda k: mix(1.0, (0, 1, old("lamp")), (0, 0.35, rec("sfx100v2_air_03", 0.6, 200, 3500))))
foley("page", -25, 3)(lambda k: mix(0.62, (0, 1, rec(["paper_01", "paper_03", "paper_04"][k], [.95, 1.1, 1][k], 200, 9500))))
foley("ui-ok", -21)(lambda k: mix(0.8, (0, 1, old("ui-ok")), (0, 0.4, rec("wood_misc_08", 1.3, 200, 5000, 0.12))))


def names():
    """Every recording a recipe uses, for copying from the packs."""
    seen, real = set(), _load
    globals()["_load"] = lambda n: (seen.add(n), np.random.default_rng(1).standard_normal(SR * 8))[1]
    for fn, k in FOLEY.values():
        fn(k)
    globals()["_load"] = real
    return sorted(seen)
