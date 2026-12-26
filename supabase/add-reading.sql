-- Run once in the Supabase SQL editor to add reading to a log that was set up without it.
-- New setups don't need this: schema.sql and public-read.sql already include reading.

create table public.reading (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day     date not null,
  minutes smallint not null check (minutes in (0, 15, 30, 60)), -- rough; 60 means an hour or more
  primary key (user_id, day)
);

alter table public.reading enable row level security;
revoke all on table public.reading from anon, authenticated;
grant select, insert, update, delete on table public.reading to authenticated;
create policy "Read own reading" on public.reading for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Change own reading" on public.reading for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own reading" on public.reading for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Anyone can view the owner's entries. Only the owner can add them.
grant select (user_id, day, minutes) on public.reading to anon;
do $$
declare
  owner uuid;
begin
  if (select count(*) from auth.users) <> 1 then
    raise exception 'Expected exactly one user, so it is clear whose log to show. Check Authentication > Users.';
  end if;
  select id into owner from auth.users;
  execute format('create policy %I on public.reading for select to anon using (user_id = %L)', 'Anyone can view reading', owner);
  execute format('create policy %I on public.reading for insert to authenticated with check ((select auth.uid()) = %L and user_id = %L)', 'Add own reading', owner, owner);
end $$;
