import { existsSync } from "node:fs";
import path from "node:path";
import { AppHeader } from "@/components/layout/AppHeader";
import { ScaricaAppBoard } from "@/components/app-mobile/ScaricaAppBoard";
import { getAuthContext } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export default async function ScaricaAppPage() {
  const auth = await getAuthContext();
  if (!auth?.isSecondFactorVerified) redirect("/login?redirect=/app/scarica-app");

  const apkPath = path.join(process.cwd(), "public", "haccp-campo", "HaccpCampo.apk");
  return (
    <>
      <AppHeader
        title="Scarica l'app"
        subtitle="Installazione interna, solo dopo il login del gestionale."
      />
      <div className="p-4 md:p-6">
        <ScaricaAppBoard apkDisponibile={existsSync(apkPath)} />
      </div>
    </>
  );
}
