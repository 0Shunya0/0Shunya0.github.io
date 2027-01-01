"use client"

import { useState } from "react"

export function CopyCite({ bibtex, event }: { bibtex: string; event: string }) {
  const [state, setState] = useState("Copy BibTeX")
  return (
    <button
      type="button"
      className="text-button"
      data-umami-event={event}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(bibtex)
          setState("Copied")
        } catch {
          setState("Copying was blocked")
        }
        setTimeout(() => setState("Copy BibTeX"), 2000)
      }}
    >
      {state}
    </button>
  )
}
