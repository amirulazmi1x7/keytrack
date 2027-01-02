import { describe, expect, it } from "vitest";
import {
  loanState,
  loanText,
  shortName,
  sortLoans,
  sortRequests,
  tellStudent,
  type HomeLoan,
  type HomeRequest,
} from "./desk-home";

const now = "2026-12-14T20:00:00Z";
const request = (changes: Partial<HomeRequest>): HomeRequest => ({
  code: "KR-1",
  student: "Sam Torres",
  hall: "Ogg",
  room: "118",
  issue: "lost",
  status: "scheduled",
  emergency: false,
  createdAt: "2026-12-10T12:00:00Z",
  since: "2026-12-12T12:00:00Z",
  ...changes,
});
const loan = (changes: Partial<HomeLoan>): HomeLoan => ({
  id: "1",
  student: "Omar Haddad",
  hall: "Ogg",
  room: "207",
  lentAt: "2026-12-12T12:00:00Z",
  dueAt: null,
  isMissing: false,
  issue: "lost",
  ...changes,
});

it("shortens names, also single and long ones", () => {
  expect(shortName("Priya Nair")).toBe("Priya N.");
  expect(shortName("Ana Maria de la Cruz")).toBe("Ana C.");
  expect(shortName("Cher")).toBe("Cher");
});

it("puts emergencies first, then pickups, then the longest wait", () => {
  const codes = sortRequests([
    request({ code: "new", createdAt: "2026-12-13T12:00:00Z" }),
    request({ code: "old" }),
    request({ code: "ready", status: "ready_for_pickup" }),
    request({ code: "urgent", emergency: true, createdAt: "2026-12-14T12:00:00Z" }),
  ]).map(({ code }) => code);
  expect(codes).toEqual(["urgent", "ready", "old", "new"]);
});

describe("tellStudent", () => {
  it("says where the key is once it is ready, even for an emergency", () => {
    const ready = { status: "ready_for_pickup", emergency: true } as const;
    expect(tellStudent(request(ready))).toMatch(/^New key is at the desk/);
    expect(tellStudent(request({ ...ready, issue: "broken" }))).toMatch(
      /^Repaired key is at the desk/,
    );
  });

  it("never promises a lock change for a broken key", () => {
    for (const status of ["submitted", "received", "scheduled"] as const) {
      expect(tellStudent(request({ issue: "broken", status }))).not.toMatch(/lock/i);
    }
  });
});

describe("spare loans", () => {
  const late = loan({ id: "late", issue: null, dueAt: "2026-12-13T22:00:00Z" });
  const soon = loan({ id: "soon", issue: null, dueAt: "2026-12-15T22:00:00Z" });

  it("marks late and missing ones", () => {
    expect(loanState(late, now)).toBe("Overdue");
    expect(loanState(soon, now)).toBe("Active");
    expect(loanState({ ...late, isMissing: true }, now)).toBe("Missing");
  });

  it("lists the latest first", () => {
    const ids = sortLoans([loan({ id: "kept" }), soon, late]).map(({ id }) => id);
    expect(ids).toEqual(["late", "soon", "kept"]);
  });

  it("says when it comes back", () => {
    expect(loanText(late)).toMatch(/^Lockout loan · due Sun, Dec 13, 4:00\sPM$/);
    expect(loanText(loan({}))).toBe("Lost key loan · until new key");
    expect(loanText(loan({ issue: "broken" }))).toBe(
      "Broken key loan · until repaired key",
    );
  });
});
