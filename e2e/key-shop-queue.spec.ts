import { expect, test } from "@playwright/test";
import { withRoom } from "./database";
import { hasLocalDatabase, logIn } from "./demo-login";
import { choose, sent } from "./desk-form";

test.skip(!hasLocalDatabase, "needs the local database");

test("the key shop sees every hall, emergencies first, then the longest wait", async ({
  page,
}) => {
  await logIn(page, "keyshop@example.com");
  const rows = page.getByRole("table").getByRole("row");
  await expect(rows.nth(1)).toContainText("Ogg 109");
  await expect(rows.nth(1)).toContainText("Emergency");
  const text = (await page.getByRole("table").textContent()) ?? "";
  expect(text.indexOf("Chadbourne 410")).toBeGreaterThan(text.indexOf("Ogg 109"));
  expect(text.indexOf("Witte 742")).toBeGreaterThan(text.indexOf("Chadbourne 410"));
  // Ready for pickup is the desk's job now, and names are not needed here.
  expect(text).not.toContain("Ogg 330");
  expect(await page.content()).not.toContain("Priya");
});

test("the queue can be searched and filtered, and cleared again", async ({
  page,
}) => {
  await logIn(page, "keyshop@example.com");
  const rows = page.getByRole("table").getByRole("row");
  await page.getByLabel("Search room or request number").fill("#kr-1049");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toContainText("Chadbourne 410");

  await page.getByLabel("Hall").selectOption("Witte");
  await expect(page.getByText("No requests match.")).toBeVisible();
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(page.getByLabel("Search room or request number")).toBeFocused();
  await expect(rows.filter({ hasText: "Witte 742" })).toBeVisible();
  await expect(rows.filter({ hasText: "Chadbourne 410" })).toBeVisible();
});

test("a request the desk sends reaches the key shop", async ({
  page,
  browser,
}) => {
  await withRoom("305", async () => {
    await choose(page, "Ben Okafor", "305");
    await page.getByRole("radio", { name: "Broken key" }).check();
    await page.getByRole("radio", { name: "Fob does not work" }).check();
    await page.getByRole("button", { name: "Ask key shop to pick it up" }).click();
    await expect(sent(page)).toBeVisible();

    const keyShop = await (await browser.newContext()).newPage();
    await logIn(keyShop, "keyshop@example.com");
    const row = keyShop.getByRole("row").filter({ hasText: "Ogg 305" });
    await expect(row).toContainText("Broken key: fob does not work");
    await expect(row).toContainText("Today");
    await keyShop.context().close();
  });
});
