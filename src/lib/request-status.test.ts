import { describe, expect, it } from "vitest";
import { canReportKeyFound } from "./request-status";

describe("canReportKeyFound", () => {
  it.each([
    "submitted",
    "received",
    "scheduled",
    "records_updated",
    "installed",
    "ready_for_pickup",
  ] as const)("allows a found key while the request is %s", (status) => {
    expect(canReportKeyFound(status)).toBe(true);
  });

  it.each(["picked_up", "key_found"] as const)(
    "does not allow it once the request is %s",
    (status) => {
      expect(canReportKeyFound(status)).toBe(false);
    },
  );
});
