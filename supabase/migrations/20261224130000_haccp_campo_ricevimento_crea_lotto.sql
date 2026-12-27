-- HACCP Campo: ricevimento legge carico, foglio HACCP e lotto.
-- Crea nuovo lotto: apre il foglio ingresso MP ufficiale e genera GGMMAA + 5 hex.
-- Non crea LM-, non accetta merce, non muove giacenza.
-- ISO 9001: origine univoca, audit, stato registrato, SOP-01, nessun delete fisico.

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
  bins integer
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
    ), 0) as bins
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
    ), 0) as bins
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
  'Elenco interno lotti MP per HACCP Campo, con foglio, carico e bins quando presenti.';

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
      'bins', e.bins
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

create or replace function public.haccp_campo_confezionamenti_mp()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_elenco jsonb;
begin
  if not public.haccp_ponte_can() then
    raise exception 'Non autorizzato';
  end if;

  select coalesce(jsonb_agg(voce order by voce->>'nome'), '[]'::jsonb)
    into v_elenco
  from (
    select jsonb_build_object(
      'id', c.id,
      'codice', c.codice,
      'nome', c.nome,
      'label_numero', c.label_numero
    ) as voce
    from public.produzione_confezionamenti_mp c
    where c.deleted_at is null
  ) elenco;

  return jsonb_build_object('confezionamenti', v_elenco);
end;
$$;

