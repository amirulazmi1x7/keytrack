-- Checks create_request: who may use it, what it saves, and when it refuses.
-- Everything here is fake and is undone at the end.
begin;
create extension if not exists pgtap with schema extensions;
-- Start from empty tables, so the fake data does not get in the way (also undone).
truncate public.desks, public.profiles, public.students cascade;
delete from auth.users;
select plan(37);

-- Short ids for the tests: pg_temp.u('a1') is 00000000-...-0000000000a1.
create function pg_temp.u(short text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-' || lpad(short, 12, '0'))::uuid;
$$;
create function pg_temp.log_in(who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(who), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

insert into auth.users (id, email) select pg_temp.u(x), x || '@example.test' from unnest(array['a1', 'a2', 'a3']) x;
insert into public.profiles (id, name, role) values
  (pg_temp.u('a1'), 'Worker', 'desk'), (pg_temp.u('a2'), 'Student', 'student'), (pg_temp.u('a3'), 'Key Shop', 'key_shop');
insert into public.desks (id, name) values (pg_temp.u('d1'), 'Test Desk 1'), (pg_temp.u('d2'), 'Test Desk 2');
insert into public.staff_desks values (pg_temp.u('a1'), pg_temp.u('d1'));
insert into public.halls (id, desk_id, name) values
  (pg_temp.u('b1'), pg_temp.u('d1'), 'Test Hall 1'), (pg_temp.u('b2'), pg_temp.u('d2'), 'Test Hall 2');

-- Double rooms 1 to 5 are in the worker's hall. Room 6 is not.
insert into public.rooms (id, hall_id, number)
  select pg_temp.u('c' || n), pg_temp.u(case when n = 6 then 'b2' else 'b1' end), n::text from generate_series(1, 6) n;
insert into public.room_key_sets (id, room_id, key_code)
  select pg_temp.u('f' || n), pg_temp.u('c' || n), 'TEST ' || n from generate_series(1, 6) n;

-- Residents 11 and 12 live in room 1, 21 and 22 in room 2, and so on.
insert into public.students (id, student_id, name, email, room_id, profile_id)
  select pg_temp.u(n || '' || p), '00000000' || n || p, 'Resident ' || n || p, 'r' || n || p || '@example.test', pg_temp.u('c' || n),
    case when n = 1 and p = 1 then pg_temp.u('a2') end
  from generate_series(1, 6) n, generate_series(1, 2) p;
insert into public.keys (key_set_id, number, type, pair, student_id)
  select pg_temp.u('f' || n), p, 'own'::public.key_type, p, pg_temp.u(n || '' || p) from generate_series(1, 6) n, generate_series(1, 2) p
  union all
  select pg_temp.u('f' || n), p + 2, 'spare'::public.key_type, p, null from generate_series(1, 6) n, generate_series(1, 2) p;

-- Room 2: resident 21's spare is missing.
update public.keys set is_missing = true where key_set_id = pg_temp.u('f2') and number = 3;
-- Lockout loans: 31 is past the grace period, 41 is overdue but within it, 51 is not due yet.
insert into public.spare_key_loans (key_id, student_id, reason, lent_by, lent_at, due_at)
  select k.id, pg_temp.u(v.n || '1'), 'lockout', pg_temp.u('a1'), now() - v.due_ago - interval '72 hours', now() - v.due_ago
  from (values (3, interval '73 hours'), (4, interval '71 hours'), (5, interval '-10 hours')) v (n, due_ago)
  join public.keys k on k.key_set_id = pg_temp.u('f' || v.n) and k.number = 3;

-- Who may use it -----------------------------------------------------------------
set local role anon;
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000011', 'lost')$$, '42501', null, 'a visitor cannot create a request');
reset role; select pg_temp.log_in('a2');
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000011', 'lost')$$,
  '42501', 'only desk staff can create requests', 'a student cannot use the desk''s function');
reset role; select pg_temp.log_in('a3');
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000011', 'lost')$$,
  '42501', 'only desk staff can create requests', 'the key shop cannot create a request');
reset role; select pg_temp.log_in('a1');
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000061', 'lost')$$,
  'P0001', 'student not found in your halls', 'a worker cannot create a request for another desk''s student');

-- Lost key, with a note and a spare ------------------------------------------------
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000011', 'lost', broken_because => 'bent')$$,
  'P0001', 'only a broken key has a broken reason', 'a lost key cannot have a broken reason');
select lives_ok($$select public.create_request('00000000-0000-0000-0000-000000000011', 'lost', note => ' Lost it outside ', lend_spare => true)$$,
  'a worker can report a lost key');
reset role;
select results_eq($$select status::text, emergency, room_id, created_by from public.requests where student_id = pg_temp.u('11')$$,
  $$values ('submitted', false, pg_temp.u('c1'), pg_temp.u('a1'))$$, 'the request is saved with the room and the worker');
select results_eq($$select e.from_status::text, e.to_status::text, e.actor_id from public.request_events e$$,
  $$values (null::text, 'submitted', pg_temp.u('a1'))$$, 'its history starts');
select results_eq($$select body, author_id from public.request_notes$$, $$values ('Lost it outside', pg_temp.u('a1'))$$, 'the note is saved');
select results_eq($$select number from public.keys where key_set_id = pg_temp.u('f1') and is_missing$$, $$values (1)$$, 'only the student''s own key is marked missing');
select results_eq($$select k.number, l.reason::text, l.due_at, l.returned_at, l.request_id is not null
  from public.spare_key_loans l join public.keys k on k.id = l.key_id where l.student_id = pg_temp.u('11')$$,
  $$values (3, 'lost', null::timestamptz, null::timestamptz, true)$$, 'their own spare is lent until pickup');

