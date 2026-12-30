-- Checks the lending functions: lend_spare, add_lost_key, mark_spare_missing
-- and count_lockout_loans. Everything here is fake and is undone at the end.
begin;
create extension if not exists pgtap with schema extensions;
-- Start from empty tables, so the fake data does not get in the way (also undone).
truncate public.desks, public.profiles, public.students cascade;
delete from auth.users;
select plan(45);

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

-- Double rooms 1 to 5 are in the worker's hall. Room 6 is not.
-- Residents 11 and 12 live in room 1, 21 and 22 in room 2, and so on.
insert into public.rooms (id, hall_id, number)
  select pg_temp.u('c' || n), pg_temp.u(case when n = 6 then 'b2' else 'b1' end), n::text from generate_series(1, 6) n;
insert into public.room_key_sets (id, room_id, key_code)
  select pg_temp.u('f' || n), pg_temp.u('c' || n), 'TEST ' || n from generate_series(1, 6) n;
insert into public.students (id, student_id, name, email, room_id)
  select pg_temp.u(n || '' || p), '00000000' || n || p, 'Resident ' || n || p, 'r' || n || p || '@example.test', pg_temp.u('c' || n)
  from generate_series(1, 6) n, generate_series(1, 2) p;
insert into public.keys (key_set_id, number, type, pair, student_id)
  select pg_temp.u('f' || n), p, 'own'::public.key_type, p, pg_temp.u(n || '' || p) from generate_series(1, 6) n, generate_series(1, 2) p
  union all
  select pg_temp.u('f' || n), p + 2, 'spare'::public.key_type, p, null from generate_series(1, 6) n, generate_series(1, 2) p;

-- Shorthand: a key's row by room and number.
create function pg_temp.key(room int, num int) returns public.keys language sql stable as $$
  select k from public.keys k where k.key_set_id = pg_temp.u('f' || room) and k.number = num;
$$;

-- Who may use them ---------------------------------------------------------------
set local role anon;
select throws_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000011')$$, '42501', null, 'a visitor cannot lend');
reset role; select pg_temp.log_in('a2');
select throws_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000011')$$, '42501', 'only desk staff can do this', 'a student cannot lend');
select throws_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000011')$$, '42501', 'only desk staff can do this', 'a student cannot add a lost key');
select throws_ok($$select public.mark_spare_missing('00000000-0000-0000-0000-000000000011')$$, '42501', 'only desk staff can do this', 'a student cannot mark a spare missing');
select throws_ok($$select public.count_lockout_loans('00000000-0000-0000-0000-000000000011')$$, '42501', 'only desk staff can do this', 'a student cannot count loans');
reset role; select pg_temp.log_in('a1');
select throws_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000061')$$, 'P0001', 'student not found in your halls', 'a worker cannot lend for another desk''s hall');
select throws_ok($$select public.mark_spare_missing('00000000-0000-0000-0000-000000000061')$$, 'P0001', 'student not found in your halls', 'or mark its spares missing');

-- Lockout --------------------------------------------------------------------------
select lives_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000011')$$, 'a locked out student can borrow their spare');
reset role;
select results_eq($$select k.number, l.reason::text, l.request_id, l.lent_by, l.due_at - l.lent_at
  from public.spare_key_loans l join public.keys k on k.id = l.key_id$$,
  $$values (3, 'lockout', null::uuid, pg_temp.u('a1'), interval '72 hours')$$, 'it is their own spare, due back after the hours in the settings');
select is((select count(*)::int from public.requests), 0, 'a lockout creates no request');
select pg_temp.log_in('a1');
select throws_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000011')$$, 'P0001', 'this student already has a spare key out', 'the same student cannot borrow twice');
reset role;
update public.settings set value = '24' where name = 'lockout_loan_hours';
select pg_temp.log_in('a1');
select lives_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000012')$$, 'the roommate can borrow theirs');
reset role;
select is((select due_at - lent_at from public.spare_key_loans where student_id = pg_temp.u('12')), interval '24 hours', 'a changed limit applies to new loans');
select is((select due_at - lent_at from public.spare_key_loans where student_id = pg_temp.u('11')), interval '72 hours', 'but not to loans already out');

-- Counting lockouts this semester ------------------------------------------------------
update public.settings set value = to_char(now() - interval '30 days', 'YYYY-MM-DD') where name = 'semester_start';
insert into public.spare_key_loans (key_id, student_id, reason, lent_by, lent_at, due_at, returned_to, returned_at)
  select (pg_temp.key(5, 3)).id, pg_temp.u('51'), 'lockout', pg_temp.u('a1'), now() - d, now() - d + interval '1 day', pg_temp.u('a1'), now() - d + interval '1 hour'
  from unnest(array[interval '40 days', interval '20 days', interval '10 days']) d;
select pg_temp.log_in('a1');
select is(public.count_lockout_loans('00000000-0000-0000-0000-000000000051'), 2, 'only lockouts from this semester count');
select lives_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000051')$$, 'using up the free loans does not stop the desk from lending');
select is(public.count_lockout_loans('00000000-0000-0000-0000-000000000051'), 3, 'and the count goes up');
select is(public.count_lockout_loans('00000000-0000-0000-0000-000000000052'), 0, 'a student with no lockouts has zero');

-- A borrowed spare that is lost does not wait for the grace period
select throws_like($$select public.create_request('00000000-0000-0000-0000-000000000051', 'spare_not_returned')$$,
  'the grace period has not ended%', 'a spare that may still come back has to wait');
