-- Group 1: places and people.
-- Design and reasons: docs/log/database.md

create type public.user_role as enum ('student', 'desk', 'key_shop', 'admin');

-- Places ---------------------------------------------------------------

create table public.desks (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> '')
);

create table public.halls (
  id uuid primary key default gen_random_uuid(),
  desk_id uuid not null references public.desks (id),
  name text not null unique check (btrim(name) <> '')
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  hall_id uuid not null references public.halls (id),
  number text not null check (btrim(number) <> ''), -- text, so "305A" works
  unique (hall_id, number) -- same hall cannot have two same room number
);

-- People ---------------------------------------------------------------

-- One row per person who can log in. The id is the login's own id.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  role public.user_role not null,
  current_desk_id uuid -- where they are working now; only filters the screen
);

-- The desks a worker may cover. This list controls access.
create table public.staff_desks (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  desk_id uuid not null references public.desks (id),
  primary key (profile_id, desk_id)
);

-- The current desk must be one of the worker's assigned desks.
-- If that assignment is removed, the current desk is cleared.
alter table public.profiles
  add constraint profiles_current_desk_is_assigned
  foreign key (id, current_desk_id)
  references public.staff_desks (profile_id, desk_id)
  on delete set null (current_desk_id);

-- One row per resident, with or without a login.
create table public.students (
  id uuid primary key default gen_random_uuid(),
  student_id text not null unique check (student_id ~ '^[0-9]{4,}$'),
  name text not null check (btrim(name) <> ''),
  email text not null check (btrim(email) <> ''),
  room_id uuid references public.rooms (id),
  profile_id uuid unique references public.profiles (id) on delete set null
);

create unique index students_email_key on public.students (lower(email));

-- Speed up looking things up by what they belong to.
create index halls_desk_id_idx on public.halls (desk_id);
create index staff_desks_desk_id_idx on public.staff_desks (desk_id);
create index students_room_id_idx on public.students (room_id);

-- Lock everything until the access rules are written ---------------------

alter table public.desks enable row level security;
alter table public.halls enable row level security;
alter table public.rooms enable row level security;
alter table public.profiles enable row level security;
alter table public.staff_desks enable row level security;
alter table public.students enable row level security;

revoke all on
  public.desks, public.halls, public.rooms,
  public.profiles, public.staff_desks, public.students
from anon, authenticated;