create or replace function public.haccp_campo_crea_lotto_ingresso_mp(
  p_fornitore uuid,
  p_materia uuid,
  p_ddt text,
  p_quantita numeric,
  p_confezionamento uuid,
  p_bins integer,
  p_arrivato date,
  p_ddt_data date default null,
  p_note text default '',
  p_test boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_valida text;
  v_unita text;
  v_bio boolean;
  v_forn_bio text;
  v_conf_nome text;
  v_prefix text;
  v_seq integer;
  v_lotto text;
  v_foglio_codice text;
  v_foglio_id uuid;
  v_conf_id uuid;
  v_lettera text;
  v_first integer;
  v_i integer;
  v_note text;
  v_giro integer;
begin
  if not public.haccp_ponte_can() then
    raise exception 'Non autorizzato';
  end if;

  v_uid := coalesce(public.app_effective_uid(), auth.uid());
  if v_uid is null then
    raise exception 'Accesso non autenticato.';
  end if;

  v_valida := public.haccp_campo_sop01_valida(p_fornitore, p_materia);
  if v_valida is distinct from 'ok' then
    raise exception '%', coalesce(v_valida, 'Fornitore o materia prima non ammessi.');
  end if;

  if p_ddt is null or btrim(p_ddt) = '' or char_length(btrim(p_ddt)) > 200 then
    raise exception 'Inserisci il numero DDT.';
  end if;
  if p_quantita is null or p_quantita <= 0 or p_quantita > 1000000
     or p_quantita <> round(p_quantita, 3) then
    raise exception 'Quantità non valida.';
  end if;
  if p_bins is null or p_bins < 1 or p_bins > 500 then
    raise exception 'Numero contenitori non valido.';
  end if;
  if p_arrivato is null then
    raise exception 'Data di arrivo obbligatoria.';
  end if;

  select lower(btrim(coalesce(m.unita_misura, ''))), m.is_bio
    into v_unita, v_bio
  from public.materie_prime m
  where m.id = p_materia
    and m.deleted_at is null
    and m.pending_delete_at is null;
  if v_unita is null then
    raise exception 'Materia prima non disponibile.';
  end if;
  if v_unita = '' then
    v_unita := 'kg';
  end if;
  if v_unita not in ('kg', 'g', 'lt', 'ml', 'pz') then
    raise exception 'Unità della materia prima non valida.';
  end if;

  select nullif(btrim(coalesce(f.bio_certificato_path, '')), '')
    into v_forn_bio
  from public.fornitori f
  where f.id = p_fornitore
    and f.deleted_at is null;
  if v_bio and v_forn_bio is null then
    raise exception 'Il materiale bio è consentito solo se il fornitore ha il certificato caricato.';
  end if;

  select c.nome
    into v_conf_nome
  from public.produzione_confezionamenti_mp c
  where c.id = p_confezionamento
    and c.deleted_at is null;
  if v_conf_nome is null then
    raise exception 'Tipo contenitore non disponibile.';
  end if;

  v_prefix := to_char(p_arrivato, 'DDMMYY');
  perform pg_advisory_xact_lock(hashtextextended('haccp-campo-lotto-ingresso:' || v_prefix, 0));

  select coalesce(max(('x' || substr(f.lotto_codice, 7, 5))::bit(20)::integer), 0) + 1
    into v_seq
  from public.produzione_fogli_ingresso_mp f
  where f.deleted_at is null
    and f.lotto_codice like v_prefix || '%';

  v_lotto := v_prefix || lpad(upper(to_hex(v_seq)), 5, '0');
  if v_lotto !~ '^[0-9]{6}[0-9A-F]{5}$' then
    raise exception 'Formato lotto non valido.';
  end if;

  v_foglio_codice := null;
  for v_giro in 1..8 loop
    v_foglio_codice := 'FIMP-' || v_prefix || '-' || lpad(upper(to_hex((floor(random() * 1048575)::integer + 1))), 5, '0');
    exit when not exists (
      select 1
      from public.produzione_fogli_ingresso_mp f
      where f.codice = v_foglio_codice
        and f.deleted_at is null
    );
    v_foglio_codice := null;
  end loop;
  if v_foglio_codice is null then
    raise exception 'Codice foglio non disponibile.';
  end if;

  v_note := btrim(concat_ws(
    E'\n',
    nullif(btrim(coalesce(p_note, '')), ''),
    case when p_test then 'Creato da HACCP Campo [TEST].' else 'Creato da HACCP Campo.' end
  ));

  insert into public.produzione_fogli_ingresso_mp (
    codice, lotto_codice, versione, documento_stato, origine,
    fornitore_id, materia_prima_id, is_bio, quantita, quantita_unita, quantita_tipo,
    ddt_produttore, ddt_data, arrivato_at, scarico_mezzo, note,
    confirmed_at, confirmed_by, created_by, updated_by
  ) values (
    v_foglio_codice, v_lotto, 1, 'registrato', 'ingresso',
    p_fornitore, p_materia, coalesce(v_bio, false), p_quantita, v_unita, 'reale',
    btrim(p_ddt), p_ddt_data, (p_arrivato::timestamp + time '08:00') at time zone 'Europe/Rome',
    'muletto', v_note,
    now(), v_uid, v_uid, v_uid
  )
  returning id into v_foglio_id;

  insert into public.produzione_fogli_ingresso_confezioni (
    foglio_id, confezionamento_id, quantita_confezioni, peso_kg, sort_order,
    created_by, updated_by
  ) values (
    v_foglio_id, p_confezionamento, p_bins, case when v_unita = 'kg' then p_quantita else null end, 0,
    v_uid, v_uid
  )
  returning id into v_conf_id;

  v_lettera := public.next_ingresso_mp_lettera();
  update public.produzione_fogli_ingresso_mp
    set gruppo_lettera = v_lettera,
        updated_by = v_uid,
        updated_at = now()
  where id = v_foglio_id;

  v_first := public.alloc_ingresso_mp_unita_hex_seq(p_bins);
  for v_i in 1..p_bins loop
    insert into public.produzione_fogli_ingresso_unita (
      foglio_id, confezione_id, confezionamento_id, tipo_nome,
      gruppo_lettera, indice_tipo, totale_tipo, codice_unita, scan_token,
      documento_stato, versione, created_by, updated_by
    ) values (
      v_foglio_id, v_conf_id, p_confezionamento, v_conf_nome,
      v_lettera, v_i, p_bins, upper(to_hex(v_first + v_i - 1)), gen_random_uuid()::text,
      'emesso', 1, v_uid, v_uid
    );
  end loop;

  insert into public.audit_log (entity_type, entity_id, action, actor_id, summary, payload)
  values (
    'produzione_fogli_ingresso_mp',
    v_foglio_id,
    'create',
    v_uid,
    'HACCP Campo ha creato il foglio ' || v_foglio_codice || ' e il lotto ' || v_lotto,
    jsonb_build_object(
      'lotto_codice', v_lotto,
      'fornitore_id', p_fornitore,
      'materia_prima_id', p_materia,
      'ddt', btrim(p_ddt),
      'quantita', p_quantita,
      'bins', p_bins,
      'test', p_test
    )
  );

  insert into public.audit_log (entity_type, entity_id, action, actor_id, summary, payload)
  values (
    'produzione_fogli_ingresso_mp',
    v_foglio_id,
    'lotto_generate',
    v_uid,
    'Generato lotto MP ' || v_lotto || ' da HACCP Campo',
    jsonb_build_object('lotto_codice', v_lotto, 'foglio_id', v_foglio_id)
  );

  return jsonb_build_object(
    'id', v_foglio_id,
    'codice', v_foglio_codice,
    'lotto_codice', v_lotto,
    'quantita', p_quantita,
    'unita', v_unita,
    'bins', p_bins
  );
end;
$$;

comment on function public.haccp_campo_crea_lotto_ingresso_mp(uuid, uuid, text, numeric, uuid, integer, date, date, text, boolean) is
  'Crea foglio ingresso MP e lotto ufficiale da HACCP Campo. Non identifica LM- e non muove giacenza.';

revoke all on function public.haccp_campo_lotti_ufficiali_elenco() from public, anon, authenticated;
revoke all on function public.haccp_campo_lotti_ufficiali() from public, anon;
revoke all on function public.haccp_campo_lotto_ufficiale_valida(text) from public, anon;
revoke all on function public.haccp_campo_confezionamenti_mp() from public, anon;
revoke all on function public.haccp_campo_crea_lotto_ingresso_mp(uuid, uuid, text, numeric, uuid, integer, date, date, text, boolean) from public, anon;
grant execute on function public.haccp_campo_lotti_ufficiali() to authenticated;
grant execute on function public.haccp_campo_lotto_ufficiale_valida(text) to authenticated;
grant execute on function public.haccp_campo_confezionamenti_mp() to authenticated;
grant execute on function public.haccp_campo_crea_lotto_ingresso_mp(uuid, uuid, text, numeric, uuid, integer, date, date, text, boolean) to authenticated;