-- One lock change per room, one broken key per student --------------------------------
select pg_temp.log_in('a1');
select throws_like($$select public.create_request('00000000-0000-0000-0000-000000000012', 'lost')$$,
  'this room already has an open request: KR-%', 'a roommate''s lost key points to the open request');
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000012', 'broken')$$,
  'P0001', 'a broken key needs a reason', 'a broken key needs a reason');
select lives_ok($$select public.create_request('00000000-0000-0000-0000-000000000012', 'broken', broken_because => 'bent')$$,
  'a roommate can still report a broken key');
select throws_like($$select public.create_request('00000000-0000-0000-0000-000000000012', 'broken', broken_because => 'bent')$$,
  'this student already has an open request: KR-%', 'a second broken key request is refused');
reset role;
select is((select count(*)::int from public.keys where key_set_id = pg_temp.u('f1') and is_missing), 1, 'a broken key is not marked missing');
select is((select count(*)::int from public.request_notes), 1, 'no note means no empty note');

-- All or nothing: the spare is missing ---------------------------------------------------
select pg_temp.log_in('a1');
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000021', 'lost', note => 'x', lend_spare => true)$$,
  'P0001', 'this student''s spare key is missing', 'a missing spare cannot be lent');
reset role;
select is((select count(*)::int from public.requests where room_id = pg_temp.u('c2')), 0, 'and no half-finished request is left');
select is((select is_missing from public.keys where key_set_id = pg_temp.u('f2') and number = 1), false, 'and the own key is not marked missing');
select pg_temp.log_in('a1');
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000021', 'spare_not_returned')$$,
  'P0001', 'this student has no lockout loan to report', 'a student with no loan cannot be reported for one');
select lives_ok($$select public.create_request('00000000-0000-0000-0000-000000000021', 'lost', is_emergency => true)$$,
  'it can be sent without a spare, as an emergency');
reset role;
select is((select emergency from public.requests where room_id = pg_temp.u('c2')), true, 'the emergency flag is saved');

-- Spare not returned -------------------------------------------------------------------------
select pg_temp.log_in('a1');
select throws_like($$select public.create_request('00000000-0000-0000-0000-000000000041', 'spare_not_returned')$$,
  'the grace period has not ended%', 'an overdue spare within the grace period is refused');
select throws_like($$select public.create_request('00000000-0000-0000-0000-000000000051', 'spare_not_returned')$$,
  'the grace period has not ended%', 'a spare that is not due yet is refused');
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000031', 'spare_not_returned', lend_spare => true)$$,
  'P0001', 'the spare is the key that was not returned', 'the unreturned spare cannot be lent again');
select lives_ok($$select public.create_request('00000000-0000-0000-0000-000000000031', 'spare_not_returned')$$,
  'after the grace period the desk can ask for a lock change');
reset role;
select results_eq($$select number from public.keys where key_set_id = pg_temp.u('f3') and is_missing$$, $$values (3)$$,
  'the spare is marked missing, not the student''s own key');
select results_eq($$select l.request_id = r.id, l.returned_at is null, l.due_at is not null
  from public.spare_key_loans l join public.requests r on r.room_id = pg_temp.u('c3') where l.student_id = pg_temp.u('31')$$,
  $$values (true, true, true)$$, 'the overdue loan is linked and stays open');
select pg_temp.log_in('a1');
select throws_like($$select public.create_request('00000000-0000-0000-0000-000000000032', 'lost')$$,
  'this room already has an open request: KR-%', 'that lock change also covers a roommate''s lost key');
reset role;
update public.settings set value = '24' where name = 'overdue_grace_hours';
select pg_temp.log_in('a1');
select lives_ok($$select public.create_request('00000000-0000-0000-0000-000000000041', 'spare_not_returned')$$,
  'a shorter grace period in the settings takes effect');

-- A lockout that turns into a lost key ------------------------------------------------------------
select throws_ok($$select public.create_request('00000000-0000-0000-0000-000000000051', 'lost', lend_spare => true)$$,
  'P0001', 'this student already has a spare key out', 'a spare that is already out cannot be lent again');
select lives_ok($$select public.create_request('00000000-0000-0000-0000-000000000051', 'lost')$$,
  'a locked out student can report the key as lost');
reset role;
select results_eq($$select l.request_id = r.id, l.reason::text, l.due_at
  from public.spare_key_loans l join public.requests r on r.room_id = pg_temp.u('c5') where l.student_id = pg_temp.u('51')$$,
  $$values (true, 'lockout', null::timestamptz)$$, 'they keep the spare until pickup, and it still counts as a lockout');

-- Overall ---------------------------------------------------------------------------------------------
select is((select count(*)::int from public.requests), (select count(*)::int from public.request_events), 'every request has exactly one starting event');
select is((select count(distinct code)::int from public.requests), 6, 'every request has its own code');
select pg_temp.log_in('a1');
select throws_ok($$insert into public.requests (student_id, room_id, issue_type, created_by) values
  ('00000000-0000-0000-0000-000000000052', '00000000-0000-0000-0000-0000000000c5', 'lost', '00000000-0000-0000-0000-0000000000a1')$$, '42501', null, 'the function is still the only way in');
reset role;

select * from finish();
rollback;
