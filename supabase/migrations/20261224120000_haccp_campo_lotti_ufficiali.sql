-- HACCP Campo: lettura dei lotti ufficiali di materia prima.
-- Il telefono non crea LM- né MAG-. Usa lotti già nati nel gestionale:
-- magazzino LM-YY-NNNN, oppure foglio ingresso MP con codice GGMMAA + 5 hex.
-- Esclude i fogli di inventario/settaggio di prodotto proprio.
-- ISO 9001: sola lettura, nessun lotto nuovo, audit sul salvataggio in app.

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
  data_riferimento date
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
    coalesce(l.ddt_data, l.created_at::date) as data_riferimento
  from public.magazzino_mp_lotti l
  join public.fornitori f on f.id = l.fornitore_id
  join public.materie_prime m on m.id = l.materia_prima_id
  left join public.magazzino_mp_lotto_quantita q on q.lotto_id = l.id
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
    foglio.arrivato_at::date
  from public.produzione_fogli_ingresso_mp foglio
  join public.fornitori f on f.id = foglio.fornitore_id
  join public.materie_prime m on m.id = foglio.materia_prima_id
  where foglio.deleted_at is null
    and foglio.lotto_codice is not null
    and foglio.materia_prima_id is not null
    and foglio.fornitore_id is not null
    and foglio.origine = 'ingresso'
    and foglio.documento_stato in ('registrato', 'chiuso')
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
  'Elenco interno dei lotti MP ufficiali usabili da HACCP Campo. Esclude inventario di prodotto proprio.';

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
      'data_riferimento', e.data_riferimento
    ) as voce
    from public.haccp_campo_lotti_ufficiali_elenco() e
  ) elenco;

  return jsonb_build_object('lotti', v_lotti);
end;
$$;

comment on function public.haccp_campo_lotti_ufficiali() is
  'Catalogo lotti ufficiali MP per HACCP Campo: LM- e ingresso MP, senza inventario prodotto proprio.';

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
    return 'Il lotto non è un lotto ufficiale di materia prima.';
  end if;
  return 'ok';
end;
$$;

comment on function public.haccp_campo_lotto_ufficiale_valida(text) is
  'Controlla che il codice sia un lotto ufficiale MP già nato nel gestionale.';

revoke all on function public.haccp_campo_lotti_ufficiali_elenco() from public, anon, authenticated;
revoke all on function public.haccp_campo_lotti_ufficiali() from public, anon;
revoke all on function public.haccp_campo_lotto_ufficiale_valida(text) from public, anon;
grant execute on function public.haccp_campo_lotti_ufficiali() to authenticated;
grant execute on function public.haccp_campo_lotto_ufficiale_valida(text) to authenticated;
