# Outland Gear — Design Improvements

**Analysis date:** 2026-12-25
**Direction alignment:** 2026-12-25 — documentation-only revision after owner approval of the art direction
**Project type:** Demonstration static multi-page e-commerce front end (HTML, layered CSS, Vanilla JavaScript, local JSON data)
**Status:** Art direction approved — Modern Expedition; four of nine improvements (44.4%) completed (IMP-DESIGN-01 through IMP-DESIGN-04), the remaining five are proposed and not authorized for implementation
**Analysis mode:** Evidence-based creative design review
**Focus:** Project-wide design

## 1. Methodology and evidence

- **Project areas:** home, catalog, product, travel-kit, cart, checkout, about, contact, FAQ, terms, and 404 pages, plus the shared header, footer, and project-information modal.
- **Source:** canonical HTML, `css/`, `js/modules/`, `data/*.json`, `scripts/build-dist.mjs`, and the image and logo files under `assets/`.
- **Documentation:** `README.md`, `AGENTS.md`, `THIRD-PARTY-NOTICES.md`, `docs/CHANGELOG.md`, and the archived plan, audits, and improvement reports. No active root `PLAN.md` or earlier design report exists.
- **Visual inspection:** performed directly on rendered source pages in Chromium, in both themes. Section 9 lists viewports and limits.
- **Evidence labels:** `Source`, `Runtime` (measured in the browser), `Visual` (seen in rendered output), `Historical`, and `Design judgment` (professional interpretation, not a defect claim).

The archived UI cycle already unified card spacing, price notation, heading tokens, chips, and focus indicators. The proposals below build on that work and do not reopen it.

Findings, measurements, and current-state descriptions record the original analysis. The direction alignment revises only the direction, proposals, dependencies, acceptance criteria, sequence, and decision status.

## 2. Executive design assessment

Outland Gear has a disciplined interface and a clear natural palette. Its strongest assets are the hero landscape, the consistent studio shots of the four photographed products, structured product data, and copy that argues for concrete, practical choices.

The principal limitation is that this character rarely reaches the layout. After the hero, the home page consists of 17 cards of similar weight on one background. Product data, the most distinctive material the shop owns, is almost invisible while browsing. 31 of 35 products share one placeholder illustration.

The opportunity is to let the gear and its data carry the design, set in landscapes that give them context. The approved direction, **Modern Expedition**, combines the **Expedition Sheet** design system with **Dawn Basecamp** photography. One immersive landscape sets the scene, then refined surfaces, precise figures, and packing lists do the work.

## 3. Current design identity

### Brand and first impression

The forest, sand, and moss palette suits the subject and is recognizable. The mark is less stable. The header and footer use a detailed emblem with an empty ribbon. The social image uses a different emblem with a cabin, crossed axes, and slab lettering. The storefront photograph shows an oval mark with serif capitals, and photographed products carry a simplified mountain arch with "OUTLAND".

### Typography and editorial hierarchy

Sora for headings and Inter for text is a sound pairing with Polish glyph support. The scale is compressed below the hero: subpage `h1` is 28 px, every home `h2` is 20 px, and every home `h3` is 18 px. Section titles and card titles therefore read at nearly the same level. Card prices are 14 px, smaller than the product name.

### Composition and rhythm

Home sections share the same background, 40 px vertical padding, and kicker, title, lead, card-grid sequence. The consistency is useful, but nothing signals which section matters most.

### Color and material language

One card recipe (white fill, 12 px radius, border, small shadow) serves products, categories, benefits, kits, FAQ items, cart rows, and forms. The same mint radial gradient appears on the home, about, and FAQ panels and on every subpage opening. The hero is forest ink, while the footer and the dark-theme modal shift to navy.

The warm accent `--color-sun` is defined for both themes but never used. Amber already appears in the photography, on the backpack base, tent poles, and guy lines.

### Imagery and visual storytelling

The hero landscape is atmospheric and relevant. Studio product shots share neutral light and olive tones. Outside these, imagery is sparse: category and kit cards on the home page have none, and all three kit pages open with the generic placeholder.

### Motion

Motion is limited to short state transitions and respects reduced-motion preferences. This restraint fits the project and should be preserved. No motion proposal is made.

### Responsive art direction

Layouts collapse safely, with no horizontal overflow in the checked views. Smaller widths repeat the desktop order as one long stack: the home page is 3,995 px tall at 1440 px and 9,392 px at 375 px.

### Supporting-page consistency

Supporting pages are coherent and readable. Cart, terms, contact, and about all open with the same gradient band, so task, legal, and story pages feel interchangeable.

### Strengths to preserve

