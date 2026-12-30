"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FaMagnifyingGlass } from "react-icons/fa6";
import {
  correggiAutistaIngressoAction,
  createAutistaIngressoAction,
  listContattiIngressoRubricaAction,
  listMansioniIngressoRubricaAction,
} from "@/app/actions/produzione-ingresso-mp";
import { SelectMenu } from "@/components/ui/SelectMenu";
import {
  displayContattoName,
  type RubricaContatto,
  type RubricaMansione,
} from "@/lib/rubrica/types";

type Props = {
  locked?: boolean;
  value: string;
  onChange: (id: string, item: RubricaContatto | undefined) => void;
  testMode?: boolean;
  defaultAziendaTipo?: "fornitore";
  defaultAziendaId?: string;
  defaultAziendaLabel?: string;
  onTestNotice?: (msg: string) => void;
  onError?: (msg: string) => void;
  onCreated?: (item: RubricaContatto) => void;
  onCorrected?: (item: RubricaContatto) => void;
};

export function AutistaIngressoScrematura({
  locked = false,
  value,
  onChange,
  testMode = false,
  defaultAziendaTipo = "fornitore",
  defaultAziendaId = "",
  defaultAziendaLabel = "",
  onTestNotice,
  onError,
  onCreated,
  onCorrected,
}: Props) {
  const [mansioni, setMansioni] = useState<RubricaMansione[]>([]);
  const [nuovoNome, setNuovoNome] = useState("");
  const [nuovoCognome, setNuovoCognome] = useState("");
  const [nuovoTelefono, setNuovoTelefono] = useState("");
  const [salvandoAutista, setSalvandoAutista] = useState(false);
  const [correggiAperto, setCorreggiAperto] = useState(false);
  const [correggiNome, setCorreggiNome] = useState("");
  const [correggiCognome, setCorreggiCognome] = useState("");
  const [salvandoCorrezione, setSalvandoCorrezione] = useState(false);
  const [filtro, setFiltro] = useState("");
  const [contatti, setContatti] = useState<RubricaContatto[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [fetching, setFetching] = useState(true);
  const [mansioniReady, setMansioniReady] = useState(false);
  const [showRubrica, setShowRubrica] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    void listMansioniIngressoRubricaAction().then((res) => {
      if (!res.success) {
        onError?.(res.error);
        setMansioniReady(true);
        return;
      }
      setMansioni(res.items);
      const autista = res.items.find((m) => m.codice === "autista");
      if (autista) setFiltro(autista.id);
      setMansioniReady(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mansioniReady) return;
    let cancelled = false;
    setFetching(true);
    void listContattiIngressoRubricaAction({
      query: debouncedQuery,
      mansioneId: filtro || null,
    }).then((res) => {
      if (cancelled) return;
      setFetching(false);
      if (!res.success) {
        onError?.(res.error);
        return;
      }
      setContatti(res.items);
    });
    return () => {
      cancelled = true;
    };
  }, [
    filtro,
    debouncedQuery,
    mansioniReady,
    onError,
    defaultAziendaId,
    defaultAziendaTipo,
  ]);

  const loading = fetching || query !== debouncedQuery;

  const selected = contatti.find((c) => c.id === value);
  const visibili = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contatti;
    return contatti.filter((c) => {
      const label = `${c.nome} ${c.cognome} ${c.aziendaLabel} ${c.telefono}`.toLowerCase();
      return label.includes(q);
    });
  }, [contatti, query]);
  const options =
    selected && !visibili.some((c) => c.id === selected.id)
      ? [selected, ...visibili]
      : visibili;

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1 text-sm text-[var(--muted)]">
          Elenco degli autisti registrati
        </p>
        <button
          type="button"
          disabled={locked}
          aria-pressed={searchOpen}
          aria-label="Cerca nome o azienda"
          onClick={() => {
            setSearchOpen((v) => {
              const next = !v;
              if (next) {
                window.setTimeout(() => searchRef.current?.focus(), 0);
              }
              return next;
            });
          }}
          className={`mt-0.5 shrink-0 rounded-lg p-2 ${
            searchOpen
              ? "bg-[var(--primary)] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FaMagnifyingGlass size={14} />
        </button>
      </div>

      {searchOpen ? (
        <input
          ref={searchRef}
          disabled={locked}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca nome, telefono o azienda…"
          className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
        />
      ) : null}

      <SelectMenu
        disabled={locked}
        loading={loading}
        placeholder="Seleziona autista"
        count={visibili.length}
        value={value}
        onChange={(e) => {
          const id = e.target.value;
          onChange(
            id,
            contatti.find((c) => c.id === id)
          );
        }}
      >
        {options.map((c) => (
          <option key={c.id} value={c.id}>
            {c.consigliato ? "Consigliato · " : ""}
            {displayContattoName(c)}
            {c.aziendaLabel ? ` — ${c.aziendaLabel}` : ""}
            {c.mansione ? ` · ${c.mansione}` : ""}
          </option>
        ))}
      </SelectMenu>

      {!locked ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setShowRubrica(true)}
            className="text-sm text-[var(--primary)] underline"
          >
            + Nuovo autista
          </button>
          {value ? (
            <button
              type="button"
              onClick={() => {
                const cur = selected ?? contatti.find((c) => c.id === value);
                setCorreggiNome(cur?.nome ?? "");
                setCorreggiCognome(cur?.cognome ?? "");
                setCorreggiAperto(true);
              }}
              className="text-sm text-[var(--primary)] underline"
            >
              Correggi nome
            </button>
          ) : null}
        </div>
      ) : null}

      {correggiAperto && value && !locked ? (
        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-white p-3">
          <p className="text-sm font-semibold">Correggi nome autista</p>
          <input
            value={correggiNome}
            onChange={(e) => setCorreggiNome(e.target.value)}
            placeholder="Nome"
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          />
          <input
            value={correggiCognome}
            onChange={(e) => setCorreggiCognome(e.target.value)}
            placeholder="Cognome"
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={salvandoCorrezione}
              onClick={() => {
                if (testMode) {
                  onTestNotice?.(
                    "In modalità test la correzione del nome non viene salvata."
                  );
                  setCorreggiAperto(false);
                  return;
                }
                setSalvandoCorrezione(true);
                void correggiAutistaIngressoAction({
                  id: value,
                  nome: correggiNome,
                  cognome: correggiCognome,
                }).then((res) => {
                  setSalvandoCorrezione(false);
                  if (!res.success) {
                    onError?.(res.error);
                    return;
                  }
                  const aggiornato = contatti.find((c) => c.id === res.id);
                  const next = {
                    ...(aggiornato ?? {
                      id: res.id,
                      telefono: "",
                      email: "",
                      rapporto: "referente",
                      aziendaTipo: "fornitore",
                      aziendaId: defaultAziendaId || null,
                      aziendaLabel: defaultAziendaLabel,
                      mansioneId: filtro || null,
                      mansione: "Autista",
                      note: "",
                      indirizzo: "",
                      cap: "",
                      citta: "",
                      provincia: "",
                    }),
                    nome: res.nome,
                    cognome: res.cognome,
                  } as RubricaContatto;
                  setContatti((cur) =>
                    cur.map((c) => (c.id === next.id ? { ...c, ...next } : c))
                  );
                  onCorrected?.(next);
                  onChange(next.id, next);
                  setCorreggiAperto(false);
                });
              }}
              className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm text-white"
            >
              Salva correzione
            </button>
            <button
              type="button"
              onClick={() => setCorreggiAperto(false)}
              className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
            >
              Annulla
            </button>
          </div>
        </div>
      ) : null}

      {showRubrica ? (
        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-white p-3">
          <p className="text-sm font-semibold">Nuovo autista</p>
          <input
            value={nuovoNome}
            onChange={(e) => setNuovoNome(e.target.value)}
            placeholder="Nome"
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          />
          <input
            value={nuovoCognome}
            onChange={(e) => setNuovoCognome(e.target.value)}
            placeholder="Cognome"
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          />
          <input
            value={nuovoTelefono}
            onChange={(e) => setNuovoTelefono(e.target.value)}
            placeholder="Telefono"
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={salvandoAutista || !defaultAziendaId}
              onClick={() => {
                if (testMode) {
                  onTestNotice?.("In modalità test l’autista non viene salvato.");
                  setShowRubrica(false);
                  return;
                }
                setSalvandoAutista(true);
                void createAutistaIngressoAction({
                  nome: nuovoNome,
                  cognome: nuovoCognome,
                  telefono: nuovoTelefono,
                  fornitoreId: defaultAziendaId,
                  fornitoreLabel: defaultAziendaLabel,
                }).then((res) => {
                  setSalvandoAutista(false);
                  if (!res.success) {
                    onError?.(res.error);
                    return;
                  }
                  const created = {
                    id: res.id,
                    nome: nuovoNome,
                    cognome: nuovoCognome,
                    telefono: nuovoTelefono,
                    email: "",
                    rapporto: "referente",
                    aziendaTipo: "fornitore",
                    aziendaId: defaultAziendaId,
                    aziendaLabel: defaultAziendaLabel,
                    mansioneId: filtro || null,
                    mansione: "Autista",
                    note: "",
                    indirizzo: "",
                    cap: "",
                    citta: "",
                    provincia: "",
                  } as RubricaContatto;
                  setContatti((cur) =>
                    cur.some((c) => c.id === created.id) ? cur : [...cur, created]
                  );
                  onCreated?.(created);
                  onChange(created.id, created);
                  setShowRubrica(false);
                  setNuovoNome("");
                  setNuovoCognome("");
                  setNuovoTelefono("");
                });
              }}
              className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm text-white"
            >
              Salva autista
            </button>
            <button
              type="button"
              onClick={() => setShowRubrica(false)}
              className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
            >
              Annulla
            </button>
          </div>
        </div>
      ) : null}

    </div>
  );
}
