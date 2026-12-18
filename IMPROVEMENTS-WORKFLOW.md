# Outland Gear — Workflow Improvements

**Analysis date:** 2026-12-05  
**Project type:** Static multi-page e-commerce demo using HTML, CSS, vanilla JavaScript, and local JSON, with a Node.js build for Netlify  
**Analysis mode:** Evidence-based workflow improvement review  
**Focus:** Project-wide workflow

## Improvement overview

The repository uses a tracked npm lockfile, a local preview of the production output, and separate GitHub Actions workflows for code quality and browser QA. Netlify is configured to publish the ignored `dist/` directory. The main opportunities are to reduce the side effects of preview builds, make existing checks easier to select, and narrow routine image and test maintenance.

## Proposed improvements

### IMP-WORKFLOW-01 — Build previews into `dist/` only

- **Status:** COMPLETED — implemented and verified.
- **Result:** Local preview and Playwright server startup use the shared build pipeline to generate the complete site in `dist/` while preserving the tracked root SEO files.
- **Verification:** On Windows with Node.js 22, both preview startups preserved the root SEO file hashes and modification times, and the focused Playwright catalog spec passed. All 146 `dist/` files matched production by relative path and SHA-256, and controlled timestamps confirmed that `build` and `build:seo` refresh both SEO locations. All 49 build tests and the syntax, ESLint, Prettier, and Git diff checks passed.
- **Impact:** High
- **Effort:** Medium

### IMP-WORKFLOW-02 — Document which checks to run for each type of change

- **Status:** COMPLETED — implemented and verified.
- **Result:** Documented check selection, focused and full browser QA, preview reuse, and the limits of the simulated contact submission in both README languages.
- **Verification:** Matched both guides against the npm scripts, Playwright configuration, and CI workflows. Playwright `--list` discovered one test in the intended spec without executing it. The focused Prettier and Git diff checks passed.
- **Impact:** Medium
- **Effort:** Small

### IMP-WORKFLOW-03 — Regenerate variants for one edited source image

- **Status:** COMPLETED — implemented and verified.
- **Result:** Added `npm run build:image` to regenerate the original-format, WebP, and AVIF variants of one existing JPG or PNG after validating the source and all three output paths.
- **Verification:** An isolated Windows copy confirmed JPG and PNG regeneration, identical paths, SHA-256 hashes, and modification times for the other 51 variants, and rejection of invalid requests including directory link escapes. Both full commands recreated all 54 valid variants, and the focused Node.js syntax, ESLint, Prettier, and Git diff checks passed. Windows denied file symlink creation, and local Ubuntu lacked Node.js on its PATH.
- **Impact:** Medium
- **Effort:** Medium

### IMP-WORKFLOW-04 — Discover build tests by location

- **Status:** COMPLETED — implemented and verified.
- **Result:** `test:build` now runs every `.test.mjs` file under `tests/build/` through the native Node.js test runner, with deterministic ordering and exit status propagation, so new build tests need no package-script edit.
- **Verification:** Windows checks at implementation and a temporary GitHub Actions job on `ubuntu-latest` (Ubuntu 26.04.1, Node.js 20.20.2, `npm ci`) confirmed that a temporary third test was discovered alongside both existing files (50/50 passed), and that its failure returned exit status 1. Decoy files in `tests/a11y/` and a `.spec.js` file in `tests/build/` were not run, and the baseline suite passed 49/49 after the probes were removed. The temporary branch and workflow were deleted afterwards.
- **Impact:** Low
- **Effort:** Small

## Selection summary

Four proposals met the evidence and scope criteria. Each is scoped for a focused implementation session and can be verified independently using the current toolchain. Sharing production output across the two CI workflows would couple independently reported checks, and the savings have yet to be established.

## Analysis limitations

The findings are based on local repository inspection. Build output, browser execution, GitHub Actions results, and live Netlify behavior were not verified during this review.
