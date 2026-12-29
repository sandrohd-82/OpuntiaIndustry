import { FoglioIngressoMpForm } from "@/components/produzione/FoglioIngressoMpForm";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpFoglioIngressoNuovoPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  await requireHaccpCampoOperativo();
  const query = await searchParams;
  const foglioId =
    query.id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      query.id
    )
      ? query.id
      : undefined;
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">Foglio Ingresso MP</h2>
      <p className="text-sm text-slate-500">
        Documento ufficiale di ricevimento. Include temperatura area ventilata, FIFO ed esito SOP-01.
      </p>
      <FoglioIngressoMpForm foglioId={foglioId} />
    </div>
  );
}
