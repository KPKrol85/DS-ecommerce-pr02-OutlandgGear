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

test.describe("browser and social identity", () => {
  const PRODUCT_SLUG = "outland-thermal-core-075l";
  const metaContent = (page, name) =>
    page
      .locator(`meta[property="${name}"], meta[name="${name}"]`)
      .getAttribute("content");
  // The served pages carry the production origin, so the local origin in og:url shows
  // that the client-side render has refreshed the metadata.
  const waitForClientMetadata = (page) =>
    expect
      .poll(async () => new URL(await metaContent(page, "og:url")).origin)
      .toBe(new URL(page.url()).origin);

  for (const url of PAGES) {
    test(`icons and manifest resolve on ${url}`, async ({ page, request }) => {
      await page.goto(url);
      const links = await page
        .locator('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
        .evaluateAll((elements) => elements.map(({ rel, href }) => ({ rel, href })));

      expect(links.map(({ rel }) => rel)).toEqual([
        "icon",
        "icon",
        "apple-touch-icon",
        "manifest",
      ]);
      for (const { rel, href } of links) {
        const response = await request.get(href);
        expect(response.status(), href).toBe(200);
        if (rel === "manifest") continue;
        const width = await page.evaluate(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image.naturalWidth;
        }, href);
        expect(width, href).toBeGreaterThan(0);
      }
    });
  }

  test("a prerendered product keeps its own social image after rendering", async ({
    page,
    request,
  }) => {
    const url = `/produkt/${PRODUCT_SLUG}/`;
    const servedHtml = await (await request.get(url)).text();
    await page.goto(url);
    await waitForClientMetadata(page);

    const imageUrl = await metaContent(page, "og:image");
    expect(imageUrl).toContain("/assets/img/products/");
    expect(await metaContent(page, "twitter:image")).toBe(imageUrl);
    for (const name of [
      "og:image",
      "og:image:alt",
      "og:image:type",
      "og:image:width",
      "og:image:height",
    ]) {
      expect(servedHtml, name).toContain(`content="${await metaContent(page, name)}"`);
    }
    const schema = JSON.parse(
      await page.locator('script[data-schema="product"]').textContent(),
    );
    expect(schema.image).toEqual([imageUrl]);
  });

  test("a query-string product page uses the brand graphic", async ({
    page,
    request,
  }) => {
    await page.goto(`/product.html?slug=${PRODUCT_SLUG}`);
    await waitForClientMetadata(page);

    const imageUrl = await metaContent(page, "og:image");
    expect(new URL(imageUrl).pathname).toBe("/assets/og-img/og.png");
    expect(await metaContent(page, "twitter:image")).toBe(imageUrl);
    const { format, width, height } = await sharp(
      await (await request.get(imageUrl)).body(),
    ).metadata();
    expect({
      type: await metaContent(page, "og:image:type"),
      width: await metaContent(page, "og:image:width"),
      height: await metaContent(page, "og:image:height"),
    }).toEqual({
      type: `image/${format}`,
      width: String(width),
      height: String(height),
    });
  });
});
