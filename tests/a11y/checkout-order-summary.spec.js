const { test, expect } = require("@playwright/test");

const CART_KEY = "outlandGearCart";
const CART_VERSION = 1;
const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";

// 2 × 139 + 1 × 319 = 597 PLN, below the 600 PLN free-delivery threshold, so
// the delivery fee is part of the compared totals.
const CART_ITEMS = [
  { id: 105, qty: 2, name: "Outland Thermal Core 0.75L" },
  { id: 102, qty: 1, name: "Outland Urban Trail 28L" },
];
const FILLED_CART = {
  version: CART_VERSION,
  items: CART_ITEMS.map(({ id, qty }) => ({ id, qty })),
};

const readStoredCart = (page) =>
  page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, CART_KEY);

// The cart is written after a first load and applied by a reload rather than
// from an init script, which would re-seed it on every later navigation and
// hide the cart clearing that submission performs.
const openWithCart = async (page, path, cart) => {
  await page.goto(path);
  await page.evaluate(
    ({ key, value }) => {
      window.localStorage.setItem(key, JSON.stringify(value));
    },
    { key: CART_KEY, value: cart },
  );
  await page.reload();
};

const fillValidCheckoutForm = async (page) => {
  const form = page.locator("[data-checkout-form]");
  await form.locator("#firstName").fill("Anna");
  await form.locator("#email").fill("anna@example.test");
  await form.locator("#phone").fill("600700800");
  await form.locator("#address").fill("ul. Leśna 1");
  await form.locator("#city").fill("Kraków");
  await form.locator("#zip").fill("30-001");
  await form.locator("#delivery").selectOption("courier");
  await form.locator('input[name="terms"]').check();
};

const submitButton = (page) => page.locator('[data-checkout-form] button[type="submit"]');

const readCartPageTotals = (page) =>
  page.locator(".cart-summary__row span:last-child").allTextContents();

const readCheckoutTotals = (page) =>
  page
    .locator("[data-checkout-total]")
    .evaluateAll((nodes) => nodes.map((node) => node.textContent));

