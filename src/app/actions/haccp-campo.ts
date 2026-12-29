"use server";

import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
import { isUnrestrictedSuperadmin } from "@/lib/auth/roles";
import { nomeOperatore, requireHaccpCampoAccess } from "@/lib/haccp-campo/accesso";
import {
  HACCP_CAMPO_MODALITA_TEST,
  haccpCampoUfficiale,
} from "@/lib/haccp-campo/ambiente";
import {
  adessoRoma,
  giacenzaMagazzino,
  isLottoLavorazione,
  lottoLavorazioneEsiste,
  lottoPncAmmesso,
  lottoTrituratoEsiste,
  oggiIso,
  pesoLottoLavorazione,
  prelieviCampionamento,
  progressivoGiorno,
  residuoSpedibile,
  semilavoratoDisponibile,
  valutaCcp,
} from "@/lib/haccp-campo/lotti";
import {
  codiciLottoCollegati,
  mapConfezionamentiMp,
  mapLottiUfficiali,
  trovaLottoUfficiale,
  type HaccpCampoConfezionamento,
  type HaccpCampoLottiUfficiali,
} from "@/lib/haccp-campo/lotti-ufficiali";
import {
  mapProdottiPropri,
  trovaProdottoHaccp,
  type HaccpCampoProdotti,
} from "@/lib/haccp-campo/prodotti";
import {
  etichettaClienteHaccp,
  mapClientiUfficiali,
  trovaClienteHaccp,
  type HaccpCampoClienti,
} from "@/lib/haccp-campo/clienti";
import { parseLottoAgrinsicilia } from "@/lib/magazzino/lotto-agrinsicilia";
import { trovaVoceCatalogo, localiPerRegistro } from "@/lib/haccp-campo/catalogo";
import { mapCatalogo, mapRegistrazione } from "@/lib/haccp-campo/mappa";
import {
  mapSop01Catalogo,
  type HaccpCampoSop01Catalogo,
  type HaccpCampoSop01Fornitore,
  type HaccpCampoSop01Materia,
} from "@/lib/haccp-campo/sop01";
import {
  isHaccpCampoTipo,
  registroByTipo,
  type HaccpCampoCatalogo,
  type HaccpCampoRegistrazione,
  type HaccpCampoTipo,
} from "@/lib/haccp-campo/tipi";
import { createClient, createServiceClient } from "@/lib/supabase/server";

const payloadSchema = z.record(z.string(), z.unknown());
const uuidSchema = z.string().uuid();

const salvaSchema = z.object({
  tipo: z.string(),
  payload: payloadSchema,
  ncNote: z.string().max(2000).optional(),
});

function testo(value: unknown): string {
  return String(value ?? "").trim();
}

function numero(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

async function listaCatalogoInterno(): Promise<HaccpCampoCatalogo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("haccp_ponte_catalogo")
    .select("id, tipo, codice, nome, dettaglio, payload, ordine")
    .is("deleted_at", null)
    .order("ordine", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapCatalogo(row as Record<string, unknown>));
}

async function listaRegistrazioniInterne(): Promise<HaccpCampoRegistrazione[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("haccp_ponte_registrazioni")
    .select(
      "id, tipo, codice, data_lavoro, lotto, lotto_origine, esito, stato, versione, ufficiale, payload, note, nc_note, nc_esito, created_at, created_by"
    )
    .is("deleted_at", null)
    .order("data_lavoro", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapRegistrazione(row as Record<string, unknown>));
}

async function scriviAuditPonte(input: {
  entityType: string;
  entityId: string;
  action: "create" | "update" | "soft_delete" | "restore" | "status_change" | "transfer";
  actorId: string;
  summary: string;
  payload?: Record<string, unknown>;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("haccp_ponte_audit_log").insert({
    entity_type: input.entityType,
    entity_id: input.entityId,
    action: input.action,
    actor_id: input.actorId,
    summary: input.summary,
    payload: input.payload ?? {},
  });
  if (error) {
    console.error("[haccp_ponte_audit_log]", error.message);
  }
  await writeAuditLog({
    entity_type: input.entityType,
    entity_id: input.entityId,
    action: input.action === "transfer" ? "status_change" : input.action,
    actor_id: input.actorId,
    summary: input.summary,
    payload: input.payload ?? {},
  });
}

async function caricaCatalogoSop01(): Promise<HaccpCampoSop01Catalogo> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("haccp_campo_sop01_catalogo");
  if (error) throw new Error(error.message);
  return mapSop01Catalogo(data);
}

async function caricaLottiUfficiali(): Promise<HaccpCampoLottiUfficiali> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("haccp_campo_lotti_ufficiali");
  if (error) throw new Error(error.message);
  return mapLottiUfficiali(data);
}

async function caricaConfezionamentiMp(): Promise<HaccpCampoConfezionamento[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("haccp_campo_confezionamenti_mp");
  if (error) throw new Error(error.message);
  return mapConfezionamentiMp(data);
}

async function caricaProdottiPropri(): Promise<HaccpCampoProdotti> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("haccp_campo_prodotti_propri");
  if (error) throw new Error(error.message);
  return mapProdottiPropri(data);
}

async function caricaClientiUfficiali(): Promise<HaccpCampoClienti> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("haccp_campo_clienti_ufficiali");
  if (error) throw new Error(error.message);
  return mapClientiUfficiali(data);
}

