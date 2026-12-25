# Cutscene 1 as a video: the brief

**Done, Dec 25, 2026.** The clips in `clips/` were generated with Muse from this brief and
cut by `tools/cut_cutscene.py` into `assets/story/world1.mp4`. Shot 5 uses the main take;
in `shot-5b.mp4` his clothes change partway. Kept as the template for the next five films.

Everything needed to generate the film, in the order to use it.

1. [SCREENPLAY.md](SCREENPLAY.md): the story, shot by shot, with timing and direction.
2. [STYLE.md](STYLE.md): how it should look, and who is in it.
3. [PROMPTS.md](PROMPTS.md): one prompt per shot, ready to paste.
4. `refs/`: the pictures to attach.
5. `timing-guide.mp4`: a rough cut from stills, for pacing only. Five shots use stand-in crops.
6. `music-48s.m4a`: the music the film is cut to.

## What to hand back

Put the clips in `clips/`, named `shot-1.mp4` to `shot-9.mp4`.

- 16:9, 1920x1080 if possible (1280x720 is fine), 24 frames a second, MP4.
- At least as long as the shot. Half a second extra at each end is ideal.
- No sound needed. The game plays its own music.
- No words in the picture. The game draws the captions, so they stay sharp and can be
  translated later.
- Keep faces and hands out of the bottom quarter: captions sit there.
- No talking mouths. The lines are captions, so lip movement would look out of sync.

Keep more than one take if you like: `shot-6b.mp4` and so on.

## If a full set is too much

Shots 2, 4, 5 and 9 have finished frames to start from, so they are the safest to
generate. The game can hold on a still for any shot that is missing.

## Check each clip

- [ ] Maruti has a boy's face, five fingers, one tail, and his red U tilak.
- [ ] He is wearing exactly what the model sheet shows.
- [ ] The Elder has one garland and a black face with a white ruff.
- [ ] The gada is a golden ribbed mace, not a hammer or a club.
- [ ] No text, watermark or extra people.
- [ ] Shot 9 ends on the reference frame and holds for two seconds.
