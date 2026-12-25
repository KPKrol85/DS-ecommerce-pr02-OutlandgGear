# Outland Gear — Design Improvements

**Analysis date:** 2026-12-25
**Project type:** Demonstration static multi-page e-commerce front end (HTML, layered CSS, Vanilla JavaScript, local JSON data)
**Status:** Proposed — awaiting owner review; no implementation authorized
**Analysis mode:** Evidence-based creative design review
**Focus:** Project-wide design

## 1. Methodology and evidence

- **Project areas:** home, catalog, product, travel-kit, cart, checkout, about, contact, FAQ, terms, and 404 pages, plus the shared header, footer, and project-information modal.
- **Source:** canonical HTML, `css/`, `js/modules/`, `data/*.json`, `scripts/build-dist.mjs`, and the image and logo files under `assets/`.
- **Documentation:** `README.md`, `AGENTS.md`, `THIRD-PARTY-NOTICES.md`, `docs/CHANGELOG.md`, and the archived plan, audits, and improvement reports. No active root `PLAN.md` or earlier design report exists.
- **Visual inspection:** performed directly on rendered source pages in Chromium, in both themes. Section 9 lists viewports and limits.
- **Evidence labels:** `Source`, `Runtime` (measured in the browser), `Visual` (seen in rendered output), `Historical`, and `Design judgment` (professional interpretation, not a defect claim).

The archived UI cycle already unified card spacing, price notation, heading tokens, chips, and focus indicators. The proposals below build on that work and do not reopen it.

## 2. Executive design assessment

Outland Gear has a disciplined interface and a clear natural palette. Its strongest assets are the hero landscape, the consistent studio shots of the four photographed products, structured product data, and copy that argues for concrete, practical choices.

The principal limitation is that this character rarely reaches the layout. After the hero, the home page consists of 17 cards of similar weight on one background. Product data, the most distinctive material the shop owns, is almost invisible while browsing. 31 of 35 products share one placeholder illustration.

The opportunity is to let the gear and its data carry the design. The recommended direction, **Expedition Sheet**, treats the shop as a well-made packing document: one strong landscape sets the scene, then ruled lists, precise figures, and calm product plates do the work.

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

| Prerequisite                                   | Evidence                                                                                                                                                                                                                   | Follow-up boundary                                                                              |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Badge contrast on product images               | Runtime: dark-theme "Eco" text measured 2.13:1 and "Limited" 2.53:1. Calculated light-theme "Limited" is 3.47–3.62:1. The text is 12 px semibold.                                                                          | Correct as an accessibility defect before IMP-DESIGN-01 assigns badge colors.                   |
| Home copy that the catalog does not support    | Source: the hero promises "odzież termiczną" and the camping card lists "śpiwory", but the catalog has no such products. No product costs 129 zł; backpacks start at 279 zł and the weekend kit's cheapest item is 139 zł. | Owner corrects the content before IMP-DESIGN-04, 06, and 07 give it more prominence.            |
| Missing product and kit imagery                | Source: 31 of 35 products and all three kits use `product-placeholder-01.svg`, which carries the English text "PRODUCT IMAGE COMING SOON".                                                                                 | Owner decides how images will be produced. Required for final approval of IMP-DESIGN-05 and 06. |
| Limited source resolution                      | Source: the largest hero source is 1200 × 800 px and product sources are about 640 × 427 px. Runtime: the product gallery displays at 638 px wide.                                                                         | Larger masters are needed before media areas grow.                                              |
| Unresolved CSS custom properties               | Source: `--lh-relaxe` (`css/pages/index.css`), `--lh-4`, and `--transition-base` (`css/components/cards.css`) are not defined. Runtime: the hero subtitle falls back to a 24 px line height.                               | Correct before IMP-DESIGN-02 tunes typography.                                                  |
| Daily carry call to action leads to no results | Source: the kit links to the search phrase `edc`, which matches no product. Historical: recorded and left open in the UX cycle.                                                                                            | Resolve before IMP-DESIGN-06 emphasizes the kit actions.                                        |

## 5. Creative design directions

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

## 6. Recommended direction

