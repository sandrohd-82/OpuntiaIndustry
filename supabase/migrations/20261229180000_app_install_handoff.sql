-- Passaggio sessione gestionale verso l'app installata.
-- ISO 9001: audit, soft delete, RLS. Nessuna password memorizzata.

create table if not exists public.app_install_handoff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token_hash text not null,
  two_fa_session_id uuid not null references public.auth_sessions_2fa (id) on delete cascade,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null
);

create unique index if not exists app_install_handoff_token_attivi_uidx
  on public.app_install_handoff (token_hash)
  where deleted_at is null;

create index if not exists app_install_handoff_user_attivi_idx
  on public.app_install_handoff (user_id)
  where deleted_at is null;

comment on table public.app_install_handoff is
  'Codice di passaggio dalla sessione gestionale gia autenticata verso l app. Valido finche resta valido il login 2FA di origine.';

alter table public.app_install_handoff enable row level security;

drop policy if exists "app_install_handoff_select_own" on public.app_install_handoff;
create policy "app_install_handoff_select_own"
  on public.app_install_handoff for select to authenticated
  using (user_id = auth.uid());

revoke insert, update, delete on table public.app_install_handoff from authenticated;
grant select on table public.app_install_handoff to authenticated;
grant all on table public.app_install_handoff to postgres, service_role;
