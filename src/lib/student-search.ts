import type { Desk } from "./desks";

/** What the desk sees of a student. The full student ID stays on the server. */
export type FoundStudent = {
  id: string;
  name: string;
  hall: string;
  room: string;
  idEnding: string;
};

export type StudentSearch =
  | { kind: "id"; digits: string }
  | { kind: "name"; words: string[] };

/** Works out what was typed, or null while it is too short to search. */
export function readSearch(text: string): StudentSearch | null {
  const digits = text.replace(/[\s-]/g, "");
  if (/^\d+$/.test(digits)) {
    return digits.length >= 4 ? { kind: "id", digits } : null;
  }
  // Only characters found in names, so nobody can type a database wildcard.
  const words = text
    .replace(/[^\p{L}\p{M}\p{N}'’.\-\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean);
  return words.join("").length >= 2 ? { kind: "name", words } : null;
}

/** Names the hall, or the desk when it serves several halls. */
export function placeText(desk: Desk): string {
  return desk.halls.length === 1
    ? `in ${desk.halls[0]} Hall`
    : `at the ${desk.name} desk`;
}

export function roomText(
  student: FoundStudent,
  { withHall = false }: { withHall?: boolean } = {},
): string {
  const hall = withHall ? `${student.hall} Hall, ` : "";
  return `${hall}Room ${student.room} · Student ID ending ${student.idEnding}`;
}

export function countText(total: number, desk: Desk, text: string): string {
  const who = total === 1 ? "1 student" : `${total || "No"} students`;
  return `${who} ${placeText(desk)} ${total === 1 ? "matches" : "match"} “${text}”`;
}
