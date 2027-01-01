// A dancing bronze, drawn live in chalk. The model is built by scripts/nataraja.py.
// Pass 1 writes surface direction and depth; pass 2 turns them into chalk:
// lines where the surface breaks, side-of-the-stick shading where the light falls.

import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  HalfFloatType,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  LinearFilter,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three"
import { TOOTH, noiseTile } from "@/lib/chalk"

const SURFACE_VERT = `
uniform float uTime, uFire;
varying vec3 vN; varying float vD; varying float vR; varying float vZ;
void main(){
  vec3 p = position/32767.*1.5;
  if(uFire > .5){
    float r = length(p.xy);
    float lift = smoothstep(1.03, 1.2, r);
    float a = atan(p.y, p.x);
    p.xy += vec2(-p.y, p.x)/max(r,.01)*lift*.014*sin(uTime*2.6 + a*23.);
  }
  vec4 e = modelViewMatrix*vec4(p,1.);
  vN = normalMatrix*normal; vD = -e.z; vR = length(p.xy); vZ = p.z;
  gl_Position = projectionMatrix*e;
}`
const SURFACE_FRAG = `
precision highp float;
uniform float uFire;
varying vec3 vN; varying float vD; varying float vR; varying float vZ;
void main(){
  vec3 n = normalize(vN);
  // kind: 1 figure, 2 ring, 3 fire
  float kind = uFire > .5 ? 3. : (vZ < -.03 && vR > .895 && vR < 1.045 ? 2. : 1.);
  gl_FragColor = vec4(n.xy, vD, kind);
}`

export const CHALK_FRAG = `${TOOTH}
uniform sampler2D uSurf;
uniform vec2 uSize, uOrigin;
uniform float uDpr, uReveal, uPx, uGlow;
vec4 at(vec2 px){ return texture2D(uSurf, px/uSize); }
vec3 nrm(vec4 s){ return vec3(s.xy, sqrt(max(0., 1.-dot(s.xy,s.xy)))); }
// the ground gets no outline of its own
float solid(float w){ return abs(w-1.6) < .05 ? 0. : w; }
void main(){
  vec2 f = gl_FragCoord.xy;
  vec2 p = vec2(f.x, uSize.y-f.y)/uDpr + uOrigin;
  f += (vec2(n1(p*.11), n1(p*.11+50.))-.5)*1.5*uDpr;
  vec4 s = at(f);
  vec3 n = nrm(s);
  // where the surface turns or steps back, a hand would draw a line
  float line = 0., me = solid(s.w), kind = me;
  for(int i=0;i<8;i++){
    float a = float(i)*.7854;
    vec2 dir = vec2(cos(a),sin(a));
    vec4 q = at(f + dir*1.05*uDpr);
    float it = solid(q.w);
    kind = max(kind, it);
    float step_ = (it < .5) != (me < .5) ? 1. : 0.;
    if(it > .5 && me > .5){
      step_ = smoothstep(.014, .04, q.z - s.z - uPx*1.05*uDpr*dot(dir, n.xy)/max(n.z, .06));
      step_ = max(step_, .85*smoothstep(.22, .62, 1.-dot(nrm(q), n)));
    }
    line = max(line, step_);
  }
  if(max(kind, s.w) < .5) discard;
  float t = tooth(p);
  float on = step(.5, s.w);
  vec3 L = normalize(vec3(-.46,.52,.80));
  float lit = max(0., dot(n, L));
  float rim = pow(1.-n.z, 2.5)*max(0., dot(n.xy, vec2(.8,.25)));
  float fillIn = max(0., dot(n, normalize(vec3(.55,.05,.85))));
  float tone = on*(.05 + .72*pow(lit,1.7) + .16*pow(fillIn,3.) + .30*rim);
  // what it is made of, kept in the fraction: .1 chrome, .25 black paint, .4 rubber
  float mat = fract(s.w);
  if(on > .5 && mat > .05){
    float spec = max(0., 2.*dot(n,L)*n.z - L.z);
    if(mat < .18) tone = .05 + .42*pow(lit,1.3) + .75*pow(spec,7.) + .34*smoothstep(.45,.75,n.y) + .2*rim;
    else if(mat < .33) tone = .02 + .17*lit + .95*pow(spec,16.) + .42*rim;
    else if(mat < .5) tone = .015 + .20*pow(lit,1.4) + .22*rim;
    else tone = .24; // ground: a few strokes
  }
  // the side of the stick, dragged one way
  vec2 h = vec2(p.x*.77+p.y*.64, p.y*.77-p.x*.64);
  float drag = n1(vec2(h.x*.035, h.y*.55))*.55 + t*.45;
  float fill = (.25+.75*tone)*smoothstep(drag-.2, drag+.2, tone*1.06);
  float ink = line*smoothstep(t-.24, t+.12, .5+.26*n1(p*.045+30.));
  vec3 white = vec3(.93,.95,.97), patina = vec3(.47,.62,.84), amber = vec3(1.,.72,.38);
  vec3 col = mix(patina, white, clamp(lit*1.25+line*.25, 0., 1.));
  if(kind > 1.5) col = mix(patina, white, .25+.5*lit);
  if(kind > 2.5) { col = mix(vec3(.93,.46,.30), amber, clamp(lit*1.3+.25,0.,1.)); fill = max(fill, on*.34*smoothstep(.2,.7,1.-t)); }
  if(kind > 3.9) col = mix(vec3(.62,.27,.33), vec3(.96,.62,.67), clamp(lit*1.2+.2,0.,1.));
  // a lamp: bare chalk when it is off, full amber when it is on
  if(kind > 4.9) { col = mix(vec3(.72,.80,.90), vec3(1.,.80,.46), uGlow); fill = max(fill*(1.-uGlow), on*uGlow*(.82+.18*t)); }
  float a = clamp(fill*.92 + ink*(.80-.35*fill), 0., 1.);
  // drawn from the ground up
  float y = 1.-gl_FragCoord.y/uSize.y;
  float show = smoothstep(0., .14, uReveal*1.3 - (1.-y) - .12*n1(p*.05));
  a *= show;
  // wiped slate behind the figure, so the construction lines stop at its edge
  gl_FragColor = vec4(col*a + vec3(.056,.069,.098)*(1.-a)*on*show*.9, max(a, on*show*.9));
}`

