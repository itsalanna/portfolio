# Design Bible — Alanna's Portfolio ("The File Box")

> **For Claude Code:** This document is the source of truth for the look, feel and motion of this site. Read it fully before writing UI code. Visual references live in `design/`:
> - `design/ref-box.jpg` — **the box**: white isometric line drawing on black, with compartments full of upright cards (drawn as dense parallel lines) and one card sticking up with big condensed type.
> - `design/ref-cards.jpg` — **the files**: flat colored cards in typewriter type, overlapping at slight angles, with small hand-drawn annotations.
>
> The site is **ref-box's drawing style + ref-cards' colors and typography**. When something isn't covered here, choose whatever keeps it feeling like those two images. If a request conflicts with this doc, flag it before proceeding.

---

## 1. The Concept

On a **black** page sits a **white, line-drawn isometric file box**. Inside it, rows of cards stand upright. The cards that are Alanna's projects are **flat, colored, and taller than the rest**, so each one sticks up with its **name typed on the visible top edge**. The front of the box reads **ALANNA'S PORTFOLIO**. Click a card and it slides up out of the box and opens into a full colored, typewritten "file."

### Guiding principles
1. **Two worlds, one rule each.** The box is **pure line art** (white + black, no color). The files are **pure flat color** (no outlines). Color only ever comes from the files.
2. **Editorial, archival, a bit literary.** Typewriter text, hyphenated paragraphs, small typed labels, pencil-like annotations. Feels like a designer's personal archive, not an app.
3. **The box is the navigation.** No navbar or hamburger. Cards are the menu.
4. **Names are always visible.** Every project card shows its label at rest.
5. **Motion is smooth and weighty** (see §7, modeled on designengineer.fyi): long ease-out curves, blur-and-recede background, staggered reveals.

---

## 2. Drawing Style

### 2.1 The box (line art, from `ref-box.jpg`)
| Trait | Rule |
|---|---|
| Projection | Camera turned **22.5°** from straight-on (halfway between straight-on and isometric), looking down ~35°. Drawn as SVG, not CSS 3D. *(Revised 2026-12-14.)* |
| Faces | All faces filled **`--box`** (dark, close to the page). No shading between faces — depth comes from the white lines. |
| Lines | **`--box-line`** (white), uniform `2px` at desktop size (scale with box; never below 1.25px). `stroke-linejoin: miter`. Crisp and technical. |
| Inside | **One open section, no dividers** (revised 2026-12-14, after `design/ref-folders.png`). The interior floor is solid `--ink` for depth. |
| Contents | **Only the real files, drawn as tabbed folders.** No hatched filler cards. Tabs alternate left/right front-to-back so every label shows. |
| Second tier | **None. There is only one box**, centered on the page. |
| Label | "ALANNA'S PORTFOLIO" in **Martian Mono, all caps**, white, letter-spaced (`textLength` + `lengthAdjust="spacing"`) so it spans the front face. Two lines on mobile. *(Revised 2026-12-14.)* |
| Shadow | **Flat** `--shadow` shape, a true cast shadow on the table: light from above, behind and to the left, so it falls **forward and to the right**, attached at the base. Its outline is the projection of the box rim **and the folder tops**. No blur. |

### 2.2 The files (flat color, from `ref-cards.jpg`)
| Trait | Rule |
|---|---|
| Fill | One flat color per card from the palette (§3). |
| Outline | **None.** No border, no stroke. |
| Shadow | **None** on cards in the box. When opened and stacked, at most a very subtle `0 1px 0 rgba(0,0,0,.15)` edge — the reference has essentially no shadows. |
| Corners | **Square** (0–2px radius). |
| Texture | Flat. Optional ≤3% paper grain, off by default. |
| Arrangement when fanned | Overlapping, each rotated a small seeded amount (−3° to +3°), offset so edges peek out — exactly like the reference cluster. |

---

## 3. Color

