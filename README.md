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

Tap a note or step in either direction to move from the displayed hand,
even during a shift. Replay repeats only the last move, more slowly;
the slider scrubs it. Identical fingerings stay still.
Player view looks down the fingerboard toward the bridge. Toggle it for
a front view. Drag to rotate, pinch to zoom, or choose Full cello.

Gold rings fill at the written contacts. Mint numbers show fingers already
down, white trails show guides and idle fingers are half transparent.
Try the 3-to-3 slide at the end of bar 230. In bar 240, step through the
first two groups of four to see which fingers stay down across strings.
Bar 247 stays on the D string and includes two finger substitutions.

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
The solver checks tapered finger segments against one another and corrects
collisions during movement. `tools/model.js` renders separate finger meshes
with rounded tips and nails mapped onto the skin. The audit checks 65
instants per move in both directions, plus selected longer jumps, after
encoding and decoding the plan.

Supporting fingers, shifts and timing are study suggestions, not extra
written instructions. Distances assume a 690 mm vibrating string. The
generic adult model uses soft contact constraints. Its checks do not rule
out every collision, establish playability or measure tissue stress.
