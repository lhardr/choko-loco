# Handover: Harders Choko Loco Designer (build as a mobile-first web app)

Source of truth for this repo. Reference prototype: `reference/choko-loco-reference.dc.html`.

## Goal

Build "Harders Choko Loco Designer", a small web app where guests design a filled chocolate (bonbon) and see it drawn as a hand-sketched notebook illustration in the style of the drawings in the TV show "Den Store Bagedyst" (a cross-section with hand-lettered labels and arrows to each filling layer, plus the whole chocolate seen from above).

It must work well on **iPhone and iPad (Safari)** as well as desktop. Guests use it on their own phones at a dinner party, so first load must be fast and the touch interaction has to feel solid.

All UI copy is **Danish** (use the exact strings in the reference file). Look: warm and cosy Christmas, with pine green, cranberry red, gold and cream.

## The reference implementation

`reference/choko-loco-reference.dc.html` is a working prototype made in Claude Design (a custom component format: `<x-dc>` markup with `{{holes}}`, `<sc-for>`, `<sc-if>`, and a `class Component extends DCLogic` script whose `renderVals()` feeds the template). **Do not try to run that format.** Port it:

- Copy the data tables (FORMS, SHELLS, COLORS, PATTERNS, PLACES, TRANSFERS, FLAVORS) exactly from its script.
- Copy the geometry exactly: the top-view paths per form, `prof()` (cross-section outer/inner profile per form kind: dome, box, facet, cone), the layer band maths in `renderVals()`, `rng()` (seeded PRNG) and `paintPath()` (one SVG path per paint layer for fuld, spatter, swirl, strokes, twist, dots, with its soft-edge filter), plus the paint filters `soften`, `smear`, `smudge` in `<defs>`.
- Copy the SVG drawing (viewBox `0 0 1000 640`): defs (wobble filter, arrow marker, transfer-sheet patterns, crumb pattern, clip paths), the cross-section group, the label/arrow groups and the top-view group.
- Copy the colours, fonts and visual style.

## Stack and hosting

- Vite + React + TypeScript, no backend. All state is client-side.
- Public GitHub repo `lhardr/choko-loco`. Deploy to GitHub Pages via GitHub Actions on push to `main` (Vite `base` is `/choko-loco/`).
- Installable PWA (manifest, icons, `apple-touch-icon`, `apple-mobile-web-app-capable`, theme colour `#1E3528`). Service worker optional; if added, a new deploy must be picked up on the next reload.

## Features (parity with the reference)

1. **Navn på kreationen**: text input. The name becomes the drawing title. If empty, the flavour name is used.
2. **Form**: 11 moulds, each a button with an SVG icon: Dråbe (teardrop, thick at the bottom and pointed at the top), Blød diamant, Hjerte, Halvkugle, Oval halvkugle, Magnet firkant, Magnet diamant, Diamant, Kegle, Kirsebær, Kvart kugle.
3. **Chokolade til skallen**: Hvid, Mørk and Gold. Ruby is shown but disabled with "udsolgt".
4. **Mønstre i kakaosmør**: a layered builder.
   - Choose Mønster (Fuld farve, Spatter, Swirl, Strokes, Twist, Dots), Placering (Hele, Venstre, Højre, Top, Bund) and Farve (18 swatches in two groups: "Roxy & Rich, 56 g" and "Roxy Gemstone, 2,5 g og pulver"). Then tap "Påfør …" to add a layer.
   - The patterns must look organic, like real cocoa-butter work, not vector clip-art:
     - **Fuld farve:** a full coat. "Hele" covers the whole chocolate; a half placement covers that half with a soft dividing edge. Several full coats can be stacked, and a later coat lies underneath the earlier layers (exactly as painting a mould: the first layer applied is drawn last, on top).
     - **Spatter:** many small dots of mixed size.
     - **Dots:** a loose grid of round dots.
     - **Strokes:** wide, tapered, slightly bent brush strokes.
     - **Swirl:** one broad spiral band widening outwards.
     - **Twist:** a finger smudge, a wide round dab trailing into a thin curved smear.
   - Every layer is slightly transparent (0.76–0.9; a full coat 0.95), and its edges are softened by the `soften`, `smear` or `smudge` filter. Overlapping layers should blend visibly.
   - At most 8 layers. The same pattern can be used many times in different colours and placements.
   - Each layer stores its own random seed when it is added, so it never re-randomises afterwards.
   - The first layer applied is the outermost on the finished chocolate, so it is drawn on top. Show "Påførte lag · n af 8" with a Fjern button on each row, plus "Fjern alle".
   - There is no airbrush.
