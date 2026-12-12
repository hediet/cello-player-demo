# Dvorak cello fingering study

[Play the study](https://hediet.github.io/cello-player-demo/) or open
[the standalone viewer](./docs/index.html) offline. The two landscape pages
cover the Cello Concerto in B minor, Op. 104, I. Allegro, from beat four of
bar 223 through the fortissimo B octave in bar 267. Bar 222 is a cue.
There are 473 solo attacks, including 93 double stops. Tap either head of
a chord to select both notes (566 clickable noteheads in total).

The source is the Simrock solo part (1896, plate 10540, pp. 4-5). The
descent into rehearsal 12 differs between the two printings. Bars 257-260
use the second printing, which better matches the recording. The study
follows the main double-stop line, not the smaller alternative staff.
The 58 printed fingering marks are preserved; the rest are suggestions.
The recurring sixteenths use 1-2-3-2 on D-D-A-D, with the printed change
in bar 246 and the single-string passage in 247. Bar 256 introduces the
printed thumb position (T-1-3-1).

## Exploring the score

**Play** starts at the selected note, or with a short lead-in on first
opening. Switch between **Recording** (John Michel with orchestra) and
**Model cello** (synthesized solo) without losing the position, speed or
pause state. The model is silent during the lead-in. Both sources support
half, three-quarter and full speed without changing pitch.

Tap a note or rehearsal mark while playing, or seek with the timeline
below the score. The score marks the sounding note while the hand prepares
the next stop. Pause freezes both, even mid-shift or mid-vibrato.

With playback paused, tap a note or step in either direction to move
directly from the displayed hand, without replaying an earlier transition.
The slider under the hand scrubs that move. Identical fingerings stay still.
Player view looks from above the nut toward the bridge, with A-D-G-C from
left to right. Toggle it for a front view. Drag to rotate, pinch to zoom,
or choose Full cello.

Gold rings fill at the written contacts. Mint numbers show fingers already
down and white trails show guides. The finger playing the highlighted note
is fully opaque, other fingers held down are 75% opaque and lifted fingers
are 50% opaque. On a bow-only crossing the emphasis changes, not the pose.

Try the sustained A-flat at rehearsal 10 for vibrato, the late 3-to-3
slide in bar 230 and the 3-to-2 handoff in bar 239. Compare the light
guide shifts in the sixteenths with the descending octave slides in
bar 265. In bar 266 the thumb and ring finger glide together up the scale.

## Recording and synchronization

[John Michel, cello: Dvorak, Cello Concerto in B minor, Op. 104, I. Allegro](https://commons.wikimedia.org/wiki/File:JOHN_MICHEL_CELLO-DVORAK_CELLO_CONCERTO_IN_B_MINOR_1st.ogg)
via Wikimedia Commons. The recording and the synchronized audiovisual
study are licensed under [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).
The viewer retains the separate Three.js MIT notice. The hand shows a
suggested fingering, not a reconstruction of the soloist's movements.

[The excerpt](./recording/michel.flac) is 10:16.000 to 12:30.500 of the
source, with 3x gain, a 55 ms fade-in and a 1.1 s fade-out. Stereo FLAC
preserves the decoded excerpt without another lossy encode and avoids
MP3 frame offsets when seeking. The clip is embedded in the standalone
viewer; playback does not contact a streaming service.

[The timing map](./recording/onsets.json) gives milliseconds from the
start of the clip, grouped by bar. Both notes of a double stop share one
attack. The map includes the grace note, rests, final release and selected
glides, but not the orchestral cue. The times were
estimated by matching the score's pitches to harmonic energy measured
every 5 ms, fitting variable note lengths through the runs, then checking
pitch traces and changes in energy around ambiguous attacks. Quiet entries
and repeated pitches are less certain. Animato starts at 1:07.915,
rehearsal 11 at 1:29.300 and rehearsal 12 at 1:59.055.

Every playback frame uses the audio element's current time to find the
sounding note and sample the adjacent hand poses. Longer shifts start
earlier; bow-only changes do not move the hand. Dropped frames do not
queue moves or change the tempo.

## From the recording to the model

- [The offline analysis](./tools/analyse.py) looks for harmonics near
  the written pitch. It downweights frames where odd and even harmonics
  disagree. [The measurements](./recording/expression.json) include
  43 sustained pitch contours at 10 ms intervals, harmonic strengths
  for all 566 notes and the broad dynamics of the excerpt.
- [The performance model](./tools/performance.mjs) converts pitch changes
  to travel along the string. The hand rocks around the moving pad, with
  the elbow kept near its resting position. Measured portamenti keep
  contact through the pitch change; a light guide slide need not sound.
- The build samples the solved contacts every 5 ms. Pitch comes from
  `open frequency * 690 / (690 - stop in mm)`, not directly from the
  target pitch. A lifted finger stops exciting its string, supporting
  fingers add no voices, and double stops excite both strings.
- [The browser worker](./tools/sound.js) renders a 24 kHz mono WAV in
  memory from those frequencies and up to 20 harmonics per voice, with
  attacks, releases and short reflections. This is synthesis, not an
  isolated cello track or a simulation of the bow. The orchestra can
  influence the estimated pitch, tone and dynamics.

## Build and check

From the repository root with Node 22.12+ (no Python or LilyPond needed
for the normal build):

```sh
npm install --prefix tools --no-save three@0.180.0 esbuild@0.28.2 playwright-core@1.58.2
node tools/build.cjs
node tools/audit.mjs
```

To change the music or fingerings, edit [dvorak.ly](./dvorak.ly) and
regenerate the engraving with LilyPond 2.24.3:

```sh
lilypond -dno-point-and-click dvorak.ly
lilypond --svg -dpoint-and-click -o fingerboard dvorak.ly
node tools/score.mjs
node tools/build.cjs
```

The first command produces the landscape PDF and the solo MIDI. The second
produces `fingerboard-1.svg` and `fingerboard-2.svg` with local edit links.
The importer strips those links and updates the score and events in
`prototype.html`. It reads this part's absolute pitches, chords, explicit
durations, bar checks, fingers and string numbers (1 = A, 2 = D, 3 = G,
4 = C). It is not a general LilyPond parser.

If pitches, timing or audio change, realign the timing map and refresh the
measurements after importing the score. In a Python 3.11 environment:

```sh
python3 -m pip install numpy scipy soundfile
python3 tools/analyse.py
node tools/build.cjs
node tools/audit.mjs
```

The build checks the number and order of attacks, rest boundaries, glide
intervals and the length of each harmonic envelope.

Check the resulting `preview.html` in Chromium:

```sh
node tools/node_modules/playwright-core/cli.js install chromium
node tools/check.cjs
```

The build does not overwrite the site. To publish a checked build, copy
`preview.html` to `docs/index.html` and push the change to `main`. Only
the standalone viewer belongs in the public Pages directory, not the
source, test screenshots or intermediate engravings.

## Hand model

`tools/phrasing.mjs` chooses hand positions across the score at build time.
It uses the previous posture and upcoming fingerings, retaining lower
stops and useful contacts on the adjacent string between bow crossings.
`tools/rig.mjs` solves poses in millimetres and radians, then reconstructs
the joint chains and contact states at any instant during a move.
The pose solver uses bounded, damped Gauss-Newton inverse kinematics.
It adjusts 29 coordinates to fit the stops while keeping bones at fixed
lengths and balancing reach, wrist bend, finger clearance, static gravity
moments and continuity with the previous pose. It does not simulate forces
over time. During a move, smaller fingertip corrections keep held notes
in place as the hand shifts.

The solver checks tapered finger segments against one another and corrects
collisions during movement. `tools/model.js` renders separate finger meshes
with rounded tips and nails mapped onto the skin. After encoding and
decoding the plan, the audit checks 65 instants per adjacent move in both
directions, selected longer jumps and every 5 ms of playback.

Supporting fingers, shifts and preparation times are study suggestions, not extra
written instructions. Distances assume a 690 mm vibrating string. The
generic adult model uses soft contact constraints. Its checks do not rule
out every collision, establish playability or measure tissue stress.
