const { test, expect } = require("@playwright/test");

const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";

// Sorted by name, so the assertion does not depend on the popularity order.
const DAILY_CARRY_PRODUCTS = [
  "Outland Charge Duo 10K",
  "Outland Sidekick Organizer",
  "Outland Travel Mug 500",
  "Outland Urban Trail 28L",
];

// Runs against the real catalog data: the kit's search phrase only works while
// the product copy keeps matching it.
const expectDailyCarryResults = async (page) => {
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/catalog.html" &&
      url.searchParams.get("q")?.toLowerCase() === "edc",
  );
  await expect(page.locator("[data-listing-count]")).toHaveText("4 produktów");
  const titles = page.locator("[data-listing-grid] .product-card__title");
  await expect(titles).toHaveCount(DAILY_CARRY_PRODUCTS.length);
  expect((await titles.allTextContents()).sort()).toEqual(DAILY_CARRY_PRODUCTS);
};

test.describe("daily carry catalog search", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((key) => {
      window.localStorage.setItem(key, new Date().toISOString());
    }, LEGAL_ACCEPTANCE_KEY);
  });

  // The build and js/modules/travel-kits.js each write the CTA link, so both the
  // prerendered route and the client-rendered page are activated.
  for (const [variant, path] of [
    ["prerendered", "/komplety/daily-carry/"],
    ["client-rendered", "/travel-kits.html?slug=daily-carry"],
  ]) {
    test(`lists the kit products from the ${variant} call to action`, async ({
      page,
    }) => {
      await page.goto(path);
      const root = page.locator("[data-kit-root]");
      if (variant === "client-rendered") {
        await expect(root).not.toHaveAttribute("data-prerendered");
      } else {
        await expect(root).toHaveAttribute("data-prerendered", "true");
      }
      await page.getByRole("link", { name: "Przeglądaj daily carry" }).click();
      await expectDailyCarryResults(page);
    });
  }

  for (const phrase of ["edc", "EDC"]) {
    test(`lists the kit products after searching for "${phrase}"`, async ({ page }) => {
      await page.goto("/index.html");
      const input = page.locator("[data-search-input]");
      await input.fill(phrase);
      await input.press("Enter");
      await expectDailyCarryResults(page);
    });
  }
});
