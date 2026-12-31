# బరి · BARI in Bhimavaram

[Offline 3D player](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-fight.html) · [Smaller MP4](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-fight-share.mp4) · [1080p60 master](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-fight.mp4)

Open the downloaded HTML in a WebGL 2 browser. Everything needed for playback is embedded. The two birds follow a fixed sequence that ends when one crosses the lime line. The bout runs for 47.68 seconds with a stereo soundtrack.

- Choose a scene from the menu, or scrub to a specific moment.
- Drag to orbit. Scroll to change distance. Switch **Free camera** off to return to the film.
- Pause and press the left or right arrow to move one 60 fps frame. Hold Shift to move one second.
- Portrait mode keeps the film's horizontal field of view and places controls below the ring. Some shots intentionally frame a single head, wing or foot.

[Download the standalone frame gallery](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-frames.html) or open [the local version](frames.html) with its [eight stills](stills/) beside it. Select a thumbnail or use the arrow keys to compare shots.

## What comes from footage

The **Footage study** chapter maps 12.40–16.04 seconds of the film to 32.80–36.44 seconds of [ETV Andhra Pradesh's January 2017 Bhimavaram report](https://www.youtube.com/watch?v=uy_JKqa55Us&t=32s). The first 0.30 seconds blend into the tracked stance. The source camera angle takes over at 12.92 seconds. The birds turn and move in the dirt ring using the [hand-read points](src/track.js). The original broadcast took place on grass. The depth, lens, hidden limbs and wing angles are estimates. No broadcast video or sound is included.

For a longer comparison, the [separate reconstruction](../footage/EVIDENCE.md) covers 30.00–36.44 seconds with an optional overlay of the measurements.

The walk-in, midair clash, vault, clinch, recovery and ring-out are original choreography. The drum rhythm is inspired by dappu playing. The spectators and soil use generated artwork. The crowd is a moving panorama with visible mirrored sections. The free camera makes the lack of depth especially apparent.

## Motion and timing

- [Bout](src/fight.js) schedules the actions and the result. [Simulation](src/sim.js) runs at 120 Hz, using damped springs, foot plants, body separation, and a simplified jump model with constant wing assistance. Strike timing and responses are authored. These values are estimates and the simulation has no player-controlled opponent.
- [Tracking](src/solve.js) interpolates measurements and estimates clearance between contacts. [The bird rig](src/bird.js) solves the leg joints and bends the flank and tail feathers away from the soil.
- [Film](src/film.js) maps 42.8 simulation seconds to 47.68 screen seconds with slow motion. [Stage](src/stage.js) handles light, shadows, dust, depth of field and colour. The master averages eight samples per frame.
- [Sound](sound.mjs) places footsteps, drum strokes, wing beats and impacts on the film timeline. [The recording manifest](audio/raw/sources.json) lists the seven source files, authors and licenses, including alternate material.

## Sound credits

Wikimedia Commons lists public domain recordings by alys of [a medium rooster](https://commons.wikimedia.org/wiki/File:Medium_rooster_crowing.ogg), [a small rooster](https://commons.wikimedia.org/wiki/File:Small_rooster_crowing.ogg), [a hen](https://commons.wikimedia.org/wiki/File:Hen_announcing_shes_lain_an_egg.ogg) and [hens leaving a coop](https://commons.wikimedia.org/wiki/File:Hens_leaving_coop.ogg). The crowd recordings are [starlite's voices](https://commons.wikimedia.org/wiki/File:Ohhh_ahhh.ogg) and [stephan's applause](https://commons.wikimedia.org/wiki/File:Slow_starting_applause.ogg), both public domain. [Edo.pt2's hen cluck](https://commons.wikimedia.org/wiki/File:Hen_cluck.ogg) is dedicated under CC0.

## Rebuild and verify

Run the following from the repository root with Node.js, Chrome and FFmpeg installed. The scripts were tested with Chrome on macOS and request Metal. The node_modules symlink in this folder points to the shared build dependencies.

```sh
npm ci --prefix build
cd bout
./sound.sh
node build.cjs
node check.mjs
node rigcheck.mjs
node playtest.cjs
node render.cjs still stills 3.95 13.7 15.16 19.76 22.3 24.6 37.72 42.7
node render.cjs video BARI-fight-silent.mp4 60 8
ffmpeg -i BARI-fight-silent.mp4 -i audio/fight.m4a -c copy -shortest -movflags +faststart BARI-fight.mp4
ffmpeg -i BARI-fight.mp4 -c:v libx264 -crf 23 -preset medium -c:a copy -movflags +faststart BARI-fight-share.mp4
```

The motion check covers planted-foot movement, numerical stability, launch and landing counts, and the outcome. The rig check tests reach, visible vertices against the ground at each simulation tick, and horizontal camera coverage. The playback test runs the full film offline and checks seeking, camera controls, sound and nine viewport sizes. These checks measure internal consistency. Real-world accuracy is limited by the single-camera reference.