- Forest, sand, and moss palette, and the Sora and Inter pairing.
- Restrained motion, visible focus indicators, and complete light and dark themes.
- Warm, concrete Polish copy about real trip scenarios.
- Neutral studio product photography with olive and amber accents.
- Structured data: every product has four specifications, and weight is present for all 35.

## 4. Design prerequisites

These are confirmed defects or missing inputs. They are not design proposals and need separate handling.

| Prerequisite                                   | Evidence                                                                                                                                                                                                                   | Follow-up boundary                                                                                                                         |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Badge contrast on product images               | Runtime: dark-theme "Eco" text measured 2.13:1 and "Limited" 2.53:1. Calculated light-theme "Limited" is 3.47–3.62:1. The text is 12 px semibold.                                                                          | **Completed** (DESIGN-FIX-01, below). Correct as an accessibility defect before IMP-DESIGN-01 assigns badge colors.                        |
| Home copy that the catalog does not support    | Source: the hero promises "odzież termiczną" and the camping card lists "śpiwory", but the catalog has no such products. No product costs 129 zł; backpacks start at 279 zł and the weekend kit's cheapest item is 139 zł. | **Completed** (DESIGN-FIX-03, below). Owner corrects the content before IMP-DESIGN-04, 06, and 07 give it more prominence.                 |
| Missing product and kit imagery                | Source: 31 of 35 products and all three kits use `product-placeholder-01.svg`, which carries the English text "PRODUCT IMAGE COMING SOON".                                                                                 | Owner decides how images will be produced. Required for final approval of IMP-DESIGN-05 and 06.                                            |
| Limited source resolution                      | Source: the largest hero source is 1200 × 800 px and product sources are about 640 × 427 px. Runtime: the product gallery displays at 638 px wide.                                                                         | **Completed for the home hero** (IMP-DESIGN-04). Product media and photographic scene openings in IMP-DESIGN-09 still need larger masters. |
| Unresolved CSS custom properties               | Source: `--lh-relaxe` (`css/pages/index.css`), `--lh-4`, and `--transition-base` (`css/components/cards.css`) are not defined. Runtime: the hero subtitle falls back to a 24 px line height.                               | **Completed** (DESIGN-FIX-02, below). Correct before IMP-DESIGN-02 tunes typography.                                                       |
| Daily carry call to action leads to no results | Source: the kit links to the search phrase `edc`, which matches no product. Historical: recorded and left open in the UX cycle.                                                                                            | **Completed** (DESIGN-FIX-04, below). Resolve before IMP-DESIGN-06 emphasizes the kit actions.                                             |
| Desktop header layout at enlarged font sizes   | Runtime: with 24 px browser text the navigation wraps into two rows. With 32 px text the search form covers 80 px of the wordmark, and the header grows from 81 px to 399 px.                                              | **Completed** (DESIGN-FIX-05, below). Shared header defect found while verifying IMP-DESIGN-04.                                            |

### DESIGN-FIX-01 — Badge contrast on product images

- **Status:** COMPLETED — implemented and verified (2026-12-26).
- **Result:** Each badge variant uses a dedicated text color and opaque background token pair per theme, and the context-specific dark-theme overrides were removed. The lowest measured contrast is 5.40:1 in the light theme and 5.55:1 in the dark theme.
- **Verification:** Rendered-pixel contrast in the `dist/` preview at 1440 px rose from 2.04:1 to 7.05:1 for dark "Eco", 2.43:1 to 6.36:1 for dark "Limited", 3.30:1 to 5.40:1 for light "Limited", and 1.20:1 to at least 7.30:1 for "Bestseller" over dark imagery. Badge size, position, and typography were unchanged; lint, 69 build tests, and all 106 Playwright tests passed.

### DESIGN-FIX-02 — Unresolved CSS custom properties

- **Status:** COMPLETED — implemented and verified (2026-12-27).
- **Result:** The three undefined references now use existing tokens: `--lh-relaxed` for the hero subtitle, `--lh-base` for the contact address, and `--transition-fast` for contact links. The subtitle line height changed from 24 px to 26.4 px, and contact links gained the intended 150 ms color and opacity transition.
- **Verification:** Chromium computed styles from source files at 320, 375, 768, and 1440 px in both themes confirmed the values, a 0 s transition under reduced motion, an unchanged 21 px address line height, and no horizontal overflow. Focused Stylelint and Prettier checks passed; the `dist/` build and test suites were not run.

### DESIGN-FIX-03 — Home copy that the catalog does not support

- **Status:** COMPLETED — implemented and verified (2026-12-27).
- **Result:** Five owner-approved corrections align the home page with the data: the hero names travel accessories, the camping card drops sleeping bags, the backpack price reads "plecaki od 279 zł", and the weekend kit shows its product count and a 2P tent without the tarp alternative.
- **Verification:** The copy was checked against `products.json` and the weekend kit membership. Chromium captures from source files at 375 and 1440 px in both themes showed the new text with no horizontal overflow; focused Prettier and `git diff --check` passed, and the `dist/` build and test suites were not run.

