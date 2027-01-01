// Rudra, standing on the slate: the model from lib/bike-model.ts in the same chalk as the Nataraja.

import {
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Group,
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
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three"
import { WHEELS, bike, ground, wheel } from "@/lib/bike-model"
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

const MM = 1 / 800 // scene units per millimetre
const MIDDLE = new Vector3(705, 625, 0)
const START = -0.42 // turned a little, so the depth shows

export type Headlamp = { x: number; y: number; facing: number }

export class BikeScene {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private frameGroup = new Group()
  private camera = new PerspectiveCamera(20, 1, 0.5, 40)
  private board = new Scene()
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private surf = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter })
  private material = new ShaderMaterial({ vertexShader: SURFACE_VERT, fragmentShader: SURFACE_FRAG, side: DoubleSide })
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
  private yaw = 0
  private aim: number | null = START
  private pitch = 0.1
  private speed = 0
  private held = false
  private lit = 1
  private power = 0
  private rev: (() => number) | null = null
  private clean: (() => void)[] = []

  constructor(
    private canvas: HTMLCanvasElement,
    private still: boolean,
    /** Where the headlamp is on screen, which way it points, and how bright it is. */
    private onLamp: (lamp: Headlamp, power: number) => void,
  ) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false })
    const part = (g: BufferGeometry, at: readonly number[], into: Group | Scene) => {
      const m = new Mesh(g, this.material)
      m.frustumCulled = false
      m.scale.setScalar(MM)
      m.position.set(at[0] * MM, at[1] * MM, at[2] * MM)
      into.add(m)
      return m
    }
    part(wheel(323, 212, 75, 150), WHEELS.rear, this.scene)
    part(wheel(331, 246, 50, 160), WHEELS.front, this.scene)
    part(ground(), [0, 0, 0], this.scene)
    part(bike(), [0, 0, 0], this.frameGroup)
    this.scene.add(this.frameGroup)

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
      this.yaw = START
      this.aim = null
    }

    const down = (e: PointerEvent) => {
      this.held = true
      this.speed = 0
      this.aim = null
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!this.held) return
      this.speed = e.movementX * 0.007
      this.yaw += this.speed
      if (e.pointerType === "mouse") this.pitch = Math.max(0.02, Math.min(1.2, this.pitch + e.movementY * 0.005))
      this.wake()
    }
    const up = () => {
      this.held = false
      this.wake()
    }
    const key = (e: KeyboardEvent) => {
      const d = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]
      if (!d) return
      e.preventDefault()
      this.aim = null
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
    ro.observe(document.body) // the lamp is placed on the page, which can grow above it
    const io = new IntersectionObserver(
      ([e]) => {
        this.seen = e.isIntersecting
        if (!this.seen) {
          this.power = 0
          this.onLamp({ x: 0, y: 0, facing: 1 }, 0)
        }
        this.wake()
      },
      { threshold: 0.3 },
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

  setLamp(on: boolean) {
    this.lit = on ? 1 : 0
    this.wake()
  }

  /** Shake with the engine: `rev` gives the throttle, or -1 once the sound is over. */
  shake(rev: () => number) {
    if (this.still) return
    this.rev = rev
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
    if (this.u.uReveal.value < 1) {
      this.u.uReveal.value = Math.min(1, this.u.uReveal.value + dt / 1.8)
      moving = true
    }
    if (!this.held && !this.still) {
      this.yaw += this.speed
      this.speed *= Math.exp(-dt * 2.6)
      if (Math.abs(this.speed) > 0.0004) moving = true
    }
    // drawn side on first, like a plan, then it turns to show it has depth
    if (this.aim !== null && this.u.uReveal.value === 1) {
      this.yaw += (this.aim - this.yaw) * (1 - Math.exp(-dt * 1.8))
      if (Math.abs(this.aim - this.yaw) < 0.003) this.aim = null
      moving = true
    }
    this.power += (this.lit - this.power) * (this.still ? 1 : 1 - Math.exp(-dt * 8))
    if (Math.abs(this.lit - this.power) < 0.01) this.power = this.lit
    else moving = true
    let rev = this.rev ? this.rev() : 0
    if (rev < 0) {
      this.rev = null
      rev = 0
    } else if (this.rev) moving = true
    this.frameGroup.position.set(0, -rev * 7 * MM, (rev > 0.02 ? Math.sin(t * 0.075) * 4 * rev : 0) * MM)
    this.u.uGlow.value = Math.min(1, this.power)

    const tan = Math.tan((this.camera.fov * Math.PI) / 360)
    const k = Math.cos(this.pitch)
    // fit the length when seen from the side and the height always
    const far = Math.max(0.94 / tan, 1.6 / (tan * this.camera.aspect)) + 0.35
    const mid = MIDDLE.clone().multiplyScalar(MM)
    this.camera.position.set(mid.x - Math.sin(this.yaw) * k * far, mid.y + Math.sin(this.pitch) * far, Math.cos(this.yaw) * k * far)
    this.camera.lookAt(mid)
    this.camera.updateMatrixWorld()
    this.u.uPx.value = (2 * tan * far) / this.canvas.height
    const r = this.renderer
    r.setClearColor(0, 0)
    r.setRenderTarget(this.surf)
    r.render(this.scene, this.camera)
    r.setRenderTarget(null)
    r.render(this.board, this.flat)

    const at = new Vector3(1350, 966, 0).multiplyScalar(MM).project(this.camera)
    this.onLamp(
      { x: ((at.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - at.y) / 2) * this.canvas.clientHeight, facing: Math.cos(this.yaw) },
      this.power * (1 + rev * 0.5) * (this.u.uReveal.value > 0.8 ? 1 : 0),
    )
    if (moving) this.wake()
  }

  private wake() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    for (const f of this.clean) f()
    this.scene.traverse((o) => o instanceof Mesh && o.geometry.dispose())
    this.surf.dispose()
    this.renderer.dispose()
  }
}
