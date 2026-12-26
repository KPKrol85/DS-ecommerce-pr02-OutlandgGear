const { test, expect } = require("@playwright/test");

const THEMES = ["light", "dark"];
const VARIANTS = ["default", "bestseller", "eco", "new", "limited"];
const MIN_CONTRAST = 4.5;

// Together these cover every place a badge is rendered. The filtered catalog
// views guarantee that each variant also appears on a product image.
const PAGES = [
  { path: "/", ready: ".product-card__badge" },
  ...["Bestseller", "New", "Eco", "Limited"].map((badge) => ({
    path: `/catalog.html?badges=${badge}`,
    ready: `.product-card__badge.badge--${badge.toLowerCase()}`,
  })),
  { path: "/produkt/outland-thermal-core-075l/", ready: "[data-product-stock]" },
  { path: "/komplety/weekend-w-gorach/", ready: "[data-kit-label]" },
];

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

// Computed colors come back as rgb() only when they are fully opaque.
const parseOpaque = (value) =>
  value
    .match(/^rgb\((\d+), (\d+), (\d+)\)$/)
    ?.slice(1)
    .map(Number);

const readBadges = (page) =>
  page.locator(".badge").evaluateAll((badges) =>
    badges.map((badge) => {
      let opacity = 1;
      for (let node = badge; node; node = node.parentElement) {
        opacity *= Number(getComputedStyle(node).opacity);
      }
      const { color, backgroundColor } = getComputedStyle(badge);
      return {
        text: badge.textContent.trim(),
        variant: badge.className.match(/badge--([a-z]+)/)?.[1] ?? "default",
        color,
        backgroundColor,
        opacity,
      };
    }),
  );

// An opaque badge hides whatever is behind it, so the contrast between its own
// two colors holds over any product image.
for (const theme of THEMES) {
  test(`badges reach 4.5:1 on an opaque background (${theme} theme)`, async ({
    page,
  }) => {
    await page.addInitScript((themeName) => {
      window.localStorage.setItem("outlandgear-theme", themeName);
    }, theme);

    const colorPairs = new Map(VARIANTS.map((variant) => [variant, new Set()]));

    for (const { path, ready } of PAGES) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.locator(ready).first()).toBeVisible();

      for (const badge of await readBadges(page)) {
        const label = `${badge.variant} badge "${badge.text}" on ${path}`;
        const color = parseOpaque(badge.color);
        const background = parseOpaque(badge.backgroundColor);

        expect(colorPairs.has(badge.variant), `${label} is a covered variant`).toBe(true);
        expect(color, `${label} has an opaque text color`).toBeDefined();
        expect(background, `${label} has an opaque background`).toBeDefined();
        expect(badge.opacity, `${label} is not faded`).toBe(1);
        expect
          .soft(contrast(color, background), label)
          .toBeGreaterThanOrEqual(MIN_CONTRAST);

        colorPairs.get(badge.variant).add(`${badge.color} on ${badge.backgroundColor}`);
      }
    }

    for (const [variant, pairs] of colorPairs) {
      expect
        .soft([...pairs], `${variant} badge looks the same everywhere`)
        .toHaveLength(1);
    }
  });
}
