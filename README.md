# Alanna Garrigan — Portfolio

A single-page site with no build step. Open `index.html` in a browser to view it,
or drag the folder onto Netlify, Vercel, Cloudflare Pages or GitHub Pages to publish.

```
index.html        Everything: the left menu, plus About, each project, Say hello, Resume and References
css/styles.css    All styling (column width, font and spacing at the top)
js/site.js        Builds the project list, switches pages, runs the clock (no need to edit)
assets/           Logo, logomark, and your project images
```

## How it works

The left column (ABOUT / PROJECTS / CONTACT) stays put. Each `<article>` inside `<main>` is one
"page" in the right column. The list under PROJECTS builds itself from the project articles, in order.
About, Say hello, Resume and References are marked `data-page`, so they don't appear in that list;
their links under CONTACT are written directly in the left column of `index.html`.
Links go to `#about`, `#hello`, `#resume`, `#deals`, `#contact`, `#references`, so every page has a link you can share.

The font is Martian Mono from Google Fonts. To change it, edit the Google Fonts `<link>` in
`index.html` and `--font` at the top of `css/styles.css`.

## Add a project

In `index.html`, copy a whole block from `<!-- PROJECT: ... -->` to `</article>`, paste it, and change:

- `id="my-project"` (used in the link, no spaces)
- `data-title="My Project"` (shown in the left list)
- the heading, text and images inside

To reorder projects, move the blocks. To hide one, delete its block.

## Add images

Put images in `assets/`, then replace a placeholder line such as
`<div class="ph">[ hero image ]</div>` with
`<img src="assets/my-project-hero.jpg" alt="Short description">`.

## Images

Images sit in a folder per project under `assets/`. By default images have no border (good for
laptop and phone mockups). Give a flat document or screenshot a thin frame with
`<figure class="doc">`. Use `class="phone"` or `class="narrow"` to keep tall images small,
`<div class="pair">` for a desktop + mobile pair, `duo` for two equal columns, `trio` for three.

## Page not found (404.html)

GitHub Pages shows `404.html` for any address that doesn't exist. It also sends old addresses from
the previous site to the matching page: edit the `moved` list near the top of `404.html` to add more.

## Section links

Projects with two or more `<h2>` section headings get links to each section in the left column,
under the project's name, while that project is open. Add, rename or remove an `<h2>` and the links
update themselves.

## Animations (Lottie)

Lottie animations play on a loop while they're on screen. Download the `.json` file into the project's
`assets/` folder, then use it in place of an `<img>`. Set `aspect-ratio` to the animation's width / height
(the `"w"` and `"h"` values at the start of the file):

```html
<figure class="phone">
  <div class="lottie" data-lottie="assets/weedmaps-420/pre-event.json" style="aspect-ratio: 685 / 1356"
       role="img" aria-label="What the animation shows"></div>
  <figcaption>Pre-event landing page</figcaption>
</figure>
```

## Flow charts

Flow charts are plain HTML, not images, so you edit them like text. Each one is a
`<figure class="chart">` holding a `<div class="flow">`, built from rows:

- `<div class="fr one">` one box on its own row
- `<div class="fr merge" style="--n:3">` several boxes that join into one line below (set `--n` to the number of boxes)
- `<div class="fr split" style="--n:4">` one line splitting into several columns; each column is a `<div class="fc">`
- `<div class="fb">Text</div>` a box, `<div class="fa"></div>` a down arrow (`fa plain` = line with no arrowhead, used right before a split)

To change a step, edit the text inside its `fb` box. Put two flows side by side inside
`<div class="flows halves">` (equal) or `<div class="flows main-side">` (wide + narrow).

## Still to fill in


- The Videa case study (currently "Coming soon")
