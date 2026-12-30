-- Checks taking a spare back: return_spare, undo_return_spare,
-- mark_spare_found and record_reminder.
-- Everything here is fake and is undone at the end.
begin;
create extension if not exists pgtap with schema extensions;
-- Start from empty tables, so the fake data does not get in the way (also undone).
truncate public.desks, public.profiles, public.students cascade;
delete from auth.users;
select plan(46);

create function pg_temp.u(short text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-' || lpad(short, 12, '0'))::uuid;
$$;
create function pg_temp.log_in(who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(who), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

insert into auth.users (id, email) select pg_temp.u(x), x || '@example.test' from unnest(array['a1', 'a2']) x;
insert into public.profiles (id, name, role) values (pg_temp.u('a1'), 'Worker', 'desk'), (pg_temp.u('a2'), 'Student', 'student');
insert into public.desks (id, name) values (pg_temp.u('d1'), 'Test Desk 1'), (pg_temp.u('d2'), 'Test Desk 2');
insert into public.staff_desks values (pg_temp.u('a1'), pg_temp.u('d1'));
insert into public.halls (id, desk_id, name) values
  (pg_temp.u('b1'), pg_temp.u('d1'), 'Test Hall 1'), (pg_temp.u('b2'), pg_temp.u('d2'), 'Test Hall 2');

-- Double rooms 1 to 7 are in the worker's hall. Room 8 is not.
-- Residents 11 and 12 live in room 1, 21 and 22 in room 2, and so on.
insert into public.rooms (id, hall_id, number)
  select pg_temp.u('c' || n), pg_temp.u(case when n = 8 then 'b2' else 'b1' end), n::text from generate_series(1, 8) n;
insert into public.room_key_sets (id, room_id, key_code)
  select pg_temp.u('f' || n), pg_temp.u('c' || n), 'TEST ' || n from generate_series(1, 8) n;
insert into public.students (id, student_id, name, email, room_id)
  select pg_temp.u(n || '' || p), '00000000' || n || p, 'Resident ' || n || p, 'r' || n || p || '@example.test', pg_temp.u('c' || n)
  from generate_series(1, 8) n, generate_series(1, 2) p;
insert into public.keys (key_set_id, number, type, pair, student_id)
  select pg_temp.u('f' || n), p, 'own'::public.key_type, p, pg_temp.u(n || '' || p) from generate_series(1, 8) n, generate_series(1, 2) p
  union all
  select pg_temp.u('f' || n), p + 2, 'spare'::public.key_type, p, null from generate_series(1, 8) n, generate_series(1, 2) p;

-- The first resident of every room borrowed spare 3 during a lockout, five days
-- before the grace period ended. Loan e1 is for room 1, and so on.
insert into public.spare_key_loans (id, key_id, student_id, reason, lent_by, lent_at, due_at)
  select pg_temp.u('e' || n), k.id, pg_temp.u(n || '1'), 'lockout', pg_temp.u('a1'), now() - interval '10 days', now() - interval '7 days'
  from generate_series(1, 8) n join public.keys k on k.key_set_id = pg_temp.u('f' || n) and k.number = 3;

create function pg_temp.spare_missing(room int) returns boolean language sql stable as $$
  select is_missing from public.keys where key_set_id = pg_temp.u('f' || room) and number = 3;
$$;
create function pg_temp.room_status(room int) returns text language sql stable as $$
  select status::text from public.requests where room_id = pg_temp.u('c' || room) and issue_type = 'spare_not_returned';
$$;

-- Who may use them -----------------------------------------------------------------
set local role anon;
select throws_ok($$select public.return_spare('00000000-0000-0000-0000-0000000000e1')$$, '42501', null, 'a visitor cannot take a spare back');
reset role; select pg_temp.log_in('a2');
select throws_ok($$select public.return_spare('00000000-0000-0000-0000-0000000000e1')$$, '42501', 'only desk staff can do this', 'a student cannot take a spare back');
select throws_ok($$select public.undo_return_spare('00000000-0000-0000-0000-0000000000e1')$$, '42501', 'only desk staff can do this', 'or undo a return');
select throws_ok($$select public.record_reminder('00000000-0000-0000-0000-0000000000e1')$$, '42501', 'only desk staff can do this', 'or record a reminder');
select throws_ok($$select public.mark_spare_found('00000000-0000-0000-0000-000000000011')$$, '42501', 'only desk staff can do this', 'or mark a spare found');
reset role; select pg_temp.log_in('a1');
select throws_ok($$select public.return_spare('00000000-0000-0000-0000-0000000000e8')$$, 'P0001', 'loan not found in your halls', 'a worker cannot take back another desk''s spare');
select throws_ok($$select public.return_spare('00000000-0000-0000-0000-0000000000ee')$$, 'P0001', 'loan not found in your halls', 'an unknown loan is refused');

-- Reminders ----------------------------------------------------------------------------
select lives_ok($$select public.record_reminder('00000000-0000-0000-0000-0000000000e1')$$, 'the desk can record a reminder');
reset role;
select is((select last_reminded_at from public.spare_key_loans where id = pg_temp.u('e1')), now(), 'its time is saved');

-- A normal return, and undoing it (room 1) ----------------------------------------------
select pg_temp.log_in('a1');
select throws_ok($$select public.undo_return_spare('00000000-0000-0000-0000-0000000000e1')$$, 'P0001', 'this spare key has not been returned', 'there must be a return to undo');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e1')::text, 'returned', 'an overdue spare without a request is a normal return');
reset role;
select results_eq($$select returned_to, returned_at from public.spare_key_loans where id = pg_temp.u('e1')$$,
  $$values (pg_temp.u('a1'), now())$$, 'who took it and when is saved');
select pg_temp.log_in('a1');
select throws_ok($$select public.return_spare('00000000-0000-0000-0000-0000000000e1')$$, 'P0001', 'this spare key is already returned', 'it cannot be returned twice');
select throws_ok($$select public.record_reminder('00000000-0000-0000-0000-0000000000e1')$$, 'P0001', 'this spare key is already returned', 'no reminder is needed after a return');
select lives_ok($$select public.undo_return_spare('00000000-0000-0000-0000-0000000000e1')$$, 'a wrong click can be undone');
reset role;
select results_eq($$select returned_to, returned_at, due_at from public.spare_key_loans where id = pg_temp.u('e1')$$,
  $$values (null::uuid, null::timestamptz, now() - interval '7 days')$$, 'the loan is open again, with the same due time');
select pg_temp.log_in('a1');
select public.return_spare('00000000-0000-0000-0000-0000000000e1');
select public.lend_spare('00000000-0000-0000-0000-000000000011');
select throws_ok($$select public.undo_return_spare('00000000-0000-0000-0000-0000000000e1')$$, 'P0001', 'this spare key has been lent again', 'a return cannot be undone once the spare is lent again');
reset role;
update public.spare_key_loans set returned_to = pg_temp.u('a1'), returned_at = now() where student_id = pg_temp.u('11') and returned_at is null;
update public.spare_key_loans set returned_at = now() - interval '16 minutes' where id = pg_temp.u('e1');
select pg_temp.log_in('a1');
select throws_ok($$select public.undo_return_spare('00000000-0000-0000-0000-0000000000e1')$$, 'P0001', 'it is too late to undo this return', 'an old return cannot be undone');

-- Returned in time: the lock change is cancelled (room 2) ----------------------------------
select public.create_request('00000000-0000-0000-0000-000000000021', 'spare_not_returned');
reset role;
select is(pg_temp.spare_missing(2), true, 'the spare is missing while the lock change is open');
update public.requests set status = 'records_updated' where room_id = pg_temp.u('c2');
select pg_temp.log_in('a1');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e2')::text, 'request_cancelled', 'returning it before the lock change cancels the request');
reset role;
select is(pg_temp.room_status(2), 'key_found', 'the request is cancelled');
select results_eq($$select e.from_status::text, e.to_status::text, e.actor_id from public.request_events e join public.requests r on r.id = e.request_id
  where r.room_id = pg_temp.u('c2') order by e.created_at desc limit 1$$,
  $$values ('records_updated', 'key_found', pg_temp.u('a1'))$$, 'the history says who cancelled it and from which step');
select is(pg_temp.spare_missing(2), false, 'the spare is no longer missing');
select is((select body from public.request_notes n join public.requests r on r.id = n.request_id where r.room_id = pg_temp.u('c2')),
  'Spare #3 was returned by Resident 21.', 'staff can read why');
select pg_temp.log_in('a1');
select throws_ok($$select public.undo_return_spare('00000000-0000-0000-0000-0000000000e2')$$, 'P0001', 'this return changed a request and cannot be undone', 'a cancelled request does not quietly come back');
select lives_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000021')$$, 'the spare can be lent again');

-- Returned too late (room 3) -------------------------------------------------------------------
select public.create_request('00000000-0000-0000-0000-000000000031', 'spare_not_returned');
reset role;
update public.requests set status = 'installed' where room_id = pg_temp.u('c3');
select pg_temp.log_in('a1');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e3')::text, 'lock_already_changed', 'after the lock change it is too late');
reset role;
select is(pg_temp.room_status(3), 'installed', 'the request goes on');
select isnt((select returned_at from public.spare_key_loans where id = pg_temp.u('e3')), null, 'but the loan is closed');

-- The room still needs a new lock (rooms 4 and 5) -------------------------------------------------
select pg_temp.log_in('a1');
select public.create_request('00000000-0000-0000-0000-000000000041', 'spare_not_returned');
select public.add_lost_key('00000000-0000-0000-0000-000000000042');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e4')::text, 'request_continues', 'a roommate''s lost key keeps the request going');
reset role;
select is(pg_temp.room_status(4), 'submitted', 'its status does not change');
select is(pg_temp.spare_missing(4), false, 'the returned spare is no longer missing');
select is((select body from public.request_notes n join public.requests r on r.id = n.request_id where r.room_id = pg_temp.u('c4') order by n.created_at desc limit 1),
  'Spare #3 was returned by Resident 41. The lock change goes on, because another key is still missing.', 'staff can read why it goes on');
select pg_temp.log_in('a1');
select public.create_request('00000000-0000-0000-0000-000000000051', 'spare_not_returned');
select public.lend_spare('00000000-0000-0000-0000-000000000052');
select public.mark_spare_missing('00000000-0000-0000-0000-000000000052');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e5')::text, 'request_continues', 'so does a spare the roommate borrowed and lost');

-- A lost key request does not depend on the spare (room 6) --------------------------------------------
select public.create_request('00000000-0000-0000-0000-000000000061', 'lost');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e6')::text, 'returned', 'returning a spare lent for a lost key is a normal return');
reset role;
select is((select status::text from public.requests where room_id = pg_temp.u('c6')), 'submitted', 'the lost key request stays open');
select pg_temp.log_in('a1');
select lives_ok($$select public.undo_return_spare('00000000-0000-0000-0000-0000000000e6')$$, 'and that return can be undone');
reset role;

-- The spare of an old lock
update public.room_key_sets set ended_at = now() where id = pg_temp.u('f6');
insert into public.room_key_sets (id, room_id, key_code) values (pg_temp.u('f9'), pg_temp.u('c6'), 'TEST 9');
select pg_temp.log_in('a1');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e6')::text, 'lock_already_changed', 'the desk is told when a returned spare no longer fits');

-- Undoing "missing" (room 7) ----------------------------------------------------------------------------
select throws_ok($$select public.mark_spare_found('00000000-0000-0000-0000-000000000072')$$, 'P0001', 'this spare key is not marked missing', 'only a missing spare can be found');
select public.mark_spare_missing('00000000-0000-0000-0000-000000000072');
select is((public.mark_spare_found('00000000-0000-0000-0000-000000000072')).is_missing, false, 'a spare that turns up is no longer missing');
select lives_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000072')$$, 'and can be lent');
select public.mark_spare_missing('00000000-0000-0000-0000-000000000071');
select is(public.return_spare('00000000-0000-0000-0000-0000000000e7')::text, 'returned', 'a lost spare can come back before a lock change is requested');
reset role;
select is(pg_temp.spare_missing(7), false, 'which also makes it not missing');

-- A spare with an open lock change must be returned, not just found
select pg_temp.log_in('a1');
select public.lend_spare('00000000-0000-0000-0000-000000000071');
select public.mark_spare_missing('00000000-0000-0000-0000-000000000071');
select public.create_request('00000000-0000-0000-0000-000000000071', 'spare_not_returned');
select throws_ok($$select public.mark_spare_found('00000000-0000-0000-0000-000000000071')$$, 'P0001', 'check this spare key in instead', 'finding it must go through the return');

-- An emergency caused by a missing spare
reset role;
delete from public.spare_key_loans where student_id = pg_temp.u('12');
select pg_temp.log_in('a1');
select public.create_request('00000000-0000-0000-0000-000000000012', 'lost');
select public.mark_spare_missing('00000000-0000-0000-0000-000000000012');
select public.mark_spare_found('00000000-0000-0000-0000-000000000012');
reset role;
select results_eq($$select r.emergency, (select n.body from public.request_notes n where n.request_id = r.id order by n.created_at desc limit 1)
  from public.requests r where r.room_id = pg_temp.u('c1')$$,
  $$values (true, 'Spare #4 for Resident 12 is no longer missing.')$$, 'staff are told, and the emergency flag stays for them to judge');
select is((select count(*)::int from public.request_events e join public.requests r on r.id = e.request_id where r.room_id in (pg_temp.u('c3'), pg_temp.u('c4'))), 2,
  'only a cancelled request gets a new history event');

select * from finish();
rollback;
