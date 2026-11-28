import { NextResponse } from "next/server";
import { enEspacio, type Consulta } from "./db";
import { buscarEspacio, sesionActual, type Espacio, type Sesion } from "./sesion";

/** Error con mensaje para mostrar en la interfaz (como un JOptionPane). */
export class ErrorUsuario extends Error {
  constructor(mensaje: string, public estado = 400) {
    super(mensaje);
  }
}

export interface Contexto {
  sesion: Sesion;
  espacio: Espacio;
  q: Consulta;
}

/**
 * Ejecuta un handler autenticado dentro de una transacción del esquema del espacio de la sesión.
 * El espacio sale SIEMPRE de la cookie firmada, nunca de la petición.
 */
export async function conEspacio(fn: (ctx: Contexto) => Promise<unknown>) {
  try {
    const sesion = await sesionActual();
    if (!sesion) throw new ErrorUsuario("La sesión expiró. Vuelve a iniciar sesión.", 401);
    const espacio = await buscarEspacio(sesion.espacio);
    if (!espacio || !espacio.activo) throw new ErrorUsuario("El espacio de trabajo no está disponible.", 401);
    const datos = await enEspacio(espacio.esquema, (q) => fn({ sesion, espacio, q }));
    if (datos instanceof Response) return datos;
    return NextResponse.json(datos ?? { ok: true });
  } catch (e) {
    return respuestaError(e);
  }
}

export function respuestaError(e: unknown) {
  if (e instanceof ErrorUsuario) return NextResponse.json({ error: e.message }, { status: e.estado });
  const pg = e as { code?: string; message?: string };
  if (pg?.code === "23505") return NextResponse.json({ error: "Ya existe un registro con ese valor." }, { status: 409 });
  if (pg?.code === "23503") return NextResponse.json({ error: "El registro está en uso y no se puede eliminar." }, { status: 409 });
  console.error(e);
  return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
}

export async function cuerpo<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new ErrorUsuario("Petición inválida.");
  }
}

export function n(v: unknown, def = 0): number {
  const x = typeof v === "number" ? v : Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : def;
}

export function s(v: unknown, max = 200): string {
  return String(v ?? "").trim().slice(0, max);
}

/** Comprueba un límite del espacio antes de insertar. */
export async function verificarLimite(q: Consulta, tabla: "producto" | "venta" | "cliente" | "categoria", max: number, etiqueta: string) {
  const [{ c }] = await q<{ c: number }>(`SELECT count(*)::int c FROM ${tabla}`);
  if (c >= max) {
    throw new ErrorUsuario(`Límite de la demo alcanzado: máximo ${max} ${etiqueta} en este espacio.`, 403);
  }
}
