-- Group 2: key requests, their history and staff notes.
-- Design and reasons: docs/log/database.md

create type public.issue_type as enum ('lost', 'broken');
create type public.broken_reason as enum ('bent', 'key_not_working', 'fob_not_working');
create type public.request_status as enum (
  'submitted', 'received', 'scheduled', 'records_updated',
  'installed', 'ready_for_pickup', 'picked_up', 'key_found'
);

-- Hands out the numbers in request codes: KR-1001, KR-1002, ...
create sequence public.request_code_seq start 1001;

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default 'KR-' || nextval('public.request_code_seq'),
  student_id uuid not null references public.students (id), -- the students row, not the Wiscard number
  room_id uuid not null references public.rooms (id),       -- the room at the time of the request
  issue_type public.issue_type not null,
  broken_reason public.broken_reason,
  emergency boolean not null default false,
  status public.request_status not null default 'submitted',
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),

  -- A broken key needs a reason. A lost key must not have one.
  constraint requests_broken_reason_matches_issue
    check ((issue_type = 'broken') = (broken_reason is not null))
);

alter sequence public.request_code_seq owned by public.requests.code;

-- Until the lock is changed, a room has one open lost key request,
-- because that lock change replaces every key to the room.
create unique index requests_one_open_lost_per_room
  on public.requests (room_id)
  where issue_type = 'lost'
    and status in ('submitted', 'received', 'scheduled', 'records_updated');

-- A student has one open broken key request.
create unique index requests_one_open_broken_per_student
  on public.requests (student_id)
  where issue_type = 'broken'
    and status not in ('picked_up', 'key_found');

create index requests_room_id_idx on public.requests (room_id);
create index requests_student_id_idx on public.requests (student_id);

-- One row per status change.
create table public.request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id),
  actor_id uuid not null references public.profiles (id),
  from_status public.request_status, -- empty for the first event
  to_status public.request_status not null,
  -- clock_timestamp gives events saved together different times, so they stay in order
  created_at timestamptz not null default clock_timestamp(),
  check (from_status is distinct from to_status)
);

create index request_events_request_id_idx on public.request_events (request_id, created_at);

-- Staff-only notes. A separate table because access rules hide rows, not columns.
create table public.request_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id),
  author_id uuid not null references public.profiles (id),
  body text not null check (btrim(body) <> ''),
  created_at timestamptz not null default clock_timestamp()
);

create index request_notes_request_id_idx on public.request_notes (request_id, created_at);

-- History can be added to, but never edited or deleted.
create function public.block_history_changes() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'request history cannot be edited or deleted';
end;
$$;

revoke execute on function public.block_history_changes() from public, anon, authenticated;

create trigger request_events_are_permanent
  before update or delete on public.request_events
  for each row execute function public.block_history_changes();

-- Lock everything until the access rules are written ---------------------

alter table public.requests enable row level security;
alter table public.request_events enable row level security;
alter table public.request_notes enable row level security;

revoke all on public.requests, public.request_events, public.request_notes
  from anon, authenticated;
revoke all on sequence public.request_code_seq from anon, authenticated;
