# BARI audio

Use the filenames in manifest.json relative to out/. Gain is a linear multiplier for one instance. Keep a compressor or limiter on the mix bus for overlapping cues. Select a random variation for effects and a fixed crow per bird. Panned effects are mono. Screen cues, crowd, stings and music are stereo. Everything is AAC at 48 kHz.

Start looping sources at their loopStart offset and use both manifest loop points. Each has about 120 ms of duplicate audio at both ends for codec padding. Start both fight tracks together at rate 1. Crossfade their gains as tension changes. Both have eight bars at 135 BPM. The menu has eight bars at 84 BPM. Heartbeat is two bars at 60 BPM.

Play super at windup, then hawk, whirl, storm or gale at active phase. Keep actual contact sounds separate. The storm accents follow the six kick positions in moves.js. For the finisher use finishRise about 600 ms before impact, duck other buses during the last 140 ms, then trigger finish on contact. Avoid random rate shifts on timed cues. The preview plays one example of each family across 40 seconds, with some overlapping music and crowd cues, then a 15 second mock exchange. It uses the decoded game assets, manifest gains and a soft limiter.

## Sound design

* Peck uses a high rim stroke and short clap. Wing spreads two hand transients across a gust. Kick and leap layer a recorded thud, granular debris, a pitch-dropping membrane model and a short diffuse reflection. Leap adds a low octave. Charge adds air and a softer transient. Block rolls off above 1.45 kHz. Down adds a second body contact and slowed gravel. Counter adds a brief high resonance.
* Flap combines a weighted air envelope with closely spaced feather transients and a slowed thud. Whiff is the air layer alone. Ruffle repeats small bursts. Step, launch and land use gravel, dust grains and different body weights. Water adds individually swept bubble resonances. Lock adds three irregular wing pushes.
* The three crows are separate field recordings. Cluck and squawk are trimmed, filtered and varispeed hen calls. The latter are dramatic reactions made from natural calls, not recordings of injured birds.
* Super combines a low impact, reverse air and scattered metallic partials. Hawk climbs then reverses. Whirl pulses five times. Storm layers six short kicks. Gale accelerates paired footfalls. Finish uses a separate intake and low extended hit. Fury uses rising metallic grains.
* Slam layers body, membrane and room tails. Cut pans a gust. Move, confirm, back, locked, round, fight, tick and count vary the strike pitch, double strokes, metallic overtones and bass reinforcement. Win and defeat pair rising or falling plucked-string phrases with the drum ensemble.
* Murmur layers offset sections of crowd ambience. Excited adds applause and pitched group calls. Gasp stacks staggered group reactions. Cheer and roar combine the three recordings at different densities. These are constructed crowd reactions, with no location-specific chants.
* Original music uses sampled hand drum attacks, a modeled frame drum with inharmonic membrane modes, small timing deviations, doubled strokes, alternating accents, a sympathetic string drone and plucked melodic figures. The high fight track adds more subdivisions and answering strokes. Heartbeat uses filtered paired drum strokes. The dappu influence is rhythmic and timbral. No actual dappu was recorded.

## Recording credits

Sources are archived under raw/. All recordings were excerpted, filtered, layered or otherwise edited as described above. Include these credits with distribution, especially the Gravity Sound attribution.

| Recording | Author | Licence |
|---|---|---|
| [Medium rooster crowing](https://commons.wikimedia.org/wiki/File:Medium_rooster_crowing.ogg) | alys | Public domain |
| [Small rooster crowing](https://commons.wikimedia.org/wiki/File:Small_rooster_crowing.ogg) | alys | Public domain |
| [Vojníkov, vjezd do statku č.p. 2](https://commons.wikimedia.org/wiki/File:Vojn%C3%ADkov,_vjezd_do_statku_%C4%8D.p._2.ogg), around 3m28s | Juandev | Public domain |
| [Hen cluck](https://commons.wikimedia.org/wiki/File:Hen_cluck.ogg) | Edo.pt2 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Hen announcing shes lain an egg](https://commons.wikimedia.org/wiki/File:Hen_announcing_shes_lain_an_egg.ogg) | alys | Public domain |
| [Dull thud](https://commons.wikimedia.org/wiki/File:Dull_thud.ogg) | gregoryweir | Public domain |
| [Footstep on Gravel (Gravity Sound)](https://commons.wikimedia.org/wiki/File:Footstep_on_Gravel_%28Gravity_Sound%29.mp3) | Gravity Sound | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Bongo sound](https://commons.wikimedia.org/wiki/File:Bongo_sound.wav) | MarleneAyni | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Large crowd medium distance stereo](https://commons.wikimedia.org/wiki/File:360703_eguobyte_large-crowd-medium-distance-stereo.wav) | eguobyte | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Ohhh ahhh](https://commons.wikimedia.org/wiki/File:Ohhh_ahhh.ogg) | starlite | Public domain |
| [Slow starting applause](https://commons.wikimedia.org/wiki/File:Slow_starting_applause.ogg) | stephan | Public domain |

## Rebuild

From this directory on macOS with FFmpeg including AudioToolbox and Python 3.9, run the following commands. The raw recordings are data only. No network access is needed after package installation.

```sh
python3 -m venv .venv
.venv/bin/python -I -m pip install numpy==2.0.2 scipy==1.13.1 matplotlib==3.9.4
.venv/bin/python -I make/build.py
.venv/bin/python -I make/trim.py
.venv/bin/python -I make/check.py
.venv/bin/python -I make/report.py
MPLCONFIGDIR=$PWD/.mpl .venv/bin/python -I make/plot.py
```

The build uses a fixed random seed. check.py decodes every file and creates preview.m4a and measurements.tsv. Columns include byte size, duration (loop region for loops), fourfold oversampled peak, largest absolute channel mean, first sample reaching 3.2% of peak, last 10 ms peak, maximum 63 ms RMS, boundary sample difference and its ratio to the local RMS first difference. For loops, attack and tail are irrelevant. spectra.png compares the first hit of each family with the original thud over 400 ms.
