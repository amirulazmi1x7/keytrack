import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
const databaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const PEOPLE = [
  { email: "student@example.com", name: "Sam Torres", path: "/student" },
  { email: "desk@example.com", name: "Dana Whitfield", path: "/desk" },
  { email: "keyshop@example.com", name: "Morgan Ellis", path: "/key-shop" },
  { email: "admin@example.com", name: "Casey Rowe", path: "/admin" },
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
  // Demo logins must never be tried anywhere but this computer.
  test.skip(
    !/^http:\/\/(127\.0\.0\.1|localhost):/.test(databaseUrl ?? ""),
    "needs the local database",
  );

  /** The demo password lives only in the seed file. */
  function demoPassword() {
    const seed = readFileSync("supabase/seed.sql", "utf8");
    const found = seed.match(/extensions\.crypt\('([^']+)'/);
    if (!found) throw new Error("No demo password in supabase/seed.sql");
    return found[1];
  }

  async function logIn(page: Page, email: string, password: string) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
  }

  for (const { email, name, path } of PEOPLE) {
    test(`${email} lands on ${path} and nowhere else`, async ({ page }) => {
      await logIn(page, email, demoPassword());
      await expect(page).toHaveURL(path);
      await expect(page.getByText(`Signed in as ${name}`)).toBeVisible();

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

  test("logging out closes the page, even with the back button", async ({
    page,
  }) => {
    await logIn(page, "desk@example.com", demoPassword());
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/login");

    await page.goBack();
    await expect(page).toHaveURL("/login");
    await expect(page.getByText("Dana Whitfield")).toBeHidden();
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
