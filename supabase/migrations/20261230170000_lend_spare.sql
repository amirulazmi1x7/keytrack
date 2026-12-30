-- Lending: what the desk does when a student is locked out, when a roommate
-- loses their key too, and when a spare is gone.
-- Design and reasons: docs/log/database.md
--
-- As in create_request, errors carry a short name in "hint" for the app.

-- Shared steps ------------------------------------------------------------------

-- Checks that the person asking works at a desk serving this student's hall,
-- then returns the student. Locking the row makes two desks take turns.
create function private.student_for_desk(for_student uuid) returns public.students
language plpgsql security definer set search_path = ''
as $$
declare
  student public.students;
begin
  if private.my_role() is null or private.my_role() not in ('desk', 'admin') then
    raise exception 'only desk staff can do this' using errcode = '42501', hint = 'not_allowed';
  end if;
  select * into student from public.students where id = for_student for update;
  if student.room_id is null or student.room_id not in (select private.my_staff_room_ids()) then
    raise exception 'student not found in your halls' using hint = 'student_not_found';
  end if;
  return student;
end;
$$;

-- The student's own key for the current lock.
create function private.own_key(student public.students) returns public.keys
language sql stable security definer set search_path = ''
as $$
  select k from public.keys k
  join public.room_key_sets ks on ks.id = k.key_set_id
  where ks.room_id = student.room_id and ks.ended_at is null
    and k.type = 'own' and k.student_id = student.id;
$$;

-- The spare paired with an own key.
create function private.paired_spare(own_key public.keys) returns public.keys
language sql stable security definer set search_path = ''
as $$
  select k from public.keys k
  where k.key_set_id = own_key.key_set_id and k.type = 'spare' and k.pair = own_key.pair;
$$;

-- The room's request for a lock change that has not happened yet.
create function private.open_lock_change(for_room uuid) returns public.requests
language sql stable security definer set search_path = ''
as $$
  select r from public.requests r
  where r.room_id = for_room and r.issue_type in ('lost', 'spare_not_returned')
    and r.status in ('submitted', 'received', 'scheduled', 'records_updated');
$$;

-- Stops with a clear message if this spare cannot be lent right now.
create function private.check_spare_is_free(spare public.keys) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if spare.id is null then
    raise exception 'no spare key is recorded for this student' using hint = 'no_spare';
  elsif spare.is_missing then
    raise exception 'this student''s spare key is missing' using hint = 'spare_missing';
  elsif exists (select 1 from public.spare_key_loans where key_id = spare.id and returned_at is null) then
    raise exception 'this student already has a spare key out' using hint = 'spare_already_out';
  end if;
end;
$$;

-- Only the functions below use these. Nobody calls them directly.
revoke execute on function
  private.student_for_desk(uuid), private.own_key(public.students), private.paired_spare(public.keys),
  private.open_lock_change(uuid), private.check_spare_is_free(public.keys)
from public, anon, authenticated;

-- Lend a spare --------------------------------------------------------------------

create function public.lend_spare(for_student uuid) returns public.spare_key_loans
language plpgsql security definer set search_path = ''
as $$
declare
  student public.students := private.student_for_desk(for_student);
  own_key public.keys := private.own_key(student);
  spare public.keys := private.paired_spare(own_key);
  request public.requests;
  loan public.spare_key_loans;
begin
  perform private.check_spare_is_free(spare);

  -- Is this for a lost or broken key that was already reported?
  if own_key.is_missing then
    request := private.open_lock_change(student.room_id);
  end if;
  if request.id is null then
    select * into request from public.requests r
    where r.student_id = student.id and r.issue_type = 'broken' and r.status not in ('picked_up', 'key_found');
  end if;

  if request.id is not null then
    -- Yes: they keep the spare until the new key is picked up.
    insert into public.spare_key_loans (key_id, student_id, reason, request_id, lent_by)
    values (spare.id, student.id,
      case when request.issue_type = 'broken' then 'broken' else 'lost' end::public.loan_reason,
      request.id, (select auth.uid()))
    returning * into loan;
  else
    -- No: a lockout, with a return time from the settings.
    insert into public.spare_key_loans (key_id, student_id, reason, lent_by, due_at)
    values (spare.id, student.id, 'lockout', (select auth.uid()),
      now() + make_interval(hours => (select value::int from public.settings where name = 'lockout_loan_hours')))
    returning * into loan;
  end if;

  return loan;
