# Changelog

All significant changes to Outland Gear are documented in this file.

## Entry policy

A change is significant when a future maintainer or the project owner would reasonably need to know that one of the following changed:

- user-visible behavior, including meaningful UI, UX, or public content changes;
- accessibility behavior or accessibility contracts;
- build behavior, build guards, or npm scripts;
- test infrastructure or verification tooling;
- the dependency set;
- deployment or hosting workflow;
- PWA, service-worker, cache, or offline behavior;
- architecture, sources of truth, or important project maintenance contracts.

Judge by impact, not by file count. A small visual change is recorded when it affects behavior, accessibility, or a shared component contract. Editing a file alone does not justify an entry.

Not recorded: improvement-report status updates and archiving, commit-only or tracking-document changes, temporary verification probes, minor internal documentation corrections, and isolated cosmetic adjustments without broader impact.

For each implementation task, determine `Changelog: yes` or `Changelog: no`. Add entries only when authorized within the approved task scope.

## [Unreleased]

### Added

- Added the initial Outland Gear frontend with production build tooling, automated tests, and accessibility CI workflows.
- Added a themed `404.html` page with `noindex`, root-relative asset resolution, and HTTP 404 handling in the production preview.
- Added Playwright regression coverage protecting cart state when a product removal cannot be persisted, covering the failed removal, the successful retry, and persistence after reload.
- Added build-contract coverage for travel-kit product references, including missing products, duplicate references, invalid ID types, and ambiguous catalog matches.
- Added Playwright regression coverage for shared catalog filter and sort state across URL restoration, sort changes, and reloads.
- Added Playwright regression coverage for contact form input retention, submit-button recovery, and successful retry after a failed submission.
- Added Playwright regression coverage for theme preference precedence and synchronization of both theme controls through system changes and reload.
- Added `npm run build:image` to regenerate the three variants of one edited JPG or PNG source image.
- Added a catalog category filter synchronized with the `category` URL parameter that limits subcategory options to the selected category.
- Added a checkout order summary listing cart items, quantities, and totals, and blocked demo orders for empty, unloaded, or changed carts.
- Added direct links to the five product categories in the mobile navigation drawer, matching the desktop category menu.
- Added the active search phrase and a "Wyczyść filtry" reset to the empty catalog state, restoring the full catalog while keeping the selected sort order.
- Added a linked category breadcrumb to prerendered and client-rendered product pages and pointed the related-products "Zobacz więcej" link to the same filtered catalog view.
- Added a shared decorative topographic contour motif to the footer as a lightweight SVG background layer that preserves text, focus, and newsletter contrast.

### Changed

- Renamed 11 public HTML pages to English filenames and preserved legacy URLs through HTTP 301 redirects.
- Consolidated product-data loading across cart, catalog, product, and travel-kit modules using the validated, memoized `loadNormalizedProducts` loader.
- Replaced the MIT license reference with proprietary KP_Code terms, establishing `LICENSE` as the licensing source of truth.
- Made `scripts/build-dist.mjs` importable for isolated transform testing and deferred toolchain imports without changing generated output.
- Centralized product and travel-kit route definitions for browser links, SEO, and prerendered pages.
- Unified catalog state for filtering, sorting, pagination, and URL synchronization.
- Centralized browser-side detail metadata updates for products and travel kits.
- Centralized Tab focus wrapping for the mobile navigation drawer and legal modal.
- Centralized client-side validation setup and BFCache submit-state restoration across contact, checkout, and newsletter forms.
- Scoped local and Playwright preview builds to `dist/` to preserve tracked root SEO files.
- Enabled automatic discovery of `.test.mjs` files under `tests/build/` for the build test suite.
- Unified displayed prices on the `pl-PL` `zł` notation through one currency formatter shared by the browser modules and the build.
- Mapped base `h1`–`h4` typography to the design-token type scale, unifying unclassed page and section headings with the shared title components.
- Consolidated descriptive tags into the shared `.ui-chip` component with a tinted variant, unifying their size, weight, and letter case across pages.
- Aligned the light and dark palettes with the forest identity and introduced shared `--color-surface-ink`, `--color-surface-sheet`, and `--color-divider` tokens as the semantic surface foundation.
- Unified the hero, footer, legal modal, and toast notifications under one forest identity with a restrained amber hero kicker, and raised light-theme toast state borders above 3:1.
- Assigned page panels, forms, products, and order summaries to documented surface roles, replaced repeated panel gradients with one closing-CTA gradient, and kept the selected gallery thumbnail marked on hover.
- Aligned the browser `theme-color` metadata on all pages and the web manifest theme and background colors with the forest and sand palette.
- Introduced responsive Sora display roles for hero, page, section, and card titles, making the heading levels distinct at mobile, tablet, and desktop widths without resizing prices, controls, or compact functional headings.
- Unified prices, order totals, specifications, and travel-kit data under one Inter style with tabular figures, and raised current product-card prices from 14 px to 16 px for readability.
- Removed 12 redundant kickers from the home page, keeping six that add context, so section and card titles carry the editorial hierarchy.
- Replaced the raster logo with the Summit Cut vector brand mark in geometrically identical Forest Ink and Sand variants, and removed the obsolete 2.6 MB PNG from the published assets.
- Integrated the Summit Cut mark into the header and footer with theme-appropriate variants, set both wordmarks in Sora 700, and replaced the About page showroom image with one that shows the new mark.
- Extended the Summit Cut identity to the favicon, application icons, and social sharing image, and matched the social image type, dimensions, and alternative text of detail pages to the image each page selects.
- Replaced the framed two-column home hero with a full-width Dawn Basecamp landscape that fills the scene behind the copy from 900 px and follows it on narrower screens.
- Served the home hero photograph in three responsive widths, cutting its transfer by up to 61% on low-density screens, and refined the phone crop to keep the whole camp visible from 320 px.

