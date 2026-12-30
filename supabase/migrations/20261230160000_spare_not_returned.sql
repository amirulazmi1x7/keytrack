-- A third reason to change a lock: a borrowed spare never came back.
-- In its own file because Postgres cannot add a value and use it in one step.
alter type public.issue_type add value 'spare_not_returned';