export const plain = "void main(){ gl_Position = vec4(position.xy, 0., 1.); }"

export class NatarajaScene {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(24, 1, 0.5, 20)
  private board = new Scene()
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private surf = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter })
  private time = { value: 0 }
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
  private pitch = 0
  private speed = 0
  private held = false
  private sway = 0
  private clean: (() => void)[] = []

  constructor(
    private canvas: HTMLCanvasElement,
    data: ArrayBuffer,
    private still: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false })
    this.renderer.autoClear = true
    const [nv, nt, fv, ft] = new Uint32Array(data, 0, 4)
    let at = 16
    for (const [points, tris, fire] of [[nv, nt, 0], [fv, ft, 1]]) {
      const pad = (n: number) => n + (n % 2)
      const g = new BufferGeometry()
      g.setAttribute("position", new BufferAttribute(new Int16Array(data, at, points * 3), 3, false))
      at += pad(points * 3) * 2
      g.setAttribute("normal", new BufferAttribute(new Int8Array(data, at - 0, points * 4), 4, true))
      at += points * 4
      g.setIndex(new BufferAttribute(new Uint16Array(data, at, tris * 3), 1))
      at += pad(tris * 3) * 2
      const m = new Mesh(
        g,
        new ShaderMaterial({ vertexShader: SURFACE_VERT, fragmentShader: SURFACE_FRAG, uniforms: { uTime: this.time, uFire: { value: fire } } }),
      )
      m.frustumCulled = false
      this.scene.add(m)
    }
    const noise = new DataTexture(noiseTile(), 256, 256)
    noise.wrapS = noise.wrapT = RepeatWrapping
    noise.minFilter = noise.magFilter = LinearFilter
    noise.needsUpdate = true
    this.u.uNoise.value = noise
    const quad = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({ vertexShader: plain, fragmentShader: CHALK_FRAG, uniforms: this.u, transparent: true, premultipliedAlpha: true, depthTest: false }),
    )
    quad.frustumCulled = false
    this.board.add(quad)
    if (still) this.u.uReveal.value = 1

    const down = (e: PointerEvent) => {
      this.held = true
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!this.held) return
      this.speed = e.movementX * 0.008
      this.yaw += this.speed
      this.pitch = Math.max(-0.35, Math.min(0.5, this.pitch + (e.pointerType === "mouse" ? e.movementY * 0.004 : 0)))
      this.wake()
    }
    const up = () => (this.held = false)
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
    const io = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting
      this.wake()
    })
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
    if (!this.still) {
      this.time.value += dt
      this.u.uReveal.value = Math.min(1, this.u.uReveal.value + dt / 2.6)
      if (!this.held) {
        this.yaw += this.speed
        this.speed *= 0.94
        // drift back to the front, the short way round
        this.yaw = ((((this.yaw + Math.PI) % 6.2832) + 6.2832) % 6.2832) - Math.PI
        this.yaw *= 1 - dt * 0.35
        this.pitch *= 1 - dt * 0.6
        this.sway += dt
      }
    }
    const yaw = this.yaw + Math.sin(this.sway * 0.42) * 0.3
    // 2.62 tall by 2.52 wide, with a little air
    const tan = Math.tan((this.camera.fov * Math.PI) / 360)
    const far = Math.max(1.36 / tan, 1.3 / (tan * this.camera.aspect)) + 0.25
    this.camera.position.set(-Math.sin(yaw) * Math.cos(this.pitch) * far, Math.sin(this.pitch) * far - 0.1, Math.cos(yaw) * Math.cos(this.pitch) * far)
    this.camera.lookAt(0, -0.1, 0)
    const r = this.renderer
    r.setClearColor(0, 0)
    r.setRenderTarget(this.surf)
    r.render(this.scene, this.camera)
    r.setRenderTarget(null)
    r.render(this.board, this.flat)
    if (!this.still) this.wake()
  }

  private wake() {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    for (const f of this.clean) f()
    this.surf.dispose()
    this.renderer.dispose()
  }
}
