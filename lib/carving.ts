// Line work after Hoysala and Chola stone: star plans, turned pillars, scroll friezes.
// Everything is drawn from a rule, so it can be redrawn at any size.

import { CHALK } from "@/lib/chalk"

type C = CanvasRenderingContext2D
const TAU = Math.PI * 2

/** Outline left by `squares` squares turned about one centre in equal steps. May be fractional while animating. */
export function starRadius(angle: number, squares: number, step: number) {
  let r = 0
  for (let i = 0; i < Math.ceil(squares); i++) {
    const turn = Math.min(i, squares - 1) * step
    const q = (((angle - turn) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)
    r = Math.max(r, Math.SQRT1_2 / Math.cos(Math.PI / 4 - q))
  }
  return r
}

export function star(c: C, x: number, y: number, size: number, squares: number, step: number, turn = 0) {
  c.beginPath()
  const n = 720
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU
    const r = starRadius(a, squares, step) * size
    c.lineTo(x + Math.cos(a + turn) * r, y + Math.sin(a + turn) * r)
  }
  c.closePath()
}

/** One open lotus petal, standing on (0,0) and pointing up. */
function petal(c: C, w: number, h: number) {
  c.beginPath()
  c.moveTo(-w * 0.34, 0)
  c.bezierCurveTo(-w * 0.72, -h * 0.5, -w * 0.3, -h * 0.82, 0, -h)
  c.bezierCurveTo(w * 0.3, -h * 0.82, w * 0.72, -h * 0.5, w * 0.34, 0)
}

export function lotus(c: C, x: number, y: number, r0: number, r1: number, petals: number) {
  for (let i = 0; i < petals; i++) {
    c.save()
    c.translate(x, y)
    c.rotate((i / petals) * TAU)
    c.translate(0, -r0)
    petal(c, ((TAU * (r0 + r1)) / 2 / petals) * 0.86, r1 - r0)
    c.stroke()
    c.restore()
  }
}

/** A spiral that winds in, like a charged particle losing energy in a magnetic field. */
export function curl(c: C, x: number, y: number, r: number, from: number, turns: number, hand: 1 | -1) {
  c.beginPath()
  const n = Math.round(turns * 40)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = from + hand * t * turns * TAU
    const q = r * Math.pow(1 - t, 0.85) + r * 0.1
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  c.stroke()
}

/** The creeper that runs along a Hoysala basement: one wave, a curl in every bend, a leaf at every turn. */
export function creeper(c: C, x0: number, x1: number, y: number, h: number) {
  const count = Math.max(2, Math.round((x1 - x0) / (h * 1.55)))
  const w = (x1 - x0) / count
  const r = h * 0.3
  for (let i = 0; i < count; i++) {
    const x = x0 + (i + 0.5) * w
    const up = i % 2 ? 1 : -1
    // stem
    c.lineWidth = h * 0.058
    c.beginPath()
    c.moveTo(x - w / 2, y)
    c.bezierCurveTo(x - w * 0.42, y + up * h * 0.52, x + w * 0.42, y + up * h * 0.52, x + w / 2, y)
    c.stroke()
    curl(c, x + w * 0.04, y - up * h * 0.04, r, up > 0 ? 2.5 : -2.5, 1.65, up > 0 ? 1 : -1)
    c.beginPath()
    c.arc(x + w * 0.04, y - up * h * 0.04, h * 0.05, 0, TAU)
    c.fill()
    // leaves, folding back into the corners the wave leaves empty
    c.lineWidth = h * 0.045
    for (const e of [-1, 1]) {
      const lx = x + e * w * 0.36
      c.beginPath()
      c.moveTo(lx, y + up * h * 0.16)
      c.quadraticCurveTo(lx + e * w * 0.02, y - up * h * 0.3, x + e * w * 0.16, y - up * h * 0.43)
      c.quadraticCurveTo(lx + e * w * 0.12, y - up * h * 0.46, lx + e * w * 0.07, y - up * h * 0.12)
      c.stroke()
    }
  }
}

export function beads(c: C, x0: number, x1: number, y: number, gap: number, r: number) {
  const n = Math.round((x1 - x0) / gap)
  for (let i = 0; i <= n; i++) {
    c.beginPath()
    c.arc(x0 + ((x1 - x0) * i) / n, y, i % 4 ? r : r * 1.55, 0, TAU)
    c.fill()
  }
}

export function petals(c: C, x0: number, x1: number, y: number, h: number) {
  const n = Math.round((x1 - x0) / (h * 0.95))
  const w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    c.save()
    c.translate(x0 + (i + 0.5) * w, y)
    c.scale(1, -1)
    petal(c, w * 0.92, h)
    c.stroke()
    c.beginPath()
    c.moveTo(0, -h * 0.18)
    c.lineTo(0, -h * 0.6)
    c.stroke()
    c.restore()
  }
}

// Half-width at each height for a pillar turned on a lathe, top to bottom, in units of its height / 100.
const PILLAR: [number, number][] = [
  [9, 16], [11, 17], [13, 16.5], [14, 11], [16, 9.5], [18, 11], [19.5, 15.5], [22, 17.5], [24.5, 15.5], [26, 10.5],
  [27.5, 8.6], [30, 8.2], [31, 10], [32.2, 10], [33, 8.4], [36, 9], [41, 11.4], [45, 13.6], [47.5, 14.2], [49, 12.4],
  [50, 9.8], [51.2, 11.8], [52.4, 11.8], [53.5, 9.6], [55, 11.4], [56.4, 11.4], [57.5, 9.4], [61, 10], [67, 12.6],
  [70, 13.4], [71.5, 11.6], [73, 11.2], [74, 13.4], [76, 13.4], [77, 11.5],
]

