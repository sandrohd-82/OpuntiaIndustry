export const HACCP_CAMPO_TIPI = [
  "ricevimento",
  "lavaggio_taglio",
  "produzione",
  "triturazione",
  "unione_lotti",
  "campionamento",
  "referto",
  "sanificazione",
  "termoigro",
  "spedizione",
  "pnc",
  "scarto",
  "infestanti",
] as const;

export type HaccpCampoTipo = (typeof HACCP_CAMPO_TIPI)[number];

export type HaccpCampoStato = "bozza" | "approvato" | "chiuso";

export type HaccpCampoCatalogoTipo =
  | "fornitore"
  | "articolo"
  | "attrezzatura"
  | "agente"
  | "cliente"
  | "operatore"
  | "locale";

export type HaccpCampoCatalogo = {
  id: string;
  tipo: HaccpCampoCatalogoTipo;
  codice: string;
  nome: string;
  dettaglio: string;
  payload: Record<string, unknown>;
  ordine: number;
};

export type HaccpCampoRegistrazione = {
  id: string;
  tipo: HaccpCampoTipo;
  codice: string;
  dataLavoro: string;
  lotto: string;
  lottoOrigine: string;
  esito: string;
  stato: HaccpCampoStato;
  versione: number;
  ufficiale: boolean;
  payload: Record<string, unknown>;
  note: string;
  ncNote: string;
  ncEsito: string;
  createdAt: string;
  createdBy: string | null;
};

export type HaccpCampoCampo = {
  key: string;
  label: string;
  kind:
    | "date"
    | "time"
    | "text"
    | "number"
    | "textarea"
    | "select"
    | "checkbox";
  required?: boolean;
  step?: string;
  options?: { value: string; label: string }[];
  catalogo?: HaccpCampoCatalogoTipo;
  catalogoValue?: "codice" | "nome";
  anagrafica?: "fornitore_mp" | "materia_prima" | "cliente";
  fromLotti?: "ufficiale" | "magazzino" | "produzione" | "triturato" | "campionamento" | "pnc";
  hint?: string;
};

export type HaccpCampoRegistroDef = {
  tipo: HaccpCampoTipo;
  titolo: string;
  sottotitolo: string;
  sop: string;
  prefisso: string;
  campi: HaccpCampoCampo[];
};

