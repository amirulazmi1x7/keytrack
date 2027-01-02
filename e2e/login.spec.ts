import { expect, test } from "@playwright/test";
import { databaseUrl, demoPassword, hasLocalDatabase, logIn } from "./demo-login";

const PEOPLE = [
  { email: "student@example.com", greeting: "Signed in as Sam Torres", path: "/student" },
  { email: "desk@example.com", greeting: "Hi Dana.", path: "/desk" },
  { email: "keyshop@example.com", greeting: "Hi Morgan.", path: "/key-shop" },
  { email: "admin@example.com", greeting: "Hi Casey.", path: "/admin" },
];

test.describe("with no database settings", () => {
  test.skip(Boolean(databaseUrl), "the database settings are present");

  test("login explains itself and signed-in pages stay closed", async ({
    page,
  }) => {
    await page.goto("/desk");
    await expect(page).toHaveURL("/login");
    await expect(page.getByText("isn't available on this site")).toBeVisible();
  });
});

test.describe("with the local database", () => {
  test.skip(!hasLocalDatabase, "needs the local database");

  for (const { email, greeting, path } of PEOPLE) {
    test(`${email} lands on ${path} and nowhere else`, async ({ page }) => {
      await logIn(page, email, demoPassword());
      await expect(page).toHaveURL(path);
      await expect(page.getByText(greeting)).toBeVisible();

      for (const other of PEOPLE) {
        await page.goto(other.path);
        await expect(page).toHaveURL(path);
      }
      await page.goto("/login");
      await expect(page).toHaveURL(path);
    });
  }

  test("a wrong password gives a clear message and keeps the email", async ({
    page,
  }) => {
    await logIn(page, "desk@example.com", "not-the-password");
    await expect(page.getByText("don't match")).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("desk@example.com");
    await expect(page).toHaveURL("/login");
  });

  test("logging out clears the page, even with the back button", async ({
    page,
  }) => {
    await logIn(page, "desk@example.com", demoPassword());
    await expect(page.getByText("Hi Dana.")).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/login");
    // Count 0, not just hidden: Next.js can keep the last page in the tab,
    // where the next person at a shared computer could dig it out.
    await expect(page.getByText("Hi Dana.")).toHaveCount(0);

    await page.goBack();
    await expect(page).toHaveURL("/login");
    await expect(page.getByText("Hi Dana.")).toHaveCount(0);
  });

  test("visitors and made-up login cookies are sent to login", async ({
    page,
    context,
  }) => {
    await page.goto("/desk");
    await expect(page).toHaveURL("/login");

    await context.addCookies([
      {
        name: "sb-127-auth-token",
        value: "made-up",
        url: "http://localhost:3000",
      },
    ]);
    await page.goto("/desk");
    await expect(page).toHaveURL("/login");
  });
});
