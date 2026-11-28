"use client";

import { createContext, useContext, type ReactNode } from "react";
import { api } from "./util";

/** Cliente de API que usan los módulos: el real (rutas /api) o uno simulado (presentación). */
export interface ClienteApi {
  pedir: typeof api;
  /** URL del PDF de una venta (en la simulación, un blob generado en el navegador). */
  urlPdf: (ventaId: number, formato: "bs" | "dolar" | "a4") => Promise<string>;
}

const REAL: ClienteApi = {
  pedir: api,
  urlPdf: async (id, formato) => `/api/ventas/${id}/pdf?formato=${formato}`,
};

const Ctx = createContext<ClienteApi>(REAL);

export function ProveedorApi({ cliente, children }: { cliente: ClienteApi; children: ReactNode }) {
  return <Ctx.Provider value={cliente}>{children}</Ctx.Provider>;
}

/** Función para pedir datos a la API (real o simulada según el proveedor). */
export function useApi() {
  return useContext(Ctx).pedir;
}

export function useUrlPdf() {
  return useContext(Ctx).urlPdf;
}
