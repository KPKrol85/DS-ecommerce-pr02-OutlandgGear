const { test, expect } = require("@playwright/test");
const sharp = require("sharp");

const THEMES = ["light", "dark"];
const WIDTHS = [320, 375, 768, 1366];
const MIN_CONTRAST = 4.5;

const luminance = (color) => {
  const [r, g, b] = color.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (first, second) => {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};

// Returns the rendered pixels behind the text, so the gradient, the translucent
// newsletter panel, and its backdrop filter are all part of the measurement.
const readSurface = async (page, text) => {
  const clip = await text.evaluate((element) => {
    element.scrollIntoView({ block: "center", behavior: "instant" });
    element.style.setProperty("-webkit-text-fill-color", "transparent");
    const range = document.createRange();
    range.selectNodeContents(element);
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x, y, width, height };
  });
  const { data, info } = await sharp(await page.screenshot({ clip }))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  await text.evaluate((element) =>
    element.style.removeProperty("-webkit-text-fill-color"),
  );

  const pixels = [];
  for (let index = 0; index < data.length; index += info.channels) {
    pixels.push([data[index], data[index + 1], data[index + 2]]);
  }
  return pixels;
};

const expectReadable = async (text, surface, label) => {
  const value = await text.evaluate((element) => getComputedStyle(element).color);
  const channels = value.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  expect(channels, `${label} has an opaque color`).not.toBeNull();
  const color = channels.slice(1).map(Number);
  const lowest = surface.reduce(
    (min, pixel) => Math.min(min, contrast(color, pixel)),
    Infinity,
  );
  expect.soft(lowest, label).toBeGreaterThanOrEqual(MIN_CONTRAST);
};

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`footer accent text reaches 4.5:1 (${theme} theme, ${width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((themeName) => {
        window.localStorage.setItem("outlandgear-theme", themeName);
        window.localStorage.setItem(
          "outlandGearLegalAcceptedAt",
          new Date().toISOString(),
        );
      }, theme);
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      // Without this, a state color could be read mid-transition, while it is still white.
      await page.addStyleTag({ content: "* { transition: none !important; }" });
      // Switches the browser to keyboard modality, so locator.focus() matches :focus-visible.
      await page.keyboard.press("Tab");

      const heading = page.locator(".site-footer__promo h2");
      await expectReadable(
        heading,
        await readSurface(page, heading),
        "newsletter heading",
      );

      const titles = await page.locator(".site-footer__title").all();
      expect(titles.length).toBeGreaterThan(0);
      for (const title of titles) {
        const label = `column heading "${await title.textContent()}"`;
        await expectReadable(title, await readSurface(page, title), label);
      }

      // The form redirects on success, so the styled state is set directly.
      const status = page.locator("#footer-newsletter-status");
      await status.evaluate((element) => {
        element.textContent = "Dziękujemy za zapis do newslettera.";
        element.dataset.state = "success";
      });
      await expectReadable(
        status,
        await readSurface(page, status),
        "newsletter success message",
      );

      const links = await page.locator(".site-footer__link").all();
      expect(links.length).toBeGreaterThan(0);
      const brand = page.locator(".footer-brand");
      const controls = [
        { control: brand, text: brand.locator(".footer-brand__text") },
        ...links.map((link) => ({ control: link, text: link })),
      ];

      for (const { control, text } of controls) {
        const label = `"${await text.textContent()}"`;
        const surface = await readSurface(page, text);

        await control.hover();
        await expectReadable(text, surface, `${label} on hover`);
        await page.mouse.move(0, 0);

        await control.focus();
        expect(
          await control.evaluate((element) => element.matches(":focus-visible")),
        ).toBe(true);
        await expectReadable(text, surface, `${label} on focus-visible`);
      }
    });
  }
}
