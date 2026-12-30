# Baby Hanuman: Jungle of Kishkindha

A painted 2D platformer for the browser. Little Hanuman has spotted a mango that
glows like the sun, and nobody has told him how far away it is.

**Play: https://kriskrss.github.io/baby-hanuman-platformer/**

![The langur elder guards the temple door](docs/preview.jpg)

All six worlds are complete: five levels, a boss and a closing cutscene each. The story for all six
worlds is in [docs/STORY.md](docs/STORY.md); wanted work is in [BACKLOG.md](BACKLOG.md).

## Run it

No build step, no dependencies:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Pushing to `main` deploys to GitHub Pages.

## World 1: Kishkindha

| Level | New idea |
|---|---|
| 1. The First Leap | Run, leap, gada, dash, vines, and a boulder for the cracked wall |
| 2. Lotus Lake | Closed lotus buds are springs; pads and slabs drift |
| 3. The Great Banyan | A climb. Vayu's updrafts lift you; a slip returns you to the last safe branch |
| 4. The Sunken Temple | Dark. Little diyas light as you pass |
| 5. The Elder's Court | All of it, then the langur elder |

## World 2: The Sky Road

| Level | New idea |
|---|---|
| 1. Above the Mist | No ground. Blue cloud melts under you, then gathers again |
| 2. The Goose Road | Ride the geese, and change birds before they turn |
| 3. Monsoon Wall | Lightning lights its spot for a second before it lands |
| 4. The Star Fields | Half the gravity: leap once, then steer |
| 5. The Shadow | The light goes out in bites, then Rahu |

## World 3: The Breathless World

Prana becomes breath. It runs down all the time; bowls of trapped wind refill it, and
at zero the petals start to fall. `E` gives some away to wake whatever is beside him.

| Level | New idea |
|---|---|
| 1. The Cave Mouth | Wake a sleeping breeze and it lifts you |
| 2. Leaves That Do Not Fall | A climb on glass, and on leaves that remember how to fall |
| 3. The Hushed Village | Wake every deer and drum and the fog lifts; drums become springs |
| 4. The Still Sea | A wave behind you remembers to break |
| 5. The Bottom of the Breath | Dark and silent, then the Stillness |

## World 4: The Hall of Boons

| Level | The gift |
|---|---|
| 1. The River Court | Run on water while you keep your speed; slow down and swim |
| 2. The House of Lamps | Light every lamp to open the doors. One fall is forgiven |
| 3. The Maker's Forge | Bronze guards and clockwork birds are springs. Fire is still fire |
| 4. The Treasury | The great gada breaks blue glaze, floors included, and hits twice as hard |
| 5. The Rainbow Gate | Lightning throws him into the sky, then Airavata |

## World 5: The Hermits' Grove

| Level | What changes |
|---|---|
| 1. The Quiet Ashram | Every power, nineteen pots, a mischief counter |
| 2. The Broken Dam | The river, loose, right behind him |
| 3. The Long Walk Back | The same grove right to left, low leaps, no updrafts. What you broke is still broken |
| 4. Carrying Water | No dash. Mend all nineteen pots with `E` |
| 5. The Mirror Pool | No gada. Then his own reflection |

## World 6: The Sun's School

The screen scrolls right to left: he runs backwards, facing his teacher.

| Level | What changes |
|---|---|
| 1. First Light | Each path is shown once, then has to be remembered |
| 2. Mid-Morning | Pages that open and close with the chant |
| 3. Noon | Short, shafts of heat, no shrines |
| 4. The Long Afternoon | Carry Kurma the tortoise to the evening |
| 5. Evening | All of it, then Surya's five questions |

Finishing a level unlocks the next. Best time and mango count are saved in the browser.

## Powers

He learns one in each world and keeps it. The curse in World 5 takes them away level by
level. In World 6 the ones he learned come back; growing giant, which was a gift, does not.

| Power | Learned in | How |
|---|---|---|
| The Great Leap | The Great Banyan | Hold down, then jump |
| The Wind's Son (glide) | The Goose Road | In the air, press jump again and hold |
| A Step on the Air | Leaves That Do Not Fall | Jump again in mid-air. In World 3 it costs a little breath |
| Mahima, to grow | The Maker's Forge | Hold down, then dash. Six seconds, 40 prana, breaks cracked walls |
| Stillness | Carrying Water | Hold heal: prana refills, then petals |
| The Sun's Lesson | Mid-Morning | Each forward swing of the gada throws light |