async function arricchisciPayloadSpedizione(
  tipo: HaccpCampoTipo,
  payload: Record<string, unknown>
): Promise<{ payload: Record<string, unknown> } | { error: string }> {
  if (tipo !== "spedizione") return { payload };

  const clienteRaw = testo(payload.clienteB2B);
  if (!uuidSchema.safeParse(clienteRaw).success) {
    return { error: "Seleziona un cliente ufficiale." };
  }

  const supabase = await createClient();
  const { data: esito, error } = await supabase.rpc("haccp_campo_cliente_ufficiale_valida", {
    p_cliente: clienteRaw,
  });
  if (error) return { error: error.message };
  if (String(esito ?? "") !== "ok") {
    return { error: String(esito || "Cliente non ammesso alla spedizione.") };
  }

  const catalogo = await caricaClientiUfficiali();
  const cliente = trovaClienteHaccp(catalogo, clienteRaw);
  if (!cliente) {
    return { error: "Cliente non più disponibile in anagrafica." };
  }

  return {
    payload: {
      ...payload,
      clienteId: cliente.id,
      clienteTarga: cliente.codiceTarga,
      clienteNome: cliente.ragioneSociale,
      clienteB2B: etichettaClienteHaccp(cliente),
    },
  };
}

async function prossimoLottoProduzione(input: {
  data: string;
  targa: string;
  fornitoreTarga: string;
  codiceMp: string;
}): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("haccp_campo_anteprima_lotto_produzione", {
    p_data: input.data,
    p_targa: input.targa,
    p_fornitore_targa: input.fornitoreTarga,
    p_codice_mp: input.codiceMp,
  });
  if (error) throw new Error(error.message);
  const corpo = (data ?? {}) as { lotto_codice?: string };
  const lotto = testo(corpo.lotto_codice);
  if (!lotto) throw new Error("Lotto L- non disponibile.");
  return lotto;
}

function trovaFornitoreSop01(
  catalogo: HaccpCampoSop01Catalogo,
  fornitoreId: string
): HaccpCampoSop01Fornitore | null {
  return catalogo.fornitori.find((fornitore) => fornitore.id === fornitoreId) ?? null;
}

function trovaMateriaSop01(
  fornitore: HaccpCampoSop01Fornitore,
  materiaId: string
): HaccpCampoSop01Materia | null {
  return fornitore.materie.find((materia) => materia.id === materiaId) ?? null;
}

async function arricchisciPayloadSop01(
  tipo: HaccpCampoTipo,
  payload: Record<string, unknown>
): Promise<{ payload: Record<string, unknown> } | { error: string }> {
  if (tipo !== "ricevimento" && tipo !== "scarto") {
    return { payload };
  }

  let nextPayload = payload;
  if (tipo === "ricevimento") {
    const codiceLotto = testo(payload.lottoUfficiale);
    const supabaseLotto = await createClient();
    const { data: esitoLotto, error: erroreLotto } = await supabaseLotto.rpc(
      "haccp_campo_lotto_ufficiale_valida",
      { p_codice: codiceLotto }
    );
    if (erroreLotto) return { error: erroreLotto.message };
    if (String(esitoLotto ?? "") !== "ok") {
      return { error: String(esitoLotto || "Lotto ufficiale non ammesso.") };
    }
    const lotti = await caricaLottiUfficiali();
    const lotto = trovaLottoUfficiale(lotti, codiceLotto);
    if (!lotto) {
      return { error: "Il lotto ufficiale non è più disponibile." };
    }
    nextPayload = {
      ...payload,
      lottoUfficiale: lotto.codice,
      lottoUfficialeId: lotto.id,
      lottoUfficialeTipo: lotto.tipo,
      fornitoreId: lotto.fornitoreId,
      codMp: lotto.materiaPrimaId,
      ddt: lotto.ddt || testo(payload.ddt),
      documentoCodice: lotto.documentoCodice,
      foglioHaccpCodice: lotto.foglioHaccpCodice,
      caricoCodice: lotto.caricoCodice,
      statoLottoUfficiale: lotto.stato,
      dataArrivo: lotto.dataRiferimento.slice(0, 10),
    };
  }

  const fornitoreRaw = testo(nextPayload.fornitoreId);
  if (tipo === "scarto" && !fornitoreRaw) {
    return { payload };
  }
  if (!uuidSchema.safeParse(fornitoreRaw).success) {
    return { error: "Seleziona un fornitore ufficiale di materia prima." };
  }

  const materiaRaw = testo(nextPayload.codMp);
  if (tipo === "ricevimento" && !uuidSchema.safeParse(materiaRaw).success) {
    return { error: "Seleziona una materia prima ufficiale." };
  }

  const supabase = await createClient();
  const { data: esito, error } = await supabase.rpc("haccp_campo_sop01_valida", {
    p_fornitore: fornitoreRaw,
    p_materia: tipo === "ricevimento" ? materiaRaw : null,
  });
  if (error) return { error: error.message };
  if (String(esito ?? "") !== "ok") {
    return { error: String(esito || "Fornitore o materia prima non ammessi.") };
  }

  const catalogo = await caricaCatalogoSop01();
  const fornitore = trovaFornitoreSop01(catalogo, fornitoreRaw);
  if (!fornitore) {
    return { error: "Fornitore non disponibile per il ricevimento." };
  }

  const next: Record<string, unknown> = {
    ...nextPayload,
    fornitoreUuid: fornitore.id,
    fornitoreId: fornitore.codiceTarga,
    fornitoreNome: fornitore.ragioneSociale,
  };

  if (tipo === "ricevimento") {
    const materia = trovaMateriaSop01(fornitore, materiaRaw);
    if (!materia) {
      return { error: "La materia prima non è associata a questo fornitore." };
    }
    next.materiaPrimaId = materia.id;
    next.codMp = materia.codice;
    next.materiaPrimaNome = materia.nome;
  }

  return { payload: next };
}

