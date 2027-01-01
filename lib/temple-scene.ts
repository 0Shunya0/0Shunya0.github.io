// A Hoysala shrine raised from its star plan, drawn in the same chalk as the Nataraja.
// Every course of stone is the plan again at another size, so changing the plan
// changes the whole tower. A simplified shrine, after the one at Somanathapura.

import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three"
import { noiseTile } from "@/lib/chalk"
import { CHALK_FRAG, plain } from "@/lib/nataraja-scene"

const SURFACE_VERT = `
attribute float kind;
varying vec3 vN; varying float vD; varying float vK;
void main(){
  vec4 e = modelViewMatrix*vec4(position,1.);
  vN = normalMatrix*normal; vD = -e.z; vK = kind;
  gl_Position = projectionMatrix*e;
}`
const SURFACE_FRAG = `
precision highp float;
varying vec3 vN; varying float vD; varying float vK;
void main(){
  vec3 n = normalize(vN);
  if(n.z < 0.) n = -n;
  gl_FragColor = vec4(n.xy, vD, vK);
}`

type P2 = [number, number]
type P3 = [number, number, number]
const TAU = Math.PI * 2

/** Corners of the star left by `n` squares turned about one centre. `n` may be fractional while one swings out. */
function plan(n: number): P2[] {
  const step = Math.PI / 2 / n
  const tips: number[] = []
  for (let q = 0; q < 4; q++) for (let i = 0; i < Math.ceil(n - 1e-6); i++) tips.push((q * Math.PI) / 2 + Math.min(i, n - 1) * step)
  const out: P2[] = []
  tips.forEach((a, i) => {
    const next = i + 1 < tips.length ? tips[i + 1] : tips[0] + TAU
    const gap = next - a
    const r = Math.SQRT1_2 / Math.cos(Math.PI / 4 - gap / 2)
    out.push([Math.cos(a), Math.sin(a)], [Math.cos(a + gap / 2) * r, Math.sin(a + gap / 2) * r])
  })
  return out
}

const round = (n: number): P2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU), Math.sin((i / n) * TAU)])

// [height, size] going up. Each run is closed by the one above it.
const PLATFORM: P2[] = [
  [0, 1.3], [0.05, 1.3], [0.05, 1.25], [0.1, 1.25], [0.13, 1.29], [0.17, 1.29], [0.17, 0],
]
const PLINTH: P2[] = []
for (let i = 0; i < 5; i++) {
  const y = 0.17 + i * 0.064
  PLINTH.push([y, 0.95 - i * 0.008], [y + 0.046, 0.95 - i * 0.008], [y + 0.046, 0.91 - i * 0.008], [y + 0.064, 0.91 - i * 0.008])
}
const WALL: P2[] = [
  [0.49, 0.82], [0.98, 0.82], [0.99, 0.88], [1.03, 0.88], [1.04, 0.84], [1.13, 0.84],
  // the deep eave, curving down and out
  [1.13, 0.9], [1.1, 1.0], [1.08, 1.05], [1.105, 1.055], [1.16, 0.98], [1.2, 0.87], [1.22, 0.8],
]
const TIERS = [
  { y: 1.22, h: 0.25, r: 0.79 },
  { y: 1.47, h: 0.225, r: 0.675 },
  { y: 1.695, h: 0.2, r: 0.555 },
  { y: 1.895, h: 0.175, r: 0.435 },
]
const DOME: P2[] = [
  [2.07, 0.26], [2.12, 0.25], [2.13, 0.33], [2.16, 0.39], [2.205, 0.4], [2.26, 0.36], [2.32, 0.27], [2.36, 0.17], [2.375, 0.11],
]
const FINIAL: P2[] = [
  [2.37, 0.1], [2.39, 0.12], [2.41, 0.07], [2.43, 0.05], [2.45, 0.085], [2.49, 0.115], [2.53, 0.1], [2.56, 0.045],
  [2.575, 0.06], [2.59, 0.04], [2.63, 0.022], [2.69, 0],
]

