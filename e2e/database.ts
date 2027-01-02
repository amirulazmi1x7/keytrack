import { execFileSync } from "node:child_process";
import { mkdirSync, rmdirSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";

const CONTAINER = "supabase_db_keytrack";

/** Runs SQL in the local database only: it goes through Docker, not a web address. */
export function sql(text: string): string {
  return execFileSync(
    "docker",
    ["exec", "-i", CONTAINER, "psql", "-U", "postgres", "-AtqX", "-v", "ON_ERROR_STOP=1"],
    { input: text, encoding: "utf8" },
  ).trim();
}

const room = (number: string) =>
  `(select r.id from rooms r join halls h on h.id = r.hall_id where h.name = 'Ogg' and r.number = '${number}')`;

// Everything a desk worker can change in a room.
const tables = (number: string) => ({
  requests: `room_id = ${room(number)}`,
  request_events: `request_id in (select id from requests where room_id = ${room(number)})`,
  request_notes: `request_id in (select id from requests where room_id = ${room(number)})`,
  keys: `key_set_id in (select id from room_key_sets where room_id = ${room(number)})`,
  spare_key_loans: `key_id in (select k.id from keys k join room_key_sets s on s.id = k.key_set_id where s.room_id = ${room(number)})`,
});

/**
 * Runs a test on one Ogg room as the fake data starts it, then puts the room
 * back exactly as it was, with anything a person tried there. Tests run at the
 * same time, so two that use the same room take turns.
 */
export async function withRoom(number: string, run: () => Promise<void>) {
  const unlock = await lockRoom(number);
  const names = Object.entries(tables(number));
  const before = names.map(([table, where]) => ({
    table,
    rows: sql(
      `select coalesce(jsonb_agg(t), '[]') from ${table} t where ${where};`,
    ),
  }));
  try {
    startFresh(number);
    await run();
  } finally {
    // "replica" skips the triggers that protect the history, for this change only.
    sql(
      [
        "begin; set local session_replication_role = replica;",
        ...names.toReversed().map(([table, where]) => `delete from ${table} where ${where};`),
        ...before.map(
          ({ table, rows }) =>
            `insert into ${table} select * from jsonb_populate_recordset(null::${table}, $saved$${rows}$saved$);`,
        ),
        "commit;",
      ].join("\n"),
    );
    unlock();
  }
}

// The keys that start out missing. See supabase/seed.sql.
const MISSING_AT_START: Record<string, string> = { "109": "1, 3", "118": "1" };

/** Takes back what was done in a room since the fake data was loaded. */
function startFresh(number: string) {
  const where = tables(number);
  const loaded = "(select min(created_at) from auth.users)";
  sql(
    `begin; set local session_replication_role = replica;
     delete from request_notes where ${where.request_notes} and created_at > ${loaded};
     delete from request_events where ${where.request_events} and created_at > ${loaded};
     delete from spare_key_loans where ${where.spare_key_loans} and lent_at > ${loaded};
     delete from requests where ${where.requests} and created_at > ${loaded};
     update spare_key_loans set returned_at = null, returned_to = null
       where ${where.spare_key_loans} and returned_at > ${loaded};
     update requests q set emergency = (q.code = 'KR-1054'), status = (
         select e.to_status from request_events e where e.request_id = q.id
         order by e.created_at desc limit 1)
       where ${where.requests};
     update keys set is_missing = number in (${MISSING_AT_START[number] ?? "0"})
       where ${where.keys};
     commit;`,
  );
}

/** Making a folder fails if it exists. Playwright empties test-results each run. */
async function lockRoom(number: string) {
  mkdirSync("test-results", { recursive: true });
  const folder = `test-results/room-${number}`;
  for (;;) {
    try {
      mkdirSync(folder);
      return () => rmdirSync(folder);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      await wait(100);
    }
  }
}

/** One value about the requests of an Ogg room, newest first. */
export function roomRequests(number: string): string[] {
  return sql(
    `select concat_ws(' ', q.issue_type, q.broken_reason, q.status, case when q.emergency then 'emergency' end)
     from requests q where q.room_id = ${room(number)} order by q.created_at desc;`,
  ).split("\n").filter(Boolean);
}

/** The spare loans still open in an Ogg room, such as "3 lost until pickup". */
export function openLoans(number: string): string[] {
  return sql(
    `select concat_ws(' ', k.number, l.reason, case when l.due_at is null then 'until pickup' else 'with a due time' end)
     from spare_key_loans l join keys k on k.id = l.key_id join room_key_sets s on s.id = k.key_set_id
     where s.room_id = ${room(number)} and l.returned_at is null order by k.number;`,
  ).split("\n").filter(Boolean);
}

export function setSpareMissing(number: string, studentName: string) {
  sql(
    `update keys set is_missing = true where type = 'spare' and (key_set_id, pair) in (
       select k.key_set_id, k.pair from keys k join students s on s.id = k.student_id
       join room_key_sets ks on ks.id = k.key_set_id
       where s.name = '${studentName}' and ks.room_id = ${room(number)} and ks.ended_at is null);`,
  );
}

export function lastNote(number: string): string {
  return sql(
    `select n.body from request_notes n join requests q on q.id = n.request_id
     where q.room_id = ${room(number)} order by n.created_at desc limit 1;`,
  );
}

/** Adds lockout loans from this semester that were already returned. */
export function addReturnedLockouts(number: string, studentName: string, times: number) {
  sql(
    `insert into spare_key_loans (key_id, student_id, reason, lent_by, lent_at, due_at, returned_to, returned_at)
     select sp.id, s.id, 'lockout', d.id, t, t + interval '72 hours', d.id, t + interval '1 hour'
     from generate_series(1, ${times}) n
     cross join lateral (select now() - make_interval(days => n) as t) day
     cross join (select id from profiles where role = 'desk' limit 1) d
     join students s on s.name = '${studentName}' and s.room_id = ${room(number)}
     join room_key_sets ks on ks.room_id = s.room_id and ks.ended_at is null
     join keys k on k.key_set_id = ks.id and k.student_id = s.id
     join keys sp on sp.key_set_id = ks.id and sp.type = 'spare' and sp.pair = k.pair;`,
  );
}
