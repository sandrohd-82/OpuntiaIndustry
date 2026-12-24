import { HaccpStoricoGiorno } from "@/components/haccp-campo/HaccpCampoPagine";

export default async function HaccpStoricoGiornoPage({
  params,
}: {
  params: Promise<{ giorno: string }>;
}) {
  const { giorno } = await params;
  return <HaccpStoricoGiorno giorno={giorno} />;
}
