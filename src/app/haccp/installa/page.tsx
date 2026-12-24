import { existsSync } from "node:fs";
import path from "node:path";
import { HaccpInstallaBoard } from "@/components/haccp-campo/HaccpCampoPagine";

export default function HaccpInstallaPage() {
  const apkPath = path.join(process.cwd(), "public", "haccp-campo", "HaccpCampo.apk");
  const apkHref = existsSync(apkPath) ? "/haccp-campo/HaccpCampo.apk" : null;
  return <HaccpInstallaBoard apkHref={apkHref} />;
}
