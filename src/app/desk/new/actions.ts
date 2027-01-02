"use server";

import { requireRole } from "@/lib/auth";
import { findStudents } from "@/lib/student-data";
import { readSearch } from "@/lib/student-search";

/**
 * Searches from the New request page. This is an action, not a link, so names
 * and student IDs never end up in the page address or the browser history.
 */
export async function searchStudents(deskId: string, text: string) {
  await requireRole("desk");
  const search = readSearch(String(text).slice(0, 100));
  return search ? findStudents(deskId, search) : { students: [], total: 0 };
}
