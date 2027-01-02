import { expect, test } from "@playwright/test";
import { hasLocalDatabase, logIn } from "./demo-login";

test.skip(!hasLocalDatabase, "needs the local database");

test.beforeEach(async ({ page }) => {
  await logIn(page, "desk@example.com");
  await page.getByRole("link", { name: "New", exact: true }).click();
  await expect(page).toHaveURL("/desk/new");
});

test("the desk tells two students with the same name apart", async ({
  page,
}) => {
  const search = page.getByLabel("Name or student ID");
  const answer = page.waitForResponse(
    (response) => response.request().method() === "POST",
  );
  await search.fill("alex ch");
  await expect(
    page.getByText("2 students in Ogg Hall match “alex ch”"),
  ).toBeVisible();
  // The full ID stays on the server, and the name stays out of the address.
  expect(await (await answer).text()).not.toContain("0000004821");
  await expect(page).toHaveURL("/desk/new");

  await page.getByRole("button", { name: /Alex Chen.*Room 305/ }).click();
  const chosen = page.getByRole("group", { name: "Chosen student" });
  await expect(chosen).toContainText(
    "Ogg Hall, Room 305 · Student ID ending 4821",
  );
  await expect(search).toBeHidden();

  // Picked the wrong one: the results are still there.
  await page.getByRole("button", { name: "Change" }).click();
  await expect(search).toBeFocused();
  await page.getByRole("button", { name: /Alex Chen.*Room 212/ }).click();
  await expect(chosen).toContainText("Room 212 · Student ID ending 9054");

  // The next person in line must not inherit this student, whether the worker
  // presses New again or comes back from Home.
  await page.getByRole("link", { name: "New", exact: true }).click();
  await expect(search).toBeVisible();
  await expect(search).toHaveValue("");
  await search.fill("ben");
  await page.getByRole("button", { name: /Ben Okafor/ }).click();
  await page.getByRole("link", { name: "Home", exact: true }).first().click();
  await expect(page).toHaveURL("/desk");
  await page.getByRole("link", { name: "New", exact: true }).click();
  await expect(search).toBeVisible();
  await expect(search).toHaveValue("");
});

test("a typed student ID finds one student", async ({ page }) => {
  await page.getByLabel("Name or student ID").fill("0000007716");
  await expect(
    page.getByRole("button", { name: /Ben Okafor.*Room 305/ }),
  ).toBeVisible();
  await expect(page.getByText(/^1 student in Ogg Hall/)).toBeVisible();
});

test("students in other desks' halls are not found", async ({ page }) => {
  // Chloe Dubois lives in Witte, which has its own desk.
  await page.getByLabel("Name or student ID").fill("chloe");
  await expect(
    page.getByText("No students in Ogg Hall match “chloe”"),
  ).toBeVisible();
  await expect(page.getByText("This search only covers Ogg Hall.")).toBeVisible();
});

test("a failed search says so and can be tried again", async ({ page }) => {
  await page.route("**/desk/new", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.getByLabel("Name or student ID").fill("ben");
  await expect(page.getByText("We couldn't search")).toBeVisible();
  await page.unroute("**/desk/new");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: /Ben Okafor/ })).toBeVisible();
});

test("searching after the login has ended goes to the login page", async ({
  page,
}) => {
  await page.context().clearCookies();
  await page.getByLabel("Name or student ID").fill("ben");
  await expect(page).toHaveURL("/login");
});
