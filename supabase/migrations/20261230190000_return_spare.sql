-- Taking a spare back, and the small fixes the desk needs around it.
-- Design and reasons: docs/log/database.md
--
-- As in create_request, errors carry a short name in "hint" for the app.

-- When the student was last reminded to bring the spare back.
alter table public.spare_key_loans add column last_reminded_at timestamptz;

-- What a return led to, so the screen can say the right thing.
create type public.return_outcome as enum (
  'returned',             -- a normal return
  'request_cancelled',    -- back in time: no lock change, no charge
  'request_continues',    -- back in time, but another key to the room is missing
  'lock_already_changed'  -- the spare no longer fits the lock
);

-- Checks that the person asking works at a desk serving the loan's room, then
-- returns the loan. The locks make two desks take turns, in the same order as
-- the other functions: student, then room.
create function private.loan_for_desk(for_loan uuid) returns public.spare_key_loans
language plpgsql security definer set search_path = ''
as $$
declare
  loan public.spare_key_loans;
  loan_room uuid;
begin
  if private.my_role() is null or private.my_role() not in ('desk', 'admin') then
    raise exception 'only desk staff can do this' using errcode = '42501', hint = 'not_allowed';
  end if;
  select * into loan from public.spare_key_loans where id = for_loan;
  select ks.room_id into loan_room from public.keys k
  join public.room_key_sets ks on ks.id = k.key_set_id where k.id = loan.key_id;
  -- The key's room, not the student's: they may have moved out since.
  if loan_room is null or loan_room not in (select private.my_staff_room_ids()) then
    raise exception 'loan not found in your halls' using hint = 'loan_not_found';
  end if;

  perform 1 from public.students where id = loan.student_id for update;
  perform 1 from public.rooms where id = loan_room for no key update;
  select * into loan from public.spare_key_loans where id = for_loan for update;
  return loan;
end;
$$;

revoke execute on function private.loan_for_desk(uuid) from public, anon, authenticated;

-- Take a spare back -----------------------------------------------------------------

create function public.return_spare(for_loan uuid) returns public.return_outcome
language plpgsql security definer set search_path = ''
as $$
declare
  loan public.spare_key_loans := private.loan_for_desk(for_loan);
  worker uuid := (select auth.uid());
  spare public.keys;
  request public.requests;
  set_ended timestamptz;
  returned_note text;
begin
  if loan.returned_at is not null then
    raise exception 'this spare key is already returned' using hint = 'already_returned';
  end if;

  -- Every return closes the loan, and the spare is no longer missing.
  update public.spare_key_loans set returned_to = worker, returned_at = now() where id = loan.id;
  update public.keys set is_missing = false where id = loan.key_id returning * into spare;

  select ended_at into set_ended from public.room_key_sets where id = spare.key_set_id;
  select * into request from public.requests where id = loan.request_id for update;

  -- Too late: the lock is already changed.
  if set_ended is not null or (
    request.issue_type in ('lost', 'spare_not_returned')
    and request.status in ('installed', 'ready_for_pickup', 'picked_up')
  ) then
    return 'lock_already_changed'::public.return_outcome;
  end if;

  -- Was a lock change requested because of this spare?
  if request.issue_type is distinct from 'spare_not_returned' or request.status = 'key_found' then
    return 'returned'::public.return_outcome;
  end if;

  returned_note := 'Spare #' || spare.number || ' was returned by '
    || (select name from public.students where id = loan.student_id) || '.';

  -- The room still needs a new lock if a resident's own key is lost, or a
  -- roommate lost the spare they borrowed.
  if exists (
    select 1 from public.keys k
    where k.key_set_id = spare.key_set_id and k.is_missing and (
      k.type = 'own'
      or exists (select 1 from public.spare_key_loans l where l.key_id = k.id and l.returned_at is null)
    )
  ) then
    insert into public.request_notes (request_id, author_id, body)
    values (request.id, worker, returned_note || ' The lock change goes on, because another key is still missing.');
    return 'request_continues'::public.return_outcome;
  end if;

  update public.requests set status = 'key_found' where id = request.id;
  insert into public.request_events (request_id, actor_id, from_status, to_status)
  values (request.id, worker, request.status, 'key_found');
  insert into public.request_notes (request_id, author_id, body)
  values (request.id, worker, returned_note);
  return 'request_cancelled'::public.return_outcome;
end;
$$;

-- Undo a wrong click, for 15 minutes and only after a return that changed no request.
create function public.undo_return_spare(for_loan uuid) returns public.spare_key_loans
language plpgsql security definer set search_path = ''
as $$
declare
  loan public.spare_key_loans := private.loan_for_desk(for_loan);
begin
  if loan.returned_at is null then
    raise exception 'this spare key has not been returned' using hint = 'not_returned';
  elsif exists (select 1 from public.requests where id = loan.request_id and issue_type = 'spare_not_returned') then
    raise exception 'this return changed a request and cannot be undone' using hint = 'request_changed';
  elsif exists (
    select 1 from public.spare_key_loans l join public.keys k on k.id = l.key_id
    where l.returned_at is null and (l.key_id = loan.key_id or (l.student_id = loan.student_id and not k.is_missing))
  ) then
    raise exception 'this spare key has been lent again' using hint = 'spare_already_out';
  elsif loan.returned_at < now() - interval '15 minutes' then
    raise exception 'it is too late to undo this return' using hint = 'too_late_to_undo';
  end if;

  update public.spare_key_loans set returned_to = null, returned_at = null
  where id = loan.id returning * into loan;
  return loan;
end;
$$;

-- Undo "missing" -----------------------------------------------------------------------
-- For a spare that turns up in the wrong drawer, or was marked by mistake.

create function public.mark_spare_found(for_student uuid) returns public.keys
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
  elsif not spare.is_missing then
    raise exception 'this spare key is not marked missing' using hint = 'not_missing';
  elsif exists (
    select 1 from public.spare_key_loans l join public.requests r on r.id = l.request_id
    where l.key_id = spare.id and l.returned_at is null and r.issue_type = 'spare_not_returned'
  ) then
    -- Only a return may stop the lock change this spare caused.
    raise exception 'check this spare key in instead' using hint = 'return_instead';
  end if;

  update public.keys set is_missing = false where id = spare.id returning * into spare;

  -- The missing spare may be why the request is an emergency. Staff decide if it still is.
  request := private.open_lock_change(student.room_id);
  if own_key.is_missing and request.id is not null then
    insert into public.request_notes (request_id, author_id, body)
    values (request.id, (select auth.uid()), 'Spare #' || spare.number || ' for ' || student.name || ' is no longer missing.');
  end if;
  return spare;
end;
$$;

-- Reminders ----------------------------------------------------------------------------------
-- Only saves when the student was reminded. It sends nothing: emails come in Stage 3.

create function public.record_reminder(for_loan uuid) returns public.spare_key_loans
language plpgsql security definer set search_path = ''
as $$
declare
  loan public.spare_key_loans := private.loan_for_desk(for_loan);
begin
  if loan.returned_at is not null then
    raise exception 'this spare key is already returned' using hint = 'already_returned';
  end if;
  update public.spare_key_loans set last_reminded_at = now() where id = loan.id returning * into loan;
  return loan;
end;
$$;

revoke execute on function
  public.return_spare(uuid), public.undo_return_spare(uuid),
  public.mark_spare_found(uuid), public.record_reminder(uuid)
from public, anon;
grant execute on function
  public.return_spare(uuid), public.undo_return_spare(uuid),
  public.mark_spare_found(uuid), public.record_reminder(uuid)
to authenticated;
