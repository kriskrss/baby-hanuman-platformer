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
| 1 | 8, "Someone reminded him", one shot again | [cutscene-ending/PROMPTS.md](cutscene-ending/PROMPTS.md), shot 7 | 7b | at the very end of the game |
| 2 | 13, "The wind stops", one shot again | [cutscene-open-3/PROMPTS.md](cutscene-open-3/PROMPTS.md) | 5b | before level 11, where World 3 begins |

**Shot 7b** is shot 7 again with its new prompt, saved as `clips/shot-7b.mp4`. Hanuman must be the grown young man of the
other shots in that film. In the first take he was a small monkey.

**Shot 5b** is shot 5 again, saved as `clips/shot-5b.mp4`. Use the same prompt and pictures, and add: "The small flags on
the string are plain marigold yellow and red, one colour each, no stripes." In the first take they came out striped orange,
white and green, like a modern national flag, and the story is set long, long ago. Everything else in that take was right.
It is a nicety: the first take is in the game.

This time make both.

Done Dec 25, 2026: the [narration](narration/README.md), 172 lines at speed 135.

Done Dec 29, 2026 and in the game: the [animation clips](animation/START-HERE.md) and the [world art](world-art/START-HERE.md).

The last batch, [muse-3](muse-3/START-HERE.md) (voices, places, boss animation, boss magic, shop pictures), was put in the game on Dec 30, 2026.

All thirteen films are finished and in the game. Those that end a world: 1, "Not that one", 2, "The thunderbolt", 3, "Breathe", 4, "A name", 5, "Until someone reminds you", 6, "The fee". Those that begin the game and Worlds 2 to 6, and the ending, came on Dec 30, 2026: 7, "Son of the wind", 8, "Someone reminded him", 9, "The best teacher", 10, "He jumped at the sun", 11, "What happens if?", 12, "Presents? For me?", 13, "The wind stops". Film 1 is the standard to match.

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
