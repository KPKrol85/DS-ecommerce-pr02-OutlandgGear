# OutlandGear — UI Improvements

**Analysis date:** 2026-12-18
**Project type:** Static multi-page e-commerce front-end demo (HTML, layered CSS, vanilla ES modules, local JSON data, Node.js build to `dist/`)
**Analysis mode:** Evidence-based UI improvement review
**Focus:** Project-wide UI

## Improvement overview

The interface is built on a token layer (`css/tokens.css`) with light and dark values, shared components in `css/components/`, and page styles in `css/pages/`. Spacing, radius, and surface tokens are applied consistently, and the UX improvement cycle archived in `docs/archive/improvements/IMPROVEMENTS-UX-2026-12-18.md` is fully implemented. The remaining opportunities are in places where the shared system does not yet reach the rendered output: card spacing under equal-height stretching, price notation, base heading sizes, descriptive tags, and focus indicators. Each proposal extends an existing convention rather than introducing a new one.

## Proposed improvements

### IMP-UI-01 — Keep card-internal spacing fixed when grid cards stretch to equal height

- **Affected area:** Home page "Marketplace experience" intro card and travel-kit cards, "O nas" audience cards, and travel-kit detail product cards.
- **Evidence:** `css/pages/index.css:80-91`, `css/pages/index.css:115-139`, `css/pages/index.css:211-215`, `css/components/cards.css:240-248`, `css/pages/about.css:78-83`, `css/pages/travel-kits.css:93-98`; established flex-card pattern in `css/components/cards.css:16-22`, `css/components/cards.css:95-100`, `css/components/cards.css:199-207`, `css/components/cards.css:336-351`.
- **Current state:** These cards use `display: grid` with a fixed `gap` and stretch to the height of their row or neighbouring column through `min-height: 100%` or `align-items: stretch`. Because `align-content` keeps its default, the extra height is distributed into every implicit row. In a browser check at 1024 px, the marketplace intro card grew to 751 px beside the single-column benefit list: its kicker occupied a 75 px row, its title an 87 px row, and its three highlight pills rendered 55 px tall; at 1366 px the pills were 44 px tall. On `about.html` at 1366 px, the first two audience cards stretched to match the third, so their chips rendered 38 px tall against 33 px in the third card. Product, category, and info cards avoid this by using a flex column with `margin-top: auto` on the trailing element.
- **Proposed improvement:** Align the grid-based cards with the established flex-card behaviour: keep content packed at the top with the declared gap, and move only the trailing element (CTA, chip group, or action row) to the bottom when the card is stretched.
- **Expected value:** Consistent vertical rhythm across cards in the same row, tags at their natural height, and equal-height rows without enlarged gaps between kicker, title, and text.
- **Implementation scope:** `.marketplace-experience__intro`, `.travel-kit-card`, `.about-audience__card`, and `.kit-product-card` in their existing stylesheets. Preserve equal card heights, the 980 px two-column layout of `.marketplace-experience`, the existing gap tokens, and the bottom placement of travel-kit CTAs.
- **Acceptance criteria:** At 1024 px and 1366 px, the distance between consecutive children of each affected card equals its declared `gap` token; marketplace highlight pills and "O nas" chips have the same rendered height in every card of a row; stretched cards still share a common bottom edge; no horizontal overflow appears at 375 px in either theme.
- **Impact:** High
- **Effort:** Small

### IMP-UI-02 — Use one price notation across static, prerendered, and client-rendered UI

- **Affected area:** Product cards on the home, catalog, and product pages, the product detail price, travel-kit product cards, and the cart and checkout summaries.
- **Evidence:** `js/utils.js:13-18`, `js/modules/cart.js:97-101`, `scripts/build-dist.mjs:124-128`, `js/modules/product.js:82-86`, `index.html:387-388`, `index.html:436`, `index.html:483`, `index.html:531`, `product.html:329`, `tests/build/template-contract.test.mjs:254-255`.
- **Current state:** Two formatters produce different notations. Client modules use `formatCurrency` (`Intl.NumberFormat("pl-PL")`), which renders "139 zł", while the build's `formatDisplayCurrency` and the static HTML render "139 PLN". The same product therefore appears as "139 PLN" on the home page and "139 zł" in the catalog, and `renderProduct` rewrites prerendered product prices from "PLN" to "zł" after data loads. `formatCartTotals` hardcodes "0 PLN" for free delivery, so the cart summary showed "2162 zł", "0 PLN", and "2162 zł" in consecutive rows during the browser check; checkout reuses the same helper.
- **Proposed improvement:** Make the existing `formatCurrency` output the single displayed price notation, shared by the browser modules and the build in the same way `js/modules/detail-routes.mjs` already shares route logic, and route the free-delivery value and static fallback prices through it.
- **Expected value:** Consistent price presentation on every page type, no visible text change on prerendered pages after client rendering, and one place to adjust price formatting.
- **Implementation scope:** `js/utils.js` or a new shared `.mjs` module, `js/modules/cart.js`, `scripts/build-dist.mjs`, static price markup in `index.html` and `product.html`, and the build-test assertions that match the current notation. Keep JSON-LD `price` and `priceCurrency`, the numeric `formatOfferPrice` output, and catalog filter values unchanged; the "od 129 PLN" copy and price-range option labels may be aligned under the same decision.
- **Acceptance criteria:** Home, catalog, product (prerendered and client-rendered), travel-kit, cart, and checkout views display the same notation for the same amount; a prerendered product page shows identical price text before and after client rendering; the delivery row uses the same notation as subtotal and total; `npm run test:build` passes with assertions updated to the chosen notation.
- **Impact:** High
- **Effort:** Small

