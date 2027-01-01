"""Models a dancing Nataraja after the Chola bronzes as smooth solids, and writes a
small quantised mesh for the site. Original model: nothing is scanned or traced.

    pip install numpy scikit-image scipy fast-simplification
    python scripts/nataraja.py public/nataraja.bin
"""
import sys
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

S = 222.0                      # drawing units per ring radius
STEP = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0068
LO = np.array([-1.32, -1.36, -0.36])
HI = np.array([1.32, 1.27, 0.5])
N = np.ceil((HI - LO) / STEP).astype(int)
AX = [LO[i] + STEP * np.arange(N[i]) for i in range(3)]


def P(x, y, z=0.0):
    """Drawing coordinates: x right, y down, z toward the viewer."""
    return np.array([(x - 330) / S, (312 - y) / S, z / S])


class Solid:
    def __init__(self):
        self.f = np.full(N, 9.0, np.float32)

    def put(self, lo, hi, sdf, k=0.0):
        pad = k + 3 * STEP
        a = np.clip(((np.asarray(lo) - pad - LO) / STEP).astype(int), 0, N)
        b = np.clip(((np.asarray(hi) + pad - LO) / STEP).astype(int) + 2, 0, N)
        if np.any(b <= a):
            return
        sl = tuple(slice(a[i], b[i]) for i in range(3))
        X, Y, Z = np.meshgrid(*(AX[i][sl[i]].astype(np.float32) for i in range(3)), indexing="ij", sparse=True)
        d = sdf(X, Y, Z).astype(np.float32)
        old = self.f[sl]
        if k:
            h = np.maximum(k - np.abs(old - d), 0) / k
            self.f[sl] = np.minimum(old, d) - h * h * k * 0.25
        else:
            self.f[sl] = np.minimum(old, d)

    def cone(self, a, b, ra, rb, k=0.0, flat=None):
        """Limb from a to b with radii in drawing units."""
        ra, rb = ra / S, rb / S
        ba = b - a
        L = float(ba @ ba) + 1e-12
        m = max(ra, rb)

        def sdf(X, Y, Z):
            px, py, pz = X - a[0], Y - a[1], Z - a[2]
            t = np.clip((px * ba[0] + py * ba[1] + pz * ba[2]) / L, 0, 1)
            return np.sqrt((px - t * ba[0]) ** 2 + (py - t * ba[1]) ** 2 + (pz - t * ba[2]) ** 2) - (ra + (rb - ra) * t)

        self.put(np.minimum(a, b) - m, np.maximum(a, b) + m, sdf, k)

    def ball(self, c, r, k=0.0, rot=0.0):
        r = np.asarray(r, float) * np.ones(3) / S
        cs, sn = np.cos(rot), np.sin(rot)

        def sdf(X, Y, Z):
            x, y, z = X - c[0], Y - c[1], Z - c[2]
            u, v = (x * cs + y * sn) / r[0], (-x * sn + y * cs) / r[1]
            q = np.sqrt(u * u + v * v + (z / r[2]) ** 2)
            g = np.sqrt((u / r[0]) ** 2 + (v / r[1]) ** 2 + (z / r[2] ** 2) ** 2) + 1e-9
            return q * (q - 1) / g

        m = r.max()
        self.put(c - m, c + m, sdf, k)

    def hoop(self, c, axis, R, r, k=0.0, squash=1.0):
        """A ring of radius R and wire r, threaded on `axis`."""
        R, r = R / S, r / S
        n = axis / np.linalg.norm(axis)

        def sdf(X, Y, Z):
            x, y, z = X - c[0], Y - c[1], Z - c[2]
            h = x * n[0] + y * n[1] + z * n[2]
            q = np.sqrt(np.maximum((x - h * n[0]) ** 2 + (y - h * n[1]) ** 2 + ((z - h * n[2]) / squash) ** 2, 0)) - R
            return np.sqrt(q * q + h * h) - r

        m = R * max(1, squash) + r
        self.put(c - m, c + m, sdf, k)

    def band(self, a, b, t, R, r=2.2, n=1, gap=5):
        """n bangles around the limb a-b at fraction t."""
        d = (b - a) / np.linalg.norm(b - a)
        for i in range(n):
            self.hoop(a + (b - a) * t + d * (i - (n - 1) / 2) * gap / S, d, R, r)

    def wrap(self, at, axis, w, r, lo, hi):
        """A strap that follows whatever surface is already there, between two box corners."""
        a = np.clip(((lo - LO) / STEP).astype(int), 0, N)
        b = np.clip(((hi - LO) / STEP).astype(int), 0, N)
        sl = tuple(slice(a[i], b[i]) for i in range(3))
        X, Y, Z = np.meshgrid(*(AX[i][sl[i]] for i in range(3)), indexing="ij", sparse=True)
        n = axis / np.linalg.norm(axis)
        h = np.abs((X - at[0]) * n[0] + (Y - at[1]) * n[1] + (Z - at[2]) * n[2])
        old = self.f[sl]
        r, w = r / S, w / S
        # rounded edge, so the strap reads as a cord and not a cut
        self.f[sl] = np.minimum(old, old - r * np.sqrt(np.maximum(1 - (h / w) ** 2, 0))).astype(np.float32)

    def tube(self, pts, r0, r1=None, k=0.0):
        r1 = r0 if r1 is None else r1
        m = len(pts) - 1
        for i in range(m):
            self.cone(pts[i], pts[i + 1], r0 + (r1 - r0) * i / m, r0 + (r1 - r0) * (i + 1) / m, k)


