import { expect, test } from "@playwright/test";
import {
  addReturnedLockouts,
  openLoans,
  roomRequests,
  setSpareMissing,
  withRoom,
} from "./database";
import { hasLocalDatabase } from "./demo-login";
import { choose, problem, sent } from "./desk-form";

test.skip(!hasLocalDatabase, "needs the local database");

test("a locked out student borrows their spare, and no request is made", async ({
  page,
}) => {
  await withRoom("330", async () => {
    await choose(page, "Ivy Sandoval", "330");
    await page.getByRole("radio", { name: "Locked out" }).check();
    await expect(page.getByText("First loan this semester: free")).toBeVisible();
    await expect(page.getByText(/\(72 hours\)/)).toBeVisible();
    await expect(page.getByLabel(/Notes for the key shop/)).toHaveCount(0);
    await page.getByRole("button", { name: "Lend spare key" }).dblclick();

    await expect(sent(page)).toContainText("Spare key #4 lent to Ivy Sandoval");
    await expect(sent(page)).toContainText("Nothing was sent to the key shop");
    // Room 330 already had a request, and a loan to the roommate.
    expect(openLoans("330")).toEqual([
      "3 lost until pickup",
      "4 lockout with a due time",
    ]);
    expect(roomRequests("330")).toHaveLength(1);

    await page.keyboard.press("Escape");
    await expect(page.getByLabel("Name or student ID")).toBeFocused();
  });
});

test("a third loan shows a charge but can still be lent", async ({ page }) => {
  await withRoom("118", async () => {
    addReturnedLockouts("118", "Marcus Bell", 2);
    await choose(page, "Marcus Bell", "118");
    await page.getByRole("radio", { name: "Locked out" }).check();
    await expect(page.getByText("Third loan this semester: $XX")).toBeVisible();
    await expect(page.getByText(/This loan costs \$XX/)).toBeVisible();
    await page.getByRole("button", { name: "Lend spare key" }).click();
    await expect(sent(page)).toContainText("Spare key lent");
  });
});

test("a missing spare cannot be lent", async ({ page }) => {
  await withRoom("109", async () => {
    setSpareMissing("109", "Hannah Weiss");
    await choose(page, "Hannah Weiss", "109");
    await page.getByRole("radio", { name: "Locked out" }).check();
    await expect(page.getByText("Hannah’s spare key is missing")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Lend spare key" }),
    ).toBeDisabled();
  });
});

test("a spare lent by a coworker meanwhile is not lent twice", async ({
  page,
  browser,
}) => {
  await withRoom("305", async () => {
    const coworker = await (await browser.newContext()).newPage();
    for (const worker of [page, coworker]) {
      await choose(worker, "Ben Okafor", "305");
      await worker.getByRole("radio", { name: "Locked out" }).check();
    }
    await coworker.getByRole("button", { name: "Lend spare key" }).click();
    await expect(sent(coworker)).toBeVisible();
    await page.getByRole("button", { name: "Lend spare key" }).click();
    await expect(problem(page)).toContainText("This spare key is already out");
    await expect(page.getByText("Ben already has a spare key")).toBeVisible();
    expect(openLoans("305")).toEqual(["4 lockout with a due time"]);
    await coworker.context().close();
  });
});
