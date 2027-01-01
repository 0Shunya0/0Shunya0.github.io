// Exact quantum dynamics, small enough to run live in the browser.
// No pre-recorded data: every frame on the board comes from these state vectors.

/**
 * Lattice Schwinger model (1+1D QED, one staggered flavor), gauge field
 * eliminated with Gauss's law, open boundaries:
 *
 *   H = w Σ (σ⁺ₙσ⁻ₙ₊₁ + h.c.) + (m/2) Σ (-1)ⁿ σᶻₙ + J Σ Lₙ²
 *   Lₙ = Σ_{l≤n} qₗ ,   qₗ = (σᶻₗ + (-1)ˡ) / 2
 *
 * evolved in the zero-charge sector with a second-order Trotter step
 * (exactly unitary; each hop is a 2x2 rotation).
 */
export class Schwinger {
  readonly N: number
  readonly dim: number
  private states: Uint32Array
  private pairs: Uint32Array[] = []
  private L: Int8Array // dim x (N-1)
  private q: Int8Array // dim x N
  private diag: Float64Array
  private mass = 0
  private J = 0
  private re: Float64Array
  private im: Float64Array
  private index: Map<number, number>
  time = 0

  /** Pass an existing instance to reuse its basis tables. */
  constructor(N: number, share?: Schwinger) {
    this.N = N
    if (share && share.N === N) {
      this.dim = share.dim
      this.states = share.states
      this.index = share.index
      this.L = share.L
      this.q = share.q
      this.pairs = share.pairs
      this.diag = new Float64Array(this.dim)
      this.re = new Float64Array(this.dim)
      this.im = new Float64Array(this.dim)
      return
    }
    const list: number[] = []
    const half = N / 2
    for (let s = 0; s < 1 << N; s++) {
      let c = 0
      for (let b = s; b; b &= b - 1) c++
      if (c === half) list.push(s)
    }
    this.states = Uint32Array.from(list)
    this.dim = list.length
    this.index = new Map(list.map((s, i) => [s, i]))
    this.L = new Int8Array(this.dim * (N - 1))
    this.q = new Int8Array(this.dim * N)
    this.diag = new Float64Array(this.dim)
    this.re = new Float64Array(this.dim)
    this.im = new Float64Array(this.dim)
    for (let i = 0; i < this.dim; i++) {
      let run = 0
      for (let n = 0; n < N; n++) {
        const up = (this.states[i] >> n) & 1
        const stag = n % 2 === 0 ? -1 : 1 // (-1)^(n+1 as 1-based site)
        const q = ((up ? 1 : -1) + stag) / 2
        this.q[i * N + n] = q
        run += q
        if (n < N - 1) this.L[i * (N - 1) + n] = run
      }
    }
    for (let n = 0; n < N - 1; n++) {
      const p: number[] = []
      for (let i = 0; i < this.dim; i++) {
        const s = this.states[i]
        if ((s >> n) & 1 && !((s >> (n + 1)) & 1)) {
          p.push(i, this.index.get(s ^ (3 << n))!)
        }
      }
      this.pairs.push(Uint32Array.from(p))
    }
  }

  setParams(mass: number, J: number) {
    this.mass = mass
    this.J = J
    const { N, dim } = this
    for (let i = 0; i < dim; i++) {
      let e = 0
      for (let n = 0; n < N; n++) {
        const up = (this.states[i] >> n) & 1 ? 1 : -1
        e += (mass / 2) * (n % 2 === 0 ? -1 : 1) * up
      }
      for (let n = 0; n < N - 1; n++) {
        const l = this.L[i * (N - 1) + n]
        e += J * l * l
      }
      this.diag[i] = e
    }
  }

  /** Bare vacuum, or a charge pair at sites a < b joined by a flux string. */
  reset(a?: number, b?: number) {
    let s = 0
    for (let n = 0; n < this.N; n += 2) s |= 1 << n
    if (a !== undefined && b !== undefined) s ^= (1 << a) | (1 << b)
    this.re.fill(0)
    this.im.fill(0)
    this.re[this.index.get(s)!] = 1
    this.time = 0
  }

  private phase(dt: number) {
    const { re, im, diag, dim } = this
    for (let i = 0; i < dim; i++) {
      const c = Math.cos(diag[i] * dt)
      const s = Math.sin(diag[i] * dt)
      const r = re[i]
      re[i] = r * c + im[i] * s
      im[i] = im[i] * c - r * s
    }
  }

