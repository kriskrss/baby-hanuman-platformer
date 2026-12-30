# Credits

## Instrument samples

The strings, sitar, santoor, harp, marimba, kalimba, glockenspiel, bass, shehnai and
choir in the music and effects are played with **MuseScore_General.sf3**, version 0.2,
used under the MIT license. Its notices, as it asks:

> # MuseScore_General.sf2
> ---
> 
> Current version: 0.2  13th May 2020
> 
> This is a scaled-down version of **MuseScore_General-HQ.sf2** that replaces some of the larger instruments to save memory and CPU on older PCs. This SoundFont is currently a work-in-progress. Detailed information on presets and sample sources used can be found in "MuseScore_General_Sample_Sources.csv". All instruments without attribution are still using samples from FluidR3Mono.
> 
> FluidR3 (original version) by Frank Wen Copyright (c) 2000-02
> 
> Mono conversion (FluidR3Mono) by Michael Cowgill Copyright (c) 2014-17
> 
> Adaptation for MuseScore_General.sf2 by S. Christian Collins Copyright (c) 2018-19
> 
> Temple Blocks instrument provided by Ethan Winer Copyright (c) 2002
> 
> Drumline Cymbals provided by Michael Schorsch Copyright (c) 2016
> 
> MuseScore_General.sf2 is shared under the MIT license as described in COPYING, as was FluidR3Mono and FluidR3 before it.
> 
> The COPYING and README files from the original FluidR3GM file are now displayed here for reference.
> 
> The acknowledgements and copyright notices above must be included in any derivative work.
> 
> 
> README
> ---
> 
> Fluid (R3) SoundFont
> 
> Copyright (c) 2000-2002, 2008 Frank Wen <getfrank@gmail.com>
> 
> I hereby release Fluid under the MIT license, as described in COPYING.
> 
> 
> Thanks to Toby Smithe for helping to get Fluid included in Ubuntu.
> 
> This package, of course, is the original Release 3 of Fluid.  
> 
> 
> Fluid was constructed in part from samples found in the public domain that I
> edited/cleaned/remixed/programmed and largely from recordings of my own and
> in conjunction with the people below who helped along the way:
> 
> Suren M. Seron
> Scott Hanan
> Steve Aupperle
> Chris Gillman
> Alex Taubr
> Chris Prola
> Andrew Klenk
> Winfried Hubbe 
> Dylan
> Tim
> Gort
> Uros Katic 
> Ethan Winer (http://www.ethanwiner.com) 
> 
> 
> It's obviously been a few years since the project, but its nice to see that
> people are still enjoying my work and getting good use out of it.  As always,
> I'd like to hear some work done with Fluid so email me, or just email me to
> say hello and tell me what is going on in the computer musician world.
> Who knows, maybe I'll kick start this project again? ;)
> 
> 
> COPYING
> ---
> 
> Mono version:  Copyright (c) 2014-16 Michael Cowgill 
> Copyright (c) 2000-2002, 2008 Frank Wen <getfrank@gmail.com>
> 
> Permission is hereby granted, free of charge, to any person
> obtaining a copy of this software and associated documentation
> files (the "Software"), to deal in the Software without
> restriction, including without limitation the rights to use,
> copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the
> Software is furnished to do so, subject to the following
> conditions:
> 
> The above copyright notice and this permission notice shall be
> included in all copies or substantial portions of the Software.
> 
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
> EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
> OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
> NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
> HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
> WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
> FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
> OTHER DEALINGS IN THE SOFTWARE.
> 

The soundfont itself (38 MB) is not in this repo. To rebuild the audio, put it in
`tools/soundfonts/`, from
https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/

## Hanuman's voice

Spoken by **Kokoro-82M** (hexgrad, Apache License 2.0,
https://huggingface.co/hexgrad/Kokoro-82M), then reshaped into a child's voice with
WORLD (pyworld). To rebuild, download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from
https://github.com/thewh1teagle/kokoro-onnx/releases and see `tools/make_voice.py`.

## Recorded sounds

The recordings in `tools/recordings/` are layered into the effects by `tools/foley.py`, and into the rain, lake and cave behind the levels by `tools/make_music.py`. All are
marked CC0 (public domain) on OpenGameArt; no credit is required, and it is given gladly:

- 100 CC0 SFX, https://opengameart.org/content/100-cc0-sfx
- 100 CC0 SFX #2, https://opengameart.org/content/100-cc0-sfx-2

- 75 CC0 breaking, falling and hit sounds, https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx
- 100 CC0 metal and wood sounds, https://opengameart.org/content/100-cc0-metal-and-wood-sfx
- 40 CC0 water, splash and slime sounds, https://opengameart.org/content/40-cc0-water-splash-slime-sfx
- 80 CC0 creature sounds, https://opengameart.org/content/80-cc0-creature-sfx
- Fantozzi's footsteps, https://opengameart.org/content/fantozzis-footsteps-grasssand-stone
- Swishes by qubodup (Iwan Gabovitch), https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes

## Everything else

The compositions are original. The tanpura, tabla, dhol, bells and conch, the rest of
the ambience and the tuned part of the effects are modelled in `tools/synth.py`, `tools/make_music.py` and
`tools/make_sfx.py`.

The files named `muse-*` are animal voices and places made with Muse for this game: elephant, goose, goat, langurs, cobra, hawk, boar, bees, jungle, lake, rain, cave, wind and night.
