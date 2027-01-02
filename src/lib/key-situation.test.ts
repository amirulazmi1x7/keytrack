import { describe, expect, it } from "vitest";
import {
  sentText,
  spareStatus,
  tipsFor,
  type KeySituation,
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
};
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
