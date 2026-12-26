# MAE 3293 interactive lessons

Instructions for people and AI agents (Claude Code, Codex) editing this repository.

## What this is
- A static site on GitHub Pages, served from the `master` branch (repository root):
  https://kursatkara.github.io/MAE3293_Fundamentals_of_Aerodynamics/. `.nojekyll` makes Pages serve files as they are.
- `index.html` (course home), `lessons/<slug>.html`, `calculators/<slug>.html` and `playgrounds/<slug>.html` are **built files**. Edit `src/`, run `npm run build`, and
  commit the sources and the built pages together.
- Each lesson, calculator and playground must stay a single self-contained file: no network requests (fonts embedded, equations pre-rendered to
  SVG by the build). Students download lessons from Canvas and use them offline.

## Workflow
1. `npm install` once.
2. Edit `src/`. Use `npm run dev` for quick previews (loads MathJax and fonts from CDNs).
3. `npm run build`, then `npm run check`: both must pass (the build fails on any TeX error; the checks fail on
   any table mismatch, duplicate id, unlabeled input, NaN in a figure, heading skip, horizontal overflow at 390 px,
   network request, script error, or link to a missing course page or asset).
4. After a change to a figure used in a preview, or a title, run `npm run previews`.
5. The site icon is `src/shared/favicon.svg` (tabs) and `src/shared/icon-large.svg` (Home Screen, with thinner lines):
   a diamond airfoil at Mach 2.5 with computed shock angles (the fans are drawn narrower than in theory). After changing either, run `npm run icons` (writes the PNG copies in `assets/`
   for older Safari and the iPad Home Screen) and `npm run build`.
6. Work on a branch and open a pull request; merging to `master` publishes.

## Adding a chapter
1. Add an entry to `src/course.json` in chapter order: `slug` (file name, words joined by hyphens, describing the
   topic, not the chapter number), `chapter` (a number, or a range such as `"17–19"`), `title` (Title Case), `scripts` (shared scripts it needs, in order),
   `summary` (course home), `description` (search and link previews), and `image_alt`. Add `"gamma": false` for incompressible
   flow: the lesson then has no γ input.
2. Create `src/lessons/<slug>/body.html` (lede, contents nav `#toc`, sections) and `modules.js` (interactives). Copy
   the structure of an existing lesson: sections are `<section class="sec" id=… aria-labelledby=…>` with a `.sechead`
   eyebrow naming the textbook section, and every interactive registers a draw function in `renderers` so the
   γ input redraws it.
3. Reuse `src/shared/kit.js` (plot frames, curves, drag-to-set, known-quantity inversion, example tabs and
   example tables) for new interactives. Put gas-dynamics functions used by more than one lesson in `src/shared/` and give
   them a check in `tools/check-tables.js` against Anderson's appendix tables.
4. Worked examples: `exTable(id, rows, def)` shows one **Result** column. Each row is
   `[quantity, relation used, result, hand value, highlight, differs]`; the hand value is the solution from the notes
   (Appendix tables, γ = 1.4). It stays hidden until the reader turns on the switch "Compare with the hand solution
   (Appendix tables)", which `src/shared/lesson.js` adds above every table with a hand column; pass `def` true only for
   the original inputs. If no row has a hand value (`null` or left out), the table has no such column and no switch. Set `differs` on rows where the notes and the result disagree, and explain why in the
   `.exnote` under the table (the row then carries a †).
5. Add a card to `CARDS` in `tools/preview-images.js` (the link-preview image), and draw the course-home thumbnail
   `src/thumbs/<slug>.svg`: one simple sketch of the chapter's central idea, `viewBox="0 0 400 210"`, no title text,
   colors from the figure tokens, `aria-hidden="true"`, and marker ids unique on the page. Then
   `npm run build && npm run previews && npm run check`.
6. The previous and next links, the course home list, and the canonical and Open Graph URLs come from the manifest.

## Adding or porting a calculator
All six calculators live here (they replace the old `MAE3293-Compressible-Aerodynamics-Calculator` site, whose pages forward
here). To add one:
1. In `src/course.json`, `calculators` lists every calculator in display order. Each entry needs `slug`, `title`, `summary`,
   `scripts`, `description`, `image_alt`, and `lessons` (`[lesson slug, section id, label]` for the "Where these
   relations come from" list). An entry with `legacy` (a URL) instead links to a page elsewhere.
2. Create `src/calculators/<slug>/body.html` (lede and sections) and `modules.js`, plus an optional `style.css` for
   page-only styles. Use the shared, table-checked functions in `src/shared/`; do not copy formulas.
3. When a calculator replaces an existing one, run both on the same inputs over several γ and compare every output
   (they must agree to display rounding). Then draw `src/thumbs/<slug>.svg` (as for lessons; the sketch shows what
   the calculator takes as input) and add its `CARDS` entry (`dir: 'calculators'`) in `tools/preview-images.js`.

## Adding a playground
A playground is one experiment as a figure of 1600 x 900 units, with a tutorial, questions, two cases to compare and an
equation behind every point. The page around it is the same for all (`src/templates/playground.html`, `src/shared/playground.js`).
1. In `src/course.json`, add an entry to `playgrounds`: `slug`, `group` (`low` or `high`), `eyebrow`, `title`, `summary`,
   `description`, `image_alt`, `reading`, and `lessons` (as for calculators; the lesson then links back by itself).
   `scripts` names shared scripts beyond `core.js`, `quasi1d.js` and `figures.js`.
2. Write `src/playgrounds/<slug>/figure.js`. The comment at the top of `src/shared/figures.js` gives the format. All four
   teaching parts are expected: `steps`, `lesson`, a second case `v.ref`, and `f.tip`. State the model with `terms()`.
3. Playgrounds use γ = 1.4 and have no γ input. Colors are token names (`'exp'`, `'comp'`), never hex values.
4. Verify every number quoted in a text by computation and add it to part 3 of `tools/check-playgrounds.js`.
5. Draw `src/thumbs/<slug>-playground.svg`; the preview image needs no `CARDS` entry.

## Content
- Facts, worked examples, and numbering follow Kursat Kara’s lecture notes and J. D. Anderson, *Fundamentals of
  Aerodynamics*. Verify every worked number by computation; when the notes and a computed value disagree, show the
  computed value and say so neutrally in the note under the example (and mark the row as differing).
- Problem statements of worked examples (`<p class="problem">`) are written in our own words. Keep the textbook's
  numbering, data and question, but never copy the textbook's wording.
- Precise terminology, as in a paper: name the flow, the method, and the quantity. Text in the third person or
  "we" for derivations; no marketing phrasing.
- Footer credit: “Based on Kursat Kara’s lecture notes, following J. D. Anderson, *Fundamentals of Aerodynamics*.”

## Style (shared with the calculator)
- Fonts: Source Serif 4 (headings, numbers) and Source Sans 3 (body). Square corners. Accent is OSU orange.
- Figure colors are tokens in `:root`, repeated in both dark-mode blocks (`@media (prefers-color-scheme: dark)` and
  `:root[data-theme="dark"]`): red `--comp` for compression and shocks, blue `--exp` for expansion, gray `--mach` for
  Mach waves. Add new colors as tokens, never hard-coded.
- Theme and text size use the calculator's `localStorage` keys (`theme`, `font-size`), so the choice carries over.
- Accessibility (WCAG 2.1 AA): every figure is an `svg role="img"` with an `aria-label` that describes it, every
  input has a label, headings go h1 → h2 → h3, and pages work at 390 px without horizontal scrolling.
