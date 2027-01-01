"use client"

import { useEffect, useRef, useState } from "react"
import { StarPlan } from "@/components/star-plan"
import { reducedMotion } from "@/lib/chalk"
import type { TempleScene } from "@/lib/temple-scene"

/** The star plan, standing up as a Hoysala tower. Without WebGL it stays a drawing of the plan. */
export function Temple() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<TempleScene | null>(null)
  const [squares, setSquares] = useState(4)
  const [up, setUp] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let dead = false
    const host = canvas.current!
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        import("@/lib/temple-scene")
          .then((m) => {
            if (!dead) scene.current = new m.TempleScene(host, 4, reducedMotion(), setUp)
          })
          .catch(() => {
            if (!dead) setFailed(true)
          })
      },
      { rootMargin: "600px 0px" },
    )
    io.observe(host)
    return () => {
      dead = true
      io.disconnect()
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  if (failed) return <StarPlan />
  return (
    <figure className="temple">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={`Chalk drawing of a Hoysala shrine in 3D. Its plan is a star with ${squares * 4} points, and every course of the tower repeats it. Drag, or use the left and right arrow keys, to turn it.`}
      />
      <div className="controls">
        <label>
          <span>
            Squares <output>{squares}</output>, so <output>{squares * 4}</output> points
          </span>
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={squares}
            onChange={(e) => {
              setSquares(+e.target.value)
              scene.current?.setSquares(+e.target.value)
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setUp(!up)
            scene.current?.stand(!up)
          }}
        >
          {up ? "See it from above" : "Stand it up"}
        </button>
      </div>
    </figure>
  )
}
