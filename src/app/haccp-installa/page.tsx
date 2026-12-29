import { existsSync } from "node:fs";
import path from "node:path";
import { HaccpInstallaBoard } from "@/components/haccp-campo/HaccpCampoPagine";

export default function HaccpInstallaPubblicaPage() {
  const apkPath = path.join(process.cwd(), "public", "haccp-campo", "HaccpCampo.apk");
  const apkHref = existsSync(apkPath) ? "/haccp-campo/HaccpCampo.apk" : null;
  return (
    <main className="min-h-[100dvh] bg-[#f4f7f5] px-4 pb-8 pt-[max(1rem,env(safe-area-inset-top))] text-slate-900">
      <div className="mx-auto max-w-lg">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-800">
          Opuntia Industry
        </p>
        <h1 className="mb-4 text-xl font-extrabold">Installa l&apos;app ufficiale</h1>
        <HaccpInstallaBoard apkHref={apkHref} />
      </div>
    </main>
  );
}