## Who lives where

| World | Enemies | Stone to throw |
|---|---|---|
| 1 | Bee, cobra, langur | Boulder |
| 2 | Hawk (dives), storm imp | Hailstone |
| 3 | Hush (takes breath) | Glass stone |
| 4 | Clockwork wasp (darts), bronze cobra, ram (charges) | Bronze ball |
| 5 | Crow (dives), boar (charges) | Mossy stone |
| 6 | Firebird (dives), coal spirit, scorpion | Sunstone |

A `!` over an enemy means it is about to spring. After a charge it is dizzy and cannot hurt you.

## Controls

| Action | Keyboard | Controller (standard mapping) | Touch |
|---|---|---|---|
| Run | `A`/`D` or `←`/`→` | Left stick or D-pad | Left thumbstick |
| Jump (hold = higher) | `Space` / `W` / `↑` | A / Cross | Jump button |
| Gada swing / throw boulder | `J` or `X` | X / Square | Gada button |
| Gada whirl, all the way round | hold `W` or `↑`, then `J` | stick or D-pad up, then X / Square | stick up, then Gada |
| Tail dash | `Shift` or `K` | B / Circle, RB or RT | Dash button |
| Pick up boulder, give breath | `E` | LB or LT | Lift button |
| Heal: he sits and meditates (40 prana) | `F` | Y / Triangle | Heal button |
| Pause | `P` or `Esc` | Start | Pause button |
| Restart level | `R` | - | Pause menu |
| Mute | `M` | - | - |

Extras worth discovering: swing the gada downward mid-air onto an enemy to
pogo-bounce; grab a hanging vine mid-leap and pump `A`/`D` to swing higher,
then jump to fly off.

**Controllers:** Bluetooth Xbox, PlayStation and 8BitDo-style controllers work
on desktop and mobile browsers that expose the Gamepad API. A Steam
Controller works when it presents as a standard gamepad. Rumble fires on
hurt and boulder smashes where the browser supports it. The on-screen buttons
hide when a controller connects. A touch brings them back only if it has been idle
for five seconds. In the menus the stick or D-pad moves a highlight, A chooses and
LB/RB turn the worlds; if it disconnects mid-level, the game pauses.

**Touch:** a floating left thumbstick and round buttons appear on
touch-capable devices (multi-touch: run + jump + gada at once), respect
iPhone safe-area insets, and hide while a controller is connected. Landscape plays
best; portrait shows a gentle rotate hint and still plays.

## Settings

The wheel on the title screen and "Settings" in the pause menu open the same card. Everything on it is remembered.

- **Music** and **Sounds and voices** have a slider each. The storyteller goes with the second.
- **Easy mode** gives eight petals instead of five, enemies and shots at about three quarters of their speed, a slightly slower wave, and two seconds of safety after a hit. It can be switched at any moment, even in a fight.
- **Play without internet.** A world is saved on the device (55 to 80 MB) once one of its levels has been opened, unless the browser is set to save data. "Save all" keeps the whole game (about 250 MB). Later visits fetch only what has changed. On a phone, add the game to the home screen to open it like an app.

## Worth knowing

- **Bat it back.** Swing the gada at venom or a thrown mango to return it.
- **Dash through.** Nothing but thorns and water can touch you while you glow gold.
- **Pogo.** Hold down and swing in mid-air to bounce off an enemy.
- **Prana.** Landing hits fills it; 40 heals one petal.
- **Rahu** is smoke until he bites the sun. Hit him while he chews, or bat his embers back.
- **The Stillness** cannot be hit. Fill up at a bowl, dash in close, and give it your breath four times.
- **Airavata** takes no petals. Leap his charge, then push him while he teeters on the edge, three times.
- **Surya's examination** asks five questions, one from each world. The answer is what that world taught you.
- **The boy in the pool** throws every movement back at you. Let go of the controls. When he bluffs, do not flinch.
- **The elder** only hurts when he lands. Leap the ground wave, return his mangoes.

## Code

