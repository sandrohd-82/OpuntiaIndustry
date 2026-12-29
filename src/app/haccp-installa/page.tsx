import { redirect } from "next/navigation";

export default function HaccpInstallaPubblicaPage() {
  redirect("/login?redirect=/app/scarica-app");
}
