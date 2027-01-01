// Turns any flat drawing into chalk on slate.
// One shared off-screen WebGL context does the work; results are copied into
// ordinary 2D canvases, so chalk scrolls with the page and costs nothing at rest.

export const CHALK = {
  white: "#eef2f7",
  dust: "#a3afbf",
  steel: "#6d93c9",
  blue: "#a9d2f5",
  pink: "#f0939f",
  /** Firelight: the flames, the reed stroke under a title, the headlamp. */
  lamp: "#f0bd62",
}

export const HAND = "Kalam, 'Alegreya Sans', cursive"

/** 256x256 tile of random values, sampled by every shader instead of hashing. */
export function noiseTile(seed = 11) {
  const px = new Uint8Array(256 * 256 * 4)
  let s = seed
  for (let i = 0; i < px.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    px[i] = s >>> 24
  }
  return px
}

export function program(gl: WebGLRenderingContext, frag: string) {
  const make = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader")
    return sh
  }
  const p = gl.createProgram()!
  gl.attachShader(p, make(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"))
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link")
  gl.useProgram(p)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const a = gl.getAttribLocation(p, "a")
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  const cache: Record<string, WebGLUniformLocation | null> = {}
  return (name: string) => (cache[name] ??= gl.getUniformLocation(p, name))
}

export function texture(gl: WebGLRenderingContext, unit: number, repeat: boolean) {
  const t = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, t)
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return t
}

/** Shared GLSL: the "tooth" of the slate, the tiny pits chalk skips over. */
export const TOOTH = `
precision highp float;
uniform sampler2D uNoise;
float n1(vec2 p){ return texture2D(uNoise, p/256.).r; }
float tooth(vec2 p){
  vec2 q = vec2(p.x*.86+p.y*.5, p.y*.86-p.x*.5);
  return n1(p*.92)*.42 + n1(q*vec2(.22,.95)+37.)*.33 + n1(p*.31+91.)*.25;
}`

const FRAG = `${TOOTH}
uniform sampler2D uMask;
uniform vec2 uSize, uOrigin;
uniform float uDpr;
void main(){
  vec2 px = vec2(gl_FragCoord.x, uSize.y-gl_FragCoord.y);
  vec2 uv = px/uSize;
  vec2 p = px/uDpr + uOrigin;
  vec2 wob = (vec2(n1(p*.16), n1(p*.16+50.))-.5)*1.1*uDpr/uSize;
  vec4 m = texture2D(uMask, uv+wob);
  vec3 col = m.a > .004 ? m.rgb/m.a : vec3(.93,.95,.97);
  float t = tooth(p);
  float a = pow(m.a,.6) * smoothstep(t-.19, t+.15, m.a*.9);
  float h = 0.; vec3 hc = vec3(0.);
  for(int i=0;i<8;i++){
    float an = float(i)*.785;
    vec4 s = texture2D(uMask, uv + vec2(cos(an),sin(an))*4.5*uDpr/uSize);
    h += s.a; hc += s.rgb;
  }
  vec3 hcol = h > .01 ? hc/h : col;
  float halo = h/8. * (.05+.09*n1(p*.1+13.)) * (1.-a);
  gl_FragColor = vec4(col*a + hcol*halo, a+halo);
}`

type Renderer = { gl: WebGLRenderingContext; u: ReturnType<typeof program>; canvas: HTMLCanvasElement }
let shared: Renderer | null | undefined

function renderer(): Renderer | null {
  if (shared !== undefined) return shared
  try {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false })
    if (!gl) return (shared = null)
    const u = program(gl, FRAG)
    texture(gl, 0, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile())
    texture(gl, 1, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.uniform1i(u("uNoise"), 0)
    gl.uniform1i(u("uMask"), 1)
    canvas.addEventListener("webglcontextlost", () => (shared = null))
    shared = { gl, u, canvas }
  } catch {
    shared = null
  }
  return shared
}

export const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1)

/** Draw `mask` into `target` as chalk. Falls back to the flat drawing without WebGL. */
export function chalk(mask: HTMLCanvasElement, target: HTMLCanvasElement, dpr: number, origin = [0, 0]) {
  if (target.width !== mask.width) target.width = mask.width
  if (target.height !== mask.height) target.height = mask.height
  const out = target.getContext("2d")!
  out.clearRect(0, 0, target.width, target.height)
  const r = mask.width && mask.height ? renderer() : null
  if (!r) {
    if (mask.width && mask.height) out.drawImage(mask, 0, 0)
    return
  }
  const { gl, u, canvas } = r
  const w = Math.max(canvas.width, mask.width)
  const h = Math.max(canvas.height, mask.height)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  gl.viewport(0, 0, mask.width, mask.height)
  gl.activeTexture(gl.TEXTURE1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask)
  gl.uniform2f(u("uSize"), mask.width, mask.height)
  gl.uniform2f(u("uOrigin"), origin[0], origin[1])
  gl.uniform1f(u("uDpr"), dpr)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  out.drawImage(canvas, 0, h - mask.height, mask.width, mask.height, 0, 0, mask.width, mask.height)
}

/** A line drawn by a hand: it starts and ends where asked but is never quite straight. */
export function handLine(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, seed = 1) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1
  const nx = -(y1 - y0) / len
  const ny = (x1 - x0) / len
  const k = Math.max(2, Math.round(len / 22))
  c.beginPath()
  for (let i = 0; i <= k; i++) {
    const t = i / k
    const d = Math.sin(t * 5.1 + seed) * 0.9 + Math.sin(t * 13.7 + seed * 2.3) * 0.5
    const x = x0 + (x1 - x0) * t + nx * d
    const y = y0 + (y1 - y0) * t + ny * d
    if (i) c.lineTo(x, y)
    else c.moveTo(x, y)
  }
  c.stroke()
}

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
