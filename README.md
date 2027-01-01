# Shunya (शून्य)

Karthikeya Machiraju's site: papers, work and teaching, on a chalkboard that runs real quantum dynamics.

Live at [0shunya0.github.io](https://0shunya0.github.io).

## Edit it

- **Facts, papers, jobs, links:** `lib/content.ts`. Nothing else needs touching.
- **Course notes page:** `COURSES` in `lib/content.ts`
- **Personal page (temple drawings, bike, books):** `app/personal/page.tsx`
- **String breaking note:** `app/notes/string-breaking/page.tsx`
- **CV:** `public/Karthikeya_Machiraju_CV.pdf` (the public version, no phone number)

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export in ./out
```

Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.

## How it works

- `lib/string-scene.ts`: the 3D string on the front page (three.js, loaded after the text). Every grain reads its height from the live simulation. `components/string-board.tsx` is the flat version, used on the note and where WebGL 2 is missing.
- `lib/physics.ts`: exact state-vector dynamics. The lattice Schwinger model (18 sites, second-order Trotter) and a disordered kicked Ising ring (10 spins).
- `lib/chalk.ts`: one shared WebGL context that turns any flat drawing into chalk on slate.
- `components/slate.tsx`: the board shader, and the chalk visitors draw with.
- `lib/bike.ts`: the bike, drawn in millimetres. `components/rider.tsx` rides it along the ledge as you scroll the Personal page, and `components/parked-bike.tsx` is the flat drawing shown where 3D does not work.
- `lib/bike-model.ts`: the same bike in 3D, built part by part in code. `lib/bike-scene.ts` draws it in chalk and `components/bike-3d.tsx` adds the headlight and the engine sound.
- `components/shelf.tsx`: the bookshelf. The books and their one-line descriptions are in `lib/content.ts`.
- `lib/engine.ts`: the engine sound, built from the firing order of a 270-degree twin. Plays only on a click.
- `components/chalk-text.tsx`: headings stay real, selectable text, with chalk letters drawn over them. The letters are [Yatra One](https://fonts.google.com/specimen/Yatra+One), whose English is built from Devanagari strokes, recut by `scripts/taperfont.py` so every stroke starts heavy and ends sharp. Each word hangs from a headline, as in Devanagari.
- `components/lettering.tsx`: the large Telugu, Kannada and Devanagari words, one script to a section, with a creeper under the Telugu and Kannada. The shapes in `lib/lettering.json` are drawn by `scripts/lettering.py`, starting from open fonts.
- `lib/carving.ts`: star plans, turned pillars and scroll friezes, drawn from rules after Hoysala stone.
- `lib/temple-scene.ts`: the Hoysala shrine on the Personal page, built in code from its star plan. Change the number of squares and the whole tower follows.
- `lib/nataraja-scene.ts`: the bronze on the Personal page, redrawn in chalk for every angle. Its model, `public/nataraja.bin`, is built by `scripts/nataraja.py`.

Without WebGL the site falls back to plain lettering. It respects reduced-motion settings.

## Check the physics

```bash
node --experimental-strip-types scripts/string-data.mts string-raw.json
python scripts/check_string.py string-raw.json    # needs numpy
```

This compares the browser code with a full diagonalization on 8 sites. The error should fall by 4 each time the step halves.

## Security

- `scripts/csp.mjs` runs after every build and writes a Content Security Policy into each page. If you add a script, font or service from another site, add its address there or the browser will block it.
- The deploy steps are pinned to exact commits, and packages install from the lock file. Dependabot opens one update pull request a month.

## Visitors

[Umami Cloud](https://cloud.umami.is) counts visits, plus clicks on the CV, arXiv, code and contact links.
