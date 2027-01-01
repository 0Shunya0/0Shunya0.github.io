"use client"

import { useEffect, useRef, useState } from "react"
import { lotus, pillar, star } from "@/lib/carving"
import { CHALK, chalk, pixelRatio, reducedMotion } from "@/lib/chalk"

const TAU = Math.PI * 2

/** Turn a square about its centre and the outline becomes the plan of a Hoysala shrine. */
export function StarPlan() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const go = useRef<(n: number) => void>(() => {})
  const [squares, setSquares] = useState(4)

  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    let n = 4
    let k = reducedMotion() ? 1 : 0
    let raf = 0
    let last = 0
    let seen = false

    const draw = () => {
      const w = out.clientWidth
      const h = out.clientHeight
      if (!w || !h) return
      const dpr = Math.min(1.75, pixelRatio())
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.lineCap = c.lineJoin = "round"
      const size = Math.min(w, h) / 2 - 6
      const x = w / 2
      const y = h / 2
      const ease = k * k * (3 - 2 * k)
      const step = (Math.PI / 2 / n) * ease
      // the squares themselves, as construction lines
      c.strokeStyle = CHALK.steel
      for (let i = 0; i < n; i++) {
        c.globalAlpha = 0.75
        c.lineWidth = 1.5
        star(c, x, y, size, 1, 0, i * step)
        c.stroke()
      }
      c.globalAlpha = 0.5
      c.beginPath()
      c.arc(x, y, size, 0, TAU)
      c.stroke()
      // the wall, then the tower stepping in above it
      c.strokeStyle = CHALK.white
      for (let i = 0; i < 6; i++) {
        c.globalAlpha = 1 - i * 0.07
        c.lineWidth = i ? 1.9 : 3.6
        star(c, x, y, size * (1 - i * 0.115), n, step)
        if (!i) {
          c.save()
          c.globalAlpha = 0.1
          c.fillStyle = CHALK.white
          c.fill()
          c.restore()
        }
        c.stroke()
      }
      c.globalAlpha = 1
      c.strokeStyle = CHALK.lamp
      c.lineWidth = 1.8
      lotus(c, x, y, size * 0.13, size * 0.27, 16)
      c.beginPath()
      c.arc(x, y, size * 0.11, 0, TAU)
      c.stroke()
      c.fillStyle = CHALK.lamp
      c.beginPath()
      c.arc(x, y, size * 0.022, 0, TAU)
      c.fill()
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    const tick = (t: number) => {
      k = Math.min(1, k + Math.min(0.05, (t - last) / 1000) / 1.5)
      last = t
      draw()
      raf = k < 1 ? requestAnimationFrame(tick) : 0
    }
    const run = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    go.current = (next) => {
      n = next
      if (!reducedMotion()) k = 0
      run()
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !seen) {
          seen = true
          run()
        }
      },
      { threshold: 0.4 },
    )
    io.observe(out)
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
    }
  }, [])

  return (
    <figure className="plan">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${squares} squares turned about one centre, leaving a star with ${squares * 4} points. Smaller copies step inward to a lotus.`}
      />
      <div className="controls">
        <label>
          <span>
            Squares <output>{squares}</output>, so <output>{squares * 4}</output> points
          </span>
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={squares}
            onChange={(e) => {
              setSquares(+e.target.value)
              go.current(+e.target.value)
            }}
          />
        </label>
      </div>
    </figure>
  )
}

export function Pillar() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    const draw = () => {
      const w = out.clientWidth
      const h = out.clientHeight
      if (!w || !h) return
      const dpr = pixelRatio()
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.lineCap = c.lineJoin = "round"
      const tall = Math.min(h - 10, ((w - 10) / 50) * 100)
      pillar(c, w / 2, (h - tall) / 2, tall)
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => ro.disconnect()
  }, [])
  return <canvas ref={canvas} className="pillar" role="img" aria-label="Chalk drawing of a lathe-turned Hoysala pillar: stacked rings and swells between a square capital and a square base." />
}
