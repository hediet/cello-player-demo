# Dvorak cello fingering study

Open [the standalone viewer](./docs/index.html) in a browser. It works
offline and includes just one page of the solo part of the Cello Concerto
in B minor, Op. 104, I. Allegro (Simrock, 1896, plate 10540, p. 4).

The small cue in bar 222 is for orientation. The 300 clickable solo notes
begin on beat four of bar 223 and end in bar 255. The original 11 finger
numbers are preserved. The other fingerings are editorial suggestions.
The recurring sixteenths use 1-2-3-2 on D-D-A-D. The printed change in
bar 246 and single-string passage in 247 are preserved. No note is stopped
with the thumb.

## Exploring the score

**Play** follows John Michel's recording from the selected note. From a
fresh start there is a short lead-in before the solo. Tap a note or
rehearsal mark to jump there, or seek with the timeline below the score.
The speed buttons give half, three-quarter and full speed without changing
pitch. The score marks the sounding note while the hand prepares the next
stop. Pause freezes both, even in the middle of a shift.

With the recording paused, tap a note or step in either direction to move
from the displayed hand. **Replay** studies just that move more slowly;
the slider under the hand scrubs it. Identical fingerings stay still.
Player view looks from above the nut toward the bridge, with A-D-G-C from
left to right. Toggle it for a front view. Drag to rotate, pinch to zoom,
or choose Full cello.

Gold rings fill at the written contacts. Mint numbers show fingers already
down and white trails show guides. The finger playing the highlighted note
is fully opaque, other fingers held down are 75% opaque and lifted fingers
are 50% opaque. On a bow-only crossing the emphasis changes, not the pose.
Try the 3-to-3 slide at the end of bar 230. In bar 240, step through the
first two groups of four to see which fingers stay down across strings.
Bar 247 stays on the D string and includes two finger substitutions.

## Recording and synchronization

[John Michel, cello: Dvorak, Cello Concerto in B minor, Op. 104, I. Allegro](https://commons.wikimedia.org/wiki/File:JOHN_MICHEL_CELLO-DVORAK_CELLO_CONCERTO_IN_B_MINOR_1st.ogg)
via Wikimedia Commons. The recording and the synchronized audiovisual
study are licensed under [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).
The viewer retains the separate Three.js MIT notice. The hand shows a
suggested fingering, not a reconstruction of the soloist's movements.

[The excerpt](./recording/michel.flac) is 10:16.000 to 12:04.640 of the
source, with 4x gain and 55 ms / 50 ms fades at the cuts. Stereo FLAC
preserves the decoded excerpt without another lossy encode and avoids
MP3 frame offsets when seeking. The clip is embedded in the standalone
viewer; playback does not contact a streaming service.

[The timing map](./recording/onsets.json) gives milliseconds from the
start of the clip, grouped by bar. It includes every solo notehead,
including the grace note, but not the orchestral cue. The times were
estimated by matching the score's pitches to harmonic energy measured
every 5 ms, fitting variable note lengths through the runs, then checking
pitch traces and changes in energy around ambiguous attacks. Quiet entries
and repeated pitches are less certain. Animato starts at 1:07.915 and
rehearsal 11 at 1:29.300.

Every playback frame uses the audio element's current time to find the
sounding note and sample the adjacent hand poses. Longer shifts start
earlier; bow-only changes do not move the hand. Dropped frames do not
queue moves or change the tempo. Only manual Replay uses a separate timer.

## Build and check

From the repository root with Node 22.12+:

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
produces a temporary SVG with local edit links. The importer removes those
links and updates the embedded score and events in `prototype.html`. It reads
this page's absolute pitches, explicit durations, bar checks, fingers and
string numbers (1 = A, 2 = D). It is not a general LilyPond parser.
If the music changes, realign the timing map too. The build checks the
number of onsets in each bar and their order through the end of the clip.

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
with rounded tips and nails mapped onto the skin. The audit checks 65
instants per move in both directions, plus selected longer jumps, after
encoding and decoding the plan.

Supporting fingers, shifts and preparation times are study suggestions, not extra
written instructions. Distances assume a 690 mm vibrating string. The
generic adult model uses soft contact constraints. Its checks do not rule
out every collision, establish playability or measure tissue stress.
