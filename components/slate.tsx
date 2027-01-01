"use client"

import { useEffect, useRef, useState } from "react"
import { Rider } from "@/components/rider"
import { CHALK, TOOTH, noiseTile, program, texture } from "@/lib/chalk"
import { lamp } from "@/lib/lamp"

// The board itself: slate, eraser swipes, equations nobody quite wiped off,
// and whatever the visitor draws. Redraws only on scroll, resize or drawing.

const FRAG = `${TOOTH}
uniform sampler2D uGhost, uDraw;
uniform vec2 uSize;
uniform float uDpr, uScroll;
uniform vec4 uLamp; // page x, page y, brightness, reach
float s1(vec2 p){ return texture2D(uNoise, p/256.).g; }
float fbm(vec2 p){ return s1(p)*.5 + s1(p*2.1+17.)*.28 + s1(p*4.3+71.)*.22; }
void main(){
  vec2 v = vec2(gl_FragCoord.x, uSize.y-gl_FragCoord.y)/uDpr;
  vec2 p = v + vec2(0., uScroll);
  // wiped with a felt eraser: long overlapping passes, each a hand-width wide
  vec2 bend = (vec2(s1(p*.0016), s1(p*.0019+60.))-.5)*130.;
  vec2 w = p + bend;
  vec2 r1 = vec2(w.x*.94+w.y*.34, w.y*.94-w.x*.34);
  vec2 r2 = vec2(w.x*.97-w.y*.24, w.y*.97+w.x*.24);
  float felt = n1(vec2(r1.x*.012, r1.y*.62))*.6 + n1(vec2(r2.x*.01, r2.y*.43)+7.)*.4;
  float wipe = smoothstep(.42,.8, s1(vec2(r1.x*.0018, r1.y*.009)));
  float dust = .30 + .16*fbm(p*.0042+9.) + .10*wipe + (felt-.5)*.12;
  vec3 col = mix(vec3(.040,.051,.076), vec3(.112,.137,.188), dust);
  col *= .965 + .07*n1(p*.95);
  // old working, half erased
  vec4 g = texture2D(uGhost, p/vec2(1600.,1600.));
  float keep = smoothstep(.44,.68, fbm(p*.013+120.));
  float pits = .5+.5*smoothstep(.3,.7,tooth(p));
  // the bike's headlamp, when it is switched on
  float beam = 0.;
  if(uLamp.z > .002){
    vec2 d = p - uLamp.xy;
    d.x *= sign(uLamp.w); // a negative reach shines to the left
    float along = max(d.x, 1.);
    float off = (d.y - along*.045)/(along*.30 + 26.);
    beam = uLamp.z * smoothstep(-6.,40.,d.x) * exp(-off*off*1.5) * exp(-along/abs(uLamp.w));
    col += vec3(1.,.72,.36)*beam*(.085 + .20*dust + .10*n1(p*.7));
  }
  col += g.rgb * (.085+.15*keep+.22*beam) * pits;
  // lamp over the board
  float lamp = 1.03 - .10*pow(v.y*uDpr/uSize.y, 1.4);
  float side = abs(v.x*uDpr/uSize.x-.5)*2.;
  col *= lamp * (1.-.06*side*side);
  // visitor's chalk
  vec4 m = texture2D(uDraw, v*uDpr/uSize);
  if(m.a > .004){
    float t = tooth(p);
    float k = m.a*smoothstep(t-.2, t+.16, m.a*.84);
    col = mix(col, m.rgb/m.a, k);
  }
  gl_FragColor = vec4(col,1.);
}`

const OLD_WORKING: [string, number, number, number, number][] = [
  ["H = w \u03a3 (\u03c3\u207a\u03c3\u207b + h.c.) + (m/2) \u03a3 (\u22121)\u207f \u03c3\u1dbb + J \u03a3 L\u00b2", 70, 190, -0.03, 38],
  ["L\u2099 \u2212 L\u2099\u208b\u2081 = q\u2099", 1080, 130, 0.02, 46],
  ["G\u2099 |phys\u27e9 = 0", 980, 420, -0.05, 40],
  ["\u27e8W(C)\u27e9 \u223c e^(\u2212\u03c3A)", 120, 520, 0.02, 48],
  ["U = e^(\u2212i\u03c0/2 (1\u2212\u03b5) \u03a3X) e^(\u2212iJ \u03a3ZZ)", 640, 690, -0.02, 36],
  ["\u03c1\u0307 = \u2212i[H, \u03c1] + \u03b3 \u03a3 (Z\u03c1Z \u2212 \u03c1)", 90, 890, -0.04, 42],
  ["SU(2) ?", 1230, 880, 0.08, 54],
  ["S = \u2212Tr \u03c1 log \u03c1", 820, 1060, 0.03, 42],
  ["E = \u03c3 R", 300, 1130, -0.06, 50],
  ["\u03c4 \u223c 1/\u03b3", 1180, 1270, -0.03, 52],
  ["\u27e8Z(t)\u27e9 = (\u22121)\u1d57 m", 480, 1360, 0.02, 44],
  ["g\u00b2(0) \u226a 1", 110, 1500, 0.05, 44],
]

