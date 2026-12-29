-- HACCP Campo: locali di produzione sul ponte e PNC sui lotti allineati.
-- ISO 9001: catalogo con audit/soft delete; nessuna anagrafica nuova nel gestionale.

update public.haccp_ponte_catalogo
set payload = coalesce(payload, '{}'::jsonb) || '{"uso":"stoccaggio"}'::jsonb
where tipo = 'locale'
  and codice in ('L1', 'L2', 'L3')
  and deleted_at is null;

insert into public.haccp_ponte_catalogo (tipo, codice, nome, dettaglio, payload, ordine)
select v.tipo, v.codice, v.nome, v.dettaglio, v.payload::jsonb, v.ordine
from (
  values
    ('locale', 'L4', 'Linea Umida', 'SOP-10', '{"uso":"produzione"}', 4),
    ('locale', 'L5', 'Sala Estrazione', 'SOP-04 / SOP-10', '{"uso":"produzione"}', 5),
    ('locale', 'L6', 'Sala Essiccazione', 'SOP-05 / SOP-10', '{"uso":"produzione"}', 6),
    ('locale', 'L7', 'Zona Secca', 'SOP-11', '{"uso":"produzione"}', 7),
    ('locale', 'L8', 'Locale Idrico / Cisterna', 'SOP-12', '{"uso":"produzione"}', 8),
    ('locale', 'L9', 'Pavimenti Magazzino', 'SOP-10', '{"uso":"produzione"}', 9),
    ('locale', 'L10', 'Servizi Igienici', 'SOP-10', '{"uso":"produzione"}', 10)
) as v(tipo, codice, nome, dettaglio, payload, ordine)
where not exists (
  select 1
  from public.haccp_ponte_catalogo c
  where c.tipo = v.tipo
    and c.codice = v.codice
    and c.deleted_at is null
);
