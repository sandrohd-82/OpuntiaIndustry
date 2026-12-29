-- SOP-01 sul Foglio Ingresso MP ufficiale.
-- Il registro HACCP Ricevimento non è più il documento di carico.
-- ISO 9001: audit già presente, soft delete, stati Bozza/Registrato/Chiuso.

alter table public.produzione_fogli_ingresso_mp
  add column if not exists temp_area_ventilata_c numeric(6, 2),
  add column if not exists fifo_ore integer,
  add column if not exists esito_ricevimento text,
  add column if not exists nc_note text not null default '';

alter table public.produzione_fogli_ingresso_mp
  drop constraint if exists fogli_ingresso_mp_fifo_ore_chk;
alter table public.produzione_fogli_ingresso_mp
  add constraint fogli_ingresso_mp_fifo_ore_chk
  check (fifo_ore is null or fifo_ore in (48, 72));

alter table public.produzione_fogli_ingresso_mp
  drop constraint if exists fogli_ingresso_mp_esito_ricevimento_chk;
alter table public.produzione_fogli_ingresso_mp
  add constraint fogli_ingresso_mp_esito_ricevimento_chk
  check (
    esito_ricevimento is null
    or esito_ricevimento in ('conforme', 'non_conforme')
  );

comment on column public.produzione_fogli_ingresso_mp.temp_area_ventilata_c is
  'SOP-01: temperatura area ventilata in °C.';
comment on column public.produzione_fogli_ingresso_mp.fifo_ore is
  'SOP-01: FIFO 48 o 72 ore.';
comment on column public.produzione_fogli_ingresso_mp.esito_ricevimento is
  'SOP-01: conforme o non_conforme.';
comment on column public.produzione_fogli_ingresso_mp.nc_note is
  'Note di non conformità sul ricevimento.';

drop function if exists public.haccp_campo_lotti_ufficiali();
drop function if exists public.haccp_campo_lotto_ufficiale_valida(text);
drop function if exists public.haccp_campo_lotti_ufficiali_elenco();

