import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { cuerpo, ErrorUsuario, respuestaError, s } from "@/lib/api";
import { enEspacio } from "@/lib/db";
import {
  buscarEspacio, COOKIE_SESION, espacioPredeterminado, firmarSesion, opcionesCookie, sesionActual,
} from "@/lib/sesion";

interface Empleado {
  id: number;
  cedula: string;
  nombre: string;
  apellido: string;
  clave: string;
  rol: "normal" | "administrador";
  habilitado: boolean;
}

/** Iniciar sesión: cédula + contraseña en el espacio indicado (o el compartido). */
export async function POST(req: Request) {
  try {
    const actual = await sesionActual();
    const b = await cuerpo(req);
    const codigo = s(b.espacio, 40).toLowerCase() || espacioPredeterminado();
    // Con una sesión abierta no se puede entrar a otro espacio hasta cerrarla.
    if (actual && actual.espacio !== codigo) {
      throw new ErrorUsuario("Ya hay una sesión abierta en otro espacio. Cierra sesión primero.", 409);
    }
    const cedula = s(b.cedula, 20);
    const clave = String(b.clave ?? "").slice(0, 100);
    if (!cedula || !clave) throw new ErrorUsuario("Cedula y/o contraseña incorrecta");

    const espacio = await buscarEspacio(codigo);
    if (!espacio || !espacio.activo) throw new ErrorUsuario("Sin conexión con el servidor", 404);

    const [emp] = await enEspacio(espacio.esquema, (q) =>
      q<Empleado>(`SELECT * FROM empleado WHERE cedula = $1`, [cedula]));
    if (!emp || !(await bcrypt.compare(clave, emp.clave))) throw new ErrorUsuario("Cedula y/o contraseña incorrecta", 401);
    if (!emp.habilitado) throw new ErrorUsuario("Este usuario está deshabilitado.", 403);

    const token = await firmarSesion({
      empleadoId: emp.id, cedula: emp.cedula, nombre: `${emp.nombre} ${emp.apellido}`.trim(), rol: emp.rol,
      espacio: espacio.codigo, esquema: espacio.esquema,
    });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE_SESION, token, opcionesCookie);
    return res;
  } catch (e) {
    return respuestaError(e);
  }
}

/** Cerrar sesión. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_SESION, "", { ...opcionesCookie, maxAge: 0 });
  return res;
}
