import { mappaChatAppSuDesktop } from "@/lib/chat/percorsi";
import { mappaFoglioIngressoAppSuDesktop } from "@/lib/produzione/foglio-ingresso-percorsi";

export function mappaHaccpVersoGestionale(pathname: string): string | null {
  if (pathname === "/haccp" || pathname === "/haccp/") return "/app/dashboard";
  const foglio = mappaFoglioIngressoAppSuDesktop(pathname);
  if (foglio) return foglio;
  const chat = mappaChatAppSuDesktop(pathname);
  if (chat) return chat;
  const registro = pathname.match(/^\/haccp\/r\/([^/]+)$/);
  if (registro) {
    if (registro[1] === "ricevimento") {
      return "/app/produzione/foglio-ingresso-mp/nuovo";
    }
    return `/app/produzione/controlli-haccp/${registro[1]}`;
  }
  return null;
}
