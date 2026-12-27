const { test, expect } = require("@playwright/test");

const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";
const PRODUCTS_URL = "**/data/products.json";

// Ten products make exactly two pages of eight. Higher ids have fewer reviews,
// so the default popularity sort keeps the fixture order.
const PRODUCTS = Array.from({ length: 10 }, (_, index) => ({
  id: 9001 + index,
  name: `Test Product ${index + 1}`,
  slug: `test-product-${index + 1}`,
  category: index < 9 ? "Kemping" : "Termika i napoje",
  subcategory: index < 9 ? "Kuchenki" : "Termosy",
  price: 100,
  rating: 4.5,
  reviewsCount: 100 - index,
}));

const getButton = (page) => page.locator("[data-load-more]");
const getCards = (page) => page.locator("[data-listing-grid] .product-card");

// toBeHidden covers rendering; the focus attempt covers keyboard reachability.
const expectUnavailable = async (page) => {
  const button = getButton(page);
  await expect(button).toBeHidden();
  await button.evaluate((element) => element.focus());
  await expect(button).not.toBeFocused();
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem(key, new Date().toISOString());
  }, LEGAL_ACCEPTANCE_KEY);
  await page.route(PRODUCTS_URL, (route) => route.fulfill({ json: PRODUCTS }));
});

test("stays unavailable until the catalog data arrives", async ({ page }) => {
  let releaseProducts;
  const gate = new Promise((resolve) => {
    releaseProducts = resolve;
  });
  await page.route(PRODUCTS_URL, async (route) => {
    await gate;
    await route.fulfill({ json: PRODUCTS });
  });

  await page.goto("/catalog.html", { waitUntil: "domcontentloaded" });
  await expectUnavailable(page);

  releaseProducts();
  await expect(getCards(page)).toHaveCount(8);
  await expect(getButton(page)).toBeVisible();
});

test("hides after the last page and keeps keyboard focus in the listing", async ({
  page,
}) => {
  const button = getButton(page);

  await page.goto("/catalog.html");
  await expect(getCards(page)).toHaveCount(8);
  await button.focus();
  await page.keyboard.press("Enter");

  await expect(getCards(page)).toHaveCount(10);
  await expectUnavailable(page);
  await expect(getCards(page).nth(8).getByRole("link", { name: "Zobacz" })).toBeFocused();
});

test("follows the result count across filter changes", async ({ page }) => {
  const category = page.getByLabel("Wybierz kategorię");

  await page.goto("/catalog.html");
  await expect(getButton(page)).toBeVisible();

  await test.step("Hide for a single page of results", async () => {
    await category.selectOption("Termika i napoje");
    await expect(getCards(page)).toHaveCount(1);
    await expectUnavailable(page);
  });

  await test.step("Restore when the filter allows more results", async () => {
    await category.selectOption("Kemping");
    await expect(getCards(page)).toHaveCount(8);
    await expect(getButton(page)).toBeVisible();
    await expect(getButton(page)).toHaveAttribute("aria-hidden", "false");
  });

  await test.step("Hide for empty results", async () => {
    await page.goto("/catalog.html?q=nieznany-produkt");
    await expect(page.locator("[data-listing-state]")).toBeVisible();
    await expectUnavailable(page);
  });

  await test.step("Restore after resetting the filters", async () => {
    await page.getByRole("button", { name: "Wyczyść filtry" }).click();
    await expect(getCards(page)).toHaveCount(8);
    await expect(getButton(page)).toBeVisible();
  });
});

test("stays unavailable after a data failure and returns after a retry", async ({
  page,
}) => {
  let shouldFail = true;
  await page.route(PRODUCTS_URL, (route) =>
    shouldFail ? route.fulfill({ status: 500 }) : route.fulfill({ json: PRODUCTS }),
  );

  await page.goto("/catalog.html");
  const retry = page.getByRole("button", { name: "Spróbuj ponownie" });
  await expect(retry).toBeVisible();
  await expectUnavailable(page);

  shouldFail = false;
  await retry.click();
  await expect(getCards(page)).toHaveCount(8);
  await expect(getButton(page)).toBeVisible();
});
