import { Schwinger } from "./physics"

export const SITES = 18
export const START = 5 // particle, charge +1
export const END = 12 // antiparticle, charge -1
export const ROWS = 110 // stored times; the run lasts ROWS * 0.1 in units of 1/w
const J = 0.3
const DT = 0.05
const STEPS_PER_ROW = 2

/** One string-breaking run. Field and charge have the bare vacuum's own evolution subtracted. */
export class StringRun {
  readonly field = new Float64Array(SITES - 1)
  readonly charge = new Float64Array(SITES)
  row = 0
  private string = new Schwinger(SITES)
  private vacuum = new Schwinger(SITES, this.string)
  private f0 = new Float64Array(SITES - 1)
  private q0 = new Float64Array(SITES)

  restart(mass: number) {
    this.string.setParams(mass, J)
    this.vacuum.setParams(mass, J)
    this.string.reset(START, END)
    this.vacuum.reset()
    this.row = 0
  }

  get done() {
    return this.row >= ROWS
  }

  /** Compute the next stored time and return its row number. */
  next() {
    if (this.row > 0)
      for (let i = 0; i < STEPS_PER_ROW; i++) {
        this.string.step(DT)
        this.vacuum.step(DT)
      }
    this.string.measure(this.field, this.charge)
    this.vacuum.measure(this.f0, this.q0)
    for (let n = 0; n < SITES - 1; n++) this.field[n] -= this.f0[n]
    for (let n = 0; n < SITES; n++) this.charge[n] -= this.q0[n]
    return this.row++
  }
}
