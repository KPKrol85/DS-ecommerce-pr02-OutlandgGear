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

- **Affected journey:** Browsing a category from the header dropdown or home-page category cards, then refining results in `catalog.html`.
- **Evidence:** `partials/header.html:88-111`; `index.html:202`, `index.html:226`, `index.html:252`; `js/modules/catalog.js:139-140`, `js/modules/catalog.js:221-246`; `catalog.html:136-142`, `catalog.html:155-238`; `data/categories.json`.
- **Current experience:** Category links open `catalog.html?category=…`. The catalog reads `category` from the URL and filters by it, but the filter form has no category control. The heading stays "Nowości i bestsellery", and the breadcrumb stays "Katalog". The subcategory select always lists all 16 subcategories, whatever the active category. A local browser check confirmed that `?category=Kemping` shows "8 produktów" with no visible category indicator. Selecting the subcategory "Latarki" in that view returns "0 produktów", and the only way to remove the category is to navigate away.
- **Proposed improvement:** Add a category select to the existing filter form, synchronized with the existing `category` URL parameter, and limit subcategory options to those of the selected category.
- **Expected user value:** Users can see why the list is narrowed and change or clear the category in place. Category and subcategory combinations that cannot match any product are avoided.
- **Implementation scope:** `catalog.html` filter form, using the existing fieldset, label, and select pattern with Polish labels, and `js/modules/catalog.js` state, URL restoration, and change handling. Build the category-to-subcategory mapping from the product data already loaded or from `data/categories.json`, without adding a new data source. Keep the `category` parameter name, existing header and home-page links, other filters, sorting, `limit` handling, `replaceState` behavior, the hero heading, SEO metadata, and the no-JavaScript notice unchanged.
- **Acceptance criteria:**
  - Opening `catalog.html?category=Kemping` shows "Kemping" selected in a labelled category control and lists the eight Kemping products.
  - Selecting "Wszystkie" lists all 35 products and removes `category` from the URL; selecting another category updates the results and the `category` parameter.
  - When a category is selected, the subcategory control offers only that category's subcategories. Changing the category clears a subcategory selection that no longer applies.
  - Header dropdown links, home-page category cards, and shared URLs containing `category` still open the matching filtered view; an unknown `category` value falls back to "Wszystkie", like other invalid filter parameters.
  - `tests/a11y/catalog-url-state.spec.js` covers category restoration and clearing, and the catalog axe scan reports no new violations.
- **Impact:** High
- **Effort:** Medium

### IMP-UX-02 — Show the order contents and total at checkout

- **Affected journey:** Cart → checkout → demo order confirmation.
- **Evidence:** `checkout.html:293-319`; `js/modules/checkout.js:19-38`; `js/modules/cart.js:88-95`, `js/modules/cart.js:195-202`; `cart.html:185-186`; `checkout-confirmation.html:142`.
- **Current experience:** The checkout summary panel contains only static content: a heading, delivery and return notes, benefit chips, and a catalog link. It lists no products, quantities, or totals. A local browser check with two products in the cart confirmed that the panel shows none of them. Submission never checks the cart, so a valid form with an empty cart still opens "Zamówienie przyjęte (demo)". The cart page shows "Przejdź do checkout" even when the cart is empty.
- **Proposed improvement:** In the checkout summary panel, render a read-only order summary built from the current cart: item names, quantities, subtotal, delivery, and total. When the cart is empty, show an empty state that links to the catalog, and prevent the demo submission with a clear status message.
- **Expected user value:** Users can confirm what they are ordering and what it costs before placing the order. They are no longer led to confirm an order with no items.
- **Implementation scope:** `js/modules/checkout.js` and the summary area in `checkout.html`; keep the current static content as the no-JavaScript fallback. Reuse the existing cart loading, product hydration, and totals calculation from `js/modules/cart.js` (export or share them) instead of duplicating pricing logic. Handle product-data load failures with the existing fallback or UI-state pattern. Keep field validation, the busy submit state, BFCache restoration, cart clearing, and the confirmation redirect unchanged for non-empty carts. Do not add payment, backend, or order persistence.
- **Acceptance criteria:**
  - With items in the cart, the checkout summary lists each item's name and quantity, plus subtotal, delivery, and total values identical to those on `cart.html`.
  - With an empty cart, the summary states that the cart is empty and links to the catalog; submitting a valid form does not open `checkout-confirmation.html` and shows a status message explaining why.
  - With a non-empty cart, a valid submission still clears the cart and opens the confirmation page; invalid-field handling and focus behavior are unchanged.
  - With JavaScript disabled, the existing static summary remains visible.
  - A focused Playwright check covers the filled and empty cart cases, and the checkout axe scan reports no new violations.
- **Impact:** High
- **Effort:** Medium

### IMP-UX-03 — Give the mobile navigation drawer direct category links

