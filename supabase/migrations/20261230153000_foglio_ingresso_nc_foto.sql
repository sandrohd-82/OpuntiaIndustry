-- Foto di non conformità sul mezzo, legate al foglio di quell'arrivo.
-- ISO 9001: audit, soft delete, RLS. Nessuna cancellazione fisica.

create table if not exists public.produzione_fogli_ingresso_nc_foto (
  id uuid primary key default gen_random_uuid(),
  foglio_id uuid not null references public.produzione_fogli_ingresso_mp (id),
  storage_path text not null,
  file_name text not null default '',
  note text not null default '',
  versione integer not null default 1,
  documento_stato text not null default 'registrato'
    check (documento_stato in ('bozza', 'registrato', 'chiuso')),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null
);

create index if not exists produzione_fogli_ingresso_nc_foto_foglio_idx
  on public.produzione_fogli_ingresso_nc_foto (foglio_id)
  where deleted_at is null;

comment on table public.produzione_fogli_ingresso_nc_foto is
  'Foto facoltative di non conformità sul mezzo, registrate sul foglio ingresso MP.';

drop trigger if exists produzione_fogli_ingresso_nc_foto_updated_at
  on public.produzione_fogli_ingresso_nc_foto;
create trigger produzione_fogli_ingresso_nc_foto_updated_at
  before update on public.produzione_fogli_ingresso_nc_foto
  for each row execute function public.set_updated_at();

alter table public.produzione_fogli_ingresso_nc_foto enable row level security;

drop policy if exists "ingresso_mp_nc_foto_all" on public.produzione_fogli_ingresso_nc_foto;
create policy "ingresso_mp_nc_foto_all"
  on public.produzione_fogli_ingresso_nc_foto for all to authenticated
  using (
    public.has_area_access('produzione')
    or public.has_area_access('magazzino')
    or public.has_area_access('amministrazione')
    or public.is_superadmin()
  )
  with check (
    public.has_area_access('produzione')
    or public.has_area_access('magazzino')
    or public.has_area_access('amministrazione')
    or public.is_superadmin()
  );

grant select, insert, update on public.produzione_fogli_ingresso_nc_foto to authenticated;
