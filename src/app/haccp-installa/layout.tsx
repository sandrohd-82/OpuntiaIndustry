import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Installa Opuntia Industry",
  description: "File Apple, istruzioni Home e accesso web da smartphone",
  manifest: "/haccp-campo.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Opuntia Industry",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: [{ url: "/haccp-campo/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1b4332",
};

export default function HaccpInstallaPubblicaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
