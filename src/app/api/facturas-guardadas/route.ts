import { conEspacio, cuerpo, ErrorUsuario, n } from "@/lib/api";
import type { ItemFactura } from "@/lib/tipos";

const MAX_GUARDADAS = 30;

export async function GET() {
  return conEspacio(async ({ q, sesion }) => ({
    facturas: await q(
      `SELECT f.id, f.items, f.total, f.total_dolar, f.fecha, f.cliente_id,
              c.identificacion, c.tipo, c.nombre, c.apellido, c.direccion, c.telefono
       FROM factura_guardada f LEFT JOIN cliente c ON c.id = f.cliente_id
       WHERE f.empleado_id = $1 ORDER BY f.id`, [sesion.empleadoId]),
  }));
}

/** Guardar factura (la factura actual queda en la lista para retomarla luego). */
export async function POST(req: Request) {
  return conEspacio(async ({ q, sesion }) => {
    const b = await cuerpo<{ items?: ItemFactura[]; clienteId?: number; total?: number; totalDolar?: number }>(req);
    const items = Array.isArray(b.items) ? b.items.slice(0, 100) : [];
    if (!items.length) throw new ErrorUsuario("La factura no tiene productos");
    const [{ c }] = await q<{ c: number }>(`SELECT count(*)::int c FROM factura_guardada`);
    if (c >= MAX_GUARDADAS) throw new ErrorUsuario(`Límite de la demo: máximo ${MAX_GUARDADAS} facturas guardadas`, 403);
    await q(
      `INSERT INTO factura_guardada (empleado_id, cliente_id, items, total, total_dolar) VALUES ($1,$2,$3,$4,$5)`,
      [sesion.empleadoId, b.clienteId || null, JSON.stringify(items), n(b.total), n(b.totalDolar)],
    );
    return { ok: true };
  });
}
