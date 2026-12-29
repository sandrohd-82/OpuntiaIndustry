import { redirect } from "next/navigation";
import { requireHaccpCampoOperativo } from "@/lib/haccp-campo/accesso";

export default async function HaccpFoglioIngressoPage() {
  await requireHaccpCampoOperativo();
  redirect("/haccp/foglio-ingresso-mp/nuovo");
}
