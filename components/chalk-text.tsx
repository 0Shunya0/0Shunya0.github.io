"use client"

import { useEffect, useRef, type ElementType, type ReactNode } from "react"
import { chalk, pixelRatio, reducedMotion } from "@/lib/chalk"

const PAD = 30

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
      c.fillStyle = getComputedStyle(host).getPropertyValue("--chalk").trim() || "#eef0e6"
      const total = list.reduce((a, w) => a + w.w, 0)
      let left = total * progress
      for (const w of list) {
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
