import { HaccpAltroBoard } from "@/components/haccp-campo/HaccpCampoPagine";
import { isUnrestrictedSuperadmin } from "@/lib/auth/roles";
import { requireHaccpCampoAccess } from "@/lib/haccp-campo/accesso";

export default async function HaccpAltroPage() {
  const { auth } = await requireHaccpCampoAccess();
  return <HaccpAltroBoard puoAzzerareTest={isUnrestrictedSuperadmin(auth)} />;
}
