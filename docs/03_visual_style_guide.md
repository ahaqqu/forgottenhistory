# Visual Style Guide — "Mosaic & Bold Ink" (Locked Series Style)

**Status**: LOCKED (2026-12-12). Every illustrated frame in every season uses this style.
**Origin**: EP01 Variant E (`episodes/EP01_fatima_al_fihri/assets/style_explorations/variant_E_zellige_stylized.jpg`).
**Audience**: Young viewers (16–30). Theme: *exposing hidden truth → something to learn*.

![Reference — Variant E](../episodes/EP01_fatima_al_fihri/assets/style_explorations/variant_E_zellige_stylized.jpg)

---

## 1. Why this style fits the whole series

| Brand idea | How the style shows it |
| :--- | :--- |
| **Exposing truth** | Faceted gold light beams break through dark shadow, like light hitting a shard that was hidden. |
| **Fragments put back together** | The mosaic look means history rebuilt from pieces (receipts, archives, ruins). |
| **Young and vibrant** | Saturated jewel tones and bold ink outlines read clearly on a phone at Shorts speed. |
| **Respect and dignity** | Figures shown from behind or in three-quarter view, with no invented faces for real people who have no surviving portrait. |
| **Works across every era** | The ink and colour stay fixed; only the *regional motif* changes (Fez zellige, Cairo marble, Jaffa tiles, Bengal jali, and so on). |

---

## 2. The prompt formula

Every image prompt has three parts. Only parts 1 and 2 change per episode; part 3 never changes.

```text
[1. SUBJECT]  +  [2. REGIONAL MOTIF]  +  [3. LOCKED STYLE SUFFIX]
```

### Part 3: Locked style suffix (copy exactly, never edit)

```text
bold editorial illustration in the "Mosaic & Bold Ink" style: crisp confident black ink outlines around every shape, all surfaces (sky, robes, walls, floor) faceted into jewel-toned geometric mosaic and stained-glass shards, radiant saffron-gold light rays breaking through as faceted beams to symbolize hidden truth being revealed, vibrant palette of cobalt blue, emerald green, saffron gold, burnt orange and warm sandstone with deep aubergine-indigo shadows, a carved architectural frame or foreground element for depth, cinematic composition, dignified figures shown from behind or in three-quarter view with no detailed faces, full-bleed vertical 9:16, no text, no letters, no borders, no watermarks
```

### Part 2: Regional motif slot

Pick the row that matches the episode's place and time. This keeps the same look while staying accurate to the region.

| Region / era | Regional motif text to insert | Episodes |
| :--- | :--- | :--- |
| **Fez / Morocco, Al-Andalus (9th–15th c.)** | `Moroccan zellige tilework with 8-point star patterns, horseshoe arches, carved cedar and stucco` | EP01 Fatima al-Fihri, EP04 Lubna of Córdoba |
| **Baghdad / Abbasid Iraq (8th–13th c.)** | `Abbasid brick architecture with glazed turquoise domes, pointed arches, lustreware tiles, paper and book markets` | EP02 Zubayda, EP03 scholars, finance episodes |
| **Cairo / Fatimid–Mamluk Egypt (10th–16th c.)** | `Mamluk ablaq striped stonework, polychrome marble inlay, mashrabiya wooden screens, tall minarets` | EP05 healers, EP06 Ibn al-Haytham, EP07 Ibn al-Nafis |
| **Damascus / Levant (7th–15th c.)** | `Umayyad gold-glass mosaics with green and gold vines, striped stone arches, courtyard fountains` | EP03 Zaynab bint al-Kamal |
| **Samarkand / Persia (10th–15th c.)** | `Timurid cobalt and turquoise tile domes, muqarnas vaults, observatory arcs` | Al-Biruni, Ulugh Beg |
| **Palestine 1880–1948** | `Ottoman and Mandate-era limestone houses, arched windows, patterned cement floor tiles, citrus orchards, Jaffa port and railway` | Season 2 |
| **Bengal / Mughal India (17th–18th c.)** | `Mughal jali stone screens, red sandstone and white marble, muslin looms, river ghats` | Season 3 |
| **West Africa / Timbuktu (13th–17th c.)** | `Sudano-Sahelian mud-brick mosques with wooden toron beams, manuscript chests, desert light` | Season 3 |

> [!NOTE]
> If an era has no row yet, write a new one with the same pattern: *local architecture + one tile or surface pattern + one craft object*. Add it to this table so the next episode reuses it.

### Part 1: Subject rules

- Write who, where, when, and doing what, in one sentence. Example: `A 9th-century North African Muslim woman on a stone terrace overlooking Fez at golden hour, holding an architectural scroll.`
- Real historical people with no surviving portrait: show from behind, in silhouette, or in three-quarter view. Never invent a detailed face.
- Prophets and sacred figures are never depicted.
- Use period-correct clothing, tools, and buildings. Check the episode dossier before writing the prompt.

---

## 3. Colour tokens (shared by illustrations and Hyperframes)

These match the tokens already used in the Hyperframes projects (`assets/scene.css`, `SPEC.md`).

| Token | Hex | Use |
| :--- | :--- | :--- |
| Obsidian | `#121110` | Investigation desk, dark backgrounds, scrims |
| Parchment | `#E8DEC8` | Documents, receipt cards, captions on dark |
| Saffron Gold | `#D4A359` | Truth, evidence highlights, light beams, key caption words |
| Zellige Cobalt | `#194F90` | Human story, mosaic fields, frames |
| Zellige Emerald | `#16766A` | Secondary mosaic, growth, institutions |
| Redaction Crimson | `#C84B31` | Myths, censor bars, erasure. Never used for the human story |

Rule: **gold means truth, crimson means myth.** Keep this the same in every episode.

---

## 4. Motion rules for illustrated frames

- Every illustration moves. A still image never sits on screen without motion.
- Default move: 2.5D parallax. Split into foreground frame (arch/figure) and background (sky/city). Camera scale stays between 1.00 and 1.10.
- Light beams pulse gently (opacity 0.15 → 0.35). Gold dust motes drift along the beam angle.
- For AI image-to-video tools, add: `preserve the exact illustration style, ink outlines and mosaic facets; no morphing; no face reveal; subtle wind in fabric; slow push-in`.

---

## 5. Quality check before using an image

- [ ] Black ink outlines are clear and confident.
- [ ] Sky and large surfaces are faceted into mosaic shards.
- [ ] Gold light beams are present and point toward the subject or the "truth".
- [ ] The regional motif matches the episode's place and century.
- [ ] No text, letters, signatures, or watermarks.
- [ ] No invented detailed face for a real historical person.
- [ ] Looks like it belongs next to the Variant E reference image.
