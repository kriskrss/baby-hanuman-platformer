# Narration brief for Muse

The game needs a narrator, so that children who cannot read yet can follow the story.
**Muse: record every line in [script.json](script.json), then stop.** Claude trims the
recordings and puts them in the game.

| | |
|---|---|
| Voice | **Plucky Trombone**, `avocado_v2:vd2_r82_rep5k_0710_v068_28k_g5k` |
| Speed | **150** |
| Lines | Every entry in `script.json`. `id` is the file name, `say` is the exact text |
| Save as | `docs/narration/clips/<id>.wav` (or `.mp3`), one file per line, for example `level1-1.wav` |

## How

1. Use this voice only. If it is not available, stop and say so. Do not choose another.
2. Say `say` word for word: nothing added, nothing left out. Voice only, no music or effects.
3. Tell it like a bedtime story to a five-year-old: warm, lively, a smile in the voice.
   Quiet and gentle in `world2`, `level11` to `level15`, and `level24`.
4. It is one narrator all the way. Characters may sound a little different, but no acting voices.
5. Lines with `max` belong to a film and must be no longer than that many seconds. If one is
   longer at 150, keep it and list it in `clips/NOTES.md`. Do not cut words or change the speed.
6. Work through the file in order and skip any line whose clip is already there, so that the
   job can be picked up again after a limit.
7. At the end, count the files against `script.json` and list anything missing in `clips/NOTES.md`.

## Names: use the plain spelling

Give the voice each name exactly as `say` spells it: Hanuman, Maruti, Anjana, Surya. **Do not
respell a name by its sound.** The first recording did ("HUH-noo-mahn"), as this brief then
asked, and a transcriber heard "huh nooman" and "so you".

## Second round

[redo.json](redo.json) lists the lines that have a name in them. Record those again, same voice
and speed, plain spelling, and save them as `docs/narration/clips/redo/<id>.wav`. Leave the first
recordings where they are. Listen to `level1-3`, `level1-4` and `level6-4` before doing the rest:
if a name is still wrong, stop and say which.

Only add files inside `docs/narration/clips/`. Do not change the game, commit or push.