**Expedition Sheet** is the recommended direction.

- **Fit:** the copy already promises "zakupy zbudowane wokół konkretu" and states that the brand does not build its world around extremes. A documented, practical look expresses that position better than drama or nostalgia.
- **Preserved strengths:** palette, typefaces, studio photography, restrained motion, both themes, and working shopping flows.
- **Limitation addressed:** the design gains a recognizable voice from content the shop already holds, so it is not blocked by 31 missing photographs.
- **Distinctive element:** the packing list. Kits, product pages, and cards share one ruled, figure-led pattern.
- **Technical consequence:** product and kit cards are rendered in several places, so markup changes must stay synchronized across static HTML, browser modules, and the build.
- **Intentional boundaries:** no new typeface, framework, animation library, route, or shopping function.

Guiding hierarchy:

```text
one landscape → the trip scenario → the gear and its figures → the purchase action
```

## 7. Prioritized design improvements

Priorities express implementation value and dependencies, not defect severity. Impact and effort are relative professional judgments. The proposals do not authorize implementation, and acceptance criteria describe future verification.

### IMP-DESIGN-01 — Establish a paper, ink, and signal material language

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Shared surfaces, dividers, accents, badges, footer, and modal in both themes.
- **Evidence:** Source: `.card` in `css/components/cards.css`; matching gradient panels in `index.css`, `about.css`, and `faq.css`; navy values in `footer.css` and the dark `--color-modal-bg`; unused `--color-sun`; `theme-color` set to `#0f172a`. Visual: contour lines appear in `product-placeholder-01.svg` but nowhere in the interface.
- **Current state:** One card treatment and one mint gradient cover most content roles. Dark areas alternate between forest and navy.
- **Design judgment:** Surfaces are tidy but do not explain what kind of content they hold. The navy footer reads as a different brand from the forest hero.
- **Proposed improvement:** Define a small set of surface roles: open page, ruled sheet, raised control or overlay, and one dark forest ink. Reserve amber as a rare signal and use the contour line as the single decorative motif.
- **Expected value:** Clearer distinction between information, products, and controls, and one recognizable material identity across both themes.
- **Implementation scope:** `css/tokens.css` and the shared component styles that consume it. Deliver as separate token, footer and modal, and gradient-panel slices. Focus tokens, footer contrast tokens, ARIA, and layout structure stay unchanged.
- **Dependencies:** Badge contrast prerequisite.
- **Acceptance criteria:** Each surface role has one documented purpose and is used consistently. Hero, footer, and modal share one dark color family. Amber never carries meaning alone. Measured contrast in both themes is at least 4.5:1 for text and badges and 3:1 for focus indicators.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-02 — Separate the editorial voice from the data voice

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Page titles, section titles, card titles, kickers, prices, and specifications.
- **Evidence:** Runtime: subpage `h1` 28 px, home `h2` 20 px, home `h3` 18 px, card price 14 px; 18 kickers on the home page. Historical: IMP-UI-03 mapped headings to the current tokens.
- **Current state:** Headings use the token scale consistently, but the steps between levels are small. Prices and specifications have no typographic treatment of their own.
- **Design judgment:** Consistent sizing alone does not create hierarchy. A 2 px step between section and card titles flattens the page, and a kicker above nearly every block loses its value as a signal.
- **Proposed improvement:** Extend the scale with larger display steps for page and lead-section titles. Give figures a dedicated style using Inter with tabular numerals, and keep kickers only where they add information.
- **Expected value:** Faster scanning, clearer section rank, and a distinctive role for weight, capacity, and price.
- **Implementation scope:** Type tokens, base headings, and shared title and price styles. Heading levels in the DOM, copy, and font files stay unchanged.
- **Dependencies:** Unresolved custom-property prerequisite.
- **Acceptance criteria:** Page, section, and card titles are distinguishable at 375, 768, and 1440 px without relying on color. Long Polish titles wrap without overflow at 320 px and at 200% zoom. Prices and specifications share one figure style on cards, product pages, kits, and cart.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-03 — Unify the brand mark across interface, products, and social image

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Header and footer logo, favicon, social image, and the mark shown on photographed products.
- **Evidence:** Source: `assets/logo/logo.png`, `assets/og-img/og-img.png`, `assets/img-src/firma/o-nas.png`, and product images. Runtime: the header mark renders at 56 px and the wordmark uses Inter, not Sora. Visual: four different marks are in use, and fine emblem details merge at header size.
- **Current state:** The interface, social image, storefront photograph, and products each present a different version of the brand.
- **Design judgment:** The simplified mountain arch on the products is the clearest at small sizes and fits the recommended direction best.
- **Proposed improvement:** Adopt one simplified mark with a matching wordmark for interface use. Keep the detailed emblem only for large, occasional applications.
- **Expected value:** Immediate recognition between a product photograph and the shop that sells it.
- **Implementation scope:** Logo, icon, and social assets plus header and footer logo styles. Logo link behavior, accessible names, and manifest structure stay unchanged.
- **Dependencies:** Owner approval of the mark and an approved vector source. The decision should precede new product photography.
- **Acceptance criteria:** Header, footer, favicon, social image, and new product imagery use the same mark. It remains legible at 32 px on light and dark surfaces. No version contains an empty ribbon.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-04 — Make the landscape the opening scene of the home page

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Home hero.
- **Evidence:** Source: `.hero__content` and `.hero__media` in `css/layout.css` and `css/pages/index.css`. Runtime: the image is 505 × 337 px at both 1440 and 1920 px. Visual: it sits inside a translucent frame beside a 32-character text column.
- **Current state:** The photograph is a framed inset at about a third of the 1440 px viewport. At 375 px it follows the copy and actions.
- **Design judgment:** The project's most atmospheric asset is presented as a thumbnail. It competes with the headline instead of supporting it.
- **Proposed improvement:** Make the landscape the dominant visual field, with headline and actions anchored to a calm area. Add a short text link from the scene to the weekend mountain kit, because both center on a tent, backpack, and thermos.
- **Expected value:** A memorable first impression and a direct path from atmosphere to gear.
- **Implementation scope:** Hero markup, styles, and responsive image sources. Deliver as structure, responsive crop, and typography slices. The `h1`, both existing actions, and DOM order stay unchanged. The scene must not be presented as showing exact catalog products.
- **Dependencies:** IMP-DESIGN-01 and IMP-DESIGN-02, a larger hero master, corrected hero copy, and owner approval of the additional link.
- **Acceptance criteria:** The image is the largest hero element at 375, 768, 1440, and 1920 px, with the tent and ridge line visible in every crop. Headline and primary action are visible without scrolling at 375 × 812 and 1440 × 900. Text contrast is measured over the final image in both themes, and content remains usable at 200% zoom and in short landscape viewports.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-05 — Create a product imagery system with product-type plates

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Product cards, product gallery, kit media, cart thumbnails, and future photography.
- **Evidence:** Source: 31 of 35 products repeat one placeholder three times; studio backgrounds range from `#ede9e8` to `#f8f4f3`; files 112-05, 112-06, 121-03, and 121-06 have visible edge artifacts; media areas add 4 px green bands. Visual: near-white image tiles are the brightest areas in the dark theme.
- **Current state:** Photographed and unphotographed products look unrelated, and a placeholder product shows three identical thumbnails.
- **Design judgment:** The placeholder is attractive once. Repeated across a grid, it hides the difference between a stove, a lamp, and a hammock.
- **Proposed improvement:** Define one image stage with consistent background, crop, object scale, and shadow. Until photographs exist, use drawn plates that identify the product type, one for each of the 16 subcategories. Replace them in planned photography batches, starting with kits and bestsellers.
- **Expected value:** A catalog that looks intentional before photography is complete and does not change character as images arrive.
- **Implementation scope:** Media styles, interim plate assets, and image paths in `data/products.json`. Deliver as stage, plate, and photography slices. Gallery interaction and the image pipeline stay unchanged. The build excludes files named `product-placeholder` from product metadata, so interim plates must remain excluded in the same way.
- **Dependencies:** IMP-DESIGN-01, IMP-DESIGN-03 for branded products, and approved imagery.
- **Acceptance criteria:** Every subcategory is recognizable without reading the product name. Plates contain no embedded text and are clearly not photographs. A gallery shows only distinct images. Both themes use an intentional stage tone, and new photographs share background, light direction, and object scale. Final balance is approved with real assets only.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-06 — Present travel kits as packing lists

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Kit section on the home page and the three kit detail pages.
- **Evidence:** Source: `travel-kits.html`, `js/modules/travel-kits.js`, `renderTravelKitCards` in `scripts/build-dist.mjs`, and `data/travel-kits.json`. Runtime: on the weekend kit page at 1440 px, the left column ends at 1,221 px and the right column at 2,748 px. Visual: home kit cards are text only, and detail pages open with the placeholder.
- **Current state:** Kits are the shop's clearest idea, but they look like ordinary cards. Detail pages place nested product cards beside a long empty column.
- **Design judgment:** A kit should read as one considered set. Four separate product cards lose that relationship.
- **Proposed improvement:** Make the packing list the signature composition: a scenario title and duration, one kit image, and a ruled list of items with thumbnail, name, weight, and price. Use a shorter version of the same list on the home page.
- **Expected value:** A distinctive element that expresses the brand promise and gives existing product data a purpose.
- **Implementation scope:** Kit markup, styles, and both render paths. Deliver as detail-page and home-page slices. Kit membership, URLs, product links, existing actions, and prerender hooks stay unchanged. No combined purchase function, total, or new product claim is introduced.
- **Dependencies:** IMP-DESIGN-01, IMP-DESIGN-02, corrected kit content, a working Daily carry action, and kit imagery for final approval.
- **Acceptance criteria:** All kit items are visible as one list at 1440 px without an unbalanced empty column. Each item shows data taken from `data/products.json`. Prerendered and browser-rendered pages match. At 375 px the list keeps its order, readable figures, and comfortable touch targets.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-07 — Give the home page a paced editorial sequence

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** Home sections between the hero and footer, excluding the kit list defined in IMP-DESIGN-06.
- **Evidence:** Runtime: 17 cards in five sections with identical padding and background; page height 3,995 px at 1440 px and 9,392 px at 375 px. Visual: the fifth benefit card leaves an empty cell at 1440 px, and single cards are stranded in the category, product, and kit grids at 768 px.
- **Current state:** Categories, service benefits, bestsellers, kits, and the closing prompt use similar card grids. Filtering, delivery, and returns are repeated in the benefits and the closing panel.
- **Design judgment:** Equal emphasis makes the page long without making it rich. Service information takes as much attention as the products.
- **Proposed improvement:** Assign each section one visual weight: an image-supported category index, a compact ruled service strip, one lead bestseller with supporting products, the packing lists, and one quiet closing prompt.
- **Expected value:** Clear moments of emphasis and rest, with products leading the story.
- **Implementation scope:** `index.html` and `css/pages/index.css`. Deliver one section at a time. Category links, add-to-cart behavior, the `#travel-kits` anchor, and heading order stay unchanged. Content may be consolidated only with owner approval.
- **Dependencies:** IMP-DESIGN-01, 02, 05, and 06, plus corrected home copy.
- **Acceptance criteria:** No two adjacent sections use the same grid pattern. Service information appears once as a group. No stranded single card appears at 768, 1024, or 1440 px. The 375 px page is materially shorter than the 9,392 px baseline without hiding product information.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-08 — Turn product data into a gear label

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** Catalog, featured, and related product cards, and the product detail page.
- **Evidence:** Source: `createCard` in `js/modules/catalog.js`, `renderRelated` in `js/modules/product.js`, static cards in `index.html`, and `css/pages/product.css`; every product has four specifications. Runtime: catalog cards show no specifications, and two full-width buttons occupy 76 px of a 421 px card at 1440 px. On the tent page the gallery ends at 688 px and the information column at 958 px.
- **Current state:** Cards show name, 14 px price, rating, and two stacked actions. Specifications appear only in a small table below the purchase controls.
- **Design judgment:** Buttons are the loudest part of the grid, while the facts that distinguish a 45 L from a 55 L backpack are absent.
- **Proposed improvement:** Design one gear-label pattern: product name, two defining specifications, and price in a fixed order, with one visually dominant action. Extend it on the product page into a prominent specification sheet that balances the gallery.
- **Expected value:** Products become comparable at a glance, and the catalog gains a look tied to its own content.
- **Implementation scope:** Card and product-page styles and the matching render paths. Deliver as card and product-page slices. Both existing actions, filtering, sorting, gallery behavior, structured data, and purchase controls stay unchanged.
- **Dependencies:** IMP-DESIGN-01, 02, and 05, and an agreed rule for selecting two specifications per category.
- **Acceptance criteria:** Every card shows two specifications taken from existing data in the same position. Static and rendered cards match. Both actions keep their accessible names and keyboard access. The specification sheet follows the purchase controls in DOM order and is readable at 375 px in both themes.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-09 — Match page openings to page purpose

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** Subpage openings and the about and contact introductions.
- **Evidence:** Source: `css/components/subpage-hero.css`. Runtime: the same gradient band is 188–284 px tall at 1440 px across cart, terms, contact, about, FAQ, and kits, and up to 339 px at 375 px. Visual: the storefront and contact photographs sit inside cards below the band.
- **Current state:** Task, legal, and story pages share one opening. Many leave the right side of the band empty.
- **Design judgment:** The shared band provides continuity but delays tasks and gives story pages little character.
- **Proposed improvement:** Define two variants. A compact opening serves the catalog, cart, checkout, legal, and status pages. A scene opening serves about, contact, and kits, using imagery or the contour motif.
- **Expected value:** Task pages reach their content sooner, and story pages gain identity without separate designs for each page.
- **Implementation scope:** The shared subpage component and its use on affected pages. Breadcrumbs, `h1` content, legal prose, tables, and forms stay unchanged. Legal pages receive only the compact variant.
- **Dependencies:** IMP-DESIGN-01 and IMP-DESIGN-02, plus an owner decision on storefront imagery.
- **Acceptance criteria:** Every subpage uses one of two documented variants. Compact openings are shorter than the current baseline at 375 and 1440 px, so catalog, cart, and checkout content starts higher on the page. Scene openings keep readable text in both themes and at 200% zoom.
- **Impact:** Medium
- **Effort:** Medium