// the small drawings and second thoughts that end up next to the equations
const DOODLES: ((c: CanvasRenderingContext2D) => void)[] = [
  // a term that turned out wrong
  (c) => {
    c.font = "400 40px Kalam"
    c.fillText("+ \u03b8 \u03a3 L\u2099", 760, 268)
    line(c, [[752, 262], [800, 250], [850, 262], [902, 246]])
    line(c, [[756, 250], [808, 264], [858, 248], [896, 260]])
    c.font = "400 28px Kalam"
    c.fillText("sign??", 884, 306)
  },
  // one photon between two fermions
  (c) => {
    line(c, [[250, 640], [318, 700], [252, 764]])
    line(c, [[560, 636], [488, 700], [558, 768]])
    c.beginPath()
    for (let i = 0; i <= 60; i++) c.lineTo(318 + i * 2.84, 700 + Math.sin(i * 0.84) * 9)
    c.stroke()
    line(c, [[272, 672], [287, 672], [286, 658]])
    line(c, [[538, 672], [524, 671], [525, 657]])
    c.font = "400 30px Kalam"
    c.fillText("g", 300, 742)
  },
  // a few links of lattice
  (c) => {
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      c.arc(1010 + i * 84, 640, 9, 0, 6.3)
      if (i % 2) c.fill()
      c.stroke()
      if (i < 4) line(c, [[1026 + i * 84, 640], [1078 + i * 84, 641]])
    }
    c.font = "400 28px Kalam"
    c.fillText("n", 1086, 690)
    c.fillText("n+1", 1160, 690)
    c.fillText("L\u2099", 1116, 622)
  },
  // a decay, and where it should stop
  (c) => {
    line(c, [[1060, 1010], [1060, 1180], [1290, 1182]])
    c.beginPath()
    for (let i = 0; i <= 50; i++) c.lineTo(1066 + i * 4.2, 1170 - 142 * Math.exp(-i / 16) * (0.72 + 0.28 * Math.cos(i * 0.9)))
    c.stroke()
    c.font = "400 30px Kalam"
    c.fillText("t", 1298, 1192)
    c.fillText("\u03c4 ?", 1180, 1080)
  },
  (c) => {
    c.font = "400 30px Kalam"
    c.fillText("check N = 3 again", 640, 1480)
    line(c, [[640, 1492], [760, 1496], [884, 1490]])
  },
]

function line(c: CanvasRenderingContext2D, pts: [number, number][]) {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  c.stroke()
}

type Stroke = { color: string; width: number; erase: boolean; pts: number[] }
type Tool = "white" | "steel" | "pink" | "eraser"
const TOOLS: { id: Tool; name: string }[] = [
  { id: "white", name: "White chalk" },
  { id: "steel", name: "Blue chalk" },
  { id: "pink", name: "Pink chalk" },
  { id: "eraser", name: "Eraser" },
]

declare global {
  interface Window {
    umami?: { track: (event: string, data?: Record<string, unknown>) => void }
  }
}

