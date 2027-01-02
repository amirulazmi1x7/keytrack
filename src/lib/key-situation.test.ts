import { describe, expect, it } from "vitest";
import {
  addedText,
  keepsUntilPickup,
  lentText,
  loanCostText,
  lockoutTips,
  planFor,
  requestLine,
  sentText,
  spareStatus,
  tipsFor,
  type KeySituation,
  type OpenRequest,
  type Settings,
} from "./key-situation";

const settings: Settings = {
  loanHours: 72,
  freeLoans: 2,
  lostKeyFee: "$XX",
  lateLoanFee: "$XX",
  extraLoanFee: "$XX",
};
const ready: KeySituation = {
  ownKeyMissing: false,
  spare: { number: 3, isMissing: false },
  loan: null,
  lockoutLoans: 0,
  roomRequest: null,
  ownRequests: [],
};
const request = (changes: Partial<OpenRequest> = {}): OpenRequest => ({
  code: "KR-1051",
  issue: "lost",
  status: "scheduled",
  since: "2026-12-12T18:00:00Z",
  emergency: false,
  isOwn: false,
  reportedBy: "Sam Torres",
  ...changes,
});
const loan = { id: "l1", lentAt: "2026-12-14T20:14:00Z", dueAt: null };

describe("spareStatus", () => {
  it("tells whether the student's own spare can be lent", () => {
    expect(spareStatus(ready)).toBe("ready");
    expect(spareStatus({ ...ready, spare: null })).toBe("none");
    expect(spareStatus({ ...ready, loan })).toBe("out");
  });

  it("calls a borrowed spare that went missing missing, not out", () => {
    const spare = { number: 3, isMissing: true };
    expect(spareStatus({ ...ready, spare })).toBe("missing");
    expect(spareStatus({ ...ready, spare, loan })).toBe("missing");
  });
});

describe("tipsFor", () => {
  const ask = { settings, emergency: false, hasSpare: true };

  it("mentions returning the spare only when the student has one", () => {
    const back = "Return the spare key when they pick up the new one.";
    expect(tipsFor("lost", ask)).toContain(back);
    expect(tipsFor("lost", { ...ask, hasSpare: false })).not.toContain(back);
  });

  it("does not promise days or a spare in an emergency", () => {
    const tips = tipsFor("lost", { ...ask, emergency: true, hasSpare: false });
    expect(tips[0]).toMatch(/top of the key shop/);
    expect(tips).toContain("We have no spare key to lend them.");
    expect(tips.join()).not.toMatch(/3 to 7 days/);
  });

  it("does not mention a spare for a broken key without one", () => {
    const tips = tipsFor("broken", { ...ask, hasSpare: false }).join();
    expect(tips).not.toMatch(/use the spare/);
  });
});

describe("sentText", () => {
  const request = {
    issue: "lost" as const,
    emergency: false,
    student: "Alex Chen",
    room: "Ogg 305",
    spare: 3,
    lentNow: true,
  };

  it("says which spare was lent and to collect it later", () => {
    const text = sentText(request);
    expect(text.title).toBe("Sent to the key shop");
    expect(text.done[0]).toBe("Spare key #3 lent to Alex Chen");
    expect(text.next.at(-1)).toBe("Hand them out. Collect the old keys and spare #3.");
  });

  it("never says an emergency student has no key while they hold a spare", () => {
    const none = { ...request, emergency: true, spare: null, lentNow: false };
    expect(sentText(none).next[0]).toMatch(/^Alex has no key/);
    expect(sentText({ ...request, emergency: true }).next.join()).not.toMatch(
      /has no key/,
    );
  });
});

describe("loanCostText", () => {
  it("counts this loan, and is free until the free ones are used", () => {
    expect(loanCostText(0, settings).title).toBe("First loan this semester: free");
    expect(loanCostText(1, settings).title).toBe("Second loan this semester: free");
    expect(loanCostText(2, settings).title).toBe("Third loan this semester: $XX");
    expect(loanCostText(2, settings).text).toMatch(/^The 2 free loans are used/);
    expect(loanCostText(11, settings).title).toBe("Loan 12 this semester: $XX");
  });
});

describe("locked out wording", () => {
  it("tells the student the cost only when there is one", () => {
    const by = "Thu, Dec 17, 2:14 PM";
    expect(lockoutTips(by, 0, settings).join()).not.toMatch(/This loan costs/);
    expect(lockoutTips(by, 2, settings).join()).toMatch(/This loan costs \$XX/);
  });

  it("says nothing went to the key shop", () => {
    const text = lentText({ student: "Alex Chen", spare: 3, returnBy: "Thu" });
    expect(text.done).toEqual([
      "Spare key #3 lent to Alex Chen",
      "Nothing was sent to the key shop",
    ]);
  });
});

describe("planFor", () => {
  it("adds to the room's request instead of sending a second one", () => {
    const room = { ...ready, roomRequest: request() };
    expect(planFor("lost", ready)).toBe("new");
    expect(planFor("lost", room)).toBe("add");
    expect(planFor("lost", { ...room, ownKeyMissing: true })).toBe("reported");
    expect(planFor("broken", room)).toBe("new");
    expect(planFor("lockout", room)).toBe("new");
  });

  it("stops a second request for the same broken key, but not a lost one", () => {
    const broken = request({ issue: "broken", isOwn: true });
    const situation = { ...ready, ownRequests: [broken] };
    expect(planFor("broken", situation)).toBe("reported");
    expect(planFor("lost", situation)).toBe("new");
  });
});

describe("keepsUntilPickup", () => {
  it("matches the database: only with a request for the student's own key", () => {
    const broken = request({ issue: "broken", isOwn: true });
    expect(keepsUntilPickup(ready)).toBeNull();
    expect(keepsUntilPickup({ ...ready, roomRequest: request() })).toBeNull();
    expect(
      keepsUntilPickup({ ...ready, roomRequest: request(), ownKeyMissing: true }),
    ).toBe("New key is picked up");
    expect(keepsUntilPickup({ ...ready, ownRequests: [broken] })).toBe(
      "Repaired key is picked up",
    );
  });
});

describe("requestLine", () => {
  it("says what it is, where it is, and since when", () => {
    expect(requestLine(request())).toBe("#KR-1051 · Lost key · Scheduled on Dec 12");
    expect(requestLine(request({ issue: "broken", status: "submitted" }))).toBe(
      "#KR-1051 · Broken key · Sent on Dec 12",
    );
  });
});

describe("addedText", () => {
  it("says when the room's request became an emergency", () => {
    const added = { student: "Marcus Bell", room: "Ogg 118", spare: 4, lentNow: true };
    expect(addedText({ ...added, emergency: false }).title).toBe("Lost key added");
    const urgent = { ...added, emergency: true, spare: null, lentNow: false };
    expect(addedText(urgent).title).toBe("Request is now an emergency");
    expect(addedText(urgent).next[0]).toMatch(/^Marcus has no key/);
  });
});
