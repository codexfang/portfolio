# jasonships.com

Jason Fang's portfolio: a 3D road through six worlds. You drive a car from section to section, through gates that open onto the next world.

```
npm install
npm run dev      # work on it
npm run build    # builds and prerenders into dist/
```

Pushing to `main` deploys to GitHub Pages.

## Change the content

Everything you would normally edit is in `src/data`. The page, search data, sitemap and redirects are all generated from it.

| File | What it holds |
| --- | --- |
| `experience.ts` | Roles, newest first. Names and text can be any length. |
| `projects.ts` | Alterect and Stratus: text, highlights and links. Each gets two stops: what it is, then how it works. |
| `skills.ts` | Skills, grouped. Each one becomes a chip beside the road and a block in it. |
| `site.ts` | Intro, about, links, page title and description. |
| `guides.ts` | The guides from the videos, newest first. `/guides` lists them and each gets its own page under it. |
| `stops.ts` | The order of the stops, and the address of each one, like `/about`. |

A new role gets its own stop on the road by itself. To give it a building, add a block for its `slug` in `src/world/worlds.ts`.

## Change the colours

Panels and header: the variables at the top of `src/styles.css`. Each world's sky, light and road: the `LOOKS` list in `src/world/worlds.ts`.

## How it works

| File | What it does |
| --- | --- |
| `src/world/route.ts` | The road: its curves and hills, and where every stop and gate is. |
| `src/world/worlds.ts` | The six worlds and every building in them. |
| `src/world/kit.ts` | Building blocks, and the shader that turns laser points into solid buildings as the car gets near. |
| `src/world/car.ts` | The car. |
| `src/world/drive.ts` | Driving, the camera, the gates, and placing each section of the page in the world. |
| `src/blueprint.ts` | Alterect's detection steps and risk formula, ported from its Python backend. |
| `src/cell` | The small Stratus: arm, physics and sorting. |
| `public/scene` | A still of every stop, shown for the moment before the 3D starts. If a world changes a lot, take new ones and update `scripts/scene.json`. |
| `scripts/prerender.mjs` | Writes the finished HTML, structured data, sitemap and redirects after each build. |

Layouts: computers and tablets on their side, anything taller than wide, phones held upright, and phones on their side. The first two media queries are repeated at the top of `drive.ts`, so change them together.

The site is an ordinary page until the first 3D picture has been drawn. It stays one if the visitor has reduced motion turned on or can't run 3D.

Type is Chakra Petch, under the SIL Open Font License.
