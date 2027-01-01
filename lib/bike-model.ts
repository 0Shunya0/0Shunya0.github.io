// Rudra in three dimensions. The side view comes from the measured drawing in lib/bike.ts;
// the widths are judged from a photograph. Millimetres, x forward, y up, z to the rider's right,
// with the origin on the ground under the rear axle. A simplified bike: no badges, no maker's marks.

import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, LatheGeometry, Matrix4, Vector2, Vector3 } from "three"

type P3 = [number, number, number]
type P2 = [number, number]

// whole number: colour. fraction: material, read by the chalk shader in lib/nataraja-scene.ts
export const STONE = 1
const CHROME = 1.1
const PAINT = 1.25
const RUBBER = 1.4
const STEEL = 2
const AMBER = 3
const RED = 4
const LENS = 5
const GROUND = 1.6

class Parts {
  pos: number[] = []
  nor: number[] = []
  kind: number[] = []
  index: number[] = []

  add(g: BufferGeometry, kind: number, place?: Matrix4) {
    if (place) g.applyMatrix4(place)
    const p = g.getAttribute("position")
    const n = g.getAttribute("normal")
    const base = this.pos.length / 3
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i))
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i))
      this.kind.push(kind)
    }
    const ix = g.getIndex()
    if (ix) for (let i = 0; i < ix.count; i++) this.index.push(base + ix.getX(i))
    else for (let i = 0; i < p.count; i++) this.index.push(base + i)
  }

  /** A skin stretched over rows of points. */
  skin(rows: P3[][], kind: number, closed = true) {
    const m = rows[0].length
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array(rows.flat(2)), 3))
    const ix: number[] = []
    for (let i = 0; i + 1 < rows.length; i++)
      for (let j = 0; j < (closed ? m : m - 1); j++) {
        const a = i * m + j
        const b = i * m + ((j + 1) % m)
        ix.push(a, b, a + m, b, b + m, a + m)
      }
    g.setIndex(ix)
    g.computeVertexNormals()
    this.add(g, kind)
  }

  /** A bent pipe. `r` may change along its length. */
  pipe(pts: P3[], r: number | number[], kind: number, steps = pts.length * 7, closed = false, around = 12) {
    const curve = new CatmullRomCurve3(
      pts.map((p) => new Vector3(...p)),
      closed,
    )
    const f = curve.computeFrenetFrames(steps, closed)
    const size = (t: number) => {
      if (typeof r === "number") return r
      const at = t * (r.length - 1)
      const i = Math.min(r.length - 2, Math.floor(at))
      return r[i] + (r[i + 1] - r[i]) * (at - i)
    }
    const rows: P3[][] = []
    const c = new Vector3()
    for (let i = 0; i <= steps; i++) {
      curve.getPointAt(i / steps, c)
      const k = size(i / steps)
      rows.push(
        Array.from({ length: around }, (_, j) => {
          const a = (j / around) * 2 * Math.PI
          const u = f.normals[i]
          const v = f.binormals[i]
          return [c.x + k * (Math.cos(a) * u.x + Math.sin(a) * v.x), c.y + k * (Math.cos(a) * u.y + Math.sin(a) * v.y), c.z + k * (Math.cos(a) * u.z + Math.sin(a) * v.z)]
        }),
      )
    }
    if (!closed) {
      const cap = (row: P3[]) => {
        const m = row.reduce((s, p) => [s[0] + p[0] / row.length, s[1] + p[1] / row.length, s[2] + p[2] / row.length] as P3, [0, 0, 0] as P3)
        return row.map(() => [...m] as P3)
      }
      this.skin([cap(rows[0]), rows[0].map((p) => [...p] as P3)], kind)
      this.skin([rows[rows.length - 1].map((p) => [...p] as P3), cap(rows[rows.length - 1])], kind)
    }
    this.skin(rows, kind)
  }

  /** Something turned on a lathe: [radius, distance along the axis]. */
  turn(profile: P2[], at: P3, axis: "x" | "y" | "z", kind: number, tilt = 0, around = 40) {
    const g = new LatheGeometry(
      profile.map((p) => new Vector2(...p)),
      around,
    )
    const m = new Matrix4()
    if (axis === "z") m.makeRotationX(Math.PI / 2)
    if (axis === "x") m.makeRotationZ(-Math.PI / 2)
    m.premultiply(new Matrix4().makeRotationZ(tilt))
    m.premultiply(new Matrix4().makeTranslation(...at))
    this.add(g, kind, m)
  }

  box(size: P3, at: P3, kind: number, tilt = 0) {
    const m = new Matrix4().makeRotationZ(tilt)
    m.premultiply(new Matrix4().makeTranslation(...at))
    this.add(new BoxGeometry(...size), kind, m)
  }

  /** Cross-sections along x: [x, top, bottom, half width]. */
  body(stations: [number, number, number, number][], kind: number, square = 2.4, flat = 0, off = 0) {
    const curve = new CatmullRomCurve3(stations.map(([x, t, b]) => new Vector3(x, t, b)))
    const wide = new CatmullRomCurve3(stations.map(([x, , , w]) => new Vector3(x, w, 0)))
    const n = stations.length * 6
    const rows: P3[][] = []
    for (let i = 0; i <= n; i++) {
      const s = curve.getPoint(i / n)
      const w = wide.getPoint(i / n).y
      const mid = (s.y + s.z) / 2
      const half = (s.y - s.z) / 2
      rows.push(
        Array.from({ length: 36 }, (_, j) => {
          const a = (j / 36) * 2 * Math.PI
          const u = Math.cos(a)
          const v = Math.sin(a)
          const y = Math.sign(v) * Math.abs(v) ** (2 / square)
          return [s.x, mid + half * (y < 0 ? y * (1 - flat) : y), off + w * Math.sign(u) * Math.abs(u) ** (2 / square)]
        }),
      )
    }
    this.skin(rows, kind)
  }

  /** A side panel: an outline in the side view, swelling outwards from z0 to z1. */
  panel(outline: P2[], z0: number, z1: number, kind: number) {
    const curve = new CatmullRomCurve3(
      outline.map(([x, y]) => new Vector3(x, y, 0)),
      true,
      "catmullrom",
      0.35,
    )
    const line = curve.getPoints(60).slice(0, 60)
    const cx = line.reduce((s, p) => s + p.x / 60, 0)
    const cy = line.reduce((s, p) => s + p.y / 60, 0)
    for (const side of [1, -1]) {
      const rows = [[1, 0], [1, 0.45], [0.97, 0.72], [0.88, 0.9], [0.6, 0.98], [0.3, 1], [0.01, 1]].map(([k, d]) =>
        line.map((p): P3 => [cx + (p.x - cx) * k, cy + (p.y - cy) * k, side * (z0 + (z1 - z0) * d)]),
      )
      this.skin(rows, kind)
    }
  }

  /** A mudguard: a path in the side view with a rounded section hanging from it. */
  guard(path: P2[], half: number, drop: number, kind: number) {
    const curve = new CatmullRomCurve3(path.map(([x, y]) => new Vector3(x, y, 0)))
    const n = 40
    const rows: P3[][] = []
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n)
      const t = curve.getTangentAt(i / n)
      rows.push(
        Array.from({ length: 19 }, (_, j) => {
          const a = (j / 18) * 2 - 1
          const d = drop * (1 - Math.cos(a * 1.5))
          // the path runs rear to front, so down is to the right of travel
          return [p.x + t.y * d, p.y - t.x * d, (half * Math.sin(a * 1.5)) / Math.sin(1.5)]
        }),
      )
    }
    this.skin(rows, kind, false)
  }

  geometry() {
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nor), 3))
    g.setAttribute("kind", new BufferAttribute(new Float32Array(this.kind), 1))
    g.setIndex(this.index)
    return g
  }
}

