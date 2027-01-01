import type { Metadata } from "next"
import { ChalkText } from "@/components/chalk-text"
import { Frieze } from "@/components/frieze"
import { Lettering } from "@/components/lettering"
import { Nataraja } from "@/components/nataraja"
import { Nav } from "@/components/nav"
import { ParkedBike } from "@/components/parked-bike"
import { Shelf } from "@/components/shelf"
import { Slate } from "@/components/slate"
import { Pillar, StarPlan } from "@/components/star-plan"
import { PERSONAL } from "@/lib/content"

export const metadata: Metadata = {
  title: "Outside research, Karthikeya Machiraju",
  description: "Mythology, Indian architecture, the bike, books, music and poetry.",
}

export default function Personal() {
  return (
    <main>
      <section className="board last notes">
        <Slate rider />
        <Nav />
        <div className="void">
          <div>
            <ChalkText as="h1" className="page-title">
              Outside research
            </ChalkText>
            <p className="lede">{PERSONAL.intro}</p>
            <ChalkText as="p" className="script">
              <span lang="sa">नटराज</span>
            </ChalkText>
            <p className="caption">{PERSONAL.bronze}</p>
          </div>
          <Nataraja />
        </div>
        <Frieze />
        <div className="spaced">
          <Lettering word="hoysala" text="ಹೊಯ್ಸಳ" />
          <ChalkText>How the temples were drawn</ChalkText>
        </div>
        <div className="stone">
          <StarPlan />
          <Pillar />
          <div>
            <p>{PERSONAL.plan}</p>
            <p>{PERSONAL.pillar}</p>
          </div>
        </div>
        <div className="titled spaced">
          <ChalkText>Rudra</ChalkText>
          <ChalkText as="p" className="script">
            <span lang="te">రుద్ర</span>
          </ChalkText>
        </div>
        <div className="garage">
          <ParkedBike />
          <p className="lede">{PERSONAL.bike}</p>
        </div>
        <div className="titled spaced">
          <ChalkText>What I read</ChalkText>
          <ChalkText as="p" className="script">
            <span lang="sa">कथा</span>
          </ChalkText>
        </div>
        <p className="lede under">{PERSONAL.reading}</p>
        <div className="reading">
          <Shelf titles={PERSONAL.shelf} />
        </div>
        <div className="music spaced">
          <div>
            <div className="titled">
              <ChalkText>Music and poetry</ChalkText>
              <ChalkText as="p" className="script">
                <span lang="te">కవిత్వం</span>
              </ChalkText>
            </div>
            <p className="lede under">{PERSONAL.music}</p>
          </div>
          <Lettering word="sangita" text="ಸಂಗೀತ" shadow />
        </div>
        <div className="zeros spaced">
          <ChalkText>
            <span lang="te">శూన్య</span> <span lang="sa">शून्य</span> <span lang="kn">ಶೂನ್ಯ</span>
          </ChalkText>
          <p className="lede">{PERSONAL.shunya}</p>
        </div>
      </section>
    </main>
  )
}
