# The File Box — Alanna's Portfolio

Built from `DESIGN_BIBLE.md` (refs in `design/`). Next.js App Router + Framer Motion.

```bash
npm install
npm run dev     # http://localhost:3000
```

## Adding / editing a card

One `.mdx` file per card in `content/`. The box re-lays-out its compartments automatically.

```yaml
---
title: Weedmaps events
slug: weedmaps-events
label: "Events"      # the text on the folder's tab
compartment: work       # work → /work/slug · about → /about · other → /slug
color: slate            # pink | orange | yellow | sage | coral | slate | plum | forest
annotate: "one"         # word circled on the first page
order: 2                # 1 = furthest back in the box
---
Body paragraphs…

![Caption for a flat image block](slate)     # or ![alt](/images/foo.webp)

<!-- page -->                                 # starts another fanned page
<!-- page: Alanna on… TOPIC -->               # …with its own label
```

Body supports paragraphs, `## headings`, `- lists`, images, and `{{copy-email}}` (uses `email:`).

## Map

- `lib/iso.ts` — the one projection (x, y, z → screen) and the box/card/hatching layout
- `components/FileBox.tsx` — the SVG box (back → cards → front, painter's order)
- `components/Shell.tsx` — routing ↔ open/close choreography, intro, idle, flight
- `components/FileView.tsx` — the opened file: fanned sheets, annotations, buttons
- `app/globals.css` — tokens and all CSS motion

## More content blocks

- `{{contacts}}` — Email and LinkedIn rows, from the file's `email` and `linkedin` front-matter fields.
- `{{cite: Name | Role, Company}}` — attribution under a quote (used in `content/references.mdx`).

Folders don't scroll: anything that doesn't fit continues on the next page automatically.

## Deploying

`npm run build` writes the whole site as static files to `out/` (see `next.config.mjs`). On GitHub, `.github/workflows/pages.yml` builds and publishes it to GitHub Pages on every push to `main`; `public/CNAME` keeps the alanna.co domain. In the repository's Settings → Pages, Source must be set to "GitHub Actions".