export function shrine(n: number) {
  const pos: number[] = []
  const nor: number[] = []
  const kinds: number[] = []
  const tri = (a: P3, b: P3, c: P3, kind: number) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const l = Math.hypot(m[0], m[1], m[2])
    if (l < 1e-9) return
    for (const p of [a, b, c]) {
      pos.push(...p)
      nor.push(m[0] / l, m[1] / l, m[2] / l)
      kinds.push(kind)
    }
  }
  const quad = (a: P3, b: P3, c: P3, d: P3, kind: number) => {
    tri(a, b, c, kind)
    tri(a, c, d, kind)
  }
  /** Carry an outline up through a run of [height, size]. */
  const raise = (line: P2[], run: P2[], kind = 1, x = 0, z = 0) => {
    for (let i = 0; i + 1 < run.length; i++) {
      const [y0, r0] = run[i]
      const [y1, r1] = run[i + 1]
      for (let k = 0; k < line.length; k++) {
        const p = line[k]
        const q = line[(k + 1) % line.length]
        quad(
          [x + p[0] * r0, y0, z + p[1] * r0],
          [x + p[0] * r1, y1, z + p[1] * r1],
          [x + q[0] * r1, y1, z + q[1] * r1],
          [x + q[0] * r0, y0, z + q[1] * r0],
          kind,
        )
      }
    }
  }
  const star = plan(n)
  raise(star, PLATFORM, 2)
  raise(star, PLINTH)
  raise(star, WALL)

  // a raised panel with a stepped head on every face of the wall, and a pier at every point
  const pier = round(6)
  for (let k = 0; k < star.length; k++) {
    const a = star[k]
    const b = star[(k + 1) % star.length]
    const wide = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.82
    if (wide < 0.07) continue
    const ox = b[1] - a[1]
    const oz = -(b[0] - a[0])
    const ol = Math.hypot(ox, oz)
    const at = (t: number, y: number, out: number): P3 => [
      (a[0] + (b[0] - a[0]) * t) * 0.82 + (ox / ol) * out,
      y,
      (a[1] + (b[1] - a[1]) * t) * 0.82 + (oz / ol) * out,
    ]
    const count = Math.max(1, Math.round(wide / 0.24))
    for (let j = 0; j < count; j++) {
      const t0 = (j + 0.24) / count
      const t1 = (j + 0.76) / count
      const mid = (t0 + t1) / 2
      const half = (t1 - t0) / 2
      for (const [y0, y1, w, out] of [[0.53, 0.56, 1, 0.045], [0.56, 0.76, 0.62, 0.03], [0.77, 0.8, 1.1, 0.045], [0.81, 0.85, 0.78, 0.036], [0.86, 0.9, 0.46, 0.03], [0.9, 0.94, 0.18, 0.024]]) {
        const l = mid - half * w
        const r = mid + half * w
        quad(at(l, y0, out), at(l, y1, out), at(r, y1, out), at(r, y0, out), 1)
        quad(at(l, y1, out), at(l, y1, 0), at(r, y1, 0), at(r, y1, out), 1)
        quad(at(l, y0, 0), at(l, y1, 0), at(l, y1, out), at(l, y0, out), 1)
        quad(at(r, y0, out), at(r, y1, out), at(r, y1, 0), at(r, y0, 0), 1)
      }
    }
  }
  const tips = star.filter((_, i) => i % 2 === 0)
  for (const t of tips)
    raise(pier, [[0.49, 0.036], [0.54, 0.036], [0.55, 0.026], [0.86, 0.022], [0.88, 0.034], [0.91, 0.034], [0.94, 0.026], [0.98, 0.04]], 1, t[0] * 0.81, t[1] * 0.81)

  // the tower: each storey is the plan again, smaller, with a little shrine standing on every point
  const bud = round(6)
  for (const { y, h, r } of TIERS) {
    raise(star, [
      [y, r], [y + h * 0.3, r * 0.985], [y + h * 0.3, r * 1.045], [y + h * 0.4, r * 1.06], [y + h * 0.5, r * 1.0],
      [y + h * 0.54, r * 0.92], [y + h * 0.78, r * 0.91], [y + h * 0.8, r * 0.965], [y + h * 0.9, r * 0.955], [y + h, r * 0.86],
    ])
    const s = h * (0.5 + 0.9 / (n + 1))
    for (const t of tips)
      raise(bud, [
        [y + h * 0.48, s * 0.2], [y + h * 0.62, s * 0.19], [y + h * 0.64, s * 0.27], [y + h * 0.76, s * 0.25], [y + h * 0.9, s * 0.13],
        [y + h * 0.96, s * 0.05], [y + h * 1.08, 0],
      ], 1, t[0] * r * 0.94, t[1] * r * 0.94)
  }
  raise(star, [[2.07, 0.375], [2.07, 0.24]])
  raise(star, DOME)
  raise(round(20), FINIAL, 3)

  const g = new BufferGeometry()
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3))
  g.setAttribute("kind", new BufferAttribute(new Float32Array(kinds), 1))
  return g
}