### DESIGN-FIX-04 — Daily carry call to action leads to no results

- **Status:** COMPLETED — implemented and verified (2026-12-27).
- **Result:** The short descriptions of the four Daily carry products (102, 104, 106, 126) now reference EDC, so the unchanged `edc` call to action and manual search return exactly those products instead of none. Search logic, kit data, and other product fields were not changed.
- **Verification:** The new `daily-carry-search.spec.js` failed before the data change and passed 4/4 after it in the `dist/` preview, together with the catalog URL-state and kit-chip specs; 69 build tests and focused ESLint and Prettier checks passed. The full Playwright suite was not run.

### DESIGN-FIX-05 — Desktop header layout at enlarged browser font sizes

- **Status:** COMPLETED — implemented and verified (2027-01-02).
- **Result:** The full header row needs about 54–59 rem, but its breakpoints and the 1200 px container are fixed in pixels, so the container offers only 50 rem at a 150% font size and 37.5 rem at 200%. Container queries now also require enough room in `rem`, and the existing compact navigation stays active otherwise; the wordmark follows the same rule, and the header stops being sticky on viewports lower than 15 em. `nav.js` reads the rendered layout instead of its own 1040 px threshold, closes open panels when the layout changes, and moves the focus from a hidden control to its visible counterpart.
- **Verification:** From 320 to 3440 px at 100%, 125%, 150%, and 200% font size, no header control overlapped, left the container, or wrapped its label; the header height at 1440 px fell from 165 to 121 px at 150% and from 399 to 161 px at 200%. Actual 200% page zoom (`chrome.tabs.setZoom`) and the browser font-size preference gave the same result, and 144 default-size screenshots matched the previous build. All 81 build tests and 206 Playwright tests passed, including 16 new header checks, 12 of which fail on the previous build.
- **Limitations:** The compact controls still wrap into two rows where they cannot fit, for example at 320 px with 150% text. The home page content, not the header, overflows horizontally at 320 px with 150% text and at 320–376 px with 200% text. Firefox and WebKit were checked for header geometry and layout changes only; real devices and screen readers were not tested.

## 5. Creative design directions

The original comparison of three directions is retained as decision context.

| Dimension              | Expedition Sheet                                                  | Dawn Basecamp                                              | Old Outfitter                                                  |
| ---------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------- |
| Philosophy             | Gear is documented: what it is, what it weighs, what it goes with | Place comes first and gear appears inside the landscape    | A long-standing shop with a painted sign and warm interior     |
| Typography             | Sora for titles, Inter with tabular figures as a clear data voice | Large Sora statements over images, minimal supporting text | A new slab or serif display face beside Inter                  |
| Color / material       | Paper, ink, hairlines, sparing amber                              | Dark forest surfaces and photographic light                | Cream, wood tones, dark green, brass                           |
| Composition            | One lead image, then ruled lists and uneven splits                | Full-width scenes alternating with product rows            | Framed panels, emblems, centered titles                        |
| Imagery                | Studio plates and flat-lay kits                                   | Many location photographs                                  | Storefront, workshop, and detail photography                   |
| Motion                 | State changes only                                                | Subtle image transitions                                   | State changes only                                             |
| Mobile                 | Compact lists that shorten the page                               | Tall image crops that lengthen the page                    | Framed cards, similar length to today                          |
| Advantages             | Uses data and photography the project already has                 | Strongest immediate atmosphere                             | Closest to the current emblem and storefront image             |
| Trade-offs             | Quieter; depends on precise typography                            | Needs the most new imagery and heavier pages               | Conflicts with the "nowoczesny" tone of the copy and interface |
| Technical implications | CSS, markup, and render templates in the current stack            | Larger image pipeline output and loading care              | New font, license review, and broad restyling                  |

The original review recommended Expedition Sheet alone. The owner approved a combined direction:

- **Expedition Sheet:** adopted as the primary design system.
- **Dawn Basecamp:** adopted as the photographic direction.
- **Old Outfitter:** not selected.

## 6. Approved direction

**Modern Expedition — Modern Outdoor Premium** is the approved project-wide art direction. It combines technical precision with the emotional appeal of outdoor exploration. The approval covers the creative direction only. Every improvement in Section 7 still requires separate authorization.

- **Expedition Sheet, the primary design system:** precise typography, structured product information, refined material surfaces, functional layouts, and distinctive packing lists.
- **Dawn Basecamp, the photographic direction:** immersive natural landscapes, authentic outdoor atmosphere, realistic lighting, and premium visual storytelling. It guides imagery, not page structure or motion, so large scenes are reserved for selected openings.

