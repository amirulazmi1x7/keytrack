-- The desk's "Send to key shop" button: one function that saves everything
-- about a new request, or nothing at all.
-- Design and reasons: docs/log/database.md

-- One open lock change per room, whether for a lost key or an unreturned spare.
drop index public.requests_one_open_lost_per_room;
create unique index requests_one_open_lock_change_per_room
  on public.requests (room_id)
  where issue_type in ('lost', 'spare_not_returned')
    and status in ('submitted', 'received', 'scheduled', 'records_updated');

-- How long after the return time the desk waits before asking for a lock change.
alter table public.settings drop constraint settings_value_fits_name;
alter table public.settings add constraint settings_value_fits_name check (
  case
    when name in ('lockout_loan_hours', 'overdue_grace_hours', 'free_loans_per_semester') then value ~ '^[0-9]+$'
    when name = 'semester_start' then value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    else true
  end
);
insert into public.settings (name, value) values ('overdue_grace_hours', '72'); -- placeholder

-- Errors carry a short name in "hint", so the app can choose what to show
-- without reading the message.
create function public.create_request(
  for_student uuid,
  issue public.issue_type,
  broken_because public.broken_reason default null,
  is_emergency boolean default false,
  note text default null,
  lend_spare boolean default false
) returns public.requests
language plpgsql security definer set search_path = ''
as $$
declare
  worker uuid := (select auth.uid());
  student public.students;
  own_key public.keys;
  spare public.keys;
  loan public.spare_key_loans; -- a spare this student already has out
  open_code text;
  allowed_from timestamptz;
  request public.requests;
begin
  -- Who is asking, and for whom?
  if private.my_role() is null or private.my_role() not in ('desk', 'admin') then
    raise exception 'only desk staff can create requests' using errcode = '42501', hint = 'not_allowed';
  end if;

  select * into student from public.students where id = for_student for update;
  if student.room_id is null or student.room_id not in (select private.my_staff_room_ids()) then
    raise exception 'student not found in your halls' using hint = 'student_not_found';
  end if;

  -- Makes two desks sending for the same room at once take turns.
  perform 1 from public.rooms where id = student.room_id for no key update;

  -- Is the form complete?
  if issue = 'broken' and broken_because is null then
    raise exception 'a broken key needs a reason' using hint = 'reason_required';
  elsif issue <> 'broken' and broken_because is not null then
    raise exception 'only a broken key has a broken reason' using hint = 'reason_not_allowed';
  end if;

  -- Is there already a request for this?
  if issue = 'broken' then
    select code into open_code from public.requests r
    where r.student_id = student.id and r.issue_type = 'broken' and r.status not in ('picked_up', 'key_found');
    if found then
      raise exception 'this student already has an open request: %', open_code
        using hint = 'request_already_open', detail = open_code;
    end if;
  else
    select code into open_code from public.requests r
    where r.room_id = student.room_id and r.issue_type in ('lost', 'spare_not_returned')
      and r.status in ('submitted', 'received', 'scheduled', 'records_updated');
    if found then
      raise exception 'this room already has an open request: %', open_code
        using hint = 'request_already_open', detail = open_code;
    end if;
  end if;

  -- The student's own key, its paired spare, and any loan still open.
  select k.* into own_key from public.keys k
  join public.room_key_sets ks on ks.id = k.key_set_id
  where ks.room_id = student.room_id and ks.ended_at is null
    and k.type = 'own' and k.student_id = student.id;
  select k.* into spare from public.keys k
  where k.key_set_id = own_key.key_set_id and k.type = 'spare' and k.pair = own_key.pair;
  select l.* into loan from public.spare_key_loans l
  where l.key_id = spare.id and l.student_id = student.id and l.returned_at is null;

  if issue = 'spare_not_returned' then
    if lend_spare then
      raise exception 'the spare is the key that was not returned' using hint = 'cannot_lend_spare';
    end if;
    if loan.id is null or loan.due_at is null then
      raise exception 'this student has no lockout loan to report' using hint = 'no_loan';
    end if;
    allowed_from := loan.due_at + make_interval(hours =>
      (select value::int from public.settings where name = 'overdue_grace_hours'));
    if now() < allowed_from then
      raise exception 'the grace period has not ended: a lock change can be requested from %', allowed_from
        using hint = 'grace_period', detail = allowed_from::text;
    end if;
  elsif lend_spare then
    if spare.id is null then
      raise exception 'no spare key is recorded for this student' using hint = 'no_spare';
    elsif spare.is_missing then
      raise exception 'this student''s spare key is missing' using hint = 'spare_missing';
    elsif loan.id is not null then
      raise exception 'this student already has a spare key out' using hint = 'spare_already_out';
    end if;
  end if;

  -- Save everything. If any step fails, none of it is kept.
  insert into public.requests (student_id, room_id, issue_type, broken_reason, emergency, created_by)
  values (student.id, student.room_id, issue, broken_because, is_emergency, worker)
  returning * into request;

  insert into public.request_events (request_id, actor_id, to_status)
  values (request.id, worker, 'submitted');

  if btrim(coalesce(note, '')) <> '' then
    insert into public.request_notes (request_id, author_id, body)
    values (request.id, worker, btrim(note));
  end if;

  if issue = 'lost' then
    update public.keys set is_missing = true where id = own_key.id;
  elsif issue = 'spare_not_returned' then
    update public.keys set is_missing = true where id = spare.id;
    update public.spare_key_loans set request_id = request.id where id = loan.id;
  end if;

  if lend_spare then
    insert into public.spare_key_loans (key_id, student_id, reason, request_id, lent_by)
    values (spare.id, student.id, issue::text::public.loan_reason, request.id, worker);
  elsif issue <> 'spare_not_returned' and loan.id is not null and loan.request_id is null then
    -- A lockout that turned into a lost or broken key: they keep the spare
    -- they already have, now due when the new key is picked up.
    update public.spare_key_loans set request_id = request.id, due_at = null where id = loan.id;
  end if;

  return request;
end;
$$;

revoke execute on function public.create_request(uuid, public.issue_type, public.broken_reason, boolean, text, boolean) from public, anon;
grant execute on function public.create_request(uuid, public.issue_type, public.broken_reason, boolean, text, boolean) to authenticated;
