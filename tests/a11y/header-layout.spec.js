const { test, expect } = require("@playwright/test");

const DEFAULT_FONT = 16;
// From the narrowest supported phone to ultrawide screens, with both sides of every
// viewport breakpoint.
const WIDTHS = [
  320, 375, 479, 480, 768, 1039, 1040, 1139, 1140, 1280, 1440, 1920, 2560, 3440,
];
// The default size, the two larger Chromium presets, and 200%. The page container stops
// growing at 1200px, so from 24px the full navigation has no room at any width.
const FONT_SIZES = [
  { fontSize: DEFAULT_FONT, fullFrom: 1040 },
  { fontSize: 20, fullFrom: 1280 },
  { fontSize: 24, fullFrom: Infinity },
  { fontSize: 32, fullFrom: Infinity },
];
const PAGES = ["/", "/catalog.html", "/produkt/outland-thermal-core-075l/", "/cart.html"];
// Viewports on both sides of the navigation breakpoint at the default font size.
const COMPACT = { width: 1000, height: 800 };
const FULL = { width: 1280, height: 800 };

// Rounding can move an edge by a fraction of a pixel.
const TOLERANCE = 0.5;

const openPage = async (page, path = "/", theme = "light") => {
  await page.addInitScript((themeName) => {
    window.localStorage.setItem("outlandgear-theme", themeName);
    window.localStorage.setItem("outlandGearLegalAcceptedAt", new Date().toISOString());
  }, theme);
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};

// The browser font-size setting: rem units follow it, unlike page zoom.
const openFontSession = async (page) => {
  const session = await page.context().newCDPSession(page);
  return (fontSize) =>
    session.send("Page.setFontSizes", { fontSizes: { standard: fontSize } });
};

const navToggle = (page) => page.locator("[data-nav-toggle]");
const searchToggle = (page) => page.locator("[data-search-toggle]");
const searchInput = (page) => page.locator("[data-search-input]");
const categories = (page) => page.locator("[data-dropdown-toggle]");
const drawer = (page) => page.locator("[data-nav-drawer]");

// Measures the visible controls together with the text inside them, because a box that
// shrinks leaves its text on top of the next control.
const readHeader = (page) =>
  page.evaluate((tolerance) => {
    const isShown = (element) => element.getClientRects().length > 0;
    const readTextLines = (element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const lines = [];
      while (walker.nextNode()) {
        if (walker.currentNode.parentElement.closest(".visually-hidden")) continue;
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        lines.push(...range.getClientRects());
      }
      return lines;
    };
    const row = document.querySelector(".site-header__top");
    const bounds = row.getBoundingClientRect();
    const items = [
      ...row.querySelectorAll(
        ".logo, .search input, .search button, .nav-toggle, .dropdown__toggle, .site-nav__link, .site-nav__actions .btn",
      ),
    ]
      .filter(isShown)
      .map((element) => {
        const box = element.getBoundingClientRect();
        const parts = [box, ...readTextLines(element)];
        return {
          name: element.getAttribute("aria-label") || element.textContent.trim(),
          left: Math.min(...parts.map(({ left }) => left)),
          right: Math.max(...parts.map(({ right }) => right)),
          top: box.top,
          bottom: box.bottom,
          middle: (box.top + box.bottom) / 2,
        };
      });
    const overlaps = items.flatMap((first, index) =>
      items
        .slice(index + 1)
        .filter(
          (second) =>
            Math.min(first.right, second.right) - Math.max(first.left, second.left) >
              tolerance &&
            Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) >
              tolerance,
        )
        .map((second) => `${first.name} / ${second.name}`),
    );
    const wrapped = [
      ...row.querySelectorAll(".logo__text, .dropdown__toggle, .site-nav > a"),
    ]
      .filter(isShown)
      .filter((element) => {
        const tops = readTextLines(element).map(({ top }) => Math.round(top));
        return new Set(tops).size > 1;
      })
      .map((element) => element.textContent.trim());
    const middles = items.map(({ middle }) => middle);

    return {
      overlaps,
      wrapped,
      outside: items
        .filter(
          ({ left, right }) =>
            left < bounds.left - tolerance || right > bounds.right + tolerance,
        )
        .map(({ name }) => name),
      isOneRow: Math.max(...middles) - Math.min(...middles) < 2,
      hasFullNavigation: isShown(document.querySelector(".site-nav")),
      hasMenuButton: isShown(document.querySelector("[data-nav-toggle]")),
      hasSearchButton: isShown(document.querySelector("[data-search-toggle]")),
      hasSearchField: isShown(document.querySelector("[data-search-form]")),
    };
  }, TOLERANCE);

