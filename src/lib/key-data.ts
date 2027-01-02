import "server-only";
import { isDeskError, type DeskError } from "./desk-errors";
import type { KeySituation, Settings } from "./key-situation";
import { createClient } from "./supabase/server";

async function connect() {
  const supabase = await createClient();
  if (!supabase) throw new Error("This site has no database");
  return supabase;
}

type KeyRow = {
  number: number;
  type: "own" | "spare";
  pair: number;
  student_id: string | null;
  is_missing: boolean;
  spare_key_loans: { id: string; lent_at: string; due_at: string | null }[];
};

/** The student's keys as they are now, or null if this desk may not see them. */
export async function getKeySituation(
  studentId: string,
): Promise<KeySituation | null> {
  const supabase = await connect();
  const student = await supabase
    .from("students")
    .select("room_id")
    .eq("id", studentId)
    .maybeSingle<{ room_id: string | null }>();
  if (student.error) {
    throw new Error("Could not load the student", { cause: student.error });
  }
  if (!student.data?.room_id) return null;

  const [keys, lockouts] = await Promise.all([
    supabase
      .from("keys")
      .select(
        "number, type, pair, student_id, is_missing, room_key_sets!inner(), spare_key_loans(id, lent_at, due_at)",
      )
      .eq("room_key_sets.room_id", student.data.room_id)
      .is("room_key_sets.ended_at", null)
      .is("spare_key_loans.returned_at", null)
      .overrideTypes<KeyRow[], { merge: false }>(),
    supabase.rpc("count_lockout_loans", { for_student: studentId }),
  ]);
  const error = keys.error ?? lockouts.error;
  if (error) throw new Error("Could not load the keys", { cause: error });

  const rows = keys.data ?? [];
  const own = rows.find(
    (key) => key.type === "own" && key.student_id === studentId,
  );
  const spare = rows.find(
    (key) => key.type === "spare" && key.pair === own?.pair,
  );
  const loan = spare?.spare_key_loans[0];
  return {
    ownKeyMissing: own?.is_missing ?? false,
    spare: spare ? { number: spare.number, isMissing: spare.is_missing } : null,
    loan: loan
      ? { id: loan.id, lentAt: loan.lent_at, dueAt: loan.due_at }
      : null,
    lockoutLoans: Number(lockouts.data),
  };
}

export async function getSettings(): Promise<Settings> {
  const supabase = await connect();
  const { data, error } = await supabase
    .from("settings")
    .select("name, value")
    .overrideTypes<{ name: string; value: string }[], { merge: false }>();
  if (error) throw new Error("Could not load the settings", { cause: error });
  const value = (name: string) => {
    const row = data.find((setting) => setting.name === name);
    if (!row) throw new Error(`The setting ${name} is missing`);
    return row.value;
  };
  return {
    loanHours: Number(value("lockout_loan_hours")),
    freeLoans: Number(value("free_loans_per_semester")),
    lostKeyFee: value("lost_key_fee"),
    lateLoanFee: value("late_loan_fee"),
    extraLoanFee: value("extra_loan_fee"),
  };
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: DeskError };

/** Calls a database function. Errors with a known name come back as a result. */
export async function callDatabase<T>(
  name: string,
  input: Record<string, unknown>,
): Promise<Result<T>> {
  const supabase = await connect();
  const { data, error } = await supabase.rpc(name, input);
  if (!error) return { ok: true, data: data as T };
  if (isDeskError(error.hint)) return { ok: false, error: error.hint };
  throw new Error(`${name} failed`, { cause: error });
}
