import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import Principal from "@/components/Principal";
import { sesionActual } from "@/lib/sesion";

export default function PaginaPrincipal() {
  return (
    <Suspense fallback={<div className="h-screen bg-[#f5f5f5]" />}>
      <Protegida />
    </Suspense>
  );
}

/** Solo con sesión iniciada; si no, vuelve al inicio de sesión de la demo. */
async function Protegida() {
  await connection(); // siempre en tiempo de petición (cookies y BD)
  if (!(await sesionActual())) redirect("/demo");
  return <Principal />;
}
