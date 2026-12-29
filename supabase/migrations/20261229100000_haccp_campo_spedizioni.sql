-- HACCP Campo: spedizioni su lotti L- triturati e clienti ufficiali.
-- ISO 9001: lettura anagrafica clienti senza scrittura; DDT/mezzo/sigillo/CoA restano sul ponte.

create or replace function public.haccp_campo_clienti_ufficiali()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_clienti jsonb;
begin
  if not public.haccp_ponte_can() then
    raise exception 'Non autorizzato';
  end if;

  select coalesce(jsonb_agg(voce order by voce->>'codice_targa'), '[]'::jsonb)
    into v_clienti
  from (
    select jsonb_build_object(
      'id', c.id,
      'codice_targa', c.codice_targa,
      'ragione_sociale', c.ragione_sociale,
      'comune', coalesce(nullif(btrim(c.sede_mag_citta), ''), nullif(btrim(c.sede_amm_citta), ''), '')
    ) as voce
    from public.clienti c
    where c.deleted_at is null
      and c.codice_targa ~ '^C[0-9A-F]{3}$'
      and c.codice_targa <> 'C000'
  ) elenco;

  return jsonb_build_object('clienti', v_clienti);
end;
$$;

comment on function public.haccp_campo_clienti_ufficiali() is
  'Clienti ufficiali per le spedizioni HACCP Campo: targa C e ragione sociale.';

create or replace function public.haccp_campo_cliente_ufficiale_valida(p_cliente uuid)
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
  if p_cliente is null then
    return 'Seleziona un cliente ufficiale.';
  end if;
  if not exists (
    select 1
    from public.clienti c
    where c.id = p_cliente
      and c.deleted_at is null
      and c.codice_targa ~ '^C[0-9A-F]{3}$'
      and c.codice_targa <> 'C000'
  ) then
    return 'Il cliente non è più disponibile in anagrafica.';
  end if;
  return 'ok';
end;
$$;

comment on function public.haccp_campo_cliente_ufficiale_valida(uuid) is
  'Verifica che il cliente della spedizione HACCP Campo sia ancora in anagrafica.';

revoke all on function public.haccp_campo_clienti_ufficiali() from public, anon;
revoke all on function public.haccp_campo_cliente_ufficiale_valida(uuid) from public, anon;
grant execute on function public.haccp_campo_clienti_ufficiali() to authenticated;
grant execute on function public.haccp_campo_cliente_ufficiale_valida(uuid) to authenticated;