- **Affected journey:** Navigating to a product category below the 1040 px desktop-navigation breakpoint.
- **Evidence:** `partials/header.html:88-111`, `partials/header.html:174-179`; `css/components/nav.css:140-146`, `css/components/nav.css:546-575`; `js/modules/nav.js:4-11`, `js/modules/nav.js:42-47`, `js/modules/nav.js:155-167`.
- **Current experience:** On desktop, the "Kategorie" dropdown offers five category links. Below 1040 px, the desktop navigation is hidden and the drawer is the only menu. The drawer's "Kategorie" link opens `catalog.html` without a category, the same destination as the next item, "Sklep". A local browser check at 1024 px confirmed both drawer links point to `catalog.html`.
- **Proposed improvement:** Replace the drawer's generic "Kategorie" link with a labelled group containing the same five category links as the desktop dropdown.
- **Expected user value:** Users on mobile and tablet can reach a category in one step, as desktop users can, instead of opening the full catalog and filtering manually.
- **Implementation scope:** The drawer markup in `partials/header.html`, plus drawer styles in `css/components/nav.css` only if needed. No JavaScript change is expected, because drawer focus wrapping uses a generic focusable-element selector. Keep the "Sklep" link, `data-nav-link` current-page marking, `aria-hidden` and `aria-expanded` synchronization, Escape handling, focus return, and the desktop dropdown unchanged. The build embeds the partial, so do not edit generated output.
- **Acceptance criteria:**
  - Below 1040 px, the open drawer shows five category links whose destinations match the desktop dropdown links.
  - Activating a drawer category link opens the catalog with the matching `category` parameter applied.
  - Tab and Shift+Tab wrap through all drawer controls, including the new links, and Escape closes the drawer and returns focus to the menu button; `tests/a11y/overlay-keyboard.spec.js` passes.
  - `npm run test:build` passes, and an axe scan with the drawer open reports no new violations.
- **Impact:** Medium
- **Effort:** Small

### IMP-UX-04 — Make the empty catalog state actionable

- **Affected journey:** Searching from the header or a travel-kit CTA, or combining filters, until the catalog returns no products.
- **Evidence:** `js/modules/catalog.js:248`, `js/modules/catalog.js:271-280`; `js/modules/ui-state.js:14-45`; `js/modules/fallback.js:3-35`; `js/modules/nav.js:183-248`; `catalog.html:273`.
- **Current experience:** When no products match, the catalog shows "Brak wyników" and "Zmień filtry lub wpisz inną frazę wyszukiwania." with no action. A local browser check confirmed the state contains no links or buttons. The active search phrase appears only in the header search input. Below 1040 px, that input sits in a collapsed search panel, so the user cannot see which phrase produced the empty result. Recovering requires clearing the search and each filter separately.
- **Proposed improvement:** When the empty state is shown, name the active search phrase if there is one, and add a "Wyczyść filtry" action that resets the search phrase and all narrowing filters in one step.
- **Expected user value:** Users can see why nothing matched and return to the full product list with one action instead of finding and resetting each criterion.
- **Implementation scope:** The empty-state branch and a reset path in `js/modules/catalog.js`, which updates state, form controls, the header search input, and the URL through the existing `syncUrlState`. Add optional action support to `js/modules/ui-state.js` or follow the existing action-button pattern in `js/modules/fallback.js`. Keep the current live-region rule: the result count announces the change, and the empty state does not add a second announcement. Keep the selected sort order. After the reset, move focus to a stable element in the results area, because the activated button is removed. Coordinate with IMP-UX-01 so that the reset also clears the category.
- **Acceptance criteria:**
  - Opening the catalog with a search phrase that matches no products shows an empty state that names the phrase and contains a "Wyczyść filtry" button.
  - Activating the button lists all 35 products, clears the search phrase and narrowing filters from the URL, the form, and the header search input, and keeps the selected sort order.
  - After activation, keyboard focus is on an element in the results area, not on `<body>`.
  - Screen readers still receive a single announcement per filter change, and the catalog axe scan reports no new violations.
- **Impact:** Medium
- **Effort:** Small

### IMP-UX-05 — Add a category return path to product pages

- **Affected journey:** Product detail page → returning to related products in the same category.
- **Evidence:** `product.html:160-172`, `product.html:309`, `product.html:354-355`; `js/modules/product.js:63-88`, `js/modules/product.js:186-192`; `scripts/build-dist.mjs:395-398`; `tests/build/template-contract.test.mjs:128`.
- **Current experience:** The product breadcrumb is "Strona główna › Katalog › [product name]". The build fills in only the current item, and the client never changes the breadcrumb. The product's category is not shown anywhere on the page; the kicker reads "Outland Gear". The "Często kupowane razem" section shows products from the same category, but its "Zobacz więcej" link opens the unfiltered catalog. As a result, both the "Katalog" breadcrumb and "Zobacz więcej" return users to the full 35-product list.
- **Proposed improvement:** Add a category breadcrumb item linking to `catalog.html?category=<category>` between "Katalog" and the product name, and point "Zobacz więcej" to the same category URL.
- **Expected user value:** Users can see where a product sits in the assortment and return to comparable products in one step.
- **Implementation scope:** The `product.html` template, the prerender transform for `/produkt/<slug>/` in `scripts/build-dist.mjs` with build-test coverage, and `js/modules/product.js` for client-rendered `?slug=` pages. Encode category names as the existing header links do, and rely on the existing `<base href="/">` link handling. Keep product metadata, JSON-LD, the `data-prerendered` refresh contract, related-product selection, and travel-kit pages unchanged. IMP-UX-01 makes the destination's category visible, so implement it first.
- **Acceptance criteria:**
  - A prerendered product page, for example `/produkt/outland-summit-2p/`, shows "Strona główna › Katalog › Kemping › Outland Summit 2P", and the "Kemping" item opens the catalog filtered to Kemping.
  - Client-rendered `product.html?slug=…` pages show the same breadcrumb for the resolved product.
  - "Zobacz więcej" in the related-products section opens the same category URL.
  - `npm run test:build` includes and passes an assertion for the category breadcrumb, and the product-page axe scan reports no new violations.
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
