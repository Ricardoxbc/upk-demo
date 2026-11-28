import { conEspacio, cuerpo, ErrorUsuario, s, verificarLimite } from "@/lib/api";

/** Buscar cliente por identificación (?id=) o listar coincidencias (?q=). */
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  return conEspacio(async ({ q }) => {
    const ident = u.get("id");
    if (ident !== null) {
      const [c] = await q(`SELECT * FROM cliente WHERE identificacion = $1`, [ident.trim()]);
      return { cliente: c ?? null };
    }
    const t = `%${s(u.get("q"), 40)}%`;
    return {
      clientes: await q(`SELECT * FROM cliente WHERE identificacion ILIKE $1 OR (nombre || ' ' || apellido) ILIKE $1
                         ORDER BY nombre LIMIT 15`, [t]),
    };
  });
}

/** Registrar Cliente (diálogo de Facturación). */
export async function POST(req: Request) {
  return conEspacio(async ({ q, espacio }) => {
    await verificarLimite(q, "cliente", espacio.max_clientes, "clientes");
    const b = await cuerpo(req);
    const nombre = s(b.nombre, 50);
    const apellido = s(b.apellido, 50);
    const identificacion = s(b.identificacion, 15).replace(/\D/g, "");
    const tipo = ["V", "E", "J"].includes(String(b.tipo)) ? String(b.tipo) : "V";
    if (!nombre || !apellido || !identificacion) throw new ErrorUsuario("Los campos con (*) son obligatorios");
    const [c] = await q(
      `INSERT INTO cliente (tipo, identificacion, nombre, apellido, direccion, telefono)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [tipo, identificacion, nombre, apellido, s(b.direccion, 120), s(b.telefono, 30)],
    );
    return { cliente: c };
  });
}
