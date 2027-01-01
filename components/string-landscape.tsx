"use client"

import { useEffect, useRef, useState } from "react"
import { StringBoard } from "@/components/string-board"
import { reducedMotion } from "@/lib/chalk"
import type { StringScene } from "@/lib/string-scene"

/** The 3D string. Falls back to the flat chalk diagram where WebGL 2 is missing. */
export function StringLandscape() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<StringScene | null>(null)
  const [mass, setMass] = useState(0.5)
  const [flat, setFlat] = useState(false)

  useEffect(() => {
    let dead = false
    // three.js arrives after the text is readable, in its own chunk
    Promise.all([import("@/lib/string-scene"), document.fonts.load("700 40px Kalam")])
      .then(([m]) => {
        if (dead || !canvas.current) return
        scene.current = new m.StringScene(canvas.current, reducedMotion())
        scene.current.restart(0.5)
      })
      .catch(() => {
        if (!dead) setFlat(true)
      })
    return () => {
      dead = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  if (flat) return <StringBoard />
  return (
    <figure className="landscape">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Three-dimensional landscape of an electric field string between a particle and an antiparticle. Space runs across, time runs away from the viewer, and height is the field. With light fermions the ridge collapses and spreads; with heavy ones it keeps standing."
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
              setMass(+e.target.value)
              scene.current?.restart(+e.target.value)
            }}
          />
          <span className="ends">
            <span>string breaks</span>
            <span>string holds</span>
          </span>
        </label>
        <button type="button" onClick={() => scene.current?.restart(mass)}>
          Run again
        </button>
      </div>
      <figcaption>
        A <b className="y">particle</b> and <b className="p">antiparticle</b> joined by a string of{" "}
        <b className="b">electric field</b>. Height is the field, and time runs away from you. It&rsquo;s solved live with
        the full quantum state: 18 sites, 48,620 amplitudes. Drag to look around.{" "}
        <a href="/notes/string-breaking">How it works, and how I checked it</a>
      </figcaption>
    </figure>
  )
}