export const HACCP_CAMPO_REGISTRI: HaccpCampoRegistroDef[] = [
  {
    tipo: "ricevimento",
    titolo: "Ricevimento e stoccaggio fresco",
    sottotitolo: "Lotto ufficiale, DDT, bins, peso, temperatura area ventilata",
    sop: "SOP-01",
    prefisso: "RIC",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lottoUfficiale", label: "Lotto ufficiale", kind: "select", required: true, fromLotti: "ufficiale" },
      { key: "fornitoreId", label: "Fornitore", kind: "select", required: true, anagrafica: "fornitore_mp" },
      { key: "codMp", label: "Materia prima", kind: "select", required: true, anagrafica: "materia_prima" },
      { key: "ddt", label: "N. DDT", kind: "text", required: true },
      { key: "numeroBins", label: "Numero bins", kind: "number", required: true, step: "1" },
      { key: "pesoNetto", label: "Peso netto (kg)", kind: "number", required: true, step: "0.1" },
      { key: "tempAreaVentilata", label: "Temp. area ventilata (°C)", kind: "number", required: true, step: "0.1" },
      { key: "fifoOre", label: "FIFO (ore)", kind: "select", required: true, options: [
        { value: "48", label: "48 ore" },
        { value: "72", label: "72 ore" },
      ] },
      { key: "esito", label: "Esito", kind: "select", required: true, options: [
        { value: "CONFORME", label: "Conforme" },
        { value: "NON CONFORME", label: "Non conforme" },
      ] },
      { key: "note", label: "Note", kind: "textarea" },
    ],
  },
  {
    tipo: "lavaggio_taglio",
    titolo: "Lavaggio, taglio e despinatura",
    sottotitolo: "CCP1 HOCl, ORP, pH, tempo di contatto",
    sop: "SOP-02 / SOP-03",
    prefisso: "LTG",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lottoMagOrigine", label: "Lotto ufficiale", kind: "select", required: true, fromLotti: "magazzino" },
      { key: "pesoPrelevatoKg", label: "Peso prelevato (kg)", kind: "number", required: true, step: "0.1" },
      { key: "pesoTagliatoKg", label: "Peso tagliato (kg)", kind: "number", required: true, step: "0.1" },
      { key: "attrezzatura", label: "Attrezzatura", kind: "select", required: true, catalogo: "attrezzatura", catalogoValue: "nome" },
      { key: "lavaggioEscluso", label: "Lavaggio escluso su richiesta scritta cliente", kind: "checkbox" },
      { key: "motivoEsclusioneLavaggio", label: "Riferimento richiesta scritta", kind: "text" },
      { key: "ccp1HoclPpm", label: "HOCl / cloro (ppm)", kind: "number", step: "0.5" },
      { key: "ccp1OrpMv", label: "ORP (mV)", kind: "number", step: "1" },
      { key: "ccp1Ph", label: "pH", kind: "number", step: "0.1" },
      { key: "tempoContattoMin", label: "Tempo contatto (min)", kind: "number", step: "1" },
      { key: "esito", label: "Esito", kind: "select", required: true, options: [
        { value: "CONFORME", label: "Conforme" },
        { value: "NON CONFORME", label: "Non conforme" },
      ] },
    ],
  },
  {
    tipo: "produzione",
    titolo: "Essiccazione e gel",
    sottotitolo: "CCP2 aW/UR oppure CCP3 pH gel",
    sop: "SOP-05 / SOP-06",
    prefisso: "LAV",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lottoMagOrigine", label: "Lotto ufficiale", kind: "select", required: true, fromLotti: "magazzino" },
      { key: "articoloId", label: "Articolo ufficiale", kind: "select", required: true },
      { key: "pesoIngressoKg", label: "Semilavorato avviato (kg)", kind: "number", required: true, step: "0.1" },
      { key: "pesoFinitoKg", label: "Prodotto finito (kg)", kind: "number", required: true, step: "0.1" },
      { key: "dataInizioEssiccazione", label: "Inizio essiccazione", kind: "date", required: true },
      { key: "oraInizioEssiccazione", label: "Ora inizio", kind: "time", required: true },
      { key: "dataFineEssiccazione", label: "Fine essiccazione", kind: "date", required: true },
      { key: "oraFineEssiccazione", label: "Ora fine", kind: "time", required: true },
      { key: "attrezzaturaEssiccazione", label: "Essiccatoio / reattore", kind: "select", required: true, catalogo: "attrezzatura", catalogoValue: "nome" },
      { key: "tempEssiccazione", label: "Temperatura (°C)", kind: "number", step: "0.5" },
      { key: "ccp2Aw", label: "aW (CCP2)", kind: "number", step: "0.01" },
      { key: "ccp2UrPerc", label: "UR % (CCP2)", kind: "number", step: "0.1" },
      { key: "ccp3Ph", label: "pH gel (CCP3)", kind: "number", step: "0.01" },
      { key: "ccp3Brix", label: "Brix gel", kind: "number", step: "0.1" },
      { key: "conservantiNote", label: "Conservanti / note gel", kind: "text" },
      { key: "esito", label: "Esito", kind: "select", required: true, options: [
        { value: "CONFORME", label: "Conforme" },
        { value: "NON CONFORME", label: "Non conforme" },
      ] },
    ],
  },
  {
    tipo: "triturazione",
    titolo: "Triturazione e molitura",
    sottotitolo: "Granulometria, setacci e magneti",
    sop: "SOP-07",
    prefisso: "TRT",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lottoProd", label: "Lotto L-", kind: "select", required: true, fromLotti: "produzione" },
      { key: "pesoIngressoKg", label: "Peso ingresso (kg)", kind: "number", required: true, step: "0.1" },
      { key: "pesoMacinatoKg", label: "Peso macinato (kg)", kind: "number", required: true, step: "0.1" },
      { key: "granulometria", label: "Granulometria", kind: "text", required: true },
      { key: "controlloSetacciMagneti", label: "Setacci e magneti", kind: "select", required: true, options: [
        { value: "Conformi", label: "Conformi" },
        { value: "Anomalia", label: "Anomalia" },
      ] },
    ],
  },
  {
    tipo: "unione_lotti",
    titolo: "Unione lotti",
    sottotitolo: "Due lotti post-triturazione",
    sop: "SOP-14",
    prefisso: "UNL",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lotto1", label: "Primo lotto L-", kind: "select", required: true, fromLotti: "triturato" },
      { key: "kg1", label: "Kg primo lotto", kind: "number", required: true, step: "0.1" },
      { key: "lotto2", label: "Secondo lotto L-", kind: "select", required: true, fromLotti: "triturato" },
      { key: "kg2", label: "Kg secondo lotto", kind: "number", required: true, step: "0.1" },
    ],
  },
  {
    tipo: "campionamento",
    titolo: "Campionamento",
    sottotitolo: "100 g ogni 50 kg",
    sop: "SOP-08",
    prefisso: "CMP",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lottoProd", label: "Lotto L-", kind: "select", required: true, fromLotti: "produzione" },
      { key: "pesoLottoKg", label: "Peso lotto (kg)", kind: "number", required: true, step: "0.1" },
      { key: "notePrelievo", label: "Note prelievo", kind: "textarea" },
    ],
  },
  {
    tipo: "referto",
    titolo: "Referto analitico",
    sottotitolo: "Ph. Eur. 5.1.8 Tab. C",
    sop: "SOP-08",
    prefisso: "REF",
    campi: [
      { key: "data", label: "Data referto", kind: "date", required: true },
      { key: "campionamentoId", label: "Campionamento", kind: "select", required: true, fromLotti: "campionamento" },
      { key: "numeroRapporto", label: "N. rapporto", kind: "text", required: true },
      { key: "laboratorio", label: "Laboratorio", kind: "text", required: true },
      { key: "tamc", label: "TAMC", kind: "text", required: true },
      { key: "tymc", label: "TYMC", kind: "text", required: true },
      { key: "enterobatteri", label: "Enterobatteri", kind: "text", required: true },
      { key: "ecoli", label: "E. coli", kind: "text", required: true },
      { key: "salmonella", label: "Salmonella", kind: "text", required: true },
      { key: "esitoPhEur", label: "Esito Ph. Eur.", kind: "select", required: true, options: [
        { value: "CONFORME Ph. Eur. 5.1.8 Tab. C", label: "Conforme" },
        { value: "NON CONFORME", label: "Non conforme" },
      ] },
    ],
  },
  {
    tipo: "sanificazione",
    titolo: "Sanificazioni",
    sottotitolo: "Aree, attrezzature, HOCl",
    sop: "SOP-10 / SOP-11",
    prefisso: "SAN",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "locale", label: "Locale", kind: "select", required: true, catalogo: "locale", catalogoValue: "nome" },
      { key: "attrezzatura", label: "Attrezzatura", kind: "select", required: true, catalogo: "attrezzatura", catalogoValue: "nome" },
      { key: "metodo", label: "Agente / metodo", kind: "select", required: true, catalogo: "agente", catalogoValue: "nome" },
      { key: "concentrazionePpm", label: "Concentrazione (ppm)", kind: "number", step: "1" },
      { key: "orpMv", label: "ORP (mV)", kind: "number", step: "1" },
      { key: "ph", label: "pH", kind: "number", step: "0.1" },
      { key: "esito", label: "Esito", kind: "select", required: true, options: [
        { value: "CONFORME", label: "Conforme" },
        { value: "NON CONFORME", label: "Non conforme" },
      ] },
    ],
  },
  {
    tipo: "termoigro",
    titolo: "Termo-igrometria e quarantena",
    sottotitolo: "Locali senza celle frigorifere",
    sop: "SOP-13 / SOP-14",
    prefisso: "TI",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "locale", label: "Locale", kind: "select", required: true, catalogo: "locale", catalogoValue: "nome" },
      { key: "tempC", label: "Temperatura (°C)", kind: "number", required: true, step: "0.1" },
      { key: "urPerc", label: "Umidità relativa (%)", kind: "number", required: true, step: "1" },
      { key: "lottoQuarantena", label: "Lotto L- in verifica", kind: "select", fromLotti: "produzione" },
      { key: "statoLotto", label: "Stato lotto", kind: "select", required: true, options: [
        { value: "SVINCOLATO", label: "Svincolato" },
        { value: "IN QUARANTENA", label: "In quarantena" },
        { value: "BLOCCATO PNC", label: "Bloccato PNC" },
      ] },
      { key: "note", label: "Note", kind: "textarea" },
    ],
  },
  {
    tipo: "spedizione",
    titolo: "Carico e spedizioni",
    sottotitolo: "CCP5, DDT uscita, sigillo, CoA",
    sop: "SOP-15",
    prefisso: "SPD",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lottoProd", label: "Lotto L-", kind: "select", required: true, fromLotti: "triturato" },
      { key: "kgSpediti", label: "Kg spediti", kind: "number", required: true, step: "0.1" },
      { key: "totPallet", label: "Pallet", kind: "number", required: true, step: "1" },
      { key: "clienteB2B", label: "Cliente", kind: "select", required: true, anagrafica: "cliente" },
      { key: "ddtUscita", label: "DDT uscita", kind: "text", required: true },
      { key: "targaMezzo", label: "Targa mezzo", kind: "text", required: true },
      { key: "sigilloNumero", label: "N. sigillo", kind: "text", required: true },
      { key: "coaAllegato", label: "CoA allegato", kind: "select", required: true, options: [
        { value: "SI", label: "Sì" },
        { value: "NO", label: "No" },
      ] },
    ],
  },
  {
    tipo: "pnc",
    titolo: "Non conformità",
    sottotitolo: "Azione correttiva ed esito",
    sop: "ISO 9001 / PNC",
    prefisso: "PNC",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "lottoRiferimento", label: "Lotto", kind: "select", required: true, fromLotti: "pnc" },
      { key: "tipoNc", label: "Tipo", kind: "text", required: true },
      { key: "descrizione", label: "Descrizione", kind: "textarea", required: true },
      { key: "azioneCorrettiva", label: "Azione correttiva", kind: "textarea", required: true },
      { key: "statoPnc", label: "Stato PNC", kind: "select", required: true, options: [
        { value: "APERTA", label: "Aperta" },
        { value: "CHIUSA", label: "Chiusa" },
      ] },
    ],
  },
  {
    tipo: "scarto",
    titolo: "Scarti vegetali",
    sottotitolo: "Peso e destinazione",
    sop: "SOP-02",
    prefisso: "SCR",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "fornitoreId", label: "Fornitore / origine", kind: "select", anagrafica: "fornitore_mp" },
      { key: "tipologia", label: "Tipologia", kind: "text", required: true },
      { key: "pesoKg", label: "Peso (kg)", kind: "number", required: true, step: "0.1" },
      { key: "destinazione", label: "Destinazione", kind: "text", required: true },
    ],
  },
  {
    tipo: "infestanti",
    titolo: "Monitoraggio infestanti",
    sottotitolo: "Esche esterne e lampade UV",
    sop: "Pest control",
    prefisso: "INF",
    campi: [
      { key: "data", label: "Data", kind: "date", required: true },
      { key: "postazione", label: "Postazione", kind: "text", required: true },
      { key: "rilevazione", label: "Rilevazione", kind: "textarea", required: true },
      { key: "esito", label: "Esito", kind: "select", required: true, options: [
        { value: "CONFORME", label: "Conforme" },
        { value: "NON CONFORME", label: "Non conforme" },
      ] },
    ],
  },
];

