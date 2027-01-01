import type { Metadata } from "next"
import { ChalkPlot, type Axis, type Series } from "@/components/chalk-plot"
import { ChalkText } from "@/components/chalk-text"
import { Lettering } from "@/components/lettering"
import { Nav } from "@/components/nav"
import { Slate } from "@/components/slate"
import { StringBoard } from "@/components/string-board"
import data from "@/lib/string-data.json"

export const metadata: Metadata = {
  title: "Breaking a string in your browser, Karthikeya Machiraju",
  description:
    "Real-time string breaking in the lattice Schwinger model, solved live with the full quantum state, and how the code was checked.",
}

const M = (body: string, block = true) => (
  <span
    className={block ? "math" : undefined}
    dangerouslySetInnerHTML={{ __html: `<math${block ? ' display="block"' : ""}><mrow>${body}</mrow></math>` }}
  />
)
const sub = (a: string, b: string) => `<msub><mi>${a}</mi>${b}</msub>`
const n = "<mi>n</mi>"
const n1 = "<mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow>"
const pauli = (s: string, at: string) => `<msubsup><mi>σ</mi>${at}<mo>${s}</mo></msubsup>`
const sign = "<msup><mrow><mo>(</mo><mo>−</mo><mn>1</mn><mo>)</mo></mrow><mi>n</mi></msup>"

const H = `<mi>H</mi><mo>=</mo><mi>w</mi><munder><mo>∑</mo>${n}</munder><mo>(</mo>${pauli("+", n)}${pauli("−", n1)}<mo>+</mo><mtext>h.c.</mtext><mo>)</mo><mo>+</mo><mfrac><mi>m</mi><mn>2</mn></mfrac><munder><mo>∑</mo>${n}</munder>${sign}${pauli("z", n)}<mo>+</mo><mi>J</mi><munder><mo>∑</mo>${n}</munder><msubsup><mi>L</mi>${n}<mn>2</mn></msubsup>`
const GAUSS = `${sub("L", n)}<mo>−</mo>${sub("L", "<mrow><mi>n</mi><mo>−</mo><mn>1</mn></mrow>")}<mo>=</mo>${sub("q", n)}<mo>=</mo><mfrac><mn>1</mn><mn>2</mn></mfrac><mo>(</mo>${pauli("z", n)}<mo>+</mo>${sign}<mo>)</mo>`

const time = data.field[0].map((_, i) => i * data.dt)
const colors = ["pink", "white", "blue", "steel", "dust"] as const
const fieldSeries: Series[] = data.masses.map((m, i) => ({
  x: time,
  y: data.field[i],
  color: colors[i],
  label: `m = ${m}`,
}))
const fieldX: Axis = { min: 0, max: 11, label: "time, in units of 1/w", ticks: [0, 2, 4, 6, 8, 10].map((at) => ({ at, text: String(at) })) }
const fieldY: Axis = { min: -0.15, max: 1.02, label: "field left in the string", ticks: [0, 0.5, 1].map((at) => ({ at, text: String(at) })) }

const ref = data.error[data.error.length - 1] / data.dts[data.dts.length - 1] ** 2
const errorSeries: Series[] = [
  { x: [0.25, 0.01], y: [ref * 0.25 ** 2, ref * 0.01 ** 2], color: "dust", dashed: true },
  { x: data.dts, y: data.error, color: "steel", dots: true },
]
const errorX: Axis = { min: 0.01, max: 0.25, log: true, label: "time step", ticks: data.dts.map((at) => ({ at, text: String(at) })) }
const errorY: Axis = {
  min: 1e-5,
  max: 2e-2,
  log: true,
  label: "largest error",
  ticks: [
    { at: 1e-5, text: "0.00001" },
    { at: 1e-4, text: "0.0001" },
    { at: 1e-3, text: "0.001" },
    { at: 1e-2, text: "0.01" },
  ],
}

