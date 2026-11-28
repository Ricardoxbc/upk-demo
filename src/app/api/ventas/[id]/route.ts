import { conEspacio, ErrorUsuario } from "@/lib/api";
import type { ItemFactura } from "@/lib/tipos";

type Ctx = { params: Promise<{ id: string }> };

/** Devolución / borrar factura: restituye el stock y los seriales, y elimina la venta con su pago. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  return conEspacio(async ({ q, sesion }) => {
    if (sesion.rol !== "administrador") throw new ErrorUsuario("No permitido", 403);
    const [v] = await q<{ id: number; items: ItemFactura[]; pago_id: number }>(
      `SELECT id, items, pago_id FROM venta WHERE id=$1 FOR UPDATE`, [id]);
    if (!v) throw new ErrorUsuario("La venta ya no existe", 404);
    for (const it of v.items) {
      await q(`UPDATE producto SET stock = stock + $2 WHERE id = $1`, [it.productoId, it.cantidad]);
    }
    await q(`UPDATE producto_serial SET estado='DISPONIBLE', venta_id=NULL WHERE venta_id=$1`, [id]);
    await q(`DELETE FROM venta WHERE id=$1`, [id]);
    await q(`DELETE FROM pago WHERE id=$1`, [v.pago_id]);
    return { ok: true };
  });
}
