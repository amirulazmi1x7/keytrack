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

/** A found key can stop the request only until the lock is physically changed. */
export function canReportKeyFound(status: RequestStatus): boolean {
  return (
    REQUEST_STATUSES.indexOf(status) < REQUEST_STATUSES.indexOf("installed")
  );
}
