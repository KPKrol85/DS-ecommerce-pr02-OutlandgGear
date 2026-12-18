# Outland Gear — UX Improvements

- **Analysis date:** 2026-12-18
- **Completion date:** 2026-12-18
- **Status:** Completed (5 of 5 improvements)

## Scope

The project-wide UX review covered a static multi-page e-commerce demo with vanilla JavaScript, local JSON data, and a Node.js build. The improvements restored category context across navigation, the catalog, and product pages, added an order summary and cart validation to checkout, and made the empty catalog state recoverable. All changes used the existing architecture and data, added no dependencies, and edited canonical sources only. Implementation entries are recorded in the [changelog](../../CHANGELOG.md).

## Completed improvements

The verification fields document checks performed during implementation.

### IMP-UX-01 — Show and control the active category in the catalog filters

- **Status:** COMPLETED — implemented and verified.
- **Result:** Added a labelled "Kategorie" select synchronized with the `category` URL parameter, with unknown values falling back to "Wszystkie". Subcategory options are limited to the selected category, and incompatible subcategories are cleared on change.
- **Verification:** `catalog-url-state.spec.js` covers restoration, change, clearing, invalid values, and incompatible subcategories; the full `tests/a11y` suite (52 tests, including catalog axe scans in both themes), `npm run test:build`, and `npm run lint` passed. A `dist/` preview check confirmed 8 products for Kemping, 35 for "Wszystkie" with pagination intact, and no overflow at 375 px; screen readers were not tested.
- **Impact:** High
- **Effort:** Medium

### IMP-UX-02 — Show the order contents and total at checkout

- **Status:** COMPLETED — implemented and verified.
- **Result:** The checkout summary renders the stored cart's items, quantities, subtotal, delivery, and total through the cart's shared helpers. Submission is blocked for empty, loading, failed, or changed carts with actionable states, and the static summary remains the no-JavaScript fallback.
- **Verification:** `checkout-order-summary.spec.js` (8 tests) covers totals matching `cart.html`, the empty cart, field focus, data-load failure and retry, stale carts, BFCache restore, and the no-JavaScript fallback; the full `tests/a11y` suite (62 tests, including checkout axe scans in both themes), `npm run test:build`, and `npm run lint` passed. A `dist/` preview check confirmed both themes and no overflow at 375 px; screen readers were not tested.
- **Impact:** High
- **Effort:** Medium

### IMP-UX-03 — Give the mobile navigation drawer direct category links

- **Status:** COMPLETED — implemented and verified.
- **Result:** Replaced the drawer's generic "Kategorie" link with a labelled group of the five desktop category links using identical destinations. The drawer panel scrolls independently so all controls remain reachable on short viewports.
- **Verification:** `overlay-keyboard.spec.js` covers matching destinations, Tab and Shift+Tab wrapping through all 11 drawer controls, and catalog navigation with "Kemping" selected; it passed with `a11y-interactive.spec.js`, `theme-preference.spec.js` (27 tests), `npm run test:build` (49 tests), and `npm run lint`. A `dist/` preview check confirmed panel scrolling at 812 × 375 and the 375 px layout in both themes; screen readers were not tested.
- **Impact:** Medium
- **Effort:** Small

### IMP-UX-04 — Make the empty catalog state actionable

- **Status:** COMPLETED — implemented and verified.
- **Result:** The empty catalog state names the active search phrase and offers a "Wyczyść filtry" action through the shared `setUiState` component. The reset clears the phrase, narrowing filters, and pagination while keeping the sort order, synchronizes the form, header search, and URL, and moves focus to the "Lista produktów" heading.
- **Verification:** `catalog-url-state.spec.js` covers markup-safe phrase display, keyboard reset with sort preservation, synchronized state, heading focus, filter-only empty states, and reset during a pending debounced search; `a11y-interactive.spec.js` adds empty-state axe scans in both themes. These specs passed with `a11y.spec.js`, the cart and checkout specs, `npm run test:build` (49 tests), and `npm run lint`; a `dist/` preview check confirmed 35 products after reset in both themes and no overflow at 375 px, and screen readers were not tested.
- **Impact:** Medium
- **Effort:** Small

### IMP-UX-05 — Add a category return path to product pages

- **Status:** COMPLETED — implemented and verified.
- **Result:** Product pages show a "Strona główna › Katalog › [kategoria] › [produkt]" breadcrumb with the category linked to the filtered catalog, and "Zobacz więcej" opens the same URL. Prerendered and client-rendered pages share one URL helper, so the path survives without JavaScript or after a failed data refresh, and the build fails if a template hook is missing.
- **Verification:** `template-contract.test.mjs` covers breadcrumb order, encoding and escaping, the no-category fallback, missing hooks, and every catalog product against the header category URLs; `npm run test:build` (57 tests) and `npm run lint` passed. `product-category-path.spec.js` passed within the full `tests/a11y` suite (77 tests, including product axe scans for both rendering paths in both themes), a 375 px check of all 35 products on both paths found no overflow, and screen readers were not tested.
- **Impact:** Medium
- **Effort:** Medium

## Original analysis limitations

- Runtime behavior during the analysis was checked in a Chromium browser pane at about 1024 px against source pages on a temporary local server, not against the `dist/` build or the live Netlify site; interactions used scripted DOM events, and real touch devices and screen readers were not tested.
- No Playwright, lint, or build command was run during the analysis because dependencies were not installed. No user research or analytics data was available, so impact ratings are relative judgments; subsequent verification is recorded per improvement above.

## Confirmed defects outside the improvement cycle

These defects were identified during the analysis, excluded from the proposals as audit material, and were not resolved in this cycle:

- Cart quantity changes and item removal re-render the list and leave keyboard focus on `<body>` (`js/modules/cart.js:112`, `js/modules/cart.js:248-278`).
- The final "Pokaż więcej" click hides the focused button and leaves focus on `<body>` (`js/modules/catalog.js:265-269`).
- The header cart link's accessible name is only the item count (`partials/header.html:146-161`).
- The "Daily carry" kit CTA searches for `edc`, which matches no products, and the other kit CTAs return products outside their kits (`data/travel-kits.json`, `js/modules/travel-kits.js:224-227`).

Line references reflect the repository state at the time of the analysis.
