import { expect, test } from "@playwright/test";

const CORE_ROUTES = [
  "/",
  "/prep",
  "/prep/previous-papers",
  "/photo-resizer",
  "/omr-generator",
  "/typing-simulator",
  "/mpsc-cut-offs",
  "/mpsc-booklist",
  "/eligibility-calculator",
];

const SMOKE_ROUTES = new Set(["/", "/prep", "/prep/previous-papers"]);

test.describe("MPSC.ai baseline regression", () => {
  for (const route of CORE_ROUTES) {
    const tag = SMOKE_ROUTES.has(route) ? "@smoke" : "@regression";
    test(`renders ${route} cleanly without runtime errors or horizontal overflow ${tag}`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));
      if (route === "/") {
        page.on("console", (msg) => {
          if (msg.type() === "error") consoleErrors.push(msg.text());
        });
      }

      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBeLessThan(400);

      // Primary heading should be visible
      await expect(page.locator("h1").first()).toBeVisible();

      // Guard against horizontal overflow on mobile (360px/390px) and desktop
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(hasOverflow, `Horizontal overflow detected on ${route}`).toBe(false);

      expect(pageErrors, `Uncaught page errors on ${route}`).toEqual([]);
      expect(consoleErrors, `Console errors on ${route}`).toEqual([]);
    });
  }

  test("homepage exposes core tool links @smoke", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const expectedPaths = [
      "/prep",
      "/prep/previous-papers",
      "/photo-resizer",
      "/omr-generator",
      "/typing-simulator",
      "/mpsc-cut-offs",
      "/mpsc-booklist",
      "/eligibility-calculator",
    ];

    for (const href of expectedPaths) {
      await expect(page.locator(`a[href="${href}"]`).first()).toBeAttached();
    }
  });

  test("navbar keeps MPSC Prep link across tool pages @regression", async ({ page }) => {
    for (const route of ["/", "/photo-resizer", "/mpsc-cut-offs", "/prep"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator('header nav a[href="/prep"]')).toBeAttached();
    }
  });

  test("navbar renders auth button on desktop and inside mobile drawer @smoke", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const viewport = page.viewportSize();

    if (viewport && viewport.width >= 1024) {
      await expect(
        page
          .locator(
            'header a[href^="/auth/login"], header button[aria-label^="Account menu"], header form[action="/api/auth/signout"]'
          )
          .first()
      ).toBeVisible();
    } else {
      await page.waitForLoadState("load");
      const toggleBtn = page.getByRole("button", { name: "Toggle Menu" });
      const drawer = page.locator("#mobile-navigation-drawer");
      await expect(async () => {
        if ((await toggleBtn.getAttribute("aria-expanded")) !== "true") {
          await toggleBtn.click();
        }
        await expect(drawer).toBeVisible({ timeout: 500 });
      }).toPass({ timeout: 10_000 });
      await expect(
        drawer.locator('a[href^="/auth/login"], form[action="/api/auth/signout"]').first()
      ).toBeVisible();
    }
  });

  test("navbar Free Tools dropdown, /prep workspace nav, and /prep/sample SEO smoke @smoke", async ({
    page,
    request,
  }) => {
    await page.goto("/prep", { waitUntil: "load" });
    const viewport = page.viewportSize();

    if (viewport && viewport.width >= 1024) {
      await expect(
        page.getByRole("complementary", { name: "Prep Workspace Sidebar" })
      ).toBeVisible();
      const toolsBtn = page.getByRole("button", { name: /Free Tools/i });
      const photoResizerItem = page.getByRole("menuitem", {
        name: "Photo Resizer",
      });
      await expect(async () => {
        if (!(await photoResizerItem.isVisible().catch(() => false))) {
          await toolsBtn.click();
        }
        await expect(photoResizerItem).toBeVisible({ timeout: 500 });
      }).toPass({ timeout: 10_000 });
    } else {
      await expect(
        page.getByRole("navigation", { name: "MPSC Prep Navigation" })
      ).toBeVisible();
    }

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    if (!robotsText.includes("Disallow: /\n")) {
      expect(robotsText).toContain("Allow: /prep/sample");
      expect(robotsText).toContain("Disallow: /prep/profile");
    }

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("/prep/sample");
  });

  test("homepage interactive 5-Q hero widget and Start 15-Min Free Mock CTA @smoke", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "load" });

    const sampleCta = page
      .getByRole("link", { name: /Start 15-Min Free Mock/i })
      .first();
    await expect(sampleCta).toBeVisible();
    await expect(sampleCta).toHaveAttribute("href", "/prep/sample");

    const quizCard = page.getByTestId("hero-mini-quiz-question");
    if (await quizCard.isVisible().catch(() => false)) {
      const enBtn = quizCard.getByRole("button", { name: "EN", exact: true });
      const mrBtn = quizCard.getByRole("button", { name: "MR", exact: true });
      await expect(async () => {
        if ((await enBtn.getAttribute("aria-pressed")) !== "true") {
          await enBtn.click();
        }
        await expect(enBtn).toHaveAttribute("aria-pressed", "true", {
          timeout: 500,
        });
      }).toPass({ timeout: 10_000 });
      await mrBtn.click();
      await expect(mrBtn).toHaveAttribute("aria-pressed", "true");

      const firstOption = quizCard.locator("div.space-y-2 button").first();
      await firstOption.click();
      const statusBanner = quizCard.getByRole("status");
      await expect(statusBanner).toBeVisible();
      await expect(statusBanner).toContainText(/(\+1\.0|-0\.25)/);

      await quizCard.getByRole("button", { name: /Next Question/i }).click();
      await expect(quizCard.getByText(/Question 2 of 5/i)).toBeVisible();
    } else {
      await expect(page.getByTestId("hero-mini-quiz-fallback")).toBeVisible();
    }
  });
});
