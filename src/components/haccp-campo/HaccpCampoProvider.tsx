"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { caricaHaccpCampoAction } from "@/app/actions/haccp-campo";
import { mapCatalogo, mapRegistrazione } from "@/lib/haccp-campo/mappa";
import type {
  HaccpCampoConfezionamento,
  HaccpCampoLottiUfficiali,
} from "@/lib/haccp-campo/lotti-ufficiali";
import type { HaccpCampoProdotti } from "@/lib/haccp-campo/prodotti";
import type { HaccpCampoClienti } from "@/lib/haccp-campo/clienti";
import type { HaccpCampoSop01Catalogo } from "@/lib/haccp-campo/sop01";
import type {
  HaccpCampoCatalogo,
  HaccpCampoRegistrazione,
} from "@/lib/haccp-campo/tipi";
import { createClient } from "@/lib/supabase/client";

type HaccpCampoContextValue = {
  catalogo: HaccpCampoCatalogo[];
  sop01: HaccpCampoSop01Catalogo;
  lottiUfficiali: HaccpCampoLottiUfficiali;
  confezionamenti: HaccpCampoConfezionamento[];
  prodotti: HaccpCampoProdotti;
  clienti: HaccpCampoClienti;
  registrazioni: HaccpCampoRegistrazione[];
  operatore: string;
  loading: boolean;
  error: string | null;
  live: boolean;
  refresh: () => Promise<void>;
};

const HaccpCampoContext = createContext<HaccpCampoContextValue | null>(null);

export function HaccpCampoProvider({ children }: { children: ReactNode }) {
  const [catalogo, setCatalogo] = useState<HaccpCampoCatalogo[]>([]);
  const [sop01, setSop01] = useState<HaccpCampoSop01Catalogo>({ fornitori: [] });
  const [lottiUfficiali, setLottiUfficiali] = useState<HaccpCampoLottiUfficiali>({ lotti: [] });
  const [confezionamenti, setConfezionamenti] = useState<HaccpCampoConfezionamento[]>([]);
  const [prodotti, setProdotti] = useState<HaccpCampoProdotti>({ prodotti: [] });
  const [clienti, setClienti] = useState<HaccpCampoClienti>({ clienti: [] });
  const [registrazioni, setRegistrazioni] = useState<HaccpCampoRegistrazione[]>([]);
  const [operatore, setOperatore] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  const refresh = useCallback(async () => {
    const res = await caricaHaccpCampoAction();
    if (!res.success) {
      setError(res.error);
      setLoading(false);
      return;
    }
    setCatalogo(res.catalogo);
    setSop01(res.sop01);
    setLottiUfficiali(res.lottiUfficiali);
    setConfezionamenti(res.confezionamenti);
    setProdotti(res.prodotti);
    setClienti(res.clienti);
    setRegistrazioni(res.registrazioni);
    setOperatore(res.operatore);
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("haccp-campo-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "haccp_ponte_registrazioni" },
        (event) => {
          const row = (event.new ?? event.old) as Record<string, unknown> | undefined;
          if (!row?.id) {
            void refresh();
            return;
          }
          if (event.eventType === "DELETE" || row.deleted_at) {
            setRegistrazioni((prev) => prev.filter((r) => r.id !== String(row.id)));
            return;
          }
          const mapped = mapRegistrazione(row);
          setRegistrazioni((prev) => {
            const senza = prev.filter((r) => r.id !== mapped.id);
            return [mapped, ...senza].sort((a, b) =>
              `${b.dataLavoro}${b.createdAt}`.localeCompare(`${a.dataLavoro}${a.createdAt}`)
            );
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "haccp_ponte_catalogo" },
        (event) => {
          const row = (event.new ?? event.old) as Record<string, unknown> | undefined;
          if (!row?.id) {
            void refresh();
            return;
          }
          if (event.eventType === "DELETE" || row.deleted_at) {
            setCatalogo((prev) => prev.filter((r) => r.id !== String(row.id)));
            return;
          }
          const mapped = mapCatalogo(row);
          setCatalogo((prev) => {
            const senza = prev.filter((r) => r.id !== mapped.id);
            return [...senza, mapped].sort((a, b) => a.ordine - b.ordine);
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "fornitori" },
        () => {
          void refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "materie_prime" },
        () => {
          void refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "magazzino_mp_lotti" },
        () => {
          void refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "produzione_fogli_ingresso_mp" },
        () => {
          void refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "prodotti_propri" },
        () => {
          void refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clienti" },
        () => {
          void refresh();
        }
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refresh]);

  const value = useMemo(
    () => ({
      catalogo,
      sop01,
      lottiUfficiali,
      confezionamenti,
      prodotti,
      clienti,
      registrazioni,
      operatore,
      loading,
      error,
      live,
      refresh,
    }),
    [catalogo, sop01, lottiUfficiali, confezionamenti, prodotti, clienti, registrazioni, operatore, loading, error, live, refresh]
  );

  return (
    <HaccpCampoContext.Provider value={value}>{children}</HaccpCampoContext.Provider>
  );
}

export function useHaccpCampo() {
  const ctx = useContext(HaccpCampoContext);
  if (!ctx) throw new Error("HaccpCampoProvider mancante");
  return ctx;
}