### IMP-UI-03 — Map base heading levels to the type scale

- **Affected area:** Headings without a component class on the product, travel-kit, contact, confirmation, and 404 pages, and in the shared footer.
- **Evidence:** `css/base.css:52-60`, `css/tokens.css:34-40`, `css/layout.css:63-67`, `css/components/subpage-hero.css:20-25`, `css/pages/product.css:114-117`, `product.html:323`, `product.html:353`, `product.html:367`, `travel-kits.html:201`, `checkout-confirmation.html:155`, `partials/footer.html:6`.
- **Current state:** The base heading rule sets font family, colour, margin, and `text-wrap` but no size or weight, so headings without a component class use browser defaults. In the browser check on a product page, the product `h1` rendered at 32 px, while every page title using `.hero-subpage__title` uses `--fs-07` (28 px). On the same page, the "Specyfikacja" `h2` rendered at 24 px and weight 700, while the "Często kupowane razem" `h2` rendered at 20 px and weight 600 through `.section-header__title`. The footer `h2` and the "Co dalej?" headings on confirmation pages and `404.html` also use the 24 px default.
- **Proposed improvement:** Define base sizes, weights, and line heights for `h1`–`h4` from existing type-scale tokens, matching the values already used by `.hero-subpage__title` and `.section-header__title`, so unclassed headings render consistently while component classes keep their overrides. Add a scale step only if the product title needs a size that no current token provides.
- **Expected value:** A predictable heading hierarchy across static, prerendered, and client-rendered pages without adding classes to every heading.
- **Implementation scope:** `css/base.css`, and `css/tokens.css` only if a new step is required. Review rules that currently rely on browser defaults, including `.product-meta h1`, `.contact-card__title`, and `.site-footer h2`. Keep the home hero title, FAQ triggers, footer column titles, heading levels, and document outline unchanged.
- **Acceptance criteria:** Every visible `h1`–`h3` computes a font size equal to a `--fs-*` token or the hero title clamp; both `h2` elements on a product page share the same computed size and weight; confirmation, 404, contact, and travel-kit `h2` elements match `.section-header__title`; no new wrapping overflow appears at 375 px.
- **Impact:** Medium
- **Effort:** Small

### IMP-UI-04 — Consolidate descriptive tag styles into the shared `.ui-chip` component

- **Affected area:** Benefit and context tags on the home, "O nas", FAQ, checkout, and travel-kit pages.
- **Evidence:** `css/base.css:163-175`, `css/tokens.css:34`, `css/pages/index.css:108-113`, `css/pages/index.css:121-139`, `css/components/cards.css:225-236`, `css/pages/travel-kits.css:48-58`, `index.html:670-672`.
- **Current state:** `.ui-chip` is the shared tag component used on four pages, but it is the only consumer of `--fs-01` and renders at 10 px, uppercase, weight 600. Separate page- and card-scoped rules implement similar pills: `.marketplace-experience__highlights span` (12 px, 700, uppercase, gradient fill), `.category-card__highlights li` and `.kit-detail__meta span` (identical 12 px, 500, tinted fill), and the uppercase `.marketplace-experience__badge` override of `.badge`. On the home page, the marketplace highlights and the closing-CTA `.ui-chip` benefits present the same kind of content at 12 px and 10 px.
- **Proposed improvement:** Make `.ui-chip` the single descriptive tag component with a base size on the 12 px step and a small set of tone modifiers (for example, neutral and tinted), then replace the page-scoped pill rules with the component and its modifiers. Keep `.badge` and its status variants as a separate component.
- **Expected value:** One legible, consistent tag style across pages, fewer duplicated declarations, and simpler theming of tags.
- **Implementation scope:** `css/base.css` or a dedicated component file imported from `css/main.css`, the listed page and card rules, and the tag markup in `index.html`. The travel-kit meta tags are rendered by `js/modules/travel-kits.js` and `scripts/build-dist.mjs`; adopt the component there through the existing container selector or by updating both renderers together. Preserve list semantics, `aria-label` attributes on tag groups, existing copy, and badge variants.
- **Acceptance criteria:** All descriptive tags on the home, "O nas", FAQ, checkout, and travel-kit pages compute the same font size, weight, and letter case for the same modifier; no tag renders below 12 px; the page-scoped pill declarations are removed; both themes keep token-based surface and text colours.
- **Impact:** Medium
- **Effort:** Medium

