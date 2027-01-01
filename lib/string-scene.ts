// The string as a landscape: across is space, away from you is time, up is electric field.
// Every grain reads its height from the live simulation through a data texture.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DataTexture,
  FloatType,
  LineBasicMaterial,
  LineSegments,
  NearestFilter,
  PerspectiveCamera,
  Points,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from "three"
import { CHALK, HAND } from "./chalk"
import { ROWS, SITES, StringRun } from "./string-run"

const WIDE = 17 // world width of the lattice
const DEEP = 17 // world depth of the whole run
const TALL = 4.3
const NEAR = 5.4 // z of time zero

const COMMON = `
precision highp float;
uniform sampler2D uData;
uniform float uFront;
vec4 cell(float n, float r){ return texelFetch(uData, ivec2(clamp(int(n),0,${SITES - 1}), clamp(int(r),0,${ROWS - 1})), 0); }
float fieldAt(float s, float r){
  float n = s - .5, a = floor(n), t = smoothstep(0.,1.,n-a);
  float l = a < 0. ? 0. : cell(a,r).x, h = a+1. > ${SITES - 2}. ? 0. : cell(a+1.,r).x;
  return mix(l,h,t);
}
float fieldSmooth(float s, float r){ float a=floor(r); return mix(fieldAt(s,a),fieldAt(s,min(a+1.,uFront)),r-a); }
float chargeSmooth(float s, float r){
  float n = floor(s+.5), d = s-n, a=floor(r);
  return mix(cell(n,a).y, cell(n,min(a+1.,uFront)).y, r-a) * exp(-d*d*9.);
}`

const VERT = `${COMMON}
attribute vec4 grain; // site, time, height fraction, size
uniform float uPx;
varying vec4 vColor;
void main(){
  float r = grain.y*${ROWS - 1}.;
  float s = grain.x;
  float f = fieldSmooth(s, r), q = chargeSmooth(s, r);
  float body = pow(grain.z, .34);
  vec3 p = vec3((s/${SITES - 1}.-.5)*${WIDE}., f*${TALL}*body, ${NEAR} - grain.y*${DEEP}.);
  vec4 mv = modelViewMatrix*vec4(p,1.);
  gl_Position = projectionMatrix*mv;
  float a = abs(f), c = min(1., abs(q)*2.4);
  float crest = smoothstep(.80,1.,body);
  vec3 field = mix(vec3(.17,.31,.56), vec3(.88,.94,1.), crest);
  vec3 ion = q > 0. ? vec3(.96,.72,.34) : vec3(.95,.52,.58);
  float alpha = .05 + pow(a,.5)*(.24+.46*crest) + c*.40;
  vColor = vec4(mix(field, ion, c), alpha*step(r, uFront));
  gl_PointSize = uPx*(1.7+grain.w*2.3+c*1.2)*(15./-mv.z);
}`

const FRAG = `precision highp float;
varying vec4 vColor;
void main(){
  float d = length(gl_PointCoord-.5);
  float a = vColor.a*smoothstep(.5,.12,d);
  if(a < .004) discard;
  gl_FragColor = vec4(vColor.rgb*a, a);
}`

const THREAD_FRAG = `precision highp float;
varying vec4 vColor;
void main(){ float a = vColor.a*.36; gl_FragColor = vec4(vColor.rgb*a, a); }`

const SITE_VERT = `${COMMON}
attribute float site;
uniform float uPx;
varying vec4 vColor;
void main(){
  float q = cell(site,uFront).y, f = fieldAt(site,uFront);
  vec3 p = vec3((site/${SITES - 1}.-.5)*${WIDE}., f*${TALL}, ${NEAR} - uFront/${ROWS - 1}.*${DEEP}.);
  vec4 mv = modelViewMatrix*vec4(p,1.);
  gl_Position = projectionMatrix*mv;
  float c = min(1.,abs(q)*1.6);
  vColor = vec4(mix(vec3(.93,.95,.97), q>0. ? vec3(.96,.76,.42) : vec3(.94,.58,.62), smoothstep(.05,.2,abs(q))), 1.);
  gl_PointSize = uPx*(8.+17.*sqrt(c))*(15./-mv.z);
}`

function label(text: string, at: Vector3, height: number) {
  const c = document.createElement("canvas")
  c.width = 512
  c.height = 128
  const g = c.getContext("2d")!
  g.font = `700 74px ${HAND}`
  g.fillStyle = CHALK.white
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText(text, 256, 70)
  const s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.85 }))
  s.position.copy(at)
  s.scale.set(height * 4, height, 1)
  return s
}

export class StringScene {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(36, 1, 0.1, 80)
  private run = new StringRun()
  private data = new Float32Array(SITES * ROWS * 4)
  private texture = new DataTexture(this.data, SITES, ROWS, RGBAFormat, FloatType)
  private uniforms = { uData: { value: this.texture }, uFront: { value: 0 }, uPx: { value: 1 } }
  private raf = 0
  private seen = true
  private turn = -0.24
  private lift = 0.42
  private toTurn = -0.24
  private toLift = 0.42
  private drag: { x: number; y: number } | null = null
  private clean: (() => void)[] = []

