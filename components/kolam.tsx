"use client"

import { useEffect, useRef } from "react"
import { kolam } from "@/lib/carving"
import { CHALK, chalk, pixelRatio } from "@/lib/chalk"

/** The line drawn at the threshold of a house in the south, here at the top of a section. */
export function Kolam() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const out = canvas.current!
    const draw = () => {
      const w = out.clientWidth
      const h = out.clientHeight
      const dpr = pixelRatio()
      const mask = document.createElement("canvas")
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.lineCap = c.lineJoin = "round"
      c.strokeStyle = CHALK.white
      c.fillStyle = CHALK.lamp
      c.lineWidth = 2.1
      const step = 30
      kolam(c, step * 0.6, h / 2, step, Math.floor((w - step * 1.2) / step))
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    draw()
  }, [])
  return <canvas ref={canvas} className="kolam" aria-hidden="true" />
}
