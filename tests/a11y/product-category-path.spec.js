const { test, expect } = require("@playwright/test");
const CATALOG = require("../../data/products.json");

const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";
const CATALOG_PAGE_SIZE = 8;

const SUMMIT = {
  slug: "outland-summit-2p",
  name: "Outland Summit 2P",
  category: "Kemping",
  href: "catalog.html?category=Kemping",
};
const RIDGE = {
  slug: "outland-ridge-45l",
  name: "Outland Ridge 45L",
  category: "Plecaki i torby",
  href: "catalog.html?category=Plecaki%20i%20torby",
};

const RENDERING_PATHS = [
  { name: "prerendered", url: (slug) => `/produkt/${slug}/`, prerendered: true },
  {
    name: "client-rendered",
    url: (slug) => `/product.html?slug=${slug}`,
    prerendered: false,
  },
];

const getBreadcrumbs = (page) =>
  page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("listitem");

const expectCategoryNavigation = async (page, { name, category, href }) => {
  const breadcrumbs = page.getByRole("navigation", { name: "Breadcrumb" });

  await expect(getBreadcrumbs(page)).toHaveText([
    "Strona główna",
    "Katalog",
    category,
    name,
  ]);
  await expect(
    breadcrumbs.getByRole("link", { name: category, exact: true }),
  ).toHaveAttribute("href", href);
  await expect(breadcrumbs.locator('[aria-current="page"]')).toHaveText(name);
  await expect(page.getByRole("link", { name: "Zobacz więcej" })).toHaveAttribute(
    "href",
    href,
  );
};

// The catalog rewrites its query with URLSearchParams, so compare decoded values.
const expectFilteredCatalog = async (page, category, { hasScript = true } = {}) => {
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/catalog.html" && url.searchParams.get("category") === category,
  );
  if (!hasScript) return;
  await expect(page.locator('[data-filters-form] select[name="category"]')).toHaveValue(
    category,
  );
  await expect(page.locator("[data-listing-grid] .product-card")).toHaveCount(
    Math.min(
      CATALOG.filter((product) => product.category === category).length,
      CATALOG_PAGE_SIZE,
    ),
  );
};

// Related cards are rendered after the category navigation, so their presence
// shows the client-side render has finished.
const waitForProductRender = (page) =>
  expect(page.locator("[data-related-grid] .product-card").first()).toBeVisible();

test.describe("product category return path", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((key) => {
      window.localStorage.setItem(key, new Date().toISOString());
    }, LEGAL_ACCEPTANCE_KEY);
  });

  for (const renderingPath of RENDERING_PATHS) {
    test(`${renderingPath.name} page links the breadcrumb and related products to the category`, async ({
      page,
    }) => {
      await page.goto(renderingPath.url(SUMMIT.slug));
      await waitForProductRender(page);

      if (renderingPath.prerendered) {
        await expect(page.locator("[data-product-root]")).toHaveAttribute(
          "data-prerendered",
          "true",
        );
      } else {
        await expect(page.locator("[data-product-root]")).not.toHaveAttribute(
          "data-prerendered",
        );
      }
      await expectCategoryNavigation(page, SUMMIT);

      await getBreadcrumbs(page)
        .getByRole("link", { name: SUMMIT.category, exact: true })
        .click();
      await expectFilteredCatalog(page, SUMMIT.category);
    });

    test(`${renderingPath.name} page encodes multi-word categories like the header`, async ({
      page,
    }) => {
      await page.goto(renderingPath.url(RIDGE.slug));
      await waitForProductRender(page);

      await expectCategoryNavigation(page, RIDGE);
      await expect(
        page.locator("header .site-nav__link", { hasText: RIDGE.category }),
      ).toHaveAttribute("href", RIDGE.href);

      await page.getByRole("link", { name: "Zobacz więcej" }).click();
      await expectFilteredCatalog(page, RIDGE.category);
    });
  }

  test("client-rendered page renders category data as text", async ({ page }) => {
    const category = 'Namioty & <img src="x" onerror="window.__categoryInjected = true">';
    const name = "Test <b>Tent</b>";
    const product = {
      name,
      slug: "test-markup-tent",
      category,
      subcategory: "Namioty i tarp",
      price: 499,
      images: ["assets/svg/product-placeholder-01.svg"],
    };
    await page.route("**/data/products.json*", (route) =>
      route.fulfill({
        json: [
          { ...product, id: 9101 },
          { ...product, id: 9102, slug: "test-markup-tarp", name: "Test Tarp" },
        ],
      }),
    );

    await page.goto(`/product.html?slug=${product.slug}`);
    await waitForProductRender(page);

    await expectCategoryNavigation(page, {
      name,
      category,
      href: `catalog.html?category=${encodeURIComponent(category)}`,
    });
    await expect(page.locator(".breadcrumbs img, .breadcrumbs b")).toHaveCount(0);
    expect(await page.evaluate(() => window.__categoryInjected)).toBeUndefined();
  });

  test("prerendered page keeps the category path when the data refresh fails", async ({
    page,
  }) => {
    await page.route("**/data/products.json*", (route) => route.abort());

    await page.goto(`/produkt/${SUMMIT.slug}/`);

    await expect(page.locator("[data-product-state]")).toContainText(
      "Nie udało się odświeżyć danych",
    );
    await expectCategoryNavigation(page, SUMMIT);
  });
});

test.describe("product category return path without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("prerendered page links the category from the served HTML", async ({ page }) => {
    await page.goto(`/produkt/${SUMMIT.slug}/`);

    await expectCategoryNavigation(page, SUMMIT);

    await getBreadcrumbs(page)
      .getByRole("link", { name: SUMMIT.category, exact: true })
      .click();
    await expectFilteredCatalog(page, SUMMIT.category, { hasScript: false });
  });
});
