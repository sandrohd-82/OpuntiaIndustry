import { HaccpStoricoGiorno } from "@/components/haccp-campo/HaccpCampoPagine";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpStoricoGiornoPage({
  params,
}: {
  params: Promise<{ giorno: string }>;
}) {
  await requireHaccpCampoOperativo();
  const { giorno } = await params;
  return <HaccpStoricoGiorno giorno={giorno} />;
}
