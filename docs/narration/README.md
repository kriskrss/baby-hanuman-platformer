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

## Say the names like this

| Name | Say |
|---|---|
| Hanuman | HUH-noo-mahn |
| Maruti | MAA-roo-tee |
| Anjana | UN-juh-naa |
| Kesari | KAY-suh-ree |
| Vayu | VAA-yoo |
| Surya | SOOR-yuh |
| Rahu | RAA-hoo |
| Indra | IN-druh |
| Brahma | BRUH-maa |
| Varuna | VUH-roo-nuh |
| Yama | YUH-muh |
| Kubera | koo-BAY-ruh |
| Vishvakarma | VISH-vuh-kar-maa |
| Airavata | eye-RAA-vuh-tuh |
| Jambavan | JAAM-buh-vaan |
| Sugriva | soo-GREE-vuh |
| Rama, Sita, Ravana | RAA-muh, SEE-taa, RAA-vuh-nuh |
| vanara | VAA-nuh-ruh |
| gada | guh-DAA |
| diya | DEE-yaa |

If the voice gets a name wrong, spell it for the voice the way it sounds and record the line again.

Only add files inside `docs/narration/clips/`. Do not change the game, commit or push.
