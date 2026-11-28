import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { consultaGlobal } from "./db";

export const COOKIE_SESION = "upk_sesion";
const DURACION_HORAS = 12;

export interface Sesion {
  empleadoId: number;
  cedula: string;
  nombre: string;
  rol: "normal" | "administrador";
  espacio: string; // código del espacio
  esquema: string;
}

export interface Espacio {
  codigo: string;
  nombre: string;
  esquema: string;
  activo: boolean;
  max_productos: number;
  max_ventas: number;
  max_clientes: number;
  max_categorias: number;
}

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET no está configurado (mínimo 16 caracteres)");
  return new TextEncoder().encode(s);
}

export async function firmarSesion(s: Sesion) {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACION_HORAS}h`)
    .sign(secreto());
}

export async function leerToken(token: string | undefined): Promise<Sesion | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secreto());
    return payload as unknown as Sesion;
  } catch {
    return null;
  }
}

/** Sesión actual (para Server Components y Route Handlers). */
export async function sesionActual() {
  const c = await cookies();
  return leerToken(c.get(COOKIE_SESION)?.value);
}

export const opcionesCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: DURACION_HORAS * 3600,
};

export async function buscarEspacio(codigo: string): Promise<Espacio | null> {
  const filas = await consultaGlobal<Espacio>(`SELECT * FROM public.espacio WHERE codigo = $1`, [codigo.toLowerCase()]);
  return filas[0] ?? null;
}

export function espacioPredeterminado() {
  return (process.env.ESPACIO_PREDETERMINADO || "demo").toLowerCase();
}
