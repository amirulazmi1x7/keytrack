import type { Page } from "@playwright/test";
import { logIn } from "./demo-login";

/** Logs in at the Ogg desk and chooses a student on New request. */
export async function choose(page: Page, name: string, room: string) {
  await logIn(page, "desk@example.com");
  await page.getByRole("link", { name: "New", exact: true }).click();
  await page.getByLabel("Name or student ID").fill(name);
  await page
    .getByRole("button", { name: new RegExp(`${name}.*Room ${room}`) })
    .click();
}

export const sent = (page: Page) => page.getByRole("dialog");
// Inside main: Next.js keeps an alert of its own outside it.
export const problem = (page: Page) =>
  page.getByRole("main").getByRole("alert");
