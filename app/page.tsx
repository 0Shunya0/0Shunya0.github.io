import { ChalkText } from "@/components/chalk-text"
import { CopyCite } from "@/components/copy-cite"
import { Kolam } from "@/components/kolam"
import { Lettering } from "@/components/lettering"
import { Nav } from "@/components/nav"
import { Slate } from "@/components/slate"
import { StringLandscape } from "@/components/string-landscape"
import { TimeCrystalBoard } from "@/components/time-crystal-board"
import { BACKGROUND, CRYSTAL, LINKS, ME, MORE_PAPERS, QUESTIONS, SCHWINGER, WORK } from "@/lib/content"

function Authors({ list }: { list: string }) {
  const [before, after] = list.split(ME)
  return (
    <>
      {before}
      <strong>{ME}</strong>
      {after}
    </>
  )
}

function Citation({ paper }: { paper: { title: string; authors: string; status: string } }) {
  return (
    <div className="citation">
      <cite>{paper.title}</cite>
      <p>
        <Authors list={paper.authors} />
      </p>
      <p className="status">{paper.status}</p>
    </div>
  )
}

function Out({ label, href, event }: { label: string; href: string; event: string }) {
  return (
    <a href={href} data-umami-event={event}>
      {label}
    </a>
  )
}

const PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Karthikeya Machiraju",
  alternateName: "Machiraju Karthikeya",
  url: "https://0shunya0.github.io/",
  email: `mailto:${LINKS.email}`,
  affiliation: { "@type": "CollegeOrUniversity", name: "PES University", address: "Bengaluru, India" },
  knowsAbout: ["Lattice gauge theory", "Quantum simulation", "Schwinger model", "Discrete time crystals", "Tensor networks"],
  identifier: LINKS.orcid,
  sameAs: [LINKS.orcid, LINKS.github, LINKS.linkedin],
  subjectOf: [SCHWINGER, CRYSTAL].map((p) => ({
    "@type": "ScholarlyArticle",
    headline: p.title,
    url: p.links[0].href,
    datePublished: "2026-09",
  })),
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
      <main>
        <header className="board hero" id="top">
          <Slate />
          <Nav />
          <div className="intro">
            <ChalkText as="h1">Karthikeya Machiraju</ChalkText>
            <p className="lede">
              I simulate lattice gauge theories and driven quantum matter, and work out what makes a simulation fail as it
              grows.
            </p>
            <p>
              Final-year student at PES University, Bengaluru. I&rsquo;m looking for PhD opportunities starting in Fall 2027.
            </p>
            <p className="actions">
              <a className="chalk-box" href={LINKS.cv} data-umami-event="cv">
                Read my CV
              </a>
              <a href="/research" data-umami-event="research-page">
                Research in one page
              </a>
              <a href={`mailto:${LINKS.email}`} data-umami-event="email">
                Email me
              </a>
            </p>
          </div>
          <StringLandscape />
        </header>

        <section className="board" id="papers">
          <article className="paper">
            <div>
              <ChalkText>{CRYSTAL.finding}</ChalkText>
              <p>{CRYSTAL.text}</p>
              <Citation paper={CRYSTAL} />
              <p className="links">
                {CRYSTAL.links.map((l) => (
                  <Out key={l.href} {...l} />
                ))}
                <CopyCite bibtex={CRYSTAL.bibtex} event="bibtex-crystal" />
              </p>
            </div>
            <TimeCrystalBoard />
          </article>

          <article className="paper open">
            <div>
              <ChalkText>{SCHWINGER.finding}</ChalkText>
              <p className="links">
                {SCHWINGER.links.map((l) => (
                  <Out key={l.href} {...l} />
                ))}
                <CopyCite bibtex={SCHWINGER.bibtex} event="bibtex-schwinger" />
              </p>
            </div>
            <div>
              <p>{SCHWINGER.text}</p>
              <p className="aside">{SCHWINGER.note}</p>
              <Citation paper={SCHWINGER} />
            </div>
          </article>

          <div className="more">
            {MORE_PAPERS.map((p) => (
              <article key={p.title}>
                <ChalkText as="h3">{p.finding}</ChalkText>
                <p>{p.text}</p>
                <Citation paper={p} />
              </article>
            ))}
          </div>
        </section>

        <section className="board" id="questions">
          <Kolam />
          <ChalkText>Questions I keep coming back to</ChalkText>
          <ul className="questions">
            {QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <p className="links">
            <Out label="My research in one page" href="/research" event="research-page" />
            <Out label="A first step: string breaking in your browser" href="/notes/string-breaking" event="note-string" />
          </p>
        </section>

        <section className="board" id="work">
          <Kolam />
          <ChalkText>Where I work and teach</ChalkText>
          <ul className="work">
            {WORK.map((w) => (
              <li key={w.where}>
                <div>
                  <h3>{w.where}</h3>
                  <p className="status">{w.when}</p>
                </div>
                <div>
                  <p className="role">{w.role}</p>
                  <p>{w.text}</p>
                  {w.points && (
                    <ul className="ticks">
                      {w.points.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  )}
                  {w.link && (
                    <p className="links">
                      <Out {...w.link} />
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <dl className="background">
            {BACKGROUND.map((b) => (
              <div key={b.name}>
                <dt>{b.name}</dt>
                <dd>{b.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="board last" id="contact">
          <Kolam />
          <ChalkText>Write to me</ChalkText>
          <p className="lede">About the physics, a paper, an idea worth trying, or something you think I got wrong.</p>
          <p className="links contact">
            <a href={`mailto:${LINKS.email}`} data-umami-event="email">
              {LINKS.email}
            </a>
            <Out label="CV (PDF)" href={LINKS.cv} event="cv" />
            <Out label="GitHub" href={LINKS.github} event="github" />
            <Out label="LinkedIn" href={LINKS.linkedin} event="linkedin" />
            <Out label="ORCID" href={LINKS.orcid} event="orcid" />
          </p>
          <Lettering word="bengaluru" text="ಬೆಂಗಳೂರು" />
        </section>
      </main>
    </>
  )
}
