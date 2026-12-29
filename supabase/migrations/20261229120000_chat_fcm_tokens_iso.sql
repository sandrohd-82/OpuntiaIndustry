-- Token Firebase per notifiche Chat (anche ad app chiusa).
-- ISO 9001: audit, soft delete, RLS sul proprio dispositivo.

alter table public.chat_fcm_tokens
  add column if not exists created_by uuid references auth.users (id) on delete set null,
  add column if not exists updated_by uuid references auth.users (id) on delete set null,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references auth.users (id) on delete set null;

update public.chat_fcm_tokens
set
  created_by = coalesce(created_by, user_id),
  updated_by = coalesce(updated_by, user_id)
where created_by is null or updated_by is null;

alter table public.chat_fcm_tokens
  drop constraint if exists chat_fcm_tokens_user_id_token_key;

drop index if exists chat_fcm_tokens_user_id_token_key;
drop index if exists chat_fcm_tokens_token_key;

create unique index if not exists chat_fcm_tokens_token_attivi_uidx
  on public.chat_fcm_tokens (token)
  where deleted_at is null;

create index if not exists chat_fcm_tokens_user_attivi_idx
  on public.chat_fcm_tokens (user_id)
  where deleted_at is null;

comment on table public.chat_fcm_tokens is
  'Token dispositivo Firebase per notifiche Chat. Soft delete, un token attivo per dispositivo.';

alter table public.chat_fcm_tokens enable row level security;

drop policy if exists "chat_fcm_tokens_own" on public.chat_fcm_tokens;
drop policy if exists "chat_fcm_tokens_select_own" on public.chat_fcm_tokens;
drop policy if exists "chat_fcm_tokens_insert_own" on public.chat_fcm_tokens;
drop policy if exists "chat_fcm_tokens_update_own" on public.chat_fcm_tokens;

create policy "chat_fcm_tokens_select_own"
  on public.chat_fcm_tokens for select to authenticated
  using (user_id = auth.uid());

create policy "chat_fcm_tokens_insert_own"
  on public.chat_fcm_tokens for insert to authenticated
  with check (user_id = auth.uid());

create policy "chat_fcm_tokens_update_own"
  on public.chat_fcm_tokens for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update on table public.chat_fcm_tokens to authenticated;
revoke delete on table public.chat_fcm_tokens from authenticated;
grant all on table public.chat_fcm_tokens to postgres, service_role;