/** Elevation of a lathe-turned soapstone pillar, turned about its axis by `turn` radians. */
export function pillar(c: C, x: number, top: number, h: number, turn = 0) {
  const u = h / 100
  const Y = (v: number) => top + v * u
  // smooth the turned profile
  const at = (v: number) => {
    let i = 1
    while (i < PILLAR.length - 1 && PILLAR[i][0] < v) i++
    const [a, ra] = PILLAR[i - 1]
    const [b, rb] = PILLAR[i]
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
    return (ra + (rb - ra) * t * t * (3 - 2 * t)) * u
  }
  const v0 = PILLAR[0][0]
  const v1 = PILLAR[PILLAR.length - 1][0]
  // tone: light from the left, drawn with the side of the stick
  const g = c.createLinearGradient(x - 16 * u, 0, x + 16 * u, 0)
  g.addColorStop(0, "#eef2f726")
  g.addColorStop(0.26, "#eef2f7a0")
  g.addColorStop(0.55, "#6d93c940")
  g.addColorStop(1, "#6d93c908")
  c.beginPath()
  for (let v = v0; v <= v1; v += 0.25) c.lineTo(x - at(v), Y(v))
  for (let v = v1; v >= v0; v -= 0.25) c.lineTo(x + at(v), Y(v))
  c.closePath()
  c.fillStyle = g
  c.fill()
  c.strokeStyle = CHALK.white
  c.lineWidth = Math.max(1.5, u * 0.42)
  c.stroke()
  // the tool marks: every ring is a circle seen nearly from the side
  c.lineWidth = Math.max(1, u * 0.24)
  for (const [v] of PILLAR.slice(1, -1)) {
    const r = at(v)
    c.globalAlpha = 0.72
    c.beginPath()
    c.ellipse(x, Y(v), r, r * 0.1, 0, 0.06, Math.PI - 0.06)
    c.stroke()
  }
  c.globalAlpha = 1
  // beadwork on the widest swell
  c.fillStyle = CHALK.white
  for (const v of [22, 47.4, 70]) {
    const r = at(v)
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU + turn
      if (Math.cos(a) < 0.12) continue
      c.beginPath()
      c.arc(x + Math.sin(a) * r, Y(v) + Math.cos(a) * r * 0.1 - u * 0.9, u * 0.42 * Math.cos(a) + 0.35, 0, TAU)
      c.fill()
    }
  }
  // capital and base stay square: draw the one or two faces turned towards us
  const faces = [0, 1, 2, 3].map((i) => turn + (i * Math.PI) / 2).filter((a) => Math.cos(a) > 0.02)
  const corner = (a: number, w: number) => x + w * u * Math.SQRT2 * Math.sin(a)
  const slab = (v: number, t: number, w: number, tone = 0.18) => {
    c.lineWidth = Math.max(1.5, u * 0.42)
    for (const a of faces) {
      const l = corner(a - Math.PI / 4, w)
      const r = corner(a + Math.PI / 4, w)
      c.globalAlpha = tone * Math.max(0.25, Math.cos(a + 0.5) * 1.14)
      c.fillRect(l, Y(v), r - l, t * u)
      c.globalAlpha = 1
      c.strokeRect(l, Y(v), r - l, t * u)
    }
  }
  slab(0, 3.6, 25)
  for (let i = 0; i < 4; i++) {
    const a = turn + Math.PI / 4 + (i * Math.PI) / 2
    if (Math.cos(a) < -0.02) continue
    c.beginPath()
    c.moveTo(corner(a, 24), Y(3.6))
    c.bezierCurveTo(corner(a, 24), Y(8.4), corner(a, 17), Y(6), corner(a, 15.5), Y(9))
    c.stroke()
    // the scroll shows in profile, and closes up as its corner comes to the front
    const side = Math.sin(a)
    if (Math.abs(side) > 0.35) curl(c, corner(a, 20.3), Y(5.6), 1.35 * u * Math.min(1, Math.abs(side) * 1.42), side > 0 ? 0 : Math.PI, 1.2, side > 0 ? 1 : -1)
  }
  slab(77, 15, 13.5)
  slab(92, 3.4, 16.5)
  slab(95.4, 4.6, 20)
  for (const a of faces) {
    c.save()
    c.translate(x + 13.5 * u * Math.sin(a), Y(84.5))
    c.scale(Math.cos(a), 1)
    c.lineWidth = Math.max(1, u * 0.28)
    lotus(c, 0, 0, 1.6 * u, 5.6 * u, 8)
    c.beginPath()
    c.arc(0, 0, 6.5 * u, 0, TAU)
    c.stroke()
    c.beginPath()
    c.arc(0, 0, 0.9 * u, 0, TAU)
    c.fill()
    c.restore()
  }
}

/** A one-row kolam: two lines woven around a row of dots, closed at the ends. */
export function kolam(c: C, x0: number, y: number, step: number, dots: number) {
  const a = step * 0.4
  const end = dots * step
  const at = (t: number) => a * Math.sin((Math.PI * t) / step)
  for (const side of [1, -1]) {
    c.beginPath()
    for (let t = 0; t <= end; t += step / 24) c.lineTo(x0 + t, y + side * at(t))
    c.stroke()
  }
  // the tails that close the loop
  for (const e of [-1, 1]) {
    const x = e < 0 ? x0 : x0 + end
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x + e * step * 0.34, y - step * 0.42, x + e * step * 0.5, y - step * 0.12, x + e * step * 0.5, y)
    c.bezierCurveTo(x + e * step * 0.5, y + step * 0.12, x + e * step * 0.34, y + step * 0.42, x, y)
    c.stroke()
  }
  for (let i = 0; i < dots; i++) {
    c.beginPath()
    c.arc(x0 + (i + 0.5) * step, y, step * 0.062, 0, TAU)
    c.fill()
  }
}
