const { test, expect } = require("@playwright/test");

// 2 × 139 + 1 × 319 = 597 PLN, below the free-delivery threshold, so the delivery
// row shows an amount as well.
const CART = {
  version: 1,
  items: [
    { id: 105, qty: 2 },
    { id: 102, qty: 1 },
  ],
};

// Data consumers with their size in pixels at the default 16px root font size.
const DATA_ROLES = {
  "/": {
    ".product-card__price": 16,
    ".product-card__price--old": 14,
    ".travel-kit-card__eyebrow .subtle": 14,
    ".travel-kit-card__list li": 14,
  },
  "/catalog.html": {
    ".product-card__price": 16,
    ".product-card__price--old": 14,
  },
  "/produkt/outland-thermal-core-075l/": {
    "[data-product-price]": 28,
    "[data-product-old-price]": 14,
    "[data-product-specs] td": 14,
    "[data-related-grid] .product-card__price": 16,
  },
  "/komplety/weekend-w-gorach/": {
    ".kit-product-card__price": 16,
    "[data-kit-duration]": 14,
  },
  "/cart.html": {
    ".cart-item__price": 18,
    ".cart-summary__row:first-child span:last-child": 16,
    ".cart-summary__row--total span:last-child": 18,
  },
  "/checkout.html": {
    ".order-summary__item-price": 16,
    '[data-checkout-total="delivery"]': 16,
    '[data-checkout-total="total"]': 18,
  },
};

const openPage = async (page, path) => {
  await page.addInitScript((cart) => {
    window.localStorage.setItem("outlandGearLegalAcceptedAt", new Date().toISOString());
    window.localStorage.setItem("outlandGearCart", JSON.stringify(cart));
  }, CART);
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};

// The probe inherits the font of the measured element. Proportional Inter draws "1"
// much narrower than "0", so the difference shows whether the figures are tabular.
// Headless Chromium on Linux applies full hinting, which rounds every digit to a whole
// pixel and can leave equal tabular digits 1px apart. geometricPrecision turns hinting
// off for the probe, so it measures the advances defined by the font.
const readFigures = (locator) =>
  locator.evaluate((element) => {
    const { fontFamily, fontSize, fontVariantNumeric } = getComputedStyle(element);
    const probe = document.createElement("span");
    probe.style.cssText =
      "position: absolute; white-space: nowrap; text-rendering: geometricPrecision;";
    element.append(probe);
    const [ones, zeros] = ["1111111111", "0000000000"].map((digits) => {
      probe.textContent = digits;
      return probe.getBoundingClientRect().width;
    });
    probe.remove();
    return {
      family: fontFamily.split(",")[0],
      numeric: fontVariantNumeric,
      size: Number.parseFloat(fontSize),
      digitGap: Math.abs(ones - zeros),
    };
  });

for (const [path, roles] of Object.entries(DATA_ROLES)) {
  test(`prices and technical values share tabular Inter figures on ${path}`, async ({
    page,
  }) => {
    await openPage(page, path);

    for (const [selector, size] of Object.entries(roles)) {
      const value = page.locator(selector).first();
      await expect(value, selector).toBeVisible();

      const figures = await readFigures(value);
      expect.soft(figures.family, `${selector} font`).toBe("Inter");
      expect.soft(figures.numeric, `${selector} figures`).toBe("tabular-nums");
      expect.soft(figures.digitGap, `${selector} digit widths`).toBeLessThan(0.1);
      expect.soft(figures.size, `${selector} size`).toBe(size);
    }

    expect(
      await page.evaluate(() =>
        [...document.fonts].some(
          ({ family, status }) => family === "Inter" && status === "loaded",
        ),
      ),
      "Inter is loaded",
    ).toBe(true);

    // The style stays limited to data: running text and titles keep default figures.
    for (const selector of ["body", "main h1"]) {
      await expect(page.locator(selector).first()).toHaveCSS(
        "font-variant-numeric",
        "normal",
      );
    }
  });
}

test("a long promotional price pair wraps inside a narrow product card", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await openPage(page, "/");

  // Client-rendered cards have no space between the two prices.
  const price = page.locator(".product-card__price").first();
  const result = await price.evaluate((element) => {
    const oldPrice = element.querySelector(".product-card__price--old");
    element.replaceChildren("12\u00a0162,99\u00a0zł", oldPrice);
    oldPrice.textContent = "12\u00a0999,99\u00a0zł";
    return {
      overflow: element.scrollWidth - element.clientWidth,
      decoration: getComputedStyle(oldPrice).textDecorationLine,
    };
  });

  expect(result).toEqual({ overflow: 0, decoration: "line-through" });
});
