-- HACCP Campo SOP-01: lettura fornitori di materia prima e materie associate.
-- Stessa regola di assegnazione dell'approvvigionamento: tipologia, abilitazione,
-- sospensione e materie in prodotti_acquistati.
-- ISO 9001: sola lettura, nessun dato anagrafico nuovo, audit sul salvataggio in app.

create or replace function public.haccp_campo_fornitore_sop01_abilitato(p_fornitore uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tipologie text[];
  v_evento text;
  v_requisito uuid;
begin
  select tipologie
    into v_tipologie
  from public.fornitori
  where id = p_fornitore
    and deleted_at is null;
  if v_tipologie is null then
    return false;
  end if;
  if not ('materia_prima' = any(v_tipologie)) then
    return false;
  end if;

  select e.tipo
    into v_evento
  from public.fornitori_abilitazione_eventi e
  where e.fornitore_id = p_fornitore
  order by e.created_at desc
  limit 1;
  if v_evento = 'sospensione' then
    return false;
  end if;

  for v_requisito in
    select r.id
    from public.fornitori_requisiti r
    where r.deleted_at is null
      and not exists (
        select 1
        from public.fornitori_requisiti_eccezioni e
        where e.requisito_id = r.id
          and e.fornitore_id = p_fornitore
          and e.deleted_at is null
          and e.modalita = 'escluso'
      )
      and (
        exists (
          select 1
          from public.fornitori_requisiti_eccezioni e
          where e.requisito_id = r.id
            and e.fornitore_id = p_fornitore
            and e.deleted_at is null
            and e.modalita = 'aggiunto'
        )
        or exists (
          select 1
          from public.fornitori_requisiti_tipologie t
          where t.requisito_id = r.id
            and t.tipologia = any(v_tipologie)
        )
      )
  loop
    if not public.requisito_approvvigionamento_soddisfatto(p_fornitore, v_requisito) then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

comment on function public.haccp_campo_fornitore_sop01_abilitato(uuid) is
  'Fornitore di materia prima attivo, non sospeso e con requisiti di abilitazione soddisfatti.';

create or replace function public.haccp_campo_sop01_catalogo()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_fornitori jsonb;
begin
  if not public.haccp_ponte_can() then
    raise exception 'Non autorizzato';
  end if;

  select coalesce(jsonb_agg(voce order by voce->>'ragione_sociale'), '[]'::jsonb)
    into v_fornitori
  from (
    select jsonb_build_object(
      'id', f.id,
      'codice_targa', f.codice_targa,
      'ragione_sociale', f.ragione_sociale,
      'comune', coalesce(nullif(btrim(f.sede_mag_citta), ''), nullif(btrim(f.sede_amm_citta), ''), ''),
      'materie', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', m.id,
            'codice', m.codice,
            'nome', m.nome,
            'is_bio', m.is_bio
          )
          order by m.codice
        )
        from public.materie_prime m
        where m.deleted_at is null
          and m.pending_delete_at is null
          and m.codice = any(coalesce(f.prodotti_acquistati, array[]::text[]))
      ), '[]'::jsonb)
    ) as voce
    from public.fornitori f
    where f.deleted_at is null
      and public.haccp_campo_fornitore_sop01_abilitato(f.id)
  ) elenco;

  return jsonb_build_object('fornitori', v_fornitori);
end;
$$;

comment on function public.haccp_campo_sop01_catalogo() is
  'Catalogo SOP-01 per HACCP Campo: fornitori materia prima abilitati e materie associate.';

create or replace function public.haccp_campo_sop01_valida(
  p_fornitore uuid,
  p_materia uuid default null
)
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
  if p_fornitore is null then
    return 'Fornitore non valido.';
  end if;
  if not public.haccp_campo_fornitore_sop01_abilitato(p_fornitore) then
    return 'Il fornitore non è abilitato al ricevimento di materia prima.';
  end if;
  if p_materia is null then
    return 'ok';
  end if;
  return public.fornitore_assegnabile_approvvigionamento(p_fornitore, array[p_materia]);
end;
$$;

comment on function public.haccp_campo_sop01_valida(uuid, uuid) is
  'Controlla fornitore e materia prima SOP-01 con la regola di approvvigionamento.';

revoke all on function public.haccp_campo_fornitore_sop01_abilitato(uuid) from public, anon, authenticated;
revoke all on function public.haccp_campo_sop01_catalogo() from public, anon;
revoke all on function public.haccp_campo_sop01_valida(uuid, uuid) from public, anon;
grant execute on function public.haccp_campo_sop01_catalogo() to authenticated;
grant execute on function public.haccp_campo_sop01_valida(uuid, uuid) to authenticated;
