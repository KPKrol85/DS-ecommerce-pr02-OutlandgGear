const { test, expect } = require("@playwright/test");

const CART_KEY = "outlandGearCart";
const CART_VERSION = 1;
const PRODUCT_ID = 105;
const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";

// Emitted by getStorageStatus (js/modules/storage.js) and rendered by the
// cart's storage notice (js/modules/cart.js upsertStorageNotice).
const STORAGE_WARNING_MESSAGE = "Nie możemy zapisać zmian w koszyku w tej przeglądarce.";

const SEEDED_CART = { version: CART_VERSION, items: [{ id: PRODUCT_ID, qty: 1 }] };
const EMPTIED_CART = { version: CART_VERSION, items: [] };

const readStoredCart = (page) =>
  page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, CART_KEY);

test.describe("cart persistence when a removal cannot be saved", () => {
  test.beforeEach(async ({ page }) => {
    // Suppresses the legal modal's 700ms auto-open (legal-modal.js) so it
    // cannot overlay the cart panel and swallow the click meant for the
    // remove control. Written the same way acceptAndClose itself does.
    await page.addInitScript((key) => {
      window.localStorage.setItem(key, new Date().toISOString());
    }, LEGAL_ACCEPTANCE_KEY);
  });

  test("preserves the cart on a failed removal and clears it on a successful retry", async ({
    page,
  }) => {
    // The cart is seeded after the first load and applied by a reload rather
    // than from an init script, which would run again during the final reload
    // and repopulate the cart the retry is expected to have emptied.
    await page.goto("/cart.html");
    await page.evaluate(
      ({ key, cart }) => {
        window.localStorage.setItem(key, JSON.stringify(cart));
      },
      { key: CART_KEY, cart: SEEDED_CART },
    );
    await page.reload();

    const row = page.locator(`[data-cart-item="${PRODUCT_ID}"]`);
    const removeButton = row.locator(`[data-remove-item="${PRODUCT_ID}"]`);
    const cartCount = page.locator("[data-cart-count]");
    const cartState = page.locator("[data-cart-state]");
    const storageWarning = page.locator("[data-storage-warning]");

    await expect(row).toBeVisible();
    await expect(cartCount).toHaveText("1");
    await expect(cartState).toBeHidden();
    await expect(storageWarning).toHaveCount(0);
    expect(await readStoredCart(page)).toEqual(SEEDED_CART);

    // No UI control forces a storage failure, so the write is broken for the
    // one key the cart uses while reads and every other key keep working. The
    // removal itself then runs exactly as it does in production. The patch is
    // confined to this browser context and is reverted below.
    await page.evaluate((key) => {
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function setItem(storageKey, value) {
        if (this === window.localStorage && storageKey === key) {
          throw new DOMException(
            "Simulated cart storage write failure",
            "QuotaExceededError",
          );
        }
        return originalSetItem.call(this, storageKey, value);
      };
      window.restoreCartWrites = () => {
        Storage.prototype.setItem = originalSetItem;
        delete window.restoreCartWrites;
      };
    }, CART_KEY);

    await removeButton.click();

    await expect(storageWarning).toBeVisible();
    await expect(storageWarning.locator(".notice__message")).toHaveText(
      STORAGE_WARNING_MESSAGE,
    );
    await expect(row).toBeVisible();
    await expect(cartCount).toHaveText("1");
    await expect(cartState).toBeHidden();
    expect(await readStoredCart(page)).toEqual(SEEDED_CART);

    await page.evaluate(() => window.restoreCartWrites());

    await removeButton.click();

    await expect(row).toHaveCount(0);
    await expect(cartCount).toHaveText("0");
    await expect(storageWarning).toHaveCount(0);
    await expect(cartState).toBeVisible();
    await expect(cartState).toHaveClass(/ui-state--empty/);
    expect(await readStoredCart(page)).toEqual(EMPTIED_CART);

    await page.reload();

    await expect(row).toHaveCount(0);
    await expect(cartCount).toHaveText("0");
    await expect(cartState).toBeVisible();
    await expect(cartState).toHaveClass(/ui-state--empty/);
    expect(await readStoredCart(page)).toEqual(EMPTIED_CART);
  });
});
