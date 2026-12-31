# Bhimavaram replay · evidence and fidelity

The reference is [ETV Andhra Pradesh’s Bhimavaram report](https://www.youtube.com/watch?v=uy_JKqa55Us&t=30s), published 13 January 2017.

The on-screen ticker reads "కోడిపుంజులకు కత్తులు కట్టకుండానే పందేలు" (fought without tying knives), and the location tag reads భీమవరం, ప.గో. జిల్లా (Bhimavaram, West Godavari).

**Matched section:** 30.00 to 36.44 s. No cut was visible in the frames sampled. The stream is 25 fps, 656x480.

The source was viewed and stepped through in a browser. The images, MP4 and offline viewer in this folder show our own 3D reconstruction. No source footage, sound or broadcast graphics are included.

## Matched moments (source seconds)

| Time | Footage | Replay |
|---|---|---|
| 30.00–31.20 | Both square up and lower their heads | Same positions and steps |
| 31.20–33.24 | Long face-off, hackles open | Same, read about every 0.5 s |
| 33.48–33.72 | Heads lift, red bird shifts a foot | Same |
| 34.72–35.00 | Red bird drops and darts in | Same |
| 35.04–35.12 | Red bird strides and rears; pale bird's wings go up | Same |
| 35.16–35.32 | Red bird airborne, feet forward; pale bird driven low | Same, depth estimated |
| 35.36–35.60 | Red bird lands and sits back, tail flat on the ground | Same |
| 35.52–35.92 | Pale bird leaps, seen from behind, closer to camera | Same, rotation estimated |
| 35.96–36.44 | Pale bird lands and turns; both face off again | Same |

Readings are about 0.4 s apart in the face-off, and mostly 0.04 s apart from 35.00 to 36.00 s.

## What was read, estimated and changed

- **Read by eye from a 10% grid:** body, head and visible foot positions, launch and landing times, camera pan (about 9 degrees), main plumage colours.
- **Estimated by eye:** wing angles, body heading, pitch and roll. Motion blur is heavy from 35.08 to 35.92 s.
- **Assumed:** 32 degree vertical field of view, camera 0.84 m high and tilted 16 degrees down. Real size, distance and jump height depend on this and could be off by a fifth or more.
- **Hidden in the source:** the pale bird's feet from about 35.24 to 36.20 s, and its head behind the channel banner from 35.56 to 35.84 s.
- **Least certain:** the pale bird's fall, 35.24–35.40 s. It may roll further onto its side than shown.
- **Changed:** a lawn and concrete path became BARI's earth ring, crowd and low sun. The birds are original models with approximate markings. Contact is non-graphic. There is no sound or motion blur.

## Verification

The two birds follow 93 hand-read poses. A camera ray and an estimated depth place each head and torso, so agreement on those points is expected by construction. The measured points overlay shows the closest sampled time. Dashed lines indicate inferred foot locations.

The solver groups nearby foot readings into a single planted step using both 3D separation and screen distance. A moving upper-leg joint lets the shank reach the target. The toes uncurl before landing. Flank feathers bend at the ground, and the tail lifts when the body rolls.

In a 656 × 480 reference frame, the average distance between the projected foot targets and the hand readings is 6.3 pixels for the pale bird and 4.1 pixels for the red bird. The largest discrepancy is 29.1 pixels. This measures the fit to the hand readings. It cannot establish the true depth or physical forces.

The geometry test checks every mesh vertex in 645 poses at 10 ms intervals. Chrome playback on the test Mac ran at about 60 fps. The replay, cameras, keyboard, point overlay and phone layout passed offline with no external requests.

<details><summary>Output from <code>node verify.mjs</code></summary>

```text
outlier pale 31.2 far 29 px
pale 46 keys. Reprojection error in source pixels (656x480):
   body { n: 46, mean: 0, p90: 0, max: 0 }
   head { n: 46, mean: 0, p90: 0, max: 0 }
   feetSeen { n: 45, mean: 6.3, p90: 13.1, max: 29.1 }
   feetInferred { n: 26, mean: 8.5, p90: 14.6, max: 21.3 }
   body height 0.14 to 0.48 m, peak body speed 3.5 m/s, planted-foot slip within a step 0.0000 m
red 47 keys. Reprojection error in source pixels (656x480):
   body { n: 47, mean: 0, p90: 0, max: 0 }
   head { n: 47, mean: 0, p90: 0, max: 0 }
   feetSeen { n: 92, mean: 4.1, p90: 11, max: 18.4 }
   feetInferred { n: 2, mean: 6.1, p90: 12.2, max: 12.2 }
   body height 0.19 to 0.46 m, peak body speed 4.0 m/s, planted-foot slip within a step 0.0000 m
pale leg overreach: frames 0/645 max 0.0 cm
red leg overreach: frames 0/645 max 0.0 cm
pale foot misses solved target: frames 0/645 max 0.0 cm
red foot misses solved target: frames 0/645 max 0.0 cm
lowest vertex { y: 0.0005619793620011294, part: '14082', t: 33.9, bird: 'red' } triangles 192920
poses with any vertex below ground: 0
```
</details>

## Rebuild

From the repository root, run `npm ci --prefix build` and then change into `footage/`. Its `node_modules` link points to the build dependencies.

- `node build.cjs` creates the offline viewer.
- `node verify.mjs` checks the pose and ground constraints.
- `node playtest.cjs` checks the viewer in Chrome.
- `node capture.cjs` renders the 161-frame source-camera replay with Chrome and FFmpeg.
- `node shots.cjs stills source:35.08 source:35.24 source:35.56 source:35.8 ring:32.2 ring:35.24` regenerates the six stills.
