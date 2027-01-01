const { test, expect } = require("@playwright/test");
const sharp = require("sharp");

const THEMES = ["light", "dark"];
const HEADER_MARKS = {
  light: "assets/logo/logo.svg",
  dark: "assets/logo/logo-light.svg",
};
const FOOTER_MARK = "assets/logo/logo-light.svg";
const MIN_CONTRAST = 3;
// The shared partials resolve their assets differently on root pages, prerendered
// detail pages, and the 404 page, which answers at the requested URL.
const PAGES = [
  "/",
  "/about.html",
  "/produkt/outland-thermal-core-075l/",
  "/komplety/road-trip/",
  "/brak/takiej-strony/",
];

const acceptLegal = (page) =>
  page.addInitScript(() => {
    window.localStorage.setItem("outlandGearLegalAcceptedAt", new Date().toISOString());
  });

const headerMark = (page) => page.locator(".logo__mark:visible");
const footerMark = (page) => page.locator(".footer-brand__mark:visible");

const expectMarks = async (page, theme) => {
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  for (const [mark, src] of [
    [headerMark(page), HEADER_MARKS[theme]],
    [footerMark(page), FOOTER_MARK],
  ]) {
    await expect(mark).toHaveAttribute("src", src);
    await expect
      .poll(() => mark.evaluate(({ naturalWidth }) => naturalWidth), {
        message: `${src} is loaded`,
      })
      .toBeGreaterThan(0);
  }
};

const luminance = (color) => {
  const [r, g, b] = color.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Compares the surface in the corner of the image box with the mark pixel that stands
// out most, so the result covers the rendered variant and not only its file name.
const readMarkContrast = async (mark) => {
  const { data, info } = await sharp(await mark.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const readPixel = (index) => luminance([data[index], data[index + 1], data[index + 2]]);
  const surface = readPixel(0);

  let highest = 1;
  for (let index = 0; index < data.length; index += info.channels) {
    const pixel = readPixel(index);
    const [lighter, darker] = pixel > surface ? [pixel, surface] : [surface, pixel];
    highest = Math.max(highest, (lighter + 0.05) / (darker + 0.05));
  }
  return highest;
};

for (const theme of THEMES) {
  test(`header and footer marks stay visible on every page type (${theme} theme)`, async ({
    page,
  }) => {
    await acceptLegal(page);
    await page.addInitScript((themeName) => {
      window.localStorage.setItem("outlandgear-theme", themeName);
    }, theme);

    for (const path of PAGES) {
      await test.step(path, async () => {
        await page.goto(path);
        await expectMarks(page, theme);
        for (const [name, mark] of [
          ["header", headerMark(page)],
          ["footer", footerMark(page)],
        ]) {
          expect
            .soft(await readMarkContrast(mark), `${path} ${name} mark contrast`)
            .toBeGreaterThanOrEqual(MIN_CONTRAST);
        }
      });
    }
  });
}

test("the header mark follows system, manual, and saved themes", async ({ page }) => {
  await acceptLegal(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expectMarks(page, "dark");

  await test.step("Follow a system theme change", async () => {
    await page.emulateMedia({ colorScheme: "light" });
    await expectMarks(page, "light");
  });

  await test.step("Follow the manual choice", async () => {
    await page.locator(".site-nav__actions [data-theme-toggle]").click();
    await expectMarks(page, "dark");
  });

  await test.step("Restore the saved theme against the system preference", async () => {
    await page.reload();
    await expectMarks(page, "dark");
  });
});

test("wordmarks use Sora 700 and keep the home link and its name", async ({ page }) => {
  await acceptLegal(page);

  for (const path of PAGES) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    for (const [link, text] of [
      [".logo", ".logo__text"],
      [".footer-brand", ".footer-brand__text"],
    ]) {
      await expect(page.locator(link)).toHaveAccessibleName("Outland Gear");
      expect(
        await page.locator(link).evaluate(({ href }) => new URL(href).pathname),
        `${path} ${link} destination`,
      ).toBe("/index.html");

      const wordmark = page.locator(text);
      await expect(wordmark).toHaveText("Outland Gear");
      await expect(wordmark).toHaveCSS("font-family", /^"?Sora"?,/);
      await expect(wordmark).toHaveCSS("font-weight", "700");
    }
    expect(
      await page.evaluate(() =>
        [...document.fonts].some(
          ({ family, status }) => family.includes("Sora") && status === "loaded",
        ),
      ),
      `${path} loads Sora`,
    ).toBe(true);
  }
});

test("wordmarks fit on one line from 320px to desktop", async ({ page }) => {
  await acceptLegal(page);
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  // 480px shows the header wordmark, and 1040px adds the search field and navigation.
  for (const width of [320, 480, 1040, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".logo__text")).toBeVisible({ visible: width >= 480 });

    const { overflow, wrapped, overlaps } = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      const isShown = (element) => element.getClientRects().length > 0;
      const boxes = [...document.querySelectorAll(".site-header__top > *")]
        .filter(isShown)
        .map((element) => element.getBoundingClientRect())
        .sort((a, b) => a.left - b.left);
      return {
        overflow: scrollWidth - clientWidth,
        wrapped: [...document.querySelectorAll(".logo__text, .footer-brand__text")]
          .filter(isShown)
          .filter((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return range.getClientRects().length > 1;
          })
          .map(({ className }) => className),
        overlaps: boxes.filter((box, index) => box.left < boxes[index - 1]?.right - 0.5)
          .length,
      };
    });
    expect.soft(overflow, `${width}px horizontal overflow`).toBe(0);
    expect.soft(wrapped, `${width}px wrapped wordmarks`).toEqual([]);
    expect.soft(overlaps, `${width}px overlapping header items`).toBe(0);
  }
});

test("company photographs load at their declared dimensions", async ({ page }) => {
  await acceptLegal(page);

  for (const [path, name] of [
    ["/about.html", "about"],
    ["/contact.html", "kontakt"],
  ]) {
    await page.goto(path);
    const image = page.locator(".contact-card__image");
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty("complete", true);

    const state = await image.evaluate((element) => ({
      file: new URL(element.currentSrc).pathname,
      natural: [element.naturalWidth, element.naturalHeight],
      declared: ["width", "height"].map((side) => Number(element.getAttribute(side))),
    }));
    expect(state.file).toBe(`/assets/img/company/${name}.avif`);
    expect(state.natural).toEqual(state.declared);

    for (const extension of ["webp", "png"]) {
      const response = await page.request.get(`/assets/img/company/${name}.${extension}`);
      expect(response.status(), `${name}.${extension}`).toBe(200);
    }
  }
});
