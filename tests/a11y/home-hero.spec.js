const { test, expect } = require("@playwright/test");

const HERO_IMAGE = /\/assets\/img\/hero\/hero\.(avif|webp|png)$/;
const THEMES = ["light", "dark"];

// The copy sits above the photograph on narrow screens and over it from 900px.
const VIEWPORTS = [
  { width: 375, height: 812, immersive: false },
  { width: 768, height: 1024, immersive: false },
  { width: 899, height: 800, immersive: false },
  { width: 900, height: 800, immersive: true },
  { width: 1440, height: 900, immersive: true },
  { width: 1920, height: 1080, immersive: true },
];

// Rounding can move an edge by a fraction of a pixel.
const TOLERANCE = 1;

const openHome = async (page, theme = "light") => {
  await page.addInitScript((themeName) => {
    window.localStorage.setItem("outlandgear-theme", themeName);
    window.localStorage.setItem("outlandGearLegalAcceptedAt", new Date().toISOString());
  }, theme);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await page.evaluate(() => document.fonts.ready);
};

const readLayout = (page) =>
  page.evaluate(() => {
    const box = (selector) => {
      const { left, top, right, bottom, width, height } = document
        .querySelector(selector)
        .getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    const { scrollWidth, clientWidth } = document.documentElement;
    return {
      hero: box(".hero"),
      copy: box(".hero__body"),
      actions: box(".hero .button-group"),
      image: box(".hero__media img"),
      container: box("main .section > .container"),
      viewportWidth: clientWidth,
      overflow: scrollWidth - clientWidth,
    };
  });

const expectInside = (inner, outer, label) => {
  for (const edge of ["left", "top"]) {
    expect
      .soft(inner[edge], `${label}: ${edge}`)
      .toBeGreaterThanOrEqual(outer[edge] - TOLERANCE);
  }
  for (const edge of ["right", "bottom"]) {
    expect
      .soft(inner[edge], `${label}: ${edge}`)
      .toBeLessThanOrEqual(outer[edge] + TOLERANCE);
  }
};

test("the hero keeps its copy, actions, and photograph in reading order", async ({
  page,
}) => {
  await openHome(page);

  const order = await page
    .locator(".hero :is(.kicker, h1, .hero__subtitle, a, img)")
    .evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("href") || element.tagName),
    );
  expect(order).toEqual(["P", "H1", "P", "catalog.html", "about.html", "IMG"]);

  const image = page.getByRole("img", {
    name: "Namiot i sprzęt outdoorowy na tle górskiego krajobrazu",
  });
  await expect(image).toHaveCount(1);
  const { natural, declared } = await image.evaluate(async (element) => {
    await element.decode();
    return {
      natural: [element.naturalWidth, element.naturalHeight].map(String),
      declared: [element.getAttribute("width"), element.getAttribute("height")],
    };
  });
  expect(natural, "declared dimensions match the file").toEqual(declared);
});

test("every format of the hero photograph is available", async ({ page, request }) => {
  await openHome(page);

  const files = await page
    .locator(".hero picture > *")
    .evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("srcset") || element.src),
    );
  expect(files).toHaveLength(3);

  for (const file of files) {
    const { href } = new URL(file, page.url());
    expect(href).toMatch(HERO_IMAGE);
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

for (const theme of THEMES) {
  for (const { width, height, immersive } of VIEWPORTS) {
    test(`the photograph leads the hero at ${width}px (${theme} theme)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await openHome(page, theme);
      const layout = await readLayout(page);
      const { hero, copy, actions, image, container } = layout;

      expect.soft(layout.overflow, "horizontal overflow").toBe(0);
      expect.soft(image.left, "image left edge").toBeCloseTo(0, 0);
      expect.soft(image.width, "image width").toBeCloseTo(layout.viewportWidth, 0);
      expect
        .soft(copy.left, "copy aligns with the page container")
        .toBeCloseTo(container.left, 0);
      expectInside(copy, hero, "copy inside the hero");
      expectInside(actions, copy, "actions inside the copy");
      expectInside(image, hero, "image inside the hero");

      if (immersive) {
        expect.soft(image.height, "image fills the hero").toBeCloseTo(hero.height, 0);
        expect
          .soft(copy.right, "copy leaves the camp uncovered")
          .toBeLessThanOrEqual(width / 2);
      } else {
        expect
          .soft(image.top, "image follows the copy")
          .toBeGreaterThanOrEqual(copy.bottom);
        expect
          .soft(image.height, "image is taller than the copy")
          .toBeGreaterThan(copy.height);
      }
    });
  }
}

test("longer copy extends the hero instead of being clipped", async ({ page }) => {
  await openHome(page);
  const before = await readLayout(page);

  await page.locator(".hero__subtitle").evaluate((element) => {
    element.textContent = `${element.textContent} `.repeat(6);
  });
  const after = await readLayout(page);

  expect(after.hero.height).toBeGreaterThan(before.hero.height);
  expectInside(after.copy, after.hero, "copy inside the hero");
  expect(after.image.height).toBeCloseTo(after.hero.height, 0);
});

for (const { width, height } of [
  { width: 375, height: 812 },
  { width: 1440, height: 900 },
]) {
  test(`the hero reserves the space of its photograph at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openHome(page);
    const loaded = await readLayout(page);

    await page.route(HERO_IMAGE, (route) => route.abort());
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    const missing = await readLayout(page);
    expect(
      await page.locator(".hero__media img").evaluate((element) => element.naturalWidth),
      "the photograph is blocked",
    ).toBe(0);

    expect(missing.hero.height).toBeCloseTo(loaded.hero.height, 0);
    expect(missing.image.height).toBeCloseTo(loaded.image.height, 0);
  });
}
