import { HaccpAltroBoard } from "@/components/haccp-campo/HaccpCampoPagine";
import { isUnrestrictedSuperadmin } from "@/lib/auth/roles";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpAltroPage() {
  const { auth } = await requireHaccpCampoOperativo();
  return <HaccpAltroBoard puoAzzerareTest={isUnrestrictedSuperadmin(auth)} />;
}
