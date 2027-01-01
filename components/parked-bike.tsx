"use client"

import { useEffect, useRef, useState } from "react"
import { LAMP, drawBike } from "@/lib/bike"
import { CHALK, HAND, chalk, handLine, pixelRatio, reducedMotion } from "@/lib/chalk"
import { REV_SECONDS, playRev, stopRev, throttle } from "@/lib/engine"
import { lamp } from "@/lib/lamp"

/** The bike as a measured drawing. Its headlamp lights the slate around it. */
export function ParkedBike() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [on, setOn] = useState(true)
  const lit = useRef(true)
  const kick = useRef<(rev?: boolean) => void>(() => {})

  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    let raf = 0
    let power = 0
    let rev = 0
    let revAt = -1e9
    let seen = false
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
      c.lineCap = "round"
      const scale = Math.min((w - 20) / 2340, (h - 74) / 1330)
      const ox = 430 * scale + Math.max(0, (w - 2340 * scale) / 2) * 0.4
      const oy = h - 62
      // ground and measurements
      c.strokeStyle = CHALK.dust
      c.lineWidth = 1.6
      handLine(c, ox - 400 * scale, oy + 2, ox + 1900 * scale, oy + 2, 3)
      const X = (mm: number) => ox + mm * scale
      c.strokeStyle = CHALK.steel
      c.fillStyle = CHALK.white
      const y = oy + 24
      handLine(c, X(0), y, X(1500), y, 5)
      for (const end of [0, 1500]) handLine(c, X(end), y - 8, X(end), y + 8, end + 1)
      c.font = `700 ${w < 520 ? 15 : 18}px ${HAND}`
      c.textAlign = "center"
      c.fillText("1500 mm", X(750), y + 26)
      c.fillText("16\u2033", X(0), y + 30)
      c.fillText("19\u2033", X(1500), y + 30)
      const shake = rev > 0.02 ? Math.sin(last * 0.075) * 5 * rev : 0
      drawBike(c, { scale, at: [ox, oy], lamp: power, shake, squat: rev * 6 })
      const box = out.getBoundingClientRect()
      const top = box.top + window.scrollY
      chalk(mask, out, dpr, [box.left, top])
      lamp.set(box.left + X(LAMP[0]), top + oy - LAMP[1] * scale, power * (1 + rev * 0.5), Math.max(260, window.innerWidth * 0.42))
    }

    const tick = (t: number) => {
      const dt = Math.min(0.04, (t - last) / 1000 || 0.016)
      last = t
      const to = lit.current && seen ? 1 : 0
      power += (to - power) * Math.min(1, dt * (to ? 7 : 11))
      if (Math.abs(to - power) < 0.01 || reducedMotion()) power = to
      // shakes with the engine you hear
      const since = (t - revAt) / 1000
      rev = since < REV_SECONDS ? Math.max(0.04, throttle(Math.max(0, since))) : 0
      draw()
      raf = power !== to || rev > 0 ? requestAnimationFrame(tick) : 0
    }
    kick.current = (r) => {
      if (r) {
        playRev()
        window.umami?.track("revved-the-bike")
        if (!reducedMotion()) revAt = performance.now()
      }
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting
        kick.current()
      },
      { threshold: 0.35 },
    )
    io.observe(out)
    const ro = new ResizeObserver(() => kick.current())
    ro.observe(out)
    ro.observe(document.body)
    document.fonts.load("700 18px Kalam").finally(() => kick.current())
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      stopRev()
      lamp.set(0, 0, 0, 600)
    }
  }, [])

  return (
    <figure className="parked">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Side-on chalk drawing of a Royal Enfield Super Meteor 650 with its wheelbase and wheel sizes marked."
      />
      <div className="controls">
        <button
          type="button"
          aria-pressed={on}
          onClick={() => {
            lit.current = !on
            setOn(!on)
            kick.current()
          }}
        >
          {on ? "Headlight off" : "Headlight on"}
        </button>
        <button type="button" onClick={() => kick.current(true)}>
          Rev it
        </button>
      </div>
    </figure>
  )
}
