const { test, expect } = require("@playwright/test");

const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";

// Both fixture order and popularity put Thermos B before Thermos A.
const PRODUCTS = [
  {
    id: 9002,
    name: "Test Thermos B",
    slug: "test-thermos-b",
    category: "Termika i napoje",
    subcategory: "Termosy",
    price: 199,
    rating: 4.8,
    reviewsCount: 40,
  },
  {
    id: 9003,
    name: "Test Mug C",
    slug: "test-mug-c",
    category: "Termika i napoje",
    subcategory: "Kubki termiczne",
    price: 49,
    rating: 4.6,
    reviewsCount: 30,
  },
  {
    id: 9001,
    name: "Test Thermos A",
    slug: "test-thermos-a",
    category: "Termika i napoje",
    subcategory: "Termosy",
    price: 99,
    rating: 4.5,
    reviewsCount: 20,
  },
];

test("preserves shared catalog filters and sorting after reload", async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem(key, new Date().toISOString());
  }, LEGAL_ACCEPTANCE_KEY);
  await page.route("**/data/products.json", (route) => route.fulfill({ json: PRODUCTS }));

  const form = page.locator("[data-filters-form]");
  const subcategory = form.locator('select[name="subcategory"]');
  const sort = form.locator('select[name="sort"]');
  const cards = page.locator("[data-listing-grid] .product-card");
  const titles = cards.locator(".product-card__title");
  const resultCount = page.locator("[data-listing-count]");

  const expectCatalogState = async (sortValue, expectedTitles) => {
    await expect(subcategory).toHaveValue("Termosy");
    await expect(sort).toHaveValue(sortValue);
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/catalog.html" &&
        url.searchParams.get("subcategory") === "Termosy" &&
        url.searchParams.get("sort") === sortValue,
    );
    await expect(cards).toHaveCount(2);
    await expect(titles.filter({ visible: true })).toHaveText(expectedTitles);
    await expect(titles.filter({ hasText: "Test Mug C" })).toHaveCount(0);
    await expect(resultCount).toBeVisible();
    await expect(resultCount).toHaveText("2 produktów");
  };

  await test.step("Restore the shared filter and ascending sort", async () => {
    await page.goto("/catalog.html?subcategory=Termosy&sort=priceAsc");
    await expectCatalogState("priceAsc", ["Test Thermos A", "Test Thermos B"]);
  });

  await test.step("Synchronize descending sort with the URL and listing", async () => {
    await sort.selectOption("priceDesc");
    await expectCatalogState("priceDesc", ["Test Thermos B", "Test Thermos A"]);
  });

  await test.step("Restore the updated state after reload", async () => {
    await page.reload();
    await expectCatalogState("priceDesc", ["Test Thermos B", "Test Thermos A"]);
  });
});
