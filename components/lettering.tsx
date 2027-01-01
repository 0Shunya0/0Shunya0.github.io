"use client"

import { useEffect, useRef } from "react"
import { CHALK, chalk, pixelRatio, reducedMotion } from "@/lib/chalk"
import words from "@/lib/lettering.json"

const PAD = 24

/**
 * Lettering drawn for this site (scripts/lettering.py), written in chalk. Telugu and Kannada words
 * stand on a creeper; Devanagari already hangs from its own headline.
 * The plain drawing underneath stays visible without JavaScript.
 */
export function Lettering({
  word,
  text,
  lang = "kn",
  shadow = false,
}: {
  word: keyof typeof words
  text: string
  lang?: "kn" | "sa" | "te"
  shadow?: boolean
}) {
  const box = useRef<HTMLParagraphElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { w, h, d, v = "" }: { w: number; h: number; d: string; v?: string } = words[word]

  useEffect(() => {
    const host = box.current!
    const out = canvas.current!
    const mask = document.createElement("canvas")
    const shape = new Path2D(d)
    const vine = new Path2D(v)
    let raf = 0
    let shown = reducedMotion()

    const draw = (progress: number) => {
      const base = host.getBoundingClientRect()
      if (!base.width) return
      const dpr = pixelRatio()
      const k = base.width / w
      mask.width = Math.round((base.width + PAD * 2) * dpr)
      mask.height = Math.round((base.height + PAD * 2) * dpr)
      out.style.width = `${base.width + PAD * 2}px`
      out.style.height = `${base.height + PAD * 2}px`
      const c = mask.getContext("2d")!
      c.scale(dpr, dpr)
      c.translate(PAD, PAD)
      c.scale(k, k)
      c.beginPath()
      c.rect(-PAD / k, -PAD / k, (w + (PAD * 2) / k) * progress, h + (PAD * 2) / k)
      c.clip()
      if (shadow) {
        c.fillStyle = CHALK.steel
        for (let i = 24; i > 0; i--) {
          c.save()
          c.translate(i * 0.7, i)
          c.fill(shape)
          c.restore()
        }
        // a bare line of slate between the letter and its shadow
        c.globalCompositeOperation = "destination-out"
        c.lineWidth = 7
        c.lineJoin = "round"
        c.stroke(shape)
        c.fill(shape)
        c.globalCompositeOperation = "source-over"
      }
      c.fillStyle = CHALK.blue
      c.fill(shape)
      c.fill(vine)
      chalk(mask, out, dpr, [base.left, base.top + window.scrollY])
    }

    const write = () => {
      shown = true
      const t0 = performance.now()
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 1100)
        draw(k)
        if (k < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    host.dataset.chalked = ""
    if (shown) draw(1)
    const io = new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting) && !shown) write()
    })
    const ro = new ResizeObserver(() => {
      if (shown) {
        cancelAnimationFrame(raf)
        draw(1)
      }
    })
    io.observe(host)
    ro.observe(host)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
    }
  }, [d, v, w, h, shadow])

  return (
    <p ref={box} className={`lettering ${word}`}>
      <span lang={lang}>{text}</span>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <path d={d} />
        {v && <path d={v} />}
      </svg>
      <canvas ref={canvas} aria-hidden="true" style={{ left: -PAD, top: -PAD }} />
    </p>
  )
}
