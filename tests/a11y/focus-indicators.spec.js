const { test, expect } = require("@playwright/test");

const THEMES = ["light", "dark"];
const MIN_CONTRAST = 3;
const FOOTER_CONTROLS = ".site-footer > .container :is(a[href], button, input)";
const ACTION_PAGES = [
  "/404.html",
  "/checkout-confirmation.html",
  "/contact-confirmation.html",
  "/newsletter-confirmation.html",
];

// Each layer is composited over the surface, and the ring passes when at least one
// layer stands out. --color-surface-ink and its --color-hero-bg alias stay dark in
// the light theme.
const RING_SURFACES = [
  "--color-page-bg",
  "--color-surface-sheet",
  "--color-surface-base",
  "--color-surface-alt",
  "--color-surface-elevated",
  "--color-surface-ink",
  "--color-header-bg",
  "--color-toolbar-bg-strong",
  "--color-hero-bg",
  "--color-brand-solid",
];

const openPage = async (page, theme, path, { acceptLegal = true } = {}) => {
  await page.addInitScript(
    ({ themeName, accept }) => {
      window.localStorage.setItem("outlandgear-theme", themeName);
      if (accept) {
        window.localStorage.setItem(
          "outlandGearLegalAcceptedAt",
          new Date().toISOString(),
        );
      }
    },
    { themeName: theme, accept: acceptLegal },
  );
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  // Switches the browser to keyboard modality, so locator.focus() matches :focus-visible.
  await page.keyboard.press("Tab");
};

const resolveValue = (page, property, value) =>
  page.evaluate(
    ([name, input]) => {
      const probe = document.createElement("div");
      probe.style.setProperty(name, input);
      document.body.append(probe);
      const resolved = getComputedStyle(probe).getPropertyValue(name);
      probe.remove();
      return resolved;
    },
    [property, value],
  );

const endsWith = (value) =>
  new RegExp(`${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

const parseColors = (value) =>
  [...value.matchAll(/rgba?\(([^)]+)\)/g)].map(([, channels]) => {
    const [r, g, b, a = 1] = channels.split(",").map(Number);
    return [r, g, b, a];
  });

const over = ([r, g, b, a], [br, bg, bb]) => [
  r * a + br * (1 - a),
  g * a + bg * (1 - a),
  b * a + bb * (1 - a),
];

const luminance = (color) => {
  const [r, g, b] = color.slice(0, 3).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (first, second) => {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};

// Skips the box-shadow transition, so computed values are final right after focus.
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const theme of THEMES) {
  test.describe(`focus indicators (${theme} theme)`, () => {
    test("rings reach 3:1 against every surface they are drawn on", async ({ page }) => {
      await openPage(page, theme, "/");
      const [pageColor] = parseColors(
        await resolveValue(page, "background-color", "var(--color-page-bg)"),
      );

      for (const token of ["--focus-ring", "--focus-ring-double"]) {
        const layers = parseColors(
          await resolveValue(page, "box-shadow", `var(${token})`),
        );
        expect(layers).toHaveLength(2);

        for (const surfaceToken of RING_SURFACES) {
          const [color] = parseColors(
            await resolveValue(page, "background-color", `var(${surfaceToken})`),
          );
          const surface = over(color, pageColor);
          const best = Math.max(
            ...layers.map((layer) => contrast(over(layer, surface), surface)),
          );
          expect(best, `${token} on ${surfaceToken}`).toBeGreaterThanOrEqual(
            MIN_CONTRAST,
          );
        }
      }
    });

    test("header, dropdown, and drawer controls share the two-layer ring", async ({
      page,
    }) => {
      await openPage(page, theme, "/");
      const ring = endsWith(
        await resolveValue(page, "box-shadow", "var(--focus-ring-double)"),
      );
      const expectRing = async (selector) => {
        const control = page.locator(selector).first();
        await control.focus();
        await expect(control, selector).toHaveCSS("box-shadow", ring);
      };

      await expectRing(".logo");
      await expectRing(".search button");
      await expectRing(".site-nav .site-nav__link");
      await expectRing(".site-nav__actions .theme-toggle");
      await expectRing('.site-nav__actions a[href="cart.html"]');
      await expectRing(".dropdown__toggle");
      await page.keyboard.press("Enter");
      await expectRing(".dropdown__link");

      // The input relies on the ring around the whole form, without its own.
      const input = page.locator("[data-search-input]");
      await input.focus();
      await expect(input).toHaveCSS("box-shadow", "none");
      await expect(page.locator(".search")).toHaveCSS("box-shadow", ring);

      await page.setViewportSize({ width: 375, height: 812 });
      await expectRing("[data-search-toggle]");
      await expectRing("[data-nav-toggle]");
      await page.keyboard.press("Enter");
      await expectRing(".nav-drawer [data-nav-close]");
      await expectRing(".nav-drawer .site-nav__link");
      await expectRing(".nav-drawer [data-theme-toggle]");
    });

    test("footer controls show the footer outline as their only indicator", async ({
      page,
    }) => {
      await openPage(page, theme, "/");
      const outline = await resolveValue(page, "outline", "var(--focus-ring-footer)");
      const controls = await page.locator(FOOTER_CONTROLS).all();
      expect(controls.length).toBeGreaterThan(0);

      for (const control of controls) {
        await control.focus();
        await expect(control).toHaveCSS("outline", outline);
        await expect(control).toHaveCSS("box-shadow", "none");
      }
    });

    test("the legal modal keeps the global ring despite sitting in the footer", async ({
      page,
    }) => {
      await openPage(page, theme, "/", { acceptLegal: false });
      const accept = page.locator(".site-footer [data-legal-accept]");
      await expect(accept).toBeVisible();
      await accept.focus();
      await expect(accept).toHaveCSS(
        "box-shadow",
        await resolveValue(page, "box-shadow", "var(--focus-ring)"),
      );
      await expect(accept).toHaveCSS("outline-style", "none");
    });

    test("the selected gallery thumbnail and FAQ triggers show an unclipped ring", async ({
      page,
    }) => {
      await openPage(page, theme, "/produkt/outland-thermal-core-075l/");
      const ring = await resolveValue(page, "box-shadow", "var(--focus-ring)");
      const thumbnail = page.locator('[data-product-thumb][aria-pressed="true"]');
      await thumbnail.focus();
      await expect(thumbnail).toHaveCSS("box-shadow", ring);

      await page.goto("/faq.html");
      await page.keyboard.press("Tab");
      const trigger = page.locator(".faq-item__trigger").first();
      await trigger.focus();
      await expect(trigger).toHaveCSS("box-shadow", ring);
      await expect(page.locator(".faq-item").first()).toHaveCSS("overflow", "visible");
    });
  });
}

for (const path of ACTION_PAGES) {
  test(`stacked actions on ${path} leave room for the full ring`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 812 });
    await openPage(page, "light", path);

    const actions = page.locator("main .info-card .btn");
    await expect(actions).toHaveCount(2);
    const ring = await resolveValue(page, "box-shadow", "var(--focus-ring)");
    const ringExtent = Math.max(
      ...[...ring.matchAll(/([\d.]+)px(?=,|$)/g)].map(([, spread]) => Number(spread)),
    );
    expect(ringExtent).toBeGreaterThan(0);

    // The ring is a box-shadow, so the next button paints over it when they touch.
    const [first, second] = await Promise.all(
      [0, 1].map((index) => actions.nth(index).boundingBox()),
    );
    expect(second.y - (first.y + first.height)).toBeGreaterThanOrEqual(ringExtent);
  });
}
