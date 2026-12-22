import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Fails on serious or critical WCAG 2.x A/AA violations, listing them. */
async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
  expect(blocking).toEqual([]);
}

test.describe("storefront", () => {
  test("home renders in each locale, Arabic right-to-left", async ({ page }) => {
    for (const [locale, dir] of [
      ["en", "ltr"],
      ["fr", "ltr"],
      ["ar", "rtl"],
    ] as const) {
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator("h1").first()).toBeVisible();
    }
  });

  test("guest buys a product with a test card", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/en/shop");
    await page.getByRole("main").getByRole("link").filter({ hasText: /MAD/ }).first().click();
    await expect(page).toHaveURL(/\/en\/p\//, { timeout: 15_000 });

    await page
      .getByRole("radiogroup", { name: "Size" })
      .getByRole("radio", { disabled: false })
      .first()
      .click();
    await page.getByRole("button", { name: "Add to bag" }).click();
    const bag = page.getByRole("dialog");
    await expect(bag.getByRole("list", { name: "Items in your bag" })).toBeVisible();
    await bag.getByRole("link", { name: /checkout/i }).click();

    await expect(page).toHaveURL(/\/en\/checkout/, { timeout: 15_000 });
    await page.getByLabel("Email").fill("guest@example.test");
    await page.getByLabel("Full name").fill("Test Guest");
    await page.getByLabel("Address", { exact: true }).fill("12 Rue de Test");
    await page.getByLabel("City").fill("Casablanca");
    await page.getByLabel("Phone").fill("+212600000000");
    await page.getByRole("button", { name: "Fill in a test card" }).click();
    await page.getByLabel("Name on card").fill("Test Guest");
    await page.getByRole("button", { name: /^Pay / }).click();

    await expect(page).toHaveURL(/\/en\/orders\/NR-\d+/, { timeout: 30_000 });
    await expect(page.getByText(/NR-\d+/).first()).toBeVisible();
  });

  test("an account's bag follows it to another browser, until it is deleted", async ({
    page,
    browser,
  }) => {
    test.setTimeout(60_000);
    const email = `e2e-${Date.now()}@example.test`;
    const password = crypto.randomUUID();
    await page.goto("/en/sign-up");
    await page.getByLabel("Full name").fill("Test Shopper");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Create an account" }).click();
    await expect(page).toHaveURL(/\/en\/account/, { timeout: 15_000 });

    await page.goto("/en/p/leather-belt"); // one size: nothing to pick
    await page.getByRole("button", { name: "Add to bag" }).click();
    await expect(page.getByRole("dialog").getByRole("listitem")).toHaveCount(1);

    const other = await browser.newContext();
    const elsewhere = await other.newPage();
    await elsewhere.goto("/en/sign-in");
    await elsewhere.getByLabel("Email").fill(email);
    await elsewhere.getByLabel("Password").fill(password);
    await elsewhere.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(elsewhere).toHaveURL(/\/en\/account/, { timeout: 15_000 });
    await elsewhere.goto("/en/cart");
    await expect(
      elsewhere
        .getByRole("main")
        .getByText(/leather belt/i)
        .first(),
    ).toBeVisible();
    await other.close();

    // Deleting the account needs the password, and ends the session.
    await page.goto("/en/account");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByLabel("Your password").fill("not-the-password");
    await page.getByRole("button", { name: "Delete for good" }).click();
    await expect(page.getByText("That isn’t your password.")).toBeVisible();
    await page.getByLabel("Your password").fill(password);
    await page.getByRole("button", { name: "Delete for good" }).click();
    await expect(page).toHaveURL(/\/en\/sign-in/, { timeout: 15_000 });
  });

  test("unknown pages show the localized 404", async ({ page }) => {
    await page.goto("/fr/nothing-here");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("meta[name=robots]").first()).toHaveAttribute("content", /noindex/);
  });
});

test.describe("back office", () => {
  test("demo admin reaches the dashboard", async ({ page }) => {
    await page.goto("/en/sign-in?next=/admin");
    await page.getByRole("button", { name: /Demo admin/ }).click();
    await expect(page).toHaveURL(/\/en\/admin$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Revenue per day" })).toBeVisible();
  });
});

test.describe("accessibility (axe, WCAG 2.1 AA)", () => {
  for (const path of [
    "/en",
    "/en/shop",
    "/en/p/drawstring-linen-trousers",
    "/ar/p/drawstring-linen-trousers",
    "/en/cart",
    "/en/sign-in",
    "/en/help/shipping",
    "/en/about",
    "/en/privacy",
    "/ar/privacy",
  ]) {
    test(path, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectAccessible(page);
    });
  }
});

test("SEO: canonical, hreflang, JSON-LD, sitemap", async ({ page, request }) => {
  await page.goto("/fr/p/drawstring-linen-trousers");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    /\/fr\/p\/drawstring-linen-trousers$/,
  );
  await expect(page.locator("link[rel=alternate][hreflang=ar]")).toHaveCount(1);
  const jsonLd = await page.locator("script[type='application/ld+json']").allTextContents();
  expect(jsonLd.map((s) => JSON.parse(s)["@type"])).toEqual(
    expect.arrayContaining(["Product", "BreadcrumbList"]),
  );
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain("/ar/help/shipping");
});
