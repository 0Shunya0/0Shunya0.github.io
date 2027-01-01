"""Draws the lettering in lib/lettering.json.

Kannada: a wide newspaper masthead, and a broad-nib pen with a creeper. Devanagari:
a slanted reed pen hanging from its headline, and heavy book lettering. Telugu: round
poster letters, plain and arched. The shapes start from open fonts (SIL OFL 1.1):
Anek Kannada, Hubballi, Kurale, Eczar, Ramabhadra.

  npm i --no-save @fontsource/{anek-kannada,hubballi,kurale,eczar,ramabhadra}
  pip install fonttools brotli uharfbuzz numpy opencv-python-headless scikit-image scipy
  python3 scripts/lettering.py node_modules lib/lettering.json
"""
import io, json, math, sys
import cv2, numpy as np, uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from skimage.measure import approximate_polygon, find_contours

MODULES, OUT = sys.argv[1], sys.argv[2]


def shaped(font, weight, text, step, script="kannada"):
    """Shaped text as closed outlines in font units, y down."""
    t = TTFont(f"{MODULES}/@fontsource/{font}/files/{font}-{script}-{weight}-normal.woff2")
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
                p = [at(b) for b in a if b is not None]
                if a[-1] is None:  # a contour with no corner at all
                    cur = [(p[-1] + p[0]) / 2]
                    p.append(cur[0])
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


def arch(font, weight, script, text):
    shapes = shaped(font, weight, text, 8, script)
    a = np.concatenate(shapes)
    mid, half = (a[:, 0].min() + a[:, 0].max()) / 2, np.ptp(a[:, 0]) / 2
    out = []
    for s in shapes:
        u, y = (s[:, 0] - mid) / half, s[:, 1]
        out.append(np.c_[s[:, 0] - u * y * 0.16, y * 1.45 * (1.15 - 0.4 * u * u) + 230 * u * u])
    return fit(out, 300, 0.3)


def ink(shapes, lo, w, h):
    """Fill outlines: holes wind the other way, overlaps the same way."""
    wind = np.zeros((h, w), np.int16)
    for s in shapes:
        one = np.zeros((h, w), np.uint8)
        cv2.fillPoly(one, [np.round((s - lo) * 16).astype(np.int32)], 1, shift=4)
        x, y = s[:, 0], s[:, 1]
        wind += one.astype(np.int16) * int(np.sign(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)))
    return (wind != 0).astype(np.uint8) * 255


def nib(long, short, angle=-42):
    k = np.zeros((long | 1, long | 1), np.uint8)
    cv2.ellipse(k, ((long / 2, long / 2), (long, short), angle), 1, -1)
    return k


def traced(im, blur, tol):
    smooth = cv2.GaussianBlur(im, (0, 0), blur).astype(float) / 255
    # outlines and holes come out winding opposite ways
    return fit([c[:, ::-1] for c in find_contours(smooth, 0.5)], 300, tol)


def frame(shapes, pad):
    a = np.concatenate(shapes)
    lo = a.min(0) - pad
    return lo, *(a.max(0) - lo + pad).astype(int)


def reed(text, past=150):
    """A slanted reed pen: long strokes under one headline that runs past the word."""
    shapes = [s @ np.array([[1, 0], [-0.2, 1]]) for s in shaped("kurale", 400, text, 8, "devanagari")]
    lo, w, h = frame(shapes, 420)
    im = cv2.dilate(ink(shapes, lo, w, h), nib(44, 10, -45))
    # the font's own headline is the row run with the most ink; one even bar covers it
    full = (im > 0).sum(1)
    rows = np.where(full > 0.82 * full.max())[0]
    top, foot = rows[0] - 6, rows[-1] + 8
    cols = np.where(im[top : foot + 1].max(0))[0]
    lean = (foot - top) * 0.55
    bar = [[cols[0] - 40 + lean, top], [cols[-1] + past + lean, top], [cols[-1] + past, foot], [cols[0] - 40, foot]]
    cv2.fillPoly(im, [np.round(bar).astype(np.int32)], 255)
    return traced(im, 2.5, 0.25)


def plain(font, weight, script, text, stretch=(1, 1)):
    return fit([s * stretch for s in shaped(font, weight, text, 8, script)], 300, 0.25)


def pen(text, vines):
    """Sweep a flat nib, held at 42 degrees, along thin letters; then run a creeper under them.

    No curls on the head strokes: up there they read as the vowel sign e.
    """
    shapes = [s * [1, 1.15] for s in shaped("hubballi", 400, text, 14)]
    a = np.concatenate(shapes)
    lo = a.min(0) - [200, 200]
    w, h = (a.max(0) - lo + [400, 420]).astype(int)
    im = ink(shapes, lo, w, h)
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
    return traced(im, 4, 0.3)


