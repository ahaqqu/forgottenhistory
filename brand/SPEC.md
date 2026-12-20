# Brand spec: the file

Every adjective below is a number, so no episode has to guess. An episode's own `SPEC.md`
inherits this whole file and adds only its `SHOTS`.

## GOAL

The viewer trusts the channel enough to watch a second episode. They leave knowing one true
thing they did not know, and knowing exactly how it got lost.

## OUTPUT

Short: 1920 x 1080 at 30 fps for the master, 1080 x 1920 for the vertical cut, recomposed from
the same devices. Deep Dive: 1920 x 1080 at 30 fps.

## LOOK

The medium is a declassified file: typewritten paper, ink bars, a rubber stamp.

- **Grounds**: paper `#ECE5D6` is the record, where facts are typed. Ink `#131315` is inside the
  redaction, where a hidden thing is shown plain. A film alternates them and never sits on one
  for more than about 25 seconds.
- **Red `#CF2B25`** appears in three places only: the verdict stamp, one struck word, one
  translated line. Nowhere else, and never as a text colour on ink.
- **Display**: Oswald 700. Lowercase for everyday words a viewer uses ("algorithm"), uppercase for
  names, years and stamps. A hero word is fitted to 1600 px of a 1920 frame and capped at 470 px,
  so it fills 60 to 90 percent of the width. A secondary line is 4 to 9 percent of frame height.
- **Mono**: IBM Plex Mono 500 for records, 600 for quotations. Typed lines run 30 to 120 px.
  Nothing meant to be read is under 28 px, in either aspect.
- **Paper**: one flat colour with a fixed-seed fibre grain at 8 percent. Ink has no grain. No
  gradient anywhere.
- **Depth**: one hard printed shadow, 14 px offset, 0 blur, 50 percent ink. Corners are square.
- **Safe areas**: content stays inside the 90 percent action box; captions and key text inside
  the 80 percent title box. The bottom 200 px of a landscape frame and the band below y 1150 of
  a portrait frame belong to captions and nothing else.

## OBJECTS

- **Redaction bar**: a solid ink rectangle sized to the word it covers, plus 0.16 em each side.
  It is not a decorative stripe; it always hides or reveals a specific word.
- **Paper strip**: the same shape in paper. It carries a name typed in ink and means "recovered".
- **Evidence card**: paper `#F9F6EE`, 1360 x 560 landscape, with a typed date line, a name or a
  number as the hero, one typed fact and a typed source under a rule.
- **Stamp**: red, rotated -6 degrees, a double rule 8 px and 22 px in from the edge, text in
  Oswald 700 uppercase. It reads as a rubber stamp because of the rotation and the double rule,
  not a texture.
- **Timeline**: a 2 px rule with typed century marks. A thick ink band is the years being
  claimed; a dot and a name mark a place and a date.

## MOTION

- **Typed**: a line appears one character at a time at 40 characters a second, left to right,
  as a stepped reveal. No blinking cursor.
- **Bar wipe**: 0.42 s, `power3.inOut`, from one edge. A bar never fades.
- **Slap**: a sheet or card lands from 1.06 scale to 1.0 in 0.28 s, `power3.out`, with 2 to 3
  degrees of rotation kept. It lands once and is then dead still.
- **Stamp**: 1.5 scale to 1.0 in 0.09 s, `power3.in`. Then nothing moves.
- **Name in letters**: one letter every 0.045 s (every 0.03 s for a name typed large on a sheet),
  opacity 0.2 to 1 with a 5 px blur clearing. The same rhythm wherever it is used.
- **Words landing on the voice**: 0.13 s blur-in, 0.067 s apart, no translation.
- **Exits** take 0.1 to 0.15 s, never longer than the entrance.
- **Rhythm**: something new every 2 to 4 seconds. One hero move per shot; a second move travels
  50 to 70 percent as far and starts 100 to 200 ms later.
- **Holds**: a typed line holds 0.5 s plus 0.3 s per word; the last line of a film holds 2 s.

### Transitions

Three kinds, each caused by something on screen:

1. **Strip to page**: the paper strip holding a name grows to fill the frame; the next scene is
   that page.
2. **Ink flood**: in the last 0.3 s of a paper scene an ink bar covers the frame, `power3.in`.
3. **Paper slap**: a paper scene starts on ink by landing at 1.06 scale.

Neighbours on the same ground cut invisibly, carrying one element across. Hard cuts belong
inside a scene.

## SOUND

- The voice is the clock. Every cue is a spoken word, never a guess.
- One narrator voice at about 130 words a minute. Calm, a little wry. It never shouts.
- The music bed sits at 0.165 under the voice, about 22 dB below it. It drops 0.6 s before the
  verdict stamp and returns 0.3 s after it.
- Effects come from one kit (`brand/sfx/`, eight CC0 recordings), each with a cause on screen: a
  paper slap on a landing, a slide on a wipe, a swell on the ink flood, one thud on the stamp. A
  hit peaks one frame after its picture.
- Mix measured at -16 to -14 LUFS, true peak at or below -1 dBTP. It is measured, not heard.

## BANNED

A dark void with small elements floating in it; glow, bloom and particles; gradients and glass.
A cream page with a serif display, italic accents, numbered labels, pill-shaped chips or corner
brackets. Everything centred and everything fading and sliding up. Three cards in a row. Text
that moves while it is read, or keeps drifting after it lands. A logo docked in a corner. A blinking
cursor. And for this channel: the word "they" without a name and a date.

## QA

Check these frames in every episode: frame 0 (it is the thumbnail), the landing of each card,
the frame after the stamp, the last frame. Then: every line readable at 360 px wide; no text under
28 px; nothing in the caption band; inside the platform safe zone for 9:16; the stamp is the only
red on screen at that moment. The dense `check` (`--samples 80 --at-transitions`) reports nothing
outside the two kept lint classes, and `scripts/verify-render.mjs` passes on the rendered file.