select public.mark_spare_missing('00000000-0000-0000-0000-000000000051');
select lives_ok($$select public.create_request('00000000-0000-0000-0000-000000000051', 'spare_not_returned')$$,
  'once the spare is marked missing, the lock change can be requested at once');

-- Lending after a lost or broken key was reported without a spare ---------------------------
select public.create_request('00000000-0000-0000-0000-000000000021', 'lost');
select lives_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000021')$$, 'a student with a lost key request can borrow later');
select public.create_request('00000000-0000-0000-0000-000000000022', 'broken', broken_because => 'bent');
select lives_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000022')$$, 'so can a student with a broken key request');
reset role;
select results_eq($$select l.reason::text, r.issue_type::text, r.student_id = l.student_id, l.due_at
  from public.spare_key_loans l join public.requests r on r.id = l.request_id
  where r.room_id = pg_temp.u('c2') order by 1$$,
  $$values ('broken', 'broken', true, null::timestamptz), ('lost', 'lost', true, null)$$, 'those loans belong to the request and last until pickup');

-- A roommate loses their key too: rooms 3 and 4 --------------------------------------------------
select pg_temp.log_in('a1');
select throws_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000032')$$, 'P0001', 'this room has no open lock change', 'there must be a request to add to');
select public.create_request('00000000-0000-0000-0000-000000000031', 'lost');
select throws_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000031')$$, 'P0001', 'this student''s key is already reported lost', 'the same lost key cannot be added twice');
select lives_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000032', note => 'Left on a bus', lend_spare => true)$$, 'a roommate''s lost key can be added');
reset role;
select is((select count(*)::int from public.requests where room_id = pg_temp.u('c3')), 1, 'the room still has one request');
select is((pg_temp.key(3, 2)).is_missing, true, 'the roommate''s key is marked missing');
select is((select body from public.request_notes n join public.requests r on r.id = n.request_id where r.room_id = pg_temp.u('c3')),
  'Resident 32 also lost their key. Left on a bus', 'staff get a note about it');
select results_eq($$select l.reason::text, r.student_id, l.due_at from public.spare_key_loans l join public.requests r on r.id = l.request_id where l.student_id = pg_temp.u('32')$$,
  $$values ('lost', pg_temp.u('31'), null::timestamptz)$$, 'their spare is lent under the room''s request');
select is((select emergency from public.requests where room_id = pg_temp.u('c3')), false, 'it is not an emergency, because they have a spare');

-- Both of one person's keys gone means an emergency
select pg_temp.log_in('a1');
select public.create_request('00000000-0000-0000-0000-000000000041', 'lost');
select lives_ok($$select public.mark_spare_missing('00000000-0000-0000-0000-000000000042')$$, 'a spare can be marked missing');
select throws_ok($$select public.mark_spare_missing('00000000-0000-0000-0000-000000000042')$$, 'P0001', 'this spare key is already marked missing', 'but not twice');
select throws_ok($$select public.lend_spare('00000000-0000-0000-0000-000000000042')$$, 'P0001', 'this student''s spare key is missing', 'and it cannot be lent');
reset role;
select is((select emergency from public.requests where room_id = pg_temp.u('c4')), false, 'a missing spare alone is not an emergency');
select pg_temp.log_in('a1');
select throws_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000042', lend_spare => true)$$, 'P0001', 'this student''s spare key is missing', 'a missing spare cannot be lent with a lost key');
reset role;
select is((pg_temp.key(4, 2)).is_missing, false, 'and nothing was saved');
select pg_temp.log_in('a1');
select lives_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000042')$$, 'the lost key can be added without a spare');
reset role;
select is((select emergency from public.requests where room_id = pg_temp.u('c4')), true, 'their own key and spare are both gone, so it becomes an emergency');

-- The other way round: the key is lost first, then the spare
select pg_temp.log_in('a1');
select public.mark_spare_missing('00000000-0000-0000-0000-000000000032');
reset role;
select is((select emergency from public.requests where room_id = pg_temp.u('c3')), true, 'losing the borrowed spare as well makes it an emergency');
select is((select returned_at from public.spare_key_loans where student_id = pg_temp.u('32')), null, 'and the lost spare''s loan stays open');

-- Too late to add once the lock is changed
update public.requests set status = 'installed' where room_id = pg_temp.u('c2') and issue_type = 'lost';
select pg_temp.log_in('a1');
select throws_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000022')$$, 'P0001', 'this room has no open lock change', 'after the lock change a lost key needs a new request');

-- A locked out student adds their lost key
reset role;
insert into public.requests (student_id, room_id, issue_type, created_by) values (pg_temp.u('12'), pg_temp.u('c1'), 'lost', pg_temp.u('a1'));
select pg_temp.log_in('a1');
select lives_ok($$select public.add_lost_key('00000000-0000-0000-0000-000000000011')$$, 'a student who already has their spare can add a lost key');
reset role;
select results_eq($$select l.request_id is not null, l.reason::text, l.due_at from public.spare_key_loans l where l.student_id = pg_temp.u('11')$$,
  $$values (true, 'lockout', null::timestamptz)$$, 'they keep it until pickup, and it still counts as a lockout');
select is((select count(*)::int from public.request_events e join public.requests r on r.id = e.request_id where r.room_id in (pg_temp.u('c3'), pg_temp.u('c4'))), 2,
  'adding a lost key does not add a status change');

select * from finish();
rollback;
