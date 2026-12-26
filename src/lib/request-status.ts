// The request lifecycle from CLAUDE.md. Emergency is a flag, not a status.
export const REQUEST_STATUSES = [
  "submitted",
  "received",
  "scheduled",
  "records_updated",
  "installed",
  "ready_for_pickup",
  "picked_up",
  "key_found",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** A found key can be reported from any state before the new key is picked up. */
export function canReportKeyFound(status: RequestStatus): boolean {
  return status !== "picked_up" && status !== "key_found";
}
