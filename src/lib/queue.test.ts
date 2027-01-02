import { describe, expect, it } from "vitest";
import {
  arrangeQueue,
  countQueue,
  reasonText,
  waitingText,
  type QueueRequest,
} from "./queue";
import { isThisWeek } from "./times";

const now = "2026-12-16T20:00:00Z"; // a Wednesday
const request = (changes: Partial<QueueRequest>): QueueRequest => ({
  code: "KR-1051",
  hall: "Ogg",
  room: "118",
  desk: "Ogg",
  issue: "lost",
  brokenReason: null,
  status: "submitted",
  emergency: false,
  createdAt: "2026-12-10T12:00:00Z",
  ...changes,
});
const all = { search: "", hall: "", sort: "waiting" } as const;
const codes = (requests: QueueRequest[]) => requests.map(({ code }) => code);

describe("waitingText", () => {
  it("counts Madison days, not 24 hour blocks", () => {
    expect(waitingText("2026-12-16T15:00:00Z", now)).toBe("Today");
    // 11:30 PM on Tuesday in Madison, already Wednesday in UTC.
    expect(waitingText("2026-12-16T05:30:00Z", now)).toBe("1 day");
    expect(waitingText("2026-12-10T12:00:00Z", now)).toBe("6 days");
    // Across the change to winter time.
    expect(waitingText("2026-10-31T12:00:00Z", "2026-11-02T12:00:00Z")).toBe("2 days");
  });
});

describe("arrangeQueue", () => {
  const queue = [
    request({ code: "new", createdAt: "2026-12-15T12:00:00Z", room: "20" }),
    request({ code: "old", room: "118" }),
    request({ code: "urgent", emergency: true, createdAt: "2026-12-16T12:00:00Z", hall: "Witte" }),
  ];

  it("keeps emergencies on top in every order", () => {
    expect(codes(arrangeQueue(queue, all))).toEqual(["urgent", "old", "new"]);
    expect(codes(arrangeQueue(queue, { ...all, sort: "newest" }))).toEqual(["urgent", "new", "old"]);
    // 20 before 118: room numbers, not letters.
    expect(codes(arrangeQueue(queue, { ...all, sort: "room" }))).toEqual(["urgent", "new", "old"]);
  });

  it("finds a room or a request number, however it is typed", () => {
    const list = [request({}), request({ code: "KR-1049", hall: "Chadbourne", room: "410" })];
    for (const search of ["118", " ogg  118 ", "#kr-1051", "1051", "OGG"]) {
      expect(codes(arrangeQueue(list, { ...all, search }))).toEqual(["KR-1051"]);
    }
    expect(arrangeQueue(list, { ...all, search: "zzz" })).toEqual([]);
    expect(codes(arrangeQueue(list, { ...all, hall: "Chadbourne" }))).toEqual(["KR-1049"]);
  });
});

it("counts each step", () => {
  const queue = (["submitted", "received", "scheduled", "records_updated", "installed"] as const).map(
    (status) => request({ status }),
  );
  expect(countQueue(queue)).toEqual({ fresh: 2, scheduled: 1, toInstall: 1 });
});

it("names the reason", () => {
  expect(reasonText(request({}))).toBe("Lost key");
  expect(reasonText(request({ issue: "broken", brokenReason: "bent" }))).toBe("Broken key: bent");
  expect(reasonText(request({ issue: "spare_not_returned" }))).toBe("Spare key not returned");
});

it("starts the week on Monday in Madison", () => {
  expect(isThisWeek("2026-12-14T07:00:00Z", now)).toBe(true);
  expect(isThisWeek("2026-12-14T05:00:00Z", now)).toBe(false); // still Sunday
  expect(isThisWeek("2026-12-14T12:00:00Z", "2026-12-20T20:00:00Z")).toBe(true); // Sunday ends it
});