### Rationale

- **Fit:** the copy already promises "zakupy zbudowane wokół konkretu" and states that the brand does not build its world around extremes. A documented, practical look expresses that position better than drama or nostalgia, and calm natural scenes add emotion without staging extremes.
- **Preserved strengths:** palette, typefaces, studio photography, restrained motion, both themes, and working shopping flows.
- **Limitation addressed:** the design system gains a recognizable voice from content the shop already holds, so structural work is not blocked by 31 missing photographs. The photographic layer depends on new imagery and is gated separately.
- **Distinctive element:** the packing list. Kits, product pages, and cards share one ruled, figure-led pattern.
- **Technical consequence:** product and kit cards are rendered in several places, so markup changes must stay synchronized across static HTML, browser modules, and the build. Larger landscape images also need responsive variants and loading care.
- **Intentional boundaries:** no new typeface, framework, animation library, route, or shopping function.

### Design principles

| Area           | Principle                                                                                                                              | Applied in            |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Identity       | Modern, refined, premium outdoor e-commerce. Avoid military, tactical, survivalist, retro, or excessively technical styling            | All improvements      |
| Color          | Refine the application of the existing forest, sand, moss, amber, and dark ink palette. Deep forest replaces navy as the dark identity | IMP-DESIGN-01         |
| Typography     | Keep Sora and Inter, with stronger editorial hierarchy and a distinct treatment for technical product data                             | IMP-DESIGN-02         |
| Hero landscape | The landscape is the dominant visual element of the home hero                                                                          | IMP-DESIGN-04         |
| Imagery        | Realistic, cohesive product photography and immersive outdoor landscapes                                                               | IMP-DESIGN-04, 05, 09 |
| Travel kits    | Packing lists are the distinctive visual pattern                                                                                       | IMP-DESIGN-06         |
| Product cards  | Refined gear labels that put the product and its meaningful specifications first                                                       | IMP-DESIGN-08         |
| Composition    | Varied editorial layouts, balanced whitespace, and controlled asymmetry instead of repeated card grids                                 | IMP-DESIGN-06, 07, 09 |
| Decoration     | Subtle topographic lines as one restrained motif, without excessive gradients or ornament                                              | IMP-DESIGN-01, 09     |
| Motion         | Preserve functional, restrained state changes and reduced-motion support                                                               | All improvements      |

### Guiding hierarchy

```text
one landscape → the trip scenario → the gear and its figures → the purchase action
```

## 7. Prioritized design improvements

Priorities express implementation value and dependencies, not defect severity. Impact and effort are relative professional judgments. The proposals do not authorize implementation, and acceptance criteria describe future verification.

Every proposal must preserve accessibility, responsive behavior, light and dark themes, reduced-motion support, shopping flows, SEO, and parity between static, prerendered, and browser-rendered content. Heights and positions measured in the original analysis are reference baselines, not targets.

### IMP-DESIGN-01 — Establish a paper, ink, and signal material language

- **Status:** COMPLETED — implemented and verified.
- **Result:** Documented surface roles separate the open page, ruled information sheets, raised products and summaries, and one forest ink shared by the hero, footer, and dark-theme modal. Gradients remain only in the hero, footer, dark-theme modal, and closing calls to action; `--color-sun` marks only the hero kicker, and topographic lines appear only in the footer. Page metadata uses `#192d25`, and the manifest pairs it with a `#f4f1ea` background.
- **Verification:** On the changed surfaces in both themes, rendered contrast reached at least 4.53:1 for text, 5.55:1 for badges, 3:1 for focus indicators, and 3.35:1 for the newsletter field. All 69 build tests, the relevant Playwright suites, and the metadata of all 54 generated pages passed. Form field borders (1.38–1.67:1) and the light-theme return arrow on legal pages (2.59:1) were already below 3:1 and stay outside this scope; other browsers, real devices, and the installed application were not tested.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-02 — Separate the editorial voice from the data voice

- **Status:** COMPLETED — implemented and verified.
- **Result:** Responsive Sora roles separate hero (36–56 px), page (28–40 px), section (24–32 px), and card titles (18–20 px). Prices, totals, specifications, and travel-kit data share one Inter style with tabular figures, and the current product-card price grew from 14 px to 16 px. Home-page kickers dropped from 18 to six: the hero, four product categories, and the closing call to action.
- **Verification:** Neighboring title levels differ by at least 1.15 times at 375, 768, and 1440 px, and long Polish titles wrap without overflow at 320 px and at 200% browser zoom. All 69 build tests and 134 Playwright tests passed locally, including the accessibility suites and focused checks for titles, data figures, and home-page kickers; six data-figure checks then failed in Linux CI, where font hinting rounds digit widths to whole pixels, so DESIGN-FIX-03 measures them without hinting, and a passing CI run is not yet confirmed. Travel-kit pages keep an earlier 6 px overflow at a 312 px viewport, caused by the product grid; other browsers and real devices were not tested.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-03 — Unify the brand mark across interface, products, and social image

