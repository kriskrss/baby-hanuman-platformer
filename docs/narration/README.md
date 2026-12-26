# Narration brief for Muse

The game needs a narrator, so that children who cannot read yet can follow the story.
**Muse: record every line in [script.json](script.json), then stop.** Claude trims the
recordings and puts them in the game.

| | |
|---|---|
| Voice | **Plucky Trombone**, `avocado_v2:vd2_r82_rep5k_0710_v068_28k_g5k` |
| Speed | **135** |
| Lines | Every entry in `script.json`. `id` is the file name, `say` is the exact text |
| Save as | `docs/narration/clips/speed-135/<id>.wav` (or `.mp3`), one file per line, for example `level1-1.wav` |

## How

1. Use this voice only. If it is not available, stop and say so. Do not choose another.
2. Say `say` word for word: nothing added, nothing left out. Voice only, no music or effects.
3. Tell it like a bedtime story to a five-year-old: warm, lively, a smile in the voice.
   Quiet and gentle in `world2`, `level11` to `level15`, and `level24`.
4. It is one narrator all the way. Characters may sound a little different, but no acting voices.
5. Lines with `max` belong to a film and must be no longer than that many seconds. If one is
   longer at 135, keep it and list it in `clips/speed-135/NOTES.md`. Do not cut words or change the speed.
6. Work through the file in order and skip any line whose clip is already in `clips/speed-135/`, so that the
   job can be picked up again after a limit.
7. At the end, count the files against `script.json` and list anything missing in `clips/speed-135/NOTES.md`.

## Names: use the plain spelling

Give the voice each name exactly as `say` spells it: Hanuman, Maruti, Anjana, Surya. **Do not
respell a name by its sound.** The first recording did ("HUH-noo-mahn"), as this brief then
asked, and the names came out wrong.

## This is the second recording

The first one, at speed 150, was too fast for small children and said the names wrong. It is still
in `docs/narration/clips/`. Leave it there and do not reuse any of it: all 172 lines are recorded
again at 135, so that the whole story has one pace.

**Test first.** Record only `level1-3`, `level1-4` and `level6-4`, then stop and ask the user to
listen to the names. Record the rest only when they say the names are right. If they are wrong,
try other spellings on those three lines, and write the spelling that worked for each name in
`clips/speed-135/NOTES.md`.

Only add files inside `docs/narration/clips/`. Do not change the game, commit or push.
