"use client"

import { useEffect, useRef, type ElementType, type ReactNode } from "react"
import { chalk, pixelRatio, reducedMotion } from "@/lib/chalk"

const PAD = 30

type Word = { s: string; x: number; w: number }

/**
 * Hang a word from one brush stroke, the way Devanagari hangs from its headline: a point, a swell,
 * a flick past the end. Capitals stand clear of it, so they never look crossed out.
 */
function hang(c: CanvasRenderingContext2D, w: Word, y: number, last: boolean) {
  const low = w.s.search(/[a-z]/)
  if (low < 0) return
  const em = parseFloat(c.font.match(/([\d.]+)px/)![1])
  const at = (n: number) => w.x + c.measureText(w.s.slice(0, n)).width
  const from = at(low) - em * (low ? 0.05 : 0.03)
  const end = at(w.s.search(/[^a-zA-Z]*$/))
  const long = Math.min(1, (end - from) / em / 2)
  const flick = em * (last ? 0.24 : 0.1) * Math.max(0.5, long)
  const top = y - c.measureText("x").actualBoundingBoxAscent - em * 0.035
  c.beginPath()
  c.moveTo(from, top + em * 0.03)
  c.bezierCurveTo(from + em * 0.5 * long, top - em * 0.012, end - em * 0.6 * long, top + em * 0.012, end + flick, top - em * (last ? 0.07 : 0.03) * long)
  c.bezierCurveTo(end + em * 0.02, top + em * 0.07, end - em * 0.9 * long, top + em * 0.1, from + em * 0.06 * long, top + em * 0.088)
  c.fill()
  // the foot of a j runs on and sweeps back under the letters before it
  const tail = w.s.indexOf("j")
  if (tail < 2) return
  const x = at(tail)
  const far = at(1) - em * 0.2
  c.beginPath()
  c.moveTo(x + em * 0.165, y - em * 0.02)
  c.bezierCurveTo(x + em * 0.17, y + em * 0.19, x - em * 0.06, y + em * 0.285, x - em * 0.42, y + em * 0.305)
  c.bezierCurveTo(x - em * 1.1, y + em * 0.34, far + em * 0.9, y + em * 0.28, far, y + em * 0.15)
  c.bezierCurveTo(far + em * 1, y + em * 0.245, x - em * 1, y + em * 0.265, x - em * 0.4, y + em * 0.245)
  c.bezierCurveTo(x - em * 0.06, y + em * 0.23, x + em * 0.1, y + em * 0.15, x + em * 0.095, y - em * 0.02)
  c.fill()
}

/**
 * Real, selectable text whose visible letters are drawn in chalk over it.
 * Without JavaScript or WebGL the plain text simply stays visible.
 */
export function ChalkText({
  as: Tag = "h2",
  className = "",
  children,
  id,
}: {
  as?: ElementType
  className?: string
  children: ReactNode
  id?: string
}) {
  const box = useRef<HTMLElement>(null)
  const text = useRef<HTMLSpanElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const host = box.current!
    const src = text.current!
    const out = canvas.current!
    const mask = document.createElement("canvas")
    let raf = 0
    let shown = reducedMotion()
    let dead = false

    const words = () => {
      const base = host.getBoundingClientRect()
      const list: { s: string; x: number; y: number; w: number; h: number }[] = []
      const walk = document.createTreeWalker(src, NodeFilter.SHOW_TEXT)
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        for (const m of (node.textContent ?? "").matchAll(/\S+/g)) {
          const r = document.createRange()
          r.setStart(node, m.index)
          r.setEnd(node, m.index + m[0].length)
          const b = r.getBoundingClientRect()
          list.push({ s: m[0], x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height })
        }
      }
      return { base, list }
    }

    const draw = (progress: number) => {
      const { base, list } = words()
      if (!base.width) return
      const dpr = pixelRatio()
      mask.width = Math.round((base.width + PAD * 2) * dpr)
      mask.height = Math.round((base.height + PAD * 2) * dpr)
      out.style.width = `${base.width + PAD * 2}px`
      out.style.height = `${base.height + PAD * 2}px`
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.translate(PAD, PAD)
      const cs = getComputedStyle(src)
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      c.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing
      c.fillStyle = getComputedStyle(host).getPropertyValue("--chalk").trim() || "#eef0e6"
      const total = list.reduce((a, w) => a + w.w, 0)
      let left = total * progress
      for (const [i, w] of list.entries()) {
        const next = list[i + 1]
        if (left <= 0) break
        c.save()
        if (left < w.w) {
          c.beginPath()
          c.rect(w.x - 4, w.y - 20, left + 4, w.h + 40)
          c.clip()
        }
        const m = c.measureText(w.s)
        const y = w.y + m.fontBoundingBoxAscent
        c.fillText(w.s, w.x, y)
        hang(c, w, y, next?.y !== w.y)
        c.restore()
        left -= w.w
      }
      chalk(mask, out, dpr, [base.left, base.top + window.scrollY])
    }

    const write = () => {
      shown = true
      const chars = (src.textContent ?? "").length
      const ms = Math.min(1500, 250 + chars * 26)
      const t0 = performance.now()
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / ms)
        draw(k)
        if (k < 1 && !dead) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting) && !shown) write()
      },
      { rootMargin: "0px 0px -8% 0px" },
    )
    const ro = new ResizeObserver(() => {
      if (shown) {
        cancelAnimationFrame(raf)
        draw(1)
      }
    })
    const cs = getComputedStyle(src)
    document.fonts.load(`${cs.fontWeight} 40px ${cs.fontFamily}`, src.textContent ?? "A").finally(() => {
      if (dead) return
      host.dataset.chalked = ""
      if (shown) draw(1)
      io.observe(host)
      ro.observe(host)
    })
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
    }
  }, [children])

  return (
    <Tag ref={box} id={id} className={`chalk-text ${className}`}>
      <span ref={text}>{children}</span>
      <canvas ref={canvas} aria-hidden="true" style={{ left: -PAD, top: -PAD }} />
    </Tag>
  )
}
