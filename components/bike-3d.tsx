"use client"

import { useEffect, useRef, useState } from "react"
import { ParkedBike } from "@/components/parked-bike"
import type { BikeScene } from "@/lib/bike-scene"
import { reducedMotion } from "@/lib/chalk"
import { REV_SECONDS, playRev, stopRev, throttle } from "@/lib/engine"
import { lamp } from "@/lib/lamp"

/** Rudra in 3D chalk. Without WebGL the measured side drawing takes its place. */
export function Bike3D() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<BikeScene | null>(null)
  const [on, setOn] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let dead = false
    const host = canvas.current!
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        import("@/lib/bike-scene")
          .then((m) => {
            if (dead) return
            scene.current = new m.BikeScene(host, reducedMotion(), (at, power) => {
              const box = host.getBoundingClientRect()
              const reach = Math.max(260, window.innerWidth * 0.42)
              // the beam swings with the bike and fades as it turns towards you
              const side = Math.sign(at.facing) * reach
              lamp.set(box.left + at.x, box.top + window.scrollY + at.y, power * Math.abs(at.facing) ** 1.5, side || reach)
            })
          })
          .catch(() => {
            if (!dead) setFailed(true)
          })
      },
      { rootMargin: "500px 0px" },
    )
    io.observe(host)
    return () => {
      dead = true
      io.disconnect()
      scene.current?.dispose()
      scene.current = null
      stopRev()
      lamp.set(0, 0, 0, 600)
    }
  }, [])

  if (failed) return <ParkedBike />
  return (
    <figure className="parked turns">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label="Chalk drawing of a Royal Enfield Super Meteor 650 in 3D. Drag, or use the left and right arrow keys, to turn it."
      />
      <div className="controls">
        <button
          type="button"
          aria-pressed={on}
          onClick={() => {
            setOn(!on)
            scene.current?.setLamp(!on)
          }}
        >
          {on ? "Headlight off" : "Headlight on"}
        </button>
        <button
          type="button"
          onClick={() => {
            playRev()
            window.umami?.track("revved-the-bike")
            const t0 = performance.now()
            scene.current?.shake(() => {
              const s = (performance.now() - t0) / 1000
              return s < REV_SECONDS ? Math.max(0.04, throttle(s)) : -1
            })
          }}
        >
          Rev it
        </button>
        <span>Drag to walk around it</span>
      </div>
    </figure>
  )
}