- **Status:** COMPLETED — implemented and verified, except new product photography, which the project owner deferred to IMP-DESIGN-05.
- **Result:** The owner-approved Summit Cut mark replaces the earlier emblems in the header, footer, About showroom image, favicon, application icons, and social image. All vector and icon assets share one path in Forest Ink `#192D25` and Sand `#F4F1EA`, and both wordmarks use Sora 700. Detail pages now declare the type, size, and alternative text of the social image they select; existing product photographs are unchanged.
- **Verification:** All 81 build tests and 147 Playwright tests passed; rendered mark contrast reached at least 14.55:1 in both themes, and the social image metadata matches the actual file on all 54 generated pages. The mark stays legible at 32 px, softens at 16 px on 1x displays, and reaches 37.5% from the icon center, inside the 40% maskable safe zone. The manifest screenshots still show the old badge; installed icons, social-platform previews, other browsers, and real devices were not tested.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-04 — Make the landscape the opening scene of the home page

- **Status:** COMPLETED — implemented and verified in slices 04A, 04B, and 04C.
- **IMP-DESIGN-04A — Hero Structure & Composition:** COMPLETED — implemented and verified.
  - **Result:** The owner-approved Dawn Basecamp photograph (1672 × 941 px) replaced the framed two-column hero. From 900 px it fills the full width behind the copy, which stays over the dark forest; below that width the copy sits above an unframed, full-width photograph. The ratio sets only a minimum height, and both actions and the DOM order are unchanged.
  - **Verification:** At 375, 768, 1440, and 1920 px in both themes the photograph was the largest hero element, and the camp and ridge line stayed recognizable. Short landscape viewports stayed usable, and the photograph caused no layout shift. 200% zoom was only simulated with reduced viewports in this slice.
- **IMP-DESIGN-04B — Responsive Imagery & Cropping:** COMPLETED — implemented and verified.
  - **Result:** The browser selects the photograph at 960, 1280, or 1672 px in AVIF, WebP, or PNG; the two smaller sources are scaled down from the unchanged master. `sizes` declares at least 730 px, because the 410 px tall phone crop uses the full frame at that width. The phone crop shows the whole backpack, tent, and ridge line from 320 px.
  - **Verification:** Measured AVIF transfer fell from 113.1 KB to 43.6 KB (−61%) at 320–900 px and 1x, and to 73.0 KB (−35%) at 1024–1280 px and 1x and at 412 px and 1.75x. It stays at 113.1 KB on phones at 2x–3x and from 1440 px, which need the full master. Each of 24 viewport and density combinations loaded one file.
- **IMP-DESIGN-04C — Typography, Contrast & Final Verification:** COMPLETED — implemented and verified.
  - **Result:** Vertical spacing now groups the kicker with the title and sets the actions apart, and single-letter conjunctions no longer end a line of the supporting text; type sizes, copy, and hero heights are unchanged. A soft shade that follows the copy column replaced the corner gradient, so enlarged text stays readable on the lit grass and the forest keeps its natural tone. The outline of the second action rose from about 2:1 to at least 3.2:1.
  - **Verification:** At 1920 px with a 150% browser font size, the lowest contrast rose from 2.67:1 to 8.12:1 for the supporting text and from 3.88:1 to 8.18:1 for the second action; across all measured cases, text reached at least 6.2:1 at the default font size and 4.8:1 at 150% and 200%, and focus rings at least 4.2:1. Actual 200% page zoom in Chromium (`chrome.tabs.setZoom`, windows from 768 to 3440 px) and browser font sizes of 150% and 200% caused no clipping, overlap, or horizontal overflow, and both actions stayed keyboard-operable. Image delivery, crops, and layout stability match 04B; all 81 build tests and 190 Playwright tests passed, including 43 hero checks.