const expectIntactHeader = (header, label) => {
  expect.soft(header.overlaps, `${label}: overlapping controls`).toEqual([]);
  expect.soft(header.outside, `${label}: controls outside the container`).toEqual([]);
  expect.soft(header.wrapped, `${label}: wrapped labels`).toEqual([]);
};

const expectClosedPanels = async (page) => {
  await expect(drawer(page)).toBeHidden();
  await expect(drawer(page)).toHaveAttribute("aria-hidden", "true");
  await expect(navToggle(page)).toHaveAttribute("aria-expanded", "false");
  await expect(searchToggle(page)).toHaveAttribute("aria-expanded", "false");
  await expect(categories(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#nav-categories")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("body")).not.toHaveClass(/nav-drawer-open/);
};

for (const { fontSize, fullFrom } of FONT_SIZES) {
  test(`the header fits its container with ${fontSize}px text at every width`, async ({
    page,
  }) => {
    const setFontSize = await openFontSession(page);
    await setFontSize(fontSize);
    await openPage(page);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const header = await readHeader(page);
      const label = `${width}px`;
      const isFull = width >= fullFrom;

      expectIntactHeader(header, label);
      expect.soft(header.hasFullNavigation, `${label}: navigation`).toBe(isFull);
      expect.soft(header.hasSearchField, `${label}: search field`).toBe(isFull);
      expect.soft(header.hasMenuButton, `${label}: menu button`).toBe(!isFull);
      expect.soft(header.hasSearchButton, `${label}: search button`).toBe(!isFull);
      if (width >= 768) {
        expect.soft(header.isOneRow, `${label}: one row`).toBe(true);
      }
    }
  });
}

for (const theme of ["light", "dark"]) {
  test(`the shared header stays intact with enlarged text on every page type (${theme} theme)`, async ({
    page,
  }) => {
    const setFontSize = await openFontSession(page);
    await setFontSize(24);

    for (const path of PAGES) {
      await test.step(path, async () => {
        await openPage(page, path, theme);
        expectIntactHeader(await readHeader(page), path);
        await expect(navToggle(page)).toBeVisible();

        await page.evaluate(() => window.scrollTo(0, 300));
        await expect(page.locator(".site-header")).toHaveClass(/is-shrunk/);
        expectIntactHeader(await readHeader(page), `${path} after scrolling`);
        expect
          .soft(
            await page
              .locator(".site-header")
              .evaluate((element) => element.getBoundingClientRect().top),
            `${path}: sticky position`,
          )
          .toBe(0);
      });
    }
  });
}

test("the compact header keeps every destination and control with 200% text", async ({
  page,
}) => {
  const setFontSize = await openFontSession(page);
  await setFontSize(32);
  await openPage(page);

  const readDestinations = (selector) =>
    page
      .locator(selector)
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  const drawerDestinations = await readDestinations("[data-nav-drawer] a[href]");
  expect(drawerDestinations).toEqual(
    expect.arrayContaining(await readDestinations(".site-nav a[href]")),
  );
  await expect(page.locator('.site-nav__actions a[href="cart.html"]')).toBeVisible();

  await test.step("Operate the drawer from the keyboard", async () => {
    const close = drawer(page).locator("[data-nav-close]");
    const theme = drawer(page).locator("[data-theme-toggle]");
    await navToggle(page).press("Enter");
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(theme).toBeFocused();
    await expect(theme).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(navToggle(page)).toBeFocused();
    await expectClosedPanels(page);
  });

  await test.step("Close the search panel with Escape and an outside click", async () => {
    await searchToggle(page).press("Enter");
    await expect(searchInput(page)).toBeFocused();
    await expect(searchToggle(page)).toHaveAttribute("aria-expanded", "true");
    expectIntactHeader(await readHeader(page), "open search panel");
    await page.keyboard.press("Escape");
    await expect(searchToggle(page)).toBeFocused();
    await expect(searchInput(page)).toBeHidden();

    await searchToggle(page).press("Enter");
    await expect(searchInput(page)).toBeFocused();
    await page.locator("main").click({ position: { x: 5, y: 300 } });
    await expect(searchInput(page)).toBeHidden();
    await expectClosedPanels(page);
  });

  await test.step("Submit a search", async () => {
    await searchToggle(page).press("Enter");
    await expect(searchInput(page)).toBeFocused();
    await page.keyboard.type("namiot");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/catalog\.html\?q=namiot$/);
  });
});

