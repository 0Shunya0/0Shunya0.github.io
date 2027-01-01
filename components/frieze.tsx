"use client"

import { useEffect, useRef } from "react"
import { beads, creeper, petals } from "@/lib/carving"
import { CHALK, chalk, handLine } from "@/lib/chalk"

/** A carved course between two boards: beads, a running creeper, lotus petals. */
export function Frieze() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    let drawn = 0
    const draw = () => {
      const w = out.clientWidth
      const h = out.clientHeight
      if (!w || w === drawn) return
      drawn = w
      const dpr = Math.min(1.5, window.devicePixelRatio || 1)
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.lineCap = c.lineJoin = "round"
      c.strokeStyle = c.fillStyle = CHALK.dust
      const u = h / 84
      c.globalAlpha = 0.8
      beads(c, 0, w, 6 * u, 11 * u, 1.9 * u)
      c.lineWidth = 1.5
      handLine(c, 0, 14 * u, w, 14 * u, 2)
      c.globalAlpha = 1
      creeper(c, 0, w, 36 * u, 36 * u)
      c.globalAlpha = 0.8
      c.lineWidth = 1.5
      handLine(c, 0, 58 * u, w, 58 * u, 5)
      c.lineWidth = 1.5
      petals(c, 0, w, 61 * u, 20 * u)
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => ro.disconnect()
  }, [])
  return <canvas ref={canvas} className="frieze" aria-hidden="true" />
}
