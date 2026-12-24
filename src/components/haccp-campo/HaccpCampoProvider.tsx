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
  HaccpCampoCatalogo,
  HaccpCampoRegistrazione,
} from "@/lib/haccp-campo/tipi";
import { createClient } from "@/lib/supabase/client";

type HaccpCampoContextValue = {
  catalogo: HaccpCampoCatalogo[];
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
      registrazioni,
      operatore,
      loading,
      error,
      live,
      refresh,
    }),
    [catalogo, registrazioni, operatore, loading, error, live, refresh]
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
