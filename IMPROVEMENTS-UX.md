# OutlandGear — UX Improvements

**Analysis date:** 2026-12-18
**Project type:** Static multi-page e-commerce demo front end (semantic HTML MPA, layered CSS, Vanilla JavaScript ES modules, local JSON data, Node.js build pipeline, Netlify deployment)
**Analysis mode:** Evidence-based UX improvement review
**Focus:** Project-wide UX

## Improvement overview

The main journeys work: search and filtering with URL-synchronized state, product details, a `localStorage` cart, validated checkout, contact, and newsletter forms, and travel-kit pages. The interface has consistent loading, empty, and error states, and the mobile drawer and modal handle focus and keyboard input correctly.

The main opportunities concern continuity between steps rather than individual components:

- Category context is applied but not shown. Category links from the header and home page filter the catalog, but the catalog has no visible category control. The mobile menu and product pages also offer no direct way to reach or return to a category.
- Checkout does not show what is being ordered or what it costs, and it accepts an empty cart.
- When filters and search return no products, the empty state does not show which search phrase is active and offers no one-step way to start over.

## Proposed improvements

### IMP-UX-01 — Show and control the active category in the catalog filters

- **Status:** COMPLETED — implemented and verified.
- **Result:** The catalog filter form has a labelled "Kategorie" select synchronized with the `category` URL parameter; unknown values fall back to "Wszystkie". Subcategory options are limited to those present in the selected category, and changing the category clears an incompatible subcategory.
- **Verification:** `catalog-url-state.spec.js` covers category restoration, change, clearing, invalid values, and incompatible subcategories; the full `tests/a11y` suite (52 tests, including catalog axe scans in both themes), `npm run test:build`, and `npm run lint` pass. A browser check against the `dist/` preview confirmed the home-page Kemping card opens 8 products with "Kemping" selected, "Wszystkie" lists 35 products with pagination intact, and the 375 px layout has no overflow; screen readers were not tested.
- **Impact:** High
- **Effort:** Medium

### IMP-UX-02 — Show the order contents and total at checkout

- **Status:** COMPLETED — implemented and verified.
- **Result:** The checkout summary renders a read-only order from the stored cart (item names, quantities, subtotal, delivery, total) using the cart's exported hydration and totals helpers; empty carts show an actionable state and submission is blocked with a status message. Submission is also blocked while product data is loading or failed (with in-place retry), and the summary is re-read at submit, on BFCache restore, and on cross-tab cart changes; the static summary remains the no-JavaScript fallback.
- **Verification:** `checkout-order-summary.spec.js` (8 tests) covers totals matching `cart.html`, the empty cart, unchanged invalid-field focus, data-load failure and retry, stale carts, back navigation, BFCache restore, and the no-JavaScript fallback; the full `tests/a11y` suite (62 tests, including checkout axe scans with empty and filled carts in both themes), `npm run test:build`, and `npm run lint` pass. A browser check against the `dist/` preview confirmed both themes and a 375 px layout without overflow; screen readers were not tested.
- **Impact:** High
- **Effort:** Medium

### IMP-UX-03 — Give the mobile navigation drawer direct category links

- **Status:** COMPLETED — implemented and verified.
- **Result:** The drawer's generic "Kategorie" link was replaced with a labelled `role="group"` containing the five desktop category links with identical destinations; "Sklep" and the remaining links are unchanged. The drawer panel now scrolls independently so all controls stay reachable on short viewports; no JavaScript changed.
- **Verification:** `overlay-keyboard.spec.js` covers matching category destinations, Tab and Shift+Tab wrapping through all 11 drawer controls, and opening the catalog with "Kemping" selected; it passes with `a11y-interactive.spec.js` (drawer axe scans in both themes) and `theme-preference.spec.js` (27 tests), `npm run test:build` (49 tests), and `npm run lint`. A browser check against the `dist/` preview confirmed panel scrolling at 812 × 375 and the layout at 375 px in both themes; screen readers were not tested.
- **Impact:** Medium
- **Effort:** Small

### IMP-UX-04 — Make the empty catalog state actionable

