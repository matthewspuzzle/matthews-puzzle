#!/usr/bin/env python3
"""Builds src/assets/fonts/pixel-bold.woff2, the bold face used for unit symbols.

Fusion Pixel Font ships no bold weight, so one is derived from its regular
bitmap: same em, same ascent and descent, same 100-unit game pixel; stems are
two pixels wide and each glyph advances one pixel more (more where hand drawn).

    pip install fonttools brotli && python3 scripts/make-bold-font.py
"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

FONTS = Path(__file__).resolve().parent.parent / "src/assets/fonts"
SOURCES = ["fusion-0", "fusion-2", "fusion-4", "fusion-3", "fusion-1", "extra-signs"]
PX = 100

# every character a unit symbol can be written with (see src/game/units.ts)
CHARS = {chr(c) for c in range(0x20, 0x7F)} | set(
    "\u00a0°²³µμ·Å×éøōΩγ‰′″⁰¹⁴⁵⁶⁷⁸⁹⁻₀₂−≈℃℉℧’"
    "丈個億兩分匁升台坪寸尺市廿得打掌斤日時杯測港甲町畝石美考萬貫路辰里鏈間（）"
)

# Shapes whose counters a second strike would fill: drawn by hand.
# (lowest row relative to the baseline, rows from the top)
HAND = {
    "M": (0, "##.....## ##.....## ###...### ###...### ##.#.#.## ##.###.## ##..#..## ##.....## ##.....##"),
    "W": (0, "##...##...## ##...##...## ##...##...## .##.####.##. .##.#..#.##. .##.#..#.##. ..##....##.. ..##....##.. ..##....##.."),
    "m": (0, "####.####. ##..##..## ##..##..## ##..##..## ##..##..## ##..##..##"),
    "w": (0, "##..##..## ##..##..## ##.####.## ##.####.## .###..###. .##....##."),
    "0": (0, ".####. ##..## ##..## ##.### ###.## ##..## ##..## ##..## .####."),
    "ø": (-1, ".....# .####. ##.### ##.### ###.## ###.## .####. #....."),
    "°": (6, ".###. ##.## ##.## .###."),
    "⁰": (4, ".###. ##.## ##.## ##.## ##.## .###."),
    "₀": (-1, ".###. ##.## ##.## ##.## ##.## .###."),
    "Å": (0, "...##... ..#..#.. ...##... ........ ...##... ...##... ..####.. ..####.. .##..##. .######. .##..##. ##....## ##....##"),
    "%": (0, ".###...##. ##.##..##. .###..##.. ......##.. ....##.... ...##..... ..##..###. ..##.##.## .##...###."),
    "‰": (0, ".###...##...... ##.##..##...... .###..##....... ......##....... .....##........ ....##......... ...##..###.###. ...##.##.###.## ..##...###.###."),
}


def read(fonts, ch):
    """Lit pixels (x, y up from the baseline) and advance, in pixels."""
    for f in fonts:
        cmap = f.getBestCmap()
        if ord(ch) not in cmap:
            continue
        name = cmap[ord(ch)]
        coords, ends, _ = f["glyf"][name].getCoordinates(f["glyf"])
        polys, start = [], 0
        for end in ends:
            polys.append(coords[start : end + 1])
            start = end + 1
        lit = set()
        for x in range(-2, 16):
            for y in range(-4, 15):
                cx, cy, wind = x * PX + 50, y * PX + 50, 0
                for p in polys:
                    for i, (x1, y1) in enumerate(p):
                        x2, y2 = p[(i + 1) % len(p)]
                        if (y1 <= cy < y2) or (y2 <= cy < y1):
                            if x1 + (cy - y1) * (x2 - x1) / (y2 - y1) > cx:
                                wind += 1 if y2 > y1 else -1
                if wind:
                    lit.add((x, y))
        return lit, round(f["hmtx"][name][0] / PX)
    return None


def embolden(ch, lit, adv):
    if ch in HAND:
        low, art = HAND[ch]
        rows = art.split()
        left = 1 if ch == "‰" else 0
        px = {(x + left, low + len(rows) - 1 - r) for r, row in enumerate(rows) for x, c in enumerate(row) if c == "#"}
        return px, max(x for x, _ in px) + 2
    # dense characters and close pairs keep their one-pixel gaps open
    careful = ord(ch) > 0x2E7F or ch == "″"
    px = lit | {(x + 1, y) for x, y in lit if not (careful and (x + 2, y) in lit)}
    return px, adv + 1 if lit else adv


def outline(px):
    """One clean outline around the lit pixels, so no seams show between them."""
    edges = set()
    for x, y in px:
        c = [(x, y), (x, y + 1), (x + 1, y + 1), (x + 1, y)]  # clockwise
        for a, b in zip(c, c[1:] + c[:1]):
            if (b, a) in edges:
                edges.remove((b, a))
            else:
                edges.add((a, b))
    out = {}
    for a, b in edges:
        out.setdefault(a, []).append(b)
    pen = TTGlyphPen(None)
    while out:
        start = min(out)
        path, at, heading = [start], start, None
        while True:
            ways = out[at]
            # where two pixels touch at a corner, turn right
            nxt = ways[0]
            if heading and len(ways) > 1:
                right = (heading[1], -heading[0])
                nxt = next((w for w in ways if (w[0] - at[0], w[1] - at[1]) == right), nxt)
            ways.remove(nxt)
            if not ways:
                del out[at]
            heading = (nxt[0] - at[0], nxt[1] - at[1])
            at = nxt
            if at == start:
                break
            path.append(at)
        corners = [
            p for i, p in enumerate(path)
            if not (path[i - 1][0] == p[0] == path[(i + 1) % len(path)][0] or path[i - 1][1] == p[1] == path[(i + 1) % len(path)][1])
        ]
        pen.moveTo((corners[0][0] * PX, corners[0][1] * PX))
        for x, y in corners[1:]:
            pen.lineTo((x * PX, y * PX))
        pen.closePath()
    return pen.glyph()


def main():
    fonts = [TTFont(FONTS / f"{n}.woff2") for n in SOURCES]
    base = fonts[0]
    order, cmap = [".notdef"], {}
    glyphs, metrics = {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (600, 0)}
    for ch in sorted(CHARS):
        got = read(fonts, ch)
        if not got:
            continue
        px, adv = embolden(ch, *got)
        name = f"u{ord(ch):04X}"
        order.append(name)
        cmap[ord(ch)] = name
        glyphs[name] = outline(px)
        metrics[name] = (adv * PX, min((x for x, _ in px), default=0) * PX)

    fb = FontBuilder(base["head"].unitsPerEm, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    hhea, os2 = base["hhea"], base["OS/2"]
    fb.setupHorizontalHeader(ascent=hhea.ascent, descent=hhea.descent, lineGap=hhea.lineGap)
    fb.setupNameTable({"familyName": "Puzzle Pixel", "styleName": "Bold", "copyright": base["name"].getDebugName(0),
                       "licenseDescription": "SIL Open Font License 1.1. Derived from Fusion Pixel Font."})
    fb.setupOS2(usWeightClass=700, fsSelection=0x20, sTypoAscender=os2.sTypoAscender, sTypoDescender=os2.sTypoDescender,
                sTypoLineGap=os2.sTypoLineGap, usWinAscent=os2.usWinAscent, usWinDescent=os2.usWinDescent)
    fb.setupPost()
    fb.font["head"].macStyle = 1
    fb.font.flavor = "woff2"
    fb.save(FONTS / "pixel-bold.woff2")
    print(f"{len(cmap)} glyphs; missing: {''.join(sorted(c for c in CHARS if ord(c) not in cmap))!r}")


main()
