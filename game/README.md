# BARI

[Download the offline game](https://github.com/TheM1N9/bari/releases/download/v0.5.3/BARI-game.html). That release predates the title screen, tournament, eight roosters and supers described here. Until the next release, run `node build.cjs` and open `BARI-game.html`. Open the HTML in a WebGL 2 browser. The game, art and sounds are embedded. Only the optional links in Rules and Credits need a connection.

| Mode | What it is |
|---|---|
| Tournament | Pick a rooster and beat five rivals over three festival days, each harder than the last. Progress is saved in the browser |
| Versus | One match against the computer on Easy, Normal or Hard |
| Two players | Share one computer with a keyboard, gamepads or both |
| Training | Thirteen short steps, from walking to the final blow |
| Watch | Pick two birds and let the computer fight for both |

There is no network multiplayer. Touch controls work in every mode except Two players.

## How to play

The top bars show balance, the thin bars under them show stamina, and the bars at the bottom show fury (under the top bars on touch screens). Win two rounds to take the match.

| Action | Player 1 | Player 2 | Standard gamepad |
|---|---|---|---|
| Move and circle | W A S D | Arrow keys | Left stick or D-pad |
| Peck | F | J | X or Square |
| Wing slap | G | K | Y or Triangle |
| Kick | H | L | B or Circle |
| Leap | Space | I | A or Cross |
| Guard | Q | U | Left shoulder |
| Super | E | O | Right shoulder |
| Pause or resume | Esc | Esc | Start |

With one controller in a two-player game, the keyboard controls player one and the controller operates player two. With two controllers, each gets one player. Some keyboards drop simultaneous presses.

- Hold guard and peck at close range to lock necks. Tap attacks to win the push and throw.
- Hold guard and kick for an air flurry. Hold guard and leap to fly over the opponent.
- Kick while closing from more than 0.95 m away to charge. Beyond 1.05 m, a kick always triggers a charge.
- Leap while moving away to hop back. Leap while circling to side-step. Guard while moving in to duck under.
- Tap attacks to get up during the eight-second count. A third knockdown ends the round.
- Fury fills as you land and take hits. When it is full, press super to spend it all.
- When a third knockdown would win you the match, the rival stays standing, dazed. Press any attack for the final blow.

## Roosters

| Rooster | Style | Super |
|---|---|---|
| Dega, the hawk | Hits hard, tires fast | Hawk dive |
| Abrasu, the golden | Good at everything | Whirlwind |
| Kaki, the crow | Quick feet, easily hurt | Thunder kicks |
| Nemali, the peacock | Never tires, lighter blows | Storm charge |
| Sethu, the white | Hard to move, slow | Storm charge |
| Parla, the speckled | Long breath, softer hits | Thunder kicks |
| Pingala, the tawny | Strong and steady, slow to turn | Whirlwind |
| Kauju, the ember | Fast and fierce, falls easily | Hawk dive |

Names and feather colours follow Telugu guides such as [NTV Telugu](https://ntvtelugu.com/top-story/do-you-know-what-is-called-pandem-kollu-118209.html). Titles, strengths and supers are invented. In computer against computer matches (`node balance.mjs 20`), every rooster won between 45% and 55%.

## Setting and rules

The game takes place in a fictional Sankranti ring near Bhimavaram. [TV9 Telugu](https://tv9telugu.com/andhra-pradesh/nemali-punju-won-one-crore-kodi-pandem-bet-in-tadepalligudem-watch-video-1447534.html) uses the name dinki pandem for a bladeless contest in West Godavari. [BIG TV Telugu](https://www.bigtvlive.com/lifestyle/from-training-to-feeding-how-fighting-roosters-are-prepared-under-new-rules.html) describes weight matching and a three-round format.

The boundary rule draws on a [Tamil Nadu account](https://caleidoscope.in/art-culture/cock-fighting-in-tamilnadu). The inactivity rule draws on a [Thai account](https://www.siamfightmag.com/en/muay-thai-and-cockfighting/). The rules screen labels those influences separately. All scores, timing, limits and numerical thresholds are game design choices. No betting, blades or graphic injuries are depicted.

The [rulebook](src/rules.js) drives the referee and the move table. The [simulation](src/sim.js) runs at 120 Hz. [Strikes](src/moves.js) use points on the attacking limb and simplified collision shapes on the opponent with 4–6 mm of tolerance. Visible feather tips are excluded. Jumps combine estimated gravity and lift with scripted steering. Free movement, contact and the player's inputs determine the outcome.

[Regional research](../research/Godavari.md) · [Footage study](../footage/EVIDENCE.md) · [Sound sources and credits](sfx/README.md)

## Build and checks

Run from the repository root with Node.js installed. The game directory links to the shared build dependencies. Chrome tests use Playwright and target macOS with Metal. Recreating the sound files also requires FFmpeg.

```sh
npm ci --prefix build
cd game
node build.cjs
node check.mjs 100 normal normal
node check.mjs 100 normal normal --alternate
node rulestest.mjs
node reach.mjs
node overlap.mjs 12 normal assert
node selfcheck.mjs 3 list assert
node rigcheck.mjs 1000 1
node balance.mjs 20
node playtest.cjs
node padtest.cjs
node uitest.cjs
```

The sound set in [sfx](sfx/README.md) was made by GPT-6.3 Astra from public domain, CC0 and CC BY 4.0 recordings plus synthesis. The build reads the recording credits from the sound README and embeds them in **Options → Credits**, including the Gravity Sound attribution. [The sound engine](src/sound.js) decides when each clip plays. To change the rooster portraits, run `node portraits.cjs` and then `node build.cjs` again. The HTML also includes font and Three.js licenses.

## Contact checks

The [collision solver](src/body.js) uses tapered capsules along the trunk, neck, head and beak. It resolves contact at the affected body parts. Raised feet adjust to the surface, wings fold and neck feathers flatten under pressure. Interrupted jumps bring the feet down with the hips. The two birds alternate who acts first on each simulation tick.

[The overlap test](overlap.mjs) samples every fourth fight tick across 12 seeded Normal matches. It checks selected mesh vertices against the opponent’s trunk, neck and skull approximations. Poses more than 1.05 m apart count as clear. The test flags penetration deeper than 4 mm and fails if the flagged share exceeds 1% or estimated depth exceeds 3.5 cm. It cannot detect every intersection. Brief clipping during impacts and loose tail feathers brushing through the opponent are still possible.

Neck feathers bend with the neck and spread across the shoulders. The rig limits how far the head can tuck toward the chest and adjusts the wings, hocks and feet to reduce clipping.

[The self-contact test](selfcheck.mjs) samples both birds every 12th simulation tick in three seeded Normal versus Hard matches. It also samples every eighth tick during crowing, wing displays, shaking, knockdowns and lying down. It counts overlaps deeper than 6 mm against simplified body shapes. It skips feather roots and does not check loose feathers against each other. Tight bends can still push neck feathers about 1 cm into the neck. In one sampled midair dodge, thigh feathers crossed into the neck by 2.6 cm.

The match audit checks scores, stamina, balance, cooldowns, combo length and contact gaps. The rig check samples a seeded match at the specified stride. Passing one seed does not cover every possible pose. The browser tests cover keyboard play, simulated controllers, emulated phone layouts, a full tournament with a reload in the middle, the whole lesson and the level of the final sound mix. Physical phone and gamepad testing is still outstanding.

## Crowd and lighting

[The arena renderer](src/stage.js) and [lighting shaders](src/light.js) share one low sun. The game exposes seven effects through `bari.FX` for performance tests.

| Effect | Where it is |
|---|---|
| Procedural noise | Soil clods and scuffs, wet edges, feather barbs, skin, haze and palm shade |
| Roughness | Dust, packed earth, damp earth and water each reflect differently |
| Ambient occlusion | Screen-space, 24 cm reach |
| Soft shadows | Penumbra grows with distance from the caster |
| Planar reflection | Half-size mirror pass, seen in the sprinkled patches |
| Subsurface scattering | Comb, wattles, feather edges and shanks, using thickness from the shadow map |
| Particles | Dust, feathers, motes and water drops |
| Volumetric light | Ray march through the shadow map and palm gaps |
| Motion blur | Per-part motion, 1/170 s shutter |

The spectators face the ring in a single 360° panorama wrapped around a cylinder with a radius of 4.15 m. The crowd sways during play. Individual spectators cannot track the birds with their eyes. Some hands look indistinct up close. See the [art notes and prompts](art/panorama/notes.md) for how the two AI-generated panels join.

To rebuild [the panorama](art/loop.jpg) from the game directory, run the following command with FFmpeg.

```sh
ffmpeg -i art/panorama/a2.png -i art/panorama/b2.png -filter_complex hstack -q:v 2 -pix_fmt yuvj420p art/loop.jpg
```

If frame times stay high, the renderer disables reflections, ambient occlusion, light shafts and motion blur in that order before reducing resolution. Touch devices with coarse pointers and no hover start with reflections and occlusion off.

Run `node fxcheck.cjs /tmp` with Chrome and FFmpeg installed to capture a frozen frame with each switch disabled in turn. Check motion blur during live play since the paused scene has no motion.
