# Outland Gear — Workflow Improvements

**Analysis date:** 2026-12-05  
**Project type:** Static multi-page e-commerce demo using HTML, CSS, vanilla JavaScript, and local JSON, with a Node.js build for Netlify  
**Analysis mode:** Evidence-based workflow improvement review  
**Focus:** Project-wide workflow

## Improvement overview

The repository uses a tracked npm lockfile, a local preview of the production output, and separate GitHub Actions workflows for code quality and browser QA. Netlify is configured to publish the ignored `dist/` directory. The main opportunities are to reduce the side effects of preview builds, make existing checks easier to select, and narrow routine image and test maintenance.

## Proposed improvements

### IMP-WORKFLOW-01 — Build previews into `dist/` only

- **Affected workflow:** Local production preview and Playwright server startup.
- **Evidence:** `package.json:36-38`, `playwright.config.js:21-27`, `scripts/build-dist.mjs:744-761`, `scripts/build-dist.mjs:809-818`, `netlify.toml:1-3`, `docs/archive/audits/AUDIT-2026-08-01.md:66-69`.
- **Current workflow:** `build:preview` and Playwright's server startup both invoke the full build. It generates `robots.txt` and `sitemap.xml` in the repository root and in `dist/`. Git tracks the root copies. The archived audit skipped a full build because it could rewrite those files.
- **Proposed improvement:** Give preview startup a build mode that writes the complete site to `dist/` only, and use that path when Playwright starts its own server.
- **Expected practical value:** Maintainers can preview or test HTML, data, and route changes in their working copy without refreshing tracked SEO snapshots as a side effect.
- **Implementation scope:** Limit the change to the existing build and preview entry points, Playwright startup, and the corresponding README instructions. Keep the standard production build and explicit `build:seo` command responsible for refreshing both copies.
- **Acceptance criteria:** In an isolated checkout, the local preview and Playwright startup leave the contents and modification times of both tracked SEO files unchanged. Their `dist/` output matches the standard build for the same inputs, including the generated SEO files. The standard build and `build:seo` still refresh both locations.
- **Impact:** High
- **Effort:** Medium

### IMP-WORKFLOW-02 — Document which checks to run for each type of change

- **Affected workflow:** Local verification before relying on broader CI coverage.
- **Evidence:** `README.md:125-131`, `README.md:312-318`, `package.json:38-47`, `.github/workflows/code-quality-ci.yml:27-40`, `playwright.config.js:21-27`, `tests/a11y/contact-submission-recovery.spec.js:26-36`.
- **Current workflow:** Both README sections show `qa:a11y` as the verification command. Code Quality CI runs lint, formatting, and build tests separately. The browser suite includes interaction regressions such as contact retry and can reuse a preview already listening on port 4173.
- **Proposed improvement:** Add a short guide to both language versions of the README that maps source changes to the existing checks and shows how to select a single browser spec.
- **Expected practical value:** A maintainer can choose a CSS, JavaScript, template, or browser check without reconstructing the workflow from CI files or defaulting to the full browser suite.
- **Implementation scope:** Update the existing testing sections. Use the existing commands and explain when the browser run reuses a preview and when a fresh preview is needed.
- **Acceptance criteria:** Both versions give equivalent guidance for lint, formatting, build tests, and browser QA. The focused browser example selects exactly the documented spec. The guide identifies `qa:a11y` as the full configured browser suite and distinguishes its mocked contact test from verification of Netlify form processing.
- **Impact:** Medium
- **Effort:** Small

### IMP-WORKFLOW-03 — Regenerate variants for one edited source image

- **Affected workflow:** Local image preparation before preview or production builds.
- **Evidence:** `README.md:116-123`, `package.json:27-42`, `scripts/optimize-images.mjs:10-15`, `scripts/optimize-images.mjs:104-173`, `scripts/build-dist.mjs:79-89`, `scripts/build-dist.mjs:751-761`, `.gitignore:81-89`.
- **Current workflow:** The documented `build:images` command clears the entire generated image directory and processes the source tree. Git tracks 18 source images and 54 optimized files. The site build copies the prepared variants and excludes `assets/img-src/`.
- **Proposed improvement:** Add an explicit mode to the existing image optimizer for regenerating the variants of one edited source image.
- **Expected practical value:** Replacing one product or hero image requires encoding and reviewing only the affected variants.
- **Implementation scope:** Limit the mode to in-place replacements of an existing JPG or PNG under `assets/img-src/`, using the current output paths and sharp settings. Use the documented full refresh for renames, additions, removals, and codec changes.
- **Acceptance criteria:** For one edited source, the scoped mode refreshes its JPG or PNG, WebP, and AVIF outputs and leaves unrelated files untouched. An invalid source path or a request combining scoped regeneration with `--clean` fails before writing. The full command still recreates the tracked variant tree for the site build to copy.
- **Impact:** Medium
- **Effort:** Medium

### IMP-WORKFLOW-04 — Discover build tests by location

- **Affected workflow:** Registration of Node.js build tests for local runs and Code Quality CI.
- **Evidence:** `package.json:38-39`, `.github/workflows/code-quality-ci.yml:36-40`, `tests/build/html-transforms.test.mjs:1-15`, `tests/build/template-contract.test.mjs:15-37`.
- **Current workflow:** `test:build` explicitly lists the two Node.js test files in `tests/build/`. Code Quality CI invokes that same command. A new test file requires a separate edit to the package script to be included in both places.
- **Proposed improvement:** Have the existing Node.js runner discover build test files by their location and `.test.mjs` naming convention.
- **Expected practical value:** A new build spec follows the same local and CI entry point as the existing files as soon as it is placed in `tests/build/`.
- **Implementation scope:** Change test selection in `test:build`. Keep `tests/build/` as the boundary and `qa:a11y` as the browser entry point.
- **Acceptance criteria:** On Windows and the configured Ubuntu runner, `test:build` runs both existing files and discovers a temporary third build test without a package-script edit. A failure in that file produces a nonzero exit status. Browser specs are outside the discovered set.
- **Impact:** Low
- **Effort:** Small

## Selection summary

Four proposals met the evidence and scope criteria. Each is scoped for a focused implementation session and can be verified independently using the current toolchain. Sharing production output across the two CI workflows would couple independently reported checks, and the savings have yet to be established.

## Analysis limitations

The findings are based on local repository inspection. Build output, browser execution, GitHub Actions results, and live Netlify behavior were not verified during this review.
