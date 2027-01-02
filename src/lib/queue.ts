import type { BrokenReason, OpenRequest } from "./key-situation";
import { daysBetween } from "./times";

/** A request the key shop still has work on. No student name: they do not need it. */
export type QueueRequest = Pick<OpenRequest, "code" | "issue" | "emergency"> & {
  status: Exclude<OpenRequest["status"], "ready_for_pickup">;
  brokenReason: BrokenReason | null;
  hall: string;
  room: string;
  desk: string;
  createdAt: string;
};

export const SORTS = {
  waiting: "Longest wait",
  newest: "Newest",
  room: "Room",
} as const;
export type Sort = keyof typeof SORTS;

export type QueueView = {
  search: string;
  /** Empty for every hall. */
  hall: string;
  sort: Sort;
};

export const QUEUE_TAGS: Record<
  QueueRequest["status"],
  { label: string; color: "gray" | "yellow" | "green" }
> = {
  submitted: { label: "New", color: "gray" },
  received: { label: "Received", color: "gray" },
  scheduled: { label: "Scheduled", color: "yellow" },
  records_updated: { label: "Ready to install", color: "green" },
  installed: { label: "Lock changed", color: "green" },
};

const compare: Record<Sort, (a: QueueRequest, b: QueueRequest) => number> = {
  waiting: (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  room: (a, b) =>
    `${a.hall} ${a.room}`.localeCompare(`${b.hall} ${b.room}`, "en", {
      numeric: true,
    }),
};

/** What the table shows. Emergencies stay on top in every order. */
export function arrangeQueue(
  requests: QueueRequest[],
  { search, hall, sort }: QueueView,
): QueueRequest[] {
  const words = search.toLowerCase().replaceAll("#", "").split(/\s+/);
  return requests
    .filter((request) => {
      const text =
        `${request.hall} ${request.room} ${request.code}`.toLowerCase();
      return (
        (!hall || request.hall === hall) &&
        words.every((word) => text.includes(word))
      );
    })
    .sort(
      (a, b) =>
        Number(b.emergency) - Number(a.emergency) || compare[sort](a, b),
    );
}

export function countQueue(requests: QueueRequest[]) {
  const count = (...statuses: QueueRequest["status"][]) =>
    requests.filter(({ status }) => statuses.includes(status)).length;
  return {
    fresh: count("submitted", "received"),
    scheduled: count("scheduled"),
    toInstall: count("records_updated"),
  };
}

export function waitingText(createdAt: string, now: string): string {
  const days = daysBetween(createdAt, now);
  if (days <= 0) return "Today";
  return days === 1 ? "1 day" : `${days} days`;
}

const BROKEN: Record<BrokenReason, string> = {
  bent: "bent",
  key_not_working: "does not work",
  fob_not_working: "fob does not work",
};

export function reasonText({ issue, brokenReason }: QueueRequest): string {
  if (issue === "lost") return "Lost key";
  if (issue === "spare_not_returned") return "Spare key not returned";
  return brokenReason ? `Broken key: ${BROKEN[brokenReason]}` : "Broken key";
}
