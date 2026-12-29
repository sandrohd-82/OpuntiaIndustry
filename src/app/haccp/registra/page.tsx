import { HaccpRegistraMenu } from "@/components/haccp-campo/HaccpCampoPagine";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpRegistraPage() {
  await requireHaccpCampoOperativo();
  return <HaccpRegistraMenu />;
}
