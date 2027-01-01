"use client"

import { useEffect, useRef, useState } from "react"
import { CHALK, HAND, chalk, handLine, pixelRatio } from "@/lib/chalk"
import { kickedIsing } from "@/lib/physics"

const PERIODS = 60

export function TimeCrystalBoard() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [eps, setEps] = useState(0.03)
  const [coupling, setCoupling] = useState(0.4)

  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    const env = kickedIsing(10, coupling, eps, PERIODS, 4)
    const draw = () => {
      const w = out.clientWidth
      const h = out.clientHeight
      if (!w || !h) return
      const dpr = pixelRatio()
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.lineCap = "round"
      c.lineJoin = "round"
      const left = 36
      const right = w - 8
      const mid = (h - 26) / 2
      const amp = mid - 12
      const x = (t: number) => left + 8 + ((right - left - 8) * t) / PERIODS
      c.strokeStyle = CHALK.dust
      c.lineWidth = 1.5
      handLine(c, left, mid, right, mid, 3)
      c.strokeStyle = CHALK.white
      c.lineWidth = 1.8
      handLine(c, left, 8, left, h - 26, 1)
      c.font = `700 17px ${HAND}`
      c.fillStyle = CHALK.white
      c.fillText("+1", 4, 20)
      c.fillText("\u22121", 4, h - 28)
      c.fillText("drive periods", right - 112, h - 6)
      for (let t = 0; t <= PERIODS; t++) {
        const v = (t % 2 ? -1 : 1) * env[t]
        c.strokeStyle = v > 0 ? CHALK.blue : CHALK.steel
        c.lineWidth = Math.max(2.2, (right - left) / PERIODS / 2.6)
        handLine(c, x(t), mid, x(t), mid - v * amp, t)
      }
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    draw()
    document.fonts.load("700 17px Kalam").finally(draw)
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => ro.disconnect()
  }, [eps, coupling])

  return (
    <figure className="crystal-board">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Spin autocorrelation after each drive period. It flips sign every period; with interactions on, the flipping persists, and with them off it drifts."
      />
      <div className="controls two">
        <label>
          <span>
            Interaction <output>{coupling.toFixed(2)}</output>
          </span>
          <input type="range" min={0} max={0.8} step={0.05} value={coupling} onChange={(e) => setCoupling(+e.target.value)} />
        </label>
        <label>
          <span>
            Pulse error <output>{(eps * 100).toFixed(0)}%</output>
          </span>
          <input type="range" min={0} max={0.1} step={0.01} value={eps} onChange={(e) => setEps(+e.target.value)} />
        </label>
      </div>
      <figcaption>
        A small kicked Ising ring, solved live: 10 spins, averaged over 4 disorder samples, periodic drive, no dephasing.
        Set the interaction to zero and the flip-flop drifts off beat.
      </figcaption>
    </figure>
  )
}
