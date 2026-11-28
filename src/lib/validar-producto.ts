import { ErrorUsuario, n, s } from "@/lib/api";
import type { Consulta } from "@/lib/db";

const PROHIBIDOS = /['"!{%#$/?]/;

/** Valida y normaliza los campos de la pestaña Agregar/Modificar. */
export function datosProducto(b: Record<string, unknown>, nuevo: boolean) {
  const codigo = s(b.codigo, 60).toUpperCase();
  const descripcion = s(b.descripcion, 150).toUpperCase();
  if (!codigo) throw new ErrorUsuario("Debes ingresar un código");
  if (!descripcion) throw new ErrorUsuario("Debes ingresar una descripción");
  if (PROHIBIDOS.test(codigo) || PROHIBIDOS.test(descripcion)) {
    throw new ErrorUsuario("Los caracteres especiales no se permiten ( ' \" ! { % # $ / ? )");
  }
  const categoria_id = Math.trunc(n(b.categoria_id));
  const proveedor_id = Math.trunc(n(b.proveedor_id));
  if (!categoria_id) throw new ErrorUsuario("Debes seleccionar una categoría");
  if (!proveedor_id) throw new ErrorUsuario("Debes seleccionar un proveedor");
  const es_decimal = Boolean(b.es_decimal);
  let stock = n(b.stock);
  if (!es_decimal) stock = Math.trunc(stock);
  if (stock < 0 || stock > 1_000_000) throw new ErrorUsuario("Stock inválido");
  const precio_dolar = n(b.precio_dolar);
  const precio = n(b.precio);
  if (precio < 0 || precio_dolar < 0) throw new ErrorUsuario("Precio inválido");
  if (nuevo && precio <= 0 && precio_dolar <= 0) throw new ErrorUsuario("Debes ingresar el precio del producto");
  return {
    codigo, descripcion, categoria_id, proveedor_id, es_decimal, stock,
    stock_minimo: Math.max(0, n(b.stock_minimo)),
    precio_compra: Math.max(0, n(b.precio_compra)),
    precio_compra_dolar: Math.max(0, n(b.precio_compra_dolar)),
    precio, precio_dolar,
    precio2: Math.max(0, n(b.precio2)), precio_dolar2: Math.max(0, n(b.precio_dolar2)),
    precio3: Math.max(0, n(b.precio3)), precio_dolar3: Math.max(0, n(b.precio_dolar3)),
    precio_por_dolar: Boolean(b.precio_por_dolar),
    tiene_iva: Boolean(b.tiene_iva),
    ubicacion: s(b.ubicacion, 60),
    es_serializado: Boolean(b.es_serializado),
  };
}

interface SerialEntrada { serial?: unknown; imei1?: unknown; imei2?: unknown; color?: unknown; condicion?: unknown }

/**
 * Sustituye los seriales DISPONIBLES del producto por la lista recibida y ajusta el stock
 * (en la app: "Al guardar los cambios, se actualizarán con los seriales que dejes").
 */
export async function guardarSeriales(q: Consulta, productoId: number, lista: unknown[]) {
  if (lista.length > 200) throw new ErrorUsuario("Demasiados seriales");
  const filas = (lista as SerialEntrada[]).map((x) => ({
    serial: s(x.serial, 60).toUpperCase(), imei1: s(x.imei1, 30), imei2: s(x.imei2, 30),
    color: s(x.color, 30).toUpperCase(), condicion: s(x.condicion, 20).toUpperCase() || "NUEVO",
  }));
  for (const f of filas) if (!f.imei1) throw new ErrorUsuario("El Imei 1 es obligatorio");
  if (new Set(filas.map((f) => f.imei1)).size !== filas.length) throw new ErrorUsuario("Hay Imei repetidos");
  await q(`DELETE FROM producto_serial WHERE producto_id=$1 AND estado='DISPONIBLE'`, [productoId]);
  for (const f of filas) {
    await q(`INSERT INTO producto_serial (producto_id, serial, imei1, imei2, color, condicion) VALUES ($1,$2,$3,$4,$5,$6)`,
      [productoId, f.serial, f.imei1, f.imei2, f.color, f.condicion]);
  }
  await q(`UPDATE producto SET stock=$2 WHERE id=$1`, [productoId, filas.length]);
}
