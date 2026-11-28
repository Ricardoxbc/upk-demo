import type { Metadata } from "next";
import Manual from "@/components/sitio/Manual";
import "../sitio.css";

export const metadata: Metadata = {
  title: "Manual de usuario · UPK",
  description: "Guía rápida de UPK: facturación, ventas, inventario, cuentas por cobrar y configuración.",
};

export default function PaginaManual() {
  return <Manual />;
}