# the creeper leaves the subscript p on both sides, in font units
vines = [
    [(1262, 205), (1000, 190), (700, 330), (330, 215)],
    [(1560, 330), (2100, 150), (2900, 400), (3640, 205)],
]
def creeper(word, runs, r):
    """Grow a creeper under a finished word. `runs` are curves in the word's own units, `r` the size of its curls."""
    q = 4  # pixels per unit
    pad = 3 * r
    pts = np.array(runs, float)
    w, h = max(word["w"], pts[:, :, 0].max()) + 2 * pad, max(word["h"], pts[:, :, 1].max()) + 2 * pad
    line = np.zeros((int(h * q), int(w * q)), np.uint8)
    buds = np.zeros_like(line)
    px = lambda p: np.round((np.asarray(p) + pad) * q * 16).astype(np.int32)

    def curl(at, heading, size, side, turns=1.35):
        t = np.linspace(0, 1, 90)
        ang = heading + side * turns * 2 * math.pi * t
        step = size * (1 - 0.86 * t) * turns * 2 * math.pi / 90
        p = np.vstack([at, at + np.cumsum(np.c_[np.cos(ang), np.sin(ang)] * step[:, None], 0)])
        cv2.polylines(line, [px(p)], False, 255, max(1, int(r * 0.1 * q)), cv2.LINE_AA, 4)
        cv2.circle(buds, tuple(px(p[-1])), int(r * 0.23 * q * 16), 255, -1, cv2.LINE_AA, 4)

    for p0, p1, p2, p3 in pts:
        t = np.linspace(0, 1, 120)[:, None]
        run = (1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t**3 * p3
        cv2.polylines(line, [px(run)], False, 255, max(1, int(r * 0.1 * q)), cv2.LINE_AA, 4)
        way = np.sign(p3[0] - p0[0])
        d = run[-1] - run[-2]
        curl(run[-1], math.atan2(d[1], d[0]), r, -way)
        shoots = max(2, int(round(abs(p3[0] - p0[0]) / (r * 11))))
        if abs(p3[0] - p0[0]) < r * 11:
            shoots = 1
        for i in range(shoots):
            k = int((i + 1) / (shoots + 1) * 119)
            d = run[k + 1] - run[k]
            side = 1 if i % 2 else -1
            curl(run[k], math.atan2(d[1], d[0]) + 0.35 * side * way, r * 0.54, side * way, 1.15)
    im = np.maximum(buds, cv2.dilate(line, nib(max(3, int(r * 0.3 * q)), max(2, int(r * 0.11 * q)))))
    found = find_contours(cv2.GaussianBlur(im, (0, 0), 1.6).astype(float) / 255, 0.5)
    shapes = [c[:, ::-1] / q - pad for c in found]
    left = min(0, min(s[:, 0].min() for s in shapes))

    def path(shapes, dx):
        d = ""
        for s in shapes:
            p = approximate_polygon(s + [dx, 0], 0.25)
            if len(p) > 3:
                d += "M" + "L".join(f"{x:.1f} {y:.1f}".replace(".0", "") for x, y in p[:-1]) + "Z"
        return d

    letters = [np.array([[float(v) for v in q_.split()] for q_ in s.split("L")]) for s in word["d"].replace("Z", "").split("M")[1:]]
    return {
        "w": math.ceil(max(word["w"], max(s[:, 0].max() for s in shapes)) - left),
        "h": math.ceil(max(word["h"], max(s[:, 1].max() for s in shapes))),
        "d": "".join("M" + "L".join(f"{x:.1f} {y:.1f}".replace(".0", "") for x, y in s + [-left, 0]) + "Z" for s in letters),
        "v": path(shapes, -left),
    }


words = {
    # Kannada
    "hoysala": creeper(masthead("ಹೊಯ್ಸಳ"), [
        [(1098, 284), (830, 255), (420, 322), (45, 272)], [(1272, 284), (1350, 300), (1430, 300), (1496, 268)],
    ], 20),
    "bengaluru": creeper(masthead("ಬೆಂಗಳೂರು"), [
        [(1333, 366), (950, 338), (480, 430), (85, 384)], [(1333, 366), (1716, 338), (2186, 430), (2581, 384)],
    ], 34),
    "tippani": pen("ಟಿಪ್ಪಣಿಗಳು", vines),
    # Devanagari
    "nataraja": reed("नटराज"),
    "sutra": reed("सूत्र", 110),
    "katha": plain("eczar", 800, "devanagari", "कथा"),
    # Telugu
    "rudra": creeper(plain("ramabhadra", 400, "telugu", "రుద్ర"), [
        [(345, 281), (240, 262), (130, 312), (26, 266)], [(462, 281), (510, 290), (550, 288), (580, 262)],
    ], 14),
    "kavitvam": creeper(arch("ramabhadra", 400, "telugu", "కవిత్వం"), [
        [(338, 270), (275, 222), (140, 236), (30, 288)], [(414, 268), (450, 250), (505, 258), (552, 284)],
    ], 11),
    "parishodhana": creeper(plain("ramabhadra", 400, "telugu", "పరిశోధన"), [
        [(778, 297), (560, 280), (280, 352), (34, 316)], [(778, 297), (880, 288), (980, 336), (1062, 314)],
    ], 18),
}
json.dump(words, open(OUT, "w"), separators=(",", ":"))
for k, v in words.items():
    print(k, v["w"], v["h"], len(v["d"]))
