const { test, expect } = require("@playwright/test");

// Matches every size and format, so blocking it leaves no candidate to fall back to.
const HERO_IMAGE = /\/assets\/img\/hero\/hero(-\d+x\d+)?\.(avif|webp|png)$/;
const FORMATS = ["avif", "webp", "png"];
const WIDTHS = [960, 1280, 1672];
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

// Position of the subject in the master photograph, from the backpack and the summit to the
// tent pegs.
const MASTER = { width: 1672, height: 941 };
const SCENE = { left: 775, top: 93, right: 1565, bottom: 745 };
const CROP_VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 375, height: 812 },
  { width: 480, height: 900 },
  { width: 768, height: 1024 },
  { width: 900, height: 800 },
  { width: 1440, height: 900 },
  { width: 3440, height: 1440 },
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

const readFormat = (body) => {
  if (body.toString("latin1", 4, 12) === "ftypavif") return "avif";
  if (body.toString("latin1", 8, 12) === "WEBP") return "webp";
  return body.toString("latin1", 1, 4) === "PNG" ? "png" : "unknown";
};

const readEncodedSize = (page, url) =>
  page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  }, url);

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
  await expect(image).toHaveAttribute("src", "assets/img/hero/hero.png");
  await expect(image).toHaveAttribute("width", "1672");
  await expect(image).toHaveAttribute("height", "941");
  await expect(image).not.toHaveAttribute("loading", "lazy");
});

test("every hero candidate matches its format and width descriptor", async ({
  page,
  request,
}) => {
  await openHome(page);

  const sets = await page.locator(".hero picture > *").evaluateAll((elements) =>
    elements.map((element) => ({
      type: element.getAttribute("type"),
      sizes: element.getAttribute("sizes"),
      candidates: element
        .getAttribute("srcset")
        .split(",")
        .map((candidate) => candidate.trim().split(/\s+/)),
    })),
  );
  expect(sets.map(({ type }) => type)).toEqual(["image/avif", "image/webp", null]);
  expect(new Set(sets.map(({ sizes }) => sizes)).size, "one sizes value").toBe(1);

  for (const [index, { candidates }] of sets.entries()) {
    const format = FORMATS[index];
    expect(candidates.map(([, descriptor]) => descriptor)).toEqual(
      WIDTHS.map((width) => `${width}w`),
    );

    for (const [file, descriptor] of candidates) {
      const { href } = new URL(file, page.url());
      expect(href).toMatch(HERO_IMAGE);
      const response = await request.get(href);
      expect(response.status(), href).toBe(200);
      expect(readFormat(await response.body()), href).toBe(format);

      const encoded = await readEncodedSize(page, href);
      expect(`${encoded.width}w`, href).toBe(descriptor);
      // The height is rounded to a whole pixel when the master is scaled down.
      expect(
        Math.abs((encoded.width * MASTER.height) / MASTER.width - encoded.height),
        href,
      ).toBeLessThan(0.5);
    }
  }
});

// Each row covers the whole frame at its density, or uses the master when nothing is larger.
for (const { width, height, density, expected } of [
  { width: 375, height: 812, density: 1, expected: 960 },
  { width: 412, height: 915, density: 1.75, expected: 1280 },
  { width: 390, height: 844, density: 3, expected: 1672 },
  { width: 768, height: 1024, density: 1, expected: 960 },
  { width: 768, height: 1024, density: 2, expected: 1672 },
  { width: 1024, height: 768, density: 1, expected: 1280 },
  { width: 1440, height: 900, density: 1, expected: 1672 },
]) {
  test(`a ${width}px screen at ${density}x loads the ${expected}px photograph once`, async ({
    browser,
  }) => {
    // A fresh context keeps a cached larger candidate from replacing the selected one.
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: density,
    });
    const page = await context.newPage();
    const requests = [];
    page.on("request", (request) => {
      if (HERO_IMAGE.test(request.url())) requests.push(request.url());
    });
    await openHome(page);

    const image = page.locator(".hero__media img");
    const { source, box } = await image.evaluate(async (element) => {
      await element.decode();
      const { width: boxWidth, height: boxHeight } = element.getBoundingClientRect();
      return { source: element.currentSrc, box: { width: boxWidth, height: boxHeight } };
    });
    expect(requests).toEqual([source]);
    expect(source).toMatch(/\.avif$/);

    // naturalWidth of a srcset image is density-corrected, so the file is decoded alone.
    const encoded = await readEncodedSize(page, source);
    expect(encoded.width).toBe(expected);
    if (expected < WIDTHS.at(-1)) {
      const frameWidth = Math.max(box.width, box.height * (MASTER.width / MASTER.height));
      expect(encoded.width).toBeGreaterThanOrEqual(Math.floor(frameWidth * density));
    }
    await context.close();
  });
}

for (const { width, height } of CROP_VIEWPORTS) {
  test(`the crop keeps the camp and the ridge at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openHome(page);

    const { box, position } = await page
      .locator(".hero__media img")
      .evaluate((element) => {
        const { width: boxWidth, height: boxHeight } = element.getBoundingClientRect();
        return {
          box: { width: boxWidth, height: boxHeight },
          position: getComputedStyle(element).objectPosition.split(" ").map(parseFloat),
        };
      });
    const scale = Math.max(box.width / MASTER.width, box.height / MASTER.height);
    const visible = { width: box.width / scale, height: box.height / scale };
    const left = ((MASTER.width - visible.width) * position[0]) / 100;
    const top = ((MASTER.height - visible.height) * position[1]) / 100;

    expect.soft(left, "backpack").toBeLessThanOrEqual(SCENE.left);
    expect.soft(left + visible.width, "tent").toBeGreaterThanOrEqual(SCENE.right);
    expect.soft(top, "ridge").toBeLessThanOrEqual(SCENE.top);
    expect.soft(top + visible.height, "campsite").toBeGreaterThanOrEqual(SCENE.bottom);
  });
}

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

// The three widths select three different candidates.
for (const { width, height } of [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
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