### Page & box
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#34322F` | Page background (warm charcoal) *(revised 2026-12-14)* |
| `--box` | `#262523` | Box faces, a shade darker than the page |
| `--box-inside` | `#121110` | Box interior floor |
| `--box-line` | `#F7F5F0` | Box lines and the box title (white on the dark box) |
| `--table` | `#3F3B37` | The table: lower half of the screen, cut flat at the midline |
| `--shadow` | `#2F2C29` | Flat shadow on the table, a shade darker than it |
| `--paper-white` | `#F7F5F0` | Box faces, filler cards |
| `--ink` | `#0A0A0A` | Box lines, interior gaps, text on light cards |

### File colors (sampled from `ref-cards.jpg`)
| Token | Hex | Text color on it |
|---|---|---|
| `--file-pink` | `#F4B8AD` | `--ink` |
| `--file-orange` | `#EE8D1B` | `--ink` |
| `--file-yellow` | `#F6D65E` | `--ink` |
| `--file-sage` | `#9EC5AC` | `--ink` |
| `--file-coral` | `#E8545B` | `--ink` |
| `--file-slate` | `#4A6B79` | `--cream` |
| `--file-plum` | `#3A2A3B` | `--cream` |
| `--file-forest` | `#1E2D25` | `--cream` |
| `--cream` | `#F3EEE4` | Text on dark files |

### Annotation colors
| Token | Hex | Use |
|---|---|---|
| `--mark-red` | `#D9482B` | Hand-drawn marks on light files |
| `--mark-cream` | `#F3EEE4` | Hand-drawn marks on dark files |

Rules:
- **The black page and white box never take on color.** All color lives on the files.
- Adjacent cards in the box must not share a color. Alternate light and dark files so the row has rhythm (as in the reference).
- Contrast AA minimum; check text on `--file-coral` and `--file-orange` at small sizes.

---

## 4. Typography

| Role | Font | Fallback | Notes |
|---|---|---|---|
| File body text | **Courier Prime** 400 | `"Courier New", monospace` | The typewriter voice from `ref-cards`. Large and generous: `clamp(1.25rem, 2.2vw, 1.75rem) / 1.35`. **Hyphenation on** (`hyphens: auto; lang="en"`), first line indented ~2ch, ragged right. |
| Card labels / tab names | **Courier Prime** 400, small | monospace | Format: `Alanna on… TOPIC` or `FILE 04 — PROJECT NAME`. Mixed case prefix + UPPERCASE topic, `12–13px`, `letter-spacing: .02em`. Sits top-left of the card, like the reference. |
| Display (box label, project numbers) | **Anton** (or **Six Caps** for an even more condensed look) | `Impact, sans-serif` | Tall, ultra-condensed, from the "CX¹" card in `ref-box`. Used for "ALANNA'S PORTFOLIO" and big project codes/numbers on cards. Superscripts allowed (e.g. `B²`). |
| Small dates/meta | **Courier Prime** 400, 11–12px | monospace | e.g. `2025.3–2025.8`, matching the date on the CX card. |

**Exception (2026-12-14):** the box title uses Martian Mono. No other fonts. No sans-serif body text.

---

## 5. Layout & Information Architecture

```
[Black page]
  └── One isometric white box, centered
        └── One section: a folder per file, front→back: OTHER (CV, contact) → ABOUT → WORK → featured
        Front face: ALANNA'S PORTFOLIO
```
`compartment` in the frontmatter now only sets a file's place in that order and its URL.