## 8. Suggested implementation sequence and dependencies

1. **Owner decisions:** approve the direction, the brand mark, and how imagery will be produced.
2. **Prerequisites:** fix badge contrast, unresolved custom properties, unsupported copy, and the Daily carry action as separate tasks.
3. **Foundations:** IMP-DESIGN-01, then IMP-DESIGN-02. Later compositions depend on both.
4. **Asset stream:** IMP-DESIGN-03, followed by the stage and product-type plates from IMP-DESIGN-05. This can run beside the foundations once the mark is approved.
5. **Primary compositions:** IMP-DESIGN-04, then IMP-DESIGN-06.
6. **Dependent compositions:** IMP-DESIGN-08, then IMP-DESIGN-07, which reuses the cards and packing lists.
7. **Supporting pages:** IMP-DESIGN-09, any time after the foundations.
8. **Photography batches:** replace plates gradually, beginning with kit products and bestsellers.
9. **Integration review:** check home, catalog, product, kit, cart, and one legal page together in both themes.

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

## 10. Owner decisions required

1. **Direction:** approve Expedition Sheet or choose another direction from Section 5.
2. **Brand mark:** approve the simplified product arch as the interface mark, or name another canonical version.
3. **Imagery:** decide whether new images will be photographed, licensed, or generated. `THIRD-PARTY-NOTICES.md` states that the current hero, product, company, logo, social, and placeholder graphics were generated for this project.
4. **Storefront imagery:** decide whether generated images described as a "Showroom" should gain prominence on a demonstration site.
5. **Home content:** confirm the correct product claims and starting prices, and approve merging repeated service messages.
6. **Hero link:** approve or reject an additional link from the hero to the weekend mountain kit.