async function arricchisciPayloadLavorazione(
  tipo: HaccpCampoTipo,
  payload: Record<string, unknown>,
  esistenti: HaccpCampoRegistrazione[]
): Promise<{ payload: Record<string, unknown> } | { error: string }> {
  if (tipo !== "lavaggio_taglio" && tipo !== "produzione" && tipo !== "unione_lotti") {
    return { payload };
  }

  const lotti = await caricaLottiUfficiali();

  if (tipo === "lavaggio_taglio" || tipo === "produzione") {
    const codice = testo(payload.lottoMagOrigine);
    const ufficiale = trovaLottoUfficiale(lotti, codice);
    if (!ufficiale) {
      return { error: "Seleziona un lotto ufficiale già ricevuto." };
    }
    const collegati = codiciLottoCollegati(lotti, ufficiale.codice);
    const ricevimento = esistenti.find(
      (r) => r.tipo === "ricevimento" && collegati.includes(r.lotto)
    );
    if (!ricevimento) {
      return { error: "Registra prima il ricevimento di questo lotto ufficiale." };
    }
    if (!ufficiale.codiceMp) {
      return { error: "Manca il Codice MP collegato a questo lotto." };
    }
    const next: Record<string, unknown> = {
      ...payload,
      lottoMagOrigine: ricevimento.lotto,
      lottoUfficiale: ufficiale.codice,
      codiceMp: ufficiale.codiceMp,
      fornitoreTarga: ufficiale.fornitoreTarga,
      lottiCollegati: collegati,
    };
    if (tipo === "lavaggio_taglio") return { payload: next };

    const prodotti = await caricaProdottiPropri();
    const prodotto = trovaProdottoHaccp(prodotti, testo(payload.articoloId));
    if (!prodotto) {
      return { error: "Seleziona un articolo ufficiale." };
    }
    const data = testo(payload.data) || oggiIso();
    const lottoL = await prossimoLottoProduzione({
      data,
      targa: prodotto.codice,
      fornitoreTarga: ufficiale.fornitoreTarga,
      codiceMp: ufficiale.codiceMp,
    });
    return {
      payload: {
        ...next,
        articoloId: prodotto.codice,
        articoloNome: prodotto.nome,
        articoloGel: prodotto.isGel,
        lottoLavorazione: lottoL,
      },
    };
  }

  const primo = parseLottoAgrinsicilia(testo(payload.lotto1));
  if (!primo) {
    return { error: "Il primo lotto deve essere un lotto L- ufficiale." };
  }
  if (!parseLottoAgrinsicilia(testo(payload.lotto2))) {
    return { error: "Il secondo lotto deve essere un lotto L- ufficiale." };
  }
  const data = testo(payload.data) || oggiIso();
  const lottoL = await prossimoLottoProduzione({
    data,
    targa: primo.targaProdotto,
    fornitoreTarga: primo.targaFornitore,
    codiceMp: primo.ddt,
  });
  return {
    payload: {
      ...payload,
      lottoLavorazione: lottoL,
    },
  };
}

export async function caricaHaccpCampoAction(): Promise<
  | {
      success: true;
      catalogo: HaccpCampoCatalogo[];
      sop01: HaccpCampoSop01Catalogo;
      lottiUfficiali: HaccpCampoLottiUfficiali;
      confezionamenti: HaccpCampoConfezionamento[];
      prodotti: HaccpCampoProdotti;
      clienti: HaccpCampoClienti;
      registrazioni: HaccpCampoRegistrazione[];
      operatore: string;
    }
  | { success: false; error: string }
> {
  try {
    const { auth } = await requireHaccpCampoAccess();
    const supabase = await createClient();
    const [catalogoRes, sop01, lottiUfficiali, confezionamenti, prodotti, clienti, registrazioni] =
      await Promise.all([
        supabase
          .from("haccp_ponte_catalogo")
          .select("id, tipo, codice, nome, dettaglio, payload, ordine")
          .is("deleted_at", null)
          .order("ordine", { ascending: true }),
        caricaCatalogoSop01(),
        caricaLottiUfficiali(),
        caricaConfezionamentiMp(),
        caricaProdottiPropri(),
        caricaClientiUfficiali(),
        listaRegistrazioniInterne(),
      ]);
    if (catalogoRes.error) return { success: false, error: catalogoRes.error.message };
    return {
      success: true,
      catalogo: (catalogoRes.data ?? []).map((row) =>
        mapCatalogo(row as Record<string, unknown>)
      ),
      sop01,
      lottiUfficiali,
      confezionamenti,
      prodotti,
      clienti,
      registrazioni,
      operatore: nomeOperatore(auth),
    };
  } catch (error) {
    console.error("[haccp-campo] carica", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Caricamento non riuscito.",
    };
  }
}

