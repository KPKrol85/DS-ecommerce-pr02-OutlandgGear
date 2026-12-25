const { test, expect } = require("@playwright/test");
const TRAVEL_KITS = require("../../data/travel-kits.json");

const META_SELECTOR = "[data-kit-meta]";

// The build and js/modules/travel-kits.js each write the kit's meta tags, so a
// change to only one of them would restyle the tags once the page refreshes.
test.describe("travel-kit meta chips", () => {
  for (const { slug, meta } of TRAVEL_KITS) {
    test(`${slug} has the same chips in the served and client-rendered page`, async ({
      browser,
      page,
    }) => {
      const staticContext = await browser.newContext({ javaScriptEnabled: false });
      const staticPage = await staticContext.newPage();
      await staticPage.goto(`/komplety/${slug}/`);
      const servedMeta = staticPage.locator(META_SELECTOR);
      await expect(servedMeta.locator(".ui-chip.ui-chip--tinted")).toHaveText(meta);
      const servedMarkup = await servedMeta.innerHTML();
      await staticContext.close();

      await page.goto(`/travel-kits.html?slug=${slug}`);
      await expect(page.locator("[data-kit-root]")).not.toHaveAttribute(
        "data-prerendered",
      );
      const clientMeta = page.locator(META_SELECTOR);
      await expect(clientMeta.locator(".ui-chip.ui-chip--tinted")).toHaveText(meta);
      expect(await clientMeta.innerHTML()).toBe(servedMarkup);
    });
  }
});
