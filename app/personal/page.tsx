import type { Metadata } from "next"
import { Bike3D } from "@/components/bike-3d"
import { ChalkText } from "@/components/chalk-text"
import { Frieze } from "@/components/frieze"
import { Lettering } from "@/components/lettering"
import { Nataraja } from "@/components/nataraja"
import { Nav } from "@/components/nav"
import { Shelf } from "@/components/shelf"
import { Slate } from "@/components/slate"
import { Pillar } from "@/components/star-plan"
import { Temple } from "@/components/temple"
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
            <Lettering word="nataraja" lang="sa" text="नटराज" />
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
          <Temple />
          <Pillar />
          <div>
            <p>{PERSONAL.plan}</p>
            <p>{PERSONAL.tower}</p>
            <p>{PERSONAL.pillar}</p>
          </div>
        </div>
        <div className="titled spaced">
          <ChalkText>Rudra</ChalkText>
          <Lettering word="rudra" lang="te" text="రుద్ర" shadow />
        </div>
        <div className="garage">
          <Bike3D />
          <p className="lede">{PERSONAL.bike}</p>
        </div>
        <div className="titled spaced">
          <ChalkText>What I read</ChalkText>
          <Lettering word="katha" lang="sa" text="कथा" shadow />
        </div>
        <p className="lede under">{PERSONAL.reading}</p>
        <div className="reading">
          <Shelf books={PERSONAL.shelf} />
        </div>
        <div className="music spaced">
          <div>
            <ChalkText>Music and poetry</ChalkText>
            <p className="lede under">{PERSONAL.music}</p>
          </div>
          <Lettering word="kavitvam" lang="te" text="కవిత్వం" shadow />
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
