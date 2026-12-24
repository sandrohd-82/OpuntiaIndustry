import type {
  HaccpCampoCatalogo,
  HaccpCampoRegistrazione,
  HaccpCampoStato,
  HaccpCampoTipo,
} from "@/lib/haccp-campo/tipi";

export function mapCatalogo(row: Record<string, unknown>): HaccpCampoCatalogo {
  return {
    id: String(row.id),
    tipo: row.tipo as HaccpCampoCatalogo["tipo"],
    codice: String(row.codice ?? ""),
    nome: String(row.nome ?? ""),
    dettaglio: String(row.dettaglio ?? ""),
    payload: (row.payload as Record<string, unknown>) ?? {},
    ordine: Number(row.ordine ?? 0),
  };
}

export function mapRegistrazione(row: Record<string, unknown>): HaccpCampoRegistrazione {
  return {
    id: String(row.id),
    tipo: row.tipo as HaccpCampoTipo,
    codice: String(row.codice ?? ""),
    dataLavoro: String(row.data_lavoro ?? ""),
    lotto: String(row.lotto ?? ""),
    lottoOrigine: String(row.lotto_origine ?? ""),
    esito: String(row.esito ?? ""),
    stato: row.stato as HaccpCampoStato,
    versione: Number(row.versione ?? 1),
    ufficiale: Boolean(row.ufficiale),
    payload: (row.payload as Record<string, unknown>) ?? {},
    note: String(row.note ?? ""),
    ncNote: String(row.nc_note ?? ""),
    ncEsito: String(row.nc_esito ?? ""),
    createdAt: String(row.created_at ?? ""),
    createdBy: row.created_by ? String(row.created_by) : null,
  };
}
