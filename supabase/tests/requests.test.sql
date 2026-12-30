-- Checks the rules built into the request tables.
-- Everything here is fake and is undone at the end.
begin;
create extension if not exists pgtap with schema extensions;
-- Start from empty tables, so the fake data does not get in the way (also undone).
truncate public.desks, public.profiles, public.students cascade;
delete from auth.users;
select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'worker@example.test');
insert into public.profiles (id, name, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Test Worker', 'desk');
insert into public.desks (id, name) values
  ('00000000-0000-0000-0000-0000000000d1', 'Test Desk');
insert into public.halls (id, desk_id, name) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000d1', 'Test Hall');
insert into public.rooms (id, hall_id, number) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', '1'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000b1', '2');
insert into public.students (id, student_id, name, email, room_id) values
  ('00000000-0000-0000-0000-0000000000e1', '0000000001', 'Resident One', 'one@example.test', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000e2', '0000000002', 'Roommate', 'two@example.test', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000e3', '0000000003', 'Resident Three', 'three@example.test', '00000000-0000-0000-0000-0000000000c2');

-- Shorthand for adding a request in these tests only.
create function pg_temp.add_request(student text, room text, issue text, reason text default null)
returns uuid language sql as $$
  insert into public.requests (student_id, room_id, issue_type, broken_reason, created_by)
  values (('00000000-0000-0000-0000-0000000000' || student)::uuid,
          ('00000000-0000-0000-0000-0000000000' || room)::uuid,
          issue::public.issue_type, reason::public.broken_reason,
          '00000000-0000-0000-0000-0000000000a1')
  returning id;
$$;

-- New requests
select lives_ok($$select pg_temp.add_request('e1', 'c1', 'lost')$$, 'a lost key request can be made');
select matches((select code from public.requests), '^KR-[0-9]{4,}$', 'it gets a KR code');
select is((select status::text from public.requests), 'submitted', 'it starts as submitted');
select is((select emergency from public.requests), false, 'it is not an emergency by default');

-- Broken reasons
select throws_ok($$select pg_temp.add_request('e3', 'c2', 'broken')$$,
  '23514', null, 'a broken key needs a reason');
select throws_ok($$select pg_temp.add_request('e3', 'c2', 'lost', 'bent')$$,
  '23514', null, 'a lost key cannot have a broken reason');

-- One open request
select throws_ok($$select pg_temp.add_request('e2', 'c1', 'lost')$$,
  '23505', null, 'a roommate cannot open a second lost key request for the room');
select lives_ok($$select pg_temp.add_request('e3', 'c2', 'lost')$$,
  'another room can have its own lost key request');
select lives_ok($$select pg_temp.add_request('e1', 'c1', 'broken', 'bent')$$,
  'a student with a lost key request can still report a broken key');
select lives_ok($$select pg_temp.add_request('e2', 'c1', 'broken', 'fob_not_working')$$,
  'two roommates can each report a broken key');
select throws_ok($$select pg_temp.add_request('e1', 'c1', 'broken', 'key_not_working')$$,
  '23505', null, 'a student cannot have two open broken key requests');
update public.requests set status = 'records_updated' where issue_type = 'lost' and room_id = '00000000-0000-0000-0000-0000000000c1';
select throws_ok($$select pg_temp.add_request('e2', 'c1', 'lost')$$,
  '23505', null, 'the room stays blocked until the lock is changed');
update public.requests set status = 'installed' where issue_type = 'lost' and room_id = '00000000-0000-0000-0000-0000000000c1';
select lives_ok($$select pg_temp.add_request('e2', 'c1', 'lost')$$,
  'after the lock is changed, losing a new key starts a new request');

-- History
insert into public.request_events (request_id, actor_id, from_status, to_status)
select id, created_by, null, 'submitted' from public.requests where student_id = '00000000-0000-0000-0000-0000000000e3';
select throws_ok($$update public.request_events set to_status = 'received'$$,
  'P0001', null, 'history cannot be edited');
select throws_ok($$delete from public.request_events$$,
  'P0001', null, 'history cannot be deleted');
select throws_ok($$delete from public.requests where student_id = '00000000-0000-0000-0000-0000000000e3'$$,
  '23503', null, 'a request with history cannot be deleted');
select throws_ok($$delete from auth.users where email = 'worker@example.test'$$,
  '23503', null, 'a login that created requests cannot be deleted');

-- Notes
select throws_ok($$insert into public.request_notes (request_id, author_id, body)
  select id, created_by, '  ' from public.requests limit 1$$,
  '23514', null, 'a note cannot be blank');

select * from finish();
rollback;