### Fixed

- Fixed cart-save error notifications and improved dark-theme info-toast border contrast from 1.05:1 to 6.33:1.
- Fixed dark-theme toast readability by introducing the dedicated `--color-toast-bg` token.
- Fixed product quantity validation to enforce the input's `max` attribute before adding items to the cart.
- Fixed dark-theme contrast on solid buttons, header search controls, and skip links using dedicated brand-color tokens.
- Fixed legal-page card readability in dark mode by replacing the hardcoded white background with `--color-surface-base`.
- Fixed prerendered travel-kit content remaining hidden without JavaScript by correcting whitespace handling in `removeHiddenAttributeFromElement`.
- Fixed prerendered detail pages being unnecessarily rebuilt by introducing the `data-prerendered` contract and non-blocking data-fetch error handling.
- Fixed product-data retry actions by no longer memoizing failed `loadNormalizedProducts` requests.
- Fixed incorrect product fallback behavior when a requested slug does not match the catalog data.
- Removed invalid product image references from `outland-summit-2p` and `outland-trek-pro-55l`, correcting their structured-data image URLs.
- Removed unused `--ui-state-bg` properties and introduced theme-aware error and success border tokens.
- Reformatted 58 tracked files to satisfy the repository's Prettier configuration.
- Changed checkout and newsletter forms to POST to prevent personal data exposure in URLs during no-JavaScript submission.
- Corrected README descriptions of Escape-key behavior for the mobile drawer and legal modal.
- Added live-region announcements for catalog result counts while preventing duplicate empty-state announcements.
- Fixed `[aria-disabled="true"]` pointer handling without changing native disabled-control behavior.
- Removed obsolete cache-busting query parameters from travel-kit data loading and its HTML template.
- Fixed four HTML build transforms to support formatted attributes and restore product images, gallery thumbnails, and travel-kit CTA content.
- Fixed legal modal readability in light mode by introducing theme-aware backgrounds, borders, text, and link colors.
- Fixed Playwright compatibility in Accessibility CI by pinning the runner to Ubuntu 24.04.
- Fixed focus indicators below 3:1 contrast in both themes by routing them through shared theme-aware tokens, and restored the clipped or missing rings on FAQ triggers and the selected gallery thumbnail.
- Fixed touching action buttons on the 404 and confirmation pages, which hid part of the keyboard focus ring at narrow widths, by reusing the shared `.button-group` component.
- Fixed smooth document scrolling persisting under `prefers-reduced-motion: reduce` by enabling it only when no motion reduction is requested.
- Fixed footer headings, link and brand interaction states, and the newsletter success message below 4.5:1 contrast by introducing the theme-invariant `--color-footer-accent` token.
- Fixed product badge contrast below 4.5:1, including badges over dark product imagery, by introducing opaque per-variant color tokens for both themes.
- Fixed the catalog load-more button remaining visible and focusable when no further products were available, and moved keyboard focus to the newly revealed products after the last page.
- Corrected home page copy that promised unavailable products, showed an unsupported starting price, and listed a tarp not included in the weekend kit.
- Fixed the Daily carry call to action and the "edc" search returning no products by adding EDC references to the four kit product descriptions, with Playwright regression coverage.
- Fixed home hero text contrast at enlarged browser font sizes with photo shading that follows the copy, and raised the outline of its second action above 3:1.
- Fixed overlapping and wrapping header controls at enlarged browser font sizes by keeping the compact navigation until the full row fits its container, and kept keyboard focus on a visible control when the layout changes.

### Security

- Upgraded `sharp` to 0.35.x to address a high-severity `libvips` vulnerability.

### Documentation

- Added verified third-party attribution and distributed upstream license notices with production assets.
- Added `doc/daily-AUDIT.md` to track prioritized audit findings and resolution status.

### Build and Tooling

- Declared supported Node.js versions (`>=20 <23`) in `package.json`.
- Added `.gitattributes` to enforce LF line endings.
- Updated `.gitignore` with root-anchored rules and additional tool-cache exclusions.
- Added ESLint, Stylelint, Prettier, and the `code-quality-ci` GitHub Actions workflow.
- Added `npm run format:check` to CI to enforce formatting consistency.
- Added `npm run test:build` to CI to detect HTML transform regressions before production builds.

### Testing

- Extended Playwright and axe accessibility tests to cover both light and dark themes.
- Moved the travel-kit loading-state accessibility test to the non-prerendered HTML template.
- Added `tests/build/` coverage for HTML transformations and real-template prerender contracts, including regression detection for failed markup matching.
- Made the tabular-figure regression test independent of Linux font hinting, which rounds digit widths to whole pixels in headless Chromium.
