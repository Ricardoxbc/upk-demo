import type { Metadata } from "next";
import { Noto_Sans } from "next/font/google";
import "./globals.css";

// Segoe UI (fuente de FlatLaf en Windows) se usa si está instalada; Noto Sans es el respaldo.
const respaldo = Noto_Sans({ variable: "--font-respaldo", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "UPK - Administrativo (demo)",
  description: "Demo web del sistema administrativo UPK",
  icons: { icon: "/img/icon.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={respaldo.variable}>
      <body>{children}</body>
    </html>
  );
}
