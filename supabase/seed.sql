-- Fake data for the local database. Loaded by "npx supabase db reset".
--
-- LOCAL ONLY. The repo is public, so the demo password below is public too.
-- Never load this file into an online database as it is.
--
-- Desk and hall names come from UW Housing's public pages. Every person, room
-- assignment, student ID, email and key code is made up. Dates are relative to
-- the day the file is loaded, so "days waiting" always looks right.

-- Desks and halls (20 halls; Lowell is left out for now) ------------------

insert into public.desks (name) values
  ('Carson Gulley Center'), ('Chadbourne'), ('Dejope'), ('Frank Holt Center'),
  ('Ogg'), ('Sellery'), ('Smith'), ('Waters'), ('Witte');

insert into public.halls (name, desk_id)
select v.hall, d.id
from (values
  ('Adams', 'Carson Gulley Center'), ('Slichter', 'Carson Gulley Center'), ('Tripp', 'Carson Gulley Center'),
  ('Barnard', 'Chadbourne'), ('Chadbourne', 'Chadbourne'),
  ('Bradley', 'Dejope'), ('Dejope', 'Dejope'), ('Phillips', 'Dejope'),
  ('Cole', 'Frank Holt Center'), ('Humphrey', 'Frank Holt Center'), ('Jorns', 'Frank Holt Center'),
  ('Kronshage', 'Frank Holt Center'), ('Leopold', 'Frank Holt Center'), ('Sullivan', 'Frank Holt Center'),
  ('Ogg', 'Ogg'),
  ('Merit', 'Sellery'), ('Sellery', 'Sellery'),
  ('Smith', 'Smith'), ('Waters', 'Waters'), ('Witte', 'Witte')
) as v (hall, desk)
join public.desks d on d.name = v.desk;

-- Demo logins ----------------------------------------------------------------

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', v.email,
  extensions.crypt('keytrack-local-demo', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('10000000-0000-0000-0000-000000000001', 'student@example.com'),
  ('10000000-0000-0000-0000-000000000002', 'desk@example.com'),
  ('10000000-0000-0000-0000-000000000003', 'desk2@example.com'),
  ('10000000-0000-0000-0000-000000000004', 'keyshop@example.com'),
  ('10000000-0000-0000-0000-000000000005', 'admin@example.com')
) as v (id, email);

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select id::text, id, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), 'email', now(), now(), now()
from auth.users where id::text like '10000000-%';

insert into public.profiles (id, name, role) values
  ('10000000-0000-0000-0000-000000000001', 'Sam Torres', 'student'),
  ('10000000-0000-0000-0000-000000000002', 'Dana Whitfield', 'desk'),
  ('10000000-0000-0000-0000-000000000003', 'Robin Vance', 'desk'),
  ('10000000-0000-0000-0000-000000000004', 'Morgan Ellis', 'key_shop'),
  ('10000000-0000-0000-0000-000000000005', 'Casey Rowe', 'admin');

-- Dana works at one desk. Robin covers two, to try the desk switcher.
insert into public.staff_desks (profile_id, desk_id)
select v.id::uuid, d.id
from (values
  ('10000000-0000-0000-0000-000000000002', 'Ogg'),
  ('10000000-0000-0000-0000-000000000003', 'Ogg'),
  ('10000000-0000-0000-0000-000000000003', 'Chadbourne')
) as v (id, desk)
join public.desks d on d.name = v.desk;

update public.profiles p set current_desk_id = d.id
from public.desks d where d.name = 'Ogg' and p.role = 'desk';

-- Residents and their rooms ----------------------------------------------------
-- pair is the resident's own key number. size is how many own keys the room has:
-- one per bed, except single rooms, which have the same keys as a double.

