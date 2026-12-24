import { notFound } from "next/navigation";
import { HaccpRegistroBoard } from "@/components/haccp-campo/HaccpRegistroBoard";
import { isHaccpCampoTipo } from "@/lib/haccp-campo/tipi";

export default async function HaccpRegistroPage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  const { tipo } = await params;
  if (!isHaccpCampoTipo(tipo)) notFound();
  return <HaccpRegistroBoard tipo={tipo} />;
}
