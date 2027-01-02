"use server";

import { requireRole } from "@/lib/auth";
import { callDatabase, getKeySituation } from "@/lib/key-data";
import {
  NOTE_LENGTH,
  type BrokenReason,
  type RequestIssue,
  type ReturnOutcome,
} from "@/lib/key-situation";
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

/** The student's keys, for the steps after "Find the student". */
export async function loadKeys(studentId: string) {
  await requireRole("desk");
  return getKeySituation(studentId);
}

export type RequestInput = {
  studentId: string;
  issue: RequestIssue;
  reason: BrokenReason | null;
  emergency: boolean;
  note: string;
  lendSpare: boolean;
};

/** The database checks every rule again, and saves all of it or nothing. */
export async function sendRequest(input: RequestInput) {
  await requireRole("desk");
  return callDatabase<{ code: string; created_at: string }>("create_request", {
    for_student: input.studentId,
    issue: input.issue,
    broken_because: input.reason,
    is_emergency: input.emergency,
    note: String(input.note).slice(0, NOTE_LENGTH),
    lend_spare: input.lendSpare,
  });
}

/** Lends the student's own spare. The database sets the return time. */
export async function lendSpare(studentId: string) {
  await requireRole("desk");
  return callDatabase<{ lent_at: string; due_at: string | null }>(
    "lend_spare",
    { for_student: studentId },
  );
}

/** Adds a roommate's lost key to the lock change their room is waiting for. */
export async function addLostKey(input: {
  studentId: string;
  note: string;
  lendSpare: boolean;
}) {
  await requireRole("desk");
  return callDatabase<{ code: string; emergency: boolean }>("add_lost_key", {
    for_student: input.studentId,
    note: String(input.note).slice(0, NOTE_LENGTH),
    lend_spare: input.lendSpare,
  });
}

export async function returnSpare(loanId: string) {
  await requireRole("desk");
  return callDatabase<ReturnOutcome>("return_spare", { for_loan: loanId });
}

export async function undoReturnSpare(loanId: string) {
  await requireRole("desk");
  return callDatabase<unknown>("undo_return_spare", { for_loan: loanId });
}

export async function markSpareMissing(studentId: string) {
  await requireRole("desk");
  return callDatabase<unknown>("mark_spare_missing", {
    for_student: studentId,
  });
}

export async function markSpareFound(studentId: string) {
  await requireRole("desk");
  return callDatabase<unknown>("mark_spare_found", { for_student: studentId });
}
