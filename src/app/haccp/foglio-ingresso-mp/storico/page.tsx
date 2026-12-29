import { FogliIngressoMpBoard } from "@/components/produzione/FogliIngressoMpBoard";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpFoglioIngressoStoricoPage() {
  await requireHaccpCampoOperativo();
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Storico fogli ingresso</h2>
      <FogliIngressoMpBoard storico />
    </div>
  );
}
