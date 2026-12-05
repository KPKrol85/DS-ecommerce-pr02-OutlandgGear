const { test, expect } = require("@playwright/test");

const LEGAL_ACCEPTANCE_KEY = "outlandGearLegalAcceptedAt";

test("preserves contact form values after a failed submission and retries successfully", async ({
  baseURL,
  context,
  page,
}) => {
  const values = {
    contactName: "Łucja Żak",
    contactEmail: "kontakt+qa@example.com",
    contactMessage: "Zażółć gęślą jaźń. Rozmiar=L&kolor=żółty + 25%?",
  };
  const expectedSubmission = {
    contentType: expect.stringMatching(/^application\/x-www-form-urlencoded(?:\s*;|$)/i),
    payload: Object.entries({ "form-name": "contact", ...values }).sort(),
  };
  const submissionURL = new URL("/", baseURL).href;
  const submissions = [];

  await page.addInitScript((key) => {
    window.localStorage.setItem(key, new Date().toISOString());
  }, LEGAL_ACCEPTANCE_KEY);

  await context.route("**/*", (route) => {
    const request = route.request();
    if (request.method() !== "POST") return route.continue();
    if (request.url() !== submissionURL) return route.abort();

    submissions.push({
      contentType: request.headers()["content-type"],
      payload: [...new URLSearchParams(request.postData())].sort(),
    });
    return route.fulfill({ status: submissions.length === 1 ? 503 : 200 });
  });

  const isSubmissionResponse = (response) =>
    response.url() === submissionURL && response.request().method() === "POST";

  await page.goto("/contact.html");
  const form = page.locator("[data-contact-form]");
  const status = form.locator("[data-form-status]");
  const submitButton = form.locator('button[type="submit"]');

  await expect(form).toHaveJSProperty("noValidate", true);
  const originalLabel = await submitButton.innerText();

  for (const [name, value] of Object.entries(values)) {
    await form.locator(`[name="${name}"]`).fill(value);
  }

  await test.step("Preserve the entered data and restore the submit button", async () => {
    const [response] = await Promise.all([
      page.waitForResponse(isSubmissionResponse),
      submitButton.click(),
    ]);

    expect(response.status()).toBe(503);
    await expect(status).toHaveText(
      "Nie udało się wysłać wiadomości. Sprawdź połączenie i spróbuj ponownie.",
    );
    await expect(status).toBeVisible();
    await expect(status).toHaveAttribute("data-state", "error");
    await expect(page).toHaveURL("/contact.html");
    await expect(submitButton).toBeEnabled();
    await expect(submitButton).toHaveAttribute("aria-busy", "false");
    await expect(submitButton).toHaveText(originalLabel);

    for (const [name, value] of Object.entries(values)) {
      await expect(form.locator(`[name="${name}"]`)).toHaveValue(value);
    }

    expect(submissions).toEqual([expectedSubmission]);
  });

  await test.step("Retry with the preserved data and show the confirmation", async () => {
    const [response] = await Promise.all([
      page.waitForResponse(isSubmissionResponse),
      submitButton.click(),
    ]);

    expect(response.status()).toBe(200);
    await expect(page).toHaveURL("/contact-confirmation.html");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Wiadomość została wysłana",
        exact: true,
      }),
    ).toBeVisible();
    expect(submissions).toEqual([expectedSubmission, expectedSubmission]);
  });
});