create temp table seed_residents (sid text, name text, hall text, room text, size int, pair int);
insert into seed_residents values
  ('0000004821', 'Alex Chen',       'Ogg', '305', 2, 1),  -- free to report a key in a demo
  ('0000007716', 'Ben Okafor',      'Ogg', '305', 2, 2),
  ('0000009054', 'Alex Chen',       'Ogg', '212', 2, 1),  -- same name, to test the search
  ('0000002267', 'Theo Lindqvist',  'Ogg', '212', 2, 2),
  ('0000003390', 'Sam Torres',      'Ogg', '118', 2, 1),  -- the student demo login
  ('0000006148', 'Marcus Bell',     'Ogg', '118', 2, 2),
  ('0000005512', 'Priya Nair',      'Ogg', '109', 2, 1),
  ('0000008830', 'Hannah Weiss',    'Ogg', '109', 2, 2),
  ('0000001975', 'Lena Kim',        'Ogg', '330', 2, 1),
  ('0000004403', 'Ivy Sandoval',    'Ogg', '330', 2, 2),
  ('0000007281', 'Jordan Lee',      'Ogg', '214', 2, 1),
  ('0000003658', 'Caleb Novak',     'Ogg', '214', 2, 2),
  ('0000009937', 'Noah Berg',       'Ogg', '226', 2, 1),
  ('0000002846', 'Arjun Mehta',     'Ogg', '226', 2, 2),
  ('0000006094', 'Omar Haddad',     'Ogg', '207', 2, 1),
  ('0000001523', 'Luca Romano',     'Ogg', '207', 2, 2),
  ('0000008365', 'Grace Obi',       'Ogg', '320', 2, 1),  -- her room has one empty bed
  ('0000003149', 'Simone Archer',   'Ogg', '340', 2, 1),  -- single room: holds key 1, spare 3
  ('0000005779', 'Maya Patel',      'Chadbourne', '410', 2, 1),
  ('0000004190', 'Zoe Fischer',     'Chadbourne', '410', 2, 2),
  ('0000007042', 'Nina Kowalski',   'Barnard', '215', 3, 1),
  ('0000003311', 'Ella Brooks',     'Barnard', '215', 3, 2),
  ('0000009486', 'Aisha Rahman',    'Barnard', '215', 3, 3),
  ('0000002605', 'Ethan Cole',      'Dejope', '131', 3, 1),
  ('0000006827', 'Diego Marin',     'Dejope', '131', 3, 2),
  ('0000001098', 'Wes Harmon',      'Dejope', '131', 3, 3),
  ('0000008214', 'Tara Singh',      'Witte', '742', 4, 1),
  ('0000005936', 'Chloe Dubois',    'Witte', '742', 4, 2),
  ('0000004457', 'Mei Tanaka',      'Witte', '742', 4, 3),
  ('0000007603', 'Ruth Adeyemi',    'Witte', '742', 4, 4);

insert into public.rooms (hall_id, number)
select distinct h.id, s.room from seed_residents s join public.halls h on h.name = s.hall;

insert into public.students (student_id, name, email, room_id, profile_id)
select s.sid, s.name, 'resident' || right(s.sid, 4) || '@example.com', r.id,
  case when s.sid = '0000003390' then '10000000-0000-0000-0000-000000000001'::uuid end
from seed_residents s
join public.halls h on h.name = s.hall
join public.rooms r on r.hall_id = h.id and r.number = s.room;

-- One student with no room assigned.
insert into public.students (student_id, name, email) values
  ('0000003872', 'Felix Grant', 'resident3872@example.com');

-- Every room's first keys: own keys 1 to size, then the paired spares.
insert into public.room_key_sets (room_id, key_code, started_at)
select r.id, 'TEST ' || (100 + row_number() over (order by h.name, r.number)), now() - interval '120 days'
from public.rooms r join public.halls h on h.id = r.hall_id;

create function pg_temp.add_keys(for_set uuid) returns void language sql as $$
  with room as (
    select r.id, max(s.size) as size
    from public.room_key_sets ks
    join public.rooms r on r.id = ks.room_id
    join public.halls h on h.id = r.hall_id
    join seed_residents s on s.hall = h.name and s.room = r.number
    where ks.id = for_set
    group by r.id
  )
  insert into public.keys (key_set_id, number, type, pair, student_id)
  select for_set, p + case when t = 'spare' then room.size else 0 end, t::public.key_type, p,
    case when t = 'own' then (
      select st.id from seed_residents s join public.students st on st.student_id = s.sid
      where st.room_id = room.id and s.pair = p
    ) end
  from room, generate_series(1, room.size) p, unnest(array['own', 'spare']) t;
$$;

select pg_temp.add_keys(id) from public.room_key_sets;

-- Requests -------------------------------------------------------------------------

create temp table seed_requests (
  code text, sid text, issue text, reason text, emergency boolean, status text, age interval, staff int, note text
);
insert into seed_requests values
  ('KR-1030', '0000009937', 'lost',   null,              false, 'picked_up',        '21 days',  2, null),
  ('KR-1042', '0000002605', 'lost',   null,              false, 'key_found',        '12 days',  5, 'Found it in a coat pocket. Work stopped.'),
  ('KR-1046', '0000001975', 'lost',   null,              false, 'ready_for_pickup', '9 days',   2, null),
  ('KR-1049', '0000005779', 'lost',   null,              false, 'records_updated',  '6 days',   3, 'Lost it on the bus. Not in the lost and found.'),
  ('KR-1051', '0000003390', 'lost',   null,              false, 'scheduled',        '4 days',   2, 'Lost it sledding. Searched, not found.'),
  ('KR-1053', '0000008214', 'lost',   null,              false, 'submitted',        '1 day',    5, null),
  ('KR-1054', '0000005512', 'lost',   null,              true,  'received',         '20 hours', 3, 'Spare is missing too, so there is nothing to lend.'),
  ('KR-1055', '0000007281', 'broken', 'bent',            false, 'submitted',        '3 hours',  2, 'Bent near the top. The broken key is at the desk.');

