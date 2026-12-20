# REVIEW: The man who became a word (episode 01, Short)

Two masters, both rendered with HyperFrames 0.10.56 from the same `episode.json`:

| Cut | File | Size | Check |
|---|---|---|---|
| 16:9 | `hyperframes/renders/ep01-short-16x9.mp4` | 1920x1080, 30 fps, 3480 frames, 1:56.0, H.264, AAC 48 kHz stereo, 14.5 MB | clean under the dense check; 15 lint warnings, both classes kept |
| 9:16 | `hyperframes-9x16/renders/ep01-short-9x16.mp4` | 1080x1920, 30 fps, 3480 frames, 1:56.0, 13.4 MB | the same |

`renders/` is ignored by git. Rebuild with the commands in `playbook.md`.

## What was measured

- **Sound, on both rendered files** (`scripts/verify-render.mjs` and `$HF audio` agreeing):
  -13.9 LUFS integrated, short-term maximum -12.5, true peak -1.2 dBTP, sound to the last frame.
  The only silence is the last 0.42 s. -13.9 is a tenth of a LU above the top of the -16 to -14
  range the brand asks for; it was left as it is.
- **Where the effects are**: the read subtracted from the mix leaves the bed and the effects. Each
  of the 24 effects is found by its own waveform within 0.15 frames (5 ms) of the place the build
  wrote for it. The weakest match is 0.71, a page slap under a voice.
- **Loudness of the parts**: the read alone is -19.0 LUFS as Google returns it; a mono file played
  on both channels measures 3 dB hotter. `tts.mjs` lifts it 2 dB under a limiter; the bed sits at
  0.165. In the film the read measures at 0.0 dB: the render does not change it.
- **Cue times**: every number cue sits on the digits the transcript wrote (7 of 7). The two places
  the hero is named are heard "Al-Qa-Riz-Mi" and "Al-Kwa-Riz-Mi": the stress on "riz".
- **Picture**: the dense `check` (`--samples 80 --at-transitions`: about 1,000 instants and 920
  tween seams on each cut) reports nothing in runtime, layout, motion, contrast or craft. On the
  9:16 cut the ink of every text was measured inside the area the three apps keep clear; the
  narrowest margin is 18 px ("algebra" in the chain, where it reaches below the 840 line).
- **Type sizes**: fitted from the fonts' own advance widths, so they do not depend on a font
  having finished loading.

## What was looked at

- The review set of both cuts: every scene at its start and in its middle, and five frames around
  each of the eleven cuts.
- Decoded frames of the rendered files, from all three of the render's worker ranges: 90 of the
  16:9 and 90 of the 9:16 over the day, the last 20 of each from the final files.
- The hook's wipe and the end card frame by frame on both cuts; the person sheet, the chain and
  the first frames of the footnote on the phone cut.

## What the checks caught after a passing check

1. **The hook's strip collapsed.** The first scene is on screen while its script runs, and the
   runtime gives a clip outside its window no box. The strip is placed from font metrics, and
   `K.rect` throws instead of returning zeros.
2. **Fitted type was 28 percent too large in one render worker.** A web font had not loaded when
   the text was measured. The faces are self-hosted and declared before any script runs, and
   `K.fit` reads a table.
3. **The mix was -11.8 LUFS.** See "Loudness of the parts".
4. **The end mark ran nearly edge to edge.** Every fitted heading is now measured as rendered.
5. **The vertical cut rendered silent.** Its assets were a link out of the project folder, and a
   render reads nothing from outside it: a 2.6 MB file with no sound stream. `build` now hardlinks
   the files into the vertical cut, and the render gate asks for a sound stream.
6. **The end card lifted the name half a second after its last letter**, and the hook's strip was
   cut with its last letter 0.36 s old. The strip now lifts on "full", the name types at one
   rhythm everywhere (0.045 s a letter), and `endCard` holds the name itself.
7. **Cues were mapped in proportion** when the transcript heard another number of words, so
   "Dixit" landed on "Algorizmi". They are matched word by word now (`scripts/lib/words.mjs`, nine
   tests), and a number said in words takes the start of its digits.
8. **Two captions shared a frame for 20 ms** at some boundaries, and a quoted sentence
   ("...Algorizmi.'") did not end its caption.
9. **A word was paper behind paper** while a strip wiped over it. The wipe now clips the word as it
   passes, and the word leaves once it is covered.
10. **On the phone**, the chain's hero word and the person sheet's label sat under TikTok's action
    rail, and one caption ran to three lines past the bottom edge.
11. **A fresh episode with no beats crashed the build** on an unhelpful line, and the person
    sheet's exit dragged its label through a caption.

Items 5 and 8 to 10 were invisible to the plain `check`, which takes nine midpoints. All were
found by `--samples 80 --at-transitions` or by building both templates from a fresh scaffold; both
are now gates in `playbook.md`.

## Kept warnings

| Warning | Count | Why kept |
|---|---|---|
| `timeline_track_too_dense` (more than 4 timed elements in a file) | 14 | A designed scene has 5 to 15 clips; a caption file holds 18 groups. Splitting further would make the build harder to read, not easier |
| `joined_script_split_by_letter` | 1 | The Arabic-Indic digits on the person sheet are one element each, on purpose: loose digits would be laid out right to left. Digits do not join |

## Weakest shot

The first three seconds of "algebra" (0:27). It opens on bare ink with a caption and a small
kicker until the word lands at 0:30. A typed kicker keeps the frame from being empty, but it is the
least eventful stretch of the film.

## What nobody checked

- **Nobody listened to it.** The sound was measured, not heard. The hero's name is respelled so
  that the transcript hears the stress on "riz"; it is said a quarter slower than the rest of the
  sentence, syllable by syllable, and whether that sounds natural is for an ear. "al-jabr" is
  respelled "al-jabber" because the film's own clip had lost its last syllable. ṣifr, Córdoba and
  al-Zahrawi were checked against the transcript only, and a transcript is not an ear.
- **No phone.** The 9:16 cut was checked, measured and decoded at phone width, not played on a
  device.
- **The evidence pack** was checked against records and abstracts, not every page; the four open
  items are listed at the end of `evidence.md`.

## Credits

Music: "Mystery Bazaar", Kevin MacLeod (incompetech.com), CC BY 4.0. Effects: eight recordings
from freesound.org, all CC0, cut in `brand/sfx/` (`CREDITS.md` there). Type: Oswald and IBM Plex
Mono, SIL OFL 1.1. The full text for a description is in `publish.md`.
