import { conEspacio, cuerpo, ErrorUsuario, verificarLimite } from "@/lib/api";
import { productoPorCodigo, SELECT_PRODUCTO } from "@/lib/productos";
import type { Producto } from "@/lib/tipos";
import { datosProducto, guardarSeriales } from "@/lib/validar-producto";

/** Lista completa de productos del espacio, o uno solo con ?codigo= */
export async function GET(req: Request) {
  return conEspacio(async ({ q }) => {
    const codigo = new URL(req.url).searchParams.get("codigo");
    if (codigo !== null) {
      const p = await productoPorCodigo(q, codigo.trim());
      if (!p) throw new ErrorUsuario("Producto no encontrado", 404);
      return { producto: p };
    }
    const productos = await q<Producto>(`${SELECT_PRODUCTO} ORDER BY p.descripcion, p.codigo`);
    const [{ c }] = await q<{ c: number }>(`SELECT count(*)::int c FROM categoria`);
    return { productos, categorias: c };
  });
}

/** Agregar un artículo nuevo. */
export async function POST(req: Request) {
  return conEspacio(async ({ q, espacio }) => {
    await verificarLimite(q, "producto", espacio.max_productos, "productos");
    const b = await cuerpo(req);
    const d = datosProducto(b, true);
    const [{ id }] = await q<{ id: number }>(
      `INSERT INTO producto (codigo, descripcion, categoria_id, proveedor_id, es_decimal, stock, stock_minimo,
         precio_compra, precio_compra_dolar, precio, precio_dolar, precio2, precio_dolar2, precio3, precio_dolar3,
         precio_por_dolar, tiene_iva, ubicacion, es_serializado)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING id`,
      [d.codigo, d.descripcion, d.categoria_id, d.proveedor_id, d.es_decimal, d.stock, d.stock_minimo,
        d.precio_compra, d.precio_compra_dolar, d.precio, d.precio_dolar, d.precio2, d.precio_dolar2, d.precio3,
        d.precio_dolar3, d.precio_por_dolar, d.tiene_iva, d.ubicacion, d.es_serializado],
    );
    if (d.es_serializado && Array.isArray(b.seriales)) await guardarSeriales(q, id, b.seriales);
    return { producto: await productoPorCodigo(q, d.codigo) };
  });
}