- **Limitations:** The master is enlarged 1.15 times at 1920 px, 1.53 times at 2560 px, and 2.06 times at 3440 px; softness is slight at 2560 px and visible at 3440 px. Further savings on high-density phones would need a separately cropped phone image. Firefox and WebKit were checked only for default-size contrast, and real devices and screen readers were not tested. The optional link to the weekend mountain kit was not approved or added.
- **Priority:** P1
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-05 — Create a product imagery system with product-type plates

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Product cards, product gallery, kit media, cart thumbnails, and future photography.
- **Evidence:** Source: 31 of 35 products repeat one placeholder three times; studio backgrounds range from `#ede9e8` to `#f8f4f3`; files 112-05, 112-06, 121-03, and 121-06 have visible edge artifacts; media areas add 4 px green bands. Visual: near-white image tiles are the brightest areas in the dark theme.
- **Current state:** Photographed and unphotographed products look unrelated, and a placeholder product shows three identical thumbnails.
- **Design judgment:** The placeholder is attractive once. Repeated across a grid, it hides the difference between a stove, a lamp, and a hammock.
- **Proposed improvement:** Define one image stage with consistent background, crop, object scale, and shadow. Realistic, cohesive product photography is the target state. Until photographs exist, use drawn plates that identify the product type, one for each of the 16 subcategories. Replace them in planned photography batches, starting with kits and bestsellers. Outdoor scenes follow Dawn Basecamp and stay distinct from the neutral product stage.
- **Expected value:** A catalog that looks intentional before photography is complete and does not change character as images arrive.
- **Implementation scope:** Media styles, interim plate assets, and image paths in `data/products.json`. Deliver as stage, plate, and photography slices. Gallery interaction and the image pipeline stay unchanged. The build excludes files named `product-placeholder` from product metadata, so interim plates must remain excluded in the same way.
- **Dependencies:** IMP-DESIGN-01 for the stage slice. Owner approval of the interim approach for the plate slice. An approved production method and photography specification for the photography slice. IMP-DESIGN-03 is complete and supplies the Summit Cut mark for branded products.
- **Acceptance criteria:** Every subcategory is recognizable without reading the product name. Plates contain no embedded text and are clearly not photographs. A gallery shows only distinct images. Both themes use an intentional stage tone. New photographs look realistic and share background, light direction, and object scale as defined in the approved specification. Branded products in new photographs carry the Summit Cut mark, a requirement the project owner deferred from IMP-DESIGN-03; existing photographs still show earlier marks. Final balance is approved with real assets only.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-06 — Present travel kits as packing lists

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Kit section on the home page and the three kit detail pages.
- **Evidence:** Source: `travel-kits.html`, `js/modules/travel-kits.js`, `renderTravelKitCards` in `scripts/build-dist.mjs`, and `data/travel-kits.json`. Runtime: on the weekend kit page at 1440 px, the left column ends at 1,221 px and the right column at 2,748 px. Visual: home kit cards are text only, and detail pages open with the placeholder.
- **Current state:** Kits are the shop's clearest idea, but they look like ordinary cards. Detail pages place nested product cards beside a long empty column.
- **Design judgment:** A kit should read as one considered set. Four separate product cards lose that relationship.
- **Proposed improvement:** Make the packing list the signature composition of Modern Expedition: a scenario title and duration, one kit image, and a ruled list of items with thumbnail, name, weight, and price. Use a shorter version of the same list on the home page. It should feel like a carefully prepared travel set, not a military checklist or an inventory form.
- **Expected value:** A distinctive element that expresses the brand promise and gives existing product data a purpose.
- **Implementation scope:** Kit markup, styles, and both render paths. Deliver as detail-page and home-page slices. Kit membership, URLs, product links, existing actions, and prerender hooks stay unchanged. No combined purchase function, total, or new product claim is introduced.
- **Dependencies:** IMP-DESIGN-01, IMP-DESIGN-02, the IMP-DESIGN-05 stage slice for thumbnails, corrected kit content, a working Daily carry action, and kit imagery for final approval.
- **Acceptance criteria:** All kit items read as one continuous list, and the 1440 px layout has no unbalanced empty column. Each item shows data that matches `data/products.json`, including the static home-page version. Prerendered and browser-rendered pages match. At 375 px the list keeps its order, readable figures, and comfortable touch targets.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-07 — Give the home page a paced editorial sequence

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** Home sections between the hero and footer, excluding the kit list defined in IMP-DESIGN-06.
- **Evidence:** Runtime: 17 cards in five sections with identical padding and background; page height 3,995 px at 1440 px and 9,392 px at 375 px. Visual: the fifth benefit card leaves an empty cell at 1440 px, and single cards are stranded in the category, product, and kit grids at 768 px.
- **Current state:** Categories, service benefits, bestsellers, kits, and the closing prompt use similar card grids. Filtering, delivery, and returns are repeated in the benefits and the closing panel.
- **Design judgment:** Equal emphasis makes the page long without making it rich. Service information takes as much attention as the products.
- **Proposed improvement:** Assign each section one visual weight: an image-supported category index, a compact ruled service strip, one lead bestseller with supporting products, the packing lists, and one quiet closing prompt. Use varied compositions, balanced whitespace, and controlled asymmetry to mark emphasis.
- **Expected value:** Clear moments of emphasis and rest, with products leading the story.
- **Implementation scope:** `index.html` and `css/pages/index.css`. Deliver one section at a time. Category links, add-to-cart behavior, the `#travel-kits` anchor, and heading order stay unchanged. Content may be consolidated only with owner approval.
- **Dependencies:** IMP-DESIGN-01, 02, 06, 08, and the IMP-DESIGN-05 stage slice, plus corrected home copy. The category index also needs approved imagery.
- **Acceptance criteria:** No two adjacent sections use the same grid pattern, and asymmetric layouts keep visual order aligned with DOM order. Service information appears once as a group if the owner approves consolidation. No stranded single card appears at 768, 1024, or 1440 px. At 375 px the sections are easier to scan without hiding product information or reducing text and touch-target sizes. Page height is recorded against the 9,392 px baseline for reference only; no reduction target applies.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-08 — Turn product data into a gear label

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** Catalog, featured, and related product cards, and the product detail page.
- **Evidence:** Source: `createCard` in `js/modules/catalog.js`, `renderRelated` in `js/modules/product.js`, static cards in `index.html`, and `css/pages/product.css`; every product has four specifications. Runtime: catalog cards show no specifications, and two full-width buttons occupy 76 px of a 421 px card at 1440 px. On the tent page the gallery ends at 688 px and the information column at 958 px.
- **Current state:** Cards show name, 14 px price, rating, and two stacked actions. Specifications appear only in a small table below the purchase controls.
- **Design judgment:** Buttons are the loudest part of the grid, while the facts that distinguish a 45 L from a 55 L backpack are absent.
- **Proposed improvement:** Design one refined gear-label pattern that puts the product first: a clear product image, then product name, two meaningful specifications, and price in a fixed order, with one visually dominant action. Extend it on the product page into a prominent specification sheet that balances the gallery. The result should read as a premium retail label, not as a technical datasheet.
- **Expected value:** Products become comparable at a glance, and the catalog gains a look tied to its own content.
- **Implementation scope:** Card and product-page styles and the matching render paths. Deliver as card and product-page slices. Both existing actions, filtering, sorting, gallery behavior, structured data, and purchase controls stay unchanged.
- **Dependencies:** IMP-DESIGN-01, 02, and the IMP-DESIGN-05 stage slice, and an owner-approved rule for selecting two specifications per category.
- **Acceptance criteria:** The product image and name lead every card, and the price is easy to find. Every card shows two specifications taken from existing data in the same position. Static and rendered cards match. Both actions keep their accessible names and keyboard access. The specification sheet follows the purchase controls in DOM order and is readable at 375 px in both themes.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-09 — Match page openings to page purpose

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** Subpage openings and the about and contact introductions.
- **Evidence:** Source: `css/components/subpage-hero.css`. Runtime: the same gradient band is 188–284 px tall at 1440 px across cart, terms, contact, about, FAQ, and kits, and up to 339 px at 375 px. Visual: the storefront and contact photographs sit inside cards below the band.
- **Current state:** Task, legal, and story pages share one opening. Many leave the right side of the band empty.
- **Design judgment:** The shared band provides continuity but delays tasks and gives story pages little character.
- **Proposed improvement:** Define two variants. A compact opening serves the catalog, cart, checkout, legal, and status pages. A scene opening serves about, contact, and kits, using Dawn Basecamp imagery or the topographic motif.
- **Expected value:** Task pages reach their content sooner, and story pages gain identity without separate designs for each page.
- **Implementation scope:** The shared subpage component and its use on affected pages. Deliver the compact and scene variants as separate slices, and coordinate kit openings with IMP-DESIGN-06. Breadcrumbs, `h1` content, legal prose, tables, and forms stay unchanged. Legal pages receive only the compact variant.
- **Dependencies:** IMP-DESIGN-01 and IMP-DESIGN-02 for both variants. Photographic scene openings also need approved landscape imagery and the treatment set by IMP-DESIGN-04, and about and contact need the owner decision on storefront imagery.
- **Acceptance criteria:** Every subpage uses one of two documented variants. Compact openings bring task content forward without cramping titles, breadcrumbs, or leads. Their heights at 375 and 1440 px are compared with the current baseline for reference, not as a fixed target. Scene openings keep readable text in both themes and at 200% zoom.
- **Impact:** Medium
- **Effort:** Medium