test.describe("layout changes", () => {
  test("an open drawer closes and hands the focus to the full navigation", async ({
    page,
  }) => {
    await page.setViewportSize(COMPACT);
    await openPage(page);
    await navToggle(page).press("Enter");
    await expect(drawer(page).locator("[data-nav-close]")).toBeFocused();

    await page.setViewportSize(FULL);
    await expect(categories(page)).toBeFocused();
    await expectClosedPanels(page);
    await page.keyboard.press("Enter");
    await expect(categories(page)).toHaveAttribute("aria-expanded", "true");
  });

  test("an open search panel becomes the full search field and keeps the query", async ({
    page,
  }) => {
    await page.setViewportSize(COMPACT);
    await openPage(page);
    await searchToggle(page).press("Enter");
    await expect(searchInput(page)).toBeFocused();
    await page.keyboard.type("namiot");

    await page.setViewportSize(FULL);
    await expect(searchToggle(page)).toBeHidden();
    await expect(searchInput(page)).toBeFocused();
    await expect(searchInput(page)).toHaveValue("namiot");
    await expectClosedPanels(page);

    await page.setViewportSize(COMPACT);
    await expect(searchToggle(page)).toBeFocused();
    await expect(searchInput(page)).toBeHidden();
    await expectClosedPanels(page);
  });

  test("an open category menu closes and hands the focus to the menu button", async ({
    page,
  }) => {
    await page.setViewportSize(FULL);
    await openPage(page);
    await categories(page).press("Enter");
    await page.locator("#nav-categories a").nth(1).focus();

    await page.setViewportSize(COMPACT);
    await expect(navToggle(page)).toBeFocused();
    await expectClosedPanels(page);

    await page.setViewportSize(FULL);
    await expect(page.locator("#nav-categories")).toBeHidden();
  });

  test("a control that stays visible keeps the focus", async ({ page }) => {
    await page.setViewportSize(FULL);
    await openPage(page);
    const cart = page.locator('.site-nav__actions a[href="cart.html"]');
    await cart.focus();

    await page.setViewportSize(COMPACT);
    await expect(navToggle(page)).toBeVisible();
    await expect(cart).toBeFocused();
  });

  test("the font size alone switches the layout of an open page", async ({ page }) => {
    const setFontSize = await openFontSession(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPage(page);
    await categories(page).press("Enter");
    await expect(page.locator("#nav-categories")).toBeVisible();

    await setFontSize(32);
    await expect(navToggle(page)).toBeFocused();
    await expectClosedPanels(page);
    expectIntactHeader(await readHeader(page), "enlarged text");
    await page.keyboard.press("Enter");
    await expect(drawer(page)).toBeVisible();

    await setFontSize(DEFAULT_FONT);
    await expect(categories(page)).toBeFocused();
    await expectClosedPanels(page);
    expectIntactHeader(await readHeader(page), "default text");
  });
});

test.describe("low viewports", () => {
  for (const { width, height, fontSize } of [
    { width: 667, height: 375, fontSize: DEFAULT_FONT },
    { width: 667, height: 375, fontSize: 24 },
    { width: 480, height: 320, fontSize: 32 },
  ]) {
    test(`the search panel and the drawer stay reachable at ${width}x${height} with ${fontSize}px text`, async ({
      page,
    }) => {
      const setFontSize = await openFontSession(page);
      await setFontSize(fontSize);
      await page.setViewportSize({ width, height });
      await openPage(page);

      const submit = page.locator("[data-search-form] button");
      await searchToggle(page).press("Enter");
      await expect(searchInput(page)).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(submit).toBeFocused();
      await expect(submit).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");

      await navToggle(page).press("Enter");
      await page.keyboard.press("Shift+Tab");
      const last = drawer(page).locator("[data-theme-toggle]");
      await expect(last).toBeFocused();
      await expect(last).toBeInViewport({ ratio: 1 });
    });
  }

  test("the header leaves most of a low viewport to the page", async ({ page }) => {
    const setFontSize = await openFontSession(page);
    await openPage(page);
    const readCoverage = () =>
      page.evaluate(() => {
        window.scrollTo({ top: 600, behavior: "instant" });
        const { bottom } = document.querySelector(".site-header").getBoundingClientRect();
        return Math.max(bottom, 0) / window.innerHeight;
      });

    for (const { width, height, fontSize } of [
      { width: 667, height: 375, fontSize: DEFAULT_FONT },
      { width: 667, height: 375, fontSize: 24 },
      { width: 480, height: 320, fontSize: 32 },
      { width: 1440, height: 400, fontSize: 32 },
    ]) {
      await setFontSize(fontSize);
      await page.setViewportSize({ width, height });
      const coverage = await readCoverage();
      const label = `${width}x${height} with ${fontSize}px text`;
      expect.soft(coverage, label).toBeLessThan(0.5);
      if (fontSize === DEFAULT_FONT) {
        expect.soft(coverage, `${label}: sticky header`).toBeGreaterThan(0);
      }
    }
  });
});
