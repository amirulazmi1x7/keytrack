import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import type { Desk } from "./desks";
import { createClient } from "./supabase/server";

// The access rules already limit every query here to the worker's own halls.
// Filtering by desk only decides what shows on the screen.

async function connect() {
  const supabase = await createClient();
  if (!supabase) throw new Error("This site has no database");
  return supabase;
}

function check(error: PostgrestError | null) {
  if (error) throw new Error("Could not load desk data", { cause: error });
}

/** The desks a worker may cover, by name, and the one they picked last. */
export async function getWorkerDesks(
  userId: string,
): Promise<{ desks: Desk[]; currentDeskId: string | null }> {
  const supabase = await connect();
  const [assigned, profile] = await Promise.all([
    supabase
      .from("staff_desks")
      .select("desks(id, name, halls(name))")
      .eq("profile_id", userId)
      .overrideTypes<
        { desks: { id: string; name: string; halls: { name: string }[] } }[],
        { merge: false }
      >(),
    supabase
      .from("profiles")
      .select("current_desk_id")
      .eq("id", userId)
      .single<{ current_desk_id: string | null }>(),
  ]);
  check(assigned.error);
  check(profile.error);

  const desks = (assigned.data ?? [])
    .map(({ desks: desk }) => ({
      ...desk,
      halls: desk.halls.map((hall) => hall.name).sort(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { desks, currentDeskId: profile.data?.current_desk_id ?? null };
}

/** The numbers at the top of the desk's Home. */
export async function getDeskCounts(deskId: string) {
  const supabase = await connect();
  const requests = () =>
    supabase
      .from("requests")
      .select("id, rooms!inner(halls!inner(desk_id))", {
        count: "exact",
        head: true,
      })
      .eq("rooms.halls.desk_id", deskId);
  const sparesOut = () =>
    supabase
      .from("spare_key_loans")
      .select(
        "id, keys!inner(room_key_sets!inner(rooms!inner(halls!inner(desk_id))))",
        { count: "exact", head: true },
      )
      .eq("keys.room_key_sets.rooms.halls.desk_id", deskId)
      .is("returned_at", null);

  const [open, ready, out, overdue] = await Promise.all([
    requests().not("status", "in", "(picked_up,key_found)"),
    requests().eq("status", "ready_for_pickup"),
    sparesOut(),
    sparesOut().lt("due_at", new Date().toISOString()),
  ]);
  for (const result of [open, ready, out, overdue]) check(result.error);

  return {
    openRequests: open.count ?? 0,
    readyForPickup: ready.count ?? 0,
    sparesOut: out.count ?? 0,
    sparesOverdue: overdue.count ?? 0,
  };
}
