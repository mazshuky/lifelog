-- Run once in the Supabase SQL editor.
-- Every row belongs to the account that wrote it, and only that account can see or change it.

create table public.sleep (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  night   date not null, -- date you woke up
  rating  text not null check (rating in ('poor', 'average', 'good')),
  note    text not null default '' check (char_length(note) <= 500),
  primary key (user_id, night)
);

create table public.fitness (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day     date not null,
  done    boolean not null,
  primary key (user_id, day)
);

create table public.mood (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day     date not null,
  mood    text not null check (mood in ('poor', 'average', 'good', 'excellent')),
  primary key (user_id, day)
);

create table public.reading (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day     date not null,
  minutes smallint not null check (minutes in (0, 15, 30, 60)), -- rough; 60 means an hour or more
  primary key (user_id, day)
);

alter table public.sleep enable row level security;
revoke all on table public.sleep from anon, authenticated;
grant select, insert, update, delete on table public.sleep to authenticated;
create policy "Read own sleep" on public.sleep for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Add own sleep" on public.sleep for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Change own sleep" on public.sleep for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own sleep" on public.sleep for delete to authenticated
  using ((select auth.uid()) = user_id);

alter table public.fitness enable row level security;
revoke all on table public.fitness from anon, authenticated;
grant select, insert, update, delete on table public.fitness to authenticated;
create policy "Read own fitness" on public.fitness for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Add own fitness" on public.fitness for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Change own fitness" on public.fitness for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own fitness" on public.fitness for delete to authenticated
  using ((select auth.uid()) = user_id);

alter table public.mood enable row level security;
revoke all on table public.mood from anon, authenticated;
grant select, insert, update, delete on table public.mood to authenticated;
create policy "Read own mood" on public.mood for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Add own mood" on public.mood for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Change own mood" on public.mood for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own mood" on public.mood for delete to authenticated
  using ((select auth.uid()) = user_id);

alter table public.reading enable row level security;
revoke all on table public.reading from anon, authenticated;
grant select, insert, update, delete on table public.reading to authenticated;
create policy "Read own reading" on public.reading for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Add own reading" on public.reading for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Change own reading" on public.reading for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own reading" on public.reading for delete to authenticated
  using ((select auth.uid()) = user_id);