function costruisciRiga(
  tipo: HaccpCampoTipo,
  payload: Record<string, unknown>,
  esistenti: HaccpCampoRegistrazione[],
  operatore: string
): {
  codice: string;
  dataLavoro: string;
  lotto: string;
  lottoOrigine: string;
  esito: string;
  payload: Record<string, unknown>;
  note: string;
} {
  const dataLavoro = testo(payload.data) || oggiIso();
  const prog = progressivoGiorno(esistenti, tipo, dataLavoro);
  const registro = registroByTipo(tipo);
  const codice = `${registro?.prefisso ?? "HC"}-${dataLavoro.replace(/-/g, "")}-${String(prog).padStart(3, "0")}`;
  const nextPayload = { ...payload, operatore, data: dataLavoro };

  if (tipo === "ricevimento") {
    const lotto = testo(payload.lottoUfficiale);
    return {
      codice,
      dataLavoro,
      lotto,
      lottoOrigine: "",
      esito: testo(payload.esito) || "CONFORME",
      payload: { ...nextPayload, lottoMag: lotto },
      note: testo(payload.note),
    };
  }

  if (tipo === "lavaggio_taglio") {
    const origine = testo(payload.lottoMagOrigine);
    const pIn = numero(payload.pesoPrelevatoKg);
    const pOut = numero(payload.pesoTagliatoKg);
    return {
      codice,
      dataLavoro,
      lotto: origine,
      lottoOrigine: origine,
      esito: testo(payload.esito) || "CONFORME",
      payload: {
        ...nextPayload,
        scartoDespinaturaKg: Math.max(0, +(pIn - pOut).toFixed(1)),
      },
      note: testo(payload.motivoEsclusioneLavaggio),
    };
  }

  if (tipo === "produzione") {
    const origine = testo(payload.lottoMagOrigine);
    const collegati = Array.isArray(payload.lottiCollegati)
      ? (payload.lottiCollegati as unknown[]).map((item) => testo(item)).filter(Boolean)
      : [origine];
    const ricevimento = esistenti.find(
      (r) => r.tipo === "ricevimento" && collegati.includes(r.lotto)
    );
    const lotto = testo(payload.lottoLavorazione);
    const pIn = numero(payload.pesoIngressoKg);
    const pOut = numero(payload.pesoFinitoKg);
    return {
      codice,
      dataLavoro,
      lotto,
      lottoOrigine: origine,
      esito: testo(payload.esito) || "CONFORME",
      payload: {
        ...nextPayload,
        lottoProd: lotto,
        fornitoreId: ricevimento?.payload.fornitoreId ?? "",
        ddt: ricevimento?.payload.ddt ?? "",
        articoloNome:
          testo(payload.articoloNome) || testo(payload.articoloId),
        resaPerc: pIn > 0 ? ((pOut / pIn) * 100).toFixed(1) : "0.0",
      },
      note: testo(payload.conservantiNote),
    };
  }

  if (tipo === "unione_lotti") {
    const lotto = testo(payload.lottoLavorazione);
    return {
      codice,
      dataLavoro,
      lotto,
      lottoOrigine: `${testo(payload.lotto1)} + ${testo(payload.lotto2)}`,
      esito: "CONFORME",
      payload: {
        ...nextPayload,
        lottoUnito: lotto,
        pesoTotaleKg: +(numero(payload.kg1) + numero(payload.kg2)).toFixed(1),
      },
      note: "",
    };
  }

  if (tipo === "campionamento") {
    const kg = numero(payload.pesoLottoKg);
    const prelievi = prelieviCampionamento(kg);
    return {
      codice,
      dataLavoro,
      lotto: testo(payload.lottoProd),
      lottoOrigine: testo(payload.lottoProd),
      esito: "CONFORME",
      payload: {
        ...nextPayload,
        numPrelievi: prelievi.numPrelievi,
        grammiTotali: prelievi.grammiTotali,
      },
      note: testo(payload.notePrelievo),
    };
  }

  if (tipo === "referto") {
    const camp = esistenti.find((r) => r.id === testo(payload.campionamentoId));
    return {
      codice,
      dataLavoro,
      lotto: camp?.lotto ?? "",
      lottoOrigine: camp?.codice ?? "",
      esito: testo(payload.esitoPhEur),
      payload: {
        ...nextPayload,
        lottoProd: camp?.lotto ?? "",
        dataCampionamento: camp?.dataLavoro ?? "",
      },
      note: "",
    };
  }

  if (tipo === "termoigro") {
    return {
      codice,
      dataLavoro,
      lotto: testo(payload.lottoQuarantena),
      lottoOrigine: "",
      esito: testo(payload.statoLotto),
      payload: nextPayload,
      note: testo(payload.note),
    };
  }

  if (tipo === "sanificazione") {
    const locale = testo(payload.locale);
    return {
      codice,
      dataLavoro,
      lotto: locale,
      lottoOrigine: testo(payload.attrezzatura),
      esito: testo(payload.esito) || "CONFORME",
      payload: {
        ...nextPayload,
        areaLinea: locale,
      },
      note: "",
    };
  }

  if (tipo === "spedizione") {
    return {
      codice,
      dataLavoro,
      lotto: testo(payload.lottoProd),
      lottoOrigine: testo(payload.lottoProd),
      esito: testo(payload.coaAllegato) === "SI" ? "CONFORME" : "NON CONFORME",
      payload: nextPayload,
      note: "",
    };
  }

  if (tipo === "pnc") {
    return {
      codice,
      dataLavoro,
      lotto: testo(payload.lottoRiferimento),
      lottoOrigine: "",
      esito: testo(payload.statoPnc) || "APERTA",
      payload: nextPayload,
      note: testo(payload.descrizione),
    };
  }

  if (tipo === "scarto") {
    return {
      codice,
      dataLavoro,
      lotto: "",
      lottoOrigine: testo(payload.fornitoreId),
      esito: "REGISTRATO",
      payload: nextPayload,
      note: testo(payload.destinazione),
    };
  }

  if (tipo === "triturazione") {
    const setacci = testo(payload.controlloSetacciMagneti);
    return {
      codice,
      dataLavoro,
      lotto: testo(payload.lottoProd),
      lottoOrigine: testo(payload.lottoProd),
      esito: setacci.toLowerCase().includes("anomalia") ? "NON CONFORME" : "CONFORME",
      payload: nextPayload,
      note: "",
    };
  }

  const lotto =
    testo(payload.lottoProd) ||
    testo(payload.lottoMagOrigine) ||
    testo(payload.lottoRiferimento) ||
    testo(payload.lottoQuarantena);
  return {
    codice,
    dataLavoro,
    lotto,
    lottoOrigine: testo(payload.lottoMagOrigine),
    esito: testo(payload.esito) || "CONFORME",
    payload: nextPayload,
    note: testo(payload.note),
  };
}

