-- Tries to break the access rules by acting as different people.
-- Everything here is fake and is undone at the end.
begin;
create extension if not exists pgtap with schema extensions;
-- Start from empty tables, so the fake data does not get in the way (also undone).
truncate public.desks, public.profiles, public.students cascade;
delete from auth.users;
select plan(38);

-- Desk 1 serves Hall 1 (room 1). Desk 2 serves Hall 2 (room 2).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'student@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'roommate@example.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'worker1@example.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'worker2@example.test'),
  ('00000000-0000-0000-0000-0000000000a5', 'keyshop@example.test'),
  ('00000000-0000-0000-0000-0000000000a6', 'admin@example.test'),
  ('00000000-0000-0000-0000-0000000000a7', 'noprofile@example.test'),
  ('00000000-0000-0000-0000-0000000000a8', 'nodesk@example.test');
insert into public.desks (id, name) values
  ('00000000-0000-0000-0000-0000000000d1', 'Test Desk 1'),
  ('00000000-0000-0000-0000-0000000000d2', 'Test Desk 2');
insert into public.halls (id, desk_id, name) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000d1', 'Test Hall 1'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000d2', 'Test Hall 2');
insert into public.rooms (id, hall_id, number) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', '1'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000b2', '2');
insert into public.profiles (id, name, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Student', 'student'),
  ('00000000-0000-0000-0000-0000000000a2', 'Roommate', 'student'),
  ('00000000-0000-0000-0000-0000000000a3', 'Worker One', 'desk'),
  ('00000000-0000-0000-0000-0000000000a4', 'Worker Two', 'desk'),
  ('00000000-0000-0000-0000-0000000000a5', 'Key Shop', 'key_shop'),
  ('00000000-0000-0000-0000-0000000000a6', 'Admin', 'admin'),
  ('00000000-0000-0000-0000-0000000000a8', 'Worker No Desk', 'desk');
insert into public.staff_desks (profile_id, desk_id) values
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000d1'),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000d1'),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000d2');
-- Worker One works at Desk 1 but lives in Hall 2. The last student has no room.
insert into public.students (id, student_id, name, email, room_id, profile_id) values
  ('00000000-0000-0000-0000-0000000000e1', '0000000001', 'Student', 'student@example.test', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000e2', '0000000002', 'Roommate', 'roommate@example.test', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000e3', '0000000003', 'Worker One', 'worker1@example.test', '00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a3'),
  ('00000000-0000-0000-0000-0000000000e4', '0000000004', 'No Room', 'noroom@example.test', null, null);
insert into public.room_key_sets (id, room_id, key_code) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c1', 'TEST 1'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000c2', 'TEST 2');
insert into public.keys (id, key_set_id, number, type, pair, student_id) values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f1', 1, 'own', 1, '00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000f1', 2, 'own', 2, '00000000-0000-0000-0000-0000000000e2'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000f1', 3, 'spare', 1, null),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-0000000000f1', 4, 'spare', 2, null),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-0000000000f2', 1, 'own', 1, '00000000-0000-0000-0000-0000000000e3'),
  ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-0000000000f2', 2, 'spare', 1, null);
