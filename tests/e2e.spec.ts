import { expect, test } from "@playwright/test";

test.describe("TreuhandAPI E2E Verification", () => {
  test("desktop escrow enforces illegal transitions, releases split payout & updates ledger", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByText("TreuhandAPI")).toBeVisible();

    // Illegal skip FUNDED -> SETTLED should trigger State Guard Alert
    await page.getByTestId("transition-SETTLED").click();
    await expect(page.getByTestId("state-guard-alert")).toBeVisible();

    // Legal progression: FUNDED -> IN_REVIEW -> RELEASED
    await page.getByTestId("transition-IN_REVIEW").click();
    await page.getByTestId("transition-RELEASED").click();
    await expect(page.getByTestId("active-deal-status")).toHaveText("RELEASED");
    await expect(page.getByTestId("journal-entries")).toContainText("8400 · Plattform-Provision");
    await page.waitForTimeout(250);

    await page.screenshot({
      path: "C:/Users/MAS DIVO/.gemini/antigravity/brain/b94612c1-252e-4d5e-b181-aa368d0d4f55/treuhand_desktop_verified.png",
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test("mobile 390x844 has zero horizontal overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    await page.screenshot({
      path: "C:/Users/MAS DIVO/.gemini/antigravity/brain/b94612c1-252e-4d5e-b181-aa368d0d4f55/treuhand_mobile_verified.png",
    });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });
});