function validaRegole(
  tipo: HaccpCampoTipo,
  payload: Record<string, unknown>,
  esistenti: HaccpCampoRegistrazione[]
): string | null {
  if (tipo === "ricevimento" && !testo(payload.lottoUfficiale)) {
    return "Seleziona un lotto ufficiale di materia prima.";
  }
  if (tipo === "lavaggio_taglio") {
    const lotto = testo(payload.lottoMagOrigine);
    const collegati = Array.isArray(payload.lottiCollegati)
      ? (payload.lottiCollegati as unknown[]).map((item) => testo(item)).filter(Boolean)
      : [lotto];
    const giac = giacenzaMagazzino(esistenti, collegati);
    if (numero(payload.pesoPrelevatoKg) > giac.residuoKg) {
      return `Peso superiore alla giacenza residua (${giac.residuoKg} kg).`;
    }
    if (payload.lavaggioEscluso === true && !testo(payload.motivoEsclusioneLavaggio)) {
      return "Per escludere il lavaggio serve il riferimento della richiesta scritta del cliente.";
    }
  }
  if (tipo === "produzione") {
    const lotto = testo(payload.lottoMagOrigine);
    if (!testo(payload.lottoLavorazione).startsWith("L-")) {
      return "Lotto L- non disponibile.";
    }
    const collegati = Array.isArray(payload.lottiCollegati)
      ? (payload.lottiCollegati as unknown[]).map((item) => testo(item)).filter(Boolean)
      : [lotto];
    const semi = semilavoratoDisponibile(esistenti, collegati);
    if (!semi.hasLavaggio) {
      return "Registra prima il lavaggio/taglio di questo lotto ufficiale.";
    }
    if (numero(payload.pesoIngressoKg) > semi.residuoKg) {
      return `Semilavorato superiore al disponibile (${semi.residuoKg} kg).`;
    }
  }
  if (tipo === "triturazione") {
    const lotto = testo(payload.lottoProd);
    if (!lotto.startsWith("L-")) {
      return "Seleziona un lotto L- di produzione.";
    }
    const prod = esistenti.find((r) => r.tipo === "produzione" && r.lotto === lotto);
    if (!prod) return "Lotto di produzione non trovato.";
    const gia = esistenti
      .filter((r) => r.tipo === "triturazione" && r.lotto === lotto)
      .reduce((acc, r) => acc + numero(r.payload.pesoIngressoKg), 0);
    const disponibile = numero(prod.payload.pesoFinitoKg) - gia;
    if (numero(payload.pesoIngressoKg) > disponibile + 0.05) {
      return `Peso superiore al finito disponibile (${disponibile.toFixed(1)} kg).`;
    }
  }
  if (tipo === "unione_lotti") {
    if (testo(payload.lotto1) === testo(payload.lotto2)) {
      return "Seleziona due lotti diversi.";
    }
    if (!testo(payload.lottoLavorazione).startsWith("L-")) {
      return "Lotto L- unito non disponibile.";
    }
  }
  if (tipo === "campionamento") {
    const lotto = testo(payload.lottoProd);
    if (!isLottoLavorazione(lotto) || !lottoLavorazioneEsiste(esistenti, lotto)) {
      return "Seleziona un lotto L- già prodotto o unito.";
    }
    const peso = numero(payload.pesoLottoKg) || pesoLottoLavorazione(esistenti, lotto);
    if (peso <= 0) {
      return "Indica il peso del lotto L- da campionare.";
    }
  }
  if (tipo === "termoigro") {
    const lotto = testo(payload.lottoQuarantena);
    if (lotto && (!isLottoLavorazione(lotto) || !lottoLavorazioneEsiste(esistenti, lotto))) {
      return "Il lotto in verifica deve essere un lotto L- già prodotto o unito.";
    }
  }
  if (tipo === "spedizione") {
    const lotto = testo(payload.lottoProd);
    if (!isLottoLavorazione(lotto) || !lottoTrituratoEsiste(esistenti, lotto)) {
      return "Seleziona un lotto L- già triturato.";
    }
    if (!uuidSchema.safeParse(testo(payload.clienteId)).success) {
      return "Seleziona un cliente ufficiale.";
    }
    const residuo = residuoSpedibile(esistenti, lotto);
    if (numero(payload.kgSpediti) > residuo + 0.05) {
      return `Kg superiori al residuo spedibile (${residuo} kg).`;
    }
  }
  if (tipo === "referto") {
    const camp = esistenti.find((r) => r.id === testo(payload.campionamentoId));
    if (!camp) return "Campionamento non trovato.";
    if (!isLottoLavorazione(camp.lotto)) {
      return "Il campionamento deve riferirsi a un lotto L-.";
    }
    if (testo(payload.data) < camp.dataLavoro) {
      return "La data del referto non può precedere il campionamento.";
    }
  }
  return null;
}

async function validaCatalogoPonte(
  tipo: HaccpCampoTipo,
  payload: Record<string, unknown>
): Promise<string | null> {
  const catalogo = await listaCatalogoInterno();
  if (tipo === "lavaggio_taglio" && !trovaVoceCatalogo(catalogo, "attrezzatura", testo(payload.attrezzatura))) {
    return "Seleziona un’attrezzatura del catalogo ponte.";
  }
  if (
    tipo === "produzione" &&
    !trovaVoceCatalogo(catalogo, "attrezzatura", testo(payload.attrezzaturaEssiccazione))
  ) {
    return "Seleziona un essiccatoio o reattore del catalogo ponte.";
  }
  if (tipo === "sanificazione") {
    if (!trovaVoceCatalogo(catalogo, "locale", testo(payload.locale))) {
      return "Seleziona un locale del catalogo ponte.";
    }
    if (!trovaVoceCatalogo(catalogo, "attrezzatura", testo(payload.attrezzatura))) {
      return "Seleziona un’attrezzatura del catalogo ponte.";
    }
    if (!trovaVoceCatalogo(catalogo, "agente", testo(payload.metodo))) {
      return "Seleziona un agente del catalogo ponte.";
    }
  }
  if (tipo === "termoigro") {
    const locale = testo(payload.locale);
    const ammessi = localiPerRegistro(catalogo, "termoigro");
    if (!ammessi.some((voce) => voce.nome === locale)) {
      return "Seleziona un locale di stoccaggio del catalogo ponte.";
    }
  }
  return null;
}

