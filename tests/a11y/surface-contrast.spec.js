const { test, expect } = require("@playwright/test");

const THEMES = ["light", "dark"];
const MIN_TEXT_CONTRAST = 4.5;
const MIN_STATE_CONTRAST = 3;
const PRODUCT_PATH = "/produkt/outland-thermal-core-075l/";

const BODY_TEXT = [
  "--color-text",
  "--color-ink",
  "--color-muted",
  "--color-moss",
  "--color-forest-dark",
];

// Links, old prices, and form messages appear only on the first three surfaces.
// --color-surface-alt is a tint for hover states and short supporting copy.
const SURFACE_TEXT = {
  "--color-surface-sheet": [...BODY_TEXT, "--color-forest", "--color-alert"],
  "--color-surface-base": [...BODY_TEXT, "--color-forest", "--color-alert"],
  "--color-surface-elevated": [...BODY_TEXT, "--color-forest", "--color-alert"],
  "--color-surface-alt": BODY_TEXT,
};

const openPage = async (page, theme, path) => {
  await page.addInitScript((themeName) => {
    window.localStorage.setItem("outlandgear-theme", themeName);
    window.localStorage.setItem("outlandGearLegalAcceptedAt", new Date().toISOString());
  }, theme);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
};

const resolveColor = (page, token) =>
  page.evaluate((name) => {
    const probe = document.createElement("div");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, token);

// Computed colors come back as rgb() only when they are fully opaque.
const parseOpaque = (value, label) => {
  const channels = value.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  expect(channels, `${label} is an opaque color`).not.toBeNull();
  return channels.slice(1).map(Number);
};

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

// Skips the border transition, so the hover styles are final right away.
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const theme of THEMES) {
  test(`text colors reach 4.5:1 on the surface roles (${theme} theme)`, async ({
    page,
  }) => {
    await openPage(page, theme, "/404.html");

    for (const [surfaceToken, textTokens] of Object.entries(SURFACE_TEXT)) {
      const surface = parseOpaque(await resolveColor(page, surfaceToken), surfaceToken);
      for (const textToken of textTokens) {
        const text = parseOpaque(await resolveColor(page, textToken), textToken);
        expect
          .soft(contrast(text, surface), `${textToken} on ${surfaceToken}`)
          .toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      }
    }
  });

  test(`the selected gallery thumbnail stays marked while hovered (${theme} theme)`, async ({
    page,
  }) => {
    await openPage(page, theme, PRODUCT_PATH);
    const selected = page.locator('[data-product-thumb][aria-pressed="true"]');
    const pageColor = parseOpaque(
      await resolveColor(page, "--color-page-bg"),
      "--color-page-bg",
    );

    const readState = () =>
      selected.evaluate((thumbnail) => {
        const { backgroundColor, borderTopColor, boxShadow } =
          getComputedStyle(thumbnail);
        return { backgroundColor, borderTopColor, boxShadow };
      });

    const resting = await readState();
    await selected.hover();
    expect(await readState()).toEqual(resting);

    const border = parseOpaque(resting.borderTopColor, "selected border");
    const well = parseOpaque(resting.backgroundColor, "thumbnail background");
    expect(contrast(border, well)).toBeGreaterThanOrEqual(MIN_STATE_CONTRAST);
    expect(contrast(border, pageColor)).toBeGreaterThanOrEqual(MIN_STATE_CONTRAST);
  });
}
