"use client"

import { useEffect, useRef } from "react"
import { LAMP, drawBike } from "@/lib/bike"
import { playRev } from "@/lib/engine"
import { chalk, pixelRatio, reducedMotion } from "@/lib/chalk"

const HALF = 250 // canvas half-width: room for the beam on either side

/** Rides along the ledge as the page scrolls. Left edge is the top, right edge the end. */
export function Rider() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const out = canvas.current!
    const hit = button.current!
    const mask = document.createElement("canvas")
    const still = reducedMotion()
    let raf = 0
    let last = 0
    let x = -1 // where the bike is, px
    let v = 0
    let roll = 0
    let facing: 1 | -1 = 1
    let pitch = 0
    let pitchV = 0
    let rev = 0

    const size = () => {
      const small = window.innerWidth < 720
      return { scale: small ? 0.041 : 0.057, h: small ? 92 : 124, road: small ? 11 : 14 }
    }
    const goal = () => {
      const { scale } = size()
      const ledge = out.parentElement!
      const tray = ledge.querySelector<HTMLElement>(".tray")
      const min = 340 * scale + 14
      const max = (tray ? tray.offsetLeft : ledge.clientWidth) - 1860 * scale - 20
      const room = document.documentElement.scrollHeight - window.innerHeight
      const t = still || room <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / room))
      return min + Math.max(0, max - min) * t
    }

    const draw = () => {
      const { scale, h, road } = size()
      const dpr = pixelRatio()
      mask.width = HALF * 2 * dpr
      mask.height = h * dpr
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      // turning round pivots on the middle of the bike, not the back wheel
      const mid = 750 * scale
      const ox = HALF - facing * mid
      const oy = h - road
      const lx = ox + facing * LAMP[0] * scale
      const ly = oy - LAMP[1] * scale
      const glow = c.createRadialGradient(lx, ly, 2, lx, ly, HALF * 0.72)
      const a = Math.min(0.75, 0.34 + rev * 0.4)
      glow.addColorStop(0, `rgba(255,196,107,${a})`)
      glow.addColorStop(1, "rgba(255,196,107,0)")
      c.fillStyle = glow
      c.beginPath()
      c.moveTo(lx, ly - 3)
      c.lineTo(lx + facing * HALF, ly - 20)
      c.lineTo(lx + facing * HALF, oy)
      c.lineTo(lx + facing * 46, oy)
      c.lineTo(lx, ly + 4)
      c.fill()
      drawBike(c, {
        scale,
        at: [ox, oy],
        facing,
        rider: true,
        roll,
        pitch,
        squat: Math.max(0, pitch) * 190,
        shake: rev > 0.02 ? Math.sin(last * 0.09) * 14 * rev : 0,
      })
      chalk(mask, out, dpr)
      out.style.width = `${HALF * 2}px`
      out.style.height = `${h}px`
      out.style.transform = `translateX(${x + mid - HALF}px)`
      hit.style.transform = `translateX(${x - 330 * scale}px)`
      hit.style.width = `${2180 * scale}px`
      hit.style.height = `${h - road}px`
      hit.style.bottom = `${road}px`
    }

    const tick = (t: number) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016)
      last = t
      const to = goal()
      if (x < 0 || still) {
        x = to
        v = 0
      }
      const before = v
      v += ((to - x) * 46 - v * 12.5) * dt
      x += v * dt
      if (Math.abs(v) > 14) facing = v > 0 ? 1 : -1
      const { scale } = size()
      roll += (facing * v * dt) / (327 * scale) // distance over wheel radius
      // the body as a damped spring, pushed by acceleration
      const push = ((v - before) / dt) * facing * 0.0011
      pitchV += (-(pitch - Math.max(-0.07, Math.min(0.15, push))) * 260 - pitchV * 20) * dt
      pitch += pitchV * dt
      rev = Math.max(0, rev - dt * 1.5)
      draw()
      const busy = Math.abs(to - x) > 0.3 || Math.abs(v) > 1 || Math.abs(pitch) > 0.002 || rev > 0
      raf = busy && !still ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const blip = () => {
      rev = 1
      playRev(0.26)
      window.umami?.track("revved-the-bike")
      wake()
    }

    wake()
    window.addEventListener("scroll", wake, { passive: true })
    const ro = new ResizeObserver(wake)
    ro.observe(document.body)
    ro.observe(out.parentElement!)
    hit.addEventListener("click", blip)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", wake)
      ro.disconnect()
      hit.removeEventListener("click", blip)
    }
  }, [])

  return (
    <>
      <canvas ref={canvas} className="rider" aria-hidden="true" />
      <button ref={button} type="button" className="rider-hit" aria-label="Rev the engine" title="Rev it" />
    </>
  )
}
