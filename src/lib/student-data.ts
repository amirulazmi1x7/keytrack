import "server-only";
import type { FoundStudent, StudentSearch } from "./student-search";
import { createClient } from "./supabase/server";

const MOST_SHOWN = 10;

type Row = {
  id: string;
  name: string;
  student_id: string;
  rooms: { number: string; halls: { name: string } };
};

/**
 * Residents of one desk's halls. The access rules already hide every hall the
 * worker does not cover, so a made-up desk finds nobody.
 */
export async function findStudents(deskId: string, search: StudentSearch) {
  const supabase = await createClient();
  if (!supabase) throw new Error("This site has no database");

  let query = supabase
    .from("students")
    .select("id, name, student_id, rooms!inner(number, halls!inner(name))", {
      count: "exact",
    })
    .eq("rooms.halls.desk_id", deskId);
  if (search.kind === "id") {
    query = query.like("student_id", `%${search.digits}%`);
  } else {
    for (const word of search.words) query = query.ilike("name", `%${word}%`);
  }

  const { data, count, error } = await query
    .order("name")
    .order("id")
    .limit(MOST_SHOWN)
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error("Could not search students", { cause: error });

  const students = data.map(
    (row): FoundStudent => ({
      id: row.id,
      name: row.name,
      hall: row.rooms.halls.name,
      room: row.rooms.number,
      idEnding: row.student_id.slice(-4),
    }),
  );
  return { students, total: count ?? students.length };
}
