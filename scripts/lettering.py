"""Draws the Kannada lettering in lib/lettering.json.

Three hands: a wide newspaper masthead, a broad-nib pen with curls, and the
arched, shadowed letters of old film and radio posters. Letter shapes start
from open fonts (Anek Kannada, Hubballi, Noto Serif Kannada; SIL OFL 1.1).

  npm i --no-save @fontsource/anek-kannada @fontsource/hubballi @fontsource/noto-serif-kannada
  pip install fonttools brotli uharfbuzz numpy opencv-python-headless scikit-image scipy
  python3 scripts/lettering.py node_modules lib/lettering.json
"""
import io, json, math, sys
import cv2, numpy as np, uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from skimage.measure import approximate_polygon, find_contours

MODULES, OUT = sys.argv[1], sys.argv[2]


def shaped(font, weight, text, step):
    """Shaped text as closed outlines in font units, y down."""
    t = TTFont(f"{MODULES}/@fontsource/{font}/files/{font}-kannada-{weight}-normal.woff2")
    t.flavor = None
    raw = io.BytesIO()
    t.save(raw)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb.Font(hb.Face(raw.getvalue())), buf)
    glyphs, names, x, out = t.getGlyphSet(), t.getGlyphOrder(), 0, []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        assert info.codepoint, f"missing glyph in {font}"
        pen = DecomposingRecordingPen(glyphs)
        glyphs[names[info.codepoint]].draw(pen)
        at = lambda a: np.array([a[0] + x + pos.x_offset, -(a[1] + pos.y_offset)], float)
        cur = []
        for op, a in pen.value:
            if op == "moveTo":
                cur = [at(a[0])]
            elif op == "lineTo" or op == "closePath":
                s, e = cur[-1], at(a[0]) if a else cur[0]
                n = max(1, int(np.hypot(*(e - s)) / step))
                cur += [s + (e - s) * k / n for k in range(1, n + 1)]
                if op == "closePath":
                    out.append(np.array(cur))
            elif op == "qCurveTo":
                p = [at(b) for b in a]
                for k, c in enumerate(p[:-1]):
                    s, e = cur[-1], p[-1] if k == len(p) - 2 else (c + p[k + 1]) / 2
                    n = max(3, int(np.hypot(*(e - s)) / step))
                    cur += [(1 - u) ** 2 * s + 2 * u * (1 - u) * c + u * u * e for u in np.linspace(1 / n, 1, n)]
            elif op == "curveTo":
                s, (p, q, e) = cur[-1], [at(b) for b in a]
                n = max(4, int(np.hypot(*(e - s)) / step))
                cur += [(1 - u) ** 3 * s + 3 * u * (1 - u) ** 2 * p + 3 * u * u * (1 - u) * q + u**3 * e for u in np.linspace(1 / n, 1, n)]
        x += pos.x_advance
    return out


def fit(shapes, height, tol):
    a = np.concatenate(shapes)
    lo, k = a.min(0), height / np.ptp(a[:, 1])
    d = ""
    for s in shapes:
        p = approximate_polygon((s - lo) * k, tol)
        if len(p) > 3:
            d += "M" + "L".join(f"{x:.1f} {y:.1f}".replace(".0", "") for x, y in p[:-1]) + "Z"
    w, h = np.ptp(a, axis=0) * k
    return {"w": math.ceil(w), "h": math.ceil(h), "d": d}


def masthead(text):
    return fit([s * [1.72, 1] for s in shaped("anek-kannada", 800, text, 14)], 300, 0.35)


def arch(text):
    shapes = shaped("noto-serif-kannada", 800, text, 8)
    a = np.concatenate(shapes)
    mid, half = (a[:, 0].min() + a[:, 0].max()) / 2, np.ptp(a[:, 0]) / 2
    out = []
    for s in shapes:
        u, y = (s[:, 0] - mid) / half, s[:, 1]
        out.append(np.c_[s[:, 0] - u * y * 0.16, y * 1.45 * (1.15 - 0.4 * u * u) + 230 * u * u])
    return fit(out, 300, 0.3)


def pen(text, vines):
    """Sweep a flat nib, held at 42 degrees, along thin letters; then run a creeper under them.

    No curls on the head strokes: up there they read as the vowel sign e.
    """
    shapes = [s * [1, 1.15] for s in shaped("hubballi", 400, text, 14)]
    a = np.concatenate(shapes)
    lo = a.min(0) - [200, 200]
    w, h = (a.max(0) - lo + [400, 420]).astype(int)
    wind = np.zeros((h, w), np.int16)
    for s in shapes:  # holes wind the other way, overlaps the same way
        one = np.zeros((h, w), np.uint8)
        cv2.fillPoly(one, [np.round((s - lo) * 16).astype(np.int32)], 1, shift=4)
        x, y = s[:, 0], s[:, 1]
        wind += one.astype(np.int16) * int(np.sign(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)))
    im = (wind != 0).astype(np.uint8) * 255

    def nib(long, short):
        k = np.zeros((long | 1, long | 1), np.uint8)
        cv2.ellipse(k, ((long / 2, long / 2), (long, short), -42), 1, -1)
        return k

    im = cv2.dilate(im, nib(66, 10))
    line = np.zeros_like(im)

    def stroke(pts, width=7):
        cv2.polylines(line, [np.round((pts - lo) * 16).astype(np.int32)], False, 255, width, cv2.LINE_AA, 4)

    def curl(at, heading, r, side, turns=1.35):
        """A spiral that carries on from a line and rolls in on itself."""
        t = np.linspace(0, 1, 90)
        ang = heading + side * turns * 2 * math.pi * t
        step = r * (1 - 0.86 * t) * turns * 2 * math.pi / 90
        pts = at + np.cumsum(np.c_[np.cos(ang), np.sin(ang)] * step[:, None], 0)
        stroke(np.vstack([at, pts]))
        cv2.circle(im, tuple(np.round(pts[-1] - lo).astype(int)), 17, 255, -1)

    for p0, p1, p2, p3 in np.array(vines, float):
        t = np.linspace(0, 1, 80)[:, None]
        run = (1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t**3 * p3
        stroke(run)
        way = np.sign(p3[0] - p0[0])
        d = run[-1] - run[-2]
        curl(run[-1], math.atan2(d[1], d[0]), 74, -way)
        for k, side in ((0.42, 1), (0.68, -1)):  # side shoots, alternately below and above
            i = int(k * 79)
            d = run[i + 1] - run[i]
            curl(run[i], math.atan2(d[1], d[0]) + 0.35 * side * way, 40, side * way, 1.15)
    im = np.maximum(im, cv2.dilate(line, nib(22, 8)))
    smooth = cv2.GaussianBlur(im, (0, 0), 4).astype(float) / 255
    # outlines and holes come out winding opposite ways
    return fit([c[:, ::-1] for c in find_contours(smooth, 0.5)], 300, 0.3)


# the creeper leaves the subscript p on both sides, in font units
vines = [
    [(1262, 205), (1000, 190), (700, 330), (330, 215)],
    [(1560, 330), (2100, 150), (2900, 400), (3640, 205)],
]
words = {
    "hoysala": masthead("ಹೊಯ್ಸಳ"),
    "bengaluru": masthead("ಬೆಂಗಳೂರು"),
    "sangita": arch("ಸಂಗೀತ"),
    "tippani": pen("ಟಿಪ್ಪಣಿಗಳು", vines),
}
json.dump(words, open(OUT, "w"), separators=(",", ":"))
for k, v in words.items():
    print(k, v["w"], v["h"], len(v["d"]))
