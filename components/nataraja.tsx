"use client"

import { useEffect, useRef, useState } from "react"
import { CHALK, chalk, handLine, pixelRatio, reducedMotion } from "@/lib/chalk"
import type { NatarajaScene } from "@/lib/nataraja-scene"

/** The measured drawing the figure stands on: eight units by eight, its diagonals and a circle. */
function construction(out: HTMLCanvasElement) {
  const w = out.clientWidth
  const h = out.clientHeight
  if (!w || !h) return
  const dpr = pixelRatio()
  const mask = document.createElement("canvas")
  mask.width = Math.round(w * dpr)
  mask.height = Math.round(h * dpr)
  const c = mask.getContext("2d")!
  c.scale(dpr, dpr)
  c.lineCap = "round"
  // same framing as the camera in lib/nataraja-scene.ts
  const tan = Math.tan((24 * Math.PI) / 360)
  const far = Math.max(1.36 / tan, 1.3 / ((tan * w) / h)) + 0.25
  const unit = h / 2 / (tan * far)
  const cx = w / 2
  const cy = h / 2 - 0.1 * unit
  c.strokeStyle = CHALK.steel
  c.globalAlpha = 0.5
  c.lineWidth = 1.5
  for (let i = -4; i <= 4; i++) {
    const at = (i / 4) * 1.16 * unit
    handLine(c, cx + at, cy - 1.22 * unit, cx + at, cy + 1.2 * unit, i + 9)
    handLine(c, cx - 1.22 * unit, cy + at, cx + 1.22 * unit, cy + at, i + 31)
  }
  c.globalAlpha = 0.6
  const d = 1.16 * unit
  handLine(c, cx - d, cy - d, cx + d, cy + d, 3)
  handLine(c, cx + d, cy - d, cx - d, cy + d, 7)
  c.beginPath()
  c.arc(cx, cy, 0.58 * unit, 0, Math.PI * 2)
  c.stroke()
  const box = out.getBoundingClientRect()
  chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
}

export function Nataraja() {
  const grid = useRef<HTMLCanvasElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState<boolean | null>(null)

  useEffect(() => {
    let dead = false
    let scene: NatarajaScene | null = null
    Promise.all([
      import("@/lib/nataraja-scene"),
      fetch("/nataraja.bin").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("model")))),
    ])
      .then(([m, data]) => {
        if (dead || !canvas.current) return
        scene = new m.NatarajaScene(canvas.current, data, reducedMotion())
        setLive(true)
      })
      .catch(() => {
        if (!dead) setLive(false)
      })
    const draw = () => grid.current && construction(grid.current)
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(grid.current!)
    return () => {
      dead = true
      ro.disconnect()
      scene?.dispose()
    }
  }, [])

  return (
    <div className="bronze">
      <canvas ref={grid} aria-hidden="true" />
      {live === false ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/nataraja.webp" alt="Chalk drawing of a dancing Nataraja inside a ring of flames." />
      ) : (
        <canvas
          ref={canvas}
          tabIndex={0}
          role="img"
          aria-label="Chalk drawing of a dancing Nataraja inside a ring of flames, after the Chola bronzes. Drag, or use the left and right arrow keys, to turn it."
        />
      )}
    </div>
  )
}
