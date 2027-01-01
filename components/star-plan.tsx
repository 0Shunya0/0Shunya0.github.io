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
    let goal = 4
    let n = reducedMotion() ? goal : 1 // how many squares are out; fractional while one swings into place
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
      const step = Math.PI / 2 / n
      // the squares themselves, as construction lines
      c.strokeStyle = CHALK.steel
      for (let i = 0; i < n; i++) {
        c.globalAlpha = 0.75
        c.lineWidth = 1.5
        star(c, x, y, size, 1, 0, Math.min(i, n - 1) * step)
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
      n += (goal - n) * (1 - Math.exp(-Math.min(0.05, (t - last) / 1000) * 5))
      if (Math.abs(goal - n) < 0.004) n = goal
      last = t
      draw()
      raf = n === goal ? 0 : requestAnimationFrame(tick)
    }
    const run = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    go.current = (next) => {
      goal = next
      if (reducedMotion()) n = goal
      seen = true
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

/** The pillar on its lathe: drag it and it turns, then runs down. */
export function Pillar() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    const calm = reducedMotion()
    let turn = 0
    let speed = 0 // radians per second
    let held = false
    let raf = 0
    let last = 0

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
      // room for the capital's corners as they swing past
      const tall = Math.min(h - 10, ((w - 8) / 72) * 100)
      pillar(c, w / 2, (h - tall) / 2, tall, turn)
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      if (!held) {
        turn += speed * dt
        speed *= Math.exp(-dt * 1.3)
        // settle with a flat face to the front
        if (Math.abs(speed) < 0.5) {
          const rest = Math.round(turn / (Math.PI / 2)) * (Math.PI / 2)
          speed *= Math.exp(-dt * 6)
          turn += (rest - turn) * (1 - Math.exp(-dt * 3))
          if (Math.abs(rest - turn) < 0.002) {
            turn = rest
            speed = 0
          }
        }
      }
      draw()
      const still = !held && speed === 0
      raf = still ? 0 : requestAnimationFrame(tick)
    }
    const run = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    let x0 = 0
    let t0 = 0
    const down = (e: PointerEvent) => {
      held = true
      speed = 0
      x0 = e.clientX
      t0 = e.timeStamp
      out.setPointerCapture(e.pointerId)
      run()
    }
    const move = (e: PointerEvent) => {
      if (!held) return
      const d = (e.clientX - x0) / (out.clientWidth * 0.3)
      const dt = Math.max(0.008, (e.timeStamp - t0) / 1000)
      turn += d
      speed = calm ? 0.001 : Math.max(-9, Math.min(9, speed * 0.6 + (d / dt) * 0.4))
      x0 = e.clientX
      t0 = e.timeStamp
    }
    const up = (e: PointerEvent) => {
      if (!held) return
      held = false
      if (e.timeStamp - t0 > 90) speed = 0.001 // held still before letting go
      run()
    }
    const key = (e: KeyboardEvent) => {
      const way = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
      if (!way) return
      e.preventDefault()
      if (calm) {
        turn += (way * Math.PI) / 8
        draw()
      } else {
        speed = way * 2.6
        run()
      }
    }
    out.addEventListener("pointerdown", down)
    out.addEventListener("pointermove", move)
    out.addEventListener("pointerup", up)
    out.addEventListener("pointercancel", up)
    out.addEventListener("keydown", key)

    // one slow turn when it first comes into view, so it is clear that it turns
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        if (calm) return
        speed = 2.4
        run()
      },
      { threshold: 0.5 },
    )
    io.observe(out)
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      out.removeEventListener("pointerdown", down)
      out.removeEventListener("pointermove", move)
      out.removeEventListener("pointerup", up)
      out.removeEventListener("pointercancel", up)
      out.removeEventListener("keydown", key)
    }
  }, [])
  return (
    <canvas
      ref={canvas}
      className="pillar"
      tabIndex={0}
      role="img"
      aria-label="Chalk drawing of a lathe-turned Hoysala pillar: stacked rings and swells between a square capital and a square base. Drag it, or use the left and right arrow keys, to turn it."
    />
  )
}
