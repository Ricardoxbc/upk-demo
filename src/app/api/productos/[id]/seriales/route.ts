import { conEspacio, cuerpo, ErrorUsuario } from "@/lib/api";
import { guardarSeriales } from "@/lib/validar-producto";

type Ctx = { params: Promise<{ id: string }> };

/** Seriales del producto (?todos=1 incluye los vendidos). */
export async function GET(req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  const todos = new URL(req.url).searchParams.get("todos") === "1";
  return conEspacio(async ({ q }) => ({
    seriales: await q(
      `SELECT id, serial, imei1, imei2, color, condicion, estado FROM producto_serial
       WHERE producto_id=$1 ${todos ? "" : "AND estado='DISPONIBLE'"} ORDER BY id`, [id]),
  }));
}

/** Reemplaza los seriales disponibles y recalcula el stock. */
export async function PUT(req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  return conEspacio(async ({ q }) => {
    const b = await cuerpo<{ seriales?: unknown[] }>(req);
    const [p] = await q<{ es_serializado: boolean }>(`SELECT es_serializado FROM producto WHERE id=$1 FOR UPDATE`, [id]);
    if (!p) throw new ErrorUsuario("El producto ya no existe", 404);
    if (!p.es_serializado) throw new ErrorUsuario("El producto no contiene seriales");
    await guardarSeriales(q, id, b.seriales ?? []);
    return { ok: true };
  });
}
