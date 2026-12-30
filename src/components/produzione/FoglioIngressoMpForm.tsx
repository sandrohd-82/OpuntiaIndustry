"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSegnaDatiPagina } from "@/components/diagnostica/SegnaContenuto";
import { usePathname, useRouter } from "next/navigation";
import { FaPlus, FaTrash } from "react-icons/fa6";
import {
  aggiornaLottoEFogliIngressoMpAction,
  anteprimaMezzoIngressoAction,
  attachCaricoFotoFoglioAction,
  attachDdtFoglioAction,
  attachFoglioNcFotoAction,
  chiudiFoglioIngressoMpAction,
  createMezzoIngressoAction,
  generaLottoIngressoMpAction,
  getFoglioIngressoMpAction,
  peekIngressoMpLetteraAction,
  listConfezionamentiMpAction,
  listFornitoriIngressoAction,
  listMateriePrimeIngressoAction,
  listMezziIngressoAction,
  listOperatoriIngressoAction,
  provaFoglioIngressoMpAction,
  rimuoviFoglioNcFotoAction,
  saveFoglioIngressoMpAction,
  signedIngressoMpUrlAction,
} from "@/app/actions/produzione-ingresso-mp";
import { AutistaIngressoScrematura } from "@/components/produzione/AutistaIngressoScrematura";
import { IngressoMpFotoPicker } from "@/components/produzione/IngressoMpFotoPicker";
import {
  FornitoreIngressoScrematura,
  type FornitoreIngressoOpt,
} from "@/components/produzione/FornitoreIngressoScrematura";
import { IngressoMpLottoEtichettaBox } from "@/components/produzione/IngressoMpLottoEtichettaBox";
import { BusySpinner, PageLoading } from "@/components/ui/BusyIndicator";
import { SelectMenu } from "@/components/ui/SelectMenu";
import {
  FOGLIO_INGRESSO_TEST_KEY,
  confezioniPronteDaRigheForm,
  foglioDdtInAttesa,
  improntaConfezioniIngresso,
  labelOrigineIngresso,
  labelStatoFoglioIngresso,
  type ConfezionamentoMp,
  type FoglioIngressoMp,
  type FoglioIngressoNcFoto,
  type MezzoIngresso,
  type QuantitaTipoIngresso,
} from "@/lib/produzione/fogli-ingresso-mp";
import {
  buildAnteprimaUnita,
  quantitaContenitoriRiga,
  type IngressoMpUnita,
} from "@/lib/produzione/ingresso-mp-unita";
import { foglioIngressoBase } from "@/lib/produzione/foglio-ingresso-percorsi";
import {
  foglioFirmaCampiMancanti,
  type FoglioFirmaCampo,
  VALUTAZIONI_FORNITURA,
  type ValutazioneFornitura,
} from "@/lib/produzione/foglio-ingresso-sop01";
type Props = {
  foglioId?: string;
  firmatarioNome?: string;
};

const VALUTAZIONE_LABEL: Record<ValutazioneFornitura, string> = {
  regolare: "Regolare",
  con_non_conformita: "Con non conformità",
  non_accettabile: "Non accettabile",
};

function nowLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isoToLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return nowLocal();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function FoglioIngressoMpForm({ foglioId, firmatarioNome = "" }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const basePath = foglioIngressoBase(pathname);
  const [loading, setLoading] = useState(Boolean(foglioId));
  const [busy, setBusy] = useState(false);
  const [salvandoParziale, setSalvandoParziale] = useState(false);
  const [firmando, setFirmando] = useState(false);
  const [portaEsitoInAlto, setPortaEsitoInAlto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avviso, setAvviso] = useState<string | null>(null);
  const esitoRef = useRef<HTMLDivElement>(null);
  const [item, setItem] = useState<FoglioIngressoMp | null>(null);

  const [catalogReady, setCatalogReady] = useState(false);
  useSegnaDatiPagina(catalogReady && !loading);
  const [fornitori, setFornitori] = useState<FornitoreIngressoOpt[]>([]);
  const [materie, setMaterie] = useState<Array<{ id: string; label: string; isBio: boolean }>>([]);
  const [catalogo, setCatalogo] = useState<ConfezionamentoMp[]>([]);
  const [mezzi, setMezzi] = useState<MezzoIngresso[]>([]);
  const [operatori, setOperatori] = useState<Array<{ id: string; nome: string; cognome: string }>>([]);

  const [fornitoreId, setFornitoreId] = useState("");
  const [mezzoAziendaId, setMezzoAziendaId] = useState("");
  const [materiaPrimaId, setMateriaPrimaId] = useState("");
  const [isBio, setIsBio] = useState(false);
  const [quantita, setQuantita] = useState("");
  const [quantitaTipo, setQuantitaTipo] = useState<QuantitaTipoIngresso>("stimato");
  const [ddtProduttore, setDdtProduttore] = useState("");
  const [ddtData, setDdtData] = useState("");
  const [ddtFilePath, setDdtFilePath] = useState<string | null>(null);
  const [ddtFileName, setDdtFileName] = useState<string | null>(null);
  const [ddtPreview, setDdtPreview] = useState<string | null>(null);
  const [caricoDestroPath, setCaricoDestroPath] = useState<string | null>(null);
  const [caricoDestroName, setCaricoDestroName] = useState<string | null>(null);
  const [caricoDestroPreview, setCaricoDestroPreview] = useState<string | null>(
    null
  );
  const [caricoSinistroPath, setCaricoSinistroPath] = useState<string | null>(
    null
  );
  const [caricoSinistroName, setCaricoSinistroName] = useState<string | null>(
    null
  );
  const [caricoSinistroPreview, setCaricoSinistroPreview] = useState<
    string | null
  >(null);
  const [fotoNc, setFotoNc] = useState<FoglioIngressoNcFoto[]>([]);
  const [ncPickerKey, setNcPickerKey] = useState(0);
  const [ncFotoAperto, setNcFotoAperto] = useState(false);
  const [arrivatoAt, setArrivatoAt] = useState(nowLocal());
  const [mezzoId, setMezzoId] = useState("");
  const [autistaId, setAutistaId] = useState("");
  const [scaricoMezzo, setScaricoMezzo] = useState("muletto");
  const [operatoreId, setOperatoreId] = useState("");
  const [note, setNote] = useState("");
  const [tempArea, setTempArea] = useState("");
  const [esitoRicevimento, setEsitoRicevimento] = useState("");
  const [campiRossi, setCampiRossi] = useState<FoglioFirmaCampo[]>([]);
  const [generaAperto, setGeneraAperto] = useState(!foglioId);
  const [righe, setRighe] = useState<
    Array<{ confezionamentoId: string; quantitaConfezioni: string }>
  >([{ confezionamentoId: "", quantitaConfezioni: "" }]);

  const [nuovoMezzo, setNuovoMezzo] = useState(false);
  const [mezzoTarga, setMezzoTarga] = useState("");
  const [uploadOwner] = useState(() => crypto.randomUUID());
  const [testMode, setTestMode] = useState(false);
  const [testNotice, setTestNotice] = useState<string | null>(null);
  const [testLotto, setTestLotto] = useState<string | null>(null);
  const [testLettera, setTestLettera] = useState<string | null>(null);
  const [testUnita, setTestUnita] = useState<IngressoMpUnita[]>([]);
  const [peekLettera, setPeekLettera] = useState("A");
  const [peekPrimoNumero, setPeekPrimoNumero] = useState(1);
  const [fornitoriLocali, setFornitoriLocali] = useState<Set<string>>(
    () => new Set()
  );
  const [mezziLocali, setMezziLocali] = useState<Set<string>>(() => new Set());
  const [autistiLocali, setAutistiLocali] = useState<Set<string>>(
    () => new Set()
  );
  const syncLottoSeq = useRef(0);
  const improntaLottoSincronizzata = useRef("");
  const syncInCorsoRef = useRef<Promise<void> | null>(null);

  const fornitore = fornitori.find((f) => f.id === fornitoreId);
  const mezzoAzienda = fornitori.find((f) => f.id === mezzoAziendaId);
  const firmato = Boolean(item?.firmatoAt) || item?.documentoStato === "chiuso";
  const locked = firmato;
  const ddtInAttesa = item
    ? foglioDdtInAttesa({
        documentoStato: item.documentoStato,
        firmatoAt: item.firmatoAt,
        ddtProduttore: item.ddtProduttore,
        ddtFilePath: item.ddtFilePath,
      })
    : false;
  const ddtLocked = locked && !ddtInAttesa;
  const lottoGiaCreato = Boolean(item?.lottoCodice);
  const identitaLocked = locked || lottoGiaCreato;
  const campoRosso = (campo: FoglioFirmaCampo) => campiRossi.includes(campo);
  const classeCampo = (campo: FoglioFirmaCampo, base: string) =>
    campoRosso(campo)
      ? `${base} border-red-600 ring-2 ring-red-600`
      : base;
  const classeBlocco = (campo: FoglioFirmaCampo) =>
    campoRosso(campo)
      ? "scroll-mt-20 rounded-xl ring-2 ring-red-600"
      : "scroll-mt-20";

  function addFornitoreLocale(item: FornitoreIngressoOpt) {
    setFornitori((cur) =>
      cur.some((f) => f.id === item.id) ? cur : [...cur, item]
    );
    if (testMode) {
      setFornitoriLocali((cur) => new Set(cur).add(item.id));
    }
  }

  useEffect(() => {
    try {
      setTestMode(sessionStorage.getItem(FOGLIO_INGRESSO_TEST_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  function toggleTestMode() {
    const next = !testMode;
    setTestMode(next);
    try {
      if (next) sessionStorage.setItem(FOGLIO_INGRESSO_TEST_KEY, "1");
      else sessionStorage.removeItem(FOGLIO_INGRESSO_TEST_KEY);
    } catch {
      /* ignore */
    }
    if (next) return;
    setTestNotice(null);
    setTestLotto(null);
    setTestLettera(null);
    setTestUnita([]);
    if (ddtFilePath?.startsWith("test://")) {
      setDdtFilePath(null);
      setDdtFileName(null);
      if (ddtPreview?.startsWith("blob:")) URL.revokeObjectURL(ddtPreview);
      setDdtPreview(null);
    }
    if (caricoDestroPath?.startsWith("test://")) {
      setCaricoDestroPath(null);
      setCaricoDestroName(null);
      if (caricoDestroPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(caricoDestroPreview);
      }
      setCaricoDestroPreview(null);
    }
    if (caricoSinistroPath?.startsWith("test://")) {
      setCaricoSinistroPath(null);
      setCaricoSinistroName(null);
      if (caricoSinistroPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(caricoSinistroPreview);
      }
      setCaricoSinistroPreview(null);
    }
    setFornitori((cur) => cur.filter((f) => !fornitoriLocali.has(f.id)));
    setMezzi((cur) => cur.filter((m) => !mezziLocali.has(m.id)));
    if (fornitoreId && fornitoriLocali.has(fornitoreId)) {
      setFornitoreId("");
      setAutistaId("");
    }
    if (mezzoAziendaId && fornitoriLocali.has(mezzoAziendaId)) {
      setMezzoAziendaId("");
    }
    if (mezzoId && mezziLocali.has(mezzoId)) setMezzoId("");
    if (autistaId && autistiLocali.has(autistaId)) setAutistaId("");
    setFornitoriLocali(new Set());
    setMezziLocali(new Set());
    setAutistiLocali(new Set());
  }

  useEffect(() => {
    void Promise.all([
      listFornitoriIngressoAction(),
      listMateriePrimeIngressoAction(),
      listConfezionamentiMpAction(),
      listMezziIngressoAction(),
      listOperatoriIngressoAction(),
    ]).then(([f, m, c, z, p]) => {
      if (f.success) setFornitori(f.items);
      if (m.success) setMaterie(m.items);
      if (c.success) setCatalogo(c.items);
      if (z.success) setMezzi(z.items);
      if (p.success) setOperatori(p.items);
    }).finally(() => setCatalogReady(true));
    void peekIngressoMpLetteraAction().then((res) => {
      if (res.success) {
        setPeekLettera(res.lettera);
        setPeekPrimoNumero(res.prossimoNumero);
      }
    });
  }, []);

  useEffect(() => {
    if (!foglioId) return;
    setLoading(true);
    void getFoglioIngressoMpAction(foglioId).then((res) => {
      setLoading(false);
      if (!res.success) {
        setError(res.error);
        return;
      }
      applyItem(res.item);
    });
  }, [foglioId]);

  function applyItem(next: FoglioIngressoMp) {
    setItem(next);
    setFornitoreId(next.fornitoreId ?? "");
    setMateriaPrimaId(next.materiaPrimaId ?? "");
    setIsBio(next.isBio);
    setQuantita(String(next.quantita));
    setQuantitaTipo(next.quantitaTipo);
    setDdtProduttore(next.ddtProduttore);
    setDdtData(next.ddtData ?? "");
    setDdtFilePath(next.ddtFilePath);
    setDdtFileName(next.ddtFileName);
    setArrivatoAt(isoToLocal(next.arrivatoAt));
    setMezzoId(next.mezzoId ?? "");
    setAutistaId(next.autistaContattoId ?? "");
    setScaricoMezzo(next.scaricoMezzo || "muletto");
    setOperatoreId(next.operatoreMulettoId ?? "");
    setNote(next.note);
    setTempArea(
      next.tempAreaVentilataC == null ? "" : String(next.tempAreaVentilataC)
    );
    setEsitoRicevimento(next.esitoRicevimento ?? "");
    setGeneraAperto(!next.lottoCodice && next.documentoStato !== "chiuso");
    setRighe(
      next.confezioni.length
        ? next.confezioni.map((r) => ({
            confezionamentoId: r.confezionamentoId,
            quantitaConfezioni: String(r.quantitaConfezioni),
          }))
        : [{ confezionamentoId: "", quantitaConfezioni: "" }]
    );
    improntaLottoSincronizzata.current = `${isoToLocal(next.arrivatoAt)}|${improntaConfezioniIngresso(
      next.confezioni.map((r) => ({
        confezionamentoId: r.confezionamentoId,
        quantitaConfezioni: r.quantitaConfezioni,
      }))
    )}`;
    setCaricoDestroPath(next.caricoLatoDestroPath);
    setCaricoDestroName(next.caricoLatoDestroName);
    setCaricoSinistroPath(next.caricoLatoSinistroPath);
    setCaricoSinistroName(next.caricoLatoSinistroName);
    if (next.ddtFilePath) {
      void signedIngressoMpUrlAction(next.ddtFilePath).then((u) => {
        if (u.success) setDdtPreview(u.url);
      });
    }
    if (next.caricoLatoDestroPath) {
      void signedIngressoMpUrlAction(next.caricoLatoDestroPath).then((u) => {
        if (u.success) setCaricoDestroPreview(u.url);
      });
    } else {
      setCaricoDestroPreview(null);
    }
    if (next.caricoLatoSinistroPath) {
      void signedIngressoMpUrlAction(next.caricoLatoSinistroPath).then((u) => {
        if (u.success) setCaricoSinistroPreview(u.url);
      });
    } else {
      setCaricoSinistroPreview(null);
    }
    const foto = next.fotoNc ?? [];
    setFotoNc(foto);
    for (const f of foto) {
      if (!f.path || f.path.startsWith("test://")) continue;
      void signedIngressoMpUrlAction(f.path).then((u) => {
        if (!u.success) return;
        setFotoNc((cur) =>
          cur.map((x) => (x.id === f.id ? { ...x, previewUrl: u.url } : x))
        );
      });
    }
  }

  const lottoMostrato = testLotto || item?.lottoCodice || null;
  const confezioniPronte = confezioniPronteDaRigheForm(righe);
  const improntaLive = confezioniPronte
    ? `${arrivatoAt}|${improntaConfezioniIngresso(confezioniPronte)}`
    : "";
  const fogliDaAggiornare = Boolean(
    lottoMostrato &&
      improntaLive &&
      improntaLive !== improntaLottoSincronizzata.current
  );
  const unitaAnteprima = useMemo(
    () =>
      buildAnteprimaUnita({
        foglioId: item?.id,
        lettera: item?.gruppoLettera || testLettera || peekLettera,
        primoNumero: peekPrimoNumero,
        righe: righe.map((r) => ({
          confezionamentoId: r.confezionamentoId,
          tipoNome:
            catalogo.find((c) => c.id === r.confezionamentoId)?.nome ??
            "Contenitore",
          quantitaConfezioni:
            quantitaContenitoriRiga(r.quantitaConfezioni) ||
            (r.confezionamentoId ? 1 : 0),
        })),
      }),
    [
      item?.id,
      item?.gruppoLettera,
      testLettera,
      peekLettera,
      peekPrimoNumero,
      righe,
      catalogo,
    ]
  );
  const unitaFogli = fogliDaAggiornare
    ? unitaAnteprima
    : item?.unita && item.unita.length > 0
      ? item.unita
      : testUnita.length > 0
        ? testUnita
        : unitaAnteprima;
  const letteraFogli =
    item?.gruppoLettera ||
    testLettera ||
    unitaFogli[0]?.gruppoLettera ||
    peekLettera;
  const fogliEmesse =
    !fogliDaAggiornare &&
    Boolean(
      (item?.unita && item.unita.length > 0) ||
        (testMode && testUnita.length > 0 && testLotto)
    );
  const arrivoPdf = (() => {
    const d = new Date(arrivatoAt);
    return Number.isNaN(d.getTime())
      ? item?.arrivatoAt ?? new Date().toISOString()
      : d.toISOString();
  })();

  const payload = useMemo(
    () => ({
      id: item?.id,
      fornitoreId,
      materiaPrimaId,
      isBio,
      quantita: Number(quantita.replace(",", ".")),
      quantitaUnita: "kg",
      quantitaTipo,
      ddtProduttore,
      ddtData: ddtData || null,
      ddtFilePath,
      ddtFileName,
      caricoLatoDestroPath: caricoDestroPath,
      caricoLatoDestroName: caricoDestroName,
      caricoLatoSinistroPath: caricoSinistroPath,
      caricoLatoSinistroName: caricoSinistroName,
      arrivatoAt,
      mezzoId: mezzoId || null,
      autistaContattoId: autistaId || null,
      scaricoMezzo,
      operatoreMulettoId: operatoreId || null,
      note,
      tempAreaVentilataC: tempArea.trim() ? Number(tempArea.replace(",", ".")) : null,
      esitoRicevimento: VALUTAZIONI_FORNITURA.includes(
        esitoRicevimento as ValutazioneFornitura
      )
        ? esitoRicevimento
        : null,
      ncNote:
        esitoRicevimento && esitoRicevimento !== "regolare" ? note : "",
      confezioni: righe
        .filter((r) => r.confezionamentoId)
        .map((r) => {
          const n = Number(String(r.quantitaConfezioni).replace(",", ".").trim());
          return {
            confezionamentoId: r.confezionamentoId,
            quantitaConfezioni: Number.isFinite(n) && n > 0 ? Math.trunc(n) : 1,
          };
        }),
    }),
    [
      item?.id,
      fornitoreId,
      materiaPrimaId,
      isBio,
      quantita,
      quantitaTipo,
      ddtProduttore,
      ddtData,
      ddtFilePath,
      ddtFileName,
      caricoDestroPath,
      caricoDestroName,
      caricoSinistroPath,
      caricoSinistroName,
      arrivatoAt,
      mezzoId,
      autistaId,
      scaricoMezzo,
      operatoreId,
      note,
      tempArea,
      esitoRicevimento,
      note,
      righe,
    ]
  );

  function provaInput(extra: { generaLotto?: boolean; chiudi?: boolean }) {
    const locale = fornitore && fornitoriLocali.has(fornitore.id);
    return {
      foglio: payload,
      ...extra,
      fornitoreLocale: locale
        ? { isBio: fornitore.isBio, label: fornitore.label }
        : undefined,
    };
  }

  function segnaLottoSincronizzato(
    arrivo: string,
    confezioni: Array<{ confezionamentoId: string; quantitaConfezioni: number }>
  ) {
    improntaLottoSincronizzata.current = `${arrivo}|${improntaConfezioniIngresso(
      confezioni
    )}`;
  }

  async function sincronizzaLottoEFogli() {
    if (locked || !lottoMostrato) return;
    const pronte = confezioniPronteDaRigheForm(righe);
    if (!pronte) return;
    const impronta = `${arrivatoAt}|${improntaConfezioniIngresso(pronte)}`;
    if (impronta === improntaLottoSincronizzata.current) return;
    const seq = ++syncLottoSeq.current;
    const lavoro = (async () => {
      setError(null);
      if (testMode) {
        const res = await provaFoglioIngressoMpAction(
          provaInput({ generaLotto: true })
        );
        if (seq !== syncLottoSeq.current) return;
        if (!res.success) {
          setError(res.error);
          return;
        }
        setTestLotto(res.lottoCodice);
        setTestLettera(res.lettera);
        setTestUnita(res.unita);
        segnaLottoSincronizzato(arrivatoAt, pronte);
        setTestNotice(
          `${res.messaggio} Lotto e fogli PDF aggiornati in anteprima, senza salvataggio.`
        );
        return;
      }
      if (!item?.id) return;
      const res = await aggiornaLottoEFogliIngressoMpAction({
        foglioId: item.id,
        arrivatoAt,
        confezioni: pronte,
      });
      if (seq !== syncLottoSeq.current) return;
      if (!res.success) {
        setError(res.error);
        if (item) {
          setArrivatoAt(isoToLocal(item.arrivatoAt));
          setRighe(
            item.confezioni.length
              ? item.confezioni.map((r) => ({
                  confezionamentoId: r.confezionamentoId,
                  quantitaConfezioni: String(r.quantitaConfezioni),
                }))
              : [{ confezionamentoId: "", quantitaConfezioni: "" }]
          );
          segnaLottoSincronizzato(
            isoToLocal(item.arrivatoAt),
            item.confezioni.map((r) => ({
              confezionamentoId: r.confezionamentoId,
              quantitaConfezioni: r.quantitaConfezioni,
            }))
          );
        }
        return;
      }
      setItem(res.item);
      setArrivatoAt(isoToLocal(res.item.arrivatoAt));
      segnaLottoSincronizzato(
        isoToLocal(res.item.arrivatoAt),
        res.item.confezioni.map((r) => ({
          confezionamentoId: r.confezionamentoId,
          quantitaConfezioni: r.quantitaConfezioni,
        }))
      );
      void peekIngressoMpLetteraAction().then((peek) => {
        if (peek.success) {
          setPeekLettera(peek.lettera);
          setPeekPrimoNumero(peek.prossimoNumero);
        }
      });
      if (
        res.item.lottoCodice &&
        item.lottoCodice &&
        res.item.lottoCodice !== item.lottoCodice
      ) {
        setAvviso(
          `Lotto aggiornato a ${res.item.lottoCodice}. I fogli PDF sono stati ricalcolati.`
        );
      } else {
        setAvviso("Fogli PDF aggiornati.");
      }
    })();
    syncInCorsoRef.current = lavoro;
    try {
      await lavoro;
    } finally {
      if (syncInCorsoRef.current === lavoro) syncInCorsoRef.current = null;
    }
  }

  function scorriEsitoInAlto() {
    window.requestAnimationFrame(() => {
      esitoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  useEffect(() => {
    if (!portaEsitoInAlto) return;
    scorriEsitoInAlto();
    setPortaEsitoInAlto(false);
  }, [portaEsitoInAlto, avviso, error, testNotice]);

  async function salva(): Promise<FoglioIngressoMp | null> {
    setBusy(true);
    setError(null);
    setTestNotice(null);
    if (testMode) {
      const res = await provaFoglioIngressoMpAction(provaInput({}));
      setBusy(false);
      if (!res.success) {
        setError(res.error);
        return null;
      }
      setTestNotice(`${res.messaggio} Salvataggio non eseguito.`);
      return null;
    }
    const res = await saveFoglioIngressoMpAction(payload);
    if (!res.success) {
      setBusy(false);
      setError(res.error);
      return null;
    }
    const pendenti = fotoNc.filter(
      (f) => f.id.startsWith("test-") && f.path && !f.path.startsWith("test://")
    );
    for (const f of pendenti) {
      const attached = await attachFoglioNcFotoAction({
        foglioId: res.item.id,
        path: f.path,
        fileName: f.fileName,
      });
      if (!attached.success) {
        setBusy(false);
        setError(attached.error);
        applyItem(res.item);
        return null;
      }
    }
    const aggiornato =
      pendenti.length > 0
        ? await getFoglioIngressoMpAction(res.item.id)
        : res;
    setBusy(false);
    if (!aggiornato.success) {
      setError(aggiornato.error);
      applyItem(res.item);
      return res.item;
    }
    applyItem(aggiornato.item);
    if (!foglioId) {
      router.replace(`${basePath}/nuovo?id=${aggiornato.item.id}`);
    }
    return aggiornato.item;
  }

  async function salvaParziale() {
    if (salvandoParziale) return;
    setSalvandoParziale(true);
    setAvviso(null);
    setError(null);
    try {
      if (syncInCorsoRef.current) await syncInCorsoRef.current;
      const saved = await salva();
      if (testMode) {
        setTestNotice((cur) =>
          cur
            ? `${cur} Resterebbe aperto su Nuovo.`
            : "Controlli ok. Resterebbe aperto su Nuovo, senza salvataggio."
        );
        setPortaEsitoInAlto(true);
        return;
      }
      if (!saved) {
        setPortaEsitoInAlto(true);
        return;
      }
      setError(null);
      setAvviso(ddtInAttesa ? "DDT salvato." : "Salvato parziale");
      setPortaEsitoInAlto(true);
    } finally {
      setSalvandoParziale(false);
    }
  }

  function campiFirmaCorrenti() {
    const temp = tempArea.trim()
      ? Number(tempArea.replace(",", "."))
      : null;
    return foglioFirmaCampiMancanti({
      origine: item?.origine,
      lottoCodice: lottoMostrato,
      fornitoreId,
      materiaPrimaId,
      quantita,
      confezioniOk: righe.some((r) => {
        const n = Number(String(r.quantitaConfezioni).replace(",", ".").trim());
        return Boolean(r.confezionamentoId) && Number.isFinite(n) && n > 0;
      }),
      caricoLatoDestroPath: caricoDestroPath,
      caricoLatoSinistroPath: caricoSinistroPath,
      mezzoId,
      autistaContattoId: autistaId,
      operatoreMulettoId: operatoreId,
      tempAreaVentilataC: temp != null && Number.isFinite(temp) ? temp : null,
      esitoRicevimento: esitoRicevimento || null,
      note,
    });
  }

  function scorriAlPrimoCampo(campo: FoglioFirmaCampo) {
    window.requestAnimationFrame(() => {
      const el = document.querySelector(`[data-campo-firma="${campo}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  useEffect(() => {
    if (locked || !lottoMostrato) return;
    const pronte = confezioniPronteDaRigheForm(righe);
    if (!pronte) return;
    const impronta = `${arrivatoAt}|${improntaConfezioniIngresso(pronte)}`;
    if (impronta === improntaLottoSincronizzata.current) return;
    const prev = improntaLottoSincronizzata.current;
    const sep = prev.indexOf("|");
    const prevArrivo = sep >= 0 ? prev.slice(0, sep) : "";
    const prevIds = (sep >= 0 ? prev.slice(sep + 1) : "")
      .split("|")
      .map((p) => p.split(":")[0])
      .filter(Boolean)
      .sort()
      .join("|");
    const liveIds = pronte
      .map((r) => r.confezionamentoId)
      .sort()
      .join("|");
    const soloQuantita = prevArrivo === arrivatoAt && prevIds === liveIds;
    const delay = soloQuantita ? 400 : 0;
    const timer = window.setTimeout(() => {
      void sincronizzaLottoEFogli();
    }, delay);
    return () => window.clearTimeout(timer);
    // Sincronizza appena cambia un parametro di lotto o confezionamento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivatoAt, righe, locked, lottoMostrato, testMode, item?.id]);

  useEffect(() => {
    if (campiRossi.length === 0) return;
    const ancora = new Set(campiFirmaCorrenti().map((c) => c.campo));
    setCampiRossi((cur) => {
      const next = cur.filter((campo) => ancora.has(campo));
      return next.length === cur.length ? cur : next;
    });
    // Ricalcolo solo quando cambiano i valori del foglio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    fornitoreId,
    materiaPrimaId,
    quantita,
    righe,
    caricoDestroPath,
    caricoSinistroPath,
    mezzoId,
    autistaId,
    operatoreId,
    tempArea,
    esitoRicevimento,
    note,
    item?.origine,
  ]);

  async function firmaDocumento() {
    if (firmando) return;
    setError(null);
    setTestNotice(null);
    if (!lottoMostrato) {
      setError("Genera prima il codice lotto.");
      setPortaEsitoInAlto(true);
      return;
    }
    const mancanti = campiFirmaCorrenti();
    if (mancanti.length > 0) {
      setCampiRossi(mancanti.map((c) => c.campo));
      setError(mancanti[0].messaggio);
      scorriAlPrimoCampo(mancanti[0].campo);
      return;
    }
    setCampiRossi([]);
    setFirmando(true);
    try {
      if (syncInCorsoRef.current) await syncInCorsoRef.current;
      if (testMode) {
        const res = await provaFoglioIngressoMpAction(
          provaInput({
            generaLotto: !lottoMostrato,
            chiudi: true,
          })
        );
        if (!res.success) {
          setError(res.error);
          setPortaEsitoInAlto(true);
          setFirmando(false);
          return;
        }
        setTestNotice(
          `${res.messaggio} Andrebbe in ${
            ddtProduttore.trim() && ddtFilePath ? "Storico" : "Aperti, con DDT in attesa"
          }, senza salvataggio.`
        );
        setPortaEsitoInAlto(true);
        setFirmando(false);
        return;
      }
      const savedRes = await saveFoglioIngressoMpAction(payload);
      if (!savedRes.success) {
        setError(savedRes.error);
        setPortaEsitoInAlto(true);
        setFirmando(false);
        return;
      }
      applyItem(savedRes.item);
      const closed = await chiudiFoglioIngressoMpAction(savedRes.item.id);
      if (!closed.success) {
        setError(closed.error);
        setPortaEsitoInAlto(true);
        setFirmando(false);
        return;
      }
      router.push(
        closed.ddtInAttesa ? `${basePath}/aperti` : `${basePath}/storico`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Firma non riuscita.");
      setPortaEsitoInAlto(true);
      setFirmando(false);
    }
  }

  async function genera() {
    setError(null);
    setTestNotice(null);
    if (lottoMostrato) {
      setGeneraAperto(false);
      return;
    }
    if (!fornitoreId) {
      setError("Seleziona il fornitore.");
      return;
    }
    if (!materiaPrimaId) {
      setError("Seleziona la materia prima.");
      return;
    }
    if (!(Number(quantita.replace(",", ".")) > 0)) {
      setError("Inserisci la quantità.");
      return;
    }
    if (!righe.some((r) => r.confezionamentoId)) {
      setError("Seleziona almeno un confezionamento e il numero.");
      return;
    }
    if (!arrivatoAt) {
      setError("Inserisci data e ora di arrivo.");
      return;
    }
    if (testMode) {
      setBusy(true);
      const res = await provaFoglioIngressoMpAction(
        provaInput({ generaLotto: true })
      );
      setBusy(false);
      if (!res.success) {
        setError(res.error);
        return;
      }
      setTestLotto(res.lottoCodice);
      setTestLettera(res.lettera);
      setTestUnita(res.unita);
      segnaLottoSincronizzato(
        arrivatoAt,
        confezioniPronteDaRigheForm(righe) ?? []
      );
      setGeneraAperto(false);
      setTestNotice(`${res.messaggio} Codice lotto in anteprima, senza salvataggio.`);
      return;
    }
    setBusy(true);
    const savedRes = await saveFoglioIngressoMpAction(payload);
    if (!savedRes.success) {
      setBusy(false);
      setError(savedRes.error);
      return;
    }
    applyItem(savedRes.item);
    const res = await generaLottoIngressoMpAction(savedRes.item.id);
    setBusy(false);
    if (!res.success) {
      setError(res.error);
      router.replace(`${basePath}/nuovo?id=${savedRes.item.id}`);
      return;
    }
    applyItem(res.item);
    setGeneraAperto(false);
    router.replace(`${basePath}/nuovo?id=${res.item.id}`);
  }

  if (loading) {
    return <PageLoading label="Caricamento foglio" />;
  }

  return (
    <div className="space-y-6">
      {generaAperto && !locked ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl">
            <h2 className="text-lg font-extrabold">Genera lotto</h2>
            <p className="mt-1 text-sm text-slate-500">
              Inserisci fornitore, materia prima, quantità, confezionamento e arrivo.
              Poi si apre il foglio di scarico.
            </p>
            {error ? (
              <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            ) : null}
            <div className="mt-4 space-y-4">
              <FornitoreIngressoScrematura
                locked={locked}
                loading={!catalogReady}
                fornitori={fornitori}
                value={fornitoreId}
                defaultFiltro="materia_prima"
                testMode={testMode}
                onError={setError}
                onTestNotice={setTestNotice}
                onCreated={addFornitoreLocale}
                onChange={(id, f) => {
                  setFornitoreId(id);
                  if (f && !f.isBio) setIsBio(false);
                }}
              />
              <SelectMenu
                disabled={locked}
                loading={!catalogReady}
                placeholder="Materia prima"
                value={materiaPrimaId}
                onChange={(e) => {
                  const id = e.target.value;
                  setMateriaPrimaId(id);
                  const m = materie.find((x) => x.id === id);
                  if (m?.isBio && fornitore?.isBio) setIsBio(true);
                }}
              >
                {materie.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                    {m.isBio ? " (bio)" : ""}
                  </option>
                ))}
              </SelectMenu>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Quantità kg</span>
                <input
                  disabled={locked}
                  value={quantita}
                  onChange={(e) => setQuantita(e.target.value)}
                  inputMode="decimal"
                  className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                />
              </label>
              {righe.map((r, i) => (
                <div key={i} className="grid grid-cols-4 gap-2">
                  <div className="col-span-3">
                    <SelectMenu
                      disabled={locked}
                      loading={!catalogReady}
                      placeholder="Confezionamento"
                      value={r.confezionamentoId}
                      onChange={(e) =>
                        setRighe((cur) =>
                          cur.map((x, idx) =>
                            idx === i
                              ? {
                                  ...x,
                                  confezionamentoId: e.target.value,
                                  quantitaConfezioni: x.quantitaConfezioni.trim()
                                    ? x.quantitaConfezioni
                                    : "1",
                                }
                              : x
                          )
                        )
                      }
                    >
                      {catalogo.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </SelectMenu>
                  </div>
                  <input
                    disabled={locked}
                    value={r.quantitaConfezioni}
                    onChange={(e) =>
                      setRighe((cur) =>
                        cur.map((x, idx) =>
                          idx === i
                            ? { ...x, quantitaConfezioni: e.target.value }
                            : x
                        )
                      )
                    }
                    inputMode="numeric"
                    placeholder="N."
                    className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setRighe((cur) => [
                    ...cur,
                    { confezionamentoId: "", quantitaConfezioni: "" },
                  ])
                }
                className="text-sm text-[var(--primary)] underline"
              >
                + Altro confezionamento
              </button>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Data e ora arrivo</span>
                <input
                  type="datetime-local"
                  disabled={locked}
                  value={arrivatoAt}
                  onChange={(e) => setArrivatoAt(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || !catalogReady}
                onClick={() => void genera()}
                className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white"
              >
                Genera lotto
              </button>
              {foglioId ? (
                <button
                  type="button"
                  onClick={() => router.push(`${basePath}/aperti`)}
                  className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
                >
                  Annulla
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      <div ref={esitoRef} className="scroll-mt-20 space-y-3">
        {error ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        {avviso ? (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {avviso}
          </p>
        ) : null}
        {testNotice ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            {testNotice}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">
            {lottoMostrato
              ? `Foglio di scarico lotto ${lottoMostrato}`
              : "Foglio Ingresso MP"}
          </h2>
          <p className="text-sm text-[var(--muted)]">
            {testMode
              ? "Controlli identici al reale: il salvataggio su questa pagina è bloccato."
              : lottoMostrato
                ? "Compila lo scarico e firma il documento."
                : "Genera prima il codice lotto."}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={testMode}
          onClick={toggleTestMode}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            testMode
              ? "bg-amber-500 text-white"
              : "border border-[var(--border)] bg-white text-slate-700"
          }`}
        >
          Modalità test {testMode ? "accesa" : "spenta"}
        </button>
      </div>
      {testMode ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          Modalità test di questa pagina: validazioni, anteprima lotto e
          allegati restano locali. Nessuna scrittura su database, storage o
          registro audit.
        </p>
      ) : null}
      {item ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm">
          <span className="font-medium">{item.codice}</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold">
            {labelStatoFoglioIngresso(item)} · v{item.versione}
          </span>
          {lottoMostrato ? (
            <span className="font-mono text-sm">{lottoMostrato}</span>
          ) : null}
          {item.gruppoLettera ? (
            <span
              title="Gruppo contenitori"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-900 text-sm font-extrabold"
            >
              {item.gruppoLettera}
            </span>
          ) : null}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold">
            {labelOrigineIngresso(item.origine)}
          </span>
        </div>
      ) : null}
      {ddtInAttesa ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          Foglio approvato. Restano in attesa il numero e la foto o scansione
          del DDT: si possono inserire dopo, senza riaprire il resto del foglio.
        </p>
      ) : null}
      {item?.origine === "inventario_magazzino" ? (
        <p className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950">
          Foglio <strong>Codice MP Lavorata</strong> generato per
          carico/settaggio merce magazzino, non da ingresso produttore.
          {item.lottoLavorazione ? (
            <>
              {" "}
              Lotto lavorazione:{" "}
              <span className="font-mono">{item.lottoLavorazione}</span>.
            </>
          ) : null}{" "}
          Visibile nello Storico e in Archivio.
        </p>
      ) : null}

      <section
        data-campo-firma="fornitore"
        className={`space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 ${classeBlocco("fornitore")}`}
      >
        <h3 className="text-sm font-semibold">1. Fornitore</h3>
        <FornitoreIngressoScrematura
          locked={identitaLocked}
          loading={!catalogReady}
          fornitori={fornitori}
          value={fornitoreId}
          defaultFiltro="materia_prima"
          testMode={testMode}
          onError={setError}
          onTestNotice={setTestNotice}
          onCreated={addFornitoreLocale}
          onChange={(id, f) => {
            setFornitoreId(id);
            if (f && !f.isBio) setIsBio(false);
          }}
        />
      </section>

      <section
        data-campo-firma="materia"
        className={`space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 ${classeBlocco("materia")}`}
      >
        <h3 className="text-sm font-semibold">2. Tipo materiale</h3>
        <SelectMenu
          disabled={identitaLocked}
          loading={!catalogReady}
          placeholder="Seleziona materia prima"
          className={campoRosso("materia") ? "border-red-600 ring-2 ring-red-600" : ""}
          value={materiaPrimaId}
          onChange={(e) => {
            const id = e.target.value;
            setMateriaPrimaId(id);
            const m = materie.find((x) => x.id === id);
            if (m?.isBio && fornitore?.isBio) setIsBio(true);
          }}
        >
          {materie.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
              {m.isBio ? " (bio)" : ""}
            </option>
          ))}
        </SelectMenu>
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            disabled={identitaLocked || !fornitore?.isBio}
            checked={isBio}
            onChange={(e) => setIsBio(e.target.checked)}
          />
          Materiale bio
          {!fornitore?.isBio ? (
            <span className="text-xs text-[var(--muted)]">
              (serve certificato bio sul fornitore)
            </span>
          ) : null}
        </label>
      </section>

      <section
        data-campo-firma="quantita"
        className={`space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 ${classeBlocco("quantita")}`}
      >
        <h3 className="text-sm font-semibold">3. Quantità</h3>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block font-medium">Kg</span>
            <input
              disabled={identitaLocked}
              value={quantita}
              onChange={(e) => setQuantita(e.target.value)}
              inputMode="decimal"
              className={classeCampo(
                "quantita",
                "w-40 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
              )}
            />
          </label>
          <fieldset className="flex gap-4 text-sm">
            {(["reale", "stimato"] as const).map((t) => (
              <label key={t} className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  disabled={identitaLocked}
                  checked={quantitaTipo === t}
                  onChange={() => setQuantitaTipo(t)}
                />
                {t === "reale" ? "Reale" : "Stimato"}
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
        <h3 className="text-sm font-semibold">4. DDT produttore</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block font-medium">Numero o riferimento</span>
            <input
              disabled={ddtLocked}
              value={ddtProduttore}
              onChange={(e) => setDdtProduttore(e.target.value)}
              placeholder="Numero o riferimento DDT"
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Data documento</span>
            <input
              type="date"
              disabled={ddtLocked}
              value={ddtData}
              onChange={(e) => setDdtData(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
            />
          </label>
        </div>
        <IngressoMpFotoPicker
          kind="ddt"
          ownerId={item?.id ?? uploadOwner}
          acceptPdf
          variant="previewBox"
          testMode={testMode}
          disabled={ddtLocked}
          previewUrl={ddtPreview}
          fileName={ddtFileName}
          onUploaded={(path, fileName, url) => {
            setDdtFilePath(path);
            setDdtFileName(fileName);
            setDdtPreview(url);
            if (item?.id && !testMode) {
              void attachDdtFoglioAction({
                foglioId: item.id,
                path,
                fileName,
              });
            }
          }}
        />
      </section>

      <section
        data-campo-firma="confezionamento"
        className={`space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 ${classeBlocco("confezionamento")}`}
      >
        <h3 className="text-sm font-semibold">5–7. Confezionamento</h3>
        {righe.map((r, i) => {
          const cat = catalogo.find((c) => c.id === r.confezionamentoId);
          return (
            <div
              key={i}
              className="flex items-end gap-2 rounded-lg border border-dashed border-[var(--border)] p-3"
            >
              <div className="grid min-w-0 flex-1 grid-cols-4 gap-3">
                <label className="col-span-3 min-w-0 text-sm">
                  <span className="mb-1 block font-medium">Confezionamento</span>
                  <SelectMenu
                    disabled={locked}
                    loading={!catalogReady}
                    placeholder="Seleziona confezionamento"
                    value={r.confezionamentoId}
                    onChange={(e) =>
                      setRighe((cur) =>
                        cur.map((x, idx) =>
                          idx === i
                            ? {
                                ...x,
                                confezionamentoId: e.target.value,
                                quantitaConfezioni: x.quantitaConfezioni.trim()
                                  ? x.quantitaConfezioni
                                  : "1",
                              }
                            : x
                        )
                      )
                    }
                  >
                    {catalogo.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                        {c.mediaPesoKg != null
                          ? ` · media ${c.mediaPesoKg} kg`
                          : ""}
                      </option>
                    ))}
                  </SelectMenu>
                </label>
                <label className="col-span-1 min-w-0 text-sm">
                  <span className="mb-1 block font-medium">Numero</span>
                  <input
                    disabled={locked}
                    value={r.quantitaConfezioni}
                    onChange={(e) =>
                      setRighe((cur) =>
                        cur.map((x, idx) =>
                          idx === i
                            ? { ...x, quantitaConfezioni: e.target.value }
                            : x
                        )
                      )
                    }
                    inputMode="numeric"
                    className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                  />
                  {cat ? (
                    <p className="mt-1 truncate text-xs font-medium text-slate-700">
                      {cat.nome}
                    </p>
                  ) : null}
                </label>
              </div>
              {!locked && righe.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setRighe((cur) => cur.filter((_, idx) => idx !== i))
                  }
                  className="mb-0.5 shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-slate-600"
                  aria-label="Rimuovi riga"
                >
                  <FaTrash size={12} />
                </button>
              ) : null}
            </div>
          );
        })}
        {!locked ? (
          <button
            type="button"
            onClick={() =>
              setRighe((cur) => [
                ...cur,
                { confezionamentoId: "", quantitaConfezioni: "" },
              ])
            }
            className="inline-flex items-center gap-2 text-sm text-[var(--primary)]"
          >
            <FaPlus size={12} />
            aggiungi campo
          </button>
        ) : null}
      </section>

      {fogliDaAggiornare ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          Aggiornamento automatico di lotto e fogli PDF…
        </p>
      ) : null}

      {unitaFogli.length > 0 ? (
        <IngressoMpLottoEtichettaBox
          lotto={lottoMostrato}
          arrivatoAt={arrivoPdf}
          lettera={letteraFogli}
          unita={unitaFogli}
          emesse={fogliEmesse}
        />
      ) : null}

      <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
        <h3 className="text-sm font-semibold">8. Data e ora arrivo</h3>
        <input
          type="datetime-local"
          disabled={locked}
          value={arrivatoAt}
          onChange={(e) => setArrivatoAt(e.target.value)}
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        />
        <p className="pt-1 text-sm font-medium">
          Foto carico all&apos;arrivo del mezzo
        </p>
        <p className="text-xs text-[var(--muted)]">
          Obbligatorie: una foto del lato sinistro e una del lato destro del
          carico.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div
            data-campo-firma="foto_sinistro"
            className={`space-y-2 ${classeBlocco("foto_sinistro")}`}
          >
            <p className="text-sm font-medium">Lato sinistro del carico</p>
            <IngressoMpFotoPicker
              kind="carico_sinistro"
              ownerId={item?.id ?? uploadOwner}
              variant="previewBox"
              emptyLabel="Lato sinistro"
              testMode={testMode}
              disabled={locked}
              previewUrl={caricoSinistroPreview}
              fileName={caricoSinistroName}
              onUploaded={(path, fileName, url) => {
                setCaricoSinistroPath(path);
                setCaricoSinistroName(fileName);
                setCaricoSinistroPreview(url);
                if (item?.id && !testMode) {
                  void attachCaricoFotoFoglioAction({
                    foglioId: item.id,
                    lato: "sinistro",
                    path,
                    fileName,
                  });
                }
              }}
            />
          </div>
          <div
            data-campo-firma="foto_destro"
            className={`space-y-2 ${classeBlocco("foto_destro")}`}
          >
            <p className="text-sm font-medium">Lato destro del carico</p>
            <IngressoMpFotoPicker
              kind="carico_destro"
              ownerId={item?.id ?? uploadOwner}
              variant="previewBox"
              emptyLabel="Lato destro"
              testMode={testMode}
              disabled={locked}
              previewUrl={caricoDestroPreview}
              fileName={caricoDestroName}
              onUploaded={(path, fileName, url) => {
                setCaricoDestroPath(path);
                setCaricoDestroName(fileName);
                setCaricoDestroPreview(url);
                if (item?.id && !testMode) {
                  void attachCaricoFotoFoglioAction({
                    foglioId: item.id,
                    lato: "destro",
                    path,
                    fileName,
                  });
                }
              }}
            />
          </div>
        </div>
      </section>

      <section
        data-campo-firma="mezzo"
        className={`space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 ${classeBlocco("mezzo")}`}
      >
        <h3 className="text-sm font-semibold">9. Mezzo</h3>
        <SelectMenu
          disabled={locked}
          loading={!catalogReady}
          placeholder="Seleziona mezzo"
          className={campoRosso("mezzo") ? "border-red-600 ring-2 ring-red-600" : ""}
          value={mezzoId}
          onChange={(e) => setMezzoId(e.target.value)}
        >
          {mezzi.map((m) => (
            <option key={m.id} value={m.id}>
              {m.targa}
              {m.aziendaNome ? ` — ${m.aziendaNome}` : ""}
            </option>
          ))}
        </SelectMenu>
        {!locked ? (
          <button
            type="button"
            onClick={() => {
              setNuovoMezzo((v) => {
                const next = !v;
                if (next && !mezzoAziendaId && fornitoreId) {
                  setMezzoAziendaId(fornitoreId);
                }
                return next;
              });
            }}
            className="text-sm text-[var(--primary)] underline"
          >
            {nuovoMezzo ? "Nascondi nuovo mezzo" : "+ Nuovo mezzo"}
          </button>
        ) : null}
        {nuovoMezzo && !locked ? (
          <div className="space-y-3 rounded-lg border border-dashed border-[var(--border)] p-3">
            <input
              value={mezzoTarga}
              onChange={(e) => setMezzoTarga(e.target.value)}
              placeholder="Targa"
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm uppercase"
            />
            <div>
              <p className="mb-2 text-sm font-medium">Azienda del mezzo</p>
              <FornitoreIngressoScrematura
                locked={locked}
                loading={!catalogReady}
                fornitori={fornitori}
                value={mezzoAziendaId}
                defaultFiltro="servizio"
                tipologiaSeTutti="servizio"
                testMode={testMode}
                onError={setError}
                onTestNotice={setTestNotice}
                onCreated={addFornitoreLocale}
                onChange={(id) => setMezzoAziendaId(id)}
              />
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!mezzoAziendaId) {
                  setError("Seleziona o crea l'azienda del mezzo.");
                  return;
                }
                setBusy(true);
                const body = {
                  targa: mezzoTarga,
                  fornitoreId: mezzoAziendaId,
                  aziendaNome: mezzoAzienda?.label || "",
                };
                const res = testMode
                  ? await anteprimaMezzoIngressoAction(body)
                  : await createMezzoIngressoAction(body);
                setBusy(false);
                if (!res.success) {
                  setError(res.error);
                  return;
                }
                if (testMode) {
                  setMezziLocali((cur) => new Set(cur).add(res.item.id));
                  setTestNotice(
                    `Mezzo ${res.item.targa} valido. Non salvato in anagrafica.`
                  );
                }
                setMezzi((cur) => [...cur, res.item]);
                setMezzoId(res.item.id);
                setNuovoMezzo(false);
                setMezzoTarga("");
              }}
              className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white"
            >
              Salva mezzo
            </button>
          </div>
        ) : null}
        {mezzoId ? (
          <div className="space-y-3">
            {!locked ? (
              <button
                type="button"
                onClick={() => setNcFotoAperto(true)}
                className="text-sm text-[var(--primary)] underline"
              >
                Carica foto Non Conformità
              </button>
            ) : null}
            {fotoNc.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {fotoNc.map((f) => (
                  <div
                    key={f.id}
                    className="space-y-2 rounded-lg border border-[var(--border)] bg-white p-2"
                  >
                    {f.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={f.previewUrl}
                        alt={f.fileName || "Foto non conformità"}
                        className="max-h-40 w-full rounded object-contain"
                      />
                    ) : (
                      <p className="text-xs text-[var(--muted)]">
                        {f.fileName || "Foto caricata"}
                      </p>
                    )}
                    {!locked ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (testMode || f.id.startsWith("test-")) {
                            setFotoNc((cur) => cur.filter((x) => x.id !== f.id));
                            return;
                          }
                          if (!item?.id) {
                            setFotoNc((cur) => cur.filter((x) => x.id !== f.id));
                            return;
                          }
                          void rimuoviFoglioNcFotoAction({
                            foglioId: item.id,
                            fotoId: f.id,
                          }).then((res) => {
                            if (!res.success) {
                              setError(res.error);
                              return;
                            }
                            setFotoNc((cur) => cur.filter((x) => x.id !== f.id));
                          });
                        }}
                        className="text-xs text-red-700 underline"
                      >
                        Togli foto
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
            {!locked && ncFotoAperto ? (
              <IngressoMpFotoPicker
                key={ncPickerKey}
                kind="nc_mezzo"
                ownerId={item?.id ?? uploadOwner}
                variant="previewBox"
                testMode={testMode}
                emptyLabel="Anteprima foto"
                onUploaded={(path, fileName, url) => {
                  const locale: FoglioIngressoNcFoto = {
                    id: `test-${crypto.randomUUID()}`,
                    path,
                    fileName,
                    previewUrl: url,
                  };
                  if (testMode || !item?.id) {
                    setFotoNc((cur) => [...cur, locale]);
                    setNcPickerKey((n) => n + 1);
                    return;
                  }
                  void attachFoglioNcFotoAction({
                    foglioId: item.id,
                    path,
                    fileName,
                  }).then((res) => {
                    if (!res.success) {
                      setError(res.error);
                      return;
                    }
                    setFotoNc((cur) => [
                      ...cur,
                      { ...res.item, previewUrl: url },
                    ]);
                    setNcPickerKey((n) => n + 1);
                  });
                }}
              />
            ) : null}
          </div>
        ) : null}
      </section>

      <section
        data-campo-firma="autista"
        className={`space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 ${classeBlocco("autista")}`}
      >
        <h3 className="text-sm font-semibold">10. Autista</h3>
        <AutistaIngressoScrematura
          locked={locked}
          value={autistaId}
          testMode={testMode}
          defaultAziendaId={mezzoAziendaId || fornitoreId}
          defaultAziendaLabel={mezzoAzienda?.label || fornitore?.label || ""}
          onError={setError}
          onTestNotice={setTestNotice}
          onCreated={(item) => {
            if (testMode) {
              setAutistiLocali((cur) => new Set(cur).add(item.id));
            }
          }}
          onChange={(id) => setAutistaId(id)}
        />
      </section>

      <section className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block font-semibold">11. Scaricato a mezzo</span>
          <input
            disabled={locked}
            value={scaricoMezzo}
            onChange={(e) => setScaricoMezzo(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          />
        </label>
        <label
          data-campo-firma="operatore"
          className={`text-sm ${classeBlocco("operatore")}`}
        >
          <span className="mb-1 block font-semibold">12. Operatore muletto</span>
          <SelectMenu
            disabled={locked}
            loading={!catalogReady}
            placeholder="Seleziona operatore"
            className={campoRosso("operatore") ? "border-red-600 ring-2 ring-red-600" : ""}
            value={operatoreId}
            onChange={(e) => setOperatoreId(e.target.value)}
          >
            {operatori.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome} {o.cognome}
              </option>
            ))}
          </SelectMenu>
        </label>
        {item?.origine !== "inventario_magazzino" ? (
          <>
            <label
              data-campo-firma="temperatura"
              className={`text-sm ${classeBlocco("temperatura")}`}
            >
              <span className="mb-1 block font-semibold">Temp. area ventilata (°C)</span>
              <input
                disabled={locked}
                inputMode="decimal"
                value={tempArea}
                onChange={(e) => setTempArea(e.target.value)}
                className={classeCampo(
                  "temperatura",
                  "w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                )}
              />
            </label>
            <label
              data-campo-firma="valutazione"
              className={`text-sm ${classeBlocco("valutazione")}`}
            >
              <span className="mb-1 block font-semibold">Valutazione Fornitura</span>
              <select
                disabled={locked}
                value={esitoRicevimento}
                onChange={(e) => setEsitoRicevimento(e.target.value)}
                className={classeCampo(
                  "valutazione",
                  "w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                )}
              >
                <option value="">Seleziona</option>
                {VALUTAZIONI_FORNITURA.map((v) => (
                  <option key={v} value={v}>
                    {VALUTAZIONE_LABEL[v]}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : null}
        <label
          data-campo-firma="note"
          className={`sm:col-span-2 text-sm ${classeBlocco("note")}`}
        >
          <span className="mb-1 block font-medium">
            Note
            {esitoRicevimento && esitoRicevimento !== "regolare"
              ? " (obbligatorie)"
              : ""}
          </span>
          <textarea
            disabled={locked}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            required={Boolean(esitoRicevimento && esitoRicevimento !== "regolare")}
            className={classeCampo(
              "note",
              "w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
            )}
          />
        </label>
      </section>

      {lottoMostrato ? (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <p className="font-serif text-lg italic text-slate-800">
            Merce controllata e approvata da{" "}
            {item?.firmatoNome || firmatarioNome || "—"}
          </p>
          {item?.firmatoAt ? (
            <p className="mt-1 text-xs text-[var(--muted)]">
              Firmato il {new Date(item.firmatoAt).toLocaleString("it-IT")}
            </p>
          ) : null}
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {!locked && !lottoMostrato ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => setGeneraAperto(true)}
            className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white"
          >
            Genera lotto
          </button>
        ) : null}
        {!locked && lottoMostrato ? (
          <button
            type="button"
            disabled={firmando || salvandoParziale}
            aria-busy={firmando}
            onClick={() => void firmaDocumento()}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-70"
          >
            {firmando ? (
              <>
                <BusySpinner className="border-white border-t-transparent" />
                Firma in corso…
              </>
            ) : (
              "Firma documento"
            )}
          </button>
        ) : null}
        {!locked || ddtInAttesa ? (
          <button
            type="button"
            disabled={salvandoParziale || firmando}
            aria-busy={salvandoParziale}
            onClick={() => void salvaParziale()}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-70"
          >
            {salvandoParziale ? (
              <>
                <BusySpinner />
                Salvataggio…
              </>
            ) : ddtInAttesa ? (
              "Salva DDT"
            ) : (
              "Salva Parziale"
            )}
          </button>
        ) : null}
      </div>

      {lottoMostrato && unitaFogli.length === 0 ? (
        <IngressoMpLottoEtichettaBox
          lotto={lottoMostrato}
          arrivatoAt={arrivoPdf}
          lettera={letteraFogli}
          unita={[]}
          emesse={false}
        />
      ) : null}
    </div>
  );
}