export default function StringBreaking() {
  return (
    <main>
      <article className="board last notes note">
        <Slate />
        <Nav />
        <div className="titled">
          <ChalkText as="h1" className="page-title">
            Breaking a string in your browser
          </ChalkText>
          <Lettering word="sutra" lang="sa" text="सूत्र" />
        </div>
        <p className="lede">
          Pull two opposite charges apart in one dimension and the electric field between them can&rsquo;t spread out. It
          stays a string, and its energy grows with its length. At some point it is cheaper to make a new pair of charges in
          the middle. Then the string breaks.
        </p>
        <div className="wide">
          <StringBoard plain />
        </div>

        <ChalkText>The model</ChalkText>
        <p>
          This is the Schwinger model, quantum electrodynamics in one space dimension, on a lattice with staggered fermions.
          After a Jordan&ndash;Wigner transformation every site is a spin:
        </p>
        {M(H)}
        <p>
          The first term hops a charge to the next site, or creates a pair. The second is the fermion mass, with alternating
          sign because odd and even sites hold particles and antiparticles. The third is the energy stored in the field{" "}
          {M(sub("L", n), false)} on each link. I set <i>w</i> = 1, and <i>J</i> = 0.3 throughout.
        </p>

        <ChalkText>Getting rid of the field</ChalkText>
        <p>Gauss&rsquo;s law ties the field to the charges. Crossing a site changes the field by the charge sitting there:</p>
        {M(GAUSS)}
        <p>
          With open ends and no field coming in from outside, the field on a link is just the sum of the charges to its left.
          So the gauge field drops out completely, and only spins are left. The price is that the field energy now couples
          every spin to every other one.
        </p>
        <p>
          Total charge is conserved, so only states with zero charge matter. For 18 sites that is 48,620 amplitudes instead of
          262,144, small enough to keep the whole quantum state in memory.
        </p>

        <ChalkText>Running it</ChalkText>
        <p>
          The start is the empty lattice with one particle and one antiparticle, seven links apart. Each time step is split
          into field and mass phases, which are diagonal, and hops, which are exact rotations between pairs of states. That is
          a second-order Trotter step, the same splitting a quantum computer would use.
        </p>
        <p>
          The empty lattice is not the true ground state, so it bubbles with pairs even when there is no string. To see only
          the string, the page runs a second copy with no charges in it and subtracts that.
        </p>

        <ChalkText>Does it break?</ChalkText>
        <div className="figure-row">
          <ChalkPlot
            series={fieldSeries}
            x={fieldX}
            y={fieldY}
            alt="Average field between the charges against time, for five fermion masses. For masses 0 and 0.5 it falls below half before time 3. For masses 1, 2 and 4 it stays above half."
          />
          <p>
            It depends on the mass. For massless fermions, half the field is gone by time 2.5, and at <i>m</i> = 0.5 by time
            2.8. At <i>m</i> = 1 the string loses up to 44% of its field but holds. At <i>m</i> = 4 new pairs cost so much that
            it never loses more than a tenth.
          </p>
        </div>

        <ChalkText>How it was checked</ChalkText>
        <div className="figure-row">
          <ChalkPlot
            series={errorSeries}
            x={errorX}
            y={errorY}
            alt="Largest error against time step on logarithmic axes. The points follow a dashed line of slope two, from 0.008 at step 0.2 down to 0.00003 at step 0.0125."
          />
          <div>
            <p>
              On 8 sites I compared it with a separate program that builds the full matrix and diagonalizes it. This is the
              largest error in any link or site up to time 10. It falls by 4 each time the step is halved, which is what a
              second-order method should do (dashed line).
            </p>
            <p>The demo uses a step of 0.05, where the error is 0.0005.</p>
          </div>
        </div>
        <p>
          Going from 16 to 18 sites at <i>m</i> = 0.5 moves the string&rsquo;s field by at most 0.02, so the walls matter a
          little, but they don&rsquo;t decide the outcome.
        </p>

        <ChalkText>What it doesn&rsquo;t show</ChalkText>
        <p>
          This is one lattice spacing and one short string, with no continuum limit taken. It also has one fermion flavor,
          while <a href="https://arxiv.org/abs/2609.30496">my paper</a> studies the ground states of the two-flavor model.
        </p>
        <p>
          It also can&rsquo;t grow much. 30 sites need 155 million amplitudes, and 40 need 138 billion. Past that you need
          tensor networks, which struggle once entanglement builds up, or a quantum computer. That gap is what I want to work
          on.
        </p>

        <ChalkText>Read more</ChalkText>
        <ul className="ticks">
          <li>
            J. Kogut and L. Susskind, <i>Hamiltonian formulation of Wilson&rsquo;s lattice gauge theories</i>, Phys. Rev. D
            11, 395 (1975).
          </li>
          <li>
            F. Hebenstreit, J. Berges and D. Gelfand,{" "}
            <a href="https://arxiv.org/abs/1307.4619">Real-time dynamics of string breaking</a>, Phys. Rev. Lett. 111, 201601
            (2013).
          </li>
          <li>
            T. Pichler et al.,{" "}
            <a href="https://arxiv.org/abs/1505.04440">Real-time dynamics in U(1) lattice gauge theories with tensor networks</a>,
            Phys. Rev. X 6, 011023 (2016).
          </li>
          <li>
            E. A. Martinez et al.,{" "}
            <a href="https://arxiv.org/abs/1605.04570">
              Real-time dynamics of lattice gauge theories with a few-qubit quantum computer
            </a>
            , Nature 534, 516 (2016).
          </li>
        </ul>
        <p className="links">
          <a href="https://github.com/0Shunya0/0Shunya0.github.io/blob/main/lib/physics.ts" data-umami-event="code-physics">
            The simulation code
          </a>
          <a href="https://github.com/0Shunya0/0Shunya0.github.io/tree/main/scripts" data-umami-event="code-checks">
            The checks
          </a>
        </p>
      </article>
    </main>
  )
}
