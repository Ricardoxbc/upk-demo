import type { Consulta } from "./db";
import type { Producto } from "./tipos";

export const SELECT_PRODUCTO = `
  SELECT p.*, c.nombre AS categoria, pr.nombre AS proveedor
  FROM producto p
  JOIN categoria c ON c.id = p.categoria_id
  JOIN proveedor pr ON pr.id = p.proveedor_id`;

export async function productoPorCodigo(q: Consulta, codigo: string) {
  const [p] = await q<Producto>(`${SELECT_PRODUCTO} WHERE lower(p.codigo) = lower($1)`, [codigo]);
  return p ?? null;
}
