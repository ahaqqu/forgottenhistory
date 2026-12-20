# The Deep Dive template (20:00)

A Deep Dive is a long episode of the same series: the same brand, the same devices, the same
`episode.json`, the same sound kit. What changes is length and structure. This folder holds the
example to start from; the devices live with the Short's, in `templates/short/devices/`.

## Start one

```bash
node scripts/new-episode.mjs 02-who-invented-the-dark-ages "Who invented the Dark Ages?" --long
```

It writes an `episode.json` from `episode.example.json` here, plus empty `topic.md`,
`evidence.md`, `script-short.md` and `script-long.md`. A Deep Dive is planned the way
`episodes/01-the-man-who-became-a-word/script-long.md` is planned: eleven sections with their
time budgets, before a word of script is written.

## Shape (about 2,800 words)

| # | Section | Time | Device |
|---|---|---|---|
| 1 | Cold open | 0:00–1:00 | heroWord, then a chain |
| 2 | Promise | 1:00–1:30 | verdict, with the three stamps blank |
| 3 | The story you were told | 1:30–3:30 | frame |
| 4 to 8 | The case, in chapters | 3:30–18:00 | chapter before each, then the Short's devices |
| 6 | What was not true (inside the case) | two minutes | receipts, each myth struck in red |
| 9 | Verdict | 18:00–18:40 | verdict |
| 10 | Why it matters | 18:40–19:30 | chain |
| 11 | Sources | 19:30–20:00 | sources |

## Rules that only a long film has

- **A chapter card every two to four minutes.** `chapter` is a paper divider: a big number, the
  chapter's title, one line on what it covers. It is the viewer's map, and the place a chapter
  marker in the description points at.
- **Chapter markers** in the description and the video's chapter list use the cards' times, read
  from the build's output (`node scripts/build.mjs` prints each scene's start).
- **Two "what was not true" minutes at least.** A long film earns trust by killing the tidy
  myths around its own subject.
- **Sources stay on screen to be read.** `sources` types each citation from `evidence.md`; up to
  ten on a 16:9 frame, six on a phone, so a long bibliography is two scenes.
- **A twenty-minute bed.** The track must be licensed for the whole length or loop on a bar
  line; `music.drops` can cover the chapter cards.
- **The read is the clock for longer.** `tts.mjs` makes one clip per line, so a Deep Dive is just
  more lines: keep one sentence to a line and `pauseAfter` stays honest.
- **Render time.** A 20:00 film is about six times a Short. Check and review the Short that
  shares its evidence pack first; the Deep Dive reuses those scene files where the words match.

## Gates

The playbook's ten stages apply whole. A Deep Dive is not started until its Short has shipped and
`evidence.md` has every "still to check" item closed.
