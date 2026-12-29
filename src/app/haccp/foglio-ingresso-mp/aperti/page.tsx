import { FogliIngressoMpBoard } from "@/components/produzione/FogliIngressoMpBoard";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpFoglioIngressoApertiPage() {
  await requireHaccpCampoOperativo();
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Fogli aperti</h2>
      <FogliIngressoMpBoard />
    </div>
  );
}