5. **Transfer sheet**: Ingen, Mistelten, Gavepapir, Julekugle. Only shows on the magnet moulds. On other moulds, show the hint text from the reference.
6. **Smag**: 9 flavours with filling layers (top to bottom). The cross-section draws these as bands clipped by the inner shell, with a crumb texture on crumble layers.
6b. **Kombiner selv (max tre)**: an extra section after Smag where guests build their own filling from up to three components. Decisions:
   - Components, exact strings and order (typed `COMPONENTS` table in `src/data.ts`, same layer semantics as FLAVORS: colour, crumb texture, weight `w`): Hindbærganache `#C0335A`, Blåbærganache `#5A3768`, Kirsebærganache `#8C1D2E`, Rosmarin og honning ganache `#A9A66A`, Nougatcrunch `#9A6A3F` (crumb, w 0.8), Lakridskaramel `#2B2320`, Cheese cake `#F2E6C4`, Saltkaramel `#C47A2C`, Pæregele `#CFCB6E`, Ananasgele `#F0C541`, Kokosrom `#F3ECDD`, Saltmarcipan bund `#E4D0A3` (w 0.7), Nøddecrumble bund `#94643A` (crumb, w 0.7).
   - Section heading "6 · Kombiner selv (max tre)" on wide layouts; on narrow layouts a sixth accordion section "6 · Kombiner selv" (one open at a time, summary "n af 3" or "Ingen"). Helper text: "Vælg op til tre fyld. … Bunden lægges altid nederst."
   - Toggle buttons (`aria-pressed`, ≥ 44 px, 2-column grid with a colour dot). At three chosen, the other buttons are `disabled` and "Højst tre." shows. Below: "Dit fyld oppefra · n af 3" with a Fjern per row and "Ryd". Tapping a chosen button also removes it. Long compound names may break only at the joint (Kirsebær|ganache), via `<wbr>`.
   - Mutually exclusive with the preset flavour: a combo with ≥ 1 component replaces the preset in the drawing; no preset button is pressed and Smag's summary says "Egen kombination". Picking a preset clears the combo. `flavor` is kept while a combo is active, so removing the last component returns to the earlier preset.
   - Cross-section order (top → bottom): components in the order chosen, except items ending in " bund", which always go last (keeping their relative order).
   - Drawing: labels are the names uppercased. A label that would need to go below the 16 px minimum is wrapped onto two lines at the best word break (both lines one size) instead of being squeezed. Title without a name: the names joined with " & "; subtitle with a name: `… · ` + the joined names. The `aria-label` lists the fillings.
   - Box: each saved item stores `combo` (array of component ids). The card shows the joined names as title (when no name, clamped to 3 lines) and "Egen kombination" in the meta; Vis igen restores it. Older boxes without the field load as an empty combo. The storage key is unchanged (`choko-loco-box-v1`).
   - Overrask mig: in about 1 of 3 cases a random combo of 1–3 components, otherwise a random preset with an empty combo.
7. **Drawing**: notebook page on a wooden table with a red ribbon. Title and subtitle, cross-section with uppercase hand-lettered labels (Gochi Hand) and arrows, shell label, top view with paint layers clipped to the form, gloss, Kegle ridges and Kirsebær emboss, transfer pattern, paint summary label ("n LAG I FORMEN" plus pattern names) and transfer label.
8. **Overrask mig**: randomises form, shell (never Ruby), 1–4 random paint layers, transfer (only on magnet moulds) and flavour (about 1 in 3 times an own combination, see 6b).
9. **Æsken**: "Læg i æsken" saves the current design. Each saved card shows mini icon, title, meta and "Vis igen". Also "Tøm æsken". New: persist the box in `localStorage` (try/catch) so a reload keeps it.
10. **New: Gem billede**: export the drawing as PNG. Rasterise the SVG to a canvas at 2x with fonts inlined first. On iOS use `navigator.share({ files })` where supported, otherwise download. Nice-to-have, built last.

## iPhone and iPad requirements

- **Layout:**
  - Phone (< 700 px): drawing at the top in a `position: sticky` block, at most ~45 % of viewport height. Controls below as collapsible sections (Form, Skal, Mønstre, Transfer, Smag, Kombiner selv), only one open at a time. Primary actions ("Påfør", "Læg i æsken") in a bottom bar respecting `env(safe-area-inset-bottom)`.
  - iPad portrait: same as phone, more room.
  - iPad landscape and desktop: two columns, like the reference.
- **Viewport:** `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` and `100dvh`, not `100vh`.
- **Touch:** every tap target ≥ 44 × 44 px; no hover dependency; `touch-action: manipulation`; swatch grid must not cause horizontal scroll.
- **Text input:** font size ≥ 16 px.
- **Safari SVG performance:** `feTurbulence` + `feDisplacementMap` + blur is expensive on iOS and now runs on up to 8 paint layers. Memoise each layer's path (`useMemo` keyed on the layer). Keep the wobble filter (`wob`) on line art only. If interaction lags on an iPhone, rasterise the finished paint stack once per change to an offscreen canvas / `<img>` and show that instead of re-filtering live SVG. Keep the soft organic look; do not drop the filters as a fix.
- **Fonts:** self-host Fraunces, Nunito Sans, Gochi Hand (woff2). Æ, Ø, Å must render in Gochi Hand.
- **Accessibility:** real `<button>` with `aria-pressed`; SVG `role="img"` + descriptive `aria-label`; text contrast ≥ 4.5:1.

## Done when

- `npm run build` passes with no TS errors.
- GitHub Pages URL is live and serves latest `main`.
- At 375×667, 390×844, 430×932, 820×1180, 1180×820, 1440×900, Playwright (WebKit) screenshots confirm: no horizontal scroll; drawing visible while controls are used; bottom bar does not cover content; every flow works (form, shell, flavour, add 3 paint layers and remove one, Overrask mig, Læg i æsken, reload keeps the box, Vis igen).