export function Slate({ rider = false }: { rider?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pad = useRef<HTMLDivElement>(null)
  const strokes = useRef<Stroke[]>([])
  const repaint = useRef<() => void>(() => {})
  const [ready, setReady] = useState(false)
  const [tool, setTool] = useState<Tool | null>(null)
  const [used, setUsed] = useState(false)

  useEffect(() => {
    const el = canvas.current!
    const gl = el.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
    if (!gl) return
    let u: ReturnType<typeof program>
    try {
      u = program(gl, FRAG)
    } catch {
      return
    }
    texture(gl, 0, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile())
    texture(gl, 1, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    texture(gl, 2, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.uniform1i(u("uNoise"), 0)
    gl.uniform1i(u("uGhost"), 1)
    gl.uniform1i(u("uDraw"), 2)

    const sheet = document.createElement("canvas")
    let drawn = false
    let raf = 0

    const paint = () => {
      raf = 0
      const dpr = Math.min(1.5, window.devicePixelRatio || 1)
      const w = Math.round(el.clientWidth * dpr)
      const h = Math.round(el.clientHeight * dpr)
      if (!w || !h) return
      if (el.width !== w || el.height !== h) {
        el.width = w
        el.height = h
        gl.viewport(0, 0, w, h)
      }
      const scroll = window.scrollY
      if (strokes.current.length || drawn) {
        sheet.width = w
        sheet.height = h
        const c = sheet.getContext("2d")!
        c.scale(dpr, dpr)
        c.translate(0, -scroll)
        c.lineCap = c.lineJoin = "round"
        for (const s of strokes.current) {
          c.globalCompositeOperation = s.erase ? "destination-out" : "source-over"
          c.globalAlpha = s.erase ? 0.94 : 0.95
          c.strokeStyle = s.color
          c.lineWidth = s.width
          c.beginPath()
          c.moveTo(s.pts[0], s.pts[1])
          for (let i = 2; i < s.pts.length; i += 2) c.lineTo(s.pts[i], s.pts[i + 1])
          if (s.pts.length === 2) c.lineTo(s.pts[0] + 0.1, s.pts[1])
          c.stroke()
        }
        gl.activeTexture(gl.TEXTURE2)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
        drawn = strokes.current.length > 0
      }
      gl.uniform2f(u("uSize"), w, h)
      gl.uniform1f(u("uDpr"), dpr)
      gl.uniform1f(u("uScroll"), scroll)
      gl.uniform4f(u("uLamp"), lamp.x, lamp.y, lamp.power, lamp.reach)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    repaint.current = ask
    lamp.onChange = ask

    document.fonts.load("400 40px Kalam").finally(() => {
      const g = document.createElement("canvas")
      g.width = g.height = 1024
      const c = g.getContext("2d")!
      c.scale(1024 / 1600, 1024 / 1600)
      c.lineCap = c.lineJoin = "round"
      c.strokeStyle = "#eef2f7"
      c.lineWidth = 2.6
      c.fillStyle = "#eef2f7"
      for (const [s, x, y, rot, size] of OLD_WORKING) {
        c.save()
        c.translate(x, y)
        c.rotate(rot)
        c.font = `400 ${size}px Kalam, 'Alegreya Sans', serif`
        c.fillText(s, 0, 0)
        c.restore()
      }
      for (const draw of DOODLES) draw(c)
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g)
      ask()
    })

    paint()
    setReady(true)
    const ro = new ResizeObserver(ask)
    ro.observe(el)
    window.addEventListener("scroll", ask, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      lamp.onChange = () => {}
      ro.disconnect()
      window.removeEventListener("scroll", ask)
    }
  }, [])

  useEffect(() => {
    const el = pad.current
    if (!tool || !el) return
    let cur: Stroke | null = null
    const at = (e: PointerEvent) => [e.clientX, e.clientY + window.scrollY]
    const down = (e: PointerEvent) => {
      if (e.button) return
      el.setPointerCapture(e.pointerId)
      const erase = tool === "eraser"
      cur = { color: erase ? "#000" : CHALK[tool], width: erase ? 46 : 5.5, erase, pts: at(e) }
      strokes.current.push(cur)
      repaint.current()
    }
    const move = (e: PointerEvent) => {
      if (!cur) return
      cur.pts.push(...at(e))
      repaint.current()
    }
    const up = () => (cur = null)
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTool(null)
    }
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    window.addEventListener("keydown", key)
    return () => {
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      window.removeEventListener("keydown", key)
    }
  }, [tool])

  const pick = (t: Tool) => {
    if (!used) {
      setUsed(true)
      window.umami?.track("picked-up-chalk")
    }
    setTool((old) => (old === t ? null : t))
  }

  return (
    <>
      <canvas ref={canvas} className="slate" aria-hidden="true" />
      {tool && <div ref={pad} className={`draw-pad ${tool === "eraser" ? "erasing" : ""}`} aria-hidden="true" />}
      <div className={`ledge ${rider ? "road" : ""} ${tool ? "in-hand" : ""}`}>
        {rider && <Rider />}
        {ready && (
          <div className="tray" role="toolbar" aria-label="Draw on the board">
            <span className="tray-hint">Draw on the board</span>
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`stick ${t.id}`}
                aria-label={t.name}
                aria-pressed={tool === t.id}
                title={t.name}
                onClick={() => pick(t.id)}
              />
            ))}
            {tool && (
              <button type="button" className="tray-done" onClick={() => setTool(null)}>
                Done
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
}