### IMP-UI-05 — Route all focus indicators through theme-aware focus tokens

- **Affected area:** Global focus styles and the shared header, dropdown, mobile drawer, and footer.
- **Evidence:** `css/base.css:62-67`, `css/tokens.css:93`, `css/tokens.css:120`, `css/tokens.css:171`, `css/tokens.css:190`, `css/components/nav.css:39-43`, `css/components/nav.css:98-105`, `css/components/nav.css:190-197`, `css/components/nav.css:234-239`, `css/components/nav.css:313-318`, `css/components/dropdown.css:46-53`, `css/components/dropdown.css:94-99`, `css/components/footer.css:120-123`, `css/components/footer.css:164-168`, `css/components/footer.css:202-205`.
- **Current state:** The global `:focus-visible` rule uses `--focus-ring`, which has separate light and dark values. Seven header and dropdown rules define their own two-layer ring whose outer layer is a fixed light-theme colour, `rgba(31, 76, 58, 0.16–0.22)`, in both themes. `.logo:focus-visible` uses a fixed white inner ring, while neighbouring controls use `--color-focus-outline-contrast`. Footer links, brand, and social links add a white `outline` with 3–4 px offsets, and footer links also keep the global box-shadow ring, so they display two indicators. In the dark-theme browser check, the header theme toggle computed `rgba(6, 10, 9, 0.92)` and `rgba(31, 76, 58, 0.18)` rings, the logo a white inner ring, and footer links both a box-shadow ring and an outline.
- **Proposed improvement:** Add focus tokens for the two-layer ring and for the dark-footer variant, with light and dark values, in `css/tokens.css`, and replace the hardcoded ring colours and per-component outline declarations with these tokens so each surface type uses one defined indicator.
- **Expected value:** A consistent, theme-correct focus appearance across shared navigation and the footer, and a single place to tune focus styling.
- **Implementation scope:** `css/tokens.css`, `css/base.css`, `css/components/nav.css`, `css/components/dropdown.css`, and `css/components/footer.css`. Preserve `:focus-visible`-only behaviour, the inset interactive border on navigation items, the footer's dark-surface treatment, and reduced-motion handling. Measure the contrast of the resulting indicators during implementation.
- **Acceptance criteria:** No focus rule in `css/` contains a hardcoded focus colour; header, dropdown, and drawer controls show the same ring structure in both themes, with dark-theme values taken from dark tokens; each footer control shows exactly one focus indicator; the existing Playwright accessibility suite passes in both themes.
- **Impact:** Medium
- **Effort:** Small

## Selection summary

- IMP-UI-01 and IMP-UI-02 were selected first because they address inconsistencies confirmed in the rendered interface on the home, "O nas", catalog, cart, and checkout views. IMP-UI-03 to IMP-UI-05 move remaining browser-default or hardcoded values onto the existing token system.
- IMP-UI-01 and IMP-UI-04 both affect tag heights on the home and "O nas" pages; implementing IMP-UI-01 first gives stable rows for verifying IMP-UI-04. IMP-UI-03 and IMP-UI-04 may both edit `css/base.css`, but different rules.
- IMP-UI-02 (JavaScript and build) and IMP-UI-05 (focus tokens) can be implemented independently of the other proposals.
- Considered but not selected because of lower visible impact: the duplicated closing-CTA panel rules in `index.css`, `faq.css`, and `about.css`, which switch to two columns at different breakpoints (980 px and 900 px), and the fixed `3rem` sticky offsets of the cart and checkout summaries, which place the cart summary's top 17 px beneath the shrunk header at 1024 px.

## Analysis limitations

- Runtime checks used source pages served by a temporary local static server in the Chromium browser pane at 1024 px and 1366 px, with the dark theme applied from the system preference. The `dist/` build, prerendered detail routes, the live site, light-theme rendering, real devices, and screen readers were not checked; the prerendered price behaviour in IMP-UI-02 is derived from `scripts/build-dist.mjs` and `js/modules/product.js`.
- No lint, test, or build command was run because `node_modules` is not installed in this worktree. Focus-indicator contrast was not measured, and impact ratings are relative judgments without user research or analytics data.
