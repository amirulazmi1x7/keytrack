import "server-only";
import type { QueueRequest } from "./queue";
import { createClient } from "./supabase/server";
import { isThisWeek } from "./times";

type Row = Pick<QueueRequest, "code" | "status" | "emergency"> & {
  issue_type: QueueRequest["issue"];
  broken_reason: QueueRequest["brokenReason"];
  created_at: string;
  rooms: { number: string; halls: { name: string; desks: { name: string } } };
};

/** Everything the key shop still has to do, and what it finished this week. */
export async function getQueue(now: string) {
  const supabase = await createClient();
  if (!supabase) throw new Error("This site has no database");
  const weekAgo = new Date(Date.parse(now) - 8 * 86_400_000).toISOString();

  const [open, finished] = await Promise.all([
    supabase
      .from("requests")
      .select(
        "code, issue_type, broken_reason, status, emergency, created_at, rooms(number, halls(name, desks(name)))",
      )
      .not("status", "in", "(ready_for_pickup,picked_up,key_found)")
      .overrideTypes<Row[], { merge: false }>(),
    supabase
      .from("request_events")
      .select("request_id, created_at")
      .eq("to_status", "ready_for_pickup")
      .gte("created_at", weekAgo)
      .overrideTypes<
        { request_id: string; created_at: string }[],
        { merge: false }
      >(),
  ]);
  const error = open.error ?? finished.error;
  if (error) throw new Error("Could not load the queue", { cause: error });

  return {
    requests: (open.data ?? []).map(
      (row): QueueRequest => ({
        code: row.code,
        issue: row.issue_type,
        brokenReason: row.broken_reason,
        status: row.status,
        emergency: row.emergency,
        hall: row.rooms.halls.name,
        room: row.rooms.number,
        desk: row.rooms.halls.desks.name,
        createdAt: row.created_at,
      }),
    ),
    doneThisWeek: new Set(
      (finished.data ?? [])
        .filter((event) => isThisWeek(event.created_at, now))
        .map((event) => event.request_id),
    ).size,
  };
}
