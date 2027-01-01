"use client"

import { useEffect, useRef } from "react"
import { CHALK, HAND, chalk, handLine, pixelRatio } from "@/lib/chalk"

export type Series = { x: number[]; y: number[]; color: keyof typeof CHALK; label?: string; dots?: boolean; dashed?: boolean; labelDy?: number }
export type Axis = { min: number; max: number; ticks: { at: number; text: string }[]; label: string; log?: boolean }

/** A measured plot, drawn in chalk. Data in, no smoothing. */
export function ChalkPlot({ series, x, y, alt }: { series: Series[]; x: Axis; y: Axis; alt: string }) {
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
      const L = 62, R = w - (series.some((s) => s.label) ? 84 : 16), T = 38, B = h - 54
      const map = (a: Axis, v: number, lo: number, hi: number) => {
        const f = a.log ? Math.log10 : (q: number) => q
        return lo + ((f(v) - f(a.min)) / (f(a.max) - f(a.min))) * (hi - lo)
      }
      const X = (v: number) => map(x, v, L, R)
      const Y = (v: number) => map(y, v, B, T)
      c.strokeStyle = CHALK.white
      c.fillStyle = CHALK.white
      c.lineWidth = 1.8
      handLine(c, L, B, R, B, 1)
      handLine(c, L, B, L, T - 6, 2)
      c.font = `700 16px ${HAND}`
      c.textAlign = "center"
      for (const t of x.ticks) {
        handLine(c, X(t.at), B, X(t.at), B + 6, 3)
        c.fillText(t.text, X(t.at), B + 24)
      }
      c.fillText(x.label, (L + R) / 2, h - 7)
      c.textAlign = "right"
      for (const t of y.ticks) {
        handLine(c, L - 6, Y(t.at), L, Y(t.at), 4)
        c.fillText(t.text, L - 11, Y(t.at) + 5)
      }
      c.textAlign = "left"
      c.fillText(y.label, 6, 20)
      for (const s of series) {
        c.strokeStyle = c.fillStyle = CHALK[s.color]
        c.lineWidth = s.dashed ? 1.6 : 2.6
        c.setLineDash(s.dashed ? [7, 9] : [])
        c.beginPath()
        s.x.forEach((v, i) => (i ? c.lineTo(X(v), Y(s.y[i])) : c.moveTo(X(v), Y(s.y[i]))))
        c.stroke()
        c.setLineDash([])
        if (s.dots)
          s.x.forEach((v, i) => {
            c.beginPath()
            c.arc(X(v), Y(s.y[i]), 5.5, 0, 7)
            c.fill()
          })
        if (s.label) c.fillText(s.label, R + 8, Y(s.y[s.y.length - 1]) + 5 + (s.labelDy ?? 0))
      }
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    draw()
    document.fonts.load("700 16px Kalam").finally(draw)
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => ro.disconnect()
  }, [series, x, y])
  return <canvas ref={canvas} className="plot" role="img" aria-label={alt} />
}