export const HACCP_CAMPO_SOP = [
  { code: "SOP-01", title: "Qualifica Fornitori & Ricevimento Materie Prime", target: "Cladodi integri, FIFO 48-72h, area ventilata 10-18°C" },
  { code: "SOP-02", title: "Despinatura Meccanica & Cernita Manuale", target: "Rimozione glochidi e parti necrotiche" },
  { code: "SOP-03", title: "Lavaggio e Sanificazione Cladodi — CCP1", target: "HOCl ≤ 50 ppm, ORP > +750 mV, pH 5,5-6,5, contatto ≥ 3 min" },
  { code: "SOP-04", title: "Taglio, Estrazione Parenchima & Spremitura Gel", target: "Lame sanificate a ogni cambio lotto" },
  { code: "SOP-05", title: "Essiccazione & Verifica aW / UR — CCP2", target: "aW < 0,60 • UR < 12%" },
  { code: "SOP-06", title: "Stabilizzazione OpuntiaGel — CCP3", target: "pH < 4,2" },
  { code: "SOP-07", title: "Triturazione, Molitura & Setacciatura", target: "Granulometria conforme, assenza frammenti metallici" },
  { code: "SOP-08", title: "Campionamento & Controllo Ph. Eur.", target: "100 g ogni 50 kg" },
  { code: "SOP-09", title: "Confezionamento Primario & Secondario B2B", target: "Imballi integri, etichetta lotto" },
  { code: "SOP-10", title: "Sanificazione Impianti con HOCl 200/300 ppm", target: "Superfici 200 ppm, scarichi 300 ppm" },
  { code: "SOP-11", title: "Pulizia a Secco Zona Secca", target: "Divieto acqua nella zona polveri" },
  { code: "SOP-12", title: "Accesso Cisterna 15.000 L", target: "Permesso lavoro e doppio operatore" },
  { code: "SOP-13", title: "Monitoraggio Termo-Igrometrico", target: "Fresco 10-18°C • Secco T < 25°C, UR < 60%" },
  { code: "SOP-14", title: "Rintracciabilità & Quarantena", target: "Lotto ufficiale MP → L- → DDT uscita" },
  { code: "SOP-15", title: "Carico & Spedizioni B2B — CCP5", target: "Imballi, mezzo, sigillo, CoA" },
] as const;

/** Registri di lavoro: SOP-01 è sul Foglio Ingresso MP. Lo storico RIC resta leggibile. */
export const HACCP_CAMPO_REGISTRI_OPERATIVI = HACCP_CAMPO_REGISTRI.filter(
  (registro) => registro.tipo !== "ricevimento"
);

export function registroByTipo(tipo: string): HaccpCampoRegistroDef | null {
  return HACCP_CAMPO_REGISTRI.find((r) => r.tipo === tipo) ?? null;
}

export function isHaccpCampoTipo(value: string): value is HaccpCampoTipo {
  return (HACCP_CAMPO_TIPI as readonly string[]).includes(value);
}
