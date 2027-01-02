import { expect, it } from "vitest";
import { timeText } from "./times";

it("shows Madison time, in winter and in summer", () => {
  expect(timeText("2026-12-14T20:14:00Z")).toMatch(/^2:14\sPM$/);
  expect(timeText("2026-07-14T19:14:00Z")).toMatch(/^2:14\sPM$/);
});