const mirror = (pts: P3[]): P3[] => pts.map(([x, y, z]) => [x, y, -z])

export const WHEELS = { rear: [0, 323, 0] as P3, front: [1500, 331, 0] as P3 }

/** One wheel, standing at the origin so it can roll. */
export function wheel(r: number, rim: number, half: number, disc: number) {
  const b = new Parts()
  b.turn(
    [[rim - 4, -half * 0.72], [rim + 14, -half * 0.86], [rim + (r - rim) * 0.5, -half], [r - 26, -half * 0.88], [r - 7, -half * 0.5], [r, 0], [r - 7, half * 0.5], [r - 26, half * 0.88], [rim + (r - rim) * 0.5, half], [rim + 14, half * 0.86], [rim - 4, half * 0.72]],
    [0, 0, 0], "z", RUBBER, 0, 72,
  )
  b.turn([[rim + 2, -half * 0.74], [rim - 8, -half * 0.74], [rim - 22, -half * 0.5], [rim - 26, 0], [rim - 22, half * 0.5], [rim - 8, half * 0.74], [rim + 2, half * 0.74]], [0, 0, 0], "z", PAINT, 0, 72)
  b.turn([[1, -half * 0.95], [30, -half * 0.95], [34, -half * 0.7], [52, -half * 0.6], [52, half * 0.6], [34, half * 0.7], [30, half * 0.95], [1, half * 0.95]], [0, 0, 0], "z", CHROME, 0, 28)
  const len = rim - 66
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * Math.PI
    for (const s of [-1, 1]) {
      const m = new Matrix4().makeTranslation(44 + len / 2, 0, 0)
      m.premultiply(new Matrix4().makeRotationZ(s * 0.075))
      m.premultiply(new Matrix4().makeRotationZ(a + s * 0.07))
      b.add(new BoxGeometry(len, 11, half * 0.42), RUBBER, m)
    }
  }
  const z = half * 0.98
  b.turn([[disc - 46, z], [disc, z], [disc, z + 6], [disc - 46, z + 6], [disc - 46, z]], [0, 0, 0], "z", STEEL, 0, 56)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 2 * Math.PI
    const d = disc - 23 + (i % 2 ? 9 : -9)
    b.turn([[0.1, 9], [5.5, 9], [5.5, 5]], [Math.cos(a) * d, Math.sin(a) * d, z], "z", RUBBER, 0, 8)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * Math.PI
    b.pipe([[Math.cos(a) * 46, Math.sin(a) * 46, z], [Math.cos(a + 0.25) * (disc - 42), Math.sin(a + 0.25) * (disc - 42), z + 2]], 6, CHROME, 2, false, 6)
  }
  return b.geometry()
}