const HIGH = 1.5 // straight down on the plan
const LOW = 0.2 // from the ground

export class TempleScene {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(22, 1, 1, 30)
  private board = new Scene()
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private surf = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter })
  private mesh: Mesh
  private u = {
    uSurf: { value: this.surf.texture },
    uNoise: { value: null as DataTexture | null },
    uSize: { value: new Vector2(1, 1) },
    uOrigin: { value: new Vector2(0, 0) },
    uDpr: { value: 1 },
    uReveal: { value: 0 },
    uPx: { value: 0 },
    uGlow: { value: 0 },
  }
  private raf = 0
  private last = 0
  private seen = false
  private born = 0
  private n: number
  private goal: number
  private tilt = HIGH
  private aim = HIGH
  private yaw = 0.2
  private speed = 0
  private held = false
  private clean: (() => void)[] = []

  constructor(
    private canvas: HTMLCanvasElement,
    squares: number,
    private still: boolean,
    private onTilt: (up: boolean) => void,
  ) {
    this.n = this.goal = squares
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false })
    this.mesh = new Mesh(shrine(squares), new ShaderMaterial({ vertexShader: SURFACE_VERT, fragmentShader: SURFACE_FRAG, side: DoubleSide }))
    this.mesh.frustumCulled = false
    this.scene.add(this.mesh)
    const noise = new DataTexture(noiseTile(), 256, 256)
    noise.wrapS = noise.wrapT = RepeatWrapping
    noise.minFilter = noise.magFilter = LinearFilter
    noise.needsUpdate = true
    this.u.uNoise.value = noise
    const sheet = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({ vertexShader: plain, fragmentShader: CHALK_FRAG, uniforms: this.u, transparent: true, premultipliedAlpha: true, depthTest: false }),
    )
    sheet.frustumCulled = false
    this.board.add(sheet)
    if (still) {
      this.u.uReveal.value = 1
      this.tilt = this.aim = LOW
    }

    const down = (e: PointerEvent) => {
      this.held = true
      this.speed = 0
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!this.held) return
      this.speed = e.movementX * 0.007
      this.yaw += this.speed
      if (e.pointerType === "mouse") {
        this.tilt = Math.max(0.06, Math.min(HIGH, this.tilt + e.movementY * 0.006))
        this.aim = this.tilt
        this.onTilt(this.tilt < 0.85)
      }
      this.wake()
    }
    const up = () => {
      this.held = false
      this.wake()
    }
    const key = (e: KeyboardEvent) => {
      const d = { ArrowLeft: -0.15, ArrowRight: 0.15 }[e.key]
      if (!d) return
      e.preventDefault()
      this.yaw += d
      this.wake()
    }
    canvas.addEventListener("pointerdown", down)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerup", up)
    canvas.addEventListener("pointercancel", up)
    canvas.addEventListener("keydown", key)
    const ro = new ResizeObserver(() => this.resize())
    ro.observe(canvas)
    const io = new IntersectionObserver(
      ([e]) => {
        this.seen = e.isIntersecting
        this.wake()
      },
      { threshold: 0.35 },
    )
    io.observe(canvas)
    this.clean.push(
      () => ro.disconnect(),
      () => io.disconnect(),
      () => {
        canvas.removeEventListener("pointerdown", down)
        canvas.removeEventListener("pointermove", move)
        canvas.removeEventListener("pointerup", up)
        canvas.removeEventListener("pointercancel", up)
        canvas.removeEventListener("keydown", key)
      },
    )
    this.resize()
  }

  setSquares(n: number) {
    this.goal = n
    if (this.still) this.n = n + 1e-9
    this.wake()
  }

  /** Stand on the ground and look at the tower, or look straight down on the plan. */
  stand(up: boolean) {
    this.aim = up ? LOW : HIGH
    this.born = 99
    if (this.still) this.tilt = this.aim
    this.wake()
  }

  private resize() {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    this.surf.setSize(this.canvas.width, this.canvas.height)
    this.u.uSize.value.set(this.canvas.width, this.canvas.height)
    this.u.uDpr.value = dpr
    const box = this.canvas.getBoundingClientRect()
    this.u.uOrigin.value.set(box.left, box.top + window.scrollY)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.wake()
  }

  private frame = (t: number) => {
    this.raf = 0
    if (!this.seen) return
    const dt = Math.min(0.05, (t - this.last) / 1000)
    this.last = t
    let moving = this.held
    if (!this.still) {
      // first the plan is drawn, then it stands up
      this.born += dt
      if (this.born < 90) {
        moving = true
        if (this.born > 1.9) {
          this.born = 99
          this.aim = LOW
          this.onTilt(true)
        }
      }
      if (this.u.uReveal.value < 1) {
        this.u.uReveal.value = Math.min(1, this.u.uReveal.value + dt / 1.5)
        moving = true
      }
      if (!this.held) {
        this.yaw += this.speed
        this.speed *= Math.exp(-dt * 3)
        if (Math.abs(this.speed) > 0.0004) moving = true
      }
      const lean = this.aim - this.tilt
      if (Math.abs(lean) > 0.002) {
        const d = lean * (1 - Math.exp(-dt * 2.2))
        this.tilt += d
        this.yaw -= d * 0.55
        moving = true
      }
    }
    if (this.n !== this.goal) {
      this.n += (this.goal - this.n) * (1 - Math.exp(-dt * 6))
      if (Math.abs(this.goal - this.n) < 0.006 || this.still) this.n = this.goal
      this.mesh.geometry.dispose()
      this.mesh.geometry = shrine(this.n)
      moving = true
    }
    // frame the plan from above and the whole tower from the side
    const tan = Math.tan((this.camera.fov * Math.PI) / 360)
    const s = Math.sin(this.tilt)
    const k = Math.cos(this.tilt)
    const tall = 1.36 * k + 1.36 * s
    const far = Math.max(tall / tan, 1.36 / (tan * this.camera.aspect)) + 1.3 * s + 0.9 * k
    const mid = 1.33 * k
    this.camera.position.set(Math.sin(this.yaw) * k * far, mid + s * far, Math.cos(this.yaw) * k * far)
    this.camera.up.set(-Math.sin(this.yaw) * s, k, -Math.cos(this.yaw) * s)
    this.camera.lookAt(0, mid, 0)
    this.u.uPx.value = (2 * tan * far) / this.canvas.height
    const r = this.renderer
    r.setClearColor(0, 0)
    r.setRenderTarget(this.surf)
    r.render(this.scene, this.camera)
    r.setRenderTarget(null)
    r.render(this.board, this.flat)
    if (moving) this.wake()
  }

  private wake() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    for (const f of this.clean) f()
    this.mesh.geometry.dispose()
    this.surf.dispose()
    this.renderer.dispose()
  }
}
