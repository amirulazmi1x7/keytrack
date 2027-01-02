import { expect, it } from "vitest";
import { dateText, dayTimeText, hoursFrom, timeText, updatedText } from "./times";

it("shows Madison time, in winter and in summer", () => {
  expect(timeText("2026-12-14T20:14:00Z")).toMatch(/^2:14\sPM$/);
  expect(timeText("2026-07-14T19:14:00Z")).toMatch(/^2:14\sPM$/);
});

it("names the day for a return time", () => {
  expect(dayTimeText("2026-12-17T20:14:00Z")).toMatch(
    /^Thu, Dec 17, 2:14\sPM$/,
  );
});

it("counts hours from now, also when the clocks change", () => {
  expect(hoursFrom("2026-10-31T17:00:00Z", 72)).toBe("2026-11-03T17:00:00.000Z");
});

it("names the Madison date, also near midnight", () => {
  expect(dateText("2026-12-13T05:30:00Z")).toBe("Dec 12");
});

it("shows a time for today and a date for earlier", () => {
  const now = "2026-12-14T20:00:00Z";
  expect(updatedText("2026-12-14T16:30:00Z", now)).toMatch(/^10:30\sAM$/);
  // Still the evening before in Madison.
  expect(updatedText("2026-12-14T05:30:00Z", now)).toBe("Dec 13");
});
