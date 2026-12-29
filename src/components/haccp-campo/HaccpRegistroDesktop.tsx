"use client";

import { HaccpCampoProvider } from "@/components/haccp-campo/HaccpCampoProvider";
import { HaccpRegistroBoard } from "@/components/haccp-campo/HaccpRegistroBoard";
import type { HaccpCampoTipo } from "@/lib/haccp-campo/tipi";

export function HaccpRegistroDesktop({ tipo }: { tipo: HaccpCampoTipo }) {
  return (
    <div className="mx-auto max-w-3xl">
      <HaccpCampoProvider>
        <HaccpRegistroBoard tipo={tipo} />
      </HaccpCampoProvider>
    </div>
  );
}