end;
$$;

-- How many lockout loans a student has had this semester, so the desk can
-- mention a charge. It never stops a loan.
create function public.count_lockout_loans(for_student uuid) returns int
language plpgsql security definer set search_path = ''
as $$
declare
  student public.students := private.student_for_desk(for_student);
begin
  return (
    select count(*) from public.spare_key_loans l
    where l.student_id = student.id and l.reason = 'lockout'
      and l.lent_at >= (select value::date from public.settings where name = 'semester_start')::timestamp
        at time zone 'America/Chicago'
  );
end;
$$;

-- A roommate loses their key too -------------------------------------------------------
-- The room already has a lock change on the way, so no second request is made.

create function public.add_lost_key(
  for_student uuid,
  note text default null,
  lend_spare boolean default false
) returns public.requests
language plpgsql security definer set search_path = ''
as $$
declare
  student public.students := private.student_for_desk(for_student);
  own_key public.keys;
  spare public.keys;
  request public.requests;
begin
  perform 1 from public.rooms where id = student.room_id for no key update;
  own_key := private.own_key(student);
  spare := private.paired_spare(own_key);
  request := private.open_lock_change(student.room_id);

  if request.id is null then
    raise exception 'this room has no open lock change' using hint = 'no_open_request';
  elsif own_key.id is null then
    raise exception 'no key is recorded for this student' using hint = 'no_key';
  elsif own_key.is_missing then
    raise exception 'this student''s key is already reported lost' using hint = 'already_reported';
  end if;
  if lend_spare then
    perform private.check_spare_is_free(spare);
  end if;

  update public.keys set is_missing = true where id = own_key.id;
  insert into public.request_notes (request_id, author_id, body)
  values (request.id, (select auth.uid()), btrim(student.name || ' also lost their key. ' || coalesce(btrim(note), '')));

  if lend_spare then
    insert into public.spare_key_loans (key_id, student_id, reason, request_id, lent_by)
    values (spare.id, student.id, 'lost', request.id, (select auth.uid()));
  else
    -- If they already borrowed their spare in a lockout, they keep it until pickup.
    update public.spare_key_loans set request_id = request.id, due_at = null
    where key_id = spare.id and student_id = student.id and returned_at is null and request_id is null;
  end if;

  -- Their own key and their spare are both gone: they cannot get in.
  if spare.is_missing then
    update public.requests set emergency = true where id = request.id;
  end if;

  select * into request from public.requests where id = request.id;
  return request;
end;
$$;

-- A spare is gone --------------------------------------------------------------------------
-- If the student has it, their loan stays open, because it never came back.

create function public.mark_spare_missing(for_student uuid) returns public.keys
language plpgsql security definer set search_path = ''
as $$
declare
  student public.students := private.student_for_desk(for_student);
  own_key public.keys;
  spare public.keys;
  request public.requests;
begin
  perform 1 from public.rooms where id = student.room_id for no key update;
  own_key := private.own_key(student);
  spare := private.paired_spare(own_key);
  if spare.id is null then
    raise exception 'no spare key is recorded for this student' using hint = 'no_spare';
  elsif spare.is_missing then
    raise exception 'this spare key is already marked missing' using hint = 'already_missing';
  end if;

  update public.keys set is_missing = true where id = spare.id returning * into spare;

  -- Their own key was already lost, so now they cannot get in.
  request := private.open_lock_change(student.room_id);
  if own_key.is_missing and request.id is not null then
    update public.requests set emergency = true where id = request.id;
    insert into public.request_notes (request_id, author_id, body)
    values (request.id, (select auth.uid()), 'Spare #' || spare.number || ' for ' || student.name || ' is missing too.');
  end if;

  return spare;
end;
$$;

revoke execute on function
  public.lend_spare(uuid), public.count_lockout_loans(uuid),
  public.add_lost_key(uuid, text, boolean), public.mark_spare_missing(uuid)
from public, anon;
grant execute on function
  public.lend_spare(uuid), public.count_lockout_loans(uuid),
  public.add_lost_key(uuid, text, boolean), public.mark_spare_missing(uuid)
to authenticated;
