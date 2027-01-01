"use client"

import { useEffect, useRef, useState } from "react"
import { CHALK, HAND, chalk, handLine, pixelRatio, reducedMotion } from "@/lib/chalk"

export type Book = { title: string; by: string; about: string }

const TONES = [CHALK.steel, CHALK.white, CHALK.pink, CHALK.blue, CHALK.lamp, CHALK.white, CHALK.steel, CHALK.blue]
const BOOK = 52
const ROW = 282

type Spot = { x: number; floor: number; tall: number; wide: number; lean: number; row: number }

/** Where every book stands, on as many shelves as the width needs. */
function arrange(count: number, w: number) {
  const perRow = Math.max(3, Math.floor((w - 44) / BOOK))
  const rows = Math.ceil(count / perRow)
  const each = Math.ceil(count / rows)
  const step = Math.min(BOOK + 10, (w - 64) / each)
  const spots = Array.from({ length: count }, (_, i): Spot => {
    const row = Math.floor(i / each)
    const last = i === count - 1 || (i + 1) % each === 0
    return { x: 8 + (i % each) * step + (last ? 12 : 0), floor: (row + 1) * ROW - 14, tall: ROW - 58 - ((i * 37) % 31), wide: step - 5, lean: last ? 0.1 : 0, row }
  })
  return { rows, spots }
}

