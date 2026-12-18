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
  {
    id: 9004,
    name: "Test Stove D",
    slug: "test-stove-d",
    category: "Kemping",
    subcategory: "Kuchenki",
    price: 149,
    rating: 4.4,
    reviewsCount: 10,
  },
  {
    id: 9005,
    name: "Test Tent E",
    slug: "test-tent-e",
    category: "Kemping",
    subcategory: "Namioty i tarp",
    price: 899,
    rating: 4.7,
    reviewsCount: 15,
  },
];

const ALL_SUBCATEGORY_COUNT = 17;

test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem(key, new Date().toISOString());
  }, LEGAL_ACCEPTANCE_KEY);
  await page.route("**/data/products.json", (route) => route.fulfill({ json: PRODUCTS }));
});

test("preserves shared catalog filters and sorting after reload", async ({ page }) => {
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

test("shows, changes and clears the active category in the catalog filters", async ({
  page,
}) => {
  const category = page.getByLabel("Wybierz kategorię");
  const subcategory = page.getByLabel("Wybierz podkategorię");
  const titles = page.locator("[data-listing-grid] .product-card .product-card__title");
  const resultCount = page.locator("[data-listing-count]");

  const expectUrlParams = (expected) =>
    expect(page).toHaveURL(
      (url) =>
        url.pathname === "/catalog.html" &&
        Object.entries(expected).every(
          ([name, value]) => url.searchParams.get(name) === value,
        ),
    );
  const subcategoryValues = () =>
    subcategory.locator("option").evaluateAll((options) => options.map((o) => o.value));

  await test.step("Restore the category from a shared URL", async () => {
    await page.goto("/catalog.html?category=Kemping");
    await expect(category).toHaveValue("Kemping");
    await expect(resultCount).toHaveText("2 produktów");
    await expect(titles).toHaveText(["Test Tent E", "Test Stove D"]);
    expect(await subcategoryValues()).toEqual(["", "Kuchenki", "Namioty i tarp"]);
  });

  await test.step("Combine the category with one of its subcategories", async () => {
    await subcategory.selectOption("Kuchenki");
    await expect(titles).toHaveText(["Test Stove D"]);
    await expectUrlParams({ category: "Kemping", subcategory: "Kuchenki" });
  });

  await test.step("Change the category and clear the incompatible subcategory", async () => {
    await category.selectOption("Termika i napoje");
    await expect(subcategory).toHaveValue("");
    expect(await subcategoryValues()).toEqual(["", "Termosy", "Kubki termiczne"]);
    await expect(resultCount).toHaveText("3 produktów");
    await expectUrlParams({ category: "Termika i napoje", subcategory: null });
  });

  await test.step("Clear the category with the Wszystkie option", async () => {
    await category.selectOption("");
    await expect(resultCount).toHaveText("5 produktów");
    await expect(subcategory.locator("option")).toHaveCount(ALL_SUBCATEGORY_COUNT);
    await expectUrlParams({ category: null, subcategory: null });
  });

  await test.step("Fall back to Wszystkie for invalid category values", async () => {
    await page.goto("/catalog.html?category=Nieznana&sort=priceAsc");
    await expect(category).toHaveValue("");
    await expect(resultCount).toHaveText("5 produktów");
    await expectUrlParams({ category: null, sort: "priceAsc" });
  });

  await test.step("Drop a shared subcategory outside the restored category", async () => {
    await page.goto("/catalog.html?category=Kemping&subcategory=Termosy");
    await expect(category).toHaveValue("Kemping");
    await expect(subcategory).toHaveValue("");
    await expect(resultCount).toHaveText("2 produktów");
    await expectUrlParams({ category: "Kemping", subcategory: null });
  });
});

test.describe("empty catalog state", () => {
  const getEmptyState = (page) => page.locator("[data-listing-state]");
  const getResetButton = (page) =>
    getEmptyState(page).getByRole("button", { name: "Wyczyść filtry" });

  test("names the search phrase and resets every filter while keeping the sort order", async ({
    page,
  }) => {
    const form = page.locator("[data-filters-form]");
    const select = (name) => form.locator(`select[name="${name}"]`);
    const searchInput = page.locator("[data-search-input]");
    const emptyState = getEmptyState(page);
    const resetButton = getResetButton(page);
    const titles = page.locator("[data-listing-grid] .product-card__title");
    const resultCount = page.locator("[data-listing-count]");
    // Markup in the phrase must be rendered as plain text.
    const phrase = "<b>namiot</b>";

    await test.step("Name the active search phrase in the empty state", async () => {
      const params = new URLSearchParams({
        q: phrase,
        category: "Kemping",
        subcategory: "Kuchenki",
        price: "0-150",
        rating: "4",
        badges: "Eco",
        sort: "priceAsc",
        limit: "16",
      });
      await page.goto(`/catalog.html?${params}`);
      await expect(resultCount).toHaveText("0 produktów");
      await expect(emptyState).toBeVisible();
      await expect(emptyState).toContainText("Brak wyników");
      await expect(emptyState).toContainText(`„${phrase}”`);
      await expect(emptyState.locator("b")).toHaveCount(0);
      await expect(resetButton).toBeVisible();
      // The result count stays the only live announcement for filter changes.
      await expect(emptyState).not.toHaveAttribute("role");
      await expect(emptyState).not.toHaveAttribute("aria-live");
    });

    await test.step("Restore the full catalog with one keyboard action", async () => {
      await resetButton.focus();
      await page.keyboard.press("Enter");
      await expect(resultCount).toHaveText("5 produktów");
      await expect(titles).toHaveText([
        "Test Mug C",
        "Test Thermos A",
        "Test Stove D",
        "Test Thermos B",
        "Test Tent E",
      ]);
      await expect(emptyState).toBeHidden();
      await expect(
        page.getByRole("heading", { name: "Lista produktów", exact: true }),
      ).toBeFocused();
    });

    await test.step("Clear the URL, the form and the header search input", async () => {
      await expect(page).toHaveURL(
        (url) => url.pathname === "/catalog.html" && url.search === "?sort=priceAsc",
      );
      await expect(searchInput).toHaveValue("");
      for (const name of ["category", "subcategory", "price", "rating"]) {
        await expect(select(name)).toHaveValue("");
      }
      await expect(select("sort")).toHaveValue("priceAsc");
      for (const badge of await form.locator('input[name="badge"]').all()) {
        await expect(badge).not.toBeChecked();
      }
      await expect(select("subcategory").locator("option")).toHaveCount(
        ALL_SUBCATEGORY_COUNT,
      );
    });
  });

  test("offers the reset for filters without a search phrase", async ({ page }) => {
    const emptyState = getEmptyState(page);

    await page.goto("/catalog.html?category=Kemping&price=0-150&rating=4.5");
    await expect(emptyState).toBeVisible();
    await expect(emptyState).toContainText(
      "Zmień filtry lub wpisz inną frazę wyszukiwania.",
    );
    await expect(emptyState).not.toContainText("frazy");

    await getResetButton(page).click();
    await expect(page.locator("[data-listing-count]")).toHaveText("5 produktów");
    await expect(page).toHaveURL(
      (url) => url.pathname === "/catalog.html" && !url.search,
    );
  });

  test("discards a search update still pending when the filters are reset", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/catalog.html?q=nieznany-produkt");
    await expect(getResetButton(page)).toBeVisible();

    // Type a phrase and reset within the same task, so the debounced search
    // is still queued when the reset runs.
    await page.evaluate(() => {
      const input = document.querySelector("[data-search-input]");
      input.value = "Thermos";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector("[data-listing-state] button").click();
    });
    await page.clock.runFor(1_000);

    await expect(page.locator("[data-listing-count]")).toHaveText("5 produktów");
    await expect(page.locator("[data-search-input]")).toHaveValue("");
    await expect(page).toHaveURL(
      (url) => url.pathname === "/catalog.html" && !url.search,
    );
  });
});