async function validaPncLotto(
  tipo: HaccpCampoTipo,
  payload: Record<string, unknown>,
  esistenti: HaccpCampoRegistrazione[]
): Promise<string | null> {
  if (tipo !== "pnc") return null;
  const lotto = testo(payload.lottoRiferimento);
  const ufficiali = await caricaLottiUfficiali();
  const codici = ufficiali.lotti.flatMap((voce) =>
    [voce.codice, voce.codiceMp].filter(Boolean)
  );
  if (!lottoPncAmmesso(lotto, esistenti, codici)) {
    return "Seleziona un lotto L- già prodotto o un lotto ufficiale di materia prima.";
  }
  return null;
}

const creaLottoSchema = z.object({
  fornitoreId: z.string().uuid(),
  materiaPrimaId: z.string().uuid(),
  ddt: z.string().trim().min(1).max(200),
  ddtData: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  quantita: z.number().positive().max(1000000),
  confezionamentoId: z.string().uuid(),
  bins: z.number().int().positive().max(500),
  arrivato: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(2000).optional(),
  quantitaTipo: z.enum(["reale", "stimato"]),
});

export async function creaLottoHaccpCampoAction(input: {
  fornitoreId: string;
  materiaPrimaId: string;
  ddt: string;
  ddtData?: string | null;
  quantita: number;
  confezionamentoId: string;
  bins: number;
  arrivato: string;
  note?: string;
  quantitaTipo: "reale" | "stimato";
}): Promise<
  | {
      success: true;
      lottoCodice: string;
      foglioCodice: string;
      fornitoreId: string;
      materiaPrimaId: string;
      ddt: string;
      quantita: number;
      bins: number;
    }
  | { success: false; error: string }
> {
  try {
    const parsed = creaLottoSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "Dati lotto non validi." };
    }
    const { auth } = await requireHaccpCampoAccess();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("haccp_campo_crea_lotto_ingresso_mp", {
      p_fornitore: parsed.data.fornitoreId,
      p_materia: parsed.data.materiaPrimaId,
      p_ddt: parsed.data.ddt,
      p_quantita: parsed.data.quantita,
      p_confezionamento: parsed.data.confezionamentoId,
      p_bins: parsed.data.bins,
      p_arrivato: parsed.data.arrivato,
      p_ddt_data: parsed.data.ddtData ?? null,
      p_note: parsed.data.note ?? "",
      p_test: HACCP_CAMPO_MODALITA_TEST,
      p_quantita_tipo: parsed.data.quantitaTipo,
    });
    if (error) return { success: false, error: error.message };
    const corpo = (data ?? {}) as { lotto_codice?: string; codice?: string; id?: string };
    const lottoCodice = testo(corpo.lotto_codice);
    const foglioCodice = testo(corpo.codice);
    if (!lottoCodice) return { success: false, error: "Lotto non creato." };

    await scriviAuditPonte({
      entityType: "produzione_fogli_ingresso_mp",
      entityId: testo(corpo.id),
      action: "create",
      actorId: auth.userId,
      summary: `HACCP Campo ha creato il lotto ${lottoCodice}${
        haccpCampoUfficiale() ? "" : " [TEST]"
      }`,
      payload: {
        lottoCodice,
        foglioCodice,
        fornitoreId: parsed.data.fornitoreId,
        materiaPrimaId: parsed.data.materiaPrimaId,
        quantitaTipo: parsed.data.quantitaTipo,
        ufficiale: haccpCampoUfficiale(),
      },
    });

    return {
      success: true,
      lottoCodice,
      foglioCodice,
      fornitoreId: parsed.data.fornitoreId,
      materiaPrimaId: parsed.data.materiaPrimaId,
      ddt: parsed.data.ddt,
      quantita: parsed.data.quantita,
      bins: parsed.data.bins,
    };
  } catch (error) {
    console.error("[haccp-campo] crea lotto", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Creazione lotto non riuscita.",
    };
  }
}

export async function anteprimaLottoProduzioneHaccpCampoAction(input: {
  data: string;
  targa: string;
  fornitoreTarga: string;
  codiceMp: string;
}): Promise<{ success: true; lottoCodice: string } | { success: false; error: string }> {
  try {
    const parsed = z
      .object({
        data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        targa: z.string().trim().min(1).max(40),
        fornitoreTarga: z.string().trim().min(1).max(20),
        codiceMp: z.string().trim().min(11).max(11),
      })
      .safeParse(input);
    if (!parsed.success) return { success: false, error: "Dati anteprima L- non validi." };
    await requireHaccpCampoAccess();
    const lottoCodice = await prossimoLottoProduzione(parsed.data);
    return { success: true, lottoCodice };
  } catch (error) {
    console.error("[haccp-campo] anteprima lotto L-", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Anteprima lotto L- non riuscita.",
    };
  }
}

export async function anteprimaLottoHaccpCampoAction(
  arrivato: string
): Promise<{ success: true; lottoCodice: string } | { success: false; error: string }> {
  try {
    const parsed = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(arrivato);
    if (!parsed.success) return { success: false, error: "Data di arrivo non valida." };
    await requireHaccpCampoAccess();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("haccp_campo_anteprima_lotto_ingresso_mp", {
      p_arrivato: parsed.data,
    });
    if (error) return { success: false, error: error.message };
    const corpo = (data ?? {}) as { lotto_codice?: string };
    const lottoCodice = testo(corpo.lotto_codice);
    if (!lottoCodice) return { success: false, error: "Anteprima lotto non disponibile." };
    return { success: true, lottoCodice };
  } catch (error) {
    console.error("[haccp-campo] anteprima lotto", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Anteprima lotto non riuscita.",
    };
  }
}

