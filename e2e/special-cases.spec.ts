import { expect, test } from "@playwright/test";
import {
  lastNote,
  openLoans,
  roomRequests,
  setSpareMissing,
  sql,
  withRoom,
} from "./database";
import { hasLocalDatabase } from "./demo-login";
import { choose, problem, sent } from "./desk-form";

test.skip(!hasLocalDatabase, "needs the local database");

test("a student with an open request is stopped, but can report something else", async ({
  page,
}) => {
  await withRoom("214", async () => {
    await choose(page, "Jordan Lee", "214");
    await expect(page.getByText("Jordan already has an open request")).toBeVisible();
    await expect(page.getByText(/#KR-1055 · Broken key · Sent on/)).toBeVisible();
    await expect(page.getByRole("radio", { name: "Broken key" })).toHaveCount(0);

    await page.getByRole("button", { name: "Something else happened" }).click();
    await page.getByRole("radio", { name: "Broken key" }).check();
    await expect(page.getByText("This key is already reported broken")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Ask key shop to pick it up" }),
    ).toHaveCount(0);
    await page.getByRole("radio", { name: "Lost key" }).check();
    await expect(page.getByRole("button", { name: "Send to key shop" })).toBeVisible();
  });
});

test("a roommate's lost key is added to the room's request", async ({ page }) => {
  await withRoom("118", async () => {
    await choose(page, "Marcus Bell", "118");
    await page.getByRole("radio", { name: "Lost key" }).check();
    await expect(
      page.getByText("Ogg 118 already has an open lost key request"),
    ).toBeVisible();
    await expect(page.getByText(/Do not tell Marcus who reported it/)).toBeVisible();
    await expect(page.getByRole("switch")).toHaveCount(0);
    await page.getByLabel(/Notes for the key shop/).fill("Lost it on the bus.");
    await page.getByRole("button", { name: "Add lost key" }).dblclick();

    await expect(sent(page)).toContainText("Lost key added");
    await expect(sent(page)).toContainText("Spare key #4 lent to Marcus Bell");
    await expect(sent(page)).not.toContainText("Sam");
    expect(roomRequests("118")).toEqual(["lost scheduled"]);
    expect(openLoans("118")).toEqual(["3 lost until pickup", "4 lost until pickup"]);
    expect(lastNote("118")).toContain("Lost it on the bus.");
  });
});

test("a roommate with no spare turns the room's request into an emergency", async ({
  page,
}) => {
  await withRoom("340", async () => {
    // Room 340 has one resident, so borrow the case by adding a roommate's request.
    sql(
      `insert into requests (student_id, room_id, issue_type, created_by, status)
       select s.id, r.id, 'spare_not_returned', p.id, 'received'
       from rooms r join halls h on h.id = r.hall_id
       cross join (select id from profiles where role = 'desk' limit 1) p
       cross join (select id from students where name = 'Ben Okafor' limit 1) s
       where h.name = 'Ogg' and r.number = '340';`,
    );
    setSpareMissing("340", "Simone Archer");
    await choose(page, "Simone Archer", "340");
    await page.getByRole("radio", { name: "Lost key" }).check();
    await expect(
      page.getByText("Simone’s spare key is missing too, so this becomes an emergency"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Add as emergency" }).click();
    await expect(sent(page)).toContainText("Request is now an emergency");
    expect(roomRequests("340")).toEqual([
      "spare_not_returned received emergency",
    ]);
  });
});

test("a returned spare is checked in, undone, and lent again", async ({ page }) => {
  await withRoom("207", async () => {
    await choose(page, "Omar Haddad", "207");
    await page.getByRole("radio", { name: "Locked out" }).check();
    await expect(page.getByText("Omar already has a spare key")).toBeVisible();
    await expect(page.getByText(/Spare #3 · Lent \w+ \d+ · Due /)).toBeVisible();
    await page.getByRole("button", { name: "They returned it" }).dblclick();
    await expect(page.getByText("Spare #3 checked in")).toBeVisible();
    expect(openLoans("207")).toEqual([]);

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("Omar already has a spare key")).toBeVisible();
    expect(openLoans("207")).toEqual(["3 lockout with a due time"]);

    await page.getByRole("button", { name: "They returned it" }).click();
    await expect(page.getByText("Second loan this semester: free")).toBeVisible();
    await page.getByRole("button", { name: "Lend spare key" }).click();
    await expect(sent(page)).toContainText("Spare key #3 lent to Omar Haddad");
  });
});

test("a missing spare can be undone, or reported with the lost key", async ({
  page,
}) => {
  await withRoom("320", async () => {
    await choose(page, "Grace Obi", "320");
    await page.getByRole("radio", { name: "Locked out" }).check();
    await page.getByRole("button", { name: "It is missing" }).click();
    await expect(page.getByText("Spare #3 marked missing")).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("Grace already has a spare key")).toBeVisible();

    await page.getByRole("button", { name: "It is missing" }).click();
    await page.getByRole("button", { name: "Report a lost key" }).click();
    await expect(page.getByRole("radio", { name: "Lost key" })).toBeChecked();
    await expect(page.getByRole("switch", { name: /Emergency/ })).toBeChecked();
    await page.getByRole("button", { name: "Send as emergency" }).click();
    await expect(sent(page)).toContainText("Grace has no key to the room");
    expect(roomRequests("320")).toEqual(["lost submitted emergency"]);
  });
});

test("a student whose lost key is reported keeps a spare until pickup", async ({
  page,
}) => {
  await withRoom("226", async () => {
    await choose(page, "Arjun Mehta", "226");
    await page.getByRole("radio", { name: "Lost key" }).check();
    await page.getByLabel("Lend a spare key now").uncheck();
    await page.getByRole("button", { name: "Send to key shop" }).click();
    await page.getByRole("button", { name: "Start another" }).click();

    await page.getByLabel("Name or student ID").fill("Arjun");
    await page.getByRole("button", { name: /Arjun Mehta/ }).click();
    await page.getByRole("button", { name: "Something else happened" }).click();
    await page.getByRole("radio", { name: "Locked out" }).check();
    await expect(page.getByText("New key is picked up")).toBeVisible();
    await expect(page.getByText(/loan this semester/)).toHaveCount(0);
    await page.getByRole("button", { name: "Lend spare key" }).click();
    await expect(sent(page)).toContainText("keeps it until the new key is picked up");
    expect(openLoans("226")).toEqual(["4 lost until pickup"]);
  });
});

test("a check in that a coworker already did is explained", async ({ page }) => {
  await withRoom("212", async () => {
    await choose(page, "Theo Lindqvist", "212");
    await page.getByRole("radio", { name: "Locked out" }).check();
    await expect(page.getByText("Theo already has a spare key")).toBeVisible();
    sql(
      `update spare_key_loans l set returned_at = now(), returned_to = lent_by
       from students s where s.id = l.student_id and s.name = 'Theo Lindqvist' and l.returned_at is null;`,
    );
    await page.getByRole("button", { name: "They returned it" }).click();
    await expect(problem(page)).toContainText("This spare is already checked in");
    await expect(page.getByRole("button", { name: "Lend spare key" })).toBeEnabled();
  });
});
