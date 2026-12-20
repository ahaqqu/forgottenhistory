# Playbook

How one episode gets made, from a candidate in `topics.md` to a published Short and Deep Dive.
The brand itself, as numbers, is `brand/SPEC.md`.

## The premise

Important history that was erased on purpose, dropped for convenience, or lost by accident.
Each episode answers two questions: what really happened, and how did it get lost. It ends with
a red stamp:

- **ON PURPOSE**: destroyed, banned, classified or re-credited, with a document that shows intent.
- **BY CONVENIENCE**: nobody lied; the story was simpler without it.
- **BY ACCIDENT**: a changed name, language or archive.

The stamp is the brand. It replaces "they don't want you to know" with an answer the evidence
supports, even when that answer is "nobody meant it".

## Two cuts, one evidence pack

| | Short, 2:00 | Deep Dive, 20:00 |
|---|---|---|
| Job | One revelation, one proof, one verdict | The full case |
| Anatomy | hook, reveal, proof, how it was lost, verdict, kicker | cold open, promise, the story you were told, evidence, how it was lost, verdict, why it matters, sources |
| Script | 215 to 235 spoken words | about 2,800 words |
| Myths | none; keep the Short to what is certain | at least one two-minute "what's not true" beat |
| Intro | none; the logo lands on the end card | a one-second sting |

A Short is a whole story, not a trailer; it ends by pointing at the Deep Dive. Ship the Short
first and the Deep Dive one to two weeks later. Only a topic that holds retention earns one.

The Short is narrated by text-to-speech at about 2.1 words a second, so 228 words is already two
minutes once the pauses are in. Count the words before you write the tenth beat.

## Workflow

| Stage | Output | Gate to the next stage |
|---|---|---|
| 1 Pick | A topic card: what was lost, the evidence trail, the likely verdict | The score in `topics.md`: 15 or more overall, 4 or more on evidence |
| 2 Research | `evidence.md`: every claim with a source, its tier and an on-screen citation; plus the myths to kill | No on-screen claim rests on a popular source alone |
| 3 Script | `script-short.md` and `script-long.md` | Every sentence maps to a row of `evidence.md` |
| 4 Fact-check | A second pass over every date, number and name | 100 percent traced; a number nobody can trace is cut |
| 5 Voice | `episode.json`, then narration and word timings | The read-aloud length is within 3 s of the plan |
| 6 Build | Scenes, captions and `index.html` from the template | The dense `check` reports nothing outside the two kept lint classes, on both cuts |
| 7 Look | Review sheets and `REVIEW.md` | No P0 open; every kept warning has a reason |
| 8 Render | Master and vertical cut | `scripts/verify-render.mjs` passes on each: the project's size, frame rate and length, a sound stream, -16 to -14 LUFS, every effect within a frame of its place |
| 9 Publish | Titles, thumbnail, description with sources, chapters | The description lists every on-screen source |
| 10 Learn | Day-7 retention graph | A note in this file on where viewers left |

A Short takes one to two days. A Deep Dive takes four to six once the evidence pack exists.

### The commands for stages 5 to 8

Run these from the repository root, then from inside the video project:

```bash
node scripts/new-episode.mjs <NN-slug>
node scripts/tts.mjs   episodes/<NN-slug>/            # narration and line timings
```

Then inside `episodes/<NN-slug>/hyperframes`, with `$HF` the HyperFrames launcher for your
install. Build comes after transcribe, because every cue is a word the transcript timed:

```bash
$HF transcribe assets/voice/narration.wav --json   # word timings; build reads them
node ../../../scripts/build.mjs .               # scenes, captions, sounds, index.html
$HF check --json --samples 80 --at-transitions     # the gate: about a thousand instants, every tween seam
$HF snapshot --review --json                       # then look at every sheet
$HF preview --background                           # the link goes to the person who signs off
$HF render --quality delivery -o renders/short.mp4 # once the preview is approved
$HF audio renders/short.mp4 --json                 # sound present, loudness in range
node ../../../scripts/verify-render.mjs . renders/short.mp4   # size, length, sound, where each effect lands
```

