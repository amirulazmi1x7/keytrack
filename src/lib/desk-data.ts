import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import {
  sortLoans,
  sortRequests,
  type HomeLoan,
  type HomeRequest,
} from "./desk-home";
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

type RequestRow = Pick<HomeRequest, "code" | "status" | "emergency"> & {
  issue_type: HomeRequest["issue"];
  created_at: string;
  students: { name: string };
  rooms: { number: string; halls: { name: string } };
  request_events: { created_at: string }[];
};

/** Requests of this desk's halls that are not picked up or cancelled. */
export async function getOpenRequests(deskId: string): Promise<HomeRequest[]> {
  const supabase = await connect();
  const { data, error } = await supabase
    .from("requests")
    .select(
      "code, issue_type, status, emergency, created_at, students(name), rooms!inner(number, halls!inner(name, desk_id)), request_events(created_at)",
    )
    .eq("rooms.halls.desk_id", deskId)
    .not("status", "in", "(picked_up,key_found)")
    .order("created_at", {
      referencedTable: "request_events",
      ascending: false,
    })
    .limit(1, { referencedTable: "request_events" })
    .overrideTypes<RequestRow[], { merge: false }>();
  check(error);
  return sortRequests(
    (data ?? []).map((row) => ({
      code: row.code,
      issue: row.issue_type,
      status: row.status,
      emergency: row.emergency,
      student: row.students.name,
      hall: row.rooms.halls.name,
      room: row.rooms.number,
      createdAt: row.created_at,
      since: row.request_events[0]?.created_at ?? row.created_at,
    })),
  );
}

type LoanRow = {
  id: string;
  lent_at: string;
  due_at: string | null;
  students: { name: string };
  requests: { issue_type: HomeRequest["issue"] } | null;
  keys: {
    is_missing: boolean;
    room_key_sets: { rooms: { number: string; halls: { name: string } } };
  };
};

/** Spare keys of this desk's halls that are out now. */
export async function getSparesOut(deskId: string): Promise<HomeLoan[]> {
  const supabase = await connect();
  const { data, error } = await supabase
    .from("spare_key_loans")
    .select(
      "id, lent_at, due_at, students(name), requests(issue_type), keys!inner(is_missing, room_key_sets!inner(rooms!inner(number, halls!inner(name, desk_id))))",
    )
    .eq("keys.room_key_sets.rooms.halls.desk_id", deskId)
    .is("returned_at", null)
    .overrideTypes<LoanRow[], { merge: false }>();
  check(error);
  return sortLoans(
    (data ?? []).map((row) => ({
      id: row.id,
      student: row.students.name,
      hall: row.keys.room_key_sets.rooms.halls.name,
      room: row.keys.room_key_sets.rooms.number,
      lentAt: row.lent_at,
      dueAt: row.due_at,
      isMissing: row.keys.is_missing,
      issue: row.requests?.issue_type ?? null,
    })),
  );
}
