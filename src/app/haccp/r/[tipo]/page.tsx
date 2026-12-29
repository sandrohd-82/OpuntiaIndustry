import { notFound, redirect } from "next/navigation";
import { isHaccpCampoTipo } from "@/lib/haccp-campo/tipi";

export default async function HaccpRegistroPage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  const { tipo } = await params;
  if (!isHaccpCampoTipo(tipo)) notFound();
  if (tipo === "ricevimento") {
    redirect("/app/produzione/foglio-ingresso-mp/nuovo");
  }
  redirect(`/app/produzione/controlli-haccp/${tipo}`);
}
