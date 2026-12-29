import { notFound } from "next/navigation";
import { HaccpRegistroBoard } from "@/components/haccp-campo/HaccpRegistroBoard";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";
import { isHaccpCampoTipo } from "@/lib/haccp-campo/tipi";

export default async function HaccpRegistroPage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  await requireHaccpCampoOperativo();
  const { tipo } = await params;
  if (!isHaccpCampoTipo(tipo)) notFound();
  return <HaccpRegistroBoard tipo={tipo} />;
}