  private hop(n: number, dt: number) {
    const { re, im } = this
    const p = this.pairs[n]
    const c = Math.cos(dt)
    const s = Math.sin(dt)
    for (let k = 0; k < p.length; k += 2) {
      const i = p[k]
      const j = p[k + 1]
      const ri = re[i], ii = im[i], rj = re[j], ij = im[j]
      re[i] = c * ri + s * ij
      im[i] = c * ii - s * rj
      re[j] = c * rj + s * ii
      im[j] = c * ij - s * ri
    }
  }

  /** One step, w = 1. */
  step(dt: number) {
    const B = this.N - 1
    this.phase(dt / 2)
    for (let n = 0; n < B; n += 2) this.hop(n, dt / 2)
    for (let n = 1; n < B; n += 2) this.hop(n, dt)
    for (let n = 0; n < B; n += 2) this.hop(n, dt / 2)
    this.phase(dt / 2)
    this.time += dt
  }

  /** ⟨Lₙ⟩ on every link and ⟨qₙ⟩ on every site. */
  measure(field: Float64Array, charge: Float64Array) {
    const { N, dim, re, im } = this
    field.fill(0)
    charge.fill(0)
    for (let i = 0; i < dim; i++) {
      const p = re[i] * re[i] + im[i] * im[i]
      if (p < 1e-14) continue
      for (let n = 0; n < N - 1; n++) field[n] += p * this.L[i * (N - 1) + n]
      for (let n = 0; n < N; n++) charge[n] += p * this.q[i * N + n]
    }
  }

  norm() {
    let s = 0
    for (let i = 0; i < this.dim; i++) s += this.re[i] ** 2 + this.im[i] ** 2
    return s
  }
}

/**
 * Disordered kicked Ising ring with imperfect π pulses:
 *   U = exp(-i Σ J_j ZⱼZⱼ₊₁ - i Σ h_j Zⱼ) · exp(-i (π/2)(1-ε) Σ Xⱼ)
 * Returns (-1)ᵗ × the autocorrelation ⟨Zⱼ(t)⟩Zⱼ(0), averaged over sites and
 * disorder. It stays near 1 while period-doubled order survives.
 */
export function kickedIsing(N: number, J: number, eps: number, periods: number, samples = 4, seed = 7) {
  const dim = 1 << N
  const out = new Float64Array(periods + 1)
  let st = seed >>> 0
  const rnd = () => {
    st = (st + 0x6d2b79f5) >>> 0
    let t = Math.imul(st ^ (st >>> 15), 1 | st)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const th = (Math.PI / 2) * (1 - eps)
  const c = Math.cos(th)
  const s = Math.sin(th)
  const re = new Float64Array(dim)
  const im = new Float64Array(dim)
  const cp = new Float64Array(dim)
  const sp = new Float64Array(dim)
  for (let r = 0; r < samples; r++) {
    const Jj = Array.from({ length: N }, () => J * (0.75 + 0.5 * rnd()))
    const hj = Array.from({ length: N }, () => 0.6 * rnd() - 0.3)
    const init = Math.floor(rnd() * dim)
    for (let b = 0; b < dim; b++) {
      let e = 0
      for (let j = 0; j < N; j++) {
        const zj = (b >> j) & 1 ? -1 : 1
        const zk = (b >> ((j + 1) % N)) & 1 ? -1 : 1
        e += Jj[j] * zj * zk + hj[j] * zj
      }
      cp[b] = Math.cos(e)
      sp[b] = Math.sin(e)
    }
    re.fill(0)
    im.fill(0)
    re[init] = 1
    out[0] += 1
    for (let t = 1; t <= periods; t++) {
      for (let j = 0; j < N; j++) {
        const bit = 1 << j
        for (let b = 0; b < dim; b++) {
          if (b & bit) continue
          const d = b | bit
          const ra = re[b], ia = im[b], rb = re[d], ib = im[d]
          re[b] = c * ra + s * ib
          im[b] = c * ia - s * rb
          re[d] = c * rb + s * ia
          im[d] = c * ib - s * ra
        }
      }
      let corr = 0
      for (let b = 0; b < dim; b++) {
        const x = re[b]
        re[b] = x * cp[b] + im[b] * sp[b]
        im[b] = im[b] * cp[b] - x * sp[b]
        const p = re[b] * re[b] + im[b] * im[b]
        let same = N
        for (let v = b ^ init; v; v &= v - 1) same -= 2
        corr += p * (same / N)
      }
      out[t] += (t % 2 ? -1 : 1) * corr
    }
  }
  for (let t = 0; t <= periods; t++) out[t] /= samples
  return out
}
