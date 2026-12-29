import { HaccpCampoHome } from "@/components/haccp-campo/HaccpCampoHome";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpCampoPage() {
  await requireHaccpCampoOperativo();
  return <HaccpCampoHome />;
}