insert into public.requests (code, student_id, room_id, issue_type, broken_reason, emergency, status, created_by, created_at)
select q.code, st.id, st.room_id, q.issue::public.issue_type, q.reason::public.broken_reason, q.emergency,
  q.status::public.request_status, ('10000000-0000-0000-0000-00000000000' || q.staff)::uuid, now() - q.age
from seed_requests q join public.students st on st.student_id = q.sid;

-- The next new request continues after these codes.
select setval('public.request_code_seq', 1055);

insert into public.request_notes (request_id, author_id, body, created_at)
select r.id, r.created_by, q.note, r.created_at
from seed_requests q join public.requests r on r.code = q.code where q.note is not null;

-- History: every step from submitted to the current status, spread over the wait.
with paths as (
  select r.*, case when r.status = 'key_found'
      then array['submitted', 'received', 'scheduled', 'key_found']::public.request_status[]
      else (select array_agg(s order by s) from unnest(enum_range(null::public.request_status)) s where s <= r.status)
    end as steps
  from public.requests r
)
insert into public.request_events (request_id, actor_id, from_status, to_status, created_at)
select p.id,
  case when i = 1 or p.steps[i] = 'picked_up' then p.created_by else '10000000-0000-0000-0000-000000000004' end,
  case when i > 1 then p.steps[i - 1] end, p.steps[i],
  p.created_at + (now() - p.created_at) * 0.8 * (i - 1) / array_length(p.steps, 1)
from paths p, generate_series(1, array_length(p.steps, 1)) i;

-- Own keys that were lost, and Priya's missing spare.
update public.keys k set is_missing = true
from public.requests r
where r.issue_type = 'lost' and r.status <> 'key_found' and k.type = 'own' and k.student_id = r.student_id;

update public.keys spare set is_missing = true
from public.keys own join public.students st on st.id = own.student_id
where st.student_id = '0000005512' and spare.key_set_id = own.key_set_id
  and spare.type = 'spare' and spare.pair = own.pair;

-- Loans ----------------------------------------------------------------------------------

-- Spares lent with a request. Priya has none, because hers is missing.
insert into public.spare_key_loans (key_id, student_id, reason, request_id, lent_by, lent_at, returned_to, returned_at)
select spare.id, r.student_id, r.issue_type::text::public.loan_reason, r.id, r.created_by, r.created_at,
  case when r.status in ('picked_up', 'key_found') then r.created_by end,
  case when r.status in ('picked_up', 'key_found') then
    (select max(created_at) from public.request_events e where e.request_id = r.id) end
from public.requests r
join public.keys own on own.type = 'own' and own.student_id = r.student_id
join public.keys spare on spare.key_set_id = own.key_set_id and spare.type = 'spare' and spare.pair = own.pair
where not spare.is_missing;

-- Lockouts: one returned, one still out, two overdue.
insert into public.spare_key_loans (key_id, student_id, reason, lent_by, lent_at, due_at, returned_to, returned_at)
select spare.id, st.id, 'lockout', '10000000-0000-0000-0000-000000000002', now() - v.age, now() - v.age + interval '72 hours',
  case when v.returned then '10000000-0000-0000-0000-000000000002'::uuid end,
  case when v.returned then now() - v.age + interval '5 hours' end
from (values
  ('0000007716', interval '15 days', true),   -- Ben Okafor, returned
  ('0000008365', interval '1 day',   false),  -- Grace Obi, still out
  ('0000006094', interval '5 days',  false),  -- Omar Haddad, overdue, within the grace period
  ('0000002267', interval '8 days',  false)   -- Theo Lindqvist, past it: the desk can ask for a lock change
) as v (sid, age, returned)
join public.students st on st.student_id = v.sid
join public.keys own on own.type = 'own' and own.student_id = st.id
join public.keys spare on spare.key_set_id = own.key_set_id and spare.type = 'spare' and spare.pair = own.pair;

-- Finished core changes: the old keys end and the room gets a new set.
update public.room_key_sets ks set ended_at = e.created_at
from public.requests r join public.request_events e on e.request_id = r.id and e.to_status = 'installed'
where ks.room_id = r.room_id and r.issue_type = 'lost';

insert into public.room_key_sets (room_id, key_code, request_id, started_at)
select r.room_id, 'TEST ' || (200 + row_number() over (order by r.code)), r.id, e.created_at
from public.requests r join public.request_events e on e.request_id = r.id and e.to_status = 'installed'
where r.issue_type = 'lost';

select pg_temp.add_keys(id) from public.room_key_sets where request_id is not null;

drop function pg_temp.add_keys(uuid);
drop table seed_requests, seed_residents;
