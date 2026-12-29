import { HaccpStoricoBoard } from "@/components/haccp-campo/HaccpCampoPagine";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpStoricoPage() {
  await requireHaccpCampoOperativo();
  return <HaccpStoricoBoard />;
}
