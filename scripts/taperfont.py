"""Builds the heading font in app/fonts: English letters with an Indian pen's taper.

Starts from Yatra One, whose Latin is made of Devanagari brush strokes, and recuts
every stroke so it is heavy where it hangs from the headline and sharp where it
lands. Yatra One is by its project authors (SIL OFL 1.1); so is this version,
under another name.

  npm i --no-save @fontsource/yatra-one
  pip install fonttools brotli numpy scipy scikit-image opencv-python-headless
  python3 scripts/taperfont.py node_modules app/fonts
"""
import os, sys  # takes about four minutes
import cv2, numpy as np
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from scipy.ndimage import distance_transform_edt, gaussian_filter
from skimage.measure import approximate_polygon, find_contours
from skimage.morphology import skeletonize

MODULES, OUT = sys.argv[1], sys.argv[2]
NAME, PX = "Shunya Taper", 2  # pixels per font unit
HEAVY, SHARP = 0.12, 0.45  # share of a stroke gained at the top, lost at the foot

font = TTFont(f"{MODULES}/@fontsource/yatra-one/files/yatra-one-latin-400-normal.woff2")
glyphs, table, cmap = font.getGlyphSet(), font["glyf"], font.getBestCmap()
K = font["head"].unitsPerEm / 1000


def outlines(name):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    cur, out = [], []
    for op, a in pen.value:
        p = [np.array(b, float) / K for b in a if b is not None]
        if op == "moveTo":
            cur = [p[0]]
        elif op == "lineTo":
            cur.append(p[0])
        elif op == "qCurveTo":
            if a[-1] is None:
                cur = [(p[-1] + p[0]) / 2]
                p.append(cur[0])
            for k, c in enumerate(p[:-1]):
                s, e = cur[-1], p[-1] if k == len(p) - 2 else (c + p[k + 1]) / 2
                cur += [(1 - u) ** 2 * s + 2 * u * (1 - u) * c + u * u * e for u in np.linspace(0.1, 1, 10)]
        elif op == "closePath":
            out.append(np.array(cur))
    return out


def solid(shapes, lo, size):
    wind = np.zeros(size, np.int16)
    for s in shapes:
        one = np.zeros(size, np.uint8)
        cv2.fillPoly(one, [np.round((s - lo) * PX * 16).astype(np.int32)], 1, shift=4)
        x, y = s[:, 0], s[:, 1]
        wind += one.astype(np.int16) * int(np.sign(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)))
    return wind != 0


xh = max(p[:, 1].max() for p in outlines(cmap[ord("x")]))


def taper(y, top):
    """Share of the stroke's half width that each edge moves in at height y."""
    t = np.clip(1 - y / top, 0, 1)
    below = np.clip(-y / 300, 0, 1)
    return -HEAVY + (HEAVY + SHARP) * t**1.2 + below * 0.16


def half_width(ink, dist):
    """The stroke's own half width around every pixel, smoothed along the stroke."""
    bone = skeletonize(ink) & (dist > 0.55 * np.percentile(dist[ink], 97))
    if not bone.any():
        bone = dist >= dist.max() - 1
    at = distance_transform_edt(~bone, return_distances=False, return_indices=True)
    return gaussian_filter(dist[at[0], at[1]], 6 * PX)


for name in font.getGlyphOrder():
    shapes = outlines(name)
    if not shapes:
        continue
    a = np.concatenate(shapes)
    lo = a.min(0) - 40
    w, h = ((a.max(0) - lo + 40) * PX).astype(int)
    ink = solid(shapes, lo, (h, w))
    dist = distance_transform_edt(ink) - distance_transform_edt(~ink)
    y = (np.arange(h) / PX + lo[1])[:, None]
    tall = a[:, 1].max()
    small = np.ptp(a[:, 1]) < xh * 0.55  # dots, commas and dashes keep their weight
    field = dist / PX
    if not small:
        field = field - taper(y, max(tall, xh)) * half_width(ink, dist) / PX
    field = gaussian_filter(field, 1.6 * PX)
    pen = TTGlyphPen(None)
    for c in find_contours(field, 0):
        p = approximate_polygon(c[:, ::-1] / PX + lo, 0.7)[:-1]
        if len(p) < 3 or abs(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])) < 300:
            continue
        pts = [tuple(int(round(v * K)) for v in q) for q in p]
        pen.moveTo(pts[0])
        for q in pts[1:]:
            pen.lineTo(q)
        pen.closePath()
    g = pen.glyph()
    table[name] = g
    g.recalcBounds(table)
    font["hmtx"][name] = (font["hmtx"][name][0], getattr(g, "xMin", 0))
for hint in ("fpgm", "prep", "cvt "):
    if hint in font:
        del font[hint]
for rec in font["name"].names:
    if rec.nameID in (1, 3, 4, 16):
        rec.string = NAME
    elif rec.nameID == 6:
        rec.string = NAME.replace(" ", "")
font.flavor = "woff2"
os.makedirs(OUT, exist_ok=True)
font.save(f"{OUT}/shunya-taper.woff2")
print(os.path.getsize(f"{OUT}/shunya-taper.woff2"), "bytes")
