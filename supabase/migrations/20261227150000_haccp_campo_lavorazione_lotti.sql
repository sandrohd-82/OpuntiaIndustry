-- HACCP Campo: lavaggio/produzione sui lotti ufficiali già ricevuti,
-- anteprima e generazione del lotto prodotto L- senza foglio FL- e senza giacenza.
-- ISO 9001: origine univoca, codice generato dal sistema, audit, nessun delete fisico.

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
  'Elenco interno lotti MP per HACCP Campo, con foglio, carico, bins e Codice MP.';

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
    return 'Il lotto non è un lotto ufficiale di materia prima.';
  end if;
  return 'ok';
end;
$$;

create or replace function public.haccp_campo_prodotti_propri()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_prodotti jsonb;
begin
  if not public.haccp_ponte_can() then
    raise exception 'Non autorizzato';
  end if;

  select coalesce(jsonb_agg(voce order by voce->>'codice'), '[]'::jsonb)
    into v_prodotti
  from (
    select jsonb_build_object(
      'id', p.id,
      'codice', p.codice,
      'nome', p.nome,
      'is_bio', p.is_bio,
      'is_gel', (p.codice in ('NGLh', 'NGLi', 'OGLi') or p.nome ilike '%gel%')
    ) as voce
    from public.prodotti_propri p
    where p.deleted_at is null
      and p.codice <> 'Gnrc'
      and p.codice not like 'NCL%'
      and p.codice not like 'OCL%'
  ) elenco;

  return jsonb_build_object('prodotti', v_prodotti);
end;
$$;

create or replace function public.haccp_campo_targa_fornitore_lotto(p_targa text)
returns text
language sql
immutable
as $$
  select case
    when p_targa is null or btrim(p_targa) = '' then ''
    when upper(btrim(p_targa)) ~ '^F[0-9A-F]{3}$' then substr(upper(btrim(p_targa)), 2)
    when btrim(p_targa) ~* '^F' then substr(btrim(p_targa), 2)
    else btrim(p_targa)
  end;
$$;

create or replace function public.haccp_campo_progressivo_lotto_l(
  p_targa text,
  p_anno integer
)
returns integer
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_max integer := 0;
  v_codice text;
  v_parti text[];
  v_data text;
  v_prog text;
  v_n integer;
begin
  for v_codice in
    select distinct btrim(x.codice)
    from (
      select m.lotto_codice as codice
      from public.magazzino_movimenti m
      where m.deleted_at is null
        and m.catalog_kind = 'prodotto_proprio'
        and m.lotto_codice ilike 'L-%/' || p_targa || '/%'
      union all
      select f.lotto_label
      from public.produzione_fogli_lavorazione f
      where f.deleted_at is null
        and f.lotto_label ilike 'L-%/' || p_targa || '/%'
      union all
      select r.lotto
      from public.haccp_ponte_registrazioni r
      where r.deleted_at is null
        and r.tipo in ('produzione', 'unione_lotti')
        and r.lotto ilike 'L-%/' || p_targa || '/%'
    ) x
    where coalesce(btrim(x.codice), '') <> ''
  loop
    v_parti := string_to_array(regexp_replace(v_codice, '^L-', '', 'i'), '/');
    if array_length(v_parti, 1) < 4 then
      continue;
    end if;
    if v_parti[2] is distinct from p_targa then
      continue;
    end if;
    v_data := v_parti[1];
    if v_data !~ '^\d{2}\.\d{2}\.\d{2}$' then
      continue;
    end if;
    if (2000 + substr(v_data, 7, 2)::integer) is distinct from p_anno then
      continue;
    end if;
    v_prog := substring(v_codice from '-([0-9]{1,3})$');
    if v_prog is null then
      continue;
    end if;
    v_n := v_prog::integer;
    if v_n > v_max then
      v_max := v_n;
    end if;
  end loop;
  return v_max;
end;
$$;

create or replace function public.haccp_campo_prossimo_lotto_produzione(
  p_data date,
  p_targa text,
  p_fornitore_targa text,
  p_codice_mp text
)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_data text;
  v_forn text;
  v_mp text;
  v_prog text;
  v_lotto text;
begin
  if p_data is null then
    raise exception 'Data di lavorazione obbligatoria.';
  end if;
  if p_targa is null or btrim(p_targa) = '' then
    raise exception 'Targa prodotto obbligatoria.';
  end if;
  v_forn := public.haccp_campo_targa_fornitore_lotto(p_fornitore_targa);
  v_mp := upper(btrim(coalesce(p_codice_mp, '')));
  if v_forn = '' then
    raise exception 'Targa fornitore mancante.';
  end if;
  if v_mp !~ '^[0-9]{6}[0-9A-F]{5}$' then
    raise exception 'Codice MP non valido per il lotto L-.';
  end if;
  v_data := to_char(p_data, 'DD.MM.YY');
  v_prog := lpad((public.haccp_campo_progressivo_lotto_l(btrim(p_targa), extract(year from p_data)::integer) + 1)::text, 3, '0');
  v_lotto := 'L-' || v_data || '/' || btrim(p_targa) || '/' || v_forn || '/' || v_mp || '-' || v_prog;
  return v_lotto;
end;
$$;

create or replace function public.haccp_campo_anteprima_lotto_produzione(
  p_data date,
  p_targa text,
  p_fornitore_targa text,
  p_codice_mp text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.haccp_ponte_can() then
    raise exception 'Non autorizzato';
  end if;
  return jsonb_build_object(
    'lotto_codice',
    public.haccp_campo_prossimo_lotto_produzione(p_data, p_targa, p_fornitore_targa, p_codice_mp)
  );
end;
$$;

comment on function public.haccp_campo_prodotti_propri() is
  'Prodotti propri lavorabili da HACCP Campo, con targa ufficiale per il lotto L-.';
comment on function public.haccp_campo_anteprima_lotto_produzione(date, text, text, text) is
  'Anteprima del lotto prodotto L- senza scrivere magazzino né foglio FL-.';

revoke all on function public.haccp_campo_lotti_ufficiali() from public, anon;
revoke all on function public.haccp_campo_lotto_ufficiale_valida(text) from public, anon;
revoke all on function public.haccp_campo_prodotti_propri() from public, anon;
revoke all on function public.haccp_campo_targa_fornitore_lotto(text) from public, anon;
revoke all on function public.haccp_campo_progressivo_lotto_l(text, integer) from public, anon, authenticated;
revoke all on function public.haccp_campo_prossimo_lotto_produzione(date, text, text, text) from public, anon, authenticated;
revoke all on function public.haccp_campo_anteprima_lotto_produzione(date, text, text, text) from public, anon;
grant execute on function public.haccp_campo_lotti_ufficiali() to authenticated;
grant execute on function public.haccp_campo_lotto_ufficiale_valida(text) to authenticated;
grant execute on function public.haccp_campo_prodotti_propri() to authenticated;
grant execute on function public.haccp_campo_anteprima_lotto_produzione(date, text, text, text) to authenticated;