| File | Holds |
|---|---|
| `src/level.js` | The level kit, the list of worlds, and World 1 as data |
| `src/world2.js` | World 2: levels, skins and Rahu |
| `src/world3.js` | World 3: levels and the Stillness |
| `src/world4.js` | World 4: levels and Airavata |
| `src/world5.js` | World 5: levels and the reflection |
| `src/world6.js` | World 6: levels and Surya's examination |
| `src/mechanics.js` | What later worlds add: geese, lightning, breath, the wave, water, gears, glaze, new foes |
| `src/main.js` | Game rules, input, saving, level flow |
| `src/grand.js` | The magic of the boss fights: entrances, light, slow motion, second phases, endings, and the pillars of shadow and water |
| `src/audio.js` | Music, ambience and effects playback |
| `src/render.js` | Everything drawn on the canvas |
| `src/anim.js`, `src/moves.js` | Frame-by-frame animation: which frame shows when, and the list of frames (made by `tools/cut_clips.py`) |
| `src/story.js` | Cutscene film, captions, panels and player |
| `src/tales.js` | The words of the opening, the scene before each level, and the ending |
| `src/narrator.js`, `src/voiced.js` | Reads the story aloud, and the list of lines recorded so far |
| `src/offline.js`, `sw.js` | Playing without the internet: what each world needs, and the service worker that keeps it |
| `offline.json` | Every file in `assets/` with a fingerprint, written by `tools/make_offline.js` |
| `tools/make_faces.py` | Cuts the speakers' portraits out of the story pictures and films |
| `tools/playtest.js` | Plays every level and proves it can be finished (`EASY=1` for easy mode) |
| `tools/check_levels.js` | Finds shrines, signs, enemies and mangoes put in the wrong place |
| `tools/process_assets.py` | Cuts the painted sheets into sprites |
| `tools/cut_clips.py` | Cuts the clips in `docs/animation/` and `docs/muse-3/` into frame sheets in `assets/moves/` |
| `tools/cut_world.py` | Cuts the pictures in `docs/world-art/` into skies, scenery and things to stand on |
| `tools/synth.py` | The instruments |
| `tools/score.py` | Composes the music of the levels |
| `tools/make_music.py` | Composes the film music and ambience loops, and exports all tracks |
| `tools/make_sfx.py` | Builds the sound effects |
| `tools/foley.py`, `tools/recordings/` | Recipes that layer real recordings into the effects, with the loudness of each |
| `tools/film_scores.py` | Music for films 7 to 13: the opening, the start of Worlds 2 to 6, and the ending |
| `tools/cut_cutscene.py` | Cuts the thirteen films from their clips |
| `tools/make_voice.py` | Hanuman's voice |

After changing a level or a movement number, run:

```bash
node tools/playtest.js
node tools/check_levels.js
```

It loads the real game code, searches for a winning run of each level (about 10
seconds in all), and lists any mango that no attempt came near.

After changing anything in `assets/`, run `node tools/make_offline.js`, or players who have been here
before keep the old file. `check_levels.js` complains if you forget. On localhost nothing is kept
unless the address has `?offline`.

To jump straight to a spot: `?level=3&x=800&y=-1010`.

## Art direction

