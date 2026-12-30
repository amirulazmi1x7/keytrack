-- Group 3: room keys, spare key loans and settings.
-- Design and reasons: docs/log/database.md

create type public.key_type as enum ('own', 'spare');
create type public.loan_reason as enum ('lockout', 'lost', 'broken');

-- One row per key code a room has had. A core change ends one and starts the next.
create table public.room_key_sets (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id),
  key_code text not null check (btrim(key_code) <> ''), -- the code stamped on the keys
  request_id uuid unique references public.requests (id), -- empty for the room's first code
  started_at timestamptz not null default now(),
  ended_at timestamptz check (ended_at >= started_at) -- empty while the code is in use
);

create unique index room_key_sets_one_in_use_per_room
  on public.room_key_sets (room_id) where ended_at is null;
create index room_key_sets_room_id_idx on public.room_key_sets (room_id);

-- Every key to a room. In a double, 1 and 2 are the residents' own keys,
-- 3 and 4 are spares, and the pairs are 1-3 and 2-4.
create table public.keys (
  id uuid primary key default gen_random_uuid(),
  key_set_id uuid not null references public.room_key_sets (id),
  number int not null,
  type public.key_type not null,
  pair int not null check (pair > 0),
  student_id uuid references public.students (id), -- who holds an own key; stays set if they lose it
  is_missing boolean not null default false,
  unique (key_set_id, number),
  unique (key_set_id, type, pair),
  unique (key_set_id, student_id),
  constraint keys_number_matches_pair
    check ((type = 'own' and number = pair) or (type = 'spare' and number > pair)),
  constraint keys_spare_has_no_holder
    check (type = 'own' or student_id is null)
);

create index keys_student_id_idx on public.keys (student_id);

-- One row each time a spare is lent. A spare is out while returned_at is empty.
create table public.spare_key_loans (
  id uuid primary key default gen_random_uuid(),
  key_id uuid not null references public.keys (id),
  student_id uuid not null references public.students (id),
  reason public.loan_reason not null,
  request_id uuid references public.requests (id),
  lent_by uuid not null references public.profiles (id),
  lent_at timestamptz not null default now(),
  due_at timestamptz check (due_at > lent_at), -- empty when due at key pickup
  returned_to uuid references public.profiles (id),
  returned_at timestamptz check (returned_at >= lent_at),

  -- A lockout may have no request, but then it needs a return time.
  constraint loans_request_or_due_time
    check (request_id is not null or (reason = 'lockout' and due_at is not null)),
  constraint loans_return_is_complete
    check ((returned_at is null) = (returned_to is null))
);

create unique index loans_one_open_per_key
  on public.spare_key_loans (key_id) where returned_at is null;
create index loans_key_id_idx on public.spare_key_loans (key_id);
create index loans_student_id_idx on public.spare_key_loans (student_id);
create index loans_request_id_idx on public.spare_key_loans (request_id);

-- Lending rules that involve more than one table.
create function public.check_spare_key_loan() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  spare public.keys;
  key_set public.room_key_sets;
begin
  if tg_op = 'UPDATE' and (new.key_id, new.student_id) is distinct from (old.key_id, old.student_id) then
    raise exception 'a loan cannot be moved to another key or student';
  end if;

  -- Locking the student and the key makes two desks lending at once take turns.
  if tg_op = 'INSERT' then
    perform 1 from public.students where id = new.student_id for update;
    select * into spare from public.keys where id = new.key_id for update;
  else
    select * into spare from public.keys where id = new.key_id;
  end if;
  select * into key_set from public.room_key_sets where id = spare.key_set_id;

  if tg_op = 'INSERT' then
    if spare.type is distinct from 'spare' then
      raise exception 'only spare keys can be lent';
    end if;
    if spare.is_missing then
      raise exception 'this spare key is missing';
    end if;
    if key_set.ended_at is not null then
      raise exception 'this spare key is for an old lock';
    end if;
    if not exists (
      select 1 from public.keys own
      where own.key_set_id = spare.key_set_id and own.type = 'own'
        and own.pair = spare.pair and own.student_id = new.student_id
    ) then
      raise exception 'students can only borrow the spare paired with their own key';
    end if;
    if exists (
      select 1 from public.spare_key_loans l join public.keys k on k.id = l.key_id
      where l.student_id = new.student_id and l.returned_at is null and not k.is_missing
    ) then
      raise exception 'this student already has a spare key out';
    end if;
  end if;

  if new.request_id is not null and not exists (
    select 1 from public.requests r where r.id = new.request_id and r.room_id = key_set.room_id
  ) then
    raise exception 'the request is for a different room';
  end if;

  return new;
end;
$$;

revoke execute on function public.check_spare_key_loan() from public, anon, authenticated;

create trigger check_spare_key_loan
  before insert or update of key_id, student_id, request_id on public.spare_key_loans
  for each row execute function public.check_spare_key_loan();

-- Rules an admin can change without new code.
create table public.settings (
  name text primary key,
  value text not null check (btrim(value) <> ''),
  constraint settings_value_fits_name check (
    case
      when name in ('lockout_loan_hours', 'free_loans_per_semester') then value ~ '^[0-9]+$'
      when name = 'semester_start' then value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      else true
    end
  )
);

-- Placeholders. Housing has not confirmed any of these.
insert into public.settings (name, value) values
  ('lockout_loan_hours', '72'),
  ('free_loans_per_semester', '2'),
  ('semester_start', '2026-09-01'),
  ('lost_key_fee', '$XX'),
  ('late_loan_fee', '$XX'),
  ('extra_loan_fee', '$XX');

-- Lock everything until the access rules are written ---------------------

alter table public.room_key_sets enable row level security;
alter table public.keys enable row level security;
alter table public.spare_key_loans enable row level security;
alter table public.settings enable row level security;

revoke all on public.room_key_sets, public.keys, public.spare_key_loans, public.settings
  from anon, authenticated;
