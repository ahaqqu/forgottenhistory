# forgottenhistory

A video series about important history that was erased on purpose, dropped for convenience, or
lost by accident. Each episode answers two questions: what really happened, and how it got lost.
Every episode ends with a red stamp naming which of the three it was.

## What is here

```
brand/            the brand as numbers: tokens.css (three inks, two faces), SPEC.md,
                  and sfx/ (the sound kit: eight CC0 paper-and-ink sounds)
playbook.md       the per-episode workflow and its gates
topics.md         the slate and how to score a candidate
templates/short/  the 2:00 format: device builders, a project skeleton, and the brand's two
                  faces under assets/fonts (Oswald and IBM Plex Mono, SIL OFL; licences included)
templates/long/   the 20:00 format: its skeleton and chapter plan
episodes/NN-slug/ one folder per episode: evidence, scripts, episode.json, video project
scripts/          new-episode, tts, build, sfx-kit, verify-render, and lib/words.mjs (the cue
                  times; tested by `node --test scripts/`)
```

## Make an episode

```bash
node scripts/new-episode.mjs 02-who-invented-the-dark-ages   # scaffold from the template
$EDITOR episodes/02-*/episode.json                            # lines, beats, cues
node scripts/tts.mjs   episodes/02-*/                        # Google TTS narration and timings
```

Then, from inside the new `hyperframes/` folder, transcribe the narration for word timings and
build the scenes; check, look and render with the HyperFrames CLI. The exact commands, in order,
are in `playbook.md`.

```bash
cd episodes/02-*/hyperframes
$HF transcribe assets/voice/narration.wav --json
node ../../../scripts/build.mjs .                        # scenes, captions, sounds, index.html
```

`episode.json` is the one file that makes an episode an episode. The scripts speak, the devices
draw, and `episode.json` says which device shows which words when. If you edit the generated HTML
by hand, do not run `build` again: it rewrites it. A line can carry `say`, what the voice reads
when a spelling would mislead it (a name); the screen and the cues still use `text`.

## Rules of the house

- Every hard claim carries a source on screen, and a full citation in the description.
- "On purpose" is only stamped when a document shows intent.
- No file over about 5 MB goes into git. Renders, frame dumps and caches stay ignored.
- Frame 0 is never empty: the first beat always opens at 0, so the thumbnail is the hook.
- The series sounds alike: effects come from `brand/sfx/`, and each scene device places its own.