Painterly storybook, in daylight. Hanuman is a human cartoon child with golden skin,
topknot, red tilak, saffron dhoti and a slim curling tail (Sai's call, Dec 11, 2026).

- **Depth is haze.** Far things are pale and soft; near things are saturated and
  outlined. That is what keeps him readable, so there is no dark wash over the scene.
- **Each place has its own sky**: dawn hills, lotus lake, banyan shade, dusk canopy,
  sunken hall, golden temples.
- **Scenery is soft and upright, things to stand on are crisp and flat.** Skies are calm in the middle, each
  place has its own pieces of scenery (`assets/middle/`) veiled in its haze colour, and nothing tall stands on the path.
- **Movement is frame by frame**, cut from clips. Hanuman stands 93.8 units high in every clip (`HERO_TALL`), and
  the still paintings are only shown until a sheet has loaded. One run stride is 12 frames, starting at a footfall.
- Keep `imageSmoothingQuality` at `medium`. `high` cut the frame rate from 60 to 20.

## Sound direction

The mood is Hollow Knight and Silksong, the notes are Hanuman's: a soft piano, celesta, harp and low
strings in a large, dark room, with bansuri, a bowed voice and hand drums on top, every place in its own raga.
One tune runs through everything: the Maruti motif, a leap up the scale to high Sa
(S G P S') and a tumble back down. Sa is always D, and pitched effects are tuned to it.
The effects live in the same room: few layers, dark tops, quiet when they are routine and big when they matter,
and anything with a note is played by the instruments of the score.

| Track | Where | Colour |
|---|---|---|
| `title` | Title | Harp and bansuri, slow |
| `leap` | The First Leap | Hamsadhwani, playful six |
| `lake` | Lotus Lake | Yaman, still water, every note leaves a ring |
| `banyan` | The Great Banyan | Durga, seven beats to the bar |
| `temple` | The Sunken Temple | Bhairav, low and echoing |
| `court` | The Elder's Court | A slow procession, horns and bowed strings |
| `boss` | The elder's fight | Kirwani, running strings and drums |
| `sky` | Above the Mist, The Goose Road | Bhupali, harp and flute in open air |
| `storm` | Monsoon Wall, The Shadow | Megh, the raga of rain, low strings running |
| `stars` | The Star Fields | The motif in slow motion |
| `still` | World 3 | A few piano notes, and the world holding them |
| `hush` | The Stillness | A note held longer than is comfortable |
| `river` | The River Court, The Treasury | Harp, marimba and flute, new toys |
| `lamps` | The House of Lamps | Slow and courteous, a clock somewhere |
| `forge` | The Maker's Forge, The Rainbow Gate | Anvils in time |
| `sumo` | Airavata | A very large animal trying to dance |
| `ashram` | The Quiet Ashram | Tiptoe pizzicato that keeps breaking into a run |
| `walk` | The Long Walk Back, Carrying Water, The Long Afternoon | Desh, evening |
| `school` | First Light, Mid-Morning, Evening | A class chanting at a run |
| `exam` | Surya's examination | The Maruti motif, in full at last |
| `film2` | The thunderbolt | Written to the film. The motif in full, silence at the bolt, then the motif one note short |
| `film3` | Breathe | Written to the film. Almost nothing until his first breath, which is the missing note |
| `film4` | A name | Written to the film. His new name is three drum strokes, and the last note is a question |
| `film5` | Until someone reminds you | Written to the film. The motif loses a note at a time; the last one is kept in the sky |
| `film6` | The fee | Written to the film. The star brings the last note back, and it stops on a breath in |
| `film7` | Son of the wind | Written to the film. The first thing anyone hears: the motif starts as wind and ends running |
| `film8` | Someone reminded him | Written to the film. The unfinished tune of `film6`, finished at last |
| `film9` | The best teacher | Written to the film. His mother's piano, then hooves, then the motif backwards |
| `film10` | He jumped at the sun | Written to the film. A held breath, then no ground at all |
| `film11` | What happens if? | Written to the film. Tiptoes, and a last note held back before the crash |
| `film12` | Presents? For me? | Written to the film. The world breathes in, then a birthday party |
| `film13` | The wind stops | Written to the film. The instruments leave one by one |
| `story` | The first film and the painted cutscenes | The motif as a lullaby |

- Mangoes picked in quick succession climb the raga of the music that is playing (`RAGA` in `src/audio.js`).
- Footsteps change with grass, stone and wood; the temple echoes.
- After changing story text: `node tools/make_narration.js`, record the changed lines, `python3 tools/cut_narration.py`.
- To rebuild: `python3 tools/make_music.py [track]`, `python3 tools/make_sfx.py [effect]`.
  They need numpy, scipy, pyfluidsynth, FluidSynth, ffmpeg and the soundfont in the credits.
- If a track's length changes, update `LOOPS` in `src/audio.js` to match.

## Assets and credits

- **Paintings:** AI-generated sheets in `assets/concept/`, skies in
  `assets/backgrounds/`, story panels in `assets/story/`. To recut the sprites:
  `pip install pillow numpy scipy`, then `python3 tools/process_assets.py`,
  and after it `python3 tools/cut_world.py pieces`, which repaints the things to stand on.
  The clips and full-size world pictures are not in git, only what is cut from them.
- **Music and sound:** original. Effects layer public-domain recordings; some instruments use MIT-licensed
  samples; see [docs/CREDITS.md](docs/CREDITS.md).
- **Code:** vanilla JavaScript and canvas, no engine.
