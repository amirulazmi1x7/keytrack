import { expect, test } from "@playwright/test";

test("the start page loads with KeyTrack styling", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("KeyTrack");

  const heading = page.getByRole("heading", { name: "KeyTrack" });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS("color", "rgb(178, 30, 42)");
});
