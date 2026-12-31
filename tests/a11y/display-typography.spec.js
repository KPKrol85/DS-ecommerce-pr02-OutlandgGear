const { test, expect } = require("@playwright/test");

const HOME_PATH = "/";
const ABOUT_PATH = "/about.html";
const PRODUCT_PATH = "/produkt/outland-thermal-core-075l/";
const KIT_PATH = "/komplety/road-trip/";

// Expected sizes in pixels at the default 16px root font size. The tablet row is
// interpolated by clamp(), so it is checked through the ranges and the ratio below.
const DISPLAY_RANGES = {
  hero: [36, 56],
  page: [28, 40],
  section: [24, 32],
  card: [18, 20],
};
const VIEWPORTS = [
  { width: 375, height: 812, edge: 0 },
  { width: 768, height: 1024 },
  { width: 1440, height: 960, edge: 1 },
];

// Neighbouring title levels must differ by at least this factor at every width.
const MIN_LEVEL_RATIO = 1.15;

const openPage = async (page, path) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("outlandGearLegalAcceptedAt", new Date().toISOString());
  });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};

const readFont = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const { fontFamily, fontSize } = getComputedStyle(element);
      return { family: fontFamily.split(",")[0], size: Number.parseFloat(fontSize) };
    });

for (const { width, height, edge } of VIEWPORTS) {
  test(`title levels stay distinct at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });

    await openPage(page, HOME_PATH);
    const titles = {
      hero: await readFont(page, ".hero__title"),
      section: await readFont(page, ".section-header__title"),
      card: await readFont(page, ".product-card__title"),
    };
    expect(
      await page.evaluate(() =>
        [...document.fonts].some(
          ({ family, status }) => family === "Sora" && status === "loaded",
        ),
      ),
      "Sora is loaded",
    ).toBe(true);

    await openPage(page, ABOUT_PATH);
    titles.page = await readFont(page, ".hero-subpage__title");

    for (const [role, [min, max]] of Object.entries(DISPLAY_RANGES)) {
      const { family, size } = titles[role];
      expect.soft(family, `${role} title font`).toBe("Sora");
      if (edge === undefined) {
        expect.soft(size, `${role} title size`).toBeGreaterThan(min);
        expect.soft(size, `${role} title size`).toBeLessThan(max);
      } else {
        expect.soft(size, `${role} title size`).toBeCloseTo([min, max][edge], 1);
      }
    }

    for (const [upper, lower] of [
      ["hero", "page"],
      ["page", "section"],
      ["section", "card"],
    ]) {
      expect
        .soft(titles[upper].size / titles[lower].size, `${upper} to ${lower} ratio`)
        .toBeGreaterThanOrEqual(MIN_LEVEL_RATIO);
    }

    // The display roles must not leak into prices and compact functional headings.
    await openPage(page, PRODUCT_PATH);
    expect((await readFont(page, "[data-product-title]")).size).toBe(titles.page.size);
    expect((await readFont(page, "[data-product-price]")).size).toBe(28);
    expect((await readFont(page, ".product-specs h2")).size).toBe(20);
  });
}

// Section, category, and benefit titles stand on their own size. A kicker stays only
// where it adds context: the season, a product category, and the closing question.
test("the home page keeps kickers only where they add context", async ({ page }) => {
  await openPage(page, HOME_PATH);

  await expect(page.locator("main .kicker")).toHaveText([
    "Nowy sezon 2026",
    "Termika i napoje",
    "Kemping",
    "Plecaki i torby",
    "Akcesoria",
    "Potrzebujesz pomocy w wyborze?",
  ]);
});

test("long titles wrap inside their containers at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });

  for (const path of [HOME_PATH, ABOUT_PATH, PRODUCT_PATH, KIT_PATH]) {
    await openPage(page, path);

    const { overflow, clipped } = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return {
        overflow: scrollWidth - clientWidth,
        clipped: [...document.querySelectorAll("main :is(h1, h2, h3)")]
          .filter((title) => title.scrollWidth > title.clientWidth)
          .map((title) => title.textContent.trim()),
      };
    });

    expect.soft(overflow, `${path} horizontal overflow`).toBe(0);
    expect.soft(clipped, `${path} titles wider than their box`).toEqual([]);
  }
});
