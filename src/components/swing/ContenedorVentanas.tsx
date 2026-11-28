"use client";

import { createContext, useContext } from "react";

/**
 * Elemento donde se abren los diálogos (Ventana/mensajes). Por defecto, el body de la página;
 * en las escenas de la presentación, el propio escenario, para que no tapen la página.
 */
export const ContenedorVentanas = createContext<HTMLElement | null>(null);

export function useContenedorVentanas() {
  return useContext(ContenedorVentanas);
}