/** Hand-lettered spines, titles only. Point at a book and it slides up; pick one and it opens. */
export function Shelf({ books }: { books: Book[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const keys = useRef<(HTMLButtonElement | null)[]>([])
  const over = useRef(-1)
  const picked = useRef(-1)
  const wake = useRef(() => {})
  const [layout, setLayout] = useState<ReturnType<typeof arrange>>({ rows: 1, spots: [] })
  const [open, setOpen] = useState(-1)
  const [tab, setTab] = useState(0)

  useEffect(() => {
    const out = canvas.current!
    const mask = document.createElement("canvas")
    const lift = books.map(() => 0)
    const tip = books.map(() => 0)
    const calm = reducedMotion()
    let now = arrange(books.length, 600)
    let raf = 0
    let last = 0

    const draw = () => {
      const w = out.clientWidth
      if (!w) return
      const h = now.rows * ROW
      const dpr = Math.min(1.75, pixelRatio())
      mask.width = Math.round(w * dpr)
      mask.height = Math.round(h * dpr)
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.lineCap = "round"
      now.spots.forEach((b, i) => {
        c.save()
        c.translate(b.x, b.floor - lift[i])
        c.rotate(b.lean * (1 - Math.min(1, lift[i] / 14)) + tip[i])
        c.globalAlpha = 0.28 + Math.min(0.3, lift[i] * 0.012)
        c.fillStyle = TONES[i % TONES.length]
        c.fillRect(0, -b.tall, b.wide, b.tall)
        c.globalAlpha = 1
        c.strokeStyle = CHALK.white
        c.lineWidth = 1.8
        handLine(c, 0, 0, 0, -b.tall, i)
        handLine(c, 0, -b.tall, b.wide, -b.tall, i + 2)
        handLine(c, b.wide, -b.tall, b.wide, 0, i + 4)
        if (lift[i] > 1) handLine(c, 0, 0, b.wide, 0, i + 5)
        handLine(c, 4, -b.tall + 14, b.wide - 4, -b.tall + 14, i + 6)
        c.translate(b.wide / 2, -13)
        c.rotate(-Math.PI / 2)
        c.fillStyle = CHALK.white
        let size = 21
        do c.font = `700 ${size--}px ${HAND}`
        while (c.measureText(books[i].title).width > b.tall - 36 && size > 11)
        c.textBaseline = "middle"
        c.fillText(books[i].title, 0, 3)
        c.restore()
      })
      for (let row = 0; row < now.rows; row++) {
        const end = now.spots.filter((b) => b.row === row).at(-1)!
        c.strokeStyle = CHALK.dust
        c.lineWidth = 3
        handLine(c, 2, end.floor + 4, Math.min(w - 4, end.x + end.wide + 24), end.floor + 4, 2 + row)
      }
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }

    const tick = (t: number) => {
      const k = calm ? 1 : 1 - Math.exp(-Math.min(0.05, (t - last) / 1000) * 14)
      last = t
      let busy = false
      const ease = (list: number[], i: number, to: number, near: number) => {
        list[i] += (to - list[i]) * k
        if (Math.abs(to - list[i]) < near) list[i] = to
        else busy = true
      }
      books.forEach((_, i) => {
        ease(lift, i, i === picked.current ? 34 : i === over.current ? 15 : 0, 0.2)
        // the next book leans into the gap
        const gap = i - 1 === picked.current && now.spots[i]?.row === now.spots[i - 1]?.row && !now.spots[i].lean
        ease(tip, i, gap ? -0.035 : 0, 0.0006)
      })
      draw()
      raf = busy ? requestAnimationFrame(tick) : 0
    }
    wake.current = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const place = () => {
      if (!out.clientWidth) return
      now = arrange(books.length, out.clientWidth)
      setLayout(now)
      draw()
    }
    place()
    document.fonts.load("700 20px Kalam").finally(draw)
    const ro = new ResizeObserver(place)
    ro.observe(out)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [books])

  const point = (i: number) => {
    over.current = i
    wake.current()
  }
  const pick = (i: number) => {
    const next = open === i ? -1 : i
    picked.current = next
    setOpen(next)
    setTab(i)
    wake.current()
  }

  return (
    <>
      <div className="shelf" role="group" aria-label="Bookshelf">
        <canvas ref={canvas} style={{ height: layout.rows * ROW }} aria-hidden="true" />
        {layout.spots.map((b, i) => (
          <button
            key={books[i].title}
            ref={(el) => {
              keys.current[i] = el
            }}
            type="button"
            tabIndex={i === tab ? 0 : -1}
            aria-pressed={open === i}
            aria-label={books[i].title}
            style={{ left: b.x, top: b.floor - b.tall - 30, width: b.wide + 5, height: b.tall + 30 }}
            onPointerEnter={(e) => e.pointerType === "mouse" && point(i)}
            onPointerLeave={() => point(-1)}
            onFocus={() => point(i)}
            onBlur={() => point(-1)}
            onClick={() => pick(i)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
              const to = i + step
              if (!step || to < 0 || to >= books.length) return
              e.preventDefault()
              setTab(to)
              keys.current[to]?.focus()
            }}
          />
        ))}
      </div>
      <div aria-live="polite">
        {open < 0 ? <p className="caption">Pick a book to open it.</p> : <OpenBook key={open} book={books[open]} />}
      </div>
    </>
  )
}

function OpenBook({ book }: { book: Book }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const out = canvas.current!
    // on a phone the book can open below the screen
    out.parentElement!.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" })
    const mask = document.createElement("canvas")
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
      const m = (out.nextElementSibling as HTMLElement).offsetWidth // the spine, where the two columns meet
      // two pages falling away from the spine, and the edges of the ones below
      const page = (side: number, drop: number, inset: number) => {
        const wide = side < 0 ? m : w - m
        const edge = m + side * (wide - 6 - inset)
        c.beginPath()
        c.moveTo(m, 20 + drop)
        c.bezierCurveTo(m + side * wide * 0.3, 2 + drop, m + side * wide * 0.7, 8 + drop, edge, 12 + drop)
        c.lineTo(edge, h - 26 + drop)
        c.bezierCurveTo(m + side * wide * 0.7, h - 32 + drop, m + side * wide * 0.3, h - 36 + drop, m, h - 16 + drop)
        c.closePath()
      }
      for (const side of [-1, 1]) {
        page(side, 0, 8)
        c.globalAlpha = 0.1
        c.fillStyle = CHALK.blue
        c.fill()
        c.globalAlpha = 1
        c.strokeStyle = CHALK.white
        c.lineWidth = 2
        c.stroke()
        for (const d of [1, 2]) {
          const wide = side < 0 ? m : w - m
          const edge = m + side * (wide - 14 + d * 4)
          c.globalAlpha = 0.6
          c.lineWidth = 1.4
          c.beginPath()
          c.moveTo(edge, 14 + d * 3)
          c.lineTo(edge, h - 26 + d * 4)
          c.bezierCurveTo(m + side * wide * 0.7, h - 32 + d * 4, m + side * wide * 0.3, h - 36 + d * 4, m, h - 16 + d * 4)
          c.stroke()
        }
      }
      const box = out.getBoundingClientRect()
      chalk(mask, out, dpr, [box.left, box.top + window.scrollY])
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(out)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="open-book">
      <canvas ref={canvas} aria-hidden="true" />
      <p>
        <strong>{book.title}</strong>
        {book.by}
      </p>
      <p>{book.about}</p>
    </div>
  )
}
