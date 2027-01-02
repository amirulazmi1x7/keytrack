import { expect, test } from "@playwright/test";
import { hasLocalDatabase, logIn } from "./demo-login";

test.skip(!hasLocalDatabase, "needs the local database");

test("a worker with two desks can switch, and the choice is kept", async ({
  page,
}) => {
  await logIn(page, "desk2@example.com");
  const toggle = page.getByRole("button", { name: /^Desk:/ });
  const menu = page.locator("#desk-menu");

  await toggle.click();
  await expect(page.getByText("Serves Barnard and Chadbourne")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Desks you cover")).toBeHidden();
  await expect(toggle).toBeFocused();

  // Works from either desk, and ends on Ogg, where the fake data starts.
  for (const desk of ["Chadbourne", "Ogg"]) {
    await toggle.click();
    await menu.getByRole("button", { name: `${desk} ` }).click();
    const heading = page.getByRole("heading", { name: `${desk} Front Desk` });
    await expect(heading).toBeVisible();
    await expect(page.getByText("Desks you cover")).toBeHidden();
    await page.reload();
    await expect(heading).toBeVisible();
  }
});

test("a worker with one desk sees no switcher", async ({ page }) => {
  await logIn(page, "desk@example.com");
  await expect(
    page.getByRole("heading", { name: "Ogg Front Desk" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Desk:/ })).toHaveCount(0);
});