export async function salvaHaccpCampoAction(input: {
  tipo: string;
  payload: Record<string, unknown>;
  ncNote?: string;
}): Promise<
  | { success: true; registrazione: HaccpCampoRegistrazione; avviso?: string }
  | { success: false; error: string }
> {
  try {
    const parsed = salvaSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Dati non validi." };
    }
    if (!isHaccpCampoTipo(parsed.data.tipo)) {
      return { success: false, error: "Registro sconosciuto." };
    }
    const tipo = parsed.data.tipo;
    const registro = registroByTipo(tipo);
    if (!registro) return { success: false, error: "Registro sconosciuto." };

    for (const campo of registro.campi) {
      if (!campo.required) continue;
      const value = parsed.data.payload[campo.key];
      if (campo.kind === "checkbox") continue;
      if (value === undefined || value === null || String(value).trim() === "") {
        return { success: false, error: `Campo obbligatorio: ${campo.label}.` };
      }
    }

    const { auth } = await requireHaccpCampoAccess();
    const arricchito = await arricchisciPayloadSop01(tipo, parsed.data.payload);
    if ("error" in arricchito) return { success: false, error: arricchito.error };
    const esistenti = await listaRegistrazioniInterne();
    const lavorazione = await arricchisciPayloadLavorazione(
      tipo,
      arricchito.payload,
      esistenti
    );
    if ("error" in lavorazione) return { success: false, error: lavorazione.error };
    const spedizione = await arricchisciPayloadSpedizione(tipo, lavorazione.payload);
    if ("error" in spedizione) return { success: false, error: spedizione.error };
    const payload = spedizione.payload;
    const regola = validaRegole(tipo, payload, esistenti);
    if (regola) return { success: false, error: regola };
    const catalogoErrore = await validaCatalogoPonte(tipo, payload);
    if (catalogoErrore) return { success: false, error: catalogoErrore };
    const pncErrore = await validaPncLotto(tipo, payload, esistenti);
    if (pncErrore) return { success: false, error: pncErrore };

    const allarmi = valutaCcp(tipo, payload);
    const ncNote = (parsed.data.ncNote ?? "").trim();
    if (allarmi.length > 0 && !ncNote) {
      return {
        success: false,
        error: `${allarmi.join(" · ")}. Inserisci la nota di non conformità.`,
      };
    }

    const operatore = nomeOperatore(auth);
    const riga = costruisciRiga(tipo, payload, esistenti, operatore);
    const quando = adessoRoma();
    riga.payload = {
      ...riga.payload,
      ora: quando.ora,
      salvatoAt: quando.salvatoAt,
    };
    if (allarmi.length > 0) {
      riga.esito = "NON CONFORME";
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("haccp_ponte_registrazioni")
      .insert({
        tipo,
        codice: riga.codice,
        data_lavoro: riga.dataLavoro,
        lotto: riga.lotto,
        lotto_origine: riga.lottoOrigine,
        esito: riga.esito,
        stato: "approvato",
        versione: 1,
        ufficiale: haccpCampoUfficiale(),
        payload: riga.payload,
        note: riga.note,
        nc_note: ncNote || allarmi.join(" · "),
        nc_esito: allarmi.length > 0 || riga.esito === "NON CONFORME" ? "aperta" : "",
        created_by: auth.userId,
        updated_by: auth.userId,
      })
      .select(
        "id, tipo, codice, data_lavoro, lotto, lotto_origine, esito, stato, versione, ufficiale, payload, note, nc_note, nc_esito, created_at, created_by"
      )
      .single();

    if (error || !data) {
      return { success: false, error: error?.message ?? "Salvataggio non riuscito." };
    }

    const registrazione = mapRegistrazione(data as Record<string, unknown>);
    await scriviAuditPonte({
      entityType: "haccp_ponte_registrazioni",
      entityId: registrazione.id,
      action: "create",
      actorId: auth.userId,
      summary: `Registrato ${registro.titolo} ${registrazione.codice} del ${registrazione.dataLavoro}${
        haccpCampoUfficiale() ? "" : " [TEST]"
      }`,
      payload: {
        tipo,
        lotto: registrazione.lotto,
        esito: registrazione.esito,
        ufficiale: haccpCampoUfficiale(),
        fornitoreUuid: payload.fornitoreUuid ?? null,
        fornitoreId: payload.fornitoreId ?? null,
        materiaPrimaId: payload.materiaPrimaId ?? null,
        codMp: payload.codMp ?? null,
        lottoUfficiale: payload.lottoUfficiale ?? null,
        lottoUfficialeId: payload.lottoUfficialeId ?? null,
        lottoUfficialeTipo: payload.lottoUfficialeTipo ?? null,
        dataArrivo: payload.dataArrivo ?? null,
        ora: riga.payload.ora ?? null,
        salvatoAt: riga.payload.salvatoAt ?? null,
      },
    });

    if (registrazione.esito === "NON CONFORME" && tipo !== "pnc") {
      await supabase.from("haccp_ponte_registrazioni").insert({
        tipo: "pnc",
        codice: `PNC-${riga.dataLavoro.replace(/-/g, "")}-${String(progressivoGiorno(esistenti, "pnc", riga.dataLavoro)).padStart(3, "0")}`,
        data_lavoro: riga.dataLavoro,
        lotto: registrazione.lotto,
        lotto_origine: registrazione.codice,
        esito: "APERTA",
        stato: "approvato",
        versione: 1,
        ufficiale: haccpCampoUfficiale(),
        payload: {
          data: riga.dataLavoro,
          ora: quando.ora,
          salvatoAt: quando.salvatoAt,
          lottoRiferimento: registrazione.lotto,
          tipoNc: allarmi[0] || `Non conformità ${registro.titolo}`,
          descrizione: ncNote || allarmi.join(" · ") || registrazione.esito,
          azioneCorrettiva: "Lotto da segregare e verificare.",
          statoPnc: "APERTA",
          operatore,
        },
        note: ncNote,
        nc_note: ncNote || allarmi.join(" · "),
        nc_esito: "aperta",
        created_by: auth.userId,
        updated_by: auth.userId,
      });
    }

    return {
      success: true,
      registrazione,
      avviso: allarmi.length > 0 ? allarmi.join(" · ") : undefined,
    };
  } catch (error) {
    console.error("[haccp-campo] salva", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Salvataggio non riuscito.",
    };
  }
}

