import type { Metadata, Viewport } from "next";
import { HaccpCampoShell } from "@/components/haccp-campo/HaccpCampoShell";
import { nomeOperatore, requireHaccpCampoAccess } from "@/lib/haccp-campo/accesso";
import { utenteHaChatApp, utenteHaHaccpApp } from "@/lib/app-mobile/accesso-chat";

export const metadata: Metadata = {
  title: "Opuntia Industry",
  description: "App ufficiale smartphone: aree pronte, accesso con email e password del gestionale",
  manifest: "/haccp-campo.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Opuntia Industry",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/haccp-campo/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/haccp-campo/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/haccp-campo/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#1b4332",
};

export default async function HaccpCampoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { auth } = await requireHaccpCampoAccess();
  return (
    <HaccpCampoShell
      operatore={nomeOperatore(auth)}
      userId={auth.userId}
      canHaccp={utenteHaHaccpApp(auth)}
      canChat={utenteHaChatApp(auth)}
    >
      {children}
    </HaccpCampoShell>
  );
}