/** A patch of ground, scribbled in with the side of the chalk. */
export function ground() {
  const b = new Parts()
  const edge = Array.from({ length: 90 }, (_, i): P3 => {
    const a = (i / 90) * 2 * Math.PI
    const k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7)
    return [730 + 1010 * k * Math.cos(a), 0, 300 * k * Math.sin(a)]
  })
  b.skin([edge.map((): P3 => [730, 0, 0]), edge], GROUND)
  return b.geometry()
}

/** Everything that sits on the wheels. */
export function bike() {
  const b = new Parts()
  const both = (f: (side: 1 | -1) => void) => [1 as const, -1 as const].forEach(f)
  const sided = (pts: P3[], r: number | number[], kind: number, steps?: number, around?: number) => {
    b.pipe(pts, r, kind, steps, false, around)
    b.pipe(mirror(pts), r, kind, steps, false, around)
  }

  // tank, filler cap, seats
  b.body([[556, 822, 796, 14], [590, 892, 790, 72], [660, 968, 792, 106], [760, 1030, 796, 136], [870, 1050, 802, 150], [970, 1038, 808, 145], [1045, 992, 820, 116], [1082, 924, 842, 66], [1092, 888, 866, 14]], PAINT, 2.3, 0.15)
  b.turn([[0.1, 20], [30, 18], [36, 10], [38, -6]], [902, 1046, 0], "y", CHROME, -0.02, 28)
  b.body([[172, 838, 808, 30], [196, 856, 764, 92], [250, 800, 734, 128], [330, 770, 712, 150], [410, 776, 704, 146], [490, 806, 712, 112], [556, 838, 760, 70], [582, 838, 800, 20]], RUBBER, 2.8)
  b.body([[-74, 778, 762, 24], [-50, 808, 764, 76], [30, 834, 772, 104], [120, 850, 790, 110], [190, 852, 816, 86], [208, 838, 826, 24]], RUBBER, 2.8)

  // mudguards
  b.guard([[-372, 384], [-318, 520], [-200, 670], [-40, 748], [150, 742], [300, 700]], 104, 92, PAINT)
  b.guard([[1186, 372], [1196, 500], [1284, 634], [1430, 700], [1590, 690], [1736, 596]], 72, 50, PAINT)

  // frame, side covers, the dark space behind them
  b.body([[196, 700, 560, 40], [240, 716, 470, 92], [400, 726, 440, 104], [560, 716, 470, 96], [600, 690, 520, 40]], RUBBER, 4)
  b.panel([[232, 682], [320, 704], [520, 712], [560, 664], [514, 528], [440, 452], [356, 480], [268, 590]], 100, 146, PAINT)
  both((s) => {
    b.pipe([[1126, 946, s * 24], [1072, 760, s * 48], [1012, 470, s * 84], [930, 252, s * 104], [700, 206, s * 112], [400, 262, s * 118], [300, 420, s * 112], [250, 640, s * 100]], 17, RUBBER, 50)
    b.pipe([[390, 352, s * 128], [200, 348, s * 122], [0, 323, s * 104]], [26, 24, 20], RUBBER, 14)
    b.pipe([[0, 323, s * 84], [0, 323, s * 142]], 15, CHROME, 2)
    // twin shocks: a rod in a spring
    b.pipe([[150, 694, s * 138], [-8, 366, s * 134]], 15, CHROME, 4)
    const coil: P3[] = Array.from({ length: 150 }, (_, i) => {
      const t = i / 149
      const a = t * 9 * 2 * Math.PI
      const k = 0.13 + t * 0.62
      return [150 - 158 * k + 32 * Math.cos(a) * 0.9, 694 - 328 * k - 32 * Math.cos(a) * 0.43, s * 136 + 32 * Math.sin(a)]
    })
    b.pipe(coil, 6.5, STONE, 260, false, 6)
  })

  // front end: fork, clamps, lamp, bars
  both((s) => {
    b.pipe([[1500, 331, s * 92], [1310, 722, s * 92]], [25, 27], CHROME, 4, false, 16)
    b.pipe([[1330, 682, s * 92], [1152, 1052, s * 92]], [33, 34, 31], STONE, 8)
    b.box([46, 92, 20], [1484, 372, s * 92], RUBBER, 0.45)
    b.pipe([[1362, 640, s * 88], [1330, 690, s * 62], [1344, 664, s * 40]], 8, STEEL, 6)
    b.pipe([[1222, 940, s * 90], [1262, 962, s * 104]], 12, CHROME, 3)
    b.pipe([[1232, 930, s * 92], [1246, 926, s * 168]], 6, RUBBER, 3)
    b.turn([[0.1, 20], [14, 16], [20, 4], [20, -12], [12, -22], [0.1, -24]], [1252, 926, s * 184], "x", AMBER, 0, 16)
    b.pipe([[1126, 1062, s * 52], [1122, 1120, s * 56], [1118, 1154, s * 120], [1094, 1170, s * 240], [1030, 1152, s * 340], [946, 1112, s * 420]], 12.5, CHROME, 30)
    b.pipe([[1016, 1146, s * 352], [940, 1109, s * 426]], [19, 20, 19, 21], RUBBER, 8)
    b.box([44, 30, 52], [1046, 1156, s * 318], RUBBER, 0.35)
    b.pipe([[1066, 1150, s * 318], [1034, 1120, s * 380], [974, 1086, s * 436]], 5.5, CHROME, 8)
    b.pipe([[1052, 1168, s * 312], [1066, 1236, s * 326], [1056, 1290, s * 352]], 6, RUBBER, 8)
    b.turn([[0.1, -12], [30, -11], [50, -4], [54, 6], [50, 10], [0.1, 10]], [1052, 1330, s * 364], "x", CHROME, Math.PI, 28)
  })
  b.pipe([[1196, 962, -112], [1196, 962, 112]], 24, STONE, 2)
  b.pipe([[1150, 1050, -112], [1150, 1050, 112]], 22, CHROME, 2)
  b.turn([[0.1, -112], [40, -106], [72, -84], [92, -44], [99, 0], [103, 4], [104, 14], [97, 18]], [1318, 966, 0], "x", CHROME, 0, 40)
  b.turn([[97, 14], [70, 24], [36, 30], [0.1, 32]], [1318, 966, 0], "x", LENS, 0, 40)
  b.turn([[0.1, -26], [36, -24], [46, -8], [48, 8], [42, 12], [0.1, 11]], [1136, 1124, 20], "y", CHROME, 0.5, 28)
  b.turn([[0.1, -18], [22, -17], [29, 4], [26, 8], [0.1, 7]], [1146, 1112, -64], "y", CHROME, 0.5, 22)

  // oil cooler
  for (let i = 0; i < 11; i++) b.box([34, 7, 210], [1034 + i * 4.4, 486 + i * 20, 0], i % 10 ? RUBBER : STEEL, -0.2)
  b.box([22, 214, 196], [1056, 586, 0], RUBBER, -0.2)

  // engine: cases, covers, leaning cylinders with fins, head
  const cases: P2[] = [[420, 480], [520, 535], [700, 560], [900, 540], [952, 420], [900, 290], [700, 232], [500, 250], [410, 340]]
  b.panel(cases, 0, 146, STONE)
  both((s) => {
    const face = (p: P2[]): P2[] => p.map(([r, z]) => [r, s * z])
    b.turn(face([[150, 120], [150, 168], [140, 184], [112, 192], [78, 194], [74, 202], [60, 206], [0.1, 207]]), [606, 388, 0], "z", PAINT, 0, 48)
    b.turn(face([[78, 193], [78, 201], [66, 205], [62, 200]]), [606, 388, 0], "z", CHROME, 0, 40)
    b.turn(face([[66, 130], [64, 160], [50, 172], [0.1, 174]]), [836, 396, 0], "z", PAINT, 0, 32)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * Math.PI
      b.turn(face([[9, 184], [8, 194], [0.1, 195]]), [606 + 130 * Math.cos(a), 388 + 130 * Math.sin(a), 0], "z", CHROME, 0, 8)
    }
  })
  const lean = -0.215
  const up = (t: number): P2 => [802 + 50 * t, 548 + 236 * t]
  b.box([186, 250, 316], [...up(0.5), 0], RUBBER, lean)
  for (let i = 0; i < 10; i++) b.box([232, 9, 372], [...up((i + 0.5) / 10), 0], STONE, lean)
  b.body([[736, 838, 800, 30], [754, 862, 786, 160], [850, 862, 778, 180], [950, 846, 772, 160], [974, 820, 790, 30]], CHROME, 5)
  both((s) => {
    b.turn([[30, 166], [30, 188], [24, 194], [0.1, 195]].map(([r, z]): P2 => [r, s * z]), [858, 814, 0], "z", PAINT, 0, 20)
    // throttle body covers
    b.body([[566, 770, 716, 20], [580, 790, 704, 34], [650, 796, 698, 36], [716, 784, 708, 30], [734, 764, 724, 12]], CHROME, 3.4, 0, s * 128)
  })
  b.box([150, 84, 236], [650, 748, 0], CHROME, 0.04)

  // crash guard
  sided([[740, 846, 96], [704, 806, 176], [704, 704, 232], [796, 640, 244], [956, 650, 244], [1046, 702, 214], [1064, 800, 148], [1040, 850, 74]], 14, RUBBER, 60, 12)

  // exhausts: header, sweep under the engine, long silencer
  both((s) => {
    b.pipe([[940, 742, s * 78], [1006, 672, s * 92], [1052, 520, s * 112], [1018, 330, s * 148], [908, 190, s * 184], [740, 150, s * 200], [540, 158, s * 206], [330, 222, s * 210], [196, 268, s * 212]], [30, 27, 27, 27, 28, 28, 29, 31, 34], CHROME, 64, false, 16)
    b.pipe([[214, 264, s * 212], [150, 272, s * 212], [60, 274, s * 212], [-90, 276, s * 212], [-250, 277, s * 212], [-322, 276, s * 212]], [37, 52, 60, 62, 61, 52], CHROME, 30, false, 24)
    b.turn([[0.1, -4], [26, -4], [30, 2]], [-322, 276, s * 212], "x", RUBBER, 0, 20)
    b.pipe([[60, 274, s * 212], [56, 274, s * 212]], 65, STONE, 1, false, 24)
    b.pipe([[812, 262, s * 112], [822, 264, s * 200], [836, 266, s * 300]], [11, 13, 17], RUBBER, 6)
  })

  // tail: lamp, indicators, reflector, a blank plate; and the stand
  b.turn([[0.1, -40], [30, -34], [42, -14], [40, 10], [20, 26], [0.1, 28]], [-170, 742, 0], "x", RED, 0, 24)
  both((s) => {
    b.pipe([[-214, 650, s * 60], [-222, 640, s * 138]], 6, RUBBER, 3)
    b.turn([[0.1, 20], [14, 16], [20, 4], [20, -12], [12, -22], [0.1, -24]], [-224, 638, s * 154], "x", AMBER, 0, 16)
  })
  b.box([8, 120, 190], [-388, 438, 0], STEEL, 0.28)
  b.box([12, 30, 92], [-372, 520, 0], RED, 0.28)
  b.pipe([[640, 200, -118], [690, 110, -170], [780, 8, -236]], [13, 12, 11], RUBBER, 8)
  return b.geometry()
}
