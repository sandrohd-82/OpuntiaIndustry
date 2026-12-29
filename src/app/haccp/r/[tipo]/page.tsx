import { notFound, redirect } from "next/navigation";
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
  if (tipo === "ricevimento") redirect("/haccp/foglio-ingresso-mp/nuovo");
  return <HaccpRegistroBoard tipo={tipo} />;
}
