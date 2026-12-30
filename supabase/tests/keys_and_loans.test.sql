-- Checks the rules built into the key, loan and settings tables.
-- Everything here is fake and is undone at the end.
begin;
create extension if not exists pgtap with schema extensions;
-- Start from empty tables, so the fake data does not get in the way (also undone).
truncate public.desks, public.profiles, public.students cascade;
delete from auth.users;
select plan(23);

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
  ('00000000-0000-0000-0000-0000000000e2', '0000000002', 'Roommate', 'two@example.test', '00000000-0000-0000-0000-0000000000c1');

-- A double room: own keys 1 and 2, spares 3 and 4.
insert into public.room_key_sets (id, room_id, key_code) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c1', 'TEST 1');
insert into public.keys (id, key_set_id, number, type, pair, student_id) values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f1', 1, 'own', 1, '00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000f1', 2, 'own', 2, '00000000-0000-0000-0000-0000000000e2'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000f1', 3, 'spare', 1, null),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-0000000000f1', 4, 'spare', 2, null);

insert into public.requests (id, student_id, room_id, issue_type, created_by) values
  ('00000000-0000-0000-0000-0000000000f8', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1', 'lost', '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000f9', '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000c2', 'lost', '00000000-0000-0000-0000-0000000000a1');

-- Shorthand for lending a key in these tests only: key number, student, reason, request.
create function pg_temp.lend(key text, student text, why text default 'lockout', request text default null)
returns void language sql as $$
  insert into public.spare_key_loans (key_id, student_id, reason, request_id, lent_by, due_at)
  values (('00000000-0000-0000-0000-00000000000' || key)::uuid,
          ('00000000-0000-0000-0000-0000000000' || student)::uuid,
          why::public.loan_reason,
          ('00000000-0000-0000-0000-0000000000' || request)::uuid,
          '00000000-0000-0000-0000-0000000000a1',
          case when request is null then now() + interval '1 day' end);
$$;

-- Key sets and keys
select throws_ok($$insert into public.room_key_sets (room_id, key_code) values ('00000000-0000-0000-0000-0000000000c1', 'TEST 2')$$,
  '23505', null, 'a room has one key code in use at a time');
select throws_ok($$insert into public.keys (key_set_id, number, type, pair) values ('00000000-0000-0000-0000-0000000000f1', 3, 'spare', 3)$$,
  '23514', null, 'a spare number must be higher than its pair');
select throws_ok($$insert into public.keys (key_set_id, number, type, pair) values ('00000000-0000-0000-0000-0000000000f1', 3, 'own', 3)$$,
  '23505', null, 'a key number cannot repeat in a set');
select throws_ok($$insert into public.keys (key_set_id, number, type, pair) values ('00000000-0000-0000-0000-0000000000f1', 5, 'spare', 1)$$,
  '23505', null, 'an own key has one spare');
select throws_ok($$update public.keys set student_id = '00000000-0000-0000-0000-0000000000e1' where number = 3$$,
  '23514', null, 'a spare has no permanent holder');

-- Lending
select throws_ok($$select pg_temp.lend('1', 'e1')$$, 'P0001', 'only spare keys can be lent', 'an own key cannot be lent');
select throws_ok($$select pg_temp.lend('4', 'e1')$$, 'P0001', 'students can only borrow the spare paired with their own key',
  'a student cannot borrow the roommate''s spare');
select lives_ok($$select pg_temp.lend('3', 'e1')$$, 'a student can borrow their own spare');
select throws_ok($$select pg_temp.lend('3', 'e1')$$, 'P0001', 'this student already has a spare key out',
  'a student cannot have two spares out');
select lives_ok($$select pg_temp.lend('4', 'e2')$$, 'the roommate can still borrow their own spare');

-- Loan details
select throws_ok($$update public.spare_key_loans set due_at = null where key_id = '00000000-0000-0000-0000-000000000003'$$,
  '23514', null, 'a lockout loan with no request needs a return time');
select throws_ok($$update public.spare_key_loans set student_id = '00000000-0000-0000-0000-0000000000e2' where key_id = '00000000-0000-0000-0000-000000000003'$$,
  'P0001', 'a loan cannot be moved to another key or student', 'a loan cannot change hands');
select throws_ok($$update public.spare_key_loans set request_id = '00000000-0000-0000-0000-0000000000f9' where key_id = '00000000-0000-0000-0000-000000000003'$$,
  'P0001', 'the request is for a different room', 'a loan cannot point to another room''s request');
select lives_ok($$update public.spare_key_loans set request_id = '00000000-0000-0000-0000-0000000000f8', due_at = null where key_id = '00000000-0000-0000-0000-000000000003'$$,
  'a lockout that turns into a lost key can be linked to the request');
select throws_ok($$update public.spare_key_loans set returned_at = now() where key_id = '00000000-0000-0000-0000-000000000003'$$,
  '23514', null, 'a return needs the staff member who took it');
select lives_ok($$update public.spare_key_loans set returned_at = now(), returned_to = '00000000-0000-0000-0000-0000000000a1'$$,
  'spares can be returned');
select lives_ok($$select pg_temp.lend('3', 'e1', 'lost', 'f8')$$, 'a returned spare can be lent again');

-- Missing spares and old locks
update public.keys set is_missing = true where number = 4;
select throws_ok($$select pg_temp.lend('4', 'e2')$$, 'P0001', 'this spare key is missing', 'a missing spare cannot be lent');
update public.keys set is_missing = true where number = 3;
update public.room_key_sets set ended_at = now() where id = '00000000-0000-0000-0000-0000000000f1';
update public.keys set is_missing = false where number = 4;
select throws_ok($$select pg_temp.lend('4', 'e2')$$, 'P0001', 'this spare key is for an old lock', 'an old spare cannot be lent');
select lives_ok($$insert into public.room_key_sets (id, room_id, key_code, request_id) values
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000c1', 'TEST 2', '00000000-0000-0000-0000-0000000000f8')$$,
  'a new code can start once the old one ends');
insert into public.keys (id, key_set_id, number, type, pair, student_id) values
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-0000000000f2', 1, 'own', 1, '00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-0000000000f2', 3, 'spare', 1, null);
select lives_ok($$select pg_temp.lend('6', 'e1')$$, 'a spare that went missing does not block a new loan');

-- Settings
select is((select count(*)::int from public.settings), 7, 'the settings have starting values');
select throws_ok($$update public.settings set value = 'three days' where name = 'lockout_loan_hours'$$,
  '23514', null, 'loan hours must be a number');

select * from finish();
rollback;