The plain `check` takes nine midpoints. That passed a film in which two captions shared a frame
for 20 ms, a page slap sat under TikTok's rail, and a word was only paper behind paper for 0.4 s;
all four were on a tween seam, and `--at-transitions` found each one. It takes two minutes a cut.
`check --at 3.9,4.0` looks at instants of your own choosing.

`scripts/build.mjs . --aspect 9x16` makes the vertical cut in `hyperframes-9x16`, with the master's
assets hardlinked into it (no second copy on disk). Run the same `check`, `snapshot --review` and
`render` inside it. After either cut's voice changes, build both: the vertical cut's files are
copies of the voice as it stood at that build.

## The episode folder

```
episodes/NN-slug/
  topic.md          what was lost, the trail, the verdict to test
  evidence.md       the claims table: claim, source, tier, on-screen citation, status
  script-short.md   the spoken lines, with cues marked
  script-long.md    the Deep Dive outline
  episode.json      the one file the build reads
  hyperframes/      the video project: index.html, compositions/, assets/
```

`episode.json` has three parts. `lines` is what is spoken, one entry per sentence, each with an
id. `beats` says which device shows for which words: a beat starts at a cue such as `"s03"` (a
line) or `"s03#7"` (the eighth word of it) and runs until the next beat starts. The first beat
always opens at 0 whatever its cue says. Inside a beat, any value can be a cue, so a card lands
on the word that names it. `music` sets the bed and the moments it drops; a beat's `sfx` list or
the episode's own `sfx` list can add a file of your own as `{ file, at, gain }`. Effects from
the kit need no entry: the device places them.

Captions are made from the same words: three to five, cut at a sentence end (inside quotes too),
at a dash, a comma or a colon.

A line can carry `say`: what the voice reads when the spelling misleads it. The screen and the
cues still use `text`, and the build matches each written word to what the transcript heard, by
its letters and in order, so a name that comes back as four words moves nothing after it. Keep
one word of `say` for one of `text` where you can (a year, a name). A name is the test: read in
`transcript.json` how it came back, and respell it until the stress is where it belongs (episode
01 reads `al-khwah-RIZ-mee`). The matching lives in `scripts/lib/words.mjs`, and
`node --test scripts/` (from the repository root) checks it: run it after touching it.

## Tone rules

- Every hard claim carries a source on screen; full citations go in the description.
- "On purpose" is only stamped when a document shows intent.
- No villain by default, and no "they" without a name and a date.
- Uncertainty is said out loud: "historians disagree", "the record is thin".
- The screen never repeats the spoken sentence word for word.

## Sound

