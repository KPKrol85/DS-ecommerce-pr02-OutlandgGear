const { test, expect } = require("@playwright/test");

const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";
const THEME_STORAGE_KEY = "outlandgear-theme";
const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

const TOGGLE_STATES = {
  light: {
    pressed: "false",
    status: "Jasny",
    label: "Przełącz na ciemny motyw",
  },
  dark: {
    pressed: "true",
    status: "Ciemny",
    label: "Przełącz na jasny motyw",
  },
};

const changeSystemColorScheme = async (page, colorScheme) => {
  const change = await page.evaluateHandle((query) => {
    const observation = { matches: null };
    window.matchMedia(query).addEventListener(
      "change",
      ({ matches }) => {
        // Animation frame callbacks run after synchronous media-query change handlers.
        window.requestAnimationFrame(() => {
          observation.matches = matches;
        });
      },
      { once: true },
    );
    return observation;
  }, DARK_SCHEME_QUERY);

  try {
    await page.emulateMedia({ colorScheme });
    await expect
      .poll(() => change.evaluate(({ matches }) => matches), {
        message: `Wait for the system color scheme to change to ${colorScheme}`,
      })
      .toBe(colorScheme === "dark");
  } finally {
    await change.dispose();
  }
};

test("follows the system theme until a manual choice is saved", async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem(key, new Date().toISOString());
  }, LEGAL_ACCEPTANCE_KEY);
  await page.emulateMedia({ colorScheme: "light" });

  const toggles = page.locator("[data-theme-toggle]");
  const desktopToggle = page.locator(".site-nav__actions [data-theme-toggle]");
  const drawerToggle = page.locator("[data-nav-drawer] [data-theme-toggle]");

  const expectThemeState = async (theme, storedTheme) => {
    const { pressed, status, label } = TOGGLE_STATES[theme];

    await expect(toggles).toHaveCount(2);
    for (const toggle of [desktopToggle, drawerToggle]) {
      // The runtime sets data-theme-active when it synchronizes the controls.
      await expect(toggle).toHaveAttribute("data-theme-active", theme);
      await expect(toggle).toHaveAttribute("aria-pressed", pressed);
      await expect(toggle).toHaveAttribute("aria-label", label);
      await expect(toggle.locator("[data-theme-toggle-status]")).toHaveText(status);
    }

    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect
      .poll(() =>
        page.evaluate((key) => window.localStorage.getItem(key), THEME_STORAGE_KEY),
      )
      .toBe(storedTheme);
  };

  await test.step("Initialize from the light system preference", async () => {
    await page.goto("/");
    await expectThemeState("light", null);
  });

  await test.step("Follow a change to the dark system preference", async () => {
    await changeSystemColorScheme(page, "dark");
    await expectThemeState("dark", null);
  });

  await test.step("Save a conflicting light theme using the desktop toggle", async () => {
    await desktopToggle.click();
    await expectThemeState("light", "light");
  });

  await test.step("Keep the saved theme through changes to light and dark", async () => {
    await changeSystemColorScheme(page, "light");
    await expectThemeState("light", "light");
    await changeSystemColorScheme(page, "dark");
    await expectThemeState("light", "light");
  });

  await test.step("Restore the saved theme on reload with a dark system preference", async () => {
    await page.reload();
    expect(
      await page.evaluate((query) => window.matchMedia(query).matches, DARK_SCHEME_QUERY),
    ).toBe(true);
    await expectThemeState("light", "light");
  });
});
