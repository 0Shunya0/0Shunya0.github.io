import type { Metadata } from "next"
import { ChalkText } from "@/components/chalk-text"
import { Lettering } from "@/components/lettering"
import { Nav } from "@/components/nav"
import { Slate } from "@/components/slate"
import { COURSES, LINKS } from "@/lib/content"

export const metadata: Metadata = {
  title: "Course notes, Karthikeya Machiraju",
  description: "Notes, course packs and question banks on quantum computing, entanglement and quantum transport, written while teaching at PES University.",
}

export default function Teaching() {
  return (
    <main>
      <section className="board last notes">
        <Slate />
        <Nav />
        <div className="titled">
          <ChalkText as="h1" className="page-title">
            Course notes
          </ChalkText>
          <Lettering word="tippani" text="ಟಿಪ್ಪಣಿಗಳು" />
        </div>
        <p className="lede">Notes I wrote for the courses I taught at PES University. Take whatever is useful.</p>
        {COURSES.map((c) => (
          <section className="course" key={c.name}>
            <ChalkText>{c.name}</ChalkText>
            <p className="caption">{c.role}</p>
            {c.link && (
              <p>
                <a href={c.link.href} data-umami-event={c.link.event}>
                  {c.link.label}
                </a>
              </p>
            )}
            {c.units.length > 0 && (
              <ul className="units">
                {c.units.map((u) => (
                  <li key={u.name}>
                    <h3>{u.name}</h3>
                    <ul className="sheets">
                      {u.sheets.map((s) => (
                        <li key={s.href}>
                          <a href={s.href} data-umami-event="open-notes" data-umami-event-title={s.title}>
                            {s.title}
                          </a>
                          <span>{s.text}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <p className="course">
          Found a mistake? <a href={`mailto:${LINKS.email}`}>Tell me</a>.
        </p>
      </section>
    </main>
  )
}
