create extension if not exists "pgcrypto";

create table if not exists public.memos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text not null default 'personal',
  tags text[] not null default '{}',
  summary text,
  summary_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.memos enable row level security;

drop policy if exists "Allow anonymous memo read" on public.memos;
create policy "Allow anonymous memo read"
  on public.memos
  for select
  to anon
  using (true);

drop policy if exists "Allow anonymous memo insert" on public.memos;
create policy "Allow anonymous memo insert"
  on public.memos
  for insert
  to anon
  with check (true);

drop policy if exists "Allow anonymous memo update" on public.memos;
create policy "Allow anonymous memo update"
  on public.memos
  for update
  to anon
  using (true)
  with check (true);

drop policy if exists "Allow anonymous memo delete" on public.memos;
create policy "Allow anonymous memo delete"
  on public.memos
  for delete
  to anon
  using (true);

create index if not exists memos_updated_at_idx on public.memos (updated_at desc);
create index if not exists memos_category_idx on public.memos (category);
