# BARI

A local 3D fighting game set near Bhimavaram during Sankranti.

**[Download BARI for offline play](https://github.com/TheM1N9/bari/releases/download/v0.5.3/BARI-game.html)** · [Controls and rules](game/README.md) · [Release](https://github.com/TheM1N9/bari/releases/tag/v0.5.3)

The v0.5.3 download is the previous version. The version shown here, with the title screen, tournament, eight roosters and super moves, is [game/BARI-game.html](game/BARI-game.html). Download that file and open it in a WebGL 2 browser.

Pick one of eight roosters and fight through a five-match tournament, play a single match against the computer, share a keyboard or gamepads with a second player, or watch two computer opponents. A guided training mode teaches every move. Win two rounds to take the match.

![Two roosters face off in front of the BARI letters](game/poster.jpg)

![Choosing a rooster](game/stills/choose.jpg)

![A fight in the ring](game/stills/fight.jpg)

Player one uses **WASD**, **F/G/H**, **Space**, **Q** and **E** for the super move. Player two uses **arrow keys**, **J/K/L**, **I**, **U** and **O**. Press **Esc** to pause. Touch controls are available for solo play. Sound credits are in [game/sfx](game/sfx/README.md).

The game uses fictional rules and a 120 Hz simulation. The earlier film and reconstruction below are separate motion studies. [Read the Godavari research and visual references](research/Godavari.md).

## The full bout

[Open the 3D replay offline](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-fight.html) · [Download the film](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-fight-share.mp4) · [Full-quality 1080p60](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-fight.mp4) · [Eight frames](https://github.com/TheM1N9/bari/releases/download/v0.4.0/BARI-frames.html) · [Source and credits](bout/README.md)

![The pale bird rises above the lime line in the Godavari ring](bout/poster.jpg)

The 48-second film follows two birds from the walk-in to a ring-out. Download the HTML and open it in a WebGL 2 browser. Select **Footage study** to jump to the Bhimavaram exchange at 12.40 seconds. Drag to orbit and switch **Free camera** off to return to the edited shots.

The first exchange uses hand-read poses from 12.40 to 16.04 seconds. The rest of the bout, including its outcome, is choreographed. You can control playback and the camera. The birds follow a fixed sequence.

## Bhimavaram footage study

[Download the interactive replay](https://github.com/TheM1N9/bari/releases/download/v0.3.0/BARI-footage-replay.html) · [Watch the MP4](https://github.com/TheM1N9/bari/releases/download/v0.3.0/BARI-footage-replay.mp4) · [Read the evidence and limitations](footage/EVIDENCE.md)

This separate 6.44-second reconstruction follows [ETV Andhra Pradesh’s 2017 report](https://www.youtube.com/watch?v=uy_JKqa55Us&t=30s) from 30.00 to 36.44 seconds. Select **Measured points** to compare the poses with the hand-read coordinates. Use **Ringside** or **Orbit** to inspect the reconstructed depth. The setting adapts the original lawn to BARI’s dirt ring.

![Pale bird lifting off during the Bhimavaram reconstruction](footage/stills/source_35_56.jpg)

## Original motion study

[Download the standalone viewer](https://github.com/TheM1N9/bari/releases/download/v0.2.0/BARI.html) · [Watch the replay](https://github.com/TheM1N9/bari/releases/download/v0.2.0/BARI-replay.mp4) · [Download the Blender scene](https://github.com/TheM1N9/bari/releases/download/v0.2.0/BARI.blend) · [Project bundles](https://github.com/TheM1N9/bari/releases/tag/v0.2.0)

![Dega and Kaki Nemali in the Blender scene](renders/shot-42.jpg)

Open BARI.html locally in a WebGL 2 browser. The file contains the models, textures, concept gallery, Cycles stills and research guide. Only external source links need a connection. Drag to orbit, select Impact to see the first impulse and use Reset to start at the approach. Playback opens at half speed.

BARI-replay.mp4 is a silent half-speed WebGL capture of the default simulation from the start, 192 frames at 30 fps. BARI.blend contains the same 3.2-second exchange at 60 fps plus its final pose, with animation baked onto transform hierarchies. The scene was built in Blender 5.3.1. The 3 textures are packed. Frames 42 and 80 are rendered in renders/. Lighting and shaders differ between engines. The background spectators are a still panoramic image, with a separate ground mesh and debris. Concept images and environment textures were AI-generated.

This is an authored motion study. The default exchange is original and is not a motion capture or an exact match to observed footage. The birds have separate masses, drag and a simplified wing force. The controller supplies the approach, launch, neck and wing poses, foot targets and recovery. A sphere and vertical capsule per bird approximate contact. A brief toe constraint synchronizes the pose with the contact event. The landing model uses a damped spring and friction. These values are not measurements of live roosters. No betting, blades or injuries are depicted.

## Rebuild

From build/ with Node.js installed, use npm ci, then node make.cjs. The HTML build reads the five art JPEGs, two texture JPEGs, and two existing render JPEGs. The companion notes regenerate into research/. Run node verify.mjs and node posecheck.mjs for the simulation and geometry checks. Node scripts test.cjs and capture.cjs use a local Chrome installation. The capture script targets Apple Metal. Encode the resulting image sequence with FFmpeg at 30 fps for half speed.

To regenerate the Blender scene run node export.mjs and then blender -b --factory-startup --python scene.py from build/. This overwrites the scene and the PNG renders. The script targets Apple Metal. Set scene.cycles.device to CPU on other machines. Update the two JPEG versions of the rendered frames before rebuilding the viewer. Font and Three.js licenses are in the HTML source.
