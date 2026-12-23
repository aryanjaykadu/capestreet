-- Cape Street cloud saves. Paste into the Supabase SQL editor once.
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 3000000),
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
-- Everyone can only ever see and change their own row.
create policy "read own save" on public.saves for select using (auth.uid() = user_id);
create policy "add own save" on public.saves for insert with check (auth.uid() = user_id);
create policy "change own save" on public.saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own save" on public.saves for delete using (auth.uid() = user_id);
