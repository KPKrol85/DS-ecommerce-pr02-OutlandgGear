const { test, expect } = require("@playwright/test");

const THEMES = ["light", "dark"];
const TO_LAST_SECTION = '.legal-toc__link[href="#kontakt"]';
const TO_CONTENTS = '#kontakt a[href="#spis-tresci"]';

// Header shrinking nudges the page by a few pixels after a jump, so positions this close
// to either end of the scroll do not count as animation.
const EDGE_TOLERANCE = 100;

// Counts the positions the document passes through between the start and the destination
// of an in-page link: none for an instant jump, many for an animated scroll. The native
// click() keeps Playwright's own scroll-into-view out of the measurement.
const countIntermediatePositions = (page, selector) =>
  page.locator(selector).evaluate(
    (link, tolerance) =>
      new Promise((resolve) => {
        const start = window.scrollY;
        const positions = [];
        const record = () => positions.push(window.scrollY);

        document.addEventListener("scroll", record);
        document.addEventListener(
          "scrollend",
          () => {
            const end = window.scrollY;
            document.removeEventListener("scroll", record);
            resolve(
              positions.filter(
                (y) => Math.min(Math.abs(y - start), Math.abs(y - end)) > tolerance,
              ).length,
            );
          },
          { once: true },
        );
        link.click();
      }),
    EDGE_TOLERANCE,
  );

for (const theme of THEMES) {
  test(`document scrolling follows the motion preference (${theme} theme)`, async ({
    page,
  }) => {
    const root = page.locator("html");

    await page.addInitScript((themeName) => {
      window.localStorage.setItem("outlandgear-theme", themeName);
      window.localStorage.setItem("outlandGearLegalAcceptedAt", new Date().toISOString());
    }, theme);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/cookies.html");
    await expect(root).toHaveAttribute("data-theme", theme);

    // The page is loaded once, so later steps also cover runtime preference changes.
    await test.step("Jump without animation under reduce", async () => {
      await expect(root).toHaveCSS("scroll-behavior", "auto");
      expect(await countIntermediatePositions(page, TO_LAST_SECTION)).toBe(0);
      await expect(page.locator("#kontakt")).toBeInViewport();
    });

    await test.step("Animate after switching to no-preference", async () => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect(root).toHaveCSS("scroll-behavior", "smooth");
      expect(await countIntermediatePositions(page, TO_CONTENTS)).toBeGreaterThan(0);
      await expect(page.locator("#spis-tresci")).toBeInViewport();
    });

    await test.step("Jump again after switching back to reduce", async () => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(root).toHaveCSS("scroll-behavior", "auto");
      expect(await countIntermediatePositions(page, TO_LAST_SECTION)).toBe(0);
      await expect(page.locator("#kontakt")).toBeInViewport();
    });
  });
}
