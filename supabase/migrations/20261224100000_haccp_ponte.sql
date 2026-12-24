-- HACCP Campo (ponte): registri ufficiali delle giornate lavorate.
-- Stesso database del gestionale. Tabelle e cartelle separate.
-- Quando il gestionale sarà completo, lo storico si trasferisce
-- nelle tabelle definitive senza cancellare l'origine.
-- ISO 9001: audit, soft delete, versione, stato, RLS.

-- ---------------------------------------------------------------------------
-- Accesso
-- ---------------------------------------------------------------------------
create or replace function public.haccp_ponte_can()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_superadmin()
    or public.has_area_access('produzione')
    or public.has_area_access('magazzino')
    or public.has_area_access('amministrazione');
$$;

comment on function public.haccp_ponte_can() is
  'Accesso ai registri HACCP Campo: produzione, magazzino, amministrazione o superadmin.';

revoke all on function public.haccp_ponte_can() from public;
grant execute on function public.haccp_ponte_can() to authenticated;

-- ---------------------------------------------------------------------------
-- Catalogo (anagrafiche di campo, non lotti demo)
-- ---------------------------------------------------------------------------
create table if not exists public.haccp_ponte_catalogo (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in (
    'fornitore', 'articolo', 'attrezzatura', 'agente', 'cliente', 'operatore', 'locale'
  )),
  codice text not null,
  nome text not null,
  dettaglio text not null default '',
  payload jsonb not null default '{}'::jsonb,
  ordine integer not null default 0,
  versione integer not null default 1 check (versione > 0),
  stato text not null default 'approvato' check (stato in ('bozza', 'approvato', 'chiuso')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid,
  updated_by uuid,
  deleted_at timestamptz,
  deleted_by uuid
);

comment on table public.haccp_ponte_catalogo is
  'Anagrafiche HACCP Campo. Soft delete. Non contiene registrazioni di giornata.';

create unique index if not exists haccp_ponte_catalogo_tipo_codice_uidx
  on public.haccp_ponte_catalogo (tipo, codice)
  where deleted_at is null;

create index if not exists haccp_ponte_catalogo_tipo_idx
  on public.haccp_ponte_catalogo (tipo, ordine)
  where deleted_at is null;

drop trigger if exists haccp_ponte_catalogo_updated_at on public.haccp_ponte_catalogo;
create trigger haccp_ponte_catalogo_updated_at
  before update on public.haccp_ponte_catalogo
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Registrazioni ufficiali
-- ---------------------------------------------------------------------------
create table if not exists public.haccp_ponte_registrazioni (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in (
    'ricevimento',
    'lavaggio_taglio',
    'produzione',
    'triturazione',
    'unione_lotti',
    'campionamento',
    'referto',
    'sanificazione',
    'termoigro',
    'spedizione',
    'pnc',
    'scarto',
    'infestanti'
  )),
  codice text not null,
  data_lavoro date not null,
  lotto text not null default '',
  lotto_origine text not null default '',
  esito text not null default '',
  stato text not null default 'approvato' check (stato in ('bozza', 'approvato', 'chiuso')),
  versione integer not null default 1 check (versione > 0),
  ufficiale boolean not null default true,
  payload jsonb not null default '{}'::jsonb,
  note text not null default '',
  nc_note text not null default '',
  nc_esito text not null default '',
  trasferito_at timestamptz,
  destinazione_tipo text,
  destinazione_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid,
  updated_by uuid,
  deleted_at timestamptz,
  deleted_by uuid
);

comment on table public.haccp_ponte_registrazioni is
  'Storico ufficiale delle giornate HACCP Campo. Ogni riga è recuperabile per il trasferimento definitivo.';

create unique index if not exists haccp_ponte_registrazioni_codice_uidx
  on public.haccp_ponte_registrazioni (codice)
  where deleted_at is null;

create index if not exists haccp_ponte_registrazioni_giorno_idx
  on public.haccp_ponte_registrazioni (data_lavoro desc, created_at desc)
  where deleted_at is null;

create index if not exists haccp_ponte_registrazioni_tipo_idx
  on public.haccp_ponte_registrazioni (tipo, data_lavoro desc)
  where deleted_at is null;

create index if not exists haccp_ponte_registrazioni_lotto_idx
  on public.haccp_ponte_registrazioni (lotto)
  where deleted_at is null;