test.describe("checkout order summary", () => {
  test.beforeEach(async ({ page }) => {
    // Suppresses the legal modal's auto-open so it cannot cover the form.
    await page.addInitScript((key) => {
      window.localStorage.setItem(key, new Date().toISOString());
    }, LEGAL_ACCEPTANCE_KEY);
  });

  test("lists the cart contents with totals identical to the cart page and submits the order", async ({
    page,
  }) => {
    await openWithCart(page, "/cart.html", FILLED_CART);
    await expect(page.locator("[data-cart-item]")).toHaveCount(CART_ITEMS.length);
    const cartTotals = await readCartPageTotals(page);
    expect(cartTotals).toHaveLength(3);

    await page.goto("/checkout.html");

    const summary = page.locator("[data-checkout-summary]");
    const items = summary.locator("[data-checkout-item]");
    await expect(summary).toBeVisible();
    await expect(
      summary.getByRole("heading", { name: "Twoje zamówienie" }),
    ).toBeVisible();
    await expect(items).toHaveCount(CART_ITEMS.length);

    for (const [index, item] of CART_ITEMS.entries()) {
      const row = items.nth(index);
      await expect(row).toHaveAttribute("data-checkout-item", String(item.id));
      await expect(row.locator(".order-summary__item-name")).toHaveText(item.name);
      await expect(row.locator(".order-summary__item-qty")).toHaveText(
        `Ilość: ${item.qty}`,
      );
    }

    expect(await readCheckoutTotals(page)).toEqual(cartTotals);

    await fillValidCheckoutForm(page);
    await submitButton(page).click();

    await expect(page).toHaveURL(/\/checkout-confirmation\.html$/);
    expect(await readStoredCart(page)).toBeNull();
  });

  test("shows an empty state and blocks submission when the cart is empty", async ({
    page,
  }) => {
    await page.goto("/checkout.html");

    const summary = page.locator("[data-checkout-summary]");
    const emptyState = summary.locator(".ui-state--empty");
    await expect(emptyState).toBeVisible();
    await expect(emptyState).toContainText("Koszyk jest pusty");
    await expect(
      emptyState.getByRole("link", { name: "Przejdź do katalogu" }),
    ).toHaveAttribute("href", "catalog.html");
    await expect(summary.locator("[data-checkout-item]")).toHaveCount(0);

    await fillValidCheckoutForm(page);
    await submitButton(page).click();

    const status = page.locator("[data-checkout-status]");
    await expect(status).toBeVisible();
    await expect(status).toHaveClass(/ui-state--error/);
    await expect(status).toHaveAttribute("role", "alert");
    await expect(status).toContainText("Koszyk jest pusty");
    await expect(page).toHaveURL(/\/checkout\.html$/);
    await expect(submitButton(page)).toBeEnabled();
  });

  test("keeps invalid-field handling and focus unchanged with a filled cart", async ({
    page,
  }) => {
    await openWithCart(page, "/checkout.html", FILLED_CART);
    await expect(page.locator("[data-checkout-item]")).toHaveCount(CART_ITEMS.length);

    await submitButton(page).click();

    const status = page.locator("[data-checkout-status]");
    await expect(status).toHaveClass(/ui-state--error/);
    await expect(status).toContainText("Formularz zawiera błędy");
    await expect(page.locator("#firstName")).toBeFocused();
    await expect(page.locator("#firstName")).toHaveAttribute("aria-invalid", "true");
    await expect(page).toHaveURL(/\/checkout\.html$/);
    expect(await readStoredCart(page)).toEqual(FILLED_CART);
  });

  test("blocks submission while product data cannot be loaded and recovers on retry", async ({
    page,
  }) => {
    await openWithCart(page, "/checkout.html", FILLED_CART);
    await page.route("**/data/products.json*", (route) => route.abort());
    await page.reload();

    const summary = page.locator("[data-checkout-summary]");
    const retryButton = summary.getByRole("button", { name: "Spróbuj ponownie" });
    await expect(retryButton).toBeVisible();
    await expect(summary.locator("[data-checkout-item]")).toHaveCount(0);

    await fillValidCheckoutForm(page);
    await submitButton(page).click();

    const status = page.locator("[data-checkout-status]");
    await expect(status).toHaveClass(/ui-state--error/);
    await expect(status).toContainText("Nie można złożyć zamówienia");
    await expect(page).toHaveURL(/\/checkout\.html$/);
    expect(await readStoredCart(page)).toEqual(FILLED_CART);

    await page.unroute("**/data/products.json*");
    await retryButton.click();

    await expect(summary.locator("[data-checkout-item]")).toHaveCount(CART_ITEMS.length);
    await expect(
      summary.getByRole("heading", { name: "Twoje zamówienie" }),
    ).toBeFocused();

    await submitButton(page).click();
    await expect(page).toHaveURL(/\/checkout-confirmation\.html$/);
  });

  test("refreshes a stale summary instead of submitting a changed cart", async ({
    page,
  }) => {
    await openWithCart(page, "/checkout.html", FILLED_CART);
    const items = page.locator("[data-checkout-item]");
    await expect(items).toHaveCount(CART_ITEMS.length);

    // Simulates a change made elsewhere (another tab) without the storage
    // event this tab would receive, so only the submit-time check sees it.
    await page.evaluate(
      ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
      { key: CART_KEY, value: { version: CART_VERSION, items: [{ id: 105, qty: 5 }] } },
    );

    await fillValidCheckoutForm(page);
    await submitButton(page).click();

    const status = page.locator("[data-checkout-status]");
    await expect(status).toContainText("Zawartość koszyka uległa zmianie");
    await expect(page).toHaveURL(/\/checkout\.html$/);
    await expect(items).toHaveCount(1);
    await expect(items.first().locator(".order-summary__item-qty")).toHaveText(
      "Ilość: 5",
    );

    await submitButton(page).click();
    await expect(page).toHaveURL(/\/checkout-confirmation\.html$/);
  });

  test("does not resubmit the cleared cart after navigating back from the confirmation", async ({
    page,
  }) => {
    await openWithCart(page, "/checkout.html", FILLED_CART);
    await expect(page.locator("[data-checkout-item]")).toHaveCount(CART_ITEMS.length);

    await fillValidCheckoutForm(page);
    await submitButton(page).click();
    await expect(page).toHaveURL(/\/checkout-confirmation\.html$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/checkout\.html$/);

    // Whether the page is restored from the BFCache or reloaded, the summary
    // must reflect the cleared cart and the submit button must be usable.
    const summary = page.locator("[data-checkout-summary]");
    await expect(summary.locator(".ui-state--empty")).toBeVisible();
    await expect(summary.locator("[data-checkout-item]")).toHaveCount(0);
    await expect(submitButton(page)).toBeEnabled();

    await fillValidCheckoutForm(page);
    await submitButton(page).click();

    await expect(page.locator("[data-checkout-status]")).toContainText(
      "Koszyk jest pusty",
    );
    await expect(page).toHaveURL(/\/checkout\.html$/);
  });

  test("refreshes the summary when the page is restored from the BFCache", async ({
    page,
  }) => {
    await openWithCart(page, "/checkout.html", FILLED_CART);
    await expect(page.locator("[data-checkout-item]")).toHaveCount(CART_ITEMS.length);

    // Deterministic stand-in for a BFCache restore after the cart was cleared,
    // independent of whether the headless browser keeps the page in the cache.
    await page.evaluate((key) => {
      window.localStorage.removeItem(key);
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    }, CART_KEY);

    const summary = page.locator("[data-checkout-summary]");
    await expect(summary.locator(".ui-state--empty")).toBeVisible();
    await expect(summary.locator("[data-checkout-item]")).toHaveCount(0);
  });
});

test.describe("checkout order summary without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps the static summary visible", async ({ page }) => {
    await page.goto("/checkout.html");

    const summary = page.locator(".order-summary");
    await expect(
      summary.getByRole("heading", { name: "Finalizacja bez zbędnych kroków" }),
    ).toBeVisible();
    await expect(summary.locator(".order-summary__notice")).toBeVisible();
    await expect(summary.getByRole("link", { name: "Wróć do katalogu" })).toBeVisible();
    await expect(page.locator("[data-checkout-summary]")).toBeHidden();
  });
});
