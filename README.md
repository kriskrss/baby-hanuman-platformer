# Baby Hanuman: Jungle of Kishkindha

A hand-drawn 2D platformer for the browser. Baby Hanuman has spotted a mango
glowing like the sun, deep past the thorn hollow, the lotus pond and the old
temple door. Leap, swing, bonk — and bring it home.

One level, about 3–5 minutes: dawn clearing → thorn hollow → lotus pond →
banyan canopy → the cracked shrine wall → temple steps.

![Preview composite of the in-game art](docs/preview-composite.jpg)

## Play

No build step, no dependencies. Serve the folder and open it:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

(Opening `index.html` directly from disk mostly works too, but some browsers
block audio loading over `file://`, so the little server is the safe route.
The same folder drops straight onto GitHub Pages as-is.)

## Art direction

Storybook design with painterly depth (Sai's reference, Dec 11, 2026): bright orange
Hanuman with yellow cap, red U tilak and red dhoti, soft shading and rim light,
against a deep green jungle with mist and light rays. Not flat. Contrast
rule still holds: he is always the warmest, brightest thing on screen.

## Controls

| Action | Keyboard | Controller (standard mapping) | Touch |
|---|---|---|---|
| Run | `A`/`D` or `←`/`→` | Left stick or D-pad | Left thumbstick |
| Jump (hold = higher) | `Space` / `W` / `↑` | A / Cross | Jump button |
| Gada swing / throw boulder | `J` or `X` | X / Square | Gada button |
| Tail dash | `Shift` or `K` | B / Circle or RB | Dash button |
| Pick up boulder | `E` | LB or LT | Lift button |
| Heal (40 prana) | `F` | Y / Triangle | Heal button |
| Pause | `P` | Start | Pause button |
| Restart | `R` | — | — |
| Mute | `M` | — | — |

Extras worth discovering: swing the gada downward mid-air onto an enemy to
pogo-bounce; grab a hanging vine mid-leap and pump `A`/`D` to swing higher,
then jump to fly off.

**Controllers:** Bluetooth Xbox, PlayStation and 8BitDo-style controllers work
on desktop and mobile browsers that expose the Gamepad API. A Steam
Controller works when it presents as a standard gamepad. Rumble fires on
hurt and boulder smashes where the browser supports it.

**Touch:** a floating left thumbstick and round buttons appear on
touch-capable devices (multi-touch: run + jump + gada at once), respect
iPhone safe-area insets, and hide while a gamepad is in use. Landscape plays
best; portrait shows a gentle rotate hint and still plays.

## The level

- **Enemies:** jungle bees that patrol then chase, hooded cobras that spit
  venom, and grey langurs who throw mangoes from the branches.
- **Obstacles:** thorn-vine beds, a lotus pond with moving lotus pads,
  crumbling temple stone, swinging banyan vines.
- **Boulders:** little Hanuman is strong. Lift a boulder overhead (`E`),
  carry it (a touch slower), and throw it in an arc (`J` or `E`). It
  flattens enemies with a small shockwave and is the only way through the
  cracked shrine wall. Boulders respawn where you found them.
- **Health & prana:** five lotus petals. Landing gada hits builds prana;
  spend 40 to heal a petal back. Diya shrines are checkpoints — their light
  remembers you.
- **Goal:** reach the temple door and claim the Sun-Mango. Twenty mangoes
  are hidden along the way for the thorough.

## Art direction: the contrast rule

What makes Hollow Knight read so well is character/environment contrast —
the Knight's pale blue over grey, Hornet's red over green — so the hero is
never lost. The same rule is enforced here in rendering:

- The jungle stays **cool, dark and slightly desaturated**: the background
  parallax is dimmed under a teal wash, silhouettes and platforms are
  darker and cooler than the character.
- Baby Hanuman is **warm and fully saturated**, drawn with a soft golden
  aura/rim glow and a clear drop shadow, so he pops instantly against tree
  trunks.
- Hazards and enemies are **hue-distinct**: pale thorn tips, a teal cobra
  with a red tongue, yellow bees, glowing golden mangoes.

## Assets & credits

- **Concept art & sprites:** AI-generated character/world/prop sheets
  (`assets/concept/`), cut into transparent sprites by
  `tools/process_assets.py`.
- **Music:** an original looping theme composed and synthesized in code
  (`tools/make_music.py`) — sparse piano and strings with a tanpura drone,
  bansuri-style flute in a Hamsadhwani-flavoured pentatonic, sitar-like
  Karplus-Strong plucks and tabla-style percussion in a playful 6/8.
  No samples, nothing borrowed from any existing soundtrack.
- **Sound effects:** all synthesized (`tools/make_sfx.py`) — jump, gada
  swing and bonk, bee buzz, cobra hiss, langur chatter, boulder pickup /
  throw / smash, splash, checkpoint bell, and friends.
- **Code:** vanilla JavaScript + canvas (`src/main.js`), no engine, no
  build step.

Regenerate audio any time:

```bash
python3 tools/make_music.py   # -> assets/audio/theme.ogg + theme.m4a (~49 s loop)
python3 tools/make_sfx.py     # -> assets/audio/sfx/*.wav
python3 tools/process_assets.py  # concept sheets -> assets/sprites/*.png
```

## Roadmap

- [ ] Push to GitHub + GitHub Pages once the repo is created
- [ ] Sprite animation frames (run cycle, attack follow-through)
- [ ] A second level: the river crossing to Lanka's shore
- [ ] A gentle boss: the great langur elder guarding the mango grove
- [ ] Hindi title-card toggle, speedrun timer splits
- [ ] Save best time / mango count between visits