drop trigger if exists haccp_ponte_registrazioni_updated_at on public.haccp_ponte_registrazioni;
create trigger haccp_ponte_registrazioni_updated_at
  before update on public.haccp_ponte_registrazioni
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Allegati
-- ---------------------------------------------------------------------------
create table if not exists public.haccp_ponte_allegati (
  id uuid primary key default gen_random_uuid(),
  registrazione_id uuid not null references public.haccp_ponte_registrazioni (id),
  cartella text not null check (cartella in (
    'ricevimenti', 'produzione', 'report', 'allegati'
  )),
  storage_bucket text not null default 'haccp-ponte',
  storage_path text not null,
  nome_file text not null,
  mime_type text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid,
  updated_by uuid,
  deleted_at timestamptz,
  deleted_by uuid
);

comment on table public.haccp_ponte_allegati is
  'File HACCP Campo nel bucket haccp-ponte. Cartelle separate da quelle definitive.';

create index if not exists haccp_ponte_allegati_reg_idx
  on public.haccp_ponte_allegati (registrazione_id)
  where deleted_at is null;

drop trigger if exists haccp_ponte_allegati_updated_at on public.haccp_ponte_allegati;
create trigger haccp_ponte_allegati_updated_at
  before update on public.haccp_ponte_allegati
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Audit immutabile
-- ---------------------------------------------------------------------------
create table if not exists public.haccp_ponte_audit_log (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  action text not null check (action in (
    'create', 'update', 'soft_delete', 'restore', 'status_change', 'transfer'
  )),
  actor_id uuid,
  summary text not null default '',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.haccp_ponte_audit_log is
  'Registro immutabile HACCP Campo (ISO 9001 §8.5.2). Solo inserimento.';

create index if not exists haccp_ponte_audit_log_entity_idx
  on public.haccp_ponte_audit_log (entity_type, entity_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Trasferimenti verso il gestionale definitivo
-- ---------------------------------------------------------------------------
create table if not exists public.haccp_ponte_trasferimenti (
  id uuid primary key default gen_random_uuid(),
  stato text not null default 'bozza' check (stato in ('bozza', 'approvato', 'chiuso')),
  versione integer not null default 1 check (versione > 0),
  registrazioni_totali integer not null default 0,
  registrazioni_ok integer not null default 0,
  registrazioni_errore integer not null default 0,
  note text not null default '',
  esito text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid,
  updated_by uuid,
  deleted_at timestamptz,
  deleted_by uuid
);

comment on table public.haccp_ponte_trasferimenti is
  'Sessioni di trasferimento dello storico HACCP Campo verso le tabelle definitive.';

drop trigger if exists haccp_ponte_trasferimenti_updated_at on public.haccp_ponte_trasferimenti;
create trigger haccp_ponte_trasferimenti_updated_at
  before update on public.haccp_ponte_trasferimenti
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.haccp_ponte_catalogo enable row level security;
alter table public.haccp_ponte_registrazioni enable row level security;
alter table public.haccp_ponte_allegati enable row level security;
alter table public.haccp_ponte_audit_log enable row level security;
alter table public.haccp_ponte_trasferimenti enable row level security;

drop policy if exists haccp_ponte_catalogo_select on public.haccp_ponte_catalogo;
create policy haccp_ponte_catalogo_select
  on public.haccp_ponte_catalogo for select to authenticated
  using (public.haccp_ponte_can());

drop policy if exists haccp_ponte_catalogo_insert on public.haccp_ponte_catalogo;
create policy haccp_ponte_catalogo_insert
  on public.haccp_ponte_catalogo for insert to authenticated
  with check (public.haccp_ponte_can());

drop policy if exists haccp_ponte_catalogo_update on public.haccp_ponte_catalogo;
create policy haccp_ponte_catalogo_update
  on public.haccp_ponte_catalogo for update to authenticated
  using (public.haccp_ponte_can())
  with check (public.haccp_ponte_can());

drop policy if exists haccp_ponte_registrazioni_select on public.haccp_ponte_registrazioni;
create policy haccp_ponte_registrazioni_select
  on public.haccp_ponte_registrazioni for select to authenticated
  using (public.haccp_ponte_can());

drop policy if exists haccp_ponte_registrazioni_insert on public.haccp_ponte_registrazioni;
create policy haccp_ponte_registrazioni_insert
  on public.haccp_ponte_registrazioni for insert to authenticated
  with check (public.haccp_ponte_can());

drop policy if exists haccp_ponte_registrazioni_update on public.haccp_ponte_registrazioni;
create policy haccp_ponte_registrazioni_update
  on public.haccp_ponte_registrazioni for update to authenticated
  using (public.haccp_ponte_can())
  with check (public.haccp_ponte_can());

drop policy if exists haccp_ponte_allegati_select on public.haccp_ponte_allegati;
create policy haccp_ponte_allegati_select
  on public.haccp_ponte_allegati for select to authenticated
  using (public.haccp_ponte_can());

drop policy if exists haccp_ponte_allegati_insert on public.haccp_ponte_allegati;
create policy haccp_ponte_allegati_insert
  on public.haccp_ponte_allegati for insert to authenticated
  with check (public.haccp_ponte_can());

drop policy if exists haccp_ponte_allegati_update on public.haccp_ponte_allegati;
create policy haccp_ponte_allegati_update
  on public.haccp_ponte_allegati for update to authenticated
  using (public.haccp_ponte_can())
  with check (public.haccp_ponte_can());

drop policy if exists haccp_ponte_audit_log_select on public.haccp_ponte_audit_log;
create policy haccp_ponte_audit_log_select
  on public.haccp_ponte_audit_log for select to authenticated
  using (public.haccp_ponte_can());

drop policy if exists haccp_ponte_audit_log_insert on public.haccp_ponte_audit_log;
create policy haccp_ponte_audit_log_insert
  on public.haccp_ponte_audit_log for insert to authenticated
  with check (public.haccp_ponte_can());

drop policy if exists haccp_ponte_trasferimenti_select on public.haccp_ponte_trasferimenti;
create policy haccp_ponte_trasferimenti_select
  on public.haccp_ponte_trasferimenti for select to authenticated
  using (public.haccp_ponte_can());

drop policy if exists haccp_ponte_trasferimenti_insert on public.haccp_ponte_trasferimenti;
create policy haccp_ponte_trasferimenti_insert
  on public.haccp_ponte_trasferimenti for insert to authenticated
  with check (public.is_superadmin() or public.has_area_access('amministrazione'));

drop policy if exists haccp_ponte_trasferimenti_update on public.haccp_ponte_trasferimenti;
create policy haccp_ponte_trasferimenti_update
  on public.haccp_ponte_trasferimenti for update to authenticated
  using (public.is_superadmin() or public.has_area_access('amministrazione'))
  with check (public.is_superadmin() or public.has_area_access('amministrazione'));

drop policy if exists audit_log_insert_haccp_ponte on public.audit_log;
create policy audit_log_insert_haccp_ponte
  on public.audit_log for insert to authenticated
  with check (
    public.haccp_ponte_can()
    and entity_type like 'haccp_ponte_%'
  );

grant select, insert, update on table public.haccp_ponte_catalogo to authenticated;
grant select, insert, update on table public.haccp_ponte_registrazioni to authenticated;
grant select, insert, update on table public.haccp_ponte_allegati to authenticated;
grant select, insert on table public.haccp_ponte_audit_log to authenticated;
grant select, insert, update on table public.haccp_ponte_trasferimenti to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
alter table public.haccp_ponte_registrazioni replica identity full;
alter table public.haccp_ponte_catalogo replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.haccp_ponte_registrazioni;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.haccp_ponte_catalogo;
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Storage: cartelle ponte separate
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'haccp-ponte',
  'haccp-ponte',
  false,
  20971520,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'text/plain'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists haccp_ponte_storage_select on storage.objects;
create policy haccp_ponte_storage_select
  on storage.objects for select to authenticated
  using (bucket_id = 'haccp-ponte' and public.haccp_ponte_can());

drop policy if exists haccp_ponte_storage_insert on storage.objects;
create policy haccp_ponte_storage_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'haccp-ponte'
    and public.haccp_ponte_can()
    and (storage.foldername(name))[1] in ('ricevimenti', 'produzione', 'report', 'allegati')
  );

drop policy if exists haccp_ponte_storage_update on storage.objects;
create policy haccp_ponte_storage_update
  on storage.objects for update to authenticated
  using (bucket_id = 'haccp-ponte' and public.haccp_ponte_can())
  with check (bucket_id = 'haccp-ponte' and public.haccp_ponte_can());

-- ---------------------------------------------------------------------------
-- Catalogo iniziale (anagrafiche, nessun lotto dimostrativo)
-- ---------------------------------------------------------------------------
insert into public.haccp_ponte_catalogo (tipo, codice, nome, dettaglio, payload, ordine)
select v.tipo, v.codice, v.nome, v.dettaglio, v.payload::jsonb, v.ordine
from (
  values
    ('fornitore', 'F1', 'Prickly Pear Cactus and Health Fruit Soc. Semplice Agricola', 'Licata (AG)', '{"comune":"Licata (AG)"}', 1),
    ('fornitore', 'F2', 'Az. Agricola Bio Valle del Salso', 'Butera (CL)', '{"comune":"Butera (CL)"}', 2),
    ('fornitore', 'F3', 'Coop. Agricola Ficodindia di Sicilia', 'San Cono (CT)', '{"comune":"San Cono (CT)"}', 3),
    ('articolo', 'A1T', 'Opuntia Cladodi Taglio Tisana (Cut)', 'Secca', '{"linea":"Secca"}', 1),
    ('articolo', 'A1C', 'Opuntia Cladodi Macinato Grossolano', 'Secca', '{"linea":"Secca"}', 2),
    ('articolo', 'A1P', 'Opuntia Cladodi Polvere Micronizzata', 'Secca', '{"linea":"Secca"}', 3),
    ('articolo', 'A2G', 'OpuntiaGel Stabilizzato Conservanti (pH < 4,2)', 'Umida / Gel', '{"linea":"Umida / Gel"}', 4),
    ('articolo', 'A3B', 'Opuntia Fibra & Mucillagine Blend B2B', 'Secca', '{"linea":"Secca"}', 5),
    ('attrezzatura', 'EQ-01', 'Despinatrice Meccanica Inox', 'Linea Umida', '{"area":"Linea Umida","stato":"Attiva"}', 1),
    ('attrezzatura', 'EQ-02', 'Vasca Lavaggio Inox CCP1', 'Linea Umida', '{"area":"Linea Umida","stato":"Attiva"}', 2),
    ('attrezzatura', 'EQ-03', 'Taglierina & Estrattore Gel Inox', 'Sala Estrazione', '{"area":"Sala Estrazione","stato":"Attiva"}', 3),
    ('attrezzatura', 'EQ-04', 'Essiccatoio Ventilato / Statico 01', 'Sala Essiccazione', '{"area":"Sala Essiccazione","stato":"Attiva"}', 4),
    ('attrezzatura', 'EQ-05', 'Reattore Miscelazione OpuntiaGel', 'Sala Estrazione', '{"area":"Sala Estrazione","stato":"Attiva"}', 5),
    ('attrezzatura', 'EQ-06', 'Mulino Inox & Setacci 60 mesh', 'Zona Secca', '{"area":"Zona Secca","stato":"Attiva"}', 6),
    ('agente', 'AG-01', 'Acido Ipocloroso (HOCl) / Cloro Attivo ≤ 50 ppm (SOP-03)', 'Sanificante Alimenti', '{"concentrazione":"Max 50 ppm"}', 1),
    ('agente', 'AG-02', 'Acido Ipocloroso (HOCl) 200 ppm (Superfici / Impianti)', 'Sanificante', '{"concentrazione":"200 ppm"}', 2),
    ('agente', 'AG-03', 'Acido Ipocloroso (HOCl) 300 ppm', 'Sanificante', '{"concentrazione":"300 ppm"}', 3),
    ('agente', 'AG-04', 'Detergente Alcalino Alimentare Inox', 'Detergente', '{"concentrazione":"2% v/v"}', 4),
    ('agente', 'AG-05', 'Alcool Isopropilico 70° (Zona Secca)', 'Sanificante a Secco', '{"concentrazione":"Pronto all''uso"}', 5),
    ('cliente', 'C1', 'Aboca S.p.A. — Sansepolcro (AR)', '', '{}', 1),
    ('cliente', 'C2', 'Essere Pharma S.r.l. — Roma (RM)', '', '{}', 2),
    ('cliente', 'C3', 'Cliente Nutraceutico / Cosmetico B2B', '', '{}', 3),
    ('locale', 'L1', 'Area Stoccaggio Fresco Ventilata (10-18°C)', 'SOP-13', '{}', 1),
    ('locale', 'L2', 'Magazzino Secco Prodotti Finiti (< 25°C, UR < 60%)', 'SOP-13', '{}', 2),
    ('locale', 'L3', 'Deposito OpuntiaGel Stabilizzato (T ambiente controllata)', 'SOP-13', '{}', 3)
) as v(tipo, codice, nome, dettaglio, payload, ordine)
where not exists (
  select 1
  from public.haccp_ponte_catalogo c
  where c.tipo = v.tipo
    and c.codice = v.codice
    and c.deleted_at is null
);
