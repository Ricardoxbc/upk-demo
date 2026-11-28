/**
 * Administración de la demo (se ejecuta en local contra la BD de DATABASE_URL en .env.local).
 *
 *   npm run admin -- init
 *   npm run admin -- listar
 *   npm run admin -- crear-espacio <codigo> [--nombre "Tienda X"] [--empresa "NOMBRE FACTURA"]
 *                    [--max-productos 300] [--max-ventas 500] [--max-clientes 300] [--max-categorias 60] [--sin-productos]
 *   npm run admin -- crear-usuario <codigo> <cedula> <clave> <nombre> [--apellido X] [--rol administrador|normal]
 *   npm run admin -- clave-usuario <codigo> <cedula> <nueva-clave>
 *   npm run admin -- limites <codigo> [--max-productos N] [--max-ventas N] [--max-clientes N] [--max-categorias N]
 *   npm run admin -- activar <codigo> | desactivar <codigo>
 *   npm run admin -- restablecer <codigo>      (borra los datos y vuelve a sembrar; conserva los usuarios)
 *   npm run admin -- eliminar-espacio <codigo> --confirmar
 */
import { config as cargarEnv } from "dotenv";
cargarEnv({ path: ".env.local" });
cargarEnv();

import bcrypt from "bcryptjs";
import { consultaGlobal, enEspacio, nombreEsquema, transaccion } from "../src/lib/db";
import { DDL_ESPACIO, DDL_GLOBAL, sembrarDatos } from "../src/lib/esquema";

type Opciones = Record<string, string | boolean>;

function parsear(argv: string[]) {
  const pos: string[] = [];
  const op: Opciones = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const sig = argv[i + 1];
      if (sig !== undefined && !sig.startsWith("--")) { op[k] = sig; i++; } else op[k] = true;
    } else pos.push(a);
  }
  return { pos, op };
}

const num = (v: unknown) => (v === undefined ? undefined : Number(v));

async function init() {
  await consultaGlobal(DDL_GLOBAL);
  console.log("Tabla public.espacio lista.");
}

async function crearEspacio(codigo: string, op: Opciones) {
  if (!/^[a-z0-9_]{1,40}$/.test(codigo)) throw new Error("El código solo admite a-z, 0-9 y _ (máx. 40)");
  await init();
  const esquema = nombreEsquema(codigo);
  const existe = await consultaGlobal(`SELECT 1 FROM public.espacio WHERE codigo=$1`, [codigo]);
  if (existe.length) throw new Error(`El espacio ${codigo} ya existe`);
  await transaccion(async (q) => {
    await q(`CREATE SCHEMA "${esquema}"`);
    await q(`SET LOCAL search_path TO "${esquema}", public`);
    for (const sentencia of DDL_ESPACIO.split(";").map((s) => s.trim()).filter(Boolean)) await q(sentencia);
    await sembrarDatos(q, { empresa: String(op.empresa ?? "TIENDA DEMO"), productos: !op["sin-productos"] });
    await q(
      `INSERT INTO public.espacio (codigo, nombre, esquema, max_productos, max_ventas, max_clientes, max_categorias)
       VALUES ($1,$2,$3,COALESCE($4,300),COALESCE($5,500),COALESCE($6,300),COALESCE($7,60))`,
      [codigo, String(op.nombre ?? codigo), esquema, num(op["max-productos"]), num(op["max-ventas"]),
        num(op["max-clientes"]), num(op["max-categorias"])],
    );
  });
  console.log(`Espacio "${codigo}" creado (esquema ${esquema}). Crea un usuario con: npm run admin -- crear-usuario ${codigo} <cedula> <clave> <nombre>`);
}

async function crearUsuario(codigo: string, cedula: string, clave: string, nombre: string, op: Opciones) {
  if (!cedula || !clave || !nombre) throw new Error("Uso: crear-usuario <codigo> <cedula> <clave> <nombre>");
  const rol = String(op.rol ?? "administrador");
  const hash = await bcrypt.hash(clave, 10);
  await enEspacio(nombreEsquema(codigo), (q) =>
    q(`INSERT INTO empleado (cedula, nombre, apellido, clave, rol) VALUES ($1,$2,$3,$4,$5)`,
      [cedula, nombre.toUpperCase(), String(op.apellido ?? "").toUpperCase(), hash, rol]));
  console.log(`Usuario ${cedula} creado en "${codigo}" (${rol}).`);
}

async function claveUsuario(codigo: string, cedula: string, clave: string) {
  const hash = await bcrypt.hash(clave, 10);
  const r = await enEspacio(nombreEsquema(codigo), (q) =>
    q(`UPDATE empleado SET clave=$2 WHERE cedula=$1 RETURNING id`, [cedula, hash]));
  console.log(r.length ? "Clave actualizada." : "No existe ese usuario.");
}

