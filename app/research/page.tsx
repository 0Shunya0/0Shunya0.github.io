import type { Metadata } from "next"
import { ChalkText } from "@/components/chalk-text"
import { Lettering } from "@/components/lettering"
import { Nav } from "@/components/nav"
import { Shelf } from "@/components/shelf"
import { Slate } from "@/components/slate"
import { CRYSTAL, LINKS, RESEARCH, SCHWINGER } from "@/lib/content"

export const metadata: Metadata = {
  title: "Research in one page, Karthikeya Machiraju",
  description: RESEARCH.lede,
}

export default function Research() {
  return (
    <main>
      <section className="board last notes">
        <Slate />
        <Nav />
        <div className="titled">
          <ChalkText as="h1" className="page-title">
            Research in one page
          </ChalkText>
          <Lettering word="parishodhana" lang="te" text="పరిశోధన" />
        </div>
        <p className="lede">{RESEARCH.lede}</p>
        <p className="open">Looking for PhD opportunities starting in Fall 2027.</p>
        <p className="actions">
          <a className="chalk-box" href={LINKS.cv} data-umami-event="cv">
            Read my CV
          </a>
          <a href={`mailto:${LINKS.email}`} data-umami-event="email">
            Email me
          </a>
          <a href={LINKS.orcid} data-umami-event="orcid">
            ORCID
          </a>
        </p>

        <div className="brief">
          <div>
            <section className="next">
            <ChalkText>Where I&rsquo;m taking this</ChalkText>
            {RESEARCH.next.map((n) => (
              <p key={n}>{n}</p>
            ))}
            <p className="links">
              <a href="/notes/string-breaking" data-umami-event="note-string">
                A first step: string breaking in your browser
              </a>
            </p>
          </section>
            <section className="bring">
            <ChalkText>How I work</ChalkText>
            <ul className="ticks">
              {RESEARCH.bring.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <p className="links">
              <a href="https://github.com/0Shunya0/Noise_SIM" data-umami-event="code-noise-sim">
                Noisy circuit simulator
              </a>
              <a href="/teaching" data-umami-event="teaching">
                Lecture notes
              </a>
            </p>
          </section>
          </div>
          <div>
            <section className="worked">
            <ChalkText>What I have worked out</ChalkText>
            <div className="claim">
              <h3>{RESEARCH.crystal.question}</h3>
              <dl className="steps">
                {RESEARCH.crystal.points.map((p) => (
                  <div key={p.name}>
                    <dt>{p.name}</dt>
                    <dd>{p.text}</dd>
                  </div>
                ))}
              </dl>
              <p className="links">
                <a href={CRYSTAL.links[0].href} data-umami-event="research-time-crystal">
                  Paper on arXiv
                </a>
                <a href="/#papers">Try the model</a>
              </p>
            </div>
            <div className="claim">
              <h3>{SCHWINGER.finding}</h3>
              <p>{SCHWINGER.note}</p>
              <p className="links">
                <a href={SCHWINGER.links[0].href} data-umami-event="research-schwinger">
                  Posted version on arXiv
                </a>
              </p>
            </div>
          </section>
            <section className="side">
              <ChalkText>On the side</ChalkText>
              <p>{RESEARCH.side}</p>
            </section>
            <section className="path">
            <ChalkText>How I got to physics</ChalkText>
            <p>{RESEARCH.path}</p>
            <p>On my desk:</p>
            <Shelf books={RESEARCH.desk} />
          </section>
          </div>
        </div>
      </section>
    </main>
  )
}
