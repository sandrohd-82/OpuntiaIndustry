import { HaccpSopBoard } from "@/components/haccp-campo/HaccpCampoPagine";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpSopPage() {
  await requireHaccpCampoOperativo();
  return <HaccpSopBoard />;
}
