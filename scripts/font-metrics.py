"""Advance widths of the brand's display face, for templates/short/metrics.json.

The devices size and place type from these numbers, so a fit never depends on a web font having
finished loading (which, in a render, is not guaranteed in every worker page).

Regenerate after changing a font file, with:

    uvx --from "fonttools[woff]" python -I scripts/font-metrics.py \
        templates/short/skeleton/assets/fonts/oswald-latin.woff2 \
        templates/short/skeleton/assets/fonts/oswald-latin-ext.woff2 \
        > templates/short/metrics.json

Oswald is a variable font; it is instanced here at weight 700, the only weight the brand uses.
IBM Plex Mono needs no table: every glyph advances 0.6 em, which the kit states directly.
"""
import json
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

units = 1000
advances = {}
for path in sys.argv[1:]:
    font = TTFont(path)
    if "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": 700})
    scale = units / font["head"].unitsPerEm
    for code, glyph in font.getBestCmap().items():
        advances[chr(code)] = round(font["hmtx"][glyph][0] * scale, 1)

print(
    json.dumps(
        {
            "_": "Advance widths in units per 1000 em, read from the font files in templates/short/skeleton/assets/fonts by scripts/font-metrics.py (Oswald instanced at weight 700). Kerning is not included, so a fitted line comes out slightly narrower than its box, never wider.",
            "Oswald": dict(sorted(advances.items())),
        },
        ensure_ascii=False,
        indent=0,
    )
    .replace("\n", "")
)