export async function chiudiHaccpCampoAction(
  id: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const parsed = z.string().uuid().safeParse(id);
    if (!parsed.success) return { success: false, error: "Registrazione non valida." };
    const { auth } = await requireHaccpCampoAccess();
    const supabase = await createClient();
    const { error } = await supabase
      .from("haccp_ponte_registrazioni")
      .update({
        stato: "chiuso",
        updated_by: auth.userId,
      })
      .eq("id", parsed.data)
      .is("deleted_at", null);
    if (error) return { success: false, error: error.message };
    await scriviAuditPonte({
      entityType: "haccp_ponte_registrazioni",
      entityId: parsed.data,
      action: "status_change",
      actorId: auth.userId,
      summary: "Registrazione HACCP Campo chiusa",
      payload: { stato: "chiuso" },
    });
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Chiusura non riuscita.",
    };
  }
}

export async function archiviaHaccpCampoAction(
  id: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const parsed = z.string().uuid().safeParse(id);
    if (!parsed.success) return { success: false, error: "Registrazione non valida." };
    const { auth } = await requireHaccpCampoAccess();
    const supabase = await createClient();
    const { error } = await supabase
      .from("haccp_ponte_registrazioni")
      .update({
        deleted_at: new Date().toISOString(),
        deleted_by: auth.userId,
        updated_by: auth.userId,
      })
      .eq("id", parsed.data)
      .is("deleted_at", null);
    if (error) return { success: false, error: error.message };
    await scriviAuditPonte({
      entityType: "haccp_ponte_registrazioni",
      entityId: parsed.data,
      action: "soft_delete",
      actorId: auth.userId,
      summary: "Registrazione HACCP Campo archiviata (soft delete)",
    });
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Archiviazione non riuscita.",
    };
  }
}

async function svuotaFilePonteTest(): Promise<number> {
  const service = createServiceClient();
  const cartelle = ["ricevimenti", "produzione", "report", "allegati"] as const;
  let rimossi = 0;
  for (const cartella of cartelle) {
    const { data, error } = await service.storage.from("haccp-ponte").list(cartella, {
      limit: 1000,
    });
    if (error) {
      console.error("[haccp-campo] lista file test", error.message);
      continue;
    }
    const paths = (data ?? [])
      .filter((item) => item.name)
      .map((item) => `${cartella}/${item.name}`);
    if (paths.length === 0) continue;
    const { error: removeError } = await service.storage.from("haccp-ponte").remove(paths);
    if (removeError) {
      console.error("[haccp-campo] rimozione file test", removeError.message);
      continue;
    }
    rimossi += paths.length;
  }
  return rimossi;
}

export async function azzeraHaccpCampoTestAction(
  conferma: string
): Promise<
  | { success: true; registrazioni: number; allegati: number; file: number }
  | { success: false; error: string }
> {
  try {
    if (!HACCP_CAMPO_MODALITA_TEST) {
      return { success: false, error: "L'azzeramento è disponibile solo in modalità test." };
    }
    if (conferma.trim() !== "AZZERA TEST") {
      return { success: false, error: "Conferma non valida. Scrivi AZZERA TEST." };
    }

    const { auth } = await requireHaccpCampoAccess();
    if (!isUnrestrictedSuperadmin(auth)) {
      return { success: false, error: "Solo il Super Admin può azzerare i dati di test." };
    }

    const supabase = await createClient();
    const now = new Date().toISOString();

    const { data: registrazioni, error: listaRegError } = await supabase
      .from("haccp_ponte_registrazioni")
      .select("id")
      .is("deleted_at", null);
    if (listaRegError) return { success: false, error: listaRegError.message };

    const { data: allegati, error: listaAllError } = await supabase
      .from("haccp_ponte_allegati")
      .select("id")
      .is("deleted_at", null);
    if (listaAllError) return { success: false, error: listaAllError.message };

    const { error: allError } = await supabase
      .from("haccp_ponte_allegati")
      .update({
        deleted_at: now,
        deleted_by: auth.userId,
        updated_by: auth.userId,
      })
      .is("deleted_at", null);
    if (allError) return { success: false, error: allError.message };

    const { error: regError } = await supabase
      .from("haccp_ponte_registrazioni")
      .update({
        deleted_at: now,
        deleted_by: auth.userId,
        updated_by: auth.userId,
      })
      .is("deleted_at", null);
    if (regError) return { success: false, error: regError.message };

    const { error: trasfError } = await supabase
      .from("haccp_ponte_trasferimenti")
      .update({
        deleted_at: now,
        deleted_by: auth.userId,
        updated_by: auth.userId,
      })
      .is("deleted_at", null);
    if (trasfError) return { success: false, error: trasfError.message };

    const file = await svuotaFilePonteTest();
    const nReg = registrazioni?.length ?? 0;
    const nAll = allegati?.length ?? 0;

    await scriviAuditPonte({
      entityType: "haccp_ponte_registrazioni",
      entityId: auth.userId,
      action: "soft_delete",
      actorId: auth.userId,
      summary: "Azzeramento dati di test HACCP Campo",
      payload: {
        registrazioni: nReg,
        allegati: nAll,
        file,
        catalogo_conservato: true,
      },
    });

    return { success: true, registrazioni: nReg, allegati: nAll, file };
  } catch (error) {
    console.error("[haccp-campo] azzera test", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Azzeramento non riuscito.",
    };
  }
}
