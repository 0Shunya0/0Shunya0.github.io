// Regenerates lib/string-data.json, the numbers plotted on /notes/string-breaking.
//   node --experimental-strip-types scripts/string-data.mts
import { writeFileSync } from "node:fs"
import { Schwinger } from "../lib/physics.ts"

const J = 0.3
const round = (x: number) => Math.round(x * 1e5) / 1e5

/** Mean field on the links between the charges, vacuum subtracted, every `every` steps. */
function stringField(N: number, a: number, b: number, m: number, T: number, dt: number, every: number) {
  const s = new Schwinger(N)
  const v = new Schwinger(N, s)
  for (const x of [s, v]) x.setParams(m, J)
  s.reset(a, b)
  v.reset()
  const f = new Float64Array(N - 1), q = new Float64Array(N)
  const f0 = new Float64Array(N - 1), q0 = new Float64Array(N)
  const out: number[] = []
  const steps = Math.round(T / dt)
  for (let k = 0; k <= steps; k++) {
    if (k % every === 0) {
      s.measure(f, q)
      v.measure(f0, q0)
      let sum = 0
      for (let n = a; n < b; n++) sum += f[n] - f0[n]
      out.push(round(sum / (b - a)))
    }
    s.step(dt)
    v.step(dt)
  }
  return out
}

/** Raw field and charge at whole times for the N = 8 cross-check. */
function raw(dt: number) {
  const N = 8
  const s = new Schwinger(N)
  s.setParams(0.5, J)
  s.reset(1, 6)
  const f = new Float64Array(N - 1), q = new Float64Array(N)
  const rows: number[][] = []
  const per = Math.round(1 / dt)
  for (let k = 0; k <= 10 * per; k++) {
    if (k % per === 0) {
      s.measure(f, q)
      rows.push([...f, ...q])
    }
    s.step(dt)
  }
  return rows
}

const masses = [0, 0.5, 1, 2, 4]
const dts = [0.2, 0.1, 0.05, 0.025, 0.0125]
writeFileSync(process.argv[2] ?? "string-raw.json", JSON.stringify({
  J, masses, dt: 0.1,
  field: masses.map((m) => stringField(18, 5, 12, m, 11, 0.05, 2)),
  size14: stringField(14, 3, 10, 0.5, 11, 0.05, 2),
  size16: stringField(16, 3, 10, 0.5, 11, 0.05, 2),
  dts, raw: dts.map(raw),
}))
