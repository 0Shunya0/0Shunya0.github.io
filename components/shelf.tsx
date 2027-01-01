"use client"

import { useEffect, useRef, useState } from "react"
import { CHALK, HAND, chalk, handLine, pixelRatio } from "@/lib/chalk"

const TONES = [CHALK.steel, CHALK.white, CHALK.pink, CHALK.blue, CHALK.lamp, CHALK.white, CHALK.steel, CHALK.blue]
const BOOK = 52
const ROW = 268

/** Plain hand-lettered spines, on as many shelves as the width needs. Titles only, no cover art. */
export function Shelf({ titles }: { titles: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [rows, setRows] = useState(1)
  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    const draw = () => {
      const w = out.clientWidth
      if (!w) return
      const perRow = Math.max(3, Math.floor((w - 44) / BOOK))
      const need = Math.ceil(titles.length / perRow)
      setRows(need)
      const each = Math.ceil(titles.length / need)
      const h = need * ROW
      const dpr = Math.min(1.75, pixelRatio())
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.lineCap = "round"
      const bw = Math.min(BOOK + 10, (w - 64) / each)
      for (let row = 0; row < need; row++) {
        const floor = (row + 1) * ROW - 14
        const books = titles.slice(row * each, (row + 1) * each)
        let x = 8
        books.forEach((title, j) => {
          const i = row * each + j
          const tall = ROW - 44 - ((i * 37) % 31)
          const lean = j === books.length - 1 ? 0.1 : 0
          c.save()
          c.translate(x + (lean ? 12 : 0), floor)
          c.rotate(lean)
          c.globalAlpha = 0.28
          c.fillStyle = TONES[i % TONES.length]
          c.fillRect(0, -tall, bw - 5, tall)
          c.globalAlpha = 1
          c.strokeStyle = CHALK.white
          c.lineWidth = 1.8
          handLine(c, 0, 0, 0, -tall, i)
          handLine(c, 0, -tall, bw - 5, -tall, i + 2)
          handLine(c, bw - 5, -tall, bw - 5, 0, i + 4)
          handLine(c, 4, -tall + 14, bw - 9, -tall + 14, i + 6)
          c.translate((bw - 5) / 2, -13)
          c.rotate(-Math.PI / 2)
          c.fillStyle = CHALK.white
          let size = 21
          do c.font = `700 ${size--}px ${HAND}`
          while (c.measureText(title).width > tall - 36 && size > 11)
          c.textBaseline = "middle"
          c.fillText(title, 0, 3)
          c.restore()
          x += bw
        })
        c.strokeStyle = CHALK.dust
        c.lineWidth = 3
        handLine(c, 2, floor + 4, Math.min(w - 4, x + 30), floor + 4, 2 + row)
      }
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    draw()
    document.fonts.load("700 20px Kalam").finally(draw)
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => ro.disconnect()
  }, [titles])
  return (
    <canvas
      ref={canvas}
      className="shelf"
      style={{ height: rows * ROW }}
      role="img"
      aria-label={`A chalk bookshelf: ${titles.join(", ")}.`}
    />
  )
}