async function limites(codigo: string, op: Opciones) {
  await consultaGlobal(
    `UPDATE public.espacio SET max_productos=COALESCE($2,max_productos), max_ventas=COALESCE($3,max_ventas),
       max_clientes=COALESCE($4,max_clientes), max_categorias=COALESCE($5,max_categorias) WHERE codigo=$1`,
    [codigo, num(op["max-productos"]), num(op["max-ventas"]), num(op["max-clientes"]), num(op["max-categorias"])]);
  await listar();
}

async function restablecer(codigo: string) {
  const esquema = nombreEsquema(codigo);
  const [esp] = await consultaGlobal<{ nombre: string }>(`SELECT nombre FROM public.espacio WHERE codigo=$1`, [codigo]);
  if (!esp) throw new Error("No existe ese espacio");
  await transaccion(async (q) => {
    const usuarios = await q(`SELECT cedula, nombre, apellido, clave, rol FROM "${esquema}".empleado`);
    const [cfg] = await q<{ nombre_empresa: string }>(`SELECT nombre_empresa FROM "${esquema}".config`);
    await q(`DROP SCHEMA "${esquema}" CASCADE`);
    await q(`CREATE SCHEMA "${esquema}"`);
    await q(`SET LOCAL search_path TO "${esquema}", public`);
    for (const sentencia of DDL_ESPACIO.split(";").map((s) => s.trim()).filter(Boolean)) await q(sentencia);
    await sembrarDatos(q, { empresa: cfg?.nombre_empresa || "TIENDA DEMO", productos: true });
    for (const u of usuarios) {
      await q(`INSERT INTO empleado (cedula, nombre, apellido, clave, rol) VALUES ($1,$2,$3,$4,$5)`,
        [u.cedula, u.nombre, u.apellido, u.clave, u.rol]);
    }
  });
  console.log(`Espacio "${codigo}" restablecido.`);
}

async function eliminar(codigo: string, op: Opciones) {
  if (!op.confirmar) throw new Error("Añade --confirmar para eliminar el espacio y todos sus datos");
  const esquema = nombreEsquema(codigo);
  await transaccion(async (q) => {
    await q(`DROP SCHEMA IF EXISTS "${esquema}" CASCADE`);
    await q(`DELETE FROM public.espacio WHERE codigo=$1`, [codigo]);
  });
  console.log(`Espacio "${codigo}" eliminado.`);
}

async function listar() {
  await init();
  const espacios = await consultaGlobal<Record<string, unknown>>(`SELECT * FROM public.espacio ORDER BY creado`);
  for (const e of espacios) {
    const [c] = await enEspacio(String(e.esquema), (q) => q<{ p: number; v: number; c: number; u: number }>(
      `SELECT (SELECT count(*) FROM producto)::int p, (SELECT count(*) FROM venta)::int v,
              (SELECT count(*) FROM cliente)::int c, (SELECT count(*) FROM empleado)::int u`));
    console.log(`${e.activo ? "●" : "○"} ${e.codigo}  "${e.nombre}"  productos ${c.p}/${e.max_productos}  ` +
      `ventas ${c.v}/${e.max_ventas}  clientes ${c.c}/${e.max_clientes}  usuarios ${c.u}`);
  }
  if (!espacios.length) console.log("No hay espacios. Crea el compartido con: npm run admin -- crear-espacio demo --nombre \"Demo compartida\"");
}

async function main() {
  const { pos, op } = parsear(process.argv.slice(2));
  const [cmd, ...a] = pos;
  switch (cmd) {
    case "init": return init();
    case "listar": return listar();
    case "crear-espacio": return crearEspacio(a[0], op);
    case "crear-usuario": return crearUsuario(a[0], a[1], a[2], a.slice(3).join(" "), op);
    case "clave-usuario": return claveUsuario(a[0], a[1], a[2]);
    case "limites": return limites(a[0], op);
    case "activar": case "desactivar":
      await consultaGlobal(`UPDATE public.espacio SET activo=$2 WHERE codigo=$1`, [a[0], cmd === "activar"]);
      return listar();
    case "restablecer": return restablecer(a[0]);
    case "eliminar-espacio": return eliminar(a[0], op);
    default:
      console.log("Comandos: init, listar, crear-espacio, crear-usuario, clave-usuario, limites, activar, desactivar, restablecer, eliminar-espacio");
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error("Error:", e instanceof Error ? e.message : e); process.exit(1); });