The series has one sound kit, `brand/sfx/`: a page slap, two lighter slaps, a tick, a slide, a
slow slide, the flood and the stamp. All eight are cut from recordings marked CC0, found through
[Openverse](https://openverse.org) (freesound.org); sources and the cut of each are in
`brand/sfx/CREDITS.md`. `scripts/sfx-kit.mjs` rebuilds them from `brand/sfx/source/`.

- A device sounds what it shows moving, and nothing else: a page slap when a page lands, a slide
  on a wipe, the flood when ink covers the frame, one thud on the stamp. Episode 01 has 24.
- A hit peaks one frame after its picture; a slide starts with its wipe. `kit.json` says where
  each sound peaks, and `build.mjs` lines it up. Two effects that overlap get their own lane.
- To add a sound: search Openverse for a CC0 recording (the media-use skill's `sfx.md` says how),
  keep only what the picture does, add a line to `CUTS` in `scripts/sfx-kit.mjs`, rebuild, and
  call it from the device with `sfx('name', secondsFromSceneStart, gain)`. Never generate one.
- `"sfx": false` in `episode.json` mutes every effect for a silent cut.
- The read comes out of Google TTS near -19 LUFS as a mono file, and 3 dB hotter once it plays on
  both channels; `tts.mjs` lifts it 2 dB under a limiter. The bed sits at 0.165, some 22 dB under
  the voice. Measure the rendered file, and aim for -16 to -14 LUFS with a true peak at or below
  -1 dBTP.

## Writing a device

- The first scene is on screen while its script runs, so a clip of its own that has not started
  yet has no box to measure: `K.rect` throws on it. Place such an element from `K.fit` and
  `K.textW`, as `heroWord` does.
- Fit by the text as rendered. A heading that CSS uppercases must be fitted uppercase
  (`text.toUpperCase()` in the call), or it comes out a quarter too wide.
- `K.fit` and `K.textW` read the fonts' own advance widths (`templates/short/metrics.json`, by
  `scripts/font-metrics.py`), never a canvas: in a render, one worker page in three once built
  before a web font had loaded and sized its type 28 percent too large. The two faces are
  self-hosted in `assets/fonts/` and declared in `brand/tokens.css`, so `K.rect` measures laid-out
  text only after the faces exist. After changing a font file, regenerate the table.
- Every device takes `sfx` and may take nothing else new: `scene`, `clip`, `typed` and `line`
  carry the house shape.
- A text that cross-fades into another in the same place (a name becoming its Latin form) takes
  `OVERLAP`, so `check` reports only the overlaps nobody designed.
- A strip that wipes over a word clips the word away as it passes (`K.wipe` takes a follower;
  `K.hideLeft` does the clipping), and the word leaves once it is covered. Text behind paper is
  paper on paper, which the contrast check reads as 1:1. `heroWord` and `endCard` do this.
- Nothing leaves through the caption band (16:9: from y 908; phone: from y 1106). A Short's scenes
  often end in a pause; a Deep Dive's captions run on, and anything sliding out at the bottom
  drags through them. `person`'s sheet fades where it is.
- A typed word can be read once its last letter lands, so it leaves no sooner than 0.4 s after
  that; the craft check measures every letter as its own line. `endCard` holds the name itself.
- Nothing red except the stamp, one struck word and one translated line.

## The vertical cut

A Short is recomposed for 9:16, never squeezed. On 1080x1920 the three apps together leave
x 120 to 888 clear from y 288 down, and only x 120 to 780 below 840, where TikTok's action rail
widens; `check` warns as `outside_safe_zone` when text leaves it.

- `contentBox` is the wide upper part (y 300 to 1080); anything a device puts below 840 stays
  inside `LOWER` (x 120 to 780).
- Captions wrap to two lines at 50 px inside that band and never shrink for a sentence, only for
  a single word too long for it.
- Cards and sheets that reach below 840 are 640 to 660 px wide and sit in `LOWER`, the column the
  captions use; a row of digits becomes two rows. `person`'s sheet and `chain`'s words do.
- A phone's caption never runs past two lines: a group is cut at the word before 40 characters.
- Check and review the vertical cut on its own: what passes in landscape does not imply it.
- A render reads nothing from outside the project's folder, so the assets in `hyperframes-9x16`
  must be files of its own (`build` hardlinks them). A link out of the folder renders a silent
  film, with one warning per sound in the render's log and nothing on screen to show for it.

## QC checklist

- [ ] Every number, date and name on screen appears in `evidence.md`.
- [ ] The transcript heard every name as it is said; where it did not, `say` respells it.
- [ ] Every heading a device fits is measured as rendered (uppercase if CSS uppercases it).
- [ ] Frame 0 is not empty and not a logo.
- [ ] Something changes at least every 4 seconds; nothing moves while it is being read.
- [ ] No text under 28 px; nothing in the caption band; captions readable at 360 px wide.
- [ ] The verdict stamp is the only red on screen when it lands.
- [ ] The last line holds at least 2 s.
- [ ] The dense `check` (`--samples 80 --at-transitions`) reports nothing on either cut outside
      the two kept lint classes (`timeline_track_too_dense`, `joined_script_split_by_letter`).
- [ ] Decoded frames from the render looked at, not only browser snapshots: a render's worker
      pages do not behave like the preview page.
- [ ] `scripts/verify-render.mjs` passes on the rendered file: sound present, -16 to -14 LUFS,
      peak at or below -1 dBTP, every effect within a frame of its place.
- [ ] Every sound and music file has a credit, and the credit is in the description.

## Publishing pack

- **Title**: a second-person hook about something familiar plus an unfamiliar twist. At most
  60 characters.
- **Thumbnail**: ink ground, one object, a redaction bar, four words or fewer.
- **Description**: two lines of promise, then "Sources" with every citation from `evidence.md`,
  then music and sound credits.
- **Pinned comment**: the three strongest receipts.