-- One request, event, note and loan in each room.
insert into public.requests (id, student_id, room_id, issue_type, created_by) values
  ('00000000-0000-0000-0000-0000000000f8', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1', 'lost', '00000000-0000-0000-0000-0000000000a4'),
  ('00000000-0000-0000-0000-0000000000f9', '00000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-0000000000c2', 'lost', '00000000-0000-0000-0000-0000000000a4');
insert into public.request_events (request_id, actor_id, to_status)
  select id, created_by, 'submitted' from public.requests;
insert into public.request_notes (request_id, author_id, body)
  select id, created_by, 'Staff only' from public.requests;
insert into public.spare_key_loans (key_id, student_id, reason, request_id, lent_by) values
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000e1', 'lost', '00000000-0000-0000-0000-0000000000f8', '00000000-0000-0000-0000-0000000000a4'),
  ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-0000000000e3', 'lost', '00000000-0000-0000-0000-0000000000f9', '00000000-0000-0000-0000-0000000000a4');

-- Become a person: "reset role; select pg_temp.log_in('a1');"
create function pg_temp.log_in(who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000' || who, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- How many rows the current person can see in every table, in this order:
-- desks halls rooms | profiles staff_desks students | requests events notes | key_sets keys loans | settings
\set visible '(select concat_ws('' '', (select count(*) from public.desks), (select count(*) from public.halls), (select count(*) from public.rooms), ''|'', (select count(*) from public.profiles), (select count(*) from public.staff_desks), (select count(*) from public.students), ''|'', (select count(*) from public.requests), (select count(*) from public.request_events), (select count(*) from public.request_notes), ''|'', (select count(*) from public.room_key_sets), (select count(*) from public.keys), (select count(*) from public.spare_key_loans), ''|'', (select count(*) from public.settings)))'

select is((select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'every table has row level security on');

-- What each person sees ------------------------------------------------------
select is(:visible, '2 2 2 | 7 3 4 | 2 2 2 | 2 6 2 | 7', 'the test data is what we expect');

select pg_temp.log_in('a1');
select is(:visible, '2 2 2 | 1 0 1 | 1 1 0 | 0 0 1 | 7', 'a student sees only their own records, and no notes or key codes');
select is((select count(*)::int from public.requests where id = '00000000-0000-0000-0000-0000000000f9'), 0,
  'a student cannot open someone else''s request, even with its id');

reset role; select pg_temp.log_in('a2');
select is(:visible, '2 2 2 | 1 0 1 | 0 0 0 | 0 0 0 | 7', 'a roommate cannot see who lost the key');

reset role; select pg_temp.log_in('a3');
select is(:visible, '2 2 2 | 1 1 3 | 2 2 1 | 1 4 2 | 7', 'a worker sees their desk''s hall, plus their own records as a resident');
select is((select count(*)::int from public.request_notes where request_id = '00000000-0000-0000-0000-0000000000f9'), 0,
  'a worker cannot read staff notes on their own request in another hall');
select is((select count(*)::int from public.room_key_sets where key_code = 'TEST 2'), 0,
  'a worker cannot see key codes for another desk''s hall');

reset role; select pg_temp.log_in('a4');
select is(:visible, '2 2 2 | 1 2 3 | 2 2 2 | 2 6 2 | 7', 'a worker with two desks sees both halls');

reset role; select pg_temp.log_in('a8');
select is(:visible, '2 2 2 | 1 0 0 | 0 0 0 | 0 0 0 | 7', 'a worker with no desk sees no students or requests');

reset role; select pg_temp.log_in('a5');
select is(:visible, '2 2 2 | 1 0 4 | 2 2 2 | 2 6 2 | 7', 'the key shop sees every student, request and key');

reset role; select pg_temp.log_in('a6');
select is(:visible, '2 2 2 | 7 3 4 | 2 2 2 | 2 6 2 | 7', 'an admin sees everything');

reset role; select pg_temp.log_in('a7');
select is(:visible, '0 0 0 | 0 0 0 | 0 0 0 | 0 0 0 | 0', 'a login with no profile sees nothing');

reset role; set local role anon;
select throws_ok('select * from public.rooms', '42501', null, 'a visitor cannot read rooms');
select throws_ok('select * from public.students', '42501', null, 'a visitor cannot read students');
select throws_ok($$select public.set_current_desk(null)$$, '42501', null, 'a visitor cannot use the desk switcher');

-- Attempts to change things -----------------------------------------------------
reset role; select pg_temp.log_in('a1');
select throws_ok($$insert into public.requests (student_id, room_id, issue_type, created_by) values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000c2', 'lost', '00000000-0000-0000-0000-0000000000a1')$$,
  '42501', null, 'a student cannot add a request directly');
select throws_ok($$update public.requests set status = 'picked_up'$$, '42501', null, 'a student cannot change a status');
select throws_ok($$insert into public.staff_desks values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1')$$,
  '42501', null, 'a student cannot assign themselves to a desk');
select throws_ok($$insert into public.profiles (id, name, role) values ('00000000-0000-0000-0000-0000000000a7', 'Sneaky', 'admin')$$,
  '42501', null, 'a student cannot create an admin');
update public.profiles set role = 'admin';
update public.students set room_id = '00000000-0000-0000-0000-0000000000c2';

reset role; select pg_temp.log_in('a7');
select throws_ok($$insert into public.profiles (id, name, role) values ('00000000-0000-0000-0000-0000000000a7', 'Sneaky', 'admin')$$,
  '42501', null, 'a new login cannot give itself a role');

reset role; select pg_temp.log_in('a3');
select throws_ok($$update public.requests set status = 'picked_up'$$, '42501', null, 'a worker cannot change a status directly');
select throws_ok($$insert into public.staff_desks values ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000d2')$$,
  '42501', null, 'a worker cannot give themselves another desk');
update public.profiles set role = 'admin';
delete from public.students;
select lives_ok($$select public.set_current_desk('00000000-0000-0000-0000-0000000000d1')$$, 'a worker can switch to an assigned desk');
select throws_ok($$select public.set_current_desk('00000000-0000-0000-0000-0000000000d2')$$,
  '23503', null, 'a worker cannot switch to a desk they are not assigned to');

reset role; select pg_temp.log_in('a5');
update public.settings set value = '1' where name = 'lockout_loan_hours';
update public.keys set is_missing = true;

-- Those silent attempts must have changed nothing.
reset role;
select is((select count(*)::int from public.profiles where role = 'admin'), 1, 'nobody made themselves an admin');
select is((select room_id from public.students where id = '00000000-0000-0000-0000-0000000000e1'),
  '00000000-0000-0000-0000-0000000000c1'::uuid, 'a student cannot move themselves to another room');
select is((select count(*)::int from public.students), 4, 'a worker cannot delete students');
select is((select value from public.settings where name = 'lockout_loan_hours'), '72', 'the key shop cannot change settings');
select is((select count(*)::int from public.keys where is_missing), 0, 'the key shop cannot change keys directly');
select is((select current_desk_id from public.profiles where name = 'Worker Two'), null, 'the desk switcher only changes your own profile');

-- Admins
select pg_temp.log_in('a6');
select lives_ok($$insert into public.rooms (hall_id, number) values ('00000000-0000-0000-0000-0000000000b1', '99')$$, 'an admin can add a room');
select lives_ok($$update public.settings set value = '48' where name = 'lockout_loan_hours'$$, 'an admin can change a setting');
select throws_ok($$update public.requests set status = 'picked_up'$$, '42501', null, 'even an admin cannot skip the status rules');
select throws_ok($$delete from public.request_events$$, '42501', null, 'even an admin cannot delete history');

-- Losing access
delete from public.staff_desks where profile_id = '00000000-0000-0000-0000-0000000000a4' and desk_id = '00000000-0000-0000-0000-0000000000d2';
update public.profiles set role = 'student' where id = '00000000-0000-0000-0000-0000000000a3';
reset role; select pg_temp.log_in('a4');
select is((select count(*)::int from public.requests), 1, 'removing a desk removes access to its hall at once');
reset role; select pg_temp.log_in('a3');
select is((select count(*)::int from public.request_notes), 0, 'a former worker loses staff access at once');
select is((select count(*)::int from public.requests), 1, 'and still sees their own request as a resident');
reset role;

select * from finish();
rollback;
