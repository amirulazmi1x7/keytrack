-- Checks the rules built into the places and people tables.
-- Everything here is fake and is undone at the end.
begin;
create extension if not exists pgtap with schema extensions;
-- Start from empty tables, so the fake data does not get in the way (also undone).
truncate public.desks, public.profiles, public.students cascade;
delete from auth.users;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'worker@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'resident@example.test');
insert into public.desks (id, name) values
  ('00000000-0000-0000-0000-0000000000d1', 'Test Desk 1'),
  ('00000000-0000-0000-0000-0000000000d2', 'Test Desk 2');
insert into public.halls (id, desk_id, name) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000d1', 'Test Hall 1'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000d1', 'Test Hall 2');
insert into public.rooms (id, hall_id, number) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', '305');
insert into public.profiles (id, name, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Test Worker', 'desk'),
  ('00000000-0000-0000-0000-0000000000a2', 'Test Resident', 'student');
insert into public.staff_desks (profile_id, desk_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1');
insert into public.students (student_id, name, email, room_id, profile_id) values
  ('0000000001', 'Test Resident', 'resident@example.test',
   '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a2');

-- Places
select throws_ok($$insert into public.rooms (hall_id, number) values ('00000000-0000-0000-0000-0000000000b1', '305')$$,
  '23505', null, 'a room number cannot repeat in one hall');
select lives_ok($$insert into public.rooms (hall_id, number) values ('00000000-0000-0000-0000-0000000000b2', '305')$$,
  'two halls can both have a room 305');
select throws_ok($$delete from public.halls where name = 'Test Hall 1'$$,
  '23503', null, 'a hall with rooms cannot be deleted');

-- Staff and desks
select lives_ok($$update public.profiles set current_desk_id = '00000000-0000-0000-0000-0000000000d1' where name = 'Test Worker'$$,
  'a worker can choose an assigned desk');
select throws_ok($$update public.profiles set current_desk_id = '00000000-0000-0000-0000-0000000000d2' where name = 'Test Worker'$$,
  '23503', null, 'a worker cannot choose a desk they are not assigned to');
select throws_ok($$insert into public.staff_desks values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1')$$,
  '23505', null, 'the same desk cannot be assigned twice');
select lives_ok($$insert into public.staff_desks values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d2')$$,
  'a worker can cover several desks');
delete from public.staff_desks where desk_id = '00000000-0000-0000-0000-0000000000d1';
select is((select current_desk_id from public.profiles where name = 'Test Worker'), null,
  'removing an assignment clears the current desk');

-- Students
select throws_ok($$insert into public.students (student_id, name, email) values ('0000000001', 'Copy', 'copy@example.test')$$,
  '23505', null, 'a student ID cannot repeat');
select throws_ok($$insert into public.students (student_id, name, email) values ('0000000002', 'Copy', 'RESIDENT@example.test')$$,
  '23505', null, 'an email cannot repeat, even in capitals');
select throws_ok($$insert into public.students (student_id, name, email) values ('12ab', 'Bad', 'bad@example.test')$$,
  '23514', null, 'a student ID must be digits');
select lives_ok($$insert into public.students (student_id, name, email) values ('0000000003', 'No Login', 'nologin@example.test')$$,
  'a student needs no login and no room');
delete from auth.users where email = 'resident@example.test';
select is((select count(*)::int from public.students where student_id = '0000000001' and profile_id is null), 1,
  'deleting a login keeps the student record');

select * from finish();
rollback;
