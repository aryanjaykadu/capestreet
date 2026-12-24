-- Cape Street online saves. Paste all of this into the Supabase SQL editor and press Run.
-- It's safe to run again: it never deletes anyone's progress.
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 3000000),
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;

-- Newer Supabase projects keep every table private until you say who may use it.
revoke all on public.saves from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.saves to authenticated;

-- Everyone can only ever see and change their own row.
drop policy if exists "read own save" on public.saves;
drop policy if exists "add own save" on public.saves;
drop policy if exists "change own save" on public.saves;
drop policy if exists "delete own save" on public.saves;
create policy "read own save" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own save" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own save" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own save" on public.saves for delete to authenticated using ((select auth.uid()) = user_id);

-- "Delete my online data" in Settings. It takes no name or id, so nobody can delete anyone but themselves.
-- Removing the account removes its save too.
create or replace function public.delete_me() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