- The box is **big** — it should feel like an object you're leaning over, occupying ~70–85% of the viewport width on desktop, allowed to bleed off one edge like the reference.
- **The screen is two flat colours split at a horizontal midline: wall (`--bg`) above, table (`--table`) below.** The box's base sits just below the line.
- **Folders span wall to wall inside the box**, and the walls are thin (3 units), so folder edges meet the box's white outline with no gap.
- **All folders stand the same height.** No folder sticks up higher than the others.
- **Folders are white (`--file-white`) with a 1.5px black outline**, so each separates from the next. Tabs are square (straight 90° sides, no slant).
- **Folders carry text only on their tab** (the folder's name). Tabs cycle left → center → right from front to back.
- Current folders, back to front: **About** (3 "Alanna on…" pages), **Project 1–4**, **Contact**.
- Tiny typed hint bottom-left in `--paper-white` at 50% opacity: `pull a file →`. Fades after first interaction.

### URLs
Every opened file has its own route and supports back/forward:
`/` (box) · `/work/[slug]` · `/about` · `/contact`. Direct loads show the box already blurred with that file open (no intro).

---

## 6. Components

### 6.1 Box (`<FileBox/>`)
Three SVG layers so cards can sit *inside* it: **back** (interior walls, dividers, back hatching) → **cards** (HTML/SVG, positioned on the isometric plane) → **front** (front face, label, rim lines that overlap the cards' bottoms).

### 6.2 Card in the box (`<FileCard/>`)
- Flat colored rectangle, transformed onto the isometric plane so it stands upright in its compartment, leaning back slightly (≈5–10°) like the CX card.
- Visible top edge shows: typed label (`Alanna on… LEARNING BY DOING`) and, on the featured card, a big display code + date.
- **Hover:** card slides up `14–20px` out of its slot, 240ms `--ease-out`. Neighbours stay put. Cursor pointer.
- **Press:** nudges down 2px for 90ms.
- **Focus:** same as hover + a 2px `--paper-white` outline offset 4px.

### 6.3 Opened file (`<FileView/>`)
> **Revised 2026-12-14 (tabs, order, body type):**
> - **Order, front to back:** About & Contact, References, then the projects (Videa, 4/20, Events, Menus).
> - **Tabs:** About & Contact and References show just their name, on the left. Projects show **"Project N"** on the left (numbered from the front: Videa is Project 1, Menus Project 4) and the project name on the right. The mark is gone. Desktop tabs are taller (60 units, folders 96 apart) and names larger (22px on the open tab, which is 52px tall). **A tab name is one size from box to open folder:** the open tab copies the name size measured in the box at rest (about 23px on a 1440-wide desktop, about 12px on a phone). Every tab shares one name size, the largest at which every name fits. Phone tabs are taller (80 units, folders 126 apart) and wider (56% of the folder), and during the flight the name counter-scales against the folder so it holds that size the whole way. In the box a name is 46% of its tab and centred between the tab top and the next folder edge, matching the open tab proportions.
> - **Body copy:** Arial Regular, **one size everywhere: 18px on desktop, 13px on phones.** Pages no longer shrink to fit: a section that runs long continues on the next page. Desktop pages are larger (up to 760 × 840) with tighter margins, so every reference, the longest included, fits one page at 18px. Headings (Nimbus Sans Condensed Bold), contact rows and reference names are the same size as the body.
> **Revised 2026-12-14 (Nimbus Sans Condensed):** tab names and page headings are **Nimbus Sans Condensed Bold** (Adobe Fonts project cog5uox, family `nimbus-sans-condensed`; the project also carries Nimbus Sans and Nimbus Sans Extended). Headings stay the same size as the body. Everything else stays General Sans. The Adobe project must list the live domain (and localhost) or the font will not load there.
> **Revised 2026-12-14 (General Sans everywhere):** one typeface, **General Sans** (Fontshare, 400–700), for all text: pages, buttons, captions, toggle and tabs (Courier Prime, Anton and Martian Mono are gone). The About folder is now **About & Contact**. Tabs are 42% of the folder width (was 28%), so every name, "About & Contact" included, sits at full size; a name that still can't fit shrinks just enough.
> **Revised 2026-12-14 (animations, strokes, dark mode, About + Contact):**
> - The 4/20 screens and the events mobile detail page play as looping **Lottie** animations (`lottie-web`, light build), written like images with a `.json` src. Reduced motion shows them still.
> - **One stroke width: 1.5px**, everywhere: box, folders (non-scaling, so slanted edges match), tabs, pages, images, contact rules, button underlines, focus ring.
> - **Light / dark toggle**, bottom left ("light / dark", current one underlined). Dark swaps foreground and background (near-black #0a0a0a, near-white #f5f5f5). Remembered between visits, set before first paint.
> - **About and Contact are one folder** (About): the bio from alanna.co, then the email and LinkedIn rows. The separate Contact folder and its paragraph are gone; folders are now About, Menus, Events, 4/20, Videa, References.
> **Revised 2026-12-14 (images, bigger box, flight):**
> - **Project images** from alanna.co live in `public/projects/<project>/`. Each image row is its own page right after the section it shows, written `![caption](/projects/…/file.png#WxH)`, one line per image; a row's images share one height and always fit the page. The HTML flow diagrams aren't carried over.
> - **Bigger box on desktop:** the box is centred and as large as fits 78% of the width / 84% of the height (was 62% / about half).
> - **Flight:** the folder's pose is blended by its parts (move, turn, scale, slant), so it never flattens mid-flight; it reads as pulled straight out. The mark no longer spins.
> **Revised 2026-12-14 (projects from alanna.co, mark, no shadow):**
> - Folders: About (from alanna.co/#about), **Menus** (Weedmaps menu redesign), **Events** (Weedmaps events), **4/20** (Weedmaps 4/20), **Videa**, References, Contact.
> - Each project is one story, **one section per page**: overview → opportunity (with the metrics to move) → investigation → what I learned → design decisions (within the team's constraints) → outcomes. Every page opens with a bold heading that states the point, then a lead paragraph that says what, why and the result. Lists use `**bold**` lead-ins.
> - Headings and body copy are the **same size** (headings bold). Each page shrinks to fit (desktop min 13px, phones 11px) and a project uses one size on every page: its tightest page's.
> - **The mark** (Asset 7) sits left of every tab name, 0.78em tall, centred on the lettering. Tab names are now ~32% larger on desktop than the original 12.5px.
> - **No cast shadow:** the box stands on the table line alone, centred on the screen.
> **Revised 2026-12-14 (General Sans, centred phone box):** tab names are **General Sans Semibold** (Fontshare), 20% larger on desktop (box tabs and the open tab, 17px). On phones the box itself (not its shadow) is centred across and up-and-down the screen, the table line follows its footprint and the shadow may run off the right edge.
> - **References on phones:** the open page is half the screen, so its margins are tighter (46/16/52px) and a quote may shrink to 11px (14px elsewhere). Eight quotes fit one page; the two longest (Karin Nord, Bobby Feingold) take two, 12 pages in all.
> **Revised 2026-12-14 (tabs, shadow, phones):**
> - Tab names are **title case with normal letter spacing** (Arial Bold), set in 12% from the tab's left edge; this replaces the all-caps justified treatment.
> - **Shadow:** light from the front-left above, so the flat shadow falls **back and to the right** across the table (cast from the box rim and the folder tops).
> - **Phones show the same box** as desktop: same angle and logo front, scaled to fit the width. Only difference: tabs are taller (50 vs 34 units) and folders spaced further apart (82 vs 58), so the names read at ~12px.
> **Revised 2026-12-14 (folders that open):**
> - **Tabs:** every folder's tab is on the **left**, so they step up and back through the box. Names are **ALL CAPS, Arial Bold**, each tracked (textLength) to fill its tab with the same side margins (12% of the tab each side). Same treatment on the flying and open tab.
> - **Opening:** the folder flies out closed and lands as the back panel; then its **cover opens from the spine**. Desktop: side by side — pages on the **right**, cover swings to the left. Phones: **top to bottom** — pages on the top half, cover swings down.
> - **Pages:** `next` turns the page over the spine onto the other side (blank back showing), stacking there; `prev` turns one back. On the last page: `prev` and **`start over ↺`**, which flips every page back in a quick cascade to the first.
> - **Close:** text fades, the cover shuts over the pages, then the folder flies back into the box.
> - The back panel's outline is drawn once above the cover, so the spine is a single clean line.
> **Revised 2026-12-14 (lid, pages in folders):**
> - **Lid:** on load the box falls in with a white lid on (overhanging slightly, deep enough to clear the tabs). After it lands the lid lifts straight up and away off the top of the screen, revealing the folders. Skippable; not shown with reduced motion.
> - **Opened folder:** the folder body (joined to its named tab) is the container; its **pages sit inside**, inset 18px (10px on phones). With one page you see just that page; with several, up to two pages behind peek out at the bottom-right as a stack. Close and paging controls sit on the front page.
> **Revised 2026-12-14 (logo, paging, contact, references):**
> - The box front carries the **ALANNA wordmark** (from the supplied logo, black), inset 7%; the front face has the logo's proportions (850.31 : 352.8).
> - Folders **never scroll**. Content flows into folder-sized columns; each column is a page, so long text continues on the next page. Author page breaks still force a new page.
> - A **References** folder (order 6, before Contact) holds one reference per page; a quote shrinks its type (down to 14px) to stay on one page.
> - **Contact** lists Email and LinkedIn as linked rows between thin rules.
> - Paragraphs have **no first-line indent**. Button hover underlines are **black**.
> **Revised 2026-12-14 (phones):** the open folder sits 10px in from the screen edges, below a 44px strip for its named tab. The tab's height eases from its size in the box to its open size during the flight.
> **Revised 2026-12-14 (open folder):** no stamp, no red hand-drawn circles, and no visible page heading (it stays for screen readers). Body text runs the full width of the folder inside its margins and starts below `[ close ]`.
> **Revised 2026-12-14 (title/box):** the box front reads **ALANNA / GARRIGAN / PORTFOLIO** — three lines, one word each, Martian Mono caps, each line justified (textLength) to ~90% of the front. The box is taller (H 320 angled / 300 front) to hold it. Walls are paper-thin so every top edge of the box is one identical line. An opened folder keeps its **named tab** on top (it flies with the folder and stays while open).
> **Revised 2026-12-14 (palette):** everything is **white with black lines and text**: wall, table, box faces, interior and folders are white; box outline, title, folder strokes and tab labels are black. The table is marked by a thin black line at the midline; the flat shadow is the one pale grey.
> **Revised 2026-12-14:** the opened page stays hidden until the flying folder lands, and hides again before it flies back.
> **Revised 2026-12-14:** the open is one motion — the folder flies out while the box blurs back, both ending together. Once open, **nothing else animates** (contents and annotations are just there). Focus rings appear only while using Tab, never after a click.
> An opened folder shows **only itself** — no pages fanned or stacked behind it. Extra pages are hidden underneath and slide in/out on next/prev.

Styled exactly like a card from `ref-cards.jpg`, but large:
- Flat file color fills a **landscape card** (max ~1000×680px desktop, near full-screen on mobile), square corners, no outline.
- Top-left: small typed label `Alanna on… FINDING INSPIRATION EVERYWHERE` / `FILE 04 — PROJECT NAME`.
- Body: large Courier Prime, hyphenated, first-line indent.
- Project images are placed as **flat rectangles with no border**, either inside the card or as additional overlapping cards behind it.
- **Multi-page files:** additional pages are separate colored cards stacked *behind* the main one at seeded small angles (the fanned cluster from `ref-cards`). Arrow keys / "next" bring the next card to the front (it slides out sideways and tucks behind the stack).
- Close: typed `[ close ]` text button top-right + Esc + click on background + browser back.

### 6.4 Annotations (signature detail, use sparingly)
Hand-drawn SVG marks in `--mark-red` (light files) or `--mark-cream` (dark files), 1.5px stroke, slightly wobbly:
- Scribbled **circle/cloud around one key word** per file (like "focus").
- Small **proofreading ticks/carets** between words.
- An optional **round rubber stamp** in a corner with the file's topic set on a circle path, 15–25% opacity.
Max **2 annotations per card**. They **draw on** after the text appears (§7.3).

### 6.5 Buttons & links
- Typed text in brackets: `[ next → ]`, `[ copy email ]`. No pill buttons, no fills.
- Hover: underline drawn under the text in the current mark color, left→right, 200ms.
- Copy email: label swaps to `[ copied ✓ ]` (slide up/out, slide in from below, 250ms).

---

## 7. Motion (modeled on designengineer.fyi)

The reference site's signature: **one long, smooth expo-out curve**, staggered entrances, and when something opens, **the rest of the page blurs, dims and recedes** while the item comes forward.

### 7.1 Easing tokens
```css
--ease-out:   cubic-bezier(0.22, 1, 0.36, 1);   /* default for almost everything */
--ease-inout: cubic-bezier(0.7, 0, 0.2, 1);     /* opening/closing a file */
--ease-draw:  cubic-bezier(.45, .05, .55, .95); /* line drawing */
```
Framer Motion spring for the flying card: `{ type: "spring", stiffness: 240, damping: 30 }`.

### 7.2 Intro — revised 2026-12-14 (every load of `/`, ~1.6s, skippable)
**Current:** only the wall + table show; then the box falls in from above the screen, lands on the table with two small bounces, and its shadow appears as it lands. The steps below are the original, retired intro.

1. Black page.
2. **Box draws itself in white lines** (`stroke-dashoffset` → 0), 800ms `--ease-draw`; faces fill `--paper-white` just behind the strokes.
3. **Filler hatching** sweeps in row by row, 300ms.
4. **Colored project cards drop into their slots** from above, 600ms `--ease-out`, **70ms stagger**, tiny settle.
5. "ALANNA'S PORTFOLIO" appears on the front face with a left→right clip-path wipe, 500ms.

### 7.3 Opening a file (the key moment)
1. Card **slides straight up out of its slot** along the isometric axis, 250ms `--ease-out`.
2. Card **un-skews from isometric to flat** and flies to center, growing into the `FileView`, 800ms `--ease-inout` (shared element / `layoutId`).
3. Simultaneously the **box scene recedes**: `filter: blur(18px); opacity: .25; transform: scale(.94)`, 900ms `--ease-inout`.
4. Contents **reveal in a stagger**: label → body → images, each `opacity 0; blur(10px); translateY(14px)` → clear, 700ms `--ease-out`, 60ms stagger.
5. **Annotations draw on** last (stroke-dashoffset), 500ms `--ease-draw`, 150ms after the text settles.
6. Extra pages **fan out** behind the main card into their seeded angles, 600ms `--ease-out`, 50ms stagger.
7. **Closing is fast** (~450ms): contents fade 200ms, card flies back, re-skews, slides down into its slot with a small settle; box un-blurs.

### 7.4 Micro-interactions
| Element | Motion |
|---|---|
| Card hover in box | slide up 14–20px, 240ms `--ease-out` |
| Card press | down 2px, 90ms |
| Next page in file | front card slides out right + rotates 4°, tucks behind stack, 500ms |
| Text button hover | underline draws left→right, 200ms |
| Idle (optional) | after 5s idle, the featured card lifts 8px once and settles. Never loop. |

### 7.5 Rules
- Animate only `transform`, `opacity`, `filter`, `clip-path`, and SVG `stroke-dashoffset`.
- No scroll-jacking.
- **`prefers-reduced-motion: reduce`:** no drawing intro, no flying, no blur; files open with a 200ms crossfade; annotations shown static.

---

## 8. Responsive

| Width | Behavior |
|---|---|
| ≥1024px | Big isometric box, may bleed off right/bottom edge. Hover states on. |
| 640–1023px | Box scaled to ~95vw, keep all compartments. |
| <640px | Rotate the view so the box is seen **from the front, more top-down**, with cards in one or two compartments; card labels must be ≥12px. If too many cards, scroll the box horizontally inside (snap per card). Opened file = **full-screen card**, body text `1.15rem`. Touch targets ≥44px. |

No information is hover-only.

---

## 9. Accessibility

- Under the drawing: `<main>`, `<h1>` "Alanna's Portfolio" (visually the box label), and `<nav aria-label="Files">` with one real `<button>` per card, labelled with its full title.
- Opened file is a `role="dialog"` + `aria-modal`, focus moves to its label, focus is trapped, and returns to the card on close.
- Keyboard: Tab through cards, Enter/Space opens, Esc closes, ←/→ flips pages inside a file.
- Box line art, hatching and annotations are `aria-hidden`. If an annotation emphasises a word, wrap that word in `<em>` too.
- Focus ring always visible (2px, `--paper-white` on black, `--ink` on light files).

---

## 10. Performance

- Lighthouse ≥90 mobile; LCP < 2.5s. Box is inline SVG (no image request).
- Hatching: generate with a repeating SVG `<pattern>` rather than hundreds of `<line>` elements.
- Images AVIF/WebP with `srcset`; preload a file's first image on card hover/focus.
- Fonts: Courier Prime (400, 400 italic) + Anton only, subset, `font-display: swap`.

---

## 11. Tech

- **Next.js (App Router)** + **Framer Motion** (`layoutId` for card → file, `AnimatePresence` for open/close).
- CSS variables for every token above.
- Isometric helper: one util that maps (x, y, z) → screen coords so cards, label and lines all share the same projection.
- Content: one MDX file per card:
  ```yaml
  ---
  title: Finding inspiration everywhere
  slug: inspiration
  label: "Alanna on… FINDING INSPIRATION EVERYWHERE"   # text on the card's top edge
  compartment: about      # work | about | other
  color: orange           # pink | orange | yellow | sage | coral | slate | plum | forest
  featured: false         # true = sticks up highest, shows display code
  code: "CX¹"             # display code for featured/work cards (optional)
  dates: "2025.3–2025.8"  # optional
  annotate: "focus"       # word to circle (optional)
  order: 3
  ---
  ```
- Adding a file = adding one MDX file; the box re-lays-out its compartments automatically.

---

## 12. Do / Don't

| ✅ Do | ❌ Don't |
|---|---|
| White isometric line art on black | Color, gradients or shading on the box |
| Flat colored files, no outlines, square corners | Outlines, rounded corners or drop shadows on files |
| Courier Prime everywhere for text | Sans-serif body text |
| Anton/condensed display for the big moments only | Display type for paragraphs |
| 1–2 hand annotations per file | Covering files in doodles |
| Seeded small rotations when fanned | Random angles that change every load |
| Blur + recede the box when a file opens | Hard page reloads |
| Fast closes, slower opens | Making users wait on every close |

---

## 13. Open Decisions

- [ ] List of cards with labels + which compartment each goes in: `__________`
- [ ] Color for each card: `__________`
- [ ] Featured card + its display code (e.g. "CX¹"): `__________`
- [ ] Display font: **Anton** (default) / Six Caps (more condensed)
- [ ] Second box tier in the background: yes (default) / no
- [ ] Intro animation on first visit: yes (default) / no



### Revision: body size, line height, tab proportions

Body copy is 19px on desktop, the largest size at which the longest page (Karin Nord's reference) still fits one page, so every section fits one page; 14px on phones, where the longest pages continue onto further pages at any readable size, line height 1.6 everywhere, references included. In the box, tab names are squeezed sideways to undo the camera, which draws folders about 10% wider than tall, so the condensed face keeps its true proportions, as on the open tab. About opens with "Hi, I'm Alanna." as plain body copy; Email and LinkedIn are plain lines with no rules.

In flight, the tab name keeps its size through a smooth per-frame counter-transform (scale only, so it keeps the folder's turn and slant) instead of a changing font size, which made the letters wobble.


### Revision: Martian Mono body, one page on phones

Body copy is Martian Mono Regular, line height 1.85, 14px on desktop: the largest size at which every written page (the longest is Karin Nord's reference) fits one page. 12px on phones, which now show one full-height page at a time (turned pages flip down out of view); there only the longest references and one Events section continue onto a second page. Reference names are regular weight, not bold.


### Revision: project names

Projects are labelled Dental AI (Project 1), Holiday Campaign (2), Event Marketplace (3) and Menu Redesign (4). Tabs are wider to fit them at the same name size: 54% of the folder on desktop, 76% on phones. The shared name size allows for the squeeze names get in the box.


### Revision: tab on the right edge when open

An opened folder is the box folder turned a quarter turn clockwise: as it flies out it turns, so its tab (on the top edge in the box) ends up standing on the right edge of the open folder, the name reading top to bottom ("Project N" at the top, the project name at the bottom). The tab stands out 52px on desktop, 34px on phones; the spread leaves room for it on the right.

The open tab ends in an X (a 1.5px drawn cross, upright) that closes the folder; the [ close ] button is gone, and pages start higher (top margin 32px desktop, 24px phones).

Tabs read as one line from the left: "Project 1 — Dental AI" (an em dash between, with spaces); About & Contact and References just show their name. The X closing an open folder is as tall as the capitals of the tab name. Small interface text (pager, prev / next, start over, Light / Dark, the hint) is Martian Mono; Light and Dark are capitalised.

Headings on a page are set exactly like the folder's tab name: Nimbus Sans Condensed Bold at the tab name's size (22px desktop, about 11.5px phones), measured from the box drawing.


### Revision: transparent figures, title case

Images and animations have no backing: they sit straight on the page, light or dark. Only full-bleed screenshots (images with no transparency of their own: the research documents, the Figma canvas, the Drive and video screenshots) get a 1.5px outline; the site reads this from each file. Section headings are in title case.

### Revision: phone box, lines, About photo

Phones: the box turns less (12° instead of 22.5°) and fills the screen width, with wider tabs, so tab names read at about 16px in the box and on the open folder (was 11.6px). Light / Dark hides on phones while a folder is open. All lines use one width, `--stroke`: 1.5px, or 4/3px on 3× screens so every line lands on whole device pixels and looks the same. Dental AI is a single page. About opens with a small portrait. Body copy supports [links](https://…), opening in a new tab.

### Revision: phone box size, copy, footer

Phones: the box is sized by its front face (the ALANNA wordmark fills the width) and its right side runs off screen; folders stand 22 units in from the walls so their edges don't sit on the rim. Tab names are 18.7px closed and open. The table edge is an SVG line like the box, so all lines match. "pull a file" is gone; "© Alanna Garrigan 2026" sits left of Light / Dark. Project copy was cut by about a third, and each heading names its part of the story and its takeaway (Opportunity, Research, Findings, Decisions, Outcome). Dental AI's heading is "Coming Soon".

### Revision: phone opening, cursor, Resume

Phones have no cover flip: the flying folder carries its current page, which fades in on the way out of the box and out on the way back. The cursor is the site's icon (PNGs in `public/cursor`, made from `app/icon.svg`), white in dark mode, one size everywhere. Resume sits between About & Contact and References; its wording comes from the previous site. Headings can hold links, and "  - " makes a sub-bullet.

Linked titles (Resume companies) carry a small up-right arrow and underline only on hover, drawn in from the left like prev / next.

About: the portrait fills whatever height the text leaves (`{{fill}}`), left-aligned; with no page buttons the page uses equal top and bottom margins. Resume lists use solid bullets, open for indented points; other folders keep the dash.

Desktop pages are double-sided: page 1 alone, then spreads (2–3, 4–5 …), counted that way in the pager. Phones stay one page at a time.

Light / Dark is text: the one in use is full strength, the other grey, no underline. The flower sits between the name and the year in the copyright line.

The last page of Menu Redesign holds a phone the visitor scrolls (`components/StorePhone.tsx`): status bar and buttons stay fixed, the tabs stick beneath them. It never scrolls by itself.

Framed mockups never play by themselves: visitors scroll them (`components/ScrollMock.tsx`, measurements per mockup), with header and navigation fixed. A mockup needs a full-length screen to scroll; those with only one screenful stay still images.

Clients are listed in their own Freelance folder (`content/freelance.mdx`, at the back of the box), never on the box or in About. A `<!-- page: cover -->` page still prints inside a folder’s cover on desktop, but no folder uses one now.

Menu Redesign shows the old menu in the same scrolling phone as the new one: alone on Opportunity, and behind a Before / After switch on Outcome (opens on After; the switch is set like Light / Dark). In content, `{{fill before-after}}` above two screens makes the switch.
