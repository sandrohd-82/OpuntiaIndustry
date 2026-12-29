import { FoglioIngressoMpForm } from "@/components/produzione/FoglioIngressoMpForm";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";
import { nomeFirmaFoglio } from "@/lib/produzione/foglio-ingresso-sop01";

export default async function HaccpFoglioIngressoNuovoPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { auth } = await requireHaccpCampoOperativo();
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
      <FoglioIngressoMpForm
        foglioId={foglioId}
        firmatarioNome={nomeFirmaFoglio({
          first_name: auth.profile.first_name,
          last_name: auth.profile.last_name,
          full_name: auth.profile.full_name,
          email: auth.email,
        })}
      />
    </div>
  );
}