  constructor(
    private canvas: HTMLCanvasElement,
    private still: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" })
    this.texture.minFilter = this.texture.magFilter = NearestFilter
    const small = window.innerWidth < 720
    const count = small ? 70000 : 190000
    const grains = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      // more grains near the start, where the string still stands
      const t = Math.random()
      grains.set([-0.5 + Math.random() * SITES, Math.pow(t, 1.25), Math.random(), Math.random()], i * 4)
    }
    const dust = new BufferGeometry()
    dust.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3))
    dust.setAttribute("grain", new BufferAttribute(grains, 4))
    const look = { transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true, uniforms: this.uniforms }
    const dustPoints = new Points(dust, new ShaderMaterial({ ...look, vertexShader: VERT, fragmentShader: FRAG }))
    dustPoints.frustumCulled = false
    this.scene.add(dustPoints)

    const sites = new BufferGeometry()
    sites.setAttribute("position", new BufferAttribute(new Float32Array(SITES * 3), 3))
    sites.setAttribute("site", new BufferAttribute(Float32Array.from({ length: SITES }, (_, i) => i), 1))
    const sitePoints = new Points(sites, new ShaderMaterial({ ...look, vertexShader: SITE_VERT, fragmentShader: FRAG }))
    sitePoints.frustumCulled = false
    this.scene.add(sitePoints)

    // threads along time, lifted by the field: they carry the shape of the surface
    const th: number[] = []
    const LINES = SITES * 4 - 3
    for (let i = 0; i < LINES; i++) {
      const s = (i / (LINES - 1)) * (SITES - 1)
      for (let r = 0; r < ROWS - 1; r++) th.push(s, r / (ROWS - 1), 1, 0, s, (r + 1) / (ROWS - 1), 1, 0)
    }
    const threads = new BufferGeometry()
    threads.setAttribute("position", new BufferAttribute(new Float32Array((th.length / 4) * 3), 3))
    threads.setAttribute("grain", new BufferAttribute(Float32Array.from(th), 4))
    const threadLines = new LineSegments(threads, new ShaderMaterial({ ...look, vertexShader: VERT, fragmentShader: THREAD_FRAG }))
    threadLines.frustumCulled = false
    this.scene.add(threadLines)

    // world lines of the lattice sites, and a mark every two units of time
    const v: number[] = []
    for (let n = 0; n < SITES; n++) {
      const x = (n / (SITES - 1) - 0.5) * WIDE
      v.push(x, 0, NEAR, x, 0, NEAR - DEEP)
    }
    for (let t = 0; t <= 10; t += 2) {
      const z = NEAR - (t / 10.9) * DEEP
      v.push(-WIDE / 2, 0, z, WIDE / 2, 0, z)
    }
    const grid = new BufferGeometry()
    grid.setAttribute("position", new BufferAttribute(Float32Array.from(v), 3))
    this.scene.add(new LineSegments(grid, new LineBasicMaterial({ color: CHALK.steel, transparent: true, opacity: 0.17, depthWrite: false })))
    this.scene.add(label("space", new Vector3(0, -0.1, NEAR + 1.25), 0.85))
    this.scene.add(label("time", new Vector3(WIDE / 2 + 1.3, -0.1, NEAR - 10), 1))

    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      canvas.addEventListener(type, fn)
      this.clean.push(() => canvas.removeEventListener(type, fn))
    }
    on("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId)
      this.drag = { x: e.clientX, y: e.clientY }
    })
    on("pointermove", (e) => {
      if (!this.drag) return
      this.toTurn = Math.max(-1.25, Math.min(1.25, this.toTurn - (e.clientX - this.drag.x) * 0.006))
      if (e.pointerType === "mouse") this.toLift = Math.max(0.12, Math.min(1.35, this.toLift + (e.clientY - this.drag.y) * 0.005))
      this.drag = { x: e.clientX, y: e.clientY }
      this.wake()
    })
    const end = () => (this.drag = null)
    on("pointerup", end)
    on("pointercancel", end)

    const ro = new ResizeObserver(() => this.resize())
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting
      if (this.seen) this.wake()
    })
    io.observe(canvas)
    this.clean.push(
      () => ro.disconnect(),
      () => io.disconnect(),
    )
    this.resize()
  }

  restart(mass: number) {
    this.run.restart(mass)
    this.data.fill(0)
    this.store()
    if (this.still) while (!this.run.done) this.store()
    this.wake()
  }

  private store() {
    const r = this.run.next()
    for (let n = 0; n < SITES; n++) {
      const i = (r * SITES + n) * 4
      this.data[i] = n < SITES - 1 ? this.run.field[n] : 0
      this.data[i + 1] = this.run.charge[n]
    }
    this.uniforms.uFront.value = r
    this.texture.needsUpdate = true
  }

  private resize() {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    const dpr = Math.min(1.75, window.devicePixelRatio || 1)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.uniforms.uPx.value = dpr * Math.min(1.25, Math.max(0.72, h / 560))
    this.wake()
  }

  private frame = () => {
    this.raf = 0
    if (!this.seen) return
    if (!this.run.done) this.store()
    const k = this.still ? 1 : 0.14
    this.turn += (this.toTurn - this.turn) * k
    this.lift += (this.toLift - this.lift) * k
    // step back on narrow screens so the whole lattice fits
    const far = 22.5 * Math.max(1, 1.42 / this.camera.aspect)
    this.camera.position.set(
      Math.sin(this.turn) * Math.cos(this.lift) * far,
      Math.sin(this.lift) * far,
      Math.cos(this.turn) * Math.cos(this.lift) * far - 1.6,
    )
    this.camera.lookAt(0.3, 0.35, -1.6)
    this.camera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.camera)
    const moving = Math.abs(this.toTurn - this.turn) + Math.abs(this.toLift - this.lift) > 0.0008
    if (!this.run.done || moving) this.wake()
  }

  private wake() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    for (const f of this.clean) f()
    this.renderer.dispose()
    this.texture.dispose()
  }
}
