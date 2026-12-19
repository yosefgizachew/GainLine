-- TrackFuel — Large Food Library (USDA FDC + Ethiopian/Eritrean + Open Food Facts cache)
-- Read-only global `foods` table (RLS allows select for everyone, no client writes).

create extension if not exists pg_trgm;

create table if not exists public.foods (
  id text primary key,
  source text not null check (source in ('usda_foundation', 'usda_sr_legacy', 'usda_survey', 'ethiopian', 'openfoodfacts')),
  source_id text,
  barcode text,
  name text not null,
  category text not null default '',
  kcal_per_100g numeric(7,2) not null default 0,
  protein_per_100g numeric(6,2) not null default 0,
  carbs_per_100g numeric(6,2) not null default 0,
  fat_per_100g numeric(6,2) not null default 0,
  fiber_per_100g numeric(6,2),
  sugar_per_100g numeric(6,2),
  sodium_mg_per_100g numeric(8,2),
  portions jsonb not null default '[]'::jsonb,
  is_estimate boolean not null default false,
  search_tsv tsvector generated always as (to_tsvector('english', coalesce(name, '') || ' ' || coalesce(category, ''))) stored
);

create index if not exists idx_foods_tsv on public.foods using gin (search_tsv);
create index if not exists idx_foods_name_trgm on public.foods using gin (name gin_trgm_ops);
create index if not exists idx_foods_barcode on public.foods (barcode) where barcode is not null;

alter table public.foods enable row level security;
create policy "Global foods readable by everyone"
  on public.foods for select to anon, authenticated using (true);

create or replace function public.search_foods(
  q text,
  lim integer default 25,
  off integer default 0
)
returns setof public.foods
language sql
stable
as $$
  select *
  from public.foods
  where
    search_tsv @@ plainto_tsquery('english', q)
    or name ilike '%' || q || '%'
    or similarity(name, q) > 0.25
  order by
    case when source = 'ethiopian' then 0 else 1 end,
    similarity(name, q) desc,
    length(name) asc
  limit least(lim, 50)
  offset greatest(off, 0);
$$;
