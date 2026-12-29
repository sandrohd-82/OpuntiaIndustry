import { HaccpLottiBoard } from "@/components/haccp-campo/HaccpCampoPagine";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpLottiPage() {
  await requireHaccpCampoOperativo();
  return <HaccpLottiBoard />;
}
