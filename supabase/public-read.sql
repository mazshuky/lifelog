-- Run in the Supabase SQL editor after schema.sql, once your user exists. Safe to run again.
-- Anyone can view the owner's log. Only the owner can add, change or delete.
-- Sleep notes stay private: the public can only read the columns granted here.

grant select (user_id, night, rating) on public.sleep to anon;
grant select (user_id, day, done) on public.fitness to anon;
grant select (user_id, day, mood) on public.mood to anon;
grant select (user_id, day, minutes) on public.reading to anon;

do $$
declare
  owner uuid;
  t text;
begin
  if (select count(*) from auth.users) <> 1 then
    raise exception 'Expected exactly one user, so it is clear whose log to show. Check Authentication > Users.';
  end if;
  select id into owner from auth.users;
  foreach t in array array['sleep', 'fitness', 'mood', 'reading'] loop
    execute format('drop policy if exists %I on public.%I', 'Anyone can view ' || t, t);
    execute format('create policy %I on public.%I for select to anon using (user_id = %L)', 'Anyone can view ' || t, t, owner);
    -- Even if another account ever exists, it can't add anything.
    execute format('drop policy if exists %I on public.%I', 'Add own ' || t, t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = %L and user_id = %L)', 'Add own ' || t, t, owner, owner);
  end loop;
end $$;