create or replace function public.haccp_campo_lotti_ufficiali_elenco()
returns table (
  tipo text,
  id uuid,
  codice text,
  fornitore_id uuid,
  fornitore_targa text,
  fornitore_nome text,
  materia_prima_id uuid,
  materia_codice text,
  materia_nome text,
  ddt text,
  quantita numeric,
  unita text,
  stato text,
  data_riferimento date,
  documento_codice text,
  foglio_haccp_codice text,
  carico_codice text,
  bins integer,
  codice_mp text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    'lm'::text as tipo,
    l.id,
    l.codice,
    l.fornitore_id,
    coalesce(f.codice_targa, ''),
    coalesce(f.ragione_sociale, ''),
    l.materia_prima_id,
    coalesce(m.codice, ''),
    coalesce(m.nome, ''),
    coalesce(nullif(btrim(l.ddt_numero), ''), ''),
    coalesce(q.quantita_fisica_residua, 0),
    l.unita,
    case
      when coalesce(q.quantita_disponibile, 0) > 0 then 'disponibile'
      when coalesce(q.quantita_in_controllo, 0) > 0 then 'in_controllo'
      when coalesce(q.quantita_bloccata, 0) > 0 then 'bloccata'
      else 'identificato'
    end as stato,
    coalesce(l.ddt_data, l.created_at::date) as data_riferimento,
    coalesce(fimp.codice, ''),
    coalesce(hf.codice, ''),
    coalesce(c.codice, ''),
    coalesce((
      select sum(cf.quantita_confezioni)::integer
      from public.produzione_fogli_ingresso_confezioni cf
      where cf.foglio_id = l.foglio_ingresso_mp_id
        and cf.deleted_at is null
    ), 0) as bins,
    coalesce(fimp.lotto_codice, '') as codice_mp
  from public.magazzino_mp_lotti l
  join public.fornitori f on f.id = l.fornitore_id
  join public.materie_prime m on m.id = l.materia_prima_id
  left join public.magazzino_mp_lotto_quantita q on q.lotto_id = l.id
  left join public.approvvigionamenti_carichi_righe r on r.id = l.carico_riga_id
  left join public.approvvigionamenti_carichi c on c.id = r.carico_id
  left join public.haccp_fogli_ingresso hf on hf.id = l.haccp_foglio_id
  left join public.produzione_fogli_ingresso_mp fimp on fimp.id = l.foglio_ingresso_mp_id
  where l.deleted_at is null
    and f.deleted_at is null
    and m.deleted_at is null
    and coalesce(q.quantita_fisica_residua, 1) > 0

  union all

  select
    'ingresso_mp'::text as tipo,
    foglio.id,
    foglio.lotto_codice,
    foglio.fornitore_id,
    coalesce(f.codice_targa, ''),
    coalesce(f.ragione_sociale, ''),
    foglio.materia_prima_id,
    coalesce(m.codice, ''),
    coalesce(m.nome, ''),
    coalesce(nullif(btrim(foglio.ddt_produttore), ''), ''),
    foglio.quantita,
    foglio.quantita_unita,
    foglio.documento_stato,
    foglio.arrivato_at::date,
    foglio.codice,
    '',
    '',
    coalesce((
      select sum(cf.quantita_confezioni)::integer
      from public.produzione_fogli_ingresso_confezioni cf
      where cf.foglio_id = foglio.id
        and cf.deleted_at is null
    ), 0) as bins,
    foglio.lotto_codice as codice_mp
  from public.produzione_fogli_ingresso_mp foglio
  join public.fornitori f on f.id = foglio.fornitore_id
  join public.materie_prime m on m.id = foglio.materia_prima_id
  where foglio.deleted_at is null
    and foglio.lotto_codice is not null
    and foglio.materia_prima_id is not null
    and foglio.fornitore_id is not null
    and foglio.origine = 'ingresso'
    and foglio.documento_stato in ('registrato', 'chiuso')
    and foglio.temp_area_ventilata_c is not null
    and foglio.fifo_ore in (48, 72)
    and foglio.esito_ricevimento = 'conforme'
    and f.deleted_at is null
    and m.deleted_at is null
    and not exists (
      select 1
      from public.magazzino_mp_lotti l
      where l.deleted_at is null
        and l.foglio_ingresso_mp_id = foglio.id
    );
$$;

comment on function public.haccp_campo_lotti_ufficiali_elenco() is
  'Lotti MP per HACCP: LM- di magazzino oppure Foglio Ingresso MP con SOP-01 conforme.';

create or replace function public.haccp_campo_lotti_ufficiali()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_lotti jsonb;
begin
  if not public.haccp_ponte_can() then
    raise exception 'Non autorizzato';
  end if;

  select coalesce(jsonb_agg(voce order by voce->>'codice'), '[]'::jsonb)
    into v_lotti
  from (
    select jsonb_build_object(
      'tipo', e.tipo,
      'id', e.id,
      'codice', e.codice,
      'fornitore_id', e.fornitore_id,
      'fornitore_targa', e.fornitore_targa,
      'fornitore_nome', e.fornitore_nome,
      'materia_prima_id', e.materia_prima_id,
      'materia_codice', e.materia_codice,
      'materia_nome', e.materia_nome,
      'ddt', e.ddt,
      'quantita', e.quantita,
      'unita', e.unita,
      'stato', e.stato,
      'data_riferimento', e.data_riferimento,
      'documento_codice', e.documento_codice,
      'foglio_haccp_codice', e.foglio_haccp_codice,
      'carico_codice', e.carico_codice,
      'bins', e.bins,
      'codice_mp', e.codice_mp
    ) as voce
    from public.haccp_campo_lotti_ufficiali_elenco() e
  ) elenco;

  return jsonb_build_object('lotti', v_lotti);
end;
$$;

create or replace function public.haccp_campo_lotto_ufficiale_valida(p_codice text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.haccp_ponte_can() then
    return 'Non autorizzato.';
  end if;
  if p_codice is null or btrim(p_codice) = '' then
    return 'Seleziona un lotto ufficiale di materia prima.';
  end if;
  if not exists (
    select 1
    from public.haccp_campo_lotti_ufficiali_elenco() e
    where e.codice = btrim(p_codice)
  ) then
    return 'Il lotto non è un lotto ufficiale di materia prima con ricevimento SOP-01 conforme.';
  end if;
  return 'ok';
end;
$$;

revoke all on function public.haccp_campo_lotti_ufficiali_elenco() from public, anon, authenticated;
revoke all on function public.haccp_campo_lotti_ufficiali() from public, anon;
revoke all on function public.haccp_campo_lotto_ufficiale_valida(text) from public, anon;
grant execute on function public.haccp_campo_lotti_ufficiali() to authenticated;
grant execute on function public.haccp_campo_lotto_ufficiale_valida(text) to authenticated;
