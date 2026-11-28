import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import Inicio from "@/components/Inicio";
import { buscarEspacio, espacioPredeterminado, sesionActual } from "@/lib/sesion";

/** Inicio de sesión de la demo (antes en /). */
export default function PaginaInicio({ searchParams }: PageProps<"/demo">) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <ContenidoInicio searchParams={searchParams} />
    </Suspense>
  );
}

async function ContenidoInicio({ searchParams }: Pick<PageProps<"/demo">, "searchParams">) {
  await connection(); // siempre en tiempo de petición (cookies y BD)
  // Con una sesión abierta se vuelve a la app: no se puede cambiar de espacio sin cerrar sesión.
  if (await sesionActual()) redirect("/app");

  const sp = await searchParams;
  const pedido = typeof sp.espacio === "string" ? sp.espacio.trim().toLowerCase() : "";
  const codigo = pedido || espacioPredeterminado();
  let espacio: Awaited<ReturnType<typeof buscarEspacio>> = null;
  let errorConexion = false;
  try {
    espacio = /^[a-z0-9_]{1,40}$/.test(codigo) ? await buscarEspacio(codigo) : null;
  } catch (e) {
    console.error(e);
    errorConexion = true;
  }
  const compartido = codigo === espacioPredeterminado();

  return (
    <Inicio
      codigo={codigo}
      nombreEspacio={espacio && !compartido ? espacio.nombre : null}
      disponible={!!espacio && espacio.activo}
      errorConexion={errorConexion}
      ayuda={compartido ? { cedula: process.env.DEMO_CEDULA ?? "", clave: process.env.DEMO_CLAVE ?? "" } : null}
    />
  );
}
