-- Who can see and change what.
-- Design and reasons: docs/log/database.md
--
-- Two locks protect every table:
--   1. "grant" says which actions logged-in people may try at all.
--   2. "policy" says which rows they can use that action on.
-- Visitors who are not logged in get neither.
--
-- Only admins change tables directly. Everyone else will make changes through
-- functions (create a request, lend a spare, change a status) that check the
-- rules and write the history. Those come later.

-- Questions the policies ask about the person logged in ------------------
-- They live in a private schema, so the app cannot call them.

create schema private;
grant usage on schema private to authenticated;

create function private.my_role() returns public.user_role
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create function private.my_student_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.students where profile_id = (select auth.uid());
$$;

-- Rooms this person may work with. Desk workers get the halls served by every
-- desk they are assigned to. Key shop and admin get all rooms.
create function private.my_staff_room_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select r.id
  from public.rooms r
  join public.halls h on h.id = r.hall_id
  join public.profiles p on p.id = (select auth.uid())
  where p.role in ('key_shop', 'admin')
     or (p.role = 'desk' and exists (
       select 1 from public.staff_desks sd
       where sd.profile_id = p.id and sd.desk_id = h.desk_id
     ));
$$;

revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- Which actions may be tried ----------------------------------------------

grant select on
  public.desks, public.halls, public.rooms, public.profiles, public.staff_desks,
  public.students, public.requests, public.request_events, public.request_notes,
  public.room_key_sets, public.keys, public.spare_key_loans, public.settings
to authenticated;

-- Used by admins only: the policies below refuse everyone else.
grant insert, update, delete on
  public.desks, public.halls, public.rooms, public.students, public.staff_desks,
  public.room_key_sets, public.keys
to authenticated;
grant insert, update on public.profiles, public.settings to authenticated;

-- Viewing -------------------------------------------------------------------

create policy "people with a role view desks" on public.desks
  for select to authenticated using ((select private.my_role()) is not null);
create policy "people with a role view halls" on public.halls
  for select to authenticated using ((select private.my_role()) is not null);
create policy "people with a role view rooms" on public.rooms
  for select to authenticated using ((select private.my_role()) is not null);
create policy "people with a role view settings" on public.settings
  for select to authenticated using ((select private.my_role()) is not null);

create policy "view own profile, admins view all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.my_role()) = 'admin');
create policy "view own desks, admins view all" on public.staff_desks
  for select to authenticated
  using (profile_id = (select auth.uid()) or (select private.my_role()) = 'admin');

create policy "view self, or residents you work with" on public.students
  for select to authenticated
  using (
    profile_id = (select auth.uid())
    or room_id in (select private.my_staff_room_ids())
    or (select private.my_role()) in ('key_shop', 'admin') -- includes students with no room
  );

create policy "view own requests, or ones you work with" on public.requests
  for select to authenticated
  using (
    student_id in (select private.my_student_ids())
    or room_id in (select private.my_staff_room_ids())
  );

-- The inner select follows the requests policy, so history is visible
-- exactly when its request is.
create policy "view history of requests you can view" on public.request_events
  for select to authenticated
  using (request_id in (select id from public.requests));

-- Staff only. A worker reading their own request as a resident gets no notes.
create policy "staff view notes" on public.request_notes
  for select to authenticated
  using (request_id in (
    select id from public.requests
    where room_id in (select private.my_staff_room_ids())
  ));

create policy "staff view key codes" on public.room_key_sets
  for select to authenticated
  using (room_id in (select private.my_staff_room_ids()));

-- The inner select follows the key set policy.
create policy "staff view keys" on public.keys
  for select to authenticated
  using (key_set_id in (select id from public.room_key_sets));

create policy "view own loans, or ones you work with" on public.spare_key_loans
  for select to authenticated
  using (
    student_id in (select private.my_student_ids())
    or key_id in (select id from public.keys)
  );

-- Changing (admins only) -----------------------------------------------------

create policy "admins change desks" on public.desks
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change halls" on public.halls
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change rooms" on public.rooms
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change students" on public.students
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change profiles" on public.profiles
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change desk assignments" on public.staff_desks
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change key sets" on public.room_key_sets
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change keys" on public.keys
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy "admins change settings" on public.settings
  for all to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');

-- The desk switcher ------------------------------------------------------------
-- Workers may change this one thing about their own profile. The foreign key
-- on profiles refuses desks they are not assigned to.

create function public.set_current_desk(desk_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set current_desk_id = set_current_desk.desk_id
  where id = (select auth.uid());
  if not found then
    raise exception 'no profile for this login';
  end if;
end;
$$;

revoke execute on function public.set_current_desk(uuid) from public, anon;
grant execute on function public.set_current_desk(uuid) to authenticated;
