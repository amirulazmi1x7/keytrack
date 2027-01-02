import { expect, test } from "@playwright/test";
import { withRoom } from "./database";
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

test("Home lists requests, pickups and spares, and counts them", async ({
  page,
}) => {
  await withRoom("109", async () => {
    await logIn(page, "desk@example.com");
    const requests = page.getByRole("region", { name: "Requests" });
    const rows = requests.getByRole("row");
    await expect(rows.nth(1)).toContainText("109");
    await expect(rows.nth(1)).toContainText("Priya N.");
    await expect(rows.nth(1)).toContainText("Emergency");
    await expect(requests).toContainText("New key is at the desk");

    await expect(
      page.getByRole("region", { name: "Ready for pickup" }),
    ).toContainText("Ogg 330");
    const spares = page.getByRole("region", { name: "Spare keys" });
    await expect(spares.getByRole("listitem").first()).toContainText("Overdue");
    await expect(requests).not.toContainText("Chadbourne");
  });
});

test("a request just sent shows on Home, whichever way the worker goes back", async ({
  page,
}) => {
  await withRoom("305", async () => {
    await logIn(page, "desk@example.com");
    const requests = page.getByRole("region", { name: "Requests" });
    const row = requests.getByRole("row").filter({ hasText: "305" });
    await expect(requests).toBeVisible();
    await expect(row).toHaveCount(0);

    await page.getByRole("link", { name: "New key request" }).click();
    await page.getByLabel("Name or student ID").fill("Ben Okafor");
    await page.getByRole("button", { name: /Ben Okafor/ }).click();
    await page.getByRole("radio", { name: "Lost key" }).check();
    await page.getByRole("button", { name: "Send to key shop" }).click();
    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(row).toContainText("Ben O.");
    await expect(
      page.getByRole("region", { name: "Spare keys" }),
    ).toContainText("Ogg 305");

    await page.goBack();
    await expect(page.getByLabel("Name or student ID")).toHaveValue("");
    await page.goForward();
    await expect(row).toContainText("Sent");
  });
});