def curve(pts, n=14):
    """Catmull-Rom through the points."""
    p = [2 * pts[0] - pts[1], *pts, 2 * pts[-1] - pts[-2]]
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=i == len(p) - 3):
            a, b, c, d = p[i - 1 : i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return out


def hand(s, wrist, aim, spread, size=1.0, curl=0.0, k=5):
    """Palm and fingers. aim: direction of the fingers, spread: direction across the palm."""
    aim = aim / np.linalg.norm(aim)
    spread = spread / np.linalg.norm(spread)
    out = np.cross(aim, spread)
    u = size / S
    palm = wrist + aim * 9 * u
    s.cone(wrist, palm + aim * 2 * u, 6.2 * size, 7.6 * size, k / S)
    for i in range(4):
        o = (i - 1.5) * 4.3
        base = palm + aim * 6 * u + spread * o * u
        mid = base + aim * 9 * u + out * curl * 4 * u
        tip = mid + aim * (8 - abs(i - 1.4)) * u + out * curl * 9 * u
        s.cone(base, mid, 2.7 * size, 2.5 * size, 1.5 / S)
        s.cone(mid, tip, 2.5 * size, 1.9 * size, 1.0 / S)
    th = palm - spread * 6 * u
    s.cone(th, th + (aim * 7 - spread * 6) * u, 2.8 * size, 2.1 * size, 2 / S)


def flame(s, at, up, size, bend=1.0):
    """A tongue of fire with two smaller ones curling off its foot."""
    up = up / np.linalg.norm(up)
    side = np.array([up[1], -up[0], 0.0]) * bend
    u = size / S
    def q(h, o):
        return at + up * h * u + side * o * u
    s.tube(curve([q(-1, 0), q(7, -3.2), q(17, 0.5), q(27, 4.2), q(36, 1.0)], 6), 6.4 * size, 0.7 * size, 1.2 / S)
    s.tube(curve([q(-1, -2), q(5, -9), q(12, -11.5), q(18, -8.5)], 5), 3.9 * size, 0.7 * size, 1.2 / S)
    s.tube(curve([q(-1, 2), q(4, 8.5), q(11, 12.5), q(18, 11)], 5), 3.9 * size, 0.7 * size, 1.2 / S)


body, fire = Solid(), Solid()
K = 12 / S

# ---- torso, leaning a little against the lifted leg
body.ball(P(335, 246), (43, 33, 25), K, 0.03)
body.ball(P(330, 268, 2), (36, 27, 23), K)
body.ball(P(330, 293, 2), (30, 26, 21), K)
body.ball(P(338, 322, 1), (39, 27, 26), K, -0.06)
body.ball(P(316, 246, 15), (17, 13, 11), 9 / S)
body.ball(P(354, 246, 15), (17, 13, 11), 9 / S)
for x in (290, 379):
    body.ball(P(x, 236), (17, 15, 16), K)
body.cone(P(333, 226), P(333, 206, 2), 13.5, 11.5, 6 / S)

# ---- head
body.ball(P(332.5, 184, 4), (22, 26, 22), 5 / S)
body.ball(P(332.5, 198, 9), (15.5, 13, 14.5), 7 / S)
body.ball(P(332.5, 208.5, 17), (5.5, 4.5, 5), 4 / S)
body.cone(P(332.5, 180, 25), P(332.5, 191.5, 27.5), 1.7, 3.1, 3 / S)
for e in (-1, 1):
    # heavy lids, half closed
    body.ball(P(332.5 + e * 9.2, 184, 20.5), (6.3, 3.6, 4.6), 0.6 / S, -0.1 * e)
    body.tube(curve([P(332.5 + e * 3.5, 185.6, 25), P(332.5 + e * 9.2, 187.4, 24.4), P(332.5 + e * 15.5, 184.6, 19.8)], 6), 1.1, 0.9)
    body.tube(curve([P(332.5 + e * 3.4, 177.6, 25), P(332.5 + e * 9.5, 174.4, 24), P(332.5 + e * 17, 177.5, 18.2)], 6), 1.4, 0.9, 0.8 / S)
    body.ball(P(332.5 + e * 22.5, 190, 0), (3.2, 10, 5), 2 / S)
    body.hoop(P(332.5 + e * 25, 207, 3), np.array([0.35 * e, 0, 1.0]), 6.4, 2.5)
    body.ball(P(332.5 + e * 25, 207, 4), 3.2)
body.tube(curve([P(325.5, 198.4, 22.5), P(329.6, 197.6, 24.6), P(332.5, 198.4, 25.2), P(335.4, 197.6, 24.6), P(339.5, 198.4, 22.5)], 4), 1.5, 1.5, 0.4 / S)
body.tube(curve([P(327, 201.4, 22.6), P(332.5, 203, 24.6), P(338, 201.4, 22.6)], 5), 1.8, 1.8, 0.4 / S)

# ---- crown: a banded knot of hair with a fan of feathers
body.hoop(P(332.5, 167, 3), np.array([0, 1, 0.12]), 19.5, 3.0)
body.hoop(P(332.5, 161.5, 3), np.array([0, 1, 0.12]), 18, 2.4)
for i, (y, r) in enumerate(((156, 17.5), (149, 16), (142.5, 14), (136.5, 11.5))):
    body.ball(P(332, y, 2), (r, 5.2, r * 0.92), 1 / S)
body.ball(P(332.5, 153, 18), (4.2, 5.2, 4))
for a in np.linspace(-1.18, 1.18, 9):
    c, sn = np.cos(a), np.sin(a)
    body.cone(P(332 + sn * 9, 142 - c * 7, 0), P(332 + sn * 30, 139 - c * 27, -3), 2.6, 4.6)
    body.ball(P(332 + sn * 31, 138 - c * 29, -3), (5.2, 5.2, 3.4))

# ---- hair flung out by the spin
for e in (-1, 1):
    ends = []
    for i in range(7):
        t = i / 6
        y1 = 158 + 62 * t
        reach = 128 - 26 * abs(t - 0.35)
        y0 = 176 + 15 * t
        p = [P(332.5 + e * 17, y0, -6),
             P(332.5 + e * 48, y0 + (y1 - y0) * 0.42 - 5, -13),
             P(332.5 + e * 88, y0 + (y1 - y0) * 0.78 + 4, -17),
             P(332.5 + e * reach, y1 - 3, -18),
             P(332.5 + e * (reach + 7), y1 - 10, -18),
             P(332.5 + e * (reach + 1), y1 - 13, -18)]
        body.tube(curve(p, 9), 2.5, 1.9)
        ends.append(p)
    for i in range(6):
        for at in (0.45, 0.72):
            a = ends[i][1 if at < 0.5 else 2]
            b = ends[i + 1][1 if at < 0.5 else 2]
            body.ball((a + b) / 2, (4.0, 3.2, 2.6))

# ---- legs
hip, knee, ankle = P(320, 342, 0), P(289, 396, 24), P(318, 470, 2)
body.cone(hip, knee, 27, 18.5, K)
body.ball(knee, 18, 6 / S)
calf = knee + (ankle - knee) * 0.33 + np.array([0.01, 0, -0.035])
body.cone(knee, calf, 16.5, 16, 8 / S)
body.cone(calf, ankle, 16, 9.5, 8 / S)
body.ball(P(320, 477, 0), (11, 9, 12), 6 / S)
body.cone(P(318, 480, 2), P(300, 485, 24), 9, 7, 6 / S)
for i in range(5):
    body.cone(P(303 - i * 2.6 + 4, 486, 24 - i * 2.2 + 3), P(296 - i * 2.8 + 4, 487.5, 33 - i * 3.0 + 3), 3.3 - i * 0.25, 2.5, 1.5 / S)

hip2, knee2, ankle2 = P(352, 332, 6), P(277, 317, 44), P(192, 375, 50)
body.cone(hip2, knee2, 28, 19, K)
body.ball(knee2, 18.5, 6 / S)
calf2 = knee2 + (ankle2 - knee2) * 0.33 + np.array([0.012, -0.022, -0.01])
body.cone(knee2, calf2, 17, 15.5, 8 / S)
body.cone(calf2, ankle2, 15.5, 9.3, 8 / S)
body.ball(P(186, 379, 50), (11, 10, 11), 6 / S)
body.cone(P(186, 379, 50), P(162, 389, 53), 8.8, 6.6, 6 / S)
for i in range(5):
    body.cone(P(164 + i * 1.0, 386 + i * 2.4, 58 - i * 3.4), P(151 + i * 2.2, 388.5 + i * 2.8, 60 - i * 3.6), 3.4 - i * 0.25, 2.5, 1.5 / S)

# ---- belts, wrapped on the body before the arms are added
for y, w, r in ((301, 3.0, 3.4), (309.5, 4.4, 4.6), (318.5, 3.0, 3.4)):
    body.wrap(P(335, y, 0), np.array([0.06, 1, -0.22]), w, r, P(288, 334, -60), P(392, 284, 60))
body.wrap(P(333, 276, 0), np.array([0.0, 1, -0.1]), 2.6, 2.8, P(292, 292, -60), P(374, 262, 60))

# ---- arms. Two behind, two in front
sh, el, wr = P(290, 234, -8), P(229, 250, -26), P(184, 207, -18)
body.cone(sh, el, 14.5, 10.5, 9 / S)
body.cone(el, wr, 10.8, 7, 5 / S)
hand(body, wr, P(174, 196, -12) - wr, np.array([0.5, 0.5, 0.7]), 0.95, 0.9)
drum = P(167, 186, -10)
d = np.array([0.78, 0.5, 0.15]) * 15 / S
body.cone(drum - d, drum, 9.5, 3.2)
body.cone(drum, drum + d, 3.2, 9.5)
back = [(sh, el, wr)]

sh, el, wr = P(379, 234, -8), P(441, 256, -24), P(487, 226, -16)
body.cone(sh, el, 14.5, 10.5, 9 / S)
body.cone(el, wr, 10.8, 7, 5 / S)
hand(body, wr, P(500, 212, -14) - wr, np.array([0.55, 0.5, 0.65]), 0.95, 0.9)
flame(fire, P(505, 203, -12), np.array([0.12, 1, 0]), 0.95)
back.append((sh, el, wr))

sh, el, wr = P(290, 238, 6), P(246, 283, 34), P(234, 238, 48)
body.cone(sh, el, 14.5, 10.8, 9 / S)
body.cone(el, wr, 11, 7.2, 5 / S)
hand(body, wr, np.array([-0.04, 1, 0.08]), np.array([1, 0.04, 0]), 1.15)
back.append((sh, el, wr))

sh, el, wr = P(380, 238, 8), P(319, 252, 52), P(243, 262, 76)
body.cone(sh, el, 14.5, 11, 9 / S)
body.cone(el, wr, 11.2, 7, 5 / S)
hand(body, wr, np.array([-0.62, -0.78, 0.05]), np.array([0.78, -0.62, 0.1]), 1.1, 0.25)
back.append((sh, el, wr))

# ---- ornaments
for i, (a, b, c) in enumerate(back):
    body.band(a, b, 0.44, 13.8, 2.9, 2, 7)
    body.ball(a + (b - a) * 0.44 + np.array([0, 0.0, 14.5 / S]), (4.5, 7, 3))
    body.band(b, c, 0.1, 11.8, 2.3)
    body.band(b, c, 0.84, 9.0, 2.5, 2, 6.5)
body.band(calf, ankle, 0.94, 12.4, 3.2, 2, 8)
body.band(calf2, ankle2, 0.94, 12.2, 3.2, 2, 8)
body.band(knee, calf, 0.2, 17.8, 2.5)
body.band(knee2, calf2, 0.2, 18.2, 2.5)
body.band(hip, knee, 0.60, 22.4, 2.9, 2, 8.5)
body.band(hip2, knee2, 0.56, 24, 2.9, 2, 8.5)
# necklaces and the cord across the chest
for w, drop, z, r in ((17, 11, 17.5, 2.6), (25, 23, 23.5, 3.1), (32, 36, 26.5, 2.4)):
    body.tube(curve([P(333 - w, 221, 8), P(333 - w * 0.72, 224 + drop * 0.62, z), P(333, 226 + drop, z + 3.5), P(333 + w * 0.72, 224 + drop * 0.62, z), P(333 + w, 221, 8)], 9), r)
body.ball(P(333, 250, 27), (4.4, 5.4, 3.2))
body.tube(curve([P(366, 226, 13), P(357, 262, 24), P(338, 290, 25), P(304, 303, 15)], 10), 2.5)

# ---- the sash, flying out
for j, (dy, dz, L) in enumerate(((0, 0, 0), (17, -4, -16))):
    mid = [P(362, 288 + dy * 0.5, 14), P(402, 292 + dy, 8 + dz), P(446, 318 + dy, -2 + dz), P(496 + L * 0.5, 337 + dy, -7 + dz), P(533 + L, 336 + dy * 1.25, -8 + dz)]
    for o in (-5.2, -1.75, 1.75, 5.2):
        body.tube(curve([p + np.array([0, o / S, 0]) for p in mid], 10), 2.5, 2.5, 1.4 / S)
    tip = mid[-1]
    for a in (-0.5, 0, 0.5):
        body.cone(tip, tip + np.array([np.cos(a), np.sin(a), 0]) * 15 / S, 3.2, 1.3)

# ---- the small figure underfoot
body.cone(P(300, 503, 8), P(368, 505, 0), 17, 17, 10 / S)
body.ball(P(372, 503, -2), (20, 17, 18), 8 / S)
body.ball(P(264, 493, 20), (16, 17, 16), 4 / S)
body.ball(P(260, 482, 15), (17, 11, 16), 2 / S)
body.ball(P(256, 495, 35), (3, 4, 3), 2 / S)
for e in (-1, 1):
    body.ball(P(258 + e * 6, 490, 33), (3.2, 2, 2), 1 / S)
body.cone(P(284, 503, 12), P(262, 517, 30), 7.5, 6, 5 / S)
body.cone(P(262, 517, 30), P(240, 508, 30), 6, 5, 4 / S)
body.cone(P(378, 506, 10), P(404, 515, 22), 12.5, 9, 6 / S)
body.cone(P(404, 515, 22), P(428, 494, 14), 9, 6, 5 / S)
body.cone(P(428, 494, 14), P(437, 484, 20), 5.5, 4, 4 / S)
body.hoop(P(290, 503, 10), np.array([1, 0, 0.1]), 17.5, 2)
body.band(P(404, 515, 22), P(428, 494, 14), 0.8, 7.6, 1.8)

# ---- lotus base
def base(X, Y, Z):
    x, z = X * S, Z * S
    y = 312 - Y * S
    r = np.sqrt(x * x + (z * 1.25) ** 2)
    a = np.arctan2(z * 1.25, x)
    pet = np.abs(np.cos(a * 9))
    prof = np.interp(y, [519, 524, 527, 531, 546, 551, 554, 558, 574, 579, 582, 590, 594, 602],
                     [84, 88, 88, 80, 74, 72, 72, 78, 102, 107, 108, 108, 114, 114])
    bump = np.where((y > 529) & (y < 549), 7 * pet * np.clip((549 - y) / 16, 0, 1), 0) + np.where((y > 556) & (y < 580), 8 * pet * np.clip((y - 555) / 18, 0, 1), 0)
    return np.maximum((r - prof - bump) * 0.6, np.maximum(519 - y, y - 602)) / S

body.put(P(200, 604, -110), P(460, 517, 110), base)

# ---- the ring of fire
c = P(330, 312, -14)
axis = np.array([0, 0, 1.0])
for R, r in ((205, 3.8), (224, 3.8)):
    body.hoop(c, axis, R, r)

def plate(X, Y, Z):
    q = np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2)
    return np.maximum(np.abs(q - 214.5 / S) - 9 / S, np.abs(Z - c[2]) - 1.9 / S)

