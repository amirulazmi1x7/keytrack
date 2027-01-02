import { BEFORE_LOCK_CHANGE, type OpenRequest } from "./key-situation";
import { dayTimeText } from "./times";

/** An open request on the desk's Home. */
export type HomeRequest = Pick<
  OpenRequest,
  "code" | "issue" | "status" | "since" | "emergency"
> & { student: string; hall: string; room: string; createdAt: string };

/** A spare key that is out. */
export type HomeLoan = {
  id: string;
  student: string;
  hall: string;
  room: string;
  lentAt: string;
  dueAt: string | null;
  isMissing: boolean;
  /** What it was lent for. Null is a lockout. */
  issue: OpenRequest["issue"] | null;
};

/** "Priya N.", because other students can see the desk's screen. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const last = parts.length > 1 ? ` ${parts[parts.length - 1][0]}.` : "";
  return parts[0] + last;
}

/** Emergencies, then what the desk can hand out, then the longest wait. */
export function sortRequests(requests: HomeRequest[]): HomeRequest[] {
  const rank = ({ emergency, status }: HomeRequest) =>
    emergency ? 0 : status === "ready_for_pickup" ? 1 : 2;
  return requests.toSorted(
    (a, b) =>
      rank(a) - rank(b) || Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );
}

export const STATUS_TAGS: Record<
  OpenRequest["status"],
  { label: string; color: "gray" | "yellow" | "green" }
> = {
  submitted: { label: "Sent", color: "gray" },
  received: { label: "Received", color: "gray" },
  scheduled: { label: "Scheduled", color: "yellow" },
  // Ticking off the records is the key shop's own step.
  records_updated: { label: "Scheduled", color: "yellow" },
  installed: { label: "Lock changed", color: "yellow" },
  ready_for_pickup: { label: "Ready for pickup", color: "green" },
};

/** The answer to "what is happening with my key?" */
export function tellStudent({ issue, status, emergency }: HomeRequest): string {
  if (status === "ready_for_pickup") {
    const key = issue === "broken" ? "Repaired key" : "New key";
    return `${key} is at the desk. Check Wiscard, then hand out.`;
  }
  if (issue === "broken") {
    return status === "submitted" || status === "received"
      ? "Key shop will pick up the broken key. Keep it at the desk."
      : "Key shop is repairing the key.";
  }
  if (emergency && BEFORE_LOCK_CHANGE.includes(status)) {
    return "Key shop alerted. It is at the top of their queue.";
  }
  switch (status) {
    case "submitted":
      return "Sent to the key shop. Usually 3 to 7 days.";
    case "received":
      return "Key shop received it and will schedule soon.";
    case "scheduled":
    case "records_updated":
      return "Key shop has started. Usually 3 to 7 days.";
    case "installed":
      return "The lock is changed. New keys are coming to the desk.";
  }
}

export type LoanState = "Overdue" | "Missing" | "Active";

export function loanState(loan: HomeLoan, now: string): LoanState {
  if (loan.isMissing) return "Missing";
  return loan.dueAt && Date.parse(loan.dueAt) < Date.parse(now)
    ? "Overdue"
    : "Active";
}

/** The earliest return time first, then the ones kept until pickup. */
export function sortLoans(loans: HomeLoan[]): HomeLoan[] {
  const due = (loan: HomeLoan) =>
    loan.dueAt ? Date.parse(loan.dueAt) : Number.MAX_VALUE;
  return loans.toSorted(
    (a, b) => due(a) - due(b) || Date.parse(a.lentAt) - Date.parse(b.lentAt),
  );
}

export function loanText({ dueAt, issue }: HomeLoan): string {
  if (dueAt) return `Lockout loan · due ${dayTimeText(dueAt)}`;
  return issue === "broken"
    ? "Broken key loan · until repaired key"
    : "Lost key loan · until new key";
}
