import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-375", width: 375, height: 812 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

test.describe("Homepage Group C Spotlight & Custom PYQ Drill Builder @smoke", () => {
  for (const vp of VIEWPORTS) {
    test(`renders alternating bands without horizontal overflow at ${vp.width}px`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/", { waitUntil: "load" });

      // Section A: Group C Prelims Spotlight
      await expect(
        page.getByRole("heading", {
          name: "6 Official Papers. Measure Your True Score.",
        })
      ).toBeVisible();
      await expect(page.getByText("TARGET EXAM: 24 JAN 2027")).toBeVisible();

      for (const year of [2018, 2019, 2021, 2022, 2024, 2025]) {
        await expect(
          page.getByRole("link", {
            name: new RegExp(`MPSC Group C Prelims ${year}`, "i"),
          })
        ).toBeVisible();
      }

      // Section B: Custom PYQ Drill Builder
      const drillHeading = page.getByRole("heading", {
        name: "Build Your Custom PYQ Drill",
      });
      await drillHeading.scrollIntoViewIfNeeded();
      await expect(drillHeading).toBeVisible();
      await expect(
        page.getByTestId("home-custom-drill-match-count")
      ).toBeVisible();
      await expect(page.getByText(/4\. Question Count/i)).toHaveCount(1);

      // Existing sections preserved in order
      await expect(
        page.getByRole("heading", { name: "Everything You Need to Crack MPSC" })
      ).toBeAttached();
      await expect(
        page.getByRole("heading", { name: "Free MPSC Utilities" })
      ).toBeAttached();

      // Verify zero horizontal scroll
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow at ${vp.width}px`
      ).toBeLessThanOrEqual(overflow.clientWidth + 1);

      if (vp.width >= 1280) {
        const drillBox = await page
          .getByTestId("home-custom-drill-section")
          .boundingBox();
        expect(drillBox).not.toBeNull();
        // Fits comfortably within a single desktop viewport alongside the 64px navbar
        expect(drillBox!.height).toBeLessThanOrEqual(660);
      }

      expect(pageErrors, `Uncaught page errors at ${vp.width}px`).toEqual([]);
      expect(consoleErrors, `Console errors at ${vp.width}px`).toEqual([]);
    });
  }

  test("updates match count and pre-loaded custom practice URL interactively", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "load" });

    const drillHeading = page.getByRole("heading", {
      name: "Build Your Custom PYQ Drill",
    });
    await drillHeading.scrollIntoViewIfNeeded();

    const matchCountEl = page.getByTestId("home-custom-drill-match-count");
    const initialText = await matchCountEl.textContent();

    await page.getByRole("button", { name: "2025", exact: true }).click();
    await page.getByRole("button", { name: /Polity/i }).click();
    await page.getByRole("button", { name: "10", exact: true }).click();
    await page.getByRole("button", { name: "English", exact: true }).click();

    await expect(matchCountEl).not.toHaveText(initialText ?? "");

    const cta = page.getByRole("link", {
      name: /Build Combined Custom Drill/i,
    });
    await expect(cta).toHaveAttribute(
      "href",
      /\/prep\/custom-practice\?.*years=2025.*subjects=Polity.*count=10.*lang=en/
    );
  });
});
