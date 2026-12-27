-- HACCP Campo: anteprima del lotto mentre si compilano i dati,
-- e tipo quantità approssimativo/certo (stimato/reale) sul foglio ingresso MP.
-- ISO 9001: il codice resta generato dal sistema, audit invariato.

create or replace function public.haccp_campo_prossimo_lotto_ingresso_mp(p_arrivato date)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_seq integer;
  v_lotto text;
begin
  if p_arrivato is null then
    raise exception 'Data di arrivo obbligatoria.';
  end if;
  v_prefix := to_char(p_arrivato, 'DDMMYY');
  select coalesce(max(('x' || substr(f.lotto_codice, 7, 5))::bit(20)::integer), 0) + 1
    into v_seq
  from public.produzione_fogli_ingresso_mp f
  where f.deleted_at is null
    and f.lotto_codice like v_prefix || '%';
  v_lotto := v_prefix || lpad(upper(to_hex(v_seq)), 5, '0');
  if v_lotto !~ '^[0-9]{6}[0-9A-F]{5}$' then
    raise exception 'Formato lotto non valido.';
  end if;
  return v_lotto;
end;
$$;

create or replace function public.haccp_campo_anteprima_lotto_ingresso_mp(p_arrivato date)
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
    'lotto_codice', public.haccp_campo_prossimo_lotto_ingresso_mp(p_arrivato),
    'prefisso', to_char(p_arrivato, 'DDMMYY')
  );
end;
$$;

drop function if exists public.haccp_campo_crea_lotto_ingresso_mp(uuid, uuid, text, numeric, uuid, integer, date, date, text, boolean);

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
  p_test boolean default false,
  p_quantita_tipo text default 'stimato'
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
  v_lotto text;
  v_foglio_codice text;
  v_foglio_id uuid;
  v_conf_id uuid;
  v_lettera text;
  v_first integer;
  v_i integer;
  v_note text;
  v_giro integer;
  v_tipo text;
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
  v_tipo := lower(btrim(coalesce(p_quantita_tipo, '')));
  if v_tipo not in ('reale', 'stimato') then
    raise exception 'Indica se il peso è certo o approssimativo.';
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
  v_lotto := public.haccp_campo_prossimo_lotto_ingresso_mp(p_arrivato);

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
    p_fornitore, p_materia, coalesce(v_bio, false), p_quantita, v_unita, v_tipo,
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
      'quantita_tipo', v_tipo,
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
    'quantita_tipo', v_tipo,
    'unita', v_unita,
    'bins', p_bins
  );
end;
$$;

comment on function public.haccp_campo_crea_lotto_ingresso_mp(uuid, uuid, text, numeric, uuid, integer, date, date, text, boolean, text) is
  'Crea foglio ingresso MP e lotto ufficiale da HACCP Campo. Non identifica LM- e non muove giacenza.';

revoke all on function public.haccp_campo_prossimo_lotto_ingresso_mp(date) from public, anon, authenticated;
revoke all on function public.haccp_campo_anteprima_lotto_ingresso_mp(date) from public, anon;
revoke all on function public.haccp_campo_crea_lotto_ingresso_mp(uuid, uuid, text, numeric, uuid, integer, date, date, text, boolean, text) from public, anon;
grant execute on function public.haccp_campo_anteprima_lotto_ingresso_mp(date) to authenticated;
grant execute on function public.haccp_campo_crea_lotto_ingresso_mp(uuid, uuid, text, numeric, uuid, integer, date, date, text, boolean, text) to authenticated;