body.put(c - 232 / S, c + 232 / S, plate)
for a in np.linspace(0, 2 * np.pi, 96, endpoint=False):
    body.ball(c + np.array([np.cos(a), np.sin(a), 0]) * 214.5 / S + np.array([0, 0, 1.6 / S]), (3.5, 3.5, 3.4))
M = 29
for i in range(M):
    a = np.pi / 2 + (i - (M - 1) / 2) * (2 * np.pi * 0.83) / (M - 1)
    n = np.array([np.cos(a), np.sin(a), 0.0])
    flame(fire, c + n * 229 / S, n, 0.98 if i != M // 2 else 1.3, 1.0 if i >= M / 2 else -1.0)


def mesh(s, target):
    f = s.f
    v, t, _, _ = marching_cubes(f, 0.0)
    v = v.astype(np.float32)
    keep = 1 - min(0.97, max(0.0, target / len(t)))
    if target < len(t):
        v, t = fast_simplification.simplify(v, t.astype(np.int32), keep)
    # normals from the field itself, so they stay smooth after thinning the mesh
    from scipy.ndimage import map_coordinates
    g = [map_coordinates(f, (v + off * np.eye(3)[i]).T, order=1, mode="nearest") for i in range(3) for off in (1.1, -1.1)]
    n = np.stack([g[0] - g[1], g[2] - g[3], g[4] - g[5]], 1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    return v * STEP + LO, n, t


if __name__ == "__main__":
    out = bytearray()
    parts = [mesh(body, 78000), mesh(fire, 13000)]
    # header: vertex and triangle counts for the figure and the fire
    out += np.array([x for v, n, t in parts for x in (len(v), len(t))], "<u4").tobytes()
    for v, n, t in parts:
        # order vertices by first use so the indices compress well
        flat = t.reshape(-1)
        _, first = np.unique(flat, return_index=True)
        order = flat[np.sort(first)]
        rank = np.zeros(len(v), np.int64)
        rank[order] = np.arange(len(order))
        v, n, flat = v[order], n[order], rank[flat]
        assert len(v) < 65536, len(v)
        out += np.round(v / 1.5 * 32767).astype("<i2").tobytes()
        nn = np.round(n * 127).astype("i1")
        if len(v) % 2:
            out += b"\0\0"
        out += np.concatenate([nn, np.zeros((len(nn), 1), "i1")], 1).tobytes()
        out += flat.astype("<u2").tobytes()
        if len(flat) % 2:
            out += b"\0\0"
        print(len(v), "points", len(t), "triangles")
    open(sys.argv[1], "wb").write(out)
    print(len(out) // 1024, "kB")
