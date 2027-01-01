"use client"

import { useEffect, useRef, useState } from "react"
import { CHALK, HAND, chalk, handLine, pixelRatio, reducedMotion } from "@/lib/chalk"
import { ROWS, SITES as N, StringRun } from "@/lib/string-run"

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

export function StringBoard({ plain = false }: { plain?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [mass, setMass] = useState(0.5)
  const restart = useRef<(m: number) => void>(() => {})

  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    const run = new StringRun()
    const f = run.field
    const q = run.charge
    const fieldImg = document.createElement("canvas")
    fieldImg.width = N - 1
    fieldImg.height = ROWS
    const chargeImg = document.createElement("canvas")
    chargeImg.width = N
    chargeImg.height = ROWS
    const fc = fieldImg.getContext("2d")!
    const qc = chargeImg.getContext("2d")!
    const blue = rgb(CHALK.steel)
    const plus = rgb(CHALK.lamp)
    const pink = rgb(CHALK.pink)
    let row = 0
    let raf = 0
    let visible = false
    let fontsReady = false

    const advance = () => {
      run.next()
      const y = ROWS - 1 - row
      const fd = fc.createImageData(N - 1, 1)
      for (let n = 0; n < N - 1; n++) {
        fd.data.set([...blue, Math.min(255, 235 * Math.abs(f[n]) ** 0.55)], n * 4)
      }
      fc.putImageData(fd, 0, y)
      const qd = qc.createImageData(N, 1)
      for (let n = 0; n < N; n++) {
        qd.data.set([...(q[n] > 0 ? plus : pink), Math.min(255, 250 * Math.abs(q[n]) ** 0.8)], n * 4)
      }
      qc.putImageData(qd, 0, y)
      row++
    }

    const draw = () => {
      const w = out.clientWidth
      const h = out.clientHeight
      if (!w || !h) return
      const dpr = Math.min(1.75, pixelRatio())
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      const left = 34
      const right = w - 12
      const top = 26
      const bottom = h - 42
      const gap = (right - left) / (N - 1)
      const rowH = (bottom - top) / ROWS
      const front = bottom - (row - 1) * rowH

      c.imageSmoothingEnabled = true
      c.save()
      c.beginPath()
      c.rect(left - gap / 2, front, right - left + gap, bottom - front)
      c.clip()
      c.drawImage(fieldImg, left, top, gap * (N - 1), bottom - top)
      c.drawImage(chargeImg, left - gap / 2, top, gap * N, bottom - top)
      c.restore()

      // the lattice as it is now, riding the front of the history
      c.lineCap = "round"
      for (let n = 0; n < N - 1; n++) {
        const s = Math.min(1, Math.abs(f[n]))
        c.globalAlpha = 0.35 + 0.65 * s
        c.strokeStyle = s > 0.06 ? CHALK.steel : CHALK.dust
        c.lineWidth = 1.2 + 6 * s
        handLine(c, left + n * gap + 4, front, left + (n + 1) * gap - 4, front, n)
      }
      c.globalAlpha = 1
      for (let n = 0; n < N; n++) {
        const s = Math.min(1, Math.abs(q[n]))
        c.fillStyle = s < 0.08 ? CHALK.white : q[n] > 0 ? CHALK.lamp : CHALK.pink
        c.beginPath()
        c.arc(left + n * gap, front, 2.4 + 6.5 * Math.sqrt(s), 0, 7)
        c.fill()
      }

      c.strokeStyle = CHALK.white
      c.fillStyle = CHALK.white
      c.lineWidth = 1.8
      const ax = 12
      handLine(c, ax, bottom, ax, top - 6, 2)
      handLine(c, ax, top - 6, ax - 5, top + 3, 3)
      handLine(c, ax, top - 6, ax + 5, top + 3, 4)
      handLine(c, left, h - 24, left + 96, h - 24, 5)
      handLine(c, left + 96, h - 24, left + 88, h - 29, 6)
      handLine(c, left + 96, h - 24, left + 88, h - 19, 7)
      c.font = `700 18px ${HAND}`
      c.fillText("space", left + 106, h - 17)
      c.fillText("time", ax + 10, top - 4)
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }

    const tick = () => {
      raf = 0
      if (row >= ROWS || !visible || !fontsReady) return
      advance()
      draw()
      raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    restart.current = (m) => {
      run.restart(m)
      fc.clearRect(0, 0, N, ROWS)
      qc.clearRect(0, 0, N, ROWS)
      row = 0
      advance()
      if (reducedMotion()) {
        while (row < ROWS) advance()
        draw()
      } else wake()
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) wake()
    })
    const ro = new ResizeObserver(draw)
    restart.current(0.5)
    document.fonts.load("700 18px Kalam").finally(() => {
      fontsReady = true
      draw()
      wake()
    })
    io.observe(out)
    ro.observe(out)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
    }
  }, [])

  return (
    <figure className="string-board">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Space-time diagram of an electric field string between a particle and an antiparticle. With light fermions the string breaks and spreads out; with heavy fermions it stays intact."
      />
      <div className="controls">
        <label>
          <span>
            Fermion mass <output>{mass.toFixed(2)}</output>
          </span>
          <input
            type="range"
            min={0}
            max={4}
            step={0.25}
            value={mass}
            onChange={(e) => {
              const m = Number(e.target.value)
              setMass(m)
              restart.current(m)
            }}
          />
          <span className="ends">
            <span>string breaks</span>
            <span>string holds</span>
          </span>
        </label>
        <button type="button" onClick={() => restart.current(mass)}>
          Run again
        </button>
      </div>
      <figcaption>
        A <b className="y">particle</b> and <b className="p">antiparticle</b> joined by a string of{" "}
        <b className="b">electric field</b>, in the lattice Schwinger model. Solved live
        in your browser with the full quantum state: 18 sites, 48,620 amplitudes, minus what the empty vacuum does on its own.{" "}
        {!plain && <a href="/notes/string-breaking">How it works, and how I checked it</a>}
      </figcaption>
    </figure>
  )
}
