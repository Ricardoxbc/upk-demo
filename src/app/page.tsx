import type { Metadata } from "next";
import Presentacion from "@/components/sitio/Presentacion";
import "./sitio.css";

export const metadata: Metadata = {
  title: "UPK · Sistema administrativo para tu negocio",
  description: "Facturación, ventas, inventario y cuentas por cobrar en bolívares y dólares, en un solo sistema.",
};

export default function PaginaPresentacion() {
  return <Presentacion />;
}
