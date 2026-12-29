import { segmentoLotto } from "@/lib/haccp-campo/sop01";
import type { HaccpCampoRegistrazione } from "@/lib/haccp-campo/tipi";
import { parseLottoAgrinsicilia } from "@/lib/magazzino/lotto-agrinsicilia";

export function oggiIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dataIt(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export function dataSlash(iso: string): string {
  const giorno = iso.slice(0, 10);
  const [y, m, d] = giorno.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function oraRoma(now = new Date()): string {
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

export function adessoRoma(now = new Date()): {
  data: string;
  ora: string;
  salvatoAt: string;
} {
  const data = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return {
    data,
    ora: oraRoma(now),
    salvatoAt: now.toISOString(),
  };
}

export function oraDaIso(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return oraRoma(parsed);
}

export function etichettaQuandoRegistrazione(input: {
  dataLavoro: string;
  createdAt: string;
  payload: Record<string, unknown>;
}): string {
  const data = dataSlash(input.dataLavoro);
  const oraPayload = String(input.payload.ora ?? "").trim();
  const ora = oraPayload || oraDaIso(input.createdAt);
  return ora ? `${data} · ${ora}` : data;
}

function ddtSlug(ddt: string): string {
  return ddt.trim().replace(/[^\w./-]+/g, "").replace(/\//g, ".") || "ND";
}

export function generaLottoMagazzino(input: {
  data: string;
  fornitoreId: string;
  codMp: string;
  ddt: string;
  progressivo: number;
}): string {
  return `MAG-${dataIt(input.data)}/${segmentoLotto(input.fornitoreId)}/${segmentoLotto(input.codMp)}/D.${ddtSlug(input.ddt)}-${input.progressivo}`;
}

export function generaLottoProduzione(input: {
  data: string;
  articoloId: string;
  fornitoreId: string;
  ddt: string;
  progressivo: number;
}): string {
  return `LOT-${dataIt(input.data)}/${segmentoLotto(input.articoloId)}/${segmentoLotto(input.fornitoreId)}/D.${ddtSlug(input.ddt)}-${input.progressivo}`;
}

export function generaLottoUnito(data: string, articolo: string, progressivo: number): string {
  return `LOT-UNITO-${dataIt(data)}/${articolo}-${progressivo}`;
}

export function progressivoGiorno(
  rows: HaccpCampoRegistrazione[],
  tipo: HaccpCampoRegistrazione["tipo"],
  data: string
): number {
  return rows.filter((r) => r.tipo === tipo && r.dataLavoro === data).length + 1;
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function lottoIn(codice: string, lotti: string | string[]): boolean {
  const elenco = Array.isArray(lotti) ? lotti : [lotti];
  return elenco.includes(codice);
}

export function giacenzaMagazzino(
  rows: HaccpCampoRegistrazione[],
  lottoMag: string | string[],
  ingressoKgUfficiale?: number
): { ingressoKg: number; usatoKg: number; residuoKg: number } {
  const daRicevimento = rows
    .filter((r) => r.tipo === "ricevimento" && lottoIn(r.lotto, lottoMag))
    .reduce((acc, r) => acc + num(r.payload.pesoNetto), 0);
  const ingressoKg =
    ingressoKgUfficiale != null && Number.isFinite(ingressoKgUfficiale) && ingressoKgUfficiale > 0
      ? ingressoKgUfficiale
      : daRicevimento;
  const usatoKg = rows
    .filter((r) => r.tipo === "lavaggio_taglio" && lottoIn(r.lottoOrigine, lottoMag))
    .reduce((acc, r) => acc + num(r.payload.pesoPrelevatoKg), 0);
  return { ingressoKg, usatoKg, residuoKg: Math.max(0, +(ingressoKg - usatoKg).toFixed(1)) };
}

export function semilavoratoDisponibile(
  rows: HaccpCampoRegistrazione[],
  lottoMag: string | string[]
): { tagliatoKg: number; usatoKg: number; residuoKg: number; hasLavaggio: boolean } {
  const lavaggi = rows.filter(
    (r) => r.tipo === "lavaggio_taglio" && lottoIn(r.lottoOrigine, lottoMag)
  );
  const tagliatoKg = lavaggi.reduce((acc, r) => acc + num(r.payload.pesoTagliatoKg), 0);
  const usatoKg = rows
    .filter((r) => r.tipo === "produzione" && lottoIn(r.lottoOrigine, lottoMag))
    .reduce((acc, r) => acc + num(r.payload.pesoIngressoKg), 0);
  return {
    tagliatoKg,
    usatoKg,
    residuoKg: Math.max(0, +(tagliatoKg - usatoKg).toFixed(1)),
    hasLavaggio: lavaggi.length > 0,
  };
}

export function isLottoLavorazione(codice: string): boolean {
  return Boolean(parseLottoAgrinsicilia(codice));
}

export function lottoTrituratoEsiste(
  rows: HaccpCampoRegistrazione[],
  lotto: string
): boolean {
  const codice = lotto.trim();
  if (!isLottoLavorazione(codice)) return false;
  return rows.some((r) => r.tipo === "triturazione" && r.lotto === codice);
}

export function lottoPncAmmesso(
  lotto: string,
  esistenti: HaccpCampoRegistrazione[],
  lottiUfficiali: string[]
): boolean {
  const codice = lotto.trim();
  if (!codice) return false;
  if (codice.startsWith("MAG-") || codice.startsWith("LOT-")) return false;
  if (isLottoLavorazione(codice) && lottoLavorazioneEsiste(esistenti, codice)) return true;
  return lottiUfficiali.includes(codice);
}

export function lottoLavorazioneEsiste(
  rows: HaccpCampoRegistrazione[],
  lotto: string
): boolean {
  const codice = lotto.trim();
  if (!isLottoLavorazione(codice)) return false;
  return rows.some(
    (r) => (r.tipo === "produzione" || r.tipo === "unione_lotti") && r.lotto === codice
  );
}

export function pesoLottoLavorazione(
  rows: HaccpCampoRegistrazione[],
  lotto: string
): number {
  const codice = lotto.trim();
  const unione = rows.find((r) => r.tipo === "unione_lotti" && r.lotto === codice);
  if (unione) return num(unione.payload.pesoTotaleKg);
  const macinato = rows
    .filter((r) => r.tipo === "triturazione" && r.lotto === codice)
    .reduce((acc, r) => acc + num(r.payload.pesoMacinatoKg), 0);
  if (macinato > 0) return +macinato.toFixed(1);
  const produzione = rows.find((r) => r.tipo === "produzione" && r.lotto === codice);
  return produzione ? num(produzione.payload.pesoFinitoKg) : 0;
}

export function prelieviCampionamento(kg: number): {
  numPrelievi: number;
  grammiTotali: number;
} {
  const numPrelievi = Math.max(1, Math.ceil(Math.max(0, kg) / 50));
  return { numPrelievi, grammiTotali: numPrelievi * 100 };
}

export function residuoSpedibile(
  rows: HaccpCampoRegistrazione[],
  lottoProd: string
): number {
  const prodotto = rows
    .filter((r) => r.tipo === "triturazione" && r.lotto === lottoProd)
    .reduce((acc, r) => acc + num(r.payload.pesoMacinatoKg), 0);
  const spedito = rows
    .filter((r) => r.tipo === "spedizione" && (r.lotto === lottoProd || r.lotto.includes(lottoProd)))
    .reduce((acc, r) => acc + num(r.payload.kgSpediti), 0);
  const unito = rows
    .filter((r) => r.tipo === "unione_lotti" && (r.payload.lotto1 === lottoProd || r.payload.lotto2 === lottoProd))
    .reduce((acc, r) => {
      if (r.payload.lotto1 === lottoProd) return acc + num(r.payload.kg1);
      return acc + num(r.payload.kg2);
    }, 0);
  return Math.max(0, +(prodotto - spedito - unito).toFixed(1));
}

export function valutaCcp(tipo: HaccpCampoRegistrazione["tipo"], payload: Record<string, unknown>): string[] {
  const allarmi: string[] = [];
  if (tipo === "lavaggio_taglio" && payload.lavaggioEscluso !== true) {
    if (num(payload.ccp1HoclPpm) > 50) allarmi.push("CCP1: HOCl oltre 50 ppm");
    if (num(payload.ccp1OrpMv) <= 750) allarmi.push("CCP1: ORP non superiore a +750 mV");
    const ph = num(payload.ccp1Ph);
    if (ph < 5.5 || ph > 6.5) allarmi.push("CCP1: pH fuori 5,5-6,5");
    if (num(payload.tempoContattoMin) < 3) allarmi.push("CCP1: contatto inferiore a 3 minuti");
  }
  if (tipo === "produzione") {
    if (payload.articoloGel === true || payload.articoloId === "A2G") {
      if (num(payload.ccp3Ph) >= 4.2) allarmi.push("CCP3: pH gel non inferiore a 4,2");
    } else {
      if (num(payload.ccp2Aw) >= 0.6) allarmi.push("CCP2: aW ≥ 0,60");
      if (num(payload.ccp2UrPerc) >= 12) allarmi.push("CCP2: UR ≥ 12%");
    }
    if (num(payload.tempEssiccazione) >= 55) allarmi.push("Essiccazione: temperatura ≥ 55°C");
  }
  return allarmi;
}