## 8. Suggested implementation sequence and dependencies

The art direction is approved, so work starts with prerequisites and the decisions that gate each step. Every slice is analyzed and authorized as a separate task.

1. **Owner decisions:** resolve the open items in Section 10 before the steps that depend on them. IMP-DESIGN-01 and the first two slices of IMP-DESIGN-02 need none of them.
2. **Prerequisites:** fix badge contrast, unresolved custom properties, unsupported copy, and the Daily carry action as separate tasks. The first two gate the foundations; the others gate the home and kit compositions.
3. **Foundations:** IMP-DESIGN-01 as token, footer and modal, gradient-panel, topographic-motif, and `theme-color` slices. Then IMP-DESIGN-02 as display-scale, data-style, and kicker slices.
4. **Asset stream:** the IMP-DESIGN-05 stage slice after IMP-DESIGN-01, then the interim plates once approved. IMP-DESIGN-03 is complete, except the mark on new product photography, which belongs to the photography slice of IMP-DESIGN-05.
5. **Primary compositions:** IMP-DESIGN-04 is complete. IMP-DESIGN-06 follows, detail pages before the home page.
6. **Product presentation:** IMP-DESIGN-08, cards before the product page.
7. **Home sequence:** IMP-DESIGN-07, one section at a time, reusing the gear labels and packing lists.
8. **Supporting pages:** the IMP-DESIGN-09 compact variant any time after the foundations. Photographic scene openings reuse the treatment set by IMP-DESIGN-04. Topographic openings do not wait for it.
9. **Photography batches:** replace plates gradually after the production method and specification are approved, beginning with kit products and bestsellers.
10. **Integration review:** check home, catalog, product, kit, cart, and one legal page together in both themes.