- **Status:** COMPLETED — implemented and verified.
- **Result:** The catalog empty state names the active search phrase as plain text and offers a "Wyczyść filtry" button through a new optional action in the shared `setUiState` component. The reset clears the phrase, all narrowing filters, and the pagination limit while keeping the sort order, synchronizes the form, subcategory options, header search input, and URL, discards queued search updates, and moves focus to the "Lista produktów" heading.
- **Verification:** `catalog-url-state.spec.js` covers the named and markup-safe phrase, the keyboard reset with sort preservation, cleared URL, form, and header input, heading focus, the silent empty state, a filter-only empty state, and a reset during a pending debounced search; `a11y-interactive.spec.js` adds empty-state axe scans in both themes. These specs pass with `a11y.spec.js`, the cart and checkout specs, `npm run test:build` (49 tests), and `npm run lint`; a browser check against the `dist/` preview confirmed 35 products after reset in both themes and a 375 px layout without overflow, and screen readers were not tested.
- **Impact:** Medium
- **Effort:** Small

### IMP-UX-05 — Add a category return path to product pages

- **Status:** COMPLETED — implemented and verified.
- **Result:** Product pages show "Strona główna › Katalog › [kategoria] › [produkt]" with the category linked to `catalog.html?category=<category>`, encoded like the header links, and "Zobacz więcej" opens the same URL. The prerender and the client renderer fill the same template hooks through one shared URL helper, so prerendered pages keep the path without JavaScript or after a failed data refresh, and the build fails if a hook is missing.
- **Verification:** `template-contract.test.mjs` covers breadcrumb order, the related link, encoding and escaping, the no-category fallback, missing hooks, and every catalog product against the header's category URLs; `npm run test:build` (57 tests) and `npm run lint` pass. `product-category-path.spec.js` covers both rendering paths, filtered catalog navigation, markup-safe categories, refresh failure, and no-JavaScript, and passes within the full `tests/a11y` suite (77 tests, including prerendered and client-rendered product axe scans in both themes); a 375 px check of all 35 products on both paths found no overflow, and screen readers were not tested.
- **Impact:** Medium
- **Effort:** Medium

## Selection summary

- **Relevance:** IMP-UX-01, IMP-UX-03, and IMP-UX-05 address one recurring gap: category context, which is the site's main browsing structure, is lost between navigation, the catalog, and product pages. IMP-UX-02 covers the most consequential step in the purchase flow, and IMP-UX-04 covers recovery from a dead end that search, filters, and kit CTAs can all lead to.
- **Dependencies:** Implement IMP-UX-01 before IMP-UX-04, because the reset must include the category, and before IMP-UX-05, because the category link should land on a catalog view that shows the category. IMP-UX-03 also benefits from IMP-UX-01 but does not depend on it.
- **Independent work:** IMP-UX-02 and IMP-UX-03 can be implemented independently of each other and of the catalog work.
- **Scope:** All proposals are Small or Medium, use the existing architecture and data, add no dependencies or backend capabilities, and change only canonical sources (`partials/`, root HTML pages, `js/modules/`, `scripts/build-dist.mjs`), never `dist/`. Together they form a practical candidate backlog for focused development work.

## Analysis limitations

- Runtime behavior was checked in the built-in Chromium browser pane at about 1024 px against source pages served by a temporary local static server, not against the `dist/` build or the live Netlify site. Interactions were triggered by scripted DOM events; real touch devices and screen readers were not tested.
- No Playwright, lint, or build command was run, because dependencies are not installed in this worktree. No user research or analytics data exists; impact ratings are relative judgments.
- These confirmed defects were found during the review and excluded from the proposals; they belong in an audit:
  - Cart quantity changes and item removal re-render the list and leave keyboard focus on `<body>` (`js/modules/cart.js:112`, `js/modules/cart.js:248-278`).
  - The final "Pokaż więcej" click hides the focused button and leaves focus on `<body>` (`js/modules/catalog.js:265-269`).
  - The header cart link's accessible name is only the item count (`partials/header.html:146-161`).
  - The "Daily carry" kit CTA searches for `edc`, which matches no products, and the other kit CTAs return products outside their kits (`data/travel-kits.json`, `js/modules/travel-kits.js:224-227`).
