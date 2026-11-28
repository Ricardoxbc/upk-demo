"use client";

import { createContext, useContext } from "react";
import type { Config } from "@/lib/tipos";

export interface DatosApp {
  config: Config;
  puntos: { id: number; nombre: string; serial: string }[];
  bancos: { id: number; nombre: string }[];
  empleados: { id: number; cedula: string; nombre: string; apellido: string }[];
  sesion: { empleadoId: number; cedula: string; nombre: string; rol: "normal" | "administrador" };
  espacio: { codigo: string; nombre: string; maxProductos: number; maxVentas: number; maxClientes: number };
}

export interface ContextoApp extends DatosApp {
  recargar: () => Promise<void>;
  /** Avisa a los módulos abiertos que cambió el inventario/ventas para que se refresquen. */
  version: number;
  notificarCambio: () => void;
}

export const Ctx = createContext<ContextoApp | null>(null);

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp fuera de <Principal>");
  return c;
}

export const NO_DISPONIBLE = "No disponible en la demo";
