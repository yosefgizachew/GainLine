-- Saved exercise name mappings for CSV importers (Hevy, Strong, Generic)
create table if not exists public.import_aliases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null default 'hevy',
  source_name_normalized text not null,
  exercise_id text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, source, source_name_normalized)
);
alter table public.import_aliases enable row level security;
create policy "import_aliases_owner" on public.import_aliases
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_import_aliases_user on public.import_aliases (user_id, source, source_name_normalized);
