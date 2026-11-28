import { conEspacio, cuerpo, ErrorUsuario } from "@/lib/api";
import { productoPorCodigo } from "@/lib/productos";
import { datosProducto } from "@/lib/validar-producto";

type Ctx = { params: Promise<{ id: string }> };

/** Modificar un artículo. El stock solo cambia si se desbloqueó en la interfaz. */
export async function PUT(req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  return conEspacio(async ({ q }) => {
    const b = await cuerpo(req);
    const d = datosProducto(b, false);
    const [actual] = await q<{ stock: number; es_serializado: boolean }>(
      `SELECT stock, es_serializado FROM producto WHERE id=$1 FOR UPDATE`, [id]);
    if (!actual) throw new ErrorUsuario("El producto ya no existe", 404);
    const stock = b.desbloquear_stock && !d.es_serializado ? d.stock : actual.stock;
    await q(
      `UPDATE producto SET codigo=$2, descripcion=$3, categoria_id=$4, proveedor_id=$5, es_decimal=$6, stock=$7,
         stock_minimo=$8, precio_compra=$9, precio_compra_dolar=$10, precio=$11, precio_dolar=$12, precio2=$13,
         precio_dolar2=$14, precio3=$15, precio_dolar3=$16, precio_por_dolar=$17, tiene_iva=$18, ubicacion=$19,
         es_serializado=$20 WHERE id=$1`,
      [id, d.codigo, d.descripcion, d.categoria_id, d.proveedor_id, d.es_decimal, stock, d.stock_minimo,
        d.precio_compra, d.precio_compra_dolar, d.precio, d.precio_dolar, d.precio2, d.precio_dolar2, d.precio3,
        d.precio_dolar3, d.precio_por_dolar, d.tiene_iva, d.ubicacion, d.es_serializado],
    );
    return { producto: await productoPorCodigo(q, d.codigo) };
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  return conEspacio(async ({ q }) => {
    const r = await q(`DELETE FROM producto WHERE id=$1 RETURNING id`, [id]);
    if (!r.length) throw new ErrorUsuario("El producto ya no existe", 404);
    return { ok: true };
  });
}
