import { expect, test, type Page } from "@playwright/test";
import {
  lastNote,
  openLoans,
  roomRequests,
  setSpareMissing,
  withRoom,
} from "./database";
import { hasLocalDatabase, logIn } from "./demo-login";

test.skip(!hasLocalDatabase, "needs the local database");

async function choose(page: Page, name: string, room: string) {
  await logIn(page, "desk@example.com");
  await page.getByRole("link", { name: "New" }).click();
  await page.getByLabel("Name or student ID").fill(name);
  await page
    .getByRole("button", { name: new RegExp(`${name}.*Room ${room}`) })
    .click();
}

// Inside main: Next.js keeps an alert of its own outside it.
const problem = (page: Page) => page.getByRole("main").getByRole("alert");
const sent = (page: Page) => page.getByRole("dialog");

test("a lost key is sent once, even on a double click, and lends the spare", async ({
  page,
}) => {
  await withRoom("340", async () => {
    await choose(page, "Simone Archer", "340");
    await page.getByRole("radio", { name: "Lost key" }).check();
    await expect(page.getByLabel("Lend a spare key now")).toBeChecked();
    await expect(page.getByText("Spare #3")).toBeVisible();
    await page.getByRole("button", { name: "Send to key shop" }).dblclick();

    await expect(sent(page)).toContainText("Sent to the key shop");
    await expect(sent(page)).toContainText(/#KR-\d+ · Ogg 340/);
    await expect(sent(page)).toContainText("Spare key #3 lent to Simone Archer");
    expect(roomRequests("340")).toEqual(["lost submitted"]);
    expect(openLoans("340")).toEqual(["3 lost until pickup"]);

    await page.getByRole("button", { name: "Start another" }).click();
    await expect(sent(page)).toBeHidden();
    await expect(page.getByLabel("Name or student ID")).toHaveValue("");
  });
});

test("a broken key needs a reason, and works with the keyboard alone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 420, height: 700 });
  await withRoom("226", async () => {
    await choose(page, "Noah Berg", "226");
    await page.getByRole("radio", { name: "Lost key" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Broken key" })).toBeChecked();
    await page.getByLabel("Lend a spare key now").uncheck();
    await page.getByRole("button", { name: "Ask key shop to pick it up" }).click();

    await expect(problem(page)).toContainText("One thing is missing");
    await expect(problem(page)).toBeInViewport();
    await page
      .getByRole("button", { name: "Choose what is wrong with the key" })
      .click();
    await expect(page.getByRole("radio", { name: "Key is bent" })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.getByText("One thing is missing")).toBeHidden();
    await page.getByRole("button", { name: "Ask key shop to pick it up" }).focus();
    await page.keyboard.press("Enter");

    await expect(sent(page)).toContainText("Pickup requested");
    await expect(sent(page)).not.toContainText("lent to");
    expect(roomRequests("226")[0]).toBe("broken bent submitted");
    expect(openLoans("226")).toEqual([]);
  });
});

test("both keys missing suggests an emergency, which the worker can turn off", async ({
  page,
}) => {
  await withRoom("214", async () => {
    setSpareMissing("214", "Caleb Novak");
    await choose(page, "Caleb Novak", "214");
    await page.getByRole("radio", { name: "Lost key" }).check();
    await expect(page.getByText("Caleb’s spare key is missing")).toBeVisible();
    await expect(page.getByLabel("Lend a spare key now")).toHaveCount(0);

    const emergency = page.getByRole("switch", { name: /Emergency/ });
    await expect(emergency).toBeChecked();
    await emergency.uncheck();
    await expect(page.getByRole("button", { name: "Send to key shop" })).toBeVisible();
    await emergency.check();
    await page.getByRole("button", { name: "Send as emergency" }).click();

    await expect(sent(page)).toContainText("Sent as an emergency");
    await expect(sent(page)).toContainText("Caleb has no key to the room");
    expect(roomRequests("214")[0]).toBe("lost submitted emergency");
  });
});

test("a locked out student whose key turns out lost keeps the spare they have", async ({
  page,
}) => {
  await withRoom("320", async () => {
    await choose(page, "Grace Obi", "320");
    await page.getByRole("radio", { name: "Lost key" }).check();
    await expect(page.getByText("Grace already has spare #3")).toBeVisible();
    await page.getByRole("button", { name: "Send to key shop" }).click();
    await expect(sent(page)).toContainText("Grace keeps spare key #3");
    expect(openLoans("320")).toEqual(["3 lockout until pickup"]);
  });
});

test("a lost connection keeps every answer and can be tried again", async ({
  page,
}) => {
  const note = `Lost it "sledding" <b>on Bascom</b> & O'Shea's 🔑`;
  await withRoom("212", async () => {
    await choose(page, "Alex Chen", "212");
    await page.getByRole("radio", { name: "Lost key" }).check();
    await page.getByLabel(/Notes for the key shop/).fill(note);
    await page.route("**/desk/new", (route) => route.abort());
    await page.getByRole("button", { name: "Send to key shop" }).click();

    await expect(problem(page)).toContainText("The request was not sent");
    await expect(page.getByLabel(/Notes for the key shop/)).toHaveValue(note);
    expect(roomRequests("212")).toEqual([]);

    await page.unroute("**/desk/new");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(sent(page)).toContainText("Sent to the key shop");
    expect(lastNote("212")).toBe(note);
  });
});

test("the second of two workers reporting the same room is told", async ({
  page,
  browser,
}) => {
  await withRoom("207", async () => {
    const coworker = await (await browser.newContext()).newPage();
    for (const worker of [page, coworker]) {
      await choose(worker, "Luca Romano", "207");
      await worker.getByRole("radio", { name: "Lost key" }).check();
    }
    await coworker.getByRole("button", { name: "Send to key shop" }).click();
    await expect(sent(coworker)).toBeVisible();
    await page.getByRole("button", { name: "Send to key shop" }).click();
    await expect(problem(page)).toContainText(
      "This room already has an open request",
    );
    expect(roomRequests("207")).toEqual(["lost submitted"]);
    await coworker.context().close();
  });
});
