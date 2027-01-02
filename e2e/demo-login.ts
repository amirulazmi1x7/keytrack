import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import type { Page } from "@playwright/test";

loadEnvConfig(process.cwd());
export const databaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

/** Demo logins must never be tried anywhere but this computer. */
export const hasLocalDatabase =
  /^http:\/\/(127\.0\.0\.1|localhost):/.test(databaseUrl ?? "");

/** The demo password lives only in the seed file. */
export function demoPassword() {
  const seed = readFileSync("supabase/seed.sql", "utf8");
  const found = seed.match(/extensions\.crypt\('([^']+)'/);
  if (!found) throw new Error("No demo password in supabase/seed.sql");
  return found[1];
}

export async function logIn(
  page: Page,
  email: string,
  password = demoPassword(),
) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}
