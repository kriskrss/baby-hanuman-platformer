# Muse queue

Work for Muse on this game. **Muse: open this file, do the first film that is not finished,
then stop.** Claude writes the briefs and puts the finished clips in the game.

## How to pick up work

1. Go down the table. A film is finished when its `clips/` folder has every "shot to make" of
   the table below. Take the first film that is missing shots, and make only the missing ones.
2. Read that film's `PROMPTS.md` and [cutscene-1/STYLE.md](cutscene-1/STYLE.md).
3. The character sheets and key paintings are ready in the film's `refs/`. Look at them first.
4. Make one clip per shot, with its prompt as written and its pictures attached.
5. Look at every clip against the checklist below. Redo it once if it fails. If it still
   fails, keep the better take and say what is wrong in `clips/NOTES.md`.
6. Stop after one film.

Only add files inside `docs/cutscene-*/refs/`, `docs/cutscene-*/clips/` and `docs/narration/clips/`. Do not change
the game, edit the clips together, commit, or push.

| Order | Film | Brief | Shots to make | Plays |
|---|---|---|---|---|
| 1 | 7, "Son of the wind" | [cutscene-intro/PROMPTS.md](cutscene-intro/PROMPTS.md) | 1 to 12 | the very first time the game is opened, before level 1 |
| 2 | 8, "Someone reminded him" | [cutscene-ending/PROMPTS.md](cutscene-ending/PROMPTS.md) | 1 to 9 | after film 6, at the very end of the game |
| 3 | 9, "The best teacher" | [cutscene-open-6/PROMPTS.md](cutscene-open-6/PROMPTS.md) | 3, 4, 5, 6, 7, 8, 9 | before level 26, where World 6 begins |
| 4 | 10, "He jumped at the sun" | [cutscene-open-2/PROMPTS.md](cutscene-open-2/PROMPTS.md) | 1 to 5 | before level 6, where World 2 begins |
| 5 | 11, "What happens if?" | [cutscene-open-5/PROMPTS.md](cutscene-open-5/PROMPTS.md) | 1 to 5 | before level 21, where World 5 begins |
| 6 | 12, "Presents? For me?" | [cutscene-open-4/PROMPTS.md](cutscene-open-4/PROMPTS.md) | 3, 4, 5, 6 | before level 16, where World 4 begins |
| 7 | 13, "The wind stops" | [cutscene-open-3/PROMPTS.md](cutscene-open-3/PROMPTS.md) | 4, 5, 6, 7, 8 | before level 11, where World 3 begins |

These seven replace the long scenes that are still pictures: the opening of the game, its ending, and the beginning of Worlds 2 to 6.
The most important come first, so it is fine if the limit is reached before the end of the list. Where a shot is marked
"already there", Claude uses a clip from an earlier film; do not make it again.

Done Dec 25, 2026: the [narration](narration/README.md), 172 lines at speed 135.

Done Dec 29, 2026 and in the game: the [animation clips](animation/START-HERE.md) and the [world art](world-art/START-HERE.md).

The last batch, [muse-3](muse-3/START-HERE.md) (voices, places, boss animation, boss magic, shop pictures), was put in the game on Dec 30, 2026.

Films 1, "Not that one", 2, "The thunderbolt", 3, "Breathe", 4, "A name", 5, "Until someone reminds you", and 6, "The fee", are finished and in the game. Film 1 is the standard to match.

## What to hand back

- `clips/shot-1.mp4`, `clips/shot-2.mp4` and so on. Extra takes: `shot-2b.mp4`.
- 16:9, 1280x720 or larger, 24 frames a second, H.264 MP4, no sound needed.
- **At least one second longer than the length given**, so there is room to trim.
- Reference pictures as JPG in `refs/`, with the file names given in the brief.

## Check each clip

- [ ] Hanuman has a boy's face, one tail, a red U tilak, and only the jewellery in his model sheet.
- [ ] He wears the same clothes from the first frame to the last.
- [ ] Each god matches their reference picture and looks dignified.
- [ ] The gada is a golden ribbed mace.
- [ ] No text, watermark, extra people or moving mouths.
- [ ] Faces stay out of the bottom quarter, where the captions go.
- [ ] Shots that ask for stillness at the end really are still.