Each implementation slice should be checked at 375, 768, 1440, and 1920 px in both themes, with keyboard access, focus visibility, reduced motion, and 200% zoom. Use the focused Playwright spec for the affected behavior. Changes to product or kit templates also require `npm run test:build`.

## 9. Verification performed and limitations

**Performed**

- Inspected canonical source, data, documentation, archived reports, and all raster source images.
- Rendered source pages through a temporary local static server in the preinstalled Chromium.
- Captured home, catalog, two product pages, the weekend kit, about, contact, FAQ, terms, an empty cart, and 404 at 1440 and 375 px in both themes. Selected pages were also captured at 768 and 1920 px in the light theme. Checkout and a filled cart were checked at 1440 px in the light theme.
- Representative captures were reviewed visually. The remaining captures were used for geometry only.
- Measured section heights, type sizes, media geometry, and loaded fonts, and sampled badge contrast from rendered pixels in the dark theme. Light-theme badge contrast was calculated from source colors.

**Not verified**

- The `dist/` build, prerendered product and kit pages, and the live site.
- Lint, tests, and builds. Project dependencies were not installed.
- Real devices, other browsers, screen readers, 200% zoom, and landscape viewports.
- Hover, focus, error, drawer, and dropdown states as a visual set.
- Impact ratings against user research or analytics, because none is available.

The badge measurements cover sampled cards only and are not a full contrast audit.

**Direction alignment revision**

- Reviewed this document and selected canonical sources. No browser session, build, lint, or test suite was run, and the original measurements were not repeated.
- Confirmed in source: navy values in the footer, dark-theme modal, page metadata, and manifest; unused `--color-sun`; gradient panels in cart, checkout, and product styles; 31 of 35 products on the placeholder; 16 subcategories; and tabular figures in the bundled Inter file.
- Checked the formatting of this file with Prettier. No proposed change has been implemented or verified.

## 10. Owner decisions

**Approved**

- **Art direction:** Modern Expedition — Modern Outdoor Premium, with Expedition Sheet as the primary design system and Dawn Basecamp as the photographic direction. Old Outfitter is not selected.
- **Brand mark:** Summit Cut, in Forest Ink and Sand variants. Its use in new product photography is part of IMP-DESIGN-05.
- **Hero photograph:** the Dawn Basecamp master at 1672 × 941 px, delivered in IMP-DESIGN-04.

**Implementation authorization**

- Not granted for the remaining improvements. Each prerequisite, improvement, and slice requires its own task analysis and owner approval.

**Decisions still required**

1. **Image production:** decide whether new images will be photographed, licensed, or generated, and whether drawn plates are acceptable in the interim. `THIRD-PARTY-NOTICES.md` states that the current hero, product, company, logo, social, and placeholder graphics were generated for this project.
2. **Photography specification:** approve shared requirements for product images and for landscape images beyond the home hero.
3. **Storefront imagery:** decide whether generated images described as a "Showroom" should gain prominence on a demonstration site.
4. **Content:** confirm the correct product claims and starting prices, and approve merging repeated service messages.
5. **Hero link:** approve or reject an additional link from the hero to the weekend mountain kit.
6. **Gear-label specifications:** approve the rule for selecting two specifications per category.
